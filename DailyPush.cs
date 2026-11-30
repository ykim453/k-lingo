using MySqlConnector;
using System.Globalization;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using WebPush;

record ReminderRegistration(string? Time, string? Zone, string? Endpoint, string? P256dh, string? Auth);
record PendingReminder(string Device, string Revision, string Endpoint, string P256dh, string Auth,
                       string Time, string Zone, DateTime Due);

sealed class DailyPush(IConfiguration config, ILogger<DailyPush> logger) : BackgroundService
{
    static bool Configured(IConfiguration config) =>
        new[] {"Push:PublicKey","Push:PrivateKey","Push:Subject","ConnectionStrings:MySql"}
            .All(key => !string.IsNullOrWhiteSpace(config[key]));

    static string? DeviceKey(HttpContext ctx, bool create) {
        const string name = "klingo-reminder";
        string? token = ctx.Request.Cookies[name];
        if (token?.Length != 64 || !token.All(Uri.IsHexDigit)) {
            if (!create) return null;
            token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
            ctx.Response.Cookies.Append(name, token, new CookieOptions {
                HttpOnly = true, Secure = ctx.Request.IsHttps, SameSite = SameSiteMode.Strict,
                MaxAge = TimeSpan.FromDays(365), IsEssential = true, Path = "/"
            });
        }
        return Convert.ToHexString(SHA256.HashData(Encoding.ASCII.GetBytes(token)));
    }

    static bool ValidPushService(string? address) {
        if (address?.Length > 4096 || !Uri.TryCreate(address, UriKind.Absolute, out var uri)
            || uri.Scheme != "https" || !uri.IsDefaultPort || uri.UserInfo.Length != 0) return false;
        return uri.Host == "fcm.googleapis.com" || uri.Host.EndsWith(".push.services.mozilla.com", StringComparison.OrdinalIgnoreCase)
            || uri.Host.EndsWith(".push.apple.com", StringComparison.OrdinalIgnoreCase)
            || uri.Host.EndsWith(".notify.windows.com", StringComparison.OrdinalIgnoreCase);
    }

    static bool ValidKey(string? text, int bytes) {
        if (text is null || text.Length > 100) return false;
        try {
            var padded = text.Replace('-','+').Replace('_','/').PadRight((text.Length+3)/4*4,'=');
            var decoded = Convert.FromBase64String(padded);
            return decoded.Length == bytes && (bytes != 65 || decoded[0] == 4);
        } catch (FormatException) { return false; }
    }

    internal static DateTime Next(DateTime nowUtc, TimeOnly time, TimeZoneInfo zone) {
        var day = TimeZoneInfo.ConvertTimeFromUtc(nowUtc,zone).Date;
        for (;; day = day.AddDays(1)) {
            var local = DateTime.SpecifyKind(day + time.ToTimeSpan(), DateTimeKind.Unspecified);
            while (zone.IsInvalidTime(local)) local = local.AddMinutes(1);
            var utc = TimeZoneInfo.ConvertTimeToUtc(local,zone);
            if (utc > nowUtc) return utc;
        }
    }

    public static void MapRoutes(WebApplication app) {
        app.MapGet("/api/reminder/key", (IConfiguration c) =>
            Results.Ok(new { publicKey = Configured(c) ? c["Push:PublicKey"] : null }));
        app.MapPost("/api/reminder", async (ReminderRegistration r, HttpContext ctx, IConfiguration c) => {
            if (!Configured(c)) return Results.StatusCode(503);
            if (!TimeOnly.TryParseExact(r.Time,"HH:mm",CultureInfo.InvariantCulture,DateTimeStyles.None,out var time)
                || string.IsNullOrEmpty(r.Zone) || r.Zone.Length > 128
                || !TimeZoneInfo.TryFindSystemTimeZoneById(r.Zone,out var zone)
                || !ValidPushService(r.Endpoint) || !ValidKey(r.P256dh,65) || !ValidKey(r.Auth,16)) return Results.BadRequest();
            await using var db = new MySqlConnection(c.GetConnectionString("MySql"));
            await db.OpenAsync();
            await using var cmd = new MySqlCommand("""
                INSERT INTO MemberDailyReminder (DeviceId,UserId,Revision,Endpoint,P256Dh,AuthKey,`LocalTime`,Zone,DueUtc)
                VALUES (@id,@user,@rev,@ep,@key,@auth,@time,@zone,@due)
                ON DUPLICATE KEY UPDATE UserId=@user,Revision=@rev,Endpoint=@ep,P256Dh=@key,AuthKey=@auth,`LocalTime`=@time,Zone=@zone,DueUtc=@due
                """,db);
            cmd.Parameters.AddWithValue("@id", DeviceKey(ctx,true));
            cmd.Parameters.AddWithValue("@user", AccountAuth.UserId(ctx));
            cmd.Parameters.AddWithValue("@rev", Guid.NewGuid().ToString("N")); cmd.Parameters.AddWithValue("@ep",r.Endpoint);
            cmd.Parameters.AddWithValue("@key",r.P256dh); cmd.Parameters.AddWithValue("@auth",r.Auth);
            cmd.Parameters.AddWithValue("@time",r.Time); cmd.Parameters.AddWithValue("@zone",r.Zone);
            cmd.Parameters.AddWithValue("@due",Next(DateTime.UtcNow,time,zone));
            await cmd.ExecuteNonQueryAsync();
            return Results.NoContent();
        }).RequireAuthorization();
        app.MapDelete("/api/reminder", async (HttpContext ctx,IConfiguration c) => {
            await RemoveCurrentDeviceAsync(ctx,c);
            return Results.NoContent();
        }).RequireAuthorization();
    }

    // Sign-out removes only this signed-in member's subscription on this browser.
    public static async Task RemoveCurrentDeviceAsync(HttpContext ctx,IConfiguration config) {
        if (ctx.User.Identity?.IsAuthenticated!=true || DeviceKey(ctx,false) is not string id ||
            string.IsNullOrWhiteSpace(config.GetConnectionString("MySql"))) return;
        await using var db=new MySqlConnection(config.GetConnectionString("MySql"));
        await db.OpenAsync();
        await using var cmd=new MySqlCommand("DELETE FROM MemberDailyReminder WHERE DeviceId=@id AND UserId=@user",db);
        cmd.Parameters.AddWithValue("@id",id);
        cmd.Parameters.AddWithValue("@user",AccountAuth.UserId(ctx));
        await cmd.ExecuteNonQueryAsync();
    }

    protected override async Task ExecuteAsync(CancellationToken stop) {
        if (!Configured(config)) return;
        var vapid = new VapidDetails(config["Push:Subject"],config["Push:PublicKey"],config["Push:PrivateKey"]);
        using var sender = new WebPushClient();
        while (!stop.IsCancellationRequested) {
            try { await SendDue(sender,vapid,stop); }
            catch (Exception error) when (!stop.IsCancellationRequested) {
                logger.LogWarning("Reminder delivery check failed ({Type})",error.GetType().Name);
            }
            await Task.Delay(TimeSpan.FromSeconds(20),stop);
        }
    }

    async Task SendDue(WebPushClient sender,VapidDetails vapid,CancellationToken stop) {
        await using var db = new MySqlConnection(config.GetConnectionString("MySql"));
        await db.OpenAsync(stop);
        var rows = new List<PendingReminder>();
        await using (var cmd = new MySqlCommand("SELECT DeviceId,Revision,Endpoint,P256Dh,AuthKey,`LocalTime`,Zone,DueUtc FROM MemberDailyReminder WHERE DueUtc<=UTC_TIMESTAMP() ORDER BY DueUtc LIMIT 100",db))
        await using (var reader = await cmd.ExecuteReaderAsync(stop)) {
            while (await reader.ReadAsync(stop)) rows.Add(new(reader.GetString(0),reader.GetString(1),reader.GetString(2),
                reader.GetString(3),reader.GetString(4),reader.GetString(5),reader.GetString(6),reader.GetDateTime(7)));
        }
        foreach (var row in rows) {
            var zone = TimeZoneInfo.FindSystemTimeZoneById(row.Zone);
            var time = TimeOnly.ParseExact(row.Time,"HH:mm",CultureInfo.InvariantCulture);
            var now = DateTime.UtcNow;
            var today = TimeZoneInfo.ConvertTimeFromUtc(now,zone);
            var next = Next(now,time,zone);
            await using var claim = new MySqlCommand("UPDATE MemberDailyReminder SET DueUtc=@next WHERE DeviceId=@id AND Revision=@rev AND DueUtc=@due",db);
            claim.Parameters.AddWithValue("@id",row.Device); claim.Parameters.AddWithValue("@rev",row.Revision);
            claim.Parameters.AddWithValue("@due",row.Due); claim.Parameters.AddWithValue("@next",next);
            if (await claim.ExecuteNonQueryAsync(stop) == 0 || TimeOnly.FromDateTime(today)<time) continue;
            try {
                var options = new Dictionary<string, object> { ["vapidDetails"]=vapid, ["TTL"]=1800 };
                await sender.SendNotificationAsync(new PushSubscription(row.Endpoint,row.P256dh,row.Auth),
                    today.ToString("yyyy-MM-dd",CultureInfo.InvariantCulture),options,stop);
            } catch (WebPushException error) when (error.StatusCode is HttpStatusCode.Gone or HttpStatusCode.NotFound) {
                await using var remove = new MySqlCommand("DELETE FROM MemberDailyReminder WHERE DeviceId=@id AND Revision=@rev",db);
                remove.Parameters.AddWithValue("@id",row.Device); remove.Parameters.AddWithValue("@rev",row.Revision);
                await remove.ExecuteNonQueryAsync(stop);
            } catch (Exception error) when (!stop.IsCancellationRequested) {
                logger.LogWarning("Push delivery failed ({Type})",error.GetType().Name);
                var retry = now.AddMinutes(5);
                if (retry.Date == now.Date && retry < next && today.TimeOfDay < time.ToTimeSpan()+TimeSpan.FromMinutes(30)) {
                    await using var reschedule = new MySqlCommand("UPDATE MemberDailyReminder SET DueUtc=@retry WHERE DeviceId=@id AND Revision=@rev AND DueUtc=@next",db);
                    reschedule.Parameters.AddWithValue("@id",row.Device); reschedule.Parameters.AddWithValue("@rev",row.Revision);
                    reschedule.Parameters.AddWithValue("@next",next); reschedule.Parameters.AddWithValue("@retry",retry);
                    await reschedule.ExecuteNonQueryAsync(stop);
                }
            }
        }
    }
}

using System.Net;
using System.Net.Http.Headers;
using System.Net.Mail;
using System.Net.Http.Json;
using System.Text.Json;
using System.Security.Cryptography;
using Microsoft.AspNetCore.DataProtection;
using MySqlConnector;

sealed class AccountMailException(string message) : Exception(message);
record AccountMailPreview(string Id,string To,string Subject,string Text,string ActionUrl,DateTime CreatedAt);
record AccountMailEnvelope(string From,string To,string Subject,string Text,string ActionUrl);
record QueuedAccountMail(string Id,string Payload,int Attempt,DateTime ExpiresAt);

sealed class AccountMail(IConfiguration config,IWebHostEnvironment environment,IHttpClientFactory clients,IDataProtectionProvider protection)
{
    readonly SemaphoreSlim gate=new(1);
    static readonly JsonSerializerOptions Json=new(JsonSerializerDefaults.Web);
    string Mode=>config["Mail:Mode"]?.Trim()??"Disabled";
    string Folder=>Path.Combine(environment.ContentRootPath,"App_Data","mail-preview");
    IDataProtector Protector=>protection.CreateProtector("K-Lingo.AccountMail.Outbox.v1");
    public bool PreviewEnabled=>environment.IsDevelopment() && Mode.Equals("Pickup",StringComparison.OrdinalIgnoreCase);
    public bool Ready=>BaseUri() is not null && (PreviewEnabled ||
        (Mode.Equals("Resend",StringComparison.OrdinalIgnoreCase) && ValidAddress(config["Mail:From"],true) &&
         config["Mail:ResendApiKey"] is {Length:>10} key && !key.Any(c=>char.IsWhiteSpace(c)||char.IsControl(c)) &&
         HasDatabase()));

    bool HasDatabase() {
        try {
            var connection=new MySqlConnectionStringBuilder(config.GetConnectionString("MySql")??"");
            return !string.IsNullOrWhiteSpace(connection.Database) && !string.IsNullOrWhiteSpace(connection.Server);
        } catch(ArgumentException) {return false;}
    }

    Uri? BaseUri() {
        if(!Uri.TryCreate(config["Mail:PublicBaseUrl"],UriKind.Absolute,out var uri) ||
           uri.UserInfo.Length!=0 || uri.Query.Length!=0 || uri.Fragment.Length!=0 || uri.AbsolutePath!="/")return null;
        if(PreviewEnabled)return (uri.Scheme is "http" or "https") && IsLocalHost(uri.Host)?uri:null;
        return uri.Scheme=="https" && uri.HostNameType==UriHostNameType.Dns && !IsLocalHost(uri.Host) &&
            uri.Host.Contains('.') && !uri.Host.EndsWith(".invalid",StringComparison.OrdinalIgnoreCase) &&
            !uri.Host.EndsWith(".localhost",StringComparison.OrdinalIgnoreCase) &&
            !uri.Host.EndsWith(".local",StringComparison.OrdinalIgnoreCase)?uri:null;
    }
    static bool ValidAddress(string? value,bool displayName=false) => value is {Length:>0 and <=320} &&
        !value.Any(char.IsControl) && MailAddress.TryCreate(value,out var address) &&
        address.Host.Contains('.') && (displayName || address.Address==value);
    static bool IsLocalHost(string host) => host.Equals("localhost",StringComparison.OrdinalIgnoreCase) ||
        IPAddress.TryParse(host,out var ip) && IPAddress.IsLoopback(ip);

    public string Link(string route,string token) {
        if(!Ready || route is not ("verify-email" or "reset-password") || token.Length!=64 || !token.All(Uri.IsHexDigit))
            throw new AccountMailException("메일 발송 설정을 확인해 주세요.");
        return BaseUri()!.GetLeftPart(UriPartial.Authority)+"/#"+route+"?token="+Uri.EscapeDataString(token);
    }

    public async Task Send(string email,string subject,string text,string actionUrl) {
        if(!Ready || !ValidAddress(email) || string.IsNullOrWhiteSpace(subject) || subject.Length>200 || subject.Any(char.IsControl) ||
           !Uri.TryCreate(actionUrl,UriKind.Absolute,out var action) || action.GetLeftPart(UriPartial.Authority)!=BaseUri()!.GetLeftPart(UriPartial.Authority) ||
           action.UserInfo.Length!=0 || action.AbsolutePath!="/" || action.Query.Length!=0 || !ValidAction(action.Fragment))
            throw new AccountMailException("메일 발송 설정을 확인해 주세요.");
        var id=Guid.NewGuid().ToString("N");
        if(PreviewEnabled) {
            await gate.WaitAsync();
            try {
                Directory.CreateDirectory(Folder);
                var file=Path.Combine(Folder,DateTime.UtcNow.ToString("yyyyMMddHHmmssfffffff")+"-"+id+".json");
                var message=new AccountMailPreview(id,email,subject,text,actionUrl,DateTime.UtcNow);
                await File.WriteAllTextAsync(file+".tmp",JsonSerializer.Serialize(message,Json));
                File.Move(file+".tmp",file);
                // Development links are secrets too; keep only the most recent local messages.
                foreach(var old in Directory.EnumerateFiles(Folder,"*.json").OrderDescending().Skip(100))File.Delete(old);
            } catch(Exception ex) when(ex is IOException or UnauthorizedAccessException) {
                throw new AccountMailException("개발용 메일함에 저장하지 못했어요. 서버의 파일 권한을 확인해 주세요.");
            } finally {gate.Release();}
            return;
        }
        try {
            var envelope=new AccountMailEnvelope(config["Mail:From"]!,email,subject,text,actionUrl);
            var encrypted=Protector.Protect(JsonSerializer.Serialize(envelope,Json));
            // Stop delivery before token expiry; reset links have the shorter lifetime.
            var expires=DateTime.UtcNow.AddMinutes(action.Fragment.StartsWith("#reset-password?",StringComparison.Ordinal)?14:29);
            await using var db=new MySqlConnection(config.GetConnectionString("MySql"));await db.OpenAsync();
            await using var cmd=new MySqlCommand("""
                INSERT INTO AccountMailOutbox(Id,Payload,Attempts,NextAttemptUtc,ExpiresAtUtc)
                VALUES(@id,@payload,0,UTC_TIMESTAMP(6),@expires)
                """,db);
            cmd.Parameters.AddWithValue("@id",id);cmd.Parameters.AddWithValue("@payload",encrypted);cmd.Parameters.AddWithValue("@expires",expires);
            await cmd.ExecuteNonQueryAsync();
        } catch(Exception ex) when(ex is MySqlException or CryptographicException or IOException or UnauthorizedAccessException) {
            throw new AccountMailException("메일 요청을 저장하지 못했어요. 잠시 후 다시 요청해 주세요.");
        }
    }

    internal async Task<bool> ProcessNext(ILogger logger,CancellationToken stop) {
        if(PreviewEnabled || !Ready)return false;
        QueuedAccountMail? mail=null;
        await using(var db=new MySqlConnection(config.GetConnectionString("MySql"))) {
            await db.OpenAsync(stop);await using var tx=await db.BeginTransactionAsync(stop);
            await using(var select=new MySqlCommand("""
                SELECT Id,Payload,Attempts,ExpiresAtUtc FROM AccountMailOutbox
                WHERE Payload IS NOT NULL AND SentAtUtc IS NULL AND NextAttemptUtc<=UTC_TIMESTAMP(6)
                AND (LockedUntilUtc IS NULL OR LockedUntilUtc<UTC_TIMESTAMP(6))
                ORDER BY NextAttemptUtc LIMIT 1 FOR UPDATE SKIP LOCKED
                """,db,tx)) {
                await using var reader=await select.ExecuteReaderAsync(stop);
                if(await reader.ReadAsync(stop))mail=new(reader.GetString(0),reader.GetString(1),reader.GetInt32(2)+1,
                    DateTime.SpecifyKind(reader.GetDateTime(3),DateTimeKind.Utc));
            }
            if(mail is not null) {
                await using var claim=new MySqlCommand("UPDATE AccountMailOutbox SET Attempts=@attempt,LockedUntilUtc=DATE_ADD(UTC_TIMESTAMP(6),INTERVAL 2 MINUTE) WHERE Id=@id",db,tx);
                claim.Parameters.AddWithValue("@attempt",mail.Attempt);claim.Parameters.AddWithValue("@id",mail.Id);await claim.ExecuteNonQueryAsync(stop);
            }
            await tx.CommitAsync(stop);
        }
        if(mail is null)return false;
        if(mail.ExpiresAt<=DateTime.UtcNow || mail.Attempt>5){await Finish(mail,false,true,stop);return true;}
        var delivered=false;var permanent=false;
        try {
            var envelope=JsonSerializer.Deserialize<AccountMailEnvelope>(Protector.Unprotect(mail.Payload),Json)
                ?? throw new JsonException();
            using var request=new HttpRequestMessage(HttpMethod.Post,"https://api.resend.com/emails");
            request.Headers.Authorization=new AuthenticationHeaderValue("Bearer",config["Mail:ResendApiKey"]);
            request.Headers.Add("Idempotency-Key","klingo-account/"+mail.Id);
            request.Content=JsonContent.Create(new {from=envelope.From,to=new[]{envelope.To},subject=envelope.Subject,
                text=envelope.Text+"\n\n"+envelope.ActionUrl});
            using var response=await clients.CreateClient("accountMail").SendAsync(request,HttpCompletionOption.ResponseHeadersRead,stop);
            delivered=response.IsSuccessStatusCode;
            // Resend can return 409 while an earlier request with this key is still processing.
            permanent=(int)response.StatusCode is >=400 and <500 && response.StatusCode is not (HttpStatusCode.TooManyRequests or HttpStatusCode.RequestTimeout or HttpStatusCode.Conflict);
            if(!delivered)logger.LogWarning("Account mail provider rejected an attempt ({StatusCode}).",(int)response.StatusCode);
        } catch(OperationCanceledException) when(stop.IsCancellationRequested) {throw;}
        catch(Exception ex) when(ex is HttpRequestException or TaskCanceledException or CryptographicException or JsonException) {
            // Do not log exception details: they can contain message content or credentials.
            logger.LogWarning("Account mail delivery attempt failed ({FailureType}).",ex.GetType().Name);
        }
        await Finish(mail,delivered,permanent || mail.Attempt>=5 || mail.ExpiresAt<=DateTime.UtcNow,stop);
        return true;
    }

    static bool ValidAction(string fragment) {
        var prefix=fragment.StartsWith("#verify-email?token=",StringComparison.Ordinal)?"#verify-email?token=":
            fragment.StartsWith("#reset-password?token=",StringComparison.Ordinal)?"#reset-password?token=":null;
        return prefix is not null && fragment.Length==prefix.Length+64 && fragment[prefix.Length..].All(Uri.IsHexDigit);
    }

    async Task Finish(QueuedAccountMail mail,bool delivered,bool terminal,CancellationToken stop) {
        await using var db=new MySqlConnection(config.GetConnectionString("MySql"));await db.OpenAsync(stop);
        var sql=delivered ? "UPDATE AccountMailOutbox SET Payload=NULL,SentAtUtc=UTC_TIMESTAMP(6),LockedUntilUtc=NULL WHERE Id=@id AND Attempts=@attempt" :
            terminal ? "UPDATE AccountMailOutbox SET Payload=NULL,LockedUntilUtc=NULL WHERE Id=@id AND Attempts=@attempt" :
            "UPDATE AccountMailOutbox SET NextAttemptUtc=@next,LockedUntilUtc=NULL WHERE Id=@id AND Attempts=@attempt";
        await using var update=new MySqlCommand(sql,db);
        update.Parameters.AddWithValue("@id",mail.Id);update.Parameters.AddWithValue("@attempt",mail.Attempt);
        update.Parameters.AddWithValue("@next",DateTime.UtcNow.AddSeconds(10*Math.Pow(3,Math.Min(mail.Attempt-1,4))));
        await update.ExecuteNonQueryAsync(stop);
    }

    public AccountMailPreview[] PreviewMessages() {
        if(!PreviewEnabled)return [];
        gate.Wait();
        try {
            if(!Directory.Exists(Folder))return [];
            var messages=new List<AccountMailPreview>();
            foreach(var file in Directory.EnumerateFiles(Folder,"*.json").OrderDescending().Take(10)) {
                try {var message=JsonSerializer.Deserialize<AccountMailPreview>(File.ReadAllText(file),Json);if(message is not null)messages.Add(message);}
                catch(Exception ex) when(ex is JsonException or IOException) { }
            }
            return messages.ToArray();
        } finally {gate.Release();}
    }

    public static void MapPreview(WebApplication app) {
        if(!app.Services.GetRequiredService<AccountMail>().PreviewEnabled)return;
        app.MapGet("/api/dev/mail",(HttpContext ctx,AccountMail mail)=> {
            if(!mail.PreviewEnabled || ctx.Connection.RemoteIpAddress is not { } ip || !IPAddress.IsLoopback(ip) || !IsLocalHost(ctx.Request.Host.Host))
                return Results.NotFound();
            ctx.Response.Headers.CacheControl="no-store";
            ctx.Response.Headers["Cross-Origin-Resource-Policy"]="same-origin";
            return Results.Ok(mail.PreviewMessages());
        });
    }
}

sealed class AccountMailWorker(AccountMail mail,ILogger<AccountMailWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop) {
        while(!stop.IsCancellationRequested) {
            try {
                for(var i=0;i<10 && !stop.IsCancellationRequested;i++)if(!await mail.ProcessNext(logger,stop))break;
            } catch(OperationCanceledException) when(stop.IsCancellationRequested) {return;}
            catch(Exception ex) when(ex is MySqlException or IOException or InvalidOperationException) {
                logger.LogWarning("Account mail queue could not be processed ({FailureType}).",ex.GetType().Name);
            }
            try{await Task.Delay(TimeSpan.FromSeconds(5),stop);}catch(OperationCanceledException){return;}
        }
    }
}

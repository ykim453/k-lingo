using System.Diagnostics;
using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using MySqlConnector;

record EmailRequest(string? Email);
record VerifyEmailRequest(string? Token);
record ResetPasswordRequest(string? Token,string? Password);
record RecoveryToken(string Hash,string UserId,string Purpose,DateTime CreatedAtUtc,DateTime ExpiresAtUtc);
record IssuedAction(Member User,string Token);

static class AccountRecovery
{
    const string GenericMessage="입력한 주소로 진행할 수 있는 계정이 있다면 안내 메일을 보내드려요. 메일이 보이지 않으면 스팸함을 확인하고, 잠시 후 다시 요청해 주세요.";
    static IResult Invalid()=>Results.BadRequest(new {error="유효하지 않거나 만료된 링크예요. 새 메일을 요청해 주세요."});
    public static void Map(WebApplication app) {
        app.MapPost("/api/auth/resend-verification",(EmailRequest input,AccountStore store,AccountMail mail,HttpContext ctx)=>Request(input,store,mail,"verify",ctx,app.Logger)).RequireRateLimiting("recovery");
        app.MapPost("/api/auth/forgot-password",(EmailRequest input,AccountStore store,AccountMail mail,HttpContext ctx)=>Request(input,store,mail,"reset",ctx,app.Logger)).RequireRateLimiting("recovery");
        app.MapPost("/api/auth/verify-email",async (VerifyEmailRequest input,AccountStore store)=> {
            var user=await store.ConsumeAction(input.Token,"verify",null);
            return user is null?Invalid():Results.Ok(new {message="이메일 인증을 완료했어요. 이제 로그인할 수 있어요."});
        }).RequireRateLimiting("recovery");
        app.MapPost("/api/auth/reset-password",async (ResetPasswordRequest input,AccountStore store,HttpContext ctx,IConfiguration config)=> {
            if(input.Password is null || input.Password.Length<12 || input.Password.Length>128)
                return Results.BadRequest(new {error="비밀번호는 12~128자로 입력해 주세요."});
            var user=await store.ConsumeAction(input.Token,"reset",input.Password);
            if(user is null)return Invalid();
            if(ctx.User.Identity?.IsAuthenticated==true && AccountAuth.UserId(ctx)!=user) {
                await DailyPush.RemoveCurrentDeviceAsync(ctx,config);
                await store.Revoke(ctx.User.FindFirstValue("session")!);
            }
            await ctx.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return Results.Ok(new {message="비밀번호를 변경하고 기존 로그인을 모두 종료했어요. 새 비밀번호로 로그인해 주세요."});
        }).RequireRateLimiting("recovery");
    }
    static async Task<IResult> Request(EmailRequest input,AccountStore store,AccountMail mail,string purpose,HttpContext ctx,ILogger logger) {
        if(!mail.Ready)return Results.Json(new {error="메일 발송 준비 중이에요. 잠시 후 다시 이용해 주세요."},statusCode:503);
        var watch=Stopwatch.StartNew();
        var email=AccountAuth.NormalizeEmail(input.Email);
        if(email is not null)await Deliver(store,mail,email,purpose,logger);
        // Same response for missing, ineligible and rate-limited addresses. Real provider I/O is queued.
        var remaining=TimeSpan.FromMilliseconds(500)-watch.Elapsed;
        if(remaining>TimeSpan.Zero)await Task.Delay(remaining,ctx.RequestAborted);
        return Results.Ok(new {message=GenericMessage});
    }
    internal static async Task<bool> Deliver(AccountStore store,AccountMail mail,string email,string purpose,ILogger logger) {
        var action=await store.IssueAction(email,purpose);
        if(action is null)return true;
        try {
            var verify=purpose=="verify";
            await mail.Send(action.User.Email,verify?"K-Lingo 이메일 인증":"K-Lingo 비밀번호 재설정",
                verify?"아래 링크에서 이메일 인증 버튼을 눌러 가입을 완료하세요. 링크는 30분 동안 한 번 사용할 수 있어요. 직접 요청하지 않았다면 이 메일을 무시하세요.":
                "아래 링크에서 새 비밀번호를 설정하세요. 링크는 15분 동안 한 번 사용할 수 있어요. 변경하면 모든 기기의 기존 로그인이 종료됩니다. 직접 요청하지 않았다면 이 메일을 무시하세요.",
                mail.Link(verify?"verify-email":"reset-password",action.Token));
            return true;
        } catch(AccountMailException) {
            logger.LogWarning("Account email could not be queued; a resend may be requested.");return false;
        }
    }
}

sealed partial class AccountStore
{
    public async Task<IssuedAction?> IssueAction(string email,string purpose) {
        if(purpose is not ("verify" or "reset"))throw new ArgumentException("Unsupported purpose.");
        var now=DateTime.UtcNow; var normal=email.ToUpperInvariant();
        var token=Convert.ToHexString(RandomNumberGenerator.GetBytes(32));var hash=HashSession(token);
        bool Eligible(Member u)=>purpose=="verify"?!u.EmailConfirmed:u.EmailConfirmed;
        var expires=now.AddMinutes(purpose=="verify"?30:15);
        if(Local) {
            await gate.WaitAsync();try {
                var data=Read();var member=data.Users.Find(u=>u.NormalizedEmail==normal);
                if(member is null || !Eligible(member) || data.Tokens.Any(t=>t.UserId==member.Id && t.Purpose==purpose && t.CreatedAtUtc>now.AddMinutes(-1)))return null;
                data.Tokens.RemoveAll(t=>t.UserId==member.Id && t.Purpose==purpose);
                data.Tokens.Add(new(hash,member.Id,purpose,now,expires));await Write(data);return new(member,token);
            }finally{gate.Release();}
        }
        await using var db=await Db();await using var tx=await db.BeginTransactionAsync();Member? user;
        await using(var find=new MySqlCommand($"SELECT {Columns} FROM AppUser WHERE NormalizedEmail=@email FOR UPDATE",db,tx)) {
            find.Parameters.AddWithValue("@email",normal);await using var r=await find.ExecuteReaderAsync();user=await r.ReadAsync()?ReadMember(r):null;
        }
        if(user is null || !Eligible(user))return null;
        await using(var recent=new MySqlCommand("SELECT CreatedAtUtc FROM AccountActionToken WHERE UserId=@user AND Purpose=@purpose",db,tx)) {
            recent.Parameters.AddWithValue("@user",user.Id);recent.Parameters.AddWithValue("@purpose",purpose);
            if(await recent.ExecuteScalarAsync() is DateTime at && at>now.AddMinutes(-1))return null;
        }
        await using(var issue=new MySqlCommand("""
            INSERT INTO AccountActionToken(TokenHash,UserId,Purpose,CreatedAtUtc,ExpiresAtUtc)
            VALUES(@hash,@user,@purpose,@at,@expires)
            ON DUPLICATE KEY UPDATE TokenHash=@hash,CreatedAtUtc=@at,ExpiresAtUtc=@expires
            """,db,tx)) {
            issue.Parameters.AddWithValue("@hash",hash);issue.Parameters.AddWithValue("@user",user.Id);issue.Parameters.AddWithValue("@purpose",purpose);
            issue.Parameters.AddWithValue("@at",now);issue.Parameters.AddWithValue("@expires",expires);await issue.ExecuteNonQueryAsync();
        }
        await tx.CommitAsync();return new(user,token);
    }

    public async Task<string?> ConsumeAction(string? token,string purpose,string? password) {
        if(token?.Length!=64 || !token.All(Uri.IsHexDigit))return null;
        var hash=HashSession(token);var now=DateTime.UtcNow;
        var newHash=password is null?null:hasher.HashPassword(dummy,password);
        if(Local) {
            await gate.WaitAsync();try {
                var data=Read();var action=data.Tokens.Find(t=>t.Hash==hash && t.Purpose==purpose && t.ExpiresAtUtc>now);
                if(action is null)return null;
                var member=data.Users.Find(u=>u.Id==action.UserId);if(member is null)return null;
                if(purpose=="verify") {
                    data.Users[data.Users.IndexOf(member)]=member with {EmailConfirmed=true};
                    data.Tokens.RemoveAll(t=>t.UserId==member.Id && t.Purpose=="verify");
                } else {
                    if(!member.EmailConfirmed || newHash is null)return null;
                    data.Users[data.Users.IndexOf(member)]=member with {PasswordHash=newHash,FailedLogins=0,LockoutEndUtc=null};
                    data.Tokens.RemoveAll(t=>t.UserId==member.Id);data.Sessions.RemoveAll(s=>s.UserId==member.Id);
                }
                await Write(data);return member.Id;
            }finally{gate.Release();}
        }
        await using var db=await Db();string? userId;
        await using(var lookup=new MySqlCommand("SELECT UserId FROM AccountActionToken WHERE TokenHash=@hash AND Purpose=@purpose",db)) {
            lookup.Parameters.AddWithValue("@hash",hash);lookup.Parameters.AddWithValue("@purpose",purpose);userId=await lookup.ExecuteScalarAsync() as string;
        }
        if(userId is null)return null;
        await using var tx=await db.BeginTransactionAsync();Member? user;
        // All issuance, consumption and session creation lock the member first, then the token.
        await using(var find=new MySqlCommand($"SELECT {Columns} FROM AppUser WHERE Id=@user FOR UPDATE",db,tx)) {
            find.Parameters.AddWithValue("@user",userId);await using var r=await find.ExecuteReaderAsync();user=await r.ReadAsync()?ReadMember(r):null;
        }
        if(user is null)return null;
        await using(var check=new MySqlCommand("SELECT ExpiresAtUtc FROM AccountActionToken WHERE TokenHash=@hash AND UserId=@user AND Purpose=@purpose FOR UPDATE",db,tx)) {
            check.Parameters.AddWithValue("@hash",hash);check.Parameters.AddWithValue("@user",userId);check.Parameters.AddWithValue("@purpose",purpose);
            if(await check.ExecuteScalarAsync() is not DateTime expiry || expiry<=DateTime.UtcNow)return null;
        }
        if(purpose=="verify") {
            await using var verify=new MySqlCommand("INSERT IGNORE INTO MemberEmailVerification(UserId,ConfirmedAtUtc) VALUES(@user,UTC_TIMESTAMP(6))",db,tx);
            verify.Parameters.AddWithValue("@user",userId);await verify.ExecuteNonQueryAsync();
        } else {
            if(!user.EmailConfirmed || newHash is null)return null;
            await using(var update=new MySqlCommand("UPDATE AppUser SET PasswordHash=@hash,FailedLogins=0,LockoutEndUtc=NULL WHERE Id=@user",db,tx)) {
                update.Parameters.AddWithValue("@hash",newHash);update.Parameters.AddWithValue("@user",userId);await update.ExecuteNonQueryAsync();
            }
            foreach(var table in new[]{"AuthSession","MemberDailyReminder"}) {
                await using var revoke=new MySqlCommand($"DELETE FROM {table} WHERE UserId=@user",db,tx);
                revoke.Parameters.AddWithValue("@user",userId);await revoke.ExecuteNonQueryAsync();
            }
        }
        await using(var consume=new MySqlCommand("DELETE FROM AccountActionToken WHERE UserId=@user"+(purpose=="verify"?" AND Purpose='verify'":""),db,tx)) {
            consume.Parameters.AddWithValue("@user",userId);await consume.ExecuteNonQueryAsync();
        }
        await tx.CommitAsync();return userId;
    }
}

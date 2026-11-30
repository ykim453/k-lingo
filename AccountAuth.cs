using System.Net;
using System.Net.Mail;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using MySqlConnector;

record RegisterAccount(string? Email, string? Password, string? DisplayName);
record LoginAccount(string? Email, string? Password);
record Member(string Id, string Email, string NormalizedEmail, string DisplayName, string PasswordHash,
    int FailedLogins, DateTime? LockoutEndUtc, DateTime CreatedAt, bool EmailConfirmed=false);
record MemberSession(string Id, string UserId, DateTime ExpiresAt);
record LocalAccounts(List<Member> Users, List<MemberSession> Sessions) {
    public List<RecoveryToken> Tokens {get;init;} = [];
}

static class AccountAuth
{
    const string Scheme = CookieAuthenticationDefaults.AuthenticationScheme;
    public static string UserId(HttpContext ctx) => ctx.User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new InvalidOperationException("An authenticated member is required.");
    static object Public(Member member) => new { member.Id, member.Email, member.DisplayName };

    public static void Configure(WebApplicationBuilder builder)
    {
        builder.Services.AddSingleton<AccountStore>();
        builder.Services.AddSingleton<AccountMail>();
        builder.Services.AddHostedService<AccountMailWorker>();
        builder.Services.AddHttpClient("accountMail",c=>c.Timeout=TimeSpan.FromSeconds(30))
            .ConfigurePrimaryHttpMessageHandler(()=>new HttpClientHandler {AllowAutoRedirect=false});
        var keys = Directory.CreateDirectory(Path.Combine(builder.Environment.ContentRootPath,"App_Data","keys"));
        var protection = builder.Services.AddDataProtection().SetApplicationName("K-Lingo.Members")
            .PersistKeysToFileSystem(keys);
        if (OperatingSystem.IsWindows()) protection.ProtectKeysWithDpapi();
        builder.Services.AddAntiforgery(o => {
            o.HeaderName="X-CSRF-TOKEN"; o.Cookie.Name="klingo-csrf";
            o.Cookie.HttpOnly=true; o.Cookie.SameSite=SameSiteMode.Strict;
            o.Cookie.SecurePolicy=CookieSecurePolicy.SameAsRequest;
        });
        builder.Services.AddAuthentication(Scheme).AddCookie(o => {
            o.Cookie.Name="klingo-member"; o.Cookie.HttpOnly=true; o.Cookie.SameSite=SameSiteMode.Strict;
            o.Cookie.SecurePolicy=CookieSecurePolicy.SameAsRequest;
            o.ExpireTimeSpan=TimeSpan.FromDays(7); o.SlidingExpiration=false;
            o.Events.OnRedirectToLogin=ctx=> { ctx.Response.StatusCode=401; return ctx.Response.WriteAsJsonAsync(new {error="로그인 후 이용해 주세요."}); };
            o.Events.OnRedirectToAccessDenied=ctx=> {ctx.Response.StatusCode=403; return Task.CompletedTask;};
            o.Events.OnValidatePrincipal=async ctx=> {
                var id=ctx.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
                var sid=ctx.Principal?.FindFirstValue("session");
                if(id is null || sid is null || !await ctx.HttpContext.RequestServices.GetRequiredService<AccountStore>().ValidSession(id,sid)) {
                    ctx.RejectPrincipal(); await ctx.HttpContext.SignOutAsync(Scheme);
                }
            };
        });
        builder.Services.AddAuthorization();
        builder.Services.AddRateLimiter(o => {
            o.AddPolicy("guest-learning",ctx => RateLimitPartition.GetFixedWindowLimiter(
                ctx.Connection.RemoteIpAddress?.ToString()??"unknown", _=>new FixedWindowRateLimiterOptions {
                    PermitLimit=60, Window=TimeSpan.FromMinutes(1), QueueLimit=0, AutoReplenishment=true
                }));
            o.AddPolicy("recovery",ctx => RateLimitPartition.GetFixedWindowLimiter(
                ctx.Connection.RemoteIpAddress?.ToString()??"unknown", _=>new FixedWindowRateLimiterOptions {
                    PermitLimit=20, Window=TimeSpan.FromMinutes(1), QueueLimit=0, AutoReplenishment=true
                }));
            o.AddPolicy("accounts",ctx => RateLimitPartition.GetFixedWindowLimiter(
                ctx.Connection.RemoteIpAddress?.ToString()??"unknown", _=>new FixedWindowRateLimiterOptions {
                    PermitLimit=20, Window=TimeSpan.FromMinutes(1), QueueLimit=0, AutoReplenishment=true
                }));
            o.OnRejected=async (ctx,ct)=> {
                ctx.HttpContext.Response.StatusCode=429; ctx.HttpContext.Response.Headers.RetryAfter="60";
                await ctx.HttpContext.Response.WriteAsJsonAsync(new {error="시도가 너무 많아요. 잠시 후 다시 시도해 주세요."},ct);
            };
        });
    }

    public static async Task Guard(HttpContext ctx, RequestDelegate next)
    {
        if (!ctx.Request.Path.StartsWithSegments("/api")) {await next(ctx); return;}
        ctx.Response.Headers.CacheControl="no-cache, no-store";
        ctx.Response.Headers.Pragma="no-cache";
        // Local development may use HTTP; public membership traffic must use HTTPS.
        var host=ctx.Request.Host.Host;
        var localHost=host.Equals("localhost",StringComparison.OrdinalIgnoreCase) ||
            (IPAddress.TryParse(host,out var hostAddress) && IPAddress.IsLoopback(hostAddress));
        if (!ctx.Request.IsHttps && !(localHost && ctx.Connection.RemoteIpAddress is { } ip && IPAddress.IsLoopback(ip))) {
            ctx.Response.StatusCode=400;
            await ctx.Response.WriteAsJsonAsync(new {error="회원 기능은 HTTPS 연결에서 이용해 주세요."}); return;
        }
        if (ctx.Request.Method is "POST" or "PUT" or "PATCH" or "DELETE") {
            var origin=ctx.Request.Headers.Origin.ToString();
            if(!ctx.Request.Headers.ContainsKey("X-KLingo") ||
               (origin.Length>0 && (!Uri.TryCreate(origin,UriKind.Absolute,out var uri) ||
                 !string.Equals(uri.Authority,ctx.Request.Host.Value,StringComparison.OrdinalIgnoreCase) || uri.Scheme!=ctx.Request.Scheme))) {
                ctx.Response.StatusCode=403; await ctx.Response.WriteAsJsonAsync(new {error="요청 출처를 확인할 수 없어요."}); return;
            }
            try {await ctx.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(ctx);}
            catch(AntiforgeryValidationException) {
                ctx.Response.StatusCode=403; await ctx.Response.WriteAsJsonAsync(new {error="화면을 새로 고친 뒤 다시 시도해 주세요.",code="csrf"}); return;
            }
        }
        await next(ctx);
    }

    public static void Map(WebApplication app)
    {
        app.MapGet("/api/auth/me",async (HttpContext ctx,AccountStore store,IAntiforgery csrf,AccountMail mail)=> {
            Member? member=ctx.User.Identity?.IsAuthenticated==true?await store.Find(UserId(ctx)):null;
            return Results.Ok(new {user=member is null?null:Public(member),csrfToken=csrf.GetAndStoreTokens(ctx).RequestToken,mailPreview=mail.PreviewEnabled});
        });
        app.MapPost("/api/auth/register",async (RegisterAccount input,HttpContext ctx,AccountStore store,AccountMail mail)=> {
            if(ctx.User.Identity?.IsAuthenticated==true) return Results.Conflict(new {error="로그아웃 후 새 계정을 만들어 주세요."});
            var email=NormalizeEmail(input.Email); var name=input.DisplayName?.Trim();
            if(email is null || input.Password is null || input.Password.Length<12 || input.Password.Length>128 ||
                string.IsNullOrWhiteSpace(name) || name.Length<2 || name.Length>40 || name.Any(char.IsControl))
                return Results.BadRequest(new {error="올바른 이메일, 2~40자 닉네임, 12~128자 비밀번호를 입력해 주세요."});
            if(!mail.Ready)return Results.Json(new {error="메일 발송 준비 중이에요. 잠시 후 다시 이용해 주세요."},statusCode:503);
            var user=await store.Create(email,name,input.Password);
            if(user is null) return Results.Conflict(new {error="이미 가입된 이메일이에요. 로그인해 주세요."});
            if(!await AccountRecovery.Deliver(store,mail,email,"verify",app.Logger))
                return Results.Json(new {error="계정은 생성되었지만 메일 발송을 준비하지 못했어요. 인증 메일 재전송을 이용해 주세요."},statusCode:503);
            return Results.Ok(new {requiresVerification=true,message="이메일 인증을 완료한 뒤 로그인해 주세요."});
        }).RequireRateLimiting("accounts");
        app.MapPost("/api/auth/login",async (LoginAccount input,HttpContext ctx,AccountStore store,IConfiguration config)=> {
            var email=NormalizeEmail(input.Email);
            if(email is null || input.Password is null || input.Password.Length>128)
                return Results.Json(new {error="이메일 또는 비밀번호를 확인해 주세요."},statusCode:401);
            var user=await store.Authenticate(email,input.Password);
            if(user is null) return Results.Json(new {error="이메일 또는 비밀번호를 확인해 주세요. 반복해서 실패했다면 15분 후 다시 시도해 주세요."},statusCode:401);
            if(!user.EmailConfirmed)return Results.Json(new {error="이메일 인증 후 로그인해 주세요. 인증 메일을 다시 받을 수 있어요.",code="email_unverified"},statusCode:403);
            if(ctx.User.Identity?.IsAuthenticated==true) {
                await DailyPush.RemoveCurrentDeviceAsync(ctx,config);
                await store.Revoke(ctx.User.FindFirstValue("session")!);
            }
            if(!await SignIn(ctx,store,user))return Results.Json(new {error="계정 상태가 변경되었어요. 다시 로그인해 주세요."},statusCode:401);
            return Results.Ok(new {user=Public(user)});
        }).RequireRateLimiting("accounts");
        app.MapPost("/api/auth/logout",async (HttpContext ctx,AccountStore store,IConfiguration config)=> {
            await DailyPush.RemoveCurrentDeviceAsync(ctx,config);
            await store.Revoke(ctx.User.FindFirstValue("session")!);
            await ctx.SignOutAsync(Scheme); return Results.NoContent();
        }).RequireAuthorization();
        AccountRecovery.Map(app);
        AccountMail.MapPreview(app);
    }
    internal static string? NormalizeEmail(string? email) {
        if(string.IsNullOrWhiteSpace(email) || email.Length>254) return null;
        email=email.Trim();
        if(email.Any(char.IsControl) || !MailAddress.TryCreate(email,out var parsed) || parsed.Address!=email || !parsed.Host.Contains('.')) return null;
        return email;
    }
    static async Task<bool> SignIn(HttpContext ctx,AccountStore store,Member member) {
        var expires=DateTime.UtcNow.AddDays(7); var sid=await store.NewSession(member,expires);
        if(sid is null)return false;
        var principal=new ClaimsPrincipal(new ClaimsIdentity(new[] {
            new Claim(ClaimTypes.NameIdentifier,member.Id), new Claim(ClaimTypes.Name,member.DisplayName),new Claim("session",sid)
        },Scheme));
        await ctx.SignInAsync(Scheme,principal,new AuthenticationProperties {IsPersistent=true,ExpiresUtc=new DateTimeOffset(expires)});
        return true;
    }
}

sealed partial class AccountStore
{
    readonly string? connection;
    readonly string path;
    readonly SemaphoreSlim gate=new(1);
    readonly PasswordHasher<Member> hasher=new(Options.Create(new PasswordHasherOptions {IterationCount=210000}));
    readonly Member dummy;
    public AccountStore(IConfiguration config,IWebHostEnvironment env) {
        connection=config.GetConnectionString("MySql"); path=Path.Combine(env.ContentRootPath,"App_Data","accounts.json");
        dummy=new("","","","","",0,null,DateTime.UtcNow);
        dummy=dummy with {PasswordHash=hasher.HashPassword(dummy,Convert.ToHexString(RandomNumberGenerator.GetBytes(32)))};
    }
    bool Local=>string.IsNullOrWhiteSpace(connection);
    LocalAccounts Read()=>File.Exists(path)?JsonSerializer.Deserialize<LocalAccounts>(File.ReadAllText(path))!:new([],[]);
    async Task Write(LocalAccounts data) {
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        await File.WriteAllTextAsync(path+".tmp",JsonSerializer.Serialize(data));File.Move(path+".tmp",path,true);
    }
    async Task<MySqlConnection> Db() {var db=new MySqlConnection(connection);await db.OpenAsync();return db;}
    static Member ReadMember(MySqlDataReader r)=>new(r.GetString(0),r.GetString(1),r.GetString(2),r.GetString(3),r.GetString(4),r.GetInt32(5),r.IsDBNull(6)?null:DateTime.SpecifyKind(r.GetDateTime(6),DateTimeKind.Utc),DateTime.SpecifyKind(r.GetDateTime(7),DateTimeKind.Utc),r.GetBoolean(8));
    const string Columns="Id,Email,NormalizedEmail,DisplayName,PasswordHash,FailedLogins,LockoutEndUtc,CreatedAt,EXISTS(SELECT 1 FROM MemberEmailVerification v WHERE v.UserId=AppUser.Id) AS EmailConfirmed";
    public async Task<Member?> Find(string id) {
        if(Local){await gate.WaitAsync();try{return Read().Users.Find(u=>u.Id==id);}finally{gate.Release();}}
        await using var db=await Db();await using var cmd=new MySqlCommand($"SELECT {Columns} FROM AppUser WHERE Id=@id",db);
        cmd.Parameters.AddWithValue("@id",id);await using var r=await cmd.ExecuteReaderAsync();return await r.ReadAsync()?ReadMember(r):null;
    }
    public async Task<Member?> Create(string email,string name,string password) {
        var user=new Member(Guid.NewGuid().ToString("N"),email,email.ToUpperInvariant(),name,"",0,null,DateTime.UtcNow);
        user=user with {PasswordHash=hasher.HashPassword(user,password)};
        if(Local){await gate.WaitAsync();try{
            var data=Read();if(data.Users.Any(u=>u.NormalizedEmail==user.NormalizedEmail))return null;
            data.Users.Add(user);await Write(data);return user;
        }finally{gate.Release();}}
        await using var db=await Db();await using var cmd=new MySqlCommand("INSERT INTO AppUser(Id,Email,NormalizedEmail,DisplayName,PasswordHash,CreatedAt) VALUES(@id,@email,@normal,@name,@hash,@at)",db);
        cmd.Parameters.AddWithValue("@id",user.Id);cmd.Parameters.AddWithValue("@email",email);cmd.Parameters.AddWithValue("@normal",user.NormalizedEmail);
        cmd.Parameters.AddWithValue("@name",name);cmd.Parameters.AddWithValue("@hash",user.PasswordHash);cmd.Parameters.AddWithValue("@at",user.CreatedAt);
        try{await cmd.ExecuteNonQueryAsync();return user;}catch(MySqlException ex)when(ex.Number==1062){return null;}
    }
    (Member Updated,bool Ok) Verify(Member user,string password) {
        var result=hasher.VerifyHashedPassword(user,user.PasswordHash,password);
        if(user.LockoutEndUtc>DateTime.UtcNow)return (user,false);
        if(result==PasswordVerificationResult.Failed) {
            var failures=user.LockoutEndUtc.HasValue?1:user.FailedLogins+1;
            return (user with {FailedLogins=failures,LockoutEndUtc=failures>=5?DateTime.UtcNow.AddMinutes(15):null},false);
        }
        return (user with {FailedLogins=0,LockoutEndUtc=null,PasswordHash=result==PasswordVerificationResult.SuccessRehashNeeded?hasher.HashPassword(user,password):user.PasswordHash},true);
    }
    public async Task<Member?> Authenticate(string email,string password) {
        var normal=email.ToUpperInvariant();
        if(Local){await gate.WaitAsync();try{
            var data=Read();var user=data.Users.Find(u=>u.NormalizedEmail==normal);
            if(user is null){hasher.VerifyHashedPassword(dummy,dummy.PasswordHash,password);return null;}
            var (updated,ok)=Verify(user,password);data.Users[data.Users.IndexOf(user)]=updated;await Write(data);return ok?updated:null;
        }finally{gate.Release();}}
        await using var db=await Db();await using var tx=await db.BeginTransactionAsync();Member? account;
        await using(var cmd=new MySqlCommand($"SELECT {Columns} FROM AppUser WHERE NormalizedEmail=@email FOR UPDATE",db,tx)) {
            cmd.Parameters.AddWithValue("@email",normal);await using var r=await cmd.ExecuteReaderAsync();account=await r.ReadAsync()?ReadMember(r):null;
        }
        if(account is null){hasher.VerifyHashedPassword(dummy,dummy.PasswordHash,password);await tx.CommitAsync();return null;}
        var (member,success)=Verify(account,password);
        await using(var cmd=new MySqlCommand("UPDATE AppUser SET PasswordHash=@hash,FailedLogins=@fail,LockoutEndUtc=@until WHERE Id=@id",db,tx)) {
            cmd.Parameters.AddWithValue("@hash",member.PasswordHash);cmd.Parameters.AddWithValue("@fail",member.FailedLogins);
            cmd.Parameters.AddWithValue("@until",member.LockoutEndUtc);cmd.Parameters.AddWithValue("@id",member.Id);await cmd.ExecuteNonQueryAsync();
        }
        await tx.CommitAsync();return success?member:null;
    }
    static string HashSession(string token)=>Convert.ToHexString(SHA256.HashData(Encoding.ASCII.GetBytes(token)));
    public async Task<string?> NewSession(Member member,DateTime expires) {
        var userId=member.Id;
        var token=Convert.ToHexString(RandomNumberGenerator.GetBytes(32));var id=HashSession(token);
        if(Local){await gate.WaitAsync();try{var data=Read();
            if(!data.Users.Any(u=>u.Id==userId && u.EmailConfirmed && u.PasswordHash==member.PasswordHash))return null;
            data.Sessions.RemoveAll(s=>s.ExpiresAt<DateTime.UtcNow);data.Sessions.Add(new(id,userId,expires));await Write(data);
        }finally{gate.Release();}}
        else {await using var db=await Db();
            await using var tx=await db.BeginTransactionAsync();
            await using(var check=new MySqlCommand($"SELECT {Columns} FROM AppUser WHERE Id=@id FOR UPDATE",db,tx)) {
                check.Parameters.AddWithValue("@id",userId);await using var reader=await check.ExecuteReaderAsync();
                if(!await reader.ReadAsync())return null;
                var current=ReadMember(reader);if(!current.EmailConfirmed || current.PasswordHash!=member.PasswordHash)return null;
            }
            await using(var prune=new MySqlCommand("DELETE FROM AuthSession WHERE UserId=@user AND ExpiresAt<=UTC_TIMESTAMP(6)",db,tx)) {
                prune.Parameters.AddWithValue("@user",userId);await prune.ExecuteNonQueryAsync();
            }
            await using var cmd=new MySqlCommand("INSERT INTO AuthSession(Id,UserId,ExpiresAt) VALUES(@id,@user,@expires)",db,tx);
            cmd.Parameters.AddWithValue("@id",id);cmd.Parameters.AddWithValue("@user",userId);cmd.Parameters.AddWithValue("@expires",expires);await cmd.ExecuteNonQueryAsync();await tx.CommitAsync();}
        return token;
    }
    public async Task<bool> ValidSession(string userId,string token) {
        if(token.Length!=64 || !token.All(Uri.IsHexDigit))return false;
        var id=HashSession(token);
        if(Local){await gate.WaitAsync();try{var data=Read();return data.Users.Any(u=>u.Id==userId&&u.EmailConfirmed)&&data.Sessions.Any(s=>s.Id==id&&s.UserId==userId&&s.ExpiresAt>DateTime.UtcNow);}finally{gate.Release();}}
        await using var db=await Db();await using var cmd=new MySqlCommand("SELECT 1 FROM AuthSession s JOIN MemberEmailVerification v ON v.UserId=s.UserId WHERE s.Id=@id AND s.UserId=@user AND s.ExpiresAt>UTC_TIMESTAMP(6)",db);
        cmd.Parameters.AddWithValue("@id",id);cmd.Parameters.AddWithValue("@user",userId);return await cmd.ExecuteScalarAsync() is not null;
    }
    public async Task Revoke(string token) {
        var id=HashSession(token);
        if(Local){await gate.WaitAsync();try{var data=Read();data.Sessions.RemoveAll(s=>s.Id==id);await Write(data);}finally{gate.Release();}return;}
        await using var db=await Db();await using var cmd=new MySqlCommand("DELETE FROM AuthSession WHERE Id=@id",db);
        cmd.Parameters.AddWithValue("@id",id);await cmd.ExecuteNonQueryAsync();
    }
}

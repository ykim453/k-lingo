using MySqlConnector;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
if (args.Contains("--generate-push-keys")) {
    var keys = WebPush.VapidHelper.GenerateVapidKeys();
    Console.WriteLine(JsonSerializer.Serialize(new Dictionary<string,string> {["Push:PublicKey"]=keys.PublicKey, ["Push:PrivateKey"]=keys.PrivateKey}));
    return;
}
builder.Services.AddHostedService<DailyPush>();
AccountAuth.Configure(builder);
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = 64 * 1024);
builder.Services.AddHttpClient("localTutor", client => {
    client.BaseAddress = new Uri("http://127.0.0.1:11434/");
    client.Timeout = TimeSpan.FromSeconds(45);
});
var app = builder.Build();
app.Use(async (ctx, next) => {
    try { await next(); }
    catch (Exception ex) when (ex is MySqlException or InvalidOperationException) { app.Logger.LogError(ex, "Database operation failed"); ctx.Response.StatusCode = 503; await ctx.Response.WriteAsJsonAsync(new { error = "MySQL 연결과 database.sql 실행 여부를 확인하세요." }); }
});
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.Use(AccountAuth.Guard);
AccountAuth.Map(app);
MemberVocabulary.Map(app);
DailyPush.MapRoutes(app);
CoursePractice.Map(app);
var demo = string.IsNullOrWhiteSpace(builder.Configuration.GetConnectionString("MySql")) ? new LocalStudy(app.Environment.ContentRootPath) : null;
var lessons = JsonSerializer.Deserialize<List<Lesson>>(File.ReadAllText(Path.Combine(app.Environment.ContentRootPath, "Data", "lessons.json")), new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;
async Task<MySqlConnection> OpenDb() {
    var cs = builder.Configuration.GetConnectionString("MySql");
    if (string.IsNullOrWhiteSpace(cs)) throw new InvalidOperationException("Connection string is missing");
    var db = new MySqlConnection(cs); await db.OpenAsync(); return db;
}
app.MapGet("/api/lessons", () => lessons.Select(l => new { l.Id, l.Title, l.Topic, l.Icon, l.Description, l.Segments, Questions = l.Questions.Select(q => new { q.Id, q.Text, q.Choices }) }));
app.MapGet("/api/state", async (HttpContext ctx) => {
    var userId=AccountAuth.UserId(ctx);
    if (demo != null) return Results.Ok(demo.State(userId));
    await using var db = await OpenDb();
    var saved = new List<int>(); var progress = new List<object>();
    await using (var cmd = new MySqlCommand("SELECT SegmentId FROM MemberSavedExpressions WHERE UserId=@user", db)) {
        cmd.Parameters.AddWithValue("@user",userId);
        await using var reader=await cmd.ExecuteReaderAsync();while(await reader.ReadAsync())saved.Add(reader.GetInt32(0));
    }
    await using (var cmd = new MySqlCommand("SELECT ContentId, LastScore, CompletedAt FROM MemberLearningProgress WHERE UserId=@user", db)) {
        cmd.Parameters.AddWithValue("@user",userId);
        await using var reader=await cmd.ExecuteReaderAsync();while(await reader.ReadAsync())progress.Add(new {contentId=reader.GetInt32(0),score=reader.GetInt32(1),completedAt=DateTime.SpecifyKind(reader.GetDateTime(2),DateTimeKind.Utc)});
    }
    return Results.Ok(new { saved, progress });
}).RequireAuthorization();
app.MapPost("/api/saved/{id:int}", async (int id,HttpContext ctx) => {
    var userId=AccountAuth.UserId(ctx);
    if (!lessons.Any(l => l.Segments.Any(s => s.Id == id))) return Results.NotFound();
    if (demo != null) { demo.Save(userId,id,true); return Results.Ok(); }
    await using var db = await OpenDb(); await using var cmd = new MySqlCommand("INSERT IGNORE INTO MemberSavedExpressions (UserId,SegmentId) VALUES (@user,@id)", db); cmd.Parameters.AddWithValue("@user",userId);cmd.Parameters.AddWithValue("@id", id); await cmd.ExecuteNonQueryAsync(); return Results.Ok();
}).RequireAuthorization();
app.MapDelete("/api/saved/{id:int}", async (int id,HttpContext ctx) => {
    var userId=AccountAuth.UserId(ctx);
    if (demo != null) { demo.Save(userId,id,false); return Results.Ok(); }
    await using var db = await OpenDb(); await using var cmd = new MySqlCommand("DELETE FROM MemberSavedExpressions WHERE UserId=@user AND SegmentId=@id", db);cmd.Parameters.AddWithValue("@user",userId); cmd.Parameters.AddWithValue("@id", id); await cmd.ExecuteNonQueryAsync(); return Results.Ok();
}).RequireAuthorization();
async Task<IResult> SubmitQuiz(int id, Submission submission,HttpContext ctx,bool persist) {
    var lesson = lessons.FirstOrDefault(l => l.Id == id); if (lesson == null) return Results.NotFound();
    if (submission.Answers == null || submission.Answers.Length != lesson.Questions.Count || submission.Answers.Where((a,i) => a < 0 || a >= lesson.Questions[i].Choices.Length).Any()) return Results.BadRequest(new { error = "모든 문제의 보기를 선택하세요." });
    var results = lesson.Questions.Select((q,i) => new { correct = q.Answer == submission.Answers[i], answer = q.Answer, explanation = q.Explanation }).ToArray();
    var score = (int)Math.Round(results.Count(r => r.correct) * 100.0 / results.Length);
    if (!persist) return Results.Ok(new {score,results});
    var userId=AccountAuth.UserId(ctx);
    if (demo != null) { demo.Score(userId,id,score); return Results.Ok(new {score,results}); }
    await using var db = await OpenDb(); await using var cmd = new MySqlCommand("INSERT INTO MemberLearningProgress (UserId,ContentId,LastScore,CompletedAt) VALUES (@user,@id,@score,UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE LastScore=@score,CompletedAt=UTC_TIMESTAMP()", db);cmd.Parameters.AddWithValue("@user",userId); cmd.Parameters.AddWithValue("@id", id); cmd.Parameters.AddWithValue("@score", score); await cmd.ExecuteNonQueryAsync();
    return Results.Ok(new { score, results });
}
app.MapPost("/api/quiz/{id:int}", (int id,Submission submission,HttpContext ctx)=>SubmitQuiz(id,submission,ctx,true)).RequireAuthorization();
app.MapPost("/api/guest/quiz/{id:int}", (int id,Submission submission,HttpContext ctx)=>SubmitQuiz(id,submission,ctx,false)).RequireRateLimiting("guest-learning");
app.MapPost("/api/correction", SentenceTutor.CheckAsync).RequireAuthorization();
app.MapPost("/api/guest/correction", SentenceTutor.CheckAsync).RequireRateLimiting("guest-learning");
app.Run();
record Segment(int Id, double Start, double End, string Ko, string En, string Note);
record Question(int Id, string Text, string[] Choices, int Answer, string Explanation);
record Lesson(int Id, string Title, string Topic, string Icon, string Description, List<Segment> Segments, List<Question> Questions);
record Submission(int[] Answers);

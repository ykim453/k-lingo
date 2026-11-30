using System.Globalization;
using System.Text.Json;
using MySqlConnector;

record DailyWordUpdate(string? Day,string? Word,bool Learned);

static class MemberVocabulary
{
    public static void Map(WebApplication app) {
        var store=new MemberWordStore(app.Configuration,app.Environment.ContentRootPath);
        app.MapGet("/api/daily/progress",async (string? day,HttpContext ctx)=> {
            if(!ValidDay(day))return Results.BadRequest(new {error="올바른 날짜를 선택해 주세요."});
            return Results.Ok(new {day,words=await store.Read(AccountAuth.UserId(ctx),day!)});
        }).RequireAuthorization();
        app.MapPost("/api/daily/progress",async (DailyWordUpdate input,HttpContext ctx)=> {
            if(!ValidDay(input.Day) || string.IsNullOrWhiteSpace(input.Word) || input.Word.Length>80 || input.Word.Any(char.IsControl))
                return Results.BadRequest(new {error="단어와 학습 날짜를 확인해 주세요."});
            await store.Update(AccountAuth.UserId(ctx),input.Day!,input.Word.Trim().Normalize(),input.Learned);
            return Results.NoContent();
        }).RequireAuthorization();
    }
    static bool ValidDay(string? day)=>DateOnly.TryParseExact(day,"yyyy-MM-dd",CultureInfo.InvariantCulture,DateTimeStyles.None,out _);
}

sealed class MemberWordStore(IConfiguration config,string root)
{
    readonly SemaphoreSlim gate=new(1);
    string? Connection=>config.GetConnectionString("MySql");
    string PathFor(string user)=>Path.Combine(root,"App_Data","members",user,"words.json");
    Dictionary<string,HashSet<string>> Load(string path)=>File.Exists(path)?JsonSerializer.Deserialize<Dictionary<string,HashSet<string>>>(File.ReadAllText(path))!:new();
    public async Task<string[]> Read(string user,string day) {
        if(string.IsNullOrWhiteSpace(Connection)) {
            await gate.WaitAsync();try{return Load(PathFor(user)).GetValueOrDefault(day)?.Order().ToArray()??[];}finally{gate.Release();}
        }
        await using var db=new MySqlConnection(Connection);await db.OpenAsync();
        await using var cmd=new MySqlCommand("SELECT Word FROM MemberDailyWords WHERE UserId=@user AND Day=@day ORDER BY Word",db);
        cmd.Parameters.AddWithValue("@user",user);cmd.Parameters.AddWithValue("@day",day);
        await using var reader=await cmd.ExecuteReaderAsync();var words=new List<string>();while(await reader.ReadAsync())words.Add(reader.GetString(0));return words.ToArray();
    }
    public async Task Update(string user,string day,string word,bool learned) {
        if(string.IsNullOrWhiteSpace(Connection)) {
            await gate.WaitAsync();try {
                var path=PathFor(user);var data=Load(path);if(!data.ContainsKey(day))data[day]=new();
                if(learned)data[day].Add(word);else data[day].Remove(word);
                Directory.CreateDirectory(Path.GetDirectoryName(path)!);
                await File.WriteAllTextAsync(path+".tmp",JsonSerializer.Serialize(data));File.Move(path+".tmp",path,true);
            }finally{gate.Release();}return;
        }
        await using var db=new MySqlConnection(Connection);await db.OpenAsync();
        await using var cmd=new MySqlCommand(learned?
            "INSERT IGNORE INTO MemberDailyWords(UserId,Day,Word,CreatedAt) VALUES(@user,@day,@word,UTC_TIMESTAMP(6))":
            "DELETE FROM MemberDailyWords WHERE UserId=@user AND Day=@day AND Word=@word",db);
        cmd.Parameters.AddWithValue("@user",user);cmd.Parameters.AddWithValue("@day",day);cmd.Parameters.AddWithValue("@word",word);await cmd.ExecuteNonQueryAsync();
    }
}

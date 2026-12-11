using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using MySqlConnector;

record ListeningItem(string Id, string Answer);
record CourseNote(string Title, string Explanation, string Example, string Translation);
record Course(string Id, string Level, string Title, string Objective, string[] Topics, string[] Prompts, string[] Examples, ListeningItem[] Items,
    string? TitleEnglish=null, string? ObjectiveEnglish=null, CourseNote[]? Notes=null);
record ListeningPost(Guid RequestId, string? ItemId, string? Text);
record WritingPost(Guid RequestId, string? LessonId, string[]? Sentences, string? Language = null);
record Change(string Kind, string Entered, string Expected);
record Attempt(Guid RequestId, string LessonId, string TaskId, string Type, JsonElement Answer, JsonElement Feedback, int? Score, DateTime CreatedAt);
record SentenceFeedback(string Original, string Suggested, string[] Reasons, string Mode);

static class CoursePractice
{
    internal static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    static object PublicCourse(Course c) => new {c.Id,c.Level,c.Title,c.Objective,c.Topics,c.Prompts,c.Examples,c.TitleEnglish,c.ObjectiveEnglish,notes=c.Notes??[],
        sentenceCount=c.Prompts.Length, items=c.Items.Select(i=>new {i.Id,audio=$"study/audio/{i.Id}.wav"})};

    public static void Map(WebApplication app) {
        var path=Path.Combine(app.Environment.ContentRootPath,"Data","course.json");
        var courses=JsonSerializer.Deserialize<Course[]>(File.ReadAllText(path),Json)!;
        var items=courses.SelectMany(c=>c.Items.Select(i=>(Course:c,Item:i))).ToDictionary(x=>x.Item.Id);
        var store=new PracticeStore(app.Configuration,app.Environment.ContentRootPath);
        app.MapGet("/api/course",()=>courses.Select(PublicCourse));
        app.MapGet("/api/course/{id}",(string id)=>courses.FirstOrDefault(c=>c.Id==id) is { } c ? Results.Ok(PublicCourse(c)) : Results.NotFound());
        app.MapGet("/api/practice/history",async Task<IResult> (HttpContext ctx)=>Results.Ok(await store.History(AccountAuth.UserId(ctx)))).RequireAuthorization();
        async Task<IResult> Dictation(ListeningPost post,HttpContext ctx,bool persist) {
            if (post.RequestId==Guid.Empty || post.ItemId is null || !items.TryGetValue(post.ItemId,out var pair) ||
                string.IsNullOrWhiteSpace(post.Text) || post.Text.Length>360 || Normalize(post.Text).Length==0)
                return Results.BadRequest(new {error="듣고 쓴 문장을 입력해 주세요."});
            var (score,differences)=Grade(post.Text,pair.Item.Answer);
            var row=Make(post.RequestId,pair.Course.Id,post.ItemId,"dictation",post.Text,
                new {reference=pair.Item.Answer,score,differences},score);
            return persist ? await store.Result(AccountAuth.UserId(ctx),row) : Results.Ok(row.Feedback);
        }
        app.MapPost("/api/practice/dictation",(ListeningPost post,HttpContext ctx)=>Dictation(post,ctx,true)).RequireAuthorization();
        app.MapPost("/api/guest/practice/dictation",(ListeningPost post,HttpContext ctx)=>Dictation(post,ctx,false)).RequireRateLimiting("guest-learning");
        async Task<IResult> Writing(WritingPost post,HttpContext ctx,IConfiguration config,IHttpClientFactory clients,CancellationToken cancel,bool persist) {
            var c=courses.FirstOrDefault(c=>c.Id==post.LessonId);
            if (post.RequestId==Guid.Empty || c is null || post.Sentences is null || post.Sentences.Length!=c.Prompts.Length ||
                post.Sentences.Any(s=>string.IsNullOrWhiteSpace(s)||s.Length>360||!Regex.IsMatch(s,"[가-힣]")))
                return Results.BadRequest(new {error="각 칸에 한국어 문장을 입력해 주세요."});
            var feedback=new List<SentenceFeedback>();
            for (int i=0;i<post.Sentences.Length;i++) {
                string original=post.Sentences[i].Trim();
                var result=await SentenceTutor.CheckAsync(new(original,c.Prompts[i],post.Language),config,clients,cancel);
                if (result is IValueHttpResult {Value:not null} success && result is IStatusCodeHttpResult {StatusCode:200}) {
                    var answer=JsonSerializer.SerializeToElement(success.Value,Json);
                    feedback.Add(new(original,answer.GetProperty("corrected").GetString()!,
                        answer.GetProperty("reasons").Deserialize<string[]>()!,"AI 교정 제안"));
                } else feedback.Add(Basic(original));
            }
            return persist ? await store.Result(AccountAuth.UserId(ctx),Make(post.RequestId,c.Id,"writing","writing",post.Sentences,new {items=feedback},null)) : Results.Ok(new {items=feedback});
        }
        app.MapPost("/api/practice/writing",(WritingPost post,HttpContext ctx,IConfiguration config,IHttpClientFactory clients,CancellationToken cancel)=>Writing(post,ctx,config,clients,cancel,true)).RequireAuthorization();
        app.MapPost("/api/guest/practice/writing",(WritingPost post,HttpContext ctx,IConfiguration config,IHttpClientFactory clients,CancellationToken cancel)=>Writing(post,ctx,config,clients,cancel,false)).RequireRateLimiting("guest-learning");
    }

    static Attempt Make(Guid id,string course,string task,string type,object answer,object feedback,int? score) =>
        new(id,course,task,type,JsonSerializer.SerializeToElement(answer,Json),JsonSerializer.SerializeToElement(feedback,Json),score,DateTime.UtcNow);
    static string Normalize(string text) => Regex.Replace(text.Normalize(NormalizationForm.FormC).Trim(),"\\s+"," ").TrimEnd('.','!','?','。','！','？').TrimEnd();

    internal static (int Score,List<Change> Changes) Grade(string input,string target) {
        string a=Normalize(input), b=Normalize(target);
        int m=a.Length,n=b.Length; var cost=new int[m+1,n+1];
        for(int i=0;i<=m;i++) cost[i,0]=i;
        for(int j=0;j<=n;j++) cost[0,j]=j;
        for(int i=1;i<=m;i++) for(int j=1;j<=n;j++)
            cost[i,j]=Math.Min(cost[i-1,j-1]+(a[i-1]==b[j-1]?0:1),Math.Min(cost[i-1,j]+1,cost[i,j-1]+1));
        var differences=new List<Change>(); int x=m,y=n;
        while(x>0||y>0) {
            if(x>0 && y>0 && cost[x,y]==cost[x-1,y-1]+(a[x-1]==b[y-1]?0:1)) {
                if(a[x-1]!=b[y-1]) differences.Add(new("교체",a[x-1].ToString(),b[y-1].ToString()));
                x--;y--;
            } else if(x>0 && cost[x,y]==cost[x-1,y]+1) {differences.Add(new("덜어 쓰기",a[--x].ToString(),""));}
            else {differences.Add(new("추가","",b[--y].ToString()));}
        }
        differences.Reverse();
        return ((int)Math.Round(100*(1.0-cost[m,n]/(double)Math.Max(1,Math.Max(m,n))),MidpointRounding.AwayFromZero),differences);
    }

    static SentenceFeedback Basic(string input) {
        var current=input.Normalize(); var reasons=new List<string>();
        void Fix(string pattern,string replacement,string reason) {
            var next=Regex.Replace(current,pattern,replacement);
            if (next!=current) {current=next; reasons.Add(reason);}
        }
        Fix("([가-힣]+고)(싶(?:어요|습니다|어|다))","$1 $2","희망을 나타내는 ‘-고 싶다’는 띄어 써요.");
        Fix("되요(?=$|[\\s.!?])","돼요","‘되어요’를 줄이면 ‘돼요’예요.");
        Fix("됬","됐","‘되었’의 준말은 ‘됐’이에요.");
        Fix("([갈할])께요","$1게요","약속을 나타내는 어미는 ‘-ㄹ게요’로 써요.");
        Fix("([갈올할볼될쉴])(?:꺼예요|거예요)","$1 거예요","예정을 나타내는 ‘거’는 앞말과 띄어 써요.");
        Fix("몇일","며칠","날짜나 날의 수를 물을 때 ‘며칠’이라고 써요.");
        Fix("아니예요","아니에요","‘아니다’의 공손한 말은 ‘아니에요’예요.");
        current=Regex.Replace(current,"(?<![가-힣])(객실|호텔|방|자리|예약|식당|시간|저녁|친구|학교|한국어|커피|물|밥|책|차|사과|스테이크)([을를은는이가])(?=$|[\\s.!?,])",match=>{
            string noun=match.Groups[1].Value,particle=match.Groups[2].Value;
            bool final=(noun[^1]-'가')%28!=0;
            string right=particle is "을" or "를" ? (final?"을":"를") : particle is "은" or "는" ? (final?"은":"는") : (final?"이":"가");
            if(right!=particle) reasons.Add($"‘{noun}’의 받침 유무에 맞는 조사는 ‘{right}’입니다.");
            return noun+right;
        });
        return new(input,current,reasons.Distinct().ToArray(),"기본 교정");
    }
}

sealed class PracticeStore(IConfiguration config,string root)
{
    readonly SemaphoreSlim gate=new(1);
    string FilePath(string userId)=>Path.Combine(LocalStudy.MemberDirectory(root,userId),"practice.json");
    string? Connection=>config.GetConnectionString("MySql");
    List<Attempt> ReadLocal(string userId) {
        var path=FilePath(userId);
        return File.Exists(path)?JsonSerializer.Deserialize<List<Attempt>>(File.ReadAllText(path),CoursePractice.Json)!:[];
    }
    public async Task<IResult> Result(string userId,Attempt row) {
        Attempt saved;
        int? firstScore = null;
        if(string.IsNullOrWhiteSpace(Connection)) {
            await gate.WaitAsync();
            try {
                var rows=ReadLocal(userId);
                saved=rows.FirstOrDefault(r=>r.RequestId==row.RequestId)??row;
                if(saved==row) {
                    var path=FilePath(userId);
                    rows.Add(row); Directory.CreateDirectory(Path.GetDirectoryName(path)!);
                    await File.WriteAllTextAsync(path+".tmp",JsonSerializer.Serialize(rows,CoursePractice.Json));
                    File.Move(path+".tmp",path,true);
                }
                firstScore=rows.FirstOrDefault(r=>r.Type=="dictation" && r.TaskId==row.TaskId && r.LessonId==row.LessonId)?.Score;
            } finally {gate.Release();}
        } else {
            await using var db=new MySqlConnection(Connection); await db.OpenAsync();
            await using var cmd=new MySqlCommand("""
                INSERT INTO MemberPracticeAttempt(UserId,RequestId,LessonId,TaskId,Type,AnswerJson,FeedbackJson,Score,CreatedAt)
                VALUES(@user,@id,@lesson,@task,@type,@ans,@out,@score,@time) ON DUPLICATE KEY UPDATE Id=Id
                """,db);
            cmd.Parameters.AddWithValue("@user",userId);
            cmd.Parameters.AddWithValue("@id",row.RequestId.ToString()); cmd.Parameters.AddWithValue("@lesson",row.LessonId);
            cmd.Parameters.AddWithValue("@task",row.TaskId);cmd.Parameters.AddWithValue("@type",row.Type);
            cmd.Parameters.AddWithValue("@ans",row.Answer.GetRawText());cmd.Parameters.AddWithValue("@out",row.Feedback.GetRawText());
            cmd.Parameters.AddWithValue("@score",row.Score);cmd.Parameters.AddWithValue("@time",row.CreatedAt);
            await cmd.ExecuteNonQueryAsync(); saved=(await Query(db,userId,row.RequestId))[0];
            if (row.Type=="dictation") {
                await using var first=new MySqlCommand("SELECT Score FROM MemberPracticeAttempt WHERE UserId=@user AND LessonId=@lesson AND TaskId=@task AND Type='dictation' ORDER BY Id LIMIT 1",db);
                first.Parameters.AddWithValue("@user",userId);
                first.Parameters.AddWithValue("@lesson",row.LessonId); first.Parameters.AddWithValue("@task",row.TaskId);
                var value=await first.ExecuteScalarAsync();
                firstScore=value is null or DBNull ? null : Convert.ToInt32(value);
            }
        }
        if(saved.LessonId!=row.LessonId || saved.TaskId!=row.TaskId || saved.Type!=row.Type || JsonSerializer.Serialize(saved.Answer)!=JsonSerializer.Serialize(row.Answer))
            return Results.Conflict(new {error="이 제출 번호는 다른 답변에 사용되었습니다."});
        if(saved.Type=="dictation") return Results.Ok(new {score=saved.Score,firstScore,
            reference=saved.Feedback.GetProperty("reference"),differences=saved.Feedback.GetProperty("differences")});
        return Results.Ok(saved.Feedback);
    }
    public async Task<List<Attempt>> History(string userId) {
        if(string.IsNullOrWhiteSpace(Connection)) {
            await gate.WaitAsync(); try {return ReadLocal(userId).OrderByDescending(r=>r.CreatedAt).Take(20).ToList();} finally {gate.Release();}
        }
        await using var db=new MySqlConnection(Connection);await db.OpenAsync();return await Query(db,userId,null);
    }
    static async Task<List<Attempt>> Query(MySqlConnection db,string userId,Guid? id) {
        string filter=id.HasValue?"AND RequestId=@id":"ORDER BY Id DESC LIMIT 20";
        await using var cmd=new MySqlCommand("SELECT RequestId,LessonId,TaskId,Type,AnswerJson,FeedbackJson,Score,CreatedAt FROM MemberPracticeAttempt WHERE UserId=@user "+filter,db);
        cmd.Parameters.AddWithValue("@user",userId);
        if(id.HasValue)cmd.Parameters.AddWithValue("@id",id.Value.ToString());
        await using var r=await cmd.ExecuteReaderAsync();var rows=new List<Attempt>();
        while(await r.ReadAsync())rows.Add(new(r.GetValue(0) is Guid guid ? guid : Guid.Parse(r.GetString(0)),r.GetString(1),r.GetString(2),r.GetString(3),
            JsonSerializer.Deserialize<JsonElement>(r.GetString(4)),JsonSerializer.Deserialize<JsonElement>(r.GetString(5)),
            r.IsDBNull(6)?null:r.GetInt32(6),DateTime.SpecifyKind(r.GetDateTime(7),DateTimeKind.Utc)));
        return rows;
    }
}

record DemoScore(int ContentId,int Score,DateTime CompletedAt);
record DemoState(List<int> Saved,List<DemoScore> Progress);

sealed class LocalStudy(string root) {
    readonly object sync=new();
    internal static string MemberDirectory(string root,string userId) {
        if (userId.Length!=32 || !userId.All(Uri.IsHexDigit)) throw new InvalidOperationException("Invalid authenticated member identifier.");
        return Path.Combine(root,"App_Data","members",userId.ToLowerInvariant());
    }
    string PathName(string userId)=>Path.Combine(MemberDirectory(root,userId),"study.json");
    public DemoState State(string userId) { lock(sync) return Read(userId); }
    DemoState Read(string userId) {
        var path=PathName(userId);
        return File.Exists(path)?System.Text.Json.JsonSerializer.Deserialize<DemoState>(File.ReadAllText(path))!:new([],[]);
    }
    void Write(string userId,DemoState state) {
        var path=PathName(userId);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        File.WriteAllText(path+".tmp",System.Text.Json.JsonSerializer.Serialize(state)); File.Move(path+".tmp",path,true);
    }
    public void Save(string userId,int id,bool keep) {lock(sync){var s=Read(userId);s.Saved.Remove(id);if(keep)s.Saved.Add(id);Write(userId,s);}}
    public void Score(string userId,int id,int score) {lock(sync){var s=Read(userId);s.Progress.RemoveAll(p=>p.ContentId==id);s.Progress.Add(new(id,score,DateTime.UtcNow));Write(userId,s);}}
}

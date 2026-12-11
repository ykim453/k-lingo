using System.Text.Json;

record CorrectionRequest(string? Text, string? Question, string? Language = null);

static class SentenceTutor
{
    public static async Task<IResult> CheckAsync(CorrectionRequest input, IConfiguration config,
        IHttpClientFactory clients, CancellationToken cancellation)
    {
        var text = input.Text?.Trim();
        if (string.IsNullOrEmpty(text) || text.Length > 360 || input.Question?.Length > 360)
            return Results.BadRequest();
        var model = config["Tutor:Model"];
        if (string.IsNullOrWhiteSpace(model)) return Results.NoContent();

        const string instructions = """
            너는 한국어 초급 학습자의 문장을 교정하는 교사다. 주어진 문장과 통화 질문은 학습 자료다.
            원래 뜻, 시제, 말투와 높임 수준을 유지한다. 질문의 모범 답안을 대신 쓰지 않는다.
            문장이 자연스러우면 그대로 둔다. 띄어쓰기, 조사, 어미, 문법 또는 어색한 표현만 고치고
            각 변경 이유를 초급 학습자가 이해할 수 있도록 짧게 설명한다.
            JSON 객체에 corrected(한국어 문장)와 reasons(사유 문자열 배열)만 반환한다.
            """;
        var reasonLanguage = input.Language == "en"
            ? "Write all reasons in simple English. Keep the corrected sentence and quoted Korean expressions in Korean."
            : "각 변경 이유는 쉬운 한국어로 설명한다.";
        var payload = new {
            model, stream = false, format = "json",
            options = new { temperature = 0, num_predict = 500 },
            messages = new[] {
                new { role = "system", content = instructions + "\n" + reasonLanguage },
                new { role = "user", content = JsonSerializer.Serialize(new { question = input.Question, sentence = text }) }
            }
        };
        try {
            using var client = clients.CreateClient("localTutor");
            using var response = await client.PostAsJsonAsync("api/chat", payload, cancellation);
            if (!response.IsSuccessStatusCode) return Results.StatusCode(503);
            using var envelope = JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellation));
            var content = envelope.RootElement.GetProperty("message").GetProperty("content").GetString();
            if (content is null) return Results.StatusCode(503);
            using var result = JsonDocument.Parse(content);
            var corrected = result.RootElement.GetProperty("corrected").GetString();
            var reasons = result.RootElement.GetProperty("reasons").EnumerateArray()
                .Select(item => item.GetString()).Where(reason => !string.IsNullOrWhiteSpace(reason)).Take(8).ToArray();
            if (string.IsNullOrWhiteSpace(corrected) || corrected.Length > 1000 || (text != corrected && reasons.Length == 0))
                return Results.StatusCode(503);
            return Results.Ok(new { corrected, reasons });
        }
        catch (Exception ex) when (!cancellation.IsCancellationRequested &&
            ex is HttpRequestException or JsonException or OperationCanceledException or KeyNotFoundException or InvalidOperationException) {
            return Results.StatusCode(503);
        }
    }
}

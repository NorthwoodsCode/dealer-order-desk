using System.Collections.Immutable;
using System.Reflection;
using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Versioning;
using System.Text.Json;
using System.Text.Json.Serialization;
using DealerOrderDesk.Core;
using DealerOrderDesk.Simulation;

namespace DealerOrderDesk.Wasm;

public static partial class Program
{
    private static readonly (OrderDeskService Desk, TrackingService Tracking, InsightsService Insights) Services = DemoComposition.CreateSession();
    private static OrderDeskService Desk => Services.Desk;
    public static void Main() { }

    [JSExport, SupportedOSPlatform("browser")]
    public static async Task<string> Dispatch(string operation, string json)
    {
        try
        {
            var input = JsonSerializer.Deserialize(json, BridgeJson.Default.Input) ?? new();
            if (new[] { input.PersonaId, input.Search, input.Status, input.OrderId, input.Reference, input.Action, input.Trigger, input.Source, input.Feed, input.RunId, input.ObservationId }
                .Any(value => value is null || value.Length > 100))
                throw new ArgumentException("Invalid input.");
            Response response = operation switch
            {
                "getRuntimeInfo" => new() { Runtime = new(Environment.Version.ToString(), "1.0.0",
                    typeof(Program).Assembly.GetCustomAttributes<AssemblyMetadataAttribute>().Single(a => a.Key == "BuildId").Value!,
                    Desk.GetDemoStatus().RunId) },
                "getSession" => new() { Session = Desk.GetSession() },
                "selectPersona" => new() { Demo = Desk.SelectPersona(input.PersonaId) },
                "listOrders" => new() { Orders = Desk.ListOrders(input.Search, input.Status, input.RecordSearch) },
                "getOrder" => new() { Detail = await Desk.GetOrderAsync(input.OrderId, trigger: input.Trigger) },
                "getTracking" => new() { Tracking = await Services.Tracking.GetTrackingAsync(input.OrderId, trigger: input.Trigger) },
                "getInsights" => new() { Insights = Services.Insights.GetReport(input.Source, input.Feed, input.OrderAgeMinutes) },
                "recordInsight" => new() { Recorded = Services.Insights.RecordUi(input.RunId, input.Action, input.ObservationId, input.DurationMs, input.Answered) },
                "setTrackingScenario" => SetTrackingScenario(input.OrderId, input.Action),
                "getSupportRequest" => new() { Support = Desk.GetSupportRequest(input.Reference) },
                "setScenario" => new() { Demo = Desk.SetScenario(input.Action) },
                "resetDemo" => new() { Demo = Desk.ResetDemo() },
                "getDemoStatus" => new() { Demo = Desk.GetDemoStatus() },
                _ => new() { Error = "Unknown application operation." }
            };
            return JsonSerializer.Serialize(response, BridgeJson.Default.Response);
        }
        catch (Exception e) when (e is ArgumentException or JsonException)
        { return JsonSerializer.Serialize(new Response { Error = "Invalid application request." }, BridgeJson.Default.Response); }
    }
    private static Response SetTrackingScenario(string orderId, string action)
    {
        Services.Tracking.SetScenario(orderId, action);
        return new() { Demo = Desk.GetDemoStatus() };
    }
}
public sealed record RuntimeInfo(string DotnetVersion, string ApplicationVersion, string BuildId, string RunId);
public sealed class Input
{
    public string Trigger { get; set; } = "navigation";
    public string Source { get; set; } = "session";
    public string Feed { get; set; } = "all";
    public string RunId { get; set; } = "";
    public string ObservationId { get; set; } = "";
    public int OrderAgeMinutes { get; set; } = 15;
    public double DurationMs { get; set; }
    public bool Answered { get; set; }
    public bool RecordSearch { get; set; }
    public string PersonaId { get; set; } = "";
    public string Search { get; set; } = "";
    public string Status { get; set; } = "all";
    public string OrderId { get; set; } = "";
    public string Reference { get; set; } = "";
    public string Action { get; set; } = "";
}
public sealed record Response
{
    public InsightsReport? Insights { get; init; }
    public bool? Recorded { get; init; }
    public RuntimeInfo? Runtime { get; init; }
    public Persona? Session { get; init; }
    public DemoStatus? Demo { get; init; }
    public ImmutableArray<OrderSummary>? Orders { get; init; }
    public DetailResult? Detail { get; init; }
    public SupportResult? Support { get; init; }
    public TrackingResult? Tracking { get; init; }
    public string? Error { get; init; }
}
[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(Input))]
[JsonSerializable(typeof(Response))]
internal partial class BridgeJson : JsonSerializerContext;

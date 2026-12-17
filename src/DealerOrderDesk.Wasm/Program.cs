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
    private static readonly DemoSession Services = DemoComposition.CreateSession();
    private static OrderDeskService Desk => Services.Desk;
    public static void Main() { }

    [JSExport, SupportedOSPlatform("browser")]
    public static async Task<string> Dispatch(string operation, string json)
    {
        try
        {
            var input = JsonSerializer.Deserialize(json, BridgeJson.Default.Input) ?? new();
            if (new[] { input.AccountId, input.PersonaId, input.Search, input.Status, input.OrderId, input.Reference, input.Action, input.Trigger, input.Source, input.Feed, input.RunId, input.ObservationId, input.AttemptId, input.SubmissionId, input.Profile, input.Finish, input.Trim, input.Reason, input.Project, input.Fulfillment, input.QuoteId, input.ReplacementId }
                .Any(value => value is null || value.Length > 100))
                throw new ArgumentException("Invalid input.");
            Response response = operation switch
            {
                "getRuntimeInfo" => new() { Runtime = new(Environment.Version.ToString(), "1.0.0",
                    typeof(Program).Assembly.GetCustomAttributes<AssemblyMetadataAttribute>().Single(a => a.Key == "BuildId").Value!,
                    Desk.GetDemoStatus().RunId) },
                "getSession" => new() { Session = Desk.GetSession() },
                "selectPersona" => new() { Demo = Desk.SelectPersona(input.PersonaId,
                    input.RunId.Length == 0 ? null : input.RunId, input.Revision) },
                "startSalesScenario" => new() { Demo = await Services.Scenario.StartAsync(input.RunId, input.Revision) },
                "getSalesBrief" => new() { Brief = Services.Briefs.Get(input.AccountId) },
                "salesAction" => new() { Workflow = Services.Sales.Act(input.RunId, input.Revision, input.AccountId,
                    input.SubmissionId, input.Version, input.Action) },
                "listOrders" => new() { Orders = Desk.ListOrders(input.Search, input.Status, input.RecordSearch) },
                "getOrder" => new() { Detail = await Desk.GetOrderAsync(input.OrderId, trigger: input.Trigger) },
                "getTracking" => new() { Tracking = await Services.Tracking.GetTrackingAsync(input.OrderId, trigger: input.Trigger) },
                "getProductExplorer" => new() { Products = await Services.Products.GetAsync(input.OrderId,trigger:input.Trigger) },
                "getInbox" => new() { Inbox = Services.Inbox.Get() },
                "approvalAction" => new() { Workflow = Services.Approvals.Act(input.RunId,input.Revision,input.SubmissionId,input.QuoteId,input.Version,input.Action,input.Note,input.ReplacementId) },
                "getReceiving" => new() { Receiving = Services.Receiving.Get(input.OrderId) },
                "receivingAction" => new() { Workflow = Services.Receiving.Act(input.RunId,input.Revision,input.SubmissionId,input.OrderId,input.Version,input.Action,input.Quantities,input.Note) },
                "reviewArrival" => new() { Workflow = Services.Inbox.ReviewArrival(input.RunId,input.Revision,input.SubmissionId,input.OrderId,input.Version) },
                "getCommerce" => new() { Commerce = Services.Commerce.GetWorkspace() },
                "priceQuote" => new() { QuoteResult = Services.Commerce.Price(input.RunId,input.Revision,new(input.Profile,input.Finish,input.Trim),new(input.SidingQuantity,input.TrimQuantity,input.FastenerQuantity),input.Fulfillment) },
                "saveQuote" => new() { QuoteResult = Services.Commerce.Save(input.RunId,input.Revision,input.SubmissionId,input.Project,new(input.Profile,input.Finish,input.Trim),new(input.SidingQuantity,input.TrimQuantity,input.FastenerQuantity),input.Fulfillment) },
                "submitQuote" => new() { QuoteResult = Services.Commerce.Submit(input.RunId,input.Revision,input.QuoteId) },
                "beginPreview" => BeginPreview(input),
                "recordPreview" => new() { Recorded = Services.Products.Record(input.RunId,input.Revision,input.AttemptId,input.Action,input.DurationMs,input.Reason,input.Answered) },
                "validateConfiguration" => new() { Configuration = Services.Products.Validate(input.RunId,input.Revision,input.AttemptId,input.SubmissionId,new(input.Profile,input.Finish,input.Trim)) },
                "getInsights" => new() { Insights = Services.Insights.GetReport(input.Source, input.Feed, input.OrderAgeMinutes) },
                "recordInsight" => new() { Recorded = Services.Insights.RecordUi(input.RunId, input.Action, input.ObservationId,
                    input.DurationMs, input.Answered, input.Reason, input.Action == "feedback" ? input.Revision : null) },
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
    private static Response BeginPreview(Input input)
    {
        var attempt=Services.Products.Begin(input.RunId,input.Revision,input.OrderId,input.AttemptId);
        return new() { Attempt=attempt,Recorded=attempt is not null };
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
    public string AccountId { get; set; } = "";
    public int Version { get; set; }
    public string Note { get; set; } = "";
    public string ReplacementId { get; set; } = "";
    public ReceivedQuantity[] Quantities { get; set; } = [];
    public string Project { get; set; } = "";
    public string Fulfillment { get; set; } = "delivery";
    public string QuoteId { get; set; } = "";
    public int SidingQuantity { get; set; }
    public int TrimQuantity { get; set; }
    public int FastenerQuantity { get; set; }
    public long Revision { get; set; }
    public string AttemptId { get; set; } = "";
    public string SubmissionId { get; set; } = "";
    public string Profile { get; set; } = "";
    public string Finish { get; set; } = "";
    public string Trim { get; set; } = "";
    public string Reason { get; set; } = "";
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
    public SalesBrief? Brief { get; init; }
    public InboxReport? Inbox { get; init; }
    public WorkflowResult? Workflow { get; init; }
    public ReceivingWorkspace? Receiving { get; init; }
    public CommerceWorkspace? Commerce { get; init; }
    public CommerceResult? QuoteResult { get; init; }
    public ProductExplorerResult? Products { get; init; }
    public PreviewAttempt? Attempt { get; init; }
    public ConfigurationResult? Configuration { get; init; }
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

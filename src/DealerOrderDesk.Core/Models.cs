using System.Collections.Immutable;

namespace DealerOrderDesk.Core;

public sealed record Persona(string Id, string Name, string Role, ImmutableArray<string> Accounts);
public sealed record OrderDirectoryEntry(string OrderId, string AccountId, string DealerName, string PurchaseOrder, DateTimeOffset PlacedAt);
public sealed record OrderLine(string Sku, string Description, int Ordered, int Shipped)
{
    public int Remaining => Ordered - Shipped;
}
public sealed record HistoryEvent(string Status, DateTimeOffset At, string Description);
public sealed record OrderDetails(string OrderId, string AccountId, string Status, DateTimeOffset SourceUpdatedAt,
    ImmutableArray<OrderLine> Lines, ImmutableArray<HistoryEvent> History);
public sealed record OrderSnapshot(OrderDetails Order, DateTimeOffset LastVerifiedAt);
public sealed record OrderSummary(OrderDirectoryEntry Directory, string Status, DateTimeOffset? LastVerifiedAt);
public sealed record DiagnosticRecord(string Reference, string AccountId, string OrderId, DateTimeOffset AttemptedAt,
    double DurationMs, string Outcome, bool SnapshotUsed, DateTimeOffset? PriorVerifiedAt, string RunId,
    long Revision, string Summary, string Kind = "order", string? ShipmentId = null);
public sealed record DetailResult(string Outcome, OrderDetails? Order, OrderDirectoryEntry? Directory,
    DateTimeOffset? LastVerifiedAt, DateTimeOffset? LastAttemptedAt, string? SupportReference, string Message,
    string RunId, long Revision, bool HasTrackingExample = false, string? ObservationId = null);
public sealed record SupportResult(string Outcome, DiagnosticRecord? Diagnostic, string Message);
public sealed record DemoStatus(Persona Persona, bool SourceAvailable, long Revision, string RunId, DateTimeOffset SeedBaseAt,
    bool TrackingAvailable, ImmutableArray<Persona> Personas, string? SalesAccountId = null);
public sealed record SeedData(ImmutableArray<OrderDirectoryEntry> Directory, ImmutableDictionary<string, OrderDetails> Orders,
    ImmutableArray<string> InitiallySaved)
{
    public ImmutableDictionary<string, Shipment> Shipments { get; init; } = ImmutableDictionary<string, Shipment>.Empty;
}

public interface IOrderSource
{
    Task<OrderDetails> GetOrderAsync(string accountId, string orderId, CancellationToken cancellationToken);
}
public interface IDemoSeedFactory { SeedData Create(DateTimeOffset now); }
public interface ISessionStore
{
    object Gate { get; }
    SessionState State { get; set; }
}
public sealed class SessionState
{
    public SalesState? Sales { get; set; }
    public WorkflowState Workflows { get; } = new();
    public int ArrivalDelayMinutes { get; set; }
    public InsightState Insights { get; } = new();
    public ProductState Products { get; } = new();
    public CommerceState Commerce { get; } = new();
    public required SeedData Seed { get; set; }
    public required DateTimeOffset SeedBaseAt { get; init; }
    public string RunId { get; } = Guid.NewGuid().ToString("N");
    public long Revision { get; set; }
    public string PersonaId { get; set; } = "dealer-a";
    public bool SourceAvailable { get; set; } = true;
    public bool TrackingAvailable { get; set; } = true;
    public long TrackingRevision { get; set; }
    public DateTimeOffset? TrackingStartedAt { get; set; }
    public int TrackingStepOffset { get; set; }
    public Dictionary<(string Account, string Shipment), TrackingSnapshot> TrackingSnapshots { get; } = [];
    public Dictionary<string, long> TrackingReadSequences { get; } = [];
    public Dictionary<(string Account, string Order), OrderSnapshot> Snapshots { get; } = [];
    public Dictionary<string, DiagnosticRecord> Diagnostics { get; } = [];
    public Dictionary<string, long> ReadSequences { get; } = [];
}
public class SourceUnavailableException(string message = "The simulated order source is unavailable.") : Exception(message);
public sealed class SourceTimeoutException() : SourceUnavailableException("The order source did not respond within the time limit.");

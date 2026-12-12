using System.Collections.Immutable;


namespace DealerOrderDesk.Core;

public sealed record WorkflowEvent(DateTimeOffset At, string Actor, string Action, string Note);
public sealed record ApprovalRequest(string QuoteId, string AccountId, string Requester, string Status, int Version,
    DateTimeOffset RequestedAt, DateTimeOffset UpdatedAt, string? ReplacementId, ImmutableArray<WorkflowEvent> History);
public sealed record ReceivedLine(string Sku, string Description, int Expected, int Received)
{
    public int Missing => Expected - Received;
}
public sealed record ReceivingReport(string OrderId, string ShipmentId, string AccountId, string Status, int Version,
    DateTimeOffset ReportedAt, DateTimeOffset UpdatedAt, ImmutableArray<ReceivedLine> Lines, ImmutableArray<WorkflowEvent> History);
public sealed record ReceivedQuantity(string Sku, int Quantity);
public sealed record WorkflowResult(bool Success, string Message);
public sealed record ReceivingWorkspace(string RunId, long Revision, Shipment Shipment, ReceivingReport? Report, bool CanReport, bool CanResolve);
public sealed record InboxItem(string Id, string Category, string AccountId, string EntityId, string Title, string Evidence,
    string Path, string State, int Version, DateTimeOffset FirstSeen, DateTimeOffset UpdatedAt, string? Reference = null,
    string? Action = null, DateTimeOffset? LastVerifiedAt = null, DateTimeOffset? LastAttemptedAt = null,
    DateTimeOffset? PriorWindowStart = null, DateTimeOffset? PriorWindowEnd = null, DateTimeOffset? CurrentWindowStart = null, DateTimeOffset? CurrentWindowEnd = null);
public sealed record InboxReport(string RunId, long Revision, ImmutableArray<InboxItem> Items, int ActiveCount,
    int OrdersChecked, int OrdersInScope, int ShipmentsChecked, bool HistoryTruncated);
internal sealed record RequestReceipt(string Fingerprint, WorkflowResult Result);
public sealed record SourceObservation(string AccountId, string OrderId, string Feed, string Outcome, DateTimeOffset AttemptedAt,
    DateTimeOffset? VerifiedAt, DateTimeOffset? FreshUntil, bool HasData, string? Reference);
public sealed record SourceEpisode(string Id, SourceObservation Source, DateTimeOffset FirstSeen, DateTimeOffset UpdatedAt,
    int Attempts, bool Resolved);
public sealed class ArrivalEvidence(VehicleLocation first, DateTimeOffset at)
{
    public VehicleLocation Initial { get; } = first;
    public VehicleLocation Current { get; set; } = first;
    public DateTimeOffset FirstSeen { get; } = at;
    public DateTimeOffset UpdatedAt { get; set; } = at;
    public int Version { get; set; } = 1;
    public Dictionary<string, VehicleLocation> Reviewed { get; } = [];
}
public sealed class WorkflowState
{
    public Dictionary<string, ApprovalRequest> Approvals { get; } = [];
    public Dictionary<string, ReceivingReport> Reports { get; } = [];
    public Dictionary<string, SourceObservation> Sources { get; } = [];
    public Dictionary<string, SourceEpisode> ActiveSources { get; } = [];
    public List<SourceEpisode> SourceHistory { get; } = [];
    public Dictionary<string, ArrivalEvidence> Arrivals { get; } = [];
    public List<(string Persona, InboxItem Item)> ArrivalHistory { get; } = [];
    internal Dictionary<string, RequestReceipt> Receipts { get; } = [];
    public bool HistoryTruncated { get; set; }
    public int EpisodeSequence { get; set; }
}

public static class WorkflowRules
{
    public static Persona Actor(SessionState s) => OrderDeskService.Personas.Single(p => p.Id == s.PersonaId);
    public static bool Allowed(SessionState s, string account) => Actor(s).Accounts.Contains(account);
    public static bool Current(SessionState s, string run, long revision) => s.RunId == run && s.Revision == revision;
    public static ImmutableArray<WorkflowEvent> History(SessionState s, ImmutableArray<WorkflowEvent> previous, DateTimeOffset at, string action, string note)
    {
        var next = previous.Add(new(at, Actor(s).Name, action, note));
        if (next.Length <= 100) return next;
        s.Workflows.HistoryTruncated = true;
        return next.Skip(next.Length - 100).ToImmutableArray();
    }
    internal static WorkflowResult Apply(SessionState s, string run, long revision, string requestId, string payload, Func<WorkflowResult> action)
    {
        if (!Current(s, run, revision)) return new(false, "The session changed. Reopen this page before trying again.");
        if (string.IsNullOrWhiteSpace(requestId) || requestId.Length > 80 || requestId.Any(c => !char.IsAsciiLetterOrDigit(c) && c != '-'))
            return new(false, "A valid request identifier is required.");
        var fingerprint = s.PersonaId + payload;
        if (s.Workflows.Receipts.TryGetValue(requestId, out var receipt))
            return receipt.Fingerprint == fingerprint ? receipt.Result : new(false, "That request identifier was already used for different content.");
        var result = action();
        if (result.Success)
        {
            if (s.Workflows.Receipts.Count >= 2000)
            {
                s.Workflows.Receipts.Remove(s.Workflows.Receipts.Keys.First());
                s.Workflows.HistoryTruncated = true;
            }
            s.Workflows.Receipts.Add(requestId, new(fingerprint, result));
        }
        return result;
    }
    public static string Fingerprint(params string[] values) => string.Concat(values.Select(v => $"{v.Length}:{v}"));
    public static bool ValidNote(string? note) => note is not null && note.Length <= 500 && !note.Any(c => char.IsControl(c) && c != '\n');
}

public sealed class ApprovalService(ISessionStore store, TimeProvider clock)
{
    public WorkflowResult Act(string run, long revision, string requestId, string quoteId, int version, string action, string note = "", string replacementId = "")
    {
        lock (store.Gate)
        {
            var s = store.State;
            if (!WorkflowRules.ValidNote(note)) return new(false, "Use a note of at most 500 characters.");
            return WorkflowRules.Apply(s, run, revision, requestId, WorkflowRules.Fingerprint(quoteId, version.ToString(), action, note, replacementId), () =>
            {
                var quote = s.Commerce.Quotes.SingleOrDefault(q => q.Id == quoteId && WorkflowRules.Allowed(s, q.AccountId));
                if (quote is null) return new(false, "This quote is unavailable for this account.");
                if (quote.OrderId is not null) return new(false, "An ordered quote cannot enter or change approval.");
                s.Workflows.Approvals.TryGetValue(quoteId, out var current);
                if ((current?.Version ?? 0) != version) return new(false, "This approval changed. Review its latest state.");
                var now = clock.GetUtcNow();
                if (action == "request" && current is null && s.PersonaId == "dealer-a")
                {
                    s.Workflows.Approvals.Add(quoteId, new(quoteId, quote.AccountId, s.PersonaId, "pending", 1, now, now, null,
                        WorkflowRules.History(s, [], now, "Approval requested", note)));
                    return new(true, "Approval requested for this saved quote. Order creation is blocked until approval.");
                }
                if (current is null) return new(false, "Request approval before taking that action.");
                if (action is "approve" or "changes" && current.Status == "pending" && WorkflowRules.Actor(s).Role == "DealerApprover" && s.PersonaId != current.Requester)
                {
                    if (action == "changes" && string.IsNullOrWhiteSpace(note)) return new(false, "Explain the changes needed.");
                    s.Workflows.Approvals[quoteId] = current with { Status = action == "approve" ? "approved" : "changes_requested", Version = version + 1, UpdatedAt = now,
                        History = WorkflowRules.History(s, current.History, now, action == "approve" ? "Approved" : "Changes requested", note) };
                    return new(true, action == "approve" ? "This saved quote is approved. The dealer can create its order." : "Changes requested. The dealer can link a revised quote for a new review.");
                }
                if (action == "withdraw" && current.Status == "pending" && s.PersonaId == current.Requester)
                {
                    s.Workflows.Approvals[quoteId] = current with { Status = "withdrawn", Version = version + 1, UpdatedAt = now, History = WorkflowRules.History(s, current.History, now, "Withdrawn", note) };
                    return new(true, "Request withdrawn. This quote remains blocked; use a new quote for a revised request.");
                }
                if (action == "replace" && current.Status is "changes_requested" or "withdrawn" && current.ReplacementId is null && s.PersonaId == current.Requester)
                {
                    var replacement = s.Commerce.Quotes.SingleOrDefault(q => q.Id == replacementId && q.AccountId == quote.AccountId && q.Id != quoteId && q.OrderId is null);
                    if (replacement is null || s.Workflows.Approvals.ContainsKey(replacementId)) return new(false, "Choose a different, unordered quote with no approval request.");
                    s.Workflows.Approvals[replacementId] = new(replacementId, quote.AccountId, s.PersonaId, "pending", 1, now, now, null,
                        WorkflowRules.History(s, [], now, "Approval requested", $"Replaces {quoteId}. {note}"));
                    s.Workflows.Approvals[quoteId] = current with { ReplacementId = replacementId, Version = version + 1, UpdatedAt = now,
                        History = WorkflowRules.History(s, current.History, now, "Replacement linked", replacementId) };
                    return new(true, "Replacement linked and sent for its own approval. The earlier quote remains unchanged.");
                }
                return new(false, "This persona cannot take that action in the current approval state.");
            });
        }
    }
}

public sealed class ReceivingService(ISessionStore store, TimeProvider clock)
{
    public ReceivingWorkspace? Get(string orderId)
    {
        lock (store.Gate)
        {
            var s = store.State;
            if (!s.Seed.Shipments.TryGetValue(orderId, out var shipment) || !WorkflowRules.Allowed(s, shipment.AccountId)) return null;
            return new(s.RunId, s.Revision, shipment, s.Workflows.Reports.GetValueOrDefault(orderId), WorkflowRules.Actor(s).Role == "DealerUser", WorkflowRules.Actor(s).Role == "SupportAgent");
        }
    }
    public WorkflowResult Act(string run, long revision, string requestId, string orderId, int version, string action, ReceivedQuantity[] quantities, string note = "")
    {
        lock (store.Gate)
        {
            var s = store.State;
            if (!WorkflowRules.ValidNote(note) || quantities is null || quantities.Length > 100 || quantities.Any(q => q is null || q.Sku is null)) return new(false, "Invalid report content.");
            return WorkflowRules.Apply(s, run, revision, requestId, WorkflowRules.Fingerprint(orderId, version.ToString(), action, string.Join(";", quantities.Select(q => $"{q.Sku.Length}:{q.Sku}:{q.Quantity}")), note), () =>
            {
                var workspace = Get(orderId);
                if (workspace is null) return new(false, "No assigned shipment is available for this account.");
                var current = workspace.Report;
                if ((current?.Version ?? 0) != version) return new(false, "This report changed. Review its latest version.");
                var now = clock.GetUtcNow();
                if (action == "report" && workspace.CanReport)
                {
                    var lines = workspace.Shipment.Lines;
                    if (quantities.Length != lines.Length || quantities.Select(q => q.Sku).Distinct().Count() != lines.Length ||
                        quantities.Any(q => !lines.Any(l => l.Sku == q.Sku && q.Quantity >= 0 && q.Quantity <= l.Quantity)))
                        return new(false, "Enter one whole received quantity for every shipped product, from zero through its expected quantity.");
                    var received = lines.Select(l => new ReceivedLine(l.Sku, l.Description, l.Quantity, quantities.Single(q => q.Sku == l.Sku).Quantity)).ToImmutableArray();
                    if (current is not null && received.SequenceEqual(current.Lines)) return new(false, "The received quantities are unchanged. Use support review to add a response.");
                    var status = received.Any(l => l.Missing > 0) ? "reported" : "complete";
                    s.Workflows.Reports[orderId] = new(orderId, workspace.Shipment.ShipmentId, workspace.Shipment.AccountId, status, version + 1,
                        current?.ReportedAt ?? now, now, received, WorkflowRules.History(s, current?.History ?? [], now,
                            current is null ? "Receipt reported" : "Receipt corrected", string.Join("; ", received.Select(l => $"{l.Sku}: {l.Received}/{l.Expected} received")) + (note.Length > 0 ? $". {note}" : "")));
                    return new(true, status == "complete" ? "Receipt recorded with no shortage. Source order quantities are unchanged." : "Shortage reported. Support can review the missing quantities.");
                }
                if (current is not null && workspace.CanResolve && current.Status is "reported" or "under_review")
                {
                    if (action is not ("review" or "correction" or "replacement" or "credit")) return new(false, "Choose a supported review or resolution action.");
                    if (string.IsNullOrWhiteSpace(note)) return new(false, "Add a response or resolution note.");
                    var label = action switch { "review" => "Under review", "correction" => "Quantity correction agreed", "replacement" => "Replacement arranged (demo)", _ => "Credit arranged (demo)" };
                    s.Workflows.Reports[orderId] = current with { Status = action == "review" ? "under_review" : "resolved", Version = version + 1, UpdatedAt = now,
                        History = WorkflowRules.History(s, current.History, now, label, note) };
                    return new(true, action == "review" ? "Support response recorded." : "Demo resolution recorded. No replacement, credit or source-order update was submitted.");
                }
                return new(false, "This persona cannot take that action in the current report state.");
            });
        }
    }
}

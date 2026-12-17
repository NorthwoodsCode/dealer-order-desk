using System.Collections.Immutable;

namespace DealerOrderDesk.Core;

public sealed record SalesVisit(DateTimeOffset CompletedAt, int ReceiptVersion, int QuoteVersion, int CallbackVersion);
public sealed record SalesOpportunity(string Id, string AccountId, string QuoteId, string Owner, DateTimeOffset DecisionAt);
public sealed record SalesCase(string Id, string Owner, DateTimeOffset CheckIn);
public sealed record SalesCallback(string AccountId, string RepId, string IssueId, DateTimeOffset DueAt, string Status,
    DateTimeOffset CreatedAt, DateTimeOffset? CompletedAt, string RequestId, int Version);

public sealed class SalesState(string repId, string orderId, DateTimeOffset asOf, DateTimeOffset callbackAt,
    SalesCase support, SalesOpportunity opportunity, SalesVisit? visit)
{
    public string RepId { get; } = repId;
    public string OrderId { get; } = orderId;
    public DateTimeOffset AsOf { get; } = asOf;
    public DateTimeOffset CallbackAt { get; } = callbackAt;
    public SalesCase Support { get; } = support;
    public SalesOpportunity Opportunity { get; } = opportunity;
    public SalesVisit? Visit { get; } = visit;
    public SalesCallback? Callback { get; set; }
    public bool CaseAvailable { get; set; } = true;
    public DateTimeOffset? AttemptedAt { get; set; }
    public DateTimeOffset? VerifiedAt { get; set; }
    public int? VerifiedReceiptVersion { get; set; }
    public int CaseVersion { get; set; }

    public static SalesState? Assigned(SessionState s, string account) =>
        s.Sales is { } sales && sales.RepId == s.PersonaId && sales.Opportunity.AccountId == account
        && WorkflowRules.Actor(s).Role == "SalesRepresentative" && WorkflowRules.Allowed(s, account) ? sales : null;
}

// This workflow only writes the rep's own commitment and records simulated case checks.
// Dealer corrections still require the normal receiving operation under the dealer persona.
public sealed class SalesWorkflow(ISessionStore store, TimeProvider clock)
{
    public WorkflowResult Act(string run, long revision, string account, string requestId, int version, string action)
    {
        lock (store.Gate)
        {
            var s = store.State;
            var sales = SalesState.Assigned(s, account);
            if (sales is null) return new(false, "Brief unavailable.");
            return WorkflowRules.Apply(s, run, revision, requestId, WorkflowRules.Fingerprint("sales", account, action, version.ToString()), () =>
            {
                if (action is "check" or "outage" or "restore")
                {
                    if (version != sales.CaseVersion) return new(false, "Check the latest case information.");
                    sales.CaseVersion++;
                    if (action == "restore")
                    {
                        sales.CaseAvailable = true;
                        return new(true, "Case source restored. Check the case to verify its status.");
                    }
                    if (action == "outage") sales.CaseAvailable = false;
                    sales.AttemptedAt = clock.GetUtcNow();
                    if (!sales.CaseAvailable)
                    {
                        sales.VerifiedReceiptVersion = null;
                        return new(true, "Unable to verify case status");
                    }
                    sales.VerifiedAt = clock.GetUtcNow();
                    sales.VerifiedReceiptVersion = s.Workflows.Reports.GetValueOrDefault(sales.OrderId)?.Version ?? 0;
                    return new(true, "Case checked.");
                }

                var prior = sales.Callback;
                if ((prior?.Version ?? 0) != version) return new(false, "The callback changed. Review the latest brief.");
                if (action == "set" && prior?.Status != "active")
                {
                    sales.Callback = new(account, sales.RepId, sales.Support.Id, sales.CallbackAt,
                        "active", sales.AsOf, null, requestId, version + 1);
                    return new(true, "Callback set for this session.");
                }
                if (action == "undo" && prior?.Status == "active" && prior.RepId == s.PersonaId)
                {
                    sales.Callback = prior with { Status = "canceled", Version = version + 1, RequestId = requestId };
                    return new(true, "Callback removed.");
                }
                return new(false, "Unavailable callback action.");
            });
        }
    }
}

public sealed record BriefSource(string Kind, string Id, string Path, DateTimeOffset? AttemptedAt,
    DateTimeOffset? VerifiedAt, bool Available, string Freshness, string Explanation, DateTimeOffset? FreshUntil = null);
public sealed record BriefReason(string Id, int Rank, DateTimeOffset? DueAt, string Explanation);
public sealed record BriefLine(string Sku, string Description, int Ordered, int Shipped, int OnShipment,
    int? Received, int? Missing, int Unshipped);
public sealed record BriefQuote(string Id, string AccountId, string QuoteId, string Project, decimal Amount, string Currency,
    string Status, DateTimeOffset DecisionAt, string Owner, string Fulfillment);
public sealed record DealerUpdate(string Counts, string Support, DateTimeOffset? CallbackAt);
public sealed record SalesBrief(string RunId, long Revision, string AccountId, string RepId, string DealerName,
    DateTimeOffset AsOf, DateTimeOffset? LastVisit, ImmutableArray<string> Changes, ImmutableArray<BriefReason> Reasons,
    ImmutableArray<BriefSource> Sources, string OrderId, string ShipmentId, int ReceiptVersion,
    ImmutableArray<BriefLine> Lines, string Issue, string Counts, string Question, string CaseId, string CaseStatus,
    string? CaseOwner, DateTimeOffset? CheckIn, bool CaseAvailable, int CaseVersion,
    BriefQuote Quote, SalesCallback? Callback, DateTimeOffset CallbackAt, DealerUpdate Draft);

public sealed class SalesBriefService(ISessionStore store, TimeProvider clock)
{
    public static ImmutableArray<BriefReason> Rank(IEnumerable<BriefReason> reasons) =>
        reasons.OrderBy(r => r.Rank).ThenBy(r => r.DueAt ?? DateTimeOffset.MaxValue)
            .ThenBy(r => r.Id, StringComparer.Ordinal).ToImmutableArray();

    public static ImmutableArray<BriefLine> Quantities(OrderDetails order, Shipment shipment, ReceivingReport? report)
    {
        if (order.AccountId != shipment.AccountId || order.OrderId != shipment.OrderId)
            throw new ArgumentException("Shipment does not match this order.");
        return shipment.Lines.Select(line =>
        {
            var product = order.Lines.Single(l => l.Sku == line.Sku);
            var receipt = report?.ShipmentId == shipment.ShipmentId && report.AccountId == order.AccountId && report.OrderId == order.OrderId
                ? report.Lines.FirstOrDefault(l => l.Sku == line.Sku && l.Expected == line.Quantity && l.Received >= 0 && l.Received <= line.Quantity)
                : null;
            // The order line aggregates all shipments. Only the selected shipment contributes to the discrepancy.
            return new BriefLine(line.Sku, line.Description, product.Ordered, product.Shipped, line.Quantity,
                receipt?.Received, line.Quantity - receipt?.Received, product.Remaining);
        }).ToImmutableArray();
    }

    public SalesBrief? Get(string account)
    {
        lock (store.Gate)
        {
            var s = store.State;
            var sales = SalesState.Assigned(s, account);
            if (sales is null || !s.Snapshots.TryGetValue((account, sales.OrderId), out var snapshot)
                || !s.Seed.Shipments.TryGetValue(sales.OrderId, out var shipment) || shipment.AccountId != account) return null;
            var quote = s.Commerce.Quotes.SingleOrDefault(q => q.Id == sales.Opportunity.QuoteId && q.AccountId == account);
            if (quote is null) return null;
            // An opportunity follows its current replacement, never the sum of both quotes.
            var quoteVersion = 1;
            while (s.Workflows.Approvals.GetValueOrDefault(quote.Id)?.ReplacementId is { } replacement)
            {
                quote = s.Commerce.Quotes.Single(q => q.Id == replacement && q.AccountId == account);
                quoteVersion++;
            }
            var approval = s.Workflows.Approvals.GetValueOrDefault(quote.Id);
            var opportunity = sales.Opportunity;
            var offer = new BriefQuote(opportunity.Id, account, quote.Id, quote.Project, quote.Pricing.Total, "USD",
                quote.OrderId is not null ? "converted" : approval?.Status ?? "open", opportunity.DecisionAt,
                opportunity.Owner, quote.Pricing.Fulfillment);
            var report = s.Workflows.Reports.GetValueOrDefault(sales.OrderId);
            var lines = Quantities(snapshot.Order, shipment, report);
            var panels = lines.Single(l => l.Sku == "SAMPLE-SID-01");
            var shortage = lines.Any(l => l.Missing > 0);
            var active = shortage && report?.Status is "reported" or "under_review";
            var receiptVersion = report?.Version ?? 0;
            var support = sales.Support;
            var verified = sales.CaseAvailable && sales.VerifiedAt.HasValue && sales.VerifiedReceiptVersion == receiptVersion;
            var reviewing = verified && report?.Status == "under_review";
            var caseStatus = !verified ? "Unable to verify case status" : report?.Status switch
            {
                "under_review" => "Under review", "reported" => "Reported", "resolved" => "Resolved",
                "complete" => "No open shortage", _ => "No receiving report"
            };

            var now = clock.GetUtcNow();
            var path = $"#/orders/{sales.OrderId}";
            var receivingPath = $"{path}/receiving";
            BriefSource Feed(string feed, string id, string link)
            {
                var observation = s.Workflows.Sources.GetValueOrDefault($"{account}:{sales.OrderId}:{feed}");
                var ok = observation?.Outcome == "fresh";
                var stale = observation?.FreshUntil < now || (!ok && observation?.VerifiedAt is not null);
                return new(feed, id, link, observation?.AttemptedAt, observation?.VerifiedAt, ok,
                    stale ? "stale" : ok ? "confirmed" : "unknown",
                    stale ? "Saved information. Recheck the source." : ok ? "Verified at last check." : "No current verification.", observation?.FreshUntil);
            }
            var order = Feed("order", sales.OrderId, path);
            var tracking = Feed("tracking", shipment.ShipmentId, $"{path}/tracking");
            ImmutableArray<BriefSource> sources = [
                order, tracking,
                new("receipt", shipment.ShipmentId, receivingPath, now, now, true, report is null ? "empty" : "confirmed",
                    report is null ? "No dealer report." : $"Dealer report, version {receiptVersion}."),
                new("case", support.Id, receivingPath, sales.AttemptedAt, sales.VerifiedAt, sales.CaseAvailable,
                    verified ? report is null ? "empty" : "confirmed" : sales.VerifiedReceiptVersion is null ? "unknown" : "stale", caseStatus),
                new("quote", quote.Id, $"#/quotes/{quote.Id}", now, now, true, "confirmed", "Saved session quote.")
            ];
            string Counts(string subject)
            {
                var count = panels.Received is null ? "The received panel count is unknown."
                    : $"{subject} reported {panels.Received} of the {panels.OnShipment} shipped panels.";
                var rest = panels.Unshipped switch
                {
                    0 => "All panels have shipped.",
                    1 => "One more has yet to ship.",
                    _ => $"{panels.Unshipped} more have yet to ship."
                };
                return (order.Freshness != "confirmed" ? "Last saved order figures. " : "") + count + " " + rest;
            }
            var issue = panels.Missing switch
            {
                null => "Confirm the received count",
                > 0 when active => $"{panels.Missing} panels reported missing",
                _ when active => "Reported shipment discrepancy",
                _ when shortage => "Support recorded a resolution",
                _ => "All shipped items accounted for"
            };
            var question = active && panels.Received is > 0 ? $"Can the crew start with {panels.Received} panels?"
                : active || !verified ? "What does the crew still need to get started?"
                : "When will the crew need the remaining panels?";
            var callback = sales.Callback;
            var reasons = new List<BriefReason>();
            if (active) reasons.Add(new(shipment.ShipmentId, 0, reviewing ? support.CheckIn : null, "A reported shortage could delay the crew."));
            if (!verified) reasons.Add(new(support.Id, 0, null, "Verify the case before describing Support’s work."));
            if (callback?.Status == "active")
            {
                var overdue = callback.DueAt < sales.AsOf;
                reasons.Add(new(callback.RequestId, overdue ? 1 : 4, callback.DueAt, overdue ? "Callback overdue." : "A callback is scheduled."));
            }
            if (offer.Status is not ("converted" or "withdrawn"))
            {
                var soon = offer.DecisionAt <= sales.AsOf.AddDays(7);
                reasons.Add(new(offer.Id, soon ? 2 : 3, offer.DecisionAt, soon ? "A quote decision is expected within a week." : "Follow up on the open quote."));
            }

            var changes = new List<string>();
            if (sales.Visit is not { } visit) changes.Add("First recorded visit");
            else
            {
                if (receiptVersion > visit.ReceiptVersion)
                    changes.Add(report?.Status == "complete" ? "Receipt corrected" : "Receiving report updated");
                if (quoteVersion + (approval?.Version ?? 0) + (quote.OrderId is null ? 0 : 1) > visit.QuoteVersion)
                    changes.Add("Quote updated");
                if (callback?.Version > visit.CallbackVersion) changes.Add(callback.Status == "active" ? "Callback added" : "Callback canceled");
            }
            // Positive allowlist for copy and print. Never include approval notes, priorities or opportunity fields.
            var draft = new DealerUpdate(Counts("You"),
                !verified ? "I’ll check with Support." : reviewing ? $"{support.Owner} is reviewing the count with Support."
                : report?.Status == "complete" ? "The corrected count clears the shortage." : "I’ll check with Support.",
                callback?.Status == "active" ? callback.DueAt : null);
            return new(s.RunId, s.Revision, account, sales.RepId, s.Seed.Directory.Single(d => d.OrderId == sales.OrderId).DealerName,
                sales.AsOf, sales.Visit?.CompletedAt, changes.ToImmutableArray(), Rank(reasons), sources, sales.OrderId,
                shipment.ShipmentId, receiptVersion, lines, issue, Counts("The dealer"), question, support.Id, caseStatus, reviewing ? support.Owner : null,
                reviewing ? support.CheckIn : null, sales.CaseAvailable, sales.CaseVersion, offer, callback, sales.CallbackAt, draft);
        }
    }
}

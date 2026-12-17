using System.Collections.Immutable;

namespace DealerOrderDesk.Core;

public sealed record InsightCheck(string Id, string AccountId, string OrderId, string Kind, string Trigger,
    string Outcome, DateTimeOffset At, DateTimeOffset? VerifiedAt, DateTimeOffset? ReportedAt,
    double DurationMs, string? Reference, bool Partial, double? ResultReadyMs = null);
public sealed record InsightSearch(string Id, string AccountId, DateTimeOffset At, int Results);
public sealed record InsightFeedback(string CheckId, string AccountId, string OrderId, bool Answered, string Reason = "");
public sealed record InsightInvestigation(string Reference, string AccountId, string OrderId, DateTimeOffset At);
public sealed record InsightJourney(string Id, string AccountId);
public sealed record InsightDealer(string Id, ImmutableArray<DateTimeOffset> Visits);
public sealed record InsightOrder(string Id, bool Partial);
public sealed record InsightTicket(string Id, string OrderId, DateTimeOffset OpenedAt, DateTimeOffset? ResolvedAt);
public sealed record InsightDelivery(string Id, DateTimeOffset EstimateRecordedAt, DateTimeOffset WindowStart,
    DateTimeOffset WindowEnd, DateTimeOffset? DeliveredAt);
public sealed record InsightMetric(string Id, double? Value, string Unit, int? Numerator, int? Denominator, string Detail);
public sealed record InsightsReport(string Source, string RunId, DateTimeOffset From, DateTimeOffset To,
    string Scope, string Feed, int OrderAgeMinutes, bool Capped, ImmutableArray<InsightMetric> Metrics,
    ImmutableArray<InsightCheck> Checks, ImmutableArray<InsightSearch> Searches, ImmutableArray<InsightFeedback> Feedback,
    ImmutableArray<InsightInvestigation> Investigations, ImmutableArray<InsightJourney> Journeys,
    ImmutableArray<InsightDealer> Dealers, ImmutableArray<InsightOrder> Orders,
    ImmutableArray<InsightTicket> Tickets, ImmutableArray<InsightDelivery> Deliveries)
{
    public SupportComparison? Comparison { get; init; }
    public ProductInsights ProductExperience { get; init; } = ProductInsights.Empty;
}

public sealed class InsightState
{
    public const int Limit = 2000;
    public List<InsightCheck> Checks { get; } = [];
    public List<InsightSearch> Searches { get; } = [];
    public List<InsightFeedback> Feedback { get; } = [];
    public List<InsightInvestigation> Investigations { get; } = [];
    public List<InsightJourney> Journeys { get; } = [];
    public bool Capped { get; set; }
}

// Business observations are recorded after the existing revision/sequence checks.
// Reading this report never performs a source check or changes business state.
public sealed class InsightsService(ISessionStore store, TimeProvider clock)
{
    public static void ValidateTrigger(string trigger)
    {
        if (trigger is not ("navigation" or "manual" or "automatic" or "scenario"))
            throw new ArgumentException("Unknown check trigger.");
    }
    public static string? RecordCheck(SessionState s, string account, string order, string kind, string trigger,
        string outcome, DateTimeOffset at, DateTimeOffset? verified, DateTimeOffset? reported,
        double duration, string? reference, bool partial)
    {
        if (s.Insights.Checks.Count >= InsightState.Limit) { s.Insights.Capped = true; return null; }
        var id = $"CHECK-{s.Insights.Checks.Count + 1}";
        s.Insights.Checks.Add(new(id, account, order, kind, trigger, outcome, at, verified, reported,
            Math.Round(duration, 1), reference, partial));
        return id;
    }
    public bool RecordUi(string runId, string action, string id, double duration, bool answered, string reason = "", long? revision = null)
    {
        if (!SupportComparison.ValidReason(reason) || (reason != "" && (action != "feedback" || answered)))
            throw new ArgumentException("Invalid feedback reason.");
        if (action is not ("result" or "feedback" or "journey") || !double.IsFinite(duration) || duration < 0 || duration > 3600000)
            throw new ArgumentException("Invalid observation.");
        lock (store.Gate)
        {
            var s = store.State;
            var persona = OrderDeskService.Personas.Single(p => p.Id == s.PersonaId);
            if (s.RunId != runId || (revision.HasValue && revision != s.Revision) || (persona.Role == "SalesRepresentative" && action != "result")) return false;
            var checks = s.Insights.Checks;
            if (action == "journey")
            {
                if (id is not ("partial" or "saved" or "unavailable" or "delivery")) throw new ArgumentException("Invalid journey.");
                var order = id == "unavailable" ? "DEMO-1044" : "DEMO-1042";
                var kind = id == "delivery" ? "tracking" : "order";
                var matching = checks.Where(c => c.OrderId == order && c.Kind == kind && persona.Accounts.Contains(c.AccountId)).ToArray();
                var recovered = matching.LastOrDefault();
                if (recovered?.Outcome != "fresh") return false;
                if (id != "partial" && !matching.Any(c => c.Outcome == (id == "unavailable" ? "unavailable" : "cached")
                    && s.Insights.Investigations.Any(i => i.Reference == c.Reference) && c.At < recovered.At)) return false;
                if (!s.Insights.Journeys.Any(j => j.Id == id)) s.Insights.Journeys.Add(new(id, recovered.AccountId));
                return true;
            }
            var index = checks.FindIndex(c => c.Id == id && persona.Accounts.Contains(c.AccountId));
            if (index < 0) return false;
            var check = checks[index];
            if (action == "result")
            {
                if (check.ResultReadyMs is null) checks[index] = check with { ResultReadyMs = Math.Round(duration, 1) };
            }
            else
            {
                if (check.Kind != "order" || check.Outcome is not ("fresh" or "cached") || check.ResultReadyMs is null) return false;
                // One response per order in this session; revisiting can update the response.
                s.Insights.Feedback.RemoveAll(f => f.AccountId == check.AccountId && f.OrderId == check.OrderId);
                s.Insights.Feedback.Add(new(check.Id, check.AccountId, check.OrderId, answered, reason));
            }
            return true;
        }
    }
    public InsightsReport GetReport(string source = "session", string feed = "all", int orderAgeMinutes = 15)
    {
        if (source is not ("session" or "example") || feed is not ("all" or "order" or "tracking") || orderAgeMinutes is < 1 or > 1440)
            throw new ArgumentException("Invalid insights filter.");
        InsightsReport data;
        lock (store.Gate)
        {
            var s = store.State;
            var p = OrderDeskService.Personas.Single(p => p.Id == s.PersonaId);
            data = source == "example" ? InsightsExample.Create() : new("session", s.RunId, s.SeedBaseAt, clock.GetUtcNow(),
                string.Join(" / ", p.Accounts), feed, orderAgeMinutes, s.Insights.Capped, [],
                s.Insights.Checks.Where(c => p.Accounts.Contains(c.AccountId)).ToImmutableArray(),
                s.Insights.Searches.Where(c => p.Accounts.Contains(c.AccountId)).ToImmutableArray(),
                s.Insights.Feedback.Where(c => p.Accounts.Contains(c.AccountId)).ToImmutableArray(),
                s.Insights.Investigations.Where(c => p.Accounts.Contains(c.AccountId)).ToImmutableArray(),
                s.Insights.Journeys.Where(c => p.Accounts.Contains(c.AccountId)).ToImmutableArray(), [], [], [], []);
            data = data with { Capped=data.Capped || (source=="session" && s.Products.Capped), ProductExperience=source=="example" ? ProductInsights.Example(data.From) : new(
                s.Products.Attempts.Where(a=>p.Accounts.Contains(a.AccountId)).ToImmutableArray(),
                s.Products.Submissions.Where(a=>p.Accounts.Contains(a.AccountId)).ToImmutableArray(),
                s.Products.Feedback.Where(a=>p.Accounts.Contains(a.AccountId)).ToImmutableArray(),[]) };
        }
        return Calculate(data with { Feed = feed, OrderAgeMinutes = orderAgeMinutes });
    }
    public static double? Percentile(IEnumerable<double> values, double percentile)
    {
        var sorted = values.Order().ToArray();
        if (sorted.Length == 0) return null;
        // Nearest-rank percentiles: both median and p95 use this documented method.
        return sorted[Math.Clamp((int)Math.Ceiling(percentile * sorted.Length) - 1, 0, sorted.Length - 1)];
    }
    public static InsightsReport Calculate(InsightsReport d)
    {
        var metrics = new List<InsightMetric>();
        void Ratio(string id, int numerator, int denominator, string detail) => metrics.Add(new(id,
            denominator == 0 ? null : Math.Round(100.0 * numerator / denominator, 1), "%", numerator, denominator, detail));
        var checks = d.Checks.Where(c => d.Feed == "all" || c.Kind == d.Feed).ToArray();
        var usable = checks.Where(c => c.Outcome is "fresh" or "cached").ToArray();
        var ready = usable.Where(c => c.ResultReadyMs is not null && c.Trigger != "automatic").Select(c => c.ResultReadyMs!.Value).ToArray();
        var responded = d.Feedback.Length;
        var comparison = SupportComparison.Calculate(d);
        var viewedOrders = comparison.EligibleViews;
        Ratio("adoption", d.Dealers.Count(a => a.Visits.Any(v => v >= d.From && v < d.To)), d.Dealers.Length,
            d.Source == "session" ? "A single browser session has no eligible dealer population or weekly history. Use the fictional business example."
            : "Distinct eligible dealer accounts with at least one visit during the example week. Repeat visits do not increase adoption.");
        Ratio("self-service", d.Feedback.Count(f => f.Answered), responded,
            $"{responded} responses across {viewedOrders} distinct order views with usable results. One response per order; nonresponses are excluded. Answers reflect respondents, not every visitor.");
        metrics.Add(new("speed", Percentile(ready, .5), "ms", null, ready.Length,
            $"Navigation/manual checks returning usable results. p95: {Number(Percentile(ready, .95))} ms. Nearest-rank method; includes response/interop time, not human reading time or cold startup."));
        Ratio("search", d.Searches.Count(s => s.Results == 0), d.Searches.Length,
            "Completed nonempty searches after typing settles. Filters apply. No raw search text is retained; empty filters and support-persona searches are excluded.");
        Ratio("reliability", checks.Count(c => c.Outcome == "fresh"), checks.Length,
            $"{checks.Count(c => c.Outcome == "fresh")} fresh; {checks.Count(c => c.Outcome == "cached")} saved; {checks.Count(c => c.Outcome == "unavailable")} unavailable; {checks.Count(c => c.Outcome is not ("fresh" or "cached" or "unavailable"))} other failures. " +
            $"{checks.Count(c => c.Trigger == "automatic")} automatic / {checks.Count(c => c.Trigger != "automatic")} user-initiated. Access denials, canceled and superseded reads are excluded.");
        var ages = usable.Where(c => c.Kind == "order" ? c.VerifiedAt.HasValue : c.ReportedAt.HasValue).ToArray();
        Ratio("freshness", ages.Count(c => c.At - (c.Kind == "order" ? c.VerifiedAt!.Value : c.ReportedAt!.Value)
            > (c.Kind == "order" ? TimeSpan.FromMinutes(d.OrderAgeMinutes) : TrackingService.LocationFreshness)), ages.Length,
            $"Age at the recorded check, not age now. Orders: last verification older than the selected {d.OrderAgeMinutes}-minute analysis threshold (not a WSC policy). Tracking: reported position older than the C# {TrackingService.LocationFreshness.TotalSeconds:0}-second policy. Missing information excluded.");
        var eligibleIds = d.Orders.Select(o => o.Id).ToHashSet();
        var resolved = d.Tickets.Where(t => t.OpenedAt >= d.From && t.OpenedAt < d.To && eligibleIds.Contains(t.OrderId))
            .DistinctBy(t => t.Id).Where(t => t.ResolvedAt < d.To).ToArray();
        var contactCount = comparison.Partial.Contacts + comparison.Other.Contacts;
        metrics.Add(new("support", d.Orders.Length == 0 ? null : Math.Round(contactCount * 100.0 / d.Orders.Length, 1),
            "per 100 orders", contactCount, d.Orders.Length,
            d.Source == "session" ? $"{d.Investigations.Length} distinct diagnostic references investigated. These are demo investigations, not customer contacts or resolved tickets."
            : $"{resolved.Length} resolved / {comparison.Partial.Open + comparison.Other.Open} still open. Median resolution: {Number(Percentile(resolved.Select(t => (t.ResolvedAt!.Value - t.OpenedAt).TotalMinutes), .5))} minutes among resolved tickets only. Open tickets excluded from that median."));
        var partial = comparison.Partial;
        var other = comparison.Other;
        metrics.Add(new("partial", partial.PerHundred is double rate ? Math.Round(rate, 1) : null, "per 100 partial orders",
            partial.Contacts, partial.Orders, d.Source == "session" ? "Requires an order cohort and recorded customer contacts. Partial shipments alone do not indicate a service failure."
            : $"Other orders: {Number(other.PerHundred)} contacts per 100 orders ({other.Contacts}/{other.Orders}). This association does not establish cause."));
        var deliveries = d.Deliveries.Where(x => x.DeliveredAt.HasValue).ToArray();
        Ratio("arrival", deliveries.Count(x => x.DeliveredAt >= x.WindowStart && x.DeliveredAt <= x.WindowEnd), deliveries.Length,
            d.Source == "session" ? "No confirmed deliveries exist in this simulation. A vehicle reaching the endpoint is not proof of delivery."
            : $"Compares confirmed delivery with the estimate recorded at dispatch; later estimates never replace this baseline. {d.Deliveries.Length - deliveries.Length} shipments without confirmation excluded. This measures estimate accuracy, not a contractual on-time delivery SLA.");
        // One recovery interval per order/feed outage episode, not one per failed poll.
        var recoveries = new List<double>();
        var open = 0;
        foreach (var group in checks.GroupBy(c => (c.AccountId, c.OrderId, c.Kind)))
        {
            DateTimeOffset? failedAt = null;
            foreach (var c in group.OrderBy(c => c.At))
                if (c.Outcome == "fresh") { if (failedAt is not null) recoveries.Add(Math.Max(0, ((c.VerifiedAt ?? c.At) - failedAt.Value).TotalSeconds)); failedAt = null; }
                else failedAt ??= c.At;
            if (failedAt is not null) open++;
        }
        metrics.Add(new("recovery", Percentile(recoveries, .5), "seconds", null, recoveries.Count,
            $"{recoveries.Count} closed / {open} open episodes. First failed check to next successful verification for the same account/order/feed. A restored simulator setting alone does not close an episode. Not ticket-resolution time."));
        return d with { Comparison = comparison, Metrics = metrics.ToImmutableArray(), ProductExperience=d.ProductExperience.Calculate() };
    }
    private static string Number(double? value) => value.HasValue ? Math.Round(value.Value, 1).ToString("0.#", System.Globalization.CultureInfo.InvariantCulture) : "not measured";
}

// Repeatable raw records, deliberately unrelated to WSC operational data.
// Cards are calculated from these rows, never hardcoded headline values.
internal static class InsightsExample
{
    public static InsightsReport Create()
    {
        var start = new DateTimeOffset(2026, 11, 23, 0, 0, 0, TimeSpan.Zero);
        var dealers = Enumerable.Range(1, 20).Select(i => new InsightDealer($"EX-DEALER-{i:00}",
            i <= 12 ? (i <= 8 ? ImmutableArray.Create(start.AddDays(1), start.AddDays(4)) : [start.AddDays(2)]) : [])).ToImmutableArray();
        var orders = Enumerable.Range(1, 200).Select(i => new InsightOrder($"EX-ORDER-{i:000}", i <= 60)).ToImmutableArray();
        var checks = Enumerable.Range(0, 100).Select(i =>
        {
            var tracking = i >= 60;
            var index = tracking ? i - 60 : i;
            var outcome = index < (tracking ? 28 : 52) ? "fresh" : index < (tracking ? 37 : 58) ? "cached" : "unavailable";
            var at = start.AddHours(8).AddMinutes(i * 5);
            var verified = outcome == "unavailable" ? (DateTimeOffset?)null : at.AddMinutes(outcome == "cached" ? -20 : 0);
            return new InsightCheck($"EX-CHECK-{i + 1:000}", dealers[i % 12].Id, orders[i].Id, tracking ? "tracking" : "order",
                tracking ? "automatic" : "navigation", outcome, at, verified,
                tracking && verified.HasValue ? at.AddSeconds(outcome == "cached" ? -120 : -20) : null,
                180 + i * 4, outcome == "fresh" ? null : $"EX-REF-{i + 1:000}", orders[i].Partial,
                i < 40 ? (i < 20 ? 1000 + i * 40 : i < 37 ? 1800 + (i - 20) * 100 : 7200 + (i - 37) * 200) : null);
        }).ToImmutableArray();
        var searches = Enumerable.Range(1, 50).Select(i => new InsightSearch($"EX-SEARCH-{i:00}", dealers[i % 12].Id, start.AddHours(i), i <= 10 ? 0 : 3)).ToImmutableArray();
        string[] reasons = ["ship-date", "stock", "ship-date", "shortage", "location", "ship-date", "other", ""];
        var feedback = checks.Take(32).Select((c, i) => new InsightFeedback(c.Id, c.AccountId, c.OrderId, i < 24,
            i < 24 ? "" : reasons[i - 24])).ToImmutableArray();
        var tickets = Enumerable.Range(0, 18).Select(i => new InsightTicket($"EX-TICKET-{i + 1:00}", orders[i < 12 ? i : 60 + i].Id,
            start.AddHours(12 + i), i < 15 ? start.AddHours(12 + i).AddMinutes(10 + i * 5) : null)).ToImmutableArray();
        var deliveries = Enumerable.Range(0, 22).Select(i => new InsightDelivery($"EX-DELIVERY-{i + 1:00}", start.AddDays(2),
            start.AddDays(2).AddHours(2), start.AddDays(2).AddHours(3),
            i >= 20 ? null : start.AddDays(2).AddHours(2).AddMinutes(i < 16 ? 30 : 80))).ToImmutableArray();
        return new("example", "FICTIONAL-WEEK-2026-11-23", start, start.AddDays(7), "20 fictional eligible dealer accounts", "all", 15, false,
            [], checks, searches, feedback, [], [], dealers, orders, tickets, deliveries);
    }
}

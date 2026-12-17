using System.Collections.Immutable;

namespace DealerOrderDesk.Core;

public sealed record SupportGroup(int Orders, int Contacts, int RepeatContacts, int Open, int Resolved,
    double? PerHundred, double? MedianMinutes);
public sealed record FeedbackReason(string Code, int Count);
public sealed record SupportComparison(SupportGroup Partial, SupportGroup Other, double? RateRatio, int Unmatched,
    int EligibleViews, int Responses, int FreshPartial, int FreshPartialNegative, int Unanswered, int WithReason,
    ImmutableArray<FeedbackReason> Reasons)
{
    public static bool ValidReason(string code) =>
        code is "" or "ship-date" or "stock" or "location" or "shortage" or "invoice" or "warranty" or "other";

    public static SupportComparison Calculate(InsightsReport report)
    {
        var orders = report.Orders.ToDictionary(o => o.Id);
        var tickets = report.Tickets.Where(t => t.OpenedAt >= report.From && t.OpenedAt < report.To)
            .DistinctBy(t => t.Id).ToArray();
        SupportGroup Group(bool partial)
        {
            var eligible = orders.Values.Count(o => o.Partial == partial);
            var linked = tickets.Where(t => orders.TryGetValue(t.OrderId, out var order) && order.Partial == partial).ToArray();
            var resolved = linked.Where(t => t.ResolvedAt < report.To).ToArray();
            return new(eligible, linked.Length, linked.Length - linked.DistinctBy(t => t.OrderId).Count(),
                linked.Length - resolved.Length, resolved.Length, eligible > 0 ? linked.Length * 100d / eligible : null,
                InsightsService.Percentile(resolved.Select(t => (t.ResolvedAt!.Value - t.OpenedAt).TotalMinutes), .5));
        }
        var partial = Group(true);
        var other = Group(false);
        var eligibleViews = report.Checks.Where(c => c.Kind == "order" && c.ResultReadyMs.HasValue && c.Outcome is "fresh" or "cached")
            .DistinctBy(c => (c.AccountId, c.OrderId)).Count();
        var fresh = (from f in report.Feedback
                     join c in report.Checks on (f.CheckId, f.AccountId, f.OrderId) equals (c.Id, c.AccountId, c.OrderId)
                     where c.Kind == "order" && c.Outcome == "fresh" && c.Partial
                     select f).ToArray();
        var unanswered = report.Feedback.Where(f => !f.Answered).ToArray();
        var reasons = unanswered.Where(f => f.Reason.Length > 0).GroupBy(f => f.Reason)
            .Select(g => new FeedbackReason(g.Key, g.Count())).OrderByDescending(r => r.Count)
            .ThenBy(r => r.Code, StringComparer.Ordinal).ToImmutableArray();
        return new(partial, other, other.PerHundred > 0 ? partial.PerHundred / other.PerHundred : null,
            tickets.Length - partial.Contacts - other.Contacts, eligibleViews, report.Feedback.Length, fresh.Length,
            fresh.Count(f => !f.Answered), unanswered.Length, reasons.Sum(r => r.Count), reasons);
    }
}

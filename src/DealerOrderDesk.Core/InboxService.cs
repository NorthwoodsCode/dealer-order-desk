using System.Collections.Immutable;

namespace DealerOrderDesk.Core;

public sealed class InboxService(ISessionStore store, TimeProvider clock)
{
    private static string Key(string account, string order, string feed) => $"{account}:{order}:{feed}";
    private static void Trim(WorkflowState w)
    {
        if (w.SourceHistory.Count > 200) { w.SourceHistory.RemoveRange(0, w.SourceHistory.Count - 200); w.HistoryTruncated = true; }
        if (w.ArrivalHistory.Count > 200) { w.ArrivalHistory.RemoveRange(0, w.ArrivalHistory.Count - 200); w.HistoryTruncated = true; }
    }
    private static void Resolve(WorkflowState w, string key, DateTimeOffset now)
    {
        if (!w.ActiveSources.Remove(key, out var episode)) return;
        w.SourceHistory.Add(episode with { Resolved = true, UpdatedAt = now });
        Trim(w);
    }
    public static void Observe(SessionState s, string account, string order, string feed, string outcome,
        DateTimeOffset attempted, DateTimeOffset? verified, bool hasData, string? reference, DateTimeOffset now, VehicleLocation? location = null)
    {
        EvaluateTime(s, now);
        var w = s.Workflows;
        var key = Key(account, order, feed);
        var freshUntil = location?.ReportedAt + TrackingService.LocationFreshness;
        var observed = new SourceObservation(account, order, feed, outcome, attempted, verified, freshUntil, hasData, reference);
        w.Sources[key] = observed;
        if (outcome == "fresh")
        {
            Resolve(w, key, now);
            if (location is not null)
            {
                if (!w.Arrivals.TryGetValue(order, out var arrival)) w.Arrivals[order] = new(location, now);
                else if (arrival.Current != location)
                {
                    arrival.Current = location;
                    arrival.UpdatedAt = now;
                    arrival.Version++;
                }
            }
        }
        else
        {
            if (w.ActiveSources.TryGetValue(key, out var existing))
                w.ActiveSources[key] = existing with { Source = observed, Attempts = existing.Attempts + 1, UpdatedAt = now };
            else w.ActiveSources[key] = new($"SOURCE-{++w.EpisodeSequence}", observed, now, now, 1, false);
        }
    }
    private static void EvaluateTime(SessionState s, DateTimeOffset now)
    {
        foreach (var (key, source) in s.Workflows.Sources)
        {
            if (source.Feed != "tracking" || source.Outcome != "fresh" || source.FreshUntil is null || now <= source.FreshUntil || s.Workflows.ActiveSources.ContainsKey(key)) continue;
            s.Workflows.ActiveSources[key] = new($"SOURCE-{++s.Workflows.EpisodeSequence}", source with { Outcome = "stale" }, source.FreshUntil.Value, source.FreshUntil.Value, 0, false);
        }
    }
    private static bool Changed(VehicleLocation before, VehicleLocation after) =>
        Math.Abs((after.ArrivalWindowStart - before.ArrivalWindowStart).TotalMinutes) >= 15 ||
        Math.Abs((after.ArrivalWindowEnd - before.ArrivalWindowEnd).TotalMinutes) >= 15;
    private static InboxItem ArrivalItem(SessionState s, string order, ArrivalEvidence a)
    {
        var baseline = a.Reviewed.GetValueOrDefault(s.PersonaId) ?? a.Initial;
        var source = s.Workflows.Sources.GetValueOrDefault(Key(a.Current.AccountId, order, "tracking"));
        var saved = source?.Outcome != "fresh";
        return new($"ARRIVAL-{order}", "tracking", a.Current.AccountId, order, "Arrival window changed",
            saved ? "Saved estimate; verify tracking before relying on it." : "Verified simulated estimate. Changes of at least 15 minutes require review (demo rule).",
            $"#/orders/{order}/tracking", "active", a.Version, a.FirstSeen, a.UpdatedAt, Action: WorkflowRules.Actor(s).Role == "SalesRepresentative" ? null : "review_arrival", LastVerifiedAt:source?.VerifiedAt, LastAttemptedAt:source?.AttemptedAt,
            PriorWindowStart:baseline.ArrivalWindowStart, PriorWindowEnd:baseline.ArrivalWindowEnd, CurrentWindowStart:a.Current.ArrivalWindowStart, CurrentWindowEnd:a.Current.ArrivalWindowEnd);
    }
    public WorkflowResult ReviewArrival(string run, long revision, string requestId, string order, int version)
    {
        lock (store.Gate)
        {
            var s = store.State;
            return WorkflowRules.Apply(s, run, revision, requestId, $"arrival:{order}:{version}", () =>
            {
                if (WorkflowRules.Actor(s).Role == "SalesRepresentative" || !s.Workflows.Arrivals.TryGetValue(order, out var a) || !WorkflowRules.Allowed(s, a.Current.AccountId)) return new(false, "This arrival is unavailable for this account.");
                if (a.Version != version) return new(false, "The arrival information changed. Review the latest window.");
                if (!Changed(a.Reviewed.GetValueOrDefault(s.PersonaId) ?? a.Initial, a.Current)) return new(false, "There is no material arrival change to review.");
                s.Workflows.ArrivalHistory.Add((s.PersonaId, ArrivalItem(s, order, a) with { Id = $"ARRIVAL-{order}-{version}", State = "reviewed", UpdatedAt = clock.GetUtcNow(), Action = null }));
                a.Reviewed[s.PersonaId] = a.Current;
                Trim(s.Workflows);
                return new(true, "Arrival change reviewed. This does not confirm delivery.");
            });
        }
    }
    public InboxReport Get()
    {
        lock (store.Gate)
        {
            var s = store.State;
            var now = clock.GetUtcNow();
            EvaluateTime(s, now);
            var w = s.Workflows;
            var items = new List<InboxItem>();
            foreach (var episode in w.ActiveSources.Values.Concat(w.SourceHistory))
            {
                var o = episode.Source;
                if (!WorkflowRules.Allowed(s, o.AccountId)) continue;
                var stale = o.Feed == "tracking" && o.FreshUntil is not null && now > o.FreshUntil;
                var evidence = $"{episode.Attempts} failed check(s). " + (o.HasData ? "Last verified information retained." : "No usable details were returned.") +
                    (stale && !episode.Resolved ? " Location needs a new verification." : "");
                var title = o.Outcome == "stale" ? "Location needs verification" : o.Feed == "tracking" ? "Tracking could not be verified" : "Order could not be verified";
                items.Add(new(episode.Id, o.Feed == "order" ? "orders" : "tracking", o.AccountId, o.OrderId, title, evidence,
                    $"#/orders/{o.OrderId}{(o.Feed == "tracking" ? "/tracking" : "")}", episode.Resolved ? "resolved" : "active", episode.Attempts, episode.FirstSeen, episode.UpdatedAt, o.Reference, LastVerifiedAt:o.VerifiedAt, LastAttemptedAt:o.AttemptedAt));
            }
            foreach (var (order, a) in w.Arrivals)
            {
                if (WorkflowRules.Allowed(s, a.Current.AccountId) && Changed(a.Reviewed.GetValueOrDefault(s.PersonaId) ?? a.Initial, a.Current))
                {
                    var item = ArrivalItem(s, order, a);
                    if (now > a.Current.ReportedAt + TrackingService.LocationFreshness) item = item with { Evidence = item.Evidence + " Location is now older than one minute." };
                    items.Add(item);
                }
            }
            items.AddRange(w.ArrivalHistory.Where(h => h.Persona == s.PersonaId && WorkflowRules.Allowed(s, h.Item.AccountId)).Select(h => h.Item));
            foreach (var a in w.Approvals.Values.Where(a => WorkflowRules.Allowed(s, a.AccountId)))
            {
                var quote = s.Commerce.Quotes.Single(q => q.Id == a.QuoteId);
                var active = a.ReplacementId is null && a.Status is "pending" or "changes_requested";
                items.Add(new($"APPROVAL-{a.QuoteId}", "approvals", a.AccountId, a.QuoteId,
                    a.Status == "pending" ? "Quote awaiting approval" : a.Status == "changes_requested" ? "Quote changes requested" : $"Quote approval: {a.Status}",
                    $"{quote.Project} · {quote.Pricing.Total:F2} USD before tax" + (a.ReplacementId is null ? "" : $" · Replaced by {a.ReplacementId}"),
                    $"#/quotes/{a.QuoteId}", active ? "active" : a.Status, a.Version, a.RequestedAt, a.UpdatedAt));
            }
            foreach (var r in w.Reports.Values.Where(r => WorkflowRules.Allowed(s, r.AccountId)))
            {
                var missing = r.Lines.Where(l => l.Missing > 0).ToArray();
                var active = missing.Length > 0 && r.Status is "reported" or "under_review";
                items.Add(new($"RECEIPT-{r.OrderId}", "receiving", r.AccountId, r.OrderId,
                    active ? "Reported shipment shortage" : r.Status == "complete" ? "Receipt has no reported shortage" : "Shortage resolution recorded",
                    missing.Length == 0 ? "Reported received quantities match the assigned shipment." : string.Join("; ", missing.Select(l => $"{l.Description}: {l.Missing} missing ({l.Received}/{l.Expected} received)")),
                    $"#/orders/{r.OrderId}/receiving", active ? "active" : r.Status, r.Version, r.ReportedAt, r.UpdatedAt));
            }
            var result = items.OrderBy(i => i.State == "active" ? 0 : 1).ThenByDescending(i => i.UpdatedAt).ThenBy(i => i.Id).ToImmutableArray();
            return new(s.RunId, s.Revision, result, result.Count(i => i.State == "active"), w.Sources.Values.Count(o => o.Feed == "order" && WorkflowRules.Allowed(s, o.AccountId)),
                s.Seed.Directory.Count(d => WorkflowRules.Allowed(s, d.AccountId)), w.Sources.Values.Count(o => o.Feed == "tracking" && WorkflowRules.Allowed(s, o.AccountId)), w.HistoryTruncated);
        }
    }
}

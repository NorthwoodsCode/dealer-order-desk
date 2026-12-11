using System.Collections.Immutable;
using System.Diagnostics;

namespace DealerOrderDesk.Core;

public sealed class OrderDeskService(IOrderSource source, ISessionStore store, IDemoSeedFactory seeds,
    TimeProvider clock, TimeSpan? sourceTimeout = null)
{
    public static readonly ImmutableArray<Persona> Personas = [
        new("dealer-a", "Northwoods Demo", "DealerUser", ["DEALER-A"]),
        new("dealer-b", "Lakeside Demo", "DealerUser", ["DEALER-B"]),
        new("support-agent", "Demo Support", "SupportAgent", ["DEALER-A", "DEALER-B"])
    ];
    public DemoStatus GetDemoStatus()
    {
        lock (store.Gate) return Status(store.State);
    }
    public Persona GetSession() => GetDemoStatus().Persona;
    private static Persona Active(SessionState s) => Personas.Single(p => p.Id == s.PersonaId);
    private static DemoStatus Status(SessionState s) => new(Active(s), s.SourceAvailable, s.Revision, s.RunId, s.SeedBaseAt, s.TrackingAvailable);

    public DemoStatus SelectPersona(string id)
    {
        if (!Personas.Any(p => p.Id == id)) throw new ArgumentException("Choose a listed demo persona.");
        lock (store.Gate)
        {
            store.State.PersonaId = id;
            store.State.Revision++;
            return Status(store.State);
        }
    }
    public DemoStatus SetScenario(string action)
    {
        if (action is not ("normal" or "outage" or "uncached")) throw new ArgumentException("Unknown demo scenario.");
        lock (store.Gate)
        {
            var s = store.State;
            if (action == "uncached" && !Active(s).Accounts.Contains("DEALER-A"))
                throw new ArgumentException("This example belongs to Northwoods Demo.");
            s.SourceAvailable = action == "normal";
            if (action == "uncached") s.Snapshots.Remove(("DEALER-A", "DEMO-1044"));
            s.Revision++;
            return Status(s);
        }
    }
    public DemoStatus ResetDemo()
    {
        lock (store.Gate)
        {
            var now = clock.GetUtcNow();
            var s = new SessionState { Seed = seeds.Create(now), SeedBaseAt = now, Revision = store.State.Revision + 1 };
            foreach (var id in s.Seed.InitiallySaved)
            {
                var details = s.Seed.Orders[id];
                s.Snapshots.Add((details.AccountId, id), new(details, now.AddMinutes(-5)));
            }
            store.State = s;
            return Status(s);
        }
    }
    public ImmutableArray<OrderSummary> ListOrders(string search = "", string status = "all")
    {
        if (search.Length > 100 || status is not ("all" or "Not checked" or "Processing" or "Partially shipped" or "Shipped"))
            throw new ArgumentException("Invalid order filter.");
        lock (store.Gate)
        {
            var s = store.State;
            return s.Seed.Directory.Where(d => Active(s).Accounts.Contains(d.AccountId))
                .Where(d => d.OrderId.Contains(search.Trim(), StringComparison.OrdinalIgnoreCase)
                    || d.PurchaseOrder.Contains(search.Trim(), StringComparison.OrdinalIgnoreCase))
                .Select(d => { s.Snapshots.TryGetValue((d.AccountId, d.OrderId), out var snap);
                    return new OrderSummary(d, snap?.Order.Status ?? "Not checked", snap?.LastVerifiedAt); })
                .Where(o => status == "all" || o.Status == status).ToImmutableArray();
        }
    }
    public SupportResult GetSupportRequest(string reference)
    {
        lock (store.Gate)
        {
            var s = store.State;
            var p = Active(s);
            if (p.Role != "SupportAgent") return new("forbidden", null, "Support investigation is available to the demo support persona.");
            if (!s.Diagnostics.TryGetValue(reference, out var record) || !p.Accounts.Contains(record.AccountId))
                return new("not_found", null, "This reference isn't available in the current demo session. Start from Orders to create a new example.");
            return new("found", record, "Recorded failed source attempt.");
        }
    }

    public async Task<DetailResult> GetOrderAsync(string orderId, CancellationToken cancellationToken = default)
    {
        SessionState captured; OrderDirectoryEntry directory; long revision; long sequence;
        lock (store.Gate)
        {
            captured = store.State;
            var entry = captured.Seed.Directory.FirstOrDefault(d => d.OrderId == orderId && Active(captured).Accounts.Contains(d.AccountId));
            if (entry is null) return Error("not_found", "This order isn't available for this account.", captured);
            directory = entry;
            revision = captured.Revision;
            sequence = captured.ReadSequences.GetValueOrDefault(orderId) + 1;
            captured.ReadSequences[orderId] = sequence;
        }
        var attempted = clock.GetUtcNow();
        var stopwatch = Stopwatch.StartNew();
        OrderDetails? accepted = null;
        string? failure = null;
        string summary = "";
        using var sourceCancellation = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        try
        {
            accepted = await source.GetOrderAsync(directory.AccountId, orderId, sourceCancellation.Token)
                .WaitAsync(sourceTimeout ?? TimeSpan.FromSeconds(2), clock, cancellationToken);
            if (!Valid(accepted, directory))
            {
                accepted = null;
                failure = "invalid_source_data";
                summary = "The source returned inconsistent order information. The saved information was not replaced.";
            }
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested) { throw; }
        catch (TimeoutException)
        {
            sourceCancellation.Cancel();
            failure = "source_timeout";
            summary = "The order source did not respond within the time limit.";
        }
        catch (SourceTimeoutException) { failure = "source_timeout"; summary = "The order source did not respond within the time limit."; }
        catch (SourceUnavailableException) { failure = "source_unavailable"; summary = "The simulated order source is unavailable."; }
        catch (Exception) { failure = "unexpected_error"; summary = "The order could not be verified because of an unexpected error. Try again."; }
        stopwatch.Stop();
        cancellationToken.ThrowIfCancellationRequested();

        // A short commit after await; never hold the session lock across a source call.
        lock (store.Gate)
        {
            var s = store.State;
            if (!ReferenceEquals(s, captured) || s.Revision != revision || s.ReadSequences[orderId] != sequence)
                return Error("demo_state_changed", "Demo state changed. Refresh to read the current source.", s);
            s.Snapshots.TryGetValue((directory.AccountId, orderId), out var previous);
            if (accepted is not null)
            {
                var verified = clock.GetUtcNow();
                s.Snapshots[(directory.AccountId, orderId)] = new(accepted, verified);
                return new("fresh", accepted, directory, verified, attempted, null, "Order information verified just now.", s.RunId, s.Revision, s.Seed.Shipments.ContainsKey(orderId));
            }
            var canFallback = failure is "source_unavailable" or "source_timeout";
            var useSnapshot = canFallback && previous is not null;
            string reference;
            do { reference = "DOD-" + Guid.NewGuid().ToString("N").ToUpperInvariant(); } while (s.Diagnostics.ContainsKey(reference));
            s.Diagnostics.Add(reference, new(reference, directory.AccountId, orderId, attempted, Math.Round(stopwatch.Elapsed.TotalMilliseconds, 1),
                failure!, useSnapshot, previous?.LastVerifiedAt, s.RunId, s.Revision, summary));
            return new(useSnapshot ? "cached" : canFallback ? "unavailable" : failure!, useSnapshot ? previous!.Order : null, directory,
                useSnapshot ? previous!.LastVerifiedAt : null, attempted, reference,
                useSnapshot ? "We couldn't refresh this order. Showing the last verified information."
                    : canFallback ? "Order status is temporarily unavailable. Try refreshing, or use the reference when investigating this demo." : summary,
                s.RunId, s.Revision, s.Seed.Shipments.ContainsKey(orderId));
        }
    }
    private static DetailResult Error(string outcome, string message, SessionState s) => new(outcome, null, null, null, null, null, message, s.RunId, s.Revision);

    private static bool Valid(OrderDetails? o, OrderDirectoryEntry d)
    {
        if (o is null || o.OrderId != d.OrderId || o.AccountId != d.AccountId ||
            o.Status is not ("Processing" or "Partially shipped" or "Shipped") || o.SourceUpdatedAt == default ||
            o.Lines.IsDefaultOrEmpty || o.History.IsDefaultOrEmpty) return false;
        if (o.Lines.Any(l => l is null || string.IsNullOrWhiteSpace(l.Sku) || string.IsNullOrWhiteSpace(l.Description) ||
                l.Ordered < 0 || l.Shipped < 0 || l.Shipped > l.Ordered) || o.Lines.Select(l => l.Sku).Distinct().Count() != o.Lines.Length) return false;
        if (o.Status == "Shipped" && o.Lines.Any(l => l.Remaining != 0) ||
            o.Status == "Processing" && o.Lines.Any(l => l.Shipped != 0) ||
            o.Status == "Partially shipped" && (!o.Lines.Any(l => l.Shipped > 0) || !o.Lines.Any(l => l.Remaining > 0))) return false;
        return o.History.All(h => h is not null && h.Status is "Processing" or "Partially shipped" or "Shipped"
                && !string.IsNullOrWhiteSpace(h.Description) && h.At >= d.PlacedAt && h.At <= o.SourceUpdatedAt)
            && o.History.SequenceEqual(o.History.OrderBy(h => h.At)) && o.History[^1].Status == o.Status;
    }
}

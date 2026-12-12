using System.Diagnostics;

namespace DealerOrderDesk.Core;

public sealed class TrackingService(ITrackingSource source, ISessionStore store, TimeProvider clock,
    TimeSpan? sourceTimeout = null)
{
    public static readonly TimeSpan LocationFreshness = TimeSpan.FromMinutes(1);
    private static bool Allowed(SessionState s, string account) =>
        OrderDeskService.Personas.Single(p => p.Id == s.PersonaId).Accounts.Contains(account);

    public void SetScenario(string orderId, string action)
    {
        if (action is not ("outage" or "normal" or "advance" or "uncached" or "delay"))
            throw new ArgumentException("Unknown tracking scenario.");
        lock (store.Gate)
        {
            var s = store.State;
            if (!s.Seed.Shipments.TryGetValue(orderId, out var shipment) || !Allowed(s, shipment.AccountId))
                throw new ArgumentException("Tracking is not available for this order and persona.");
            if (action == "advance")
            {
                if (!s.TrackingAvailable) throw new ArgumentException("Restore the tracking feed before advancing.");
                s.TrackingStartedAt ??= clock.GetUtcNow();
                s.TrackingStepOffset++;
            }
            else if (action == "delay")
            {
                if (!s.TrackingAvailable) throw new ArgumentException("Restore tracking before changing arrival.");
                s.ArrivalDelayMinutes += 30;
            }
            else s.TrackingAvailable = action == "normal";
            if (action == "uncached") s.TrackingSnapshots.Remove((shipment.AccountId, shipment.ShipmentId));
            s.TrackingRevision++;
        }
    }

    public async Task<TrackingResult> GetTrackingAsync(string orderId, CancellationToken cancellationToken = default, string trigger = "navigation")
    {
        InsightsService.ValidateTrigger(trigger);
        SessionState captured; Shipment shipment; long revision; long trackingRevision; long sequence;
        lock (store.Gate)
        {
            captured = store.State;
            var entry = captured.Seed.Directory.FirstOrDefault(d => d.OrderId == orderId && Allowed(captured, d.AccountId));
            if (entry is null) return Empty("not_found", "This order isn't available for this account.", captured);
            if (!captured.Seed.Shipments.TryGetValue(orderId, out shipment!))
                return Empty("not_tracked", "This fictional order has no tracking example. Open DEMO-1042 to explore shipment tracking.", captured);
            revision = captured.Revision;
            trackingRevision = captured.TrackingRevision;
            sequence = captured.TrackingReadSequences.GetValueOrDefault(orderId) + 1;
            captured.TrackingReadSequences[orderId] = sequence;
        }
        var attempted = clock.GetUtcNow();
        var stopwatch = Stopwatch.StartNew();
        VehicleLocation? accepted = null;
        string? failure = null;
        var summary = "";
        using var cancellation = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        try
        {
            accepted = await source.GetLocationAsync(shipment, cancellation.Token)
                .WaitAsync(sourceTimeout ?? TimeSpan.FromSeconds(2), clock, cancellationToken);
            if (!Valid(accepted, shipment, clock.GetUtcNow()))
            {
                accepted = null;
                failure = "invalid_tracking_data";
                summary = "The tracking feed returned inconsistent location information. The saved location was not replaced.";
            }
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested) { throw; }
        catch (TimeoutException) { cancellation.Cancel(); failure = "tracking_timeout"; summary = "The tracking feed did not respond within the time limit."; }
        catch (SourceTimeoutException) { failure = "tracking_timeout"; summary = "The tracking feed did not respond within the time limit."; }
        catch (SourceUnavailableException) { failure = "tracking_unavailable"; summary = "The simulated tracking feed is unavailable."; }
        catch (Exception) { failure = "unexpected_tracking_error"; summary = "The location could not be verified because of an unexpected error."; }
        stopwatch.Stop();
        cancellationToken.ThrowIfCancellationRequested();
        lock (store.Gate)
        {
            var s = store.State;
            if (!ReferenceEquals(s, captured) || s.Revision != revision || s.TrackingRevision != trackingRevision || s.TrackingReadSequences[orderId] != sequence)
                return Empty("demo_state_changed", "Demo state changed. Check location again.", s);
            var key = (shipment.AccountId, shipment.ShipmentId);
            s.TrackingSnapshots.TryGetValue(key, out var previous);
            if (accepted is not null)
            {
                if (previous is not null && (accepted.Sequence < previous.Location.Sequence || accepted.ReportedAt < previous.Location.ReportedAt))
                { failure = "out_of_order_location"; summary = "An older location update was ignored. The newer saved location was retained."; }
                else if (clock.GetUtcNow() - accepted.ReportedAt > LocationFreshness)
                { failure = "stale_location"; summary = "The tracking feed returned a location more than one minute old. It was not accepted as a current update."; }
                else
                {
                    var verified = clock.GetUtcNow();
                    s.TrackingSnapshots[key] = new(accepted, verified);
                    InboxService.Observe(s, shipment.AccountId, orderId, "tracking", "fresh", attempted, verified, true, null, verified, accepted);
                    var observation = InsightsService.RecordCheck(s, shipment.AccountId, orderId, "tracking", trigger, "fresh", attempted,
                        verified, accepted.ReportedAt, stopwatch.Elapsed.TotalMilliseconds, null, !shipment.UnassignedLines.IsEmpty);
                    return new("fresh", shipment, accepted, verified, attempted, null, "Simulated location verified.", s.RunId, s.Revision, accepted.ReportedAt + LocationFreshness, observation);
                }
            }
            var canFallback = failure is "tracking_unavailable" or "tracking_timeout" or "out_of_order_location" or "stale_location";
            var useSnapshot = canFallback && previous is not null;
            var reference = "DOD-" + Guid.NewGuid().ToString("N").ToUpperInvariant();
            s.Diagnostics.Add(reference, new(reference, shipment.AccountId, orderId, attempted,
                Math.Round(stopwatch.Elapsed.TotalMilliseconds, 1), failure!, useSnapshot, previous?.LastVerifiedAt,
                s.RunId, s.Revision, summary, "tracking", shipment.ShipmentId));
            var outcome = useSnapshot ? "cached" : canFallback ? "unavailable" : failure == "invalid_tracking_data" ? "invalid_source_data" : "unexpected_error";
            InboxService.Observe(s, shipment.AccountId, orderId, "tracking", outcome, attempted, useSnapshot ? previous!.LastVerifiedAt : null, useSnapshot, reference, clock.GetUtcNow(), useSnapshot ? previous!.Location : null);
            var failureObservation = InsightsService.RecordCheck(s, shipment.AccountId, orderId, "tracking", trigger, outcome, attempted,
                useSnapshot ? previous!.LastVerifiedAt : null, useSnapshot ? previous!.Location.ReportedAt : null,
                stopwatch.Elapsed.TotalMilliseconds, reference, !shipment.UnassignedLines.IsEmpty);
            return new(outcome, shipment,
                useSnapshot ? previous!.Location : null, useSnapshot ? previous!.LastVerifiedAt : null, attempted, reference,
                summary, s.RunId, s.Revision, useSnapshot ? previous!.Location.ReportedAt + LocationFreshness : null, failureObservation);
        }
    }
    private static TrackingResult Empty(string outcome, string message, SessionState s) =>
        new(outcome, null, null, null, null, null, message, s.RunId, s.Revision);
    private static bool Valid(VehicleLocation? p, Shipment s, DateTimeOffset now) => p is not null &&
        p.ShipmentId == s.ShipmentId && p.AccountId == s.AccountId && p.Sequence >= 0 &&
        p.RouteIndex >= 0 && p.RouteIndex < s.Route.Length && p.Position is not null &&
        double.IsFinite(p.Position.Latitude) && p.Position.Latitude is >= -90 and <= 90 &&
        double.IsFinite(p.Position.Longitude) && p.Position.Longitude is >= -180 and <= 180 &&
        p.Position == s.Route[p.RouteIndex] && p.ReportedAt != default && p.ReportedAt <= now.AddSeconds(5) &&
        p.ArrivalWindowStart >= p.ReportedAt && p.ArrivalWindowEnd > p.ArrivalWindowStart;
}

using DealerOrderDesk.Core;

namespace DealerOrderDesk.Simulation;

// Fictional accelerated playback, never a real GPS or routing feed.
public sealed class SimulatedTrackingSource(ISessionStore store, TimeProvider clock) : ITrackingSource
{
    public async Task<VehicleLocation> GetLocationAsync(Shipment shipment, CancellationToken cancellationToken)
    {
        VehicleLocation location;
        bool available;
        lock (store.Gate)
        {
            var s = store.State;
            var now = clock.GetUtcNow();
            s.TrackingStartedAt ??= now;
            available = s.TrackingAvailable;
            var sequence = Math.Max(0, (long)((now - s.TrackingStartedAt.Value).TotalSeconds / 15)) + s.TrackingStepOffset;
            var index = (int)Math.Min(shipment.Route.Length - 1, sequence);
            var eta = now.AddMinutes((shipment.Route.Length - 1 - index) * 5 + s.ArrivalDelayMinutes);
            location = new(shipment.ShipmentId, shipment.AccountId, sequence, index, shipment.Route[index], now, eta, eta.AddMinutes(15));
        }
        await Task.Delay(200, cancellationToken);
        if (!available) throw new SourceUnavailableException("The simulated tracking feed is unavailable.");
        return location;
    }
}

using System.Collections.Immutable;

namespace DealerOrderDesk.Core;

public sealed record GeoPoint(double Latitude, double Longitude);
public sealed record ShipmentLine(string Sku, string Description, int Quantity);
public sealed record Shipment(string ShipmentId, string OrderId, string AccountId, string VehicleLabel,
    string OriginLabel, string DestinationLabel, ImmutableArray<GeoPoint> Route,
    ImmutableArray<ShipmentLine> Lines, ImmutableArray<ShipmentLine> UnassignedLines);
public sealed record VehicleLocation(string ShipmentId, string AccountId, long Sequence, int RouteIndex,
    GeoPoint Position, DateTimeOffset ReportedAt, DateTimeOffset ArrivalWindowStart, DateTimeOffset ArrivalWindowEnd);
public sealed record TrackingSnapshot(VehicleLocation Location, DateTimeOffset LastVerifiedAt);
public sealed record TrackingResult(string Outcome, Shipment? Shipment, VehicleLocation? Location,
    DateTimeOffset? LastVerifiedAt, DateTimeOffset? LastAttemptedAt, string? SupportReference, string Message,
    string RunId, long Revision, DateTimeOffset? LocationFreshUntil = null, string? ObservationId = null);
public interface ITrackingSource
{
    Task<VehicleLocation> GetLocationAsync(Shipment shipment, CancellationToken cancellationToken);
}

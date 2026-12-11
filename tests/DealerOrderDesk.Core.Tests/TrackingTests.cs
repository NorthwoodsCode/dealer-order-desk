using DealerOrderDesk.Core;
using DealerOrderDesk.Simulation;
using Xunit;

namespace DealerOrderDesk.Core.Tests;

public class TrackingTests
{
    [Fact]
    public async Task T1_ShipmentContainsOnlyShippedItemsAndPlaybackComesFromCSharp()
    {
        var h = new Harness();
        var source = new SimulatedTrackingSource(h.Store, h.Clock);
        var tracking = new TrackingService(source, h.Store, h.Clock);
        var before = h.Store.State.Seed.Orders["DEMO-1042"];
        var first = await tracking.GetTrackingAsync("DEMO-1042");
        Assert.Equal("fresh", first.Outcome);
        Assert.Equal(new[] {12, 10, 4}, first.Shipment!.Lines.Select(l => l.Quantity));
        Assert.Equal(8, Assert.Single(first.Shipment.UnassignedLines).Quantity);
        Assert.Equal(0, first.Location!.RouteIndex);
        Assert.Equal(first.Location.ReportedAt.AddMinutes(1), first.LocationFreshUntil);
        h.Clock.Now += TimeSpan.FromSeconds(30);
        var moved = await tracking.GetTrackingAsync("DEMO-1042");
        Assert.Equal(2, moved.Location!.RouteIndex);
        Assert.Equal(first.Shipment.Route[2], moved.Location.Position);
        tracking.SetScenario("DEMO-1042", "advance");
        Assert.Equal(3, (await tracking.GetTrackingAsync("DEMO-1042")).Location!.RouteIndex);
        h.Clock.Now += TimeSpan.FromHours(1);
        Assert.Equal(first.Shipment.Route.Length - 1, (await tracking.GetTrackingAsync("DEMO-1042")).Location!.RouteIndex);
        Assert.Equal(before, h.Store.State.Seed.Orders["DEMO-1042"]);
        Assert.DoesNotContain(h.Store.State.Snapshots, x => x.Key.Order == "DEMO-1042");
    }
    [Fact]
    public async Task T2_OutagePreservesLocationTimestampAndEstimateAndSupportResolvesActualAttempt()
    {
        var h = new Harness();
        var fresh = await h.Tracking.GetTrackingAsync("DEMO-1042");
        h.Clock.Now += TimeSpan.FromMinutes(2);
        h.Tracking.SetScenario("DEMO-1042", "outage");
        var cached = await h.Tracking.GetTrackingAsync("DEMO-1042");
        Assert.Equal("cached", cached.Outcome);
        Assert.Equal(fresh.Location, cached.Location);
        Assert.Equal(fresh.LastVerifiedAt, cached.LastVerifiedAt);
        Assert.Equal(fresh.LocationFreshUntil, cached.LocationFreshUntil);
        Assert.Equal(h.Clock.Now, cached.LastAttemptedAt);
        Assert.True(h.Desk.GetDemoStatus().SourceAvailable);
        Assert.Equal("forbidden", h.Desk.GetSupportRequest(cached.SupportReference!).Outcome);
        h.Desk.SelectPersona("support-agent");
        var record = h.Desk.GetSupportRequest(cached.SupportReference!).Diagnostic!;
        Assert.Equal("tracking", record.Kind);
        Assert.Equal("SHIP-1042-A", record.ShipmentId);
        Assert.Equal("tracking_unavailable", record.Outcome);
        Assert.Equal(cached.LastAttemptedAt, record.AttemptedAt);
        Assert.True(record.SnapshotUsed);
        h.Tracking.SetScenario("DEMO-1042", "normal");
        h.Source.Read = (_, _) => Task.FromResult(h.Point(1));
        var recovered = await h.Tracking.GetTrackingAsync("DEMO-1042");
        Assert.Equal("fresh", recovered.Outcome);
        Assert.Equal(1, recovered.Location!.RouteIndex);
        Assert.True(recovered.LastVerifiedAt > fresh.LastVerifiedAt);
        Assert.Equal(record, h.Desk.GetSupportRequest(record.Reference).Diagnostic);
        h.Desk.SetScenario("outage");
        Assert.Equal("fresh", (await h.Tracking.GetTrackingAsync("DEMO-1042")).Outcome);
    }
    [Fact]
    public async Task T3_UncachedTrackingDoesNotInventAPositionOrEstimate()
    {
        var h = new Harness();
        h.Tracking.SetScenario("DEMO-1042", "uncached");
        var result = await h.Tracking.GetTrackingAsync("DEMO-1042");
        Assert.Equal("unavailable", result.Outcome);
        Assert.NotNull(result.Shipment);
        Assert.Null(result.Location);
        Assert.Null(result.LastVerifiedAt);
        Assert.Null(result.LocationFreshUntil);
        Assert.False(h.Store.State.Diagnostics[result.SupportReference!].SnapshotUsed);
        Assert.Equal("not_tracked", (await h.Tracking.GetTrackingAsync("DEMO-1043")).Outcome);
    }
    [Fact]
    public async Task T4_AccountChecksProtectReadsAndTrackingControls()
    {
        var h = new Harness();
        h.Desk.SelectPersona("dealer-b");
        var result = await h.Tracking.GetTrackingAsync("DEMO-1042");
        Assert.Equal("not_found", result.Outcome);
        Assert.Null(result.Shipment);
        Assert.Null(result.Location);
        Assert.Equal(0, h.Source.Calls);
        Assert.Throws<ArgumentException>(() => h.Tracking.SetScenario("DEMO-1042", "outage"));
        h.Desk.SelectPersona("dealer-a");
        Assert.Throws<ArgumentException>(() => h.Tracking.SetScenario("DEMO-1042", "invented"));
    }
    [Theory]
    [InlineData("account")]
    [InlineData("shipment")]
    [InlineData("coordinate")]
    [InlineData("future")]
    [InlineData("route")]
    [InlineData("estimate")]
    public async Task T5_InvalidLocationCannotReplaceVerifiedInformation(string problem)
    {
        var h = new Harness();
        var fresh = await h.Tracking.GetTrackingAsync("DEMO-1042");
        var invalid = problem switch {
            "account" => h.Point(0) with { AccountId = "DEALER-B" },
            "shipment" => h.Point(0) with { ShipmentId = "UNKNOWN" },
            "coordinate" => h.Point(0) with { Position = new(double.NaN, 999) },
            "future" => h.Point(0) with { ReportedAt = h.Clock.Now.AddDays(1) },
            "route" => h.Point(0) with { RouteIndex = 99 },
            _ => h.Point(0) with { ArrivalWindowEnd = h.Clock.Now.AddHours(-1) }
        };
        h.Source.Read = (_, _) => Task.FromResult(invalid);
        var result = await h.Tracking.GetTrackingAsync("DEMO-1042");
        Assert.Equal("invalid_source_data", result.Outcome);
        Assert.Null(result.Location);
        Assert.Equal(fresh.Location, h.Store.State.TrackingSnapshots[("DEALER-A", "SHIP-1042-A")].Location);
        Assert.False(h.Store.State.Diagnostics[result.SupportReference!].SnapshotUsed);
    }
    [Fact]
    public async Task T6_OlderPacketCannotMoveVehicleBackwards()
    {
        var h = new Harness();
        h.Source.Read = (_, _) => Task.FromResult(h.Point(2));
        var fresh = await h.Tracking.GetTrackingAsync("DEMO-1042");
        h.Clock.Now += TimeSpan.FromSeconds(10);
        h.Source.Read = (_, _) => Task.FromResult(h.Point(1));
        var old = await h.Tracking.GetTrackingAsync("DEMO-1042");
        Assert.Equal("cached", old.Outcome);
        Assert.Equal(fresh.Location, old.Location);
        Assert.Equal(fresh.LastVerifiedAt, old.LastVerifiedAt);
        Assert.Equal("out_of_order_location", h.Store.State.Diagnostics[old.SupportReference!].Outcome);
    }
    [Theory]
    [InlineData(60, "fresh")]
    [InlineData(61, "unavailable")]
    public async Task T7_StalePacketIsNotPresentedAsCurrent(int seconds, string expected)
    {
        var h = new Harness();
        var packet = h.Point(0);
        h.Clock.Now += TimeSpan.FromSeconds(seconds);
        h.Source.Read = (_, _) => Task.FromResult(packet);
        var result = await h.Tracking.GetTrackingAsync("DEMO-1042");
        Assert.Equal(expected, result.Outcome);
        if (expected == "unavailable") Assert.Null(result.Location);
    }
    [Theory]
    [InlineData("reset")]
    [InlineData("persona")]
    [InlineData("tracking")]
    [InlineData("order")]
    public async Task T8_StateChangesInvalidatePendingTrackingReads(string change)
    {
        var h = new Harness();
        var pending = new TaskCompletionSource<VehicleLocation>();
        var packet = h.Point(0);
        h.Source.Read = (_, _) => pending.Task;
        var read = h.Tracking.GetTrackingAsync("DEMO-1042");
        if (change == "reset") h.Desk.ResetDemo();
        if (change == "persona") h.Desk.SelectPersona("dealer-b");
        if (change == "tracking") h.Tracking.SetScenario("DEMO-1042", "outage");
        if (change == "order") h.Desk.SetScenario("outage");
        pending.SetResult(packet);
        Assert.Equal("demo_state_changed", (await read).Outcome);
        Assert.Empty(h.Store.State.TrackingSnapshots);
        Assert.Empty(h.Store.State.Diagnostics);
    }
    [Fact]
    public async Task T9_ConcurrentOlderReadCannotOverwriteNewerLocation()
    {
        var h = new Harness();
        var first = new TaskCompletionSource<VehicleLocation>();
        var second = new TaskCompletionSource<VehicleLocation>();
        h.Source.Read = (_, _) => h.Source.Calls == 1 ? first.Task : second.Task;
        var older = h.Tracking.GetTrackingAsync("DEMO-1042");
        var newer = h.Tracking.GetTrackingAsync("DEMO-1042");
        second.SetResult(h.Point(2));
        var accepted = await newer;
        first.SetResult(h.Point(0));
        Assert.Equal("demo_state_changed", (await older).Outcome);
        Assert.Equal(accepted.Location, h.Store.State.TrackingSnapshots[("DEALER-A", "SHIP-1042-A")].Location);
    }
    [Fact]
    public async Task T10_ResetAndIndependentSessionsDoNotRetainTrackingReferences()
    {
        var h = new Harness();
        await h.Tracking.GetTrackingAsync("DEMO-1042");
        h.Tracking.SetScenario("DEMO-1042", "outage");
        var failed = await h.Tracking.GetTrackingAsync("DEMO-1042");
        var independent = new Harness();
        Assert.Empty(independent.Store.State.TrackingSnapshots);
        independent.Desk.SelectPersona("support-agent");
        Assert.Equal("not_found", independent.Desk.GetSupportRequest(failed.SupportReference!).Outcome);
        h.Desk.ResetDemo();
        Assert.True(h.Desk.GetDemoStatus().TrackingAvailable);
        Assert.Empty(h.Store.State.TrackingSnapshots);
        Assert.Null(h.Store.State.TrackingStartedAt);
        h.Desk.SelectPersona("support-agent");
        Assert.Equal("not_found", h.Desk.GetSupportRequest(failed.SupportReference!).Outcome);
    }
    [Fact]
    public async Task T11_TimeoutCancelsSourceAndCallerCancellationCreatesNoDiagnostic()
    {
        var h = new Harness();
        var pending = new TaskCompletionSource<VehicleLocation>();
        CancellationToken observed = default;
        h.Source.Read = (_, token) => {observed = token; return pending.Task;};
        var timed = new TrackingService(h.Source, h.Store, TimeProvider.System, TimeSpan.FromMilliseconds(20));
        var result = await timed.GetTrackingAsync("DEMO-1042");
        Assert.Equal("unavailable", result.Outcome);
        Assert.True(observed.IsCancellationRequested);
        Assert.Equal("tracking_timeout", h.Store.State.Diagnostics[result.SupportReference!].Outcome);
        h.Desk.ResetDemo();
        using var cancel = new CancellationTokenSource();
        cancel.Cancel();
        h.Source.Read = (_, token) => Task.FromCanceled<VehicleLocation>(token);
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => h.Tracking.GetTrackingAsync("DEMO-1042", cancel.Token));
        Assert.Empty(h.Store.State.Diagnostics);
    }
    private sealed class ManualClock : TimeProvider
    {
        public DateTimeOffset Now = new(2026, 12, 10, 18, 0, 0, TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => Now;
    }
    private sealed class ControlledSource : ITrackingSource
    {
        public int Calls;
        public required Func<Shipment, CancellationToken, Task<VehicleLocation>> Read;
        public Task<VehicleLocation> GetLocationAsync(Shipment shipment, CancellationToken token) {Calls++;return Read(shipment,token);}
    }
    private sealed class Harness
    {
        public readonly ManualClock Clock = new();
        public readonly InMemorySessionStore Store;
        public readonly OrderDeskService Desk;
        public readonly TrackingService Tracking;
        public readonly ControlledSource Source;
        public Harness()
        {
            var seeds = new DemoSeedFactory();
            Store = new(seeds, Clock);
            Desk = new(new SimulatedOrderSource(Store), Store, seeds, Clock);
            Desk.ResetDemo();
            Source = new() {Read = (_, _) => Store.State.TrackingAvailable ? Task.FromResult(Point(0)) : throw new SourceUnavailableException()};
            Tracking = new(Source, Store, Clock);
        }
        public VehicleLocation Point(int step) => new("SHIP-1042-A", "DEALER-A", step, step,
            Store.State.Seed.Shipments["DEMO-1042"].Route[step], Clock.Now, Clock.Now.AddMinutes(30), Clock.Now.AddMinutes(45));
    }
}

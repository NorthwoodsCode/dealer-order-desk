using System.Collections.Immutable;
using DealerOrderDesk.Core;
using DealerOrderDesk.Simulation;
using Xunit;

namespace DealerOrderDesk.Core.Tests;

public class WorkflowTests
{
    [Fact]
    public async Task C1_ValidReadDerivesQuantitiesAndSavesOwnedSnapshot()
    {
        var h = new Harness();
        var result = await h.Desk.GetOrderAsync("DEMO-1042");
        Assert.Equal("fresh", result.Outcome);
        Assert.Equal(new[] { 20, 10, 4 }, result.Order!.Lines.Select(l => l.Ordered));
        Assert.Equal(new[] { 12, 10, 4 }, result.Order.Lines.Select(l => l.Shipped));
        Assert.Equal(new[] { 8, 0, 0 }, result.Order.Lines.Select(l => l.Remaining));
        Assert.Equal("SAMPLE-318", result.Directory!.PurchaseOrder);
        Assert.Equal(h.Clock.Now, result.LastVerifiedAt);
        Assert.True(result.Order.SourceUpdatedAt < result.LastVerifiedAt);
        Assert.Equal(result.Order, h.Store.State.Snapshots[("DEALER-A", "DEMO-1042")].Order);
        Assert.Equal(1, h.Source.Calls);
    }

    [Fact]
    public async Task C2_C4_OutagePreservesSnapshotAndRecoveryKeepsDiagnosticHistory()
    {
        var h = new Harness();
        var fresh = await h.Desk.GetOrderAsync("DEMO-1042");
        h.Clock.Now += TimeSpan.FromMinutes(3);
        h.Desk.SetScenario("outage");
        var cached = await h.Desk.GetOrderAsync("DEMO-1042");
        Assert.Equal("cached", cached.Outcome);
        Assert.Equal(fresh.Order, cached.Order);
        Assert.Equal(fresh.LastVerifiedAt, cached.LastVerifiedAt);
        Assert.Equal(h.Clock.Now, cached.LastAttemptedAt);
        h.Desk.SelectPersona("support-agent");
        var diagnostic = h.Desk.GetSupportRequest(cached.SupportReference!).Diagnostic!;
        Assert.Equal(cached.LastAttemptedAt, diagnostic.AttemptedAt);
        Assert.Equal(cached.SupportReference, diagnostic.Reference);
        Assert.Equal(fresh.LastVerifiedAt, diagnostic.PriorVerifiedAt);
        Assert.True(diagnostic.SnapshotUsed);
        Assert.True(diagnostic.DurationMs >= 0);
        Assert.Equal(cached.Revision, diagnostic.Revision);
        h.Desk.SetScenario("normal");
        h.Clock.Now += TimeSpan.FromMinutes(1);
        var recovered = await h.Desk.GetOrderAsync("DEMO-1042");
        Assert.Equal("fresh", recovered.Outcome);
        Assert.Null(recovered.SupportReference);
        Assert.True(recovered.LastVerifiedAt > fresh.LastVerifiedAt);
        Assert.Equal(fresh.Order, recovered.Order);
        Assert.Equal(diagnostic, h.Desk.GetSupportRequest(diagnostic.Reference).Diagnostic);
    }

    [Fact]
    public async Task C3_UncachedFailureHasOnlyDirectoryAndRealDiagnostic()
    {
        var h = new Harness();
        h.Desk.SetScenario("uncached");
        var result = await h.Desk.GetOrderAsync("DEMO-1044");
        Assert.Equal("unavailable", result.Outcome);
        Assert.Null(result.Order);
        Assert.Null(result.LastVerifiedAt);
        Assert.Equal("SAMPLE-320", result.Directory!.PurchaseOrder);
        h.Desk.SelectPersona("support-agent");
        var diagnostic = h.Desk.GetSupportRequest(result.SupportReference!).Diagnostic!;
        Assert.False(diagnostic.SnapshotUsed);
        Assert.Null(diagnostic.PriorVerifiedAt);
        Assert.Equal("DEMO-1044", diagnostic.OrderId);
    }

    [Fact]
    public async Task C5_ScopeChecksPrecedeSourceAndSnapshotReads()
    {
        var h = new Harness();
        foreach (var id in new[] { "DEMO-2042", "DOES-NOT-EXIST" })
        {
            var result = await h.Desk.GetOrderAsync(id);
            Assert.Equal("not_found", result.Outcome);
            Assert.Null(result.Order);
            Assert.Null(result.Directory);
            Assert.Null(result.LastAttemptedAt);
        }
        Assert.Equal(0, h.Source.Calls);
        h.Desk.SetScenario("outage");
        var failure = await h.Desk.GetOrderAsync("DEMO-1044");
        Assert.Equal("forbidden", h.Desk.GetSupportRequest(failure.SupportReference!).Outcome);
        h.Desk.SelectPersona("dealer-b");
        Assert.Throws<ArgumentException>(() => h.Desk.SetScenario("uncached"));
        Assert.Equal("not_found", (await h.Desk.GetOrderAsync("DEMO-1043")).Outcome);
        Assert.Throws<ArgumentException>(() => h.Desk.SelectPersona("admin"));
        h.Desk.SelectPersona("support-agent");
        Assert.Equal(6, h.Desk.ListOrders().Length);
        Assert.Equal("cached", (await h.Desk.GetOrderAsync("DEMO-2042")).Outcome);
    }

    [Fact]
    public async Task C6_ListUsesSavedStatusesAndDoesNotContactSource()
    {
        var h = new Harness();
        Assert.Equal(4, h.Desk.ListOrders().Length);
        Assert.Equal(2, h.Desk.ListOrders(status: "Not checked").Length);
        Assert.Single(h.Desk.ListOrders("sample-318"));
        Assert.Empty(h.Desk.ListOrders("missing"));
        Assert.Empty(h.Desk.ListOrders(status: "Partially shipped"));
        Assert.Equal(0, h.Source.Calls);
        Assert.False(h.Store.State.Snapshots.ContainsKey(("DEALER-A", "DEMO-1042")));
        await h.Desk.GetOrderAsync("DEMO-1042");
        Assert.Single(h.Desk.ListOrders(status: "Partially shipped"));
        Assert.Equal(1, h.Source.Calls);
    }

    [Theory]
    [InlineData("account")]
    [InlineData("order")]
    [InlineData("quantity")]
    [InlineData("negative")]
    [InlineData("duplicate")]
    [InlineData("history")]
    [InlineData("status")]
    [InlineData("empty")]
    public async Task C7_InvalidSourceDoesNotCorruptSnapshotOrBecomeFallback(string problem)
    {
        var h = new Harness();
        var fresh = await h.Desk.GetOrderAsync("DEMO-1042");
        var original = fresh.Order!;
        var invalid = problem switch
        {
            "account" => original with { AccountId = "DEALER-B" },
            "order" => original with { OrderId = "DEMO-2042" },
            "quantity" => original with { Lines = [new("SKU", "item", 2, 3)] },
            "negative" => original with { Lines = [new("SKU", "item", 2, -1)] },
            "duplicate" => original with { Lines = [original.Lines[0], original.Lines[0]] },
            "history" => original with { History = [new("Shipped", h.Clock.Now.AddDays(2), "Future event")] },
            "status" => original with { Status = "Invented" },
            _ => original with { Lines = [] }
        };
        h.Source.Read = (_, _, _) => Task.FromResult(invalid);
        var result = await h.Desk.GetOrderAsync("DEMO-1042");
        Assert.Equal("invalid_source_data", result.Outcome);
        Assert.Null(result.Order);
        Assert.Equal(original, h.Store.State.Snapshots[("DEALER-A", "DEMO-1042")].Order);
        Assert.False(h.Store.State.Diagnostics[result.SupportReference!].SnapshotUsed);
    }

    [Fact]
    public async Task C7_UnexpectedErrorIsSanitizedAndCallerCancellationDoesNotCreateOutage()
    {
        var h = new Harness();
        await h.Desk.GetOrderAsync("DEMO-1042");
        h.Source.Read = (_, _, _) => throw new InvalidOperationException("private internal details");
        var result = await h.Desk.GetOrderAsync("DEMO-1042");
        Assert.Equal("unexpected_error", result.Outcome);
        Assert.Null(result.Order);
        Assert.DoesNotContain("private", result.Message);
        Assert.DoesNotContain("private", h.Store.State.Diagnostics[result.SupportReference!].Summary);
        h.Desk.ResetDemo();
        h.Source.Read = (_, _, token) => Task.FromCanceled<OrderDetails>(token);
        using var cts = new CancellationTokenSource();
        cts.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => h.Desk.GetOrderAsync("DEMO-1042", cts.Token));
        Assert.Empty(h.Store.State.Diagnostics);
        Assert.False(h.Store.State.Snapshots.ContainsKey(("DEALER-A", "DEMO-1042")));
    }

    [Fact]
    public async Task C7_BoundedTimeoutIsDeclaredUnavailabilityAndCancelsSource()
    {
        var h = new Harness();
        var pending = new TaskCompletionSource<OrderDetails>();
        CancellationToken observed = default;
        h.Source.Read = (_, _, token) => { observed = token; return pending.Task; };
        var desk = new OrderDeskService(h.Source, h.Store, new DemoSeedFactory(), TimeProvider.System, TimeSpan.FromMilliseconds(20));
        var result = await desk.GetOrderAsync("DEMO-1043");
        Assert.Equal("cached", result.Outcome);
        Assert.True(observed.IsCancellationRequested);
        Assert.Equal("source_timeout", h.Store.State.Diagnostics[result.SupportReference!].Outcome);
    }

    [Theory]
    [InlineData("reset")]
    [InlineData("persona")]
    [InlineData("scenario")]
    public async Task C8_ChangedStateDiscardsPendingSuccessAndFailure(string change)
    {
        foreach (var fails in new[] { false, true })
        {
            var h = new Harness();
            var pending = new TaskCompletionSource<OrderDetails>();
            var oldDetails = h.Store.State.Seed.Orders["DEMO-1042"];
            h.Source.Read = (_, _, _) => pending.Task;
            var task = h.Desk.GetOrderAsync("DEMO-1042");
            if (change == "reset") h.Desk.ResetDemo();
            if (change == "persona") h.Desk.SelectPersona("dealer-b");
            if (change == "scenario") h.Desk.SetScenario("outage");
            if (fails) pending.SetException(new SourceUnavailableException()); else pending.SetResult(oldDetails);
            Assert.Equal("demo_state_changed", (await task).Outcome);
            Assert.Empty(h.Store.State.Diagnostics);
            Assert.False(h.Store.State.Snapshots.ContainsKey(("DEALER-A", "DEMO-1042")));
        }
    }

    [Fact]
    public async Task C8_OlderSameOrderReadCannotRegressSnapshot()
    {
        var h = new Harness();
        var first = new TaskCompletionSource<OrderDetails>();
        var second = new TaskCompletionSource<OrderDetails>();
        h.Source.Read = (_, _, _) => h.Source.Calls == 1 ? first.Task : second.Task;
        var older = h.Desk.GetOrderAsync("DEMO-1042");
        var newer = h.Desk.GetOrderAsync("DEMO-1042");
        var data = h.Store.State.Seed.Orders["DEMO-1042"];
        second.SetResult(data);
        var success = await newer;
        h.Clock.Now += TimeSpan.FromMinutes(1);
        first.SetResult(data);
        Assert.Equal("demo_state_changed", (await older).Outcome);
        Assert.Equal(success.LastVerifiedAt, h.Store.State.Snapshots[("DEALER-A", "DEMO-1042")].LastVerifiedAt);
    }

    [Fact]
    public async Task C8_ResetReproducesSeedsAndClearsSessionReferences()
    {
        var h = new Harness();
        var before = h.Desk.ListOrders();
        var oldRun = h.Desk.GetDemoStatus().RunId;
        h.Desk.SetScenario("outage");
        var failed = await h.Desk.GetOrderAsync("DEMO-1042");
        h.Desk.SelectPersona("support-agent");
        var reset = h.Desk.ResetDemo();
        Assert.NotEqual(oldRun, reset.RunId);
        Assert.Equal("dealer-a", reset.Persona.Id);
        Assert.True(reset.SourceAvailable);
        Assert.Equal(before.ToArray(), h.Desk.ListOrders().ToArray());
        Assert.Equal(4, h.Store.State.Snapshots.Count);
        Assert.All(h.Store.State.Snapshots.Values, s => Assert.Equal(h.Clock.Now.AddMinutes(-5), s.LastVerifiedAt));
        h.Desk.SelectPersona("support-agent");
        Assert.Equal("not_found", h.Desk.GetSupportRequest(failed.SupportReference!).Outcome);
    }

    private sealed class ManualClock : TimeProvider
    {
        public DateTimeOffset Now = new(2026, 12, 10, 18, 0, 0, TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => Now;
    }
    private sealed class ControlledSource : IOrderSource
    {
        public int Calls;
        public required Func<string, string, CancellationToken, Task<OrderDetails>> Read;
        public Task<OrderDetails> GetOrderAsync(string account, string order, CancellationToken token) { Calls++; return Read(account, order, token); }
    }
    private sealed class Harness
    {
        public readonly ManualClock Clock = new();
        public readonly InMemorySessionStore Store;
        public readonly ControlledSource Source;
        public readonly OrderDeskService Desk;
        public Harness()
        {
            var seeds = new DemoSeedFactory();
            Store = new(seeds, Clock);
            Source = new() { Read = (_, id, _) => Store.State.SourceAvailable ? Task.FromResult(Store.State.Seed.Orders[id]) : throw new SourceUnavailableException() };
            Desk = new(Source, Store, seeds, Clock);
            Desk.ResetDemo();
        }
    }
}

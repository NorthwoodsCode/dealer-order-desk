using System.Collections.Immutable;
using DealerOrderDesk.Core;

namespace DealerOrderDesk.Simulation;

public sealed class DemoSeedFactory : IDemoSeedFactory
{
    public SeedData Create(DateTimeOffset now)
    {
        var ids = new[] { "DEMO-1042", "DEMO-1043", "DEMO-1044", "DEMO-1045", "DEMO-2042", "DEMO-2043" };
        var pos = new[] { "SAMPLE-318", "SAMPLE-319", "SAMPLE-320", "SAMPLE-321", "SAMPLE-418", "SAMPLE-419" };
        var statuses = new[] { "Partially shipped", "Processing", "Processing", "Shipped", "Processing", "Shipped" };
        var directory = ids.Select((id, i) => new OrderDirectoryEntry(id, i < 4 ? "DEALER-A" : "DEALER-B",
            i < 4 ? DemoDealers.NorthwoodsName : "Lakeside Demo", pos[i], now.AddDays(-4).AddMinutes(i))).ToImmutableArray();
        var orders = directory.Select((d, i) => new OrderDetails(d.OrderId, d.AccountId, statuses[i], now.AddHours(-2),
            i == 0 ? [new("SAMPLE-SID-01", "Sample siding panel", 20, 12), new("SAMPLE-TRM-01", "Sample trim board", 10, 10), new("SAMPLE-FST-01", "Sample fastener pack", 4, 4)]
                : [new("SAMPLE-TRM-02", "Sample exterior trim", 16, statuses[i] == "Shipped" ? 16 : 0)],
            statuses[i] == "Processing" ? [new("Processing", now.AddHours(-2), "Order received and being prepared.")]
                : [new("Processing", d.PlacedAt.AddHours(1), "Order received and being prepared."),
                   new(statuses[i], now.AddHours(-2), i == 0 ? "First shipment sent. Eight siding panels remain." : "All listed items shipped.")]))
            .ToImmutableDictionary(o => o.OrderId);
        var partial = orders["DEMO-1042"];
        var shipment = new Shipment("SHIP-1042-A", partial.OrderId, partial.AccountId, "Demo vehicle 07",
            "Demo dispatch", DemoDealers.NorthwoodsName, [new(44.62, -89.83), new(44.66, -89.78),
                new(44.70, -89.76), new(44.72, -89.68), new(44.78, -89.65), new(44.82, -89.59)],
            partial.Lines.Where(l => l.Shipped > 0).Select(l => new ShipmentLine(l.Sku, l.Description, l.Shipped)).ToImmutableArray(),
            partial.Lines.Where(l => l.Remaining > 0).Select(l => new ShipmentLine(l.Sku, l.Description, l.Remaining)).ToImmutableArray());
        return new(directory, orders, ["DEMO-1043", "DEMO-1045", "DEMO-2042", "DEMO-2043"])
            { Shipments = ImmutableDictionary<string, Shipment>.Empty.Add(partial.OrderId, shipment) };
    }
}
public sealed class InMemorySessionStore(IDemoSeedFactory seeds, TimeProvider clock) : ISessionStore
{
    public object Gate { get; } = new();
    public SessionState State { get; set; } = new() { Seed = seeds.Create(clock.GetUtcNow()), SeedBaseAt = clock.GetUtcNow() };
}
public sealed class SimulatedOrderSource(ISessionStore store) : IOrderSource
{
    public async Task<OrderDetails> GetOrderAsync(string accountId, string orderId, CancellationToken cancellationToken)
    {
        bool available; OrderDetails details;
        lock (store.Gate) { available = store.State.SourceAvailable; details = store.State.Seed.Orders[orderId]; }
        await Task.Delay(200, cancellationToken);
        if (!available) throw new SourceUnavailableException();
        return details;
    }
}
public sealed record DemoSession(OrderDeskService Desk, TrackingService Tracking, InsightsService Insights, ProductExplorerService Products, CommerceService Commerce, ApprovalService Approvals, ReceivingService Receiving, InboxService Inbox,
    SalesBriefService Briefs, SalesWorkflow Sales, SalesScenario Scenario)
{
    public void Deconstruct(out OrderDeskService desk, out TrackingService tracking, out InsightsService insights)
        => (desk,tracking,insights)=(Desk,Tracking,Insights);
}
public static class DemoComposition
{
    public static OrderDeskService Create() => CreateSession().Desk;
    public static DemoSession CreateSession()
    {
        var clock = TimeProvider.System;
        var seeds = new DemoSeedFactory();
        return Compose(new InMemorySessionStore(seeds, clock), seeds, clock);
    }
    internal static DemoSession Compose(ISessionStore store, IDemoSeedFactory seeds, TimeProvider clock)
    {
        var service = new OrderDeskService(new SimulatedOrderSource(store), store, seeds, clock);
        service.ResetDemo();
        return new(service, new TrackingService(new SimulatedTrackingSource(store, clock), store, clock), new InsightsService(store, clock), new ProductExplorerService(service, store, clock), new CommerceService(store,clock), new ApprovalService(store,clock), new ReceivingService(store,clock), new InboxService(store,clock),
            new SalesBriefService(store, clock), new SalesWorkflow(store, clock), new SalesScenario(store, seeds, clock));
    }
}

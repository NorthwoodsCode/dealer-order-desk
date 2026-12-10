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
            i < 4 ? "Northwoods Demo" : "Lakeside Demo", pos[i], now.AddDays(-4).AddMinutes(i))).ToImmutableArray();
        var orders = directory.Select((d, i) => new OrderDetails(d.OrderId, d.AccountId, statuses[i], now.AddHours(-2),
            i == 0 ? [new("SAMPLE-SID-01", "Sample siding panel", 20, 12), new("SAMPLE-TRM-01", "Sample trim board", 10, 10), new("SAMPLE-FST-01", "Sample fastener pack", 4, 4)]
                : [new("SAMPLE-TRM-02", "Sample exterior trim", 16, statuses[i] == "Shipped" ? 16 : 0)],
            statuses[i] == "Processing" ? [new("Processing", now.AddHours(-2), "Order received and being prepared.")]
                : [new("Processing", d.PlacedAt.AddHours(1), "Order received and being prepared."),
                   new(statuses[i], now.AddHours(-2), i == 0 ? "First shipment sent. Eight siding panels remain." : "All listed items shipped.")]))
            .ToImmutableDictionary(o => o.OrderId);
        return new(directory, orders, ["DEMO-1043", "DEMO-1045", "DEMO-2042", "DEMO-2043"]);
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
public static class DemoComposition
{
    public static OrderDeskService Create()
    {
        var clock = TimeProvider.System;
        var seeds = new DemoSeedFactory();
        var store = new InMemorySessionStore(seeds, clock);
        var service = new OrderDeskService(new SimulatedOrderSource(store), store, seeds, clock);
        service.ResetDemo();
        return service;
    }
}

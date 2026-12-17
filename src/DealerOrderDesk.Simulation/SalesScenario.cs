using DealerOrderDesk.Core;

namespace DealerOrderDesk.Simulation;

public sealed class SalesScenario(ISessionStore store, IDemoSeedFactory seeds, TimeProvider clock)
{
    // Build privately. Only the fully checked scenario can replace the visible session.
    public async Task<DemoStatus?> StartAsync(string runId, long revision)
    {
        lock (store.Gate)
            if (!WorkflowRules.Current(store.State, runId, revision)) return null;

        var staging = new InMemorySessionStore(seeds, clock);
        var demo = DemoComposition.Compose(staging, seeds, clock);
        var staged = staging.State;
        staged.Revision = revision + 1;
        const string order = "DEMO-1042";
        var detail = await demo.Desk.GetOrderAsync(order, trigger: "scenario");
        if (detail.Outcome != "fresh") return null;
        var quote = demo.Commerce.Save(staged.RunId, staged.Revision, "west-ridge", "West Ridge",
            ProductExplorerService.BaseConfiguration, new(20, 10, 4), "pickup").Quote;
        if (quote is null) return null;
        var tracking = await demo.Tracking.GetTrackingAsync(order, trigger: "scenario");
        if (tracking.Outcome != "fresh") return null;
        var quantities = new ReceivedQuantity[] { new("SAMPLE-SID-01", 10), new("SAMPLE-TRM-01", 10), new("SAMPLE-FST-01", 4) };
        if (!demo.Receiving.Act(staged.RunId, staged.Revision, "count", order, 0, "report", quantities).Success) return null;
        demo.Desk.SelectPersona("support-agent");
        if (!demo.Receiving.Act(staged.RunId, staged.Revision, "review", order, 1, "review", [],
            "Checking the shipment against the reported count.").Success) return null;

        // Appointments use a fixed Central morning. Verification uses the real injected clock.
        var morning = new DateTimeOffset(2026, 12, 17, 9, 0, 0, TimeSpan.FromHours(-6));
        var rep = demo.Desk.SelectPersona("sales-rep");
        staged.Sales = new(rep.Persona.Id, order, morning, morning.AddHours(5),
            new("CASE-1042", "Maya Chen", morning.AddHours(3)),
            new("OPP-17", quote.AccountId, quote.Id, rep.Persona.Id, morning.AddDays(5)),
            new(morning.AddDays(-7), 0, 0, 0));
        if (!demo.Sales.Act(staged.RunId, staged.Revision, quote.AccountId, "initial-check", 0, "check").Success
            || demo.Briefs.Get(quote.AccountId) is null) return null;
        lock (store.Gate)
        {
            if (!WorkflowRules.Current(store.State, runId, revision)) return null;
            store.State = staged;
            return demo.Desk.GetDemoStatus();
        }
    }
}

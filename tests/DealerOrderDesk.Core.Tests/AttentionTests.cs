using DealerOrderDesk.Core;
using DealerOrderDesk.Simulation;
using Xunit;

namespace DealerOrderDesk.Core.Tests;

public class AttentionTests
{
    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now = new(2026,12,12,15,0,0,TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => Now;
    }
    private sealed class OrderSource(ISessionStore store) : IOrderSource
    {
        public bool Fail;
        public Task<OrderDetails> GetOrderAsync(string accountId,string orderId,CancellationToken token) =>
            Fail ? Task.FromException<OrderDetails>(new SourceUnavailableException()) : Task.FromResult(store.State.Seed.Orders[orderId]);
    }
    private sealed class LocationSource(Clock clock) : ITrackingSource
    {
        public bool Fail;
        public int Delay;
        public Task<VehicleLocation> GetLocationAsync(Shipment s,CancellationToken token) => Fail
            ? Task.FromException<VehicleLocation>(new SourceUnavailableException())
            : Task.FromResult(new VehicleLocation(s.ShipmentId,s.AccountId,clock.Now.ToUnixTimeSeconds(),0,s.Route[0],clock.Now,clock.Now.AddMinutes(30+Delay),clock.Now.AddMinutes(45+Delay)));
    }
    private sealed class Harness
    {
        public Clock Clock = new();
        public InMemorySessionStore Store;
        public OrderSource Source;
        public LocationSource Location;
        public OrderDeskService Desk;
        public TrackingService Tracking;
        public CommerceService Commerce;
        public ApprovalService Approvals;
        public ReceivingService Receiving;
        public InboxService Inbox;
        public Harness()
        {
            var seeds=new DemoSeedFactory(); Store=new(seeds,Clock); Source=new(Store); Location=new(Clock);
            Desk=new(Source,Store,seeds,Clock); Desk.ResetDemo(); Tracking=new(Location,Store,Clock);
            Commerce=new(Store,Clock); Approvals=new(Store,Clock); Receiving=new(Store,Clock); Inbox=new(Store,Clock);
        }
        public async Task<DemoQuote> Quote()
        {
            await Desk.GetOrderAsync("DEMO-1042"); var d=Desk.GetDemoStatus();
            return Commerce.Save(d.RunId,d.Revision,Guid.NewGuid().ToString(),"Approval example",ProductExplorerService.BaseConfiguration,new(20,10,4),"pickup").Quote!;
        }
        public WorkflowResult Approval(DemoQuote q,int version,string action,string note="",string replacement="",string? id=null)
        {var d=Desk.GetDemoStatus();return Approvals.Act(d.RunId,d.Revision,id??Guid.NewGuid().ToString(),q.Id,version,action,note,replacement);}
        public CommerceResult Submit(DemoQuote q){var d=Desk.GetDemoStatus();return Commerce.Submit(d.RunId,d.Revision,q.Id);}
        public ReceivedQuantity[] Quantities(int siding=10)=>[new("SAMPLE-SID-01",siding),new("SAMPLE-TRM-01",10),new("SAMPLE-FST-01",4)];
        public WorkflowResult Receipt(int version,string action="report",int siding=10,string note="",string? id=null)
        {var d=Desk.GetDemoStatus();return Receiving.Act(d.RunId,d.Revision,id??Guid.NewGuid().ToString(),"DEMO-1042",version,action,action=="report"?Quantities(siding):[],note);}
    }
    [Fact]
    public async Task ApprovalGateEnforcesActorAndQuoteSnapshotAndAllowsOneOrder()
    {
        var h=new Harness();var q=await h.Quote();
        Assert.True(h.Approval(q,0,"request",id:"REQUEST").Success);
        Assert.True(h.Approval(q,0,"request",id:"REQUEST").Success);
        Assert.False(h.Approval(q,1,"approve").Success);
        Assert.False(h.Submit(q).Success);
        h.Desk.SelectPersona("support-agent");Assert.False(h.Approval(q,1,"approve").Success);
        h.Desk.SelectPersona("dealer-b");Assert.Empty(h.Inbox.Get().Items);Assert.False(h.Approval(q,1,"approve").Success);
        h.Desk.SelectPersona("dealer-approver");Assert.True(h.Approval(q,1,"approve",id:"DECIDE").Success);
        Assert.True(h.Approval(q,1,"approve",id:"DECIDE").Success);
        Assert.False(h.Approval(q,1,"changes","Changed mind",id:"DECIDE").Success);
        Assert.False(h.Submit(q).Success);
        h.Desk.SelectPersona("dealer-a");var ordered=h.Submit(q);Assert.True(ordered.Success);Assert.Equal(ordered.Quote!.OrderId,h.Submit(q).Quote!.OrderId);
        Assert.Equal(q.Pricing,ordered.Quote.Pricing);Assert.Equal(0,h.Inbox.Get().ActiveCount);
        Assert.False(h.Approval(q,2,"request").Success);
    }
    [Fact]
    public async Task ChangesAndWithdrawalCannotBypassApprovalAndReplacementNeedsNewDecision()
    {
        var h=new Harness();var original=await h.Quote();h.Approval(original,0,"request");
        h.Desk.SelectPersona("dealer-approver");Assert.False(h.Approval(original,1,"changes").Success);
        Assert.True(h.Approval(original,1,"changes","Review the color").Success);
        h.Desk.SelectPersona("dealer-a");Assert.False(h.Submit(original).Success);
        var replacement=await h.Quote();Assert.True(h.Approval(original,2,"replace",replacement:replacement.Id).Success);
        Assert.False(h.Submit(replacement).Success);Assert.False(h.Submit(original).Success);
        Assert.Single(h.Inbox.Get().Items.Where(i=>i.State=="active"));
        Assert.True(h.Approval(replacement,1,"withdraw").Success);Assert.False(h.Submit(replacement).Success);
        h.Desk.SelectPersona("dealer-approver");Assert.False(h.Approval(replacement,1,"approve").Success);
        Assert.False(h.Approval(replacement,2,"approve").Success);
    }
    [Fact]
    public async Task OldRunAndRevisionCannotMutateWorkflows()
    {
        var h=new Harness();var q=await h.Quote();var d=h.Desk.GetDemoStatus();h.Desk.SelectPersona("dealer-approver");
        Assert.False(h.Approvals.Act(d.RunId,d.Revision,"STALE",q.Id,0,"request").Success);
        h.Desk.ResetDemo();Assert.False(h.Approvals.Act(d.RunId,d.Revision,"OLD",q.Id,0,"request").Success);
        Assert.Empty(h.Inbox.Get().Items);
    }
    [Fact]
    public void ShortageUsesShipmentQuantitiesAndCorrectionsReopenWithHistory()
    {
        var h=new Harness();var source=h.Store.State.Seed.Orders["DEMO-1042"];
        Assert.True(h.Receipt(0,id:"RECEIPT").Success);Assert.True(h.Receipt(0,id:"RECEIPT").Success);
        Assert.False(h.Receipt(0,siding:9,id:"RECEIPT").Success);
        var r=h.Receiving.Get("DEMO-1042")!;Assert.Equal(2,r.Report!.Lines[0].Missing);Assert.Equal(8,r.Shipment.UnassignedLines[0].Quantity);
        Assert.Equal(source,h.Store.State.Seed.Orders["DEMO-1042"]);Assert.Single(h.Inbox.Get().Items.Where(i=>i.State=="active"));
        Assert.False(h.Receipt(1,"replacement",note:"Unauthorized").Success);
        h.Desk.SelectPersona("support-agent");Assert.False(h.Receipt(1,"review").Success);
        Assert.True(h.Receipt(1,"review",note:"Checking the shipment").Success);
        Assert.False(h.Receipt(1,"replacement",note:"Stale decision").Success);
        Assert.True(h.Receipt(2,"replacement",note:"Demo replacement agreed").Success);Assert.Equal(0,h.Inbox.Get().ActiveCount);
        h.Desk.SelectPersona("dealer-a");Assert.True(h.Receipt(3,siding:9,note:"Corrected count").Success);Assert.Equal(1,h.Inbox.Get().ActiveCount);
        Assert.True(h.Receipt(4,siding:12).Success);Assert.Equal(0,h.Inbox.Get().ActiveCount);
        Assert.Equal(5,h.Receiving.Get("DEMO-1042")!.Report!.History.Length);
    }
    [Fact]
    public async Task ReceivingRejectsUnassignedAccountsAndInvalidOrIncompleteQuantities()
    {
        var h=new Harness();var d=h.Desk.GetDemoStatus();
        Assert.False(h.Receiving.Act(d.RunId,d.Revision,"BAD","DEMO-1042",0,"report",[new("SAMPLE-SID-01",10)]).Success);
        Assert.False(h.Receipt(0,siding:13).Success);Assert.False(h.Receipt(0,siding:-1).Success);
        var q=await h.Quote();var order=h.Submit(q).Quote!.OrderId!;Assert.Null(h.Receiving.Get(order));
        h.Desk.SelectPersona("dealer-b");Assert.Null(h.Receiving.Get("DEMO-1042"));Assert.False(h.Receipt(0).Success);
        h.Desk.SelectPersona("dealer-approver");Assert.False(h.Receipt(0).Success);
    }
    [Fact]
    public async Task SourceEpisodesDeduplicateRecoverAndIgnoreSimulatorSettingsAndAnalyticsCap()
    {
        var h=new Harness();await h.Desk.GetOrderAsync("DEMO-1042");h.Source.Fail=true;
        h.Desk.SetScenario("outage");Assert.Equal(0,h.Inbox.Get().ActiveCount);
        for(var i=0;i<InsightState.Limit;i++)h.Store.State.Insights.Checks.Add(new("CAP","DEALER-A","DEMO-1042","order","manual","fresh",h.Clock.Now,h.Clock.Now,null,0,null,false));
        await h.Desk.GetOrderAsync("DEMO-1042");var first=h.Inbox.Get().Items.Single();await h.Desk.GetOrderAsync("DEMO-1042");
        var repeated=h.Inbox.Get().Items.Single();Assert.Equal(first.Id,repeated.Id);Assert.Contains("2 failed",repeated.Evidence);Assert.NotEqual(first.Reference,repeated.Reference);
        h.Desk.SetScenario("normal");Assert.Equal(1,h.Inbox.Get().ActiveCount);
        h.Source.Fail=false;await h.Desk.GetOrderAsync("DEMO-1042");Assert.Equal(0,h.Inbox.Get().ActiveCount);Assert.Equal("resolved",h.Inbox.Get().Items.Single().State);
        h.Source.Fail=true;await h.Desk.GetOrderAsync("DEMO-1042");Assert.Equal(2,h.Inbox.Get().Items.Length);Assert.Equal(1,h.Inbox.Get().ActiveCount);
    }
    [Fact]
    public async Task StaleLocationSharesFailureEpisodeAndDoesNotPerformOrRecordChecks()
    {
        var h=new Harness();await h.Tracking.GetTrackingAsync("DEMO-1042");var checks=h.Store.State.Insights.Checks.Count;
        h.Clock.Now+=TimeSpan.FromMinutes(2);var stale=h.Inbox.Get();Assert.Single(stale.Items);Assert.Equal("Location needs verification",stale.Items[0].Title);
        Assert.Equal(checks,h.Store.State.Insights.Checks.Count);h.Location.Fail=true;await h.Tracking.GetTrackingAsync("DEMO-1042");
        Assert.Single(h.Inbox.Get().Items);Assert.Equal(stale.Items[0].Id,h.Inbox.Get().Items[0].Id);
        h.Location.Fail=false;await h.Tracking.GetTrackingAsync("DEMO-1042");Assert.Equal(0,h.Inbox.Get().ActiveCount);
    }
    [Fact]
    public async Task ArrivalRequiresMaterialAcceptedChangeAndReviewIsVersionedAndPersonaScoped()
    {
        var h=new Harness();await h.Tracking.GetTrackingAsync("DEMO-1042");Assert.Empty(h.Inbox.Get().Items);
        h.Location.Delay=5;await h.Tracking.GetTrackingAsync("DEMO-1042");Assert.Empty(h.Inbox.Get().Items);
        h.Location.Delay=30;await h.Tracking.GetTrackingAsync("DEMO-1042");var change=h.Inbox.Get().Items.Single();
        var d=h.Desk.GetDemoStatus();h.Location.Delay=40;await h.Tracking.GetTrackingAsync("DEMO-1042");
        Assert.False(h.Inbox.ReviewArrival(d.RunId,d.Revision,"STALE","DEMO-1042",change.Version).Success);
        var latest=h.Inbox.Get().Items.Single();Assert.True(h.Inbox.ReviewArrival(d.RunId,d.Revision,"REVIEW","DEMO-1042",latest.Version).Success);Assert.Equal(0,h.Inbox.Get().ActiveCount);
        Assert.True(h.Inbox.ReviewArrival(d.RunId,d.Revision,"REVIEW","DEMO-1042",latest.Version).Success);
        h.Desk.SelectPersona("support-agent");Assert.Equal(1,h.Inbox.Get().ActiveCount);
        h.Desk.SelectPersona("dealer-b");Assert.Empty(h.Inbox.Get().Items);
    }
}

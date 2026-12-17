using DealerOrderDesk.Core;
using DealerOrderDesk.Simulation;
using Xunit;

namespace DealerOrderDesk.Core.Tests;

public class SalesTests
{
    private static async Task<DemoSession> Launch()
    {
        var d = DemoComposition.CreateSession();
        var start = d.Desk.GetDemoStatus();
        var ready = await d.Scenario.StartAsync(start.RunId, start.Revision);
        Assert.NotNull(ready);
        Assert.NotEqual(start.RunId, ready.RunId);
        Assert.Equal("DEALER-A", ready.SalesAccountId);
        return d;
    }

    private static SalesBrief Read(DemoSession d) => Assert.IsType<SalesBrief>(d.Briefs.Get("DEALER-A"));
    private static WorkflowResult Act(DemoSession d, SalesBrief b, string action, string id) =>
        d.Sales.Act(b.RunId, b.Revision, b.AccountId, id, action is "set" or "undo" ? b.Callback?.Version ?? 0 : b.CaseVersion, action);

    [Fact]
    public async Task OneLaunchConnectsRecordsAndLeavesExampleWeekIndependent()
    {
        var d = await Launch();
        var b = Read(d);
        Assert.Equal("sales-rep", b.RepId);
        Assert.Equal(DemoDealers.NorthwoodsName, b.DealerName);
        Assert.Equal(1118m, b.Quote.Amount);
        Assert.Equal("pickup", b.Quote.Fulfillment);
        Assert.Equal(Assert.Single(d.Commerce.GetWorkspace().Quotes).Id, b.Quote.QuoteId);
        Assert.Equal("West Ridge", b.Quote.Project);
        Assert.Equal(new DateTimeOffset(2026,12,17,9,0,0,TimeSpan.FromHours(-6)), b.AsOf);
        Assert.Equal(b.AsOf.AddDays(5), b.Quote.DecisionAt);
        Assert.Equal(b.AsOf.AddHours(3), b.CheckIn);
        Assert.Equal(b.AsOf.AddHours(5), b.CallbackAt);
        Assert.Equal("Under review", b.CaseStatus);
        Assert.Equal(0, b.Reasons[0].Rank);
        Assert.Equal(2, b.Reasons[1].Rank);
        Assert.Equal(5, b.Sources.Length);
        Assert.All(b.Sources, source => Assert.NotNull(source.VerifiedAt));
        var panel = b.Lines[0];
        Assert.Equal((20,12,10,2,8), (panel.Ordered,panel.OnShipment,panel.Received,panel.Missing,panel.Unshipped));
        Assert.All(b.Lines.Skip(1), l => Assert.Equal(0,l.Missing));
        Assert.Equal("receiving", Assert.Single(d.Inbox.Get().Items).Category);
        Assert.Equal(b.LastVisit, Read(d).LastVisit);
        Assert.Equal(b.Changes.ToArray(), Read(d).Changes.ToArray());
        Assert.Equal(2, d.Insights.GetReport().Checks.Length);
        Assert.Equal(100, d.Insights.GetReport("example").Checks.Length);
    }

    [Fact]
    public async Task CallbackIsVersionedAndCorrectionOnlyChangesTheReceipt()
    {
        var d = await Launch();
        var b = Read(d);
        Assert.True(Act(d,b,"set","tap").Success);
        Assert.True(Act(d,b,"set","tap").Success);
        Assert.False(Act(d,b,"set","tap2").Success);
        var scheduled = Read(d);
        Assert.Equal(1,scheduled.Callback?.Version);
        Assert.Equal(b.CallbackAt,scheduled.Draft.CallbackAt);
        Assert.False(Act(d,scheduled,"undo","tap").Success);
        var dealer = d.Desk.SelectPersona("dealer-a");
        Assert.Null(d.Briefs.Get(b.AccountId));
        Assert.False(Act(d,scheduled,"undo","stale").Success);
        Assert.True(d.Receiving.Act(dealer.RunId,dealer.Revision,"fix",b.OrderId,b.ReceiptVersion,"report",
            b.Lines.Select(l=>new ReceivedQuantity(l.Sku,l.OnShipment)).ToArray()).Success);
        d.Desk.SelectPersona("sales-rep");
        Assert.Null(Read(d).CaseOwner);
        Assert.True(Act(d,Read(d),"check","recheck").Success);
        var fixedBrief = Read(d);
        Assert.Equal(0,fixedBrief.Lines[0].Missing);
        Assert.Equal(8,fixedBrief.Lines[0].Unshipped);
        Assert.Equal("No open shortage",fixedBrief.CaseStatus);
        Assert.Equal(3,d.Receiving.Get(b.OrderId)!.Report!.History.Length);
        Assert.Equal(0,d.Inbox.Get().ActiveCount);
        Assert.Equal(scheduled.Callback,fixedBrief.Callback);
        Assert.Equal(b.Quote,fixedBrief.Quote);
        Assert.Equal(b.Quote.Id,fixedBrief.Reasons[0].Id);
        Assert.True(Act(d,fixedBrief,"undo","cancel").Success);
        Assert.Null(Read(d).Draft.CallbackAt);
        Assert.True(Act(d,b with { Revision = fixedBrief.Revision },"set","tap").Success);
        Assert.Null(Read(d).Draft.CallbackAt);
        Assert.True(Act(d,Read(d),"set","again").Success);
        d.Desk.ResetDemo();
        d.Desk.SelectPersona("sales-rep");
        Assert.Null(d.Briefs.Get(b.AccountId));
        Assert.Empty(d.Commerce.GetWorkspace().Quotes);
    }

    [Fact]
    public async Task CaseOutageRequiresSuccessfulCheckAndHidesOwner()
    {
        var d = await Launch();
        var b = Read(d);
        Assert.True(Act(d,b,"outage","off").Success);
        var failed = Read(d);
        Assert.Equal("Unable to verify case status",failed.CaseStatus);
        Assert.Null(failed.CaseOwner);
        Assert.Null(failed.CheckIn);
        Assert.Equal("I’ll check with Support.",failed.Draft.Support);
        Assert.Equal(10,failed.Lines[0].Received);
        Assert.Equal(b.Sources.Single(x=>x.Kind=="case").VerifiedAt,failed.Sources.Single(x=>x.Kind=="case").VerifiedAt);
        Assert.True(Act(d,failed,"check","retry").Success);
        Assert.Null(Read(d).CaseOwner);
        Assert.True(Act(d,Read(d),"restore","on").Success);
        Assert.Null(Read(d).CaseOwner);
        Assert.False(Act(d,failed,"check","late").Success);
        Assert.True(Act(d,Read(d),"check","verify").Success);
        Assert.Equal(b.CaseOwner,Read(d).CaseOwner);
        Assert.Equal(b.Draft,Read(d).Draft);
        Assert.True(d.Desk.GetDemoStatus().TrackingAvailable);
        Assert.True(d.Desk.GetDemoStatus().SourceAvailable);
    }

    [Fact]
    public async Task RepCanOnlyReadAssignedRecordsAndWriteOwnCommitment()
    {
        var d = await Launch();
        var b = Read(d);
        Assert.Null(d.Briefs.Get("DEALER-B"));
        Assert.Null(d.Briefs.Get(""));
        Assert.False(d.Sales.Act(b.RunId,b.Revision,"DEALER-B","other",0,"set").Success);
        Assert.False(Act(d,b,"resolve","command").Success);
        Assert.Null(d.Products.Begin(b.RunId,b.Revision,b.OrderId,"begin"));
        Assert.False(d.Insights.RecordUi(b.RunId,"feedback","CHECK-1",0,false));
        Assert.False(d.Commerce.Submit(b.RunId,b.Revision,b.Quote.QuoteId).Success);
        Assert.False(d.Commerce.Save(b.RunId,b.Revision,"save","x",ProductExplorerService.BaseConfiguration,new(20,10,4),"pickup").Success);
        Assert.False(d.Receiving.Act(b.RunId,b.Revision,"receive",b.OrderId,b.ReceiptVersion,"report",
            b.Lines.Select(l=>new ReceivedQuantity(l.Sku,l.OnShipment)).ToArray()).Success);
        Assert.False(d.Receiving.Act(b.RunId,b.Revision,"resolve",b.OrderId,b.ReceiptVersion,"credit",[],"no").Success);
        var dealer = d.Desk.SelectPersona("dealer-a");
        Assert.True(d.Approvals.Act(dealer.RunId,dealer.Revision,"request",b.Quote.QuoteId,0,"request").Success);
        Assert.False(d.Sales.Act(dealer.RunId,dealer.Revision,b.AccountId,"change",0,"set").Success);
        var rep = d.Desk.SelectPersona("sales-rep");
        Assert.False(d.Approvals.Act(rep.RunId,rep.Revision,"approve",b.Quote.QuoteId,1,"approve").Success);
        Assert.Throws<ArgumentException>(()=>d.Desk.SelectPersona("dealer-a",b.RunId,b.Revision));
        Assert.Equal("sales-rep",d.Desk.GetSession().Id);
    }

    private sealed class MissingShipment : IDemoSeedFactory
    {
        public SeedData Create(DateTimeOffset now) => new DemoSeedFactory().Create(now) with
        {
            Shipments = System.Collections.Immutable.ImmutableDictionary<string, Shipment>.Empty
        };
    }

    [Fact]
    public async Task FailedShipmentCheckDiscardsStagedQuoteAndAllowsCleanRetry()
    {
        var seeds = new DemoSeedFactory();
        var store = new InMemorySessionStore(seeds,TimeProvider.System);
        var original = store.State;
        var broken = new SalesScenario(store,new MissingShipment(),TimeProvider.System);
        Assert.Null(await broken.StartAsync(original.RunId,original.Revision));
        Assert.Same(original,store.State);
        Assert.Empty(original.Commerce.Quotes);
        Assert.Empty(original.Insights.Checks);
        var retry = new SalesScenario(store,seeds,TimeProvider.System);
        Assert.NotNull(await retry.StartAsync(original.RunId,original.Revision));
        Assert.Single(store.State.Commerce.Quotes);
        var sales = store.State.Sales!;
        store.State.Sales = new(sales.RepId,sales.OrderId,sales.AsOf,sales.CallbackAt,sales.Support,sales.Opportunity,null);
        var first = new SalesBriefService(store,TimeProvider.System).Get("DEALER-A")!;
        Assert.Null(first.LastVisit);
        Assert.Equal("First recorded visit",Assert.Single(first.Changes));
    }

    [Fact]
    public async Task ReplacementKeepsOneOpportunityAndInternalNotesStayOutOfTheDraft()
    {
        var d=await Launch();
        var before=Read(d);
        var original=before.Quote.QuoteId;
        var dealer=d.Desk.SelectPersona("dealer-a");
        Assert.True(d.Approvals.Act(dealer.RunId,dealer.Revision,"review-request",original,0,"request").Success);
        var approver=d.Desk.SelectPersona("dealer-approver");
        Assert.True(d.Approvals.Act(approver.RunId,approver.Revision,"revise",original,1,"changes","Private note").Success);
        dealer=d.Desk.SelectPersona("dealer-a");
        var revised=d.Commerce.Save(dealer.RunId,dealer.Revision,"revision","Updated project",
            ProductExplorerService.BaseConfiguration,new(25,10,4),"pickup").Quote!;
        Assert.True(d.Approvals.Act(dealer.RunId,dealer.Revision,"link",original,2,"replace",replacementId:revised.Id).Success);
        d.Desk.SelectPersona("sales-rep");
        var after=Read(d);
        Assert.Equal(before.Quote.Id,after.Quote.Id);
        Assert.Equal(revised.Id,after.Quote.QuoteId);
        Assert.Equal(revised.Pricing.Total,after.Quote.Amount);
        Assert.Equal(before.Draft,after.Draft);
    }

    [Fact]
    public async Task SupersededLaunchCannotReplaceCurrentSessionAndRetryWorks()
    {
        var d = DemoComposition.CreateSession();
        var old = d.Desk.GetDemoStatus();
        var pending = d.Scenario.StartAsync(old.RunId,old.Revision);
        var next = d.Desk.SelectPersona("dealer-b");
        Assert.Null(await pending);
        Assert.Equal("dealer-b",d.Desk.GetSession().Id);
        Assert.Equal(old.RunId,d.Desk.GetDemoStatus().RunId);
        Assert.NotNull(await d.Scenario.StartAsync(next.RunId,next.Revision));
        Assert.Equal("Under review",Read(d).CaseStatus);
    }

    [Fact]
    public void MissingReceiptsAndPriorShipmentsAreIndependent()
    {
        var seed = new DemoSeedFactory().Create(DateTimeOffset.UtcNow);
        var order = seed.Orders["DEMO-1042"];
        var shipment = seed.Shipments[order.OrderId];
        var later = order with { Lines=order.Lines.SetItem(0,order.Lines[0] with {Shipped=17}) };
        var panel = SalesBriefService.Quantities(later,shipment,null)[0];
        Assert.Null(panel.Missing);
        Assert.Null(panel.Received);
        Assert.Equal(3,panel.Unshipped);
        var r = new ReceivingReport(order.OrderId,shipment.ShipmentId,order.AccountId,"reported",1,default,default,
            [new(panel.Sku,"Siding",12,10)],[]);
        Assert.Equal(2,SalesBriefService.Quantities(later,shipment,r)[0].Missing);
        Assert.Null(SalesBriefService.Quantities(later,shipment,r with {ShipmentId="OTHER"})[0].Missing);
    }

    [Fact]
    public void RankingUsesPriorityThenTimeThenStableId()
    {
        var now = DateTimeOffset.UtcNow;
        var sorted = SalesBriefService.Rank([new("C",1,now.AddHours(1),""),new("B",1,now,""),
            new("A",1,now,""),new("Z",0,null,"")]);
        Assert.Equal(["Z","A","B","C"],sorted.Select(r=>r.Id));
    }
}

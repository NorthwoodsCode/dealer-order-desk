using DealerOrderDesk.Core;
using DealerOrderDesk.Simulation;
using Xunit;

namespace DealerOrderDesk.Core.Tests;

public class InsightsTests
{
    [Fact]
    public void ExampleCalculationsUseRecordsAndExcludeMissingData()
    {
        var h = new Harness();
        var report = h.Insights.GetReport("example");
        Assert.Equal(60, Metric(report,"adoption").Value);
        Assert.Equal(75, Metric(report,"self-service").Value);
        Assert.Equal(1760, Metric(report,"speed").Value);
        Assert.Contains("p95: 7200", Metric(report,"speed").Detail);
        Assert.Equal(20, Metric(report,"search").Value);
        Assert.Equal(80, Metric(report,"reliability").Value);
        Assert.Equal(15.8, Metric(report,"freshness").Value);
        Assert.Equal(95, Metric(report,"freshness").Denominator);
        Assert.Equal(9, Metric(report,"support").Value);
        Assert.Contains("45 minutes", Metric(report,"support").Detail);
        Assert.Equal(20, Metric(report,"partial").Value);
        Assert.Equal(80, Metric(report,"arrival").Value);
        Assert.Equal(20, Metric(report,"arrival").Denominator);
        Assert.Equal(22, report.Deliveries.Length);
        Assert.Equal(18, report.Tickets.Length);
        Assert.Empty(h.Store.State.Insights.Checks);
        var removed = InsightsService.Calculate(report with { Feedback = [], Deliveries = [] });
        Assert.Null(Metric(removed,"self-service").Value);
        Assert.Null(Metric(removed,"arrival").Value);
    }
    [Fact]
    public void FiltersAffectOnlyCheckMetricsAndDoNotChangePolicyOrState()
    {
        var h = new Harness();
        var order = h.Insights.GetReport("example","order");
        var tracking = h.Insights.GetReport("example","tracking");
        Assert.Equal(86.7, Metric(order,"reliability").Value);
        Assert.Equal(70, Metric(tracking,"reliability").Value);
        Assert.Equal(60, Metric(tracking,"adoption").Value);
        Assert.Null(Metric(tracking,"speed").Value); // All example tracking checks are automatic.
        Assert.Equal(9.5, Metric(h.Insights.GetReport("example","all",30),"freshness").Value);
        Assert.Equal(TimeSpan.FromMinutes(1),TrackingService.LocationFreshness);
        Assert.Throws<ArgumentException>(()=>h.Insights.GetReport("other"));
        Assert.Throws<ArgumentException>(()=>h.Insights.GetReport("session","private"));
        Assert.Throws<ArgumentException>(()=>h.Insights.GetReport("session","all",0));
    }
    [Fact]
    public async Task RealWorkflowRecordsChecksFeedbackInvestigationAndRecovery()
    {
        var h = new Harness();
        var initial = await h.Desk.GetOrderAsync("DEMO-1042");
        Assert.True(h.Insights.RecordUi(initial.RunId,"result",initial.ObservationId!,250,false));
        Assert.True(h.Insights.RecordUi(initial.RunId,"feedback",initial.ObservationId!,0,true));
        Assert.True(h.Insights.RecordUi(initial.RunId,"feedback",initial.ObservationId!,0,false));
        Assert.Single(h.Insights.GetReport().Feedback);
        Assert.Equal(0,Metric(h.Insights.GetReport(),"self-service").Value);
        h.Clock.Now+=TimeSpan.FromMinutes(20);
        h.Desk.SetScenario("outage");
        var failed = await h.Desk.GetOrderAsync("DEMO-1042",trigger:"manual");
        await h.Desk.GetOrderAsync("DEMO-1042",trigger:"manual");
        Assert.Equal(33.3,Metric(h.Insights.GetReport(),"reliability").Value);
        Assert.Equal(66.7,Metric(h.Insights.GetReport(),"freshness").Value);
        Assert.Null(Metric(h.Insights.GetReport(),"recovery").Value);
        h.Desk.SelectPersona("support-agent");
        h.Desk.GetSupportRequest(failed.SupportReference!);
        h.Desk.GetSupportRequest(failed.SupportReference!);
        Assert.Single(h.Insights.GetReport().Investigations);
        h.Desk.SetScenario("normal");
        Assert.Null(Metric(h.Insights.GetReport(),"recovery").Value);
        h.Clock.Now+=TimeSpan.FromSeconds(30);
        await h.Desk.GetOrderAsync("DEMO-1042");
        Assert.Equal(30,Metric(h.Insights.GetReport(),"recovery").Value);
        Assert.Equal(1,Metric(h.Insights.GetReport(),"recovery").Denominator);
        Assert.True(h.Insights.RecordUi(initial.RunId,"journey","saved",0,false));
        Assert.True(h.Insights.RecordUi(initial.RunId,"journey","saved",0,false));
        Assert.Single(h.Insights.GetReport().Journeys);
        Assert.Null(Metric(h.Insights.GetReport(),"support").Value);
        Assert.Null(Metric(h.Insights.GetReport(),"arrival").Value);
    }
    [Fact]
    public async Task AccountScopeResetAndRejectedInputsDoNotLeakOrPollute()
    {
        var h = new Harness();
        var first = await h.Desk.GetOrderAsync("DEMO-1042");
        h.Desk.ListOrders("missing","all",true);
        h.Desk.ListOrders("","all",true);
        Assert.Single(h.Insights.GetReport().Searches);
        h.Desk.SelectPersona("dealer-b");
        Assert.Empty(h.Insights.GetReport().Checks);
        Assert.Empty(h.Insights.GetReport().Searches);
        Assert.False(h.Insights.RecordUi(first.RunId,"result",first.ObservationId!,250,false));
        await h.Desk.GetOrderAsync("DEMO-1042");
        Assert.Empty(h.Insights.GetReport().Checks);
        await h.Desk.GetOrderAsync("DEMO-2042");
        h.Desk.SelectPersona("support-agent");
        Assert.Equal(2,h.Insights.GetReport().Checks.Length);
        Assert.Throws<ArgumentException>(()=>h.Insights.RecordUi(first.RunId,"result",first.ObservationId!,double.NaN,false));
        h.Desk.ResetDemo();
        Assert.False(h.Insights.RecordUi(first.RunId,"feedback",first.ObservationId!,0,true));
        Assert.Empty(h.Insights.GetReport().Checks);
        Assert.All(h.Insights.GetReport().Metrics,m=>Assert.Null(m.Value));
    }
    [Fact]
    public async Task SupersededAndCanceledReadsAreNotCounted()
    {
        var h = new Harness();
        var pending = new TaskCompletionSource<OrderDetails>();
        h.Source.Read = (_,_,_)=>pending.Task;
        var request = h.Desk.GetOrderAsync("DEMO-1042");
        h.Desk.ResetDemo();
        pending.SetResult(h.Store.State.Seed.Orders["DEMO-1042"]);
        Assert.Equal("demo_state_changed",(await request).Outcome);
        Assert.Empty(h.Insights.GetReport().Checks);
        h.Source.Read = (_,_,token)=>Task.FromCanceled<OrderDetails>(token);
        using var cancel = new CancellationTokenSource();cancel.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(()=>h.Desk.GetOrderAsync("DEMO-1042",cancel.Token));
        Assert.Empty(h.Insights.GetReport().Checks);
    }
    [Fact]
    public async Task AutomaticTrackingChecksAreSeparatedAndReportReadsArePassive()
    {
        var (desk,tracking,insights)=DemoComposition.CreateSession();
        var result=await tracking.GetTrackingAsync("DEMO-1042",trigger:"automatic");
        insights.RecordUi(result.RunId,"result",result.ObservationId!,210,false);
        var first=insights.GetReport();
        Assert.Equal("automatic",Assert.Single(first.Checks).Trigger);
        Assert.Null(Metric(first,"speed").Value);
        insights.GetReport();insights.GetReport("example");
        Assert.Single(insights.GetReport().Checks);
        Assert.False(insights.RecordUi(result.RunId,"feedback",result.ObservationId!,0,true));
        desk.ResetDemo();Assert.Empty(insights.GetReport().Checks);
    }
    [Fact]
    public void EmptyPercentilesAndCappedObservationsRemainExplicit()
    {
        Assert.Null(InsightsService.Percentile([], .95));
        Assert.Equal(2,InsightsService.Percentile([1,2,3,4],.5));
        var h=new Harness();
        for(var i=0;i<InsightState.Limit+1;i++) InsightsService.RecordCheck(h.Store.State,"DEALER-A","DEMO-1042","order","manual","fresh",h.Clock.Now,h.Clock.Now,null,1,null,true);
        Assert.True(h.Insights.GetReport().Capped);
        Assert.Equal(InsightState.Limit,h.Insights.GetReport().Checks.Length);
    }
    private static InsightMetric Metric(InsightsReport r,string id)=>r.Metrics.Single(m=>m.Id==id);
    private sealed class ManualClock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = new(2026,11,23,12,0,0,TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow()=>Now;
    }
    private sealed class ControlledSource : IOrderSource
    {
        public required Func<string,string,CancellationToken,Task<OrderDetails>> Read { get; set; }
        public Task<OrderDetails> GetOrderAsync(string accountId,string orderId,CancellationToken token)=>Read(accountId,orderId,token);
    }
    private sealed class Harness
    {
        public readonly ManualClock Clock=new();
        public readonly InMemorySessionStore Store;
        public readonly ControlledSource Source;
        public readonly OrderDeskService Desk;
        public readonly InsightsService Insights;
        public Harness(){var seeds=new DemoSeedFactory();Store=new(seeds,Clock);Source=new(){Read=(_,id,_)=>Store.State.SourceAvailable?Task.FromResult(Store.State.Seed.Orders[id]):throw new SourceUnavailableException()};Desk=new(Source,Store,seeds,Clock);Desk.ResetDemo();Insights=new(Store,Clock);}
    }
}

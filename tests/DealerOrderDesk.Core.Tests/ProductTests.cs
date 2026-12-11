using DealerOrderDesk.Core;
using DealerOrderDesk.Simulation;
using Xunit;

namespace DealerOrderDesk.Core.Tests;

public class ProductTests
{
    [Fact]
    public async Task ExplorerUsesAcceptedOrderLinesAndExplicitCatalogMapping()
    {
        var h=new Harness();var view=await h.Products.GetAsync("DEMO-1042");
        Assert.Equal("fresh",view.Detail.Outcome);
        var siding=Assert.Single(view.Components.Where(c=>c.Id=="siding"));
        Assert.Equal("SAMPLE-SID-01",siding.Line.Sku);Assert.Equal(20,siding.Line.Ordered);
        Assert.Equal(12,siding.Line.Shipped);Assert.Equal(8,siding.Line.Remaining);
        Assert.Equal("Diamond Kote Panel Siding",siding.ProductName);
        Assert.Equal("https://diamondkotesiding.com/siding/panel/",siding.SourceUrl);
        Assert.Null(view.Draft);Assert.Equal("panel",view.BaseConfiguration.Profile);
        h.Desk.SetScenario("outage");var saved=await h.Products.GetAsync("DEMO-1042");
        Assert.Equal("cached",saved.Detail.Outcome);Assert.Equal(siding.Line,saved.Components[0].Line);
        Assert.Equal(view.Detail.LastVerifiedAt,saved.Detail.LastVerifiedAt);
        Assert.Empty((await h.Products.GetAsync("DEMO-1044")).Components);
    }
    [Fact]
    public async Task AcceptedDraftAndRejectedProposalNeverMutatePlacedOrder()
    {
        var h=new Harness();var v=await h.Open("A");
        var order=h.Store.State.Snapshots[("DEALER-A","DEMO-1042")];
        var good=new ProductConfiguration("lap","graphite","wide");
        Assert.True(h.Products.Validate(v.Detail.RunId,v.Detail.Revision,"A","S1",good).Accepted);
        var bad=h.Products.Validate(v.Detail.RunId,v.Detail.Revision,"A","S2",good with {Trim="standard"});
        Assert.False(bad.Accepted);Assert.Contains("not a Diamond Kote",bad.Message);Assert.Equal(good,bad.Configuration);
        Assert.Equal(good,(await h.Products.GetAsync("DEMO-1042")).Draft);
        Assert.Equal(order.Order,h.Store.State.Snapshots[("DEALER-A","DEMO-1042")].Order);
        Assert.Equal("panel",v.BaseConfiguration.Profile);
        Assert.True(h.Products.Validate(v.Detail.RunId,v.Detail.Revision,"A","S1",good).Accepted);
        Assert.Equal(2,h.Store.State.Products.Submissions.Count);
        Assert.Throws<ArgumentException>(()=>h.Products.Validate(v.Detail.RunId,v.Detail.Revision,"A","S1",good with {Finish="white"}));
        var unknown=h.Products.Validate(v.Detail.RunId,v.Detail.Revision,"A","S3",good with {Profile="unlisted"});
        Assert.False(unknown.Accepted);Assert.Equal(good,unknown.Configuration);
    }
    [Fact]
    public async Task RendererLifecycleFeedbackAndMetricsAreDeduplicated()
    {
        var h=new Harness();var v=await h.Open("A");var run=v.Detail.RunId;var rev=v.Detail.Revision;
        Assert.False(h.Products.Record(run,rev,"A","feedback",0,"",true));
        Assert.True(h.Products.Record(run,rev,"A","ready",850,"",false));
        Assert.False(h.Products.Record(run,rev,"A","ready",1200,"",false));
        Assert.False(h.Products.Record(run,rev,"A","interrupted",0,"navigation",false));
        Assert.True(h.Products.Record(run,rev,"A","context_lost",0,"",false));
        h.Products.Record(run,rev,"A","feedback",0,"",true);h.Products.Record(run,rev,"A","feedback",0,"",false);
        h.Products.Begin(run,rev,"DEMO-1042","B");h.Products.Record(run,rev,"B","failed",0,"renderer_unavailable",false);
        h.Products.Begin(run,rev,"DEMO-1042","C");h.Products.Record(run,rev,"C","interrupted",0,"navigation",false);
        h.Products.Begin(run,rev,"DEMO-1042","D");
        var report=h.Insights.GetReport().ProductExperience;
        Assert.Equal(4,report.Attempts.Length);Assert.Single(report.Feedback);
        Assert.Equal(50,Metric(report,"preview-success").Value);
        Assert.Equal(2,Metric(report,"preview-success").Denominator);
        Assert.Equal(850,Metric(report,"preview-speed").Value);
        Assert.Equal(0,Metric(report,"preview-helpfulness").Value);
        Assert.Contains("1 later context",Metric(report,"preview-success").Detail);
        Assert.Contains("1 interrupted; 1 pending",Metric(report,"preview-success").Detail);
        Assert.Throws<ArgumentException>(()=>h.Products.Record(run,rev,"A","ready",double.NaN,"",false));
        Assert.Throws<ArgumentException>(()=>h.Products.Record(run,rev,"A","invented",0,"",false));
    }
    [Fact]
    public async Task PersonaScenarioAndResetRejectObsoleteChangesAndScopeReports()
    {
        var h=new Harness();var v=await h.Open("A");var run=v.Detail.RunId;var rev=v.Detail.Revision;
        h.Desk.SelectPersona("dealer-b");
        Assert.Empty((await h.Products.GetAsync("DEMO-1042")).Components);
        Assert.Empty(h.Insights.GetReport().ProductExperience.Attempts);
        Assert.Null(h.Products.Begin(run,h.Store.State.Revision,"DEMO-1042","B"));
        Assert.False(h.Products.Record(run,rev,"A","ready",100,"",false));
        Assert.False(h.Products.Validate(run,rev,"A","S",new("lap","sand","wide")).Accepted);
        h.Desk.SelectPersona("support-agent");
        Assert.Equal("interrupted",Assert.Single(h.Insights.GetReport().ProductExperience.Attempts).Outcome);
        var next=await h.Open("C");h.Desk.SetScenario("outage");
        Assert.False(h.Products.Record(run,next.Detail.Revision,"C","ready",100,"",false));
        h.Desk.ResetDemo();
        Assert.False(h.Products.Record(run,rev,"A","feedback",0,"",true));
        Assert.False(h.Products.Validate(run,rev,"A","S2",new("lap","sand","wide")).Accepted);
        Assert.Empty(h.Insights.GetReport().ProductExperience.Attempts);
        Assert.All(h.Insights.GetReport().ProductExperience.Metrics,m=>Assert.Null(m.Value));
        Assert.Null((await h.Products.GetAsync("DEMO-1042")).Draft);
    }
    [Fact]
    public async Task CanceledAndSupersededSourceReadsCannotExposeAnExplorer()
    {
        var h=new Harness();var pending=new TaskCompletionSource<OrderDetails>();
        h.Source.Read=(_,_,_)=>pending.Task;
        var task=h.Products.GetAsync("DEMO-1042");var old=h.Store.State.Seed.Orders["DEMO-1042"];
        h.Desk.ResetDemo();pending.SetResult(old);
        var result=await task;Assert.Empty(result.Components);Assert.Equal("demo_state_changed",result.Detail.Outcome);
        Assert.Empty(h.Store.State.Products.Attempts);
        h.Source.Read=(_,_,token)=>Task.FromCanceled<OrderDetails>(token);
        using var cancel=new CancellationTokenSource();cancel.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(()=>h.Products.GetAsync("DEMO-1042",cancel.Token));
    }
    [Fact]
    public void FictionalMetricsUseRawRecordsAndAreIndependentOfFeedFilters()
    {
        var h=new Harness();var report=h.Insights.GetReport("example").ProductExperience;
        Assert.Equal(22,report.Attempts.Length);
        Assert.Equal(90,Metric(report,"preview-success").Value);
        Assert.Equal(1400,Metric(report,"preview-speed").Value);
        Assert.Contains("2300",Metric(report,"preview-speed").Detail);
        Assert.Equal(80,Metric(report,"preview-validation").Value);
        Assert.Equal(75,Metric(report,"preview-helpfulness").Value);
        Assert.Equal(90,Metric(h.Insights.GetReport("example","tracking",60).ProductExperience,"preview-success").Value);
        Assert.Empty(h.Store.State.Products.Attempts);
        Assert.All(ProductInsights.Empty.Calculate().Metrics,m=>Assert.Null(m.Value));
    }
    [Fact]
    public async Task ObservationLimitsAreVisibleAndReportsDoNotStartChecks()
    {
        var h=new Harness();var v=await h.Open("A");var run=v.Detail.RunId;var rev=v.Detail.Revision;
        for(var i=1;i<InsightState.Limit;i++)h.Products.Begin(run,rev,"DEMO-1042",$"A-{i}");
        Assert.Null(h.Products.Begin(run,rev,"DEMO-1042","overflow"));
        Assert.True(h.Insights.GetReport().Capped);
        Assert.Equal(InsightState.Limit,h.Insights.GetReport().ProductExperience.Attempts.Length);
        Assert.Single(h.Insights.GetReport().Checks);
        Assert.Throws<ArgumentException>(()=>h.Products.Begin(run,rev,"DEMO-1042","bad id"));
        for(var i=0;i<InsightState.Limit;i++)h.Products.Validate(run,rev,"A",$"S-{i}",new("panel","sand","standard"));
        Assert.False(h.Products.Validate(run,rev,"A","S-overflow",new("lap","sand","wide")).Accepted);
        Assert.Equal(InsightState.Limit,h.Store.State.Products.Submissions.Count);
    }
    private static InsightMetric Metric(ProductInsights report,string id)=>report.Metrics.Single(m=>m.Id==id);
    private sealed class Source : IOrderSource
    {
        public required Func<string,string,CancellationToken,Task<OrderDetails>> Read {get;set;}
        public Task<OrderDetails> GetOrderAsync(string account,string order,CancellationToken token)=>Read(account,order,token);
    }
    private sealed class Harness
    {
        public InMemorySessionStore Store {get;}
        public OrderDeskService Desk {get;}
        public ProductExplorerService Products {get;}
        public InsightsService Insights {get;}
        public Source Source {get;}
        public Harness(){var clock=TimeProvider.System;var seed=new DemoSeedFactory();Store=new(seed,clock);Source=new(){Read=(_,id,_)=>Store.State.SourceAvailable?Task.FromResult(Store.State.Seed.Orders[id]):throw new SourceUnavailableException()};Desk=new(Source,Store,seed,clock);Desk.ResetDemo();Products=new(Desk,Store,clock);Insights=new(Store,clock);}
        public async Task<ProductExplorerResult> Open(string id){var v=await Products.GetAsync("DEMO-1042");Assert.NotNull(Products.Begin(v.Detail.RunId,v.Detail.Revision,"DEMO-1042",id));return v;}
    }
}

using DealerOrderDesk.Core;
using DealerOrderDesk.Simulation;
using Xunit;

namespace DealerOrderDesk.Core.Tests;

public class CommerceTests
{
    private static async Task<(DemoSession Services,DemoStatus State)> Open()
    {
        var s=DemoComposition.CreateSession();await s.Products.GetAsync("DEMO-1042");return (s,s.Desk.GetDemoStatus());
    }
    [Fact]
    public async Task SamplePriceUsesAcceptedOptionsAndExactDecimalArithmetic()
    {
        var (s,d)=await Open();var c=ProductExplorerService.BaseConfiguration;
        var p=s.Commerce.Price(d.RunId,d.Revision,c,new(20,10,4),"delivery").Pricing!;
        Assert.Equal(1118m,p.Subtotal);Assert.Equal(85m,p.Freight);Assert.Equal(1203m,p.Total);Assert.Equal(0m,p.Discount);
        Assert.Equal(45m,p.Lines[0].UnitPrice);Assert.Equal(98m,p.Lines[2].LineTotal);
        Assert.Equal("SAMPLE-USD-2026-01",p.PriceBook);
        var rounding=s.Commerce.Price(d.RunId,d.Revision,c,new(40,1,1),"pickup").Pricing!;
        Assert.Equal(91.83m,rounding.Discount);Assert.Equal(1744.67m,rounding.Total);
        Assert.NotNull(s.Products.Begin(d.RunId,d.Revision,"DEMO-1042","attempt"));
        var next=new ProductConfiguration("lap","graphite","wide");
        Assert.True(s.Products.Validate(d.RunId,d.Revision,"attempt","configuration",next).Accepted);
        var bulk=s.Commerce.Price(d.RunId,d.Revision,next,new(40,10,4),"pickup").Pricing!;
        Assert.Equal(1158m,bulk.Subtotal);Assert.Equal(57.90m,bulk.Discount);Assert.Equal(1100.10m,bulk.Total);
        Assert.Equal(22m,bulk.Lines[0].UnitPrice);Assert.Equal(18m,bulk.Lines[1].UnitPrice);
    }
    [Fact]
    public async Task InvalidOrUnappliedChoicesCannotBePricedOrSaved()
    {
        var (s,d)=await Open();var c=ProductExplorerService.BaseConfiguration;
        foreach(var q in new[]{new QuoteQuantities(0,10,4),new(501,10,4),new(20,-1,4),new(20,10,501)})
            Assert.False(s.Commerce.Price(d.RunId,d.Revision,c,q,"delivery").Success);
        Assert.False(s.Commerce.Price(d.RunId,d.Revision,c,new(20,10,4),"express").Success);
        Assert.False(s.Commerce.Price(d.RunId,d.Revision,c with {Finish="graphite"},new(20,10,4),"delivery").Success);
        Assert.False(s.Commerce.Save(d.RunId,d.Revision,"A"," ",c,new(20,10,4),"pickup").Success);
        Assert.Empty(s.Commerce.GetWorkspace().Quotes);
        var minimal=s.Commerce.Price(d.RunId,d.Revision,c,new(1,0,0),"pickup");Assert.True(minimal.Success);Assert.Single(minimal.Pricing!.Lines);
    }
    [Fact]
    public async Task SaveAndOrderSubmissionAreIdempotentAndPreserveOriginalOrder()
    {
        var (s,d)=await Open();var original=(await s.Desk.GetOrderAsync("DEMO-1042")).Order!;
        var c=ProductExplorerService.BaseConfiguration;var quantities=new QuoteQuantities(20,10,4);
        var saved=s.Commerce.Save(d.RunId,d.Revision,"SAVE-1","Display project",c,quantities,"delivery");
        Assert.True(saved.Success);Assert.Equal("QUOTE-001",saved.Quote!.Id);
        Assert.Equal(saved.Quote,s.Commerce.Save(d.RunId,d.Revision,"SAVE-1","Display project",c,quantities,"delivery").Quote);
        Assert.Throws<ArgumentException>(()=>s.Commerce.Save(d.RunId,d.Revision,"SAVE-1","Changed",c,quantities,"delivery"));
        var submit=s.Commerce.Submit(d.RunId,d.Revision,saved.Quote.Id);Assert.True(submit.Success);
        Assert.Equal("DEMO-3001",submit.Quote!.OrderId);Assert.Equal(submit.Quote,s.Commerce.Submit(d.RunId,d.Revision,saved.Quote.Id).Quote);
        var newOrder=await s.Desk.GetOrderAsync(submit.Quote.OrderId!);
        Assert.Equal("fresh",newOrder.Outcome);Assert.Equal("Processing",newOrder.Order!.Status);Assert.False(newOrder.HasTrackingExample);
        Assert.Equal(3,newOrder.Order.Lines.Length);Assert.All(newOrder.Order.Lines,l=>Assert.Equal(0,l.Shipped));
        Assert.Equal(20,newOrder.Order.Lines[0].Ordered);Assert.Equal("QUOTE-001",newOrder.Directory!.PurchaseOrder);
        Assert.Equal(original,(await s.Desk.GetOrderAsync("DEMO-1042")).Order);
        var report=s.Commerce.GetWorkspace();Assert.Equal(1,report.QuoteCount);Assert.Equal(1,report.OrderCount);Assert.Equal(100m,report.ConversionPercent);Assert.Equal(1203m,report.QuotedValue);
        Assert.Single(s.Desk.ListOrders().Where(o=>o.Directory.OrderId=="DEMO-3001"));
    }
    [Fact]
    public async Task SourceFailureRetainsQuoteAndRecoveryCreatesOneOrder()
    {
        var (s,d)=await Open();var quote=s.Commerce.Save(d.RunId,d.Revision,"A","Project",ProductExplorerService.BaseConfiguration,new(20,10,4),"delivery").Quote!;
        d=s.Desk.SetScenario("outage");var blocked=s.Commerce.Submit(d.RunId,d.Revision,quote.Id);
        Assert.False(blocked.Success);Assert.Contains("source is unavailable",blocked.Message);Assert.Null(s.Commerce.GetWorkspace().Quotes[0].OrderId);
        Assert.Equal(4,s.Desk.ListOrders().Length);
        d=s.Desk.SetScenario("normal");Assert.True(s.Commerce.Submit(d.RunId,d.Revision,quote.Id).Success);
        d=s.Desk.SetScenario("outage");Assert.True(s.Commerce.Submit(d.RunId,d.Revision,quote.Id).Success);
        Assert.Equal(1,s.Commerce.GetWorkspace().OrderCount);
        Assert.Equal("cached",(await s.Desk.GetOrderAsync("DEMO-3001")).Outcome);
    }
    [Fact]
    public async Task ScopeStaleSessionsSupportAndResetProtectQuoteMutations()
    {
        var (s,d)=await Open();var quote=s.Commerce.Save(d.RunId,d.Revision,"A","Project",ProductExplorerService.BaseConfiguration,new(20,10,4),"pickup").Quote!;
        var b=s.Desk.SelectPersona("dealer-b");Assert.Empty(s.Commerce.GetWorkspace().Quotes);Assert.False(s.Commerce.GetWorkspace().CanCreate);
        Assert.False(s.Commerce.Submit(d.RunId,d.Revision,quote.Id).Success);Assert.False(s.Commerce.Submit(b.RunId,b.Revision,quote.Id).Success);
        var support=s.Desk.SelectPersona("support-agent");Assert.Single(s.Commerce.GetWorkspace().Quotes);Assert.False(s.Commerce.Submit(support.RunId,support.Revision,quote.Id).Success);
        var a=s.Desk.SelectPersona("dealer-a");Assert.False(s.Commerce.Submit(d.RunId,d.Revision,quote.Id).Success);
        Assert.True(s.Commerce.Submit(a.RunId,a.Revision,quote.Id).Success);
        s.Desk.ResetDemo();Assert.Empty(s.Commerce.GetWorkspace().Quotes);Assert.Null(s.Commerce.GetWorkspace().ConversionPercent);
        Assert.False(s.Commerce.Submit(a.RunId,a.Revision,quote.Id).Success);Assert.Equal("not_found",(await s.Desk.GetOrderAsync("DEMO-3001")).Outcome);
    }
    [Fact]
    public async Task SavedQuoteRetainsItsPriceAfterAnotherDesignIsAccepted()
    {
        var (s,d)=await Open();var c=ProductExplorerService.BaseConfiguration;
        var saved=s.Commerce.Save(d.RunId,d.Revision,"A","Panel project",c,new(20,10,4),"delivery").Quote!;
        s.Products.Begin(d.RunId,d.Revision,"DEMO-1042","preview");s.Products.Validate(d.RunId,d.Revision,"preview","config",new("lap","white","wide"));
        Assert.Equal(1203m,s.Commerce.GetWorkspace().Quotes[0].Pricing.Total);
        var result=s.Commerce.Submit(d.RunId,d.Revision,saved.Id);Assert.Equal(c,result.Quote!.Pricing.Configuration);
        Assert.Equal(1203m,result.Pricing!.Total);Assert.Contains("Panel Siding",(await s.Desk.GetOrderAsync(result.Quote.OrderId!)).Order!.Lines[0].Description);
    }
}

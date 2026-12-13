using System.Collections.Immutable;

namespace DealerOrderDesk.Core;

public sealed record QuoteQuantities(int Siding, int Trim, int Fasteners);
public sealed record QuoteLine(string Sku, string Description, string Unit, int Quantity, decimal UnitPrice, decimal LineTotal);
public sealed record QuotePricing(ProductConfiguration Configuration, QuoteQuantities Quantities, string Fulfillment,
    ImmutableArray<QuoteLine> Lines, decimal Subtotal, decimal Discount, decimal Freight, decimal Total, string PriceBook);
public sealed record DemoQuote(string Id, string RequestId, string AccountId, string Project, DateTimeOffset CreatedAt,
    QuotePricing Pricing, string? OrderId = null, DateTimeOffset? OrderedAt = null)
{
    public ApprovalRequest? Approval { get; init; }
}
public sealed record CommerceResult(bool Success, string Message, QuotePricing? Pricing = null, DemoQuote? Quote = null);
public sealed record CommerceWorkspace(string RunId, long Revision, bool CanCreate, ImmutableArray<DemoQuote> Quotes,
    int QuoteCount, int OrderCount, decimal QuotedValue, decimal? ConversionPercent, ImmutableArray<ProductOption> Finishes,
    string PersonaId = "", string Role = "", string DealerName = DemoDealers.NorthwoodsName);
public sealed class CommerceState { public List<DemoQuote> Quotes { get; } = []; }

// Fictional USD price book for the interview demonstration, not manufacturer or dealer pricing.
public sealed class CommerceService(ISessionStore store, TimeProvider clock)
{
    public const string PriceBook = "SAMPLE-USD-2026-01";
    public CommerceWorkspace GetWorkspace()
    {
        lock(store.Gate)
        {
            var s=store.State;var persona=OrderDeskService.Personas.Single(p=>p.Id==s.PersonaId);
            var quotes=s.Commerce.Quotes.Where(q=>persona.Accounts.Contains(q.AccountId)).Reverse().Select(q => q with { Approval = s.Workflows.Approvals.GetValueOrDefault(q.Id) }).ToImmutableArray();
            var orders=quotes.Count(q=>q.OrderId is not null);
            return new(s.RunId,s.Revision,CanCreate(s),quotes,quotes.Length,orders,quotes.Sum(q=>q.Pricing.Total),
                quotes.Length==0?null:Math.Round(orders*100m/quotes.Length,1),ProductExplorerService.Finishes,s.PersonaId,persona.Role);
        }
    }
    private static bool CanCreate(SessionState s)=>s.PersonaId=="dealer-a";
    private static bool Current(SessionState s,string run,long revision)=>s.RunId==run && s.Revision==revision && CanCreate(s);
    public CommerceResult Price(string run,long revision,ProductConfiguration configuration,QuoteQuantities quantities,string fulfillment)
    {
        lock(store.Gate)return Calculate(store.State,run,revision,configuration,quantities,fulfillment);
    }
    private static CommerceResult Calculate(SessionState s,string run,long revision,ProductConfiguration config,QuoteQuantities quantities,string fulfillment)
    {
        if(!Current(s,run,revision))return new(false,$"This session changed or cannot create quotes. Reopen Design & quote as {DemoDealers.NorthwoodsName}.");
        if(!s.Snapshots.ContainsKey(("DEALER-A","DEMO-1042")))return new(false,"Open the product explorer before calculating a quote.");
        var accepted=s.Products.Drafts.GetValueOrDefault(("DEALER-A","DEMO-1042"))??ProductExplorerService.BaseConfiguration;
        if(config!=accepted || ProductExplorerService.ConfigurationReason(config)!="accepted")
            return new(false,"Apply a valid product configuration before pricing it. The last accepted design is retained.");
        if(quantities.Siding is <1 or >500 || quantities.Trim is <0 or >500 || quantities.Fasteners is <0 or >500)
            return new(false,"Use 1–500 siding units and 0–500 trim boards or fastener packs.");
        if(fulfillment is not ("delivery" or "pickup"))return new(false,"Choose sample delivery or pickup.");
        var finish=ProductExplorerService.Finishes.Single(f=>f.Id==config.Finish).Label;
        var profile=ProductExplorerService.Profiles.Single(p=>p.Id==config.Profile).Label;
        var siding=(config.Profile=="panel"?45m:18m)+(config.Finish=="graphite"?4m:config.Finish=="white"?2m:0m);
        var lines=new List<QuoteLine>();
        void Add(string sku,string description,string unit,int quantity,decimal price){if(quantity>0)lines.Add(new(sku,description,unit,quantity,price,quantity*price));}
        Add($"DEMO-{config.Profile.ToUpperInvariant()}-{config.Finish.ToUpperInvariant()}",$"{profile} · {finish}",config.Profile=="panel"?"panel":"piece",quantities.Siding,siding);
        Add($"DEMO-TRIM-{config.Trim.ToUpperInvariant()}",$"Traditional Trim · {config.Trim} demo width","board",quantities.Trim,config.Trim=="wide"?18m:12m);
        Add("DEMO-FASTENER","Generic sample fastener pack","pack",quantities.Fasteners,24.50m);
        var subtotal=lines.Sum(l=>l.LineTotal);
        var discount=quantities.Siding>=40?Math.Round(subtotal*.05m,2,MidpointRounding.AwayFromZero):0m;
        var freight=fulfillment=="delivery"?85m:0m;
        var price=new QuotePricing(config,quantities,fulfillment,lines.ToImmutableArray(),subtotal,discount,freight,subtotal-discount+freight,PriceBook);
        return new(true,"Sample pricing calculated from the accepted design.",price);
    }
    public CommerceResult Save(string run,long revision,string requestId,string project,ProductConfiguration config,QuoteQuantities quantities,string fulfillment)
    {
        if(string.IsNullOrWhiteSpace(requestId) || requestId.Length>80 || requestId.Any(c=>!char.IsAsciiLetterOrDigit(c)&&c!='-'))throw new ArgumentException("Invalid quote request.");
        if(string.IsNullOrWhiteSpace(project) || project.Length>60 || project.Any(char.IsControl))return new(false,"Enter a project name of 1–60 characters.");
        project=project.Trim();
        lock(store.Gate)
        {
            var s=store.State;
            if(!Current(s,run,revision))return new(false,"This session changed. Reopen Design & quote before saving.");
            var existing=s.Commerce.Quotes.SingleOrDefault(q=>q.RequestId==requestId);
            if(existing is not null)
            {
                if(existing.Project!=project || existing.Pricing.Configuration!=config || existing.Pricing.Quantities!=quantities || existing.Pricing.Fulfillment!=fulfillment)
                    throw new ArgumentException("Quote request already used.");
                return new(true,"This quote is already saved in this session.",existing.Pricing,existing);
            }
            var result=Calculate(s,run,revision,config,quantities,fulfillment);
            if(!result.Success)return result;
            if(s.Commerce.Quotes.Count>=50)return new(false,"The demo quote limit was reached. Reset the demo to begin again.");
            var quote=new DemoQuote($"QUOTE-{s.Commerce.Quotes.Count+1:000}",requestId,"DEALER-A",project,clock.GetUtcNow(),result.Pricing!);
            s.Commerce.Quotes.Add(quote);
            return new(true,"Quote saved. Review it before creating a simulated order.",quote.Pricing,quote);
        }
    }
    public CommerceResult Submit(string run,long revision,string quoteId)
    {
        lock(store.Gate)
        {
            var s=store.State;
            if(!Current(s,run,revision))return new(false,$"This session changed or cannot submit orders. Reopen Design & quote as {DemoDealers.NorthwoodsName}.");
            var index=s.Commerce.Quotes.FindIndex(q=>q.Id==quoteId && q.AccountId=="DEALER-A");
            if(index<0)return new(false,"This quote is not available in the current demo session.");
            var quote=s.Commerce.Quotes[index];
            if(quote.OrderId is not null)return new(true,"This quote already has a simulated order.",quote.Pricing,quote);
            if(s.Workflows.Approvals.TryGetValue(quoteId,out var approval) && approval.Status!="approved")
                return new(false,"This quote requires approval before order creation.",quote.Pricing,quote);
            if(!s.SourceAvailable)return new(false,"The simulated order source is unavailable. Restore the order source in Presenter tools, then retry. Your saved quote is retained.",quote.Pricing,quote);
            var now=clock.GetUtcNow();var orderId=$"DEMO-{3001+s.Commerce.Quotes.Count(q=>q.OrderId is not null)}";
            var order=new OrderDetails(orderId,quote.AccountId,"Processing",now,
                quote.Pricing.Lines.Select(l=>new OrderLine(l.Sku,l.Description,l.Quantity,0)).ToImmutableArray(),
                [new("Processing",now,$"Created from {quote.Id}. Simulated order received; fulfillment has not started.")]);
            // Add to the session's simulated source. Existing seeded orders are not modified.
            s.Seed=s.Seed with { Directory=s.Seed.Directory.Add(new(orderId,quote.AccountId,DemoDealers.NorthwoodsName,quote.Id,now)),Orders=s.Seed.Orders.Add(orderId,order) };
            s.Snapshots[(quote.AccountId,orderId)]=new(order,now);
            quote=quote with { OrderId=orderId,OrderedAt=now };s.Commerce.Quotes[index]=quote;
            return new(true,"Simulated order created. No payment, stock reservation or external order was submitted.",quote.Pricing,quote);
        }
    }
}

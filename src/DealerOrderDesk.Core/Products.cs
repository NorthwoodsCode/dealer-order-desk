using System.Collections.Immutable;

namespace DealerOrderDesk.Core;

public sealed record ProductOption(string Id, string Label, string Color = "", string SourceUrl = "");
public sealed record ProductConfiguration(string Profile, string Finish, string Trim);
public sealed record ProductComponent(string Id, string ProductName, string Description, string SourceUrl, OrderLine Line);
public sealed record ProductExplorerResult(DetailResult Detail, ImmutableArray<ProductComponent> Components,
    ProductConfiguration BaseConfiguration, ProductConfiguration? Draft, ImmutableArray<ProductOption> Profiles,
    ImmutableArray<ProductOption> Finishes, ImmutableArray<ProductOption> Trims, string CatalogVersion);
public sealed record PreviewAttempt(string Id, string AccountId, string OrderId, string ProductId, string CatalogVersion,
    long Revision, DateTimeOffset OpenedAt, string Outcome = "pending", double? ReadyMs = null, string Reason = "", bool ContextLost = false);
public sealed record ConfigurationSubmission(string Id, string AttemptId, string AccountId, string OrderId,
    DateTimeOffset At, ProductConfiguration Proposed, bool Accepted, string Reason);
public sealed record PreviewFeedback(string AttemptId, string AccountId, bool Helpful);
public sealed record ConfigurationResult(bool Accepted, string Message, ProductConfiguration? Configuration);
public sealed record ProductInsights(ImmutableArray<PreviewAttempt> Attempts, ImmutableArray<ConfigurationSubmission> Submissions,
    ImmutableArray<PreviewFeedback> Feedback, ImmutableArray<InsightMetric> Metrics)
{
    public static ProductInsights Empty => new([], [], [], []);
    public ProductInsights Calculate()
    {
        var ready = Attempts.Where(a => a.Outcome == "ready").ToArray();
        var failed = Attempts.Count(a => a.Outcome == "failed");
        var completed = ready.Length + failed;
        var accepted = Submissions.Count(s => s.Accepted);
        double? Rate(int n, int d) => d == 0 ? null : Math.Round(n * 100.0 / d, 1);
        var p95 = InsightsService.Percentile(ready.Select(a => a.ReadyMs!.Value), .95);
        return this with { Metrics = [
            new("preview-success", Rate(ready.Length, completed), "%", ready.Length, completed,
                $"{ready.Length} rendered; {failed} failed; {Attempts.Count(a => a.Outcome == "interrupted")} interrupted; {Attempts.Count(a => a.Outcome == "pending")} pending. Interrupted and pending attempts are excluded. {Attempts.Count(a => a.ContextLost)} later context losses are reported separately."),
            new("preview-speed", InsightsService.Percentile(ready.Select(a => a.ReadyMs!.Value), .5), "ms", null, ready.Length,
                $"Opening the explorer to its first rendered frame and available controls, including the order read and scene download. Nearest-rank p95: {(p95.HasValue ? Math.Round(p95.Value).ToString(System.Globalization.CultureInfo.InvariantCulture) : "not measured")} ms. Successful attempts only; not human task time."),
            new("preview-validation", Rate(accepted, Submissions.Length), "%", accepted, Submissions.Length,
                $"{accepted} accepted; {Submissions.Length - accepted} rejected. Each explicit configuration validation counts once, including Apply design & update price. This measures demo-rule acceptance, not purchases or customer understanding. Reasons are in the source records."),
            new("preview-helpfulness", Rate(Feedback.Count(f => f.Helpful), Feedback.Length), "%", Feedback.Count(f => f.Helpful), Feedback.Length,
                $"{Feedback.Length} responses / {ready.Length} rendered previews. One optional response per attempt; later answers replace earlier ones. Nonrespondents are excluded from the positive-response rate.")
        ] };
    }
    public static ProductInsights Example(DateTimeOffset start)
    {
        var attempts = Enumerable.Range(1,22).Select(i => new PreviewAttempt($"EX-PREVIEW-{i:00}", $"EX-DEALER-{(i % 12) + 1:00}",
            $"EX-ORDER-{i:000}", "dk-siding-trim", ProductExplorerService.CatalogVersion, 0, start.AddHours(i),
            i <= 18 ? "ready" : i <= 20 ? "failed" : "interrupted", i <= 18 ? 500 + i * 100 : null,
            i is 19 or 20 ? "renderer_unavailable" : i > 20 ? "navigation" : "")).ToImmutableArray();
        var submissions = attempts.Take(15).Select((a,i) => new ConfigurationSubmission($"EX-CONFIG-{i+1:00}",a.Id,a.AccountId,a.OrderId,
            a.OpenedAt.AddSeconds(20),new("lap","sand", i < 12 ? "wide" : "standard"),i < 12,i < 12 ? "accepted" : "demo_trim_constraint")).ToImmutableArray();
        return new ProductInsights(attempts, submissions, attempts.Take(12).Select((a,i)=>new PreviewFeedback(a.Id,a.AccountId,i<9)).ToImmutableArray(),[]).Calculate();
    }
}
public sealed class ProductState
{
    public List<PreviewAttempt> Attempts { get; } = [];
    public List<ConfigurationSubmission> Submissions { get; } = [];
    public List<PreviewFeedback> Feedback { get; } = [];
    public Dictionary<(string Account, string Order), ProductConfiguration> Drafts { get; } = [];
    public bool Capped { get; set; }
    public void InterruptPending()
    {
        for(var i=0;i<Attempts.Count;i++)
            if(Attempts[i].Outcome=="pending") Attempts[i]=Attempts[i] with { Outcome="interrupted",Reason="session_changed" };
    }
}

// Catalog names come from the cited manufacturer pages. Geometry, colors, SKU mapping and scene constraint are illustrative.
public sealed class ProductExplorerService(OrderDeskService desk, ISessionStore store, TimeProvider clock)
{
    public const string CatalogVersion = "DK-ILLUSTRATION-2026-12-11";
    public static readonly ProductConfiguration BaseConfiguration = new("panel", "sand", "standard");
    public static readonly ImmutableArray<ProductOption> Profiles = [
        new("panel", "Diamond Kote Panel Siding", SourceUrl:"https://diamondkotesiding.com/siding/panel/"),
        new("lap", "Diamond Kote Lap Siding", SourceUrl:"https://diamondkotesiding.com/siding/lap-siding/")];
    public static readonly ImmutableArray<ProductOption> Finishes = [new("sand","Sand", "#b5a28a"),new("graphite","Graphite", "#52595c"),new("white","White", "#e8e6de")];
    public static readonly ImmutableArray<ProductOption> Trims = [new("standard","Standard demo width"),new("wide","Wide demo width")];
    private static bool Allowed(SessionState s, string account) => WorkflowRules.Actor(s).Role != "SalesRepresentative" && WorkflowRules.Allowed(s, account);
    public async Task<ProductExplorerResult> GetAsync(string orderId, CancellationToken token = default, string trigger = "navigation")
    {
        var detail=await desk.GetOrderAsync(orderId,token,trigger);
        lock(store.Gate)
        {
            var s=store.State;
            if(s.RunId!=detail.RunId || s.Revision!=detail.Revision)
                return new(detail with { Outcome="demo_state_changed",Order=null,Message="The demo changed. Reopen the order." },[],BaseConfiguration,null,Profiles,Finishes,Trims,CatalogVersion);
            var components=ImmutableArray<ProductComponent>.Empty;
            ProductConfiguration? draft=null;
            if(detail.Order is { OrderId:"DEMO-1042" } order && Allowed(s,order.AccountId))
            {
                components=order.Lines.Select(line=>line.Sku switch {
                    "SAMPLE-SID-01" => new ProductComponent("siding","Diamond Kote Panel Siding","An illustrative panel surface linked to the sample siding order line.",Profiles[0].SourceUrl,line),
                    "SAMPLE-TRM-01" => new ProductComponent("trim","Diamond Kote Traditional Trim","Illustrative perimeter trim linked to the sample trim order line.","https://diamondkotesiding.com/trim/?product=traditional-trim-smooth-texture",line),
                    _ => new ProductComponent("fasteners","Sample fastener pack","A generic accessory pack; no Diamond Kote product or fastening specification is implied.","",line)
                }).ToImmutableArray();
                s.Products.Drafts.TryGetValue((order.AccountId,order.OrderId),out draft);
            }
            return new(detail,components,BaseConfiguration,draft,Profiles,Finishes,Trims,CatalogVersion);
        }
    }
    public PreviewAttempt? Begin(string runId,long revision,string orderId,string attemptId)
    {
        ValidateId(attemptId);
        lock(store.Gate)
        {
            var s=store.State;
            if(s.RunId!=runId || s.Revision!=revision || orderId!="DEMO-1042" || !Allowed(s,"DEALER-A")
                || !s.Snapshots.ContainsKey(("DEALER-A",orderId))) return null;
            var existing=s.Products.Attempts.SingleOrDefault(a=>a.Id==attemptId);
            if(existing is not null) return existing.OrderId==orderId && existing.Revision==revision ? existing : null;
            if(s.Products.Attempts.Count>=InsightState.Limit) {s.Products.Capped=true;return null;}
            var a=new PreviewAttempt(attemptId,"DEALER-A",orderId,"dk-siding-trim",CatalogVersion,revision,clock.GetUtcNow());
            s.Products.Attempts.Add(a);return a;
        }
    }
    public bool Record(string runId,long revision,string attemptId,string action,double duration,string reason,bool helpful)
    {
        if(action is not ("ready" or "failed" or "interrupted" or "context_lost" or "feedback")
            || !double.IsFinite(duration) || duration<0 || duration>3600000
            || reason is not ("" or "renderer_unavailable" or "scene_load_failed" or "render_failed" or "navigation" or "timeout"))
            throw new ArgumentException("Invalid preview observation.");
        lock(store.Gate)
        {
            var s=store.State;
            var index=s.Products.Attempts.FindIndex(a=>a.Id==attemptId);
            if(s.RunId!=runId || index<0) return false;
            var a=s.Products.Attempts[index];
            if(!Allowed(s,a.AccountId) || a.Revision!=revision) return false;
            if(action=="feedback")
            {
                if(s.Revision!=revision || a.Outcome!="ready")return false;
                s.Products.Feedback.RemoveAll(f=>f.AttemptId==attemptId);
                s.Products.Feedback.Add(new(attemptId,a.AccountId,helpful));return true;
            }
            if(action=="context_lost")
            {
                if(a.Outcome!="ready")return false;
                s.Products.Attempts[index]=a with { ContextLost=true };return true;
            }
            if(a.Outcome!="pending")return false;
            if(action!="interrupted" && s.Revision!=revision)return false;
            s.Products.Attempts[index]=a with {Outcome=action,ReadyMs=action=="ready"?Math.Round(duration,1):null,Reason=reason};
            return true;
        }
    }
    public ConfigurationResult Validate(string runId,long revision,string attemptId,string submissionId,ProductConfiguration proposed)
    {
        ValidateId(submissionId);
        lock(store.Gate)
        {
            var s=store.State;
            var a=s.Products.Attempts.SingleOrDefault(a=>a.Id==attemptId);
            if(s.RunId!=runId || s.Revision!=revision || a is null || a.Revision!=revision || !Allowed(s,a.AccountId))
                return new(false,"This session changed. Reopen the explorer before validating a draft.",null);
            s.Products.Drafts.TryGetValue((a.AccountId,a.OrderId),out var previous);
            var existing=s.Products.Submissions.SingleOrDefault(c=>c.Id==submissionId);
            if(existing is not null)
            {
                if(existing.AttemptId!=attemptId || existing.Proposed!=proposed)throw new ArgumentException("Submission ID already used.");
                return new(existing.Accepted,Message(existing.Reason),existing.Accepted?existing.Proposed:previous);
            }
            if(s.Products.Submissions.Count>=InsightState.Limit){s.Products.Capped=true;return new(false,"The demo observation limit was reached. Reset to begin again.",previous);}
            var reason=ConfigurationReason(proposed);
            var accepted=reason=="accepted";
            s.Products.Submissions.Add(new(submissionId,a.Id,a.AccountId,a.OrderId,clock.GetUtcNow(),proposed,accepted,reason));
            if(accepted)s.Products.Drafts[(a.AccountId,a.OrderId)]=proposed;
            return new(accepted,Message(reason),accepted?proposed:previous);
        }
    }
    public static string ConfigurationReason(ProductConfiguration proposed)=>
        !Profiles.Any(o=>o.Id==proposed.Profile) || !Finishes.Any(o=>o.Id==proposed.Finish) || !Trims.Any(o=>o.Id==proposed.Trim)
            ? "unknown_option" : proposed.Profile=="lap" && proposed.Trim=="standard" ? "demo_trim_constraint" : "accepted";
    private static string Message(string reason)=>reason switch {
        "accepted"=>"Draft accepted. The preview and specification now use this configuration.",
        "demo_trim_constraint"=>"Choose Wide demo width for this lap preview. This is a demo scene constraint, not a Diamond Kote compatibility or installation rule.",
        _=>"Choose options supported by this demonstration. The last accepted preview is retained."
    };
    private static void ValidateId(string id)
    {
        if(string.IsNullOrWhiteSpace(id) || id.Length>80 || id.Any(c=>!char.IsAsciiLetterOrDigit(c) && c!='-'))throw new ArgumentException("Invalid observation identifier.");
    }
}

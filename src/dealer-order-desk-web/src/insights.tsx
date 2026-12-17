import {useEffect,useState} from 'react';
import {TalkingPoint,talkingPoints} from './talking-point';
import {client,type CommerceWorkspace,type InboxReport,type Detail,type InsightMetric,type InsightsReport} from './client';
import {InsightsOverview} from './insights-overview';
import type {FeedbackCode,SupportGroup} from './client';
import {time} from './time';

const definitions:Record<string,{title:string;formula:string;value:string;action:string;example:string}>={
  'preview-success':{title:'Preview rendering success',formula:'Rendered previews ÷ completed rendering attempts × 100. Pending and interrupted attempts are excluded.',value:'Shows whether dealers can open the visual experience reliably.',action:'Inspect rendering failures and later context losses by supported device before expanding the experience.',example:'18 rendered / 20 completed fictional attempts = 90%. Two interrupted attempts are disclosed separately.'},
  'preview-speed':{title:'Time until interactive',formula:'Nearest-rank median and p95 of opening-to-first-frame durations for successful previews.',value:'Reveals whether the product preview becomes usable promptly.',action:'Inspect scene download, order-read and rendering delays. Compare equivalent devices and network conditions.',example:'18 fictional successful loads from 600 to 2,300 ms: median 1,400 ms and p95 2,300 ms.'},
  'preview-validation':{title:'Configuration acceptance',formula:'Accepted Validate & preview submissions ÷ completed submissions × 100.',value:'Identifies where users encounter the demonstration’s configuration constraints.',action:'Review rejection reasons and explanations. Acceptance does not establish customer understanding or a purchase.',example:'12 accepted / 15 fictional submissions = 80%. Three encounter the explicit demo trim constraint.'},
  'preview-helpfulness':{title:'3D preview helpfulness',formula:'Positive responses ÷ submitted responses × 100; inspect response coverage too.',value:'Connects successful rendering with whether respondents found the view useful.',action:'Compare equivalent customer tasks before attributing fewer errors or support contacts to 3D.',example:'9 positive / 12 fictional responses = 75%. Twelve of 18 rendered previews have feedback.'},
  adoption:{title:'Dealer adoption',formula:'Active eligible dealer accounts ÷ all eligible dealer accounts × 100.',value:'Shows whether dealers are using the channel Wausau invests in.',action:'Investigate access, awareness and usefulness with dealers who have not adopted it.',example:'12 of 20 fictional eligible accounts visited during the example week: 60%.'},
  'self-service':{title:'Answers found',formula:'Positive answers ÷ submitted answers × 100. Also inspect response coverage.',value:'Connects a successful lookup to whether the dealer actually found an answer.',action:'Review unanswered needs before claiming that a visit avoided a support call.',example:'24 positive answers out of 32 responses: 75%. There were 40 distinct usable order views, so response coverage is 80%.'},
  speed:{title:'Time to useful information',formula:'Median and p95 of result-ready durations for nonautomatic checks with usable information.',value:'Helps prioritize slow interactions that interrupt dealer work.',action:'Compare slow cases by feed and investigate navigation, runtime or source delays.',example:'40 fictional lookup timings. The same nearest-rank calculation produces the median and p95; inspect the raw check records.'},
  search:{title:'Searches with no results',formula:'Completed searches returning zero orders ÷ completed nonempty searches × 100.',value:'Reveals friction finding orders or purchase orders.',action:'Review search behavior and guidance. A zero-result search can also be a legitimate no-match.',example:'10 of 50 fictional searches returned no orders: 20%.'},
  reliability:{title:'Successful verification',formula:'Fresh results ÷ all completed source checks × 100. Saved results are useful, but are not fresh verifications.',value:'Shows how often current information is available and how fallback limits disruption.',action:'Compare order and tracking feeds. Inspect saved, unavailable and other failure counts separately.',example:'100 fictional checks: 80 fresh, 15 saved, 5 unavailable. Verification succeeds on 80%; 15 of 20 failed checks still have usable saved information.'},
  freshness:{title:'Information beyond age threshold',formula:'Usable observations beyond their age threshold ÷ usable observations with a known timestamp × 100.',value:'Helps identify when available information is too old for the intended decision.',action:'Agree on business freshness expectations. The order threshold here is an analysis example, not Wausau policy.',example:'With a 15-minute order threshold and the 60-second tracking policy, 15 of 95 usable example observations exceed the threshold: 15.8%.'},
  support:{title:'Support demand',formula:'Recorded order-status contacts ÷ orders in the same example cohort × 100.',value:'Helps evaluate support workload alongside portal usage.',action:'Join real order and support records, then compare like-for-like periods. Visits alone do not prove calls were avoided.',example:'18 fictional contacts across 200 orders: 9 per 100 orders. Of 18 tickets, 15 are resolved with a 45-minute median; three remain open.'},
  partial:{title:'Partial-shipment questions',formula:'Contacts associated with partial orders ÷ partial orders × 100; compare with other orders.',value:'Highlights where shipment explanations or updates might help dealer staff.',action:'Investigate the questions behind the difference. A partial shipment is not automatically a service failure.',example:'12 contacts / 60 partial orders = 20 per 100. Other orders: 6 / 140 = 4.3 per 100.'},
  arrival:{title:'Arrival-estimate accuracy',formula:'Confirmed deliveries within the dispatch-time estimated window ÷ deliveries with confirmation × 100.',value:'Helps receiving teams assess how dependable arrival estimates are.',action:'Use confirmed delivery events and a preserved estimate baseline. Do not infer delivery from a vehicle marker.',example:'16 of 20 confirmed fictional deliveries fall within the recorded estimate: 80%. Two shipments have no confirmation and are excluded.'},
  recovery:{title:'Observed feed recovery',formula:'Median time from the first failed check to the next fresh result for the same account, order and feed.',value:'Demonstrates how a technical failure becomes a verified recovery.',action:'Inspect open episodes and successful rechecks. This interval includes time between checks and is not a service uptime or ticket-resolution measure.',example:'Verify an order, simulate an outage, refresh, restore the source, then refresh again. Opening Insights will show the measured recovery interval.'}
};
const number=(n:number)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(n);
function value(m:InsightMetric){
  if(m.value===null)return 'Not measured';
  if(m.unit==='%')return `${number(m.value)}%`;
  if(m.unit==='ms')return `${number(m.value)} ms`;
  return `${number(m.value)} ${m.unit}`;
}
function download(report:InsightsReport,commerce?:CommerceWorkspace,inbox?:InboxReport){
  const blob=new Blob([JSON.stringify({...report,visualOverview:report.source==='session'?{commerce:commerce??null,inbox:inbox??null}:null},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=`dealer-order-desk-insights-${report.source}.json`;a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

const reasonLabels: Record<FeedbackCode,string> = {
  '':'Skip this question', 'ship-date':'Remaining ship date', stock:'Stock availability',
  location:'Shipment location', shortage:'Reported shortage', invoice:'Invoice', warranty:'Warranty', other:'Other'
};
function Comparison({report}:{report:InsightsReport}) {
  const c=report.comparison;
  const cohorts:[string,SupportGroup][]=[['Partial orders',c.partial],['Other orders',c.other]];
  return <section className="panel support-comparison" aria-labelledby="comparison-heading">
    {report.source==='example'&&<>
      <div className="comparison-heading">
        <div><span className="eyebrow">Fictional week · Support contacts</span>
          <h2 id="comparison-heading">Which orders get more support contacts?</h2></div>
        <div><strong>{c.rateRatio===null?'Not measured':c.rateRatio.toFixed(2)+'×'}</strong> partial vs. other</div>
      </div>
      <div className="comparison-cohorts">
        {cohorts.map(([label,g])=><article key={label}>
          <h3>{label}</h3>
          <strong>{g.perHundred===null?'Not measured':g.perHundred.toFixed(1)}</strong> contacts per 100 orders
          <p>{g.contacts} contacts / {g.orders} orders · {g.repeatContacts} repeat contacts</p>
          <p>{g.open} open · {g.resolved} resolved · {g.medianMinutes===null?'Not measured':g.medianMinutes+' min median'}</p>
        </article>)}
      </div>
      <p>{c.unmatched} unmatched contacts. Each ticket counts once in the example week. Open counts use the end of the week. Medians use nearest rank among resolved tickets only.</p>
      <p>Review open cases separately from contact volume. These small samples cannot establish cause.</p>
    </>}
    <h3 id={report.source==='session'?'comparison-heading':undefined}>What went unanswered?</h3>
    {c.eligibleViews>0&&<p>{c.responses} responses across {c.eligibleViews} distinct orders with usable results.</p>}
    <p>{c.responses?`${c.freshPartial} of ${c.responses} responses followed a fresh partial-order check. ${c.freshPartialNegative} of those were negative.`:'Not measured'}
      {c.responses>0 && c.responses===c.freshPartial && ' There is no feedback for other orders in this sample.'}</p>
    <p>Reason coverage · {c.unanswered?`${c.withReason} of ${c.unanswered} negative responses.`:'Not measured'}</p>
    {c.reasons.length>0&&<ul>{c.reasons.map(reason=><li key={reason.code}>{reasonLabels[reason.code]} <strong>{reason.count}</strong></li>)}</ul>}
    {report.source==='example'&&<p>Test clearer quantity and ship-date explanations with dealers. The reason codes are illustrative.</p>}
  </section>;
}

export function InsightsView({startExample,compare}:{startExample:()=>void;compare:boolean}){
  const [source,setSource]=useState<'session'|'example'>(compare?'example':'session');
  const [feed,setFeed]=useState('all');
  const [age,setAge]=useState(15);
  const [refresh,setRefresh]=useState(0);
  const [report,setReport]=useState<InsightsReport>();
  const [commerce,setCommerce]=useState<CommerceWorkspace>();
  const [inbox,setInbox]=useState<InboxReport>();
  const [error,setError]=useState('');
  const [records,setRecords]=useState<'checks'|'searches'|'feedback'|'investigations'|'journeys'|'dealers'|'orders'|'tickets'|'deliveries'|'previewAttempts'|'configurations'|'previewFeedback'>('checks');
  useEffect(()=>{
    let active=true;setReport(undefined);setCommerce(undefined);setInbox(undefined);setError('');
    void (async()=>{
      const [insights,quotes,attention]=await Promise.allSettled([client.getInsights(source,feed,age),source==='session'?client.getCommerce():Promise.resolve(undefined),source==='session'?client.getInbox():Promise.resolve(undefined)]);
      if(!active)return;
      if(insights.status!=='fulfilled'){setError('Insights could not load. Try refreshing the metrics.');return;}
      const data=insights.value;
      if(quotes.status==='fulfilled'&&quotes.value?.runId===data.runId)setCommerce(quotes.value);
      if(attention.status==='fulfilled'&&attention.value?.runId===data.runId)setInbox(attention.value);
      setReport(data);
    })();
    return ()=>{active=false;};
  },[source,feed,age,refresh]);
  const recordSets=report?{...report,previewAttempts:report.productExperience.attempts,configurations:report.productExperience.submissions,previewFeedback:report.productExperience.feedback}:undefined;
  return <div className="insights-view">

    <div className="insights-modes" role="group" aria-label="Insights data source"><button className={source==='session'?'primary':''} aria-pressed={source==='session'} onClick={()=>setSource('session')}>This demo session</button><button className={source==='example'?'primary':''} aria-pressed={source==='example'} onClick={()=>setSource('example')}>Fictional business example</button><button onClick={()=>document.getElementById('insights-walkthrough')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}>How to try it</button></div>
    <section className={`insights-provenance ${source==='example'?'example-provenance':''}`} aria-live="polite"><strong>{source==='session'?'MEASURED DEMO ACTIVITY':'FICTIONAL EXAMPLE DATA'}</strong><p>{source==='session'?'These demo metrics stay in this browser until you reset, start a new guided scenario or reload. On GitHub Pages, Umami separately counts pageviews and quote saves.':'A repeatable illustrative week: 20 eligible dealer accounts, 200 orders and fictional support/delivery records. Every headline is calculated from the example records. This is not a Wausau baseline or target.'}</p>{report && <p>{report.scope} · {new Date(report.from).toLocaleDateString('en-US',{timeZone:'UTC'})} – {new Date(report.to).toLocaleDateString('en-US',{timeZone:'UTC'})} (UTC{source==='example'?'; end exclusive':''}){source==='session'?` · Snapshot ${time(report.to)}`:''}</p>}</section>
    <div className="insights-tools"><details className="panel insights-filter-disclosure"><summary>Filter by feed & information age</summary><div className="insights-filters"><label>Feed for check metrics<select value={feed} onChange={e=>setFeed(e.target.value)}><option value="all">Both feeds</option><option value="order">Order source</option><option value="tracking">Location feed</option></select></label><label>Order age threshold for analysis<select value={age} onChange={e=>setAge(Number(e.target.value))}><option value={5}>5 minutes</option><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={60}>60 minutes</option></select></label><p>Feed selection affects speed, verification, freshness and recovery only. The order threshold changes this analysis, not the order’s status.</p></div></details>
    <div className="insights-actions"><button onClick={()=>setRefresh(x=>x+1)}>Refresh metrics</button>{report && <button onClick={()=>download(report,commerce,inbox)}>Download evidence JSON</button>}<span>Snapshot of completed observations; refresh to include any checks that finished later.</span></div></div>
    {error && <p role="alert">{error}</p>}
    {!error&&!report && <p role="status">Calculating insights with C#…</p>}
    {report && <>
      {report.capped && <p role="status" className="insights-boundary">Observation limit reached. These totals are incomplete; reset the demo to begin a new measurement session.</p>}
      {source==='session' && <div className="insights-session-summary"><span><strong>{report.checks.length}</strong> source checks</span><span><strong>{report.investigations.length}</strong> references investigated</span><span><strong>{report.journeys.length}</strong> guided journeys completed</span></div>}
      {source==='example'&&<Comparison report={report}/>}
      <div className="insights-grid insights-headlines">{['adoption','self-service','reliability','speed'].map(id=>report.metrics.find(m=>m.id===id)!).filter(Boolean).map(m=><MetricCard key={m.id} metric={m} source={source}/>)}</div>
      <InsightsOverview report={report} commerce={commerce} inbox={inbox}/>
      {source==='session'&&<Comparison report={report}/>}
      <details className="panel insights-details"><summary>Explore all operational metrics<span>Freshness, search, support, arrival and recovery</span></summary><div className="insights-grid">{report.metrics.filter(m=>!['adoption','self-service','reliability','speed'].includes(m.id)).map(m=><MetricCard key={m.id} metric={m} source={source}/>)}</div></details>
      <details className="panel insights-details"><summary>Explore 3D experience metrics<span>Rendering, configuration and feedback</span></summary><section className="product-metrics" aria-label="3D experience metrics"><h2>3D experience</h2><p>Rendering, configuration and optional feedback. These measures use the selected data source above and are independent of feed/age filters. <a href="#/orders/DEMO-1042/products">Try the product explorer →</a></p><div className="insights-grid">{report.productExperience.metrics.map(m=><MetricCard key={m.id} metric={m} source={source}/>)}</div></section></details>
      <details className="panel insights-records"><summary>Inspect the source records</summary><p>The download includes all records in this report’s scope, plus the scoped quote and inbox snapshots used by the session overview. The preview shows the first 10. Feed filters change the relevant calculations; evidence retains both feeds so totals can be independently checked.</p><label>Record type<select value={records} onChange={e=>setRecords(e.target.value as typeof records)}>{['checks','searches','feedback','investigations','journeys','dealers','orders','tickets','deliveries','previewAttempts','configurations','previewFeedback'].map(k=><option key={k} value={k}>{k}</option>)}</select></label><p>{recordSets![records].length} records</p><pre tabIndex={0} aria-label="Source record preview">{JSON.stringify(recordSets![records].slice(0,10),null,2)}</pre></details>
    </>}
    <details className="panel insights-purpose"><summary>Who uses these insights, and what value do they add?</summary><div><span className="eyebrow">CUSTOMER EXPERIENCE → OPERATIONAL DECISIONS</span><h2>Understand the value behind the numbers</h2><p>For customer-platform, support and operations teams. These examples explore how Wausau Supply Company could identify dealer friction, investigate failed updates and evaluate improvements.</p></div><p className="insights-boundary">Independent proof of concept for the Customer Solutions Developer role. No Wausau operational data, adoption results or savings claims.</p></details>
    <section className="panel insights-walkthrough" id="insights-walkthrough"><h2>Try a measurement walkthrough</h2><details className="insights-walkthrough-steps"><summary>See the demonstration steps</summary><ol><li>Start the guided saved-information outage scenario below. It begins a new session.</li><li>Verify the order, simulate an outage and refresh. The failed check is recorded with its saved-information outcome.</li><li>Investigate the matching reference, restore the source and return to verify recovery.</li><li>Answer “Did you find the information you needed?” on the order, then return to Portal insights.</li><li>Inspect the results, switch to the fictional business example and download its source records.</li></ol></details><p>Starting this example clears the current fictional session and its measurements.</p><button className="primary" onClick={startExample}>Start fresh metrics walkthrough</button></section>
    <details className="panel insights-production"><summary>What would production measurement need?</summary><p>A shared event store, authenticated dealer/account context, an eligible-dealer population, order cohorts, support-system records and confirmed delivery events. Agree on reporting windows and freshness expectations with Wausau’s teams. Compare equivalent periods or groups before attributing fewer contacts or faster resolution to the portal.</p><p>Current evidence stays in this browser session. Search text is not recorded. The fictional dataset supplies missing business records solely to demonstrate the calculations.</p></details>
  </div>;
}

function MetricCard({metric:m,source}:{metric:InsightMetric;source:string}){
  const def=definitions[m.id];
  const speech=m.value===null?`${def.value} This data source does not yet supply the records needed to measure it.`:m.id==='adoption'&&source==='example'?`In this fictional example, ${m.numerator} active dealers out of ${m.denominator} eligible dealers gives ${value(m)} adoption. That would prompt an onboarding conversation.`:`${def.value} ${source==='example'?'These figures come from the fictional example, not Wausau results.':'These figures describe this browser’s interactions with simulated sources.'}`;
  return <article className="panel metric-card" data-testid={`metric-${m.id}`}><span className="eyebrow">{source==='session'?'THIS SESSION':'FICTIONAL WEEK'}</span><div className="talking-point-heading"><h2>{def.title}</h2><TalkingPoint compact label={def.title} text={speech}/></div><strong className="metric-value" data-testid={`value-${m.id}`}>{value(m)}</strong><p className="metric-sample">{m.denominator!==null?(m.numerator!==null?`${m.numerator} / ${m.denominator} records`:`${m.denominator} measured observations`):'No sample available'}</p>{m.unit==='%'&&m.value!==null&&<meter aria-label={`${def.title} percentage`} min={0} max={100} value={m.value}>{value(m)}</meter>}<p>{def.value}</p><details><summary>Calculation, example & next action</summary><dl><dt>Calculation</dt><dd>{def.formula}</dd><dt>What these numbers include</dt><dd>{m.detail}</dd><dt>Illustrative example</dt><dd>{def.example}</dd><dt>How Wausau could use it</dt><dd>{def.action}</dd></dl></details></article>;
}

export function OrderFeedback({detail}:{detail:Detail}){
  const [answer,setAnswer]=useState<boolean>();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [reason,setReason]=useState<FeedbackCode>('');
  if(!detail.order||!detail.observationId)return null;
  async function respond(next:boolean,code:FeedbackCode=''){
    setBusy(true);setMessage('');
    try{const recorded=await client.recordInsight(detail.runId,'feedback',detail.observationId!,0,next,code,detail.revision);if(recorded){setAnswer(next);setReason(code);setMessage('Response recorded for this order in this demo session.');}else setMessage('This observation is no longer available. Reopen the order to try again.');}
    catch{setMessage('Your response could not be recorded. You can try again.');}
    finally{setBusy(false);}
  }
  return <aside className="panel order-feedback" aria-label="Order feedback"><div><div className="talking-point-heading"><strong>Did you find the information you needed?</strong><TalkingPoint compact label="order feedback" text={talkingPoints.feedback}/></div><p>Optional demo feedback · one response per order · reset or reload clears it.</p></div><div><button aria-pressed={answer===true} disabled={busy} onClick={()=>void respond(true)}>Yes, I found it</button><button aria-pressed={answer===false} disabled={busy} onClick={()=>void respond(false)}>Not yet</button></div>
    {answer===false&&<label>What was missing? (optional)
      <select value={reason} disabled={busy} onChange={event=>void respond(false,event.target.value as FeedbackCode)}>
        {Object.entries(reasonLabels).map(([code,label])=><option key={code} value={code}>{label}</option>)}
      </select>
    </label>}
    <p role="status">{message}</p><a href="#/insights">See how feedback informs portal insights</a></aside>;
}

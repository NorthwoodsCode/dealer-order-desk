import {useState} from 'react';
import type {CSSProperties} from 'react';
import type {CommerceWorkspace,InboxReport,InsightsReport} from './client';
import {time} from './time';
import './visual-experience.css';

type Count={label:string;value:number;kind:string};
function CountBars({rows,total}:{rows:Count[];total:number}){
  return <div className="insight-count-bars">{rows.map(r=><div key={r.label} className="insight-count-row"><div><span>{r.label}</span><strong>{r.value}</strong></div><div className="insight-count-track" aria-hidden="true"><span className={r.kind} style={{width:`${total?100*r.value/total:0}%`}}/></div></div>)}</div>;
}
function VerificationChart({report}:{report:InsightsReport}){
  const [selected,setSelected]=useState<string>();
  const checks=report.checks.filter(c=>report.feed==='all'||c.kind===report.feed);
  const kinds=[{id:'fresh',label:'Fresh',color:'var(--visual-teal)'},{id:'cached',label:'Saved',color:'var(--visual-amber)'},{id:'unavailable',label:'Unavailable',color:'var(--visual-red)'},{id:'other',label:'Other',color:'var(--visual-slate)'}];
  const bucket=(outcome:string)=>kinds.some(k=>k.id===outcome)?outcome:'other';
  let start=0;
  const slices=kinds.map(k=>{
    const count=checks.filter(c=>bucket(c.outcome)===k.id).length;
    const from=start;start+=checks.length?count/checks.length*100:0;
    return {...k,count,stop:`${k.color} ${from}% ${start}%`};
  });
  const visible=selected?checks.filter(c=>bucket(c.outcome)===selected):[];
  return <article className="panel insight-chart verification-chart" aria-label="Verification outcome chart">
    <span className="eyebrow">{report.feed==='all'?'BOTH FEEDS':report.feed==='order'?'ORDER SOURCE':'LOCATION FEED'}</span><h2>Verification outcomes</h2>
    <div className="verification-ring-layout"><div className="verification-ring" aria-hidden="true" style={{background:checks.length?`conic-gradient(${slices.map(s=>s.stop).join(',')})`:'var(--recessed)'} as CSSProperties}><div><strong>{checks.length}</strong><span>checks</span></div></div>
      <div className="verification-legend" role="group" aria-label="Inspect verification outcomes">{slices.map(s=><button key={s.id} aria-pressed={selected===s.id} disabled={!s.count} onClick={()=>setSelected(current=>current===s.id?undefined:s.id)}><i style={{background:s.color}} aria-hidden="true"/><span>{s.label}</span><strong>{s.count}</strong></button>)}</div>
    </div>
    <p className="visual-caption">{checks.length?'Select an outcome to inspect its recent checks. Saved information is useful, but is not freshly verified.':'No source checks recorded in this scope yet. Open an order or shipment to begin.'}</p>
    {selected&&<div className="chart-inspection" role="region" aria-label="Selected verification checks"><strong>{visible.length} {slices.find(s=>s.id===selected)!.label.toLowerCase()} checks</strong><ul>{visible.slice(-3).reverse().map(c=><li key={c.id}><span>{c.orderId} · {c.kind}</span><time>{time(c.at)}</time></li>)}</ul>{visible.length>3&&<p>Most recent three shown. Download evidence for all checks.</p>}</div>}
  </article>;
}

export function InsightsOverview({report,commerce,inbox}:{report:InsightsReport;commerce?:CommerceWorkspace;inbox?:InboxReport}){
  const example=report.source==='example';
  const arrival=report.metrics.find(m=>m.id==='arrival');
  const active=inbox?.items.filter(i=>i.state==='active')??[];
  const resolved=report.tickets.filter(t=>t.resolvedAt!==null).length;
  return <section className="insights-visual-overview" aria-label="Visual insights overview">
    <VerificationChart key={`${report.source}:${report.feed}`} report={report}/>
    <article className="panel insight-chart" aria-label={example?'Example arrival outcomes':'Session quote activity chart'}>
      <span className="eyebrow">{example?'FICTIONAL WEEK':'THIS SESSION · ACCOUNT SCOPE'}</span><h2>{example?'Arrival outcomes':'Design to order'}</h2>
      {example?<><div className="chart-headline"><strong>{arrival?.value===null||arrival?.value===undefined?'—':`${arrival.value}%`}</strong><span>within the recorded estimate</span></div><CountBars total={report.deliveries.length} rows={[{label:'Within estimate',value:arrival?.numerator??0,kind:'received'},{label:'Outside estimate',value:(arrival?.denominator??0)-(arrival?.numerator??0),kind:'missing'},{label:'Not confirmed',value:report.deliveries.length-(arrival?.denominator??0),kind:'remaining'}]}/><p className="visual-caption">Confirmed deliveries use the preserved dispatch-time window. Unconfirmed shipments are excluded from accuracy.</p></>:commerce?<><div className="chart-headline"><strong>{commerce.conversionPercent===null?'—':`${commerce.conversionPercent}%`}</strong><span>{commerce.conversionPercent===null?'conversion not measured yet':'saved quotes converted'}</span></div><CountBars total={commerce.quoteCount} rows={[{label:'Saved quotes',value:commerce.quoteCount,kind:'assigned'},{label:'Converted to orders',value:commerce.orderCount,kind:'received'}]}/><p className="visual-caption">Orders are a subset of saved quotes. Counts describe this browser session, not sales performance.</p><a href="#/quotes">Review saved designs →</a></>:<p className="chart-unavailable">Quote activity could not be loaded. Refresh metrics to retry.</p>}
    </article>
    <article className="panel insight-chart" aria-label={example?'Example support case chart':'Session exception chart'}>
      <span className="eyebrow">{example?'FICTIONAL WEEK':'OBSERVED ISSUES · THIS SESSION'}</span><h2>{example?'Support cases':'Needs attention'}</h2>
      {example?<><div className="chart-headline"><strong>{report.tickets.length}</strong><span>recorded example contacts</span></div><CountBars total={report.tickets.length} rows={[{label:'Resolved',value:resolved,kind:'received'},{label:'Still open',value:report.tickets.length-resolved,kind:'missing'}]}/><p className="visual-caption">Fictional support records for the example order cohort. They are separate from your session’s exception inbox.</p></>:inbox?<><div className="chart-headline"><strong>{inbox.activeCount}</strong><span>active {inbox.activeCount===1?'item':'items'}</span></div><CountBars total={inbox.activeCount} rows={([['orders','Order checks'],['tracking','Tracking'],['approvals','Approvals'],['receiving','Receiving']] as const).map(([category,label])=>({label,value:active.filter(i=>i.category===category).length,kind:category==='receiving'?'missing':category==='approvals'?'remaining':'assigned'}))}/><p className="visual-caption">{inbox.ordersChecked} of {inbox.ordersInScope} orders checked; {inbox.shipmentsChecked} shipment feeds checked. Unchecked information is unknown.</p><a href="#/attention">Open the exception inbox →</a></>:<p className="chart-unavailable">Exception activity could not be loaded. Refresh metrics to retry.</p>}
    </article>
  </section>;
}

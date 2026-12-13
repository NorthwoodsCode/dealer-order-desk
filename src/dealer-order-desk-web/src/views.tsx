import {OrderQuantityVisual} from './quantity-visuals';
import {useRef,useState} from 'react';
import type {Detail,Diagnostic,Support} from './client';
import {time,age,verifiedMessage} from './time';
import {TalkingPoint,talkingPoints} from './talking-point';
import './order-tracking.css';
export {time} from './time';
const dateFormat = new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',year:'numeric'});
export const date = (value:string) => dateFormat.format(new Date(value));
export function Icon({name}:{name:'box'|'truck'|'arrow'|'refresh'|'check'|'warning'|'search'|'support'}) {
  const paths = {
    box:<><path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7M12 11v10M7.5 5l9 4"/></>,
    truck:<><path d="M3 7h11v10H3V7Zm11 3h4l3 4v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></>,
    arrow:<path d="m9 5 7 7-7 7"/>,refresh:<><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 6a8 8 0 0 1 14 6M4 12a8 8 0 0 0 14 6"/></>,
    check:<path d="m5 12 4 4L19 6"/>,warning:<><path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5m0 3v1"/></>,
    search:<><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></>,support:<><path d="M4 14v-3a8 8 0 0 1 16 0v3M4 12H2v6h4v-6H4Zm16 0h2v6h-4v-6h2ZM20 18v3h-7"/></>
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
export function Badge({status}:{status:string}) {return <span className={`badge ${status==='Not checked'?'unchecked':status==='Shipped'?'shipped':status==='Partially shipped'?'partial':''}`}><span className="dot"/>{status}</span>;}
export function CopyReference({reference}:{reference:string}) {
  const [feedback,setFeedback]=useState('');
  const field=useRef<HTMLInputElement>(null);
  async function copy() {
    try {await navigator.clipboard.writeText(reference);setFeedback('Reference copied.');}
    catch {field.current?.focus();field.current?.select();setFeedback('Copy unavailable. Reference selected; use your device’s Copy command.');}
  }
  return <div className="reference-block"><label htmlFor="support-reference">Support reference</label><div className="reference-row"><input id="support-reference" ref={field} readOnly value={reference} onFocus={e=>e.target.select()}/><button onClick={()=>void copy()}>Copy reference</button></div><span className="copy-feedback" role="status">{feedback}</span></div>;
}
function OrderTrackingCard({detail:d,canViewExample}:{detail:Detail;canViewExample:boolean}) {
  if(!d.directory)return null;
  return <section className={`panel order-tracking-card${d.hasTrackingExample?' is-available':''}`} aria-labelledby="order-tracking-title" data-testid="order-tracking-card">
    <div className="order-tracking-copy"><div className="order-tracking-heading"><span className="order-tracking-icon"><Icon name="truck"/></span><h2 id="order-tracking-title">Shipment tracking</h2><span className="badge">{d.hasTrackingExample?'Map example available':'No tracking assigned'}</span></div>
      <p>{d.hasTrackingExample?'View the assigned shipment’s simulated vehicle location, arrival window and delivery progress.':d.order?.status==='Shipped'?'The last verified status is Shipped, but this demo order has no vehicle location, tracking route or arrival estimate.':'This demo order has no assigned tracking route or arrival estimate.'}</p>
      <span className="order-tracking-note">{d.hasTrackingExample?'Tracking is checked separately from order status. Vehicle position does not confirm delivery.':d.order?'Shipping status and map availability are separate. Your order quantities remain below.':'Tracking availability is independent of the order-source check.'}</span>
    </div>
    {d.hasTrackingExample?<a className="button order-tracking-primary" href={`#/orders/${d.directory.orderId}/tracking`}>Track shipment<Icon name="arrow"/></a>:canViewExample&&<div className="order-tracking-example"><span>Explore a different demo order</span><a className="button" href="#/orders/DEMO-1042/tracking">View DEMO-1042 map example<Icon name="arrow"/></a><small>Opens the example without resetting your session.</small></div>}
  </section>;
}
export function DetailView({detail:d,busy,investigate,canViewTrackingExample=false}:{detail:Detail;busy:boolean;investigate:(ref:string)=>void;canViewTrackingExample?:boolean}) {
  return <>
    {d.outcome==='fresh' && <div className="fresh-notice"><Icon name="check"/><span data-testid="order-verification-message">{verifiedMessage(d.lastVerifiedAt!)}</span><span className="sr-only" role="status" key={d.lastVerifiedAt}>Order information verified.</span></div>}
    {d.outcome!=='fresh' && <section className={`notice-box ${d.outcome==='cached'?'amber':''}`} role="status"><div className="notice-heading"><Icon name="warning"/><div><h2>{d.outcome==='cached'?'Showing last verified information':d.outcome==='unavailable'?'Order status temporarily unavailable':d.outcome==='not_found'?'Order not available':'Order could not be verified'}</h2><p>{d.outcome==='cached'?`We couldn't refresh this order. Showing information last verified at ${time(d.lastVerifiedAt)} (${age(d.lastVerifiedAt!)}).`:d.message}</p></div></div>{d.supportReference && <><CopyReference key={d.supportReference} reference={d.supportReference}/><button className="support-action" disabled={busy} onClick={()=>investigate(d.supportReference!)}><Icon name="support"/>Investigate as demo support<Icon name="arrow"/></button></>}</section>}
    {d.order && <section className="panel order-overview"><div><div className="talking-point-heading"><p className="eyebrow">LAST VERIFIED STATUS</p><TalkingPoint compact label="information freshness" text={talkingPoints.freshness}/></div><Badge status={d.order.status}/><p className="muted">{d.directory?.purchaseOrder} · Placed {date(d.directory!.placedAt)}</p></div><dl className="time-grid"><div><dt>Last verified</dt><dd data-testid="verified-at">{time(d.lastVerifiedAt)}</dd><span>{age(d.lastVerifiedAt!)}</span></div><div><dt>Source last updated</dt><dd data-testid="source-updated-at">{time(d.order.sourceUpdatedAt)}</dd><span>When the business information changed</span></div><div><dt>Latest refresh attempt</dt><dd data-testid="attempted-at">{time(d.lastAttemptedAt)}</dd><span>All times shown in Central Time</span></div></dl></section>}
    <OrderTrackingCard detail={d} canViewExample={canViewTrackingExample}/>
    {d.order && <>
      <section className="panel line-panel"><div className="section-heading"><div><div className="talking-point-heading"><h2>Order quantities</h2><TalkingPoint compact label="shipment quantities" text={talkingPoints.quantities}/></div><p>Quantities shown separately for each product.</p></div><span className="small-label">{d.order.lines.length} line items</span></div><OrderQuantityVisual order={d.order}/><table className="lines-table"><thead><tr><th>Product</th><th>Ordered</th><th>Shipped</th><th>Remaining</th></tr></thead><tbody>{d.order.lines.map(l=><tr key={l.sku}><td><strong>{l.description}</strong><span className="subline">{l.sku}</span></td><td data-label="Ordered">{l.ordered}</td><td data-label="Shipped">{l.shipped}</td><td data-label="Remaining"><span className={l.remaining?'remaining':'complete'}>{l.remaining}</span></td></tr>)}</tbody></table></section>
      <section className="panel history-panel"><h2>Order history</h2><ol className="timeline">{d.order.history.map((h,i)=><li key={i}><span className="timeline-dot"/><div><strong>{h.status}</strong><p>{h.description}</p></div><time>{time(h.at)}</time></li>)}</ol></section>
    </>}
  </>;
}
export function SupportView({support:s,reference,busy,investigate,returnToOrder}:{support:Support;reference:string;busy:boolean;investigate:(ref:string)=>void;returnToOrder:(d:Diagnostic)=>void}) {
  const d=s.diagnostic;
  if (!d) return <section className="panel empty"><Icon name="support"/><h2>{s.outcome==='forbidden'?'Support access required':'Reference not found'}</h2><p>{s.message}</p>{s.outcome==='forbidden' && <button onClick={()=>investigate(reference)}>Investigate as demo support</button>}<a className="button" href="#/orders">Return to orders</a></section>;
  return <><section className="panel investigation"><div className="section-heading"><div><p className="eyebrow">RECORDED SOURCE ATTEMPT</p><div className="talking-point-heading"><h2>{d.orderId}</h2><TalkingPoint compact label="support evidence" text={talkingPoints.support}/></div><p>{d.accountId}{d.shipmentId?` · ${d.shipmentId}`:''} · {d.snapshotUsed?'Last verified information was retained':d.kind==='tracking'?'No verified location was available':'No saved order information was available'}</p></div><span className="badge unchecked">Failed refresh</span></div><CopyReference key={d.reference} reference={d.reference}/><div className="diagnostic-summary"><Icon name="warning"/><p>{d.summary}</p></div><dl className="diagnostic-grid"><div><dt>Attempted at</dt><dd>{time(d.attemptedAt)}</dd></div><div><dt>Previous verification</dt><dd>{time(d.priorVerifiedAt)}</dd></div><div><dt>Snapshot used</dt><dd>{d.snapshotUsed?'Yes — preserved without changes':'No — no details were invented'}</dd></div><div><dt>Measured duration</dt><dd>{d.durationMs} ms</dd></div><div><dt>Recorded outcome</dt><dd>{d.outcome}</dd></div><div><dt>Revision at attempt</dt><dd>{d.revision}</dd></div></dl><div className="investigation-next"><div><strong>Ready to check again?</strong><p>{d.kind==='tracking'?'Return to shipment tracking, restore the tracking feed, and check location again.':'Restore the order source in Presenter tools, then return to the dealer order for a new read.'}</p></div><button className="primary" disabled={busy} onClick={()=>returnToOrder(d)}>{d.kind==='tracking'?'Return to shipment tracking':'Return to dealer order'}<Icon name="arrow"/></button></div></section><p className="session-note">This record belongs to the current demo session. Recovery keeps it; reset or reload clears it.</p></>;
}

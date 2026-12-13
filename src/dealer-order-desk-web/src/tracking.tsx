import {ShipmentQuantityVisual} from './quantity-visuals';
import type {Tracking} from './client';
import {CopyReference,Icon,time} from './views';
import {age,arrivalWindow} from './time';
import {ShipmentMap} from './shipment-map';
import {TalkingPoint,talkingPoints} from './talking-point';

export function TrackingView({tracking:t,busy,autoRefresh,setAutoRefresh,investigate,canViewTrackingExample=false}:{
  tracking:Tracking;busy:boolean;autoRefresh:boolean;setAutoRefresh:(value:boolean)=>void;
  investigate:(reference:string)=>void;
  canViewTrackingExample?:boolean;
}) {
  const s=t.shipment,p=t.location;
  if(!s) return <section className="panel empty"><Icon name="box"/><h2>Tracking unavailable</h2><p>{t.outcome==='not_tracked'?'This demo order has no assigned tracking route or arrival estimate.':t.message}</p>{t.outcome==='not_tracked'&&canViewTrackingExample&&<a className="button" href="#/orders/DEMO-1042/tracking">View DEMO-1042 map example<Icon name="arrow"/></a>}<a className="button" href="#/orders">Return to orders</a></section>;
  const late=!!t.locationFreshUntil && Date.now()>Date.parse(t.locationFreshUntil);
  const saved=t.outcome==='cached' || late;
  const complete=!!p && p.routeIndex===s.route.length-1;
  const label=t.outcome!=='fresh' ? p?'Location updates unavailable':'No verified location available' : late?'Location needs a new verification':complete?'At demo destination':'Simulated vehicle in transit';
  return <div className="tracking-view">
    <div className="tracking-intro"><span className="simulation-label">SIMULATED DELIVERY TRACKING</span><p>Fictional vehicle, route and arrival estimate; no real GPS connection.</p></div>
    <section className={`tracking-status ${saved || t.outcome!=='fresh'?'tracking-warning':''}`} role="status">
      <Icon name={t.outcome==='fresh'&&!late?'check':'warning'}/><div><h2>{label}</h2><p>{t.outcome!=='fresh'?t.message:late?'This is a saved position. Check location for a new verification.':complete?'The simulated route has reached its endpoint. Delivery has not been confirmed.':'Accelerated playback advances along a fictional route. This is not a delivery promise.'}</p>{p && (saved || t.outcome!=='fresh') && <p>The marker and arrival estimate are from the last verified update.</p>}</div>
    </section>
    {t.supportReference && <section className="panel tracking-reference"><CopyReference reference={t.supportReference} key={t.supportReference}/><button disabled={busy} onClick={()=>investigate(t.supportReference!)}><Icon name="support"/>Investigate as demo support</button></section>}
    <ShipmentQuantityVisual shipment={s}/>
    <div className="shipment-overview">
      <section className="panel shipment-summary"><div className="section-heading"><div><div className="talking-point-heading"><h2>On this shipment</h2><TalkingPoint compact label="shipment contents" text={talkingPoints.shipment}/></div><p>{s.shipmentId} · {s.vehicleLabel}</p></div></div>
        <ul>{s.lines.map(l=><li key={l.sku}><strong>{l.quantity}</strong><span>{l.description}</span></li>)}</ul>
        {s.unassignedLines.length>0 && <div className="unassigned-lines"><strong>Still unshipped · Not on this vehicle</strong>{s.unassignedLines.map(l=><p key={l.sku}>{l.quantity} {l.description.toLowerCase()}{l.quantity===1?'':'s'} remain unshipped. No vehicle location or arrival estimate is assigned to them.</p>)}</div>}
        <details className="product-codes"><summary>Product codes</summary><ul>{s.lines.map(l=><li key={l.sku}><span>{l.description}</span><span>{l.sku}</span></li>)}</ul></details>
      </section>
      <section className="panel tracking-facts"><div className="section-heading"><div className="talking-point-heading"><h2>Location & arrival</h2><TalkingPoint compact label="arrival estimates" text={talkingPoints.arrival}/></div></div><dl>
        <div><dt>{saved?'Saved simulated arrival window':'Simulated arrival window'}</dt><dd data-testid="arrival-window" data-start={p?.arrivalWindowStart} data-end={p?.arrivalWindowEnd}>{p?arrivalWindow(p.arrivalWindowStart,p.arrivalWindowEnd):'Unavailable'}</dd><span>Illustrative estimate, not a delivery commitment.</span>{p && Date.now()>Date.parse(p.arrivalWindowEnd) && <span className="expired-window">This window has passed. Check location for an update.</span>}</div>
        <div><dt>Location last verified</dt><dd data-testid="location-verified" data-timestamp={t.lastVerifiedAt || undefined}>{time(t.lastVerifiedAt)}</dd>{t.lastVerifiedAt && <span>{age(t.lastVerifiedAt)}</span>}</div>
      </dl><details className="timing-details"><summary>Location timing & coordinates</summary><dl>
        <div><dt>Location reported</dt><dd data-testid="location-reported" data-timestamp={p?.reportedAt}>{time(p?.reportedAt || null)}</dd><span>When the simulated vehicle reported its position.</span></div>
        <div><dt>Latest location check</dt><dd data-testid="location-attempted">{time(t.lastAttemptedAt)}</dd><span>A failed check does not advance verification.</span></div>
        <div><dt>Exact arrival window</dt><dd>{p?`${time(p.arrivalWindowStart)} – ${time(p.arrivalWindowEnd)}`:'Unavailable'}</dd></div>
        <div><dt>Fictional coordinates</dt><dd>{p?`${p.position.latitude.toFixed(4)}, ${p.position.longitude.toFixed(4)}`:'Unavailable'}</dd></div>
      </dl></details></section>
    </div>
    <div className="tracking-refresh"><label><input type="checkbox" checked={autoRefresh} onChange={e=>setAutoRefresh(e.target.checked)}/>Auto-refresh every 15 seconds</label><span>Checks pause while this page is hidden.</span></div>
    <ShipmentMap tracking={t} saved={saved}/>

    <a className="button" href={`#/orders/${s.orderId}/receiving`}>Report received quantities</a>
    <p className="session-note">Tracking is a separate simulated feed. A location update does not change order quantities or confirm delivery.</p>
  </div>;
}

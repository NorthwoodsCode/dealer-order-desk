import type {GeoPoint, Tracking} from './client';
import {CopyReference,Icon,time} from './views';
import {age,arrivalWindow} from './time';

export function TrackingView({tracking:t,busy,autoRefresh,setAutoRefresh,investigate}:{
  tracking:Tracking;busy:boolean;autoRefresh:boolean;setAutoRefresh:(value:boolean)=>void;
  investigate:(reference:string)=>void;
}) {
  const s=t.shipment,p=t.location;
  if(!s) return <section className="panel empty"><Icon name="box"/><h2>Tracking unavailable</h2><p>{t.message}</p><a className="button" href="#/orders">Return to orders</a></section>;
  const late=!!t.locationFreshUntil && Date.now()>Date.parse(t.locationFreshUntil);
  const saved=t.outcome==='cached' || late;
  const complete=!!p && p.routeIndex===s.route.length-1;
  const latitudes=s.route.map(x=>x.latitude),longitudes=s.route.map(x=>x.longitude);
  const south=Math.min(...latitudes),north=Math.max(...latitudes),west=Math.min(...longitudes),east=Math.max(...longitudes);
  const project=(g:GeoPoint)=>({x:90+(g.longitude-west)/(east-west||1)*620,y:330-(g.latitude-south)/(north-south||1)*240});
  const points=s.route.map(project),point=p?project(p.position):null;
  const path=(values:{x:number;y:number}[])=>values.map(v=>`${v.x},${v.y}`).join(' ');
  const label=t.outcome!=='fresh' ? p?'Location updates unavailable':'No verified location available' : late?'Location needs a new verification':complete?'At demo destination':'Simulated vehicle in transit';
  return <div className="tracking-view">
    <div className="tracking-intro"><span className="simulation-label">SIMULATED DELIVERY TRACKING</span><p>Fictional vehicle, route and arrival estimate; no real GPS connection.</p></div>
    <section className={`tracking-status ${saved || t.outcome!=='fresh'?'tracking-warning':''}`} role="status">
      <Icon name={t.outcome==='fresh'&&!late?'check':'warning'}/><div><h2>{label}</h2><p>{t.outcome!=='fresh'?t.message:late?'This is a saved position. Check location for a new verification.':complete?'The simulated route has reached its endpoint. Delivery has not been confirmed.':'Accelerated playback advances along a fictional route. This is not a delivery promise.'}</p>{p && (saved || t.outcome!=='fresh') && <p>The marker and arrival estimate are from the last verified update.</p>}</div>
    </section>
    {t.supportReference && <section className="panel tracking-reference"><CopyReference reference={t.supportReference} key={t.supportReference}/><button disabled={busy} onClick={()=>investigate(t.supportReference!)}><Icon name="support"/>Investigate as demo support</button></section>}
    <div className="shipment-overview">
      <section className="panel shipment-summary"><div className="section-heading"><div><h2>On this shipment</h2><p>{s.shipmentId} · {s.vehicleLabel}</p></div></div>
        <ul>{s.lines.map(l=><li key={l.sku}><strong>{l.quantity}</strong><span>{l.description}</span></li>)}</ul>
        {s.unassignedLines.length>0 && <div className="unassigned-lines"><strong>Still unshipped · Not on this vehicle</strong>{s.unassignedLines.map(l=><p key={l.sku}>{l.quantity} {l.description.toLowerCase()}{l.quantity===1?'':'s'} remain unshipped. No vehicle location or arrival estimate is assigned to them.</p>)}</div>}
        <details className="product-codes"><summary>Product codes</summary><ul>{s.lines.map(l=><li key={l.sku}><span>{l.description}</span><span>{l.sku}</span></li>)}</ul></details>
      </section>
      <section className="panel tracking-facts"><div className="section-heading"><h2>Location & arrival</h2></div><dl>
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
      <section className="panel tracking-map-panel"><div className="section-heading"><div><h2>Delivery map</h2><p>{s.vehicleLabel} · {s.shipmentId}</p></div><span className={`badge ${saved?'partial':'unchecked'}`}>{p?saved?'Last known position':'Simulated position':'No position'}</span></div>
        <figure className="tracking-map"><svg viewBox="0 0 800 420" role="img" aria-label={p?`Fictional delivery route. ${s.vehicleLabel} at route point ${p.routeIndex+1} of ${s.route.length}. ${saved?'Last known position.':'Simulated position.'}`:'Fictional delivery route. No verified vehicle position available.'}>
          <defs><pattern id="map-grid" width="80" height="60" patternUnits="userSpaceOnUse"><path d="M 80 0 L 0 0 0 60" fill="none" className="map-grid"/></pattern></defs>
          <rect width="800" height="420" className="map-background"/><rect width="800" height="420" fill="url(#map-grid)"/>
          <polyline points={path(points)} fill="none" className="map-route"/>
          {p && <polyline points={path(points.slice(0,p.routeIndex+1))} fill="none" className="map-progress"/>}
          {points.map((v,i)=><circle key={i} cx={v.x} cy={v.y} r="7" className="map-waypoint"/>)}
          <g transform={`translate(${points[0].x},${points[0].y})`}><rect x="-17" y="-17" width="34" height="34" rx="5" className="map-endpoint"/><path d="M-10 10V-5L0-11 10-5V10M-5 10V0H5V10" fill="none" className="map-building"/></g>
          <g transform={`translate(${points.at(-1)!.x},${points.at(-1)!.y})`}><rect x="-17" y="-17" width="34" height="34" rx="5" className="map-endpoint"/><path d="M-10 10V-5L0-11 10-5V10M-5 10V0H5V10" fill="none" className="map-building"/></g>
          <text x="48" y="382" className="map-label">Demo dispatch</text><text x="752" y="52" textAnchor="end" className="map-label">Northwoods Demo</text>
          {point && <g data-testid="vehicle-marker" data-position={`${p!.position.latitude},${p!.position.longitude}`} transform={`translate(${point.x},${point.y})`}><circle r="29" className={`map-vehicle ${saved?'map-saved':''}`}/><path d="M-17-9H5V10H-17ZM5-4H13L19 3V10H5M-17 10H19" fill="none" stroke="white" strokeWidth="3" strokeLinejoin="round"/><circle cx="-9" cy="12" r="4" fill="white"/><circle cx="12" cy="12" r="4" fill="white"/></g>}
        </svg><figcaption>Illustrative map · Fictional route · Not for navigation</figcaption></figure>
        <div className="map-caption"><strong>{s.originLabel} → {s.destinationLabel}</strong><p>{p?`Route point ${p.routeIndex+1} of ${s.route.length}. ${complete?'Delivery not confirmed.':'Vehicle location does not prove delivery.'}`:'No vehicle marker is shown without a verified location.'}</p></div>
      </section>

    <p className="session-note">Tracking is a separate simulated feed. A location update does not change order quantities or confirm delivery.</p>
  </div>;
}

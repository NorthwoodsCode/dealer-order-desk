import type {Order,ReceivingReport,Shipment} from './client';
import './visual-experience.css';

type Segment={label:string;quantity:number;kind:'assigned'|'remaining'|'received'|'missing'};
export function QuantityBar({description,sku,total,segments,totalLabel}:{description:string;sku:string;total:number;segments:Segment[];totalLabel?:string}){
  return <div className="quantity-visual-row" data-testid={`quantity-visual-${sku}`}>
    <div className="quantity-visual-label"><strong>{description}</strong><span>{total} {totalLabel??(segments.some(s=>s.kind==='received')?'expected':'total')}</span></div>
    <div className="quantity-segments" role="img" aria-label={`${description}: ${segments.map(s=>`${s.quantity} ${s.label}`).join(', ')}`}>
      {segments.filter(s=>s.quantity>0).map(s=><span key={s.kind} className={`quantity-segment ${s.kind}`} style={{width:`${total>0?100*s.quantity/total:0}%`}} aria-hidden="true"/>)}
    </div>
    <div className="quantity-legend">{segments.map(s=><span key={s.kind}><i className={`visual-dot ${s.kind}`} aria-hidden="true"/><strong>{s.quantity}</strong> {s.label}</span>)}</div>
  </div>;
}
export function OrderQuantityVisual({order}:{order:Order}){
  return <div className="quantity-visuals order-quantity-visuals" aria-label="Order quantity overview"><p className="visual-caption">Shipment progress by product · shipping does not confirm receipt.</p>{order.lines.map(l=><QuantityBar key={l.sku} description={l.description} sku={l.sku} total={l.ordered} segments={[{label:'shipped',quantity:l.shipped,kind:'assigned'},{label:'still unshipped',quantity:l.remaining,kind:'remaining'}]}/>)}</div>;
}
export function ShipmentQuantityVisual({shipment}:{shipment:Shipment}){
  const lines=[...shipment.lines,...shipment.unassignedLines.filter(l=>!shipment.lines.some(s=>s.sku===l.sku)).map(l=>({...l,quantity:0}))];
  return <section className="panel quantity-visuals shipment-quantity-visuals" aria-label="Shipment allocation overview"><div className="visual-section-heading"><div><span className="eyebrow">SEE THE SPLIT</span><h2>On this vehicle. Still to come.</h2></div><span className="badge">{shipment.shipmentId}</span></div><p className="visual-caption">Quantities are shown per product. The map applies only to this vehicle’s assigned materials.</p>{lines.map(l=>{
    const unassigned=shipment.unassignedLines.find(u=>u.sku===l.sku)?.quantity??0;
    return <QuantityBar key={l.sku} description={l.description} sku={l.sku} total={l.quantity+unassigned} segments={[{label:'on this shipment',quantity:l.quantity,kind:'assigned'},{label:'still unshipped',quantity:unassigned,kind:'remaining'}]}/>;
  })}</section>;
}
export function ReceivingQuantityVisual({report}:{report:ReceivingReport|null}){
  return <section className="receiving-visual-summary" aria-label="Reported receiving overview"><div className="visual-section-heading"><div><span className="eyebrow">DEALER OBSERVATION</span><h3>{report?'Your submitted receiving report':'Receiving not reported yet'}</h3></div>{report&&<span className="badge">Version {report.version}</span>}</div>
    {report?<><p className="visual-caption">Last submitted quantities · edits below appear here after submission. A support resolution keeps the original reported discrepancy visible.</p>{report.lines.map(l=><QuantityBar key={l.sku} description={l.description} sku={l.sku} total={l.expected} segments={[{label:'reported received',quantity:l.received,kind:'received'},{label:'reported missing',quantity:l.missing,kind:'missing'}]}/>)}</>:<p className="visual-caption">No received quantity is assumed. Submit the quantities below to see received and missing materials side by side.</p>}
  </section>;
}

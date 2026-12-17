import type {Detail,Support,Tracking} from './client';
export const journeys = [
  {id:'partial',title:'Understand a partial shipment',who:'Dealer employee',what:'Explain shipped and remaining quantities.',when:'A customer asks what is still outstanding.',why:'Give a clear answer without promising an unshipped item.',order:'DEMO-1042'},
  {id:'saved',title:'Continue during an order-source outage',who:'Dealer employee',what:'Use saved verified information and investigate a failed refresh.',when:'The order source cannot answer a new check.',why:'Keep the customer informed while making uncertainty explicit.',order:'DEMO-1042'},
  {id:'unavailable',title:'Handle an order with no saved information',who:'Dealer employee',what:'Recognize an unknown status and find its support record.',when:'The source is unavailable before the first successful verification.',why:'Avoid guessing about shipments and provide a useful reference.',order:'DEMO-1044'},
  {id:'delivery',title:'Prepare for an incoming delivery',who:'Dealer receiving clerk',what:'Identify shipment contents and the last verified vehicle position.',when:'Preparing to receive materials, including during missing location updates.',why:'Plan for the assigned materials and recognize what remains unshipped.',order:'DEMO-1042'}
] as const;
export type JourneyId = typeof journeys[number]['id'];
export interface JourneyState {id:JourneyId;runId:string;stage:number;baseline?:string;savedLocation?:string;verified?:string;reference?:string}
export type Observation = {kind:'detail';detail:Detail}|{kind:'tracking';tracking:Tracking}|{kind:'support';support:Support};
// Guide progress records observed service results; it never changes business data.
export function observeJourney(j:JourneyState,o:Observation):JourneyState {
  const config=journeys.find(x=>x.id===j.id)!;
  if(o.kind==='support') {
    const d=o.support.diagnostic;
    const wanted=j.id==='unavailable'?1:2;
    return j.stage===wanted && d?.runId===j.runId && d.reference===j.reference
      ? {...j,stage:wanted+1}:j;
  }
  if((j.id==='delivery')!==(o.kind==='tracking')) return j;
  const r=o.kind==='tracking'?o.tracking:o.detail;
  const orderId=o.kind==='tracking'?o.tracking.shipment?.orderId:o.detail.directory?.orderId;
  if(r.runId!==j.runId || orderId!==config.order) return j;
  const signature=JSON.stringify(o.kind==='tracking'?o.tracking.shipment:o.detail.order);
  if(j.id==='unavailable') {
    if(j.stage<=1 && r.outcome==='unavailable' && r.supportReference) return {...j,stage:1,reference:r.supportReference};
    return j.stage===2 && r.outcome==='fresh'?{...j,stage:3}:j;
  }
  if(j.stage<=1 && r.outcome==='fresh') return {...j,stage:1,baseline:signature,savedLocation:o.kind==='tracking'?JSON.stringify(o.tracking.location):undefined,verified:r.lastVerifiedAt!};
  if(j.id==='partial') return j;
  if((j.stage===1||j.stage===2) && r.outcome==='cached' && signature===j.baseline && r.lastVerifiedAt===j.verified && (o.kind!=='tracking'||JSON.stringify(o.tracking.location)===j.savedLocation) && r.supportReference)
    return {...j,stage:2,reference:r.supportReference};
  if(j.stage===3 && r.outcome==='fresh' && signature===j.baseline && Date.parse(r.lastVerifiedAt!)>Date.parse(j.verified!)) return {...j,stage:4};
  return j;
}
export function JourneyCards({busy,start,startSales}:{busy:boolean;startSales:()=>void;start:(id:JourneyId)=>void}) {
  return <><p className="journey-intro">Choose a sales call or one of four guided dealer scenarios.</p><p className="journey-reset-note">Starting a fresh scenario resets this browser’s demo session and clears its support references. Your theme choice stays the same.</p>
    <article className="panel sales-launch">
      <div><span className="eyebrow">Sales representative · Northwoods Supply Company</span>
        <h2>Before a dealer call</h2>
        <p>Review a reported shortage, agree on a callback and follow up on a separate quote.</p>
      </div>
      <button className="primary" disabled={busy} onClick={startSales} aria-label="Start fresh scenario: Before a dealer call">Open sales brief →</button>
    </article>
    <div className="journey-cards">{journeys.map(j=><article className="panel journey-card" key={j.id}><h2>{j.title}</h2><dl>{(['who','what','when','why'] as const).map(k=><div key={k}><dt>{k}</dt><dd>{j[k]}</dd></div>)}</dl><button className="primary" disabled={busy} onClick={()=>start(j.id)} aria-label={`Start fresh scenario: ${j.title}`}>Start fresh scenario</button></article>)}</div></>;
}
export function JourneyGuide({journey:j,dismiss}:{journey:JourneyState;dismiss:()=>void}) {
  const config=journeys.find(x=>x.id===j.id)!;
  const tracking=j.id==='delivery';
  const steps=j.id==='partial' ? ['Verify the order','Verified order loaded. Explain the ordered, shipped and remaining quantities.']
    :j.id==='unavailable' ? ['Check the unavailable order','No saved order was returned. Use Investigate as demo support to inspect this failed attempt.','The matching support record is open. In Presenter tools, restore the order source, then return to the dealer order.','Recovery verified. The order now contains information from a successful source read.']
    :['Verify the initial information',tracking?'Explain the shipment summary. In Presenter tools, simulate a tracking outage; it also checks the location.':'Explain the partial shipment. In Presenter tools, simulate a source outage, then use Refresh status.',
      'Saved information was preserved. Use Investigate as demo support to inspect this failed attempt.',
      tracking?'The matching support record is open. Return to shipment tracking, then restore the location feed in Presenter tools.':'The matching support record is open. Restore the order source in Presenter tools, then return to the dealer order.',
      'Recovery verified. Verification advanced without changing the shipment contents.'];
  const done=j.stage===steps.length-1;
  return <aside className={`journey-guide ${done?'journey-complete':''}`} aria-label="Customer journey guide"><div><span className="eyebrow">{done?'OBSERVED RESULT':`GUIDED SCENARIO · STEP ${j.stage+1} OF ${steps.length}`}</span><strong>{config.title}</strong><p role="status">{steps[j.stage]}</p>{j.reference && <p className="guide-reference">Observed failure reference: <span>{j.reference}</span></p>}</div><button onClick={dismiss}>Dismiss guide</button></aside>;
}

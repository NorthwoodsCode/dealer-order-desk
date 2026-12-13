import {ReceivingQuantityVisual} from './quantity-visuals';
import {useEffect,useRef,useState} from 'react';
import {client,type InboxReport,type InboxItem,type CommerceWorkspace,type DemoQuote,type WorkflowEvent,type ReceivingWorkspace} from './client';
import {time,arrivalWindow} from './time';
import './attention.css';

export const approvalLabel=(status:string)=>({pending:'Awaiting approval',approved:'Approved',changes_requested:'Changes requested',withdrawn:'Withdrawn'}[status]||status);
export function WorkflowHistory({events}:{events:WorkflowEvent[]}){
  return <details className="workflow-history"><summary>Activity history ({events.length})</summary><ol>{[...events].reverse().map((e,i)=><li key={`${e.at}:${i}`}><strong>{e.action}</strong><span>{e.actor} · {time(e.at)}</span>{e.note&&<p>{e.note}</p>}</li>)}</ol></details>;
}
export function ApprovalPanel({quote,workspace,changed,onBusy}:{quote:DemoQuote;workspace:CommerceWorkspace;changed:()=>Promise<void>;onBusy:(busy:boolean)=>void}){
  const [note,setNote]=useState(''),[replacement,setReplacement]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const alive=useRef(true);useEffect(()=>()=>{alive.current=false;},[]);
  const a=quote.approval;
  const requester=workspace.personaId==='dealer-a';
  async function act(action:string){
    if(busy)return;setBusy(true);onBusy(true);setMessage('');
    try{
      const result=await client.approvalAction(workspace.runId,workspace.revision,quote.id,a?.version??0,action,note,replacement);
      if(alive.current){setMessage(result.message);await changed();if(result.success)setNote('');}
    }catch{if(alive.current)setMessage('The approval action could not finish. Reopen this quote and check its state before retrying.');}
    finally{if(alive.current){setBusy(false);onBusy(false);}}
  }
  const candidates=workspace.quotes.filter(q=>q.id!==quote.id&&!q.orderId&&!q.approval);
  return <section className="approval-panel" aria-label="Quote approval"><div className="section-heading"><div><h3>Quote approval</h3><p>Review applies to this saved design and price.</p></div><span className="badge" data-testid="approval-status">{a?approvalLabel(a.status):'Not requested'}</span></div>
    {!a&&!quote.orderId&&requester&&<><p>Optional review: once requested, this quote needs approval before it can become an order.</p><button onClick={()=>void act('request')} disabled={busy}>Request approval</button></>}
    {a&&<><p>{a.status==='pending'?'Waiting for the Northwoods approver.':a.status==='approved'?'The authorized dealer can create this quote’s order.':a.replacementId?`A separate approval was requested for ${a.replacementId}.`:'This quote cannot become an order. Save a revised quote and link it below.'}</p>
      {a.status==='pending'&&workspace.role==='DealerApprover'&&<><label>Approval comment<textarea maxLength={500} value={note} onChange={e=>setNote(e.target.value)} disabled={busy}/></label><div className="workflow-actions"><button className="primary" disabled={busy} onClick={()=>void act('approve')}>Approve quote</button><button disabled={busy||!note.trim()} onClick={()=>void act('changes')}>Request changes</button></div></>}
      {a.status==='pending'&&requester&&<button disabled={busy} onClick={()=>void act('withdraw')}>Withdraw approval request</button>}
      {(a.status==='changes_requested'||a.status==='withdrawn')&&!a.replacementId&&requester&&<div className="replacement-form"><a href="#/orders/DEMO-1042/products/quote">Create a revised quote</a><label>Replacement quote<select value={replacement} onChange={e=>setReplacement(e.target.value)} disabled={busy}><option value="">Choose a saved quote</option>{candidates.map(q=><option key={q.id} value={q.id}>{q.id} · {q.project}</option>)}</select></label><button disabled={busy||!replacement} onClick={()=>void act('replace')}>Link replacement & request approval</button></div>}
      {a.replacementId&&<a href={`#/quotes/${a.replacementId}`}>Open replacement {a.replacementId}</a>}
      <WorkflowHistory events={a.history}/></>}
    {!a&&!requester&&<p>No approval has been requested for this quote.</p>}
    <p role="status">{message}</p>
  </section>;
}
export function AttentionView({data,refresh,investigate,startExample,starting}:{data:InboxReport;refresh:()=>void;investigate:(reference:string)=>void;startExample:(kind:"approval"|"shortage"|"verification")=>void;starting:boolean}){
  const [category,setCategory]=useState('all'),[history,setHistory]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const alive=useRef(true);useEffect(()=>()=>{alive.current=false;},[]);
  const items=data.items.filter(i=>(category==='all'||i.category===category)&&(history?i.state!=='active':i.state==='active'));
  async function review(item:InboxItem){
    if(busy)return;setBusy(true);
    try{const r=await client.reviewArrival(data.runId,data.revision,item.entityId,item.version);if(alive.current){setMessage(r.message);refresh();}}
    catch{if(alive.current)setMessage('Could not record review. Refresh the list and try again.');}
    finally{if(alive.current)setBusy(false);}
  }
  return <div className="attention-workspace">
    <details className="panel attention-examples"><summary>Try an inbox example</summary><p>Starting an example resets the session and clears quotes, reports, references and previous decisions.</p><div className="attention-example-grid"><article><h3>Approve a saved quote</h3><p>Prepares and requests approval for a sample quote. Switch to Northwoods approver in Presenter tools to review it.</p><button disabled={starting} onClick={()=>startExample('approval')}>Start fresh approval example</button></article><article><h3>Report a shipment shortage</h3><p>Opens the assigned shipment. Enter 10, 10 and 4 received units to report two missing siding units.</p><button disabled={starting} onClick={()=>startExample('shortage')}>Start fresh shortage example</button></article><article><h3>Recover a failed check</h3><p>Verifies an order, then records a failed refresh. Restore the source and open the order to verify recovery.</p><button disabled={starting} onClick={()=>startExample('verification')}>Start fresh verification example</button></article></div></details>
    <section className="panel attention-summary"><div><span className="eyebrow">YOUR WORK LIST</span><h2>{data.activeCount} active {data.activeCount===1?'item':'items'}</h2><p>Follow an issue to its evidence and next action.</p></div><div><strong>{data.ordersChecked} of {data.ordersInScope} orders checked this session</strong><p>{data.shipmentsChecked} shipment {data.shipmentsChecked===1?'feed':'feeds'} checked · Unchecked information is unknown.</p></div></section>
    <div className="attention-toolbar"><div className="workflow-actions" aria-label="Inbox status"><button aria-pressed={!history} onClick={()=>setHistory(false)}>Active</button><button aria-pressed={history} onClick={()=>setHistory(true)}>History</button></div><label>Issue category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All categories</option><option value="approvals">Quote approvals</option><option value="receiving">Receiving</option><option value="orders">Order checks</option><option value="tracking">Tracking & arrival</option></select></label><button onClick={refresh}>Update list</button></div>
    <p className="session-note">The list uses records from this demo session. Update list does not check upstream sources. Reset or reload clears requests, reports and history.</p>
    {data.historyTruncated&&<p className="workflow-warning">Older history was trimmed. Active workflow records remain available.</p>}
    <p role="status">{message}</p>
    <div className="attention-items">{items.map(i=><article key={i.id} className="panel attention-item" data-category={i.category}><div className="attention-item-heading"><span className="eyebrow">{i.entityId} · {i.accountId}</span><span className="badge">{i.state==='active'?'Needs attention':i.state.replaceAll('_',' ')}</span></div><h2>{i.title}</h2><p className="attention-evidence">{i.evidence}</p>{i.priorWindowStart&&i.priorWindowEnd&&i.currentWindowStart&&i.currentWindowEnd&&<dl className="arrival-comparison"><div><dt>Previously reviewed window</dt><dd>{arrivalWindow(i.priorWindowStart,i.priorWindowEnd)}</dd></div><div><dt>Updated window</dt><dd>{arrivalWindow(i.currentWindowStart,i.currentWindowEnd)}</dd></div></dl>}{i.lastAttemptedAt&&<p className="attention-times">Last check {time(i.lastAttemptedAt)} · Last verified {time(i.lastVerifiedAt)}</p>}<p className="attention-times">First recorded {time(i.firstSeen)} · Updated {time(i.updatedAt)}</p><div className="workflow-actions"><a className="button primary" href={i.path}>{i.category==='approvals'?'Review quote':i.category==='receiving'?'View receiving report':i.category==='tracking'?'Open shipment':'Open order'}</a>{i.reference&&<button onClick={()=>investigate(i.reference!)}>Investigate reference</button>}{i.action==='review_arrival'&&<button disabled={busy} onClick={()=>void review(i)}>Mark arrival change reviewed</button>}</div>{i.reference&&<p className="attention-reference">Reference: {i.reference}</p>}</article>)}</div>
    {!items.length&&<section className="panel empty"><h2>{history?'No matching history':category==='all'?'No issues detected in the checks recorded this session':'No active issues in this category'}</h2><p>Open an order to check its source, request approval from a saved quote, or report received quantities on an assigned shipment.</p><div className="workflow-actions"><a className="button" href="#/quotes">Open saved quotes</a><a className="button" href="#/orders/DEMO-1042/tracking">Open shipment example</a></div></section>}
  </div>;
}
export function ReceivingView({data}:{data:ReceivingWorkspace}){
  const [workspace,setWorkspace]=useState(data),[quantities,setQuantities]=useState<Record<string,string>>(()=>Object.fromEntries(data.shipment.lines.map(l=>[l.sku,data.report?String(data.report.lines.find(r=>r.sku===l.sku)?.received??''):''])));
  const [note,setNote]=useState(''),[resolution,setResolution]=useState('review'),[confirm,setConfirm]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const alive=useRef(true);useEffect(()=>()=>{alive.current=false;},[]);
  const {shipment,report,canReport,canResolve}=workspace;
  const valid=shipment.lines.every(l=>quantities[l.sku]!==''&&Number.isInteger(Number(quantities[l.sku]))&&Number(quantities[l.sku])>=0&&Number(quantities[l.sku])<=l.quantity);
  async function act(action:string){
    if(busy)return;setBusy(true);setMessage('');
    try{
      const result=await client.receivingAction(workspace.runId,workspace.revision,shipment.orderId,report?.version??0,action,
        action==='report'?shipment.lines.map(l=>({sku:l.sku,quantity:Number(quantities[l.sku])})):[],note);
      const latest=await client.getReceiving(shipment.orderId);
      if(alive.current){setMessage(result.message);setWorkspace(latest);if(result.success){setConfirm(false);setNote('');}}
    }catch{if(alive.current)setMessage('The report action could not finish. Reopen this shipment and inspect its current report before retrying.');}
    finally{if(alive.current)setBusy(false);}
  }
  return <div className="receiving-workspace"><section className="panel receiving-panel"><div className="section-heading"><div><span className="eyebrow">{shipment.shipmentId} · {shipment.accountId}</span><h2>Account for this shipment</h2><p>Compare received quantities with the products assigned to this shipment.</p></div><span className="badge">{report?report.status.replaceAll('_',' '):'Not reported'}</span></div>
    <p className="workflow-warning">A receiving report records the dealer’s observation. It does not change source quantities or confirm carrier delivery.</p>
    <ReceivingQuantityVisual report={report}/>
    <div className="receiving-lines">{shipment.lines.map(l=><div className="receiving-line" key={l.sku}><div><strong>{l.description}</strong><small>{l.sku}</small></div><span>Expected <strong>{l.quantity}</strong></span>{canReport?<label>Received · {l.description}<input type="number" min={0} max={l.quantity} step={1} value={quantities[l.sku]} disabled={busy} onChange={e=>{setQuantities(q=>({...q,[l.sku]:e.target.value}));setConfirm(false);}}/></label>:<span>Reported received <strong>{report?.lines.find(r=>r.sku===l.sku)?.received??'Not reported'}</strong></span>}{report&&<span className="receiving-missing">Reported missing: {report.lines.find(r=>r.sku===l.sku)?.missing}</span>}</div>)}</div>
    {shipment.unassignedLines.length>0&&<aside className="receiving-unshipped"><h3>Still unshipped · separate from this report</h3>{shipment.unassignedLines.map(l=><p key={l.sku}>{l.quantity} {l.description.toLowerCase()} remain unshipped and are not expected on this vehicle.</p>)}</aside>}
    {canReport&&<div className="receiving-form"><label>Receiving note<textarea maxLength={500} value={note} onChange={e=>{setNote(e.target.value);setConfirm(false);}} disabled={busy}/></label>{confirm?<div className="receiving-confirm" role="region" aria-label="Review received quantities"><h3>Review before submitting</h3><ul>{shipment.lines.map(l=><li key={l.sku}>{l.description}: {quantities[l.sku]} of {l.quantity} received · <strong>{l.quantity-Number(quantities[l.sku])} missing</strong></li>)}</ul><p>Any changes to an existing report will be recorded as a new version.</p><div className="workflow-actions"><button className="primary" disabled={busy||!valid} onClick={()=>void act('report')}>Submit receiving report</button><button disabled={busy} onClick={()=>setConfirm(false)}>Back to quantities</button></div></div>:<button className="primary" disabled={busy||!valid} onClick={()=>setConfirm(true)}>Review received quantities</button>}</div>}
    {report&&canResolve&&(report.status==='reported'||report.status==='under_review')&&<section className="receiving-form" aria-label="Support shortage review"><h3>Support review</h3><label>Report action<select disabled={busy} value={resolution} onChange={e=>setResolution(e.target.value)}><option value="review">Under review</option><option value="correction">Quantity correction agreed</option><option value="replacement">Replacement arranged (demo)</option><option value="credit">Credit arranged (demo)</option></select></label><label>Support response<textarea maxLength={500} value={note} onChange={e=>setNote(e.target.value)} disabled={busy}/></label><p>Recording a demo resolution does not send a replacement, issue credit or change the source order.</p><button className="primary" disabled={busy||!note.trim()} onClick={()=>void act(resolution)}>Record support response</button></section>}
    <p className="workflow-message" role="status">{message}</p>{report&&<WorkflowHistory events={report.history}/>}
    <div className="workflow-actions"><a className="button" href="#/attention">Return to Needs attention</a><a className="button" href={`#/orders/${shipment.orderId}/tracking`}>Open shipment tracking</a></div>
  </section></div>;
}

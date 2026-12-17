import {useRef, useState} from 'react';
import type {SalesAction, SalesBrief} from './client';
import {QuantityBar} from './quantity-visuals';
import {Icon, date, time} from './views';
import {centralClock} from './time';
import './sales.css';

function DealerDraft({draft}: {draft:SalesBrief['draft']}) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [status,setStatus] = useState('');
  const text = [draft.counts, 'The remaining panels have no confirmed ship date.', draft.support,
    draft.callbackAt ? `I’ll call you at ${centralClock(draft.callbackAt)} Central with an update.` : ''].join(' ').trim();
  async function copy() {
    try { await navigator.clipboard.writeText(text); setStatus('Draft copied.'); }
    catch { field.current?.focus(); field.current?.select(); setStatus('Draft selected. Use your device’s Copy command.'); }
  }
  return <section className="brief-draft" aria-label="Dealer update">
    <h2>Dealer update</h2>
    <textarea ref={field} aria-label="Dealer update draft" readOnly value={text} onFocus={event=>event.target.select()}/>
    <p className="draft-print">{text}</p>
    <div className="draft-actions">
      <button onClick={()=>void copy()}>Copy draft</button>
      <button onClick={()=>window.print()}>Print draft</button>
      <span role="status">{status}</span>
    </div>
  </section>;
}

function SourceList({sources}: {sources:SalesBrief['sources']}) {
  return <details className="panel brief-sources">
    <summary>Source checks &amp; records</summary>
    <p>Actual session times in Central time. Receipt and quote checks read local records. The case check uses the receiving review.</p>
    {sources.map(source=>{
      const expired=source.freshUntil!==null && Date.parse(source.freshUntil)<Date.now();
      return <div key={source.kind} className="brief-source">
      <a href={source.path}>{source.kind} · {source.id}</a>
      <div><strong>{expired?'stale':source.freshness}</strong><p>{expired?'Recheck the saved location.':source.explanation}</p></div>
      <div>Attempted {source.attemptedAt?time(source.attemptedAt):'never'}<br/>Last success {source.verifiedAt?time(source.verifiedAt):'none'}</div>
    </div>;})}
  </details>;
}

export function SalesView({brief:b,busy,act}: {brief:SalesBrief;busy:boolean;act:(action:SalesAction)=>void}) {
  const panel = b.lines.find(line=>line.sku==='SAMPLE-SID-01')!;
  const others = b.lines.filter(line=>line!==panel);
  const scheduled = b.callback?.status==='active';
  const quote = b.quote;
  const amount = new Intl.NumberFormat('en-US',{currency:quote.currency,style:'currency'}).format(quote.amount);
  const uncertain = b.sources.find(s=>s.kind==='case')?.freshness!=='confirmed';
  const corrected = b.lines.every(l=>l.missing===0);
  return <div className="sales-brief">
    <div className="brief-grid">
      <section className={`panel brief-issue ${corrected?'matched':''}`} aria-labelledby="brief-issue-heading">
        <div className="brief-kicker"><Icon name={corrected?'check':'warning'}/>{corrected?'Receipt corrected':'Receiving report'} · {b.caseId}</div>
        <h2 id="brief-issue-heading">{b.issue}</h2>
        <p>{b.counts}</p>
        <div className="brief-case">
          <div><strong className={uncertain?'uncertain':''}>{b.caseStatus}</strong>
            <p>{b.caseOwner && b.checkIn ? `${b.caseOwner} · Support check-in at ${centralClock(b.checkIn)}` :
              uncertain ? 'Check with Support before naming an owner.' : 'See the receipt history for details.'}</p></div>
          <button disabled={busy} onClick={()=>act('check')}>Check case</button>
        </div>
      </section>

      <section className="panel brief-next" aria-labelledby="conversation-heading">
        <div className="brief-kicker"><Icon name="support"/>Next conversation</div>
        <h2 id="conversation-heading">{b.question}</h2>
        {panel.unshipped>0&&<p>There’s no confirmed ship date for the remaining {panel.unshipped} panels.</p>}
        <div className="brief-commit">
          <button disabled={busy} className={scheduled?'':'primary'} onClick={()=>act(scheduled?'undo':'set')}>
            {scheduled?'Undo callback':`Set ${centralClock(b.callbackAt)} callback`}
          </button>
          {scheduled&&<strong><Icon name="check"/>{centralClock(b.callbackAt)} callback set</strong>}
        </div>
        <p className="brief-disclaimer">Session only. No message sent or external reminder scheduled.</p>
      </section>

      <section className="panel brief-products" aria-label="Order quantities">
        <span className="eyebrow">Shipment details</span>
        <div className="brief-counts">
          {[[panel.ordered,'Ordered'],[panel.onShipment,'Shipped'],[panel.received,'Received'],[panel.unshipped,'Unshipped']].map(([count,label])=>
            <div key={label}><strong>{count??'?'}</strong>{label}</div>)}
        </div>
        <QuantityBar description="Siding panels" sku={panel.sku} total={panel.ordered} totalLabel="ordered"
          segments={[...(panel.received===null ? [{kind:'assigned' as const,quantity:panel.onShipment,label:'receipt unknown'}] :
            [{kind:'received' as const,quantity:panel.received,label:'received'},{kind:'missing' as const,quantity:panel.missing!,label:'reported missing'}]),
            ...(panel.shipped>panel.onShipment?[{kind:'assigned' as const,quantity:panel.shipped-panel.onShipment,label:'other shipments'}]:[]),
            {kind:'remaining',quantity:panel.unshipped,label:'unshipped'}]}/>
        <p className="brief-accessories">{others.map(line=><span key={line.sku}>{line.description} · {line.received??'?'}/{line.onShipment}</span>)}</p>
        <div className="brief-links">
          <a href={`#/orders/${b.orderId}`}>{b.orderId}</a>
          <a href={`#/orders/${b.orderId}/tracking`}>{b.shipmentId}</a>
          <a href={`#/orders/${b.orderId}/receiving`}>Receipt history</a>
        </div>
      </section>

      <section className="panel brief-message">
        <DealerDraft key={JSON.stringify(b.draft)} draft={b.draft}/>
      </section>

      <section className="panel brief-evidence">
        <span className="eyebrow">Account activity</span>
        <h2>{b.lastVisit?`Since your ${date(b.lastVisit)} visit`:'First recorded visit'}</h2>
        {b.lastVisit&&<p>{b.changes.join(' · ')||'No changes recorded.'}</p>}
        {b.reasons.length>0&&<div className="brief-priority">
          <strong>Raise first</strong><p>{b.reasons[0].explanation}</p>
          <details><summary>Why this order?</summary>
            <p>Service risks come first, then overdue calls, decisions due within a week and other opportunities. Ties use the earliest due time, then record ID.</p>
            <ol>{b.reasons.map(r=><li key={r.rank+":"+r.id}>{r.explanation}</li>)}</ol>
          </details>
        </div>}
      </section>

      <section className="panel brief-quote" aria-label="Separate quote">
        <span className="eyebrow">Separate quote · {quote.fulfillment} · {quote.status.replaceAll('_',' ')}</span>
        <div><h2>{quote.project}</h2><strong>{amount}</strong></div>
        <p>Estimated decision {date(quote.decisionAt)} · before tax</p>
        <a href={`#/quotes/${quote.quoteId}`}>Review {quote.quoteId} →</a>
      </section>
    </div>
    <SourceList sources={b.sources}/>
    <a className="button brief-insights" href="#/insights/support">Compare support contacts in Portal insights <Icon name="arrow"/></a>
  </div>;
}

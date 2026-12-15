import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {client,type CommerceWorkspace,type DemoQuote,type ProductConfiguration,type QuotePricing,type QuoteQuantities} from './client';
import {time} from './time';
import {FacadeIllustration} from './facade-illustration';
import {DesignComparison,PriceBreakdown} from './visual-commerce';
import {TalkingPoint,talkingPoints} from './talking-point';
import './commerce.css';
import {ApprovalPanel,approvalLabel} from './attention';

export const money=(value:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(value);
export function CommerceSteps({stage=1}:{stage?:number}){
  return <ol className="commerce-steps" aria-label="Design to order workflow">{['Configure in 3D','Price & save quote','Create demo order'].map((label,i)=><li key={label} className={i+1<=stage?'is-active':''} aria-current={i+1===stage?'step':undefined}><span>{i+1}</span>{label}</li>)}</ol>;
}
export function QuoteTotals({pricing:p}:{pricing:QuotePricing}){
  return <dl className="quote-totals"><div><dt>Merchandise subtotal</dt><dd>{money(p.subtotal)}</dd></div><div><dt>Sample volume discount {p.discount>0?'· 5%':''}</dt><dd>{p.discount>0?`−${money(p.discount)}`:money(0)}</dd></div><div><dt>{p.fulfillment==='delivery'?'Sample delivery fee':'Pickup'}</dt><dd>{money(p.freight)}</dd></div><div><dt>Tax</dt><dd>Not calculated</dd></div><div className="quote-grand-total"><dt>Demo total <small>before tax · USD</small></dt><dd data-testid="quote-total">{money(p.total)}</dd></div></dl>;
}
export function QuoteBuilder({configuration,runId,unapplied,selected,loadShowroom,canLoadShowroom}:{configuration:ProductConfiguration;runId:string;unapplied:boolean;selected:string;loadShowroom:()=>Promise<boolean>;canLoadShowroom:boolean}){
  const [quantities,setQuantities]=useState<QuoteQuantities>({siding:20,trim:10,fasteners:4});
  const [fulfillment,setFulfillment]=useState('delivery'),[project,setProject]=useState('Northwoods display project');
  const [calculation,setCalculation]=useState<{key:string;pricing:QuotePricing|null;message:string;previousTotal?:number}>();
  const [busy,setBusy]=useState<'saving'|'preset'|null>(null),[saved,setSaved]=useState<DemoQuote|null>(null),[message,setMessage]=useState('');
  const [presetMessage,setPresetMessage]=useState('');
  const lastTotal=useRef<number|undefined>(undefined);
  const mounted=useRef(true),requestId=useRef(crypto.randomUUID());
  const key=JSON.stringify({configuration,quantities,fulfillment});
  useEffect(()=>()=>{mounted.current=false;},[]);
  useEffect(()=>{setSaved(null);setMessage('');requestId.current=crypto.randomUUID();},[key,project]);
  useEffect(()=>{
    let active=true;
    const valid=Object.values(quantities).every(x=>Number.isInteger(x)&&x>=0&&x<=500)&&quantities.siding>=1;
    if(!valid){setCalculation({key,pricing:null,message:'Enter whole quantities: 1–500 siding units; 0–500 trim boards or packs.'});return;}
    const timer=setTimeout(()=>void(async()=>{
      try{
        const current=await client.getCommerce();
        if(current.runId!==runId)throw new Error('Session changed');
        const result=await client.priceQuote(runId,current.revision,configuration,quantities,fulfillment);
        if(active){
          const pricing=result.success?result.pricing:null;
          setCalculation({key,pricing,message:result.message,previousTotal:lastTotal.current});
          if(pricing)lastTotal.current=pricing.total;
        }
      }catch{if(active)setCalculation({key,pricing:null,message:'Pricing could not be calculated. Reopen Design & quote to try again.'});}
    })(),150);
    return ()=>{active=false;clearTimeout(timer);};
  },[key,runId]);
  const priced=calculation?.key===key?calculation:undefined;
  const delta=priced?.pricing&&priced.previousTotal!==undefined?Math.round((priced.pricing.total-priced.previousTotal)*100)/100:null;
  async function loadExample(){
    if(busy||!canLoadShowroom)return;
    setBusy('preset');setPresetMessage('');
    try{
      const applied=await loadShowroom();
      if(!mounted.current)return;
      if(applied){
        setQuantities({siding:40,trim:10,fasteners:4});setFulfillment('pickup');setProject('Showroom refresh');
        setPresetMessage('Showroom example loaded. Review the design and price, then save when ready.');
      }else setPresetMessage('The example could not be applied. Your previous quote inputs are retained.');
    }catch{if(mounted.current)setPresetMessage('The example could not be loaded. Try again or reopen the configurator.');}
    finally{if(mounted.current)setBusy(null);}
  }
  async function save(){
    if(busy||!priced?.pricing||unapplied)return;
    setBusy('saving');setMessage('');
    try{
      const current=await client.getCommerce();
      if(current.runId!==runId)throw new Error('Session changed');
      const result=await client.saveQuote(runId,current.revision,requestId.current,project,configuration,quantities,fulfillment);
      if(result.success && result.quote) window.dispatchEvent(new Event('northwoods:quote-saved'));
      if(mounted.current){setMessage(result.message);if(result.success)setSaved(result.quote);}
    }catch{if(mounted.current)setMessage('The quote could not be saved. Reopen Design & quote and try again.');}
    finally{if(mounted.current)setBusy(null);}
  }
  return <section className="panel quote-builder" aria-label="Quote builder"><div className="quote-builder-heading"><span className="eyebrow">YOUR SAMPLE QUOTE</span><div className="talking-point-heading"><h2>See your design priced</h2><TalkingPoint compact label="sample pricing" text={unapplied?"Apply the proposed choices to update the accepted design and its sample price before saving.":priced?.pricing?`The accepted design is priced at ${money(priced.pricing.total)} before tax.${delta!==null&&delta!==0?` That is ${money(Math.abs(delta))} ${delta<0?'less':'more'} than the previous calculated total.`:" The itemized breakdown helps the dealer understand the sample estimate."}`:"The accepted design feeds an itemized sample quote, so the dealer can compare product choices and their price."}/></div><p>Calculated from the accepted configuration.</p><div className="quote-live-total"><strong data-testid="quote-live-total">{priced?.pricing?money(priced.pricing.total):'—'}</strong><span>Demo total before tax</span></div><div className="quote-change-slot" role="status" aria-live="polite" aria-atomic="true">{delta!==null&&!unapplied&&busy!=='preset'&&<div className={`quote-price-change ${delta<0?'is-lower':''}`} data-testid="quote-price-change"><strong>{delta===0?'Sample total unchanged':`Sample total ${delta<0?'decreased':'increased'} by ${money(Math.abs(delta))}`}</strong><span>vs. previous calculated total of {money(priced!.previousTotal!)} · before tax</span></div>}</div><span className="sample-price-label">Fictional pricing · USD</span></div>
    <div className="quote-builder-body"><div className="showroom-example"><button type="button" disabled={!!busy||!canLoadShowroom} onClick={()=>void loadExample()}>{busy==='preset'?'Loading example…':'Load showroom example'}</button><p>Sets Graphite lap siding, wide trim, 40 siding units, 10 trim boards, 4 packs and pickup.</p><p role="status">{presetMessage}</p></div><label>Project name<input maxLength={60} value={project} onChange={e=>setProject(e.target.value)} disabled={!!busy}/></label>
      <div className="quote-quantity-fields">{([['siding','Siding quantity'],['trim','Trim quantity'],['fasteners','Fastener pack quantity']] as const).map(([field,label])=><label key={field}>{label}<input type="number" min={field==='siding'?1:0} max={500} step={1} value={quantities[field]} disabled={!!busy} onChange={e=>setQuantities(q=>({...q,[field]:Number(e.target.value)}))}/></label>)}</div>
      <label>Fulfillment<select value={fulfillment} disabled={!!busy} onChange={e=>setFulfillment(e.target.value)}><option value="delivery">Sample delivery · $85.00</option><option value="pickup">Pickup · $0.00</option></select></label>
      {priced?.pricing?<><PriceBreakdown pricing={priced.pricing} unapplied={unapplied}/><details className="quote-itemization"><summary>Itemized product prices</summary><ul className="quote-preview-lines">{priced.pricing.lines.map(line=><li key={line.sku} className={(line.sku.startsWith('DEMO-TRIM')?'trim':line.sku==='DEMO-FASTENER'?'fasteners':'siding')===selected?'is-selected':''}><div><strong>{line.description}</strong><span>{line.quantity} × {money(line.unitPrice)} / {line.unit}</span></div><strong>{money(line.lineTotal)}</strong></li>)}</ul></details><QuoteTotals pricing={priced.pricing}/></>:<p className="quote-calculation-message" role="status">{priced?.message||'Calculating sample pricing…'}</p>}
      <p className="quote-volume-note">Sample offer: 40+ siding units receive 5% off merchandise. Quantities do not resize the illustration.</p>
      {unapplied&&<p className="quote-unapplied" role="status">Apply your configuration choices to update the preview and quote before saving.</p>}
      {saved?<div className="quote-saved" role="status"><strong>{saved.id} saved</strong><p>{money(saved.pricing.total)} before tax · {saved.project}</p><a className="button primary" href={`#/quotes/${saved.id}`}>Review quote & create order →</a><a className="quote-compare-link" href="#/quotes/compare">Compare saved designs →</a></div>:<button className="primary quote-save" onClick={()=>void save()} disabled={!!busy||!priced?.pricing||unapplied||!project.trim()}>{busy==='saving'?'Saving quote…':'Save demo quote'}</button>}
      {!saved&&message&&<p role="status" className="quote-message">{message}</p>}
      <details className="quote-price-notes"><summary>How the sample pricing works</summary><p>Panel: $45 per panel. Lap: $18 per piece. Graphite adds $4 and White adds $2 per siding unit. Standard trim: $12 per board; Wide: $18. Generic fastener packs: $24.50.</p><p>Invented demonstration prices and discount rules, not Wausau or manufacturer pricing. No real inventory, tax, payment or delivery commitment. Price book SAMPLE-USD-2026-01. Reset or reload clears quotes.</p></details>
    </div></section>;
}
export function CommerceView({data,quoteId,compareOnly=false}:{data:CommerceWorkspace;quoteId?:string;compareOnly?:boolean}){
  const [workspace,setWorkspace]=useState(data),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const [approvalBusy,setApprovalBusy]=useState(false);
  const mounted=useRef(true);useEffect(()=>()=>{mounted.current=false;},[]);
  const quote=quoteId?workspace.quotes.find(q=>q.id===quoteId):null;
  const quotePanel=useRef<HTMLElement>(null),quoteHeading=useRef<HTMLHeadingElement>(null);
  function revealQuote(){
    quotePanel.current?.scrollIntoView({block:'start',behavior:'instant'});
    quoteHeading.current?.focus({preventScroll:true});
  }
  useLayoutEffect(()=>{if(quoteId)revealQuote();},[quoteId]);
  async function submit(){
    if(!quote||busy)return;setBusy(true);setMessage('');
    try{
      const current=await client.getCommerce();if(current.runId!==data.runId)throw new Error('Session changed');
      const result=await client.submitQuote(current.runId,current.revision,quote.id);
      const updated=await client.getCommerce();
      if(mounted.current){setMessage(result.message);setWorkspace(updated);}
    }catch{if(mounted.current)setMessage('The demo order could not be created. Reopen the saved quote and try again.');}
    finally{if(mounted.current)setBusy(false);}
  }
  return <div className={`commerce-workspace ${quoteId?'has-selected-quote':''} ${compareOnly?'has-comparison-focus':''}`}>
    <section className="commerce-hero"><div><span className="eyebrow">DESIGN · QUOTE · ORDER</span><h2>A clearer path from product choice to order.</h2><p>Explore siding in 3D, understand the sample price, and carry the same selections into a simulated order.</p>{workspace.canCreate?<a className="button primary" href="#/orders/DEMO-1042/products/quote">Start a quote in 3D →</a>:<p className="commerce-access">Quote creation is available to the {workspace.dealerName} dealer persona. Existing quotes follow the current account scope.</p>}</div><div className="commerce-hero-steps"><article><span>01</span><div><strong>See the product</strong><p>Profile, color and trim in one preview.</p></div></article><article><span>02</span><div><strong>Understand the price</strong><p>Line items, quantities and sample discounts.</p></div></article><article><span>03</span><div><strong>Keep the details together</strong><p>Review, confirm and open the new order.</p></div></article></div></section>
    <div className="commerce-session-label"><strong>This demo session</strong><span>Fictional USD pricing · Quotes clear on reset or reload</span></div>
    <div className="talking-point-heading talking-point-section-label"><h2>Quote activity</h2><TalkingPoint compact label="quote activity" text={talkingPoints.conversion}/></div>
    <section className="commerce-metrics" aria-label="Quote activity"><article><span>Saved quotes</span><strong data-testid="commerce-quote-count">{workspace.quoteCount}</strong><p>Unique saved quotes in your account scope.</p></article><article><span>Quoted value</span><strong data-testid="commerce-quoted-value">{money(workspace.quotedValue)}</strong><p>Sample totals before tax, including converted quotes.</p></article><article><span>Simulated orders</span><strong data-testid="commerce-order-count">{workspace.orderCount}</strong><p>One order per converted quote.</p></article><article><span>Quote conversion</span><strong data-testid="commerce-conversion">{workspace.conversionPercent===null?'Not measured':`${workspace.conversionPercent}%`}</strong><p>Converted quotes ÷ saved quotes. Session activity, not sales performance.</p></article></section>
    {quoteId&&!quote&&<section ref={quotePanel} className="panel empty"><h2 ref={quoteHeading} tabIndex={-1}>Quote unavailable</h2><p>This quote is not available to this account in the current session. Reset or reload clears saved quotes.</p><a href="#/quotes">Return to Design & quote</a></section>}
    {quote&&<section ref={quotePanel} className="panel quote-review" aria-label="Saved quote review"><div className="quote-review-heading"><div><span className="eyebrow">{quote.id} · SAMPLE QUOTE</span><div className="talking-point-heading"><h2 ref={quoteHeading} tabIndex={-1}>{quote.project}</h2><TalkingPoint compact label="saved quote" text={talkingPoints.quote}/></div><p>Saved {time(quote.createdAt)} · {quote.accountId}</p></div><span className={`badge ${quote.orderId?'shipped':'unchecked'}`}>{quote.orderId?'Converted to demo order':quote.approval?approvalLabel(quote.approval.status):'Ready for review'}</span></div><CommerceSteps stage={quote.orderId?3:2}/>
      <ApprovalPanel key={quote.id} quote={quote} workspace={workspace} onBusy={setApprovalBusy} changed={async()=>{const latest=await client.getCommerce();if(mounted.current)setWorkspace(latest);}}/>
      <div className="quote-review-grid"><div><figure className="quote-design" data-testid="quote-design" data-profile={quote.pricing.configuration.profile} data-finish={quote.pricing.configuration.finish} data-trim={quote.pricing.configuration.trim}><div className="quote-design-image"><FacadeIllustration configuration={quote.pricing.configuration} color={workspace.finishes.find(f=>f.id===quote.pricing.configuration.finish)?.color??'#b5a28a'} label={`Saved design: ${quote.pricing.configuration.profile} siding, ${quote.pricing.configuration.finish}, ${quote.pricing.configuration.trim} demo trim`}/></div><figcaption><span className="eyebrow">YOUR SAVED DESIGN</span><strong>{quote.pricing.configuration.profile==='lap'?'Lap Siding':'Panel Siding'}</strong><span>{workspace.finishes.find(f=>f.id===quote.pricing.configuration.finish)?.label} · {quote.pricing.configuration.trim==='wide'?'Wide':'Standard'} demo trim</span><small>Illustration of the saved configuration · approximate color, not to scale.</small></figcaption></figure><div className="quote-review-table-wrap"><table className="quote-review-table"><caption>Accepted products and sample prices</caption><thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Line total</th></tr></thead><tbody>{quote.pricing.lines.map(l=><tr key={l.sku}><td><strong>{l.description}</strong><span>{l.sku} · sample SKU</span></td><td>{l.quantity} {l.unit}{l.quantity===1?'':'s'}</td><td>{money(l.unitPrice)}</td><td>{money(l.lineTotal)}</td></tr>)}</tbody></table></div><div className="quote-review-details"><strong>Fulfillment</strong><p>{quote.pricing.fulfillment==='delivery'?'Sample delivery · no address, stock or delivery slot reserved.':'Sample pickup · no stock or collection slot reserved.'}</p><strong>Price source</strong><p>{quote.pricing.priceBook} · fictional demonstration prices. Tax excluded.</p></div></div>
        <aside><QuoteTotals pricing={quote.pricing}/>{quote.orderId?<div className="quote-order-confirmation" role="status"><strong>Order {quote.orderId} created</strong><p>The accepted quote became a separate Processing order. Nothing has shipped yet.</p><a className="button primary" href={`#/orders/${quote.orderId}`}>Open simulated order →</a></div>:<><p className="quote-confirm-copy">Create a separate order from these saved line items and quantities. The original sample order remains unchanged.</p><button className="primary quote-submit" disabled={busy||approvalBusy||!workspace.canCreate||!!(quote.approval&&quote.approval.status!=='approved')} onClick={()=>void submit()}>{busy?'Creating order…':'Create simulated order'}</button></>}<p className="quote-review-message" role="status">{message}</p></aside></div>
      <div className="quote-review-footer"><p>Independent demo · no payment, inventory reservation or external submission.</p><button onClick={()=>window.print()}>Print quote</button></div>
    </section>}
    {!quoteId&&<DesignComparison key={`${workspace.runId}:${workspace.personaId}`} workspace={workspace}/> }
    <section className="panel quote-list"><div className="section-heading"><div><h2>Your saved quotes</h2><p>Review an accepted design or continue to its simulated order.</p></div><span className="badge">{workspace.quoteCount} saved</span></div>{workspace.quotes.length?<ul>{workspace.quotes.map(q=><li key={q.id}><div><a href={`#/quotes/${q.id}`} onClick={event=>{if(q.id===quoteId&&event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){event.preventDefault();revealQuote();}}}>{q.id} · {q.project}</a><p>{q.pricing.configuration.profile==='panel'?'Panel Siding':'Lap Siding'} · {q.pricing.configuration.finish} · {q.pricing.quantities.siding} siding units</p></div><div><strong>{money(q.pricing.total)}</strong><span>{q.orderId?`Order ${q.orderId}`:q.approval?approvalLabel(q.approval.status):'Ready for review'}</span></div></li>)}</ul>:<div className="quote-empty"><strong>Your next project starts here.</strong><p>Choose a design, calculate a sample price, and save your first quote to populate this workspace.</p></div>}</section>
    <details className="panel commerce-help"><summary>How to present this workflow</summary><ol><li>Start in 3D. Choose Lap Siding, Graphite and Wide demo width, then apply the configuration.</li><li>Change siding quantity to 40 to demonstrate the sample volume discount. Compare delivery and pickup.</li><li>Save the quote, review its line items and create a simulated order.</li><li>Open the new order to verify its quantities, then return here to see quote conversion update.</li></ol><p>For a support scenario, save a quote, simulate an order-source outage in Presenter tools and attempt to create the order. The quote remains saved. Restore the source and retry; only one order is created.</p><p>The existing <a href="#/orders/DEMO-1042/tracking">delivery example</a> demonstrates a different, seeded shipment. Newly created orders have no assigned shipment.</p></details>
  </div>;
}

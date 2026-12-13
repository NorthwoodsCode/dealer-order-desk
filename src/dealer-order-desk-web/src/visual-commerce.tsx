import {useState} from 'react';
import type {CommerceWorkspace,DemoQuote,QuotePricing} from './client';
import {FacadeIllustration} from './facade-illustration';
import './visual-experience.css';

const money=(n:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
const title=(text:string)=>text.charAt(0).toUpperCase()+text.slice(1);

export function PriceBreakdown({pricing,unapplied=false}:{pricing:QuotePricing;unapplied?:boolean}){
  const [selection,setSelection]=useState('total');
  let running=0;
  const rows=pricing.lines.map(line=>{
    const start=running;running+=line.lineTotal;
    return {id:line.sku,label:line.sku.startsWith('DEMO-TRIM')?'Trim':line.sku==='DEMO-FASTENER'?'Fasteners':'Siding',start,end:running,amount:line.lineTotal,kind:'material',detail:`${line.quantity} × ${money(line.unitPrice)} per ${line.unit}. ${line.description}.`};
  });
  rows.push({id:'discount',label:'Discount',start:pricing.subtotal-pricing.discount,end:pricing.subtotal,amount:-pricing.discount,kind:'discount',detail:pricing.discount?'The sample 5% volume discount applies to merchandise at 40 or more siding units.':'No sample volume discount at this quantity.'});
  rows.push({id:'freight',label:pricing.fulfillment==='delivery'?'Delivery':'Pickup',start:pricing.subtotal-pricing.discount,end:pricing.total,amount:pricing.freight,kind:'freight',detail:pricing.fulfillment==='delivery'?'Fictional delivery fee. No delivery slot is reserved.':'Sample pickup has no freight charge. No collection slot is reserved.'});
  rows.push({id:'total',label:'Before tax',start:0,end:pricing.total,amount:pricing.total,kind:'total',detail:`${money(pricing.subtotal)} merchandise − ${money(pricing.discount)} discount + ${money(pricing.freight)} fulfillment = ${money(pricing.total)}. Tax is not calculated.`});
  const max=Math.max(pricing.subtotal,pricing.total,1),active=rows.find(r=>r.id===selection)??rows[rows.length-1];
  return <section className="price-breakdown" aria-label="Interactive price breakdown" data-testid="price-breakdown">
    <div className="visual-section-heading"><div><span className="eyebrow">FOLLOW THE PRICE</span><h3>How your total adds up</h3></div><span className="visual-unit">USD</span></div>
    <p className="visual-caption">{unapplied?'Last accepted design · apply your choices to update this breakdown.':'Select a step to see the calculation.'}</p>
    <div className="waterfall" role="group" aria-label="Price calculation steps">
      {rows.map(r=><button key={r.id} className={`waterfall-row ${r.kind}`} aria-pressed={active.id===r.id} onClick={()=>setSelection(r.id)} data-testid={`price-step-${r.id}`}>
        <span className="waterfall-label">{r.label}</span><span className="waterfall-track" aria-hidden="true"><span className="waterfall-bar" style={{left:`${100*r.start/max}%`,width:`${100*(r.end-r.start)/max}%`}}/>{r.amount===0&&<span className="waterfall-zero" style={{left:`${Math.min(99,100*r.start/max)}%`}}/>}</span>
        <strong>{r.amount<0?'−':''}{money(Math.abs(r.amount))}</strong>
      </button>)}
    </div>
    <p className="waterfall-explanation" role="status" aria-live="polite"><strong>{active.label}: </strong>{active.detail}</p>
  </section>;
}

export function DesignComparison({workspace}:{workspace:CommerceWorkspace}){
  const quotes=workspace.quotes;
  const [ids,setIds]=useState<[string,string]>(()=>[quotes[0]?.id??'',quotes[1]?.id??'']);
  const [differencesOnly,setDifferencesOnly]=useState(false);
  const a=quotes.find(q=>q.id===ids[0])??quotes[0],b=quotes.find(q=>q.id===ids[1]&&q.id!==a?.id)??quotes.find(q=>q.id!==a?.id);
  const selected=[a,b];
  const fields:{label:string;get:(q:DemoQuote)=>string}[]=[
    {label:'Siding profile',get:q=>`${title(q.pricing.configuration.profile)} siding`},
    {label:'Color',get:q=>title(q.pricing.configuration.finish)},
    {label:'Demo trim',get:q=>title(q.pricing.configuration.trim)},
    {label:'Siding quantity',get:q=>String(q.pricing.quantities.siding)},
    {label:'Trim boards',get:q=>String(q.pricing.quantities.trim)},
    {label:'Fastener packs',get:q=>String(q.pricing.quantities.fasteners)},
    {label:'Fulfillment',get:q=>title(q.pricing.fulfillment)},
    {label:'Volume discount',get:q=>money(q.pricing.discount)},
    {label:'Price book',get:q=>q.pricing.priceBook}
  ];
  const different=fields.filter(f=>a&&b&&f.get(a)!==f.get(b));
  const delta=a&&b?Math.round((b.pricing.total-a.pricing.total)*100)/100:0;
  return <section className="panel design-comparison" aria-labelledby="design-comparison-heading" id="design-comparison">
    <div className="comparison-heading"><div><span className="eyebrow">EXPLORE THE TRADEOFFS</span><h2 id="design-comparison-heading">Compare saved designs</h2><p>Two accepted quotes. One consistent view.</p></div><span className="badge">{quotes.length} saved</span></div>
    {quotes.length<2?<div className="comparison-empty"><FacadeIllustration configuration={a?.pricing.configuration??{profile:'lap',finish:'sand',trim:'wide'}} color={workspace.finishes.find(f=>f.id===a?.pricing.configuration.finish)?.color??'#b5a28a'} label={a?'First saved design; a second quote is needed for comparison':'Illustrative house exterior; no saved comparison yet'}/><div><h3>{a?'Your first option is ready.':'See the difference before deciding.'}</h3><p>Save {a?'one more quote':'two quotes'} from the configurator to compare appearance, quantities and sample prices. Each saved design keeps its own accepted configuration.</p>{workspace.canCreate&&<a className="button" href="#/orders/DEMO-1042/products/quote">{a?'Create another option':'Configure your first option'} →</a>}</div></div>:<>
      <div className="comparison-designs">{selected.map((q,index)=><article key={index} className="comparison-design" data-testid={`comparison-${index?'b':'a'}`} data-finish={q!.pricing.configuration.finish}>
        <div className="comparison-select"><span className="option-letter">{index?'B':'A'}</span><label>Design {index?'B':'A'}<select value={q!.id} onChange={e=>setIds(previous=>index?[previous[0],e.target.value]:[e.target.value,previous[1]])}>{quotes.map(option=><option key={option.id} value={option.id} disabled={option.id===selected[index?0:1]?.id}>{option.id} · {option.project}</option>)}</select></label></div>
        <FacadeIllustration configuration={q!.pricing.configuration} color={workspace.finishes.find(f=>f.id===q!.pricing.configuration.finish)?.color??'#b5a28a'} label={`Design ${index?'B':'A'}: ${q!.pricing.configuration.finish} ${q!.pricing.configuration.profile} siding, ${q!.pricing.configuration.trim} demo trim`}/>
        <div className="comparison-design-caption"><div><strong>{q!.project}</strong><span>{q!.id} · {q!.accountId}</span></div><div><strong>{money(q!.pricing.total)}</strong><span>sample total before tax</span></div></div>
        <a className="comparison-review" href={`#/quotes/${q!.id}`}>Review design {index?'B':'A'} →</a>
      </article>)}</div>
      <div className="comparison-result" role="status"><div><span className="eyebrow">PRICE DIFFERENCE · B VS. A</span><strong>{delta===0?'Same sample total':`${money(Math.abs(delta))} ${delta<0?'less':'more'}`}</strong><p>{different.length} differing {different.length===1?'choice':'choices'} · prices include each quote’s quantities and fulfillment.</p></div><label className="visual-checkbox"><input type="checkbox" checked={differencesOnly} onChange={e=>setDifferencesOnly(e.target.checked)}/>Show differences only</label></div>
      <div className="comparison-rows" role="table" aria-label="Design option differences"><div role="row" className="comparison-row comparison-row-head"><span role="columnheader">Choice</span><strong role="columnheader">Design A</strong><strong role="columnheader">Design B</strong></div>{(differencesOnly?different:fields).map(f=><div role="row" key={f.label} className={`comparison-row ${f.get(a!)!==f.get(b!)?'is-different':''}`}><span role="rowheader">{f.label}</span><span role="cell">{f.get(a!)}</span><span role="cell">{f.get(b!)}</span></div>)}</div>
      {differencesOnly&&!different.length&&<p className="comparison-no-difference">These saved quotes have the same design, quantities, fulfillment and price book.</p>}
    </>}
    <p className="comparison-boundary">Illustrative exterior · approximate colors · same front elevation for both options. Comparing does not change a quote, request approval or create an order.</p>
  </section>;
}

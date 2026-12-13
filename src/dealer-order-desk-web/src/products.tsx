import {Component,useCallback,useEffect,useRef,useState,type ComponentType,type ReactNode} from 'react';
import {client,type ProductConfiguration,type ProductExplorer} from './client';
import type {SceneProps} from './product-scene';
import {time} from './time';
import {ProductIllustration} from './product-illustration';
import {FacadeIllustration} from './facade-illustration';
import './visual-experience.css';
import {QuoteBuilder,CommerceSteps} from './commerce';
import {TalkingPoint,talkingPoints} from './talking-point';

class SceneBoundary extends Component<{children:ReactNode;failed:()=>void},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.failed();}
  render(){return this.state.failed?null:this.props.children;}
}
export function ProductExplorerView({data,openedAt,quoteMode=false}:{data:ProductExplorer;openedAt:number;quoteMode?:boolean}){
  const [selected,setSelected]=useState('siding');
  const [view,setView]=useState<'house'|'assembly'>('house');
  const [mode,setMode]=useState<'order'|'draft'|'quote'>(quoteMode?'quote':'order');
  const [draft,setDraft]=useState<ProductConfiguration|null>(data.draft);
  const [proposed,setProposed]=useState<ProductConfiguration>(data.draft??data.baseConfiguration);
  const [validation,setValidation]=useState('');
  const [accepted,setAccepted]=useState<boolean>();
  const [busy,setBusy]=useState(false);
  const [Scene,setScene]=useState<ComponentType<SceneProps>>();
  const [renderState,setRenderState]=useState<'loading'|'ready'|'fallback'>('loading');
  const [measurement,setMeasurement]=useState('');
  const [answer,setAnswer]=useState<boolean>();
  const [feedbackBusy,setFeedbackBusy]=useState(false);
  const [feedbackMessage,setFeedbackMessage]=useState('');
  const [command,setCommand]=useState({id:0,action:'reset'});
  const attempt=useRef<string|undefined>(undefined);
  const report=useRef<(outcome:'ready'|'failed'|'context_lost',reason?:string)=>void>(()=>{});
  const mounted=useRef(true);
  const {runId,revision}=data.detail;
  useEffect(()=>{
    let active=true,outcome='pending',timeout:number|undefined;
    mounted.current=true;
    const id=crypto.randomUUID();
    const send=(action:string,reason='')=>client.recordPreview(runId,revision,id,action,performance.now()-openedAt,reason)
      .catch(()=>{if(active)setMeasurement('Some preview measurements could not be recorded.');});
    report.current=(next,reason='')=>{
      if(!active)return;
      if(next==='context_lost' && outcome==='ready'){void send('context_lost');setRenderState('fallback');return;}
      if(outcome!=='pending')return;
      if(next==='context_lost'){next='failed';reason='render_failed';}
      outcome=next;window.clearTimeout(timeout);
      void send(next,reason);setRenderState(next==='ready'?'ready':'fallback');
    };
    void client.beginPreview(runId,revision,data.detail.order!.orderId,id).then(()=>{
      attempt.current=id;
      if(!active){void send('interrupted','navigation');return;}
      timeout=window.setTimeout(()=>report.current('failed','timeout'),15000);
      let supported=false;
      try{const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2');supported=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();}catch{/* Use the accessible static view. */}
      if(!supported){report.current('failed','renderer_unavailable');return;}
      void import('./product-scene').then(module=>{if(active && outcome==='pending')setScene(()=>module.default);}).catch(()=>report.current('failed','scene_load_failed'));
    }).catch(()=>{if(active){setMeasurement('Preview measurements are unavailable for this session. Reopen the explorer or reset the demo.');setRenderState('fallback');}});
    return ()=>{active=false;mounted.current=false;window.clearTimeout(timeout);if(attempt.current && outcome==='pending')void send('interrupted','navigation');};
  },[data,runId,revision,openedAt]);
  const onReady=useCallback(()=>report.current('ready'),[]);
  const onFailure=useCallback(()=>report.current('context_lost','render_failed'),[]);
  const onError=useCallback(()=>report.current('context_lost','render_failed'),[]);
  const configuration=mode!=='order' && draft?draft:data.baseConfiguration;
  const color=data.finishes.find(f=>f.id===configuration.finish)!.color;
  const component=data.components.find(c=>c.id===selected)!;
  const label=(kind:'profiles'|'finishes'|'trims',id:string)=>data[kind].find(o=>o.id===id)?.label??id;
  const changed=JSON.stringify(proposed)!==JSON.stringify(draft??data.baseConfiguration);
  async function validate(candidate=proposed):Promise<boolean>{
    if(!attempt.current || busy)return false;
    setBusy(true);setValidation('');
    try{
      const result=await client.validateConfiguration(runId,revision,attempt.current,crypto.randomUUID(),candidate);
      if(!mounted.current)return false;
      setAccepted(result.accepted);setValidation(result.message);
      if(result.accepted && result.configuration){setDraft(result.configuration);return true;}
      return false;
    }catch{if(mounted.current){setAccepted(false);setValidation('The draft could not be validated. Try again or reopen the explorer.');}return false;}
    finally{if(mounted.current)setBusy(false);}
  }
  async function loadShowroom(){
    const preset={profile:'lap',finish:'graphite',trim:'wide'};
    const applied=await validate(preset);
    if(applied){setProposed(preset);setSelected('siding');move('angled');}
    return applied;
  }
  function chooseFinish(finish:string){setProposed(p=>({...p,finish}));setValidation('');setAccepted(undefined);}
  async function feedback(helpful:boolean){
    if(!attempt.current)return;
    setFeedbackBusy(true);
    try{const saved=await client.recordPreview(runId,revision,attempt.current,'feedback',0,'',helpful);
      if(mounted.current){if(saved)setAnswer(helpful);setFeedbackMessage(saved?'Response recorded for this preview.':'This session changed. Reopen the explorer to respond.');}}
    catch{if(mounted.current)setFeedbackMessage('The response could not be recorded. Try again.');}
    finally{if(mounted.current)setFeedbackBusy(false);}
  }
  const move=(action:string)=>setCommand(c=>({id:c.id+1,action}));
  const configurationForm=(<section className="panel product-config" aria-label="Configuration sandbox"><div><span className="eyebrow">EXPLORE A SEPARATE DEMO DRAFT</span><div className="talking-point-heading"><h2>{mode==='quote'?'Configure your sample project':'Try a different combination'}</h2><TalkingPoint compact label="configuration choices" text={talkingPoints.configuration}/></div><p>Product and color names follow the linked catalog. Widths and compatibility below belong to this illustrative scene. Your placed order stays separate.</p></div><form onSubmit={e=>{e.preventDefault();void validate();}}><div className="product-config-fields">{[['profile','profiles','Siding profile'],['finish','finishes','Color name'],['trim','trims','Illustrative trim width']].map(([field,options,name])=><label key={field}>{name}<select value={proposed[field as keyof ProductConfiguration]} disabled={busy} onChange={e=>{setProposed(p=>({...p,[field]:e.target.value}));setValidation('');setAccepted(undefined);}}>{data[options as 'profiles'|'finishes'|'trims'].map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label>)}</div><fieldset className="product-swatches"><legend>Color swatches <span>· approximate</span></legend><div>{data.finishes.map(f=><button key={f.id} type="button" aria-label={`Choose ${f.label} color`} aria-pressed={proposed.finish===f.id} disabled={busy} onClick={()=>chooseFinish(f.id)}><span className="product-swatch-chip" style={{backgroundColor:f.color}} aria-hidden="true"/><span>{f.label}</span><span className="product-swatch-check" aria-hidden="true">{proposed.finish===f.id?'✓':''}</span></button>)}</div></fieldset><p className="product-demo-rule"><strong>Demo rule:</strong> the lap preview requires Wide demo width. This demonstrates validation; it is not a Diamond Kote compatibility or installation rule.</p><div className="product-config-submit"><button className="primary" disabled={busy||!attempt.current}>{busy?'Validating…':mode==='quote'?'Apply design & update price':'Validate & preview'}</button><span>{changed?'Unapplied choices · preview shows the last accepted configuration.':draft?'Accepted draft retained for this browser session.':'Submit these choices to create a demo draft.'}</span></div><p className={accepted?'config-accepted':'config-message'} role="status">{validation}</p></form></section>);
  return <div className={`product-explorer ${mode==='quote'?'product-quote-mode':''}`}>

    {mode!=='quote'&&<div className={`product-order-status ${data.detail.outcome==='cached'?'is-cached':''}`} role="status"><strong>{data.detail.outcome==='cached'?'Showing saved order information':'Order quantities verified'}</strong><span>Last verified {time(data.detail.lastVerifiedAt)}</span>{data.detail.outcome==='cached'&&<p>The order source could not answer the latest check. The preview uses the saved quantities; changing its appearance does not verify the order. {data.detail.supportReference&&<a href={`#/support/requests/${data.detail.supportReference}`}>View source-check reference →</a>}</p>}</div>}
    {mode==='quote'&&<CommerceSteps stage={2}/>}
    <div className="product-mode" role="group" aria-label="Product explorer mode"><button aria-pressed={mode==='order'} className={mode==='order'?'primary':''} onClick={()=>setMode('order')}>Explore order products</button><button aria-pressed={mode==='draft'} className={mode==='draft'?'primary':''} onClick={()=>setMode('draft')}>Explore configuration</button><button aria-pressed={mode==='quote'} className={mode==='quote'?'primary':''} onClick={()=>setMode('quote')}>Build a quote</button><a href="#product-help" onClick={e=>{e.preventDefault();(document.getElementById('product-help') as HTMLDetailsElement).open=true;document.getElementById('product-help')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}}>How to use this view</a></div>
    <div className="product-layout">
      <section className="panel product-stage-panel" aria-label="Product preview">
        <div className="product-stage-heading"><div className="talking-point-heading"><TalkingPoint compact label="product preview" text={renderState==='fallback'?talkingPoints.fallback:talkingPoints.preview}/><span className="eyebrow">{mode==='quote'?'YOUR PRICED DESIGN':mode==='order'?'ORDER PRODUCT ILLUSTRATION':draft?'ACCEPTED DEMO DRAFT':'BASE ILLUSTRATION · NO ACCEPTED DRAFT'}</span></div><span className={`render-state ${renderState}`} data-testid="preview-render-state">{renderState==='ready'?'Interactive 3D':renderState==='fallback'?'Static preview':'Opening 3D…'}</span></div>
        <div className="exterior-view-toggle"><span>ILLUSTRATIVE PREVIEW</span><div role="group" aria-label="Preview setting"><button aria-pressed={view==='house'} onClick={()=>{setView('house');move('angled');}}>House exterior</button><button aria-pressed={view==='assembly'} onClick={()=>{setView('assembly');move('angled');}}>Product assembly</button></div></div>
        <div className="product-stage" data-view={view} data-testid="product-stage" data-profile={configuration.profile} data-finish={configuration.finish} data-trim={configuration.trim}>
          {renderState!=='fallback'&&Scene?<SceneBoundary failed={onError}><Scene view={view} configuration={configuration} color={color} selected={selected} onSelect={setSelected} command={command} onReady={onReady} onFailure={onFailure}/></SceneBoundary>:view==='house'?<FacadeIllustration configuration={configuration} color={color}/>:<ProductIllustration configuration={configuration} color={color} selected={selected}/>}
          {renderState==='loading'&&<div className="preview-loading" role="status"><span className="spinner"/>Preparing your interactive preview</div>}
        </div>
        <div className="product-camera-presets" role="group" aria-label="Camera presets">{[['front','Front view'],['angled','Angled view'],['detail','Detail view']].map(([action,name])=><button key={action} disabled={renderState!=='ready'} onClick={()=>move(action)}>{name}</button>)}</div>
        <details className="product-camera-more"><summary>More camera controls</summary><div className="product-camera" role="group" aria-label="3D view controls">{[['left','Rotate left'],['right','Rotate right'],['up','Tilt up'],['down','Tilt down'],['in','Zoom in'],['out','Zoom out'],['reset','Reset view']].map(([action,name])=><button key={action} disabled={renderState!=='ready'} onClick={()=>move(action)}>{name}</button>)}</div></details>
        <p className="product-caption">{renderState==='ready'?'Drag to rotate; scroll or pinch to zoom. Use the buttons for keyboard control.':renderState==='fallback'?'Interactive rendering is unavailable. Component selection, quantities and configuration remain available below.':'The static illustration stays visible while the scene opens.'}</p>
        {mode==='quote'&&configurationForm}
        <div className="product-component-tabs" role="group" aria-label="Select a product component">{data.components.map(c=><button key={c.id} aria-pressed={selected===c.id} onClick={()=>setSelected(c.id)}><span className={`component-dot ${c.id}`}/>{c.id==='siding'?'Siding':c.id==='trim'?'Trim':'Fastener pack'}</button>)}</div>
        <p className="product-scale-note">Independent demo · fictional order and sample SKUs. Geometry, layout and color swatches are illustrative. The house and assembly do not show quantities, installation instructions or a color-match guarantee.</p>
      </section>
      {mode==='quote'?<QuoteBuilder configuration={configuration} runId={runId} unapplied={changed||busy} selected={selected} loadShowroom={loadShowroom} canLoadShowroom={!busy&&!!attempt.current}/>:<section className="panel product-component-detail" aria-label="Selected product component" aria-live="polite">
        <span className="eyebrow">LINKED ORDER COMPONENT</span><h2>{component.productName}</h2><p>{component.description}</p><span className="sample-sku">Sample SKU · {component.line.sku}</span>
        <dl className="product-quantities"><div><dt>Ordered</dt><dd>{component.line.ordered}</dd></div><div><dt>Shipped</dt><dd>{component.line.shipped}</dd></div><div className={component.line.remaining?'quantity-remaining':''}><dt>Remaining</dt><dd>{component.line.remaining}</dd></div></dl>
        <p>{component.line.remaining?`${component.line.remaining} remain unshipped. Exploring a configuration does not change these quantities.`:'All quantities on this sample line are shipped.'}</p>
        {component.sourceUrl&&<a className="product-source" href={component.sourceUrl} target="_blank" rel="noreferrer">Manufacturer product information ↗</a>}
        <div className="product-spec" data-testid="accepted-spec"><strong>{mode==='draft'?'Current preview specification':'Illustrative product appearance'}</strong><dl><dt>Profile</dt><dd>{label('profiles',configuration.profile)}</dd><dt>Color name</dt><dd>{label('finishes',configuration.finish)} · approximate swatch</dd><dt>Trim</dt><dd>{label('trims',configuration.trim)}</dd></dl></div>
        <a href={`#/orders/${data.detail.order!.orderId}`}>Return to the full order →</a>
      </section>}
    </div>
    {mode==='draft'&&configurationForm}
    <section className="panel product-feedback" aria-label="3D preview feedback"><div><h2>Did the 3D view help you understand the product?</h2><p>Optional feedback · one response per rendered preview · reset or reload clears it.</p></div><div><button disabled={renderState!=='ready'||feedbackBusy} aria-pressed={answer===true} onClick={()=>void feedback(true)}>Yes, it helped</button><button disabled={renderState!=='ready'||feedbackBusy} aria-pressed={answer===false} onClick={()=>void feedback(false)}>Not yet</button></div><p role="status">{feedbackMessage}</p><a href="#/insights">View 3D experience metrics →</a></section>
    {measurement&&<p role="status">{measurement}</p>}
    <details className="panel product-help" id="product-help"><summary>How to use this view, who it helps, and why</summary><p>For dealer sales staff explaining a product and receiving staff checking what is outstanding. Select siding, trim or the fastener pack to connect the illustration to the sample order. Switch between the house exterior and sample assembly; rotate either view to inspect its shape; the component list provides the same selection without using the canvas.</p>{mode==='quote'?<ol><li>Choose profile, color and trim, then Apply design & update price.</li><li>Adjust whole quantities and compare the sample delivery and pickup totals.</li><li>Save the quote, review its line items and create a separate simulated order.</li><li>Open the new order or return to Design & quote to see session conversion activity.</li></ol>:<ol><li>Select Siding and explain the 12 shipped and eight remaining units.</li><li>Open Explore configuration. Choose Lap Siding with Standard demo width and validate to see the demo constraint.</li><li>Choose Wide demo width, validate, and compare the accepted specification with the preview.</li><li>Choose Build a quote to price the accepted design, save it and create a simulated order. Return to Explore order products to see the original order unchanged.</li></ol>}<p>This demonstrates product mapping, rule validation and measured feedback for the Customer Solutions Developer role. It does not establish measured Wausau savings or customer outcomes.</p></details>
    <details className="panel product-help"><summary>Product sources and illustration boundaries</summary><p>Independent proof of concept, not an official Diamond Kote configurator. Names reviewed December 11, 2026: <a href="https://diamondkotesiding.com/siding/panel/" target="_blank" rel="noreferrer">Panel Siding</a>, <a href="https://diamondkotesiding.com/siding/lap-siding/" target="_blank" rel="noreferrer">Lap Siding</a>, and <a href="https://diamondkotesiding.com/" target="_blank" rel="noreferrer">Traditional Trim</a>. Sand, Graphite and White appear on the siding pages. No manufacturer CAD, measured dimensions or official color values are used.</p><p>Sample SKUs and order assignments are fictional. The fastener pack is generic. Build a quote adds calculated fictional USD pricing and a separate simulated order. No real pricing, inventory, payment or external ordering service is connected. Geometry is created locally; no external model or analytics service is contacted.</p></details>
  </div>;
}

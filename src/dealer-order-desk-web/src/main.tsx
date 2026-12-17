import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import { client, type DemoStatus, type Detail, type Diagnostic, type RuntimeInfo, type Summary, type Support, type Tracking, type ProductExplorer } from './client';
import { Badge, DetailView, SupportView, Icon, date, time } from './views';
import {SalesView} from './sales';
import type {SalesBrief,SalesAction} from './client';
import {InsightsView,OrderFeedback} from './insights';
import {ProductExplorerView} from './products';
import {CommerceView} from './commerce';
import type {CommerceWorkspace} from './client';
import type {CheckTrigger} from './client';
import {centralClock} from './time';
import { ThemeToggle } from './theme';
import { TrackingView } from './tracking';
import { PresenterTools } from './presenter';
import { PageGuide, guideForPage } from './page-guide';
import { JourneyCards,JourneyGuide,observeJourney,journeys,type JourneyId,type JourneyState } from './journeys';
import {TalkingPoint} from './talking-point';
import './styles.css';
import {AttentionView,ReceivingView} from './attention';
import type {InboxReport,ReceivingWorkspace} from './client';

type View = {kind:'sales';brief:SalesBrief} | {kind:'attention'} | {kind:'receiving';receiving:ReceivingWorkspace} | {kind:'commerce';commerce:CommerceWorkspace;quoteId?:string} | {kind:'orders'; orders:Summary[]} | {kind:'detail'; detail:Detail} | {kind:'support'; support:Support} | {kind:'tracking'; tracking:Tracking} | {kind:'products'; products:ProductExplorer; openedAt:number} | {kind:'scenarios'} | {kind:'insights'} | {kind:'loading'} | {kind:'notice'; message:string};
function App() {
  const [inbox,setInbox]=useState<InboxReport>();
  const [inboxError,setInboxError]=useState('');
  const [inboxRefresh,setInboxRefresh]=useState(0);
  const [runtime,setRuntime] = useState<RuntimeInfo>();
  const [demo,setDemo] = useState<DemoStatus>();
  const [startupError,setStartupError] = useState('');
  const [view,setView] = useState<View>({kind:'loading'});
  const [route,setRoute] = useState(location.hash || '#/orders');
  const [guideOpen,setGuideOpen] = useState(false);
  const guideTrigger = useRef<HTMLButtonElement>(null);
  useEffect(()=>setGuideOpen(false),[route,demo?.runId]);
  const [readBusy,setReadBusy] = useState(false);
  const [controlBusy,setControlBusy] = useState(false);
  const [search,setSearch] = useState('');
  const [status,setStatus] = useState('all');
  const [notice,setNotice] = useState('');
  const [autoRefresh,setAutoRefresh] = useState(true);
  const [journey,setJourney] = useState<JourneyState>();
  const filterTimer = useRef<number|undefined>(undefined);
  const [metricsNotice,setMetricsNotice] = useState('');
  const readPending = useRef(false);
  const controlPending = useRef(false);
  const [readyMs,setReadyMs] = useState(0);
  const [,tick] = useState(0);
  const generation = useRef(0);
  const activeRoute = useRef(route);
  const filters = useRef({search:'',status:'all'});
  const ready = useRef(false);
  const salesRoute=route.startsWith('#/sales/brief/');
  const rep=demo?.persona.role==='SalesRepresentative';
  const brief=view.kind==='sales' && view.brief.runId===demo?.runId && view.brief.revision===demo.revision &&
    view.brief.repId===demo.persona.id && route==='#/sales/brief/'+view.brief.accountId ? view.brief : undefined;
  const receivingId=route.match(/^#\/orders\/([^/]+)\/receiving$/)?.[1];
  const briefHeading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    if(brief && briefHeading.current){
      briefHeading.current.focus({preventScroll:true});
      if(matchMedia('(max-width: 760px)').matches)briefHeading.current.scrollIntoView({block:'start'});
    }
  },[brief?.runId]);
  const isAttention=route==='#/attention';
  const orderId = route.match(/^#\/orders\/([^/]+)$/)?.[1];
  const productId = route.match(/^#\/orders\/([^/]+)\/products(?:\/quote)?$/)?.[1];
  const quoteMode=route.endsWith('/products/quote');
  const isCommerce=/^#\/quotes(?:\/[^/]+)?$/.test(route);
  const trackingReady = view.kind==='tracking' && !!view.tracking.shipment;
  const trackingId = route.match(/^#\/orders\/([^/]+)\/tracking$/)?.[1];
  const supportReference = route.match(/^#\/support\/requests\/([^/]+)$/)?.[1];

  useEffect(()=>{
    if(!runtime||!demo)return;
    let active=true,sequence=0;
    const refresh=async()=>{
      const ticket=++sequence;
      try{const next=await client.getInbox();if(active&&ticket===sequence&&next.runId===demo.runId&&next.revision===demo.revision){setInbox(next);setInboxError('');}}
      catch{if(active&&ticket===sequence)setInboxError('The attention list could not be updated. Try Update list again.');}
    };
    const update=()=>{void refresh();};
    update();window.addEventListener('attention-changed',update);
    const timer=window.setInterval(()=>{if(!document.hidden)update();},5000);
    return()=>{active=false;clearInterval(timer);window.removeEventListener('attention-changed',update);};
  },[runtime,demo?.runId,demo?.revision,route,inboxRefresh]);
  const currentInbox=inbox?.runId===demo?.runId&&inbox?.revision===demo?.revision?inbox:undefined;
  async function load(target = activeRoute.current, preserve = false, trigger:CheckTrigger='navigation', recordSearch=false) {
    const lookupStarted=performance.now();
    const ticket = ++generation.current;
    setReadBusy(true); readPending.current=true;
    setNotice('');
    if (!preserve) setView({kind:'loading'});
    try {
      let next: View;
      const order = target.match(/^#\/orders\/([^/]+)$/)?.[1];
      const tracking = target.match(/^#\/orders\/([^/]+)\/tracking$/)?.[1];
      const product = target.match(/^#\/orders\/([^/]+)\/products(?:\/quote)?$/)?.[1];
      const quote = target.match(/^#\/quotes(?:\/([^/]+))?$/);
      const reference = target.match(/^#\/support\/requests\/([^/]+)$/)?.[1];
      const receiving=target.match(/^#\/orders\/([^/]+)\/receiving$/)?.[1];
      const sales=target.match(/^#\/sales\/brief\/([^/]+)$/)?.[1];
      if(sales) {
        try { next={kind:'sales',brief:await client.getSalesBrief(decodeURIComponent(sales))}; }
        catch { next={kind:'notice',message:'Brief unavailable. Open Explore scenarios to start a dealer call.'}; }
      }
      else if(target==='#/attention') next={kind:'attention'};
      else if(receiving) next={kind:'receiving',receiving:await client.getReceiving(decodeURIComponent(receiving))};
      else if(quote) next={kind:'commerce',commerce:await client.getCommerce(),quoteId:quote[1]==='compare'?undefined:quote[1]};
      else if (product) next = {kind:'products',products:await client.getProductExplorer(decodeURIComponent(product),trigger),openedAt:lookupStarted};
      else if (tracking) next = {kind:'tracking',tracking:await client.getTracking(decodeURIComponent(tracking),trigger)};
      else if (order) next = {kind:'detail', detail:await client.getOrder(decodeURIComponent(order),trigger)};
      else if (reference) next = {kind:'support',support:await client.getSupportRequest(decodeURIComponent(reference))};
      else if (target === '#/insights' || target === '#/insights/support') next = {kind:'insights'};
      else if (target === '#/scenarios') next = {kind:'scenarios'};
      else if (target === '#/orders') next = {kind:'orders',orders:await client.listOrders(filters.current.search,filters.current.status,recordSearch)};
      else next = {kind:'notice',message:'This page is not available. Return to Orders.'};
      if (ticket === generation.current && target === activeRoute.current) {
        setView(next);
        if(next.kind==='detail'||next.kind==='tracking'||next.kind==='products') {
          const result=next.kind==='detail'?next.detail:next.kind==='products'?next.products.detail:next.tracking;
          if(result.observationId) void client.recordInsight(result.runId,'result',result.observationId,performance.now()-lookupStarted).catch(()=>setMetricsNotice('Some demo measurements could not be recorded. Reset the demo to begin a new measurement session.'));
        }
        if(next.kind==='detail'||next.kind==='tracking'||next.kind==='support') {
          const observation=next;
          setJourney(j=>j?observeJourney(j,observation):j);
        }
      }
    } catch { if (ticket === generation.current) setView({kind:'notice',message:'The application request could not finish. Reload the page to start a new demo session.'}); }
    finally { if (ticket === generation.current) {setReadBusy(false);readPending.current=false;} }
  }
  function navigate(next: string) {
    generation.current++;
    setReadBusy(false); readPending.current=false;
    if (next === location.hash) void load(next,!!trackingId);
    else location.hash = next;
  }
  useEffect(()=>{
    const started = performance.now();
    let mounted = true;
    const onHash = () => { window.clearTimeout(filterTimer.current); const next = location.hash || '#/orders'; activeRoute.current=next; setRoute(next); if(ready.current) void load(next); };
    window.addEventListener('hashchange',onHash);
    void (async()=>{
      const info = await client.getRuntimeInfo();
      if (info.buildId !== import.meta.env.VITE_BUILD_ID) throw new Error('The interface and C# build IDs do not match. Reload to fetch a consistent build.');
      const state = await client.getDemoStatus();
      if (!mounted) return;
      setRuntime(info); setDemo(state); setReadyMs(Math.round(performance.now()-started)); ready.current=true;
      if (!location.hash) history.replaceState(null,'','#/orders');
      activeRoute.current=location.hash; setRoute(location.hash); void load(location.hash);
    })().catch(e=>{if(mounted) setStartupError(e instanceof Error ? e.message : String(e));});
    const timer = window.setInterval(()=>tick(n=>n+1),5000);
    return ()=>{mounted=false; ready.current=false; generation.current++; window.clearInterval(timer); window.clearTimeout(filterTimer.current); window.removeEventListener('hashchange',onHash);};
  },[]);

  useEffect(()=>{
    if(!trackingId || !runtime || !autoRefresh || !trackingReady) return;
    const refresh=()=>{if(!document.hidden && !readPending.current && !controlPending.current && activeRoute.current===`#/orders/${trackingId}/tracking`) void load(activeRoute.current,true,'automatic');};
    const timer=window.setInterval(refresh,15000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};
  },[trackingId,runtime,autoRefresh,trackingReady]);

  useEffect(()=>{
    if(!journey)return;
    const complete=journey.stage===(journey.id==='partial'?1:journey.id==='unavailable'?3:4);
    if(complete) void client.recordInsight(journey.runId,'journey',journey.id).catch(()=>setMetricsNotice('Journey completion could not be recorded.'));
  },[journey]);

  async function change(action: ()=>Promise<DemoStatus>, next?:string, clear=false) {
    window.clearTimeout(filterTimer.current);
    const ticket = ++generation.current;
    setReadBusy(false); readPending.current=false; setControlBusy(true); controlPending.current=true; setNotice('');
    if (clear) setView({kind:'loading'});
    else setView(v=>v.kind==='loading' ? {kind:'notice',message:'Demo state changed. Refresh status to read the current source.'} : v);
    try {
      const state = await action();
      if (ticket !== generation.current) return;
      setDemo(state);
      if (clear) { filters.current={search:'',status:'all'};setSearch('');setStatus('all'); }
      if (next) navigate(next);
      else setNotice(state.sourceAvailable ? 'Source restored. Refresh the order to verify it again.' : 'Source outage simulated. Refresh the order to see the result.');
    } catch {setNotice('The demo control could not be applied. Try again.');}
    finally {setControlBusy(false);controlPending.current=false;}
  }
  function filter(nextSearch: string, nextStatus: string) {
    setSearch(nextSearch);setStatus(nextStatus);filters.current={search:nextSearch,status:nextStatus};
    window.clearTimeout(filterTimer.current);
    filterTimer.current=window.setTimeout(()=>{if(activeRoute.current==='#/orders')void load('#/orders',false,'navigation',!!nextSearch.trim());},400);
  }
  function investigate(reference:string) { void change(()=>client.selectPersona('support-agent'),`#/support/requests/${reference}`,true); }
  function returnToOrder(d: Diagnostic) { void change(()=>client.selectPersona(d.accountId==='DEALER-A' ? 'dealer-a' : 'dealer-b'),`#/orders/${d.orderId}${d.kind==='tracking'?'/tracking':''}`,true); }
  const detail = view.kind==='detail' ? view.detail : null;
  const pageGuide=guideForPage(route,detail?.directory?.purchaseOrder.startsWith('QUOTE-'));
  function closeGuide() {setGuideOpen(false);guideTrigger.current?.focus();}
  const isOrders = route === '#/orders';
  const isScenarios = route === '#/scenarios';
  const isInsights = route === '#/insights' || route === '#/insights/support';
  const guidedOrder=journey?journeys.find(j=>j.id===journey.id)!.order:undefined;
  const showGuide=journey && (route===`#/orders/${guidedOrder}${journey.id==='delivery'?'/tracking':''}`
    || (!!journey.reference && route===`#/support/requests/${journey.reference}`));
  async function startSales() {
    if(!demo||controlPending.current)return;
    const ticket=++generation.current;
    controlPending.current=true; setControlBusy(true); setNotice('');
    window.clearTimeout(filterTimer.current);
    try {
      const state=await client.startSalesScenario(demo);
      setDemo(state);setJourney(undefined);setMetricsNotice('');setAutoRefresh(false);
      filters.current={search:'',status:'all'};setSearch('');setStatus('all');
      if(ticket===generation.current) navigate('#/sales/brief/'+state.salesAccountId);
      else void load(activeRoute.current);
    } catch {
      if(ticket===generation.current) setNotice('The dealer call could not start. Try Open sales brief again.');
    } finally {controlPending.current=false;setControlBusy(false);}
  }
  async function salesAction(action:SalesAction|'correct') {
    if(!brief||controlPending.current)return;
    const ticket=++generation.current;
    controlPending.current=true;setControlBusy(true);setNotice('');
    try {
      let current=brief;
      if(action==='correct'){
        setView({kind:'loading'});
        await client.correctAsDealer(brief);
        const state=await client.getDemoStatus();
        setDemo(state);
        if(ticket!==generation.current){void load(activeRoute.current);return;}
        current=await client.getSalesBrief(brief.accountId);
      }
      const result=await client.salesAction(current,action==='correct'?'check':action);
      const refreshed=await client.getSalesBrief(current.accountId);
      if(ticket===generation.current && refreshed.runId===current.runId && refreshed.revision===current.revision) {
        setView({kind:'sales',brief:refreshed});
        setNotice(result.message);
      }
    } catch {
      if(ticket===generation.current) {
        const state=await client.getDemoStatus();
        if(ticket===generation.current) {
          setDemo(state);
          void load(activeRoute.current);
          setNotice('The action could not be confirmed. Review the latest brief before trying again.');
        }
      }
    } finally {controlPending.current=false;setControlBusy(false);}
  }
  async function startAttentionExample(kind:'approval'|'shortage'|'verification') {
    if(controlPending.current)return;
    const ticket=++generation.current;controlPending.current=true;setControlBusy(true);setJourney(undefined);setNotice('');
    window.clearTimeout(filterTimer.current);
    try {
      let state=await client.resetDemo();
      if(ticket!==generation.current)return;
      setDemo(state);setAutoRefresh(false);setMetricsNotice('');
      filters.current={search:'',status:'all'};setSearch('');setStatus('all');
      let target='#/attention';
      if(kind==='approval') {
        await client.getProductExplorer('DEMO-1042');if(ticket!==generation.current)return;
        const saved=await client.saveQuote(state.runId,state.revision,crypto.randomUUID(),'Inbox approval example',{profile:'panel',finish:'sand',trim:'standard'},{siding:20,trim:10,fasteners:4},'pickup');
        if(ticket!==generation.current)return;
        if(!saved.success||!saved.quote)throw new Error('Quote setup failed');
        const requested=await client.approvalAction(state.runId,state.revision,saved.quote.id,0,'request');
        if(!requested.success)throw new Error('Approval setup failed');
      } else if(kind==='shortage') {
        await client.getTracking('DEMO-1042','scenario');target='#/orders/DEMO-1042/receiving';
      } else {
        await client.getOrder('DEMO-1042','scenario');if(ticket!==generation.current)return;
        state=await client.setScenario('outage');if(ticket!==generation.current)return;
        setDemo(state);await client.getOrder('DEMO-1042','scenario');
      }
      if(ticket!==generation.current)return;
      setInboxRefresh(n=>n+1);navigate(target);
    } catch {if(ticket===generation.current)setNotice('The inbox example could not start. Reset the demo and try again.');}
    finally {controlPending.current=false;setControlBusy(false);}
  }
  async function startJourney(id:JourneyId) {
    if(controlPending.current) return;
    window.clearTimeout(filterTimer.current);setMetricsNotice('');
    const ticket=++generation.current;
    controlPending.current=true;setControlBusy(true);setReadBusy(false);readPending.current=false;
    setJourney(undefined);setView({kind:'loading'});setNotice('');
    try {
      let state=await client.resetDemo();
      setDemo(state);
      if(ticket!==generation.current) return;
      if(id==='unavailable') {
        state=await client.setScenario('uncached');
        setDemo(state);
        if(ticket!==generation.current) return;
      }
      setDemo(state);setAutoRefresh(false);
      filters.current={search:'',status:'all'};setSearch('');setStatus('all');
      setJourney({id,runId:state.runId,stage:0});
      const config=journeys.find(j=>j.id===id)!;
      navigate(`#/orders/${config.order}${id==='delivery'?'/tracking':''}`);
    } catch {if(ticket===generation.current) setView({kind:'notice',message:'The scenario could not start. Open Explore scenarios and try again.'});}
    finally {setControlBusy(false);controlPending.current=false;}
  }
  return <>
    <a href="#main-content" className="skip-link" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus();}}>Skip to content</a>
    <header className="masthead">
      <div className="brand"><span className="brand-icon"><Icon name="box"/></span><div><strong>Dealer Order Desk</strong><span>Independent demo · fictional data</span></div></div>
      <div className="header-actions"><div className="identity"><span className="avatar">{rep?'SR':demo?.persona.role==='SupportAgent'?'DS':demo?.persona.id==='dealer-b'?'LD':'NS'}</span><div><strong>{demo?.persona.name || 'Demo session'}</strong><span>{demo?.persona.role==='SupportAgent'?'Support workspace':demo?.persona.accounts[0] || 'Starting…'}</span></div></div><ThemeToggle/></div>
    </header>
    <nav className="nav-bar" aria-label="Main navigation"><a className={isOrders || orderId || trackingId || (productId&&!quoteMode)?'active':''} href="#/orders"><Icon name="box"/>Orders</a><a className={isAttention?'active':''} href="#/attention">Needs attention{currentInbox&&<span className="attention-count">{currentInbox.activeCount}</span>}</a><a className={isCommerce||quoteMode?'active':''} href="#/quotes">Design & quote</a><a className={isScenarios?'active':''} href="#/scenarios">Explore scenarios</a><a className={isInsights?'active':''} href="#/insights">Portal insights</a>{supportReference && <span className="active"><Icon name="support"/>Support investigation</span>}{demo?.salesAccountId?<a className={salesRoute?'active':''} href={'#/sales/brief/'+demo.salesAccountId}>Sales brief</a>:<span className="nav-note">A clearer view of every order.</span>}</nav>
    <main id="main-content" tabIndex={-1}>
      {startupError ? <section className="startup panel"><Icon name="warning"/><h1>We couldn’t start the application</h1><p>The website’s C# runtime could not load. Check your internet connection, then reload to try again.</p><button className="primary" onClick={()=>location.reload()}>Reload application</button><details><summary>Startup details</summary><pre>{startupError}</pre></details></section>
      : !runtime || !demo ? <section className="startup panel" role="status"><span className="spinner"/><h1>Opening your order desk</h1><p>Starting the application runtime. This may take a moment on the first visit.</p></section>
      : <>
        <PresenterTools brief={brief} salesAction={action=>void salesAction(action)} demo={demo} runtime={runtime} readyMs={readyMs} busy={controlBusy}
          trackingOrder={view.kind==='tracking'&&view.tracking.shipment?trackingId:undefined}
          atDestination={view.kind==='tracking'&&!!view.tracking.location&&view.tracking.location.routeIndex===view.tracking.shipment!.route.length-1}
          persona={id=>{setJourney(undefined);void change(()=>client.selectPersona(id),isAttention||receivingId||isCommerce?activeRoute.current:'#/orders',true);}}
          orderScenario={action=>void change(()=>client.setScenario(action),action==='uncached'?'#/orders/DEMO-1044':salesRoute?activeRoute.current:undefined)}
          trackingScenario={action=>void change(()=>client.setTrackingScenario(decodeURIComponent(trackingId!),action),activeRoute.current)}
          reset={()=>{setMetricsNotice('');setJourney(undefined);setAutoRefresh(true);void change(()=>client.resetDemo(),'#/orders',true);}}/>
        <div className="announcement" role="status">{notice}</div>
        {!isOrders && !isInsights && !salesRoute && <a className="back-link" href={quoteMode||isCommerce?'#/quotes':trackingId||productId?`#/orders/${trackingId||productId}`:'#/orders'}>← {quoteMode||isCommerce?'Back to Design & quote':trackingId||productId?'Back to order':'Back to orders'}</a>}
        <div className="page-heading"><div><p className="eyebrow">{salesRoute?'SALES BRIEF · BEFORE A DEALER CALL':isAttention?'YOUR WORK LIST':receivingId?'SHIPMENT RECEIVING':isCommerce||quoteMode?'DESIGN · QUOTE · ORDER':isOrders?'YOUR ORDER DESK':isScenarios?'CUSTOMER JOURNEYS':isInsights?'MEASURE & IMPROVE':productId?'PRODUCT VISUALIZATION':trackingId?'SHIPMENT VISIBILITY':supportReference?'DEMO SUPPORT':'ORDER DETAILS'}</p><div className="page-title"><h1 ref={briefHeading} tabIndex={salesRoute?-1:undefined}>{salesRoute?brief?.dealerName??'Sales brief':isAttention?'Needs attention':receivingId?'Receiving report':isCommerce?'Design & quote':quoteMode?'Configure & price':isOrders?'Orders':isScenarios?'Explore scenarios':isInsights?'Portal insights':productId?'3D product explorer':trackingId?'Shipment tracking':supportReference?'Support investigation':orderId || 'Page not found'}</h1>{pageGuide&&<TalkingPoint key={`${route}:${demo.runId}`} label="this page" text={pageGuide.say}/>} {pageGuide&&<button type="button" ref={guideTrigger} className="page-guide-trigger" aria-expanded={guideOpen} aria-controls="page-guide" title="How to use this page and why it matters" onClick={()=>setGuideOpen(open=>!open)}><span className="page-guide-icon" aria-hidden="true">?</span>Page guide</button>}</div><p>{salesRoute?(brief?'Fictional scenario · '+date(brief.asOf)+' · '+centralClock(brief.asOf)+' Central':''):isAttention?'Review issues, approve quotes and follow receiving reports.':receivingId?`${receivingId} · Dealer-reported quantities`:isCommerce||quoteMode?'Product choices, sample pricing and order creation in one demo workflow.':isOrders?`${demo.persona.name} · ${demo.persona.accounts.join(' / ')}`:isScenarios?'Choose a customer need and follow the working application.':isInsights?'Explore dealer experience, source reliability and the decisions they inform.':productId?`${productId} · Diamond Kote product context · simulated order`:trackingId?`${trackingId} · Fictional delivery example`:detail?.directory?`${detail.directory.purchaseOrder} · ${detail.directory.dealerName} · ${detail.directory.accountId}`:supportReference?'Trace a failed refresh to its recorded source attempt.':'Order status and shipment information'}</p></div><div className="heading-actions">{!rep&&detail?.order?.orderId==='DEMO-1042' && <a className="button" href={`#/orders/${orderId}/products`}>View products in 3D</a>}{(orderId || trackingId || productId) && <button className="primary" disabled={readBusy || controlBusy} onClick={()=>void load(activeRoute.current,true,'manual')}><Icon name="refresh"/>{readBusy?'Refreshing…':trackingId?'Check location':'Refresh status'}</button>}</div></div>
        {pageGuide&&<PageGuide key={`${route}:${demo.runId}`} guide={pageGuide} open={guideOpen} close={closeGuide}/>}
        {journey && showGuide && <JourneyGuide journey={journey} dismiss={()=>setJourney(undefined)}/>}
        {brief&&<SalesView brief={brief} busy={controlBusy} act={action=>void salesAction(action)}/>}
        {isInsights && metricsNotice && <p role="status">{metricsNotice}</p>}
        {view.kind==='attention'&&(currentInbox?<AttentionView key={`${currentInbox.runId}:${demo.persona.id}`} data={currentInbox} refresh={()=>setInboxRefresh(n=>n+1)} investigate={investigate} starting={controlBusy} startExample={kind=>void startAttentionExample(kind)}/>:<p role="status">Loading attention records…</p>)}
        {isAttention&&inboxError&&<p role="alert">{inboxError}<button onClick={()=>setInboxRefresh(n=>n+1)}>Update list</button></p>}
        {view.kind==='receiving'&&<ReceivingView key={`${view.receiving.runId}:${demo.revision}:${receivingId}`} data={view.receiving}/>}
        {view.kind==='insights'  && <InsightsView key={route} compare={route==='#/insights/support'} startExample={()=>void startJourney('saved')}/>}
        {view.kind==='scenarios' && <JourneyCards startSales={()=>void startSales()} busy={controlBusy} start={id=>void startJourney(id)}/>}
        {view.kind==='commerce'&&<CommerceView key={`${view.commerce.runId}:${demo.revision}:${view.quoteId||'list'}`} data={view.commerce} quoteId={view.quoteId} compareOnly={route==='#/quotes/compare'}/>}
        {isOrders&&!rep&&<section className="commerce-orders-prompt"><div><strong>Planning your next project?</strong><p>Configure a product in 3D, compare sample pricing and create a simulated order.</p></div><a className="button" href="#/quotes">Start designing & quoting →</a></section>}
        {isOrders && <section className="panel orders-panel">
          <form className="filters" onSubmit={e=>e.preventDefault()}><label className="search-label">Search orders<div className="search-field"><Icon name="search"/><input type="search" placeholder="Order number or purchase order" maxLength={100} value={search} onChange={e=>filter(e.target.value,status)}/></div></label><label>Last verified status<select value={status} onChange={e=>filter(search,e.target.value)}><option value="all">All statuses</option><option>Not checked</option><option>Processing</option><option>Partially shipped</option><option>Shipped</option></select></label><button type="button" onClick={()=>filter('','all')}>Clear filters</button></form>
          <div className="table-intro"><strong>{view.kind==='orders'?`${view.orders.length} ${view.orders.length===1?'order':'orders'}`:'Loading orders…'}</strong><span>Statuses reflect saved verifications. Open an order to check its source.</span></div>
          {view.kind==='orders' && (view.orders.length ? <table className="orders-table"><thead><tr><th>Order / purchase order</th><th>Placed</th><th>Last verified status</th><th><span className="sr-only">Open order</span></th></tr></thead><tbody>{view.orders.map(o=><tr key={o.directory.orderId}><td><a className="order-link" href={`#/orders/${o.directory.orderId}`}>{o.directory.orderId}</a><span className="subline">{o.directory.purchaseOrder}{demo.persona.role==='SupportAgent'?` · ${o.directory.dealerName}`:''}</span></td><td data-label="Placed">{date(o.directory.placedAt)}</td><td data-label="Last verified status"><Badge status={o.status}/><span className="subline">{o.lastVerifiedAt?time(o.lastVerifiedAt):'Open to verify'}</span></td><td><a className="row-open" href={`#/orders/${o.directory.orderId}`} aria-label={`Open ${o.directory.orderId}`}><Icon name="arrow"/></a></td></tr>)}</tbody></table> : <div className="empty"><Icon name="search"/><h2>No matching orders</h2><p>No orders match that search. Clear the filters or check the order number.</p><button onClick={()=>filter('','all')}>Clear filters</button></div>)}
        </section>}
        {view.kind==='loading' && <div className="loading-line" role="status"><span className="spinner"/> {isOrders?'Loading order list…':supportReference?'Looking up this reference…':'Checking order information…'}</div>}
        {view.kind==='notice' && <section className="panel empty" role="status"><h2>Unable to show this page</h2><p>{view.message}</p><a className="button" href="#/orders">Return to orders</a></section>}
        {view.kind==='products' && (view.products.components.length>0?<ProductExplorerView key={`${view.products.detail.runId}:${view.products.detail.observationId}`} data={view.products} openedAt={view.openedAt} quoteMode={quoteMode}/>:<><DetailView detail={view.products.detail} busy={controlBusy} investigate={investigate} canViewTrackingExample={demo.persona.accounts.includes('DEALER-A')}/>{view.products.detail.order&&<p>No 3D product example is assigned to this sample order.</p>}</>)}
        {view.kind==='tracking' && <TrackingView tracking={view.tracking} canViewTrackingExample={demo.persona.accounts.includes('DEALER-A')} busy={readBusy || controlBusy} autoRefresh={autoRefresh} setAutoRefresh={setAutoRefresh} investigate={investigate}/>}
        {detail?.directory?.purchaseOrder.startsWith('QUOTE-')&&<section className="commerce-orders-prompt"><div><strong>Created from {detail.directory.purchaseOrder}</strong><p>Simulated order · no shipment assigned. Your saved quote retains the sample pricing and selected configuration.</p></div><a className="button" href={`#/quotes/${detail.directory.purchaseOrder}`}>Review quote & pricing →</a></section>}
        {detail && <><DetailView detail={detail} busy={controlBusy} investigate={investigate} canViewTrackingExample={demo.persona.accounts.includes('DEALER-A')}/>{!rep&&<OrderFeedback key={`${detail.runId}:${detail.directory?.orderId}`} detail={detail}/>}</>}
        {view.kind==='support' && <SupportView support={view.support} reference={supportReference!} busy={controlBusy} investigate={investigate} returnToOrder={returnToOrder}/>}
      </>}
    </main><footer><span>Dealer Order Desk · Simulated orders</span><span>Umami counts views and quote saves without cookies. Quote details stay in your browser.</span></footer>
  </>;
}
createRoot(document.getElementById('root')!).render(<App/>);

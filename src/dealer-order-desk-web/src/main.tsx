import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import { client, type DemoStatus, type Detail, type Diagnostic, type RuntimeInfo, type Summary, type Support, type Tracking } from './client';
import { Badge, DetailView, SupportView, Icon, date, time } from './views';
import { ThemeToggle } from './theme';
import { TrackingView } from './tracking';
import './styles.css';

type View = {kind:'orders'; orders:Summary[]} | {kind:'detail'; detail:Detail} | {kind:'support'; support:Support} | {kind:'tracking'; tracking:Tracking} | {kind:'loading'} | {kind:'notice'; message:string};
function App() {
  const [runtime,setRuntime] = useState<RuntimeInfo>();
  const [demo,setDemo] = useState<DemoStatus>();
  const [startupError,setStartupError] = useState('');
  const [view,setView] = useState<View>({kind:'loading'});
  const [route,setRoute] = useState(location.hash || '#/orders');
  const [readBusy,setReadBusy] = useState(false);
  const [controlBusy,setControlBusy] = useState(false);
  const [search,setSearch] = useState('');
  const [status,setStatus] = useState('all');
  const [notice,setNotice] = useState('');
  const [autoRefresh,setAutoRefresh] = useState(true);
  const readPending = useRef(false);
  const controlPending = useRef(false);
  const [readyMs,setReadyMs] = useState(0);
  const [,tick] = useState(0);
  const generation = useRef(0);
  const activeRoute = useRef(route);
  const filters = useRef({search:'',status:'all'});
  const ready = useRef(false);
  const orderId = route.match(/^#\/orders\/([^/]+)$/)?.[1];
  const trackingReady = view.kind==='tracking' && !!view.tracking.shipment;
  const trackingId = route.match(/^#\/orders\/([^/]+)\/tracking$/)?.[1];
  const supportReference = route.match(/^#\/support\/requests\/([^/]+)$/)?.[1];

  async function load(target = activeRoute.current, preserve = false) {
    const ticket = ++generation.current;
    setReadBusy(true); readPending.current=true;
    setNotice('');
    if (!preserve) setView({kind:'loading'});
    try {
      let next: View;
      const order = target.match(/^#\/orders\/([^/]+)$/)?.[1];
      const tracking = target.match(/^#\/orders\/([^/]+)\/tracking$/)?.[1];
      const reference = target.match(/^#\/support\/requests\/([^/]+)$/)?.[1];
      if (tracking) next = {kind:'tracking',tracking:await client.getTracking(decodeURIComponent(tracking))};
      else if (order) next = {kind:'detail', detail:await client.getOrder(decodeURIComponent(order))};
      else if (reference) next = {kind:'support',support:await client.getSupportRequest(decodeURIComponent(reference))};
      else if (target === '#/orders') next = {kind:'orders',orders:await client.listOrders(filters.current.search,filters.current.status)};
      else next = {kind:'notice',message:'This page is not available. Return to Orders.'};
      if (ticket === generation.current && target === activeRoute.current) setView(next);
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
    const onHash = () => { const next = location.hash || '#/orders'; activeRoute.current=next; setRoute(next); if(ready.current) void load(next); };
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
    return ()=>{mounted=false; ready.current=false; generation.current++; window.clearInterval(timer); window.removeEventListener('hashchange',onHash);};
  },[]);

  useEffect(()=>{
    if(!trackingId || !runtime || !autoRefresh || !trackingReady) return;
    const refresh=()=>{if(!document.hidden && !readPending.current && !controlPending.current && activeRoute.current===`#/orders/${trackingId}/tracking`) void load(activeRoute.current,true);};
    const timer=window.setInterval(refresh,15000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};
  },[trackingId,runtime,autoRefresh,trackingReady]);

  async function change(action: ()=>Promise<DemoStatus>, next?:string, clear=false) {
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
  function filter(nextSearch: string, nextStatus: string) { setSearch(nextSearch);setStatus(nextStatus);filters.current={search:nextSearch,status:nextStatus};void load('#/orders'); }
  function investigate(reference:string) { void change(()=>client.selectPersona('support-agent'),`#/support/requests/${reference}`,true); }
  function returnToOrder(d: Diagnostic) { void change(()=>client.selectPersona(d.accountId==='DEALER-A' ? 'dealer-a' : 'dealer-b'),`#/orders/${d.orderId}${d.kind==='tracking'?'/tracking':''}`,true); }
  const detail = view.kind==='detail' ? view.detail : null;
  const isOrders = route === '#/orders';
  return <>
    <a href="#main-content" className="skip-link" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus();}}>Skip to content</a>
    <header className="masthead">
      <div className="brand"><span className="brand-icon"><Icon name="box"/></span><div><strong>Dealer Order Desk</strong><span>Independent demo · fictional data</span></div></div>
      <div className="header-actions"><div className="identity"><span className="avatar">{demo?.persona.role==='SupportAgent'?'DS':demo?.persona.id==='dealer-b'?'LD':'ND'}</span><div><strong>{demo?.persona.name || 'Demo session'}</strong><span>{demo?.persona.role==='SupportAgent'?'Support workspace':demo?.persona.accounts[0] || 'Starting…'}</span></div></div><ThemeToggle/></div>
    </header>
    <nav className="nav-bar" aria-label="Main navigation"><a className={isOrders || orderId || trackingId?'active':''} href="#/orders"><Icon name="box"/>Orders</a>{supportReference && <span className="active"><Icon name="support"/>Support investigation</span>}<span className="nav-note">A clearer view of every order.</span></nav>
    <main id="main-content" tabIndex={-1}>
      {startupError ? <section className="startup panel"><Icon name="warning"/><h1>We couldn’t start the application</h1><p>The website’s C# runtime could not load. Check your internet connection, then reload to try again.</p><button className="primary" onClick={()=>location.reload()}>Reload application</button><details><summary>Startup details</summary><pre>{startupError}</pre></details></section>
      : !runtime || !demo ? <section className="startup panel" role="status"><span className="spinner"/><h1>Opening your order desk</h1><p>Starting the application runtime. This may take a moment on the first visit.</p></section>
      : <>
        <details className="demo-controls"><summary>Demo controls <span className={`source-indicator ${demo.sourceAvailable?'':'offline'}`}><span className="dot"/>{demo.sourceAvailable?'Source available':'Source outage'}</span></summary>
          <div className="control-body"><div className="control-grid">
            <label>Demo persona<select value={demo.persona.id} disabled={controlBusy} onChange={e=>{const id=e.target.value;void change(()=>client.selectPersona(id),'#/orders',true);}}><option value="dealer-a">Northwoods Demo · Dealer A</option><option value="dealer-b">Lakeside Demo · Dealer B</option><option value="support-agent">Demo Support · Both accounts</option></select></label>
            <div className="scenario-buttons"><button disabled={controlBusy || !demo.sourceAvailable} onClick={()=>void change(()=>client.setScenario('outage'))}>Simulate source outage</button><button disabled={controlBusy || demo.sourceAvailable} onClick={()=>void change(()=>client.setScenario('normal'))}>Restore source</button><button disabled={controlBusy || demo.persona.id==='dealer-b'} onClick={()=>void change(()=>client.setScenario('uncached'),'#/orders/DEMO-1044')}>Uncached outage</button><button disabled={controlBusy} onClick={()=>void change(()=>client.resetDemo(),'#/orders',true)}>Reset demo</button></div>
          </div><p className="control-note">Each browser has its own fictional session. Reset or reload clears its references and starts again. Source controls do not refresh an open order.</p>
          <details className="runtime-info"><summary>Runtime & build information</summary><dl>
            <div><dt>C# handshake</dt><dd data-testid="runtime-ready">Connected · .NET {runtime.dotnetVersion}</dd></div><div><dt>Build</dt><dd data-testid="build-id">{runtime.buildId}</dd></div><div><dt>Run</dt><dd data-testid="run-id">{demo.runId}</dd></div><div><dt>Revision</dt><dd>{demo.revision}</dd></div><div><dt>Startup observed here</dt><dd>{readyMs} ms</dd></div>
          </dl><p>React + C# WebAssembly · in-memory state · simulated source. Persona checks demonstrate behavior; they are not production authentication. Internet is required to load this site.</p></details></div>
        </details>
        <div className="announcement" role="status">{notice}</div>
        {!isOrders && <a className="back-link" href={trackingId?`#/orders/${trackingId}`:'#/orders'}>← {trackingId?'Back to order':'Back to orders'}</a>}
        <div className="page-heading"><div><p className="eyebrow">{isOrders?'YOUR ORDER DESK':trackingId?'SHIPMENT VISIBILITY':supportReference?'DEMO SUPPORT':'ORDER DETAILS'}</p><h1>{isOrders?'Orders':trackingId?'Shipment tracking':supportReference?'Support investigation':orderId || 'Page not found'}</h1><p>{isOrders?`${demo.persona.name} · ${demo.persona.accounts.join(' / ')}`:trackingId?`${trackingId} · Fictional delivery example`:detail?.directory?`${detail.directory.purchaseOrder} · ${detail.directory.dealerName} · ${detail.directory.accountId}`:supportReference?'Trace a failed refresh to its recorded source attempt.':'Order status and shipment information'}</p></div><div className="heading-actions">{detail?.hasTrackingExample && <a className="button" href={`#/orders/${orderId}/tracking`}>Track shipment<Icon name="arrow"/></a>}{(orderId || trackingId) && <button className="primary" disabled={readBusy || controlBusy} onClick={()=>void load(activeRoute.current,true)}><Icon name="refresh"/>{readBusy?'Refreshing…':trackingId?'Check location':'Refresh status'}</button>}</div></div>
        {isOrders && <section className="panel orders-panel">
          <form className="filters" onSubmit={e=>e.preventDefault()}><label className="search-label">Search orders<div className="search-field"><Icon name="search"/><input type="search" placeholder="Order number or purchase order" maxLength={100} value={search} onChange={e=>filter(e.target.value,status)}/></div></label><label>Last verified status<select value={status} onChange={e=>filter(search,e.target.value)}><option value="all">All statuses</option><option>Not checked</option><option>Processing</option><option>Partially shipped</option><option>Shipped</option></select></label><button type="button" onClick={()=>filter('','all')}>Clear filters</button></form>
          <div className="table-intro"><strong>{view.kind==='orders'?`${view.orders.length} ${view.orders.length===1?'order':'orders'}`:'Loading orders…'}</strong><span>Statuses reflect saved verifications. Open an order to check its source.</span></div>
          {view.kind==='orders' && (view.orders.length ? <table className="orders-table"><thead><tr><th>Order / purchase order</th><th>Placed</th><th>Last verified status</th><th><span className="sr-only">Open order</span></th></tr></thead><tbody>{view.orders.map(o=><tr key={o.directory.orderId}><td><a className="order-link" href={`#/orders/${o.directory.orderId}`}>{o.directory.orderId}</a><span className="subline">{o.directory.purchaseOrder}{demo.persona.role==='SupportAgent'?` · ${o.directory.dealerName}`:''}</span></td><td data-label="Placed">{date(o.directory.placedAt)}</td><td data-label="Last verified status"><Badge status={o.status}/><span className="subline">{o.lastVerifiedAt?time(o.lastVerifiedAt):'Open to verify'}</span></td><td><a className="row-open" href={`#/orders/${o.directory.orderId}`} aria-label={`Open ${o.directory.orderId}`}><Icon name="arrow"/></a></td></tr>)}</tbody></table> : <div className="empty"><Icon name="search"/><h2>No matching orders</h2><p>No orders match that search. Clear the filters or check the order number.</p><button onClick={()=>filter('','all')}>Clear filters</button></div>)}
        </section>}
        {view.kind==='loading' && <div className="loading-line" role="status"><span className="spinner"/> {isOrders?'Loading order list…':supportReference?'Looking up this reference…':'Checking order information…'}</div>}
        {view.kind==='notice' && <section className="panel empty" role="status"><h2>Unable to show this page</h2><p>{view.message}</p><a className="button" href="#/orders">Return to orders</a></section>}
        {view.kind==='tracking' && <TrackingView tracking={view.tracking} busy={readBusy || controlBusy} available={demo.trackingAvailable} autoRefresh={autoRefresh} setAutoRefresh={setAutoRefresh} scenario={action=>void change(()=>client.setTrackingScenario(decodeURIComponent(trackingId!),action),activeRoute.current)} investigate={investigate}/>}
        {detail && <DetailView detail={detail} busy={controlBusy} investigate={investigate}/>}
        {view.kind==='support' && <SupportView support={view.support} reference={supportReference!} busy={controlBusy} investigate={investigate} returnToOrder={returnToOrder}/>}
      </>}
    </main><footer><span>Dealer Order Desk</span><span>Independent proof of concept · All data is fictional</span></footer>
  </>;
}
createRoot(document.getElementById('root')!).render(<App/>);

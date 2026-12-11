import type {DemoStatus,RuntimeInfo,TrackingAction} from './client';

export function PresenterTools({demo,runtime,readyMs,busy,trackingOrder,atDestination,persona,orderScenario,trackingScenario,reset}:{
  demo:DemoStatus;runtime:RuntimeInfo;readyMs:number;busy:boolean;trackingOrder?:string;atDestination:boolean;
  persona:(id:string)=>void;orderScenario:(action:'normal'|'outage'|'uncached')=>void;
  trackingScenario:(action:TrackingAction)=>void;reset:()=>void;
}) {
  return <details className="demo-controls"><summary>Presenter tools <span className="presenter-hint">Simulation controls</span></summary>
    <div className="control-body">
      <p className="control-note">These settings control fictional sources. Only a successful read verifies customer information.</p>
      <div className="presenter-grid">
        <section><h2>Demo session</h2><label>Demo persona<select value={demo.persona.id} disabled={busy} onChange={e=>persona(e.target.value)}><option value="dealer-a">Northwoods Demo · Dealer A</option><option value="dealer-b">Lakeside Demo · Dealer B</option><option value="support-agent">Demo Support · Both accounts</option></select></label><button disabled={busy} onClick={reset}>Reset demo</button><p>Reset or reload clears references and begins a new fictional session. Your theme choice is retained.</p></section>
        <section><h2>Order source</h2><p className={`feed-setting ${demo.sourceAvailable?'':'interrupted'}`} data-testid="order-source-setting">Order source: {demo.sourceAvailable?'normal simulation':'outage simulated'}</p><div className="scenario-buttons"><button disabled={busy||!demo.sourceAvailable} onClick={()=>orderScenario('outage')}>Simulate source outage</button><button disabled={busy||demo.sourceAvailable} onClick={()=>orderScenario('normal')}>Restore source</button><button disabled={busy||demo.persona.id==='dealer-b'} onClick={()=>orderScenario('uncached')}>Uncached outage</button></div><p>Normal/outage settings do not read an open order. Use Refresh status afterward. Uncached outage opens DEMO-1044 and checks it.</p></section>
        <section><h2>Location feed</h2><p className={`feed-setting ${demo.trackingAvailable?'':'interrupted'}`} data-testid="location-feed-setting">Location feed: {demo.trackingAvailable?'normal simulation':'outage simulated'}</p>{trackingOrder ? <><div className="scenario-buttons"><button disabled={busy||!demo.trackingAvailable||atDestination} onClick={()=>trackingScenario('advance')}>Advance simulated location</button><button disabled={busy||!demo.trackingAvailable} onClick={()=>trackingScenario('outage')}>Simulate tracking outage</button><button disabled={busy||demo.trackingAvailable} onClick={()=>trackingScenario('normal')}>Restore tracking feed</button><button disabled={busy} onClick={()=>trackingScenario('uncached')}>Uncached tracking outage</button></div><p>These actions apply to {trackingOrder} and immediately check its location. Turning off auto-refresh pauses checks, not the simulated vehicle clock.</p></> : <p>Open DEMO-1042 → Track shipment to use location controls.</p>}</section>
        <section><details className="runtime-info"><summary>Runtime & build information</summary><dl><div><dt>C# handshake</dt><dd data-testid="runtime-ready">Connected · .NET {runtime.dotnetVersion}</dd></div><div><dt>Build</dt><dd data-testid="build-id">{runtime.buildId}</dd></div><div><dt>Run</dt><dd data-testid="run-id">{demo.runId}</dd></div><div><dt>Revision</dt><dd>{demo.revision}</dd></div><div><dt>Startup observed here</dt><dd>{readyMs} ms</dd></div></dl><p>React + C# WebAssembly · in-memory state · simulated sources. Personas are simulated identity, not production authentication. Internet is required to load this site.</p></details></section>
      </div>
    </div>
  </details>;
}

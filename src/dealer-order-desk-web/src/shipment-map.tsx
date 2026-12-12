import {useEffect,useRef,useState} from 'react';
import type * as Leaflet from 'leaflet';
import type {Shipment,Tracking} from './client';
import {age,arrivalWindow} from './time';
import {time} from './views';
import 'leaflet/dist/leaflet.css';
import './shipment-map.css';
import {TalkingPoint,talkingPoints} from './talking-point';

type MapControls={fit:()=>void;locate:()=>void;zoom:(delta:number)=>void};
type MapState='loading'|'ready'|'unavailable';
const coordinates=(g:{latitude:number;longitude:number}):Leaflet.LatLngTuple=>[g.latitude,g.longitude];

// This fallback is drawn from the same accepted C# route/location, never an invented position.
function RouteDiagram({shipment:s,tracking:t,saved}:{shipment:Shipment;tracking:Tracking;saved:boolean}) {
  const p=t.location;
  const raw=s.route.map(g=>({x:g.longitude*Math.cos(s.route[0].latitude*Math.PI/180),y:-g.latitude}));
  const xs=raw.map(g=>g.x),ys=raw.map(g=>g.y),left=Math.min(...xs),top=Math.min(...ys);
  const width=Math.max(...xs)-left,height=Math.max(...ys)-top,scale=Math.min(570/(width||1),270/(height||1));
  const points=raw.map(g=>({x:400+(g.x-left-width/2)*scale,y:210+(g.y-top-height/2)*scale}));
  const path=(values:typeof points)=>values.map(g=>`${g.x},${g.y}`).join(' ');
  return <svg className="route-diagram" viewBox="0 0 800 420" role="img" aria-label="Offline diagram of the fictional route; geographic background unavailable">
    <defs><pattern id="route-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none"/></pattern></defs>
    <rect width="800" height="420" className="route-diagram-ground"/><rect width="800" height="420" fill="url(#route-grid)"/>
    <polyline points={path(points)} className="route-diagram-planned"/>
    {p && <polyline points={path(points.slice(0,p.routeIndex+1))} className={`route-diagram-travelled ${saved?'is-saved':''}`}/>}
    {points.map((g,i)=><g key={i} transform={`translate(${g.x},${g.y})`}><circle r="6" className="route-diagram-point"/>
      {(i===0 || i===points.length-1) && <text y={i===0?30:-20} textAnchor="middle">{i===0?'A · Dispatch':'B · Destination'}</text>}</g>)}
    {p && <g data-testid="vehicle-marker" data-position={`${p.position.latitude},${p.position.longitude}`} transform={`translate(${points[p.routeIndex].x},${points[p.routeIndex].y})`}>
      <circle r="15" className={`route-diagram-position ${saved?'is-saved':''}`}/><path d="M0-7 6 6 0 3-6 6Z" fill="white"/>
    </g>}
    <text x="750" y="40" textAnchor="middle">N ↑</text>
  </svg>;
}

export function ShipmentMap({tracking:t,saved}:{tracking:Tracking;saved:boolean}) {
  const s=t.shipment!,p=t.location;
  const host=useRef<HTMLDivElement>(null),latest=useRef({t,saved});latest.current={t,saved};
  const controls=useRef<MapControls|null>(null),paint=useRef<(()=>void)|null>(null);
  const [state,setState]=useState<MapState>('loading'),[retry,setRetry]=useState(0);
  const routeKey=JSON.stringify([t.runId,s.shipmentId,s.route]);
  useEffect(()=>{
    let disposed=false,map:Leaflet.Map|undefined,observer:ResizeObserver|undefined,timer:ReturnType<typeof setTimeout>|undefined;
    setState('loading');
    import('leaflet').then(L=>{
      if(disposed || !host.current)return;
      const route=latest.current.t.shipment!.route.map(coordinates),bounds=L.latLngBounds(route);
      map=L.map(host.current,{zoomControl:false,scrollWheelZoom:false,attributionControl:false,minZoom:8,maxZoom:16,
        zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false});
      const currentMap=map;
      const reflectZoom=()=>{currentMap.getContainer().dataset.zoom=String(currentMap.getZoom());};
      currentMap.on('zoomend',reflectZoom);
      const fit=()=>currentMap.fitBounds(bounds,{padding:[50,55],animate:false,maxZoom:12});
      fit();
      L.control.scale({imperial:true,metric:false,position:'bottomleft'}).addTo(currentMap);
      const layers=L.layerGroup().addTo(currentMap);
      let failed=false;
      const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:16,keepBuffer:0,updateWhenIdle:true});
      const unavailable=()=>{if(!disposed){failed=true;clearTimeout(timer);tiles.remove();layers.clearLayers();setState('unavailable');}};
      tiles.on('tileerror',unavailable);
      tiles.on('load',()=>{if(!disposed && currentMap.hasLayer(tiles)){clearTimeout(timer);setState('ready');}});
      timer=setTimeout(unavailable,8000);
      tiles.addTo(currentMap);
      const label=(text:string)=>{const el=document.createElement('span');el.textContent=text;return el;};
      paint.current=()=>{
        if(failed)return;
        const {t:current,saved:old}=latest.current,location=current.location,shipment=current.shipment!;
        layers.clearLayers();
        L.polyline(route,{color:'#ffffff',weight:9,opacity:.95,interactive:false}).addTo(layers);
        L.polyline(route,{color:'#697783',weight:4,dashArray:'6 8',interactive:false}).addTo(layers);
        if(location)L.polyline(route.slice(0,location.routeIndex+1),{color:old?'#946419':'#bc2533',weight:5,interactive:false}).addTo(layers);
        route.slice(1,-1).forEach((point,i)=>L.circleMarker(point,{radius:4,color:'#ffffff',weight:2,fillColor:location&&i+1<=location.routeIndex?'#bc2533':'#697783',fillOpacity:1,interactive:false}).addTo(layers));
        for(const [index,letter,name] of [[0,'A',shipment.originLabel],[route.length-1,'B',shipment.destinationLabel]] as const){
          L.marker(route[index],{icon:L.divIcon({className:'route-terminal',html:letter,iconSize:[26,26],iconAnchor:[13,13]}),keyboard:false,interactive:false})
            .bindTooltip(label(name),{permanent:true,direction:index===0?'bottom':'top',offset:[0,index===0?14:-14],className:'route-terminal-label'}).addTo(layers);
        }
        if(location){
          const icon=document.createElement('div');icon.className=`route-vehicle ${old?'is-saved':''}`;
          icon.dataset.testid='vehicle-marker';icon.dataset.position=`${location.position.latitude},${location.position.longitude}`;
          icon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 17-8-4-8 4Z" fill="currentColor"/></svg>';
          L.marker(coordinates(location.position),{icon:L.divIcon({className:'route-vehicle-wrap',html:icon,iconSize:[34,34],iconAnchor:[17,17]}),keyboard:false,interactive:false,zIndexOffset:1000})
            .bindTooltip(label(old?'Last verified position':'Simulated position'),{permanent:true,direction:'right',offset:[19,0],className:`route-position-label ${old?'is-saved':''}`}).addTo(layers);
        }
      };
      paint.current();
      controls.current={fit,locate:()=>{const position=latest.current.t.location?.position;if(position)currentMap.setView(coordinates(position),12,{animate:false});},zoom:delta=>currentMap.setZoom(currentMap.getZoom()+delta,{animate:false})};
      observer=new ResizeObserver(()=>{currentMap.invalidateSize({pan:false});fit();});observer.observe(host.current);
    }).catch(()=>{if(!disposed){clearTimeout(timer);observer?.disconnect();map?.remove();map=undefined;controls.current=null;paint.current=null;setState('unavailable');}});
    return ()=>{disposed=true;clearTimeout(timer);observer?.disconnect();controls.current=null;paint.current=null;map?.remove();};
  },[routeKey,retry]);
  useEffect(()=>{paint.current?.();},[t,saved]);
  const complete=!!p && p.routeIndex===s.route.length-1;
  const progress=p?Math.round(p.routeIndex/Math.max(1,s.route.length-1)*100):null;
  const currentLabel=!p?'Awaiting location':complete?'At route endpoint':p.routeIndex===0?'At dispatch':'In simulated transit';
  return <section className={`panel tracking-map-panel shipment-route ${saved?'has-saved-position':''}`} aria-labelledby="shipment-route-heading">
    <div className="section-heading"><div><p className="eyebrow">SHIPMENT {s.shipmentId}</p><div className="talking-point-heading"><h2 id="shipment-route-heading">Delivery progress</h2><TalkingPoint compact label="delivery progress" text={talkingPoints.map}/></div><p>{s.originLabel} <span aria-hidden="true">→</span> {s.destinationLabel}</p></div>
      <span className={`badge ${saved||!p?'partial':'shipped'}`}><span className="dot"/>{p?saved?'Last verified position':'Position verified':'Location unavailable'}</span></div>
    <div className="route-workspace">
      <div className="route-map-column">
        <div className="route-map-toolbar"><span>Central Wisconsin <span className="route-toolbar-note">· Fictional route</span></span><button onClick={()=>controls.current?.fit()} disabled={state==='unavailable'}>Fit route</button></div>
        <div className="route-map-stage" data-map-state={state}>
          <div ref={host} className="delivery-basemap" role="region" aria-label="Interactive delivery map. Use arrow keys to pan and plus or minus to zoom." style={{display:state==='unavailable'?'none':undefined}}/>
          {state==='unavailable' && <RouteDiagram shipment={s} tracking={t} saved={saved}/>}
          {state!=='unavailable' && <div className="route-map-controls"><button aria-label="Zoom in on delivery map" onClick={()=>controls.current?.zoom(1)}>+</button><button aria-label="Zoom out on delivery map" onClick={()=>controls.current?.zoom(-1)}>−</button><button aria-label="Center on vehicle position" disabled={!p} onClick={()=>controls.current?.locate()}>⌖</button></div>}
          <div className="route-map-key"><span><i className="route-key-travelled"/>{saved?'Saved progress':'Route traversed'}</span><span><i className="route-key-planned"/>Route ahead</span></div>
          {state!=='unavailable' && <a className="route-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>}
        </div>
        <div className={`route-map-message ${state==='unavailable'?'is-unavailable':''}`}>
          <p>{state==='unavailable'?'Street map unavailable. The offline route diagram and shipment details remain available.':state==='loading'?'Loading street map… Shipment details are available.':'Real geographic background. Fictional checkpoints are connected directly; this is not a road-navigation route.'}</p>
          {state==='unavailable' && <button onClick={()=>setRetry(x=>x+1)}>Retry map</button>}
        </div>
      </div>
      <aside className="route-detail" aria-label="Shipment progress details">
        <p className="eyebrow">{saved?'LAST VERIFIED STATE':'CURRENT SHIPMENT STATE'}</p><h3>{currentLabel}</h3><p className="route-unit">{s.vehicleLabel}</p>
        <div className="route-progress-label"><span>Simulated route progress</span><strong data-testid="route-progress">{progress===null?'Unavailable':`${progress}%`}</strong></div>
        <div className="route-progress-track" role="progressbar" aria-label="Simulated route progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress??undefined} aria-valuetext={progress===null?'No verified position':`${progress} percent of route playback${saved?', last verified position':''}`}><span style={{width:`${progress??0}%`}}/></div>
        <p className="route-checkpoint">{p?`Checkpoint ${p.routeIndex+1} of ${s.route.length} · ${s.route.length-1-p.routeIndex} remaining`:'No verified checkpoint'}</p>
        <ol className="route-stops">
          <li><span className="route-stop-pin">A</span><div><span>Dispatch</span><strong>{s.originLabel}</strong><small>{p?p.routeIndex>0?'Departure reflected in playback':'Vehicle at origin':'Departure not verified'}</small></div></li>
          <li className="route-current-stop"><span className="route-stop-pin">●</span><div><span>{saved?'Saved position':'Latest position'}</span><strong>{p?`Checkpoint ${p.routeIndex+1}`:'Awaiting verification'}</strong><small>{p?`${p.position.latitude.toFixed(4)}° N · ${Math.abs(p.position.longitude).toFixed(4)}° W`:'No vehicle marker available'}</small></div></li>
          <li><span className="route-stop-pin">B</span><div><span>Destination</span><strong>{s.destinationLabel}</strong><small>{complete?'Endpoint reached · delivery unconfirmed':'Delivery not confirmed'}</small></div></li>
        </ol>
        <dl className="route-detail-facts"><div><dt>{saved?'Saved arrival estimate':'Estimated arrival'}</dt><dd>{p?arrivalWindow(p.arrivalWindowStart,p.arrivalWindowEnd):'Unavailable'}</dd><small>Simulated window · not a commitment</small>{p && Date.now()>Date.parse(p.arrivalWindowEnd) && <small className="route-expired">Window passed · check location</small>}</div>
          <div><dt>Position verified</dt><dd>{t.lastVerifiedAt?age(t.lastVerifiedAt):'No successful verification'}</dd><small>{time(t.lastVerifiedAt)}</small></div></dl>
      </aside>
    </div>
    <div className="route-footer"><p><strong>Reading this view</strong> Progress follows the {s.route.length}-point simulation, not miles or delivery completion. A vehicle position does not confirm receipt.</p><a href={`#/orders/${s.orderId}`}>View order quantities →</a></div>
  </section>;
}

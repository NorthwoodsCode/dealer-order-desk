import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import './talking-point.css';

const eventName='dealer-order-desk:talking-point';

/** A short spoken cue, kept outside clipping panels and the 3D/map surfaces. */
export function TalkingPoint({label,text,compact=false}:{label:string;text:string;compact?:boolean}) {
  const id=useId(),trigger=useRef<HTMLButtonElement>(null),tip=useRef<HTMLDivElement>(null);
  const pinned=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const [open,setOpen]=useState(false);
  const [position,setPosition]=useState<{left:number;top:number}>();
  function cancelClose(){clearTimeout(timer.current);}
  function close(){cancelClose();pinned.current=false;setOpen(false);setPosition(undefined);}
  function show(){cancelClose();document.dispatchEvent(new CustomEvent(eventName,{detail:id}));setOpen(true);}
  function leave(){
    cancelClose();
    if(!pinned.current&&!trigger.current?.matches(':focus-visible')) timer.current=setTimeout(close,180);
  }
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  useEffect(()=>{
    if(!open)return;
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')close();};
    const outside=(event:PointerEvent)=>{if(!trigger.current?.contains(event.target as Node)&&!tip.current?.contains(event.target as Node))close();};
    const another=(event:Event)=>{if((event as CustomEvent).detail!==id)close();};
    document.addEventListener('keydown',escape);
    document.addEventListener('pointerdown',outside);
    document.addEventListener(eventName,another);
    return ()=>{
      document.removeEventListener('keydown',escape);
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener(eventName,another);
    };
  },[open,id]);
  useLayoutEffect(()=>{
    if(!open)return;
    const positionTip=(event?:Event)=>{
      if(!trigger.current||!tip.current||event&&tip.current.contains(event.target as Node))return;
      const anchor=trigger.current.getBoundingClientRect(),box=tip.current.getBoundingClientRect(),gap=8,edge=12;
      if(anchor.bottom<=0||anchor.top>=window.innerHeight){close();return;}
      const left=Math.max(edge,Math.min(anchor.left+anchor.width/2-box.width/2,document.documentElement.clientWidth-box.width-edge));
      const above=anchor.top-box.height-gap;
      const top=above>=edge?above:Math.max(edge,Math.min(anchor.bottom+gap,window.innerHeight-box.height-edge));
      setPosition({left,top});
    };
    positionTip();
    window.addEventListener('scroll',positionTip,true);
    window.addEventListener('resize',positionTip);
    return ()=>{
      window.removeEventListener('scroll',positionTip,true);
      window.removeEventListener('resize',positionTip);
    };
  },[open,text]);
  return <>
    <button type="button" ref={trigger} className={`talking-point-trigger${compact?' is-compact':''}`}
      aria-label={`Talking point for ${label}`} aria-expanded={open} aria-describedby={open?id:undefined}
      onPointerEnter={event=>{if(event.pointerType!=='touch')show();}}
      onPointerLeave={leave}
      onFocus={event=>{if(event.currentTarget.matches(':focus-visible'))show();}}
      onBlur={close}
      onClick={()=>{if(pinned.current)close();else{pinned.current=true;show();}}}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-5 3v-3H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M8 8h3v3H8c0 2 1 2 2 2m4-5h3v3h-3c0 2 1 2 2 2"/></svg>
      {!compact&&<span>Talking point</span>}
    </button>
    {open&&createPortal(<div ref={tip} id={id} role="tooltip" className="talking-point-tooltip"
      style={{left:position?.left??0,top:position?.top??0,visibility:position?'visible':'hidden'}}
      onPointerEnter={cancelClose} onPointerLeave={leave}>
      <span className="talking-point-label">TALKING POINT</span><p>“{text}”</p>
      <small>Esc to dismiss · tap the hint again to close</small>
    </div>,document.body)}
  </>;
}

export const talkingPoints={
  preview:'The dealer can inspect an illustrative house exterior or sample assembly and explain product choices visually. This uses Diamond Kote names with a custom illustration and approximate colors.',
  fallback:'The product information remains usable through the static preview and component controls when interactive 3D is unavailable.',
  configuration:'Accepted choices update the preview together. Validation keeps an unsupported demonstration combination from becoming the accepted design.',
  quote:'The saved quote keeps the selected design, quantities and price together. Later edits in the builder do not silently change this saved version.',
  conversion:'This activity follows saved quotes through to simulated orders in this session. Quoted value is not revenue, and one conversion does not establish sales performance.',
  quantities:'Ordered, shipped and remaining quantities answer the dealer’s question for each product, including a partial shipment.',
  freshness:'The dealer can distinguish when the business information changed from when it was last verified. A failed check does not make saved information current.',
  shipment:'The arrival estimate applies to materials assigned to this shipment. Items still waiting to ship do not share this vehicle’s location or estimate.',
  arrival:'Combining an arrival estimate with its verification time could help receiving staff prepare. This is a simulated estimate, not a delivery commitment.',
  map:'The geographic context helps explain this shipment’s progress. The vehicle and route are simulated; reaching the endpoint does not confirm delivery.',
  support:'The same reference leads support to the actual failed attempt in this demo, giving support and developers a concrete starting point.',
  feedback:'This asks whether the page answered the dealer’s question. I would compare that feedback with support demand before claiming that calls were avoided.'
};

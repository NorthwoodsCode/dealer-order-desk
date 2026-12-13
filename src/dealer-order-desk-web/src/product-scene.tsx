import {useEffect,useMemo,useRef} from 'react';
import {Canvas,useThree,type ThreeEvent} from '@react-three/fiber';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {CanvasTexture,RepeatWrapping,Shape,SRGBColorSpace,Spherical,Vector3} from 'three';
import type {ProductConfiguration} from './client';

export interface SceneProps {
  configuration:ProductConfiguration; color:string; selected:string;
  onSelect:(id:string)=>void; onReady:()=>void; onFailure:()=>void;
  command:{id:number;action:string};
  view:'house'|'assembly';
}
function Navigation({command,onReady,onFailure,view}:Pick<SceneProps,'command'|'onReady'|'onFailure'|'view'>){
  const {camera,gl,invalidate}=useThree();
  const controls=useRef<OrbitControls|null>(null);
  const callbacks=useRef({onReady,onFailure});callbacks.current={onReady,onFailure};
  useEffect(()=>{
    const orbit=new OrbitControls(camera,gl.domElement);controls.current=orbit;
    orbit.target.set(0,view==='house'?.1:.25,0);orbit.enablePan=false;orbit.enableDamping=false;
    camera.position.set(...(view==='house'?[7.5,4.2,10.5]:[5,3.4,6.4]) as [number,number,number]);
    orbit.minDistance=view==='house'?5:4;orbit.maxDistance=view==='house'?18:11;orbit.minPolarAngle=.45;orbit.maxPolarAngle=1.8;
    const changed=()=>invalidate();orbit.addEventListener('change',changed);orbit.update();invalidate();
    let frame=0,active=true;
    const check=()=>{if(!active)return;if(gl.info.render.calls>0)callbacks.current.onReady();else frame=requestAnimationFrame(check);};
    frame=requestAnimationFrame(check);
    const lost=(e:Event)=>{e.preventDefault();callbacks.current.onFailure();};
    gl.domElement.addEventListener('webglcontextlost',lost);
    return ()=>{active=false;cancelAnimationFrame(frame);orbit.removeEventListener('change',changed);orbit.dispose();controls.current=null;gl.domElement.removeEventListener('webglcontextlost',lost);};
  },[camera,gl,invalidate,view]);
  useEffect(()=>{
    const orbit=controls.current;if(!orbit || !command.id)return;
    const offset=camera.position.clone().sub(orbit.target),s=new Spherical().setFromVector3(offset);
    if(command.action==='left')s.theta-=.3;
    if(command.action==='right')s.theta+=.3;
    if(command.action==='up')s.phi=Math.max(.45,s.phi-.2);
    if(command.action==='down')s.phi=Math.min(1.8,s.phi+.2);
    if(command.action==='in')s.radius=Math.max(orbit.minDistance,s.radius*.85);
    if(command.action==='out')s.radius=Math.min(orbit.maxDistance,s.radius/ .85);
    if(command.action==='reset'||command.action==='angled'){camera.position.set(...(view==='house'?[7.5,4.2,10.5]:[5,3.4,6.4]) as [number,number,number]);orbit.target.set(0,view==='house'?.1:.25,0);}
    else if(command.action==='front'){camera.position.set(0,view==='house'?1:.25,view==='house'?12:7.2);orbit.target.set(0,view==='house'?.1:.25,0);}
    else if(command.action==='detail'){camera.position.set(...(view==='house'?[3.1,1.6,6.3]:[.85,1.5,4.15]) as [number,number,number]);orbit.target.set(view==='house'?1.2:-.65,view==='house'?.2:.45,view==='house'?1.5:0);}
    else camera.position.copy(new Vector3().setFromSpherical(s).add(orbit.target));
    orbit.update();invalidate();
  },[command,camera,invalidate,view]);
  return null;
}
function Assembly({configuration,color,selected,onSelect}:SceneProps){
  const click=(id:string)=>(event:ThreeEvent<MouseEvent>)=>{event.stopPropagation();onSelect(id);};
  const box=(id:string,key:string,position:[number,number,number],size:[number,number,number],paint:string)=>
    <mesh key={key} position={position} castShadow receiveShadow onClick={click(id)} onPointerOver={e=>{e.stopPropagation();document.body.style.cursor='pointer';}} onPointerOut={()=>{document.body.style.cursor='';}}>
      <boxGeometry args={size}/><meshStandardMaterial color={paint} roughness={.78} emissive={selected===id?'#242424':'#000000'} emissiveIntensity={selected===id?.12:0}/>
    </mesh>;
  const trim=configuration.trim==='wide'?.22:.13;
  const pieces=[];
  // An illustrative display wall, not a scaled installation or a depiction of order quantities.
  if(configuration.profile==='lap'){
    for(let i=0;i<10;i++){
      const y=-1.14+i*.265;
      if(y>-.45 && y<.85){pieces.push(box('siding',`l${i}`,[-1.42,y,0],[1.25,.28,.16],color));pieces.push(box('siding',`r${i}`,[1.42,y,0],[1.25,.28,.16],color));}
      else pieces.push(box('siding',`full${i}`,[0,y,0],[4.1,.28,.16],color));
    }
  }else{
    pieces.push(box('siding','left',[-1.42,.05,0],[1.25,2.9,.14],color),box('siding','right',[1.42,.05,0],[1.25,2.9,.14],color),
      box('siding','top',[0,1.2,0],[1.59,.6,.14],color),box('siding','bottom',[0,-.9,0],[1.59,.9,.14],color));
    for(const x of [-1.8,-1.05,1.05,1.8])pieces.push(box('siding',`groove${x}`,[x,.05,.075],[.012,2.86,.008],'#71695d'));
  }
  pieces.push(box('siding','return',[2.05,.05,-.65],[.14,2.9,1.3],color));
  for(const x of [-2.08,2.08])pieces.push(box('trim',`edge${x}`,[x,.05,.09],[trim,3.05,.24],'#e8e6de'));
  for(const y of [-1.44,1.54])pieces.push(box('trim',`edge${y}`,[0,y,.09],[4.3,trim,.24],'#e8e6de'));
  for(const x of [-.81,.81])pieces.push(box('trim',`window${x}`,[x,.23,.13],[trim,1.44,.22],'#e8e6de'));
  for(const y of [-.49,.95])pieces.push(box('trim',`window${y}`,[0,y,.13],[1.7+trim,trim,.22],'#e8e6de'));
  pieces.push(box('fasteners','pack',[-2.9,-1.2,.4],[.7,.5,.65],'#695946'));
  return <group>
    {pieces}
    <mesh position={[0,.23,-.08]}><boxGeometry args={[1.5,1.34,.08]}/><meshStandardMaterial color="#344c57" metalness={.25} roughness={.35}/></mesh>
    <mesh position={[0,-1.7,-.2]} receiveShadow><boxGeometry args={[6.9,.18,3.8]}/><meshStandardMaterial color="#dedbd5" roughness={.9}/></mesh>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-1.8,0]} receiveShadow><planeGeometry args={[200,200]}/><shadowMaterial opacity={.16}/></mesh>
  </group>;
}

function Exterior({configuration,color,selected,onSelect}:SceneProps){
  const texture=useMemo(()=>{
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
    const context=canvas.getContext('2d')!;context.fillStyle='#f4f1eb';context.fillRect(0,0,256,256);
    // Local, deterministic texture: illustrative grain and profile seams, no external assets.
    for(let i=0;i<500;i++){
      const x=(i*67)%256,y=(i*43)%256;
      context.fillStyle=`rgba(85,75,60,${.015+(i%4)*.008})`;
      context.fillRect(x,y,12+i%35,1);
    }
    for(let i=0;i<256;i+=32){
      if(configuration.profile==='lap'){
        context.fillStyle='rgba(30,30,25,.25)';context.fillRect(0,i+29,256,2);
        context.fillStyle='rgba(255,255,255,.65)';context.fillRect(0,i,256,2);
      }else{
        context.fillStyle='rgba(30,30,25,.28)';context.fillRect(i+30,0,2,256);
        context.fillStyle='rgba(255,255,255,.45)';context.fillRect(i,0,2,256);
      }
    }
    const map=new CanvasTexture(canvas);map.wrapS=map.wrapT=RepeatWrapping;map.repeat.set(2,2);map.colorSpace=SRGBColorSpace;
    return map;
  },[configuration.profile]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  const gable=useMemo(()=>new Shape().moveTo(-3,1.4).lineTo(0,2.87).lineTo(3,1.4).closePath(),[]);
  const trim=configuration.trim==='wide'?.19:.115;
  const choose=(id:string)=>(e:ThreeEvent<MouseEvent>)=>{e.stopPropagation();onSelect(id);};
  const box=(key:string,position:[number,number,number],size:[number,number,number],paint:string,id?:string,rotation:[number,number,number]=[0,0,0])=><mesh key={key} position={position} rotation={rotation} castShadow receiveShadow onClick={id?choose(id):undefined}>
    <boxGeometry args={size}/><meshStandardMaterial color={paint} map={id==='siding'?texture:undefined} roughness={id==='siding'?.88:.72} emissive={id===selected?'#29231d':'#000000'} emissiveIntensity={.09}/>
  </mesh>;
  const windows=(x:number,y:number,z:number,key:string)=><group key={key} position={[x,y,z]}>
    {box(`${key}-glass`,[0,0,0],[1.2,1.25,.07],'#395966')}
    {[-.66,.66].map(dx=>box(`${key}-v${dx}`,[dx,0,.04],[trim,1.45,.14],'#eeeae0','trim'))}
    {[-.68,.68].map(dy=>box(`${key}-h${dy}`,[0,dy,.04],[1.45,trim,.15],'#eeeae0','trim'))}
    {box(`${key}-mullion-v`,[0,0,.06],[.045,1.25,.07],'#e4e4dc','trim')}
    {box(`${key}-mullion-h`,[0,0,.06],[1.2,.045,.07],'#e4e4dc','trim')}
    {box(`${key}-sill`,[0,-.78,.08],[1.56,.09,.24],'#e5e1d7','trim')}
  </group>;
  return <group>
    {box('plot',[0,-1.7,0],[11.8,.16,8.1],'#cbd3c2')}
    {box('foundation',[0,-1.47,0],[6.25,.35,3.55],'#aaa99d')}
    {box('house',[0,0,0],[6,2.8,3.3],color,'siding')}
    {[1.66,-1.66].map(z=><mesh key={z} position={[0,0,z]} rotation={z<0?[0,Math.PI,0]:[0,0,0]} castShadow receiveShadow onClick={choose('siding')}><shapeGeometry args={[gable]}/><meshStandardMaterial color={color} map={texture} roughness={.88}/></mesh>)}
    {[-1,1].map(side=><group key={side}>
      {box(`roof${side}`,[side*1.66,2.22,0],[3.78,.14,4.15],'#3a4146',undefined,[0,0,-side*.455])}
      {box(`fascia${side}`,[side*1.66,2.18,2.08],[3.81,.16,.12],'#eeeae0','trim',[0,0,-side*.455])}
      {box(`eave${side}`,[side*3.37,1.43,0],[.15,.19,4.2],'#deddd4','trim')}
      {box(`corner${side}`,[side*2.98,0,1.7],[trim,2.84,.16],'#eeeae0','trim')}
    </group>)}
    {box('ridge',[0,3.04,0],[.12,.12,4.18],'#3a4146')}
    {windows(-1.85,-.05,1.71,'front-left')}{windows(1.85,-.05,1.71,'front-right')}
    <group position={[3.03,-.05,0]} rotation={[0,Math.PI/2,0]}>{windows(0,0,0,'side')}</group>
    {box('door',[0,-.43,1.73],[.92,1.9,.13],'#35424a')}
    {[-.52,.52].map(x=>box(`door-trim${x}`,[x,-.42,1.81],[trim,2.03,.17],'#eeeae0','trim'))}
    {box('door-top',[0,.6,1.81],[1.17,trim,.17],'#eeeae0','trim')}
    {box('door-glass',[0,-.06,1.81],[.61,.6,.03],'#74929b')}
    {box('door-panel',[0,-.9,1.81],[.67,.62,.04],'#47555a')}
    {box('door-handle',[.32,-.44,1.84],[.045,.17,.045],'#c6ad73')}
    {box('attic-window',[0,1.91,1.69],[.73,.65,.07],'#395966')}
    {[-.42,.42].map(x=>box(`attic-edge${x}`,[x,1.91,1.74],[trim,.83,.12],'#eeeae0','trim'))}
    {[1.52,2.3].map(y=>box(`attic-trim${y}`,[0,y,1.74],[.96,trim,.12],'#eeeae0','trim'))}
    {box('step1',[0,-1.42,2],[1.7,.23,.85],'#bcbcb0')}
    {box('step2',[0,-1.56,2.48],[1.9,.14,.45],'#d6d2c5')}
    {box('walk',[0,-1.6,3.27],[1.75,.08,1.5],'#e1ddcf')}
    {box('awning',[0,.86,2.0],[1.6,.12,.85],'#424a4e',undefined,[.12,0,0])}
    {box('sample-pack',[-3.65,-1.32,2.65],[.5,.5,.45],'#78674e','fasteners')}
    {[-2.65,-2.05,-1.4,1.45,2.05,2.65].map((x,i)=><mesh key={`shrub${x}`} position={[x,-1.28,2.1]} castShadow><sphereGeometry args={[.36+i%2*.06,10,8]}/><meshStandardMaterial color={i%2?'#7d906e':'#61785f'} roughness={1}/></mesh>)}
    {[-4.5,4.5].map((x,i)=><group key={`tree${x}`} position={[x,-1.62,-.8-i]}>
      {box('trunk',[0,.65,0],[.1,1.3,.1],'#807460')}
      <mesh position={[0,1.75,0]} scale={[.85,1.35,.85]} castShadow><icosahedronGeometry args={[.75,2]}/><meshStandardMaterial color={i?'#8a9c7b':'#748b70'} roughness={1}/></mesh>
    </group>)}
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-1.8,0]} receiveShadow><planeGeometry args={[200,200]}/><shadowMaterial opacity={.19}/></mesh>
  </group>;
}
export default function ProductScene(props:SceneProps){
  useEffect(()=>()=>{document.body.style.cursor='';},[]);
  return <Canvas frameloop="demand" dpr={[1,1.5]} shadows camera={{position:[5,3.4,6.4],fov:42,near:.1,far:100}}
    gl={{antialias:true,powerPreference:'low-power'}} aria-label={props.view==='house'?'Interactive illustrative house exterior':'Interactive siding and trim assembly'}>
    <hemisphereLight args={['#e8f2ff','#b6ad97',1.65]}/><directionalLight position={[-3,9,6]} color="#fff0d9" intensity={2.4} castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-bias={-.0005}/>
    <directionalLight position={[5,3,-4]} color="#d1e6ff" intensity={.65}/>
    <Navigation command={props.command} onReady={props.onReady} onFailure={props.onFailure} view={props.view}/>
    {props.view==='house'?<Exterior {...props}/>:<Assembly {...props}/>}
  </Canvas>;
}

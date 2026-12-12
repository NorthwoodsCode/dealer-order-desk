import {useEffect,useRef} from 'react';
import {Canvas,useThree,type ThreeEvent} from '@react-three/fiber';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Spherical,Vector3} from 'three';
import type {ProductConfiguration} from './client';

export interface SceneProps {
  configuration:ProductConfiguration; color:string; selected:string;
  onSelect:(id:string)=>void; onReady:()=>void; onFailure:()=>void;
  command:{id:number;action:string};
}
function Navigation({command,onReady,onFailure}:Pick<SceneProps,'command'|'onReady'|'onFailure'>){
  const {camera,gl,invalidate}=useThree();
  const controls=useRef<OrbitControls|null>(null);
  const callbacks=useRef({onReady,onFailure});callbacks.current={onReady,onFailure};
  useEffect(()=>{
    const orbit=new OrbitControls(camera,gl.domElement);controls.current=orbit;
    orbit.target.set(0,.25,0);orbit.enablePan=false;orbit.enableDamping=false;
    orbit.minDistance=4;orbit.maxDistance=11;orbit.minPolarAngle=.45;orbit.maxPolarAngle=1.8;
    const changed=()=>invalidate();orbit.addEventListener('change',changed);orbit.update();invalidate();
    let frame=0,active=true;
    const check=()=>{if(!active)return;if(gl.info.render.calls>0)callbacks.current.onReady();else frame=requestAnimationFrame(check);};
    frame=requestAnimationFrame(check);
    const lost=(e:Event)=>{e.preventDefault();callbacks.current.onFailure();};
    gl.domElement.addEventListener('webglcontextlost',lost);
    return ()=>{active=false;cancelAnimationFrame(frame);orbit.removeEventListener('change',changed);orbit.dispose();controls.current=null;gl.domElement.removeEventListener('webglcontextlost',lost);};
  },[camera,gl,invalidate]);
  useEffect(()=>{
    const orbit=controls.current;if(!orbit || !command.id)return;
    const offset=camera.position.clone().sub(orbit.target),s=new Spherical().setFromVector3(offset);
    if(command.action==='left')s.theta-=.3;
    if(command.action==='right')s.theta+=.3;
    if(command.action==='up')s.phi=Math.max(.45,s.phi-.2);
    if(command.action==='down')s.phi=Math.min(1.8,s.phi+.2);
    if(command.action==='in')s.radius=Math.max(4,s.radius*.85);
    if(command.action==='out')s.radius=Math.min(11,s.radius/ .85);
    if(command.action==='reset'||command.action==='angled'){camera.position.set(5,3.4,6.4);orbit.target.set(0,.25,0);}
    else if(command.action==='front'){camera.position.set(0,.25,7.2);orbit.target.set(0,.25,0);}
    else if(command.action==='detail'){camera.position.set(.85,1.5,4.15);orbit.target.set(-.65,.45,0);}
    else camera.position.copy(new Vector3().setFromSpherical(s).add(orbit.target));
    orbit.update();invalidate();
  },[command,camera,invalidate]);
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
export default function ProductScene(props:SceneProps){
  useEffect(()=>()=>{document.body.style.cursor='';},[]);
  return <Canvas frameloop="demand" dpr={[1,1.5]} shadows camera={{position:[5,3.4,6.4],fov:42,near:.1,far:100}}
    gl={{antialias:true,powerPreference:'low-power'}} aria-label="Interactive siding and trim assembly">
    <ambientLight intensity={1.6}/><directionalLight position={[3,7,5]} intensity={2.2} castShadow shadow-mapSize={[1024,1024]}/>
    <directionalLight position={[-4,2,-3]} intensity={.6}/>
    <Navigation command={props.command} onReady={props.onReady} onFailure={props.onFailure}/>
    <Assembly {...props}/>
  </Canvas>;
}

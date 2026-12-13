import {useId} from 'react';
import type {ProductConfiguration} from './client';

/** The same front elevation is used for both compared designs and the WebGL fallback. */
export function FacadeIllustration({configuration,color,label='Illustrative house exterior; approximate color, not to scale'}:{configuration:ProductConfiguration;color:string;label?:string}){
  const id=useId().replaceAll(':','');
  const trim=configuration.trim==='wide'?9:5;
  return <svg viewBox="0 0 640 400" role="img" aria-label={label} className="facade-illustration">
    <defs>
      <linearGradient id={`${id}-sky`} x2="0" y2="1"><stop stopColor="#edf3f4"/><stop offset="1" stopColor="#faf7f0"/></linearGradient>
      <linearGradient id={`${id}-glass`} x2="1" y2="1"><stop stopColor="#4e707b"/><stop offset="1" stopColor="#203a44"/></linearGradient>
      <pattern id={`${id}-siding`} width={configuration.profile==='lap'?400:29} height={configuration.profile==='lap'?12:400} patternUnits="userSpaceOnUse">
        <rect width="400" height="400" fill={color}/>
        {configuration.profile==='lap'?<><path d="M0 11.5H400" stroke="#000" opacity=".2"/><path d="M0 .8H400" stroke="#fff" opacity=".18"/></>:<><path d="M28.5 0V400" stroke="#000" opacity=".26"/><path d="M2 0V400" stroke="#fff" opacity=".18"/></>}
      </pattern>
    </defs>
    <rect width="640" height="400" fill={`url(#${id}-sky)`}/>
    <circle cx="518" cy="74" r="35" fill="#f6e7bf" opacity=".55"/>
    <path d="M0 296Q90 277 170 294T380 289T640 295V400H0Z" fill="#d7ded1"/>
    <path d="M0 324Q210 305 640 330V400H0Z" fill="#cad4c4"/>
    <ellipse cx="320" cy="324" rx="235" ry="19" fill="#324736" opacity=".12"/>
    <path d="M95 187L320 60L545 187V315H95Z" fill={`url(#${id}-siding)`}/>
    <path d="M80 187L320 49L560 187L550 202L320 69L90 202Z" fill="#343c42"/>
    <path d="M94 196L320 67L546 196" fill="none" stroke="#f2f0e8" strokeWidth="7"/>
    <path d="M100 198V315M540 198V315" stroke="#f2f0e8" strokeWidth={trim}/>
    <rect x="94" y="308" width="452" height="15" fill="#a6a8a2"/>
    {[[140,197],[400,197]].map(([x,y])=><g key={x}>
      <rect x={x-7} y={y-7} width="104" height="95" fill="#253c3d" opacity=".15"/>
      <rect x={x} y={y} width="90" height="78" fill={`url(#${id}-glass)`} stroke="#f2f0e8" strokeWidth={trim}/>
      <path d={`M${x+45} ${y}V${y+78}M${x} ${y+39}H${x+90}`} stroke="#f2f0e8" strokeWidth="3"/>
      <path d={`M${x+5} ${y+6}H${x+38}L${x+5} ${y+39}Z`} fill="#b1d0d4" opacity=".3"/>
      <rect x={x-7} y={y+83} width="104" height="7" rx="1" fill="#e6e5dd"/>
    </g>)}
    <rect x="289" y="218" width="62" height="96" fill="#374348" stroke="#f2f0e8" strokeWidth={trim}/>
    <rect x="299" y="230" width="42" height="34" fill={`url(#${id}-glass)`}/>
    <path d="M320 230V264M299 247H341" stroke="#e6e5dd" strokeWidth="2"/>
    <rect x="298" y="274" width="44" height="29" fill="none" stroke="#6c7779"/>
    <circle cx="341" cy="270" r="2" fill="#d7bd80"/>
    <path d="M270 213L320 179L370 213Z" fill="#343c42" stroke="#e9e7e0" strokeWidth="4"/>
    <rect x="291" y="128" width="58" height="42" rx="2" fill={`url(#${id}-glass)`} stroke="#f2f0e8" strokeWidth={trim-1}/>
    <path d="M320 129V168" stroke="#f2f0e8" strokeWidth="3"/>
    <path d="M281 323H359L381 400H260Z" fill="#e5e1d5"/>
    <path d="M277 319H363V329H277Z" fill="#c0c0b6"/>
    <path d="M272 329H368V337H272Z" fill="#d4d2c7"/>
    {[118,151,200,442,484,523].map((x,i)=><g key={x}><ellipse cx={x} cy="310" rx={i%2?21:17} ry="18" fill={i%2?'#607862':'#81916f'}/><ellipse cx={x-5} cy="304" rx="12" ry="11" fill="#9aa58a" opacity=".45"/></g>)}
    <path d="M60 319V249M580 319V246" stroke="#857863" strokeWidth="6"/>
    <ellipse cx="60" cy="236" rx="30" ry="43" fill="#728971"/><ellipse cx="580" cy="231" rx="28" ry="44" fill="#7b9278"/>
    <ellipse cx="53" cy="222" rx="19" ry="29" fill="#8fa187"/><ellipse cx="574" cy="217" rx="17" ry="27" fill="#9aa98e"/>
  </svg>;
}

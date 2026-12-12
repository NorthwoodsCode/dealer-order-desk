import type {ProductConfiguration} from './client';

export function ProductIllustration({configuration,color,selected='',label='Static illustration of siding, perimeter trim and a sample fastener pack'}:{configuration:ProductConfiguration;color:string;selected?:string;label?:string}){
  return <svg viewBox="0 0 620 380" role="img" aria-label={label}>
    <ellipse cx="310" cy="332" rx="250" ry="24" fill="#000" opacity=".07"/>
    <path d="M125 85 L455 85 L506 60 L177 60 Z" fill="#d9d5ce"/>
    <path d="M455 85 L506 60 L506 278 L455 305 Z" fill={color} stroke="#777" strokeWidth="2"/>
    <rect x="125" y="85" width="330" height="220" fill={color} stroke={selected==='siding'?'#c42430':'#726c64'} strokeWidth={selected==='siding'?4:1}/>
    {configuration.profile==='lap'?Array.from({length:8},(_,i)=><path key={i} d={`M125 ${110+i*25} H455`} stroke="#333" opacity=".28"/>):[205,375].map(x=><path key={x} d={`M${x} 85 V305`} stroke="#333" opacity=".28"/>)}
    <rect x="120" y="80" width="340" height="230" fill="none" stroke={selected==='trim'?'#c42430':'#eeece6'} strokeWidth={configuration.trim==='wide'?16:10}/>
    <rect x="235" y="130" width="110" height="105" fill="#344c57" stroke={selected==='trim'?'#c42430':'#eeece6'} strokeWidth={configuration.trim==='wide'?16:10}/>
    <path d="M54 280 L106 280 L118 268 L67 268 Z M106 280 L118 268 L118 308 L106 320 Z" fill="#89745d"/>
    <rect x="54" y="280" width="52" height="40" fill="#695946" stroke={selected==='fasteners'?'#c42430':'#695946'} strokeWidth="3"/>
  </svg>;
}

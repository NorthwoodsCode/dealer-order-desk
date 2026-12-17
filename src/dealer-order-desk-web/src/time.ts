const zone = 'America/Chicago';
const exact = new Intl.DateTimeFormat('en-US', {timeZone:zone,month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',timeZoneName:'short'});
const day = new Intl.DateTimeFormat('en-US', {timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
const dateLabel = new Intl.DateTimeFormat('en-US', {timeZone:zone,month:'short',day:'numeric',year:'numeric'});
const clock = new Intl.DateTimeFormat('en-US', {timeZone:zone,hour:'numeric',minute:'2-digit'});
const zonedClock = new Intl.DateTimeFormat('en-US', {timeZone:zone,hour:'numeric',minute:'2-digit',timeZoneName:'short'});
const offset = (d:Date) => zonedClock.formatToParts(d).find(p=>p.type==='timeZoneName')!.value;
export const centralClock = (value:string) => clock.format(new Date(value)).replace(':00','');
export const time = (value:string|null) => value ? exact.format(new Date(value)) : 'No successful verification';
export function age(value:string, now=Date.now()) {
  const minutes=Math.max(0,Math.floor((now-Date.parse(value))/60000));
  if(!minutes) return 'less than a minute ago';
  if(minutes<60) return `${minutes} minute${minutes===1?'':'s'} ago`;
  const hours=Math.floor(minutes/60);
  if(hours<24) return `${hours} hour${hours===1?'':'s'} ago`;
  const days=Math.floor(hours/24);return `${days} day${days===1?'':'s'} ago`;
}
export const verifiedMessage = (at:string,now=Date.now()) => now-Date.parse(at)<60000
  ? 'Order information verified just now.' : `Order information verified ${age(at,now)}.`;
export function arrivalWindow(start:string,end:string,now=Date.now()) {
  const a=new Date(start),b=new Date(end);
  const label=(d:Date)=>day.format(d)===day.format(new Date(now))?'Today':dateLabel.format(d);
  if(day.format(a)!==day.format(b)) return `${label(a)}, ${zonedClock.format(a)} – ${label(b)}, ${zonedClock.format(b)}`;
  // A repeated fall-back hour needs both zone abbreviations to remain unambiguous.
  if(offset(a)!==offset(b)) return `${label(a)}, ${zonedClock.format(a)} – ${zonedClock.format(b)}`;
  return `${label(a)}, ${clock.formatRange(a,b)} Central`;
}

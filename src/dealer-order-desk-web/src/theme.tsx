import { useEffect, useRef, useState } from 'react';

type Theme = 'light' | 'dark';
export function ThemeToggle() {
  const [theme,setTheme] = useState<Theme>(()=>document.documentElement.dataset.theme==='dark'?'dark':'light');
  const manual = useRef(document.documentElement.dataset.themePreference!=='system');
  function apply(next:Theme) {
    document.documentElement.dataset.theme=next;
    setTheme(next);
  }
  useEffect(()=>{
    const system=matchMedia('(prefers-color-scheme: dark)');
    const followSystem=()=>{if(!manual.current) apply(system.matches?'dark':'light');};
    followSystem();
    system.addEventListener('change',followSystem);
    return ()=>system.removeEventListener('change',followSystem);
  },[]);
  function toggle() {
    const next=theme==='dark'?'light':'dark';
    manual.current=true;
    document.documentElement.dataset.themePreference=next;
    apply(next);
    // Only this app's appearance preference is persisted; storage may be denied.
    try {localStorage.setItem('dealer-order-desk:theme',next);} catch {}
  }
  return <button type="button" className="theme-toggle" aria-pressed={theme==='dark'} onClick={toggle}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11Z"/></svg>
    Dark theme
  </button>;
}

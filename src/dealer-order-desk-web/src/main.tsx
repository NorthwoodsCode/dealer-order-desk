import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { client } from './client';
function Gate() {
  const [result, setResult] = useState('Starting real C# runtime…');
  useEffect(() => { void (async () => {
    const runtime = await client.getRuntimeInfo();
    const fresh = await client.getOrder('DEMO-1042');
    await client.setScenario('outage');
    const cached = await client.getOrder('DEMO-1042');
    setResult(JSON.stringify({ runtime, fresh, cached }, null, 2));
  })().catch(e => setResult(String(e))); }, []);
  return <main><h1>Dealer Order Desk — in progress</h1><p>G0: React → real C# services → WebAssembly</p><pre data-testid="gate">{result}</pre></main>;
}
createRoot(document.getElementById('root')!).render(<Gate />);

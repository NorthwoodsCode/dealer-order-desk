import { test, expect } from '@playwright/test';
test('G0: Release React invokes C# for a fresh read and real saved fallback', async ({page}) => {
  const errors: string[] = [];
  const wasm: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.url().endsWith('.wasm')) wasm.push(r.url()); });
  await page.goto('');
  await expect(page.getByTestId('gate')).toContainText('"cached"');
  const proof = JSON.parse(await page.getByTestId('gate').innerText());
  expect(proof.runtime.dotnetVersion).toMatch(/^10\./);
  expect(proof.fresh.outcome).toBe('fresh');
  expect(proof.cached.order).toEqual(proof.fresh.order);
  expect(proof.cached.lastVerifiedAt).toBe(proof.fresh.lastVerifiedAt);
  expect(proof.cached.supportReference).toMatch(/^DOD-/);
  expect(wasm.length).toBeGreaterThan(0);
  expect(wasm.every(u => u.includes('/dealer-order-desk/runtime/'))).toBeTruthy();
  expect(errors).toEqual([]);
  console.log(JSON.stringify({gate: 'G0', runtime: proof.runtime, outcome: proof.cached.outcome, wasmAssets: wasm.length}));
});

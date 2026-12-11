import { test, expect, type Page } from '@playwright/test';
import { boot, controls } from './workflow.mjs';

// Exercise the running, trimmed C# exports directly; no replacement business responses.
async function dispatch(page: Page, operation: string, json = '{}') {
  return page.evaluate(async ({ operation, json }) => {
    const runtime = (globalThis as any).getDotnetRuntime(0);
    const exports = await runtime.getAssemblyExports('DealerOrderDesk.Wasm');
    return JSON.parse(await exports.DealerOrderDesk.Wasm.Program.Dispatch(operation, json));
  }, { operation, json });
}

test('review: a new failed attempt clears the previous reference copy confirmation', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await boot(page);
  await controls(page);
  await page.getByRole('button', { name: 'Uncached outage', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Order status temporarily unavailable' })).toBeVisible();
  const first = await page.getByLabel('Support reference', { exact: true }).inputValue();
  await page.getByRole('button', { name: 'Copy reference', exact: true }).click();
  await expect(page.getByText('Reference copied.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(first);
  await page.getByRole('button', { name: 'Refresh status', exact: true }).click();
  await expect(page.getByLabel('Support reference', { exact: true })).not.toHaveValue(first);
  await expect(page.getByText('Reference copied.', { exact: true })).toHaveCount(0);
});

test('review: trimmed bridge rejects malformed input and enforces account/role rules without the UI', async ({ page }) => {
  await boot(page);
  const before = (await dispatch(page, 'getDemoStatus')).demo;
  for (const [operation, json] of [
    ['arbitraryMethod', '{}'], ['selectPersona', '{"personaId":"admin"}'],
    ['listOrders', '{"search":null}'], ['listOrders', '{"status":"invented"}'],
    ['getOrder', '{"orderId":42}'], ['getOrder', '{bad json'],
    ['listOrders', JSON.stringify({ search: 'x'.repeat(101) })],
  ]) {
    const result = await dispatch(page, operation, json);
    expect(result.error).toBeTruthy();
    expect(result.detail).toBeNull();
  }
  expect((await dispatch(page, 'getDemoStatus')).demo).toEqual(before);
  expect((await dispatch(page, 'getOrder', '{"orderId":"DEMO-2042"}')).detail.outcome).toBe('not_found');
  expect((await dispatch(page, 'getSupportRequest', '{"reference":"unknown"}')).support.outcome).toBe('forbidden');
  expect((await dispatch(page, 'listOrders', '{}')).orders).toHaveLength(4);
  await dispatch(page, 'selectPersona', '{"personaId":"support-agent"}');
  expect((await dispatch(page, 'listOrders', '{}')).orders).toHaveLength(6);
  const order = (await dispatch(page, 'getOrder', '{"orderId":"DEMO-1042"}')).detail;
  expect(order.order.lines.map((line: { remaining: number }) => line.remaining)).toEqual([8, 0, 0]);
  expect(order.lastVerifiedAt).toMatch(/(?:Z|\+00:00)$/);
});

test('review: Back/Forward, stale references after reload and independent browser sessions', async ({ page, browser, baseURL }) => {
  await boot(page);
  await page.getByRole('link', { name: 'DEMO-1042', exact: true }).click();
  await expect(page.getByText('Order information verified just now.', { exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Orders', exact: true })).toBeVisible();
  await page.goForward();
  await expect(page.getByText('Order information verified just now.', { exact: true })).toBeVisible();
  await controls(page);
  await page.getByRole('button', { name: 'Uncached outage', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Order status temporarily unavailable' })).toBeVisible();
  const reference = await page.getByLabel('Support reference', { exact: true }).inputValue();
  const run = await page.getByTestId('run-id').textContent();
  const other = await browser.newContext();
  try {
    const independent = await other.newPage();
    await boot(independent, baseURL);
    expect(await independent.getByTestId('run-id').textContent()).not.toBe(run);
    expect((await dispatch(independent, 'getDemoStatus')).demo.sourceAvailable).toBe(true);
    await dispatch(independent, 'selectPersona', '{"personaId":"support-agent"}');
    expect((await dispatch(independent, 'getSupportRequest', JSON.stringify({ reference }))).support.outcome).toBe('not_found');
  } finally { await other.close(); }
  await page.getByRole('button', { name: 'Investigate as demo support' }).click();
  await expect(page.getByLabel('Support reference', { exact: true })).toHaveValue(reference);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Support access required' })).toBeVisible();
  await page.getByRole('button', { name: 'Investigate as demo support' }).click();
  await expect(page.getByRole('heading', { name: 'Reference not found' })).toBeVisible();
});

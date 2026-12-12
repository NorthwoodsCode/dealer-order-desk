import { expect } from '@playwright/test';
export async function controls(page, open = true) {
  const panel = page.locator('.demo-controls');
  if ((await panel.getAttribute('open') !== null) !== open) await panel.locator(':scope > summary').click();
}
export async function boot(page, url = '') {
  await page.goto(url);
  await expect(page.getByRole('heading', {name:'Orders',exact:true})).toBeVisible({timeout:15000});
  await expect(page.getByRole('link',{name:'DEMO-1042',exact:true})).toBeVisible();
  await expect(page.getByTestId('runtime-ready')).toContainText('Connected · .NET 10.');
}
export async function mainWorkflow(page, capture = async () => {}) {
  await controls(page);
  await page.getByRole('button',{name:'Reset demo',exact:true}).click();
  await expect(page.getByRole('link',{name:'DEMO-1042',exact:true})).toBeVisible();
  await controls(page,false);
  await capture('orders');
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  const verified = await page.getByTestId('verified-at').innerText();
  const sourceUpdated = await page.getByTestId('source-updated-at').innerText();
  const lines = await page.locator('.lines-table').innerText();
  await capture('fresh-order');
  await controls(page);
  await page.getByRole('button',{name:'Simulate source outage',exact:true}).click();
  await expect(page.getByText('Source outage simulated. Refresh the order to see the result.')).toBeVisible();
  // Scenario toggling must not perform a read or clear a successful result.
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  await controls(page,false);
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Showing last verified information'})).toBeVisible();
  expect(await page.getByTestId('verified-at').innerText()).toBe(verified);
  expect(await page.getByTestId('source-updated-at').innerText()).toBe(sourceUpdated);
  expect(await page.locator('.lines-table').innerText()).toBe(lines);
  const reference = await page.getByLabel('Support reference',{exact:true}).inputValue();
  expect(reference).toMatch(/^DOD-[0-9A-F]{32}$/);
  await capture('cached-order');
  await page.getByRole('button',{name:'Investigate as demo support'}).click();
  await expect(page.getByRole('heading',{name:'Support investigation',exact:true})).toBeVisible();
  await expect(page.getByLabel('Support reference',{exact:true})).toHaveValue(reference);
  await expect(page.getByText('Yes — preserved without changes',{exact:true})).toBeVisible();
  await expect(page.locator('.diagnostic-grid')).toContainText(verified);
  await capture('support-investigation');
  await controls(page);
  await page.getByRole('button',{name:'Restore source',exact:true}).click();
  await expect(page.getByText('Source restored. Refresh the order to verify it again.')).toBeVisible();
  await controls(page,false);
  await page.getByRole('button',{name:'Return to dealer order'}).click();
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  await expect(page.getByLabel('Support reference',{exact:true})).toHaveCount(0);
  expect(await page.getByTestId('source-updated-at').innerText()).toBe(sourceUpdated);
  expect(await page.locator('.lines-table').innerText()).toBe(lines);
  return {reference,verified,recoveredAt:await page.getByTestId('verified-at').innerText(),sourceUpdated};
}

export async function trackingControl(page,name) {
  await controls(page);
  await page.getByRole('button',{name,exact:true}).click();
  await controls(page,false);
}

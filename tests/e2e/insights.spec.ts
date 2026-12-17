import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {boot,controls} from './workflow.mjs';
import {insightsWorkflow} from './insights-workflow.mjs';

async function evidence(page:Page){
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download evidence JSON'}).click();
  const download=await pending;return JSON.parse(await readFile((await download.path())!,'utf8'));
}
test('insights: measured workflow, reproducible examples, filters and complete evidence',async({page})=>{
  await boot(page);await insightsWorkflow(page);
  const example=await evidence(page);
  expect(example.source).toBe('example');expect(example.checks).toHaveLength(100);
  expect(example.dealers).toHaveLength(20);expect(example.orders).toHaveLength(200);
  expect(example.tickets).toHaveLength(18);expect(example.deliveries).toHaveLength(22);
  expect(example.metrics.find((m:any)=>m.id==='arrival').denominator).toBe(20);
  await page.locator('.insights-filter-disclosure>summary').click();
  await page.getByLabel('Feed for check metrics').selectOption('tracking');
  await expect(page.getByTestId('value-reliability')).toHaveText('70%');
  await expect(page.getByTestId('value-adoption')).toHaveText('60%');
  await expect(page.getByTestId('value-speed')).toHaveText('Not measured');
  await page.getByLabel('Feed for check metrics').selectOption('all');
  await page.getByLabel('Order age threshold for analysis').selectOption('30');
  await expect(page.getByTestId('value-freshness')).toHaveText('9.5%');
  await page.getByRole('button',{name:'This demo session',exact:true}).click();
  await expect(page.locator('.insights-provenance')).toContainText('These demo metrics stay in this browser');
  await expect(page.locator('.insights-provenance')).toContainText('Umami separately counts pageviews and quote saves');
  await expect(page.getByTestId('value-reliability')).toHaveText('66.7%');
  const session=await evidence(page);
  expect(session.checks).toHaveLength(3);expect(session.feedback).toHaveLength(1);
  expect(session.investigations).toHaveLength(1);expect(session.journeys).toHaveLength(1);
  expect(session.dealers).toHaveLength(0);expect(session.deliveries).toHaveLength(0);
  await page.getByRole('button',{name:'Refresh metrics',exact:true}).click();
  await expect(page.getByTestId('value-reliability')).toHaveText('66.7%');
  expect((await evidence(page)).checks).toHaveLength(3);
  await page.reload();
  await expect(page.getByTestId('value-reliability')).toHaveText('Not measured');
});
test('insights: settled searches, feedback updates, account scope and reset',async({page})=>{
  await boot(page);
  await page.getByLabel('Search orders').pressSequentially('NO-SUCH-ORDER',{delay:15});
  await expect(page.getByRole('heading',{name:'No matching orders'})).toBeVisible();
  await page.getByRole('link',{name:'Portal insights',exact:true}).click();
  await expect(page.getByTestId('value-search')).toHaveText('100%');
  expect((await evidence(page)).searches).toHaveLength(1);
  await page.getByRole('link',{name:'Orders',exact:true}).click();
  await page.getByRole('button',{name:'Clear filters',exact:true}).first().click();
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await page.getByRole('button',{name:'Yes, I found it',exact:true}).click();
  await expect(page.getByRole('button',{name:'Yes, I found it',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Not yet',exact:true}).click();
  await expect(page.getByRole('button',{name:'Not yet',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('link',{name:'Portal insights',exact:true}).click();
  await expect(page.getByTestId('value-self-service')).toHaveText('0%');
  expect((await evidence(page)).feedback).toHaveLength(1);
  await controls(page);await page.getByLabel('Demo persona').selectOption('dealer-b');await controls(page,false);
  await page.getByRole('link',{name:'DEMO-2042',exact:true}).click();
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Portal insights',exact:true}).click();
  await expect(page.getByTestId('value-reliability')).toHaveText('100%');
  const scoped=await evidence(page);expect(scoped.checks).toHaveLength(1);expect(scoped.checks[0].accountId).toBe('DEALER-B');
  expect(scoped.searches).toHaveLength(0);expect(scoped.feedback).toHaveLength(0);
  await controls(page);await page.getByRole('button',{name:'Reset demo',exact:true}).click();await controls(page,false);
  await page.getByRole('link',{name:'Portal insights',exact:true}).click();
  await expect(page.getByTestId('value-reliability')).toHaveText('Not measured');
});
test('insights: keyboard disclosures, themes and responsive evidence',async({page})=>{
  await boot(page);await page.getByRole('link',{name:'Portal insights',exact:true}).click();
  const source=page.getByRole('button',{name:'Fictional business example',exact:true});
  await source.focus();await page.keyboard.press('Space');
  await expect(page.getByTestId('value-adoption')).toHaveText('60%');
  const summary=page.getByTestId('metric-adoption').locator('summary');await summary.focus();await page.keyboard.press('Enter');
  await expect(page.getByTestId('metric-adoption')).toContainText('12 of 20 fictional');
  await page.locator('.insights-records>summary').click();
  await page.getByLabel('Record type').selectOption('dealers');
  await expect(page.getByLabel('Source record preview')).toContainText('EX-DEALER-01');
  await page.getByRole('button',{name:'Dark theme',exact:true}).click();
  for(const size of [{width:1180,height:820},{width:768,height:1024},{width:390,height:844}]){
    await page.setViewportSize(size);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await expect(page.getByTestId('value-adoption')).toBeVisible();
  }
});

test('insights: feedback works after an uncached order recovers in place',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await boot(page);
  await controls(page);
  await page.getByRole('button',{name:'Uncached outage',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Order status temporarily unavailable'})).toBeVisible();
  await expect(page.locator('.order-feedback')).toHaveCount(0);
  await page.getByRole('button',{name:'Restore source',exact:true}).click();
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Not yet',exact:true}).click();
  await page.getByLabel('What was missing?').selectOption('stock');
  await expect(page.getByLabel('What was missing?')).toHaveValue('stock');
  await page.getByRole('link',{name:'Portal insights',exact:true}).click();
  const session=await evidence(page);
  const recovered=session.checks.find((check:any)=>check.orderId==='DEMO-1044'&&check.outcome==='fresh');
  expect(recovered).toBeDefined();
  expect(session.feedback).toEqual([expect.objectContaining({
    checkId:recovered.id,orderId:'DEMO-1044',answered:false,reason:'stock'
  })]);
  expect(errors).toEqual([]);
});

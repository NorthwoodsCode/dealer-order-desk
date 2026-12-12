import {test,expect} from '@playwright/test';
import {boot,controls,mainWorkflow} from './workflow.mjs';

test('B1 B2 B5: real runtime, full recovery twice, matching diagnostics and build',async({page,request})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  await boot(page);
  const build = await (await request.get('build.json')).json();
  await expect(page.getByTestId('build-id')).toHaveText(build.buildId);
  const firstRun=await page.getByTestId('run-id').textContent();
  const first=await mainWorkflow(page);
  const second=await mainWorkflow(page);
  expect(second.reference).not.toBe(first.reference);
  expect(await page.getByTestId('run-id').textContent()).not.toBe(firstRun);
  await controls(page);
  await page.getByLabel('Demo persona').selectOption('support-agent');
  await expect(page.getByRole('heading',{name:'Orders',exact:true})).toBeVisible();
  await page.evaluate(ref=>{location.hash=`#/support/requests/${ref}`;},second.reference);
  await expect(page.getByLabel('Support reference',{exact:true})).toHaveValue(second.reference);
  await page.evaluate(ref=>{location.hash=`#/support/requests/${ref}`;},first.reference);
  await expect(page.getByRole('heading',{name:'Reference not found'})).toBeVisible();
  expect(errors).toEqual([]);
});

test('B3: uncached failure invents no dynamic details, is investigated and recovers',async({page})=>{
  await boot(page); await controls(page);
  await page.getByRole('button',{name:'Uncached outage',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Order status temporarily unavailable'})).toBeVisible();
  await expect(page.locator('.lines-table')).toHaveCount(0);
  await expect(page.getByTestId('verified-at')).toHaveCount(0);
  await expect(page.locator('.timeline')).toHaveCount(0);
  const ref=await page.getByLabel('Support reference',{exact:true}).inputValue();
  await page.getByRole('button',{name:'Investigate as demo support'}).click();
  await expect(page.getByLabel('Support reference',{exact:true})).toHaveValue(ref);
  await expect(page.getByText('No — no details were invented',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Restore source',exact:true}).click();
  await page.getByRole('button',{name:'Return to dealer order'}).click();
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  await expect(page.locator('.order-overview .badge')).toHaveText('Processing');
});

test('B4: saved filters, search, Back and functional account rules',async({page})=>{
  await boot(page);
  await page.getByRole('combobox',{name:'Last verified status',exact:true}).selectOption('Not checked');
  await expect(page.locator('.orders-table tbody tr')).toHaveCount(2);
  await page.getByLabel('Search orders').fill('sample-318');
  await expect(page.locator('.orders-table tbody tr')).toHaveCount(1);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading',{name:'No matching orders'})).toBeVisible();
  await page.getByRole('button',{name:'Clear filters',exact:true}).first().click();
  await expect(page.locator('.orders-table tbody tr')).toHaveCount(4);
  await expect(page.locator('.orders-table')).toContainText('Partially shipped');
  await controls(page); await page.getByLabel('Demo persona').selectOption('dealer-b');
  await expect(page.locator('.orders-table tbody tr')).toHaveCount(2);
  await expect(page.locator('.orders-table')).not.toContainText('DEMO-1042');
  await expect(page.getByRole('button',{name:'Uncached outage',exact:true})).toBeDisabled();
  await page.evaluate(()=>{location.hash='#/orders/DEMO-1042';});
  await expect(page.getByText("This order isn't available for this account.",{exact:true})).toBeVisible();
  await expect(page.locator('.lines-table')).toHaveCount(0);
  await page.reload(); // New default Dealer A session resolves the requested route.
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  await page.evaluate(()=>{location.hash='#/orders/DEMO-2042';});
  await expect(page.getByText("This order isn't available for this account.",{exact:true})).toBeVisible();
});

test('B5: pending reads cannot replace current navigation, persona, scenario or reset',async({page})=>{
  await boot(page); await controls(page);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await page.getByLabel('Demo persona').selectOption('dealer-b');
  await expect(page.locator('.orders-table')).toContainText('DEMO-2042');
  await expect(page.locator('.lines-table')).toHaveCount(0);
  await page.getByRole('button',{name:'Reset demo',exact:true}).click();
  // Establish the outage before opening the uncached order; click speed must not choose the expected state.
  await page.getByRole('button',{name:'Simulate source outage',exact:true}).click();
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Order status temporarily unavailable'})).toBeVisible();
  await page.getByRole('button',{name:'Restore source',exact:true}).click();
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();
  await page.getByRole('button',{name:'Reset demo',exact:true}).click();
  await expect(page.locator('.orders-table tbody tr')).toHaveCount(4);
  await expect(page.locator('.orders-table').getByText('Not checked',{exact:true})).toHaveCount(2);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await page.getByRole('link',{name:'Back to orders'}).click();
  await expect(page.getByRole('heading',{name:'Orders',exact:true})).toBeVisible();
  await expect(page.locator('.orders-table tbody tr')).toHaveCount(4);
  await expect(page.locator('.lines-table')).toHaveCount(0);
});

test('B6: static runtime assets use the project prefix and correct MIME types',async({page,request})=>{
  const responses:{url:string;status:number;type:string}[]=[];
  const failures:string[]=[];
  page.on('response',r=>responses.push({url:r.url(),status:r.status(),type:r.headers()['content-type']||''}));
  page.on('requestfailed',r=>failures.push(r.url()));
  await boot(page);
  const origin = new URL(page.url()).origin;
  expect(responses.filter(r=>r.url.endsWith('.wasm')).length).toBeGreaterThan(0);
  for (const r of responses) {
    expect(r.url.startsWith(origin+'/dealer-order-desk/')).toBeTruthy();
    expect(r.status).toBe(200);
    if(r.url.endsWith('.wasm')) expect(r.type).toContain('application/wasm');
    if(r.url.endsWith('.js')) expect(r.type).toMatch(/javascript/);
    expect(r.url).not.toMatch(/\/api\/|@vite|localhost:5/);
  }
  expect(failures).toEqual([]);
  const missing=await request.get('runtime/missing.wasm');
  expect(missing.status()).toBe(404);
});

for(const viewport of [{width:1180,height:820},{width:1024,height:768},{width:768,height:1024},{width:390,height:844}]) {
  test(`B7: usable touch layout ${viewport.width}x${viewport.height}, rotation and clipboard fallback`,async({browser})=>{
    const context=await browser.newContext({viewport,hasTouch:true});
    const page=await context.newPage();
    await page.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('Clipboard denied'))},configurable:true});});
    await boot(page,process.env.LIVE_URL || 'http://127.0.0.1:4173/dealer-order-desk/');
    const overflow=()=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
    expect(await overflow()).toBe(false);
    await page.getByRole('link',{name:'DEMO-1042',exact:true}).tap();
    await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
    const run=await page.getByTestId('run-id').textContent();
    await controls(page);await page.getByRole('button',{name:'Simulate source outage',exact:true}).tap();
    await controls(page,false);await page.getByRole('button',{name:'Refresh status',exact:true}).tap();
    await expect(page.getByRole('heading',{name:'Showing last verified information'})).toBeVisible();
    await page.getByRole('button',{name:'Copy reference'}).tap();
    await expect(page.getByText('Copy unavailable.',{exact:false})).toBeVisible();
    expect(await page.getByLabel('Support reference',{exact:true}).evaluate((el:HTMLInputElement)=>el.selectionEnd!-el.selectionStart!)).toBe(36);
    expect(await overflow()).toBe(false);
    const target=await page.getByRole('button',{name:'Refresh status',exact:true}).boundingBox();
    expect(target!.height).toBeGreaterThanOrEqual(44);
    await page.setViewportSize({width:viewport.height,height:viewport.width});
    expect(await page.getByTestId('run-id').textContent()).toBe(run);
    expect(await overflow()).toBe(false);
    await page.getByRole('button',{name:'Investigate as demo support'}).tap();
    await expect(page.getByText('Yes — preserved without changes',{exact:true})).toBeVisible();
    expect(await overflow()).toBe(false);
    await context.close();
  });
}

test('B8: failed runtime download shows startup recovery and no fake business data',async({page})=>{
  await page.route('**/dotnet.js',route=>route.abort('failed'));
  await page.goto('');
  await expect(page.getByRole('heading',{name:'We couldn’t start the application'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Reload application'})).toBeVisible();
  await expect(page.locator('.orders-table')).toHaveCount(0);
  await expect(page.getByTestId('runtime-ready')).toHaveCount(0);
  await page.unroute('**/dotnet.js');
  await page.getByRole('button',{name:'Reload application'}).click();
  await expect(page.getByRole('link',{name:'DEMO-1042',exact:true})).toBeVisible();
});

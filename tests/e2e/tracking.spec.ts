import {test,expect} from '@playwright/test';
import {boot,controls,trackingControl} from './workflow.mjs';
import {trackingWorkflow} from './tracking-workflow.mjs';

// Deterministic tile transport for browser behavior tests; real geographic tiles
// are checked separately in the live deployment. No bulk requests to the provider.
const tileImage=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
test.beforeEach(async({page})=>{
  await page.route('https://tile.openstreetmap.org/**',route=>route.fulfill({contentType:'image/png',body:tileImage}));
});

test('delivery map: keyboard controls, verified progress, saved position and endpoint semantics',async({page})=>{
  await boot(page);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await page.getByRole('link',{name:'Track shipment',exact:true}).click();
  await page.getByLabel('Auto-refresh every 15 seconds').uncheck();
  const stage=page.locator('.route-map-stage'),map=page.locator('.delivery-basemap');
  await expect(stage).toHaveAttribute('data-map-state','ready');
  await expect(page.getByTestId('route-progress')).toHaveText('0%');
  const zoom=Number(await map.getAttribute('data-zoom'));
  await page.getByRole('button',{name:'Zoom in on delivery map',exact:true}).focus();
  await page.keyboard.press('Enter');
  await expect(map).toHaveAttribute('data-zoom',String(zoom+1));
  await page.getByRole('button',{name:'Fit route',exact:true}).click();
  await expect(map).toHaveAttribute('data-zoom',String(zoom));
  await trackingControl(page,'Advance simulated location');
  await expect(page.getByTestId('route-progress')).toHaveText('20%');
  await expect(page.locator('.route-checkpoint')).toHaveText('Checkpoint 2 of 6 · 4 remaining');
  const position=await page.getByTestId('vehicle-marker').getAttribute('data-position');
  await trackingControl(page,'Simulate tracking outage');
  await expect(page.getByTestId('route-progress')).toHaveText('20%');
  await expect(page.locator('.route-detail')).toContainText('LAST VERIFIED STATE');
  await expect(page.getByTestId('vehicle-marker')).toHaveAttribute('data-position',position!);
  await expect(page.getByTestId('vehicle-marker')).toHaveClass(/is-saved/);
  await trackingControl(page,'Restore tracking feed');
  for(let i=0;i<5;i++){
    const before=Number((await page.getByTestId('route-progress').innerText()).replace('%',''));
    if(before===100)break;
    await trackingControl(page,'Advance simulated location');
    await expect.poll(async()=>Number((await page.getByTestId('route-progress').innerText()).replace('%',''))).toBeGreaterThan(before);
  }
  await expect(page.getByTestId('route-progress')).toHaveText('100%');
  await expect(page.locator('.route-detail')).toContainText('Endpoint reached · delivery unconfirmed');
  await page.getByRole('link',{name:'View order quantities'}).click();
  await expect(page.locator('.lines-table')).toContainText('Sample siding panel');
});

test('delivery map: tile failure and retry preserve tracking, including no verified position',async({page})=>{
  await page.route('https://tile.openstreetmap.org/**',route=>route.abort());
  await boot(page);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await page.getByRole('link',{name:'Track shipment',exact:true}).click();
  await page.getByLabel('Auto-refresh every 15 seconds').uncheck();
  await expect(page.locator('.route-map-stage')).toHaveAttribute('data-map-state','unavailable');
  await expect(page.getByTestId('vehicle-marker')).toHaveCount(1);
  await expect(page.getByRole('heading',{name:'Simulated vehicle in transit',exact:true})).toBeVisible();
  const position=await page.getByTestId('vehicle-marker').getAttribute('data-position');
  const verified=await page.getByTestId('location-verified').getAttribute('data-timestamp');
  await page.unroute('https://tile.openstreetmap.org/**');
  await page.route('https://tile.openstreetmap.org/**',route=>route.fulfill({contentType:'image/png',body:tileImage}));
  await page.getByRole('button',{name:'Retry map',exact:true}).click();
  await expect(page.locator('.route-map-stage')).toHaveAttribute('data-map-state','ready');
  await expect(page.getByTestId('vehicle-marker')).toHaveCount(1);
  await expect(page.getByTestId('vehicle-marker')).toHaveAttribute('data-position',position!);
  await expect(page.getByTestId('location-verified')).toHaveAttribute('data-timestamp',verified!);
  await trackingControl(page,'Uncached tracking outage');
  await expect(page.getByTestId('vehicle-marker')).toHaveCount(0);
  await expect(page.getByTestId('route-progress')).toHaveText('Unavailable');
  await expect(page.locator('.route-current-stop')).toContainText('Awaiting verification');
});

test('tracking: real C# playback, preserved outage data, matching support and recovery',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await boot(page);
  await trackingWorkflow(page);
  expect(errors).toEqual([]);
});

test('tracking: uncached outage, separate order feed, reset, direct reload and account scoping',async({page})=>{
  await boot(page);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await page.getByRole('link',{name:'Track shipment',exact:true}).click();
  await page.getByLabel('Auto-refresh every 15 seconds').uncheck();
  await trackingControl(page,'Uncached tracking outage');
  await expect(page.getByRole('heading',{name:'No verified location available',exact:true})).toBeVisible();
  await expect(page.getByTestId('vehicle-marker')).toHaveCount(0);
  await expect(page.getByTestId('arrival-window')).toHaveText('Unavailable');
  await expect(page.getByTestId('location-verified')).toHaveText('No successful verification');
  await page.getByRole('link',{name:'Back to order'}).click();
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  await controls(page);
  await page.getByRole('button',{name:'Simulate source outage',exact:true}).click();
  await controls(page,false);
  await page.getByRole('link',{name:'Track shipment',exact:true}).click();
  await trackingControl(page,'Restore tracking feed');
  await expect(page.getByRole('heading',{name:'Simulated vehicle in transit'})).toBeVisible();
  await trackingControl(page,'Advance simulated location');
  await page.reload();
  await expect(page.getByTestId('vehicle-marker')).toHaveAttribute('data-position','44.62,-89.83');
  await controls(page);
  await expect(page.getByRole('button',{name:'Simulate tracking outage',exact:true})).toBeEnabled();
  await page.getByLabel('Demo persona').selectOption('dealer-b');
  await expect(page.getByRole('heading',{name:'Orders',exact:true})).toBeVisible();
  await page.evaluate(()=>{location.hash='#/orders/DEMO-1042/tracking';});
  await expect(page.getByText("This order isn't available for this account.",{exact:true})).toBeVisible();
  await expect(page.getByTestId('vehicle-marker')).toHaveCount(0);
  await expect(page.locator('.shipment-summary')).toHaveCount(0);
  await page.evaluate(()=>{location.hash='#/orders/DEMO-2042/tracking';});
  await expect(page.getByText('This fictional order has no tracking example. Open DEMO-1042 to explore shipment tracking.')).toBeVisible();
});

test('tracking: automatic polling advances real C# playback and stops on navigation',async({page})=>{
  test.setTimeout(45000);
  await boot(page);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await page.getByRole('link',{name:'Track shipment',exact:true}).click();
  const marker=page.getByTestId('vehicle-marker');
  await expect(marker).toHaveAttribute('data-position','44.62,-89.83');
  await expect(marker).not.toHaveAttribute('data-position','44.62,-89.83',{timeout:22000});
  await page.getByRole('link',{name:'Back to order'}).click();
  await expect(page.getByRole('heading',{name:'DEMO-1042',exact:true})).toBeVisible();
  await expect(page.getByTestId('vehicle-marker')).toHaveCount(0);
});

test('tracking: tablet and narrow touch layouts, keyboard theme choice and saved marker',async({browser,baseURL})=>{
  const context=await browser.newContext({viewport:{width:768,height:1024},hasTouch:true,colorScheme:'dark'});
  const page=await context.newPage();
  await boot(page,baseURL!);
  await trackingWorkflow(page,async(state:string)=>{
    if(state==='tracking' || state==='tracking-outage'){
      for(const size of [{width:1180,height:820},{width:768,height:1024},{width:390,height:844}]){
        await page.setViewportSize(size);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
        const button=await page.getByRole('button',{name:'Check location',exact:true}).boundingBox();
        expect(button!.height).toBeGreaterThanOrEqual(44);
      }
      const before=await page.getByTestId('vehicle-marker').getAttribute('data-position');
      const toggle=page.getByRole('button',{name:'Dark theme',exact:true});
      await toggle.focus();await page.keyboard.press('Space');
      await expect(toggle).toHaveAttribute('aria-pressed','false');
      await expect(page.getByTestId('vehicle-marker')).toHaveAttribute('data-position',before);
      await toggle.click();
      await page.setViewportSize({width:768,height:1024});
    }
  });
  await context.close();
});

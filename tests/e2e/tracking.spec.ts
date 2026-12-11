import {test,expect} from '@playwright/test';
import {boot,controls} from './workflow.mjs';
import {trackingWorkflow} from './tracking-workflow.mjs';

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
  await page.getByRole('button',{name:'Uncached tracking outage',exact:true}).click();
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
  await page.getByRole('button',{name:'Restore tracking feed',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Simulated vehicle in transit'})).toBeVisible();
  await page.getByRole('button',{name:'Advance simulated location',exact:true}).click();
  await page.reload();
  await expect(page.getByTestId('vehicle-marker')).toHaveAttribute('data-position','44.62,-89.83');
  await expect(page.getByRole('button',{name:'Simulate tracking outage',exact:true})).toBeEnabled();
  await controls(page);
  await page.getByLabel('Demo persona').selectOption('dealer-b');
  await expect(page.getByRole('heading',{name:'Orders',exact:true})).toBeVisible();
  await page.evaluate(()=>{location.hash='#/orders/DEMO-1042/tracking';});
  await expect(page.getByText("This order isn't available for this account.",{exact:true})).toBeVisible();
  await expect(page.getByTestId('vehicle-marker')).toHaveCount(0);
  await expect(page.locator('.shipment-contents')).toHaveCount(0);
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

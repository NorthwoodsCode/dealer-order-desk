import {test,expect} from '@playwright/test';
import {boot,controls,trackingControl} from './workflow.mjs';
import {journeyWorkflow,startJourney,scenarioNames} from './journey-workflow.mjs';

for(const id of Object.keys(scenarioNames)) test(`journey: ${id} uses real C# results`,async({page})=>{
  await boot(page);const before=await page.getByTestId('run-id').textContent();
  await journeyWorkflow(page,id);
  expect(await page.getByTestId('run-id').textContent()).not.toBe(before);
});

test('journey: dismissal, reset, navigation and a later run cannot fabricate completion',async({page})=>{
  await boot(page);await startJourney(page,'saved');
  await expect(page.getByRole('complementary',{name:'Customer journey guide'})).toContainText('Explain the partial shipment.');
  await page.getByRole('link',{name:'← Back to orders',exact:true}).click();
  await expect(page.getByRole('complementary',{name:'Customer journey guide'})).toHaveCount(0);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await expect(page.getByRole('button',{name:'Refresh status',exact:true})).toBeEnabled();
  await expect(page.getByRole('complementary',{name:'Customer journey guide'})).toContainText('Explain the partial shipment.');
  await controls(page);await page.getByRole('button',{name:'Simulate source outage',exact:true}).click();await controls(page,false);
  await expect(page.getByRole('complementary',{name:'Customer journey guide'})).toContainText('Explain the partial shipment.');
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();
  const ref=await page.getByLabel('Support reference',{exact:true}).inputValue();
  const run=await page.getByTestId('run-id').textContent();
  await page.getByRole('button',{name:'Dismiss guide',exact:true}).click();
  await expect(page.getByRole('complementary',{name:'Customer journey guide'})).toHaveCount(0);
  await expect(page.getByLabel('Support reference',{exact:true})).toHaveValue(ref);
  expect(await page.getByTestId('run-id').textContent()).toBe(run);
  await startJourney(page,'delivery');
  await controls(page);await page.getByRole('button',{name:'Reset demo',exact:true}).click();await controls(page,false);
  await expect(page.getByRole('complementary',{name:'Customer journey guide'})).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'Orders',exact:true})).toBeVisible();
  await page.evaluate(()=>{location.hash='#/scenarios';});await page.reload();
  await expect(page.getByRole('heading',{name:'Explore scenarios',exact:true})).toBeVisible();
  await expect(page.getByRole('complementary',{name:'Customer journey guide'})).toHaveCount(0);
});

test('UX: independent feed labels, summary before map, accessible presenter panel and theme',async({page})=>{
  await boot(page);await startJourney(page,'delivery');
  const run=await page.getByTestId('run-id').textContent();
  const disclosure=page.locator('.demo-controls > summary');
  await disclosure.focus();await page.keyboard.press('Space');
  await expect(page.locator('.demo-controls')).toHaveAttribute('open','');
  await expect(page.getByTestId('order-source-setting')).toHaveText('Order source: normal simulation');
  await expect(page.getByTestId('location-feed-setting')).toHaveText('Location feed: normal simulation');
  await controls(page,false);await trackingControl(page,'Simulate tracking outage');
  await controls(page);
  await expect(page.getByTestId('order-source-setting')).toHaveText('Order source: normal simulation');
  await expect(page.getByTestId('location-feed-setting')).toHaveText('Location feed: outage simulated');
  await controls(page,false);
  for(const theme of ['light','dark']) {
    if(theme==='dark') await page.getByRole('button',{name:'Dark theme',exact:true}).click();
    for(const viewport of [{width:1180,height:820},{width:1024,height:768},{width:768,height:1024},{width:390,height:844}]) {
      await page.setViewportSize(viewport);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
      const summary=await page.locator('.shipment-summary').boundingBox();
      const map=await page.locator('.tracking-map-panel').boundingBox();
      expect(summary!.y+summary!.height).toBeLessThan(map!.y);
      await expect(page.locator('.shipment-summary')).toContainText('8 sample siding panels remain unshipped');
    }
  }
  expect(await page.getByTestId('run-id').textContent()).toBe(run);
});

test('UX: displayed age and expired estimate change without inventing a new verification',async({page})=>{
  await page.clock.install();
  await boot(page);await startJourney(page,'partial');
  await expect(page.getByTestId('order-verification-message')).toHaveText('Order information verified just now.');
  const verified=await page.getByTestId('verified-at').innerText();
  await page.clock.fastForward(61000);
  await expect(page.getByTestId('order-verification-message')).toHaveText('Order information verified 1 minute ago.');
  expect(await page.getByTestId('verified-at').innerText()).toBe(verified);
  await startJourney(page,'delivery');
  await expect(page.getByTestId('vehicle-marker')).toBeVisible();
  const locationVerified=await page.getByTestId('location-verified').getAttribute('data-timestamp');
  const estimate=await page.getByTestId('arrival-window').getAttribute('data-end');
  const position=await page.getByTestId('vehicle-marker').getAttribute('data-position');
  await page.clock.fastForward(61000);
  await expect(page.getByRole('heading',{name:'Location needs a new verification',exact:true})).toBeVisible();
  await page.clock.fastForward(45*60000);
  await expect(page.getByText('This window has passed. Check location for an update.',{exact:true})).toBeVisible();
  await expect(page.getByTestId('arrival-window')).toHaveAttribute('data-end',estimate!);
  await expect(page.getByTestId('location-verified')).toHaveAttribute('data-timestamp',locationVerified!);
  await expect(page.getByTestId('vehicle-marker')).toHaveAttribute('data-position',position!);
});

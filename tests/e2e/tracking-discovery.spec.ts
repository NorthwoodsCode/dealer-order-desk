import {test,expect} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {boot,controls} from './workflow.mjs';

test('tracking discovery: shipped order explains availability and opens a separate example without reset',async({page})=>{
  await boot(page);
  const run=await page.getByTestId('run-id').textContent();
  await page.getByRole('link',{name:'DEMO-1045',exact:true}).click();
  const card=page.getByRole('region',{name:'Shipment tracking',exact:true});
  await expect(card).toContainText('The last verified status is Shipped');
  await expect(card).toContainText('No tracking assigned');
  await expect(page.getByRole('heading',{name:'Order quantities',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'Track shipment',exact:true})).toHaveCount(0);
  const example=card.getByRole('link',{name:'View DEMO-1042 map example',exact:true});
  await example.focus();await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/orders\/DEMO-1042\/tracking$/);
  await expect(page.locator('.shipment-summary')).toContainText('SHIP-1042-A');
  await expect(page.getByTestId('vehicle-marker')).toHaveCount(1);
  await expect(page.getByTestId('run-id')).toHaveText(run!);
  await page.getByRole('link',{name:'Back to order'}).click();
  await expect(card).toContainText('Map example available');
  await expect(card.getByRole('link',{name:'Track shipment',exact:true})).toHaveAttribute('href','#/orders/DEMO-1042/tracking');
  await controls(page);await page.getByRole('button',{name:'Simulate source outage',exact:true}).click();await controls(page,false);
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Showing last verified information',exact:true})).toBeVisible();
  await expect(card.getByRole('link',{name:'Track shipment',exact:true})).toBeVisible();
  await page.evaluate(()=>{location.hash='#/orders/DEMO-1045/tracking';});
  await expect(page.getByRole('link',{name:'View DEMO-1042 map example',exact:true})).toBeVisible();
  await controls(page);await page.getByRole('combobox',{name:'Demo persona',exact:true}).selectOption('dealer-b');await controls(page,false);
  await page.getByRole('link',{name:'DEMO-2043',exact:true}).click();
  await expect(card).toContainText('No tracking assigned');
  await expect(page.getByRole('link',{name:'View DEMO-1042 map example',exact:true})).toHaveCount(0);
  await page.evaluate(()=>{location.hash='#/orders/DEMO-2043/tracking';});
  await expect(page.getByRole('heading',{name:'Tracking unavailable',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'View DEMO-1042 map example',exact:true})).toHaveCount(0);
});

test('tracking discovery: availability stays readable in light and dark desktop tablet and phone layouts',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await boot(page);await page.getByRole('link',{name:'DEMO-1045',exact:true}).click();
  const card=page.getByRole('region',{name:'Shipment tracking',exact:true});
  await expect(card).toBeVisible();
  mkdirSync('docs/screenshots',{recursive:true});
  for(const theme of ['light','dark']){
    const toggle=page.getByRole('button',{name:'Dark theme',exact:true});
    if((await toggle.getAttribute('aria-pressed')==='true')!==(theme==='dark'))await toggle.click();
    for(const [label,width,height] of [['desktop',1180,820],['tablet',768,1024],['phone',390,844]] as const){
      await page.setViewportSize({width,height});
      await expect(card.getByRole('link')).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      const button=await card.getByRole('link').boundingBox();expect(button!.height).toBeGreaterThanOrEqual(44);
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.screenshot({path:`docs/screenshots/tracking-discovery-${theme}-${label}.png`,fullPage:true});
    }
  }
  expect(errors).toEqual([]);
});

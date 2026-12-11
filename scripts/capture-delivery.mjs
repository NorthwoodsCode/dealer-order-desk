import {chromium,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
import {serve} from './preview.mjs';
import {boot,trackingControl} from '../tests/e2e/workflow.mjs';

const supplied=process.argv[2];
const server=supplied?null:await serve(0);
const url=supplied||`http://127.0.0.1:${server.address().port}/dealer-order-desk/`;
const browser=await chromium.launch();
try{
  const page=await browser.newPage({viewport:{width:1180,height:820}});
  const errors=[],tiles=[],layouts=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().startsWith('https://tile.openstreetmap.org/'))tiles.push({url:r.url(),status:r.status()});});
  mkdirSync('docs/screenshots',{recursive:true});mkdirSync('artifacts',{recursive:true});
  await boot(page,url);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await page.getByRole('link',{name:'Track shipment',exact:true}).click();
  await page.getByLabel('Auto-refresh every 15 seconds').uncheck();
  await trackingControl(page,'Advance simulated location');
  await trackingControl(page,'Advance simulated location');
  await expect(page.locator('.route-map-stage')).toHaveAttribute('data-map-state','ready',{timeout:12000});
  const capture=async(name,width=1180,height=820)=>{
    await page.setViewportSize({width,height});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
    await page.locator('.tracking-map-panel').scrollIntoViewIfNeeded();
    await page.locator('.tracking-map-panel').screenshot({path:`docs/screenshots/${name}.png`});
    layouts.push({name,width,height,overflow:false,mapState:await page.locator('.route-map-stage').getAttribute('data-map-state')});
  };
  await capture('delivery-progress');
  await page.getByRole('button',{name:'Dark theme',exact:true}).click();
  await capture('dark-delivery-progress');
  await capture('delivery-progress-tablet',768,1024);
  await capture('delivery-progress-phone',390,844);
  await trackingControl(page,'Simulate tracking outage');
  await capture('delivery-progress-saved');
  await page.route('https://tile.openstreetmap.org/**',route=>route.abort());
  await page.getByRole('link',{name:'Back to order'}).click();
  await page.getByRole('link',{name:'Track shipment',exact:true}).click();
  await expect(page.locator('.route-map-stage')).toHaveAttribute('data-map-state','unavailable');
  await capture('delivery-progress-offline');
  await expect(page.getByTestId('vehicle-marker')).toHaveCount(1);
  expect(errors).toEqual([]);
  const build=await(await page.request.get(new URL('build.json',url).href)).json();
  writeFileSync('artifacts/delivery-map-visual-check.json',JSON.stringify({url,...build,checkedAt:new Date().toISOString(),layouts,tiles,errors},null,2));
  console.log(JSON.stringify({buildId:build.buildId,layouts,tileResponses:tiles.length,errors},null,2));
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}

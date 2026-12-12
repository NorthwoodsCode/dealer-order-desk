import {chromium,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
import {serve} from './preview.mjs';
import {boot} from '../tests/e2e/workflow.mjs';
import {talkingPointWorkflow} from '../tests/e2e/talking-point-workflow.mjs';

const supplied=process.argv[2],server=supplied?null:await serve(0);
const url=supplied||`http://127.0.0.1:${server.address().port}/dealer-order-desk/`;
const browser=await chromium.launch();
try{
  const page=await browser.newPage({viewport:{width:1180,height:820}}),errors=[],layouts=[];
  page.on('pageerror',error=>errors.push(error.message));
  await boot(page,url);mkdirSync('docs/screenshots',{recursive:true});
  const capture=async name=>{await page.screenshot({path:`docs/screenshots/${name}.png`});};
  const workflow=await talkingPointWorkflow(page,capture);
  for(const theme of ['light','dark']){
    if(await page.locator('html').getAttribute('data-theme')!==theme)await page.getByRole('button',{name:'Dark theme',exact:true}).click();
    for(const [label,width,height] of [['desktop',1180,820],['tablet',768,1024],['phone',390,844]]){
      await page.setViewportSize({width,height});
      for(const [part,route,hint] of [['pricing','#/orders/DEMO-1042/products/quote','sample pricing'],['metrics','#/insights','Dealer adoption']]){
        await page.evaluate(route=>{location.hash=route;},route);
        if(part==='pricing')await expect(page.getByTestId('quote-total')).toBeVisible();
        const trigger=page.getByRole('button',{name:`Talking point for ${hint}`,exact:true});
        await trigger.click();const tip=page.locator('.talking-point-tooltip');await expect(tip).toBeVisible();
        expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
        const b=await tip.boundingBox();expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(width);
        await capture(`talking-point-${part}-${theme}-${label}`);
        layouts.push({part,theme,width,height,overflow:false});await page.keyboard.press('Escape');
      }
    }
  }
  const build=await(await page.request.get(new URL('build.json',url).href)).json();
  if(process.env.EXPECTED_BUILD_ID)expect(build.buildId).toBe(process.env.EXPECTED_BUILD_ID);
  expect(errors).toEqual([]);mkdirSync('artifacts',{recursive:true});
  writeFileSync('artifacts/talking-points-visual-check.json',JSON.stringify({url,...build,checkedAt:new Date().toISOString(),workflow,layouts,errors},null,2));
  console.log(JSON.stringify({buildId:build.buildId,layouts,errors},null,2));
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}

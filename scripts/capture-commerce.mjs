import {chromium,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
import {serve} from './preview.mjs';
import {boot} from '../tests/e2e/workflow.mjs';
import {commerceWorkflow,showroomExample} from '../tests/e2e/commerce-workflow.mjs';

const supplied=process.argv[2];const server=supplied?null:await serve(0);
const url=supplied||`http://127.0.0.1:${server.address().port}/dealer-order-desk/`;
const browser=await chromium.launch();
try{
  const page=await browser.newPage({viewport:{width:1180,height:820}}),errors=[],layouts=[];
  page.on('pageerror',e=>errors.push(e.message));mkdirSync('docs/screenshots',{recursive:true});
  await boot(page,url);
  const capture=async name=>{
    await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:`docs/screenshots/${name}.png`,fullPage:true});
    if(name==='commerce-configure-price'||name==='commerce-quote-review'||name==='commerce-showroom-example'){
      for(const [label,width,height] of [['tablet',768,1024],['phone',390,844]]){
        await page.setViewportSize({width,height});expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
        const target=page.locator(name==='commerce-quote-review'?'.quote-review':'.product-layout');
        await target.screenshot({path:`docs/screenshots/${name}-${label}.png`});layouts.push({name,width,height,overflow:false});
      }
      await page.setViewportSize({width:1180,height:820});
    }
  };
  const workflow=await commerceWorkflow(page,capture);
  await page.getByRole('button',{name:'Dark theme',exact:true}).click();
  const dark=await commerceWorkflow(page,async name=>{await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:`docs/screenshots/dark-${name}.png`,fullPage:true});});
  const darkShowroom=await showroomExample(page,async name=>{await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:`docs/screenshots/dark-${name}.png`,fullPage:true});});
  await page.getByRole('button',{name:'Dark theme',exact:true}).click();
  const showroom=await showroomExample(page,capture);
  const build=await(await page.request.get(new URL('build.json',url).href)).json();expect(errors).toEqual([]);
  const result={url,...build,checkedAt:new Date().toISOString(),workflow,dark,showroom,darkShowroom,layouts,errors};
  mkdirSync('artifacts',{recursive:true});writeFileSync('artifacts/commerce-visual-check.json',JSON.stringify(result,null,2));
  console.log(JSON.stringify({buildId:build.buildId,workflow,layouts,errors}));
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}

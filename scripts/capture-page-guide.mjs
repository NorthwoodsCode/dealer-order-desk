import {chromium,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
import {serve} from './preview.mjs';
import {boot} from '../tests/e2e/workflow.mjs';
import {pageGuideWorkflow} from '../tests/e2e/page-guide-workflow.mjs';

const supplied=process.argv[2],server=supplied?null:await serve(0);
const url=supplied||`http://127.0.0.1:${server.address().port}/dealer-order-desk/`;
const browser=await chromium.launch();
try {
  const page=await browser.newPage({viewport:{width:1180,height:820}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await boot(page,url);
  mkdirSync('docs/screenshots',{recursive:true});
  const pageGuide=await pageGuideWorkflow(page,async name=>{
    await page.evaluate(()=>scrollTo(0,0));
    if(name==='page-guide-configure') await page.screenshot({path:'docs/screenshots/page-guide-in-context.png'});
    await page.locator('#page-guide').screenshot({path:`docs/screenshots/${name}.png`});
  });
  const build=await(await page.request.get(new URL('build.json',url).href)).json();
  if(process.env.EXPECTED_BUILD_ID) expect(build.buildId).toBe(process.env.EXPECTED_BUILD_ID);
  expect(errors).toEqual([]);
  mkdirSync('artifacts',{recursive:true});
  const result={url,...build,checkedAt:new Date().toISOString(),pageGuide,errors};
  writeFileSync('artifacts/page-guide-visual-check.json',JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2));
} finally {await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}

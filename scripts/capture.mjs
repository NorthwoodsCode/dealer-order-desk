import {chromium,expect} from '@playwright/test';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {serve} from './preview.mjs';
import {root,pages} from './common.mjs';
import {boot,controls,mainWorkflow} from '../tests/e2e/workflow.mjs';
const dir=path.join(root,'docs/screenshots');
mkdirSync(dir,{recursive:true});
const server=await serve(0);
let browser;
try {
  browser=await chromium.launch();
  const context=await browser.newContext({viewport:{width:1180,height:820},recordVideo:{dir:path.join(root,'artifacts/video'),size:{width:1180,height:820}}});
  const page=await context.newPage();
  await boot(page,`http://127.0.0.1:${server.address().port}/dealer-order-desk/`);
  const capture=async name=>{await page.screenshot({path:path.join(dir,`${name}.png`),fullPage:true});};
  const workflow=await mainWorkflow(page,capture);
  await controls(page);
  await page.getByRole('button',{name:'Uncached outage',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Order status temporarily unavailable'})).toBeVisible();
  await controls(page,false);
  await capture('unavailable-order');
  const video=page.video();
  await context.close();
  await video.saveAs(path.join(root,'artifacts/dealer-order-desk-walkthrough.webm'));
  const evidence={...JSON.parse(readFileSync(path.join(pages,'build.json'),'utf8')),viewport:{width:1180,height:820},capturedAt:new Date().toISOString(),...workflow};
  writeFileSync(path.join(dir,'evidence.json'),JSON.stringify(evidence,null,2));
  console.log(JSON.stringify(evidence,null,2));
} finally {if(browser) await browser.close();await new Promise(resolve=>server.close(resolve));}

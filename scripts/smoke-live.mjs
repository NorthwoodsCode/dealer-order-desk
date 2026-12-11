import {chromium,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {root} from './common.mjs';
import {trackingWorkflow} from '../tests/e2e/tracking-workflow.mjs';
import {boot,mainWorkflow} from '../tests/e2e/workflow.mjs';
const url=process.argv[2];
if(!url || new URL(url).protocol!=='https:') throw new Error('Usage: npm run smoke:live -- https://owner.github.io/dealer-order-desk/');
const browser=await chromium.launch();
try {
  const context=await browser.newContext({viewport:{width:1180,height:820}});
  const page=await context.newPage();
  const errors=[];const assets=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('requestfailed',r=>errors.push(r.url()));
  page.on('response',r=>assets.push({url:r.url(),status:r.status(),type:r.headers()['content-type']}));
  const started=Date.now();
  await boot(page,url);
  const readyMs=Date.now()-started;
  const build=await (await context.request.get(new URL('build.json',url).href)).json();
  await expect(page.getByTestId('build-id')).toHaveText(build.buildId);
  if(process.env.EXPECTED_BUILD_ID) expect(build.buildId).toBe(process.env.EXPECTED_BUILD_ID);
  const runtime=await page.getByTestId('runtime-ready').textContent();
  const workflow=await mainWorkflow(page);
  const tracking=await trackingWorkflow(page);
  await page.reload();
  await expect(page.getByRole('heading',{name:'DEMO-1042',exact:true})).toBeVisible();
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  const wasm=assets.filter(a=>a.url.endsWith('.wasm'));
  expect(wasm.length).toBeGreaterThan(0);
  for(const asset of assets){expect(asset.url.startsWith(url)).toBe(true);expect(asset.status).toBe(200);if(asset.url.endsWith('.wasm'))expect(asset.type).toContain('application/wasm');if(asset.url.endsWith('.js'))expect(asset.type).toMatch(/javascript/);}
  expect(errors).toEqual([]);
  const result={status:'Passed',url,...build,runtime,readyMs,checkedAt:new Date().toISOString(),workflow,tracking,wasmAssets:wasm.length,errors};
  mkdirSync(path.join(root,'artifacts'),{recursive:true});
  writeFileSync(path.join(root,'artifacts/live-smoke.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2));
  await context.close();
}finally{await browser.close();}

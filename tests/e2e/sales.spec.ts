import {test,expect,type Page} from '@playwright/test';
import {boot,controls} from './workflow.mjs';

async function dispatch(page:Page,operation:string,input:Record<string,unknown>={}) {
  return page.evaluate(async({operation,input})=>{
    const runtime=(globalThis as any).getDotnetRuntime(0);
    const exports=await runtime.getAssemblyExports('DealerOrderDesk.Wasm');
    return JSON.parse(await exports.DealerOrderDesk.Wasm.Program.Dispatch(operation,JSON.stringify(input)));
  },{operation,input});
}
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const draft=(page:Page)=>page.getByLabel('Dealer update draft',{exact:true});
async function launch(page:Page) {
  await page.getByRole('link',{name:'Explore scenarios',exact:true}).click();
  await button(page,'Start fresh scenario: Before a dealer call').click();
  await expect(page).toHaveURL(/#\/sales\/brief\/DEALER-A$/);
  await expect(page.getByRole('heading',{name:'Northwoods Supply Company',exact:true})).toBeVisible();
  await expect(page.locator('.brief-issue')).toContainText('2 panels reported missing');
  await expect(draft(page)).toHaveValue(/10 of the 12 shipped panels.*8 more have yet to ship.*Maya Chen/);
  await expect(page.locator('.brief-quote')).toContainText('$1,118.00');
  await expect(page.locator('.brief-quote')).toContainText('Dec 22, 2026');
}
async function presenter(page:Page,name:string) {
  await controls(page);
  await button(page,name).click();
  await controls(page,false);
}
const capture=!!process.env.SALES_CAPTURE;
async function screenshot(page:Page,name:string) {
  if(!capture)return;
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:`docs/screenshots/sales-${name}.png`,fullPage:true});
}

test('sales: one launch, private draft, callback, correction and evidence',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.addInitScript(()=>window.addEventListener('northwoods:quote-saved',()=>{document.title='Unexpected quote save event';}));
  await boot(page);
  const requests:string[]=[];
  page.on('request',r=>{if(r.method()!=='GET'||r.url().includes('umami'))requests.push(r.url());});
  await launch(page);
  await expect(page.locator('.brief-case')).toContainText('12 PM');
  const positions=await page.locator('.brief-case, .brief-commit').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().left));
  expect(positions[0]).toBeLessThan(positions[1]);
  await expect(page.locator('.brief-accessories')).toContainText('10/10');
  await expect(page.locator('.brief-accessories')).toContainText('4/4');
  await screenshot(page,'before');
  await button(page,'Set 2 PM callback').click();
  await expect(draft(page)).toHaveValue(/2 PM Central/);
  await button(page,'Copy draft').click();
  const text=await page.evaluate(()=>navigator.clipboard.readText());
  expect(text).toBe(await draft(page).inputValue());
  expect(text).not.toMatch(/West Ridge|1,118|decision|CASE-|12 PM|crew|Dec 22|QUOTE/);
  await page.emulateMedia({media:'print'});
  expect((await page.locator('body').innerText()).trim()).toBe('Dealer update\n\n'+text);
  await page.emulateMedia({media:'screen'});
  await button(page,'Undo callback').click();
  await expect(draft(page)).not.toHaveValue(/2 PM/);
  await button(page,'Set 2 PM callback').click();
  await presenter(page,'Correct receipt');
  await expect(draft(page)).toHaveValue(/12 of the 12.*8 more.*clears the shortage.*2 PM/);
  await expect(page.getByRole('region',{name:'Order quantities'})).toContainText('0 reported missing');
  await expect(page.locator('.brief-case')).toContainText('No open shortage');
  await screenshot(page,'after');
  await page.getByRole('link',{name:'Receipt history'}).click();
  await page.locator('.workflow-history summary').click();
  await expect(page.locator('.workflow-history li')).toHaveCount(3);
  await expect(page.locator('.workflow-history')).toContainText('Receipt corrected');
  await expect(page.locator('.receiving-line input')).toHaveCount(0);
  await page.getByRole('link',{name:'Sales brief',exact:true}).click();
  await expect(draft(page)).toHaveValue(/2 PM/);
  await page.getByRole('link',{name:/Compare support contacts/}).click();
  const comparison=page.locator('.support-comparison');
  await expect(comparison).toContainText('4.67×');
  for(const value of ['20.0 contacts','4.3 contacts','3 open','35 min median','32 of 32','8 of those were negative'])
    await expect(comparison).toContainText(value);
  await screenshot(page,'comparison');
  await expect(page).not.toHaveTitle('Unexpected quote save event');
  expect(requests).toEqual([]);
  await presenter(page,'Reset demo');
  await expect(page.getByRole('link',{name:'Sales brief',exact:true})).toHaveCount(0);
  expect((await dispatch(page,'getSalesBrief',{accountId:'DEALER-A'})).brief).toBeNull();
});

test('sales: case failure requires a recheck, old persona and account content clear',async({page})=>{
  await boot(page); await launch(page);
  await presenter(page,'Case source unavailable');
  await expect(page.locator('.brief-case')).toContainText('Unable to verify case status');
  await expect(draft(page)).toHaveValue(/10 of the 12.*I’ll check with Support/);
  await expect(draft(page)).not.toHaveValue(/Maya/);
  await presenter(page,'Restore case source');
  await expect(page.locator('.brief-case')).toContainText('Unable to verify case status');
  await button(page,'Check case').click();
  await expect(draft(page)).toHaveValue(/Maya/);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await controls(page);
  await page.getByLabel('Demo persona').selectOption('dealer-b');
  await expect(page.getByRole('link',{name:'DEMO-2042',exact:true})).toBeVisible();
  await page.evaluate(()=>{location.hash='#/sales/brief/DEALER-A';});
  await expect(page.getByText(/Brief unavailable/)).toBeVisible();
  await expect(page.locator('.sales-brief')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('West Ridge');
});

test('sales: direct bridge denies excluded accounts, mutations and stale versions',async({page})=>{
  await boot(page); await launch(page);
  const accountId='DEALER-A';
  const read=async()=> (await dispatch(page,'getSalesBrief',{accountId})).brief;
  const b=await read();
  const denied=await dispatch(page,'getSalesBrief',{accountId:'DEALER-B'});
  expect(denied.brief).toBeNull();
  expect(Object.values(denied).filter(v=>v!=null)).toEqual([]);
  const input={accountId,runId:b.runId,revision:b.revision,submissionId:'one',version:0,action:'set'};
  expect((await dispatch(page,'salesAction',{...input,accountId:'DEALER-B'})).workflow.success).toBe(false);
  for(let tap=0;tap<2;tap++)expect((await dispatch(page,'salesAction',input)).workflow.success).toBe(true);
  expect((await read()).callback.version).toBe(1);
  expect((await dispatch(page,'salesAction',{...input,submissionId:'later'})).workflow.success).toBe(false);
  expect((await dispatch(page,'salesAction',{...input,submissionId:'unknown',action:'approve'})).workflow.success).toBe(false);
  const receipt={...input,orderId:b.orderId,version:b.receiptVersion,action:'report',submissionId:'fix',
    quantities:b.lines.map((line:any)=>({sku:line.sku,quantity:line.onShipment}))};
  expect((await dispatch(page,'receivingAction',receipt)).workflow.success).toBe(false);
  expect((await dispatch(page,'receivingAction',{...receipt,action:'credit',note:'no'})).workflow.success).toBe(false);
  expect((await dispatch(page,'submitQuote',{...input,quoteId:b.quote.quoteId})).quoteResult.success).toBe(false);
  expect((await dispatch(page,'beginPreview',{...input,orderId:b.orderId,attemptId:'rep'})).recorded).toBe(false);
  await dispatch(page,'selectPersona',{personaId:'dealer-a'});
  expect(await read()).toBeNull();
});

test('sales: both themes, keyboard and scaled phone, tablet and desktop',async({page})=>{
  await boot(page);await launch(page);
  await button(page,'Check case').focus();
  await page.keyboard.press('Tab');
  await expect(button(page,'Set 2 PM callback')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(draft(page)).toHaveValue(/2 PM/);
  await button(page,'Page guide').click();
  await expect(page.locator('#page-guide')).toContainText('Prepare for a dealer call');
  await button(page,'Close page guide').click();
  await page.locator('.brief-sources summary').click();
  await expect(page.locator('.brief-source')).toHaveCount(5);
  for(const dark of [false,true]) {
    if(dark)await button(page,'Dark theme').click();
    for(const [width,height] of [[1180,820],[1024,768],[768,1024],[390,844],[320,740]]){
      await page.setViewportSize({width,height});
      for(const scale of [100,130]){
        await page.evaluate(n=>document.documentElement.style.fontSize=n+'%',scale);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${width}px at ${scale}%`).toBe(true);
        await expect(page.locator('.brief-case')).toContainText('Under review');
        expect(await page.locator('.sales-brief :is(button,a,summary)').evaluateAll(items=>items.every(el=>el.getBoundingClientRect().height>=44))).toBe(true);
      }
    }
  }
  await page.evaluate(()=>document.documentElement.style.fontSize='100%');
  await page.setViewportSize({width:390,height:844});
  await page.locator('.brief-sources summary').click();
  const phone=await page.locator('.brief-commit, .brief-counts').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top));
  expect(phone[0]).toBeLessThan(phone[1]);
  await screenshot(page,'phone-dark');
});

test('sales: a dealer changes an optional reason without retaining the old answer',async({page})=>{
  await boot(page);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await button(page,'Not yet').click();
  await page.getByLabel('What was missing?').selectOption('ship-date');
  await expect(page.getByLabel('What was missing?')).toHaveValue('ship-date');
  await page.getByRole('link',{name:'Portal insights',exact:true}).click();
  await expect(page.locator('.support-comparison')).toContainText('Remaining ship date 1');
  await page.goBack();
  await button(page,'Yes, I found it').click();
  await expect(page.locator('.order-feedback')).toContainText('Response recorded');
  const report=(await dispatch(page,'getInsights')).insights;
  expect(report.feedback).toHaveLength(1);
  expect(report.feedback[0].reason).toBe('');
  expect(report.comparison.reasons).toEqual([]);
});

test('sales: rehearse with network disconnected after startup',async({browser,baseURL})=>{
  test.setTimeout(60000);
  const context=await browser.newContext({baseURL,viewport:{width:1180,height:820},
    recordVideo:capture?{dir:'artifacts/sales-rehearsal',size:{width:1180,height:820}}:undefined});
  try {
    const page=await context.newPage();
    await boot(page);
    await context.setOffline(true);
    await launch(page);
    if(capture) {
      await page.locator('.brief-issue').evaluate(el=>el.scrollIntoView({block:'start'}));
      await page.waitForTimeout(2800);
    }
    await button(page,'Set 2 PM callback').click();
    await expect(draft(page)).toHaveValue(/2 PM/);
    if(capture){
      await page.locator('.brief-issue').evaluate(el=>el.scrollIntoView({block:'start'}));
      // A full-page screenshot briefly resizes the recorded browser viewport.
      await page.screenshot({path:'docs/screenshots/sales-offline.png'});
      await page.waitForTimeout(3200);
    }
    await presenter(page,'Correct receipt');
    await expect(draft(page)).toHaveValue(/12 of the 12.*8 more.*2 PM/);
    if(capture){
      await page.locator('.brief-issue').evaluate(el=>el.scrollIntoView({block:'start'}));
      await page.waitForTimeout(3200);
    }
    await page.getByRole('link',{name:/Compare support contacts/}).click();
    await expect(page.locator('.support-comparison')).toContainText('4.67×');
    if(capture)await page.waitForTimeout(3200);
    await page.close();
    if(capture)await page.video()!.saveAs('private/sales-rehearsal.webm');
  } finally { await context.close(); }
});

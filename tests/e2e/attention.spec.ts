import {test,expect,type Page} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {boot,controls,trackingControl} from './workflow.mjs';
import {approvalWorkflow,shortageWorkflow,openInbox,persona} from './attention-workflow.mjs';

async function dispatch(page:Page,operation:string,input:Record<string,unknown>={}){
  return page.evaluate(async({operation,input})=>{
    const runtime=(globalThis as any).getDotnetRuntime(0);
    const exports=await runtime.getAssemblyExports('DealerOrderDesk.Wasm');
    return JSON.parse(await exports.DealerOrderDesk.Wasm.Program.Dispatch(operation,JSON.stringify(input)));
  },{operation,input});
}

function captureWorkflow(page:Page){
  mkdirSync('docs/screenshots',{recursive:true});
  return async(name:string)=>{
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:`docs/screenshots/${name}.png`,fullPage:true});
  };
}

test('attention: request and scoped approval unlock the exact quote for ordering',async({page})=>{
  await boot(page);await approvalWorkflow(page,captureWorkflow(page));
  await openInbox(page);await page.getByRole('button',{name:'History',exact:true}).click();
  await expect(page.locator('.attention-item[data-category="approvals"]')).toContainText('approved');
  await persona(page,'dealer-b');await expect(page.locator('.attention-item')).toHaveCount(0);
});

test('attention: receipt discrepancy and support resolution preserve unshipped quantities',async({page})=>{
  await boot(page);await shortageWorkflow(page,captureWorkflow(page));
  await persona(page,'dealer-a');await page.getByRole('button',{name:'History',exact:true}).click();await page.getByRole('link',{name:'View receiving report',exact:true}).click();
  await page.locator('.receiving-line input').nth(0).fill('12');
  await page.getByRole('button',{name:'Review received quantities',exact:true}).click();
  await page.getByRole('button',{name:'Submit receiving report',exact:true}).click();
  await expect(page.locator('.workflow-message')).toContainText('no shortage');
  await page.locator('.workflow-history summary').click();
  await expect(page.locator('.workflow-history')).toContainText('Replacement arranged (demo)');
  await expect(page.locator('.workflow-history')).toContainText('Receipt corrected');
  await page.reload();
  await expect(page.locator('.receiving-panel')).toContainText('Not reported');
});

test('attention: failures are deduplicated and only verified recovery resolves them',async({page})=>{
  await boot(page);await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  await controls(page);await page.getByRole('button',{name:'Simulate source outage',exact:true}).click();await controls(page,false);
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Showing last verified information'})).toBeVisible();
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();
  await expect(page.getByRole('button',{name:'Refresh status',exact:true})).toBeEnabled();
  await openInbox(page);await expect(page.locator('.attention-item')).toHaveCount(1);await expect(page.locator('.attention-item')).toContainText('2 failed check(s)');
  await controls(page);await page.getByRole('button',{name:'Restore source',exact:true}).click();await controls(page,false);
  await expect(page.locator('.attention-item')).toHaveCount(1);
  await page.getByRole('link',{name:'Open order',exact:true}).click();
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  await openInbox(page);await expect(page.locator('.attention-item')).toHaveCount(0);
  await page.getByRole('button',{name:'History',exact:true}).click();await expect(page.locator('.attention-item')).toContainText('resolved');
});

test('attention: accepted arrival change can be reviewed independently by each persona',async({page})=>{
  await boot(page);await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();await page.getByRole('link',{name:'Track shipment',exact:true}).click();
  await page.getByRole('checkbox',{name:'Auto-refresh every 15 seconds'}).uncheck();
  await trackingControl(page,'Shift arrival later by 30 minutes');
  await openInbox(page);await expect(page.locator('.attention-item')).toContainText('Arrival window changed');
  await expect(page.locator('.arrival-comparison')).not.toContainText('Invalid Date');
  await page.getByRole('button',{name:'Mark arrival change reviewed',exact:true}).click();
  await expect(page.locator('.attention-item')).toHaveCount(0);
  await persona(page,'support-agent');await expect(page.locator('.attention-item')).toContainText('Arrival window changed');
});

test('attention: Release bridge enforces receipt and approval permissions and rejects stale mutations',async({page})=>{
  await boot(page);await dispatch(page,'getProductExplorer',{orderId:'DEMO-1042'});
  const d=(await dispatch(page,'getDemoStatus')).demo;
  const q=(await dispatch(page,'saveQuote',{runId:d.runId,revision:d.revision,submissionId:'QUOTE',project:'Bridge example',profile:'panel',finish:'sand',trim:'standard',sidingQuantity:20,trimQuantity:10,fastenerQuantity:4,fulfillment:'pickup'})).quoteResult.quote;
  const approval={runId:d.runId,revision:d.revision,submissionId:'REQUEST',quoteId:q.id,version:0,action:'request'};
  expect((await dispatch(page,'approvalAction',approval)).workflow.success).toBe(true);
  expect((await dispatch(page,'approvalAction',{...approval,submissionId:'SELF',version:1,action:'approve'})).workflow.success).toBe(false);
  expect((await dispatch(page,'submitQuote',{runId:d.runId,revision:d.revision,quoteId:q.id})).quoteResult.success).toBe(false);
  expect((await dispatch(page,'receivingAction',{runId:d.runId,revision:d.revision,submissionId:'BAD',orderId:'DEMO-1042',version:0,action:'report',quantities:[{sku:'SAMPLE-SID-01',quantity:999}]})).workflow.success).toBe(false);
  await dispatch(page,'selectPersona',{personaId:'dealer-b'});
  expect((await dispatch(page,'getInbox')).inbox.items).toEqual([]);
  expect((await dispatch(page,'getReceiving',{orderId:'DEMO-1042'})).receiving).toBeNull();
  await dispatch(page,'resetDemo');expect((await dispatch(page,'approvalAction',approval)).workflow.success).toBe(false);
});

test('attention: inbox and receiving remain readable in both themes on desktop tablet and phone',async({page})=>{
  await boot(page);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();await controls(page);await page.getByRole('button',{name:'Simulate source outage',exact:true}).click();await controls(page,false);
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();await expect(page.getByRole('heading',{name:'Showing last verified information'})).toBeVisible();
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  mkdirSync('docs/screenshots',{recursive:true});
  for(const theme of ['light','dark']){
    const toggle=page.getByRole('button',{name:'Dark theme',exact:true});
    if((await toggle.getAttribute('aria-pressed')==='true')!==(theme==='dark'))await toggle.click();
    for(const [label,width,height] of [['desktop',1180,820],['tablet',768,1024],['phone',390,844]] as const){
      await page.setViewportSize({width,height});await openInbox(page);
      await expect(page.locator('.attention-item')).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await page.screenshot({path:`docs/screenshots/attention-${theme}-${label}.png`,fullPage:true});
      await page.evaluate(()=>{location.hash='#/orders/DEMO-1042/receiving';});
      await expect(page.getByRole('heading',{name:'Receiving report',exact:true})).toBeVisible();
      await expect(page.getByRole('button',{name:'Review received quantities',exact:true})).toBeDisabled();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await page.screenshot({path:`docs/screenshots/receiving-${theme}-${label}.png`,fullPage:true});
    }
  }
  expect(errors).toEqual([]);
});


test('attention: fresh examples prepare real workflow records and reset prior tasks',async({page})=>{
  await boot(page);await openInbox(page);
  await page.locator('.attention-examples summary').click();
  await page.getByRole('button',{name:'Start fresh approval example',exact:true}).click();
  await expect(page.locator('.attention-item[data-category="approvals"]')).toContainText('Quote awaiting approval');
  if(await page.locator('.attention-examples').getAttribute('open')===null)await page.locator('.attention-examples summary').click();
  await page.getByRole('button',{name:'Start fresh shortage example',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Receiving report',exact:true})).toBeVisible();
  await openInbox(page);await expect(page.locator('.attention-item[data-category="approvals"]')).toHaveCount(0);
  await page.locator('.attention-examples summary').click();
  await page.getByRole('button',{name:'Start fresh verification example',exact:true}).click();
  await expect(page.locator('.attention-item[data-category="orders"]')).toContainText('Last verified information retained');
});

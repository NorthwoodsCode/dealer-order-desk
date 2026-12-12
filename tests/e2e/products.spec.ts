import {test,expect,type Page} from '@playwright/test';
import {boot,controls} from './workflow.mjs';
import {openProduct,productWorkflow} from './product-workflow.mjs';

async function dispatch(page:Page,operation:string,input={}){
  return page.evaluate(async({operation,input})=>{
    const exports=await (globalThis as any).getDotnetRuntime(0).getAssemblyExports('DealerOrderDesk.Wasm');
    return JSON.parse(await exports.DealerOrderDesk.Wasm.Program.Dispatch(operation,JSON.stringify(input)));
  },{operation,input});
}
const report=async(page:Page)=>(await dispatch(page,'getInsights')).insights.productExperience;
test('products: real WebGL, C# configuration, preserved order and reproducible metrics',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await boot(page);await productWorkflow(page);
  const actual=await report(page);expect(actual.attempts).toHaveLength(1);expect(actual.attempts[0].outcome).toBe('ready');
  expect(actual.submissions.map((s:any)=>s.accepted)).toEqual([false,true]);expect(actual.feedback).toHaveLength(1);
  const order=(await dispatch(page,'getOrder',{orderId:'DEMO-1042'})).detail.order;
  expect(order.lines.map((l:any)=>[l.ordered,l.shipped,l.remaining])).toEqual([[20,12,8],[10,10,0],[4,4,0]]);
  expect(errors).toEqual([]);
});
test('products: scene is lazy, camera changes pixels and canvas selection matches the component list',async({page})=>{
  const urls:string[]=[];page.on('request',r=>urls.push(r.url()));
  await boot(page);expect(urls.some(u=>u.includes('product-scene-'))).toBe(false);
  await openProduct(page);await expect(page.getByTestId('preview-render-state')).toHaveText('Interactive 3D',{timeout:15000});
  expect(urls.some(u=>u.includes('product-scene-'))).toBe(true);
  const canvas=page.locator('.product-stage canvas');const before=await canvas.screenshot();
  await page.getByRole('button',{name:'Front view',exact:true}).click();
  await expect.poll(async()=>!(await canvas.screenshot()).equals(before)).toBe(true);
  const front=await canvas.screenshot();
  await page.getByRole('button',{name:'Detail view',exact:true}).click();
  await expect.poll(async()=>!(await canvas.screenshot()).equals(front)).toBe(true);
  const detail=await canvas.screenshot();
  await page.getByRole('button',{name:'Angled view',exact:true}).click();
  await expect.poll(async()=>{const frame=await canvas.screenshot();return !frame.equals(front)&&!frame.equals(detail);}).toBe(true);
  const angled=await canvas.screenshot();
  await page.getByText('More camera controls',{exact:true}).click();
  await page.getByRole('button',{name:'Rotate left',exact:true}).click();
  await expect.poll(async()=>!(await canvas.screenshot()).equals(angled)).toBe(true);
  await page.getByRole('button',{name:'Reset view',exact:true}).click();
  await page.getByRole('button',{name:'Fastener pack',exact:true}).click();
  const box=(await canvas.boundingBox())!;
  // Select a visible surface using actual pointer/raycast interaction.
  for(const [x,y] of [[.48,.42],[.43,.52],[.55,.35],[.6,.55]]){
    await canvas.click({position:{x:box.width*x,y:box.height*y}});
    if(await page.getByRole('button',{name:'Siding',exact:true}).getAttribute('aria-pressed')==='true')break;
  }
  await expect(page.getByRole('button',{name:'Siding',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.getByRole('region',{name:'Selected product component'})).toContainText('SAMPLE-SID-01');
  expect((await report(page)).attempts).toHaveLength(1);
});
test('products: missing WebGL retains static selection and usable configuration with honest metrics',async({page})=>{
  await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type:string,...args:any[]){if(type==='webgl2')return null;return (get as any).call(this,type,...args);} as any;});
  await boot(page);await openProduct(page);
  await expect(page.getByTestId('preview-render-state')).toHaveText('Static preview');
  await expect(page.getByRole('button',{name:'Front view',exact:true})).toBeDisabled();
  await page.getByText('More camera controls',{exact:true}).click();
  await expect(page.getByRole('button',{name:'Rotate left',exact:true})).toBeDisabled();
  await page.getByRole('button',{name:'Trim',exact:true}).click();
  await expect(page.getByRole('region',{name:'Selected product component'})).toContainText('SAMPLE-TRM-01');
  await page.getByRole('button',{name:'Explore configuration',exact:true}).click();
  await page.getByRole('button',{name:'Validate & preview',exact:true}).click();
  await expect(page.locator('.product-config')).toContainText('Draft accepted.');
  await expect(page.getByRole('button',{name:'Yes, it helped',exact:true})).toBeDisabled();
  const actual=await report(page);expect(actual.attempts[0].reason).toBe('renderer_unavailable');
  expect(actual.metrics.find((m:any)=>m.id==='preview-success').value).toBe(0);
  expect(actual.metrics.find((m:any)=>m.id==='preview-speed').value).toBeNull();
  expect(actual.submissions[0].accepted).toBe(true);
});
test('products: later context loss falls back and does not rewrite successful initialization',async({page})=>{
  await boot(page);await openProduct(page);await expect(page.getByTestId('preview-render-state')).toHaveText('Interactive 3D',{timeout:15000});
  await page.locator('.product-stage canvas').evaluate((canvas:HTMLCanvasElement)=>canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(page.getByTestId('preview-render-state')).toHaveText('Static preview');
  await expect.poll(async()=>(await report(page)).attempts[0].contextLost).toBe(true);
  expect((await report(page)).attempts[0].outcome).toBe('ready');
  await page.getByRole('button',{name:'Siding',exact:true}).click();
  await expect(page.getByRole('region',{name:'Selected product component'})).toContainText('Remaining8');
});
test('products: drafts, cached orders, direct reload, account scope and invalid bridge input',async({page})=>{
  await boot(page);await openProduct(page);await expect(page.getByTestId('preview-render-state')).toHaveText('Interactive 3D',{timeout:15000});
  await page.getByRole('button',{name:'Explore configuration',exact:true}).click();
  await page.getByRole('combobox',{name:'Color name',exact:true}).selectOption('white');
  await page.getByRole('button',{name:'Validate & preview',exact:true}).click();await expect(page.locator('.product-config')).toContainText('Draft accepted.');
  const verified=await page.locator('.product-order-status>span').innerText();
  await controls(page);await page.getByRole('button',{name:'Simulate source outage',exact:true}).click();await controls(page,false);
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();
  await expect(page.locator('.product-order-status')).toContainText('Showing saved order information');
  await expect(page.locator('.product-order-status>span')).toHaveText(verified);
  await page.getByRole('button',{name:'Explore configuration',exact:true}).click();
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-finish','white');
  const before=await report(page);
  expect((await dispatch(page,'validateConfiguration',{profile:null})).error).toBeTruthy();
  expect((await dispatch(page,'beginPreview',{attemptId:'bad id'})).error).toBeTruthy();
  expect((await report(page)).submissions).toEqual(before.submissions);
  await controls(page);await page.getByLabel('Demo persona').selectOption('dealer-b');await controls(page,false);
  await page.evaluate(()=>{location.hash='#/orders/DEMO-1042/products';});
  await expect(page.locator('.product-explorer')).toHaveCount(0);
  expect((await report(page)).attempts).toHaveLength(0);
  await page.reload();
  await expect(page.getByTestId('preview-render-state')).toHaveText('Interactive 3D',{timeout:15000});
  await page.getByRole('button',{name:'Explore configuration',exact:true}).click();
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-finish','sand');
  expect((await report(page)).submissions).toHaveLength(0);
});
test('products: navigation during scene loading records interruption and rejects late completion',async({page})=>{
  let release!:()=>void;const held=new Promise<void>(r=>release=r);
  await page.route('**/assets/product-scene-*.js',async route=>{await held;await route.continue().catch(()=>{});});
  await boot(page);const request=page.waitForRequest('**/assets/product-scene-*.js');await openProduct(page);await request;
  await page.getByRole('link',{name:'Orders',exact:true}).click();release();
  await expect(page.getByRole('heading',{name:'Orders',exact:true})).toBeVisible();
  await expect.poll(async()=>(await report(page)).attempts[0]?.outcome).toBe('interrupted');
  expect((await report(page)).metrics.find((m:any)=>m.id==='preview-success').value).toBeNull();
  await expect(page.locator('.product-stage')).toHaveCount(0);
});
test('products: keyboard selection, responsive themes and feedback updates keep a single attempt',async({page})=>{
  await boot(page);await openProduct(page);await expect(page.getByTestId('preview-render-state')).toHaveText('Interactive 3D',{timeout:15000});
  await page.getByRole('button',{name:'Trim',exact:true}).focus();await page.keyboard.press('Space');
  await expect(page.getByRole('region',{name:'Selected product component'})).toContainText('SAMPLE-TRM-01');
  await page.getByRole('button',{name:'Yes, it helped',exact:true}).click();
  await expect(page.getByRole('button',{name:'Yes, it helped',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('region',{name:'3D preview feedback'}).getByRole('button',{name:'Not yet',exact:true}).click();
  await expect(page.getByRole('region',{name:'3D preview feedback'}).getByRole('button',{name:'Not yet',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Dark theme',exact:true}).click();
  for(const size of [{width:1180,height:820},{width:768,height:1024},{width:390,height:844}]){
    await page.setViewportSize(size);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await expect(page.getByRole('button',{name:'Trim',exact:true})).toBeVisible();
  }
  const actual=await report(page);expect(actual.attempts).toHaveLength(1);expect(actual.feedback).toHaveLength(1);expect(actual.feedback[0].helpful).toBe(false);
});

import {test,expect,type Page} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {boot,controls} from './workflow.mjs';

const shots='docs/screenshots/visual-review';
async function capture(page:Page,name:string){mkdirSync(shots,{recursive:true});await page.evaluate(()=>window.scrollTo(0,0));await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));await page.screenshot({path:`${shots}/${name}.png`,fullPage:true});}
async function configure(page:Page){await page.goto('#/orders/DEMO-1042/products/quote');await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');}
async function savePair(page:Page){
  await configure(page);
  await page.getByLabel('Project name',{exact:true}).fill('Sand entry');
  await page.getByRole('button',{name:'Save demo quote',exact:true}).click();
  await expect(page.locator('.quote-saved')).toContainText('QUOTE-001');
  await page.getByRole('button',{name:'Load showroom example',exact:true}).click();
  await expect(page.getByTestId('quote-total')).toHaveText('$1,100.10');
  await page.getByRole('button',{name:'Save demo quote',exact:true}).click();
  await expect(page.locator('.quote-saved')).toContainText('QUOTE-002');
  await page.getByRole('link',{name:'Compare saved designs',exact:false}).click();
  await expect(page).toHaveURL(/#\/quotes\/compare$/);
  await expect(page.getByRole('heading',{name:'Compare saved designs',exact:true})).toBeVisible();
}

test('visual review: saved design comparison preserves prices and scope through edits and resets',async({page})=>{
  await boot(page);await savePair(page);
  const comparison=page.getByRole('region',{name:'Compare saved designs',exact:true});
  await expect(comparison.getByRole('combobox',{name:'Design A',exact:true})).toHaveValue('QUOTE-002');
  await expect(comparison.getByRole('combobox',{name:'Design B',exact:true})).toHaveValue('QUOTE-001');
  await expect(page.getByTestId('comparison-a')).toHaveAttribute('data-finish','graphite');
  await expect(page.getByTestId('comparison-b')).toHaveAttribute('data-finish','sand');
  await expect(comparison.getByRole('status')).toContainText('$102.90 more');
  await comparison.getByLabel('Show differences only').focus();await page.keyboard.press('Space');
  const differences=comparison.getByRole('table',{name:'Design option differences'});
  await expect(differences).toContainText('Siding quantity');await expect(differences).not.toContainText('Fastener packs');
  await capture(page,'compare-designs');await comparison.screenshot({path:`${shots}/comparison-panel.png`});
  await page.goto('#/orders/DEMO-1042/products/quote');await expect(page.getByTestId('quote-total')).toHaveText('$803.00');await page.getByRole('button',{name:'Choose White color',exact:true}).click();
  await page.getByRole('button',{name:'Apply design & update price',exact:true}).click();
  await page.getByRole('link',{name:'Design & quote',exact:true}).click();
  await expect(page.getByTestId('comparison-a')).toHaveAttribute('data-finish','graphite');
  await expect(page.getByTestId('comparison-b')).toHaveAttribute('data-finish','sand');
  await controls(page);await page.getByLabel('Demo persona').selectOption('dealer-b');await controls(page,false);
  await page.getByRole('link',{name:'Design & quote',exact:true}).click();
  await expect(page.getByTestId('commerce-quote-count')).toHaveText('0');
  await expect(page.getByTestId('comparison-a')).toHaveCount(0);await expect(page.getByText('Sand entry',{exact:true})).toHaveCount(0);
  await controls(page);await page.getByRole('button',{name:'Reset demo',exact:true}).click();await controls(page,false);
  await page.getByRole('link',{name:'Design & quote',exact:true}).click();
  await expect(page.getByTestId('comparison-a')).toHaveCount(0);
});

test('visual review: house exterior uses accepted designs and keeps assembly and camera controls working',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await boot(page);await configure(page);
  await expect(page.getByTestId('preview-render-state')).toHaveText('Interactive 3D');
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-view','house');
  const canvas=page.locator('.product-stage canvas');const initial=await canvas.screenshot();
  await page.getByRole('button',{name:'Choose Graphite color',exact:true}).click();
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-finish','sand');
  await page.getByRole('button',{name:'Apply design & update price',exact:true}).click();
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-finish','graphite');
  await expect.poll(async()=>!(await canvas.screenshot()).equals(initial)).toBe(true);
  await page.getByRole('button',{name:'Front view',exact:true}).click();
  await capture(page,'house-exterior');await page.getByTestId('product-stage').screenshot({path:`${shots}/house-panel.png`});
  const front=await canvas.screenshot();
  await page.getByRole('button',{name:'Angled view',exact:true}).click();
  await expect.poll(async()=>!(await canvas.screenshot()).equals(front)).toBe(true);
  await page.getByRole('button',{name:'Product assembly',exact:true}).click();
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-view','assembly');
  await page.getByRole('button',{name:'House exterior',exact:true}).focus();await page.keyboard.press('Enter');
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-view','house');
  await canvas.evaluate((element:HTMLCanvasElement)=>element.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(page.getByTestId('preview-render-state')).toHaveText('Static preview');
  await expect(page.getByRole('img',{name:'Illustrative house exterior; approximate color, not to scale',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Save demo quote',exact:true})).toBeEnabled();
  expect(errors).toEqual([]);
});

test('visual review: price waterfall reconciles discounts freight and invalid or unapplied input',async({page})=>{
  await boot(page);await configure(page);
  const breakdown=page.getByRole('region',{name:'Interactive price breakdown'});
  await breakdown.getByRole('button',{name:'Delivery $85.00',exact:true}).focus();await page.keyboard.press('Space');
  await expect(breakdown.getByRole('status')).toContainText('Fictional delivery fee');
  await page.getByRole('button',{name:'Load showroom example',exact:true}).click();
  await expect(page.getByTestId('quote-total')).toHaveText('$1,100.10');
  await breakdown.getByRole('button',{name:'Discount −$57.90',exact:true}).click();
  await expect(breakdown.getByRole('status')).toContainText('5% volume discount');
  await breakdown.getByRole('button',{name:'Before tax $1,100.10',exact:true}).click();
  await expect(breakdown.getByRole('status')).toContainText('$1,158.00 merchandise − $57.90 discount + $0.00 fulfillment = $1,100.10');
  await capture(page,'price-breakdown');await breakdown.screenshot({path:`${shots}/price-panel.png`});
  await page.getByRole('button',{name:'Choose White color',exact:true}).click();
  await expect(breakdown).toContainText('Last accepted design');
  await expect(page.getByTestId('quote-total')).toHaveText('$1,100.10');
  await page.getByRole('button',{name:'Apply design & update price',exact:true}).click();
  await expect(page.getByTestId('quote-total')).toHaveText('$1,024.10');
  await expect(breakdown).toContainText('$1,024.10');
  await page.getByRole('spinbutton',{name:'Siding quantity',exact:true}).fill('0');
  await expect(breakdown).toHaveCount(0);await expect(page.getByRole('button',{name:'Save demo quote',exact:true})).toBeDisabled();
});

test('visual review: shipment split and submitted receiving quantities remain separate from unsaved edits',async({page})=>{
  await boot(page);await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await expect(page.getByRole('img',{name:'Sample siding panel: 12 shipped, 8 still unshipped',exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Track shipment',exact:true}).click();
  const allocation=page.getByRole('region',{name:'Shipment allocation overview'});
  await expect(allocation).toContainText('12');await expect(allocation).toContainText('8');
  await capture(page,'shipment-allocation');await allocation.screenshot({path:`${shots}/shipment-panel.png`});
  await page.getByRole('link',{name:'Report received quantities',exact:true}).click();
  const receiving=page.getByRole('region',{name:'Reported receiving overview'});
  await expect(receiving).toContainText('No received quantity is assumed');
  const inputs=page.locator('.receiving-line input');
  await inputs.nth(0).fill('10');await inputs.nth(1).fill('10');await inputs.nth(2).fill('4');
  await expect(receiving).toContainText('Receiving not reported yet');
  await page.getByRole('button',{name:'Review received quantities',exact:true}).click();
  await page.getByRole('button',{name:'Submit receiving report',exact:true}).click();
  await expect(receiving.getByRole('img').first()).toHaveAttribute('aria-label',/10 reported received, 2 reported missing/);
  await inputs.nth(0).fill('12');
  await expect(receiving.getByRole('img').first()).toHaveAttribute('aria-label',/10 reported received, 2 reported missing/);
  await expect(page.locator('.receiving-unshipped')).toContainText('8');
  await capture(page,'receiving-breakdown');await receiving.screenshot({path:`${shots}/receiving-panel.png`});
});

test('visual review: insights charts reconcile scoped evidence and never mix the fictional week with the session',async({page})=>{
  await boot(page);await savePair(page);
  await page.getByRole('link',{name:'Portal insights',exact:true}).click();
  const quotes=page.getByRole('article',{name:'Session quote activity chart'});
  await expect(quotes).toContainText('0%');await expect(quotes).toContainText('Saved quotes2');
  const exceptions=page.getByRole('article',{name:'Session exception chart'});
  await expect(exceptions).toContainText('Unchecked information is unknown');
  await page.getByRole('button',{name:'Fictional business example',exact:true}).click();
  const verification=page.getByRole('article',{name:'Verification outcome chart'});
  await expect(verification.getByRole('button',{name:'Fresh 80',exact:true})).toBeEnabled();
  await verification.getByRole('button',{name:'Saved 15',exact:true}).focus();await page.keyboard.press('Enter');
  await expect(page.getByRole('region',{name:'Selected verification checks'})).toContainText('15 saved checks');
  await expect(quotes).toHaveCount(0);await expect(exceptions).toHaveCount(0);
  await expect(page.getByRole('article',{name:'Example arrival outcomes'})).toContainText('80%');
  await expect(page.getByRole('article',{name:'Example support case chart'})).toContainText('Still open3');
  await page.locator('.insights-filter-disclosure>summary').click();await page.getByLabel('Feed for check metrics').selectOption('tracking');
  await expect(verification.getByRole('button',{name:'Fresh 28',exact:true})).toBeEnabled();
  await expect(page.getByRole('region',{name:'Selected verification checks'})).toHaveCount(0);
  await page.getByLabel('Feed for check metrics').selectOption('all');
  await page.locator('.insights-filter-disclosure>summary').click();
  await expect(verification.getByRole('button',{name:'Fresh 80',exact:true})).toBeEnabled();
  await capture(page,'insights-overview');await page.getByRole('region',{name:'Visual insights overview'}).screenshot({path:`${shots}/insights-panel.png`});
  await page.getByText('Explore all operational metrics',{exact:false}).click();
  await expect(page.getByTestId('value-arrival')).toBeVisible();
});

test('visual review: all five enhancements fit light dark tablet and phone layouts with reduced motion',async({page})=>{
  test.setTimeout(60000);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.emulateMedia({reducedMotion:'reduce'});await boot(page);await savePair(page);
  for(const [name,route] of [['comparison','#/quotes/compare'],['house-price','#/orders/DEMO-1042/products/quote'],['insights','#/insights'],['shipment','#/orders/DEMO-1042/tracking'],['receiving','#/orders/DEMO-1042/receiving']] as const){
    await page.goto(route);
    await expect(page.getByRole('heading',{level:1})).toBeVisible();
    if(name==='house-price')await expect(page.getByTestId('quote-total')).toBeVisible();
    if(name==='insights'){await page.getByRole('button',{name:'Fictional business example',exact:true}).click();await expect(page.getByTestId('value-reliability')).toHaveText('80%');}
    if(name==='shipment')await expect(page.getByRole('region',{name:'Shipment allocation overview'})).toBeVisible();
    if(name==='receiving')await expect(page.getByRole('region',{name:'Reported receiving overview'})).toBeVisible();
    for(const theme of ['light','dark']){
      const toggle=page.getByRole('button',{name:'Dark theme',exact:true});if((await toggle.getAttribute('aria-pressed')==='true')!==(theme==='dark'))await toggle.click();
      for(const [label,width,height] of [['tablet',768,1024],['phone',390,844]] as const){
        await page.setViewportSize({width,height});
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${name} ${theme} ${label}`).toBe(true);
        await capture(page,`${name}-${theme}-${label}`);
      }
    }
  }
  expect(errors).toEqual([]);
});

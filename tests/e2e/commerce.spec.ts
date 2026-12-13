import {test,expect} from '@playwright/test';
import {boot,controls} from './workflow.mjs';
import {commerceWorkflow,showroomExample} from './commerce-workflow.mjs';

for(const [device,width,height] of [['desktop',1180,820],['phone',390,844]] as const){
  test(`commerce: saved quote links reveal and focus their destination on ${device}`,async({page})=>{
    await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
    await boot(page);await page.goto('#/orders/DEMO-1042/products/quote');
    await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
    await page.getByLabel('Project name',{exact:true}).fill('Visible saved quote');
    await page.getByRole('button',{name:'Save demo quote',exact:true}).click();
    await expect(page.locator('.quote-saved')).toContainText('QUOTE-001 saved');
    expect(await page.evaluate(()=>scrollY)).toBeGreaterThan(600);
    await page.getByRole('link',{name:'Review quote & create order',exact:false}).click();
    const heading=page.getByRole('heading',{name:'Visible saved quote',exact:true});
    await expect(page).toHaveURL(/#\/quotes\/QUOTE-001$/);
    await expect(heading).toBeInViewport({ratio:1});await expect(heading).toBeFocused();
    await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
    // A link to the already-open quote must also return from the list to its details.
    await page.getByRole('link',{name:'QUOTE-001 · Visible saved quote',exact:true}).click();
    await expect(heading).toBeInViewport({ratio:1});await expect(heading).toBeFocused();
    await page.getByRole('button',{name:'Create simulated order',exact:true}).click();
    await page.getByRole('link',{name:'Open simulated order',exact:false}).click();
    await page.getByRole('link',{name:'Review quote & pricing',exact:false}).click();
    await expect(heading).toBeInViewport({ratio:1});await expect(heading).toBeFocused();
    // Reload intentionally starts a new demo session; its explanation must be visible too.
    await page.reload();
    const unavailable=page.getByRole('heading',{name:'Quote unavailable',exact:true});
    await expect(unavailable).toBeInViewport({ratio:1});await expect(unavailable).toBeFocused();
  });
}

test('commerce: real 3D, sample pricing, saved quote, outage recovery and new order',async({page})=>{
  test.setTimeout(45000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await boot(page);await commerceWorkflow(page);expect(errors).toEqual([]);
});

test('commerce: quantities, snapshots, account scope, reset and direct reload',async({page})=>{
  await boot(page);await page.goto('#/orders/DEMO-1042/products/quote');
  await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
  await page.getByRole('spinbutton',{name:'Siding quantity',exact:true}).fill('0');
  await expect(page.getByRole('button',{name:'Save demo quote',exact:true})).toBeDisabled();
  await expect(page.getByTestId('quote-total')).toHaveCount(0);
  await page.getByRole('spinbutton',{name:'Siding quantity',exact:true}).fill('20');
  await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
  await page.getByRole('button',{name:'Save demo quote',exact:true}).click();
  await expect(page.locator('.quote-saved')).toContainText('QUOTE-001');
  await page.getByRole('combobox',{name:'Fulfillment',exact:true}).selectOption('pickup');
  await expect(page.getByTestId('quote-total')).toHaveText('$1,118.00');
  await page.getByRole('link',{name:'Design & quote',exact:true}).click();
  await expect(page.getByTestId('commerce-quoted-value')).toHaveText('$1,203.00');
  await controls(page);await page.getByLabel('Demo persona').selectOption('dealer-b');await controls(page,false);
  await page.getByRole('link',{name:'Design & quote',exact:true}).click();
  await expect(page.getByTestId('commerce-quote-count')).toHaveText('0');
  await page.goto('#/quotes/QUOTE-001');await expect(page.getByRole('heading',{name:'Quote unavailable',exact:true})).toBeVisible();
  await controls(page);await page.getByLabel('Demo persona').selectOption('support-agent');await controls(page,false);
  await page.goto('#/quotes/QUOTE-001');await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
  await expect(page.getByRole('button',{name:'Create simulated order',exact:true})).toBeDisabled();
  await page.reload();await expect(page.getByRole('heading',{name:'Quote unavailable',exact:true})).toBeVisible();
  await page.goto('#/orders/DEMO-1042/products/quote');await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
  await page.getByRole('button',{name:'Save demo quote',exact:true}).click();await expect(page.locator('.quote-saved')).toContainText('QUOTE-001');
  await controls(page);await page.getByRole('button',{name:'Reset demo',exact:true}).click();await controls(page,false);
  await page.getByRole('link',{name:'Design & quote',exact:true}).click();await expect(page.getByTestId('commerce-quote-count')).toHaveText('0');
});

test('commerce: static preview, keyboard entry, responsive themes and printable quote',async({page})=>{
  await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind:any,...args:any[]){if(String(kind).startsWith('webgl'))return null;return (get as any).call(this,kind,...args);} as any;});
  await boot(page);await page.goto('#/orders/DEMO-1042/products/quote');
  await expect(page.getByTestId('preview-render-state')).toHaveText('Static preview');
  await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
  for(const size of [{width:1180,height:820},{width:768,height:1024},{width:390,height:844}]){
    await page.setViewportSize(size);expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
    await page.getByRole('button',{name:'Dark theme',exact:true}).click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
  }
  await page.getByRole('button',{name:'Save demo quote',exact:true}).focus();await page.keyboard.press('Enter');
  await expect(page.locator('.quote-saved')).toContainText('QUOTE-001');
  await page.getByRole('link',{name:'Review quote & create order',exact:false}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
  await page.emulateMedia({media:'print'});await expect(page.locator('.quote-review')).toBeVisible();
  await expect(page.getByRole('img',{name:'Saved design: panel siding, sand, standard demo trim',exact:true})).toBeVisible();
  await expect(page.locator('.commerce-hero')).toBeHidden();await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
});


test('commerce: showroom preset, keyboard swatches and immutable printed design',async({page})=>{
  test.setTimeout(45000);
  await boot(page);await showroomExample(page);
  await page.getByRole('button',{name:'Save demo quote',exact:true}).click();
  await expect(page.locator('.quote-saved')).toContainText('QUOTE-001');
  await page.getByRole('button',{name:'Choose White color',exact:true}).focus();await page.keyboard.press('Space');
  await expect(page.getByRole('combobox',{name:'Color name',exact:true})).toHaveValue('white');
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-finish','graphite');
  await expect(page.getByTestId('quote-price-change')).toHaveCount(0);
  await page.getByRole('button',{name:'Apply design & update price',exact:true}).click();
  await expect(page.getByTestId('quote-total')).toHaveText('$1,024.10');
  await expect(page.getByTestId('quote-price-change')).toContainText('decreased by $76.00');
  await page.goto('#/quotes/QUOTE-001');
  await expect(page.getByTestId('quote-total')).toHaveText('$1,100.10');
  await expect(page.getByTestId('quote-design')).toHaveAttribute('data-finish','graphite');
  const image=page.getByRole('img',{name:'Saved design: lap siding, graphite, wide demo trim',exact:true});
  await expect(image).toBeVisible();
  await page.emulateMedia({media:'print'});await expect(image).toBeVisible();
  await expect(page.getByRole('link',{name:'Skip to content',exact:true})).toBeHidden();
  await expect(page.locator('.quote-confirm-copy')).toBeHidden();
  await expect(page.getByRole('button',{name:'Create simulated order',exact:true})).toBeHidden();
  await page.emulateMedia({media:'screen'});
  await page.getByRole('button',{name:'Create simulated order',exact:true}).click();
  await expect(page.locator('.quote-order-confirmation')).toContainText('DEMO-3001');
});

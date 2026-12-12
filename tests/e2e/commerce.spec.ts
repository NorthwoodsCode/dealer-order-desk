import {test,expect} from '@playwright/test';
import {boot,controls} from './workflow.mjs';
import {commerceWorkflow} from './commerce-workflow.mjs';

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
  await expect(page.locator('.commerce-hero')).toBeHidden();await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
});

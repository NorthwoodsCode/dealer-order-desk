import {test,expect} from '@playwright/test';
import {boot,controls} from './workflow.mjs';
import {pageGuideWorkflow} from './page-guide-workflow.mjs';

test('page guide: contextual navigation, keyboard, responsive themes and focus',async({page})=>{
  test.setTimeout(45000);
  await boot(page);await pageGuideWorkflow(page);
});

test('page guide: keeps quote inputs, supports saved/new order and support, stays out of print',async({page})=>{
  test.setTimeout(45000);
  const trigger=page.getByRole('button',{name:'Page guide',exact:true}),guide=page.locator('#page-guide');
  await boot(page);await page.goto('#/orders/DEMO-1042/products/quote');
  await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
  await page.getByRole('textbox',{name:'Project name',exact:true}).fill('Interview project');
  await trigger.click();await expect(guide).toBeVisible();
  await guide.getByRole('button',{name:'Close page guide',exact:true}).click();
  await expect(page.getByRole('textbox',{name:'Project name',exact:true})).toHaveValue('Interview project');
  await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
  await page.getByRole('button',{name:'Save demo quote',exact:true}).click();
  await page.getByRole('link',{name:'Review quote & create order',exact:false}).click();
  await trigger.click();await expect(guide).toContainText('Review exactly what was quoted');
  await page.emulateMedia({media:'print'});await expect(guide).toBeHidden();await expect(trigger).toBeHidden();
  await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
  await page.emulateMedia({media:'screen'});
  await page.getByRole('button',{name:'Create simulated order',exact:true}).click();
  await page.getByRole('link',{name:'Open simulated order',exact:false}).click();
  await trigger.click();await expect(guide).toContainText('Connect the saved quote to its order');
  await expect(guide).toContainText('no assigned shipment');
  await page.goto('#/orders/DEMO-1042');
  await expect(page.getByText('Order information verified just now.',{exact:true})).toBeVisible();
  await controls(page);await page.getByRole('button',{name:'Simulate source outage',exact:true}).click();await controls(page,false);
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();
  await page.getByRole('button',{name:'Investigate as demo support',exact:true}).click();
  await trigger.click();await expect(guide).toContainText('Turn a failed check into useful evidence');
  await controls(page);await page.getByRole('button',{name:'Reset demo',exact:true}).click();await controls(page,false);
  await expect(trigger).toHaveAttribute('aria-expanded','false');await expect(guide).toBeHidden();
});

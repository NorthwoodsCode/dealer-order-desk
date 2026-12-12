import {expect} from '@playwright/test';
import {controls} from './workflow.mjs';
import {showroomExample} from './commerce-workflow.mjs';

export async function persona(page,id){
  await controls(page);
  await page.getByRole('combobox',{name:'Demo persona',exact:true}).selectOption(id);
  await expect(page.getByRole('combobox',{name:'Demo persona',exact:true})).toHaveValue(id);
  await controls(page,false);
}
export async function openInbox(page){
  await page.getByRole('link',{name:/^Needs attention/}).click();
  await expect(page.getByRole('heading',{name:'Needs attention',exact:true})).toBeVisible();
  await expect(page.locator('.attention-summary')).toBeVisible();
}
export async function approvalWorkflow(page,capture=async()=>{}){
  await showroomExample(page);
  await page.getByRole('button',{name:'Save demo quote',exact:true}).click();
  await page.getByRole('link',{name:'Review quote & create order',exact:false}).click();
  await page.getByRole('button',{name:'Request approval',exact:true}).click();
  await expect(page.getByTestId('approval-status')).toHaveText('Awaiting approval');
  await expect(page.getByRole('button',{name:'Create simulated order',exact:true})).toBeDisabled();
  await openInbox(page);
  await expect(page.locator('.attention-item')).toHaveCount(1);
  await expect(page.locator('.attention-item')).toContainText('Quote awaiting approval');
  await capture('attention-approval');
  await persona(page,'dealer-approver');
  await page.getByRole('link',{name:'Review quote',exact:true}).click();
  await page.getByRole('textbox',{name:'Approval comment',exact:true}).fill('Saved design and price reviewed.');
  await page.getByRole('button',{name:'Approve quote',exact:true}).click();
  await expect(page.getByTestId('approval-status')).toHaveText('Approved');
  await capture('attention-approved-quote');
  await persona(page,'dealer-a');
  await page.getByRole('button',{name:'Create simulated order',exact:true}).click();
  await expect(page.locator('.quote-order-confirmation')).toContainText('DEMO-3001');
  return {quote:'QUOTE-001',approval:'Approved by separate scoped persona',order:'DEMO-3001'};
}
export async function shortageWorkflow(page,capture=async()=>{}){
  await controls(page);await page.getByRole('button',{name:'Reset demo',exact:true}).click();await controls(page,false);
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await page.getByRole('link',{name:'Track shipment',exact:true}).click();
  await page.getByRole('checkbox',{name:'Auto-refresh every 15 seconds'}).uncheck();
  await page.getByRole('link',{name:'Report received quantities',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Receiving report',exact:true})).toBeVisible();
  const inputs=page.locator('.receiving-line input');
  await inputs.nth(0).fill('10');await inputs.nth(1).fill('10');await inputs.nth(2).fill('4');
  await page.getByRole('textbox',{name:'Receiving note',exact:true}).fill('Two siding units were not in this shipment.');
  await page.getByRole('button',{name:'Review received quantities',exact:true}).click();
  await expect(page.getByRole('region',{name:'Review received quantities'})).toContainText('2 missing');
  await page.getByRole('button',{name:'Submit receiving report',exact:true}).click();
  await expect(page.locator('.workflow-message')).toContainText('Shortage reported');
  await expect(page.locator('.receiving-unshipped')).toContainText('8 sample siding panel remain unshipped');
  await capture('attention-receiving-report');
  await openInbox(page);await expect(page.locator('.attention-item[data-category="receiving"]')).toContainText('2 missing (10/12 received)');
  await capture('attention-shortage');
  await persona(page,'support-agent');
  await page.getByRole('link',{name:'View receiving report',exact:true}).click();
  await page.getByRole('combobox',{name:'Report action',exact:true}).selectOption('replacement');
  await page.getByRole('textbox',{name:'Support response',exact:true}).fill('Replacement arranged for two siding units in this demonstration.');
  await page.getByRole('button',{name:'Record support response',exact:true}).click();
  await expect(page.locator('.workflow-message')).toContainText('Demo resolution recorded');
  await capture('attention-shortage-resolved');
  await openInbox(page);await expect(page.locator('.attention-item[data-category="receiving"]')).toHaveCount(0);
  await page.getByRole('button',{name:'History',exact:true}).click();
  await expect(page.locator('.attention-item[data-category="receiving"]')).toContainText('Shortage resolution recorded');
  return {shipment:'SHIP-1042-A',expected:12,received:10,missing:2,unshipped:8,resolution:'Replacement arranged (demo)'};
}

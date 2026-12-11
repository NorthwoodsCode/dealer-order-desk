import {expect} from '@playwright/test';
import {controls,trackingControl} from './workflow.mjs';
export const scenarioNames={partial:'Understand a partial shipment',saved:'Continue during an order-source outage',unavailable:'Handle an order with no saved information',delivery:'Prepare for an incoming delivery'};
export async function startJourney(page,id) {
  await page.getByRole('link',{name:'Explore scenarios',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Explore scenarios',exact:true})).toBeVisible();
  await page.getByRole('button',{name:`Start fresh scenario: ${scenarioNames[id]}`,exact:true}).click();
  await expect(page.getByRole('complementary',{name:'Customer journey guide'})).toBeVisible();
}
export async function journeyWorkflow(page,id,capture=async()=>{}) {
  await startJourney(page,id);
  const guide=page.getByRole('complementary',{name:'Customer journey guide'});
  if(id==='partial') {
    await expect(guide).toContainText('Verified order loaded.');
    await expect(page.locator('.lines-table')).toContainText('8');
    await capture('journey-partial');
    return {scenario:id,result:'verified order loaded'};
  }
  if(id==='saved') {
    await expect(guide).toContainText('Explain the partial shipment.');
    await controls(page);await page.getByRole('button',{name:'Simulate source outage',exact:true}).click();await controls(page,false);
    await page.getByRole('button',{name:'Refresh status',exact:true}).click();
  }
  if(id==='delivery') {
    await expect(guide).toContainText('Explain the shipment summary.');
    await trackingControl(page,'Simulate tracking outage');
  }
  await expect(guide).toContainText(id==='unavailable'?'No saved order was returned.':'Saved information was preserved.');
  const reference=await page.getByLabel('Support reference',{exact:true}).inputValue();
  await expect(guide).toContainText(reference);
  await capture(`journey-${id}`);
  await page.getByRole('button',{name:'Investigate as demo support',exact:true}).click();
  await expect(guide).toContainText('The matching support record is open.');
  await expect(page.getByLabel('Support reference',{exact:true})).toHaveValue(reference);
  if(id==='delivery') {
    await page.getByRole('button',{name:'Return to shipment tracking',exact:true}).click();
    await trackingControl(page,'Restore tracking feed');
  } else {
    await controls(page);await page.getByRole('button',{name:'Restore source',exact:true}).click();await controls(page,false);
    await page.getByRole('button',{name:'Return to dealer order',exact:true}).click();
  }
  await expect(guide).toContainText('Recovery verified.');
  await expect(guide).toContainText(reference);
  await capture(`journey-${id}-complete`);
  return {scenario:id,reference,result:'matching diagnostic and recovery verified'};
}

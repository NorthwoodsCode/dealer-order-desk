import {expect} from '@playwright/test';
import {controls} from './workflow.mjs';

export async function insightsWorkflow(page,capture=async()=>{}){
  await page.getByRole('link',{name:'Portal insights',exact:true}).click();
  await page.getByRole('button',{name:'Start fresh metrics walkthrough',exact:true}).click();
  await expect(page.getByRole('complementary',{name:'Customer journey guide'})).toContainText('Explain the partial shipment.');
  await controls(page);await page.getByRole('button',{name:'Simulate source outage',exact:true}).click();await controls(page,false);
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Showing last verified information'})).toBeVisible();
  await page.getByRole('button',{name:'Investigate as demo support',exact:true}).click();
  await controls(page);await page.getByRole('button',{name:'Restore source',exact:true}).click();await controls(page,false);
  await page.getByRole('button',{name:'Return to dealer order',exact:true}).click();
  await expect(page.getByRole('complementary',{name:'Customer journey guide'})).toContainText('Recovery verified.');
  await page.getByRole('button',{name:'Yes, I found it',exact:true}).click();
  await expect(page.getByRole('complementary',{name:'Order feedback'})).toContainText('Response recorded');
  await page.getByRole('link',{name:'Portal insights',exact:true}).click();
  await expect(page.getByTestId('value-reliability')).toHaveText('66.7%');
  await expect(page.getByTestId('value-self-service')).toHaveText('100%');
  await expect(page.getByTestId('value-adoption')).toHaveText('Not measured');
  await expect(page.getByTestId('value-support')).toHaveText('Not measured');
  await expect(page.getByTestId('value-arrival')).toHaveText('Not measured');
  await expect(page.locator('.insights-session-summary')).toContainText('1 guided journeys completed');
  await expect(page.getByTestId('value-recovery')).not.toHaveText('Not measured');
  await capture('insights-session');
  const session={verification:await page.getByTestId('value-reliability').innerText(),answers:await page.getByTestId('value-self-service').innerText(),recovery:await page.getByTestId('value-recovery').innerText()};
  await page.getByRole('button',{name:'Fictional business example',exact:true}).click();
  for(const [id,value] of Object.entries({adoption:'60%','self-service':'75%',search:'20%',reliability:'80%',freshness:'15.8%',support:'9 per 100 orders',partial:'20 per 100 partial orders',arrival:'80%'}))
    await expect(page.getByTestId(`value-${id}`)).toHaveText(value);
  await capture('insights-example');
  return {session,example:{adoption:'60%',answers:'75%',verification:'80%',arrival:'80%'},result:'Live workflow, feedback, recovery and calculated fictional examples verified'};
}

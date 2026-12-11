import {expect} from '@playwright/test';
import {controls} from './workflow.mjs';

export async function openProduct(page){
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();
  await page.getByRole('link',{name:'View products in 3D',exact:true}).click();
  await expect(page.getByRole('heading',{name:'3D product explorer',exact:true})).toBeVisible();
}
export async function productWorkflow(page,capture=async()=>{}){
  await controls(page);await page.getByRole('button',{name:'Reset demo',exact:true}).click();await controls(page,false);
  await openProduct(page);
  await expect(page.getByTestId('preview-render-state')).toHaveText('Interactive 3D',{timeout:15000});
  await expect(page.locator('.product-stage canvas')).toBeVisible();
  const selected=page.getByRole('region',{name:'Selected product component'});
  await expect(selected).toContainText('SAMPLE-SID-01');
  await expect(selected.locator('.product-quantities')).toContainText('Ordered20Shipped12Remaining8');
  await page.getByRole('button',{name:'Trim',exact:true}).click();
  await expect(selected).toContainText('SAMPLE-TRM-01');
  await page.getByRole('button',{name:'Siding',exact:true}).click();
  await capture('product-explorer');
  await page.getByRole('button',{name:'Explore configuration',exact:true}).click();
  await page.getByRole('combobox',{name:'Siding profile',exact:true}).selectOption('lap');
  await page.getByRole('button',{name:'Validate & preview',exact:true}).click();
  await expect(page.locator('.product-config')).toContainText('Choose Wide demo width');
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-profile','panel');
  await page.getByRole('combobox',{name:'Illustrative trim width',exact:true}).selectOption('wide');
  await page.getByRole('combobox',{name:'Color name',exact:true}).selectOption('graphite');
  await page.getByRole('button',{name:'Validate & preview',exact:true}).click();
  await expect(page.locator('.product-config')).toContainText('Draft accepted.');
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-profile','lap');
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-finish','graphite');
  await expect(page.getByTestId('accepted-spec')).toContainText('Diamond Kote Lap Siding');
  await capture('product-configuration');
  await page.getByRole('button',{name:'Explore order products',exact:true}).click();
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-profile','panel');
  await expect(selected.locator('.product-quantities')).toContainText('Ordered20Shipped12Remaining8');
  await page.getByRole('button',{name:'Yes, it helped',exact:true}).click();
  await expect(page.getByRole('region',{name:'3D preview feedback'})).toContainText('Response recorded');
  await page.getByRole('link',{name:'Portal insights',exact:true}).click();
  await expect(page.getByTestId('value-preview-success')).toHaveText('100%');
  await expect(page.getByTestId('value-preview-validation')).toHaveText('50%');
  await expect(page.getByTestId('value-preview-helpfulness')).toHaveText('100%');
  await expect(page.getByTestId('value-preview-speed')).not.toHaveText('Not measured');
  const timing=await page.getByTestId('value-preview-speed').innerText();
  await capture('product-insights');
  await page.getByRole('button',{name:'Fictional business example',exact:true}).click();
  await expect(page.getByTestId('value-preview-success')).toHaveText('90%');
  await expect(page.getByTestId('value-preview-speed')).toHaveText('1,400 ms');
  await expect(page.getByTestId('value-preview-validation')).toHaveText('80%');
  await expect(page.getByTestId('value-preview-helpfulness')).toHaveText('75%');
  return {renderer:'WebGL frame rendered',session:{rendering:'100%',configurationAcceptance:'50%',helpfulness:'100%',timeUntilInteractive:timing},example:{rendering:'90%',medianMs:1400,configurationAcceptance:'80%',helpfulness:'75%'},result:'Product mapping, rejected/accepted C# drafts, order preservation and metrics verified'};
}

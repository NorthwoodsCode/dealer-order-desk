import {test,expect} from '@playwright/test';
import {boot} from './workflow.mjs';
import {talkingPointWorkflow} from './talking-point-workflow.mjs';

test('talking points: hoverable text, keyboard, Escape, one hint and navigation cleanup',async({page})=>{
  await boot(page);
  const trigger=page.getByRole('button',{name:'Talking point for this page',exact:true}),tip=page.locator('.talking-point-tooltip');
  await expect(tip).toHaveCount(0);
  const before=await page.locator('.page-heading').boundingBox();
  await trigger.hover();await expect(tip).toBeVisible();
  expect(await page.locator('.page-heading').boundingBox()).toEqual(before);
  const id=await tip.getAttribute('id');await expect(trigger).toHaveAttribute('aria-describedby',id!);
  await tip.hover();await page.waitForTimeout(250);await expect(tip).toBeVisible();
  await page.locator('.masthead').hover();await expect(tip).toHaveCount(0);
  await trigger.focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
  await expect(trigger).toBeFocused();await expect(tip).toBeVisible();
  await page.keyboard.press('Escape');await expect(tip).toHaveCount(0);await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');await expect(tip).toBeVisible();
  await page.getByRole('link',{name:'DEMO-1042',exact:true}).click();await expect(tip).toHaveCount(0);
  await page.getByRole('button',{name:'Talking point for information freshness',exact:true}).hover();
  await expect(tip).toContainText('A failed check');
  await page.getByRole('button',{name:'Talking point for shipment quantities',exact:true}).hover();
  await expect(tip).toHaveCount(1);await expect(tip).toContainText('remaining quantities');
  await page.getByRole('button',{name:'Talking point for shipment quantities',exact:true}).click();
  await page.evaluate(()=>scrollBy(0,60));await expect(tip).toBeVisible();
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await expect(tip).toHaveCount(0);
});

test('talking points: current price, metric source and delivery context',async({page})=>{
  test.setTimeout(45000);
  await boot(page);await talkingPointWorkflow(page);
});

test('talking points: touch toggles, viewport edges, themes, quote preservation and print',async({browser,baseURL})=>{
  test.setTimeout(45000);
  const context=await browser.newContext({baseURL,hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  const page=await context.newPage();
  try {
    await boot(page);
    const trigger=page.getByRole('button',{name:'Talking point for this page',exact:true}),tip=page.locator('.talking-point-tooltip');
    for(const theme of ['light','dark']){
      if(await page.locator('html').getAttribute('data-theme')!==theme)await page.getByRole('button',{name:'Dark theme',exact:true}).tap();
      await trigger.tap();await expect(tip).toBeVisible();
      const bounds=await tip.boundingBox();expect(bounds!.x).toBeGreaterThanOrEqual(0);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(390);
      await trigger.tap();await expect(tip).toHaveCount(0);
      await trigger.tap();await page.getByRole('heading',{name:'Orders',exact:true}).tap();await expect(tip).toHaveCount(0);
    }
    await page.setViewportSize({width:768,height:1024});
    await page.goto('#/insights');
    await page.getByTestId('metric-adoption').getByRole('button').tap();await expect(tip).toBeVisible();
    await page.evaluate(()=>scrollBy(0,40));await expect(tip).toBeVisible();
    await page.setViewportSize({width:390,height:844});
    await page.goto('#/orders/DEMO-1042/products/quote');
    await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
    await page.getByRole('textbox',{name:'Project name',exact:true}).fill('Touch presentation');
    await page.getByRole('button',{name:'Talking point for sample pricing',exact:true}).tap();await expect(tip).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
    await page.getByRole('button',{name:'Save demo quote',exact:true}).tap();
    await page.getByRole('link',{name:'Review quote & create order',exact:false}).tap();
    const saved=page.getByRole('button',{name:'Talking point for saved quote',exact:true});
    await saved.tap();await expect(tip).toContainText('do not silently change');
    await expect(page.getByTestId('quote-total')).toHaveText('$1,203.00');
    await expect(page.locator('.quote-review')).toContainText('Touch presentation');
    await page.emulateMedia({media:'print'});await expect(tip).toBeHidden();await expect(saved).toBeHidden();
    await expect(page.locator('.quote-review')).toBeVisible();
    await expect(page.getByRole('heading',{name:'Quote activity',exact:true})).toBeHidden();
  } finally {await context.close();}
});

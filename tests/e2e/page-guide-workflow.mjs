import {expect} from '@playwright/test';

export async function pageGuideWorkflow(page, capture=async()=>{}) {
  const trigger=page.getByRole('button',{name:'Page guide',exact:true});
  const guide=page.locator('#page-guide');
  const routes=[
    ['#/quotes','Follow a project from design to order'],
    ['#/orders/DEMO-1042/products/quote','See the design and understand its price'],
    ['#/orders/DEMO-1042/products','Explain the products behind an order'],
    ['#/orders/DEMO-1042','Answer what shipped and what remains'],
    ['#/orders/DEMO-1042/tracking','Connect delivery progress to the right materials'],
    ['#/scenarios','Start with a customer need'],
    ['#/insights','Use each metric to guide an improvement'],
    ['#/orders','Find the right order']
  ];
  for(const [route,title] of routes){
    await page.evaluate(route=>{location.hash=route;},route);
    await expect(guide.locator('h2')).toHaveText(title);
    await expect(page.locator('.loading-line')).toHaveCount(0);
    await expect(trigger).toHaveAttribute('aria-expanded','false');
    await expect(guide).toBeHidden();
    await trigger.focus();await page.keyboard.press('Enter');
    await expect(guide).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded','true');
    await expect(guide.getByRole('heading',{name:'Value for Wausau',exact:true})).toBeVisible();
    if(route==='#/orders/DEMO-1042/products/quote') await capture('page-guide-configure');
    if(route==='#/insights') await capture('page-guide-insights');
  }
  await guide.getByRole('button',{name:'Close page guide',exact:true}).click();
  await expect(trigger).toBeFocused();
  await expect(guide).toBeHidden();
  await page.keyboard.press('Space');await expect(guide).toBeVisible();
  await guide.locator('summary').click();
  await expect(guide.locator('blockquote')).toBeVisible();
  const startingTheme=await page.locator('html').getAttribute('data-theme');
  const viewport=page.viewportSize();
  const layouts=[];
  for(const theme of ['light','dark']) {
    if((await page.locator('html').getAttribute('data-theme'))!==theme) await page.getByRole('button',{name:'Dark theme',exact:true}).click();
    for(const [label,width,height] of [['desktop',1180,820],['tablet',768,1024],['phone',390,844]]) {
      await page.setViewportSize({width,height});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
      await capture(`page-guide-${theme}-${label}`);
      layouts.push({theme,width,height,overflow:false});
    }
  }
  await page.setViewportSize(viewport);
  if((await page.locator('html').getAttribute('data-theme'))!==startingTheme) await page.getByRole('button',{name:'Dark theme',exact:true}).click();
  await guide.getByRole('button',{name:'Close page guide',exact:true}).click();
  return {routes:routes.map(([route])=>route),keyboard:true,closeRestoresFocus:true,layouts};
}

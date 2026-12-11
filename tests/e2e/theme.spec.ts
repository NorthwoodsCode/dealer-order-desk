import {test,expect} from '@playwright/test';
import {boot,controls,mainWorkflow} from './workflow.mjs';

test('theme follows the device until selected, persists across reload, and leaves other origin storage alone',async({page})=>{
  await page.emulateMedia({colorScheme:'light'});
  await boot(page);
  const toggle=page.getByRole('button',{name:'Dark theme',exact:true});
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await page.emulateMedia({colorScheme:'dark'});
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await page.evaluate(()=>localStorage.setItem('unrelated-project-preference','preserve-me'));
  const run=await page.getByTestId('run-id').textContent();
  await toggle.focus(); await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await page.emulateMedia({colorScheme:'light'});
  await page.emulateMedia({colorScheme:'dark'});
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  expect(await page.getByTestId('run-id').textContent()).toBe(run);
  await page.reload();
  await expect(page.getByRole('heading',{name:'Orders',exact:true})).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await toggle.click();
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(()=>localStorage.getItem('unrelated-project-preference'))).toBe('preserve-me');
});

test('dark dealer-to-support workflow retains readable content, touch layout and state when toggled',async({page})=>{
  await page.emulateMedia({colorScheme:'dark'});
  await boot(page);
  const toggle=page.getByRole('button',{name:'Dark theme',exact:true});
  const check=async()=>{
    const contrasts=await page.locator('h1,h2,.page-heading p,th,td,.badge,.notice-heading p,.diagnostic-summary p,.source-indicator,.reference-row input,button.primary:not(:disabled)').evaluateAll(nodes=>{
      const rgb=(s:string)=>s.match(/[\d.]+/g)!.map(Number);
      const lum=(c:number[])=>c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
      return nodes.filter(n=>(n as HTMLElement).offsetHeight>0).map(n=>{
        let el:Element|null=n, bg=[0,0,0,0];
        while(el && bg[3]===0){bg=rgb(getComputedStyle(el).backgroundColor);el=el.parentElement;}
        const levels=[lum(rgb(getComputedStyle(n).color)),lum(bg)].sort((a,b)=>a-b);
        return {text:n.textContent?.slice(0,70),ratio:(levels[1]+.05)/(levels[0]+.05)};
      });
    });
    expect(contrasts.filter(c=>c.ratio<4.5)).toEqual([]);
    for(const viewport of [{width:1180,height:820},{width:768,height:1024},{width:390,height:844}]){
      await page.setViewportSize(viewport);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
      const target=await toggle.boundingBox();
      expect(target!.height).toBeGreaterThanOrEqual(44);
    }
    await page.setViewportSize({width:1180,height:820});
  };
  await mainWorkflow(page,async(state:string)=>{
    await expect(toggle).toHaveAttribute('aria-pressed','true');
    await check();
    if(state==='cached-order'){
      const ref=await page.getByLabel('Support reference',{exact:true}).inputValue();
      const verified=await page.getByTestId('verified-at').textContent();
      const run=await page.getByTestId('run-id').textContent();
      await toggle.click(); await toggle.click();
      await expect(page.getByLabel('Support reference',{exact:true})).toHaveValue(ref);
      expect(await page.getByTestId('verified-at').textContent()).toBe(verified);
      expect(await page.getByTestId('run-id').textContent()).toBe(run);
    }
  });
  await controls(page);
  await page.getByRole('button',{name:'Uncached outage',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Order status temporarily unavailable'})).toBeVisible();
  await check();
});

test('denied storage and failed runtime still allow device theme and manual switching',async({page})=>{
  await page.emulateMedia({colorScheme:'dark'});
  await page.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage denied','SecurityError');}});});
  await page.route('**/dotnet.js',route=>route.abort('failed'));
  await page.goto('');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(page.getByRole('heading',{name:'We couldn’t start the application'})).toBeVisible();
  const toggle=page.getByRole('button',{name:'Dark theme',exact:true});
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await page.unroute('**/dotnet.js');
  await page.getByRole('button',{name:'Reload application'}).click();
  await expect(page.getByRole('heading',{name:'Orders',exact:true})).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-pressed','true');
});

import {test,expect} from '@playwright/test';

test('care day selection, private widget preferences and story library',async({page})=>{
 const weather=[];
 page.on('request',req=>{if(req.url().includes('/api/weather'))weather.push(req.url())});
 await page.goto('/');
 const days=page.getByRole('group',{name:'Choose a care day'}).getByRole('button');
 await expect(days).toHaveCount(7);
 await days.nth(5).click();
 await expect(days.nth(5)).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Return to today'}).click();
 await expect(days.last()).toHaveAttribute('aria-pressed','true');
 async function widgets(){
   await page.getByText('Live widgets & local time',{exact:true}).click();
   await page.getByText('Customise widgets',{exact:true}).click();
 }
 await widgets();
 await page.getByRole('button',{name:'Move Sleep up'}).click();
 await page.getByRole('checkbox',{name:'Nappies'}).uncheck();
 await page.reload();
 await widgets();
 const tiles=page.locator('.live-widgets-grid button');
 await expect(tiles).toHaveCount(4);
 await expect(tiles.first()).toContainText(/Awake Window|Sleep Timer/);
 await page.getByRole('button',{name:'Restore default widgets'}).click();
 await expect(tiles).toHaveCount(5);
 expect(weather).toEqual([]);
 await page.goto('/#Sleep%20tracker');
 await page.getByRole('group',{name:'Sleep Studio views'}).getByRole('button',{name:'Storybooks'}).click();
 await expect(page.getByRole('heading',{name:'Story library'})).toBeVisible();
});

test('mobile day selection and sleep mixer controls',async({page})=>{
 await page.goto('/mobile/');
 await page.getByRole('group',{name:'Choose a care day'}).getByRole('button').nth(5).click();
 await page.getByRole('button',{name:'Return to today'}).click();
 await page.goto('/mobile/#Sleep%20sounds');
 await page.getByLabel('Blend with').selectOption('rain');
 await page.getByRole('button',{name:'Play sound'}).click();
 await expect(page.getByLabel('Blend with')).toBeDisabled();
 await page.getByLabel('Second sound').fill('42');
 await page.getByRole('button',{name:'Stop sound'}).click();
 await expect(page.getByLabel('Blend with')).toBeEnabled();
});

test('a partial basket never looks like a complete price',async({page})=>{
 await page.route('**/api/prices',route=>route.fulfill({json:{rows:route.request().postDataJSON().product==='avent-125-twin'?
   [{store:'babykingdom',offer:{price:27.99,available:true},url:'https://www.babykingdom.com.au/',checkedAt:new Date().toISOString()}]:[]}}));
 await page.goto('/#Baby%20catalogue');
 const cards=page.locator('.live-products article');
 await cards.filter({hasText:'Philips Avent Natural Response Baby Bottles'}).first().getByText('Add to list').click();
 const list=page.getByRole('region',{name:'Shopping list'});
 await list.getByText('Check list prices').click();
 await expect(list).toContainText('$27.99');
 await list.getByRole('button',{name:/Increase/}).click();
 await expect(list).toContainText('$55.98');
 await cards.getByText('Add to list').first().click();
 await expect(list).toContainText('1 of 2 prices verified');
 await expect(list).not.toContainText('$55.98');
});

test('a spoken-style bottle request requires review before saving',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Ask LifeLog assistant'}).click();
 const panel=page.getByRole('dialog',{name:'LifeLog assistant'});
 await panel.getByRole('textbox').fill('Log a bottle of 47 mL');
 await panel.getByRole('button',{name:'Send question'}).click();
 await panel.getByRole('button',{name:'Review bottle'}).click();
 await expect(page.getByLabel('Volume (mL)')).toHaveValue('47');
 await page.getByRole('button',{name:'Close dialog'}).click();
 await expect(page.locator('.metric-feed')).toContainText('170');
});

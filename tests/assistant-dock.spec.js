import {test,expect} from '@playwright/test';

test('assistant follows the selected child across pages and closes by keyboard',async({page},testInfo)=>{
  const mobile=testInfo.project.name!=='desktop-chromium';
  await page.goto((mobile?'/mobile/':'/')+'#Growth%20%26%20profile');
  await page.getByRole('button',{name:'Ask LifeLog assistant'}).click();
  const panel=page.getByRole('dialog',{name:'LifeLog assistant'});
  await expect(panel).toContainText('Hazel Bennett · Growth & profile');
  await panel.getByRole('button',{name:'What was the latest weight?'}).click();
  await expect(panel).toContainText('3.42 kg');
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Ask LifeLog assistant'})).toBeFocused();
});

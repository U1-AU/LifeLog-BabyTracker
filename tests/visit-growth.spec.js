import {readFile} from 'node:fs/promises';
import {test,expect} from '@playwright/test';

test('visit brief exports only the selected fictional care data',async({page})=>{
  await page.goto('/#Health%20reports');
  const brief=page.getByRole('region',{name:'Visit brief'});
  await expect(brief).toBeVisible();
  const choices=brief.getByRole('group',{name:'Choose recent notes and care events'});
  const observations=choices.getByRole('checkbox');
  await expect(observations.first()).toBeVisible();
  const chosen=await choices.locator('strong').first().innerText();
  await observations.first().check();
  await brief.getByLabel('Include latest growth measurements').uncheck();
  await brief.getByLabel('Questions for the visit').fill('Fictional question for the check-up');
  const download=page.waitForEvent('download');
  await brief.getByRole('button',{name:'Download visit brief'}).click();
  const file=await download;
  expect(file.suggestedFilename()).toBe('LifeLog-visit-brief.txt');
  const content=await readFile(await file.path(),'utf8');
  expect(content).toContain('Fictional question for the check-up');
  expect(content).toContain('Selected observations');
  expect(content).toContain(chosen.split(' · ').at(-1));
  expect(content).not.toContain('Latest recorded measurements');
  for(const line of await choices.locator('strong').allTextContents()){
    const fact=line.split(' · ').at(-1);
    if(line!==chosen&&fact!==chosen.split(' · ').at(-1))expect(content).not.toContain(fact);
  }
});

test('growth chart filters records and exposes measured values without using the plot',async({page})=>{
  await page.goto('/#Growth%20%26%20profile');
  const panel=page.locator('.growth-panel');
  await expect(panel.getByRole('heading',{name:'Growth chart'})).toBeVisible();
  await panel.getByRole('button',{name:'Height',exact:true}).click();
  await panel.getByLabel('Growth chart period').selectOption('30');
  await expect(panel.getByRole('img',{name:'Height / length measurement history'})).toBeVisible();
  const inspection=panel.getByLabel('Inspect measurement');
  const first=inspection.locator('option').first();
  await expect(first).toContainText('cm');
  await inspection.selectOption(await first.getAttribute('value'));
  await expect(panel.locator('.growth-reading')).toContainText('Recorded by');
  await panel.getByText('View measurement table').click();
  await expect(panel.getByRole('row').nth(1)).toContainText('cm');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('feeding comparison and family achievements work for the demo profile',async({page})=>{
  await page.goto('/#Feeding%20lab');
  const tracker=page.getByRole('region',{name:'Feeding & weight check-in'});
  await expect(tracker).toBeVisible();
  await tracker.getByText('Compare with a clinician-provided target').click();
  await tracker.getByLabel('Clinician-provided target (kg)').fill('4');
  await tracker.getByRole('button',{name:'Compare recorded weight'}).click();
  await expect(tracker.getByRole('status')).toContainText('below the entered target');
  await page.goto('/#Family%20achievements');
  await expect(page.getByRole('heading',{name:'Small moments',exact:false})).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'Parents & caregivers'})).toBeVisible();
  await expect(page.locator('.achievement-card[data-earned="true"]').first()).toBeVisible();
  await page.goto('/#LifeLog%20assistant');
  await page.getByRole('button',{name:'What was the latest weight?'}).click();
  await expect(page.locator('.answer').last()).toContainText('kg');
});

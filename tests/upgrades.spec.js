import { test, expect } from '@playwright/test';

async function openDemo(page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Hazel Bennett' })).toBeVisible();
}

async function openRailPage(page,name,group){
  const rail=page.getByRole('navigation',{name:'Workspace',exact:true});
  const item=rail.getByRole('button',{name,exact:true});
  if(!await item.isVisible())await rail.getByRole('button',{name:group,exact:true}).click();
  await item.click();
}

test('nursing timer, repeat bottle formula nutrition, solids reaction and midnight-split sleep', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Full feeding/sleep workflow runs on desktop chromium');
  await openDemo(page);

  // 1. Live nursing timer with side switch & reload persistence
  await openRailPage(page,'Feeding lab','Studios');
  await page.getByRole('button', { name: 'Start feeding timer' }).click();
  await expect(page.getByText(/Breastfeeding · left side/)).toBeVisible();

  await page.getByRole('button', { name: 'Right', exact: true }).click();
  await expect(page.getByText(/Breastfeeding · right side/)).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await expect(page.getByRole('button', { name: /Nursing \(right\)/ })).toBeVisible();

  await openRailPage(page,'Feeding lab','Studios');
  await page.getByRole('button', { name: 'End & save session' }).click();
  await expect(page.getByText(/Feeding session saved/)).toBeVisible();

  await page.getByRole('button', { name: 'Care timeline', exact: true }).click();
  await expect(page.getByText(/Right side/).first()).toBeVisible();

  // 2. Confirmed formula nutrition + automatic dropdown & product photo + Repeat bottle carry-forward
  await openRailPage(page,'Feeding lab','Studios');
  const coverageLine = page.getByText(/Nutrition estimates cover/);
  const initialMatch = (await coverageLine.textContent()).match(/cover ([\d,.]+) mL/);
  const initialCovered = initialMatch ? Number(initialMatch[1].replace(/,/g, '')) : 0;

  await page.getByLabel('Product barcode').fill('NAN');
  await expect(page.getByRole('region', { name: 'Instant local matches' })).toContainText('Nestlé NAN Comfort 1 Infant Formula');
  await expect(page.getByRole('link', { name: /Search Google/ })).toHaveAttribute('href', /google\.com\/search\?q=NAN\+baby\+product\+Australia/);
  await page.getByLabel('Product barcode').fill('Panadol');
  await expect(page.getByRole('region', { name: 'Instant local matches' })).toContainText("Children's Panadol");

  await page.getByLabel('Search formula brand').fill('a2 Platinum');
  await expect(page.getByRole('region', { name: 'Detected formula options' })).toContainText('a2 Platinum Premium Infant Formula Stage 1');
  await page.getByLabel('Search formula brand').fill('Karicare Goat');
  await expect(page.getByRole('region', { name: 'Detected formula options' })).toContainText('Karicare Goat Milk');
  await page.getByLabel('Search formula brand').fill('Aptamil');
  const aptamilImg = page.locator('.formula-selected-card img[src="/products/aptamil-gold-1.jpg"]');
  await expect(aptamilImg).toBeVisible();
  await expect.poll(() => aptamilImg.evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('.formula-selected-card')).toContainText('Chemist Warehouse · $29.99');
  await expect(page.locator('.formula-selected-card')).toContainText('Woolworths · $30.00');
  await expect(page.locator('.formula-selected-card')).toContainText('Coles · $30.00');
  const formulaSelectText = await page.getByLabel('Select formula').textContent();
  expect(formulaSelectText).toMatch(/NAN Comfort 3/);
  expect(formulaSelectText).toMatch(/Alula Gentle/);
  expect(formulaSelectText).toMatch(/Karicare Goat/);
  await page.getByLabel('Select formula').selectOption('retail:nan-comfort-1');
  await expect(page.locator('.formula-selected-card img[src="/products/nan-comfort.jpg"]')).toBeVisible();

  await page.getByRole('button', { name: 'Try a fictional formula barcode' }).click();
  await expect(page.locator('.formula-selected-card img[src="/products/little-meadow.svg"]')).toBeVisible();
  await page.getByLabel(/Volume drunk \(mL\)/).fill('120');
  await page.getByLabel(/prepared-formula column/).check();
  await page.getByRole('button', { name: 'Save formula feed' }).click();
  await expect(page.getByText(/Formula feed saved/)).toBeVisible();
  await expect(coverageLine).toContainText(`${initialCovered + 120} mL`);

  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await page.getByRole('button', { name: /Repeat bottle/ }).click();
  const carryCheck = page.getByLabel(/Keep confirmed nutrition label/);
  await expect(carryCheck).toBeChecked();
  await page.getByLabel(/Volume \(mL\)/).fill('150');
  await page.getByRole('button', { name: 'Save entry' }).click();

  await openRailPage(page,'Feeding lab','Studios');
  await expect(coverageLine).toContainText(`${initialCovered + 270} mL`);

  // 3. Solids reaction tracking
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await page.getByRole('button', { name: 'Add a care entry' }).click();
  await page.getByRole('button', { name: 'Solids', exact: true }).click();
  await page.getByLabel('Observed reaction').selectOption('mild');
  await page.getByLabel(/Food offered and notes/).fill('Steamed pear puree');
  await page.getByRole('button', { name: 'Save entry' }).click();
  await page.getByRole('button', { name: 'Care timeline', exact: true }).click();
  await expect(page.getByText(/Mild · watch/).first()).toBeVisible();

  // 4. Midnight-split sleep calculation on Sleep tracker
  await openRailPage(page,'Sleep Studio','Studios');
  const initialTodaySleep = await page.locator('.sleep-selection strong').textContent();
  const { startStr, endStr, durationMin } = await page.evaluate(() => {
    const n = new Date();
    const fmt = (d) => new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const startToday = new Date(n.getFullYear(), n.getMonth(), n.getDate(), 0, 0, 0);
    const split = Math.min(120, Math.max(20, Math.floor((n - startToday) / 60000) - 5));
    const end = new Date(startToday.getTime() + split * 60000);
    const total = split + 120;
    const start = new Date(end.getTime() - total * 60000);
    return { startStr: fmt(start), endStr: fmt(end), durationMin: total };
  });

  await page.getByRole('button', { name: 'Log a sleep' }).click();
  const sleepDialog = page.getByRole('dialog');
  await sleepDialog.getByLabel(/When · device time/).fill(endStr);
  await sleepDialog.getByLabel(/Duration \(min\)/).fill(String(durationMin));
  await sleepDialog.getByLabel(/Sleep category/).selectOption('night');
  await sleepDialog.getByLabel(/Feed before sleep/).selectOption('formula');
  await sleepDialog.getByLabel(/Vomit \/ sickness check/).selectOption('spitup');
  await sleepDialog.getByLabel(/Sleep started/).fill(startStr);
  await sleepDialog.getByLabel('Details').fill('Burped well before settling');
  await sleepDialog.getByRole('button', { name: 'Save entry' }).click();

  await expect(page.locator('.sleep-selection strong')).not.toHaveText(initialTodaySleep);
  await expect(page.locator('.sleep-recent')).toContainText('Formula bottle');
  await expect(page.locator('.sleep-recent')).toContainText('Mild spit-up / posset');
  await expect(page.locator('.sleep-recent')).toContainText('Burped well before settling');

  // 4b. Live timer Start sleep -> End sleep preserves feed type, sickness check & notes
  await page.getByLabel('Feed before sleep').first().selectOption('breastfeed');
  await page.getByLabel('Vomit / sickness check').first().selectOption('vomit');
  await page.getByLabel('Sleep notes (optional)').fill('Slight spit-up after wind');
  await page.getByRole('button', { name: 'Start sleep', exact: true }).click();
  await expect(page.getByText(/Breastfed before sleep · Vomiting noted · Slight spit-up after wind/)).toBeVisible();
  await page.getByRole('button', { name: 'End sleep and save' }).click();
  await expect(page.locator('.sleep-recent')).toContainText('Breastfed before sleep · Vomiting noted · Slight spit-up after wind');
});

test('per-profile scoping, encrypted backup, audit log, offline sync and pregnancy studio', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Security, scoping and offline queue run on desktop chromium');
  await openDemo(page);

  // 1. Offline queue -> reconnect sync
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Log nappy' }).click();
  await page.getByLabel('Details').fill('Offline queue check');
  await page.getByRole('button', { name: 'Save entry' }).click();
  await expect(page.getByText(/Saved offline · 1 pending entry/)).toBeVisible();

  await page.context().setOffline(false);
  // Window 'online' event triggers automatic flush; wait cleanly for offline queue badge to clear
  await expect(page.getByText(/Saved offline/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Care timeline', exact: true }).click();
  await expect(page.getByText('Offline queue check')).toBeVisible();

  // 2. Pregnancy studio 3D canvas, everyday size analogy & Australian antenatal card
  await openRailPage(page,'Pregnancy Studio','Studios');
  await expect(page.locator('canvas[data-week="24"]')).toBeVisible();
  await expect(page.getByText(/Illustrative size: Ear of corn/)).toBeVisible();
  await expect(page.getByText(/Australian antenatal guidance · Week 24/)).toBeVisible();

  // 2b. Interactive Overview live clock, rhythm strip, baby/parent check-in chip & assistant 4-7-8 breath reset
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await page.locator('.today-utilities summary').click();
  await expect(page.getByRole('region', { name: 'Local time and weather' })).toBeVisible();
  await expect(page.locator('.local-time-readout')).toBeVisible();
  await page.getByLabel('Australian city').selectOption('Sydney');
  await expect(page.getByText(/Sydney ·/)).toBeVisible();
  await expect(page.getByRole('heading', { name: '24-hour care rhythm' })).toBeVisible();
  await page.getByRole('button', { name: 'Baby settled & calm' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByLabel('Details')).toHaveValue(/settled, comfortable and calm/);
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Take a calming breath' }).click();
  await page.getByRole('button', { name: 'Start breathing' }).click();
  await expect(page.getByText('Breathe in gently')).toBeVisible();

  // 2c. Baby catalogue expanded categories, CW/Woolworths/Coles Main Shops, sourced AUD prices & full searchability
  await openRailPage(page,'Baby catalogue','Studios');
  await expect(page.getByRole('button', { name: 'Nappies & Wipes', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skincare & Health', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Baby Food & Solids', exact: true })).toBeVisible();
  await expect(page.locator('.live-products')).toContainText('$29.99');
  await expect(page.locator('.live-products')).toContainText('$30.00');
  await page.getByLabel('Search live products').fill('a2 platinum');
  await expect(page.locator('.directory-grid')).toContainText('$42.99');
  await expect(page.locator('.directory-grid')).toContainText('$43.00');
  await page.getByLabel('Search live products').fill('Love To Dream');
  await expect(page.getByRole('region', { name: 'Auto-detected brands and products' })).toContainText('Love To Dream Swaddle Up');
  await page.getByLabel('Search live products').fill('Sudocrem');
  await expect(page.getByRole('region', { name: 'Auto-detected brands and products' })).toContainText('Sudocrem Healing Cream');
  const sudoImg = page.locator('.live-products img[src="/products/sudocrem-60.jpg"]');
  await expect(sudoImg).toBeVisible();
  await expect.poll(() => sudoImg.evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('.live-products')).toContainText('$9.50');
  await page.getByLabel('Search live products').fill('');
  await page.getByRole('button', { name: 'Main shops', exact: true }).click();
  for (const storeName of ['Chemist Warehouse', 'Woolworths', 'Coles']) {
    await expect(page.locator('.catalogue-stores .store-grid').getByText(storeName, { exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: 'All stores', exact: true }).click();
  for (const storeName of ['Chemist Warehouse', 'Baby Bunting', 'Kmart Australia', 'Target Australia', 'Woolworths', 'Coles', 'BIG W']) {
    await expect(page.locator('.catalogue-stores .store-grid').getByText(storeName, { exact: true })).toBeVisible();
  }
  await page.getByLabel(/Find branches near your suburb/).fill('Melbourne VIC');
  await expect(page.locator('.catalogue-stores a').first()).toHaveAttribute('href', /google\.com\/maps\/search/);

  // 2d. Sleep sounds extra soothing tracks + Kids Bible bedtime stories
  await openRailPage(page,'Sleep Studio','Studios');
  await page.getByRole('group',{name:'Sleep Studio views'}).getByRole('button',{name:'Sounds',exact:true}).click();
  await expect(page.getByRole('button', { name: /Ocean swells/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Womb heartbeat/ })).toBeVisible();
  await page.getByRole('group',{name:'Sleep Studio views'}).getByRole('button',{name:'Storybooks',exact:true}).click();
  await page.getByRole('button',{name:'Bible retellings',exact:true}).click();
  await page.getByRole('button', { name: 'Noah’s Cozy Floating Ark',exact:true }).click();
  await expect(page.getByText(/Outside the warm wooden ark/)).toBeVisible();
  await page.getByRole('button', { name: /Read aloud quietly/ }).click();

  // 2e. Health visits doctor & clinic search, encrypted linking, persistence & appointment prefill
  await openRailPage(page,'Health visits','Family resources');
  await page.getByLabel('Search doctors or clinics').fill('Royal Children');
  await expect(page.locator('.clinic-grid')).toContainText('The Royal Children’s Hospital Melbourne');
  await page.locator('.clinic-card').first().getByRole('button', { name: /Link to Hazel Bennett/ }).click();
  await expect(page.locator('.doctor-grid')).toContainText('The Royal Children’s Hospital Melbourne');
  await page.reload();
  await openRailPage(page,'Health visits','Family resources');
  await expect(page.locator('.doctor-grid')).toContainText('The Royal Children’s Hospital Melbourne');
  await page.getByRole('button', { name: 'Add doctor / clinic' }).click();
  await page.getByLabel('Doctor or clinic name').fill('Dr Maya Chen');
  await page.getByLabel(/Medical centre/).fill('Melbourne Family GP Clinic');
  await page.getByLabel('Suburb or postcode (optional)').fill('Melbourne VIC 3000');
  await page.getByLabel('Phone number (optional)').fill('03 9000 1234');
  await page.getByLabel(/Clinic website/).fill('https://www.hotdoc.com.au/');
  await page.getByRole('button', { name: 'Save linked doctor' }).click();
  await expect(page.locator('.doctor-grid')).toContainText('Dr Maya Chen');
  await page.locator('.doctor-card', { hasText: 'Dr Maya Chen' }).getByRole('button', { name: 'Schedule appointment' }).click();
  await expect(page.getByRole('dialog').getByLabel('Reminder title')).toHaveValue(/Dr Maya Chen/);
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Unlink Dr Maya Chen' }).click();
  await expect(page.locator('.doctor-grid')).not.toContainText('Dr Maya Chen');

  // 3. Encrypted backup export + Audit log
  await page.getByRole('button', { name: 'Workspace settings', exact: true }).click();
  await page.getByRole('button', { name: /Privacy & access/ }).click();
  await page.getByRole('button', { name: 'Export encrypted backup' }).click();
  await page.getByLabel('Backup passphrase').fill('FictionalPassphrase123!');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download encrypted backup' }).click()
  ]);
  expect(download.suggestedFilename()).toBe('lifelog-encrypted-backup.json');

  await page.getByRole('button', { name: 'Security audit log' }).click();
  await expect(page.getByRole('heading', { name: /Recent security events/ })).toBeVisible();
  await expect(page.getByText('BACKUP_EXPORTED').first()).toBeVisible();

  // 4. Scoped caregiver access (Hazel only; Baby Bennett hidden)
  await page.getByRole('button', { name: 'Care team', exact: true }).click();
  await page.getByRole('button', { name: 'Add caregiver' }).click();
  await page.getByLabel('Fictional caregiver name').fill('Morgan Scoped');
  await page.getByLabel('All household profiles').uncheck();
  await page.getByLabel('Baby Bennett').uncheck();
  await page.getByRole('button', { name: 'Create caregiver key' }).click();
  const scopedKey = await page.getByLabel('Generated access key').inputValue();
  expect(scopedKey.length).toBeGreaterThan(10);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('Hazel Bennett').first()).toBeVisible();

  await page.getByRole('button', { name: /Privacy & access/ }).click();
  await page.getByRole('button', { name: 'Lock workspace' }).click();
  await page.getByRole('button', { name: 'Lock now' }).click();

  await page.getByLabel('Workspace access key').fill(scopedKey);
  await page.getByRole('button', { name: 'Unlock workspace' }).click();
  await expect(page.locator('.profileSelect')).toContainText('Hazel Bennett');

  await page.locator('.profileSelect').click();
  await expect(page.getByRole('dialog').getByText('Hazel Bennett')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('Baby Bennett')).toHaveCount(0);
});

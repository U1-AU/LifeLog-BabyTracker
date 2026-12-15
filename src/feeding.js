export const nutrients = [
  ['energy', 'Energy', 'kJ', 500],
  ['protein', 'Protein', 'g', 10],
  ['fat', 'Fat', 'g', 20],
  ['carbs', 'Carbohydrate', 'g', 25],
];

export function nutritionFor(volume, per100) {
  return Object.fromEntries(nutrients.map(([key]) => [key, volume * per100[key] / 100]));
}

export function nutritionSummary(entries) {
  const feeds = entries.filter(e => e.type === 'feed');
  const tracked = feeds.filter(e => e.formula);
  const covered = tracked.reduce((sum, e) => sum + e.value, 0);
  const volume = feeds.reduce((sum, e) => sum + e.value, 0);
  const totals = Object.fromEntries(nutrients.map(([key]) => [
    key, tracked.reduce((sum, e) => sum + e.value * e.formula.per100[key] / 100, 0),
  ]));
  return { count: feeds.length, volume, covered, totals };
}

export const products = [
  { code: '2000000000015', name: 'Little Meadow Formula', category: 'Formula', detail: '900 g · fictional label',
    per100: { energy: 282, protein: 1.7, fat: 3.9, carbs: 7.6 }, prices: [24.9, 25.5, 23.9] },
  { code: '2000000000022', name: 'Cloudline Feeding Bottle', category: 'Bottles', detail: '150 mL capacity', prices: [12, 9.9, 11.5] },
  { code: '2000000000039', name: 'Fern Cotton Bodysuit', category: 'Clothing', detail: 'Size 000 · single pack', prices: [14, 10, 13.5] },
  { code: '2000000000046', name: 'Soft Sky Fitted Sheet', category: 'Bedding', detail: 'Cot sheet · single pack', prices: [19, 16, 17] },
  { code: '2000000000053', name: 'Wattle Compact Pram', category: 'Prams', detail: 'Compact fold · demo product', prices: [399, 419, 379] },
  { code: '2000000000060', name: 'Sprout Newborn Nappies', category: 'Nappies', detail: '40 pack', prices: [14, 16, 15] },
];

export function findProduct(code) {
  const digits = String(code).trim();
  return products.find(p => p.code === digits || '0' + p.code === digits);
}

export const measure = value => new Intl.NumberFormat('en-AU', {
  maximumFractionDigits: 3,
}).format(value);

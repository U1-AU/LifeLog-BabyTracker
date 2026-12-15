import assert from 'node:assert/strict';
import test from 'node:test';
import {findProduct,nutritionFor,nutritionSummary,products} from '../src/feeding.js';

test('formula scales by consumed volume, with uncovered feeds excluded from nutrients', () => {
  const per100 = {energy:280,protein:2,fat:4,carbs:8};
  assert.deepEqual(nutritionFor(50,per100),{energy:140,protein:1,fat:2,carbs:4});
  const summary = nutritionSummary([
    {type:'feed',value:50,formula:{per100}},
    {type:'feed',value:35},
    {type:'sleep',value:75},
  ]);
  assert.equal(summary.volume,85);
  assert.equal(summary.covered,50);
  assert.equal(summary.totals.energy,140);
});

test('barcode resolves only catalogued products and bottles supply no nutrient values', () => {
  assert.equal(findProduct('0'+products[0].code),products[0]);
  assert.equal(findProduct(products[1].code).per100,undefined);
  assert.equal(findProduct('12345678'),undefined);
});

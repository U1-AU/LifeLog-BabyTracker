import assert from 'node:assert/strict';
import test from 'node:test';
import {parseOffer,livePrices} from '../server/prices.js';
import {readLabel,productByBarcode} from '../src/scanReading.js';
import {retailProducts} from '../src/retail.js';

test('scans distinguish retail variants, formula text and printed bottle markings', ()=>{
  assert.equal(productByBarcode('08720689011631').id,'avent-125-twin');
  assert.equal(readLabel('NAN COMFORT 1\n800 g',87).product.gtin,'7613287081650');
  assert.deepEqual(readLabel('50 mL\n100 mL\n150 mL',86),{kind:'bottle',marks:[50,100,150]});
  assert.equal(readLabel('Protein per 100 mL prepared',95),null);
  assert.equal(readLabel('150 mL',55),null);
});

test('retailer prices require an exact barcode and a single Australian-currency offer', ()=>{
  const gtin='8720689011631';
  const retail = JSON.stringify({variants:[{barcode:gtin,price:2799,available:true},{barcode:'123',price:200,available:true}]});
  assert.deepEqual(parseOffer(retail,'shopify',gtin),{price:27.99,available:true});
  assert.equal(parseOffer(retail,'shopify','234'),null);
  const html = currency=>'<script type="application/ld+json">'+JSON.stringify({
    '@type':'Product',gtin13:gtin,offers:{'@type':'Offer',priceCurrency:currency,price:'28.40',availability:'https://schema.org/InStock'},
  })+'</script>';
  assert.deepEqual(parseOffer(html('AUD'),'schema',gtin),{price:28.4,available:true});
  assert.equal(parseOffer(html('USD'),'schema',gtin),null);
});
test('a markdown requires a higher reference price for the matched variant',()=>{
  const barcode='8720689011631';
  const feed=compare_at_price=>JSON.stringify({variants:[{barcode,price:2799,compare_at_price,available:true}]});
  assert.equal(parseOffer(feed(3499),'shopify',barcode).referencePrice,34.99);
  assert.equal(parseOffer(feed(2799),'shopify',barcode).referencePrice,undefined);
});

test('retailer requests use only curated destinations and preserve failures per retailer',async()=>{
  const seen=[];
  const product=retailProducts[0];
  const offers=await livePrices(product,async(url,options)=>{
    seen.push(url);
    assert.equal(options.redirect,'error');
    if(url.endsWith('.js')) return new Response(JSON.stringify({variants:[{barcode:product.gtin,price:2800,available:true}]}));
    return new Response('Unavailable',{status:503});
  });
  assert.equal(seen.length,3);
  assert.equal(offers.filter(x=>x.offer?.price===28).length,2);
  assert.equal(offers.find(x=>x.store==='bigw').offer,null);
});

import {chemistWarehouseSearchUrl,stores} from '../src/retail.js';

const normalise = value => typeof value === 'string' ? value.replace(/^0+/, '') : '';

export function parseOffer(body, format, gtin) {
  if (format === 'shopify') {
    const {variants} = JSON.parse(body);
    const match = variants?.filter(v => normalise(v.barcode) === gtin);
    if (match?.length !== 1 || !Number.isSafeInteger(match[0].price) || match[0].price <= 0) return null;
    const variant=match[0];
    const referencePrice=Number.isSafeInteger(variant.compare_at_price)&&variant.compare_at_price>variant.price
      ? variant.compare_at_price/100 : undefined;
    return {price:variant.price/100,available:typeof variant.available==='boolean'?variant.available:null,
      ...(referencePrice===undefined?{}:{referencePrice})};
  }
  for (const [, script] of body.matchAll(/<script\b[^>]*\btype\s*=\s*['"]application\/ld\+json['"][^>]*>([\s\S]*?)<\/script>/gi)) {
    let data;
    try {data = JSON.parse(script);} catch {continue;}
    const products = Array.isArray(data) ? data : data?.['@graph'] ?? [data];
    if (!Array.isArray(products)) continue;
    for (const item of products) {
      if (item?.['@type'] !== 'Product' ||
          normalise(item.gtin13 ?? item.gtin14 ?? item.gtin ?? item.gtin12) !== gtin) continue;
      const offer = Array.isArray(item.offers) && item.offers.length === 1 ? item.offers[0] : item.offers;
      if (offer?.['@type'] !== 'Offer' || offer.priceCurrency !== 'AUD' ||
          !/^\d+(?:\.\d{1,2})?$/.test(String(offer.price))) continue;
      const price = Number(offer.price);
      if (price <= 0 || price > 100000) continue;
      const stock = String(offer.availability).split('/').pop();
      return {price, available:stock === 'InStock' ? true : stock === 'OutOfStock' ? false : null};
    }
  }
  return null;
}

async function boundedText(response) {
  if (!response.ok || !response.body) throw Error('Price unavailable');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0, text = '';
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) return text + decoder.decode();
      bytes += value.length;
      if (bytes > 2_000_000) throw Error('Response too large');
      text += decoder.decode(value, {stream:true});
    }
  } finally {
    await reader.cancel().catch(()=>{});
  }
}

export async function livePrices(product, request = fetch) {
  return Promise.all(product.listings.map(async ({store, format, path}) => {
    const url = new URL(path, stores[store].site).href;
    try {
      // Every destination is compiled into the catalogue. Requests carry no family data.
      const response = await request(format === 'shopify' ? url+'.js' : url, {
        redirect:'error', signal:AbortSignal.timeout(7000),
        headers:{Accept:format === 'shopify' ? 'application/json' : 'text/html'},
      });
      const offer = parseOffer(await boundedText(response),format,product.gtin);
      return {store,url,offer,checkedAt:new Date().toISOString()};
    } catch {
      return {store,url,offer:null,checkedAt:new Date().toISOString()};
    }
  }));
}

const liveSearchStores = [
  ['cutprice', 'https://www.cutpricepharmacy.com.au/'],
  ['babykingdom', 'https://www.babykingdom.com.au/'],
];

// Shop responses are outside data: only follow links that stay on that shop's website.
function productLink(value, origin) {
  if (!value) return null;
  try {
    const url = new URL(String(value).replace(/^\/+/, ''), origin);
    return url.origin === new URL(origin).origin ? url.href : null;
  } catch {return null;}
}

export async function searchLiveAustralianStores(query, request = fetch) {
  const clean = String(query || '').trim();
  if (clean.length < 2) return [];
  const encoded = encodeURIComponent(clean);
  const batches = await Promise.all(liveSearchStores.map(async ([storeId, origin]) => {
    try {
      const response = await request(`${origin}search/suggest.json?q=${encoded}&resources[type]=product`, {
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
        headers: {Accept: 'application/json'},
      });
      if (!response.ok) return [];
      const data = JSON.parse(await boundedText(response));
      const products = data?.resources?.results?.products || [];
      return products.slice(0, 5).map((item, idx) => {
        const rawPrice = Number(item.price);
        const link = productLink(item.url, origin);
        return {
          id: `${storeId}:${item.id || item.handle || idx}`,
          title: String(item.title || '').trim(),
          store: storeId,
          storeName: stores[storeId]?.name || storeId,
          price: Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : null,
          url: link || `${origin}search?q=${encoded}`,
          chemistWarehouseUrl: chemistWarehouseSearchUrl(item.title || clean),
        };
      }).filter(item => item.title);
    } catch {
      return [];
    }
  }));
  return batches.flat().slice(0, 8);
}

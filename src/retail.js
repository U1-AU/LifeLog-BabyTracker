export const stores = {
  chemistwarehouse: {name:'Chemist Warehouse', type:'Pharmacy', site:'https://www.chemistwarehouse.com.au/', mainShop:true},
  woolworths: {name:'Woolworths', type:'Supermarket', site:'https://www.woolworths.com.au/', mainShop:true},
  coles: {name:'Coles', type:'Supermarket', site:'https://www.coles.com.au/', mainShop:true},
  babybunting: {name:'Baby Bunting', type:'Baby store', site:'https://www.babybunting.com.au/'},
  babykingdom: {name:'Baby Kingdom', type:'Baby store', site:'https://www.babykingdom.com.au/'},
  babyworth: {name:'Babyworth', type:'Baby store', site:'https://babyworth.com.au/'},
  priceline: {name:'Priceline Pharmacy', type:'Pharmacy', site:'https://www.priceline.com.au/'},
  terrywhite: {name:'TerryWhite Chemmart', type:'Pharmacy', site:'https://terrywhitechemmart.com.au/'},
  amcal: {name:'Amcal Pharmacy', type:'Pharmacy', site:'https://www.amcal.com.au/'},
  ydc: {name:'Your Discount Chemist', type:'Pharmacy', site:'https://www.yourdiscountchemist.com.au/'},
  cutprice: {name:'Cut Price Pharmacy', type:'Pharmacy', site:'https://www.cutpricepharmacy.com.au/'},
  aldi: {name:'ALDI', type:'Supermarket', site:'https://www.aldi.com.au/products/baby/k/1030000000'},
  bigw: {name:'BIG W', type:'Department store', site:'https://www.bigw.com.au/'},
  kmart: {name:'Kmart Australia', type:'Department store', site:'https://www.kmart.com.au/'},
  target: {name:'Target Australia', type:'Department store', site:'https://www.target.com.au/'},
};

export const MAIN_SHOPS = ['chemistwarehouse', 'woolworths', 'coles'];

export const chemistWarehouseSearchUrl = query =>
  'https://www.chemistwarehouse.com.au/search?searchtext=' + encodeURIComponent(String(query || '').trim());

export const woolworthsSearchUrl = query =>
  'https://www.woolworths.com.au/shop/search/products?searchTerm=' + encodeURIComponent(String(query || '').trim());

export const colesSearchUrl = query =>
  'https://www.coles.com.au/search/products?q=' + encodeURIComponent(String(query || '').trim());

export function mainShopSearchUrl(storeId, query) {
  if (storeId === 'woolworths') return woolworthsSearchUrl(query);
  if (storeId === 'coles') return colesSearchUrl(query);
  return chemistWarehouseSearchUrl(query);
}

export const retailDirectory = [
  {id:'ergopouch-cocoon', brand:'ergoPouch', name:'ergoPouch Cocoon Swaddle Bag 1.0 TOG', detail:'Organic cotton TOG-rated sleepwear', category:'Nursery', image:'ergopouch-cocoon.webp', price:43.99, store:'babykingdom', url:'https://www.babykingdom.com.au/products/ergopouch-cocoon-swaddle-bag-1-0-tog', keywords:'ergopouch swaddle sleeping bag tog nursery'},
  {id:'tommee-twist-click', brand:'Tommee Tippee', name:'Tommee Tippee Twist & Click Nappy Bin Refills 6 Pack', detail:'6 refill cassettes · antibacterial film', category:'Nursery', image:'tommee-twist-click.jpg', price:59.99, store:'babykingdom', url:'https://www.babykingdom.com.au/products/tommee-tippee-twist-click-refill-6pk', keywords:'tommee tippee twist click nappy bin nursery'},
  {id:'tooshies-wipes-70', brand:'Tooshies', name:'Tooshies ECO Pure Water Baby Wipes 70 Pack', detail:'70 wipes · organic aloe & biodegradable plant fibres', category:'Nappies & Wipes', image:'tooshies-wipes-70.jpg', price:5.99, store:'babykingdom', url:'https://www.babykingdom.com.au/products/tooshies-eco-pure-water-baby-wipes-70pk', keywords:'tooshies eco pure water wipes'},
];

export const retailProducts = [
  {
    id:'avent-125-twin', gtin:'8720689011631', brand:'Philips Avent', name:'Philips Avent Natural Response Baby Bottles',
    detail:'125 mL · 2 pack · SCY900/02', category:'Bottles', capacity:125, unitPrice:{quantity:2,base:1,label:'bottle'}, image:'avent-125.jpg', keywords:'avent natural response baby bottle 125ml',
    listings:[
      {store:'babykingdom', format:'shopify', path:'products/avent-natural-response-baby-bottle-125ml-2pk', snapshotPrice:27.99},
      {store:'babyworth', format:'shopify', path:'products/philips-avent-natural-response-baby-bottles-125ml-2-pack-clear-scy900-02', snapshotPrice:28.40},
      {store:'bigw', format:'schema', path:'product/philips-avent-natural-response-baby-bottles-125ml-2-pack-scy900-02/p/6020908'},
    ],
  },
  {
    id:'avent-260-twin', gtin:'8720689011679', brand:'Philips Avent', name:'Avent Natural Response 260 mL Bottles',
    detail:'260 mL · 2 pack · SCY903/02', category:'Bottles', capacity:260, unitPrice:{quantity:2,base:1,label:'bottle'}, image:'avent-260.jpg', keywords:'philips avent natural response baby bottle 260ml',
    listings:[
      {store:'babyworth', format:'shopify', path:'products/philips-avent-natural-response-baby-bottles-260ml-2-pack-clear-scy903-02', snapshotPrice:30.95},
      {store:'babykingdom', format:'shopify', path:'products/avent-natural-response-baby-bottle-260ml-2pk1', snapshotPrice:32.79},
    ],
  },
  {
    id:'pigeon-softouch-160', gtin:'4902508812924', brand:'Pigeon', name:'Pigeon SofTouch PP Baby Bottles Twin Pack',
    detail:'160 mL · 2 pack · 0+ months', category:'Bottles', capacity:160, unitPrice:{quantity:2,base:1,label:'bottle'}, image:'pigeon-softouch-160.jpg', keywords:'pigeon softouch peristaltic bottle 160ml',
    listings:[
      {store:'cutprice', format:'shopify', path:'products/pigeon-peristaltic-plus-nursing-bottle-160ml-twin-pack', snapshotPrice:32.99},
    ],
  },
  {
    id:'tommee-anticolic-260', gtin:'5010415228482', brand:'Tommee Tippee', name:'Tommee Tippee Advanced Anti-Colic Baby Bottles',
    detail:'260 mL · 2 pack · slow flow', category:'Bottles', capacity:260, unitPrice:{quantity:2,base:1,label:'bottle'}, image:'tommee-anticolic-260.jpg', keywords:'tommee tippee anti colic bottle 260ml',
    listings:[
      {store:'cutprice', format:'shopify', path:'products/tommee-tippee-advanced-anti-colic-2-x-260ml-bottles', snapshotPrice:32.99},
    ],
  },
  {
    id:'nan-comfort-1', gtin:'7613287081650', brand:'Nestlé NAN', name:'Nestlé NAN Comfort 1 Infant Formula',
    detail:'800 g · Stage 1', category:'Formula', unitPrice:{quantity:800,base:100,label:'100 g'}, image:'nan-comfort.jpg', keywords:'nestle nan comfort stage 1 infant formula',
    refPrices:{chemistwarehouse:21.49, woolworths:21.00, coles:21.00},
    listings:[
      {store:'ydc', format:'schema', path:'nan-comfort-stage-1-800g', snapshotPrice:19.95},
      {store:'cutprice', format:'shopify', path:'products/nestle-nan-comfort-1-with-l-reuteri-800g', snapshotPrice:40.99},
      {store:'coles', format:'schema', path:'product/nestle-nan-comfort-newborn-formula-stage-1-suitable-from-birth-800g-4162398'},
      {store:'woolworths', format:'schema', path:'shop/productdetails/155539'},
    ],
  },
  {
    id:'aptamil-gold-1', gtin:'9418783002820', brand:'Aptamil', name:'Aptamil Gold+ 1 Infant Formula',
    detail:'900 g · Stage 1 · birth to 6 months', category:'Formula', unitPrice:{quantity:900,base:100,label:'100 g'}, image:'aptamil-gold-1.jpg', keywords:'aptamil gold nutricia stage 1 newborn',
    refPrices:{chemistwarehouse:29.99, woolworths:30.00, coles:30.00},
    listings:[
      {store:'ydc', format:'schema', path:'aptamil-gold-stage-1-900g', snapshotPrice:27.95},
      {store:'cutprice', format:'shopify', path:'products/aptamil-gold-1-baby-infant-formula-from-birth-to-6-months-900g', snapshotPrice:48.99},
    ],
  },
  {
    id:'karicare-plus-1', gtin:'9418783003094', brand:'Karicare', name:'Karicare Plus 1 Infant Formula',
    detail:'900 g · Stage 1 · 0–6 months', category:'Formula', unitPrice:{quantity:900,base:100,label:'100 g'}, image:'karicare-plus-1.jpg', keywords:'karicare stage 1 newborn',
    refPrices:{chemistwarehouse:20.49, woolworths:20.00, coles:20.00},
    listings:[
      {store:'cutprice', format:'shopify', path:'products/karicare-plus-1-infant-formula-0-6-months-900g', snapshotPrice:35.99},
    ],
  },
  {
    id:'alula-gold-1', gtin:'9347832001210', brand:'Alula', name:'Alula Gold Stage 1 Newborn Infant Formula',
    detail:'900 g · Stage 1 · from birth', category:'Formula', unitPrice:{quantity:900,base:100,label:'100 g'}, image:'alula-gold-1.jpg', keywords:'alula s-26 s26 gold newborn',
    refPrices:{chemistwarehouse:28.80, coles:29.00},
    listings:[
      {store:'cutprice', format:'shopify', path:'products/alula-gold-stage-1-newborn-premium-infant-formula-0-6-months-900g', snapshotPrice:45.99},
    ],
  },
  {
    id:'bellamys-step-1', gtin:'9332045003267', brand:"Bellamy's Organic", name:"Bellamy's Organic Step 1 Infant Formula",
    detail:'800 g · Certified organic · from birth', category:'Formula', unitPrice:{quantity:800,base:100,label:'100 g'}, image:'bellamys-step-1.jpg', keywords:'bellamys bellamy organic step 1',
    refPrices:{woolworths:33.00, coles:33.00},
    listings:[
      {store:'cutprice', format:'shopify', path:'products/bellamys-step-1-pwdr-800g', snapshotPrice:53.99},
    ],
  },
  {
    id:'bubs-organic-800', gtin:'9338078005704', brand:'Bubs', name:'Bubs Organic Grass Fed Milk Formula',
    detail:'800 g · Australian organic grass-fed', category:'Formula', unitPrice:{quantity:800,base:100,label:'100 g'}, image:'bubs-organic-800.jpg', keywords:'bubs organic grass fed formula',
    refPrices:{woolworths:35.00, coles:35.00},
    listings:[
      {store:'cutprice', format:'shopify', path:'products/bubs-organic-grassfed-follow-on-milk-formula-800g', snapshotPrice:41.99},
    ],
  },
  {
    id:'huggies-newborn-28', gtin:'9310088011272', brand:'Huggies', name:'Huggies Ultra Dry Newborn Nappies Size 1',
    detail:'28 pack · up to 5 kg · wetness indicator', category:'Nappies & Wipes', unitPrice:{quantity:28,base:1,label:'nappy'}, image:'huggies-newborn-28.jpg', keywords:'huggies nappies newborn size 1',
    listings:[
      {store:'cutprice', format:'shopify', path:'products/huggies-newborn-nappies-size-1-up-to-5kg-28pk', snapshotPrice:21.99},
    ],
  },
  {
    id:'waterwipes-60', gtin:'5099514400074', brand:'WaterWipes', name:'WaterWipes Textured Sensitive Baby Wipes',
    detail:'60 pack · 99.9% purified water', category:'Nappies & Wipes', unitPrice:{quantity:60,base:1,label:'wipe'}, image:'waterwipes-60.png', keywords:'waterwipes sensitive baby wipes',
    refPrices:{chemistwarehouse:7.50},
    listings:[
      {store:'cutprice', format:'shopify', path:'products/waterwipes-textured-sensitive-wipes-60-pack', snapshotPrice:9.99},
    ],
  },
  {
    id:'curash-water-80', gtin:'9310320001948', brand:'Curash', name:'Curash Baby Simply Water Wipes',
    detail:'80 pack · fragrance-free sensitive skin', category:'Nappies & Wipes', unitPrice:{quantity:80,base:1,label:'wipe'}, image:'curash-water-80.jpg', keywords:'curash baby wipes water',
    refPrices:{chemistwarehouse:5.99},
    listings:[
      {store:'cutprice', format:'shopify', path:'products/curash-baby-simply-water-80-baby-wipes', snapshotPrice:8.99},
    ],
  },
  {
    id:'sudocrem-60', gtin:'53996688', brand:'Sudocrem', name:'Sudocrem Healing Cream',
    detail:'60 g · Antiseptic soothing barrier cream', category:'Skincare & Health', unitPrice:{quantity:60,base:100,label:'100 g'}, image:'sudocrem-60.jpg', keywords:'sudocrem barrier cream nappy rash',
    listings:[
      {store:'ydc', format:'schema', path:'sudocrem-healing-cream-60g', snapshotPrice:9.50},
      {store:'cutprice', format:'shopify', path:'products/sudocrem_healing_cream_60g', snapshotPrice:9.99},
    ],
  },
  {
    id:'bepanthen-30', gtin:'9310160822956', brand:'Bepanthen', name:'Bepanthen Nappy Rash Ointment',
    detail:'30 g · Pro-vitamin B5 protective barrier', category:'Skincare & Health', unitPrice:{quantity:30,base:100,label:'100 g'}, image:'bepanthen-30.jpg', keywords:'bepanthen nappy rash ointment',
    refPrices:{chemistwarehouse:8.49},
    listings:[
      {store:'ydc', format:'schema', path:'bepanthen-ointment-30g', snapshotPrice:7.95},
      {store:'cutprice', format:'shopify', path:'products/bepanthen-ointment-nappy-rash-30g', snapshotPrice:8.99},
    ],
  },
  {
    id:'qv-baby-500', gtin:'9314839017117', brand:'Ego QV Baby', name:'Ego QV Baby Moisturising Cream',
    detail:'500 g · Soap-free sensitive skin hydration', category:'Skincare & Health', unitPrice:{quantity:500,base:100,label:'100 g'}, image:'qv-baby-500.jpg', keywords:'ego qv baby moisturising cream eczema',
    refPrices:{chemistwarehouse:24.49},
    listings:[
      {store:'ydc', format:'schema', path:'ego-qv-baby-moisturising-cream-500g', snapshotPrice:21.95},
      {store:'cutprice', format:'shopify', path:'products/ego-qv-baby-moisturising-cream-500g', snapshotPrice:29.99},
    ],
  },
  {
    id:'infants-friend-100', gtin:'9369998098682', brand:"Infants' Friend", name:"Infants' Friend Oral Liquid Colic & Wind",
    detail:'100 mL · Check with pharmacist before use', category:'Skincare & Health', unitPrice:{quantity:100,base:100,label:'100 mL'}, image:'infants-friend-100.webp', keywords:'infants friend colic wind oral liquid',
    refPrices:{chemistwarehouse:17.99},
    listings:[
      {store:'ydc', format:'schema', path:'infants-friend-oral-liquid-100ml', snapshotPrice:17.75},
      {store:'cutprice', format:'shopify', path:'products/infants-friend-oral-liquid-colic-wind-relief-100ml', snapshotPrice:17.99},
    ],
  },
  {
    id:'farex-porridge-6pk', gtin:'9300657168100', brand:'Farex', name:'Farex Breakfast On The Go Baby Porridge',
    detail:'6 × 120 g pouches · 6+ months', category:'Baby Food & Solids', unitPrice:{quantity:6,base:1,label:'pouch'}, image:'farex-porridge-6pk.jpg', keywords:'farex porridge cereal solids pouch',
    listings:[
      {store:'cutprice', format:'shopify', path:'products/farex-brky-otg-baby-por-120g-z6', snapshotPrice:16.99},
    ],
  },
  {
    id:'raffertys-smoothies-6pk', gtin:'9340156016892', brand:"Rafferty's Garden", name:"Rafferty's Garden Little Smoothies",
    detail:'6 × 120 g pouches · 4+ months · no added sugar', category:'Baby Food & Solids', unitPrice:{quantity:6,base:1,label:'pouch'}, image:'raffertys-smoothies-6pk.png', keywords:'raffertys garden puree smoothie pouch solids',
    listings:[
      {store:'cutprice', format:'shopify', path:'products/rg-lt-smoothies-coc-bry-pch-1-3y-120g-z6', snapshotPrice:23.99},
    ],
  },
  {
    id:'eldita-kent-natural', gtin:'9359798000909', brand:'Eldita', name:'Eldita Kent Cot V2',
    detail:'Natural finish · 1 cot', category:'Nursery', unitPrice:{quantity:1,base:1,label:'cot'}, image:'eldita-kent.jpg', keywords:'eldita kent cot v2 nursery',
    listings:[{store:'babykingdom', format:'shopify', path:'products/eldita-kent-cot-v2-natural', snapshotPrice:399.99}],
  },
];
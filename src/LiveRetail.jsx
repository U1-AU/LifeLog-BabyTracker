import React,{useEffect,useRef,useState} from 'react';
import {ArrowUpRight, Check, Columns2, Plus, RefreshCw, Search, ShoppingBag, Sparkles, Store, Tag, X} from 'lucide-react';
import {MAIN_SHOPS,stores,retailProducts,chemistWarehouseSearchUrl,woolworthsSearchUrl,colesSearchUrl,mainShopSearchUrl} from './retail.js';
import {EXTRA_DIRECTORY_ITEMS,lowestKnownPrice,searchAustralianCatalogue} from './australianCatalogue.js';
import {stamp} from './domain.js';

const allCategories = ['All','Formula','Bottles','Nappies & Wipes','Skincare & Health','Baby Food & Solids','Nursery'];

const currency = new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'});
const offerAge=60*60000;
const checkedLabel=at=>stamp(at,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
const brandImage = {aldi:'aldi.ico',babykingdom:'babykingdom.jpg',babyworth:'babyworth.png',chemistwarehouse:'chemistwarehouse.svg',coles:'coles.svg',
  cutprice:'cutprice.jpg',woolworths:'woolworths.ico',ydc:'ydc.jpg'};

function StoreMark({id}) {
  return <span className="storemark" aria-hidden="true">
    {brandImage[id] ? <img src={'/stores/'+brandImage[id]} alt="" width="27" height="27"/> : <Store size={18}/>}
  </span>;
}

function ProductComparison({products,items,fresh,onCheck,onRemove,panelRef}){
  if(!products.length)return null;
  return <section ref={panelRef} id="catalogue-comparison" className="card stack catalogue-comparison" aria-label="Product comparison" tabIndex={-1}>
    <div className="spread">
      <h3>Product comparison</h3>
      {products.length>1&&<button className="btn" type="button" disabled={products.some(product=>items[product.id]?.busy)}
        onClick={()=>products.forEach(onCheck)}><RefreshCw size={15}/>Check selected prices</button>}
    </div>
    <div className="comparison-rack">
      {products.map(product=>{
        const data=items[product.id];
        const offers=(data?.rows||[]).filter(row=>fresh(row)&&row.offer?.available===true);
        return <article key={product.id} className="comparison-product">
          <header>
            <img src={'/products/'+product.image} alt="" width="62" height="62"/>
            <div><h4>{product.name}</h4><p className="contextline">{product.detail}</p></div>
            <button className="iconbtn" type="button" aria-label={'Remove '+product.name+' from comparison'} onClick={()=>onRemove(product.id)}><X size={18}/></button>
          </header>
          {offers.length>0?<ul aria-label="Current in-stock offers">
            {offers.map((row,index)=><li key={row.store}>
              <a href={row.url} target="_blank" rel="noreferrer">
                <StoreMark id={row.store}/><span>{stores[row.store].name}{index===0&&<small>Lowest checked price</small>}</span>
                <span className="comparison-price">
                  <b>{currency.format(row.offer.price)}</b>
                  <small>{currency.format(row.offer.price*product.unitPrice.base/product.unitPrice.quantity)} per {product.unitPrice.label}</small>
                </span><ArrowUpRight size={14}/>
              </a>
            </li>)}
          </ul>:<p className="contextline">{data?.busy?'Checking retailers…':data?.error|| (data?.rows?'No current in-stock price verified.':'Check retailers for current in-stock prices.')}</p>}
          <button className="btn" type="button" disabled={data?.busy} onClick={()=>onCheck(product)}>
            <RefreshCw size={15}/>{data?.rows?'Refresh comparison prices':'Check comparison prices'}
          </button>
        </article>;
      })}
    </div>
  </section>;
}

export default function LiveRetail({csrf}) {
  const [items,setItems] = useState({});
  const [picks,setPicks]=useState([]);
  const comparisonPanel=useRef(null);
  const compared=picks.map(id=>retailProducts.find(product=>product.id===id));
  const [query,setQuery] = useState('');
  const [basket,setBasket]=useState({});
  const list=retailProducts.filter(product=>basket[product.id]);
  function quantity(id,n){
    setBasket(previous=>({...previous,[id]:Math.max(0,Math.min(99,n))}));
  }
  const [saleOnly,setSaleOnly] = useState(false);
  const [category,setCategory] = useState('All');
  const [storeType,setStoreType] = useState('All');
  const [suburb,setSuburb] = useState('');
  const [showAllDirectory,setShowAllDirectory] = useState(false);
  const [liveSearch,setLiveSearch] = useState({query:'',busy:false,results:[],error:''});
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),15000);return()=>clearInterval(timer);},[]);
  const pending = useRef(new Set());
  async function check(product) {
    if(pending.current.has(product.id)) return;
    pending.current.add(product.id);
    setItems(old=>({...old,[product.id]:{...old[product.id],error:'',busy:true}}));
    try {
      const response = await fetch('/api/prices',{
        method:'POST', headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},
        body:JSON.stringify({product:product.id}),
      });
      const result = await response.json();
      if(!response.ok) throw Error(result.error || 'Prices are temporarily unavailable.');
      setNow(Date.now());
      const rows = [...result.rows].sort((a,b)=>
        (a.offer?.available===false ? Infinity : a.offer?.price??Infinity) -
        (b.offer?.available===false ? Infinity : b.offer?.price??Infinity));
      setItems(old=>({...old,[product.id]:{rows}}));
    } catch (error) {
      setItems(old=>({...old,[product.id]:{...old[product.id],busy:false,error:error.message}}));
    } finally {
      pending.current.delete(product.id);
    }
  }
  const anyBusy = Object.values(items).some(item=>item.busy);
  const categories = allCategories;
  const fresh=row=>Date.parse(row.checkedAt)<=now&&now-Date.parse(row.checkedAt)<offerAge;
  const onSale = row => fresh(row)&&row.offer?.available === true && row.offer.referencePrice > row.offer.price;
  const needle = query.trim().toLowerCase();
  function togglePick(id){
    setPicks(current=>current.includes(id)?current.filter(pick=>pick!==id):
      current.length<3?[...current,id]:current);
  }
  const minSnapshotPrice = product => {
    const prices = product.listings.map(l => l.snapshotPrice).filter(n => typeof n === 'number');
    return prices.length ? Math.min(...prices) : null;
  };
  const liveIdsMatched = new Set(searchAustralianCatalogue(query, {category, limit: 500}).map(x => x.id));
  const matching = retailProducts.filter(p =>
    (category==='All'||p.category===category) && (!needle || liveIdsMatched.has(p.id)));
  const dirIdsMatched = needle ? new Set(searchAustralianCatalogue(query, {category, limit: 500}).map(x => x.id)) : null;
  const directoryMatches = EXTRA_DIRECTORY_ITEMS.filter(item =>
    (category==='All'||item.category===category) && (!dirIdsMatched || dirIdsMatched.has(item.id)));
  const visibleDirectory = (needle || category !== 'All' || showAllDirectory) ? directoryMatches : directoryMatches.slice(0, 18);
  const autoDetected = needle.length >= 2 ? searchAustralianCatalogue(query, {category: 'All', limit: 10}).map(item => ({
    ...item,
    price: item.minPrice,
    url: item.listings?.[0] ? new URL(item.listings[0].path, stores[item.listings[0].store].site).href : item.url,
  })) : [];
  async function searchLiveStores(term) {
    const clean = term.trim();
    if (clean.length < 2) return;
    setLiveSearch({query: clean, busy: true, results: [], error: ''});
    try {
      const response = await fetch('/api/retail-search', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'X-CSRF-Token': csrf},
        body: JSON.stringify({query: clean}),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || 'Store search unavailable right now.');
      setLiveSearch({query: clean, busy: false, results: data.results || [], error: ''});
    } catch (error) {
      setLiveSearch({query: clean, busy: false, results: [], error: error.message});
    }
  }
  const hasChecked = matching.some(product=>items[product.id]?.rows);
  const failed = matching.some(product=>items[product.id]?.error);
  function chooseCategory(value) {
    setCategory(value);
    if(saleOnly)retailProducts.filter(product=>(value==='All'||product.category===value)&&!items[product.id]?.rows?.some(fresh)).forEach(check);
  }
  const mainShopClass = id => id === 'chemistwarehouse' ? 'cw-store' : id === 'woolworths' ? 'woolies-store' : id === 'coles' ? 'coles-store' : '';
  const pillClass = id => id === 'chemistwarehouse' ? 'shop-cw' : id === 'woolworths' ? 'shop-woolworths' : 'shop-coles';
  const visible = matching.filter(p => !saleOnly || items[p.id]?.rows?.some(onSale));
  return <section className="studio-stack live-retail catalogue-studio">
    <div className="catalogue-opening studio-reveal">
      <div className="catalogue-opening-copy">
        <span className="studio-kicker"><ShoppingBag size={16}/> Australian retailers</span>
        <h2>Compare baby essentials</h2>
        <p>Find formula, bottles and nursery essentials. Compare AUD reference prices and check selected products for live offers.</p>
        <button className="primary" disabled={anyBusy||!matching.length} onClick={()=>matching.forEach(check)}>
          <RefreshCw className={anyBusy?'rotating':''} size={16}/>{anyBusy?'Checking stores…':'Check live prices'}
        </button>
      </div>
      <div className="catalogue-display" aria-hidden="true">
        {['avent-260.jpg','eldita-kent.jpg','ergopouch-cocoon.webp'].map(image=>
          <img key={image} src={import.meta.env.BASE_URL+'products/'+image} alt="" width="220" height="230" decoding="async"/>)}
      </div>
    </div>
    <nav className="catalogue-retailer-rail" aria-label="Shop main retailers">
      {MAIN_SHOPS.map(id=><a className="catalogue-retailer-link" key={id}
        href={mainShopSearchUrl(id,query.trim()||'baby formula nappies')} target="_blank" rel="noreferrer">
        <StoreMark id={id}/><span><strong>{stores[id].name}</strong><small>{stores[id].type}</small></span><ArrowUpRight size={15}/>
      </a>)}
    </nav>
    <div className="stack" style={{gap:8}} role="region" aria-label="Weekly sales by shop">
      <div className="spread"><strong>Weekly sales &amp; catalogues by store</strong><small className="contextline">Check current weekly specials per shop</small></div>
      <div className="wrap">
        {[
          ['Chemist Warehouse Catalogue','https://www.chemistwarehouse.com.au/catalogues'],
          ['Coles Weekly Specials','https://www.coles.com.au/on-special'],
          ['Woolworths Weekly Specials','https://www.woolworths.com.au/shop/browse/specials'],
          ['Baby Bunting Clearance & Sale','https://www.babybunting.com.au/sale'],
          ['BIG W Weekly Catalogue','https://www.bigw.com.au/catalogues'],
        ].map(([label,href])=><a key={label} className="btn" href={href} target="_blank" rel="noreferrer">{label} <ArrowUpRight size={13}/></a>)}
      </div>
    </div>
    <div className="catalogue-toolbar"><div className="market-controls">
      <label className="market-search"><Search size={16}/><input aria-label="Search live products" type="search" placeholder="Search by product, brand or barcode" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <div className="seg">
        <button className={!saleOnly?'sel':''} aria-pressed={!saleOnly} onClick={()=>setSaleOnly(false)}>All offers</button>
        <button className={saleOnly?'sel':''} aria-pressed={saleOnly} onClick={()=>{setSaleOnly(true);matching.filter(p=>!items[p.id]?.rows?.some(fresh)).forEach(check);}}>On sale</button>
      </div>
    </div>
      {needle.length >= 2 && <div className="autodetect-panel stack" role="region" aria-label="Auto-detected brands and products">
        <div className="spread">
          <strong><Sparkles size={14}/> {autoDetected.length ? `Auto-detected ${autoDetected.length} match${autoDetected.length===1?'':'es'} for “${query.trim()}”` : `Search “${query.trim()}” across Australian stores`}</strong>
          <div className="wrap">
            <button type="button" className="btn" disabled={liveSearch.busy} onClick={()=>searchLiveStores(query)}><RefreshCw className={liveSearch.busy?'rotating':''} size={14}/>{liveSearch.busy?'Searching stores…':'Search live Australian stores'}</button>
            <a className="btn cw-primary" href={chemistWarehouseSearchUrl(query.trim())} target="_blank" rel="noreferrer">Chemist Warehouse <ArrowUpRight size={14}/></a>
            <a className="btn woolies-btn" href={woolworthsSearchUrl(query.trim())} target="_blank" rel="noreferrer">Woolworths <ArrowUpRight size={14}/></a>
            <a className="btn coles-btn" href={colesSearchUrl(query.trim())} target="_blank" rel="noreferrer">Coles <ArrowUpRight size={14}/></a>
            <a className="btn" href={'https://www.google.com/search?'+new URLSearchParams({q:`${query.trim()} baby product Australia`})} target="_blank" rel="noreferrer"><Search size={14}/>Google Search <ArrowUpRight size={14}/></a>
          </div>
        </div>
        {autoDetected.length > 0 && <div className="autodetect-chips">
          {autoDetected.map(item=><a key={item.id} className="autodetect-chip" href={item.url || chemistWarehouseSearchUrl(item.name)} target="_blank" rel="noreferrer">
            <img src={'/products/'+item.image} alt="" width="34" height="34"/>
            <span><strong>{item.brand ? `${item.brand} · ${item.name}` : item.name}</strong><small>{item.category}{item.price!=null?' · from '+currency.format(item.price):''} · {item.detail}</small></span>
            <span className="pill cw-badge">View deal <ArrowUpRight size={12}/></span>
          </a>)}
        </div>}
        {liveSearch.error && <p role="alert">{liveSearch.error}</p>}
        {liveSearch.query && !liveSearch.busy && !liveSearch.error && <div className="stack" style={{gap:6}}>
          <small className="contextline">Live Australian store matches for “{liveSearch.query}”: {liveSearch.results.length} found</small>
          {liveSearch.results.length > 0 && <div className="autodetect-chips">
            {liveSearch.results.map(r=><a key={r.id} className="autodetect-chip" href={r.url} target="_blank" rel="noreferrer">
              <StoreMark id={r.store}/>
              <span><strong>{r.title}</strong><small>{r.storeName}{r.price!=null?' · '+currency.format(r.price):''}</small></span>
              <span className="pill cw-badge">View <ArrowUpRight size={12}/></span>
            </a>)}
          </div>}
        </div>}
      </div>}
      <div className="catalogue-categories" role="group" aria-label="Product categories">
        {categories.map(value=><button className="btn" aria-pressed={value===category} onClick={()=>chooseCategory(value)} key={value}>{value==='All'?'All products':value}</button>)}
      </div>
      <div className="catalogue-compare-status">
        <span role="status">{picks.length===3?'Comparison full. Remove a product to add another.':picks.length?picks.length+' of 3 products selected':'Select up to 3 products to compare.'}</span>
        {picks.length>0&&<button className="btn" type="button" onClick={()=>comparisonPanel.current?.focus()}>
          <Columns2 size={16}/>Review comparison
        </button>}
      </div>
    </div>
    {!!list.length&&<section className="card stack" aria-label="Shopping list">
      <div className="spread"><h3>Shopping list</h3>
        <button className="btn" disabled={anyBusy} onClick={()=>list.forEach(check)}>Check list prices</button>
      </div>
      {list.map(product=><div className="basket-row" key={product.id}>
        <span>{product.name} · {product.detail}</span>
        <button className="iconbtn" aria-label={'Decrease '+product.name} onClick={()=>quantity(product.id,basket[product.id]-1)}>−</button>
        <b>{basket[product.id]}</b>
        <button className="iconbtn" aria-label={'Increase '+product.name} disabled={basket[product.id]>=99} onClick={()=>quantity(product.id,basket[product.id]+1)}>+</button>
      </div>)}
      <p className="contextline">Current in-stock prices only. Totals exclude delivery. This list clears when you leave the catalogue.</p>
      {Object.entries(stores).flatMap(([id,store])=>{
        const prices=list.map(product=>{
          const row=items[product.id]?.rows?.find(r=>r.store===id&&fresh(r)&&r.offer?.available===true&&Number.isFinite(r.offer.price));
          return row?Math.round(row.offer.price*100)*basket[product.id]:null;
        }).filter(value=>value!==null);
        if(!prices.length)return [];
        return [{id,store,count:prices.length,total:prices.reduce((sum,n)=>sum+n,0)}];
      }).sort((a,b)=>b.count-a.count||a.total-b.total).map(({id,store,count,total})=>
        <div className="spread" key={id}><strong>{store.name}</strong>
          <span>{count===list.length?currency.format(total/100):count+' of '+list.length+' prices verified'}</span>
        </div>)}
    </section>}
    <ProductComparison products={compared} items={items} fresh={fresh} onCheck={check} onRemove={togglePick} panelRef={comparisonPanel}/>
    <div className="spread catalogue-results"><h3>{saleOnly?'Verified sales':'Live SKU price checks'}</h3><span role="status">{anyBusy?'Checking retailers…':visible.length+' '+(visible.length===1?'product':'products')}</span></div>
    {!visible.length&&<p className="card contextline">{anyBusy?'Checking retailer prices…':failed?'Some retailer checks failed. Try checking prices again.':saleOnly&&hasChecked?'No in-stock retailer markdowns could be verified for these products.':directoryMatches.length?'Browse matched Chemist Warehouse, Woolworths & Coles items below for this category.':'No matching live products.'}</p>}
    <div className="live-products">
      {visible.map((product,index)=>{
        const data = items[product.id];
        const best = data?.rows?.find(row=>fresh(row)&&row.offer?.available === true);
        const saleCount = data?.rows?.filter(onSale).length || 0;
        const rows = data?.rows || product.listings.map(item=>({store:item.store,url:new URL(item.path,stores[item.store].site).href,snapshotPrice:item.snapshotPrice}));
        const listedStores = new Set(rows.map(r=>r.store));
        return <article key={product.id} className="retail-product studio-reveal" style={{animationDelay:Math.min(index*45,180)+'ms'}}>
          <div className="product-photo">
            <img src={'/products/'+product.image} alt={product.name+' · '+product.detail} width="640" height="300"/>
            <span className="pill photo-category">{product.category}</span>
            {saleCount>0&&<span className="sale-badge"><Tag size={13}/>On sale at {saleCount} {saleCount===1?'store':'stores'}</span>}
          </div>
          <div className="product-title"><h4>{product.name}</h4><p>{product.detail}</p></div>
          <div className="catalogue-product-actions">
            <button className="btn" aria-pressed={!!basket[product.id]} onClick={()=>quantity(product.id,basket[product.id]?0:1)}>
              <ShoppingBag size={15}/>{basket[product.id]?'Remove from list':'Add to list'}
            </button>
            <button className="btn" aria-label={'Check live prices for '+product.name} disabled={data?.busy} onClick={()=>check(product)}><RefreshCw className={data?.busy?'rotating':''} size={15}/>{data?.busy?'Checking stores…':data?.rows?'Refresh prices':'Check live prices'}</button>
            <button className="btn" type="button" aria-pressed={picks.includes(product.id)} aria-label={'Compare '+product.name}
              disabled={picks.length===3&&!picks.includes(product.id)} onClick={()=>togglePick(product.id)}>
              {picks.includes(product.id)?<Check size={15}/>:<Plus size={15}/>}Compare
            </button>
          </div>
          {data?.error && <p role="alert">{data.error}</p>}
          <div className={'catalogue-offers '+(data?.rows?'offers-ready':'')} aria-live="polite" aria-busy={data?.busy||false}>
            {(saleOnly?rows.filter(onSale):rows).map(row=>{
              const refPrice = (!row.offer && !row.checkedAt && row.snapshotPrice == null) ? product.refPrices?.[row.store] ?? null : null;
              const shownPrice = row.offer ? row.offer.price : (row.snapshotPrice ?? refPrice);
              return <a className={'offer '+mainShopClass(row.store)} href={row.url} target="_blank" rel="noreferrer" key={row.store}>
                <StoreMark id={row.store}/><span><strong>{stores[row.store].name}</strong><small>{stores[row.store].mainShop ? 'Main Shop · '+stores[row.store].type : stores[row.store].type}</small>
                  {row.checkedAt&&<small>Checked {checkedLabel(row.checkedAt)}</small>}
                </span>
                <span className="offeramount">{shownPrice != null ? currency.format(shownPrice) : row.checkedAt?'Price unavailable':'View store'}
                  {shownPrice != null && <small>{currency.format(shownPrice*product.unitPrice.base/product.unitPrice.quantity)} per {product.unitPrice.label}</small>}
                  {onSale(row)&&<small className="offer-sale">Sale · retailer reference {currency.format(row.offer.referencePrice)}</small>}
                  {row.offer ? <small className={fresh(row)?undefined:'stale-offer'}>{!fresh(row)?'Price may be out of date':row.store === best?.store?'Lowest verified in stock':row.offer.available===false?'Out of stock':row.offer.available===true?'In stock':'Stock unconfirmed'}</small> : row.snapshotPrice != null ? <small>Verified AUD price · check live for stock</small> : refPrice != null && <small>Ref. AUD price · check store</small>}
                </span><ArrowUpRight size={14}/>
              </a>;
            })}
            {!saleOnly && MAIN_SHOPS.filter(shopId=>!listedStores.has(shopId)).map(shopId=>{
              const refPrice = product.refPrices?.[shopId] ?? null;
              return <a key={shopId} className={'offer '+mainShopClass(shopId)} href={mainShopSearchUrl(shopId, product.name)} target="_blank" rel="noreferrer">
                <StoreMark id={shopId}/><span><strong>{stores[shopId].name}</strong><small>Main Shop · {stores[shopId].type}</small></span>
                <span className="offeramount">{refPrice != null ? currency.format(refPrice) : 'Shop online'}
                  {refPrice != null && <small>{currency.format(refPrice*product.unitPrice.base/product.unitPrice.quantity)} per {product.unitPrice.label}</small>}
                  {refPrice != null && <small>Ref. AUD price · check store</small>}
                </span><ArrowUpRight size={14}/>
              </a>;
            })}
          </div>
        </article>;
      })}
    </div>
    <p className="contextline">Unit prices use the exact listed pack size. Offers older than one hour are excluded from sale and lowest-price highlights. Reference AUD prices should be confirmed directly with Chemist Warehouse, Woolworths or Coles at checkout.</p>
    {directoryMatches.length > 0 && <div className="directory-section stack">
      <div className="spread">
        <div>
          <h3>Chemist Warehouse, Woolworths &amp; Coles — all searchable items</h3>
          <p className="contextline">Every Australian listed formula and baby essential with AUD reference prices and direct Main Shop links.</p>
        </div>
        <span className="pill">{directoryMatches.length} searchable item{directoryMatches.length===1?'':'s'}</span>
      </div>
      <div className="directory-grid">
        {visibleDirectory.map(item=>{
          const minP = lowestKnownPrice(item);
          return <article key={item.id} className="directory-card">
            <div className="directory-head">
              <img src={'/products/'+item.image} alt={item.name} width="56" height="56"/>
              <div>
                <span className="pill">{item.category}{minP!=null?' · from '+currency.format(minP):''}</span>
                <h4>{item.name}</h4>
                <small>{item.brand} · {item.detail}</small>
              </div>
            </div>
            <div className="main-shop-prices">
              {MAIN_SHOPS.map(shopId=>{
                const shopPrice = item.refPrices?.[shopId] ?? null;
                return <a key={shopId} className={'shop-price-pill '+pillClass(shopId)} href={mainShopSearchUrl(shopId, item.name)} target="_blank" rel="noreferrer">
                  {stores[shopId].name}{shopPrice!=null?' · '+currency.format(shopPrice):''} <ArrowUpRight size={12}/>
                </a>;
              })}
            </div>
            <div className="wrap">
              {item.url&&item.store&&<a className="btn" href={item.url} target="_blank" rel="noreferrer">View at {stores[item.store].name} <ArrowUpRight size={14}/></a>}
              <a className="btn" aria-label={'Compare '+item.name+' on Google'} href={'https://www.google.com/search?'+new URLSearchParams({q:`${item.name} Australia`})} target="_blank" rel="noreferrer"><Search size={13}/>Compare <ArrowUpRight size={13}/></a>
            </div>
          </article>;
        })}
      </div>
      {!needle && category === 'All' && directoryMatches.length > 18 && <button type="button" className="btn" onClick={()=>setShowAllDirectory(v=>!v)}>
        {showAllDirectory ? 'Show fewer items' : `Show all ${directoryMatches.length} searchable items`}
      </button>}
    </div>}
    <div className="catalogue-stores card stack">
      <div className="spread">
        <div>
          <h3>Browse Australian &amp; local stores</h3>
          <p className="contextline">Main shops (Chemist Warehouse, Woolworths &amp; Coles) featured first, alongside Baby Bunting, BIG W, Kmart, Target and local pharmacies.</p>
        </div>
        <div className="wrap" role="group" aria-label="Filter stores by type">
          {['All','Main shops','Baby store','Pharmacy','Supermarket','Department store'].map(kind=>
            <button key={kind} type="button" className="btn" aria-pressed={storeType===kind} onClick={()=>setStoreType(kind)}>
              {kind==='All'?'All stores':kind}
            </button>)}
        </div>
      </div>
      <label>Find branches near your suburb or postcode (optional public map query · no location tracking)
        <input type="search" maxLength={60} value={suburb} onChange={e=>setSuburb(e.target.value)} placeholder="e.g. Melbourne VIC 3000 or Parramatta NSW"/>
      </label>
      <div className="store-grid">{Object.entries(stores).filter(([,s])=>storeType==='All'||(storeType==='Main shops'?Boolean(s.mainShop):s.type===storeType)).map(([id,store])=>{
        const cleanSuburb=suburb.trim();
        const href=cleanSuburb
          ? 'https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:`${store.name} near ${cleanSuburb} Australia`})
          : store.site;
        return <a className={'offer '+mainShopClass(id)} href={href} target="_blank" rel="noreferrer" key={id}>
          <StoreMark id={id}/><span><strong>{store.name}</strong><small>{cleanSuburb?`Find near ${cleanSuburb}`:store.mainShop?`Main Shop · ${store.type}`:store.type}</small></span><ArrowUpRight size={14}/>
        </a>;
      })}</div>
    </div>
  </section>;
}

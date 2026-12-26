const CACHE = 'lifelog-shell-v5';
const RECEIPTS = 'lifelog-push-receipts';

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('lifelog-shell-') && key !== CACHE)
      .map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  // Hash routes all share one of two HTML shells. Visiting an asset directly
  // must never replace the cached HTML used to restart the app offline.
  const navigation = request.mode === 'navigate';
  const isPage = navigation && ['/', '/index.html', '/mobile', '/mobile/', '/mobile/index.html'].includes(url.pathname);
  const isAsset = !navigation && /^\/(mobile\/)?assets\//.test(url.pathname);
  if (!isPage && !isAsset) return;
  const shell = url.pathname.startsWith('/mobile') ? '/mobile/' : '/';

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (isAsset) {
      const cached = await cache.match(request);
      if (cached) return cached;
    }
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(isPage ? shell : request, response.clone()).catch(() => {});
      return response;
    } catch {
      const cached = await cache.match(isPage ? shell : request);
      return cached || Response.error();
    }
  })());
});

self.addEventListener('push', event => {
  const payload=event.data?.text()||'';
  let message;
  try{message=JSON.parse(payload);}catch{}
  const notice=message?.web_push===8030?message.notification:null;
  const id=notice?.data?.receipt||(payload.startsWith('test:')?payload.slice(5):null);
  const receipt=typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)?id:null;
  const test=Boolean(receipt)||payload==='test';
  event.waitUntil((async()=>{
    await self.registration.showNotification(test?'LifeLog test notification':'LifeLog reminder',{
      body:test?'Push delivery is working on this device.':'Open your private care planner for details.',
      icon:'/icons/icon-192.png',
      tag:test?'lifelog-test':'lifelog-care',
      data:{mobile:typeof notice?.navigate==='string'&&new URL(notice.navigate,self.location.origin).pathname==='/mobile/'},
    });
    if(receipt){
      const at=new Date().toISOString();
      await caches.open(RECEIPTS).then(cache=>cache.put('/__lifelog_push_receipt',new Response(JSON.stringify({receipt,at}))))
        .catch(()=>{});
      const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
      windows.forEach(client=>client.postMessage({type:'lifelog-push-received',receipt}));
    }
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const existing=windows.find(client=>new URL(client.url).origin===self.location.origin);
    const mobile=existing?new URL(existing.url).pathname.startsWith('/mobile/'):event.notification.data?.mobile;
    const target=(mobile?'/mobile/':'/')+'#Care%20planner';
    if(existing){
      const opened=await existing.navigate(target);
      if(opened)return opened.focus();
    }
    return self.clients.openWindow(target);
  })());
});

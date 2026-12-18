const CACHE = 'lifelog-shell-v4';
const SHELL = ['/', '/mobile/', '/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(SHELL))
    .then(() => self.skipWaiting()));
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

  const isPage = request.mode === 'navigate';
  const isAsset = /^\/(mobile\/)?assets\//.test(url.pathname);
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
  const receipt=payload.startsWith('test:')?payload.slice(5):null;
  const test=Boolean(receipt)||payload==='test';
  event.waitUntil((async()=>{
    await self.registration.showNotification(test?'LifeLog test notification':'LifeLog reminder',{
      body:test?'Push delivery is working on this device.':'Open your private care planner for details.',
      icon:'/icons/icon-192.png',
      tag:test?'lifelog-test':'lifelog-care',
    });
    if(receipt){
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
    const target=(existing&&new URL(existing.url).pathname.startsWith('/mobile/')?'/mobile/':'/')+'#Care%20planner';
    if(existing){
      const opened=await existing.navigate(target);
      if(opened)return opened.focus();
    }
    return self.clients.openWindow(target);
  })());
});

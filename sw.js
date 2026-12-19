/* Ufficio Taozi Patente B - service worker (build 80338569dc) */
const CACHE = 'patente-80338569dc';
const AUDIO_CACHE = 'patente-audio-v1';
const AUDIO_MAX = 400;

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(['./']);}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE && k!==AUDIO_CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener('fetch', function(e){
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin) return;
  const p=url.pathname;
  if(req.mode==='navigate'){
    e.respondWith(fetch(req).then(function(r){
      if(r && r.ok){ const cp=r.clone(); caches.open(CACHE).then(function(c){c.put('./',cp);}); }
      return r;
    }).catch(function(){
      return caches.match('./').then(function(r){return r || caches.match('index.html');});
    }));
    return;
  }
  if(p.indexOf('/data/')!==-1){
    e.respondWith((async function(){
      const cache=await caches.open(CACHE);
      const hit=await cache.match(req);
      const net=fetch(req).then(function(r){
        if(r && r.ok) cache.put(req,r.clone());
        return r;
      });
      if(hit){ e.waitUntil(net.catch(function(){})); return hit; }
      try{ return await net; }catch(err){
        const fb=await cache.match(req);
        if(fb) return fb;
        throw err;
      }
    })());
    return;
  }
  if(p.indexOf('/audio_full/')!==-1){
    e.respondWith((async function(){
      const cache=await caches.open(AUDIO_CACHE);
      const hit=await cache.match(req);
      if(hit) return hit;
      const r=await fetch(req);
      if(r && r.ok){
        cache.put(req,r.clone());
        cache.keys().then(function(ks){
          if(ks.length>AUDIO_MAX) ks.slice(0,ks.length-AUDIO_MAX).forEach(function(k){cache.delete(k);});
        });
      }
      return r;
    })());
    return;
  }
  if(p.indexOf('/img_sign/')!==-1 || p.indexOf('/assets/')!==-1){
    e.respondWith(caches.open(CACHE).then(async function(cache){
      const hit=await cache.match(req);
      if(hit) return hit;
      const r=await fetch(req);
      if(r && r.ok) cache.put(req,r.clone());
      return r;
    }));
  }
});

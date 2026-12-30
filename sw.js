const CACHE = 'fakao-root-v17';
const ASSETS = ['./', './index.html', './manifest.webmanifest',
  './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', function(e){
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return c.addAll(ASSETS).catch(function(){});
    })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(ks){
      return Promise.all(
        ks.filter(function(k){ return k === 'fakao-v8' || k === 'fakao-v7' || k === 'fakao-v6'; })
          .map(function(k){ return caches.delete(k); })
      );
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('message', function(e){
  if(e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;

  var accept = req.headers.get('accept') || '';
  var isDoc = req.mode === 'navigate' || accept.indexOf('text/html') !== -1;

  if(isDoc){
    e.respondWith(
      fetch(req, {cache: 'no-store'}).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put('./index.html', copy).catch(function(){}); });
        return res;
      }).catch(function(){
        return caches.match('./index.html', {ignoreSearch: true}).then(function(hit){
          return hit || caches.match('./', {ignoreSearch: true});
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req, {ignoreSearch: true}).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy).catch(function(){}); });
        return res;
      }).catch(function(){
        return caches.match('./index.html', {ignoreSearch: true});
      });
    })
  );
});

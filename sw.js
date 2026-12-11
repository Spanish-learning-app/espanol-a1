/* Español A1: works offline after the first visit. The page is fetched fresh when online (updates arrive at once);
   pictures are kept once seen. Version names change with each build, so old copies are cleared. */
var PAGE = "a1-page-adb61683cf", PICS = "a1-pics-890f6fd7e0";
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(PAGE).then(function(c){ return c.addAll(["./", "manifest.webmanifest", "icons/icon-192.png"]); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k.indexOf("a1-") === 0 && k !== PAGE && k !== PICS; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var r = e.request; if (r.method !== "GET") return;
  var u = new URL(r.url); if (u.origin !== location.origin) return;
  if (r.mode === "navigate" || /\/(index\.html)?$/.test(u.pathname)){
    e.respondWith(fetch(r).then(function(res){ if (res.ok){ var c = res.clone(); caches.open(PAGE).then(function(k){ k.put("./", c); }); } return res; })
      .catch(function(){ return caches.match("./"); }));
    return;
  }
  var pic = u.pathname.indexOf("/img/") >= 0;
  e.respondWith(caches.match(r).then(function(hit){
    return hit || fetch(r).then(function(res){ if (res.ok){ var c = res.clone(); caches.open(pic ? PICS : PAGE).then(function(k){ k.put(r, c); }); } return res; });
  }));
});

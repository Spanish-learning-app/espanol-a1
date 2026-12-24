/* Español A1: works offline after the first visit. The page opens at once from the saved copy and is
   updated in the background (an update shows on the next open); pictures are kept once seen.
   Version names change with each build, so old copies are cleared. */
var PAGE = "a1-page-eafdbbd798", PICS = "a1-pics-v2";
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(PAGE).then(function(c){ return c.addAll(["./", "manifest.webmanifest", "icons/icon-192.png"].map(function(x){ return new Request(x, { cache: "reload" }); })); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k.indexOf("a1-") === 0 && k !== PAGE && k !== PICS; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var r = e.request; if (r.method !== "GET") return;
  var u = new URL(r.url); if (u.origin !== location.origin) return;
  if (r.mode === "navigate" || /\/(index\.html)?$/.test(u.pathname)){
    var net = fetch(new Request(r.url, { cache: "no-cache", credentials: "same-origin" })).then(function(res){
      if (!res.ok) return res;
      var c = res.clone(); return caches.open(PAGE).then(function(k){ return k.put("./", c); }).then(function(){ return res; });
    });
    e.waitUntil(net.catch(function(){}));
    e.respondWith(caches.open(PAGE).then(function(k){ return k.match("./"); }).then(function(hit){ return hit || net.catch(function(){ return caches.match("./"); }); }));
    return;
  }
  var pic = u.pathname.indexOf("/img/") >= 0;
  e.respondWith(caches.match(r).then(function(hit){
    return hit || fetch(r).then(function(res){ if (res.ok){ var c = res.clone(); caches.open(pic ? PICS : PAGE).then(function(k){ return (pic ? k.delete(r, { ignoreSearch: true }) : Promise.resolve()).then(function(){ return k.put(r, c); }); }); } return res; });
  }));
});

/* Recordatorio: the reminder service sends an empty push; the text comes from the state the app saved ("remind-state"). */
function remDay(d){ return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
function remNum(s){ var a = String(s || "").split("-").map(Number); return a.length === 3 ? Date.UTC(a[0], a[1] - 1, a[2]) / 864e5 : 0; }
var REM_MSG = [
  ["¿Un poco de español?", "Tienes {n} tarjetas para hoy. Con 15 respuestas, hecho.", "¿Cinco minutos de español? 15 respuestas y listo."],
  ["¡Hola! Es hora de practicar", "{n} tarjetas te esperan en Repaso.", "Un ratito de español hoy: 15 respuestas."],
  ["Tu español te espera", "Hoy tienes {n} tarjetas. ¿Empezamos?", "Todavía no has practicado hoy. ¡Vamos!"],
  ["¿Practicamos ahora?", "{n} tarjetas para hoy. Cinco minutos bastan.", "Cinco minutos ahora y hoy ya está hecho."],
  ["¡No lo dejes para mañana!", "Quedan {n} tarjetas para hoy.", "Haz tus 15 respuestas de hoy."]
];
self.addEventListener("push", function(e){
  e.waitUntil(caches.open("remind-state").then(function(c){ return c.match("state").then(function(r){ return r ? r.json() : {}; }).catch(function(){ return {}; }).then(function(s){
    var now = new Date(), day = remDay(now), h = now.getHours();
    var cnt = s.day === day ? (s.count || 0) : 0, goal = s.goal || 15, left = Math.max(1, goal - cnt), n = s.n || 0, st = s.streak || 0;
    var idle = s.full ? remNum(day) - remNum(s.full) : 0, t, b, stop = false;
    if (idle >= 14){ t = "¿Lo dejamos aquí?"; b = "No te enviaremos más recordatorios. Vuelve cuando quieras y actívalos otra vez en Inicio."; stop = true; }
    else if (h >= 22){ t = st > 1 ? "¡Tu racha de " + st + " días está en peligro!" : "Último aviso de hoy"; b = "Haz " + left + " respuestas antes de medianoche."; }
    else if (cnt > 0){ t = "¡Casi!"; b = "Te faltan " + left + " respuestas para hoy."; }
    else { var m = REM_MSG[(remNum(day) + Math.floor(h / 2)) % REM_MSG.length]; t = m[0]; b = n ? m[1].replace("{n}", n) : m[2]; }
    return (stop ? c.put("stopped", new Response("1")) : Promise.resolve()).then(function(){
      return self.registration.showNotification(t, { body: b, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: "a1-recordatorio", renotify: true, lang: "es", data: { url: "./#repaso" } });
    });
  }); }));
});
self.addEventListener("notificationclick", function(e){
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || "./#repaso", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function(cs){
    for (var i = 0; i < cs.length; i++){ if ("focus" in cs[i]) return cs[i].focus().then(function(c){ return c && c.navigate ? c.navigate(url) : null; }).catch(function(){}); }
    return self.clients.openWindow(url);
  }));
});

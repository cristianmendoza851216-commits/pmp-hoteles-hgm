// Permite abrir la app y generar el PDF sin internet. Las auditorías NO pasan por aquí: siguen en el almacenamiento del dispositivo.
const CACHE="pmp-cmb-1",PAGE="index.html";
const FILES=[PAGE,"manifest.webmanifest","pmp-logo.svg","logo-ibis.png","logo-ibis-budget.png","icono-cmb-180.png","jspdf.umd.min.js","jspdf.plugin.autotable.min.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("pmp-cmb-")&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
async function refresh(key,request){const r=await fetch(request,{cache:"no-cache"});if(r.ok&&r.type==="basic"&&!r.redirected){const c=await caches.open(CACHE);await c.put(key,r.clone())}return r}
// La página: primero la versión publicada; si no hay red o tarda más de 4 segundos, la última guardada.
async function page(e){const saved=await caches.match(PAGE),net=refresh(PAGE,new URL(PAGE,self.registration.scope).href);e.waitUntil(net.catch(()=>{}));if(!saved)return net;
 return Promise.race([net.then(r=>r.ok?r:saved.clone()).catch(()=>saved.clone()),new Promise(ok=>setTimeout(()=>ok(saved.clone()),4000))])}
// Logos y librerías: la copia guardada responde de inmediato y se renueva en segundo plano.
async function asset(e,name){const saved=await caches.match(name),net=refresh(name,e.request.url);if(saved){e.waitUntil(net.catch(()=>{}));return saved}return net}
self.addEventListener("fetch",e=>{const u=new URL(e.request.url),root=new URL(self.registration.scope);if(e.request.method!=="GET"||u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return;
 const name=u.pathname.slice(root.pathname.length);if(name===""||name===PAGE)e.respondWith(page(e));else if(FILES.includes(name))e.respondWith(asset(e,name))});

// Change V with every update so phones pick up the new files.
const V='my2027-2',FILES=['./','app.css','app.js','manifest.webmanifest','fonts/raleway.woff2','fonts/raleway-ext.woff2','icons/180.png','icons/192.png','icons/512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('my2027-')&&x!==V).map(x=>caches.delete(x)))))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
  e.respondWith(caches.open(V).then(async c=>(await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true}))||fetch(r)))});

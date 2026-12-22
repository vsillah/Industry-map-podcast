// App shell cache + offline audio (saved by the user) with Range support.
const SHELL='im-shell-v14', ASSETS=['/','/index.html','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(ASSETS)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function audio(req){
  const c=await caches.open('im-audio'), hit=await c.match(new URL(req.url).pathname);
  if(!hit) return fetch(req);
  const range=req.headers.get('range'); if(!range) return hit;
  const buf=await hit.arrayBuffer(), m=/bytes=(\d*)-(\d*)/.exec(range), size=buf.byteLength;
  const start=m&&m[1]?+m[1]:0, end=m&&m[2]?Math.min(+m[2],size-1):size-1;
  return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(u.origin!==location.origin) return;
  if(u.pathname.startsWith('/audio/')) return e.respondWith(audio(e.request));
  if(u.pathname.startsWith('/report/')) return e.respondWith(caches.open('im-report').then(c=>c.match(u.pathname).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok)c.put(u.pathname,r.clone());return r}))));
  if(u.pathname==='/concepts.json'||u.pathname==='/slides.json') return e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(SHELL).then(c=>c.put(u.pathname,k));return r}).catch(()=>caches.match(u.pathname)));
  if(u.pathname==='/episodes.json') return e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(SHELL).then(c=>c.put('/episodes.json',k));return r}).catch(()=>caches.match('/episodes.json')));
  if(e.request.mode==='navigate') return e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(SHELL).then(c=>c.put('/index.html',k));return r}).catch(()=>caches.match('/index.html')));
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});

self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.title||'Market Griot',{body:d.body||'A new episode is ready.',icon:'/icons/icon-192.png',badge:'/icons/icon-192.png',data:{url:d.url||'/'},tag:'mg-new'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'/',location.origin).href;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{for(const w of ws){if(w.url.startsWith(location.origin)){w.focus();return w.navigate(url)}}return clients.openWindow(url)}))});

// "Save everything for offline": Android Background Fetch keeps downloading with the phone locked.
async function storeRecords(reg){const recs=await reg.matchAll(),ac=await caches.open('im-audio'),rc=await caches.open('im-report'),sc=await caches.open(SHELL);let n=0;
  for(const r of recs){try{const res=await r.responseReady;if(!res||!res.ok)continue;const path=new URL(r.request.url).pathname;
    if(path.startsWith('/audio/'))await ac.put(path.slice(1),res);else if(path.startsWith('/report/'))await rc.put(path,res);else await sc.put(path,res);n++}catch(x){}}
  const ws=await clients.matchAll({includeUncontrolled:true});ws.forEach(w=>w.postMessage({type:'saved',n}));return n}
self.addEventListener('backgroundfetchsuccess',e=>e.waitUntil(storeRecords(e.registration).then(()=>e.updateUI({title:'Market Griot: saved for offline'}))));
self.addEventListener('backgroundfetchfail',e=>e.waitUntil(storeRecords(e.registration).then(()=>e.updateUI({title:'Market Griot: some items didn\u2019t save. Open the app to finish.'}))));
self.addEventListener('backgroundfetchclick',e=>e.waitUntil(clients.openWindow('/')));

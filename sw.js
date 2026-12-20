// App shell cache + offline audio (saved by the user) with Range support.
const SHELL='im-shell-v5', ASSETS=['/','/index.html','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png'];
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
  if(u.pathname==='/episodes.json') return e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(SHELL).then(c=>c.put('/episodes.json',k));return r}).catch(()=>caches.match('/episodes.json')));
  if(e.request.mode==='navigate') return e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(SHELL).then(c=>c.put('/index.html',k));return r}).catch(()=>caches.match('/index.html')));
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});

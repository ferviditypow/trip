/* 沖繩行程：離線用的 service worker。有網路先拿最新版並更新快取，沒網路用快取。 */
const VERSION = '2026-12-19-1', CACHE='oki-'+VERSION, FONTS='oki-fonts';
const FILES=['./','index.html','manifest.webmanifest','icons/icon3-192.png','icons/icon3-512.png','icons/maskable3-512.png','icons/apple3-180.png','icons/turtle-apple-180.png','icons/favicon3-64.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('oki-')&&k!==CACHE&&k!==FONTS)await caches.delete(k);await self.clients.claim()})())});
self.addEventListener('message',e=>{if(e.data==='version'&&e.source)e.source.postMessage({version:VERSION})});
const timeout=ms=>new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),ms));
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;const url=new URL(req.url);
  if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com'){
    e.respondWith((async()=>{const c=await caches.open(FONTS),hit=await c.match(req);if(hit)return hit;
      try{const r=await fetch(req);if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}catch(_){return Response.error()}})());return}
  if(url.origin!==location.origin)return;
  e.respondWith((async()=>{const c=await caches.open(CACHE);
    const fromCache=async()=>(await c.match(req,{ignoreSearch:true}))||(req.mode==='navigate'?await c.match('./'):undefined);
    try{const r=await Promise.race([fetch(req),timeout(4000)]);if(r&&r.ok)c.put(req,r.clone());return r}
    catch(_){const hit=await fromCache();return hit||Response.error()}})());
});

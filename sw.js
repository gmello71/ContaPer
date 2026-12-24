const V='cp-3',F=['./','./index.html','./dados.json','./vivo.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('cp-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// rede primeiro (ate 3 s), depois a copia guardada: abre sem rede e recebe logo as versoes novas
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;const k=r.mode==='navigate'?'./index.html':r;
 const net=fetch(r.url,{cache:'no-cache'}).then(async a=>{if(a.ok){const c=await caches.open(V);await c.put(k,a.clone())}return a});
 e.waitUntil(net.catch(()=>{}));
 e.respondWith((async()=>{const old=await caches.match(k);if(!old)return net;return Promise.race([net.then(a=>a.ok?a:old).catch(()=>old),new Promise(s=>setTimeout(()=>s(old),3000))])})())});

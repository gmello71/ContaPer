const V='cp-4',F=['./','./index.html','./dados.json','./vivo.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('cp-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// abre logo a cópia guardada; vai buscar a nova por trás e, se for diferente, guarda-a e avisa
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;const k=r.mode==='navigate'?'./index.html':r,img=/\.png$/.test(new URL(r.url).pathname);
 e.respondWith((async()=>{const c=await caches.open(V),g=await c.match(k),velho=g&&g.clone();if(g&&img)return g;
  const net=fetch(r.url,{cache:'no-cache'}).then(async a=>{if(!a.ok)return a;if(!velho){await c.put(k,a.clone());return a}const [x,y]=await Promise.all([velho.text(),a.clone().text()]);if(x!==y){await c.put(k,a.clone());e.waitUntil(new Promise(s=>setTimeout(s,4000)).then(()=>self.clients.matchAll({includeUncontrolled:true})).then(cs=>cs.forEach(c=>c.postMessage({novaVersao:self.registration.scope}))))}return a});
  if(!g)return net;if(r.mode!=='navigate'&&r.url.endsWith('/')&&(r.cache==='no-store'||r.cache==='reload'))return net.catch(()=>g);e.waitUntil(net.catch(()=>{}));return g})())});

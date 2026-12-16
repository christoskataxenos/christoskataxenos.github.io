const name='private-austria-v10'
self.oninstall=e=>e.waitUntil((async()=>{
 const c=await caches.open(name)
 await c.addAll(['./','./index.html','./auth-lib.js','./app.js','./manifest.webmanifest','./192.png','./512.png','./winter-village.png'].map(url=>new Request(new URL(url,self.registration.scope),{cache:'reload'})))
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('private-austria-')&&k!==name)await caches.delete(k)
 await self.clients.claim()
})())
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(()=>caches.open(name).then(c=>c.match(e.request,{ignoreSearch:true}))))}
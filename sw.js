const N='jikyu-24',F=['./','index.html','art.js','monster.js','battle.js','stage.js','snd.js','bgm.js','sound.js','words.js','duel.js','device.js','dungeon.js','mapgen.js','care.js','rank.js','photos.js','story.js','backup.js','stand.js','salary.js','keihi.js','invoice.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(N).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
// つながるときは最新、圏外なら保存済みを使う
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(N).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});

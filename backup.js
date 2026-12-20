// 端末の中の自動の控え(IndexedDB)。記録の中身は知らず、文字列(JSON)のまま預かる
// 種類: day=その日の最初 op=消す・戻すなどの直前 last=いちばん新しい記録の写し
window.Backup=(()=>{
 let dbp=null;const open=()=>dbp=dbp||new Promise((ok,ng)=>{const r=indexedDB.open('jikyu-backup',1);r.onupgradeneeded=()=>r.result.createObjectStore('snap',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>ng(r.error);r.onblocked=()=>ng(Error('blocked'))});
 const run=async(mode,f)=>{const d=await open();return new Promise((ok,ng)=>{const t=d.transaction('snap',mode),r=f(t.objectStore('snap'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>ng(t.error)})};
 const day=t=>{const d=new Date(t);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 const all=async()=>(await run('readonly',s=>s.getAll())).sort((a,b)=>b.t-a.t);
 // 残すもの: 毎日=直近7日分+月の最初の3か月分、操作の直前=直近10回
 function keep(l){const d=l.filter(x=>x.kind==='day'),k=new Set(d.slice(0,7).map(x=>x.id)),m=new Map();[...d].reverse().forEach(x=>{const q=x.day.slice(0,7);if(!m.has(q))m.set(q,x.id)});[...m.values()].slice(-3).forEach(i=>k.add(i));l.filter(x=>x.kind==='op').slice(0,10).forEach(x=>k.add(x.id));return k}
 async function prune(){const l=await all(),k=keep(l);for(const x of l)if(x.kind!=='last'&&!k.has(x.id))await run('readwrite',s=>s.delete(x.id))}
 let no=0;const op=async(why,json)=>{const t=Date.now();await run('readwrite',s=>s.put({id:`op-${t}-${no++}`,kind:'op',t,day:day(t),why,json}));await prune()};
 const daily=async json=>{const t=Date.now(),id='day-'+day(t);if(await run('readonly',s=>s.get(id)))return;await run('readwrite',s=>s.put({id,kind:'day',t,day:day(t),why:'その日の最初',json}));await prune()};
 const last=json=>run('readwrite',s=>s.put({id:'last',kind:'last',t:Date.now(),day:day(Date.now()),why:'いちばん新しい記録',json}));
 return{op,daily,last,all,keep,get:id=>run('readonly',s=>s.get(id))}})();

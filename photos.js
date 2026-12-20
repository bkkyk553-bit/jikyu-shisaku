// シフトに付ける作業実績の写真。端末の中(IndexedDB)だけに置く。どこにも送らない。シフトの記録そのものには入れない(重いので)
window.Photos=(()=>{
 const MAXN=12,UI={s:{p:'fp',t:'作業実績の写真',f:'作業実績',w:'シフト',e:1600},x:{p:'ep',t:'レシート・領収書',f:'レシート',w:'経費',e:2200,pdf:1}};let ui=UI.s, dbp=null,cnt=new Map(),pend=[],sid=null,chg=()=>{},askF=null,urls=[];
 const $=id=>document.getElementById(id);
 const open=()=>dbp=dbp||new Promise((ok,ng)=>{const r=indexedDB.open('jikyu-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('ph',{keyPath:'id'}).createIndex('sid','sid');r.onsuccess=()=>ok(r.result);r.onerror=()=>ng(r.error);r.onblocked=()=>ng(new Error('blocked'))});
 const tx=async(mode,f)=>{const d=await open();return new Promise((ok,ng)=>{const t=d.transaction('ph',mode),q=f(t.objectStore('ph'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>ng(t.error)})};
 const of=id=>tx('readonly',s=>s.index('sid').getAll(id)).then(l=>l.sort((a,b)=>a.t-b.t));
 // 何枚あるかだけ数える(写真の中身は読まない)
 const count=async()=>{const d=await open(),m=new Map();await new Promise((ok,ng)=>{const q=d.transaction('ph').objectStore('ph').index('sid').openKeyCursor();q.onsuccess=()=>{const c=q.result;if(!c)return ok();m.set(c.key,(m.get(c.key)||0)+1);c.continue()};q.onerror=()=>ng(q.error)});cnt=m};
 // 長い辺を1600pxまでに縮めて、JPEGにする(スマホの写真は1枚が数MBあるため)
 const PDF='application/pdf',shrink=(file,v=ui)=>v.pdf&&file.type===PDF?(file.size>8e6?Promise.reject(new Error('big')):file.arrayBuffer().then(buf=>({buf,type:PDF}))):new Promise((ok,ng)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const k=Math.min(1,v.e/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?b.arrayBuffer().then(buf=>ok({buf,type:'image/jpeg'})):ng(new Error('x')),'image/jpeg',.8)};im.onerror=()=>{URL.revokeObjectURL(u);ng(new Error('x'))};im.src=u});
 const say=m=>{const n=$(ui.p+'N');if(n)n.textContent=m||''},nid=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
 const list=async()=>sid?of(sid):pend;
 async function render(){const me=ui,box=$(ui.p);if(!box)return;let l=[];try{l=await list()}catch(e){say('この画面では、写真を保存できません');return}if(me!==ui)return;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
  box.innerHTML=l.map((p,i)=>{const u=URL.createObjectURL(new Blob([p.buf],{type:p.type}));urls.push(u);return`<button type="button" data-ph="${i}" aria-label="写真${i+1}を大きく見る">${p.type===PDF?'<span>PDF</span>':`<img src="${u}" alt="">`}</button>`}).join('');$(ui.p+'H').textContent=`${ui.t}${l.length?` ${l.length}枚`:''}`;
  box.querySelectorAll('[data-ph]').forEach(b=>b.onclick=()=>view(l[+b.dataset.ph],urls[+b.dataset.ph]))}
 // シートを開いた時に呼ぶ。id=シフトのID(新しいシフトは null。保存するまで、写真は仮に持っておく)
 function bind(id,k){ui=UI[k||'s'];sid=id||null;pend=[];say('');render()}
 async function add(files){const have=(await list().catch(()=>[])).length;let n=0,bad=0,over=false;for(const f of[...files]){if(have+n>=MAXN){over=true;break}try{const p={id:nid(),sid,t:Date.now()+n,...await shrink(f)};if(sid)await tx('readwrite',s=>s.put(p));else pend.push(p);n++}catch(e){bad++}}
  if(bad)say(n?`${bad}枚は読めませんでした`:'写真を保存できませんでした');else if(over)say(`写真は、1つの${ui.w}に${MAXN}枚までです${n?`(${n}枚だけ足しました)`:''}`);else if(n)say(sid?'写真を保存しました':`${ui.w}を保存すると、写真も一緒に保存されます`);if(n&&sid){cnt.set(sid,(cnt.get(sid)||0)+n);chg()}if(n&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});await render();return n}
 // 新しいシフトを保存する時に使う。take=仮の写真を取り出す commit=シフトのIDを付けて保存する
 const take=()=>{const l=pend;pend=[];return l},give=l=>{pend=l;render()};
 async function commit(id,l){if(!l||!l.length)return 0;try{await tx('readwrite',s=>{for(const p of l)s.put({...p,sid:id})});cnt.set(id,(cnt.get(id)||0)+l.length);chg();return l.length}catch(e){return-1}}
 function view(p,u){const v=document.createElement('div');v.id='phv';v.setAttribute('role','dialog');v.setAttribute('aria-label','写真');v.innerHTML=`${p.type===PDF?'<div class="pdf">PDFの領収書です<br>「端末に保存・共有」で開けます</div>':`<img src="${u}" alt="${ui.t}">`}<div class="b"><button class="sub" data-a="x">とじる</button><button class="sub" data-a="s">端末に保存・共有</button><button class="sub dng" data-a="d">消す</button></div>`;document.body.appendChild(v);
  v.onclick=async e=>{const a=e.target.dataset&&e.target.dataset.a;if(!a)return;if(a==='s'){const f=new File([p.buf],`${ui.f}_${new Date(p.t).toISOString().slice(0,10)}.${p.type===PDF?'pdf':'jpg'}`,{type:p.type});try{if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});else{const l=document.createElement('a');l.href=u;l.download=f.name;l.click()}}catch(e){}return}
   v.remove();if(a==='d'){if(!await(askF||window.ask)('この写真を消しますか? 元に戻せません'))return;if(sid){await tx('readwrite',s=>s.delete(p.id));cnt.set(sid,Math.max(0,(cnt.get(sid)||1)-1));chg()}else pend=pend.filter(x=>x!==p);say('写真を消しました');render()}}}
 // シートを開かずに1枚だけ入れる(レシートをまとめてえらんだ時)
 async function put(id,f){try{const p={id:nid(),sid:id,t:Date.now(),...await shrink(f,UI.x)};await tx('readwrite',s=>s.put(p));cnt.set(id,(cnt.get(id)||0)+1);return true}catch(e){return false}}
 // 端末の外へ保存する時に、写真もファイルに入れる。max バイトを超える時は入れない(大きすぎて共有できないため)
 async function exportAll(max){const l=await tx('readonly',s=>s.getAll()),bytes=l.reduce((a,p)=>a+p.buf.byteLength,0);if(bytes>max)return{list:[],n:l.length,over:true};const b64=buf=>{const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};return{list:l.map(p=>({id:p.id,sid:p.sid,t:p.t,type:p.type,b:b64(p.buf)})),n:l.length,over:false}}
 async function importAll(l){let n=0;const ok=l.filter(p=>p&&/^\w{1,40}$/.test(p.id)&&/^\w{1,40}$/.test(p.sid)&&typeof p.b==='string'&&/^(image\/(jpeg|png)|application\/pdf)$/.test(p.type)).slice(0,5000).map(p=>{const s=atob(p.b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return{id:p.id,sid:p.sid,t:+p.t||Date.now(),type:p.type,buf:u.buffer}});if(!ok.length)return 0;await tx('readwrite',s=>{for(const p of ok){s.put(p);n++}});await count();chg();return n}
 function init(onChange,ask){chg=onChange||chg;askF=ask||null;for(const k of['fp','ep']){const a=$(k+'A'),i=$(k+'I');if(!a||!i)continue;a.onclick=()=>i.click();i.onchange=async()=>{await add(i.files);i.value=''}}count().then(()=>{if(cnt.size)chg()}).catch(()=>say(''))}
 return{init,bind,add,put,take,give,commit,exportAll,importAll,n:id=>cnt.get(id)||0,of,MAXN}})();

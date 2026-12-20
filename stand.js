// スタンド表示。カウンターを横向きで大きく出す。向きのロックが入っていても、中身を回して横向きにする
// o={device:(el)=>育成端末を取り付ける, ls:{get,set}, closed:()=>}  draw(n) は毎回のカウンターから呼ばれる
window.Stand=(()=>{
 const MODE=[['yen','金額'],['left','残り時間'],['clock','時計']],p2=n=>String(n).padStart(2,'0'),$=q=>el.querySelector(q);
 const hms=s=>{s=Math.max(0,s);return`${Math.floor(s/3600)}:${p2(Math.floor(s/60)%60)}:${p2(s%60)}`};
 let el=null,o,mode='yen',dim=false,flip=false,lock=null,awake=null,hideT=0,fit='',dev=null;
 // 画面を消さない。使えないときは案内を出す
 async function wake(){if(!el||document.hidden||lock&&!lock.released)return;try{lock=await navigator.wakeLock.request('screen');awake=true;if(!el){lock.release();lock=null}}catch(e){awake=false}note()}
 const note=()=>{if(el)$('.sn').textContent=awake===false?'ここでは「画面を消さない」が使えません。スマホの設定で、自動ロックを「なし」にしてください':''};
 function size(){if(!el)return;const W=innerWidth,H=innerHeight,tall=H>W,b=$('.sb');el.classList.toggle('turn',tall);b.style.width=(tall?H:W)+'px';b.style.height=(tall?W:H)+'px';b.style.transform=`translate(-50%,-50%) rotate(${(tall?90:0)+(flip?180:0)}deg)`;el.classList.toggle('flip',flip);fit='';if(last)draw(last)}
 function menu(show=true){clearTimeout(hideT);$('.sm').hidden=!show;if(show)hideT=setTimeout(()=>el&&menu(false),6000)}
 const marks=()=>{el.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===mode));$('[data-a=dim]').setAttribute('aria-pressed',dim);el.classList.toggle('dim',dim)};
 function open(opt){if(el)return;o=opt;const m=o.ls.get('jikyu-stand')||'';mode=(MODE.find(x=>x[0]===m.split(',')[0])||MODE[0])[0];dim=/,dim/.test(m);flip=/,flip/.test(m);awake=null;
  el=document.createElement('div');el.id='std';el.innerHTML=`<div class="sb"><div class="sp"><div class="sl"><div class="s1"><span></span><b></b></div><div class="big2"><span></span></div><div class="pg"><i></i></div><div class="s2"><span></span><span></span></div></div><div class="dv"></div></div><div class="sm"><div>${MODE.map(([k,t])=>`<button class="sub" data-m="${k}">${t}</button>`).join('')}</div><div><button class="sub" data-a="dim">暗め</button><button class="sub" data-a="flip">上下を逆に</button><button data-a="x">とじる</button></div><p class="sn" role="status"></p></div></div>`;
  document.body.append(el);document.body.classList.add('stand');dev=o.device($('.dv'));
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return menu($('.sm').hidden);if(b.closest('.dv'))return;const{m,a}=b.dataset;if(a==='x')return close();if(m)mode=m;if(a==='dim')dim=!dim;if(a==='flip'){flip=!flip;size()}o.ls.set('jikyu-stand',mode+(dim?',dim':'')+(flip?',flip':''));fit='';marks();if(last)draw(last);menu()};
  marks();size();menu();wake();full()}
 // 全画面と横向きの固定。使えない端末では何もしない
 async function full(){try{await document.documentElement.requestFullscreen();if(!el)return document.exitFullscreen();await screen.orientation.lock('landscape')}catch(e){}}
 function close(){if(!el)return;clearTimeout(hideT);el.remove();el=null;last=null;document.body.classList.remove('stand');if(lock){lock.release().catch(()=>{});lock=null}try{screen.orientation.unlock()}catch(e){}if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});o.closed&&o.closed()}
 // n={s:勤務中か, title, v:金額, el:経過秒, left:残り秒, all:全体秒, next:{left,text}|null}
 let last=null;
 function draw(n){last=n;if(!el)return;const t=new Date(),clock=`${t.getHours()}:${p2(t.getMinutes())}`,set=(e,v)=>{if(e.textContent!==v)e.textContent=v},yen=(v,s)=>{const[a,b]=v.toFixed(2).split('.');return`¥${(+a).toLocaleString()}`+(s?`<small>.${b}</small>`:'')},big=$('.big2 span');
  const h=!n.s||mode==='clock'?clock:mode==='left'?hms(n.left):yen(n.v,true);if(big.innerHTML!==h)big.innerHTML=h;
  el.classList.toggle('gold',!!n.s&&mode==='yen');const[a,b]=$('.s1').children;set(a,n.s?'● 稼ぎ中　'+n.title:'待機中');a.className=n.s?'on':'';set(b,n.s&&mode!=='clock'?clock:'');
  $('.pg').style.visibility=n.s?'':'hidden';$('.pg i').style.width=n.s?Math.min(100,n.el/n.all*100)+'%':0;
  const[c,d]=$('.s2').children;set(c,n.s?`経過 ${hms(n.el)}`:n.next?`次の勤務まで ${hms(n.next.left)}`:'次の予定なし');set(d,n.s?mode==='left'?'':`残り ${hms(n.left)}`:mode==='yen'&&n.v>0?`今日 ${yen(Math.floor(n.v))}`:n.next?n.next.text:'');
  // 文字の数が変わったときだけ、幅と高さに合わせて大きさを決め直す
  const k=mode+h.replace(/\d/g,'0')+$('.big2').clientWidth;if(k!==fit){fit=k;const x=$('.big2');big.style.fontSize='100px';big.style.fontSize=Math.floor(Math.min(x.clientWidth/big.offsetWidth*98,x.clientHeight*.86))+'px'}
  // 焼きつき防止。1分ごとに少しずらす
  const m=Math.floor(t/60000)%8;$('.sp').style.transform=`translate(${[0,4,6,4,0,-4,-6,-4][m]}px,${[-4,-3,0,3,4,3,0,-3][m]}px)`;dev&&dev.refresh()}
 addEventListener('resize',()=>size());document.addEventListener('visibilitychange',()=>{if(el&&!document.hidden)wake()});addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 return{open,close,draw,get on(){return!!el}}})();

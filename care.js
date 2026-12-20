// 液晶の育成(1段階目)。世話の記録は db.mon.care に持つ。金額・時間・請求書の計算にはさわらない
// 仕様: 05_書類/仕様_液晶の育成.md
window.Care=(()=>{
 const DAYMS=864e5,p2=n=>String(n).padStart(2,'0'),dk=t=>{const d=new Date(t);return`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
 const num=(v,d,a,b)=>Number.isFinite(+v)?Math.max(a,Math.min(b,+v)):d,DRE=/^\d{4}-\d\d-\d\d$/,dd=v=>DRE.test(v)?v:'';
 const H=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 let A=null,off=0; // A=index.html から渡される道具 off=テストで時刻を進める分(ミリ秒)
 const now=()=>Date.now()+off;
 const fresh=()=>({key:'',seed:'',born:'',day:'',t:0,hun:3,joy:3,meals:0,mealAt:0,notes:0,off:false,offDay:'',restT:0,grow:0,love:0,lvDay:'',lvN:0,cared:'',nF:0,nC:0,nL:0,nR:0,eat:0,bed:0,hpUp:false,pat:'',diary:[]});
 function clean(c){if(!c||typeof c!=='object'||!/^\d{4}-\d\d$/.test(c.key))return null;
  return{key:c.key,seed:String(c.seed||'').slice(0,80),born:dd(c.born),day:dd(c.day),t:num(c.t,0,0,1e14),hun:num(c.hun,3,0,4),joy:num(c.joy,3,0,4),meals:Math.round(num(c.meals,0,0,8)),mealAt:Math.round(num(c.mealAt,0,0,1e7)),notes:num(c.notes,0,0,4),off:!!c.off,offDay:dd(c.offDay),restT:num(c.restT,0,0,1e14),grow:Math.round(num(c.grow,0,0,999)),love:Math.round(num(c.love,0,0,9999)),lvDay:dd(c.lvDay),lvN:Math.round(num(c.lvN,0,0,9)),cared:dd(c.cared),nF:Math.round(num(c.nF,0,0,1e6)),nC:Math.round(num(c.nC,0,0,1e6)),nL:Math.round(num(c.nL,0,0,1e6)),nR:Math.round(num(c.nR,0,0,1e6)),eat:Math.round(num(c.eat,0,0,2)),bed:Math.round(num(c.bed,0,0,1)),hpUp:!!c.hpUp,pat:dd(c.pat),
   diary:(Array.isArray(c.diary)?c.diary:[]).filter(x=>x&&DRE.test(x.d)).map(x=>({d:x.d,x:String(x.x||'').slice(0,80),g:Math.round(num(x.g,0,0,999))})).slice(-80)}}
 const ls=c=>c.love>=30?3:c.love>=16?2:c.love>=6?1:0; // なつきの段階
 const LOVE=['画面のすみで、こちらを警戒している','近くに来るようになった','開くと、走ってくる','いつも出むかえてくれる'];
 const asleep=c=>!A.working()&&(c.off||new Date(now()).getHours()<7);
 const meal=()=>{const h=new Date(now()).getHours();return h<11?'パン':h<17?'弁当':'ラーメン'};
 const note=(c,x)=>{c.diary.push({d:dk(now()),x,g:c.grow});if(c.diary.length>80)c.diary.shift()};
 // いまの相棒の記録。相棒が変わったら作り直す。今いる相棒は、今月の日数ぶん育った所から始める
 function get(){if(!A)return null;const m=A.mon(),cur=m.cur;if(!cur||!cur.seed)return null;let c=m.care;
  if(!c||c.key!==cur.key||c.seed!==String(cur.seed)){const t=now(),today=dk(t),d=cur.key===today.slice(0,7)?new Date(t).getDate()-1:0,g=Math.round(d*1.5);
   c=m.care={...fresh(),key:cur.key,seed:String(cur.seed),born:dk(t-d*DAYMS),day:today,t,grow:g,love:Math.min(20,d),mealAt:Math.floor(A.mins()/60)*60,diary:[{d:today,x:d?`育成の記録をはじめた(生まれて${d+1}日目)`:'たまごから生まれた',g}]};A.save()}
  return c}
 // 時間を進める。閉じていた間の分は、開いた時に時刻から計算する
 function tick(){const c=get();if(!c)return null;const t=now(),today=dk(t);let ch=false;
  if(t<c.t)c.t=t;
  if(t-c.t>=6e4){let aw=0; // 起きている時間(7〜24時)。寝ている間は減らない。3日ぶんまで
   if(!c.off)for(let x=Math.max(c.t,t-3*DAYMS);x<t;x+=6e5)if(new Date(x).getHours()>=7)aw+=Math.min(10,(t-x)/6e4);
   c.hun=Math.max(0,c.hun-aw/180);c.joy=Math.max(0,c.joy-aw/240);c.notes=Math.min(4,c.notes+aw/210);c.t=t;ch=true}
  const m=Math.floor(A.mins());if(c.mealAt>m)c.mealAt=Math.floor(m/60)*60; // 仕事めし: 1時間働くと1つ。8つまで
  const add=Math.floor((m-c.mealAt)/60);if(add>0){c.meals=Math.min(8,c.meals+add);c.mealAt+=add*60;ch=true}
  if(c.day!==today){if(c.day&&c.day<today){const n=Math.max(1,Math.min(31,Math.round((new Date(today)-new Date(c.day))/DAYMS))),g=n+(c.cared===c.day?2:0);c.grow=Math.min(999,c.grow+g);c.told=n>1?`${n}日で ${g}mm のびた`:`きのうより ${g}mm のびた`;note(c,c.told)}c.day=today;c.off=false;ch=true}
  if(ch)A.save();return c}
 // 世話をした後の共通の処理。なつきは1日3回まで上がる
 function done(c,x){const today=dk(now()),a=ls(c);c.cared=today;if(c.lvDay!==today){c.lvDay=today;c.lvN=0}if(c.lvN<3){c.lvN++;c.love++}
  if(ls(c)>a){note(c,LOVE[ls(c)]);x+=` ・ ${LOVE[ls(c)]}`}A.save();return x}
 const first=(c,s)=>{note(c,`はじめて ${s}`);return`はじめて ${s}！`};
 function feed(k){const c=tick();if(!c)return'';if(asleep(c))return'ねている。起こさないでおこう';if(c.hun>=4)return'おなかいっぱい。あとでね';
  if(k==='m'){if(c.meals<1)return'仕事めしは、1時間働くと1つ届きます';c.meals--;c.hun=Math.min(4,c.hun+2);c.joy=Math.min(4,c.joy+.5)}else c.hun=Math.min(4,c.hun+1);
  c.nF++;let x=(k==='m'?meal():'おにぎり')+'を食べた'+[' ・ ぽろぽろこぼした','',' ・「いただきます」と言った'][c.eat];
  if(c.eat<1&&c.nF>=3){c.eat=1;x=first(c,'上手に食べられた')}else if(c.eat<2&&c.nF>=8){c.eat=2;x=first(c,'「いただきます」が言えた')}
  return done(c,x)}
 function sweep(){const c=tick();if(!c)return'';if(c.notes<1)return'ちらかっていない。きれいだ';c.notes=Math.max(0,Math.floor(c.notes)-1);c.nC++;c.joy=Math.min(4,c.joy+.5);
  return done(c,c.notes>=1?`付せんを1枚はがした(のこり${Math.floor(c.notes)}枚)`:'付せんをぜんぶ はがした。すっきり！')}
 function light(){const c=tick();if(!c)return'';if(A.working())return'勤務中は、起きてがんばっている';const t=now(),h=new Date(t).getHours(),today=dk(t);
  if(c.off){if(h<7)return'まだ夜。ぐっすり寝ている';c.off=false;A.save();return'おはよう。電気をつけた'}
  if(h<7){c.off=true;A.save();return'もう寝ている。電気を消した'}
  c.off=true;let x='おつかれさま。'+(c.bed?'自分でふとんに入った':'ぐずりながら寝た');
  if(c.offDay!==today){c.offDay=today;c.nL++;if(!c.bed&&c.nL>=3){c.bed=1;x=first(c,'一人でふとんに入れた')}}
  return done(c,x)}
 function rest(){const c=tick();if(!c)return'';if(asleep(c))return'ねている。起こさないでおこう';const t=now(),w=A.working();
  if(c.restT>t)return`休憩中。あと${Math.ceil((c.restT-t)/6e4)}分`;c.restT=t+6e5;c.joy=4;c.nR++;if(w){c.hpUp=true;A.rest&&A.rest()}
  return done(c,w?'一服した。きげんが満タン。次のダンジョンの戦いで HP+10%':'ひと休みした。きげんが満タン')}
 // --- ダンジョンへの恩恵。足すだけで、引かない
 const hm=c=>1+Math.min(1,c.grow/75);
 function buff(){const c=tick();if(!c)return null;const l=ls(c),n=A.name();
  return{hm:hm(c),love:l,name:n,meals:()=>{const k=get();return k?k.meals:0},eat:()=>{const k=get();if(!k||k.meals<1)return false;k.meals--;A.save();return true},
   today:`HP ×${hm(c).toFixed(1)} ・ 弁当 ${Math.min(2,c.meals)}つ ・ ${n}は${['まだ警戒している(恩恵なし)','わなに気づいて教える','わなと宝箱の方向を教える','わなと宝箱を教え、倒れる攻撃を1回かばう'][l]}${c.hpUp?' ・ 休憩の分 HP+10%(次の戦い)':''}`}}
 const hpUp=()=>{const c=get();if(!c||!c.hpUp)return 1;c.hpUp=false;A.save();return 1.1}; // 次の戦い1回だけ
 const call=()=>{const c=get();return!!c&&!asleep(c)&&(c.hun<1||c.joy<1||c.notes>=4)};
 // なでる。きげんが少し上がる。なつきに数えるのは1日1回
 function pat(){const c=tick();if(!c)return'';if(asleep(c))return'ねがおを見ている。すやすや';const today=dk(now()),l=ls(c);c.joy=Math.min(4,c.joy+.25);
  const x=['びくっとした。まだ少し こわいみたい','うれしそうに目を細めた','すりすりしてきた','ごろんと おなかを見せた'][l];
  if(c.pat!==today){c.pat=today;return done(c,x)}A.save();return x}
 // --- 育成画面。液晶は 128×96 マス、白黒4段階(Device.INK)
 const BM={ // ドット絵。k=濃い m=中 w=明るい
  o:['...kkk...','..kwwwk..','.kwwwwwk.','.kwwwwwk.','kwwkkkwwk','kwwkkkwwk','.kkkkkkk.'],
  'パン':['..kkkkk..','.kmmmmmk.','kmwmmmwmk','kmmmmmmmk','kmmmmmmmk','.kkkkkkk.'],
  '弁当':['kkkkkkkkk','kwwwkmmmk','kwkwkmwmk','kwwwkmmmk','kwwwkmmmk','kkkkkkkkk'],
  'ラーメン':['kkkkkkkkk','kwmwmwmwk','kwwwwwwwk','.kwwwwwk.','..kkkkk..'],
  cup:['kkkkkk..','kwwwwkkk','kwwwwk.k','kwwwwkkk','.kkkk...'],
  heart:['.k.k.','kkkkk','kkkkk','.kkk.','..k..'],
  note:['kkkkkkkk','kwwwwwwk','kwkkkkwk','kwwwwwwk','kkkkkkkk'],
  z:['kkkk','..k.','.k..','kkkk']};
 const SP=[[16,87],[34,90],[96,87],[112,90]],GY=84,K=g=>.28+.32*Math.min(1,g/75);
 const ICON={f:'<path d="M12 3 3.6 18.2A2 2 0 0 0 5.4 21h13.2a2 2 0 0 0 1.8-2.8z" fill="currentColor"/><rect x="8.5" y="14.5" width="7" height="6.5" rx="1" fill="#2a1a00"/>',
  c:'<path d="M5 4h14v10l-6 6H5z" fill="currentColor"/><path d="M13 20v-6h6" fill="#0003"/><path d="M8 9h8M8 12.5h5" stroke="#0005" stroke-width="1.8" stroke-linecap="round"/>',
  l:'<path d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8V17h7.6v-2.7A6.5 6.5 0 0 0 12 2.5z" fill="currentColor"/><path d="M9.5 20.3h5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  n:'<path d="M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6z" fill="currentColor"/>',
  r:'<path d="M3.5 10h12.5v4.5a5 5 0 0 1-5 5H8.5a5 5 0 0 1-5-5z" fill="currentColor"/><path d="M16 11.5h1.6a2.4 2.4 0 0 1 0 4.8H16" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7.5 3c-1 1.6 1 2.2 0 4.2M11.5 3c-1 1.6 1 2.2 0 4.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  i:'<rect x="5" y="2.5" width="14" height="19" rx="2.5" fill="currentColor"/><path d="M9 8h6M9 12h6M9 16h3.5" stroke="#0005" stroke-width="2" stroke-linecap="round"/>',
  h:'<path d="M12 20.5s-7.5-4.6-7.5-10.4A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.7c0 5.8-7.5 10.4-7.5 10.4z" fill="currentColor"/>',
  u:'<rect x="8" y="2.5" width="8" height="19" rx="1.5" fill="currentColor"/><path d="M8 6h3M8 9.5h4.5M8 13h3M8 16.5h4.5" stroke="#0006" stroke-width="1.6"/>'};
 const ic=(k,s=26)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${ICON[k]}</svg>`;
 const tone=(f,d,v=.05,w='square')=>{try{Stage.tone(f,d,v,w)}catch(e){}};
 function open(){if(document.getElementById('care'))return;const c0=tick();if(!c0)return;const e=document.createElement('div');e.id='care';
  const BT=[['f','ごはん','#ff9a3c','#b85a12'],['c','そうじ','#3fd0aa','#1d8a6e'],['l','電気','#ffd84a','#b48d10'],['r','休憩','#7fdc6a','#3f9a30'],['i','様子','#b9a7ff','#6f5cc4']];
  e.innerHTML=`<div class="crw" role="dialog" aria-modal="true" aria-label="育成"><div class="crh"><div><b id="crN"></b><small id="crD"></small></div><button class="crx" id="crX" aria-label="とじる">×</button></div>
   <div class="crd"><div class="crl"><canvas id="crC" width="128" height="96" aria-label="相棒の部屋。相棒をタップするとなでる。付せんは指でなぞるとはがせる"></canvas></div><div class="crs" id="crS"></div></div>
   <p class="crm" id="crM" role="status"></p><div class="crb">${BT.map(([k,t,a,b])=>`<button data-c="${k}" style="--c:${a};--d:${b}"><span class="k">${ic(k==='l'?'l':k)}<em hidden></em></span><span class="t">${t}</span></button>`).join('')}</div><div id="crP"></div></div>`;
  document.body.append(e);const $=i=>e.querySelector('#'+i),cv=$('crC'),g=cv.getContext('2d'),INK=Device.INK;let msg='',pn='',tk=0,hint=0;
  // V=絵の動き(この画面を開いている間だけ)
  const T=()=>performance.now(),V={x:[108,92,80,80][ls(c0)],tx:null,face:'f',plan:null,until:T()+1500,hop:0,anim:null,food:null,parts:[],fade:0,flash:0,slots:[],sl:asleep(c0),h:30,sx:1};
  const R=(x,y,w,h,k)=>{g.fillStyle=INK[k];g.fillRect(Math.round(x),Math.round(y),w,h)};
  const bm=(n,x,y,cut=0,z=1)=>{const b=BM[n];b.forEach((r,j)=>{if(j<cut)return;[...r].forEach((v,i)=>{if(v!=='.')R(x+i*z,y+j*z,z,z,v==='k'?3:v==='m'?2:4)})})};
  const part=(o)=>V.parts.push({t:T(),l:900,vx:0,vy:0,...o});
  const pip=(v,k,lo)=>`<span class="mt${v<1?' lo':''}">${ic(k,18)}${[0,1,2,3].map(i=>`<i class="${i<Math.ceil(v-.001)?'on':''}"></i>`).join('')}</span>`;
  const ui=()=>{const c=tick();if(!c)return close();const days=Math.max(1,Math.round((new Date(dk(now()))-new Date(c.born))/DAYMS)+1),sl=asleep(c);
   if(c.told){msg=c.told;delete c.told}
   $('crN').textContent=A.name();$('crD').textContent=`生まれて${days}日目`;
   $('crS').innerHTML=`${pip(c.hun,'f')}${pip(c.joy,'h')}<span class="mt">${ic('u',18)}<b>${30+c.grow}<small>mm</small></b></span>`;
   $('crM').textContent=msg||(sl?'すやすや ねている':c.hun<1?'おなかがすいて、呼んでいる':c.joy<1?'さみしそうに、呼んでいる':c.notes>=4?'付せんだらけで、困っている':LOVE[ls(c)]);
   const bd=(k,v,call)=>{const b=e.querySelector(`[data-c="${k}"]`),m=b.querySelector('em');m.hidden=!v;m.textContent=v||'';b.classList.toggle('call',!!call)};
   bd('f',c.meals?'×'+c.meals:'',c.hun<1&&!sl);bd('c',Math.floor(c.notes)||'',c.notes>=4&&!sl);bd('r','',c.joy<1&&!sl);
   const lb=e.querySelector('[data-c="l"]');lb.querySelector('.k svg').innerHTML=ICON[sl?'n':'l'];lb.querySelector('.t').textContent=c.off?'おこす':'電気';
   const fo=A.foe&&A.foe()?'<button class="full" id="crF">敵が待っている。戦いに行く</button>':'';
   const tile=(k,n,d,ok,cnt)=>`<button class="crt" data-f="${k}" ${ok?'':'disabled'}><canvas width="11" height="9" data-bm="${n}"></canvas><b>${n==='o'?'おにぎり':n}</b><small>${d}</small>${cnt!=null?`<em>${cnt}</em>`:''}</button>`;
   $('crP').innerHTML=fo+(pn==='f'?`<div class="crf">${tile('o','o','おなか +1 ・ いつでも',true)}${tile('m',meal(),c.meals?'おなか +2 ・ きげん +':'1時間働くと届く',c.meals>0,'×'+c.meals)}</div><p class="note">仕事めしは8つまでたまります。ダンジョンには、2つまで弁当として持ちこめます</p>`
    :pn==='i'?`<div class="cri"><div><small>なつき</small><b>${LOVE[ls(c)]}</b><span class="lv">${[0,1,2,3].map(i=>`<i class="${i<=ls(c)?'on':''}"></i>`).join('')}</span></div>
     <div><small>できること</small><ul class="ok"><li class="${c.eat?'y':''}">上手に食べる</li><li class="${c.eat>1?'y':''}">「いただきます」</li><li class="${c.bed?'y':''}">一人でねる</li></ul></div>
     <div><small>ダンジョンでの今日の調子</small><b>${H(buff().today)}</b></div></div><h3>成長日記</h3><ol class="crdy">${[...c.diary].reverse().map(x=>`<li><small>${+x.d.slice(5,7)}/${+x.d.slice(8)}</small><span>${H(x.x)}</span><em>${30+x.g}mm</em></li>`).join('')}</ol>`:'');
   $('crP').querySelectorAll('canvas[data-bm]').forEach(k=>{const q=k.getContext('2d'),b=BM[k.dataset.bm]||BM.o;q.clearRect(0,0,11,9);b.forEach((r,j)=>[...r].forEach((v,i)=>{if(v!=='.'){q.fillStyle=v==='k'?'#2a1a00':v==='m'?'#d98a2b':'#fff3d6';q.fillRect(i+1,j+1,1,1)}}))});
   const f=$('crF');if(f)f.onclick=()=>{close();A.fight()};e.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>act(()=>feed(b.dataset.f),b.dataset.f))};
  // 世話をした時の動き
  const act=(f,arg)=>{const c=get(),a=c?{f:c.nF,c:c.nC,r:c.nR,off:c.off,j:c.joy}:{};msg=f();const k=get();if(k&&k.told){msg=k.told+' ・ '+msg;delete k.told}if(!k)return ui();
   const first=/はじめて/.test(msg);
   if(k.nF>a.f){const n=arg==='m'?meal():'o';V.food={n,t:T(),bites:0,lvl:k.eat};V.anim={k:'eat',t:T(),d:2300};V.face='f';V.tx=null;pn=''}
   else if(k.nC>a.c){peel(V.slots[V.slots.length-1])}
   else if(k.nR>a.r){V.anim={k:'tea',t:T(),d:3800};V.face='f';V.tx=null;tone(523,.1,.04,'triangle');setTimeout(()=>tone(659,.16,.04,'triangle'),120)}
   else if(k.off!==a.off){if(k.off){V.fade=1;tone(392,.18,.04,'triangle');setTimeout(()=>tone(262,.3,.04,'triangle'),180)}else{V.flash=1;tone(784,.08,.05);setTimeout(()=>tone(1175,.14,.05),90)}}
   if(first){V.hop=T();for(let i=0;i<10;i++)part({k:'spark',x:V.x,y:GY-V.h*.6,vx:(Math.random()-.5)*.05,vy:-.02-Math.random()*.04,l:1100});tone(1047,.1,.05);setTimeout(()=>tone(1319,.1,.05),110);setTimeout(()=>tone(1568,.22,.05),220)}
   ui()};
  // 付せんをはがす(i=付せんの場所)
  function peel(i){if(i==null)return;const[x,y]=SP[i];V.slots=V.slots.filter(s=>s!==i);part({k:'note',x,y,vx:(x<64?.012:-.012),vy:-.045,l:900});for(let n=0;n<4;n++)part({k:'spark',x:x+3,y:y+2,vx:(Math.random()-.5)*.04,vy:-Math.random()*.03,l:500});tone(1400+Math.random()*300,.05,.04,'sawtooth');setTimeout(()=>tone(1900,.06,.03,'square'),50)}
  const lx=ev=>{const r=cv.getBoundingClientRect();return[(ev.clientX-r.left)/r.width*128,(ev.clientY-r.top)/r.height*96]};
  let dn=null;
  cv.onpointerdown=ev=>{dn={p:lx(ev),m:0};cv.setPointerCapture(ev.pointerId)};
  cv.onpointermove=ev=>{if(!dn)return;const[x,y]=lx(ev);dn.m=Math.max(dn.m,Math.hypot(x-dn.p[0],y-dn.p[1]));const c=get();if(!c||asleep(c))return;
   for(const i of V.slots){const[sx,sy]=SP[i];if(x>sx-4&&x<sx+12&&y>sy-5&&y<sy+10){const a=c.nC;msg=sweep();if(get().nC>a){peel(i);ui()}break}}};
  cv.onpointerup=ev=>{if(!dn)return;const[x,y]=lx(ev),m=dn.m;dn=null;if(m>6)return;const c=get();if(!c)return;
   if(Math.abs(x-V.x)<V.w/2+3&&y>GY-V.h-4&&y<GY+2){const s=asleep(c);msg=pat();if(!s){V.hop=T();V.face='f';V.tx=null;V.until=T()+2500;for(let i=0;i<3;i++)setTimeout(()=>part({k:'heart',x:V.x-3+(Math.random()-.5)*10,y:GY-V.h-2,vx:(Math.random()-.5)*.01,vy:-.022,l:1100}),i*160);tone(988,.07,.04,'triangle');setTimeout(()=>tone(1319,.12,.04,'triangle'),80)}ui();return}
   if(x>37&&x<51&&y>24&&y<GY+2){const d=c.diary[0];msg=`背くらべ: ${+d.d.slice(5,7)}/${+d.d.slice(8)} は ${30+d.g}mm → 今日は ${30+c.grow}mm(${c.grow-d.g>0?'+'+(c.grow-d.g):'±0'}mm)`;tone(660,.06,.04);ui()}};
  // 歩きまわる。なつくほど部屋の広い所まで来る
  function think(c,t){const l=ls(c),r=Math.random(),lo=[94,70,22,22][l],hi=116;
   if(l>=1&&r<.16){V.tx=24;V.plan={face:'b',d:2600,say:'窓の外を見ている'}}
   else if(l>=1&&r<.3){V.tx=98;V.plan={face:'b',d:2200,say:'本だなを のぞいている'}}
   else if(l>=1&&r<.42){V.tx=48+V.w/2;V.plan={face:'f',d:2600,say:'柱で 背くらべしている'}}
   else if(r<.54){V.anim={k:'yawn',t,d:1300};V.until=t+1600;return}
   else if(r<.82){V.tx=lo+Math.random()*(hi-lo);V.plan={face:'f',d:900+Math.random()*1500}}
   else{V.face='f';V.until=t+1800+Math.random()*2200}}
  function frame(){const c=get();if(!c)return close();const t=T(),sl=asleep(c);
   if(sl!==V.sl){V.sl=sl;if(sl&&V.fade<.5)V.fade=1;if(!sl&&V.flash<.5)V.flash=1}
   const n=Math.floor(c.notes);while(V.slots.length<n){const f=[0,1,2,3].find(i=>!V.slots.includes(i));if(f==null)break;V.slots.push(f)}while(V.slots.length>n)V.slots.pop();
   if(V.anim&&t-V.anim.t>V.anim.d){V.anim=null;V.food=null;V.until=t+800}
   if(!sl&&!V.anim){if(V.tx!=null){const d=V.tx-V.x,s=1.6;if(Math.abs(d)<=s){V.x=V.tx;V.tx=null;const p=V.plan||{face:'f',d:1200};V.face=p.face;V.until=t+p.d;V.plan=null}else{V.x+=Math.sign(d)*s;V.face=d>0?'s':'l'}}else if(t>V.until)think(c,t)}
   if(sl){V.face='f';V.tx=null}
   paint(c,t,sl)}
  function paint(c,t,sl){const a=V.anim,ak=a&&a.k,p=a?(t-a.t)/a.d:0;
   // 部屋
   R(0,0,128,96,sl?1:0);R(0,GY,128,12,sl?2:1);R(0,GY,128,1,3);for(let x=4;x<128;x+=12)R(x,GY+5,6,1,sl?3:2);
   R(8,14,30,24,3);R(10,16,26,20,sl?2:4);R(22,16,2,20,3);R(10,25,26,2,3);
   if(sl){R(27,18,5,5,4);R(29,18,3,3,2);[[13,19],[17,30],[33,31]].forEach(([x,y],i)=>((t/400|0)+i)%3&&R(x,y,1,1,4))}else{R(12,18,6,2,1);R(28,28,5,2,1)}
   R(84,23,28,2,3);R(86,12,5,11,2);R(92,14,4,9,3);R(97,10,6,13,2);R(104,15,5,8,3);R(85,10,1,1,3); // 本だな
   // 背くらべの柱
   R(42,26,5,GY-26,sl?3:2);R(41,25,7,2,3);R(42,26,1,GY-26,3);
   // 相棒
   const L=A.look(),k=Math.round(K(c.grow)*50)/50,face=sl||ak==='eat'||ak==='tea'?'f':V.face,mood=sl?'sleep':ak==='eat'||ak==='tea'||t-V.hop<900||c.joy>=3?'happy':'work',m=Device.mono(Monster.svg(L.st,mood,L.sp,false,L.seed,face==='f'?undefined:face),k);
   let top=m.foot;m.d.forEach(([x,y])=>{if(y<top)top=y});const h=m.foot-top;V.h=h;V.w=m.n;
   // 柱の印。日ごとの身長を、今の大きさに合わせて刻む
   const seen=new Map();c.diary.forEach(x=>seen.set(x.d,x.g));const marks=[...seen.values()].slice(-10),hf=g=>h*K(g)/K(c.grow);
   marks.forEach((g0,i)=>{const y=Math.max(27,Math.round(GY-hf(g0)));R(40,y,9,1,i===marks.length-1&&(t/500|0)%2?4:3)});
   let by=0,sx=1,sy=1;
   if(!sl&&V.tx!=null)by=-((t/160|0)%2);
   if(t-V.hop<450){const q=(t-V.hop)/450;by=-Math.round(Math.sin(q*Math.PI)*5)}
   if(ak==='eat'&&V.food){const e2=t-V.food.t;if(e2>500){const bi=Math.min(3,Math.floor((e2-500)/380)+1);if(bi>V.food.bites&&e2<500+3*380){V.food.bites=bi;tone(330+bi*60,.05,.05,'square');for(let i=0;i<(V.food.lvl?2:5);i++)part({k:'crumb',x:V.x+(Math.random()-.5)*8,y:GY-h*.5,vx:(Math.random()-.5)*.04,vy:-.03,l:700})}if(e2<500+3*380)by=(t/120|0)%2;else{sx=1+.14*Math.sin(Math.min(1,(e2-1640)/300)*Math.PI*.5);by=0}}}
   if(ak==='yawn'){sy=p<.5?1-.08*Math.sin(p*2*Math.PI):1+.05*Math.sin((p-.5)*2*Math.PI);sx=2-sy}
   if(ak==='tea')by=p>.2&&p<.85?((t/500|0)%2):0;
   const W2=m.n*sx,x0=V.x-W2/2,y0=GY-m.foot*sy+by;
   m.d.forEach(([x,y,q])=>{if(y<m.foot){g.fillStyle=INK[sl&&q===4?1:q];g.fillRect(Math.round(x0+x*sx),Math.round(y0+y*sy),Math.ceil(sx),Math.ceil(sy))}});
   const ty=GY-h*sy+by;
   if(sl){const bt=Math.round(GY-h*.42);R(x0-3,bt,W2+6,GY-bt,3);for(let y=bt+1;y<GY;y++)for(let x=Math.round(x0-2);x<x0+W2+2;x++)if((x+y)%3===0)R(x,y,1,1,2);else R(x,y,1,1,1);R(x0-3,bt+2,W2+6,1,4);
    [0,1].forEach(i=>bm('z',V.x+W2/2-2+i*6,ty-3-i*6-((t/700|0)%2),0))}
   else if(!a&&(c.hun<1||c.joy<1||c.notes>=4)&&(t/600|0)%2){const bx=Math.min(118,V.x+W2/2-1);R(bx,ty-3,8,11,3);R(bx+1,ty-2,6,9,4);R(bx+3,ty,2,4,3);R(bx+3,ty+5,2,2,3)}
   if(ak==='yawn'&&p>.2&&p<.7)R(V.x-1,ty+h*.42,3,2,3);
   // ごはん: 上から落ちてきて、口の前でかじる
   if(ak==='eat'&&V.food){const b=BM[V.food.n],e2=t-V.food.t,fy=Math.min(1,e2/450),y=Math.round(-14+(GY-h*.5+2+14)*fy*fy);if(V.food.bites<3)bm(V.food.n,V.x-b[0].length,y,Math.ceil(b.length*V.food.bites/3),2);if(V.food.n==='ラーメン'&&V.food.bites<3)[0,1,2].forEach(i=>R(V.x-6+i*6,y-3-((t/200|0)+i)%4,1,2,2));if(e2>1700&&e2<2300)bm('heart',V.x+W2/2,ty-4-Math.round((e2-1700)/120))}
   // お茶: となりにカップ、湯気がゆらゆら
   if(ak==='tea'||c.restT>now()){const cx=Math.min(120,V.x+W2/2+3);bm('cup',cx,GY-5);if((t/300|0)%2===0)part({k:'steam',x:cx+2+Math.random()*3,y:GY-7,vx:0,vy:-.012,l:900})}
   // 付せん
   V.slots.forEach(i=>{const[x,y]=SP[i];bm('note',x,y)});
   // 小さな動き
   V.parts=V.parts.filter(q=>{const e2=t-q.t;if(e2>q.l)return false;const x=q.x+q.vx*e2,y=q.y+q.vy*e2+(q.k==='crumb'?.00006*e2*e2:0);
    if(q.k==='crumb')R(x,Math.min(GY+4,y),1,1,3);else if(q.k==='spark'){if((e2/90|0)%2===0){R(x-1,y,3,1,3);R(x,y-1,1,3,3)}}else if(q.k==='heart'){if(e2<q.l-250||(e2/80|0)%2)bm('heart',x,y)}else if(q.k==='steam')R(x+Math.round(Math.sin(e2/150)*1.5),y,1,2,2);else if(q.k==='note'){if(e2<q.l-200||(e2/70|0)%2){(e2/120|0)%2?R(x+1,y-1,6,7,3):bm('note',x,y);(e2/120|0)%2&&R(x+2,y,4,5,4)}}return true});
   // 電気を消した・つけた時
   if(V.fade>0){g.globalAlpha=Math.min(1,V.fade)*.85;R(0,0,128,96,3);g.globalAlpha=1;V.fade-=.07}
   if(V.flash>0){g.globalAlpha=V.flash*.9;R(0,0,128,96,4);g.globalAlpha=1;V.flash-=.12}}
  const close=()=>{clearInterval(id);e.remove();A.redraw&&A.redraw()};
  e.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const k=b.dataset.c;b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');if(k==='f'||k==='i'){pn=pn===k?'':k;msg='';tone(k==='f'?740:620,.05,.04);return ui()}pn='';
   if(k==='c'&&get()&&get().notes>=1&&hint<1){hint++;act(sweep);msg+=' ・ 付せんは、指でなぞっても はがせます';return ui()}act(k==='c'?sweep:k==='l'?light:rest)});
  $('crX').onclick=close;ui();frame();
  const id=setInterval(()=>{if(!e.isConnected)return clearInterval(id);tk++;frame();if(tk%60===0)ui()},100)}
 return{init(a){A=a},clean,tick,get,feed,sweep,light,rest,buff,hpUp,call,open,pat,ls,asleep:()=>{const c=get();return!!c&&asleep(c)},set skip(ms){off=ms},get skip(){return off}}})();

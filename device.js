// 育成端末の液晶。state()=いまの様子の計算、paint()=ドット絵、どちらも画面の部品に頼らない(後でウィジェットでも使うため)
window.Device=(()=>{
 const DAY=[1,8,15,22,25],HOURS=[0,15,30,45,60]; // 敵が出る日と、その月に働いた時間。どちらか早いほう
 const W=128,H=84,GY=74; // 液晶のマス数と地面の高さ
 const open=(i,o)=>o.past||o.day>=DAY[i]||o.mins>=HOURS[i]*60;
 const dur=m=>{m=Math.max(1,Math.ceil(m));const h=Math.floor(m/60);return(h?h+'時間':'')+(m%60||!h?m%60+'分':'')};
 // 歩数は、1,000歩=働いた10分ぶん。1日60分ぶんまで。進むのはモンスターだけで、金額には入れない
 const walkMin=steps=>Math.min(60,Math.floor(Math.max(0,steps)/100));
 // o={st,mins,walk(歩数で足す分),day,past,wins,met,down,bill,working,resting,fighting}
 function state(o){const wk=o.walk||0,work=o.mins;o={...o,mins:o.mins+wk};const s={st:o.st,mode:o.working?o.resting?'rest':'walk':'sleep',foe:-1,alert:false,pos:0,head:'',sub:wk?`今月 ${work<1?'0分':dur(Math.floor(work))} 働いた ＋ 歩数 ${wk}分ぶん`:`今月 ${work<1?'0分':dur(Math.floor(work))} 歩いた`};
  if(!o.st){s.mode='egg';s.keep=true;s.head='たまごが待っている';s.sub='案件名の入ったシフトから生まれます';return s}
  if(o.fighting){s.head='戦いの途中！ 押すと戻る';s.foe=o.fighting-1;return s}
  if(o.down){s.keep=true;s.foe=4;s.head='シメキリ、あと一撃！';s.sub=o.bill?'請求書を出すと、とどめを刺せます':'押して、とどめを刺そう';return s}
  let n=0;while(n<5&&o.wins.includes(n))n++;
  if(n>4){s.head='今月の敵は、ぜんぶ倒した！';s.pos=1;return s}
  if(open(n,o)){s.foe=n;s.pos=1;s.alert=!(o.met>=n);s.head=s.alert?'敵が現れた！ 押すと戦う':`${Monster.ENEMY[n].name}が待っている。押すと戦う`;return s}
  const a=HOURS[n-1]*60,left=HOURS[n]*60-o.mins;s.pos=Math.max(0,Math.min(1,(o.mins-a)/(HOURS[n]*60-a)));s.near=left<=60;s.head=o.working?`次の敵まで あと${dur(left)}`:`あと${dur(left)}働くと 次の敵`;s.sub+=` ・ ${DAY[n]}日にも現れる`;return s}
 // --- 絵。白黒4段階: 0=地 1=うすい 2=中 3=濃い 4=相棒の一番明るい所(地より明るい)。'd'=0と1の市松
 const INK=['#c8d4a8','#a9b88c','#66775a','#1f2a1e','#e6eed0'],mc=new Map();
 // 相棒と敵は、濃い輪かくで囲む(明るい色の体が、地に溶けて消えないように)
 function mono(svg,k=.6){const key=k+svg;if(mc.has(key))return mc.get(key);const s=Stage.sprite(svg,k),on=new Set(),ol=new Map(),d=[];
  s.dots.forEach(([x,y,c])=>{if(y>=s.foot)return;const[r,g,b]=c.match(/\d+/g).map(Number),l=r*.3+g*.59+b*.11;on.add(x+','+y);d.push([x,y,l<72?3:l<150?2:l<205?1:4])});
  d.forEach(([x,y])=>[[1,0],[-1,0],[0,1],[0,-1]].forEach(([i,j])=>{const q=(x+i)+','+(y+j);if(!on.has(q)&&y+j<s.foot)ol.set(q,[x+i,y+j,3])}));
  const r={n:s.n,foot:s.foot,d:[...ol.values(),...d]};if(mc.size>60)mc.clear();mc.set(key,r);return r}
 const PIC={bang:['11','11','11','11','00','11'],heart:['01010','11111','11111','01110','00100'],z:['1111','0010','0100','1111'],cup:['0000000','1111110','1111101','1111101','1111110','0111100'],flag:['1000','1110','1111','1110','1000','1000','1000','1000'],moon:['00110','01100','11000','11000','01100','00110'],cloud:['0011100000','0111111100','1111111111'],roof:['000000011000000','000001111110000','000111111111100','011111111111111']};
 // 背景の種類。案件名に言葉があれば屋内、なければ時刻で外の景色。prog=今の勤務の進み(0〜1)
 const ROOM=[[/編集|スタジオ|収録|オンエア|テレビ|番組|映像/,'edit'],[/カフェ|料理|グルメ|食|飯|めし|キッチン|レストラン|居酒屋|ラーメン|喫茶/,'cafe']];
 function scene(name,prog,hour){const out=hour<5||hour>=19?'night':hour<10?'morning':hour>=16?'evening':'day';if(prog==null)return{k:out,home:true};if(prog<.1)return{k:out};if(prog>.9)return{k:out,home:true};const m=ROOM.find(x=>x[0].test(String(name||'')));return{k:m?m[1]:out}}
 function paint(g,s,o,t){const ink=(c,x,y)=>c==='d'?INK[(x+y)&1]:INK[c],rect=(x,y,w,h,c)=>{x=Math.round(x);y=Math.round(y);if(c==='d'){for(let j=0;j<h;j++)for(let i=0;i<w;i++){g.fillStyle=INK[(x+i+y+j)&1];g.fillRect(x+i,y+j,1,1)}}else{g.fillStyle=INK[c];g.fillRect(x,y,w,h)}},dot=(x,y,c)=>rect(x,y,1,1,c),pic=(n,x,y,c=3)=>PIC[n].forEach((r,j)=>[...r].forEach((v,i)=>v==='1'&&dot(x+i,y+j,c))),body=(svg,cx,fy,k,sit=0)=>{const m=mono(svg,k);cx=Math.round(cx-m.n/2);fy=Math.round(fy-m.foot+sit);m.d.forEach(([x,y,c])=>{if(y<m.foot-sit){g.fillStyle=INK[c];g.fillRect(cx+x,fy+y,1,1)}})};
  const sc=o.scene||{k:o.night?'night':'day'},K=sc.k,room=K==='edit'||K==='cafe',go=s.mode==='walk'&&!s.alert&&s.foe<0,mv=go&&!room,d=mv?t*2:o.still||0;if(mv)o.still=d;
  const loop=(sp,gap,f)=>{const off=d*sp%gap,k=Math.floor(d*sp/gap);for(let i=-1;i<W/gap+1;i++)f(Math.round(i*gap-off),i+k)};
  rect(0,0,W,H,0);
  if(K==='edit'){rect(0,0,W,GY,1);[[5,32],[90,34]].forEach(([x,w],n)=>{rect(x,18,w,24,'d');rect(x+2,20,w-4,13,0);rect(x+4,22+((t>>2)+n)%3*3,w-12,2,1);rect(x+2,35,w-4,2,0);rect(x+2,38,w-12,2,0);rect(x+(w>>1)-2,42,4,5,'d')});rect(0,47,42,2,0);rect(86,47,42,2,0);rect(104,6,16,7,0);if(t%8<5)rect(106,8,12,3,2)}
  else if(K==='cafe'){rect(0,0,W,5,'d');rect(4,13,34,2,1);rect(4,27,34,2,1);[6,14,22,30].forEach((x,i)=>{rect(x,8,5,5,i%2?'d':1);rect(x,22,5,5,i%2?1:'d')});rect(90,10,32,2,1);rect(90,24,32,2,1);rect(90,38,32,2,1);rect(90,10,2,30,1);rect(105,10,2,30,1);rect(120,10,2,30,1);rect(0,50,44,GY-50,1);rect(0,48,46,2,2);rect(86,52,42,GY-52,1);rect(84,50,44,2,2);[0,1,2].forEach(i=>dot(12+i%2+((t>>2)+i)%2,44-i*2,2));pic('cup',9,43,2)}
  else{if(K==='night'){rect(0,0,W,14,1);rect(0,14,W,10,'d');pic('moon',108,6,4);[[12,8],[40,5],[70,11],[90,4],[26,20],[58,16]].forEach(([x,y],i)=>(t+i*3)%14>1&&dot(x,y,4))}
   else if(K==='morning'){rect(0,0,W,8,'d');rect(14,40,14,10,4);rect(16,38,10,14,4)}
   else if(K==='evening'){rect(0,0,W,10,1);rect(0,10,W,8,'d');rect(88,34,16,16,4)}
   else loop(.12,64,(x,i)=>pic('cloud',x+10,7+(i&1)*6,1));
   if(K==='evening'){rect(0,GY-22,W,10,'d');rect(0,GY-13,W,2,1);loop(1,14,x=>rect(x+4,GY-13,2,13,1))}
   else loop(.35,30,(x,i)=>{const h=[30,20,36,24,28][((i%5)+5)%5],w=[14,10,12,16,10][((i%5)+5)%5];rect(x+6,GY-h,w,h,K==='night'?1:'d');if(K==='night')for(let yy=GY-h+3;yy<GY-3;yy+=6)for(let xx=x+8;xx<x+4+w;xx+=4)(xx+yy+i)%3&&dot(xx,yy,4)})}
  if(sc.home&&!room){rect(96,GY-22,26,22,1);pic('roof',94,GY-26,2);rect(92,GY-23,30,1,2);rect(101,GY-16,7,7,K==='night'?4:0);rect(112,GY-12,6,12,2);rect(98,GY-30,3,5,2)}
  rect(0,GY,W,1,2);loop(1,16,x=>{rect(x+3,GY+3,5,1,1);rect(x+12,GY+6,2,1,1)});
  // 次の敵までの道のり
  if(s.st&&s.foe<0){rect(4,H-4,W-8,2,1);rect(4,H-4,Math.round((W-8)*s.pos),2,3);rect(3+Math.round((W-8)*s.pos),H-6,3,5,3)}
  if(o.party>0){for(let i=0;i<34;i++){const px=(i*37+t*(1+i%3))%W,py=(i*23+t*(2+i%2)*2)%GY;rect(px,py,2,2,i%3?2:3)}}
  const jump=o.joy>0?[0,5,8,5,0,4,0][7-Math.min(7,o.joy%8||7)]||0:0,x=s.alert?36:s.foe>=0?40:room?64:sc.home&&go?46:56,bob=go&&t%4<2?1:0,mood=o.joy>0?'happy':s.mode==='sleep'&&!s.alert?'sleep':s.mode==='egg'?'idle':'work';
  rect(x-13,GY,26,1,2);
  if(s.mode==='egg')body(o.me('idle'),64+[0,1,0,-1,0,0,0,0,0,0][t%10],GY+1);else body(o.me(mood,mv&&!(o.joy>0)?'s':'f'),x,GY+1-bob-jump,undefined,s.mode==='rest'&&!s.alert&&!(o.joy>0)?4:0);
  if(o.joy>0&&!(o.party>0))pic('heart',x+20,10-(o.joy%8)/2);else if(s.alert){if(t%6<4)pic('bang',x+20,6)}
  else if(s.mode==='sleep'){const q=t%18;if(q>3)pic('z',x+22,16-(q>9?1:0));if(q>9)pic('z',x+29,8)}
  else if(s.mode==='rest'){pic('cup',x+22,GY-6);[0,1,2].forEach(i=>dot(x+24+i+((t>>1)+i)%2,GY-9-i%2-(t%4<2?1:0),3))}
  if(s.foe>=0&&!(s.alert&&t%8===7))body(Monster.foe(s.foe),(s.alert?94:100)+(s.alert&&t%4<2?1:0),GY+1,s.alert?.5:.4);
  if(s.near&&!sc.home)pic('flag',W-9,GY-8)}
 // o={state:()=>,look:()=>({st,sp,seed}),tap:(s,el)=>,rest:()=>} 液晶と文を el の中に作る
 function mount(el,o){el.innerHTML=`<button class="lcd"><canvas width="${W}" height="${H}" aria-hidden="true"></canvas><b></b><small></small></button><div class="dvb"><i></i><button class="sub dvr" hidden></button><i></i></div>`;
  const b=el.querySelector('.lcd'),g=el.querySelector('canvas').getContext('2d'),hd=b.querySelector('b'),sb=b.querySelector('small'),r=el.querySelector('.dvr'),m={joy:0,still:0,party:0};let s,t=0,more=0,ch=null;
  const set=(e,v)=>{if(e.textContent!==v)e.textContent=v};
  const refresh=()=>{s=o.state();const n=Date.now();if(ch&&n>ch.t)ch=null;set(hd,ch?ch.x:s.head);set(sb,s.sub);sb.hidden=!(s.keep||n<more);b.classList.toggle('alert',s.alert);r.hidden=!o.care||s.mode==='egg';set(r,o.call&&o.call()?'お世話 ！':'お世話');r.classList.toggle('call',!!(o.call&&o.call()))};
  const frame=()=>{if(!el.isConnected)return clearInterval(id);if(!el.getClientRects().length||document.hidden)return;const L=o.look(),h=new Date().getHours();t++;if(m.joy>0)m.joy--;if(m.party>0)m.party--;m.night=o.night?o.night():h<6||h>=18;{const q=o.scene&&o.scene();m.scene=o.night?{k:m.night?'night':'day',home:s.mode==='sleep'}:scene(q&&q.name,q?q.prog:null,h)}m.me=(k,v)=>Monster.svg(L.st,k,L.sp,false,L.st?L.seed:'',v);paint(g,s,m,matchMedia('(prefers-reduced-motion:reduce)').matches?4:t)};
  b.onclick=()=>{if(s.foe>=0)return o.tap(s,b);if(o.care&&s.mode!=='egg')return o.care();more=Date.now()+5000;refresh();m.joy=7;Stage.tone(880,.08,.05,'square');setTimeout(()=>Stage.tone(1175,.12,.05,'square'),90)};r.onclick=()=>{o.care&&o.care()};
  refresh();frame();const id=setInterval(frame,170);
  // 金額がキリのいい額をこえた時など。液晶の中で跳ねて喜び、上の行に x を4秒出す
  const cheer=x=>{if(s.foe>=0||s.mode==='egg')return;ch={x,t:Date.now()+4200};m.joy=24;m.party=24;refresh();Stage.tone(784,.09,.05,'square');setTimeout(()=>Stage.tone(1047,.09,.05,'square'),100);setTimeout(()=>Stage.tone(1319,.16,.05,'square'),200)};
  return{refresh,cheer}}
 const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 // 液晶が画面いっぱいに広がって、戦いに切りかわる
 function zoom(el,f){if(calm()||!document.body.animate)return f();const r=el.getBoundingClientRect(),z=document.createElement('div');z.id='zoom';document.body.append(z);if(!Snd.se('alert')){[392,523,784].forEach((h,i)=>setTimeout(()=>Stage.tone(h,.12,.06,'square'),i*80))}
  z.animate([{clipPath:`inset(${r.top}px ${innerWidth-r.right}px ${innerHeight-r.bottom}px ${r.left}px round 8px)`,background:INK[0]},{clipPath:'inset(0px 0px 0px 0px round 0px)',background:'#fff6d8'}],{duration:340,easing:'cubic-bezier(.7,0,.3,1)',fill:'forwards'});
  setTimeout(()=>{f();const a=z.animate([{opacity:1},{opacity:0}],{duration:280,fill:'forwards'});setTimeout(()=>z.remove(),300)},350)}
 // 進化。液晶の中で姿がゆれ、光って、色つきの新しい姿になる
 function evolve(o){if(document.getElementById('evo'))return;const e=document.createElement('div');e.id='evo';e.innerHTML=`<canvas aria-hidden="true"></canvas><div role="status"></div>`;document.body.append(e);const c=e.querySelector('canvas'),q=Math.min(3,devicePixelRatio||1),w=e.clientWidth,h=e.clientHeight,g=c.getContext('2d'),tx=e.lastChild;c.width=w*q;c.height=h*q;g.scale(q,q);g.imageSmoothingEnabled=false;
  const A=mono(o.from,.5),Z=mono(o.to,.5),F=Stage.sprite(o.to,.6),u=Math.max(3,Math.floor(Math.min(w,h*.6)/76)),T0=performance.now(),quick=calm(),cx=w/2,cy=h*.43,P=[];let stage=0,tick=0,last=T0,alive=true,skip=false,bornAt=0;
  const shape=(m,sil)=>m.d.forEach(([x,y,k])=>{g.fillStyle=INK[sil?2:k];g.fillRect(Math.round(cx+(x-m.n/2)*u),Math.round(cy+(y-m.foot+30)*u),u,u)});
  const END=quick?0:3400;
  // 文字の輪。仕事のことばと今月の案件名が、まわりを回りながらせばまっていく。奥の半分は体の後ろを通る
  const WORK=['出勤','残業','納期','締切','休憩','時給','給料','請求書','納品','修正','打刻','シフト','有給','定時','早番','遅番','夜勤','直行','直帰','会議','確認','提出','段取り','おつかれさま'],mine=(o.words||[]).filter(Boolean).slice(0,8);
  const RG=[-1.02,-.5,.02,.54,1.02].map((k,i)=>{const l=[];for(let j=0;j<7;j++){l.push(WORK[(i*5+j*3)%WORK.length]);if(mine.length&&j%2===0)l.push(mine[(i+j/2)%mine.length])}return{k,ch:[...l.join('・')+'・'],dir:i%2?-1:1,ph:i*1.9}});
  function rings(front,t,col,out=0){const p=Math.min(1,t/END||0),e=p*p*(3-2*p),fs=Math.max(13,u*4),R0=37*u*(1.5-.5*e)*(1+out*1.3);g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;
   RG.forEach((r,ri)=>{const show=Math.max(0,Math.min(1,(t-150-ri*130)/400))*(1-out);if(show<=0)return;const R=R0*(1-.12*Math.abs(r.k)),n=Math.max(8,Math.floor(6.283*R/(fs*1.12))),a0=r.dir*(t*.0005+e*e*5.5)+r.ph;
    for(let i=0;i<n;i++){const a=a0+i*6.283/n,d=Math.sin(a);if(d>0!==front)continue;const z=.78+.22*d;g.globalAlpha=show*(front?1:.38);g.font=`800 ${Math.round(fs*z)}px "Hiragino Sans","Noto Sans JP",sans-serif`;g.fillText(r.ch[i%r.ch.length],cx-Math.cos(a)*R,cy+r.k*27*u+d*R*.15)}});g.globalAlpha=1}
  const done=()=>{alive=false;e.remove();o.done&&o.done()};
  const born=()=>{stage=1;tx.innerHTML=`<small>${o.label}</small><h3></h3><button>やった！</button>`;tx.querySelector('h3').textContent=o.name;tx.querySelector('button').onclick=done;tx.querySelector('button').focus({preventScroll:true});if(!Snd.se('evolve')){[523,659,784,1047].forEach((f,i)=>setTimeout(()=>Stage.tone(f,i>2?.5:.14,.07,'triangle'),i*110))}
   if(!quick)for(let i=0;i<90;i++){const a=Math.random()*7,v=.08+Math.random()*.42;P.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.1,l:700+Math.random()*900,c:['#fff','#ffd552','#ffb000',o.col][i%4],s:u*(Math.random()<.3?2:1)})}};
  e.onclick=v=>{if(!stage&&performance.now()-T0>300)skip=true};
  (function loop(n){if(!alive||!e.isConnected)return;requestAnimationFrame(loop);const t=skip?END:n-T0,dt=Math.min(50,n-last);last=n;
   if(t<END){g.fillStyle=INK[0];g.fillRect(0,0,w,h);g.fillStyle=INK[1];for(let y=0;y<h;y+=u*2)g.fillRect(0,y,w,1);
    // だんだん速く入れかわる(1秒に6回まで)
    rings(false,t,INK[2]);if(t<900)shape(A);else{const p=(t-900)/(END-900),k=Math.floor((p*3+p*p*9));if(k!==tick){tick=k;Stage.tone(220*Math.pow(2,p*1.6),.06,.05,'square')}shape(k%2?Z:A,true)}rings(true,t,INK[2])}
   else{if(!stage){born();bornAt=n}g.fillStyle='#14101f';g.fillRect(0,0,w,h);const R=Math.hypot(w,h),sp=quick?0:n*.00012;g.save();g.translate(cx,cy);for(let i=0;i<14;i++){g.rotate(Math.PI/7);g.save();g.rotate(sp);g.fillStyle=i%2?o.col:'#ffd552';g.globalAlpha=.16;g.beginPath();g.moveTo(0,0);g.lineTo(R,-R*.12);g.lineTo(R,R*.12);g.fill();g.restore()}g.restore();
    const s=w<h?Math.min(w*.72,h*.42):h*.45,y=quick?0:Math.abs(Math.sin(n*.004))*-8,ot=quick?1:Math.min(1,(n-bornAt)/650);if(ot<1)rings(false,END+(n-bornAt),'#ffd552',ot);g.drawImage(F.c,cx-s/2,cy-s*.5+y,s,s);if(ot<1)rings(true,END+(n-bornAt),'#ffd552',ot);
    for(const p of P){p.l-=dt;if(p.l<0)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.0005*dt;g.globalAlpha=Math.min(1,p.l/400);g.fillStyle=p.c;g.fillRect(p.x,p.y,p.s,p.s)}g.globalAlpha=1;
    const f=1-(n-bornAt)/420;if(f>0&&!quick){g.fillStyle=`rgba(255,255,255,${f})`;g.fillRect(0,0,w,h)}}})(performance.now())}
 return{DAY,HOURS,walkMin,open,dur,state,scene,paint,mount,zoom,evolve,W,H,mono,INK}})();

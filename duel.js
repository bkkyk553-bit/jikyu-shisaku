// リアルタイムの戦いの計算(画面なしで動く)。マスは自分も敵も横3×縦3。y=0 が奥、y=2 が手前
// step() を毎コマ呼び、起きたことは D.ev にたまる。画面は stage.js、操作は battle.js
var Duel=(()=>{
 const GAUGE=8000,JUST=230,CH=900,CP=9,CT=200,M=()=>Monster; // CH=ためうちがたまる時間 CP=ためうちの威力 CT=カウンターになる、攻撃が当たる直前の時間
 // 敵の動き。tele=床が光ってから当たるまで gap=攻撃の間 mv=動く間隔 pat=攻撃の種類。ネムケ以外は仮
 const FOE=[{tele:950,gap:1500,mv:1500,pat:['yawn','pillow','yawn','snore']},{tele:850,gap:1300,mv:1300,pat:['twice','cross','twice','rows']},{tele:760,gap:1050,mv:1100,pat:['rain','col','rain','twice']},{tele:800,gap:1150,mv:1700,pat:['cols','rows','cross','cols']},{tele:800,gap:1050,mv:1100,pat:['cross','rain','cols','rows','safe']}];
 const shuffle=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 // m.pw=与えるダメージの倍率 m.hm=回復の倍率 m.foe={hp,atk}=敵の強さの上書き(ダンジョン用)
 function start(m,deck,ei,own,r=Math.random){const e={...M().ENEMY[ei],...(m.foe||{})},T=m.g?m.g.trait:'',D={ei,own,T,fe:e,pw:m.pw||1,hm:m.hm||1,g:m.g||{stat:[3,3,3,3],trait:''},elem:m.elem,r,t:0,rt:0,me:{x:1,y:1,hp:m.hp,max:m.hp,left:null,bar:0,barT:0,inv:0,held:false},foe:{x:1,y:1,hp:e.hp,max:e.hp,stun:0,burn:0,burnT:0,next:1900,mv:1000,busy:0,pi:0},gauge:T==='せっかち'?1:.4,full:false,slow:0,cd:0,auto:900,tel:[],shots:[],q:[],draw:shuffle(deck,r),disc:[],hand:[],over:null,ev:[],just:0,words:[],st:{hurt:0,ctr:0,maxd:0},chg:0,boost:1};refill(D);return D}
 function refill(D){while(D.hand.length<5){if(!D.draw.length){if(!D.disc.length)break;D.draw=shuffle(D.disc,D.r);D.disc=[]}D.hand.push(D.draw.pop())}
  // ことばが1つも作れない手札なら、山札の1枚と取りかえて作れるようにする(使わず残した文字も対象)
  if(Words.all(D.hand,D.own).size)return;
  for(let i=D.hand.length-1;i>=0;i--)for(const p of [D.draw,D.disc])for(let j=p.length-1;j>=0;j--){const h=[...D.hand];h[i]=p[j];if(Words.all(h,D.own).size){p[j]=D.hand[i];D.hand=h;return}}}
 const emit=(D,k,o={})=>D.ev.push({k,...o}),C=(x,y)=>[x,y],has=(cs,p)=>cs.some(c=>c[0]===p.x&&c[1]===p.y);
 const COL=x=>[0,1,2].map(y=>C(x,y)),ROW=y=>[0,1,2].map(x=>C(x,y)),ALL=[0,1,2].flatMap(ROW);
 const add=(D,kind,cells,at,dmg,big)=>{const h={kind,cells,t:0,at,dmg,big:!!big};D.tel.push(h);return h};
 function attack(D){const f=D.foe,e=FOE[D.ei],a=D.fe.atk,low=f.hp<f.max*.4,k=low?.86:1,T=e.tele*k,me=D.me,p=e.pat[f.pi++%e.pat.length],rc=n=>shuffle(ALL.filter(c=>c[0]!==me.x||c[1]!==me.y),D.r).slice(0,n);let end=T;
  if(p==='yawn'||p==='col')add(D,p,COL(me.x),T,a);
  if(p==='pillow')add(D,p,[C(me.x,me.y),...rc(2)],T,a);
  if(p==='rain'){for(let i=0;i<3;i++)add(D,p,[...(i===0?[C(me.x,me.y)]:[]),...rc(2)],T+i*330,a*.8);end=T+660}
  if(p==='twice'){add(D,p,COL(me.x),T,a);const o=add(D,p,[],T+620*k,a);o.late=T*.62;end=T+620*k}
  if(p==='cross')add(D,p,ALL.filter(c=>c[0]===me.x||c[1]===me.y),T*1.1,a);
  if(p==='cols'){const s=shuffle([0,1,2],D.r);add(D,p,[...COL(s[0]),...COL(s[1])],T*1.1,a);end=T*1.1}
  if(p==='safe'){const s=rc(2);add(D,p,ALL.filter(c=>!s.includes(c)),T*1.55,a*1.5,true);end=T*1.55}
  if(p==='rows'||p==='snore'){const up=D.r()<.5;for(let i=0;i<3;i++)add(D,p,ROW(up?i:2-i),T*1.1+i*520*k,a*1.5,true);end=T*1.1+1040*k}
  f.busy=end+120;f.next=end+e.gap*k*(.75+D.r()*.5);emit(D,'tel',{kind:p,big:p==='rows'||p==='snore'||p==='safe'})}
 function land(D,h){const me=D.me;emit(D,'land',{kind:h.kind,cells:h.cells,big:h.big});if(has(h.cells,me)){if(me.inv>0)return;if(me.bar>0){me.bar--;me.inv=350;emit(D,'block',{left:me.bar});return}
   let d=Math.max(1,Math.round(h.dmg*(.92+D.r()*.16)*(1-(D.g.stat[2]-3)*.05)*(h.big&&D.T==='かたいカラ'?.8:1)));me.hp=Math.max(0,me.hp-d);me.inv=700;D.st.hurt++;if(D.chg)D.chg=1;let held=false;if(!me.hp&&D.T==='ねばり'&&!me.held){me.hp=1;me.held=held=true}emit(D,'hurt',{d,held,big:h.big});if(!me.hp){D.over='lose';emit(D,'lose')}}
  else if(me.left&&D.rt-me.left.t<=JUST+(D.luck||0)&&h.cells.some(c=>c[0]===me.left.x&&c[1]===me.left.y)){me.left=null;D.slow=900;D.just++;D.gauge=Math.min(1,D.gauge+.25);D.boost=2;emit(D,'just')}}
 function move(D,dx,dy){const me=D.me,x=me.x+dx,y=me.y+dy;if(D.over||x<0||x>2||y<0||y>2)return false;me.left={x:me.x,y:me.y,t:D.rt};me.x=x;me.y=y;emit(D,'move');return true}
 // 当てる。w=相性 cr=会心
 function strike(D,c,p,o={}){const bo=o.chg?1:D.boost;if(!o.chg)D.boost=1;const f=D.foe,g=D.g,w=c.elems?Math.max(...c.elems.map(e=>M().weak(e,M().ENEMY[D.ei].elem))):M().weak(c.elem,M().ENEMY[D.ei].elem),cr=D.r()<Math.max(0,(g.stat[3]-3)*.03+(c.trait==='夜'?D.T==='よふかし'?.3:.15:0)),own=c.elem===D.elem||(c.elems||[]).includes(D.elem)?1.15:1,d=Math.max(1,Math.round(p*w*own*(cr?1.6:1)*(c.trait==='昼'?1.08:1)*(1+(g.stat[0]-3)*.06)*D.pw*bo));
  f.hp=Math.max(0,f.hp-d);D.st.maxd=Math.max(D.st.maxd,d);emit(D,'hit',{d,w,cr,c,...o,bo,ko:!f.hp});if(!f.hp){D.over='win';D.tel=[];emit(D,'win')}
  // カウンター: 敵の攻撃が当たる直前に当てると、攻撃を止めて、次のダコカが2倍。ことばの技は必ず当たるので対象外(列を合わせる技だけ)
  else if(!o.word&&D.tel.some(h=>h.cells.length&&h.at-h.t<=CT)){D.st.ctr++;D.boost=2;stop(D,500);emit(D,'counter')}return d}
 const heal=(D,n)=>{const h=Math.min(D.me.max-D.me.hp,Math.round(n*D.hm*(D.T==='はやおき'?1.4:1)));D.me.hp+=h;emit(D,'heal',{d:h})};
 const stop=(D,ms)=>{D.foe.stun=Math.max(D.foe.stun,ms);D.tel=[];D.foe.busy=0;emit(D,'stun',{ms})};
 const MULT=[0,1,1.7,2.6,3.5,4.5],HEAL=[0,0,20,34,52,75];
 // ことばの技は必ず当たる。長いほど強い
 function word(D,w){const n=w.cs.length,ch=w.chain||1,p=w.cs.reduce((a,c)=>a+c.pow,0)*MULT[n]*(w.own?1.25:1)*(w.fast?1.2:1)*Words.mult(ch),c={elems:w.cs.map(x=>x.elem),trait:'',elem:'無'},f=D.foe,hit=q=>strike(D,c,q,{word:w,n:Math.min(5,n+ch-1)});D.words.push(w.key,...(w.hid||[]).map(x=>x.key));
  // はじめて見つけたことばは、ゲージが少し増える
  if(D.book)for(const x of[w,...(w.hid||[])])if(!x.own&&!D.book.has(x.key)){D.book.add(x.key);D.gauge=Math.min(1,D.gauge+.2);emit(D,'found',{w:x})}
  
  if(w.k==='打')hit(p);else if(w.k==='癒'){heal(D,HEAL[n]);hit(p*.35)}else if(w.k==='止'){hit(p*.55);if(!D.over)stop(D,1300+n*500)}else if(w.k==='燃'){hit(p*.6);f.burn=2500+n*500;f.burnT=500;f.burnD=Math.max(2,Math.round(p*D.pw*.45/(f.burn/500)))}else if(w.k==='守'){D.me.bar=Math.min(4,D.me.bar+n);D.me.barT=14000;emit(D,'bar');hit(p*.4)}else if(w.k==='速'){hit(p*.5);D.gauge=Math.min(1,D.gauge+.25+n*.15)}}
 function chip(D,c,mx){const f=D.foe,near=f.y===2,col=f.x===mx,ty=c.type;let ok=false;
  if(ty==='回復'){heal(D,c.pow*.7);return}if(ty==='バリア'){D.me.bar=Math.min(4,D.me.bar+1);D.me.barT=12000;emit(D,'bar');return}
  if(ty==='ショット'||ty==='ダッシュ斬り'||ty==='ツラヌキ')ok=col;if(ty==='ソード')ok=col&&f.y>=1;if(ty==='ワイド')ok=f.y>=1;if(ty==='ボム')ok=Math.abs(f.x-c.bx)+Math.abs(f.y-c.by)<=1;
  if(!ok)return emit(D,'miss',{c});const was=D.tel.length>0;strike(D,c,c.pow);if(ty==='ツラヌキ'&&was&&!D.over){stop(D,700);emit(D,'break')}}
 function fire(D){if(D.over||D.cd>0||!D.q.length)return null;const s=D.q.shift(),me=D.me;D.cd=s.key?700:360;if(s.key){emit(D,'word',{w:s});D.shots.push({at:420,f:()=>word(D,s)});return s}
  const c={...s.cs[0]},w={ショット:110,ツラヌキ:110,ソード:90,ワイド:110,ダッシュ斬り:130,ボム:480}[c.type]||60,mx=me.x;c.bx=D.foe.x;c.by=D.foe.y;emit(D,'fire',{c,x:me.x,y:me.y,ms:w});if(c.type==='ダッシュ斬り')me.inv=Math.max(me.inv,300);D.shots.push({at:w,f:()=>chip(D,c,mx)});return s}
 // 選んだ手札を積む。ことばになった所は1枚にまとまる
 // fast=早く決めた。ことばの威力が上がる
 // ためうち。on=押している間ためる。離すと、たまっていれば撃つ(同じ列にいれば当たる)
 function hold(D,on,cancel){if(D.over)return false;if(on){if(!D.chg)D.chg=1;return false}const full=D.chg>=CH;D.chg=0;if(!full||cancel)return false;const mx=D.me.x;D.cd=Math.max(D.cd,200);emit(D,'cshot',{hit:D.foe.x===mx});D.shots.push({at:120,f:()=>{if(D.foe.x===mx)strike(D,{elem:D.elem,trait:''},CP,{chg:true});else emit(D,'miss',{c:{type:'ためうち',elem:D.elem}})}});return true}
 // 戦いの評価。早さ・受けた回数・カウンターとギリギリ回避
 const rank=D=>{const t=D.rt/1000,h=D.st.hurt,a=(t<20?3:t<35?2:t<55?1:0)+(h?h<2?2:h<3?1:0:3)+Math.min(2,D.st.ctr+D.just);return a>=7?'S':a>=5?'A':a>=3?'B':'C'};
 function load(D,ix,fast){const cs=ix.map(i=>D.hand[i]);D.hand=D.hand.filter((_,i)=>!ix.includes(i));D.disc.push(...cs);D.q=Words.parse(cs,D.own);{const ks=D.q.filter(s=>s.key),hid=Words.hidden(cs,D.own);ks.forEach(s=>s.chain=ks.length+hid.length);if(ks[0])ks[0].hid=hid}if(fast)D.q.forEach(s=>{if(s.key)s.fast=true});refill(D);D.gauge=0;D.full=false;return D.q}
 function swap(D){D.disc.push(...D.hand);D.hand=[];refill(D);D.gauge=.45;D.full=false}
 // 選ばないまま時間切れ。手札は残し、ゲージは半分くらいから
 function late(D){D.gauge=.45;D.full=false}
 function step(D,dt){if(D.over)return;D.rt+=dt;const s=dt*(D.slow>0?.3:1);D.slow=Math.max(0,D.slow-dt);D.t+=s;const me=D.me,f=D.foe,e=FOE[D.ei];me.inv=Math.max(0,me.inv-s);D.cd=Math.max(0,D.cd-dt);if(me.barT>0&&(me.barT-=s)<=0)me.bar=0;
  if(D.chg>0&&D.chg<CH){D.chg=Math.min(CH,D.chg+dt);if(D.chg>=CH)emit(D,'cfull')}if(D.gauge<1)D.gauge=Math.min(1,D.gauge+s/GAUGE);if(D.gauge>=1&&!D.full){D.full=true;emit(D,'full')}
  for(const x of D.shots)x.at-=dt;const q=D.shots.filter(x=>x.at<=0);D.shots=D.shots.filter(x=>x.at>0);for(const x of q){if(!D.over)x.f()}if(D.over)return;
  if(f.burn>0){f.burn-=s;if((f.burnT-=s)<=0){f.burnT=500;f.hp=Math.max(0,f.hp-f.burnD);emit(D,'burn',{d:f.burnD});if(!f.hp){D.over='win';D.tel=[];emit(D,'hit',{d:f.burnD,w:1,c:{elem:'炎'},ko:true,burn:true});emit(D,'win');return}}}
  if((D.auto-=s)<=0){D.auto=560;if(!D.chg&&f.x===me.x){const d=Math.max(1,Math.round(2*D.pw*(D.T==='こつこつ'?1.5:1)*(1+(D.g.stat[0]-3)*.06)));if(f.hp>d){f.hp-=d;emit(D,'auto',{d})}}}
  for(const h of[...D.tel]){h.t+=s;if(h.late!=null&&h.t>=h.late){h.late=null;h.cells=COL(me.x);emit(D,'tel',{kind:h.kind})}if(h.t>=h.at){D.tel=D.tel.filter(x=>x!==h);land(D,h);if(D.over)return}}
  if(f.stun>0){f.stun-=s;return}f.busy-=s;f.next-=s;f.mv-=s;
  if(f.mv<=0&&f.busy<=0){f.mv=e.mv*(.7+D.r()*.6);const o=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[f.x+a,f.y+b]).filter(([x,y])=>x>=0&&x<3&&y>=0&&y<3);[f.x,f.y]=o[Math.floor(D.r()*o.length)];emit(D,'fmove')}
  if(f.next<=0&&!D.tel.length)attack(D)}
 return{start,step,move,fire,load,swap,late,hold,rank,FOE,GAUGE,CH}})();

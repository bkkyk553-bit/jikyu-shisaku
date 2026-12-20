// ダンジョンと育成(レベル・装備・鉱石)。月をまたいで残る。計算は前半、画面は後半。戦闘は battle.js に頼む
window.Dungeon=(()=>{
 const NP=(window.__NP||1.5),XG=(window.__XG||1.22),FG=(window.__FG||1.28),LVMAX=9999999,W=22,H=18,VW=9,EL=['炎','木','雷','水','無'],CAP=30,SLOT=5,GMAX=8,IMAX=5,RBMIN=100,GLV=5000;
 let VH=10; // 画面に映る縦のマス数。画面の高さに合わせて変わる(小数になる)
 // 道具。宝箱から出て、地図の下のボタンで使う
 const IT={c:{n:'コーヒー',d:'HPを半分回復'},f:{n:'ふせん',d:'敵を5歩ぶん止める'},m:{n:'見取り図',d:'この階の地図とわながわかる'},a:{n:'有給届',d:'シメキリを追いはらう'}};
 const WN=['えんぴつ','ボールペン','万年筆','電卓','ハンコ','名刺','ノートPC','タイムカード','社員証','辞令'],AN=['軍手','エプロン','作業着','腕カバー','安全靴','ヘルメット','白衣','制服','スーツ','勝負服'];
 // 鉱石を入れる順番で決まる合成。見つけるまで名前は出ない
 const REC=[['炎水雷','ゆけむり'],['木木炎','たきび'],['雷雷雷','徹夜'],['水木水','ひといき'],['無炎無','ひらめき'],['水雷木','あまやどり']];
 const fmt=n=>{n=Math.round(n);return n<1e5?n.toLocaleString():n<1e8?+(n/1e4).toFixed(1)+'万':n<1e12?+(n/1e8).toFixed(2)+'億':n<1e16?+(n/1e12).toFixed(2)+'兆':n<1e20?+(n/1e16).toFixed(2)+'京':n<1e24?+(n/1e20).toFixed(2)+'垓':n<1e28?+(n/1e24).toFixed(2)+'𥝱':n<1e32?+(n/1e28).toFixed(2)+'穣':n<1e36?+(n/1e32).toFixed(2)+'溝':n<1e40?+(n/1e36).toFixed(2)+'澗':n<1e44?+(n/1e40).toFixed(2)+'正':n<1e48?+(n/1e44).toFixed(2)+'載':n<1e52?+(n/1e48).toFixed(2)+'極':n<1e56?+(n/1e52).toFixed(2)+'恒河沙':n<1e60?+(n/1e56).toFixed(2)+'阿僧祇':n<1e64?+(n/1e60).toFixed(2)+'那由他':n<1e68?+(n/1e64).toFixed(2)+'不可思議':n<1e72?+(n/1e68).toFixed(2)+'無量大数':'∞'};
 const gear0=k=>({k,n:k==='w'?'えんぴつ':'軍手',b:1,x:1,m:0,seq:[],rc:[]});
 const fresh=()=>({lv:1,xp:0,ores:[],gears:[gear0('w'),gear0('a')],eq:{w:0,a:1},rec:[],best:0,home:0,clr:0,top:{d:0},rb:0,rm:1,items:[],sv:[],rk:{i:-1,a:0,b:0},used:{key:'',n:0},run:null});
 const num=(v,d,a,b)=>Number.isFinite(+v)?Math.max(a,Math.min(b,+v)):d,ore=o=>o&&EL.includes(o.e)?{e:o.e,g:Math.round(num(o.g,1,1,999))}:null;
 const gearC=g=>g&&(g.k==='w'||g.k==='a')?{k:g.k,n:String(g.n||'').slice(0,20)||'どうぐ',b:num(g.b,1,1,1e300),x:num(g.x,1,1,1e300),m:Math.round(num(g.m,0,0,SLOT)),seq:(Array.isArray(g.seq)?g.seq:[]).filter(e=>EL.includes(e)).slice(-SLOT),rc:(Array.isArray(g.rc)?g.rc:[]).filter(n=>REC.some(q=>q[1]===n)),lv:Math.round(num(g.lv,0,0,GLV)),...(g.t?{t:1}:{})}:null;
 // 保存された記録を確かめる。おかしければ最初の形にする
 function clean(r){if(!r||typeof r!=='object')return fresh();const L=a=>Array.isArray(a)?a:[],gs=L(r.gears).map(gearC).filter(Boolean).slice(0,GMAX),f=fresh();if(!gs.some(g=>g.k==='w'))gs.push(gear0('w'));if(!gs.some(g=>g.k==='a'))gs.push(gear0('a'));
  const eq=k=>{const i=r.eq&&r.eq[k];return gs[i]&&gs[i].k===k?i:gs.findIndex(g=>g.k===k)},run=r.run&&typeof r.run==='object'?{f:Math.round(num(r.run.f,1,1,9999)),bag:L(r.run.bag).map(ore).filter(Boolean).slice(0,60),gb:L(r.run.gb).map(gearC).filter(Boolean).slice(0,6),hpr:num(r.run.hpr,1,.05,1),gd:r.run.gd?1:0,be:Math.round(num(r.run.be,0,0,2)),it:!!r.run.it&&gs.some(g=>g.t),n:Math.round(num(r.run.n,0,0,9999))}:null;if(!run||!run.it)gs.forEach(g=>delete g.t);
  return{lv:Math.round(num(r.lv,1,1,LVMAX)),xp:Math.round(num(r.xp,0,0,1e300)),ores:L(r.ores).map(ore).filter(Boolean).slice(0,CAP),gears:gs,eq:{w:eq('w'),a:eq('a')},rec:L(r.rec).filter(n=>REC.some(q=>q[1]===n)),best:Math.round(num(r.best,0,0,9999)),home:Math.round(num(r.home,0,0,9999)),clr:Math.round(num(r.clr,Math.floor(num(r.home,0,0,9999)/5),0,1999)),top:{d:num(r.top&&r.top.d,0,0,1e300)},rb:Math.round(num(r.rb,0,0,9999)),rm:num(r.rm,1,1,1e300),items:L(r.items).filter(k=>IT[k]).slice(0,IMAX),sv:[...new Set(L(r.sv).filter(v=>/^\d{1,2}[ipa]$/.test(v)))].slice(0,60),rk:{i:Math.round(num(r.rk&&r.rk.i,-1,-1,9)),a:Math.round(num(r.rk&&r.rk.a,0,0,11)),b:Math.round(num(r.rk&&r.rk.b,0,0,11))},used:{key:String(r.used&&r.used.key||''),n:Math.round(num(r.used&&r.used.n,0,0,1e9))},run}}
 const need=lv=>Math.round(6*Math.pow(lv,NP)),cp=r=>r.clr*5+1, // cp=入れる中でいちばん上のランクの、最初の階。clr=クリアしたランクの数
  fall=r=>{const f=r.run.f;if(!r.run.it)r.best=Math.max(r.best,f-1);r.gears.forEach(g=>delete g.t);r.run=null;return f}, // 倒れる。再開できる階が1つ戻る(進めなくなった人が、勝てる階まで戻れる)
  gp=g=>Math.min(1e300,g.b*g.x*Math.pow(1.12,g.lv||0)),tg=r=>r.gears.find(g=>g.t),xm=r=>1+.5*(r.rb||0),rbGain=lv=>1+.5*Math.log10(lv);
 // 強さ。pw=与えるダメージの倍率 hm=HPの倍率。hall=これまでに送り出した数(生まれ変わるほど少し強い)
 const power=(r,hall)=>{const l=(1+.12*(r.lv-1))*(1+.1*hall)*(r.rm||1);return{pw:l*gp(r.gears[r.eq.w]),hm:l*gp(r.gears[r.eq.a])}};
 const foeAt=(f,ei,boss)=>{const e=Monster.ENEMY[ei];return{hp:Math.min(1e300,Math.round(e.hp*(boss===2?(f<=5?3:f<=10?5:8):boss?2:(window.__ZK||.2))*Math.pow(FG,f-1))),atk:Math.min(1e300,Math.round(e.atk*(boss===2?1.3:boss?1.4:1)*Math.pow(FG-.02,f-1))),xp:Math.min(1e300,Math.round((boss===2?150:boss?60:12)*Math.pow(XG,f-1)))}}; // boss: 1=シメキリ 2=10階ごとの主
 const addXp=(r,x,raw)=>{r.xp+=Math.round(raw?x:x*xm(r));let up=0;while(r.lv<LVMAX&&r.xp>=need(r.lv)){r.xp-=need(r.lv);r.lv++;up++}return up};
 // 生まれ変わり。レベルは1に戻るが、強さの倍率がずっと残り、経験値も入りやすくなる。弱くなった分だけ、再開できる階を戻す
 function reborn(r){if(r.lv<RBMIN||r.run)return null;const g=rbGain(r.lv),back=0,res={lv:r.lv,a:r.rm,b:Math.min(1e300,r.rm*g),back};r.rm=res.b;r.rb++;r.lv=1;r.xp=0;return res}
 // 装備をきたえる。その装備の中のダンジョンに入る。階段に着くたびに1段強くなる(倒れても残る)
 function train(r,gi,f0){if(r.run)return{err:'ダンジョンの途中です'};const g=r.gears[gi];if(!g)return{err:'えらんでください'};if((g.lv||0)>=GLV)return{err:'これ以上はきたえられません'};r.gears.forEach(x=>delete x.t);g.t=1;r.run={f:Math.max(1,f0||1),bag:[],gb:[],hpr:1,it:true,n:0};return{}}
 // テスト用。地下 f 階まで進んだ人の強さ(レベルと装備)を作る。レベルは自動対戦の結果に合わせた目安
 const preset=f=>{const r=fresh();if(f>0){r.lv=Math.max(1,Math.round(Math.pow(10,.65+.0343*f)));r.gears[0].b=Math.pow(FG,f);r.gears[1].b=Math.pow(FG-.02,f);const t=Math.min(9,Math.floor((f-1)/4));r.gears[0].n=WN[t];r.gears[1].n=AN[t];r.home=r.best=f;r.clr=Math.floor(f/5)}return r};
 // ランクの手ごたえ。0=楽勝 1=ちょうどいい 2=きびしい。ざこを倒す早さと、何発たえられるかで見る(hp=相棒のもとのHP)
 const judge=(r,hall,hp,k)=>{const p=power(r,hall),z=foeAt((k-1)*5+3,1,0),kill=z.hp/(30*p.pw),hits=hp*p.hm/z.atk;return kill<4&&hits>12?0:kill>20||hits<4?2:1},
  lordJ=(r,hall,hp,f)=>{const p=power(r,hall),z=foeAt(f,1,2),kill=z.hp/(30*p.pw),hits=hp*p.hm/z.atk;return kill>45||hits<5?2:kill<15&&hits>12?0:1}, // 主の手ごたえ
  recRank=(r,hall,hp)=>{let k=r.clr+1;while(k>1&&judge(r,hall,hp,k)===2)k--;return k},
  ranks=(r,hall,hp)=>{const rec=recRank(r,hall,hp),to=r.clr+1,from=Math.max(1,Math.min(rec-1,to-5),to-11),l=[];for(let k=from;k<=to;k++){const j=judge(r,hall,hp,k),T=theme(k*5);l.push({k,f:(k-1)*5+1,n:T.n,col:T.wt,lab:['楽勝','ちょうどいい','きびしい'][j],j,clear:k<=r.clr,rec:k===rec})}return l};
 const mkOre=(f,q)=>({e:EL[Math.floor(q()*5)],g:Math.ceil(f/5)});
 const mkGear=(f,q)=>{const k=q()<.5?'w':'a',t=Math.min(9,Math.floor((f-1)/4));return{k,n:(k==='w'?WN:AN)[t]+(f>40?`+${f-40}`:''),b:Math.pow(k==='w'?FG:FG-.02,f)*(.85+q()*.4),x:1,m:0,seq:[],rc:[]}};
 // 改造。鉱石を1個使って装備を強くする。1つの装備に SLOT 回まで
 function mod(r,gi,oi){const g=r.gears[gi],o=r.ores[oi];if(!g||!o)return{err:'えらんでください'};if(g.m>=SLOT)return{err:'この装備は、これ以上の改造は無理です'};r.ores.splice(oi,1);g.x*=1.12+.03*Math.min(o.g,10);g.m++;g.seq.push(o.e);
  const rc=REC.find(q=>q[0]===g.seq.slice(-3).join('')&&!g.rc.includes(q[1]));if(rc){g.x*=1.5;g.rc.push(rc[1]);if(!r.rec.includes(rc[1]))r.rec.push(rc[1])}return{rc:rc&&rc[1]}}
 const crush=(r,oi)=>{const o=r.ores.splice(oi,1)[0];return o?addXp(r,8*o.g*o.g):0};
 // 持ち帰る。鉱石は CAP 個まで、あふれた分は経験値になる
 function bank(r){const run=r.run;let over=0;for(const o of run.bag){if(r.ores.length<CAP)r.ores.push(o);else{over++;addXp(r,8*o.g*o.g)}}for(const g of run.gb){r.gears.push(g);if(r.gears.length>GMAX){let w=-1;r.gears.forEach((x,i)=>{if(i!==r.eq.w&&i!==r.eq.a&&!x.t&&(w<0||gp(x)<gp(r.gears[w])))w=i});r.gears.splice(w,1);if(w<r.eq.w)r.eq.w--;if(w<r.eq.a)r.eq.a--}}
  const res={ores:run.bag.length,gears:run.gb.length,over,f:run.f,it:run.it,n:run.n};if(!run.it){r.best=Math.max(r.best,run.f);r.home=Math.max(r.home,run.f)}r.gears.forEach(g=>delete g.t);r.run=null;return res}
 // --- フロアを作る。入るたびに形が変わる。形は mapgen.js(MapGen)が作り、ここで中身を置く
 const rnd=s=>()=>(s=Math.imul(s^s>>>15,0x2c1b3c6d)+0x9e3779b9|0,(s>>>0)/4294967296);
 const AR={'>':1,'<':-1,'v':W,'^':-W},nb=i=>{const x=i%W,l=[];if(x<W-1)l.push(i+1);if(x>0)l.push(i-1);if(i+W<W*H)l.push(i+W);if(i>=W)l.push(i-W);return l};
 // g=歩けないマスは1。no=さらに通れないマス(敵は、流れる床とワープに乗れない)
 const bfs=(g,from,no)=>{const d=new Int16Array(W*H).fill(-1),q=[from];d[from]=0;for(let h=0;h<q.length;h++){const i=q[h];for(const j of nb(i)){if(g[j]||d[j]>=0||no&&no[j])continue;d[j]=d[i]+1;q.push(j)}}return d};
 // k=マスの種類(' '=宙 #=床 p=置き物 > < v ^=流れる床 w=ワープ j=ジャンプ台 d=扉 D=開いた扉) z=目印(L)とはなれ小島(I)
 function gen(f,seed){const q=rnd(seed),M=MapGen.make(seed),g=new Uint8Array(W*H).fill(1),k=new Array(W*H).fill(' '),z=new Array(W*H).fill(''),nf=new Uint8Array(W*H),chests=[],picks=[],warps=[],props=[],fl=[];let start=0,stairs=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,c=M.rows[y][x];z[i]=M.zone[y][x];if(c===' ')continue;
   if('mrRn'.includes(c)){props.push({i,k:c});k[i]='p';continue}
   g[i]=0;k[i]='#';
   if(c==='P')start=i;else if(c==='S')stairs=i;else if(c==='E')fl.push(i);else if(c==='x')chests.push({i,open:false});else if('oqO'.includes(c))picks.push({i,k:c});else if(AR[c]){k[i]=c;nf[i]=1}else if(c==='w'){k[i]='w';nf[i]=1;warps.push(i)}else if(c==='j'||c==='d')k[i]=c}
  // 番人(宝のそばの敵)の数は、深い階ほど多い
  for(let n=fl.length-1;n>0;n--){const j=Math.floor(q()*(n+1));[fl[n],fl[j]]=[fl[j],fl[n]]}
  const foes=fl.slice(0,3+Math.min(4,Math.floor(f/4))).map(i=>{const ei=Math.floor(q()*Math.min(4,1+Math.floor((f+1)/2)));return{i,h:i,ei,slow:ei===0,al:0}});
  const ds=bfs(g,start),used=new Set([start,stairs,...fl,...chests.map(c=>c.i),...picks.map(p=>p.i)]),traps=[];
  if(f>2)for(let n=0,N=Math.min(5,1+Math.floor(f/6));n<N;n++){const l=[];k.forEach((c,i)=>{if(c==='#'&&ds[i]>=3&&!used.has(i)&&z[i]!=='I')l.push(i)});if(!l.length)break;const i=l[Math.floor(q()*l.length)];used.add(i);traps.push({i,k:'zwd'[Math.floor(q()*3)],on:false})}
  return{g,k,z,nf,start,stairs,chests,foes,traps,picks,warps,props,type:M.type,q}}
 // --- 画面
 let S=null,X=null,pickG=-1,note='',raf=0,cam=null; // S=いまのフロア X=battle.js から渡される道具
 const H2=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const left=()=>{const u=X.rpg.used;if(u.key!==X.key){u.key=X.key;u.n=0}return Math.max(0,X.steps()-u.n)};
 function floor(){const r=X.rpg,run=r.run;S={m:gen(run.f,(Date.now()^run.f*7919)|0),turn:0,frz:0,seen:new Set(),ch:null,log:'',ask:null,pops:[],an:null,fx:null,trail:[],fl:0};cam=null;S.p=S.m.start;
  // 売店: ときどき、スタートの住人が店をひらく。ことばの扉: 2文字のことば。手持ちの文字で作れるものを多めに選ぶ
  if(X.coin&&!run.it&&S.m.q()<.4){const n=S.m.props.find(o=>o.k==='n');if(n)n.shop=[0,1,2].map(()=>{const c=Monster.loot(run.f+3,S.m.q);return{c,p:PRICE[c.r]}})}
  if(X.letters&&S.m.k.includes('d')){const have=X.letters(),can=k=>{const b=[...have];return[...k].every(c=>{const i=b.indexOf(c);if(i<0)return false;b.splice(i,1);return true})},two=[...Words.DIC.keys()].filter(k=>k.length===2),okk=two.filter(can),pool=okk.length&&S.m.q()<.7?okk:two,k=pool[Math.floor(S.m.q()*pool.length)];S.m.word={k,w:Words.DIC.get(k).w}}
  if(!run.it&&run.f%RK===0)S.m.foes.push({i:S.m.stairs,ei:run.f===Story.MAX*RK?4:(run.f/RK)%4,lord:true});S.log=lab()+(run.it?'':run.f%RK===0?' ・ 階段の前に、主がいる':run.f===1?' ・ 行きたい場所をタップしよう':'');if(!run.it&&run.f%RK!==0&&run.f>RK&&S.m.q()<.12){const d=bfs(S.m.g,S.p),bad=new Set([S.m.stairs,...S.m.foes.map(f=>f.i),...S.m.chests.map(c=>c.i),...S.m.traps.map(t=>t.i),...S.m.picks.map(o=>o.i)]),l=[];S.m.k.forEach((c,i)=>{if(c==='#'&&d[i]>=4&&!bad.has(i))l.push(i)});for(let n=0;n<7&&l.length;n++){const i=l.splice(Math.floor(S.m.q()*l.length),1)[0];if(n<5){const ei=Math.floor(S.m.q()*Math.min(4,1+Math.floor((run.f+1)/2)));S.m.foes.push({i,h:i,ei,slow:ei===0,al:0})}else S.m.chests.push({i,open:false})}S.log+=' ・ 敵だらけの階だ！ そのぶん宝箱も多い'}if(X.care&&X.care.love>=2&&S.m.chests.length){const c=S.m.chests[0].i,dx=c%W-S.p%W,dy=Math.floor(c/W)-Math.floor(S.p/W),w=(dy<-2?'上':dy>2?'下':'')+(dx<-2?'左':dx>2?'右':'');S.log+=` ・ ${X.care.name}「宝箱は ${w?w+'のほう':'すぐ近く'}」`}see();if(!run.it&&(run.f-1)%RK===0)Story.at(r,Math.ceil(run.f/RK),'i',()=>X.save())}
 const see=()=>{const x=S.p%W,y=Math.floor(S.p/W);if(X.care&&X.care.love>=1)for(const t of S.m.traps)if(!t.see&&!t.on&&Math.abs(t.i%W-x)+Math.abs(Math.floor(t.i/W)-y)<=2){t.see=true;S.pops.push({i:t.i,s:'わなだ！',c:'#ff9a8a',t:performance.now()})}for(let a=-5;a<=5;a++)for(let b=-Math.ceil(VH/2)-1;b<=Math.ceil(VH/2)+1;b++){const u=x+a,v=y+b;if(u>=0&&v>=0&&u<W&&v<H)S.seen.add(v*W+u)}};
 function enter(x,from){X=x;Story.me=X.me;const r=X.rpg;if(!r.run)r.run={f:from>1&&from<=cp(r)?from:1,bag:[],gb:[],hpr:1,it:false,n:0};if(!S||S.f!==r.run.f){floor();S.f=r.run.f}X.save();draw()}
 // 追ってくるシメキリ。月末ほど早く出て、速い。請求書を出すと止まる
 const chaseAt=()=>Math.max(14,Math.round((34-X.day)*2.2));
 const TIP=['緑の床は、乗ると運ばれるよ。運ばれる間は歩数がへらない','宝のそばには番人がいる。2マスより近づくと気づかれるよ','紫の輪はワープ。はなれ小島につながってる','敵は、流れる床とワープには乗れないんだ','黄色い三角からは、すきまを飛びこえられるよ','追われても、はなれれば あきらめてくれる'];
 function step(dx,dy){if(!S||S.ask||S.busy||Story.on)return;S.face=dx>0?'s':dx<0?'l':dy<0?'b':'f';const r=X.rpg,run=r.run,m=S.m,now=performance.now(),x0=S.p%W,y0=Math.floor(S.p/W),at=(x,y)=>x<0||y<0||x>=W||y>=H?-1:y*W+x;let t=at(x0+dx,y0+dy),jump=false;
  // 住人にぶつかると、ひとこと教えてくれる(歩数は使わない)
  const pr=t>=0&&m.props.find(o=>o.i===t);if(pr){if(pr.k!=='n')return;if(pr.shop){S.go=null;S.ask='shop';S.shop=pr;S.log='いらっしゃい。コインでダコカが買えるよ';Snd.se('open');return draw()}S.tip=(S.tip||0)+1;S.log='住人「'+TIP[S.tip%TIP.length]+'」';Snd.se('tap');return draw()}
  // ジャンプ台: 1マスのすきまを飛びこえる
  if(t<0||m.g[t]){const t2=at(x0+dx*2,y0+dy*2);if(m.k[S.p]!=='j'||t<0||m.k[t]!==' '||t2<0||m.g[t2])return;t=t2;jump=true}
  if(AR[m.k[t]]===-(dx+dy*W)){S.log='流れにさからえない。横から乗るか、流れの先へ回ろう';return draw()}
  if(m.k[t]==='d'&&m.word&&X.letters){const b=X.letters(),miss=[];for(const c of m.word.k){const i=b.indexOf(c);if(i<0)miss.push(c);else b.splice(i,1)}if(miss.length){S.log=`ことばの扉「${m.word.k[0]}◯」。合うダコカを持っていると開く(ほしい文字: ${miss.join('・')})`;Snd.se('tap');return draw()}}
  if(left()<=0){S.log='歩数がない。働いた1分が、1歩になります';return draw()}
  S.an={t:now,p:S.p,f:new Map(m.foes.map(f=>[f,f.i])),ch:S.ch?S.ch.i:null,jump};r.used.n++;S.turn++;S.trail.push({i:S.p,t:now});if(S.trail.length>7)S.trail.shift();S.p=t;run.hpr=Math.min(1,run.hpr+.015);see();S.log='';
  Snd.se('step',{r:m.z[t]==='I'?1.3:m.z[t]==='L'?1.15:S.turn%2?1:1.06});if(jump)Stage.tone(420,.18,.05,'triangle',900);
  if(m.k[t]==='d'){m.k[t]='D';S.log=m.word&&X.letters?`ことば「${m.word.w}」で、扉がひらいた！`:'扉が、ひらいた';S.pops.push({i:t,s:'ひらいた！',c:'#ff8ad8',t:now});Snd.se('open')}
  // 流れる床: 終わりまで運ばれる(歩ける数は使わない)
  let ride=0;while(AR[m.k[S.p]]&&ride<40){const s=AR[m.k[S.p]],n=S.p+s;if(n<0||n>=W*H||m.g[n]||(s===1||s===-1)&&Math.floor(n/W)!==Math.floor(S.p/W))break;S.p=n;ride++;see()}
  if(ride){S.an.far=true;S.an.d=140+ride*70;S.log='流れる床に乗った。運ばれる間は、歩数がへらない';Stage.tone(330,.12+ride*.06,.04,'triangle',880)}
  // ワープ: もう片方の輪へ
  if(m.k[S.p]==='w'&&m.warps.length>1){S.p=m.warps[(m.warps.indexOf(S.p)+1)%m.warps.length];S.fl=now;see();S.log='ワープした！';Stage.tone(880,.3,.05,'sine',220)}
  const here=S.p;
  // ひろい物。水色=経験値 緑=HP回復 金=ひとつ上の鉱石
  const pk=m.picks.find(o=>o.i===here&&!o.got);if(pk){pk.got=true;let s;if(pk.k==='o'){const xg=Math.round(2*Math.pow(XG,run.f-1)*xm(r)),lv0=r.lv;if(addXp(r,xg,1)){S.fx={a:lv0,b:r.lv,t:0};Snd.se('levelup')}s='経験値 +'+fmt(xg)}else if(pk.k==='q'){run.hpr=Math.min(1,run.hpr+.12);s='HP回復'}else{const o=mkOre(run.f,m.q);o.g++;run.bag.push(o);s=`${o.e}の鉱石(★${o.g})`}S.log='ひろった: '+s;S.pops.push({i:here,s,c:pk.k==='o'?'#8fd0ff':pk.k==='q'?'#b8f5a0':'#ffd66b',t:now});(S.cb=now-(S.cbT||0)<2500?Math.min(5,(S.cb||0)+1):0,S.cbT=now,S.hs=60,S.pf={i:here,t:now},Snd.se(pk.k==='O'?'chest':'item',{r:(pk.k==='o'?1.3:1.1)*Math.pow(2,S.cb/12)}))||Stage.tone(1200,.08,.05,'triangle')}
  const c=m.chests.find(c=>c.i===here&&!c.open);if(c){c.open=true;const q=m.q,k=q();if(k<.42){const o=mkOre(run.f,q);run.bag.push(o);S.log=`宝箱: ${o.e}の鉱石(★${o.g})`}else if(k<.56){const g=mkGear(run.f,q);run.gb.push(g);S.log=`宝箱: ${g.n} を見つけた！`}else if(k<.8&&X.card){gotCard(Monster.loot(run.f,q),'宝箱: ');c.card=1}else if(r.items.length<IMAX){const it='cfma'[Math.floor(q()*4)];r.items.push(it);S.log=`宝箱: 道具「${IT[it].n}」`}else{run.hpr=Math.min(1,run.hpr+.5);S.log='宝箱: コーヒー。道具がいっぱいなので、その場で飲んだ'}c.t=now;S.hs=120;S.pf={i:here,t:now};if(!c.card){S.pops.push({i:here,s:S.log.replace('宝箱: ',''),c:'#ffd66b',t:now});Snd.se('chest')||Stage.tone(880,.1,.06,'triangle')}}
  // わな。ふむまで見えない。ねむりガス=敵だけ3歩動く ワープ床=別の場所へ 落とし穴=鉱石を1個落とす
  const tr=m.traps.find(x=>x.i===here&&!x.on);let ex=0;if(tr){tr.on=true;if(tr.k==='z'){ex=3;S.log='わな: ねむりガス！ うとうとした間に、敵が近づいた'}else if(tr.k==='w'){const bad=new Set([m.stairs,...m.foes.map(f=>f.i),...m.traps.map(x=>x.i),S.ch?S.ch.i:-1]),l=[];m.k.forEach((c,i)=>{if(c==='#'&&!bad.has(i))l.push(i)});if(l.length){S.p=l[Math.floor(m.q()*l.length)];S.fl=now;see()}S.log='わな: ワープ床！ 別の場所に飛ばされた'}else{const o=run.bag.pop();S.log=o?`わな: 落とし穴！ ${o.e}の鉱石を落とした`:'わな: 落とし穴！ でも、落とす物がなかった'}S.pops.push({i:S.p,s:'わな！',c:'#ff8a80',t:now});Snd.se('trap')||Stage.tone(180,.25,.08,'square')}
  let hit=m.foes.find(f=>f.i===S.p);
  // 敵は、たて横あわせて2マスまで近づくと気づいて追ってくる。3歩に2歩しか進めないので、はなれれば あきらめて持ち場へ帰る
  for(let n=0;n<=ex&&!hit&&!(S.ch&&S.ch.i===S.p);n++){if(n)S.turn++;if(S.frz>0){S.frz--;continue}const d=bfs(m.g,S.p,m.nf),occ=new Set(m.foes.map(f=>f.i)),px=S.p%W,py=Math.floor(S.p/W);
   for(const f of m.foes){if(f.lord)continue;const md=Math.abs(f.i%W-px)+Math.abs(Math.floor(f.i/W)-py);
    if(md<=2&&d[f.i]>=0){if(!f.al){S.al=now;S.pops.push({i:f.i,s:'気づかれた！',c:'#ff6a5e',t:now});Snd.se('alert')||Stage.tone(700,.12,.06,'square')}f.al=4}else if(f.al>0)f.al--;
    if(f.slow?S.turn%2:S.turn%3===0)continue;let to;
    if(f.al>0)to=nb(f.i).filter(j=>d[j]>=0&&d[j]<d[f.i]&&(!occ.has(j)||j===S.p))[0];
    else if(f.i!==f.h){if(!f.dh)f.dh=bfs(m.g,f.h,m.nf);to=nb(f.i).filter(j=>f.dh[j]>=0&&f.dh[j]<f.dh[f.i]&&!occ.has(j)&&j!==S.p)[0]}
    if(to!=null){occ.delete(f.i);f.i=to;occ.add(to)}if(f.i===S.p)hit=hit||f}
   if(!X.stopped){const dc=bfs(m.g,S.p),T=chaseAt();if(!S.ch&&S.turn===T-3)S.log=(S.log?S.log+' ':'')+'…遠くで、時計の音がする';if(!S.ch&&S.turn>=T){S.ch={i:dc[m.start]>3?m.start:dc.reduce((mm,v,i)=>v>dc[mm]?i:mm,S.p)};S.log=(S.log?S.log+' ':'')+'シメキリが追ってきた！ 階段へ急げ';Snd.se('chase')||Stage.tone(110,.5,.09,'sawtooth')}else if(S.ch&&(X.fast||S.turn%3)){const n=nb(S.ch.i).filter(j=>dc[j]>=0&&dc[j]<dc[S.ch.i])[0];if(n!=null)S.ch.i=n}}}
  X.save();if(S.ch&&S.ch.i===S.p)return fight({ei:4},true);if(hit)return fight(hit,false);if(S.p===m.stairs)S.ask='stairs';draw()}
 // 地図をタップした場所まで、1歩ずつ歩く。歩いている間にタップすると、歩数を使わずに止まる。住人をタップすると、となりまで行って話す
 let gt=0;
 function goTo(x,y){if(!S||S.ask||S.busy||Story.on)return;const m=S.m,now=performance.now();
  if(S.go){S.go=null;clearTimeout(gt);S.sf=now;Snd.se('tap');return}
  const px=S.p%W,py=Math.floor(S.p/W),ti=x<0||y<0||x>=W||y>=H?-1:y*W+x,one=()=>{const dx=x-px,dy=y-py;if(m.k[S.p]==='j'&&(dx||dy))Math.abs(dx)>=Math.abs(dy)?step(Math.sign(dx),0):step(0,Math.sign(dy))}; // 歩けない所のタップは、ジャンプ台の上にいる時だけ動く(押しまちがいで歩数をへらさない)
  if(ti<0||ti===S.p)return;const pr=m.props.find(o=>o.i===ti);let goal=ti;
  if(pr){if(pr.k!=='n')return;const d0=bfs(m.g,S.p);goal=nb(ti).filter(j=>d0[j]>=0).sort((a,b)=>d0[a]-d0[b])[0];if(goal==null)return}else if(m.g[ti])return one();
  const no=new Uint8Array(W*H);for(const w of m.warps)if(w!==goal)no[w]=1;const d=bfs(m.g,goal,no);if(d[S.p]<0)return one();
  const path=[];for(let c=S.p;c!==goal;){c=nb(c).filter(j=>d[j]>=0&&d[j]<d[c])[0];path.push(c)}
  const me=S.go={to:ti,s:S,d,path},al=()=>S.m.foes.filter(f=>f.al>0).length;clearTimeout(gt);let ld=0,run=0;
  const tick=()=>{if(S!==me.s||S.go!==me||S.ask||S.busy||Story.on)return;const p=S.p;
   if(p===goal){S.go=null;if(pr)step(ti%W-p%W,Math.floor(ti/W)-Math.floor(p/W));return}
   const j=nb(p).filter(j=>d[j]>=0&&d[j]<d[p])[0];if(j==null){S.go=null;return}const a0=al(),dir=j-p;run=dir===ld?run+1:0;ld=dir;S.hs=0;
   step(j%W-p%W,Math.floor(j/W)-Math.floor(p/W));if(S!==me.s||S.go!==me)return;
   if(S.p===p||S.ask||S.busy||d[S.p]<0||al()>a0||S.p===goal&&!pr){S.go=null;return}
   // 直線は速く、曲がり角はゆっくり。拾った時は、一瞬止まる
   gt=setTimeout(tick,(S.an&&S.an.d?S.an.d+40:run>=2?115:165)+(S.hs||0))};tick()}
 // ダコカを手に入れる(宝箱・主・売店)。ダコカ帳がいっぱいなら、経験値になる
 const cardS=c=>`「${c.ch}」${c.type}${Monster.RAR[c.r].s}`;
 function gotCard(c,head){const res=X.card?X.card(c):{full:true},now=performance.now();if(res.full){const xg=Math.round(20*Math.pow(XG,X.rpg.run.f-1)*(1+c.r*2));addXp(X.rpg,xg);S.log=`${head}ダコカ${cardS(c)}。ダコカ帳がいっぱいなので、経験値にした`}else S.log=`${head}ダコカ${cardS(c)}${res.nw?' はっけん！':''}`;S.pops.push({i:S.p,s:(res.nw?'はっけん！ ':'')+'ダコカ'+cardS(c),c:['#ffffff','#8fc8ff','#ffd66b','#ff9ae0'][c.r],t:now});S.pf={i:S.p,t:now};Snd.se(c.r>1?'levelup':'chest')}
 // 売店。コインでダコカを買う。鉱石2個との交換もできる
 const PRICE=[60,200,800,4000];
 function shopHtml(){const sh=S.shop.shop,r=X.rpg,ores=r.run.bag.length+r.ores.length;return`<div class="box center"><h3>売店</h3><p>コイン ${X.coin().toLocaleString()}(1時間ぶんの稼ぎが、100コインになります)</p><div class="shp">${sh.map((o,i)=>`<button class="sub" data-b="${i}" ${o.sold?'disabled':''}><b class="kn">${o.c.ch}</b><span>${Monster.ico(o.c.type)} ${o.c.type} ${Monster.RAR[o.c.r].s}</span><small>${o.sold?'売り切れ':o.p.toLocaleString()+'コイン'}</small></button>`).join('')}</div><div class="grid"><button class="sub" id="sO" ${ores<2?'disabled':''}>鉱石2個と交換(いま${ores}個)</button><button id="sX">とじる</button></div></div>`}
 function shopBind(el){const sh=S.shop.shop,r=X.rpg,re=()=>{X.save();el.dataset.dk='';draw()};el.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const o=sh[+b.dataset.b];if(o.sold)return;if(!X.pay(o.p)){S.log='コインがたりない。働くと、たまります';return re()}o.sold=true;gotCard(o.c,'買った: ');re()});
  const so=el.querySelector('#sO');if(so)so.onclick=()=>{for(let n=0;n<2;n++){if(r.run.bag.length)r.run.bag.pop();else r.ores.pop()}gotCard(Monster.loot(r.run.f,S.m.q),'交換した: ');re()};el.querySelector('#sX').onclick=()=>{S.ask=null;S.shop=null;S.log='';re()}}
 function use(i){if(!S||S.ask||S.busy)return;const r=X.rpg,run=r.run,k=r.items[i];if(!k)return;
  if(k==='c'){if(run.hpr>=1){S.log='HPは満タンです';return draw()}run.hpr=Math.min(1,run.hpr+.5);S.log='コーヒーを飲んだ。HPが回復した'}
  else if(k==='f'){S.frz=5;S.log='ふせんを貼った。敵が5歩ぶん止まる'}
  else if(k==='m'){for(let j=0;j<W*H;j++)S.seen.add(j);for(const t of S.m.traps)t.see=true;S.log='見取り図を広げた。階段とわなの場所がわかった'}
  else{if(X.stopped){S.log='シメキリは、もう追ってきません';return draw()}S.ch=null;S.turn=0;S.log='有給届を出した。シメキリは、しばらく来ない'}
  r.items.splice(i,1);S.pops.push({i:S.p,s:IT[k].n,c:'#b8f5a0',t:performance.now()});Snd.se('item')||Stage.tone(990,.12,.06,'triangle');X.save();draw()}
 // 主の絵の番号(ランクごとに8人を順番に)
 const LI=()=>(Math.ceil(X.rpg.run.f/RK)-1)%8;
 // ダンジョンの敵の絵の番号: 敵の型(0〜3)ごとに3体いて、景色で入れかわる
 const ZI=ei=>ei*3+Math.max(0,TH.indexOf(thm()))%3;
 function fight(f,boss){const r=X.rpg,run=r.run,st=foeAt(run.f,f.ei,boss?1:f.lord?2:0),p=power(r,X.hall),nm=f.lord?Story.lord(Math.ceil(run.f/RK))||`${thm().n}の主`:(!boss&&f.ei<4&&Monster.art.has('z0')?Monster.ZAKO[ZI(f.ei)]:Monster.ENEMY[f.ei].name);S.busy=true;draw();
  const go=()=>X.duel({li:f.lord?LI():-1,zi:!boss&&!f.lord&&f.ei<4?ZI(f.ei):-1,ei:f.ei,name:`${nm} Lv${run.f}`,pw:p.pw,hm:p.hm,foe:{hp:st.hp,atk:st.atk},hp0:run.hpr},res=>{S.busy=false;if(!res.win&&X.care&&X.care.love>=3&&!run.gd&&!run.it){run.gd=1;run.hpr=.3;S.frz=4;S.log=`${X.care.name}がかばった！ HP3割で立ち上がった。敵は4歩ぶん止まる`;X.save();return X.redraw()}if(!res.win){const n=run.bag.length+run.gb.length,it=run.it,ff=fall(r);S=null;X.save();return X.exit(`${it?'装備の中':`ランク${Math.ceil(ff/RK)}`}で倒れた…。${it?'きたえた分は残ります。':''}${n?`拾った${n}個を落とした。`:''}レベルと、持ち帰った物は残っています`)}
   run.hpr=Math.max(.05,res.hpr);const lv0=r.lv,rk=res.rank||'B',xg=Math.round(st.xp*(rk==='S'?1.5:rk==='A'?1.2:1)*xm(r)),up=addXp(r,xg,1);let got='';if(boss){const g=mkGear(run.f+2,S.m.q);run.gb.push(g);got=` ${g.n} を落とした！`;S.ch=null;S.turn=-9999}else{S.m.foes=S.m.foes.filter(x=>x!==f);if(f.lord){const g=mkGear(run.f+4,S.m.q);run.gb.push(g);got=` ${g.n} を落とした！`;if(X.card){const cd=Monster.loot(run.f+5,S.m.q,1),rs=X.card(cd);got+=rs.full?'':` ダコカ${cardS(cd)}も落とした！${rs.nw?' はっけん！':''}`}}else if(rk==='S'||S.m.q()<.5){const o=mkOre(run.f,S.m.q);run.bag.push(o);got=` ${o.e}の鉱石を落とした`}}
   if(up){S.fx={a:lv0,b:r.lv,t:0};Snd.se('levelup')}S.pops.push({i:S.p,s:'経験値 +'+fmt(xg),c:'#8fd0ff',t:performance.now()+300});if(res.maxd>r.top.d){r.top.d=res.maxd;got+=` 最大ダメージ更新 ${fmt(res.maxd)}！`}S.log=`${nm}を倒した！ 評価${rk} 経験値+${fmt(xg)}${up?` レベル${lv0.toLocaleString()}→${r.lv.toLocaleString()}`:''}${got}`;X.save();if(S.p===S.m.stairs)S.ask='stairs';X.redraw()});
  if(f.lord)Story.at(r,Math.ceil(run.f/RK),'p',()=>{X.save();go()});else if(boss&&X.zoom)setTimeout(go,60);else go()}
 function stairs(next){const r=X.rpg,run=r.run,tgr=run.it&&tg(r);S.ask=null;if(tgr){tgr.lv=Math.min(GLV,(tgr.lv||0)+1);run.n++;Snd.se('levelup')||Stage.tone(1047,.2,.07,'triangle')}
  if(next)Snd.se('stairs');if(next&&run.it){run.f++;floor();S.f=run.f;if(tgr){S.log=`${tgr.n} が強くなった！ +${tgr.lv}`;S.pops.push({i:S.p,s:`${tgr.n} +${tgr.lv}`,c:'#ffd66b',t:performance.now()})}X.save();return draw()}
  if(next&&run.f%RK===0)next=false;
  if(next){const nb=run.f>r.best&&r.best>0;run.f++;r.best=Math.max(r.best,run.f-1);floor();S.f=run.f;if(nb)S.log+=' ・ 最深記録を更新！';X.save();return draw()}const rk=Math.ceil(run.f/RK),clear=!run.it&&run.f%RK===0,first=clear&&r.clr<rk;let bonus='';if(clear){r.clr=Math.max(r.clr,rk);if(first){const g=mkGear(run.f+6,S.m.q);run.gb.push(g);bonus=` 初クリアのごほうび: ${g.n}！ ランク${rk+1}が開いた`}Snd.se('levelup')||Stage.tone(1319,.4,.08,'triangle')}const b=bank(r);S=null;X.save();note=`${tgr?`「${tgr.n}」を ${b.n}段きたえた(+${tgr.lv})！`:clear?`ランク${rk} クリア！${bonus}`:`ランク${rk}の${(b.f-1)%RK+1}階から帰ってきた。`} 鉱石${b.ores}個${b.gears?`・装備${b.gears}個`:''}を持ち帰った${b.over?`(持ちきれない${b.over}個は経験値にした)`:''}`;first?Story.at(r,rk,'a',()=>{X.save();X.exit('','gear')}):X.exit('','gear')}
 // 景色は10階ごとに変わる。fl=床 wt=壁の上 wf=壁の面 lt=明かりの色
 const TH=[{n:'編集室',fl:['#54493b','#4b4135'],wt:'#3b4266',wf:'#23273f',lt:'255,214,140',bg:'#0b0c14'},
  {n:'屋上',fl:['#cfd8e6','#c2cddc'],wt:'#f2f6fb',wf:'#9fb4cc',lt:'255,255,255',bg:'#7ec4ff',dk:.16},
  {n:'倉庫',fl:['#50545c','#484c54'],wt:'#8a6844',wf:'#523c26',lt:'255,236,200',bg:'#0c0c0e'},
  {n:'社員食堂',fl:['#f1e2c4','#e8d7b4'],wt:'#ff9d5c',wf:'#c66a34',lt:'255,244,210',bg:'#6a4426',dk:.2},
  {n:'サーバー室',fl:['#263446','#212d3d'],wt:'#1f6a78',wf:'#103c46',lt:'120,230,255',bg:'#060c12'},
  {n:'中庭',fl:['#9ed36a','#92c95f'],wt:'#3f9a4c',wf:'#2a6e38',lt:'255,255,210',bg:'#2f7a44',dk:.18},
  {n:'電脳空間',fl:['#2d2262','#261c54'],wt:'#7658ee',wf:'#3c2c98',lt:'255,140,240',bg:'#0a0618'},
  {n:'社員旅行の海',fl:['#f3e3b0','#ecd9a0'],wt:'#39c0d8',wf:'#1f8fb0',lt:'255,255,240',bg:'#2aa9cf',dk:.14}],RK=5,theme=f=>TH[Math.floor((f-1)/RK)%TH.length]; // 景色はランク(5階)ごとに変わる。暗い所と明るい所が交互
 const TI={n:'道具の中',fl:['#5c4a1c','#524218'],wt:'#c79a2a',wf:'#7a5a12',lt:'255,224,130',bg:'#120e04'},thm=()=>X.rpg.run.it?TI:theme(X.rpg.run.f),lab=()=>{const run=X.rpg.run,g=run.it&&tg(X.rpg);return g?`${g.n}の中 ${run.n+1}階`:`ランク${Math.ceil(run.f/RK)} ${theme(run.f).n} ${(run.f-1)%RK+1}/${RK}`},CL=()=>{const run=X.rpg.run;return!run.it&&run.f%RK===0};
 const ease=x=>1-(1-x)*(1-x),calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,hash=i=>{let h=Math.imul(i+1,0x9e3779b1);h^=h>>>15;return(h>>>0)/4294967296};
 // 地図を描く。暗い空間に、光る道と島が浮かぶ。相棒を中心にカメラが追い、1歩ごとにすべるように動く
 function paint(cv,now){const t=cv._t,g=cv.getContext('2d'),q=cv._q,T=thm(),m=S.m,cw=t*VW,chh=t*VH,still=calm();g.setTransform(q,0,0,q,0,0);g.imageSmoothingEnabled=false;
  const a=S.an,k=a&&!still?ease(Math.max(0,Math.min(1,(now-a.t)/(a.d||140)))):1,xy=i=>[i%W,Math.floor(i/W)],lerp=(i0,i1,far)=>{const[a0,b0]=xy(i0),[a1,b1]=xy(i1);return!far&&Math.abs(a1-a0)+Math.abs(b1-b0)>2?[a1,b1]:[a0+(a1-a0)*k,b0+(b1-b0)*k]};
  const me=lerp(a?a.p:S.p,S.p,a&&a.far);if(!cam)cam=[...me];cam[0]+=(me[0]-cam[0])*(still?1:.22);cam[1]+=(me[1]-cam[1])*(still?1:.22);
  const ox=cw/2-(cam[0]+.5)*t,oy=chh/2-(cam[1]+.5)*t,P=(x,y)=>[Math.round(ox+x*t),Math.round(oy+y*t)];
  g.fillStyle=T.bg;g.fillRect(0,0,cw,chh);
  // 奥: 下の階の道(うすい板)と、降ってくる光のすじ。カメラより遅く動くので、深さが出る
  for(let n=0;n<6;n++){const w=t*(1.5+hash(n+40)*3),h=t*(.5+hash(n+50)*.8),sx=((hash(n+60)*cw*2-cam[0]*t*.45)%(cw+w)+cw+w)%(cw+w)-w,sy=((hash(n+70)*chh*2-cam[1]*t*.45)%(chh+h)+chh+h)%(chh+h)-h;g.fillStyle=`rgba(${T.lt},.06)`;g.fillRect(Math.round(sx),Math.round(sy),Math.round(w),Math.round(h))}
  for(let n=0;n<28;n++){const h1=hash(n*7+1),h2=hash(n*13+5),sx=((h1*cw*2-cam[0]*t*.25)%cw+cw)%cw,sy=((h2*chh*2+(still?0:now*(.01+h1*.02))-cam[1]*t*.25)%chh+chh)%chh;g.fillStyle=`rgba(${T.lt},${.08+.14*h2})`;g.fillRect(Math.round(sx),Math.round(sy),2,Math.round(3+h1*9))}
  const x0=Math.max(0,Math.floor(cam[0]-VW/2)-1),x1=Math.min(W-1,Math.ceil(cam[0]+VW/2)+1),y0=Math.max(0,Math.floor(cam[1]-VH/2)-1),y1=Math.min(H-1,Math.ceil(cam[1]+VH/2)+1),vo=i=>i<0||i>=W*H||m.k[i]===' ';
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x,c=m.k[i];if(c===' '||!S.seen.has(i))continue;const[px,py]=P(x,y),zn=m.z[i],U=y===0||vo(i-W),D=y===H-1||vo(i+W),L=x===0||vo(i-1),R=x===W-1||vo(i+1),cx=px+t/2,cy=py+t/2;
   // 下が宙なら、板の厚みを描く
   if(D){const hh=Math.round(t*.3);g.fillStyle=T.wf;g.fillRect(px,py+t,t,hh);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(px,py+t+hh-3,t,3)}
   g.fillStyle=T.fl[(x+y)%2];g.fillRect(px,py,t,t);if(zn==='I'){g.fillStyle='rgba(150,110,255,.3)';g.fillRect(px,py,t,t)}
   if(L&&R||U&&D){g.fillStyle='rgba(255,255,255,.14)';g.fillRect(px,py,t,t)} // 幅1の橋は明るい
   g.fillStyle='rgba(255,255,255,.07)';g.fillRect(px,py,t,1);g.fillRect(px,py,1,t);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(px,py+t-1,t,1);g.fillRect(px+t-1,py,1,t);
   g.fillStyle=`rgba(${T.lt},.26)`;if(U)g.fillRect(px,py,t,2);if(L)g.fillRect(px,py,2,t);if(R)g.fillRect(px+t-2,py,2,t);
   // 目印は金色のふち
   if(zn==='L'){g.fillStyle='#ffc94a';if(U||m.z[i-W]!=='L')g.fillRect(px,py,t,2);if(D||m.z[i+W]!=='L')g.fillRect(px,py+t-2,t,2);if(L||m.z[i-1]!=='L')g.fillRect(px,py,2,t);if(R||m.z[i+1]!=='L')g.fillRect(px+t-2,py,2,t)}
   if(AR[c]){const dv=c==='>'?[1,0]:c==='<'?[-1,0]:c==='v'?[0,1]:[0,-1],ph=still?.5:now/420%1,s=t*.2;g.fillStyle='#1c8f63';g.fillRect(px+1,py+1,t-2,t-2);g.save();g.beginPath();g.rect(px,py,t,t);g.clip();g.strokeStyle='#b6ffd9';g.lineWidth=Math.max(2,t*.07);g.beginPath();for(const o of[ph-1,ph-.5,ph]){const ax=cx+dv[0]*o*t,ay=cy+dv[1]*o*t;g.moveTo(ax-dv[0]*s+dv[1]*s,ay-dv[1]*s+dv[0]*s);g.lineTo(ax+dv[0]*s,ay+dv[1]*s);g.lineTo(ax-dv[0]*s-dv[1]*s,ay-dv[1]*s-dv[0]*s)}g.stroke();g.restore()}
   else if(c==='w'){const an=still?0:now/500;g.fillStyle='rgba(150,90,255,.4)';g.beginPath();g.arc(cx,cy,t*.38,0,7);g.fill();g.strokeStyle='#d9c2ff';g.lineWidth=Math.max(2,t*.07);g.beginPath();g.arc(cx,cy,t*.28,an,an+4.2);g.stroke();g.beginPath();g.arc(cx,cy,t*.14,-an,-an+3);g.stroke()}
   else if(c==='j'){const up=still?0:Math.abs(Math.sin(now/260))*t*.08;g.fillStyle='rgba(0,0,0,.25)';g.fillRect(px+t*.22,py+t*.78,t*.56,t*.06);g.fillStyle='#ffd24a';g.beginPath();g.moveTo(cx,py+t*.2-up);g.lineTo(px+t*.78,py+t*.74-up);g.lineTo(px+t*.22,py+t*.74-up);g.closePath();g.fill()}
   else if(c==='d'||c==='D'){g.strokeStyle=c==='d'?'#ff5ad1':'rgba(255,90,209,.4)';g.lineWidth=3;g.strokeRect(px+3,py+3,t-6,t-6);if(c==='d'){g.fillStyle='rgba(40,10,40,.75)';g.fillRect(px+5,py+5,t-10,t-10);g.fillStyle='#ff8ad8';g.font=`800 ${Math.round(t*.42)}px sans-serif`;g.textAlign='center';g.font=`800 ${Math.round(t*(m.word?.3:.42))}px sans-serif`;g.fillText(m.word?m.word.k[0]+'◯':'？',cx,py+t*.64)}}}
  // 敵が気づく範囲(たて横あわせて2マス)を、うすい赤で見せる
  {const dz=new Set();for(const f of m.foes){if(f.lord||!S.seen.has(f.i))continue;const fx=f.i%W,fy=Math.floor(f.i/W);for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++){const u=fx+c,v=fy+b;if(Math.abs(c)+Math.abs(b)<=2&&u>=0&&v>=0&&u<W&&v<H&&!m.g[v*W+u])dz.add(v*W+u)}}S.dz=dz;g.fillStyle=`rgba(255,70,60,${still?.15:.11+.06*Math.sin(now/160)})`;for(const i of dz){const[px,py]=P(i%W,Math.floor(i/W));g.fillRect(px,py,t,t)}}
  // 歩いた所に、光の跡が残る
  for(const o of S.trail){const u=(now-o.t)/1600;if(u>=1||o.i===S.p)continue;const[x,y]=xy(o.i),[px,py]=P(x,y);g.fillStyle=`rgba(${T.lt},${.3*(1-u)})`;g.fillRect(px+Math.round(t*.32),py+Math.round(t*.32),Math.round(t*.36),Math.round(t*.36))}
  const bob=i=>still?0:Math.round(Math.sin(now/300+i)*2),spr=(svg,x,y,kk=1,dy=0)=>{const[px,py]=P(x,y),c=Stage.sprite(svg,.3).c,w=Math.round(t*kk);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(px+t/2,py+t*.9,w*.34,w*.1,0,0,7);g.fill();g.drawImage(c,Math.round(px+(t-w)/2),Math.round(py+t-w+dy),w,w)};
  // 置き物(モニター・リール・目印)と住人
  for(const o of m.props){if(!S.seen.has(o.i))continue;const[x,y]=xy(o.i),[px,py]=P(x,y),cx=px+t/2,fk=still?.8:.6+.4*Math.sin(now/300+o.i);
   if(o.k==='m'){g.fillStyle='#10131f';g.fillRect(px+t*.14,py+t*.12,t*.72,t*.5);g.fillStyle=`rgba(${T.lt},${fk})`;g.fillRect(px+t*.2,py+t*.18,t*.6,t*.38);g.fillStyle='#10131f';g.fillRect(px+t*.44,py+t*.62,t*.12,t*.14);g.fillRect(px+t*.3,py+t*.76,t*.4,t*.08)}
   else if(o.k==='r'){const an=still?0:now/700+o.i,cy=py+t*.5;g.fillStyle='#20232e';g.beginPath();g.arc(cx,cy,t*.36,0,7);g.fill();g.strokeStyle=`rgba(${T.lt},.9)`;g.lineWidth=2;g.beginPath();for(let n=0;n<3;n++){const aa=an+n*2.094;g.moveTo(cx,cy);g.lineTo(cx+Math.cos(aa)*t*.3,cy+Math.sin(aa)*t*.3)}g.stroke();g.fillStyle=`rgb(${T.lt})`;g.beginPath();g.arc(cx,cy,t*.07,0,7);g.fill()}
   else if(o.k==='R'){const cy=py+t*.3,an=still?0:now/900,gl=g.createRadialGradient(cx,cy,0,cx,cy,t*1.3);gl.addColorStop(0,`rgba(255,201,74,${.3*fk})`);gl.addColorStop(1,'rgba(255,201,74,0)');g.fillStyle=gl;g.fillRect(px-t,py-t,t*3,t*3);g.fillStyle='#14121c';g.beginPath();g.arc(cx,cy,t*.6,0,7);g.fill();g.strokeStyle='#ffc94a';g.lineWidth=3;g.stroke();g.fillStyle='#e8ecff';for(let n=0;n<4;n++){g.beginPath();g.arc(cx+Math.cos(an+n*1.571)*t*.3,cy+Math.sin(an+n*1.571)*t*.3,t*.08,0,7);g.fill()}}
   else{const by=bob(o.i);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(cx,py+t*.9,t*.26,t*.08,0,0,7);g.fill();g.fillStyle='#e8ecff';g.fillRect(px+t*.28,py+t*.3+by,t*.44,t*.5);g.fillStyle='#5fd3ff';g.fillRect(px+t*.34,py+t*.4+by,t*.32,t*.16);g.fillStyle='#10131f';g.fillRect(px+t*.4,py+t*.44+by,t*.06,t*.08);g.fillRect(px+t*.54,py+t*.44+by,t*.06,t*.08);g.fillStyle='#ffd24a';g.fillRect(px+t*.47,py+t*.16+by,t*.06,t*.14);g.fillStyle='#ffffff';g.fillRect(px+t*.56,py-t*.22+by,t*.52,t*.3);g.fillRect(px+t*.62,py+t*.06+by,t*.1,t*.08);g.fillStyle=o.shop?'#e0a800':'#10131f';for(let n=0;n<3;n++)g.fillRect(px+t*(.66+n*.13),py-t*.1+by,t*.07,t*.07)}}
  // ひろい物(光る玉)
  for(const o of m.picks){if(o.got||!S.seen.has(o.i))continue;const[x,y]=xy(o.i),[px,py]=P(x,y),cx=px+t/2,cy=py+t*.52+bob(o.i),col=o.k==='o'?'95,211,255':o.k==='q'?'142,240,138':'255,210,74',rr=t*(o.k==='O'?.17:.12),gl=g.createRadialGradient(cx,cy,0,cx,cy,rr*3);gl.addColorStop(0,`rgba(${col},.5)`);gl.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gl;g.fillRect(cx-rr*3,cy-rr*3,rr*6,rr*6);g.fillStyle=`rgb(${col})`;g.beginPath();g.arc(cx,cy,rr,0,7);g.fill();g.fillStyle='rgba(255,255,255,.8)';g.fillRect(Math.round(cx-rr*.5),Math.round(cy-rr*.5),2,2)}
  // 階段。光の柱が立つので、遠くからでも目的地がわかる
  {const[x,y]=xy(m.stairs),[px,py]=P(x,y),bh=t*2.4,bm=g.createLinearGradient(0,py+t-bh,0,py+t);if(S.seen.has(m.stairs))for(let n=0;n<4;n++){g.fillStyle=['#16100c','#35281d','#58432f','#7d6247'][n];g.fillRect(px+4+n*(t-8)/4,py+6+n*3,(t-8)/4+1,t-12-n*3)}bm.addColorStop(0,'rgba(255,255,255,0)');bm.addColorStop(1,`rgba(255,255,255,${still?.3:.24+.1*Math.sin(now/500)})`);g.fillStyle=bm;g.fillRect(px+t*.2,py+t-bh,t*.6,bh)}
  for(const tr of S.m.traps)if((tr.on||tr.see)&&S.seen.has(tr.i)){const[x,y]=xy(tr.i),[px,py]=P(x,y);g.strokeStyle=tr.on?'rgba(255,255,255,.28)':'#ff6a5e';g.lineWidth=2;g.strokeRect(px+t*.24,py+t*.24,t*.52,t*.52);g.beginPath();g.moveTo(px+t*.34,py+t*.34);g.lineTo(px+t*.66,py+t*.66);g.moveTo(px+t*.66,py+t*.34);g.lineTo(px+t*.34,py+t*.66);g.stroke()}
  for(const c of S.m.chests)if(S.seen.has(c.i)){const[x,y]=xy(c.i),[px,py]=P(x,y),up=c.open?(c.t?Math.min(1,(now-c.t)/200):1):0;g.fillStyle='rgba(0,0,0,.28)';g.fillRect(px+t*.16,py+t*.8,t*.68,t*.06);g.fillStyle=c.open?'#6b5a3c':'#d9a21b';g.fillRect(px+t*.2,py+t*.44,t*.6,t*.38);g.fillStyle=c.open?'#4c4030':'#8a5a12';g.fillRect(px+t*.2,py+t*.32-up*t*.14,t*.6,t*.14);if(!c.open){g.fillStyle='#fff3c2';g.fillRect(px+t*.45,py+t*.5,t*.1,t*.14);if(!still&&Math.floor(now/700+c.i)%3===0){g.fillStyle='rgba(255,255,255,.85)';g.fillRect(px+t*.7,py+t*.3,2,2);g.fillRect(px+t*.26,py+t*.38,2,2)}}}
  for(const f of S.m.foes){if(!S.seen.has(f.i))continue;const[x,y]=lerp(a&&a.f.has(f)?a.f.get(f):f.i,f.i);if(f.lord){const[px,py]=P(x,y),r2=g.createRadialGradient(px+t/2,py+t/2,0,px+t/2,py+t/2,t);r2.addColorStop(0,`rgba(255,90,209,${still?.4:.3+.2*Math.sin(now/260)})`);r2.addColorStop(1,'rgba(255,90,209,0)');g.fillStyle=r2;g.fillRect(px-t/2,py-t/2,t*2,t*2)}spr(f.lord?Monster.lord(LI(),f.ei):f.ei<4?Monster.zako(ZI(f.ei),f.ei):Monster.foe(f.ei),x,y,f.lord?1.35:.86,bob(f.ei*3+1));if(f.lord){const[px,py]=P(x,y),cx=px+t/2,cy=py-t*.56+bob(f.ei*3+1);g.fillStyle='#ffd24a';g.beginPath();g.moveTo(cx-t*.2,cy+t*.14);g.lineTo(cx-t*.2,cy-t*.04);g.lineTo(cx-t*.1,cy+t*.05);g.lineTo(cx,cy-t*.1);g.lineTo(cx+t*.1,cy+t*.05);g.lineTo(cx+t*.2,cy-t*.04);g.lineTo(cx+t*.2,cy+t*.14);g.closePath();g.fill();g.fillStyle='#b8860b';g.fillRect(cx-t*.2,cy+t*.1,t*.4,t*.04)}if(S.frz>0){const[px,py]=P(x,y);g.fillStyle='#fff27a';g.fillRect(px+t*.58,py+t*.12,t*.26,t*.22)}}
  for(const f of m.foes)if(f.al>0&&S.seen.has(f.i)){const[x,y]=lerp(a&&a.f.has(f)?a.f.get(f):f.i,f.i),[px,py]=P(x,y);g.font=`900 ${Math.round(t*.5)}px sans-serif`;g.textAlign='center';g.lineWidth=3;g.strokeStyle='#0a0c14';g.strokeText('！',px+t/2,py-t*.05);g.fillStyle='#ff5a4e';g.fillText('！',px+t/2,py-t*.05)}
  if(S.ch){const[x,y]=lerp(a&&a.ch!=null?a.ch:S.ch.i,S.ch.i),[px,py]=P(x,y);g.fillStyle=`rgba(229,72,77,${still?.3:.25+.15*Math.sin(now/160)})`;g.fillRect(px,py,t,t);spr(Monster.foe(4),x,y,1.05,bob(9))}
  spr(X.me(S.face||'f'),me[0],me[1],1,k<1?-Math.round(Math.sin(k*3.14)*(a&&a.jump?t*.7:4)):0);
  {const[px,py]=P(me[0],me[1]),cx=px+t/2,cy=py+t/2,r0=g.createRadialGradient(cx,cy,t*2.2,cx,cy,t*6);r0.addColorStop(0,'rgba(0,0,0,0)');r0.addColorStop(1,`rgba(3,4,10,${T.dk||.6})`);g.fillStyle=r0;g.fillRect(0,0,cw,chh);const r1=g.createRadialGradient(cx,cy,0,cx,cy,t*1.9);r1.addColorStop(0,`rgba(${T.lt},${still?.16:.14+.04*Math.sin(now/230)})`);r1.addColorStop(1,`rgba(${T.lt},0)`);g.fillStyle=r1;g.fillRect(0,0,cw,chh)}
  // 行き先までの道すじと歩数。敵が気づく所は赤、流れる床は緑
  if(S.go){const G=S.go,rest=G.path.filter(c=>G.d[c]<G.d[S.p]);for(const c of rest){const[px,py]=P(c%W,Math.floor(c/W)),r2=Math.max(2,Math.round(t*.09));g.fillStyle=S.dz&&S.dz.has(c)?'rgba(255,90,80,.95)':AR[m.k[c]]?'rgba(140,255,200,.95)':'rgba(255,255,255,.85)';g.fillRect(Math.round(px+t/2-r2),Math.round(py+t/2-r2),r2*2,r2*2)}
   const[x,y]=xy(G.to),[px,py]=P(x,y),pu=still?0:Math.round(Math.sin(now/160)*2);g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=2;g.strokeRect(px+4-pu,py+4-pu,t-8+pu*2,t-8+pu*2);if(rest.length){g.font=`800 ${Math.round(t*.3)}px sans-serif`;g.textAlign='center';g.lineWidth=3;g.strokeStyle='#0a0c14';g.strokeText(rest.length+'歩',px+t/2,py-4);g.fillStyle='#ffffff';g.fillText(rest.length+'歩',px+t/2,py-4)}}
  // 拾った瞬間の光、止まった時の輪、気づかれた時の赤いふち
  if(S.pf){const u=(now-S.pf.t)/240;if(u>=1)S.pf=null;else if(u>=0){const[x,y]=xy(S.pf.i),[px,py]=P(x,y);g.fillStyle=`rgba(255,255,255,${.75*(1-u)})`;g.fillRect(px-u*t*.2,py-u*t*.2,t*(1+u*.4),t*(1+u*.4))}}
  if(S.sf){const u=(now-S.sf)/220;if(u>=1)S.sf=0;else if(u>=0){const[px,py]=P(me[0],me[1]);g.strokeStyle=`rgba(255,255,255,${.9*(1-u)})`;g.lineWidth=3;g.beginPath();g.arc(px+t/2,py+t*.8,t*(.2+u*.4),0,7);g.stroke()}}
  if(S.al){const u=(now-S.al)/450;if(u>=1)S.al=0;else if(u>=0){g.strokeStyle=`rgba(255,60,50,${.75*(1-u)})`;g.lineWidth=16;g.strokeRect(0,0,cw,chh)}}
  if(S.fl){const u=(now-S.fl)/320;if(u>=1)S.fl=0;else{g.fillStyle=`rgba(220,200,255,${.6*(1-u)})`;g.fillRect(0,0,cw,chh)}}
  // 拾った物や経験値が、その場に浮かぶ
  g.textAlign='center';g.font=`800 ${Math.round(t*.28)}px sans-serif`;g.lineWidth=3;g.lineJoin='round';S.pops=S.pops.filter(o=>now-o.t<1300);for(const o of S.pops){const u=(now-o.t)/1300;if(u<0)continue;g.font=`800 ${Math.round(t*.28*(1+.35*Math.max(0,1-u*9)))}px sans-serif`;const[x,y]=xy(o.i),[px,py]=P(x,y),tx=Math.max(60,Math.min(cw-60,px+t/2));g.globalAlpha=1-u*u;g.strokeStyle='#0a0c14';g.strokeText(o.s,tx,py-u*t*.7);g.fillStyle=o.c;g.fillText(o.s,tx,py-u*t*.7)}g.globalAlpha=1;
  // 階数と、右上の全体図
  g.textAlign='left';g.font='800 15px sans-serif';const lb=lab(),lw=g.measureText(lb).width+16;g.fillStyle='rgba(8,10,18,.72)';g.fillRect(8,8,lw,26);g.fillStyle='#ffd66b';g.fillText(lb,16,27);
  {const m=3,mx=cw-W*m-10,my=10;g.fillStyle='rgba(8,10,18,.72)';g.fillRect(mx-4,my-4,W*m+8,H*m+8);for(const i of S.seen){if(S.m.g[i])continue;g.fillStyle=AR[S.m.k[i]]?'rgba(90,230,160,.75)':S.m.k[i]==='w'?'rgba(190,150,255,.9)':'rgba(255,255,255,.36)';g.fillRect(mx+i%W*m,my+Math.floor(i/W)*m,m,m)}const dot=(i,c)=>{g.fillStyle=c;g.fillRect(mx+i%W*m-1,my+Math.floor(i/W)*m-1,m+2,m+2)};if(S.seen.has(S.m.stairs))dot(S.m.stairs,'#ffffff');for(const c of S.m.chests)if(!c.open&&S.seen.has(c.i))dot(c.i,'#ffd24a');for(const f of S.m.foes)if(S.seen.has(f.i))dot(f.i,'#ff6a5e');if(S.ch)dot(S.ch.i,'#ff2a2a');dot(S.p,'#5fd3ff')}
  // レベルが上がった帯。数字がかけ上がる
  if(S.fx){if(!S.fx.t)S.fx.t=now;const u=(now-S.fx.t)/2400;if(u>=1)S.fx=null;else{const e=Math.min(1,u*9),al=u>.82?(1-u)/.18:1,cur=Math.round(S.fx.a+(S.fx.b-S.fx.a)*ease(Math.min(1,u*2.2))),cy=chh*.36;g.globalAlpha=al;g.fillStyle='rgba(10,8,24,.84)';g.fillRect(0,cy-36*e,cw,72*e);g.fillStyle='#ffd66b';g.fillRect(0,cy-36*e-3,cw,3);g.fillRect(0,cy+36*e,cw,3);if(e>=1){g.textAlign='center';g.font='800 13px sans-serif';g.fillStyle='#ffd66b';g.fillText('レベルアップ！',cw/2,cy-13);g.font='900 26px sans-serif';g.fillStyle='#ffffff';g.fillText(`Lv ${S.fx.a.toLocaleString()} → ${cur.toLocaleString()}`,cw/2,cy+19)}g.globalAlpha=1}}}
 function loop(now){const cv=document.getElementById('dC');if(!cv||!S||!X||!X.rpg.run){raf=0;return}paint(cv,now);raf=requestAnimationFrame(loop)}
 function draw(){if(!X)return;const r=X.rpg,run=r.run,el=X.el,p=power(r,X.hall),mx=Math.round(X.hp*p.hm),key=`${run.f}|${S.ask||''}|${!!X.stopped}|${r.items.join('')}|${X.care?X.care.meals():0}|${run.be||0}`;
  // 歩くたびに画面を作り直さない(地図がなめらかに動くように、数字だけ書きかえる)
  if(el.querySelector('#dC')&&el.dataset.dk===key){el.querySelector('#dSt').textContent=`歩数 のこり ${left().toLocaleString()}`;el.querySelector('#dLv').textContent=`Lv${r.lv.toLocaleString()}`;el.querySelector('#dHb').style.width=run.hpr*100+'%';el.querySelector('#dHp').textContent=`HP ${fmt(mx*run.hpr)} / ${fmt(mx)}`;el.querySelector('.dgl').textContent=S.log||'　';return}
  el.dataset.dk=key;el.innerHTML=`<div class="dgF"><div class="dgt"><button class="sub mini" id="dX">‹ もどる</button><b>${run.it?'きたえ中':`ランク${Math.ceil(run.f/RK)} ${(run.f-1)%RK+1}/${RK}`}</b><span id="dSt">歩数 のこり ${left().toLocaleString()}</span></div>
  <div class="dgs"><span id="dLv">Lv${r.lv.toLocaleString()}</span><span class="bar"><i id="dHb" style="width:${run.hpr*100}%;background:#8ed373"></i></span><span id="dHp">HP ${fmt(mx*run.hpr)} / ${fmt(mx)}</span></div>
  <div class="dgc"><canvas data-bgm="${thm().dk?'d2':'d1'}" id="dC" role="img" aria-label="ダンジョンの地図"></canvas></div><p class="dgl" role="status">${H2(S.log||'　')}</p><div class="its">${r.items.map((k,i)=>`<button class="sub mini" data-u="${i}" aria-label="${IT[k].n}: ${IT[k].d}">${IT[k].n}</button>`).join('')||(X.care&&X.care.meals()>0&&(run.be||0)<2?'':'<span>道具なし(宝箱から出ます)</span>')}${X.care&&X.care.meals()>0&&(run.be||0)<2?`<button class="sub mini" id="dBe" aria-label="弁当: HPを半分回復">弁当 ×${Math.min(2-(run.be||0),X.care.meals())}</button>`:''}</div>
  ${S.ask==='shop'?shopHtml():S.ask?`<div class="box center"><h3>${CL()?`ランク${Math.ceil(run.f/RK)} クリア！`:'階段を見つけた'}</h3><p>ふくろ: 鉱石${run.bag.length}個・装備${run.gb.length}個。倒れると、ふくろの中身は落とします${CL()||run.it?'':'。持ち帰ると、このランクは1階からやり直しです'}</p>${!run.it&&run.f%RK===RK-1?`<p>つぎは主の階。手ごたえ: <b class="lj${lordJ(r,X.hall,X.hp,run.f+1)}">${['楽勝','ちょうどいい','きびしい(持ち帰って、装備を強くするのがおすすめ)'][lordJ(r,X.hall,X.hp,run.f+1)]}</b></p>`:''}${run.it?'<p>ここまでで装備が1段強くなります。進むと、もっときたえられます</p>':''}<div class="grid">${CL()?'':'<button id="dN">つぎの階へ</button>'}<button class="sub" id="dB">持ち帰る</button></div></div>`:''}
  <div class="dgb"><button class="sub mini" data-snd aria-pressed="${Snd.on}">${Snd.label()}</button><details><summary>あそび方</summary><p class="note">行きたい場所をタップすると、そこまで歩きます(スワイプで1歩)。歩いている間にタップすると、歩数を使わずに止まります。白い点は道すじ、赤い床は敵が気づく範囲です。吹き出しのある住人は、タップで話せます。働いた1分が1歩になります。敵は、近づくと気づいて追ってきます(はなれると、あきらめます)。宝のそばには番人がいます。緑の床=運ばれる(歩数はへらない)、紫の輪=ワープ、黄色い三角=すきまを飛びこえる。光る玉: 水色=経験値、緑=HP回復、金=鉱石。見えないわなもあります。道具: コーヒー=回復、ふせん=敵を止める、見取り図=地図がわかる、有給届=シメキリを追いはらう。${X.stopped?'請求書を出したので、シメキリは追ってきません':'しばらくいると、シメキリが追ってきます'}</p></details></div></div>`;
  const cv=el.querySelector('#dC'),t=Math.max(24,Math.min(56,Math.floor((cv.parentNode.clientWidth||350)/VW))),q=Math.min(2,devicePixelRatio||1),fr=el.querySelector('.dgF'),bx=el.querySelector('.dgF .box'),av=Math.max(t*5,Math.floor(fr.getBoundingClientRect().bottom-cv.parentNode.getBoundingClientRect().top-(parseFloat(getComputedStyle(fr).paddingBottom)||8)-(bx?bx.offsetHeight+10:0)));VH=av/t;see(); // 地図は、画面の下のはしまで広げる
  cv._t=t;cv._q=q;cv.style.width=t*VW+'px';cv.style.height=av+'px';cv.width=t*VW*q;cv.height=av*q;paint(cv,performance.now());if(!raf)raf=requestAnimationFrame(loop);
  el.querySelector('#dX').onclick=()=>X.exit('');el.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>use(+b.dataset.u));{const be=el.querySelector('#dBe');if(be)be.onclick=()=>{if(!S||S.ask||S.busy)return;if(run.hpr>=1){S.log='HPは満タンです';return draw()}if(X.care.eat()){run.be=(run.be||0)+1;run.hpr=Math.min(1,run.hpr+.5);S.log='弁当を食べた。HPが半分回復した';X.save();draw()}}}el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>step(...b.dataset.m.split(',').map(Number)));const n=el.querySelector('#dN'),bb=el.querySelector('#dB');if(n)n.onclick=()=>stairs(true);if(bb)bb.onclick=()=>stairs(false);if(S.ask==='shop')shopBind(el)
  // 相棒は画面のまん中にいる。まん中より外をタップした方向か、スワイプした方向へ1歩
  let s=null;cv.onpointerdown=e=>s=[e.clientX,e.clientY];cv.onpointerup=e=>{if(!s)return;const dx=e.clientX-s[0],dy=e.clientY-s[1];s=null;if(Math.max(Math.abs(dx),Math.abs(dy))<28){if(!cam)return;const b=cv.getBoundingClientRect(),t=cv._t;return goTo(Math.floor((e.clientX-b.left-(t*VW/2-(cam[0]+.5)*t))/t),Math.floor((e.clientY-b.top-(t*VH/2-(cam[1]+.5)*t))/t))}if(S)S.go=null;Math.abs(dx)>Math.abs(dy)?step(Math.sign(dx),0):step(0,Math.sign(dy))}}
 addEventListener('keydown',e=>{if(Story.on||!S||!X||!document.getElementById('dC')||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();step(...d)}});
 // --- 装備と鉱石の画面

 const RM=v=>v<1000?String(+v.toFixed(1)):fmt(v);
 function gear(x){X=x;const r=X.rpg,el=X.el,p=power(r,X.hall),nx=need(r.lv),grp=new Map();r.ores.forEach((o,i)=>{const k=o.e+o.g;grp.has(k)?grp.get(k).n++:grp.set(k,{...o,i,n:1})});if(!r.gears[pickG])pickG=r.eq.w;
  const col=e=>Monster.COL[e][1],G=(g,i)=>`<button class="gr${i===pickG?' on':''}" data-g="${i}"><span><b>${H2(g.n)}${g.lv?` +${g.lv}`:''}</b>${g.t?' <i class="el" style="background:#c79a2a;color:#111">きたえ中</i>':''}${i===r.eq.w||i===r.eq.a?' <i class="el" style="background:#ffb000;color:#111">装備中</i>':''}<small>${g.k==='w'?'こうげき':'HP'} ${fmt(gp(g)*100)}% ・ 改造 ${g.m}/${SLOT} ${g.seq.map(e=>`<i class="dt" style="background:${col(e)}"></i>`).join('')}${g.rc.map(n=>` 「${n}」`).join('')}</small></span></button>`;
  el.innerHTML=`<div class="dgt"><button class="sub mini" id="dX">‹ もどる</button><b>装備と鉱石</b><span></span></div>${note?`<div class="warn">${H2(note)}</div>`:''}
  ${X.care?`<div class="box"><h3>今日の調子</h3><p>${H2(X.care.today)}</p></div>`:''}<div class="box"><h3>レベル ${r.lv.toLocaleString()}</h3><div class="bar"><i style="width:${Math.min(100,r.xp/nx*100)}%"></i></div><p>次のレベルまで ${fmt(nx-r.xp)} ・ こうげき ${fmt(100*p.pw)} ・ HP ${fmt(X.hp*p.hm)}<br>クリアしたランク ${r.clr} ・ 最大ダメージ ${fmt(r.top.d)} ・ 送り出した子 ${X.hall}体(1体ごとに+10%)<br>生まれ変わり ${r.rb}回 ・ 強さ ×${RM(r.rm)} ・ 経験値 ×${xm(r)}</p><button class="sub full" id="gR" ${r.lv<RBMIN||r.run?'disabled':''}>生まれ変わる${r.lv<RBMIN?`(レベル${RBMIN}から)`:r.run?'(ダンジョンの途中はできません)':` → 強さ ×${RM(r.rm*rbGain(r.lv))}`}</button></div>
  <h2>装備 ${r.gears.length} / ${GMAX}</h2>${r.gears.map(G).join('')}
  <div class="grid" style="margin-top:8px"><button id="gE" ${pickG===r.eq.w||pickG===r.eq.a?'disabled':''}>これを装備する</button><button class="sub" id="gD" ${pickG===r.eq.w||pickG===r.eq.a||r.gears[pickG].t?'disabled':''}>手放す</button><button class="sub full" id="gT" ${r.run?'disabled':''}>この装備をきたえる${r.run?'(ダンジョンの途中はできません)':''}</button></div><p class="note">きたえる: 装備の中のダンジョンに入ります。階段に着くたびに1段(12%)強くなり、倒れても残ります</p>
  <h2>道具 ${r.items.length} / ${IMAX}</h2><p class="note">${r.items.map(k=>`${IT[k].n}(${IT[k].d})`).join('・')||'まだありません。ダンジョンの宝箱から出ます'}</p>
  <h2>鉱石 ${r.ores.length} / ${CAP}</h2><p class="note">選んだ装備に、鉱石を1個入れて改造します。1つの装備に${SLOT}回まで。入れる順番で、特別な合成が起きることがあります(見つけた合成 ${r.rec.length} / ${REC.length}${r.rec.length?': '+r.rec.join('・'):''})</p>
  <div class="ors">${[...grp.values()].map(o=>`<div class="or"><i class="el" style="background:${col(o.e)}">${o.e}</i> ★${o.g} ×${o.n}<button class="sub mini" data-o="${o.i}">改造に使う</button><button class="sub mini dng" data-c="${o.i}">砕く</button></div>`).join('')||'<p class="note">まだありません。ダンジョンの宝箱と敵から手に入ります</p>'}</div>`;note='';
  const re=()=>{X.save();gear(X)};el.querySelector('#gT').onclick=()=>{const m=train(r,pickG,(recRank(r,X.hall,X.hp)-1)*RK+1);if(m.err){note=m.err;return re()}X.save();X.exit('','map')};
  el.querySelector('#gR').onclick=async()=>{const g=rbGain(r.lv);if(!await X.ask(`生まれ変わりますか? レベルが1に戻ります。かわりに、強さが ×${RM(r.rm)} → ×${RM(r.rm*g)} になって、ずっと残ります。経験値も入りやすくなります。装備と鉱石はそのままです`))return;const m=reborn(r);if(m){note=`生まれ変わった！ 強さ ×${RM(m.b)}。おすすめのランクが下がることがあります`;Snd.se('evolve')||Stage.tone(523,.5,.08,'triangle')}re()};el.querySelector('#dX').onclick=()=>X.exit('');el.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{pickG=+b.dataset.g;gear(X)});
  el.querySelector('#gE').onclick=()=>{r.eq[r.gears[pickG].k]=pickG;note='装備しました';re()};el.querySelector('#gD').onclick=async()=>{if(!await X.ask(`「${r.gears[pickG].n}」を手放しますか?`))return;r.gears.splice(pickG,1);if(pickG<r.eq.w)r.eq.w--;if(pickG<r.eq.a)r.eq.a--;pickG=-1;re()};
  el.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const g=r.gears[pickG],m=mod(r,pickG,+b.dataset.o);note=m.err||(m.rc?`合成「${m.rc}」が起きた！ ${g.n} が大きく強くなった`:`${g.n} を改造した(${g.m}/${SLOT})`);if(!m.err)Stage.tone(m.rc?1047:660,.2,.07,'triangle');re()});
  el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const up=crush(r,+b.dataset.c);note=`砕いて経験値にした${up?`。レベル${r.lv}に上がった！`:''}`;re()})}
 return{fresh,clean,fmt,cp,fall,power,foeAt,need,addXp,mod,bank,gen,bfs,mkGear,mkOre,preset,judge,lordJ,recRank,ranks,RK,reborn,train,rbGain,gp,use,IT,enter,gear,redraw:draw,CAP,SLOT,W,H,get floor(){return S},get cam(){return cam}}})();

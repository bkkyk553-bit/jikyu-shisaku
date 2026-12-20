// ダンジョンの地図を、入るたびにランダムに作る(dungeon.js が使う。直す時は ダンジョン地図/mapgen.js と 公開用/mapgen.js を同じにする)
// 決まりは 05_書類/仕様_RPG拡張.md の「ステージ監修」。骨組み→目印→3本の道→部品→検査、の順に作る
// 記号: ' '=宙 #=床 P=スタート S=階段 E=敵 x=宝箱 o=ひろい物 q=食材 O=レア > < v ^=流れる床 w=ワープ j=ジャンプ台 d=ことばの扉 n=住人
//       m r=置き物(歩けない) R=目印の大きな置き物(歩けない)
var MapGen=(()=>{
 const W=22,H=18,SOLID='mrR',ARROW={'>':[1,0],'<':[-1,0],'v':[0,1],'^':[0,-1]};
 const rng=s=>()=>{s=Math.imul(s^s>>>15,0x2c1b3c6d)+0x9e3779b9|0;return((s^s>>>13)>>>0)/4294967296};
 // 左下がスタート、右上が階段の向きで作り、最後に左右・上下をランダムに裏返す
 function raw(seed){const r=rng(seed*7919+13|0),ri=(a,b)=>a+Math.floor(r()*(b-a+1)),yes=p=>r()<p;
  const G=[...Array(H)].map(()=>Array(W).fill(' ')),Z=[...Array(H)].map(()=>Array(W).fill(''));
  const ok=(x,y)=>x>=0&&x<W&&y>=0&&y<H,set=(x,y,k)=>{if(ok(x,y))G[y][x]=k},rect=(x,y,w,h,z)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(ok(i,j)){if(G[j][i]===' ')G[j][i]='#';if(z)Z[j][i]=z}};
  const type=['ring','cross','bridge'][ri(0,2)];
  // スタートの広場(安全。住人がいる)
  const sw=ri(4,5);rect(0,14,sw,3);set(ri(1,2),15,'P');set(0,16,'n');
  // 左の道 → 左上の広場(宝の番人)→ 流れる床の急行
  const cx=ri(0,2);rect(cx,5,2,9);rect(0,4,4,1);rect(0,0,5,4);set(0,0,'x');set(1,1,'E');
  const L=ri(6,8);for(let i=0;i<L;i++)set(5+i,0,'>');rect(5+L,0,17-5-L,1);
  // 階段の広場(階段の前に、最後の宝と番人)
  rect(17,0,5,5);set(ri(19,20),0,'S');set(21,4,'x');set(20,3,'E');set(21,0,'m');
  // 下の広い道 → 幅1の橋 → 右下の広場 → 右の細い道
  rect(sw,15,13-sw,2);set(ri(6,8),15,'o');{const b=ri(8,9);rect(b,17,4,1);set(b,17,'m');set(b+1,17,'q');set(b+3,17,'r')}
  const by=ri(15,16);rect(13,by,3,1);set(14,by,'o');
  rect(16,12,6,5);set(19,14,'E');set(20,13,'q');set(21,16,'w');if(yes(.6))set(16,13,'q');
  const rx=17;rect(rx,5,1,7);
  // はなれ小島(ワープでしか行けない)
  rect(19,7,3,3,'I');set(19,7,'x');set(21,7,'O');set(20,8,'w');
  let west=false,east=false;
  if(type==='ring'){ // 大きな輪と、まんなかの島
   for(let y=4;y<=12;y++)for(let x=6;x<=15;x++)if(!(x>=8&&x<=13&&y>=6&&y<=10)){set(x,y,'#');Z[y][x]='L'}
   for(const[x,y]of[[6,4],[15,4],[6,12],[15,12]])if(yes(.5)){G[y][x]=' ';Z[y][x]=''}
   rect(10,7,2,3,'I');set(10,7,'R');set(11,7,'O');set(8,8,'j');Z[8][8]='L';set(13,8,'j');Z[8][13]='L';set(10,8,'j');set(11,8,'j');
   set(14,7,'E');set(15,6,'q');set(ri(9,12),11,'o');
   rect(6,13,2,2);rect(14,1,1,3);{const v=ri(9,12);set(v,13,'v');set(v,14,'v')}
   {const d=ri(9,10);set(d,3,'d');rect(d-2,2,5,1);set(d-2,2,'m');set(d-1,2,'x');set(d+1,2,'q');set(d+2,2,'r')}
   west=yes(.6);east=yes(.5)}
  if(type==='cross'){ // 十字路と、まんなかの広場
   rect(6,8,10,2,'L');rect(10,5,2,8,'L');rect(8,6,6,5,'L');set(10,8,'R');set(11,8,'O');set(12,7,'E');set(9,10,'q');set(8,6,'o');
   set(10,4,'d');rect(8,3,5,1);set(8,3,'m');set(9,3,'x');set(11,3,'q');set(12,3,'r');
   rect(11,13,1,2);set(10,13,'v');set(10,14,'v');west=east=true}
  if(type==='bridge'){ // 長い橋。まんなかに目印
   rect(6,5,2,7,'L');rect(14,5,2,7,'L');rect(8,8,6,1,'L');rect(10,7,2,3,'L');set(10,7,'R');set(11,7,'O');set(10,9,'x');
   set(15,10,'E');set(15,11,'q');set(6,6,'o');
   rect(6,12,2,3);rect(14,1,1,4);set(6,4,'d');rect(6,3,4,1);set(8,3,'x');set(9,3,'q');
   west=yes(.5);east=yes(.6)}
  if(west)rect(cx+2,8,6-cx-2,yes(.5)?2:1);else{const b=ri(6,10);rect(cx+2,b,2,2);set(cx+3,b,'o')}
  if(east)rect(16,8,1,1);
  return{G,Z,type}}
 // 骨組み2: まんなかの大通り。左のまんなかがスタート、右のまんなかが階段。上は流れる床の急行、下は遠回り、まんなかは番人のいる近道
 function raw2(seed){const r=rng(seed*7919+29|0),ri=(a,b)=>a+Math.floor(r()*(b-a+1)),yes=p=>r()<p;
  const G=[...Array(H)].map(()=>Array(W).fill(' ')),Z=[...Array(H)].map(()=>Array(W).fill(''));
  const ok=(x,y)=>x>=0&&x<W&&y>=0&&y<H,set=(x,y,k)=>{if(ok(x,y))G[y][x]=k},rect=(x,y,w,h,z)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(ok(i,j)){if(G[j][i]===' ')G[j][i]='#';if(z)Z[j][i]=z}};
  const type=yes(.5)?'road':'road-ring';
  rect(0,7,5,4);set(ri(1,2),8,'P');set(0,10,'n');
  // 上: 左上の広場(宝の番人)→ 流れる床 → 右上の広場 → 階段の広場
  rect(3,4,2,3);rect(0,0,5,4);set(0,0,'x');set(1,1,'E');
  const L=ri(7,9);for(let i=0;i<L;i++)set(5+i,0,'>');rect(5+L,0,17-5-L,1);
  rect(17,0,5,4);set(21,0,'m');set(19,2,'q');if(yes(.5))set(18,1,'o');
  rect(19,4,2,2);rect(17,6,5,6);set(ri(19,20),6,'S');set(21,11,'x');set(20,10,'E');
  // 下: 遠回り。左下の広場 → 幅1の橋 → 右下の広場(ワープ)→ 階段の広場
  rect(1,11,2,3);rect(0,14,6,4);set(5,17,'x');set(4,17,'E');set(0,17,'q');
  const by=ri(15,16);rect(6,15,4,2);set(7,15,'o');rect(10,by,3,1);set(11,by,'o');rect(13,15,3,2);if(yes(.5))set(14,16,'r');
  rect(16,13,6,5);set(19,15,'E');set(20,14,'q');set(21,17,'w');rect(17,12,1,1);
  // はなれ小島(ワープでしか行けない)
  rect(9,2,3,1,'I');set(9,2,'x');set(10,2,'w');set(11,2,'O');
  if(type==='road'){ // まんなかの大きな広場
   rect(5,8,2,2);rect(7,5,8,8,'L');for(const[x,y]of[[7,5],[14,5],[7,12],[14,12]])if(yes(.5)){G[y][x]=' ';Z[y][x]=''}
   set(10,8,'R');set(11,8,'O');set(12,9,'E');set(8,6,'x');set(9,11,'q');set(13,6,'o');rect(15,8,2,2);
   set(5,10,'d');rect(5,11,1,2);set(5,11,'x');set(5,12,'q')}
  else{ // まんなかの輪と、ジャンプ台で渡る島
   rect(5,8,1,2);for(let y=4;y<=13;y++)for(let x=6;x<=15;x++)if(!(x>=8&&x<=13&&y>=6&&y<=11)){set(x,y,'#');Z[y][x]='L'}
   rect(10,8,2,2,'I');set(10,8,'R');set(11,8,'O');set(10,9,'j');set(11,9,'j');set(8,9,'j');Z[9][8]='L';set(13,9,'j');Z[9][13]='L';
   set(14,7,'E');set(15,6,'q');set(ri(9,12),12,'o');set(7,5,'x');rect(16,8,1,2)}
  return{G,Z,type}}
 // 検査。door=扉を開けて通れるか safe=敵の気づく範囲(たて横の合計2マス以内)を避けるか belt=流れる床を使うか
 function walk(G,o={}){const at=(x,y)=>y>=0&&y<H&&x>=0&&x<W?G[y][x]:' ',can=(x,y)=>{const k=at(x,y);return k!==' '&&!SOLID.includes(k)&&(o.door||k!=='d')&&(o.belt!==false||!ARROW[k])};
  const foes=[],warps=[];let P,S;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=G[y][x];if(k==='E')foes.push([x,y]);if(k==='w')warps.push([x,y]);if(k==='P')P=[x,y];if(k==='S')S=[x,y]}
  const danger=(x,y)=>o.safe&&foes.some(f=>Math.abs(f[0]-x)+Math.abs(f[1]-y)<=2),dist=new Map(),key=(x,y)=>x+','+y,q=[P];dist.set(key(...P),0);
  while(q.length){const[x,y]=q.shift(),k=at(x,y),d=dist.get(key(x,y)),go=(nx,ny,c=1)=>{if(can(nx,ny)&&!danger(nx,ny)&&(!dist.has(key(nx,ny))||dist.get(key(nx,ny))>d+c)){dist.set(key(nx,ny),d+c);c?q.push([nx,ny]):q.unshift([nx,ny])}};
   if(ARROW[k]){go(x+ARROW[k][0],y+ARROW[k][1],0);continue} // 運ばれる間は、歩ける数を使わない
   for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=at(x+a,y+b);if(ARROW[n]&&ARROW[n][0]===-a&&ARROW[n][1]===-b)continue;go(x+a,y+b);if(k==='j'&&n===' ')go(x+a*2,y+b*2)}
   if(k==='w')for(const w of warps)go(w[0],w[1])}
  return{dist,P,S,key,foes,steps:dist.get(key(...S))}}
 function check(G){const all=walk(G,{door:true}),cells=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(G[y][x]!==' '&&!SOLID.includes(G[y][x]))cells.push([x,y]);
  const lost=cells.filter(c=>!all.dist.has(all.key(...c)));if(lost.length)return{ok:false,why:'行けないマスがある '+lost.slice(0,3).join('|')};
  const fast=walk(G,{safe:true}),slow=walk(G,{safe:true,belt:false});
  if(fast.steps==null)return{ok:false,why:'敵を避けて階段へ行けない'};if(slow.steps==null)return{ok:false,why:'流れる床なしでは階段へ行けない'};
  if(all.foes.some(f=>Math.abs(f[0]-all.P[0])+Math.abs(f[1]-all.P[1])<=4))return{ok:false,why:'スタートのそばに敵'};
  return{ok:true,fast:fast.steps,slow:slow.steps}}
 const FLIP={'>':'<','<':'>'},FLOP={'v':'^','^':'v'};
 function make(seed){for(let t=0;t<40;t++){const s=(seed|0)+t*100003,{G,Z,type}=(rng(s+11)()<.5?raw2:raw)(s),r=rng(s+5);let g=G,z=Z;
   if(r()<.5){g=g.map(a=>[...a].reverse().map(k=>FLIP[k]||k));z=z.map(a=>[...a].reverse())}
   if(r()<.5){g=[...g].reverse().map(a=>a.map(k=>FLOP[k]||k));z=[...z].reverse()}
   const c=check(g);if(c.ok)return{rows:g.map(a=>a.join('')),zone:z,type,seed:s,tries:t+1,...c}}
  throw Error('地図が作れませんでした')}
 return{W,H,make,check,walk}})();
if(typeof module!=='undefined')module.exports=MapGen;

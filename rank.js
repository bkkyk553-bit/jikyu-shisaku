// ランキング(見本)。サーバーには、まだつながない。順位表の見た目を確かめるために、ほかの人は仮のデータで出す
window.Rank=(()=>{
 const IND=['映像・放送','飲食','販売','配達・運送','事務','医療・介護','教育','建設・工場','IT','その他'],N=2400;
 // 順位表にのせる名前は、決まった言葉の組み合わせから選ぶ(案件名や本名を出さない)
 const A=['深夜の','徹夜の','定時の','早番の','遅番の','伝説の','新人の','ねむたい','はらぺこ','ごきげん','几帳面な','のんびり'],B=['編集マン','レジ番','配達員','店長','見習い','職人','番人','夜勤','助っ人','旅人','エース','相棒'];
 let X=null,tab='all',met='f',cache=null;
 const H=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const rnd=s=>()=>(s=Math.imul(s^s>>>15,0x2c1b3c6d)+0x9e3779b9|0,(s>>>0)/4294967296),hs=t=>{let h=7;for(const c of t)h=Math.imul(h,31)+c.charCodeAt(0)|0;return h};
 // 仮の参加者。月ごとに同じ顔ぶれになる
 function others(key){if(cache&&cache.key===key)return cache.l;const q=rnd(hs('rank'+key)),l=[];for(let i=0;i<N;i++){const f=1+Math.floor(-Math.log(1-q()*.9999)*16);l.push({n:A[Math.floor(q()*A.length)]+B[Math.floor(q()*B.length)],i:Math.floor(q()*q()*IND.length),f:Math.floor(f/5),d:15*Math.pow(1.28,f)*(.5+q()*3),s:'r'+i})}cache={key,l};return l}
 // 順位を出す。同じ記録なら、自分は後ろ
 function board(r,key,t,m){const k=r.rk,me={n:A[k.a]+B[k.b],i:k.i,f:r.clr,d:r.top.d,me:true},val=p=>m==='f'?p.f:p.d,pool=[...others(key),me].filter(p=>t==='all'||p.i===k.i).sort((a,b)=>val(b)-val(a)||(a.me?1:b.me?-1:0)),pos=pool.indexOf(me)+1;return{pool,me,pos,pct:Math.max(1,Math.ceil(pos/pool.length*100))}}
 function show(x){X=x;const r=X.rpg,k=r.rk,el=X.el,need=tab==='ind'&&k.i<0,{pool,me,pos,pct}=board(r,X.key,tab,met),bd=pct<=1?['王者','#fff3a0']:pct<=10?['金','#ffd24a']:pct<=30?['銀','#cfd6e4']:['銅','#d79a6a'],
  sc=p=>met==='f'?`ランク ${p.f}`:Dungeon.fmt(p.d),spr=p=>p.me?X.me():Monster.svg(2,'work',Monster.gene(p.s).sp,false,p.s),
  row=i=>{const p=pool[i];return`<div class="rkr${p.me?' me':''}"><b>${(i+1).toLocaleString()}</b><span>${H(p.n)}${p.me?'(あなた)':''}<small>${IND[p.i]||'業種なし'}</small></span><i>${sc(p)}</i></div>`},
  pod=i=>pool[i]?`<div class="p${i+1}">${spr(pool[i])}<b>${i+1}位</b>${H(pool[i].n)}${pool[i].me?'(あなた)':''}<i>${sc(pool[i])}</i></div>`:'<div></div>',rows=[];
  for(let i=3;i<Math.min(20,pool.length);i++)rows.push(row(i));if(pos>20){rows.push('<div class="rkg">…</div>');for(let i=Math.max(20,pos-3);i<Math.min(pool.length,pos+2);i++)rows.push(row(i))}
  const sel=(id,l,v,none)=>`<select id="${id}">${none?`<option value="-1">${none}</option>`:''}${l.map((n,i)=>`<option value="${i}"${i===v?' selected':''}>${n}</option>`).join('')}</select>`;
  el.innerHTML=`<div class="dgt"><button class="sub mini" id="dX">‹ もどる</button><b>ランキング</b><span>毎月1日にリセット</span></div>
  <div class="note">見本のデータです。ほかの人とは、まだつながっていません(アプリにした後につなぎます)</div>
  <div class="rkt"><button class="sub mini${tab==='all'?' on':''}" data-t="all">全体</button><button class="sub mini${tab==='ind'?' on':''}" data-t="ind">同じ業種${k.i>=0?`(${IND[k.i]})`:''}</button></div>
  <div class="rkt"><button class="sub mini${met==='f'?' on':''}" data-m="f">クリアしたランク</button><button class="sub mini${met==='d'?' on':''}" data-m="d">最大ダメージ</button></div>
  ${need?'<div class="box center"><h3>業種をえらぶと、同じ仕事の人と比べられます</h3><p>下の「順位表にのせる名前と業種」でえらんでください</p></div>':`<div class="box rkm"><div>${X.me()}</div><div><b id="rkPos">${pos.toLocaleString()}位</b> / ${pool.length.toLocaleString()}人<br>上位 ${pct}% ・ <i class="rkb" style="background:${bd[1]}">${bd[0]}</i><br>${H(me.n)} ・ ${sc(me)}</div></div>
  <div class="rkp">${pod(1)}${pod(0)}${pod(2)}</div><div class="rkl">${rows.join('')}</div>`}
  <h2>順位表にのせる名前と業種</h2><div class="grid">${sel('rA',A,k.a)}${sel('rB',B,k.b)}</div>${sel('rI',IND,k.i,'業種をえらぶ')}
  <p class="note">のるのは、この名前・相棒の姿・ダンジョンの記録だけです。本名・給料・勤務先・案件名は出ません。働いた時間の順位はありません。上位1%は王者、10%は金、30%は銀、それ以外は銅の印が付きます</p>`;
  el.querySelector('#dX').onclick=()=>X.exit('');el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;show(X)});el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{met=b.dataset.m;show(X)});
  for(const[id,f]of[['rA','a'],['rB','b'],['rI','i']])el.querySelector('#'+id).onchange=e=>{k[f]=+e.target.value;X.save();show(X)}}
 return{show,board,IND,A,B}})();

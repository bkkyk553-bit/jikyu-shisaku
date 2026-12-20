// 給料の見込み・目標・実績・給料日。シフト画面の「給料(月)」「給料(年)」と、カレンダーの ¥ の印
// 金額の計算は index.html の base / pay / rateAt / bill を使う(ここでは新しい計算を作らない)
var Salary=(()=>{
const lastD=(y,m)=>new Date(y,m,0).getDate(),add=(y,m,n)=>{const d=new Date(y,m-1+n,1);return[d.getFullYear(),d.getMonth()+1]},ymk=(y,m)=>`${y}-${p2(m)}`,
 close=(c,y,m)=>`${ymk(y,m)}-${p2(Math.min(c.cut||31,lastD(y,m)))}`,
 // y年m月分 = 締め日がその月にある分
 span=(c,y,m)=>{if(!c.cut)return[ymk(y,m)+'-01',close(c,y,m)];const[a,b,d]=close(c,...add(y,m,-1)).split('-').map(Number);return[ds(new Date(a,b-1,d+1)),close(c,y,m)]},
 payday=(c,y,m)=>{if(c.pd==null)return'';const[a,b]=add(y,m,c.pm),d=new Date(a,b-1,Math.min(c.pd||31,lastD(a,b)));if(c.pw)while(d.getDay()%6===0)d.setDate(d.getDate()+(c.pw==='b'?-1:1));return ds(d)},
 labelOf=(c,d)=>{const[y,m]=d.split('-').map(Number);return d>close(c,y,m)?ymk(...add(y,m,1)):ymk(y,m)},
 start=c=>[...db.shifts.filter(s=>s.c===c.id).map(s=>labelOf(c,s.d)),...Object.keys(db.got).filter(k=>db.got[k][c.id]!=null),ds(new Date()).slice(0,7)].sort()[0],
 gotOf=(c,y,m)=>{const g=db.got[ymk(y,m)];return g&&g[c.id]!=null?g[c.id]:null};
// 1つの勤務先の、ひと月分。sum=見込み done=もう働いた分 take=入金の見込み(請求書を出す所は税と源泉こみ)
function est(c,y,m){const t=Date.now(),today=ds(new Date()),[from,to]=span(c,y,m),L=db.shifts.filter(s=>s.c===c.id&&s.d>=from&&s.d<=to),
 fr=s=>s.f?+(s.d<=today):Math.max(0,Math.min(1,(t-at(s,s.s))/(at(s,s.e)-at(s,s.s)))),end=s=>fr(s)>=1;
 let hr=0,hd=0,b=0,bd=0,x=0,xd=0;for(const s of L){const w=work(s),f=fr(s),e=extra(s);hr+=w;hd+=w*f;x+=e;if(end(s))xd+=e;if(c.unit!=='m'){const v=base(s,c);b+=v;bd+=v*f}}
 if(c.unit==='m'&&(L.length||ymk(y,m)>=start(c))){b=rateAt(c,to);const a=new Date(from+'T00:00').getTime(),z=new Date(to+'T00:00').getTime()+864e5;bd=b*(hr?hd/hr:Math.max(0,Math.min(1,(t-a)/(z-a))))}
 const sum=b+x,B=c.tax!=='no'&&sum?bill(c,[{amount:sum}]):null;
 return{c,y,m,from,to,n:L.length,hr,b,x,sum,done:bd+xd,bill:B,take:B?B.total:Math.round(sum),got:gotOf(c,y,m),day:payday(c,y,m)}}
const rows=(y,m)=>db.clients.map(c=>est(c,y,m)).filter(r=>r.n||r.sum||r.got!=null),
 tot=R=>R.reduce((a,r)=>{a.hr+=r.hr;a.sum+=r.sum;a.done+=r.done;if(r.got!=null){a.got=(a.got||0)+r.got;a.diff+=r.got-r.take}return a},{hr:0,sum:0,done:0,got:null,diff:0}),
 // その月に来る給料日。日にち→[{c,y,m,amt,got}]
 paydays=(Y,M)=>{const o=new Map();if(!db.pref.pd)return o;for(const c of db.clients){if(c.pd==null)continue;for(let k=-3;k<=1;k++){const[y,m]=add(Y,M,k),d=payday(c,y,m);if(!d.startsWith(ymk(Y,M)))continue;const r=est(c,y,m);if(r.take||r.got!=null)o.set(d,(o.get(d)||[]).concat(r))}}return o};
// --- 画面
let view='cal',open=false;
const hT=m=>{m=Math.round(m);return`${Math.floor(m/60)}<small>時間</small>${m%60?`${p2(m%60)}<small>分</small>`:''}`},md=d=>`${+d.slice(5,7)}/${+d.slice(8)}`,sg=v=>(v<0?'−':'+')+yen(Math.abs(v)),
 PEN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg>',
 goalY=()=>db.goal.y||db.goal.m*12;
function ring(T,g){const R=88,L=2*Math.PI*R,a=(v,c,w)=>v>0?`<circle class="${c}" cx="100" cy="100" r="${R}" stroke-dasharray="${Math.min(1,v)*L} ${L}"${w?` ${w}`:''}/>`:'',b=g||T.sum||1,s=T.sum/b,d=T.done/b,
 lap=(v,c)=>{if(v<=1)return'';const f=Math.min(.999,v-1),A=f*2*Math.PI,x=100+R*Math.cos(A),y=100+R*Math.sin(A);return a(f,c)+`<circle class="cap ${c}" cx="${x}" cy="${y}" r="8"/>`};
 return`<svg viewBox="0 0 200 200" aria-hidden="true"><circle class="tr" cx="100" cy="100" r="${R}"/><g transform="rotate(-90 100 100)">${a(s,'r2')}${a(d,'r1')}${d>1?lap(d,'r1'):''}</g></svg>`}
function head(T,g,yr){const p=g?Math.round(T.sum/g*100):0,k=yr?'年':'月',rest=g-T.sum,cur=ds(new Date()),now=yr?Y===+cur.slice(0,4):ymk(Y,M)===cur.slice(0,7);
 return`<div class="slh"><button class="sub mini" data-go="${now?'prev':'now'}">${now?yr?'前の年を見る':'1年前を見る':yr?'今年にもどる':'今月にもどる'}</button><button class="sub mini slg" data-goal="${yr?'y':'m'}">${g?`${k}の目標 <b>${yen(g)}</b>`:`${k}の目標を決める`}${PEN}</button></div>
 <div class="slr" role="img" aria-label="見込み ${yen(T.sum)}、働いた分 ${yen(T.done)}${g?`、目標の${p}%`:''}">${ring(T,g)}<div><small>給料の見込み</small><b${yen(T.sum).length>10?' class="lg"':''}>${yen(T.sum)}</b>${g?`<span>${k}の目標の ${p}%</span>`:''}</div></div>
 <div class="slk"><span><i class="k1"></i>働いた分 <b>${yen(T.done)}</b></span><span><i class="k2"></i>これから <b>${yen(Math.max(0,Math.round(T.sum)-Math.round(T.done)))}</b></span></div>
 <div class="slt"><div><small>勤務時間</small><b>${hT(T.hr)}</b></div><div><small>${!g?`${k}の目標`:rest>0?'目標まで':'目標を達成する見込み'}</small><b>${!g?'—':rest>0?'あと '+yen(rest):sg(-rest)}</b></div></div>`}
const thead=(a,b)=>`<div class="str sth"><span>${a}</span><span>勤務時間</span><span>見込み</span><span>${b}</span></div>`,
 name=c=>`<span class="scn"><i class="dot" style="background:${c.color}"></i>${esc(c.name)}</span>`,
 dif=(v,b)=>`<small class="${v<0?'dn':''}">${b?'入金の':''}見込み${v?`より ${sg(v)}`:'どおり'}</small>`;
function monthHtml(){const R=rows(Y,M),T=tot(R),g=db.goal.m,biz=R.some(r=>r.bill);
 return head(T,g,0)+(R.length?`<button class="sub sld" data-open aria-expanded="${open}">対象期間・内訳を${open?'とじる':'見る'}</button>${open?R.map(r=>`<div class="sli">${name(r.c)}${[['対象期間',`${md(r.from)} 〜 ${md(r.to)}`],['給料日',r.day?dW(r.day):'まだ決めていません'],[r.c.unit==='m'?'月の金額':`${r.n}件の勤務`,yen(r.b)],...(r.x?[['足した金額',sg(r.x)]]:[]),...(r.bill?[...r.bill.rows.slice(1).map(q=>[q[0],yen(q[1]).replace('¥-','−¥')]),['入金の見込み',yen(r.take)]]:[])].map(q=>`<p><span>${q[0]}</span><b>${q[1]}</b></p>`).join('')}</div>`).join('')+'<p class="note">締め日と給料日は、設定の勤務先ごとに決められます。</p>':''}
 <h2>勤務先ごと</h2>${thead('','実績')}${R.map(r=>`<div class="str">${name(r.c)}<span class="n">${hT(r.hr)}</span><span class="n">${yen(r.sum)}</span><button data-got="${r.c.id}" aria-label="${esc(r.c.name)}の実績を入れる">${r.got==null?'未入力':yen(r.got)}${PEN}</button>${r.got==null?'':dif(r.got-r.take,r.bill)}</div>`).join('')}
 <div class="str stz"><span>合計</span><span class="n">${hT(T.hr)}</span><span class="n">${yen(T.sum)}</span><span class="n">${T.got==null?'—':yen(T.got)}</span></div>
 <p class="note">実績は、実際に入った金額を入れる欄です。${biz?'見込みは税別です。請求書を出す勤務先は、消費税と源泉徴収を入れた「入金の見込み」と実績をくらべます。':'見込みは、税金や保険料を引く前の金額です。'}</p>`:'<div class="box center"><p>この月は、まだシフトがありません。カレンダーからシフトを入れると、ここに見込みが出ます。</p></div>')}
function yearHtml(){const A=Array.from({length:12},(_,i)=>rows(Y,i+1)),S=A.map(tot),T=tot(A.flat()),g=goalY(),gm=db.goal.m,top=Math.max(1,...S.map(s=>s.sum),gm),cur=ds(new Date()).slice(0,7),
 by=db.clients.map(c=>({c,...tot(A.flat().filter(r=>r.c===c))})).filter(r=>r.sum||r.hr||r.got!=null);
 return head(T,g,1)+(by.length?`<h2>月ごと</h2><div class="stb12">${gm?`<i class="gl" style="bottom:${22+gm/top*120}px"></i>`:''}${S.map((s,i)=>`<button data-mon="${i+1}" class="${ymk(Y,i+1)===cur?'now':''}" aria-label="${i+1}月 見込み${yen(s.sum)}"><span><i class="k2" style="height:${Math.max(0,s.sum-s.done)/top*120}px"></i><i class="k1" style="height:${Math.max(0,s.done)/top*120}px"></i></span><small>${i+1}</small></button>`).join('')}</div>
 <div class="slk"><span><i class="k1"></i>働いた分</span><span><i class="k2"></i>これから</span>${gm?'<span><i class="kg"></i>月の目標</span>':''}</div>
 <div style="height:12px"></div>${thead('','実績')}${S.map((s,i)=>A[i].length?`<button class="str" data-mon="${i+1}"><span>${i+1}月</span><span class="n">${hT(s.hr)}</span><span class="n">${yen(s.sum)}</span><span class="n">${s.got==null?'—':yen(s.got)}</span></button>`:'').join('')}
 <h2>勤務先ごと</h2>${thead('','実績')}${by.map(r=>`<div class="str">${name(r.c)}<span class="n">${hT(r.hr)}</span><span class="n">${yen(r.sum)}</span><span class="n">${r.got==null?'—':yen(r.got)}</span></div>`).join('')}
 <div class="str stz"><span>合計</span><span class="n">${hT(T.hr)}</span><span class="n">${yen(T.sum)}</span><span class="n">${T.got==null?'—':yen(T.got)}</span></div><p class="note">締め日がその年にある分の合計です。見込みは、税金などを引く前の金額です。</p>`:'<div class="box center"><p>この年は、まだシフトがありません。</p></div>')}
function draw(){for(const b of $('sv').children)b.setAttribute('aria-pressed',b.dataset.v===view);$('svC').hidden=view!=='cal';$('fab').hidden=view!=='cal';$('svP').hidden=view==='cal';$('p1').querySelector('.ml').textContent=view==='y'?`${Y}年`:`${Y}年${M}月`;if(view!=='cal')$('svP').innerHTML=view==='m'?monthHtml():yearHtml()}
// 数字を入れる小さい画面。やめる=undefined 空=null
const num=(title,note,v)=>new Promise(ok=>{const b=document.createElement('div');b.id='ask';b.innerHTML='<div role="dialog" aria-modal="true"><h3></h3><p></p><label>金額(円)<input type="number" min="0" step="1" inputmode="numeric"></label><div class="b"><button class="sub" data-v="">やめる</button><button data-v="1">保存</button></div></div>';b.querySelector('h3').textContent=title;b.querySelector('p').textContent=note;const i=b.querySelector('input');i.value=v==null||!v&&v!==0?'':v;
 const end=s=>{const n=i.value.trim();b.remove();ok(!s?undefined:n===''||!Number.isFinite(+n)||+n<0?null:Math.round(+n))};b.onclick=e=>{const t=e.target.closest('button');if(t)end(t.dataset.v)};i.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)end(1)};document.body.append(b);i.focus();i.select()});
async function click(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.go){const n=new Date();if(d.go==='prev')Y--;else{Y=n.getFullYear();if(view==='m')M=n.getMonth()+1}}
 else if('open'in d)open=!open;
 else if(d.mon){M=+d.mon;view='m';scrollTo(0,0)}
 else if(d.goal){const y=d.goal==='y',v=await num(y?'年の目標':'月の目標',y?'空にすると「月の目標×12」になります。':'毎月同じ目標です。空にすると目標なしになります。',db.goal[d.goal]||null);if(v===undefined)return;db.goal[d.goal]=v||0;store()}
 else if(d.got){const c=C(d.got),k=ymk(Y,M),r=est(c,Y,M),v=await num(`${M}月分の実績`,`${c.name}\n見込み ${yen(r.take)}${r.bill?'(消費税・源泉徴収こみ)':''}\n実際に入った金額を入れてください。空にすると未入力にもどります。`,r.got);if(v===undefined)return;const g=db.got[k]||(db.got[k]={});if(v==null)delete g[c.id];else g[c.id]=v;if(!Object.keys(g).length)delete db.got[k];store()}
 window.draw()}
function mount(){$('sv').onclick=e=>{const b=e.target.closest('[data-v]');if(b){view=b.dataset.v;window.draw();scrollTo(0,0)}};$('svP').onclick=click;
 setInterval(()=>{if(view!=='cal'&&$('p1').classList.contains('on')&&!document.hidden&&!$('ask')&&!$('svP').contains(document.activeElement))draw()},20000)}
return{draw,mount,start,est,rows,tot,paydays,span,payday,get view(){return view},set view(v){view=v}}})();

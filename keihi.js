// 経費(レシート)と、1年のまとめ。確定申告のもとになる数字をそろえる。税金の額は計算しない
// 売上の計算は index.html の items / bill(請求書と同じ)を使う
var Keihi=(()=>{
// 科目は、国税庁の収支内訳書(一般用)の名前と並び
const K=[['shiire','仕入金額','売るための商品・材料'],['kyuryo','給料賃金','人をやとって払った給料'],['gaichu','外注工賃','ほかの人や会社に仕事をたのんだお金'],['genka','減価償却費','高い機材などを、何年かに分けた1年分'],['kashi','貸倒金','もらえなくなった売上など'],['yachin','地代家賃','事務所・仕事場の家賃'],['rishi','利子割引料','仕事のための借り入れの利子'],['sozei','租税公課','事業税・自動車税・印紙税・組合費など(所得税・住民税・国民健康保険・年金は入りません)'],['nizukuri','荷造運賃','荷物の包装と送料'],['suido','水道光熱費','電気・ガス・水道'],['ryohi','旅費交通費','電車・バス・タクシー・宿泊'],['tsushin','通信費','電話・ネット・切手'],['kokoku','広告宣伝費','広告・チラシ・名前入りの品'],['settai','接待交際費','取引先との飲食・お中元・お歳暮'],['hoken','損害保険料','火災保険・自動車保険'],['shuzen','修繕費','機材・車・仕事場の修理'],['shomo','消耗品費','文房具・用紙・ガソリン・10万円未満の道具'],['fukuri','福利厚生費','やとっている人のための費用'],['zappi','雑費','ほかに当てはまらないもの']],
 KN=Object.fromEntries(K.map(k=>[k[0],k])),WAY={cash:'現金',card:'カード',pay:'電子マネー・QR',bank:'振込・引き落とし'},
 // 支払先の名前から、ありそうな科目を先に入れる(あとから変えられる)
 GUESS=[[/タクシー|交通|鉄道|JR|メトロ|Suica|PASMO|ETC|高速|パーキング|駐車|ホテル|航空|ANA|JAL/i,'ryohi'],[/ドコモ|docomo|ソフトバンク|KDDI|楽天モバイル|NTT|郵便|サーバ|光回線/i,'tsushin'],[/ヤマト|佐川|運輸|宅急便/,'nizukuri'],[/電力|ガス|水道/,'suido'],[/ヨドバシ|ビック|ヤマダ|文具|ホームセンター|ガソリン|ENEOS|出光/i,'shomo'],[/保険/,'hoken']];
const isD=d=>/^\d{4}-\d\d-\d\d$/.test(d),
 clean=l=>(Array.isArray(l)?l:[]).filter(x=>x&&/^\w{1,40}$/.test(x.id)&&isD(x.d)).map(x=>({id:x.id,d:x.d,a:Number.isFinite(+x.a)?Math.max(0,Math.min(1e10,Math.round(+x.a))):0,p:String(x.p||'').slice(0,60),k:KN[x.k]?x.k:'',r:Number.isFinite(+x.r)&&x.r!=null?Math.max(0,Math.min(100,Math.round(+x.r))):100,w:WAY[x.w]?x.w:'',m:String(x.m||'').slice(0,200),...(x.f?{f:true}:{})}));
const cost=x=>Math.round(x.a*x.r/100),sum=(l,f)=>l.reduce((a,x)=>a+f(x),0),ymk=(y,m)=>`${y}-${p2(m)}`,inM=(y,m)=>db.ex.filter(x=>x.d.startsWith(ymk(y,m))),byD=(a,b)=>a.d<b.d?1:a.d>b.d?-1:0,today=()=>ds(new Date());
// 1年の売上(個人事業主の勤務先だけ)。sale=税込で源泉徴収を引く前 wh=引かれる源泉徴収
function sales(y){const o=[],nowK=today().slice(0,7);for(const c of db.clients){if(c.kind!=='biz')continue;for(let m=1;m<=12;m++){const k=ymk(y,m);if(c.unit==='m'&&!month(y,m).some(s=>s.c===c.id)&&(k<Salary.start(c)||k>nowK))continue;const I=items(c,y,m);if(!I.length)continue;const b=bill(c,I),q=b.rows.find(r=>r[0]==='源泉徴収'),wh=q?-q[1]:0;o.push({c,m,sale:b.total+wh,wh,take:b.total})}}return o}
function year(y){const S=sales(y),X=db.ex.filter(x=>x.d.startsWith(y+'-')&&x.a),F=db.shifts.filter(s=>s.d.startsWith(y+'-')&&s.d>today()&&C(s.c).kind==='biz');
 return{y,S,X,sale:sum(S,s=>s.sale),wh:sum(S,s=>s.wh),cost:sum(X,cost),fut:sum(F,s=>pay(s)),futN:F.length,
 kinds:K.map(k=>{const l=X.filter(x=>x.k===k[0]);return{k:k[0],name:k[1],n:l.length,v:sum(l,cost)}}).concat({k:'',name:'科目がまだ',n:X.filter(x=>!x.k).length,v:sum(X.filter(x=>!x.k),cost)}).filter(k=>k.n),
 cl:db.clients.map(c=>{const l=S.filter(s=>s.c===c);return{c,n:l.length,sale:sum(l,s=>s.sale),wh:sum(l,s=>s.wh)}}).filter(c=>c.n)}}
// 申告前に見直すもの
const CHK={zero:['金額がまだの経費',x=>!x.a],nok:['科目がまだの経費',x=>x.a&&!x.k],nop:['支払先がまだの経費',x=>x.a&&!x.p],big:['10万円以上の買い物',x=>x.a>=1e5&&['shomo','zappi','shuzen',''].includes(x.k)],noph:['写真がない経費',x=>x.a&&!x.f&&!Photos.n(x.id)]},
 CN={big:'10万円以上の道具や機材は、その年に全額を経費にできず、減価償却などの別の扱いになることがあります。税務署か税理士に確かめてください。',noph:'紙や通帳の記録が残っていれば、写真がなくても大丈夫です。'},
 chk=(k,y)=>db.ex.filter(x=>x.d.startsWith(y+'-')&&CHK[k][1](x));
// --- 画面
let view='inv',flt='',edit=null,cur=null,touched=false;
const row=x=>`<button class="sh exr${x.a?'':' no'}" data-ex="${x.id}"><span class="shd"><b>${+x.d.slice(8)}</b><small>${x.d.startsWith(ymk(Y,M))&&view==='m'?'日月火水木金土'[new Date(x.d+'T00:00').getDay()]:+x.d.slice(5,7)+'月'}</small></span><span>${esc(x.p||(x.a?'支払先がまだ':'金額を入れてください'))}<small>${x.k?KN[x.k][1]:'科目がまだ'}${x.r<100?` ・ 仕事分${x.r}%`:''}${x.f?' ・ 毎月':''}${Photos.n(x.id)?` ・ 写真${Photos.n(x.id)}枚`:''}${x.m?` ・ ${esc(x.m)}`:''}</small></span><span class="sha">${x.a?yen(cost(x)):'未入力'}${x.a&&x.r<100?`<small>${yen(x.a)}のうち</small>`:''}</span></button>`,
 // いちばん最近の「毎月の経費」で、この月にまだ入っていないもの
 fixed=()=>{const k=ymk(Y,M);if(k>today().slice(0,7))return[];const l=db.ex.filter(x=>x.f&&x.a&&x.d.slice(0,7)<k),last=l.map(x=>x.d.slice(0,7)).sort().pop(),now=inM(Y,M);return last?l.filter(x=>x.d.startsWith(last)&&!now.some(q=>q.p===x.p&&q.k===x.k)):[]};
function monthHtml(){const l=inM(Y,M).filter(x=>x.a).sort(byD),z=db.ex.filter(x=>!x.a).sort(byD),f=fixed(),g=K.map(k=>[k,sum(l.filter(x=>x.k===k[0]),cost)]).filter(x=>x[1]);
 return`<div class="exs"><small>${M}月の経費</small><b>${yen(sum(l,cost))}</b><span>${l.length}件${g.length?' ・ '+g.sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>`${x[0][1]} ${yen(x[1])}`).join(' ・ '):''}</span></div>
 <button class="pri exb" data-a="cam"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>レシートを撮る・えらぶ</button><button class="sub exh" data-a="new">写真なしで入れる</button>
 <p class="note">何枚もまとめてえらぶと、1枚ずつ別の経費として入ります。金額はあとで入れられます。</p><div class="warn" id="exm" role="status"></div>
 ${f.length?`<button class="adb" data-a="fix">＋ 毎月の経費 ${f.length}件(${yen(sum(f,x=>x.a))})をこの月にも入れる</button><p class="note">${esc(f.map(x=>x.p||KN[x.k]?.[1]||'支払先なし').slice(0,4).join('、'))}${f.length>4?' など':''}。やめた物は、前の月の記録を開いて「毎月」を外すと出なくなります。</p>`:''}
 ${z.length?`<h2>金額がまだ ${z.length}件</h2>${z.map(row).join('')}`:''}
 ${l.length?`<h2>この月の経費</h2>${l.map(row).join('')}`:''}
 <div class="box"><p><b>紙のレシートは捨てずに残してください。</b>アプリの写真だけでは、紙の代わりになりません。残す年数は、白色申告は5年、青色申告は原則7年です。メールやWebで受け取った領収書は、届いたデータも残してください。</p></div>`}
function yearHtml(){const T=year(Y),ck=Object.keys(CHK).map(k=>[k,chk(k,Y).length]).filter(x=>x[1]),nm=db.shifts.filter(s=>s.d.startsWith(Y+'-')&&!s.n&&C(s.c).kind==='biz').length,other=db.clients.some(c=>c.kind!=='biz'&&db.shifts.some(s=>s.c===c.id&&s.d.startsWith(Y+'-'))),L=flt?flt[0]===':'?T.X.filter(x=>x.k===flt.slice(1)):chk(flt,Y):[],
 list=k=>flt===k?`<div class="exl">${k[0]!==':'&&CN[k]?`<p class="note">${CN[k]}</p>`:''}${L.sort(byD).map(row).join('')}</div>`:'',ms=Array.from({length:12},(_,i)=>({m:i+1,s:sum(T.S.filter(s=>s.m===i+1),s=>s.sale),x:sum(T.X.filter(x=>+x.d.slice(5,7)===i+1),cost)})).filter(q=>q.s||q.x);
 return`<div class="exy"><div><small>売上</small><b>${yen(T.sale)}</b></div><div><small>経費</small><b>${yen(T.cost)}</b></div><div class="t"><small>差し引き</small><b>${yen(T.sale-T.cost).replace('¥-','−¥')}</b></div></div>
 ${T.futN?`<p class="note">売上には、これからの勤務 ${T.futN}件(税別 ${yen(T.fut)})も入っています。</p>`:''}
 <div class="exw"><span>先に引かれている源泉徴収<small>申告書に書く所得税の前払いです。支払調書とくらべてください</small></span><b>${yen(T.wh)}</b></div>
 <h2>申告前のチェック</h2>${ck.map(([k,n])=>`<button class="exc" data-f="${k}" aria-expanded="${flt===k}"><span>${CHK[k][0]}</span><b>${n}件</b></button>${list(k)}`).join('')}${nm?`<div class="exc"><span>案件名がまだのシフト</span><b>${nm}件</b></div>`:''}${ck.length||nm?'':'<div class="exc ok"><span>直すところは見つかりませんでした</span></div>'}
 <h2>申告用にまとめて保存</h2><button class="pri exb" data-a="zip">${Y}年分をまとめて保存</button><p class="note">1つのZIPに、経費・売上・まとめの表(Excelで開けるCSV)と、日付・金額・支払先の名前を付けたレシートが入ります。取引先や支払先の情報が入るので、税理士など必要な人だけに渡してください。</p><div class="warn" id="exm" role="status"></div>
 <h2>科目ごとの経費</h2>${T.kinds.map(k=>`<button class="exc" data-f=":${k.k}" aria-expanded="${flt===':'+k.k}"><span>${k.name}<small>${k.n}件</small></span><b>${yen(k.v)}</b></button>${list(':'+k.k)}`).join('')||'<p class="note">この年の経費はまだありません。</p>'}
 <h2>取引先ごとの売上</h2>${T.cl.map(c=>`<div class="exc"><span><i class="dot" style="background:${c.c.color}"></i>${esc(c.c.name)}${c.wh?`<small>源泉徴収 ${yen(c.wh)}</small>`:''}</span><b>${yen(c.sale)}</b></div>`).join('')||'<p class="note">設定で「個人事業主」にした勤務先の売上が、ここに出ます。</p>'}
 ${ms.length?`<h2>月ごと</h2><div class="str sth x3"><span></span><span>売上</span><span>経費</span></div>${ms.map(q=>`<div class="str x3"><span>${q.m}月</span><span class="n">${yen(q.s)}</span><span class="n">${yen(q.x)}</span></div>`).join('')}`:''}
 <div class="box"><p>売上は、仕事をした月で数えた税込の金額です(請求書と同じ計算)。${other?'アルバイトや会社員の給料は入れていません。申告では、会社からもらう源泉徴収票を使ってください。':''}経費は「仕事で使った割合」をかけた金額です。税金の額や控除、減価償却の計算はしていません。</p></div>`}
function draw(){for(const b of $('kv').children)b.setAttribute('aria-pressed',b.dataset.v===view);$('ivC').hidden=view!=='inv';$('kvP').hidden=view==='inv';if(view==='inv')return;$('p2').querySelector('.ml').textContent=view==='y'?`${Y}年`:`${Y}年${M}月`;const s=$('exm')&&$('exm').textContent;$('kvP').innerHTML=view==='m'?monthHtml():yearHtml();if(s)$('exm').textContent=s}
const say=t=>{if($('exm'))$('exm').textContent=t};
// --- 入力のシート
const last=p=>p&&db.ex.filter(x=>x.p===p&&x.k).sort(byD)[0];
function open(x,d){say('');edit=x?x.id:null;cur=x?{...x}:{d:d||(today().startsWith(ymk(Y,M))?today():ymk(Y,M)+'-01'),a:0,p:'',k:'',r:100,w:(db.ex[db.ex.length-1]||{}).w||'',m:''};touched=!!cur.k;Photos.bind(edit,'x');
 $('exT').textContent=x?'経費を直す':'経費を追加';$('eS').textContent=x?'更新':'追加';$('eD').textContent=x?'この経費を消す':'やめる';$('ea').value=cur.a||'';$('ed').value=cur.d;$('ep1').value=cur.p;$('em').value=cur.m;$('er').value=cur.r;$('ef').checked=!!cur.f;$('ew').textContent='';
 $('epL').innerHTML=[...new Set(db.ex.map(q=>q.p).filter(Boolean))].map(p=>`<option value="${esc(p)}">`).join('');$('esh').hidden=false;document.body.classList.add('lock');$('esh').querySelector('.shs').scrollTop=0;ui()}
const shut=()=>{$('esh').hidden=true;document.body.classList.remove('lock')};
function ui(){const top=n=>{const m=new Map();for(const x of db.ex)if(x[n])m.set(x[n],(m.get(x[n])||0)+1);return[...m].sort((a,b)=>b[1]-a[1]).map(x=>x[0])},pl=(k,v,t,on)=>`<button type="button" class="pl" data-${k}="${esc(v)}" aria-pressed="${on}"><span>${esc(t)}</span></button>`;
 $('ek').value=cur.k;$('ekN').textContent=cur.k?KN[cur.k][2]:'';$('ekP').innerHTML=[...new Set([...top('k'),'shomo','ryohi','tsushin','settai','yachin'])].slice(0,5).map(k=>pl('k',k,KN[k][1],k===cur.k)).join('');$('ep1P').innerHTML=top('p').slice(0,5).map(p=>pl('p',p,p,p===$('ep1').value.trim())).join('');
 $('erP').innerHTML=[100,80,50,30].map(n=>pl('r',n,n+'%',n===+$('er').value)).join('');$('ewP').innerHTML=Object.entries(WAY).map(([k,v])=>pl('w',k,v,k===cur.w)).join('');
 const a=+$('ea').value||0,r=+$('er').value;$('eaN').innerHTML=[a&&r<100?`経費になる分 <b>${yen(a*r/100)}</b>`:'',a>=1e5&&CHK.big[1]({a,k:cur.k})?CN.big:''].filter(Boolean).join('<br>')}
const shop=()=>{const p=$('ep1').value.trim();if(touched||!p)return;const l=last(p),g=GUESS.find(q=>q[0].test(p));if(l){cur.k=l.k;$('er').value=l.r}else cur.k=g?g[1]:''};
async function save(){const a=$('ea').value.trim(),n=a===''?0:Math.round(+a),d=$('ed').value,ph=Photos.take(),had=ph.length||edit&&Photos.n(edit),bad=t=>{Photos.give(ph);$('ew').textContent=t};
 if(!isD(d))return bad('日付を入れてください');if(!Number.isFinite(n)||n<0)return bad('金額を数字で入れてください');if(!n&&!had)return bad('金額を入れてください。写真があれば、金額はあとでも入れられます');
 const r=$('er').value.trim()===''?100:+$('er').value,x=clean([{...cur,id:edit||'x'+newId(),d,a:n,p:$('ep1').value.trim(),r,m:$('em').value.trim(),f:$('ef').checked}])[0],dup=n&&db.ex.some(q=>q.id!==x.id&&q.d===x.d&&q.a===x.a&&q.p===x.p);
 const i=db.ex.findIndex(q=>q.id===x.id);if(i<0)db.ex.push(x);else db.ex[i]=x;store();let t=n?'保存しました':'保存しました。金額はあとで入れてください';if(ph.length&&await Photos.commit(x.id,ph)<0)t='経費は保存しました。写真は保存できませんでした';if(dup)t+='。同じ日・同じ金額・同じ支払先の経費が、ほかにもあります';
 Snd.se('stamp');shut();if(view==='m')[Y,M]=x.d.split('-').map(Number);window.draw();say(t)}
async function del(){if(!edit)return shut();if(!await ask('この経費を消しますか?'))return;db.ex=db.ex.filter(x=>x.id!==edit);store();shut();window.draw()}
// 写真の日付が分かれば、その日を先に入れる
const fileDay=f=>{const t=f.lastModified,n=Date.now();return t&&t<=n&&n-t<4e10?ds(new Date(t)):today()};
async function files(l){l=[...l];if(!l.length)return;if(l.length===1){open(null,fileDay(l[0]));await Photos.add(l);return}
 say('写真を入れています…');const a=[];let bad=0;for(const f of l.slice(0,50)){const id='x'+newId();if(await Photos.put(id,f))a.push({id,d:fileDay(f),a:0,p:'',k:'',r:100,w:'',m:''});else bad++}
 if(a.length){db.ex=db.ex.concat(a);store('レシートを入れる前')}window.draw();say(`${a.length}件を入れました。下の「金額がまだ」から金額を入れてください${bad?`。${bad}枚は読めませんでした`:''}${l.length>50?'。一度に入れられるのは50枚までです':''}`)}
function addFixed(){const n=new Date(Y,M,0).getDate(),a=fixed().map(x=>({...x,id:'x'+newId(),d:`${ymk(Y,M)}-${p2(Math.min(n,+x.d.slice(8)))}`}));if(!a.length)return;db.ex=db.ex.concat(a);store('毎月の経費を入れる前');window.draw();say(`毎月の経費を${a.length}件入れました。金額が変わった物は、押して直してください`)}
// --- 申告用のまとめ。数式として動かないよう、文字の頭の = + - @ には ' を付ける
const cell=v=>typeof v==='number'?String(v):`"${String(v==null?'':v).replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')}"`,csv=r=>new TextEncoder().encode('\ufeff'+r.map(l=>l.map(cell).join(',')).join('\r\n')+'\r\n'),safe=s=>String(s).replace(/[\\/:*?"<>|\s\x00-\x1f.]+/g,'_').slice(0,30);
async function pack(y){const T=year(y),X=db.ex.filter(x=>x.d.startsWith(y+'-')).sort((a,b)=>-byD(a,b)),F=[],R=[['番号','日付','科目','支払先','払った金額(税込)','仕事の割合(%)','経費になる金額','払い方','メモ','写真のファイル']];let np=0;
 for(let i=0;i<X.length;i++){const x=X[i],no=String(i+1).padStart(4,'0'),ns=[];let l=[];try{l=await Photos.of(x.id)}catch(e){}l.forEach((p,j)=>{const n=`${no}${l.length>1?'-'+(j+1):''}_${x.d}_${x.a}円_${safe(x.p||'支払先なし')}.${p.type==='application/pdf'?'pdf':p.type==='image/png'?'png':'jpg'}`;F.push({name:'レシート/'+n,data:new Uint8Array(p.buf)});ns.push(n);np++});
  R.push([i+1,x.d.replace(/-/g,'/'),x.k?KN[x.k][1]:'科目がまだ',x.p,x.a,x.r,cost(x),WAY[x.w]||'',x.m,ns.join(' / ')])}
 const S=[['月','取引先','売上(税込)','源泉徴収','入金の見込み'],...T.S.slice().sort((a,b)=>a.m-b.m).map(s=>[s.m,s.c.name,s.sale,s.wh,s.take])],
 Z=[['項目','金額'],['売上(税込)',T.sale],...T.kinds.map(k=>['経費: '+k.name,k.v]),['経費の合計',T.cost],['差し引き',T.sale-T.cost],['源泉徴収の合計',T.wh]],
 txt=`${y}年分の、確定申告のもとになる記録です。\r\n作った日: ${today().replace(/-/g,'/')}\r\n\r\n1_経費.csv … 経費の一覧。「写真のファイル」は、レシートのフォルダの中の名前です\r\n2_売上.csv … 個人事業主の勤務先の売上。仕事をした月で数えています\r\n3_まとめ.csv … 科目ごとの合計\r\n\r\n・売上は税込で、源泉徴収を引く前の金額です${T.futN?`\r\n・売上には、作った日より後の勤務${T.futN}件も入っています`:''}\r\n・アルバイトや会社員の給料は入っていません。源泉徴収票を使ってください\r\n・税金の額、控除、減価償却の計算はしていません\r\n・紙のレシートは捨てずに残してください。写真だけでは紙の代わりになりません\r\n`;
 return{files:[{name:'1_経費.csv',data:csv(R)},{name:'2_売上.csv',data:csv(S)},{name:'3_まとめ.csv',data:csv(Z)},{name:'よみかた.txt',data:new TextEncoder().encode('\ufeff'+txt)},...F],np,n:X.length}}
let busy=false;async function zipOut(){if(busy)return;busy=true;say('まとめています…');try{const P=await pack(Y),u=await Invoice.zip(P.files),n=`確定申告用_${Y}年.zip`;let ok=false;try{const f=new File([u],n,{type:'application/zip'});if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});ok=true}}catch(e){if(e.name==='AbortError'){say('');return}}if(!ok)ok=await saveFile(u,n,'application/zip');say(ok?`保存しました(経費${P.n}件・写真${P.np}枚)`:'保存できませんでした')}catch(e){say('まとめられませんでした。写真が多すぎる場合があります')}finally{busy=false}}
function mount(){$('ek').innerHTML='<option value="">えらんでください</option>'+K.map(k=>`<option value="${k[0]}">${k[1]}</option>`).join('');
 $('kv').onclick=e=>{const b=e.target.closest('[data-v]');if(b){view=b.dataset.v;flt='';say('');window.draw();scrollTo(0,0)}};
 $('kvP').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.ex)open(db.ex.find(x=>x.id===d.ex));else if(d.f!=null){flt=flt===d.f?'':d.f;draw()}else if(d.a==='cam')$('exI').click();else if(d.a==='new')open();else if(d.a==='fix')addFixed();else if(d.a==='zip')zipOut()};
 $('exI').onchange=async e=>{const l=[...e.target.files];e.target.value='';await files(l)};$('eX').onclick=$('eB').onclick=shut;$('eS').onclick=save;$('eD').onclick=del;
 $('ek').onchange=()=>{cur.k=$('ek').value;touched=true;ui()};$('ep1').oninput=()=>{shop();ui()};$('ea').oninput=$('er').oninput=ui;
 $('esh').addEventListener('click',e=>{const b=e.target.closest('.pl');if(!b)return;const d=b.dataset;if(d.k){cur.k=d.k;touched=true}else if(d.p){$('ep1').value=d.p;shop()}else if(d.r)$('er').value=d.r;else if(d.w)cur.w=cur.w===d.w?'':d.w;ui()});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('esh').hidden&&!$('ask')&&!$('phv'))shut()})}
return{clean,draw,mount,year,sales,pack,files,fixed,shut,K,get view(){return view},set view(v){view=v}}})();

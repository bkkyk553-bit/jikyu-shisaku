// モンスター(2つのアプリで共通): 誕生・ダコカ・戦いの計算と絵。画面は battle.js、データの持ち方はアプリ側
var Monster=(()=>{
 const ELEM=['炎','木','雷','水'],COL={炎:['#ff9763','#d9602f'],木:['#8ed373','#4f9e3a'],雷:['#ffd552','#d9a21b'],水:['#74bdff','#3a86d1'],無:['#b9bec8','#7d838f']};
 // 強い相手: 炎→木→雷→水→炎
 const weak=(a,d)=>a==='無'||d==='無'?1:ELEM[(ELEM.indexOf(a)+1)%4]===d?1.5:ELEM[(ELEM.indexOf(d)+1)%4]===a?.7:1;
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s!！?？・、。]/g,'');
 const hash=s=>{let h=2166136261;for(const c of norm(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,0x5bd1e995);return(h^h>>>15)>>>0};
 // 種類: 属性4 × すがた8 = 32種類。同じ名前からは同じ種類が生まれる(前は16種類。0〜15 の子の属性は前のまま)
 // すがた: 0タヌキ 1フクロウ 2ネコ 3キツネ 4カメ 5ペンギン 6ウサギ 7竜
 const HEAD={炎:'ホカ',木:'モリ',雷:'ビリ',水:'ミズ'},SHAPE=['ポコ','ホー','ニャン','コン','カメ','ペン','ピョン','ドラ'],N=32;
 const species=seed=>hash(seed)%N,info=sp=>({elem:ELEM[sp%4],shape:sp>>2,name:HEAD[ELEM[sp%4]]+SHAPE[sp>>2]});
 // --- 名前から決まる個性。保存するのは名前だけで、ここは毎回計算する(式を変えると、今いる子の姿も変わる)
 const STAT=['ちから','からだ','まもり','うん'],TRAIT={ねばり:'やられそうになっても、1回だけHP1でふんばる',はやおき:'回復の量が1.4倍',よふかし:'夜のダコカの会心が出やすい',せっかち:'ゲージが満タンで始まる',かたいカラ:'大技のダメージを2割へらす',こつこつ:'通常攻撃が1.5倍'};
 // 名前に入っていると効く言葉: [言葉, 呼び名, 身につける物, 上がる能力, とくせい]
 const WORD=[[/特番|特別|スペシャル|記念|(^|[^a-z])sp([^a-z]|$)/,'特番','crown',3,''],[/深夜|夜|ナイト|night/,'夜','night',3,'よふかし'],[/朝|モーニング|おはよう|morning/,'朝','sun',1,'はやおき'],[/スポーツ|サッカー|野球|バレー|バスケ|格闘|駅伝|マラソン|ジム/,'スポーツ','band',0,''],[/音楽|歌|ライブ|ソング|ミュージック|フェス/,'音楽','phones',3,''],[/料理|グルメ|食|飯|めし|カフェ|居酒屋|レストラン|キッチン|ラーメン/,'料理','cook',1,''],[/ニュース|報道|情報|経済|選挙/,'報道','glasses',2,''],[/旅|ロケ|街|散歩|温泉|鉄道/,'旅','straw',1,'ねばり'],[/笑|バラエティ|漫才|コント|クイズ/,'お笑い','bow',3,'せっかち'],[/ドラマ|映画|シネマ|アニメ/,'ドラマ','beret',0,''],[/編集|スタジオ|収録|作業|倉庫|工場|レジ|コンビニ/,'現場','towel',2,'こつこつ']];
 const PAT=['無地','しま','水玉','星','ぶち','ハート'],GEAR=['','ribbon','scarf','flower'];
 const gene=seed=>{const sp=species(seed),h=hash(seed+'#うまれ'),n=norm(seed),s=[3,3,3,3];for(let i=0;i<3;i++){const a=h>>>(i*4)&3,b=h>>>(i*4+2)&3;if(a!==b&&s[a]<5&&s[b]>1){s[a]++;s[b]--}}
  const w=WORD.find(x=>x[0].test(n));if(w)s[w[3]]=Math.min(6,s[w[3]]+1);
  return{sp,sub:(h>>>12)%4,pat:(h>>>15)%6,gear:w?w[2]:GEAR[(h>>>18)%4],rare:hash(seed+'#色')%24===0,stat:s,trait:w&&w[4]||Object.keys(TRAIT)[(h>>>21)%6],word:w?w[1]:'',up:w?STAT[w[3]]:''}};
 const hpOf=(st,g)=>HP[st]+(g?(g.stat[1]-3)*7:0);
 // 基本ダコカ8種。勤務の時間帯と長さで決まる。長く働いても威力はほとんど変わらない
 const TYPE={ショット:['前の1列',20],ソード:['近くの敵',30],ワイド:['横3マス',21],ボム:['落ちた所と周り',24],ツラヌキ:['縦1列・攻撃を止める',18],バリア:['1回ふせぐ',0],回復:['HPを回復',20],ダッシュ斬り:['前の1列・無敵',23]};
 const KIND={朝:['回復','ショット','ワイド','バリア'],昼:['ショット','ボム','ツラヌキ','ワイド'],夜:['ソード','ダッシュ斬り','ボム','ツラヌキ']};
 const spec=(tr,size)=>{const t=(KIND[tr]||KIND.昼)[size-1];return{type:t,pow:TYPE[t][1]?TYPE[t][1]+size:0}};
 // レアリティ。倍率と、重ねて強化(+1ごとに1.2倍)は、ダンジョンで効く。勤務からできるダコカは、長い勤務と夜の勤務ほど上がりやすい
 const RAR=[{n:'ふつう',m:1,s:''},{n:'いいね',m:3,s:'★'},{n:'すごい',m:10,s:'★★'},{n:'伝説',m:50,s:'★★★'}];
 const rare=(id,size,tr)=>{const u=hash(String(id)+'#レア')%10000/10000,k=tr==='夜'?1.3:1,s=Math.max(0,size-1);return u<(.006+.006*s)*k?3:u<(.04+.03*s)*k?2:u<(.2+.08*s)*k?1:0};
 const cmul=c=>RAR[c.r||0].m*Math.pow(1.2,c.plus||0);
 // 技のアイコン(形で分かるように)と、当たるマスの図(上が奥、下が手前。まん中の列=自分のいる列)
 const IC={ショット:'M8 1l4 5H9v9H7V6H4z',ソード:'M12 1h3v3l-7 7-3-3zM3 10l3 3-2 2-3-3z',ワイド:'M1 6h4v4H1zM6 6h4v4H6zM11 6h4v4h-4z',ボム:'M8 5a5 5 0 1 0 .01 0zM9 4l2-3 1.2.8-2 3z',ツラヌキ:'M8 0l2.5 4H9v12H7V4H5.5z',バリア:'M8 1l6 2v5c0 4-3 6-6 7-3-1-6-3-6-7V3z',回復:'M6 2h4v4h4v4h-4v4H6v-4H2V6h4z',ダッシュ斬り:'M2 3l5 5-5 5zM8 3l5 5-5 5z'};
 const ico=(t,px=14)=>IC[t]?`<svg class="ico" viewBox="0 0 16 16" width="${px}" height="${px}" aria-hidden="true"><path fill="currentColor" d="${IC[t]}"/></svg>`:'';
 const AREA={ショット:[1,4,7],ツラヌキ:[1,4,7],ダッシュ斬り:[1,4,7],ソード:[4,7],ワイド:[3,4,5,6,7,8],ボム:[1,3,4,5,7]};
 const area=(t,px=14)=>AREA[t]?`<svg class="arg" viewBox="0 0 11 11" width="${px}" height="${px}" aria-hidden="true">${[...Array(9).keys()].map(i=>`<rect x="${i%3*4}" y="${Math.floor(i/3)*4}" width="3" height="3" fill="${AREA[t].includes(i)?'#ffd24a':'#ffffff2e'}"/>`).join('')}</svg>`:'';
 // 拾う・買うダコカ。文字と技はランダム。深い階ほどレアが出やすい。月をまたいで残る
 const KANA=[...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわん'];
 const loot=(f,q,rmin=0)=>{const u=q(),r=Math.max(rmin,u<Math.min(.06,.01+f*.0005)?3:u<Math.min(.25,.06+f*.002)?2:u<Math.min(.6,.3+f*.004)?1:0),T=Object.keys(TYPE),type=T[Math.floor(q()*T.length)];return{id:'c'+Math.floor(q()*1e9).toString(36)+Date.now().toString(36).slice(-4),src:'あつめたダコカ',name:'あつめたダコカ',ch:KANA[Math.floor(q()*KANA.length)],elem:ELEM[Math.floor(q()*4)],trait:'',type,pow:TYPE[type][1]?TYPE[type][1]+2:0,r,plus:0,col:1}};
 // 1件の入力 → ダコカ。size=長さ1〜4、hour=始まった時刻、yomi=よみがな、no=同じ名前の何件目か
 function chip({id,name,size,hour,yomi,no=0}){const h=hash(name),tr=hour>=5&&hour<11?'朝':hour>=18||hour<5?'夜':'昼',k=spec(tr,size);
  return norm(name)?{id,src:name,name,ch:Words.letter(name,yomi,no,tr,h),elem:ELEM[(h>>>4)%4],trait:tr,...k,r:rare(id,size,tr)}:{id,src:'',name:'ナゾのダコカ',ch:'?',elem:'無',trait:'',type:k.type,pow:Math.round(k.pow*.5)}}
 const OWN=6,DECK=10,BT=['ショット','ソード','ボム','ワイド'];
 // デッキ: 自分のダコカ6枚まで+ことばになりやすい基本ダコカで10枚
 const deck=(chips,ids,st=0,sp=0)=>{const d=(ids&&ids.length?chips.filter(c=>ids.includes(c.id)):auto(chips)).slice(0,OWN),e=st?info(sp).elem:'無';return[...d,...Words.fill(d.map(c=>c.ch),DECK-d.length).map((ch,i)=>({id:'base-'+i,src:'',name:'基本ダコカ',ch,elem:i%2?'無':e,trait:'',type:BT[i%4],pow:TYPE[BT[i%4]][1]-(st===2?2:st?4:7)}))]};
 // おまかせ: 文字がかぶらないように、名前つきから選ぶ
 const auto=chips=>{const n={};return[...chips].map((c,i)=>[c,c.ch==='?'?99:(n[c.ch]=(n[c.ch]||0)+1),i]).sort((a,b)=>a[1]-b[1]||b[2]-a[2]).slice(0,OWN).map(x=>x[0])};
 const ENEMY=[{name:'ネムケ',elem:'木',hp:500,atk:13,say:'まぶたが重くなる…'},{name:'ヤリナオシ',elem:'炎',hp:480,atk:15,say:'やっぱり最初の案で！'},{name:'ツウチノアラシ',elem:'雷',hp:580,atk:15,say:'ピコン！ピコン！ピコン！'},{name:'ツミノコシ',elem:'水',hp:660,atk:17,say:'これも今日中ね？'},{name:'シメキリ',elem:'無',hp:820,atk:17,say:'もう月末だよ？',boss:true}];
 const HP=[0,100,135];
 // --- 絵
 const L='#4a3a30';
 const eye=(x,y,m)=>m==='sleep'?`<path d="M${x-5} ${y}q5 5 10 0" fill="none" stroke="${L}" stroke-width="2.5" stroke-linecap="round"/>`:m==='happy'?`<path d="M${x-5} ${y+2}q5-7 10 0" fill="none" stroke="${L}" stroke-width="2.5" stroke-linecap="round"/>`:`<ellipse cx="${x}" cy="${y}" rx="3.8" ry="4.8" fill="${L}"/><circle cx="${x+1.3}" cy="${y-1.7}" r="1.4" fill="#fff"/>`;
 // 色ちがいの色
 const RARE={炎:['#57505f','#e2574c'],木:['#ffc1dc','#e0699f'],雷:['#c9b6ff','#7a5cd6'],水:['#f4f7fb','#8fb6dd']};
 const pattern=(p,c)=>`<g fill="${c}" stroke="none" opacity=".85">${[``,`<path d="M60 24v11M49 26v8M71 26v8M22 74h10M23 83h8M98 74H88M97 83h-8" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`,`<circle cx="28" cy="76" r="4"/><circle cx="31" cy="90" r="3"/><circle cx="92" cy="77" r="4"/><circle cx="88" cy="91" r="3"/><circle cx="52" cy="31" r="3"/><circle cx="68" cy="33" r="4"/>`,[[60,32,1],[28,78,.8],[92,80,.8]].map(([x,y,k])=>`<path transform="translate(${x} ${y}) scale(${k})" d="M0-8l2.300 5.200 5.700.6-4.300 3.800 1.200 5.600L0 4.300l-4.900 2.900 1.200-5.600L-8-2.200l5.700-.6z"/>`).join(''),`<ellipse cx="77" cy="52" rx="14" ry="13"/><ellipse cx="29" cy="84" rx="7" ry="9"/>`,[[60,33,1],[28,80,.75],[92,80,.75]].map(([x,y,k])=>`<path transform="translate(${x} ${y}) scale(${k})" d="M0 7C-12-1-7-9 0-3 7-9 12-1 0 7z"/>`).join('')][p]}</g>`;
 const gearSvg=(k)=>({'':'',ribbon:`<path d="M84 30l-13-8v16zM84 30l13-8v16z" fill="#ff6f91"/><circle cx="84" cy="30" r="4.500" fill="#d9476d"/>`,flower:`${[0,72,144,216,288].map(a=>`<circle cx="36" cy="22" r="5" fill="#fff" transform="rotate(${a} 36 29)"/>`).join('')}<circle cx="36" cy="29" r="4.500" fill="#ffc93c"/>`,
  scarf:`<path d="M22 73q38 13 76 0l1 9q-39 13-78 0z" fill="#e2574c"/><path d="M80 80l12-3 3 20-11 2z" fill="#c43f36"/>`,towel:`<path d="M20 74q40 14 80 0l1 8q-41 14-82 0z" fill="#fff"/><path d="M31 79l10 3-2 20-11-3zM89 79l-10 3 2 20 11-3z" fill="#fff" stroke="#cfd6df"/>`,
  night:`<path d="M33 31q2-26 32-27 24 2 37 25-12-4-17 2z" fill="#5566cf"/><path d="M31 34q29-14 57 0" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="102" cy="31" r="6" fill="#fff6c9"/>`,
  sun:`<g transform="translate(86 27)">${[0,45,90,135,180,225,270,315].map(a=>`<path d="M0-11v-5" stroke="#ffb52e" stroke-width="3.500" stroke-linecap="round" transform="rotate(${a})"/>`).join('')}<circle r="8.500" fill="#ffcf40"/></g>`,
  band:`<path d="M24 41q36-15 72 0l2-8q-38-16-76 0z" fill="#fff"/><circle cx="60" cy="31" r="4" fill="#e23b3b"/><path d="M97 34l14-7-3 10zM97 37l13 6-9 4z" fill="#fff"/>`,
  phones:`<path d="M19 58Q17 12 60 12t41 46" fill="none" stroke="#2c3038" stroke-width="5"/><rect x="11" y="49" width="13" height="24" rx="6" fill="#ff5d73"/><rect x="96" y="49" width="13" height="24" rx="6" fill="#ff5d73"/>`,
  cook:`<circle cx="46" cy="13" r="10" fill="#fff"/><circle cx="74" cy="13" r="10" fill="#fff"/><circle cx="60" cy="10" r="10" fill="#fff"/><path d="M42 14h36l-2 15q-16-5-32 0z" fill="#fff"/><path d="M44 24q16-5 32 0" stroke="#d5dbe4" stroke-width="2" fill="none"/>`,
  glasses:`<g fill="#ffffff44" stroke="#2c3038" stroke-width="3"><circle cx="44" cy="53" r="11"/><circle cx="76" cy="53" r="11"/><path d="M55 52q5-4 10 0" fill="none"/></g>`,
  straw:`<ellipse cx="60" cy="28" rx="43" ry="8" fill="#e8c06a"/><path d="M36 27q0-23 24-23t24 23q-24 7-48 0z" fill="#f2d184"/><path d="M36 25q24 8 48 0v-6q-24 8-48 0z" fill="#c4513f"/>`,
  bow:`<path d="M60 76l-17-9v18zM60 76l17-9v18z" fill="#e23b5a"/><circle cx="60" cy="76" r="5" fill="#a81f3b"/>`,
  beret:`<path d="M28 30q0-19 30-21 34-1 34 16-10 12-34 6-18-3-30-1z" fill="#8a3b4c"/><path d="M60 9q1-5 5-7" stroke="#8a3b4c" stroke-width="4" stroke-linecap="round"/>`,
  crown:`<path d="M40 27L36 5l13 10L60 1l11 14L84 5l-4 22q-20-6-40 0z" fill="#ffc93c"/><circle cx="60" cy="18" r="3.500" fill="#e23b5a"/><circle cx="47" cy="20" r="2.500" fill="#4da3ff"/><circle cx="73" cy="20" r="2.500" fill="#4da3ff"/>`})[k]||'';
 // --- 新しい絵(art.js のドット絵)。art.js が無い時・切ってある時は、今までの絵のまま
 // 指定は「名前|色|かげ|反転」。名前: p<すがた 0〜7><段階 1子ども 2大人 3最終><向き f前 s横(右向き) b後ろ> / f0〜4 月の敵 / l0〜7 主 / z0〜11 ダンジョンの敵
 const AD=typeof ArtData!=='undefined'?ArtData:null,ac=new Map(),ACH='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',HUE={木:[112,.7,.84],雷:[48,.85,1.06],水:[208,.8,1],色:[320,.65,1]};
 const art={on:true,has:k=>!!(AD&&art.on&&AD[k]),set:v=>{art.on=!!v;try{localStorage.setItem('jikyu-art',v?'1':'0')}catch(e){}}};try{if(localStorage.getItem('jikyu-art')==='0')art.on=false}catch(e){}
 // オレンジの面だけ、属性の色に変える(クリーム・白・ミント・ベルトの茶はそのまま)
 const tone=(c,[deg,ks,kv])=>{const r=c[0]/255,g=c[1]/255,b=c[2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(!d)return c;let h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;const s=d/mx;if(h<8||h>46||s<.34||mx<.55)return c;
  const V=Math.min(1,mx*kv),H=deg/60,C=V*s*ks,X=C*(1-Math.abs(H%2-1)),m=V-C,q=[[C,X,0],[X,C,0],[0,C,X],[0,X,C],[X,0,C],[C,0,X]][Math.floor(H)%6];return q.map(v=>Math.round((v+m)*255))};
 art.px=spec=>{if(ac.has(spec))return ac.get(spec);const[k,col,hide,flip]=spec.split('|'),a=AD[k],n=a.n,pal=a.p.map(h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return hide?[58,63,73]:HUE[col]?tone(c,HUE[col]):c}),px=new Array(n*n).fill(null);
  let i=0;for(let j=0;j<a.d.length;j+=2){const c=a.d[j]==='.'?null:pal[ACH.indexOf(a.d[j])],m=parseInt(a.d[j+1],36);for(let q=0;q<m;q++,i++)if(c)px[flip?(i/n|0)*n+n-1-i%n:i]=c}
  const r={n,px};ac.set(spec,r);return r};
 art.url=spec=>{const a=art.px(spec);if(a.url)return a.url;const c=document.createElement('canvas');c.width=c.height=a.n;const g=c.getContext('2d'),d=g.createImageData(a.n,a.n);a.px.forEach((p,i)=>{if(p)d.data.set([p[0],p[1],p[2],255],i*4)});g.putImageData(d,0,0);return a.url=c.toDataURL()};
 const artSvg=(spec,n,mood)=>wrap(`<image href="${art.url(spec)}" x="0" y="0" width="120" height="120" style="image-rendering:pixelated"/>`,mood,n,` data-art="${spec}"`);
 // seed(名前)を渡すと、まざり・模様・身につける物まで描く。view: f前 s右向き l左向き b後ろ(新しい絵の時だけ効く)
 function svg(st,mood,sp=0,hide,seed,view){const K=info(sp).shape;if(st&&art.has(`p${K}1f`)){const v=view||'f',G=seed&&!hide?gene(seed):null,s3=st===2&&!hide&&art.fin&&art.fin(seed)?3:Math.min(3,st);return artSvg(`p${K}${s3}${v==='l'?'s':v}|${hide?'':G&&G.rare?'色':info(sp).elem}|${hide?1:''}|${v==='l'?1:''}`,info(sp).name,mood)}
  const{elem,name}=info(sp),shape=K&3,g=seed&&!hide?gene(seed):null,[c,d0]=hide?['#3a3f49','#3a3f49']:g&&g.rare?RARE[elem]:COL[elem],mix=g&&!g.rare&&ELEM[g.sub]!==elem,d=mix?COL[ELEM[g.sub]][1]:d0;
  if(!st)return wrap(`<path d="M60 22c20 0 32 28 32 49a32 31 0 0 1-64 0c0-21 12-49 32-49z" fill="#fff3d6"/><circle cx="45" cy="52" r="6" fill="#ffc966"/><circle cx="77" cy="66" r="8" fill="#ffc966"/><circle cx="50" cy="84" r="7" fill="#ffc966"/><path d="M42 44q5-12 14-15" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>`,mood,'たまご');
  const ear=[`<circle cx="34" cy="31" r="11" fill="${c}"/><circle cx="86" cy="31" r="11" fill="${c}"/><circle cx="34" cy="31" r="5" fill="${d}"/><circle cx="86" cy="31" r="5" fill="${d}"/>`,
   `<path d="M52 24q-6-14 4-18q0 8 5 11q2-9 10-9q-5 8-3 16z" fill="${d}"/>`,
   `<path d="M26 44L30 12L54 27zM94 44L90 12L66 27z" fill="${c}"/><path d="M32 34L34 21L45 29zM88 34L86 21L75 29z" fill="${d}"/>`,
   `<path d="M28 38q-4-20 8-21q10 2 14 11zM92 38q4-20-8-21q-10 2-14 11z" fill="${d}"/>`][shape];
  const back=[``,``,`<path d="M96 92q20-4 14-30" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/>`,`<ellipse cx="100" cy="86" rx="17" ry="11" fill="${d}" transform="rotate(-38 100 86)"/><ellipse cx="108" cy="78" rx="7" ry="8" fill="${c}" transform="rotate(-38 108 78)"/>`][shape];
  const arm=shape===1?`<path d="M20 58q-16 14-6 34q12-4 14-18zM100 58q16 14 6 34q-12-4-14-18z" fill="${d}"/>`:`<ellipse cx="17" cy="76" rx="7" ry="11" fill="${c}" transform="rotate(25 17 76)"/><ellipse cx="103" cy="76" rx="7" ry="11" fill="${c}" transform="rotate(-25 103 76)"/>`;
  const mask=shape===3?`<ellipse cx="44" cy="54" rx="12" ry="9" fill="${d}" opacity=".75"/><ellipse cx="76" cy="54" rx="12" ry="9" fill="${d}" opacity=".75"/>`:'',wh=shape===2?`<path d="M20 60l14 2M20 69l14-2M100 60l-14 2M100 69l-14-2" stroke="${d}" stroke-width="2" stroke-linecap="round"/>`:'';
  const mouth=shape===1?`<path d="M52 60h16l-8 10z" fill="#ff9d2e"/>`:mood==='happy'?`<path d="M53 61q7 11 14 0z" fill="#e8625c"/>`:`<path d="M53 61q3.5 5 7 0q3.500 5 7 0" fill="none" stroke="${L}" stroke-width="2.2" stroke-linecap="round"/>`;
  const face=hide?'':`${mask}${eye(44,53,mood)}${eye(76,53,mood)}<ellipse cx="34" cy="63" rx="5" ry="3" fill="#ff8f8f" opacity=".7"/><ellipse cx="86" cy="63" rx="5" ry="3" fill="#ff8f8f" opacity=".7"/>${mouth}${wh}`;
  const body=`${back}${ear}<ellipse cx="43" cy="107" rx="12" ry="6" fill="${d}"/><ellipse cx="77" cy="107" rx="12" ry="6" fill="${d}"/>${arm}<path d="M60 19c27 0 41 20 41 48 0 26-16 39-41 39S19 93 19 67c0-28 14-48 41-48z" fill="${c}"/>${g?pattern(g.pat,mix?COL[ELEM[g.sub]][0]:d):''}${hide?'':`<ellipse cx="60" cy="87" rx="25" ry="16" fill="#fff6e2"/>`}${face}${g?gearSvg(g.gear):''}`;
  return wrap(st===1?`<g transform="translate(60 112) scale(.7) translate(-60 -112)">${body}<path d="M60 20q-3-13 7-18" fill="none" stroke="${d}" stroke-width="5" stroke-linecap="round"/></g>`:body,mood,name)}
 const wrap=(b,mood,n,at='')=>`<svg viewBox="0 0 120 120" role="img" aria-label="${n}" class="mon-${mood}"${at}>${b}${mood==='sleep'?'<text x="98" y="24" font-size="15" font-weight="700" fill="#9aa0aa">z</text><text x="108" y="13" font-size="11" font-weight="700" fill="#9aa0aa">z</text>':''}</svg>`;
 const ang=(x1,x2,y)=>`<path d="M${x1-8} ${y-12}l14 6M${x2+8} ${y-12}l-14 6" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/><circle cx="${x1}" cy="${y}" r="5" fill="#fff"/><circle cx="${x2}" cy="${y}" r="5" fill="#fff"/><circle cx="${x1+1}" cy="${y+1}" r="2.200" fill="#111"/><circle cx="${x2-1}" cy="${y+1}" r="2.200" fill="#111"/>`;
 const FOE=[`<path d="M14 92q-4-30 18-34q4-28 32-26q26 2 28 26q20 6 14 34q-46 14-92 0z" fill="#6f9b63"/><path d="M38 66q7 6 14 0M68 66q7 6 14 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="60" cy="82" rx="7" ry="5" fill="#33502b"/><text x="92" y="34" font-size="20" font-weight="700" fill="#a9c8a0">Z</text>`,
  `<path d="M60 14a46 46 0 1 1-44 33l16 5a30 30 0 1 0 28-22v14L34 28 60 8z" fill="#e2633b"/><circle cx="60" cy="60" r="27" fill="#8c2f16"/>${ang(50,70,58)}<path d="M50 74q10-7 20 0" stroke="#fff" stroke-width="3" fill="none"/>`,
  `<path d="M60 12q32 6 32 46l10 22H18l10-22q0-40 32-46z" fill="#d9a21b"/><circle cx="60" cy="90" r="10" fill="#8a650c"/><circle cx="92" cy="24" r="14" fill="#e23b3b"/><text x="92" y="30" font-size="15" font-weight="700" fill="#fff" text-anchor="middle">99</text>${ang(48,72,54)}`,
  `<rect x="18" y="78" width="84" height="26" rx="4" fill="#2f6cab"/><rect x="26" y="50" width="72" height="28" rx="4" fill="#4a8fd4" transform="rotate(-3 60 64)"/><rect x="32" y="22" width="56" height="28" rx="4" fill="#2f6cab" transform="rotate(5 60 36)"/>${ang(48,72,64)}<path d="M50 92h20" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/>`,
  `<path d="M24 24L10 8M96 24l14-16" stroke="#7a1f2b" stroke-width="9" stroke-linecap="round"/><circle cx="60" cy="62" r="48" fill="#b3283a"/><circle cx="60" cy="62" r="38" fill="#2a1216"/>${[0,30,60,90,120,150,180,210,240,270,300,330].map(a=>`<path d="M60 28v5" stroke="#ff9aa6" stroke-width="3" transform="rotate(${a} 60 62)"/>`).join('')}${ang(46,74,56)}<path d="M42 76l6-5 6 5 6-5 6 5 6-5 6 5" stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="round"/>`];
 const foe=i=>art.has('f'+i)?artSvg(`f${i}|||`,ENEMY[i].name,'foe'):`<svg viewBox="0 0 120 120" role="img" aria-label="${ENEMY[i].name}">${FOE[i]}</svg>`;
 // ダンジョンの主(0〜7)。新しい絵が無い時と、最終話(ei=4 シメキリ)は月の敵の絵
 // ダンジョンの敵(0〜11)。動きは月の敵 ei と同じで、見た目と名前だけ違う
 const ZAKO=['コボレマグ','デンチギレ','モヤシツキ','ボツアン','カラマリ','シュウセイ','ナイセン','ミドクメール','ネボウベル','ハンコマチ','ホチキスワニ','ダンボール'];
 const zako=(i,ei)=>art.has('z'+i)?artSvg(`z${i}|||`,ZAKO[i],'foe'):foe(ei);
 const lord=(i,ei,n)=>ei!==4&&art.has('l'+i)?artSvg(`l${i}|||`,n||'主','foe'):foe(ei);
 return{TYPE,OWN,RAR,cmul,ico,area,loot,KANA,spec,STAT,TRAIT,PAT,gene,hpOf,ELEM,COL,weak,species,info,chip,deck,auto,ENEMY,HP,svg,foe,lord,zako,ZAKO,N,art}})();

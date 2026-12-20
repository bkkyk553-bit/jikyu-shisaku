// 会社指定の請求書(.xlsx)への差し込みと、PDF用の描画。テスト_請求書/ の fill.js と render.js が元で、今後はこのファイルを直す
window.Invoice=(()=>{'use strict';
// 会社指定の請求書(.xlsx)に勤務データを差し込む。ブラウザだけで動く(外部ライブラリなし)
const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main',RNS='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const te=new TextEncoder(),td=new TextDecoder();
const pipe=async(u,s)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
async function unzip(u){const v=new DataView(u.buffer,u.byteOffset,u.length);let e=u.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('xlsxではありません');
 const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const out=[];
 for(let i=0;i<n;i++){const m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),o=v.getUint32(p+42,true),name=td.decode(u.subarray(p+46,p+46+nl));
  const s=o+30+v.getUint16(o+26,true)+v.getUint16(o+28,true),raw=u.slice(s,s+cs);out.push({name,data:m===8?await pipe(raw,new DecompressionStream('deflate-raw')):raw});p+=46+nl+xl+cl}
 return out}
const CRC=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
const crc=u=>{let c=~0;for(const b of u)c=CRC[(c^b)&255]^(c>>>8);return ~c>>>0};
async function zip(files){const ch=[],cd=[];let off=0;
 for(const f of files){const nm=te.encode(f.name),z=await pipe(f.data,new CompressionStream('deflate-raw')),h=new Uint8Array(30),a=new DataView(h.buffer),c=new Uint8Array(46),b=new DataView(c.buffer);
  const com=(d,o)=>{d.setUint16(o,20,true);d.setUint16(o+2,0x800,true);d.setUint16(o+4,8,true);d.setUint16(o+8,0x21,true);d.setUint32(o+10,crc(f.data),true);d.setUint32(o+14,z.length,true);d.setUint32(o+18,f.data.length,true);d.setUint16(o+22,nm.length,true)};
  a.setUint32(0,0x04034b50,true);com(a,4);b.setUint32(0,0x02014b50,true);b.setUint16(4,20,true);com(b,6);b.setUint32(42,off,true);ch.push(h,nm,z);cd.push(c,nm);off+=30+nm.length+z.length}
 const cl=cd.reduce((s,x)=>s+x.length,0),e=new Uint8Array(22),d=new DataView(e.buffer);d.setUint32(0,0x06054b50,true);d.setUint16(8,files.length,true);d.setUint16(10,files.length,true);d.setUint32(12,cl,true);d.setUint32(16,off,true);
 return new Uint8Array(await new Blob([...ch,...cd,e]).arrayBuffer())}
const col=s=>[...s].reduce((a,c)=>a*26+c.charCodeAt(0)-64,0),split=r=>{const m=r.match(/^([A-Z]+)(\d+)$/);return[m[1],+m[2]]};
const colName=n=>{let s='';while(n){s=String.fromCharCode(65+(n-1)%26)+s;n=(n-1-(n-1)%26)/26}return s};
const parse=u=>{const d=new DOMParser().parseFromString(td.decode(u).replace(/^﻿/,''),'application/xml');if(d.querySelector('parsererror'))throw Error('XMLを読めません');return d};
const ser=d=>te.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+new XMLSerializer().serializeToString(d.documentElement));
const kids=(e,n)=>[...e.children].filter(x=>x.localName===n);
// 見出しの言葉。ここを増やすと対応できる会社が増える
const HEAD={date:/^(日付|月\/?日|作業日|稼働日|勤務日|年月日)$/,name:/^(案件名?|番組名?|品名|内容|件名|作業内容|摘要|項目)$/,start:/^(開始(時間|時刻)?|始業|IN)$/i,end:/^(終了(時間|時刻)?|終業|OUT)$/i,qty:/^(数量|時間数?|稼働時間|作業時間)$/,price:/^(単価|時給)$/,amount:/^(金額|小計|報酬)$/};
const normHead=s=>String(s).normalize('NFKC').replace(/\s/g,'').replace(/[((].*$/,'');
class Sheet{
 constructor(doc,strs,dateStyles){this.doc=doc;this.strs=strs;this.ds=dateStyles;this.data=doc.getElementsByTagNameNS(NS,'sheetData')[0];this.c=new Map();this.r=new Map();
  for(const r of kids(this.data,'row')){this.r.set(+r.getAttribute('r'),r);for(const c of kids(r,'c'))this.c.set(c.getAttribute('r'),c)}
  // 共有数式は、ふつうの数式に開いておく
  const sh={};for(const[k,c]of this.c){const f=kids(c,'f')[0];if(f&&f.getAttribute('t')==='shared'){const si=f.getAttribute('si');if(f.textContent)sh[si]=[k,f.textContent]}}
  for(const[k,c]of this.c){const f=kids(c,'f')[0];if(f&&f.getAttribute('t')==='shared'){const[b,t]=sh[f.getAttribute('si')];this.setF(k,move(t,b,k))}}}
 f(k){const c=this.c.get(k),f=c&&kids(c,'f')[0];return f?f.textContent:null}
 v(k){const c=this.c.get(k);if(!c)return null;const t=c.getAttribute('t'),v=kids(c,'v')[0];if(t==='s')return this.strs[+v.textContent];if(t==='inlineStr')return c.textContent;if(!v||v.textContent==='')return null;return t==='str'?v.textContent:+v.textContent}
 cell(k){let c=this.c.get(k);if(c)return c;const[cn,rn]=split(k);let r=this.r.get(rn);if(!r){r=this.doc.createElementNS(NS,'row');r.setAttribute('r',rn);const nx=[...this.r].filter(([n])=>n>rn).sort((a,b)=>a[0]-b[0])[0];this.data.insertBefore(r,nx?nx[1]:null);this.r.set(rn,r)}
  c=this.doc.createElementNS(NS,'c');c.setAttribute('r',k);r.insertBefore(c,kids(r,'c').find(x=>col(split(x.getAttribute('r'))[0])>col(cn))||null);this.c.set(k,c);return c}
 clear(k){const c=this.cell(k);while(c.firstChild)c.firstChild.remove();c.removeAttribute('t');return c}
 el(c,n,t){const e=this.doc.createElementNS(NS,n);e.textContent=t;c.append(e);return e}
 setN(k,n){this.el(this.clear(k),'v',String(n))}
 setT(k,t){const c=this.clear(k);if(!t)return;c.setAttribute('t','inlineStr');const i=this.doc.createElementNS(NS,'is');c.append(i);const e=this.el(i,'t',t);e.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve')}
 setF(k,f){const old=this.v(k),c=this.clear(k);this.el(c,'f',f);if(typeof old==='number')this.el(c,'v',old)}
 style(k,from){const s=this.c.get(from)?.getAttribute('s');if(s!=null)this.cell(k).setAttribute('s',s)}
 isDate(k){const c=this.c.get(k);return typeof this.v(k)==='number'&&this.ds.has(+c.getAttribute('s'))}
}
// 数式の相対参照をずらす
const move=(f,a,b)=>{const[ac,ar]=split(a),[bc,br]=split(b),dc=col(bc)-col(ac),dr=br-ar;return f.replace(/"[^"]*"|(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\d(])/g,(m,x,c,y,r)=>c?x+(x?c:colName(col(c)+dc))+y+(y?r:+r+dr):m)};
// 合計などを計算し直す(対応: 四則・%・SUM/INT/ABS/ROUND系)。対応外の数式は un に残す
function calc(S){const done=new Map(),un=[];
 const val=k=>{if(done.has(k))return done.get(k);const f=S.f(k);if(f==null){const v=S.v(k);return typeof v==='number'?v:0}done.set(k,NaN);let v=NaN;
  try{const src=f.replace(/\$/g,'').replace(/\s/g,''),tok=src.match(/[A-Z]+\d+:[A-Z]+\d+|[A-Z]+(?=\()|[A-Z]+\d+|\d+\.?\d*|[-+*\/(),%]/g);if(!tok||tok.join('')!==src)throw 0;let i=0;
   const ex=()=>{let a=tm();while(tok[i]==='+'||tok[i]==='-')a=tok[i++]==='+'?a+tm():a-tm();return a},tm=()=>{let a=un1();while(tok[i]==='*'||tok[i]==='/')a=tok[i++]==='*'?a*un1():a/un1();return a};
   const un1=()=>{if(tok[i]==='-'){i++;return-un1()}if(tok[i]==='+'){i++;return un1()}let a=at();while(tok[i]==='%'){i++;a/=100}return a};
   const at=()=>{const t=tok[i++];if(t==='('){const a=ex();i++;return a}if(/^\d/.test(t))return+t;if(/^[A-Z]+\d+$/.test(t))return val(t);
    if(/^[A-Z]+$/.test(t)){i++;const a=[];while(tok[i]!==')'){if(/:/.test(tok[i])){const[p,q]=tok[i++].split(':').map(split);for(let r=p[1];r<=q[1];r++)for(let c=col(p[0]);c<=col(q[0]);c++)a.push(val(colName(c)+r))}else a.push(ex());if(tok[i]===',')i++}i++;
     const rd=(x,d,g)=>{const m=10**(d||0);return g(+(x*m).toPrecision(15))/m};
     switch(t){case'SUM':return a.reduce((x,y)=>x+y,0);case'INT':case'ROUNDDOWN':return t==='INT'?Math.floor(+a[0].toPrecision(15)):rd(a[0],a[1],Math.trunc);case'ABS':return Math.abs(a[0]);case'ROUND':return rd(a[0],a[1],Math.round);case'ROUNDUP':return rd(a[0],a[1],Math.ceil)}}throw 0};
   v=ex();if(i!==tok.length)throw 0}catch(e){v=NaN}
  if(Number.isNaN(v)){un.push(k);done.set(k,S.v(k)||0);return done.get(k)}done.set(k,v);return v};
 for(const k of S.c.keys())if(S.f(k)!=null){const v=val(k);if(!un.includes(k))S.setF(k,S.f(k)),setV(S,k,v)}return un}
const setV=(S,k,v)=>{const c=S.c.get(k);kids(c,'v').forEach(x=>x.remove());S.el(c,'v',String(+v.toPrecision(15)))};
async function open(u){const files=await unzip(u),get=n=>files.find(f=>f.name===n),wb=parse(get('xl/workbook.xml').data),rel=parse(get('xl/_rels/workbook.xml.rels').data),ss=get('xl/sharedStrings.xml');
 const strs=ss?kids(parse(ss.data).documentElement,'si').map(si=>[...si.getElementsByTagNameNS(NS,'t')].filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('')):[];
 const st=parse(get('xl/styles.xml').data),nf={};for(const n of st.getElementsByTagNameNS(NS,'numFmt'))nf[n.getAttribute('numFmtId')]=n.getAttribute('formatCode');
 const xfs=kids(st.getElementsByTagNameNS(NS,'cellXfs')[0],'xf'),ds=new Set(xfs.flatMap((x,i)=>{const id=+x.getAttribute('numFmtId'),c=(nf[id]||'').replace(/"[^"]*"|\[[^\]]*\]/g,'');return(id>=14&&id<=17)||(id>=27&&id<=31)||(id>=50&&id<=58)||/[yd]/i.test(c)||/m\/d/i.test(c)?[i]:[]}));
 const sheets=[...wb.getElementsByTagNameNS(NS,'sheet')].map(s=>{const t=[...rel.documentElement.children].find(r=>r.getAttribute('Id')===s.getAttributeNS(RNS,'id')).getAttribute('Target');const path=t.startsWith('/')?t.slice(1):'xl/'+t;return{title:s.getAttribute('name'),path}});
 return{files,get,wb,sheets,strs,ds}}
// 見出しの行と、明細に使える行を探す
function detect(S){for(const rn of [...S.r.keys()].sort((a,b)=>a-b)){const h={};for(const c of kids(S.r.get(rn),'c')){const k=c.getAttribute('r'),v=S.v(k);if(typeof v!=='string')continue;const t=normHead(v);for(const n in HEAD)if(!h[n]&&HEAD[n].test(t))h[n]=split(k)[0]}
  if(!(h.date&&h.name&&h.amount))continue;
  let last=rn;for(let r=rn+1;r<rn+200;r++){const cs=S.r.get(r)?kids(S.r.get(r),'c').map(c=>c.getAttribute('r')):[];if(cs.some(k=>/SUM\(/i.test(S.f(k)||'')||(typeof S.v(k)==='string'&&/(小計|合計|実費|以下余白|税)/.test(S.v(k))&&split(k)[0]!==h.name)))break;if(r>rn+60)break;last=r}
  const issue=[...S.c.keys()].filter(k=>split(k)[1]<rn&&S.isDate(k)&&S.f(k)==null);return{head:rn,cols:h,first:rn+1,last,issue}}
 return null}
const serial=(y,m,d)=>Math.round((Date.UTC(y,m-1,d)-Date.UTC(1899,11,30))/864e5);
// rows: [{y,m,d,s:分,e:分,name}]
async function fill(u,rows,o){const X=await open(u);let S,sh,M;if(o.map){sh=X.sheets.find(s=>s.title===o.map.sheet);if(!sh)throw Error('シートが見つかりません');S=new Sheet(parse(X.get(sh.path).data),X.strs,X.ds);M=o.map}else for(const s of X.sheets){const T=new Sheet(parse(X.get(s.path).data),X.strs,X.ds),m=detect(T);if(m){S=T;sh=s;M=m;break}}
 if(!M)throw Error('明細の見出しが見つかりません');const{cols:C,first,last}=M,cap=last-first+1;if(rows.length>cap)throw Object.assign(Error('行数オーバー'),{cap});
 const tq=C.qty&&S.f(C.qty+first),ta=S.f(C.amount+first),cs=Object.values(C).filter(Boolean),wk=x=>x.e-x.s-(x.b||0),useQ=C.qty&&ta&&new RegExp('\\b'+C.qty+first+'\\b').test(ta.replace(/\$/g,''));
 for(let i=0;i<cap;i++){const r=first+i,x=rows[i];
  if(x){for(const c of cs)S.style(c+r,c+first);S.setN(C.date+r,serial(x.y,x.m,x.d));S.setT(C.name+r,x.name);const rt=x.rate??o.rate;
   // fix=時間で決まらない行(日給・1件いくら・月額・足した金額)。時刻は空け、数量と単価をそのまま入れる
   if(x.fix){for(const c of[C.start,C.end])if(c&&S.c.has(c+r))S.clear(c+r);if(C.qty)S.setN(C.qty+r,x.fix.qty);if(C.price)S.setN(C.price+r,x.fix.price);ta&&useQ&&C.price?S.setF(C.amount+r,move(ta,C.amount+first,C.amount+r)):S.setN(C.amount+r,x.fix.qty*x.fix.price);continue}
   if(C.start)S.setN(C.start+r,x.s/1440);if(C.end)S.setN(C.end+r,x.e/1440);
   if(C.qty)tq&&!x.b?S.setF(C.qty+r,move(tq,C.qty+first,C.qty+r)):S.setN(C.qty+r,wk(x)/60);if(C.price)S.setN(C.price+r,rt);ta&&(!x.b||useQ)?S.setF(C.amount+r,move(ta,C.amount+first,C.amount+r)):S.setN(C.amount+r,wk(x)/60*rt)}
  else for(const c of cs)if(S.c.has(c+r))S.clear(c+r)} // 使わない行は数式も消して空欄にする
 for(const k of M.issue)S.setN(k,o.issue);
 const un=calc(S);X.get(sh.path).data=ser(S.doc);
 // 開いたときに Excel 側でも計算し直させる。古い計算順の記録は外す
 let cp=X.wb.getElementsByTagNameNS(NS,'calcPr')[0];if(!cp){cp=X.wb.createElementNS(NS,'calcPr');const a=[...X.wb.documentElement.children].filter(e=>/^(sheets|functionGroups|externalReferences|definedNames)$/.test(e.localName)).pop();a.after(cp)}cp.setAttribute('fullCalcOnLoad','1');X.get('xl/workbook.xml').data=ser(X.wb);
 for(const[n,a]of[['xl/_rels/workbook.xml.rels','Target'],['[Content_Types].xml','PartName']]){const d=parse(X.get(n).data);[...d.documentElement.children].filter(e=>/calcChain\.xml$/.test(e.getAttribute(a)||'')).forEach(e=>e.remove());X.get(n).data=ser(d)}
 const vals={};for(const k of S.c.keys())if(S.f(k)!=null&&split(k)[1]>last)vals[k]=S.v(k);
 return{data:await zip(X.files.filter(f=>f.name!=='xl/calcChain.xml')),sheet:sh.title,map:M,cap,vals,un}}

async function inspect(u){const X=await open(u);for(const s of X.sheets){const m=detect(new Sheet(parse(X.get(s.path).data),X.strs,X.ds));if(m)return{sheets:X.sheets.map(x=>x.title),map:{sheet:s.title,...m}}}return{sheets:X.sheets.map(x=>x.title),map:null}}
// 差し込んだ請求書を、Excel を使わずに HTML で描く(スマホで PDF にするため)
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function fmt(v,code){if(typeof v==='string')return v;if(v==null)return'';if(!code||code==='General')return Math.abs(v)<1e15?String(+v.toPrecision(15)):String(v);
 const sec=code.split(';'),neg=v<0&&sec[1];let c=(neg?sec[1]:v===0&&sec[2]!=null?sec[2]:sec[0]);if(neg)v=-v;
 c=c.replace(/\[\$([^\]-]*)-?[^\]]*\]/g,'"$1"').replace(/\[(Red|Black|Blue|Green|White|Color ?\d+|>|<|=)[^\]]*\]/gi,'');
 const el=/\[h+\]/i.test(c),bare=c.replace(/"[^"]*"|\\./g,'');
 if(el||/[yd]|h:|m\//i.test(bare)){const mt=Math.round(v*1440),d=new Date(Date.UTC(1899,11,30)+Math.floor(mt/1440)*864e5),H=Math.floor(mt/60),m=mt%60,p=(n,l)=>String(n).padStart(l,'0');let hr=false;
  return c.replace(/"([^"]*)"|\\(.)|_.|\[h+\]|y+|m+|d+|h+|s+|a{3,4}/gi,(t,q,e)=>{if(q!=null)return q;if(e)return e;if(t[0]==='_')return'';const k=t.toLowerCase();if(k[0]==='['){hr=true;return H}if(k[0]==='y')return k.length>2?d.getUTCFullYear():p(d.getUTCFullYear()%100,2);if(k[0]==='h'){hr=true;return p(H%24,k.length)}if(k[0]==='m'){if(hr){hr=false;return p(m,k.length)}return p(d.getUTCMonth()+1,k.length)}if(k[0]==='d')return p(d.getUTCDate(),k.length);if(k[0]==='a')return'日月火水木金土'[d.getUTCDay()]+(k.length>3?'曜日':'');return'00'}).replace(/@/g,'')}
 const pc=/%/.test(bare);if(pc)v*=100;let done=false;
 return c.replace(/"([^"]*)"|\\(.)|_.|\*.|[#0?][#0?,]*(?:\.[0#?]+)?/g,(t,q,e)=>{if(q!=null)return q;if(e)return e;if(t[0]==='_')return' ';if(t[0]==='*')return'';if(done)return'';done=true;const[a,b='']=t.split('.'),mn=(b.match(/0/g)||[]).length,r=(+(Math.abs(v)*10**b.length).toPrecision(15));
  let s=(Math.round(r)/10**b.length).toFixed(b.length);while(b.length>mn&&s.includes('.')&&s.endsWith('0')&&s.split('.')[1].length>mn)s=s.slice(0,-1);s=s.replace(/\.$/,'');let[i,f]=s.split('.');i=i.padStart((a.replace(/,/g,'').match(/0/g)||[]).length,'0');if(/,/.test(a))i=i.replace(/\B(?=(\d{3})+$)/g,',');return(v<0?'-':'')+i+(f?'.'+f:'')})}
// grid=true なら、列の記号と行の番号をふちに出す(設定画面の見本用)
async function render(u,title,grid){const X=await open(u),sh=X.sheets.find(s=>s.title===title)||X.sheets[0],doc=parse(X.get(sh.path).data),S=new Sheet(doc,X.strs,X.ds),st=parse(X.get('xl/styles.xml').data).documentElement,g=n=>kids(st,n)[0],a=(e,n)=>e&&e.getAttribute(n);
 const nf={3:'#,##0',4:'#,##0.00',1:'0',2:'0.00',9:'0%',10:'0.00%',14:'yyyy/m/d',20:'h:mm',38:'#,##0',49:'@'};if(g('numFmts'))for(const n of kids(g('numFmts'),'numFmt'))nf[a(n,'numFmtId')]=a(n,'formatCode');
 const fonts=kids(g('fonts'),'font'),fills=kids(g('fills'),'fill'),bds=kids(g('borders'),'border'),xfs=kids(g('cellXfs'),'xf');
 const color=e=>{if(!e)return null;const r=a(e,'rgb');if(r)return'#'+r.slice(-6);const t=a(e,'theme');if(t==='0')return'#fff';if(t==='1')return'#000';const i=+a(e,'indexed');return{9:'#fff',22:'#c0c0c0',23:'#808080',10:'#f00',12:'#00f'}[i]||null};
 const el=n=>doc.getElementsByTagNameNS(NS,n)[0],sf=el('sheetFormatPr'),dw=+a(sf,'defaultColWidth')||+a(sf,'baseColWidth')+.71||8.71,dh=+a(sf,'defaultRowHeight')||15;
 const cw=n=>{const c=[...doc.getElementsByTagNameNS(NS,'col')].find(c=>+a(c,'min')<=n&&n<=+a(c,'max'));return(c?a(c,'hidden')==='1'?0:+a(c,'width')||dw:dw)*7*.75},rh=n=>{const r=S.r.get(n);return r?a(r,'hidden')==='1'?0:+a(r,'ht')||dh:dh};
 // 印刷範囲。指定がなければ、文字か罫線のある範囲
 const si=X.sheets.indexOf(sh),pa=[...X.wb.getElementsByTagNameNS(NS,'definedName')].find(d=>a(d,'name')==='_xlnm.Print_Area'&&+a(d,'localSheetId')===si);let R;
 const mer=[...doc.getElementsByTagNameNS(NS,'mergeCell')].map(m=>a(m,'ref').split(':').map(split)).map(([p,q])=>({k:p.join(''),c1:col(p[0]),r1:p[1],c2:col(q[0]),r2:q[1]}));
 if(pa){const m=pa.textContent.split('!').pop().replace(/\$/g,'').split(':').map(split);R=[col(m[0][0]),m[0][1],col(m[1][0]),m[1][1]]}else{R=[1,1,1,1];for(const[k,c]of S.c){const[cn,r]=split(k),b=bds[+a(xfs[+a(c,'s')||0],'borderId')],has=S.v(k)!=null||(b&&[...b.children].some(e=>a(e,'style')));if(has){R[2]=Math.max(R[2],col(cn));R[3]=Math.max(R[3],r)}}}
 const xs=[0],ys=[0];for(let c=R[0];c<=R[2];c++)xs.push(xs.at(-1)+cw(c));for(let r=R[1];r<=R[3];r++)ys.push(ys.at(-1)+rh(r));const W=xs.at(-1),H=ys.at(-1),x=c=>xs[Math.max(0,Math.min(xs.length-1,c-R[0]))],y=r=>ys[Math.max(0,Math.min(ys.length-1,r-R[1]))];
 const mg=el('pageMargins'),pm=n=>(+a(mg,n)||.7)*72,ls=a(el('pageSetup'),'orientation')==='landscape',PW=ls?842:595,PH=ls?595:842,z=Math.min(1,(PW-pm('left')-pm('right'))/W,(PH-pm('top')-pm('bottom'))/H);
 const inM={};for(const m of mer)for(let r=m.r1;r<=m.r2;r++)for(let c=m.c1;c<=m.c2;c++)inM[colName(c)+r]=m;
 let bg='',ln='',tx='';const bw={thin:.6,hair:.3,medium:1.4,thick:2,double:1.4,dotted:.5,dashed:.6},L=(x1,y1,x2,y2,s,c)=>{ln+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c||'#000'}" stroke-width="${bw[s]||.8}" stroke-linecap="square"${/dot|dash|hair/i.test(s)?' stroke-dasharray="1.5 1.5" stroke-linecap="butt"':''}/>`};
 for(let r=R[1];r<=R[3];r++)for(let c=R[0];c<=R[2];c++){const k=colName(c)+r,e=S.c.get(k);if(!e||!rh(r)||!cw(c))continue;const xf=xfs[+a(e,'s')||0],m=inM[k],x1=x(c),y1=y(r),x2=x(c+1),y2=y(r+1);
  const b=bds[+a(xf,'borderId')];if(b)for(const s of b.children){const t=a(s,'style');if(!t)continue;const q=color(kids(s,'color')[0]);if(s.localName==='left'&&(!m||m.c1===c))L(x1,y1,x1,y2,t,q);if(s.localName==='right'&&(!m||m.c2===c))L(x2,y1,x2,y2,t,q);if(s.localName==='top'&&(!m||m.r1===r))L(x1,y1,x2,y1,t,q);if(s.localName==='bottom'&&(!m||m.r2===r))L(x1,y2,x2,y2,t,q);if(s.localName==='diagonal'&&(!m||m.k===k)){const X2=m?x(m.c2+1):x2,Y2=m?y(m.r2+1):y2;if(a(b,'diagonalUp')==='1')L(x1,Y2,X2,y1,t,q);if(a(b,'diagonalDown')==='1')L(x1,y1,X2,Y2,t,q)}}
  if(m&&m.k!==k)continue;const X2=m?x(m.c2+1):x2,Y2=m?y(m.r2+1):y2,pf=kids(fills[+a(xf,'fillId')],'patternFill')[0],fc=pf&&a(pf,'patternType')==='solid'&&color(kids(pf,'fgColor')[0]);if(fc)bg+=`<rect x="${x1}" y="${y1}" width="${X2-x1}" height="${Y2-y1}" fill="${fc}"/>`;
  const v=S.v(k),t=fmt(v,nf[+a(xf,'numFmtId')]);if(t==='')continue;const F=fonts[+a(xf,'fontId')],f=n=>kids(F,n)[0],al=kids(xf,'alignment')[0],wr=a(al,'wrapText')==='1'||/\n/.test(t),ha=a(al,'horizontal'),h=/center/i.test(ha)?'center':ha==='right'?'flex-end':ha==='left'||typeof v==='string'?'flex-start':'flex-end',va={top:'flex-start',center:'center'}[a(al,'vertical')]||'flex-end',ind=(+a(al,'indent')||0)*7;
  // 左寄せの文字は、右どなりが空ならはみ出してよい
  let w=X2-x1;if(!wr&&!m&&h==='flex-start'&&typeof v==='string')for(let c2=c+1;c2<=R[2]&&S.v(colName(c2)+r)==null&&!inM[colName(c2)+r];c2++)w+=cw(c2);
  const un=f('u'),cl=color(f('color')),fs=+a(f('sz'),'val')||11,sk=a(al,'shrinkToFit')==='1';
  tx+=`<div class="c${sk?' sk':''}" data-k="${k}" style="left:${x1}px;top:${y1}px;width:${w}px;height:${Y2-y1}px;justify-content:${h};align-items:${va};font-size:${fs}px;${f('b')?'font-weight:700;':''}${f('i')?'font-style:italic;':''}${un?'text-decoration:underline;':''}${cl?`color:${cl};`:''}padding:0 ${h==='flex-end'?2+ind:2}px 0 ${h==='flex-start'?2+ind:2}px"><span style="white-space:${wr&&!/\n/.test(t.trim())?'pre-wrap':'pre'};text-align:${{center:'center','flex-end':'right'}[h]||'left'}">${esc(wr?t.replace(/\s+$/,''):t)}</span></div>`}
 const cen=a(el('printOptions'),'horizontalCentered')==='1',lx0=cen?(PW-W*z)/2:pm('left'),lx=grid?Math.max(lx0,26):lx0,ty=grid?Math.max(pm('top'),20):pm('top');
 if(grid){const fs=11/z,T=(x,y,t,n)=>`<text x="${x}" y="${y}" text-anchor="${n}" font-size="${fs}" font-weight="700" fill="#2563eb">${t}</text>`;for(let c=R[0];c<=R[2];c++)if(cw(c)*z>5)ln+=T((x(c)+x(c+1))/2,-5/z,colName(c),'middle');for(let r=R[1];r<=R[3];r++)if(rh(r)*z>5)ln+=T(-5/z,(y(r)+y(r+1))/2+fs*.35,r,'end')}
 return{page:[PW,PH],html:`<div class="pg" style="width:${PW}px;height:${PH}px"><div style="position:absolute;left:${lx}px;top:${ty}px;width:${W}px;height:${H}px;transform:scale(${z});transform-origin:0 0"><svg width="${W}" height="${H}" style="position:absolute;overflow:visible">${bg}${ln}</svg>${tx}</div></div>`}}
// 枠に入らない文字は、切らずに縮める
const fit=root=>root.querySelectorAll('.c').forEach(d=>{const s=d.firstChild,p=d.clientWidth-4,q=s.offsetWidth;if(q>p&&q)s.style.zoom=Math.max(.5,p/q)});

return{fill,render,inspect,fit,serial,zip}})();

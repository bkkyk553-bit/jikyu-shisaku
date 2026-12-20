// 音。効果音は snd.js(SndData)、BGMは bgm.js(BgmData)。どちらもこのアプリの中だけで鳴る(通信なし)
// 最初は「なし」。えらんだ設定は残る。画面に触るまで鳴らせないので、「あり」のままなら最初に触った時に準備する
var Snd=(()=>{
 const KEY='jikyu-snd',SV={step:.22,tap:.3,letter:.45,hit:.5,shot:.4,coin:.4,item:.5},GAP=.024; // mp3は頭に約25msの空きができるので飛ばす
 let ac=null,out=null,bus=null,on=false,buf={},last={},bb=null,now=null,want=null,pos={},yen0=null;
 try{on=localStorage.getItem(KEY)==='1'}catch(e){}
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
 // 古い iPhone にも合わせて、終わったら呼ぶ形で読む
 const dec=s=>new Promise((y,n)=>{const p=ac.decodeAudioData(bytes(s),y,n);if(p&&p.catch)p.catch(n)});
 function wake(){if(!on)return false;try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createDynamicsCompressor();out.threshold.value=-10;out.ratio.value=6;out.connect(ac.destination);bus=ac.createGain();bus.gain.value=.42;bus.connect(out);
   for(const k in window.SndData||{})dec(SndData[k]).then(b=>buf[k]=b,()=>{})}
  if(ac.state!=='running'&&!document.hidden)ac.resume().catch(()=>{})}catch(e){on=false}return on}
 const set=v=>{on=!!v;try{localStorage.setItem(KEY,on?'1':'')}catch(e){}if(on)wake();else{stop(.1)}tick();return on};
 // 効果音。鳴らせたら true(まだ読めていない時は false。呼んだ側が計算の音で代わりに鳴らす)
 const se=(k,o={})=>{if(!on||!ac)return true;const b=buf[k];if(!b)return false;const t=ac.currentTime;if(t-(last[k]??-9)<.05)return true;last[k]=t;
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=o.r||1;g.gain.value=(SV[k]||.6)*(o.v||1);s.connect(g).connect(out);s.start(t,GAP);return true};
 function stop(f=.5){if(!now)return;const n=now,t=ac.currentTime;now=null;const L=n.b-n.a,e=t-n.t+n.o;pos[n.k]=e<n.b?e:n.a+(e-n.a)%L;n.g.gain.cancelScheduledValues(t);n.g.gain.setValueAtTime(n.g.gain.value,t);n.g.gain.linearRampToValueAtTime(0,t+f);n.s.stop(t+f+.05)}
 async function play(k){want=k;if(now&&now.k===k)return;stop(k?.35:.6);if(!k||!window.BgmData||!BgmData[k])return;
  const d=BgmData[k];if(!bb||bb.k!==k){let b;try{b=await dec(d.d)}catch(e){return}if(want!==k||!on||now)return;bb={k,b}}
  const s=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime,o=/^d/.test(k)&&pos[k]||GAP; // ダンジョンの曲は、戦いのあと続きから
  s.buffer=bb.b;s.loop=true;s.loopStart=d.a+GAP;s.loopEnd=d.b+GAP;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+(o>GAP?.6:.05));s.connect(g).connect(bus);s.start(t,o);now={k,s,g,t,o,a:d.a+GAP,b:d.b+GAP}}
 const seen=e=>!!e&&e.getClientRects().length>0;
 // 今の画面に合う曲
 const scene=()=>{if(document.hidden)return null;if(seen(document.querySelector('#btl')))return BattleUI.bgm;const c=document.querySelector('#dC');return seen(c)?c.dataset.bgm:null};
 function tick(){if(!on||!ac){want=null;return}const k=scene();if(k!==want)play(k);
  bus.gain.setTargetAtTime(BattleUI.hush?.16:.42,ac.currentTime,.15); // ひと休み・ダコカ選びの間は小さく
  // 金額が1,000円ふえるたびに1回
  const y=document.getElementById('yen'),v=seen(y)?+y.textContent.replace(/[^\d.]/g,''):NaN;if(!isNaN(v)){const n=Math.floor(v/1000);if(yen0!=null&&n===yen0+1)se('coin');yen0=n}else yen0=null}
 setInterval(tick,250);
 for(const e of['click','touchend'])addEventListener(e,wake,{passive:true,capture:true});
 document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden){stop(.05);want=null;ac.suspend().catch(()=>{})}else if(on)ac.resume().catch(()=>{})});
 // ボタンの音は、下のタブとモンスターの画面だけ。専用の音があるボタンは鳴らさない
 addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('nav button,#bt button');if(b&&!b.disabled&&!b.closest('.pad')&&!b.matches('[data-h],#fire,#pick,#sGo,#dN'))se('tap')},true);
 // 音の「あり / なし」ボタン(どの画面でも [data-snd] で同じ動き)
 const label=()=>`音: ${on?'あり':'なし'}`,paint=()=>document.querySelectorAll('[data-snd]').forEach(b=>{b.textContent=label();b.setAttribute('aria-pressed',on)});
 addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-snd]');if(b){set(!on);paint()}});
 addEventListener('DOMContentLoaded',paint);
 return{set,se,paint,label,wake,get on(){return on},get ac(){return ac},get ready(){return on&&!!ac},get state(){return{on,ctx:ac&&ac.state,se:Object.keys(buf).length,now:now&&now.k,want}}}})();

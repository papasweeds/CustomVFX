"use strict";
// Mini player in the header: four endless generative moods synthesised with Web Audio (no recordings).
// Every eight bars a mood re-rolls its chords, pattern and layers, so it keeps changing.
(function(){
const $=id=>document.getElementById(id),G=[["lofi","Lo-fi hip hop"],["ambient","Ambient"],["cyber","Cyber"],["focus","Calm power"]];
let sil=null,fr=0,offT=0,AC=null,an=null,master=null,bus=null,timer=0,cur="lofi",playing=false,step=0,next=0,bar=0,beats=[],unlocked=false;
try{const s=JSON.parse(localStorage.getItem("cvfx.music.v1")||"{}");if(s&&G.some(g=>g[0]===s.g))cur=s.g;if(s&&typeof s.v==="number")$("mpVol").value=s.v}catch(e){}
const save=()=>{try{localStorage.setItem("cvfx.music.v1",JSON.stringify({g:cur,v:+$("mpVol").value}))}catch(e){}};
const hz=m=>440*Math.pow(2,(m-69)/12),rnd=a=>a[Math.floor(Math.random()*a.length)];
let seed=Math.floor(Math.random()*1e6);
// deterministic pick inside one eight-bar section, so a section sounds like a phrase rather than noise
const sr=(sec,salt)=>{let x=Math.sin((seed+sec*131+salt*17)*12.9898)*43758.5453;return x-Math.floor(x)},pick=(a,sec,salt)=>a[Math.floor(sr(sec,salt)*a.length)];
function init(){if(AC)return;AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=0;an=AC.createAnalyser();an.fftSize=256;an.smoothingTimeConstant=0.8;master.connect(an);an.connect(AC.destination);
  bus=AC.createGain();const d=AC.createDelay(1.5),fb=AC.createGain(),lp=AC.createBiquadFilter();d.delayTime.value=0.42;fb.gain.value=0.38;lp.type="lowpass";lp.frequency.value=2400;
  bus.connect(master);bus.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);lp.connect(master)}
function tone(t,f,dur,type,vol,cut,att){const o=AC.createOscillator(),g=AC.createGain(),fl=AC.createBiquadFilter();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=(Math.random()-0.5)*14;fl.type="lowpass";fl.frequency.value=cut;
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+(att||0.02));g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(fl);fl.connect(g);g.connect(bus);o.start(t);o.stop(t+dur+0.05)}
function kick(t,vol){beats.push(t);const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(42,t+0.14);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.3);o.connect(g);g.connect(master);o.start(t);o.stop(t+0.32)}
let nbuf=null;function noise(t,dur,vol,hp){if(!nbuf){nbuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();s.buffer=nbuf;f.type="highpass";f.frequency.value=hp;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random()*0.5,dur+0.02)}
const LOFI=[[[57,60,64,67],[53,57,60,64],[55,59,62,65],[52,55,59,62]],[[50,53,57,60],[55,58,62,65],[48,52,55,59],[57,60,64,67]],[[53,57,60,64],[52,55,59,62],[50,53,57,60],[55,59,62,65]],[[48,52,55,59],[57,60,64,67],[53,57,60,64],[55,58,62,65]]];
const CYB=[[45,45,41,43],[40,40,43,38],[45,48,43,41],[38,38,41,36]],ARP=[[0,12,7,12,3,12,7,10],[0,7,12,7,15,12,7,3],[0,3,7,10,12,10,7,3],[12,0,12,7,0,10,7,3]];
const FOC=[[38,38,36,41],[36,36,43,41],[40,38,36,38],[33,36,38,36]];
const MOOD={
  lofi:{dt:60/74/4,per:16,run(t,s,sec){const ch=pick(LOFI,sec,1)[bar%4],i=s%16,quiet=sec%4===3&&bar%8<2,motif=[0,2,3,1,2,0,3,2].map((n,k)=>sr(sec,20+k)<0.45?ch[n]+12:null);
    if(i===0){ch.forEach((m,k)=>tone(t+k*0.03,hz(m),2.9,pick(["triangle","sine"],sec,2),0.05,900,0.06));tone(t,hz(ch[0]-12),1.6,"sine",0.07,300,0.02)}
    if(!quiet&&(i===0||i===(sr(sec,3)<0.5?10:7)))kick(t,0.32);else if(quiet&&i===0)beats.push(t);if(!quiet&&(i===4||i===12))noise(t,0.16,0.07,1800);
    if(i%2===0)noise(t+(i%4?0.03:0),0.04,0.022,7000);if(i%2===0&&motif[i/2]!=null)tone(t,hz(motif[i/2]),0.45,"sine",0.04,1900);if(Math.random()<0.3)noise(t+Math.random()*0.1,0.012,0.012,3000)}},
  ambient:{dt:1.6,per:4,run(t,s,sec){const sc=pick([[45,52,57,59,60,64,67,69,72],[43,50,55,57,62,65,67,70,74],[48,55,60,62,64,67,71,72,76],[41,48,53,56,60,63,65,68,72]],sec,1);beats.push(t);
    if(s%2===0)tone(t,hz(rnd(sc)),9,"sine",0.05,1400,3);if(s%3===0)tone(t,hz(rnd(sc)-12),12,"triangle",0.04,500,4);if(Math.random()<0.3)tone(t+0.4,hz(rnd(sc)+12),5,"sine",0.02,2600,1.5);
    if(sec%3===1&&s%4===1)[0,1,2].forEach(k=>tone(t+k*0.35,hz(sc[4+k]+12),2.4,"sine",0.018,3200,0.4))}},
  cyber:{dt:60/104/4,per:16,run(t,s,sec){const root=pick(CYB,sec,1)[bar%4],arp=pick(ARP,sec,2),i=s%16,brk=sec%4===2&&bar%8<2;tone(t,hz(root+arp[i%8]),0.16,"sawtooth",0.035,700+500*Math.sin(s/11),0.005);
    if(!brk&&i%4===0)kick(t,0.26);else if(brk&&i===0)beats.push(t);if(i%4===2)noise(t,0.03,0.02,8000);if(sec%2===1&&i%2===1)noise(t,0.015,0.012,9500);if(bar%8===7&&i>=12)noise(t,0.02,0.02,6000);
    if(i===0)[0,3,7].forEach(k=>tone(t,hz(root+12+k),2.2,"square",0.012,900,0.3));if(sr(sec,5+i)<0.12)tone(t,hz(root+24+pick([0,3,7,10],sec,i)),0.25,"square",0.02,3000)}},
  focus:{dt:60/60/2,per:8,run(t,s,sec){const root=pick(FOC,sec,1)[bar%4],i=s%8;if(i%2===0)kick(t,0.22);if(i===0){tone(t,hz(root),4.2,"sawtooth",0.05,260,0.8);tone(t,hz(root+7),4.2,"sawtooth",0.035,320,1.2);if(sec%2===1)tone(t,hz(root+12),4.2,"triangle",0.025,600,1.4)}
    if(i===4)tone(t,hz(root+12),3,"triangle",0.03,700,1);if(i%2===0&&sr(sec,10+i)<0.4)tone(t,hz(root+pick([19,22,24,26],sec,30+i)),2.2,"sine",0.03,1500,0.4);if(sec%3===2&&i===6)noise(t,0.5,0.01,5000)}}};
// after the browser held the timer back (background tab, sleep) notes are not all played at once: the music picks up from now
function tick(){const M=MOOD[cur];if(next<AC.currentTime-0.1)next=AC.currentTime+0.05;while(next<AC.currentTime+0.25){M.run(next,step,Math.floor(bar/8));step++;if(step%M.per===0)bar++;next+=M.dt}}
function vol(){if(master)master.gain.setTargetAtTime(playing?Math.pow(+$("mpVol").value/100,1.6)*0.9:0,AC.currentTime,0.25)}
// phones: iOS mutes Web Audio while the ring switch is on silent unless the page is in "playback" mode
function unlock(){if(unlocked)return;unlocked=true;try{if(navigator.audioSession)navigator.audioSession.type="playback"}catch(e){}
  try{const a=sil=new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=");a.loop=true;a.setAttribute("playsinline","");a.volume=0.001;const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}
  try{const b=AC.createBuffer(1,1,22050),src=AC.createBufferSource();src.buffer=b;src.connect(AC.destination);src.start(0)}catch(e){}}
function play(on){init();unlock();playing=on;clearTimeout(offT);if(on){if(sil&&sil.paused){const p=sil.play();if(p&&p.catch)p.catch(()=>{})}loop()}else offT=setTimeout(()=>{if(playing)return;if(sil)sil.pause();if(AC&&AC.state==="running")AC.suspend().catch(()=>{})},1500);if(AC.state!=="running"){const r=AC.resume();if(r&&r.then)r.then(()=>{if(playing){next=AC.currentTime+0.08;vol()}}).catch(()=>{})}
  clearInterval(timer);beats=[];if(on){step=0;bar=0;seed=Math.floor(Math.random()*1e6);next=AC.currentTime+0.08;timer=setInterval(tick,90);tick()}vol();ui()}
const ICO=p=>"<svg viewBox='0 0 20 20' aria-hidden='true'><path d='"+p+"'/></svg>",BEAT={lofi:60/74,ambient:3.2,cyber:60/104,focus:1};
function ui(){$("mpPlay").innerHTML=ICO(playing?"M5.5 4.5h3v11h-3zM11.5 4.5h3v11h-3z":"M7 4.5v11l8.5-5.5z");const b=$("mpBtn");b.classList.toggle("on",playing);b.classList.toggle("live",playing);$("mpViz").className="viz "+cur;
  document.querySelector(".mp").style.setProperty("--bt",BEAT[cur]+"s");
  [...$("mpG").children].forEach(x=>{const on=x.dataset.g===cur;x.setAttribute("aria-pressed",on);x.classList.toggle("live",on&&playing)});
  $("mpG").style.setProperty("--i",G.findIndex(g=>g[0]===cur));$("mpName").textContent=G.find(g=>g[0]===cur)[1]}
G.forEach(([id,name])=>{const b=document.createElement("button");b.dataset.g=id;b.title=name;b.setAttribute("aria-label",name);b.innerHTML="<span class='viz "+id+"'><i></i><i></i><i></i><i></i></span>";b.onclick=()=>{cur=id;save();play(true)};$("mpG").appendChild(b)});
$("mpPlay").onclick=()=>play(!playing);const volP=()=>$("mpVol").style.setProperty("--p",$("mpVol").value+"%");$("mpVol").oninput=()=>{vol();save();volP()};
const pop=$("mpPop"),btn=$("mpBtn"),close=()=>{pop.hidden=true;btn.setAttribute("aria-expanded","false")};
btn.onclick=e=>{e.stopPropagation();pop.hidden=!pop.hidden;btn.setAttribute("aria-expanded",String(!pop.hidden));if(!pop.hidden)loop()};
document.addEventListener("pointerdown",e=>{if(!pop.hidden&&!e.target.closest(".mp"))close()});addEventListener("blur",()=>{if(!pop.hidden)close()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!pop.hidden){close();btn.focus()}});
/* visualiser on a white square: one procedural drawing per mood with glow and transparency,
   driven by the sound's spectrum and by every scheduled beat */
const wv=$("mpWave"),wx=wv.getContext("2d"),fd=new Uint8Array(128),lev=[0,0,0],sm=new Float32Array(16),pk=new Float32Array(16);let ph=0,bp=0,rings=[],dots=[];
for(let i=0;i<26;i++)dots.push({a:Math.random()*6.283,r:0.2+Math.random()*0.75,s:0.3+Math.random()*0.9,z:1+Math.random()*2.5});
const glow=(c,b)=>{wx.shadowColor=c;wx.shadowBlur=b},noGlow=()=>{wx.shadowBlur=0;wx.shadowColor="transparent"};
/* state and helpers for the four pictures */
let fc=0,bc=0,gl=0,stk=[],bgc="#ff2e88",km=1,ka=0,kb=0,slog="",slT=0,slI=0;const pic=[0,3,4,2];
const rnf=(a,b)=>a+Math.random()*(b-a),pickR=a=>a[(Math.random()*a.length)|0],INK="#111114",CMY=["#00b7ff","#ff2e88","#ffd400","#7a3cff","#00d68f","#ff5a1f"],WORDS=["LO-FI","CHILL","TAPE","BOOM BAP","94.7 FM","ZZZ","REC","SIDE B","♪ ♫","NICE","LOOP","HISS"];
const KN=[[2,3],[3,4],[2,5],[3,5],[4,5],[3,7],[1,4]],SCR="█▓▒░#/<>01",grain=[];for(let i=0;i<150;i++)grain.push([Math.random()*6.283,Math.sqrt(Math.random()),0.4+Math.random(),0.8+Math.random()*1.8]);
const SLOG={ru:["НЕТ ВОЙНЕ","СВОБОДУ УКРАИНЕ","МИРУ — МИР","ПУТИН ХУЙЛО","СВОБОДУ ПОЛИТЗАКЛЮЧЁННЫМ","РОССИЯ БУДЕТ СВОБОДНОЙ","СЛАВА УКРАИНЕ"],en:["NO WAR","FREE UKRAINE","STAND WITH UKRAINE","PUTIN KHUYLO","FREE POLITICAL PRISONERS","PEACE NOW","SLAVA UKRAINI"],uk:["НІ ВІЙНІ","СЛАВА УКРАЇНІ","ВОЛЮ УКРАЇНІ","ПУТІН ХУЙЛО","МИРУ — МИР","РАЗОМ ДО ПЕРЕМОГИ","ГЕРОЯМ СЛАВА"]};
function nextSlog(){let l="ru";try{l=JSON.parse(localStorage.getItem("cvfx.prefs.v1")||"{}").lang||"ru"}catch(e){}const a=SLOG[l]||SLOG.ru;slog=a[slI++%a.length];slT=0}
const mkS=()=>({t:(Math.random()*8)|0,x:rnf(0.12,0.88),y:rnf(0.2,0.76),s:rnf(0.065,0.135),r:rnf(-0.5,0.5),c:pickR(CMY),c2:pickR(CMY),o:Math.random()<0.6,w:pickR(WORDS),b:1,jx:0,jy:0,jr:0});
for(let i=0;i<10;i++){const q=mkS();q.b=0;stk.push(q)}nextSlog();
function onBeat(){bc++;if(cur==="lofi"){gl=1;for(let i=0;i<(bc%4===0?4:2);i++)stk[(Math.random()*stk.length)|0]=mkS();if(bc%8===0)bgc=pickR(CMY)}
  else if(cur==="cyber"){if(bc%2===0)pic[(bc/2)%4]=(Math.random()*7)|0;if(bc%8===0)nextSlog()}
  else if(cur==="focus"){if(bc%8===0&&km>=1){ka=kb;kb=(kb+1+((Math.random()*(KN.length-1))|0))%KN.length;km=0}}}
function sPath(t,S){wx.beginPath();
  if(t===0){for(let i=0;i<24;i++){const a=i/24*6.283,r=S*(i%2?0.62:1);wx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}wx.closePath()}
  else if(t===1){wx.ellipse(0,0,S*1.15,S*0.75,0,0,6.283);wx.moveTo(-S*0.5,S*0.55);wx.lineTo(-S*0.85,S*1.15);wx.lineTo(-S*0.1,S*0.7);wx.closePath()}
  else if(t===2){[[.15,-1],[-.55,.1],[-.05,.1],[-.3,1],[.55,-.2],[.05,-.2]].forEach(p=>wx.lineTo(p[0]*S,p[1]*S));wx.closePath()}
  else if(t===3)wx.arc(0,0,S,0,6.283);
  else if(t===4){[[-1,-.3],[.2,-.3],[.2,-.75],[1,0],[.2,.75],[.2,.3],[-1,.3]].forEach(p=>wx.lineTo(p[0]*S,p[1]*S));wx.closePath()}
  else if(t===5)wx.roundRect(-S*1.2,-S*0.5,S*2.4,S,S*0.18);
  else if(t===6)wx.rect(-S,-S*0.7,S*2,S*1.4);
  else{for(let i=0;i<10;i++){const a=i/10*6.283-1.571,r=S*(i%2?0.45:1);wx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}wx.closePath()}}
function sInner(q,S){
  if(q.t===3||q.t===0||q.t===7&&q.o){wx.save();sPath(q.t,S);wx.clip();wx.fillStyle=q.t===3?INK:q.c2;const st=S*0.2;for(let y=-S;y<=S;y+=st)for(let x=-S;x<=S;x+=st){const r=st*0.52*(x+S)/(2*S)*(0.7+0.7*lev[1]);if(r>0.6){wx.beginPath();wx.arc(x+(Math.round(y/st)&1?st/2:0),y,r,0,6.283);wx.fill()}}wx.restore()}
  else if(q.t===6){wx.save();sPath(6,S);wx.clip();wx.strokeStyle=INK;wx.lineWidth=3;wx.beginPath();for(let x=-S*2;x<S*2;x+=S*0.22){wx.moveTo(x,-S);wx.lineTo(x+S,S)}wx.stroke();wx.restore()}
  if(q.t===1||q.t===5){wx.font="italic 900 "+S*0.55+"px Inter,system-ui,sans-serif";const k=Math.min(1,S*1.9/wx.measureText(q.w).width);wx.font="italic 900 "+S*0.55*k+"px Inter,system-ui,sans-serif";wx.textAlign="center";wx.textBaseline="middle";wx.fillStyle=INK;wx.fillText(q.w,0,S*0.03)}}
function drawS(q,W,H){const S=q.s*W*(1+0.45*q.b+0.12*lev[0]);wx.save();wx.translate(q.x*W+q.jx,q.y*H+q.jy);wx.rotate(q.r+q.jr+q.b*0.3);wx.lineJoin="round";
  if(q.o){sPath(q.t,S);wx.lineWidth=S*0.24+9;wx.strokeStyle="#fff";wx.shadowColor="rgba(0,0,0,.22)";wx.shadowBlur=10;wx.shadowOffsetY=4;wx.stroke();noGlow();wx.shadowOffsetY=0;wx.fillStyle=q.t===1||q.t===5?"#fff":q.c;if(q.t===5)wx.fillStyle=q.c;wx.fill();sInner(q,S);sPath(q.t,S);wx.lineWidth=Math.max(4,S*0.085);wx.strokeStyle=INK;wx.stroke()}
  else{wx.globalCompositeOperation="multiply";wx.globalAlpha=0.72;wx.translate(-5,-3);sPath(q.t,S);wx.fillStyle=q.c;wx.fill();wx.translate(10,6);sPath(q.t,S);wx.fillStyle=q.c2;wx.fill();wx.translate(-5,-3);wx.globalAlpha=1;wx.globalCompositeOperation="source-over";sInner(q,S)}
  wx.restore()}
function glyph(k,r){wx.beginPath();const poly=(n,rr,a0)=>{for(let i=0;i<=n;i++){const a=a0+i/n*6.283;wx[i?"lineTo":"moveTo"](Math.cos(a)*rr,Math.sin(a)*rr)}};
  if(k===0){wx.arc(0,0,r*0.5,0,6.283);for(let i=0;i<8;i++){const a=i/8*6.283;wx.moveTo(Math.cos(a)*r*0.7,Math.sin(a)*r*0.7);wx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}}
  else if(k===1){poly(3,r,-1.571);wx.moveTo(0,-r*0.3);wx.lineTo(0,r*0.15)}
  else if(k===2){poly(6,r,0);wx.moveTo(r*0.3,0);wx.arc(0,0,r*0.3,0,6.283)}
  else if(k===3){wx.arc(0,0,r*0.7,0,6.283);wx.moveTo(-r,0);wx.lineTo(-r*0.35,0);wx.moveTo(r*0.35,0);wx.lineTo(r,0);wx.moveTo(0,-r);wx.lineTo(0,-r*0.35);wx.moveTo(0,r*0.35);wx.lineTo(0,r)}
  else if(k===4){wx.arc(0,0,r,0,6.283);wx.moveTo(0,-r);wx.lineTo(0,r);wx.moveTo(0,0);wx.lineTo(-r*0.707,r*0.707);wx.moveTo(0,0);wx.lineTo(r*0.707,r*0.707)}
  else if(k===5){for(let i=0;i<3;i++){const a=i/3*6.283-1.571;wx.moveTo(Math.cos(a)*r*0.35,Math.sin(a)*r*0.35);wx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}wx.moveTo(r*0.35,0);wx.arc(0,0,r*0.35,0,6.283)}
  else{poly(4,r,0);poly(4,r*0.5,0.785)}
  wx.stroke()}
// beats that passed while the popup was closed are dropped, so reopening it does not replay an hour of them in one frame
function due(){if(typeof AC==="undefined"||!AC)return 0;let k=0;while(k<beats.length&&beats[k]<=AC.currentTime)k++;if(k)beats.splice(0,k);return k}
function loop(){if(!fr){due();fr=requestAnimationFrame(frame)}}
function frame(){fr=0;if(pop.hidden&&!playing){due();return}fr=requestAnimationFrame(frame);if(pop.hidden){due();return}const W=wv.width,H=wv.height,cx=W/2,cy=H*0.47;
  if(an&&playing){an.getByteFrequencyData(fd);const band=(a,b)=>{let s=0;for(let i=a;i<b;i++)s+=fd[i];return s/(b-a)/255};[band(1,6),band(6,24),band(24,80)].forEach((v,i)=>{lev[i]+=(Math.min(1,Math.pow(v,0.7)*(1.6+i*0.9))-lev[i])*0.3});
    for(let i=0;i<16;i++){let m=0;for(let k=0;k<4;k++)m=Math.max(m,fd[1+i*4+k]);const v=Math.min(1,Math.pow(m/255,0.7)*(1.25+i*0.09)+bp*0.12);sm[i]+=(v-sm[i])*0.4;pk[i]=Math.max(pk[i]-0.012,sm[i])}
    if(due()){bp=1;if(rings.length<12)rings.push(0);onBeat()}}
  else{for(let i=0;i<3;i++)lev[i]+=(0.08-lev[i])*0.06;for(let i=0;i<16;i++){sm[i]+=(0.06+0.04*Math.sin(ph*2+i)-sm[i])*0.08;pk[i]=Math.max(pk[i]-0.01,sm[i])}}
  bp*=0.9;ph+=playing?0.035:0.01;rings=rings.map(r=>r+0.016).filter(r=>r<1);wx.globalCompositeOperation="source-over";wx.globalAlpha=1;noGlow();wx.fillStyle="#fff";wx.fillRect(0,0,W,H);
  fc++;
  if(cur==="lofi"){ // comic-print collage: stickers and flat off-register prints, halftone, hatching, redrawn "on twos", glitching on the beat
    wx.fillStyle=bgc;for(let y=0;y<H;y+=22)for(let x=0;x<W;x+=22){const d=(Math.sin(x*0.009+ph*0.4)+Math.cos(y*0.011-ph*0.3)+2)/4,r=9*d*d*(0.5+0.8*lev[0]);if(r>0.7){wx.globalAlpha=0.16;wx.beginPath();wx.arc(x+((y/22)&1?11:0),y,r,0,6.283);wx.fill()}}wx.globalAlpha=1;
    if(fc%5===0)stk.forEach(q=>{q.jx=rnf(-3,3);q.jy=rnf(-3,3);q.jr=rnf(-0.04,0.04)});
    stk.forEach(q=>{drawS(q,W,H);q.b*=0.8});
    if(gl>0.06){for(let i=0;i<5;i++){const y=rnf(H*0.14,H*0.8),h=rnf(6,38),dx=rnf(-46,46)*gl;wx.drawImage(wv,0,y,W,h,dx,y,W,h)}
      wx.globalCompositeOperation="multiply";wx.globalAlpha=0.8;wx.fillStyle=pickR(CMY);wx.fillRect(0,rnf(H*0.15,H*0.8),W,rnf(3,14));wx.fillStyle=pickR(CMY);wx.fillRect(rnf(0,W*0.6),rnf(H*0.15,H*0.8),W*0.4,rnf(2,8));wx.globalAlpha=1;wx.globalCompositeOperation="source-over";gl*=0.78}}
  else if(cur==="ambient"){ // one liquid orb: slow colour drift, three textures cross-fading, swelling with the sound
    const hue=(200+ph*7)%360,R=W*(0.2+0.06*lev[0]+0.03*bp),w3=[0,1,2].map(k=>Math.pow(Math.max(0,Math.cos(ph*0.13-k*2.094)),1.5));
    const blob=(k,ox,oy,sh)=>{wx.beginPath();for(let i=0;i<=96;i++){const t=i/96*6.283,r=R*k*(1+0.07*Math.sin(2*t+ph*0.9+sh)+0.05*(1+2.2*lev[1])*Math.sin(3*t-ph*1.3+sh*2)+0.035*(1+3*lev[2])*Math.sin(5*t+ph*2.1)+0.035*bp*Math.sin(8*t+ph*6));wx.lineTo(cx+ox+Math.cos(t)*r,cy+oy+Math.sin(t)*r)}wx.closePath()};
    wx.save();wx.translate(cx,cy+R*1.55);wx.scale(1,0.2);const g0=wx.createRadialGradient(0,0,0,0,0,R*1.2);g0.addColorStop(0,"hsla("+hue+",70%,40%,.22)");g0.addColorStop(1,"hsla("+hue+",70%,40%,0)");wx.fillStyle=g0;wx.fillRect(-R*1.3,-R*1.3,R*2.6,R*2.6);wx.restore();
    const g=wx.createRadialGradient(cx-R*0.3,cy-R*0.35,R*0.05,cx,cy,R*1.15);g.addColorStop(0,"hsl("+(hue+45)+",95%,84%)");g.addColorStop(0.55,"hsl("+hue+",90%,62%)");g.addColorStop(1,"hsl("+(hue-55)+",85%,48%)");
    glow("hsla("+hue+",95%,60%,.6)",W*(0.08+0.06*bp));blob(1,0,0,0);wx.fillStyle=g;wx.fill();noGlow();wx.save();blob(1,0,0,0);wx.clip();
    if(w3[0]>0.01){wx.globalCompositeOperation="lighter";for(let k=0;k<4;k++){const x=cx+Math.cos(ph*(0.5+k*0.17)+k*1.7)*R*0.55,y=cy+Math.sin(ph*(0.4+k*0.21)+k)*R*0.55,q=wx.createRadialGradient(x,y,0,x,y,R*0.7);q.addColorStop(0,"hsla("+(hue+80+k*35)+",100%,72%,"+0.5*w3[0]+")");q.addColorStop(1,"hsla("+(hue+80)+",100%,70%,0)");wx.fillStyle=q;wx.fillRect(cx-R*1.3,cy-R*1.3,R*2.6,R*2.6)}wx.globalCompositeOperation="source-over"}
    if(w3[1]>0.01){wx.lineWidth=2.2;for(let k=1;k<7;k++){wx.strokeStyle="hsla("+(hue+30)+",100%,92%,"+0.42*w3[1]*(1-k/8)+")";blob(1-k*0.14,Math.sin(ph*0.6+k)*R*0.06*k,Math.cos(ph*0.5+k)*R*0.06*k,k*0.7);wx.stroke()}}
    if(w3[2]>0.01){wx.fillStyle="hsla("+(hue-70)+",85%,26%,"+0.3*w3[2]+")";grain.forEach(p=>{const a=p[0]+ph*0.2*p[2],r=p[1]*R*1.05;wx.beginPath();wx.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r,p[3]*(1+lev[2]),0,6.283);wx.fill()})}
    const hl=wx.createRadialGradient(cx-R*0.38,cy-R*0.45,0,cx-R*0.38,cy-R*0.45,R*0.55);hl.addColorStop(0,"rgba(255,255,255,.75)");hl.addColorStop(1,"rgba(255,255,255,0)");wx.fillStyle=hl;wx.fillRect(cx-R,cy-R*1.1,R*1.4,R*1.4);wx.restore();
    blob(1,0,0,0);wx.strokeStyle="rgba(255,255,255,.55)";wx.lineWidth=2;wx.stroke()}
  else if(cur==="cyber"){ // LED matrix with a HUD frame, readouts, spinning corner glyphs and a scrambling slogan line
    const cols=12,rows=8,cell=W*0.042,gx=W*0.014,x0=cx-(cols*cell+(cols-1)*gx)/2,y0=H*0.69,mw=cols*(cell+gx)-gx,mh=rows*(cell+gx);
    for(let c=0;c<cols;c++){const on=Math.max(1,Math.round(Math.min(1,sm[c]+bp*0.18)*rows)),pr=Math.min(rows-1,Math.round(pk[c]*rows)),hue=312-c*15;
      for(let r=0;r<rows;r++){const x=x0+c*(cell+gx),y=y0-(r+1)*(cell+gx);if(r<on){glow("hsla("+hue+",100%,58%,.7)",W*0.03);wx.fillStyle="hsla("+hue+",100%,"+(50+r*2.5)+"%,"+(0.55+0.45*r/rows)+")"}else if(r===pr){glow("hsla("+hue+",100%,60%,.8)",W*0.035);wx.fillStyle="hsl("+hue+",100%,45%)"}else{noGlow();wx.fillStyle="#eef0f6"}
        wx.beginPath();wx.roundRect(x,y,cell,cell,cell*0.22);wx.fill();if(r<on){noGlow();wx.fillStyle="rgba(255,255,255,.45)";wx.fillRect(x+3,y+3,cell*0.3,2)}}}
    noGlow();const sy=y0-((ph*40)%mh);wx.fillStyle="hsla(190,100%,55%,"+(0.12+0.3*bp)+")";wx.fillRect(x0-6,sy,mw+12,3);
    const fx0=x0-12,fy0=y0-mh-8,fx1=x0+mw+12,fy1=y0+6,L=16;wx.strokeStyle="#111114";wx.lineWidth=2;wx.beginPath();[[fx0,fy0,1,1],[fx1,fy0,-1,1],[fx0,fy1,1,-1],[fx1,fy1,-1,-1]].forEach(([x,y,sx,sy2])=>{wx.moveTo(x+L*sx,y);wx.lineTo(x,y);wx.lineTo(x,y+L*sy2)});wx.stroke();
    wx.strokeStyle="#11111440";wx.lineWidth=1;wx.beginPath();for(let i=0;i<=16;i++){const y=fy0+(fy1-fy0)*i/16;wx.moveTo(fx0-6,y);wx.lineTo(fx0-(i%4?10:15),y)}for(let i=0;i<=24;i++){const x=fx0+(fx1-fx0)*i/24;wx.moveTo(x,fy1+6);wx.lineTo(x,fy1+(i%6?10:14))}wx.stroke();
    wx.font="600 12px ui-monospace,SFMono-Regular,Menlo,monospace";wx.textBaseline="alphabetic";wx.fillStyle="#70748a";wx.textAlign="left";wx.fillText("0x"+(((ph*997)|0)&65535).toString(16).toUpperCase().padStart(4,"0"),fx0,fy0-7);wx.textAlign="right";wx.fillText("LVL "+String(Math.round(lev[0]*99)).padStart(2,"0")+" · "+String(bc%1000).padStart(3,"0"),fx1,fy0-7);
    [[W*0.075,fy0+18],[W*0.925,fy0+18],[W*0.075,fy1-18],[W*0.925,fy1-18]].forEach(([x,y],c)=>{const hue=[312,200,160,268][c];wx.save();wx.translate(x,y);wx.rotate(ph*(c%2?-0.9:0.9)+c);wx.scale(1+0.35*bp,1+0.35*bp);glow("hsla("+hue+",100%,55%,.8)",10+14*bp);wx.strokeStyle="hsl("+hue+",100%,"+(42+10*bp)+"%)";wx.lineWidth=2.6;wx.lineCap="round";wx.lineJoin="round";glyph(pic[c],15);wx.restore()});noGlow();
    const full="> "+slog,nrev=Math.floor(slT*0.7);let txt="";for(let i=0;i<full.length;i++)txt+=i<nrev||full[i]===" "?full[i]:SCR[(Math.random()*SCR.length)|0];if((fc>>4)&1)txt+="_";slT++;
    wx.font="700 19px ui-monospace,SFMono-Regular,Menlo,monospace";wx.textAlign="center";const ty=fy1+38;if(bp>0.25){wx.globalAlpha=0.75;wx.fillStyle="#00c8ff";wx.fillText(txt,cx-3*bp-1,ty);wx.fillStyle="#ff2e88";wx.fillText(txt,cx+3*bp+1,ty);wx.globalAlpha=1}wx.fillStyle="#111114";wx.fillText(txt,cx,ty)}
  else{ // a ribbon tied into a knot, turning in space; the knot re-ties itself every few bars and each beat sends a spark along it
    if(km<1)km=Math.min(1,km+0.012);const m=km*km*(3-2*km),A=KN[ka],B=KN[kb],N=240,sc=W*0.155*(1+0.14*lev[0]+0.07*bp),ax=ph*0.33,ay=ph*0.47,ca=Math.cos(ax),sa=Math.sin(ax),cb=Math.cos(ay),sb=Math.sin(ay),P=[];
    const kp=(k,u)=>{const r=1+0.42*Math.cos(k[1]*u);return[r*Math.cos(k[0]*u),r*Math.sin(k[0]*u),0.42*Math.sin(k[1]*u)]};
    for(let i=0;i<=N;i++){const u=i/N*6.283,a=kp(A,u),b=kp(B,u);let x=a[0]+(b[0]-a[0])*m,y=a[1]+(b[1]-a[1])*m,z=a[2]+(b[2]-a[2])*m;const y1=y*ca-z*sa,z1=y*sa+z*ca,x2=x*cb+z1*sb,z2=-x*sb+z1*cb,f=3.2/(3.2+z2);P.push([cx+x2*sc*f,cy+y1*sc*f,z2])}
    wx.save();wx.translate(cx,cy+sc*1.75);wx.scale(1,0.18);const g0=wx.createRadialGradient(0,0,0,0,0,sc*1.5);g0.addColorStop(0,"rgba(40,30,120,.2)");g0.addColorStop(1,"rgba(40,30,120,0)");wx.fillStyle=g0;wx.fillRect(-sc*1.6,-sc*1.6,sc*3.2,sc*3.2);wx.restore();
    const h0=228+ph*5;wx.lineCap="round";wx.lineJoin="round";glow("hsla("+h0+",95%,60%,.55)",W*(0.05+0.05*bp));wx.strokeStyle="hsla("+h0+",95%,62%,.22)";wx.lineWidth=12+10*lev[0];wx.beginPath();P.forEach(p=>wx.lineTo(p[0],p[1]));wx.stroke();noGlow();
    const ord=[];for(let i=0;i<N;i++)ord.push(i);ord.sort((i,j)=>P[j][2]-P[i][2]);
    ord.forEach(i=>{const p=P[i],q=P[i+1],d=Math.max(0,Math.min(1,0.5-p[2]/3)),u=i/N;let hot=0;rings.forEach(r=>{const dd=Math.abs(u-r);hot=Math.max(hot,1-Math.min(dd,1-dd)/0.05)});hot=Math.max(0,hot);
      wx.strokeStyle="hsla("+(h0+150*u)+",92%,"+(40+26*d+30*hot)+"%,"+(0.3+0.65*d)+")";wx.lineWidth=(2.5+8*d)*(1+0.7*lev[0]+0.9*hot);wx.beginPath();wx.moveTo(p[0],p[1]);wx.lineTo(q[0],q[1]);wx.stroke()});
    dots.slice(0,8).forEach(d=>{const a=d.a+ph*0.4*d.s,rr=sc*(1.9+d.r*0.5);wx.fillStyle="hsla("+(h0+d.r*120)+",90%,60%,"+(0.2+0.5*lev[1])+")";wx.beginPath();wx.arc(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*0.8,d.z*W*0.004,0,6.283);wx.fill()})}
  noGlow();wx.globalCompositeOperation="source-over";wx.globalAlpha=1}
if(!wx.roundRect)wx.roundRect=function(x,y,w,h,r){this.rect(x,y,w,h)};
frame();ui();volP();
})();

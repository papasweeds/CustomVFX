"use strict";
// Mini player in the header: four endless generative moods synthesised with Web Audio (no recordings).
(function(){
const $=id=>document.getElementById(id),G=[["lofi","Lo-fi hip hop"],["ambient","Ambient"],["cyber","Cyber"],["focus","Calm power"]];
let an=null,AC=null,master=null,bus=null,timer=0,cur="lofi",playing=false,step=0,next=0,bar=0;
try{const s=JSON.parse(localStorage.getItem("cvfx.music.v1")||"{}");if(s&&G.some(g=>g[0]===s.g))cur=s.g;if(s&&typeof s.v==="number")$("mpVol").value=s.v}catch(e){}
const save=()=>{try{localStorage.setItem("cvfx.music.v1",JSON.stringify({g:cur,v:+$("mpVol").value}))}catch(e){}};
const hz=m=>440*Math.pow(2,(m-69)/12),rnd=a=>a[Math.floor(Math.random()*a.length)];
function init(){if(AC)return;AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=0;an=AC.createAnalyser();an.fftSize=256;an.smoothingTimeConstant=0.82;master.connect(an);an.connect(AC.destination);
  bus=AC.createGain();const d=AC.createDelay(1.5),fb=AC.createGain(),lp=AC.createBiquadFilter();d.delayTime.value=0.42;fb.gain.value=0.38;lp.type="lowpass";lp.frequency.value=2400;
  bus.connect(master);bus.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);lp.connect(master)}
function tone(t,f,dur,type,vol,cut,att){const o=AC.createOscillator(),g=AC.createGain(),fl=AC.createBiquadFilter();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=(Math.random()-0.5)*14;fl.type="lowpass";fl.frequency.value=cut;
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+(att||0.02));g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(fl);fl.connect(g);g.connect(bus);o.start(t);o.stop(t+dur+0.05)}
function kick(t,vol){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(42,t+0.14);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.3);o.connect(g);g.connect(master);o.start(t);o.stop(t+0.32)}
let nbuf=null;function noise(t,dur,vol,hp){if(!nbuf){nbuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();s.buffer=nbuf;f.type="highpass";f.frequency.value=hp;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random()*0.5,dur+0.02)}
// each mood: seconds per step and what happens on a step
const MOOD={
  lofi:{dt:60/74/4,run(t,s){const ch=[[57,60,64,67],[53,57,60,64],[55,59,62,65],[52,55,59,62]][bar%4],i=s%16;
    if(i===0)ch.forEach((m,k)=>tone(t+k*0.03,hz(m),2.9,"triangle",0.05,900,0.06));if(i===0||i===10)kick(t,0.32);if(i===4||i===12)noise(t,0.16,0.07,1800);
    if(i%2===0)noise(t+(i%4?0.03:0),0.04,0.022,7000);if(Math.random()<0.16)tone(t,hz(rnd(ch)+12),0.5,"sine",0.035,1800);if(Math.random()<0.35)noise(t+Math.random()*0.1,0.012,0.012,3000)}},
  ambient:{dt:1.6,run(t,s){const sc=[45,52,57,59,60,64,67,69,72];if(s%2===0)tone(t,hz(rnd(sc)),9,"sine",0.05,1400,3);if(s%3===0)tone(t,hz(rnd(sc)-12),12,"triangle",0.04,500,4);if(Math.random()<0.3)tone(t+0.4,hz(rnd(sc)+12),5,"sine",0.02,2600,1.5)}},
  cyber:{dt:60/104/4,run(t,s){const root=[45,45,41,43][bar%4],i=s%16,arp=[0,12,7,12,3,12,7,10];tone(t,hz(root+arp[i%8]),0.16,"sawtooth",0.035,700+500*Math.sin(s/11),0.005);
    if(i%4===0)kick(t,0.26);if(i%4===2)noise(t,0.03,0.02,8000);if(i===0)[0,3,7].forEach(k=>tone(t,hz(root+12+k),2.2,"square",0.012,900,0.3));if(Math.random()<0.08)tone(t,hz(root+24+rnd([0,3,7,10])),0.25,"square",0.02,3000)}},
  focus:{dt:60/60/2,run(t,s){const root=[38,38,36,41][bar%4],i=s%8;if(i%2===0)kick(t,0.22);if(i===0){tone(t,hz(root),4.2,"sawtooth",0.05,260,0.8);tone(t,hz(root+7),4.2,"sawtooth",0.035,320,1.2)}
    if(i===4)tone(t,hz(root+12),3,"triangle",0.03,700,1);if(i===6&&Math.random()<0.5)tone(t,hz(root+rnd([19,24,26])),2.4,"sine",0.03,1500,0.5)}}};
function tick(){const M=MOOD[cur];while(next<AC.currentTime+0.25){M.run(next,step);step++;const per=cur==="ambient"?4:cur==="focus"?8:16;if(step%per===0)bar++;next+=M.dt}}
function vol(){if(master)master.gain.setTargetAtTime(playing?Math.pow(+$("mpVol").value/100,1.6)*0.9:0,AC.currentTime,0.25)}
// phones: iOS mutes Web Audio while the ring switch is on silent unless the page is in "playback" mode,
// and every browser needs the audio graph started from inside the tap itself
let unlocked=false;
function unlock(){if(unlocked)return;unlocked=true;try{if(navigator.audioSession)navigator.audioSession.type="playback"}catch(e){}
  try{const a=new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=");a.loop=true;a.setAttribute("playsinline","");a.volume=0.001;const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}
  try{const b=AC.createBuffer(1,1,22050),src=AC.createBufferSource();src.buffer=b;src.connect(AC.destination);src.start(0)}catch(e){}}
function play(on){init();unlock();playing=on;if(AC.state!=="running"){const r=AC.resume();if(r&&r.then)r.then(()=>{if(playing){next=AC.currentTime+0.08;vol()}}).catch(()=>{})}clearInterval(timer);if(on){step=0;bar=0;next=AC.currentTime+0.08;timer=setInterval(tick,90);tick()}vol();ui()}
function ui(){$("mpPlay").innerHTML=playing?"<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M5.5 4.5h3v11h-3zM11.5 4.5h3v11h-3z'/></svg>":"<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M7 4.5v11l8.5-5.5z'/></svg>";$("mpBtn").classList.toggle("on",playing);$("mpBtn").classList.toggle("live",playing);$("mpViz").className="viz "+cur;
  [...$("mpG").children].forEach(b=>{const on=b.dataset.g===cur;b.setAttribute("aria-pressed",on);b.classList.toggle("live",on&&playing)});
  $("mpG").style.setProperty("--i",G.findIndex(g=>g[0]===cur));$("mpName").textContent=G.find(g=>g[0]===cur)[1]}
// flowing layered waves, in the spirit of voice-assistant visualisers; they breathe gently when paused and follow the sound when playing
const HUE={lofi:[28,330,48],ambient:[190,160,260],cyber:[300,185,265],focus:[215,25,280]},wv=$("mpWave"),wx=wv.getContext("2d"),fd=new Uint8Array(128);let lev=[0,0,0],ph=0;
function wave(){requestAnimationFrame(wave);if($("mpPop").hidden)return;const W=wv.width,H=wv.height,h=HUE[cur];
  if(an&&playing){an.getByteFrequencyData(fd);const band=(a,b)=>{let s=0;for(let i=a;i<b;i++)s+=fd[i];return s/(b-a)/255};[band(1,6),band(6,24),band(24,80)].forEach((v,i)=>{lev[i]+=(Math.min(1,v*1.9)-lev[i])*0.25})}else lev=lev.map(v=>v+(0.1-v)*0.05);
  ph+=playing?0.035:0.012;wx.globalCompositeOperation="source-over";wx.fillStyle="#07070a";wx.fillRect(0,0,W,H);wx.globalCompositeOperation="lighter";
  for(let k=0;k<3;k++){const A=H*(0.1+0.38*lev[k]),g=wx.createLinearGradient(0,0,W,0);g.addColorStop(0,"hsla("+h[k]+",95%,60%,0)");g.addColorStop(0.5,"hsla("+h[k]+",95%,62%,.85)");g.addColorStop(1,"hsla("+h[(k+1)%3]+",95%,60%,0)");
    wx.fillStyle=g;wx.beginPath();wx.moveTo(0,H/2);for(let x=0;x<=W;x+=6){const u=x/W,env=Math.pow(Math.sin(Math.PI*u),1.6);wx.lineTo(x,H/2-A*env*Math.sin(u*(5+k*2.3)+ph*(1.2+k*0.7)+k*2))}
    for(let x=W;x>=0;x-=6){const u=x/W,env=Math.pow(Math.sin(Math.PI*u),1.6);wx.lineTo(x,H/2+A*0.55*env*Math.sin(u*(4+k*1.7)-ph*(0.9+k*0.5)+k))}wx.closePath();wx.fill()}}
wave();
G.forEach(([id,name])=>{const b=document.createElement("button");b.dataset.g=id;b.title=name;b.setAttribute("aria-label",name);b.innerHTML="<span class='viz "+id+"'><i></i><i></i><i></i><i></i></span>";
  b.onclick=()=>{cur=id;save();play(true)};$("mpG").appendChild(b)});
$("mpPlay").onclick=()=>play(!playing);$("mpVol").oninput=()=>{vol();save()};
const pop=$("mpPop"),btn=$("mpBtn"),close=()=>{pop.hidden=true;btn.setAttribute("aria-expanded","false")};
btn.onclick=e=>{e.stopPropagation();pop.hidden=!pop.hidden;btn.setAttribute("aria-expanded",String(!pop.hidden))};
document.addEventListener("pointerdown",e=>{if(!pop.hidden&&!e.target.closest(".mp"))close()});addEventListener("blur",()=>{if(!pop.hidden)close()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!pop.hidden){close();btn.focus()}});
ui();
})();

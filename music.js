"use strict";
// Mini player in the header: four endless generative moods synthesised with Web Audio (no recordings).
// Every eight bars a mood re-rolls its chords, pattern and layers, so it keeps changing.
(function(){
const $=id=>document.getElementById(id),G=[["lofi","Lo-fi hip hop"],["ambient","Ambient"],["cyber","Cyber"],["focus","Calm power"]];
let AC=null,an=null,master=null,bus=null,timer=0,cur="lofi",playing=false,step=0,next=0,bar=0,beats=[],unlocked=false;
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
function tick(){const M=MOOD[cur];while(next<AC.currentTime+0.25){M.run(next,step,Math.floor(bar/8));step++;if(step%M.per===0)bar++;next+=M.dt}}
function vol(){if(master)master.gain.setTargetAtTime(playing?Math.pow(+$("mpVol").value/100,1.6)*0.9:0,AC.currentTime,0.25)}
// phones: iOS mutes Web Audio while the ring switch is on silent unless the page is in "playback" mode
function unlock(){if(unlocked)return;unlocked=true;try{if(navigator.audioSession)navigator.audioSession.type="playback"}catch(e){}
  try{const a=new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=");a.loop=true;a.setAttribute("playsinline","");a.volume=0.001;const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}
  try{const b=AC.createBuffer(1,1,22050),src=AC.createBufferSource();src.buffer=b;src.connect(AC.destination);src.start(0)}catch(e){}}
function play(on){init();unlock();playing=on;if(AC.state!=="running"){const r=AC.resume();if(r&&r.then)r.then(()=>{if(playing){next=AC.currentTime+0.08;vol()}}).catch(()=>{})}
  clearInterval(timer);beats=[];if(on){step=0;bar=0;seed=Math.floor(Math.random()*1e6);next=AC.currentTime+0.08;timer=setInterval(tick,90);tick()}vol();ui()}
const ICO=p=>"<svg viewBox='0 0 20 20' aria-hidden='true'><path d='"+p+"'/></svg>",BEAT={lofi:60/74,ambient:3.2,cyber:60/104,focus:1};
function ui(){$("mpPlay").innerHTML=ICO(playing?"M5.5 4.5h3v11h-3zM11.5 4.5h3v11h-3z":"M7 4.5v11l8.5-5.5z");const b=$("mpBtn");b.classList.toggle("on",playing);b.classList.toggle("live",playing);$("mpViz").className="viz "+cur;
  document.querySelector(".mp").style.setProperty("--bt",BEAT[cur]+"s");
  [...$("mpG").children].forEach(x=>{const on=x.dataset.g===cur;x.setAttribute("aria-pressed",on);x.classList.toggle("live",on&&playing)});
  $("mpG").style.setProperty("--i",G.findIndex(g=>g[0]===cur));$("mpName").textContent=G.find(g=>g[0]===cur)[1]}
G.forEach(([id,name])=>{const b=document.createElement("button");b.dataset.g=id;b.title=name;b.setAttribute("aria-label",name);b.innerHTML="<span class='viz "+id+"'><i></i><i></i><i></i><i></i></span>";b.onclick=()=>{cur=id;save();play(true)};$("mpG").appendChild(b)});
$("mpPlay").onclick=()=>play(!playing);$("mpVol").oninput=()=>{vol();save()};
const pop=$("mpPop"),btn=$("mpBtn"),close=()=>{pop.hidden=true;btn.setAttribute("aria-expanded","false")};
btn.onclick=e=>{e.stopPropagation();pop.hidden=!pop.hidden;btn.setAttribute("aria-expanded",String(!pop.hidden))};
document.addEventListener("pointerdown",e=>{if(!pop.hidden&&!e.target.closest(".mp"))close()});addEventListener("blur",()=>{if(!pop.hidden)close()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!pop.hidden){close();btn.focus()}});
/* visualiser on a white square: one procedural drawing per mood with glow and transparency,
   driven by the sound's spectrum and by every scheduled beat */
const wv=$("mpWave"),wx=wv.getContext("2d"),fd=new Uint8Array(128),lev=[0,0,0],sm=new Float32Array(16),pk=new Float32Array(16);let ph=0,bp=0,rings=[],dots=[];
for(let i=0;i<26;i++)dots.push({a:Math.random()*6.283,r:0.2+Math.random()*0.75,s:0.3+Math.random()*0.9,z:1+Math.random()*2.5});
const glow=(c,b)=>{wx.shadowColor=c;wx.shadowBlur=b},noGlow=()=>{wx.shadowBlur=0;wx.shadowColor="transparent"};
function frame(){requestAnimationFrame(frame);if(pop.hidden)return;const W=wv.width,H=wv.height,cx=W/2,cy=H*0.47;
  if(an&&playing){an.getByteFrequencyData(fd);const band=(a,b)=>{let s=0;for(let i=a;i<b;i++)s+=fd[i];return s/(b-a)/255};[band(1,6),band(6,24),band(24,80)].forEach((v,i)=>{lev[i]+=(Math.min(1,Math.pow(v,0.7)*(1.6+i*0.9))-lev[i])*0.3});
    for(let i=0;i<16;i++){let m=0;for(let k=0;k<4;k++)m=Math.max(m,fd[1+i*4+k]);const v=Math.min(1,Math.pow(m/255,0.7)*(1.25+i*0.09)+bp*0.12);sm[i]+=(v-sm[i])*0.4;pk[i]=Math.max(pk[i]-0.012,sm[i])}
    while(beats.length&&beats[0]<=AC.currentTime){beats.shift();bp=1;rings.push(0)}}
  else{for(let i=0;i<3;i++)lev[i]+=(0.08-lev[i])*0.06;for(let i=0;i<16;i++){sm[i]+=(0.06+0.04*Math.sin(ph*2+i)-sm[i])*0.08;pk[i]=Math.max(pk[i]-0.01,sm[i])}}
  bp*=0.9;ph+=playing?0.035:0.01;rings=rings.map(r=>r+0.016).filter(r=>r<1);wx.globalCompositeOperation="source-over";wx.globalAlpha=1;noGlow();wx.fillStyle="#fff";wx.fillRect(0,0,W,H);
  if(cur==="lofi"){ // warm rounded bars with a soft glow, a faint reflection and drifting dust
    const n=9,bw=W*0.052,gap=W*0.03,x0=cx-(n*bw+(n-1)*gap)/2,base=cy+H*0.16;
    for(let k=0;k<n;k++){const m=Math.abs(k-(n-1)/2)/((n-1)/2),v=Math.min(1,sm[1+k]*(1.15-0.35*m)+bp*0.28*(1-m)),h=H*(0.05+0.42*v),x=x0+k*(bw+gap),g=wx.createLinearGradient(0,base-h,0,base);
      g.addColorStop(0,"hsla("+(42-k*3)+",100%,62%,.95)");g.addColorStop(1,"hsla("+(8+k*2)+",95%,62%,.85)");glow("hsla("+(24-k)+",100%,60%,.55)",W*0.05);wx.fillStyle=g;wx.beginPath();wx.roundRect(x,base-h,bw,h,bw/2);wx.fill();
      noGlow();wx.globalAlpha=0.13;wx.beginPath();wx.roundRect(x,base+H*0.012,bw,h*0.4,bw/2);wx.fill();wx.globalAlpha=1}
    dots.forEach((d,i)=>{const x=cx+Math.cos(d.a+ph*0.15*d.s)*W*0.42*d.r,y=((d.r*H*1.3-ph*18*d.s)%(H*0.8)+H*0.8)%(H*0.8)+H*0.06;wx.fillStyle="hsla(30,100%,60%,"+(0.1+0.25*lev[2])+")";wx.beginPath();wx.arc(x,y,d.z*W*0.004,0,6.283);wx.fill()})}
  else if(cur==="ambient"){ // translucent layered waves with halos
    [[188,0.5],[165,0.42],[262,0.4],[210,0.3]].forEach(([hue,al],k)=>{const A=H*(0.05+0.24*lev[k%3]+0.05*bp),g=wx.createLinearGradient(0,0,W,0);g.addColorStop(0,"hsla("+hue+",90%,62%,0)");g.addColorStop(0.5,"hsla("+hue+",90%,60%,"+al+")");g.addColorStop(1,"hsla("+(hue+40)+",90%,62%,0)");
      glow("hsla("+hue+",95%,60%,.5)",W*0.07);wx.fillStyle=g;wx.beginPath();wx.moveTo(0,cy);
      for(let x=0;x<=W;x+=6){const u=x/W,env=Math.pow(Math.sin(Math.PI*u),1.4);wx.lineTo(x,cy-A*env*Math.sin(u*(4+k*1.9)+ph*(0.8+k*0.45)+k*2.1))}
      for(let x=W;x>=0;x-=6){const u=x/W,env=Math.pow(Math.sin(Math.PI*u),1.4);wx.lineTo(x,cy+A*0.7*env*Math.sin(u*(3.2+k*1.5)-ph*(0.6+k*0.4)+k))}wx.closePath();wx.fill()});noGlow()}
  else if(cur==="cyber"){ // LED matrix: lit cells glow, peaks hang and fall, a scan line sweeps on the beat
    const cols=14,rows=9,cell=W*0.042,gx=W*0.014,x0=cx-(cols*cell+(cols-1)*gx)/2,y0=cy+rows*(cell+gx)/2;
    for(let c=0;c<cols;c++){const on=Math.max(1,Math.round(Math.min(1,sm[c]+bp*0.18)*rows)),pr=Math.min(rows-1,Math.round(pk[c]*rows)),hue=312-c*13;
      for(let r=0;r<rows;r++){const x=x0+c*(cell+gx),y=y0-(r+1)*(cell+gx);if(r<on){glow("hsla("+hue+",100%,58%,.7)",W*0.03);wx.fillStyle="hsla("+hue+",100%,"+(50+r*2.5)+"%,"+(0.55+0.45*r/rows)+")"}else if(r===pr){glow("hsla("+hue+",100%,60%,.8)",W*0.035);wx.fillStyle="hsl("+hue+",100%,45%)"}else{noGlow();wx.fillStyle="#eef0f6"}
        wx.beginPath();wx.roundRect(x,y,cell,cell,cell*0.22);wx.fill()}}
    noGlow();const sy=y0-((ph*40)%(rows*(cell+gx)));wx.fillStyle="hsla(190,100%,55%,"+(0.12+0.3*bp)+")";wx.fillRect(x0-6,sy,cols*(cell+gx)+6,3)}
  else{ // a breathing orb with a halo, rings leaving on every beat and slow orbiting sparks
    const R=W*(0.15+0.07*lev[0]+0.045*bp);rings.forEach(r=>{wx.strokeStyle="hsla(218,95%,58%,"+(0.55*(1-r)*(1-r))+")";wx.lineWidth=W*0.012*(1-r)+1;glow("hsla(210,100%,60%,.5)",W*0.03);wx.beginPath();wx.arc(cx,cy,R+W*0.3*r,0,6.283);wx.stroke()});
    glow("hsla(215,100%,58%,.75)",W*(0.1+0.1*bp));const g=wx.createRadialGradient(cx-R*0.35,cy-R*0.4,R*0.05,cx,cy,R);g.addColorStop(0,"hsl(195,100%,80%)");g.addColorStop(0.55,"hsl(214,95%,60%)");g.addColorStop(1,"hsl(245,85%,52%)");wx.fillStyle=g;wx.beginPath();wx.arc(cx,cy,R,0,6.283);wx.fill();
    noGlow();dots.slice(0,10).forEach(d=>{const a=d.a+ph*0.5*d.s,rr=R*(1.5+d.r*1.1);wx.fillStyle="hsla(220,95%,60%,"+(0.25+0.4*lev[1])+")";wx.beginPath();wx.arc(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*0.86,d.z*W*0.005,0,6.283);wx.fill()})}
  noGlow();wx.globalCompositeOperation="source-over";wx.globalAlpha=1}
if(!wx.roundRect)wx.roundRect=function(x,y,w,h,r){this.rect(x,y,w,h)};
frame();ui();
})();

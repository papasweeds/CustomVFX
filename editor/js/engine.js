"use strict";
// Helpers, particle/fire/shard/transform effects, main render
const $=id=>document.getElementById(id);

function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)};
const mk=(w,h)=>{const c=document.createElement("canvas");c.width=Math.max(1,w);c.height=Math.max(1,h);return c};
const c01=x=>x<0?0:x>1?1:x;
const EZ={lin:x=>x,inOut:x=>x<0.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,snap:x=>x<0.5?16*x*x*x*x*x:1-Math.pow(-2*x+2,5)/2};
const ez=x=>EZ[P.ease](c01(x));
function ezInv(u){if(P.ease==="lin")return c01(u);let a=0,b=1;for(let i=0;i<22;i++){const m=(a+b)/2;if(ez(m)<u)a=m;else b=m}return(a+b)/2}
const outCubic=x=>1-Math.pow(1-c01(x),3),inCubic=x=>{x=c01(x);return x*x*x};
const outBack=(x,k)=>{x=c01(x);const c=1.70158*k;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const tri=u=>u<0.07?u/0.07:u<0.14?(0.14-u)/0.07:0;
const softPx=()=>Math.min(P.soft,Math.min(padX(),padY()));
const isParts=()=>PARTS.includes(P.fx);
function posAt(p,t){const u=t>p.t0?t-p.t0:0;return[p.x+p.vx*u,p.y+p.vy*u+0.5*p.g*u*u]}
function edgeA(x0,y0,x1,y1){
  const d=Math.min(x0+padX(),S.W+padX()-x1,y0+padY(),S.H+padY()-y1);
  if(d<0)return 0;const s=softPx();if(s<1e-6)return 1;const k=Math.min(1,d/s);return k*k*(3-2*k);
}
// a piece that never leaves the frame or fades fades out over its last 0.4 s before the 8 s cap instead of vanishing at once
function alphaOf(p,t){
  const q=posAt(p,t);let a=edgeA(q[0],q[1],q[0]+p.w,q[1]+p.h),u=t-p.t0;
  if(p.part&&P.life>0){const f=c01(u/P.life);a*=1-f*f*(3-2*f)}
  if(u>7.6)a*=c01((8-u)/0.4);return a;
}
function finish(p){
  const dt=1/240;let fade=-1,end=-1;
  for(let u=dt;u<8;u+=dt){const al=alphaOf(p,p.t0+u);if(fade<0&&al<0.999)fade=u-dt;if(al<=0){end=u;break}}
  if(end<0)end=8;if(fade<0)fade=end;
  p.tFade=p.t0+fade;p.tEnd=p.t0+end;
  // only the exports read the fade keys, so they are worked out on first use (with this effect's settings), keeping rebuilds while dragging a slider fast
  const P0=P,S0=S;let K=null;
  Object.defineProperty(p,"keys",{configurable:true,enumerable:true,get(){if(!K){const sp=P,ss=S;P=P0;S=S0;try{K=fadeKeys(p)}finally{P=sp;S=ss}}return K}});
}
function fadeKeys(p){
  // the fade as straight pieces for the exports: a 30 Hz grid, each step split in halves (down to 1/480 s) where the curve leaves the straight line by more than 0.015,
  // then thinned to the fewest points that stay within 0.015 (a piece that brushes the frame's soft edge, or holds and then drops at the end, keeps its shape)
  const L=p.tEnd-p.tFade,A=t=>t<=p.tFade?1:t>=p.tEnd?0:alphaOf(p,t),sm=[[p.tFade,1]],EPS=0.015,MIN=1/480;
  const sub=(ta,va,tb,vb)=>{const h=tb-ta;if(h>MIN){const tm=ta+h/2,vm=A(tm),q1=A(ta+h/4),q3=A(ta+h*3/4);
    if(Math.abs(vm-(va+vb)/2)>EPS||Math.abs(q1-(va*3+vb)/4)>EPS||Math.abs(q3-(va+vb*3)/4)>EPS){sub(ta,va,tm,vm);sub(tm,vm,tb,vb);return}}sm.push([tb,vb])};
  const n=Math.max(1,Math.ceil(L*30));let tp=p.tFade,vp=1;for(let k=1;k<=n;k++){const tt=p.tFade+L*k/n,vv=k===n?0:A(tt);sub(tp,vp,tt,vv);tp=tt;vp=vv}
  const m=sm.length-1,keep=new Uint8Array(m+1);keep[0]=keep[m]=1;const st=[[0,m]];
  while(st.length){const [a,b]=st.pop();let w=-1,e=EPS;for(let k=a+1;k<b;k++){const v=sm[a][1]+(sm[b][1]-sm[a][1])*(sm[k][0]-sm[a][0])/(sm[b][0]-sm[a][0]),d=Math.abs(sm[k][1]-v);if(d>e){e=d;w=k}}if(w>0){keep[w]=1;st.push([a,w],[w,b])}}
  return sm.filter((q,k)=>keep[k]);
}
function waveU(cx,cy){return P.dir==="down"?cy:P.dir==="up"?1-cy:P.dir==="left"?cx:P.dir==="right"?1-cx:0}
const waveT=(cx,cy,j)=>Math.max(0,P.delay+P.sweep*ezInv(waveU(cx,cy))+(j-0.5)*P.jitter*Math.max(P.sweep,0.4));
function opaque(x,y){x|=0;y|=0;return x>=0&&y>=0&&x<S.W&&y<S.H&&S.data[(y*S.W+x)*4+3]>24}
function pickOpaque(r,fx,fy){for(let k=0;k<12;k++){const x=fx==null?r()*S.W:fx,y=fy==null?r()*S.H:fy;if(opaque(x,y))return[x,y]}return null}
function rr(c,x,y,w,h,r){c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}

/* ---------- build ---------- */
function prepImage(){
  const W=IMG.W,H=IMG.H,d=IMG.data=IMG.src.getContext("2d").getImageData(0,0,W,H).data;let area=0;
  IMG.rowExt=[];IMG.colExt=new Array(W).fill(null);
  for(let y=0;y<H;y++){let a=-1,b=-1;for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>24){area++;if(a<0)a=x;b=x;const c=IMG.colExt[x];if(!c)IMG.colExt[x]=[y,y];else c[1]=y}
    IMG.rowExt.push(a<0?null:[a,b+1])}
  IMG.area=Math.max(1,area);
}
function build(){
  if(!IMG.src)return;Object.assign(S,blankS(),{src:IMG.src,srcR:IMG.src,data:IMG.data,W:IMG.W,H:IMG.H,rowExt:IMG.rowExt,colExt:IMG.colExt,tail:0,lover:0});
  if(P.fx==="glint")buildGlint();
  else if(FX[P.fx].kit)buildKit();
  else if(FX[P.fx].sp)buildSp();
  else if(FX[P.fx].toon)buildToon();
  else if(FX[P.fx].tf){const k=P.tfKind,idle=["float","jelly","tilt"].includes(k);S.loop=idle||["flipY","flipX","popOut"].includes(k);S.duration=idle?P.tfDur:S.loop?P.tfDur+P.tfPause:P.tfDur+0.3}
  else if(P.fx==="pop"){S.loop=true;S.duration=P.popDur+P.popPause}
  else if(P.fx==="puff")buildPuff();
  else if(P.fx==="slash")buildSlash();
  else if(P.fx==="stars")buildStars();
  else if(P.fx==="aura")buildAura();
  else if(P.fx==="blast")buildBlast();
  else{
    if(P.fx==="crack")buildCrack();else buildParts();
    S.order=S.parts.slice().sort((a,b)=>b.t0-a.t0);
    S.duration=S.parts.reduce((m,p)=>Math.max(m,p.tEnd),0);
    if(P.fx==="electric")buildSparks();if(P.fx==="fire")buildFlames();
    S.duration=S.blobs.reduce((m,b)=>Math.max(m,b.t0+b.life),S.duration);
  }
}
function buildParts(){
  const {W,H,data}=S,r=rng(P.seed*7919+13),c=Math.max(1,Math.round(P.cell),Math.ceil(Math.sqrt(IMG.area/Math.max(20,P.maxParts))));let i=0;S.cellUsed=c;
  for(let y=0;y<H;y+=c)for(let x=0;x<W;x+=c){
    const w=Math.min(c,W-x),h=Math.min(c,H-y);let a=0;
    for(let j=0;j<h;j++)for(let k=0;k<w;k++)a+=data[((y+j)*W+x+k)*4+3];
    const r1=r(),r2=r(),r3=r(),r4=r(),r5=r();
    if(a/(w*h*255)<0.02)continue;
    const p={part:1,i:i++,x,y,w,h,t0:waveT((x+w/2)/W,(y+h/2)/H,r1),vx:(r2*2-1)*P.spread,vy:-r3*P.kick,g:P.gravity*(1+(r4*2-1)*P.gvar),rs:(r5*2-1)*P.pspin};
    finish(p);S.parts.push(p);
  }
  if(P.round>0){
    const m=mk(W,H),mx=m.getContext("2d"),k=mk(W,H),kx=k.getContext("2d");kx.beginPath();
    for(const p of S.parts)rr(kx,p.x,p.y,p.w,p.h,P.round*Math.min(p.w,p.h)/2);kx.fill();
    mx.drawImage(S.src,0,0);mx.globalCompositeOperation="destination-in";mx.drawImage(k,0,0);S.srcR=m;
  }
}
function frontPoint(r,tt){
  const u=Math.min(0.999,ez(P.sweep>0?(tt-P.delay)/P.sweep:0));
  if(P.dir==="down")return pickOpaque(r,null,u*S.H);if(P.dir==="up")return pickOpaque(r,null,(1-u)*S.H);
  if(P.dir==="left")return pickOpaque(r,u*S.W,null);if(P.dir==="right")return pickOpaque(r,(1-u)*S.W,null);
  return pickOpaque(r,null,null);
}
function buildSparks(){
  const r=rng(P.seed*331+5),K=IMG.K;
  for(let k=0;k<P.sparks;k++){const tt=P.delay+r()*Math.max(P.sweep,0.05),q=frontPoint(r,tt),a=r()*6.283,v=(80+r()*260)*K,l=0.25+r()*0.4,sz=(3+r()*5)*K;
    if(q)S.blobs.push({t0:tt,life:l,x:q[0],y:q[1],vx:Math.cos(a)*v,vy:Math.sin(a)*v-60*K,g:900*K,size:sz,ph:0,wob:0,c1:"#ffffff",c2:P.boltCol})}
}
function buildFlames(){
  const r=rng(P.seed*577+9),K=IMG.K;
  for(let k=0;k<P.flames;k++){const tt=P.delay+r()*(Math.max(P.sweep,0.05)+0.15)-0.05,q=frontPoint(r,tt);const a=r(),b=r(),c=r(),d=r();
    if(q)S.blobs.push({t0:Math.max(0,tt),life:P.flameLife*(0.5+a),x:q[0],y:q[1],vx:(b-0.5)*40*K,vy:-P.flameRise*(0.5+c),g:-80*K,size:P.flameSize*(0.5+d*0.9),ph:r()*6.283,wob:5*K,c1:P.flameCol,c2:P.flameCol2})}
}
function clipPoly(poly,a,b){
  const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,nx=b[0]-a[0],ny=b[1]-a[1],f=q=>(q[0]-mx)*nx+(q[1]-my)*ny,out=[];
  for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],fp=f(p),fq=f(q);
    if(fp<=0)out.push(p);if((fp<0&&fq>0)||(fp>0&&fq<0)){const t=fp/(fp-fq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}
  return out;
}
function buildCrack(){
  S.beam=null;
  const {W,H}=S,r=rng(P.seed*4099+3),N=Math.max(2,Math.round(P.shards)),nx=Math.max(1,Math.round(Math.sqrt(N*W/H))),ny=Math.max(1,Math.ceil(N/nx)),seeds=[];
  const ix=P.impX/100*W,iy=P.impY/100*H;S.ant=P.punch>0?0.15:0;
  for(let gy=0;gy<ny;gy++)for(let gx=0;gx<nx;gx++){
    // Denser fractures near the impact, heavier plates at the rim.
    const dx=(gx+0.06+0.88*r())*W/nx-ix,dy=(gy+0.06+0.88*r())*H/ny-iy;
    const k=0.52+0.48*c01(Math.hypot(dx/W,dy/H)*1.9);
    seeds.push([ix+dx*k,iy+dy*k]);
  }
  seeds.forEach((s,i)=>{
    let poly=[[0,0],[W,0],[W,H],[0,H]];
    for(let j=0;j<seeds.length&&poly.length>=3;j++)if(j!==i)poly=clipPoly(poly,s,seeds[j]);
    const r1=r(),r2=r(),r3=r(),r4=r(),r5=r(),r6=r();
    if(poly.length<3)return;
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,cx=0,cy=0;
    for(const q of poly){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]);cx+=q[0];cy+=q[1]}
    cx/=poly.length;cy/=poly.length;x0=Math.floor(x0);y0=Math.floor(y0);x1=Math.ceil(x1);y1=Math.ceil(y1);
    const c=mk(x1-x0,y1-y0),g=c.getContext("2d");g.beginPath();
    poly.forEach((q,k)=>{const dx=q[0]-cx,dy=q[1]-cy,l=Math.hypot(dx,dy)||1,X=q[0]+dx/l*0.6-x0,Y=q[1]+dy/l*0.6-y0;k?g.lineTo(X,Y):g.moveTo(X,Y)});
    g.closePath();g.clip();g.drawImage(S.src,-x0,-y0);
    const d=g.getImageData(0,0,c.width,c.height).data;let any=false;for(let k=3;k<d.length;k+=4)if(d[k]>24){any=true;break}
    if(!any)return;
    const bx=cx-ix,by=cy-iy,bl=Math.hypot(bx,by)||1;
    const radius=c01(bl/(0.55*Math.max(W,H))),energy=1.4-0.65*radius,bv=P.burst*(0.7+0.65*r6)*energy;
    const wave=waveT(cx/W,cy/H,r1),release=P.dir==="all"?wave:0.55*wave+0.45*(P.delay+P.sweep*radius);
    const p={x:x0,y:y0,w:x1-x0,h:y1-y0,poly,c,t0:S.ant+P.crackTime+release,vx:(r2*2-1)*P.spread+bx/bl*bv,vy:-r3*P.kick+by/bl*bv,g:P.gravity*(1+(r4*2-1)*P.gvar),rot:(r5<0.5?-1:1)*(0.38+Math.abs(r5-0.5)*1.24)*P.spin*energy};
    finish(p);S.parts.push(p);
  });
  S.t0min=S.parts.reduce((m,p)=>Math.min(m,p.t0),1e9);S.t0max=S.parts.reduce((m,p)=>Math.max(m,p.t0),0);
}
function buildGlint(){
  const r=rng(P.seed*193+7);S.duration=P.gDur+P.gPause;S.loop=true;
  for(let k=0;k<P.gCount;k++){const q=pickOpaque(r,null,null),a=r(),b=r(),c=r();if(q)S.stars.push({x:q[0],y:q[1],ph:a,sz:0.45+b*0.75,rot:c*0.8})}
}
function toonFrontY(t){const u=ez(P.sweep>0?(t-P.delay)/P.sweep:(t>=P.delay?1:0));return P.dir!=="down"?S.H*(1-u):S.H*u}
function buildToon(){
  const m=P.toonMode,W=S.W,H=S.H,pad=P.pad,r=rng(P.seed*811+3),K=IMG.K;S.loop=m==="idle"||m==="perim";
  S.duration=m==="wave"?P.delay+P.sweep+P.toonOut:m==="ignite"?P.toonIn+P.toonHold+P.toonOut:S.loop?P.toonLoop:P.delay+P.toonDur+P.toonOut*0.6;
  const cw=W+2*pad,ch=H+2*pad,cg=Math.max(1.5,Math.max(cw,ch)/200),gw=Math.ceil(cw/cg)+2,gh=Math.ceil(ch/cg)+2,D=new Float32Array(gw*gh);
  if(m==="perim"||m==="ignite"){
    for(let j=0;j<gh;j++)for(let i=0;i<gw;i++)D[j*gw+i]=opaque(i*cg-pad,j*cg-pad)?0:1e6;
    const d1=cg,d2=cg*1.4142,f=(i,j,k,dd)=>{if(i>=0&&j>=0&&i<gw&&j<gh){const v=D[j*gw+i]+dd;if(v<D[k])D[k]=v}};
    for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const k=j*gw+i;f(i-1,j,k,d1);f(i,j-1,k,d1);f(i-1,j-1,k,d2);f(i+1,j-1,k,d2)}
    for(let j=gh-1;j>=0;j--)for(let i=gw-1;i>=0;i--){const k=j*gw+i;f(i+1,j,k,d1);f(i,j+1,k,d1);f(i+1,j+1,k,d2);f(i-1,j+1,k,d2)}
  }
  S.fg={cg,gw,gh,D,F:new Float32Array(gw*gh)};
  const rows=[];for(let y=0;y<H;y++)if(S.rowExt[y])rows.push(y);
  const tA=m==="wave"?P.delay:0,tB=m==="wave"?P.delay+P.sweep:m==="ignite"?P.toonIn+P.toonHold:S.duration;
  if(m==="burst"||m==="implode"){
    const outward=m==="burst",sign=outward?1:-1;
    // Embers inherit the moving front once. After release they travel independently.
    for(let i=0;i<P.toonSparks;i++){
      const g=0.11+r()*0.66,a=r()*Math.PI*2,rad=fireRadius(m,g),v=sign*P.toonRise*(0.7+r());
      const tt=P.delay+P.toonDur*g,life=Math.min((S.duration-tt)*0.94,0.26+0.32*r(),outward?1:rad/Math.max(1,-v));
      S.blobs.push({t0:tt,life,x:W/2+Math.cos(a)*rad,y:H/2+Math.sin(a)*rad,vx:v*Math.cos(a),vy:v*Math.sin(a)-32*K,size:(4+5*r())*K,ph:r()*6.283});
    }
  }
  if(rows.length&&m!=="burst"&&m!=="implode")for(let i=0;i<P.toonSparks;i++){
    const tt=tA+r()*(tB-tA),a=r(),b=r(),c=r(),d=r();let x,y;
    if(m==="wave"){y=toonFrontY(tt);const e=S.rowExt[Math.min(H-1,Math.max(0,y|0))];if(!e)continue;x=e[0]+a*(e[1]-e[0])}
    else if(m==="idle"){y=P.toonBase/100*H;const e=S.rowExt[Math.min(H-1,Math.max(0,y|0))]||[0,W];x=e[0]+a*(e[1]-e[0])}
    else{y=rows[Math.floor(a*rows.length)];const e=S.rowExt[y];x=b<0.5?e[0]:e[1]}
    S.blobs.push({t0:tt,life:0.5+0.7*c,x,y,vx:(d-0.5)*90*K,vy:-(P.toonRise*(0.7+0.8*b)),size:(3+5*c)*K,ph:r()*6.283})}
}
let PN_P=null,PN_G=null,PN_S=-1;
function pnInit(seed){if(PN_S===seed)return;PN_S=seed;const r=rng(seed*1013+7),p=[];PN_P=new Uint8Array(512);PN_G=new Float32Array(512);
  for(let i=0;i<256;i++)p[i]=i;for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1)),t=p[i];p[i]=p[j];p[j]=t}
  for(let i=0;i<512;i++)PN_P[i]=p[i&255];for(let i=0;i<256;i++){const a=r()*6.2832;PN_G[i*2]=Math.cos(a);PN_G[i*2+1]=Math.sin(a)}}
function pn(x,y,px){
  let xi=Math.floor(x),yi=Math.floor(y);const xf=x-xi,yf=y-yi;let x1=xi+1;if(px){xi=((xi%px)+px)%px;x1=((x1%px)+px)%px}
  const Q=PN_P,G=PN_G,y0=yi&255,y1=(yi+1)&255,a=Q[(Q[xi&255]+y0)&255]*2,b=Q[(Q[x1&255]+y0)&255]*2,c=Q[(Q[xi&255]+y1)&255]*2,d=Q[(Q[x1&255]+y1)&255]*2;
  const u=xf*xf*xf*(xf*(xf*6-15)+10),v=yf*yf*yf*(yf*(yf*6-15)+10);
  const n00=G[a]*xf+G[a+1]*yf,n10=G[b]*(xf-1)+G[b+1]*yf,n01=G[c]*xf+G[c+1]*(yf-1),n11=G[d]*(xf-1)+G[d+1]*(yf-1),nx0=n00+(n10-n00)*u,nx1=n01+(n11-n01)*u;
  return(nx0+(nx1-nx0)*v)*1.6;
}
// flowing-noise fire: heat map of the source + noise that scrolls along the flame, thresholded into flat colour bands
function fireRadius(m,g){
  const u=c01(g),R=Math.min(S.W,S.H)/2+P.pad-softPx();
  const maxR=Math.max(1,R-Math.min(0.52*R,P.toonH*(m==="burst"?1.04:0.55)));
  if(P.ease==="lin")return maxR*(m==="burst"?u:1-u);
  return maxR*(m==="burst"?1-Math.pow(1-u,1.65):1-u*(0.42+0.58*u));
}
function fireField(t){
  pnInit(P.seed);
  const m=P.toonMode,fg=S.fg,{cg,gw,gh,D,F}=fg,W=S.W,H=S.H,pad=P.pad,lam=Math.max(4,P.toonSize),ls=lam*P.toonStretch,Hh=Math.max(4,P.toonH),rag=P.toonRag,holes=P.toonHoles,curl=P.toonCurl/lam,lin=P.ease==="lin";
  const loop=S.loop,Dur=S.baseDur||S.duration,wl=loop?t/Dur:0,nrm=loop?1/Math.sqrt(wl*wl+(1-wl)*(1-wl)):1,s1=P.toonRise*t/ls,s2=P.toonRise*(t-Dur)/ls;
  const edge=m==="perim"||m==="ignite",polar=m==="burst"||m==="implode",cx=W/2,cy=H/2,Rref=Math.min(W,H)/2;let per=0;
  if(polar){per=Math.max(4,Math.round(6.2832*Rref/lam));if(per%2)per++}
  let y0=0,ext=[0,W],hIn=1,vOut=0,g=0,Rb=0,Rmax=0,up=P.dir!=="down";
  if(m==="wave"){y0=toonFrontY(t);const a=(t-P.delay)/0.3;hIn=a<=0?0:a<1?(lin?a:outBack(a,1+P.punch*1.5)):1;vOut=c01((t-P.delay-P.sweep)/P.toonOut);
    const row=Math.min(H-1,Math.max(0,Math.floor(y0))),span=Math.max(6,Hh*0.8);let e2=null,sw=0,sa=0,sb=0;
    for(let y=Math.max(0,Math.floor(y0-span));y<=Math.min(H-1,Math.ceil(y0+span));y++){const e=S.rowExt[y];if(!e)continue;const w=1-Math.abs(y-y0)/(span+1);if(w<=0)continue;const w2=w*w;sw+=w2;sa+=e[0]*w2;sb+=e[1]*w2}
    if(sw>0)e2=[sa/sw,sb/sw];for(let d=1;d<H&&!e2;d++)e2=S.rowExt[row+d]||S.rowExt[row-d];if(e2)ext=e2}
  else if(m==="idle"){y0=P.toonBase/100*H;ext=S.rowExt[Math.min(H-1,Math.max(0,Math.floor(y0)))]||[0,W]}
  else if(m==="ignite"){vOut=c01((t-P.toonIn-P.toonHold)/P.toonOut)}
  else if(polar){
    g=(t-P.delay)/P.toonDur;Rb=fireRadius(m,g);
    hIn=snapPow(c01(g/0.16),lin);
    vOut=m==="burst"?c01((g-0.64)/0.41):c01((t-P.delay-P.toonDur)/(P.toonOut*0.42));
    if(g<=0||vOut>=1){F.fill(-10);return {y0,g}}
  }
  const bulbs=[];
  if((m==="wave"||m==="idle")&&P.toonBulb>0){const sp=Math.max(lam*0.55,Hh*0.55,(ext[1]-ext[0])/12),mid=(ext[0]+ext[1])/2,half=Math.max(sp,(ext[1]-ext[0])/2),ph=loop?6.2832*t/Dur:t*2.2;
    for(let i=Math.floor((ext[0]-sp)/sp);i<=Math.ceil((ext[1]+sp)/sp);i++){const h1=hash(i*7.31+P.seed),h2=hash(i*3.17+P.seed*1.7),h3=hash(i*5.53+P.seed*2.3),bx=(i+0.5)*sp+(h1-0.5)*sp*0.3,
        ins=c01(Math.min(bx-ext[0],ext[1]-bx)/sp+0.5),wg=ins*ins*(3-2*ins);if(wg<0.03)continue;const un=Math.max(-1,Math.min(1,(bx-mid)/half)),br=sp*0.85*(0.85+0.3*h2)*(1+0.08*Math.sin(ph*(1+(Math.abs(i)%2))+i*2.1))*(0.45+0.55*wg);
      bulbs.push({x:bx,y:y0-br*0.3+(h3-0.5)*Hh*0.12-un*un*Hh*0.22,r:br,hk:(0.95+0.85*h3)*(1-0.55*un*un)*(0.4+0.6*wg),un})}
    if(!bulbs.length)bulbs.push({x:mid,y:y0-sp*0.3,r:sp,hk:1,un:0})}
  const gi=m==="ignite"?t/P.toonIn:1,kill=1.25*(snapPow(vOut,lin));
  for(let j=0;j<gh;j++){const y=j*cg-pad;for(let i=0;i<gw;i++){
    const x=i*cg-pad,k=j*gw+i;let Lu,av,th=0,r=0;
    if(polar){const dx=x-cx,dy=y-cy;r=Math.hypot(dx,dy);th=Math.atan2(dy,dx);Lu=(th/6.2832+0.5)*per;
      const side=m==="burst"?r-Rb:Rb-r;
      if(side>Hh*1.95||side< -lam*1.7){F[k]=-10;continue}
      av=side/ls}else{Lu=x/lam;av=-y/ls;if(edge)th=Math.atan2(y-cy,x-cx)}
    const ph=per>>1;
    let w=curl*pn(Lu*0.5+13.7,av*0.5-s1*0.3+1.1,ph),N=0.76*pn(Lu+w,av-s1,per)+0.24*pn(Lu*2+7.3+w*2,av*2-s1*3.1+3.1,per*2),B=pn(Lu+31.4,av*0.9-s1*2.2+11,per),T=pn(Lu*0.5+5,s1*0.35+9,ph);
    if(loop){const w2=curl*pn(Lu*0.5+13.7,av*0.5-s2*0.3+1.1,ph),N2=0.76*pn(Lu+w2,av-s2,per)+0.24*pn(Lu*2+7.3+w2*2,av*2-s2*3.1+3.1,per*2);
      N=((1-wl)*N+wl*N2)*nrm;B=((1-wl)*B+wl*pn(Lu+31.4,av*0.9-s2*2.2+11,per))*nrm;T=((1-wl)*T+wl*pn(Lu*0.5+5,s2*0.35+9,ph))*nrm}
    let He=Hh*Math.min(1.35,Math.max(0.4,0.85+0.4*T)),Sv,h;
    if(edge){h=D[k];const upn=(1-Math.sin(th))/2;He*=0.5+0.75*upn;
      if(m==="ignite"){const el=c01(gi*1.5-(1-c01(y/H))*0.5);He*=lin?el:outBack(el,1.3);Sv=1.3-Math.pow(h/Math.max(1,He),0.9)-(1-el)*1.6}
      else Sv=1.3-Math.pow(h/Math.max(1,He),0.9)}
    else if(!polar){h=y0-y;He*=hIn*(1+0.35*Math.sin(Math.PI*c01(vOut/0.4)));const tl=Math.min(lam,Hh*0.3),pen=Math.max(0,ext[0]-x,x-ext[1])/(0.6*tl);
      Sv=(h>=0?1.3-Math.pow(h/Math.max(1,He),0.9):1.3+h/(tl*(0.35+0.9*Math.max(0,N+0.45))))-pen-(hIn<=0?9:0);
      if(bulbs.length){let best=-9,acc=0;for(const bb of bulbs){const dx=x-bb.x,dy=y-bb.y;let q;
          if(dy>0)q=Math.hypot(dx/bb.r,dy/(bb.r*0.8));else{const hn=-dy/Math.max(1,He*bb.hk),rx=bb.r*Math.max(0.07,1-0.86*Math.pow(Math.min(1,hn),0.7));q=Math.hypot((dx+bb.un*bb.r*0.9*hn)/rx,hn)}
          acc+=Math.exp(5*(1.3-0.8*Math.pow(q,1.25)))}best=Math.log(acc+1e-9)/5;
        Sv=Sv+(best-(hIn<=0?9:0)-Sv)*P.toonBulb}}
    else{
      const outward=m==="burst",core=c01(r/(0.65*lam)),pulse=c01(g);
      h=(outward?r-Rb:Rb-r)+core*lam*(0.2*T+0.14*N);
      He*=hIn*(outward?1-0.38*pulse:0.48+0.52*c01(Rb/Hh));
      const width=lam*(outward?0.95-0.6*pulse:0.55+0.26*pulse)*hIn;
      Sv=1.34-(h>=0?h/Math.max(1,He):-h/Math.max(1,width));
      Sv-=0.92*(1-hIn);
      N*=core;B*=core;h=Math.max(0,h);
    }
    const lowK=bulbs.length?c01((h+Hh*0.15)/(0.45*Math.max(1,He))):1;
    const amp=rag*(bulbs.length?0.12+0.88*lowK:h<0&&!polar&&!edge?0.75*Math.max(0,1+h/(Math.min(lam,Hh*0.3)*1.5)):0.3+0.7*Math.min(1,Math.max(0,h)/(0.3*Math.max(1,He))));
    F[k]=Sv-kill+amp*1.5*N-holes*1.5*Math.max(0,B-0.18)*lowK;
    if(polar)F[k]-=1.5*inCubic(vOut)+2*c01((r+softPx()-Math.min(W,H)/2-pad)/Math.max(1,softPx()));
  }}
  return{y0,g};
}
const snapPow=(v,lin)=>lin?v:v*v*(3-2*v);
// any colour a preset may hold (#rgb, #rgba, a name, rgb()) as #rrggbb, so "+aa" / "+00" alpha suffixes and rgb() always work
const hex6=(()=>{const M=new Map();let x=null;return c=>{c=String(c==null?"#ffffff":c);if(/^#[0-9a-f]{6}$/i.test(c))return c;let v=M.get(c);if(v)return v;
  const m=/^#([0-9a-f])([0-9a-f])([0-9a-f])([0-9a-f])?$/i.exec(c);if(m)v="#"+m[1]+m[1]+m[2]+m[2]+m[3]+m[3];
  else{x=x||document.createElement("canvas").getContext("2d");x.fillStyle="#ffffff";x.fillStyle=c;const f=x.fillStyle;if(/^#[0-9a-f]{6}$/i.test(f))v=f;else{const n=(f.match(/[\d.]+/g)||[255,255,255]).slice(0,3).map(q=>Math.max(0,Math.min(255,Math.round(+q))));v="#"+n.map(q=>q.toString(16).padStart(2,"0")).join("")}}
  if(M.size>200)M.clear();M.set(c,v);return v}})();
const rgb=c=>{c=hex6(c);return[parseInt(c.substr(1,2),16),parseInt(c.substr(3,2),16),parseInt(c.substr(5,2),16)]};
function shardOf(poly){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,cx=0,cy=0;
  for(const q of poly){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]);cx+=q[0];cy+=q[1]}
  cx/=poly.length;cy/=poly.length;x0=Math.floor(x0);y0=Math.floor(y0);x1=Math.ceil(x1);y1=Math.ceil(y1);
  const c=mk(x1-x0,y1-y0),g=c.getContext("2d");g.beginPath();poly.forEach((q,k)=>k?g.lineTo(q[0]-x0,q[1]-y0):g.moveTo(q[0]-x0,q[1]-y0));g.closePath();g.clip();g.drawImage(S.src,-x0,-y0);
  return{x:x0,y:y0,w:x1-x0,h:y1-y0,poly,c,cx,cy};
}
function slashGeo(){
  const a=P.slAngle*Math.PI/180;
  let left=S.W,right=0,top=S.H,bottom=0;
  S.rowExt.forEach((span,y)=>{if(span){left=Math.min(left,span[0]);right=Math.max(right,span[1]);top=Math.min(top,y);bottom=y+1}});
  return {a,d:[Math.cos(a),Math.sin(a)],n:[-Math.sin(a),Math.cos(a)],c:[(left+right)/2,(top+bottom)/2+P.slOff/100*S.H]};
}
function buildSlash(){
  const W=S.W,H=S.H,{d,n,c}=slashGeo(),A=[c[0]-n[0]*10,c[1]-n[1]*10],B=[c[0]+n[0]*10,c[1]+n[1]*10],rect=[[0,0],[W,0],[W,H],[0,H]],tc=P.delay,t0=tc+P.slHold,r=rng(P.seed*907+5),K=IMG.K;
  S.ant=tc;
  [[clipPoly(rect,A,B),-1],[clipPoly(rect,B,A),1]].forEach(([poly,sg])=>{if(poly.length<3)return;const p=shardOf(poly),cr=[(n[0]*0.6+d[0]*0.8)*sg*P.slCreep,(n[1]*0.6+d[1]*0.8)*sg*P.slCreep];
    Object.assign(p,{xr:p.x,yr:p.y,cr,tc,x:p.x+cr[0],y:p.y+cr[1],t0,vx:(n[0]*0.75+d[0]*0.5)*sg*P.slSep,vy:(n[1]*0.75+d[1]*0.5)*sg*P.slSep-P.kick,g:P.gravity,rot:sg*P.spin});finish(p);S.parts.push(p)});
  const L=Math.hypot(W,H)/2;
  for(let i=0;i<P.slSparks;i++){const u=r()*2-1,x=c[0]+d[0]*u*L,y=c[1]+d[1]*u*L,sd=r()<0.5?-1:1,v=(90+r()*380)*K,al=(r()-0.5)*260*K,a1=r(),a2=r();
    if(!opaque(x,y))continue;S.blobs.push({t0:tc-0.06+0.06*(u+1)/2,life:0.22+0.4*a1,x,y,vx:n[0]*sd*v+d[0]*al,vy:n[1]*sd*v+d[1]*al-40*K,g:1100*K,size:(4+6*a2)*K,ph:0,wob:0,c1:"#ffffff",c2:P.slGlow})}
  S.order=S.parts;S.duration=S.parts.reduce((m,p)=>Math.max(m,p.tEnd),t0+0.35);
}
function buildStars(){
  const r=rng(P.seed*613+17),N=Math.max(1,Math.round(P.stN));S.loop=true;S.duration=P.stDur+P.stPause;
  S.starSprites=[starImage(P.stCol,128),starImage(P.stCol2,128)];
  for(let i=0;i<N;i++){
    const large=i%3===0;
    S.bits.push({ang:(i+0.43*(r()-0.5))/N*2*Math.PI,dist:0.74+0.46*r(),sz:large?1.15+0.3*r():0.44+0.42*r(),
      d:P.stDur*(large?0.018+0.055*r():0.105+0.135*r()),end:P.stDur*(large?0.96+0.04*r():0.64+0.29*r()),
      rot0:(r()-0.5)*70,spin:(r()<0.5?-1:1)*(large?0.45:0.86+r()*0.55),col:i%2,front:large});
  }
}
function starAt(b,t){
  if(t<b.d||t>=b.end)return null;
  const f=(t-b.d)/(b.end-b.d),lin=P.ease==="lin",o=lin?f:1-(1-f)**3.2,R0=Math.min(S.W,S.H)*0.23;
  const radius=R0+P.stDist*b.dist*o,angle=b.ang+0.13*b.spin*f;
  const x=S.W/2+Math.cos(angle)*radius,y=S.H/2+Math.sin(angle)*radius+P.stDist*(0.45*f*f-0.19*f);
  const limit=Math.max(0,Math.min(x+padX(),S.W+padX()-x,y+padY(),S.H+padY()-y)-1);
  const size=(lin?c01(f/0.19):outBack(f/0.22,0.8+P.punch))*(1-snapPow(c01((f-0.42)/0.58),false));
  return{x,y,sc:Math.min(size,2*limit/Math.max(1,P.stSize*b.sz)),rot:b.rot0+b.spin*P.stSpin*(b.end-b.d)*(0.45*f+0.55*o),f};
}
function starPath(c,R){
  c.beginPath();const sh=P.stShape;if(sh==="circle"){c.arc(0,0,R*0.8,0,6.2832);return}
  const n=sh==="spark"?4:5,inn=sh==="spark"?0.24:0.46;for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,q=i%2?R*inn:R;i?c.lineTo(Math.cos(a)*q,Math.sin(a)*q):c.moveTo(Math.cos(a)*q,Math.sin(a)*q)}c.closePath();
}
function starImage(col,px){
  const c=mk(px,px),x=c.getContext("2d"),lw=Math.min(px*0.18,px*P.toonLineW/Math.max(1,P.stSize));
  x.translate(px/2,px/2);x.lineJoin="round";starPath(x,px/2-lw-1);
  if(lw>0){x.strokeStyle=P.toonLine;x.lineWidth=lw*2;x.stroke()}
  x.fillStyle=col;x.fill();x.clip();
  const shine=x.createLinearGradient(0,-px*0.38,0,px*0.28);
  shine.addColorStop(0,"#fffbd9ec");shine.addColorStop(0.51,"#fffbd94d");shine.addColorStop(0.52,"#fffbd900");shine.addColorStop(1,"#c7350040");
  x.fillStyle=shine;x.fillRect(-px/2,-px/2,px,px);return c;
}
function buildBlast(){
  const r=rng(P.seed*449+29),N=Math.max(3,Math.round(P.fbN));S.loop=true;S.ant=P.punch>0?0.12:0;S.duration=S.ant+P.fbDur+P.fbPause;
  for(let k=0;k<2*N;k++){const small=k%2===1,kind=r();S.tng.push({ang:k/(2*N)*6.2832+(r()-0.5)*0.25,small,g:small?0.3+0.3*r():(kind<0.35?1.05+0.3*r():0.65+0.35*r()),wm:small?0.55+0.3*r():0.8+0.5*r(),cm:0.4+0.9*r(),hd:r()<0.5?-1:1,st:r(),lean:(r()-0.5)*0.5,ph:r()*6.283,cph:r()*6.283})}
  for(let i=0;i<N*2;i++)S.holes.push({ang:r()*6.2832,t0:0.15+r()*0.6,life:0.22+0.2*r(),r0:0.16+0.22*r()});
  for(let i=0;i<N*2;i++)S.drops.push({ang:r()*6.2832,t0:0.2+r()*0.45,life:0.25+0.25*r(),d:0.3+0.9*r(),sz:0.5+0.7*r()});
}
function tonguePts(Bx,By,ux,uy,h,w0,C,lean,hk,a1,a2,pin){
  const tx0=-uy,ty0=ux,N=18,lat=f=>lean*h*f+C*(Math.sin(f*3.8+a1)*f*0.75+hk*f*f*f*1.1),al=f=>h*(f-0.1*Math.abs(hk)*f*f*f),pt=f=>[Bx+tx0*lat(f)+ux*al(f),By+ty0*lat(f)+uy*al(f)],L=[],Rr=[];
  for(let i=0;i<N;i++){const f=i/N,p=pt(f),q=pt(f+0.03),tx=q[0]-p[0],ty=q[1]-p[1],l=Math.hypot(tx,ty)||1,body=(0.7+0.55*Math.sin(Math.PI*Math.min(1,f*1.7)))*Math.pow(1-f,0.6),spin=Math.pow(Math.sin(Math.PI*f),0.8)*0.6,hw=w0*(body*(1-pin)+spin*pin)*(1+0.24*f*Math.sin(f*6.5+a2));
    L.push([p[0]+ty/l*hw,p[1]-tx/l*hw]);Rr.push([p[0]-ty/l*hw,p[1]+tx/l*hw])}
  return L.concat([pt(1)],Rr.reverse());
}
function buildAura(){
  const w=Math.max(.6,P.auW),m=Math.ceil(Math.min(P.pad,10*w+3)),W=S.W+2*m,H=S.H+2*m;
  S.silM=m;S.loop=true;S.duration=P.auDur;
  // Blur the original alpha at source resolution. The symbol covers the interior
  // once, so its antialiased edge stays in contact with the light even at 1x.
  function light(passes){
    const c=mk(W,H),g=c.getContext("2d"),mask=mk(W,H),a=mask.getContext("2d");
    a.drawImage(S.src,m,m);
    for(const [sigma,gain,white] of passes){
      a.globalCompositeOperation="source-in";a.fillStyle=P.auCol;a.fillRect(0,0,W,H);
      if(white){a.globalCompositeOperation="source-atop";a.globalAlpha=white;a.fillStyle="#fff";a.fillRect(0,0,W,H);a.globalAlpha=1}
      g.filter="blur("+Math.max(.45,w*sigma)+"px)";g.globalAlpha=gain;g.drawImage(mask,0,0);
    }
    return c;
  }
  S.auBloom=light([[3.45,.95],[1.7,.8]]);
  S.auRim=light([[1,.94],[.48,1,.16],[.23,1,.78]]);
  const beam=light([[2.7,1,.15],[1.35,1,.32],[.88,1,.84],[.58,1,1],[.36,1,1]]);
  // Overlapping sectors follow the actual PNG silhouette, including cutouts.
  // Trim the interior and empty space before packing these into Spine.
  const b=beam.getContext("2d");b.globalCompositeOperation="destination-out";b.drawImage(S.src,m,m);
  S.auArcs=[];
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4,c=mk(W,H),g=c.getContext("2d"),grad=g.createConicGradient(a-Math.PI,W/2,H/2);
    for(const [u,v] of [[0,0],[.32,0],[.375,.18],[.44,.77],[.5,1],[.56,.77],[.625,.18],[.68,0],[1,0]])grad.addColorStop(u,"rgba(255,255,255,"+v+")");
    g.drawImage(beam,0,0);g.globalCompositeOperation="destination-in";g.fillStyle=grad;g.fillRect(0,0,W,H);
    const patch=ovTrim(c);
    if(patch)S.auArcs.push({...patch,a});
  }
}
function auraState(t){
  const f=t/(S.baseDur||S.duration),angle=f*2*Math.PI,phase=angle-.16*Math.sin(angle)-2.4;
  const pulse=(1-Math.cos(angle))*.5,glow=P.auGlow,parts=[];
  function add(id,c,al,sc=1,x=0,y=0){
    parts.push({id,c,al:c01(al),sc,x,y});
  }
  if(glow>0){
    for(let k=0;k<P.auN;k++){
      const u=(f+k/P.auN)%1;
      add("echo"+k,S.auBloom,glow*.34*Math.sin(Math.PI*u)**2*(1-.65*u),1+P.auSpread*(P.ease==="lin"?u:1-(1-u)**2));
    }
    add("bloom",S.auBloom,glow*(.43+.26*pulse),1+.012*P.punch*pulse);
  }
  add("outline",S.auRim,.67+.25*pulse);
  S.auArcs.forEach(({c,x0,y0,w,h,a},i)=>{
    const u=Math.cos(a-phase),v=((1+u)/2)**7+.43*((1-u)/2)**9;
    add("light"+i,c,v*(.58+.32*glow),1,x0+w/2-S.auRim.width/2,y0+h/2-S.auRim.height/2);
  });
  return parts;
}
function buildPuff(){
  const r=rng(P.seed*271+11);S.ant=P.punch>0?0.14:0.04;S.puffs=[{ang:0,dist:0,r:1.38,d:0,spin:0,end:0.57}];
  for(let k=0;k<P.puffN;k++)S.puffs.push({ang:k/P.puffN*6.283+(r()-0.5)*0.26,dist:0.78+0.42*r(),r:0.59+0.53*r(),d:r()*0.085,spin:(r()-0.5)*0.67,end:0.73+0.27*r()});
  S.duration=S.ant+P.puffDur;
}

/* ---------- render ---------- */
let LAY={};
function layer(n,w,h){const key=n+"_"+w+"x"+h;let c=LAY[key];if(!c)c=LAY[key]=mk(w,h);
  const x=c.getContext("2d");x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation="source-over";x.clearRect(0,0,w,h);return x}
// glow sprites by colour; dragging a colour picker makes many colours, so only the last 64 are kept
const SPR=new Map();
function sprite(col){col=hex6(col);let c=SPR.get(col);if(c)return c;if(SPR.size>=64)SPR.delete(SPR.keys().next().value);c=mk(64,64);SPR.set(col,c);const x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,col);g.addColorStop(0.35,col+"aa");g.addColorStop(1,col+"00");x.fillStyle=g;x.fillRect(0,0,64,64);return c}
function softMask(L,fw,fh,s){
  const sp=Math.min(P.soft,padX())*s,sy=Math.min(P.soft,padY())*s;if(sp<=0.5&&sy<=0.5)return;L.setTransform(1,0,0,1,0,0);L.globalAlpha=1;L.globalCompositeOperation="destination-out";
  const e=(x0,y0,x1,y1,rx,ry,rw,rh)=>{const g=L.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,"rgba(0,0,0,1)");g.addColorStop(1,"rgba(0,0,0,0)");L.fillStyle=g;L.fillRect(rx,ry,rw,rh)};
  if(sy>0.5){e(0,0,0,sy,0,0,fw,sy);e(0,fh,0,fh-sy,0,fh-sy,fw,sy)}if(sp>0.5){e(0,0,sp,0,0,0,sp,fh);e(fw,0,fw-sp,0,fw-sp,0,sp,fh)}L.globalCompositeOperation="source-over";
}
function maskLayer(i,fw,fh,s){const M=layer("M"+i,fw,fh);M.setTransform(s,0,0,s,P.pad*s,P.pad*s);return M}
function cutHoles(M,holes,inset){if(!holes.length)return;M.globalCompositeOperation="destination-out";M.fillStyle="#000";M.beginPath();
  for(const h of holes){const r=h.r+inset;if(r<=0)continue;M.moveTo(h.x+r,h.y);M.arc(h.x,h.y,r,0,6.2832)}M.fill();M.globalCompositeOperation="source-over"}
function compose(masks,fw,fh,s,glow,gr){ // flat cartoon layers + outline + optional halo
  const L=layer("CL",fw,fh);L.imageSmoothingEnabled=true;const lw=P.toonLineW*s;
  if(lw>0.2){const X=layer("CS",fw,fh);X.drawImage(masks[0],0,0);X.globalCompositeOperation="source-in";X.fillStyle=P.toonLine;X.fillRect(0,0,fw,fh);
    for(let a=0;a<16;a++)L.drawImage(X.canvas,Math.cos(a*Math.PI/8)*lw,Math.sin(a*Math.PI/8)*lw)}
  for(const m of masks)L.drawImage(m,0,0);
  softMask(L,fw,fh,s);
  if(!(glow>0))return L.canvas;
  const k=Math.max(2,gr*s/3),gw=Math.max(1,Math.ceil(fw/k)),gh=Math.max(1,Math.ceil(fh/k)),G=layer("CG",gw,gh);
  G.imageSmoothingEnabled=true;G.imageSmoothingQuality="high";G.drawImage(L.canvas,0,0,gw,gh);
  const G2=layer("CG2",Math.max(1,gw>>1),Math.max(1,gh>>1));G2.imageSmoothingEnabled=true;G2.drawImage(G.canvas,0,0,G2.canvas.width,G2.canvas.height);
  const O=layer("CO",fw,fh);O.imageSmoothingEnabled=true;O.globalAlpha=Math.min(1,glow*0.75);O.drawImage(G.canvas,0,0,fw,fh);
  O.globalAlpha=Math.min(1,glow*0.55);O.drawImage(G2.canvas,0,0,fw,fh);O.globalAlpha=1;O.drawImage(L.canvas,0,0);return O.canvas;
}
// Layers: other effects (VFX presets and Spine) drawn over this one, each from its own start time. P.lay is JSON [{fx,st,off}].
const LAYP=new Map(),LAYC=[];let LAYDEPTH=0;
function layParse(str){if(!str)return LAYP.none||(LAYP.none=[]);let v=LAYP.get(str);if(!v){try{v=JSON.parse(str)}catch(e){v=[]}if(!Array.isArray(v))v=[];const cl=(x,a,b,d)=>{x=+x;return isFinite(x)?Math.max(a,Math.min(b,x)):d};v=v.filter(l=>l&&typeof l.fx==="string").map(l=>{const o=Object.assign({},l,{st:cl(l.st,0,600,0),sp:cl(l.sp,0.1,8,1),off:!!l.off});if("op" in l)o.op=cl(l.op,0,1,1);for(const k of ["ef","es"])if(k in l)o[k]=cl(l[k],0,600,0);return o});if(LAYP.size>200)LAYP.clear();LAYP.set(str,v)}return v}
function layBuild(k){const C=CTX[k],bP=P,bS=S;if(C.dirty){P=C.P;S=C.S;try{padNorm();build();C.dirty=false;S.baseDur=S.duration}finally{P=bP;S=bS}}return C.S.baseDur||C.S.duration||0}
function layDur(){const L=layParse(P.lay);if(!L.length||LAYDEPTH)return;const b=S.baseDur||S.duration;let d=b;for(const l of L){if(l.off||!CTX[l.fx]||CTX[l.fx].P===P)continue;d=Math.max(d,(l.st||0)+layBuild(l.fx)/(l.sp||1))}
  // a looping effect repeats whole: the scene lasts a whole number of its loops, so the exported loop closes without a jump
  if(S.loop&&b>0&&d>b+1e-6)d=Math.ceil(d/b-1e-6)*b;S.lover=d-b;S.duration=d}
function render(ctx,t,s,preview){
  const L=LAYDEPTH?[]:layParse(P.lay);if(!L.length)return renderOne(ctx,t,s,preview);
  const bP=P,bS=S,bd=S.baseDur||S.duration,fw=Math.round(FW()*s),fh=Math.round(FH()*s);
  renderOne(ctx,S.loop?t%bd:Math.min(t,bd),s);LAYDEPTH++;let i=0;
  // the effect's own P and S always come back, even when a layer fails to draw
  try{for(const l of L){const C=CTX[l.fx];i++;if(l.off||!C||C.P===bP||!FX[l.fx])continue;if(FX[l.fx].sp&&typeof SPFX!=="undefined"&&(SPFX[FX[l.fx].sp].state===0||SPFX[FX[l.fx].sp].state===3))loadSp(FX[l.fx].sp);
    const d=layBuild(l.fx);P=C.P;S=C.S;let te=(t-(l.st||0))*(l.sp||1);
    if(te>=0&&(S.loop||te<=d+1e-6)){if(S.loop)te%=d;const w=Math.round(FW()*s),h=Math.round(FH()*s),c=LAYC[i]||(LAYC[i]=document.createElement("canvas"));if(c.width!==w||c.height!==h){c.width=w;c.height=h}
      const g=c.getContext("2d"),was=P.kOnly;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);P.kOnly=true;try{renderOne(g,te,s)}finally{P.kOnly=was}ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=l.op==null?1:l.op;ctx.globalCompositeOperation=l.bl==="add"?"lighter":l.bl==="screen"?"screen":l.bl==="multiply"?"multiply":"source-over";ctx.drawImage(c,Math.round((fw-w)/2),Math.round((fh-h)/2));ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over"}}}
  finally{P=bP;S=bS;LAYDEPTH--;ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over"}const od=S.duration;layDur();if(S.duration<(S.baseDur||0))S.duration=od}
let PADC=null;
function renderOne(out,t,s,preview){
  const fw=Math.round((S.W+2*P.pad)*s),fh=Math.round((S.H+2*P.pad)*s),f=P.fx,px=padX(),py=padY(),cut=px!==P.pad||py!==P.pad;let ctx=out;
  if(cut){PADC=PADC||document.createElement("canvas");if(PADC.width!==fw||PADC.height!==fh){PADC.width=fw;PADC.height=fh}ctx=PADC.getContext("2d");ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,fw,fh)}
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.imageSmoothingEnabled=P.smooth;
  if(f==="glint")renderGlint(ctx,t,s,fw,fh);
  else if(FX[f].kit)renderKit(ctx,t,s,fw,fh);
  else if(FX[f].sp)renderSp(ctx,t,s,fw,fh,preview);
  else if(FX[f].toon)renderToon(ctx,t,s,fw,fh);
  else if(FX[f].tf)renderTf(ctx,t,s,fw,fh);
  else if(f==="pop")renderPop(ctx,t,s,fw,fh);
  else if(f==="puff")renderPuff(ctx,t,s,fw,fh);
  else if(f==="slash")renderSlash(ctx,t,s,fw,fh);
  else if(f==="stars")renderStars(ctx,t,s,fw,fh);
  else if(f==="aura")renderAura(ctx,t,s,fw,fh);
  else if(f==="blast")renderBlast(ctx,t,s,fw,fh);
  else if(f==="crack")renderCrack(ctx,t,s);
  else{renderParts(ctx,t,s,fw,fh);renderBlobs(ctx,t,s);if(f==="electric")renderBolts(ctx,t,s)}
  const ow=Math.round(FW()*s),oh=Math.round(FH()*s);
  if(cut){out.setTransform(1,0,0,1,0,0);out.globalAlpha=1;out.globalCompositeOperation="source-over";out.drawImage(PADC,-Math.round((P.pad-px)*s),-Math.round((P.pad-py)*s))}
  softMask(out,ow,oh,s);
  out.setTransform(1,0,0,1,0,0);out.globalAlpha=1;out.globalCompositeOperation="source-over";
  postFx(out,ow,oh,t,s);
}
// post-effects on the finished frame: pixelation, colour reduction, grain, scanlines, old-screen colour shift and curvature
let NOISE=null;
function postFx(ctx,fw,fh,t,s){
  const px=P.fxPix,po=P.fxPoster,no=P.fxNoise,sc=P.fxScan,sh=P.fxShift,cu=P.fxCurve;if(!(px>1||po>1||no>0||sc>0||sh>0||cu>0))return;
  const cell=px>1?Math.max(1,px*s):1;
  if(px>1||po>1){const w=Math.max(1,Math.round(fw/cell)),h=Math.max(1,Math.round(fh/cell)),A=layer("PXA",w,h);A.imageSmoothingEnabled=true;A.imageSmoothingQuality="high";A.drawImage(ctx.canvas,0,0,fw,fh,0,0,w,h);
    if(po>1||px>1){const im=A.getImageData(0,0,w,h),d=im.data,q=po>1?255/(Math.round(po)-1):0;
      for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;if(q){d[i]=Math.round(d[i]/q)*q;d[i+1]=Math.round(d[i+1]/q)*q;d[i+2]=Math.round(d[i+2]/q)*q}if(px>1)d[i+3]=d[i+3]>96?255:0}A.putImageData(im,0,0)}
    ctx.clearRect(0,0,fw,fh);ctx.imageSmoothingEnabled=px<=1;ctx.drawImage(A.canvas,0,0,w,h,0,0,fw,fh);ctx.imageSmoothingEnabled=P.smooth}
  if(no>0){if(!NOISE){NOISE=[];for(let k=0;k<4;k++){const c=mk(96,96),x=c.getContext("2d"),im=x.createImageData(96,96),d=im.data;for(let i=0;i<d.length;i+=4){const v=hash(i*0.37+k*91.7)<0.5?0:255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=Math.floor(hash(i*1.13+k*17.3)*255)}x.putImageData(im,0,0);NOISE.push(c)}}
    const tile=NOISE[Math.floor(t*18)&3],g=96*Math.max(cell,1.5*s);ctx.globalCompositeOperation="source-atop";ctx.globalAlpha=Math.min(1,no)*0.55;ctx.imageSmoothingEnabled=false;
    for(let y=0;y<fh;y+=g)for(let x=0;x<fw;x+=g)ctx.drawImage(tile,x,y,g,g);ctx.imageSmoothingEnabled=P.smooth}
  if(sc>0){const st=Math.max(2,Math.round(Math.max(cell,1.5*s)*2));ctx.globalCompositeOperation="source-atop";ctx.globalAlpha=1;ctx.fillStyle="rgba(0,0,0,"+Math.min(0.8,sc*0.7)+")";for(let y=0;y<fh;y+=st)ctx.fillRect(0,y,fw,Math.ceil(st/2))}
  ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1;
  if(sh>0||cu>0)crtWarp(ctx,fw,fh,Math.min(1,sh||0)*12*s,Math.min(1,cu||0));
}
// one pass over the pixels: the frame is bent like the glass of an old tube (its edges move inwards, nothing is cut off), red is read from the left, blue from the right.
// Colours are mixed premultiplied, so transparent edges get a coloured fringe and no dark rim
function crtWarp(ctx,fw,fh,shift,curve){
  if(fw<2||fh<2)return;
  const src=ctx.getImageData(0,0,fw,fh),a=src.data,out=ctx.createImageData(fw,fh),o=out.data,k=curve*0.45,cx=(fw-1)/2,cy=(fh-1)/2,stride=fw*4;
  // one channel (ch) at a point between pixels, premultiplied; its alpha goes to TA
  let TA=0;const tap=(x,y,ch)=>{
    const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0;let v=0;TA=0;
    for(let j=0;j<2;j++){const yy=y0+j;if(yy<0||yy>=fh)continue;const wy=j?fy:1-fy;if(!wy)continue;
      for(let i=0;i<2;i++){const xx=x0+i;if(xx<0||xx>=fw)continue;const n=yy*stride+xx*4,w=(i?fx:1-fx)*wy*a[n+3];if(w){TA+=w;v+=w*a[n+ch]}}}
    return v};
  for(let y=0,n=0;y<fh;y++){const ny=(y-cy)/cy;
    for(let x=0;x<fw;x++,n+=4){const nx=(x-cx)/cx,sx=cx+nx*(1+k*ny*ny)*cx,sy=cy+ny*(1+k*nx*nx)*cy;
      if(sx<-1-shift||sx>fw+shift||sy<-1||sy>fh)continue;
      const g=tap(sx,sy,1),ga=TA;let r,b,ra=ga,ba=ga;
      if(shift>0){r=tap(sx-shift,sy,0);ra=TA;b=tap(sx+shift,sy,2);ba=TA}else{r=tap(sx,sy,0);b=tap(sx,sy,2)}
      const al=Math.max(ra,ga,ba);if(al<0.5)continue;
      const d=(1-curve*0.28*Math.min(1,(nx*nx+ny*ny)/2))/al;o[n]=r*d;o[n+1]=g*d;o[n+2]=b*d;o[n+3]=al}}
  ctx.putImageData(out,0,0);
}
function renderParts(ctx,t,s,fw,fh){
  const pad=P.pad,L=layer("L",fw,fh),tc=P.tintAmt>0?P.tintCol:null;L.imageSmoothingEnabled=P.smooth;let moving=false;
  for(const p of S.order){
    if(t>=p.tEnd)continue;
    if(t<=p.t0){
      const x0=Math.round((pad+p.x)*s),y0=Math.round((pad+p.y)*s),x1=Math.round((pad+p.x+p.w)*s),y1=Math.round((pad+p.y+p.h)*s);
      ctx.globalAlpha=1;ctx.drawImage(S.src,p.x,p.y,p.w,p.h,x0,y0,x1-x0,y1-y0);
      if(tc&&P.heat>0){const h=1-(p.t0-t)/P.heat;if(h>0){ctx.globalCompositeOperation="source-atop";ctx.globalAlpha=h*P.tintAmt;ctx.fillStyle=tc;ctx.fillRect(x0,y0,x1-x0,y1-y0);ctx.globalCompositeOperation="source-over"}}
    }else{
      let a=alphaOf(p,t);if(P.flicker>0)a*=1-P.flicker*hash(p.i*13.7+Math.floor(t*24)*7.3);if(a<=0)continue;
      const u=t-p.t0,q=posAt(p,t),k=(1-P.shrink*u/(p.tEnd-p.t0))*(1+0.6*P.punch*tri(u)),w=p.w*k*s,h=p.h*k*s,ang=p.rs*u*Math.PI/180,c=Math.cos(ang),sn=Math.sin(ang);
      L.setTransform(c,sn,-sn,c,(pad+q[0]+p.w/2)*s,(pad+q[1]+p.h/2)*s);
      L.globalAlpha=a;L.drawImage(S.srcR,p.x,p.y,p.w,p.h,-w/2,-h/2,w,h);moving=true;
      if(tc){L.globalCompositeOperation="source-atop";L.globalAlpha=P.tintAmt;L.fillStyle=tc;L.fillRect(-w/2,-h/2,w,h);L.globalCompositeOperation="source-over"}
    }
  }
  if(!moving)return;
  ctx.globalAlpha=1;ctx.drawImage(L.canvas,0,0);
  if(P.glow>0){
    const k=Math.max(2,P.glowR*s/3),gw=Math.max(1,Math.ceil(fw/k)),gh=Math.max(1,Math.ceil(fh/k)),G=layer("G",gw,gh);
    G.imageSmoothingEnabled=true;G.imageSmoothingQuality="high";G.drawImage(L.canvas,0,0,gw,gh);
    const G2=layer("G2",Math.max(1,gw>>1),Math.max(1,gh>>1));G2.imageSmoothingEnabled=true;G2.drawImage(G.canvas,0,0,G2.canvas.width,G2.canvas.height);
    ctx.imageSmoothingEnabled=true;ctx.globalCompositeOperation="lighter";
    for(let g=P.glow;g>0;g-=1){ctx.globalAlpha=Math.min(1,g)*0.8;ctx.drawImage(G.canvas,0,0,fw,fh);ctx.globalAlpha=Math.min(1,g)*0.6;ctx.drawImage(G2.canvas,0,0,fw,fh)}
    ctx.globalCompositeOperation="source-over";ctx.imageSmoothingEnabled=P.smooth;
  }
}
function renderBlobs(ctx,t,s){
  if(!S.blobs.length)return;ctx.globalCompositeOperation="lighter";ctx.imageSmoothingEnabled=true;
  for(const b of S.blobs){
    const u=t-b.t0;if(u<0||u>=b.life)continue;const f=u/b.life;
    const x=b.x+b.vx*u+Math.sin(u*9+b.ph)*b.wob,y=b.y+b.vy*u+0.5*b.g*u*u,a=(1-f)*Math.min(1,f*10)*edgeA(x,y,x,y);if(a<=0.01)continue;
    const sz=b.size*(1-0.5*f)*s,X=(P.pad+x)*s,Y=(P.pad+y)*s;
    ctx.globalAlpha=a*0.7;ctx.drawImage(sprite(b.c2),X-sz/2,Y-sz/2,sz,sz);
    ctx.globalAlpha=a;ctx.drawImage(sprite(b.c1),X-sz/4,Y-sz/4,sz/2,sz/2);
  }
  ctx.globalCompositeOperation="source-over";ctx.imageSmoothingEnabled=P.smooth;
}
function jag(a,b,r,amp){
  let pts=[[a[0],a[1]],[b[0],b[1]]];const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,it=Math.max(2,Math.min(6,Math.ceil(Math.log2(l/6))));
  for(let k=0;k<it;k++){const o=[];for(let i=0;i<pts.length-1;i++){const p=pts[i],q=pts[i+1],d=(r()-0.5)*2*amp;o.push(p,[(p[0]+q[0])/2+nx*d,(p[1]+q[1])/2+ny*d])}o.push(pts[pts.length-1]);pts=o;amp*=0.55}
  return pts;
}
function strokeBolt(ctx,pts,s,w,al){
  ctx.beginPath();pts.forEach((q,i)=>{const X=(P.pad+q[0])*s,Y=(P.pad+q[1])*s;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)});
  ctx.strokeStyle=P.boltCol;ctx.globalAlpha=0.22*al;ctx.lineWidth=w*6*s;ctx.stroke();
  ctx.globalAlpha=0.5*al;ctx.lineWidth=w*2.6*s;ctx.stroke();
  ctx.strokeStyle="#ffffff";ctx.globalAlpha=al;ctx.lineWidth=w*s;ctx.stroke();
}
// where the electric front is at time t: the row (or column) it lights, its ends and how strongly the bolts show (0 = no bolts)
function boltFront(t){
  if(P.boltN<=0||P.dir==="all"||!(P.sweep>0))return null;const raw=(t-P.delay)/P.sweep;if(raw<0||raw>1)return null;
  const bsp=Math.min(1,(ez(Math.min(1,raw+0.02))-ez(Math.max(0,raw-0.02)))/0.04*1.2);
  const u0=ez(raw),hz=P.dir==="down"||P.dir==="up",u=(P.dir==="up"||P.dir==="right")?1-u0:u0;
  const pos=Math.min((hz?S.H:S.W)-1,Math.max(0,Math.floor(u*(hz?S.H:S.W)))),ext=(hz?S.rowExt:S.colExt)[pos];return{bsp,hz,pos,ext}}
// o (export): {tick, bsp} draws the bolts of one flicker tick at full strength, so the Spine export can key the strength on the slot
function renderBolts(ctx,t,s,o){
  const F=boltFront(t);if(!F||!F.ext)return;const bsp=o?o.bsp:F.bsp;if(!o&&bsp<0.06)return;
  const {hz,pos,ext}=F,K=IMG.K;
  const tick=o?o.tick:Math.floor(t*P.boltRate);ctx.globalCompositeOperation="lighter";ctx.lineJoin=ctx.lineCap="round";
  for(let n=0;n<P.boltN;n++){
    const r=rng(tick*7919+n*977+P.seed*31),A=hz?[ext[0],pos]:[pos,ext[0]],B=hz?[ext[1],pos]:[pos,ext[1]],pts=jag(A,B,r,P.boltAmp);
    strokeBolt(ctx,pts,s,P.boltW,(0.6+0.4*r())*bsp);
    for(let k=0;k<P.branches;k++){const q=pts[Math.floor(r()*pts.length)],len=(12+r()*60)*K*(r()<0.5?-1:1),off=(r()-0.5)*40*K,e=hz?[q[0]+off,q[1]+len]:[q[0]+len,q[1]+off],m=P.pad*0.5;
      e[0]=Math.min(S.W+m,Math.max(-m,e[0]));e[1]=Math.min(S.H+m,Math.max(-m,e[1]));
      strokeBolt(ctx,jag(q,e,r,Math.abs(len)*0.3),s,P.boltW*0.55,(0.5+0.4*r())*bsp)}
  }
  ctx.globalCompositeOperation="source-over";
}
// crack state at time t, shared by the preview and the bones export: impact point, how far the cracks reached, the shake and squash, the light's strength
function crackGeo(){const W=S.W,H=S.H,ix=P.impX/100*W,iy=P.impY/100*H;return{ix,iy,far:Math.max(Math.hypot(ix,iy),Math.hypot(W-ix,iy),Math.hypot(ix,H-iy),Math.hypot(W-ix,H-iy))}}
function crackR(t){const {far}=crackGeo(),tau=t-S.ant,k=P.crackTime>0?tau/P.crackTime:2;return tau<0?-1:k>=1?far+1:(P.ease==="lin"?k:outCubic(k))*far}
function crackShake(t){const ant=S.ant,tau=t-ant;let sq=1,ox=0,oy=0;
  if(ant>0&&t<ant)sq=1-0.06*P.punch*Math.sin(Math.PI*t/ant);
  else if(tau>=0&&tau<0.7){const d=Math.exp(-9*tau);ox=P.shake*d*Math.sin(70*tau);oy=P.shake*d*Math.cos(55*tau)*0.6;sq=1+0.05*P.punch*d*Math.cos(32*tau)}
  return{sq,ox,oy}}
// light breaking out: builds while the cracks spread, flares at the split, dies as the pieces fall
function crackGlowI(t){const ant=S.ant,tau=t-ant,k=P.crackTime>0?tau/P.crackTime:2;if(!(P.crGlow>0&&tau>=0))return 0;
  const age=t-S.t0min-0.135;
  const build=c01(k)*0.65+0.42*c01((t-ant-P.crackTime)/Math.max(0.03,S.t0min-ant-P.crackTime));
  return P.crGlow*(build+0.85*Math.exp(-Math.abs(age)*24))*Math.exp(-Math.max(0,age)*7.8)*c01((S.t0max+0.45-t)/0.16)}
// One feathered shaft shared by preview and all Spine ray attachments.
function crackBeam(){
  if(S.beam)return S.beam;
  const w=320,h=96,c=mk(w,h),x=c.getContext("2d"),im=x.createImageData(w,h),col=rgb(P.crGlowCol);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const f=i/w,v=(2*(j+0.5)/h-1)/(0.045+0.92*f),core=Math.exp(-v*v*170),edge=Math.exp(-v*v*4.8),a=(0.48*edge+0.52*core)*(1-f*f)*(1-f*f);
    const k=(j*w+i)*4;for(let q=0;q<3;q++)im.data[k+q]=col[q]+(255-col[q])*core*(1-f)*0.78;
    im.data[k+3]=255*a;
  }
  x.putImageData(im,0,0);return S.beam=c;
}
function crackRay(i,s){
  const u=hash(i*9.1+P.seed),v=hash(i*4.7+P.seed*3),a=(i+0.62*(u-0.5))*Math.PI*2/P.crRays;
  const l=(Math.max(S.W,S.H)/2+P.pad)*P.crRayLen*s*(0.75+0.32*v);
  return {a,l,h:l*Math.tan(P.crRayW*Math.PI/360)*(1.2+2.1*u),start:S.ant+P.crackTime*(0.5+0.35*v)};
}
function crackRayScale(r,t){
  const f=c01((t-r.start)/Math.max(0.09,S.t0min-r.start+0.055)),age=Math.max(0,t-S.t0min-0.115);
  return [outCubic(f)*(1+0.16*outCubic(age/0.24)),f*f*(1-0.9*outCubic(age/0.37))];
}
// the crack lines of the given pieces as one path (edges on the picture's border skipped, only those the cracks have reached)
function crackPath(ctx,pieces,R,s,ox,oy){const W=S.W,H=S.H,{ix,iy}=crackGeo();ctx.beginPath();
  for(const p of pieces){const n=p.poly.length;
    for(let i=0;i<n;i++){const a=p.poly[i],b=p.poly[(i+1)%n];
      if((a[0]<0.01&&b[0]<0.01)||(a[1]<0.01&&b[1]<0.01)||(a[0]>W-0.01&&b[0]>W-0.01)||(a[1]>H-0.01&&b[1]>H-0.01))continue;
      // Intersect each edge with the advancing circle, including both ends outside.
      const dx=b[0]-a[0],dy=b[1]-a[1],ax=a[0]-ix,ay=a[1]-iy,ll=dx*dx+dy*dy;
      if(ll<1e-10)continue;
      const u=-(ax*dx+ay*dy)/ll,dd=R*R-(ax+dx*u)**2-(ay+dy*u)**2;
      if(dd<=0)continue;
      const du=Math.sqrt(dd/ll),lo=Math.max(0,u-du),hi=Math.min(1,u+du);if(hi<=lo)continue;
      ctx.moveTo((ox+a[0]+lo*dx)*s,(oy+a[1]+lo*dy)*s);ctx.lineTo((ox+a[0]+hi*dx)*s,(oy+a[1]+hi*dy)*s)}}}
function crackStroke(ctx,s){if(P.crackW>0){ctx.save();ctx.translate(s*0.8*IMG.K,s*0.8*IMG.K);ctx.strokeStyle="#ffffff";ctx.globalAlpha=0.3;ctx.lineWidth=P.crackW*s;ctx.stroke();ctx.restore();
  ctx.strokeStyle=P.crackCol;ctx.globalAlpha=1;ctx.lineWidth=P.crackW*s;ctx.stroke()}}
// the glow over the crack lines: two wide strokes in the light's colour and a thin white core; parts (bits): 1 widest stroke, 4 middle stroke, 2 white core, 7 all
function crackGlowStroke(ctx,s,gI,parts){parts=parts||7;ctx.lineJoin="round";
  if(parts&5)ctx.strokeStyle=P.crGlowCol;if(parts&1){ctx.globalAlpha=Math.min(1,0.22*gI);ctx.lineWidth=P.crGlowW*3.2*s;ctx.stroke()}if(parts&4){ctx.globalAlpha=Math.min(1,0.55*gI);ctx.lineWidth=P.crGlowW*1.3*s;ctx.stroke()}
  if(parts&2){ctx.strokeStyle="#ffffff";ctx.globalAlpha=Math.min(1,gI);ctx.lineWidth=Math.max(1,P.crGlowW*0.38*s);ctx.stroke()}}
function crackLight(ctx,t,s,gI,rays,disc){const pad=P.pad,W=S.W,H=S.H,{ix,iy}=crackGeo(),X=(pad+ix)*s,Y=(pad+iy)*s,Lm=Math.max(W,H)/2+pad,rc=rgb(P.crGlowCol),col=a=>"rgba("+rc[0]+","+rc[1]+","+rc[2]+","+a+")";
  if(rays&&P.crRays>0){
    const beam=crackBeam();
    for(let i=0;i<P.crRays;i++){
      const r=crackRay(i,s),[sx,sy]=crackRayScale(r,t);if(sx<=0||sy<=0)continue;
      ctx.save();ctx.translate(X,Y);ctx.rotate(r.a);ctx.globalAlpha=Math.min(1,1.2*gI);
      ctx.drawImage(beam,0,-r.h*sy/2,r.l*sx,r.h*sy);ctx.restore();
    }
  }
  if(disc){const g2=ctx.createRadialGradient(X,Y,0,X,Y,Lm*0.45*s);g2.addColorStop(0,col(Math.min(1,0.85*gI)));g2.addColorStop(1,col(0));ctx.fillStyle=g2;ctx.fillRect((pad+ix-Lm*0.45)*s,(pad+iy-Lm*0.45)*s,Lm*0.9*s,Lm*0.9*s)}}
function renderCrack(ctx,t,s){
  const pad=P.pad,W=S.W,H=S.H,R=crackR(t),{sq,ox,oy}=crackShake(t),gI=crackGlowI(t);
  if(gI>0.01)crackLight(ctx,t,s,gI,true,true);
  ctx.imageSmoothingEnabled=true;ctx.save();
  const mx=(pad+W/2)*s,my=(pad+H/2)*s;ctx.translate(mx+ox*s,my+oy*s);ctx.scale(sq,sq);ctx.translate(-mx,-my);
  // Isolate the intact surface so source-atop never paints cracks onto the light.
  const surface=layer("crSurface",ctx.canvas.width,ctx.canvas.height),dest=ctx;ctx=surface;ctx.imageSmoothingEnabled=true;
  if(t<=S.t0min)ctx.drawImage(S.src,pad*s,pad*s,W*s,H*s);
  else for(const p of S.order)if(t<=p.t0)ctx.drawImage(p.c,(pad+p.x)*s,(pad+p.y)*s,p.w*s,p.h*s);
  if((P.crackW>0||gI>0.01)&&R>=0){
    crackPath(ctx,S.order.filter(p=>t<=p.t0),R,s,pad,pad);
    ctx.globalCompositeOperation="source-atop";ctx.lineCap="round";
    crackStroke(ctx,s);
    if(gI>0.01)crackGlowStroke(ctx,s,gI);
    ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1;
  }
  ctx=dest;ctx.drawImage(surface.canvas,0,0);ctx.restore();
  for(const p of S.order){
    if(t<=p.t0||t>=p.tEnd)continue;const a=alphaOf(p,t);if(a<=0)continue;const q=posAt(p,t),u=t-p.t0,pk=1+0.25*P.punch*tri(u);
    ctx.save();ctx.globalAlpha=a;ctx.translate((pad+q[0]+p.w/2)*s,(pad+q[1]+p.h/2)*s);ctx.rotate(p.rot*u*Math.PI/180);ctx.scale(pk,pk);
    ctx.drawImage(p.c,-p.w/2*s,-p.h/2*s,p.w*s,p.h*s);ctx.restore();
  }
  ctx.imageSmoothingEnabled=P.smooth;
}
function renderGlint(ctx,t,s,fw,fh){
  const pad=P.pad,W=S.W,H=S.H,dx=Math.round(pad*s),dy=Math.round(pad*s),dw=Math.round(W*s),dh=Math.round(H*s);
  if(!P.gOnly)ctx.drawImage(S.src,0,0,W,H,dx,dy,dw,dh);
  if(t>=P.gDur||!(P.gInt>0))return;
  const f=t/P.gDur,e=ez(f),O=layer("O",fw,fh),T=P.gType,col=hex6(P.gCol);
  O.setTransform(s,0,0,s,dx,dy);
  const band=(pos,w,al)=>{const a=P.gAngle*Math.PI/180,nx=Math.cos(a),ny=Math.sin(a),g=O.createLinearGradient(nx*(pos-w/2),ny*(pos-w/2),nx*(pos+w/2),ny*(pos+w/2));
    g.addColorStop(0,col+"00");g.addColorStop(0.5,col);g.addColorStop(1,col+"00");O.globalAlpha=al;O.fillStyle=g;O.fillRect(0,0,W,H)};
  if(T==="band"||T==="double"||T==="bandstars"){
    const a=P.gAngle*Math.PI/180,nx=Math.cos(a),ny=Math.sin(a),pr=[0,W*nx,H*ny,W*nx+H*ny],mn=Math.min(...pr),mx=Math.max(...pr),w=P.gWidth,pos=mn-w+(mx-mn+2*w)*e;
    band(pos,w,1);if(T==="double")band(pos-w*1.1,w*0.35,0.8);
  }else if(T==="ring"){
    const cx=P.impX/100*W,cy=P.impY/100*H,far=Math.max(Math.hypot(cx,cy),Math.hypot(W-cx,cy),Math.hypot(cx,H-cy),Math.hypot(W-cx,H-cy)),w=P.gWidth,R=(far+w)*(P.ease==="lin"?f:outCubic(f));
    const g=O.createRadialGradient(cx,cy,Math.max(0,R-w/2),cx,cy,R+w/2);g.addColorStop(0,col+"00");g.addColorStop(0.5,col);g.addColorStop(1,col+"00");
    O.globalAlpha=1-f*f*f;O.fillStyle=g;O.fillRect(0,0,W,H);
  }else if(T==="pulse"){O.globalAlpha=P.ease==="lin"?Math.sin(Math.PI*f):f<0.2?outCubic(f/0.2):1-inCubic((f-0.2)/0.8);O.fillStyle=col;O.fillRect(0,0,W,H)}
  O.setTransform(1,0,0,1,0,0);O.globalAlpha=1;O.globalCompositeOperation="destination-in";O.drawImage(S.src,0,0,W,H,dx,dy,dw,dh);O.globalCompositeOperation="lighter";
  if(T==="stars"||T==="bandstars")for(const st of S.stars){
    const k=(f-st.ph*0.65)/0.35;if(k<=0||k>=1)continue;
    const sc=P.ease==="lin"?Math.sin(Math.PI*k):k<0.35?outBack(k/0.35,1+P.punch*2):1-inCubic((k-0.35)/0.65),R=P.gSize*st.sz*sc*s/2,X=(pad+st.x)*s,Y=(pad+st.y)*s;if(R<=0.3)continue;
    O.save();O.translate(X,Y);O.rotate(st.rot+k*0.9);O.globalAlpha=Math.min(1,sc);O.fillStyle=col;O.beginPath();
    for(let i=0;i<8;i++){const a=i*Math.PI/4,rad=i%2?R*0.14:R;i?O.lineTo(Math.cos(a)*rad,Math.sin(a)*rad):O.moveTo(rad,0)}O.closePath();O.fill();
    O.globalAlpha=Math.min(1,sc)*0.8;O.drawImage(sprite(col),-R*0.7,-R*0.7,R*1.4,R*1.4);O.restore();
  }
  ctx.globalCompositeOperation=P.gOnly?"source-over":"lighter";
  for(let g=P.gInt;g>0;g-=1){ctx.globalAlpha=Math.min(1,g);ctx.drawImage(O.canvas,0,0)}
  ctx.globalCompositeOperation="source-over";
}
function renderToon(ctx,t,s,fw,fh){
  const pad=P.pad,W=S.W,H=S.H,m=P.toonMode,loop=S.loop,Dur=S.baseDur||S.duration,dx=Math.round(pad*s),dy=Math.round(pad*s),dw=Math.round(W*s),dh=Math.round(H*s),up=P.dir!=="down",pu=P.punch,lin=P.ease==="lin";
  const st=fireField(t),fg=S.fg,{cg,gw,gh,F}=fg,Z=P.toonSize;
  const pic=()=>{
    if(P.toonOnly)return;ctx.imageSmoothingEnabled=P.smooth;
    if(m==="wave"){const u=P.sweep>0?(t-P.delay)/P.sweep:(t>=P.delay?1:0);
      if(u<=0){ctx.drawImage(S.src,0,0,W,H,dx,dy,dw,dh);return}if(u>=1)return;
      const yf=st.y0,ye=up?dy-2:dy+dh+2;ctx.save();ctx.beginPath();ctx.moveTo(dx-2,ye);ctx.lineTo(dx+dw+2,ye);
      for(let x=W+8;x>=-8;x-=Z*0.2)ctx.lineTo((pad+x)*s,(pad+yf+Z*0.1*Math.sin(x/Z*5+t*9)+Z*0.06*Math.sin(x/Z*11-t*6))*s);
      ctx.closePath();ctx.clip();ctx.drawImage(S.src,0,0,W,H,dx,dy,dw,dh);ctx.restore();return}
    let k=1;const g=st.g;
    if(m==="burst"&&g>0&&g<1)k=1+0.14*pu*Math.exp(-5*g)*Math.sin(g*Math.PI*3.2)/0.62;
    if(m==="implode"){const q=g-1;if(q>0&&q<0.8)k=1+0.2*pu*Math.exp(-6*q)*Math.sin(q*14)}
    ctx.imageSmoothingEnabled=true;ctx.setTransform(k,0,0,k,(pad+W/2)*s,(pad+H/2)*s);ctx.drawImage(S.src,-W/2*s,-H/2*s,W*s,H*s);ctx.setTransform(1,0,0,1,0,0);
    const fq=m==="burst"?g:m==="implode"?g-1:-1;
    if(fq>=0&&fq<0.14){const O=layer("O",fw,fh);O.imageSmoothingEnabled=true;O.setTransform(k,0,0,k,(pad+W/2)*s,(pad+H/2)*s);O.drawImage(S.src,-W/2*s,-H/2*s,W*s,H*s);O.setTransform(1,0,0,1,0,0);O.globalCompositeOperation="source-in";O.fillStyle="#ffffff";O.fillRect(0,0,fw,fh);
      ctx.globalCompositeOperation="lighter";ctx.globalAlpha=(1-fq/0.14)*0.8;ctx.drawImage(O.canvas,0,0);ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1}
  };
  // threshold the field into bands at processing resolution (manual bilinear keeps contours clean)
  const q=Math.min(1,Math.sqrt(360000/(fw*fh))),pw=Math.max(2,Math.round(fw*q)),ph=Math.max(2,Math.round(fh*q)),Pc=layer("FP",pw,ph),im=Pc.createImageData(pw,ph),d=im.data,inv=1/(cg*s*q);
  const c1=rgb(P.toonC1),c2=rgb(P.toonC2),c3=rgb(P.toonC3),cl=rgb(P.toonLine),gI=(1/Math.max(8,P.toonH)+P.toonRag*1.2/Math.max(8,Z))/(s*q),aa=1/(1.4*gI),lb=0;
  const tM=0.5+lb+0.75*(1-P.toonMid),tC=0.5+lb+0.75*(1-P.toonCore),tH=tC+0.22,hot=P.toonHot;let any=false;
  // as in the noise-field presets: a pixel can't exceed its cell's largest corner, so cells and rows of cells below the threshold are skipped
  const XI=new Int32Array(pw),XF=new Float64Array(pw),CM=new Float32Array(gw),vis=aa>0&&aa<Infinity?0.5-0.5/aa-1e-4:-Infinity;let cj=-1,rowOn=false;
  for(let px=0;px<pw;px++){const gx=Math.min(gw-1.001,Math.max(0,(px+0.5)*inv));XI[px]=gx|0;XF[px]=gx-(gx|0)}
  for(let py=0;py<ph;py++){const gy=Math.min(gh-1.001,Math.max(0,(py+0.5)*inv)),j=gy|0,fy=gy-j,r0=j*gw,r1=r0+gw;
    if(j!==cj){cj=j;rowOn=false;for(let i=0;i<gw-1;i++){const m=Math.max(F[r0+i],F[r0+i+1],F[r1+i],F[r1+i+1]);CM[i]=m;if(m>vis)rowOn=true}}
    if(!rowOn)continue;
    for(let px=0;px<pw;px++){const i=XI[px];if(CM[i]<=vis)continue;const fx=XF[px],a=F[r0+i],b=F[r0+i+1],v=a+(b-a)*fx+((F[r1+i]+(F[r1+i+1]-F[r1+i])*fx)-(a+(b-a)*fx))*fy;
      const al=(v-0.5)*aa+0.5;if(al<=0)continue;const o=(py*pw+px)*4;any=true;
      let R,G,B;
      if(lb>0&&v<0.5+lb){const k=c01((v-0.5-lb)*aa+1);R=cl[0]+(c1[0]-cl[0])*k;G=cl[1]+(c1[1]-cl[1])*k;B=cl[2]+(c1[2]-cl[2])*k}
      else{const k2=c01((v-tM)*aa+0.5),k3=c01((v-tC)*aa+0.5);R=c1[0]+(c2[0]-c1[0])*k2;G=c1[1]+(c2[1]-c1[1])*k2;B=c1[2]+(c2[2]-c1[2])*k2;
        if(k3>0){R+=(c3[0]-R)*k3;G+=(c3[1]-G)*k3;B+=(c3[2]-B)*k3;if(hot>0&&v>tH){const kh=c01((v-tH)*aa+0.5)*hot;R+=(255-R)*kh;G+=(255-G)*kh;B+=(255-B)*kh}}}
      d[o]=R;d[o+1]=G;d[o+2]=B;d[o+3]=al>=1?255:al*255}}
  if(!any&&!S.blobs.length){pic();return}
  Pc.putImageData(im,0,0);
  const L=layer("FL",fw,fh);L.imageSmoothingEnabled=true;L.imageSmoothingQuality="high";
  if(P.toonGlow>0&&any){const k=Math.max(2,Z*0.45*s*q/3),gw2=Math.max(1,Math.ceil(pw/k)),gh2=Math.max(1,Math.ceil(ph/k)),G=layer("FG",gw2,gh2);G.imageSmoothingEnabled=true;G.imageSmoothingQuality="high";G.drawImage(Pc.canvas,0,0,gw2,gh2);
    const G2=layer("FG2",Math.max(1,gw2>>1),Math.max(1,gh2>>1));G2.imageSmoothingEnabled=true;G2.drawImage(G.canvas,0,0,G2.canvas.width,G2.canvas.height);
    L.globalAlpha=Math.min(1,P.toonGlow*0.75);L.drawImage(G.canvas,0,0,fw,fh);L.globalAlpha=Math.min(1,P.toonGlow*0.5);L.drawImage(G2.canvas,0,0,fw,fh);L.globalAlpha=1}
  // outline: the flame silhouette is spread by exactly the line width in every direction, then filled with the line colour
  if(P.toonLineW>0&&any){const w=Math.max(0.75,P.toonLineW*s),O=layer("FO",fw,fh),n=w>4?24:w>2?16:12;O.imageSmoothingEnabled=true;O.imageSmoothingQuality="high";
    for(let i=0;i<n;i++){const a=i/n*6.2832;O.drawImage(Pc.canvas,Math.cos(a)*w,Math.sin(a)*w,fw,fh)}O.drawImage(Pc.canvas,0,0,fw,fh);
    O.drawImage(O.canvas,0,0);O.drawImage(O.canvas,0,0);O.globalCompositeOperation="source-in";O.fillStyle=P.toonLine;O.fillRect(0,0,fw,fh);O.globalCompositeOperation="source-over";L.drawImage(O.canvas,0,0)}
  if(any)L.drawImage(Pc.canvas,0,0,fw,fh);
  if(S.blobs.length){L.globalCompositeOperation="lighter";const sp1=sprite(P.toonC3),sp2=sprite(P.toonC2);
    for(const b of S.blobs){let u=t-b.t0;if(loop)u=((u%Dur)+Dur)%Dur;if(u<0||u>=b.life)continue;const f=u/b.life,x=b.x+b.vx*u+Math.sin(u*7+b.ph)*6*IMG.K,y=b.y+b.vy*u,a=(1-f)*Math.min(1,f*8)*edgeA(x,y,x,y);if(a<=0.02)continue;
      const sz=b.size*(1-0.4*f)*s*1.6,X=(pad+x)*s,Y=(pad+y)*s;L.globalAlpha=a*0.8;L.drawImage(sp2,X-sz,Y-sz,sz*2,sz*2);L.globalAlpha=a;L.drawImage(sp1,X-sz/2,Y-sz/2,sz,sz)}
    L.globalCompositeOperation="source-over";L.globalAlpha=1}
  const behind=P.toonBehind&&m!=="wave";
  if(!behind)pic();ctx.globalAlpha=1;ctx.imageSmoothingEnabled=true;ctx.drawImage(L.canvas,0,0);if(behind)pic();
  ctx.imageSmoothingEnabled=P.smooth;
}
function popState(t){
  const f=t/P.popDur,A=P.popAmt,p=P.punch;if(f>=1||f<0)return{sx:1,sy:1,rot:0,g:f>=1?1:-1};
  if(f<0.18){const a=Math.sin(Math.PI*f/0.18)*p;return{sx:1+0.5*A*a,sy:1-0.6*A*a,rot:0,g:-1}}
  const g=(f-0.18)/0.82,sp=P.ease==="lin"?Math.sin(Math.PI*g):Math.exp(-4.5*g)*Math.sin(g*Math.PI*3.5)/0.62;
  return{sx:1+A*sp*(1-0.25*p),sy:1+A*sp*(1+0.25*p),rot:P.popRot*sp*0.7,g};
}
function renderPop(ctx,t,s,fw,fh){
  const pad=P.pad,W=S.W,H=S.H,st=popState(t),cx=(pad+W/2)*s,cy=(pad+H/2)*s,md=Math.max(20,Math.min(W/2+pad,H/2+pad)-P.popRing-softPx()*0.5),g=st.g;
  ctx.imageSmoothingEnabled=true;
  if(g>=0&&g<0.7&&P.popRing>0){
    const q=c01(g*1.45),o=outCubic(q),lw=P.popRing*(1-q)*s,draw=(col,extra)=>{
      ctx.strokeStyle=col;ctx.lineCap="round";
      ctx.lineWidth=lw+extra;ctx.beginPath();ctx.arc(cx,cy,md*(0.5+0.44*o)*s,0,6.2832);ctx.stroke();
      ctx.lineWidth=lw*0.8+extra;ctx.beginPath();
      for(let i=0;i<P.popRays;i++){const a=i/P.popRays*6.2832+0.26,r1=md*(0.55+0.3*o)*s,r2=r1+md*0.14*(1-q)*s;ctx.moveTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);ctx.lineTo(cx+Math.cos(a)*r2,cy+Math.sin(a)*r2)}
      ctx.stroke()};
    if(lw>0.3){if(P.toonLineW>0)draw(P.toonLine,P.toonLineW*2*s);draw(P.popCol,0)}
  }
  const tf=c=>{c.setTransform(1,0,0,1,0,0);c.translate(cx,cy);c.rotate(st.rot*Math.PI/180);c.scale(st.sx,st.sy)};
  tf(ctx);ctx.drawImage(S.src,-W/2*s,-H/2*s,W*s,H*s);ctx.setTransform(1,0,0,1,0,0);
  if(g>=0&&g<0.25){const O=layer("O",fw,fh);O.imageSmoothingEnabled=true;tf(O);O.drawImage(S.src,-W/2*s,-H/2*s,W*s,H*s);O.setTransform(1,0,0,1,0,0);
    O.globalCompositeOperation="source-in";O.fillStyle="#ffffff";O.fillRect(0,0,fw,fh);ctx.globalCompositeOperation="lighter";ctx.globalAlpha=(1-g*4)*0.75;ctx.drawImage(O.canvas,0,0);ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1}
  ctx.imageSmoothingEnabled=P.smooth;
}
function renderPuff(ctx,t,s,fw,fh){
  const pad=P.pad,W=S.W,H=S.H,ant=S.ant,cx=(pad+W/2)*s,cy=(pad+H/2)*s,p=P.punch;let sx=1,sy=1;
  if(t<ant){const a=Math.sin(Math.PI*t/ant)*p;sx=1+0.14*a;sy=1-0.16*a}
  else{const g=c01((t-ant)/0.16),k=P.ease==="lin"?1-g:1-snapPow(g,false);sx=k;sy=k}
  ctx.imageSmoothingEnabled=true;
  if(sx>0.002){ctx.setTransform(sx,0,0,sy,cx,cy+(1-sy)*H*s*0.15);ctx.drawImage(S.src,-W/2*s,-H/2*s,W*s,H*s);ctx.setTransform(1,0,0,1,0,0)}
  const G=(t-ant)/P.puffDur;
  if(G>0&&G<1){
    const M0=maskLayer(0,fw,fh,s),M1=maskLayer(1,fw,fh,s);
    const cloud=(x,y,R)=>{
      if(R<0.4)return;
      M0.beginPath();M0.arc(x,y,R,0,Math.PI*2);M0.fillStyle=P.puffCol2;M0.fill();
      const grad=M1.createRadialGradient(x-0.25*R,y-0.52*R,0,x-0.11*R,y-0.21*R,R);
      grad.addColorStop(0,P.puffCol);grad.addColorStop(0.58,P.puffCol);grad.addColorStop(1,hex6(P.puffCol)+"00");
      M1.fillStyle=grad;M1.beginPath();M1.arc(x-0.06*R,y-0.1*R,0.89*R,0,Math.PI*2);M1.fill();
    };
    for(const b of S.puffs){
      const f=c01((G-b.d)/(b.end-b.d));if(f<=0||f>=1)continue;
      const o=P.ease==="lin"?f:1-(1-f)**3.6,a=b.ang+b.spin*o;
      const d=P.puffDist*b.dist*o,x=W/2+Math.cos(a)*d,y=H/2+Math.sin(a)*d*0.87-P.puffDist*0.85*f*f;
      const R=P.puffSize*b.r*(P.ease==="lin"?c01(f*4):outBack(f*4,0.55+p))*(1-snapPow(c01((f-0.26)/0.74),false));
      cloud(x,y,R);
      if(b.dist>0){
        const r=R*(0.22+0.22*f),l=R*(0.77+1.35*f*f);
        cloud(x+Math.cos(a+0.85)*l,y+Math.sin(a+0.85)*l,r);
        cloud(x+Math.cos(a-0.75)*l*1.28,y+Math.sin(a-0.75)*l*1.28,r*0.66);
      }
    }
    ctx.drawImage(compose([M0.canvas,M1.canvas],fw,fh,s,0,0),0,0);
  }
  ctx.imageSmoothingEnabled=P.smooth;
}

// the hot line along the cut: glow, bright and white strokes, painted over the picture (atop) or, for the Spine export, on an empty canvas
const slashFl=t=>0.8+0.2*hash(Math.floor(t*40)+3);
function slashHot(c2,x0,y0,x1,y1,I,s,atop){if(I<=0.01)return;c2.globalCompositeOperation=atop?"source-atop":"source-over";c2.lineCap="round";c2.lineJoin="round";c2.beginPath();c2.moveTo(x0,y0);c2.lineTo(x1,y1);
  c2.strokeStyle=P.slGlow;c2.globalAlpha=0.35*I;c2.lineWidth=P.slW*3.2*s;c2.stroke();c2.globalAlpha=0.7*I;c2.lineWidth=P.slW*1.3*s;c2.stroke();
  c2.strokeStyle="#ffffff";c2.globalAlpha=I;c2.lineWidth=P.slW*0.4*s;c2.stroke();c2.globalCompositeOperation="source-over";c2.globalAlpha=1}
// the blade: a crescent that sweeps along the cut just before it, with speed lines
function slashBlade(ctx,t,s){
  const pad=P.pad,W=S.W,H=S.H,{a,c}=slashGeo(),tc=P.delay,lin=P.ease==="lin",L=Math.hypot(W,H)/2+pad*0.5,T1=0.07;
  const head=lin?c01((t-(tc-T1))/T1):outCubic((t-(tc-T1))/T1),X=(pad+c[0])*s,Y=(pad+c[1])*s;
  const tb=t-(tc-T1);
  if(tb>=0&&tb<T1+0.16){
    const tail=c01((tb-T1*0.5)/0.17),x1=(-L+2*L*head)*s,x0=(-L+2*L*(lin?tail:tail*tail))*s,len=x1-x0,fade=1-tail;
    if(len>2){ctx.save();ctx.translate(X,Y);ctx.rotate(a);
      const wd=P.slW*2.4*s*(0.35+0.65*fade),bend=P.slCurve*wd*2.2,mid=x0+len*0.62,cres=(k)=>{ctx.beginPath();ctx.moveTo(x0,0);ctx.quadraticCurveTo(mid,-bend-wd*k,x1,0);ctx.quadraticCurveTo(mid,-bend+wd*k*0.55,x0,0);ctx.closePath()};
      ctx.globalAlpha=Math.min(1,fade*1.6);
      cres(1);if(P.toonLineW>0){ctx.strokeStyle=P.toonLine;ctx.lineWidth=P.toonLineW*2*s;ctx.stroke()}ctx.fillStyle=P.slGlow;ctx.fill();
      cres(0.5);ctx.fillStyle=P.slCol;ctx.fill();
      ctx.strokeStyle=P.slCol;ctx.lineWidth=Math.max(1,P.slW*0.22*s);
      for(let i=0;i<4;i++){const oy=(i<2?-1:1)*wd*(1.6+1.3*(i%2))-bend*0.5,sx=x1-len*(0.25+0.18*i),ex=x1-len*0.04*i;ctx.globalAlpha=fade*0.75*(1-0.15*i);ctx.beginPath();ctx.moveTo(sx,oy);ctx.lineTo(ex,oy);ctx.stroke()}
      ctx.restore();ctx.globalAlpha=1}
  }
}
function renderSlash(ctx,t,s,fw,fh){
  const pad=P.pad,W=S.W,H=S.H,K=IMG.K,pu=P.punch,{a,d,n,c}=slashGeo(),tc=P.delay,t0=tc+P.slHold,lin=P.ease==="lin",L=Math.hypot(W,H)/2+pad*0.5,T1=0.07;
  ctx.imageSmoothingEnabled=true;ctx.lineCap="round";ctx.lineJoin="round";
  const fl=slashFl(t),hot=(c2,x0,y0,x1,y1,I)=>slashHot(c2,x0,y0,x1,y1,I,s,true);
  const half=(q,px,py,rot,sc,al,I)=>{ctx.save();ctx.globalAlpha=al;ctx.translate((pad+px+q.w/2)*s,(pad+py+q.h/2)*s);ctx.rotate(rot);ctx.scale(sc,sc);ctx.drawImage(q.c,-q.w/2*s,-q.h/2*s,q.w*s,q.h*s);
    if(I>0){const lx=(c[0]-q.xr-q.w/2)*s,ly=(c[1]-q.yr-q.h/2)*s;hot(ctx,lx-d[0]*L*s,ly-d[1]*L*s,lx+d[0]*L*s,ly+d[1]*L*s,I*al)}ctx.restore()};
  const head=lin?c01((t-(tc-T1))/T1):outCubic((t-(tc-T1))/T1),X=(pad+c[0])*s,Y=(pad+c[1])*s;
  if(t<tc){
    let sq=1;const an=(t-(tc-T1-0.16))/0.16;if(an>0&&an<1)sq=1-0.07*pu*Math.sin(Math.PI*an);
    ctx.setTransform(2-sq,0,0,sq,(pad+W/2)*s,(pad+H/2)*s);ctx.drawImage(S.src,-W/2*s,-H/2*s,W*s,H*s);ctx.setTransform(1,0,0,1,0,0);
    if(head>0)hot(ctx,X-d[0]*L*s,Y-d[1]*L*s,X+d[0]*L*s*(2*head-1),Y+d[1]*L*s*(2*head-1),fl);
  }else if(t<t0){
    const u=t-tc,e=P.slHold>0?Math.pow(u/P.slHold,2):1,sh=K*3*pu*Math.exp(-u*28)*Math.sin(u*95);
    for(const q of S.parts)half(q,q.xr+q.cr[0]*e+n[0]*sh,q.yr+q.cr[1]*e+n[1]*sh,0,1,1,fl);
  }else for(const q of S.parts){if(t>=q.tEnd)continue;const al=alphaOf(q,t);if(al<=0)continue;const pos=posAt(q,t),u=t-q.t0;
    half(q,pos[0],pos[1],q.rot*u*Math.PI/180,1+0.22*pu*tri(u),al,c01(1-u/0.3)*fl)}
  const fa=t>=tc&&t<tc+0.1?(1-(t-tc)/0.1)*0.65:t>=t0&&t<t0+0.08&&P.slHold>0.05?(1-(t-t0)/0.08)*0.4:0;
  if(fa>0&&t<t0+0.001){const O=layer("O",fw,fh);O.drawImage(ctx.canvas,0,0);O.globalCompositeOperation="source-in";O.fillStyle="#ffffff";O.fillRect(0,0,fw,fh);
    ctx.globalCompositeOperation="lighter";ctx.globalAlpha=fa;ctx.drawImage(O.canvas,0,0);ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1}
  slashBlade(ctx,t,s);
  renderBlobs(ctx,t,s);
  ctx.imageSmoothingEnabled=P.smooth;
}
function renderStars(ctx,t,s,fw,fh){
  const pad=P.pad,W=S.W,H=S.H,cx=(pad+W/2)*s,cy=(pad+H/2)*s,g=t/P.stDur,k=g<1?1+0.1*P.punch*Math.exp(-5*g)*Math.sin(g*11):1;ctx.imageSmoothingEnabled=true;ctx.lineJoin="round";
  const draw=front=>{for(const b of S.bits){if(b.front!==front)continue;const st=starAt(b,t);if(!st||st.sc<=0.01)continue;
    ctx.save();ctx.translate((pad+st.x)*s,(pad+st.y)*s);ctx.rotate(st.rot*Math.PI/180);
    const size=P.stSize*b.sz*st.sc*s;ctx.drawImage(S.starSprites[b.col],-size/2,-size/2,size,size);ctx.restore()}};
  draw(false);ctx.setTransform(k,0,0,k,cx,cy);ctx.drawImage(S.src,-W/2*s,-H/2*s,W*s,H*s);ctx.setTransform(1,0,0,1,0,0);draw(true);
  ctx.imageSmoothingEnabled=P.smooth;
}
function renderBlast(ctx,t,s,fw,fh){
  const pad=P.pad,W=S.W,H=S.H,Z=P.fbSize,ant=S.ant,pu=P.punch,lin=P.ease==="lin",X=(pad+W/2)*s,Y=(pad+H/2)*s,g=(t-ant)/P.fbDur;ctx.imageSmoothingEnabled=true;
  let sx=1,sy=1;
  if(t<ant){const a=Math.sin(Math.PI*t/ant)*pu;sx=1+0.1*a;sy=1-0.12*a}
  else if(g<1){const sp=lin?0:Math.exp(-5*g)*Math.sin(g*Math.PI*3.2)/0.62;sx=sy=1+0.16*pu*sp;if(P.fbKeep==="vanish"){const k=1-c01(g/0.18);sx*=k;sy*=k}}
  else if(P.fbKeep==="vanish")sx=sy=0;
  const sym=()=>{if(sx<=0.003)return;ctx.setTransform(sx,0,0,sy,X,Y);ctx.drawImage(S.src,-W/2*s,-H/2*s,W*s,H*s);ctx.setTransform(1,0,0,1,0,0);
    if(g>=0&&g<0.16){const O=layer("O",fw,fh);O.imageSmoothingEnabled=true;O.setTransform(sx,0,0,sy,X,Y);O.drawImage(S.src,-W/2*s,-H/2*s,W*s,H*s);O.setTransform(1,0,0,1,0,0);O.globalCompositeOperation="source-in";O.fillStyle="#ffffff";O.fillRect(0,0,fw,fh);
      ctx.globalCompositeOperation="lighter";ctx.globalAlpha=(1-g/0.16)*0.8;ctx.drawImage(O.canvas,0,0);ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1}};
  if(g<0||g>=1){sym();ctx.imageSmoothingEnabled=P.smooth;return}
  const cx=W/2,cy=H/2,Rmax=Math.max(Z,(Math.min(W/2,H/2)+pad)*P.fbReach-P.fbH*0.55-softPx()*0.5),E=lin?g:outCubic(g*1.21),Rb=Rmax*(0.04+0.96*E),v=c01((g-0.33)/0.42);
  const th=Z*(1.25-0.8*g)*(1-v*v),open=c01((g-0.06)/0.26),wt=g*P.fbDur*10;
  const shapes=(sc,li)=>{
    const out=[],inset=(1-sc)*Z*0.45,Ro=Rb+Z*0.15-inset,Ri=Math.max(0,(Rb-th)*(lin?open:EZ.inOut(open)))+(li?inset:0);
    if(Ro>Ri+0.5&&th>0.5){
      const ring=[];
      for(let j=0;j<144;j++){
        const a=j*Math.PI/72,wave=Z*(0.088*Math.sin(7*a-wt)+0.058*Math.sin(13*a+wt*1.5));
        ring.push([a,Math.max(0,Ro+wave),Math.max(0,Ri+wave*open+Z*v*0.42*(1+Math.sin(a*9+wt)))]);
      }
      out.push({ring});
    }
    for(const e of S.tng){
      const life=c01((g-0.09*e.st)/(0.7+0.2*e.st)),ve=c01((life-0.38)/0.62),shr=(1-ve*ve);
      const ang=e.ang+e.lean*ve*0.47,ux=Math.cos(ang),uy=Math.sin(ang);
      const env=lin?c01(life/0.23):outBack(life/0.27,0.55+pu);
      const h=P.fbH*e.g*env*(1+0.15*Math.sin(wt+e.ph))*sc*shr,w0=Z*0.58*e.wm*c01(life*6)*Math.pow(sc,0.85)*shr;
      if(h<2||w0<0.5)continue;
      const B=Rb-Z*0.22+P.fbH*ve*0.66;
      out.push({pts:tonguePts(cx+ux*B,cy+uy*B,ux,uy,h,w0,P.fbCurl*e.cm*sc*shr*env,e.lean,e.hd*(0.55+0.45*Math.sin(wt+e.ph)),-wt+e.cph-li*0.6,-2*wt+e.ph,c01(ve*2.5)*0.7)});
    }
    for(const d of S.drops){const f=(g-d.t0)/d.life;if(f<0||f>=1)continue;const rr0=Rb+P.fbH*(0.5+d.d*(lin?f:outCubic(f))),r=Z*0.13*d.sz*(1-f)*Math.min(1,f*6)*sc;
      if(r>0.6)out.push({c:[cx+Math.cos(d.ang)*rr0,cy+Math.sin(d.ang)*rr0,r]})}
    return out;
  };
  const holes=[];
  for(const h of S.holes){const f=(g-h.t0)/h.life;if(f<0||f>=1)continue;const rr0=Rb-Z*0.7+Z*(1.5+P.fbH/Z*0.8)*(lin?f:outCubic(f));holes.push({x:cx+Math.cos(h.ang)*rr0,y:cy+Math.sin(h.ang)*rr0,r:Z*h.r0*(0.5+1.3*f)*Math.sin(Math.PI*f)})}
  const fillAll=(M,list)=>{for(const p of list){M.beginPath();
    if(p.ring){
      for(const [a,r] of p.ring)M.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);M.closePath();
      for(const [a,r,i] of p.ring){const q=Math.min(r,i),x=cx+Math.cos(a)*q,y=cy+Math.sin(a)*q;if(a===0)M.moveTo(x,y);else M.lineTo(x,y)}
      M.closePath();M.fill("evenodd");continue}
    if(p.c)M.arc(p.c[0],p.c[1],p.c[2],0,6.2832);else{p.pts.forEach((q,i)=>i?M.lineTo(q[0],q[1]):M.moveTo(q[0],q[1]));M.closePath()}M.fill()}};
  const cols=[P.toonC1,P.toonC2,P.toonC3],scs=[1,P.toonMid,P.toonCore],masks=[];
  for(let i=0;i<3;i++){const M=maskLayer(i,fw,fh,s);M.fillStyle=cols[i];fillAll(M,shapes(scs[i],i));
    if(i===2&&P.toonHot>0){const gr=M.createRadialGradient(cx,cy,0,cx,cy,Math.max(1,Rb+Z*0.2));gr.addColorStop(0,"rgba(255,255,255,"+P.toonHot+")");gr.addColorStop(0.75,"rgba(255,255,255,"+P.toonHot*0.5+")");gr.addColorStop(1,"rgba(255,255,255,0)");
      M.globalCompositeOperation="source-atop";M.fillStyle=gr;M.fillRect(-pad,-pad,W+2*pad,H+2*pad);M.globalCompositeOperation="source-over"}
    cutHoles(M,holes,i*Z*0.12);masks.push(M.canvas)}
  const out=compose(masks,fw,fh,s,P.toonGlow,Z*0.45);
  if(P.fbBehind){ctx.drawImage(out,0,0);sym()}else{sym();ctx.drawImage(out,0,0)}
  ctx.imageSmoothingEnabled=P.smooth;
}
function renderAura(ctx,t,s,fw,fh){
  const X=P.pad+S.W/2,Y=P.pad+S.H/2;
  ctx.save();ctx.imageSmoothingEnabled=true;
  for(const {c,sc,al,x,y} of auraState(t)){
    if(al<=0)continue;
    ctx.globalAlpha=al;
    ctx.drawImage(c,(X+x-c.width*sc/2)*s,(Y+y-c.height*sc/2)*s,c.width*sc*s,c.height*sc*s);
  }
  ctx.globalAlpha=1;ctx.drawImage(S.src,P.pad*s,P.pad*s,S.W*s,S.H*s);ctx.restore();
}

function tfState(t){
  const k=P.tfKind,D=P.tfDur,A=P.tfAmp,pu=P.punch,W=S.W,H=S.H,pad=P.pad,lin=P.ease==="lin",f=c01(t/D),p=6.2832*t/D,st={x:0,y:0,sx:1,sy:1,rot:0,kx:0,al:1,shade:0,shs:1};
  if(k==="drop"){const fall=0.4;
    if(f<fall){const q=f/fall;st.y=-(H+pad)*(1-(lin?q:q*q));st.sy=1+0.14*pu*q;st.sx=1-0.09*pu*q;st.al=c01(q*4)}
    else{const q=(f-fall)/(1-fall),b=Math.exp(-4.5*q)*Math.abs(Math.sin(q*Math.PI*2.5)),sq=Math.exp(-7*q)*Math.cos(q*Math.PI*5);st.sy=1-0.24*pu*sq;st.sx=1+0.2*pu*sq;st.y=-H*0.2*A*b+H*(1-st.sy)/2}
    st.shs=1/(1+Math.abs(st.y)/H*2.5)}
  else if(k==="side"){const g=f/0.6;
    if(g<1){const q=lin?g:outBack(g,1+pu*1.2);st.x=-(W+pad*1.3)*(1-q);st.kx=-0.4*pu*(1-g)*(1-g);st.al=c01(f*6)}
    else{const h=(f-0.6)/0.4;st.kx=0.14*pu*Math.exp(-5*h)*Math.sin(h*14);st.sx=1+0.05*pu*Math.exp(-6*h)*Math.cos(h*14)}}
  else if(k==="zoom"){const g=f/0.7;
    if(g<1){const q=lin?g:outBack(g,1+pu*1.5);st.sx=st.sy=Math.max(0.001,q);st.rot=-28*A*(1-g)*(1-g);st.al=c01(f*5)}
    else{const h=(f-0.7)/0.3;st.sx=st.sy=1+0.05*pu*Math.exp(-6*h)*Math.sin(h*12)}}
  else if(k==="float"){st.y=-H*0.05*A*Math.sin(p);st.rot=2.5*A*Math.sin(p+1);st.shs=1-0.18*A*Math.sin(p)}
  else if(k==="jelly"){const w=Math.sin(p*2);st.sx=1+0.07*A*w;st.sy=1-0.07*A*w;st.kx=0.07*A*Math.sin(p);st.y=H*(1-st.sy)/2}
  else if(k==="flipY"||k==="flipX"){const c=Math.cos(6.2832*P.tfTurns*(lin?f:EZ.inOut(f))),e=1-Math.abs(c);st.shade=0.5*e;
    if(k==="flipY"){st.sx=c;st.sy=1+0.05*A*e;st.kx=0}else{st.sy=c;st.sx=1+0.05*A*e}st.y=-H*0.06*A*Math.sin(Math.PI*f)}
  else if(k==="tilt"){const w=Math.sin(p);st.kx=0.17*A*w;st.sx=1-0.07*A*Math.abs(w);st.rot=3*A*w;st.shade=0.14*A*Math.max(0,w);st.y=-H*0.015*A*Math.cos(p*2)}
  else if(k==="spinIn"){const q=lin?f:outCubic(f),c=Math.cos(6.2832*P.tfTurns*(1-q)),sc=lin?f:outBack(f/0.85,1+pu);st.sx=c*Math.max(0.001,sc);st.sy=Math.max(0.001,sc);st.shade=0.5*(1-Math.abs(c));st.al=c01(f*5)}
  else if(k==="popOut"){
    if(f<0.14){const a=Math.sin(Math.PI*f/0.14)*pu;st.sx=1+0.1*a;st.sy=1-0.12*a;st.y=H*(1-st.sy)/2}
    else{const g=(f-0.14)/0.86,up=lin?c01(g/0.3):outBack(g/0.3,1+pu),dn=EZ.inOut((g-0.3)/0.7),z=g<0.3?up:1-dn;st.sx=st.sy=1+0.42*A*z;st.rot=7*A*Math.sin(g*6.2832)*(1-g);st.y=-H*0.1*A*z;st.shs=1+0.3*z}}
  return st;
}
function renderTf(ctx,t,s,fw,fh){
  const st=tfState(t),pad=P.pad,W=S.W,H=S.H,X=(pad+W/2+st.x)*s,Y=(pad+H/2+st.y)*s;ctx.imageSmoothingEnabled=true;
  if(P.tfShadow>0&&st.al>0.02){const rx=W*0.36*st.shs*Math.max(0.15,Math.abs(st.sx))*s,ry=Math.max(2,H*0.045*st.shs*s),sy0=(pad+H*0.985)*s,g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,"rgba(0,0,0,"+0.5*P.tfShadow*st.al*Math.min(1,st.shs)+")");g.addColorStop(1,"rgba(0,0,0,0)");ctx.setTransform(rx,0,0,ry,(pad+W/2+st.x)*s,sy0);ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,6.2832);ctx.fill();ctx.setTransform(1,0,0,1,0,0)}
  const r=st.rot*Math.PI/180,c=Math.cos(r),sn=Math.sin(r);
  ctx.setTransform(c*st.sx,sn*st.sx,(c*st.kx-sn)*st.sy,(sn*st.kx+c)*st.sy,X,Y);ctx.globalAlpha=st.al;ctx.drawImage(S.src,-W/2*s,-H/2*s,W*s,H*s);
  if(st.shade>0.01){const O=layer("O",fw,fh);O.imageSmoothingEnabled=true;O.setTransform(c*st.sx,sn*st.sx,(c*st.kx-sn)*st.sy,(sn*st.kx+c)*st.sy,X,Y);O.drawImage(S.src,-W/2*s,-H/2*s,W*s,H*s);O.setTransform(1,0,0,1,0,0);O.globalCompositeOperation="source-in";O.fillStyle="#000";O.fillRect(0,0,fw,fh);
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=st.shade*st.al;ctx.drawImage(O.canvas,0,0)}
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.imageSmoothingEnabled=P.smooth;
}

/* ---------- VFX kit: layered presets with per-element timing ---------- */

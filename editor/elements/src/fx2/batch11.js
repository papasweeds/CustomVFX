'use strict';
/* curl: coil of smoke. tristar: three needles and a torn ring. halo: burst, soft ring, lightning. crescents: full screen, two blades cross. */
const C=require('./cloud.js'),Fl=require('./flow.js'),M=require('./merge.js'),Kit=require('./kit.js');
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},lp=(a,b,u)=>a+(b-a)*u,PI=Math.PI,D=PI/180,eo=(a,b,x,p=3)=>1-Math.pow(1-cl((x-a)/(b-a)),p);
function rng(s){let a=(s*7919+13)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const bell=(s,p=1,e=1)=>Math.pow(Math.sin(PI*Math.pow(lp(.015,.985,cl(s)),p)),e);
const pack=(ids,X,ch,o)=>({ids,W:256,H:180,fps:24,X,tm:X.map((_,t)=>t),taper:1,st:X.map(()=>[]),sl:X.map(()=>[]),cr:X.map(()=>[]),ct:X.map(()=>[]),...ch,...o});
const count=j=>{let m=0,v=0;for(const s of Object.values(j.skins[0].attachments))for(const a of Object.values(s))if(a.uvs){m++;v+=a.uvs.length/2}return{bones:j.bones.length,slots:j.slots.length,meshes:m,verts:v}};
const P2=(o,k,d)=>((o.pal||{})[k]||d).replace('#','');
function fl(F,o,pal,glow){return Fl.make(F,{...o,glow,size:1,pal:{...pal,...(o.pal||{})}}).json}



/* ---- curl: smoke winds upwards out of one point. A thick bud leans over into a hook, its bends run up and grow wider, the head tears first, then every bend is left as a thin sickle.
   Every row is one bend followed through time: [drawing, x, height, half width]; edit a row to move or swell that bend ---- */
const BENDS=[['base',[0,0,0,8],[3,0,0,9.5],[6,0,0,7],[11,0,0,5.5],[14,0,0,3],[17,1,6,1],[20,2,8,0]],
 ['low_right',[0,0,14,8],[3,0,16,9.5],[7,1,14,6.5],[11,3,15,5.5],[14,6,20,5],[17,5,28,4.5],[20,5,31,3],[23,5,33,1.5],[26,5,33,-1.3]],
 ['low_left',[0,0,26,8.5],[3,0,30,10],[7,-1,28,5.5],[11,-7,40,7],[14,-17,52,7.5],[17,-29,68,6.5],[20,-32,76,4.5],[23,-33,80,1.5],[26,-33,80,-1.3]],
 ['mid_right',[0,0,42,10],[3,2,48,11],[6,3,48,6.5],[8,8,62,6.5],[11,20,92,10.5],[14,33,108,10.5],[17,45,126,7.5],[20,49,136,4.6],[23,51,141,1.5],[26,51,141,-1.3]],
 ['mid_left',[0,0,58,13],[3,1,66,13],[4.5,-1,76,9],[6,-11,92,8.5],[8,-23,124,12.5],[11,-34,150,14],[14,-46,168,12.5],[17,-57,186,8.5],[20,-63,197,4.8],[23,-66,203,1.5],[26,-66,203,-1.3]],
 ['high_right',[0,2,76,16],[1.5,3,88,15],[3,12,112,16],[4.5,20,134,15.5],[6,28,172,13.5],[8,44,208,13.5],[11,61,232,10.5],[14,68,244,6.5],[17,72,252,3.4],[20,74,257,-1.5]],
 ['head_left',[0,-3,98,18],[1.5,-26,136,23],[3,-40,190,20],[4.5,-43,216,18],[6,-50,252,16.5],[8,-63,275,12],[11,-76,290,6.8],[14,-84,299,3],[17,-88,304,-1.5]],
 ['head_top',[0,-1,114,15],[1.5,0,190,21],[3,1,244,13],[4.5,-2,272,8.5],[6,-10,306,6.5],[8,-16,324,2.6],[11,-20,334,-1],[14,-22,338,-2]],
 ['head_right',[0,0,124,8],[1.5,25,178,13],[3,33,226,14],[4.5,35,244,13],[6,43,268,12],[8,52,287,9.5],[11,57,300,6.2],[14,61,308,2.6],[17,63,312,-1.5]],
 ['tip',[0,0,134,0],[1.5,27,146,0],[3,18,196,0],[4.5,18,214,0],[6,27,240,0],[8,37,260,0],[11,44,274,0],[14,50,284,0]]];
function curl(o){const SW=o.sway==null?1:o.sway,HI=o.high||1,FAT=o.fat||1,Lf=27,X=[],K=8,U=.485,at=(R,t)=>{const k=R.slice(1),n=k.length;if(t<=k[0][0])return k[0].slice(1);if(t>=k[n-1][0])return k[n-1].slice(1);let i=0;while(k[i+1][0]<t)i++;const a=k[Math.max(0,i-1)],b=k[i],c=k[i+1],d=k[Math.min(n-1,i+2)],h=c[0]-b[0],f=(t-b[0])/h;return[1,2,3].map(q=>{const s=(c[q]-b[q])/h,l=i?(b[q]-a[q])/(b[0]-a[0]):s,r=i+2<n?(d[q]-c[q])/(d[0]-c[0]):s,m=(u,v)=>u*v<=0?0:2*u*v/(u+v),m0=i?m(l,s):s,m1=i+2<n?m(s,r):0,f2=f*f,f3=f2*f;return(2*f3-3*f2+1)*b[q]+(f3-2*f2+f)*h*m0+(3*f2-2*f3)*c[q]+(f3-f2)*h*m1})};
  for(let t=0;t<Lf;t++){const B=BENDS.map(R=>at(R,t)),n=B.length,P=[],thin=.62*ss(4,9,t),gap=3.7*ss(12,20,t),T=lp(.5,.8,ss(3,11,t));
    const tan=i=>{const a=B[Math.max(0,i-1)],c=B[Math.min(n-1,i+1)],g=ss(1,4,t),k=i===7?[lp(.6,.72,g),.35]:i===8?[.3,.95]:i>0&&i<7?[lp(.5,.16,g),T]:[.9,.9];return[(c[0]-a[0])*k[0],(c[1]-a[1])*k[1]]};
    for(let i=0;i<n-1;i++){const b=B[i],c=B[i+1],ta=tan(i),tb=tan(i+1),head=i>5?ss(5.5,11,t)*3.4*(1-.5*thin):0;for(let m=0;m<K+(i===n-2);m++){const f=m/K,f2=f*f,f3=f2*f,p=[0,1].map(q=>(2*f3-3*f2+1)*b[q]+(f3-2*f2+f)*ta[q]+(3*f2-2*f3)*c[q]+(f3-f2)*tb[q]),s=Math.pow(Math.sin(PI*f),2),w=lp(b[2],c[2],i===n-2?Math.pow(f,1.35):f*f*(3-2*f))*(1-(i>1?thin:thin*.4)*s)-(gap+head)*s;P.push([128+p[0]*U*SW,180-p[1]*U*HI,Math.max(-.6,w*U*FAT)])}}
    X.push([P])}
  return pack(['ribbon'],X,{},{origin:[128,180],kind:'smoke',peak:7,px:.4,tol:.14,shade:4.6*(o.shade||1),H:200})}
/* ---- tristar: three needles and a ring that is torn into dashes ---- */
function tristar(o){const NP=o.points||3,LK=o.len||1,RK=o.ring||1,Lf=16,X=[],A=(NP===3?[[90,86,6.2],[-30,60,5.4],[210,60,5.4]]:[...Array(NP)].map((_,i)=>[90-360/NP*i,NP%2===0&&i%2===0||!i?86:60,!i?6.2:5.4])).map(a=>[a[0],a[1]*LK,a[2]]),ids=[...A.map((_,i)=>'needle_'+(i+1)),'ring_1','ring_2','ring_3','inner'],T0=2;
  for(let t=0;t<Lf;t++){const F=[];A.forEach(([a,L,w],i)=>{const g=eo(-.4,3,t-(i?.5:0),2.4),P=[],tl=.34*ss(1.6,3.4,t)+.45*ss(3.2,13,t),hd=g*(1+.012*t),R0=t<3?0:RK*(lp(3,25,eo(.3,5,t,2.5))+.35*t)/L;for(let m=0;m<23;m++){const v=m/22,r=lp(Math.max(tl,R0),hd,v)*L,z=r/L,w0=w*Math.pow(1-v,1.05)*(1-.75*ss(2.2,5,t))*bell(lp(.12,1,v),.5,.3)*(t<1.5?1.15:1)*(1-ss(8,14.6,t)),cut=ss(2.6,7,t)*3.1*Math.pow(.5+.5*Math.sin(z*23+i*2),1.1),tip=ss(3,5,t)*2.5*bell(v,3.4,2)*(1-ss(6,15,t));P.push([128+Math.cos(a*D)*r,90-Math.sin(a*D)*r,Math.max(-.5,Math.max(w0,tip)-cut*(1-.85*bell(v,3.4,2)))])}F.push(P)});
    const R=RK*(lp(3,25,eo(.3,5,t,2.5))+.35*t);for(let i=0;i<3;i++){const P=[],b=t-1;for(let m=0;m<17;m++){const v=m/16,a=(30+120*i+lp(-4,124,v))*D,w=b<0?0:3.1*(1-.62*ss(1,4,b))*(1-ss(8,13.5+i*.4,t)),cut=ss(1.6,8,b)*2.4*Math.pow(.5+.5*Math.sin(a*9+i*1.7+Math.sin(a*4)),1.2);P.push([128+Math.cos(a)*R,90-Math.sin(a)*R,b<0?0:Math.max(-.5,w-cut)])}F.push(P)}
    {const P=[],b=t-1.5,r=RK*lp(2,13,eo(-.5,5,b,2));for(let m=0;m<19;m++){const v=m/18,a=lp(-20,300,v)*D+b*.09;P.push([128+Math.cos(a)*r,90-Math.sin(a)*r,b<0?0:Math.max(-.5,1.9*(1-ss(2,8.5,b))*bell(v,1,.4)-ss(1,6,b)*1.6*Math.pow(.5+.5*Math.sin(a*5),1.3))])}F.push(P)}
    X.push(F)}
  return pack(ids,X,{},{origin:[128,90],peak:3,edge:.9,gw:16,gr:5,px:.36,tol:.13,K:.12,glowCut:1})}
/* ---- crescents, 1280x720 (units x5): big strokes of light whip over the screen on curved paths, cross, close it, then every stroke is torn from its tail into thin forked sickles.
   [path [x,y up].., start, half width, gone by, fork -1 0 1] ---- */
const CUTS=[[[[165,112],[118,46],[58,-14],[-24,-46],[-104,-44],[-160,-10],[-200,50]],-1.6,29,17.4,1],[[[-160,120],[-112,44],[-46,-18],[34,-56],[104,-70],[176,-62]],1.2,31,22.6,-1],[[[-164,-112],[-112,-30],[-52,34],[30,62],[110,58],[176,30]],2.6,35,20.6,1],[[[176,-104],[120,-40],[50,2],[-30,16],[-110,2],[-176,-34]],3.8,37,18.6,-1],[[[-176,64],[-90,62],[0,44],[86,8],[150,-44],[184,-96]],4.6,37,23.4,1]];
function crescents(o){const Lf=24,X=[],SL=[],N=49,cr=(P,u)=>{const z=u*(P.length-1),i=Math.min(P.length-2,Math.floor(z)),f=z-i,g=n=>P[Math.max(0,Math.min(P.length-1,n))],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);return[0,1].map(q=>.5*(2*b[q]+(c[q]-a[q])*f+(2*a[q]-5*b[q]+4*c[q]-d[q])*f*f+(3*b[q]-a[q]-3*c[q]+d[q])*f*f*f))};
  for(let t=0;t<Lf;t++){const F=[],sl=[];CUTS.forEach(([P0,b0,W,z,fk],i)=>{const b=t-b0,hd=eo(-.5,4.4,b,1.7),out=cl((t-9.6)/(z-9.6)),tl=lp(0,.66,Math.pow(out,1.15)),full=ss(5.2,8.6,t)*(1-ss(9.6,12.2,t)),P=[],C=[];
      for(let m=0;m<N;m++){const v=m/(N-1),u=lp(tl*hd,hd,v),p=cr(P0,u),e=.004,q0=cr(P0,Math.max(0,u-e)),q1=cr(P0,Math.min(1,u+e)),h=Math.hypot(q1[0]-q0[0],q1[1]-q0[1])||1,nx=-(q1[1]-q0[1])/h,ny=(q1[0]-q0[0])/h,sp=bell(lp(.02,.98,v),lp(1.25,1.15,out),lp(1.15,1.5,out)),w=b<-.4?0:(o.fat||1)*W*lp(lp(.5,1,ss(0,3,b)),0,Math.pow(out,.62))*lp(sp,1.12,full);
        P.push([128+p[0],72-p[1],w<.5?-.6:w]);/* the slit that splits the horn: opens from the tail while the stroke leaves */const s=v*1.7,off=(o.fork==null?1:o.fork)*fk*w*lp(.1,.34,s);C.push([128+p[0]+nx*off,72-p[1]-ny*off,s>1||full>.02||out>=1?0:Math.max(0,(b<6?.16:.34)*w*Math.pow(1-s,.8)*(b<6?ss(.6,2,b):ss(.12,.4,out)))])}
      F.push(P);sl.push(C)});X.push(F);SL.push(sl)}
  return pack(CUTS.map((_,i)=>'stroke_'+(i+1)),X,{sl:SL},{origin:[128,72],W:256,H:144,peak:4,edge:.95,gw:17,gr:7,px:.6,tol:.14,K:.12,glowCut:1})}
const G={crescents:o=>{const j=M([{id:'cuts',json:fl(crescents(o),o,{core:'#ffffff',edge:'#2f63ff',glow:'#1c45ff'},.8),scale:5/3}],25/24/o.speed);Object.assign(j.skeleton,{x:-640,y:-360,width:1280,height:720});return j},curl:o=>M([{id:'curl',json:Fl.make(curl(o),{speed:o.speed,pal:o.pal}).json,scale:o.size}],28/24/o.speed),
  tristar:o=>M([{id:'star',json:fl(tristar(o),o,{core:'#fff6cf',edge:'#ff8c1c',glow:'#ff4a10'},.8),scale:o.size}],16/24/o.speed)};
module.exports={make(F,opt){const o={size:1,speed:1,...F,...opt},j=G[F.kind](o);return{json:j,box:[0,0,1,1],stats:count(j)}}};

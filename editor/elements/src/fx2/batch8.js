'use strict';
/* flourish: three blades wind into a small rose, then pairs of curls shoot out, roll up and break into dashes. stack: tall column of dust in three storeys.
   crack: cloud, orange spikes, word. slashes: full screen, torn streaks fly across, close the screen and leave. */
const C=require('./cloud.js'),Fl=require('./flow.js'),M=require('./merge.js'),W=0;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},lp=(a,b,u)=>a+(b-a)*u,PI=Math.PI,D=PI/180,eo=(a,b,x,p=3)=>1-Math.pow(1-cl((x-a)/(b-a)),p);
function rng(s){let a=(s*7919+13)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const bell=(s,p=1,e=1)=>Math.pow(Math.sin(PI*Math.pow(lp(.015,.985,cl(s)),p)),e);
const pack=(ids,X,ch,o)=>({ids,W:256,H:180,fps:24,X,tm:X.map((_,t)=>t),taper:1,st:X.map(()=>[]),sl:X.map(()=>[]),cr:X.map(()=>[]),ct:X.map(()=>[]),...ch,...o});
const count=j=>{let m=0,v=0;for(const s of Object.values(j.skins[0].attachments))for(const a of Object.values(s))if(a.uvs){m++;v+=a.uvs.length/2}return{bones:j.bones.length,slots:j.slots.length,meshes:m,verts:v}};
const P2=(o,k,d)=>((o.pal||{})[k]||d).replace('#','');
function fl(F,o,pal,glow){return Fl.make(F,{...o,glow,size:1,pal:{...pal,...(o.pal||{})}}).json}
/* ---- flourish, middle at 128,84 ---- */
// curl: start angle, length, side of the roll, turns, bend of the stalk, start time, width, life
const CURLS=[['right_1',14,118,1,1.75,.62,4.2,4,20],['left_1',166,112,-1,1.75,.62,5.6,4,20],['right_2',-22,84,-1,1.7,-.5,6.8,3,21],['left_2',204,88,1,1.7,-.5,8.1,3,20.5],['top_1',122,88,-1,1.6,.3,9.2,4.3,19.5],['top_2',56,84,1,1.6,.3,10.4,4.3,19]];
function curlPath(c,t,o){const[,a0,L0,sg,tn0,bd]=c,L=L0*(o.len||1),tn=tn0*(o.roll==null?1:o.roll),b=Math.max(0,t-c[6]),roll=tn*(1+.05*ss(3,16,b)),P=[];let x=128+Math.cos(a0*D)*13,y=84-Math.sin(a0*D)*13;const K=60,A=[];for(let i=0;i<=K;i++){const s=i/K,a=a0*D-sg*bd*Math.sin(s*PI*1.25)+sg*roll*2*PI*Math.pow(s,2.7),v=L/K*1.55*lp(1.12,.3,Math.pow(s,1.3));A.push([x,y]);x+=Math.cos(a)*v;y-=Math.sin(a)*v}
  return u=>{const k=cl(u)*K,i=Math.min(K-1,Math.floor(k)),f=k-i;return[lp(A[i][0],A[i+1][0],f),lp(A[i][1],A[i+1][1],f)]}}
function flourish(o){const Lf=30,X=[],ids=['blade_1','blade_2','blade_3','rose_1','rose_2','rose_3','ring'];CURLS.forEach(c=>ids.push(c[0],c[0]+'_strand'));
  for(let t=0;t<Lf;t++){const F=[];
    for(let i=0;i<3;i++){const g=ss(-1,4.4,t),R=(o.rose||1)*lp(66,15,Math.pow(g,1.5)),a=i/3*2*PI+1.1-t*.5-g*1.1,sp=lp(.45,1.7,ss(0,3.6,t)),P=[],n=13;for(let m=0;m<n;m++){const v=m/(n-1),r=R*lp(1.28,.55,Math.pow(v,1.2)*ss(0,3,t)+0*v),b=a+sp*(1-v);P.push([128+Math.cos(b)*r,84-Math.sin(b)*r,t>5.2?0:lp(3,6.8,ss(0,3,t))*bell(v,1.7,.9)*(1-ss(3.2,5.6,t))])}F.push(P)}
    for(let i=0;i<3;i++){const b=t-3,g=eo(0,2.5,b,2),a=i/3*2*PI-t*.42,P=[],n=13,w=4.4*g*(1-ss(3.4,8.6,b));for(let m=0;m<n;m++){const v=m/(n-1),r=(o.rose||1)*lp(2.2,16.5*(1-.25*ss(4,9,b)),v)*g,q=a+2.5*v;P.push([128+Math.cos(q)*r,84-Math.sin(q)*r,b<0||b>8.5?0:Math.max(-.5,w*bell(v,.75,.8)-ss(4,8,b)*1.4*Math.pow(.5+.5*Math.sin(v*17+i),1.5))])}F.push(P)}
    {const b=t-6,P=[],n=41,r=(o.rose||1)*lp(12,27,eo(0,7,b,2.4));for(let m=0;m<n;m++){const q=m/(n-1)*2*PI*.995+.6;P.push([128+Math.cos(q)*r,84-Math.sin(q)*r,b<0||b>8?0:Math.max(-.4,1.15*(1-ss(1,8,b))-ss(2.4,7,b)*1.3*Math.pow(.5+.5*Math.sin(m*1.3),1.2))])}F.push(P)}
    CURLS.forEach((c,j)=>{const b=t-c[6],l=c[8],k=cl(b/l),pt=curlPath(c,t,o),hd=eo(-.5,4.6,b,2.2),tl=.6*Math.pow(ss(2.6,12.5,b),.9),w=c[7]*lp(1,.42,ss(3,13,b));const P=[],n=39;
      for(let m=0;m<n;m++){const v=m/(n-1),u=lp(tl*hd,hd,v),p=pt(u),dash=ss(6,16,b)*1.9*Math.pow(.5+.5*Math.sin(u*34+j*2+b*.12),1.3);P.push([...p,b<0||k>=1?0:Math.max(-.5,w*bell(v,lp(1.5,.8,ss(2,6,b)),.72)*lp(1,.5,ss(.6,1,u))*(1+.5*ss(.9,1,u)*(1-ss(3,7,b)))*(1-Math.pow(k,2.2))-dash*(1-.3*k))])}F.push(P);
      // thin strand beside the stalk
      const Q=[],n2=15,d=b-1.6;for(let m=0;m<n2;m++){const v=m/(n2-1),u=lp(lp(.06,.4,ss(2,9,d)),lp(.2,.74,eo(0,5,d,2)),v),p=pt(u),p2=pt(u+.02),dx=p2[0]-p[0],dy=p2[1]-p[1],h=Math.hypot(dx,dy)||1,off=c[3]*(3.6+2.4*Math.sin(v*PI))*lp(.6,1.25,ss(0,6,d));Q.push([p[0]-dy/h*off,p[1]+dx/h*off,d<0||d>10?0:Math.max(-.5,1.7*bell(v,1,.8)*(1-ss(4.5,10,d))-ss(2.5,7,d)*1.1*Math.pow(.5+.5*Math.sin(v*15+j),1.4))])}F.push(Q)});
    X.push(F)}
  return pack(ids,X,{},{origin:[128,84],peak:12,edge:.8,gw:17,gr:5,px:.4,tol:.2,K:.1,glowCut:1})}
const G={flourish:o=>M([{id:'flourish',json:fl(flourish(o),o,{core:'#ffffff',edge:'#3d6bff',glow:'#1c45ff'},.85),scale:o.size}],30/24/o.speed)};
module.exports={make(F,opt){const o={size:1,speed:1,...F,...opt},j=G[F.kind](o);return{json:j,box:[0,0,1,1],stats:count(j)}}};

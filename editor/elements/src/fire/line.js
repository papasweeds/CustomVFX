'use strict';
/* Пламя вдоль любой линии. Кочки огня (движение масс и дыр снято с костра) сидят на линии внахлёст, у каждой своя фаза, ширина и высота,
   общее поле сливает их в одну массу. Пространство гнётся вместе с линией, поэтому завитки и дыры остаются целыми. */
const W=require('./warp.js'),FL=require('./lobe.js');
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},TAU=Math.PI*2;
/* линии: s в единицах длины -> точка и нормаль наружу */
const CURVE={
 line:L=>({len:L,at:s=>[s-L/2,0,0,1]}),
 ring:R=>({len:TAU*R,loop:1,at:(s,h)=>{const a=Math.PI/2-s/R;return[Math.cos(a)*R,Math.sin(a)*R,Math.cos(a),Math.sin(a)];}}),
 frame:(w,h,r)=>{const a=w-2*r,b=h-2*r,q=Math.PI*r/2,len=2*a+2*b+4*q,seg=[[a,-a/2,h/2,1,0,0,1],[q,a/2,b/2,0],[b,w/2,b/2,0,-1,1,0],[q,a/2,-b/2,1],[a,a/2,-h/2,-1,0,0,-1],[q,-a/2,-b/2,2],[b,-w/2,-b/2,0,1,-1,0],[q,-a/2,b/2,3]];
  return{len,loop:1,at:s=>{s=((s%len)+len)%len;for(const g of seg){if(s<=g[0]){if(g.length>4)return[g[1]+g[3]*s,g[2]+g[4]*s,g[5],g[6]];const an=Math.PI/2-g[3]*Math.PI/2-s/r;return[g[1]+Math.cos(an)*r,g[2]+Math.sin(an)*r,Math.cos(an),Math.sin(an)];}s-=g[0];}return[-a/2,h/2,0,1];}};}};
const INV={line:L=>(x,y)=>[x+L/2,y],ring:R=>(x,y)=>{const a=Math.atan2(y,x);return[((Math.PI/2-a+TAU)%TAU)*R,Math.hypot(x,y)-R]}};
INV.frame=(w,h,r)=>(x,y)=>{const qx=Math.abs(x)-(w/2-r),qy=Math.abs(y)-(h/2-r),d=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r;const a=Math.atan2(x/(w/2),y/(h/2));return[((a+TAU)%TAU)/TAU*(2*(w+h-4*r)+TAU*r),d]};
for(const k in CURVE){const f=CURVE[k];CURVE[k]=(...a)=>({...f(...a),inv:INV[k](...a)});}
/* точное расстояние до края: столбцы двумя проходами, в строках только закрашенные отрезки; cap: дальше точность не нужна */
let SC={};const buf=(n,k,T)=>{const q=SC[k];return q&&q.length>=n?q:SC[k]=new T(n)};
function edt(M,W,H,px,cap,out){const N=W*H,G=buf(N,'g',Float64Array),F=out||new Float64Array(N),m=Math.max(W,H)+4,v=buf(m,'v',Int32Array),z=buf(m+1,'z',Float64Array),INF=1e9,lim=cap?cap/px:1e9;
 for(let i=0;i<W;i++)G[i]=M[i]?INF:0;for(let k=W;k<N;k++)G[k]=M[k]?G[k-W]+1:0;for(let k=N-W-1;k>=0;k--)if(M[k]){const d=G[k+W]+1;if(d<G[k])G[k]=d;}
 for(let j=0;j<H;j++){const r=j*W;let i=0;while(i<W){if(!M[r+i]){F[r+i]=0;i++;continue;}let e=i;while(e<W&&M[r+e])e++;const a=i>0?i-1:i,b=e<W?e:e-1;let k=-1;
   for(let q=a;q<=b;q++){const g=G[r+q];if(g>lim||g>=INF)continue;const f=g*g;let s=-1e18;while(k>=0){const p=v[k],gp=G[r+p];s=(f+q*q-gp*gp-p*p)/(2*q-2*p);if(s<=z[k])k--;else break;}if(k<0)s=-1e18;k++;v[k]=q;z[k]=s;z[k+1]=1e18;}
   if(k<0){const c=cap||Math.sqrt(INF)*px;for(let q=i;q<e;q++)F[r+q]=c;}else{let c=0;for(let q=i;q<e;q++){while(z[c+1]<q)c++;const g=G[r+v[c]],D=q-v[c],t=Math.sqrt(D*D+g*g)*px;F[r+q]=cap&&t>cap?cap:t;}}i=e;}}
 return F;}
/* тона лежат на форме: глубина от края, кайма шире к кончикам, внутри рисунок едет вверх вместе с пламенем */
function painter(C,o){/* место каждой точки вдоль линии не зависит от кадра */let key='',hh,ss_;return(A,g,t,n)=>{const W=g.nx,H=g.ny,M=new Uint8Array(W*H),k_=[g.x,g.y,g.px,W,H].join(),fresh=k_!==key;if(fresh){key=k_;hh=new Float64Array(W*H);ss_=new Float64Array(W*H);}for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;if(fresh){const q=C.inv(g.x+(i+.5)*g.px,g.y+(j+.5)*g.px);ss_[k]=q[0];hh[k]=q[1];}const q0=ss_[k],q1=hh[k];if(o.band){const w=o.band(q0/C.len,t)-Math.abs(q1-(o.off||0)),m=.05,z=Math.max(0,m-Math.abs(A[k]-w))/m;A[k]=Math.max(A[k],w)+z*z*m*.25;}M[k]=A[k]>0||(o.floor&&q1<=.10);}
 const d=edt(M,W,H,g.px),u=TAU/C.len,fo=o.fold||1,a=fo*Math.max(1,Math.round(C.len*.95/fo)),b=fo*Math.max(1,Math.round(C.len*.6/fo)),T=TAU*t,out=[A];
 const R=o.rims;for(let z=0;z<n-1;z++){const r=R[z],F=new Float32Array(W*H).fill(-1);for(let k=0;k<F.length;k++){if(o.floor&&!z)A[k]=Math.min(A[k],hh[k]);if(A[k]<=0)continue;const s=ss_[k]*u,h=Math.abs(hh[k]),w=1.3*Math.sin(h*4.2-T+b*s)+.5*Math.sin(h*7-2*T+a*s*2),nn=Math.sin(a*s*3+w+z*1.7)*.6+Math.sin(h*6.5-T+b*s*2+1.1*Math.sin(a*s+T)+z)*.6;F[k]=Math.min(A[k]-.004*(z+1),d[k]-(r[0]+r[1]*ss(r[3],r[4],h)+r[2]*nn));}
  if(z)for(let k=0;k<F.length;k++)F[k]=Math.min(F[k],out[z][k]-.012);out.push(F);}
 return out;};}
/* тона для летящего огня: кайма по глубине, светлое из движения масс, белое только у жаркого конца; hot(x,y,t) от 0 до 1 */
/* сглаживает светлое внутри огня: тон лежит крупными пятнами, без ряби */
function blur(B,A,W,H,r){let S=B.map((v,k)=>A[k]>0?Math.max(-.12,v):0),N=B.map((v,k)=>A[k]>0?1:0);for(let p=0;p<2;p++)for(const[dx,n,m]of[[1,W,H],[W,H,W]]){const f=V=>{const O=new Float32Array(V.length);for(let j=0;j<m;j++){const b0=dx===1?j*W:j;let s=0;for(let i=-r;i<n+r;i++){if(i+r<n)s+=V[b0+(i+r)*dx];if(i-r-1>=0)s-=V[b0+(i-r-1)*dx];if(i>=0&&i<n)O[b0+i*dx]=s;}}return O;};S=f(S);N=f(N);}return S.map((v,k)=>N[k]>.5?v/N[k]:-1);}
function painterB(o){return(A,g,t,n,B)=>{const W=g.nx,H=g.ny,M=new Uint8Array(W*H);if(o.soft)B=blur(B,A,W,H,Math.round(o.soft/g.px));for(let k=0;k<M.length;k++)M[k]=A[k]>0;const d=edt(M,W,H,g.px),F=[0,1,2].map(()=>new Float32Array(W*H).fill(-1));for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;if(A[k]<=0)continue;const h=o.hot(g.x+(i+.5)*g.px,g.y+(j+.5)*g.px,t);
 F[0][k]=Math.min(A[k]-.004,d[k]-o.rim-(1-h)*o.cold);F[1][k]=Math.min(F[0][k]-.010,B[k]+.02*(h-.5));F[2][k]=Math.min(F[1][k]-.012,B[k]-(o.core||.05)-(1-h)*.10,d[k]-(o.core||.05)-.01-(1-h)*.16);}return[A,...F].slice(0,n);};}
/* кости: одна на кочку, путь по центру её массы, сглажен */
function bones(D,C,units,ext,nm){const n=D.t.length,g=[],px=.04,G={x:ext[0],y:ext[1],px,nx:Math.ceil((ext[2]-ext[0])/px),ny:Math.ceil((ext[3]-ext[1])/px)};g.push({n:'body',par:null,kind:'body',rep:['c',0],l:0,soft:1});D.lobes[0].c=[()=>[0,0,.3,0,0,0,0]];const RM=D.lobes.map(()=>0);
 units.forEach((u,i)=>{const L=D.lobes.map((_,l)=>l).filter(l=>D.unit[l]===i),V=[],w=[];for(let f=0;f<n;f++){let s=0,x=0,y=0;for(const l of L){const e=FL.lobe(D,l,(f+.5)/n,G).A;for(let k=0;k<e.length;k++)if(e[k]>0){s++;x+=G.x+(k%G.nx+.5)*px;y+=G.y+((k/G.nx|0)+.5)*px;}}V.push([x/s,y/s]);}
  let o=V;for(let it=0;it<10;it++)o=o.map((v,f)=>[0,1].map(c=>(o[(f+n-1)%n][c]+2*v[c]+o[(f+1)%n][c])/4));const nn=nm+'_'+String(i+1).padStart(2,'0');(D.lobes[0].c).push(t=>{const v=o[Math.round(t*n)%n];return[v[0],v[1],.35*Math.min(u.w,1),0,0,0,0]});g.push({n:nn,par:nn,kind:'mass',rep:['c',D.lobes[0].c.length-1],l:0,soft:.42*u.w});L.forEach(l=>RM[l]=g.length-1);});
 D.roles={m:D.lobes.map((L,l)=>L.m.map(()=>RM[l])),a:D.lobes.map((L,l)=>L.a.map(()=>RM[l])),g};D.ext=ext;return D;}
const src={};const load=n=>src[n]||(src[n]=W(n,{F:(x,y)=>[x,y]}));
/* units: {s,w,h,ph,m,in}: место, ширина, высота, фаза, зеркало, внутрь */
const SM=require('./smooth.js'),SMC={};const loadS=(n,N,s)=>SMC[n+N]||(SMC[n+N]=SM(load(n),N,s));
function along(C,units,o){const n=o.n||18,D={loop:1,T:o.T||n/30,t:[...Array(n)].map((_,i)=>i/n),rough:0,hold:1,K:36,join:0,lobes:[],names:[]};
 units.forEach((u,i)=>{const S=loadS(u.src||'ground',n,o.sm||1.3),yb=u.yb===undefined?o.yb:u.yb;S.lobes.forEach((L,l)=>{const mk=(tr,mass)=>D.t.map(t=>{const q=FL.at(S,tr,(t+u.ph+4)%1);return W.blob(q,(x,y)=>{let h=(y-yb)*u.h,s=x*u.m*u.w;const wob=o.wob||0;s+=wob*Math.sin(h*3.1+i*2.4)*Math.max(0,h)+(o.lean||0)*Math.max(0,h)*h;h-=o.sink||0;
   const p=C.at(u.s+s),k=u.in?-1:1,H=Math.max(0,h),up=(o.up||0)*H*(1+.8*H)*(1-Math.max(0,Math.min(1,-p[3]*k)));return[p[0]+p[2]*h*k,p[1]+p[3]*h*k+up];});});
  D.lobes.push({m:L.m.map(q=>mk(q,1)),a:L.a.map(q=>mk(q,0))});D.names.push('flame_'+String(D.lobes.length).padStart(2,'0'));D.unit=(D.unit||[]);D.unit.push(i);});});return D;}
/* ручки: неподвижные кости через равный шаг вдоль линии. Точка держится за две соседние, доля меняется плавно вдоль линии,
   поэтому сдвиг, поворот и высота одной ручки гнут огонь без разрывов. Ось Y кости смотрит туда, куда растёт огонь. */
function handles(D,C,n,nm,up){const g=[],m=C.loop?n:n-1,h=C.len/m,c=[];for(let i=0;i<n;i++){const p=C.at(C.loop?h*i:Math.min(C.len-1e-6,h*i)),a=Math.atan2(p[3],p[2])*180/Math.PI-90;c.push(()=>[p[0],p[1],.22,0,0,0,0]);g.push({n:nm+'_'+String(i+1).padStart(2,'0'),par:null,kind:'body',rep:['c',i],l:0,rot0:up?0:Math.round(a*10)/10||0});}
 D.lobes[0].c=c;const N=600,T=[...Array(N)].map((_,i)=>C.at(C.len*(i+.5)/N));D.wfn=(x,y)=>{let z=1e9,b=0;for(let i=0;i<N;i++){const d=(T[i][0]-x)**2+(T[i][1]-y)**2;if(d<z){z=d;b=i;}}const u=(b+.5)/N*m,i=Math.floor(u),v=u-i,w=v*v*(3-2*v);return[[i%n,1-w],[(i+1)%n,w]];};
 D.roles={m:D.lobes.map(L=>L.m.map(()=>0)),a:D.lobes.map(L=>L.a.map(()=>0)),g};return D;}
/* ручки для летящего огня: H = [имя,x,y], доли по расстоянию, гладкие */
function grips(D,H,sg){D.lobes[0].c=H.map(h=>()=>[h[1],h[2],.22,0,0,0,0]);D.wfn=(x,y)=>{const V=H.map((h,i)=>[i,Math.exp(-((h[1]-x)**2+(h[2]-y)**2)/2/sg/sg)+1e-9]).sort((a,b)=>b[1]-a[1]),z=V.length>3?V[3][1]:0;return V.slice(0,3).map(w=>[w[0],w[1]-z]);};
 D.roles={m:D.lobes.map(L=>L.m.map(()=>0)),a:D.lobes.map(L=>L.a.map(()=>0)),g:H.map((h,i)=>({n:h[0],par:null,kind:'body',rep:['c',i],l:0}))};return D;}
module.exports={handles,grips,painterB,painter,bones,edt,CURVE,along,load,ss,cl};

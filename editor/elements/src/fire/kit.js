'use strict';
/* Общие части новых огней: линия потока, массы, воздух, тона, шум. Рисунок такой же, как в fire-procedural/phys (forms5, ros2, ros3). */
const L=require('./line.js'),ss=L.ss,W=require('./warp.js'),lerp=(a,b,k)=>a+(b-a)*k,cl=(x)=>Math.max(0,Math.min(1,x)),eo=(x,p)=>1-Math.pow(1-cl(x),p||2.2),off=[0,0,-1,0,0,0,0];
/* мелкие крапинки тона (sg 1) и точечные провалы (sg -1) не рисуем; самое крупное пятно тает само */
const specks=(F,g,min,sg,A,fix)=>{const C=[],N=F.length,S=new Uint8Array(N),on=k=>sg>0?F[k]>0:(F[k]<=0&&A[k]>0);for(let k0=0;k0<N;k0++){if(S[k0]||!on(k0))continue;const q=[k0];S[k0]=1;let open=0;for(let h=0;h<q.length;h++){const k=q[h],i=k%g.nx;for(const c of[i?k-1:-1,i<g.nx-1?k+1:-1,k-g.nx,k+g.nx])if(sg<0&&c>=0&&c<N&&A[c]<=0)open=1;else if(c>=0&&c<N&&!S[c]&&on(c)){S[c]=1;q.push(c);}}if(!open)C.push(q);}
 if(sg>0&&!fix){C.sort((a,b)=>b.length-a.length);C.shift();}for(const q of C)if(q.length*g.px*g.px<min)for(const k of q)if(fix)fix(k);else F[k]=sg>0?-.02:.02;};
function kit(T,o){const n=Math.round(T*30),t=o.loop?[...Array(n)].map((_,i)=>i/n):[...Array(n+1)].map((_,i)=>T*i/n),TR=f=>t.map(x=>f(o.loop?x:x/T)),m=[],a=[],v=[];
 const at=(P,x,u,dn)=>{const e=.02,p=P(x,u),q=P(x+e,u),r=P(x-e,u),tx=q[0]-r[0],ty=q[1]-r[1],l=Math.hypot(tx,ty)||1,c=tx/l,s=ty/l;return[p[0]-s*dn,p[1]+c*dn,Math.atan2(s,c)];};
 const K={T,TR,m,a,v,at,
 /* масса: v место, R размер, dn сдвиг по нормали, as вытянутость, bd изгиб, b рождение, dt смерть, y запас света */
 mass(P,q){m.push(TR(u=>{const g=ss(q.b-.05,q.b+(q.g||.10),u);if(g<=0)return off;const d=ss(q.dt-.24,q.dt+.04,u),e=ss(q.dt,q.dt+.24,u),x=Math.min(q.v,q.fr?q.fr(u):9)+(q.dv||0)*Math.max(0,u-q.b),p=at(P,x,u,(q.dn||0)*(1+.5*ss(0,.6,u-q.b)));return[p[0],p[1],q.R*g*(1-.24*d)-.05*d-.20*e,lerp(q.as===undefined?.25:q.as,(q.as===undefined?.25:q.as)+.3,ss(.08,.45,u-q.b)),(q.bd||0)*(.3+.7*ss(.05,.45,u-q.b)),p[2]+(q.rot||0),(q.y===undefined?.16:q.y)+.03*d];}));},
 /* воздух: sd сторона (+1 слева по ходу), R размер, dep насколько близко к линии подходит центр, b начало, d длительность, dv снос назад, cu закрутка края */
 air(P,q){const dv=q.dv===undefined?-.10:q.dv;a.push(TR(u=>{const k=ss(q.b,q.b+q.d,u);if(k<=0)return off;const c=ss(q.b+q.d+.02,q.b+q.d+.3,u)*(q.grow||0),p=at(P,q.v+dv*k,u,q.sd*(lerp(q.dep+q.R+.55,q.dep,k)));return[p[0],p[1],lerp(-.04,q.R,k)*(1+c),q.as===undefined?.2:q.as,0,p[2]+(q.rot||.25)*q.sd,.05];}));
  if(q.cu)v.push(TR(u=>{const k=ss(q.b,q.b+q.d,u),p=at(P,q.v+dv*k-(q.cv||.06),u,q.sd*(q.dep-q.R*.2));return[p[0],p[1],q.R*1.25,q.cu*q.sd*k];}));},
 hole(P,q){a.push(TR(u=>{const k=ss(q.b,q.b+(q.d||.38),u);if(k<=0)return off;const p=at(P,q.v+(q.dv||0)*k,u,q.dn||0);return[p[0],p[1],lerp(-.05,q.R,k),q.as===undefined?.35:q.as,q.bd||0,p[2]+(q.rot||0),.05];}));},
 /* тень: оранжевый завиток в светлом, край не трогает */
 shade(P,q){a.push(TR(u=>{const k=ss(q.b,q.b+.14,u)*(1-ss(q.e||2,(q.e||2)+.1,u));if(k<=0)return off;const p=at(P,q.v+(q.dv||0)*(u-q.b),u,q.dn||0);return[p[0],p[1],-.30,q.as||.6,q.bd||0,p[2]+(q.rot||0),.30+q.R*k];}));},
 fin(){const D={lobes:[{m,a,v}],t,T,hold:1,loop:!!o.loop,K:o.K||30,rough:0,sf:.42},w=o.sway===undefined?1:o.sway,fx=o.fl||[-1.5,0];
  D.sway=(x,y,q)=>{const p=x+fx[0]*-1*q,r=y-fx[1]*q;return[w*(.055*Math.sin(3.1*r+1.7*p+.6)+.045*Math.sin(5.2*r-3.3*p)),w*(.060*Math.sin(2.9*p+.8*r+1.2)+.048*Math.sin(5.6*p-2.1*r+.4))];};
  if(o.loop){const W=2*Math.PI;D.sway=(x,y,q)=>[w*(.075*Math.sin(2.6*y+1.1*x-W*q+.6)+.05*Math.sin(4.7*y-2.3*x-2*W*q)),w*(.05*Math.sin(2.7*x+1.9*y-W*q+1.2)+.035*Math.sin(5.1*x-3.8*y+2*W*q+.4))];}
  const PB=L.painterB({core:o.core||.12,soft:.05,rim:(o.rim||.050)*(o.kr||1),cold:.05*(o.kr||1),hot:(x,y,q)=>o.loop?o.hot(x,y,q):(1-ss(.45*T,.95*T,q))*(o.hot?o.hot(x/(o.X||1),y/(o.Y||1),q/T):1)});
  D.paint=(A,g,t,n,B)=>{specks(A.map(v=>-v),g,.02,1,null,k=>{A[k]=.03;});const F=PB(A,g,t,n,B.map(v=>v-(o.dim===undefined?.055:o.dim)));if(F[3])specks(F[3],g,.045,1);if(F[2])specks(F[2],g,.03,1);specks(F[1],g,.06,-1,A);return F;};
  D.limit={none:-.3,rim:.034,up:o.up||(()=>.8),dn:o.dn||(()=>.45),tup:o.tup||.9,tdn:.6,tw:1,mix:.9,small:u=>.012+.02*ss(.5,.8,u),burn:o.burn||(u=>.17*ss(.68,.95,u)),life:{r:.34,rl:.30,late:.17,min:3,min0:3,crumb:.0028,tones:0}};
  if(o.loop){D.limit.burn=null;D.limit.small=.02;D.limit.life={r:.30,rl:.26,min:3,min0:3,crumb:.0028};}
  D.ext=o.ext;D.anchors=o.anchors;D.gmin=o.gmin||.10;return L.grips(D,o.grips,o.gs||.55);}};return K;}
/* дуга-чаша: удар в землю, две волны расходятся по дуге вверх. Левая крупнее и раньше, правая мельче */
const keyed=(K,N,rows)=>K.TR(u=>{const f=u*N,n=rows.length;if(f<rows[0][0]-1e-6||f>rows[n-1][0]+1e-6)return off;let i=0;while(i<n-2&&rows[i+1][0]<=f)i++;const g=(k,j)=>rows[Math.max(0,Math.min(n-1,k))][j]||0,A=rows[i],B=rows[i+1],h=B[0]-A[0],s=cl((f-A[0])/h);
 return[1,2,3,4,5,6,7].map(j=>{const a=g(i,j),b=g(i+1,j),sl=(p,q)=>{const d1=(g(p,j)-g(p-1,j))/Math.max(.5,g(p,0)-g(p-1,0)||1),d2=(g(p+1,j)-g(p,j))/Math.max(.5,g(p+1,0)-g(p,0)||1);return d1*d2<=0?0:2*d1*d2/(d1+d2);},m0=i>0?sl(i):(b-a)/h,m1=i<n-2?sl(i+1):(b-a)/h,s2=s*s,s3=s2*s;return(2*s3-3*s2+1)*a+(s3-2*s2+s)*h*m0+(3*s2-2*s3)*b+(s3-s2)*h*m1;});});
/* убрать нитки: всё тоньше 2r исчезает, толстые куски остаются как были */
const thin=(A,g,r)=>{const W=g.nx,H=g.ny,n=W*H,M=new Uint8Array(n);for(let k=0;k<n;k++)M[k]=A[k]>0;const d=L.edt(M,W,H,g.px),I=new Uint8Array(n);for(let k=0;k<n;k++)I[k]=!(d[k]>r);
 {const S=new Uint8Array(n);for(let k0=0;k0<n;k0++){if(S[k0]||!M[k0])continue;const q=[k0];S[k0]=1;let mx=0;for(let h=0;h<q.length;h++){const k=q[h];if(d[k]>mx)mx=d[k];for(const c of[k-1,k+1,k-W,k+W])if(c>=0&&c<n&&M[c]&&!S[c]){S[c]=1;q.push(c);}}if(r>.02&&mx<r*1.75)for(const k of q)I[k]=1;}}
 const e=L.edt(I,W,H,g.px);for(let k=0;k<n;k++)if(A[k]>0&&d[k]<=r)A[k]=Math.min(A[k],r*1.15-e[k]);};
const h=(i,j,s)=>{let n=Math.sin(i*127.1+j*311.7+s*74.7)*43758.5453;return n-Math.floor(n);};
const SN={},vn=(x,y,s)=>{const c=SN[s]||(SN[s]=[0,1,2,3,4,5].map(i=>{const a=(i+h(i,1,s)*.9)*Math.PI/6*2.0,f=2.2+2.0*h(i,2,s);return[Math.cos(a)*f,Math.sin(a)*f,h(i,3,s)*6.283,h(i,4,s)*6.283];}));const X=x+.16*Math.sin(2.6*y+c[0][3]),Y=y+.16*Math.sin(2.4*x+c[1][3]);let v=0;for(const q of c)v+=Math.sin(q[0]*X+q[1]*Y+q[2]);return v*.36;};
const cl3=(x,a,b)=>x<a?a:x>b?b:x;
const blur=(A,W,H,r)=>{if(r<1)return A;let S=A;for(let q=0;q<2;q++)for(const[n,m,a,b]of[[H,W,W,1],[W,H,1,W]]){const O=new Float32Array(W*H);for(let j=0;j<n;j++){let s=0;const at=i=>S[j*a+cl3(i,0,m-1)*b];for(let i=-r;i<=r;i++)s+=at(i);for(let i=0;i<m;i++){O[j*a+i*b]=s/(2*r+1);s+=at(i+r+1)-at(i-r);}}S=O;}return S;};
/* настройки формы: гладкая деформация F применяется к массам, воздуху, завиткам и ручкам, поэтому дыры и крючки остаются целыми.
   curl: сила завитков, melt: быстрота выгорания, sg: насколько мягко держат ручки */
const reshape=(D,F,o={})=>{const c=o.curl===undefined?1:o.curl,m=o.melt===undefined?1:o.melt;
 if(c!==1)D.lobes.forEach(l=>{l.v=(l.v||[]).map(tr=>tr.map(q=>[q[0],q[1],q[2],q[3]*c]))});
 if(m!==1){const b=D.limit.burn;D.limit.burn=u=>(b?b(u):0)+(m-1)*.10*ss(.25,.9,u);}
 if(F){D.lobes.forEach(l=>{for(const k of['m','a'])l[k]=l[k].map(tr=>tr.map(q=>q[2]<=-.9?q:W.blob(q,F)));
   l.v=(l.v||[]).map(tr=>tr.map(q=>{const p=W.blob([q[0],q[1],1,0,0,0,0],F);return[p[0],p[1],q[2]*p[2],q[3]];}));});
  const H=D.roles.g.map((g,i)=>{const p=D.lobes[0].c[i]();return[g.n,...F(p[0],p[1])];});D.anchors=D.anchors.map(a=>F(a[0],a[1]));
  const e=D.ext,r2=v=>Math.round(v*100)/100,b=[9,9,-9,-9];for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){const p=F(e[0]+(e[2]-e[0])*i/8,e[1]+(e[3]-e[1])*j/8);b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1]);}D.ext=b.map(r2);L.grips(D,H,o.sg||.55);}
 return D;};
/* сборка, одинаковая у рывка, чаши и струи */
const make=D=>{const r=require('./brig.js').build(D,{un:2400,still:.12,px:.012,colors:['#ff5a08','#ff9612','#ffce2e','#fff4b4'],levels:[.5,.5],glow:.35,fps:30,inf:3,seg:.24,it:1.5,ic:1.1,halo:[[.085,'14'],[.034,'26']],tol:.0040,minA:.004});return r&&r.json;};
const at1=(v,d=1)=>v===undefined?d:v;
module.exports={reshape,make,at1,kit,keyed,thin,vn,blur,specks};

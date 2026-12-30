/* Клуб огня из отдельных клубов. Каждый клуб: пятна массы (m) минус пятна воздуха (a), у каждого пятна путь по времени.
   Пятно: [x, y, радиус, вытянутость, изгиб, угол, запас светлого тона]. y вверх, 1 = половина размера эффекта. */
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.FireLobe=f();})(typeof self!=='undefined'?self:this,function(){
'use strict';const K=36,cl=(x,a,b)=>x<a?a:x>b?b:x;
/* время -> параметры пятна, плавно через соседние рисунки */
function at(D,q,t){if(typeof q==='function')return q(t);const T=D.t,n=T.length;if(D.hold){let i=0,x=(D.loop?((t%1)+1)%1:t)+1e-4;while(i<n-1&&T[i+1]<=x)i++;return q[i];}let i,u,p0,p1,p2,p3;
 if(D.loop){t=((t%1)+1)%1;i=0;while(i<n-1&&T[i+1]<=t)i++;const a=T[i],b=i<n-1?T[i+1]:T[0]+1;u=(t-a)/(b-a);p1=q[i];p2=q[(i+1)%n];p0=q[(i+n-1)%n];p3=q[(i+2)%n];}
 else{t=cl(t,T[0],T[n-1]);i=0;while(i<n-2&&T[i+1]<=t)i++;u=(t-T[i])/(T[i+1]-T[i]);p1=q[i];p2=q[i+1];p0=q[Math.max(0,i-1)];p3=q[Math.min(n-1,i+2)];}
 const o=[];for(let k=0;k<7;k++){const a=p1[k],b=p2[k],m=(b-p0[k])*.5,w=(p3[k]-a)*.5;o.push(a+u*(m+u*(3*(b-a)-2*m-w+u*(2*(a-b)+m+w))));}return o;}
/* поле одного клуба на сетке, A край, B светлый */
/* светлый тон сливается через швы: где клуб перекрыт соседом, красная кайма между ними не нужна */
function lobe(D,l,t,g){const e=one(D,l,t,g);if(!D.join||D.lobes[l].smoke)return e;const N=e.A.length,O=new Float32Array(N).fill(-1);let any=0;for(let k=0;k<N&&!any;k++)if(e.A[k]>0)any=1;if(!any)return e;
 D.lobes.forEach((q,i)=>{if(i===l||q.smoke)return;const a=one(D,i,t,g).A;for(let k=0;k<N;k++)if(a[k]>O[k])O[k]=a[k];});
 for(let k=0;k<N;k++){const o=O[k]+.012;if(o>0)e.B[k]=Math.min(e.A[k]-.006,e.B[k]+D.join*Math.min(o,.075));}return e;}
const SW={};function one(D,l,t,g){const K=D.K||36,N=g.nx*g.ny,L=D.lobes[l],WX=new Float32Array(N),WY=new Float32Array(N),mA=new Float32Array(N),mB=new Float32Array(N),aA=new Float32Array(N),aB=new Float32Array(N);
/* рваный край: воздух сминает контур мелкими волнами, волны бегут вверх вместе с огнём */
 const ro=(D.rough===undefined?1:D.rough)*.017,ph=D.loop?t*2:t*1.7,TP=6.2831853;if(ro)for(let j=0;j<g.ny;j++)for(let i=0;i<g.nx;i++){const x=g.x+(i+.5)*g.px,y=g.y+(j+.5)*g.px,k=j*g.nx+i;
  WX[k]=ro*(Math.sin(y*17+x*7-ph*TP+l*2.1)+.75*Math.sin(y*31-x*19-ph*TP*2+l*4.7)+.35*Math.sin(x*47+y*11));WY[k]=ro*(Math.sin(x*19-y*6+ph*TP+l*3.3)+.75*Math.sin(x*29+y*23-ph*TP*2+l)+.35*Math.sin(y*43-x*13));}

 /* крупная живая волна (шар): край дыр плывёт и меняет форму; у самого контура шара волна гаснет */
 if(D.flow)for(let j=0;j<g.ny;j++)for(let i=0;i<g.nx;i++){const x=g.x+(i+.5)*g.px,y=g.y+(j+.5)*g.px,k=j*g.nx+i,q=D.flow*.050*cl(1.35-(x*x+y*y)*2.0,.10,1);WX[k]+=q*(Math.sin(y*7.5+x*2-TP*t)+.6*Math.sin(x*6-y*11+TP*t*2+1.3));WY[k]+=q*(Math.sin(x*8+y*3+TP*t+.7)+.6*Math.sin(x*13-y*5-TP*t*2));}
  /* крупный плавный изгиб всего рисунка, едет назад вместе с потоком */
 if(D.sway){/* изгиб один на все клубы рисунка: считаем его раз */const q=SW;if(q.D!==D||q.t!==t||q.g!==g){q.D=D;q.t=t;q.g=g;q.x=new Float32Array(N);q.y=new Float32Array(N);for(let j=0;j<g.ny;j++)for(let i=0;i<g.nx;i++){const k=j*g.nx+i,w=D.sway(g.x+(i+.5)*g.px,g.y+(j+.5)*g.px,t);q.x[k]=w[0];q.y[k]=w[1];}}for(let k=0;k<N;k++){WX[k]+=q.x[k];WY[k]+=q.y[k];}}
 const VX=(L.v||[]).map(q=>at(D,q,t));   // [x,y,радиус,угол]
 if(VX.length)for(let j=0;j<g.ny;j++)for(let i=0;i<g.nx;i++){const k=j*g.nx+i;let x=g.x+(i+.5)*g.px+WX[k],y=g.y+(j+.5)*g.px+WY[k];const x0=x,y0=y;for(const q of VX){const dx=x-q[0],dy=y-q[1],r2=(dx*dx+dy*dy)/(q[2]*q[2]+1e-6);if(r2>9)continue;const a=q[3]*Math.exp(-r2),c=Math.cos(a),s=Math.sin(a);x=q[0]+dx*c-dy*s;y=q[1]+dx*s+dy*c;}WX[k]+=x-x0;WY[k]+=y-y0;}
 const put=(q,A,B,sg)=>{const r=q[2],y=sg*q[6],R=Math.max(r,r+y);if(R<-.10)return;const s=Math.exp(cl(q[3],-1.1,1.1)),c=Math.cos(q[5]),n=Math.sin(q[5]),mg=D.sway?.45:VX.length?.16:D.flow?.10:.02,ext=mg+(R+6.2/K)*(Math.max(s,1/s)*(1+2*Math.abs(q[4])*.5)+.05);
  const i0=cl(Math.floor((q[0]-ext-g.x)/g.px),0,g.nx),i1=cl(Math.ceil((q[0]+ext-g.x)/g.px),0,g.nx),j0=cl(Math.floor((q[1]-ext-g.y)/g.px),0,g.ny),j1=cl(Math.ceil((q[1]+ext-g.y)/g.px),0,g.ny);
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){const kk=j*g.nx+i,dx=g.x+(i+.5)*g.px-q[0]+WX[kk],dy=g.y+(j+.5)*g.px-q[1]+WY[kk],u=(dx*c+dy*n)/s,v=(dy*c-dx*n)*s+q[4]*2*u*u,d=Math.sqrt(u*u+v*v+1e-6),k=j*g.nx+i;if(d>R+7.2/K)continue;A[k]+=Math.exp(K*(r-d));B[k]+=Math.exp(K*(r+y-d));}};
 for(const q of L.m)put(at(D,q,t),mA,mB,-1);for(const q of L.a)put(at(D,q,t),aA,aB,1);
 const A=mA,B=mB;for(let k=0;k<N;k++){A[k]=mA[k]>1e-9?-Math.log(1/mA[k]+aA[k])/K:-.5;B[k]=mB[k]>1e-9?-Math.log(1/mB[k]+aB[k])/K:-.5;}
 /* кайма разной ширины: снаружи тонкая, к глазу клуба расширяется в серп */
 if(L.s){const q=at(D,L.s,t);for(let j=0;j<g.ny;j++)for(let i=0;i<g.nx;i++){const k=j*g.nx+i,z=(g.x+(i+.5)*g.px-q[0])*q[2]+(g.y+(j+.5)*g.px-q[1])*q[3];B[k]+=q[4]*Math.tanh(z);}}
 if(L.cool)for(let j=0;j<g.ny;j++){const w=L.cool(g.y+(j+.5)*g.px);for(let i=0;i<g.nx;i++)B[j*g.nx+i]-=w;}
 if(L.e){const q=at(D,L.e,t);for(let k=0;k<N;k++){A[k]-=q[0];B[k]-=q[1];}}   // выгорание: масса тоньше со всех сторон, концы острые
 return{A,B};}
/* то же, что lobe по всем клубам U с выбором большего, но каждый клуб считается только в своём прямоугольнике */
let Z4=null;function union(D,U,t,g){const N=g.nx*g.ny,OA=new Float32Array(N).fill(-.5),OB=new Float32Array(N).fill(-.5);
 if(D.join||D.flow||D.sway||(D.rough===undefined?1:D.rough)||U.some(l=>{const L=D.lobes[l];return L.v&&L.v.length||L.s||L.cool||L.e;})){let A=null,B=null;for(const l of U){const e=lobe(D,l,t,g);if(!A){A=e.A;B=e.B;}else for(let k=0;k<N;k++){if(e.A[k]>A[k])A[k]=e.A[k];if(e.B[k]>B[k])B[k]=e.B[k];}}return[A,B];}
 if(!Z4||Z4[0].length<N)Z4=[0,1,2,3].map(()=>new Float32Array(N));const[mA,mB,aA,aB]=Z4,K=D.K||36,nx=g.nx,px=g.px;
 const box=(q,sg)=>{const r=q[2],R=Math.max(r,r+sg*q[6]);if(R<-.10)return null;const s=Math.exp(cl(q[3],-1.1,1.1)),ext=.02+(R+6.2/K)*(Math.max(s,1/s)*(1+2*Math.abs(q[4])*.5)+.05);return[cl(Math.floor((q[0]-ext-g.x)/px),0,nx),cl(Math.floor((q[1]-ext-g.y)/px),0,g.ny),cl(Math.ceil((q[0]+ext-g.x)/px),0,nx),cl(Math.ceil((q[1]+ext-g.y)/px),0,g.ny),R,s];};
 const put=(q,b,A,B,sg,X)=>{const r=q[2],ey=Math.exp(K*sg*q[6]),c=Math.cos(q[5]),n=Math.sin(q[5]),s=b[5],lim=b[4]+7.2/K,l2=lim*lim,i0=Math.max(b[0],X[0]),i1=Math.min(b[2],X[2]),j0=Math.max(b[1],X[1]),j1=Math.min(b[3],X[3]),q4=q[4]*2;
  for(let j=j0;j<j1;j++){const dy=g.y+(j+.5)*px-q[1];for(let i=i0,k=j*nx+i0;i<i1;i++,k++){if(sg>0&&!(mA[k]>1e-9)&&!(mB[k]>1e-9))continue;const dx=g.x+(i+.5)*px-q[0],u=(dx*c+dy*n)/s,v=(dy*c-dx*n)*s+q4*u*u,d2=u*u+v*v+1e-6;if(d2>l2)continue;const e=Math.exp(K*(r-Math.sqrt(d2)));A[k]+=e;B[k]+=e*ey;}}};
 for(const l of U){const L=D.lobes[l],M=[];const X=[1e9,1e9,-1,-1];for(const w of L.m){const q=at(D,w,t),b=box(q,-1);if(!b)continue;M.push([q,b]);X[0]=Math.min(X[0],b[0]);X[1]=Math.min(X[1],b[1]);X[2]=Math.max(X[2],b[2]);X[3]=Math.max(X[3],b[3]);}if(!M.length)continue;
  for(let j=X[1];j<X[3];j++)for(const Q of Z4)Q.fill(0,j*nx+X[0],j*nx+X[2]);for(const[q,b]of M)put(q,b,mA,mB,-1,X);for(const w of L.a){const q=at(D,w,t),b=box(q,1);if(b)put(q,b,aA,aB,1,X);}
  for(let j=X[1];j<X[3];j++)for(let k=j*nx+X[0],e=j*nx+X[2];k<e;k++){if(mA[k]>1e-9){const v=-Math.log(1/mA[k]+aA[k])/K;if(v>OA[k])OA[k]=v;}if(mB[k]>1e-9){const v=-Math.log(1/mB[k]+aB[k])/K;if(v>OB[k])OB[k]=v;}}}
 return[OA,OB];}
/* центр клуба: взвешенный по пятнам массы */
function centre(D,l,t){let x=0,y=0,w=0;for(const q of D.lobes[l].m){const p=at(D,q,t),a=Math.max(.004,p[2]*p[2]*(p[2]>0?1:0));x+=p[0]*a;y+=p[1]*a;w+=a;}return[x/w,y/w];}
return{at,lobe,union,centre};});

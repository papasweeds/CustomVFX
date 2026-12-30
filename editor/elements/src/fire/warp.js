'use strict';
/* Свой рисунок из подогнанного движения: гладкая деформация пространства, применённая к пятнам масс и воздуха.
   Пятно едет вместе с пространством: место, наклон, вытянутость и размер берутся из местной производной, поэтому завитки и мостики сохраняются. */
const SRC={shot:require('./shot.json'),claw:require('./claw.json'),wave:require('./wave.json'),ground:require('./ground.json')};
function blob(q,F){const e=.02,[x,y]=q,p=F(x,y),px=F(x+e,y),mx=F(x-e,y),py=F(x,y+e),my=F(x,y-e);
 const a=(px[0]-mx[0])/2/e,c=(px[1]-mx[1])/2/e,b=(py[0]-my[0])/2/e,d=(py[1]-my[1])/2/e,det=a*d-b*c,k=Math.sqrt(Math.abs(det));
 const s=Math.exp(Math.max(-1.1,Math.min(1.1,q[3]))),co=Math.cos(q[5]),si=Math.sin(q[5]);
 // эллипс: столбцы полуосей
 const u=[co*s,si*s],v=[-si/s,co/s],U=[(a*u[0]+b*u[1])/k,(c*u[0]+d*u[1])/k],V=[(a*v[0]+b*v[1])/k,(c*v[0]+d*v[1])/k];
 const E=U[0]*U[0]+V[0]*V[0],G=U[1]*U[1]+V[1]*V[1],H=U[0]*U[1]+V[0]*V[1],m=(E+G)/2,D=Math.sqrt(((E-G)/2)**2+H*H),l1=Math.sqrt(m+D);
 let an=D<1e-6?q[5]:.5*Math.atan2(2*H,E-G),as=Math.log(l1);
 // ось остаётся той же, что была у пятна: иначе меняется знак изгиба
 const ref=Math.atan2(U[1],U[0]);if(q[3]<0){as=-as;an+=Math.PI/2;}while(an-ref>Math.PI/2)an-=Math.PI;while(an-ref<-Math.PI/2)an+=Math.PI;
 return[p[0],p[1],q[2]>0?q[2]*k:q[2],as,q[4]*(det<0?-1:1),an,q[6]*(q[2]>0?k:1)];}
module.exports=(name,P)=>{const D=JSON.parse(JSON.stringify(SRC[name]));if(P.t30)D.t=D.t.map(t=>Math.round(t*30+.01)/30);D.lobes.forEach((L,l)=>{for(const k of['m','a'])L[k]=L[k].map((tr,i)=>tr.map((q,f)=>{const t=D.t[f],r=q.slice();if(P.pre)P.pre(r,l,k,i,t);return blob(r,(x,y)=>P.F(x,y,t,l));}));});return D;};
module.exports.blob=blob;

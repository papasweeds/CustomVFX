'use strict';
/* Плавность: рисунки примера стоят по два кадра и прыгают. Пути пятен пересчитаны на ровную сетку времени и сглажены по времени (гаусс, s в рисунках), стоянок нет. */
module.exports=(D,n,s,T)=>{const FL=require('./lobe.js'),Q=D.t.length,S={...D,hold:0,t:D.t.map((_,i)=>D.loop?i/Q:i/(Q-1))},N=n+(D.loop?0:1),R=Math.ceil(s*3),sm=tr=>{const V=[...Array(N)].map((_,i)=>FL.at(S,tr,D.loop?i/n:i/n).slice());
  // угол без перескоков на пол-оборота
  for(let i=1;i<N;i++){while(V[i][5]-V[i-1][5]>Math.PI/2)V[i][5]-=Math.PI;while(V[i][5]-V[i-1][5]<-Math.PI/2)V[i][5]+=Math.PI;}const turn=D.loop?Math.round((V[N-1][5]-V[0][5])/Math.PI)*Math.PI:0;
  return V.map((_,i)=>{const o=[0,0,0,0,0,0,0];let w=0;for(let k=-R;k<=R;k++){let j=i+k,a=0;if(D.loop){const c=Math.floor(j/N);j-=c*N;a=c*turn;}else j=Math.max(0,Math.min(N-1,j));const g=Math.exp(-k*k/2/s/s);w+=g;for(let q=0;q<7;q++)o[q]+=g*(V[j][q]+(q===5?a:0));}return o.map(v=>v/w);});};
 const o={...D,hold:1,T:T||D.T,t:[...Array(N)].map((_,i)=>D.loop?i/n:(T||D.T)*i/n),lobes:D.lobes.map(L=>({...L,m:L.m.map(sm),a:L.a.map(sm)}))};return o;};

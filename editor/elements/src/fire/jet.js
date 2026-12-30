'use strict';
/* Огненная струя, как в fire-procedural/v30. */
const L=require('./line.js'),{kit,thin,reshape,make,at1}=require('./kit.js'),ss=L.ss,lerp=(a,b,k)=>a+(b-a)*k,off=[0,0,-1,0,0,0,0],N=40;
const X=p=>(p-240)/60,Y=p=>(140-p)/60;
/* ключи: [кадр, x, y, R] в точках примера, гладко */
const tr=(rows)=>f=>{const n=rows.length;let i=0;while(i<n-2&&rows[i+1][0]<=f)i++;const A=rows[i],B=rows[i+1],h=B[0]-A[0],s=Math.max(0,Math.min(1,(f-A[0])/h));return[1,2,3].map(j=>{const g=k=>rows[Math.max(0,Math.min(n-1,k))],sl=k=>{const p=g(k-1),q=g(k+1);return(q[j]-p[j])/Math.max(1,q[0]-p[0]);},a=A[j],b=B[j],s2=s*s,s3=s2*s;return(2*s3-3*s2+1)*a+(s3-2*s2+s)*h*sl(i)+(3*s2-2*s3)*b+(s3-s2)*h*sl(i+1);});};
/* струя по кадрам примера: у сопла держится капля, от неё одна за другой отрываются волны, каждая закручивается назад гребнем;
   середина гребня сперва темнеет, потом пустеет, остаётся тонкое кольцо и рвётся */
const jet=(kr,SX,SY)=>{const K=kit(1.67,{kr,X:SX,Y:SY,ext:[-3.1,-1.7,3.3,2.5],dim:.03,sway:.75,K:30,up:u=>u<.15?1.8:.85,tup:1.8,dn:u=>.5,fl:[1.6,0],burn:u=>.05*ss(.88,1,u),gmin:.08,
 hot:(x,y,u)=>(.45+.55*ss(1.2,-2.2,x))*(1-ss(.75,1,u)),anchors:[[-2,-.2],[-1,.1],[0,.3],[1,.5],[2,.5]],grips:[['nozzle',-2.4,-.25],['stream',-1.2,-.1],['middle',0,.2],['head_back',1.2,.5],['head',2.2,.5]]});
 const W=[];const wave=(rows,o)=>{const Z={m:[],a:[],v:[]};W.push(Z);const T=tr(rows),b=rows[0][0],e=rows[rows.length-1][0],q=f=>{const r=T(f);return[X(r[0]),Y(r[1]),r[2]/60];},on=f=>ss(b-.01,b+1.5,f);
  // тело волны
  Z.m.push(K.TR(u=>{const f=u*N;if(f<b||f>e+3)return off;const[x,y,R]=q(Math.min(f,e)),d=ss(e-6,e+1,f);return[x+.05*R,y,R*(.72+.28*on(f))*(1-.10*d)-.20*ss(e-3,e+2,f),o.as||.06,o.bd||0,o.an===undefined?.6:o.an,.16];}));
  // рваная кромка: бугры по ободу, медленно идут по ходу закрутки
  for(let i=0;i<9;i++)Z.m.push(K.TR(u=>{const f=u*N;if(f<b||f>e+3)return off;const[x,y,R]=q(Math.min(f,e)),a=2.6-i*.56-.05*(f-b)+.12*Math.sin(i*4+f*.25),r=R*(.80+.05*Math.sin(i*2.3+f*.35));return[x+r*Math.cos(a),y+r*Math.sin(a),R*(.27+.07*Math.sin(i*2.1))*on(f)*(1-.2*ss(e-8,e,f))-.18*ss(e-4+(i*5%4)*.8,e+1,f),.35,-.3,a-Math.PI/2,.12];}));
  // мелкие кочки по спине волны: край не гладкий
  for(let i=0;i<11;i++)Z.m.push(K.TR(u=>{const f=u*N;if(f<b+1||f>e+3)return off;const[x,y,R]=q(Math.min(f,e)),a=2.35-i*.40-.07*(f-b)+.10*Math.sin(i*3.1),r=R*(.985+.035*Math.sin(i*2.7+f*.5));return[x+r*Math.cos(a),y+r*Math.sin(a),R*(.150+.045*Math.sin(i*4.3+1))*ss(b+1,b+4,f)*(1-ss(e-9,e-3,f))-.02,.30,-.4,a-Math.PI/2-.35,.06];}));
  // подошва: волна стоит на струе
  Z.m.push(K.TR(u=>{const f=u*N;if(f<b||f>e+3)return off;const[x,y,R]=q(Math.min(f,e)),d=ss(o.h+4,o.h+10,f);return[x-.10*R,y-.86*R,R*.42*on(f)*(1-d)-.12*d,.75,.2,.06,.13];}));
  // тень внутри гребня
  Z.a.push(K.TR(u=>{const f=u*N,k=ss(o.s-1.5,o.s+2,f);if(k<=0||f>e+3)return off;const[x,y,R]=q(Math.min(f,e));return[x-.20*R,y+.08*R,-.34,.15,0,.3,.34+R*.52*k];}));
  // воздух заходит слева под гребень и раздувается
  Z.a.push(K.TR(u=>{const f=u*N,k=ss(o.h,o.h+o.d,f);if(k<=0||f>e+3)return off;const[x,y,R]=q(Math.min(f,e));return[x+R*lerp(-.55,-.13,k),y+R*lerp(-.10,.04,k),R*lerp(.05,o.H||.84,k),o.Ha||.12,0,o.an===undefined?.4:o.an,.05];}));
  Z.a.push(K.TR(u=>{const f=u*N,k=ss(b+.8,b+9,f);if(k<=0||f>e+3)return off;const[x,y,R]=q(Math.min(f,e));return[x-R*lerp(1.7,.90,k),y-R*lerp(.30,o.My||.12,k),R*lerp(.05,o.M||.46,k),.28,0,.25,.05];}));
  // закрутка кончика гребня
  Z.v.push(K.TR(u=>{const f=u*N,[x,y,R]=q(Math.max(b,Math.min(f,e)));return[x-.30*R,y+.25*R,R*1.0,-1.5*ss(b+1,b+6,f)];}));
  (o.x||[]).forEach(([a,rr,R0,f0,d,as])=>Z.a.push(K.TR(u=>{const f=u*N,k=ss(f0,f0+d,f);if(k<=0||f>e+3)return off;const[x,y,R]=q(Math.min(f,e)),w=a-.05*(f-f0);return[x+R*rr*Math.cos(w),y+R*rr*Math.sin(w),R*R0*k-.03,as||.4,.3,w+Math.PI/2,.05];})));
  // разрывы обода под конец
  (o.t||[]).forEach(([a,f0],i)=>Z.a.push(K.TR(u=>{const f=u*N,k=ss(f0,f0+4,f);if(k<=0||f>e+3)return off;const[x,y,R]=q(Math.min(f,e));return[x+R*.95*Math.cos(a),y+R*.95*Math.sin(a),R*.42*k-.03,.15,0,a,.05];})));};
 wave([[1.5,130,150,14],[2,148,148,22],[4,172,136,34],[6,180,130,36],[8,186,126,35],[10,193,124,33],[13,205,122,30]],{s:3,h:4.8,d:6,t:[[2.2,9],[-.4,10]]});
 wave([[4,205,146,14],[6,275,132,38],[8,312,118,53],[10,326,117,58],[12,337,116,58],[14,347,114,57],[16,354,112,57],[18,362,113,56],[20,370,115,55],[23,380,117,52]],{s:6.5,h:11.5,d:7,t:[[1.9,17],[.9,19],[-1.5,18]]});
 // третья: самая большая, пустеет рано и становится тонким рваным кольцом
 wave([[10,215,146,14],[12,240,122,36],[14,256,108,50],[16,268,100,58],[18,290,97,63],[20,312,97,66],[22,334,96,67],[24,348,95,66],[26,358,94,64],[28,367,92,61],[30,374,90,57],[31,377,89,53]],{s:13,h:17.5,d:7,H:.88,x:[[.35,.80,.20,20,5,.6],[-.75,.84,.17,22,5,.5]],t:[[1.75,23.5],[.55,26],[-1.1,24.5]]});
 // четвёртая: ниже и меньше, наклонена вперёд, долго плотная, кончается языком, а не кольцом
 wave([[18,155,144,14],[20,182,138,28],[22,196,133,36],[24,216,128,42],[26,243,121,47],[28,262,116,48],[30,279,111,47],[32,294,106,44],[34,307,101,39],[36,318,95,32],[38,327,90,23]],{s:25.5,h:33,d:6,H:.62,Ha:.5,as:.20,bd:.45,an:1.0,M:.62,My:-.05,x:[[2.7,.55,.24,29,5,.5],[-.2,.45,.22,31,4.5,.6]],t:[[-1.5,33]]});
 // капля у сопла: острый кончик слева, пока горит; потом кончик отрывается и бежит за волной
 const nz=(x,y,R,as,ph,b)=>K.m.push(K.TR(u=>{const f=u*N;if(f<b)return off;const g=ss(b,b+2.5,f),k=ss(23,32,f),d=ss(25+ph,33,f);return[X(x+75*k*k+3*Math.sin(f*.7+ph)),Y(y+3.5*Math.sin(f*.9+ph*2)-4*k),R/60*(.55+.45*g)*(1+.10*Math.sin(f*.8+ph))*(1-.45*d)-.34*ss(27,32,f),lerp(as,.9,k),.2*Math.sin(f*.5+ph),.10*Math.sin(f*.6),.17];}));
 nz(97,155,11,.95,0,1.2);nz(112,155,24,.50,1.2,1.3);nz(134,156,32,.22,2.1,1.6);nz(160,157,28,.40,3,2.2);
 // жгут под волнами: массы бегут от сопла вправо
 for(let i=0;i<9;i++){const b=1.6+i*2.75;K.m.push(K.TR(u=>{const f=u*N,g=f-b;if(g<0||g>13)return off;const s=g/13,x=135+215*Math.pow(s,.85),y=157+(i%2?14:-6)*Math.sin(Math.PI*Math.min(1,s*1.2))+5*Math.sin(f*.5+i);return[X(x),Y(y),(.25+.21*Math.sin(Math.PI*Math.min(1,.2+s)))*ss(0,1.2,g)-.30*ss(.62,1,s)-.02,.65,(i%2?-.5:.4)*s,(i%2?.15:-.2),.13];}));
  // воздух снизу подъедает жгут
  if(i%2===0)K.a.push(K.TR(u=>{const f=u*N,g=f-b-2;if(g<0||g>11)return off;const s=g/11,x=128+200*Math.pow(s,.85);return[X(x),Y(lerp(205,176,ss(0,.45,s))),lerp(-.04,.27,ss(0,.4,s))*(1-ss(.8,1,s)),.25,0,.3,.05];}));}
 // капли пламени снизу: свисают и загибаются
 [[3,205,168,250,176,10],[6,250,166,318,186,11],[12,225,170,310,182,11],[17,215,172,312,184,12],[22,225,168,325,176,11]].forEach(([b,x0,y0,x1,y1,d],i)=>{K.m.push(K.TR(u=>{const f=u*N,s=(f-b)/d;if(s<0||s>1)return off;const e=1-Math.pow(1-s,1.6);return[X(lerp(x0,x1,e)),Y(lerp(y0,y1,e)),.31*ss(0,.25,s)-.34*ss(.6,1,s)-.02,.45,.9*s,-.4-.6*s,.12];}));
  K.a.push(K.TR(u=>{const f=u*N,s=(f-b)/d;if(s<.15||s>1)return off;const e=1-Math.pow(1-s,1.6);return[X(lerp(x0,x1,e)-20),Y(lerp(y0,y1,e)+2),.24*ss(.15,.5,s)-.02,.3,0,-.4,.05];}));});
 // тени в капле у сопла бегут вправо
 for(let i=0;i<6;i++){const b=3+i*3.6;K.a.push(K.TR(u=>{const f=u*N,s=(f-b)/7;if(s<0||s>1)return off;return[X(118+80*s),Y(150+(i%2?12:-4)),-.32,.8,i%2?.4:-.4,.1,.32+.15*Math.sin(Math.PI*s)];}));}
 const D=K.fin();D.lobes.push(...W);D.limit.life.seed=.5;D.limit.life.r=.55;D.limit.life.late=.45;D.limit.life.rl=.40;D.solid=(A,g,t)=>thin(A,g,.010+.018*ss(6,14,t/K.T*N));return D;};
module.exports=(o={})=>{const SX=at1(o.len),SY=at1(o.tall),l=at1(o.lean,0),b=at1(o.bend,0),D=jet(at1(o.rim),SX,SY);
 return make(reshape(D,SX===1&&SY===1&&!l&&!b?null:(x,y)=>{const u=Math.max(0,x+2.4);return[x<-2.4?x:-2.4+u*SX,y*SY+l*.16*u+b*.045*u*u];},{curl:o.curl,melt:o.melt,sg:.55*Math.max(1,SX,SY)}));};

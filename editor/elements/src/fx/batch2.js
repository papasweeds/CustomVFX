'use strict';
/* Second batch, own drawings after the behaviour of the examples.
   slash: one crescent runs round, its body is widest behind the head, the tail lets go in splinters that stay on the path and melt.
   star: a flash throws rays, a ball swells and opens into a ring and a four point star that turns, brakes and thins to hairs.
   swirl: two arms of smoke unwind, two more follow, heads swell into lumps, tails tear off and air eats the lumps from the inner side.
   ring: puffs leave the centre as a flower, air opens the middle, unequal arcs stay and melt from their ends. */
const Fl=require('./flow.js'),C=require('./cloud.js');
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},lp=(a,b,u)=>a+(b-a)*u,PI=Math.PI;
function rng(s){let a=(s*7919+13)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const pack=(ids,X,st,sl,cr,ct,tm,o)=>({ids,W:256,H:180,fps:24,X,st,sl,cr,ct,tm,taper:1,...o});
function slash(o){const q=rng(o.seed||4),X=[],st=[],sl=[],tm=[],E=[],cx=128,cy=78,R=o.radius||52,D=PI/180,N=21,ids=['blade','echo','spur'],Lf=12;
  // head runs fast and brakes, tail starts late and catches up
  const hd=[62,150,205,236,262,284,299,308,313,316,318,319,320],tl=[-42,-18,28,72,118,168,212,246,268,282,292,300,306],swp=o.sweep||1;if(swp!==1)for(const A of[hd,tl])A.forEach((v,i)=>A[i]=-42+(v+42)*swp);const at=(A,t)=>{t=cl(t,0,A.length-1);const i=Math.min(A.length-2,t|0);return lp(A[i],A[i+1],t-i)};
  const pt=(a,r)=>{const x=Math.cos(a*D)*r,y=Math.sin(a*D)*r*.9,k=-.2;return[cx+x*Math.cos(k)-y*Math.sin(k),cy-(x*Math.sin(k)+y*Math.cos(k))]};
  const SP=[...Array(7)].map((_,i)=>{const a=lp(-12,-42+327*swp,(i+q()*.7)/7);let b=0;while(b<12&&at(tl,b)<a)b+=.25;return{a,b:b+q()*.5-.3,l:2.6+3*q(),w:.7+.7*q(),s:24+22*q(),r:R-(q()*7)-1,v:3+9*q(),d:q()*6-1}});
  for(let t=0;t<Lf;t++){const H=at(hd,t),T=at(tl,t),W=[4.6,10,14.6,15,11.5,7.6,5,3.3,2.1,1.3,.8,.4,0][Math.min(t,12)],F=[],Z=[],K=[];
    const mk=(h,g,w,r0,sh)=>{const P=[];for(let m=0;m<N;m++){const s=m/(N-1),a=lp(g,h,s),p=Math.pow(Math.sin(PI*Math.pow(lp(.005,.995,s),sh)),1.15),hw=w*p*.5;P.push([...pt(a,r0-hw),w>.2?Math.max(0,hw):0])}return P};
    F.push(mk(H,T,W,R,1.55));const e=t-1.2;F.push(e>0&&t<9?mk(at(hd,e)-14,at(tl,e)+26,[0,2.2,3.4,3,2.3,1.6,1.1,.7,.4][t],R-19,1.2):mk(0,1,0,R,1));
    F.push(t>0&&t<7?mk(H+9*ss(0,3,t)+4,lp(T,H,.55),[0,2.6,3.6,3.2,2.4,1.5,.8][t],R+4.5,1.7):mk(0,1,0,R,1));
    // wind cuts the body from the tail side
    if(t>=1&&t<8)for(let c=0;c<3;c++){const s0=[.06,.3,.16][c]+.02*t,len=[.3,.26,.2][c],Q=[];for(let m=0;m<7;m++){const s=m/6,a=lp(T,H,s0+len*s);Q.push([...pt(a,R-W*[.42,.62,.2][c]),Math.max(.05,W*[.075,.06,.05][c]*(1+.12*t)*Math.sin(PI*Math.pow(lp(.02,.98,s),.6)))])}K.push(Q)}
    for(const z of SP){const b=t-z.b;if(b<0||b>z.l)continue;const k=b/z.l,Q=[];for(let m=0;m<6;m++){const s=m/5,a=z.a+z.v*(1-Math.exp(-b/2))+z.s*(1-.65*k)*s;Q.push([...pt(a,z.r+z.d*k),Math.max(.05,z.w*Math.pow(1-k,.75)*Math.pow(Math.sin(PI*Math.pow(lp(.03,.97,s),1.4)),.9))])}Z.push(Q)}
    X.push(F);st.push(Z);sl.push(K);E.push([]);tm.push(t)}
  return pack(ids,X,st,sl,E,E,tm,{peak:2,edge:1.05,gw:24,px:.4,tol:.07})}
function star(o){const q=rng(o.seed||3),X=[],st=[],sl=[],cr=[],E=[],tm=[],cx=128,cy=78,NP=Math.round(o.points||4),LP=o.pointLen||1,RG=o.ring===undefined?1:o.ring,ids=[...[...Array(NP)].map((_,i)=>'point_'+(i+1)),'ring','ray_1','ray_2','ray_3','ray_4'],Lf=20,NR=33;
  const p=(a,r)=>[cx+Math.cos(a)*r,cy-Math.sin(a)*r],RY=[.82,2.42,3.86,5.46].map(a=>({a:a+(q()-.5)*.16,L:lp(52,66,q()),w:lp(5,7.5,q()),d:q()*.7})),TH=[...Array(15)].map((_,i)=>({a:(i+.2+q()*.6)/15*2*PI,L:lp(18,50,q()*q()),w:lp(.8,2,q()),b:.6+q()*1.6,l:2.4+1.6*q()})),
    SP=[...Array(11)].map(()=>({a:q()*2*PI,r0:16+16*q(),v:18+36*q(),b:2.6+q()*1.6,l:4+9*q()*q()+2*q(),w:.6+1.1*q()*q(),s:5+8*q()}));
  for(let t=0;t<Lf;t++){const F=[],Z=[],K=[],T=t-4,rot=-.05-.52*(1-Math.exp(-Math.max(0,T)/4.6)),
      L=t<4?0:lp(24,66,1-Math.exp(-(T+.6)/1.9)),bw=t<4?0:lp(10.5,1.5,Math.pow(cl(T/15),.75));
    for(let i=0;i<NP;i++){const a=i*2*PI/NP+rot,P=[],l=LP*L*(i%2?1.12:.92)*(1-.25*ss(12,16,T));for(let m=0;m<11;m++){const s=m/10;P.push([...p(a,l*s),t<4||T>15.2?0:Math.max(.02,bw*(.8*Math.pow(1-s,3.2)+.2*(1-s*.8))*(1-ss(13.5,15.6,T)))])}F.push(P)}
    {const R=t<4?0:RG*lp(13,31,1-Math.exp(-(T+.4)/3)),w=t<4?0:lp(4.8,.55,Math.pow(cl(T/10),.6))*(1-ss(11,14,T)),P=[],gap=ss(6,13,T);for(let m=0;m<NR;m++){const s=m/(NR-1),a=rot*1.3+s*2*PI;P.push([...p(a,R),Math.max(0,w*(1-gap*(.5+.5*Math.sin(a*3+1.1*Math.sin(a*2+1)))))])}F.push(P)}
    RY.forEach((r,i)=>{const b=t-r.d*.4,g=t<1?0:1-Math.exp(-b/.55),lt=ss(1.6,4.6,b),P=[];for(let m=0;m<9;m++){const s=m/8,u=lp(lt*.8,g,s),tooth=1+.2*Math.sin(s*15+i*2);P.push([...p(r.a+.05*Math.sin(s*6+i),r.L*u*(1+.05*t)),t<1||t>4?0:Math.max(0,r.w*(1-ss(2,4.9,b))*Math.pow(Math.sin(PI*Math.pow(lp(.12,1,s),1.5)),.7)*tooth)])}F.push(P);
      // rays fork
      if(t>=1&&t<4)for(const d of[-.1,.12]){const Q=[];for(let m=0;m<5;m++){const s=m/4;Q.push([...p(r.a+d*lp(.3,1.1,s),r.L*lp(.45+.25*lt,.9+.12*(d>0),s)*g),Math.max(.05,r.w*.34*(1-ss(2,4.4,b))*Math.sin(PI*lp(.1,.98,s)))])}Z.push(Q)}});
    for(const z of TH){const b=t-z.b;if(b<0||b>z.l)continue;const k=b/z.l,Q=[];for(let m=0;m<5;m++){const s=m/4;Q.push([...p(z.a,lp(lp(9,z.L,k*.85),z.L*(1+.3*k)+9,s)),Math.max(.05,z.w*(1-k)*Math.sin(PI*Math.pow(lp(.1,.97,s),.7)))])}Z.push(Q)}
    for(const z of SP){const b=t-z.b;if(b<0||b>z.l)continue;const k=b/z.l,r=z.r0+z.v*(1-Math.exp(-b/2.6)),Q=[];for(let m=0;m<4;m++){const s=m/3;Q.push([...p(z.a+rot*.4,r-z.s*(1-k)*s),Math.max(.05,z.w*(1-k*k)*[.35,1,.7,.2][m])])}Z.push(Q)}
    const ball=[2.2,9,12.5,15.5,0][Math.min(4,t)];cr.push(ball?[[cx,cy,ball]]:[]);
    if(t===0)for(let i=0;i<4;i++){const Q=[];for(let m=0;m<4;m++)Q.push([...p(i*PI/2+.5,m*2.3),[2,1.4,.8,.1][m]]);Z.push(Q)}
    X.push(F);st.push(Z);sl.push(K);E.push([]);tm.push(t)}
  return pack(ids,X,st,sl,cr,E,tm,{peak:7,edge:.8,gw:13,px:.36,tol:.06})}
function swirl(o){const q=rng(o.seed||2),X=[],st=[],sl=[],cr=[],ct=[],tm=[],cx=128,cy=78,N=25,Lf=16,ids=['arm_1','arm_2','arm_3','arm_4'],J=ids.map(()=>[...Array(8)].map(()=>q())),A0=[.2,.2+PI+.18,.2+PI*.55,.2+PI*1.5],B=[0,.25,2.1,2.6];
  const p=(a,r)=>[cx+Math.cos(a)*r,cy-Math.sin(a)*r*.94];
  for(let t=0;t<Lf;t++){const F=[],Z=[],K=[],cu=[],cc=[];ids.forEach((_,i)=>{const j=J[i],b=t-B[i],g=1-Math.exp(-Math.max(0,b+.45)/2.5),rot=A0[i]-2.55*(1-Math.exp(-Math.max(0,b)/4))-.018*b,R=lp(8,i<2?56:50,g)*lp(.94,1.07,j[0])*(1+.004*Math.max(0,b-8)),let_=ss(3,12,b-j[1]*1.5),span=lp(1.3,2.5,ss(0,3,b))*lp(1.05,.86,j[2]),P=[],W=lp(3.4,12.4,ss(0,6.5,b))*lp(.85,1.15,j[3]),die=cl((b-10-3*j[4])/8.5);
      const pos=u=>{const a=rot+span*(1-u),r=R*lp(.03+.52*ss(1,6.5,b),1,Math.pow(u,1.25))*(1+.05*Math.sin(u*7+j[5]*6)*ss(4,9,b));return[a,r]};
      for(let m=0;m<N;m++){const s=m/(N-1),u=lp(let_*.6,1,s),[a,r]=pos(u),pr=Math.pow(Math.sin(PI*Math.pow(lp(.02,.985,s),1.55)),.8),lump=1+.24*ss(3,7,b)*Math.sin(u*23+j[6]*6)*ss(.35,.8,u);P.push([...p(a,r),b<-.4||die>=1?0:Math.max(0,W*pr*lump*(1-.35*die))])}F.push(P);
      // a lighter strand peels off the inner side
      if(b>1&&b<11){const Q=[];for(let m=0;m<9;m++){const s=m/8,u=lp(.05+let_*.4,.62+.1*j[2],s),[a,r]=pos(u);Q.push([...p(a+.1,r-lp(4,7.5,ss(1,7,b))),Math.max(.05,W*.24*ss(1.5,3.5,b)*(1-ss(6,10,b))*Math.sin(PI*Math.pow(lp(.03,.97,s),1.3)))])}Z.push(Q);
        const Q2=[];for(let m=0;m<7;m++){const s=m/6,u=lp(.4+.08*j[5],.8,s),[a,r]=pos(u);Q2.push([...p(a,r+W*.12),Math.max(.05,W*.13*ss(1,4,b)*Math.sin(PI*Math.pow(lp(.03,.97,s),.7)))])}K.push(Q2)}
      // heads swell into unequal puffs
      if(b>1.6&&die<1)[[.98,.86,.05],[.87,1.12,.42],[.74,.95,.3],[.61,.72,.38],[.93,.62,-.75]].forEach(([u0,sz,of],k)=>{const v=ss(1.6+k*.5,5.5+k*.5,b)*(1-.45*die);if(u0<let_*.6+.04)return;const[a,r]=pos(u0),w=W*sz*.86*v*lp(.85,1.15,J[(i+k)%4][k]);if(w>1)cc.push([...p(a+.03*Math.sin(k*3+i),r+W*of),w])});
      // air runs along the inner side of the arm as a wavy tongue and leaves the outer rim as sickles
      {const e=cl((b-4.6-1.3*j[4])/9.5);if(e>0){const Q=[];for(let m=0;m<17;m++){const s=m/16,u=lp(-.05,1.06,s),[a,r]=pos(cl(u)),wv=1+.42*Math.sin(u*(12+4*j[5])+j[6]*6+b*.12),h=W*lp(.15,1.75,Math.pow(e,.85))*wv;Q.push([...p(a+(u>1?(1-u)*2.2:0),r-W*1.75+W*.85*Math.pow(e,1.2)),Math.max(.05,h)])}K.push(Q)}}
      // and splits the rim
      [.8,.55].forEach((u0,k)=>{const v=cl((b-8.2-k*1.1-1.5*j[k+6])/4);if(v<=0)return;const Q=[],[a,r]=pos(u0);for(let m=0;m<5;m++){const s=m/4;Q.push([...p(a+(s-.5)*.32,r-W+W*2.9*s),Math.max(.05,W*.5*v*(1.15-.5*s))])}K.push(Q)})});
    X.push(F);st.push(Z);sl.push(K);cr.push(cc);ct.push(cu);tm.push(t)}
  return pack(ids,X,st,sl,cr,ct,tm,{kind:'smoke',peak:6,px:.42,tol:.08,shade:o.shadeW||2.1})}
const RING={tol:.12,minArea:5,def:{life:22,chaos:.2,rough:.42,holeRough:.8,crumbs:.35,melt:1.9,bite:0,air:14,eat:1,airFrom:1.5,beanLife:.8,beanMin:1.7,beanFrom:15,spike:.25,stretch:.4},peak:5,puffs:[
  [9,29,20,.5,6.4,75],[-27,14,22,0,7.6,155],[-21,-20,15,.9,6.6,222],[7,-27,21,.6,8.2,-80],[31,-3,16.5,.2,5.4,-5],[-9,35,9,1.6,5,110],[1,3,18,0,3,200]]};
/* swirl of real puffs: arms are laid from the centre out, tails small, heads big, all of it turns and brakes; air comes from the centre along every arm */
function puffs(){const P=[],A=[[95,1,0],[272,1.05,.2],[8,.82,1.3],[186,.9,1.6]];const o=[];A.forEach(([a0,k,b0],i)=>{const n=10;for(let m=0;m<n;m++){const u=cl((m+[0,.3,-.25,.2,-.3,.25,-.1,0][(m+i*3)%8]*(m<9?.8:0))/(n-1)),r=(7+41*Math.pow(u,.85))*(i<2?1:.94),a=(a0-128*(1-u)-[6,0,9,3][i])*PI/180,w=lp(4.4,14.6,Math.pow(u,1.35))*k*[1.05,.95,1.08,.92,1.06,.96,1.08,1][(m+i*3)%8],x=Math.cos(a)*r,y=Math.sin(a)*r,ps=Math.max(0,m-1.6)/(n-1),pr=(7+41*Math.pow(ps,.85)),pa=(a0-128*(1-ps))*PI/180;P.push([x,y,w,b0+u*2.6,4.6+b0*.7+u*5+(m%3)*.4,a*180/PI+14,[Math.cos(pa)*pr*.9,Math.sin(pa)*pr*.9]])}});return P.sort((p,q)=>q[1]-p[1])}
const SWIRL={def:{life:20,chaos:.12,rough:.42,holeRough:.7,crumbs:0,melt:1.7,bite:0,air:9.5,airFrom:1.5,beanLife:.8,beanMin:1.7,beanFrom:12,spike:0,stretch:.9,drift:2},spin:2.3,spinT:4.2,soloR:8.5,minArea:12,tol:.12,peak:6,puffs:puffs()};
const M={slash,star,swirl};
module.exports={make(F,opt){if(F.kind==='swirl')return C.make({...SWIRL,...F},opt);if(F.kind==='ring')return C.make({...RING,...F},opt);return Fl.make(M[F.kind](F),opt)}};

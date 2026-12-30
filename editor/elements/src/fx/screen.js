'use strict';
/* Full screen transitions. Screen is 256 x 144 units, 5 px each (1280 x 720). The screen is fully closed between two events, "covered" and "open": change the scene there.
   smoke: columns of cloud rise from below until they fill the screen, air opens them from the middle.
   vortex: arms run in from the edges and wind up until they close, then their tails are pulled into the centre.
   streaks: slanted strokes shoot across one after another, their tails leave the same way. */
const C=require('./cloud.js'),Fl=require('./flow.js');
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},lp=(a,b,u)=>a+(b-a)*u,r4=x=>Math.round(x*1e4)/1e4;
function rng(s){let a=(s*7919+13)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const W=128,H=72,MG=6;
function smoke(o){const q=rng(o.seed||3),P=[];// back row first: the last ones are the lowest and stand in front
  const rows=[[76,6.2,18],[51,5,19],[26,3.8,18],[1,2.7,19],[-24,1.7,18],[-49,.8,19],[-71,0,19]];rows.forEach(([y,b,r],k)=>{const n=k%2?6:7;for(let i=0;i<n;i++){const big=[1.5,.95,1.15,.85,1.35,1,1.2,.9,1.4][(i*4+k*2)%9],x=(i-(n-1)/2)*43+(q()-.5)*13,yy=y+(q()-.5)*13,d=Math.hypot(x*.8,yy*1.15),a=Math.atan2(yy*1.4-4,x)*180/Math.PI;P.push([x,yy,r*big,b+1.9*Math.abs(Math.sin(x*.026+.8))+q()*.7,(o.hold||0)+13.2+d*.092+q()*.5,a,[x*.95,-104]])}});
  // the pile is not a staircase: neighbours swap places in depth
  for(let i=0;i<P.length;i++){const k=Math.min(P.length-1,i+(q()*13|0));[P[i],P[k]]=[P[k],P[i]]}
  P.reverse();for(const[x,y]of[[-96,44],[-32,50],[32,44],[96,50],[-96,-8],[-34,-2],[30,-8],[92,-2],[-90,-54],[-30,-50],[34,-54],[96,-50]]){const d=Math.hypot(x*.8,y*1.15);P.unshift([x,y,42,4.6+y*.03,(o.hold||0)+14+d*.092,Math.atan2(y*1.4-4,x)*180/Math.PI,[x*.95,-116]])}return{puffs:P,def:{life:31,rough:.34,holeRough:1.15,chaos:.3,stretch:.25,spike:0,drift:1.6,crumbs:.12,beanMin:2,beanFrom:17,melt:1.8,bite:0,airFrom:1.8},scale:5,px:.7,tol:.17,tolMin:.13,hold:[9,13],minArea:9,maxPieces:46,freq:.42,shadeK:.46,worked:1,lumpR:22,lumps:1,deepR:20,peak:11,box:[-W-MG,-H-MG,W+MG,H+MG]}}
function vortex(o){const q=rng(o.seed||1),n=o.arms||9,N=25,cx=W,cy=H,X=[],st=[],sl=[],tm=[],L=24,ids=[...Array(n)].map((_,i)=>'arm_'+String(i+1).padStart(2,'0')),J=ids.map(()=>[q(),q(),q(),q()]),Rm=172,THIN=[.92,.16,.42,.7,.13,.55,.24,.8,.2],SH=[...Array(o.shards===undefined?30:o.shards)].map((_,k)=>({a:q()*6.283,u:.06+.8*Math.pow(q(),.85),l:.04+.13*q(),w:1.1+3.1*q()*q(),t:13.6+q()*3.4,f:3+3.6*q()}));
  // arm runs from the edge (u=0) to the centre (u=1)
  const at=(a0,u,rot)=>{const r=Rm*Math.pow(1-u,1.25)+.5,a=a0+rot+2.5*Math.log(Rm/(r+14));return[cx+Math.cos(a)*r,cy+Math.sin(a)*r*.86,r]};
  // not even time: the arms creep in, rush to close, burst open and then drag to a stop
  const ease=t=>t<8?7*Math.pow(t/8,1.55):t<12?7+(t-8)*1.15:11.6+9.2*(1-Math.pow(1-(t-12)/(L-12),1.6));
  for(let d=0;d<L;d++){const t=ease(d),F=[],Z=[],K=[],rot=.085*t+.35*ss(6,20,t)+.3*ss(3,8,d)+.45*(1-Math.exp(-Math.max(0,d-11)/3));
    J.forEach((j,i)=>{const a0=(i+(j[0]-.5)*.34)*Math.PI*2/n,tip=cl(1-Math.exp(-Math.max(0,t+.7-j[1]*1.5)/2.3),0,1)*1.02,tail=0,P=[],w=lp(.5,1.32,ss(2,7.2,t)),front=lp(-.42,1.35,cl((t-10.6-.9*j[1])/4.6)),die=cl((t-15-1.6*j[2])/(4.6+1.6*j[3])),thin=THIN[(i*1+(o.seed||1)-1)%9];
      for(let m=0;m<N;m++){const s=m/(N-1),u=lp(tail,Math.max(tail+.01,Math.min(1,tip)),s),v=at(a0,u,rot),full=(v[2]*.72+3)*Math.PI/n*w,pr=Math.pow(Math.sin(Math.PI*Math.pow(lp(t<10?.4:.02,.985,s),.9)),.7),cov=ss(5.8,7.4,t);let h=full*lp(pr,1.25,cov);
        // air comes from the edges as sharp arms: the seam opens at the edge first and its tip runs to the centre
        if(t>10.5){const op=ss(-.08,.4,front-u*.95);h=full*lp(1.25,thin*(1-.45*ss(13,17,t)),op);
          // then the arm parts into strokes and they thin out in place
          const g=.5+.5*Math.sin(u*(15+9*j[0])+i*2.3-t*.12+1.2*Math.sin(u*7+i));h*=1-cl(die*1.25);h-=full*thin*cl(die*1.7)*.75*Math.pow(g,1.6);h*=Math.min(1,.25+u*9)}
        P.push([v[0],v[1],tip<=.02||die>=1?0:Math.max(.13,h)])}F.push(P);
      // slits run inside the arm while it closes, shreds follow it when it leaves
      for(let k=0;k<2;k++){const c=(q()+t*.0),on=t>1&&t<6.4||t>12.4&&t<18;const u0=lp(0,Math.min(1,tip),[.12,.5][k]+.25*j[k]),ln=.14+.12*j[k+2];if(!on)continue;const sh=(k?1:-1)*.34,Q=[];for(let m=0;m<7;m++){const s=m/6,u=cl(u0+ln*s,0,.97),v=at(a0+sh*2*Math.PI/n*.55*w,u,rot),h=(v[2]*.72+3)*Math.PI/n*w*.2*Math.sin(Math.PI*lp(.04,.96,s));Q.push([v[0],v[1],Math.max(.12,h*(t<8?1-ss(4.5,7.4,t):ss(12.2,14,t)*thin*1.1))])}K.push(Q)}
});
    // loose strokes lie all over the screen on the same stream and are drawn towards the centre
    for(const z of SH){const b=t-z.t;if(b<0||b>z.f)continue;const k=b/z.f,u0=z.u+.03*b,Q=[];for(let m=0;m<6;m++){const s=m/5,v=at(z.a,cl(u0+z.l*(1-.5*k)*s,0,.985),rot);Q.push([v[0],v[1],Math.max(.12,z.w*(.35+v[2]/130)*Math.pow(1-k,.7)*Math.sin(Math.PI*Math.pow(lp(.05,.96,s),1.3)))])}Z.push(Q)}
    X.push(F);st.push(Z);sl.push(K);tm.push(d)}
  const E=tm.map(()=>[]);return{ids,W:256,H:144,fps:24,origin:[W,H],box:[-MG,-MG,2*W+MG,2*H+MG],px:.5,tk:1.7,tol:.07,taper:1,edge:2.1,maxP:90,X,cr:E,ct:E,st,sl,peak:9}}
function streaks(o){const q=rng(o.seed||5),D=(o.angle===undefined?-24:o.angle)*Math.PI/180,dx=Math.cos(D),dy=-Math.sin(D),n=o.strokes||15,N=13,ids=[],J=[],X=[],st=[],sl=[],tm=[],L=19,span=Math.abs(2*H*dx)+Math.abs(2*W*dy)+34,ln=2*W*Math.abs(dx)+2*H*Math.abs(dy)+60,bow=o.bow===undefined?13:o.bow;
  // unequal strokes: broad ones between narrow ones
  let sum=0;const wd=[...Array(n)].map((_,i)=>[1.75,.5,1.05,.38,1.4,.7,.45,1.6,.6,1.1,.4,1.3,.55][(i*5+2)%13]*(.85+.3*q()));wd.forEach(v=>sum+=v);let c=0;const mid=wd.map(v=>{c+=v;return(c-v/2)/sum});
  for(let i=0;i<n;i++){ids.push('stroke_'+String(i+1).padStart(2,'0'));J.push([q(),q(),q(),q(),q(),q()])}
  const pt=(u,off)=>{const b=off+bow*(1-Math.pow(2*u-1,2))-bow*.6;return[W+dx*(u-.5)*ln-dy*b,H+dy*(u-.5)*ln+dx*b]},ph=v=>1.7*Math.abs(Math.sin(v*6.1+.7))+.9*v,
    LO=[...Array(o.loose===undefined?26:o.loose)].map((_,k)=>({v:q(),t:k%2?.2+q()*2.6:10+q()*4.2,u:k%2?-.1+.35*q():.02+.62*q(),l:.05+.17*q(),w:.7+2*q()*q(),f:2.6+2.6*q()}));
  for(let t=0;t<L;t++){const F=[],Z=[],K=[];J.forEach((j,i)=>{const v=mid[i],off=(v-.5)*span,hw0=wd[i]/sum*span/2,a=t-ph(v)-j[0]*1.1-(wd[i]<.7?0:.5),head=-.2+1.52*(1-Math.exp(-Math.max(0,a+.5)/1.4)),b=t-9.5-1.25*ph(v)-j[1]*1.3-(wd[i]>1?.9:0),tail=b<0?-.32:-.32+1.78*(1-Math.exp(-b/2.2)),cov=ss(4.2,5.2,t)*(1-ss(10.4,11.4,t)),hw=hw0*lp(1.1,1.34,cov)*(1-.6*ss(.6,5,b)),P=[];
      for(let m=0;m<N;m++){const s=m/(N-1),u=lp(tail,Math.max(tail+.01,head),s),pr=Math.min(Math.pow(cl(s/(b<0?.02:.7)),.85),Math.pow(cl((1-s)/(a<5?.62:.3)),.75)),wav=Math.sin(u*9+j[2]*6)*hw0*.16*(1-cov);P.push([...pt(u,off+wav),a<-.5||head-tail<.03?0:Math.max(.13,hw*pr)])}F.push(P);
      // gaps of the scene are still seen between the strokes, long and sharp
      for(let k=0;k<2;k++){const inn=t>=2&&t<5,out=t>=10.5&&t<14;if(!inn&&!out||wd[i]<.6)continue;const e=inn?1-ss(3,4.9,t):ss(10,11.6,t),u0=lp(tail,head,(k?.46:.12)+.3*j[k+2])+.02*t*(inn?1:.6),l=.13+.17*j[k+3],Q=[];for(let m=0;m<7;m++){const s=m/6;Q.push([...pt(u0+l*s,off+(k?1:-1)*hw0*(.25+.4*j[k+1])),Math.max(.12,hw0*.3*e*Math.sin(Math.PI*Math.pow(lp(.03,.97,s),k?.7:1.5)))])}K.push(Q)}});
    for(const z of LO){const b=t-z.t;if(b<0||b>z.f)continue;const k=b/z.f,u=z.u+.55*(1-Math.exp(-b/2.2)),Q=[];for(let m=0;m<6;m++){const s=m/5;Q.push([...pt(u+z.l*(1-.55*k)*s,(z.v-.5)*span),Math.max(.12,z.w*Math.pow(1-k,.6)*Math.sin(Math.PI*Math.pow(lp(.04,.97,s),1.5)))])}Z.push(Q)}
    X.push(F);st.push(Z);sl.push(K);tm.push(t)}
  const E=tm.map(()=>[]);return{ids,W:256,H:144,fps:24,origin:[W,H],box:[-MG,-MG,2*W+MG,2*H+MG],px:.5,tk:1.7,tol:.08,taper:1,edge:.9,shift:[-dy*-1.9,dx*1.9],maxP:90,X,cr:E,ct:E,st,sl,peak:7}}
/* which drawings close the screen completely: read from the shapes themselves */
function closed(j,tone){const A=j.animations.play,inside=(x,y,P)=>{let c=false;for(let i=0,k=P.length-2;i<P.length;k=i,i+=2)if((P[i+1]>y)!==(P[k+1]>y)&&x<(P[k]-P[i])*(y-P[i+1])/(P[k+1]-P[i+1])+P[i])c=!c;return c};return{A,inside}}
function make(S,opt){const o={...opt},k=S.kind||S;const F=k==='smoke'?smoke(o):k==='vortex'?vortex(o):streaks(o);let r;
  if(k==='smoke')r=C.make(F,{pal:{shade:'#a3abbd',deep:'#7e879c',light:'#eef1f6'},...o});else r=Fl.make(F,{glow:0,size:5/3*(o.size||1),...o,...(o.size?{size:5/3*o.size}:{}),pal:k==='vortex'?{core:'#ffffff',edge:'#27d9e8',...(o.pal||{})}:{core:'#ffffff',edge:'#93a3c4',...(o.pal||{})}});
  const s=5*(o.size||1);Object.assign(r.json.skeleton,{x:-W*s,y:-H*s,width:2*W*s,height:2*H*s});r.box=[0,0,2*W,2*H];return r}
module.exports={make,smoke,vortex,streaks};

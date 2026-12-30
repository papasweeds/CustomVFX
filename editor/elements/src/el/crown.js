'use strict';
// Isolated impact. Units are drawing points, y up, time in 24 Hz exposures.
const KEEP=require('./keep.js');
const params={size:1,arms:3,height:1,spread:1,speed:1,holes:3,ripple:1,seed:1,sub:2};
const origin={x:101,y:83.5};
const w=519,h=279,S=3,D=16;
const {sin,cos,PI,abs,exp,max,min,sqrt,hypot,atan2,ceil,floor}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x));
const mix=(a,b,u)=>a+(b-a)*u;
const ease=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const bell=x=>exp(-x*x);
function blend(x,y,k){
  const a=k-abs(x-y);
  return max(x,y)+(a>0?a*a/(4*k):0);
}
function rng(seed){
  return j=>{
    let n=(Math.imul(j,1039)+Math.round(seed*65536))|0;
    n=Math.imul(n^(n>>>16),0x21f0aaad);
    n=Math.imul(n^(n>>>15),0x735a2d97);
    return ((n^(n>>>15))>>>0)/2147483648-1;
  };
}
function scene(p,i){
  const n=rng(p.seed),nodes=[],parts=[],rings=[];
  const time=i/max(1,Math.round(p.sub));
  // Keep a constant clock through all flights. Spend the remaining
  // exposure budget on the wake, which has its own dispersion clock.
  const rate=1+.54*(p.speed-1), t=time*rate;
  const z=min(1.24,p.size**.83),H=min(1.102,z*p.height**.81);
  const W=min(1.23,z*p.spread**.86*(1+.21*n(150))),R=z**.83;
  const g=1.78*H, phase=PI*n(3),lead=n(0)>0?-1:1;
  const arms=clamp(Math.round(p.arms)+(n(5)>.63?1:0),3,5);
  const reduced=p.arms<3;
  const air=clamp(Math.round(p.holes)+Math.round(1.32*n(155)),1,5);
  const bank=n(151), surge=clamp(1+.24*n(157),.78,1.04);
  const collapse=ease(4.36,9.95,t),wash=ease(8.46,13.62,t);
  const birth=ease(-.01,1.83,t), open=1-exp(-.72*t);
  const fall=ease(3.71,14.79,t), release=ease(4.3,7.5,t);
  const roll=ease(1,4,t)*ease(12.5,5.1,t);
  const spread=1-exp(-.6*t), settle=ease(8.1,14,t);
  function parcel(id,group,x,y,a,b,angle=0,free=false){
    if(min(a,b)<.001)return null;
    const r=sqrt(a*b);
    const owner={id,group,x,y,r,angle:angle+(b>a?PI/2:0),stretch:max(a,b)/r,free};
    nodes.push(owner);
    const q={owner,k:0,lights:[],strokes:[]};parts.push(q);
    return q;
  }
  function light(q,x,y,a,b,theta){
    if(q&&min(a,b)>.015)q.lights.push({x,y,a,b,theta});
  }
  function stroke(q,fn,N=18){
    if(q)q.strokes.push(Array.from({length:N+1},(_,k)=>fn(k/N)));
  }
  // Each bridge has two material ends. Strain first narrows the waist,
  // then the unsupported ends recoil along the same curved streamline.
  function neck(a,b,src,dst,r,cut,bow){
    const strain=ease(cut-1.87,cut,t),pull=ease(cut-.16,cut+1.04,t);
    if(!a||!b||pull>=1||r<=0)return;
    const dx=dst.x-src.x,dy=dst.y-src.y,len=hypot(dx,dy)||1;
    for(const end of [0,1])stroke(end?b:a,v=>{
      const u=end?1-.51*v*(1-pull):.51*v*(1-pull),s=4*u*(1-u);
      const bend=s*bow*(1+.28*(u-.5))/len;
      return {x:src.x+dx*u-dy*bend,y:src.y+dy*u+dx*bend,
        r:r*(1-pull)*(1-strain*bell((u-.5)*3.8))*(1-.23*s)};
    },10);
  }

  // The expanding sheet has a rounded section. Its lower surface is a
  // flared bowl, the upper one is loaded by the roots of the ejecta.
  const lean=(lead*2.55+n(4)*3.3+bank*6.7)*open*(1-release);
  const width=(8.85+28.9*spread+1.48*n(2)*spread)*(1+.068*collapse-.125*settle);
  const load=(10.95+22.38*(1-exp(-.92*t)))*(1-.59*fall-.35*collapse);
  const drain=ease(14.4,10.02,t);
  const floorY=1.04-3.75*ease(0,7,t)+2.65*settle;
  const flare=ease(.08,1.83,t)*ease(7.45,4.01,t);
  const roots=[];
  for(let j=0;j<arms;j++){
    const u=2*j/(arms-1)-1;
    const side=abs(u)===1, strong=u===lead;
    const f=side?u*(.878+.042*n(23+j)+.065*release-.097*flare):u*.91+.093*n(23+j);
    const charge=side?(strong?1.24:.74):reduced?.45:1;
    const cut=(side?(strong?5.33:6.65):4.38)+.52*n(30+j);
    const lift=charge*(.87+.3*n(36+j));
    roots.push({j,u,f,side,strong,cut,lift});
  }
  function section(u){
    const edge=sqrt(max(0,1-u**6));
    let crest=-3.25+1.12*sin(8.3*u+phase+.33*t)+.82*sin(14.2*u-1.1*t+phase);
    for(const a of roots){
      const l=a.side?7.2:7.45;
      crest+=l*a.lift*bell((u-a.f)*(a.side?3.5:4.6));
    }
    const y0=floorY+birth*((5.21+3.44*roll)*u*u+7.6*u**6+.68*sin(7*u+phase+.31*t))*(1-.71*collapse)+.9*bank*u*roll
      +flare*(1.38*u*u+7.24*u**4-1.03);
    const surf=ease(3.2,6.8,t);
    const cusp=surf*(1-.68*settle)*(2.81*bell((abs(u)-.73)*12)
       +1.43*sin(16*u-.45*t+phase)+.82*cos(22*u+.27*t)-4.09);
    const lip=load+flare*(1.7-6.8*u*u)+birth*(2.8*bell((t-8.98)*.55)-3.17*bell((t-5.81)*.8))+birth*crest*(1-.84*fall)+cusp*(1-.38*collapse)
      +birth*(7.8*bank*u*(1-collapse)+collapse*(1.25*sin(21*u+phase)+.93*cos(29*u-phase))
        +release*ease(11.45,8.85,t)*(2.05*sin(16*u+phase)-2.44*bell(u*4)
          +4.09*bell((u+lead*.89)*11)));

    const mid=(lip+y0)*.5;
    const half=max(.05,(lip-y0)*.5)*mix(sqrt(max(0,1-u*u)),edge,birth);
    const notch=bell((u-lead*.782)*7.25)*ease(4.57,6.02,t)*ease(11.5,9.34,t);
    const tear=notch*6.46+birth*settle*(2.03+1.3*sin(12*u+phase+.3*t)+1.12*cos(17*u-phase));
    return {x:(lean+width*u)*W,y:mid*H,dy:((half-tear)*drain)*H};
  }
  const mid=section(0);
  const cup=parcel('basin','crown',mid.x,mid.y,width*W*drain,load*.47*H*drain);
  if(cup){
    cup.k=2.5*drain*R;
    cup.wall={width:width*W,cx:mid.x,section,phase,drain,t,birth};
    cup.holes=[];
    // Folding and thinning act on the lip itself. Local maxima slide
    // outwards as the gaps pull the remaining film apart.
    // Apertures co-move with the sheet and shear towards the ejected lip.
    for(let j=0;j<air;j++){
      const outside=j===0||j===1,sign=j%2? -lead:lead;
      const start=(j===0?1.1:j===1?4.16:j===2?4.19:3.7)+.52*n(80+j);
      const onset=ease(start,start+1.53,t),strain=ease(start,10.75,t);
      const u=sign*(outside?(j===0?.603:.49):j===2?.279:.19)+.147*n(90+j)+
        sign*(j===0?.402:.084)*strain;
      const c=section(u);
      const a=(outside?5.12:3.33)*(1+.16*n(100+j))*onset
        *(j===0?1+.47*bell((t-5.67)*.95)-.63*bell((t-3)*2.44):j===1?.87:.84);
      const b=a*(.58+.1*n(110+j)+.21*strain);
      const x=c.x,y=c.y+(.16*collapse-(outside?.04:.37))*c.dy;
      if(a>.001)cup.holes.push({x,y,a:(a+strain*2.33)*W,b:((b+strain*1.12)*(1-.47*fall))*H,
        theta:sign*(1.07-.73*strain+.29*n(120+j)),phase:phase+j*2.1});
    }
    for(let j=0;j<arms;j++){
      const u=roots[j].f*.68-.17, c=section(u),m=birth*drain*(j===0?.18:.97)*(abs(u)<.29?ease(8.9,6,t):1-.42*collapse);
      light(cup,c.x,c.y+c.dy*.62,(j===1?5.1:3.21)*m*W,2.04*m*H,
        .39-.28*u);
    }
  }
  // The small wakes start at the actual water contacts. The broad front
  // slows with distance. Surface tension draws the rear rim apart first.
  function wake(id,x,hit,scale,main=false,inner=false,plane=0){
    const age=t-hit;
    if(age<=0||hit/rate>=34)return;
    const bankWake=id.startsWith('bank');
    const life=main?(34*rate-hit-(inner?2.05:0)):min((bankWake?12.7:15.82)*rate,33*rate-hit);
    if(life<=0)return;
    // Preserve the length of the final runoff when slowing the impact.
    const remain=(life-age)/rate;
    const progress=mix(age/life,1-remain/(inner?11.7:14),main?ease(.18,.59,age/life):0);
    // Larger fronts spread their thinning over a longer interval.
    const energy=sqrt(p.ripple*R);
    const widening=ease(1,1.14,energy);
    const u=progress+(main&&!inner?.031*widening*bell((progress-.716)*9.8)*ease(1,.87,progress):0);
    const end=ease(1,.71,u);
    if(end<=0)return;
    const size=scale*p.ripple**.82*R;
    const limit=main?min(37,size):min(size,(x<0?98.5+x:69.5-x));
    const spreading=main?(inner?.52:.318):bankWake?.33:.39;
    const splash=main&&!inner?3.91*ease(0,1.08,age)*exp(-.46*age):0;
    const a=(limit*(1-exp(-age*spreading))+splash)
      *(main?.67+.33*ease(0,1.09,age):1);
    const b=main?(inner?a*.212:min(6.86,a*(.182+.033*ease(3.9,10.7,age))+.54*ease(4,1,age)))
      :min(3.58,a*.175+.37*ease(0,1,age));
    // Perspective: forward and rearward rims advance at different rates.
    const depth=main?(inner?.4-.94*ease(1,8,age):
      max(-2.16,-.158*age-.79*ease(4.1,9.4,age))+1.01*ease(2.5,0,age))
      :plane-(bankWake?.64:.88)*ease(1,10,age);
    const amp=energy*ease(-.12,main?1.13:1.41,age)
      *(main?1-.144*widening*ease(.26,.75,u):1);
    const q=parcel(id,'ripple',x,depth,a*end,b*end);
    if(q)rings.push({q,x,y:depth,a,b,amp,age,u,end,main,inner,bankWake,phase:phase+scale});
  }
  // Ballistic centre, volume-preserving elongation and a short compression
  // on contact. The same g acts on every airborne parcel in this shot.
  function drop(id,apex,peak,ax,vx,r,stretch,theta,cut,source,feed,gloss=1,contact=2){
    const hero=id==='return';
    // Integrate a smooth change from a slow apex drift to terminal
    // descent. No exposure keys. Solve contact on the very same curve.
    const linger=4.47+.44*n(151), ramp=2.45;
    function fallDistance(dt){
      if(!hero||dt<=0)return .5*g*dt*dt;
      const slow=.232*min(dt,linger)**2;
      const v=2*.232*linger;
      const a=max(0,dt-linger),u=clamp(a/ramp);
      const acc=ramp*u**3*(1-.5*u)+max(0,a-ramp);
      return (slow+v*a+(15.91/surge-v)*acc)*H*surge;
    }
    let hit=apex+sqrt(2*(peak-contact)/g);
    if(hero){
      let lo=0,hi=15;
      for(let j=0;j<32;j++){
        const mid=(lo+hi)/2;
        if(fallDistance(mid)<peak-contact)lo=mid;else hi=mid;
      }
      hit=apex+(lo+hi)/2;
    }
    const dt=t-apex, touch=ease(hit-.38,hit+1.05,t);
    const impact=t-hit;
    const travel=dt-max(0,impact+.36)**2/1.44+max(0,impact-.36)**2/1.44;
    const x=mix(source.x,ax+vx*travel,feed);
    const y=mix(source.y,peak-fallDistance(travel),feed)
      + (id.startsWith('head')?H*5.1*bell((t-1.83)*.81)*ease(cut,cut-1.52,t):0);
    const melt=ease(hit+1.05,hit-.16,t);
    const a=r*stretch*melt*(1-.69*touch),b=r/stretch*melt*(1+.82*touch);
    const angle=theta*(1-touch)+PI/2*touch;
    const q=parcel(id,'drops',x,y,a,b,angle,t>=cut);
    if(q){
      q.oval={x,y,a,b,theta:angle,phase:phase+peak*.17+.28*t,pear:hero?ease(12,16,t)*(1-touch):0};
      q.k=min(3.53*R,r*.54)*ease(cut+.1,cut-1.53,t);
      const phi=q.oval.theta,c=cos(phi),s=sin(phi);
      const ry=hypot(s*a,c*b),rx=hypot(c*a,s*b);
      const strength=gloss*ease(1.15,3.36,r);
      light(q,x-.17*rx-.29*c*s*(a*a-b*b)/ry,y+.43*ry,
        .55*rx*strength,.282*ry*strength,.31+.31*sin(2*phi));
    }
    return {q,x,y,hit,land:ax+vx*(hit-apex)};
  }
  // Differential loading along the fan gives the windward shoulder a
  // second bead. Its pressure impulse is shorter than the main arm's.
  let wakes=0;
  for(const {j,u,f,side,strong,cut,lift} of roots){
    const a=section(f);
    // Short hooked remainder of a recoiling neck. The flat deposits
    // below it are loaded at slightly different instants.
    if(side&&cup){
      const curl=ease(cut-1.42,cut+.48,t)*ease(cut+4.67,cut+1.14,t);
      const lip=section(u*(strong?.625:.833));
      const reach=strong?11.25:9.68;
      // A last convex fold rides the leeward hole as its lower edge
      // opens. It drains sideways before the bank hits the surface.
      if(!strong){
        const arch=ease(6.83,8.79,t)*ease(13.28,10.24,t);
        const anchor=section(u*.52);
        if(arch)stroke(cup,v=>({
          x:anchor.x+u*arch*W*(16*v-1.55*v**4),
          y:anchor.y+H*arch*(1.27+5.27*sin(PI*v)-2.37*v**3),
          r:arch*R*(.46+1.89*(1-v)+.51*bell((v-.8)*7))
        }));
      }
      if(curl)stroke(cup,v=>({
        x:lip.x+u*curl*W*(reach*v-1.13*v**4),
        y:lip.y+lip.dy*.58+curl*H*((strong?8.2:11.2)*v*v+1.36*sin(1.5*PI*v)),
        r:curl*R*(.35+2.95*(1-v)**1.3+.89*bell((v-.84)*5))
      }),14);
      for(let j=0;j<2;j++){
        const delay=.62*n(230+2*j+u);
        const gather=ease(7.63,10.2,t-delay)*ease(14.86,11.77,t-delay);
        const contact=section(u*(.51+.289*j));
        const x=contact.x,y=mix(contact.y,2.28*H,wash);
        const b=R*gather*(3.19-.17*j);
        if(gather)stroke(cup,v=>({
          x:x+W*(v-.5)*gather*(13.88-1.19*j)+u*gather*(3.32+2.95*j)*W,
          y:y+gather*(.55*sin(5.92*v+u)+1.81*bell((v-.69)*6)),
          r:b*(.18+.66*sin(PI*v)+.51*bell((v-.77)*7))
        }),16);
        light(cup,x+(2.4+u*(3.32+2.95*j))*W*gather,y+.99*b,.74*b,.32*b,.11);
      }
    }
    const src={x:a.x,y:a.y+.54*max(0,a.dy)};
    const reach=ease(1.01,1.15,W);
    const jetRoot={x:f*W*(14+width*.11+7.65*reach),y:(side?19.7+3.22*reach:15.1+2.65*reach)*H};
    const dir=side?u:Math.sign(u||1);
    const offset=side?(strong?52.98:36.96):u*33;
    const apex=(side?(strong?5.49:6.91):4.65)+.38*n(41+j)+u*.97*n(155);
    const peak=H*((side?(strong?39.15:33.15):reduced?34.4:43.7)+5.36*n(50+j)+u*7.45*bank);
    const ax=clamp(W*((side?dir:1)*offset+(side?4.92:3.11)*n(60+j)),-63,46);
    const run=dir*(side?(strong?4.34:1.05):.17+abs(u)*1.2)*(1+.25*n(67+j))*W;
    const hit=apex+sqrt(2*peak/g);
    const vx=clamp(run,(-78.2-ax)/(hit-apex),(51-ax)/(hit-apex));
    const r0=(side?(strong?7.69:5.81):reduced?4.2:7.35)*R*(1+.205*n(75+j)+u*.14*n(150))*sqrt(3/arms);
    const shed=ease(4.88,hit-.16,t);
    const r=r0*ease(0,1.32,t)*(.65+.35*ease(1.8,4.47,t))*(side?1-.11*flare:1)*(1-.653*shed);
    const central=!side&&abs(u)<.12;
    const arc=central?PI/2:side?dir*(.45+.31*lift-.28*shed+(strong?0:.35*release)):1.33+.25*n(74+j);
    const dropTime=side?1:1-ease(7.68,10.51,t);
    const fan=side?1-(1-clamp(t/(4.23+.71*reach)))**(2.29-.25*reach):ease(-.35,2.69+.28*reach,t);
    const d=drop('head'+j,apex,peak,ax,vx,r*dropTime,1.14-.07*roll+(side?.24*flare:0)+(central?.32*ease(7.2,9.36,t):0),arc,cut,{...jetRoot,y:jetRoot.y+(side?2.1:0)*H},fan);
    if(side&&d.q&&cup&&t<cut+1.15){
      // Fan the sheet into each arm along its diagonal. The attached
      // section tapers towards the moving load at the end of the arm.
      const root=section(f*.81),strain=ease(cut-2.03,cut,t);
      const heel={x:root.x,y:root.y+.49*root.dy};
      const recoil=ease(cut-.25,cut+1.15,t);
      const radius=R*birth*(strong?5.94:4.97)*min(1,lift+.44);
      for(const end of [0,1])stroke(end?d.q:cup,v=>{
        const l=.51*v*(1-recoil),u=end?1-l:l;
        const bend=4*u*(1-u);
        return {x:mix(heel.x,d.x,u)+dir*W*bend*.97,
          y:mix(heel.y,d.y,u)-H*bend*1.16,
          r:radius*(1-recoil)*(1.23-.51*u)*(1-strain*bell((u-.5)*4.5))};
      });
    }else if(!side)neck(cup,d.q,src,d,(6.36+.94*flare)*R*birth*min(1,lift+.24),cut,.83*dir);
    if(side){
      wake('wake'+j,d.land,d.hit-(strong?1.45:1.68),strong?15.87:10.37,false,false,strong?2.83:2.26);
      wakes++;
    }
    if(strong&&arms<=4&&n(10)<.47){
      const cutB=cut+.83,apexB=apex+1.38;
      const q=drop('shoulder',apexB,peak*.71,ax*.79,vx*.648,r0*.724*ease(1.34,4.59,t)*(1-.625*shed),
        1.14,arc+.11,cutB,src,ease(2.1,4.75,t),.87);
      neck(cup,q.q,src,q,2.65*R*birth,cutB,-dir);
      // The outside strip of the torn sheet trails the shoulder.
      const tail=ease(4.47,6.5,t)*ease(10.46,8.27,t);
      if(tail)stroke(q.q,v=>({x:q.x-dir*W*tail*(4.86*v-2.57*v**3),
        y:q.y-H*tail*9.53*v,r:tail*R*(.33+3.32*(1-v)**1.23)}));
      if(wakes<3){wake('shoulderWake',q.land,q.hit+.24,7.81,false,false,1.94);wakes++}
    }
  }

  // The inward flow after collapse drives a tapered return jet.
  const kick=ease(4.96,9.42,t), sink=ease(18.54,9.4,t);
  const life=kick*sqrt(sink), base=R*life*(7.45+2.76*bell((t-8.66)*.58)+2.36*bell((t-15.6)*.68));
  const length=H*surge*kick*(42.7*exp(-.169*max(0,t-9.48))+2.2)*sqrt(sink);
  const tilt=4.5*n(4)+1.2*n(2);
  const stem=parcel('jet','column',tilt*.32*W*life,length*.32,base,length*.5);
  const point=u=>({x:W*life*(tilt*u+.8*sin(6*u+.53*t)*u),
    y:base*.53+length*u,r:base*(.062+.92*(1-u)**1.47+.034*sin(8*u)
      +.155*bell((u-.64+.15*(t-9))*8.2)*bell((t-8.94)*1.33))});
  const tip=point(1);
  if(stem){
    stem.k=3.52*life;
    stroke(stem,point,30);
    const shine=ease(7.39,10.55,t);
    const mid=.45-.167*shine;
    const m=point(mid);
    light(stem,m.x-.41*m.r,m.y,length*.19*shine,1.37*life*R*shine,1.363-tilt*.022);
  }
  const apex=11.26+.24*n(9),peak=min(72,H*surge*(64.56+2.37*n(4))),cut=9.57+.34*n(11);
  const capR=R*(6.57+.49*n(12));
  const radius=capR*ease(5.54,8.18,t)*(1-.055*ease(11,15,t)-.445*ease(15.29,20.36,t));
  const aspect=1.04+.453*bell((t-8.34)*.96)+.204*bell((t-10.04)*.9)+.169*ease(14,17,t);
  const jet=drop('return',apex,peak,tilt*W,(.22+.84*n(2))*W,radius,aspect,
    mix(1.42+.16*sin(.74*t+phase),PI/2,ease(10,13,t)),cut,{x:0,y:24.7*H*surge},ease(4.79,8.76,t));
  const feedWidth=1.05*R*ease(5.54,6.19,t)*ease(7.88,6.12,t);
  neck(stem,jet.q,point(.79),jet,life*(1.07+1.37*ease(9.41,7.28,t))+feedWidth,cut,.45);
  // The pinching neck releases two smaller drops in succession.
  const beadR=1.96*R*ease(cut-.63,cut+.65,t)*ease(cut+10.4,cut+5.06,t);
  const bead=drop('neck',apex+.6,peak-13.31*H,tilt*W+.93*W,.19*W,
    beadR,1.31,1.53,cut+.26,tip,ease(cut-1.11,cut+.36,t),.71);
  neck(stem,bead.q,point(.89),bead,.93*life,cut+.26,-.37);
  const split=cut+1.54,tailR=1.85*R*ease(split-1.35,split+.58,t)*ease(20.14,14.78,t);
  const trail=drop('trail',apex+.35,peak-28.52*H,tilt*W+.27*W,.13*W,
    tailR,1.32,1.59,split,tip,ease(split-1.22,split+1.1,t),.42);
  neck(stem,trail.q,point(.93),trail,life*1.19,split,.16);
  // The last two folds fall onto different planes of the water.
  for(const side of [-1,1]){
    const near=side===lead;
    const at=side*W*(near?34.86:24.79);
    wake('bank'+side,at,12.57+.3*n(237+side)+(near?0:.26),near?14.51:12.88,
      false,false,near?-1.88:2.23);
  }
  wake('outer',jet.land+.80*W,jet.hit-.56,34.59,true);
  wake('inner',jet.land+.80*W,jet.hit+1.25,15.62,true,true);
  return {nodes,parts,rings};
}
const blank=()=>new Float32Array(w*h).fill(-D);
const X=j=>(j+.5)/S-origin.x,Y=i=>origin.y-(i+.5)/S;
function box(x,y,a,b,pad=6){
  const x0=max(0,floor((origin.x+x-a-pad)*S)),x1=min(w,ceil((origin.x+x+a+pad)*S));
  const y0=max(0,floor((origin.y-y-b-pad)*S)),y1=min(h,ceil((origin.y-y+b+pad)*S));
  return {x0,x1,y0,y1};
}
function ellipse(f,q,mode=0){
  const {x,y,a,b,theta,phase}=q,c=cos(theta),s=sin(theta);
  const {x0,x1,y0,y1}=box(x,y,hypot(a*c,b*s),hypot(a*s,b*c));
  for(let i=y0;i<y1;i++){
    const dy=Y(i)-y;
    for(let j=x0,k=i*w+j;j<x1;j++,k++){
      const dx=X(j)-x,u=(dx*c+dy*s)/a,v=(dy*c-dx*s)/b/(1-(q.pear||0)*.21*clamp(u,-1,1));
      const m=sqrt(u*u+v*v),d=m/max(.00001,sqrt((u/a)**2+(v/b)**2));
      let r=(1-m)*max(min(a,b),d);
      if(phase!==undefined&&m>.24&&m<1.69){
        const phi=atan2(v,u);
        r+=min(a,b)*(mode<0?.106:.056)*(1-.86*(q.pear||0))*(.74*sin(3*phi+phase)+.37*sin(5*phi-phase))
          *ease(.24,.81,m)*ease(1.69,1.13,m);
      }
      if(mode<0)f[k]=-blend(-f[k],r*S,min(3,min(a,b)*S));
      else f[k]=max(f[k],r*S);
    }
  }
}
// Analytic envelope of the linearly interpolated radii, as in wave.
function sweep(arr,points){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,len=hypot(dx,dy);
    if(len<1e-7)continue;
    const ux=dx/len,uy=dy/len,slope=(b.r-a.r)/len;
    const factor=slope/sqrt(max(1e-9,1-slope*slope));
    const r=max(a.r,b.r);
    const {x0,x1,y0,y1}=box(a.x+dx/2,a.y+dy/2,abs(dx)/2+r,abs(dy)/2+r);
    for(let y=y0;y<y1;y++){
      const v=Y(y)-a.y;
      for(let x=x0,j=y*w+x0;x<x1;x++,j++){
        const u=X(x)-a.x,along=ux*u+uy*v,perp=uy*u-ux*v;
        const f=slope>=1?len:slope<=-1?0:clamp(along+abs(perp)*factor,0,len);
        const d=S*(a.r+f*slope-sqrt((along-f)**2+perp*perp));
        if(d>arr[j])arr[j]=d;
      }
    }
  }
}
function wall(arr,q){
  const {section,cx,width}=q.wall;
  // Sample neighbouring chords of the continuous water sheet, retaining
  // the shortest distance to either lip. Crossed lips leave dry patches.
  const N=160;
  for(const sign of [-1,1]){
    let prev;
    for(let j=0;j<=N;j++){
      const p=section(-cos(PI*j/N)),y=p.y+sign*p.dy;
      const pt={x:p.x,y,r:0};
      if(prev)sweep(arr,[prev,pt]);
      prev=pt;
    }
  }
  for(let x=0;x<w;x++){
    const u=(X(x)-cx)/width;
    if(abs(u)>=1)continue;
    const c=section(u);
    for(let y=0,k=x;y<h;y++,k+=w)if(abs(Y(y)-c.y)<c.dy)arr[k]=-arr[k];
  }
}
function ring(f,r){
  const {a,b,x,y,amp,phase,u,end,main,inner,age}=r;
  const {x0,x1,y0,y1}=box(x,y,a,b,10);
  for(let i=y0;i<y1;i++){
    const dy=(Y(i)-y)/b;
    for(let j=x0,k=i*w+j;j<x1;j++,k++){
      const dx=(X(j)-x)/a;
      const m=sqrt(dx*dx+dy*dy),s=dy/max(.001,m),c=dx/max(.001,m);
      const phi=atan2(dy,dx);
      const wave=.086*sin(3*phi+phase)+.07*cos(5*phi-phase+.28*age);
      const back=ease(-.21,.96,s+.27*sin(5*phi+phase));
      const front=ease(.53,.99,-s+.08*cos(3*phi-phase));
      const normal=1/sqrt(s*s+c*c*(b/a)**2+.001);
      // Both boundaries travel outwards. The outward front outruns
      // the inner edge during the first, filled contact impression.
      const depth=(1-m)*b;
      let width;
      if(main){
        const sides=ease(.48,1,abs(c));
        const opening=inner?ease(1.46,4.13,age):ease(1.47,3.88,age);
        const line=inner?1.86-.29*s+wave:2.41-.48*s-.91*sides+wave;
        // Tension retracts the inside edge. First the rear opens,
        // then the forward arc breaks off-centre into unequal pieces.
        const rift=ease(.33,1.17,-s+.104*c+.087*sin(4*phi+phase));
        const seam=rift*ease(.507,.896,u)*(inner?1.86:3.18);
        const decay=ease(.51,.961,u);
        const top=ease(.12,.97,s+.201*sin(5*phi+phase));
        const shoulder=bell((s+.17)*2.9);
        const loss=amp*(top*ease(.226,.704,u)*2.62
          +ease(.33,.87,u)*(.51+wave)+seam
          +decay*(.56+.024*c+.108*cos(4*phi+phase)-.19*shoulder-.24*bell((s+.59)*4.2))
          +ease(.783,1,u)*(.676+.075*s-.044*c)
          +.51*ease(.906,1,u));
        width=mix(b+.18,line*amp,opening)-loss;
      }else{
        const fold=r.bankWake;
        const tear=ease(.18,.78,u);
        const gaps=.5+.5*cos(4*phi+phase+.41*sin(3*phi));
        const outer=!fold&&r.q.owner.id!=='shoulderWake';
        const lower=fold?front*2.03:outer?.03:front*1.33;
        const erode=(back*ease(.112,.559,u)*1.36
          +tear*(.22+.53*gaps+lower)+ease(.414,.938,u)*(.68+.17*front)
          +ease(.72,1,u)*.82);
        const line=amp*(1.48-.19*s+wave-.18*u-.3*c**4
           +(outer?.174:0)-erode);
        width=min(b*1.03,line);
      }
      let v=min(depth,width-depth)*min(4.5,normal);
      // Reflection from the leading drop has a second, shallow crest.
      if(!main&&!r.bankWake&&a>0){
        const crest=amp*(ease(2.21,4.91,age)*(.42+.093*cos(3*phi+phase))
          -.61*ease(.52,.93,u)-.48*back);
        const band=crest-abs((m-.416)*b);
        v=max(v,band*min(2.48,normal));
      }
      f[k]=max(f[k],v*S);
    }
  }
}
function sealSpecks(field,w,h,water=false){
  const seen=new Uint8Array(w*h),q=new Int32Array(w*h);
  for(let i=w+1;i<field.length-w;i++){
    const wet=field[i]>0;
    if(seen[i]||wet===(field[i-1]>0)||wet===(field[i-w]>0))continue;
    const threshold=wet?10:26;
    let n=1,keep=false,core=!water||!wet;
    q[0]=i;seen[i]=1;
    for(let k=0;k<n&&!keep;k++){
      const j=q[k];
      if(!core&&field[j]>=1.5)core=true;
      if(n>=threshold&&core){keep=true;break}
      if(j<w||j>=field.length-w||j%w===0||j%w===w-1){keep=true;break}
      for(const v of [j-1,j+1,j-w,j+w]){
        if((field[v]>0)!==wet)continue;
        if(seen[v]===2){keep=true;break}
        if(!seen[v]){seen[v]=1;q[n++]=v}
      }
    }
    for(let k=0;k<n;k++){
      seen[q[k]]=2;
      if(!keep)field[q[k]]=wet?-1:1;
    }
  }
}
// Reinitialise the distance band from subpixel zero crossings by upwind sweeps.
function distance(field,w,h){
  // Values are cut at 16, so only the box around the shape can change.
  let X0=w,X1=-1,Y0=h,Y1=-1;
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++)if(field[k]>0){
    if(x<X0)X0=x;
    if(x>X1)X1=x;
    if(y<Y0)Y0=y;
    Y1=y;
  }
  const dist=new Float32Array(w*h).fill(16);
  if(X1>=0){
    X0=max(0,X0-18);X1=min(w-1,X1+18);Y0=max(1,Y0-18);Y1=min(h-2,Y1+18);
    for(let y=Y0;y<=Y1;y++)for(let i=y*w+max(1,X0),z=y*w+min(w-2,X1);i<=z;i++){
      const a=field[i];
      if(a>5||a<-5)continue;
      const wet=a>0,l=field[i-1],r=field[i+1],u=field[i-w],d=field[i+w];
      const x=wet?(l<r?l:r):(l>r?l:r),v=wet?(u<d?u:d):(u>d?u:d);
      const dx=(x>0)!==wet?a-x:0,dy=(v>0)!==wet?a-v:0;
      if(dx||dy)dist[i]=(a<0?-a:a)/sqrt(dx*dx+dy*dy);
    }
    for(const dir of [1,-1,1,-1])for(let r=dir===1?Y0:Y1;r>=Y0&&r<=Y1;r+=dir){
      const a=r*w+(dir===1?X0:X1),z=r*w+(dir===1?X1:X0)+dir;
      let side=16;
      for(let j=a;j!==z;j+=dir){
        const x=side,y=dist[j-dir*w],m=x<y?x:y,c=side=dist[j];
        if(m>=c)continue;
        const d=x-y,v=d>=1||d<=-1?m+1:.5*(x+y+sqrt(2-d*d));
        if(v<c)side=dist[j]=v;
      }
    }
  }
  for(let i=0;i<dist.length;i++)field[i]=field[i]>0?dist[i]:-dist[i];
}
const cached=KEEP.keep(80,w*h,w);
const build=(options,i)=>cached(options,i,()=>drawing({...params,...options},i));
function drawing(p,i){
  const {parts,nodes,rings}=scene(p,i);
  const body=blank(),shadow=blank(),highlight=blank(),best=blank(),ripple=blank();
  for(const q of parts){
    if(q.owner.group==='ripple')continue;
    const arr=q.arr=blank(),K=q.k*S;
    if(q.wall)wall(arr,q);
    if(q.oval)ellipse(arr,q.oval);
    if(q.wall){
      const extensions=blank();
      for(const stroke of q.strokes)sweep(extensions,stroke);
      const k=S*(.89+2.14*ease(7.42,4.37,q.wall.t))*q.wall.drain*q.wall.birth;
      for(let j=0;j<arr.length;j++)if(extensions[j]>-D)
        arr[j]=blend(arr[j],extensions[j],k);
    }else for(const stroke of q.strokes)sweep(arr,stroke);
    if(q.holes)for(const hole of q.holes)ellipse(arr,hole,-1);
    for(const glow of q.lights)ellipse(highlight,glow);
    const {x,y,r}=q.owner;
    for(let j=0;j<arr.length;j++){
      const v=arr[j];
      if(v<=-D)continue;
      body[j]=blend(body[j],v,K);
      best[j]=max(best[j],v);
      if(v<=0)continue;
      const dx=X(j%w)-x,dy=Y(floor(j/w))-y;
      let shade;
      if(q.wall){
        const {t,birth,phase}=q.wall;
        shade=1.43-dy+.12*y+2.13*sin(.32*dx+phase+t*.46)-6.7*bell((dx-3.4)/7)+1.42*cos(.48*dx+.34*t);
        shade=min(shade,5*birth-.9);
      }else if(q.oval){
        shade=min(-dy+.14*dx+.088*r*sin(4*dx/r+q.oval.phase)-.02*r,
            1.19*r+dy-.29*dx*dx/r,r-1.64);
      }else shade=-dy+.5*dx-r*.43;
      shadow[j]=max(shadow[j],min(v-3*clamp(.14*r,.41,1.68),shade*S));
    }
  }
  if(parts.some(q=>q.arr)){
    sealSpecks(body,w,h,true);
    distance(body,w,h);
    for(let j=0;j<body.length;j++){
      highlight[j]=min(body[j]-1.27,highlight[j]);
      shadow[j]=min(body[j]-1.37,shadow[j],-highlight[j]);
    }
    sealSpecks(highlight,w,h);
    sealSpecks(shadow,w,h);
    distance(highlight,w,h);
    distance(shadow,w,h);
  }
  for(const r of rings){
    r.q.arr=blank();
    ring(r.q.arr,r);
    for(let j=0;j<ripple.length;j++)ripple[j]=max(ripple[j],r.q.arr[j]);
  }
  const water=body.slice(),glow=highlight.slice();
  if(rings.length){
    sealSpecks(ripple,w,h);
    distance(ripple,w,h);
    for(let j=0;j<body.length;j++){
      body[j]=max(water[j],ripple[j]);
      highlight[j]=max(glow[j],min(ripple[j]-1.15,-water[j]));
    }
  }
  for(const q of parts)if(q.arr&&q.owner.group!=='ripple')q.arr=KEEP.crop(q.arr,w,-D);
  return {nodes,parts,body,shadow,highlight,best,water,glow,ripple};
}
function field(p,i){
  const {body,shadow,highlight}=build(p,i);
  return {w,h,body:body.slice(),shadow:shadow.slice(),highlight:highlight.slice()};
}
// Each water sample has a nearest owner. Retain a common band on both
// sides of a joint. The nearest field always attains the exact maximum.
function select(p,i,test){
  const F=build(p,i),body=blank(),highlight=blank(),shadow=blank();
  const selected=F.parts.filter(q=>test(q.owner));
  for(const q of selected){
    const arr=q.arr.d?KEEP.open(q.arr,w*h,w,-D):q.arr;
    if(q.owner.group==='ripple'){
      const other=F.parts.filter(a=>a!==q&&a.owner.group==='ripple');
      for(let j=0;j<body.length;j++){
        let diff=0;
        for(const r of other)diff=max(diff,r.arr[j]-q.arr[j]);
        body[j]=max(body[j],F.ripple[j]-diff);
        highlight[j]=max(-D,body[j]-1.15);
      }
    }else for(let j=0;j<body.length;j++){
      const gap=F.best[j]-arr[j];
      const v=max(-D,F.water[j]-max(0,gap-1.52));
      body[j]=max(body[j],v);
      highlight[j]=max(highlight[j],min(v,F.glow[j]));
      shadow[j]=max(shadow[j],min(v,F.shadow[j]));
    }
  }
  return {w,h,body,shadow,highlight};
}
function fieldGroup(p,i,g){return select(p,i,b=>b.group===g&&!b.free)}
function fieldMass(p,i,id){return select(p,i,b=>b.id===id)}
function masses(p,i){return build(p,i).nodes.map(m=>({...m}))}
/* the rig needs only the size and the number of drawings */
function frames(p=params){return Array.from({length:34*max(1,Math.round(p.sub??params.sub))},()=>({w,h}))}
// One frame alone, without the pieces and their history: enough for a draft.
const solo=(p,i)=>field(p,i);
module.exports={params,origin,frames,solo,field,fieldGroup,fieldMass,masses};

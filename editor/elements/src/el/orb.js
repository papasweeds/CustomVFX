'use strict';

// Orb · one new breakdown per exposure (24 Hz). Coordinates in the generator
// are screen points relative to the shell centre. Only project() flips Y.
const origin={x:60,y:62};
const params={size:1,thickness:1,jag:1,chords:1,gaps:1,aspect:1,dark:1,loop:0,seed:14575};
const S=3,w=357,h=372,N=w*h,PI=Math.PI,TAU=2*PI;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const pt=(x,y)=>({x,y});
const along=(a,b,t)=>pt(mix(a.x,b.x,t),mix(a.y,b.y,t));
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const polar=(a,r)=>pt(r*Math.cos(a),r*Math.sin(a));
const offset=(a,dx,dy)=>pt(a.x+dx,a.y+dy);
const bell=(x,span)=>Math.exp(-(x*x)/(span*span));
function stream(seed,salt){
  let s=(Math.imul(Math.round(seed),1597334677)^Math.imul(salt,3812015801))>>>0;
  return (a=0,b=1)=>{
    s=(s+0x9e3779b9)>>>0;
    let v=Math.imul(s^(s>>>16),0x21f0aaad);
    v=Math.imul(v^(v>>>15),0x735a2d97);
    return mix(a,b,((v^(v>>>15))>>>0)/4294967296);
  };
}

// Saturate positive size travel near the limits of this fixed canvas.
// Project the paths before sweeping: aspect cannot scale a line width.
function collect(p,i){
  const objects=[];
  const grow=v=>v<=1?v:1+.109*Math.tanh((v-1)/.18);
  const sx=grow(p.size)*Math.min(1,1/p.aspect);
  const sy=grow(p.size)*Math.min(1,p.aspect);
  function limit(x,edge){
    const d=Math.abs(x)-edge;
    return d<=0?x:Math.sign(x)*(edge+4.3*Math.tanh(d/4.3));
  }
  const project=q=>pt(limit(q.x*sx,50),-limit(q.y*sy,53));
  function part(group,free=false){
    // No material correspondence across new breakdowns, including at wrap.
    const id=group+'.'+i+'.'+objects.length;
    const lines=[];
    const o={id,group,free,lines};
    objects.push(o);
    const radius=r=>Math.max(.246,p.thickness*r);
    function wire(a,b,r,s){
      const A=project(a),B=project(b);
      if(dist(A,B)>1e-6)lines.push({a:A,b:B,r:radius(r),s:radius(s)});
    }
    return wire;
  }
  return {objects,part};
}

// Vary current along unequal spans. A folded lip is broad on the incoming
// side and sheds a short blade in the old direction as the path turns.
function stroke(line,nodes,rand,rough,round=0){
  if(round){
    // Ease the inside of the fold, preserving a short tangent at each lip.
    const smooth=[nodes[0]];
    for(let j=1;j<nodes.length-1;j++){
      const a=nodes[j-1],v=nodes[j],b=nodes[j+1];
      const da=dist(a,v),db=dist(v,b);
      const radius=Math.min(da*.44,db*.44,round*rand(.48,1.26));
      if(radius<.28||rand()<.14){smooth.push(v);continue}
      const l=along(v,a,radius/da),r=along(v,b,radius/db);
      for(let k=0;k<=4;k++){
        const t=k/4;
        smooth.push(knot(along(along(l,v,t),along(v,r,t),t),
          v.r+(a.r-v.r)*radius/da*(1-t)**2+(b.r-v.r)*radius/db*t*t));
      }
    }
    smooth.push(nodes.at(-1));
    nodes=smooth;
  }
  for(let j=1;j<nodes.length;j++){
    const a=nodes[j-1],b=nodes[j],d=dist(a,b);
    if(d<.001)continue;
    const n=Math.ceil(d/rand(3.1,5.2));
    const normal=rough*Math.min(1,d/7)/d;
    let v=a,r=a.r;
    for(let k=1;k<=n;k++){
      const t=k/n, dy=k===n?0:normal*rand(-1,1);
      const q=offset(along(a,b,t),(a.y-b.y)*dy,(b.x-a.x)*dy);
      const s=mix(a.r,b.r,t)*(k===n?1:rand(.77,1.13));
      line(v,q,r,s); v=q;r=s;
    }
  }
}
const knot=(q,r)=>({...q,r});
function lip(line,a,b,r,len){
  const end=along(a,b,1+len/Math.max(.01,dist(a,b)));
  line(b,end,r,0);
}
function flake(c,q,a,length,r,bend=0){
  const v=polar(a,length),d=polar(a+PI/2,bend);
  const line=c.part('scraps',true);
  const mid=offset(q,d.x,d.y);
  line(offset(q,-.58*v.x,-.58*v.y),mid,0,r);
  line(mid,offset(q,.42*v.x,.42*v.y),r,0);
}

// The cold shell has only broad deviations. At breakdown the shorter
// conducting paths cut inside, leaving quiet stretches between folds.
function shell(p,i,load){
  const rand=stream(p.seed,13);
  const spin=rand(-.42,.42)+i*rand(.38,.7);
  const swell=rand(.86,1.12);
  const cooling=!p.loop&&i>6;
  const radius=cooling?47.45:51.1-5.5*load+1.1*Math.cos(i*1.7-2.8);
  const ox=cooling?3.6:1.82+1.25*load,oy=cooling?1.84:1.2-.26*load;
  function at(a,d=0){
    const wave=Math.sin(3*a+spin)*1.1+.63*Math.cos(5*a-1.8*spin);
    const sag=cooling?.58*Math.cos(3*a+spin):
      load*(1.78*Math.cos(2*a+spin)+1.26*Math.cos(6*a+spin));
    const dent=(cooling?2.95:2.64+load*2)*Math.max(0,Math.cos(a-3.94))**7;
    const v=polar(a,radius-dent+swell*(wave+sag)*p.jag+d);
    return offset(v,ox,oy);
  }
  return at;
}

// Unequal lengths and insulating gaps share the available circumference.
// Concentrate fractures around the poles as the charge rises.
function phaseShift(p){
  return (Math.round(p.seed)-14575)*PI*(3-Math.sqrt(5))%TAU;
}
function sectors(p,load,heat,rand){
  const cold=heat<.12;
  const n=cold?4+Math.floor(load*2+rand(0,.55)):Math.floor(rand(6,9)+heat);
  let start=cold?rand(-.91,-.47)+load*rand(-1.35,1.35):rand(0,TAU);
  start+=phaseShift(p);
  const runs=Array.from({length:n},()=>rand(cold?.76:.44,1.44));
  const total=runs.reduce((a,b)=>a+b);
  const arcs=[];
  for(let j=0;j<n;j++){
    const span=runs[j]/total*TAU;
    const pole=Math.abs(Math.sin(start));
    const gap=cold?rand(.19,.46)*(1-.54*load):rand(.058,.17)+pole**5*rand(.12,.48);
    arcs.push({a:start,b:start+span,gap:span*clamp(gap*p.gaps**1.72,.033,.74)});
    start+=span;
  }
  return arcs.map(({a,b,gap},j)=>[a+gap*.5,b-Math.min((b-a)*.4,arcs[(j+1)%n].gap*.5)]);
}

function surface(c,p,i,load,heat,at){
  const rand=stream(p.seed,117+i*71);
  const arcs=sectors(p,load,heat,rand);
  const cold=heat<.12;
  const width=.85+.4*load,swing=.64;
  for(let j=0;j<arcs.length;j++){
    const [a,b]=arcs[j],len=(b-a)*50;
    const rng=stream(p.seed,503+i*97+j);
    const bias=rng(.16,.85), pole=Math.abs(Math.sin((a+b)*.5));
    const current=width*rng(.88,1.19)*(cold?.70+.82*pole**3:1);
    const line=c.part('ring');
    const nodes=[];
    function append(u,h,r){
      nodes.push(knot(at(a+u/50,h*p.jag),r));
    }
    // Long spans cool first. A knot near one end carries the peak.
    const hot=u=>{
      const t=u/len;
      const v=clamp(t<bias?t/bias:(1-t)/(1-bias));
      return current*(.36+.73*Math.sin(v*PI/2)**2)*clamp(Math.min(u,len-u)/5)**.72;
    };
    let last=0;
    const rise=rng(-1,1)*swing;
    append(0,rise,0);
    function run(to,final){
      let u=last;
      while(to-u>5){
        const step=rng(4,15)*(cold?.72:1);
        if(to-u<step+2.3)break;
        u+=step;
        const h=rng(-1,1)*swing;
        append(u,h,hot(u)*rng(.55,1.34));
      }
      append(to,rng(-1,1)*swing,final?0:hot(to));
    }
    run(len,true);
    stroke(line,nodes,rng,p.jag*(cold?.38:1.03),cold?2.45:2.73);
    const gap=(arcs[(j+1)%arcs.length][0]+(j===arcs.length-1?TAU:0)-b)*50;
    if(gap>4.9&&rng()<.91){
      const a=b+Math.min(gap*.43,rng(2.6,5.2))/50;
      flake(c,at(a,rng(-.7,.7)),a+PI/2+rng(-.23,.23),rng(1.72,3.7),rng(.51,.84));
      if(gap>12&&(!cold||j%3===1))flake(c,at(a+.113,rng(-1,1)),a+PI/2,rng(1.4,3.2),.61);
    }
  }
}

// The seed sets the direction of the entire electrode pair. A golden
// angle increment separates neighbouring seeds. Reference orientation
// is measured in screen coordinates before perspective projection.
function oriented(c,p,i,polesOnly=false){
  const r=stream(p.seed,105), end=r()<.5?-1:1, side=r()<.5?-1:1;
  const bend=r(.53,1.47), drift=r();
  const axis=phaseShift(p);
  const current=stream(p.seed,896+37*i);
  const turn=axis+(polesOnly?0:current(-.085,.085)*(i===9?.19:1));
  const ct=Math.cos(turn),st=Math.sin(turn),u=Math.cos(.44),v=Math.sin(.44);
  const pull=drift*current(6,16),cross=current(-4.4,4.4);
  function transform(q){
    let x=q.x,y=q.y;
    if(!polesOnly){
      let a=x*u+y*v,b=y*u-x*v;
      // Move the elbow along the conductor, without moving both ends.
      const t=clamp((a+53)/106);
      a=end*(a+pull*(1-t)**2);
      b=side*(b*bend+cross*Math.sin(PI*t)+pull*.55*bell(t-.23,.18));
      x=a*u-b*v;y=a*v+b*u;
    }
    return pt(ct*x-st*y,st*x+ct*y);
  }
  return {part(group,free){
    const wire=c.part(group,free);
    return (a,b,r,s)=>wire(transform(a),transform(b),r,s);
  }};
}

// Thin spans drain into a shoulder before a sharp turn. The pointed
// extension follows the incoming current beyond the outer corner.
// Keep the inside of a return open by tapering the adjacent leg.
function liveWire(wire,path,rand,needles){
  const hot=[];
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j],d=dist(a,b);
    if(d<.01)continue;
    if(d>5.6){
      const t=rand(.31,.69);
      const waist=clamp(mix(a.r,b.r,t)*rand(.53,.84),.44,1.54);
      const lean=rand(-.32,.32)/d;
      const m=offset(along(a,b,t),(a.y-b.y)*lean,(b.x-a.x)*lean);
      wire(a,m,a.r,waist);
      wire(m,b,waist,b.r);
    }else wire(a,b,a.r,b.r);
    const z=path[j+1];
    if(!z||d<3||b.r<.85)continue;
    const e=dist(b,z);
    if(e<2)continue;
    const ux=(b.x-a.x)/d,uy=(b.y-a.y)/d,vx=(z.x-b.x)/e,vy=(z.y-b.y)/e;
    const turn=1-ux*vx-uy*vy;
    if(turn<.41)continue;
    // Small pointed mitre on the exposed edge, no broad triangle.
    const corner=offset(b,(ux-vx)*b.r*.89,(uy-vy)*b.r*.89);
    wire(b,corner,b.r*.79,0);
    hot.push({a,b,score:rand(.6,1.4)*turn*Math.min(d,8)});
  }
  hot.sort((a,b)=>b.score-a.score);
  for(const {a,b} of hot.slice(0,needles)){
    lip(wire,a,b,Math.min(1.24,b.r*.73),rand(3.2,5.8));
  }
}

// At the upper pole the channel breaks into two independent electrodes.
// Leave a step on the western arc, a free zigzag, then a dotted gap and
// a return hook. Distances are local along and across the shell.
function poleBreak(c,p,r,at,axis,left,neck){
  const q=(s,h,w)=>knot(at(axis+s/48,h),w);
  const step=c.part('burst');
  const corner=left+.021;
  liveWire(step,[knot(at(left),neck),knot(at(corner,-r(6,10)),2.15),
    knot(at(corner+.139,-6.6),1.34),knot(at(corner+.177,1.4),0)],r,1);
  const separation=clamp(p.gaps,.6,1.4);
  const west=r(-34,-31),reach=r(13,16),depth=r(6.8,8.7);
  // The diagonal climbs away from the entry step. A short return
  // points back over the top without closing the interior.
  const base=q(west,-depth*.75,0);
  const tang=polar(axis+PI/2,1),rad=polar(axis,1);
  const z=(x,y,w)=>knot(offset(base,x*tang.x+y*rad.x,x*tang.y+y*rad.y),w);
  liveWire(c.part('scraps',true),[z(-reach*.67,depth*.16,0),z(0,-depth*.72,1.85),
    z(reach*.84,-depth*.09,2.28),z(reach*.48,depth*.81,0)],r,1);
  const east=r(14,19);
  const mouth=q(east+1,4.8,1.92),heel=q(east+8,-2,1.88);
  liveWire(c.part('scraps',true),[q(east-5,0,0),mouth,q(east+5,4.3,.94),heel,
    q(east+2,-8,1.49),q(east-6,-6,0)],r,1);
  const count=Math.round(4/separation);
  for(let k=0;k<count;k++){
    const t=(k+.5)/count,u=mix(west+reach+1,east-6,t);
    flake(c,q(u,r(-3,1),0),axis+u/48+PI/2+r(-.41,.36),r(2,5),r(.58,1.02));
  }
}

// One main high-current shelf, a backtracking elbow or offset step,
// then a shorter secondary kink. Distances follow the sampled spans.
function dischargeFold(c,e,at,first,last,startR,endR,strength,r){
  const path=[knot(at(first),startR)];
  const direction=r()<.76?-1:1;
  const amp=r(8.5,13)*direction*strength;
  const length=e.spans.reduce((a,b)=>a+b,0);
  const shelf=e.spans[0];
  const edge=r(.05,.26)*shelf;
  const tilt=r(-.16,.18);
  const radius=Math.min(2.5,r(2.19,2.55)*strength);
  const put=(s,d,w)=>path.push(knot(at(e.a+s/48,d),w));
  const reverse=r()<.42;
  // Reversing the fold changes which leg holds the thick edge.
  put(edge,amp*.13,.59);
  put(edge+tilt*shelf,amp,radius*(reverse?.61:1));
  put(edge+shelf*r(.43,.57),amp*r(.68,1.17),radius*(reverse?1:.74));
  put(shelf*r(.69,.95),amp*r(-.22,.18),r(.63,1.48));
  let u=shelf;
  const kind=r(),h=-amp*r(.31,.74);
  const span=e.spans[1];
  if(kind<.36){
    put(u+span*.25,h,1.87*strength);
    put(u+span*.89,h*.64,.62);
  }else if(kind<.72){
    put(u+span*.46,h*.3,.58);
    put(u+span*.31,h*1.34,1.79*strength);
    put(u+span*1.08,h*.56,.79);
  }else{
    put(u+span*.32,amp*.34,1.78*strength);
    put(u+span*.6,h*.94,.64);
  }
  u+=span;
  if(e.spans.length>2){
    const leg=length-u;
    put(u+.25*leg,r(-1.4,1.4),.58);
    put(u+.76*leg,r(.25,.64)*amp,1.61*strength);
  }
  path.push(knot(at(last),endR));
  if(reverse)path.reverse();
  liveWire(c.part('burst'),path,r,length>31?2:1);
  const gapSide=startR?last:first;
  flake(c,at(gapSide+r(-.063,.063),r(-5,-3)),gapSide+PI/2+r(-.57,.46),r(2.5,5.7),r(.6,.96));
}

// Smooth sections follow the sphere. A return stroke replaces a short
// interval with a bent ribbon. No wedges, flares or filled polygons.
function charged(c,p,i,at){
  const rand=stream(p.seed,271+i*373);
  const cycle=p.loop>=.5;
  const poles=!cycle&&i===5, sides=!cycle&&i===6;
  const rotation=phaseShift(p);
  const polarity=Math.cos(rotation*2+i*.51);
  const n=poles?2:cycle?2+Number((i+Math.floor((rotation+TAU)%TAU*3/TAU))%3===2):2+Number(sides?polarity>-.1:polarity<.13);
  const strength=cycle?rand(.84,1.03):poles?1.06:sides?1.04:.99;
  const start=rotation+(cycle?rand(0,TAU):poles?-PI/2:sides?0:rand(-1.08,-.62));
  const centers=[start+rand(-.12,.12)];
  for(let j=1;j<n;j++)centers.push(start+TAU*j/n+rand(-.39,.28));
  const events=centers.map((a,j)=>{
    const count=n===3?2+(j===0):j===0?3:poles?3:2;
    const scale=rand(.88,1.05);
    const spans=Array.from({length:count},(_,k)=>scale*(k===0?rand(14,18):rand(8.2,13.2)));
    const width=spans.reduce((x,y)=>x+y,0);
    return {a:a-width/96,b:a+width/96,spans};
  });
  // Split the quiet arc at a drifting loss of conductivity. The two
  // surviving pieces meet the folded ribbon at shared round contacts.
  for(let j=0;j<n;j++){
    const e=events[j],next=events[(j+1)%n];
    const sector=next.a+(j===n-1?TAU:0)-e.b;
    const gap=Math.min(.44,rand(.075,.245)*p.gaps**1.8);
    const split=(poles?rand(.08,.17):rand(.23,.79))*(1-gap);
    e.right=e.b+sector*split;
    next.left=e.right+sector*gap-(j===n-1?TAU:0);
  }
  const phase=rand(0,TAU);
  function surfacePoint(a,d=0){
    const base=at(a);
    // Long inward wave on the underside as the two side nodes discharge.
    const wave=sides?-16*Math.max(0,Math.sin(a-rotation-.23))**9:0;
    const radial=(d>0?d*.81:d)*p.jag+wave+1.18*Math.sin(4*a+phase);
    return offset(base,Math.cos(a)*radial,Math.sin(a)*radial);
  }
  for(let j=0;j<n;j++){
    const e=events[j];
    const neck=rand(.72,1.09)*strength;
    const openL=rand(.012,.077)*p.gaps,openR=rand(.019,.086)*p.gaps;
    function span(a,b,before){
      if(b-a<.06)return;
      const line=c.part('ring'),nodes=[];
      const peak=rand(.16,.8),kmax=Math.max(3,Math.ceil((b-a)*6));
      const amp=rand(.46,1.07)*strength*(poles?1.47:1);
      for(let k=0;k<=kmax;k++){
        const t=k/kmax,ang=mix(a,b,t),v=before?t:1-t;
        const r=((poles?.5:.39)+amp*bell(t-peak,.216))*clamp(v*(b-a)*6.4)**.68;
        const width=mix(r,neck,clamp((v-.79)/.21));
        nodes.push(knot(surfacePoint(ang,k&&k<kmax?rand(-.58,.58):0),width));
      }
      stroke(line,nodes,rand,.48*p.jag,2.3);
    }
    const cutPole=poles&&j===0;
    const first=cutPole?start-1.31:e.a-openL,last=cutPole?start+.61:e.b+openR;
    const pulse=stream(p.seed,i*137+j*19+3422);
    const breakL=j%2===1;
    const breakR=j===0&&!cutPole;
    const widthL=breakL?Math.min((first-e.left)*.36,.16*p.gaps):0;
    const widthR=breakR?Math.min((e.right-last)*.34,.12*p.gaps):0;
    span(e.left,first-widthL,true);
    if(cutPole){
      poleBreak(c,p,pulse,surfacePoint,start,first,neck);
      continue;
    }
    span(last+widthR,e.right,false);
    dischargeFold(c,e,surfacePoint,first,last,breakL?0:neck,breakR?0:neck,strength,pulse);
    const hole=(events[(j+1)%n].left+(j===n-1?TAU:0)-e.right)*48;
    const count=Math.min(3,Math.floor(hole/4));
    for(let k=0;k<count;k++){
      const angle=e.right+hole*(k+1)/(count+1)/48;
      flake(c,surfacePoint(angle,rand(-1.2,1.2)),angle+PI/2+rand(-.25,.25),rand(2,4.1),rand(.61,.98));
    }
  }
}

// An open polygonal discharge: unequal chords with a small bow and
// a recessed lower corner. The gap is measured at the top of the shell.
function openShell(c,p,i){
  const r=stream(p.seed,322+i*83);
  const n=6+Math.floor(r(0,3));
  const gap=r(.72,.86)*p.gaps;
  const mid=p.loop?r(0,TAU):-PI/2+r(-.12,.3);
  const lengths=Array.from({length:n+1},()=>r(.58,1.42));
  const total=lengths.reduce((x,y)=>x+y);
  let a=mid+gap/2;
  const corners=[];
  for(let k=0;k<=n+1;k++){
    const center=Math.floor((n+1)/2);
    if(k===center){
      // Avoid a doubled-back span if the adjacent flights are unequal.
      const upper=mid+gap/2+lengths.slice(0,k+1).reduce((x,y)=>x+y,0)/total*(TAU-gap);
      a=clamp(mid+PI+r(-.09,.17),a-.39*lengths[k-1]/total*(TAU-gap),mix(a,upper,.39));
    }
    let radius=r(49,54);
    if(k===center)radius-=r(8.3,11.6)*p.jag;
    corners.push(polar(a,radius));
    if(k<=n)a=mid+gap/2+lengths.slice(0,k+1).reduce((x,y)=>x+y,0)/total*(TAU-gap);
  }
  for(let k=0;k<=n;k++){
    const a=corners[k],b=corners[k+1],d=dist(a,b);
    const nx=(b.y-a.y)/d,ny=(a.x-b.x)/d;
    const sag=r(.43,.87)*d*d/364;
    const nodes=[],cut=k%3===1;
    const peak=r(.19,.8);
    const knee=r(.18,.43),flip=r()<.5?1:-1;
    const ripple=flip*r(1.21,2.14)*clamp(d/29)*p.jag;
    for(let j=0;j<=8;j++){
      const t=j/8,u=mix(cut?.084*p.gaps:0,k%3===0?1-.074*p.gaps:1,t);
      const bow=4*u*(1-u)*sag+(j&&j<8?ripple*(bell(t-knee,.116)
           -(d>34?.89:0)*bell(t-knee-.37,.118))+r(-.4,.4):0);
      const width=(.43+.84*bell(t-peak,.186))*r(.68,1.29);
      nodes.push(knot(offset(along(a,b,u),nx*bow,ny*bow),
        !j?(cut||!k?0:.87):j===8?(k%3===0||k===n?0:.87):width));
    }
    stroke(c.part('ring'),nodes,r,.36*p.jag,.71);
    if(k===Math.floor((n+1)/2)){
      const a0=Math.atan2(a.y,a.x),q=polar(a0,dist(a,pt(0,0))+r(5,7));
      flake(c,q,a0+PI/2+r(-.4,.4),r(6,10),1.14,1.02);
    }
    if(cut)flake(c,a,Math.atan2(ny,nx)+PI/2,2.1,.68);
  }
}

// Three surviving arcs carry current at one end. Far shorter specks
// share their local tangent. Angular separation keeps long arcs apart.
function fading(c,p,i,at){
  const rand=stream(p.seed,38+i*71);
  const start=rand(.32,.58);
  const n=11;
  for(let j=0;j<n;j++){
    const a=start+(j+rand(-.22,.22))*TAU/n-.11* Math.cos(j*TAU/n);
    const long=j===0||j===5||j===6;
    const len=(long?(j===6?rand(10,14):rand(17,22)):rand(2.7,5.9))/p.gaps**.62;
    const skew=rand(-.17,.17)*p.jag;
    const peak=rand()<.5?.21:.78;
    const thickness=long?rand(1.21,1.65):rand(.83,1.32);
    const line=c.part('scraps',true);
    let prev;
    for(let k=0;k<=10;k++){
      const t=k/10,s=(t-.5)*len;
      const q=at(a+s/48,skew*s+.46*Math.sin(PI*t));
      const radius=thickness*clamp(5*t)*clamp(5-5*t)*(.37+.63*bell(t-peak,.29));
      if(prev)line(prev,q,prev.r,radius);
      prev=knot(q,radius);
    }
  }
}

// A transverse channel crosses the near face. Propagation is interrupted
// at the long waist, then a return current closes the gap on the last hit.
function bridge(c,p,i,load,solo,returning){
  const count=clamp(Math.round(p.chords),0,3);
  for(let k=0;k<count;k++){
    const rng=stream(p.seed-11713,433+i*31+k);
    const angle=stream(p.seed-11713,212)()*.14-.07;
    const swing=stream(p.seed-11713,342+i*7+k);
    const lean=angle+(solo?0:swing(-.108,.078))+(k===1?-.89:k===2?.57:0);
    const pitch=rng(.315,.444)+.159*returning;
    const bend=rng(11.5,17.1)*p.jag;
    const dx=rng(38,43)-load*1.7;
    const start=-dx+(returning?10:0);
    const reach=rng(48,53)-load*6;
    const left=returning?rng(-37,-32):-dx*pitch+rng(-8,-2)-4.3*load;
    const right=reach*pitch+rng(-2,4)-load*2;
    const width=(solo?1.18-.08*returning:1.01+.19*load)*(k?.79:1);
    const crest=rng(.21,.38);
    const wave=solo?0:swing(-1,1);
    const across=solo?0:Math.cos(i*PI/2);
    const twist=swing(.75,1.11)*p.jag;
    const cross=solo?0:swing(.8,1.42);
    const raw=(x,y)=>pt(x*Math.cos(lean)-y*Math.sin(lean),x*Math.sin(lean)+y*Math.cos(lean));
    const base=t=>{
      const arch=Math.sin(PI*t)*(.57+.67*bell(t-crest,.245))*(solo?1:.67);
      const rebound=6*Math.sin(2*PI*(t-.57))*Math.sin(PI*t);
      let y=mix(left,right,t)-bend*arch+rebound*(returning?.06:solo?.79:-.89)
             +wave*6*p.jag*Math.sin(PI*t*2)*Math.sin(PI*t);
      if(!solo){
        // The first cross-current bows toward the near pole. Alternate
        // breakdowns pull the shoulder and waist in opposite directions.
        const side=Math.sin(TAU*t)*Math.sin(PI*t);
        y+=twist*(load>.5?-across*6.7*side-2.8*bell(t-.19,.13)
                           :4.6*side-10*bell(t-.65,.154)+1.6*bell(t-.4,.08));
      }
      return raw(mix(start,reach,t),y);
    };
    let line=c.part('chord');
    const nodes=[];
    const push=(v,r)=>nodes.push(knot(v,r*width));
    if(solo){
      const depth=(returning?rng(22,29):rng(4,9))*p.jag;
      const a=raw(start-4,left+depth*.18), b=raw(start,left);
      const d=raw(start+rng(-2,2),left+depth);
      push(a,0);push(b,.97);push(d,.82);
      lip(c.part('burst'),b,d,.86*width,2.55);
    }else{
      push(raw(start-3,left-2.7),0);
      push(raw(start,left+1.7),.83);
    }
    const rise=returning?.213:.11;
    const lead=base(rise);
    push(lead,.53);
    if(returning)push(offset(lead,4.8,6.53*p.jag),1.1);
    push(base(Math.max(crest,rise+.11)),1.35);
    const fracture=load>.5?rng(.54,.74):rng(.707,.792);
    const gap=(load>.5?.052:.12)*p.gaps;
    if(!solo){
      if(load>.5){
        const elbow=base(crest+.061);
        push(offset(elbow,0,across*wave*7.8*p.jag),.77);
      }else push(base(crest+.139),.82);
      push(base(Math.max(fracture-.13,crest+.093)),.86);
      if(load>.5)push(offset(base(fracture-.077),0,-3.1*p.jag),.94);
      push(base(fracture-gap*.5),0);
      stroke(line,nodes,rng,.81*p.jag,3.1);
      nodes.length=0;
      line=c.part('chord');
      push(base(fracture+gap*.5),0);
      const knee=Math.max(fracture+gap*.5+.055,.812);
      push(offset(base(knee),0,load>.5?cross*2.3:4.4),1.19);
    }else{
      const t=rng(.53,.67);
      push(base(t-.081),.23);
      push(offset(base(t),0,rng(-3,2)),.98);
      push(offset(base(t+.06),0,-rng(1,4)*p.jag),.91);
      push(offset(base(.77),0,returning?-1:3),.65);
    }
    push(offset(base(.89),0,rng(-2,2)+(solo?0:load>.5?-1.7:3.9)),1.18);
    push(base(.99),.74);
    push(offset(base(1),1.8,-rng(1,4)),0);
    stroke(line,nodes,rng,1.19*p.jag,1.4);
  }
}

// Residual conducting patches drift in two opposite bands on the shell.
// Each patch disintegrates into successively shorter, independent shards.
function poles(c,p,age){
  const rng=stream(p.seed+496,611+age);
  const cold=age>=0;
  const tilt=cold?.12+.132*age:rng(-.26,-.07);
  for(let s=-1;s<=1;s+=2){
    const a=s*PI/2+tilt;
    const radius=cold?47.5+age*1.26:49.4;
    const pos=(u,d)=>{
      const q=polar(a+u/radius,radius+d);
      return offset(q,cold?-3.25:13.8,cold?-.84-.56*age:0);
    };
    const span=cold?22:14;
    const broken=age>0, n=broken?3:1;
    for(let k=0;k<n;k++){
      const u=(k-(n-1)/2)*6.1+rng(-1.6,1.6);
      const d=rng(-1,1)*(broken?3.6:1);
      if(age>=2||broken&&k===1){
        flake(c,pos(u,d),a+PI*.5+rng(-.75,.75),rng(1.18,2.23),rng(.48,.81),.39);
        continue;
      }
      const length=(broken?rng(3.9,6.06):span)/p.gaps**.45;
      const r=age<0?1.87:age===0?1.25:.935;
      const q=(t,h)=>pos(u+length*t,d+h*p.jag+(cold?age===0&&s<0?t*9:0:-s*t*5.8));
      const dir=cold?1:rng()>.5?1:-1;
      const line=c.part(cold?'scraps':'ring',cold);
      const tail=q(-.5*dir,cold?-.4:1.3),node=q(.42*dir,1.35),tip=q(.19*dir,-1.76);
      const ribbon=[knot(tail,0),knot(q(-.31*dir,1),r*.83),knot(q(0,0),r*.55),
        knot(node,r),knot(tip,0)];
      stroke(line,ribbon,rng,.52);
      if(!cold)flake(c,q(-.85*dir,0),a+PI/2,4,.63);
    }
  }
}
function scatter(c,p,i,level,at){
  const rng=stream(p.seed+64400,883+i*53);
  const fall=level===0;
  const n=fall?9:level===1?11:17;
  const phase=rng(-.3,.3);
  for(let j=0;j<n;j++){
    const t=TAU*(j+rng(-.34,.34))/n+phase;
    let a=t-(level===2?.37:.18)*Math.sin(2*(t-.81));
    if(level===1)a-=.08*Math.sin(2*(a-.27))+.065*Math.sin(3*a);
    const d=rng(-2.32,2.32);
    const length=(fall?rng(1.26,3.5):rng(2.15,11.47))/p.gaps**.61
      *(level===1?.69+.92*Math.cos(a-.12)**4:1);
    const r=fall?rng(.54,.81):rng(.73,1.43);
    const q=at(a,d), skew=rng(-.43,.43)*p.jag;
    if(j%4!==1&&j%7!==2){
      flake(c,q,a+PI*.5+skew,length,r,length*skew*.28);
    }else{
      const line=c.part('scraps',true);
      const l=length*1.82;
      const b=at(a-l/100,d+skew*l*.5),v=at(a+l/100,d-skew*l*.5);
      const tip=at(a+l/125,d-skew*l*.5+1.56*p.jag);
      stroke(line,[knot(b,0),knot(q,r*.63),knot(v,r),knot(tip,0)],rng,.35);
    }
  }
}
function scene(input,index){
  const p={...params,...input};
  const loop=p.loop>=.5;
  if(index<0||index>=(loop?8:18))return [];
  for(const key of ['size','aspect','gaps','jag','thickness'])p[key]=clamp(p[key],.5,1.5);
  const i=loop?index+1:index;
  const c=collect(p,i);
  const load=loop?.62-.35*Math.cos(TAU*(i-1)/8):clamp((i-1)/3);
  const heat=loop?.68-.33*Math.cos(TAU*(i-1)/4+.4):clamp((i-2)*.5);
  const at=shell(p,i,i>6&&!loop?.54:load);
  if(loop||i>=1&&i<=6){
    if((!loop&&i===3)||(loop&&i===1))openShell(c,p,i);
    else if(loop||i>3)charged(c,p,i,at);
    else surface(c,p,i,load,heat,at);
    if(i%2===0)bridge(oriented(c,p,i),p,i,load,false,false);
  }else if(i===0||i===9){
    bridge(oriented(c,p,i),p,i,0,true,i===9);
    if(!i)poles(oriented(c,p,i,true),p,-1);
    else{
      const rng=stream(p.seed,912);
      for(let k=0;k<7;k++){
        const a=k*TAU/7+rng(-.24,.24);
        flake(c,at(a),a+PI*.5,rng(1.9,4.4),rng(.5,.88));
      }
    }
  }else if(i===7){
    fading(c,p,i,at);
  }else if(i<=10){
    scatter(c,p,i,i===10?0:i-6,at);
  }else{
    const pause=clamp(Math.round(p.dark),0,4), age=(i-11-pause)/(pause+1);
    if(Number.isInteger(age)&&age>=0&&age<3)poles(oriented(c,p,i,true),p,age);
  }
  const objects=c.objects.filter(o=>o.lines.length);
  // Preserve sub-pixel tips, but give an isolated ember enough energy
  // to survive four-connected sampling even after foreshortening.
  for(const o of objects){
    if(o.group==='burst')continue;
    let area=0,largest=0;
    for(const {a,b,r,s} of o.lines){
      area+=dist(a,b)*(r+s);
      largest=Math.max(largest,r,s);
    }
    if(area<2&&largest<.676){
      const gain=.676/largest;
      for(const v of o.lines){v.r*=gain;v.s*=gain}
    }
  }
  if(!objects.length)return objects;
  const visible=separate(objects);
  sealJunctions(visible);
  return visible;
}
// A loose spark may lie on a nearby conductor after projection. Prefer
// its original position, then check both sides along the surface normal.
// If even the last position would weld it to a core, it is occluded.
function separate(objects){
  const live=objects.filter(o=>!o.free);
  const lines=live.flatMap(o=>o.lines);
  for(const o of objects){
    if(!o.free)continue;
    const centre=o.lines[0].b;
    const unit=1/Math.max(1,Math.hypot(centre.x,centre.y));
    function clear(dx,dy){
      for(const {a,b,r,s} of o.lines){
        const steps=Math.ceil(dist(a,b)/.54);
        for(let k=0;k<=steps;k++){
          const t=k/steps,x=mix(a.x,b.x,t)+dx,y=mix(a.y,b.y,t)+dy;
          const radius=mix(r,s,t)+.56;
          if(Math.abs(x)+radius>58.3||Math.abs(y)+radius>60.7)return false;
          for(const v of lines){
            const px=x-v.a.x,py=y-v.a.y,ux=v.b.x-v.a.x,uy=v.b.y-v.a.y;
            const cut=radius+Math.max(v.r,v.s);
            if(Math.abs(px)>Math.abs(ux)+cut||Math.abs(py)>Math.abs(uy)+cut)continue;
            const q=clamp((px*ux+py*uy)/(ux*ux+uy*uy));
            if((px-ux*q)**2+(py-uy*q)**2<(radius+mix(v.r,v.s,q))**2)return false;
          }
        }
      }
      return true;
    }
    for(const shift of [0,-1.36,1.36,-2.95,2.95,-4.45,4.45]){
      const dx=centre.x*unit*shift,dy=centre.y*unit*shift;
      if(!clear(dx,dy))continue;
      if(shift)for(const v of o.lines){v.a=offset(v.a,dx,dy);v.b=offset(v.b,dx,dy)}
      lines.push(...o.lines);
      live.push(o);
      break;
    }
  }
  return live;
}

// As in ready/arc: close subpixel cusps in the sweep geometry before
// requesting any of the component fields, never by painting the raster.
function sealJunctions(objects){
  const owners=new Uint8Array(N);
  const {body}=render(objects,owners);
  const spans=[], links=[0];
  function root(a){
    while(a!==links[a])a=links[a]=links[links[a]];
    return a;
  }
  let prev=[];
  for(let y=0;y<h;y++){
    const row=[];
    let k=y*w, end=k+w, prevIndex=0;
    while(k<end){
      while(k<end && body[k]>0)k++;
      if(k===end)break;
      const start=k;
      while(k<end && body[k]<=0)k++;
      const border=start===end-w||k===end;
      let id=border?0:links.length;
      if(!border)links.push(id);
      while(prevIndex<prev.length&&prev[prevIndex].end<=start-w)prevIndex++;
      for(let j=prevIndex;j<prev.length&&prev[j].start<k-w;j++){
        const a=root(prev[j].id);
        links[Math.max(a,id)]=id=Math.min(a,id);
      }
      const span={start,end:k,id};
      row.push(span);
      if(!border)spans.push(span);
    }
    prev=row;
  }
  const areas=new Uint32Array(links.length);
  for(const span of spans)areas[root(span.id)]+=span.end-span.start;
  for(const span of spans)if(root(span.id)!==0 && areas[root(span.id)]<=36){
    const {start,end}=span;
    const y=origin.y-(Math.floor(start/w)+.5)/S;
    const a=pt((start%w+.5)/S-origin.x,y);
    const b=pt(a.x+Math.max(.01,(end-start-1)/S),y);
    objects[owners[start]].lines.push({a,b,r:.41,s:.41});
  }

}

function masses(p,i){
  return scene(p,i).map(({id,group,free,pivot,lines})=>{
    let r=0,x=0,y=0,total=0,xx=0,xy=0,yy=0;
    for(const line of lines){
      const {a,b,r:ra,s:rb}=line;
      const weight=dist(a,b)*(ra+rb);
      total+=weight;
      x+=weight*(a.x+b.x)/2;
      y+=weight*(a.y+b.y)/2;
      r=Math.max(r,ra,rb);
    }
    x/=total;y/=total;
    for(const {a,b,r:ra,s:rb} of lines){
      const weight=dist(a,b)*(ra+rb)/total;
      const dx=(a.x+b.x)/2-x,dy=(a.y+b.y)/2-y;
      xx+=weight*(dx*dx+(b.x-a.x)**2/12);
      xy+=weight*(dx*dy+(b.x-a.x)*(b.y-a.y)/12);
      yy+=weight*(dy*dy+(b.y-a.y)**2/12);
    }
    const angle=Math.atan2(2*xy,xx-yy)/2;
    const stretch=Math.sqrt(1+1.5*(xx+yy+Math.hypot(xx-yy,2*xy))/(r*r));
    return {id,group,x:pivot?.x??x,y:pivot?.y??y,r,angle,stretch,free};
  });
}

// Exact envelope of disks with linearly varying radius. In local axial
// coordinates the common tangent spans two circular caps. No stamp spacing.
// Signed distances are in raster pixels, saturated in the far exterior.
function render(objects,owner){
  const pad=12;
  const empty=()=>new Float32Array(N).fill(-pad);
  const body=empty();
  for(let index=0;index<objects.length;index++)for(const {a,b,r,s} of objects[index].lines){
    const x=(a.x+origin.x)*S-.5,y=(origin.y-a.y)*S-.5;
    const dx=(b.x-a.x)*S,dy=(a.y-b.y)*S;
    const d=Math.hypot(dx,dy),ux=dx/d,uy=dy/d;
    const k=(s-r)*S/d,co=Math.sqrt(Math.max(0,1-k*k));
    const left=Math.max(0,Math.ceil(x+Math.min(-r*S,dx-s*S)-pad));
    const right=Math.min(w-1,x+Math.max(r*S,dx+s*S)+pad);
    const top=Math.max(0,Math.ceil(y+Math.min(-r*S,dy-s*S)-pad));
    const bottom=Math.min(h-1,y+Math.max(r*S,dy+s*S)+pad);
    for(let j=top;j<=bottom;j++){
      const v=j-y;
      for(let i=left,at=j*w+left;i<=right;i++,at++){
        const u=i-x, t=u*ux+v*uy, z=Math.abs(v*ux-u*uy);
        const test=co*t+k*z;
        let f;
        if(k<=-1||(k<1&&test<=0)) f=r*S-Math.sqrt(u*u+v*v);
        else if(k>=1||test>=d*co) f=s*S-Math.sqrt((u-dx)**2+(v-dy)**2);
        else f=r*S+k*t-co*z;
        if(f>body[at]){body[at]=f;if(owner)owner[at]=index}
      }
    }
  }
  return {w,h,body,shadow:empty(),highlight:empty()};
}
function field(p,i){return render(scene(p,i))}
function fieldGroup(p,i,group){return render(scene(p,i).filter(o=>!o.free&&o.group===group))}
function fieldMass(p,i,id){return render(scene(p,i).filter(o=>o.id===id))}
function frames(p=params){
  return Array.from({length:p.loop>=.5?8:18},(_,i)=>{
    const {body}=field(p,i), data=new Uint8Array(N);
    for(let j=0;j<N;j++)data[j]=+(body[j]>0);
    return {w,h,data};
  });
}
module.exports={params,frames,field,fieldGroup,fieldMass,masses,origin};

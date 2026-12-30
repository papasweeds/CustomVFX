'use strict';

// All lengths are in source points until projection. Polar angles advance
// clockwise on screen. The public mass frame is Cartesian, with Y up.
const params={size:1, turns:2.25, thickness:1, jag:1, speed:1, seed:1, scraps:1, sub:1};
const origin={x:67,y:74.5};
const S=3,w=396,h=471,N=w*h,PI=Math.PI,TAU=2*PI;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a,b,u)=>a+(b-a)*u;
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const pt=(x,y)=>({x,y});
const along=(a,b,u)=>pt(mix(a.x,b.x,u),mix(a.y,b.y,u));
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const step=(a,d,r)=>pt(a.x+r*Math.cos(d),a.y+r*Math.sin(d));
const quad=(a,v,b,t)=>along(along(a,v,t),along(v,b,t),t);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const knot=(a,r)=>({...a,r});

// Independent streams for the topology, the flight and each re-strike.
// Stream generator and tapered sweep raster from ready/beam.
function stream(seed,salt){
  let s=(Math.imul(Math.round(seed),1597334677)^Math.imul(salt,3812015801))>>>0;
  return (a=0,b=1)=>{
    s=(s+0x9e3779b9)>>>0;
    let v=Math.imul(s^(s>>>16),0x21f0aaad);
    v=Math.imul(v^(v>>>15),0x735a2d97);
    return mix(a,b,((v^(v>>>15))>>>0)/4294967296);
  };
}

function collector(p){
  const objects=[];
  // Compress the size control before the conductor approaches the frame.
  // Apply the final safety margin to paths, never to a raster mask.
  const scale=p.size<=1?p.size:1+.139*Math.tanh((p.size-1)/.17);
  const project=q=>{
    const r=Math.hypot(q.x,q.y)*scale;
    const s=r<=55?scale:scale*(55+5.6*Math.tanh((r-55)/5.6))/r;
    return pt(s*q.x,-s*q.y);
  };
  function part(id,group='channel'){
    const lines=[];
    objects.push({id,group,free:false,lines});
    return (u,v)=>{
      const a=project(u),b=project(v);
      const radius=q=>clamp(q.r*p.thickness,.255,3.38);
      if(dist(a,b)>1e-6)lines.push({a,b,r:radius(u),s:radius(v)});
    };
  }
  return {objects,part};
}

// A discharge has one stroke along the conductor. Load accumulates
// before the turn, then drains into the waist of the next span.
function ink(line,path,rng,jag,round=1){
  const nodes=[];
  for(let j=0;j<path.length;j++){
    const a=path[j-1],b=path[j],d=path[j+1];
    if(!a||!d){nodes.push(b);continue}
    const l=dist(a,b),r=dist(b,d);
    // Draw the outside mitre of a loaded elbow. Its reach depends on
    // the change of tangent; the cap never grows into a separate spike.
    if(b.hard&&Math.min(l,r)>2){
      const nx=(b.x-a.x)/l+(b.x-d.x)/r,ny=(b.y-a.y)/l+(b.y-d.y)/r;
      const turn=Math.hypot(nx,ny)/2;
      const spread=b.r*clamp(.67+.86*turn,.9,1.52);
      if(turn>.21)line(knot(b,.9*b.r),knot(step(b,Math.atan2(ny,nx),spread),.18));
      nodes.push(knot(b,b.r*.91));continue;
    }
    const cut=Math.min(.38*l,.4*r,round*rng(.65,1.65));
    if(cut<.25){nodes.push(b);continue}
    const x=along(b,a,cut/l),y=along(b,d,cut/r);
    for(let k=0;k<=4;k++){
      const f=k/4;
      nodes.push(knot(quad(x,b,y,f),b.r+(a.r-b.r)*cut/l*(1-f)**2+(d.r-b.r)*cut/r*f*f));
    }
  }
  for(let j=1;j<nodes.length;j++){
    const a=nodes[j-1],b=nodes[j],d=dist(a,b);
    if(d<3){line(a,b);continue}
    const n=Math.ceil(d/2.45),dir=angle(a,b)+PI/2;
    const bend=rng(.037,.086)*d*jag,peak=rng(.32,.65);
    let q=a;
    for(let k=1;k<=n;k++){
      const u=k/n,waist=Math.sin(PI*(u<peak?u/peak:1+(u-peak)/(1-peak))*.5);
      const v=k===n?b:knot(step(along(a,b,u),dir,bend*4*u*(1-u)+rng(-.26,.26)*jag),
        mix(a.r,b.r,u)*(1-.5*clamp((d-3)/5)*waist)*rng(.92,1.1));
      line(q,v);q=v;
    }
  }
}

// Unequal openings grow from a shared contact on the crowded side.
// A long smooth arc takes most of the load opposite that contact.
function flower(c,p,t,centre,phase,exposure){
  const plan=stream(p.seed,13),rng=stream(p.seed,130+exposure);
  const count=Math.floor(plan(4,6));
  const axis=.19*Math.sin(phase)+plan(-.14,.14)+.14;
  const rise=ease(0,1,t), open=ease(1,2.4,t);
  const R=2.42+17.38*t-2.4*t*t+.78*(1-rise);
  const root=step(centre,axis+PI,R*rise*.18);
  const r=1.19+.5*rise+.077*open;
  const sweep=plan(1.47,1.93);
  const share=Array.from({length:count-1},()=>plan(.6,1.42));
  const sum=share.reduce((x,y)=>x+y);
  let a=axis-sweep*.5;
  const lobes=[];
  for(let j=0;j<count;j++){
    const span=j===0?sweep:share[j-1]/sum*(TAU-sweep);
    const mid=a+span*.5;
    const depth=(j===0?.59:plan(.49,.84))*R;
    lobes.push({a,mid,span,base:step(centre,a,depth),reach:j?plan(.86,1.17):1.24});
    a+=span;
  }
  const core=c.part('heart');
  const focus=along(root,step(centre,axis-PI/2,1.8),open);
  core(knot(step(focus,phase,1.15-.54*open),2.25),knot(step(focus,phase+PI,1.6-.83*open),1.72+.45*open));
  for(const [j,l] of lobes.entries()){
    const line=c.part('petal.'+j),z=lobes[(j+1)%count].base;
    const {a,mid,span,base,reach}=l;
    const upper=1+.54*Math.max(0,-Math.sin(mid));
    const load=r*upper;
    const edge=[knot(base,load*.87)];
    const n=j?3:5;
    for(let k=0;k<n;k++){
      const u=(k+.5+rng(-.19,.19))/n,dir=a+span*u;
      const height=reach*(j?1+rng(-.15,.14)*p.jag:1-.37*(2*u-1)**2);
      const q=step(centre,dir,R*height);
      const v=knot(q,load*rng(.81,1.36));
      if((j||t<.5)&&k!==1){
        v.hard=true;
        line(v,knot(step(q,dir+rng(-.5,.52),p.jag*(2.64+rise*rng(.86,4.13))),0));
      }
      edge.push(v);
    }
    edge.push(knot(z,load));
    ink(line,edge,rng,p.jag*(j?.89:.38),j?1.1:4.3);
    const branch=c.part('bridge.'+j,'branch');
    const crowd=Math.max(0,-Math.cos(a-axis));
    const end=along(root,base,open*plan(.27,1.07)*(1-.44*crowd));
    const elbow=step(along(base,end,.48),a-PI/2,rise*rng(-1.4,3.9));
    const bridge=[knot(base,load),knot(elbow,load*.84),knot(end,load*.63*(1-open))];
    // The most crowded contact winds into a short hook as the
    // discharge opens, leaving a smaller window on this side.
    if(crowd>.74&&open>.28){
      bridge[2].r=load*.72;
      const u=step(end,a-PI*.57,open*R*.33);
      bridge.push(knot(u,load*.54),knot(step(u,a-PI*.81,open*R*.29),0));
    }
    ink(branch,bridge,rng,.73,1);
  }
}

// An arc-length sampler allows fractures to eat into both ends of a
// span while retaining its elbows, instead of launching radial debris.
function route(nodes){
  let len=0;
  for(let j=0;j<nodes.length;j++){
    if(j)len+=dist(nodes[j-1],nodes[j]);
    nodes[j].d=len;
  }
  function read(d){
    d=clamp(d,0,len);
    let j=1;
    while(j<nodes.length-1&&nodes[j].d<d)j++;
    const a=nodes[j-1],b=nodes[j],u=(d-a.d)/Math.max(.00001,b.d-a.d);
    return knot(along(a,b,u),mix(a.r,b.r,u));
  }
  function slice(a,b,left,right){
    const first=read(a),last=read(b);
    const result=[first,...nodes.filter(q=>q.d>a+.25&&q.d<b-.25),last];
    return result.map(q=>{
      const d=q===first?a:q===last?b:q.d;
      const tail=mix(1,clamp((d-a)/3.9),left);
      const head=mix(1,clamp((b-d)/3.9),right);
      return {...q,r:q.r*Math.min(tail,head)};
    });
  }
  return {read,slice,len};
}

// Two banks of a break pull apart. Limit the slope of the last
// few points even when a loaded elbow falls directly on a cut.
function nib(line,path,left,right){
  const a=path[0], b=path.at(-1);
  function sharpen(q){
    const gap=Math.min(left?dist(a,q):Infinity,right?dist(b,q):Infinity);
    return knot(q,Math.min(q.r,.19+.39*gap));
  }
  return (u,v)=>line(sharpen(u),sharpen(v));
}

// The longer strokes still follow the shelf and the hairpin of
// the outer turn. As they fade, keep a kink instead of a round cap.
function filament(line,rail,start,end,rng,p,load){
  const len=end-start;
  const bend=Math.min(2.17,len*rng(.1,.24))*p.jag*(rng()<.5?1:-1);
  const normal=angle(rail.read(start),rail.read(end))+PI/2;
  const pos=(x,y,r)=>knot(step(rail.read(mix(start,end,x)),normal,y*bend),r*load);
  const peak=rng(.35,.69);
  const path=len>15?
    rail.slice(start,end,0,0).map((v,j,a)=>({...v,r:!j||j===a.length-1?.19:load*rng(.91,1.19)})):
    [pos(0,0,0),pos(peak-.19,-.34,.86),pos(peak,rng(.55,1.19),1),
     pos(peak+.18,.81,.89),pos(1,-.38,0)];
  if(len>15){
    let curled=false;
    for(let j=path.length-1;j>0;j--){
      const a=path[j-1],b=path[j],d=dist(a,b);
      if(d<5.4)continue;
      if(d>16&&!curled){
        curled=true;
        const dir=angle(a,b);
        const off=rng(.36,.63)*d;
        const sign=rng()<.5?1:-1;
        const lip=(x,y,w)=>knot(step(step(a,dir,off+x),dir+PI/2,sign*y*p.jag),load*w);
        path.splice(j,0,lip(-3.9,.22,.89),lip(-1.4,-1,1.04),
          lip(-2.2,2.6,.76),lip(.24,3.33,.84),lip(2.14,.68,.9),lip(4,-.34,1));
        continue;
      }
      const n=Math.ceil(d/5.3);
      for(let k=n-1;k>0;k--){
        const t=(k+rng(-.22,.22))/n;
        const v=step(along(a,b,t),angle(a,b)+PI/2,rng(-2.26,2.26)*p.jag);
        path.splice(j,0,knot(v,load*rng(.91,1.19)));
      }
    }
  }
  ink(nib(line,path,true,true),path,rng,.67,.69);
}

// Give the exposed face a tucked lip. Work in the local tangent
// of the lightning path so the small return follows a change of seed.
function buckles(inner,anchor,tilt,turn,p,time,strength){
  if(!strength)return line=>line;
  const faces=[];
  for(let j=1;j<inner.length;j++){
    const a=inner[j-1],b=inner[j],d=dist(a,b);
    if(d<7.55)continue;
    const dir=angle(a,b);
    const r=stream(p.seed,370+j);
    const side=Math.cos(angle(anchor,along(a,b,.5))-tilt-turn*1.72);
    faces.push({a,b,d,dir,score:d*(1+.59*side)*r(.9,1.16),t:r(.33,.67)});
  }
  faces.sort((a,b)=>b.score-a.score);
  const selected=[];
  for(const f of faces){
    if(selected.length>=Math.min(4,Math.ceil(inner.length/7)))break;
    if(selected.every(g=>dist(g.a,f.a)>11))selected.push(f);
  }
  const warp=q=>{
    let v=q;
    for(const [j,{a,b,d,dir,t}] of selected.entries()){
      const x=(q.x-a.x)*Math.cos(dir)+(q.y-a.y)*Math.sin(dir);
      if(x<=0||x>=d||Math.abs((q.x-a.x)*Math.sin(dir)-(q.y-a.y)*Math.cos(dir))>3.2)continue;
      const u=x/d,z=(u-t)/.293;
      const proximity=ease(3.2,1.48,Math.abs((q.x-a.x)*Math.sin(dir)-(q.y-a.y)*Math.cos(dir)));
      const depth=ease(1,.22,Math.abs(z));
      const hook=Math.exp(-((z+.84)**2)*10);
      const size=strength*p.jag*proximity*Math.min(7.7,.51*d)*(j===0?1:j===1?.42:.34);
      v=step(v,dir+turn*PI/2,(depth-.19*hook)*size);
      v=step(v,dir,(.14*hook-.19*depth)*size);
      v=knot(v,q.r*(1-.31*depth));
    }
    // Keep the eye tight as it gathers charge. The effect is zero
    // at the shelf so the horn retains the original silhouette.
    const radius=dist(anchor,v);
    const gain=strength*ease(2.94,5.65,time)*ease(24,3,radius);
    return knot(step(anchor,angle(anchor,v)-turn*gain*1.06,radius*(1-.18*gain)),v.r);
  };
  return line=>(a,b)=>{
    const n=Math.ceil(dist(a,b)/.74);
    let q=warp(a);
    for(let j=1;j<=n;j++){
      const t=j/n;
      const v=warp(knot(along(a,b,t),mix(a.r,b.r,t)));
      line(q,v);q=v;
    }
  };
}

function coil(c,p,t,centre,phase,exposure){
  const plan=stream(p.seed,8);
  const direction=plan()<.28?-1:1;
  const skew=plan(-.19,.19);
  const tilt=phase+.11*Math.sin(phase);
  const impact=tilt+plan(.32,.59);
  const draw=stream(p.seed,1890+exposure);
  const cold=ease(5.22,8.43,t),hot=1-cold;
  const age=t-3;
  const R=55.5*(1-Math.exp(-.32*t-.023*t*t));
  const axis=phase-PI;
  // The knot moves a little with the axis of the opening flower,
  // then holds its position as the last loop decays.
  const originCoil=step(centre,axis,.75+1.75*ease(2.6,6,t));
  const release=ease(5.3,7.63,t);
  const innerAnchor=step(along(originCoil,centre,release),axis-PI*.68,1.53*release);
  const angleOf=a=>direction>0?a:2*phase-a;
  const polar=(a,r)=>step(originCoil,angleOf(a),r);
  // Inner phase retreats against the winding. Cut back from the rim
  // once the current can no longer sustain the outer path.
  const drift=1.51*age-.016*age*age;
  const winding=p.turns/2.25;
  const base=tilt-.05-drift+.21*Math.sin(phase+t*1.21)-.71*cold;
  const join=tilt+TAU+.03*Math.sin(t+phase);
  const reach=Math.min(R*.671, (join-base)/.273+1.35);
  const radius=mix(reach,30,release);
  const extent=mix(join-base,(radius-1.1)*.34,release)*winding;
  const initial=base+(join-base)*(1-winding)*(1-release);
  const inner=[];
  const count=Math.max(6,Math.round(extent*plan(10.7,13.6)/TAU));
  const innerWidth=.69+.72*ease(7.65,5.92,t);
  for(let k=0;k<=count;k++){
    const r=stream(p.seed,550+k);
    const u=k===0||k===count?k/count:(k+r(-.19,.19)+draw(-.11,.11))/count;
    const a=initial+extent*u-.84*release*Math.sin(PI*u);
    const amp=(1.31+hot*1.19)*p.jag*clamp(u*4)*clamp((1-u)*6);
    const shift=(r(-1.19,1.19)+draw(-.73,.73)+.42*Math.sin(3*a+skew))*amp;
    // As the coil opens, long faces bow under pressure before the
    // next restrike pinches the same part of the turn.
    const pressure=ease(3.03,6.12,t)*hot;
    const swell=Math.cos(a-tilt+3.63)*Math.sin(PI*u);
    // Extra turns use up more of the released channel. Draw in the
    // outer part of a dense winding so it clears the detached lip.
    const retreat=14*Math.max(0,winding-1)*release*ease(.55,1,u);
    const q=step(innerAnchor,angleOf(a),mix(1.32,radius,u)+shift+
      1.18*Math.sin(PI*u)+pressure*3.7*swell-retreat);
    const v=knot(q,innerWidth*draw(.77,1.37));
    v.hard=hot>.45&&r()<.62;
    if(k){
      const prev=inner.at(-1),len=dist(prev,v);
      // Near the strongest bends a return current nicks the inside
      // of a long run. This keeps the two adjoining strokes distinct.
      if(len>9.5&&r()<.57){
        const nick=step(along(prev,v,r(.36,.69)),angle(prev,v)+direction*PI/2,
          Math.min(4.6,.23*len)*p.jag*(.58+.42*hot));
        inner.push(knot(nick,innerWidth*.86));
      }
    }
    inner.push(v);
  }
  const core=route(inner);
  const split=ease(8.97,10.45,t);
  if(t>=10.62){
    // Two irregular tails keep the winding of the last orbit.
    // Secondary sparks die first and sit farther along the same spiral.
    const after=ease(10.69,12.14,t);
    const remnant=step(originCoil,axis,3.3);
    const centreAngle=angleOf(tilt-2.02-skew-.49*after);
    for(let j=0;j<2;j++){
      const rng=stream(p.seed,440+j);
      const sweep=mix(1.75,.48,after)*rng(.92,1.16);
      const major=8.8+rng(-.5,.5);
      const rip=j?rng(.49,.575):rng(.262,.395);
      const split=after<.6;
      for(let k=0;k<=(split?1:0);k++){
        const line=c.part('ash.'+(j+2*k),'scraps');
        const lo=k?rip+.082:0;
        const hi=split&&!k?rip-.082:1;
        let prev;
        for(let b=0;b<=6;b++){
          const u=b/6;
          const a=centreAngle+j*PI+sweep*(mix(lo,hi,u)-.5);
          const v=step(remnant,a,major+rng(-.58,.58)*p.jag);
          const q=knot(v,(1.21-.52*after)*Math.sin(PI*u)**.57);
          if(b)line(prev,q);
          prev=q;
        }
      }
    }
    return;
  }
  const fold=buckles(inner,innerAnchor,angleOf(tilt),direction,p,t,ease(6.92,5.6,t));
  const pieces=4;
  const tear=k=>{
    const br=stream(p.seed,7100+k);
    const birth=k%2?br(6.07,6.51):br(4.16,5.47);
    return ease(birth,birth+1.2,t);
  };
  for(let j=0;j<pieces;j++){
    const rng=stream(p.seed,440+j);

    const a=j/pieces,b=(j+1)/pieces;
    const shutter=split*rng(.012,.041);
    const lo=core.len*(a+(j?shutter:0)),hi=core.len*(b-(j<pieces-1?shutter:0));
    const line=fold(c.part('coil.'+j));
    const broken=j===pieces-1&&t>=4.55&&tear(0)>0;
    const stroke=core.slice(lo,hi,j?split:1,j<pieces-1?split:broken?1:release);
    ink(broken?nib(line,stroke,false,true):line,stroke,draw,p.jag*.74,1.26+cold);
  }

  // The outer wave follows an asymmetric shell. A high horn folds
  // into a trough. Across the crest, a long straight side bypasses
  // one bend before the current hooks back toward the preceding turn.
  const rim=[];
  const hotWidth=(.38*hot+1.95)*(1+.297*ease(3.3,5.4,t));
  const folds=Math.floor(plan(12,15));
  const mouth=plan(.38,.49);
  const lean=plan(-.18,.22);
  const wide=plan(.88,1.09);
  const joinR=reach;
  const pin=polar(join,joinR);
  rim.push(knot(pin,hotWidth*.67));
  // The top horn doubles back over the open mouth before rising.
  // Let the shelf follow the size of the incoming turn.
  const hinge=mix(tilt,impact,.54);
  const notch=polar(hinge,joinR+.023*R);
  const ledge=polar(hinge-.129,joinR+.151*R);
  rim.push(knot(notch,hotWidth*.64),knot(ledge,hotWidth*.56));
  function shell(f){
    const a=impact+f*(TAU+tilt-impact);
    const flank=Math.max(0,Math.cos(a-phase+3.82))**5;
    const side=Math.cos(a-phase+3.82);
    const round=.988+.043*Math.sin(3*a+lean)+skew*.13*side+.041*side;
    // A compressed flank and a long flat face. The pressure front
    // keeps its eccentricity when the arc goes dark between bends.
    const flat=wide*1.138/(.945+.055*side);
    const r=R*(mix(round,flat,flank)-.13*release*Math.max(0,Math.sin(a-phase+3.82)));
    return {a,r};
  }
  for(let k=0;k<=folds;k++){
    const sh=stream(p.seed,711+k);
    const f=k===0||k===folds?k/folds:(k+sh(-.22,.22)+draw(-.09,.09))/folds;
    const {a,r}=shell(f);
    const bend=sh(-3.8,4.2)+draw(-1.8,1.8)*(1-release*.76);
    const out=k===0?R*1.075:k===folds?R*.898:r+p.jag*bend;
    const v=knot(polar(a,out),hotWidth*sh(.73,1.11));
    v.hard=sh()<.79||k===0;
    rim.push(v);
    if(k===folds)break;
    const hook=Math.abs(k-Math.round(folds*mouth))<.5;
    const dent=sh()<.43;
    const shoulder=k===Math.round(folds*.15);
    if(hook||dent||!k||shoulder){
      const gap=(TAU+tilt-impact)/folds;
      const depth=hook?R*.26:shoulder?R*.19:sh(4.1,7.3)*p.jag;
      const g=a+gap*sh(.24,.51);
      const valley=polar(g,r-depth);
      if(hook){
        // Curl the lip back into the next span without closing its eye.
        const size=R*.091;
        const curl=step(valley,angleOf(g),size*.2);
        for(let b=0;b<=6;b++){
          const u=b/6;
          const dir=angleOf(g-1.29-3.98*u);
          rim.push(knot(step(curl,dir,size*(.97-.26*u)),hotWidth*(.37+.19*Math.sin(PI*u))));
        }
      }else rim.push(knot(valley,hotWidth*.52));
    }
  }
  // A broken return follows the outer side of the horn. Keep enough
  // room for the inner shelf when the size control is reduced.
  const tail=polar(tilt+(impact-tilt)*.36,R*.946);
  rim.push(knot(tail,hotWidth*.55));
  const rail=route(rim);
  const n=clamp(Math.round(plan(13.2,14.45)*p.scraps),8,14);
  // Clusters of fractures and calmer spans exchange length. Bound the
  // shortest cell to leave a gap when its two neighbours both persist.
  const widths=Array.from({length:n},(_,j)=>{
    const density=stream(p.seed,2801+j);
    return density(.69,1.39)+.25*Math.cos(3*TAU*j/n+skew);
  });
  // Erosion opens wider gaps around the shorter runs. Keep the
  // longest six charged bays, chosen only from the original spacing.
  const preserve=clamp(Math.round(n*.46),4,6);
  const limit=widths.slice().sort((a,b)=>b-a)[preserve-1];
  const peel=ease(6,7,t),flake=ease(7,8,t),fade=ease(8,9,t);
  const unit=rail.len/widths.reduce((x,y)=>x+y);
  const shares=widths.map(v=>v>=limit?1.52:.63);
  const cell=rail.len/shares.reduce((x,y)=>x+y);
  let start=0;
  for(let j=0;j<n;j++){
    const span=mix(unit*widths[j],cell*shares[j],peel);
    const begin=start;
    start+=span;
    const r=stream(p.seed,910+j);
    // Adjacent sectors often empty toward the same charged edge,
    // leaving pairs of short strokes and larger quiet arcs.
    const side=stream(p.seed,3700+Math.floor(j/2))();
    const cluster=((j%2===0)===(side<.68))?1:0;
    const bias=mix(r(.24,.76),cluster,.87);
    const end=10.46+r(-.63,.49)+.31*(p.scraps-1);
    if(t>=end)continue;
    const splitAt=k=>k===n?1:Math.sqrt(k===n-1?ease(2.4,3.6,t):tear(k));
    const left=splitAt(j),right=splitAt(j+1);
    const clearance=k=>stream(p.seed,111+k)(1.6,2.83);
    const pre=mix(span*.09,j?clearance(j):4.12,ease(5,6,t));
    const post=mix(span*.09,clearance(j+1),ease(5,6,t));
    const line=c.part('rim.'+j,'scraps');
    if(!peel){
      const open=t>=4.55;
      const gap=u=>open&&u>0?1:u;
      const path=rail.slice(begin+pre*gap(left),start-post*gap(right),gap(left),gap(right));
      const sharp=nib(line,path,left>0,right>0);
      const load=1+.119*ease(4,5,t)-.36*ease(5,6,t);
      if(open)path.forEach((q,i)=>{
        const joint=!i||i===path.length-1;
        q.r*=load*(joint?.75:1);
        if(!joint&&q.r>2.1)q.hard=true;
      });
      ink(open?sharp:line,path,draw,p.jag*.9,1.7);
    }else{
      const big=widths[j]>=limit;
      const long=big?r(30.5,40.9):r(9.6,14.4);
      const chip=r(10.4,14.12);
      const short=r(5.67,7.17)*(1-.19*ease(9,10.34,t));
      const len=Math.min(span-pre-post,mix(mix(long,chip,flake),short,fade));
      const x=begin+pre+(span-pre-post-len)*bias;
      // The short strokes lose a larger fraction of their width at
      // the two points. Compensate without adding a terminal disk.
      const load=mix(big?.945:1.282,1.21,flake)-.132*fade-.112*ease(9,10.29,t);
      filament(line,rail,x,x+len,r,p,load);
    }
  }
}

function scene(input,i){
  const p={...params,...input};
  p.sub=clamp(Math.round(p.sub),1,8);
  if(i<0||i>=15*p.sub)return [];
  for(const k of ['size','thickness','jag','speed','scraps'])p[k]=clamp(p[k],.5,1.5);
  p.turns=clamp(p.turns,1.45,3.1);
  const time=Math.floor(i/p.sub);
  const t=time*p.speed/(1+(p.speed-1)*time/14);
  if(t>=13)return [];
  const c=collector(p);
  const plan=stream(p.seed,1);
  const phase=plan(0,TAU);
  const centre=pt(0,0);
  const exposure=Math.floor(time);
  if(t<2.6)flower(c,p,t,centre,phase,exposure);
  else coil(c,p,t,centre,phase,exposure);
  const objects=c.objects.filter(o=>o.lines.length);
  if(objects.length)sealJunctions(objects);
  return objects;
}
// A subpixel cusp between overlapping blades can isolate one or two dark
// centres on the sampling grid. Find enclosed gaps by scanline connectivity.
// Give their nearest sweep a small round fillet BEFORE separating groups.
// No threshold correction in frames(), nor painting over a sampled field.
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
  return areas.some((size,id)=>id>0 && size>36);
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
  return Array.from({length:15*clamp(Math.round(p.sub??1),1,8)},(_,i)=>{
    const {body}=field(p,i), data=new Uint8Array(N);
    for(let j=0;j<N;j++)data[j]=+(body[j]>0);
    return {w,h,data};
  });
}
module.exports={params,frames,field,fieldGroup,fieldMass,masses,origin};


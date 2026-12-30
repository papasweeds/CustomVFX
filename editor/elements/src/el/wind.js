'use strict'
// Polar emitter. Each row describes one material element in a sector.
// Radius and distances in drawing units. Positive azimuth is clockwise.
// q=0 is the end of winding. Life, release and delay use moving exposures.
function mass(id,group,kind,start,az,rad,turn,lift,drag,r,len,tilt,bend,decay,end,release,priority=1){
 return {id,group,kind,start,az,rad,turn,lift,drag,r,len,tilt,bend,decay,end,release,priority}
}
const params={
 size:1,width:1,height:1,arms:2,spin:1,burst:1,thickness:1,
 feather:1,puff:1,erosion:1,crumbs:1,seed:170,
 flow:{pitch:.234,core:25.67,roll:33,drive:47,drag:.21,shear:.67,
  burn:.224,mist:.291,impulse:.84,innerWidth:3.42,outerWidth:5.59,
  blend:2.45,shade:3.9},
 masses:[
  // name, group, primitive, start, angle, orbit, angular/radial throw, drag,
  // half width/length, tilt, bend, erosion onset, extinction, detachment, detail tier
  mass('coil','arm','spiral',-3,0,0,0,0,0,1,1,0,0,1,4,4),
  mass('plume','shell','feather',-2,-144.158,37.979,39.676,2.132,0.532,2.666,15.72,2.9,3.19,0,1,1),
  mass('root','shell','joint',-2,-143.165,34.471,20.359,0,0.499,3.5,9,48,2.57,0,1,1),
  mass('barb','arm','tooth',-2,17.4,34.65,13.3,3.1,0.684,2.05,13.3,16,-.26,0,1,1),
  mass('return','arm','link',0,-21.8,25.7,0,0,0,2.4,12.24,53.22,-1.161,0,1,1),
  // Side head and its wake
  mass('nose','arm','nose',1,9.954,46.53,15,15.58,0.198,7.23,3.671,-18.36,0.841,4,16.8,11),
  mass('lip','arm','hook',1,11.285,43.062,21.288,12.596,0.193,6.869,6.375,100.94,-1.67,4,14.6,10),
  mass('back','arm','back',1,-1.054,47.15,18.15,20,0.2,5.244,14.515,-6.4,1.62,4,15.3,9),
  mass('heel','arm','foot',1,-21,40.85,22,19.2,0.161,6.43,12.76,23.88,-0.2,5,15.1,6),
  mass('tail','arm','stream',1,-42.704,38,29.8,1.8,0.132,6.439,15.73,22.22,2.08,1,10.7,5),
  mass('bud','arm','bud',3,-8.4,42.15,17,5.8,0.235,4.69,5.48,-29.5,-0.3,5,14.8,7),
  // Three overlapping volumes of the secondary roll, hollowed from inside
  mass('peak','shell','peak',1,-86.015,43.626,52.2,2.62,0.182,5.245,10.915,-1.46,3.581,6,19,11),
  mass('turn','shell','turn',1,-95.301,41.471,51,6.912,0.181,3.926,7.745,19.28,-0.49,6,18,11),
  mass('crest','shell','crest',1,-104.846,42.403,54.512,15.2,0.182,3.609,10,-1.1,1.94,4,16.5,9),
  mass('vane','shell','wake',1,-122.595,36.82,55.5,6,0.299,2.777,14.44,13.22,1.801,4,14.1,5),
  mass('hole','shell','cut',5.4,-66,47,7,0,.5,3.65,4.5,78,0,9.3,12,12),
  // Condensations left along the thin inner spiral
  mass('curl','arm','flake',3,-132.4,30,25.2,-0.432,0.2,3.883,5.76,-28.92,0.059,4,14.7,3,2),
  mass('curl2','arm','flake',3,-96.4,31,31.731,1,0.19,3.19,4.945,-7.4,-0.885,5,14.25,3,2),
  // Ballistic flecks
  mass('flake','crumbs','dot',0,23,38,21,2,.25,1,3.4,7,0,0,6,0,2),
  mass('kink','crumbs','dot',3,0,27,15,1,.25,1.15,2.9,7,0,3,8,3,2),
  
  mass('splinter','crumbs','dot',5,-22,51,10,5,.25,1.5,4,5,0,5,12,5,2),
  mass('orb','crumbs','dot',8,-69,42.4,9,2,.25,2.1,2.9,47,0,8,15,8,2),
  mass('rim','crumbs','dot',9,18,62,2,4,.25,1.65,3.8,-5,0,9,16,9,2)
 ]
}
const w=609,h=348,N=w*h,D=Math.PI/180
const {sin,cos,exp,sqrt,max,min,abs,pow,PI}=Math
const clamp=x=>max(0,min(1,x)),mix=(x,y,u)=>x+(y-x)*u
const S=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const bell=x=>exp(-x*x)
const softcap=(x,b,k)=>min(x,b)-k*Math.log1p(exp(-abs(x-b)/k))
const travel=(age,k)=>1-exp(-k*max(0,age))
const clock=i=>min(3,i)+max(0,min(8,i)-4)+max(0,i-9)
function hash(x){
 x=Math.imul(x^(x>>>16),0x7feb352d)
 x=Math.imul(x^(x>>>15),0x846ca68b)
 return (x^(x>>>16))/2147483648
}
// Randomize initial conditions, not the sampling of individual frames.
// Zero phase of the generator is the symmetric drawing.
function emit(p,arm){
 const seed=Math.round(p.seed)-170
 const rand=n=>hash(Math.imul(seed,7919+arm*379+97*n))
 const phase=hash(seed*3127)*36
 const lobes=['arm','shell'].map((_,k)=>({
  rotation:phase+rand(2+k)*20, scale:1+rand(4+k)*.31, lift:rand(6+k)*5,
  speed:1+rand(8+k)*.25,tear:rand(10+k)*1.45
 }))
 return p.masses.flatMap((s,i)=>{
  const g=lobes[+(s.group==='shell')],j=21+i*7
  const dot=s.kind==='dot',cut=s.kind==='cut',early=s.start<=0&&!dot
  if(dot&&rand(j)<-.58)return []
  const turn=(early?phase+(s.kind==='spiral'?0:g.rotation-phase)*.56:g.rotation)+(dot?28:early?7:cut?6:1.8)*rand(j+1)
  const size=early?1+.18*rand(j+3):g.scale*(1+.09*rand(j+3))
  const shift=early||s.kind==='spiral'?0:g.tear
  return [{...s,az:s.az+turn,rotation:turn,rad:s.rad+(early?0:g.lift)+(dot?6:cut?2:.5)*rand(j+2),
   turn:s.turn*(early?1:g.speed),r:s.r*size,len:s.len*(.6+.4*size),
   end:s.end+shift*(dot?.46:.4),release:s.kind==='wake'?max(5,s.release+shift):s.release+shift,
   decay:s.decay+shift,start:s.start+(cut?shift*.7:0)}]
 })
}
// Reserve a channel for the entire lifetime of an emitter. With slow
// erosion a few optional flecks may otherwise exceed the bone budget.
function allocate(list,count,rate){
 const occupied=new Uint8Array(18),out=[]
 for(const s of list){
  if(s.priority>5-count)continue
  if(count===4&&s.kind==='bud'||count===3&&(s.id==='curl2'||s.kind==='dot'&&!['flake','orb'].includes(s.id)))continue
  if(s.kind==='cut'){out.push(s);continue}
  const a=Math.ceil(s.start+3),end=s.end>3?3+(s.end-3)/(1+.55*(rate-1)):s.end
  const b=min(18,Math.ceil(end+3))
  if(occupied.subarray(a,b).some(v=>v>=Math.floor(40/count)))continue
  for(let j=a;j<b;j++)occupied[j]++
  out.push(s)
 }
 return out
}
function generate(opts,i){
 const p={...params,...opts},c={...params.flow,...p.flow}
 const t=clock(i),q=t-4,age=max(0,q),e=max(0,q-3)*(1+.55*(p.erosion-1))
 const count=min(4,max(2,Math.round(p.arms))),sector=360/count
 const diff=abs(p.spin)-1,sign=p.spin<0?-1:1
 const wind=travel(t,.32),decay=travel(age,c.drag)
 const rad=1+(p.burst-1)*(.34+.45*travel(age,.42))
 const zoom=min(count===2?1:.78,1.39/(p.width*p.size*rad))
 const sx=p.width*p.size*rad*zoom,sy=min(1.16,p.height*p.size*rad*zoom)
 const thick=p.thickness*pow(2/count,.49)*(mix(1,c.impulse,S(0,.8,q)*(1-S(1,3,q)))-c.burn*S(0,2.2,e)-c.mist*S(7.8,9.4,e))
 const shapes=[],nodes=[]
 const model={shapes,nodes,c,sx,sy,q,t}
 if(i<=0||i>=21)return model
 const drag=travel(t-2,c.shear),u=clamp(t-1)
 const head=-3+u*(123+c.drive*2*travel(t-2,.49))
 const root=mix(-153,-119+19*(t-2),u)
 function radius(a){
  const core=c.core+1.9*(1-drag)+a*c.pitch+2.95*bell((a+120)/40)-1.19*bell((a+47)/29)*(1-drag)
  const cap=c.roll-3.96*drag+(0.4+5.45*drag)*S(80,112,a)+drag*1.25*S(123,172,a)
  return mix(1+.145*(a+153)-1.14*bell((a+90)/40),softcap(core,cap,1.7),u)
 }
 const erosion=3+(q<3?q-3:e)
 for(let arm=0;arm<count;arm++){
  for(const s of allocate(emit(p,arm),count,p.erosion)){
   const {kind}=s,cut=kind==='cut',dot=kind==='dot'
   if(q<s.start||erosion>=s.end)continue
   const group=dot?'crumbs':s.group+(arm%2?'_b':'_a')
   const id=arm+'/'+s.id
   const free=dot||erosion>=s.release||kind==='spiral'&&q>=3
   const path=[]
   function point(a,r,b){
    const spin=diff*(15+50*wind+15*decay)*(1.14-.007*r)
    const th=(arm*sector+(a+90)*2/count-90+spin-.5*wind)*D
    return {x:r*cos(th)*sign,y:r*sin(th),b}
   }
   function node(pt,angle,stretch,suffix=''){
    nodes.push({id:id+suffix,group,x:pt.x*sx,y:-pt.y*sy,r:pt.b*sqrt(sx*sy),angle,stretch:max(1,stretch),free})
   }
   if(kind==='spiral'){
    const end=mix(head,145,S(0,1,q))
    const n=Math.ceil((end-root)*2.5)
    for(let j=0;j<=n;j++){
     const v=j/n,a=mix(root,end,v)
     const core=c.innerWidth*(.86+.02*drag)*(1-.13*bell((a+75)/19))
     let b=mix(core,c.outerWidth*(.855-.42*drag),S(-30,7,a))+.71*bell((a-12)/20)
     b+=drag*3.53*S(88,116,a)-.75*drag*bell((a-68)/14)
     b*=pow(clamp((a-root)/65)*clamp((end-a)/(33-15*drag)),.56)
     b=mix(2.24*pow(sin(PI*v),.56),b,u)
     b*=1-.18*bell((drag-.56)*5)*S(18,60,a)-.08*u*(1-S(0,.4,drag))
     let r=radius(a)
     if(q>0){
      r=softcap(28-.43*age+.21*a,30+.019*(a-40)+2.5*S(115,145,a),1)
      b=(.81+3.91*exp(-.7*age))*(.79+.18*cos(.117*(a-35))+.165*bell((a-6)/17))
      b*=S(-30+9*age,-7+12*age,a)*S(145,114,a)*(1-S(2,3,q)*(bell((a-94)/10)*1.74+bell((a-21)/6)*1.4+bell((a-77)/6)*1.5))
     }
     if(b>.03)path.push({...point(a+s.rotation,r,b*thick),material:a})
    }
    const guides=q>0||count>2?1:2
    for(let j=0;j<guides;j++){
     const k=q>0?path.findIndex(x=>x.material>=57):Math.floor(path.length*(j+.5)/guides),a=path[k-1],b=path[k+1]
     node(path[k],Math.atan2((a.y-b.y)*sy,(b.x-a.x)*sx),path.length/(guides*14),'/'+(q>0?'thread':j))
    }
    // Both coil guides own some of the junction for mesh overlap.
    for(let j=0;j<guides;j++){
     const from=max(0,Math.floor(j*path.length/guides)-5)
     const to=Math.ceil((j+1)*path.length/guides)+5
     shapes.push({id:id+'/'+(q>0?'thread':j),path:path.slice(from,to),group,free,spiral:true})
    }
    continue
   }
   const elapsed=q-s.start,F=travel(elapsed,s.drag)
   let curvature=0
   let az=s.az+s.turn*F,rho=s.rad+s.lift*F
   let b=s.r,L=s.len,tilt=s.tilt,bend=s.bend,skew=0,power=.5
   const frac=clamp((erosion-s.decay)/max(.01,s.end-s.decay))
   const k=pow(1-frac,.6)
   const roll=travel(elapsed,.58),late=S(3,9,e)
   if(dot){
    curvature=1.6
    power=.66
    b*=p.crumbs*sqrt(1-frac*frac)
    L*=pow(1-frac*frac,.76)
   }else if(cut){
    b*=S(0,2.7,elapsed)*k;L*=S(0,2.7,elapsed)*k
   }else if(s.start<=0){
    b*=p.feather
    if(kind==='feather'){
     b*=.69+.5*drag;L*=.83+.37*drag;skew=.16;power=.82
    }else if(kind==='joint'){
     tilt=47-16*drag;L+=drag*2;power=.73
    }else if(kind==='link'){
     rho+=1.43;tilt=73;az-=.84;L*=.545;skew=.23;power=.88;curvature=-3.65
    }else if(kind==='tooth'){
     b*=.91;skew=.45;power=.93;rho-=3.25*S(.55,.71,drag)
    }
   }else{
    b*=k;L*=pow(k,.81)
    if(['nose','hook','back','foot','peak','turn','crest','bud'].includes(kind))b*=1+.67*(p.puff-1)
    switch(kind){
     case 'nose':
      b*=.81+.46*roll-.19*late;L*=1-.36*late;bend*=.16
      az+=1.8*(1-late);rho+=.45*(1-late)
      break
     case 'hook':
      b*=.65+.40*roll
      az+=2.3*(1-late);tilt+=13+22*late
      L*=1.39-.25*late;skew=.46;power=.84;curvature=-4.7
      break
     case 'back': L*=1-.37*roll-.18*late; b*=1-.35*late;tilt+=4*roll;curvature=3.95;rho-=.7*(1-late);break
     case 'foot': L*=1-.35*roll-.14*late;tilt-=12*roll;curvature=1.42;break
     case 'stream': b*=1-.54*roll;L*=1-.51*roll;power=.87;skew=.23;break
     case 'bud': b*=.8+.2*roll;break
     case 'peak':
      tilt-=52*travel(elapsed-2,.39)
      L*=1-.19*roll; b*=1+.18*roll*(1-late)
      curvature=3.62;skew=-.41*(1-late);power=.85-.25*late
      tilt-=13*(1-S(1.5,4.5,e));rho+=.21*(1-late);break
     case 'turn': tilt+=68*travel(elapsed-3,.32);rho+=1.15*(1-late);L*=1-.18*roll;b*=1+.74*S(1,4,e)*(1-S(5,8,e));bend-=2*S(2,6,e);break
     case 'crest':
      b*=.85+.16*roll;L*=1.1-.39*roll;rho-=2.5*S(2,6,e)
      tilt+=27*S(2,6,e);curvature=2.1;skew=.38;power=.75;break
     case 'wake': power=.98;skew=.39;L*=1.23-.66*roll;curvature=1.94
      tilt+=5.4*(1-late);rho-=.54*(1-late);break
     case 'flake':{
      const pinch=1-S(0,2,e)
      L*=1+.69*pinch;b*=1-.52*pinch
      tilt*=1-.66*pinch;curvature=1.65;skew=.26;power=.88
      break
     }
    }
   }
   // Stretch the final fragments along the flow, then taper their tips.
   if(!cut&&s.start>0){
    const arc=S(3.6,8,e)
    L*=1+.21*arc;b*=1-.18*arc
    // The last fragments are short flung crescents, each with two
    // pointed ends. Preserve tangential separation as the curl opens.
    const drift=S(4,11,e)
    if(kind==='nose'){
     L=max(L,5.45*arc*k**.33)
     rho+=3.35*drift;az+=3.75*drift;tilt-=11*arc
     curvature=4.6*arc
    }
    if(kind==='hook'){az+=3*drift;rho-=1.25*drift}
    if(kind==='foot'){az+=2.4*drift;curvature+=3*arc}
    if(kind==='back')az-=2.1*drift
    if(kind==='turn'){rho-=1.25*drift;tilt-=22*arc;curvature=-6.6*arc; L*=1-.13*arc}
    if(kind==='peak'){rho-=2*drift;L*=1-.25*arc;tilt-=9*arc}
    if(kind==='crest'){rho-=.85*drift;az-=4.8*drift}
    if(kind==='bud')curvature=5*arc
    power=mix(power,.78,arc)
    if(!curvature)curvature=(tilt>48?-1:1)*arc*2.7
    else curvature*=1+.5*arc
   }
   b*=thick
   if(b<.255)continue
   L=max(b,L*sqrt(2/count))
   bend*=min(1,L/s.len)**2
   // A small fragment needs a tighter radius than the full vortex
   // for its two points to remain legible at playback size.
   const fray=S(4,8,e)
   if(!cut&&s.start>0&&fray>0){
    if(!dot){
     const arcLike=['flake','bud','foot','nose','wake','crest','back'].includes(kind)
     if(arcLike)tilt=mix(tilt,tilt*.25,fray)
     if(kind==='turn')tilt+=19*fray
     if(kind==='peak')tilt-=10*fray
    }
    const ratio=dot?1.56:1.22
    const shrink=1+fray*max(0,1.98*b/L-1)*.78
    L*=shrink;b/=shrink
    const bendRadius=max(L*ratio,2.1*b)
    const signBend=curvature<0?-1:1
    curvature=mix(curvature,signBend*rho/bendRadius,fray)
   }
   const arc=curvature?Math.sign(curvature)*max(rho/abs(curvature),L*.75,b*1.4):0
   const center=point(az,rho,b)
   const axis=(arm*sector+(az+90)*2/count+diff*(15+50*wind+15*decay)*(1.14-.007*rho)-.5*wind-tilt)*D
   const tx=cos(axis)*sign,ty=sin(axis)
   const X=tx*sx,Y=ty*sy
   if(!cut)node(center,Math.atan2(-Y,X),L*Math.hypot(X,Y)/(b*sqrt(sx*sy)))
   shapes.push({id,group,kind,free,cut,center,tx,ty,sign,L,b,bend,skew,power,arc})
  }
 }
 // Keep the air pocket within the roll. It can pass between emitted
 // centers, but may not hollow out the support of a surviving disk.
 for(const s of shapes)if(s.cut){
  let room=s.L
  for(const a of shapes)if(!a.cut&&a.center){
   const d=Math.hypot(a.center.x-s.center.x,a.center.y-s.center.y)
   room=min(room,max(.01,d-.45))
  }
  s.b=min(s.b,room);s.L=min(s.L,room)
 }
 return model
}
// Fit the complete trajectory once. Scaling all centers AND their radii
// together preserves the curvature of the roll at the edge of the canvas.
let layoutKey,layoutScale
function motion(p,i){
 const key=JSON.stringify(p||params)
 if(key!==layoutKey){
  let extent=0
  for(let f=1;f<21;f++){
   const {shapes,sy}=generate(p,f)
   for(const s of shapes){
    if(s.cut)continue
    if(s.path){
     for(const {y,b} of s.path)extent=max(extent,(abs(y)+b)*sy)
    }else{
     for(let j=-20;j<=20;j++){
      const u=j/20
      const y=s.center.y+s.ty*s.L*u+s.tx*s.sign*s.bend*u*u
      const half=abs(s.tx)*s.b*pow(1-u*u,s.power)*(1+s.skew*u)
      extent=max(extent,(abs(y)+half)*sy)
     }
    }
   }
  }
  layoutKey=key
  layoutScale=min(1,54/extent)
 }
 const m=generate(p,i)
 if(layoutScale<1){
  m.sy*=layoutScale
  for(const n of m.nodes){
   n.y*=layoutScale;n.r*=sqrt(layoutScale)
   const x=cos(n.angle),y=sin(n.angle)*layoutScale
   n.angle=Math.atan2(y,x);n.stretch=max(1,n.stretch*Math.hypot(x,y)/sqrt(layoutScale))
  }
 }
 return m
}
// Union of deformed disks. In tangent coordinates u/v a round head is
// exactly circular when L=b, power=1/2, skew=bend=0.
function fields(m,select,full,opts=params){
 const raw=new Float32Array(N).fill(-9)
 const {shapes,c,sx,sy,q,t}=m
 const body=new Float32Array(N).fill(-9),dark=new Float32Array(N).fill(-9),highlight=new Float32Array(N).fill(-9)
 function paint(x,y,b,s,material){
  const reach=s?s.L+abs(s.bend)+3:b+2
  const x0=max(0,Math.floor(307+3*sx*(x-reach))),x1=min(w-1,Math.ceil(307+3*sx*(x+reach)))
  const y0=max(0,Math.floor(181.5+3*sy*(y-reach))),y1=min(h-1,Math.ceil(181.5+3*sy*(y+reach)))
  const join=s&&(s.kind==='back'||s.kind==='hook')?1.62-.62*S(3,6,q):1
  const blend=s?.kind==="link"?3.35:s?min(b*.82,c.blend*join)*(q<=0?.46:.83):0
  // A polar ellipse flattens where its inner edge cancels the bend.
  // Sweep the ends farther into the curl and soften the convex shoulder.
  const thread=s?.kind==='flake'
  const rolls=s&&(s.kind==='hook'||s.kind==='peak')
  const tail=s&&(s.kind==='foot'||s.kind==='bud')
  const sweep=s?.arc ? s.L/abs(s.arc) : 0
  const curl=sweep&&q>0&&!s.cut ? Math.sign(s.arc)*S(.18,.78,sweep)*min(1,1.6*b/s.L) : 0
  const tipBend=thread ? -.32+1.2*S(.32,.72,sweep) : tail ? .43*S(.26,.66,sweep) : 0
  // Local light basis. The two rolls keep opposite normals even after
  // separation. Evaluate the same bent coordinates as the material.
  const lit=!full&&q>0&&s&&!s.cut&&s.kind!=='dot'
  const side=lit&&(s.group.startsWith('shell')||s.kind==='flake')?1:-1
  const R=lit?max(.001,Math.hypot(x,y)):1
  const along=lit?side*(x*s.tx+y*s.ty)/R:0
  const across=lit?side*(x*s.ty-y*s.tx)*s.sign/R:0
  const slim=1-S(1.6,3.9,b)
  const width=(side>0 ? .282 : .291)+.065*slim-(thread ? .009 : 0)+(tail ? .019 : 0)
  const softness=side>0 ? .37 : .51
  for(let j=y0;j<=y1;j++){
   const dy=(j-181.5)/(3*sy)-y
   for(let i=x0,k=j*w+i;i<=x1;i++,k++){
    const dx=(i-307)/(3*sx)-x
    if(!s){
     const f=b-sqrt(dx*dx+dy*dy)
     if(!full&&q>0&&f>raw[k]&&f>0){
      // The thin spiral remains on the outer-lit side as it breaks.
      const n=(dx*x+dy*y)/(b*Math.hypot(x,y))
      const wave=cos((material-42)*.14)
      dark[k]=.191+.17*wave+.068*bell((material-36)/27)-abs(n-.34-.09*wave)
     }
     raw[k]=max(raw[k],f);body[k]=max(body[k],f)
     continue
    }
    let u=(dx*s.tx+dy*s.ty)/s.L
    let v=(dx*s.ty-dy*s.tx)*s.sign
    if(s.arc){
     const chord=u*s.L,normal=v+s.arc,dir=Math.sign(s.arc)
     u=Math.atan2(dir*chord,dir*normal)*s.arc/s.L
     if(rolls&&s.skew*u<0)u/=1+.205*S(.24,1.3,abs(u))
     v=(dir*sqrt(chord*chord+normal*normal)-s.arc)/b
    }else v=(v+s.bend*u*u)/b
    const a=u*u
    if(curl){
     const tip=min(1,a)
     v+=curl*(.25*tip-.055+(.11*tip-.07)*rolls)
     v+=tipBend*(tip-.22)
    }
    if(s.kind==='back')v+=.12*u*min(1,a)
    const l=v/(1+s.skew*max(-1,min(1,u)))*(rolls&&s.skew*u<0?1+.25*min(1,a):1)
    const f=b*(1-sqrt(a+(s.power===.5?l*l:pow(abs(l),1/s.power))))
    if(s.cut){body[k]=min(body[k],-f);continue}
    if(lit&&f> -1.8){
     // A curved pool, broad in the middle, with two thin points.
     const r=along*u+across*l,p=across*u-along*l
     const offset=(side>0 ? .36 : .445)-.16*slim+.09*sin(5*p)-.12*p*p
     const ink=width-sqrt((r-offset)**2+.18*p*p)
     const edge=min(ink,.56+f/b)-.51*(1-S(.78,1.47,b))
     const overlap=max(0,softness-abs(edge-dark[k]))
     dark[k]=max(dark[k],edge)+overlap*overlap/(4*softness)
    }
    raw[k]=max(raw[k],f)
    const d=f< -5?0:max(0,blend-abs(f-body[k]))
    body[k]=max(f,body[k])+d*d/(4*blend)
   }
  }
 }
 for(const s of shapes){
  if(s.cut||select&&!select(s))continue
  if(s.path)for(const {x,y,b,material} of s.path)paint(x,y,b,null,material)
  else paint(s.center.x,s.center.y,s.b,s)
 }
 // Carry the same smooth-junction correction and hole to every layer.
 // A winning contributor gets the exact final Float32 value. Other
 // contributors keep the difference between their field and the winner.
 if(full){
  for(let k=0;k<N;k++){
   if(raw[k]===-9){body[k]=-9;continue}
   body[k]=raw[k]===full.raw[k]?full.body[k]:min(full.body[k],raw[k]+(full.uncut[k]-full.raw[k]))
   dark[k]=min(body[k],full.dark[k])
  }
  return {w,h,body,dark,highlight,shadow:dark,light:highlight}
 }
 const uncut=body.slice()
 for(const s of shapes)if(s.cut)paint(s.center.x,s.center.y,s.b,s)
 // Close only enclosed raster pinholes. Test four-connected voids
 // with a bounded flood, leaving open notches and air pockets intact.
 const pocket=[]
 for(let k=w+1;k<N-w-1;k++){
  if(body[k]>0||body[k-1]<=0||body[k-w]<=0)continue
  pocket.length=0;pocket.push(k)
  for(let j=0;j<pocket.length&&pocket.length<=3;j++){
   const a=pocket[j]
   for(const t of [a-1,a+1,a-w,a+w])if(body[t]<=0&&!pocket.includes(t))pocket.push(t)
  }
  if(pocket.length<=3)for(const t of pocket)uncut[t]=body[t]=.12
 }
 // Map the paint on the winding spiral back to emitter space.
 const spin=opts?.spin??1,count=min(4,max(2,Math.round(opts?.arms??2)))
 const phase=hash((Math.round(opts?.seed??params.seed)-170)*3127)*36
 const angularSpeed=(abs(spin)-1)*(15+50*travel(t,.32))
 function sample(x,y){
  const i=Math.floor(x),j=Math.floor(y)
  if(i<0||j<0||i>=w-1||j>=h-1)return -9
  const k=j*w+i
  return mix(mix(body[k],body[k+1],x-i),mix(body[k+w],body[k+w+1],x-i),y-j)
 }
 for(let k=0;k<N;k++)if(body[k]>-2){
  const i=k%w,j=k/w|0,x=(i-307)/(3*sx),y=(j-181.5)/(3*sy)
  const R=sqrt(x*x+y*y)+.001
  let shade=-9
  if(q>0){
   dark[k]=max(-9,3*dark[k])
   continue
  }else if(t===1)shade=-sample(i-6*x/R,j-6*y/R)
  if(t>1){
   const angle=Math.atan2(y,spin<0?-x:x)/D-angularSpeed*(1.14-.007*R)
   const a=((angle+90)*count/2-90-phase+1080)%180
   const drag=travel(t-2,.67)
   const ridge=32.6-3.45*drag+1.2*cos((a-40)*D*3)
   const patch=R-ridge-.56*sin(.16*a)-.018*max(0,a-69-15*drag)**2-.028*max(0,30-a)**2
   const inner=min(29-R, R-13,(a-125)*.28, -sample(i-8.1*sx*x/R,j-8.1*sy*y/R))
   const bend=(a-112-49*drag)/(17-3*drag)
   const fold=2.2-2.45*bend*bend-abs(R-(35-6.1*drag+1.25*bend))
   shade=max(patch,inner,fold)
  }
  dark[k]=shade
 }
 finishInk(body,dark,q>0 ? .41 : .58,q>0 ? (c.shade-3.9)*.3 : 0)
 return {w,h,body,dark,highlight,shadow:dark,light:highlight,raw,uncut}
}
// Merging or clipping a lobe changes its visible area. Allow a small
// adjustment of penumbra thickness on the exposed surface, without
// relocating the lobe. Let it fade naturally on narrow fragments.
function finishInk(body,dark,rim,bias){
 const seen=new Uint8Array(N),part=[]
 for(let k=0;k<N;k++){
  if(body[k]<=0){dark[k]=min(body[k]-rim,dark[k]);continue}
  if(seen[k])continue
  part.length=0;part.push(k);seen[k]=1
  let area=0
  for(let j=0;j<part.length;j++){
   const a=part[j]
   if(body[a]>rim&&dark[a]>0)area++
   for(const t of [a-1,a+1,a-w,a+w])if(!seen[t]&&body[t]>0){
    seen[t]=1;part.push(t)
   }
  }
  const n=part.length,portion=area/n
  const goal=min(.293,max(.208,portion))
  let shift=0
  if(goal!==portion&&n>360){
   const scores=part.filter(t=>body[t]>rim).map(t=>dark[t]).sort((x,y)=>y-x)
   const edge=scores[Math.floor(n*goal)]
   if(edge!==undefined)shift=max(-.24,min(.24,-edge))*S(360,800,n)
  }
  for(const t of part)dark[t]=min(body[t]-rim,dark[t]+shift+bias)
 }
}
function field(p,i){
 const {raw,uncut,...result}=fields(motion(p,i),null,null,p)
 return result
}
// One frame of shared junctions. The caller never receives cached buffers.
let lastKey,lastFrame,lastFull
function layer(p,i,select){
 const key=JSON.stringify([p||params,i])
 if(lastKey!==key){
  lastFrame=motion(p,i)
  lastFull=fields(lastFrame,null,null,p)
  lastKey=key
 }
 return fields(lastFrame,select,lastFull)
}
function fieldGroup(p,i,g){return layer(p,i,s=>s.group===g&&!s.free)}
function fieldMass(p,i,id){return layer(p,i,s=>s.id===id)}
function masses(p,i){return motion(p,i).nodes}
function frames(p=params){
 return Array.from({length:21},(_,i)=>{
  const {body,dark}=field(p,i),data=new Uint8Array(N)
  for(let k=0;k<N;k++)data[k]=body[k]>0?dark[k]>0?2:1:0
  return {w,h,data}
 })
}
module.exports={unscaledMotion:generate,motion,params,frames,field,fieldGroup,fieldMass,masses}

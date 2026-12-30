'use strict'
// Gale. Angles advance clockwise from the zenith on paper.
// All lengths up to project() are in drawing points.
const KEEP=require('./keep.js')
const params={size:1,turns:1,thickness:1,speed:1,bites:1,erosion:1,seed:1,sub:2}
const origin={x:78,y:61}
const w=504,h=390,N=w*h
const {min,max,sin,cos,PI,exp,sqrt,abs,hypot,pow}=Math
const D=PI/180
const clamp=(x,l=0,r=1)=>max(l,min(r,x))
const mix=(a,b,t)=>a+(b-a)*t
const S=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const bell=x=>exp(-x*x)
const range=(n,f)=>Array.from({length:n},(_,k)=>f(k))
const ramp=(x,k=.48)=>x<=-k?0:x>=k?x:(x+k)**2/(4*k)
const cap=(a,b,k)=>a-ramp(a-b,k)
const resolution=p=>max(1,Math.round(p?.sub??params.sub))
function noise(seed,k){
  let a=Math.imul(Math.round(seed*4096)^Math.imul(k+1,0x9e3779b9),0x21f0aaad)
  a=Math.imul(a^a>>>16,0x735a2d97)
  return ((a^a>>>15)>>>0)/2147483648-1
}
// Each pressure maximum has a material coordinate, two swept lips and
// its own decay. Narrower intervals in between are the first to open.
function emission(p){
  const v={...params,...p},R=k=>noise(v.seed,k)
  const yaw=R(0)*11+R(4)*27+R(6)*28,lean=R(4)*.08
  const shift=R(6)*11, pitch=R(8)*11
  const short=R(2)<-.55||R(8)>.52,extra=short&&R(3)<-.18
  const split=42+13*R(12),heel=133+pitch
  const roll=262+17*(v.turns-1)+R(4)*12
  const end=short?231+pitch:roll
  const zones=[]
  function add(id,a,b,peak,depth,life,release){
    const k=zones.length*6+20
    const c=clamp(peak+R(k)*5,a+9,b-9)
    zones.push({id,a,b,c,depth:depth*(1+.14*R(k+1)),life:life+.39*R(k+2),
      release:release+.51*R(k+3),skew:R(k+4),edge:R(k+5)})
  }
  const top=-27+4*R(0)
  add('wake',-94,top,-48,4,9.4,0)
  add('crest',top,split,1+shift,9,14.32,7.3)
  add('billow',split,heel,84+shift,12,17.19,9.9)
  if(extra){
    add('eddy',heel,heel+39,heel+18,5,12.4,8.7)
    add('bank',heel+39,210,189,6,13.49,9.4)
  }else add('bank',heel,short?end:205,169+pitch,5.6,13.39,9.4)
  if(!short)add('spur',extra?210:205,end,228+pitch,4.7,12.18,9.5)
  return {v,R,yaw,lean,zones,end}
}
function design(e,timeIn){
  const {v,R,yaw,lean,zones,end}=e
  const flow=at=>{
    const T=at+(v.speed-1)*cap(ramp(at+.2),5,1)*(1-S(7,16.4,at))
    // The flow loses speed after the lower web opens.
    const frame=T-.217*ramp(T-8.14,.97)-.475*ramp(T-9.62,.89)+.351*ramp(T-11.46,1.16)
    // Continuous time of the vortex, the film and the evaporating tip.
    const clock=frame-.32*ramp(frame-9.04,.84)+.059*ramp(frame-11.63,1.1)
      -.035*ramp(frame-13.25,.85)+.2*ramp(frame-14.98,.95)-.22*ramp(frame-15.86,.68)
    // As pressure is lost the return slows, but residual tips evaporate.
    const time=clock+.11*S(5.78,9.16,clock)-.396*ramp(clock-9.12,.74)
      -.135*ramp(clock-12.4,1.18)+.65*ramp(clock-15.03,.72)
    // Damped launch, then erosion on a second clock. Both clocks converge
    // at the last wisp. Changing the sampling rate never changes the clocks.
    const launch=time+.54*S(-.26,3.18,time)*(1-S(2.6,5.23,time))-.075*bell((time-3.45)/.59)
    return .212*S(2.48,2.98,T)*(1-S(2.84,4,T))+launch+.27*S(4,7.5,launch)-.447*ramp(launch-7.36,.88)-.212*ramp(launch-8.86,.94)+.041*ramp(launch-11.5,1.1)
  }
  const t=flow(timeIn)
  // Erosion reads the same flow earlier or later in real time and meets it
  // again on the last drawing, so both extremes keep an even decay.
  const erodeAt=timeIn+(v.erosion-1)*4.5*S(2.5,9,timeIn)*(1-S(9,16.4,timeIn))
  const elapsed=flow(erodeAt)
  // The thin film stops expanding before the pressure peaks disappear.
  // Once free, each band dries at its own rate along the flow.
  const drying=ramp(erodeAt-11.27,.27)
  const d=elapsed-.078*drying-.012*ramp(drying-1.2,.6)
  const filmAge=d
  const thick=v.thickness*(1+.08*R(0)),bite=v.bites
  const swell=S(-.1,3.68,t),open=S(1.97,4.03,t),ease=S(2.3,7.5,t)
  const hollow=S(2.24,5.4,d), fray=S(4.25,10.5,d)
  const turns=v.turns-1
  const cx=78+8*(1-S(-.36,2.8,t)),cy=61+11*(1-S(-.15,2.54,t))
  const bud=S(.95,2.46,t)*(1-S(2.11,3.65,t))
  const nose=cap(66+9*bud+(55+turns*34)*t+13*bell((t-1)/.57)-17*bell((t-2.27)/.58),end,26)
  const tail=cap(16+(21+turns*12)*t+3*bell((t-2.85)/.93),94,10)
  const pieces=[]
  // Co-moving bank, with a separate return on the upper left. At pressure
  // release the air eats in from the inside while the thicker ridges lag.
  function point(s,r){
    const a=s*D
    let x=cx+r*sin(a),y=cy-r*cos(a)
    if(s< -23){
      const u=-(s+29)*.048
      const b=(r-49)*.93
      const f=S(1.99,3.99,t)*S(-23,-42,s)
      x=mix(x,cx-23-(23+b)*sin(u),f)
      y=mix(y,cy-27-(16+b)*cos(u),f)
    }
    return [x,y]
  }
  function transform(x,y){
    const dx=x-origin.x,dy=y-origin.y
    const a=D*(yaw*(.35+.65*swell)+turns*47*swell)
    const shear=lean*swell
    return [origin.x+dx*cos(a)-dy*(sin(a)+shear),
            origin.y+dx*(sin(a)-shear*.38)+dy*cos(a)]
  }
  // Independent edges allow the inside corner to lift before the outside
  // corner tears. The ink follows the same sections throughout a turn.
  function stroke(id,group,lo,hi,section,side,owner){
    if(hi<=lo+.025)return
    const steps=max(24,2*Math.ceil((hi-lo)*1.65))
    const path=[]
    let area=0,L=0
    for(let j=0;j<=steps;j++){
      const s=mix(lo,hi,j/steps),[a,b]=section(s,j/steps)
      const A=transform(...a),B=transform(...b)
      const x=(A[0]+B[0])*.5,y=(A[1]+B[1])*.5,r=hypot(A[0]-B[0],A[1]-B[1])*.5
      if(j){
        const prev=path[j-1],dl=hypot(x-prev.x,y-prev.y)
        area+=dl*(prev.r+r);L+=dl
      }
      path.push({A,B,x,y,r,L})
    }
    if(area<.4)return
    const bias=id==='wake'?.446*(1-S(2.97,9.42,t)):
      id==='crest'?.22*(1-S(2.41,5.92,t)):
      owner>2?-.36*(1-S(2.8,6.79,t)):0
    // In the last stage a narrow remnant reels in lengthwise. Its
    // transverse section survives until the tips are almost together.
    const loss=group==="eye"||id==="billow"?0:S(8,11.5,d)
    if(loss){
      let width=0
      for(const p of path)width=max(width,p.r)
      const close=loss*(1-S(.41,1.25,width))
      const pull=1-.88*close
      const support=1+.32*close
      const pivot=path[Math.round(steps*.48)]
      const X=pivot.x,Y=pivot.y
      for(const p of path){
        const nx=mix(X,p.x,pull),ny=mix(Y,p.y,pull)
        for(const q of [p.A,p.B]){
          q[0]=nx+support*(q[0]-p.x);q[1]=ny+support*(q[1]-p.y)
        }
        p.x=nx;p.y=ny;p.r*=support;p.L*=pull
      }
    }
    // Erode along the local tangent faster than across it. The final
    // pinch takes place near the broadest part of each free strip.
    if(id==='wake'){
      const squeeze=.5*S(.025,1.01,drying)
      for(const p of path){
        for(let j=0;j<2;j++){
          const delta=squeeze*(p.A[j]-p.B[j])
          p.A[j]-=delta;p.B[j]+=delta
        }
        p.r*=1-2*squeeze
      }
    }else if(drying>0 && id!=='billow' && id!=='throat'){
      const span=id==='lip'?1.07:id==='hook'?2.39:id==='spur'||id==='eddy'?2.845:
        id==='curl'?3.45:id==='bank'?3.83:4.36
      const duration=span+.025*R(94+owner)
      const u=drying/duration
      let area=0,peak=0
      for(let i=1;i<path.length;i++){
        const p=path[i],q=path[i-1]
        const dx=p.x-q.x,dy=p.y-q.y
        area+=abs(dx*(p.A[1]-p.B[1])-dy*(p.A[0]-p.B[0]))
        peak=max(peak,p.r)
      }
      const pivot={...path[Math.round(steps*(id==='crest'?.252:id==='curl'?.747:id==='hook'?.15:id==='bank'?.419:.49))]}
      const f=1-exp(-.9*drying)
      const rate=(1+.233*(1-u))*u
      const floorArea=(id==="crest"?10.36:7.74)/(id==="bank"||id==="crest"?min(1,v.size)**2:1)
      const keep=exp(-Math.log(max(1,area/floorArea))*rate-5.2*ramp(drying-duration,.124))
      const width=id==="crest"?keep**.52:mix(1,min(1.1,max(keep**.38,min(1.08,1.04/max(.05,peak)))),S(0,.51,drying))
      const pull=keep/width
      const dx=id==="spur"?-1.54:id==="crest"?-2.02:0
      const dy=id==='crest'?-3.65:id==='curl'?1.8:id==='spur'?-1.6:0
      for(const p of path){
        // The thin trailing knot fades in place instead of sliding up the fork.
        const knot=id==='crest'?S(.288,.51,p.L/L):0
        const retract=mix(pull,1,knot*(1-S(2.17,3.93,drying)))
        const support=id==='spur'?1+.215*S(1,.7,v.size)*S(0,.225,drying)*(1-S(.33,.72,drying)):1
        const taper=support*width*(1-knot*S(0,3.04,drying))
        const x=mix(pivot.x,p.x,retract)+f*dx*(1-knot),y=mix(pivot.y,p.y,retract)+f*dy*(1-knot)
        for(const v of [p.A,p.B]){
          v[0]=x+taper*(v[0]-p.x)
          v[1]=y+taper*(v[1]-p.y)
        }
        p.x=x;p.y=y;p.r*=taper;p.L*=retract
      }
    }
    const inset=id==='wake'?.76*S(.9,2.4,t)*(1-S(2.65,4.88,t)):0
    pieces.push({id,group,path,side,dry:S(5.6,8.3,t),guide:.5+bias,inset})
  }
  function radial(s){
    const top=S(69,21,s)

    const core=17+2.96*t+8*S(.38,2.75,t)*(1-top)
    const contour=34.3+14.7*S(38,-21,s)+10.7*S(50,112,s)-3.6*S(139,201,s)-8*S(229,269,s)
    const roll=8.15*bell((s-87)/24)+2.35*bell((s-168)/19)-1.5*bell((s-136)/11)
    const outer=contour+roll
    const pressure=2.35*bell((s-21)/19)-1.9*bell((s-49)/16)
    const lag=5.14+3.8*S(50,8,s)+2*bell((s-104)/15)
    return mix(core,outer-lag*(1-ease)+pressure*(1-ease),S(1.16,3.62,t))
  }
  const rip=zones.map(z=>z.release-(bite-1)*3)
  for(let j=0;j<zones.length;j++){
    const z=zones[j],{a,b,c,id,depth,skew,edge}=z
    const right=id==='billow',up=id==='crest',wake=id==='wake',low=id==='bank',tip=id==='spur'
    const d=right||wake?elapsed:filmAge
    const life=z.life-(low?3.93:tip?3.24:id==="eddy"?.44:wake?.46+max(0,1-bite)*1.1+1.42*max(0,v.thickness-1):0)
    const wear=S(right?7.15:up?6.1:6.95,life,d)
    const fade=clamp((life-d)/(right?9.64:up?7.87:5.85))
    const shrink=1-pow(fade,right?.95:wake?.67:.74)
    const fold=right?S(5.85,15.5,d):up?S(3.2,11.58,d):wear
    const aim=c-(right?32.3:up?14:tip?-3:0)*fold+skew*1.3*wear
      +(right?8.5:up?6.5:0)*(1-S(2.5,6.5,t))
    const gapL=j?S(rip[j]-2.4,rip[j]+.88,d):0
    const gapR=j+1<zones.length?S(rip[j+1]-2.4,rip[j+1]+.88,d):0
    const widthL=mix(11,-3,gapL),widthR=mix(11+(wake?9*(1-S(2.95,5.6,t)):0),-3,gapR)
    const reel=right?S(10.4,16.4,d):0
    // A residual sheet spanning neighbouring pressure ridges drains
    // from right to left. Keep the ends in contact until the neck thins.
    const splitAt=(edge)=>8.52+.21*S(133,205,edge)+.08*skew-.8*(bite-1)
    const linkL=j>=3?S(4,5.62,t)*(1-S(splitAt(a)-.44,splitAt(a)+.36,d)):0
    const linkR=j>=2&&j+1<zones.length?S(4,5.62,t)*(1-S(splitAt(b)-.44,splitAt(b)+.36,d)):0
    const lo=max(-tail,mix(mix(a-(j?widthL:0),aim,wake?shrink*S(4.2,8.7,d):shrink),a-7,linkL))
    const hi=min(nose,mix(mix(b+(j+1<zones.length?widthR:0),aim,wake?shrink*S(4.6,8,d):shrink+.54*reel*(1-shrink)),b+7,linkR))
    if(hi<=lo)continue
    stroke(id,'rim',lo,hi,(s,u)=>{
      const m=s-aim
      const bottom=S(107,152,s)
      const lift=bottom*(1.7+2.1*S(180,229,s))*(1-.68*S(5.85,10,d))
      const radius=radial(s)+lift-3.5*bud*S(108,168,s)+2.12*bell((s-52)/23)*S(1.9,4.4,t)
        -7.7*S(2.12,3.36,t)*(1-S(3.4,6.2,t))*bell((s-93)/26)
      const k=right?22:up?18:low?16:12
      const q=m/(k*(1+.09*skew)*(1-.58*shrink))
      const cut=S(2.02,3.87,t)
      const spike=(x,w)=>pow(max(0,1-abs((q-x)/w)),2.35)
      const shelf=exp(-.79*q**4)
      const lobe=mix(exp(-q*q*.95),shelf,.41*cut*(1-.55*wear))
      const crag=spike(-.72,.76)*(1+.16*edge)
      const horns=crag+(up?.08:right?.08:.5)*spike(.89,.74)
      const lip=spike(1.26,.81)+.52*spike(-1.16,.83)
      const lead=S(38,94,s)
      const early=(6.4+8.31*S(.32,2.32,t))*(1-.72*lead)+1.4*bell((s-88)/24)+1.8*bell((s-165)/34)*S(1.6,3,t)
      const base=5.75-2.51*lead+1.86*bell((s-87)/31)+2.67*bell((s-12)/18)+1.8*bell((s+38)/18)*(1-S(3.3,4.5,t))
      const drain=clamp((.41*hollow+.6*fray)*bite**.64)
      const film=mix(early,base*(1-drain),open)*(1-.7*wear)*(1-.22*bud*S(104,163,s))
      const strength=depth*cut*pow(fade,.88)*(1-(right?.17:.18)*S(5.4,9.9,d))*(1-.23*wear)
        *(1-.14*S(7.86,11.64,d)*(1-S(11.64,14.9,d)))
      const body=strength*lobe*(.83+.095*skew*q+.045*fold+.1*sin(4*q+.3*edge)*wear)
      const accent=strength*cut*(1-.46*wear)*bite
      const sculpt=S(2.82,5.42,t)
      const shell=body+accent*((right?.41:up?.74:low?.22:.65)*horns*sculpt-.14*lip)
      const inner=body*(1-.44*fold)+accent*(up?.56:.21)*lip*sculpt*S(6,9,d)
      const earlyTaper=pow(max(0,sin(PI*clamp((s+tail)/(nose+tail)))),.64)
      const taper=pow(S(-tail,-tail+26,s)*S(nose,nose-28,s),.36)
      const jointL=j?mix(pow(S(0,10,s-lo),.53),pow(S(0,.35,u),.52),gapL):1
      const jointR=j+1<zones.length?mix(pow(S(0,10,hi-s),.53),pow(S(0,.39,1-u),.59),gapR):1
      const env=mix(earlyTaper,taper,S(0,1.4,t))*jointL*jointR*thick*(j>2?S(0,53,hi-lo):1)
      let axis=radius+accent*.07*horns*sculpt
      axis-=5.56*S(-4,-28,s)*(1-open)+1.3*S(80,126,s)*(1-open)
      if(up)axis+=S(2.7,8,t)*(1.35+3.1*lobe)-.74*lip+2.75*wear
      axis+=cut*(1-S(5.8,9,t))*(2.2*bell((s-12)/22)-1.3*bell((s+15)/10))
      if(wake)axis+=2.4*S(2.1,4.76,t)+1.28*lobe-1.1*(1-S(3.1,4.35,t))
      if(low)axis+=1.24*wear-.62*(1-wear)
      if(tip)axis+=2.45*lobe-1.5*S(220,237,s)
      if(right){
        const bank=S(3,9,d)
        axis+=bank*(2.9*lobe+1.68*bell((s-88)/19))
        const curve=57.62-.0127*(s-78)**2-.16*sin((s-61)*.12)
        axis=mix(axis,curve,S(7,11.9,d))
      }
      const torn=S(7,13,d)
      const hook=torn*strength*(.19*q*q+.08*skew*q-.06*sin(4*q))*lobe
      const notch=torn*strength*(.26*bell((q+.5)/.21)+.21*bell((q-.39)/.15))
      axis+=notch*.21
      const scoop=accent*sculpt*(bell((q+1.28)/.42)+.64*bell((q-1.32)/.46))*(up?.33:right?.23:.22)
      axis-=scoop*(1-wear)*.87
      const tongue=tip?3.6*bell((s-249)/8)*cut*(1-S(6,9,d)):0
      const edgeTilt=(right?-.87:.34)*torn*(u-.5)
      const out=max(0,shell+film+tongue)*env*(1+edgeTilt)
      const back=max(0,inner+film+tongue-notch)*env*(1+edgeTilt)
      const drape=accent*.36*sculpt*(crag-(up||right?.18:1)*spike(.89,.82))*(up||right||tip?1:.5)
      const adj=wake?-.55*cut*S(-48,-84,s):tip?.88*cut*S(229,256,s):0
      // The crown is shared by the return and the main bore. The
      // thinning film follows the same pair of cavities across seams.
      const A=point(s-drape,axis-hook+out+adj),B=point(s,axis-hook-back+adj)
      const blend=(p,x,y,f)=>{p[0]=mix(p[0],x,f);p[1]=mix(p[1],y,f)}
      const rise=S(2.26,3.94,t),relief=S(3.32,7.93,t)
      const active=rise*(1-S(6.95,9.32,d))
      const span=S(0,.15,u)*S(1,.85,u)
      const skin=active*span*clamp(thick)
      // Roll the left bank around an oval. Both adjacent strips sample
      // the full arc, including their shared surface at the zenith.
      const oval=S(2.63,4.97,t)
      const reach=9.3+14.3*oval
      const height=6.8+9.2*oval
      const beta=(s+27)*(s< -27?.044:.058)
      const px=cx-1-reach+reach*sin(beta)+2*S(-74,-93,s),py=cy-26-height*cos(beta)+7.45*S(-74,-93,s)
      const fan=S(2.89,4.39,t)
      const seam=S(2.18,3.76,t)*(1-S(6.65,8.1,d))
      if(s<5){
        const h=(1.87+4.55*bell((s+45)/7.8)+1.05*bell((s+62)/15)-1.14*bell((s+27)/8))
          *(1-.84*S(4.25,8.1,d))
        const hood=(11.3*(1-fan)+h*.72+3.23*pow(max(0,1-abs(s+44)/12),2.3)*S(3.22,4.61,t)*(1-S(5.5,8,d)))*thick
        const wing=(hood+5.9*bell((s+57)/21)*(1-S(3.62,4.68,t))+1.65*bell((s+81)/10)*(1-S(4,6,d)))*pow(S(-tail,-tail+25,s),.63)

        const mount=(wake?S(hi,hi-10,s):S(lo,lo+10,s))
        const edge=wing*mount
        const f=seam*S(5,-4,s)
        const x=px+edge*sin(beta)-1.83*bell((s+58)/12)*mount*(1-S(3.93,5.5,t)),y=py-edge*cos(beta)-1.84*bell((s+45)/5.8)*S(3.1,4,t)*(1-S(5.1,6.4,d))
          +2.8*bell((s+34)/10)*S(2.9,4.45,t) - 2.36*bell((s+45)/8)*(1-S(3.4,4.3,t))*(1-S(5,7,d))
        const tangent=px-4.8*edge*bell((s+6)/12)*.08
        blend(B,px,py,f)

        const plane=S(-28,-6,s)
        const crestH=7.35+8*(1-S(3.6,6.54,t))-3.55*pow(S(-11,6,s),.54)
        blend(A,mix(x,tangent,plane),mix(y,crestH,plane),f*(wake?1:S(-4,-23,s)))
      }
      const bore=16.8+14.6*S(-12,112,s)+2.8*S(76,172,s)
        +relief*(7.66+4.73*S(55,115,s)-5.85*S(112,164,s))
        +2.7*S(179,227,s)-4.6*S(230,259,s)-4*(thick-1)
      const meet=bell((s-1)/11)*3.6
      const wall=point(s,bore-meet)
      const core=skin*S(-5,8,s)*S(259,218,s)
      blend(B,...wall,core)
      if((up||right)&&s>=-27&&s<74){
        const corner=1.89,split=-27+corner/.058
        const angle=clamp((s-split)/74)*1.63
        const x=s<split?px:cx-1-reach+reach*sin(corner)+(31+8*relief)*sin(angle)
        const y=s<split?py:cy-26-height*cos(corner)-13*pow(max(0,sin(angle)),.65)+24*(1-cos(angle))
        blend(B,x,y,seam*S(73,41,s)*(up?S(hi,hi-8,s):S(lo,lo+7,s)))
      }
      const tension=S(2.47,3.46,t)*(1-S(4.17,5.76,t))
      const crestFill=6.16*bell((s-17)/23)+4.26*bell((s-78)/28)+3.25*bell((s-154)/27)
      const expand=span*tension*crestFill+1.3*span*rise*(1-S(4,6,t))*bell((s-25)/11)
      A[0]+=expand*sin(s*D);A[1]-=expand*cos(s*D)
      // A reverse claw folded out of the lee side of the lower bank.
      if(tip||low){
        const barb=rise*(1-S(6.65,9.64,d))*span
        const edge=(s-221)/17
        const u=abs(edge)
        const X=cx-13-(edge<0?14:27)*(1-exp(-(edge<0?6:3)*u))
        const Y=cy+50-(edge<0?13:8.4)*(1-exp(-(edge<0?2.6:1.87)*u))-6*u
        blend(A,X,Y,barb*S(1,.29,u))
        const fang=pow(max(0,1-abs(s-248)/14),2.4)
        B[0]+=barb*fang*6.8;B[1]-=barb*fang*5
      }
      // When the film drains, a bent lip remains on each side of
      // the ridge. A tucked leading edge gives each arc its own taper.
      const pull=S(5.66,9.72,d)

      if(up){
        const tooth=pow(max(0,1-abs(q+.39)/.84),2.6)
        const sag=bell((q+.97)/.51)
        A[1]+=span*sculpt*(5.7*sag-4.5*tooth)*(1-.52*wear)
        A[0]-=span*sculpt*2.65*tooth
        const cinch=S(8.33,9.76,d)
        const leanOut=(1-cinch)*12
        const arch=pow(1-S(8.61,life-4.82,d),.56)
        const spread=pow(max(0,sin(PI*u)),.38)*(1.04+18*(u-.52)**2)*arch*thick
        const X=cx+(c-13)*.87+(u-.43)*(8+leanOut)*arch
        const Y=cy-55+(u-.5)*9.3*arch+1.7*arch*sin(PI*u)
        const lift=sin(PI*u)*pull*pow(fade,.67)
        const waist=bell((u-.47)/.14)
        A[1]+=lift*(2.76*waist-4.55*bell((u-.31)/.17))
        B[1]+=lift*(3.15*bell((u-.22)/.17)-1.33*waist)
        A[0]-=lift*3.5*bell((u-.31)/.17)
        B[0]-=lift*5.5*bell((u-.22)/.17)
        // Two pressure peaks open into a pair of cusps. The leading
        // and trailing cheeks hollow out as the membrane drains.
        const hollowing=S(5.86,7.93,d)
        const left=.189+.014*skew,right=.361+.014*edge
        const w=clamp((u-left)/(right-left))
        const dx=(u-left)/left
        const horn=pow(max(0,1-abs(dx)),2.1)
        const freeSide=max(0,(u-right)/(.66-right))
        const arm=clamp((u-right)/(.64-right))
        const topY=cy-57.05+.4*R(30)+.26*wear
        const hX=cx+(c-10.2)*.9
        const radius=17+1.2*edge
        const outerX=hX+radius*w+(dx<0?(-11*dx*dx+3.7*sin(-PI*dx)):0)+16*freeSide**1.71-7*arm-2.9*sin(PI*arm)
        const outerY=topY+2.1*w*w+.84*sin(PI*w)+(dx<0?8.73*(1-horn):0)+17*arm
        const f=hollowing*S(.71,.54,u)
        blend(A,outerX,outerY,f)
        blend(B,hX-11+34*u,topY+8.73+19*u*u,hollowing*S(.41,.22,u))
        const thorn=pow(max(0,1-abs((u-.565)/.178)),2)
        const slit=bell((u-.446)/.077)
        B[0]-=hollowing*(thorn*3.55-slit*1.21)
        B[1]+=hollowing*(thorn*2.56-slit*3.32)
        B[0]+=hollowing*(2.3*bell((u-.466)/.084)-1.2*bell((u-.26)/.13))
        const thin=hollowing*(bell((u-.8)/.166)*.24+.16*bell((u-.438)/.102))
        for(let k=0;k<2;k++){
          const m=thin*(A[k]-B[k]); A[k]-=m; B[k]+=m
        }
        // Retreat toward the horns along the web. The last knot thins
        // in place instead of sliding back along the whole arm.
        const head=S(.53,.23,u)
        const fadeOut=S(8.43+head*.52,9.26+head*.56,d)
        const retract=cinch*head
        const contourScale=(1-.89*fadeOut)*(1-S(9.2,9.72,d)*(1-head))
        const k=1-(1-contourScale)*(1-retract)
        for(let j=0;j<2;j++){
          const delta=(1-k)*.5*(A[j]-B[j])
          A[j]-=delta; B[j]+=delta
        }
        blend(A,X+spread*2.37,Y-spread*.65,retract)
        blend(B,X-spread*2.12,Y+spread*.96,retract)
        const reel=S(8.598,8.951+.019*skew,d)
        for(const p of [A,B]){
          p[0]=mix(p[0],cx+(c-11)*.88,.94*reel)
          p[1]=mix(p[1],cy-54,.6*reel)
        }
      }
      if(low){
        const hull=sin(PI*u)*pull*pow(fade,.55)
        const swell=S(5.82,8.38,d)*(1-S(8.21,9.11,d))*pow(sin(PI*u),2)
        A[1]+=swell*2.9; B[1]-=swell*1.32
        A[1]+=hull*(2.8*bell((u-.48)/.25)-1.5*bell((u-.83)/.18))
        B[1]+=hull*(1.5*bell((u-.48)/.29))
        A[0]-=hull*2.63*bell((u-.51)/.22)
      }
      if(tip){
        const wing=sin(PI*u)*pull*(1-wear*.69)
        const cusp=pow(max(0,1-abs(u-.59)/.31),1.79)
        A[0]-=wing*4*cusp;A[1]+=wing*2.5*cusp
        B[0]+=wing*3.3*bell((u-.38)/.19)
      }
      if(right){
        const sweep=sin(PI*u)*pull*(1-wear*.55)
        const tuck=bell((u-.2)/.16)
        A[0]-=sweep*4*tuck;A[1]-=sweep*5.8*tuck
        B[1]+=sweep*(5.4*bell((u-.13)/.11)-3.4*bell((u-.41)/.23))
        const claw=S(6.1,8.32,d)*(1-S(8.92,9.68,d))
        const fang=pow(max(0,1-abs(u-.185)/.162),2.25)
        B[1]+=claw*(fang*5.94-3.32*bell((u-.29)/.075))
        B[0]+=claw*(fang*2.6+3.31*bell((u-.29)/.082))
        A[0]-=claw*2.42*bell((u-.305)/.056)
        A[1]-=claw*2.19*bell((u-.305)/.056)
        // The head holds its direction while the trailing edge rolls up.
        // Both ends recede along the same shear line. The pressure
        // maximum outlives the strand that trailed behind it.
        const settle=S(7.81,9.19,d)
        const phase=ramp(timeIn-9.48,1.56)-.88*ramp(timeIn-15.95,.58) + .175*bell((timeIn-10.21)/.74)
        const start=-.65+.726*(1-exp(-.545*phase))
        const span=3.34*exp(.082*S(11,12.31,timeIn)*(1-S(12.45,13.64,timeIn))+.225*S(12.49,15.26,timeIn)*(1-S(15.04,15.98,timeIn))-.26*phase-.12*ramp(phase-2.96,1.04)-.76*ramp(phase-6.12,.44))
        const angle=start+span*u
        const [x,y]=point(c-34.5,49.8)
        const R=23.38+1.12*skew
        const X=x-3.183+R*sin(angle)+1.34*S(11.13,12.65,timeIn)*(1-S(13.05,14.96,timeIn))
        const Y=y+.48+(25.2-5.3*S(1.96,4.89,phase))*(1-cos(angle))
        const crest=pow(max(0,1-abs(angle-.27)/.47),2.6)
        const crook=pow(max(0,1-abs(angle+.065)/.49),2.3)*(1-S(1,3,phase))
        const roll=bell((angle-.9)/.94)
        const height=thick*pow(sin(PI*u),.72-.24*S(11,13.1,timeIn)*(1-S(13.3,15.47,timeIn)))*exp(-.239*phase-.086*S(3.45,5.05,phase))
        const burn=exp(-.123*S(11,13.1,timeIn)*(1-S(13.3,15.47,timeIn))-.495*S(11,12.31,timeIn)*(1-S(11.84,15.15,timeIn))+.14*S(13.96,15.31,timeIn)*(1-S(15.15,16,timeIn)))
        const support=1+.56*S(1,.7,v.size)*S(15,16.32,timeIn)
        const band=support*burn*(2.15+5.46*roll+1.42*bell((angle-.36)/.33))*height
        const out=band+height*5.65*crest*(1-S(2,4,phase))
        const inward=band+height*(10*crook-2.9*bell((angle-.37)/.24))
        const ca=cos(angle),sa=sin(angle)
        const slip=S(5.72,8.65,d)
        for(let k=0;k<2;k++){
          const move=slip*S(1,.62,u)*(k?2.26:2.81)
          const delta=.106*slip*(A[k]-B[k])
          A[k]+=move-delta; B[k]+=move+delta
        }
        blend(A,X+sa*out,Y-ca*out,settle)
        blend(B,X-sa*inward,Y+ca*inward,settle)
      }
      if(bud>0){
        const arc=cy-11.9+.0124*(B[0]-cx+1)**2
        const bend=bud*S(-62,-44,s)*S(89,55,s)
        B[1]=mix(B[1],arc,bend)
      }
      const bridge=linkL*S(a+21,a+5,s)+linkR*S(b-21,b-5,s)
      if(bridge>.001){
        const mid=radial(s)+lift+1.24+1.3*S(180,215,s)
        const r=(1.36-.76*S(5.8,8.9,d))*thick
        blend(A,...point(s,mid+r),bridge)
        blend(B,...point(s,mid-r),bridge)
      }
      // Close both lips to a single point even on a shortened seed.
      const seamEnd=S(0,wake?.174:.09,u)*S(1,wake?.89:low&&j===zones.length-1?.76:.91,u)
      // A common crown spans the two lobes before the oval opens.
      if(wake||up){
        const close=S(2,2.88,timeIn)*(1-S(2.48,4,timeIn))
        const crown=(close+.84*close*(1-close)*S(3.68,3,timeIn))*S(-73,-44,s)*S(44,17,s)
        const rise=cy-49.42+.006*(A[0]-cx+1)**2+1.22*bell((A[0]-cx+17)/8)
        A[1]=mix(A[1],rise,crown)
        const lift=close*S(-29,-46,s)
        A[0]+=lift*3.1
        A[1]+=lift*1.1
        const inner=close*S(-87,-64,s)*S(9,-5,s)
        const r=(s+30)*.055
        const ovalX=cx-14.6+9.2*sin(r),ovalY=cy-15.85-6.8*cos(r)
        blend(B,ovalX,ovalY,inner)
      }
      const raise=bud*S(-3,-47,s)
      const tighten=S(1.42,2.34,t)*(1-S(2.93,4.51,t))
      if(wake||up||right){
        const h=tighten*(1-S(16,69,s))
        A[1]+=h*(4.68-2.16*S(2.61,3.7,t))
        A[0]+=2.11*tighten*S(0,-40,s)
        B[0]+=2.11*tighten*S(0,-40,s)
        B[1]+=1.9*raise
      }
      if(wake||up){
        const seal=S(2.7,3.61,t)*(1-S(6.18,7.08,d))*S(-48,-34,s)*S(-5,-21,s)
        A[1]-=seal*ramp(A[1]-B[1]+1.73*thick)
        B[1]-=seal*(1-S(2,2.88,timeIn)*(1-S(2.67,4,timeIn)))*ramp(B[1]-py-.46)
      }
      const bleed=(low||tip||id==='eddy')?S(8.29,9.139+.06*skew,d):0
      const squeeze=(1-seamEnd*(1-bleed))*.5
      for(let k=0;k<2;k++){
        const delta=(A[k]-B[k])*squeeze
        A[k]-=delta;B[k]+=delta
      }
      return [A,B]
    },low||tip?-1:1,j)
  }
  // Recirculation in the eye. The return is peeled from the underside,
  // drawn around the cavity, then pinched loose at its upper attachment.
  const spin=S(1.43,4.47,t),unwind=S(2.35,7.6,t)
  const ex=cx-.73+R(8)*7,ey=cy+2.83+R(6)*5
  const rx=7.6+6*spin+(4+R(6)*3)*unwind,ry=7+4*spin+(4.9+R(4)*3)*unwind
  const start=-.57+turns*.65+.22*R(6)
  const finish=cap(-1.75+1.8*t,4.25+1.12*R(0)+turns*2,.88)+1.13*S(4,8,t)
  const age=d+(bite-1)*1.35+.15*S(6.2,8.6,d)
  const pinch=S(2.3,5.82,age)
  const head=S(1.37,2.77,t)

  // Two concave cheeks leave a broad root. The waist retracts toward
  // the vortex as tension grows, leaving a pointed lip on the eye.
  const anchor=ex-.95
  const topY=cy-radial(4)
  const joinY=ey-ry
  const neck=thick*head
  if(neck>0){
    const left=1-S(4.89,6.27,age)
    const base=1-S(5.64,7.5,age)
    const narrow=1-S(3.49,4.64,age)
    const end=joinY-3.7*bud+.62+.78*narrow+1.6*(1-S(2.52,3.19,t))
    const root=mix(topY-1,cy-33,S(2.3,4,t))
    stroke('throat','rim',root,end,(y,u)=>{
      const x=-bud*(4+u*8.5)+mix(cx+3.2,anchor,S(.05,.68,u))+1.4*(1-pinch)-.84*bell((u-.72)/.08)*pinch
      const flare=pow(1-S(.04,.79,u),1.54)*(3.3+6.2*narrow)
      const ear=pow(u,6)*3.15*base
      const r=neck*(left*(flare+.76+6.5*narrow*(1.49-1.44*u)+6.7*S(1.75,2.4,t)*(1-S(2.44,3.62,t))*(1-.57*u))+ear)
        *pow(S(0,.13,u)*S(1,.86,u),.45)
      return [[x+r,y],[x-r*(.41+.59*S(.05,.56,u)),y]]
    },1,-1)
  }
  const tear=S(7.15,9.53,age)
  const hook=S(2.51,6.77,t)
  const split1=1.11+.16*R(64),split2=3.33+.13*R(65)
  function curlArc(id,a,b,life,peak,first,last){
    const fade=S(8.49,life,age)
    const lo=mix(max(start,a),peak,fade),hi=mix(min(finish,b),peak,fade)
    if(finish<=a||hi<=lo)return
    stroke(id,'eye',lo*21,hi*21,(s,u)=>{
      const angle=s/21
      const along=clamp((angle-start)/max(.01,finish-start))
      const edge=pow(max(0,sin(PI*along)),.63)

      const jointL=first?1:mix(S(0,.23,angle-lo),pow(S(0,.45,u),.39),tear)
      const jointR=last?1:mix(S(0,.23,hi-angle),pow(S(1,.61,u),.48),tear)
      const f=jointL*jointR
      const belly=bell((angle-2.23)/1.05)
      const tooth=bell((angle-.09)/.133)
      const twist=hook*bell((angle-3.94)/.34)
      const tapered=(1.31+4.51*belly+1.64*twist)*(1-.58*S(3.5,8.7,d))
      const rad=thick*S(1.08,2.85,t)*f*(1-fade)**.62*(1+(last?.113:0)*S(.78,1,min(v.size,v.thickness))*S(11,11.28,timeIn))
      const flick=hook*pow(S(.88,.987,along),2)
      const side=rad*edge*(tapered+5.15*flick+tooth*2.3*hook)
      const rise=.81*S(1.5,5,angle)+.62*sin(2*angle+.38)*unwind
      const skew=hook*(1.16*bell((angle-3)/.42)-.58*twist)
      const crook=bud*S(.9,2.66,angle)
      const pos=z=>[ex-(rx+z)*sin(angle)-flick*4.25-bud*1.45+crook*3.62+bud*2.15*S(.85,1,along),
        ey-(ry+z)*cos(angle)+skew-bud*(6.8+3.2*S(1.3,0,angle))-crook*2.01+bud*1.25*S(.85,1,along)]
      return [pos(rise+side),pos(rise-side)]
    },1,-2)
  }
  const reach=.28-.48*tear
  curlArc('lip',start,split1+reach,9.18,.44,true,false)
  curlArc('curl',split1-reach,split2+reach,9.155,2.51,false,false)
  curlArc('hook',split2-reach,finish,9.28,3.95,false,true)
  return pieces
}
const empty=()=>new Float32Array(N).fill(-900)
function polygon(points){
  let x0=w,x1=0,y0=h,y1=0
  for(const [x,y] of points){
    x0=min(x0,Math.floor(x)-3);x1=max(x1,Math.ceil(x)+3)
    y0=min(y0,Math.floor(y)-3);y1=max(y1,Math.ceil(y)+3)
  }
  x0=max(x0,0);y0=max(y0,0);x1=min(w-1,x1);y1=min(h-1,y1)
  const W=x1-x0+1,H=y1-y0+1
  const a=new Float32Array(W*H).fill(16)
  const rows=range(H,()=>[])
  let prev=points.at(-1)
  for(const pt of points){
    const x=prev[0]-x0,y=prev[1]-y0,X=pt[0]-x0,Y=pt[1]-y0
    prev=pt
    const dx=X-x,dy=Y-y,l2=dx*dx+dy*dy
    if(l2<1e-10)continue
    for(let j=max(0,Math.ceil(min(y,Y)));j<min(H,max(y,Y));j++)
      rows[j].push(x+dx*(j-y)/dy)
    const lo=max(0,Math.floor(min(x,X))-2),hi=min(W-1,Math.ceil(max(x,X))+2)
    const last=min(H-1,Math.ceil(max(y,Y))+2)
    for(let j=max(0,Math.floor(min(y,Y))-2);j<=last;j++){
      const vy=j-y
      for(let i=lo;i<=hi;i++){
        const vx=i-x,t=clamp((vx*dx+vy*dy)/l2)
        const d2=(vx-t*dx)**2+(vy-t*dy)**2,k=j*W+i
        if(d2<a[k])a[k]=d2
      }
    }
  }
  for(let j=0;j<H;j++){
    const row=rows[j].sort((a,b)=>a-b)
    let cursor=0
    for(let i=0;i<W;i++){
      while(cursor<row.length&&row[cursor]<=i)cursor++
      const k=j*W+i
      a[k]=(cursor%2?1:-1)*sqrt(a[k])
    }
  }
  return {a,x0,y0,W,H}
}
function union(out,shape){
  const {a,x0,y0,W,H}=shape
  for(let j=0;j<H;j++){
    let k=(y0+j)*w+x0,b=j*W
    for(let i=0;i<W;i++,k++,b++)if(a[b]>out[k])out[k]=a[b]
  }
}
// Reinitialize after Boolean operations. Only signed boundary samples act as
// seeds. Interior overlaps disappear. Two upwind sweeps solve |grad d| = 1.
function distance(a){
  // Only the box around the shape is measured; far cells stay empty.
  let X0=w,X1=-1,Y0=h,Y1=-1
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++)if(a[k]>0){
    if(x<X0)X0=x
    if(x>X1)X1=x
    if(y<Y0)Y0=y
    Y1=y
  }
  if(X1<0)return a.fill(-900)
  X0=max(0,X0-26);X1=min(w-1,X1+26);Y0=max(0,Y0-26);Y1=min(h-1,Y1+26)
  const b=new Float32Array(N).fill(900)
  for(let y=max(1,Y0);y<=min(h-2,Y1);y++)for(let k=y*w+max(1,X0),z=y*w+min(w-2,X1);k<=z;k++){
    const v=a[k],s=v>0
    if(s!==(a[k-1]>0)||s!==(a[k+1]>0)||s!==(a[k-w]>0)||s!==(a[k+w]>0)){
      const q=v<0?-v:v
      b[k]=q<1?q:1
    }
  }
  const sweep=(j,V)=>{
    const l=j*w+X0,r=j*w+X1
    for(let k=l+1;k<=r;k++){
      const x=b[k-1],y=b[k+V],m=x<y?x:y,c=b[k]
      if(m>=c)continue
      const d=x-y,u=d>1||d<-1?m+1:.5*(x+y+sqrt(2-d*d))
      if(u<c)b[k]=u
    }
    for(let k=r-1;k>=l;k--){
      const x=b[k+1],y=b[k+V],m=x<y?x:y,c=b[k]
      if(m>=c)continue
      const d=x-y,u=d>1||d<-1?m+1:.5*(x+y+sqrt(2-d*d))
      if(u<c)b[k]=u
    }
  }
  for(let j=Y0+1;j<=Y1;j++)sweep(j,-w)
  for(let j=Y1-1;j>=Y0;j--)sweep(j,w)
  for(let k=0;k<N;k++)a[k]=a[k]>0?b[k]:-b[k]
  return a
}
function clean(body,minPiece,minHole){
  const seen=new Uint8Array(N),queue=new Int32Array(N)
  for(let i=0;i<N;i++){
    if(seen[i])continue
    const inside=body[i]>0
    queue[0]=i;seen[i]=1
    let n=1
    function add(k){
      if(k>=0&&k<N&&!seen[k]&&(body[k]>0)===inside){seen[k]=1;queue[n++]=k}
    }
    for(let j=0;j<n;j++){
      const k=queue[j]
      add(k-w);add(k+w);add(k-1);add(k+1)
    }
    if(n<(inside?minPiece:minHole))for(let j=0;j<n;j++)body[queue[j]]=inside?-.4:.4
  }
}
// Rasterize ruled strips in the same convention as cres and gust. Use
// a single camera fit for all times, independent of the number of samples.
let layout
const cache=KEEP.keep(64,N,w)
function camera(p){
  const e=emission(p),key=JSON.stringify({...e.v,sub:undefined})
  if(layout?.key===key)return layout
  let x=0,y=0
  for(let i=0;i<68;i++)for(const {path} of design(e,i/4))for(const {A,B} of path){
    for(const a of [A,B]){
      x=max(x,abs(a[0]-origin.x));y=max(y,abs(a[1]-origin.y))
    }
  }
  const sx=min(e.v.size,74/x),sy=min(.962*e.v.size,58/y)
  return layout={e,key,sx,sy,next:0,released:new Map()}
}
function paint(piece,sx,sy){
  const {path,id,group,side}=piece
  const outer=[],inner=[],shade=[],line=[]
  const pixel=([x,y])=>[3*(origin.x+(x-origin.x)*sx)-.5,3*(origin.y+(y-origin.y)*sy)-.5]
  for(const {A,B,L} of path){
    const over=side>0?B:A,under=side>0?A:B
    const f=.635-.183*piece.dry+.054*sin(L*.089)-.033*cos(L*.123)
    const q=over.map((c,k)=>mix(under[k],c,f))
    outer.push(pixel(A));inner.push(pixel(B))
    shade.push(pixel(over));line.push(pixel(q))
  }
  const m=(path.length-1)*piece.guide,mid=Math.round(m)
  const left=path[Math.floor(m)],right=path[Math.ceil(m)],u=m-Math.floor(m)
  const guide=(attr,j)=>mix(mix(left[attr],left.B[j],piece.inset),mix(right[attr],right.B[j],piece.inset),u)
  const x=guide('x',0),y=guide('y',1),r=mix(left.r,right.r,u)
  const P=path[mid-1],Q=path[mid+1]
  const angle=Math.atan2((P.y-Q.y)*sy,(Q.x-P.x)*sx)
  const node={id,group,x:(x-origin.x)*sx,y:(origin.y-y)*sy,
    angle,r:r*sqrt(sx*sy),stretch:max(1,path.at(-1).L/(2*max(.1,r))),free:false}
  return {node,shape:polygon(outer.concat(inner.reverse())),ink:polygon(shade.concat(line.reverse()))}
}
function merge(body,shape,blend){
  const {x0,y0,W,H,a}=shape
  for(let j=0;j<H;j++){
    let k=(y0+j)*w+x0,b=j*W
    for(let i=0;i<W;i++,k++,b++){
      const v=a[b],u=body[k],d=max(0,blend-abs(u-v))
      body[k]=max(u,v)+.25*d*d/blend
    }
  }
}
function project(p,i,history=false){
  const {e,sx,sy}=camera(p)
  const pieces=design(e,i/resolution(p)),layers=[],body=empty(),shadow=empty()
  for(const piece of pieces){
    const item=paint(piece,sx,sy)
    if(!item.shape.a.some(x=>x>0))continue
    merge(body,item.shape,2.9);merge(shadow,item.ink,2)
    layers.push(item)
  }
  clean(body,54,14)
  const seen=new Uint8Array(N),parts=[]
  for(let i=w;i<N-w;i++){
    if(seen[i]||body[i]<=0)continue
    const q=[i];let deep=0
    seen[i]=1
    for(let j=0;j<q.length;j++){
      const k=q[j]
      deep=max(deep,body[k])
      for(const t of [k-1,k+1,k-w,k+w])if(!seen[t]&&body[t]>0){
        seen[t]=1;q.push(t)
      }
    }
    if(deep<1.5)for(const k of q)body[k]=-.42
    else parts.push(q)
  }
  parts.sort((a,b)=>b.length-a.length)
  for(const q of parts.slice(8))for(const k of q)body[k]=-.42
  const ids=new Uint8Array(N)
  parts.slice(0,8).forEach((q,j)=>{for(const k of q)ids[k]=j+1})
  for(let j=layers.length-1;j>=0;j--){
    const {shape,node}=layers[j],{a,x0,y0,W}=shape
    let count=0;const votes=new Uint32Array(9)
    for(let k=0;k<a.length;k++)if(a[k]>0){
      const t=(y0+Math.floor(k/W))*w+x0+k%W
      if(body[t]<=0)a[k]=-.42
      else {count++;votes[ids[t]]++}
    }
    if(!count)layers.splice(j,1)
    else layers[j].owner=votes.indexOf(max(...votes))
  }
  const root=layers.find(l=>l.node.id==='billow')?.owner??1
  for(const l of layers)l.node.free=l.owner!==root||i/resolution(p)>=10
  if(history)return {body,layers}
  const dry=S(5.6,8.3,i/resolution(p)*e.v.speed)
  for(let k=0;k<N;k++)shadow[k]=min(body[k]-1.65+dry*.94,shadow[k])
  // The launch has one shadow across the crown, before the two
  // currents diverge. Merge it in object space on the same clock.
  const time=i/resolution(p)*e.v.speed
  const cover=S(1.05,1.92,time)*(1-S(2.27,3.4,time))
  if(cover>0){
    const a=e.yaw*D*.76
    for(let k=0;k<N;k++)if(body[k]>0){
      const dx=(k%w+.5-origin.x*3)/(3*sx),dy=(Math.floor(k/w)+.5-origin.y*3)/(3*sy)
      const x=dx*cos(a)+dy*sin(a),y=dy*cos(a)-dx*sin(a)
      const f=cover*S(4,-16,y)*S(43,24,x)
      const fall=y+21.4-.008*(x-3)**2
      shadow[k]=mix(clamp(shadow[k],-4,4),min(body[k]-1.65,clamp(fall*3,-4,4)),f)
    }
  }
  const close=S(2,2.69,i/resolution(p))*(1-S(3.08,4,i/resolution(p)))
  if(close>0){
    const a=e.yaw*D
    for(let k=0;k<N;k++)if(body[k]>0){
      const dx=(k%w+.5-origin.x*3)/(3*sx),dy=(Math.floor(k/w)+.5-origin.y*3)/(3*sy)
      const x=dx*cos(a)+dy*sin(a),y=dy*cos(a)-dx*sin(a)
      const f=close*S(-43,-30,x)*S(38,16,x)*S(1,-6,y)
      const fall=y+32.83-.009*(x+10)**2
      shadow[k]=mix(clamp(shadow[k],-4,4),min(body[k]-1.65,clamp(fall*3,-4,4)),f)
    }
  }
  // Broad, soft ridges suppress seams in the overlapping underpainting.
  const tmp=empty()
  for(let pass=0;pass<3;pass++){
    for(let k=w*3;k<N-3*w;k++)tmp[k]=(.2*max(-4,shadow[k-2])+.2*max(-4,shadow[k-1])+.2*max(-4,shadow[k])+.2*max(-4,shadow[k+1])+.2*max(-4,shadow[k+2]))
    for(let k=w*4;k<N-w*4;k++)shadow[k]=min(body[k]-.95,.2*(tmp[k-w*2]+tmp[k-w]+tmp[k]+tmp[k+w]+tmp[k+w*2]))
  }
  if(dry>0)for(let k=0;k<N;k++)shadow[k]=min(body[k]-.54,shadow[k]+dry*1.31)
  clean(shadow,10,6)
  return {body,shadow,layers}
}
const scene=(p,i)=>cache(p,i,()=>frame(p,i))
function frame(p,i){
  const m=project(p,i)
  // Follow a short time average of the material guide during acceleration.
  // The field itself remains instantaneous, with no temporal raster blend.
  const sampleTime=i/resolution(p)
  const weight=1-S(3.3,5.7,sampleTime)
  if(weight>0){
    const {e,sx,sy}=camera(p)
    for(const offset of [-.6,-.3,.3,.6]){
      for(const {id,path,guide,inset} of design(e,max(0,sampleTime+offset))){
        const piece=m.layers.find(it=>it.node.id===id)
        if(!piece)continue
        const k=guide*(path.length-1),l=Math.floor(k)
        const a=path[l],b=path[l+1]
        const mid=(axis,j)=>mix(mix(a[axis],a.B[j],inset),mix(b[axis],b.B[j],inset),k-l)
        const n=piece.node
        const coeff=weight*(abs(offset)>.4?.17:.21)
        piece.dx=(piece.dx||0)+coeff*((mid('x',0)-origin.x)*sx-n.x)
        piece.dy=(piece.dy||0)+coeff*((origin.y-mid('y',1))*sy-n.y)
      }
    }
    for(const l of m.layers){l.node.x+=l.dx||0;l.node.y+=l.dy||0}
  }
  // Release is irreversible. Walk only the connectivity history on a
  // common clock, even when a caller seeks backwards or changes sub.
  const state=camera(p),time=i/resolution(p)
  while(state.next/8<=time){
    const t=state.next++/8
    const sample=t===time?m:project(p,t*resolution(p),true)
    for(const {node} of sample.layers)if(node.free&&!state.released.has(node.id))
      state.released.set(node.id,t)
  }
  for(const {node} of m.layers)node.free=time>=(state.released.get(node.id)??Infinity)
  distance(m.body);distance(m.shadow)
  m.best=empty()
  for(const item of m.layers){
    const a=empty()
    union(a,item.shape);item.raw=KEEP.crop(distance(a),w,-900);item.shape=item.ink=null
    KEEP.top(m.best,item.raw,w)
  }
  return m
}
function field(p,i){
  const m=scene(p,i)
  return {w,h,body:m.body.slice(),shadow:m.shadow.slice(),highlight:empty()}
}
function layer(p,i,select){
  const m=scene(p,i),body=empty(),shadow=empty()
  for(const item of m.layers)if(select(item.node))KEEP.top(body,item.raw,w)
  for(let k=0;k<N;k++){
    const b=m.body[k],f=body[k],a=m.best[k]
    if(f===-900)continue
    body[k]=f===a?b:min(b,f+max(0,b-a)*S(4+max(0,b-a),0,a-f))
    shadow[k]=min(body[k],m.shadow[k])
  }
  return {w,h,body,shadow,highlight:empty()}
}
const fieldGroup=(p,i,g)=>layer(p,i,a=>!a.free&&a.group===g)
const fieldMass=(p,i,id)=>layer(p,i,a=>a.id===id)
const masses=(p,i)=>scene(p,i).layers.map(a=>({...a.node}))
/* the rig needs only the size and the number of drawings */
function frames(p=params){return range(17*resolution(p),()=>({w,h}))}
// One frame alone, without the pieces and their history: enough for a draft.
let single
function solo(p,i){
  const key=JSON.stringify([p||params,i])
  if(single?.key!==key){
    const {body,shadow}=project(p,i)
    distance(body);distance(shadow)
    single={key,body,shadow}
  }
  return {w,h,body:single.body.slice(),shadow:single.shadow.slice(),highlight:empty()}
}
module.exports={params,origin,frames,solo,field,fieldGroup,fieldMass,masses}

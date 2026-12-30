'use strict'
// Crescent gust. Material coordinates in drawing points, clockwise on paper.
// Geometry is sampled from the travelling stroke, never from a frame atlas.
const KEEP=require('./keep.js')
const params={size:1,sweep:1,thickness:1,speed:1,strands:2,aspect:1,erosion:1,seed:1,sub:2}
const origin={x:36,y:65}
const w=216,h=390,N=w*h
const {min,max,sin,cos,PI,exp,sqrt,abs,hypot,pow}=Math
const clamp=(x,l=0,r=1)=>max(l,min(r,x))
const mix=(a,b,t)=>a+(b-a)*t
const S=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const bell=x=>exp(-x*x)
const range=(n,f)=>Array.from({length:n},(_,k)=>f(k))
// Rounded positive part with finite onset and no drift after acceleration.
const ramp=(x,k=.48)=>x<=-k?0:x>=k?x:(x+k)**2/(4*k)
const travel=(t,k)=>1-exp(-k*ramp(t))
const softMin=(a,b,k)=>min(a,b)-k*Math.log1p(exp(-abs(a-b)/k))
function noise(seed,k){
  let a=Math.imul(Math.round(seed*4096)^Math.imul(k+1,0x9e3779b9),0x21f0aaad)
  a=Math.imul(a^a>>>16,0x735a2d97)
  return ((a^a>>>15)>>>0)/4294967296
}
// One draw of the emission conditions for the entire gust.
function emission(p){
  const v={...params,...p},R=k=>noise(v.seed,k)*2-1
  const n=clamp(Math.round(v.strands),1,3)
  const sweep=v.sweep-1, lean=R(0)*6, spread=R(4)*4
  const throwX=R(6)*6+7*sweep, drift=R(8)*3
  const clusters=3+Math.floor(noise(v.seed,36)*4)
  const splitZone=Math.floor(noise(v.seed,37)*3)
  const split=R(12)*1.25-.16*(n-2)
  const axis=R(23)*3, phase=PI*R(2)
  return {v,R,n,sweep,lean,spread,throwX,drift,clusters,splitZone,split,axis,phase}
}
function design(e,i){
  const {v,R,n,sweep,lean,spread,throwX,drift,clusters,splitZone,split,axis,phase}=e
  const pieces=[]

  // The initial stroke runs ahead while the wide turn loads up.
  // Release the accumulated delay gradually in the drifting rolls.
  const stroke=i+.39*S(1.4,3.36,i)-.65*S(3.36,7.48,i)+.36*S(8.42,16.85,i)
    +.22*S(13,17,i)-.22*S(17,22.2,i)
  const time=stroke+(v.speed-1)*softMin(5,i+.28,.26)*clamp((22-i)/12)
  const age=time+(v.erosion-1)*softMin(6,ramp(time-3),.32)*clamp((22.5-time)/7)
  const t=time+(.05*R(4)+.04*R(6))*S(.2,3,time)*(1-S(5,10,time)), a=age, d=age-split*clamp((21-age)/7)
  const open=S(2,7,t),brake=travel(t-5.6,0.52),rise=travel(t-6,.23)
  const light=S(1.75,3.43,t)*(1-S(8.34,11.64,t))
  const T=v.thickness*(1+.095*R(24))*(1-.16*light)
  const bank=.21*Math.tanh(4.62*R(4)),swing=R(6)
  const forkDelay=splitZone-1
  const tearTime=5.5898+1.3*forkDelay+.74*bank
  const choke=10.04+1.37*forkDelay+R(31)
  const breadth=clamp(1+.4*bank+.24*R(23),.69,1.43)
  // Distance is measured from the descending tangent. The leading stroke
  // opens the left bank, the outer stream follows with a lag and a wider turn.
  const bend=travel(t-1.85,.215)
  const left=28-10.5*bend+lean*open+spread*.5
  const bottom=47.6+1.5*S(2,5,t)+axis
  const foot=97.5+.32*cos(t*.78)+axis
  const right=63.4587+1.38*travel(t,.78)+axis*.6
  const shoulder=75-1.5*open+spread
  // The lifted bank and the foot are the two tangencies of one turn.
  // Use the same ellipse for the spindle, arc, and outside stream.
  const skew=R(31)*4
  const load=S(2.63,4.65,t)
  // As the pressure drops, rolled edges spread with the old wake.
  const relax=S(8,11.52,t)
  const ease=S(7.35,11,t)
  const liftBank=load*(1-ease)
  const west=left+liftBank*(0.8384-1.29*S(4.15,6.82,t))
  const level=shoulder-liftBank*(9.25+7.649*S(4.4,7.3,t))
  const floorY=foot-0.98*liftBank
  const dx=bottom-west,dy=floorY-level
  const arcX=y=>west+dx*(1-sqrt(max(.06,1-((y-level)/dy)**2)))
  function track(s){
    if(s<0){
      const q=s/15.25
      return [right-(9.4+skew)*(1-cos(q)),80+(14.88-1.17*travel(t,.5))*sin(q)+axis+2.26*S(-28,-34,s)]
    }
    if(s<28){
      const q=s*PI/56
      return [bottom+(right-bottom)*cos(q),80+axis+(floorY-80-axis)*sin(q)]
    }
    if(s<64){
      const q=(s-28)*PI/72
      return [bottom-dx*sin(q),level+dy*cos(q)]
    }
    const z=s-64
    return [west+mix(-.045*z+.00165*z*z,.5*dx*(PI*z/72)**2,load),level-z*mix(1,dy*PI/72,load)]
  }
  function along(s,b=0){
    const [x,y]=track(s),lo=track(s-.04),hi=track(s+.04)
    const X=hi[0]-lo[0],Y=hi[1]-lo[1],l=hypot(X,Y)
    return [x+b*Y/l,y-b*X/l]
  }
  // Each brush has two ruled edges. Their actual normals are also used for
  // shading and for the local orientation of the mass.
  function brush(id,group,free,L,section,shade=1,join=2.1){
    if(L<=.15)return
    const steps=id==='wake'?320:id==='sling'?200:max(24,2*Math.ceil(L*2))
    const path=range(steps+1,j=>section(j/steps))
    let area=0
    for(let j=1;j<=steps;j++){
      const [x,y,r]=path[j],q=path[j-1]
      area+=hypot(x-q[0],y-q[1])*(r+q[2])
    }
    if(area<.22)return
    pieces.push({id,group,free,path,shade,join})
  }
  function rail(id,group,free,lo,hi,profile,shade=1,join=2.1){
    brush(id,group,free,hi-lo,u=>{
      const s=mix(lo,hi,u),[b,r]=profile(s,u)
      const [x,y]=along(s,b)
      return [x,y,max(0,r*T)]
    },shade,join)
  }
  // A curl is a bent section of a sheared disk. Undercutting draws the
  // lower edge up first. Its two tips lag behind the central bulge.
  function curl(id,g,free,x,y,L,B,tilt,bow,skew,power=.56,join=3){
    if(B<=0||L<=0)return
    const key=Array.from(id).reduce((a,c)=>a*31+c.charCodeAt(0)|0,0)
    const erosion=S(12.02,15.51,d)*(.06+.36*noise(v.seed,key))*(g==='scraps'?.58:1)*(1-.86*S(15,19,d))
    const scar=.54*R(key+1)
    skew+=S(11,16,d)*.47*R(key+2)
    const X=cos(tilt),Y=sin(tilt)
    brush(id,g,free,L*2,u=>{
      const z=2*u-1
      const bill=id==='brow'?liftBank:0
      const v=bow*z*z*(.86+.14*z*z)+bill*bow*(.08*z**5-.24*(z**4-z*z))
      const f=pow(max(0,1-z*z),power)
      const b=B*T*f*(1+skew*z+.056*sin(5*z+y*.23))
      const nick=erosion*bell((z-scar)/.157)+(g==="scraps"?.28*bell((z+.38)/.126):0)
      const loss=b*min(1,nick+.32*erosion*bell((z+scar+.28)/.11))
      // The fast tip curls back underneath its outer lobe.
      const curlBack=bill*S(.36,1,z)*B/6
      const rollDown=id==='beak'?liftBank*S(-.3,1,z)*B/3.56:0
      const warp=v-loss+1.12*curlBack+.92*rollDown
      // Scallop only the inner lip. Neighbouring concave arches
      // meet at a cusp. Their phase follows the roll of the billow.
      let cut=0
      if(id==='brow'){
        const u=clamp((z+1)*.5)**.7*3+.052*R(111)+.06*(1-liftBank)
        const arc=4*(u-Math.floor(u))*(1-u+Math.floor(u))
        cut=min(.66*b,1.16*T)*(.88*arc-.38)*S(4.9,6.48,t)
      }
      return [x+L*z*X-(warp-cut)*Y-.85*curlBack,y+L*z*Y+(warp-cut)*X,b-loss-cut]
    },-1,join)
    if(pieces.at(-1)?.id===id)pieces.at(-1).tilt=tilt
  }
  // The impulse is initially fast, loses speed in the lower turn and stalls
  // in the rising tongue. The trailing end reels in independently.
  const front=softMin(2+29.142*t,36+13.0756*t,1.87)+sweep*min(34,15*t)
  const tail=-34.1341+1.84*t+11.66*ramp(a-4.1,1.69)-sweep*18
  const swell=S(.4,2.3,t),thin=S(3.2,6.3,d)

  function width(s){
    const wake=1.67+.3*S(-18,3,s)+1.29*swell*S(0,19,s)+.49*swell*bell((s+10)/7)
    const surge=(1.04+.1*bell((t-2)/.8))*bell((s-49-5*(t-3))/12)
    const taper=1-0.43*thin*S(-7,13,s)-.4*S(3.6,5.7,d)*S(5,-12,s)-.36*S(2.4,4.6,t)*bell((s-32)/9)
    return (wake+surge+.19*sin(s*.29+phase)+.14*cos(s*.47-t))*taper
  }
  const tip=(u,k=.68)=>pow(clamp(u),k)
  const edge=(s,A,B,m,l)=>tip((s-A)/m)*tip((B-s)/l)

  const advance=S(3.79,6.6,t)
  const tear=8.1+split*.6+.48*R(25)
  const tearAt=34+4*R(27)
  const tailEnd=mix(47,tearAt,S(6,tear+.7,a))
  const tipEnd=mix(45,tailEnd,S(5,7,a))-7.3*S(4.78,6.05,t)*(1-S(7,8.5,t))
  const end=min(front,tipEnd+2.3*(1-S(5,7,a)))
  const release=S(4.3,6.27,d)
  const low=min(tail,11+12*travel(d-6,.45))
  if(d<10.6){
    const fade=1-S(8.1,10.35,d)
    rail('wake','ribbon',d>6.6,low,min(end,30+(end-30)*fade), (s,u)=>{
      const pull=S(5,6.7,d)*S(24,11,s)
      const b=-.84*bell((s-32)/12)*load+.1343*sin(s*.25+phase)+.52*bell((s-12)/6)-.36*advance-1.11*bell((s-33)/8)*S(2,3,t)+liftBank*(0.28+0.6945*bell((s-35)/8))
      const taper=edge(s,low,front,9,18)*(1-.83*S(4.55,6.01,t)*S(22,4,s))
      const joint=mix(1,tip((end-s)/7),release)
      return [b,width(s)*taper*joint*fade*(1-0.3495*pull)*tip((1-u)*13,.63)]
    },-1)
  }
  // Reunion at the bottom and the small forward barb of the wake.

  const hook=S(.64,1.7,t)*(1-S(9,19.32,a))
  if(hook>0){
    const f=S(5,11,t),x=bottom+3.788-1.12*ramp(t-6)
    curl('eddy','scraps',d>=7,x,foot-2.0754+.72*f-1.41*S(11,16,t),(3.5+.9*f)*sqrt(hook),
      (1.54+.72*f)*hook,-.45+1.34*f+.16*R(19),-1.45*hook,-.47,.76,1.6)
  }
  const start=mix(32,45,S(4.35,6.22,d))+6*S(7,10,d)
  const breakY=67+4*R(21)+6*forkDelay
  const breakS=64+shoulder-breakY
  const scroll=S(3.46,8.64,d)
  const high=min(front-9*load,76+10*travel(t-3,.75)+3*rise)
  const archStart=max(30,min(start,front-1))
  {
    const lo=archStart+7.4*S(4.4,5.88,t)*(1-S(7,9,t))+(6.5455+3*forkDelay)*S(tearTime-1.34,tearTime+1.13,d)+9*S(7.3,9.9,d)
    const hi=min(high,breakS+10-12*load)
    const strip=(1-S(8.05,10.35,d))
    rail('sling','ribbon',d>=9.5,lo,hi,(s,u)=>{
      const lance=1-S(2.42,3.78,t)
      const peak=45+10*S(2,4,t)
      const fat=2.73+1.435*bell((s-peak)/9.9)-1.26*bell((s-68)/8)
      const spine=(0.62+2.39*S(49,66,s))*(1-.19*scroll)
      const off=mix(.12+.33*bell((s-54)/9)-.37*lance*bell((s-49)/6),
        -.23-2.17*bell((s-51.616)/10)*scroll,load)
      const taper=pow(sin(.5*PI*clamp((hi-s)/mix(10,21,lance))),mix(.64,.99,lance))
      const r=mix(fat,spine,S(4.39,6.22,t))*strip*S(30,44,front)
      const part=S(4.4,5.76,t)*(1-S(6.52,8.4,t))*S(63,49,s)
      return [off-1.16*part,(1-.46*part)*r*tip(u*3.5,.77)*taper*(1-.47*scroll*S(62,45,s))]
    },-1)
  }
  // The pressure ridge behind the tongue becomes a fork. Its two lips
  // drift apart and evaporate at different rates as the arm brakes.
  const mx=left-1.5881*liftBank-1.2276*brake+rise*4.3*bank
  const my=shoulder-4-(21.05+9*R(23)+6*forkDelay)*travel(t-4.6,0.215)
  const hookTop=20.527+9.565*exp(-0.2529*(t-6))+axis+R(0)*3+9*bank-sweep*26
  const reach=max(6,29.31+throwX*1.86+lean*.31-left)
  const longTurn=S(10,21,reach)
  const capX=mix(left+.25,left+reach,S(3.65-.86*longTurn,5.85+.7*longTurn,t))
  const capY=1.98*bell((t-3.68)/.42)+9.25*S(2.19,3.46,t)*(1-S(3.44,6.2,t))-1.82*bell((t-5.91)/.85)-6.38*bell((t-5.45)/.51)+1.52*bell((t-4.95)/.31)-softMin(front-shoulder-64+.64,-hookTop,7.2)



  // The rising side is one spindle while the air is under pressure.
  // Its medial line bends into the hook. The inner edge undercuts first.
  const turn=S(4.1,6.2,t),settle=S(6.7,12,t)
  {
    const inflate=S(2.82,4.04,t)
    const sep=S(choke-2.35,choke+.1,d)
    const startY=shoulder+6-16*travel(t-4.95,.57)-10*rise-4*sep
    const unfold=S(4.95,5.4,t)
    const endY=capY+turn*(2.65*unfold+12.75*sep)
    const len=startY-endY
    const stemX=left+1.5634
    const aim=capX+.5-5.1177*turn-1.27*bell((t-5.14)/.74)
    brush('stem','head',d>=choke,len,u=>{
      const y=startY-u*len
      const v=clamp((y-capY)/max(1,len))
      // The throat inflates before the turn. Keep its section broad
      // right up to the lance, with a single pointed leading edge.
      const swell=bell((v-.223)/.19)
      const radius=mix(3.61+2.11*swell+.23*bell((v-.85)/.16),
        mix(3.01,2.54,relax)+.91*bell((v-.49)/.16)*(1-settle)+mix(1.83,.39,relax)*bell((y-my-4)/6),turn)
      const pressure=(1.15+1.87*bell((v-.27)/.28))*(1-turn)
      const bendIn=pow(S(.32,1,u),1.88)
      const bow=mix(arcX(max(level,y)),aim,bendIn)+pressure
      const x=mix(stemX+(aim-stemX)*u**3,bow,liftBank)
        +turn*(.24*cos(6*u+phase)+bank*3.9*sin(PI*u))
      const env=mix(tip(u*4,.51)*pow(sin(PI*.5*clamp((1-u)/.265)),.86),pow(1-(2*u-1)**2,.37),turn)
      // A single leaf grows from the shaft. The inside ledge is
      // carried up into the bill as the separate curls spread.
      const h=y-endY
      const leaf=S(3.86,4.45,t)
      const round=S(4.52,5.04,t)
      const neck=2.82+1.24*leaf-1.21*round
      const length=min(len*.59,6.4+leaf*8.4)
      const step=leaf*(1-S(length,length+1.96,h))
      const taper=pow(max(0,sin(PI*.5*clamp(h/length))),mix(1.02,.45,round))
      const point=(neck+step*(2.66+round*1.08))*taper*tip(u*4,.51)
      const line=arcX(max(level,y))+.32+clamp(capX-left,-2,9)*.61*u**2
      const guide=line-.43*round+step*(2.41+round*.38)*taper
      const bridge=1.24*bell((t-5.21)/.164)*bell((h-7.6)/3.6)*env*T
      const size=mix(point,radius*env,unfold)+bridge/max(.1,T)
      return [mix(guide,x,unfold)+bridge,y,T*size*inflate*(1-.83*sep)*(1-S(choke-1.47,choke+.36,d))]
    },-1,4.6)
    if(pieces.at(-1)?.id==="stem")pieces.at(-1).tilt=-PI/2
  }
  // Cross-flow and rolling lobes. The radius shortens slower than depth.
  const clock=d-.24*R(1)+.28*S(9.9,12.57,d)-1.16*S(12.99,17.64,d)+.78*S(19.26,22.71,d)
  function rind(id,g,x,top,L,B,tilt,bow,skew,start,end,free,growth=1,bias=0,round=.51){
    if(growth<=0||clock>=end)return
    const crown=id==='knuckle'||id==='cove'
    const cooling=clock+(crown?.06:.44)*S(15.6,18.5,d)*(1-S(18.55,21.8,d))
    const q=clamp((cooling-start)/(end-start))
    const wear=pow(1-q,.86)*(1-.412*S(12+.65*R(id.charCodeAt(0)),20.09+.87*R(id.charCodeAt(1)),clock))
    const radius=B*wear*growth*(1-.044*S(13.4,17,d))*(1+.089*S(11.4,15,d)*(1-S(15,19.8,d)))
    const short=id==='hook'||id==='foam'
    const shrink=short?1-.5*S(12,18,clock):1
    const remnant=1-q
    const span=L*pow(1-q*q,.55)*sqrt(growth)*shrink
    const finish=S(.204,0,remnant)
    // Keep drawing the upper shell as its underside wears away.
    // Shorten both tips before the last printable section is gone.
    const core=crown?(radius**6+(.69*growth*S(0,.029,remnant))**6)**(1/6):radius
    const taper=.4+.6*S(.28,crown?.62:1.06,core*T)
    curl(id,g,clock>=free,x+bias*(g==="wedge"?q**3.94:q),top+core+.12*S(13.35,17.28,d)*(crown?1:.57),span*(1-.68*finish)*taper,core,tilt,bow*taper*pow(1-q*q,.74)*growth*shrink*(1+.17*S(11,15,d)*(1-S(15,20,d))),skew,mix(round,.48,q))
  }
  const tongue=S(4.76,5.44,t)
  if(tongue){
    const lift=capY+(6.42-1.03*longTurn)*(1-tongue)-2.72*turn*(1-settle)+.07*settle+.16*S(10.48,14.7,t)-.62*S(13.8,18.7,t)
    const rx=capX-(1-S(5.12,6.15,t))*max(0,capX-left-6)*.61+.33*turn*(1-relax)-mix(1.37,.83,relax)*turn-.3042*(1-turn)
    const roof=4.2+.9765*turn+1.76*relax+.76*R(2)
    const tilt=-0.1292*(1-turn)+.47*bank+.29*swing+.025*turn
    const wear=1-S(7.12,15.88,clock)
    const wing=turn*(1.3-.24*settle+.32*R(19))*breadth
    const widening=0.89+.47*settle
    // Connected billow turning right. The scalloped underside is cut away
    // between the crests by letting the thinner connecting tissue go first.
    curl('brow','head',d>=10.6,rx-1.67*turn,lift+8.328+2.41*bell((t-5.74)/.66)-2.1*settle-1.55*(1-turn),
      (4.08+4.4129*wing)*widening*pow(wear,.23)*tongue,(5.82+.38*wing)*wear*tongue,
      tilt,(turn*5.1876+4.15)*pow(wear,.45)*tongue,-.19,.54,4.3)
    rind('crest','head',rx-.65*(1-S(5.16,5.36,t)),lift,roof,4.44+.81*turn,tilt,2.21,-.02,7.1,20.48+.38*R(10),10.6,tongue,2.3716)
    const dist=(4.29+3.17*settle-.56*liftBank)*wing
    const wingY=lift+6.29+1.98*bell((t-5.58)/.6)+.46*liftBank+.19*settle-.68*relax-.59*S(13,17,t)
    rind('beak','head',rx+dist*tongue+.86*bell((t-5.68)/.62)-1.48*S(10,14,t)*(1-S(16.5,21,t)),wingY+.25*S(13,18,d),4.6,3.56,.74+.22*R(20)-.35*settle,1.78,-.22,7.8,20.53,14.9,tongue*(.36+.64*turn),2.49)
    rind('nape','head',rx-dist*tongue-.95,wingY+1.13-.18*S(13,18,d),4.4,3.56,-.82+.18*R(21)+.24*settle,1.85,.13,7.3,18.74,13.7,turn*tongue,-.22)
  }
  const midRise=S(4.97,6.61,t)
  const M=mx+.87+.41*R(18)
  const Y=my-10.5+1.1*R(2)+.35*rise+2.42*S(8.9,17.2,t)
  if(midRise){
    const shear=S(5.7,10,t)
    const width=1+.19*R(3)
    rind('tuft','ribbon',M+.42,Y+1.18,mix(3.11,4.42,relax),mix(3.02,4.25,relax),-1.25+.76*S(9,16,d)+.12*R(22),1.05,.08,9,19.98,11,midRise,-.26)
    rind('spur','ribbon',M+2.31+mix(4.45,6.38,relax)*shear,Y+.15+1.47*shear+.96*S(10,15,t),3.17*width,2.92,
      -1.27+1.77*S(7.7,10.38,t),1.93,.18,8.2,18.1,12.6,midRise,.09)
    rind('fork','ribbon',M-1.49,Y+8.1564,3.95,4.2292,-.31,5.11,.15,7.9,14.32,11,midRise,-1.43)
    rind('tip','scraps',M+4.45,Y+22.8,3.12,1.35,1.36,-.31,.15,9,17.75,9.6,S(8.3,10,d),.6)
    // Extra pressure pockets nucleate on either side of the moving neck.
    const extra=clusters-3
    for(let j=0;j<extra;j++){
      const k=170+6*j,sign=R(k)<0?-1:1
      const h=(j+.35+.29*R(k+1))/extra
      const splitOff=S(6+R(k+3),11+R(k+3),d)
      const base=mix(capY+11,Y+19,h)
      const x=mix(capX-5,M,h)+sign*(2+splitOff*(6.4+3.8*R(k+2)))
      rind('pocket'+j,'ribbon',x,base-3.72,5.1+R(k+4),4.2+R(k+5),
        sign*(.75-.44*splitOff),2.83,R(k)*.32,8.62,15.8+2*R(k+3),9.7,midRise,sign*1.3)
    }
  }
  // The blade slides more slowly than the rising end. Both edges share
  // a single turning radius. The slot opens between them and the wake.
  const separate=S(3.69,7.28,t)
  const blade=travel(t-1.93,.148)
  const station=21.1+44.3*blade-2.35*bell((t-4.51)/1.32)+3.2*bell((t-6.61)/1.27)-1.4073*load*(1-S(4.35,6.7,t))+3.52*R(8)+2.1*sweep
  const half=(8.84+11.63*blade)*(1+.18*bank+.13*R(23))
  const reachBlade=S(4.46,5.67,t)*(1-S(5.93,8.22,t))
  const A=station-half-1.14*liftBank+1.9*separate*liftBank+2.24*S(7.5,10,t)-.31*reachBlade
  const B=softMin(station+half-3.684*liftBank-3.6348*separate*liftBank-3.25*bell((t-6.5)/1.45),60.1,1.72)+6.74*reachBlade
  const flare=S(1,1.88,t),drain=S(8.5,11.83,d)
  const splitOpen=S(1.73,3.85,t)
  if(flare&&A<B&&drain<1){
    const width=(2.14+.36*liftBank+.68*splitOpen+1.28*separate)*(1-.26*max(0,n-2))
    const ridge=(s,u)=> liftBank*(.99-.77*separate)+6.24+.19*splitOpen+1.16*bell((s-39)/7)
      -1.58*S(42,62,s)-3.45*separate*S(37,61,s)-liftBank*((2.2077-5.4*separate)*S(36,55,s)+0.2*u**3)
      -2.22*drain-(1.02-.66*separate)*(1-u)**3-.9*u**3
    const thick=u=>width*pow(sin(PI*u),1.05)*(1+.43*(u-.45))*flare*(1-drain)
    rail('keel','wedge',d>tearTime,A,B,(s,u)=>{
      const offset=ridge(s,u)-1.32*bell((t-4.55)/1.19)-.49*separate+S(3,6,t)*(1.62*S(.32,.93,u)-4.78*S(.5,0,u))
      const body=thick(u)*(1-reachBlade*(.025+.71*(1-u)**3-.09*u**2))
      const broad=pow(sin(PI*u),.59)
      const lift=n===1?-offset*.49:n===3?3.93*broad:0
      return [offset+lift+reachBlade*(1.52-4.76*u+3.12*sin(PI*u)-2.09*(1-u)**3),body+(n===1?1.32*broad*flare*(1-drain):0)]
    },-1,1.25)
    // The slot is between two strokes, with a short trailing
    // attachment and a second bridge that stretches as the blade slips.
    const stitch=S(1.1,2.08,t)*(1-S(5.14,6.46,d))
    if(n>1 && stitch>0){
      const s=mix(A,B,.35+.036*R(90))
      const r=ridge(s,.39)
      brush('stitch','wedge',false,r,u=>{
        const [x,y]=along(s+1.75*sin(PI*u)-1.4*u,.38+u*(r-.38))
        return [x,y,stitch*(1.66+.97*(2*u-1)**2)*T*tip(sin(PI*u)*3)]
      },-1,2.6)
    }
    if(n===3){
      rail('split','wedge',d>tearTime,A-.6,B+.45,(s,u)=>[
        ridge(s,u)-1.39*pow(sin(PI*u),.82),thick(u)*.38
      ],1)
    }
  }
  // A descending column of nested rolls replaces the blade. Only the
  // oblique wake persists below the eye. The bottom tuft curls back in.
  const [rootX,rootY]=along(mix(B-2-6.74*reachBlade,station+10.4,.68),4.35)
  // Short blades have a longer trip between the rim and the roll.
  const carry=S(15,7,half)
  const driftOut=S(6.3-1.2*carry,11.36+.65*carry,t)
  const WX=mix(rootX,left+1.55+drift*.7+.48*(1-rise),driftOut)
  const WY=mix(rootY-2,shoulder+7.72-12.61*travel(t-6,.328)+drift*.55,driftOut)+.56*S(9,12.1,t)-1.14*S(11.76,17.85,t)
  // The first fold is carried by the high end of the blade. As its
  // velocity falls, the curl lifts out, then its inner wall pulls away.
  const bud=S(6.5,10.49,t),steam=S(8.43,11.47,d)*bud
  if(bud){
    const swirl=S(7,14,t)
    const curlX=WX+(1-driftOut)*(4.4+2.2*bank)
    const lean=.85+2.16*bank
    const openEye=steam*(1-S(14.64,18.03,d))
    rind('knuckle','wedge',WX-.51*S(10,15,t)+.51*S(19,22,t),WY+2.1*(1-bud)+.23*S(16,19,t)*(1-S(19,21.4,t)),4.15,4.56,-.7+.68*swirl+.39*S(17,21,t)*(1-S(20.5,22,t)),.96,.11,9.35,22.67,6.6,bud*S(.08,.28,bud),1.79)
    rind('cove','wedge',curlX-1.79,WY+8.19+1.6*(1-bud)+.67*openEye,5.18,4.05-2.07*openEye,
      -.48+.57*swirl+.18*S(16,20,t),1.61,.15,10.4,22.12,6.6,bud,6.14)
    const puff=steam*(1-S(12.23,16.31,d))
    if(puff){
      // Opposite half turns of the same pocket, closing at top and bottom.
      for(const side of [-1,1]){
        const span=5.46*sqrt(puff)
        brush(side<0?'outer':'inner','wedge',true,2*span,u=>{
          const z=2*u-1
          const x=WX-1.1-1.62*z+side*(.62+2.56*(1-z*z))*puff
          const radius=(2.23-.72*openEye+.34*side*z)*T*puff*pow(1-z*z,.49)
          return [x,WY+13.2+span*z,radius]
        },-1,4.5)
      }
    }
    rind('foam','wedge',curlX-1.59,WY+15.57,3.82,2.65,-.57,1.46,-.18,12,17.74,6.6,steam,1.06)
    rind('hook','wedge',curlX-2.44-1.13*S(11,16,t),WY+17.82+.94*S(11,16,t),5.72,2.51,1.03+.69*swirl,-2.69,-.31,10.45,20.3,6.6,bud**2,-.82)
    const slip=1-S(10.5,13.84,d)
    if(slip>0)curl('fang','wedge',true,WX+6.36+lean,WY+19.04,6.38*sqrt(slip)*bud,
      1.62*slip*bud,.92+bank*.36,.81,-.37,.73)
  }
  // Pressure ridges ride the material, not the fast front. Each one
  // peels off with the trailing flow before its base loses contact.
  const pitch=12.2+R(38)
  for(let j=0;j<7;j++){
    const k=60+5*j
    const z=-13+pitch*j+2.45*R(k)+(1.31+.39*R(k+1))*(t-3)
    const L=6.5+2.4*R(k+2)
    // Reabsorb a barb before the trailing point reaches its tip.
    const peel=S(22,8,z-L-low)
    const f=(1-.87*bell((z-37)/8))*.93*S(z+2,z+21,front)*S(.35,2.37,t)*S(8,17,z-L-low)*
      (1-S(3.81+1.25*j/6,5.86+1.4*j/6,d))
    if(f<=0)continue
    const root=mix(mix(3.91,3.4,load)-3.8*scroll*bell((z-51)/10),
      width(z)*tip((z-low+5)/9)*.91+.33,S(44,35,z))
    const rise=(1.91+.55*R(k+3))*v.thickness
    rail('tooth'+j,'ribbon',peel>.76,z-L,z+L*.59,(s,u)=>{
      const lip=pow(1-u,1.55)*rise
      const b=mix(root+.09,2.7,peel)+f*(lip+.29+peel)-1.42*u
      return [b,(1.05+.19*R(k+4))*f*pow(sin(PI*u),.95)*(1-.17*peel)]
    },-1,1.6)
  }
  // Wind tears eject only substantial flakes along the inner turn.
  const lag=travel(t-6,.135)
  for(let j=0;j<2;j++){
    const q=S(6.35+j*.4,7.64+j*.69,t)*(1-S(11.9,18.56+R(140+j),clock))
    const s=37.0244+6.2*j+lag*6+2.5*S(8,14,t)+R(24+j)*2
    const L=(3.57-1.82*j)*sqrt(q)
    if(q>0)rail('chip'+j,'scraps',true,s-L,s+L,(z,u)=>[
      -0.7743-3.41*lag-3.6*S(8,14,t)-2.27*j+.61*R(27+j)+.61*cos(4*u),
      (1.58-.66*j)*q**.6*pow(sin(PI*u),.74)*(1+.48*(2*u-1)-.36*bell((u-.31)/.091))
    ])
  }
  // Advect the layout by a common shear. The same displacement affects
  // the supporting strips and their detached tips, without frame noise.
  const fold=bell((t-5.72)/.9)
  const gust=R(23),yaw=.13*gust+.069*R(0)
  const leanY=R(31)*.17
  const sag=R(4)*abs(R(4))*8
  for(const piece of pieces){
    const cloud=piece.group==='head'?R(8):piece.group==='wedge'?R(12):R(6)
    for(const z of piece.path){
      const dx=z[0]-36,dy=z[1]-65
      // The rising shaft recoils outward as the blade pulls free.
      if(piece.group==='head'||piece.group==='ribbon'){
        z[0]-=fold*S(30,45,z[1])*S(78,64,z[1])*S(34,23,z[0])*2.25
      }
      if(piece.id==='keel'){
        const slide=reachBlade*S(26,36,z[0])
        z[1]+=slide*(1.49-2.88*S(34,46,z[0])-.78*S(5.6,6.53,t)*S(29,39,z[0]))
      }
      const push=exp(-((dy/31)**2))
      z[0]+=yaw*dy+leanY*dx+R(6)*4*push+cloud*abs(cloud)*3.5*rise*S(9,15,t)
      z[1]+=sag*push+leanY*dx+R(0)*dx*.17+cloud*abs(cloud)*4*rise
    }
  }
  return pieces
}
// Layout once per parameter set. Remap the entire brush including its widths.
function sample(piece){
  const path=piece.path

  piece.sections=path.map(([x,y,b],k)=>{
    const a=path[max(0,k-1)],z=path[min(path.length-1,k+1)]
    const theta=piece.tilt??Math.atan2(z[1]-a[1],z[0]-a[0])

    return {x,y,b,nx:sin(theta),ny:-cos(theta),theta}
  })
  // Anchor long strips within their central third so a passing pressure
  // peak cannot flip a guide from one end of the strip to the other.
  // On the fast outer turn the guide rides slightly behind mid-span.
  piece.mid=(path.length-1)*(piece.id==='wake'?.3875:piece.id==='sling'?.44:.5)
}
let layout
const resolution=p=>max(1,Math.round(p?.sub??params.sub))
function camera(e){
  const all=range(25*8,f=>design(e,f/8))
  let X=0,Y=0
  for(const pieces of all)for(const piece of pieces){
    sample(piece)
    for(const {x,y,b,nx,ny} of piece.sections){
      X=max(X,abs(x-origin.x)+abs(nx)*b)
      Y=max(Y,abs(y-origin.y)+abs(ny)*b)
    }
  }
  const sx=softMin(e.v.size*sqrt(e.v.aspect),34.6/X,.012)
  const sy=softMin(e.v.size/sqrt(e.v.aspect),63.3/Y,.017)
  return {all,sx,sy}
}
function motion(p,i){
  const sub=resolution(p),time=i/sub
  const e=emission(p),key=JSON.stringify({...e.v,sub:undefined})
  if(!layout||key!==layout.key){
    // Sampling density must never change the camera, the time of a
    // detachment or the order in which tiny terminal fragments retire.
    // Test visibility on a shared clock. Other instants below are evaluated
    // analytically, with no rounding or interpolation of the drawing.
    const {all,sx,sy}=camera(e)
    const released=new Set()
    // Propagate separation forward, including when a fragment later
    // crosses another in projection. Query order never affects the flag.
    // The minimum printable width is a terminal event. A fragment that
    // already disappeared cannot be revived by a subpixel raster shift.
    const seen=new Set(),expired=new Set()
    const cells=new Map(),events=[]
    all.forEach((pieces,k)=>{
      const before=expired.size+released.size
      const cell=project(pieces.filter(s=>!expired.has(s.id)),sx,sy,released)
      const live=new Set()
      for(const {shape,node} of cell.layers){
        const {a,x0,y0,W}=shape
        for(let k=0;k<a.length;k++){
          if(a[k]>0&&cell.body[(y0+Math.floor(k/W))*w+x0+k%W]>0){
            live.add(node.id);seen.add(node.id);break
          }
        }
      }
      cell.layers=cell.layers.filter(a=>live.has(a.node.id))
      for(const id of seen)if(!live.has(id))expired.add(id)
      cells.set(k/8,cell)
      if(expired.size+released.size!==before)
        events.push({at:k/8,expired:new Set(expired),released:new Set(released)})
    })
    layout={key,cells,events,sx,sy}
  }
  if(!layout.cells.has(time)){
    const status=layout.events.findLast(s=>s.at<=time)
    // Use the same visibility clock between samples. A subpixel shift
    // of a narrow tip can cross the raster threshold for just an instant.
    const left=layout.cells.get(Math.floor(time*8)/8)
    const right=layout.cells.get(Math.ceil(time*8)/8)
    const visible=new Set([...(left?.layers||[]),...(right?.layers||[])].map(a=>a.node.id))
    const parts=design(e,time).filter(a=>!status?.expired.has(a.id)&&visible.has(a.id))
    parts.forEach(sample)
    const cell=project(parts,layout.sx,layout.sy,new Set(status?.released))
    for(const {node} of cell.layers)node.free=!!status?.released.has(node.id)
    layout.cells.set(time,cell)
  }
  return layout.cells.get(time)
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
// Both edges and the shadow pool share the same brush coordinates.
function paint(piece,sx,sy){
  const {sections,id,group,free,mid}=piece
  const plus=[],minus=[],light=[],dark=[]
  let L=0
  for(let j=0;j<sections.length;j++){
    const {x,y,b,nx,ny}=sections[j]
    if(j)L+=hypot((x-sections[j-1].x)*sx,(y-sections[j-1].y)*sy)
    function pixel(t){
      return [3*(origin.x+sx*(x-origin.x+t*nx))-.5,3*(origin.y+sy*(y-origin.y+t*ny))-.5]
    }
    plus.push(pixel(b));minus.push(pixel(-b))
    const side=piece.shade
    const roll=group==='head'&&id!=='stem'
    const stroke=id==='stem' ? .77*bell((sin(.33*y+.5*x)-.93)/.37)
      +.23*cos(.94*y+.19*x)-.12 : 0
    const f=id==="keel"?-.65+S(4,12,L)*(.59+.29*cos(.47*L+.18*y)):min(.98,(roll?.46:.158)+.15*sin(L*.89+.42*y)+.13*cos(.64*L+1.3)+stroke)
    dark.push(pixel(side*b*.98));light.push(pixel(side*b*f))
  }
  const {x,y,b,nx,ny,theta}=sections[mid],r=b*hypot(nx*sx,ny*sy)
  const angle=Math.atan2(-sin(theta)*sy,cos(theta)*sx)
  const node={id,group,x:(x-origin.x)*sx,y:(origin.y-y)*sy,r,angle,stretch:max(1,L/(2*max(.08,r))),free}
  return {node,shape:polygon(plus.concat(minus.reverse())),ink:polygon(dark.concat(light.reverse())),join:piece.join}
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
// Correct only whole undersampled components, preserving intentional gaps.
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
// A flake expires when no three-pixel-wide section remains. Keep large
// rolls and at most six small torn fragments, including split tips.
function retire(body,depth=1.5){
  const seen=new Uint8Array(N),small=[]
  for(let i=w;i<N-w;i++){
    if(seen[i]||body[i]<=0)continue
    const q=[i]
    let deep=0
    seen[i]=1
    for(let j=0;j<q.length;j++){
      const k=q[j]
      deep=max(deep,body[k])
      for(const t of [k-1,k+1,k-w,k+w])if(!seen[t]&&body[t]>0){
        seen[t]=1;q.push(t)
      }
    }
    if(q.length<91||deep<depth)small.push({q,deep})
  }
  let count=0
  for(const {q,deep} of small.sort((a,b)=>b.q.length-a.q.length)){
    if(deep>=depth&&count++<6)continue
    for(const k of q)body[k]=-.45
  }
}
function project(pieces,sx,sy,released){
  const body=empty(),shadow=empty(),layers=[]
  for(const piece of pieces){
    const item=paint(piece,sx,sy)
    if(!item.shape.a.some(x=>x>0))continue
    merge(body,item.shape,item.join)
    merge(shadow,item.ink,1.8)
    layers.push(item)
  }
  if(!layers.length)return {body,shadow,layers}
  clean(body,9,13)
  retire(body)
  const attached=new Uint8Array(N),queue=[]
  function reach(k){
    if(body[k]>0&&!attached[k]){attached[k]=1;queue.push(k)}
  }
  function center(node){
    return Math.floor(3*(origin.x+node.x))+w*Math.floor(3*(origin.y-node.y))
  }
  // Use a central ribbon guide as the root until the last bridge dissolves.
  for(const id of ['stem','sling','wake','tuft']){
    const root=layers.find(a=>a.node.id===id&&!a.node.free&&!released.has(id))
    if(root)reach(center(root.node))
    if(queue.length)break
  }
  for(let j=0;j<queue.length;j++){
    const k=queue[j]
    reach(k-1);reach(k+1);reach(k-w);reach(k+w)
  }
  for(const {node} of layers){
    if(node.free||!attached[center(node)])released.add(node.id)
    node.free=released.has(node.id)
  }
  return {body,shadow,layers}
}
// A negative channel must accommodate a three-pixel brush.
// Reopen the background from its full sections, then re-distance.
function vents(body){
  const clear=new Uint8Array(N)
  for(let k=w+1;k<N-w-1;k++){
    if(body[k]>0||body[k-1]>0||body[k+1]>0||body[k-w]>0||body[k+w]>0||
       body[k-w-1]>0||body[k-w+1]>0||body[k+w-1]>0||body[k+w+1]>0)continue
    clear[k]=clear[k-1]=clear[k+1]=1
    clear[k-w]=clear[k-w-1]=clear[k-w+1]=1
    clear[k+w]=clear[k+w-1]=clear[k+w+1]=1
  }
  for(let k=w+1;k<N-w-1;k++)if(!clear[k]&&body[k]<=0)body[k]=.45
}
function exposed(src,t,cell=u=>layout.cells.get(u)){
  const body=src.body.slice()
  const weight=S(1.89,3.28,t)*(1-S(18,21.4,t))
  if(weight>0){
    // A short continuous rolling exposure of the level set. The outer
    // part of a fast turn carries more air than a stationary wisp.
    const width=1.22-.62*(1-S(2.38,4.28,t))+.65*bell((t-5.77)/1.54)+.94*S(8.6,14,t)+.61*bell((t-9)/1.84)
    const acc=new Float32Array(N)
    const tipPressure=bell((t-4.92)/1.02)
    let sum=0
    for(let j=Math.ceil(8*(t-width));j<=8*(t+width);j++){
      const offset=(j/8-t)/width
      const kernel=mix(1-offset**4,(1-offset**2)**2,S(10,13,t)*.67)
      const a=cell(j/8).body
      sum+=kernel
      for(let k=0;k<N;k++)if(a[k]>-1.45)acc[k]+=kernel*min(1,a[k]/2.9+.5)
    }
    const edge=.397+.05*S(8.33,14.16,t)
    for(let k=0;k<N;k++){
      const influence=weight*(1-.69*tipPressure*S(h*.51,h*.36,k/w))
      body[k]=mix(clamp(body[k],-3,3),(acc[k]/sum-edge)*6,influence)
    }
    clean(body,12,18)
  }
  return body
}
// Time of flight follows the arc length of the rolling front. Integrate
// the normal flux of the soft edge on a common clock, independent of sub.
// The gust keeps its natural attack, then releases into free drift.
function pace(){
  const rate=[],step=.125,begin=3.375,finish=16.5
  let prev
  for(let t=begin;t<=finish;t+=step){
    const a=exposed(layout.cells.get(t),t)
    if(prev){
      let flux=0,load=0
      for(let i=0;i<N;i++){
        if(prev[i]<-1 && a[i]<-1)continue
        const v=clamp(.5+.77*a[i]),u=clamp(.5+.77*prev[i])
        load+=v+u
        flux+=abs(v-u)
      }
      rate.push(flux/max(1,load))
    }
    prev=a
  }
  const dist=[0]
  for(let j=0;j<rate.length;j++){
    const v=rate[j]*.89+.055*(rate[max(0,j-1)]+rate[min(rate.length-1,j+1)])
    dist.push(dist[j]+v)
  }
  return t=>{
    if(t>=finish)return t
    if(t<=3)return t+.25*S(1.72,3,t)+.125*S(2.23,3,t)
    const u=(t-3)/(finish-3)
    const s=(u+.011*sin(PI*u)+.0032*S(0,.06,u)-.0187*S(.16,.48,u)+.0155*S(.46,.946,u))*dist.at(-1)
    const j=dist.findIndex(x=>x>=s)
    return begin+step*(j-1+(s-dist[j-1])/max(1e-9,dist[j]-dist[j-1]))
  }
}
function instant(p,i){
  const sub=resolution(p),t=i/sub
  motion(p,0)
  layout.pace??=pace()
  return layout.pace(t)
}
function render(p,i,details=true){
  const t=instant(p,i),src=motion(p,t*resolution(p)),body=exposed(src,t),shadow=src.shadow.slice()
  const layers=src.layers.map(item=>({...item})),best=empty()
  if(layers.length){
    vents(body)
    retire(body,0)
    distance(body)
    const rim=1.14+1.82*S(.94,2.3,i/resolution(p))-1.51*S(10,17,i/resolution(p))
    for(let k=0;k<N;k++)shadow[k]=min(body[k]-rim,shadow[k])
    clean(shadow,10,5);distance(shadow)
    if(details)for(let j=layers.length-1;j>=0;j--){
      const item=layers[j],a=empty()
      union(a,item.shape)
      let any=false
      for(let k=0;k<N;k++){
        if(body[k]<=0&&a[k]>0)a[k]=-.4
        if(a[k]>0)any=true
      }
      if(!any){layers.splice(j,1);continue}
      item.raw=KEEP.crop(distance(a),w,-900)
      item.shape=item.ink=null
      KEEP.top(best,item.raw,w)
    }
  }
  return {body,shadow,best,layers}
}
const cache=KEEP.keep(64,N,w)
const scene=(p,i)=>cache(p,i,()=>render(p,i))
function field(p,i){
  const m=scene(p,i)
  return {w,h,body:m.body.slice(),shadow:m.shadow.slice(),highlight:empty()}
}
// Share the exact junction correction and the reinitialized distance.
function layer(p,i,select){
  const m=scene(p,i),body=empty(),shadow=empty()
  for(const item of m.layers)if(select(item.node)){
    KEEP.top(body,item.raw,w)
  }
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
const masses=(p,i)=>motion(p,instant(p,i)*resolution(p)).layers.map(a=>({...a.node}))
/* the rig needs only the size and the number of drawings */
function frames(p=params){return range(25*resolution(p),()=>({w,h}))}
// One frame alone, without the pieces and their history: enough for a draft.
// The clock is the one of the default shape: the true one needs the whole clip.
const CLOCK=[0,0.5,1,1.5,2.031,2.701,3.375,3.956,4.383,4.658,4.871,5.045,5.186,5.334,5.543,5.885,6.446,7.159,7.897,8.722,9.439,10.143,10.786,11.43,12.092,12.712,13.33,13.93,14.416,14.854,15.273,15.704,16.122,16.5,17,17.5,18,18.5,19,19.5,20,20.5,21,21.5,22,22.5,23,23.5,24,24.5,25]
let single
function solo(p,i){
  const e=emission(p),key=JSON.stringify({...e.v,sub:undefined})
  if(single?.key!==key)single={key,...camera(e),cells:new Map(),at:new Map()}
  const s=single
  const cell=u=>{
    if(!s.cells.has(u)){
      const parts=design(e,u)
      parts.forEach(sample)
      s.cells.set(u,project(parts,s.sx,s.sy,new Set()))
    }
    return s.cells.get(u)
  }
  if(!s.at.has(i)){
    const clock=i/resolution(p),z=min(CLOCK.length-1.001,2*clock),j=Math.floor(z),t=mix(CLOCK[j],CLOCK[j+1],z-j)
    const src=cell(t),body=exposed(src,t,cell),shadow=src.shadow.slice()
    if(src.layers.length){
      vents(body);retire(body,0);distance(body)
      const rim=1.14+1.82*S(.94,2.3,clock)-1.51*S(10,17,clock)
      for(let k=0;k<N;k++)shadow[k]=min(body[k]-rim,shadow[k])
      clean(shadow,10,5);distance(shadow)
    }
    s.at.set(i,{body,shadow})
  }
  const {body,shadow}=s.at.get(i)
  return {w,h,body:body.slice(),shadow:shadow.slice(),highlight:empty()}
}
module.exports={params,origin,frames,solo,field,fieldGroup,fieldMass,masses}

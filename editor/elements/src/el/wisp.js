'use strict'
// A travelling train of unequal folds. Lengths in drawing points, y up.
// The renderer samples the same moving cross sections for masks and guides.
const KEEP=require('./keep.js')
const params={size:1,height:1,waves:3,amplitude:1,thickness:1,speed:1,erosion:1,seed:1,sub:2}
const origin={x:56,y:120}
const w=327,h=390,N=w*h
const {min,max,sin,cos,PI,exp,sqrt,abs,hypot,pow}=Math
const clamp=(x,l=0,r=1)=>max(l,min(r,x))
const mix=(a,b,t)=>a+(b-a)*t
const S=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const bell=x=>exp(-x*x)
const range=(n,f)=>Array.from({length:n},(_,k)=>f(k))
const ramp=(x,k=1)=>x<=-k?0:x>=k?x:(x+k)**2/(4*k)
const cap=(x,b,k=2)=>x-ramp(x-b,k)
const sub=p=>max(1,Math.round(p?.sub??2))
function noise(seed,k){
  let a=Math.imul(Math.round(seed*4096)^Math.imul(k+1,0x9e3779b9),0x21f0aaad)
  a=Math.imul(a^a>>>16,0x735a2d97)
  return ((a^a>>>15)>>>0)/4294967296
}
// One draw per launch, no sampling of time in the random stream.
function emitter(p){
  const v={...params,...p},R=k=>2*noise(v.seed,k)-1
  const count=clamp(Math.round(v.waves)+Math.round(.63*(abs(R(6))>abs(R(0))?R(6):R(0))),2,4)
  const dir=R(2)<0?-1:1
  const pitch=2/(count-1)
  const waves=range(count+2,j=>{
    const k=j-count+1,n=13+9*j
    const side=(abs(k)%2?1:-1)*dir
    const charge=1+.065*R(n+1)
    const rip=4.95+3.91*min(2,j*pitch)+1.78*max(0,j*pitch-2)+.44*R(n+3)+.68*R(4)
    const life=18.32-1.07*max(0,-k)*pitch+.62*R(n+4)
    return {j,k,side,charge,rip,life:k>0?17.85+1.22*(k-1)+.58*R(n+4):life,
      throw:1+.10*R(n),slant:R(n+2),phase:PI*R(n+5),curl:R(n+6),
      offset:R(n+7),vel:R(n+8)}
  })
  return {v,R,dir,count,pitch,waves}
}
function design(e,time){
  const {v,R,dir,count,pitch,waves}=e
  const t=time+(v.speed-1)*(time+.25)*(1-time/31)
  const age=t+(v.erosion-1)*cap(ramp(t-3.4),6)*S(30,20,t)
  const lift=t-2,expand=S(1.3,9,t)
  const T=v.thickness*(1+.085*R(6)),A=v.amplitude
  const pieces=[]
  function brush(id,group,free,points){
    if(!points.length)return
    let r=0
    for(const p of points)r=max(r,p.r)
    if(r<=.005)return
    pieces.push({id,group,free,points,r})
  }
  // The first pressure front travels faster than the air it sets rolling.
  // Above the source, the older folds slow down first.
  const front=count-1-mix(.67,count-1+.43,S(-.45,2.27,t))-.39*S(2,4.75,t)
  const bends=waves.map(b=>{
    const {k,side,charge,life,slant,offset,vel}=b
    const high=max(0,-k)*pitch
    // Material rises fastest at the nozzle. Pressure falls with
    // height: successive extrema converge as they approach the cap.
    const lower=max(0,k)
    const v0=5.85-1.12*high+.09*vel
    const drag=.134-.016*high
    const run=cap(lift,13.89-2.4*high-.65*lower,4.04)
    const wake=lower*19.51
    // The next pressure pulse overtakes the trailing edge of the
    // large turn. The last, weaker pulse has a longer acceleration.
    const boost=k===1 ? 3.71*S(5.4,10.7,t)+5.58*bell((t-9.21)/2.08)
                : k===2 ? 6.36*S(6,14.8,t) : 0
    const y=17.6+27.66*high+run*(v0-drag*run)-wake
      +offset*1.05+.6*vel*expand+.58*S(3,10,t)
      -7.52*bell((high-1)/.47)*S(1.1,7,t)+boost
      -2.3*bell((t-6.02)/2.46)*bell(k/.65)-2.16*S(7,11,t)*S(1,2,high)
      -.42*bell((t-7)/2.9)*bell((high-1)/.42)
    const drift=S(2,14,t)
    const impulse=1-exp(-.34*ramp(t-.44,1.4))
    const span=high>1.45?15.8:high>0?28:lower>0?22.8:22.47
    const reach=lower>0?(k===1?.55*S(22,45,y)+.45*S(9.1,15,t):.67*S(14,44,y)):(high>0?1-exp(-.44*ramp(t-.33,1.35)):impulse)
    const launchWidth=lower===1?-.2:3.65
    const x=A*(side*(launchWidth+(span*b.throw-launchWidth)*reach)+(9*R(4)+4.4*R(8))*expand
      +2.4*slant*S(1,10,t)+1.3*R(8)*drift+
      side*(high>1?14:14.2)*drift*S(0,1,-side*dir)*S(2,0,k))*S(0,13,y)
    const cool=age-(k>0?9.4+.72*k:7.44-1.68*high)
    const wear=clamp(ramp(cool,1.5)/(life-age+cool))
    // Neighbouring rolls share pressure even when their radii of curvature differ.
    const depth=(k===0?8.82:k===2?4.85:k===1?6.41:7.62)*charge
    const decay=(1-.86*wear**1.1)*(1-.20*S(.45,.86,wear))*(1-S(life-1.38,life,age))
    const r=T*depth*(k===1?.83+.17*S(6.4,9.5,t):1)*(.57+.43*S(.16,3.04,t))*decay*(1-.29*S(1,2,high))
    return {...b,x,y,r,wear}
  })
  // A shared throat between two rolling shoulders. As the pressure
  // falls it is stretched to a filament, then the two edges recoil.
  const necks=bends.map((a,j)=>{
    const b=bends[j+1]
    const split=age-a.rip
    const pull=S(-1.97,.05,split),gap=S(-.55,3.25,split)
    const z=.505+.03*a.offset
    const x=b?mix(mix(a.x,b.x,z),0,S(22,0,b.y)*S(-1,0,a.k)):0
    const y=b?mix(a.y,b.y,.51+.049*a.slant):a.y-11.2
    const r=(a.k>0?2.72:2.35)*T*(1+.19*a.curl)*(1-pull)
    return {x,y,r,pull,gap}
  })
  // The last fold feeds the crest at a shared moving throat.
  const throat=necks.at(-1)
  const join=S(10.4,13.45,age),tear=S(16.06,16.90,age)
  const crestX=dir*A*(1.48+.67*R(7))
  const crestY=throat.y
  const launch=S(count===4?-.42:.7,count===4?2.65:2.06,t)
  const feed=1-S(10.66,16.5,age)
  const width=(4.43+.53*sin(.47*t))*T*(1+.26*bell((t-6.21)/1.92))
  const entry=(y,x)=>{
    const start=mix(2.72*sin(.165*y-2.56),-2.35+12.4*bell((y-41)/12.8)-5.55*S(45,60,y),S(0,1,t))
    return mix(dir*start,mix(0,x,S(2,16,y)),launch)
  }
  for(const b of bends){
    const {j,k,x,y,r,side,slant,phase,curl,wear,life}=b
    const top=necks[j-1]||{x:x-side*15*A,y:y+14.3,r:0,pull:0,gap:0}
    const low=necks[j]
    const pts=[]
    const loss=S(life-4.84,life+1.07,age)
    const shift=-(.42+.13*curl)*loss
    for(let i=0;i<=204;i++){
      const s=(i-132)/144,z=abs(s)*2,up=s<0
      const n=up?top:low
      if(up&&j>0&&z>1.05||!up&&z>1)continue
      const head=j===0&&up,wrap=head?1.78+.046*curl:1
      const lip=head?0:n.gap*(.008+.084*(1+(up?1:-1)*curl))
      const span=mix(wrap-lip,.049,loss)
      const trailing=k===2&&!up
      const d=trailing?mix(1-z,span-abs(2*s-shift),tear):span-abs(2*s-shift)
      if(d<=0||s+j<front)continue
      const a=z*PI*.5
      // The two sides shear in opposite directions at a break. The
      // leading turn continues past the horizontal into a hollow hook.
      const dx=(n.x-x)*(1-cos(a)-.2*sin(a)**2*cos(a))
      const sweep=up&&!head?n.gap*(3.68+.94*curl+4.35*S(10,15,t))*z**3:0
      const round=(k===0?4.43:k===1?2.5:k===2?1.3+1.36*S(12,16,t):k===-1?1.36:.45)*S(1.33,8.9,t)
      const sign=up?1:-1
      const axis=y+(k===0?1.42:k===2?1.52:0)*S(12,16,t)
        +sign*round*sin(a)*(.75*sin(a*2)+.43*n.gap)
        +(n.y-y)*sin(a)+slant*.38*sin(2*a)*sign-sweep
        +sign*sin(a)*n.gap*2.82
        +(k===0 ? .67 : k===1 ? .55 : 0)*S(6.83,11.21,t)*sin(2*a)*sign
        +(k===0&&!up ? -1.5*bell((t-9.5)/2.3)*sin(2*a) : 0)
      const Y=axis+(count===3?7.1:3.4)*S(1,0,t)*S(4,27,axis)
      if(Y<1.9)continue
      const X=x+dx+side*(.32*sin(3*a+phase)+.2*slant)*sin(a*2)+side*wear*wear*(3.22*S(0,1,-dir*side)+1.35+(k>=0?3.82:0)*S(10,15.1,t))*cos(a)
      const roll=max(0,cos(a))
      const shoulder=pow(roll,.91+.085*curl-.31*wear)
      const ridge=1+.086*sin(5*s+phase)+.057*sin(12*s+phase-.24*t)
      let B=mix(n.r,r*ridge,shoulder)*(1-.37*wear*S(-.24,.25,s))
      if(k<0&&j){
        B*=1-.79*S(4.1,7.4,t)*S(-.14,.33,s)
        B*=max(0,1-1.65*S(6.36,11.74,age)*bell((s+.022*curl+.02)/.132))
        B*=1-.83*S(7.65,14.27,age)
      }
      if(head)B=r*ridge*(.32+.68*pow(max(0,cos(a*.79)),1.43))
      // At the lip, pressure feeds the trailing barb before the filament tears.
      const peel=age+.47*curl
      const split=1-S(4.53,6.88,peel)*1.69*bell((s+.564+.032*slant)/.073)
      if(head)B=max(0,(B+3.86*T*bell((s+.704)/.073)*S(2,5,t)*S(11.9,7,age))*split)
      const initial=mix(4.98,6.45,S(.1,1,t))*(.83+.24*bell((Y-36)/11))
      const base=mix(initial*T,mix(width*(1+.044*sin(Y*.39))*feed,B,S(4,17,Y)),launch)*S(1.92,7.1,Y)
      const tip=mix(clamp((33-Y)/14)**.9,clamp((s+j-front)*1.96)**1.24,S(0,.63,t))
      const end=clamp(d/.39)**.78
      B=base*tip*mix(1,end,head?1:max(n.pull,loss))
      // Thinner inner lip with a swept-back cusp.
      const nick=S(2,5,t)*(.094*bell((s-.24-.05*curl)/.076)+.067*bell((s+.27+.04*slant)/.069))
      if(trailing)B=mix(B,(B*(1-.68*z**3)+T*1.23*(1-tear)*z*z)*mix(1,clamp(d/.35)**1.26,S(16.06,16.9,age)),join)
      const cut=B*nick
      pts.push({s,x:entry(Y,X)+side*cut,y:Y,r:B-cut})
    }
    // Round off the join between unequal half-turns, without
    // flattening either tip or the pinch on the inner wall.
    for(let pass=0;pass<2;pass++){
      const copy=pts.map(q=>({...q}))
      for(let m=1;m<pts.length-1;m++){
        const q=pts[m],length=min(10,m,pts.length-1-m)
        let X=0,Y=0,B=0
        for(let i=m-length;i<=m+length;i++){
          X+=copy[i].x
          Y+=copy[i].y
          B+=copy[i].r
        }
        q.x=X/(2*length+1)
        q.y=Y/(2*length+1)
        q.r=mix(q.r,B/(2*length+1),.86*S(.37,.14,abs(q.s))*S(1,3,t))
      }
    }
    // Let the inside shoulder roll through the change in curvature.
    if(k>=0){
      const blend=S(2.55,4.5,t)*S(11.7,9.3,t)
      const before=pts.map(q=>q.r)
      for(let i=1;i<pts.length-1;i++){
        const a=pts[i],n=min(i,pts.length-1-i,24)
        let r=0
        for(let j=-n;j<=n;j++)r+=before[i+j]
        const push=blend*(r/(2*n+1)-a.r)*.82*S(.48,.29,abs(a.s))
        a.r+=push
        a.x-=side*push
      }
    }
    // Two curls peel off the thinning outside edge. Their roots follow
    // the moving arc until the radial and downward velocities take over.
    if(k===-1&&j){
      for(let n=0;n<2;n++){
        const start=5.26+1.24*n+.26*curl
        const dt=age-start
        const life=5.21+.32*R(71+n)
        const grow=S(0,1.54,dt)*(1-S(2.05,life,dt))
        const root=pts.find(q=>q.s>=.117-.137*n)
        if(!root||grow<=0)continue
        const u=S(.12,4.56,dt)
        const X=root.x+side*(1.59+u*(9.3+1.2*n))*A
        const Y=root.y-16.4*u
        const flakes=range(32,i=>{
          const z=i/31
          const rad=(1.67-.27*n)*T*grow*pow(4*z*(1-z),.72)*(1.32-z+.14*sin(12*z))
          return {x:X+side*A*grow*(2.3*sin(3.82*z)-1.34+3.92*n*z),
            y:Y+(4.5-8.7*z)*grow,r:rad}
        })
        brush('curl'+n,'plume',false,flakes)
      }
    }
    // Divide the fast leading stroke into overlapping material guides.
    if(k<0){
      const cut=j?0:.16
      for(const half of [-1,1]){
        const strip=pts.filter(p=>(p.s-cut)*half>=-.036&&(j||p.s>-.603))
        brush('fold'+j+(half>0?'a':'b'),'plume',false,strip)
      }
      if(!j){
        brush('barb','plume',false,pts.filter(p=>p.s<-.488))
        // Air enters through the concave wall while the crest rolls.
        const open=S(4.25,6.16,age),vent=S(7,8.85,age)
        if(open>0&&age<9.3){
          const center=pts.find(q=>q.s>=-.1)
          if(center){
            const radius=min(1.91,center.r*.41)*open
            pieces.eye=range(43,i=>{
              const u=(i/21-1)
              return {x:center.x-side*(center.r*(.45+2.03*vent)+u*1.26*open),
              y:center.y+u*3.58*open,r:radius*sqrt(max(0,1-u*u))}
            })
          }
        }
      }
    }else brush('fold'+j,'wave',false,pts)
  }
  // Share pressure with the emerging lower turn. Dilate the weaker
  // shoulder and taper the fuller one, keeping the throats overlapped.
  const rolls=pieces.filter(p=>p.group==='wave')
  if(rolls.length>1){
    const [a,b]=rolls
    const excess=ramp(a.r-1.48*b.r,.12)*S(1.5,3,t)*S(13,10,t)
    if(excess>0){
      const rate=excess/(a.r+1.48*b.r)
      for(const p of [a,b]){
        const ratio=p===a?1-rate:1+rate
        p.r*=ratio
        for(const q of p.points)q.r*=ratio
      }
    }
  }
  // Emitter and residual vorticity. The last pressure pulse is confined
  // to a much smaller orbit; its underside drains into the receding stem.
  const root=[]
  const settle=S(13.31,19.55,age)
  const neckX=crestX+dir*A*2.14
  const neckY=crestY-4.85
  function stalk(u){
    return {x:neckX*u*u-dir*A*1.41*sin(2*PI*u),y:mix(2.35,neckY,u)}
  }
  const strand=S(3,14,throat.y)
  const footLift=1-S(12,15.8,age)
  
  for(let j=0;j<=50;j++){
    const u=j/50
    const y=mix(2.35,max(10.85,throat.y+1.65),u*(1-.68*S(13.1,15.6,age)))
    const turn=dir*strand*A*(1.14*sin(2*PI*u)-1.96*sin(PI*u)+2.7*u*u*S(12.45,15.7,age))
    const thin=mix(width*feed*(1-.62*u*u),mix(width*feed,throat.r*footLift,S(.04,.67,u))*(1-.25*sin(PI*u)),strand)
    const a=stalk(u)
    root.push({x:mix(entry(y,turn),a.x,join),y:mix(y,a.y,join),
      r:mix(thin,thin*(1-.78*u)*S(15.56,13.26,age),join)})
  }
  brush('source','source',false,root)
  const late=S(10.7,13.9,age),bud=S(11.8,19.96,age)
  const burn=S(19.6,28.1,age)
  const H=24.76+3.51*S(13,16.8,t)*S(21.36,17.05,t)+2.55*cap(ramp(t-12.94),8.5,2.35)+.98*ramp(t-21.44,2.35)+1.68*R(8)
  const drift=R(0)*4+R(4)*4+R(8)*2+.87*burn
  const turn=(.94+.183*R(3))*A
  const D=dir
  const thinning=1-.41*S(20,24,age)-.59*S(25.6,30.1,age)
  const stem=[]
  const scroll=S(19.3,23.42,age)
  const recoil=1-.82*S(25.12,28.02,age)
  for(let j=0;j<=115;j++){
    const v=j/115,z=2*v-1
    const tail=mix(7.1,H-26,S(13,20,t))
    const sweep=clamp((v-.52)/.31,-1,1)
    const y=mix(mix(tail,H-9,v),H-17.04-3.27*recoil*sweep*sweep-7.31*S(.27,.02,v),scroll)
    const x=D*turn*mix(6.28*v-1.88*sin(PI*v)+1.64*sin(2*PI*v+.82),4.32*sweep*recoil+4.97*S(.38,.12,v),scroll) + drift*late
    const r=(1.27+.84*bell((z-.37)/.32)+.35*cos(z*4.7)+1.12*scroll*bell((v-.126)/.087))*T*
      late*thinning*pow(max(0,1-z*z),.65)*(1-S(20,23,age)*S(.65,.96,v))*(1-1.45*S(20.3,23.3,age)*bell((v-.266)/.13))
    const a=stalk(v)
    const pinch=(1.85+.5*sin(PI*v))*T*late*pow(v,.94)
    stem.push({x:mix(a.x,x,settle),y:mix(a.y,y,settle),
      r:max(0,mix(pinch,r,settle)),v})
  }
  brush('tail','source',age>=15.65,stem.filter(p=>p.v>=.21))
  brush('heel','source',age>=15.65,stem.filter(p=>p.v<=.32))
  const hook=[]
  const fade=1-.14*S(22,29,age)-.86*S(29.82,31,age)
  const spread=1-.66*S(21.24,27.59,age)-.279*S(26.5,31,age)
  for(let j=0;j<=146;j++){
    const u=j/146,z=2*u-1
    const q=z*spread-.067*burn
    const theta=.42+.23*R(4)+(1.89+.22*R(0))*q
    const x=D*(turn*(8.85*sin(theta)-2.45)+1.41*burn+1.85*S(26.3,29.46,age))+drift
    const y=H+(11.83*cos(theta)-10.1-2.7*q-.83*sin(PI*q)-3.42*bell((q+.49)/.24)+1.46*bell((q+.13)/.16))*bud+3.98*burn
    const r=4.94*T*bud*(1-.789*burn)*fade*(1-.29*z-.19*sin(7*z+1.38)+.16*cos(z*8))*(1-.82*S(.27,.89,-z))
      *pow(max(0,1-z*z),.98)
    const bite=S(22.1,25.87,age)*bell((z-.51)/.152)
    // A rounded pressure bulge grows out of the lower arc.
    const angle=2.49*(1-u)
    const U=neckX-dir*A*4.85*(1-cos(angle))
    const V=neckY+5.68*sin(angle)+.73*tear
    const start=T*late*(2.96-.91*z)*S(0,.45,u)
    const follow=settle*(1-(1-tear)*S(.61,.23,u))
    hook.push({x:mix(U,x,follow),y:mix(V,y,follow),
      r:max(0,mix(start,r*(1-1.41*bite),settle)),z})
  }
  brush('hook','source',age>=15.65,hook.filter(p=>p.z<.59))
  brush('fray','source',age>=15.65,hook.filter(p=>p.z>.43))
  return pieces
}
const empty=()=>new Float32Array(N).fill(-900)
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
// Uniform scale for the whole clip, including the overshoot of every turn.
function layout(e){
  let X=0,Y=0
  for(let i=0;i<125;i++)for(const part of design(e,i/4)){
    for(const {x,y,r} of part.points){
      X=max(X,abs(x)+r)
      Y=max(Y,y+r)
    }
  }
  const {v}=e
  const sx=min(1.3,v.size,51/X)
  const sy=min(v.size*v.height,118/Y)
  return {sx,sy}
}
// Swept sections, with narrow support outside the zero set. Near an
// edge, distances are measured in raster units and later reinitialized.
function paint(piece,sx,sy){
  let x0=w,x1=0,y0=h,y1=0,L=0
  const pts=piece.points
  const scale=3*sqrt(sx*sy)
  let last
  for(const p of pts){
    p.X=3*(origin.x+sx*p.x)-.5;p.Y=3*(origin.y-sy*p.y)-.5
    if(last)L+=hypot(p.X-last.X,p.Y-last.Y)/3
    x0=min(x0,p.X-3*sx*p.r);x1=max(x1,p.X+3*sx*p.r)
    y0=min(y0,p.Y-3*sy*p.r);y1=max(y1,p.Y+3*sy*p.r)
    p.d=L;last=p
  }
  x0=max(0,Math.floor(x0)-4);x1=min(w-1,Math.ceil(x1)+4)
  y0=max(0,Math.floor(y0)-4);y1=min(h-1,Math.ceil(y1)+4)
  const W=x1-x0+1,H=y1-y0+1
  const a=new Float32Array(W*H).fill(-900)
  const xx=sy/sx,yy=sx/sy,pad=piece.round>0?19:3
  for(const p of pts){
    const X=p.X-x0,Y=p.Y-y0,R=p.r*scale
    const lo=max(0,Math.floor(X-p.r*3*sx)-pad),hi=min(W-1,Math.ceil(X+p.r*3*sx)+pad)
    const end=min(H-1,Math.ceil(Y+p.r*3*sy)+pad)
    for(let j=max(0,Math.floor(Y-p.r*3*sy)-pad);j<=end;j++){
      const dy=(j-Y)**2*yy
      for(let i=lo,k=j*W+i;i<=hi;i++,k++){
        const f=R-sqrt((i-X)**2*xx+dy)
        if(f>a[k])a[k]=f
      }
    }
  }
  // Soften only concave corners of a single turn. Averaging the
  // distance on a small circle preserves the slope at straight edges.
  if(piece.round>0){
    const b=a.slice(),r=17
    const circle=range(24,i=>Math.round(r*cos(PI*i/12))+W*Math.round(r*sin(PI*i/12)))
    for(let j=r;j<H-r;j++)for(let i=r,k=j*W+r;i<W-r;i++,k++){
      if(abs(b[k])>7)continue
      let mean=0
      for(const off of circle)mean+=b[k+off]
      a[k]+=piece.round*S(7,3,abs(b[k]))*ramp(mean/24-b[k],.45)
    }
  }
  // A guide stays on its material section as the leading point advances.
  const head=piece.group==='plume'&&piece.id!=='barb'
  // The fast front flows over a nearly stationary material anchor.
  const mid=pts.findIndex(q=>q.d>=L*(head?(piece.pivot??.51):.50)),m=pts[mid]
  const l=pts[max(0,mid-2)],r=pts[min(pts.length-1,mid+2)]
  const node={id:piece.id,group:piece.group,free:piece.free,x:m.x*sx,y:m.y*sy,
    r:piece.r*scale/3,angle:Math.atan2(l.Y-r.Y,r.X-l.X),stretch:max(1,L*1.5/(piece.r*scale))}
  return {node,a,x0,y0,W,H}
}
function union(out,{a,x0,y0,W,H}){
  for(let j=0;j<H;j++){
    let k=(y0+j)*w+x0,b=j*W
    for(let i=0;i<W;i++,k++,b++)if(a[b]>out[k])out[k]=a[b]
  }
}
function resolve(body){
  const labels=new Int32Array(N),q=new Int32Array(N)
  let tag=0
  for(let i=0;i<N;i++){
    if(labels[i]||body[i]<=0)continue
    q[0]=i;labels[i]=++tag
    let n=1,r=0
    for(let j=0;j<n;j++){
      const k=q[j]
      r=max(r,body[k])
      for(const b of [k-1,k+1,k-w,k+w])if(!labels[b]&&body[b]>0){
        labels[b]=tag;q[n++]=b
      }
    }
    if(n<12||r<1.5)for(let j=0;j<n;j++){body[q[j]]=-.4;labels[q[j]]=-1}
  }
  for(let i=w+1;i<N-w;i++){
    if(body[i]>0||labels[i]||body[i-1]<=0||body[i-w]<=0)continue
    q[0]=i;labels[i]=-1
    let n=1,small=true
    for(let j=0;j<n&&n<12;j++){
      const k=q[j]
      for(const b of [k-1,k+1,k-w,k+w])if(body[b]<=0){
        if(labels[b]===-2)small=false
        if(!labels[b]){labels[b]=-1;q[n++]=b}
      }
    }
    for(let j=0;j<n;j++){
      const k=q[j]
      if(small&&n<12){body[k]=.4;labels[k]=labels[i-1]}else labels[k]=-2
    }
  }
  return labels
}
function build(e,scale,t){
  const layers=[],body=empty()
  const parts=design(e,t)
  for(const p of parts){
    if((p.id==='tail'||p.id==='hook'||p.id==='heel')&&p.r*min(scale.sx,scale.sy)<.63)continue
    p.pivot=mix(.86,.48,S(2.68,8.65,t))
    if(p.group==='wave')p.round=S(2.15,4.2,t)*S(12.6,10.1,t)
    const m=paint(p,scale.sx,scale.sy)
    // During inflation keep the root-side pivot on the inside of the
    // broad turn. The outside of the roll swings farther than its guide.
    if(p.id==='fold'+(e.count-1)){
      const q=m.node
      const pull=.43*S(9,3.4,t)*min(1,q.r/(.691*hypot(q.x,q.y*.31)+.01))
      q.x*=1-pull
      q.y-=pull*.29*(q.y-12)
    }
    union(body,m);layers.push(m)
  }
  if(parts.eye){
    const eye=paint({points:parts.eye,r:2},scale.sx,scale.sy)
    const {W,H,x0,y0,a}=eye
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const k=(j+y0)*w+i+x0
      body[k]=min(body[k],-a[j*W+i])
    }
  }
  const labels=resolve(body)
  for(let j=layers.length-1;j>=0;j--){
    const a=layers[j]
    let d=0
    for(let i=0;i<a.a.length;i++)if(a.a[i]>d){
      const k=(a.y0+Math.floor(i/a.W))*w+a.x0+i%a.W
      if(body[k]>0){d=a.a[i];a.label=labels[k]}
    }
    if(!d)layers.splice(j,1)
  }
  const anchor=layers.find(x=>x.node.id==='source')||layers.find(x=>x.node.id==='tail')
  for(const a of layers)a.node.free||=a.label!==anchor?.label
  return {body,layers}
}
// Advance at a regular rate of visible change through the main roll.
// Integrate the normal flux of the moving boundary (as in cres), then
// invert the accumulated distance. This table contains times only.
// The integration grid and release history are independent of sub.
function pace(e,scale){
  const start=2.98, end=22.81, exit=22.15, dt=.125
  const n=Math.ceil((end-start)/dt),flux=[]
  let last
  for(let j=0;j<=n;j++){
    const {body}=build(e,scale,mix(start,end,j/n))
    if(last){
      let x=0,u=0
      for(let i=0;i<N;i++){
        if(body[i]<-1&&last[i]<-1)continue
        const a=clamp(body[i]+.5),b=clamp(last[i]+.5)
        x+=abs(a-b);u+=a+b
      }
      flux.push(x/max(1,u))
    }
    last=body
  }
  const dist=[0]
  for(let i=0;i<n;i++){
    const sm=(.79*flux[i]+.105*(flux[max(0,i-1)]+flux[min(n-1,i+1)]))
      *(1+.219*bell((mix(start,end,i/n)-18.04)/.39))
    dist.push(dist.at(-1)+sm)
  }
  return z=>{
    if(z<=3)return z+(start-3)*(.29*z/3+.71*S(1.2,3.35,z)/S(1.2,3.35,3))
    if(z>=exit)return z+(end-exit+.045*S(exit,23.61,z))*S(26.24,23.54,z)
    // Spend more of the interval on shearing and on separation.
    const interval=(a,b)=> (ramp(z-a,.45)-ramp(z-b,.45))/(b-a)
    // Longer paths require a longer dwell for the same optical speed.
    const extra=clamp(ramp(dist.at(-1)-.403*(exit-3),.08)*.52,0,.18)
    const shift=(-.209+extra)*S(3,6.7,z)-.41*interval(7.31,9.14)+.941*interval(9.12,15.37)
      -(.846+extra)*interval(15.4,18.81)+.524*interval(18.45,20.98)
    const s=clamp((z+shift-3)/(exit-3))*dist.at(-1)
    const j=dist.findIndex(x=>x>=s)
    const flow=mix(start,end,(j-1+(s-dist[j-1])/max(1e-9,dist[j]-dist[j-1]))/n)
    return flow
  }
}
// Check connectivity on one clock for all resolutions. Only events are
// retained, never masks, contours or guide positions. Once detached a
// guide cannot reattach even if it crosses the stem in projection.
function releases(s){
  const events=new Map()
  for(let f=0;f<248;f++){
    const t=f/8
    const live=new Set()
    const layers=build(s.e,s.scale,s.pace(t)).layers
    for(const {node} of layers){
      let a=events.get(node.id)
      if(!a){
        a={born:t,gone:Infinity,free:Infinity}
        events.set(node.id,a)
      }
      live.add(node.id)
      if(node.free)a.free=min(a.free,t)
    }
    for(const [id,a] of events)if(!live.has(id))a.gone=min(a.gone,t)
  }
  return events
}
let state
const cells=KEEP.keep(64,N,w)
function setup(p){
  const e=emitter(p),key=JSON.stringify({...e.v,sub:undefined})
  if(state?.key!==key)state={key,e,scale:layout(e)}
  return state
}
function shaded(body,t){
  const shadow=empty()
  for(let k=w;k<N-w;k++){
    if(body[k]<-1)continue
    const X=k%w,Y=k/w|0
    // Light grazes each roll from above left. A thin unpainted rim
    // separates the shadow from the transparent edge.
    const r=clamp(Math.round(body[k]*.6+7),6,19)
    const over=(body[k-r*w-3]??-30),below=(body[k+r*w+3]??-30)
    const pool=(over-below)*.52+1.5*sin(.116*X+.083*Y)+1.31*cos(.18*X-.064*Y)
    const shade=S(259,308,Y)*S(1.45,3,t)*S(11,9,t)
    shadow[k]=min(body[k]-1.44,mix(pool+1.66*S(2,9,body[k]),12,shade))
  }
  distance(shadow)
  return shadow
}
function scene(p,i){
  const s=setup(p)
  s.pace??=pace(s.e,s.scale)
  const clock=i/sub(p),t=s.pace(clock)
  s.events??=releases(s)
  return cells(s.key,i,()=>{
    const {body,layers}=build(s.e,s.scale,t)
    for(let j=layers.length-1;j>=0;j--){
      const a=layers[j].node,period=s.events.get(a.id)
      if(!period||clock>=period.gone){layers.splice(j,1);continue}
      a.free=clock>=period.free
      // The support grows from the moving tip, whose first few
      // cross-sections can already overlap an existing guide.
      const onset=period.born===0?1:S(period.born-.17,period.born+1.13,clock)
      const finish=Number.isFinite(period.gone)?S(period.gone,period.gone-.87,clock):1
      a.r*=max(.025,onset*finish)
    }
    distance(body)
    const shadow=shaded(body,t)
    const best=empty()
    for(const item of layers){
      const a=empty();union(a,item);item.raw=KEEP.crop(distance(a),w,-900);item.a=null
      KEEP.top(best,item.raw,w)
    }
    return {body,layers,shadow,best}
  })
}
function field(p,i){
  const {body,shadow}=scene(p,i)
  return {w,h,body:body.slice(),shadow:shadow.slice(),highlight:empty()}
}
function layer(p,i,select){
  const m=scene(p,i),body=empty(),shadow=empty()
  for(const item of m.layers)if(select(item.node))KEEP.top(body,item.raw,w)
  for(let k=0;k<N;k++){
    if(body[k]===-900)continue
    body[k]=body[k]===m.best[k]?m.body[k]:min(m.body[k],body[k])
    shadow[k]=min(body[k],m.shadow[k])
  }
  return {w,h,body,shadow,highlight:empty()}
}
const fieldGroup=(p,i,g)=>layer(p,i,a=>!a.free&&a.group===g)
const fieldMass=(p,i,id)=>layer(p,i,a=>a.id===id)
const masses=(p,i)=>scene(p,i).layers.map(a=>({...a.node}))
/* the rig needs only the size and the number of drawings */
function frames(p=params){return range(31*sub(p),()=>({w,h}))}
// One frame alone, without the pieces and their history: enough for a draft.
// The clock is the one of the default shape: the true one needs the whole clip.
const CLOCK=[0,0.499,0.998,1.496,1.991,2.485,2.98,3.627,4.267,4.91,5.511,6.067,6.575,7.023,7.445,7.809,8.128,8.451,8.818,9.311,9.935,10.622,11.31,11.94,12.512,13.075,13.634,14.193,14.748,15.264,15.774,16.188,16.417,16.588,16.747,16.925,17.139,17.38,17.689,18.021,18.391,19.084,20.819,21.841,22.599,23.167,23.688,24.204,24.651,25.001,25.31,25.63,26.016,26.5,27,27.5,28,28.5,29,29.5,30,30.5,31]
let single
function solo(p,i){
  const s=setup(p),key=JSON.stringify([s.key,i])
  if(single?.key!==key){
    const z=min(CLOCK.length-1.001,2*i/sub(p)),j=Math.floor(z),t=mix(CLOCK[j],CLOCK[j+1],z-j)
    const {body}=build(s.e,s.scale,t)
    distance(body)
    single={key,body,shadow:shaded(body,t)}
  }
  return {w,h,body:single.body.slice(),shadow:single.shadow.slice(),highlight:empty()}
}
module.exports={params,origin,frames,solo,field,fieldGroup,fieldMass,masses}

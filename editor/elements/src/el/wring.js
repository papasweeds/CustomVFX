'use strict';
// Drawing points and 24 Hz exposures. Construction axes follow the paper.
// The public mass axes are relative to the impact, positive y upwards.
const params={size:1,force:1,lobes:5,holes:3,tension:1,thickness:1,aspect:1,hold:1,seed:17,sub:2};
const origin={x:50,y:63};
const {sin,cos,PI,sqrt,hypot,exp,min,max,abs,atan2,floor,ceil}=Math;
const mix=(a,b,u)=>a+(b-a)*u;
const clamp=(x,l=0,h=1)=>max(l,min(h,x));
function ease(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function hash(n){
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
function scene(p,i,force2){
  const shapes=[],nodes=[],holes=[],lights=[];
  const seed=Math.round(p.seed*65536);
  function noise(j){
    const u=hash(seed+131*j)-hash(17*65536+131*j);
    return 2*(u-Math.round(u));
  }
  const {force,hold,thickness,tension,aspect}=p;
  const count=clamp(Math.round(p.lobes),4,7),air=clamp(Math.round(p.holes),2,4);
  const z=p.size**.81;
  // Pressure impulse, drag, and finite evaporation time. Extra dwell
  // delays the perforation wave, with the tail still spent by exposure 13.
  const age=max(0,i-2);
  const lag=3.8*(hold-1)+1.96*(tension-1)-1.46*(force-1);
  const t=i-lag*(1-exp(-age*1.45))*clamp(1-age/11)**.74;
  const front=i===0?1:1-.224*exp(-1.24*max(0,i-1)*force);
  const grow=i>0&&i<1?mix(.62,1,i**.8):1;
  const reach=grow*front*force**.47*z, roll=noise(1)*PI;
  const shear=noise(2)*.071, tilt=.047*noise(3);
  const width=grow*(i===0?1.225:1-.167*exp(-1.44*max(0,i-1)))*z*thickness**mix(.52,.84,ease(2.2,4.5,t))*force**.12;
  const gap=air-3;
  // Correlated displacement of the whole sheet keeps adjacent necks
  // registered as the launch directions vary.
  function pos(x,y){
    const u=x-50,v=y-63;

    const dx=u*cos(roll)-v*sin(roll)+shear*v+noise(4)*1.6*sin(v*.087);
    const dy=v*cos(roll)+u*sin(roll)+tilt*u+noise(5)*1.78*sin(u*.095);
    return {x:50+dx*reach,y:63+dy*reach*aspect};
  }
  function node(id,group,q,a,b,theta){
    const r=sqrt(a*b);
    const n={id,group,x:q.x-origin.x,y:origin.y-q.y,r,
      angle:-theta+(b>a?PI/2:0),stretch:max(a,b)/r,free:false};
    nodes.push(n);return n;
  }
  function ellipse(owner,q,rx,ry,a,k,arr=shapes){
    arr.push({owner,...q,rx,ry,a,k});
  }
  function glint(q,rx,ry,a){
    if(ry>.38&&rx>.72)ellipse(null,q,rx,ry,a,0,lights);
  }
  function fluid(id,group,x,y,rx,ry,a,k){
    if(min(rx,ry)<.48)return;
    const q=pos(x,y),theta=a+roll;
    const ax=rx*width,by=ry*width*aspect**.4;
    const b=node(id,group,q,ax,by,theta);
    ellipse(b,q,ax,by,theta,k*width);
    return b;
  }
  function stroke(id,group,course,k,shine=0,lit=.37){
    const points=[];
    for(let j=0;j<=32;j++){
      const {x,y,r}=course(j/32);
      points.push({...pos(x,y),r:max(.12,r*width)});
    }
    const q=points[16],u=points[0],v=points[32];
    const a=atan2(v.y-u.y,v.x-u.x),len=hypot(v.x-u.x,v.y-u.y);
    if(len<.1||q.r<.29)return;
    const b=node(id,group,q,len*.5+.38*q.r,q.r,a);
    shapes.push({owner:b,points,k:k*width});
    const j=Math.round(lit*32),c=points[j],s=points[j-2],e=points[j+2];
    if(shine&&c.r>1.32&&(i===0||t>=3.28)){
      const theta=atan2(e.y-s.y,e.x-s.x);
      const dir=sin(theta)>cos(theta)?1:-1;
      const off=(id==='bean'?.53:.43)*c.r*dir;
      glint({x:c.x-off*sin(theta),y:c.y+off*cos(theta)},
        min(len*.24,1.4*c.r)*shine,.333*c.r*shine,theta);
    }
    return b;
  }
  // A jet loses width at the leading needle. Three diverging impulses
  // and a short return under the left shoulder share the impact core.
  if(i===0){
    function jet(j,a,len,r,bend){
      a+=noise(11+j)*.17;len*=1+.1*noise(20+j);r*=1+.12*noise(30+j);
      stroke('jet'+j,'body',u=>{
        const d=len*u,v=bend*u*(1-u)*4;
        return {x:48.46+cos(a)*d-sin(a)*v,y:62.73+sin(a)*d+cos(a)*v,
          r:.64+r*(1-u**2.25)**1.06};
      },3.1,1,.56);
    }
    jet(0,-2.45,19.3,5.88,1.08);
    jet(1,-.52,22.3,5.53,-.45);
    jet(2,1.47,18.85,5.4,-.46);
    jet(3,2.99,14.83,4.87,-1.16);
  }else if(i<13){
    const n=j=>noise(80+j),split=count-5;
    const empty=force2??(t>=3.28?1:0), drain=ease(2.78,5.13,t);
    const loss=ease(2.05,4.34,t);
    // One material chart. Each reservoir owns its aperture, its rim and
    // the capillary links that pinch into satellites. Chart coordinates
    // are local, before the overall direction of the pressure impulse.
    function parcel(j,x,y,rx,ry,tilt,turn=0,run=0){
      const delta=turn+.245*n(j+10);
      const size=1+.212*n(j)+.056*n(j+30);
      const X=x-50,Y=y-63,f=1+.094*n(j+20)+run;
      const a=50+(X*cos(delta)-Y*sin(delta))*f;
      const b=63+(Y*cos(delta)+X*sin(delta))*f;
      const chart={x:a,y:b,delta,size,rx:rx*size,ry:ry*size,tilt:tilt+delta+.23*n(j+40)};
      chart.at=(u,v,gain=size)=>({x:a+gain*(u*cos(delta)-v*sin(delta)),y:b+gain*(v*cos(delta)+u*sin(delta))});
      return chart;
    }
    const many=max(0,split),few=max(0,-split);
    const A=parcel(0,29,40,19.55-2.75*many,18.95-2.3*many,-.37,-.075*many+.17*few,.088*many);
    const B=parcel(1,17.6,60.9,16.55-1.37*many,13.75-.71*many,.24,-.088*many-.07*few,.076*many);
    const C=parcel(2,37.7,90.6,17.64-2.16*many,18.02-1.63*many,-.66,.084*many-.32*few,.09*many);
    const D=parcel(3,60.6,87.1,20.75-2.55*many,15.61-1.48*many,-.53,-.06*many+.32*few,.132*many);
    const E=parcel(4,77.8,44.1,20.9-3.01*many,15.4-1.54*many,.81,-.018*many,.082*many);
    const F=parcel(5,55.9-2.7*many,40.1,8.1+3.6*min(1,many),12.2,.41,0,.48*min(1,many));
    const G=parcel(6,88.35,69.6,10.3,11.2,.22);
    const between=(a,b,k)=>({x:mix(a.x,b.x,k),y:mix(a.y,b.y,k)});
    function ink(id,q,x,y,angle,scale=1){
      const b=fluid(id,'body',q.x,q.y,x,y,angle,scale);
      if(b)shapes.at(-1).surface=n(290+nodes.length)+nodes.length*1.78;
    }
    function reservoir(id,a,life,glare=1){
      const k=(.98+.011*ease(1,2,i))*life;
      if(k<.06)return;
      ink(id,a,a.rx*k,a.ry*k,a.tilt,6.1);
      if((!empty||i<=3)&&glare&&k>.48)shapes.at(-1).gloss=glare;
    }
    // During recoil the last film is drawn up into the crown.
    const tuck=ease(4,4.58,t);
    const pool={...A,...A.at(-2*tuck,-12*tuck)};
    reservoir('pool',pool,1-.43*drain-.57*ease(3.95,5,t));
    reservoir('shoulder',B,1-.15*drain-.85*ease(3.91,5,t));
    reservoir('basin',C,(.968-.052*loss)*(1-empty));
    reservoir('heel',D,(.966-.73*ease(2.84,3.91,t))*(1-empty),.84);
    reservoir('fan',E,(1-.05*loss)*(1-empty));
    reservoir('ridge',F,1-.33*loss-.67*drain);
    if(many>1)reservoir('bank',G,(1-empty)*(1-.14*ease(2.43,3.2,t)));
    // Slower membrane under the lobes. It stretches with them and
    // retains a thin root at the two ends of the first torn seam.
    const hub={x:50,y:63};
    const load=(q,rx,ry,life,id,a=0)=>{if(life>.04)ink(id,q,rx*life,ry*life,a,6.4)};
    const joint=between(B,C,.405),center=between(B,E,.53);
    load(joint,8.37,16.8,1-ease(3.03,3.96,t),'saddle',-.39);
    load(between(A,center,.79),19.75,17.1,1-drain,'sheet',-.24);
    load(between(D,E,.49),many>1?9.1:12.1,22.7,1-ease(2.04,2.97,t),'spine',.17);
    load(hub,25.4,24.5,1-ease(1.99,3.24,t),'web');
    if(many&& !empty)load(between(C,D,.48),16.5,8.56,1,'keel');
    load(between(E,F,.39),9.8,11.2-many*2.15,1-ease(2.69,3.54,t),'lip',-.65);
    // Water rolls down the two underside lobes before it gathers
    // into the lower rim. Unequal bulbs leave a shallow saddle.
    if(!empty){
      // Only a full saddle carries the bead up with the ridge.
      // Keep the major lobes clear of secondary knobs.
      if(!many&&F.size>.94){
        const lip=F.at(-1.82,-11.55,F.size*(1-.12*loss));
        ink('pearlTop',lip,4.35,4.26,F.delta,2.9);
      }
      load(C.at(-1.1,12.12),9.8,6.32,.89,'belly',C.delta-.03);
      load(D.at(1.8,10.35),8.31,6.36,1,'crest',D.delta-.49);
      load(E.at(-7.83,-14.25),7.44,5.17,.87-.385*many,'cap',E.delta+.47);
      load(A.at(1.4,-14.12),7.97,6.42,.9-.31*many,'foam',A.delta);
    }
    const ring=many>1?[A,F,E,G,D,C,B]:[A,F,E,D,C,B];
    // The short transverse roots keep the film continuous for wide,
    // uneven launch angles. They disappear as the apertures take over.
    for(let j=0;j<ring.length;j++){
      const a=ring[j],b=ring[(j+1)%ring.length];
      const mid=between(hub,between(a,b,.5),many>1?.827:.86);
      const length=hypot(b.x-a.x,b.y-a.y);
      load(mid,length*.49,9.5-many*1.35,1-ease(2.05,many?3.56:3.17,t),'root'+j,atan2(b.y-a.y,b.x-a.x));
    }
    const age=max(0,t-1),pull=ease(1.44,3.36,t);
    const lift=ease(2.7,4.39,t);
    const first=abs(n(233))<.375?0:n(233)>0?1:2;
    // Air seeds travel from the inner shoulder of each reservoir.
    const P=between(hub,E,.52+.13*pull);
    P.y-=4.02-11*pull;
    const Q=between(hub,between(C,D,.376+.28*pull),.46+.056*pull);
    // The lower aperture rolls into the heel, leaving a loaded lip.
    const rollOut=empty?0:ease(1.2,3,t);
    Q.x+=4.08*rollOut+.81*rollOut**3;
    Q.y+=1.76*rollOut;
    const L=between(B,A,.11+.47*lift);
    L.x+=11.45-5*lift;
    const U=between(between(A,F,.51),hub,.11);
    U.y+=1.1;
    // Pressure draws the delayed opening toward the first seam,
    // instead of cutting a slot across a stationary wall.
    const apertures=[P,Q,L,U];
    if(!empty&&first&&air===3){
      apertures[2]=between(L,first===1?Q:P,.21*ease(1.44,3.05,t));
    }
    function hollow(j,q,a,b,angle){
      const g=reach/(thickness**.11);
      if(min(a,b)*g<.96)return;
      ellipse(null,pos(q.x,q.y),a*g,b*g*aspect**.8,angle+roll,2.72*width,holes);
      holes.at(-1).surface=j*1.7+.85+n(57+j);
    }
    const open=max(0,t-1.42);
    const radii=[ [6.65+4.99*age,4.14+6.11*age,-.18+E.delta],
      [9.78+4.78*age+4.36*rollOut,7.95+3.74*age-.98*rollOut,-.26+.192*rollOut**3+C.delta],
      [open*2.1+4.92*lift+1.14,open*2.69+5.47*lift+1.89,.16+B.delta],
      [5.6*age,6.14*age,.5+A.delta] ];
    // Keep individual openings until their own neck is pulled through.
    const openings=[];
    const order=air===3?[first,(first+1)%3]:[0,1];
    for(let j=0;j<max(air,empty?3:0);j++){
      if(j===2&&!open)continue;
      const q=apertures[j],r=radii[j];
      const gain=(1+.135*n(50+j))*(j===2&&order.includes(j)?1+.54*(1-lift):1);
      let limit=100;
      for(let k=0;k<air;k++)if(k!==j){
        const v=apertures[k];
        limit=min(limit,hypot(q.x-v.x,q.y-v.y)*.442);
      }
      const scale=mix(min(gain,limit/max(r[0],r[1])),gain,air===3?(order.includes(j)?1:ease(1,1.64,age)):ease(1,1.82,age));
      openings[j]={a:r[0]*scale,b:r[1]*scale,angle:r[2]};
      hollow(j,q,r[0]*scale,r[1]*scale,r[2]);
    }
    const vent=ease(air===3?.53:1.02,air===3?1.09:1.62,age)*(1-ease(1.36,2.65,age));
    const meet=between(apertures[order[0]],apertures[order[1]],.51);
    function merge(a,b,pressure){
      const from=apertures[a],to=apertures[b];
      const len=hypot(to.y-from.y,to.x-from.x);
      // The neck opens locally between the facing edges, never all
      // the way between centres. A wide ligament stays intact.
      const angle=atan2(to.y-from.y,to.x-from.x);
      function rim(j){
        const z=openings[j];
        return z?1/hypot(cos(angle-z.angle)/z.a,sin(angle-z.angle)/z.b):0;
      }
      const u=rim(a),v=rim(b),wall=len-u-v;
      if(wall<pressure&&wall>-6&&min(u,v)>2){
        const throat=between(from,to,clamp(.5+.5*(u-v)/len,.2,.8));
        const r=3.68+1.27*vent;
        hollow(4,throat,r+max(0,wall)*.5,r,angle);
      }
    }
    if(vent>.12){
      merge(order[0],order[1],6.4*vent);
      if(age>1.18&&!empty)for(let a=0;a<air;a++)for(let b=0;b<a;b++){
        if(!(order.includes(a)&&order.includes(b)))merge(a,b,7.25);
      }
    }
    // Release on the leading sector. Capillary recoil rounds both ends.
    const fracture=between(D,E,.39);
    // Air escapes through the leading seam. The aperture tilts with
    // the two reservoirs, even when the stronger one overlaps the other.
    const release=ease(1.54,1.99,age);
    if(release>.02&&!empty){
      const theta=atan2(D.x-E.x,E.y-D.y)+PI;
      const vent=between(hub,fracture,1.22);
      hollow(5,vent,24*release,6.41*release,theta);
    }
    if(!empty){
      const bulge=ease(2.12,2.95,t)*(1-.19*many);
      for(const [a,u,v,tag] of [[E,10,14,'upper'],[D,15.23,-6,'lowerCap']]){
        const q=a.at(u,v);
        if(bulge>.1)fluid(tag,'threads',q.x,q.y,(a===D?3.72:4.88)*bulge,5.19*bulge,a.delta,5.1);
      }
    }
    function pearl(id,j,birth,life,q,vx,vy,r,ratio,a,group='drops'){
      const d=t-birth-.25*n(90+j);
      if(d<0||d>=life)return;
      const radius=r*(1+.165*n(100+j))*(1-d/life)**.78;
      fluid(id,group,q.x+vx*d,q.y+vy*d,radius*ratio,radius/ratio,a,.65);
    }
    const spout=between(F,meet,.32);
    spout.x-=.56;
    const drip=between(spout,Q,.49);
    drip.x-=1.23;
    const primary=between(fracture,meet,.053);
    pearl('spray',0,2.65,7.3,primary,.5,-.18,4.84,1.12,-.98);
    pearl('dew',1,3.86,6.63,drip,.03,-1.02,2.39,1.12,-1.22);
    if(!empty)return {shapes,holes,lights,nodes,t,wet:i===0?0:1};
    // Residual ribbons travel around their local centre of curvature.
    // Their outer surface coasts, the inner surface catches up. The
    // thinner ends withdraw first, conserving the tangent at the crest.
    const strain=(tension-1)*.85;
    const tracks={};
    const paired=n(254)>-.35&&count!==4, fork=n(253)>-.35||count===7;
    // Rims use offsets along and across their own reservoir. The
    // thinning law is local to its curvature and available material.
    function arc(id,j,group,clock,source,dx,dy,a,bend,left,right,r,taper,k,shine,skew=0){
      if(min(left,right,r)<=.12)return;
      const kx=source.rx?source.size:1;
      const {x,y}=source.at(dx,dy,kx);
      a+=source.delta;
      r*=kx**.74;
      a+=n(150+j)*.17;bend*=1+.28*n(160+j);
      r*=1+.16*n(170+j);
      const turn=(1+.243*n(180+j))*sqrt(kx);
      const course=u=>{
        const f=2*u-1,d=f*(f<0?left:right)*turn;
        const angle=a+bend*d*.5, len=d*(1-(bend*d)**2/24);
        const draw=1-ease(1.5,3.45,clock);
        // The torn edge gathers back into the heavy side of each rim.
        const shift=draw*(j===5?-2.26*sin(PI*f):j===1?.71*sin(PI*f*1.7):
          j===7?2.06*f*f+1.17*sin(f*5):j===3?1.93*sin(PI*f+.42):0);
        const ridge=j===5?.46*sin(4*f+.15):j===1?.24*sin(5*f+.53):j===0?.075*sin(5*f-.6):j===7?.4*sin(7.5*f-.68):0;
        const round=j===3?1+draw*(.03-.45*exp(-15*(f+.08)**2)+.13*f):1;
        const unload=1-.132*exp(-((clock-1.16)**2)/.47);
        const R=r*max(0,1-f*f)**taper*(1+skew*f+ridge*(1-ease(1,5,clock)))*round*unload;
        return {x:x+len*cos(angle)-shift*sin(a),y:y+len*sin(angle)+shift*cos(a),r:R+.19*min(1,r)};
      };
      tracks[id]=course;
      stroke(id,group,course,k,shine,j===5?.61:j===7?.47:.37);
    }
    const phase=(j,cut)=>max(0,t-cut+.31*n(110+j)+.19*gap);
    const fade=(d,l,power)=>clamp(1-d/(l+strain))**power;
    const d=phase(0,4.91),cap=fade(d,7.95,1.16);
    const R=6.18*cap*(1-.302*ease(0,1.07,d))+.42*ease(5.64,7.4,d);
    const arch=ease(1,6.4,d);
    arc('crown',0,'arcs',d,A,-2.81+.49*d,-20.44-.187*d+R,-.084+.08*arch,
      mix(.055,.001,arch),19.08*fade(max(0,d-.73),7.66,1.46),19.4*fade(max(0,d-.73),7.66,1.44),
      R, .79-.26*arch,2.4,1.06,-.12);
    const e=phase(1,4.53),fast=fade(e,8.43,1.03);
    const arm=4.14*fast-.56*ease(2.43,3.6,e)+1.02*ease(4.66,7.44,e);
    arc('sprout',1,'arcs',e,E,-.76+.32*e-.96*sin(PI*ease(2.15,6.72,e)),-19.55+arm,fork?.45:.62,fork?.019:.048,
      10.89*fade(max(0,e-2.29),6.65,1.29),(fork?17.6:32)*fade(max(0,e-2.24),6.77,1.97),
      arm,.89,2.38,.83,-.23);
    const f=phase(2,3.54);
    const side=2.87*fade(f,7.91,1.18);
    if(fork)arc('side',2,'arcs',f,E,18.56+.21*f-side-.76*(1-ease(.6,3.02,f)),6.18+.15*f,1.65,.054,
      15.55*fade(f,7.81,1.02),14.2*fade(f,7.8,1.03),side,.81,1.64,0);
    const g=phase(3,5.04),bean=fade(g,7.03,1.55);
    const settle=ease(0,2.97,g);
    if(g<6.69)arc('bean',3,'body',g,B,-7.67+1.11*exp(-g*1.35)-1.16*sin(g*1.44)*exp(-g*.55)-.56*max(0,g-3.44),
      -7.77+3.18*(1-ease(0,1.04,g))+.84*settle,mix(-.65,-1.22,settle),-.146*(1-settle),
      5.01*fade(g,7.1,.72)+4.28*(1-settle),6.33*fade(g,7.1,.61)+1.12+2.77*(1-settle),
      8.52*bean*(1-.381*ease(0,2.08,g))+.62*settle, .81,2.1,1);
    const h=phase(4,4.26),heel=fade(h,8.82,1.52);
    const turn=ease(2.49,5.46,h);
    arc('pour',4,'arcs',h,C,-19.3+4.25*heel+.72*(1-turn),1.22,1.36,-.054*(1-turn),
      11.36*fade(h,9.48,1.02),17.3*fade(max(0,h-2.03),7.6,2.86),
      3.36*heel+.61,1.1,2.24,.9,-.53);
    const m=phase(5,4.73),low=fade(m,8.19,1.42);
    const recoil=ease(.81,6.36,m);
    arc('curlUnder',5,'arcs',m,C,5.51+6.49*recoil,14.74+1.04*recoil,
      -.24-.67*recoil,-.053*(1-recoil),
      18.07*fade(max(0,m-1.1),8,1.84),(paired?10.61:21)*fade(m,9.08,1.64),
      3.22*low+.65,1.07,1.55,.85,.51);
    const l=phase(6,4.47),right=fade(l,8.36,1.51);
    if(paired)arc('tail',6,'arcs',l,D,3.1,20.25-3.97*right-.14*(8-l),-.19,
      -.077*fade(l,5.83,1),10.47*fade(l,9.44,1.55),16.18*fade(l,9.87,1.97),
      2.9*right+.65,1.07,1.66,0);
    const stem={delta:F.delta,size:F.size,at:(u,v)=>({x:spout.x+u,y:spout.y+v})};
    const j=phase(7,4.53),thin=fade(j,7.75,1.52);
    arc('wick',7,'threads',j,stem,-6.41+.18*j,-6.65-1.06*j,1.48-.61*ease(2.3,3.69,j),-.032,
      7.63*fade(j,8.75,.98),16.6*fade(j,9.1,2.03),4.23*thin+1.04*(1-ease(6.59,7.36,j)),1.06,2.61,.58);
    const head=phase(8,4.8);
    arc('bud',8,'threads',head,F,.3-.19*head,-9.3-.88*head,-.72,.094,
      5.65*fade(head,5.14,1.14),4.11*fade(head,5.14,1.14),3.8*fade(head,5.14,.9),.77,1.16,.82);
    // Taper each ligament into the two lobes it still feeds.
    function link(id,group,j,left,u,right,v,r,bow,cut){
      const life=clamp((cut+.28*n(200+j)-t)/1.39);
      if(!life||!tracks[left]||!tracks[right])return;
      const a=tracks[left](u),b=tracks[right](v);
      const len=hypot(b.x-a.x,b.y-a.y);
      if(len<1||len>36)return;
      stroke(id,group,z=>{
        const bend=bow*4*z*(1-z)/len;
        return {x:mix(a.x,b.x,z)-(b.y-a.y)*bend,y:mix(a.y,b.y,z)+(b.x-a.x)*bend,
          r:r*(1-(j===2?.44:.77)*sin(PI*z))*sqrt(life)};
      },3.32);
    }
    link('tendril','threads',0,'crown',.72,'wick',.39,4.17,-1.95,6.74);
    link('tip','threads',1,'wick',.4,'bud',.52,4.1,.31,6.77);
    link('outer','arcs',2,'sprout',.76,'side',.4,3.14,-2.58,5.77);
    link('sling','arcs',4,'pour',.61,'curlUnder',.43,1.68,5.17,6.7);
    link('lower','arcs',5,'curlUnder',.69,'tail',.55,2.04,.04,6.72);
    link('tie','body',6,'bean',.28,'pour',.23,5.41,-6.7,4.54);
    link('gum','body',7,'crown',.49,'bean',.53,8.1,5.02,4.76);
    if((4.78-t)*1.22*width>=.62&&tracks.wick){
      const root=tracks.wick(.46),root2=between(B,C,.38);
      const release=clamp((4.78-t)*1.22);
      stroke('webThread','threads',u=>{
        const b=between(root,root2,u);
        return {x:b.x+5.53*sin(PI*u),y:b.y+3.37*sin(PI*u),
          r:(3.81-2.21*sin(PI*u))*release};
      },2.13);
    }
    const stub=B.at(.21,7.1);
    const end=B.at(6.9,5.2);
    pearl('remnant',10,3.25,3.01,end,.55,.04,10.01,1.21,.23+B.delta,'threads');
    pearl('wisp',11,3.26,2.39,between(joint,meet,.33),1.15,-.99,5.11,1.51,-.64,'threads');
    if(t<5.58&&tracks.bean){
      const root=tracks.bean(.24);
      stroke('hook','body',u=>({x:mix(root.x,stub.x,u),y:mix(root.y,stub.y,u)+3.7*sin(PI*u),
        r:(3.4-2.94*u)*sqrt(clamp(5.63-t))}),1.6);
    }
    // Detach satellites at the last material contact, not at the
    // current position of a tip which has already recoiled.
    const hinge=C.at(-11.68,-9.1);
    pearl('pinch',2,5.53,5.07,hinge,-.61,.49,2.19,1.17,-.74+C.delta);
    const elbow=many>1?between(G,E,.32):E.at(8.8,16.63);
    if(fork)pearl('edge',3,3.74,6.09,elbow,.53,.14,3.63,1.31,-.85+E.delta);
    const rim=A.at(15,-11.7), lip=E.at(-8.3,-14.6);
    const sources=[rim,lip,spout,E.at(13.4,-10),C.at(-11.8,12.6),
      B.at(-6.6,18.5),A.at(13,-10.9),D.at(-6.1,16.7),C.at(-11,11.8),F.at(7.6,-7.32)];
    function spray(j,birth,life,vx,vy,r,stretch,a){
      if(n(323+j)<-.39)return;
      const q=sources[j],u=.67*n(346+j);
      pearl('shed'+j,j+12,birth,life,q,vx+u,vy+.51*n(366+j),r,stretch,a+u);
    }
    spray(0,6.57,2.97,.29,.16,1.49,1.39,.96);
    spray(1,6.61,2.89,-1.93,1.1,1.38,1.15,-.28);
    spray(2,7.66,2.51,.24,-1.26,1.83,1.18,-1);
    spray(3,7.61,2.55,.41,-.59,1.86,1.4,.87);
    spray(4,7.53,2.94,-.61,.24,2.29,1.87,.84);
    spray(5,8.8,4.8,-1.38,-.18,1.38,1.49,.46);
    spray(6,7.85,2.94,-1.37,.74,1.69,1.37,.64);
    spray(7,7.61,2.59,.81,-.26,1.54,1.11,-.54);
    spray(8,7.91,2.78,1.78,-.74,1.36,1.26,.79);
    spray(9,7.82,2.43,-.92,-.59,1.37,1.3,-.52);
  }
  return {shapes,holes,lights,nodes,t,wet:i===0?0:1};
}
const w=306,h=447,s=3,depth=16;
const blank=()=>new Float32Array(w*h).fill(-depth);
const len=p=>13*(p.sub||1)+1;
// One framing transform for the entire shot, including extreme variations.
function prepare(p){
  const main=Array.from({length:len(p)},(_,i)=>{const sc=scene(p,i/(p.sub||1));sc.late=sc.t>=3.28;return sc});
  // The film turns into rims over several exposures. Both states are
  // drawn there and their distance fields are mixed, so nothing pops.
  const seq=main.slice();
  main.forEach((sc,i)=>{const k=ease(2.35,4.35,sc.t);if(i&&k>.004&&k<.996){sc.other=scene(p,i/(p.sub||1),sc.late?0:1);sc.other.late=!sc.late;sc.k=sc.late?1-k:k;seq.push(sc.other)}});
  let lo=50,hi=50,top=63,base=63;
  function extent(x,y,rx,ry){
    lo=min(lo,x-rx);hi=max(hi,x+rx);top=min(top,y-ry);base=max(base,y+ry);
  }
  for(const {shapes} of seq)for(const q of shapes){
    if(q.points)for(const b of q.points)extent(b.x,b.y,b.r,b.r);
    else extent(q.x,q.y,hypot(q.rx*cos(q.a),q.ry*sin(q.a)),hypot(q.ry*cos(q.a),q.rx*sin(q.a)));
  }
  const sx=min(1,51.5/(50-lo),50.1/(hi-50)),sy=min(1,60.5/(63-top),83/(base-63));
  const X=x=>50+(x-50)*sx,Y=y=>63+(y-63)*sy;

  for(const sc of seq){
    const safe=(x,span)=>{
      const margin=span+2.04;
      // Eased support limit, applied to centre lines before rasterisation.
      const lift=v=>v>2?v:v< -2?0:(v+2)**2/8;
      return x+lift(margin-x)-lift(x+margin-102);
    };
    for(const b of sc.nodes){b.x=b.x*sx;b.y*=sy}
    for(const q of [...sc.shapes,...sc.holes,...sc.lights]){
      if(q.points)for(const b of q.points){
        b.r*=min(sx,sy);b.x=safe(X(b.x),b.r);b.y=Y(b.y);
      }else{
        q.x=X(q.x);q.y=Y(q.y);
        q.rx*=hypot(sx*cos(q.a),sy*sin(q.a));q.ry*=hypot(sy*cos(q.a),sx*sin(q.a));
        if(q.owner)q.x=safe(q.x,hypot(q.rx*cos(q.a),q.ry*sin(q.a)));
      }
    }
  }
  return main;
}
// Analytic ellipses and tapered segment envelopes as in ready/whip.
function render(sc){
  const body=blank(),highlight=blank(),best=blank(),tiles=[];
  function paint(q,mode){
    const {owner:b,a:angle}=q,k=q.k*s,rx=q.rx*s,ry=q.ry*s;
    const points=q.points?.map(v=>({x:v.x*s-.5,y:v.y*s-.5,r:v.r*s}));
    const cx=q.x*s-.5,cy=q.y*s-.5,c=cos(angle),d=sin(angle);
    let left=w,right=0,top=h,bottom=0;
    const pad=depth+12;
    function bounds(x,y,u,v){
      left=min(left,x-u-pad);right=max(right,x+u+pad);
      top=min(top,y-v-pad);bottom=max(bottom,y+v+pad);
    }
    if(points)for(const q of points)bounds(q.x,q.y,q.r,q.r);
    else bounds(cx,cy,hypot(rx*c,ry*d),hypot(rx*d,ry*c));
    const x0=max(0,floor(left)),x1=min(w,ceil(right)+1),y0=max(0,floor(top)),y1=min(h,ceil(bottom)+1);
    if(x0>=x1||y0>=y1)return;
    const stride=x1-x0,arr=new Float32Array(stride*(y1-y0)).fill(-depth);
    if(!points){
      for(let y=y0;y<y1;y++)for(let x=x0,j=(y-y0)*stride;x<x1;x++,j++){
        const u=((x-cx)*c+(y-cy)*d)/rx,v=((y-cy)*c-(x-cx)*d)/ry;

        const m=sqrt(u*u+v*v);
        // Unequal patches of surface tension. Two broad lobulations
        // plus a local notch, fixed to this reservoir as it expands.
        let wave=0;
        if(q.surface!==undefined&&m>.36&&m<1.7){
          const phase=q.surface,phi=atan2(v,u);
          const A=sc.late ? (mode===1 ? .108 : .098) :
            mode===1 ? .083 : q.gloss ? .029 : .05;
          wave=ease(1,14,min(x,w-1-x,y,h-1-y))*A*min(rx,ry)*(.69*sin(3*phi+phase)+.48*cos(5*phi-phase*.6)
            -.86*exp(9*(cos(phi+phase)-1)))*ease(.36,.84,m)*(1-ease(1.27,1.7,m));
        }
        const ratio=m/max(.0001,sqrt((u/rx)**2+(v/ry)**2));
        arr[j]=max(-depth,min(1-m>0?min(rx,ry):depth,(1-m)*max(min(rx,ry),ratio)+wave));
      }
    }else for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,len=hypot(dx,dy);
      if(len<.00001)continue;
      const ux=dx/len,uy=dy/len,slope=clamp((b.r-a.r)/len,-.999,.999);
      const factor=slope/sqrt(1-slope*slope);
      const r=max(a.r,b.r)+pad;
      const l=max(x0,floor(min(a.x,b.x)-r)),rr=min(x1,ceil(max(a.x,b.x)+r));
      const top=max(y0,floor(min(a.y,b.y)-r)),bottom=min(y1,ceil(max(a.y,b.y)+r));
      for(let y=top;y<bottom;y++){
        const v=y-a.y;
        for(let x=l,j=(y-y0)*stride+l-x0;x<rr;x++,j++){
          const u=x-a.x,along=ux*u+uy*v,perp=uy*u-ux*v;
          const f=clamp(along+abs(perp)*factor,0,len);
          const dist=a.r+f*slope-sqrt((along-f)**2+perp*perp);
          if(dist>arr[j])arr[j]=dist;
        }
      }
    }
    const dest=mode===2?highlight:body;
    for(let y=y0;y<y1;y++)for(let j=(y-y0)*stride,l=y*w+x0;l<y*w+x1;l++,j++){
      let v=arr[j],a=dest[l];
      if(v<=-depth)continue;
      if(mode===1)a=-a;
      if(mode===0&&v>best[l])best[l]=v;
      const blend=k*ease(1,12,min(l%w,w-1-l%w,y,h-1-y));
      const e=blend-abs(a-v);
      dest[l]=(mode===1?-1:1)*(max(a,v)+(e>0?e*e/(4*blend):0));
    }
    if(mode===0)tiles.push({b,x0,x1,y0,y1,arr,stride});
  }
  for(const q of sc.shapes)if(!q.points&&q.owner.group==='body')paint(q,0);
  for(const q of sc.holes)paint(q,1);
  for(const q of sc.shapes)if(q.points||q.owner.group!=='body'){
    if(sc.t>0&&!sc.late&&q.points)continue;
    paint(q,0);
  }
  for(const q of sc.lights)paint(q,2);
  // Dampen cusps at mergers without rounding off the tips of needles.
  for(const stride of [1,w]){
    const temp=body.slice();
    for(let j=4*w;j<body.length-4*w;j++){
      if(abs(body[j])>8)continue;
      let v=body[j]*.36;
      for(let l=1;l<=4;l++)v+=(body[j-l*stride]+body[j+l*stride])*(.155-.05*(l-1));
      temp[j]=v;
    }
    body.set(temp);
  }
  return {body,highlight,best,tiles};
}
// Specular reflections follow the exposed, light-facing shoulder of
// each reservoir. Test the entire footprint against the finished field
// before committing a highlight. No intersection with a clipping mask.
function reflections(sc,body,light){
  const used=[];
  const lobes=sc.shapes.filter(q=>q.gloss).sort((a,b)=>b.rx*b.ry-a.rx*a.ry);
  for(const q of lobes){
    if(used.length===4)break;
    const rx=q.rx*s,ry=q.ry*s,c=cos(q.a),d=sin(q.a);
    const R=sqrt(rx*ry),cx=q.x*s-.5,cy=q.y*s-.5;
    const nx=q.x-origin.x,ny=q.y-origin.y;
    // Bias the normal toward the outside of the sheet, in the lit quadrant.
    const target=-2.356+clamp((nx-ny)*.027,-.63,.63);
    let best=null;
    for(const turn of [0,-.24,.24,-.51,.51,-.78,.78]){
      const a=clamp(target+turn,-3.08,-1.63);
      const u=cos(a-q.a),v=sin(a-q.a);
      const x=rx*u*c-ry*v*d,y=rx*u*d+ry*v*c;
      if(x*nx+y*ny<-.16*R*hypot(nx,ny))continue;
      // Skip submerged shoulders and those facing a hole.
      let exposed=false;
      for(let j=1;j<=1.29;j+=.06){
        const i=Math.round(cx+j*x),k=Math.round(cy+j*y);
        if(i<0||i>=w||k<0||k>=h||body[k*w+i]<0){exposed=true;break}
      }
      if(!exposed)continue;
      const theta=q.a+atan2(ry*u,-rx*v),ct=cos(theta),st=sin(theta);
      for(const f of [.618,.55,.48,.69,.395]){
        const X=cx+f*x,Y=cy+f*y;
        for(const k of [1,.86,.71,.58]){
          const m=R*.397*q.gloss*k,n=R*.183*q.gloss*k;
          const score=k-.27*abs(turn)-.54*abs(f-.618);
          if(n<2.5||score<=(best?.score||0))break;
          if(used.some(b=>hypot(X-b.X,Y-b.Y)<m+b.m+6))break;
          // Margin includes sampling and propagation error, in raster pixels.
          let ok=true;
          for(let j=0;j<48;j++){
            const phi=2*PI*j/48,dx=(m+.9)*cos(phi),dy=(n+.9)*sin(phi);
            const l=Math.round(Y+dx*st+dy*ct)*w+Math.round(X+dx*ct-dy*st);
            if(!(body[l]>=5.8)){ok=false;break}
          }
          if(!ok)continue;
          const pixels=[];
          for(let j=floor(Y-m)-2;j<=Y+m+2&&ok;j++)for(let i=floor(X-m)-2;i<=X+m+2;i++){
            const dx=i-X,dy=j-Y,l=j*w+i;
            const dist=n*(1-hypot((dx*ct+dy*st)/m,(dy*ct-dx*st)/n));
            if(dist>=0&&!(body[l]>=6)){ok=false;break}
            if(dist>=-2)pixels.push([l,dist]);
          }
          if(ok)best={X,Y,m,pixels,score};
        }
      }
    }
    if(best){
      for(const [l,d] of best.pixels)light[l]=max(light[l],d);
      used.push(best);
    }
  }
}
function sealSpecks(field,w,h){
  // Only boundary samples can start a small enclosed component. Stop
  // searching as soon as the component is large enough to be intentional.
  const seen=new Uint8Array(w*h),q=new Int32Array(50);
  for(let i=w;i<field.length-w;i++){
    const wet=field[i]>0;
    if(seen[i]||wet===(field[i-1]>0)||wet===(field[i-w]>0))continue;
    const threshold=wet?12:46;
    let n=1;
    q[0]=i;seen[i]=1;
    let keep=false;
    for(let k=0;k<n&&n<threshold&&!keep;k++){
      const j=q[k];
      for(const v of [j-1,j+1,j-w,j+w]){
        if((field[v]>0)!==wet)continue;
        if(seen[v]===2){keep=true;break}
        if(!seen[v]){seen[v]=1;q[n++]=v}
      }
    }
    keep=keep||n>=threshold;
    for(let k=0;k<n;k++){
      seen[q[k]]=2;
      if(!keep)field[q[k]]=wet?-1:1;
    }
  }
}
// Reinitialise the distance band from subpixel zero crossings by upwind sweeps.
function distance(field,w,h){
  const dist=new Float32Array(w*h).fill(16);
  for(let y=1;y<h-1;y++)for(let i=y*w+1;i<(y+1)*w-1;i++){
    const a=field[i];
    if(abs(a)>5)continue;
    const wet=a>0;
    const x=wet?min(field[i-1],field[i+1]):max(field[i-1],field[i+1]);
    const v=wet?min(field[i-w],field[i+w]):max(field[i-w],field[i+w]);
    const dx=(x>0)!==wet?a-x:0,dy=(v>0)!==wet?a-v:0;
    if(dx||dy)dist[i]=abs(a)/sqrt(dx*dx+dy*dy);
  }
  for(const dir of [1,-1,1,-1]){
    const end=dir===1?dist.length-w-1:w;
    for(let j=dir===1?w+1:dist.length-w-2;j!==end;j+=dir){
      const x=j%w===(dir===1?0:w-1)?16:dist[j-dir],y=dist[j-dir*w];
      if(min(x,y)>=dist[j])continue;
      const d=abs(x-y);
      const v=d>=1?min(x,y)+1:.5*(x+y+sqrt(2-d*d));
      if(v<dist[j])dist[j]=v;
    }
  }
  for(let i=0;i<dist.length;i++)field[i]=field[i]>0?dist[i]:-dist[i];
}
// Track release from the remaining sheet using actual wet connections.
// Only material with visible support is exposed as a rig control. The
// arc clock is independent of the number and order of field queries.
function resolve(sc,result,history,i){
  const {body,best,tiles}=result;
  const count=body.length,component=new Int16Array(count),queue=new Int32Array(count);
  let total=0,largest=0,area=0;
  for(let j=0;j<count;j++)if(body[j]>0&&!component[j]){
    let n=1;queue[0]=j;component[j]=++total;
    for(let a=0;a<n;a++){
      const k=queue[a];
      for(const v of [k-1,k+1,k-w,k+w])if(body[v]>0&&!component[v]){
        component[v]=total;queue[n++]=v;
      }
    }
    if(n>area){largest=total;area=n}
  }
  const votes=new Int32Array(total+1);
  for(const tile of tiles){
    const {b,x0,x1,y0,y1,arr,stride}=tile;
    const id=b.id;
    let win=0;
    votes.fill(0);
    for(let y=y0;y<y1;y++)for(let j=(y-y0)*stride,k=y*w+x0;k<y*w+x1;k++,j++){
      const c=component[k];
      if(!c||arr[j]!==best[k])continue;
      if(++votes[c]>votes[win])win=c;
    }
    tile.island=win;
    if(!win)continue;
    // Measure support after the holes have eaten into the parent ellipse.
    // Keep the control inside its own material even on a hollow crescent.
    let nearest=Infinity,pivot=-1,xx=0,yy=0,xy=0,mx=0,my=0,n=0;
    for(let y=y0;y<y1;y++)for(let x=x0,j=(y-y0)*stride,k=y*w+x0;x<x1;x++,k++,j++){
      if(component[k]!==win||arr[j]!==best[k])continue;
      const u=(x+.5)/s-origin.x,v=origin.y-(y+.5)/s;
      const d=(u-b.x)**2+(v-b.y)**2-.24*body[k];
      if(d<nearest){nearest=d;pivot=k}
      xx+=u*u;yy+=v*v;xy+=u*v;mx+=u;my+=v;n++;
    }
    b.x=(pivot%w+.5)/s-origin.x;b.y=origin.y-(floor(pivot/w)+.5)/s;
    mx/=n;my/=n;xx=xx/n-mx*mx;yy=yy/n-my*my;xy=xy/n-mx*my;
    if(n>8){
      b.r=sqrt(n/(PI*s*s));
      const diff=hypot(xx-yy,2*xy);
      const st=((xx+yy+diff+.04)/(xx+yy-diff+.04))**.25;
      if(st>1.08){
        const a=atan2(2*xy,xx-yy)*.5;
        b.angle=a+PI*Math.round((b.angle-a)/PI);
      }
      b.stretch=st;
    }
    const prev=history.get(id);
    const part=prev?(prev.frame===i-1?prev.part:prev.part+1):0;
    b.free=!!(prev?.free||win!==largest||sc.t>=6.63);
    history.set(id,{part,frame:i,free:b.free});
    if(part)b.id+='.'+part;
  }
  // A primitive fully behind the sheet contributes no exclusive pixels.
  // Fold its exterior distance support into the closest live control.
  const active=tiles.filter(q=>q.island);
  for(const tile of tiles)if(!tile.island&&active.length){
    let dist=Infinity;
    for(const q of active){
      const d=(tile.b.x-q.b.x)**2+(tile.b.y-q.b.y)**2;
      if(d<dist){tile.delegate=q.b;dist=d}
    }
  }
  result.component=component;
  result.nodes=active.map(q=>q.b);
}
let cache;
function build(options,i){
  const p={...params,...options},key=JSON.stringify(p);
  if(cache?.key!==key)cache={key,seq:prepare(p),built:[],history:new Map()};
  while(cache.built.length<=i){
    const frame=cache.built.length,result=drawing(cache.seq[frame],frame,p);
    resolve(cache.seq[frame],result,cache.history,frame);
    cache.built.push(result);
  }
  return cache.built[i];
}
function drawing(sc,frame,p){
    const result=render(sc);
    const {body,highlight}=result;
    if(sc.nodes.length){
      sealSpecks(body,w,h);
      distance(body,w,h);
      if(sc.other){
        const b=render(sc.other).body;sealSpecks(b,w,h);distance(b,w,h);
        for(let j=0;j<b.length;j++)body[j]=body[j]*(1-sc.k)+b[j]*sc.k;
        sealSpecks(body,w,h);distance(body,w,h);
      }
      if(frame>0&&(frame/(p.sub||1)<=3||sc.t<3.28)){
        highlight.fill(-depth);
        reflections(sc,body,highlight);
      }else for(let j=0;j<body.length;j++)highlight[j]=min(highlight[j],body[j]-1.42);
      sealSpecks(highlight,w,h);
      distance(highlight,w,h);
    }
    return result;
}
// One frame alone, without the pieces and their history: enough for a draft.
let plan;
function solo(options,i){
  const p={...params,...options},key=JSON.stringify(p);
  if(plan?.key!==key)plan={key,seq:prepare(p),at:new Map()};
  if(!plan.at.has(i))plan.at.set(i,drawing(plan.seq[i],i,p));
  const {body,highlight}=plan.at.get(i);
  return {w,h,body:body.slice(),highlight:highlight.slice(),shadow:blank()};
}
function field(p,i,select){
  const {body,highlight,tiles,best,component}=build(p,i);
  const shadow=blank();
  if(!select)return {w,h,body:body.slice(),highlight:highlight.slice(),shadow};
  const part=blank(),light=blank();
  let active=false;
  // Overlap around the interface on both sides. For every sample, at
  // least one tile has zero deficit, so max reproduces the common field.
  for(const {b,delegate,island,x0,x1,y0,y1,arr,stride} of tiles)if(select(delegate||b)){
    active=true;
    for(let y=y0;y<y1;y++)for(let j=(y-y0)*stride,l=y*w+x0;l<y*w+x1;l++,j++){
      const m=arr[j],e=best[l]-m;
      if(component[l]&&component[l]!==island&&e>0)continue;
      const d=min(body[l],max(m+2.38,body[l]-max(0,e-2.6)));
      if(d>part[l])part[l]=d;
    }
  }
  if(active){
    // Continue the distances through the support boundary instead of
    // resetting to the empty value at the rectangular tile limit. The
    // common SDF bounds each pass and remains attained by its owner.
    const diagonal=Math.SQRT2;
    for(const dir of [1,-1]){
      for(let j=dir===1?0:part.length-1;j>=0&&j<part.length;j+=dir){
        if(part[j]===body[j])continue;
        const ax=j-dir,ay=j-dir*w;
        const first=j%w===(dir===1?0:w-1),last=j%w===(dir===1?w-1:0);
        let v=first?part[j]:max(part[j],part[ax]-1);
        if(ay>=0&&ay<part.length){
          v=max(v,part[ay]-1);
          if(!first)v=max(v,part[ay-dir]-diagonal);
          if(!last)v=max(v,part[ay+dir]-diagonal);
        }
        part[j]=min(body[j],v);
      }
    }
    for(let j=0;j<part.length;j++)light[j]=min(highlight[j],part[j]);
  }
  return {w,h,body:part,highlight:light,shadow};
}
function masses(p,i){return build(p,i).nodes.map(b=>({...b}))}
function fieldGroup(p,i,group){return field(p,i,b=>!b.free&&b.group===group)}
function fieldMass(p,i,id){return field(p,i,b=>b.id===id)}
/* the rig needs only the size and the number of drawings */
function frames(p=params){return Array.from({length:len(p)},()=>({w,h}))}
module.exports={params,origin,frames,solo,field,fieldGroup,fieldMass,masses};

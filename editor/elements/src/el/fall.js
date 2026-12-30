'use strict';
// Coordinates in drawing points from the top left until the public mass API.
// A phase is one turn of the complete train, not the age of a single band.
const KEEP=require('./keep.js');
const params={size:1,length:1,width:1,bend:1,bands:2,foam:1,speed:1,seed:1,sub:2};
const origin={x:104,y:23};
const w=366,h=543,N=w*h,TAU=2*Math.PI;
const {min,max,abs,sin,cos,sqrt,exp,hypot,atan2,ceil,floor,round}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
function ease(a,b,x){let u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
function join(a,b,k){let e=k-abs(a-b);return max(a,b)+(e>0?e*e/(4*k):0)}
function rng(seed){
  return j=>{
    let n=(Math.imul(j,1039)+Math.round(seed*65536))|0;
    n=Math.imul(n^(n>>>16),0x21f0aaad);
    n=Math.imul(n^(n>>>15),0x735a2d97);
    return ((n^(n>>>15))>>>0)/2147483648-1;
  };
}
const blank=()=>new Float32Array(N).fill(-16);
const count=p=>12*max(1,round(p.sub));
function scene(p,i){
  const n=rng(p.seed), speed=max(0,round(p.speed)),period=count(p);
  const time=(((i%period)+period)%period)/period*speed, phase=time%1, a=TAU*phase;
  // Only the id suffix counts completed turns for multi-turn playback.
  const turnID=round(time-phase);
  const F=clamp(p.foam,.5,1.6), width=clamp(p.width,.55,1.5);
  const bend=clamp(p.bend,0,1.6),turn=min(1,bend);
  const size=p.size<=1?p.size:1+.14*Math.tanh((p.size-1)/.21);
  const sx=size, sy=min(1.086,size*(p.length<=1?p.length:1+.088*Math.tanh((p.length-1)/.19)));
  const X=x=>64+(x-64)*sx,Y=y=>94+(y-94)*sy;
  const top=61+43*turn-45*max(0,sx-1), bottom=top-58.5*bend+(5.8*n(0)+3.9*n(1))*turn;
  // Give extreme bends room within the same raster. The whole course moves,
  // including the lower splash. No per-frame bounding-box normalisation.
  const foot=max(4+64*(1-1/sx)+30*width+5,bottom);
  const nodes=[],tiles=[],body=blank(),best=blank(),highlight=blank(),shadow=blank();
  function mass(id,group,x,y,rx,ry,dir=0,free=false){
    rx*=sx;ry*=sy;
    let r=sqrt(rx*ry);
    const m={id,group,x:X(x)-origin.x,y:origin.y-Y(y),r,
      angle:-dir+(ry>rx?Math.PI/2:0),stretch:max(rx,ry)/r,free};
    nodes.push(m); return m;
  }
  // Whip's variable-radius envelope. The sampled arc owns one tile and
  // contributes once to the blend, independently of the integration step.
  function stroke(owner,k,fn,steps=16,cut=false){
    const path=[];let x0=w,x1=0,y0=h,y1=0;
    for(let j=0;j<=steps;j++){
      const q=fn(j/steps),x=X(q.x)*3-.5,y=Y(q.y)*3-.5,r=q.r*3*sqrt(sx*sy),d=r+16;
      path.push({x,y,r});
      x0=min(x0,floor(x-d));x1=max(x1,ceil(x+d)+1);
      y0=min(y0,floor(y-d));y1=max(y1,ceil(y+d)+1);
    }
    x0=max(0,x0);x1=min(w,x1);y0=max(0,y0);y1=min(h,y1);
    if(x0>=x1||y0>=y1)return;
    const stride=x1-x0,arr=new Float32Array(stride*(y1-y0)).fill(-16);
    for(let j=1;j<=steps;j++){
      const b=path[j],q=path[j-1],dx=b.x-q.x,dy=b.y-q.y,L=max(1e-8,hypot(dx,dy));
      const c=dx/L,s=dy/L,m=(b.r-q.r)/L,f=m/sqrt(max(1e-9,1-m*m));
      const pad=max(q.r,b.r)+16;
      const l=max(x0,floor(min(q.x,b.x)-pad)),r=min(x1,ceil(max(q.x,b.x)+pad));
      const t=max(y0,floor(min(q.y,b.y)-pad)),d=min(y1,ceil(max(q.y,b.y)+pad));
      for(let y=t;y<d;y++)for(let x=l,jj=(y-y0)*stride+l-x0;x<r;x++,jj++){
        const u=x-q.x,v=y-q.y,z=c*u+s*v,e=c*v-s*u;
        const b=m>=1?L:m<=-1?0:clamp(z+abs(e)*f,0,L);
        arr[jj]=max(arr[jj],q.r+m*b-sqrt((z-b)**2+e*e));
      }
    }
    for(let y=y0;y<y1;y++)for(let j=(y-y0)*stride,l=y*w+x0;l<y*w+x1;j++,l++){
      const d=arr[j];if(d<=-16)continue;
      if(cut)body[l]=-join(-body[l],d,3*k);
      else {body[l]=join(body[l],d,3*k);best[l]=max(best[l],d)}
    }
    if(!cut)tiles.push({owner,x0,x1,y0,y1,stride,arr});
  }
  // The banks turn through unequal angles. Sections across the stream
  // tilt into the bend and flatten again on the nearly vertical run.
  const wave=a+.85*n(2),swell=1.2*n(4);
  function bank(u){
    const v=1-u,uv=3*u*v;
    const d=foot-top;
    const L=top+uv*(v*(.79*d-1.7+2.9*n(1))+u*(d-24+5.5*n(2)))+(d-27.6)*u**3;
    const R=top+uv*(v*.437*d+u*(d+25.3+5.5*n(2)))+(d+27.83)*u**3;
    const run=wave-TAU*u,breath=sin(run*2+.73);
    const centre=mix(61,.5*(L+R),turn)+u*(.37*sin(run+1.35)+.22*breath)
      +.35*sin(a+u*4)*turn+turn*sin(Math.PI*u)*(-1.03+.86*sin(wave+.38));
    const fan=mix(2.3+26*u*(2-u),(R-L)*.5+1.7*v**4,turn);
    const half=max(1.6,fan*width*(1+.1*n(4)+(.009+.046*u)*cos(wave-.8+.83*(1-u))+.009*breath+.003*u));
    const yl=21.6+uv*(v*1.15+u*53.4)+112.4*u**3;
    const yr=24.8+uv*(v*16.8+u*61)+112.2*u**3;
    const y=23+111*u;
    return {x:centre,r:half,l:mix(y,yl,turn),b:mix(y,yr,turn)};
  }
  // Three overlapping handles follow the changes of tangent. The bounds
  // of each handle extend well inside both neighbouring handles.
  const main=[];
  for(let k=0;k<3;k++){
    const u=.155+.306*k,b=bank(u),q=bank(u-.04),r=bank(u+.04);
    const dir=atan2(r.l+r.b-q.l-q.b,2*(r.x-q.x));
    main.push(mass('stream'+k,'stream',b.x,(b.l+b.b)/2,23+5*u,b.r*.95,dir));
  }
  const inlet=bank(0),mouth=(inlet.l+inlet.b)/2;
  const lipX=mix(61,foot,turn);
  const pool=mass('lip','foam',lipX,131,26*width,10);
  const stream=main.map(()=>blank()),lip=blank(),glints=blank();
  for(const [owner,arr] of [...main.map((m,k)=>[m,stream[k]]),[pool,lip]])tiles.push({owner,x0:0,x1:w,y0:0,y1:h,stride:w,arr});
  // A train repeats after exactly bands pitches. Each interface is a set
  // of unequal, weighted lobes sharing valleys and a little transverse drift.
  const bands=clamp(round(p.bands),1,4);
  const channels=[];
  function fringe(key,num,broad=false,pool=false){
    let cells=[],sum=0;
    for(let j=0;j<num;j++){
      const k=key+7*j,span=1+(broad?.18:.47)*n(k);
      cells.push({start:sum,span,depth:.056+.021*n(k+1),shift:.024*n(k+2),
        skew:n(k+3)*.36,lag:TAU*n(k+4)});
      sum+=span;
    }
    if(pool)for(const q of cells)channels.push({middle:(q.start+.5*q.span)/sum,span:q.span/sum});
    return v=>{
      let z=clamp(v)*sum;
      const q=cells.find(q=>z<=q.start+q.span)||cells[num-1];
      let t=2*(z-q.start)/q.span-1;
      t+=q.skew*(1-t*t)*.62;
      const arc=sqrt(max(0,1-t*t)+.004)-.063,flow=sin(a+q.lag);
      return -.058+arc*(.034+q.depth+.65*q.shift+.013*flow)
        +.013*sin(11*v+a)+.013*cos(7*v+key*1.25-a);
    };
  }
  const train=[];
  for(let j=0;j<bands;j++){
    const key=150+100*j;
    train.push({back:j%2?fringe(key,3,true):fringe(key,4+round(.76*n(key-1))),front:fringe(key+46,4+round(n(key-2))),
      phase:phase+(j+.072*n(key-3))/bands+.055+.15*n(4)});
  }
  // A white crest cuts through the last blue gap as it reaches the lip.
  // Age is measured along the train, including the preceding turn.
  const approach=min(2.1,4.2/bands),exit=min(2.85,6/bands);
  const impact=train.map((b,j)=>({age:12*(b.phase-.952-round(b.phase-.952)),j}))
    .find(b=>b.age>-approach&&b.age<exit);
  const upper=impact?blank():null;
  const head=fringe(500,4+round(n(499)),false,true);
  const lights=Array.from({length:8+round(n(55))},(_,j)=>{
    const k=600+j*5;
    return {v:.5+.34*sin(j*2.4+1.1*n(k)),u:phase+(j+.4*n(k+1))/8,
      r:.75+.16*n(k+2),length:.049+.016*n(k+3),skew:n(k+4)};
  });
  // Invert the streaming coordinates on scanlines. Precompute the rays at
  // equal intervals in v and interpolate between adjacent streamlines.
  const steps=192, lanes=112;
  const banks=Array.from({length:steps+1},(_,j)=>bank(j/steps));
  const rays=Array.from({length:lanes+1},(_,j)=>({v:j/lanes,k:0,x:0,u:0}));
  for(let iy=0;iy<h;iy++){
    const y=94+((iy+.5)/3-94)/sy;
    if(y<16||y>147)continue;
    for(let j=0;j<=lanes;j++){
      const q=rays[j],v=q.v;
      let k=q.k;
      while(k<steps-1&&mix(banks[k+1].l,banks[k+1].b,v)<y)k++;
      const b=banks[k],c=banks[k+1],z=mix(b.l,b.b,v),f=clamp((y-z)/(mix(c.l,c.b,v)-z));
      q.k=k;q.u=(k+f)/steps;
      q.x=mix(b.x,c.x,f)+mix(b.r,c.r,f)*(2*v-1);
    }
    const left=rays[0].x,right=rays[lanes].x,span=right-left;
    const x0=max(0,floor(3*X(left)-17)),x1=min(w,ceil(3*X(right)+17));
    let j=0;
    for(let ix=x0,index=iy*w+x0;ix<x1;ix++,index++){
      const x=64+((ix+.5)/3-64)/sx;
      while(j<lanes-1&&rays[j+1].x<x)j++;
      const b=rays[j],c=rays[j+1],f=clamp((x-b.x)/max(.00001,c.x-b.x));
      const u=mix(b.u,c.u,f),v=(j+f)/lanes;
      // Flight time includes the longer path on the outer bank. It runs
      // almost linearly near the lip while gravity steepens the trajectory.
      const flight=u+.124*u*(u-.72);
      const cap=136+3.4*F-4.5*(2*v-1)**8+1.35*sin(7*v+a*2)+2.4*(v-.5);
      const edge=min(x-left,right-x,y-mix(21.6,24.8,v)*turn-23*(1-turn));
      const d=-join(-edge,y-cap,4.5)*3;
      if(d<=-16)continue;
      const extent=min(d,(134+2*sin(a+v*4)-y)*3);
      stream[0][index]=max(-16,min(extent,(.408-u)*360));
      stream[1][index]=max(-16,min(extent,(u-.245)*360,(.722-u)*420));
      stream[2][index]=max(-16,min(extent,(u-.56)*420));
      lip[index]=max(-16,min(d,(y-122-2*cos(a+v*4))*3));
      body[index]=d;best[index]=max(stream[0][index],stream[1][index],stream[2][index],lip[index]);
      if(d< -4)continue;
      const advect=a-TAU*u,local=sin(advect*2+v*3);
      const drift=v*(1-v)*(.12*local+.09*sin(advect+v*9+swell));
      const across=clamp(v+drift);
      // The narrow streaks above the rim travel with the same current.
      const rim=ease(0,.32,u), eddy=sin(advect+1.3)+.66*local;
      const shadeWidth=1+rim*(3.35+1.22*eddy+1.1*sin(advect*3+.5));
      const strand=1.35-abs(right-x-shadeWidth-1.6-.68*sin(advect*2));
      let dark=max(shadeWidth-(right-x),min(strand,2.2*eddy+rim-1)),white=-12;
      const tail=124+5.1*sin(2*a-1.68)+2.16*sin(a+v*4)-8*(F-1)+head(across)*133-6*(2*v-1)**6;
      white=y-tail;
      dark=max(dark,min(white+4.9+1.75*local,-white));
      let clear=16;
      for(let j=0;j<bands;j++){
        const band=train[j];
        let z=flight-band.phase;
        z-=round(z);
        if(abs(z)>.23&&!(impact?.j===j&&y>86))continue;
        const pressure=.57+.43*ease(0,.56,u);
        const depth=.051*F*pressure*min(1,2/bands);
        const sweep=.016*sin(a+v*6)-.012*local;
        const back=(z+depth-(band.back(across)+sweep)*pressure)*130;
        const front=(depth+(band.front(clamp(v-drift*.6))+.63*sweep)*pressure-z)*130;
        const start=80*(u-.067-.016*sin(v*8));
        if(impact?.j===j&&y>86)upper[index]=back;
        if(abs(z)>.23)continue;
        white=max(white,min(back,front,start));
        if(j%2)clear=min(clear,max(-back-9,back+.1));
        const taper=10*exp(-((across-.86-.019*local)**2)*690)
          +7*exp(-((across-.54-.022*sin(advect))**2)*800);
        dark=max(dark,min(-back,back+pressure*(4.1+1.78*local+taper),start),
          min(-front,front+pressure*(1.8+1.4*local),start));
      }
      for(let j=0;j<lights.length;j++){
        const l=lights[j],du=u-l.u,z=du-round(du);
        if(abs(z)>l.length*1.6)continue;
        const offset=(v-l.v)*span+.67*l.skew+z*(10*l.skew)+.37*local;
        const life=ease(.065,.18,u)*ease(.96,.8,u);
        const q=z/l.length;
        glints[index]=max(glints[index],3*min(clear,l.r*(life-sqrt(q*q+(offset/l.r)**2))));
        dark=max(dark,min(clear,1.14*(life-sqrt((.8*q-.25)**2+((offset-1.1)/1.15)**2))));
      }
      highlight[index]=white*3;shadow[index]=dark*3;
    }
  }
  // Six unequal lobes, fed twice per turn. The deepest one takes the
  // central current. Two narrower lobes feed the smaller drops.
  const num=6, fingers=[],weights=[];
  let total=0,sum=0;
  const jet=.57+.066*n(61);
  for(let j=0;j<num;j++){
    const s=(j+.5)/num;
    const load=exp(-((s-jet)**2)*108);
    const weight=.89+.50*load+.21*n(700+13*j)+.24*(j===1);
    weights.push(weight);total+=weight;
  }
  for(let j=0;j<num;j++){
    const k=700+13*j,v=(sum+.5*weights[j])/total;
    sum+=weights[j];
    const side=2*v-1, pitch=57.4*width*weights[j]/total;
    const root=lipX+28.7*width*side;
    const load=exp(-((v-jet)**2)*75);
    const release=.82+.27*side+.31*(j===2)+.405*(j===4)+.033*n(k+5)-.08*load+.057*sin(a)*(j===0);
    const clock=2*time-release, pulse=cos(TAU*(clock+.16));
    const sway=sin(a+2.5*n(k+1)+side);
    const pressure=.52+.48*pulse;
    const x=root+width*(1.1+.78*n(k+2)+1.42*sway+.35*side*pressure+1.23*load*sin(a*2));
    const bow=width*(1.36*n(k+5)+.54*sway);
    const bulk=.5+.45*load+.22*n(k+4);
    const r=pitch*min(.72,.432+.214*bulk+.082*pressure)*F**.34;
    const reach=7.3+6.5*load+2.35*side+1.6*n(k+3)+6.5*pressure+1.25*sway+1.5*(j===1)-1.3*(j===4);
    const tip=138+min(22,reach*F**.65);
    const y=tip-r;
    const m=mass('finger'+j,'foam',x,(y+130)/2,r,(y-130)/2+r);
    stroke(m,2.9,u=>({x:mix(mix(lipX+.9,root,.88),x,u)+bow*sin(u*Math.PI),y:mix(130,y,u),
      r:mix(.61*pitch,r,u)*(1-(.06+.32*pressure)*sin(Math.PI*u))}));
    fingers.push({x,y,r,root,k,pitch,v,m,clock,load,side});
  }
  // The air channels open upwards from between the tips. A rounded,
  // travelling roof leaves a narrowing neck before the next detachment.
  for(let j=0;j<num-1;j++){
    const f=fingers[j],g=fingers[j+1];
    const {k,clock}=f, swing=sin(TAU*clock+1.4*n(k+6));
    const roof=145.8+3.85*swing+1.8*n(k+7)+2.6*sin(a+j*2)-2.3*(j===2||j===3);
    const radius=min(f.pitch,g.pitch)*(.156+.048*cos(TAU*clock)+.035*n(k+8));
    stroke(null,1.65,u=>({
      x:mix(f.root+f.pitch/2,mix(f.x,g.x,f.r/(f.r+g.r)),u)+width*(.84*sin(5*u+swing)+.6*swing),
      y:mix(roof,162,u),r:radius*(.65+1.16*sin(5.2*u)+.4*u+.18*u*u)
    }),18,true);
  }
  // Round the suspended bulbs after opening the channels.
  for(const f of fingers){
    const pressure=.5+.5*cos(TAU*(f.clock+.16));
    const bulb=f.r*(.59+.18*pressure);
    stroke(f.m,1.7,u=>({x:f.x+u*.56*f.side,y:f.y+(f.r-bulb)*u,
      r:bulb*(.65+.35*u)}),5);
  }
  // The release clock runs across the cycle boundary. The same pinch
  // feeds the rounded end, then recoils while the released water flattens.
  // Select whole releases, never individual samples of a falling drop.
  const pattern=floor(5*(n(1000)+1))-3;
  const countDrops=abs(pattern)===1?5:6;
  const sources=fingers.map((f,j)=>j).sort((a,b)=>n(1010+a)-n(1010+b)).slice(0,countDrops);
  for(let j=0;j<num;j++){
    if(!sources.includes(j))continue;
    const f=fingers[j],{k,root,side,pitch,load}=f;
    const clock=pattern ? 2*time+.47*n(1002)+sources.indexOf(j)/countDrops+.019*n(k+11) : f.clock;
    for(let generation=floor(clock+.29)-1;generation<=floor(clock+.29);generation++){
      const t=clock-generation;
      const grow=ease(-.29,-.035,t),fade=ease(pattern?1:.91,pattern?.66:.46,t);
      const pull=ease(-.03,.53,t),retract=pattern ? ease(-.05,.074,t) : ease(-.09,.065,t);
      const small=j===4||j===2;
      const R=min(5.45,pitch*(pattern ? .297+.054*n(k+12) : small ? .29 : .391+.036*n(k+8)))*F**.28;
      const r=R*grow*sqrt(fade);
      // Keep the thinning arcs legible at the small end of the controls.
      // Compensate for the raster only in thickness. Preserve their spans.
      const scale=sqrt(sx*sy),smallScale=ease(1,.47,scale*width);
      const raw=r*(.96-.485*pull);
      const floorPx=(.73+.41*smallScale)*grow*ease(.88,.71,t);
      const radius=mix(raw,max(raw,floorPx/scale),ease(1,.81,scale*width));
      if(radius*scale<.69)continue;
      const fall=(t+.29)/1.2;
      const x0=root+width*(pattern ? side*3.9+.79*n(k+10) : side*2.6+3.5*(j===1)+1.4*load-1.15*(j===4));
      const cx=mix(f.x,x0,ease(-.29,.18,t))+width*(.83*n(k+7)+side*fall*.66);
      const start=138+10.8*load+2.1*side+1.2*n(k+3)+3.8*(j===1);
      const cy=mix(pattern?max(144,start):start,(pattern?171.7:169.7)+2.4*n(k+6)+1.6*side+2*load,1-max(0,1-fall)**(pattern?2.39:1.96))-1.8*pull;
      const tilt=.49*n(k+9)*(1-.64*pull)-side*.49;
      const len=r*(.16+1.19*pull+.41*load*pull),arc=r*pull*(.82+.19*n(k+1));
      const m=mass('drop'+j+'.'+generation,'drops',cx,cy,len*.84+radius,radius,tilt);
      if(retract<1){
        stroke(m,1.23*(1-retract),u=>({
          x:mix(f.x,cx,u)+.61*side*sin(Math.PI*u),y:mix(f.y,cy,u),
          r:r*(.75-.31*sin(Math.PI*u))*(1-retract)
        }),12);
      }
      stroke(m,1.03*(1-retract),u=>{
        const v=2*u-1,d=v*len,curve=-arc*v*v;
        return {x:cx+d*cos(tilt)-curve*sin(tilt),y:cy+d*sin(tilt)+curve*cos(tilt),
          r:radius*(.26+.74*sqrt(max(0,1-v*v)))*(1+.28*pull*n(k+10)*v)};
      },20);
    }
  }
  // Attached source fan. The quick taper and the little swelling at the
  // end travel out along each ray, phase-locked to the arriving current.
  const raysOut=4+round(n(43));
  for(let j=0;j<raysOut;j++){
    const k=950+j*7,angle=-2.73+4.51*j/(raysOut-1)+.35*n(k)+.17*cos(a+j);
    const beat=sin(2*a+n(k+1)*3+j*.76);
    const unload=ease(0,.078,phase)*ease(.42,.18,phase);
    const L=(7.9+1.8*n(k+2)+2.3*beat)*(1-(j===0 ? .78 : j===1 ? .31 : 0)*unload);
    const cx=inlet.x,cy=mouth;
    const m=mass('petal'+j,'spray',cx+.53*L*cos(angle),cy+.53*L*sin(angle),L*.56,1.2,angle);
    stroke(m,1.33,u=>{
      const t=angle+u*(.3*n(k+3)+.22*sin(a+j));
      return {x:cx+L*u*cos(t),y:cy+L*u*sin(t)+1.7*u*u,
        r:1.65*(1-u)**2+.39+(.84+.33*beat)*exp(-((u-.91)**2)*45)};
    });
  }
  const age=(phase*12-.04)/9.2, power=ease(0,.12,age)*ease(1,.46,age);
  if(power>.59){
    const cx=inlet.x-3.6-(55+11*n(85))*age;
    const cy=mouth-2.2-43*age+(47+9*n(87))*age*age;
    const angle=atan2(-43+2*(47+9*n(87))*age,-55-11*n(85));
    const m=mass('mist.'+turnID,'drops',cx,cy,2.75*power,1.2*power,angle,false);
    stroke(m,0,u=>({x:cx+power*(u-.5)*4.5*cos(angle),
      y:cy+power*((u-.5)*4.5*sin(angle)-.55*sin(Math.PI*u)),
      r:power*(.32+.99*sin(Math.PI*u)+.24*u)}),10);
  }
  // The foam continues over the entire extrusion beyond the bank end.
  // Extend the LAST moving edge, including valleys outside the sheet.
  for(let iy=0;iy<h;iy++){
    const y=94+((iy+.5)/3-94)/sy;
    if(y<102)continue;
    for(let ix=0,l=iy*w;ix<w;ix++,l++){
      const x=64+((ix+.5)/3-64)/sx;
      const v=clamp(.5+(x-lipX)/(55*width));
      const z=130+1.52*sin(2*a-1)+head(v)*80+1.4*sin(a+6*v)-10*(2*v-1)**6;
      const rim=1.96*ease(106,115,y)-body[l]/3;
      if(v<.2)highlight[l]=max(highlight[l],3*min(rim,10*(.16-v)));
      highlight[l]=max(highlight[l],(y-z)*3);
    }
  }
  if(impact){
    const {age,j}=impact;
    const crest=ease(-approach,-.32,age)*ease(exit,.82*exit,age);
    const lanes=channels.map(({span,middle},l)=>{
      const key=1120+100*j+10*l;
      const load=.96+.2*n(key+2)+.32*(.25-span),lag=.125*n(key+6);
      const t=age-lag;
      const runout=4.7*ease(.69,.9,middle)*ease(1.68,-.05,t);
      const level=125.7+5.25*t+4.7*n(key+5)-3*(F-1)+runout;
      const handed=n(key+5)<0?-1:1;
      const life=1-t/(2.12+.28*n(key+8));
      const curve=7.9+4.5*n(key+4);
      return {middle,span,load,t,level,handed,life,curve,
        shear:.035*n(key+7),tilt:2.2+1.4*n(key+1),tear:3.45+1.05*n(key+3)};
    });
    // The narrowest parts close first. A tilted valley running down each
    // tongue leaves one hooked tip as the foam catches up from above.
    for(let iy=0;iy<h;iy++){
      const y=94+((iy+.5)/3-94)/sy;
      if(y<88||y>153)continue;
      const amount=crest*ease(88,106,y);
      for(let ix=0,i=iy*w;ix<w;ix++,i++){
        if(body[i]<-3)continue;
        const x=64+((ix+.5)/3-64)/sx;
        const v=.5+(x-lipX)/(53*width);
        let gap=-16,shade=-16;
        for(const lane of lanes){
          const {middle,span,load,t,level,handed,life,curve,shear,tilt,tear}=lane;
          const z=(v-middle)*2*handed/span+shear*(y-level)+.057*t;
          if(abs(z)>1.45)continue;
          const lower=level+load*(5-tilt*z-curve*z*z-.9*t);
          const notch=tear*exp(-18*(z+.37)**2);
          const depth=load*(10.5*life-22*z**4-notch);
          const d=-join(lower-depth-y,y-lower,2.1);
          gap=max(gap,d);
          shade=max(shade,min(y-lower+2.6*load,d+.38));
        }
        const white=highlight[i]/3,back=max(white,upper[i]);
        const blend=amount*ease(.1,2.4,back);
        gap=min(gap,back-2.1);
        highlight[i]=3*mix(white,min(back,-gap),blend);
        shadow[i]=3*mix(shadow[i]/3,max(-3,shade),blend);
        glints[i]=min(glints[i],3*(18*(1-blend)-gap));
      }
    }
  }
  return {body,shadow,highlight,glints,nodes,tiles,best};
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
const cached=KEEP.keep(48,N,w);
const build=(options,i)=>cached(options,i,()=>drawing({...params,...options},i));
function drawing(p,i){
  const sc=scene(p,i),{body,highlight,shadow}=sc;
  // Capillary rounding at the small cusps, preserving the broad lobes.
  for(const layer of [highlight,shadow]){
    const tmp=layer.slice();
    for(const step of [1,w]){
      for(let j=w*4;j<N-w*4;j++){
        if(abs(layer[j])>14)continue;
        let z=.28*layer[j];
        for(let k=1;k<=4;k++)z+=(.19-.04*k)*(layer[j-k*step]+layer[j+k*step]);
        tmp[j]=z;
      }
      layer.set(tmp);
    }
  }
  sealSpecks(body,w,h,true);
  // Release at the actual loss of a wet path to the stream, including
  // neighbouring fingers. This tests the same surface the mesh will see.
  const wet=new Uint8Array(N),queue=new Int32Array(N);let num=0;
  const pixel=b=>floor((origin.y-b.y)*3)*w+floor((origin.x+b.x)*3);
  const start=pixel(sc.nodes[1]);
  wet[start]=1;queue[num++]=start;
  for(let k=0;k<num;k++){
    const j=queue[k];
    for(const z of [j-1,j+1,j-w,j+w])if(!wet[z]&&body[z]>0){
      queue[num++]=z;wet[z]=1;
    }
  }
  for(const b of sc.nodes)if(b.group==='drops')b.free=!wet[pixel(b)];
  distance(body,w,h);
  
  for(let j=0;j<N;j++){
    const white=max(highlight[j],sc.glints[j]);
    highlight[j]=min(white,body[j]-.85);
    shadow[j]=min(shadow[j],body[j]-2.1,-highlight[j]);
  }
  sealSpecks(highlight,w,h);sealSpecks(shadow,w,h);
  for(let j=0;j<N;j++){
    highlight[j]=min(highlight[j],body[j]);
    shadow[j]=min(shadow[j],body[j],-highlight[j]);
  }
  distance(highlight,w,h);distance(shadow,w,h);
  sc.glints=null;
  // The wide tiles are mostly empty: keep only their boxes.
  for(const t of sc.tiles)if(t.stride===w){
    t.box=KEEP.crop(t.arr,w,-16);t.arr=null;
  }
  return sc;
}
function selectField(p,i,select){
  const {body,highlight,shadow,tiles,best}=build(p,i);
  if(!select)return {w,h,body:body.slice(),shadow:shadow.slice(),highlight:highlight.slice()};
  const part=blank(),light=blank(),dark=blank();
  for(const {owner,x0,x1,y0,y1,arr:part_,stride,box} of tiles)if(select(owner)){
    const arr=part_||KEEP.open(box,N,w,-16);
    for(let y=y0;y<y1;y++)for(let j=(y-y0)*stride,l=y*w+x0;l<y*w+x1;l++,j++){
      const m=arr[j],e=best[l]-m;
      const d=e===0?body[l]:min(body[l],m+max(0,body[l]-best[l])+max(0,3-.64*e));
      if(d>part[l]){
        part[l]=d;light[l]=min(highlight[l],d);dark[l]=min(shadow[l],d);
      }
    }
  }
  return {w,h,body:part,highlight:light,shadow:dark};
}
function field(p,i){return selectField(p,i,null)}
function masses(p,i){return build(p,i).nodes.map(b=>({...b}))}
function fieldGroup(p,i,group){return selectField(p,i,b=>!b.free&&b.group===group)}
function fieldMass(p,i,id){return selectField(p,i,b=>b.id===id)}
/* the rig needs only the size and the number of drawings */
function frames(p=params){return Array.from({length:count({...params,...p})},()=>({w,h}))}
// One frame alone, without the pieces and their history: enough for a draft.
const solo=(p,i)=>field(p,i);
module.exports={params,origin,frames,solo,field,fieldGroup,fieldMass,masses};

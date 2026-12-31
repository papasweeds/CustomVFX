'use strict';
/* wave: stroke of light along a wavy line. puff: big soft puff. fountain: arcs of light out of one point. flash: full screen, light closes and is torn into drops. */
const PAR=require('../par.js'),C=require('./cloud.js'),Fl=require('./flow.js'),M=require('./merge.js'),Kit=require('./kit.js');
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},lp=(a,b,u)=>a+(b-a)*u,PI=Math.PI,D=PI/180,eo=(a,b,x,p=3)=>1-Math.pow(1-cl((x-a)/(b-a)),p);
function rng(s){let a=(s*7919+13)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const bell=(s,p=1,e=1)=>Math.pow(Math.sin(PI*Math.pow(lp(.015,.985,cl(s)),p)),e);
const pack=(ids,X,ch,o)=>({ids,W:256,H:180,fps:24,X,tm:X.map((_,t)=>t),taper:1,st:X.map(()=>[]),sl:X.map(()=>[]),cr:X.map(()=>[]),ct:X.map(()=>[]),...ch,...o});
const count=j=>{let m=0,v=0;for(const s of Object.values(j.skins[0].attachments))for(const a of Object.values(s))if(a.uvs){m++;v+=a.uvs.length/2}return{bones:j.bones.length,slots:j.slots.length,meshes:m,verts:v}};
const P2=(o,k,d)=>((o.pal||{})[k]||d).replace('#','');
function fl(F,o,pal,glow){return Fl.make(F,{...o,glow,size:1,pal:{...pal,...(o.pal||{})}}).json}


/* ---- wave: a stroke of light runs along a wavy line and curls up at the end ---- */
function wave(o){const LN=o.len||1, Lf=24,X=[],K=90,L=[];let x=-96*LN,y=-4;for(let i=0;i<=K;i++){const s=i/K;L.push([x,y]);const a=s<.74?(o.waves==null?1:o.waves)*.98*Math.cos(s/.74*2.5*2*PI*.8+.35)*lp(.85,1.12,s):0,e=ss(.7,1,s);const ang=s<.7?a:lp((o.waves==null?1:o.waves)*.98*Math.cos(.7/.74*4*PI+.35)*1.08,4.6*(o.roll==null?1:o.roll),Math.pow((s-.7)/.3,1.15)),v=lp(3.35*LN,1.5,e);x+=Math.cos(ang)*v;y+=Math.sin(ang)*v}
  const at=u=>{const k=cl(u)*K,i=Math.min(K-1,Math.floor(k)),f=k-i;return[lp(L[i][0],L[i+1][0],f),lp(L[i][1],L[i+1][1],f)]},nr=(u,d)=>{const p=at(u-.008),q=at(u+.008),h=Math.hypot(q[0]-p[0],q[1]-p[1])||1,c=at(u);return[128+c[0]-(q[1]-p[1])/h*d,90-c[1]-(q[0]-p[0])/h*d]};
  for(let t=0;t<Lf;t++){const F=[],hd=.985*(1-Math.pow(1-cl((t+1.1)/14.5),1.55)),ln=lp(.12,.4,ss(0,5,t)),P=[],n=41,span=ln+.34*ss(3,8,t);for(let m=0;m<n;m++){const v=m/(n-1),u=Math.max(.001,hd-span*(1-v)),k=(u-(hd-ln))/ln,old=cl(-k*ln/.34),w=k>0?6.2*bell(k,1.25,.8)*lp(.6,1,ss(-.5,2.5,t))*lp(1,.42,ss(12,19,t)):0,th=k<.25?1.7*(1-old)-ss(0,.35,old)*1.7*Math.pow(.5+.5*Math.sin(u*70),1.2):0,late=(o.tear==null?1:o.tear)*ss(13.5,21,t)*3.4*Math.pow(.5+.5*Math.sin(u*58+1.6*Math.sin(u*21)),1.2);P.push([...nr(u,0),hd-span*(1-v)<0?0:Math.max(-.5,Math.max(w,th*ss(2,5,t))*(1-ss(19,23.6,t+2*(1-v)))-late)])}F.push(P);
    for(const[j,d,a,l]of[[0,7.4,.3,.13],[1,-6.8,.52,.1],[2,5.6,.74,.12]]){const Q=[],b=ss(1.5+j,4+j,t)*(1-ss(10.5+j*1.5,16+j*2,t));for(let m=0;m<9;m++){const v=m/8,u=Math.max(.001,hd-ln*a-l*(1-v)*lp(1,.5,ss(6,14,t)));Q.push([...nr(u,d*(1-.35*v)),hd-ln*a-l<0||b<.03?0:1.75*b*bell(v,1.1,.9)])}F.push(Q)}X.push(F)}
  return pack(['stroke','strand_1','strand_2','strand_3'],X,{},{origin:[128,90],peak:9,edge:.9,gw:17,gr:5,px:.4,tol:.12,K:.12,glowCut:1})}
/* ---- big soft puff. It swells and opens as lumps with air (cloud.js); from drawing 9 on the C is one ribbon with the same outline, it parts into four soft pieces and each one melts to its own middle ---- */
const PUFF={tol:.16,minArea:3,scale:3,peak:4,shadeK:.74,soloR:32,tq:[8,12],def:{life:18,tail:.32,chaos:.16,rough:.3,holeRough:.7,crumbs:0,melt:1.6,bite:0,air:9,airFrom:1.6,spike:.2,stretch:1,grow:2.3,drift:1.6},puffs:[
  [16,30,21,.2,5.8,60,[2,6]],[-12,16,34,0,6.8,165,[-1,2]],[13,-19,24,.2,7.2,-70,[2,-4]],[-15,-13,25,.1,7.8,215,[0,-2]],[6,5,17,0,3.2,180,[0,0]],[53,-23,10,1.6,5.4,-15,[30,-14]]]};
// the C at drawing 9, from the centre: [angle, inner radius, outer radius]
const RIM=[[38,54.5,58],[48,51,59.5],[56,49.5,59],[64,48,60],[72,47,60],[80,45.5,60],[88,43.5,59.5],[96,41,65],[104,38,68],[112,32.5,67.5],[120,28,63.5],[128,23.5,60],[136,20.5,59.5],[144,18.5,57.5],[152,17,55.5],[160,16,53],[168,15,49.5],[176,14.5,48],[184,13.5,48.5],[192,13.3,48.5],[200,13,47.5],[208,13,46.5],[216,13,47],[224,12.7,47],[232,12.6,46],[240,13,46.5],[248,13.2,46],[256,13.7,43],[264,14.5,44.5],[272,15.5,48],[280,17,49],[288,19,48.3],[296,21.5,49],[304,24,49.5],[312,26.7,49.5],[320,30,48.5],[328,34.5,46.7]],
 // pieces: [angle, half length in degrees, drawing by which it is gone, drift out]
 BEANS=[[54,17,14.6,4],[118,33,18.6,3],[213,30,17.4,3],[300,25,16.2,4]];
function parting(o){const Lf=19,F0=9,X=[],N=62;for(let t=F0;t<Lf;t++){const P=[];for(let m=0;m<N;m++){const z=m/(N-1)*(RIM.length-1),i=Math.min(RIM.length-2,Math.floor(z)),f=z-i,a=lp(RIM[i][0],RIM[i+1][0],f),r0=lp(RIM[i][1],RIM[i+1][1],f),r1=lp(RIM[i][2],RIM[i+1][2],f),h=(r1-r0)/2;let w=0,sh=0;
      for(const[c,l,e,d]of BEANS){const q=(a-c)/l,k=cl((t-F0)/(e-F0)),long=lp(1.5,.5,Math.pow(k,.8))/(o.gap||1),v=Math.sqrt(Math.max(0,1-Math.pow(Math.abs(q)/long,2.4)))*(1-Math.pow(k,1.35))*lp(1,.8,ss(0,.3,k));if(v>w){w=v;sh=d*k*(o.drift==null?1:o.drift)}}
      const g=ss(F0,F0+2.2,t),W=h*lp(1,w,g),r=lp(r0+h,r0+h*1.12+sh,g);P.push([128+Math.cos(a*D)*r,90-Math.sin(a*D)*r,W<.75?-.6:W])}
    const k=cl((t-F0)/5.2),B=[0,1,2,3,4].map(m=>{const v=m/4-.5;return[128+60.5+v*lp(3,7,k)+k*3,90+22.5-v*lp(21,20,k)+k,Math.max(-.6,4.6*Math.sqrt(1-Math.pow(1.6*v,2))*(1-Math.pow(k,1.5))-6*Math.pow(k,1.2)*Math.exp(-v*v*40)*.6)]});X.push([P,B])}
  return{F0,json:PAR.later(F0/24/o.speed,()=>Fl.make(pack(['mass','bean'],X,{},{origin:[128,90],kind:'smoke',peak:1,px:.4,tol:.13,shade:5.4*(o.shade||1)}),{speed:o.speed,pal:o.pal}).json)}}
function puff(o){const f=1/24/o.speed,E={speed:o.speed,pal:o.pal},a=C.make({...PUFF,shadeK:PUFF.shadeK*(o.shade||1)},{...E,seed:o.seed||2}).json,b=parting(o),te=Math.round(b.F0*f*1e4)/1e4,A=a.animations.play.slots,at=a.skins[0].attachments;
  // the lumps hand over to the ribbon: cut their drawings, drop the meshes nobody shows any more
  for(const s of a.slots){const k=A[s.name].attachment.filter(z=>(z.time||0)<te-1e-3);k.push({time:te});A[s.name].attachment=k;const use=new Set(k.map(z=>z.name).concat(s.attachment));for(const n of Object.keys(at[s.name]))if(!use.has(n))delete at[s.name][n]}
  for(const tl of Object.values(a.animations.play.bones))for(const n of Object.keys(tl)){const z=tl[n].filter(q=>(q.time||0)<=te);tl[n]=z.length?z:tl[n].slice(0,1)}
  return M([{id:'puff',json:a,scale:o.size},{id:'parting',json:b.json,delay:te,scale:o.size}],20*f)}
/* ---- fountain: ground at y=150, arcs of light leap out of one point, droop and fall apart into dashes. [side, reach, height, start, half width] ---- */
const JETS0=[[-1,56,74,-1.4,2.9],[1,60,98,3.6,3.1],[-1,58,60,7,2.7],[-1,56,84,10,3],[1,62,78,11.6,2.9],[1,60,112,15.4,3.2],[-1,64,90,16.6,2.9],[1,68,122,21.5,3.1]];
let JETS=JETS0,FH=1,FW=1;
function aim(o){FH=o.high||1;FW=o.wide||1;const n=o.jets||8;/* fewer jets: the starts spread over the same time, so the fountain never runs dry in between */JETS=n>=8?JETS0:[...Array(n)].map((_,m)=>{const z=m*7/(n-1),i=Math.min(6,Math.floor(z)),j=JETS0[Math.round(z)].slice();j[0]=m%2?1:-1;j[3]=lp(JETS0[i][3],JETS0[i+1][3],z-i);return j})}
const jetAt=(j,u,b)=>{const far=1+.34*(1-Math.exp(-Math.max(0,b)/5));return[FW*j[0]*j[1]*far*(.1*u+.9*Math.pow(u,1.5)),FH*j[2]*(1-Math.pow(1-u/.76,2))+.35*Math.max(0,b)*(1-u)-.03*Math.pow(Math.max(0,b-4),2)*u*u]};
function fountain(o){const Lf=32,X=[],ids=[];JETS.forEach((_,i)=>ids.push('jet_'+(i+1),'strand_'+(i+1)));ids.push('plume_1','plume_2','plume_3');const pt=(j,u,b)=>{const p=jetAt(j,u,b);return[128+p[0],150-p[1]]};
  for(let t=0;t<Lf;t++){const F=[];JETS.forEach((j,i)=>{const b=t-j[3],hd=eo(-.9,3.6,b,2),tl=lp(.02,.42,ss(1.6,8.5,b)),n=43,P=[],Q=[];
      for(let m=0;m<n;m++){const v=m/(n-1),u=lp(tl*hd,lp(hd,.86,ss(4,8.5,b)),v),p=pt(j,u,b),saw=((u*4.6+i*.37)%1+1)%1,tear=1-.34*Math.pow(Math.sin(PI*Math.pow(saw,2.2)),2),cut=ss(3.6,9.5,b)*2.7*Math.pow(.5+.5*Math.sin(u*27+i*2.1+Math.sin(u*11)),1.1);P.push([...p,b<-.4||b>9.6?-.6:Math.max(-.6,j[4]*bell(lp(.03,.97,v),1.15,.85)*tear*lp(1,.42,ss(1.5,8,b))-cut)])}F.push(P);
      const d=b-.6;for(let m=0;m<9;m++){const v=m/8,u=lp(lp(.05,.36,ss(1,8,d)),lp(.24,.5,eo(0,7,d,2)),v),p=pt(j,u,b);Q.push([p[0]-j[0]*(4+3*v)*(i%2?1:-.9),p[1]+4,d<0||d>7?0:1.35*bell(v,1,.9)*(1-ss(3.5,7,d))])}F.push(Q)});
    for(const[x,h,b0,w,cv]of[[-3,104,10.6,7.6,-5],[6,122,12.4,4.4,7],[-1,112,13.2,2.8,-1]]){const b=t-b0,P=[],hd=eo(-.6,3.2,b,2),tl=.94*ss(1,6.8,b);for(let m=0;m<17;m++){const v=m/16,u=lp(tl*hd,hd,v);P.push([128+(x*u+cv*u*u)*FW,150-h*u*FH,b<-.3||b>8.4?0:w*bell(v,1.7,.9)*(1-ss(3.4,8.4,b))])}F.push(P)}
    X.push(F)}
  return pack(ids,X,{},{origin:[128,150],peak:14,edge:.8,gw:15,gr:5,px:.36,tol:.2,K:.1,glowCut:1})}
/* ---- sparks of the fountain: every spark is one bone with smooth keys, a small soft drop and its glow. x, y from the ground point, up ---- */
function sparks(o){const T=36,R=Kit(T,o.speed,[-240,-30,480,420],17,1),q=rng(o.seed||4),L=[],red=P2(o,'red','ff5a3c'),gold=P2(o,'gold','ffc552'),S=3;
  const SN=o.sparks==null?1:o.sparks;for(let i=0;i<15;i++){const b=8.6+q()*3.6,a=lp(-1,1,(i*.618)%1);L.push({n:'red_'+String(i+1).padStart(2,'0'),c:red,g:'ff2a18',b,l:lp(8.5,15,q()),z:lp(.75,1.4,q()),p:(t,k)=>{const f=1-Math.exp(-t/5);return[a*(3+15*f)*FW+.8*Math.sin(t*.7+i),FH*(74+q0(i)*16+(6+26*q0(i+7))*f)-.035*t*t]}})}
  for(let i=0;i<19;i++){const h=Math.pow((i+.5)/19,1.15),up=h>.52,b=11.6+h*3+q()*1.4,sx=(i*.618%1-.5)*2;L.push({n:'gold_'+String(i+1).padStart(2,'0'),c:gold,g:'ff8a18',b,l:lp(10,14.5,q())+(h<.2?1.5:0),z:lp(1.25,2.35,q()),p:t=>{const f=1-Math.exp(-t/3.4);return[sx*(up?2+9*f:1.6)*FW,FH*lp(6,70,h)*lp(.86,1,f)-(up?.05*t*t:.012*t*t)]}})}
  // dashes: an arc falls apart from both ends to the middle, every dash stays on its arc and dies on its own
  JETS.forEach((j,i)=>{const n=i===JETS.length-1?14:9;for(let k=0;k<n;k++){const u=lp(.26,1,(k+.5+(q()-.5)*.55)/n),e=Math.abs(u-.68)/.4,b=j[3]+lp(8,3.4,cl(e))+q()*1.2;L.push({n:'dash_'+(i+1)+'_'+String(k+1).padStart(2,'0'),c:P2(o,'dash','f2f9ff'),g:'2f7dff',b,l:lp(5.5,11.5,q())+(i===JETS.length-1?1.5:0),z:lp(.75,1.6,q()),j,u,long:lp(2.2,1.1,q()),p:t=>jetAt(j,u,t+b-j[3])})}});
  {const all=L.splice(0);all.forEach((s,i)=>{if((i*.618)%1<SN)L.push(s)});if(!L.length)L.push(all[0])}
  function q0(i){return(i*.7549)%1}
  for(const s of L)R.bone(s.n,'fx',t=>{const a=t-s.b,k=cl(a/s.l),[x,y]=s.p(cl(a,0,s.l)),z=a<=0?0:ss(0,1.3,a)*(1-Math.pow(k,2.2))*(1+.16*Math.sin(a*1.9+s.z*9)*(1-k));return{x:x*S,y:y*S,...(s.j?{r:Math.atan2(jetAt(s.j,s.u+.02,t-s.j[3])[1]-jetAt(s.j,s.u-.02,t-s.j[3])[1],jetAt(s.j,s.u+.02,t-s.j[3])[0]-jetAt(s.j,s.u-.02,t-s.j[3])[0])/D,sx:z*lp(s.long,1,k),sy:z}:{sx:z,sy:z*lp(1.35,1,cl(a/4))})}});
  const on=s=>t=>t>s.b-.01&&t<Math.min(T-.6,s.b+s.l)?1:0;for(const s of L)R.sprite(s.n+'_glow',s.n,'soft',s.z*S*(s.j?6:7.5),s.g,t=>on(s)(t)*.55,'additive');
  for(const s of L){const v=[],tri=[],M=7;for(let i=0;i<M;i++){const a=i/M*2*PI+s.b,r=s.z*S*(1+.13*Math.sin(i*2.4+s.b*3));v.push([s.n,Math.cos(a)*r,Math.sin(a)*r]);if(i>1)tri.push(0,i-1,i)}R.mesh(s.n,{v,tri,col:s.c,a:on(s)})}
  return R.done()}
/* ---- flash, 1280x720: a disc of light swells over the screen, then the light is torn from the middle into drops that fly out ---- */
function flash(o){const T=28,R=Kit(T,o.speed,[-640,-360,1280,720],8,2),q=rng(o.seed||7),white=P2(o,'core','ffffff'),blue=P2(o,'edge','2c55f5'),glow=P2(o,'glow','1c3fe0'),L=[],ec=require('earcut').default||require('earcut');
  let a=8;const n=o.rays||15,wd=[];for(let i=0;i<n;i++)wd.push(lp(.6,1.5,q()));const sum=wd.reduce((x,y)=>x+y);for(let i=0;i<n;i++){const h=wd[i]/sum*180;a+=h;L.push({c:a,h,z:8.8+q()*.9,sp:lp(4,10.5,q()),far:lp(900,1240,q()),n:String(i+1).padStart(2,'0')});a+=h}
  R.bone('disc','fx',t=>{const s=eo(-.7,6.4,t,1.7);return{sx:s*8.9,sy:s*6.3}});const dk=t=>t<9?1:0,circle=(b,r,N)=>{const v=[],tr=[];for(let i=0;i<N;i++){v.push([b,Math.cos(i/N*2*PI)*r,Math.sin(i/N*2*PI)*r]);if(i>1)tr.push(0,i-1,i)}return{v,tri:tr}};
  R.bone('halo','fx',t=>{const s=eo(-.7,6.4,t,1.7);return{sx:s*11.5,sy:s*8.4}});R.sprite('halo','halo','soft',260,glow,t=>.9*(1-ss(5,8,t)),'additive');
  R.mesh('disc_edge',{...circle('disc',101.8,44),col:blue,a:dk});R.mesh('disc',{...circle('disc',100,44),col:white,a:dk});
  // a drop of light: a tip that runs outwards and two far corners that come together; the points between them take a share of both
  const FAR=1250;for(const s of L){const g=t=>ss(s.z,s.z+s.sp+5,t),r=t=>t<s.z-1?-90:-90+90*ss(s.z-1,s.z+.6,t)+s.far*Math.pow(cl((t-s.z)/(s.sp+7)),1.15),W=t=>FAR*Math.tan(s.h*1.22*D)*lp(1,.1,eo(s.z,s.z+s.sp,t,1.5));
    R.bone('ray_'+s.n,'fx',()=>({r:s.c}));R.bone('ray_'+s.n+'_tip','ray_'+s.n,t=>({x:r(t)}));R.bone('ray_'+s.n+'_left','ray_'+s.n,t=>({x:FAR,y:W(t)}));R.bone('ray_'+s.n+'_right','ray_'+s.n,t=>({x:FAR,y:-W(t)}));
    s.v=k=>{const T1='ray_'+s.n+'_tip',v=[[T1,-k*1.5,0]],S=(b,sg)=>[[.012,7],[.045,11],[.12,12],[.3,6]].map(([f,d])=>[[T1,0,sg*(d+k),1-f],['ray_'+s.n+'_'+b,0,sg*(d+k),f]]);v.push(...S('right',-1),['ray_'+s.n+'_right',0,-k],['ray_'+s.n+'_left',0,k],...S('left',1).reverse());return v};s.on=t=>t<8||r(t)>870?0:1}
  const NP=11,tr=[0,1,NP-1];for(let i=1;i<5;i++)tr.push(i,i+1,NP-i,i+1,NP-1-i,NP-i);
  // drops left behind: all blue rims lie under all white, so nothing outlines what is inside the light
  const drops=[];
  for(let i=0;i<(o.drops==null?9:o.drops);i++){const s=L[(i*4+1)%n],b0=s.z+2.2+q()*2,r0=lp(170,430,q()),l=lp(8,12.5,q()),sz=lp(9,19,q()),nm='drop_'+(i+1);R.bone(nm,'fx',t=>{const b=t-b0,k=cl(b/l),d=r0+230*eo(0,l,b,2.2),z=b<0?0:ss(0,1.2,b)*(1-Math.pow(k,1.6))*sz/10;return{x:Math.cos(s.c*D)*d,y:Math.sin(s.c*D)*d,r:s.c,sx:z*lp(2.6,1,ss(0,5,b)),sy:z}});const on=t=>t>b0&&t<b0+l&&t<T-.6?1:0;R.mesh(nm+'_edge',{...circle(nm,10+3.5*(o.rim||1),10),col:blue,a:on});drops.push([nm,on])}
  for(const s of L)R.mesh('ray_'+s.n+'_edge',{v:s.v(9*(o.rim||1)),tri:tr,col:blue,a:s.on});for(const s of L)R.mesh('ray_'+s.n,{v:s.v(0),tri:tr,col:white,a:s.on});
  for(const[nm,on]of drops)R.mesh(nm,{...circle(nm,10,10),col:white,a:on});
  return R.done()}
const G={flash,puff,wave:o=>M([{id:'wave',json:fl(wave(o),o,{core:'#ffffff',edge:'#3d6bff',glow:'#1c45ff'},.85),scale:o.size}],24/24/o.speed),
  fountain:o=>(aim(o),M([{id:'jets',json:fl(fountain(o),o,{core:'#ffffff',edge:'#3aa0ff',glow:'#1c5dff'},.7),scale:o.size},{id:'sparks',json:sparks(o),scale:o.size}],37/24/o.speed))};
module.exports={make(F,opt){const o={size:1,speed:1,...F,...opt},j=G[F.kind](o);return{json:j,box:[0,0,1,1],stats:count(j)}}};

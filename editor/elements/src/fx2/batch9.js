'use strict';
/* coil: ribbon of light climbs round an axis. ground: ring of light on the ground. trail: long puff of smoke to the side. spiral: full screen, torn spiral closes and opens. */
const C=require('./cloud.js'),Fl=require('./flow.js'),M=require('./merge.js'),Kit=require('./kit.js');
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},lp=(a,b,u)=>a+(b-a)*u,PI=Math.PI,D=PI/180,eo=(a,b,x,p=3)=>1-Math.pow(1-cl((x-a)/(b-a)),p);
function rng(s){let a=(s*7919+13)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const bell=(s,p=1,e=1)=>Math.pow(Math.sin(PI*Math.pow(lp(.015,.985,cl(s)),p)),e);
const pack=(ids,X,ch,o)=>({ids,W:256,H:180,fps:24,X,tm:X.map((_,t)=>t),taper:1,st:X.map(()=>[]),sl:X.map(()=>[]),cr:X.map(()=>[]),ct:X.map(()=>[]),...ch,...o});
const count=j=>{let m=0,v=0;for(const s of Object.values(j.skins[0].attachments))for(const a of Object.values(s))if(a.uvs){m++;v+=a.uvs.length/2}return{bones:j.bones.length,slots:j.slots.length,meshes:m,verts:v}};
const P2=(o,k,d)=>((o.pal||{})[k]||d).replace('#','');
function fl(F,o,pal,glow){return Fl.make(F,{...o,glow,size:1,pal:{...pal,...(o.pal||{})}}).json}

/* ---- coil: a ribbon of light climbs round an axis; halves that go behind it are a layer of their own ---- */
function coil(o,front){const HT=o.turns||7,TK=o.rise||1,RK=o.radius||1,FL=o.flat||1,Lf=17,X=[],ids=[];for(let h=0;h<HT;h++)if((h%2===0)===front)ids.push((front?'front_':'back_')+(ids.length+1));
  const at=(u,t)=>{const a=PI*1.06+u*PI,rise=(lp(0,86,u/HT)+.4*t)*TK,R=RK*(30+4*Math.sin(u*1.3))*(1-.42*ss(HT-2.4,HT,u));return[128+Math.cos(a)*R,132-rise-Math.sin(a)*R*.33*FL]};
  for(let t=0;t<Lf;t++){const F=[],L=3,hd=lp(1.1,HT+5,Math.pow(t/19,.92)),x0=front?-.03:-.16;for(let h=0;h<HT;h++){if((h%2===0)!==front)continue;const P=[],n=19;for(let m=0;m<n;m++){const v=m/(n-1),u=h+x0+(1-2*x0)*v,p=at(u,t),old=hd-u,k=1-old/L,side=Math.abs(Math.sin(u*PI));
      const body=k<=0||k>=1?0:Math.pow(ss(0,.66,k),1.4)*(1-Math.pow(ss(.66,1,k),1.5)),thin=old>1.6&&old<4.8?1.3*(1-ss(2.6,4.8,old))-ss(2,3.4,old)*1.15*Math.pow(.5+.5*Math.sin(u*15+h),1.3):0,end=front?Math.pow(Math.min(1,Math.min(v,1-v)/.13),.75):1;
      P.push([...p,u<-.02||u>HT+.02?0:Math.max(-.5,Math.max(7.4*body*lp(.62,1,side)*end,thin)*(1-ss(HT-.55,HT+.02,u))*(1-ss(14.5,17.4,t)))])}F.push(P)}X.push(F)}
  return pack(ids,X,{},{origin:[128,90],peak:8,edge:1.1,gw:19,gr:6,px:.42,tol:.12,K:.25,glowCut:1})}
/* ---- ring on the ground ---- */
function ground(o){const Lf=12,X=[],A=[['back',62,118,.42],['back_left',112,152,.5],['left',140,232,1],['front',238,300,.62],['right',-52,50,.92],['back_right',30,70,.5],['front_right',-72,-44,.42]];
  for(let t=0;t<Lf;t++){const g=1-Math.exp(-(t+.12)/1.6),rx=88*g*(1+.006*t)*(o.radius||1),ry=24*g*(1+.012*t)*(o.radius||1)*(o.tilt||1),F=[];A.forEach(([n,a0,a1,w],i)=>{const P=[],N=19,c=(a0+a1)/2,sp=(a1-a0)*lp(1.22,.9,ss(1.5,4,t));for(let m=0;m<N;m++){const v=m/(N-1),a=(c+sp*(v-.5))*D,per=.55+.45*Math.pow(Math.abs(Math.cos(a)),1.4),cut=(o.tear==null?1:o.tear)*ss(1.8,6.5,t)*3.4*Math.pow(.5+.5*Math.sin(a*14+i*2.4+1.3*Math.sin(a*5)),1.25);P.push([128+Math.cos(a)*rx,90-Math.sin(a)*ry,Math.max(-.5,(t<1?2.4:8)*w*per*lp(1,.4,ss(1.2,6,t))*bell(v,1,lp(.35,.85,ss(1,4,t)))*(1-ss(6.3,10.4+(i%3)*.25,t))-cut*(.4+.6*w)*(1-.72*Math.pow(Math.abs(Math.cos(a)),3)*(1-ss(5,9,t))))])}F.push(P)});
X.push(F)}
  return pack(A.map(a=>a[0]),X,{},{origin:[128,90],peak:2,edge:.9,gw:17,gr:5,px:.4,tol:.1,K:.12,glowCut:1})}
/* ---- trail of smoke to the side, x to the right ---- */
const TRAIL={tol:.14,minArea:2,scale:3,peak:6,shadeK:.78,soloR:30,tq:[12,17],def:{life:26,tail:.42,chaos:.2,rough:.5,holeRough:.9,crumbs:0,melt:1.5,bite:0,air:11,airFrom:1.7,spike:.5,stretch:1.3,grow:1.4,drift:1.2},puffs:[
  [-104,1,12,0,7.6,165],[-90,6,14,0,9.4,110],[-84,-5,13.5,.1,8,150],[-69,8,15.5,.3,12.2,85],[-64,-6,14,.4,9.8,140],[-48,4,14,.6,13.6,70],[-42,-6,11.5,.7,10.8,130],[-30,4,12,.9,12.4,100],[-17,-1,11,1.1,13.8,60],[-3,2.5,9.5,1.4,12.8,95],[12,0,8,1.7,14.4,80]]};
function wake(o){const X=[],Lf=26,N=45,LN=o.len||1,WV=o.wave==null?1:o.wave,TH=o.tail||1;for(let t=0;t<Lf;t++){const hd=lp(-40,152,eo(-.4,6,t,2.2)),P=[];for(let m=0;m<N;m++){const s=m/(N-1),x=lp(lp(-50,16,ss(5,11,t)),hd,s),am=WV*ss(3,17,t)*3.4*(1-.4*s),y=-Math.sin(x*.085-t*.14)*am,w=TH*lp(7.6,.9,Math.pow(s,.8))*(1+.26*Math.sin(x*.16+1))*bell(lp(.2,1,s),.7,.35)*(1-ss(17,25.6,t+s*1.5)),c=ss(10,19,t+s*2)*lp(8,2.4,s)*(.55*Math.pow(.5+.5*Math.sin(x*.142+.6),1.3)+.45*Math.pow(.5+.5*Math.sin(x*.231+2),1.5));P.push([128+x*LN,90-y,Math.max(-.6,w-c)])}X.push([P])}
  return pack(['tail'],X,{},{origin:[128,90],kind:'smoke',peak:8,px:.4,tol:.13,shade:1.5*(o.shade||1)})}
function trail(o){const E={speed:o.speed,pal:o.pal};return M([{id:'tail',json:Fl.make(wake(o),E).json,scale:o.size},{id:'puffs',json:C.make({...TRAIL,puffs:TRAIL.puffs.map(p=>{const z=[...p];z[0]*=(o.len||1);z[2]*=(o.puff||1);return z}),shadeK:TRAIL.shadeK*(o.shade||1)},{...E,eat:o.eat||1,seed:o.seed||3}).json,scale:o.size}],26/24/o.speed)}
/* ---- spiral, 1280x720: arms between two edges of one logarithmic spiral. Turn + scale move an edge along itself, the angle between the edges closes the screen ---- */
function spiral(o){const T=33,R=Kit(T,o.speed,[-640,-360,1280,720],14,2),q=rng(o.seed||5),main=P2(o,'light','4a4a4a'),S=o.arms||3,GR=5,b=Math.log(GR)/(2*PI),TURN=2.6,K=94,A=k=>k/K*TURN*2*PI;
  // radius of the tips: from outside the screen down to a small eye, later back out
  const rad=t=>t<16?lp(900,22,Math.pow(ss(-4,13,t),.8)):lp(22,940,Math.pow(ss(16,34,t),1.2)),SP=o.spin||1,rot=t=>SP*rot0(t),rot0=t=>t<16?-165*eo(-3,16,t,1.8):-165-185*Math.pow(cl((t-16)/17),1.25),
    wd=(t,i)=>t<16?lp(.3,1.62,ss(.5+i*.5,13+i*.4,t)):lp(1.62,.14,ss(16+i*.5,29.5+i,t)),B=[0,17,-12],Z=[1,1.17,.9];
  R.bone('hub','fx',()=>({}));const at=(bn,a,f)=>{const r=100*Math.exp(b*a)*f;return[bn,Math.cos(a)*r,Math.sin(a)*r]};
  for(let i=0;i<S;i++){const sc=t=>rad(t)*Z[i%3]/100,I='arm_'+(i+1)+'_inner',O='arm_'+(i+1)+'_outer';R.bone(I,'hub',t=>({r:i*360/S+B[i%3]+rot(t),sx:sc(t),sy:sc(t)}));/* on a logarithmic spiral a turn is the same as a scale: the outer edge is the inner one made larger, so the arm never folds */const wide=(t,u)=>sc(t)*Math.pow(GR,wd(t,i)*u/S);R.bone(O,'hub',t=>({r:i*360/S+B[i%3]+rot(t),sx:wide(t,1),sy:wide(t,1)}));
    // horn: from the tip to the full width in NH steps
    const NH=6,HK=2,H=[];for(let h=1;h<NH;h++){const n='arm_'+(i+1)+'_horn_'+h;H.push(n);R.bone(n,'hub',t=>{const z=wide(t,Math.pow(h/NH,.8));return{r:i*360/S+B[i%3]+rot(t),sx:z,sy:z}})}
    // torn edge: long shallow waves, now and then a tooth that points along the turn
    const tooth=[{},{}];for(const e of[0,1])for(let k=e?NH*HK+3:4;k<K-3;k+=6+Math.floor(q()*6))tooth[e][k]=lp(.035,.08,q());const ph=[q()*6,q()*6];
    const f=(k,e)=>1+.02*Math.sin(k*.42+ph[e])+.009*Math.sin(k*1.1+ph[1-e])+(e?1:-1)*((tooth[e][k]||0)+(tooth[e][k-1]?-.012:0)),v=[],tr=[];for(let k=0;k<=K;k++)v.push(at(I,A(k),k?lp(1,f(k,0),Math.min(1,k/3)):1));for(let k=K;k>0;k--){const h=k/HK;if(h>=NH)v.push(at(O,A(k),f(k,1)));else v.push(at(H[Math.min(NH-2,Math.max(0,Math.ceil(h)-1))],A(k),1))}
    for(let k=0;k<K;k++)if(!k)tr.push(0,1,2*K);else tr.push(k,k+1,2*K-k,k,2*K-k,2*K+1-k);if(tr.length/3!==v.length-2)console.log('SPIRAL FILL',tr.length/3,v.length-2);
    R.mesh('arm_'+(i+1),{v,tri:tr,col:main,a:t=>t<32.4?1:0})}
  // torn strips that run beside the edges, bent like the spiral
  for(let i=0;i<(o.strips==null?12:o.strips);i++){const w=i%2,e='arm_'+(i%S+1)+(w?'_outer':'_inner'),a0=(w?2.2:.15)+((i*.618)%1)*4.2,l=lp(.28,.62,q()),th=lp(.012,.028,q()),off=(w?1:-1)*lp(.07,.19,q()),N=5,v=[],tr=[];for(let m=0;m<=N;m++)v.push(at(e,a0+l*m/N,1+off-th*Math.sin(PI*m/N)));for(let m=N-1;m>0;m--)v.push(at(e,a0+l*m/N,1+off+th*Math.sin(PI*m/N)));const n=v.length;tr.push(0,1,n-1);for(let m=1;m<N-1;m++)tr.push(m,m+1,n-m,m+1,n-m-1,n-m);tr.push(N-1,N,N+1);R.mesh('strip_'+String(i+1).padStart(2,'0'),{v,tri:tr,col:main,a:t=>t<32.4?1:0})}
  R.bone('eye','hub',t=>({r:rot(t)}));const E=[],et=[];for(let i=0;i<14;i++){E.push(['eye',Math.cos(i/14*2*PI)*(S===3?78:120),Math.sin(i/14*2*PI)*(S===3?78:120)]);if(i>1)et.push(0,i-1,i)}R.mesh('eye',{v:E,tri:et,col:main,a:t=>t>12.9&&t<18.1?1:0});
  return R.done()}
const G={spiral,trail,ground:o=>M([{id:'ring',json:fl(ground(o),o,{core:'#ffffff',edge:'#3d6bff',glow:'#1c45ff'},.85),scale:o.size}],12/24/o.speed),
  coil:o=>{const j=M([{id:'back',json:fl(coil(o,false),{...o,pal:{core:'#bdf6ff',edge:'#1fa4ee',glow:'#0a7fe0',...((o.pal||{}).back||{})}},{},.8),scale:o.size},{id:'front',json:fl(coil(o,true),o,{core:'#ffffff',edge:'#35c6ff',glow:'#0a7fe0'},.8),scale:o.size}],17/24/o.speed),rk=n=>/glow/.test(n)?0:/edge/.test(n)?1:/^back/.test(n)?2:3;j.slots.sort((a,b)=>rk(a.name)-rk(b.name));return j}};
module.exports={make(F,opt){const o={size:1,speed:1,...F,...opt},j=G[F.kind](o);return{json:j,box:[0,0,1,1],stats:count(j)}}};

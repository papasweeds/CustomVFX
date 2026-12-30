'use strict';
/* Огненный столб, как в fire-procedural/v42: столб из струй, пыль воронкой, молнии и свет.
   tall высота, wide толщина, sway колыхание, foot ширина и язычки у земли, dust размер пыли (0 без неё), bolt молнии */
const L=require('./line.js'),{kit,thin,vn,blur}=require('./kit.js'),B=require('./brig.js');
const body=(SX,SY,SW,FOOT)=>{const exports={};
/* Столб заново. Тело это пучок прямых острых струй: каждый тон собран из своих копий (красный выше всех, жёлтый ниже, светлый у земли), между ними остаются вертикальные прорези.
   Каждая струя живёт сама: вылетела выше соседей, утончилась и исчезла, на её месте уже летит следующая. В конце пучок сужается, верх отрывается, тело закручивается в одну змейку с дырами и рвётся на серпы. */
const ss=L.ss,lerp=(a,b,k)=>a+(b-a)*k,cl=(x,a,b)=>x<a?a:x>b?b:x,N=44,fd=f=>f-2.2*ss(20,25,f),h1=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s);};
const smax=(a,b,k)=>{const h=cl(.5+.5*(a-b)/k,0,1);return b+(a-b)*h+k*h*(1-h);};
const H=f=>1-Math.pow(1-cl((f+1.1)/4.4,0,1),1.7);
// струи одного тона в момент f: место, полуширина, низ, верх
const jets=(f,o)=>{const R=[];for(let i=0;i<o.n;i++){const P=o.P*(1+.25*(h1(i+o.s)-.5)),ph=f/P+h1(i*3+o.s)*2,c=Math.floor(ph),s=ph-c;for(const[k,q]of[[c,s*.5+.5],[c+1,s*.5]]){const r=h1(k*17+i*5+o.s),e=1-Math.pow(1-q,1.7),x=lerp(-1,1,o.n>1?i/(o.n-1):.5)*o.W+(r-.5)*o.W*.5;
   R.push({x,w:o.w*(.75+.5*h1(k*7+i+o.s))*Math.pow(Math.sin(Math.PI*cl(q*.92+.06,0,1)),.55),y1:lerp(o.lo,o.hi,e)*(.90+.18*h1(k*5+i*11+o.s)),sh:o.sh*(.7+.6*h1(k+i*13)),y0:o.y0===undefined?-9:lerp(o.y0,o.y0+1.1,e)});}}return R;};
const jf=(R,x,y,k)=>{let b=-2;for(const j of R){if(Math.abs(x-j.x)>.42||y>j.y1+.1)continue;const u=cl((j.y1-y)/j.sh,0,1),v0=j.w*(1-Math.pow(1-u,1.35)),lo=j.y0>-5?cl((y-j.y0)/(j.sh*1.6),0,1):1,v=Math.min(v0*lo-Math.abs(x-j.x),(j.y1-y)*.5);if(v>b-k)b=smax(b,v,k);}return b;};
const OUT={n:4,P:3.6,s:3,W:.30,w:.165,lo:2.75,hi:3.95,sh:.95},YEL={n:3,P:3.8,s:83,W:.17,w:.150,lo:2.0,hi:3.55,sh:1.35},COR={n:2,P:4.4,s:7,W:.07,w:.115,lo:1.5,hi:2.9,sh:1.5};
const SLT={n:2,P:3.4,s:19,W:.14,w:.026,lo:2.5,hi:3.7,sh:.9,y0:.9};
const sway=f=>SW*(.055*Math.sin(f*1.15)+.03*Math.sin(f*2.3+1));
// змейка распада: одна линия через все крючки, точки сняты с кадра 32 примера
const SN=(()=>{const P=[[-.10,3.78,.15],[.10,3.60,.75],[.17,3.30,.95],[.00,3.04,.22],[-.27,2.92,.85],[-.46,2.55,1.40],[-.36,2.12,.40],[-.08,2.44,.12],[.20,2.44,.70],[.41,2.04,1.15],[.32,1.56,.70],[.02,1.28,.18],[-.19,1.06,.70],[-.18,.76,1.05],[.00,.42,1.05],[.09,.02,.15]],O=[],n=P.length;for(let i=0;i<n-1;i++){const o=[P[Math.max(0,i-1)],P[i],P[i+1],P[Math.min(n-1,i+2)]];for(let k=0;k<7;k++){const t=k/7;O.push([...[0,1,2].map(z=>{const[a,b,c,d]=o.map(p=>p[z]);return .5*(2*b+t*(c-a)+t*t*(2*a-5*b+4*c-d)+t*t*t*(3*b-a-3*c+d));}),(i+t)/(n-1)]);}}return O;})();
const body=f0=>{const f=fd(f0);return{w:lerp(.55,1,ss(0,5,f))*(1-.35*ss(22,28,f)),h:H(f)*(1-.16*ss(21,28,f)),g:ss(22,28,f)};};
// подошва: столб бьёт в точку на земле, во все стороны вылетают короткие рваные языки; у каждого свой срок
const SPL=[];for(let k=-1;k<9;k++)[[-1,0,.36,.10],[1,1.4,.34,.14],[-1,2.5,.30,.55],[1,3.5,.32,.45]].forEach(([s,d,l,a],i)=>SPL.push({s,b:2+k*4.2+d,l:FOOT*l*(.8+.4*h1(k*7+i)),a:a+.12*(h1(k*3+i*5)-.5),w:.105+.04*h1(k+i*9)}));
const splash=(x,y,f)=>{let b=-2;if(y>.6||y<-.25||Math.abs(x)>.8)return b;for(const p of SPL){const q=(f-p.b)/4.4;if(q<=0||q>=1||p.b>27||p.b<1.2)continue;const L=p.l*(1-Math.pow(1-Math.min(1,q/.45),2)),u=x*p.s/L,c=.015+x*p.s*p.a+.35*x*x-.05*q,w=p.w*(1-Math.pow(q,2.2))*Math.pow(Math.max(0,1-u),.8);if(u<-.1||u>1.02)continue;b=smax(b,w-Math.abs(y-c),.02);}return b;};
exports.pillar6=()=>{const K=kit(N/24,{ext:[-1.1*SX,-.35*SY,1.1*SX,4.6*SY],K:20,up:u=>9,tup:9,dn:u=>9,fl:[0,0],hot:()=>1,gmin:.08,anchors:[[0,.4*SY],[0,1.4*SY],[0,2.4*SY],[0,3.4*SY]],grips:[['base',0,.05],['lower',0,1.0*SY],['middle',0,2.0*SY],['upper',0,3.0*SY],['tip',0,3.9*SY]],gs:.8});
 K.m.push(K.TR(()=>[0,0,-.02,0,0,0,0]));const D=K.fin();let S=null;
 const st=f=>{if(S&&S.f===f)return S;return S={f,b:body(f),o:jets(f,OUT),y:jets(f,YEL),c:jets(f,COR),s:jets(f,SLT)};};
 const co=(x0,y0,f)=>{const B=S.b,foot=lerp(.50*FOOT,1,Math.pow(ss(-.05,1.7,y0),.8)),x=(x0+(.014*vn(x0*4,y0*2.2-f*.5,301)+.016*vn(x0*9,y0*1.3-f*.35,306))-.05*B.g*Math.sin(y0*2.6-f*.25)*ss(.3,1,y0)-Math.max(0,SW-1)*.17*Math.sin(y0*2.2-f*.55)*ss(.2,1.6,y0))/(B.w*foot),y=y0/Math.max(.05,B.h);return[x,y,B.w*foot];};
 const fld=(x0,y0,f_)=>{let f=f_;const B=S.b,[x,y,w]=co(x0,y0,f);f=fd(f_);let b=Math.min(jf(S.o,x,y,.012),.46-Math.abs(x))*w;b=smax(b,Math.min((.36-Math.abs(x))*w,(2.55*(1-.25*B.g)-y)*.25),.02);b=Math.min(b,(y0+.02+.045*Math.sin(x0*17+f*2.1)+.035*Math.sin(x0*37-f*1.3)+.03*Math.abs(x0))*.9);{const sp=splash(x0,y0,f_);if(sp>-1)b=smax(b,sp,.03);}if(f<6)b=Math.min(b,lerp((3.75*B.h-y0)*.20+.02*Math.sin(y0*9+f),1,ss(3,6,f))+.0-Math.abs(x0-.02));
  // верх раскрывается рогами, тело сходится в острие и пропускает воздух
  if(B.g>0){const g=B.g,tipw=.30*Math.pow(cl((3.35-y0)/2.4,0,1),.8)*(1-.35*g)+.02;b=Math.min(b,lerp(.5,tipw-Math.abs(x0-.05*Math.sin(y0*2.6-f*.25)),ss(0,.5,g)));b-=.32*ss(27,31.5,f)*(1+.5*Math.sin(y0*5.2-f*.5+Math.sign(x0)*1.2));
   for(const sx of[-1,1]){const s=cl((f-22)/10,0,1);if(s>0&&s<1){const cy=3.18+.72*s,cx=sx*(.24+.15*s),R=.10*Math.pow(Math.sin(Math.PI*(.12+.88*s)),.8);b=smax(b,R-Math.hypot((x0-cx+sx*.3*(y0-cy))*1.4,(y0-cy)*.42),.012);}}
   const e=ss(29,40.5,f),wd=lerp(.215,.125,ss(28,33,f))*ss(25,29,f),lf=.030*Math.max(0,f-30),px=x0+.03*vn(x0*3,y0*3,305),py=y0-lf*.6;let bd=9,q=null;for(const p of SN){const d=Math.hypot(px*lerp(2.3,1,ss(25,32,f))-p[0],py-p[1]);if(d<bd){bd=d;q=p;}}
   // догорание: линия рвётся на куски разной длины, середина куска живёт дольше
   const br=.5+.5*Math.sin(q[3]*46+1.1),v=wd*q[2]*(1-.55*e)-bd-e*(.018+.12*br)-.05*ss(.75,1,e);b=smax(b,v,lerp(.06,.008,ss(26,31,f)));}
  return b;};
 D.solid=(A,g,t)=>{const f=t/K.T*N,W=g.nx,H_=g.ny;st(f);for(let j=0;j<H_;j++)for(let i=0;i<W;i++)A[j*W+i]=Math.max(-.3,fld((g.x+(i+.5)*g.px)/SX,(g.y+(j+.5)*g.px)/SY,f)*SX);A.set(blur(A,W,H_,1));thin(A,g,.009);};
 D.paint=(A,g,t,n)=>{const f=t/K.T*N,W=g.nx,H_=g.ny;st(f);const M=new Uint8Array(W*H_);for(let k=0;k<M.length;k++)M[k]=A[k]>0;const d=blur(L.edt(M,W,H_,g.px),W,H_,1),F=[0,1,2,3].map(()=>new Float32Array(W*H_).fill(-1)),dc=S.b.g;
  for(let j=0;j<H_;j++)for(let i=0;i<W;i++){const k=j*W+i;if(A[k]<=0)continue;const x0=(g.x+(i+.5)*g.px)/SX,y0=(g.y+(j+.5)*g.px)/SY,[x,y,w_]=co(x0,y0,f),w=w_*SX;F[0][k]=A[k];
   const X=x-sway(f)+.022*vn(x*7,y*1.6-f*.4,307),sl=jf(S.s,X,y,.004)*w,yl=Math.max(jf(S.y,X,y,.03),Math.min(.235-Math.abs(X),(2.05-y)*.22))*w,j2=Math.min(yl,-sl-.010),j1=Math.min(Math.max(yl,Math.min(yl+.045,(jf(S.y,X*.84,y-.30,.03))*w+.006),Math.min(.275-Math.abs(X),(2.3-y)*.22)*w),-sl),j3=Math.max(jf(S.c,X,y,.03),Math.min(.105-Math.abs(X),(1.5-y)*.14))*w,hot=(1-dc)*(.15-Math.hypot(x0*1.0,(y0-.12)*(y0>.12?.13:.5)));
   F[1][k]=Math.min(A[k]-.014,lerp(Math.max(j1,hot),d[k]-.030,dc));F[2][k]=Math.min(F[1][k]-.012,lerp(Math.max(j2,hot-.02),d[k]-.068,dc));F[3][k]=Math.min(F[2][k]-.012,lerp(Math.max(j3,hot-.045),d[k]-.125,dc));const ft=(1-ss(.10,.95,y0))*(1-dc);if(ft>0){const e=A[k];F[1][k]=Math.max(F[1][k],lerp(F[1][k],e-.004,ft));F[2][k]=Math.max(F[2][k],Math.min(F[1][k]-.008,lerp(F[2][k],e-.026,ft)));F[3][k]=Math.max(F[3][k],Math.min(F[2][k]-.010,lerp(F[3][k],e-.055,ft)));}}
  return F;};
 D.limit={raw:1};return D;};

return exports;};
const dust=DS=>{const exports={},L_=0,ss=L.ss,lerp=(a,b,k)=>a+(b-a)*k,cl=(x,a,b)=>x<a?a:x>b?b:x,N=44,h1=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s);},smax=(a,b,k)=>{const h=cl(.5+.5*(a-b)/k,0,1);return b+(a-b)*h+k*h*(1-h);};
/* Пыль это воронка. Снизу тёмная подушка с острыми углами, на ней яркий валик-подкова: он проходит перед подошвой столба, а по бокам поднимается клубами. Внутри воронки темнее.
   Боковые клубы раз в десять кадров отворачиваются наружу крючком, внутри открывается дыра, остаётся рог, а из воронки уже лезет следующий. */
const CY=10,ph=f=>.5-.5*Math.cos((f-1.5)/CY*2*Math.PI);
const APR=[[-1.62,-.10,.20],[-1.20,-.16,.33],[-.70,-.22,.36],[-.24,-.25,.37],[.22,-.26,.37],[.70,-.22,.36],[1.22,-.18,.28],[1.60,-.10,.17],[1.77,.05,.08]];
const SH=[[-1.02,.12,.42],[-.74,.40,.30],[.76,.42,.33],[1.02,.10,.40],[-.5,-.05,.42],[.5,-.05,.42],[0,-.12,.40]];
const PF=[];for(let k=0;k<4;k++)[[-1,0],[1,1.1]].forEach(([s,d],i)=>{const n=k*2+i;PF.push({s,b:3.0+k*CY+d,x:1.26+.10*h1(n*3),y:.84+.10*h1(n*5+1),R:.43+.04*h1(n*7),l:14,z:n});PF.push({s,b:7.2+k*CY+d,x:1.02+.12*h1(n*9),y:.66+.12*h1(n*11),R:.33+.05*h1(n*13),l:10,z:n+.5});});
const LMP=(R,dx,dy,a)=>{const r=Math.hypot(dx,dy),q=Math.atan2(dy,dx)+a;return R*(1+.035*Math.sin(q*3+.6)+.028*Math.sin(q*5))-r;};
const puffs=f=>{const O=[],g=1-Math.pow(1-cl((f-2.4)/5,0,1),2),die=()=>1;
 for(const[L,z]of[[SH,-2],[APR,-1]])L.forEach(([x,y,R],i)=>O.push({cx:x*(.30+.70*g),cy:y*(.5+.5*g),R:R*(.25+.75*g)*(1+.045*Math.sin(f*.6+i*1.9))*(f<2.4?0:1)*die(i,1),a:i*1.3+f*.03*(Math.sign(x)||1),z:z+i*.01,k:0,s:Math.sign(x)||1,ap:z===-1}));
 for(const p of PF){const s=(f-p.b)/p.l;if(s<=0||s>=1||p.b>25)continue;const m=1-Math.pow(1-s,1.8),e=p.b+p.l>34?ss(31,36.5,f)*.8:0;O.push({cx:p.s*lerp(.62,p.x,m),cy:lerp(.18,p.y,m)-.10*ss(.6,1,s),R:p.R*(1-Math.pow(1-cl(s/.40,0,1),2))*(1-e),a:p.z*2.1-p.s*s*1.6,z:-3-p.z*.01,k:Math.max(ss(.36,.97,s),.93*ss(27.5,34,f)*Math.min(1,s*3)),s:p.s});}return O.sort((a,b)=>a.z-b.z);};
const pv=(p,x,y)=>{let v=LMP(p.R,x-p.cx,y-p.cy,p.a);if(p.k>0){/* дыра заходит от столба снизу и оставляет наружный рог, загнутый внутрь */const ex=p.cx-p.s*p.R*lerp(1.8,.20,p.k),ey=p.cy-p.R*lerp(1.0,.22,p.k);v=Math.min(v,Math.hypot(x-ex,y-ey)-p.R*lerp(.5,1.10,p.k));}return v;};
// валик: подкова из клубков вокруг воронки; высота боков дышит вместе с клубами
const horse=f=>{const O=[],g=1-Math.pow(1-cl((f-2.2)/4.5,0,1),2),c=ph(f),mid=i=>i===4?.035:0,up0=lerp(1.0,.25,c),n=9,rx=lerp(.28,.71,g),ry=.38,die=1-.3*ss(27,33,f);for(let i=0;i<n;i++){const u=i/(n-1)*2-1,up=up0+(u<0?-.22:.16)*Math.sin(f*.5+(u<0?0:2)),a=-Math.PI/2+u*(Math.PI/2+up*.75)+.05*Math.sin(i*4.1+f*.35),q=Math.abs(u);O.push([rx*Math.cos(a)*(1+.05*Math.sin(i*2.3)),.16+ry*Math.sin(a),(.225+.035*q*(1-q)*4-.03*q+mid(i)+.028*Math.sin(i*2.7+f*.55))*lerp(.4,1,g)*die,i]);}return{O,rx,ry,die,g};};
const hv=(h,x,y,dr)=>{let b=-2;for(const[cx,cy,R,i]of h.O){const v=LMP(R+dr,x-cx,y-cy,i*1.7);b=smax(b,v,.015);}return b;};
exports.psmoke6=()=>{const K=kit(N/24,{ext:[-2.2*DS,-.85*DS,2.2*DS,1.6*DS],K:20,up:u=>9,tup:9,dn:u=>9,fl:[0,0],hot:()=>1,gmin:.08,anchors:[[0,0]],grips:[['smoke',0,-.1*DS],['smoke_left',-1.1*DS,.3*DS],['smoke_right',1.1*DS,.3*DS]]});
 K.m.push(K.TR(()=>[0,0,-.02,0,0,0,0]));const D=K.fin();let S=null,Z=null,sf=-1;const get=f=>{if(sf!==f){sf=f;S=puffs(f);Z=horse(f);}return S;},wp=(x,y)=>[x+.045*vn(x*2.2,y*2.2,321),y+.045*vn(x*2.2,y*2.2,323)];
 // внутренность воронки: задняя стенка
 const inn=(x,y,h)=>{const q=Math.hypot(x/(h.rx+.02),(y-.16)/.60)-1;return -q*.5*h.die-(1-h.die)*.3;};
 D.solid=(A,g,t)=>{const f=t/K.T*N,W=g.nx,H_=g.ny,P=get(f);A.fill(-.3);if(f<2.4||f>37)return;for(let j=0;j<H_;j++)for(let i=0;i<W;i++){const x0=(g.x+(i+.5)*g.px)/DS,y0=(g.y+(j+.5)*g.px)/DS,[x,y]=wp(x0,y0);let b=Math.max(-.3,inn(x,y,Z));{/* конец: воронка раскрывается из середины одной большой дырой, по бокам остаются два рога */const E=f>26.6?Math.hypot(x*.95,(y+.02)*1.35)+.10*vn(x*1.6,y*1.6,341)-1.95*Math.pow(ss(26.4,32.4,f),1.15)-.02:9;for(const p of P)if(p.R>.02&&p.z>-2.5)b=smax(b,pv(p,x,y),p.ap?.12:.05);b=Math.min(b,E);for(const p of P)if(p.R>.02&&p.z<=-2.5)b=Math.max(b,pv(p,x,y));}A[j*W+i]=b;}A.set(blur(A,W,H_,2));thin(A,g,lerp(.014,.045,ss(28,31.5,f)));};
 D.paint=(A,g,t,n)=>{const f=t/K.T*N,W=g.nx,H_=g.ny,P=get(f),h=Z,F=[0,1,2,3].map(()=>new Float32Array(W*H_).fill(-1)),lit=ss(2,6,f)*(1-ss(26,32,f));
  for(let j=0;j<H_;j++)for(let i=0;i<W;i++){const k=j*W+i;if(A[k]<=0)continue;const x0=(g.x+(i+.5)*g.px)/DS,y0=(g.y+(j+.5)*g.px)/DS,[x,y]=wp(x0,y0);let l=-1;
   for(const p of P){if(p.R<.05)continue;const v=pv(p,x,y);if(v<=0)continue;if(p.z<-2.5)l=Math.min(v-.018,LMP(p.R*.88,x-p.cx+p.s*p.R*.05,y-p.cy-p.R*.10,p.a));else l=Math.max(l,Math.min(.05,v+.02));}
   F[0][k]=A[k];F[1][k]=Math.min(A[k]-.014,Math.max(l,inn(x,y,h)));
   const c=ph(f),rx=lerp(.46,.80,c)*h.die,ry=lerp(.30,.46,c)*h.die,q=Math.atan2((y-.24)/ry,x/rx),bw=(1+.09*Math.sin(q*3+f*.45)+.06*Math.sin(q*5-f*.3)-Math.hypot(x/rx,(y-.24)/ry))*ry;F[2][k]=lit>.05?Math.min(F[1][k]-.012,bw-.3*(1-lit)):-1;const ws=bw-.02,cr=.62+.06*Math.sin(f*.7+(x>0?2:0));F[3][k]=lit>.05?Math.min(F[2][k]-.012,ws,(Math.abs(x/rx)-cr+.10*Math.sin(y*9+f*.5))*rx*.8,(y-.08)):-1;}
  for(const z of[1,2,3]){for(let k=0;k<A.length;k++)F[z][k]=Math.max(-.06,Math.min(.06,F[z][k]));F[z]=blur(F[z],W,H_,2);for(let k=0;k<A.length;k++)if(F[z][k]>F[z-1][k]-.008)F[z][k]=F[z-1][k]-.008;}return F;};
 D.limit={raw:1};return D;};

return exports;};
const finish=(J,S3,X)=>{const{SX,SY,DS,BOLT}=X,FT=1/24,U=200,r4=x=>Math.round(x*1e4)/1e4,tm=f=>Math.round(f*FT*24)/24;
const A=J.skins[0].attachments,an=J.animations.play,B=J.bones,q=t=>r4(t);
// слои снизу вверх: дым, диск, огонь
const add=(D,pre,bone,cols)=>{const map=D.bones.map(b=>{if(b.name==='root'||b.name==='fire')return B.findIndex(x=>x.name===b.name);const n=b.name==='glow_01'||/glow/.test(b.name)?pre+'_glow':b.name;let k=B.findIndex(x=>x.name===n);if(k<0){B.push({...b,name:n});k=B.length-1;}return k;}),nb=n=>B[map[D.bones.findIndex(b=>b.name===n)]].name,low=[];
 for(const s of D.slots){const n=pre+'_'+(s.name==='glow_01'?'glow':s.name),src=D.skins[0].attachments[s.name]||{},o={},rn=k=>s.name==='glow_01'?n:pre+'_'+k;if(cols[n]===null)continue;for(const k in src){const m=JSON.parse(JSON.stringify(src[k]));if(m.type==='mesh')for(let p=0,v=m.vertices;p<v.length;){const c=v[p++];for(let i=0;i<c;i++,p+=4)v[p]=map[v[p]];}o[rn(k)]=m;}
  if(!Object.keys(o).length)continue;A[n]=o;low.push({...s,name:n,bone:nb(s.bone),attachment:s.attachment&&rn(s.attachment)});const T=JSON.parse(JSON.stringify(D.animations.play.slots[s.name]||{}));if(T.attachment)T.attachment.forEach(k=>{if(k.name)k.name=rn(k.name);});if(cols[n])T.rgba=cols[n].map(([f,c])=>({time:q(tm(f)),color:c}));an.slots[n]=T;}
 if(D.animations.play.bones)for(const b in D.animations.play.bones)an.bones[nb(b)]=D.animations.play.bones[b];return low;};
const gi=J.slots.findIndex(s=>!/^glow/.test(s.name));
const R_=a=>a.map(([f,c])=>({time:q(tm(f)),color:c}));
let lowS=[];if(S3){
lowS=add(S3,'smoke','smoke',{smoke_edge:[[0,'2c2120ff'],[37,'221a1aff']],smoke_tone_1:[[0,'43322eff'],[28,'43322eff'],[37,'2e2523ff']],smoke_tone_2:[[0,'b4561cff'],[25,'b4561cff'],[31,'43322eff']],smoke_core:[[0,'6e3212ff'],[25,'6e3212ff'],[31,'43322eff']],smoke_halo_1:null,smoke_halo_2:null,smoke_glow:null});
// мягкий свет столба на пыли: те же сетки, но с картинкой пятна света, растянутой от подошвы; за край пыли свет не выходит
const WP={};{const f=n=>{if(WP[n])return WP[n];const b=B.find(z=>z.name===n);if(!b.parent)return WP[n]=[0,0];const p=f(b.parent);return WP[n]=[p[0]+(b.x||0),p[1]+(b.y||0)];};B.forEach(b=>f(b.name));}
const lightOf=(src,name,cx,cy,rx,ry)=>{const o={};for(const k in A[src]){const a=JSON.parse(JSON.stringify(A[src][k])),v=a.vertices,uv=[];for(let p=0;p<v.length;){const c=v[p++];let X=0,Y=0;for(let i=0;i<c;i++,p+=4){const w=WP[B[v[p]].name];X+=(w[0]+v[p+1])*v[p+3];Y+=(w[1]+v[p+2])*v[p+3];}const c1=z=>Math.max(0,Math.min(1,z));uv.push(r4(c1(.5+.5*(X-cx)/rx)),r4(c1(.5-.5*(Y-cy)/ry)));}a.uvs=uv;a.path=(Object.values(A).flatMap(o=>Object.values(o)).find(a=>a.path&&/glow/.test(a.path))||{}).path||'glow';o[k.replace(src,name)]=a;}A[name]=o;
 const T=JSON.parse(JSON.stringify(an.slots[src]));T.attachment.forEach(k=>{if(k.name)k.name=k.name.replace(src,name);});T.rgba=[];for(let f=0;f<=34;f++){const v=Math.min(1,Math.max(0,(f-1.5)/3))*(f<26?1:Math.max(0,1-(f-26)/5))*(.93+.07*Math.sin(f*1.9));T.rgba.push({time:q(tm(f)),color:'ff9448'+Math.round(v*255).toString(16).padStart(2,'0')});}an.slots[name]=T;};
lightOf('smoke_tone_1','smoke_light',0,14*DS,370*DS,270*DS);lowS.splice(2,0,{name:'smoke_light',bone:'smoke',color:'ff8a3aff'});
J.slots.splice(0,0,...lowS);}
an.slots.edge=Object.assign(an.slots.edge||{},{rgba:R_([[0,'ff2a08ff'],[24,'ff2a08ff'],[40,'e02408ff']])});
// молния
B.push({name:'lightning',parent:'fire',length:60,color:'6f8affff'});const bi=B.length-1;
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const smooth=P=>P.map((p,i)=>i&&i<P.length-1?[0,1].map(c=>(P[i-1][c]+2*p[c]+P[i+1][c])/4):p);
const rib=(P,h,pf,glow)=>{const n=P.length,Lf=[],Rt=[],WL=[],WR=[],NN=[];for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l,w=h*(pf?pf(i/(n-1)):Math.pow(Math.sin(Math.PI*(.06+.88*i/(n-1))),.4));let wl=w,wr=w;
  for(let j=0;j<n;j++){if(j===i)continue;const dx=P[j][0]-P[i][0],dy=P[j][1]-P[i][1],d2=dx*dx+dy*dy,p=dx*nx+dy*ny;if(p>1e-6)wl=Math.min(wl,.80*d2/(2*p));else if(p<-1e-6)wr=Math.min(wr,.80*d2/(-2*p));}WL.push(wl);WR.push(wr);NN.push([nx,ny]);}
 for(const W of[WL,WR])for(let z=0;z<2;z++){const c=W.slice();for(let i=1;i<n-1;i++)W[i]=Math.min(c[i],(c[i-1]+2*c[i]+c[i+1])/4);}
 for(let i=0;i<n;i++){const[nx,ny]=NN[i];Lf.push([P[i][0]+nx*WL[i],P[i][1]+ny*WL[i]]);Rt.push([P[i][0]-nx*WR[i],P[i][1]-ny*WR[i]]);}
 const m=2*n,V=[...Rt,...Lf.slice().reverse(),...(glow?P.map((p,i)=>i===0?[0,1].map(z=>p[z]*.6+P[1][z]*.4):i===n-1?[0,1].map(z=>p[z]*.6+P[n-2][z]*.4):p):[])],T=[],c=i=>m+i,l=i=>m-1-i;let bad=0;const tr=(a,b,d)=>{const A=V[a],B=V[b],D=V[d];if((B[0]-A[0])*(D[1]-A[1])-(B[1]-A[1])*(D[0]-A[0])<=0)bad++;T.push(a,b,d);};
 if(glow){tr(0,c(0),l(0));tr(n-1,l(n-1),c(n-1));}for(let i=0;i<n-1;i++){if(glow){tr(i,i+1,c(i));tr(i+1,c(i+1),c(i));tr(c(i),c(i+1),l(i));tr(c(i+1),l(i+1),l(i));}else{tr(i,i+1,l(i));tr(i+1,l(i+1),l(i));}}
 const vv=[],uv=[];V.forEach((p,i)=>{vv.push(1,bi,Math.round(p[0]*U*10)/10,Math.round(p[1]*U*10)/10,1);if(glow){const k=i<n?i:i<m?m-1-i:i-m;uv.push(r4(.40+.20*k/(n-1)),i<n?1:i<m?0:.5);}else{const a=i/m*6.283;uv.push(r4(.5+.45*Math.cos(a)),r4(.5+.45*Math.sin(a)));}});const e=[];for(let i=0;i<m;i++)e.push(i*2,((i+1)%m)*2);
 return[{type:'mesh',path:'tone',uvs:uv,triangles:T,vertices:vv,hull:m,edges:e,width:16,height:16},bad];};

// сияние у земли: мягкое пятно, пульсирует с огнём
const gA=Object.values(J.skins[0].attachments).flatMap(o=>Object.values(o)).find(a=>a.path&&/glow/.test(a.path))||{};
B.push({name:'ground_glow',parent:'fire',x:0,y:70});A.ground_glow={ground_glow:{type:'region',path:gA.path||'glow',width:640,height:560}};
an.slots.ground_glow={rgba:[]};an.bones.ground_glow={scale:[]};for(let f=0;f<=33;f++){const on=Math.min(1,f/3)*(f<27?1:Math.max(0,1-(f-27)/5)),v=on*(.86+.10*Math.sin(f*1.9)+.05*Math.sin(f*3.1));an.slots.ground_glow.rgba.push({time:q(tm(f)),color:'ff7a1c'+Math.round(v*(f<5?230:150)).toString(16).padStart(2,'0')});an.bones.ground_glow.scale.push({time:q(tm(f)),x:r4(.55+.45*Math.min(1,f/4)+.05*Math.sin(f*1.9)),y:r4(.55+.45*Math.min(1,f/4)+.04*Math.sin(f*2.3))});}
// мягкое сияние молнии: лента с круглым пятном поперёк, поэтому край растворяется
const soft=(P,h,pf)=>{let S=P;for(let i=0;i<2;i++)S=smooth(S);for(let t=0;t<14;t++){if(t)S=smooth(S);const r=rib(S,h,pf,1);if(r[1])continue;r[0].path=gA.path||'glow';return[r[0],0];}return[null,1];};
// молнии: рисунки колец сняты с кадров примера: крылья, улыбка, шапка, волна; толстые к концам, концы загнуты крючком; поднимаются по столбу
for(const n of['ring','ring_2','ring_glow','ring_glow_2','thread','thread_glow'])A[n]={};const SS={thread_glow:[],ring_glow:[],ring_glow_2:[],ring:[],ring_2:[],thread:[]},hx=v=>Math.round(v*255).toString(16).padStart(2,'0');
const SH={
 halo:[[-.42,.20],[-.70,.20],[-1.0,.05],[-.80,-.08],[-.36,-.15],[.02,-.12],[.44,-.22],[.78,-.12],[1.02,.03],[.80,.15],[.52,.21]],
 hook:[[-.98,.26],[-.93,.06],[-.60,-.10],[-.18,-.14],[.22,-.20],[.72,-.05],[.56,.09],[.26,.17]],
 arrow:[[-1.0,.32],[-.92,.12],[-.50,-.05],[-.08,-.24],[.24,-.26],[.86,.02],[.50,.07],[.28,.24]],
 cup:[[-.36,.05],[-.66,.17],[-.46,-.05],[-.05,-.34],[.30,-.14],[.60,.15],[.32,.08]],
 wings:[[-.70,-.34],[-.56,-.04],[-.14,.16],[.16,.17],[.44,.03],[.74,-.12],[.68,-.33],[.40,-.34]],
 curl_l:[[-.62,.34],[-1.0,.36],[-.84,.05],[-.42,-.04],[-.10,-.12]],
 curl_r:[[-.02,-.14],[.46,-.20],[.84,-.04],[.80,.20],[.50,.27]],
 sweep:[[-.74,-.36],[-.92,-.18],[-.70,.08],[-.24,.20],[.18,.12],[.58,-.12],[.96,-.28],[.84,-.46],[.52,-.50]],
 cap:[[-.62,-.26],[-.48,.02],[-.12,.13],[.20,.08],[.58,-.06],[.54,-.24]],
 stub:[[-.72,.30],[-.60,.06],[-.32,.0],[-.04,-.10]]};
// кадр, рисунок, высота, ширина, зеркало: порядок и высоты сняты с кадров примера
const RG=[[2,['cap',.68,.85,1],['stub',.14,.5,1]],[4,['wings',1.62,1.0,1],['hook',.74,.85,1]],[6,['sweep',2.28,.92,-1],['halo',1.24,1.0,1]],[8,['sweep',1.90,1.05,-1],['cap',2.52,.62,1]],[10,['cap',2.36,.95,1],['hook',.74,.88,-1]],[12,['curl_r',.80,.95,1],['curl_l',.86,1.0,1]],[14,['sweep',1.68,1.05,1],['stub',.44,.95,1]],[16,['wings',1.98,1.08,1],['arrow',.78,.95,1]],[18,['sweep',2.40,.85,-1],['halo',1.30,1.0,-1]],[20,['cap',2.40,1.0,-1],['stub',.40,.8,-1]],[22,['sweep',1.95,1.0,-1],['hook',.66,.92,1]],[24,['curl_l',.80,1.0,-1],['curl_r',.86,.95,-1]],[26,['wings',1.86,1.05,-1],['stub',.44,.9,1]],[28,['arrow',.80,.95,1],['cap',2.30,.9,1]],[30,['halo',1.36,1.0,1],['sweep',2.1,.8,1]],[32,['sweep',1.95,.75,-1]]];
const spl=P=>{const O=[],n=P.length;for(let i=0;i<n-1;i++){const o=[P[Math.max(0,i-1)],P[i],P[i+1],P[Math.min(n-1,i+2)]];for(let k=0;k<6;k++){const t=k/6;O.push([0,1].map(z=>{const[a,b,c,d]=o.map(p=>p[z]);return .5*(2*b+t*(c-a)+t*t*(2*a-5*b+4*c-d)+t*t*t*(3*b-a-3*c+d))*.72+.28*(b+(c-b)*t);}));}}O.push(P[n-1]);return O;};
const wob=(P,j)=>{const O=[];let c=0,n=(rnd()*2-1)*j,m=(rnd()*2-1)*j,st=3+Math.floor(rnd()*3);P.forEach((p,i)=>{if(c>=st){n=m;m=(rnd()*2-1)*j;c=0;st=2+Math.floor(rnd()*4);}const t=c/st,v=n+(m-n)*t;O.push([p[0]+v*.35,p[1]+v]);c++;});return O;};
let nr=0;const put=(sl,m,f,d,al,c)=>{const n=sl+'_'+String(++nr).padStart(2,'0');A[sl][n]=m;SS[sl].push([f,d,n,al,c]);};
// концы острые, середина толстая и рваная
const pf=(a)=>u=>Math.pow(Math.sin(Math.PI*(.012+.976*u)),.42)*(.62+.34*Math.sin(u*7+a)+.26*Math.sin(u*17+a*2.3));
if(BOLT>0)for(const[f,...L]of RG)L.forEach(([sh,y,w,mi],i)=>{const base=(mi<0?SH[sh].map(p=>[-p[0],p[1]]).reverse():SH[sh]).map(p=>[p[0]*w,y+p[1]*(.45+.55*w)]);let ok=0;for(let t=0;t<3000&&!ok;t++){const k=Math.pow(.997,t),P=wob(spl(base),.045*k).map(([a,b])=>[a*SX,b*SY]),q=pf(f+i),a=rib(P,.105*BOLT*(sh==='stub'?.8:1),q),b=soft(P,.36*Math.sqrt(BOLT),u=>Math.pow(Math.sin(Math.PI*(.006+.988*u)),.7));if(!a[1]&&!b[1]){ok=1;put(i?'ring_2':'ring',a[0],f,2,1,'f6f9ff');put(i?'ring_glow_2':'ring_glow',b[0],f,2,1,'2a58ff');}}if(!ok)console.log('складка кольца',f,sh);});
if(BOLT>0)for(let f=2;f<36;f+=2){const late=f>=28,end=f>=32,y0=end?1.25:.0,y1=end?2.85-.2*(f-32):Math.min(2.75,H_(f)*2.8),h=late?.040:.036;let ok=0;for(let t=0;t<4000&&!ok;t++){const ph=f*1.7,am=(late?.27:.20)*(.75+.5*Math.abs(Math.sin(f*2.7))),P=[];for(let i=0;i<=34;i++){const u=i/34,y=y0+(y1-y0)*u;P.push([am*(Math.sin(y*3.1+ph+1.1*Math.sin(y*1.7+f))+.35*Math.sin(y*7.3+f*2.1))*Math.min(1,(y+.08)*2.2),y]);}const jx=late?.08:.055,W=wob(P,jx).map(([a,b])=>[(a+(rnd()-.5)*jx*.8)*SX,b*SY]),q=u=>Math.min(1,Math.min(u,1-u)*8+.05)*(.6+.4*Math.sin(u*15+f)),r=rib(W,h*BOLT,q),gl=soft(W,(late?.20:.12)*Math.sqrt(BOLT),q);if(!r[1]&&!gl[1]){ok=1;put('thread',r[0],f,2,late?1:.95,late?'e4ecff':'fff0fa');put('thread_glow',gl[0],f,2,late?.9:.5,'3c68ff');}}if(!ok)console.log('складка нити',f);}
function H_(f){return 1-Math.pow(1-Math.max(0,Math.min(1,(f+.6)/4.6)),2.2);}
for(const n in SS){if(BOLT<=0){delete A[n];continue;}const at=[{time:0,name:null}],co=[];for(const[f,d,nm,al,c]of SS[n]){const l=at[at.length-1],t0=q(tm(f)),t1=q(tm(f+d));if(Math.abs(l.time-t0)<1e-3)at.pop();at.push({time:t0,name:nm},{time:t1,name:null});co.push({time:t0,color:c+hx(al)},{time:q(tm(f+1)),color:c+hx(al*.72)});}an.slots[n]={attachment:at,rgba:co};}
const gi2=J.slots.findIndex(s=>s.name==='edge');
J.slots.splice(lowS.length,0,{name:'ground_glow',bone:'ground_glow',attachment:'ground_glow',blend:'additive',color:'ff9a2c00'});
if(BOLT>0)for(const n of['thread_glow','ring_glow_2','ring_glow'])J.slots.push({name:n,bone:'lightning',blend:'additive',color:'4470ff9e'});if(BOLT>0)for(const n of['thread','ring_2','ring'])J.slots.push({name:n,bone:'lightning',color:'f2f6ffff'});
const poly=(n,bone,pts,path)=>{const b=B.findIndex(x=>x.name===bone),v=[],uv=[],T=[],e=[],m=pts.length;let a=0;pts.forEach((p,i)=>{const z=pts[(i+1)%m];a+=p[0]*z[1]-p[1]*z[0];});if(a<0)pts.reverse();pts.forEach((p,k)=>{v.push(1,b,p[0],p[1],1);const g=k/m*6.283;uv.push(r4(.5+.45*Math.cos(g)),r4(.5+.45*Math.sin(g)));e.push(k*2,((k+1)%m)*2);});const E=require('earcut'),t=(E.default||E)(pts.flat());for(let i=0;i<t.length;i+=3){const[x,y,z]=[t[i],t[i+1],t[i+2]].map(k=>pts[k]);T.push(...((y[0]-x[0])*(z[1]-x[1])-(y[1]-x[1])*(z[0]-x[0])>0?[t[i],t[i+1],t[i+2]]:[t[i],t[i+2],t[i+1]]));}A[n]={[n]:{type:'mesh',path:'tone',uvs:uv,triangles:T,vertices:v,hull:m,edges:e,width:16,height:16}};};
B.push({name:'column_glow',parent:'fire',x:0,y:380*SY});A.column_glow={column_glow:{type:'region',path:gA.path||'glow',width:420*SX,height:1150*SY}};an.slots.column_glow={rgba:[]};an.bones.column_glow={translate:[],scale:[]};for(let f=0;f<=38;f++){const h=H_(f),v=(f<27?1:Math.max(0,1-(f-27)/10))*(.85+.15*Math.sin(f*2.1));an.slots.column_glow.rgba.push({time:q(tm(f)),color:'ff3c0c'+hx(v*.50)});an.bones.column_glow.scale.push({time:q(tm(f)),x:r4(.75+.25*h),y:r4(.12+.88*h)});an.bones.column_glow.translate.push({time:q(tm(f)),x:0,y:r4((-380+390*h)*SY)});}
const lo=[{name:'column_glow',bone:'column_glow',attachment:'column_glow',blend:'additive',color:'ff3c0c80'}];for(const s of DS>0?[-1,1]:[]){const nm=s<0?'left':'right';B.push({name:'streak_'+nm,parent:'fire'},{name:'ember_'+nm,parent:'fire'});
 poly('streak_'+nm,'streak_'+nm,[[s*46,0],[s*18,7],[s*6,15],[s*2,6],[s*-34,3],[s*-12,-3],[s*4,-10],[s*16,-6]]);poly('ember_'+nm,'ember_'+nm,[[-20,6],[-6,2],[8,4],[21,9],[13,-7],[0,-12],[-13,-7]]);
 lo.push({name:'streak_'+nm,bone:'streak_'+nm,attachment:'streak_'+nm,color:'ff2c0aff'},{name:'ember_'+nm,bone:'ember_'+nm,attachment:'ember_'+nm,color:s<0?'ffd648ff':'ff7a14ff'});
 const K=a=>a.map(([f,x,y])=>({time:q(tm2(f)),x,y}));an.bones['streak_'+nm]={translate:K([[0,s*26,0],[1.6,s*34,0],[3,s*112,-4],[5.5,s*(s>0?236:226),-10]]),scale:K([[0,.8,.7],[1.6,1,.9],[3,1.35,1.1],[4.5,.8,.8],[5.8,0,0]])};
 an.bones['ember_'+nm]={translate:K([[2,s*50,0],[3.2,s*96,2],[6.5,s*164,-2]]),scale:K([[0,0,0],[2,0,0],[3,1.1,1.1],[4.6,.9,.9],[6.5,0,0]])};}
function tm2(f){return f/24;}
J.slots.splice(J.slots.findIndex(s=>s.name==='ground_glow'),0,...lo);
for(const o of Object.values(J.skins[0].attachments))for(const a of Object.values(o))if(a.type==='region'&&(a.width!==64||a.height!==64)){a.scaleX=Math.round(a.width/64*1e4)/1e4;a.scaleY=Math.round(a.height/64*1e4)/1e4;a.width=a.height=64;}/* Spine берёт размер из картинки */return J;};
module.exports=(v={})=>{const at=k=>v[k]===undefined?1:+v[k],o={fps:25,un:2400,still:.12,px:.012,colors:['#ff5a08','#ff9612','#ffce2e','#fff4b4'],levels:[.5,.5],glow:.35,tol:.0042,it:1.6,ic:1.4,minA:.0012,halo:[[.06,'20'],[.024,'34']],fps:24,inf:3,seg:.24,it:1.15,ic:1,halo:[],tol:.0028,minA:.0012},SX=at('wide'),SY=at('tall'),DS=at('dust'),a=B.build(body(SX,SY,at('sway'),at('foot')).pillar6(),o),b=DS>0?B.build(dust(DS).psmoke6(),{...o,tol:.0018}):0;return a&&(b||b===0)?finish(a.json,b&&b.json,{SX,SY,DS,BOLT:at('bolt')}):{skins:[{attachments:{}}],slots:[]};};

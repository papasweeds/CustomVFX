'use strict';
/* Огненный вихрь, как в fire-procedural/v50. spin скорость мазков на чаше, depth глубина чаши */
const make=(P_)=>{const exports={};
/* Огненный вихрь по кадрам примера: лента влетает слева крючком, загибается вверх и назад, замыкается в низкую чашу,
   чаша крутится слоями, потом раскрывается справа, лента улетает, остаются серпы.
   У каждой точки пути своё время прихода и ухода, жёлтое это длинные мазки, которые едут по кругу по слоям чаши. */
const L=require('./line.js'),{kit:kit0,thin,vn,blur}=require('./kit.js'),ss=L.ss,lerp=(a,b,k)=>a+(b-a)*k,cl=(x,a,b)=>x<a?a:x>b?b:x,N=20,TP=2*Math.PI,wr=a=>a-TP*Math.round(a/TP);
const smax=(a,b,k)=>{const h=cl(.5+.5*(a-b)/k,0,1);return b+(a-b)*h+k*h*(1-h);};
// x, y, полуширина, приход, уход
const P1=[[-2.88,-.05,.04,-.9,1.6],[-3.02,-.30,.11,-1,2.6],[-2.78,-.50,.15,-1,4.6],[-2.35,-.50,.12,-.6,3.9],[-1.9,-.43,.08,.1,2.4],[-1.35,-.42,.17,.3,5.6],[-.55,-.46,.31,.4,13],[.3,-.36,.33,.5,13.6],[1.0,-.06,.25,.7,13],[1.44,.28,.17,.85,13.3],[1.28,.47,.11,1.4,13.4],[.6,.50,.085,1.9,14],[-.3,.42,.085,2.4,14.6],[-1.1,.25,.13,2.8,15.4],[-1.55,.0,.18,3.1,16.2],[-1.2,-.22,.21,3.5,16],[-.3,-.30,.23,4,15.8],[.7,-.20,.23,4.5,15.6]];
const P2=[[.7,-.20,.23,9.9,15.6],[1.5,.0,.25,10.5,15.8],[2.2,.20,.23,11.0,16.4],[2.85,.42,.16,11.5,16.8],[3.2,.60,.05,12,16.6]];
const P3=[[-1.38,-.30,.06,4.2,13.6],[-1.05,-.56,.15,4,15.2],[0,-.70,.17,3.6,14],[1,-.52,.16,4,12.8],[1.42,-.22,.07,4.4,12.2]];
const dense=P=>{const o=[];for(let i=0;i<P.length-1;i++){const q=[Math.max(0,i-1),i,i+1,Math.min(P.length-1,i+2)].map(k=>P[k]);for(let k=0;k<32;k++){const t=k/32;o.push(P[0].map((_,z)=>{const[a,b,c,d]=q.map(e=>e[z]);return z>2?lerp(b,c,t):.5*(2*b+t*(c-a)+t*t*(2*a-5*b+4*c-d)+t*t*t*(3*b-a-3*c+d));}));}}o.push(P[P.length-1]);return o;};
const PT=[P1,P2,P3].map(dense);
// настройки: SPIN скорость вращения мазков, DEEP глубина чаши (1 это принятый вид)
const num=(n,a,b)=>Math.max(a,Math.min(b,+(P_[{SPIN:'spin',DEEP:'depth'}[n]]||1)||1)),SPIN=num('SPIN',.5,1.6),DEEP=num('DEEP',.7,1.35);
const W=.46*SPIN; // оборот за кадр, рад
const lay=[[.20,1.62,.30],[-.17-.37*(DEEP-1),1.44,.27*(1+.6*Math.max(0,DEEP-1))],[-.46-.66*(DEEP-1),1.38,.23]];if(DEEP!==1)for(const p of PT[2])p[1]-=.60*(DEEP-1);// слои: высота, радиус, сплющенность
const tilt=f=>.13*(1-ss(3,7.5,f))+.06*ss(10,13,f);
const cup=f=>ss(2.7,4.3,f)*(1-ss(12.3,13.4,f)),hole=f=>Math.max(1-ss(3.4,5.6,f),ss(10.9,13.0,f));
const field=(f,g,A)=>{const Wd=g.nx,H=g.ny,seg=[],c=Math.cos(tilt(f)),s=Math.sin(tilt(f)),k=cup(f);
 for(const P of PT)for(const p of P){const e=Math.min(ss(p[3]-.1,p[3]+1.0,f),1-ss(p[4]-2.2,p[4]+4.2,f));if(e>.02)seg.push([p[0],p[1],p[2]*Math.pow(e,.75)]);}
 for(let j=0;j<H;j++)for(let i=0;i<Wd;i++){const x0=g.x+(i+.5)*g.px,y0=g.y+(j+.5)*g.px,x=x0+.07*vn(x0*1.2-f*.5,y0*2.2,801),y=y0+.045*vn(x0*1.7-f*.45,y0*2.4,803);let b=-.4;
  for(const q of seg){const dx=x-q[0],dy=y-q[1];if(Math.abs(dx)>.7||Math.abs(dy)>.7)continue;const v=q[2]-Math.sqrt(dx*dx+dy*dy);if(v>b)b=v;}
  if(k>0){const u=x*c+y*s,w=-x*s+y*c;
   // чаша: верхний обод шире, ниже два слоя, между слоями сбоку вмятина с острыми углами
   for(const[cy,a,B]of lay){const q=Math.hypot(u/a,(w-cy)/(B+.06)),v=(1-q)*(B+.06)*1.0;const an=Math.atan2((w-cy)/B,u/a),z=v+.028*Math.sin(an*3-f*W*2+cy*7)*k-.10*Math.pow(Math.abs(Math.cos(an)),14)*(cy>0?0:.6)-(1-k)*.45;if(z>b)b=z;}
   const in_=Math.hypot(u/1.36,(w+.05+.30*(DEEP-1))/(.42+.30*(DEEP-1)));if(in_<1)b=Math.max(b,(1-in_)*.4-(1-k)*.4);const o=hole(f);if(o>.03){const e=Math.hypot((u-.12*(f>8?1:-.6))/(1.38*o),(w-.17)/(.25*o+.01));b=Math.min(b,(e-1)*(.25*o+.01));}}
  // конец: остатки тают неровно, из ленты остаются серпы
  const en=ss(13.6,22.0,f);if(en>0)b-=en*(.01+.27*Math.pow(Math.max(0,.5+.5*vn(x0*2.1+3,y0*3.6,807)),1.2)+.07*en);
  A[j*Wd+i]=b;}};
// мазки: слой, угол, длина, толщина
const ST=[[0,.2,2.2,.125],[0,2.35,1.9,.135],[0,4.4,2.0,.12],[1,.0,2.0,.135],[1,1.9,1.7,.11],[1,3.7,2.1,.14],[1,5.3,1.3,.09],[2,.9,1.9,.105],[2,2.9,1.7,.115],[2,4.7,1.9,.105]];
const paint=(f,g,A,T)=>{const Wd=g.nx,H=g.ny,c=Math.cos(tilt(f)),s=Math.sin(tilt(f)),k=ss(3.2,5,f)*(1-ss(11.6,13,f));
 for(let j=0;j<H;j++)for(let i=0;i<Wd;i++){const m=j*Wd+i;T[m]=-1;if(A[m]<=0)continue;const x0=g.x+(i+.5)*g.px,y0=g.y+(j+.5)*g.px,x=x0+.05*vn(x0*2-f*.5,y0*3,811),y=y0+.04*vn(x0*2-f*.5,y0*3,812),u=x*c+y*s,w=-x*s+y*c;let b=-1;
  if(k>0)for(const[l,a0,len,th]of ST){const[cy,a,B]=lay[l],sp=a*(l?.95:.93),an=Math.atan2((w-cy)/B,u/sp),q=wr(an-(a0+f*W)),e=q/(len/2);if(Math.abs(e)>1)continue;const fr=l?ss(.35,-.15,Math.sin(an)):1;if(fr<=0)continue;
   const rr=Math.hypot(u/sp,(w-cy)/B)-1,gr=Math.hypot(Math.cos(an)/sp,Math.sin(an)/B),d=Math.abs(rr)/Math.max(gr,.7)*.999;const side=.62+.55*Math.abs(Math.cos(an));/* по бокам мазок толще */
   const v=th*side*k*fr*Math.pow(1-e*e,.6)-d;if(v>b)b=v;}
  T[m]=b;}};
const kit=()=>kit0(N/24,{ext:[-3.45,-1.15-.75*Math.max(0,DEEP-1),3.55,1.15],K:20,up:u=>1.2,tup:2,dn:u=>1.2,fl:[0,0],hot:()=>1,gmin:.08,anchors:[[-2.4,-.4],[-1.2,0],[0,.3],[0,-.4],[1.2,0],[2.4,.3]],grips:[['tail',-2.6,-.4],['left',-1.2,0],['rim',0,.35],['bottom',0,-.5],['right',1.2,0],['exit',2.6,.3]]});
exports.vortex2=()=>{const K=kit();
 K.m.push(K.TR(()=>[0,0,-.02,0,0,0,0]));const D=K.fin();
 D.solid=(A,g,t)=>{field(t/K.T*N,g,A);A.set(blur(A,g.nx,g.ny,1));thin(A,g,.016);require('./holes.js')(A,g,.02,.2,.004);};
 D.paint=(A,g,t)=>{const f=t/K.T*N,W=g.nx,H=g.ny,M=new Uint8Array(W*H),T=new Float32Array(W*H);for(let k=0;k<M.length;k++)M[k]=A[k]>0;const d=blur(L.edt(M,W,H,g.px),W,H,1);paint(f,g,A,T);const Z=blur(T,W,H,1),F=[0,1,2,3].map(()=>new Float32Array(W*H).fill(-1)),k=ss(3.0,5,f)*(1-ss(11.6,13,f)),q=1-.45*ss(12,17,f);
  for(let m=0;m<A.length;m++){if(A[m]<=0)continue;const x=g.x+(m%W+.5)*g.px,y=g.y+((m/W|0)+.5)*g.px,n=.05*vn(x*2.4-f*.6,y*5,821);F[0][m]=A[m];let wall=9;if(k>0){const X=x+.10*vn(x*1.5-f*.5,y*3,831),yy=y+.075*vn(x*2.1-f*.7,y*1.5,833)+.03*vn(x*4.5-f*1.1,y*3,834),c=Math.cos(tilt(f)),s_=Math.sin(tilt(f)),u=X*c+yy*s_,w=-X*s_+yy*c;wall=(Math.hypot((u-.05)/1.24,(w-.17)/.175)-1)*.175+(1-k)*.25;wall=Math.max(wall,Z[m]+.012);}F[1][m]=Math.min(A[m]>0?9:-1,d[m]-.040*q,wall);const rib=d[m]-(.115+n)*q;F[2][m]=Math.min(F[1][m]-.02,d[m]-.055*q,Math.max(Z[m],rib-k*1.0));F[3][m]=Math.min(F[2][m]-.01,Math.max(Z[m]-.058,rib-.125*q-k));}return F;};
 D.limit={raw:1};return D;};

// тонкие светлые штрихи: [высота, радиус x, радиус y, угол, длина, толщина, рождение, конец, скорость]; первые два летят вдоль ленты
const WH=[[.10,1.74,.36,-.5,1.0,.026,3.2,7.6,.40],[-.34,1.62,.34,3.6,.95,.024,4.0,9.2,.42],[.34,1.55,.32,1.3,1.1,.026,4.6,9.6,.40],[.02,1.72,.40,5.0,.9,.022,6.8,12.4,.44],[-.40,1.56,.32,1.9,.9,.022,8.4,13.2,.42],[.30,1.66,.36,3.4,.8,.022,9.4,14.6,.36]];
const FLY=[[-2.1,-.30,.9,.18,.030,.4,2.6,.75],[-.9,-.22,1.0,.12,.026,1.2,3.6,.35],[.9,-.02,1.0,.20,.028,11.4,15.4,.35]];
exports.white2=()=>{const K=kit();K.m.push(K.TR(()=>[0,0,-.02,0,0,0,0]));const D=K.fin();
 D.solid=(A,g,t)=>{const f=t/K.T*N,W=g.nx,H=g.ny,c=Math.cos(tilt(f)),s=Math.sin(tilt(f));A.fill(-.3);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=g.x+(i+.5)*g.px,y=g.y+(j+.5)*g.px,u=x*c+y*s,w=-x*s+y*c;let b=-.3;
  for(const[cy,a,B,a0,ln,th,b0,e0,v]of WH){const e=ss(b0,b0+1.6,f)*(1-ss(e0-2.4,e0,f));if(e<=0)continue;const an=Math.atan2((w-cy)/B,u/a),q=wr(an-a0-(f-b0)*v)/(ln/2*(.35+.65*e));if(Math.abs(q)>1)continue;const rr=Math.hypot(u/a,(w-cy)/B)-1,gr=Math.hypot(Math.cos(an)/a,Math.sin(an)/B);b=Math.max(b,th*(.4+.6*e)*Math.pow(1-q*q,.7)-Math.abs(rr)/gr);}
  for(const[X,Y,ln,an,th,b0,e0,v]of FLY){const e=ss(b0,b0+.8,f)*(1-ss(e0-1.8,e0,f));if(e<=0)continue;const C=Math.cos(an),S=Math.sin(an),dx=x-X-(f-b0)*v*C,dy=y-Y-(f-b0)*v*S,p=(dx*C+dy*S)/(ln/2*(.3+.7*e)),h=-dx*S+dy*C-.05*p*p;if(Math.abs(p)<1)b=Math.max(b,th*(.4+.6*e)*Math.pow(1-p*p,.7)-Math.abs(h));}
  A[j*W+i]=b;}};
 D.paint=(A,g)=>{const F=[0,1,2,3].map(()=>new Float32Array(A.length).fill(-1));for(let k=0;k<A.length;k++)if(A[k]>0)F[0][k]=A[k];return F;};D.limit={raw:1};return D;};

return exports;};
const B=require('./brig.js'),finish=(J,S3)=>{const r4=x=>Math.round(x*1e4)/1e4;const A=J.skins[0].attachments,an=J.animations.play||Object.values(J.animations)[0],a3=S3.animations.play||Object.values(S3.animations)[0],B=J.bones;
const kill=Q=>{const old=Q.slots.filter(s=>/^glow_/.test(s.name)).map(s=>s.name),a=Object.values(Q.animations)[0];Q.slots=Q.slots.filter(s=>!old.includes(s.name));for(const n of old){delete Q.skins[0].attachments[n];delete a.slots[n];delete a.bones[n];}const gone=Q.bones.map((b,i)=>old.includes(b.name)?i:-1).filter(i=>i>=0);if(gone.some(i=>i<Q.bones.length-gone.length))throw'кости сияния не в конце';Q.bones.splice(Q.bones.length-gone.length,gone.length);};
kill(J);kill(S3);
const map=S3.bones.map(b=>{const n=/^(root|fire)$/.test(b.name)?b.name:'light_'+b.name;let k=B.findIndex(x=>x.name===n);if(k<0){B.push({...b,name:n});k=B.length-1;}return k;}),nb=n=>B[map[S3.bones.findIndex(b=>b.name===n)]].name;
const COL={edge:'fff6d8ff',tone_1:0,tone_2:0,halo_1:null,halo_2:null,core:0};
for(const s of S3.slots){if(COL[s.name]===0)continue;const n='light_'+s.name,o={},rn=k=>'light_'+k,src=S3.skins[0].attachments[s.name]||{};for(const k in src){const m=JSON.parse(JSON.stringify(src[k]));if(m.type==='mesh')for(let p=0,v=m.vertices;p<v.length;){const c=v[p++];for(let i=0;i<c;i++,p+=4)v[p]=map[v[p]];}o[rn(k)]=m;}if(!Object.keys(o).length)continue;A[n]=o;J.slots.push({...s,name:n,bone:nb(s.bone),attachment:s.attachment&&rn(s.attachment),...(COL[s.name]?{color:COL[s.name]}:{})});const T=JSON.parse(JSON.stringify(a3.slots[s.name]||{}));if(T.attachment)T.attachment.forEach(k=>{if(k.name)k.name=rn(k.name);});if(COL[s.name])delete T.rgba;an.slots[n]=T;}
if(a3.bones)for(const b in a3.bones)an.bones[nb(b)]=a3.bones[b];
const ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);},hx=v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0'),G=[],N=20,U=200;
const glow=(n,w,h,C,pos,al)=>{const p=pos(0);B.push({name:n,parent:'fire',x:r4(p[0]*U),y:r4(p[1]*U)});A[n]={[n]:{type:'region',path:'glow',width:64,height:64,scaleX:r4(w/64),scaleY:r4(h/64)}};G.push({name:n,bone:n,attachment:n,blend:'additive',color:C+'00'});an.slots[n]={rgba:[]};an.bones[n]={translate:[]};for(let f=0;f<=N;f++){const time=r4(f/24),q=pos(f-.5);an.slots[n].rgba.push({time,color:C+hx(al(f))});an.bones[n].translate.push({time,x:r4((q[0]-p[0])*U),y:r4((q[1]-p[1])*U)});}};
glow('glow_stream',760,460,'ff5a10',f=>[-2.6+2.9*ss(-.5,3,f),-.35+.2*ss(1,4,f)],f=>.30*ss(-1,1,f)*(1-ss(3,6,f)));
glow('glow_vortex',1250,760,'ff4a0c',f=>[0,-.05],f=>.36*ss(2.2,5,f)*(1-ss(11.5,15.5,f)));
glow('glow_exit',820,460,'ff5a10',f=>[1.3+1.3*ss(10,15,f),.05+.28*ss(10,15,f)],f=>.28*ss(10,12.5,f)*(1-ss(14,17,f)));
J.slots.unshift(...G);for(const o of Object.values(J.skins[0].attachments))for(const a of Object.values(o))if(a.type==='region'&&a.width!==64){a.scaleX=Math.round(a.width/64*1e4)/1e4;a.scaleY=Math.round(a.height/64*1e4)/1e4;a.width=a.height=64;}/* Spine берёт размер из картинки */return J;};
module.exports=v=>{const X=make(v||{}),o={fps:25,un:2400,still:.12,px:.012,colors:['#ff5a08','#ff9612','#ffce2e','#fff4b4'],levels:[.5,.5],glow:.35,tol:.0042,it:1.6,ic:1.4,minA:.0012,halo:[[.06,'20'],[.024,'34']],fps:24,inf:2,seg:.40,it:1.3,ic:1.2},a=B.build(X.vortex2(),{...o,halo:[[.085,'1c'],[.035,'30']],colors:['#f03e08','#ff8a12','#ffce3a','#fff2ae'],tol:.0055,minA:.003}),b=B.build(X.white2(),{...o,halo:[],tol:.0030,minA:.0010});return a&&b?finish(a.json,b.json):{skins:[{attachments:{}}],slots:[]};};

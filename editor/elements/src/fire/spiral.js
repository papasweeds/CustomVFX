'use strict';
/* Огненная спираль: лента вкручивается к центру, на её конце раскрывается розетка, вокруг проносятся два светлых серпа.
   Розетка вертится, пустеет изнутри, обод рвётся на косые дольки. */
const Kit=require('./kit.js'),L=require('./line.js'),{thin,vn,blur}=Kit,ss=L.ss,lerp=(a,b,k)=>a+(b-a)*k,cl=(x,a,b)=>x<a?a:x>b?b:x,N=30,U=1.5,RD=Math.PI/180,TP=2*Math.PI;
const smax=(a,b,k)=>{const h=cl(.5+.5*(a-b)/k,0,1);return b+(a-b)*h+k*h*(1-h);},smin=(a,b,k)=>-smax(-a,-b,k);
const make=P_=>{const exports={},g1=(v,d=1)=>v===undefined?d:v,BAND=g1(P_.band),ARCS=g1(P_.arcs),FAR=g1(P_.far),ROSE=g1(P_.rose),SPIN=g1(P_.spin),KR=g1(P_.rim);
const kv=(K,f)=>{if(f<=K[0][0])return K[0][1];for(let i=0;i<K.length-1;i++)if(f<=K[i+1][0])return lerp(K[i][1],K[i+1][1],(f-K[i][0])/(K[i+1][0]-K[i][0]));return K[K.length-1][1];};
// лента: точки пути из примера
const PP=[[1.42,.70],[1.32,.83],[1.02,1.16],[.42,1.43],[-.28,1.38],[-.80,1.12],[-1.18,.58],[-1.28,.08],[-1.08,-.37],[-.68,-.62],[-.03,-.67],[.47,-.45],[.65,-.07],[.50,.20],[.20,.24],[0,0]],AP=[];
for(let i=0;i<PP.length-1;i++){const o=[PP[Math.max(0,i-1)],PP[i],PP[i+1],PP[Math.min(PP.length-1,i+2)]];for(let k=0;k<8;k++){const t=k/8;AP.push([0,1].map(z=>{const[a,b,c,d]=o.map(p=>p[z]);return .5*(2*b+t*(c-a)+t*t*(2*a-5*b+4*c-d)+t*t*t*(3*b-a-3*c+d));}).concat(i+t));}}AP.push([0,0,15]);for(let z=0;z<110;z++)for(let i=1;i<AP.length-1;i++)for(const c of[0,1])AP[i][c]=.25*AP[i-1][c]+.5*AP[i][c]+.25*AP[i+1][c];
const HD=[[-1,.3],[0,2.4],[1,3.6],[2,5.0],[3,5.8],[4,7.0],[5,8.7],[6,11.2],[7,14],[8,15],[40,15]],TL=[[0,0],[5,.2],[7,1.1],[8,1.8],[10,3.4],[12,5.4],[14,7.6],[16,9.6],[17.5,11],[40,12]],
 RF=[[6.6,0],[7.5,.17],[8.5,.38],[10,.66],[12,.76],[14,.85],[16,.92],[18,.99],[20,1.04],[23,1.09],[30,1.14]].map(q=>[q[0],q[1]*ROSE]),RI=[[12,-.08],[14,.10],[16,.36],[18,.62],[20,.74],[23,.84],[30,.95]];
const spin=f=>SPIN*(.20*(f-7)-.0026*Math.pow(Math.max(0,f-7),2));
// розетка как в примере: толстый обод из серпов внахлёст, пустота с тонкими дугами, маленькая спираль в середине; серпы лежат почти по кругу
// каждая прядь это дуга своего круга с лёгким заходом внутрь, поэтому и целая, и рваная она повторяет закрутку
// [сколько, радиус, половина дуги (рад), полуширина, срок, разброс срока, сдвиг, рождение]
const PT=[];for(const[n,r0,hs,w,d0,d1,ph,b]of[[5,.90,.84,.140,23.5,1.8,0,6.5],[5,1.01,.60,.072,26.0,1.8,.45,8],[4,.76,.95,.058,21.5,1.8,.2,8],[5,.96,.46,.042,27.6,1.4,.3,10],[4,.83,.50,.040,26.4,1.6,.75,11],[4,1.09,.40,.030,27.0,1.5,.9,12],[4,.60,1.05,.074,19.5,2,.5,8.5],[3,.44,1.25,.070,20,1.8,.1,9],[3,.29,1.3,.060,20.5,1.6,.6,9.5]])for(let i=0;i<n;i++)PT.push({a:TP*(i+ph)/n+.13*Math.sin(i*2.7+r0*9),r:r0*(1+(.022+.07*(1-r0))*Math.sin(i*3.9+r0*5)),hs:hs*(1+.22*Math.sin(i*1.9+2)),w:w*BAND*(1+.24*Math.sin(i*2.9+1)),d:d0+d1*Math.sin(i*2.1+r0*7),cu:.115+.10*(1-r0),b,id:i+r0*10,sp:1+.45*(1-r0)});
const petals=f=>PT.map(p=>{const k=ss(p.b,p.b+3.5,f),o=ss(p.d-8.5,p.d+.6,f);return{a:p.a+spin(f)*p.sp+.10*o,r:p.r,hs:p.hs*lerp(.55,1,k)*(1-.25*o),w:p.w*k*(1-Math.pow(o,1.5))*1.3-.010*o,cu:p.cu,o,id:p.id};});
// спираль в середине: два тонких завитка, рвутся на штрихи
const eye=(x,y,f,Rf)=>{const g=ss(8.5,11.5,f),o=ss(15.5,23.5,f);if(g<=0||o>=1)return-1;const r=Math.hypot(x,y)/Rf*lerp(.86,1,ss(9,16,f));if(r>.42)return-1;const q=Math.atan2(y,x)-spin(f)*1.5;let m=-1;for(let k=0;k<2;k++){let a=q-k*Math.PI-4.6*Math.pow(r/.33,.8)*.9;a-=TP*Math.round(a/TP);const w=.034*g*(1-Math.pow(cl(r/.36,0,1),4))*(1-o)-o*.030*(.5+.5*Math.sin(r*46+k*2));m=Math.max(m,w-Math.abs(a)*Math.max(r,.03)*.42);}return Math.max(m,.055*g*(1-ss(11,18,f))-r);};
// догорание: дуга рвётся поперёк на две-три короткие дуги, каждая ссыхается к своей голове по тому же кругу
const petal=(P,r,q)=>{let m=-1;for(const p of P){if(p.w<=0)continue;let a=q-p.a;a-=TP*Math.round(a/TP);const s=a/p.hs;if(s<-1.12||s>1.12)continue;const u=cl(s,-1,1),t=(u+1)/2,sh=Math.pow(t,.9)*Math.pow(1-t,.45)*1.62*(1+.20*Math.sin(t*17+p.id*2.3)*(1-t)),n=1.5+(p.id*7%1.5),cut=.5+.5*Math.cos(TP*(t*n+p.id*.37)),w=p.w*sh-ss(.12,.75,p.o)*cut*p.w*1.15-p.o*.004,v=w-Math.abs(r-p.r*(1-p.cu*a))-Math.max(0,Math.abs(s)-1)*.2;if(v>m)m=v;}return m;};
const fld=(x0,y0,f)=>{const X=x0/U,Y=y0/U,wq=lerp(.030,.010,ss(8,12,f)),x=X+wq*vn(X*2.6,Y*2.6-f*.05,401),y=Y+wq*vn(X*2.6+4,Y*2.6,402);let b=-2;
 const hd=kv(HD,f),tl=kv(TL,f);
 if(f<18&&hd>tl){let bd=9,bu=0,bs=1;for(let i=0;i<AP.length-1;i++){const a=AP[i],c=AP[i+1];if(a[2]>hd+.3)break;const dx=c[0]-a[0],dy=c[1]-a[1],t=cl(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1),ex=x-a[0]-dx*t,ey=y-a[1]-dy*t,d=Math.hypot(ex,ey);if(d<bd){bd=d;bu=lerp(a[2],c[2],t);bs=Math.sign(dx*ey-dy*ex);}}
  const z=(bu-tl)/(hd-tl),w=.122*BAND*Math.pow(Math.sin(Math.PI*Math.pow(cl(z,0,1),.95)),.62)*(.86+.26*Math.sin(bu*1.7+.6)+.20*Math.sin(bu*4.3-f*.6))*lerp(.75,1.1,ss(0,7,f)),old=ss(5,14,f);
  // рваный внутренний край: косые зубчики летят против хода
  const sw=((bu*1.15-f*.10)%1+1)%1,tooth=.040*Math.pow(sw,2.2)*(1-ss(.90,1,sw))*ss(2,5,f);
  let v=w+(bs>0?tooth:0)-bd-old*(.030+.050*(.5+.5*vn(X*3.4,Y*3.4,403)));if(z>1)v=Math.min(v,.04-(bu-hd)*.1-bd);b=v;}
 const Rf=kv(RF,f);if(Rf>0){const r=Math.hypot(x,y),q=Math.atan2(y,x),P=petals(f),pv=petal(P,r/Rf,q)*Rf,ri=0;
  // подложка держит лепестки вместе, пока розетка не опустела
  let v=Rf*(.88+.025*Math.sin(q*6-spin(f)*6))-r;v=Math.min(v,.20);v-=ss(8.6,13.5,f)*(.37+.20*Math.sin(3*q-3*spin(f)*1.2+9.5*r/Rf)+.05*vn(X*4,Y*4,404))+ss(16,23,f)*.12;v-=ss(17.5,23,f)*.5;v=smax(v,pv,.02*(1-ss(12,16,f))+.003);v=Math.max(v,eye(x,y,f,Rf)*Rf);
  b=smax(b,v,.05*(1-ss(10,14,f))+.004);}
 return b*U;};
const kit=()=>Kit.kit(N/24,{ext:[-2.5,-2.4,2.6,2.6].map(v=>Math.round(v*Math.max(1,(1.02*FAR+.02*ARCS)*(FAR===1&&ARCS<=1?.9:1),1+(ROSE*(1+.05*(BAND-1))-1)*.9)*100)/100),K:20,up:u=>u<.45?2:1.2,tup:2,dn:u=>1.4,fl:[0,0],hot:()=>1,gmin:.08,anchors:[[0,0]],grips:[['center',0,0],['rim_right',1.3,0],['rim_top',0,1.3],['rim_left',-1.3,0],['rim_bottom',0,-1.3]]});
exports.spiral3=()=>{const K=kit();K.m.push(K.TR(()=>[0,0,-.02,0,0,0,0]));const D=K.fin();
 D.solid=(A,g,t)=>{const f=t/K.T*N,W=g.nx,H=g.ny;for(let j=0;j<H;j++)for(let i=0;i<W;i++)A[j*W+i]=Math.max(-.3,fld(g.x+(i+.5)*g.px,g.y+(j+.5)*g.px,f));A.set(blur(A,W,H,1));thin(A,g,lerp(.009,.022,ss(19,25,f)));};
 D.paint=(A,g,t,n)=>{const f=t/K.T*N,W=g.nx,H=g.ny,M=new Uint8Array(W*H);for(let k=0;k<M.length;k++)M[k]=A[k]>0;const d=blur(L.edt(M,W,H,g.px),W,H,1),F=[0,1,2,3].map(()=>new Float32Array(W*H).fill(-1)),Rf=kv(RF,f),dk=ss(11,15,f),cool=ss(18,26,f),P=petals(f);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;if(A[k]<=0)continue;const x=(g.x+(i+.5)*g.px)/U,y=(g.y+(j+.5)*g.px)/U,r=Math.hypot(x,y),q=Math.atan2(y,x)-spin(f)-.55*r/Math.max(.2,Rf);let s1=9,s2=9;
   if(r<Rf*1.15&&f>7){const wq=lerp(.030,.010,ss(8,12,f)),X=x+wq*vn(x*2.6,y*2.6-f*.05,401),Y=y+wq*vn(x*2.6+4,y*2.6,402),v=petal(P,Math.hypot(X,Y)/Rf,Math.atan2(Y,X))*Rf*U,far=ss(1.0,1.15,r/Rf);const ey=eye(X,Y,f,Rf)*Rf*U;s1=Math.max(v-KR*lerp(.045,.058,dk)-.035*cool,ey-.022)+far*9;s2=Math.max(v-KR*lerp(.105,.130,dk)-.06*cool,ey-.040)+far*9;}
   const n1=.022*vn(x*3.2,y*3.2,412);F[0][k]=A[k];F[1][k]=Math.min(A[k]-.012,s1<8?Math.max(s1+KR*lerp(.026,.034,dk)+.022*cool,d[k]-.085-.10*ss(9,13,f)):d[k]-.036*KR);F[2][k]=Math.min(F[1][k]-.012,s1<8?Math.max(s1,-.05,d[k]-.12-.5*ss(8.5,12,f)):d[k]-.072*KR-n1);F[3][k]=Math.min(F[2][k]-.012,s2<8?Math.max(s2,d[k]-.21-.5*ss(8,11,f)):d[k]-.120*KR-n1);}
  for(const z of[1,2,3])for(let k=0;k<A.length;k++)if(F[z][k]>F[z-1][k]-.004)F[z][k]=F[z-1][k]-.004;return F;};
 D.limit={raw:1};return D;};
/* два светлых серпа напротив друг друга */
const CA=[[9,60],[10,90],[11,122],[12,143],[14,170],[16,196],[18,212],[20,222],[23,232]],CS=[[9,16],[10,36],[11,56],[12,66],[14,66],[16,60],[18,54],[23,50]],CW=[[9,.02],[10,.17],[11,.25],[12,.27],[14,.25],[16,.19],[18,.135],[20,.14],[23,.12]];
// светлый серп это пучок прядей: главная гаснет первой, от неё остаются косые штрихи: сдвиг, ширина, длина, место, срок, наклон
const STR=[[0,.95,1,0,17.6,0],[.080,.50,.62,-.30,19.6,.03],[-.075,.46,.60,.34,19,.03],[.13,.28,.30,.42,20.2,.03],[.02,.28,.30,.78,21,.03],[.10,.24,.26,-.80,20.2,.03]];
exports.arcs3=()=>{const K=kit();K.m.push(K.TR(()=>[0,0,-.02,0,0,0,0]));const D=K.fin();
 D.solid=(A,g,t)=>{const f=t/K.T*N,W=g.nx,H=g.ny;A.fill(-.3);if(f<9||f>23.5)return;const c=kv(CA,f)*RD,hs=kv(CS,f)*RD,w0=kv(CW,f)*1.12*ARCS;if(!(ARCS>0))return;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const X=(g.x+(i+.5)*g.px)/U,Y=(g.y+(j+.5)*g.px)/U,r=Math.hypot(X,Y);if(r<FAR-.4||r>FAR+.95)continue;const q=Math.atan2(Y,X);let b=-1;for(const o of[0,Math.PI]){let a0=q-c-o;a0-=TP*Math.round(a0/TP);for(const[dr,w1,h1,da,d,sl]of STR){const e=ss(d-6,d+.5,f),a=a0-da*hs,s=a/(hs*h1*(1-.35*e));if(Math.abs(s)>1.05)continue;const u=cl(s,-1,1),w=w0*w1*.5*Math.pow(1-u*u,1.05)*(1+.25*u)*(1-e)-.010*e,rc=1.40*FAR+dr+.035*(1-u*u)+sl*a;b=Math.max(b,w-Math.abs(r-rc));}}A[j*W+i]=Math.max(-.3,b*U);}A.set(blur(A,W,H,1));thin(A,g,.008);};
 D.paint=(A,g,t,n)=>{const W=g.nx,H=g.ny,M=new Uint8Array(W*H);for(let k=0;k<M.length;k++)M[k]=A[k]>0;const d=blur(L.edt(M,W,H,g.px),W,H,1),F=[0,1,2,3].map(()=>new Float32Array(W*H).fill(-1));for(let k=0;k<A.length;k++)if(A[k]>0){F[0][k]=A[k];F[1][k]=Math.min(A[k]-.010,d[k]-.036*KR);F[2][k]=Math.min(F[1][k]-.010,d[k]-.060*KR);}return F;};
 D.limit={raw:1};return D;};
exports.kv=kv;exports.RF=RF;exports.CA=CA;exports.CW=CW;exports.HD=HD;exports.PP=PP;exports.U=U;exports.N=N;

exports.ARCS=ARCS;exports.FAR=FAR;
return exports;};
const B=require('./brig.js'),finish=(J,S3,X)=>{const{kv,RF,CA,HD,PP,U,N,ARCS,FAR}=X;const r4=x=>Math.round(x*1e4)/1e4;const A=J.skins[0].attachments,an=J.animations.play||Object.values(J.animations)[0],a3=S3.animations.play||Object.values(S3.animations)[0],B=J.bones;
const kill=Q=>{const old=Q.slots.filter(s=>/^glow_/.test(s.name)).map(s=>s.name),a=Object.values(Q.animations)[0];Q.slots=Q.slots.filter(s=>!old.includes(s.name));for(const n of old){delete Q.skins[0].attachments[n];delete a.slots[n];delete a.bones[n];}const gone=Q.bones.map((b,i)=>old.includes(b.name)?i:-1).filter(i=>i>=0);if(gone.some(i=>i<Q.bones.length-gone.length))throw'кости сияния не в конце';Q.bones.splice(Q.bones.length-gone.length,gone.length);};
kill(J);kill(S3);
const map=S3.bones.map(b=>{const n=/^(root|fire)$/.test(b.name)?b.name:'crescent_'+b.name;let k=B.findIndex(x=>x.name===n);if(k<0){B.push({...b,name:n});k=B.length-1;}return k;}),nb=n=>B[map[S3.bones.findIndex(b=>b.name===n)]].name;
const COL={edge:'ff7a14ff',tone_1:'ffd27aff',tone_2:'fff8dcff',halo_1:null,halo_2:null,core:0};
for(const s of S3.slots){if(COL[s.name]===0)continue;const n='crescent_'+s.name,o={},rn=k=>'crescent_'+k,src=S3.skins[0].attachments[s.name]||{};for(const k in src){const m=JSON.parse(JSON.stringify(src[k]));if(m.type==='mesh')for(let p=0,v=m.vertices;p<v.length;){const c=v[p++];for(let i=0;i<c;i++,p+=4)v[p]=map[v[p]];}o[rn(k)]=m;}if(!Object.keys(o).length)continue;A[n]=o;J.slots.push({...s,name:n,bone:nb(s.bone),attachment:s.attachment&&rn(s.attachment),...(COL[s.name]?{color:COL[s.name]}:{})});const T=JSON.parse(JSON.stringify(a3.slots[s.name]||{}));if(T.attachment)T.attachment.forEach(k=>{if(k.name)k.name=rn(k.name);});if(COL[s.name])delete T.rgba;an.slots[n]=T;}
if(a3.bones)for(const b in a3.bones)an.bones[nb(b)]=a3.bones[b];
const ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);},hx=v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0'),G=[];
const glow=(n,size,C,pos,al,sc)=>{const p=pos(0);B.push({name:n,parent:'fire',x:r4(p[0]),y:r4(p[1])});A[n]={[n]:{type:'region',path:'glow',width:size,height:size}};G.push({name:n,bone:n,attachment:n,blend:'additive',color:C+'00'});an.slots[n]={rgba:[]};an.bones[n]={translate:[],scale:[]};for(let f=0;f<=N;f++){const time=r4(f/24),q=pos(f-.5),s=r4(sc(f));an.slots[n].rgba.push({time,color:C+hx(al(f))});an.bones[n].translate.push({time,x:r4(q[0]-p[0]),y:r4(q[1]-p[1])});an.bones[n].scale.push({time,x:s,y:s});}};
const u2=U*200,pp=h=>{h=Math.max(0,Math.min(14.99,h));const i=Math.floor(h),t=h-i;return[0,1].map(z=>(PP[i][z]*(1-t)+PP[i+1][z]*t)*u2);};
glow('glow_ribbon',620,'ff6a10',f=>pp(kv(HD,f)-1.5),f=>.12*ss(-1,1,f)*(1-ss(7,10,f)),f=>1);
glow('glow_center',1000,'ff7a14',f=>[0,0],f=>.34*ss(6,10,f)*(1-ss(13,22,f)),f=>.35+.75*kv(RF,f)+.03*Math.sin(f*1.9));
if(ARCS>0)for(const[n,o]of[['glow_crescent_1',0],['glow_crescent_2',180]])glow(n,900,'ff7a2c',f=>{const a=(kv(CA,f)+o)*Math.PI/180;return[Math.cos(a)*1.38*FAR*u2,Math.sin(a)*1.38*FAR*u2];},f=>.09*Math.min(1.5,ARCS)*ss(9,11,f)*(1-ss(14,21,f)),f=>1);
Object.assign(an.slots.edge,{rgba:[[0,'ff4a0cff'],[14,'ff3a08ff'],[26,'d82408ff']].map(([f,c])=>({time:r4(f/24),color:c}))});Object.assign(an.slots.tone_1,{rgba:[[0,'ff9612ff'],[15,'ff9612ff'],[26,'ff5a10ff']].map(([f,c])=>({time:r4(f/24),color:c}))});
J.slots.unshift(...G);for(const o of Object.values(J.skins[0].attachments))for(const a of Object.values(o))if(a.type==='region'&&a.width!==64){a.scaleX=Math.round(a.width/64*1e4)/1e4;a.scaleY=Math.round(a.height/64*1e4)/1e4;a.width=a.height=64;}/* Spine берёт размер из картинки */return J;};
module.exports=v=>{const X=make(v||{}),o={fps:25,un:2400,still:.12,px:.012,colors:['#ff5a08','#ff9612','#ffce2e','#fff4b4'],levels:[.5,.5],glow:.35,tol:.0042,it:1.6,ic:1.4,minA:.0012,halo:[[.06,'20'],[.024,'34']],fps:24,inf:2,seg:.45,it:1.3,ic:1.2,px:.011,halo:[[.085,'1c'],[.035,'30']],tol:.0055,minA:.0018},a=B.build(X.spiral3(),o),b=B.build(X.arcs3(),o);return a&&b?finish(a.json,b.json,X):{skins:[{attachments:{}}],slots:[]};};

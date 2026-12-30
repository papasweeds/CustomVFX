'use strict';
const make=(P_)=>{const exports={};
/* Огненный разрез, новое пламя: тело из пузырей, между ними светлая перепонка с вогнутыми углами.
   Движение (угол клинка по кадрам) взято из sla3.js без изменений. */
const L=require('./line.js'),{kit,thin,vn,blur}=require('./kit.js'),ss=L.ss,lerp=(a,b,k)=>a+(b-a)*k,cl=(x,a,b)=>x<a?a:x>b?b:x,R=2.5,RAD=Math.max(.6,Math.min(2.2,+(P_.radius||1))),TK=Math.min(Math.sqrt(RAD)*(P_.thick||1),RAD*1.3),KR=P_.rim||1,TAIL=P_.tail||1,SMEAR=P_.smear===undefined?1:P_.smear,F0=28,N=41,RD=Math.PI/180,TP=2*Math.PI;
// угол клинка по кадрам примера
const HK=[[39.5,90],[41,92],[42,122],[43,154],[44,203],[45,258],[46,326],[47,374],[48,400],[49,421],[50,437],[51,446],[52.5,450]];
const H=f_=>{const f=f_-.6;if(f<=HK[0][0])return 90*RD;for(let i=0;i<HK.length-1;i++){const[a,x]=HK[i],[b,y]=HK[i+1];if(f<=b){const sl=j=>{if(j<=0||j>=HK.length-1)return 0;const p=(HK[j][1]-HK[j-1][1])/(HK[j][0]-HK[j-1][0]),q=(HK[j+1][1]-HK[j][1])/(HK[j+1][0]-HK[j][0]);return 2*p*q/(p+q);},h=b-a,t=(f-a)/h,t2=t*t,t3=t2*t;return RD*((2*t3-3*t2+1)*x+(t3-2*t2+t)*h*sl(i)+(-2*t3+3*t2)*y+(t3-t2)*h*sl(i+1));}}return 450*RD;};
const TB=[];for(let f=40.1;f<=53.1;f+=.05)TB.push([H(f),f]);
const laid=a=>{let i=0,j=TB.length-1;while(j-i>1){const m=(i+j)>>1;TB[m][0]<a?i=m:j=m;}return TB[i][1]+(TB[j][1]-TB[i][1])*cl((a-TB[i][0])/(TB[j][0]-TB[i][0]||1),0,1);};
// радиус окружности: RAD растягивает дугу, толщина пламени растёт медленнее (TK), r01 переводит расстояние от центра в доли прежнего радиуса
const r01=r=>1-(RAD-r)/TK;
const smax=(a,b,k)=>{const h=cl(.5+.5*(a-b)/k,0,1);return b+(a-b)*h+k*h*(1-h);},smin=(a,b,k)=>-smax(-a,-b,k),hs=n=>{const s=Math.sin(n*127.1+3.3)*43758.5453;return s-Math.floor(s);};
const kv=(T,x)=>{if(x<=T[0][0])return T[0][1];for(let i=0;i<T.length-1;i++)if(x<=T[i+1][0])return lerp(T[i][1],T[i+1][1],(x-T[i][0])/(T[i+1][0]-T[i][0]));return T[T.length-1][1];};
// толщина хвоста по возрасту (в долях радиуса) и внутренний край у головы по отставанию
const TH=[[0,.50],[1,.44],[2,.32],[3,.20],[4,.125],[5,.10],[7,.08],[9,.055],[12,.02],[14,-.03]],RI=[[0,.05],[.15,.10],[.35,.24],[.6,.41],[.9,.51],[1.4,.55]];
const S_=f=>({f,h:H(f),mv:ss(40.2,42,f)*(1-ss(49.3,51.5,f)),g:ss(F0-.5,F0+5,f),out:ss(55.5,65.5,f)*.75+1.6*Math.max(0,(f-61)/6)});
// пузыри клинка: рождаются у корня то слева, то справа, едут вверх, растут и сдуваются у кончика
const BB=[];for(let i=-3;i<9;i++)BB.push([F0+i*5.6+1,i%2?1:-1,.85+.3*hs(i+40)]);
const bub=f=>BB.map(([b,sd,z])=>{const t=(f-b)/15;if(t<=0||t>=1)return null;const a=.24+.70*Math.pow(t,.9),k=ss(0,.72,t)*(1-ss(.86,1,t));return[a,sd*(.035+.085*k),(.060+.110*k)*z*ss(0,.12,t)*(1-ss(.88,1,t))];}).filter(Boolean);
const cen=(f,a,mv)=>.050*Math.sin(a*5.2-f*.36)*ss(.2,.9,a)*(1-mv);
const blade=(S,B,a,c,y0)=>{const{f,g,out,mv}=S,b0=c-cen(f,a,mv),u=cl((a-.05)/.95,0,1),w=(.135*Math.pow(Math.sin(Math.PI*Math.pow(u,.74)),.85)*(1+.16*Math.sin(a*13-f*.75+(b0>0?2:0))*(1-mv)))*lerp(.45,1,g);let v=Math.min(w-Math.abs(b0),(a-.04)*.7,(1.02-.24*mv-a+.5*b0*Math.sin(f*.4))*.6);
 if(mv<1)for(const[ca,cc,r]of B){const rr=(r+.024)*lerp(.4,1,g)-.12*mv;v=smax(v,rr-Math.hypot((a-ca)*.80,b0-cc),.05*(1-mv)+.004);}
 // язычок у макушки отгибается и тает
 return v;};
const wedge=(S,x,y)=>{const{f,h}=S;if(f<40.4||f>63)return-1;const rr=Math.hypot(x,y),r=r01(rr);let q=Math.atan2(y,x),b=-1;while(q<84*RD)q+=TP;for(;q<=h+.25;q+=TP){const u=h-q,qd=q/RD,slow=ss(175,215,qd),age=Math.max(0,f-laid(Math.max(q,90.5*RD)))*lerp(1.9,1,slow);
  let th=kv(TH,age/TAIL);th*=lerp(.45,1,ss(92,150,qd))*lerp(.62,1,ss(182,222,qd)*1+(1-ss(150,178,qd))*.4);
  // хвост рвётся на чёрточки: ширина гуляет вдоль дуги, где тонко, там разрыв
  const br=.5+.5*vn(q*1.9,3.1,501),b2=.5+.5*vn(q*5.2,1.7,502);th+=ss(2.5,5,age)*(.15*(b2-.56)+.07*(br-.5));th-=ss(1.4,3,age)*.30*Math.exp(-Math.pow((qd-190)/6,2));th-=ss(2.5,4.5,age)*.10*Math.exp(-Math.pow((qd-203)/5,2));
  th-=.09*ss(54.5,62.5,f)*(.55+.45*br);if(th<-.05)continue;const ro=1.0-.17*Math.exp(-Math.pow(Math.max(0,u)/.20,1.3))+.012*vn(q*2.2-f*.15,2,503)+.004*age;
  // внутренний край: у головы сходит к корню клинка, дальше держит толщину, со сколами
  const lob=.045*vn(q*3.4-h*.35,7,504)*ss(.25,.7,u),ri=Math.min(ro,lerp(kv(RI,u),ro-th,Math.max(ss(.30,.95,u),ss(1.0,3.2,f-laid(Math.max(q,90.5*RD))),ss(48.5,51,f))))+lob*ss(.05,.25,th);
  const m=(ro+ri)/2,w=(ro-ri)/2,cv=.085*Math.sin(cl((r-.05)/.95,0,1)*Math.PI);
  let v=Math.min(w-Math.abs(r-m),(u+cv)*Math.max(rr/TK,.12)*.9);
  // клочья, отставшие внутрь
  for(const[qa,rr,ql,d]of[[262,.60,9,9],[318,.50,8,8],[385,.62,8,7],[282,1.06,11,8]]){const e=f-laid(qa*RD);if(e<1.2||e>d)continue;const s=(qd-qa+e*.6)/ql;if(Math.abs(s)<1)v=Math.max(v,.030*Math.sin(Math.PI*(e-1.2)/(d-1.2))*(1-s*s)*(1+.6*s)-Math.abs(r-rr-.02*s*s));}
  b=Math.max(b,v);}return b;};
const warp=(x,y,f)=>{const X=x/TK*3.4,Y=y/TK*3.4;return[x+.020*TK*vn(X,Y-f*.14,511),y+.020*TK*vn(X+5,Y-f*.14,512)];};
const fld=(S,B,x0,y0)=>{const{f,h,mv,out}=S,[x,y]=warp(x0,y0,f),a=r01(x*Math.cos(h)+y*Math.sin(h)),c=(-x*Math.sin(h)+y*Math.cos(h))/TK;let b=blade(S,B,a,c);if(out>0)b-=out*(.045+.30*(.5+.5*vn(x0/TK*5.5,(y0-RAD)/TK*4.2+4.2-f*.06,513)));b=smax(b,wedge(S,x,y),.03);return b;};
// светлая перепонка: глубина от края минус пузыри; e глубина точки
const web=(S,B,x0,y0,e)=>{const{f,h,mv}=S,x=x0+.035*TK*vn(x0/TK*2.6,y0/TK*2.6-f*.1,521),y=y0+.035*TK*vn(x0/TK*2.6+5,y0/TK*2.6-f*.1,522),a=r01(x*Math.cos(h)+y*Math.sin(h)),c0=(-x*Math.sin(h)+y*Math.cos(h))/TK,b0=c0-cen(f,a,mv),bl=blade(S,B,a,c0),wd=wedge(S,x0,y0);
 let vb=9;const mx=mv<.75?ss(-.05,.05,bl-wd):0;if(mx>0){let v=e-.036-.02*ss(.75,1,a);for(const[ca,cc,r]of B)v=Math.min(v,Math.hypot((a-ca)*.80,b0-cc)-r+.012);vb=v-.03*Math.pow(cl(.5+.5*vn(a*5-f*.25,b0*6,523),0,1),2);if(mx>=1)return vb;}
 const R0=Math.hypot(x,y),r=r01(R0);let q=Math.atan2(y,x);while(q<84*RD)q+=TP;while(q+TP<=h+.25)q+=TP;const u=h-q,qd=q/RD,G=(x,c,w)=>Math.exp(-Math.pow((x-c)/w,2)),Y=Math.max(u<.16?1:G(u,.20,.30),.95*G(u,.92,.24),.75*G(qd,224,9),.7*G(qd,296,12),.6*G(qd,165,10));const old=ss(2.6,4,f-laid(cl(q,90.5*RD,h)));let v=e-.030+.010*old-.11*(1-Math.max(Y,old*.80));
 const uu=u+(f-46)*.07;for(const[pu,pr,pR]of[[-.02,1.04,.285],[.60,1.02,.300],[.56,.40,.285],[1.22,.98,.28],[1.10,.46,.26],[1.70,.52,.26],[-.06,.42,.10],[1.90,1.03,.26]])v=Math.min(v,Math.hypot((uu-pu)*Math.max(r,.3),r-pr)-pR);return mx>0?lerp(v,vb,mx):v;};
exports.slash4=()=>{const E=1.35*R*lerp(TK,RAD,.8),K=kit(N/24,{ext:[-E,-E,E,E],K:16,up:u=>1.6,tup:3,dn:u=>3,fl:[0,0],hot:()=>1,gmin:.08,anchors:[[0,1.7],[-1.7,0],[0,-1.7],[1.7,0]].map(p=>p.map(v=>v*RAD)),grips:[['center',0,0],['blade',0,1.4],['arc_left',-2,0],['arc_bottom',0,-2],['arc_right',2,0]].map(([n,x,y])=>[n,x*RAD,y*RAD]),gs:.8});
 K.m.push(K.TR(()=>[0,0,-.02,0,0,0,0]));const D=K.fin();
 D.solid=(A,g,t)=>{const f=F0+t/K.T*N,S=S_(f),B=bub(f),W=g.nx,Q=g.ny;A.fill(-.3);if(t<=0||f>68.4)return;for(let j=0;j<Q;j++)for(let i=0;i<W;i++){const X=(g.x+(i+.5)*g.px)/R,Y=(g.y+(j+.5)*g.px)/R;if(X*X+Y*Y>1.5*RAD*RAD)continue;A[j*W+i]=Math.max(-.3,fld(S,B,X,Y)*R*TK);}A.set(blur(A,W,Q,1));thin(A,g,.014);};
 D.paint=(A,g,t,n)=>{const f=F0+t/K.T*N,S=S_(f),B=bub(f),W=g.nx,Q=g.ny,M=new Uint8Array(W*Q);for(let k=0;k<M.length;k++)M[k]=A[k]>0;const d=blur(L.edt(M,W,Q,g.px),W,Q,1),F=[0,1,2,3].map(()=>new Float32Array(W*Q).fill(-1)),cool=ss(58,67,f);
  for(let j=0;j<Q;j++)for(let i=0;i<W;i++){const k=j*W+i;if(A[k]<=0)continue;const X=(g.x+(i+.5)*g.px)/R,Y=(g.y+(j+.5)*g.px)/R,e=d[k]/R/TK/KR,w=web(S,B,X,Y,e)-.05*cool;
   F[0][k]=A[k];F[1][k]=Math.min(A[k]-.012,Math.min(e-.020,w+.022+.02*vn(X*4/TK,Y*4/TK,531))*R*TK);F[2][k]=Math.min(F[1][k]-.012,Math.min(e-.030,w)*R*TK);F[3][k]=Math.min(F[2][k]-.012,Math.min(e-.055,w-.028)*R*TK);}
  return F;};
 D.limit={raw:1};return D;};
Object.assign(exports,{H,laid,F0,N,RAD,TK,SMEAR});

return exports;};
const B=require('./brig.js'),finish=(J,X)=>{const{H,laid,F0,N,RAD,TK,SMEAR}=X,an=Object.values(J.animations)[0],r4=x=>Math.round(x*1e4)/1e4,R=500,RD=Math.PI/180,ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
const old=J.slots.filter(s=>/^glow_/.test(s.name)).map(s=>s.name);J.slots=J.slots.filter(s=>!old.includes(s.name));J.bones=J.bones.filter(b=>!old.includes(b.name));for(const n of old){delete J.skins[0].attachments[n];delete an.slots[n];delete an.bones[n];}
const T=d=>r4(d/24),hx=v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0'),C='ff3c08',S=[],T0=d=>r4(d/24);
const add=(n,p,size,pos,al,sc)=>{J.bones.push({name:n,parent:'fire',x:r4(p[0]),y:r4(p[1])});J.skins[0].attachments[n]={[n]:{type:'region',path:'glow',width:r4(size),height:r4(size)}};S.push({name:n,bone:n,attachment:n,blend:'additive',color:C+'00'});an.slots[n]={rgba:[]};const B=an.bones[n]={};if(pos)B.translate=[];B.scale=[];for(let d=0;d<=N;d++){const f=F0+d;an.slots[n].rgba.push({time:T(d),color:C+hx(al(f-.4))});if(pos){const q=pos(f-.6);B.translate.push({time:T(d),x:r4(q[0]-p[0]),y:r4(q[1]-p[1])});}const s=r4(sc(f));B.scale.push({time:T(d),x:s,y:s});}};
const rr=r=>RAD-(1-r)*TK,at=(a,r)=>[R*rr(r)*Math.cos(a),R*rr(r)*Math.sin(a)];
add('glow_blade',at(90*RD,.6),760*TK,f=>at(H(f),.6),f=>.30*ss(F0,F0+5,f)*(1-ss(57,67,f)),f=>(.55+.45*ss(F0,F0+5,f)+.05*Math.sin(f*1.7))*(1-.4*ss(56,68,f)));
[215,275,335,395].forEach((q,i)=>add('glow_arc_'+(i+1),at(q*RD,.86),700*TK,null,f=>{const a=f-laid(q*RD);return a<0?0:.24*ss(-.5,1,a)*(1-ss(i?2:1,i?8:4,a));},f=>1));
// смаз движения: два прошлых силуэта полупрозрачным следом и мягкие штрихи вдоль дуги
const A=J.skins[0].attachments,ed=an.slots.edge.attachment,gh=[];
if(SMEAR>0)[[1,'ff2c08','70'],[2,'e01c06','2a']].forEach(([k,c,al])=>{const n='smear_'+k,o={},T=[{time:0,name:null}];for(let d=13;d<=24;d++){let nm=null;for(const z of ed)if(z.time<=T0(d-k)+1e-4)nm=z.name;if(!nm)continue;const q=nm.replace('edge',n);o[q]=JSON.parse(JSON.stringify(A.edge[nm]));T.push({time:T0(d),name:q});}T.push({time:T0(25),name:null});A[n]=o;gh.push({name:n,bone:J.slots.find(s=>s.name==='edge').bone,color:c+hx(parseInt(al,16)/255*SMEAR)});an.slots[n]={attachment:T};});
const bi=J.bones.findIndex(b=>b.name==='fire'),U=R,strip=(h0,h1,r0,r1)=>{const n=Math.max(4,Math.ceil(Math.abs(h1-h0)/.16)),V=[],uv=[],tr=[],m=2*(n+1);for(const s of[0,1])for(let i=0;i<=n;i++){const k=s?n-i:i,a=h0+(h1-h0)*k/n,r=rr(s?r1:r0);V.push(1,bi,r4(Math.cos(a)*r*U),r4(Math.sin(a)*r*U),1);uv.push(r4(.18+.80*k/n),s?1:0);}for(let i=0;i<n;i++){const a=i,b=i+1,c=m-2-i,d=m-1-i;tr.push(a,b,c,a,c,d);}const e=[];for(let i=0;i<m;i++)e.push(i*2,((i+1)%m)*2);
 // обход против часовой стрелки
 const P=i=>[V[i*5+2],V[i*5+3]],[x,y,z]=[P(tr[0]),P(tr[1]),P(tr[2])];if((y[0]-x[0])*(z[1]-x[1])-(y[1]-x[1])*(z[0]-x[0])<0)for(let i=0;i<tr.length;i+=3)[tr[i+1],tr[i+2]]=[tr[i+2],tr[i+1]];
 return{type:'mesh',path:'glow',uvs:uv,triangles:tr,vertices:V,hull:m,edges:e,width:64,height:64};};
const fr=[];[['streak_wide',.20,1.12,1.35,'ff3a0c',1,0],['streak_a',.40,.54,1.15,'ff9a30',.68,1],['streak_b',.62,.74,1.5,'ffc060',.68,1],['streak_c',.85,.96,1.3,'ff9a30',.68,1]].forEach(([n,r0,r1,ln,c,al,top],z)=>{const o={},T=[{time:0,name:null}],C2=[];for(let d=13;SMEAR>0&&d<=24;d++){const f=F0+d-.4,v=H(f)-H(f-1.5);if(v<.25)continue;const q=n+'_'+String(d).padStart(2,'0');o[q]=strip(H(f)+(top?-.10-.12*((d*7+z*3)%4)/4:.10),H(f)-v*ln-.15,r0,r1);T.push({time:T0(d),name:q});C2.push({time:T0(d),color:c+hx(al*SMEAR*Math.min(1,v/1.3)),curve:'stepped'});}if(!Object.keys(o).length)return;T.push({time:T0(25),name:null});A[n]=o;(top?fr:S).push({name:n,bone:'fire',blend:'additive',color:c+'ff'});an.slots[n]={attachment:T,rgba:C2};});
J.slots.unshift(...S,...gh);J.slots.push(...fr);for(const o of Object.values(J.skins[0].attachments))for(const a of Object.values(o))if(a.type==='region'&&a.width!==64){a.scaleX=Math.round(a.width/64*1e4)/1e4;a.scaleY=Math.round(a.height/64*1e4)/1e4;a.width=a.height=64;}/* Spine берёт размер из картинки */return J;};
module.exports=v=>{const X=make(v),r=B.build(X.slash4(),{fps:25,un:2400,still:.12,px:.012,colors:['#ff5a08','#ff9612','#ffce2e','#fff4b4'],levels:[.5,.5],glow:.35,tol:.0042,it:1.6,ic:1.4,minA:.0012,halo:[[.06,'20'],[.024,'34']],fps:24,inf:3,seg:.22,it:1.15,ic:1,px:.014*Math.max(1,Math.pow(X.RAD,.8)),colors:['#e0220a','#ff5a0e','#ffc42e','#fff2a4'],halo:[[.10,'18'],[.04,'2a']],tol:.003,minA:.003});return r?finish(r.json,X):{skins:[{attachments:{}}],slots:[]};};

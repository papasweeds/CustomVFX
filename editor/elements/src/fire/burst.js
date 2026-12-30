'use strict';
/* Круговая огненная вспышка, как в fire-procedural/v49: огонь (рукава, которые режет воздух), дым, диск, молния и искры.
   len длина рукавов, band толщина, bite как глубоко режет воздух, melt быстрота выгорания, disc огонь в центре, smoke дым, bolt молния */
const L=require('./line.js'),{kit,thin,vn,blur}=require('./kit.js'),B=require('./brig.js');
const fire=P_=>{const exports={},at=(k,d=1)=>P_[k]===undefined?d:+P_[k],LEN=at('len'),BAND=at('band'),BITE=.55+.45*at('bite'),MELT=at('melt'),KR=at('rim');
/* Круговая вспышка: рукав это толстая лента по дуге, которую воздух режет кругами то снаружи, то изнутри. Сначала сплошной зигзаг, потом круги
   сходятся, лента рвётся на клубы, у каждого клуба глаз заходит со стороны центра и оставляет серп рогами внутрь. */
const ss=L.ss,lerp=(a,b,k)=>a+(b-a)*k,cl=(x,a,b)=>x<a?a:x>b?b:x,N=20,DEG=Math.PI/180,TP=2*Math.PI,wr=a=>a-TP*Math.round(a/TP);
const smin=(a,b,k)=>{const h=cl(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h);};
// угол начала, рождение, клубы [место на дуге, размер, сдвиг поперёк, когда догорает, наклон глаза]
const AR=[{a:50,b:.3,c:[[.80,.17,.07,8.5,.3],[1.30,.25,-.11,10.5,-.5],[1.86,.31,.13,12.4,.6],[2.48,.30,-.13,13.8,-.5],[3.14,.40,.07,16.0,.3]]},
 {a:176,b:1.0,c:[[.76,.17,-.07,9,-.3],[1.26,.26,.12,11,.6],[1.84,.29,-.14,12.8,-.5],[2.42,.35,.12,14.8,.5],[3.06,.37,-.09,17.2,-.4]]},
 {a:296,b:1.7,c:[[.80,.19,.07,9.6,.4],[1.34,.28,-.12,12,-.6],[1.92,.32,.14,13.4,.5],[2.52,.33,-.12,15.2,-.4],[3.18,.42,.06,17.8,.3]]}];
const RR=s=>lerp(.92,1.98,1-Math.pow(1-cl(s/2.1,0,1),1.7)),RM=1.80;
const Wd=s=>s<.3?.05+.02*s:lerp(.056,.53,Math.pow(cl((s-.3)/2.9,0,1),.62))*BAND;
const front=(b,f)=>f<b?0:1-Math.pow(1-Math.min(1,(f-b)/5.2),1.6);
exports.burst6=()=>{const K=kit(.87,{ext:[-2.9,-2.9,2.9,2.9],K:20,up:u=>u<.45?7:3,tup:6,dn:u=>4,fl:[0,0],hot:()=>1,gmin:.08,anchors:[[1.7,.3],[.8,1.6],[-.9,1.5],[-1.7,.1],[-.8,-1.6],[.9,-1.5]],grips:[['center',0,0],['arm_1',-.5,1.8],['arm_2',-1.0,-1.6],['arm_3',1.8,.2]]});
 K.m.push(K.TR(()=>[0,0,-.02,0,0,0,0]));const D=K.fin();
 D.solid=(A,g,t)=>{const f=t/K.T*N,fm=f<6?f:6+(f-6)*MELT,W=g.nx,H=g.ny;A.fill(-.3);const ex=1+.011*Math.max(0,f-5)-.10*(1-ss(0,5,f));
  const T=AR.map(R=>{const q=front(R.b,f),hd=q*3.62*LEN,C=R.c.map(([s,w,n,d,e],i)=>{const born=ss(s-.25,s+.30,hd),o=ss(d-7,d,fm),die=ss(d-4.5,d+1.2,fm),W0=w*BAND*1.12*lerp(.4,1,born)*(1+.10*ss(R.b+4,R.b+9,f));return{s,w:W0,n:n*1.2,o,die,e,eye:[s+e*W0*.8,n*1.2-W0*lerp(1.75,.40,o),W0*lerp(.62,1.12,o)],born,z:i};});
   // воздух режет ленту попеременно с двух сторон через полшага: лента становится змейкой, каждый второй разрез потом проходит насквозь
   const G=[];let sn=.42,k=0;while(sn<3.75){const st=.27+.045*sn,W=Wd(sn),rn=st*(.62+.14*Math.sin(k*2.7+R.a))*BITE,sd=k%2?1:-1,q=ss(R.b+sn*.62,R.b+2.0+sn*1.05,f),cut=(k%3)===1?ss(R.b+3.6+sn*.7,R.b+7.4+sn*1.1,f):0;
    G.push([sn,sd*(rn*(1+.55*cut)+lerp(W*1.05,.075+.03*Math.sin(k*4.1),q)-.30*cut),rn*(1+.55*cut)]);sn+=st;k++;}
   return{R,q,hd,C,G,a:R.a*DEG};});
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x0=g.x+(i+.5)*g.px,y0=g.y+(j+.5)*g.px,rr=Math.hypot(x0,y0);if(rr<.6||rr>2.85)continue;const x=(x0+.085*vn(x0*2.5,y0*2.5,601)+.030*vn(x0*6,y0*6,602))/ex,y=(y0+.085*vn(x0*2.5,y0*2.5,603)+.030*vn(x0*6,y0*6,604))/ex,r=Math.hypot(x,y),an=Math.atan2(y,x);let b=-.3;
   for(const t of T){if(t.q<=0)continue;let da=wr(an-t.a);if(da<-1.0)da+=TP;const s=da*RM;if(s>4.6)continue;const n=r-RR(s);
    // тело: хвост тонкий, дальше клубы на общей ленте; голова круглая
    const We=Wd(s),hw=t.hd<3.5?.42:.52,cp=Math.sqrt(cl((t.hd+.05-s)/hw,0,1)*(2-cl((t.hd+.05-s)/hw,0,1)));let v=Math.min(We*cp-Math.abs(n-.05*Math.sin(s*3+t.a)),s);
    // догорание идёт от хвоста к голове, у каждого места свой срок
    const dd=lerp(8.4,14.9,cl((s-.3)/3.1,0,1))+1.3*Math.sin(s*5.3+t.a*2);v-=(.45*Math.pow(ss(12.6,16.2,fm),1.5)+ss(dd-5.5,dd+1,fm)*.36+.10*ss(t.R.b+3.5,t.R.b+7,f)*(1-ss(.5,1.1,s)));
    for(const q of t.G)v=Math.min(v,Math.hypot(s-q[0],n-q[1])-q[2]);
    for(const c of t.C)if(c.z>1&&c.o>0)v=smin(v,Math.hypot(s-c.eye[0],n-c.eye[1])-c.eye[2],.02);
    if(v>b)b=v;}
   A[j*W+i]=b;}
  A.set(blur(A,W,H,3));thin(A,g,.014);};
 D.paint=(A,g,t)=>{const f=t/K.T*N,W=g.nx,H=g.ny,M=new Uint8Array(W*H);for(let k=0;k<M.length;k++)M[k]=A[k]>0;const d=blur(L.edt(M,W,H,g.px),W,H,1),F=[0,1,2,3].map(()=>new Float32Array(W*H).fill(-1)),q=1-.35*ss(10,17,f);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;if(A[k]<=0)continue;const n1=.022*vn((g.x+i*g.px)*3,(g.y+j*g.px)*3,641);F[0][k]=A[k];F[1][k]=Math.min(A[k]-.012,d[k]-.052*q*KR);F[2][k]=Math.min(F[1][k]-.012,d[k]-(.088*KR+n1)*q);F[3][k]=Math.min(F[2][k]-.012,d[k]-.150*q*KR-n1);}return F;};D.limit={raw:1};return D;};
exports.ARM=AR.map(R=>({b:R.b,p:R.c.map(([s,w,n,d],i)=>{const a=R.a*DEG+s/RM,r=RR(s)+n;return Object.assign([r*Math.cos(a),r*Math.sin(a),w*1.1,0,d,1],{u:s/3.62/LEN});})}));

return exports;};
const dust=SMOKE=>{const exports={};
const ss=L.ss,lerp=(a,b,k)=>a+(b-a)*k,cl=(x,a,b)=>x<a?a:x>b?b:x,N=20,DEG=Math.PI/180,TP=2*Math.PI;
const smax=(a,b,k)=>{const h=cl(.5+.5*(a-b)/k,0,1);return b+(a-b)*h+k*h*(1-h);},smin=(a,b,k)=>-smax(-a,-b,k),wr=a=>a-TP*Math.round(a/TP);
// дым: угол головы, длина хвоста, размер головы, догорание
const SM=[[127,104,.20,15.6],[47,84,.175,13.4],[-35,100,.21,17.0],[-118,88,.185,14.4]];
exports.smoke5=()=>{const K=kit(.87,{ext:[-1.9,-1.9,1.9,1.9],K:20,up:u=>9,tup:9,dn:u=>8,fl:[0,0],hot:()=>1,gmin:.08,anchors:[[0,0]],grips:[['smoke',0,0],['smoke_1',-.8,.8],['smoke_2',.75,.9],['smoke_3',.85,-.8],['smoke_4',-.8,-.9]]});
 K.m.push(K.TR(()=>[0,0,-.02,0,0,0,0]));const D=K.fin();
 const strands=f=>{const o=[],R=lerp(.78,1.17,1-Math.pow(1-cl((f-2)/6,0,1),2))+.011*Math.max(0,f-8),tw=(-46*(1-ss(1.5,8,f))+1.3*f)*DEG,k=ss(1.8,6.5,f);SM.forEach(([h,l,w,d],i)=>{const a=h*DEG+tw,x=ss(d-8.5,d+.6,f);
   o.push({a,l:l*DEG*lerp(.7,1,k)*(1-.45*ss(8,14,f)),R,dr:.20,w:w*SMOKE*lerp(.45,1,k),hd:1,x,d,i});
   o.push({a:a-20*DEG,l:l*.86*DEG,R:R-.20,dr:.18,w:w*SMOKE*.46*k,hd:.6,x:ss(d-8.5,d-3.5,f),d,i:i+4});
   o.push({a:a+(16+6*Math.sin(i*2))*DEG,l:l*.80*DEG,R:R-.38,dr:.16,w:w*SMOKE*.34*k,hd:.4,x:ss(d-8,d-3+i%2,f),d,i:i+8});});
  /* остаток головы это три-четыре косых серпа, они спрятаны в теле и видны, когда оно растаяло */o.dash=[];if(0)SM.forEach(([h,l,w,d],i)=>{for(let j=0;j<4;j++){const a=h*DEG+tw+(.02-.165*j)-.02*((i*3+j)%3),r=R+.05-.045*j+.05*Math.sin(i*2.3+j*1.9),e=ss(d-5+((i+j*2)%4)*.5,d+.8-.4*j,f),g=ss(10,12.8,f);if(e<1)o.dash.push({x:r*Math.cos(a),y:r*Math.sin(a),t:a+.35+(i%2?.25:-.1),l:(.200-.020*j)*(1-.4*e)*lerp(.6,1,g),w:.040*(1-.1*j)*(1-e)*g-.004*e});}});return o;};
 const sv=(S,x0,y0,f)=>{const x=x0+.030*vn(x0*3,y0*3,611),y=y0+.030*vn(x0*3,y0*3,612),r=Math.hypot(x,y),q=Math.atan2(y,x);let b=-1,hu=0;for(const s of S){let u=1+wr(q-s.a)/s.l;if(u<-.1||u>1.35)continue;/* голова круглая, хвост острый */const hs=.95*s.w/s.R/s.l,uh=1-hs*.9,rc=s.R-s.dr*Math.pow(Math.max(0,1-u),1.35);let v;if(u<=uh)v=s.w*Math.pow(cl(u/uh,0,1),1.45)*(1+.14*Math.sin(u*9+s.i*2))-Math.abs(r-rc);else v=s.w-Math.hypot(r-s.R,(u-uh)*s.l*s.R);
    // воздух: круг входит в голову изнутри и закручивает её крючком
    if(s.hd===1){const k=ss(6.5,12.5,f);if(k>0){const ac=s.a-(s.w*lerp(1.15,.95,k))/s.R,rk=s.R-s.w*lerp(1.25,.36,k);v=smin(v,Math.hypot(x-rk*Math.cos(ac),y-rk*Math.sin(ac))-s.w*.66*k,.02);}}
    // догорание: косые щели режут остаток на параллельные серпы
    if(s.x>0){/* хвост втягивается к голове, голова тает неровно: у каждой пряди свой срок */v-=s.x*(.015+.035*(.5+.5*vn(x0*2.6+s.i,y0*2.6,633))+.12*Math.pow(cl(1-u,0,1),.6))+Math.pow(s.x,2.2)*s.w*1.0;}
    if(v>b){b=v;hu=u;}}for(const p of S.dash||[]){const c=Math.cos(p.t),n=Math.sin(p.t),dx=x0-p.x,dy=y0-p.y,l=(dx*c+dy*n)/p.l,h=-dx*n+dy*c-p.l*.62*(l*l-.4);if(Math.abs(l)<1.2){const v=p.w*(1-l*l)-Math.abs(h);if(v>b)b=v;}}return[b,hu];};
 D.solid=(A,g,t)=>{const f=t/K.T*N,W=g.nx,H=g.ny;A.fill(-.3);if(f<1.6)return;const S=strands(f);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=g.x+(i+.5)*g.px,y=g.y+(j+.5)*g.px,r=Math.hypot(x,y);if(r<.3||r>1.75)continue;A[j*W+i]=Math.max(-.3,sv(S,x,y,f)[0]);}A.set(blur(A,W,H,1));thin(A,g,lerp(.009,.030,ss(9,12.5,f)));};
 D.paint=(A,g,t,n)=>{const f=t/K.T*N,W=g.nx,H=g.ny,S0=strands(f),S=S0.map(s=>({...s,w:s.w*.62,R:s.R+s.w*.20,a:s.a-.03,l:s.l*.72})),F=[0,1,2,3].map(()=>new Float32Array(W*H).fill(-1));for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;if(A[k]<=0)continue;const x=g.x+(i+.5)*g.px,y=g.y+(j+.5)*g.px;F[0][k]=A[k];F[1][k]=Math.min(A[k]-.022,sv(S,x,y,f)[0]);}return F;};
 /* поле уже ровное по времени, ограничитель только съедал бы тонкие хвосты */D.limit={raw:1};return D;};


return exports;};
const finish=(J,S3,X)=>{const{SMOKE,BOLT,DISC}=X,FT=.87/20,U=200,r4=x=>Math.round(x*1e4)/1e4,tm=f=>Math.round(f*FT*30)/30;
const A=J.skins[0].attachments,an=J.animations.play,B=J.bones,q=t=>r4(t);
// слои снизу вверх: дым, диск, огонь
const add=(D,pre,bone,cols)=>{const map=D.bones.map(b=>{if(b.name==='root'||b.name==='fire')return B.findIndex(x=>x.name===b.name);const n=b.name==='glow_01'||/glow/.test(b.name)?pre+'_glow':b.name;let k=B.findIndex(x=>x.name===n);if(k<0){B.push({...b,name:n});k=B.length-1;}return k;}),nb=n=>B[map[D.bones.findIndex(b=>b.name===n)]].name,low=[];
 for(const s of D.slots){const n=pre+'_'+(s.name==='glow_01'?'glow':s.name),src=D.skins[0].attachments[s.name]||{},o={},rn=k=>s.name==='glow_01'?n:pre+'_'+k;if(cols[n]===null)continue;for(const k in src){const m=JSON.parse(JSON.stringify(src[k]));if(m.type==='mesh')for(let p=0,v=m.vertices;p<v.length;){const c=v[p++];for(let i=0;i<c;i++,p+=4)v[p]=map[v[p]];}o[rn(k)]=m;}
  if(!Object.keys(o).length)continue;A[n]=o;low.push({...s,name:n,bone:nb(s.bone),attachment:s.attachment&&rn(s.attachment)});const T=JSON.parse(JSON.stringify(D.animations.play.slots[s.name]||{}));if(T.attachment)T.attachment.forEach(k=>{if(k.name)k.name=rn(k.name);});if(cols[n])T.rgba=cols[n].map(([f,c])=>({time:q(tm(f)),color:c}));an.slots[n]=T;}
 if(D.animations.play.bones)for(const b in D.animations.play.bones)an.bones[nb(b)]=D.animations.play.bones[b];return low;};
const gi=J.slots.findIndex(s=>!/^glow/.test(s.name));
const lowS=S3?add(S3,'smoke','smoke',{smoke_edge:[[0,'8f623cff'],[13,'875d3eff'],[18,'7a5640ff']],smoke_tone_1:[[0,'aa7a4cff'],[8,'a2744aff'],[18,'8c6446ff']],smoke_tone_2:null,smoke_core:null,smoke_halo_1:null,smoke_halo_2:null,smoke_glow:null}):[];

Object.assign(an.slots.edge=an.slots.edge||{},{rgba:[[0,'ff2c08ff'],[12,'ff2c08ff'],[17,'d82008ff']].map(([f,c])=>({time:q(tm(f)),color:c}))});
J.slots.splice(gi,0,...lowS);
const hx=v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0'),TT=f=>r4(f*FT);
B.push({name:'disc',parent:'fire'},{name:'lightning',parent:'fire',length:60,color:'6f8affff'});const di=B.length-2;let bi=B.length-1;
const lerpD=1+(DISC-1)*.6;const smooth=P=>P.map((p,i)=>i&&i<P.length-1?[0,1].map(c=>(P[i-1][c]+2*p[c]+P[i+1][c])/4):p);
const gA=Object.values(A).flatMap(o=>Object.values(o)).find(a=>a.path&&/glow/.test(a.path))||{};
const rib=(P,h,pf,glow)=>{const n=P.length,Lf=[],Rt=[],WL=[],WR=[],NN=[];for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l,w=h*(pf?pf(i/(n-1)):Math.pow(Math.sin(Math.PI*(.06+.88*i/(n-1))),.4));let wl=w,wr=w;
  for(let j=0;j<n;j++){if(j===i)continue;const dx=P[j][0]-P[i][0],dy=P[j][1]-P[i][1],d2=dx*dx+dy*dy,p=dx*nx+dy*ny;if(p>1e-6)wl=Math.min(wl,.80*d2/(2*p));else if(p<-1e-6)wr=Math.min(wr,.80*d2/(-2*p));}WL.push(wl);WR.push(wr);NN.push([nx,ny]);}
 for(const W of[WL,WR])for(let z=0;z<2;z++){const c=W.slice();for(let i=1;i<n-1;i++)W[i]=Math.min(c[i],(c[i-1]+2*c[i]+c[i+1])/4);}
 for(let i=0;i<n;i++){const[nx,ny]=NN[i];Lf.push([P[i][0]+nx*WL[i],P[i][1]+ny*WL[i]]);Rt.push([P[i][0]-nx*WR[i],P[i][1]-ny*WR[i]]);}
 const m=2*n,V=[...Rt,...Lf.slice().reverse(),...(glow?P.map((p,i)=>i===0?[0,1].map(z=>p[z]*.6+P[1][z]*.4):i===n-1?[0,1].map(z=>p[z]*.6+P[n-2][z]*.4):p):[])],T=[],c=i=>m+i,l=i=>m-1-i;let bad=0;const tr=(a,b,d)=>{const A=V[a],B=V[b],D=V[d];if((B[0]-A[0])*(D[1]-A[1])-(B[1]-A[1])*(D[0]-A[0])<=0)bad++;T.push(a,b,d);};
 if(glow){tr(0,c(0),l(0));tr(n-1,l(n-1),c(n-1));}for(let i=0;i<n-1;i++){if(glow){tr(i,i+1,c(i));tr(i+1,c(i+1),c(i));tr(c(i),c(i+1),l(i));tr(c(i+1),l(i+1),l(i));}else{tr(i,i+1,l(i));tr(i+1,l(i+1),l(i));}}
 const vv=[],uv=[];V.forEach((p,i)=>{vv.push(1,bi,Math.round(p[0]*U*10)/10,Math.round(p[1]*U*10)/10,1);if(glow){const k=i<n?i:i<m?m-1-i:i-m;uv.push(r4(.40+.20*k/(n-1)),i<n?1:i<m?0:.5);}else{const a=i/m*6.283;uv.push(r4(.5+.45*Math.cos(a)),r4(.5+.45*Math.sin(a)));}});const e=[];for(let i=0;i<m;i++)e.push(i*2,((i+1)%m)*2);
 return[{type:'mesh',path:'tone',uvs:uv,triangles:T,vertices:vv,hull:m,edges:e,width:16,height:16},bad];};
const soft=(P,h,pf)=>{let S=P;for(let i=0;i<2;i++)S=smooth(S);for(let t=0;t<14;t++){if(t)S=smooth(S);const r=rib(S,h,pf,1);if(r[1])continue;r[0].path=gA.path||'glow';return[r[0],0];}return[null,1];};
let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
// центр: раскалённый диск из мягких пятен, поверх него закрученные серпы
const spot=(n,w,al,sc,c,bl)=>{B.push({name:n,parent:'disc'});A[n]={[n]:{type:'region',path:gA.path||'glow',width:w,height:w}};an.slots[n]={rgba:al.map(([f,v])=>({time:TT(f),color:c+hx(v)}))};an.bones[n]={scale:sc.map(([f,v])=>({time:TT(f),x:v,y:v}))};return{name:n,bone:n,attachment:n,color:c+'00',...(bl?{blend:'additive'}:{})};};
const low=[spot('disc_glow',620,[[0,.5],[1,.8],[2,1],[4.5,.8],[7,.25],[9,0]],[[0,.18],[1,.55],[2,1],[5,1.12],[9,1.2]],'ff8a14',1),spot('disc_body',500,[[0,.6],[1,1],[3.5,1],[5,.65],[6.6,0]],[[0,.12],[1,.55],[2,.95],[4,1.12],[6.6,1.15]],'ffd02a'),spot('disc_core',210,[[0,1],[1.5,1],[3,.85],[5.5,.9],[9,.55],[12,0]],[[0,.45],[1,1.3],[2.4,1],[4,.7],[8,.42],[12,.2]],'fff2b0',1)];
// серпы диска
A.disc_swirl={};{const b0=bi;bi=di;const at=[],K=[[.30,0,1.9,.040],[.33,3.1,1.7,.036],[.52,1.2,1.5,.044],[.54,3.4,1.6,.040],[.56,5.3,1.2,.038],[.74,.4,1.1,.036],[.76,2.6,1.3,.034],[.75,4.6,1.2,.036]];K.forEach(([r,a,l,w],i)=>{const n='disc_swirl_'+(i+1),P=[];for(let k=0;k<=16;k++){const u=k/16,R=r*(1+.16*u);P.push([R*Math.cos(a+l*u),R*Math.sin(a+l*u)]);}const m=rib(P,w,u=>Math.pow(Math.sin(Math.PI*(.02+.96*Math.pow(u,1.4))),.9));if(m[1])console.log('серп',i,m[1]);A[n]={[n]:m[0]};at.push(n);
 const d=4.6+(i*3)%4*.55;an.slots[n]={rgba:[[0,0],[1,0],[2,1],[d,1],[d+1.6,0]].map(([f,v])=>({time:TT(f),color:(i<2?'fff2a8':'ff9a1c')+hx(v)}))};low.push({name:n,bone:'disc',attachment:n,color:'ff9a1c00'});});delete A.disc_swirl;bi=b0;}
if(DISC!==1)for(const n of['disc_glow','disc_body','disc_core'])an.bones[n].scale.forEach(k=>{k.x=r4(k.x*DISC);k.y=k.x;});an.bones.disc={rotate:[{time:0,value:0},{time:TT(8),value:150}],scale:[{time:0,x:.25,y:.25},{time:TT(1),x:.62,y:.62},{time:TT(2.2),x:1,y:1},{time:TT(7),x:1.12,y:1.12}]};if(DISC!==1)an.bones.disc.scale.forEach(k=>{k.x=r4(k.x*lerpD);k.y=k.x;});
J.slots.splice(gi+lowS.length,0,...low);
// сияние рукавов: мягкая лента за каждым
X.ARM.forEach((R,z)=>R.p.forEach((p,i)=>{const n='arm_glow_'+(z+1)+'_'+(i+1),w=Math.round((150+p[2]*560));B.push({name:n,parent:'fire',x:Math.round(p[0]*U),y:Math.round(p[1]*U)});A[n]={[n]:{type:'region',path:gA.path||'glow',width:w,height:w}};const b=R.b+p.u*5,d=p[4];an.slots[n]={rgba:(()=>{const h=b+1.8,q=Math.max(h+.8,d-7),e=Math.max(q+1.2,d-4);return[[0,0],[b-.5,0],[h,.36],[q,.28],[e,.06],[Math.max(e+.9,d-2.5),0]];})().map(([f,v])=>({time:TT(f),color:'ff3208'+hx(v)}))};an.bones[n]={scale:[[0,.4],[b,.5],[b+2.5,1],[d-4,.9],[d+.6,.35]].map(([f,v])=>({time:TT(f),x:v,y:v}))};J.slots.splice(J.slots.findIndex(s=>s.name==='edge'),0,{name:n,bone:n,attachment:n,blend:'additive',color:'ff320800'});}));
// молния: рваное кольцо по краю пыли и спираль внутри, вспыхивает через кадр
const jag=(R0,R1,a0,turn,j)=>{const P=[];let a=0;while(a<turn){const u=a/turn,r=R0+(R1-R0)*u;P.push([(r+(rnd()*2-1)*j)*Math.cos(a0+a),(r+(rnd()*2-1)*j)*Math.sin(a0+a)]);a+=(.10+.16*rnd())/Math.max(.25,r);}const O=[];for(let i=0;i<P.length-1;i++)for(let k=0;k<3;k++){const t=k/3,e=k?.014*(rnd()*2-1):0;O.push([P[i][0]+(P[i+1][0]-P[i][0])*t+e,P[i][1]+(P[i+1][1]-P[i][1])*t-e]);}return O;};
const N4=['lightning','lightning_2','lightning_3'],SS={};for(const n of N4){A[n]={};A[n+'_glow']={};SS[n]=[];}
const LG=[[1,.36,.44,.15,1,'ffffff'],[3,.66,.74,.34,1,'ffffff'],[4.75,.84,.92,.46,1,'f6f9ff'],[5.85,.90,.98,.50,1,'dce6ff'],[7.6,.92,1.0,.50,1,'c8d6ff'],[10.5,.88,.96,.50,.72,'8ea4ff'],[12.4,.84,.92,.46,.55,'7f98ff'],[13.6,.80,.86,.40,.34,'7f98ff']];
if(BOLT>0)LG.forEach(([f,r0,r1,ri,al,c],i)=>{const mk=(sl,fn,h,gh)=>{for(let t=0;t<900;t++){const P=fn(),v=rib(P,h*BOLT,u=>Math.pow(Math.sin(Math.PI*(.02+.96*u)),.35)*(.7+.5*Math.sin(u*31+i))),g=soft(P,gh*Math.sqrt(BOLT),u=>Math.pow(Math.sin(Math.PI*(.01+.98*u)),.4));if(v[1]||g[1])continue;const n=sl+'_0'+(i+1);A[sl][n]=v[0];A[sl+'_glow'][sl+'_glow_0'+(i+1)]=g[0];SS[sl].push([f,i+1,al,c]);return;}console.log('складка',sl,f);};
 const late=i>4;mk('lightning',()=>jag(r0,r1,i*2.1,6.15,late?.07:.13),late?.024:.050-.002*i,.27);mk('lightning_2',()=>jag(.10,ri,i*1.7+1,late?8.5:6.6,late?.03:.07),late?.018:.036,.18);if(i>1)mk('lightning_3',()=>jag(r0*.62,r1*.80,i*2.9+2,late?4.6:5.7,late?.06:.12),late?.016:.034,.20);});
if(BOLT>0){for(const n of N4)for(const g of['','_glow']){const at=[{time:0,name:null}],co=[];for(const[f,i,al,c]of SS[n]){const t0=TT(f),t1=TT(f+(i===6?1.2:1.08)),l=at[at.length-1];if(Math.abs(l.time-t0)<2e-3)at.pop();at.push({time:t0,name:n+g+'_0'+i},{time:t1,name:null});co.push({time:t0,color:(g?'3a62ff':c)+hx(al*(g?.95:1))},{time:r4(t1-.004),color:(g?'3a62ff':c)+hx(al*(g?.6:.75))});}an.slots[n+g]={attachment:at,rgba:co};}
for(const n of N4)J.slots.push({name:n+'_glow',bone:'lightning',blend:'additive',color:'3a62ffff'});for(const n of N4)J.slots.push({name:n,bone:'lightning',color:'ffffffff'});
an.bones.lightning={rotate:[{time:0,value:0},{time:TT(15),value:60}]};}else for(const n of N4){delete A[n];delete A[n+'_glow'];}
// искры: пять капель у центра, медленно расходятся и ссыхаются
[[.10,.4,.075],[.20,2.0,.055],[.17,3.6,.060],[.30,5.1,.042],[.36,1.1,.036]].forEach(([r,a,R],i)=>{const n='spark_'+(i+1);B.push({name:n,parent:'disc',x:Math.round(r*U*Math.cos(a)*10)/10,y:Math.round(r*U*Math.sin(a)*10)/10,rotation:Math.round(a*57.3+90)});const b=B.length-1,v=[],uv=[],T=[],e=[];for(let k=0;k<8;k++){const g=k/8*6.283,X=R*U*1.35*Math.cos(g),Y=R*U*.8*Math.sin(g);v.push(1,b,Math.round(X*10)/10,Math.round(Y*10)/10,1);uv.push(r4(.5+.45*Math.cos(g)),r4(.5+.45*Math.sin(g)));e.push(k*2,((k+1)%8)*2);if(k>1)T.push(0,k-1,k);}
 A[n]={spark:{type:'mesh',path:'tone',uvs:uv,triangles:T,vertices:v,hull:8,edges:e,width:16,height:16}};J.slots.push({name:n,bone:n,attachment:'spark',color:i%2?'ffce2eff':'fff0a0ff'});
 const f0=4.2+.3*i,f1=11+(i*2)%5;an.bones[n]={scale:[{time:0,x:0,y:0},{time:q(tm(f0)),x:0,y:0,curve:[tm(f0)+.03,.9,tm(f0)+.05,1,tm(f0)+.05,.9,tm(f0)+.07,1].map(r4)},{time:q(tm(f0+2.5)),x:1,y:1},{time:q(tm(f1)),x:0,y:0}],translate:[{time:q(tm(f0)),x:0,y:0},{time:q(tm(f1)),x:Math.round(.16*U*Math.cos(a+.8)),y:Math.round(.16*U*Math.sin(a+.8))}]};delete an.bones[n].scale[1].curve;});
for(const o of Object.values(J.skins[0].attachments))for(const a of Object.values(o))if(a.type==='region'&&a.width!==64){a.scaleX=Math.round(a.width/64*1e4)/1e4;a.scaleY=Math.round(a.height/64*1e4)/1e4;a.width=a.height=64;}/* Spine берёт размер из картинки */return J;};
module.exports=(v={})=>{const at=k=>v[k]===undefined?1:+v[k],o={fps:25,un:2400,still:.12,px:.012,colors:['#ff5a08','#ff9612','#ffce2e','#fff4b4'],levels:[.5,.5],glow:.35,tol:.0042,it:1.6,ic:1.4,minA:.0012,halo:[[.06,'20'],[.024,'34']],fps:30,inf:3,seg:.26,it:1.5,ic:1.1,halo:[],tol:.0024,minA:.0012},X=fire(v),SMOKE=at('smoke'),a=B.build(X.burst6(),o),b=SMOKE>0?B.build(dust(SMOKE).smoke5(),o):0;return a&&(b||b===0)?finish(a.json,b&&b.json,{ARM:X.ARM,SMOKE,BOLT:at('bolt'),DISC:at('disc')}):{skins:[{attachments:{}}],slots:[]};};

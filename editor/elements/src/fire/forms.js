'use strict';
/* Огонь v17 с настройками. Без настроек рисунок такой же, как в fire-procedural/phys/forms.js. */
const L=require('./line.js'),W=require('./warp.js'),SM=require('./smooth.js'),B=require('./brig.js');
const ss=L.ss,TA=Math.PI*2,rot=(x,y,a)=>{const c=Math.cos(a),s=Math.sin(a);return[x*c-y*s,x*s+y*c]},bell=(x,y,a,b,r)=>Math.exp(-((x-a)**2+(y-b)**2)/r/r);
const at1=(v,d=1)=>v===undefined?d:v,r2=v=>Math.round(v*100)/100,rims=(R,k)=>R.map(r=>k===1?r:[r[0]*k,r[1]*k,...r.slice(2)]);
/* полоса, кольцо и рамка большие: сетка поля крупнее, чтобы хватало памяти телефона */
const PX=.017;
const make=(D,o)=>{if(D.loop){D.limit.warm=10;o={px:PX,...o}}const r=B.build(D,{un:2400,still:.12,px:.012,colors:['#ff5a08','#ff9612','#ffce2e','#fff4b4'],levels:[.5,.5],glow:.35,it:1.5,ic:1.1,fps:30,inf:3,seg:.24,halo:[[.085,'14'],[.034,'26']],minA:.0025,...o});return r&&r.json};

/* полоса: длина линии, высота и ширина языков, колыхание */
exports.strip=(o={})=>{const k=at1(o.len),h=at1(o.tongue),w=at1(o.fat),rim=at1(o.rim),n=27,C=L.CURVE.line(6*k);
 const U=[{s:.95,w:.85,h:.95,ph:0,m:1},{s:2.05,w:.95,h:1.15,ph:10/n,m:-1},{s:3.1,w:.8,h:.85,ph:18/n,m:1},{s:4.05,w:.95,h:1.2,ph:5/n,m:1},{s:5.1,w:.85,h:.9,ph:15/n,m:-1}];
 // длинной полосе добавляем языки, а не растягиваем их
 const m=Math.max(3,Math.round(5*k)),V=k===1?U:[...Array(m)].map((_,i)=>({...U[i%5],s:6*k*(.158+.692*i/(m-1)),ph:(U[i%5].ph+(i/5|0)*7/n)%1,w:U[i%5].w*Math.min(1.25,5*k/m)}));
 const D=L.along(C,V.map(u=>({...u,h:u.h*h,w:u.w*w})),{n,T:.9,yb:-.47,wob:.10*at1(o.sway)});
 D.paint=L.painter(C,{rims:rims([[.030,.05,.012,.25,1.0],[.085,.16,.035,.1,.85],[.16,.36,.075,.0,.6]],rim),floor:1});D.anchors=V.map(u=>C.at(u.s));
 D.limit={up:()=>.10,dn:()=>.045,small:.007,mix:.6,life:{r:.075,rl:.07,min:4,min0:3,crumb:.0006}};const x=3*k+.2+Math.max(0,at1(o.sway)-1)*.25+Math.max(0,w-1)*.6;D.ext=[-r2(x),-.2,r2(x),r2(1.75*Math.max(h,.7))];
 return make(L.handles(D,C,6,'flame',false),{tol:.005})};

/* кольцо: ровный обод, языки прижаты к нему и отстают от вращения; повторяется каждые три языка, крутит его одна кость */
exports.ring=(o={})=>{const R=1.3*at1(o.radius),h=at1(o.tongue),q=at1(o.band),N=at1(o.tongues,9),lean=at1(o.lean),rim=at1(o.rim),C=L.CURVE.ring(R),n=24,K=[[1.05,.95,0],[.9,.62,9],[1.0,.80,17]],U=[],fit=Math.min(1.35,at1(o.radius)*9/N);
 for(let i=0;i<N;i++){const k=K[i%3];U.push({s:C.len*i/N,w:k[0]*fit,h:k[1]*h,ph:k[2]/n,m:-1,yb:-.42});}
 const D=L.along(C,U,{n,T:1.2,sm:1.6,lean:1.15*lean}),e=r2(Math.min(R+1.1,R+1.1*Math.max(h,.6)+.02)+Math.max(0,h-1)*1.1);D.ext=[-e,-e,e,e];
 D.paint=L.painter(C,{rims:rims([[.032,.05,.006,.2,.6],[.075,.14,.011,.12,.5],[.122,.30,.013,.05,.4]],q*rim),fold:N/3,off:.02,band:()=>.150*q});
 D.anchors=[...Array(9)].map((_,i)=>C.at(C.len*i/9));D.spin=360*3/N*at1(o.turns);const b=[.032,.075,.122].map(v=>v*q*rim);D.rim={C,off:.02,n:72,w:q*rim===1?[.150,.150-.034,.150-.078,.150-.124]:[.150*q,...b.map(v=>Math.max(.008,.150*q-v-.002))]};
 D.cut=(k,g)=>Math.hypot(g.x+(k%g.nx+.5)*g.px,g.y+((k/g.nx|0)+.5)*g.px)-R-.02;D.limit={up:()=>.10,dn:()=>.045,small:.010,mix:.7,life:{r:.10,rl:.09,min:4,min0:3}};
 const J=make(L.handles(D,C,9,'flame',0),{fps:20,tol:.0040});if(!J)return J;
 const i=J.bones.findIndex(b=>b.name==='fire');J.bones.forEach(b=>{if(b.parent==='fire')b.parent='ring_spin'});J.bones.splice(i+1,0,{name:'ring_shape',parent:'fire',length:60,color:'ffd24dff'},{name:'ring_spin',parent:'ring_shape',length:40,color:'4db8ffff'});
 for(const s of Object.values(J.skins[0].attachments))for(const a of Object.values(s))if(a.type==='mesh'){const v=a.vertices;for(let p=0;p<v.length;){const c=v[p++];for(let k=0;k<c;k++,p+=4)if(v[p]>i)v[p]+=2}}
 J.animations.loop.bones.ring_spin={rotate:[{time:0,value:0},{time:D.T,value:D.spin}]};return J};

/* рамка: ширина и высота, языки ставятся по сторонам */
exports.frame=(o={})=>{const w=at1(o.width),h=at1(o.height),t=at1(o.tongue),q=at1(o.band),rim=at1(o.rim),W_=4.6*w,H_=3.0*h,C=L.CURVE.frame(W_,H_,.5),n=27,U=[],at=(x,y)=>{let b=0,z=1e9;for(let i=0;i<2000;i++){const p=C.at(C.len*i/2000),d=(p[0]-x)**2+(p[1]-y)**2;if(d<z){z=d;b=C.len*i/2000}}return b};
 const add=(x,y,a,b,ph,m,in_)=>U.push({s:at(x*w,y*h),w:a*(Math.abs(y)===1.5?w:h),h:b*t,ph:ph/n,m,in:in_,yb:-.40});
 add(-1.65,1.5,1.15,.98,0,1);add(-.35,1.5,1.05,.78,11,-1);add(.85,1.5,1.1,1.05,20,1);add(1.95,1.5,.9,.72,6,-1);
 add(-1.55,-1.5,1.05,.72,8,1,1);add(-.25,-1.5,1.15,.88,17,-1,1);add(1.15,-1.5,1.1,.76,2,1,1);
 for(const s of[-1,1]){add(s*2.3,-.75,.85,.50,s>0?4:14,-s);add(s*2.3,.35,.9,.56,s>0?16:24,-s)}
 const D=L.along(C,U,{n,T:.9,up:.95}),X=1.3*Math.max(.75,t);D.ext=[-r2(2.3*w+X),-r2(1.5*h+.5),r2(2.3*w+X),r2(1.5*h+3.3*Math.max(.6,t))];
 D.paint=L.painter(C,{rims:rims([[.030,.05,.007,.2,.7],[.066,.14,.014,.15,.6],[.108,.36,.018,.05,.5]],rim*q),off:.01,band:(u,t)=>q*(.125+.020*Math.sin(TA*(9*u-t))+.014*Math.sin(TA*(14*u+t)+1))});
 D.anchors=[...Array(10)].map((_,i)=>C.at(C.len*i/10));D.limit={up:()=>.13,dn:()=>.045,small:.055,mix:.6,life:{r:.13,rl:.09,min:4,min0:3}};
 return make(L.handles(D,C,10,'flame',1),{tol:.0072,it:1.7,ic:1.5,halo:[[.05,'24']]})};

/* летящий огонь: рисунок с завитками, пространство тянется и закручивается */
const Z=1.85,age=T=>(x,y,t)=>1-ss(.30*T,.80*T,t);
const imp=(F,n,T,s,rim,X,Y,melt)=>{const D0=W(n,{F:(x,y,t)=>{const p=F(x,y,t);return X===1&&Y===1?p:[p[0]*X,p[1]*Y]}}),k=D0.T/T,D=SM(D0,Math.round(T*30),s,T);D.T=T;D.limit={up:u=>.38-.285*ss(.15,.62,u),life:{late:.12},tup:.085,tdn:.065,tw:.6,dn:u=>.11-.068*ss(.5,.75,u),small:u=>.02+.055*ss(.12,.28,u)-.045*ss(.75,1,u),burn:u=>.12*ss(.82,1,u)+(melt-1)*.10*ss(.25,.9,u)};D.K=36/Z;D.sf=.42;
 D.lobes.forEach(L=>['m','a'].forEach(k=>L[k].forEach(tr=>tr.forEach(q=>{q[4]/=Z;if(q[2]<0){q[2]*=Z;q[6]*=Z}}))));D.paint=L.painterB({core:.03,soft:.05,rim:.034*rim,cold:.06*rim,hot:age(D.T)});return D};
const box=(a,X,Y)=>[r2(a[0]*X-(X>1?.1:0)),r2(a[1]*Y-(Y>1?.1:0)),r2(a[2]*X+(X>1?.1:0)),r2(a[3]*Y+(Y>1?.1:0))],grip=(H,X,Y)=>H.map(h=>[h[0],h[1]*X,h[2]*Y]);
exports.impact=(o={})=>{const X=at1(o.wide),Y=at1(o.tall),c=at1(o.curl);
 const D=imp((x,y,t)=>{x=-x*Z;y=y*Z;const k=ss(.04,.22,t)*c;x+=k*.12*Math.sin(y*1.5+.4);let b=k*bell(x,y,.3,.7,.7);x+=.10*b;y+=.18*b;b=k*bell(x,y,.2,-.7,.7);x-=.14*b;y+=.08*b;return rot(x*(1+.08*k),y,.10*k)},'claw',1.3,1.5,at1(o.rim),X,Y,at1(o.melt));
 D.ext=box([-1.9,-1.8,2.2,1.9],X*(1+.06*Math.max(0,c-1)),Y*(1+.06*Math.max(0,c-1)));return make(L.grips(D,grip([['spike',-1.0,-.05],['center',-.1,0],['curl_top',.15,.95],['curl_bottom',.0,-.95],['curl_front',1.15,.05]],X,Y),.55*Math.max(1,X,Y)),{tol:.0048})};
exports.puff=(o={})=>{const X=at1(o.wide),Y=at1(o.tall),c=at1(o.curl),up=at1(o.rise);
 const D=imp((x,y,t)=>{const k=ss(.04,.22,t);let X=y*Z*.95,Y=-x*Z*1.04;const q=k*c;X+=q*.14*Math.sin((Y+1)*1.6);let b=q*bell(X,Y,.6,.1,.6);X+=.08*b;Y-=.20*b;b=q*bell(X,Y,-.6,.1,.6);X+=.05*b;Y+=.16*b;return rot(X,Y+.25*up*ss(.2,1.1,t),-.06*k)},'claw',1.3,1.5,at1(o.rim),X,Y,at1(o.melt));
 D.ext=box([-1.9,-1.9,1.9,2.4+.25*Math.max(0,up-1)],X*(1+.06*Math.max(0,c-1)),Y*(1+.06*Math.max(0,c-1)));return make(L.grips(D,grip([['base',0,-1.05],['center',.05,-.05],['curl_left',-.9,.0],['curl_right',.95,.05],['cap',-.1,1.15]],X,Y),.55*Math.max(1,X,Y)),{tol:.0048})};
exports.wave=(o={})=>{const X=at1(o.wide),Y=at1(o.tall),c=at1(o.curl);
 const D=imp((x,y,t)=>{x=x*1.95;y=(y+.22);y=y>0?y*(1.95+.45*bell(x,0,.1,0,.8)-.25*bell(x,0,1.3,0,.7)):y*1.1;x+=c*(.16*Math.sin(y*1.9+.3)+.10*y*y);y+=.10*Math.sin(x*1.7+1)*ss(0,.5,y+.3);return[x,Y===1?y-.55:y*(y>0?Y:1)-.55]},'wave',1.6,1.5,at1(o.rim),X,1,1);
 D.limit.fill=.74;D.limit.life={r:.17,rl:.12,late:.16};D.limit.small=u=>.02+.055*ss(.12,.28,u)+.10*ss(.70,.82,u);
 const b=box([-2.5,-1.2,2.8,1.9],X*(1+.10*Math.max(0,c-1)),1);b[3]=r2(2.45*Y-.55);D.ext=b;D.anchors=[[-1.4,-.3],[-.3,0],[.7,.2],[1.7,.2]].map(a=>[a[0]*X,a[1]]);
 return make(L.grips(D,grip([['source',-1.75,-.35],['wave_back',-.7,-.1],['wave_middle',.3,.0],['wave_front',1.35,-.1],['crest',1.0,.85]],X,1),.6*Math.max(1,X,Y)),{tol:.005})};

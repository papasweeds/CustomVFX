function createBanditoWin3(S,data){ // data: {Back,Front,Mascot,fx:{имя:SkeletonData}}
const back=new S.Skeleton(data.Back),front=new S.Skeleton(data.Front),man=new S.Skeleton(data.Mascot),pool={},MIX=.12;
front.setSkinByName(data.plate||'color'); // плашка суммы: color по уровням, wood прежняя
let level=null,phase='off',t=0,last=-1,fx=[],mc=null,mt=0,old=null,ot=0,mix=1,count=null,shown=0,cl=1,pa=null,pb=null,pt=0,pm=1;
const pose=(k,a,t)=>{k.setToSetupPose();a.apply(k,t,t,false,[],1,S.MixBlend.setup,S.MixDirection.mixIn)};
const spawn=s=>{const[n,lay,x,y,k,r,flip,cut]=s.split(','),d=data.fx[n];if(!d)return;const sk=(pool[n]??=[]).pop()??new S.Skeleton(d);fx.push({n,lay,x:+x,y:+y,k:+k,r:+r,f:flip==='1'?-1:1,sk,a:d.animations[0],t:+cut||0})};
const act=n=>{if(mc&&mc.name===n)return;old=mc;ot=mt;mc=data.Mascot.findAnimation(n);mt=0;mix=old?0:1};
const events=(a,t0,t1)=>{for(const T of a.timelines)if(T instanceof S.EventTimeline)for(const e of T.events)if(e.time>t0&&e.time<=t1){
 if(e.data.name==='fx')spawn(e.stringValue);else if(e.data.name==='mascot')act(e.stringValue);else if(e.data.name==='count_start'&&count)count.t=0}};
const anim=(d,p)=>d.findAnimation(level+'_'+p),start=p=>{phase=p;t=0;last=-1e-4;if(p==='count')cl=Math.max(.2,count.dur-count.t)};// фаза счёта растянута ровно на время счёта
const fmt=v=>{const s=v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});return s.length>12?Math.round(v).toLocaleString('en-US'):s};
const digits=()=>{for(let i=0;i<12;i++)front.findSlot('digit'+i).setAttachment(null);if(!count||count.t<0)return;
 const u=Math.min(1,count.t/count.dur),v=u>=1?count.to:count.to*(1-Math.pow(1-u,1.25)),s=fmt(shown=v),w=c=>/\d/.test(c)?82:42;const wd=s=>{let W=0;for(const c of s)W+=w(c);return W},W=wd(s),z=Math.min(1,632/wd(fmt(count.to)));let x=-W/2*z;
 [...s].slice(0,12).forEach((c,i)=>{const q=w(c),b=front.findBone('digit'+i);b.x=x+q*z/2;b.y=0;b.scaleX=b.scaleY=z;front.setAttachment('digit'+i,c===','?'comma':c==='.'?'dot':c);x+=q*z})};
const settle=()=>{if(count)count.t=count.dur;fx.forEach(f=>pool[f.n].push(f.sk));fx=[];from();start('finish')};
// мягкий переход рига из счёта в залп, если счёт пропустили посередине
const from=()=>{if(phase!=='count')return;pa=anim(data.Back,phase);pb=anim(data.Front,phase);pt=Math.min(t,pb.duration);pm=0};
const over=(k,a)=>a.apply(k,pt,pt,false,[],1-pm,S.MixBlend.replace,S.MixDirection.mixOut);
// бандит рисуется в два прохода: слоты после overBoard ложатся поверх таблички
const part=(ba,re,up)=>{const O=man.drawOrder,i=O.findIndex(s=>s.data.name==='overBoard');man.drawOrder=up?O.slice(i+1):O.slice(0,i);if(man.drawOrder.length)re.draw(ba,man);man.drawOrder=O};
return{get phase(){return phase},get level(){return level},get value(){return shown},get time(){return t},v3:true,get done(){return phase==='finish'||phase==='loop'},get fx(){return fx},man,back,front,
 play(l,amount,dur){pm=1;for(const e of fx)pool[e.n].push(e.sk);fx=[];level=l;mc=old=null;count={to:amount,dur:dur??2,t:-1};start('in')},
 skip(){if(phase==='in'||phase==='count')settle()},
 close(){if(phase==='off'||phase==='out'||phase==='tail')return;if(count)count.t=count.dur;start('out')},
 update(dt){if(phase==='off')return;const q0=phase==='count'?anim(data.Front,phase).duration/cl:1;t+=dt*q0;if(phase!=='tail'){let a=anim(data.Back,phase),b=anim(data.Front,phase),D=Math.max(a.duration,b.duration);const e=Math.min(t,D);events(a,last,e);events(b,last,e);last=e;
  if(count&&count.t>=0)count.t+=dt;
  if(phase==='count'&&count.t>=count.dur)t=D+0;
  if(t>=D){if(phase==='out'){phase='tail';mc=null;count=null}else{const done=count.t>=count.dur;let r=(t-D)/q0;if(phase==='count'&&!done)r=0;start(phase==='in'||phase==='count'?(done?'finish':'count'):'loop');t=r;a=anim(data.Back,phase);b=anim(data.Front,phase);events(a,last,t);events(b,last,t);last=t}}
  pose(back,a,t);pose(front,b,t);if(pm<1){pm=Math.min(1,pm+dt/MIX);over(back,pa);over(front,pb)}digits();back.updateWorldTransform(S.Physics.update);front.updateWorldTransform(S.Physics.update);
  if(mc){mt+=dt*(/Count/.test(mc.name)?q0:1);const lp=/Loop/.test(mc.name),q=lp?mt%mc.duration:Math.min(mt,mc.duration);
   if(mix<1&&old){mix=Math.min(1,mix+dt/MIX);ot+=dt;const L=/Loop/.test(old.name);pose(man,old,L?ot%old.duration:Math.min(ot,old.duration));mc.apply(man,q,q,false,[],mix,S.MixBlend.first,S.MixDirection.mixIn);if(mix>=1){old=null;pose(man,mc,q)}}else pose(man,mc,q);
   const m=back.findBone('mascot'),r=man.getRootBone();man.x=m.worldX;man.y=m.worldY;man.scaleX=m.getWorldScaleX();man.scaleY=m.getWorldScaleY();r.rotation=m.getWorldRotationX();man.updateWorldTransform(S.Physics.update)}
  }if(phase==='tail'&&!fx.length){phase='off';return}
  const c=front.findBone('cam'),z=c.getWorldScaleX();
  fx=fx.filter(f=>{f.t+=dt;if(f.t>=f.a.duration){pool[f.n].push(f.sk);return false}pose(f.sk,f.a,f.t);f.sk.x=c.worldX+f.x*z;f.sk.y=c.worldY+f.y*z;f.sk.scaleX=f.k*z*f.f;f.sk.scaleY=f.k*z;f.sk.getRootBone().rotation=f.sk.data.bones[0].rotation+f.r*f.f;f.sk.updateWorldTransform(S.Physics.update);return true})},
 draw(ba,re){if(phase==='off')return;const L=l=>{for(const f of fx)if(f.lay===l)re.draw(ba,f.sk)},on=phase!=='tail';if(on)re.draw(ba,back);L('back');if(mc&&on)part(ba,re,0);L('mid');if(on)re.draw(ba,front);if(mc&&on)part(ba,re,1);L('front')},
 // вписывание: половина ширины и высоты вида в единицах рига
 view(w,h){const u=Math.max(1400/h,1190/w);return[w*u,h*u,0,-15]}}}

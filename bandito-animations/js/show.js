// Страница анимаций Bandito: покой, активация по нажатию, скины. Один WebGL-холст рисует видимые карточки по очереди.
(async()=>{
const $=i=>document.getElementById(i),el=(t,p,o={})=>{const e=Object.assign(document.createElement(t),o);p?.append(e);return e};
const CELLPIC='12_CELL_wood_v1_rect_green_copy',FRAME='25_FRAME_3x3_A2_x2',PLATE={grand:'29_JP_plate_M_red_3_klepki_krupnee',major:'plate_major',minor:'plate_minor',mini:'plate_mini'};
const BGC=[58,68,79]; // ровный фон карточек: свечение складывается с ним прямо в холсте
const CW=221,LS=.12194*.963,LY=-41*1.0165-10.87*.963,PL=1.0165,GUN=[[324,-300],[737,-312]],WD={big:2,mega:2.6,super:3.2,epic:4};
// масштаб и сдвиг символа в ячейке, как в игре
const CELL={Bandito_Revolver:[.13388,0,-14.5],Bandito_GoldCart:[.22778,7.9,-18.7],Letter_K:[.1312,0,0],Letter_A:[.1312,0,0],Bandito_GoldBag:[.20511,-1.4,-.5]};
const J=[['grand',1000],['major',150],['minor',50],['mini',25]],cap=s=>s[0].toUpperCase()+s.slice(1);
// раздел: id, название, столбцов, пропорция карточки, фон, карточки, общий скин
const SEC=[
 ['mascot','Бандит',2,1,BGC,[['bandit-win','Трюк','Bandito_Mascot',{act:['trickWin']}],['bandit-fail','Прострел шляпы','Bandito_Mascot',{act:['trickFail']}]]],
 ['symbols','Символы',3,1,BGC,[['revolver','Пистолет','Bandito_Revolver'],['cart','Вагонетка','Bandito_GoldCart'],['bag','Мешок','Bandito_GoldBag'],['pickaxe','Кирка','Bandito_Pickaxe'],['whiskey','Виски','Bandito_Whiskey'],['wild','WILD','Bandito_Wild',{act:['activation','activation2','activation3']}]]],
 ['letters','Буквы',4,1,BGC,['A','K','Q','J'].map(c=>['letter-'+c.toLowerCase(),'Буква '+c,'Letter_'+c,{after:'idle_damaged'}]),[['wood','Дерево'],['paint','В краске']]],
 ['jackpots','Таблички джекпотов',2,2,BGC,J.map(([k,v],i)=>['label-'+k,k.toUpperCase(),'Label_'+cap(k),{label:k,v,i}]),[['gold','Золотая надпись'],['color','Цветная надпись']]],
 ['coins','Монеты и магнит',3,1,BGC,[...J.map(([k])=>['coin-'+k,'Монета '+k.toUpperCase(),cap(k),{sec:1}]),['coin','Монета с числом','Coin',{skins:[1,2,3,5,7,10,15].map(n=>['v'+n,n]),skin:'v5'}],['magnet','Магнит','Bandito_Collector']],[['color','Цветная надпись'],['gold','Золотая надпись']]],
 // поле: монеты [столбец, ряд, что лежит], ряды магнитов, end: чем кончается сбор (vanish магнит лопается, calm остаётся, как в бонуске)
 ['magnets','Магнит и лассо',3,4/3,BGC,[
  ['mag-one','Одна монета','',{f:[[0,1,'v5']],m:[1],end:'vanish'}],
  ['mag-few','Несколько монет по очереди','',{f:[[0,0,'v3'],[2,1,'v10'],[0,2,'v7']],m:[1],end:'vanish'}],
  ['mag-jack','Монета джекпота','',{f:[[2,0,'grand']],m:[1],end:'vanish'}],
  ['mag-two','Два магнита ловят одну монету','',{f:[[0,1,'v15']],m:[0,2],end:'vanish'}],
  ['mag-all','Монеты со всех сторон','',{f:[[0,0,'v2'],[2,0,'major'],[0,1,'v5'],[2,1,'v3'],[0,2,'mini'],[2,2,'v10']],m:[1],end:'vanish'}],
  ['mag-stay','Магнит остаётся с суммой, как в бонуске','',{f:[[2,0,'v7'],[0,2,'minor'],[2,2,'v5']],m:[1],end:'calm'}]]],
 ['reel','Пули и спин',2,4/3,BGC,[['bullets','Нагнетание с пулями','Reel_Anticipation_Bullets',{reel:1}],['spin','Кнопка спина','Spin_Drum',{skins:[['spin_long','Обычный спин'],['spin_short','Турбо']],skin:'spin_long',modes:1}]]],
 ['wins','Винскрины',2,4/3,'01_Layer_10',J.map((_,i)=>{const k=['big','mega','super','epic'][i];return['win-'+k,cap(k)+' Win','',{win:k,v:[150,375,750,1250][i]}]})],
];
let core,BB={},WIN;const LOW=innerWidth<=700,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const get=async f=>{const r=await fetch('data/'+f+'?v='+V);if(!r.ok)throw new Error(f+' '+r.status);return r},json=async f=>(await get(f)).json(),clamp=x=>Math.min(1,Math.max(0,x));
const mix=(a,b)=>a&&b?[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]:a||b;
class Item{
 constructor([id,name,rig,o={}],sec){Object.assign(this,{id,name,rig,sec,o,bg:sec[4],fx:[],shots:[],n:0,run:!still,skin:o.skin??(sec[6]&&(sec[0]!=='coins'||o.sec)?sec[6][0][0]:null)})}
 init(){
  if(this.o.win){this.p=createBanditoWin3(S,WIN);this.p.play(this.o.win,this.o.v,WD[this.o.win]);for(let i=0;i<900&&this.p.phase!=='loop';i++)this.p.update(1/30);return} // покой экрана: он уже раскрыт
  this.make();if(this.o.reel)this.sy=['Bandito_GoldBag','Letter_A','Bandito_Revolver','Letter_K','Bandito_GoldCart'].map(n=>{const a=core.make(n);if(a.sk.data.findSkin('wood'))a.sk.setSkinByName('wood');a.sk.setSlotsToSetupPose();a.st.setAnimation(0,'idle',true);a.st.update(0);a.st.apply(a.sk);a.sk.update(0);a.q=CELL[n];return a})}
 make(){this.a=core.make(this.o.label&&this.skin==='color'?this.rig.replace('Label_','LabelC_'):this.rig);this.a.st.data.defaultMix=0;this.dress();this.a.st.addListener({event:(e,v)=>this.event(v.data.name,v.stringValue||'')});this.rest()}
 dress(){const d=this.a.sk.data;if(this.skin&&!this.o.modes&&d.findSkin(this.skin)){this.a.sk.setSkinByName(this.skin);this.a.sk.setSlotsToSetupPose()}}
 setSkin(k){if(this.skin===k)return;this.skin=k;if(this.o.modes)return this.press();if(!this.a)return;if(!this.o.label)return this.dress();const c=this.clip,t=this.e.trackTime;this.make();if(c!=='idle'){this.set(c,false);this.e.trackTime=t}}
 set(n,loop){this.a.sk.setToSetupPose();this.clip=n;this.e=this.a.st.setAnimation(0,n,loop);this.e.mixDuration=0;this.a.st.apply(this.a.sk);this.a.sk.update(0)}
 rest(){this.on=false;this.hold=0;if(this.o.reel){this.set('start',false);this.off=1;this.v0=0}else{this.set('idle',true)}}
 press(){if(!this.a&&!this.p)return;this.run=true;this.fx=[];this.shots=[];this.hold=0;this.snap=0;
  if(this.p)return this.p.play(this.o.win,this.o.v,WD[this.o.win]);this.on=true;
  if(this.o.reel){this.off=0;this.k=0;this.set('start',false);return}
  const a=this.o.act||['activation'];this.set(this.o.modes?this.skin:a[this.n++%a.length],false)}
 boom(n,x,y,s,o={}){if(!core.sk[n])return;const e=core.make(n);e.L=e.st.setAnimation(0,'play',false).animation.duration;if(o.t0)e.st.tracks[0].trackTime=o.t0;this.fx.push({e,x,y,s,t:0,L:(o.t1||e.L)-(o.t0||0),lay:1,...o})}
 // выстрелы, искры и огонь табличек запускают события рига, как в игре
 event(n,s){if(!this.o.label)return;const a=s.split(',');
  if(n==='shot'){const g=GUN[(this.gn=(this.gn||0)+1)&1];this.shots.push({a:[g[0],g[1]-this.o.i*126],b:[+a[0]*LS,LY-a[1]*LS],t:0})}
  else if(n==='fx')this.boom(a[0],a[1]*LS,LY-a[2]*LS,+a[3],{r:+a[4],lay:+a[5],sx:+a[6]||1,sy:+a[7]||1,t0:+a[8]||0,t1:+a[9]||0,sp:+a[10]||1})}
 step(dt){if(this.p){if(this.run)this.p.update(dt);return}
  if(!this.run)dt=0;const a=this.a;if(!this.off){a.st.update(dt);a.st.apply(a.sk);a.sk.update(dt)}
  for(const f of this.fx){const w=f.t;f.t+=dt*(f.sp||1);f.e.st.update(f.t-w);f.e.st.apply(f.e.sk)}this.fx=this.fx.filter(f=>f.t<f.L);for(const s of this.shots)s.t+=dt;this.shots=this.shots.filter(s=>s.t<.13);
  if(this.o.reel){const go=this.on&&this.clip!=='stop'?1:0;this.v0+=(go*11-this.v0)*(1-Math.exp(-dt*(go?6:9)));this.y=(this.y||0)+this.v0*dt;if(!go&&this.v0<3){const k=1-Math.exp(-dt*10),r=Math.ceil(this.y-.12);this.v0=0;this.y+=(r-this.y)*k}}
  if(!this.on)return;if(this.o.after===this.clip){if((this.hold-=dt)<=0){this.snap=1;this.rest()}return} // буква с пробоинами мягко сменяется целой
  if(this.e.trackTime<this.e.animation.duration)return;
  if(this.o.reel){if(this.clip==='start'||this.clip==='loop'&&this.e.animation.duration*++this.k<2.4)this.set('loop',false);else if(this.clip==='loop')this.set('stop',false);else this.rest();return}
  if(this.o.after){this.set(this.o.after,true);this.hold=.6;return}
  if(!this.fx.length)this.rest()}
 // рамка: покой вместе с активацией, чтобы ничего не обрезалось и масштаб не прыгал
 get box(){if(this.bx)return this.bx;if(this.o.reel)return this.bx=[-680,-350,230,350];if(this.o.after)return this.bx=[-1240,-1240,1240,1240];const b=BB[this.id]||{};let r;for(const k in b)if(this.o.modes||k==='idle'||k.startsWith('activation'))r=mix(r,b[k]);return this.bx=r||[-700,-700,700,700]}
 draw(W,H,dt){const cv=core.cv,gl=core.gl;if(cv.width<W||cv.height<H){cv.width=Math.max(cv.width,W);cv.height=Math.max(cv.height,H)}
  core.begin(W,H);gl.viewport(0,0,W,H);
  if(Array.isArray(this.bg)){gl.clearColor(...this.bg.map(v=>v/255),1);gl.clear(gl.COLOR_BUFFER_BIT)}else{const i=core.img[this.bg],k=Math.max(W/i.w,H/i.h),h=i.h*k;core.h=H;core.pic(this.bg,{x:(W-i.w)/2,y:(H-h)*(this.p?.35:.5)+(h-i.h)/2,s:k})}core.h=0;
  if(this.p){core.view(this.p.view(W,H));this.p.draw(core.batch,core.sr);core.end();return}
  const b=this.box,q=W/H,p=1.05;let w=(b[2]-b[0])*p,h=(b[3]-b[1])*p;const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;if(w/h<q)w=h*q;else h=w/q;core.view([w,h,cx,cy]);
  const lay=l=>{for(const f of this.fx)if(f.lay===l){const r=f.e.sk.getRootBone();r.rotation=f.r||0;r.scaleX=f.sx||1;r.scaleY=f.sy||1;core.spine(f.e,f.x,f.y,f.s,(f.t0?Math.min(1,f.t/.07):1)*(f.t1?clamp((f.L-f.t)/.12):1))}};
  if(this.o.label){const n=PLATE[this.o.label],i=core.img[n],T=this.e.trackTime,D=this.e.animation.duration,e=this.clip!=='idle'?Math.max(0,Math.min(1,T*8,(D-T)*4)):0;
   if(e)core.fx('glow',0,-34*PL,600*PL,380*PL,.85*e,[1,.6,.18],0,1);core.pic(n,{x:-i.w/2,y:-i.h/2,s:PL,c:1+.22*e});core.text(String(this.o.v),0,2*PL,42*PL);lay(-1);core.spine(this.a,.35*.963,LY,LS);lay(0);lay(1);
   for(const s of this.shots){const u=Math.min(1,s.t/.07),dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],d=Math.hypot(dx,dy),r=Math.atan2(dy,dx),z=Math.max(0,u-.45),a=s.t<.07?1:1-(s.t-.07)/.06,m=(u+z)/2;core.fx('glow',s.a[0]+dx*m,s.a[1]+dy*m,d*(u-z)*1.5+20,34,.9*a,[1,.55,.12],r,1);core.fx('glow',s.a[0]+dx*m,s.a[1]+dy*m,d*(u-z)*1.3+14,12,a,[1,.95,.75],r,1)}}
  else if(this.o.reel)this.reel(W,H,w,h,cx,cy);
  else{const t=this.e.trackTime;if(this.id==='cart'&&this.clip==='activation'&&t>.1&&t<1.1){const[k,X0,Y0]=CELL.Bandito_GoldCart,Q=1/k,u=(a,b)=>clamp((t-a)/(b-a)),X=v=>(v-X0)*Q; // вагонетка уезжает за мягкие края ячейки
    core.fade={from:'cellEdge',to:'wheel_frontR',x:[X(1-CW/2),X(CW/2-1),(1+45*u(.1,.24)*(1-u(.6,.74)))*Q],top:null}}
   core.spine(this.a,0,0,1);core.fade=null}
  core.end()}
 // поле 3 на 3: два барабана уже стоят, третий крутится под пулями
 reel(W,H,w,h,cx,cy){const gl=core.gl,f=core.img[FRAME],c=core.img[CELLPIC],P=174,y0=this.y||0,o=y0-Math.floor(y0),b0=Math.floor(y0),N=this.sy.length,X=-1.25;
  for(let q=0;q<3;q++)for(let r=-1;r<2;r++)core.pic(CELLPIC,{x:X-q*235-c.w/2,y:r*P-c.h/2});
  for(let q=1;q<3;q++)for(let r=-1;r<2;r++){const s=this.sy[(r+1+q*2)%N];core.spine(s,X-q*235+s.q[1],r*P+s.q[2],s.q[0])}
  core.batch.flush();gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.round((X-c.w/2-cx+w/2)/w*W),Math.round((-P*1.5-cy+h/2)/h*H),Math.round(c.w/w*W),Math.round(P*3/h*H));
  const g=this.v0>4?3:1;for(let r=-2;r<3;r++){const s=this.sy[(((r-b0)%N)+N)%N];for(let i=0;i<g;i++)core.spine(s,X+s.q[1],(r+o)*P+s.q[2]+(i-(g-1)/2)*this.v0*3.2,s.q[0],g>1?.42:1)}
  core.batch.flush();gl.disable(gl.SCISSOR_TEST);core.pic(FRAME,{x:f.x-955.75,y:f.y-609});if(!this.off)core.spine(this.a,0,0,1)}
}
const FX=[484.5,720.5,954.5].map(x=>x-720.5),FY=[435,610,783].map(y=>y-609),AMT={grand:1000,major:150,minor:50,mini:25},CS=.1912;
// магнит ловит монеты лассо: порядок и времена повторяют ropes, ropeStep и vanish из game.js макета 54
class Field{
 constructor([id,name,,o],sec){Object.assign(this,{id,name,sec,o,bg:sec[4],run:!still,need:['Bandito_Collector',...new Set(o.f.map(c=>c[2][0]==='v'?'Coin':cap(c[2])))]})}
 mk(n,skin){const o=core.make(n);o.st.data.defaultMix=.15;if(skin&&o.sk.data.findSkin(skin))o.sk.setSkinByName(skin);o.sk.setSlotsToSetupPose();o.st.setAnimation(0,'idle',true);return o}
 init(){this.a=1;this.reset()}
 reset(){this.seq=null;this.wait=0;this.fx=[];this.ropes=[];this.fs=[];this.mags=this.o.m.map(r=>({r,o:this.mk('Bandito_Collector')}));this.coins=this.o.f.map(([c,r,k],i)=>{const o=k[0]==='v'?this.mk('Coin',k):this.mk(cap(k),'color');o.st.tracks[0].trackTime=i*.7;return{c,r,k,o}});this.move(0)}
 press(){if(!this.a)return;this.run=true;this.snap=1;this.reset();this.seq=this.play()}
 boom(n,x,y,s,o={}){if(!core.sk[n])return;const e=core.make(n);e.L=e.st.setAnimation(0,'play',false).animation.duration;this.fx.push({e,x,y,s,r:0,lay:1,t:0,...o})}
 *play(){for(const m of this.mags){m.o.st.setAnimation(0,'activation',false).timeScale=1.25;m.o.st.addAnimation(0,'pull',true,0)}yield .45;let n=0;
  const L=[...this.coins];for(const x of L)for(let i=0;i<this.mags.length;i++){this.rope(x,this.mags[i],!n,i===this.mags.length-1);yield(n++?0:.42)+(AMT[x.k]?.4:.34)}
  while(this.ropes.length)yield .03;yield .25;
  if(this.o.end==='calm'){for(const m of this.mags){m.o.st.addAnimation(0,'release',false,0);m.o.st.addAnimation(0,'idle',true,0)}yield 2.6}
  else for(const m of this.mags){m.o.st.setAnimation(0,'vanish',false).mixDuration=.05;yield .34;this.fs.push({v:m.sum,x:FX[1],y:FY[m.r]+34,t:0,l:.75});m.sum=0;yield .3;this.boom('Smoke_Ring',FX[1],FY[m.r],.65,{lay:0});this.boom('Spark_Bloom',FX[1],FY[m.r],.85);yield .08;m.gone=1}
  yield 1;this.snap=1;this.reset()}
 rope(x,m,first,end){const a=core.make('Coin_Vanish'),dx=FX[1]-FX[x.c],dy=FY[x.r]-FY[m.r],d=a.sk.data;a.sk.setSkin(d.findSkin(x.k+'_color')||d.findSkin(x.k));const an=d.findAnimation(first?'lassoFirst':'lasso');
  const o={x,m,end,sk:a.sk,an,ev:an.timelines.filter(t=>t instanceof S.EventTimeline).flatMap(t=>t.events),X:FX[x.c],Y:FY[x.r],rot:Math.atan2(dy,dx)*57.29578,len:Math.hypot(dx,dy)/191.2,t:0,last:-1,live:end};
  if(!x.still){x.still=1;const e=x.o.st.setAnimation(0,'idle',true);e.timeScale=0;e.mixDuration=.2}this.ropes.push(o);this.pull(o,0)}
 pull(o,dt){o.t+=dt;const t=Math.min(o.t,o.an.duration),sk=o.sk;sk.setToSetupPose();const b=sk.findBone('aim');b.rotation=o.rot;b.scaleX=o.len;o.an.apply(sk,0,t,false,null,1,S.MixBlend.setup,S.MixDirection.mixIn);
  // первые .22 с стоит живая монета, к .32 её сменяет монета лассо в той же позе, к .42 свечение
  const mx=clamp((t-.22)/.1),gl=clamp((t-.32)/.1);sk.findSlot('coin').color.a*=mx;sk.findSlot('glow').color.a*=o.end?gl:0;
  if(o.live){if(gl>=1){o.live=false;o.x.gone=1}else if(gl>0)for(const q of o.x.o.sk.slots)if(q.data.blendMode===S.BlendMode.Additive)q.color.a*=1-gl}
  for(const e of o.ev)if(e.time>o.last&&e.time<=t){const n=e.data.name;if(n==='fx'){const[f,l,x,y,s,r]=e.stringValue.split(',');this.boom(f,o.X+x*CS,o.Y-y*CS,s*CS,{r:+r,lay:l==='back'?5:1})}else if(n==='catch')o.low=1;
   else if(n==='hit'&&!o.done){o.done=1;const m=o.m;m.sum=(m.sum||0)+(AMT[o.x.k]||+o.x.k.slice(1));m.hit=1;m.o.st.setAnimation(1,'hit',false).mixDuration=0;this.boom('Spark_Hit',FX[1]-52*Math.sign(FX[1]-o.X),FY[m.r],.75,{r:o.rot+180});this.fs.push({x:FX[1],y:FY[m.r],t:0,l:.28});if(AMT[o.x.k])this.boom('Energy_Nova',FX[1],FY[m.r],.95)}}
  o.last=t;return o.t<o.an.duration}
 move(dt){for(const m of this.mags){m.hit=Math.max(0,(m.hit||0)-dt*4);m.o.st.update(dt);m.o.st.apply(m.o.sk);m.o.sk.update(dt)}
  for(const x of this.coins)if(!x.gone){x.o.st.update(dt);x.o.st.apply(x.o.sk);x.o.sk.update(dt)}
  this.ropes=this.ropes.filter(o=>this.pull(o,dt));for(const f of this.fx){f.t+=dt;f.e.st.update(dt);f.e.st.apply(f.e.sk)}this.fx=this.fx.filter(f=>f.t<f.e.L);for(const f of this.fs)f.t+=dt;this.fs=this.fs.filter(f=>f.t<f.l)}
 step(dt){if(!this.run)return;if(this.seq){this.wait-=dt;for(let n=0;this.seq&&this.wait<=0&&n<50;n++){const y=this.seq.next();if(y.done)break;this.wait+=y.value}}this.move(dt)}
 draw(W,H){const cv=core.cv,gl=core.gl;if(cv.width<W||cv.height<H){cv.width=Math.max(cv.width,W);cv.height=Math.max(cv.height,H)}core.begin(W,H);gl.viewport(0,0,W,H);gl.clearColor(...this.bg.map(v=>v/255),1);gl.clear(gl.COLOR_BUFFER_BIT);core.h=0;const h=Math.max(690,740/(W/H));core.view([h*W/H,h,0,0]);
  const c=core.img[CELLPIC];for(const x of FX)for(const y of FY)core.pic(CELLPIC,{x:x-c.w/2,y:y-c.h/2});
  const lay=l=>{for(const f of this.fx)if(f.lay===l){f.e.sk.getRootBone().rotation=f.r;core.spine(f.e,f.x,f.y,f.s)}},ropes=l=>{for(const o of this.ropes)if(!!o.low===l)core.spine(o,o.X,o.Y,CS)};
  lay(0);for(const x of this.coins)if(!x.gone)core.spine(x.o,FX[x.c],FY[x.r],CS);lay(5);ropes(true);
  for(const m of this.mags)if(!m.gone)core.spine(m.o,FX[1],FY[m.r],CS);for(const m of this.mags)if(!m.gone&&m.sum)core.face(m.o,String(m.sum),350*(1+.22*m.hit),12);ropes(false);lay(1);
  for(const f of this.fs){const u=f.t/f.l;if(f.v)core.text(String(f.v),f.x,f.y-34*u,66*(1+.55*Math.sin(Math.min(1,u*2)*Math.PI/2)),Math.min(1,(1-u)*2.5));else core.fx('glow',f.x,f.y,170+190*u,170+190*u,.75*(1-u),[1,.72,.28],0,1)}core.end()}
}
const paint=it=>{const c=it.cv,d=Math.min(devicePixelRatio||1,1.5),W=Math.round(c.clientWidth*d),H=Math.round(c.clientHeight*d);if(!W||!H)return;const now=performance.now(),dt=Math.min(.05,(now-(it.last??now))/1000);it.last=now;
 if(!it.a&&!it.p){it.init();it.v.classList.add('ok')}it.step(dt);it.draw(W,H,dt);if(c.width!==W||c.height!==H){c.width=W;c.height=H}const x=c.getContext('2d');
 if(it.snap===1){const o=it.old??=document.createElement('canvas');o.width=W;o.height=H;o.getContext('2d').drawImage(c,0,0);it.snap=.999}
 x.drawImage(core.cv,0,core.cv.height-H,W,H,0,0,W,H);if(it.snap>0){x.globalAlpha=it.snap;x.drawImage(it.old,0,0);x.globalAlpha=1;it.snap=Math.max(0,it.snap-dt/.35)}};
const all=[],seen=new Set,io=new IntersectionObserver(es=>es.forEach(e=>{const it=e.target.it;e.isIntersecting?seen.add(it):seen.delete(it);it.last=undefined}),{rootMargin:'40px'});
const chips=(box,list,cur,fn)=>{const b=list.map(([k,t])=>{const e=el('button',box,{textContent:t});e.onclick=()=>{show(k);fn(k)};return[k,e]}),show=k=>b.forEach(([x,e])=>{e.classList.toggle('on',x===k);e.setAttribute('aria-pressed',x===k)});show(cur)};
for(const s of SEC){const[id,t,n,r,,items,sk]=s,e=el('section',$('m'),{id}),h=el('div',e,{className:'t'});el('h2',h,{textContent:t});el('a',$('nav'),{href:'#'+id,textContent:t});const g=el('div',e,{className:'grid'+(n===2||id==='magnets'?' one':'')});g.style.setProperty('--n',n);g.style.setProperty('--r',r);const mine=[];
 for(const d of items){const it=new(d[3]?.f?Field:Item)(d,s);all.push(it);mine.push(it);const a=el('article',g),v=it.v=el('button',a,{className:'v'});v.setAttribute('aria-label',it.name+', запустить активацию');it.cv=el('canvas',v);el('i',v);v.it=it;v.onclick=()=>it.press();el('h3',a,{textContent:it.name});if(it.o.skins)chips(el('div',a,{className:'c'}),it.o.skins,it.skin,k=>it.setSkin(k))}
 if(sk)chips(el('div',h,{className:'c'}),sk,sk[0][0],k=>mine.forEach(i=>i.o.skins||id==='coins'&&!i.o.sec||i.setSkin(k)))}
const fail=e=>{console.error(e);$('er').hidden=false;$('er').textContent='Часть анимаций не загрузилась: '+e.message+'. Обновите страницу.'};
try{core=window.CORE=new Core(document.createElement('canvas'));window.ITEMS=all;let D;[D,BB]=await Promise.all([json('base.json'),json('bounds.json')]);
 for(const v of Object.values(D.img))v.src='data/'+v.src+'?v='+V;D.pages=D.pages.map(p=>'data/'+p+'?v='+V);await core.load(D);
 await core.loadWin(D.wfx,()=>0); // огонь табличек
 const gl=core.gl,big=new Set(D.rigs),ready=n=>core.sk[n]&&!big.has(n);
 const rig=async n=>{const[{j,a:at},im]=await Promise.all([json(`rig/${n}.json`).then(v=>gunzip(v.z)).then(JSON.parse),loadImg(`data/rig/${n}${LOW?'_s':''}.webp?v=${V}`)]);const a=new S.TextureAtlas(at);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);for(const p of a.pages){p.minFilter=9987;p.setTexture(new S.GLTexture(core.ctx,im,true))}gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);core.sk[n]=new S.SkeletonJson(new S.AtlasAttachmentLoader(a)).readSkeletonData(j);big.delete(n)};
 const can=it=>it.need?it.need.every(ready):it.o.win?!!WIN:it.o.reel?ready('Letter_A')&&ready('Letter_K')&&['Bandito_GoldBag','Bandito_GoldCart','Bandito_Revolver'].every(ready):ready(it.rig);
 const loop=()=>{if(!window.QA_STOP)for(const it of seen)if(can(it))paint(it);requestAnimationFrame(loop)};for(const it of all)io.observe(it.v);requestAnimationFrame(loop);if(location.hash)$(location.hash.slice(1))?.scrollIntoView();
 const q=[...D.rigs],bad=[];await Promise.all([1,2,3].map(async()=>{while(q.length){const n=q.shift();try{await rig(n)}catch(e){try{await rig(n)}catch(e){bad.push(e)}}}}));if(bad.length)fail(bad[0]);
 const W=await json('win.json');for(const v of Object.values(W))for(const k in v.p)v.p[k]=v.p[k].startsWith('data:')?v.p[k]:'data/'+v.p[k]+'?v='+V;WIN=await core.loadWin(W,(s,d)=>d);window.WINREADY=1}catch(e){fail(e)}
})();

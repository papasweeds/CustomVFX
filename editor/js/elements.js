"use strict";
// Procedural elements (fire, water, smoke, sparks, energy…) with their own controls, like the coin studio.
// The effect itself is an ordinary Spine package in effects/spine/el_*/. Its settings live in one string, P.elem,
// so undo, presets and links keep them. Shape settings rebuild the meshes in workers (editor/elements/), the rest
// is applied to the loaded skeleton right away. K.raw always gives the finished Spine JSON, so every export works.
const Elements=(()=>{
  const COMMON=[["size","Размер",.3,2,.05,1],["w","Ширина",.5,2,.05,1],["h","Высота",.5,2,.05,1],["rot","Поворот, °",-180,180,1,0]];
  const GLOW=["glow","Сила свечения",0,2.5,.05,1],DETAIL=["detail","Детальность, %",10,100,5,100],FPS=["fps","FPS",6,60,1,60];
  const RAMPS=[["Огонь","#b81800","#ff6a10","#ffc030","#fff4c0"],["Вода","#0b4a7a","#1f9ed8","#7fdcf0","#ffffff"],["Яд","#1f5a12","#4fb51e","#b4ec3c","#f6ffd0"],["Магия","#4a16a8","#9440ff","#dd8cff","#fff0ff"],["Золото","#7a3c00","#d98a10","#ffd24a","#fff8d8"],["Кровь","#4a0008","#b3101c","#ff5a4a","#ffe0d8"],["Дым","#5d6068","#9a9da6","#d4d6dc","#ffffff"]];
  // settings of the common Spine panel that never reach the Spine file: the element has its own, exported ones
  const skip=["kSize","spTint","kC1","kGlow"];
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),lim=v=>v<0?0:v>1?1:v,h2=v=>Math.round(lim(v)*255).toString(16).padStart(2,"0");
  const fmt=v=>String(+(+v).toFixed(2)),big=v=>Math.round(v).toLocaleString("ru-RU"),dot=(v,n)=>v.toFixed(n).replace(".",",");
  let wire=0,busyFor=null,infoT=0;
  // ----- settings: only what differs from the defaults is stored
  const defs=e=>({common:Object.fromEntries([...COMMON,GLOW,DETAIL,FPS].map(c=>[c[0],c[5]]).concat([["flip",false]])),colors:Object.fromEntries(e.colors.map(c=>[c[0],c[2]])),shape:Object.fromEntries(e.shape.map(s=>[s[0],s[5]]).concat(e.text?[[e.text[0],e.text[2]]]:[]))});
  const ranges=e=>({common:[...COMMON,GLOW,DETAIL,FPS],colors:[],shape:e.shape});
  function read(e,text){
    const s=defs(e),R=ranges(e);let o={};try{o=JSON.parse(text||"{}")||{}}catch{}
    for(const g in s)for(const k in s[g]){
      let v=o[g]&&o[g][k];if(typeof v!==typeof s[g][k])continue;
      if(g==="colors"){if(!/^#[0-9a-f]{6}$/i.test(v))continue}
      else if(typeof v==="number"){const r=R[g].find(q=>q[0]===k);if(!r||!isFinite(v))continue;v=Math.max(r[2],Math.min(r[3],v))}
      else if(typeof v==="string")v=v.replace(/[^\x20-\x7e]/g,"").slice(0,12)||s[g][k];
      s[g][k]=v}
    return s}
  function write(e,s){const d=defs(e),o={};for(const g in d)for(const k in d[g])if(s[g][k]!==d[g][k])(o[g]=o[g]||{})[k]=s[g][k];return Object.keys(o).length?JSON.stringify(o):""}
  // ----- the package: base skeleton plus versions made from it
  const NEUTRAL={size:1,w:1,h:1,rot:0,flip:false,glow:1};
  function wrap(E,json,K){
    const e=E.el.e;K.names=json.slots.map(s=>s.name);K.json=json;K.camera=K.bounds=E.el.cam;
    K.role=json.slots.map(s=>{const c=e.colors.find(q=>q[3].test(s.name));return c?{k:c[0],d:rgb(c[2]),b:SPL.hex(s.color).slice(0,3)}:null});
    K.glows=json.slots.map(s=>!!(e.glow&&e.glow.test(s.name)));K.root=(json.bones[0].rotation||0);
    Object.defineProperty(K,"raw",{get:()=>bake(E,K),configurable:true});return K}
  function make(E,json){const K=SPL.parse(json);Object.assign(K.img,E.el.img);return wrap(E,json,K)}
  function attach(E,K){
    const j=K.rawFile||K.raw,{x=0,y=0,width,height}=j.skeleton,e=EFFECTS.find(q=>q.id===E.m.element);delete K.raw;
    E.el={e,cam:[x,y,x+width,y+height],img:{...K.img},shapes:new Map(),lite:new Map(),key:null,fail:""};
    wrap(E,j,K);E.el.base=K;live(K,NEUTRAL,{},e);E.el.cam=K.camera=K.bounds=camera(E,K);return K}
  // the camera holds the drawing at its default size, so the size sliders are visible
  // what the meshes cover over the whole animation, without the soft glow around them
  function box(K){let b=[1e9,1e9,-1e9,-1e9];for(let f=0;f<24;f++){const st=SPL.pose(K,(f+.5)/24*K.dur);K.slots.forEach((s,i)=>{const a=st.att[i]&&K.atts[i][st.att[i]];if(!a||a.type!=="mesh"||st.col[i][3]<.05)return;const V=SPL.verts(K,i,st);for(let q=0;q<V.length;q+=2)b=[Math.min(b[0],V[q]),Math.min(b[1],V[q+1]),Math.max(b[2],V[q]),Math.max(b[3],V[q+1])]})}return b[2]>b[0]?b:SPL.bounds(K,24)}
  function camera(E,K){const s=K.json.skeleton,c=[s.x,s.y,s.x+s.width,s.y+s.height];if(E.m.screen)return c;
    const b=box(K),px=(b[2]-b[0])*.06,py=(b[3]-b[1])*.06;return[b[0]-px,b[1]-py,b[2]+px,b[3]+py]}
  // colour, glow, size and turn: no rebuilding
  function live(K,c,colors,e){
    const B=K.bones[0];B.sx=c.size*c.w*(c.flip?-1:1);B.sy=c.size*c.h;B.r=K.root+c.rot;
    K.el=K.role.map((r,i)=>{const h=r&&colors[r.k],d=r&&e.colors.find(q=>q[0]===r.k)[2],p=h&&h!==d?rgb(h):null;
      return p||K.glows[i]&&c.glow!==1?{c:p&&p.map((v,q)=>lim(v+r.b[q]-r.d[q])),a:K.glows[i]?c.glow:1}:null})}
  const neutral=(K,fn)=>{const B=K.bones[0],k=[B.sx,B.sy,B.r,K.el,K.ov];B.sx=B.sy=1;B.r=K.root;K.el=K.ov=null;try{return fn()}finally{[B.sx,B.sy,B.r,K.el,K.ov]=k}};
  // the finished Spine JSON: colours in the slots and their keys, size and turn on the root bone
  function bake(E,K){
    const j={...K.json},B=K.bones[0],r4=v=>Math.round(v*1e4)/1e4,el=K.el||[];
    const at=new Map(j.slots.map((s,i)=>[s.name,el[i]])),hex=(h,o)=>{const v=SPL.hex(h||"ffffffff"),q=o.c||v;return h2(q[0])+h2(q[1])+h2(q[2])+h2(v[3]*o.a)};
    j.bones=j.bones.map((b,i)=>{if(i)return b;const o={...b};for(const [k,v,d] of [["rotation",B.r,0],["scaleX",B.sx,1],["scaleY",B.sy,1]])if(Math.abs(v-d)>1e-6)o[k]=r4(v);else delete o[k];return o});
    j.slots=j.slots.map((s,i)=>el[i]?{...s,color:hex(s.color,el[i])}:s);
    j.animations=Object.fromEntries(Object.entries(j.animations).map(([n,A])=>[n,!A.slots?A:{...A,slots:Object.fromEntries(Object.entries(A.slots).map(([s,T])=>{const o=at.get(s);return[s,o&&T.rgba?{...T,rgba:T.rgba.map(k=>({...k,color:hex(k.color,o)}))}:T]}))}]));
    return j}
  // ----- frames where each mesh is seen, for thinning its outline without tearing it in motion
  function sample(K){
    if(K.poses)return K.poses;const j=K.json,A=Object.values(j.animations)[0],at=new Map(),out=new Map(),D=K.dur,skin=j.skins[0].attachments;
    const add=(t,s,a)=>{const k=Math.min(D-1e-4,Math.max(0,t)).toFixed(4);if(!at.has(k))at.set(k,new Map());at.get(k).set(s,a)};
    for(const sl of j.slots){
      const tl=A.slots&&A.slots[sl.name]&&A.slots[sl.name].attachment,keys=tl?tl.map(k=>[k.time||0,k.name]):[];if(!keys.length||keys[0][0]>0)keys.unshift([0,sl.attachment]);
      const seen={};keys.forEach(([t,a],i)=>{
        const m=a&&skin[sl.name]&&skin[sl.name][a];if(!m||!m.uvs)return;const e=i+1<keys.length?keys[i+1][0]:D;if(e<=t)return;
        let d=null;if(A.attachments)for(const g of Object.values(A.attachments))d=d||(g[sl.name]&&g[sl.name][a]&&g[sl.name][a].deform);
        if(d){const T=d.map(q=>q.time||0).filter(q=>q>=t-1e-6&&q<e-1e-6);T.forEach((q,i)=>{add(q+1e-4,sl.name,a);if(i+1<T.length&&T[i+1]-q>.02)add((q+T[i+1])/2,sl.name,a)});add(t+1e-4,sl.name,a);add(e-2e-3,sl.name,a)}
        else if((seen[a]=(seen[a]||0)+1)<3){const l=e-t;for(const u of l>.15?[.02,.5,.98]:[.5])add(t+l*u,sl.name,a)}})}
    neutral(K,()=>{for(const [t,S] of at){const st=SPL.pose(K,+t);K.slots.forEach((s,i)=>{const a=S.get(s.name);if(!a||st.att[i]!==a)return;const V=Float32Array.from(SPL.verts(K,i,st)),k=s.name+"/"+a;out.has(k)?out.get(k).push(V):out.set(k,[V])})}});
    return K.poses=out}
  function lite(E,F,detail,fps){
    if(detail>=100&&fps>=60)return F;F.lite=F.lite||new Map();const key=detail+"/"+fps;
    if(!F.lite.has(key)){if(F.lite.size>3)F.lite.delete(F.lite.keys().next().value);
      const b=F.box=F.box||neutral(F,()=>E.m.screen?E.el.cam:box(F)),tol=Math.sqrt((b[2]-b[0])*(b[3]-b[1]))*.012*((100-detail)/90)**1.6;let j=F.json;
      if(detail<100)sample(F);if(fps<60)j=Lite.slow(j,fps,F.dur);if(detail<100)j=Lite.make(j,F.poses,tol);
      const K=make(E,j);K.dur=F.dur;K.anims.forEach((a,i)=>a.dur=F.anims[i].dur);F.lite.set(key,K)}
    return F.lite.get(key)}
  // ----- called before every build and draw of the effect: picks the skeleton for the settings in P
  function sync(E){
    const L=E.el,text=P.elem||"";let s=L.state;if(L.text!==text||!s){s=L.state=read(L.e,text);L.text=text}
    const shape=JSON.stringify(s.shape)===JSON.stringify(defs(L.e).shape)?"":JSON.stringify(s.shape);
    let F=shape?L.shapes.get(shape):L.base;
    if(!shape){if(L.wait){L.wait=null;Pool.stop();busy(E,"")}}
    if(!F){want(E,shape,s.shape);F=L.shown||L.base}else L.shown=F;
    const K=lite(E,F,s.common.detail,s.common.fps);live(K,s.common,s.colors,L.e);
    if(E.K!==K){E.K=K;E.ed=null;E.edSrc=null;for(const k in FX)if(FX[k].sp===E.m.id)CTX[k].dirty=true;if(typeof cur!=="undefined"&&CTX[cur]&&FX[cur].sp===E.m.id)info(E)}
    L.full=F}
  // one shape is computed at a time; a newer one replaces it after a short pause in dragging
  function want(E,key,v){
    const L=E.el;if(L.wait&&L.wait.key===key||L.fail===key)return;clearTimeout(L.timer);Pool.stop();
    const w=L.wait={key};w.done=new Promise(r=>w.ok=r);busy(E,"Пересчитываю рисунок",.03);
    L.timer=setTimeout(async()=>{
      try{const j=await Pool.run(L.e,{...v},(a,b)=>L.wait===w&&busy(E,"Пересчитываю рисунок",Math.max(.05,a/b)));
        if(!j||L.wait!==w){w.ok();return}
        if(L.shapes.size>4)L.shapes.delete(L.shapes.keys().next().value);L.shapes.set(key,make(E,j));L.wait=null;busy(E,"")}
      catch(e){if(L.wait===w){console.error(e);L.fail=key;L.wait=null;busy(E,"");toast("С этими значениями рисунок не собрался. Нажмите «Отменить».",1)}}
      for(const k in FX)if(FX[k].sp===E.m.id)CTX[k].dirty=CTX[k].poster=true;
      w.ok();if(typeof cur!=="undefined"&&FX[cur].sp===E.m.id){ensure(cur);stats()}
    },L.e.heavy?350:120)}
  // exports wait for the shape that is still being computed
  async function ready(id){for(let i=0;i<20;i++){const E=FX[id]?.sp&&SPFX[FX[id].sp];if(!E?.el)return;use(id);sync(E);if(!E.el.wait)return;await E.el.wait.done}}
  function busy(E,text,p=0){let b=$("elBusy");if(!b){b=document.createElement("div");b.id="elBusy";b.setAttribute("role","status");b.append(document.createElement("span"),document.createElement("i"));$("view").append(b)}
    if(!text&&busyFor&&busyFor!==E)return;busyFor=text?E:null;b.hidden=!text||typeof cur!=="undefined"&&FX[cur].sp!==E.m.id;b.firstChild.textContent=text;b.lastChild.style.width=p*100+"%"}
  // ----- load figures
  function use_(E,K){
    if(K.use)return K.use;const n=Math.max(2,Math.round(K.dur*60)),v=[];neutral(K,()=>{for(let f=0;f<n;f++){const st=SPL.pose(K,(f+.5)/n*K.dur);let V=0;K.slots.forEach((s,i)=>{const a=st.att[i]&&K.atts[i][st.att[i]];if(a&&st.col[i][3]>0)V+=a.type==="mesh"?a.nv:4});v.push(V)}});
    let pts=0;for(const s of Object.values(K.json.skins[0].attachments))for(const a of Object.values(s))if(a.uvs)pts+=a.uvs.length/2;
    return K.use={v,avg:v.reduce((a,b)=>a+b,0)/n,pts,kb:JSON.stringify(K.json).length/1024}}
  function cost(K){if(K.ms)return K.ms;const N=30,one=()=>{const t=performance.now();let n=0;do{n++;for(let f=0;f<N;f++){const st=SPL.pose(K,(f+.5)/N*K.dur);for(let i=0;i<K.slots.length;i++)if(st.att[i])SPL.verts(K,i,st)}}while(performance.now()-t<10);return(performance.now()-t)/N/n};return K.ms=neutral(K,()=>{one();return Math.min(one(),one(),one())})}
  function rate(K){if(K.rate)return K.rate;const A=Object.values(K.json.animations)[0],T=new Set(),add=k=>T.add(Math.round((k.time||0)*1000));for(const s of Object.values(A.slots||{}))(s.attachment||[]).forEach(add);for(const g of Object.values(A.attachments||{}))for(const s of Object.values(g))for(const a of Object.values(s))(a.deform||[]).forEach(add);
    const v=[...T].sort((a,b)=>a-b),d=v.slice(1).map((x,i)=>x-v[i]).filter(x=>x>5).sort((a,b)=>a-b);return K.rate=d.length?Math.round(1000/d[d.length>>1]):60}
  // share of the painted area that visibly changed against the other version
  function differ(E,A,B){
    const b=E.el.cam,W=300,H=Math.max(40,Math.min(300,Math.round(W*(b[3]-b[1])/(b[2]-b[0])))),k=Math.min(W/(b[2]-b[0]),H/(b[3]-b[1])),M=[k,0,0,-k,W/2-k*(b[0]+b[2])/2,H/2+k*(b[1]+b[3])/2],c=mk(W,H),g=c.getContext("2d",{willReadFrequently:true});let bad=0,all=0;
    const shot=(K,t)=>neutral(K,()=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);if(!meshPreview.draw(g,K,t,M))SPL.draw(g,K,t,M,1);return g.getImageData(0,0,W,H).data});
    for(const u of [.12,.3,.45,.6,.8]){const p=shot(A,A.dur*u),q=shot(B,B.dur*u);for(let i=0;i<p.length;i+=4){if(p[i+3]>40||q[i+3]>40)all++;if(Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]),Math.abs(p[i+3]-q[i+3]))>60)bad++}}
    return all?bad/all*100:0}
  function info(E){
    const now=document.querySelector(".el-now");if(!now||!E.el||$("elTop").hidden)return;clearTimeout(infoT);
    infoT=setTimeout(()=>{if(!FX[cur]||FX[cur].sp!==E.m.id)return;const K0=E.el.base,K=E.K,a=use_(E,K0),b=use_(E,K);
      const tile=(n,x,y,f=big)=>{const d=document.createElement("div"),v=document.createElement("b"),s=document.createElement("s");v.textContent=y==null?"…":f(y);s.textContent=x==null?"":x===y?"исходно":"было "+f(x);d.append(v,n,document.createElement("br"),s);return d};
      const draw=(x,y)=>now.replaceChildren(tile("вершин в кадре",Math.round(a.avg),Math.round(b.avg)),tile("вершин в файле",a.pts,b.pts),tile("КБ файл",Math.round(a.kb),Math.round(b.kb)),tile("мс процессор",x,y,v=>dot(v,2)));
      draw(K0.ms,K.ms);graph(a.v,b.v);
      infoT=setTimeout(()=>{if(E.K!==K)return;const x=cost(K0);draw(x,cost(K));hint(E,K)},200)},30)}
  function graph(a,b){const c=$("elGraph"),d=Math.min(2,devicePixelRatio||1),W=c.width=c.clientWidth*d,H=c.height=c.clientHeight*d,x=c.getContext("2d"),mx=Math.max(...a,...b,1),acc=getComputedStyle(document.documentElement).getPropertyValue("--acc").trim()||"#2bb8ff";
    for(const [v,k] of [[a,"#8a8a94"],[b,acc]]){x.beginPath();v.forEach((q,i)=>{const X=i/(v.length-1)*W,Y=H-d-q/mx*(H-3*d);i?x.lineTo(X,Y):x.moveTo(X,Y)});x.strokeStyle=x.fillStyle=k;x.lineWidth=1.5*d;x.stroke();x.lineTo(W,H);x.lineTo(0,H);x.globalAlpha=.22;x.fill();x.globalAlpha=1}}
  function hint(E,K){
    const h=document.querySelector(".el-hint"),c=E.el.state.common,F=E.el.full,n0=rate(F),out=[];if(!h)return;
    if(c.fps<60)out.push(c.fps>=n0?"Свой рисунок эффекта меняется "+n0+" раз в секунду, выше этого файл не легче. ":"Рисунков "+c.fps+" в секунду вместо "+n0+". ");
    if(c.detail<100){const A=lite(E,F,100,c.fps),q=differ(E,A,K),n=Math.round((1-use_(E,K).pts/use_(E,A).pts)*100),b=document.createElement("b");b.textContent=q<3?n<5?"Эту сетку почти не убавить.":"Край целый.":q<7?"Края чуть проще.":"Края уже рубленые.";out.push("Вершин меньше на "+n+"%, изменилось "+(q<.1?"меньше 0,1":dot(q,1))+"% площади. ",b)}
    if(!out.length)out.push("Полная сетка, "+n0+" рисунков в секунду.");h.replaceChildren(...out)}
  // ----- the mesh over the preview; never drawn into an export
  function paint(ctx,render,s){
    const E=FX[cur]?.sp&&SPFX[FX[cur].sp];if(E?.el)E.el.view=null;render();if(!wire||!E?.el?.view)return;
    const [M,t]=E.el.view,K=E.K,w=cv.width,h=cv.height,ox=(padX()-P.pad)*s,oy=(padY()-P.pad)*s,st=SPL.pose(K,t),dpr=Math.min(2,devicePixelRatio||1);
    ctx.setTransform(1,0,0,1,0,0);if(wire===2)ctx.clearRect(0,0,w,h);const px=Math.abs(M[0])*(E.el.cam[2]-E.el.cam[0]),fine=Math.max(.3,Math.min(1,px/900));ctx.lineWidth=.5*dpr*fine;const pts=[];ctx.strokeStyle=wire===2?"#ffffffb0":"#0b0b1070";ctx.beginPath();
    for(const i of st.order){const a=st.att[i]&&K.atts[i][st.att[i]];if(!a||a.type!=="mesh"||st.col[i][3]<.004)continue;const V=SPL.verts(K,i,st),X=q=>M[0]*V[q*2]+M[4]+ox,Y=q=>M[3]*V[q*2+1]+M[5]+oy,T=a.tri,seen=new Set();
      for(let q=0;q<T.length;q+=3)for(let c=0;c<3;c++){const u=T[q+c],v=T[q+(c+1)%3],k=u<v?u*65536+v:v*65536+u;if(seen.has(k))continue;seen.add(k);ctx.moveTo(X(u),Y(u));ctx.lineTo(X(v),Y(v))}for(let q=0;q<a.nv;q++)pts.push(X(q),Y(q))}
    ctx.stroke();ctx.fillStyle="rgba(255,51,85,"+fine+")";const r=Math.min(2.4*dpr,Math.max(.7,px*.003));for(let i=0;i<pts.length;i+=2)ctx.fillRect(pts[i]-r/2,pts[i+1]-r/2,r,r)}
  // ----- panel
  const mkEl=(tag,o={},...k)=>{const e=Object.assign(document.createElement(tag),o);e.append(...k);return e};
  function row(E,g,d){
    const [k,name,min,max,step,def]=d,id="e_"+g+"_"+k,r=mkEl("div",{className:"row",title:name});
    r.innerHTML="<label></label><input type='range' tabindex='-1'><span class='stp'><button type='button' class='dec' aria-label='Меньше' tabindex='-1'>−</button><input type='number' class='num'><button type='button' class='inc' aria-label='Больше' tabindex='-1'>+</button></span><button type='button' class='ic rst' title='Вернуть исходное' aria-label='Вернуть исходное'><svg viewBox='0 0 20 20' aria-hidden='true'><path d='M4.5 10a5.5 5.5 0 1 0 1.8-4.1M4 3.5v3h3'/></svg></button>";
    const lb=r.children[0],rg=r.children[1],nm=r.querySelector(".num"),n=(max-min)/step,big=Math.max(step,Math.round(n/40)*step);lb.textContent=name;lb.htmlFor=rg.id=id;for(const i of [rg,nm])Object.assign(i,{min,max,step});nm.setAttribute("aria-label",name);
    const get=()=>read(E.el.e,P.elem)[g][k],show=()=>{const v=get(),q=(v-min)/(max-min);rg.value=v;nm.value=fmt(v);rg.style.setProperty("--p",q*100+"%");rg.style.setProperty("--pn",q);r.classList.toggle("mod",Math.abs(v-def)>1e-9)};
    const set=v=>{if(!isFinite(v))return show();v=+Math.max(min,Math.min(max,v)).toFixed(3);if(v!==get())put(E,s=>{s[g][k]=v});show()};
    rg.oninput=()=>set(+rg.value);nm.onchange=()=>set(parseFloat(nm.value));r.querySelector(".dec").onclick=()=>set(get()-big);r.querySelector(".inc").onclick=()=>set(get()+big);r.querySelector(".rst").onclick=lb.ondblclick=()=>set(def);show();return r}
  function put(E,fn){const s=read(E.el.e,P.elem);fn(s);P.elem=write(E.el.e,s);changed()}
  const ramp=(R,u)=>{const x=u*3,i=Math.min(2,x|0),A=rgb(R[1+i]),B=rgb(R[2+i]);return"#"+A.map((v,k)=>h2(v+(B[k]-v)*(x-i))).join("")};
  function panel(host,layer){
    const E=FX[P.fx].sp&&SPFX[FX[P.fx].sp],top=$("elTop");top.hidden=!E?.el;top.replaceChildren();if(!E?.el){if(busyFor)$("elBusy").hidden=true;return}
    const e=E.el.e,s=read(e,P.elem),acc=(t,open,...k)=>{const d=mkEl("details",{className:"acc el-acc",open:t in ACC?ACC[t]:open});d.append(mkEl("summary",{textContent:t}),mkEl("div",{},...k));d.ontoggle=()=>{ACC[t]=d.open};return d};
    const sw=mkEl("div",{className:"el-sw"});sw.setAttribute("role","group");sw.setAttribute("aria-label","Показ сетки");["Эффект","С сеткой","Сетка"].forEach((t,i)=>{const b=mkEl("button",{type:"button",textContent:t});b.setAttribute("aria-pressed",wire===i);b.onclick=()=>{wire=i;[...sw.children].forEach((q,n)=>q.setAttribute("aria-pressed",n===i));if(!PL.playing)window.paint?.()};sw.append(b)});
    top.append(row(E,"common",DETAIL),row(E,"common",FPS),mkEl("div",{className:"el-now"}),mkEl("canvas",{id:"elGraph"}),mkEl("p",{className:"el-hint"}),sw);
    const pal=mkEl("div",{className:"el-pal"},...[["Свои",...[0,.33,.66,1].map(u=>e.colors.reduce((a,c)=>Math.abs(c[4]-u)<Math.abs(a[4]-u)?c:a)[2])],...RAMPS].map((R,n)=>{const i=mkEl("i");i.style.background="linear-gradient(135deg,"+R.slice(1).join()+")";return mkEl("button",{type:"button",onclick:()=>{put(E,s=>{for(const c of e.colors)s.colors[c[0]]=n?ramp(R,c[4]):c[2]});buildPanel()}},i,R[0])}));
    const cols=e.colors.map(c=>{const d=mkEl("div",{className:"line col"});d.innerHTML="<label></label><span class='colbox'><input type='color'><code></code></span>";const i=d.querySelector("input"),t=d.querySelector("code"),id="e_color_"+c[0];d.firstChild.textContent=c[1];d.firstChild.htmlFor=i.id=id;i.value=s.colors[c[0]];t.textContent=i.value.toUpperCase();i.oninput=()=>{t.textContent=i.value.toUpperCase();put(E,s=>{s.colors[c[0]]=i.value})};return d});
    const chk=(name,on,fn)=>{const i=mkEl("input",{type:"checkbox",checked:on}),d=mkEl("label",{className:"chk"},i,mkEl("span",{textContent:name}));i.onchange=()=>fn(i.checked);return d};
    const shape=[];if(e.text){const i=mkEl("input",{className:"txt el-word",maxLength:12,value:s.shape[e.text[0]],title:"Латиница, цифры и знаки: в этом шрифте нет русских букв"});i.setAttribute("aria-label",e.text[1]);i.oninput=()=>{const v=i.value.replace(/[^\x20-\x7e]/g,"");if(v!==i.value)i.value=v;if(v.trim())put(E,s=>{s.shape[e.text[0]]=v})};shape.push(i)}
    for(const d of e.shape)shape.push(d[0]==="loop"?chk(d[1],!!s.shape.loop,on=>put(E,s=>{s.shape.loop=+on})):row(E,"shape",d));
    const sd=e.shape.find(d=>d[0]==="seed");if(sd)shape.push(mkEl("button",{type:"button",className:"sec el-wide",textContent:"Другой рисунок",onclick:()=>{put(E,s=>{s.shape.seed=1+Math.floor(Math.random()*sd[3])});buildPanel()}}));
    const list=[acc("Форма",true,...shape),acc("Цвет",true,pal,...cols,...(e.glow?[row(E,"common",GLOW)]:[]))];
    if(!e.screen)list.push(acc("Размер",true,...COMMON.map(c=>row(E,"common",c)),chk("Отразить по горизонтали",s.common.flip,on=>put(E,s=>{s.common.flip=on}))));
    const first=layer?host.children[1]:host.firstChild;for(const d of list)host.insertBefore(d,first||null);info(E)}
  return{attach,sync,ready,paint,panel,skip}
})();

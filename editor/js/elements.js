"use strict";
// Procedural elements (fire, water, smoke, sparks, energy…) with their own controls, like the coin studio.
// The effect itself is an ordinary Spine package in effects/spine/el_*/. Its settings live in one string, P.elem,
// so undo, presets and links keep them. Shape settings rebuild the meshes in workers (editor/elements/), the rest
// is applied to the loaded skeleton right away. K.raw always gives the finished Spine JSON, so every export works.
const Elements=(()=>{
  const COMMON=[["size","Размер",.3,2,.05,1],["w","Ширина",.5,2,.05,1],["h","Высота",.5,2,.05,1],["rot","Поворот, °",-180,180,1,0],["x","Сдвиг по горизонтали, %",-60,60,1,0],["y","Сдвиг по вертикали, %",-60,60,1,0]];
  // the line a round effect stands on: a circle or a frame with rounded corners. EFFECTS.round is the radius of the circle
  const FRAME=[["fw","Ширина места",.5,3,.05,1],["fh","Высота места",.5,2.5,.05,1],["fr","Скругление углов, %",8,100,1,100],["gap","Отступ эффекта от края",-.3,.6,.02,0]];
  // ready places: name, width, height, corners
  const FORMS=[["Круг",1,1,100],["Символ",1,1,22],["Ячейка",1.3,1,14],["Высокий",.85,1.25,18],["Кнопка",2.2,.75,60]];
  const WORDS=["BOOM!","BANG!","WHAM!","POW!","БАБАХ!","ВЖУХ!"];
  const lined=e=>!!(e.round||e.frame),fits=e=>!e.screen;
  // a frame starts from its own proportions, everything else from a square place
  const base=e=>e.frame?e.frame.map(v=>+(v/Math.sqrt(e.frame[0]*e.frame[1])).toFixed(2)):[1,1],unit=e=>e.round||Math.sqrt(e.frame[0]*e.frame[1]);
  const framed=(e,c)=>lined(e)&&(c.fw!==base(e)[0]||c.fh!==base(e)[1]||c.gap!==0||!!e.round&&c.fr!==100);
  // the line the effect stands on: the edge of the place plus the gap
  const line=(e,c)=>{if(e.frame){const [a,b]=base(e);return{w:Math.max(.35,1+(c.fw-a+c.gap)/a),h:Math.max(.35,1+(c.fh-b+c.gap)/b),round:1}}const g=c.gap,w=Math.max(.35,c.fw+g),h=Math.max(.35,c.fh+g);return{w,h,round:e.round?Math.max(.08,Math.min(1,(Math.min(c.fw,c.fh)*c.fr/100+g)/Math.min(w,h))):1}};
  // an effect that has no line of its own is enlarged; a long place stretches it only a little, so the drawing keeps its look
  const grow=(e,c)=>{if(lined(e)||!fits(e)||c.fw===undefined)return[1,1];const u=Math.sqrt(c.fw*c.fh)*(1+c.gap),m=PLACE(e).most,q=Math.max(1/m,Math.min(m,c.fw/c.fh)),k=Math.sqrt(q);return[u*k,u/k]};
  const PLACE=e=>({kind:"mid",half:.3,dx:0,dy:0,most:1.4,...e.place});
  // the interface language: ui.js keeps the words, {a} is filled in here
  const T_=(s,o)=>{let q=window.tr?window.tr(String(s)):String(s);for(const k in o||{})q=q.replace("{"+k+"}",()=>o[k]);return q};
  const GLOW=["glow","Сила свечения",0,2.5,.05,1],DETAIL=["detail","Детальность, %",10,100,5,100],FPS=["fps","FPS",6,60,1,60];
  const RAMPS=[["Огонь","#b81800","#ff6a10","#ffc030","#fff4c0"],["Вода","#0b4a7a","#1f9ed8","#7fdcf0","#ffffff"],["Яд","#1f5a12","#4fb51e","#b4ec3c","#f6ffd0"],["Магия","#4a16a8","#9440ff","#dd8cff","#fff0ff"],["Золото","#7a3c00","#d98a10","#ffd24a","#fff8d8"],["Кровь","#4a0008","#b3101c","#ff5a4a","#ffe0d8"],["Дым","#5d6068","#9a9da6","#d4d6dc","#ffffff"]];
  // settings of the common Spine panel that never reach the Spine file: the element has its own, exported ones
  const skip=(E,k)=>["kSize","spTint","kC1","kGlow"].includes(k)||!E.m.screen&&["spX","spY"].includes(k);
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),lim=v=>v<0?0:v>1?1:v,h2=v=>Math.round(lim(v)*255).toString(16).padStart(2,"0");
  const fmt=v=>String(+(+v).toFixed(2)),big=v=>Math.round(v).toLocaleString("ru-RU"),dot=(v,n)=>v.toFixed(n).replace(".",T_("да")==="yes"?".":",");
  let wire=0,busyFor=null,busyT=0,infoT=0,wasT=0,wasC=null;
  // ----- settings: only what differs from the defaults is stored
  const defs=e=>({common:Object.fromEntries([...COMMON,...FRAME,GLOW,DETAIL,FPS].map(c=>[c[0],c[5]]).concat([["flip",false],["bones",false],...(e.frame?[["fw",base(e)[0]],["fh",base(e)[1]]]:[])])),colors:Object.fromEntries(e.colors.map(c=>[c[0],c[2]])),shape:Object.fromEntries(e.shape.map(s=>[s[0],s[5]]).concat(e.text?[[e.text[0],e.text[2]]]:[]))});
  const ranges=e=>({common:[...COMMON,...FRAME,GLOW,DETAIL,FPS],colors:[],shape:e.shape});
  function read(e,text){
    const s=defs(e),R=ranges(e);let o={};try{o=JSON.parse(text||"{}")||{}}catch{}
    for(const g in s)for(const k in s[g]){
      let v=o[g]&&o[g][k];if(typeof v!==typeof s[g][k])continue;
      if(g==="colors"){if(!/^#[0-9a-f]{6}$/i.test(v))continue}
      else if(typeof v==="number"){const r=R[g].find(q=>q[0]===k);if(!r||!isFinite(v))continue;v=Math.max(r[2],Math.min(r[3],v))}
      else if(typeof v==="string")v=v.replace(/[^\x20-\x7eА-Яа-яЁёІіЇїЄєҐґ]/g,"").slice(0,12)||s[g][k];
      s[g][k]=v}
    return s}
  function write(e,s){const d=defs(e),o={};for(const g in d)for(const k in d[g])if(s[g][k]!==d[g][k])(o[g]=o[g]||{})[k]=s[g][k];return Object.keys(o).length?JSON.stringify(o):""}
  // ----- the package: base skeleton plus versions made from it
  const NEUTRAL={size:1,w:1,h:1,rot:0,x:0,y:0,flip:false,glow:1};
  function wrap(E,json,K){
    const e=E.el.e;K.names=json.slots.map(s=>s.name);K.json=json;K.camera=K.bounds=fit(E,json);
    K.role=json.slots.map(s=>{const c=e.colors.find(q=>q[3].test(s.name));return c?{k:c[0],d:rgb(c[2]),b:SPL.hex(s.color).slice(0,3)}:null});
    K.glows=json.slots.map(s=>!!(e.glow&&e.glow.test(s.name)));K.root=(json.bones[0].rotation||0);K.at=[json.bones[0].x||0,json.bones[0].y||0];K.span=[E.el.cam[2]-E.el.cam[0],E.el.cam[3]-E.el.cam[1]];
    Object.defineProperty(K,"raw",{get:()=>bake(E,K),configurable:true});return K}
  // a shape setting that makes the drawing much bigger moves the camera away instead of cutting the drawing off
  function fit(E,json){const c=E.el.cam,b=E.el.base;if(!E.el.e.fit||!b)return c;const z=json.skeleton.width/b.json.skeleton.width/1.04;if(!(z>1))return c;
    const x=(c[0]+c[2])/2,y=(c[1]+c[3])/2,w=(c[2]-c[0])/2*z,h=(c[3]-c[1])/2*z;return[x-w,y-h,x+w,y+h]}
  // the same for any setting that makes the drawing outgrow the usual frame: nothing is cut off, in the preview and in the pictures
  function roomy(E,K,with_){if(E.m.screen)return K;const c=E.el.cam,b=box(K),px=(b[2]-b[0])*.05,py=(b[3]-b[1])*.05;let q=K.camera||c;for(const u of [[b[0]-px,b[1]-py,b[2]+px,b[3]+py],with_])if(u)q=[Math.min(q[0],u[0]),Math.min(q[1],u[1]),Math.max(q[2],u[2]),Math.max(q[3],u[3])];
    const near=q.every((v,i)=>Math.abs(v-c[i])<(i%2?c[3]-c[1]:c[2]-c[0])*.02);K.camera=K.bounds=K.cam0=near?c:q;return K}
  function make(E,json){const K=SPL.parse(json);Object.assign(K.img,E.el.img);return wrap(E,json,K)}
  function attach(E,K){
    const j=K.rawFile||K.raw,{x=0,y=0,width,height}=j.skeleton,e=EFFECTS.find(q=>q.id===E.m.element);delete K.raw;
    E.el={e,cam:[x,y,x+width,y+height],img:{...K.img},shapes:new Map(),lite:new Map(),key:null,fail:""};
    wrap(E,j,K);E.el.base=K;live(K,NEUTRAL,{},e);const c=E.el.cam=K.camera=K.bounds=camera(E,K);K.span=[c[2]-c[0],c[3]-c[1]];return K}
  // the camera holds the drawing at its default size, so the size sliders are visible
  // what the meshes cover over the whole animation, without the soft glow around them
  function box(K){let b=[1e9,1e9,-1e9,-1e9];for(let f=0;f<24;f++){const st=SPL.pose(K,(f+.5)/24*K.dur);K.slots.forEach((s,i)=>{const a=st.att[i]&&K.atts[i][st.att[i]];if(!a||a.type!=="mesh"||st.col[i][3]<.05)return;const V=SPL.verts(K,i,st);for(let q=0;q<V.length;q+=2)b=[Math.min(b[0],V[q]),Math.min(b[1],V[q+1]),Math.max(b[2],V[q]),Math.max(b[3],V[q+1])]})}return b[2]>b[0]?b:SPL.bounds(K,24)}
  function camera(E,K){const s=K.json.skeleton,c=[s.x,s.y,s.x+s.width,s.y+s.height];if(E.m.screen)return c;
    const b=box(K),px=(b[2]-b[0])*.06,py=(b[3]-b[1])*.06;return[b[0]-px,b[1]-py,b[2]+px,b[3]+py]}
  // colour, glow, size and turn: no rebuilding
  function live(K,c,colors,e){
    const B=K.bones[0];const [gx,gy]=grow(e,c);B.sx=c.size*c.w*gx*(c.flip?-1:1);B.sy=c.size*c.h*gy;B.r=K.root+c.rot;B.x=K.at[0]+c.x/100*K.span[0];B.y=K.at[1]+c.y/100*K.span[1];
    K.el=K.role.map((r,i)=>{const h=r&&colors[r.k],d=r&&e.colors.find(q=>q[0]===r.k)[2],p=h&&h!==d?rgb(h):null;
      return p||K.glows[i]&&c.glow!==1?{c:p&&p.map((v,q)=>lim(v+r.b[q]-r.d[q])),a:K.glows[i]?c.glow:1}:null})}
  const neutral=(K,fn)=>{const B=K.bones[0],k=[B.sx,B.sy,B.r,K.el,K.ov,B.x,B.y];B.sx=B.sy=1;B.r=K.root;[B.x,B.y]=K.at;K.el=K.ov=null;try{return fn()}finally{[B.sx,B.sy,B.r,K.el,K.ov,B.x,B.y]=k}};
  // the finished Spine JSON: colours in the slots and their keys, size and turn on the root bone
  function bake(E,K){
    const j={...K.json},B=K.bones[0],r4=v=>Math.round(v*1e4)/1e4,el=K.el||[];
    const at=new Map(j.slots.map((s,i)=>[s.name,el[i]])),hex=(h,o)=>{const v=SPL.hex(h||"ffffffff"),q=o.c||v;return h2(q[0])+h2(q[1])+h2(q[2])+h2(v[3]*o.a)};
    j.bones=j.bones.map((b,i)=>{if(i)return b;const o={...b};for(const [k,v,d] of [["x",B.x,0],["y",B.y,0],["rotation",B.r,0],["scaleX",B.sx,1],["scaleY",B.sy,1]])if(Math.abs(v-d)>1e-6)o[k]=r4(v);else delete o[k];return o});
    j.slots=j.slots.map((s,i)=>el[i]?{...s,color:hex(s.color,el[i])}:s);
    j.animations=Object.fromEntries(Object.entries(j.animations).map(([n,A])=>[n,!A.slots?A:{...A,slots:Object.fromEntries(Object.entries(A.slots).map(([s,T])=>{const o=at.get(s);return[s,o&&T.rgba?{...T,rgba:T.rgba.map(k=>({...k,color:hex(k.color,o)}))}:T]}))}]));
    return j}
  // ----- frames where each mesh is seen, for thinning its outline without tearing it in motion
  function sample(K){
    if(K.poses)return K.poses;const j=K.json,A=Object.values(j.animations)[0],at=new Map(),out=new Map(),D=K.dur,skin=j.skins[0].attachments,moves=Object.values(A.bones||{}).some(b=>Object.values(b).some(T=>T.length>1&&T.some((k,i)=>i+1<T.length&&k.curve!=="stepped"&&["x","y","value"].some(q=>(k[q]??0)!==(T[i+1][q]??0)))));
    const add=(t,s,a)=>{const k=Math.min(D-1e-4,Math.max(0,t)).toFixed(4);if(!at.has(k))at.set(k,new Map());at.get(k).set(s,a)};
    for(const sl of j.slots){
      const tl=A.slots&&A.slots[sl.name]&&A.slots[sl.name].attachment,keys=tl?tl.map(k=>[k.time||0,k.name]):[];if(!keys.length||keys[0][0]>0)keys.unshift([0,sl.attachment]);
      const seen={};keys.forEach(([t,a],i)=>{
        const m=a&&skin[sl.name]&&skin[sl.name][a];if(!m||!m.uvs)return;const e=i+1<keys.length?keys[i+1][0]:D;if(e<=t)return;
        let d=null;if(A.attachments)for(const g of Object.values(A.attachments))d=d||(g[sl.name]&&g[sl.name][a]&&g[sl.name][a].deform);
        if(d){const T=d.map(q=>q.time||0).filter(q=>q>=t-1e-6&&q<e-1e-6);T.forEach((q,i)=>{add(q+1e-4,sl.name,a);if(i+1<T.length&&T[i+1]-q>.02)add((q+T[i+1])/2,sl.name,a)});add(t+1e-4,sl.name,a);add(e-2e-3,sl.name,a)}
        else if((seen[a]=(seen[a]||0)+1)<3){const l=e-t;for(const u of l>.15?[.02,.5,.98]:moves?[.04,.96]:[.5])add(t+l*u,sl.name,a)}})}
    neutral(K,()=>{for(const [t,S] of at){const st=SPL.pose(K,+t);K.slots.forEach((s,i)=>{const a=S.get(s.name);if(!a||st.att[i]!==a)return;const V=Float32Array.from(SPL.verts(K,i,st)),k=s.name+"/"+a;out.has(k)?out.get(k).push(V):out.set(k,[V])})}});
    return K.poses=out}
  // drawings are dropped evenly, every second or third: an uneven rhythm looks like a stutter
  const stride=(E,fps)=>{const n=even(E);return n.length?Math.max(1,Math.min(n.length,Math.round(n[0]/Math.min(n[0],fps)))):1};
  function even(E){const L=E.el;if(L.even)return L.even;const n=rate(L.base),k=times(L).length;return L.even=k<8?[]:[1,2,3,4].map(q=>n/q).filter(v=>v>=6)}
  // glow pictures that stand still inside every drawing: their corners, drawing by drawing
  function marks(K){
    const j=K.json,A=Object.values(j.animations)[0],T=new Set([0]),add=k=>T.add(Math.round((k.time||0)*1e4)/1e4),sk=j.skins[0].attachments,out=new Map();
    for(const b of Object.values(A.bones||{}))for(const t of Object.values(b))t.forEach(add);for(const s of Object.values(A.slots||{}))(s.attachment||[]).forEach(add);
    const ids=K.slots.map((s,i)=>i).filter(i=>{const a=Object.values(sk[j.slots[i].name]||{});return a.length===1&&(a[0].type||"region")==="region"&&!a[0].sequence&&a[0].width}),G=[...T].filter(t=>t<K.dur-1e-3).sort((a,b)=>a-b);if(!ids.length||G.length>90)return out;
    for(const i of ids)out.set(j.slots[i].name,[]);
    neutral(K,()=>G.forEach((t,g)=>{const e=g+1<G.length?G[g+1]:K.dur,at=u=>{const st=SPL.pose(K,t+(e-t)*u);return ids.map(i=>{const v=SPL.verts(K,i,st);return v&&Float64Array.from(v)})},p=at(.12),q=at(.88);
      ids.forEach((i,n)=>{const L=out.get(j.slots[i].name),a=p[n],b=q[n];if(!L)return;if(!a!==!b||a&&(a.some((v,k)=>Math.abs(v-b[k])>.15)||Math.abs((a[6]-a[0])*(a[2]-a[0])+(a[7]-a[1])*(a[3]-a[1]))>.03*Math.hypot(a[6]-a[0],a[7]-a[1])*Math.hypot(a[2]-a[0],a[3]-a[1])))out.delete(j.slots[i].name);else L.push([t,a])})}));
    for(const L of out.values())if(L.length&&L[L.length-1][1])L.push([K.dur,null]);return out}
  function lite(E,F,detail,fps,bones=F.framed||E.el.state?.common.bones){
    const st=stride(E,fps);if(F.draft||detail>=100&&st<2&&bones)return F;F.lite=F.lite||new Map();const key=detail+"/"+st+(bones?"b":"");
    if(!F.lite.has(key)){if(F.lite.size>3)F.lite.delete(F.lite.keys().next().value);
      const b=F.box=F.box||neutral(F,()=>E.m.screen?E.el.cam:box(F)),tol=Math.sqrt((b[2]-b[0])*(b[3]-b[1]))*.012*((100-detail)/90)**1.6;let j=F.json;
      if(detail<100||!bones)sample(F);if(!bones)j=F.bare=F.bare||Lite.bare(j,F.poses,{r:F.root,x:F.at[0],y:F.at[1]},marks(F));if(st>1)j=Lite.slow(j,even(E)[0]/st,F.dur);if(detail<100)j=Lite.make(j,F.poses,tol);
      const K=make(E,j);if(F.framed)K.camera=K.bounds=F.camera;else if(F.cam0)K.camera=K.bounds=K.cam0=F.cam0;K.dur=F.dur;K.anims.forEach((a,i)=>a.dur=F.anims[i].dur);F.lite.set(key,K)}
    return F.lite.get(key)}
  // the same drawing along a frame: baked from the finished skeleton, so it needs no new shape
  // while its slider moves only the moment on screen is baked (quick), the whole animation follows when the slider rests
  function bent(E,F,c,quick){
    const e=E.el.e;if(!framed(e,c))return F;F.bent=F.bent||new Map();const key=[c.fw,c.fh,c.fr,c.gap].join("/"),l=line(e,c),[ha,hb]=e.frame||[e.round,e.round];
    if(!F.bent.has(key)){const only=quick&&!F.draft?quick:undefined;if(only!==undefined&&F.quick?.key===key+only)return F.quick.K;if(only===undefined&&F.bent.size>(F.draft?0:3))F.bent.delete(F.bent.keys().next().value);
      let at=-1,st=null;const j=neutral(F,()=>Bend.make(F.json,{R:e.round||Math.min(ha,hb),half:e.frame,w:l.w,h:l.h,round:l.round,root:{r:F.root,x:F.at[0],y:F.at[1]},dur:F.dur,only,verts:(t,i)=>{if(t!==at){st=SPL.pose(F,t);at=t}return st.att[i]&&SPL.verts(F,i,st)}})),K=make(E,j);
      K.dur=F.dur;K.anims.forEach((a,i)=>{if(F.anims[i])a.dur=F.anims[i].dur});K.draft=F.draft;K.framed=true;const b=F.cam0||K.camera,x=(l.w-1)*ha,y=(l.h-1)*hb;K.camera=K.bounds=[b[0]-x,b[1]-y,b[2]+x,b[3]+y];if(only!==undefined){K.draft=true;F.quick={key:key+only,K};return K}F.quick=null;F.bent.set(key,K)}
    return F.bent.get(key)}
  // ----- called before every build and draw of the effect: picks the skeleton for the settings in P.
  // te is the time to draw; while a shape is being computed it snaps to the nearest drawing that is ready (L.snap)
  function sync(E,te){
    const L=E.el,text=P.elem||"";let s=L.state;if(L.text!==text||!s){s=L.state=read(L.e,text);L.text=text}
    const shape=JSON.stringify(s.shape)===JSON.stringify(defs(L.e).shape)?"":JSON.stringify(s.shape);
    let F=shape?L.shapes.get(shape):L.base;
    if(F){if(L.wait)drop(E);if(shape&&L.shown!==F){L.shapes.delete(shape);L.shapes.set(shape,F)}L.shown=F}
    else{want(E,shape,s.shape);F=L.shown||L.base}
    if(L.peek&&L.was){F=L.was.F;s=L.was.state}
    const Q=pick(L,F,te);L.room=Q.cam0||null;const V=bent(E,Q,s.common,L.quick&&L.hold!=null&&!L.peek?Math.max(1e-3,L.hold):0),K=lite(E,V,s.common.detail,s.common.fps);live(K,s.common,s.colors,L.e);view(E,K,s.common);
    if(E.K!==K){E.K=K;E.ed=null;E.edSrc=null;if(!F.list){for(const k in FX)if(FX[k].sp===E.m.id)CTX[k].dirty=true;if(typeof cur!=="undefined"&&CTX[cur]&&FX[cur].sp===E.m.id)info(E)}}
    if(!F.list)L.full=F}
  // what the camera shows: the drawing in its place, whatever the shape of the place is
  function view(E,K,c){const e=E.el.e;if(lined(e)||!fits(e))return;K.cam0=K.cam0||K.camera;K.camera=K.bounds=seen(E,K.cam0,c)}
  function seen(E,b,c){const e=E.el.e,[x,y]=grow(e,c),[u,v]=E.el.base.at;if(c.fw===1&&c.fh===1&&c.fr===100&&!c.gap)return b;const q=[u+(b[0]-u)*x,v+(b[1]-v)*y,u+(b[2]-u)*x,v+(b[3]-v)*y],p=place(E,c);return[Math.min(q[0],p.x-p.w*1.04),Math.min(q[1],p.y-p.h*1.04),Math.max(q[2],p.x+p.w*1.04),Math.max(q[3],p.y+p.h*1.04)]}
  // the preview and the exported pictures take the shape of the place: a button is long, a tall symbol is tall
  function canvas(E){if(!E?.el||!fits(E.el.e))return null;const e=E.el.e,c=read(e,P.elem).common,b=E.el.room||E.el.cam,W=b[2]-b[0],H=b[3]-b[1];let x,y;if(lined(e)){if(!framed(e,c))return null;const l=line(e,c),[a,h]=e.frame||[e.round,e.round];x=W+2*(l.w-1)*a;y=H+2*(l.h-1)*h}else{const q=seen(E,b,c);if(q===b)return null;x=q[2]-q[0];y=q[3]-q[1]}const m=Math.max(x,y);return[Math.max(.2,x/m),Math.max(.2,y/m)]}
  // where the symbol, the cell or the button is, in the units of the effect: middle, half sizes, corner radius
  function place(E,c){const e=E.el.e;if(e.round)return{x:0,y:0,w:e.round*c.fw,h:e.round*c.fh,r:e.round*Math.min(c.fw,c.fh)*c.fr/100};
    if(e.frame){const u=unit(e),[x,y]=e.mid||[0,0],w=u*c.fw,h=u*c.fh;return{x,y,w,h,r:Math.min(w,h)*.16}}
    const p=PLACE(e),b=E.el.cam,W=b[2]-b[0],H=b[3]-b[1],[gx,gy]=grow(e,{...c,gap:0}),[u,v]=E.el.base.at,R=p.half*Math.max(W,H),X=(b[0]+b[2])/2+p.dx*W,w=R*c.fw,h=R*c.fh;
    const Y=p.kind==="base"?v+(b[1]+p.dy*H-v)*gy+h:v+((b[1]+b[3])/2+p.dy*H-v)*gy;return{x:u+(X-u)*gx,y:Y,w,h,r:Math.min(w,h)*(c.fr===100&&c.fw===c.fh?1:Math.min(c.fr,60)/100)}}
  // a draft is a list of small skeletons, each good for a few moments
  function pick(L,F,te){L.snap=null;if(!F.list)return F;const t=te===undefined?L.lastT||0:L.lastT=te;let m=1e9,V=F.list[0].K;for(const q of F.list)for(const u of q.t)if(Math.abs(u-t)<m){m=Math.abs(u-t);V=q.K;L.snap=u}return V}
  // the middle of every drawing of the effect
  function times(L){
    if(L.times)return L.times;const K=L.base,A=Object.values(K.json.animations)[0],T=new Set([0]),add=k=>T.add(Math.round((k.time||0)*1000)/1000);
    for(const s of Object.values(A.slots||{}))(s.attachment||[]).forEach(add);for(const g of Object.values(A.attachments||{}))for(const s of Object.values(g))for(const a of Object.values(s))(a.deform||[]).forEach(add);
    const v=[...T].sort((a,b)=>a-b).filter((t,i,Q)=>t<K.dur-.004&&(!i||t-Q[i-1]>.004));return L.times=v.map((t,i)=>(t+(i+1<v.length?v[i+1]:K.dur))/2)}
  // while a shape slider moves the picture stands still, so only the change is seen; an almost empty moment is swapped for a full one
  function freeze(E){
    const L=E.el;if(L.hold!=null)return;const D=L.base.dur,kT=P.kT||1;let t=Math.min(D-1e-3,rt(PL.t)/kT);
    if(PL.playing&&!(P.reverse&&!S.loop)){const v=use_(E,L.base).v,m=Math.max(...v),i=Math.min(v.length-1,Math.floor(t*60));if(v[i]<m*.5)t=(v.indexOf(m)+.5)/60;L.holdPL=t*kT}else L.holdPL=PL.t;
    L.hold=t}
  function settle(E,go=true){const L=E.el;clearTimeout(L.quickT);if(!L.quick)return;L.quick=false;if(!L.wait)L.hold=null;if(go)fresh(E)}
  function drop(E){const L=E.el,w=L.wait;clearTimeout(L.timer);L.wait=null;L.hold=null;Pool.stop();busy(E,"");w.ok()}
  // the newest shape: one drawing at once, then the rest of the draft, then the exact meshes in the background
  function want(E,key,v){
    const L=E.el;if(L.wait&&L.wait.key===key||L.fail===key)return;clearTimeout(L.timer);Pool.stop();if(L.wait)L.wait.ok();
    const w=L.wait={key,v:{...v},list:[],n:L.count=(L.count||0)+1,at:performance.now()};w.done=new Promise(r=>w.ok=r);busy(E,label(L),.02);pump(E)}
  const label=L=>{const p=L.pend?[...L.pend.values()].map(n=>T_(n)):[],a=p.slice(-2).join(", ");return p.length>2?T_("{a} и ещё {n}",{a,n:p.length-2}):a||T_("Рисунок")};
  function pump(E){
    const L=E.el,w=L.wait;if(!w||w.sent||L.fly>1)return;w.sent=true;L.fly=(L.fly||0)+1;const T=times(L),h=L.hold??Math.min(L.base.dur-1e-3,(P.fx===cur?rt(PL.t)/(P.kT||1):0)),t=T.reduce((a,b)=>Math.abs(b-h)<Math.abs(a-h)?b:a,T[0]);
    Pool.draft(L.e,w.v,[t],true).catch(e=>{console.warn(e);return null}).then(r=>{L.fly--;w.t0=t;arrive(E,w,[t],r);
      if(L.wait===w)busy(E,label(L),.05);if(L.wait===w)L.timer=setTimeout(()=>fill(E,w),Math.max(0,200-(performance.now()-w.at)));pump(E)})}
  function arrive(E,w,t,r){
    const L=E.el;if(!r)return;if(r.exact)return store(E,w,r.json);let K;try{K=make(E,r.json)}catch(e){console.warn(e);return}
    const B=L.base;K.dur=B.dur;K.anims.forEach((a,i)=>{if(B.anims[i])a.dur=B.anims[i].dur});K.box=neutral(B,()=>E.m.screen?L.cam:B.box||(B.box=box(B)));K.draft=true;neutral(K,()=>roomy(E,K,(L.full?.cam0)||null));w.list.push({t,K});
    if(w===L.wait||L.wait&&!L.wait.list.length&&w.n>(L.shown?.n||0))L.shown=w;redraw(E)}
  const redraw=E=>{if(typeof cur!=="undefined"&&FX[cur].sp===E.m.id&&!PL.playing){use(cur);window.paint?.()}};
  async function fill(E,w){
    const L=E.el,on=()=>L.wait===w;if(!on())return;
    if(L.e.heavy){const T=times(L).filter(t=>t!==w.t0),all=L.e.linked,n=all?1:Math.min(T.length,Pool.size*3),C=all?[times(L)]:[...Array(n)].map((_,i)=>T.filter((_,k)=>k%n===i));let k=0;
      await Promise.all(C.map(t=>Pool.draft(L.e,w.v,t,false,all).then(r=>{if(on()){if(all&&r)w.list.length=0;arrive(E,w,t,r);if(on())busy(E,label(L),.05+.25*++k/n)}}).catch(e=>console.warn(e))));if(!on())return;
      if(w.list.length)L.hold=null}
    try{const j=await Pool.run(L.e,w.v,(a,b)=>on()&&busy(E,label(L),.3+.7*a/b));if(j&&on())store(E,w,j)}
    catch(e){if(on()){console.error(e);L.fail=w.key;L.shown=L.full||L.base;L.pend=null;drop(E);toast(T_("С этими значениями рисунок не собрался. Нажмите «Отменить»."),1);fresh(E)}}}
  // computed shapes stay in memory: going back to a value is instant
  function store(E,w,j){
    const L=E.el,mine=L.wait===w;if(L.shapes.size>=(matchMedia("(max-width:860px)").matches?8:16))L.shapes.delete(L.shapes.keys().next().value);{const K=make(E,j);neutral(K,()=>roomy(E,K));L.shapes.set(w.key,K)}
    if(mine){L.wait=null;L.pend=null;clearTimeout(L.timer);busy(E,"");const h=L.hold;setTimeout(()=>{if(L.hold===h&&!L.wait)L.hold=null},L.e.heavy?0:500);w.ok();fresh(E)}}
  function fresh(E){for(const k in FX)if(FX[k].sp===E.m.id)CTX[k].dirty=CTX[k].poster=true;if(typeof cur!=="undefined"&&FX[cur].sp===E.m.id){ensure(cur);stats();redraw(E)}}
  // exports wait for the shape that is still being computed
  async function ready(id){for(let i=0;i<20;i++){const E=FX[id]?.sp&&SPFX[FX[id].sp];if(!E?.el)return;settle(E,false);use(id);sync(E);if(!E.el.wait)return;await E.el.wait.done}}
  // what is being computed: the names of the changed settings, and a dot next to each of them
  function busy(E,text,p=0){let b=$("elBusy");if(!b){b=document.createElement("div");b.id="elBusy";b.setAttribute("role","status");b.append(document.createElement("span"),document.createElement("i"));$("view").append(b)}
    if(!text&&busyFor&&busyFor!==E)return;const mine=typeof cur!=="undefined"&&FX[cur].sp===E.m.id;busyFor=text?E:null;clearTimeout(busyT);
    if(mine)for(const r of document.querySelectorAll("[data-ek]"))r.classList.toggle("calc",!!text&&!!E.el.pend?.has(r.dataset.ek));document.querySelector(".el-now")?.classList.toggle("old",!!text&&mine);
    if(!text||!mine){if(mine&&b.classList.contains("on")){b.lastChild.style.width="100%";busyT=setTimeout(()=>b.classList.remove("on"),350)}else b.classList.remove("on");return}const d=E.el.wait,draft=d&&d.list.length;b.firstChild.textContent=T_(draft?"{a}: черновик, уточняю":"{a}: считаю",{a:text});b.lastChild.style.width=p*100+"%";if(!b.classList.contains("on"))busyT=setTimeout(()=>{if(busyFor===E)b.classList.add("on")},250)}
  // ----- load figures
  function use_(E,K){
    if(K.use)return K.use;const n=Math.max(2,Math.round(K.dur*60)),v=[];neutral(K,()=>{for(let f=0;f<n;f++){const st=SPL.pose(K,(f+.5)/n*K.dur);let V=0;K.slots.forEach((s,i)=>{const a=st.att[i]&&K.atts[i][st.att[i]];if(a&&st.col[i][3]>0)V+=a.type==="mesh"?a.nv:4});v.push(V)}});
    let pts=0;for(const s of Object.values(K.json.skins[0].attachments))for(const a of Object.values(s))if(a.uvs)pts+=a.uvs.length/2;
    return K.use={bones:K.bones.length,v,avg:v.reduce((a,b)=>a+b,0)/n,pts,kb:JSON.stringify(K.json).length/1024}}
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
    infoT=setTimeout(()=>{if(!FX[cur]||FX[cur].sp!==E.m.id||E.K.draft||E.el.wait)return;const K0=E.el.base,K=E.K,a=use_(E,K0),b=use_(E,K);
      // one figure: what it is, how much now, how it changed, and a bar against the original
      const span=(c,t)=>mkEl("span",{className:c,textContent:t}),part=(x,y)=>{const i=mkEl("i",{className:"el-bar"}),q=mkEl("u");q.style.width=Math.max(2,Math.min(100,x&&y!=null?y/Math.max(x,y)*100:0))+"%";i.append(q);return i};
      const delta=(x,y)=>{const n=x&&y!=null?Math.round((y/x-1)*100):0,d=span("el-dl",n?(n>0?"+":"−")+Math.abs(n)+"%":T_("без изменений"));d.classList.add(n<0?"good":n>0?"bad":"same");return d};
      const tile=(n,x,y,unit="",f=big)=>mkEl("div",{className:"el-card"},span("el-nm",T_(n)),mkEl("div",{className:"el-vl"},mkEl("b",{textContent:y==null?"…":f(y)}),span("el-un",unit&&T_(unit)),delta(x,y)),part(x,y),mkEl("s",{textContent:T_("исходно {a}",{a:x==null?"…":f(x)})}));
      const g=$("elGraph")||mkEl("canvas",{id:"elGraph"}),x0=Math.round(a.avg),y0=Math.round(b.avg),lv=y0<=1000?0:y0<=3000?1:2,peak=Math.max(...b.v);
      const head=mkEl("div",{className:"el-card el-main"},mkEl("div",{className:"el-hd"},span("el-nm",T_("Вершин в кадре")),(()=>{const q=span("el-lv l"+lv,T_(["Лёгкий","Средний","Тяжёлый"][lv]));return q})()),mkEl("div",{className:"el-vl"},mkEl("b",{textContent:big(y0)}),delta(x0,y0),mkEl("s",{textContent:T_("исходно {a}",{a:big(x0)})})),g,mkEl("div",{className:"el-ax"},span("",T_("начало")),span("",T_("больше всего {a}",{a:big(peak)})),span("",T_("конец"))));
      const ms=v=>dot(v,v<.01?3:2),draw=(x,y)=>{const L=[tile("Вершин в файле",a.pts,b.pts),tile("Размер файла",Math.round(a.kb),Math.round(b.kb),"КБ"),tile("Костей",a.bones,b.bones),tile("Расчёт кадра",x,y,"мс",ms)];now.replaceChildren(head,...L)};
      draw(K0.ms,K.ms);graph(a.v,b.v);
      infoT=setTimeout(()=>{if(E.K!==K)return;const x=cost(K0);draw(x,cost(K));hint(E,K)},200)},30)}
  function graph(a,b){const c=$("elGraph");if(!c||!c.clientWidth)return;const d=Math.min(2,devicePixelRatio||1),W=c.width=c.clientWidth*d,H=c.height=c.clientHeight*d,x=c.getContext("2d"),mx=Math.max(...a,...b,1),acc=getComputedStyle(document.documentElement).getPropertyValue("--acc").trim()||"#2bb8ff";
    for(const [v,k] of [[a,"#8a8a94"],[b,acc]]){x.beginPath();v.forEach((q,i)=>{const X=i/(v.length-1)*W,Y=H-d-q/mx*(H-3*d);i?x.lineTo(X,Y):x.moveTo(X,Y)});x.strokeStyle=x.fillStyle=k;x.lineWidth=1.5*d;x.stroke();x.lineTo(W,H);x.lineTo(0,H);x.globalAlpha=.22;x.fill();x.globalAlpha=1}}
  function hint(E,K){
    const h=document.querySelector(".el-hint"),c=E.el.state.common,F=bent(E,E.el.full,c),n0=rate(E.el.base),st=stride(E,c.fps),out=[];if(!h)return;
    if(st>1)out.push(T_("Рисунков {a} в секунду вместо {b}, шаг ровный.",{a:Math.round(n0/st),b:n0})+" ");
    if(c.detail<100){const A=lite(E,F,100,c.fps),q=differ(E,A,K),n=Math.round((1-use_(E,K).pts/use_(E,A).pts)*100),b=document.createElement("b");b.textContent=T_(q<3?n<5?"Эту сетку почти не убавить.":"Край целый.":q<7?"Края чуть проще.":"Края уже рубленые.");out.push(T_("Вершин меньше на {n}%, изменилось {q}% площади.",{n,q:q<.1?T_("меньше 0,1"):dot(q,1)})+" ",b)}
    if(!out.length)out.push(even(E).length?T_("Полная сетка, {n} рисунков в секунду.",{n:n0}):T_("Полная сетка, движется плавно."));h.replaceChildren(...out)}
  // ----- the mesh over the preview; never drawn into an export
  function paint(ctx,render,s){
    const E=FX[cur]?.sp&&SPFX[FX[cur].sp],L=E?.el;if(L){L.view=null;if(L.hold!=null&&PL.playing){PL.t=L.holdPL;PL.hold=0}}render();if(!L)under();plate(E,s);before(E,s);if(!wire||!L?.view)return;
    const [M,t]=E.el.view,K=E.K,w=cv.width,h=cv.height,ox=(padX()-P.pad)*s,oy=(padY()-P.pad)*s,st=SPL.pose(K,t),dpr=Math.min(2,devicePixelRatio||1);
    ctx.setTransform(1,0,0,1,0,0);if(wire===2)ctx.clearRect(0,0,w,h);const px=Math.abs(M[0])*(E.el.cam[2]-E.el.cam[0]),fine=Math.max(.3,Math.min(1,px/900));ctx.lineWidth=.5*dpr*fine;const pts=[];ctx.strokeStyle=wire===2?"#ffffffb0":"#0b0b1070";ctx.beginPath();
    for(const i of st.order){const a=st.att[i]&&K.atts[i][st.att[i]];if(!a||a.type!=="mesh"||st.col[i][3]<.004)continue;const V=SPL.verts(K,i,st),X=q=>M[0]*V[q*2]+M[4]+ox,Y=q=>M[3]*V[q*2+1]+M[5]+oy,T=a.tri,seen=new Set();
      for(let q=0;q<T.length;q+=3)for(let c=0;c<3;c++){const u=T[q+c],v=T[q+(c+1)%3],k=u<v?u*65536+v:v*65536+u;if(seen.has(k))continue;seen.add(k);ctx.moveTo(X(u),Y(u));ctx.lineTo(X(v),Y(v))}for(let q=0;q<a.nv;q++)pts.push(X(q),Y(q))}
    ctx.stroke();ctx.fillStyle="rgba(255,51,85,"+fine+")";const r=Math.min(2.4*dpr,Math.max(.7,px*.003));for(let i=0;i<pts.length;i+=2)ctx.fillRect(pts[i]-r/2,pts[i+1]-r/2,r,r)}
  // ----- the place under the effect: a plain plate or the person's own picture. Preview only, never exported
  let seat=true,own=null;
  function plate(E,s){
    const L=E?.el;if(!seat||tab!=="fit"||$("app").dataset.tab!=="set"||edit||!L?.view||!fits(L.e))return;const g=cx2,[M]=L.view,c=(L.peek&&L.was?L.was.state:L.state).common,p=place(E,c),k=M[0],ox=(padX()-P.pad)*s,oy=(padY()-P.pad)*s,x=k*(p.x-p.w)+M[4]+ox,y=M[3]*(p.y+p.h)+M[5]+oy,w=2*p.w*k,h=2*p.h*k,r=Math.min(p.r*k,w/2,h/2),d=Math.min(2,devicePixelRatio||1),path=n=>{g.beginPath();g.roundRect(x+n,y+n,w-2*n,h-2*n,Math.max(0,r-n))};
    g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation="destination-over";
    const n=Math.min(w,h)*.045;path(n*.5);g.setLineDash([5*d,4*d]);g.lineWidth=1.3*d;g.strokeStyle="#7fc4ff";g.stroke();g.setLineDash([]);
    path(n);g.save();g.clip();if(own)g.drawImage(own,x+n,y+n,w-2*n,h-2*n);else{const W=Math.round(w-2*n),H=Math.round(h-2*n),R=Math.round(r-n),key=W+"/"+H+"/"+R;if(W>1&&H>1){if(seatKey!==key){seatKey=key;seatArt=symbol(W,H,Math.max(0,R),mk(W,H))}g.drawImage(seatArt,x+n,y+n,w-2*n,h-2*n)}}
    g.restore();g.restore()}
  // a neutral symbol of any shape: a rim, a field and a star
  let seatKey="",seatArt=null;
  function symbol(w,h,r,c){
    const g=c.getContext("2d"),m=Math.min(w,h),lin=(a,b,...C)=>{const q=g.createLinearGradient(0,a,0,b);C.forEach((v,i)=>q.addColorStop(i/(C.length-1),v));return q},box=(d,f)=>{g.beginPath();g.roundRect(d,d,w-2*d,h-2*d,Math.max(0,Math.min(r,m/2)-d));g.fillStyle=f;g.fill()};
    box(0,lin(0,h,"#8c9cc9","#46527e"));box(m*.035,lin(0,h,"#2b3354","#1e2440"));box(m*.06,lin(0,h,"#4b5a8c","#2c3559"));
    const X=w/2,Y=h/2,q=g.createRadialGradient(X,Y,0,X,Y,m*.55);q.addColorStop(0,"#7f92d055");q.addColorStop(1,"#7f92d000");box(m*.06,q);
    const R=m*.27,star=(k,dy,f)=>{g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,z=(i%2?R*.5:R)*k;g.lineTo(X+Math.cos(a)*z,Y+dy+Math.sin(a)*z)}g.closePath();g.lineJoin="round";g.lineWidth=m*.035;g.strokeStyle=g.fillStyle=f;g.stroke();g.fill()};
    star(1,m*.02,"#1a2038");star(1,0,lin(Y-R,Y+R,"#eef2ff","#a9b6de"));star(.62,-m*.005,lin(Y-R*.6,Y+R*.6,"#ffffff","#d5ddf5"));return c}
  // the same places for the other effects: they follow the picture, so a place is a picture of that shape
  const seatOf=()=>typeof IMG.place==="number"?IMG.place:-1;
  async function sit(i){
    const f=FORMS[i],fx=P.fx;IMG.next=i;
    if(!i)await loadImage(DEFAULT_IMG,"high_chip_spade",576);
    else{const m=Math.max(f[1],f[2]),w=Math.round(576*f[1]/m),h=Math.round(576*f[2]/m);await loadImage(symbol(w,h,Math.min(w,h)/2*f[3]/100,mk(w,h)).toDataURL(),"symbol",576)}
    IMG.place=i;IMG.next=null;stand(fx,!!i);
    // the rest of the library stands in the same place, except effects whose margins were set by hand
    for(const k in FX)if(k!==fx&&(FX[k].sp||FX[k].kit)){const p=CTX[k].P,d=defaultsOf(k).pad;if(p.spFit||i&&p.padX===d&&p.padY===d){stand(k,!!i);CTX[k].dirty=CTX[k].poster=true}}
    use(fx);buildPanel();changed()}
  // Spine effects and presets grow with the place; the margins grow too, so nothing is cut
  function stand(fx,on){const F=FX[fx],p=CTX[fx].P;if(!(F.sp||F.kit)||SPFX[F.sp]?.m.element||SPFX[F.sp]?.m.coin)return;use(fx);const pad=defaultsOf(fx).pad,m=Math.sqrt(IMG.W*IMG.H)+2*pad,q=on&&F.sp?spWide():[1,1];p.spFit=on;p.padLink=!on;p.padX=on?Math.max(pad,Math.ceil((m*q[0]-IMG.W)/2)):pad;p.padY=on?Math.max(pad,Math.ceil((m*q[1]-IMG.H)/2)):pad;p.pad=Math.max(p.padX,p.padY)}
  function pull(){const d=mkEl("div");addRow(d,["spPull","Растянуть вдоль места, %",0,100,5]);const r=d.firstChild;r.addEventListener("input",()=>stand(P.fx,true));r.addEventListener("click",()=>stand(P.fx,true));return r}
  // an effect without its picture still shows the place while it is being fitted
  function under(){const f=FX[cur],p=CTX[cur].P;if(!seat||edit||!(f.sp||f.kit)||!p.kOnly||SPFX[f.sp]?.m.element||SPFX[f.sp]?.m.coin||!p.spFit&&!(IMG.place>0))return;const g=cx2;g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation="destination-over";g.globalAlpha=1;g.drawImage(IMG.src,padX()*vs,padY()*vs,S.W*vs,S.H*vs);g.restore()}
  function places(host){
    const f=FX[P.fx];if(!f||SPFX[f.sp]?.m.coin||SPFX[f.sp]?.m.element)return;const box=mkEl("div",{className:"el-places"});
    FORMS.forEach((q,i)=>{const b=mkEl("button",{type:"button",onclick:()=>sit(i).catch(e=>toast(e.message,1))});b.innerHTML=ICONS[i];b.append(mkEl("span",{textContent:q[0]}));b.setAttribute("aria-pressed",seatOf()===i);box.append(b)});
    const b=mkEl("button",{type:"button",onclick:()=>$("file").click()});b.innerHTML=PHOTO;b.append(mkEl("span",{textContent:"Картинка"}));b.setAttribute("aria-pressed",seatOf()<0);box.append(b);box.setAttribute("role","group");box.setAttribute("aria-label","Куда ставим эффект");
    const kids=[box];if((f.sp||f.kit)&&IMG.W!==IMG.H){const i=mkEl("input",{type:"checkbox",checked:!!P.spFit});i.onchange=()=>{stand(P.fx,i.checked);buildPanel();changed()};kids.push(mkEl("label",{className:"chk"},i,mkEl("span",{textContent:"Увеличить эффект под место"})));if(P.spFit&&f.sp)kids.push(pull())}
    if((f.sp||f.kit)&&P.kOnly&&(P.spFit||IMG.place>0)){const i=mkEl("input",{type:"checkbox",checked:seat});i.onchange=()=>{seat=i.checked;if(!PL.playing)window.paint?.()};kids.push(mkEl("label",{className:"chk"},i,mkEl("span",{textContent:"Показывать место под эффектом"})))}
    const d=mkEl("details",{className:"acc el-acc",open:!("Подогнать под" in ACC)||ACC["Подогнать под"]},mkEl("summary",{textContent:"Подогнать под"}),mkEl("div",{},...kids));d.ontoggle=()=>{ACC["Подогнать под"]=d.open};const at=host.querySelector(".edbar");at?at.after(d):host.prepend(d)}
  async function picture(E,file,done){try{const b=await createImageBitmap(file),m=Math.min(1,900/Math.max(b.width,b.height)),c=mk(Math.max(1,Math.round(b.width*m)),Math.max(1,Math.round(b.height*m)));c.getContext("2d").drawImage(b,0,0,c.width,c.height);own=c;const a=Math.sqrt(b.width/b.height),n=v=>+(Math.round(v*20)/20).toFixed(2);seat=true;
      put(E,s=>Object.assign(s.common,{fw:Math.max(.5,Math.min(3,n(a))),fh:Math.max(.5,Math.min(2.5,n(1/a))),fr:s.common.fr===100?22:s.common.fr}),"common","form","Место","прежнее","своя картинка");done()}catch(e){toast(T_("Не удалось прочитать картинку"),1)}}
  // ----- the drawing before the last change, small and next to the new one; press it to see it full size
  function before(E,s){
    let b=$("elWas");const L=E?.el,w=L&&L.was;if(!w||!L.view){if(b)b.classList.remove("on");return}
    if(!b){b=mkEl("div",{id:"elWas"});const see=mkEl("button",{type:"button",className:"see",title:"Нажмите и держите, чтобы увидеть крупно"},mkEl("canvas"),mkEl("span"),mkEl("small")),x=mkEl("button",{type:"button",className:"off",textContent:"×",title:"Убрать сравнение"});x.setAttribute("aria-label","Убрать сравнение");b.append(see,x);$("view").append(b);
      const now=()=>FX[cur]?.sp&&SPFX[FX[cur].sp]?.el,on=v=>{const L=now();if(L&&!!L.peek!==v){L.peek=v;b.classList.toggle("big",v);if(!PL.playing)window.paint?.()}};
      see.onpointerdown=e=>{e.stopPropagation();see.setPointerCapture?.(e.pointerId);on(true)};see.onpointerup=see.onpointercancel=see.onlostpointercapture=()=>on(false);see.oncontextmenu=e=>e.preventDefault();see.onkeydown=e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();on(true)}};see.onkeyup=see.onblur=()=>on(false);
      x.onpointerdown=e=>e.stopPropagation();x.onclick=()=>{const L=now();if(L)L.was=L.edit=null;b.classList.remove("on")}}
    if(!b.classList.contains("on"))requestAnimationFrame(()=>b.classList.add("on"));const see=b.firstChild;see.children[1].textContent=T_(w.name);see.children[2].textContent=L.peek?T_("сейчас крупно: было {a}",{a:T_(w.from)}):T_("было {a}, стало {b}",{a:T_(w.from),b:T_(w.to)});
    if(PL.playing&&++wasT%3&&w.drawn)return;w.drawn=true;
    const W=cv.width,H=cv.height,c=see.firstChild,[M,t,B]=L.view,mx=(B[2]-B[0])*M[0]*.12,my=(B[3]-B[1])*M[0]*.12,x0=Math.max(0,M[0]*B[0]+M[4]-mx),y0=Math.max(0,M[3]*B[3]+M[5]-my),x1=Math.min(W,M[0]*B[2]+M[4]+mx),y1=Math.min(H,M[3]*B[1]+M[5]+my),iw=Math.max(1,x1-x0),ih=Math.max(1,y1-y0),k=Math.min(1,340/iw,260/ih),cw=Math.round(iw*k),ch=Math.round(ih*k);wasC=wasC||mk(W,H);if(wasC.width!==W||wasC.height!==H){wasC.width=W;wasC.height=H}if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
    const g=wasC.getContext("2d");g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);const snap=L.snap,K=lite(E,bent(E,pick(L,w.F,t),w.state.common),w.state.common.detail,w.state.common.fps),tt=L.snap??t,N=[M[0],0,0,M[3],M[4],M[5]];L.snap=snap;
    live(K,w.state.common,w.state.colors,L.e);if(!meshPreview.draw(g,K,tt,N))SPL.draw(g,K,tt,N,1);const x=c.getContext("2d");x.clearRect(0,0,cw,ch);x.imageSmoothingQuality="high";x.drawImage(wasC,x0,y0,iw,ih,0,0,cw,ch);
    if(K===E.K)live(K,L.state.common,L.state.colors,L.e)}
  // ----- panel
  const mkEl=(tag,o={},...k)=>{const e=Object.assign(document.createElement(tag),o);e.append(...k);return e};
  function row(E,g,d){
    const [k,name,min,max,step,def]=d,id="e_"+g+"_"+k,r=mkEl("div",{className:"row",title:name});r.dataset.ek=k;
    r.innerHTML="<label></label><input type='range' tabindex='-1'><span class='stp'><button type='button' class='dec' aria-label='Меньше' tabindex='-1'>−</button><input type='number' class='num'><button type='button' class='inc' aria-label='Больше' tabindex='-1'>+</button></span><button type='button' class='ic rst' title='Вернуть исходное' aria-label='Вернуть исходное'><svg viewBox='0 0 20 20' aria-hidden='true'><path d='M4.5 10a5.5 5.5 0 1 0 1.8-4.1M4 3.5v3h3'/></svg></button>";
    const lb=r.children[0],rg=r.children[1],nm=r.querySelector(".num"),n=(max-min)/step,big=Math.max(step,Math.round(n/40)*step);lb.textContent=name;lb.htmlFor=rg.id=id;for(const i of [rg,nm])Object.assign(i,{min,max,step});nm.setAttribute("aria-label",name);
    const get=()=>read(E.el.e,P.elem)[g][k],show=()=>{const v=get(),q=(v-min)/(max-min);rg.value=v;nm.value=fmt(v);rg.style.setProperty("--p",q*100+"%");rg.style.setProperty("--pn",q);r.classList.toggle("mod",Math.abs(v-def)>1e-9)};
    const set=v=>{if(!isFinite(v))return show();v=+Math.max(min,Math.min(max,v)).toFixed(3);if(v!==get())put(E,s=>{s[g][k]=v},g,k,name,fmt(get()),fmt(v));show()};
    rg.oninput=()=>{E.el.drag=true;set(+rg.value)};rg.onchange=()=>{E.el.drag=false;E.el.edit=null};nm.onchange=()=>set(parseFloat(nm.value));r.querySelector(".dec").onclick=()=>set(get()-big);r.querySelector(".inc").onclick=()=>set(get()+big);r.querySelector(".rst").onclick=lb.ondblclick=()=>set(def);r.show=show;show();return r}
  // name, from and to describe the change for the comparison and for the "being computed" label
  function put(E,fn,g,k,name,from,to){
    const L=E.el,s=read(L.e,P.elem),now=performance.now();if(g&&k!=="detail"&&k!=="fps"){
      if(!L.edit||L.edit.k!==k||!L.drag&&now-L.edit.t>900){L.was={F:L.shown||L.base,state:read(L.e,P.elem),name,from};L.edit={k}}
      L.edit.t=now;L.was.to=to;L.was.drawn=false;if(g==="shape"){freeze(E);(L.pend=L.pend||new Map()).set(k,name)}
      else if(lined(L.e)&&(k==="form"||FRAME.some(d=>d[0]===k))){freeze(E);L.quick=true;clearTimeout(L.quickT);L.quickT=setTimeout(()=>settle(E),260)}}
    fn(s);P.elem=write(L.e,s);changed()}
  const ramp=(R,u)=>{const x=u*3,i=Math.min(2,x|0),A=rgb(R[1+i]),B=rgb(R[2+i]);return"#"+A.map((v,k)=>h2(v+(B[k]-v)*(x-i))).join("")};
  // the fit section: where the effect will stand
  const PIC='<svg viewBox="0 0 40 28" aria-hidden="true">',shot=(w,h,r)=>PIC+'<rect x="'+(20-w/2)+'" y="'+(14-h/2)+'" width="'+w+'" height="'+h+'" rx="'+r+'"/></svg>',ICONS=[shot(20,20,10),shot(20,20,4.5),shot(25,19,2.8),shot(16,24,3.4),shot(34,12,5)],PHOTO=PIC+'<rect x="8" y="4" width="24" height="20" rx="3"/><path d="m9 20 7-7 5 5 3-3 7 6"/><circle cx="25" cy="10" r="1.8"/></svg>';
  function fitting(E,s){
    const e=E.el.e,round=!!e.round,rows=FRAME.filter(d=>d[0]!=="fr"||!e.frame).map(d=>row(E,"common",e.frame&&d[0]==="fw"?[...d.slice(0,5),base(e)[0]]:e.frame&&d[0]==="fh"?[...d.slice(0,5),base(e)[1]]:d)),file=mkEl("input",{type:"file",accept:"image/*",hidden:true}),box=mkEl("div",{className:"el-places"}),same=(c,f)=>c.fw===f[1]&&c.fh===f[2]&&(e.frame||c.fr===f[3]);
    const btn=(i,name,fn)=>{const b=mkEl("button",{type:"button",onclick:fn});b.innerHTML=i;b.append(mkEl("span",{textContent:name}));return b};
    const show=()=>{const c=read(e,P.elem).common;FORMS.forEach((f,i)=>box.children[i].setAttribute("aria-pressed",!own&&same(c,f)));box.lastChild.setAttribute("aria-pressed",!!own);rows.forEach(q=>q.show())};
    if(e.frame)box.classList.add("five");FORMS.forEach((f,i)=>box.append(btn(ICONS[i],f[0],()=>{own=null;seat=on.checked=true;put(E,s=>Object.assign(s.common,{fw:f[1],fh:f[2],fr:f[3]}),"common","form","Место","прежнее",f[0]);show()})));
    box.append(btn(PHOTO,"Картинка",()=>file.click()));file.onchange=()=>{if(file.files[0])picture(E,file.files[0],()=>{on.checked=true;show()});file.value=""};
    const on=mkEl("input",{type:"checkbox",checked:seat}),chk=mkEl("label",{className:"chk"},on,mkEl("span",{textContent:"Показывать место под эффектом"}));on.onchange=()=>{seat=on.checked;if(!PL.playing)window.paint?.()};
    box.setAttribute("role","group");box.setAttribute("aria-label","Куда ставим эффект");for(const r of rows)r.addEventListener("input",()=>requestAnimationFrame(show));show();
    const d=mkEl("details",{className:"acc el-acc",open:true},mkEl("summary",{textContent:"Подогнать под"}),mkEl("div",{},box,file,...rows,chk,mkEl("p",{className:"hint",textContent:round?"Эффект ложится по краю и сам обходит углы. Подложка видна только здесь, в файл она не попадёт.":e.frame?"Углы рамки не меняются, тянутся только стороны. Подложка видна только здесь, в файл она не попадёт.":"Эффект меняет размер вместе с местом и почти не растягивается. Подложка видна только здесь, в файл она не попадёт."})));d.dataset.t="fit";return d}
  // sections as tabs, one screen each
  let tab="fit";const TABS=[["fit","Подгонка"],["shape","Форма"],["color","Цвет"],["load","Нагрузка"],["more","Ещё"]];
  function tabs(E,noFit){
    const pane=document.querySelector('.pane[data-pane=set]');let n=$("elTabs");if(!n){n=mkEl("div",{id:"elTabs"});n.setAttribute("role","tablist");n.setAttribute("aria-label","Разделы свойств");pane.prepend(n)}
    n.hidden=!E;if(!E){delete pane.dataset.el;return}if(noFit&&tab==="fit")tab="shape";
    const show=()=>{pane.dataset.el=tab;for(const b of n.children)b.setAttribute("aria-selected",b.dataset.t===tab);if(tab==="load")info(E);if(!PL.playing)window.paint?.()};
    n.replaceChildren(...TABS.filter(t=>!noFit||t[0]!=="fit").map(([k,name])=>{const b=mkEl("button",{type:"button",textContent:name});b.setAttribute("role","tab");b.dataset.t=k;b.onclick=()=>{tab=k;show();n.closest(".insp").scrollTop=0};return b}));show()}
  function panel(host,layer){
    const E=FX[P.fx].sp&&SPFX[FX[P.fx].sp],top=$("elTop"),keep=top.E===E&&E?.el?[".el-now",".el-hint"].map(q=>top.querySelector(q)):[];top.hidden=!E?.el;top.replaceChildren();top.E=E;if(!E?.el){tabs(null);if(!layer)places(host);if(busyFor)$("elBusy").classList.remove("on");return}
    const e=E.el.e,s=read(e,P.elem),acc=(t,open,...k)=>{const d=mkEl("details",{className:"acc el-acc",open:t in ACC?ACC[t]:open});d.append(mkEl("summary",{textContent:t}),mkEl("div",{},...k));d.ontoggle=()=>{ACC[t]=d.open};return d};
    const sw=mkEl("div",{className:"el-sw"});sw.setAttribute("role","group");sw.setAttribute("aria-label","Показ сетки");["Эффект","С сеткой","Сетка"].forEach((t,i)=>{const b=mkEl("button",{type:"button",textContent:t});b.setAttribute("aria-pressed",wire===i);b.onclick=()=>{wire=i;[...sw.children].forEach((q,n)=>q.setAttribute("aria-pressed",n===i));if(!PL.playing)window.paint?.()};sw.append(b)});
    const rates=even(E),fr=mkEl("div",{className:"el-fr"},mkEl("span",{textContent:"Рисунков в секунду"}),mkEl("div",{className:"el-sw"},...rates.map((v,i)=>{const b=mkEl("button",{type:"button",textContent:String(Math.round(v))});b.setAttribute("aria-pressed",stride(E,s.common.fps)===i+1);b.onclick=()=>{put(E,q=>{q.common.fps=i?v:60},"common","fps");[...b.parentNode.children].forEach(q=>q.setAttribute("aria-pressed",q===b))};return b})));fr.hidden=!rates.length;
    const bn=mkEl("input",{type:"checkbox",checked:s.common.bones}),rig=mkEl("label",{className:"chk el-rig",title:"Нужны, только если править рисунок руками в Spine. Картинка с ними и без них одинаковая."},bn,mkEl("span",{textContent:"Кости для ручной правки в Spine"}));bn.onchange=()=>put(E,q=>{q.common.bones=bn.checked},"common","fps");
    top.append(row(E,"common",DETAIL),fr,keep[0]||mkEl("div",{className:"el-now"}),keep[1]||mkEl("p",{className:"el-hint"}),sw,rig);
    const pal=mkEl("div",{className:"el-pal"},...[["Свои",...[0,.33,.66,1].map(u=>e.colors.reduce((a,c)=>Math.abs(c[4]-u)<Math.abs(a[4]-u)?c:a)[2])],...RAMPS].map((R,n)=>{const i=mkEl("i");i.style.background="linear-gradient(135deg,"+R.slice(1).join()+")";return mkEl("button",{type:"button",onclick:()=>{put(E,s=>{for(const c of e.colors)s.colors[c[0]]=n?ramp(R,c[4]):c[2]},"colors","pal"+n,"Цвета","прежние",R[0]);const now=read(e,P.elem).colors;for(const d of cols)d.show(now)}},i,R[0])}));
    const cols=e.colors.map(c=>{const d=mkEl("div",{className:"line col"});d.innerHTML="<label></label><span class='colbox'><input type='color'><code></code></span>";const i=d.querySelector("input"),t=d.querySelector("code"),id="e_color_"+c[0];d.firstChild.textContent=c[1];d.firstChild.htmlFor=i.id=id;i.value=s.colors[c[0]];t.textContent=i.value.toUpperCase();i.oninput=()=>{t.textContent=i.value.toUpperCase();put(E,s=>{s.colors[c[0]]=i.value})};d.show=q=>{i.value=q[c[0]];t.textContent=i.value.toUpperCase()};return d});
    const yes=v=>v?"да":"нет",chk=(name,on,fn)=>{const i=mkEl("input",{type:"checkbox",checked:on}),d=mkEl("label",{className:"chk"},i,mkEl("span",{textContent:name}));i.onchange=()=>fn(i.checked);return d};
    const shape=[];if(e.text){const i=mkEl("input",{className:"txt el-word",maxLength:12,value:s.shape[e.text[0]],title:"Своё слово, до 12 букв: русские, украинские или латиница"});i.setAttribute("aria-label",e.text[1]);i.oninput=()=>{const v=i.value.replace(/[^\x20-\x7eА-Яа-яЁёІіЇїЄєҐґ]/g,"");if(v!==i.value)i.value=v;if(v.trim())put(E,s=>{s.shape[e.text[0]]=v},"shape",e.text[0],"Надпись",read(e,P.elem).shape[e.text[0]],v)};const ws=mkEl("div",{className:"el-sw el-words"},...WORDS.map(w=>mkEl("button",{type:"button",textContent:w,onclick:()=>{i.value=w;i.oninput()}})));ws.setAttribute("role","group");ws.setAttribute("aria-label","Готовые слова");const lb=mkEl("label",{className:"el-wl",textContent:"Своё слово"});lb.htmlFor=i.id="e_word";i.placeholder="Впишите слово";shape.push(lb,i,ws)}
    for(const d of e.shape)shape.push(d[0]==="loop"?chk(d[1],!!s.shape.loop,on=>put(E,s=>{s.shape.loop=+on},"shape","loop",d[1],yes(!on),yes(on))):row(E,"shape",d));
    const sd=e.shape.find(d=>d[0]==="seed");if(sd)shape.push(mkEl("button",{type:"button",className:"sec el-wide",textContent:"Другой рисунок",onclick:()=>{const v=1+Math.floor(Math.random()*sd[3]);put(E,s=>{s.shape.seed=v},"shape","seed",sd[1],read(e,P.elem).shape.seed,v);shape.find(r=>r.dataset.ek==="seed").show()}}));
    const list=[acc("Форма",true,...shape),acc("Цвет",true,pal,...cols,...(e.glow?[row(E,"common",GLOW)]:[]))];
    const place=fits(e)?fitting(E,s):null;if(place)list.unshift(place);
    if(!e.screen)list.splice(1,0,acc("Размер и положение",true,...COMMON.map(c=>row(E,"common",c)),chk("Отразить по горизонтали",s.common.flip,on=>put(E,s=>{s.common.flip=on},"common","flip","Отразить",yes(!on),yes(on)))));
    list.forEach(d=>d.dataset.t=d.dataset.t||{"Форма":"shape","Цвет":"color"}[d.firstChild.textContent]||"fit");
    const first=layer?host.children[1]:host.firstChild;for(const d of list)host.insertBefore(d,first||null);tabs(E,!fits(e));if(E.el.pend)busy(E,label(E.el),.02);info(E);warm(E)}
  // one drawing ahead of time: the workers are ready when the first slider moves
  function warm(E){const L=E.el;if(L.warm||L.wait)return;L.warm=true;const v=defs(L.e).shape,T=times(L);setTimeout(()=>{for(const u of [.4,.6])if(!L.wait)Pool.draft(L.e,v,[T[Math.floor(T.length*u)]]).catch(e=>console.warn(e))},600)}
  return{attach,sync,ready,paint,panel,skip,canvas}
})();

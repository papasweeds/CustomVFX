"use strict";
// Ready-made Spine VFX from effects/spine/<id>/ played over the picture. Files are loaded on demand:
// until an effect is opened (or hovered in the library) only its small poster.png is used.
const SPFX={};
function registerSp(m,local){
  const id="s_"+m.id,E=SPFX[m.id]={m,state:local?2:0,K:local||null,poster:null,err:null};
  FX[id]={sp:m.id,grp:m.group||"ui",poster:m.poster??0.4,name:m.name,preset:{sp:m.id,pad:90,soft:14,kOnly:true,kT:1,kSize:1,kGlow:0,kPause:0,kC1:"#3aa0ff",spTint:0,spX:0,spY:0,spBehind:false,spEd:"",...(m.element?{elem:"",pad:20,scale:1,fps:/fire_ring/.test(m.id)?20:/fire_(spiral|slash|pillar|vortex)|lightning_spiral/.test(m.id)?24:/fire|spiral/.test(m.id)?30:/dust|water|flash|halo|wind_(crescent|vortex|wisp)/.test(m.id)?48:24}:{})}};
  if(m.packed){
    const lang=()=>{try{return JSON.parse(localStorage.getItem("cvfx.prefs.v1")||"{}").lang}catch{}};
    FX[id].name=m.labels?.[({en:1,uk:2})[lang()]||0]||m.name;
    Object.assign(FX[id].preset,{fps:m.fps||30,spEd:JSON.stringify({solo:m.solo})});
  }
  CTX[id]={P:Object.assign({fx:id,scale:1,fps:30,smooth:true},BASE,FX[id].preset),S:blankS(),dirty:true,poster:true};
  if(!local&&!m.coin){const im=new Image();im.onload=()=>{E.poster=im;CTX[id].poster=true};im.src=EFFECTS_BASE+"spine/"+m.id+"/poster.png"}
  return id;
}
function loadSp(id){
  // a failed load is tried again a few seconds later, three times at most, and the person hears about it once
  const E=SPFX[id];if(E.state&&!(E.state===3&&(E.tries||0)<3&&Date.now()-(E.failAt||0)>4000))return;E.state=1;E.tries=(E.tries||0)+1;const base=EFFECTS_BASE+"spine/"+id+"/";
  const load=async()=>{
    if(E.m.coin)return CoinStudio.load(E);
    if(E.m.packed){
      const response=await fetch(base+"pack.zip");
      if(!response.ok)throw Error("pack.zip "+response.status);
      const files=await unzip(await response.arrayBuffer());
      const find=ext=>Object.keys(files).find(n=>n.endsWith(ext));
      const j=JSON.parse(new TextDecoder().decode(files[find(".json")]));
      const K=SPL.parse(j),images=await atlasCut(files,find(".atlas"));
      for(const path of K.paths){
        if(!images[path])throw Error(path+".png");
        K.img[path]=images[path];
      }
      K.raw=j;K.names=j.slots.map(s=>s.name);
      // The authored camera stays still through both clips. Flying objects can start outside it.
      const {x=0,y=0,width,height}=j.skeleton;
      K.camera=K.bounds=[x,y,x+width,y+height];
      return K;
    }
    const r=await fetch(base+"skeleton.json");
    if(!r.ok)throw Error("skeleton.json: "+r.status);
    const j=await r.json(),K=SPL.parse(j);K.raw=j;K.names=j.slots.map(s=>s.name);
    await Promise.all([...K.paths].map(p=>new Promise(res=>{const im=new Image();im.onload=()=>{K.img[p]=im;res()};im.onerror=()=>res();im.src=base+"images/"+p.split("/").map(encodeURIComponent).join("/")+".png"})));
    spPlace(K);if(E.m.element)return Elements.attach(E,K);K.bounds=SPL.bounds(K,40);return K;
  };
  E.ready=load().then(K=>{
    E.K=K;E.state=2;E.ed=null;
    for(const k in FX)if(FX[k].sp===id){CTX[k].dirty=true;CTX[k].poster=true}
    if(typeof cur!=="undefined"&&FX[cur]?.sp===id&&typeof buildPanel==="function"){
      ensure(cur);buildPanel();stats();
    }
  }).catch(e=>{E.state=3;E.err=e;E.failAt=Date.now();if(!E.told&&typeof cur!=="undefined"&&FX[cur]&&FX[cur].sp===id&&typeof toast==="function"){E.told=1;toast("Не удалось загрузить Spine-эффект «"+FX[cur].name+"». Проверьте сеть, я попробую ещё раз.",1)}});
}
// A Spine export from loose files, a folder or a .zip: skeleton .json plus pictures — an images folder, loose PNGs or an atlas (.atlas + its PNG pages)
const SPCUT=new WeakMap();
async function atlasCut(files,an){
  const dec=new TextDecoder(),dir=an.includes("/")?an.slice(0,an.lastIndexOf("/")+1):"",low={};Object.keys(files).forEach(n=>{low[n.toLowerCase()]=n});const pages=[];let page=null,reg=null;
  for(const line of dec.decode(files[an]).split(/\r?\n/)){if(!line.trim()){page=null;reg=null;continue}
    if(!page){page={name:line.trim(),regs:[]};pages.push(page);continue}
    const m=line.match(/^\s*(\w+)\s*:\s*(.*)$/);if(m&&(reg||/^(size|format|filter|repeat|pma|scale)$/.test(m[1]))){(reg||page)[m[1]]=m[2].split(",").map(v=>v.trim());continue}
    reg={name:line.trim()};page.regs.push(reg)}
  const out={};
  for(const pg of pages){const fn=low[(dir+pg.name).toLowerCase()]||low[pg.name.toLowerCase()]||Object.keys(files).find(n=>n.toLowerCase().endsWith("/"+pg.name.toLowerCase()));if(!fn)continue;
    const im=await new Promise(res=>{const i=new Image(),u=URL.createObjectURL(new Blob([files[fn]],{type:/\.webp$/i.test(fn)?"image/webp":"image/png"}));i.onload=()=>{URL.revokeObjectURL(u);res(i)};i.onerror=()=>{URL.revokeObjectURL(u);res(null)};i.src=u});if(!im)continue;
    for(const r of pg.regs){const n=v=>(v||[]).map(Number),bd=r.bounds?n(r.bounds):[...n(r.xy),...n(r.size)];if(bd.length<4||bd.some(isNaN))continue;const [x,y,w,h]=bd,of=r.offsets?n(r.offsets):r.orig?[...n(r.offset||["0","0"]),...n(r.orig)]:[0,0,w,h],rot=r.rotate&&(r.rotate[0]==="true"||r.rotate[0]==="90");
      const ow=of[2]||w,oh=of[3]||h,c=document.createElement("canvas");c.width=Math.max(1,ow);c.height=Math.max(1,oh);const g=c.getContext("2d"),dx=of[0],dy=oh-of[1]-h;
      if(rot){g.translate(dx+w,dy);g.rotate(Math.PI/2);g.drawImage(im,x,y,h,w,0,0,h,w)}else g.drawImage(im,x,y,w,h,dx,dy,w,h);
      if(pg.pma&&/^true$/i.test(pg.pma[0])){g.setTransform(1,0,0,1,0,0);const id=g.getImageData(0,0,c.width,c.height),d=id.data;for(let q=0;q<d.length;q+=4){const a=d[q+3];if(a&&a<255){d[q]=Math.min(255,Math.round(d[q]*255/a));d[q+1]=Math.min(255,Math.round(d[q+1]*255/a));d[q+2]=Math.min(255,Math.round(d[q+2]*255/a))}}g.putImageData(id,0,0)}out[r.name]=c}}
  return out}
async function spRead(files,fallbackName){
  const names=Object.keys(files),dec=new TextDecoder();let j=null,jn="",skelErr="";
  for(const n of names){if(!/\.json$/i.test(n)||/(^|\/)\./.test(n))continue;try{const o=JSON.parse(dec.decode(files[n]));if(o&&o.bones&&o.slots&&o.skins){j=o;jn=n;break}}catch(e){}}
  if(!j){const sn=names.find(n=>/\.skel(\.bytes)?$/i.test(n)&&!/(^|\/)\./.test(n));if(sn){try{j=SKEL.toJson(files[sn]);jn=sn.replace(/\.skel(\.bytes)?$/i,".json")}catch(e){throw new Error("не смог разобрать "+sn.split("/").pop()+": "+e.message)}}}
  if(!j)return null;
  const K0=SPL.parse(j),dir=jn.includes("/")?jn.slice(0,jn.lastIndexOf("/")+1):"",low={};names.forEach(n=>{low[n.toLowerCase()]=n});const bytes={},lost=[];
  // A packed sheet can have exactly the name of a region (chip.png / chip).
  // Resolve sheet names before loose images, even in a one-region atlas.
  const an=names.find(n=>/\.atlas(\.txt)?$/i.test(n)),pages=new Set();
  if(an){
    const base=an.slice(0,an.lastIndexOf("/")+1);
    for(const page of dec.decode(files[an]).trim().split(/\r?\n[ \t]*\r?\n/)){
      const image=page.trim().split(/\r?\n/,1)[0].trim().toLowerCase();
      const sheet=low[(base+image).toLowerCase()]||low[image]||names.find(n=>n.toLowerCase().endsWith("/"+image));
      if(sheet)pages.add(sheet);
    }
  }
  for(const p of K0.paths){const cand=[dir+"images/"+p+".png",dir+p+".png","images/"+p+".png",p+".png"].map(c=>low[c.toLowerCase()]).find(n=>n&&!pages.has(n))||names.find(n=>!pages.has(n)&&n.toLowerCase().endsWith("/"+p.toLowerCase()+".png"));if(cand)bytes[p]=files[cand];else lost.push(p)}
  let atlas=false;
  // regions cut from the atlas are encoded to PNG all at once (for saving and export); the cut canvases are kept so spBuild needs no second decode
  if(lost.length&&an){const regs=await atlasCut(files,an),got=lost.filter(p=>regs[p]||regs[p.split("/").pop()]);
    await Promise.all(got.map(p=>{const c=regs[p]||regs[p.split("/").pop()];return new Promise(r=>c.toBlob(b=>{if(!b)return r();b.arrayBuffer().then(a=>{bytes[p]=new Uint8Array(a);SPCUT.set(bytes[p],c)}).finally(r)},"image/png"))}));
    const ok=got.filter(p=>bytes[p]);if(ok.length){atlas=true;for(const p of ok)lost.splice(lost.indexOf(p),1)}}
  const base=(jn.split("/").pop()||fallbackName).replace(/(_spine)?\.json$/i,"")||fallbackName;
  return{j,bytes,lost,atlas,base,unsup:K0.unsup,total:K0.paths.size,anims:K0.anims.length,slots:K0.slots.length,dur:K0.dur,ver:(j.skeleton&&j.skeleton.spine)||"?"}}
async function spBuild(j,bytes){const K=SPL.parse(j);K.raw=j;K.names=j.slots.map(s=>s.name);
  await Promise.all(Object.keys(bytes).map(p=>new Promise(res=>{const cut=SPCUT.get(bytes[p]);if(cut){K.img[p]=cut;return res()}const im=new Image(),u=URL.createObjectURL(new Blob([bytes[p]],{type:"image/png"}));im.onload=()=>{URL.revokeObjectURL(u);K.img[p]=im;res()};im.onerror=()=>{URL.revokeObjectURL(u);res()};im.src=u})));
  spPlace(K);K.bounds=SPL.bounds(K,40);return K}
// a lost picture is shown as an empty frame with a cross, so the animation still plays; the export lists these frames as missing.
// Every picture of every skin counts, and each frame of a sequence by its own name.
function spPlace(K){const size={};K.atts.forEach(sl=>{for(const n in sl){const a=sl[n];if(!a||!a.path)continue;for(const p of a.seq&&K.seqPath?Array.from({length:a.seq.n},(_,i)=>K.seqPath(a,i)):[a.path])size[p]=a}});
  for(const p of K.paths){if(K.img[p])continue;const a=size[p]||{},w=Math.max(8,Math.min(1024,Math.round(a.w||64))),h=Math.max(8,Math.min(1024,Math.round(a.h||64))),c=document.createElement("canvas");c.width=w;c.height=h;c._ph=1;const g=c.getContext("2d"),lw=Math.max(1.5,Math.min(w,h)/40);g.fillStyle="rgba(255,60,160,.14)";g.fillRect(0,0,w,h);g.strokeStyle="rgba(255,60,160,.9)";g.lineWidth=lw;g.setLineDash([lw*4,lw*3]);g.strokeRect(lw/2,lw/2,w-lw,h-lw);g.setLineDash([]);g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(w,0);g.lineTo(0,h);g.stroke();K.img[p]=c}}
// No skeleton, only pictures (possibly next to a .spine project, which cannot be read): every folder of numbered PNGs becomes a frame-by-frame animation at 30 fps
async function seqRead(files,fallbackName){
  const png=Object.keys(files).filter(n=>/\.png$/i.test(n)&&!/(^|\/)\./.test(n)),by={};if(!png.length)return null;
  png.forEach(n=>{const d=n.includes("/")?n.slice(0,n.lastIndexOf("/")):"";(by[d]=by[d]||[]).push(n)});
  let dirs=Object.keys(by).filter(d=>by[d].length>1);const single=!dirs.length;if(single)dirs=Object.keys(by);
  const cmp=new Intl.Collator(undefined,{numeric:true}).compare,bytes={},bones=[{name:"root"}],slots=[],att={},anims={},FPS=30;let frames=0,W=0,H=0;
  for(const d of dirs.sort(cmp)){const list=by[d].sort(cmp),nm=(d.split("/").pop()||fallbackName||"seq").replace(/[^\w\-а-яё ]/gi,"_"),sn=slots.some(s=>s.name===nm)?nm+"_"+slots.length:nm,keys=[],at={};
    for(let i=0;i<list.length;i++){const p=sn+"/"+String(i).padStart(4,"0");let w=64,h=64;try{const bm=await createImageBitmap(new Blob([files[list[i]]],{type:"image/png"}));w=bm.width;h=bm.height;bm.close&&bm.close()}catch(e){continue}
      bytes[p]=files[list[i]];at[p]={width:w,height:h};keys.push(keys.length?{time:Math.round(i/FPS*1e4)/1e4,name:p}:{name:p});W=Math.max(W,w);H=Math.max(H,h);frames++}
    if(!keys.length)continue;if(keys.length>1)keys.push({time:Math.round(list.length/FPS*1e4)/1e4,name:null});
    slots.push({name:sn,bone:"root",attachment:keys[0].name});att[sn]=at;if(keys.length>1)anims[sn]={slots:{[sn]:{attachment:keys}}}}
  if(!slots.length)return null;if(!Object.keys(anims).length)anims.animation={};
  const j={skeleton:{hash:"seq",spine:"4.2.00",x:-W/2,y:-H/2,width:W,height:H,images:"./images/",fps:FPS},bones,slots,skins:[{name:"default",attachments:att}],animations:anims};
  return{j,bytes,lost:[],atlas:false,seq:true,frames,base:(fallbackName||"sequence"),total:frames,anims:Object.keys(anims).length,slots:slots.length,ver:"4.2"}}

// the edits made in the panel live in P.spEd as JSON: {an:{name:{off,sp,sh}},sl:{slot:{hide,c,a}}}
function spEdits(E){if(E.edSrc!==P.spEd||!E.ed){E.edSrc=P.spEd;let ed={};try{ed=JSON.parse(P.spEd||"{}")||{}}catch(e){}if(E.m.coin)ed.solo=CoinStudio.clipName(ed.solo);
    E.ed=ed;const K=E.K;
    if(K){if(K.skin0==null)K.skin0=K.skin;const want=ed.skin||K.skin0;if(K.setSkin&&want&&want!==K.skin)K.setSkin(want);const sl=[];for(const n in ed.sl||{}){const i=K.names?K.names.indexOf(n):-1,o=ed.sl[n];if(i>=0)sl[i]={hide:!!o.hide,c:o.c?SPL.hex(o.c.replace("#","")+"ff").slice(0,3):null,a:o.a}}E.ov={an:ed.an||{},sl,solo:ed.solo&&K.anims.some(a=>a.name===ed.solo)?ed.solo:null};K.ov=E.ov;E.bnd=K.camera||((E.ov.solo||ed.skin)?SPL.bounds(K,40):null)}}
  return E.ed}
function spDur(E){const K=E.K;if(!K)return E.m.duration||2;const edd=spEdits(E),an=edd.an||{};if(E.ov&&E.ov.solo){const A=K.anims.find(a=>a.name===E.ov.solo),o=an[A.name];return Math.max(0.05,A.dur/((o&&o.sp)||1)+((o&&o.sh)||0))}let d=0,any=false;for(const A of K.anims){const o=an[A.name];if(o&&o.off)continue;any=true;d=Math.max(d,A.dur/((o&&o.sp)||1)+((o&&o.sh)||0))}// a skeleton whose animations are all of zero length (a still picture, one key at 0) still plays as a still for the library's length or 1 s
  return any&&d>0?d:K.dur>0?K.dur:(E.m&&E.m.duration)||1}
// writes the edits into a copy of the original skeleton JSON
function spBake(E){const j=JSON.parse(JSON.stringify(E.K.raw)),wide=P.spFit&&!E.el?spWide():null,ed=spEdits(E),r4=v=>Math.round(v*1e4)/1e4,mul=(hex,c,a)=>{const v=SPL.hex(hex||"ffffffff"),q=c?SPL.hex(c.replace("#","")+"ff"):[1,1,1,1],h=x=>Math.max(0,Math.min(255,Math.round(x*255))).toString(16).padStart(2,"0");return h(v[0]*q[0])+h(v[1]*q[1])+h(v[2]*q[2])+h(v[3]*(a==null?1:a))};
  // the panel's speed and shift of each animation, and «Растяжение времени ×» for all of them, go into the key times (and a sequence's frame delay)
  const kT=P.kT>0&&isFinite(P.kT)?P.kT:1;
  for(const n in j.animations||{}){const o=(ed.an&&SPL.own(ed.an,n))||{},A=j.animations[n];if(o.off){delete j.animations[n];continue}const sp=(o.sp||1)/kT,sh=(o.sh||0)*kT;if(Math.abs(sp-1)<1e-9&&!sh)continue;
    // with a shift, the preview holds the first key until the animation starts, Spine would show the setup pose there:
    // a timeline whose first key is at 0 gets a held copy of it at 0 (not events and physics resets, which would fire twice)
    const hold=(v,nm)=>{const k0=v[0];if(!sh||nm==="events"||nm==="reset"||!k0||typeof k0!=="object"||Array.isArray(k0))return;
      const c=JSON.parse(JSON.stringify(k0));c.time=0;if(nm==="sequence"){c.mode="hold";delete c.delay}else if(!("name" in c)&&nm!=="drawOrder")c.curve="stepped";else delete c.curve;v.unshift(c)};
    const walk=(v,nm)=>{if(Array.isArray(v)){const k0=v[0];for(const k of v)if(k&&typeof k==="object"&&!Array.isArray(k)){if("time" in k||sh)k.time=r4((k.time||0)/sp+sh);if(typeof k.delay==="number")k.delay=r4(k.delay/sp);if(Array.isArray(k.curve))for(let i=0;i<k.curve.length;i+=2)k.curve[i]=r4(k.curve[i]/sp+sh);for(const q in k)if(q!=="curve"&&q!=="vertices"&&q!=="offsets")walk(k[q],q)}
      if(k0&&typeof k0==="object"&&!Array.isArray(k0)&&sh>0&&Math.abs((+k0.time||0)-r4(sh))<1e-9)hold(v,nm)}else if(v&&typeof v==="object")for(const q in v)walk(v[q],q)};walk(A,"")}
  for(const n in ed.sl||{}){const o=ed.sl[n],s=j.slots.find(x=>x.name===n);if(!s)continue;
    if(o.hide){delete s.attachment;for(const an in j.animations||{}){const T=j.animations[an].slots&&j.animations[an].slots[n];if(T)delete T.attachment}}
    if(o.c||o.a!=null){s.color=mul(s.color,o.c,o.a);for(const an in j.animations||{}){const T=j.animations[an].slots&&j.animations[an].slots[n];if(!T)continue;
      (T.rgba||[]).forEach(k=>{k.color=mul(k.color,o.c,o.a)});(T.rgb||[]).forEach(k=>{k.color=mul((k.color||"ffffff")+"ff",o.c,1).slice(0,6)});(T.rgba2||[]).forEach(k=>{k.light=mul(k.light,o.c,o.a)});(T.rgb2||[]).forEach(k=>{k.light=mul((k.light||"ffffff")+"ff",o.c,1).slice(0,6)});if(o.a!=null)(T.alpha||[]).forEach(k=>{k.value=r4((k.value??0)*o.a)})}}}
  if(wide&&j.bones&&j.bones[0]){const b=j.bones[0];b.scaleX=r4((b.scaleX??1)*wide[0]);b.scaleY=r4((b.scaleY??1)*wide[1])}
  return j}
// Skin a round mesh with the current symbol. Trim only transparent margins, keeping
// the user's source intact. The editor and per-card library images can be different.
const spFaces=new WeakMap();
function spFace(E,src){
  if(!E.m.face||!src)return;
  let img=spFaces.get(src);
  if(!img){
    const {width:w,height:h}=src,d=src.getContext("2d").getImageData(0,0,w,h).data;
    let l=w,r=-1,u=h,b=-1;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>0){
      l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);b=Math.max(b,y);
    }
    if(r<l)img=src;
    else{
      img=document.createElement("canvas");img.width=r-l+1;img.height=b-u+1;
      img.getContext("2d").drawImage(src,-l,-u);
    }
    spFaces.set(src,img);
  }
  if(E.K.img[E.m.face]!==img){
    E.K.img[E.m.face]=img;E.K.tint.clear();E.K.tintPx=0;
  }
}
function buildSp(){const E=SPFX[P.sp];if(E.el){Elements.sync(E);if(!E.m.screen){const q=Elements.canvas(E)||[1,1],m=Math.max(IMG.W,IMG.H);S.W=Math.round(m*q[0]);S.H=Math.round(m*q[1])}}E.dur=spDur(E);const d=E.dur*P.kT;S.loop=!(P.kPause>0);S.tail=P.kPause>0?P.kPause:0;S.duration=Math.max(0.2,d+S.tail)}
// a long or a tall place: the effect takes its size from the area of the picture and stretches a little along it
function spWide(){if(!IMG.src)return[1,1];const q=Math.pow(Math.max(.2,Math.min(5,IMG.W/IMG.H)),Math.max(0,Math.min(100,P.spPull))/200);return[q,1/q]}
function renderSp(ctx,t,s,fw,fh,preview){
  const E=SPFX[P.sp],pad=P.pad,W=S.W,H=S.H,X=(pad+W/2)*s,Y=(pad+H/2)*s;
  if((E.state===0||E.state===3)&&(P.fx===cur||(typeof hov!=="undefined"&&P.fx===hov)))loadSp(P.sp);
  const sym=()=>{if(!P.kOnly){ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.drawImage(S.src,pad*s,pad*s,W*s,H*s)}};
  if(E.state!==2){sym();if(E.poster){const m=Math.min(fw,fh)*0.92;ctx.globalAlpha=E.state===1?0.45:1;ctx.drawImage(E.poster,X-m/2,Y-m/2,m,m);ctx.globalAlpha=1}return}
  if(E.el){Elements.sync(E,t/P.kT);preview=meshPreview.draw}
  spFace(E,S.src);spEdits(E);
  const K=E.K,b=(!E.el&&E.bnd||K.bounds),bw=Math.max(1,b[2]-b[0]),bh=Math.max(1,b[3]-b[1]),k=Math.min((W+2*pad)/bw,(H+2*pad)/bh)*0.96*P.kSize*s,[gx,gy]=P.spFit&&!E.el?spWide().map(v=>v*Math.sqrt(W*H)*1.063/Math.max(bw,bh)*P.kSize*s/k):[1,1];
  const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,own=E.el&&!E.m.screen,ox=own?0:P.spX/100*(W+2*pad)*s,oy=own?0:P.spY/100*(H+2*pad)*s,te=t/P.kT;
  // A guide for the vortex sits between the original back and front passes.
  // It is preview-only, so the Spine archive always contains the isolated effect.
  let guide;
  if(E.m.wrap&&!P.kOnly&&!P.spBehind){
    const size=810/Math.max(W,H);
    guide={index:K.names.findIndex(n=>n.startsWith("fore")),img:S.src,w:W*size,h:H*size};
  }
  if(!guide&&!P.spBehind)sym();
  K.ov=E.ov||null;const ED=spDur(E);
  if(te<=ED+1e-6){
    const L=layer("SP",fw,fh);L.imageSmoothingEnabled=true;
    const M=[k*gx,0,0,-k*gy,X+ox-k*gx*cx,Y+oy+k*gy*cy],time=E.el?.snap??Math.min(te,ED);
    if(!preview?.(L,K,time,M,guide))SPL.draw(L,K,time,M,1,guide);
    if(E.el){E.el.view=[M,time,b];if(E.m.screen){const a=Math.round(M[0]*b[0]+M[4]),z=Math.round(M[0]*b[2]+M[4]),u=Math.round(M[3]*b[3]+M[5]),d=Math.round(M[3]*b[1]+M[5]);L.setTransform(1,0,0,1,0,0);L.clearRect(0,0,a,fh);L.clearRect(z,0,fw-z,fh);L.clearRect(0,0,fw,u);L.clearRect(0,d,fw,fh-d)}}
    if(P.spTint>0){const T=layer("SPT",fw,fh);T.drawImage(L.canvas,0,0);T.globalCompositeOperation="color";T.fillStyle=P.kC1;T.fillRect(0,0,fw,fh);T.globalCompositeOperation="destination-in";T.drawImage(L.canvas,0,0);
      L.globalCompositeOperation="source-atop";L.globalAlpha=Math.min(1,P.spTint);L.drawImage(T.canvas,0,0);L.globalAlpha=1;L.globalCompositeOperation="source-over"}
    ctx.setTransform(1,0,0,1,0,0);
    if(P.kGlow>0){const q=Math.max(2,Math.min(fw,fh)*0.012),gw=Math.max(1,Math.ceil(fw/q)),gh=Math.max(1,Math.ceil(fh/q)),G=layer("SPG",gw,gh);G.imageSmoothingEnabled=true;G.imageSmoothingQuality="high";G.drawImage(L.canvas,0,0,gw,gh);
      ctx.imageSmoothingEnabled=true;ctx.globalCompositeOperation="lighter";ctx.globalAlpha=Math.min(1,P.kGlow*0.6);ctx.drawImage(G.canvas,0,0,fw,fh);ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1}
    ctx.drawImage(L.canvas,0,0);ctx.imageSmoothingEnabled=P.smooth}
  if(P.spBehind)sym();
}

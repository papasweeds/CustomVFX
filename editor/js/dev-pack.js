"use strict";
// «Для разработчика»: one archive for the game developer — spine/ (JSON + atlas), sheet/ (TexturePacker sprite sheet),
// preview.gif, effect.json with the effect's parameters and README.md in Russian and English built from the same data.
// File names follow the template from the «Файлы» section: {игра}_{символ}_{эффект}_v{N}.

/* ---------- file name template ---------- */
const NAMES=(()=>{const d={tpl:"{символ}_{эффект}",game:"",ver:1};try{return Object.assign(d,JSON.parse(localStorage.getItem("cvfx.names.v1")||"{}"))}catch(e){return d}})();
function nameFrom(tpl,o){const s=String(tpl||"").replace(/\{(игра|game|символ|symbol|эффект|effect|v|N|версия)\}/gi,(m,k)=>{k=k.toLowerCase();
    return k==="игра"||k==="game"?o.game:k==="символ"||k==="symbol"?o.sym:k==="эффект"||k==="effect"?o.fx:String(o.ver)});
  return translit(s).replace(/[^\w\-]+/g,"_").replace(/_{2,}/g,"_").replace(/^[_\-]+|[_\-]+$/g,"")}
function devBase(){return(nameFrom(NAMES.tpl,{game:NAMES.game,sym:IMG.name,fx:P.fx,ver:NAMES.ver})||(IMG.name+"_"+P.fx))+(P.reverse&&!S.loop?"_rev":"")}
(()=>{const t=$("nmtpl"),g=$("nmgame"),v=$("nmver"),ex=$("nmex");if(!t)return;t.value=NAMES.tpl;g.value=NAMES.game;v.value=NAMES.ver;
  const show=()=>{ex.textContent="Пример: "+devBase()+"_dev.zip"},
    sync=()=>{NAMES.tpl=t.value.trim()||"{символ}_{эффект}";NAMES.game=translit(g.value.trim()).replace(/[^\w\-]+/g,"_");NAMES.ver=Math.max(1,parseInt(v.value)||1);
      try{localStorage.setItem("cvfx.names.v1",JSON.stringify(NAMES))}catch(e){}show()};
  t.oninput=g.oninput=v.oninput=sync;t.onchange=()=>{if(!t.value.trim())t.value=NAMES.tpl};v.onchange=()=>{v.value=NAMES.ver};
  $("nm").addEventListener("change",show);$("fx").addEventListener("change",()=>setTimeout(show,0));show();window.devNameShow=show;
  // a gallery click or a new picture sets the effect and the name without a change event
  if(typeof stats==="function"){const base=stats;stats=function(){const r=base.apply(this,arguments);try{show()}catch(e){}return r}}})();

/* ---------- effect.json ---------- */
function devBlend(){if(P.fx==="glint"&&P.gOnly)return"add";return"normal"}
function devInfo(){const L=sheetLayout(),f=FX[P.fx],s=P.scale,px=padX(),py=padY();
  return{name:f.name,id:P.fx,duration:R(S.duration,4),fps:P.fps,frames:L.n,loop:!!S.loop,reversed:!!(P.reverse&&!S.loop),
    frameSize:{w:L.fw,h:L.fh},
    // the symbol sits in the middle of every frame: the frame's centre is the symbol's centre
    anchor:{x:0.5,y:0.5,note:"centre of the frame = centre of the symbol"},
    symbolRect:{x:Math.round(px*s),y:Math.round(py*s),w:Math.round(S.W*s),h:Math.round(S.H*s)},
    symbolSource:{w:S.W,h:S.H},
    scale:s,recommendedScale:R(1/s,4),blend:devBlend(),smoothing:P.smooth!==false,
    layers:layParse(P.lay).filter(l=>!l.off&&FX[l.fx]&&CTX[l.fx]&&CTX[l.fx].P!==P).map(l=>({id:l.fx,name:FX[l.fx].name,start:R(l.st||0,3),speed:l.sp||1,opacity:l.op==null?1:l.op,blend:l.bl||"normal",spineFrameStep:Math.max(1,Math.round(l.ef||1)),spineImageScale:Math.max(0.1,Math.min(1,l.es||1))}))}}

/* ---------- README ---------- */
function devReadme(I,pk){const b=pk.base,sp=pk.spine,sh=pk.sheet,nd=sp&&sp.json&&typeof spNeeds==="function"?spNeeds(sp.json):{},mb=v=>v<1048576?Math.max(1,Math.round(v/1024))+" KB":(v/1048576).toFixed(2)+" MB",lst=pk.files.map(f=>"- `"+f.name+"` — "+mb(f.data.length)).join("\n"),
    anims=sp?Object.keys(sp.json.animations||{}):[],note=($("spnote").textContent||"").trim(),blendRu=I.blend==="add"?"Add (сложение, additive)":"обычный (normal)",blendEn=I.blend==="add"?"Add (additive)":"normal";
  const ru=["# "+I.name,"","Пакет эффекта для разработчика, собран в CustomVFX.","",
    "## Что в архиве","",lst,"","Всего: "+mb(pk.total)+".","",
    "## Параметры","",
    "- Длительность: "+I.duration+" с, "+(I.loop?"цикл":"без цикла")+(I.reversed?", задом наперёд":"")+".",
    "- Кадров в секунду: "+I.fps+", кадров: "+I.frames+".",
    "- Размер кадра: "+I.frameSize.w+"×"+I.frameSize.h+" px. Символ в центре кадра, прямоугольник символа: x "+I.symbolRect.x+", y "+I.symbolRect.y+", "+I.symbolRect.w+"×"+I.symbolRect.h+" px.",
    "- Точка привязки: центр кадра совпадает с центром символа (0.5, 0.5).",
    "- Режим наложения: "+blendRu+".",
    png8On()?"- PNG спрайт-листа и PNG-страницы атласа сжаты до 256 цветов с прозрачностью (индексированные).":null,
    "- Выгружено в масштабе "+I.scale+"; чтобы эффект совпал по размеру с исходным символом ("+I.symbolSource.w+"×"+I.symbolSource.h+" px), масштаб в игре "+I.recommendedScale+".",
    I.layers.length?"- Слои таймлайна ("+I.layers.map(l=>l.name).join(", ")+") есть в спрайт-листе и превью"+(sp&&sp.kind==="seq"?" и в Spine — своими слотами (`tl<номер>_<эффект>`).":", в Spine их нет."):null,
    "","## Как подключить","",
    sp?"**Spine.** Файлы `spine/"+sp.name+".json`, `spine/"+sp.name+".atlas` и страницы атласа лежат в одной папке. Загрузите скелет вместе с атласом рантаймом Spine версии "+sp.ver+" ("+(sp.pma?"premultiplied alpha — включите PMA":"обычная альфа, без PMA")+"). Анимации: "+anims.map(a=>"`"+a+"`").join(", ")+". Слотов: "+sp.slots+"."+(nd.dark?" Часть слотов окрашена двумя цветами (tint black): включите в рантайме two-color tint, иначе тёмный цвет пропадёт.":"")+(nd.add?" Есть слоты с режимом наложения Additive/Screen/Multiply.":""):"**Spine.** Не выгружен: "+pk.spineErr,
    "",
    sh.multi?"**Спрайт-лист.** Несколько листов `sheet/"+b+"_sheet-0.png` … в формате мультипака TexturePacker (JSON hash, `meta.related_multi_packs`), список кадров анимации — в `sheet/"+b+"_sheet-0.json`. Кадры обрезаны: позиция внутри полного кадра — `spriteSourceSize`, полный размер — `sourceSize`.":
      "**Спрайт-лист.** `sheet/"+b+"_sheet.png` и `sheet/"+b+"_sheet.json` в формате TexturePacker (JSON hash). Анимация `"+sh.anim+"` — список кадров по порядку. "+(sh.packed?"Кадры обрезаны: позиция внутри полного кадра — `spriteSourceSize`, полный размер — `sourceSize`.":"Кадры не обрезаны, сетка "+sh.cols+"×"+sh.rows+"."),
    "","**Превью.** `preview.gif` — как эффект выглядит, для сверки; в игру его не кладут.",
    "","**Данные.** `effect.json` — те же параметры для кода.",
    note?"\n## Ограничения\n\n"+note:null].filter(x=>x!==null).join("\n").replace(/\n{3,}/g,"\n\n");
  const en=["# "+I.name+" (English)","","Effect package for the game developer, made with CustomVFX.","",
    "## Contents","",lst,"","Total: "+mb(pk.total)+".","",
    "## Parameters","",
    "- Duration: "+I.duration+" s, "+(I.loop?"looping":"plays once")+(I.reversed?", reversed":"")+".",
    "- Frame rate: "+I.fps+" fps, "+I.frames+" frames.",
    "- Frame size: "+I.frameSize.w+"×"+I.frameSize.h+" px. The symbol is centred in the frame; symbol rectangle: x "+I.symbolRect.x+", y "+I.symbolRect.y+", "+I.symbolRect.w+"×"+I.symbolRect.h+" px.",
    "- Anchor: the frame centre is the symbol centre (0.5, 0.5).",
    "- Blend mode: "+blendEn+".",
    png8On()?"- Sprite sheet and atlas PNGs are reduced to 256 colours with alpha (indexed).":null,
    "- Exported at scale "+I.scale+"; to match the original symbol ("+I.symbolSource.w+"×"+I.symbolSource.h+" px) use scale "+I.recommendedScale+" in the game.",
    I.layers.length?"- Timeline layers ("+I.layers.map(l=>l.id).join(", ")+") are in the sprite sheet and the preview"+(sp&&sp.kind==="seq"?" and in Spine as their own slots (`tl<number>_<effect>`).":", not in Spine."):null,
    "","## How to use","",
    sp?"**Spine.** `spine/"+sp.name+".json`, `spine/"+sp.name+".atlas` and the atlas pages stay in one folder. Load the skeleton with its atlas in a Spine runtime, data version "+sp.ver+" ("+(sp.pma?"premultiplied alpha: turn PMA on":"straight alpha, no PMA")+"). Animations: "+anims.map(a=>"`"+a+"`").join(", ")+". Slots: "+sp.slots+"."+(nd.dark?" Some slots use two-colour tint (tint black): turn two-color tint on in the runtime, or the dark colour is lost.":"")+(nd.add?" Some slots use the Additive, Screen or Multiply blend mode.":""):"**Spine.** Not exported: "+pk.spineErr,
    "",
    sh.multi?"**Sprite sheet.** Several sheets `sheet/"+b+"_sheet-0.png` … as a TexturePacker multipack (JSON hash, `meta.related_multi_packs`); the animation frame list is in `sheet/"+b+"_sheet-0.json`. Frames are trimmed: `spriteSourceSize` is the offset inside the full frame, `sourceSize` the full size.":
      "**Sprite sheet.** `sheet/"+b+"_sheet.png` and `sheet/"+b+"_sheet.json`, TexturePacker JSON hash. Animation `"+sh.anim+"` lists the frames in order. "+(sh.packed?"Frames are trimmed: `spriteSourceSize` is the offset inside the full frame, `sourceSize` the full size.":"Frames are not trimmed, grid "+sh.cols+"×"+sh.rows+"."),
    "","**Preview.** `preview.gif` shows how the effect should look; it is not a game asset.",
    "","**Data.** `effect.json` has the same parameters for code.",
    note?"\n## Limitations (from the editor, in Russian)\n\n"+note:null].filter(x=>x!==null).join("\n").replace(/\n{3,}/g,"\n\n");
  return ru+"\n\n---\n\n"+en+"\n"}

/* ---------- preview.gif at most 320 px wide ---------- */
async function devGif(){const keep=P.scale,fw=FW();P.scale=Math.min(keep,Math.max(0.05,320/Math.max(1,fw)));
  try{const r=gifRate(Math.min(P.fps,25)),kf=P.fps;P.fps=r.fps;try{const{L,frames}=await renderFrames("Превью"),g=await gifWork(frames,L.fw,L.fh,r.d,64,i=>say("Превью: сжатие "+Math.round(i/L.n*100)+"%"));return{data:g,w:L.fw,h:L.fh,fps:Math.round(r.fps*100)/100}}finally{P.fps=kf}}
  finally{P.scale=keep;use(cur)}}

/* ---------- the archive ---------- */
async function devPack(){const base=devBase(),files=[],I=devInfo(),pk={base,files};
  // sprite sheet
  say("Для разработчика: спрайт-лист…");await nextFrame();
  const b=buildSheet(base);if(b.sheets){for(const q of b.sheets){const n=q.name;
      files.push({name:"sheet/"+n+".png",data:await outPng(q.sheet)},{name:"sheet/"+n+".json",data:txt(JSON.stringify(q.json))})}pk.sheet={multi:true,count:b.sheets.length}}
  else{b.json.meta.image=base+"_sheet.png";files.push({name:"sheet/"+base+"_sheet.png",data:await outPng(b.sheet)},{name:"sheet/"+base+"_sheet.json",data:txt(JSON.stringify(b.json))});
    pk.sheet={multi:false,anim:Object.keys(b.json.animations)[0],packed:b.json.meta.packed,cols:b.json.meta.columns,rows:b.json.meta.rows}}
  // spine for the engine
  try{say("Для разработчика: Spine…");const m=Object.assign(await spModel(),{name:base}),o=spPrefs(),e=await spEngineFiles(m,o,s=>say("Для разработчика: Spine — "+s));
    for(const f of e.files)files.push({name:"spine/"+f.name,data:f.data});
    pk.spine={kind:m.kind,name:m.name,json:m.json,slots:m.slots,pma:!!o.pma,format:o.format,ver:(m.json.skeleton&&m.json.skeleton.spine)||"?",pages:e.pages.length,regions:e.regions}}
  catch(err){pk.spine=null;pk.spineErr=err.message||String(err)}
  // preview
  const g=await devGif();files.push({name:"preview.gif",data:g.data});
  // effect.json and README.md come last: they describe the files above
  const ej=Object.assign({format:"customvfx-effect",version:1,file:base},I,{png:png8On()?"indexed-256":"rgba",
    preview:{file:"preview.gif",w:g.w,h:g.h,fps:g.fps},
    sheet:pk.sheet.multi?{files:files.filter(f=>/^sheet\/.*\.json$/.test(f.name)).map(f=>f.name),multipack:true}:{image:"sheet/"+base+"_sheet.png",data:"sheet/"+base+"_sheet.json",animation:pk.sheet.anim,packed:!!pk.sheet.packed},
    spine:pk.spine?{skeleton:"spine/"+pk.spine.name+".json",atlas:"spine/"+pk.spine.name+".atlas",version:pk.spine.ver,animations:Object.keys(pk.spine.json.animations||{}),slots:pk.spine.slots,pages:pk.spine.pages,regions:pk.spine.regions,format:pk.spine.format,pma:pk.spine.pma}:{error:pk.spineErr}});
  const sizes=()=>{const o={};let t=0;for(const f of files){o[f.name]=f.data.length;t+=f.data.length}return{o,t}};
  // three passes so effect.json and README count themselves in the weight
  for(let pass=0;pass<3;pass++){const sz=sizes();ej.weight={bytes:sz.t,files:sz.o};pk.total=sz.t;
    const ejb=txt(JSON.stringify(ej,null,2)),rd=txt(devReadme(I,pk));
    const i1=files.findIndex(f=>f.name==="effect.json");if(i1<0)files.push({name:"effect.json",data:ejb},{name:"README.md",data:rd});else{files[i1].data=ejb;files[files.findIndex(f=>f.name==="README.md")].data=rd}}
  // README lists itself and effect.json with their final size; the weight in effect.json differs from the final total by the size of the two text files at most
  return{base,files,info:ej,spineErr:pk.spineErr}}

(()=>{const card=$("ex_dev");if(!card)return;
  card.onclick=()=>run(async()=>{const r=await devPack(),z=zip(r.files);await save(z,r.base+"_dev.zip");
    return(z.size/1048576).toFixed(2)+" МБ, файлов "+r.files.length+(r.spineErr?" (без Spine: "+r.spineErr+")":"")},"пакет для разработчика")})();

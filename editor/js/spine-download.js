"use strict";
const SpineDownload=(()=>{
  const t=(ru,en,uk)=>({ru,en,uk})[CVFX_PREFS.get().lang],key="cvfx.spout.v1";
  const defaults={mode:"edit",type:"json",version:"auto",pretty:false,extra:true,cleanup:false,warnings:true,
    packing:"rectangles",format:"png",minWidth:16,minHeight:16,maxWidth:2048,maxHeight:2048,
    paddingX:4,paddingY:4,edgePadding:true,alphaThreshold:0,stripWhitespaceX:true,stripWhitespaceY:true,
    rotation:true,alias:true,ignoreBlankImages:true,pma:false,png8:false,controls:true,debug:false,
    component:false,background:"#101116"};
  const ids={mode:"spmode",pma:"sppma",version:"spver"},field=k=>$(ids[k]||"xp-"+k);
  let opt={...defaults},local=false,clipKey="",group="spine";
  const groups={spine:["json","binary"],preview:["html","gif","video"],assets:["sheet","particles","dev"]};
  const saved={spine:"json",preview:"html",assets:"sheet"};
  const formats={json:"JSON",binary:"Binary",html:"HTML",gif:"GIF",video:t("Видео","Video","Відео"),
    sheet:t("Лист","Sheet","Аркуш"),particles:t("Частицы","Particles","Частинки"),dev:t("Пакет","Bundle","Пакет")};
  function select(type){
    opt.type=type;
    saved[group]=type;
    if(type==="binary"&&opt.mode!=="engine")field("mode").value=opt.mode="engine";
    if(type!=="json"&&opt.mode==="raw")field("mode").value=opt.mode="edit";
    $("msg").textContent="";
    sync();
  }
  const pick=(k,label,items)=>`<label class="xp-row"><span>${label}</span><select id="${ids[k]||"xp-"+k}">${items.map(([v,n])=>`<option value="${v}">${n}</option>`).join("")}</select></label>`;
  const flag=(k,label,tip="")=>`<label class="chk" title="${tip}"><input type="checkbox" id="${ids[k]||"xp-"+k}"><span>${label}</span></label>`;
  const number=(k,n,min,max)=>`<input id="xp-${k}" class="txt" type="number" required min="${min}" max="${max}" aria-label="${n}">`;
  const pair=(title,x,y,min,max)=>`<div class="xp-pair"><span>${title}</span>${number(x,title+" X",min,max)} × ${number(y,title+" Y",min,max)}</div>`;
  const unavailable=()=>t("Запустите CustomVFX локально со Spine","Start CustomVFX locally with Spine","Запустіть CustomVFX локально зі Spine");
  function mount(){
    try{const old=JSON.parse(localStorage.getItem(key)||"{}");
      for(const k in defaults)if(typeof old[k]===typeof defaults[k])opt[k]=old[k];
      if(old.page&&!old.maxWidth)opt.maxWidth=opt.maxHeight=+old.page;
    }catch{}
    $("sp-options").innerHTML=`
      <label class="xp-row"><span>${t("Имя файла","File name","Ім’я файлу")}</span><input class="txt" id="xp-file" maxlength="90"></label>
      <div id="xp-data">
      ${pick("mode",t("Текстуры","Textures","Текстури"),[["edit",t("Папка images","Images folder","Тека images")],["engine",t("Атлас","Atlas","Атлас")],["raw",t("Без текстур","No textures","Без текстур")]])}
      <details><summary>${t("Дополнительно","Advanced","Додатково")}</summary>
      ${pick("version",t("Версия","Version","Версія"),[["auto","Auto"],["4.2","4.2"],["4.3","4.3"]])}
      ${flag("pretty",t("JSON с отступами","Pretty print JSON","JSON з відступами"))}
      ${flag("extra",t("Данные для редактора","Nonessential data","Дані для редактора"))}
      ${flag("cleanup",t("Очистка анимации","Animation clean up","Очищення анімації"))}
      ${flag("warnings",t("Показывать предупреждения","Show warnings","Показувати попередження"))}
      </details></div>
      <div id="xp-html">
      ${pick("clip",t("Анимация","Animation","Анімація"),[])}
      <label class="xp-row"><span>${t("Фон","Background","Тло")}</span><input id="xp-background" type="color"></label>
      <div class="xp-flags">${flag("controls",t("Управление","Controls","Керування"))}${flag("debug",t("Сетка / Debug","Mesh / debug","Сітка / Debug"))}${flag("component","Web Component")}</div></div>`;
    $("sp-pack").innerHTML=`<details id="spatl"><summary><span>Texture Packer</span><small id="xp-summary"></small></summary>
      ${pick("format",t("Формат","Format","Формат"),[["png","PNG"],["webp","WebP"]])}
      ${pick("packing",t("Упаковка","Packing","Пакування"),[["rectangles","Rectangles"],["polygons","Polygons"]])}
      <p class="hint" id="xp-hull">${t("По контуру сетки. У обычных спрайтов остаётся прямоугольник.","Uses mesh hulls. Regions stay rectangular.","За контуром сітки. Звичайні спрайти залишаються прямокутними.")}</p>
      ${pair(t("Мин. Ш × В","Min W × H","Мін. Ш × В"),"minWidth","minHeight",1,8192)}
      ${pair(t("Макс. Ш × В","Max W × H","Макс. Ш × В"),"maxWidth","maxHeight",1,8192)}
      <div class="xp-flags">${flag("stripWhitespaceX","Strip X","Strip whitespace X")}${flag("stripWhitespaceY","Strip Y","Strip whitespace Y")}
      ${flag("rotation","Rotation")}${flag("alias","Alias")}${flag("ignoreBlankImages","Ignore blank images")}</div>
      <details><summary>${t("Отступы и альфа","Padding and alpha","Відступи й альфа")}</summary>
      ${pair("Padding","paddingX","paddingY",0,64)}
      <label class="xp-row"><span>Alpha threshold</span>${number("alphaThreshold","Alpha threshold",0,254)}</label>
      ${flag("edgePadding","Edge padding")}${flag("pma","Premultiplied alpha")}
      </details></details><p class="hint" id="xp-local"></p>`;
    $("pack").nextElementSibling.textContent=t("Обрезать пустые края","Trim frames","Обрізати порожні краї");
    $("smooth").nextElementSibling.textContent=t("Сглаживание","Smoothing","Згладжування");
    $("file-label").textContent=t("Имена файлов пакета","Package file names","Імена файлів пакета");
    $("info-label").textContent=t("Состав и размер","Contents and size","Склад і розмір");
    $("spSeq").nextElementSibling.textContent=t("Spine покадрово","Frame-by-frame Spine","Spine покадрово");

    for(const k in defaults){
      if(k==="type")continue;
      const el=k==="png8"?$("png8"):field(k);
      const prop=el.type==="checkbox"?"checked":"value";
      el[prop]=opt[k];
      if(el.tagName==="SELECT"&&!el.value)el.value=opt[k]=defaults[k];
      el.addEventListener("change",()=>{
        if(!el.reportValidity())return;
        opt[k]=el.type==="number"?+el.value:el[prop];

        sync();
      });
    }
    group=Object.keys(groups).find(k=>groups[k].includes(opt.type))||"spine";
    if(!groups[group].includes(opt.type))opt.type="json";
    saved[group]=opt.type;
    const groupLabels={spine:"Spine",preview:t("Превью","Preview","Прев’ю"),assets:t("Ресурсы","Assets","Ресурси")};
    document.querySelectorAll(".sp-types button").forEach(b=>{
      b.querySelector("b").textContent=groupLabels[b.dataset.group];
      b.onclick=()=>{group=b.dataset.group;select(saved[group])};
    });
    for(const [type,label] of Object.entries(formats)){
      const b=document.createElement("button");b.textContent=label;b.dataset.type=type;
      b.onclick=()=>select(type);$("xp-formats").append(b);
    }
    window.exportFileName=()=>["sheet","gif","video","particles"].includes(opt.type)?clean(field("file").value):"";
    $("ex_spine").onclick=()=>{
      const type=opt.type;
      if(["sheet","gif","video","particles","dev"].includes(type))return $("ex_"+(type==="particles"?"json":type)).click();
      run(download,type==="html"?"HTML":type==="binary"?"Spine Binary":"Spine JSON");
    };
    window.refreshExport=sync;
    sync();
    if(location.origin==="http://127.0.0.1:8427")fetch("/api/spine",{cache:"no-store"}).then(r=>{
      local=r.status===204&&r.headers.get("X-CustomVFX")==="1";sync();
    }).catch(()=>{});
  }
  function sync(){
    const data=group==="spine",canRaw=FX[cur]?.raw&&!FX[cur]?.sp&&!revOn();
    if(opt.type==="particles"&&!canRaw)opt.type=saved.assets="sheet";
    const type=opt.type,html=type==="html",binary=type==="binary",bundle=type==="dev",
      sheet=type==="sheet",gif=type==="gif",frames=sheet||gif||type==="video"||bundle,
      pack=html||bundle||data&&opt.mode==="engine";
    const sp=SPFX[FX[cur]?.sp],names=Object.keys(sp?.K?.raw?.animations||{});
    const signature=JSON.stringify([cur,...names]);
    if(clipKey!==signature){
      clipKey=signature;
      field("clip").replaceChildren(...(names.length?names:[""]).map(n=>new Option(n||FX[cur]?.name||"–",n)));

    }
    field("clip").disabled=names.length<2;
    field("version").options[0].textContent=t("Исходная","Source","Вихідна")+" · "+(sp?.K?.raw?.skeleton?.spine||(sp?"…":"4.2.43"));
    field("file").placeholder=(data||html)&&sp?clean(FX[cur].name):IMG.name+"_"+cur+(data?"_spine":"");
    field("file").parentElement.hidden=bundle;
    field("mode").querySelector('[value="raw"]').hidden=binary;
    $("sp-scale").hidden=type==="particles"||!!sp&&data&&!pack;
    $("spSeq").closest("label").hidden=!!sp||!(data||html||bundle)||$("spSeq").disabled;
    $("xp-html").hidden=!html;$("xp-data").hidden=!data;
    $("frame-options").hidden=!frames&&!pack;
    $("c_export").hidden=!frames;
    if($("c_export").lastElementChild)$("c_export").lastElementChild.hidden=!gif&&!bundle;
    $("pack").closest("label").hidden=!sheet&&!bundle;
    $("smooth").closest("label").hidden=!frames;
    const png=$("png8").closest("label"),pngTarget=pack&&!bundle?$("spatl").lastElementChild:$("frame-options");
    if(png.parentElement!==pngTarget)pngTarget.append(png);
    png.hidden=!sheet&&!bundle&&(!pack||opt.format!=="png");
    $("wgt").hidden=!sheet&&!bundle;
    if($("wgt").parentElement!==$("info-label").parentElement)$("info-label").after($("wgt"));
    $("spnote").hidden=sheet;
    $("file-label").parentElement.hidden=!bundle;
    $("info-label").parentElement.hidden=!data&&!bundle&&!sheet;
    $("sp-pack").hidden=!pack&&!data;
    field("pretty").parentElement.hidden=binary;
    $("spatl").hidden=!pack;
    $("xp-hull").hidden=opt.packing!=="polygons";
    field("pma").disabled=opt.format==="webp";
    field("pma").checked=opt.format==="png"&&opt.pma;
    $("xp-summary").textContent=opt.format==="png"?"PNG · "+opt.maxWidth+"×"+opt.maxHeight:"WebP · "+opt.maxWidth+"×"+opt.maxHeight;
    const need=binary||pack&&opt.packing==="polygons"||(data||bundle)&&(opt.version!=="auto"||opt.cleanup||!opt.extra);
    $("xp-local").hidden=!need;$("xp-local").textContent=local?t("Через локальный Spine","Via local Spine","Через локальний Spine"):unavailable();
    document.querySelectorAll(".sp-types button").forEach(b=>b.setAttribute("aria-pressed",group===b.dataset.group));
    for(const b of $("xp-formats").children){
      b.hidden=!groups[group].includes(b.dataset.type)||b.dataset.type==="particles"&&!canRaw;
      b.setAttribute("aria-pressed",type===b.dataset.type);
    }
    const card=$("ex_spine");
    card.querySelector("b").textContent=t("Скачать","Download","Завантажити");
    card.querySelector("small").textContent=bundle||sheet||data&&opt.mode!=="raw"?".zip":html?".html":binary?".skel":gif?".gif":type==="video"?"MP4 / WebM":".json";
    card.title=type==="dev"?t("Spine, спрайт-лист и GIF","Spine, sheet and GIF","Spine, аркуш і GIF"):formats[type];
    try{localStorage.setItem(key,JSON.stringify({...opt,page:opt.maxWidth}))}catch{}
  }
  function prefs(){
    const pma=opt.format==="png"&&opt.pma;
    return {...opt,pma,premultiplyAlpha:pma,png8:opt.format==="png"&&png8On(),page:Math.max(opt.maxWidth,opt.maxHeight),smooth:P.smooth!==false};
  }
  function validate(o){
    if(o.minWidth>o.maxWidth||o.minHeight>o.maxHeight)
      throw Error(t("Минимум больше максимума страницы","Page minimum exceeds maximum","Мінімум перевищує максимум сторінки"));
    for(const k in defaults)if(typeof defaults[k]==="number"&&!field(k).checkValidity()){
      $("spatl").open=true;field(k).closest("details").open=true;field(k).reportValidity();
      throw Error(t("Проверьте размеры и отступы","Check dimensions and padding","Перевірте розміри та відступи"));
    }
  }
  const read=b=>new TextDecoder().decode(b);
  async function native(m,o,progress){
    if(!local)throw Error(unavailable());
    const errors=spCheck(m.json,m.imgs.map(im=>im.name),m.T).filter(p=>p.lvl==="err");
    if(errors.length)throw Error(errors[0].msg);
    progress("Spine "+o.version+" · "+(o.pack?o.packing:". . ."));
    const inputs=[{name:"input.json",data:txt(JSON.stringify(m.json))},{name:"options.json",data:txt(JSON.stringify(o))}];
    for(const im of m.imgs)inputs.push({name:"images/"+im.name+".png",data:await pngBytes(spCanvas(im.src))});
    const res=await fetch("/api/spine",{method:"POST",headers:{"Content-Type":"application/zip","X-CustomVFX":"1"},body:zip(inputs)});
    if(!res.ok){
      if(res.status===409)throw Error(t("Spine занят","Spine is busy","Spine зайнятий"));
      if(res.status===413)throw Error("ZIP > 128 MB");
      if(res.statusText==="pack")throw Error(t("Проверьте размер страницы и Scale","Check page size and Scale","Перевірте розмір сторінки та Scale"));
      throw Error(t("Spine не смог обработать риг. Проверьте версию и исходники.","Spine conversion failed. Check version and sources.","Spine не зміг обробити риг. Перевірте версію та джерела."));
    }
    const out=await unzip(await res.arrayBuffer()),files=[];
    if(!o.binary){
      const j=JSON.parse(read(out["Effect.json"]));
      if(Object.keys(m.json.animations||{}).some(n=>!Object.hasOwn(j.animations||{},n)))throw Error("Spine · "+t("не все клипы сохранены","missing clips","бракує кліпів"));
      if(!o.original)m.json=j;
    }else files.push({name:m.name+".skel",data:out["Effect.skel"]});
    if(o.pack){
      let atlas=read(out["Effect.atlas"]);
      for(const [name,bytes] of Object.entries(out)){
        if(!name.endsWith(".png"))continue;
        const target=m.name+name.slice(6,-4)+"."+o.format;
        atlas=atlas.split(/\r?\n/).map(line=>line===name?target:line).join("\n");
        let data=bytes;
        if(o.format==="webp"||o.png8){
          const image=await createImageBitmap(new Blob([bytes],{type:"image/png"}),{premultiplyAlpha:"none"});
          const c=mk(image.width,image.height),g=c.getContext("2d");
          g.drawImage(image,0,0);image.close();
          data=await encodePage(c,{...o,pma:false});
        }
        files.push({name:target,data});
      }
      files.push({name:m.name+".atlas",data:txt(atlas)});
    }
    return {files,warnings:+res.headers.get("X-Spine-Warnings")};
  }
  async function encodePage(c,o){
    if(o.format==="webp"){
      const b=await new Promise(r=>c.toBlob(r,"image/webp",.98));
      if(b?.type!=="image/webp")throw Error(t("Браузер не поддерживает WebP","WebP encoding unavailable","Браузер не підтримує WebP"));
      return new Uint8Array(await b.arrayBuffer());
    }
    const px=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
    if(o.pma)for(let q=0;q<px.length;q+=4){
      const a=px[q+3]/255;for(let i=q;i<q+3;i++)px[i]=Math.round(px[i]*a);
    }
    return (o.png8?png8Encode:pngEncode)(c.width,c.height,new Uint8Array(px.buffer));
  }
  // The static site uses MaxRects. Only equal pixels share a rectangle, each name keeps its own offsets.
  async function rectangles(m,o,progress){
    const pages=[],unique=[],seen=new Map(),regions=[];
    const dx=o.paddingX,dy=o.paddingY,ex=o.edgePadding?Math.floor(dx/2):0,ey=o.edgePadding?Math.floor(dy/2):0;
    const W=o.maxWidth-2*ex+dx,H=o.maxHeight-2*ey+dy;
    for(const im of m.imgs){
      const src=spCanvas(im.src),ow=Math.max(1,Math.round(src.width*o.scale)),oh=Math.max(1,Math.round(src.height*o.scale));
      if(ow>16384||oh>16384||ow*oh>32000000)throw Error("Scale · "+im.name+" > 32 MP");
      const c=mk(ow,oh),g=c.getContext("2d",{willReadFrequently:true});
      g.imageSmoothingEnabled=o.smooth;g.imageSmoothingQuality="high";g.drawImage(src,0,0,ow,oh);
      const px=g.getImageData(0,0,ow,oh).data;
      let l=ow,r=-1,b=-1,u=oh;
      for(let i=3,y=0;y<oh;y++)for(let x=0;x<ow;x++,i+=4)if(px[i]>o.alphaThreshold){
        l=Math.min(l,x);u=Math.min(u,y);r=Math.max(r,x);b=Math.max(b,y);
      }
      const blank=r<0;
      if(blank&&o.ignoreBlankImages){
        // Keep a shared transparent texel for referenced blanks. Missing names break Spine loaders.
        if(!m.paths.has(im.name))continue;
        g.clearRect(0,0,ow,oh);l=r=u=b=0;
      }else{
        if(blank||!o.stripWhitespaceX){l=0;r=ow-1}
        if(blank||!o.stripWhitespaceY){u=0;b=oh-1}
      }
      const w=r-l+1,h=b-u+1,data=g.getImageData(l,u,w,h),bucketKey=w+"x"+h+":"+crc32(data.data);
      const bucket=seen.get(bucketKey)||[];
      let tile=(o.alias||blank&&o.ignoreBlankImages)&&bucket.find(a=>a.data.data.every((v,i)=>v===data.data[i]));
      if(!tile){tile={w,h,data,name:im.name};unique.push(tile);bucket.push(tile);seen.set(bucketKey,bucket)}
      regions.push({tile,name:im.name,l,oy:oh-b-1,ow,oh});
      if(regions.length%12===0){progress(regions.length+" / "+m.imgs.length);await nextFrame()}
    }
    for(const it of unique.sort((a,b)=>b.w*b.h-a.w*a.h)){
      let pos;
      for(let i=0;i<=pages.length;i++){
        const pg=pages[i]||{bin:mrBin(W,H),items:[],w:o.minWidth,h:o.minHeight};
        pos=pg.bin.insert(it.w+dx,it.h+dy,o.rotation?[it.h+dx,it.w+dy]:null);
        if(!pos)continue;
        if(!pages[i])pages.push(pg);
        Object.assign(it,{x:pos.x+ex,y:pos.y+ey,rot:pos.rot,page:i});
        pg.w=Math.max(pg.w,it.x+pos.w-dx+ex);pg.h=Math.max(pg.h,it.y+pos.h-dy+ey);
        pg.items.push(it);break;
      }
      if(!pos)throw Error(it.name+" · "+it.w+"×"+it.h+" + padding > "+o.maxWidth+"×"+o.maxHeight);
    }
    const files=[],filter=o.smooth?"Linear":"Nearest";
    let atlas="";
    for(const [i,pg] of pages.entries()){
      const c=mk(pg.w,pg.h),g=c.getContext("2d",{willReadFrequently:true}),fn=m.name+(i?"_"+(i+1):"")+"."+o.format;
      for(const a of pg.items){
        if(!a.rot)g.putImageData(a.data,a.x,a.y);
        else{
          const tmp=mk(a.w,a.h);tmp.getContext("2d").putImageData(a.data,0,0);
          g.setTransform(0,-1,1,0,a.x,a.y+a.w);g.drawImage(tmp,0,0);g.resetTransform();
        }
      }
      atlas+=(i?"\n":"")+fn+"\nsize:"+pg.w+","+pg.h+"\nfilter:"+filter+","+filter+"\n"+(o.pma?"pma:true\n":"")+(o.scale!==1?"scale:"+o.scale+"\n":"");
      for(const {name,tile:a,l,oy,ow,oh} of regions)if(a.page===i)
        atlas+=name+"\nbounds:"+[a.x,a.y,a.w,a.h]+"\n"+(a.rot?"rotate:90\n":"")+(a.w!==ow||a.h!==oh?"offsets:"+[l,oy,ow,oh]+"\n":"");
      progress(i+1+" / "+pages.length);
      files.push({name:fn,data:await encodePage(c,o)});
    }
    files.push({name:m.name+".atlas",data:txt(atlas)});
    return {files,warnings:0};
  }
  function config(m,o){
    const version=m.json.skeleton?.spine?.startsWith("4.3")?"4.3":"4.2";
    return {...o,scale:m.kind==="sp"?P.scale:1,version:o.version==="auto"?version:o.version,
      original:o.version==="auto"&&o.extra&&!o.cleanup};
  }
  function checkImages(m){
    if(m.missing?.length)throw Error(t("Нет картинок","Missing images","Немає зображень")+" · "+spMissText(m));
    m.paths=new Set();
    for(const sk of m.json.skins||[])for(const group of Object.values(sk.attachments||{}))for(const [k,a] of Object.entries(group)){
      const base=a.path||a.name||k;
      if(!a.sequence)m.paths.add(base);
      else for(let i=0;i<a.sequence.count;i++)m.paths.add(base+String(i+(a.sequence.start??1)).padStart(a.sequence.digits||0,"0"));
    }
  }
  async function engine(m,opts,onp=()=>{}){
    const o=config(m,{...opts,pack:true,premultiplyAlpha:opts.pma});
    validate(o);checkImages(m);
    const result=o.packing==="polygons"||o.binary||!o.original?await native(m,o,onp):await rectangles(m,o,onp);
    const atlas=read(result.files.find(f=>f.name.endsWith(".atlas")).data);
    const pages=[...atlas.matchAll(/^size:\s*(\d+),\s*(\d+)/gm)].map(([,w,h])=>({w:+w,h:+h}));
    const regions=(atlas.match(/^bounds:/gm)||[]).length;
    if(!pages.length||pages.some(p=>p.w>o.maxWidth||p.h>o.maxHeight||p.w<o.minWidth||p.h<o.minHeight))
      throw Error(t("Страница вне заданных размеров","Page outside specified limits","Сторінка поза заданими межами"));
    if(!o.binary)result.files.unshift({name:m.name+".json",data:txt(JSON.stringify(m.json,null,o.pretty?2:0))});
    result.files.push({name:"КАК ПОДКЛЮЧИТЬ.txt",data:txt([
      "Spine "+(o.binary?o.version:m.json.skeleton.spine),
      m.name+(o.binary?".skel":".json")+" + "+m.name+".atlas + "+o.format.toUpperCase(),
      t("Сохраните все файлы в одной папке.","Keep all files together.","Зберігайте всі файли в одній теці."),
      o.pma?"Premultiplied alpha (PMA)":"Straight alpha",
      "Scale "+o.scale+" · "+o.packing+" · "+pages.map(p=>p.w+"×"+p.h).join(", ")
    ].join("\n"))});
    return {...result,pages,regions,area:pages.reduce((n,p)=>n+p.w*p.h,0)};
  }
  // Standalone playback uses the same runtime and atlas decoder as the preview.
  function playback(host,raw,images,options){
    const root=host.attachShadow({mode:"open"});
    root.innerHTML='<style>:host{display:block;width:100%;height:100%;position:relative;color:white;font:14px system-ui}canvas{display:block;width:100%;height:100%;object-fit:contain}footer{position:absolute;left:5%;right:5%;bottom:3%;display:flex;align-items:center;gap:10px;background:#16171ce6;padding:9px;border-radius:12px}footer[hidden]{display:none}button,select{background:#32343d;border:0;color:white;border-radius:7px;padding:7px;min-width:0}button{min-width:38px}input{flex:1;min-width:40px;accent-color:#6ecaff}select{max-width:42%}</style><canvas width="960" height="960"></canvas><footer><button>Ⅱ</button><input type="range" min="0" step=".001" value="0"><select></select></footer>';
    host.style.background=options.bg;
    const q=s=>root.querySelector(s),btn=q("button"),bar=q("input"),sel=q("select"),ctx=q("canvas").getContext("2d");
    const K=SPL.parse(raw);
    K.img=images;
    let time=0,last=0,playing=true,clip,M;
    function draw(){
      ctx.clearRect(0,0,960,960);SPL.draw(ctx,K,time,M);bar.value=time;
      if(!options.debug)return;
      const st=SPL.pose(K,time);
      ctx.save();ctx.setTransform(...M);ctx.strokeStyle="#63ffe5";ctx.lineWidth=1/M[0];
      for(let i=0;i<st.att.length;i++){
        const a=K.atts[i]?.[st.att[i]];if(!a?.tri||st.col[i][3]<.02)continue;
        const v=SPL.verts(K,i,st,1);ctx.beginPath();
        for(let j=0;j<a.tri.length;j+=3){
          for(let n=0;n<3;n++){const k=a.tri[j+n]*2;ctx[n?"lineTo":"moveTo"](v[k],v[k+1])}
          ctx.closePath();
        }
        ctx.stroke();
      }
      ctx.fillStyle="#ffd064";
      for(let i=0;i<K.bones.length;i++){ctx.beginPath();ctx.arc(st.w[i*6+4],st.w[i*6+5],3/M[0],0,Math.PI*2);ctx.fill()}
      ctx.restore();
    }
    function choose(name){
      clip=K.anims.find(a=>a.name===name)||K.anims[0]||{name:"",dur:1};
      sel.value=clip.name;bar.max=clip.dur;time=last=0;
      K.ov={sl:[],an:{},solo:clip.name};K.dur=clip.dur;
      const [l,b,r,u]=SPL.bounds(K,40),s=(options.controls?770:880)/Math.max(r-l,u-b,1);
      M=[s,0,0,-s,480-s*(l+r)/2,(options.controls?432:480)+s*(u+b)/2];draw();
    }
    q("footer").hidden=!options.controls;
    for(const a of K.anims)sel.add(new Option(a.name,a.name));
    sel.hidden=K.anims.length<2;sel.onchange=()=>choose(sel.value);
    btn.onclick=()=>{playing=!playing;btn.textContent=playing?"Ⅱ":"▶";last=0};
    bar.oninput=()=>{if(playing)btn.click();time=+bar.value;draw()};
    host.play=()=>{if(!playing)btn.click()};host.pause=()=>{if(playing)btn.click()};
    host.setAnimation=choose;choose(host.getAttribute("animation")||options.clip);
    function frame(now){
      if(!host.isConnected)return;
      if(playing){time=(time+(last?(now-last)/1000:0))%(clip.dur||1);draw()}
      last=now;requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  async function htmlFile(m,files,o){
    const src=document.querySelector('script[src*="js/spine-lite.js"]').src;
    const r=await fetch(src);if(!r.ok)throw Error("spine-lite.js");
    const player=await r.text(),pages=Object.create(null);
    for(const f of files)if(/\.(atlas|png|webp)$/.test(f.name)){
      let str="";for(let i=0;i<f.data.length;i+=32768)str+=String.fromCharCode(...f.data.subarray(i,i+32768));
      pages[f.name]=btoa(str);
    }
    const data=JSON.stringify(JSON.stringify([m.json,pages,{clip:field("clip").value,controls:o.controls,debug:o.debug,bg:o.background}])).replaceAll("<","\\u003c");
    const start=o.component?
      'customElements.define("custom-vfx",class extends HTMLElement{connectedCallback(){mount(this)}});':
      'mount(document.querySelector("main"));';
    const tag=o.component?"custom-vfx":"main";
    return new Blob([`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${clean(m.name)}</title>
<style>body{margin:0;height:100dvh}</style><${tag}></${tag}><script>
(()=>{${player}
${atlasCut.toString()}
${playback.toString()}
async function mount(host){
 const [raw,pages,options]=JSON.parse(${data});
 const files=Object.fromEntries(Object.entries(pages).map(([k,v])=>[k,Uint8Array.from(atob(v),s=>s.charCodeAt(0))]));
 playback(host,raw,await atlasCut(files,Object.keys(files).find(k=>k.endsWith(".atlas"))),options);
}
${start}
})();</script>`],{type:"text/html;charset=utf-8"});
  }
  async function download(){
    sync();
    const o=prefs(),html=o.type==="html",pack=html||o.mode==="engine";
    o.binary=o.type==="binary";o.pack=pack;
    if(html)Object.assign(o,{version:"auto",cleanup:false,extra:true});
    const m=await spModel(),name=clean(field("file").value);
    if(name)m.name=m.file=name;
    const progress=s=>say("Spine · "+s);
    let result;
    if(pack)result=await engine(m,o,progress);
    else{
      if(o.binary||!config(m,o).original){
        checkImages(m);result=await native(m,config(m,o),progress);
      }else result={files:[],warnings:0};
      if(o.mode==="raw"&&!o.binary){
        await save(new Blob([JSON.stringify(m.json,null,o.pretty?2:0)],{type:"application/json"}),m.name+".json");
        return;
      }
      if(o.binary){
        for(const im of m.imgs)result.files.push({name:"images/"+im.name+".png",data:await pngBytes(spCanvas(im.src))});
      }else{
        result.files=await spEditFiles(m,(i,n)=>progress(i+" / "+n));
        if(o.pretty)result.files[0].data=txt(JSON.stringify(m.json,null,2));
      }
    }
    const blob=html?await htmlFile(m,result.files,o):zip(result.files);
    await save(blob,html?m.name+".html":m.file+(o.binary?"_binary":pack?"_engine":"")+".zip");
    return [(blob.size/1048576).toFixed(2)+" MB",result.pages?.map(p=>p.w+"×"+p.h).join(", "),
      m.missing?.length?spMissText(m):"",result.warnings&&o.warnings?t("Предупреждений Spine","Spine warnings","Попереджень Spine")+" "+result.warnings:""].filter(Boolean).join(" · ");
  }
  return {mount,prefs,engine};
})();

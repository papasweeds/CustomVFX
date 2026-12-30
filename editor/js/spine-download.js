"use strict";
const SpineDownload=(()=>{
  const t=(ru,en,uk)=>({ru,en,uk})[CVFX_PREFS.get().lang],key="cvfx.spout.v1";
  const defaults={mode:"engine",type:"project",version:"auto",pretty:false,extra:true,cleanup:false,warnings:true,
    packing:"rectangles",format:"png",minWidth:16,minHeight:16,maxWidth:2048,maxHeight:2048,
    paddingX:4,paddingY:4,edgePadding:true,alphaThreshold:0,stripWhitespaceX:true,stripWhitespaceY:true,
    rotation:true,alias:true,ignoreBlankImages:true,pma:false,png8:false,controls:true,debug:false,
    component:false,background:"#101116"};
  const ids={mode:"spmode",pma:"sppma",version:"spver"},field=k=>$(ids[k]||"xp-"+k);
  let opt={...defaults},local=false,clipKey="",group="spine";
  const groups={spine:["project","json","binary"],preview:["html","atlas","gif","video"],assets:["sheet","frames","particles","dev"]};
  const saved={spine:"project",preview:"html",assets:"sheet"};
  const formats={project:t("Проект","Project","Проєкт"),json:"JSON",binary:"Binary",html:"HTML",atlas:t("Атлас","Atlas","Атлас"),gif:"GIF",video:t("Видео","Video","Відео"),
    sheet:t("Лист","Sheet","Аркуш"),frames:t("PNG-кадры","PNG frames","PNG-кадри"),particles:t("Частицы","Particles","Частинки"),dev:t("Пакет","Bundle","Пакет")};
  function select(type){
    clearAtlasView();
    opt.type=type;
    saved[group]=type;
    $("delivery").querySelector(".xp-columns").scrollTop=0;
    if(type==="binary"&&opt.mode==="raw")field("mode").value=opt.mode="engine";
    $("msg").textContent="";
    sync();
  }
  const pick=(k,label,items)=>`<label class="xp-row"><span>${label}</span><select id="${ids[k]||"xp-"+k}">${items.map(([v,n])=>`<option value="${v}">${n}</option>`).join("")}</select></label>`;
  const flag=(k,label)=>`<label class="chk"><input type="checkbox" id="${ids[k]||"xp-"+k}"><span>${label}</span></label>`;
  const number=(k,n,min,max)=>`<input id="xp-${k}" class="txt" type="number" required min="${min}" max="${max}" aria-label="${n}">`;
  const pair=(title,x,y,min,max)=>`<div class="xp-pair"><span>${title}</span>${number(x,title+" X",min,max)} × ${number(y,title+" Y",min,max)}</div>`;
  const unavailable=()=>t("Нужен локальный сервер CustomVFX со Spine. Для сборки без сервера выберите «Проект».","Requires a local CustomVFX server with Spine. Use Project to build offline.","Потрібен локальний сервер CustomVFX зі Spine. Для збірки без сервера виберіть «Проєкт».");
  const kitLabel=()=>t("Комплект для сборки","Project build kit","Комплект для збірки");
  const catalog=id=>Object.hasOwn(SPINE_CATALOG,id)?SPINE_CATALOG[id]:null;
  const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)),n=>n.toString(16).padStart(2,"0")).join("");
  async function published(m,id){
    const entry=catalog(id);
    if(!entry||await digest(txt(JSON.stringify(m.json)))!==entry[0])return null;
    const res=await fetch("../download/projects/"+entry[0]+".zip");
    if(!res.ok)throw Error("Spine · ZIP · HTTP "+res.status);
    const bytes=await res.arrayBuffer();
    if(await digest(bytes)!==entry[1])throw Error("Spine · ZIP · SHA-256");
    const out=await unzip(bytes);
    if(!out["Effect.spine"]?.length||!out["Effect.skel"]?.length)throw Error("Spine · ZIP");
    return {project:out["Effect.spine"],binary:out["Effect.skel"]};
  }
  function updateCutoff(){
    const n=field("alphaThreshold").valueAsNumber;
    $("xp-cutoff").textContent=!Number.isFinite(n)?"":n===0?
      t("Обрезаются только полностью прозрачные края.","Only fully transparent edges are trimmed.","Обрізаються лише повністю прозорі краї."):
      t("При обрезке прозрачными считаются пиксели с альфа ≤ ","Trimming treats pixels as transparent at alpha ≤ ","Під час обрізання прозорими вважаються пікселі з альфа ≤ ")+n+".";
    $("xp-cutoff").hidden=!field("stripWhitespaceX").checked&&!field("stripWhitespaceY").checked;
  }
  function mount(){
    try{const old=JSON.parse(localStorage.getItem(key)||"{}");
      for(const k in defaults)if(typeof old[k]===typeof defaults[k])opt[k]=old[k];
      if(old.page&&!old.maxWidth)opt.maxWidth=opt.maxHeight=+old.page;
    }catch{}
    $("sp-options").innerHTML=`
      <label class="xp-row"><span>${t("Имя файла","File name","Ім’я файлу")}</span><input class="txt" id="xp-file" maxlength="90"></label>
      <p id="xp-project" class="hint"></p>
      <div id="xp-data">
      ${pick("mode",t("Текстуры","Textures","Текстури"),[["edit",t("Отдельные PNG","Separate PNGs","Окремі PNG")],["engine",t("Атлас + PNG","Atlas + PNGs","Атлас + PNG")],["raw",t("Без текстур","No textures","Без текстур")]])}
      <div id="xp-textures" class="xp-row" aria-live="polite"></div>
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
    const toggle=(k,icon,label,full)=>`<label class="xp-toggle"><input type="checkbox" id="${ids[k]||"xp-"+k}" aria-label="${full}"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icon}"/></svg><span>${label}</span></label>`;
    $("sp-pack").innerHTML=`<details id="spatl"><summary><span>${t("Упаковка атласа","Texture Packer","Пакування атласу")}</span><small id="xp-summary"></small></summary>
      ${pick("format",t("Формат","Format","Формат"),[["png","PNG"],["webp","WebP"]])}
      ${pick("packing",t("Способ","Packing","Спосіб"),[["rectangles",t("Прямоугольники","Rectangles","Прямокутники")],["polygons",t("Полигоны","Polygons","Полігони")]])}
      <p class="hint" id="xp-hull"></p>
      ${pair(t("Мин. Ш × В","Min W × H","Мін. Ш × В"),"minWidth","minHeight",1,8192)}
      ${pair(t("Макс. Ш × В","Max W × H","Макс. Ш × В"),"maxWidth","maxHeight",1,8192)}
      <div class="xp-switches">
        ${toggle("stripWhitespaceX","M3 3v14M17 3v14M6 10h8M8 8l-2 2 2 2M12 8l2 2-2 2","X",t("Обрезать по X","Trim X","Обрізати по X"))}
        ${toggle("stripWhitespaceY","M3 3h14M3 17h14M10 6v8M8 8l2-2 2 2M8 12l2 2 2-2","Y",t("Обрезать по Y","Trim Y","Обрізати по Y"))}
        ${toggle("rotation","M3.5 10a6.5 6.5 0 1 1 1.9 4.6M3.5 5.5V10H8","90°",t("Разрешить поворот","Allow rotation","Дозволити поворот"))}
        ${toggle("alias","M7 7h10v10H7zM4.5 13H3V3h10v1.5",t("Дубли","Merge","Дублі"),t("Объединять дубликаты","Merge duplicates","Об’єднувати дублікати"))}
        ${toggle("ignoreBlankImages","M3 3h14v14H3zM3 17L17 3",t("Без пустых","Skip blank","Без пустих"),t("Пропускать пустые кадры","Skip blank frames","Пропускати порожні кадри"))}
      </div>
      <details id="xp-pad" open><summary>${t("Отступы и прозрачность","Spacing and transparency","Відступи та прозорість")}</summary>
      <div class="xp-gaps">
      <label><span>${t("По горизонтали","Horizontal gap","По горизонталі")}</span><span>${number("paddingX",t("Отступ по горизонтали","Horizontal gap","Відступ по горизонталі"),0,64)}<small>px</small></span></label>
      <label><span>${t("По вертикали","Vertical gap","По вертикалі")}</span><span>${number("paddingY",t("Отступ по вертикали","Vertical gap","Відступ по вертикалі"),0,64)}<small>px</small></span></label>
      <label><span>${t("Порог альфа","Alpha threshold","Поріг альфа")}</span><span>${number("alphaThreshold",t("Порог прозрачности","Alpha threshold","Поріг прозорості"),0,254)}<small>/ 255</small></span></label>
      <small id="xp-cutoff"></small>
      </div><div id="xp-edges">
      ${flag("edgePadding",t("Края","Edges","Краї"))}${flag("pma","PMA")}
      </div>
      </details></details>`;
    $("sp-options").insertAdjacentHTML("beforeend",'<p class="hint" id="xp-local"></p>');
    field("alphaThreshold").oninput=updateCutoff;
    field("alphaThreshold").setAttribute("aria-describedby","xp-cutoff");
    const preview=document.createElement("details");
    preview.id="xp-atlas-view";preview.hidden=true;
    $("xp-visual").append(preview);
    $("xp-look").textContent=t("Показать атлас","Preview atlas","Показати атлас");
    $("xp-look").onclick=()=>run(previewAtlas,formats.atlas);
    $("png8").nextElementSibling.textContent="PNG-8";
    $("png8").setAttribute("aria-label",t("PNG · 256 цветов","PNG · 256 colours","PNG · 256 кольорів"));
    field("pma").setAttribute("aria-label",t("Умножить цвет на альфа","Premultiplied alpha","Помножити колір на альфа"));
    field("edgePadding").setAttribute("aria-label",t("Отступ по краям листа","Pad page edges","Відступ по краях аркуша"));
    $("delivery").addEventListener("input",clearAtlasView);
    field("mode").setAttribute("aria-describedby","xp-textures");
    field("packing").setAttribute("aria-describedby","xp-hull");
    field("stripWhitespaceX").setAttribute("aria-label",t("Срезать слева и справа","Trim left and right","Обрізати ліворуч і праворуч"));
    field("stripWhitespaceY").setAttribute("aria-label",t("Срезать сверху и снизу","Trim top and bottom","Обрізати згори й знизу"));
    $("spSeq").addEventListener("change",sync);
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
    if(opt.type==="binary"&&opt.mode==="raw")field("mode").value=opt.mode="engine";
    const groupLabels={spine:"Spine",preview:t("Превью","Preview","Прев’ю"),assets:t("Ресурсы","Assets","Ресурси")};
    document.querySelectorAll(".sp-types button").forEach(b=>{
      b.querySelector("b").textContent=groupLabels[b.dataset.group];
      b.onclick=()=>{group=b.dataset.group;select(saved[group])};
    });
    for(const [type,label] of Object.entries(formats)){
      const b=document.createElement("button");b.textContent=label;b.dataset.type=type;
      b.onclick=()=>select(type);$("xp-formats").append(b);
    }
    window.exportFileName=()=>["sheet","frames","gif","video","particles"].includes(opt.type)?clean(field("file").value):"";
    $("ex_spine").onclick=()=>{
      clearAtlasView();
      const type=opt.type;
      if(["sheet","frames","gif","video","particles","dev"].includes(type))return $("ex_"+(type==="particles"?"json":type)).click();
      if(type==="atlas")return run(previewAtlas,formats.atlas);
      run(download,type==="project"?(local||catalog(cur)?formats.project:kitLabel()):type==="html"?"HTML":type==="binary"?"Spine Binary":"Spine JSON");
    };
    window.refreshExport=sync;
    sync();
    if(location.origin==="http://127.0.0.1:8427")fetch("/api/spine",{cache:"no-store"}).then(r=>{
      local=r.status===204&&r.headers.get("X-CustomVFX")==="1";sync();
    }).catch(()=>{});
  }
  // Older imports store skins by name. Both formats are accepted by the player.
  function attachments(json){
    const skins=json?.skins;
    return Array.isArray(skins)?skins.map(sk=>sk.attachments||{}):Object.values(skins||{});
  }
  function hasMesh(json){
    return attachments(json).some(sk=>Object.values(sk).some(slot=>
      Object.values(slot).some(a=>a.type==="mesh"&&a.uvs?.length>=6)));
  }
  function canPackMesh(){
    const fx=FX[cur];
    if(fx?.sp)return !!hasMesh(SPFX[fx.sp]?.K?.raw);
    // Only the fragment branch of buildSpine emits meshes. Baked layers use regions.
    return !!fx?.spine&&!$("spSeq").checked&&!revOn()&&!fx.tf&&!["pop","stars","aura"].includes(cur);
  }
  function sync(){
    const preview=$("xp-atlas-view");
    if(!preview.hidden&&preview.dataset.effect!==cur)clearAtlasView();
    const data=group==="spine",canRaw=FX[cur]?.raw&&!FX[cur]?.sp&&!revOn();
    if(opt.type==="particles"&&!canRaw)opt.type=saved.assets="sheet";
    const type=opt.type,html=type==="html",project=type==="project",binary=type==="binary",bundle=type==="dev",
      sheet=type==="sheet",gif=type==="gif",png1=type==="frames",frames=sheet||png1||gif||type==="video"||bundle,
      pack=type==="atlas"||project||html||bundle||data&&opt.mode==="engine";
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
    $("xp-html").hidden=!html;$("xp-data").hidden=!data||project;$("xp-project").hidden=!project;
    $("frame-options").hidden=!frames&&!pack;
    $("c_export").hidden=!frames;
    if($("c_export").lastElementChild)$("c_export").lastElementChild.hidden=!gif&&!bundle;
    $("pack").closest("label").hidden=!sheet&&!bundle;
    $("smooth").closest("label").hidden=!frames;
    const png=$("png8").closest("label"),pngTarget=pack&&!bundle?$("xp-edges"):$("frame-options");
    if(png.parentElement!==pngTarget)pngTarget.append(png);
    png.hidden=!sheet&&!png1&&!bundle&&(!pack||opt.format!=="png");
    $("wgt").hidden=!sheet&&!bundle;
    if($("wgt").parentElement!==$("info-label").parentElement)$("info-label").after($("wgt"));
    $("spnote").hidden=sheet;
    if(FX[cur]?.kit&&data){
      $("spnote").textContent=t(
        "Spine сохраняет движение слоёв. Простые движения передаются костями, изменения рисунка — сменой кадров. Для JSON и Binary нужны те же текстуры.",
        "Spine stores each layer’s motion. Simple transforms use bones and changing artwork uses frames. JSON and Binary need the same textures.",
        "Spine зберігає рух шарів. Прості рухи передаються кістками, зміни малюнка — зміною кадрів. Для JSON та Binary потрібні ті самі текстури.");
    }
    $("file-label").parentElement.hidden=!bundle;
    $("info-label").parentElement.hidden=!data&&!bundle&&!sheet;
    $("sp-pack").hidden=!pack&&!data;
    field("pretty").parentElement.hidden=binary;
    $("spatl").hidden=!pack;
    $("xp-visual").hidden=!pack;
    $("xp-look").hidden=type==="atlas";
    if(type==="atlas")$("spatl").open=true;
    const mesh=canPackMesh(),polygons=mesh&&opt.packing==="polygons";
    // Keep the user's preference for mesh rigs when switching to a sequence and back.
    field("packing").disabled=!mesh;
    field("packing").value=mesh?opt.packing:"rectangles";
    field("packing").parentElement.hidden=!mesh;
    $("xp-hull").hidden=mesh&&!polygons;
    $("xp-hull").textContent=mesh?
      t("По контуру сетки. Кадры остаются прямоугольными.","Uses mesh outlines. Frames stay rectangular.","За контуром сітки. Кадри залишаються прямокутними."):
      t("Прямоугольники. Полигоны доступны только для сеток.","Rectangles. Polygon packing requires meshes.","Прямокутники. Полігони доступні лише для сіток.");
    const file=binary?".skel":".json",ext=opt.format.toUpperCase();
    const format=opt.mode==="engine"?[file,".atlas",ext,"images/ PNG"]:opt.mode==="edit"?[file,"images/ PNG"]:[file];
    const purpose=opt.mode==="engine"?t("Игра и правка","Game & editing","Гра й правка"):
      opt.mode==="edit"?t("Для правки","Editing","Для редагування"):t("Только данные","Data only","Лише дані");
    const heading=document.createElement("span"),chips=document.createElement("span");
    heading.textContent=purpose;
    for(const label of format){const chip=document.createElement("code");chip.textContent=label;chips.append(chip)}
    $("xp-textures").replaceChildren(heading,chips);
    updateCutoff();
    field("pma").disabled=opt.format==="webp";
    field("pma").checked=opt.format==="png"&&opt.pma;
    $("xp-summary").textContent=(opt.format==="png"?"PNG":"WebP")+" ≤ "+opt.maxWidth+"×"+opt.maxHeight;
    const ready=catalog(cur),kit=project&&!local&&!ready;
    const compatible=opt.version==="auto"&&!opt.cleanup&&opt.extra;
    if(project){
      $("xp-project").textContent=kit?t(
        "Распакуйте ZIP и запустите Build для своей системы. Установленный Spine создаст .spine и .skel. В архиве уже есть JSON, images/ и Game/ с атласом.",
        "Extract the ZIP and run Build for your OS. Installed Spine creates .spine and .skel. JSON, images/ and Game/ with the atlas are included.",
        "Розпакуйте ZIP і запустіть Build для своєї системи. Встановлений Spine створить .spine та .skel. JSON, images/ і Game/ з атласом уже в архіві."):
        ".spine · .json · images/ · Game/ · Check.json";
    }
    const need=type!=="atlas"&&pack&&polygons||binary&&!ready||!project&&(data||bundle)&&!compatible||project&&!ready&&local;
    $("xp-local").hidden=!need;$("xp-local").textContent=local?t("Через локальный Spine","Via local Spine","Через локальний Spine"):unavailable();
    if(!local&&polygons&&pack)$("xp-local").textContent=t("Без сервера выберите «Прямоугольники».","Select Rectangles without a server.","Без сервера виберіть «Прямокутники».");
    document.querySelectorAll(".sp-types button").forEach(b=>b.setAttribute("aria-pressed",group===b.dataset.group));
    for(const b of $("xp-formats").children){
      b.hidden=!groups[group].includes(b.dataset.type)||b.dataset.type==="particles"&&!canRaw;
      b.setAttribute("aria-pressed",type===b.dataset.type);
    }
    const card=$("ex_spine");
    card.disabled=need&&!local;
    card.setAttribute("aria-describedby",need?"xp-local":"msg");
    card.querySelector("b").textContent=type==="atlas"?$("xp-look").textContent:kit?kitLabel():project&&ready?t("Скачать .spine","Download .spine","Завантажити .spine"):project?t("Собрать проект","Build project","Зібрати проєкт"):t("Скачать","Download","Завантажити");
    card.querySelector("small").textContent=type==="atlas"?"":project||bundle||sheet||png1||data&&opt.mode!=="raw"?".zip":html?".html":binary?".skel":gif?".gif":type==="video"?"MP4 / WebM":".json";
    if(need&&!local){
      card.querySelector("b").textContent=t("Нужен локальный Spine","Local Spine required","Потрібен локальний Spine");
      card.querySelector("small").textContent="";
    }
    card.title=need&&!local?unavailable():type==="dev"?t("Spine, спрайт-лист и GIF","Spine, sheet and GIF","Spine, аркуш і GIF"):formats[type];
    try{localStorage.setItem(key,JSON.stringify({...opt,page:opt.maxWidth}))}catch{}
  }
  function prefs(){
    const pma=opt.format==="png"&&opt.pma;
    return {...opt,packing:field("packing").value,pma,premultiplyAlpha:pma,png8:opt.format==="png"&&png8On(),page:Math.max(opt.maxWidth,opt.maxHeight),smooth:P.smooth!==false};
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
    const images=await spImageFiles(m);
    inputs.push(...images);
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
      if(!o.original){
        j.skeleton.images="./images/";
        const names=new Set(m.imgs.map(im=>im.name));
        for(const name of SPL.parse(j).paths)if(!names.has(name))throw Error("Spine · images/"+name+".png");
        m.json=j;
      }
    }else{
      if(!out["Effect.skel"]?.length)throw Error("Spine · Effect.skel");
      files.push({name:m.name+".skel",data:out["Effect.skel"]});
    }
    if(o.pack){
      if(!out["Effect.atlas"]?.length)throw Error("Spine · Effect.atlas");
      let atlas=read(out["Effect.atlas"]);
      for(const [name,bytes] of Object.entries(out)){
        if(!name.endsWith(".png"))continue;
        const target=m.name+name.slice(6,-4)+"."+o.format;
        atlas=atlas.split(/\r?\n/).map((line,i,lines)=>(!i||!lines[i-1].trim())&&line.trim()===name?target:line).join("\n");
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
    const project=o.project?out["Effect.spine"]:null;
    if(o.project&&(!project?.length||!out["Effect.skel"]?.length))throw Error("Spine · "+t("Неполный проект","Incomplete project","Неповний проєкт"));
    return {files,warnings:+res.headers.get("X-Spine-Warnings"),project,images};
  }
  async function encodePage(c,o){
    if(o.format==="webp"){
      const b=await new Promise(r=>c.toBlob(r,"image/webp",.98));
      if(b?.type!=="image/webp")throw Error(t("Браузер не поддерживает WebP","WebP encoding unavailable","Браузер не підтримує WebP"));
      return new Uint8Array(await b.arrayBuffer());
    }
    // Use the same straight-alpha rounding as the individual frame PNGs.
    if(!o.pma&&!o.png8)return pngBytes(c);
    const px=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
    if(o.pma)for(let q=0;q<px.length;q+=4){
      const a=px[q+3]/255;for(let i=q;i<q+3;i++)px[i]=Math.round(px[i]*a);
    }
    return (o.png8?png8Encode:pngEncode)(c.width,c.height,new Uint8Array(px.buffer));
  }
  // Trial layouts share the same pixels. Only commit positions for the winning plan.
  function layout(tiles,o){
    const dx=o.paddingX,dy=o.paddingY,ex=o.edgePadding?Math.floor(dx/2):0,ey=o.edgePadding?Math.floor(dy/2):0;
    const W=o.maxWidth-2*ex+dx,H=o.maxHeight-2*ey+dy;
    function trial(items,rotate,width=W,height=H){
      const pages=[];
      for(const it of items){
        let pos;
        for(let i=0;i<=pages.length;i++){
          const pg=pages[i]||{bin:mrBin(width,height),items:[],w:o.minWidth,h:o.minHeight};
          pos=pg.bin.insert(it.w+dx,it.h+dy,rotate?[it.h+dx,it.w+dy]:null);
          if(!pos)continue;
          if(!pages[i])pages.push(pg);
          pg.items.push({it,x:pos.x+ex,y:pos.y+ey,rot:pos.rot,page:i});
          pg.w=Math.max(pg.w,pos.x+pos.w-dx+2*ex);
          pg.h=Math.max(pg.h,pos.y+pos.h-dy+2*ey);
          break;
        }
        if(!pos)return null;
      }
      return pages;
    }
    const area=a=>a.w*a.h,byArea=(a,b)=>area(b)-area(a);
    const sorted=tiles.slice().sort(byArea);
    let best,score=Infinity,turns=Infinity;
    function consider(pages){
      if(!pages)return;
      const size=pages.reduce((n,p)=>n+area(p),0);
      if(size>score)return;
      const rotated=pages.reduce((n,p)=>n+p.items.filter(a=>a.rot).length,0);
      if(size===score&&(pages.length>best.length||pages.length===best.length&&rotated>=turns))return;
      best=pages;score=size;turns=rotated;
    }
    consider(trial(sorted,o.rotation));
    if(!best){
      const it=tiles.find(a=>(a.w+dx>W||a.h+dy>H)&&(!o.rotation||a.h+dx>W||a.w+dy>H));
      throw Error(it.name+" · "+it.w+"×"+it.h+" + padding > "+o.maxWidth+"×"+o.maxHeight);
    }
    // Bound the search on large libraries. Narrower bins can avoid a long, nearly empty last row.
    if(tiles.length>1&&tiles.length<=512){
      const edge=a=>Math.max(a.w,a.h);
      const orders=[sorted,sorted.slice().sort((a,b)=>edge(b)-edge(a)),
        sorted.slice().sort((a,b)=>b.h-a.h),sorted.slice().sort((a,b)=>b.w-a.w)];
      for(const order of orders)for(const rotate of o.rotation?[false,true]:[false]){
        if(order!==sorted||rotate!==o.rotation)consider(trial(order,rotate));
        if(tiles.length<=128)for(const scale of [.95,.9,.8]){
          consider(trial(order,rotate,Math.floor(W*scale),H));
          consider(trial(order,rotate,W,Math.floor(H*scale)));
        }
      }
    }
    for(const pg of best)pg.items=pg.items.map(({it,...pos})=>Object.assign(it,pos));
    return best;
  }
  // The static site uses MaxRects. Only equal pixels share a rectangle, each name keeps its own offsets.
  async function rectangles(m,o,progress){
    const unique=[],seen=new Map(),regions=[];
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
    const pages=layout(unique,o);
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
    for(const sk of attachments(m.json))for(const group of Object.values(sk))for(const [k,a] of Object.entries(group)){
      const base=a.path||a.name||k;
      if(!a.sequence)m.paths.add(base);
      else for(let i=0;i<a.sequence.count;i++)m.paths.add(base+String(i+(a.sequence.start??1)).padStart(a.sequence.digits||0,"0"));
    }
  }
  async function engine(m,opts,onp=()=>{}){
    const o=config(m,{...opts,pack:true,premultiplyAlpha:opts.pma});
    validate(o);checkImages(m);
    const conversion=o.binary||!o.original;
    let result;
    if(o.packing==="polygons"){
      result=await native(m,o,onp);
    }else{
      // For baked sequences the skeleton format must not change how frames are packed.
      const converted=conversion?await native(m,{...o,pack:false},onp):null;
      result=await rectangles(m,o,onp);
      if(converted){
        result.files.push(...converted.files);
        result.warnings=converted.warnings;
        result.project=converted.project;result.images=converted.images;
      }
    }
    const atlas=read(result.files.find(f=>f.name.endsWith(".atlas")).data);
    const images=new Map(result.files.filter(f=>f.data?.length&&/\.(png|webp)$/i.test(f.name)).map(f=>[f.name,f]));
    const sheets=[];
    for(const block of atlas.trim().split(/(?:\r?\n[ \t]*){2,}/)){
      const page=block.trim().split(/\r?\n/,1)[0];
      if(!images.has(page))throw Error(t("Нет страницы атласа","Missing atlas page","Немає сторінки атласу")+" · "+page);
      sheets.push({file:images.get(page),block});
    }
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
    return {...result,pages,regions,sheets,area:pages.reduce((n,p)=>n+p.w*p.h,0)};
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
  function clearAtlasView(){
    const box=$("xp-atlas-view");
    if(box.hidden)return;
    for(const img of box.querySelectorAll("img"))URL.revokeObjectURL(img.src);
    box.replaceChildren();box.hidden=true;
  }
  // Draw the stored footprints only in the preview. A rotated region swaps its page dimensions.
  function footprints(block,w,h){
    const scale=640/Math.max(w,h),cv=mk(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
    const g=cv.getContext("2d");
    g.scale(scale,scale);g.strokeStyle=getComputedStyle(document.body).getPropertyValue("--acc");
    g.lineWidth=1.5/scale;
    for(const match of block.matchAll(/^bounds:\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+)((?:\r?\n\w+:.*)*)/gm)){
      const [,x,y,a,b,tags]=match,rot=/rotate:\s*(90|true)/.test(tags);
      g.strokeRect(+x,+y,rot?+b:+a,rot?+a:+b);
    }
    return cv;
  }
  function showAtlas(result,o){
    clearAtlasView();
    const box=$("xp-atlas-view"),title=document.createElement("summary"),grid=document.createElement("div");
    const sheets=result.sheets;
    title.textContent=t("Листы атласа","Atlas pages","Аркуші атласу")+" · "+sheets.length;
    for(const [i,{file:f,block}] of sheets.entries()){
      const button=document.createElement("button"),img=new Image(),size=document.createElement("span");
      button.type="button";img.alt=f.name;img.loading=i?"lazy":"eager";
      const view=document.createElement("span");
      view.append(img);
      img.onload=()=>{
        const w=img.naturalWidth,h=img.naturalHeight;
        view.style.width="min(100%, calc((min(44vh, 390px) - 38px) * "+(w/h)+"))";view.style.justifySelf="center";
        size.textContent=(i+1)+" · "+w+"×"+h;
        if(o.packing==="rectangles")view.append(footprints(block,w,h));
      };
      img.src=URL.createObjectURL(new Blob([f.data],{type:f.name.endsWith(".png")?"image/png":"image/webp"}));
      button.append(view,size);
      if(sheets.length>1){
        button.setAttribute("aria-pressed","false");
        button.onclick=()=>{
          const expand=button.getAttribute("aria-pressed")==="false";
          for(const b of grid.children)b.setAttribute("aria-pressed",String(expand&&button===b));
          button.scrollIntoView({block:"nearest"});
        };
      }else button.disabled=true;
      grid.append(button);
    }
    box.dataset.effect=cur;box.append(title,grid);box.open=true;box.hidden=false;
  }
  async function previewAtlas(){
    // Preview is entirely browser-side, including for the Binary and Project tabs.
    const o={...prefs(),version:"auto",extra:true,cleanup:false,binary:false,packing:"rectangles"};
    const model=await spModel();
    const result=await engine(model,o,s=>say(formats.atlas+" · "+s));
    showAtlas(result,o);
    // Measure after decoding. A tall sheet must clear the sticky download bar.
    const box=$("xp-atlas-view"),first=box.querySelector("img");
    if(first)await first.decode().catch(()=>{});
    await nextFrame();
    if(first?.isConnected&&box.open)box.scrollIntoView({block:"center",behavior:"instant"});
    const note=field("packing").value==="polygons"?t(" · проба прямоугольниками"," · rectangle preview"," · проба прямокутниками"):"";
    return result.pages.map(p=>p.w+"×"+p.h).join(", ")+note;
  }
  async function download(){
    sync();
    const o=prefs(),html=o.type==="html",project=o.type==="project",pack=project||html||o.mode==="engine";
    const id=cur;
    if(html||project)Object.assign(o,{version:"auto",cleanup:false,extra:true});
    const m=await spModel(undefined,cur,{keepPaths:!pack&&o.mode==="raw"}),name=clean(field("file").value);
    if(name)m.name=m.file=name;
    else if(project&&m.kind==="bones")m.name=clean(m.file.replace(/_spine$/,""));
    const progress=s=>say("Spine · "+s);
    const binary=o.type==="binary";
    const source=(project||binary)&&(!pack||o.packing==="rectangles")&&config(m,o).original?await published(m,id):null;
    const kit=project&&!source&&!local;
    if(kit&&catalog(id)){
      if(!confirm(t("Риг изменён. Скачать комплект с вашими правками? Для создания .spine распакуйте ZIP и запустите Build с установленным Spine.",
        "Rig changed. Download a build kit with your edits? Extract the ZIP and run Build with Spine installed to create .spine.",
        "Риг змінено. Завантажити комплект зі змінами? Розпакуйте ZIP і запустіть Build зі встановленим Spine для створення .spine.")))
        throw Error(t("Скачивание отменено","Download cancelled","Завантаження скасовано"));
    }
    o.binary=!!(project||binary)&&!kit;o.pack=pack;o.project=project&&!kit;
    let result;
    const pngProgress=(i,n)=>progress("PNG · "+i+" / "+n);
    if(pack){
      result=await engine(m,source?{...o,binary:false}:o,progress);
      if(source){
        result.files=result.files.filter(f=>!f.name.endsWith(".json")&&!f.name.endsWith(".txt"));
        result.files.unshift({name:m.name+".skel",data:source.binary});
        result.project=source.project;
        result.images=await spImageFiles(m,pngProgress);
      }
      if(!html&&!project){
        result.files.push(...(result.images||await spImageFiles(m,pngProgress)));
        if(!o.binary)result.files.push({name:"КАК ОТКРЫТЬ В SPINE.txt",data:txt(spNotes(m))});
      }
    }
    else{
      if(source){
        result={files:[{name:m.name+".skel",data:source.binary}],images:await spImageFiles(m,pngProgress),warnings:0};
      }else if(o.binary||!config(m,o).original){
        checkImages(m);result=await native(m,config(m,o),progress);
      }else result={files:[],warnings:0};
      if(o.mode==="raw"&&!o.binary){
        await save(new Blob([JSON.stringify(m.json,null,o.pretty?2:0)],{type:"application/json"}),m.name+".json");
        return;
      }
      if(o.binary){
        result.files.push(...result.images);
      }else{
        result.files=await spEditFiles(m,pngProgress,result.images);
        if(o.pretty)result.files[0].data=txt(JSON.stringify(m.json,null,2));
      }
    }
    const blob=kit?await SpineProject.kit(m,result,pngProgress):project?await SpineProject.bundle(m,result):html?await htmlFile(m,result.files,o):zip(result.files);
    await save(blob,kit?m.name+"_Build.zip":project?m.name+"_Spine.zip":html?m.name+".html":m.file+(o.binary?"_binary":pack?"_engine":"")+".zip");
    if(pack)showAtlas(result,o);
    if(kit)return kitLabel()+" · "+m.imgs.length+" PNG · "+t("Распакуйте и запустите Build","Extract and run Build","Розпакуйте і запустіть Build");
    return [(blob.size/1048576).toFixed(2)+" MB",html?"":"images/ · "+m.imgs.length+" PNG",result.regions?t("Областей","Regions","Ділянок")+" "+result.regions:"",
      m.missing?.length?spMissText(m):"",result.warnings&&o.warnings?t("Предупреждений Spine","Spine warnings","Попереджень Spine")+" "+result.warnings:""].filter(Boolean).join(" · ");
  }
  return {mount,prefs,engine};
})();

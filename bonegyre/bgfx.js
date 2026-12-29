"use strict";
// Packs are optional. Catalog-only deployments still support manual folder selection.
// File objects stay in this tab; neither images nor directory handles are persisted.
window.cvfxSources = (() => {
  const root = "BoneGyre_VFX_Library";
  const V="12291251";
  const media = (d,ext) => "bonegyre/media/"+encodeURIComponent(d.id)+"."+ext+"?v="+V;
  const category = d => "bg-"+d.cat.toLowerCase().replace(/[^a-z0-9]+/g,"-");
  const localId = d => "bg_"+d.id.replace(/-/g,"_");
  let catalog = [], folders = new Map(), driveRoot="", packs=false, download="";
  // A Drive link only opens a page. Sharing is controlled by the file owner.
  function drive(d,folder=driveRoot){
    for(const raw of [d.driveUrl,folder]){
      if(!raw)continue;
      try{
        const url=new URL(raw);
        if(url.origin==="https://drive.google.com"&&!url.username&&!url.password&&
          /^\/(?:file\/d\/|drive\/(?:u\/\d+\/)?folders\/|open\?id=)/.test(url.pathname+url.search))return url.href;
      }catch{}
    }
    return "";
  }
  const labels = {
    all:["Все","All","Усі"], connect:["Подключить папку","Connect folder","Підключити теку"],
    folder:["Папка","Folder","Тека"], copy:["Скопировать путь","Copy path","Скопіювати шлях"],
    path:["Путь скопирован","Path copied","Шлях скопійовано"],
    edit:["Открыть в редакторе","Open in editor","Відкрити в редакторі"],
    existing:["Версия CustomVFX","CustomVFX version","Версія CustomVFX"],
    zip:["Скачать ZIP","Download ZIP","Завантажити ZIP"],
    details:["Данные Spine","Spine details","Дані Spine"],
    search:["Эффект, раздел, событие…","Effect, category, event…","Ефект, розділ, подія…"],
    missing:["Выберите папку","Choose the folder","Виберіть теку"],
    absent:["В папке нет эффекта","Effect missing from folder","У теці немає ефекту"],
    fail:["Не удалось прочитать эффект","Cannot read effect","Не вдалося прочитати ефект"],
    partial:["Каталог BoneGyre не загрузился","BoneGyre catalog unavailable","Каталог BoneGyre недоступний"],
    local:["Файлы читаются только на этом устройстве","Files stay on this device","Файли залишаються на цьому пристрої"],
    drive:["Открыть на Диске ↗","Open in Drive ↗","Відкрити на Диску ↗"],
    link:["Скопировать ссылку","Copy link","Скопіювати посилання"],
    copied:["Ссылка скопирована","Link copied","Посилання скопійовано"],
    wait:["Загрузка…","Loading…","Завантаження…"],
    meta:["костей · слотов · изображений","bones · slots · images","кісток · слотів · зображень"]
  };
  function t(key){
    let lang;
    try { lang=JSON.parse(localStorage.getItem("cvfx.prefs.v1")||"{}").lang } catch {}
    return labels[key][lang==="en"?1:lang==="uk"?2:0];
  }
  // Expose only original editable projects that actually ship with the catalogue.
  let projects={};
  function project(it){
    const key=it.bg?"s_"+localId(it.bg):it.id;
    const id=projects[key];
    return typeof id==="string"&&/^[a-z0-9-]+$/.test(id)?id:null;
  }
  async function load(lib){
    const data=await cvfxUI.json("bonegyre/data.json");
    if(!data?.items?.length)throw Error("catalog");
    const seen=new Set();
    const items=data.items.map(d=>{
      const id=localId(d);
      if(!/^[a-z0-9-]+$/.test(d.id)||seen.has(id)||!d.path||!d.json||typeof d.cat!=="string"||typeof d.name!=="string"||!Array.isArray(d.events)||!Array.isArray(d.anims))throw Error(d.id);
      seen.add(id);
      return d;
    });
    for(const d of items){
      const id=category(d);
      if(!lib.cats.some(c=>c.id===id))lib.cats.push({id,name:d.cat,group:""});
      lib.fx["s_"+localId(d)]??=id;
    }
    projects=data.projects||{};
    packs=data.sourcePacks===true;
    download=data.download==="CustomVFX_Library.zip"?
      (location.hostname==="papasweeds.github.io"?"https://github.com/papasweeds/CustomVFX/releases/download/library-v1/CustomVFX_Library.zip":data.download):"";
    catalog=items;driveRoot=data.driveUrl||"";
  }
  // Preserve the existing editor id, custom title and chosen section for the seven
  // matching names. Original Spine rigs can differ, so keep both editing actions.
  function merge(editor){
    const byId=new Map(editor.filter(i=>i.sp).map(i=>[i.sp,i]));
    const opened=new Set(catalog.map(d=>"s_"+localId(d)));
    const result=editor.filter(i=>!opened.has(i.id));
    for(const d of catalog){
      const existing=byId.get(d.id.replace(/-/g,"_"));
      if(existing){existing.bg=d;existing.variant=true}
      else result.push({id:"s_"+localId(d),name:d.name,kind:"spine",bg:d});
    }
    return result;
  }
  function index(files){
    const byPath=new Map(catalog.map(d=>[d.path,d]));
    const next=new Map();
    for(const f of files){
      const parts=f.webkitRelativePath.split("/");
      if(parts.length<4||parts.some(p=>!p||p.startsWith(".")||p.includes("\\")))continue;
      const d=byPath.get(parts.slice(1,3).join("/"));
      if(!d)continue;
      const key=parts.slice(3).join("/");
      if(key!==d.json&&!/^images\/.+\.png$/i.test(key)&&!/^bundle\/.+\.(png|atlas|json|skel)$/i.test(key))continue;
      if(!next.has(d.id))next.set(d.id,new Map());
      next.get(d.id).set(key,f);
    }
    for(const d of catalog)if(!next.get(d.id)?.has(d.json))next.delete(d.id);
    if(!next.size)throw Error(t("missing")+" "+root);
    folders=next;
  }
  function choose(){
    return new Promise((resolve,reject)=>{
      const input=document.createElement("input");
      input.type="file"; input.webkitdirectory=true; input.multiple=true;
      input.onchange=()=>{try{index(input.files);resolve(true)}catch(e){reject(e)}};
      input.oncancel=()=>resolve(false);
      input.click();
    });
  }
  async function read(d){
    const dir=folders.get(d.id);
    if(!dir&&packs){
      const res=await fetch("bonegyre/packs/"+encodeURIComponent(d.id)+".zip?v="+V);
      if(!res.ok)throw Error(d.name+" · "+res.status);
      return await res.arrayBuffer();
    }
    if(!dir)throw Error(t("absent")+" · "+d.path);
    const files=Object.create(null);
    // Keep the main export first. Tutorial projects may include another JSON inside bundle/.
    files[d.json]=null;
    for(const [key,file] of dir){
      if(!file.size)throw Error(key);
      files[key]=new Uint8Array(await file.arrayBuffer());
    }
    return files;
  }
  function video(d,controls=false){
    const v=document.createElement("video");
    v.muted=true; v.loop=true; v.playsInline=true; v.controls=controls;
    v.poster=media(d,"jpg"); v.src=media(d,"mp4"); v.play().catch(()=>{});
    return v;
  }
  function stop(v){
    if(v){v.pause();v.removeAttribute("src");v.load();v.remove()}
  }
  return {project,load,merge,choose,read,media,video,stop,t,root,category,localId,
    drive, get count(){return folders.size},get total(){return catalog.length},
    get download(){return download},has:d=>packs||folders.has(d.id)};
})();

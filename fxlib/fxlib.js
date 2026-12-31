/* Effects library: every effect of the editor laid out by category, the way the references page lays out slots.
   Categories and which effect sits where come from effects/library.json. The list of effects, the posters and the previews
   come from the editor frame (window.CVFX_LIB in editor/js/lib-bridge.js), so an effect added to effects/manifest.json
   shows up here by itself. Posters are drawn once and kept in this browser (IndexedDB "cvfx-fxlib"); an effect plays only
   while the pointer is on it. A click opens the effect large over a dimmed page. What a person changes here (moves, names,
   own symbols, minimised panels) stays in that person's browser. */
(function(){
  const host=document.getElementById("fxlib"),fe=document.getElementById("f-editor");if(!host||!fe)return;
  const BG=window.cvfxSources,UIX=window.cvfxUI;
  const hiddenKey="cvfx.fxlib.hidden.v1";
  const expanded=new Set();
  let hiddenOnly=false,omitted=new Set(),numbers=new Map();
  function readHidden(){
    try{
      const a=JSON.parse(localStorage.getItem(hiddenKey)||"[]");
      if(Array.isArray(a))omitted=new Set(a.filter(id=>typeof id==="string"));
    }catch{}
  }
  readHidden();
  addEventListener("storage",e=>{
    if(e.key!==hiddenKey)return;
    readHidden();
    if(fx&&!host.hidden)build();
    if(PVW)updateHide(PVW.it);
  });
  const number=it=>"#"+String(numbers.get(it.id)).padStart(3,"0");
  const hideLabel=it=>UIX.t(omitted.has(it.id)?"restore":"hide");
  function updateHide(it){
    dlg._ui.hide.textContent=hideLabel(it);
    dlg._ui.num.textContent=number(it);
  }
  function toggleHidden(it){
    const before=order(),idx=before.indexOf(it);
    readHidden();
    const next=new Set(omitted);
    if(next.has(it.id))next.delete(it.id);else next.add(it.id);
    try{localStorage.setItem(hiddenKey,JSON.stringify([...next]))}
    catch{report(UIX.t("failed"));return}
    omitted=next;
    const y=host.scrollTop;
    build();jump(y);
    if(PVW?.it===it){
      const after=order();
      if(idx>=0&&after.length)openPv(after[Math.min(idx,after.length-1)]);
      else {setAddress(null);dlg.close()}
    }
  }
  const favKey="cvfx.fav.v1";
  let favorites=new Set(),onlyFav=false,partial=false;
  function readFav(){
    try{
      const ids=JSON.parse(localStorage.getItem(favKey)||"[]");
      if(Array.isArray(ids))favorites=new Set(ids);
    }catch{}
  }
  readFav();
  function toggleStar(it){
    readFav();
    if(favorites.has(it.id))favorites.delete(it.id);else favorites.add(it.id);
    try{localStorage.setItem(favKey,JSON.stringify([...favorites]))}catch{report(UIX.t("failed"))}
    if(onlyFav)draw();updateStars();
  }
  function updateStars(){
    host.querySelectorAll(".fl-star").forEach(b=>b.setAttribute("aria-pressed",favorites.has(b.closest(".fl-card").dataset.id)));
    if(PVW)dlg._ui.star.setAttribute("aria-pressed",favorites.has(PVW.it.id));
    const count=host.querySelector(".fl-fav i");if(count)count.textContent=fx.filter(i=>favorites.has(i.id)).length;
  }
  addEventListener("storage",e=>{
    if(e.key!==favKey)return;
    readFav();if(fx&&!host.hidden){if(onlyFav)draw();updateStars()}
  });
  function setAddress(d){
    const u=new URL(location.href);
    u.searchParams.delete("examples");
    if(PVW?.it.collection&&dlg?.open&&!d)u.searchParams.set("example",PVW.it.id);
    else u.searchParams.delete("example");
    if(d)u.searchParams.set("bg",d.id);else u.searchParams.delete("bg");
    history.replaceState(null,"",u);
  }
  function retry(){
    lib=loading=null;partial=false;window.fxlibOpen();
  }
  let exampleLink=new URLSearchParams(location.search).get("example");
  let pending=new URLSearchParams(location.search).get("bg"),hoverVideo,loading,opening=false;
  const deepFx=new URLSearchParams(location.search).get("fx");
  if(!pending&&deepFx?.startsWith("s_bg_"))pending=deepFx.slice(5).replace(/_/g,"-");
  const useBg=it=>it.bg;
  window.fxlibLegacy=()=>{hiddenOnly=onlyFav=false;q=kind="";pending=new URLSearchParams(location.search).get("bg")};
  window.fxlibClose=()=>{hoverStop();menuOff()};
  const PV="9";// bump to redraw every cached poster
  let lib=null,fx=null,kind="",q="",dragId=null,tries=0,hovering=null,hraf=0,ht0=0,menu=null,io=null,busy=false,lastScroll=0;
  const KEY="cvfx.fxlib.v1";let ST={move:{},names:{},cats:{},sections:[]};
  const personal=id=>/^user_[a-z0-9_]+$/.test(id);
  function readOrder(v){
    ST.sections=Array.isArray(v?.sections)?[...new Set(v.sections.filter(id=>typeof id==="string"))]:[];
  }
  let panel="";const TRAY=window.cvfxTray?cvfxTray("fxlib"):null;
  try{const v=JSON.parse(localStorage.getItem(KEY)||"{}");readOrder(v);for(const k of["move","names","cats"])if(v&&v[k]&&typeof v[k]==="object")ST[k]=v[k]}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){toast(UIX.t("failed"))}};
  // another open tab's renames and moves are taken over, so this tab never writes them away
  addEventListener("storage",e=>{if(e.key!==KEY||!e.newValue)return;try{const v=JSON.parse(e.newValue);readOrder(v);for(const k of["move","names","cats"])ST[k]=v&&v[k]&&typeof v[k]==="object"&&!Array.isArray(v[k])?v[k]:{}}catch(x){return}
    if(lib&&fx&&!PVW&&!menu&&!dragId&&!host.querySelector(".rn-in"))build()});
  const L=()=>{try{return JSON.parse(localStorage.getItem("cvfx.prefs.v1")||"{}").lang||"ru"}catch(e){return"ru"}};
  const TR={en:{"Не удалось открыть картинку":"Could not open the picture","Просмотр":"Preview","код":"code","Поиск по названию":"Search by name","Все типы":"All kinds","Наборные (JSON)":"Kit (JSON)","Встроенные":"Built-in","Ничего не найдено":"Nothing found","Открыть в редакторе":"Open in the editor","Экспортировать":"Export","Добавить свой символ…":"Add own symbol…","Заменить свой символ…":"Replace own symbol…","Убрать свой символ":"Remove own symbol","Ждём редактор…":"Waiting for the editor…","Редактор не ответил. Обновите страницу.":"The editor did not answer. Reload the page.","Не удалось загрузить категории":"Could not load the categories","Прочее":"Other","На всю страницу":"Full page","Назад ко всем":"Back to all","свой символ":"own symbol","символ убран":"symbol removed","Переименовать":"Rename","Переименовать раздел":"Rename the section","Раздел":"Section","Закрыть":"Close","Предыдущий":"Previous","Следующий":"Next","Другие разделы":"Other sections","Свёрнуто":"Minimised","Имя эффекта":"Effect name"},
    uk:{"Не удалось открыть картинку":"Не вдалося відкрити картинку","Просмотр":"Перегляд","код":"код","Поиск по названию":"Пошук за назвою","Все типы":"Усі типи","Наборные (JSON)":"Наборні (JSON)","Встроенные":"Вбудовані","Ничего не найдено":"Нічого не знайдено","Открыть в редакторе":"Відкрити в редакторі","Экспортировать":"Експортувати","Добавить свой символ…":"Додати свій символ…","Заменить свой символ…":"Замінити свій символ…","Убрать свой символ":"Прибрати свій символ","Ждём редактор…":"Чекаємо на редактор…","Редактор не ответил. Обновите страницу.":"Редактор не відповів. Оновіть сторінку.","Не удалось загрузить категории":"Не вдалося завантажити категорії","Прочее":"Інше","На всю страницу":"На всю сторінку","Назад ко всем":"Назад до всіх","свой символ":"свій символ","символ убран":"символ прибрано","Переименовать":"Перейменувати","Переименовать раздел":"Перейменувати розділ","Раздел":"Розділ","Закрыть":"Закрити","Предыдущий":"Попередній","Следующий":"Наступний","Другие разделы":"Інші розділи","Свёрнуто":"Згорнуто","Имя эффекта":"Назва ефекту"}};
  const t=s=>{const d=TR[L()];return d&&d[s]||s},el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};

  const I=d=>"<svg viewBox='0 0 20 20' aria-hidden='true'>"+d+"</svg>";
  const ICO={all:I("<rect x='3.5' y='3.5' width='5.5' height='5.5' rx='1.5'/><rect x='11' y='3.5' width='5.5' height='5.5' rx='1.5'/><rect x='3.5' y='11' width='5.5' height='5.5' rx='1.5'/><rect x='11' y='11' width='5.5' height='5.5' rx='1.5'/>"),
    cells:I("<rect x='3' y='3' width='14' height='14' rx='3'/><path d='M10 6l1.4 2.6L14 10l-2.6 1.4L10 14l-1.4-2.6L6 10l2.6-1.4z'/>"),
    impact:I("<path d='M10 1.8l1.7 5.6L17 4l-3.6 6 4.8 2-6 .5L13 18l-4-4-5 2.5L6 11l-4-3 6 .1z'/>"),
    vortex:I("<path d='M3 6c4-6 15-4 14 3-.5 5-9 7-10 2-.7-3.6 5-4.4 5-1M3.5 9.5C3 16 11 19 16 15'/>"),
    coins:I("<ellipse cx='10' cy='6' rx='7' ry='3'/><path d='M3 6v8c0 4 14 4 14 0V6M3 10c0 4 14 4 14 0'/>"),
    smoke:I("<path d='M3 16h11a3 3 0 1 0-1.7-5.5A4 4 0 1 0 5 12a2 2 0 0 0-2 4ZM12 6a2 2 0 1 1 4-1'/>"),
    light:I("<circle cx='10' cy='10' r='4'/><path d='M10 2v1.5M10 16.5V18M2 10h1.5M16.5 10H18M4.3 4.3l1 1M14.7 14.7l1 1M4.3 15.7l1-1M14.7 5.3l1-1'/>"),
    burst:I("<path d='M10 2v3M4 4l2 2M2 10h3M4 16l2-2M10 18v-3M16 16l-2-2M18 10h-3M16 4l-2 2'/><circle cx='10' cy='10' r='2'/>"),
    magic:I("<path d='M3 15l9-9 2 2-9 9zM9 9l2 2M5 3v4M3 5h4M15 12v4M13 14h4M16 2v2M15 3h2'/>"),
    combat:I("<path d='M3 17l4-4M4 10l6 6M6 12l8-9 3-.2-.3 3L8 14M3 3l4 4m6 6 4 4m-6-2 5-5'/>"),
    move:I("<path d='M2 6h6M4 10h10M2 14h6M12 5l5 5-5 5'/>"),
    win:I("<path d='M6 3h8v4a4 5 0 0 1-8 0zM6 5H2.5q0 5 4 5M14 5h3.5q0 5-4 5M10 12v5M6 17h8'/>"),
    bg:I("<rect x='2.5' y='3.5' width='15' height='13' rx='2'/><path d='M3 14l4-4 3 3 3-4 4 5'/><circle cx='8' cy='7' r='1'/>"),
    collapse:I("<path d='M16.5 8.5h-5v-5M3.5 11.5h5v5M11.5 8.5l5-5M8.5 11.5l-5 5'/>"),
    hidden:I("<path d='M2 3l16 14M4 6q-2 2-2 4 6 8 13 5M7 5q6-2 11 5l-2 3'/><path d='M8 9a2 2 0 0 0 3 3'/>"),
    fire:I("<path d='M10 2.5c.5 3 3.5 4.5 3.5 8.5a3.5 3.5 0 0 1-7 0c0-1.6.8-2.6 1.6-3.4.1 1.4.8 2.2 1.6 2.4C9.2 7.5 9 5 10 2.5z'/>"),
    water:I("<path d='M10 2.5S4.5 9 4.5 12.3a5.5 5.5 0 0 0 11 0C15.5 9 10 2.5 10 2.5z'/>"),
    ice:I("<path d='M10 2.5v15M3.5 6.25l13 7.5M3.5 13.75l13-7.5M8 3.8l2 1.7 2-1.7M8 16.2l2-1.7 2 1.7'/>"),
    volt:I("<path d='M11.5 2.5 4.5 11h5l-1 6.5 7-8.5h-5z'/>"),
    nature:I("<path d='M4.5 15.5C4.5 8 9 4.5 16 4.5c0 7-3.5 11-11.5 11zM4.5 15.5 11 9'/>"),
    dark:I("<path d='M15.5 12.5A6.5 6.5 0 1 1 8 3a5 5 0 0 0 7.5 9.5z'/>"),
    cell:I("<rect x='4' y='4' width='12' height='12' rx='2.5'/><path d='M10 7.5v5M7.5 10h5'/>"),
    reel:I("<rect x='3' y='3.5' width='4' height='13' rx='1.2'/><rect x='8' y='3.5' width='4' height='13' rx='1.2'/><rect x='13' y='3.5' width='4' height='13' rx='1.2'/>"),
    build:I("<path d='M3.5 16.5h13M5.5 13.5v3M9 10.5v6M12.5 7v9.5M16 3.5v13'/>"),
    other:I("<circle cx='5' cy='10' r='1.3'/><circle cx='10' cy='10' r='1.3'/><circle cx='15' cy='10' r='1.3'/>"),
    max:I("<path d='M12 3.5h4.5V8M8 16.5H3.5V12M16.5 3.5 11.5 8.5M3.5 16.5l5-5'/>"),
    min:I("<path d='M5 14.5h10'/>"),pen:I("<path d='M12.5 4.5l3 3L8 15H5v-3z'/>"),x:I("<path d='M5.5 5.5l9 9M14.5 5.5l-9 9'/>"),
    prev:I("<path d='M12 4.5 6.5 10l5.5 5.5'/>"),next:I("<path d='M8 4.5 13.5 10 8 15.5'/>"),
    back:I("<path d='M12 4.5 6.5 10l5.5 5.5'/>")};
  const api=()=>{try{return fe.contentWindow&&fe.contentWindow.CVFX_LIB||null}catch(e){return null}};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  function toast(msg){let b=document.getElementById("rfToast");if(!b){b=el("div");b.id="rfToast";b.setAttribute("role","status");document.body.appendChild(b)}b.textContent=msg;b.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>b.classList.remove("on"),3200)}
  // ---- storage: drawn posters and own symbols
  const DB={open(){return this.p||(this.p=new Promise((res,rej)=>{const r=indexedDB.open("cvfx-fxlib",1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore("poster",{keyPath:"id"});d.createObjectStore("sym",{keyPath:"id"})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
    async run(st,mode,fn){const db=await this.open();return new Promise((res,rej)=>{const tx=db.transaction(st,mode),rq=fn(tx.objectStore(st));tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=tx.onabort=()=>rej(tx.error||new Error("aborted"))})},
    get(st,id){return this.run(st,"readonly",s=>s.get(id)).catch(()=>null)},put(st,o){return this.run(st,"readwrite",s=>s.put(o)).catch(()=>null)},del(st,id){return this.run(st,"readwrite",s=>s.delete(id)).catch(()=>null)},
    all(st){return this.run(st,"readonly",s=>s.getAll()).catch(()=>[])}};
  const SYMS={};let symsP=null;// id -> {blob,at,applied}; given to the editor the first time the effect is drawn
  const syms=()=>symsP||(symsP=DB.all("sym").then(a=>{(a||[]).forEach(o=>{if(o&&o.id&&o.blob)SYMS[o.id]={blob:o.blob,at:o.at||0,applied:null}})}));
  // applied holds the editor instance that has the symbol, so a reloaded editor gets it again
  async function symReady(id){await syms();const s=SYMS[id],A=api();if(s&&s.applied!==A&&A){await A.setSym(id,s.blob);s.applied=A}}
  setTimeout(()=>{try{if(localStorage.getItem("cvfx.fxlib.pclean")==="1")return;DB.run("poster","readwrite",s=>{const rq=s.openCursor();rq.onsuccess=()=>{const c=rq.result;if(!c)return;if(String(c.key).includes("|"))c.delete();c.continue()};return null}).then(()=>{try{localStorage.setItem("cvfx.fxlib.pclean","1")}catch(e){}}).catch(()=>{})}catch(e){}},8000);
  const pkey=it=>it.id+"|"+PV+"|"+(it.v||"")+"|"+(SYMS[it.id]?SYMS[it.id].at:0);
  // ---- names and categories (a name given here wins over the editor's and library.json's)
  const nameOf=it=>ST.names[it.id]||(lib&&lib.names&&lib.names[it.id])||it.name;
  // Existing personal folders, custom names and imported layouts retain their IDs.
  const typeName=id=>localized(EffectTypes.types.find(t=>t[0]===id).slice(1));
  const typeMap=new Map(),isType=id=>EffectTypes.types.some(t=>t[0]===id);
  // Keep variants together in the section overview. Type filters still match
  // each individual variant and a manual move always wins.
  const naturalCat=id=>{
    if(ST.cats[lib.fx[id]])return lib.fx[id];
    const family=familyOf.get(id);
    const representative=family?family[3].split(" ")[0]:id;
    return typeMap.get(representative)?.[0]||typeMap.get(id)?.[0]||"other";
  };
  const cats=()=>{
    const list=EffectTypes.types.map(([id])=>({id,name:typeName(id),group:""}));
    for(const c of lib.cats)if(!list.some(x=>x.id===c.id))list.push(c);
    for(const id of ST.sections)if(personal(id)&&ST.cats[id]&&!list.some(c=>c.id===id))list.push({id});
    const rank=new Map(ST.sections.map((id,i)=>[id,i]));
    list.sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity));
    return list.map(c=>ST.cats[c.id]?{...c,name:ST.cats[c.id]}:c);
  };
  const catOf=id=>{const c=ST.move[id]||naturalCat(id);return isType(c)||personal(c)&&ST.cats[c]||lib.cats.some(x=>x.id===c)?c:"other"};
  const catName=id=>{if(isType(id))return ST.cats[id]||typeName(id);const c=cats().find(x=>x.id===id);return c?(c.group?c.group+" · ":"")+c.name:id};
  function renameFx(it,v){const base=(lib.names&&lib.names[it.id])||it.name;if(v===base)delete ST.names[it.id];else ST.names[it.id]=v;save();
    host.querySelectorAll(".fl-card").forEach(c=>{if(c.dataset.id===it.id&&!c.dataset.items){c.setAttribute("aria-label",v);const n=c.querySelector(".fl-t");if(n&&!n.querySelector("input"))n.textContent=v}});if(PVW&&PVW.it===it)PVW.nm.value=v;}
  function renameCat(id,v){const base=isType(id)?typeName(id):lib.cats.find(c=>c.id===id)?.name;if(!personal(id)&&(!base||v===base))delete ST.cats[id];else ST.cats[id]=v;save();build()}
  // ---- posters: one at a time, pause during scrolling and the full-screen view
  const PIC={},queue=[];
  addEventListener("message",e=>{
    if(e.origin!==location.origin||e.data?.cvfx!=="coinMaterial")return;
    const it=fx?.find(i=>i.coin);if(!it)return;
    if(/^blob:/.test(PIC[it.id]||""))URL.revokeObjectURL(PIC[it.id]);
    delete PIC[it.id];want(it);
  });
  function want(it){
    if(PIC[it.id]||queue.some(x=>x.id===it.id))return;
    if(it.collection)api()?.warmPreview?.(it.id);
    queue.push(it);pump();
  }
  const previewBusy=A=>PVW||(hovering&&A.clips(hovering).length>0);
  async function pump(){if(busy)return;busy=true;
    try{while(queue.length){if(host.hidden){await sleep(400);continue}if(performance.now()-lastScroll<180||PVW){await sleep(150);continue}
      const it=queue.shift();if(PIC[it.id])continue;await syms();const key=pkey(it),hit=await DB.get("poster",it.id);
      if(!it.coin&&hit&&hit.blob&&hit.k===key){show(it.id,URL.createObjectURL(hit.blob));continue}
      if(it.sp&&!it.coin&&!SYMS[it.id]&&await spPoster(it))continue;
      const A=api();if(!A){queue.unshift(it);await sleep(500);continue}
      // The live player and generated posters share the editor's drawing buffers.
      // Keep cached and static thumbnails flowing, defer builds during a heavy mesh preview.
      if(previewBusy(A)){queue.unshift(it);await sleep(100);continue}
      // a poster that could not be drawn is tried again later and never kept, so a card never stays blank for good
      let ok=false,symOk=true;try{await symReady(it.id)}catch(e){symOk=false}try{ok=await A.load(it.id)}catch(e){}
      if(previewBusy(A)){queue.unshift(it);await sleep(100);continue}
      const c=document.createElement("canvas");c.width=c.height=200;
      if(ok)try{ok=A.frame(it.id,0,c,it.poster||0.5)>0}catch(e){ok=false}
      if(!ok){it._pt=(it._pt||0)+1;if(it._pt<3)queue.push(it);continue}
      const blob=await new Promise(r=>c.toBlob(r,"image/webp",0.85));
      // the symbol changed while this poster was drawn: drop it and draw again with the new one
      if(pkey(it)!==key||PIC[it.id]){if(pkey(it)!==key&&!PIC[it.id]&&!queue.some(x=>x.id===it.id))queue.push(it);continue}
      if(blob){if(symOk)DB.put("poster",{id:it.id,k:key,blob});show(it.id,URL.createObjectURL(blob))}
      await sleep(hovering?48:12)}}finally{busy=false}}
  function spPoster(it){return new Promise(res=>{const im=new Image();im.onload=()=>{show(it.id,im.src);res(true)};im.onerror=()=>res(false);im.src="effects/spine/"+encodeURIComponent(it.sp)+"/poster.png"})}
  function show(id,url){PIC[id]=url;
    if(picker)for(const row of picker.panel.querySelectorAll(".fl-option"))if(row.dataset.id===id)row.firstChild.src=url;
    host.querySelectorAll(".fl-card").forEach(c=>{if(c.dataset.id===id)setPic(c,url)})}
  function setPic(a,url){const pic=a.querySelector(".fl-pic");let im=pic.querySelector("img");if(!im){im=new Image();im.alt="";im.draggable=false;im.decoding="async";pic.prepend(im)}im.src=url;pic.classList.remove("ph")}
  // ---- hover: the effect plays in one shared canvas laid over the card under the pointer
  const hc=document.createElement("canvas");hc.className="fl-live";
  let htok=0;// every hover start gets its own number, so leaving and coming back while an effect loads never runs two loops
  let hoverPanel=null;
  // One source for both views. The floating canvas never receives pointer events.
  function magnifier(pic,square){
    if(innerWidth<800||!matchMedia("(hover:hover)").matches)return null;
    const r=pic.getBoundingClientRect(),minY=host.querySelector(".rf-bar").getBoundingClientRect().bottom+10;
    const w=Math.floor(Math.min(400,innerWidth*0.34,innerHeight-minY-14,Math.max(r.left,innerWidth-r.right)-26));
    if(w<180)return null;
    const h=square?w:Math.round(w*0.75),left=r.right+w+24<=innerWidth?r.right+12:r.left-w-12;
    const top=Math.max(minY,Math.min(innerHeight-h-12,r.top+(r.height-h)/2));
    const pop=hoverPanel=el("div","fl-float"),canvas=el("canvas"),g=canvas.getContext("2d",{alpha:false});
    pop.setAttribute("aria-hidden","true");pop.style.cssText="left:"+left+"px;top:"+top+"px;width:"+w+"px;height:"+h+"px";
    canvas.width=Math.round(w*Math.min(2,devicePixelRatio));canvas.height=Math.round(canvas.width*h/w);pop.append(canvas);
    const stage=getComputedStyle(document.documentElement).getPropertyValue("--fx-stage").trim()||"#0a0b12";
    const start=performance.now()+200;
    return source=>{
      if(performance.now()<start||pop!==hoverPanel)return;
      if(!pop.isConnected)document.body.append(pop);
      const W=source.videoWidth||source.width,H=source.videoHeight||source.height,scale=Math.min(canvas.width/W,canvas.height/H);
      g.fillStyle=stage;g.fillRect(0,0,canvas.width,canvas.height);g.drawImage(source,(canvas.width-W*scale)/2,(canvas.height-H*scale)/2,W*scale,H*scale);
    };
  }
  async function hoverStart(a,it,inline=false){
    if(inline)stopFrame();else{if(picker?.pinned)return;hoverStop()}
    const A=api();if(!A)return;hovering=it.id;const my=it.id,tk=++htok;
    if(useBg(it)){
      const v=hoverVideo=BG.video(it.bg),pic=a.querySelector(".fl-pic"),show=magnifier(pic,true);
      pic.append(v);
      if(show){
        const paint=()=>{if(v!==hoverVideo)return;if(v.readyState>=2)show(v);hraf=requestAnimationFrame(paint)};
        hraf=requestAnimationFrame(paint);
      }
      return;
    }
    try{await symReady(my).catch(()=>{});if(!await A.load(my))return}catch(e){return}
    if(hovering!==my||tk!==htok||!a.isConnected)return;
    const pic=a.querySelector(".fl-pic"),show=inline?null:magnifier(pic,true),px=inline?512:show?Math.min(640,Math.round(innerWidth*0.34*devicePixelRatio)):Math.min(280,Math.round(pic.clientWidth*(window.devicePixelRatio||1)))||160;if(hc.width!==px){hc.width=hc.height=px}ht0=null;
    // Swap the poster only when a live frame is ready. Transparent pixels must reveal the tile.
    const loop=now=>{
      if(hovering!==my||tk!==htok)return;
      if(!pic.isConnected)return hoverStop();
      try{
        if(!A.frame(my,(now-(ht0??=now))/1000,hc))return hoverStop();
        if(hc.parentNode!==pic)pic.appendChild(hc);show?.(hc);
      }catch(e){return hoverStop()}
      hraf=requestAnimationFrame(loop);
    };
    hraf=requestAnimationFrame(loop)}
  function hoverStop(){closePicker();stopFrame()}
  function stopFrame(){hoverPanel?.remove();hoverPanel=null;BG.stop(hoverVideo);hoverVideo=null;hovering=null;cancelAnimationFrame(hraf);if(hc.parentNode)hc.remove()}
  host.addEventListener("scroll",()=>{lastScroll=performance.now();hoverStop();menuOff()},{passive:true});
  // ---- the large preview: a click on a card opens it over the page, everything under it goes dark
  let PVW=null,dlg=null,praf=0;
  function report(msg){
    if(!dlg?.open)return toast(msg);
    dlg._ui.note.textContent=msg;
  }
  async function connect(){
    if(!await BG.choose())return false;
    if(PVW&&useBg(PVW.it))sourcePanel(PVW.it);
    return true;
  }
  async function take(it,download,solo=false,exporting=false){
    if(opening)return;
    opening=true;
    const current=PVW, d=it.bg;
    try{
      if(!BG.has(d)&&!await connect())return;
      report(BG.t("wait"));
      const files=await BG.read(d);
      const result=await api().source(BG.localId(d),d.name,files,download);
      if(current!==PVW||host.hidden)return;
      report("");
      if(exporting){
        await go(it,"exp",result);
      }else if(solo){
        const U=dlg._ui;
        BG.stop(U.video);U.video=null;U.cv.hidden=false;current.solo=true;
        U.cv.width=800;U.cv.height=600;
        sourcePanel(it);
        const start=performance.now();
        function render(now){
          if(PVW!==current||!current.solo)return;
          try{api().frame(result,(now-start)/1000,U.cv)}catch{report(UIX.t("badMedia"));return}
          praf=requestAnimationFrame(render);
        }
        praf=requestAnimationFrame(render);
      }else if(download){
        const a=el("a");a.download=d.id+".zip";a.href=URL.createObjectURL(result);
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
      }else{
        if(dlg?.open)dlg.close();
        go({id:result},null);
      }
    }catch(e){report(BG.t("fail")+" · "+e.message)}
    finally{opening=false}
  }
  async function copy(value,msg){
    try{await navigator.clipboard.writeText(value);report(msg)}
    catch{window.prompt(msg,value)}
  }
  function addProject(it,row){
    const id=BG.project(it);
    if(!id)return;
    const a=el("a","fl-dl fl-bngr","↓ .bngr");
    a.download=id+".bngr";a.href="bonegyre/projects/"+a.download;
    a.title=localized(["Исходный проект с эмиттерами","Original project with emitters","Вихідний проєкт з емітерами"]);
    row.append(a);
  }
  function sourcePanel(it){
    const U=dlg._ui,d=it.bg;
    U.extra.replaceChildren();U.note.textContent="";let connectButton;
    const action=(label,fn,pri=false)=>{
      const b=el("button","fl-dl"+(pri?" pri":""),label);
      b.type="button";b.onclick=fn;actions.append(b);return b;
    };
    const actions=el("div","fl-da");
    const href=BG.drive(d);
    if(href){
      const a=el("a","fl-dl pri",BG.t("drive"));
      a.href=href;a.target="_blank";a.rel="noopener noreferrer";actions.append(a);
    }
    if(BG.has(d)){
      action(BG.t("edit"),()=>take(it,false),!href);
      const mode=action(UIX.t(PVW.solo?"demo":"solo"),()=>PVW.solo?openPv(it):take(it,false,true));
      mode.classList.add("fl-mode");
      action(t("Экспортировать"),()=>take(it,false,false,true));
      action(BG.t("zip"),()=>take(it,true));addProject(it,actions);
    }else{
      connectButton=action(BG.t("connect"),()=>connect().catch(e=>report(e.message)));
      connectButton.title=BG.t("missing");
      if(BG.count)report(BG.t("absent")+" · "+d.path);
    }
    if(it.variant)action(BG.t("existing"),()=>{dlg.close();go(it,null)});
    const link=new URL(location.pathname,location.origin);link.searchParams.set("bg",d.id);link.hash="fxlib";
    action(BG.t("link"),()=>copy(link.href,BG.t("copied")));
    const info=el("details","fl-info"), summary=el("summary",null,BG.t("details")+" · "+d.cat+" · "+d.kb+" KB");
    const stats=BG.t("meta").split(" · ").map((s,k)=>[d.bones,d.slots,d.nimg][k]+" "+s);
    const path=el("button","fl-path",d.path+"/"+d.json);
    path.title=BG.t("copy");path.onclick=()=>copy(d.path,BG.t("path"));
    info.append(summary,path,el("div",null,stats.join(" · ")),el("div",null,d.anims.map(a=>a.name+" ("+a.dur+" s)").join(" · ")));
    if(d.events.length)info.append(el("div",null,d.events.join(" · ")));
    if(d.desc)info.append(el("p",null,d.desc));
    U.extra.append(actions);
    if(!href&&!BG.has(d))U.extra.append(el("div","fl-hint",UIX.t("preview")+" · "+BG.t("missing")));
    if(href&&connectButton)info.append(connectButton);
    U.extra.append(info);
  }
  function mkDlg(){dlg=el("dialog","fl-dlg");dlg._lang=L();dlg.setAttribute("aria-label",t("Просмотр"));
    const top=el("div","fl-dt"),nm=el("input","fl-dn");nm.setAttribute("aria-label",t("Имя эффекта"));nm.title=t("Переименовать");
    nm.onkeydown=e=>{e.stopPropagation();if(e.key==="Enter"){e.preventDefault();nm.blur()}else if(e.key==="Escape"){e.preventDefault();nm.value=nameOf(PVW.it);nm.blur()}};
    nm.onchange=()=>{const v=nm.value.trim();if(PVW&&v)renameFx(PVW.it,v);else if(PVW)nm.value=nameOf(PVW.it)};
    const star=el("button","fl-hb fl-modal-star","★");
    star.type="button";star.title=UIX.t("fav");star.setAttribute("aria-label",star.title);
    star.onclick=()=>{if(PVW)toggleStar(PVW.it)};
    const x=el("button","fl-hb");x.type="button";x.innerHTML=ICO.x;x.title=t("Закрыть");x.setAttribute("aria-label",t("Закрыть"));x.onclick=()=>dlg.close();const num=el("span","fl-num"),hide=el("button","fl-hb fl-hide");
    hide.type="button";hide.onclick=()=>{if(PVW)toggleHidden(PVW.it)};
    top.append(num,nm,star,x);
    const stage=el("div","fl-stage"),cv=el("canvas"),pv=el("button","fl-nav prev"),nx=el("button","fl-nav next");pv.type=nx.type="button";pv.innerHTML=ICO.prev;nx.innerHTML=ICO.next;pv.title=t("Предыдущий")+" (←)";nx.title=t("Следующий")+" (→)";
    pv.onclick=()=>step(-1);nx.onclick=()=>step(1);stage.append(cv,pv,nx);
    const meta=el("div","fl-dm"),cat=el("select"),cl=el("label","fl-dc");cl.append(el("span",null,t("Раздел")),cat);meta.append(cl,hide);
    cat.onchange=()=>{if(PVW){move(PVW.it.id,cat.value);}};
    const act=el("div","fl-da"),b=(label,fn,cls)=>{const x=el("button",cls||"fl-dl",label);x.type="button";x.onclick=fn;act.appendChild(x);return x};
    b(t("Открыть в редакторе"),()=>{const it=PVW.it;dlg.close();go(it,null)},"fl-dl pri");b(t("Экспортировать"),()=>go(PVW.it,"exp"));
    const sb=b(t("Добавить свой символ…"),()=>pickSym(PVW.it)),rb=b(t("Убрать свой символ"),()=>setSym(PVW.it,null),"fl-dl fl-warn");
    const extra=el("div"),note=el("div","fl-note");note.setAttribute("role","status");
    const clips=el("div","fl-clips");clips.hidden=true;
    const imageBar=el("div","fl-image-bar");
    imageBar.append(sb,rb);
    dlg.append(top,stage,clips,imageBar,meta,act,extra,note);document.body.appendChild(dlg);
    dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});
    dlg.addEventListener("keydown",e=>{if(e.target.tagName==="INPUT"||e.target.tagName==="SELECT")return;if(e.key==="ArrowLeft"){e.preventDefault();step(-1)}else if(e.key==="ArrowRight"){e.preventDefault();step(1)}});
    dlg.addEventListener("close",()=>{if(dlg.open)return;const url=new URL(location.href);url.searchParams.delete("example");history.replaceState(null,"",url);setAddress(null);BG.stop(dlg._ui.video);dlg._ui.video=null;cancelAnimationFrame(praf);PVW=null;pump()});
    dlg._ui={clips,nm,num,hide,star,cv,cat,sb,rb,pv,nx,x,stage,extra,act,note}}
  function sectionItems(list,id){
    const sequence=EffectTypes.curated[id];
    const items=list.filter(i=>catOf(i.id)===id||
      (!ST.move[i.id]&&sequence?.includes(i.id)&&!ST.cats[lib.fx[i.id]]));
    if(sequence){
      const rank=it=>{const n=sequence.indexOf(it.id);return n<0?Infinity:n};
      items.sort((a,b)=>rank(a)-rank(b));
    }
    // Personal additions stay visible on the small destination after a reload.
    items.sort((a,b)=>Number(!!ST.move[b.id])-Number(!!ST.move[a.id]));
    if(id==="coins")items.sort((a,b)=>Number(b.id==="s_coin_studio")-Number(a.id==="s_coin_studio"));
    return items;
  }
  function order(){
    const list=fx.filter(shown);
    if(kind)return EffectTypes.curated[kind]?sectionItems(list,kind):list;
    if(q.trim()||onlyFav||hiddenOnly)return list;
    return [...new Set(cats().flatMap(c=>sectionItems(list,c.id)))];
  }
  function step(d){if(!PVW)return;const o=order(),i=o.findIndex(x=>x.id===PVW.it.id);if(!o.length)return;openPv(o[(i+d+o.length)%o.length])}
  async function openPv(it,retrySource=false){hoverStop();menuOff();if(dlg&&dlg._lang!==L()&&!dlg.open){dlg.remove();dlg=null}if(!dlg)mkDlg();const U=dlg._ui;cancelAnimationFrame(praf);const me=PVW={it,nm:U.nm};
    updateHide(it);U.star.setAttribute("aria-pressed",favorites.has(it.id));U.nm.value=nameOf(it);U.cat.textContent="";cats().filter(c=>isType(c.id)||ST.cats[c.id]||Object.values(ST.move).includes(c.id)).forEach(c=>{const o=el("option",null,catName(c.id));o.value=c.id;U.cat.appendChild(o)});U.cat.value=catOf(it.id);
    U.act.querySelector(".fl-bngr")?.remove();
    if(!useBg(it))addProject(it,U.act);
    U.sb.textContent=SYMS[it.id]?localized(["Заменить картинку","Replace image","Замінити зображення"]):localized(["↑ Своя картинка","↑ My image","↑ Своє зображення"]);
    U.rb.hidden=!SYMS[it.id];
    U.pv.hidden=U.nx.hidden=order().length<2;if(!dlg.open){dlg.showModal();U.x.focus()}else if(document.activeElement===U.nm)U.x.focus();
    U.act.querySelector(".fl-json")?.remove();U.clips.hidden=true;U.clips.replaceChildren();dlg.querySelector(".coin-tools")?.remove();
    U.sb.hidden=!!it.collection&&!it.face;
    const imageBar=U.sb.parentElement;
    imageBar.querySelector(".fl-symbol-toggle")?.remove();
    imageBar.hidden=useBg(it)||U.sb.hidden;
    BG.stop(U.video);U.video=null;U.note.textContent="";dlg.scrollTop=0;
    U.cv.hidden=U.act.hidden=!!useBg(it);U.extra.hidden=!useBg(it);
    dlg.classList.toggle("fl-source",!!useBg(it));
    setAddress(useBg(it)?it.bg:null);
    if(useBg(it)){
      const v=U.video=BG.video(it.bg,true);
      v.onerror=()=>{
        if(PVW!==me||U.video!==v)return;
        U.note.replaceChildren(UIX.notice(UIX.t("badMedia"),"retry",()=>openPv(it)));
      };
      U.stage.prepend(v);
      sourcePanel(it);return;
    }
    const cv=U.cv,g=cv.getContext("2d"),px=Math.round(Math.min(560,cv.clientWidth||420)*Math.min(2,devicePixelRatio||1));if(cv.width!==px){cv.width=cv.height=px}g.clearRect(0,0,px,px);
    if(PIC[it.id]){const im=new Image();im.onload=()=>{if(PVW===me&&!me.live)g.drawImage(im,0,0,px,px)};im.src=PIC[it.id]}
    const A=api();try{
      if(!A)throw Error();
      await symReady(it.id).catch(()=>{});if(!await A.load(it.id,retrySource))throw Error();
    }catch(e){if(PVW===me)U.note.replaceChildren(UIX.notice(UIX.t("badMedia"),"retry",()=>openPv(it,true)));return}if(PVW!==me)return;me.live=true;cancelAnimationFrame(praf);let t0=null;
    if(A.guide(it.id)!==undefined){
      const button=el("button","fl-dl fl-symbol-toggle");button.type="button";
      const sync=()=>{
        const on=A.guide(it.id);
        button.setAttribute("aria-pressed",String(!on));
        button.textContent=on?localized(["Без картинки","Hide image","Без зображення"]):localized(["Вернуть картинку","Show image","Повернути зображення"]);
      };
      button.onclick=()=>{A.guide(it.id,!A.guide(it.id));sync()};
      sync();imageBar.prepend(button);imageBar.hidden=false;
    }
    if(it.collection){
      const download=el("button","fl-dl fl-json","Spine JSON + PNG");
      download.insertAdjacentHTML("afterbegin",I("<path d='M10 2v10m-4-4 4 4 4-4M3 12v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4'/>"));
      download.type="button";download.title=localized(["Все клипы в ZIP","All clips in ZIP","Усі кліпи в ZIP"]);
      download.onclick=async()=>{
        download.disabled=true;
        try{
          const {blob,name}=await A.downloadSpine(it.id);
          const link=el("a"),url=URL.createObjectURL(blob);
          link.href=url;link.download=name;link.click();
          setTimeout(()=>URL.revokeObjectURL(url),10000);
        }catch(e){if(PVW===me)report(e.message)}
        finally{download.disabled=false}
      };
      U.act.append(download);
      const clips=A.clips(it.id);
      for(const clip of clips.length>1?clips:[]){
        const label=clip.label|| (clip.name.startsWith("idle")?["Покой","Idle","Спокій"]:
          it.keywords.includes("shot")?["Выстрел","Shot","Постріл"]:["Активация","Activate","Активація"]);
        const b=el("button","fl-dl",localized(label));b.type="button";b.title=clip.name;
        b.setAttribute("aria-pressed",clip.active);
        b.onclick=()=>{
          A.playClip(it.id,clip.name);t0=null;
          for(const node of U.clips.children)if(node.title)node.setAttribute("aria-pressed",node===b);
        };
        U.clips.append(b);
      }
      U.clips.hidden=clips.length<2;
      if(it.coin){
        A.materials(it.id,dlg);
        U.clips.after(dlg.querySelector(".coin-tools"));
      }
    }
    const loop=now=>{if(PVW!==me)return;try{A.frame(it.id,(now-(t0??=now))/1000,cv)}catch(e){return}praf=requestAnimationFrame(loop)};praf=requestAnimationFrame(loop)}
  // ---- right-click menu
  let mOpen=null,mAt={id:"",t:0};function menuOff(back){if(menu){menu.remove();menu=null;if(back&&mOpen&&document.body.contains(mOpen))mOpen.focus();mOpen=null}}
  addEventListener("pointerdown",e=>{if(menu&&!menu.contains(e.target))menuOff()},true);addEventListener("keydown",e=>{if(e.key==="Escape"&&menu)menuOff(true)});
  function openMenu(it,x,y){if(menu&&mAt.id===it.id&&performance.now()-mAt.t<700)return;const back=document.activeElement&&document.activeElement.closest&&document.activeElement.closest(".fl-card");menuOff();hoverStop();mAt={id:it.id,t:performance.now()};mOpen=back||[...host.querySelectorAll(".fl-card")].find(c=>c.dataset.id===it.id)||null;menu=el("div","fl-menu");menu.setAttribute("role","menu");menu.appendChild(el("div","fl-mh",nameOf(it)));
    const item=(label,fn,cls)=>{const b=el("button",cls||null,label);b.type="button";b.setAttribute("role","menuitem");b.onclick=()=>{menuOff();fn()};menu.appendChild(b)};
    if(useBg(it)){
      if(BG.has(it.bg)){
        item(BG.t("edit"),()=>take(it,false));item(t("Экспортировать"),()=>take(it,false,false,true));item(BG.t("zip"),()=>take(it,true));
      }else item(BG.t("connect"),()=>connect().catch(e=>toast(e.message)));
      if(it.variant)item(BG.t("existing"),()=>go(it,null));
    }else{
    item(t("Открыть в редакторе"),()=>go(it,null));item(t("Экспортировать"),()=>go(it,"exp"))}
    item(t("Переименовать"),()=>{const c=[...host.querySelectorAll(".fl-card")].find(c=>c.dataset.id===it.id);if(c&&!c.dataset.items&&window.cvfxRename)cvfxRename(c.querySelector(".fl-t"),nameOf(it),v=>renameFx(it,v));else openPv(it)});
    if(!useBg(it)&&(!it.collection||it.face))item(SYMS[it.id]?t("Заменить свой символ…"):t("Добавить свой символ…"),()=>pickSym(it));
    if(!useBg(it)&&SYMS[it.id])item(t("Убрать свой символ"),()=>setSym(it,null),"fl-warn");
    item(hideLabel(it),()=>toggleHidden(it));
    document.body.appendChild(menu);const r=menu.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(x,innerWidth-r.width-8))+"px";menu.style.top=Math.max(8,Math.min(y,innerHeight-r.height-8))+"px";menu.querySelector("button").focus();
    menu.addEventListener("keydown",e=>{if(e.key!=="ArrowDown"&&e.key!=="ArrowUp")return;e.preventDefault();const bs=[...menu.querySelectorAll("button")],i=bs.indexOf(document.activeElement);bs[(i+(e.key==="ArrowDown"?1:-1)+bs.length)%bs.length].focus()})}
  let exportingCard=false;
  async function go(it,pane,key=it.id){
    const A=api();
    if(pane!=="exp"){
      A?.open(it.id,pane);
      document.querySelector("nav [data-tab=editor]")?.click();
      return;
    }
    if(exportingCard)return;
    if(!A?.exportCard)return toast(t("Ждём редактор…"));
    exportingCard=true;
    const preview=dlg?.open&&PVW?.it===it,focus=document.activeElement;
    const header=document.querySelector("header");
    hoverStop();menuOff();
    if(preview)dlg.close();
    try{
      host.inert=header.inert=true;
      await symReady(key);
      if(host.hidden)return;
      fe.classList.add("export-layer");
      await A.exportCard(key,nameOf(it),BG.project(it));
    }catch(err){console.error(err);toast(localized(["Не удалось открыть экспорт","Could not open export","Не вдалося відкрити експорт"]))}
    finally{
      fe.classList.remove("export-layer");
      host.inert=header.inert=false;exportingCard=false;
      if(!host.hidden){
        if(preview)openPv(it);
        else if(focus?.isConnected)focus.focus({preventScroll:true});
      }
    }
  }
  async function asRaster(f){try{(await createImageBitmap(f)).close();return f}catch(e){}
    const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();const w=im.naturalWidth||512,h=im.naturalHeight||512,k=Math.min(1024/Math.max(w,h),4),c=document.createElement("canvas");
      c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext("2d").drawImage(im,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,"image/png"))}catch(e){return null}finally{URL.revokeObjectURL(u)}}
  function pickSym(it){const f=el("input");f.type="file";f.accept="image/*";f.onchange=async()=>{const file=f.files[0];if(!file||!/^image\//.test(file.type))return;const b=await asRaster(file);if(b)setSym(it,b);else toast(t("Не удалось открыть картинку"))};f.click()}
  async function setSym(it,blob){await syms();if(blob){const at=Date.now();SYMS[it.id]={blob,at,applied:null};await DB.put("sym",{id:it.id,blob,at})}else{delete SYMS[it.id];await DB.del("sym",it.id);const A=api();if(A)try{await A.setSym(it.id,null)}catch(e){}}
    if(/^blob:/.test(PIC[it.id]||""))URL.revokeObjectURL(PIC[it.id]);delete PIC[it.id];host.querySelectorAll(".fl-card").forEach(c=>{if(c.dataset.id===it.id){const im=c.querySelector(".fl-pic img");if(im)im.remove();c.querySelector(".fl-pic").classList.add("ph");c.classList.toggle("own",!!blob)}});
    if(blob)api()?.guide(it.id,true);
    if(PVW&&PVW.it===it)openPv(it);want(it);toast("«"+nameOf(it)+"»: "+(blob?t("свой символ")+" ✓":t("символ убран")))}
  function longPress(a,fn){let tm=0;a.addEventListener("touchstart",e=>{const p=e.touches[0];tm=setTimeout(()=>{tm=-1;fn(p.clientX,p.clientY)},520)},{passive:true});a.addEventListener("touchend",e=>{if(tm===-1){e.preventDefault();tm=0}else{clearTimeout(tm);tm=0}});a.addEventListener("touchmove",()=>{if(tm>0){clearTimeout(tm);tm=0}},{passive:true})}
  // ---- cards and panels
  // Group only the filtered results. The editor, storage and large viewer work with real effect IDs.
  const families=[
    ["Огонь и вспышки","Fire & flashes","Вогонь і спалахи","toon toonIdle toonPerim toonIgnite toonBurst toonImplode blast"],
    ["Движение и 3D","Motion & 3D","Рух і 3D","tfDrop tfSide tfZoom tfFloat tfJelly tfFlipY tfFlipX tfTilt tfSpinIn tfPopOut"],
    ["Вихри","Vortices","Вихори","k_vortexArc k_vortexFire k_vortexWater k_vortexVolt"],
    ["Орбы","Orbs","Орби","k_orbPink k_orbWater k_orbBubble k_orbSwirl k_orbFire k_orbSlime k_orbWind"],
    ["Облака и всплески","Clouds & bursts","Хмари та сплески","k_hitBigDust k_iceSummon"]
  ];
  const familyOf=new Map(families.flatMap(f=>f[3].split(" ").map(id=>[id,f])));
  const localized=a=>a[L()==="en"?1:L()==="uk"?2:0];
  function packs(items){
    const out=[],seen=new Map();
    for(const it of items){
      const f=familyOf.get(it.id);
      if(!f){out.push([it]);continue}
      if(!seen.has(f)){const pack=[];seen.set(f,pack);out.push(pack)}
      seen.get(f).push(it);
    }
    return out;
  }
  let picker=null,pickTimer=0,leaveTimer=0;
  function closePicker(back=false){
    clearTimeout(pickTimer);clearTimeout(leaveTimer);
    if(!picker)return;
    const {tile,panel}=picker;picker=null;panel.remove();tile.setAttribute("aria-expanded","false");
    stopFrame();if(back&&tile.isConnected)tile.focus({preventScroll:true});
  }
  function leavePicker(){
    clearTimeout(pickTimer);
    if(!picker?.pinned)leaveTimer=setTimeout(()=>closePicker(),160);
  }
  addEventListener("resize",()=>closePicker());
  document.addEventListener("pointerdown",e=>{
    if(picker&&!picker.panel.contains(e.target)&&!picker.tile.contains(e.target))closePicker();
  },true);
  document.addEventListener("keydown",e=>{
    if(picker&&e.key==="Escape"){e.preventDefault();closePicker(true)}
  });
  document.addEventListener("focusin",e=>{
    if(picker?.pinned&&e.target!==picker.tile&&!picker.panel.contains(e.target))closePicker();
  });
  function choose(tile,items,title,pinned){
    clearTimeout(leaveTimer);
    if(picker?.tile===tile){
      if(pinned){picker.pinned=true;picker.panel.querySelector(".fl-option.active").focus({preventScroll:true})}
      return;
    }
    hoverStop();
    const panel=el("div","fl-picker"),head=el("div","fl-picker-head"),stage=el("div","fl-pic"),list=el("div","fl-options");
    const exit=el("button",null,"×");
    exit.type="button";exit.setAttribute("aria-label",localized(["Закрыть","Close","Закрити"]));
    exit.onclick=()=>closePicker(true);
    panel.setAttribute("role","dialog");panel.setAttribute("aria-label",title);
    head.append(el("strong",null,title),el("span",null,items.length),exit);
    panel.append(head,stage,list);
    picker={tile,panel,pinned};tile.setAttribute("aria-expanded","true");
    panel.onpointerenter=()=>clearTimeout(leaveTimer);
    panel.onpointerleave=leavePicker;
    let current;
    function preview(it,b){
      if(current===it||picker?.panel!==panel)return;
      current=it;
      for(const row of list.children)row.classList.toggle("active",row===b);
      hoverStart(panel,it,true);
    }
    for(const it of items){
      const b=el("button","fl-option"),im=el("img");b.type="button";b.dataset.id=it.id;
      im.alt="";if(PIC[it.id])im.src=PIC[it.id];else want(it);
      b.append(im,el("span",null,nameOf(it)),el("small",null,(favorites.has(it.id)?"★ ":"")+number(it)));
      b.onpointerenter=e=>{if(e.pointerType==="mouse")preview(it,b)};
      b.onfocus=()=>preview(it,b);
      b.onclick=()=>{closePicker(true);openPv(it)};
      b.oncontextmenu=e=>{e.preventDefault();closePicker(true);openMenu(it,e.clientX,e.clientY)};
      list.append(b);
    }
    list.onkeydown=e=>{
      const i=[...list.children].indexOf(e.target);
      if(i<0||!["ArrowDown","ArrowUp"].includes(e.key))return;
      e.preventDefault();list.children[(i+(e.key==="ArrowDown"?1:-1)+items.length)%items.length].focus();
    };
    document.body.append(panel);
    const r=tile.getBoundingClientRect(),room=Math.max(r.left,innerWidth-r.right)-18;
    if(room>=460&&innerHeight>=350&&matchMedia("(hover:hover)").matches){
      panel.style.width=Math.min(room,600)+"px";
      panel.style.left=(r.left>innerWidth-r.right?r.left-panel.offsetWidth-6:r.right+6)+"px";
      panel.style.top=Math.max(8,Math.min(innerHeight-panel.offsetHeight-8,r.top+(r.height-panel.offsetHeight)/2))+"px";
    }else panel.classList.add("narrow");
    preview(items[0],list.firstChild);
    if(pinned)list.firstChild.focus({preventScroll:true});
  }
  function packCard(items){
    if(items.length===1)return card(items[0]);
    const it=items[0],title=localized(familyOf.get(it.id)),a=el("div","fl-card fl-pack"),pic=el("div","fl-pic ph");
    const n=items.length,variants=localized([n<5?"варианта":"вариантов","variants",n<5?"варіанти":"варіантів"]);
    a.dataset.id=it.id;a.dataset.items=items.map(i=>i.id).join(" ");a.tabIndex=0;
    a.setAttribute("role","button");a.setAttribute("aria-haspopup","dialog");a.setAttribute("aria-expanded","false");
    a.setAttribute("aria-label",title+", "+n+" "+variants);
    pic.append(el("span","fl-stack",n+" "+variants));
    const codes=items.map(i=>i.name.split(" · ")[0]);
    a.append(pic,el("div","fl-t",title),el("div","fl-caption",codes.join(" · ")));
    if(PIC[it.id])setPic(a,PIC[it.id]);else if(io)io.observe(a);else want(it);
    a.onpointerenter=e=>{
      if(e.pointerType!=="mouse"||dragId||menu||picker?.pinned)return;
      if(picker?.tile===a){clearTimeout(leaveTimer);return}
      hoverStop();pickTimer=setTimeout(()=>{if(a.isConnected)choose(a,items,title,false)},180);
    };
    draggable(a,title);
    a.onpointerleave=leavePicker;
    a.onclick=()=>choose(a,items,title,true);
    a.onkeydown=e=>{if(["Enter"," ","ArrowDown"].includes(e.key)){e.preventDefault();a.click()}};
    return a;
  }
  function card(it){const nm=nameOf(it),a=el("div","fl-card");a.tabIndex=0;a.setAttribute("role","button");a.setAttribute("aria-label",nm);a.dataset.id=it.id;if(SYMS[it.id])a.classList.add("own");
    const pic=el("div","fl-pic ph");const tl=el("span","fl-t",nm);a.append(pic,tl);
    if(useBg(it)){
      const img=el("img");img.alt="";img.loading="lazy";img.decoding="async";img.draggable=false;
      img.onerror=()=>{img.alt=UIX.t("badMedia")};img.src=BG.media(it.bg,"jpg");pic.classList.remove("ph");pic.prepend(img);
      if(!it.bg.old)pic.append(el("span","fl-new","NEW"));
    }else if(PIC[it.id])setPic(a,PIC[it.id]);else if(io)io.observe(a);else want(it);
    const star=el("button","fl-star");
    star.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2 12.35 7.1 18 7.75 13.85 11.6 14.95 17.2 10 14.4 5.05 17.2 6.15 11.6 2 7.75 7.65 7.1Z"/></svg>';
    star.type="button";star.title=UIX.t("fav");star.setAttribute("aria-label",star.title+" · "+nm);
    star.setAttribute("aria-pressed",favorites.has(it.id));
    star.onclick=e=>{e.stopPropagation();toggleStar(it)};
    pic.append(star);
    const caption=el("div","fl-caption");
    const section=el("span",null,catName(catOf(it.id)));section.title=section.textContent;
    caption.append(el("span","fl-num",number(it)),section);a.append(caption);
    a.onclick=()=>openPv(it);a.onkeydown=e=>{if(e.target!==a)return;if(e.key==="Enter"||e.key===" "){e.preventDefault();openPv(it)}else if(e.key==="F2"){e.preventDefault();cvfxRename(tl,nameOf(it),v=>renameFx(it,v))}else if(e.key==="ContextMenu"||(e.shiftKey&&e.key==="F10")){e.preventDefault();const r=a.getBoundingClientRect();openMenu(it,r.left+20,r.top+20)}};
    tl.ondblclick=e=>{e.stopPropagation();clearTimeout(tl._t);if(window.cvfxRename)cvfxRename(tl,nameOf(it),v=>renameFx(it,v))};tl.onclick=e=>{e.stopPropagation();if(tl.querySelector("input"))return;clearTimeout(tl._t);tl._t=setTimeout(()=>openPv(it),260)};
    a.oncontextmenu=e=>{e.preventDefault();openMenu(it,e.clientX,e.clientY)};longPress(a,(x,y)=>openMenu(it,x,y));
    a.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"&&!dragId&&!menu)hoverStart(a,it)});a.addEventListener("pointerleave",()=>{if(hovering===it.id)hoverStop()});
    draggable(a,nm);return a}
  function endDrag(){
    dragId=null;host.classList.remove("dragging");
    host.querySelectorAll(".drop,.drag").forEach(n=>n.classList.remove("drop","drag"));
  }
  function draggable(a,label){
    a.draggable=true;
    a.addEventListener("dragstart",e=>{
      if(a.querySelector("input")){e.preventDefault();return}
      hoverStop();dragId={ids:(a.dataset.items||a.dataset.id).split(" "),from:a.closest(".fl-sec")?.dataset.section,label};
      e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",label);
      a.classList.add("drag");host.classList.add("dragging");
    });
    a.addEventListener("dragend",endDrag);
  }
  function move(id,to){moveItems({ids:[id],label:nameOf(fx.find(it=>it.id===id))},to)}
  function moveItems({ids,from,label},to){
    if(from===to)return;
    const origin=from||catOf(ids[0]);
    for(const id of ids){
      if(naturalCat(id)===to)delete ST.move[id];else ST.move[id]=to;
    }
    save();toast("«"+label+"»: "+catName(origin)+" → "+catName(to));
    // Keep the destination in sight, even if the source loses its last row.
    const section=()=>[...host.querySelectorAll(".fl-sec")].find(s=>s.dataset.section===to);
    const top=section()?.getBoundingClientRect().top;
    if(TRAY?.has(to))TRAY.restore(to);
    draw(ids);
    const dest=section();
    if(dest&&top!=null)jump(host.scrollTop+dest.getBoundingClientRect().top-top);
  }
  function dropTarget(node,cid){
    node.addEventListener("dragover",e=>{
      if(!dragId)return;
      e.preventDefault();e.dataTransfer.dropEffect="move";node.classList.add("drop");
    });
    node.addEventListener("dragleave",e=>{if(!node.contains(e.relatedTarget))node.classList.remove("drop")});
    node.addEventListener("drop",e=>{
      if(!dragId)return;
      e.preventDefault();const item=dragId;endDrag();
      if(item.section){
        const ids=cats().map(c=>c.id),from=ids.indexOf(item.section),to=ids.indexOf(cid);
        if(from<0||to<0||from===to)return;
        ids.splice(from,1);ids.splice(to,0,item.section);
        ST.sections=ids;save();draw();return;
      }
      panel="";moveItems(item,cid);
    });
  }
  const hb=(ico,title,fn,txt)=>{const b=el("button","fl-hb");b.type="button";b.title=title;b.setAttribute("aria-label",title);b.innerHTML=ICO[ico];if(txt)b.append(el("span",null,txt));b.onclick=e=>{e.stopPropagation();fn()};return b};
  function jump(y){host.style.scrollBehavior="auto";host.scrollTop=y;host.style.scrollBehavior=""}
  function toggleSection(sec){
    const id=sec.dataset.section,top=sec.getBoundingClientRect().top;
    if(expanded.has(id))expanded.delete(id);else expanded.add(id);
    draw();
    const next=[...host.querySelectorAll(".fl-sec")].find(s=>s.dataset.section===id);
    jump(host.scrollTop+next.getBoundingClientRect().top-top);
    next.querySelector(".fl-expand").focus({preventScroll:true});
  }
  const norm=s=>s.toLowerCase().replace(/[-_—·]+/g," ").replace(/\s+/g," ").trim();
  // Mixed Latin and Cyrillic shortcuts are common in the editor names.
  const shortcut=v=>v.toLowerCase().replace(/[ -]/g,"").replace(/м/g,"m").replace(/а/g,"a").replace(/с/g,"c")
    .replace(/^в(?=\d)/,"b").replace(/в/g,"v").replace(/б/g,"b").replace(/г/g,"g").replace(/д/g,"d").replace(/е/g,"e");
  const matches=i=>{
    if(omitted.has(i.id)!==hiddenOnly)return false;
    if(onlyFav&&!favorites.has(i.id))return false;
    if(!q.trim())return true;
    if(/^(?:#\d+|\d{3})$/.test(q.trim()))return numbers.get(i.id)===Number(q.trim().replace("#",""));
    if(/^\.?bngr$/i.test(q.trim()))return !!BG.project(i);
    const key=shortcut(q.trim());
    if(/^(?:[macb]\d+|3d\d+|6[abvgde])$/.test(key))return shortcut(i.name.split(" · ")[0])===key;
    const d=i.bg,hay=norm([...(familyOf.get(i.id)?.slice(0,3)||[]),nameOf(i),i.name,i.id,i.keywords,i.collection,...typeMap.get(i.id).map(typeName),catName(catOf(i.id)),d?.cat,d?.desc,d?.json,
      d?.events.join(" "),d?.anims.map(a=>a.name).join(" ")].join(" "));
    return norm(q).split(" ").every(part=>hay.includes(part));
  };
  const belongs=(i,id)=>{
    if(ST.move[i.id]||ST.cats[lib.fx[i.id]])return catOf(i.id)===id;
    return typeMap.get(i.id).includes(id)||catOf(i.id)===id;
  };
  // Custom_VFX keeps its effects under subheadings: fire, vortices, air and so on.
  const subOf=pack=>EffectTypes.customOf.get(pack[0].id);
  function spread(list,n){
    const seen=new Set(),first=list.filter(p=>{const g=subOf(p);return !seen.has(g)&&seen.add(g)});
    return [...new Set([...first,...list])].slice(0,n);
  }
  // Two short films open the Custom_VFX section. Nothing but the still is loaded until one is started.
  const FILMS=[
    ["custom-vfx-3","0:27",["Как менять эффекты","How to change the effects","Як змінювати ефекти"]],
    ["ready-effect-3","0:20",["Секвенция или готовый эффект","Image sequence or a ready effect","Секвенція чи готовий ефект"]]];
  function films(){
    const row=el("div","fl-films");
    for(const [id,time,names] of FILMS){
      const b=el("button","fl-film"),img=el("img"),name=localized(names),watch=localized(["Смотреть","Watch","Дивитися"]);
      b.type="button";b.setAttribute("aria-label",watch+": "+name+", "+time);
      img.src="effects/film/"+id+".jpg";img.alt="";img.width=960;img.height=540;img.loading="lazy";
      const play=el("span","fl-film-go",watch);play.insertAdjacentHTML("afterbegin","<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M6 3.5v13l11-6.5z'/></svg>");
      const cap=el("span","fl-film-cap",name);cap.append(el("i",null,time));
      b.append(img,play,cap);b.onclick=()=>film(id,name);row.append(b);
    }
    return row;
  }
  function film(id,name){
    hoverStop();menuOff();
    const d=el("dialog","fl-screen"),v=el("video"),x=el("button","fl-screen-x"),tall=innerHeight>innerWidth;
    d.setAttribute("aria-label",name);d.classList.toggle("tall",tall);
    v.controls=v.autoplay=v.muted=v.playsInline=true;v.src="effects/film/"+id+"-"+(tall?"9x16":"16x9")+".mp4";
    x.type="button";x.textContent="×";x.title=localized(["Закрыть","Close","Закрити"]);x.setAttribute("aria-label",x.title);
    x.onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};
    d.onclose=()=>{v.pause();v.removeAttribute("src");v.load();d.remove()};
    d.append(v,x);document.body.append(d);d.showModal();v.play().catch(()=>{});
  }
  function grouped(grid,list,make){
    if(!q.trim()&&!onlyFav&&!hiddenOnly)grid.append(films());
    for(const p of list)if(!subOf(p))grid.append(make(p));
    for(const g of EffectTypes.custom){
      const own=list.filter(p=>subOf(p)===g);if(!own.length)continue;
      const head=el("h4","fl-sub",localized(g.labels));head.append(el("i",null,own.length));grid.append(head);
      own.forEach(p=>grid.append(make(p)));
    }
  }
  const shown=i=>matches(i)&&(!kind||belongs(i,kind));
  function draw(moved=[]){
    const body=host.querySelector(".fl-body");if(!body)return;
    const scroll=new Map([...body.querySelectorAll(".fl-full")].map(n=>[n.dataset.section,n.querySelector(".fl-grid").scrollTop]));
    body.replaceChildren();host.querySelector(".tr-tray")?.remove();io?.disconnect();hoverStop();
    const filt=!!(kind||q.trim()||onlyFav||hiddenOnly),list=filt?order():fx.filter(shown),tray=[];
    body.classList.toggle("fl-flat",filt);body.classList.toggle("fl-results",filt);
    const total=host.querySelector(".fl-total"),groups=packs(list);
    total.textContent=groups.length;
    total.title=localized(["Карточки","Cards","Картки"])+" · "+total.textContent;
    total.setAttribute("aria-label",total.title);
    const available=fx.filter(matches);
    const minimized=cats().filter(c=>TRAY?.has(c.id));
    const min=host.querySelector(".fl-minimized"),tags=host.querySelector(".fl-tags");
    if(!minimized.length&&panel==="tray")panel="";
    min.disabled=!minimized.length;
    min.querySelector("i").textContent=minimized.length;
    min.setAttribute("aria-expanded",panel==="tray");
    tags.setAttribute("aria-expanded",panel==="tags");
    tags.setAttribute("aria-pressed",!!kind);
    tags.firstChild.textContent=kind?catName(kind):localized(["Теги","Tags","Теги"]);
    host.querySelector(".fl-tag-list").hidden=panel!=="tags";
    if(panel==="tray"){
      const all=fx.filter(i=>!omitted.has(i.id));
      for(const {id} of minimized)tray.push({id,name:catName(id),ico:ICO[id]||ICO.all,n:packs(sectionItems(all,id)).length,
        go:()=>{TRAY.restore(id);resetView();build();revealSection(id)},drop:n=>dropTarget(n,id)});
    }
    for(const b of host.querySelectorAll(".fl-types [data-type]")){
      const id=b.dataset.type,n=packs(id?available.filter(i=>belongs(i,id)):available).length;
      b.querySelector("i").textContent=n;
      b.setAttribute("aria-pressed",id?id===kind:!filt&&panel!=="tray");
      b.hidden=!!id&&id!==kind&&!n;
    }
    if(filt){
      if(groups.length){
        const grid=el("div","fl-grid");
        if(kind==="elements")grouped(grid,groups,packCard);
        else groups.forEach(items=>grid.append(packCard(items)));
        body.append(grid);
      }
    }else cats().forEach(c=>{
      const its=packs(sectionItems(list,c.id)),open=expanded.has(c.id);
      if(!personal(c.id)&&!its.length&&!open&&!fx.some(i=>ST.move[i.id]&&naturalCat(i.id)===c.id))return;
      const ico=ICO[c.id]||ICO.all;
      if(TRAY?.has(c.id))return;
      const sec=el("section","fl-sec"+(open?" fl-full":"")),h=el("h3","fl-h"),ic=el("span","rf-ico");
      sec.dataset.section=c.id;ic.innerHTML=ico;
      h.draggable=true;
      ic.title=localized(["Перетащить раздел","Move section","Перетягнути розділ"]);
      h.ondragstart=e=>{
        if(h.querySelector("input")||e.target.closest("button")){e.preventDefault();return}
        hoverStop();dragId={section:c.id};e.dataTransfer.effectAllowed="move";
        e.dataTransfer.setData("text/plain",catName(c.id));sec.classList.add("drag");host.classList.add("dragging");
      };
      h.ondragend=endDrag;
      const hn=el("span","fl-hn",catName(c.id));hn.title=catName(c.id);
      const ren=()=>window.cvfxRename?.(hn,catName(c.id),v=>renameCat(c.id,v));
      h.append(ic,hn,el("i",null,its.length),hb("pen",t("Переименовать раздел"),ren));h.lastChild.classList.add("fl-pen");
      const label=open?localized(["Свернуть","Collapse","Згорнути"]):localized(["Развернуть","Expand","Розгорнути"]);
      const button=hb(open?"collapse":"max",label+" · "+catName(c.id),()=>toggleSection(sec),!open&&its.length>6?"+"+(its.length-6):null);
      button.classList.add("fl-expand");button.setAttribute("aria-expanded",open);h.append(button);
      if(personal(c.id)&&!Object.values(ST.move).includes(c.id)){
        h.append(hb("x",localized(["Удалить пустой раздел","Delete empty section","Видалити порожній розділ"]),()=>{
          delete ST.cats[c.id];ST.sections=ST.sections.filter(id=>id!==c.id);expanded.delete(c.id);save();build();
        }));
      }
      if(TRAY)h.append(hb("min",t("Свёрнуто")+" ↑",()=>{TRAY.min(c.id);panel="tray";build()}));
      sec.onclick=e=>{if(!e.target.closest("button,input,.fl-card")&&(!open||e.target!==g))toggleSection(sec)};
      const g=el("div","fl-grid"),arrived=its.find(pack=>pack.some(i=>moved.includes(i.id)));
      // Closed, Custom_VFX shows one effect from each of its first groups.
      const visible=open?its:c.id==="elements"?spread(its,6):its.slice(0,6);
      if(arrived&&!visible.includes(arrived))visible[5]=arrived;
      const make=pack=>{const tile=packCard(pack);if(pack===arrived)tile.classList.add("fl-arrived");return tile};
      if(open&&c.id==="elements")grouped(g,visible,make);
      else for(const pack of visible)g.append(make(pack));
      if(!its.length)g.append(el("p","fl-none",localized(["Перетащите эффекты сюда","Drop effects here","Перетягніть ефекти сюди"])));
      sec.classList.toggle("fl-tall",open&&its.length>12);
      if(open)g.addEventListener("scroll",()=>{if(g.contains(hc)||hoverVideo&&g.contains(hoverVideo)||picker&&g.contains(picker.tile))hoverStop()},{passive:true});
      sec.append(h,g);dropTarget(sec,c.id);body.append(sec);
    });
    for(const n of body.querySelectorAll(".fl-full")){
      const grid=n.querySelector(".fl-grid"),tile=grid.querySelector(".fl-arrived");
      grid.scrollTop=scroll.get(n.dataset.section)||0;
      if(tile&&grid.scrollHeight>grid.clientHeight)grid.scrollTop=tile.offsetTop-grid.clientHeight/2+tile.offsetHeight/2;
    }
    if(!body.children.length&&(filt||!minimized.length))body.append(UIX.notice(t("Ничего не найдено"),"clear",()=>{
      kind=q="";hiddenOnly=onlyFav=false;build();jump(0);
    }));
    if(tray.length)host.querySelector(".rf-bar").append(TRAY.bar(tray,t("Свёрнуто")));
  }
  function resetView(){panel=kind=q="";hiddenOnly=onlyFav=false}
  function revealSection(id){
    const node=[...host.querySelectorAll(".fl-sec")].find(s=>s.dataset.section===id);
    if(node)jump(host.scrollTop+node.getBoundingClientRect().top-host.querySelector(".rf-bar").getBoundingClientRect().bottom-10);
  }
  function newSection(){
    const id="user_"+Date.now().toString(36);
    ST.cats[id]=localized(["Новый раздел","New section","Новий розділ"]);
    ST.sections.unshift(id);save();resetView();build();jump(0);
    host.querySelector(".fl-sec .fl-pen")?.click();
  }
  function closePanel(){if(panel){panel="";draw()}}
  document.addEventListener("pointerdown",e=>{
    if(panel&&!host.hidden&&!e.target.closest("#fxlib .rf-bar")&&!e.target.closest(".fl-sec,.fl-card"))closePanel();
  });
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!host.hidden&&!PVW&&!e.defaultPrevented)closePanel()});
  function build(){if(!lib||!fx)return;const keep=host.scrollTop;host.textContent="";menuOff();
    const bar=el("div","rf-bar"),tools=el("div","rf-tools"),inp=el("input");
    inp.type="search";inp.value=q;inp.placeholder=BG.t("search");inp.setAttribute("aria-label",inp.placeholder);inp.oninput=()=>{q=inp.value;draw();jump(0)};
    tools.append(inp);
    const toggle=el("div","rf-chips fl-types");
    toggle.setAttribute("role","group");toggle.setAttribute("aria-label",t("Все типы"));
    const plus=el("button","fl-add");
    plus.innerHTML=I("<path d='M10 3v14M3 10h14'/>");
    plus.title=localized(["Добавить раздел","Add section","Додати розділ"]);plus.setAttribute("aria-label",plus.title);
    plus.onclick=newSection;toggle.append(plus);
    const options=el("div","rf-chips fl-types fl-tag-list");
    const minimized=el("button","fl-minimized",t("Свёрнуто")),tags=el("button","fl-tags",localized(["Теги","Tags","Теги"]));
    minimized.append(el("i"));
    for(const [button,key] of [[minimized,"tray"],[tags,"tags"]]){
      button.onclick=()=>{panel=panel===key?"":key;draw()};
      button.ondragenter=()=>{if(dragId?.ids&&panel!==key&&!button.disabled){panel=key;drawPanel(key)}};
    }
    // Do not replace the source node while the browser is dragging a card.
    function drawPanel(key){
      options.hidden=key!=="tags";tags.setAttribute("aria-expanded",!options.hidden);
      minimized.setAttribute("aria-expanded",key==="tray");
      bar.querySelector(".tr-tray")?.remove();
      if(key==="tray")bar.append(TRAY.bar(cats().filter(c=>TRAY.has(c.id)).map(({id})=>({
        id,name:catName(id),ico:ICO[id]||ICO.all,drop:n=>dropTarget(n,id),
        go:()=>{TRAY.restore(id);resetView();build();revealSection(id)}
      })),t("Свёрнуто")));
    }
    for(const [id] of [[""],...EffectTypes.types,...ST.sections.filter(personal).filter(id=>ST.cats[id]).map(id=>[id])]){
      const b=el("button",null,id?catName(id):BG.t("all"));
      const icon=el("span","fl-type-icon");icon.innerHTML=ICO[id]||ICO.all;b.prepend(icon);
      b.append(el("i"));b.type="button";b.dataset.type=id;
      if(id)dropTarget(b,id);
      b.onclick=()=>{panel="";if(!id){resetView();build()}else{kind=kind===id?"":id;draw()}jump(0)};
      (id?options:toggle).append(b);
    }
    const fav=el("button","fl-dl fl-fav","★ ");
    fav.title=UIX.t("fav");fav.setAttribute("aria-label",fav.title);
    fav.setAttribute("aria-pressed",onlyFav);fav.append(el("i",null,fx.filter(i=>favorites.has(i.id)).length));
    fav.onclick=()=>{onlyFav=!onlyFav;build();jump(0);host.querySelector(".fl-fav").focus()};
    tools.append(fav);
    if(omitted.size||hiddenOnly){
      const hidden=el("button","fl-dl fl-hidden");
      hidden.innerHTML=ICO.hidden;hidden.append(el("i",null,omitted.size));
      hidden.title=UIX.t("hidden");hidden.setAttribute("aria-label",hidden.title);
      hidden.setAttribute("aria-pressed",hiddenOnly);
      hidden.onclick=()=>{hiddenOnly=!hiddenOnly;onlyFav=false;q=kind="";build();jump(0)};
      tools.append(hidden);
    }
    const count=el("span","fl-total");count.setAttribute("aria-live","polite");
    tools.append(count);
    toggle.append(minimized,tags);bar.append(toggle,tools,options);host.append(bar,el("div","fl-body"));
    if(io)io.disconnect();io="IntersectionObserver" in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);const it=fx.find(i=>i.id===e.target.dataset.id);if(it)want(it)}}),{root:host,rootMargin:"200px"}):null;
    if(partial)bar.after(UIX.notice(BG.t("partial"),"retry",retry));
    draw();jump(keep);
    if(exampleLink&&!partial&&fx.length){
      const item=fx.find(i=>i.collection&&i.id===exampleLink);
      if(item){exampleLink=null;openPv(item)}
    }
    if(pending&&!partial){
      const it=fx.find(i=>i.bg?.id===pending);pending=null;
      if(it){openPv(it)}
      else{setAddress(null);toast(UIX.t("unknown"))}
    }
  }
  function getList(){const A=api();if(!A)return false;try{fx=BG.merge(A.list().filter(i=>i&&typeof i.id==="string"&&typeof i.name==="string"))}catch(e){return false}
    typeMap.clear();for(const it of fx)typeMap.set(it.id,EffectTypes.classify(it.id,it.bg));
    // Reserve catalog numbers even during a partial load. Personal imports follow the catalog.
    numbers=new Map(Object.entries(lib.numbers).filter(([,n])=>Number.isSafeInteger(n)&&n>0));
    let last=Math.max(0,...numbers.values());
    for(const it of fx)if(!numbers.has(it.id))numbers.set(it.id,++last);
    fx.sort((a,b)=>numbers.get(a.id)-numbers.get(b.id));
    return true}
  async function layout(){
    const d=await UIX.json("effects/library.json");
    if(!d?.cats?.length||!d.fx)throw Error("layout");
    const result={version:d.version,note:d.note,numbers:d.numbers||{},cats:d.cats.filter(c=>c&&c.id&&c.name),fx:d.fx||{},names:d.names||{}};
    try{await BG.load(result)}catch{partial=true}
    return result;
  }
  window.fxlibOpen=async function(){
    const n=++tries;
    if(!lib){
      host.replaceChildren(el("p","rf-empty",t("Ждём редактор…")));
      try{lib=await (loading??=layout())}
      catch{loading=null;host.replaceChildren(UIX.notice(t("Не удалось загрузить категории"),"retry",retry));return}
    }
    for(let k=0;k<100;k++){
      if(n!==tries||host.hidden)return;
      if(getList()){build();return}
      await sleep(180);
    }
    host.replaceChildren(UIX.notice(t("Редактор не ответил. Обновите страницу."),"retry",()=>{fe.src=fe.src;retry()}));
  };
})();

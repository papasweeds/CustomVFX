/* Effects library: every effect of the editor laid out by category, the way the references page lays out slots.
   Categories and which effect sits where come from effects/library.json. The list of effects, the posters and the previews
   come from the editor frame (window.CVFX_LIB in editor/js/lib-bridge.js), so an effect added to effects/manifest.json
   shows up here by itself. Posters are drawn once and kept in this browser (IndexedDB "cvfx-fxlib"); an effect plays only
   while the pointer is on it. A click opens the effect large over a dimmed page. What a person changes here (moves, names,
   own symbols, minimised panels) stays in that person's browser; «Скачать раскладку» gives it back as library.json. */
(function(){
  const host=document.getElementById("fxlib"),fe=document.getElementById("f-editor");if(!host||!fe)return;
  const BG=window.cvfxSources,UIX=window.cvfxUI;
  const hiddenKey="cvfx.fxlib.hidden.v1";
  let mode="grid",omitted=new Set(),numbers=new Map();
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
  let favorites=new Set(),onlyFav=false,compact=false,partial=false;
  function readFav(){
    try{
      const ids=JSON.parse(localStorage.getItem(favKey)||"[]");
      if(Array.isArray(ids))favorites=new Set(ids);
      compact=localStorage.getItem("cvfx.compact")==="1";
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
    if(d)u.searchParams.set("bg",d.id);else u.searchParams.delete("bg");
    history.replaceState(null,"",u);
  }
  function retry(){
    lib=loading=null;partial=false;window.fxlibOpen();
  }
  let exampleLink=new URLSearchParams(location.search).get("example");
  let source=new URLSearchParams(location.search).has("examples")?"examples":"",pending=new URLSearchParams(location.search).get("bg"),hoverVideo,loading,opening=false;
  const deepFx=new URLSearchParams(location.search).get("fx");
  if(!pending&&deepFx?.startsWith("s_bg_"))pending=deepFx.slice(5).replace(/_/g,"-");
  const useBg=it=>it.bg&&source!=="custom";
  window.fxlibLegacy=()=>{mode="grid";onlyFav=false;source="bg";full=null;q=kind="";pending=new URLSearchParams(location.search).get("bg")};
  window.fxlibClose=()=>{hoverStop();menuOff()};
  const PV="7";// bump to redraw every cached poster
  let lib=null,fx=null,kind="",q="",full=null,dragId=null,tries=0,hovering=null,hraf=0,ht0=0,menu=null,io=null,busy=false,lastScroll=0;
  const KEY="cvfx.fxlib.v1";let ST={move:{},names:{},cats:{}};const TRAY=window.cvfxTray?cvfxTray("fxlib"):null;
  try{const v=JSON.parse(localStorage.getItem(KEY)||"{}");for(const k of["move","names","cats"])if(v&&v[k]&&typeof v[k]==="object")ST[k]=v[k]}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){toast(UIX.t("failed"))}};
  // another open tab's renames and moves are taken over, so this tab never writes them away
  addEventListener("storage",e=>{if(e.key!==KEY||!e.newValue)return;try{const v=JSON.parse(e.newValue);for(const k of["move","names","cats"])ST[k]=v&&v[k]&&typeof v[k]==="object"&&!Array.isArray(v[k])?v[k]:{}}catch(x){return}
    if(lib&&fx&&!PVW&&!menu&&!dragId&&!host.querySelector(".fl-t input"))build()});
  const L=()=>{try{return JSON.parse(localStorage.getItem("cvfx.prefs.v1")||"{}").lang||"ru"}catch(e){return"ru"}};
  const TR={en:{"Не удалось открыть картинку":"Could not open the picture","Просмотр":"Preview","код":"code","Поиск по названию":"Search by name","Все типы":"All kinds","Наборные (JSON)":"Kit (JSON)","Встроенные":"Built-in","Ничего не найдено":"Nothing found","Скачать раскладку":"Download layout","Открыть в редакторе":"Open in the editor","Экспортировать":"Export","Добавить свой символ…":"Add own symbol…","Заменить свой символ…":"Replace own symbol…","Убрать свой символ":"Remove own symbol","Ждём редактор…":"Waiting for the editor…","Редактор не ответил. Обновите страницу.":"The editor did not answer. Reload the page.","Не удалось загрузить категории":"Could not load the categories","Прочее":"Other","На всю страницу":"Full page","Назад ко всем":"Back to all","свой символ":"own symbol","символ убран":"symbol removed","Переименовать":"Rename","Переименовать раздел":"Rename the section","Раздел":"Section","Закрыть":"Close","Предыдущий":"Previous","Следующий":"Next","Другие разделы":"Other sections","Свёрнуто":"Minimised","Имя эффекта":"Effect name"},
    uk:{"Не удалось открыть картинку":"Не вдалося відкрити картинку","Просмотр":"Перегляд","код":"код","Поиск по названию":"Пошук за назвою","Все типы":"Усі типи","Наборные (JSON)":"Наборні (JSON)","Встроенные":"Вбудовані","Ничего не найдено":"Нічого не знайдено","Скачать раскладку":"Завантажити розкладку","Открыть в редакторе":"Відкрити в редакторі","Экспортировать":"Експортувати","Добавить свой символ…":"Додати свій символ…","Заменить свой символ…":"Замінити свій символ…","Убрать свой символ":"Прибрати свій символ","Ждём редактор…":"Чекаємо на редактор…","Редактор не ответил. Обновите страницу.":"Редактор не відповів. Оновіть сторінку.","Не удалось загрузить категории":"Не вдалося завантажити категорії","Прочее":"Інше","На всю страницу":"На всю сторінку","Назад ко всем":"Назад до всіх","свой символ":"свій символ","символ убран":"символ прибрано","Переименовать":"Перейменувати","Переименовать раздел":"Перейменувати розділ","Раздел":"Розділ","Закрыть":"Закрити","Предыдущий":"Попередній","Следующий":"Наступний","Другие разделы":"Інші розділи","Свёрнуто":"Згорнуто","Имя эффекта":"Назва ефекту"}};
  const t=s=>{const d=TR[L()];return d&&d[s]||s},el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
  const KIND={spine:["Spine","sp"],json:["JSON","js"],code:["код","cd"]};
  const I=d=>"<svg viewBox='0 0 20 20' aria-hidden='true'>"+d+"</svg>";
  const ICO={all:I("<rect x='3.5' y='3.5' width='5.5' height='5.5' rx='1.5'/><rect x='11' y='3.5' width='5.5' height='5.5' rx='1.5'/><rect x='3.5' y='11' width='5.5' height='5.5' rx='1.5'/><rect x='11' y='11' width='5.5' height='5.5' rx='1.5'/>"),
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
  const cats=()=>{const c=lib.cats.some(c=>c.id==="other")?lib.cats:lib.cats.concat([{id:"other",name:t("Прочее"),group:""}]);return c.map(x=>ST.cats[x.id]?Object.assign({},x,{name:ST.cats[x.id]}):x)};
  const naturalCat=id=>{
    const item=source==="bg"&&fx.find(it=>it.id===id);
    return item?.bg?BG.category(item.bg):lib.fx[id];
  };
  const catOf=id=>{const c=ST.move[id]||naturalCat(id);return cats().some(x=>x.id===c)?c:"other"};
  const catName=id=>{const c=cats().find(x=>x.id===id);return c?(c.group?c.group+" · ":"")+c.name:id};
  const changed=()=>Object.keys(ST.move).length+Object.keys(ST.names).length+Object.keys(ST.cats).length>0;
  function renameFx(it,v){const base=(lib.names&&lib.names[it.id])||it.name;if(v===base)delete ST.names[it.id];else ST.names[it.id]=v;save();
    host.querySelectorAll(".fl-card").forEach(c=>{if(c.dataset.id===it.id&&!c.dataset.items){c.title=v;const n=c.querySelector(".fl-t");if(n&&!n.querySelector("input"))n.textContent=v}});if(PVW&&PVW.it===it)PVW.nm.value=v;dlBtn()}
  function renameCat(id,v){const base=(lib.cats.find(c=>c.id===id)||{}).name;if(!base||v===base)delete ST.cats[id];else ST.cats[id]=v;save();build()}
  // ---- posters: one at a time, pause during scrolling and the full-screen view
  const PIC={},queue=[];
  addEventListener("message",e=>{
    if(e.origin!==location.origin||e.data?.cvfx!=="coinMaterial")return;
    const it=fx?.find(i=>i.coin);if(!it)return;
    if(/^blob:/.test(PIC[it.id]||""))URL.revokeObjectURL(PIC[it.id]);
    delete PIC[it.id];want(it);
  });
  function want(it){if(PIC[it.id]||queue.some(x=>x.id===it.id))return;queue.push(it);pump()}
  async function pump(){if(busy)return;busy=true;
    try{while(queue.length){if(host.hidden){await sleep(400);continue}if(performance.now()-lastScroll<180||PVW){await sleep(150);continue}
      const it=queue.shift();if(PIC[it.id])continue;await syms();const key=pkey(it),hit=await DB.get("poster",it.id);
      if(!it.coin&&hit&&hit.blob&&hit.k===key){show(it.id,URL.createObjectURL(hit.blob));continue}
      if(it.sp&&!it.coin&&!SYMS[it.id]&&await spPoster(it))continue;
      const A=api();if(!A){queue.unshift(it);await sleep(500);continue}
      // a poster that could not be drawn is tried again later and never kept, so a card never stays blank for good
      let ok=false,symOk=true;try{await symReady(it.id)}catch(e){symOk=false}try{ok=await A.load(it.id)}catch(e){}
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
    const pic=a.querySelector(".fl-pic"),show=inline?null:magnifier(pic,true),px=inline?512:show?Math.min(640,Math.round(innerWidth*0.34*devicePixelRatio)):Math.min(280,Math.round(pic.clientWidth*(window.devicePixelRatio||1)))||160;if(hc.width!==px){hc.width=hc.height=px}ht0=performance.now();
    // Swap the poster only when a live frame is ready. Transparent pixels must reveal the tile.
    const loop=now=>{
      if(hovering!==my||tk!==htok)return;
      if(!pic.isConnected)return hoverStop();
      try{
        if(!A.frame(my,Math.max(0,now-ht0)/1000,hc))return hoverStop();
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
  function folderLabel(){
    const button=host.querySelector(".fl-folder");
    if(button)button.textContent=BG.count?BG.t("folder")+" · "+BG.count+"/"+BG.total:BG.t("connect");
  }
  async function connect(){
    if(!await BG.choose())return false;
    folderLabel();
    if(PVW&&useBg(PVW.it))sourcePanel(PVW.it);
    return true;
  }
  async function take(it,download,solo=false){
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
      if(solo){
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
      action(BG.t("zip"),()=>take(it,true));
    }else{
      connectButton=action(BG.t("connect"),()=>connect().catch(e=>report(e.message)));
      connectButton.title=BG.root;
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
    if(!href&&!BG.has(d))U.extra.append(el("div","fl-hint",UIX.t("preview")+" · "+BG.root));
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
    const meta=el("div","fl-dm"),cat=el("select"),kd=el("span","fl-dk"),cl=el("label","fl-dc");cl.append(el("span",null,t("Раздел")),cat);meta.append(cl,kd,hide);
    cat.onchange=()=>{if(PVW){move(PVW.it.id,cat.value);}};
    const act=el("div","fl-da"),b=(label,fn,cls)=>{const x=el("button",cls||"fl-dl",label);x.type="button";x.onclick=fn;act.appendChild(x);return x};
    b(t("Открыть в редакторе"),()=>{const it=PVW.it;dlg.close();go(it,null)},"fl-dl pri");b(t("Экспортировать"),()=>{const it=PVW.it;dlg.close();go(it,"exp")});
    const sb=b(t("Добавить свой символ…"),()=>pickSym(PVW.it)),rb=b(t("Убрать свой символ"),()=>setSym(PVW.it,null),"fl-dl fl-warn");
    const extra=el("div"),note=el("div","fl-note");note.setAttribute("role","status");
    const clips=el("div","fl-clips");clips.hidden=true;
    dlg.append(top,stage,clips,meta,act,extra,note);document.body.appendChild(dlg);
    dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});
    dlg.addEventListener("keydown",e=>{if(e.target.tagName==="INPUT"||e.target.tagName==="SELECT")return;if(e.key==="ArrowLeft"){e.preventDefault();step(-1)}else if(e.key==="ArrowRight"){e.preventDefault();step(1)}});
    dlg.addEventListener("close",()=>{if(dlg.open)return;const url=new URL(location.href);url.searchParams.delete("example");history.replaceState(null,"",url);setAddress(null);BG.stop(dlg._ui.video);dlg._ui.video=null;cancelAnimationFrame(praf);PVW=null;pump()});
    dlg._ui={clips,nm,num,hide,star,cv,cat,kd,sb,rb,pv,nx,x,stage,extra,act,note}}
  function order(){
    const list=fx.filter(shown);
    if(mode!=="sections"){
      if(mode==="alpha")list.sort((a,b)=>nameOf(a).localeCompare(nameOf(b),L(),{numeric:true,sensitivity:"base"}));
      return list;
    }
    return cats().filter(c=>!full||full===c.id).flatMap(c=>list.filter(i=>catOf(i.id)===c.id));
  }
  function step(d){if(!PVW)return;const o=order(),i=o.findIndex(x=>x.id===PVW.it.id);if(!o.length)return;openPv(o[(i+d+o.length)%o.length])}
  async function openPv(it,retrySource=false){hoverStop();menuOff();if(dlg&&dlg._lang!==L()&&!dlg.open){dlg.remove();dlg=null}if(!dlg)mkDlg();const U=dlg._ui;cancelAnimationFrame(praf);const me=PVW={it,nm:U.nm};
    updateHide(it);U.star.setAttribute("aria-pressed",favorites.has(it.id));U.nm.value=nameOf(it);U.cat.textContent="";cats().forEach(c=>{const o=el("option",null,catName(c.id));o.value=c.id;U.cat.appendChild(o)});U.cat.value=catOf(it.id);
    const K=KIND[it.kind]||KIND.code;U.kd.textContent=t(K[0]);U.kd.className="fl-dk "+K[1];U.sb.textContent=SYMS[it.id]?t("Заменить свой символ…"):t("Добавить свой символ…");U.rb.hidden=!SYMS[it.id];
    U.pv.hidden=U.nx.hidden=order().length<2;if(!dlg.open){dlg.showModal();U.x.focus()}else if(document.activeElement===U.nm)U.x.focus();
    U.act.querySelector(".fl-json")?.remove();U.clips.hidden=true;U.clips.replaceChildren();dlg.querySelector(".coin-tools")?.remove();
    U.sb.hidden=!!it.collection&&!it.face;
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
      U.kd.textContent="BoneGyre";sourcePanel(it);return;
    }
    const cv=U.cv,g=cv.getContext("2d"),px=Math.round(Math.min(560,cv.clientWidth||420)*Math.min(2,devicePixelRatio||1));if(cv.width!==px){cv.width=cv.height=px}g.clearRect(0,0,px,px);
    if(PIC[it.id]){const im=new Image();im.onload=()=>{if(PVW===me&&!me.live)g.drawImage(im,0,0,px,px)};im.src=PIC[it.id]}
    const A=api();try{
      if(!A)throw Error();
      await symReady(it.id).catch(()=>{});if(!await A.load(it.id,retrySource))throw Error();
    }catch(e){if(PVW===me)U.note.replaceChildren(UIX.notice(UIX.t("badMedia"),"retry",()=>openPv(it,true)));return}if(PVW!==me)return;me.live=true;cancelAnimationFrame(praf);let t0=performance.now();
    if(it.collection){
      const download=el("button","fl-dl fl-json","↓ Spine JSON + PNG");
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
      for(const clip of clips){
        const label=clip.label|| (clip.name.startsWith("idle")?["Покой","Idle","Спокій"]:
          it.keywords.includes("shot")?["Выстрел","Shot","Постріл"]:["Активация","Activate","Активація"]);
        const b=el("button","fl-dl",localized(label));b.type="button";b.title=clip.name;
        b.setAttribute("aria-pressed",clip.active);
        b.onclick=()=>{
          A.playClip(it.id,clip.name);t0=performance.now();
          for(const node of U.clips.children)if(node.title)node.setAttribute("aria-pressed",node===b);
        };
        U.clips.append(b);
      }
      U.clips.hidden=!clips.length;
      if(A.guide(it.id)!==undefined){
        const b=el("button","fl-dl",localized(["С фишкой","With chip","З фішкою"]));
        b.setAttribute("aria-pressed",A.guide(it.id));b.type="button";
        const updateGuide=()=>{
          b.setAttribute("aria-pressed",A.guide(it.id));
          U.note.textContent=A.guide(it.id)?localized(["Фишка только для просмотра · в Spine только вихрь","Preview chip · only the vortex exports to Spine","Фішка для перегляду · у Spine тільки вихор"]):"";
        };
        b.onclick=()=>{A.guide(it.id,!A.guide(it.id));updateGuide()};
        updateGuide();U.clips.append(b)
      }
      if(it.coin){
        A.materials(it.id,dlg);
        U.clips.after(dlg.querySelector(".coin-tools"));
      }
    }
    const loop=now=>{if(PVW!==me)return;try{A.frame(it.id,(now-t0)/1000,cv)}catch(e){return}praf=requestAnimationFrame(loop)};praf=requestAnimationFrame(loop)}
  // ---- right-click menu
  let mOpen=null,mAt={id:"",t:0};function menuOff(back){if(menu){menu.remove();menu=null;if(back&&mOpen&&document.body.contains(mOpen))mOpen.focus();mOpen=null}}
  addEventListener("pointerdown",e=>{if(menu&&!menu.contains(e.target))menuOff()},true);addEventListener("keydown",e=>{if(e.key==="Escape"&&menu)menuOff(true)});
  function openMenu(it,x,y){if(menu&&mAt.id===it.id&&performance.now()-mAt.t<700)return;const back=document.activeElement&&document.activeElement.closest&&document.activeElement.closest(".fl-card");menuOff();hoverStop();mAt={id:it.id,t:performance.now()};mOpen=back||[...host.querySelectorAll(".fl-card")].find(c=>c.dataset.id===it.id)||null;menu=el("div","fl-menu");menu.setAttribute("role","menu");menu.appendChild(el("div","fl-mh",nameOf(it)));
    const item=(label,fn,cls)=>{const b=el("button",cls||null,label);b.type="button";b.setAttribute("role","menuitem");b.onclick=()=>{menuOff();fn()};menu.appendChild(b)};
    if(useBg(it)){
      if(BG.has(it.bg)){
        item(BG.t("edit"),()=>take(it,false));item(BG.t("zip"),()=>take(it,true));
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
  function go(it,pane){const A=api();if(A)A.open(it.id,pane);const b=document.querySelector("nav [data-tab=editor]");if(b)b.click()}
  async function asRaster(f){try{(await createImageBitmap(f)).close();return f}catch(e){}
    const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();const w=im.naturalWidth||512,h=im.naturalHeight||512,k=Math.min(1024/Math.max(w,h),4),c=document.createElement("canvas");
      c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext("2d").drawImage(im,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,"image/png"))}catch(e){return null}finally{URL.revokeObjectURL(u)}}
  function pickSym(it){const f=el("input");f.type="file";f.accept="image/*";f.onchange=async()=>{const file=f.files[0];if(!file||!/^image\//.test(file.type))return;const b=await asRaster(file);if(b)setSym(it,b);else toast(t("Не удалось открыть картинку"))};f.click()}
  async function setSym(it,blob){await syms();if(blob){const at=Date.now();SYMS[it.id]={blob,at,applied:null};await DB.put("sym",{id:it.id,blob,at})}else{delete SYMS[it.id];await DB.del("sym",it.id);const A=api();if(A)try{await A.setSym(it.id,null)}catch(e){}}
    if(/^blob:/.test(PIC[it.id]||""))URL.revokeObjectURL(PIC[it.id]);delete PIC[it.id];host.querySelectorAll(".fl-card").forEach(c=>{if(c.dataset.id===it.id){const im=c.querySelector(".fl-pic img");if(im)im.remove();c.querySelector(".fl-pic").classList.add("ph");c.classList.toggle("own",!!blob)}});
    if(PVW&&PVW.it===it)openPv(it);want(it);toast("«"+nameOf(it)+"»: "+(blob?t("свой символ")+" ✓":t("символ убран")))}
  function longPress(a,fn){let tm=0;a.addEventListener("touchstart",e=>{const p=e.touches[0];tm=setTimeout(()=>{tm=-1;fn(p.clientX,p.clientY)},520)},{passive:true});a.addEventListener("touchend",e=>{if(tm===-1){e.preventDefault();tm=0}else{clearTimeout(tm);tm=0}});a.addEventListener("touchmove",()=>{if(tm>0){clearTimeout(tm);tm=0}},{passive:true})}
  // ---- cards and panels
  // Group only the filtered results. The editor, storage and large viewer work with real effect IDs.
  const families=[
    ["Огонь и вспышки","Fire & flashes","Вогонь і спалахи","toon toonIdle toonPerim toonIgnite toonBurst toonImplode blast"],
    ["Движение и 3D","Motion & 3D","Рух і 3D","tfDrop tfSide tfZoom tfFloat tfJelly tfFlipY tfFlipX tfTilt tfSpinIn tfPopOut"],
    ["Вихри","Vortices","Вихори","k_vortexArc k_vortexFire k_vortexWater k_vortexVolt"],
    ["Орбы","Orbs","Орби","k_orbPink k_orbWater k_orbBubble k_orbSwirl k_orbFire k_orbSlime k_orbWind"],
    ["Облака и всплески","Clouds & bursts","Хмари та сплески","k_crescentBubbles k_hitBigDust k_iceSummon"]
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
    if(mode==="alpha"){
      const label=pack=>pack.length>1?localized(familyOf.get(pack[0].id)):nameOf(pack[0]);
      out.sort((a,b)=>label(a).localeCompare(label(b),L(),{numeric:true,sensitivity:"base"}));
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
    a.onpointerleave=leavePicker;
    a.onclick=()=>choose(a,items,title,true);
    a.onkeydown=e=>{if(["Enter"," ","ArrowDown"].includes(e.key)){e.preventDefault();a.click()}};
    return a;
  }
  function card(it){const nm=nameOf(it),a=el("div","fl-card");a.tabIndex=0;a.setAttribute("role","button");a.draggable=true;a.setAttribute("aria-label",nm);a.dataset.id=it.id;if(SYMS[it.id])a.classList.add("own");
    const pic=el("div","fl-pic ph"),K=KIND[it.kind]||KIND.code;pic.appendChild(el("span","fl-tag "+K[1],t(K[0])));const tl=el("span","fl-t",nm);a.append(pic,tl);
    if(useBg(it)){
      const img=el("img");img.alt="";img.loading="lazy";img.decoding="async";img.draggable=false;
      img.onerror=()=>{img.alt=UIX.t("badMedia")};img.src=BG.media(it.bg,"jpg");pic.classList.remove("ph");pic.prepend(img);
      const tag=pic.querySelector(".fl-tag");tag.textContent="BG";tag.title="BoneGyre · Spine";
      if(!it.bg.old)pic.append(el("span","fl-new","NEW"));
    }else if(PIC[it.id])setPic(a,PIC[it.id]);else if(io)io.observe(a);else want(it);
    const star=el("button","fl-star","★");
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
    a.addEventListener("dragstart",e=>{if(a.querySelector(".fl-t input")){e.preventDefault();return} /* selecting text in the rename field is not a drag */hoverStop();dragId=it.id;e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",nm)}catch(x){}a.classList.add("drag");host.classList.add("dragging")});
    a.addEventListener("dragend",()=>{dragId=null;a.classList.remove("drag");host.classList.remove("dragging");host.querySelectorAll(".drop").forEach(n=>n.classList.remove("drop"))});return a}
  function move(id,to){const it=fx.find(i=>i.id===id);if(!it)return;const from=catOf(id);if(from===to)return;if(naturalCat(id)===to||(!naturalCat(id)&&to==="other"))delete ST.move[id];else ST.move[id]=to;save();toast("«"+nameOf(it)+"»: "+catName(from)+" → "+catName(to));build()}
  function dropTarget(node,cid){node.addEventListener("dragover",e=>{if(!dragId)return;e.preventDefault();e.dataTransfer.dropEffect="move";node.classList.add("drop")});node.addEventListener("dragleave",e=>{if(!node.contains(e.relatedTarget))node.classList.remove("drop")});
    node.addEventListener("drop",e=>{if(!dragId)return;e.preventDefault();node.classList.remove("drop");const id=dragId;dragId=null;move(id,cid)})}
  const hb=(ico,title,fn,txt)=>{const b=el("button","fl-hb");b.type="button";b.title=title;b.setAttribute("aria-label",title);b.innerHTML=ICO[ico];if(txt)b.append(el("span",null,txt));b.onclick=e=>{e.stopPropagation();fn()};return b};
  let backTop=0;function jump(y){host.style.scrollBehavior="auto";host.scrollTop=y;host.style.scrollBehavior=""}
  function expand(id){if(!full)backTop=host.scrollTop;full=id;if(TRAY)TRAY.restore(id);build();jump(0)}
  const norm=s=>s.toLowerCase().replace(/[-_—·]+/g," ").replace(/\s+/g," ").trim();
  // Mixed Latin and Cyrillic shortcuts are common in the editor names.
  const shortcut=v=>v.toLowerCase().replace(/[ -]/g,"").replace(/м/g,"m").replace(/а/g,"a").replace(/с/g,"c")
    .replace(/^в(?=\d)/,"b").replace(/в/g,"v").replace(/б/g,"b").replace(/г/g,"g").replace(/д/g,"d").replace(/е/g,"e");
  const shown=i=>{
    if(omitted.has(i.id)!==(mode==="hidden"))return false;
    if(onlyFav&&!favorites.has(i.id))return false;
    if(source==="examples"&&!i.collection||source==="custom"&&(i.collection||i.bg&&!i.variant)||source==="bg"&&!i.bg||kind&&i.kind!==kind)return false;
    if(!q.trim())return true;
    if(/^#\d+$/.test(q.trim()))return numbers.get(i.id)===Number(q.trim().slice(1));
    const key=shortcut(q.trim());
    if(/^(?:[macb]\d+|3d\d+|6[abvgde])$/.test(key))return shortcut(i.name.split(" · ")[0])===key;
    const d=i.bg,hay=norm([...(familyOf.get(i.id)?.slice(0,3)||[]),nameOf(i),i.name,i.id,i.keywords,i.collection,catName(catOf(i.id)),d&&"BoneGyre",d?.cat,d?.desc,d?.json,
      d?.events.join(" "),d?.anims.map(a=>a.name).join(" ")].join(" "));
    return norm(q).split(" ").every(part=>hay.includes(part));
  };
  function draw(){const body=host.querySelector(".fl-body");if(!body)return;body.textContent="";const old=host.querySelector(".tr-tray");if(old)old.remove();if(io)io.disconnect();hoverStop();
    const list=mode==="sections"?fx.filter(shown):order(),filt=!!(kind||q.trim()||onlyFav),tray=[];
    body.classList.toggle("fl-flat",mode!=="sections");
    body.classList.toggle("fl-results",mode!=="sections"||filt&&!full);
    const total=host.querySelector(".fl-total");
    const groups=mode==="sections"?null:packs(list);
    total.textContent=groups?groups.length:cats().reduce((sum,c)=>sum+(full&&full!==c.id?0:packs(list.filter(i=>catOf(i.id)===c.id)).length),0);
    total.title=localized(["Карточки","Cards","Картки"])+" · "+total.textContent;
    total.setAttribute("aria-label",total.title);
    host.classList.toggle("fl-examples",source==="examples");
    host.classList.toggle("fl-bg",source==="bg");
    if(full&&!cats().some(c=>c.id===full))full=null;body.classList.toggle("fl-one",!!full);
    if(mode!=="sections"){
      if(list.length){
        if(source==="examples"&&mode==="grid"){
          for(const name of new Set(list.map(i=>i.collection))){
            const grid=el("div","fl-grid"),section=el("section","fl-collection");
            section.append(el("h3",null,name),grid);
            for(const it of list)if(it.collection===name)grid.append(card(it));
            body.append(section);
          }
        }else{
          const grid=el("div","fl-grid");
          groups.forEach(items=>grid.append(packCard(items)));
          body.append(grid);
        }
      }
    }else cats().forEach(c=>{const its=packs(list.filter(i=>catOf(i.id)===c.id));if(!its.length&&c.id!==full)return;
      const ico=ICO[c.id]||ICO.all;
      if(full?c.id!==full:(TRAY&&TRAY.has(c.id)&&!filt)){tray.push({id:c.id,name:catName(c.id),ico,n:its.length,title:full?t("На всю страницу"):null,go:()=>{if(full)expand(c.id);else{TRAY.restore(c.id);build()}},drop:n=>dropTarget(n,c.id)});return}
      const sec=el("section","fl-sec"+(full?" fl-full":"")),h=el("h3","fl-h"),ic=el("span","rf-ico");ic.innerHTML=ico;
      const hn=el("span","fl-hn",catName(c.id));hn.title=catName(c.id)+" · "+t("Переименовать раздел");const ren=()=>{if(window.cvfxRename)cvfxRename(hn,(cats().find(x=>x.id===c.id)||{}).name||"",v=>renameCat(c.id,v))};hn.ondblclick=ren;
      h.append(ic,hn,el("i",null,its.length),hb("pen",t("Переименовать раздел"),ren));h.lastChild.classList.add("fl-pen");
      if(full)h.appendChild(hb("back",t("Назад ко всем"),()=>{full=null;build();jump(backTop)},t("Назад ко всем")));
      else{h.appendChild(hb("max",t("На всю страницу"),()=>expand(c.id),its.length>6&&!filt?UIX.t("more")+" "+(its.length-6):null));if(TRAY)h.appendChild(hb("min",TRAY.title(),()=>{TRAY.min(c.id);build()}))}
      const g=el("div","fl-grid");(full||filt?its:its.slice(0,6)).forEach(i=>g.appendChild(packCard(i)));if(!its.length)g.appendChild(el("p","fl-none","—"));
      sec.append(h,g);dropTarget(sec,c.id);body.appendChild(sec)});
    if(!body.children.length&&!tray.length)body.append(UIX.notice(t("Ничего не найдено"),"clear",()=>{
      source=kind=q="";mode="grid";onlyFav=false;full=null;build();jump(0);
    }));
    if(TRAY){const tr=TRAY.bar(tray,full?t("Другие разделы"):t("Свёрнуто"));if(tr)host.appendChild(tr);host.classList.toggle("has-tray",!!tr)}}
  let dlEl=null;function dlBtn(){if(dlEl)dlEl.hidden=!changed()}
  function build(){if(!lib||!fx)return;const keep=full?0:host.scrollTop;host.textContent="";menuOff();
    const bar=el("div","rf-bar"),tools=el("div","rf-tools"),inp=el("input");
    inp.type="search";inp.value=q;inp.placeholder=BG.t("search");inp.setAttribute("aria-label",inp.placeholder);inp.oninput=()=>{q=inp.value;full=null;draw();jump(0)};
    const sel=el("select");sel.setAttribute("aria-label",t("Все типы"));[["",t("Все типы")],["spine","Spine"],["json",t("Наборные (JSON)")],["code",t("Встроенные")]].forEach(([v,l])=>{const o=el("option",null,l);o.value=v;sel.appendChild(o)});sel.value=kind;sel.onchange=()=>{kind=sel.value;full=null;draw();jump(0)};
    dlEl=el("button","fl-dl",t("Скачать раскладку"));dlEl.type="button";dlEl.onclick=download;tools.append(inp,sel,dlEl);dlBtn();
    const toggle=el("div","rf-chips fl-sources");
    const examples=fx.filter(i=>i.collection);
    if(!examples.length&&source==="examples")source="";
    const choices=[["",BG.t("all"),fx.length],["custom","CustomVFX",fx.filter(i=>!i.collection&&(!i.bg||i.variant)).length]];
    if(examples.length)choices.push(["examples",localized(["Примеры","Examples","Приклади"]),examples.length]);
    if(BG.total)choices.push(["bg","BoneGyre",BG.total]);
    for(const [id,label,count] of choices){
      const b=el("button",null,label);b.append(el("i",null,count));b.type="button";b.setAttribute("aria-pressed",source===id);
      b.dataset.source=id;
      b.onclick=()=>{
        const u=new URL(location.href);
        if(id==="examples"){u.searchParams.set("examples","1");q="";onlyFav=false;mode="grid"}
        else u.searchParams.delete("examples");
        history.replaceState(null,"",u);source=id;full=null;kind="";build();jump(0);host.querySelector(".fl-sources [aria-pressed=true]").focus()};
      toggle.append(b);
    }
    const folder=el("button","fl-dl fl-folder");folder.title=BG.root+" · "+BG.t("local");
    folder.onclick=()=>connect().catch(e=>toast(e.message));
    const fav=el("button","fl-dl fl-fav","★ ");
    fav.title=UIX.t("fav");fav.setAttribute("aria-label",fav.title);
    fav.setAttribute("aria-pressed",onlyFav);fav.append(el("i",null,fx.filter(i=>favorites.has(i.id)).length));
    fav.onclick=()=>{onlyFav=!onlyFav;full=null;build();jump(0);host.querySelector(".fl-fav").focus()};
    const density=el("button","fl-dl fl-density");
    density.innerHTML=ICO.all;density.title=UIX.t("compact");density.setAttribute("aria-label",density.title);
    const setDensity=()=>{host.classList.toggle("fl-compact",compact);density.setAttribute("aria-pressed",compact)};
    density.onclick=()=>{compact=!compact;setDensity();try{localStorage.setItem("cvfx.compact",compact?"1":"0")}catch{}};
    setDensity();
    tools.append(fav,density);
    if(BG.total||examples.length)tools.prepend(toggle);
    if(BG.total)tools.append(folder)
    tools.append(UIX.exchange("fxlib",KEY,()=>({state:ST,items:fx,cats:cats()}),next=>{ST=next;build()}));
    const view=el("select","fl-view");
    view.setAttribute("aria-label",UIX.t("view"));
    for(const id of ["grid","alpha","sections","hidden"]){
      const o=el("option",null,UIX.t(id)+(id==="hidden"?" · "+fx.filter(i=>omitted.has(i.id)).length:""));
      o.value=id;view.append(o);
    }
    view.value=mode;
    view.onchange=()=>{
      const reset=view.value==="hidden"||mode==="hidden";
      if(reset){source=q=kind="";onlyFav=false}
      mode=view.value;full=null;build();jump(0);
    };
    const count=el("span","fl-total");count.setAttribute("aria-live","polite");
    const sort=el("div","fl-sort");sort.append(view,count);
    tools.insertBefore(sort,sel);
    bar.append(tools);host.append(bar,el("div","fl-body"));
    if(io)io.disconnect();io="IntersectionObserver" in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);const it=fx.find(i=>i.id===e.target.dataset.id);if(it)want(it)}}),{root:host,rootMargin:"200px"}):null;
    if(partial)bar.after(UIX.notice(BG.t("partial"),"retry",retry));
    draw();folderLabel();jump(keep);
    if(exampleLink&&!partial&&fx.length){
      const item=fx.find(i=>i.collection&&i.id===exampleLink);
      if(item){exampleLink=null;openPv(item)}
    }
    if(pending&&!partial){
      const it=fx.find(i=>i.bg?.id===pending);pending=null;
      if(it){if(source==="custom"||source==="examples"){source="";build()}openPv(it)}
      else{setAddress(null);toast(UIX.t("unknown"))}
    }
  }
  function download(){const names=Object.assign({},lib.names||{},ST.names);const out={version:lib.version||1,note:lib.note,numbers:lib.numbers,cats:cats().map(c=>({id:c.id,name:c.name,group:c.group||""})),fx:Object.assign({},lib.fx,ST.move)};if(Object.keys(names).length)out.names=names;
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:"application/json"}));a.download="library.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
  function getList(){const A=api();if(!A)return false;try{fx=BG.merge(A.list().filter(i=>i&&typeof i.id==="string"&&typeof i.name==="string"))}catch(e){return false}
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
    try{await BG.load(result)}catch{partial=true;source=""}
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

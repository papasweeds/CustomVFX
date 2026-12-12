/* Effects library: every effect of the editor laid out by category, the way the references page lays out slots.
   Categories and which effect sits where come from effects/library.json. The list of effects, the posters and the hover
   preview come from the editor frame (window.CVFX_LIB in editor/js/lib-bridge.js), so an effect added to effects/manifest.json
   shows up here by itself. Posters are drawn once and kept in this browser (IndexedDB "cvfx-fxlib"); an effect plays only
   while the pointer is on it. What a person changes here (moves, folded panels, own symbols) stays in that person's browser. */
(function(){
  const host=document.getElementById("fxlib"),fe=document.getElementById("f-editor");if(!host||!fe)return;
  const PV="2";// bump to redraw every cached poster
  let lib=null,fx=null,kind="",q="",full=null,dragId=null,tries=0,hovering=null,hraf=0,ht0=0,menu=null,io=null,busy=false,lastScroll=0;
  const KEY="cvfx.fxlib.v1";let ST={move:{},fold:[]};
  try{const v=JSON.parse(localStorage.getItem(KEY)||"{}");if(v&&v.move&&typeof v.move==="object")ST.move=v.move;if(v&&Array.isArray(v.fold))ST.fold=v.fold.filter(x=>typeof x==="string")}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};
  const L=()=>{try{return JSON.parse(localStorage.getItem("cvfx.prefs.v1")||"{}").lang||"ru"}catch(e){return"ru"}};
  const TR={en:{"Поиск по названию":"Search by name","Все типы":"All kinds","Наборные (JSON)":"Kit (JSON)","Встроенные":"Built-in","Ничего не найдено":"Nothing found","Скачать раскладку":"Download layout","Открыть в редакторе":"Open in the editor","Экспортировать":"Export","Добавить свой символ…":"Add own symbol…","Заменить свой символ…":"Replace own symbol…","Убрать свой символ":"Remove own symbol","Ждём редактор…":"Waiting for the editor…","Редактор не ответил. Обновите страницу.":"The editor did not answer. Reload the page.","Не удалось загрузить категории":"Could not load the categories","Прочее":"Other","На всю страницу":"Full page","Свернуть в полоску":"Fold into the strip","Развернуть":"Unfold","Назад ко всем":"Back to all","свой символ":"own symbol","символ убран":"symbol removed"},
    uk:{"Поиск по названию":"Пошук за назвою","Все типы":"Усі типи","Наборные (JSON)":"Наборні (JSON)","Встроенные":"Вбудовані","Ничего не найдено":"Нічого не знайдено","Скачать раскладку":"Завантажити розкладку","Открыть в редакторе":"Відкрити в редакторі","Экспортировать":"Експортувати","Добавить свой символ…":"Додати свій символ…","Заменить свой символ…":"Замінити свій символ…","Убрать свой символ":"Прибрати свій символ","Ждём редактор…":"Чекаємо на редактор…","Редактор не ответил. Обновите страницу.":"Редактор не відповів. Оновіть сторінку.","Не удалось загрузить категории":"Не вдалося завантажити категорії","Прочее":"Інше","На всю страницу":"На всю сторінку","Свернуть в полоску":"Згорнути в смужку","Развернуть":"Розгорнути","Назад ко всем":"Назад до всіх","свой символ":"свій символ","символ убран":"символ прибрано"}};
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
    min:I("<path d='M5 10h10'/>"),
    unfold:I("<path d='M6 8l4 4 4-4'/>"),
    back:I("<path d='M12 4.5 6.5 10l5.5 5.5'/>")};
  const api=()=>{try{return fe.contentWindow&&fe.contentWindow.CVFX_LIB||null}catch(e){return null}};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  function toast(msg){let b=document.getElementById("rfToast");if(!b){b=el("div");b.id="rfToast";b.setAttribute("role","status");document.body.appendChild(b)}b.textContent=msg;b.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>b.classList.remove("on"),3200)}
  // ---- storage: drawn posters and own symbols
  const DB={open(){return this.p||(this.p=new Promise((res,rej)=>{const r=indexedDB.open("cvfx-fxlib",1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore("poster",{keyPath:"id"});d.createObjectStore("sym",{keyPath:"id"})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
    async run(st,mode,fn){const db=await this.open();return new Promise((res,rej)=>{const tx=db.transaction(st,mode),rq=fn(tx.objectStore(st));tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=()=>rej(tx.error)})},
    get(st,id){return this.run(st,"readonly",s=>s.get(id)).catch(()=>null)},put(st,o){return this.run(st,"readwrite",s=>s.put(o)).catch(()=>null)},del(st,id){return this.run(st,"readwrite",s=>s.delete(id)).catch(()=>null)},
    all(st){return this.run(st,"readonly",s=>s.getAll()).catch(()=>[])}};
  const SYMS={};let symsP=null;// id -> {blob,at,applied}; given to the editor the first time the effect is drawn
  const syms=()=>symsP||(symsP=DB.all("sym").then(a=>{(a||[]).forEach(o=>{if(o&&o.id&&o.blob)SYMS[o.id]={blob:o.blob,at:o.at||0,applied:false}})}));
  async function symReady(id){await syms();const s=SYMS[id],A=api();if(s&&!s.applied&&A){try{await A.setSym(id,s.blob)}catch(e){}s.applied=true}}
  const pkey=it=>it.id+"|"+PV+"|"+it.name+"|"+(SYMS[it.id]?SYMS[it.id].at:0);
  // ---- categories
  const cats=()=>lib.cats.some(c=>c.id==="other")?lib.cats:lib.cats.concat([{id:"other",name:t("Прочее"),group:""}]);
  const catOf=id=>{const c=ST.move[id]||lib.fx[id];return cats().some(x=>x.id===c)?c:"other"};
  const catName=id=>{const c=cats().find(x=>x.id===id);return c?(c.group?c.group+" · ":"")+c.name:id};
  // ---- posters: one at a time, never while the page is being scrolled or an effect is playing under the pointer
  const PIC={},queue=[];
  function want(it){if(PIC[it.id]||queue.some(x=>x.id===it.id))return;queue.push(it);pump()}
  async function pump(){if(busy)return;busy=true;
    try{while(queue.length){if(host.hidden){await sleep(400);continue}if(performance.now()-lastScroll<260||hovering){await sleep(120);continue}
      const it=queue.shift();if(PIC[it.id])continue;await syms();const key=pkey(it),hit=await DB.get("poster",key);
      if(hit&&hit.blob){show(it.id,URL.createObjectURL(hit.blob));continue}
      if(it.sp&&!SYMS[it.id]&&await spPoster(it))continue;
      const A=api();if(!A){queue.unshift(it);await sleep(500);continue}
      try{await symReady(it.id);await A.load(it.id)}catch(e){continue}
      const c=document.createElement("canvas");c.width=c.height=200;
      try{A.frame(it.id,0,c,it.poster||0.5)}catch(e){continue}
      const blob=await new Promise(r=>c.toBlob(r,"image/webp",0.85));if(blob){DB.put("poster",{id:key,blob});show(it.id,URL.createObjectURL(blob))}
      await sleep(40)}}finally{busy=false}}
  function spPoster(it){return new Promise(res=>{const im=new Image();im.onload=()=>{show(it.id,im.src);res(true)};im.onerror=()=>res(false);im.src="effects/spine/"+encodeURIComponent(it.sp)+"/poster.png"})}
  function show(id,url){PIC[id]=url;host.querySelectorAll(".fl-card").forEach(c=>{if(c.dataset.id===id)setPic(c,url)})}
  function setPic(a,url){const pic=a.querySelector(".fl-pic");let im=pic.querySelector("img");if(!im){im=new Image();im.alt="";im.draggable=false;im.decoding="async";pic.prepend(im)}im.src=url;pic.classList.remove("ph")}
  // ---- hover: the effect plays in one shared canvas laid over the card under the pointer
  const hc=document.createElement("canvas");hc.className="fl-live";
  async function hoverStart(a,it){hoverStop();const A=api();if(!A)return;hovering=it.id;const my=it.id;
    try{await symReady(my);await A.load(my)}catch(e){return}if(hovering!==my)return;
    const pic=a.querySelector(".fl-pic"),px=Math.min(280,Math.round(pic.clientWidth*(window.devicePixelRatio||1)))||160;if(hc.width!==px){hc.width=hc.height=px}pic.appendChild(hc);ht0=performance.now();
    const loop=now=>{if(hovering!==my)return;try{A.frame(my,(now-ht0)/1000,hc)}catch(e){return hoverStop()}hraf=requestAnimationFrame(loop)};hraf=requestAnimationFrame(loop)}
  function hoverStop(){hovering=null;cancelAnimationFrame(hraf);if(hc.parentNode)hc.remove()}
  host.addEventListener("scroll",()=>{lastScroll=performance.now();hoverStop();menuOff()},{passive:true});
  // ---- right-click menu
  function menuOff(){if(menu){menu.remove();menu=null}}
  addEventListener("pointerdown",e=>{if(menu&&!menu.contains(e.target))menuOff()},true);addEventListener("keydown",e=>{if(e.key==="Escape")menuOff()});
  function openMenu(it,x,y){menuOff();hoverStop();menu=el("div","fl-menu");menu.setAttribute("role","menu");menu.appendChild(el("div","fl-mh",it.name));
    const item=(label,fn,cls)=>{const b=el("button",cls||null,label);b.type="button";b.setAttribute("role","menuitem");b.onclick=()=>{menuOff();fn()};menu.appendChild(b)};
    item(t("Открыть в редакторе"),()=>go(it,null));item(t("Экспортировать"),()=>go(it,"exp"));
    item(SYMS[it.id]?t("Заменить свой символ…"):t("Добавить свой символ…"),()=>pickSym(it));
    if(SYMS[it.id])item(t("Убрать свой символ"),()=>setSym(it,null),"fl-warn");
    document.body.appendChild(menu);const r=menu.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(x,innerWidth-r.width-8))+"px";menu.style.top=Math.max(8,Math.min(y,innerHeight-r.height-8))+"px";menu.querySelector("button").focus()}
  function go(it,pane){const A=api();if(A)A.open(it.id,pane);const b=document.querySelector("nav [data-tab=editor]");if(b)b.click()}
  function pickSym(it){const f=el("input");f.type="file";f.accept="image/*";f.onchange=()=>{const file=f.files[0];if(file&&/^image\//.test(file.type))setSym(it,file)};f.click()}
  async function setSym(it,blob){await syms();if(blob){const at=Date.now();SYMS[it.id]={blob,at,applied:false};await DB.put("sym",{id:it.id,blob,at})}else{delete SYMS[it.id];await DB.del("sym",it.id);const A=api();if(A)try{await A.setSym(it.id,null)}catch(e){}}
    delete PIC[it.id];host.querySelectorAll(".fl-card").forEach(c=>{if(c.dataset.id===it.id){const im=c.querySelector(".fl-pic img");if(im)im.remove();c.querySelector(".fl-pic").classList.add("ph");c.classList.toggle("own",!!blob)}});
    want(it);toast("«"+it.name+"»: "+(blob?t("свой символ")+" ✓":t("символ убран")))}
  function longPress(a,fn){let tm=0;a.addEventListener("touchstart",e=>{const p=e.touches[0];tm=setTimeout(()=>{tm=-1;fn(p.clientX,p.clientY)},520)},{passive:true});a.addEventListener("touchend",e=>{if(tm===-1){e.preventDefault();tm=0}else{clearTimeout(tm);tm=0}});a.addEventListener("touchmove",()=>{if(tm>0){clearTimeout(tm);tm=0}},{passive:true})}
  // ---- cards and panels
  function card(it){const a=el("div","fl-card");a.tabIndex=0;a.setAttribute("role","button");a.draggable=true;a.title=it.name;a.dataset.id=it.id;if(SYMS[it.id])a.classList.add("own");
    const pic=el("div","fl-pic ph"),K=KIND[it.kind]||KIND.code;pic.appendChild(el("span","fl-tag "+K[1],K[0]));a.append(pic,el("span","fl-t",it.name));
    if(PIC[it.id])setPic(a,PIC[it.id]);else if(io)io.observe(a);else want(it);
    a.onclick=()=>go(it,null);a.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();go(it,null)}else if(e.key==="ContextMenu"||(e.shiftKey&&e.key==="F10")){e.preventDefault();const r=a.getBoundingClientRect();openMenu(it,r.left+20,r.top+20)}};
    a.oncontextmenu=e=>{e.preventDefault();openMenu(it,e.clientX,e.clientY)};longPress(a,(x,y)=>openMenu(it,x,y));
    a.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"&&!dragId&&!menu)hoverStart(a,it)});a.addEventListener("pointerleave",()=>{if(hovering===it.id)hoverStop()});
    a.addEventListener("dragstart",e=>{hoverStop();dragId=it.id;e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",it.name)}catch(x){}a.classList.add("drag");host.classList.add("dragging")});
    a.addEventListener("dragend",()=>{dragId=null;a.classList.remove("drag");host.classList.remove("dragging");host.querySelectorAll(".drop").forEach(n=>n.classList.remove("drop"))});return a}
  function move(id,to){const it=fx.find(i=>i.id===id);if(!it)return;const from=catOf(id);if(from===to)return;if(lib.fx[id]===to||(!lib.fx[id]&&to==="other"))delete ST.move[id];else ST.move[id]=to;save();toast("«"+it.name+"»: "+catName(from)+" → "+catName(to));build()}
  function dropTarget(node,cid){node.addEventListener("dragover",e=>{if(!dragId)return;e.preventDefault();e.dataTransfer.dropEffect="move";node.classList.add("drop")});node.addEventListener("dragleave",e=>{if(!node.contains(e.relatedTarget))node.classList.remove("drop")});
    node.addEventListener("drop",e=>{e.preventDefault();node.classList.remove("drop");const id=dragId;dragId=null;if(id)move(id,cid)})}
  const hb=(ico,title,fn,txt)=>{const b=el("button","fl-hb");b.type="button";b.title=title;b.setAttribute("aria-label",title);b.innerHTML=ICO[ico];if(txt)b.append(el("span",null,txt));b.onclick=e=>{e.stopPropagation();fn()};return b};
  function fold(id,on){ST.fold=ST.fold.filter(x=>x!==id);if(on)ST.fold.push(id);save();build()}
  function expand(id){full=id;ST.fold=ST.fold.filter(x=>x!==id);save();build();host.scrollTop=0}
  const shown=i=>{const s=q.trim().toLowerCase();return(!kind||i.kind===kind)&&(!s||(i.name+" "+i.id).toLowerCase().includes(s))};
  function draw(){const body=host.querySelector(".fl-body"),dock=host.querySelector(".fl-dock");if(!body)return;body.textContent="";dock.textContent="";if(io)io.disconnect();hoverStop();
    const list=fx.filter(shown),filt=kind||q.trim();
    if(full&&!cats().some(c=>c.id===full))full=null;
    cats().forEach(c=>{const its=list.filter(i=>catOf(i.id)===c.id);if(!its.length&&filt&&c.id!==full)return;
      const folded=full?c.id!==full:ST.fold.includes(c.id);
      if(folded){const s=el("div","fl-strip"),ic=el("span","fl-sico"),nm=el("button","fl-sname");ic.innerHTML=ICO[c.id]||ICO.all;nm.type="button";nm.append(ic,el("span",null,catName(c.id)),el("i",null,its.length));
        const open=()=>full?expand(c.id):fold(c.id,false);nm.onclick=open;s.append(nm,hb(full?"max":"unfold",full?t("На всю страницу"):t("Развернуть"),open));dropTarget(s,c.id);dock.appendChild(s);return}
      const sec=el("section","fl-sec"+(full?" fl-full":"")),h=el("h3","fl-h"),ic=el("span","rf-ico");ic.innerHTML=ICO[c.id]||ICO.all;
      h.append(ic,el("span","fl-hn",catName(c.id)),el("i",null,its.length));
      if(full)h.appendChild(hb("back",t("Назад ко всем"),()=>{full=null;build()},t("Назад ко всем")));
      else{h.appendChild(hb("max",t("На всю страницу"),()=>expand(c.id),its.length>6?"+"+(its.length-6):null));h.appendChild(hb("min",t("Свернуть в полоску"),()=>fold(c.id,true)))}
      const g=el("div","fl-grid");(full?its:its.slice(0,6)).forEach(i=>g.appendChild(card(i)));if(!its.length)g.appendChild(el("p","fl-none","—"));
      sec.append(h,g);dropTarget(sec,c.id);body.appendChild(sec)});
    dock.hidden=!dock.children.length;if(!body.children.length)body.appendChild(el("p","rf-empty",t("Ничего не найдено")))}
  function build(){if(!lib||!fx)return;const keep=full?0:host.scrollTop;host.textContent="";menuOff();
    const bar=el("div","rf-bar"),tools=el("div","rf-tools"),inp=el("input");
    inp.type="search";inp.value=q;inp.placeholder=t("Поиск по названию");inp.setAttribute("aria-label",inp.placeholder);inp.oninput=()=>{q=inp.value;draw()};
    const sel=el("select");sel.setAttribute("aria-label",t("Все типы"));[["",t("Все типы")],["spine","Spine"],["json",t("Наборные (JSON)")],["code",t("Встроенные")]].forEach(([v,l])=>{const o=el("option",null,l);o.value=v;sel.appendChild(o)});sel.value=kind;sel.onchange=()=>{kind=sel.value;draw()};
    tools.append(inp,sel);if(Object.keys(ST.move).length){const dl=el("button","fl-dl",t("Скачать раскладку"));dl.type="button";dl.onclick=download;tools.appendChild(dl)}
    const dock=el("div","fl-dock");bar.append(tools,dock);host.append(bar,el("div","fl-body"+(full?" fl-one":"")));
    io="IntersectionObserver" in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);const it=fx.find(i=>i.id===e.target.dataset.id);if(it)want(it)}}),{root:host,rootMargin:"200px"}):null;
    draw();host.scrollTop=keep}
  function download(){const out={version:lib.version||1,note:lib.note,cats:lib.cats,fx:Object.assign({},lib.fx,ST.move)};const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:"application/json"}));a.download="library.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
  function getList(){const A=api();if(!A)return false;try{fx=A.list().filter(i=>i&&typeof i.id==="string"&&typeof i.name==="string")}catch(e){return false}return true}
  addEventListener("message",e=>{if(e.origin!==location.origin||e.source!==fe.contentWindow||!e.data||e.data.cvfx!=="libReady")return;if(!fx&&getList()&&lib&&!host.hidden)build()});
  window.fxlibOpen=function(){if(lib&&(fx||getList())){build();return}host.textContent="";host.appendChild(el("p","rf-empty",t("Ждём редактор…")));
    if(!lib)fetch("effects/library.json?v="+Date.now()).then(r=>r.json()).then(d=>{lib={version:d.version,note:d.note,cats:Array.isArray(d.cats)?d.cats.filter(c=>c&&c.id&&c.name):[],fx:d.fx&&typeof d.fx==="object"?d.fx:{}};if(fx||getList())build()}).catch(()=>{host.textContent="";host.appendChild(el("p","rf-empty",t("Не удалось загрузить категории")))});
    const n=++tries,poll=k=>{if(n!==tries||host.hidden)return;if(fx||getList()){if(lib)build();return}if(k>60){const p=host.querySelector(".rf-empty");if(p)p.textContent=t("Редактор не ответил. Обновите страницу.");return}setTimeout(()=>poll(k+1),300)};poll(0)};
})();

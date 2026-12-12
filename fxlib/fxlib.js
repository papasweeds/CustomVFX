/* Effects library: the editor's effects laid out by category, the way the references page lays out slots.
   Categories and which effect sits where come from effects/library.json. The list of effects and their previews come
   from the editor frame (editor/js/lib-bridge.js), so a new effect added to effects/manifest.json shows up here by itself.
   What a person moves by dragging is kept in that person's browser (localStorage "cvfx.fxlib.v1") and can be downloaded as library.json. */
(function(){
  const host=document.getElementById("fxlib"),fe=document.getElementById("f-editor");if(!host||!fe)return;
  const O=location.origin;let lib=null,fx=null,cat="all",kind="",q="",dragId=null,asked=0;
  const KEY="cvfx.fxlib.v1";let ST={move:{}};try{const v=JSON.parse(localStorage.getItem(KEY)||"{}");if(v&&v.move&&typeof v.move==="object")ST.move=v.move}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};
  const L=()=>{try{return JSON.parse(localStorage.getItem("cvfx.prefs.v1")||"{}").lang||"ru"}catch(e){return"ru"}};
  const TR={en:{"Поиск по названию":"Search by name","Все типы":"All kinds","Spine":"Spine","Наборные (JSON)":"Kit (JSON)","Встроенные":"Built-in","Все":"All","Стихии":"Elements","Ничего не найдено":"Nothing found","Скачать раскладку":"Download layout","Открыть в редакторе":"Open in the editor","Ждём редактор…":"Waiting for the editor…","Редактор не ответил. Обновите страницу.":"The editor did not answer. Reload the page.","Не удалось загрузить категории":"Could not load the categories","превью готовится":"preview is coming","Прочее":"Other"},
    uk:{"Поиск по названию":"Пошук за назвою","Все типы":"Усі типи","Наборные (JSON)":"Наборні (JSON)","Встроенные":"Вбудовані","Все":"Усі","Стихии":"Стихії","Ничего не найдено":"Нічого не знайдено","Скачать раскладку":"Завантажити розкладку","Открыть в редакторе":"Відкрити в редакторі","Ждём редактор…":"Чекаємо на редактор…","Не удалось загрузить категории":"Не вдалося завантажити категорії","превью готовится":"прев'ю готується","Прочее":"Інше"}};
  const t=s=>{const d=TR[L()];return d&&d[s]||s},el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
  const KIND={spine:["Spine","sp"],json:["JSON","js"],code:["код","cd"]};
  const I=d=>"<svg viewBox='0 0 20 20' aria-hidden='true'>"+d+"</svg>";
  const ICO={all:I("<rect x='3.5' y='3.5' width='5.5' height='5.5' rx='1.5'/><rect x='11' y='3.5' width='5.5' height='5.5' rx='1.5'/><rect x='3.5' y='11' width='5.5' height='5.5' rx='1.5'/><rect x='11' y='11' width='5.5' height='5.5' rx='1.5'/>"),
    fire:I("<path d='M10 2.5c.5 3 3.5 4.5 3.5 8.5a3.5 3.5 0 0 1-7 0c0-1.6.8-2.6 1.6-3.4.1 1.4.8 2.2 1.6 2.4C9.200 7.500 9 5 10 2.500z'/><path d='M6.500 11a3.500 3.500 0 0 0 7 0'/>"),
    water:I("<path d='M10 2.5S4.5 9 4.5 12.300a5.500 5.500 0 0 0 11 0C15.500 9 10 2.500 10 2.500z'/>"),
    ice:I("<path d='M10 2.5v15M3.500 6.250l13 7.500M3.500 13.750l13-7.500M8 3.800l2 1.700 2-1.700M8 16.200l2-1.700 2 1.700'/>"),
    volt:I("<path d='M11.500 2.500 4.500 11h5l-1 6.500 7-8.500h-5z'/>"),
    nature:I("<path d='M4.500 15.500C4.500 8 9 4.500 16 4.500c0 7-3.500 11-11.500 11zM4.500 15.500 11 9'/>"),
    dark:I("<path d='M15.500 12.500A6.500 6.500 0 1 1 8 3a5 5 0 0 0 7.500 9.500z'/>"),
    cell:I("<rect x='4' y='4' width='12' height='12' rx='2.500'/><path d='M10 7.500v5M7.500 10h5'/>"),
    reel:I("<rect x='3' y='3.500' width='4' height='13' rx='1.200'/><rect x='8' y='3.500' width='4' height='13' rx='1.200'/><rect x='13' y='3.500' width='4' height='13' rx='1.200'/>"),
    build:I("<path d='M3.500 16.500h13M5.500 13.500v3M9 10.500v6M12.500 7v9.500M16 3.500v13'/>"),
    other:I("<circle cx='5' cy='10' r='1.300'/><circle cx='10' cy='10' r='1.300'/><circle cx='15' cy='10' r='1.300'/>")};
  for(const k in ICO)ICO[k]=ICO[k].replace(/(\d)\.(\d)00\b/g,"$1.$2");
  const PIC={},WANT=new Set();// previews by effect id (data: URLs from the editor)
  function toast(msg){let b=document.getElementById("rfToast");if(!b){b=el("div");b.id="rfToast";b.setAttribute("role","status");document.body.appendChild(b)}b.textContent=msg;b.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>b.classList.remove("on"),3200)}
  const ask=m=>{try{fe.contentWindow.postMessage(m,O)}catch(e){}};
  const cats=()=>lib.cats.some(c=>c.id==="other")?lib.cats:lib.cats.concat([{id:"other",name:t("Прочее"),group:""}]);
  const catOf=id=>{const c=ST.move[id]||lib.fx[id];return cats().some(x=>x.id===c)?c:"other"};
  const catName=id=>(cats().find(c=>c.id===id)||{name:id}).name;
  // previews: Spine effects have poster.png next to them; the rest are drawn by the editor when the card comes into view
  let io=null;const need=[];let needT=0;
  function want(id){if(PIC[id]||WANT.has(id))return;WANT.add(id);need.push(id);clearTimeout(needT);needT=setTimeout(()=>{ask({cvfx:"libPosters",ids:need.splice(0)})},60)}
  function setPic(pic,url){let im=pic.querySelector("img");if(!im){im=new Image();im.alt="";im.draggable=false;im.decoding="async";pic.appendChild(im)}im.src=url;pic.classList.remove("ph");const p=pic.querySelector(".fl-wait");if(p)p.remove()}
  function card(it){const a=el("div","rf-card fl-card");a.tabIndex=0;a.setAttribute("role","button");a.draggable=true;a.title=t("Открыть в редакторе")+": "+it.name;a.dataset.id=it.id;
    const pic=el("div","rf-pic fl-pic ph"),K=KIND[it.kind]||KIND.code;pic.appendChild(el("span","fl-wait",t("превью готовится")));
    if(PIC[it.id])setPic(pic,PIC[it.id]);
    else if(it.sp){const im=new Image();im.alt="";im.draggable=false;im.loading="lazy";im.onload=()=>{PIC[it.id]=im.src;pic.classList.remove("ph");const p=pic.querySelector(".fl-wait");if(p)p.remove()};im.onerror=()=>{im.remove();if(io)io.observe(a);else want(it.id)};im.src="effects/spine/"+encodeURIComponent(it.sp)+"/poster.png";pic.appendChild(im)}
    else if(io)io.observe(a);else want(it.id);
    pic.appendChild(el("span","fl-tag "+K[1],K[0]));
    a.append(pic,el("b","rf-t",it.name));
    const go=()=>{ask({cvfx:"libOpen",id:it.id});const b=document.querySelector("nav [data-tab=editor]");if(b)b.click()};
    a.onclick=go;a.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();go()}};
    a.addEventListener("dragstart",e=>{dragId=it.id;e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",it.name)}catch(x){}a.classList.add("drag");host.classList.add("dragging")});
    a.addEventListener("dragend",()=>{dragId=null;a.classList.remove("drag");host.classList.remove("dragging");host.querySelectorAll(".drop").forEach(n=>n.classList.remove("drop"))});return a}
  function move(id,to){const it=fx.find(i=>i.id===id);if(!it)return;const from=catOf(id);if(from===to)return;if(lib.fx[id]===to||(!lib.fx[id]&&to==="other"))delete ST.move[id];else ST.move[id]=to;save();toast("«"+it.name+"»: "+catName(from)+" → "+catName(to));build()}
  function dropTarget(node,cid){node.addEventListener("dragover",e=>{if(!dragId)return;e.preventDefault();e.dataTransfer.dropEffect="move";node.classList.add("drop")});node.addEventListener("dragleave",e=>{if(!node.contains(e.relatedTarget))node.classList.remove("drop")});
    node.addEventListener("drop",e=>{e.preventDefault();node.classList.remove("drop");const id=dragId;dragId=null;if(id)move(id,cid)})}
  function shown(i){const s=q.trim().toLowerCase();return(!kind||i.kind===kind)&&(!s||(i.name+" "+i.id).toLowerCase().includes(s))}
  function draw(){const body=host.querySelector(".rf-body");body.textContent="";if(io)io.disconnect();let n=0;
    const list=fx.filter(shown),filt=kind||q.trim();
    cats().forEach(c=>{if(cat!=="all"&&cat!==c.id&&!(cat.startsWith("g:")&&c.group===cat.slice(2)))return;const its=list.filter(i=>catOf(i.id)===c.id);if(!its.length&&filt)return;n+=its.length;
      const sec=el("section","rf-sec"),h=el("h3"),ic=el("span","rf-ico");ic.innerHTML=ICO[c.id]||ICO.all;h.append(ic,el("span",null,(c.group?c.group+" · ":"")+c.name),el("i",null,its.length));
      const g=el("div","fl-grid");its.forEach(i=>g.appendChild(card(i)));if(!its.length)g.appendChild(el("p","fl-none","—"));sec.append(h,g);dropTarget(sec,c.id);body.appendChild(sec)});
    body.classList.toggle("one",body.children.length===1);if(!body.children.length)body.appendChild(el("p","rf-empty",t("Ничего не найдено")))}
  function build(){if(!lib||!fx)return;const keep=host.scrollTop;host.textContent="";const bar=el("div","rf-bar"),tools=el("div","rf-tools"),inp=el("input");
    inp.type="search";inp.value=q;inp.placeholder=t("Поиск по названию");inp.setAttribute("aria-label",inp.placeholder);inp.oninput=()=>{q=inp.value;draw()};
    const sel=el("select");sel.setAttribute("aria-label",t("Все типы"));[["",t("Все типы")],["spine",t("Spine")],["json",t("Наборные (JSON)")],["code",t("Встроенные")]].forEach(([v,l])=>{const o=el("option",null,l);o.value=v;sel.appendChild(o)});sel.value=kind;sel.onchange=()=>{kind=sel.value;draw()};
    tools.append(inp,sel);if(Object.keys(ST.move).length){const dl=el("button","fl-dl",t("Скачать раскладку"));dl.type="button";dl.onclick=download;tools.appendChild(dl)}
    const chips=el("div","rf-chips"),mk=(id,name,cnt,ico)=>{const b=el("button");b.type="button";b.innerHTML=ico||ICO[id]||ICO.all;b.append(el("span",null,name),el("i",null,cnt));b.setAttribute("aria-pressed",cat===id);b.onclick=()=>{cat=id;[...chips.querySelectorAll("button")].forEach(c=>c.setAttribute("aria-pressed",c===b));draw()};if(id!=="all"&&!id.startsWith("g:"))dropTarget(b,id);chips.appendChild(b)};
    mk("all",t("Все"),fx.length);let grp="";
    cats().forEach(c=>{if(c.group&&c.group!==grp){grp=c.group;mk("g:"+grp,c.group,fx.filter(i=>(cats().find(x=>x.id===catOf(i.id))||{}).group===grp).length,ICO.all)}else if(!c.group&&grp){grp="";chips.appendChild(el("span","fl-sep"))}
      mk(c.id,c.name,fx.filter(i=>catOf(i.id)===c.id).length)});
    bar.append(tools,chips);host.append(bar,el("div","rf-body"));
    io="IntersectionObserver" in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);want(e.target.dataset.id)}}),{root:host,rootMargin:"300px"}):null;
    draw();host.scrollTop=keep}
  function download(){const out={version:lib.version||1,note:lib.note,cats:lib.cats,fx:Object.assign({},lib.fx,ST.move)};const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:"application/json"}));a.download="library.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
  addEventListener("message",e=>{if(e.origin!==O||e.source!==fe.contentWindow||!e.data)return;const d=e.data;
    if(d.cvfx==="libReady"&&!host.hidden&&!fx)ask({cvfx:"libList"});
    else if(d.cvfx==="libList"&&Array.isArray(d.items)){fx=d.items.filter(i=>i&&typeof i.id==="string"&&typeof i.name==="string");if(!host.hidden)build()}
    else if(d.cvfx==="libPoster"&&typeof d.id==="string"){if(typeof d.url==="string"&&d.url.startsWith("data:image/")){PIC[d.id]=d.url;host.querySelectorAll(".fl-card").forEach(c=>{if(c.dataset.id===d.id)setPic(c.querySelector(".fl-pic"),d.url)})}else WANT.delete(d.id)}});
  window.fxlibOpen=function(){if(lib&&fx){build();return}host.textContent="";host.appendChild(el("p","rf-empty",t("Ждём редактор…")));
    if(!lib)fetch("effects/library.json?v="+Date.now()).then(r=>r.json()).then(d=>{lib={version:d.version,note:d.note,cats:Array.isArray(d.cats)?d.cats.filter(c=>c&&c.id&&c.name):[],fx:d.fx&&typeof d.fx==="object"?d.fx:{}};build()}).catch(()=>{host.textContent="";host.appendChild(el("p","rf-empty",t("Не удалось загрузить категории")))});
    if(!fx){ask({cvfx:"libList"});const n=++asked;setTimeout(()=>{if(!fx&&n===asked&&!host.hidden){const p=host.querySelector(".rf-empty");if(p)p.textContent=t("Редактор не ответил. Обновите страницу.")}},15000)}};
})();

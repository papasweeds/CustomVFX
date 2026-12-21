/* Вкладка «BoneGyre»: каталог готовых Spine-эффектов из галереи BoneGyre.
   Здесь только превью и подсказка, где лежит файл: сами эффекты — в папке BoneGyre_VFX_Library у команды.
   Данные: bonegyre/data.json, превью: bonegyre/media/<id>.jpg и <id>.mp4.
   Раздел показывает первые 6 эффектов, «Все» раскрывает его целиком. Видео играет под курсором,
   клик открывает большое превью: папка, файл, анимации, события; стрелки листают. */
(function(){
  const V="12210001",BASE="bonegyre/";
  const host=document.getElementById("bgfx");if(!host)return;
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
  const ICO={
    more:"<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M5 8l5 5 5-5'/></svg>",
    less:"<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M5 12l5-5 5 5'/></svg>",
    prev:"<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M12 4l-6 6 6 6'/></svg>",
    next:"<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M8 4l6 6-6 6'/></svg>",
    copy:"<svg viewBox='0 0 20 20' aria-hidden='true'><rect x='7' y='7' width='9' height='9' rx='2'/><path d='M13 7V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h2'/></svg>"};
  let DATA=null,loading=false,q="",only="",openCats=new Set(),shown=[],dlg=null,cur=-1;
  try{const s=JSON.parse(localStorage.getItem("cvfx.bgfx.open")||"[]");if(Array.isArray(s))openCats=new Set(s)}catch(e){}
  const saveOpen=()=>{try{localStorage.setItem("cvfx.bgfx.open",JSON.stringify([...openCats]))}catch(e){}};

  const css=el("style");css.textContent=
    "#bgfx{position:absolute;inset:0;overflow:auto;background:var(--bg);scroll-behavior:smooth}#bgfx[hidden]{display:none}"+
    "#bgfx .fl-body{grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),1fr))}"+
    "#bgfx .fl-sec.bg-open{grid-column:1/-1}#bgfx .fl-sec.bg-open .fl-grid{grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px}"+
    "#bgfx .fl-pic{aspect-ratio:4/3;background:#000}#bgfx .fl-pic img,#bgfx .fl-pic video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}"+
    "#bgfx .fl-card{contain-intrinsic-size:auto 120px}#bgfx .fl-card:hover .fl-pic,#bgfx .fl-card:focus-visible .fl-pic{box-shadow:0 0 0 1.5px var(--acc)}"+
    "#bgfx .fl-t{font-size:12px}#bgfx .fl-h{cursor:pointer}"+
    ".bg-note{margin:0;font-size:12px;color:var(--mut);line-height:1.45}.bg-note b{color:var(--tx);font-weight:var(--fwb)}"+
    ".bg-seg{display:inline-flex;border-radius:999px;background:var(--field);padding:2px;gap:2px}.bg-seg button{height:28px;padding:0 13px;border-radius:999px;background:none;color:var(--mut);font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}.bg-seg button[aria-pressed=true]{background:var(--tx);color:var(--panel);font-weight:var(--fwb)}.bg-seg button i{font-style:normal;opacity:.6;margin-left:5px}"+
    ".bg-dlg{width:min(94vw,760px)}.bg-dlg .fl-stage{aspect-ratio:4/3;max-height:58vh;background:#000}.bg-dlg .fl-stage video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}"+
    ".bg-title{flex:1;min-width:0;margin:0;font-size:17px;font-weight:var(--fwb);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"+
    ".bg-desc{margin:12px 0 0;font-size:12.5px;color:var(--mut);line-height:1.45}"+
    ".bg-kv{display:grid;grid-template-columns:auto 1fr;gap:7px 14px;margin:12px 0 0;font-size:12.5px;align-items:baseline}.bg-kv dt{color:var(--dim);white-space:nowrap}.bg-kv dd{margin:0;min-width:0;overflow-wrap:anywhere;color:var(--tx)}"+
    ".bg-kv code{font:12px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:var(--field);padding:2px 7px;border-radius:6px}"+
    ".bg-path{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.bg-cp{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:999px;background:var(--field);color:var(--tx);font:inherit;font-size:11px;cursor:pointer}.bg-cp:hover{background:var(--hover)}.bg-cp svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}"+
    ".bg-st{margin:12px 0 0;font-size:11.5px;color:var(--dim)}.bg-x{height:30px;padding:0 12px;border-radius:999px;background:var(--field);color:var(--tx);font:inherit;font-size:12px;cursor:pointer}.bg-x:hover{background:var(--hover)}"+
    "@media(max-width:620px){#bgfx .fl-body{grid-template-columns:1fr}#bgfx .fl-sec.bg-open .fl-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}";
  document.head.appendChild(css);

  const size=k=>k>1024?(k/1024).toFixed(1).replace(".",",")+" МБ":k+" КБ";
  const match=d=>{const s=q.trim().toLowerCase();return(!s||d.name.toLowerCase().includes(s)||d.cat.toLowerCase().includes(s)||d.json.toLowerCase().includes(s))&&(!only||(only==="new")===!d.old)};

  function card(d){
    const c=el("div","fl-card");c.tabIndex=0;c.setAttribute("role","button");c.setAttribute("aria-label",d.name);c.title=d.name;
    const p=el("div","fl-pic"),im=el("img");im.loading="lazy";im.decoding="async";im.alt="";im.src=BASE+"media/"+d.id+".jpg?v="+V;p.appendChild(im);
    if(!d.old){const tg=el("span","fl-tag sp","NEW");p.appendChild(tg)}
    c.append(p,el("span","fl-t",d.name));
    let v=null;
    const on=()=>{if(v)return;v=el("video");v.muted=true;v.loop=true;v.playsInline=true;v.preload="auto";v.src=BASE+"media/"+d.id+".mp4?v="+V;p.appendChild(v);const pr=v.play();if(pr&&pr.catch)pr.catch(()=>{})};
    const off=()=>{if(!v)return;try{v.pause();v.removeAttribute("src");v.load()}catch(e){}v.remove();v=null};
    c.addEventListener("pointerenter",e=>{if(e.pointerType!=="touch")on()});c.addEventListener("pointerleave",off);c.addEventListener("focus",on);c.addEventListener("blur",off);
    c.addEventListener("click",()=>{off();openDlg(shown.indexOf(d))});
    c.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();off();openDlg(shown.indexOf(d))}});
    return c}

  function draw(){
    const body=host.querySelector(".fl-body");if(!body||!DATA)return;body.textContent="";
    const list=DATA.items.filter(match);shown=[];
    const cats=[...new Set(DATA.items.map(d=>d.cat))];
    const filtered=!!(q.trim());
    cats.forEach(cn=>{const L=list.filter(d=>d.cat===cn);if(!L.length)return;
      const isOpen=filtered||openCats.has(cn),sec=el("section","fl-sec"+(isOpen?" bg-open":"")),h=el("h3","fl-h");
      const nm=el("span","fl-hn",cn),cnt=el("i",null,String(L.length));h.append(nm,cnt);
      if(!filtered&&L.length>6){const b=el("button","fl-hb");b.type="button";b.innerHTML=(isOpen?ICO.less:ICO.more)+"<span>"+(isOpen?"Свернуть":"Все "+L.length)+"</span>";b.setAttribute("aria-expanded",String(isOpen));h.appendChild(b);
        h.addEventListener("click",()=>{const y=host.scrollTop;if(openCats.has(cn))openCats.delete(cn);else openCats.add(cn);saveOpen();draw();host.style.scrollBehavior="auto";host.scrollTop=y;host.style.scrollBehavior="";const s2=[...host.querySelectorAll(".fl-sec")].find(s=>s.dataset.cat===cn);if(s2&&openCats.has(cn))s2.scrollIntoView({block:"nearest"})})}
      else h.style.cursor="default";
      sec.dataset.cat=cn;sec.appendChild(h);
      const g=el("div","fl-grid"),vis=isOpen?L:L.slice(0,6);vis.forEach(d=>g.appendChild(card(d)));sec.appendChild(g);body.appendChild(sec);
      L.forEach(d=>shown.push(d))});
    if(!shown.length)body.appendChild(el("p","rf-empty","Ничего не найдено"));
    const nN=DATA.items.filter(d=>!d.old).length;host.querySelectorAll(".bg-seg button").forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.v===only))});
    const n=host.querySelector(".bg-n");if(n)n.textContent=nN}

  function build(){
    host.textContent="";
    const bar=el("div","rf-bar"),tools=el("div","rf-tools"),inp=el("input");inp.type="search";inp.placeholder="Поиск по названию, категории или файлу";inp.setAttribute("aria-label",inp.placeholder);inp.value=q;inp.oninput=()=>{q=inp.value;draw()};
    const seg=el("div","bg-seg");seg.setAttribute("role","group");seg.setAttribute("aria-label","Показать");
    [["","Все "+DATA.items.length],["new","Новые"],["old","Были раньше"]].forEach(([v,t])=>{const b=el("button",null,t);b.type="button";b.dataset.v=v;if(v==="new"){const i=el("i","bg-n");b.appendChild(i)}b.onclick=()=>{only=v;draw()};seg.appendChild(b)});
    tools.append(inp,seg);
    const note=el("p","bg-note");note.innerHTML="Готовые эффекты для Spine из галереи BoneGyre. Здесь только превью — файлы лежат в папке <b>"+DATA.root+"</b>, путь и имя файла видно по клику на эффект. Превью снято на демо-фоне, в файлах фона нет.";
    bar.append(tools,note);host.append(bar,el("div","fl-body"));draw();
    /* ?bg=<id> открывает этот эффект сразу — так можно дать ссылку на конкретный */
    try{const id=new URLSearchParams(location.search).get("bg"),i=id?shown.findIndex(d=>d.id===id):-1;if(i>=0)openDlg(i)}catch(e){}}

  function fill(){
    const d=shown[cur];if(!d||!dlg)return;
    dlg.querySelector(".bg-title").textContent=d.name;
    const kd=dlg.querySelector(".fl-dk");kd.textContent=d.old?"было":"NEW";kd.className="fl-dk"+(d.old?"":" sp");
    const v=dlg.querySelector("video");v.poster=BASE+"media/"+d.id+".jpg?v="+V;v.src=BASE+"media/"+d.id+".mp4?v="+V;const pr=v.play();if(pr&&pr.catch)pr.catch(()=>{});
    dlg.querySelector(".prev").hidden=cur<=0;dlg.querySelector(".next").hidden=cur>=shown.length-1;
    const ds=dlg.querySelector(".bg-desc");ds.textContent=d.desc||"";ds.hidden=!d.desc;
    const kv=dlg.querySelector(".bg-kv");kv.textContent="";
    const row=(k,node)=>{const dd=el("dd");dd.append(node);kv.append(el("dt",null,k),dd)};
    const pw=el("div","bg-path"),pc=el("code",null,d.path),cp=el("button","bg-cp");cp.type="button";cp.innerHTML=ICO.copy+"<span>Копировать</span>";
    cp.onclick=()=>{const done=()=>{const s=cp.querySelector("span");s.textContent="Скопировано";setTimeout(()=>{s.textContent="Копировать"},1100)};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(d.path).then(done).catch(()=>{});};
    pw.append(pc,cp);row("Папка",pw);
    row("Файл",el("code",null,d.json));
    const an=el("span");d.anims.forEach((a,i)=>{if(i)an.append(" ");an.append(el("code",null,a.name)," "+String(a.dur).replace(".",",")+" с")});row(d.anims.length>1?"Анимации":"Анимация",an);
    if(d.events.length){const ev=el("span");d.events.forEach((e,i)=>{if(i)ev.append(" ");ev.append(el("code",null,e))});row("События",ev)}
    row("Раздел",document.createTextNode(d.cat));
    dlg.querySelector(".bg-st").textContent=d.bones+" костей · "+d.slots+" слотов · "+d.nimg+" картинок · "+size(d.kb)+" · "+(cur+1)+" из "+shown.length}

  function openDlg(i){
    if(i<0)return;cur=i;
    if(!dlg){dlg=el("dialog","fl-dlg bg-dlg");
      const top=el("div","fl-dt"),ttl=el("h3","bg-title"),kd=el("span","fl-dk"),x=el("button","bg-x","Закрыть");x.type="button";x.onclick=()=>dlg.close();top.append(ttl,kd,x);
      const st=el("div","fl-stage"),v=el("video");v.muted=true;v.loop=true;v.playsInline=true;v.autoplay=true;
      const pv=el("button","fl-nav prev"),nx=el("button","fl-nav next");pv.type=nx.type="button";pv.innerHTML=ICO.prev;nx.innerHTML=ICO.next;pv.setAttribute("aria-label","Предыдущий");nx.setAttribute("aria-label","Следующий");
      pv.onclick=()=>{if(cur>0){cur--;fill()}};nx.onclick=()=>{if(cur<shown.length-1){cur++;fill()}};st.append(v,pv,nx);
      dlg.append(top,st,el("p","bg-desc"),el("dl","bg-kv"),el("p","bg-st"));
      dlg.addEventListener("keydown",e=>{if(e.target.tagName==="INPUT")return;if(e.key==="ArrowLeft"){e.preventDefault();pv.click()}else if(e.key==="ArrowRight"){e.preventDefault();nx.click()}});
      dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});
      dlg.addEventListener("close",()=>{try{v.pause();v.removeAttribute("src");v.load()}catch(e){}});
      document.body.appendChild(dlg)}
    fill();if(!dlg.open)dlg.showModal()}

  window.bgfxOpen=function(){
    if(DATA||loading)return;loading=true;host.textContent="";host.appendChild(el("p","rf-empty","Загрузка…"));
    fetch(BASE+"data.json?v="+V).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>{DATA=j;loading=false;build()}).catch(()=>{loading=false;host.textContent="";host.appendChild(el("p","rf-empty","Не удалось загрузить каталог. Обновите страницу."))})};
})();

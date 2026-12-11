/* Slot references: a gallery read from refs/data.json. To add a slot or mark where it opens, edit that file. */
(function(){
  const host=document.getElementById("refs");if(!host)return;let data=null,style="all",prov="",acc="",q="";
  const ACC={ok:["Открывается","ok"],vpn:["Только с VPN","vpn"],blocked:["Не открывается","no"],unknown:["Доступ не проверен","un"]};
  const L=()=>{try{return JSON.parse(localStorage.getItem("cvfx.prefs.v1")||"{}").lang||"ru"}catch(e){return"ru"}};
  const TR={en:{"Поиск по названию или провайдеру":"Search by title or provider","Все стили":"All styles","Все провайдеры":"All providers","Любой доступ":"Any access","Открывается":"Opens","Только с VPN":"VPN only","Не открывается":"Blocked","Доступ не проверен":"Access not checked","нет превью":"no preview","место для референса":"room for a reference","Ничего не найдено":"Nothing found","Не открывается в: ":"Blocked in: ","Не удалось загрузить список":"Could not load the list"},
    uk:{"Поиск по названию или провайдеру":"Пошук за назвою або провайдером","Все стили":"Усі стилі","Все провайдеры":"Усі провайдери","Любой доступ":"Будь-який доступ","Открывается":"Відкривається","Только с VPN":"Лише з VPN","Не открывается":"Не відкривається","Доступ не проверен":"Доступ не перевірено","нет превью":"немає прев'ю","место для референса":"місце для референсу","Ничего не найдено":"Нічого не знайдено","Не открывается в: ":"Не відкривається в: ","Не удалось загрузить список":"Не вдалося завантажити список"}};
  const t=s=>{const d=TR[L()];return d&&d[s]||s},el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
  function card(it){const a=el("a","rf-card");a.href=it.url;a.target="_blank";a.rel="noopener noreferrer";const pic=el("div","rf-pic"),ph=()=>{pic.classList.add("ph");const im=pic.querySelector("img");if(im)im.remove();pic.prepend(el("b",null,it.title.split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase()),el("small",null,t("нет превью")))};
    if(it.img){const im=new Image();im.loading="lazy";im.decoding="async";im.referrerPolicy="no-referrer";im.alt=it.title;im.onerror=ph;im.src=it.img;pic.appendChild(im)}else ph();
    const A=ACC[it.access]||ACC.unknown,b=el("span","rf-acc "+A[1]);b.title=t(A[0])+(it.countries&&it.countries.length?". "+t("Не открывается в: ")+it.countries.join(", "):"");pic.appendChild(b);
    if(it.site)pic.appendChild(el("span","rf-site",it.site));a.append(pic,el("b","rf-t",it.title),el("span","rf-p",it.provider));
    const meta=el("span","rf-m "+A[1],t(A[0])+(it.countries&&it.countries.length?": "+it.countries.join(", "):""));a.appendChild(meta);if(it.note){const n=el("span","rf-n",it.note);a.appendChild(n)}return a}
  // every style is a panel; panels sit side by side and the last row of each is topped up with empty places, so nothing hangs in the air
  function fill(){host.querySelectorAll(".rf-grid").forEach(g=>{g.querySelectorAll(".rf-hole").forEach(h=>h.remove());const n=g.children.length,w=g.clientWidth,gap=14,cols=Math.max(2,Math.min(8,Math.floor((w+gap)/(132+gap))));g.style.setProperty("--cols",cols);
      const add=(cols-n%cols)%cols;for(let i=0;i<add;i++){const h=el("div","rf-card rf-hole");h.setAttribute("aria-hidden","true");const p=el("div","rf-pic");p.innerHTML="<svg viewBox='0 0 20 20'><path d='M10 5v10M5 10h10'/></svg>";h.append(p,el("b","rf-t","\u00a0"),el("span","rf-p",t("место для референса")));g.appendChild(h)}})}
  function draw(){const body=host.querySelector(".rf-body");body.textContent="";const s=q.trim().toLowerCase();let n=0;
    data.styles.forEach(st=>{if(style!=="all"&&style!==st.id)return;const items=data.items.filter(i=>i.style===st.id&&(!prov||i.provider===prov)&&(!acc||(i.access||"unknown")===acc)&&(!s||(i.title+" "+i.provider).toLowerCase().includes(s)));if(!items.length)return;n+=items.length;
      const sec=el("section","rf-sec"),h=el("h3");h.append(document.createTextNode(st.name),el("i",null,items.length));const g=el("div","rf-grid");items.forEach(i=>g.appendChild(card(i)));sec.append(h,g);body.appendChild(sec)});
    body.classList.toggle("one",body.children.length===1);if(!n)body.appendChild(el("p","rf-empty",t("Ничего не найдено")));fill()}
  let rz=0;if(window.ResizeObserver)new ResizeObserver(()=>{cancelAnimationFrame(rz);rz=requestAnimationFrame(()=>{if(data&&!host.hidden)fill()})}).observe(host);
  function build(){host.textContent="";const bar=el("div","rf-bar"),inp=el("input");inp.type="search";inp.placeholder=t("Поиск по названию или провайдеру");inp.setAttribute("aria-label",inp.placeholder);inp.oninput=()=>{q=inp.value;draw()};
    const chips=el("div","rf-chips"),mk=(id,name,cnt)=>{const b=el("button",null,name);if(cnt!=null)b.appendChild(el("i",null,cnt));b.setAttribute("aria-pressed",style===id);b.onclick=()=>{style=id;[...chips.children].forEach(c=>c.setAttribute("aria-pressed",c===b));draw()};chips.appendChild(b)};
    mk("all",t("Все стили"),data.items.length);data.styles.forEach(s=>mk(s.id,s.name,data.items.filter(i=>i.style===s.id).length));
    const sel=(opts,cur,fn)=>{const e=el("select");opts.forEach(([v,n])=>{const o=el("option",null,n);o.value=v;e.appendChild(o)});e.value=cur;e.onchange=()=>fn(e.value);return e};
    const provs=[...new Set(data.items.map(i=>i.provider))].sort();
    const tools=el("div","rf-tools");tools.append(inp,sel([["",t("Все провайдеры")],...provs.map(p=>[p,p])],prov,v=>{prov=v;draw()}),sel([["",t("Любой доступ")],...Object.keys(ACC).map(k=>[k,t(ACC[k][0])])],acc,v=>{acc=v;draw()}));
    bar.append(tools,chips);host.append(bar,el("div","rf-body"));draw()}
  window.refsOpen=function(){if(data){build();return}host.textContent="";host.appendChild(el("p","rf-empty","…"));
    fetch("refs/data.json?v="+(window.CVFX_V||Date.now())).then(r=>r.json()).then(d=>{data=d;build()}).catch(()=>{host.textContent="";host.appendChild(el("p","rf-empty",t("Не удалось загрузить список")))})};
})();

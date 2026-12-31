"use strict";
// UI: playback, gallery, panel, export
const cv=$("cv"),cx2=cv.getContext("2d");let vs=1;
// «задом наперёд» changes nothing for a loop, so a looping effect keeps every export
const revOn=()=>!!P.reverse&&!S.loop;
const rt=t=>P.reverse&&!S.loop?Math.max(0,S.duration-Math.max(0,(S.tail||0)-(S.lover||0))-t):t;
// PQ is the preview quality: the canvas is rendered smaller and stretched by CSS when frames get slow
let PQ=1,pqE=16,pqT=0,pqHold=0,edit=null;
// preview zoom and pan: VZ.auto is a share of "fits the window" (follows resizing), otherwise VZ.z is screen px per image px
const VZ={auto:0,z:1,x:0,y:0},vzDef=()=>matchMedia("(max-width:860px)").matches?1:0.7;let vk=1;VZ.auto=vzDef();
function fitK(){const v=$("view");return Math.max(0.05,Math.min((v.clientWidth-24)/FW(),(v.clientHeight-24)/FH()))}
function fit(){
  if(!IMG.src)return;const cw=FW(),ch=FH();fit.at=cw+"/"+ch;
  const k=VZ.auto?fitK()*VZ.auto:VZ.z,dpr=window.devicePixelRatio||1;if(VZ.auto&&vk>0&&k!==vk){VZ.x*=k/vk;VZ.y*=k/vk}vk=k;vs=Math.min(k*dpr*PQ,Math.sqrt(7e6/(cw*ch)));LAY={};
  // a new size wipes the canvas, so it is drawn again before the frame is shown
  const pw=Math.max(1,Math.round(cw*vs)),ph=Math.max(1,Math.round(ch*vs));if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;if(!fit.wiped){fit.wiped=true;queueMicrotask(()=>{if(fit.wiped)try{use(cur);paint()}catch(e){fit.wiped=false}})}}
  cv.style.width=Math.round(cw*k)+"px";cv.style.height=Math.round(ch*k)+"px";cv.style.transform="translate("+VZ.x+"px,"+VZ.y+"px)";
  const zv=$("zv");if(zv&&document.activeElement!==zv)zv.value=Math.round(k*100)+"%";
}
function zoomTo(k,px,py){k=Math.max(0.05,Math.min(16,k));if(px==null){px=0;py=0}VZ.x=px-(px-VZ.x)*k/vk;VZ.y=py-(py-VZ.y)*k/vk;VZ.auto=0;VZ.z=k;fit();if(!PL.playing)paint()}
function zoomReset(f){VZ.auto=f||vzDef();VZ.x=VZ.y=0;fit();if(!PL.playing)paint()}
function pqStep(now,raw){
  if(!PL.playing||document.hidden){if(PQ<1&&!PL.playing){PQ=1;pqE=16;fit()}return}
  if(raw>250)return;pqE=pqE*0.9+raw*0.1;if(now-pqT<700)return;
  const lo=SPFX[FX[cur]?.sp]?.el?0.67:0.34;if(PQ<lo){PQ=lo;pqHold=now+5000;pqE=17;fit();stats()}if(pqE>21&&PQ>lo){PQ=Math.max(lo,PQ*0.8);pqT=now;pqHold=now+5000;pqE=17;fit();stats()}
  else if(pqE<17.4&&PQ<1&&now>pqHold){PQ=Math.min(1,PQ*1.15);pqT=now;pqHold=now+2500;pqE=17;fit();stats()}
}
function paint(){
  if(!IMG.src)return;if(fit.at!==FW()+"/"+FH())fit();fit.wiped=false;cx2.setTransform(1,0,0,1,0,0);cx2.clearRect(0,0,cv.width,cv.height);
  Elements.paint(cx2,()=>render(cx2,rt(PL.t),vs),vs);
  if($("guides").checked){
    cx2.lineWidth=Math.max(1,vs);cx2.setLineDash([3*vs,2*vs]);
    cx2.strokeStyle="#f4c542";cx2.strokeRect(0.5,0.5,cv.width-1,cv.height-1);
    cx2.strokeStyle="#49b6e0";cx2.strokeRect(padX()*vs,padY()*vs,S.W*vs,S.H*vs);cx2.setLineDash([]);
  }
  $("tl").style.setProperty("--ph",S.duration?PL.t/S.duration:0);
  $("scrub").value=S.duration?Math.round(PL.t/S.duration*1000):0;$("scrub").style.setProperty("--p",(S.duration?PL.t/S.duration*100:0)+"%");
  $("time").textContent=PL.t.toFixed(2)+" / "+S.duration.toFixed(2)+" c";
}
let last=0;
let busy=false;
// one bad frame (a broken colour in a loaded preset, say) is reported once and never stops the preview for good
function tick(now){try{tickBody(now)}catch(e){if(!tick.err){tick.err=1;console.error(e);if(typeof toast==="function")toast("Эффект не рисуется: "+e.message,1)}}requestAnimationFrame(tick)}
// the site shell says when another tab covers the editor, so the preview stops drawing there
let SHELL_HID=false;addEventListener("message",e=>{if(e.origin===location.origin&&e.source===parent&&e.data&&e.data.cvfx==="vis")SHELL_HID=!e.data.on});
function tickBody(now){
  if(busy||SHELL_HID){last=now;return}
  flush();
  const raw=now-last,dt=Math.min(0.1,raw/1000);last=now;pqStep(now,raw);
  use(cur);if(PL.playing&&IMG.src){
    if(PL.hold>0){PL.hold-=dt;if(PL.hold<=0)PL.t=0}
    else{PL.t+=dt*parseFloat($("speed").value);if(PL.t>=S.duration){PL.t=S.duration;PL.hold=S.loop?0.001:0.5}}
  }
  if(PL.t>S.duration)PL.t=0;
  paint();
  if(hov){ensure(hov);hovT+=dt;if(hovT>S.duration+(S.loop?0:0.4))hovT=0;drawTile(hov,Math.min(hovT,S.duration))}
  else if(++posterSkip>=(matchMedia("(max-width:860px)").matches?4:1)){posterSkip=0;const k=Object.keys(FX).find(k=>CTX[k].poster&&tiles[k]&&tiles[k].vis);if(k){CTX[k].poster=false;ensure(k);drawTile(k,S.duration*(FX[k].poster||0.5))}}
  use(cur);
}
const TILE=Math.round(150*Math.min(2,window.devicePixelRatio||1)),tiles={},tbuf=mk(8,8);let hov=null,hovT=0;
function drawTile(k,t){
  const c=tiles[k].cv,x=c.getContext("2d"),cw=FW(),ch=FH(),ts=(TILE-6)/Math.max(cw,ch),fw=Math.round(cw*ts),fh=Math.round(ch*ts);
  if(tbuf.width!==fw||tbuf.height!==fh){tbuf.width=fw;tbuf.height=fh}
  const b=tbuf.getContext("2d");b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,fw,fh);render(b,rt(t),ts);
  x.clearRect(0,0,TILE,TILE);x.drawImage(tbuf,(TILE-fw)>>1,(TILE-fh)>>1);
}
function selectFx(k){if(!own(FX,k))return;if(typeof histRec==="function"&&histT)histRec();tick.err=0;edit=null;cur=k;ensure(k);PL.t=0;PL.hold=0;$("fx").value=k;$("fxname").textContent=FX[k].name;fitScale();buildPanel();stats();fit();for(const f in tiles)tiles[f].el.classList.toggle("on",f===k);pList();
  try{history.replaceState(null,"","#"+k);if(parent!==window)parent.postMessage({cvfx:"fx",id:k},location.origin)}catch(e){}if(typeof histRec==="function")histRec()}
const GALG=[["Основные","Основные эффекты"],["Огонь","Мультяшный огонь"],["Движение","Движение символа"],["3D","Псевдо-3D"],["Боевые","Боевые VFX — вихри, молния, руны, удары"],["Орбы","Магические орбы — циклы"],["UI и удары","UI и удары — взрывы, дым, баффы, рамки"],["Загруженные","Загруженные из файла"],["Custom_VFX","Свои эффекты: стихии с настройками, символы, Street Spell"]];
const galGroup=k=>EffectTypes.customOf.has(k)?8:FX[k].kit||FX[k].sp?({combat:4,orb:5,ui:6,el:8}[FX[k].grp]??7):FX[k].toon?1:FX[k].tf?(FX[k].name[0]==="3"?3:2):0;
const galSec=[];let galCat=-1,galType="";const FAV=new Set();try{const v=JSON.parse(localStorage.getItem("cvfx.fav.v1")||"[]");if(Array.isArray(v))v.forEach(k=>FAV.add(k))}catch(e){}
GALG.forEach((g,i)=>{const d=document.createElement("details");d.className="grp";d.open=true;d.innerHTML="<summary></summary><div class='grid'></div>";d.firstChild.textContent=g[0];d.firstChild.title=g[1];d.firstChild.appendChild(document.createElement("i"));$("gal").appendChild(d);galSec.push(d)});
$("gal").prepend(galSec[8]);
// Custom_VFX is split by subheadings; tiles go under the heading of their group, in its order
const galSubs=EffectTypes.custom.map(g=>{const h=document.createElement("h4");h.className="gsub";h.textContent=g.labels[({en:1,uk:2})[CVFX_PREFS.get().lang]||0];galSec[8].lastChild.appendChild(h);return{g,h}});
function galPut(k,d){const box=galSec[galGroup(k)].lastChild,g=EffectTypes.customOf.get(k);if(!g){box.appendChild(d);return}
  const at=galSubs.findIndex(s=>s.g===g),rank=g.keys.indexOf(k);let n=galSubs[at].h.nextSibling;while(n&&n.dataset.k&&g.keys.indexOf(n.dataset.k)<rank)n=n.nextSibling;box.insertBefore(d,n)}
let posterSkip=0;const tileIO="IntersectionObserver" in window?new IntersectionObserver(es=>es.forEach(e=>{const t=tiles[e.target.dataset.k];if(t)t.vis=e.isIntersecting}),{rootMargin:"200px"}):null;
addEventListener("storage",e=>{
  if(e.key!=="cvfx.fav.v1")return;
  try{
    const list=JSON.parse(e.newValue||"[]");if(!Array.isArray(list))return;
    FAV.clear();list.forEach(id=>FAV.add(id));
    for(const k in tiles)tiles[k].el.classList.toggle("isfav",FAV.has(k));
    galFilter();
  }catch{}
});
function addTile(k){if(tiles[k]){tiles[k].el.lastChild.textContent=FX[k].name;return}const d=document.createElement("button");d.className="tile"+(k===cur?" on":"");d.title=FX[k].name;d.innerHTML="<canvas width='"+TILE+"' height='"+TILE+"'></canvas><i class='fav' title='В избранное'>★</i><span></span>";d.oncontextmenu=e=>{e.preventDefault();tileMenu(k,e.clientX,e.clientY)};longPress(d,()=>{const r=d.getBoundingClientRect();tileMenu(k,r.left+20,r.top+20)});d.lastChild.textContent=FX[k].name;d.classList.toggle("isfav",FAV.has(k));
  d.onpointerenter=e=>{if(e.pointerType&&e.pointerType!=="mouse")return;hov=k;hovT=0};d.onpointerleave=()=>{if(hov===k){hov=null;CTX[k].poster=true}};d.onclick=e=>{if(e.target.classList.contains("fav")){FAV.has(k)?FAV.delete(k):FAV.add(k);d.classList.toggle("isfav",FAV.has(k));try{localStorage.setItem("cvfx.fav.v1",JSON.stringify([...FAV]))}catch(err){}galFilter();return}selectFx(k);if(matchMedia("(max-width:860px)").matches)setTab("set")};d.dataset.k=k;galPut(k,d);tiles[k]={el:d,cv:d.firstChild,g:galGroup(k),types:EffectTypes.classify(k),vis:!tileIO};if(tileIO)tileIO.observe(d)}
for(const k in FX)addTile(k);
function galView(v,keep){$("gal").classList.toggle("list",v==="list");$("vGrid").setAttribute("aria-pressed",v!=="list");$("vList").setAttribute("aria-pressed",v==="list");if(!keep)try{localStorage.setItem("cvfx.view.v1",v)}catch(e){}}
$("vGrid").onclick=()=>galView("grid");$("vList").onclick=()=>galView("list");try{galView(localStorage.getItem("cvfx.view.v1")||"grid",1)}catch(e){}
const galEmpty=document.createElement("div");galEmpty.className="empty";galEmpty.textContent="Ничего не найдено";galEmpty.hidden=true;$("gal").appendChild(galEmpty);
function galFilter(){
  const available=new Set();
  for(const [key,tile] of Object.entries(tiles))if(!FX[key].retired)for(const id of tile.types)available.add(id);
  for(const option of typePicker.options)option.hidden=!!option.value&&!available.has(option.value);
  if(galType&&!available.has(galType))galType=typePicker.value="";
  const q=$("q").value.trim().toLowerCase(),n=GALG.map(()=>0),tb=curTab();for(const k in tiles){const t=tiles[k],ok=!FX[k].retired&&(galCat===-2?FAV.has(k):galCat===-1||(tb&&tb.fx.includes(k)))&&(!galType||t.types.includes(galType))&&(!q||FX[k].name.toLowerCase().includes(q));t.el.hidden=!ok;if(!ok&&hov===k){hov=null;CTX[k].poster=true}if(ok)n[t.g]++}
  let tot=0;galSubs.forEach(({g,h})=>h.hidden=!g.keys.some(k=>tiles[k]&&!tiles[k].el.hidden));galSec.forEach((d,i)=>{d.hidden=!n[i];d.firstChild.lastChild.textContent=n[i];tot+=n[i];if(q&&n[i])d.open=true});galEmpty.hidden=tot>0;galEmpty.textContent=q||galType?"Ничего не найдено":galCat===-2?"В избранном пусто. Наведите на эффект и нажмите ★.":tb?"Во вкладке пусто. Правый клик по эффекту (на телефоне — долгое нажатие) и выберите «"+tb.name+"».":"Ничего не найдено"}
// user tabs: up to 4 named collections with a colour and an optional sign; effects are added from the tile menu (right click / long press)
let TABS=[];try{const v=JSON.parse(localStorage.getItem("cvfx.tabs.v1")||"[]");if(Array.isArray(v))TABS=v.filter(t=>t&&t.id&&typeof t.name==="string").slice(0,4).map(t=>({id:String(t.id),name:t.name.slice(0,24),color:/^#[0-9a-f]{6}$/i.test(t.color)?t.color:"#2bb8ff",icon:typeof t.icon==="string"?t.icon.slice(0,2):"",fx:Array.isArray(t.fx)?t.fx.filter(x=>typeof x==="string"):[]}))}catch(e){}
const tabsSave=()=>{try{localStorage.setItem("cvfx.tabs.v1",JSON.stringify(TABS))}catch(e){}},curTab=()=>typeof galCat==="string"?TABS.find(t=>t.id===galCat):null;
const TAB_COL=["#ff3d9a","#ff7a3c","#ffd400","#7be04a","#2bd9c0","#2bb8ff","#8a6cff","#9aa0b4"],TAB_ICO=["","●","▲","■","◆","♥","✦","⚡"];
function chipsBuild(){const host=$("chips");host.innerHTML="";if(typeof galCat==="string"&&!curTab())galCat=-1;
  const mkChip=(lbl,i,title)=>{const b=document.createElement("button");b.textContent=lbl;if(title)b.title=title;b.dataset.cat=i;b.setAttribute("aria-pressed",i===galCat);b.onclick=()=>{galCat=i;[...host.querySelectorAll("[data-cat]")].forEach(c=>c.setAttribute("aria-pressed",c.dataset.cat===String(i)));galFilter()};host.appendChild(b);return b};
  mkChip("Все",-1);mkChip("★",-2,"Избранное");
  TABS.forEach(t=>{const b=mkChip("",t.id,"Правый клик или долгое нажатие — изменить вкладку");b.className="tab";b.style.setProperty("--c",t.color);const d=document.createElement("i");d.textContent=t.icon;b.append(d,document.createTextNode(t.name));
    b.oncontextmenu=e=>{e.preventDefault();tabForm(b,t)};longPress(b,()=>tabForm(b,t))});
  if(TABS.length<4){const add=document.createElement("button");add.className="chipadd";add.innerHTML="<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M10 4.5v11M4.5 10h11'/></svg>";add.title="Новая вкладка (до 4)";add.setAttribute("aria-haspopup","true");add.onclick=e=>{e.stopPropagation();tabForm(add,null)};host.appendChild(add)}
  galFilter()}
function longPress(el,fn){let tm=0;el.addEventListener("touchstart",()=>{tm=setTimeout(()=>{tm=-1;fn()},520)},{passive:true});const off=e=>{if(tm===-1){e.preventDefault();tm=0}else{clearTimeout(tm);tm=0}};el.addEventListener("touchend",off);el.addEventListener("touchmove",()=>{if(tm>0){clearTimeout(tm);tm=0}},{passive:true});el.addEventListener("touchcancel",()=>{clearTimeout(tm);tm=0})}
// one floating menu in the library at a time
function popMenu(x,y,build){const old=$("chipmenu");if(old)old.remove();const m=document.createElement("div");m.id="chipmenu";m.className="menu";m.setAttribute("role","menu");const shut=()=>{m.remove();document.removeEventListener("pointerdown",close,true);document.removeEventListener("keydown",esc,true)},close=e=>{if(!m.contains(e.target))shut()},esc=e=>{if(e.key==="Escape")shut()};
  build(m,shut);$("lib").appendChild(m);const lr=$("lib").getBoundingClientRect(),z=parseFloat(getComputedStyle(m).zoom)||1;m.style.left=Math.max(8,Math.min(x-lr.left,lr.width-m.offsetWidth*z-8))/z+"px";m.style.top=Math.max(8,Math.min(y-lr.top,lr.height-m.offsetHeight*z-8))/z+"px";
  setTimeout(()=>{document.addEventListener("pointerdown",close,true);document.addEventListener("keydown",esc,true)},0);return m}
function tabForm(anchor,t){const r=anchor.getBoundingClientRect(),d={name:t?t.name:"",color:t?t.color:TAB_COL[TABS.length%TAB_COL.length],icon:t?t.icon:""};
  popMenu(r.left,r.bottom+6,(m,shut)=>{m.classList.add("tabform");const inp=document.createElement("input");inp.className="txt";inp.maxLength=24;inp.placeholder="Название вкладки";inp.value=d.name;inp.setAttribute("aria-label","Название вкладки");m.appendChild(inp);
    const row=(list,key,cls,paint)=>{const w=document.createElement("div");w.className=cls;list.forEach(v=>{const b=document.createElement("button");b.type="button";paint(b,v);b.setAttribute("aria-pressed",d[key]===v);b.onclick=()=>{d[key]=v;[...w.children].forEach(c=>c.setAttribute("aria-pressed",c===b))};w.appendChild(b)});m.appendChild(w)};
    row(TAB_COL,"color","tf-col",(b,v)=>{b.style.setProperty("--c",v);b.setAttribute("aria-label","Цвет "+v)});row(TAB_ICO,"icon","tf-ico",(b,v)=>{b.textContent=v||"–";b.title=v?"Значок":"Без значка"});
    const foot=document.createElement("div");foot.className="tf-b";const ok=document.createElement("button");ok.className="pri";ok.textContent=t?"Сохранить":"Создать";
    const save=()=>{const n=inp.value.trim();if(!n){inp.focus();return}if(t){t.name=n;t.color=d.color;t.icon=d.icon}else{const nt={id:"t"+Date.now().toString(36),name:n,color:d.color,icon:d.icon,fx:[]};TABS.push(nt);galCat=nt.id;toast("Вкладка создана. Правый клик по эффекту — добавить в неё")}tabsSave();shut();chipsBuild()};ok.onclick=save;inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();save()}};
    if(t){const del=document.createElement("button");del.textContent="Удалить";del.className="tf-del";del.onclick=()=>{TABS=TABS.filter(x=>x!==t);if(galCat===t.id)galCat=-1;tabsSave();shut();chipsBuild()};foot.appendChild(del)}foot.appendChild(ok);m.appendChild(foot);setTimeout(()=>inp.focus(),30)})}
function tileMenu(k,x,y){popMenu(x,y,(m,shut)=>{const item=(lbl,on,fn,col)=>{const b=document.createElement("button");b.setAttribute("role","menuitemcheckbox");b.setAttribute("aria-checked",on);b.textContent=lbl;if(col){const i=document.createElement("i");i.className="mdot";i.style.background=col;b.prepend(i)}b.onclick=()=>{fn();shut()};m.appendChild(b)};
  const head=document.createElement("div");head.className="menu-h";head.textContent=FX[k].name;m.appendChild(head);
  item("★ Избранное",FAV.has(k),()=>{FAV.has(k)?FAV.delete(k):FAV.add(k);tiles[k].el.classList.toggle("isfav",FAV.has(k));try{localStorage.setItem("cvfx.fav.v1",JSON.stringify([...FAV]))}catch(err){}galFilter()});
  TABS.forEach(t=>item((t.icon?t.icon+" ":"")+t.name,t.fx.includes(k),()=>{t.fx=t.fx.includes(k)?t.fx.filter(x=>x!==k):[...t.fx,k];tabsSave();galFilter()},t.color));
  if(!TABS.length){const h=document.createElement("div");h.className="menu-h";h.textContent="Свои вкладки создаются кнопкой «+» над списком";m.appendChild(h)}
  if(FX[k].spine||FX[k].sp){m.appendChild(document.createElement("hr"));const b=document.createElement("button");b.textContent="Проверить выгрузку Spine";b.onclick=()=>{shut();if(cur!==k)selectFx(k);let n=0;const go=()=>{const E=FX[k].sp&&SPFX[FX[k].sp];if(E&&!(E.K&&E.K.raw)&&n++<50)return setTimeout(go,120);$("slotBtn").click()};setTimeout(go,60)};m.appendChild(b)}
  if(FX[k].user||tiles[k].g===7){const b=document.createElement("button");b.textContent="Удалить из моих эффектов";b.style.color="var(--err)";b.onclick=()=>{shut();userDelete(k)};m.appendChild(b)}})}
const typePicker=$("galType");
const typeLang=({en:1,uk:2})[CVFX_PREFS.get().lang]||0;
const typeTitle=["Все типы","All types","Усі типи"][typeLang];
typePicker.setAttribute("aria-label",typeTitle);
typePicker.add(new Option(typeTitle,""));
for(const [id,...labels] of EffectTypes.types)typePicker.add(new Option(labels[typeLang],id));
typePicker.onchange=()=>{galType=typePicker.value;galFilter()};
chipsBuild();
$("q").oninput=galFilter;galFilter();
if(BOOT.error||BOOT.failed.length){const w=document.createElement("div");w.className="empty warn";w.textContent=BOOT.error?"Библиотека эффектов не загрузилась ("+BOOT.error.message+"). Доступны только встроенные эффекты.":"Не загрузились файлы: "+BOOT.failed.join(", ");$("gal").prepend(w)}
function setTab(t){if(t==="exp")window.refreshExport?.();$("app").dataset.tab=t;if(hov&&t!=="lib"&&matchMedia("(max-width:860px)").matches){CTX[hov].poster=true;hov=null}document.querySelectorAll(".tabs button").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===t||(t==="lib"&&b.dataset.tab==="set"&&!matchMedia("(max-width:860px)").matches)));requestAnimationFrame(fit)}
// phone: a second press on the open section folds the sheet, any press on a folded one opens it
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{const a=$("app"),ph=matchMedia("(max-width:860px)").matches;a.classList.toggle("wide",ph&&!a.classList.contains("wide")&&a.dataset.tab===b.dataset.tab);setTab(b.dataset.tab)});
$("libtg").onclick=()=>{const on=$("app").classList.toggle("nolib");$("libtg").setAttribute("aria-pressed",String(!on));const t0=performance.now(),loop=()=>{fit();if(performance.now()-t0<420)requestAnimationFrame(loop)};loop()};
function frameCount(){return S.loop?Math.max(1,Math.round(S.duration*P.fps)):Math.max(1,Math.ceil(S.duration*P.fps-1e-6)+1)}
// a loop is cut into a whole number of equal frames that add up to exactly its length, so it wraps without a jump; a one-shot keeps 1/fps steps and ends on its last moment
function frameT(i){return S.loop?i*S.duration/frameCount():Math.min(S.duration,i/P.fps)}
function frameMs(){return S.loop?S.duration*1000/frameCount():1000/P.fps}
function sheetLayout(){
  const fw=Math.round(FW()*P.scale),fh=Math.round(FH()*P.scale),n=frameCount();
  const cols=Math.max(1,Math.min(n,Math.ceil(Math.sqrt(n*fw*fh)/fw))),rows=Math.ceil(n/cols);
  return{fw,fh,n,cols,rows,w:cols*fw,h:rows*fh};
}
function stats(){
  if(!IMG.src)return;const L=sheetLayout(),n=S.parts.length;
  let h="Картинка <b>"+S.W+"×"+S.H+"</b>";
  if(FALL.includes(P.fx))h+=" · "+(P.fx==="crack"?"осколков":"частиц")+" <b>"+n+"</b>";
  h+=" · длительность <b>"+S.duration.toFixed(2)+" c</b> · спрайт-лист <b>"+L.n+"</b> кадров, <b>"+L.w+"×"+L.h+"</b>";
  if(FX[P.fx].spine&&FALL.includes(P.fx)){const per=P.fx==="crack"?900:760+(P.tintAmt>0?260:0)+(P.round>0?330:0)+(P.punch>0?120:0)+(P.pspin>0?70:0),nb=S.blobs.length,mb=(n*per+S.blobs.reduce((m,q)=>m+(q.wob?1350:950),0))/1e6,nt=n+nb; // sparks and flames go in as a bone with two slots each
    h+=" · Spine: <b>"+(nt+1)+"</b> костей, ≈<b>"+mb.toFixed(2)+" МБ</b> JSON — "+(nt<=300?"лёгкий":nt<=800?"средний":"<span class='warn'>тяжёлый, уменьши «Макс. частиц»"+(nb?" или число искр и языков":"")+"</span>")}
  if(L.w>8192||L.h>8192)h+=$("pack").checked?" · <span class='warn'>одним листом больше 8192 — выгрузится несколькими листами</span>":" · <span class='warn'>лист больше 8192 — уменьши Scale или FPS или включи плотную упаковку</span>";
  if(PQ<1)h+=" · превью <b>"+Math.round(PQ*100)+"%</b> — качество снижено ради плавности, на паузе и в экспорте полное";$("stats").innerHTML=h;
}

/* ---------- controls ---------- */
let dirty=false;
function changed(){if(typeof histMark==="function")histMark();CTX[cur].dirty=true;CTX[cur].poster=true;if(typeof edit!=="undefined"&&edit&&CTX[edit]){CTX[edit].dirty=true;CTX[edit].poster=true}if(dirty)return;dirty=true;requestAnimationFrame(flush)}
// runs before the picture of the same frame is drawn
function flush(){if(!dirty)return;dirty=false;ensure(cur);stats();fit();if(typeof tlBuild==="function")tlBuild()}
const nice=v=>Math.abs(v)>=10?Math.round(v):Math.round(v*10)/10;
function fitScale(){if(FX[cur]?.sp)return;let g=0;while(P.scale>0.25&&g++<40){const L=sheetLayout();if(L.w<=8192&&L.h<=8192)break;P.scale-=0.25}}
function applyFx(fx){
  const c=CTX[fx],p=c.P,pr=FX[fx].preset,keep={scale:p.scale,fps:p.fps,smooth:p.smooth};Object.assign(p,BASE,pr,keep);if(FX[fx].toon||fx==="blast")Object.assign(p,PAL[p.toonPal]);
  for(const k of PXKEYS)p[k]=nice(p[k]*IMG.K);if("pad" in pr){p.pad=Math.round(pr.pad*IMG.K);p.soft=Math.round(pr.soft*IMG.K)}p.padX=p.padY=p.pad;c.dirty=true;c.poster=true;
}
function rescaleFx(fx,r){const c=CTX[fx],p=c.P;for(const k in p)if(pxKey(k)&&typeof p[k]==="number")p[k]=k==="pad"||k==="padX"||k==="padY"||k==="soft"?Math.round(p[k]*r):nice(p[k]*r);c.dirty=true;c.poster=true}
// eyedropper: the browser's screen picker where it exists, otherwise one click on the stage
let pickOff=null;
async function pickColor(set){
  if(window.EyeDropper){try{const r=await new EyeDropper().open(),m=/^#[0-9a-f]{6}/i.exec(r.sRGBHex||"");if(m){set(m[0].toLowerCase());return}}catch(e){if(e&&e.name==="AbortError")return}}
  const v=$("view");if(pickOff)pickOff();toast("Кликните по сцене, чтобы взять цвет");v.classList.add("pick");
  const off=()=>{pickOff=null;v.classList.remove("pick");v.removeEventListener("click",h,true);document.removeEventListener("keydown",esc,true)},esc=e=>{if(e.key==="Escape")off()},
    h=e=>{e.preventDefault();e.stopPropagation();off();const r=cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*cv.width),y=Math.floor((e.clientY-r.top)/r.height*cv.height);
      if(x<0||y<0||x>=cv.width||y>=cv.height)return toast("Мимо картинки — цвет не взят",1);const p=cv.getContext("2d").getImageData(x,y,1,1).data;if(p[3]<12)return toast("Здесь прозрачно — цвет не взят",1);
      set("#"+[p[0],p[1],p[2]].map(n=>n.toString(16).padStart(2,"0")).join(""))};
  pickOff=off;v.addEventListener("click",h,true);document.addEventListener("keydown",esc,true)}
function defaultsOf(fx){const pr=FX[fx].preset,d=Object.assign({},BASE,pr);if(FX[fx].toon||fx==="blast")Object.assign(d,PAL[d.toonPal]);
  for(const k of PXKEYS)d[k]=nice(d[k]*IMG.K);if("pad" in pr){d.pad=Math.round(pr.pad*IMG.K);d.soft=Math.round(pr.soft*IMG.K)}d.padX=d.padY=d.pad;return d}
let DEF={};
function addRow(host,it){
  const d=document.createElement("div");
  if(Array.isArray(it)){
    const [k,label,min,mx,step]=it,max=PXKEYS.includes(k)||k==="pad"||k==="padX"||k==="padY"||k==="soft"?Math.max(mx,Math.ceil((+P[k]||0)*2)):mx,short=label.replace(/\s*\(.*\)\s*$/,"");d.className="row";d.title=label;
    d.innerHTML="<label for='r_"+k+"'></label><input type='range' id='r_"+k+"' min='"+min+"' max='"+max+"' step='"+step+"' value='"+P[k]+"' tabindex='-1'><span class='stp'><button type='button' class='dec' aria-label='Меньше' tabindex='-1'>−</button><input type='number' class='num' min='"+min+"' step='"+step+"' value='"+P[k]+"'><button type='button' class='inc' aria-label='Больше' tabindex='-1'>+</button></span><button class='rst' aria-label='Вернуть значение по умолчанию' title='Вернуть значение по умолчанию'>↺</button>";
    const lb=d.children[0],rg=d.children[1],nm=d.querySelector(".num"),rs=d.querySelector(".rst"),bigStep=Math.max(step,Math.round((max-min)/40/step)*step),dv=DEF[k],dec=(String(step).split(".")[1]||"").length;lb.textContent=short;nm.setAttribute("aria-label",label);
    const mark=()=>{d.classList.toggle("mod",typeof dv==="number"&&Math.abs(P[k]-dv)>1e-9);const pn=Math.max(0,Math.min(1,(P[k]-min)/(max-min||1)));rg.style.setProperty("--p",pn*100+"%");rg.style.setProperty("--pn",pn)};
    const set=v=>{v=Math.max(min,+(+v).toFixed(dec+2));P[k]=v;rg.value=v;nm.value=v;mark();changed()};
    rg.oninput=()=>set(parseFloat(rg.value));
    d.querySelector(".dec").onclick=e=>set(Math.max(min,P[k]-(e.shiftKey?step:bigStep)));d.querySelector(".inc").onclick=e=>set(Math.min(Math.max(max,P[k]),P[k]+(e.shiftKey?step:bigStep)));
    nm.onchange=()=>{const v=parseFloat(nm.value),cap=max*(PXKEYS.includes(k)?4:2);if(isFinite(v)&&v>=min)set(Math.min(cap,v));else nm.value=P[k]};
    rs.onclick=()=>{if(typeof dv==="number")set(dv)};lb.ondblclick=rs.onclick;
    // drag the label left/right to scrub the value, like in design tools
    lb.onpointerdown=e=>{if(e.button||e.pointerType==="touch")return;const x0=e.clientX,v0=P[k];let moved=false;lb.setPointerCapture(e.pointerId);
      lb.onpointermove=m=>{const dx=m.clientX-x0;if(!moved&&Math.abs(dx)<3)return;moved=true;document.body.classList.add("scrub");set(Math.min(Math.max(max,v0),Math.round((v0+dx*(max-min)/(m.shiftKey?1200:300))/step)*step))};
      lb.onpointerup=lb.onpointercancel=()=>{lb.onpointermove=null;document.body.classList.remove("scrub");if(moved)e.preventDefault()}};
    mark();
  }else if(it.type==="check"){
    d.className="chk";d.innerHTML="<input type='checkbox' id='c_"+it.k+"'"+(P[it.k]?" checked":"")+"><label for='c_"+it.k+"'>"+it.l+"</label>";
    d.children[0].onchange=e=>{P[it.k]=e.target.checked;if(it.k==="reverse")buildPanel();changed()};
  }else{
    d.className="line";
    if(it.type==="color"){d.className="line col";d.innerHTML="<label for='c_"+it.k+"'>"+it.l+"</label><span class='colbox'><input type='color' id='c_"+it.k+"'><code></code><button type='button' class='ic pip' aria-label='Пипетка' title='Пипетка: взять цвет с экрана'><svg viewBox='0 0 20 20' aria-hidden='true'><path d='M12.5 4.5l3 3M11 6l3 3-6.8 6.8-3.4.6.6-3.4z'/><path d='M13.2 3.8a1.6 1.6 0 0 1 2.3 0l.7.7a1.6 1.6 0 0 1 0 2.3L14.5 8.5l-3-3z'/></svg></button></span>";
      const ci=d.querySelector("input"),code=d.querySelector("code"),tgt=P,setC=v=>{tgt[it.k]=v;ci.value=v;code.textContent=v.toUpperCase();changed()};ci.value=P[it.k];code.textContent=String(P[it.k]).toUpperCase();ci.oninput=()=>setC(ci.value);d.querySelector(".pip").onclick=()=>pickColor(setC);host.appendChild(d);return}
    d.innerHTML="<label for='c_"+it.k+"'>"+it.l+"</label>"+(it.type==="color"?"<input type='color' id='c_"+it.k+"'>":"<select id='c_"+it.k+"'>"+it.opts.map(o=>"<option value='"+o[0]+"'"+(P[it.k]===o[0]?" selected":"")+">"+o[1]+"</option>").join("")+"</select>");
    if(it.type==="color")d.children[1].value=P[it.k];d.children[1].oninput=e=>{P[it.k]=e.target.value;if(it.pal){Object.assign(P,PAL[P.toonPal]);P.toonLineW=nice(P.toonLineW*IMG.K);buildPanel()}if(it.mode){P.toonBehind=["perim","ignite"].includes(P.toonMode);buildPanel()}changed()};
  }
  host.appendChild(d);
}
const ACC={};
function setFilter(){const q=$("sq").value.trim().toLowerCase();$("sq").closest(".pane").classList.toggle("found",!!q);document.querySelectorAll("#ctrls .acc").forEach(a=>{let n=0;a.lastChild.childNodes.forEach(r=>{const ok=!q||r.textContent.toLowerCase().includes(q);r.hidden=!ok;if(ok)n++});a.hidden=!n;if(q&&n)a.open=true})}
function buildPanel(){
  use(cur);if(edit&&!(FX[edit]&&layParse(P.lay).some(l=>l.fx===edit)))edit=null;if(edit){use(edit);padNorm()}
  const host=$("ctrls"),sc=host.closest(".insp"),at=host.fx===P.fx?sc.scrollTop:-1;host.fx=P.fx;host.innerHTML="";DEF=defaultsOf(P.fx);
  if(edit){const b=document.createElement("div");b.className="edbar";b.innerHTML="<span></span><button type='button' class='sec'>К основному</button>";b.firstChild.textContent="Слой: "+FX[edit].name;b.lastChild.onclick=()=>{edit=null;buildPanel()};host.appendChild(b)}
  const gk=FX[P.fx].toon?"toon":FX[P.fx].tf?"tf":FX[P.fx].kit?"kit":FX[P.fx].sp?"sp":P.fx;let gi=0;for(const g of GROUPS){if((g.fx&&!g.fx.includes(gk))||(gk==="sp"&&g.t==="Движение"))continue;const d=document.createElement("details");d.className="acc";d.open=g.t in ACC?ACC[g.t]:(gi<3||!matchMedia("(max-width:860px)").matches);gi++;
    d.innerHTML="<summary></summary><div></div>";d.firstChild.textContent=g.t;d.ontoggle=()=>{ACC[g.t]=d.open};host.appendChild(d);for(const it of g.items){if(SPFX[FX[P.fx].sp]?.m.coin&&["kOnly","spBehind"].includes(it.k)||SPFX[FX[P.fx].sp]?.m.element&&Elements.skip(SPFX[FX[P.fx].sp],it.k??it[0]))continue;addRow(d.lastChild,it)}if(g.note&&SPFX[FX[P.fx].sp]?.m.element){const n=document.createElement("p");n.className="hint";n.textContent=g.note;d.lastChild.prepend(n)}}
  {const rx=host.querySelector("#r_padX"),ry=host.querySelector("#r_padY");if(rx&&ry){const a=rx.closest(".row"),b=ry.closest(".row"),pair=document.createElement("div");pair.className="padpair";a.before(pair);pair.append(a,b);
    a.firstChild.insertAdjacentHTML("afterbegin","<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M3 10h14M6 7l-3 3 3 3M14 7l3 3-3 3'/></svg>");b.firstChild.insertAdjacentHTML("afterbegin","<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M10 3v14M7 6l3-3 3 3M7 14l3 3 3-3'/></svg>");
    const lk=document.createElement("button");lk.type="button";lk.className="padlink";const on=()=>P.padLink!==false,draw=()=>{lk.setAttribute("aria-pressed",on());lk.title=on()?"Ширина и высота связаны — нажмите, чтобы менять отдельно":"Ширина и высота отдельно — нажмите, чтобы связать";lk.setAttribute("aria-label",lk.title);lk.innerHTML=on()?"<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M8 6.5V5a2 2 0 0 1 4 0v1.5M8 13.5V15a2 2 0 0 0 4 0v-1.5M10 7.5v5'/></svg>":"<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M8 6.5V5a2 2 0 0 1 4 0v1.5M8 13.5V15a2 2 0 0 0 4 0v-1.5'/></svg>"};
    const put=(row,k)=>{const rg=row.querySelector("input[type=range]"),nm=row.querySelector(".num"),pn=Math.max(0,Math.min(1,(P[k]-rg.min)/((rg.max-rg.min)||1)));if(+rg.max<P[k])rg.max=P[k];rg.value=P[k];nm.value=P[k];rg.style.setProperty("--p",pn*100+"%");rg.style.setProperty("--pn",pn)};
    lk.onclick=()=>{P.padLink=!on();if(on()){P.padY=P.padX;put(b,"padY");changed()}draw()};draw();pair.appendChild(lk);
    ["input","change","click","pointermove"].forEach(n=>pair.addEventListener(n,e=>{if(!on()||e.target.closest(".padlink"))return;const src=e.target.closest(".row");if(src===a&&P.padY!==P.padX){P.padY=P.padX;put(b,"padY");changed()}else if(src===b&&P.padX!==P.padY){P.padX=P.padY;put(a,"padX");changed()}}))}}
  Elements.panel(host,edit);
  if(FX[P.fx].sp&&!SPFX[FX[P.fx].sp].m.element){spPanel(host);const E=SPFX[FX[P.fx].sp];if(E?.m.coin&&E.K&&!edit)coinControls(E,host,true)}use(cur);
  setFilter();buildExportPanel();
  if(at>=0&&sc.scrollTop!==at)sc.scrollTo({top:at,behavior:"instant"}); // the panel stays where it was when it is built again
  if(typeof tlBuild==="function")tlBuild();
}
function buildExportPanel(){
  const f=FX[P.fx],ex=$("c_export");ex.innerHTML="";$("sp-scale").replaceChildren();addRow($("sp-scale"),["scale","Scale",0.25,8,0.25]);addRow(ex,["fps","Кадров в секунду",8,60,1]);addRow(ex,{k:"gifColors",l:"Цветов в GIF",type:"select",opts:[["256","256"],["128","128"],["64","64"],["32","32"],["16","16"],["8","8"]]});
  $("ex_spine").disabled=false;{const sq=$("spSeq"),nat=!!f.spine&&!revOn();sq.closest("label").hidden=!!f.sp;sq.disabled=!nat;if(!nat)sq.checked=true}$("ex_json").disabled=!(f.raw||f.sp)||revOn();
  $("spnote").textContent=(revOn()?"В режиме «задом наперёд» работает только спрайт-лист. ":"")+(FX[P.fx].sp?"Spine сохраняет правки анимаций и слотов. Положение, размер, общий оттенок и свечение попадают только в спрайт-лист, GIF и видео.":FX[P.fx].kit?"VFX-пресет рисуется процедурно и выгружается спрайт-листом. С галочкой «Только эффект» получается чистый слой эффекта без символа.":FX[P.fx].tf?"В Spine уходит всё: кость картинки с ключами сдвига, масштаба, поворота, наклона (shear) и затемнения и кость мягкой тени. Наклон сверен с рантаймом Spine 4.2.":FX[P.fx].toon?"Огонь рисуется процедурно и выгружается спрайт-листом. С галочкой «Только огонь» получается отдельный слой — клади его под символ или поверх.":{
    toon:"Мультяшный огонь рисуется процедурно и выгружается спрайт-листом. С галочкой «Только огонь» получается отдельный слой.",
    glint:"Блики выгружаются спрайт-листом. С галочкой «Только блик» получается отдельный слой — накладывай его в режиме Add.",
    crack:"В Spine уходят осколки с падением и вращением, тряска и оттяжка (кость shake над осколками), трещины (пока растут — короткой последовательностью картинок, потом своей картинкой на каждом осколке, со свечением и белой серединкой) и свет за картинкой (каждый луч — своя кость, вращается и растёт, плюс мягкий круг).",
    pop:"В Spine уходит картинка с ключами масштаба и поворота и белая вспышка (вторая копия картинки, additive, двухцветная окраска; без tint black она просто высветлит картинку). Кольцо и лучи — костями: кольцо из коротких полосок на кости радиуса, лучи — капсулы, обводка — тёмная копия под ними.",
    puff:"Пуф рисуется процедурно и выгружается спрайт-листом.",
    blast:"Огненный удар рисуется процедурно и выгружается спрайт-листом. Это цикл с паузой.",
    slash:"В Spine уходят две половины с разлётом и вращением, белая вспышка в момент разреза (копии половин, additive, двухцветная окраска) и искры разреза (additive-слоты). Клинок — слот blade с картинкой на каждый кадр (30 в секунду), раскалённый край — своя картинка на каждой половине с ключами прозрачности, мерцает как в превью.",
    stars:"В Spine уходит всё: картинка и звёзды отдельными картинками, по кости на звезду.",
    aura:"В Spine уходит всё: символ, мягкие волны и бегущий по контуру свет. Волны используют одну текстуру.",
    dissolve0:"",
    dissolve:"В Spine уходят частицы целиком, свечение — размытым двойником каждой частицы (additive-слот с картинкой _glow, цвет — средний цвет частицы с окраской), мерцание — ступенчатыми ключами прозрачности."}[P.fx]||
    "В Spine уходят частицы (движение, окраска, размер, вращение, скругление), свечение — размытым двойником каждой частицы (additive-слот с картинкой _glow, цвет — средний цвет частицы с окраской), языки пламени и искры — additive-слотами (кость на каждый). Окраска двухцветная (tint black); без неё в движке частицы будут темнее. Молнии электрической волны — additive-слотом bolts: картинка на каждый такт мерцания молний, кость следует за фронтом. Мерцание частиц — ступенчатыми ключами прозрачности, 24 раза в секунду, как в превью.");
  if(layParse(P.lay).length)$("spnote").textContent+=" Слои с таймлайна попадают в спрайт-лист, GIF, видео и покадровый Spine — там каждый слой своими слотами, с режимом наложения и прозрачностью слоя; в Spine костями и JSON частиц уходит только основной эффект.";
  window.refreshExport?.();
}
for(const k in FX){const o=document.createElement("option");o.value=k;o.hidden=!!FX[k].retired;o.textContent=FX[k].name;$("fx").appendChild(o)}
$("fx").onchange=e=>selectFx(e.target.value);$("fxname").textContent=FX[cur].name;
$("sq").oninput=setFilter;
// resets the effect being edited (a layer in layer mode); the timeline layers of the main effect stay
$("reset").onclick=()=>{const tg=edit&&CTX[edit]?edit:cur,lay=CTX[cur].P.lay;applyFx(tg);if(tg===cur)CTX[cur].P.lay=lay;use(cur);ensure(cur);fitScale();buildPanel();changed()};
$("fold").onclick=()=>{const ds=[...document.querySelectorAll("#ctrls .acc")],open=ds.some(d=>d.open);ds.forEach(d=>{d.open=!open})};
/* ---------- resizable panels ---------- */
{const LS="cvfx.layout.v1",app=$("app"),root=document.documentElement,lim={lw:[180,520,264],rw:[240,560,320],vh:[20,70,38]};let L={};try{L=JSON.parse(localStorage.getItem(LS)||"{}")||{}}catch(e){}
  const apply=()=>{for(const k in lim){const v=L[k];if(typeof v==="number")root.style.setProperty("--"+k,Math.max(lim[k][0],Math.min(lim[k][1],v))+(k==="vh"?"dvh":"px"));else root.style.removeProperty("--"+k)}fit()};
  const store=()=>{try{localStorage.setItem(LS,JSON.stringify(L))}catch(e){}},cl=(k,v)=>Math.max(lim[k][0],Math.min(lim[k][1],v));
  const hook=(el,key,sign)=>{el.onpointerdown=e=>{if(e.button)return;e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add("on");document.body.classList.add("drag");
      const p0=key==="vh"?e.clientY:e.clientX,v0=key==="vh"?$("view").offsetHeight/innerHeight*100:typeof L[key]==="number"?L[key]:lim[key][2];
      el.onpointermove=m=>{const d=(key==="vh"?m.clientY:m.clientX)-p0;L[key]=cl(key,key==="vh"?v0+d/innerHeight*100:v0+d*sign);apply()};
      el.onpointerup=el.onpointercancel=()=>{el.onpointermove=null;el.classList.remove("on");document.body.classList.remove("drag");store()}};
    el.ondblclick=()=>{delete L[key];apply();store()};
    el.onkeydown=e=>{if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;e.preventDefault();L[key]=cl(key,(typeof L[key]==="number"?cl(key,L[key]):lim[key][2])+(e.key==="ArrowRight"?16:-16)*sign);apply();store()}};
  hook($("rzL"),"lw",1);hook($("rzR"),"rw",-1);hook($("rzV"),"vh",1);apply()}
setTab(matchMedia("(max-width:860px)").matches?"lib":"set");

/* ---------- toast, user presets, import ---------- */
let toastT=0;function toast(t,err){const el=$("toast");el.textContent=t;el.className="on"+(err?" err":"");clearTimeout(toastT);toastT=setTimeout(()=>{el.className=""},err?5200:2600)}
const PKEY="cvfx.presets.v1",PSKIP=["fx","scale","fps","smooth","kit","sp"],pxKey=k=>PXKEYS.includes(k)||k==="pad"||k==="padX"||k==="padY"||k==="soft";let UP=[];
try{const v=JSON.parse(localStorage.getItem(PKEY)||"[]");if(Array.isArray(v))UP=v}catch(e){}
// another tab may have saved presets since this one started: read them again before every change, and follow changes made there
const pLoad=()=>{try{const v=JSON.parse(localStorage.getItem(PKEY)||"[]");if(Array.isArray(v))UP=v}catch(e){}};
addEventListener("storage",e=>{if(e.key===PKEY){const sel=$("upre").value;pLoad();pList(sel)}});
const pStore=()=>{try{localStorage.setItem(PKEY,JSON.stringify(UP))}catch(e){toast("Браузер не дал сохранить пресет",1)}};
// pixel values are stored relative to the reference image size so a preset fits any picture
// presets and settings links: the main effect's values, plus each timeline layer's own values (in layP), so the layers come back as tuned
function snapOf(p){const o={};for(const k in p){const v=p[k],t=typeof v;if(PSKIP.includes(k)||(t!=="number"&&t!=="string"&&t!=="boolean"))continue;o[k]=pxKey(k)&&t==="number"?+(v/IMG.K).toFixed(3):v}return o}
function snap(){const p=CTX[cur].P,o=snapOf(p),lp={};for(const l of layParse(p.lay))if(CTX[l.fx]&&CTX[l.fx].P!==p)lp[l.fx]=snapOf(CTX[l.fx].P);if(Object.keys(lp).length)o.layP=JSON.stringify(lp);return o}
// what the panel allows for each setting: a number within the slider's range (typed values may go to twice its end, sizes in px further, since their slider grows with the value,
// for this picture's scale), a choice from the list. A link or preset from elsewhere is held to the same, so one bad value can't freeze the tab
const RANGES=Object.create(null),grpKind=fx=>{const f=FX[fx]||{};return f.toon?"toon":f.tf?"tf":f.kit?"kit":f.sp?"sp":fx},
  rangeOf=(fx,k)=>{const gk=grpKind(fx);let R=RANGES[gk];if(!R){R=RANGES[gk]=Object.create(null);for(const g of GROUPS){if((g.fx&&!g.fx.includes(gk))||(gk==="sp"&&g.t==="Движение"))continue;for(const it of g.items){
    if(Array.isArray(it)){const [kk,,lo,hi]=it,r=R[kk];R[kk]=r&&r.lo!=null?{lo:Math.min(r.lo,lo),hi:Math.max(r.hi,hi)}:{lo,hi}}
    else if(it&&it.type==="select"&&Array.isArray(it.opts)){const r=R[it.k]||(R[it.k]={opts:new Set()});if(r.opts)for(const q of it.opts)r.opts.add(q[0])}}}}return R[k]};
function applyVals(p,o){for(const k in o){if(!own(o,k)||!own(p,k)||PSKIP.includes(k)||typeof o[k]!==typeof p[k]||(typeof o[k]==="number"&&!isFinite(o[k])))continue;const r=rangeOf(p.fx,k);
  if(r&&r.opts&&typeof o[k]==="string"&&!r.opts.has(o[k]))continue;if(typeof p[k]==="string"&&HEX.test(p[k])&&!HEX.test(o[k]))continue;/* a colour stays a colour */let v=pxKey(k)&&typeof o[k]==="number"?nice(o[k]*IMG.K):o[k];
  if(r&&r.lo!=null&&typeof v==="number")v=Math.max(r.lo,Math.min(r.hi*(pxKey(k)?16*Math.max(1,IMG.K):2),v));p[k]=v}if("pad" in o&&!("padX" in o)){const r=rangeOf(p.fx,"padX");let v=p.pad;if(typeof v==="number"&&isFinite(v)){if(r&&r.lo!=null)v=Math.max(r.lo,Math.min(r.hi*16*Math.max(1,IMG.K),v));p.pad=p.padX=p.padY=v}}}
const HEX=/^#[0-9a-f]{6}$/i;
// a settings link carries only what differs from the effect's defaults (marked _d): the effect is reset first, then those values go on top
function snapDiff(fx,o){const d=snapOf(defaultsOf(fx)),out={_d:1};for(const k in o)if(k==="layP"||!(k in d)||d[k]!==o[k])out[k]=o[k];return out}
function linkSnap(){const o=snapDiff(cur,snap());if(typeof o.layP==="string"){const lp=JSON.parse(o.layP),ld={};for(const fx in lp)ld[fx]=snapDiff(fx,lp[fx]);o.layP=JSON.stringify(ld)}return o}
function applySnap(o){const p=CTX[cur].P;if(o._d===1)applyFx(cur);applyVals(p,o);if(typeof o.layP==="string"){let lp={};try{lp=JSON.parse(o.layP)||{}}catch(e){}for(const fx in lp)if(own(lp,fx)&&own(CTX,fx)&&CTX[fx].P!==p&&lp[fx]&&typeof lp[fx]==="object"){if(lp[fx]._d===1)applyFx(fx);applyVals(CTX[fx].P,lp[fx]);CTX[fx].dirty=true;CTX[fx].poster=true}}use(cur);buildPanel();changed()}
// undo / redo of the effect's settings: one snapshot per effect after each pause in editing (0.4 s), up to 100 steps; Ctrl/⌘+Z back, Ctrl/⌘+Shift+Z or Ctrl+Y forward.
// A change of picture or effect is not a step: each effect keeps its own history for this visit
const HIST=Object.create(null);let histT=0,histOff=false;
// exact values, not the rounded link form: px values are kept with the picture's scale so a later picture change still restores the same look
function histSnap(){const raw=p=>{const o={};for(const k in p){const v=p[k],t=typeof v;if(k!=="fx"&&(t==="number"||t==="string"||t==="boolean"))o[k]=v}return o},p=CTX[cur].P,o={K:IMG.K,fx:{[cur]:raw(p)}};for(const l of layParse(p.lay))if(CTX[l.fx]&&CTX[l.fx].P!==p)o.fx[l.fx]=raw(CTX[l.fx].P);return o}
function histPut(o){const f=IMG.K/(o.K||IMG.K),p0=CTX[cur].P;for(const fx in o.fx){if(!CTX[fx])continue;const p=CTX[fx].P,q=o.fx[fx];for(const k in q)if(own(p,k)&&typeof p[k]===typeof q[k])p[k]=pxKey(k)&&typeof q[k]==="number"&&f!==1?q[k]*f:q[k];if(p!==p0){CTX[fx].dirty=true;CTX[fx].poster=true}}use(cur);buildPanel();changed()}
function histRec(){clearTimeout(histT);histT=0;if(histOff||!cur||!CTX[cur])return;const h=HIST[cur]||(HIST[cur]={s:[],i:-1}),j=JSON.stringify(histSnap());if(h.s[h.i]===j)return histUpd();h.s.length=h.i+1;h.s.push(j);if(h.s.length>100)h.s.shift();h.i=h.s.length-1;histUpd()}
function histUpd(){const h=HIST[cur],u=$("undo"),r=$("redo");if(u)u.disabled=!(h&&h.i>0)&&!histT;if(r)r.disabled=!(h&&h.i<h.s.length-1)||!!histT}
function histMark(){if(histOff)return;clearTimeout(histT);histT=setTimeout(histRec,400);histUpd()}
function histGo(d){if(histT)histRec();const h=HIST[cur];if(!h||h.i+d<0||h.i+d>=h.s.length){toast(d<0?"Отменять больше нечего":"Повторять больше нечего");return false}
  h.i+=d;histOff=true;try{histPut(JSON.parse(h.s[h.i]))}finally{histOff=false}histUpd();toast(d<0?"Отменено":"Повторено");return true}
{const b=$("preBox");addEventListener("pointerdown",e=>{if(b.open&&!b.contains(e.target))b.open=false});b.addEventListener("keydown",e=>{if(e.key==="Escape"&&b.open){e.stopPropagation();b.open=false;b.firstElementChild.focus()}})}
$("undo").onclick=()=>{if(!busy)histGo(-1)};$("redo").onclick=()=>{if(!busy)histGo(1)};
document.addEventListener("keydown",e=>{const lk=/^[a-z]$/i.test(e.key||"")?e.key.toLowerCase():e.code==="KeyZ"?"z":e.code==="KeyY"?"y":""; // the letter on the key (German Z/Y, French W/Z), the position for other alphabets
  if(busy||!(e.metaKey||e.ctrlKey)||e.altKey||(lk!=="z"&&lk!=="y"))return;const t=e.target,tag=t.tagName;
  if(tag==="TEXTAREA"||t.isContentEditable||(tag==="INPUT"&&!/^(range|checkbox|radio|color|button|submit|file)$/.test(t.type))||(t.closest&&t.closest("dialog"))||(()=>{try{return!!document.querySelector("dialog:modal")}catch(x){return false}})())return; // typing keeps the browser's own undo
  e.preventDefault();histGo(lk==="y"||e.shiftKey?1:-1)});
function pList(sel){const s=$("upre"),mine=UP.filter(p=>p.fx===cur);s.innerHTML="";const o0=document.createElement("option");o0.value="";o0.textContent=mine.length?"Выбрать пресет ("+mine.length+")":"Для этого эффекта пресетов нет";s.appendChild(o0);
  mine.forEach(p=>{const o=document.createElement("option");o.value=p.id;o.textContent=p.name;s.appendChild(o)});s.value=sel&&mine.some(p=>p.id===sel)?sel:"";$("pdel").disabled=!s.value;$("pcount").textContent=mine.length||""}
$("upre").onchange=e=>{const p=UP.find(p=>p.id===e.target.value);$("pdel").disabled=!p;if(p){applySnap(p.params);$("pname").value=p.name}};
// Save updates the preset picked in the list (and renames it to the name typed); with none picked it makes a new one, numbered if the name is taken
const pFree=(name,skip)=>{let n=name,i=2;while(UP.some(q=>q.fx===cur&&q.name===n&&q!==skip))n=name+" ("+(i++)+")";return n};
$("psave").onclick=()=>{const sel=$("upre").value;pLoad();const typed=$("pname").value.trim();let p=sel&&UP.find(q=>q.id===sel&&q.fx===cur);
  if(p){p.name=pFree(typed||p.name,p);p.params=snap()}else{p={id:"p"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),fx:cur,name:pFree(typed||FX[cur].name+" — мой"),params:snap()};UP.push(p)}
  pStore();pList(p.id);$("pname").value=p.name;toast("Пресет «"+p.name+"» сохранён")};
$("pdel").onclick=()=>{const id=$("upre").value;pLoad();const p=UP.find(p=>p.id===id);if(!p)return;UP=UP.filter(q=>q!==p);pStore();pList();toast("Пресет «"+p.name+"» удалён")};
$("pdl").onclick=()=>{const name=$("pname").value.trim()||FX[cur].name,o={type:"cvfx-preset",version:1,fx:cur,name,params:snap()};
  save(new Blob([JSON.stringify(o,null,2)],{type:"application/json"}),(clean(name)||clean(cur))+".preset.json").then(()=>toast("Файл пресета скачан")).catch(e=>toast(e.message,1))};
const UNZIP_MAX=256*1048576;
async function unzip(buf){const dv=new DataView(buf),u8=new Uint8Array(buf),out={};let p=buf.byteLength-22;while(p>=0&&dv.getUint32(p,true)!==0x06054b50)p--;if(p<0)throw new Error("это не zip-архив");
  const n=dv.getUint16(p+10,true);let o=dv.getUint32(p+16,true);const dec=new TextDecoder();
  // names without the UTF-8 flag: macOS writes UTF-8 anyway, Windows' own zip writes Cyrillic in code page 866
  const utf=new TextDecoder("utf-8",{fatal:true});let dos=null;try{dos=new TextDecoder("ibm866")}catch(e){}
  // a broken or hostile archive can unpack to gigabytes: stop at UNZIP_MAX bytes in all instead of filling the tab's memory
  let left=UNZIP_MAX;const big=()=>new Error("архив слишком большой после распаковки (больше "+Math.round(UNZIP_MAX/1048576)+" МБ)");
  const inflate=async raw=>{const rd=new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(),parts=[];let len=0;
    for(;;){const {done,value}=await rd.read();if(done)break;len+=value.length;left-=value.length;if(left<0){rd.cancel().catch(()=>{});throw big()}parts.push(value)}
    const r=new Uint8Array(len);let q=0;for(const v of parts){r.set(v,q);q+=v.length}return r};
  const nameOf=(b,fl)=>{if(fl&0x800||!dos)return dec.decode(b);try{return utf.decode(b)}catch(e){return dos.decode(b)}};
  for(let i=0;i<n;i++){if(dv.getUint32(o,true)!==0x02014b50)break;const method=dv.getUint16(o+10,true),cs=dv.getUint32(o+20,true),nl=dv.getUint16(o+28,true),el=dv.getUint16(o+30,true),cl=dv.getUint16(o+32,true),lo=dv.getUint32(o+42,true),name=nameOf(u8.subarray(o+46,o+46+nl),dv.getUint16(o+8,true));o+=46+nl+el+cl;
    if(name.endsWith("/")||name.startsWith("__MACOSX/"))continue;const ds=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true),raw=u8.subarray(ds,ds+cs);
    if(method===0){left-=raw.length;if(left<0)throw big();out[name]=raw}else if(method===8)out[name]=await inflate(raw)}
  return out}
function addLocalTile(id){applyFx(id);addTile(id);tiles[id].g=7;galSec[7].lastChild.appendChild(tiles[id].el);galFilter();selectFx(id)}
// ----- taking in effects: a file, several files, a folder or a zip, dropped on the preview or picked with "+"
const UDB={open(){return this.p||(this.p=new Promise((res,rej)=>{const r=indexedDB.open("cvfx",1);r.onupgradeneeded=()=>r.result.createObjectStore("fx",{keyPath:"id"});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
  async tx(mode,fn){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction("fx",mode),q=fn(t.objectStore("fx"));t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(t.error||new Error("aborted"))})},
  put(o){return this.tx("readwrite",s=>s.put(o))},del(id){return this.tx("readwrite",s=>s.delete(id))},all(){return this.tx("readonly",s=>s.getAll())}};
function askAdd(title,info){return new Promise(res=>{const d=$("fxdlg");if(d.open){toast("Сначала ответьте на открытый вопрос",1);return res(null)}$("fxh").textContent=title;$("fxtxt").textContent=info;d.returnValue="";d.onclose=()=>res(d.returnValue==="add"||d.returnValue==="once"?d.returnValue:null);d.showModal()})}
async function userSpine(rec,sel){const K=await spBuild(rec.json,rec.imgs),id=registerSp({id:rec.id,name:rec.name,duration:K.dur,group:"user"},K);
  if(K.anims.length>3&&!K.anims.some(a=>a.loop)){const first=(K.anims.find(a=>/^idle$/i.test(a.name))||K.anims[0]).name,v=JSON.stringify({solo:first});FX[id].preset.spEd=v;CTX[id].P.spEd=v;CTX[id].dirty=true}FX[id].user=rec.id;if(sel)addLocalTile(id);else{applyFx(id);addTile(id);tiles[id].g=7;galSec[7].lastChild.appendChild(tiles[id].el)}return id}
// a loaded preset never takes the place of an effect that is already there: its id gets a number
function userKit(rec,sel){let base=String(rec.json&&rec.json.id||"").replace(/[^a-zA-Z0-9_]/g,"_");if(!base){base="kit_"+String(rec.id||Date.now().toString(36)).replace(/[^a-zA-Z0-9_]/g,"_");rec.json=Object.assign({},rec.json,{id:base})}if(KIT[base]){let n=2;while(KIT[base+"_"+n])n++;rec.json=Object.assign({},rec.json,{id:base+"_"+n})}const r=addKit(Object.assign({},rec.json,{group:"user"})),id=registerKit(r.id);FX[id].user=rec.id;if(sel)addLocalTile(id);else{applyFx(id);addTile(id);tiles[id].g=7;galSec[7].lastChild.appendChild(tiles[id].el)}return r}
async function intakeFiles(files,hint){
  const names=Object.keys(files),proj=names.some(n=>/\.(spine|skel)$/i.test(n)),plural=(n,a,b,c)=>n+" "+(n%10===1&&n%100!==11?a:n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?b:c);
  let sp=await spRead(files,hint);if(!sp&&names.some(n=>/\.png$/i.test(n))&&(proj||names.filter(n=>/\.png$/i.test(n)).length>1||!names.some(n=>/\.json$/i.test(n))))sp=await seqRead(files,hint);
  if(!sp&&proj)throw new Error("это проект Spine (.spine) или бинарный .skel без картинок — их структуру редактор не читает. Экспортируйте из Spine JSON или положите рядом PNG");
  if(sp){const got=Object.keys(sp.bytes).length,info=sp.seq?"PNG-секвенции: "+sp.slots+" · кадров "+sp.frames+" · 30 к/с."+(proj?" Проект .spine прочитать нельзя: расположение, тайминги и наложение из него не перенесены, секвенции стоят по центру и играют с нуля — сдвиньте их на таймлайне. Для точного переноса экспортируйте из Spine JSON.":" Каждая папка — своя дорожка на таймлайне.")
      :"Spine "+sp.ver+" · "+plural(sp.anims,"анимация","анимации","анимаций")+" · "+plural(sp.slots,"слот","слота","слотов")+" · картинок "+got+" из "+sp.total+(sp.atlas?" (из атласа)":"")+(sp.lost.length?". Не найдены: "+sp.lost.slice(0,4).join(", ")+(sp.lost.length>4?" и ещё "+(sp.lost.length-4):"")+" — вместо них будут пустые рамки с крестом":"")+(sp.unsup&&sp.unsup.includes("constraints43")?". Ограничения в формате Spine 4.3 (IK, transform, physics и другие) превью пока не читает: кости, которые от них зависят, стоят без них":"")+". Можно править: анимации, слоты, цвет, положение.";
    const how=await askAdd("Добавить «"+sp.base.replace(/_/g," ")+"» в ваши эффекты?",info);
    if(!how)return;const rec={id:("u_"+sp.base).replace(/[^a-zA-Z0-9_]/g,"_"),kind:"spine",name:sp.base.replace(/_/g," "),json:sp.j,imgs:sp.bytes};
    if(SPFX[rec.id])rec.id+="_"+Date.now().toString(36);await userSpine(rec,true);if(how==="add"){try{await UDB.put(rec);toast("Эффект «"+rec.name+"» добавлен в ваши эффекты")}catch(e){toast("Эффект открыт, но браузер не дал его сохранить",1)}}else{FX["s_"+rec.id].user=null;toast("Эффект открыт до перезагрузки страницы")}return}
  const jn=Object.keys(files).filter(n=>/\.json$/i.test(n));if(!jn.length)throw new Error("не нашёл ни скелета Spine, ни JSON-пресета");
  {const ps=[];for(const n of jn){try{const q=JSON.parse(new TextDecoder().decode(files[n]));if(q&&q.type==="cvfx-preset")ps.push([n,q])}catch(e){}}
    if(ps.length>1){pLoad();let ok=0,last=null;const bad=[];for(const [n,q] of ps){if(!own(FX,q.fx)||!q.params||typeof q.params!=="object"){bad.push(n.split("/").pop());continue}
        const p={id:"p"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),fx:q.fx,name:String(q.name||n.split("/").pop().replace(/\.(preset\.)?json$/i,"")),params:q.params};UP.push(p);last=p;ok++}
      if(last){pStore();selectFx(last.fx);applySnap(last.params);pList(last.id);$("pname").value=last.name}
      return toast("Пресетов загружено: "+ok+(bad.length?", не подошли: "+bad.join(", "):""),bad.length?1:0)}}
  let o;try{o=JSON.parse(new TextDecoder().decode(files[jn[0]]))}catch(e){throw new Error("это не JSON-файл")}const fname=jn[0].split("/").pop().replace(/\.json$/i,"");
  if(o&&o.type==="cvfx-preset"){if(!own(FX,o.fx))throw new Error("В библиотеке нет эффекта «"+o.fx+"»");if(!o.params||typeof o.params!=="object")throw new Error("В файле нет настроек");
    const p={id:"p"+Date.now().toString(36),fx:o.fx,name:String(o.name||fname),params:o.params};selectFx(o.fx);applySnap(p.params);pLoad();UP.push(p);pStore();pList(p.id);$("pname").value=p.name;return toast("Пресет «"+p.name+"» загружен")}
  if(!o||!Array.isArray(o.layers))throw new Error("в JSON нет ни скелета Spine, ни слоёв пресета (layers)");
  const how=await askAdd("Добавить «"+(o.name||fname)+"» в ваши эффекты?","JSON-пресет · "+plural(o.layers.length,"слой","слоя","слоёв")+". Правятся общие настройки пресета: время, размер, цвета, свечение.");if(!how)return;
  const rec={id:"k_"+Date.now().toString(36),kind:"kit",name:o.name||fname,json:o},r=userKit(rec,true);
  if(how==="add"){try{await UDB.put(rec)}catch(e){}}else for(const k in FX)if(FX[k].user===rec.id)FX[k].user=null;
  toast(r.skipped.length?"Эффект загружен, пропущены неизвестные слои: "+r.skipped.join(", "):"Эффект загружен",r.skipped.length)}
async function intake(list){list=list.filter(x=>x.file&&!/(^|\/)(\.|__MACOSX)/.test(x.path));if(!list.length)return;
  if(!list.some(x=>/\.(zip|json|atlas|spine|skel)$/i.test(x.path))&&list.filter(x=>/\.png$/i.test(x.path)).length<2){const im=list.find(x=>/^image\//.test(x.file.type));return im?takeFile(im.file):toast("Не понял, что это: нужен zip, папка или файлы эффекта, либо картинка",1)}
  toast("Читаю файлы…");
  try{const files={},packs=[],nm=p=>p.split("/").pop().replace(/\.(zip|json|spine)$/i,"");
    for(const x of list){const buf=await x.file.arrayBuffer();if(/\.zip$/i.test(x.path)){const z=await unzip(buf),inner=Object.keys(z).filter(n=>/\.zip$/i.test(n)&&!/(^|\/)(\.|__MACOSX)/.test(n));
        if(inner.length&&!Object.keys(z).some(n=>/\.(json|png|spine)$/i.test(n)&&!/(^|\/)(\.|__MACOSX)/.test(n))){for(const n of inner){try{packs.push([await unzip(z[n].buffer.slice(z[n].byteOffset,z[n].byteOffset+z[n].byteLength)),nm(n)])}catch(e){}}}
        else if(list.filter(y=>/\.zip$/i.test(y.path)).length>1)packs.push([z,nm(x.path)]);else if(list.length>1)for(const n in z)files[nm(x.path)+"/"+n]=z[n];else Object.assign(files,z)}else files[x.path]=new Uint8Array(buf)}
    for(const n of Object.keys(files))if(/(^|\/)(\.|__MACOSX)/.test(n))delete files[n];
    if(Object.keys(files).length)await intakeFiles(files,nm(list[0].path.split("/")[0]||"effect"));
    for(const [f,n] of packs){for(const k of Object.keys(f))if(/(^|\/)(\.|__MACOSX)/.test(k))delete f[k];try{await intakeFiles(f,n)}catch(err){toast("«"+n+"»: "+err.message,1)}}}catch(err){toast("Не удалось загрузить: "+err.message,1)}}
async function importFile(f){if(f)return intake([{path:f.name,file:f}])}
function gather(dt){const out=[],ents=dt.items?[...dt.items].map(i=>i.kind==="file"&&i.webkitGetAsEntry?i.webkitGetAsEntry():null):[],flat=[...dt.files];
  const walk=async(en,path)=>{if(en.isFile)out.push({path:path+en.name,file:await new Promise((r,j)=>en.file(r,j))});else if(en.isDirectory){const rd=en.createReader();for(;;){const part=await new Promise((r,j)=>rd.readEntries(r,j));if(!part.length)break;for(const e of part)await walk(e,path+en.name+"/")}}};
  return (async()=>{if(ents.some(Boolean)){for(const en of ents)if(en)await walk(en,"")}else flat.forEach(f=>out.push({path:f.name,file:f}));return out})()}
function userDelete(k){if(typeof hov!=="undefined"&&hov===k)hov=null;const uid=FX[k].user;if(uid)UDB.del(uid).catch(()=>{});if(tiles[k]){if(tileIO)tileIO.unobserve(tiles[k].el);tiles[k].el.remove();delete tiles[k]}TABS.forEach(t=>{t.fx=t.fx.filter(x=>x!==k)});tabsSave();FAV.delete(k);
  const was=cur===k;if(was)selectFx(Object.keys(FX).find(x=>x!==k));delete FX[k];delete CTX[k];delete HIST[k];galFilter();toast("Эффект удалён из ваших")}
const USERS=UDB.all().then(async list=>{for(const rec of list||[]){try{if(rec.kind==="spine")await userSpine(rec,false);else userKit(rec,false)}catch(e){}}if(list&&list.length)galFilter()}).catch(()=>{});
// editing what the dropped Spine file contains: its animations and slots
function spPanel(host){const E=SPFX[FX[P.fx].sp],K=E&&E.K;if(!K||!K.names)return;const ed=JSON.parse(JSON.stringify(spEdits(E)||{}));ed.an=NOPROTO(ed.an);ed.sl=NOPROTO(ed.sl);
  // animation edits live on the timeline and may have changed since the panel was built: take them fresh, the panel owns only skin and slots
  const commit=()=>{let now={};try{now=JSON.parse(P.spEd||"{}")||{}}catch(e){}ed.an=NOPROTO(now.an);if(now.solo)ed.solo=now.solo;else delete ed.solo;for(const n in ed.an){const o=ed.an[n];if(!o.off&&(o.sp||1)===1&&!o.sh)delete ed.an[n]}for(const n in ed.sl){const o=ed.sl[n];if(!o.hide&&!o.c&&(o.a==null||o.a===1))delete ed.sl[n]}
    if(!Object.keys(ed.an).length)delete ed.an;if(!Object.keys(ed.sl).length)delete ed.sl;P.spEd=Object.keys(ed).length?JSON.stringify(ed):"";ed.an=ed.an||{};ed.sl=ed.sl||{};changed()};
  const sec=(title,n)=>{const d=document.createElement("details");d.className="acc";d.open=title in ACC?ACC[title]:n<=12;d.innerHTML="<summary></summary><div class='edlist'></div>";d.firstChild.textContent=title;const i=document.createElement("i");i.textContent=n;d.firstChild.appendChild(i);d.ontoggle=()=>{ACC[title]=d.open};host.appendChild(d);return d.lastChild};
  const num=(v,min,max,step,title,fn)=>{const i=document.createElement("input");i.type="number";i.className="num";i.min=min;i.max=max;i.step=step;i.value=v;i.title=title;i.setAttribute("aria-label",title);i.onchange=()=>{const x=Math.max(min,Math.min(max,parseFloat(i.value)||0));i.value=x;fn(x)};return i};
  const chk=(on,title,fn)=>{const c=document.createElement("input");c.type="checkbox";c.checked=on;c.title=title;c.setAttribute("aria-label",title);c.onchange=()=>fn(c.checked);return c};
  if(K.skinNames&&K.skinNames.length){const d=document.createElement("div");d.className="line";d.innerHTML="<label>Скин</label>";const s2=document.createElement("select");(K.skinNames).forEach(n=>{const o=document.createElement("option");o.value=o.textContent=n;s2.appendChild(o)});s2.value=ed.skin||K.skin;s2.setAttribute("aria-label","Скин");s2.onchange=()=>{ed.skin=s2.value;commit();buildPanel()};d.appendChild(s2);host.appendChild(d)}
  const Sx=sec("Слоты файла",K.names.length);Sx.insertAdjacentHTML("beforeend","<div class='edrow edhead sl'><span></span><span>Слот</span><span>Цвет</span><span>Непрозр.</span></div>");
  K.names.forEach(n=>{const o=()=>ed.sl[n]||(ed.sl[n]={}),c=ed.sl[n]||{},r=document.createElement("div");r.className="edrow sl";const nm=document.createElement("span");nm.textContent=n;nm.title=n;const col=document.createElement("input");col.type="color";col.value=c.c||"#ffffff";col.title="Оттенок слота (белый — без изменений)";col.setAttribute("aria-label","Оттенок слота");col.oninput=()=>{o().c=col.value.toLowerCase()==="#ffffff"?null:col.value;commit()};
    r.append(chk(!c.hide,"Показывать слот",v=>{o().hide=!v;commit()}),nm,col,num(c.a==null?1:c.a,0,1,0.05,"Непрозрачность",v=>{o().a=v;commit()}));Sx.appendChild(r)})}
async function spExport(){const E=SPFX[FX[P.fx].sp],K=E.K;if(!K||!K.raw)throw new Error("Эффект ещё загружается");const j=spBake(E),nm=clean(FX[P.fx].name)||"effect";
  return save(new Blob([JSON.stringify(j)],{type:"application/json"}),nm+".json")}
// a link that opens this effect with the current settings
$("plink").onclick=async()=>{const b=btoa(unescape(encodeURIComponent(JSON.stringify(linkSnap())))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""),inShell=parent!==window;
  const url=inShell?new URL("../",location.href).href+"?fx="+encodeURIComponent(cur)+"&p="+b:location.href.split("#")[0]+"#"+encodeURIComponent(cur)+"~"+b;
  try{await navigator.clipboard.writeText(url);toast("Ссылка на эффект с настройками скопирована")}catch(e){toast("Не удалось скопировать — браузер запретил доступ к буферу",1)}};
$("pfile").onchange=e=>{const f=e.target.files[0];e.target.value="";importFile(f)};
$("lfile").onchange=e=>{const l=[...e.target.files].map(f=>({path:f.webkitRelativePath||f.name,file:f}));e.target.value="";intake(l)};
pList();

/* ---------- keyboard ---------- */
document.addEventListener("keydown",e=>{const t=e.target,tag=t.tagName;if(busy)return;if(e.metaKey||e.ctrlKey||e.altKey||tag==="SELECT"||tag==="TEXTAREA"||(tag==="INPUT"&&t.type!=="range"&&t.type!=="checkbox"))return;
  if(e.code==="Space"){if(tag==="BUTTON"||tag==="SUMMARY"||tag==="INPUT")return;e.preventDefault();if(!e.repeat){spaceHeld=true;spaceUsed=false;$("view").classList.add("grab")}}
  else if(e.key==="0")zoomReset();else if(e.key==="1")zoomTo(1);else if(e.key==="+"||e.key==="=")zoomTo(vk*1.25);else if(e.key==="-"||e.key==="_")zoomTo(vk/1.25);else if(e.code==="KeyF")$("zfs").click()
  else if(e.code==="ArrowLeft"||e.code==="ArrowRight"){if(tag==="INPUT")return;e.preventDefault();if(PL.playing)$("play").onclick();PL.hold=0;PL.t=Math.max(0,Math.min(S.duration,PL.t+(e.code==="ArrowLeft"?-1:1)/P.fps*(e.shiftKey?5:1)))}
  else if(e.code==="KeyR"){$("restart").click()}});
// preview navigation: wheel zooms (with Alt/Option or a pinch — towards the cursor), drag / Space+drag / middle button pans, Alt+click zooms into a point
let spaceHeld=false,spaceUsed=false;
document.addEventListener("keyup",e=>{if(e.code!=="Space"||!spaceHeld)return;spaceHeld=false;$("view").classList.remove("grab");if(!spaceUsed)$("play").onclick()});
addEventListener("blur",()=>{spaceHeld=false;$("view").classList.remove("grab")});
(()=>{const v=$("view"),at=e=>{const r=v.getBoundingClientRect();return[e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2]};
  v.addEventListener("wheel",e=>{if(e.target.closest(".zoomc"))return;e.preventDefault();const d=e.deltaY||e.deltaX,p=e.altKey||e.ctrlKey?at(e):[null,0];zoomTo(vk*Math.exp(-d*(e.ctrlKey?0.012:0.0016)),p[0],p[1])},{passive:false});
  let drag=null;
  v.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"||e.target.closest(".zoomc")||v.classList.contains("pick")||(e.button!==0&&e.button!==1))return;
    if(e.button===0&&e.altKey){const p=at(e);zoomTo(vk*(e.shiftKey?0.5:2),p[0],p[1]);return}
    e.preventDefault();drag={x:e.clientX,y:e.clientY,ox:VZ.x,oy:VZ.y,m:0};v.setPointerCapture(e.pointerId);v.classList.add("panning")});
  v.addEventListener("pointermove",e=>{if(!drag)return;VZ.x=drag.ox+e.clientX-drag.x;VZ.y=drag.oy+e.clientY-drag.y;drag.m=1;spaceUsed=true;cv.style.transform="translate("+VZ.x+"px,"+VZ.y+"px)"});
  const up=()=>{drag=null;v.classList.remove("panning")};v.addEventListener("pointerup",up);v.addEventListener("pointercancel",up);
  // two fingers zoom and move the picture
  let pin=null;const two=e=>{const [a,b]=e.touches,p=at(a),q=at(b);return[Math.hypot(p[0]-q[0],p[1]-q[1]),(p[0]+q[0])/2,(p[1]+q[1])/2]};
  v.addEventListener("touchstart",e=>{if(e.touches.length===2)pin=[...two(e),vk]},{passive:true});
  v.addEventListener("touchmove",e=>{if(!pin||e.touches.length!==2)return;e.preventDefault();const [d,x,y]=two(e);VZ.x+=x-pin[1];VZ.y+=y-pin[2];zoomTo(pin[3]*d/Math.max(1,pin[0]),x,y);pin[1]=x;pin[2]=y},{passive:false});
  for(const n of ["touchend","touchcancel"])v.addEventListener(n,()=>{pin=null});
  v.addEventListener("mousedown",e=>{if(e.button===1)e.preventDefault()});v.addEventListener("dblclick",e=>{if(!e.target.closest(".zoomc"))zoomReset()});
  $("zin").onclick=()=>zoomTo(vk*1.25);$("zout").onclick=()=>zoomTo(vk/1.25);$("zfit").onclick=()=>zoomReset(1);$("zreset").onclick=()=>zoomReset();
  const zv=$("zv"),zm=$("zmenu");zv.onfocus=()=>zv.select();zv.onchange=()=>{const n=parseFloat(zv.value.replace(",","."));if(n>0)zoomTo(n/100);zv.blur();fit()};zv.onkeydown=e=>{if(e.key==="Enter")zv.blur();else if(e.key==="Escape"){zv.value="";zv.blur();fit()}};
  $("zmore").onclick=e=>{e.stopPropagation();zm.hidden=!zm.hidden};zm.onclick=e=>{const b=e.target.closest("button");if(!b)return;zm.hidden=true;b.dataset.z==="fit"?zoomReset(1):zoomTo(+b.dataset.z)};
  document.addEventListener("pointerdown",e=>{if(!zm.hidden&&!e.target.closest("#zmenu,#zmore"))zm.hidden=true});
  const st=document.querySelector(".stage"),req=st.requestFullscreen||st.webkitRequestFullscreen,fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
  if(!req||document.fullscreenEnabled===false)$("zfs").hidden=true;
  $("zfs").onclick=()=>{try{fsEl()?(document.exitFullscreen||document.webkitExitFullscreen).call(document):req.call(st)}catch(err){}};
  ["fullscreenchange","webkitfullscreenchange"].forEach(n=>document.addEventListener(n,()=>{const t0=performance.now(),lp=()=>{fit();if(performance.now()-t0<500)requestAnimationFrame(lp)};lp()}));
})();
/* ---------- timeline: the animations of a Spine file and effect layers over the current effect ---------- */
let tlDrag=false;
const layGet=()=>layParse(CTX[cur].P.lay).map(l=>Object.assign({},l)),laySet=L=>{CTX[cur].P.lay=L.length?JSON.stringify(L):"";changed()},canLayer=k=>FX[k]&&(FX[k].kit||FX[k].sp)&&k!==cur;
// names come from the person's Spine file: kept in maps without a prototype, so a name like "__proto__" is just a name
const NOPROTO=o=>Object.assign(Object.create(null),o&&typeof o==="object"?o:{});
function spEdSet(name,patch){const Pc=CTX[cur].P;let ed={};try{ed=JSON.parse(Pc.spEd||"{}")||{}}catch(e){}ed.an=NOPROTO(ed.an);if(ed.sl)ed.sl=NOPROTO(ed.sl);const o=Object.assign(ed.an[name]||{},patch);if(!o.off&&(o.sp||1)===1&&!o.sh)delete ed.an[name];else ed.an[name]=o;if(!Object.keys(ed.an).length)delete ed.an;if(ed.sl&&!Object.keys(ed.sl).length)delete ed.sl;Pc.spEd=Object.keys(ed).length?JSON.stringify(ed):"";changed()}
const EYE="<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M2.5 10s2.8-5 7.5-5 7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5z'/><circle cx='10' cy='10' r='2.2'/></svg>",EYEX="<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M3 10s2.6-4.5 7-4.5c1.2 0 2.3.3 3.2.8M17 10s-2.6 4.5-7 4.5c-1.2 0-2.3-.3-3.2-.8M4 16 16 4'/></svg>",XI="<svg viewBox='0 0 20 20' aria-hidden='true'><path d='m6 6 8 8M14 6l-8 8'/></svg>";
function tlBuild(){const host=$("tlrows");if(tlDrag||!host)return;use(cur);const T=Math.max(0.1,S.duration),pc=v=>Math.max(0,Math.min(100,v/T*100))+"%";host.innerHTML="";
  const row=(o)=>{const r=document.createElement("div");r.className="tlr"+(o.sel?" sel":"")+(o.off?" off":"")+(o.sub?" sub":"");const h=document.createElement("div");h.className="tlh";
    if(o.eye){const e=document.createElement("button");e.className="tli";e.innerHTML=o.off?EYEX:EYE;e.title=o.off?"Включить":"Выключить";e.setAttribute("aria-label",e.title);e.onclick=o.eye;h.appendChild(e)}
    const n=document.createElement("button");n.className="tln";n.textContent=o.name;n.title=o.title||o.name;if(o.pick)n.onclick=o.pick;h.appendChild(n);
    if(o.del){const x=document.createElement("button");x.className="tli";x.innerHTML=XI;x.title="Убрать слой";x.setAttribute("aria-label","Убрать слой");x.onclick=o.del;h.appendChild(x)}
    const tr=document.createElement("div");tr.className="tlt";const b=document.createElement("div");b.className="tlb"+(o.loop?" loop":"")+(o.move?" mv":"");b.style.left=pc(o.st);b.style.width=pc(o.loop?T-o.st:o.len);if(o.col)b.style.setProperty("--c",o.col);tr.appendChild(b);
    if(o.marks&&o.marks.length){const span=(o.loop?T-o.st:o.len)||1;for(const m of o.marks){const e=document.createElement("span");e.className="tle";e.style.left=Math.max(0,Math.min(100,(m.t-o.st)/span*100))+"%";e.title=m.title;b.appendChild(e)}}if(o.info){const t=document.createElement("em");t.textContent=o.info;b.appendChild(t)}if(o.menu){const cm=e=>{e.preventDefault();ctxMenu(e.clientX,e.clientY,o.menu())};r.addEventListener("contextmenu",cm);longPress(b,()=>{const q=b.getBoundingClientRect();ctxMenu(q.left+10,q.top,o.menu())})}
    if(o.size){const g=document.createElement("i");g.className="tlg";g.title="Потяните — скорость";b.appendChild(g);tlHook(g,tr,T,(dt)=>{const len=Math.max(0.05,o.len+dt);b.style.width=pc(len);o.size(len)},null)}
    if(o.move)tlHook(b,tr,T,(dt)=>{const st=Math.max(0,Math.round((o.st+dt)*100)/100);b.style.left=pc(st);if(o.loop)b.style.width=pc(T-st);o.move(st)},o.pick);else if(o.pick)b.onclick=o.pick;
    r.append(h,tr);host.appendChild(r)};
  const base=S.baseDur||S.duration;row({name:FX[cur].name,st:0,len:base,loop:S.loop&&S.duration>base+1e-6,sel:!edit,info:"0–"+tf(base)+" c",pick:()=>{if(edit){edit=null;buildPanel()}},col:"var(--acc)",menu:()=>[[FX[cur].name],["Настройки эффекта",()=>{edit=null;buildPanel()}],["Добавить слой…",()=>$("tladd").click()],"-",["Убрать все слои",()=>{edit=null;laySet([]);buildPanel()}]]});
  if(FX[cur].sp){const E=SPFX[FX[cur].sp],K=E&&E.K;if(K){use(cur);const edd=spEdits(E),an=edd.an||{},kT=P.kT||1,solo=E.ov&&E.ov.solo,setSolo=n=>{const Pc=CTX[cur].P;let ed={};try{ed=JSON.parse(Pc.spEd||"{}")||{}}catch(e){}if(n)ed.solo=n;else delete ed.solo;Pc.spEd=Object.keys(ed).length?JSON.stringify(ed):"";changed()};K.anims.forEach(a=>{const o=Object.assign({},an[a.name]||{}),sp=o.sp||1;if(solo)o.off=a.name!==solo;
    const st0=(o.sh||0)*kT,per=a.dur/sp*kT,marks=[];
    if(a.ev&&a.ev.length)for(let c=0;c<(a.loop&&per>0?Math.ceil((T-st0)/per):1)&&marks.length<200;c++)for(const e of a.ev){const t=st0+c*per+e.t/sp*kT;if(t<=T+1e-6)marks.push({t,title:"Событие «"+e.name+"» · "+tf(t)+" c"+(e.s?" · "+e.s:e.i?" · "+e.i:e.f?" · "+e.f:"")})}
    const evn=a.ev&&a.ev.length?" · события: "+[...new Set(a.ev.map(e=>e.name))].join(", "):"";
    row({sub:1,name:a.name,marks,title:a.name+" · "+a.dur.toFixed(2)+" c · скорость ×"+sp+evn,info:tf((o.sh||0)*kT)+(a.loop?" ↻":"–"+tf((o.sh||0)*kT+a.dur/sp*kT))+(sp!==1?" · ×"+sp:""),st:(o.sh||0)*kT,len:a.dur/sp*kT,loop:a.loop,off:!!o.off,sel:false,col:"#ff7a3c",pick:solo?()=>setSolo(a.name):null,eye:solo?()=>setSolo(a.name):()=>spEdSet(a.name,{off:!o.off}),
      menu:()=>[[a.name],["Играть только эту",()=>setSolo(a.name),solo===a.name],["Играть все вместе",()=>setSolo(null),!solo],"-",["Начало — на курсор времени",()=>spEdSet(a.name,{sh:Math.round(PL.t/kT*100)/100})],["Начало — в 0 с",()=>spEdSet(a.name,{sh:0})],"-",...[0.5,1,1.5,2].map(v=>["Скорость ×"+v,()=>spEdSet(a.name,{sp:v}),sp===v]),"-",[o.off?"Включить":"Выключить",()=>spEdSet(a.name,{off:!o.off})],["Сбросить",()=>spEdSet(a.name,{off:false,sp:1,sh:0})]],move:st=>spEdSet(a.name,{sh:Math.round(st/kT*100)/100}),size:a.loop||a.dur<=0?null:len=>spEdSet(a.name,{sp:Math.max(0.1,Math.min(4,Math.round(a.dur*kT/len*100)/100))})})})}}
  layGet().forEach((l,i)=>{if(!FX[l.fx])return;const C=CTX[l.fx],sp=l.sp||1,d0=layBuild(l.fx),d=d0/sp,upd=(patch)=>{const L=layGet();Object.assign(L[i],patch);for(const k of ["sp","op","ef","es"])if(L[i][k]===1)delete L[i][k];if(L[i].bl==="normal")delete L[i].bl;laySet(L)},BL={normal:"Обычное",add:"Сложение (Add)",screen:"Экран (Screen)",multiply:"Умножение"},bl=l.bl||"normal",op=l.op==null?1:l.op;
    row({name:FX[l.fx].name,title:FX[l.fx].name+" · "+BL[bl]+" · скорость ×"+sp+((l.ef||1)>1||(l.es||1)<1?" · в Spine покадрово: "+((l.ef||1)>1?"каждый "+l.ef+"-й кадр":"все кадры")+", картинки "+Math.round((l.es||1)*100)+"%":""),info:tf(l.st||0)+(C.S.loop?" ↻":"–"+tf((l.st||0)+d))+(sp!==1?" · ×"+sp:"")+(bl!=="normal"?" · "+bl:"")+(op!==1?" · "+Math.round(op*100)+"%":""),st:l.st||0,len:d,loop:C.S.loop,off:!!l.off,sel:edit===l.fx,col:FX[l.fx].sp?"#ff7a3c":"#2bb8ff",
      pick:()=>{edit=l.fx;buildPanel();if(matchMedia("(max-width:860px)").matches)setTab("set")},eye:()=>upd({off:!l.off}),del:()=>{const L=layGet();L.splice(i,1);if(edit===l.fx)edit=null;laySet(L);buildPanel()},move:st=>upd({st}),
      size:C.S.loop?null:len=>upd({sp:Math.max(0.1,Math.min(8,Math.round(d0/len*100)/100))}),
      menu:()=>[[FX[l.fx].name],["Настройки слоя",()=>{edit=l.fx;buildPanel()}],"-",["Начало — на курсор времени",()=>upd({st:Math.round(PL.t*100)/100})],["Начало — в 0 с",()=>upd({st:0})],["Конец — на курсор времени",()=>upd({st:Math.max(0,Math.round((PL.t-d)*100)/100)})],"-",
        ...[0.5,1,1.5,2].map(v=>["Скорость ×"+v,()=>upd({sp:v}),sp===v]),"-",...[1,2,3].map(v=>["Spine покадрово: "+(v===1?"все кадры":"каждый "+v+"-й кадр"),()=>upd({ef:v}),(l.ef||1)===v]),...[1,0.75,0.5].map(v=>["Spine покадрово: картинки "+v*100+"%",()=>upd({es:v}),(l.es||1)===v]),"-",...Object.keys(BL).map(k=>["Наложение: "+BL[k],()=>upd({bl:k}),bl===k]),"-",...[1,0.75,0.5,0.25].map(v=>["Непрозрачность "+v*100+"%",()=>upd({op:v}),op===v]),"-",
        ["Выше (рисовать позже)",()=>{const L=layGet();if(i<L.length-1){[L[i],L[i+1]]=[L[i+1],L[i]];laySet(L)}}],["Ниже (рисовать раньше)",()=>{const L=layGet();if(i>0){[L[i],L[i-1]]=[L[i-1],L[i]];laySet(L)}}],["Дублировать",()=>{const L=layGet();if(L.length<6){L.splice(i+1,0,Object.assign({},l,{st:Math.round(((l.st||0)+0.2)*100)/100}));laySet(L)}}],"-",[l.off?"Включить":"Выключить",()=>upd({off:!l.off})],["Убрать слой",()=>{const L=layGet();L.splice(i,1);if(edit===l.fx)edit=null;laySet(L);buildPanel()}]]})});
  // ruler
  const ru=$("tlruler");ru.innerHTML="";const step=isFinite(T)&&T>0?[0.1,0.2,0.25,0.5,1,2,5,10,20,30,60,120,300].find(v=>T/v<=10)||T/10:1;for(let v=0,n=0;v<=T+1e-6&&n<40;v+=step,n++){const m=document.createElement("i");m.style.left=pc(v);m.textContent=(Math.round(v*100)/100)+"";ru.appendChild(m)}
  $("tlcount").textContent=layGet().length||"";use(cur)}
const tf=v=>String(Math.round(v*100)/100);
// right-click menu: items are [label, action, checked], [title] or "-"
function ctxMenu(x,y,items){const old=$("ctxmenu");if(old)old.remove();const m=document.createElement("div");m.id="ctxmenu";m.className="menu ctx";m.setAttribute("role","menu");const shut=()=>{m.remove();document.removeEventListener("pointerdown",close,true);document.removeEventListener("keydown",esc,true)},close=e=>{if(!m.contains(e.target))shut()},esc=e=>{if(e.key==="Escape")shut()};
  items.forEach(it=>{if(it==="-"){m.appendChild(document.createElement("hr"));return}if(it.length===1){const h=document.createElement("div");h.className="menu-h";h.textContent=it[0];m.appendChild(h);return}const b=document.createElement("button");b.setAttribute("role","menuitemcheckbox");b.setAttribute("aria-checked",!!it[2]);b.textContent=it[0];b.onclick=()=>{shut();it[1]()};m.appendChild(b)});
  document.body.appendChild(m);const w=m.offsetWidth,h=m.offsetHeight;m.style.left=Math.max(6,Math.min(x,innerWidth-w-6))+"px";m.style.top=Math.max(6,Math.min(y,innerHeight-h-6))+"px";setTimeout(()=>{document.addEventListener("pointerdown",close,true);document.addEventListener("keydown",esc,true)},0)}
function tlHook(el,track,T,onMove,onClick){el.addEventListener("pointerdown",e=>{if(e.button)return;e.preventDefault();e.stopPropagation();const x0=e.clientX,w=Math.max(1,track.clientWidth);let moved=false;el.setPointerCapture(e.pointerId);
  const mv=m=>{const dx=m.clientX-x0;if(!moved&&Math.abs(dx)<3)return;moved=true;tlDrag=true;onMove(dx/w*T)},up=()=>{el.removeEventListener("pointermove",mv);el.removeEventListener("pointerup",up);el.removeEventListener("pointercancel",up);tlDrag=false;if(!moved&&onClick)onClick();else tlBuild()};
  el.addEventListener("pointermove",mv);el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up)})}
(()=>{const tl=$("tl"),btn=$("tlBtn"),KEY="cvfx.tl.v1";let open=!matchMedia("(max-width:860px)").matches;try{const v=localStorage.getItem(KEY);if(v!=null)open=v==="1"}catch(e){}
  const set=o=>{open=o;tl.hidden=!o;btn.setAttribute("aria-pressed",o);try{localStorage.setItem(KEY,o?"1":"0")}catch(e){}const t0=performance.now(),lp=()=>{fit();if(performance.now()-t0<300)requestAnimationFrame(lp)};lp();if(o)tlBuild()};btn.onclick=()=>set(!open);set(open);
  const ru=$("tlruler"),seek=e=>{const r=ru.getBoundingClientRect();use(cur);PL.t=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*S.duration;PL.hold=0;if(PL.playing)$("play").onclick()};
  ru.addEventListener("pointerdown",e=>{ru.setPointerCapture(e.pointerId);seek(e);ru.onpointermove=seek});ru.addEventListener("pointerup",()=>{ru.onpointermove=null});
  // adding a layer: a small searchable list of the effects that can lie on top
  const add=$("tladd"),pop=$("tlpop"),q=$("tlq"),list=$("tllist"),fill=()=>{const s=q.value.trim().toLowerCase();list.innerHTML="";Object.keys(FX).filter(k=>!FX[k].retired&&canLayer(k)&&(!s||FX[k].name.toLowerCase().includes(s))).forEach(k=>{const b=document.createElement("button");b.appendChild(document.createTextNode(FX[k].name));
      b.onclick=()=>{pop.hidden=true;const L=layGet();if(L.length>=6)return toast("Не больше 6 слоёв",1);L.push({fx:k,st:Math.round(Math.min(PL.t,Math.max(0,S.duration-0.05))*100)/100});CTX[k].dirty=true;laySet(L);edit=k;buildPanel()};list.appendChild(b)});if(!list.children.length){const d=document.createElement("div");d.className="menu-h";d.textContent="Ничего не найдено";list.appendChild(d)}};
  document.body.appendChild(pop);add.onclick=e=>{e.stopPropagation();pop.hidden=!pop.hidden;if(!pop.hidden){q.value="";fill();const r=add.getBoundingClientRect();pop.style.left=Math.max(6,Math.min(r.left,innerWidth-246))+"px";pop.style.bottom=(innerHeight-r.top+6)+"px";setTimeout(()=>q.focus(),30)}};q.oninput=fill;document.addEventListener("pointerdown",e=>{if(!pop.hidden&&!e.target.closest("#tlpop,#tladd"))pop.hidden=true});
  // the settings panel edits the selected layer: its controls work on that layer's parameters
  const c=$("ctrls");["input","change","click","pointerdown","pointermove","pointerup","keydown","dblclick"].forEach(n=>{c.addEventListener(n,()=>{if(edit&&CTX[edit])use(edit)},true);c.addEventListener(n,()=>use(cur))});
})();
buildPanel();
$("smooth").onchange=e=>{for(const k in CTX){CTX[k].P.smooth=e.target.checked;CTX[k].poster=true}};
// the chosen preview background is remembered in this browser
{const bs=$("bgsel"),put=v=>{const vw=$("view"),keep=[...vw.classList].filter(c=>c!=="view"&&![...bs.options].some(o=>o.value===c));vw.className=["view",v].concat(keep).join(" ")};
  try{const v=localStorage.getItem("cvfx.bg.v1");if(v&&[...bs.options].some(o=>o.value===v)){bs.value=v;put(v)}}catch(e){}
  bs.onchange=e=>{put(e.target.value);try{localStorage.setItem("cvfx.bg.v1",e.target.value)}catch(x){}}}
const ICO_PLAY="<svg viewBox=\"0 0 20 20\" aria-hidden=\"true\" class=\"fill\"><path d=\"M6 4.5v11l9-5.5z\"/></svg><span>Играть</span>",ICO_PAUSE="<svg viewBox=\"0 0 20 20\" aria-hidden=\"true\" class=\"fill\"><path d=\"M5.5 4.5h3v11h-3zM11.5 4.5h3v11h-3z\"/></svg><span>Пауза</span>";
$("play").onclick=()=>{PL.playing=!PL.playing;$("play").innerHTML=PL.playing?ICO_PAUSE:ICO_PLAY;$("play").setAttribute("aria-label",PL.playing?"Пауза":"Играть")};$("play").innerHTML=ICO_PAUSE;
$("restart").onclick=()=>{PL.t=0;PL.hold=0};
$("scrub").oninput=e=>{PL.t=e.target.value/1000*S.duration;PL.hold=0;if(PL.playing)$("play").onclick()};
$("nm").onchange=e=>{IMG.name=clean(e.target.value)||"dissolve";e.target.value=IMG.name};
window.addEventListener("resize",fit);
// names in files stay Latin for game engines: Cyrillic is transliterated ("Скарабей" → "Skarabey"), only a real file extension is cut
const TRL={а:"a",б:"b",в:"v",г:"g",ґ:"g",д:"d",е:"e",ё:"e",є:"ye",ж:"zh",з:"z",и:"i",і:"i",ї:"yi",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"kh",ц:"ts",ч:"ch",ш:"sh",щ:"shch",ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya"};
// Belarusian, Kazakh and Armenian letters too, and Latin letters with accents lose the accent, so a name in those languages does not vanish from file names
Object.assign(TRL,{ў:"w",ә:"a",ғ:"gh",қ:"q",ң:"ng",ө:"o",ұ:"u",ү:"u",һ:"h",
  ա:"a",բ:"b",գ:"g",դ:"d",ե:"e",զ:"z",է:"e",ը:"y",թ:"t",ժ:"zh",ի:"i",լ:"l",խ:"kh",ծ:"ts",կ:"k",հ:"h",ձ:"dz",ղ:"gh",ճ:"ch",մ:"m",յ:"y",ն:"n",շ:"sh",ո:"o",չ:"ch",պ:"p",ջ:"j",ռ:"r",ս:"s",վ:"v",տ:"t",ր:"r",ց:"ts",ւ:"v",փ:"p",ք:"k",և:"ev",օ:"o",ֆ:"f"});
function translit(s){return String(s).replace(/ու/g,"u").replace(/Ու|ՈՒ/g,"U").replace(/[^\x00-\x7f]/g,ch=>{const l=ch.toLowerCase(),t=TRL[l];if(t==null){const n=ch.normalize("NFD").replace(/[\u0300-\u036f]/g,"");return /^[\x00-\x7f]+$/.test(n)?n:ch}return ch===l?t:t.charAt(0).toUpperCase()+t.slice(1)})}
function clean(s){return translit(String(s).replace(/\.(png|jpe?g|webp|gif|bmp|avif|svg|json|skel|atlas|zip|txt)$/i,"")).replace(/[^\w\-]+/g,"_").replace(/^_+|_+$/g,"")}

/* ---------- image loading ---------- */
function loadImage(url,name,max){
  return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{try{
    const k=max&&Math.max(im.naturalWidth,im.naturalHeight)>max?max/Math.max(im.naturalWidth,im.naturalHeight):1,c=mk(Math.max(1,Math.round(im.naturalWidth*k)),Math.max(1,Math.round(im.naturalHeight*k))),cx0=c.getContext("2d",{willReadFrequently:true});if(!cx0)throw new Error("картинка слишком большая для браузера ("+im.naturalWidth+"×"+im.naturalHeight+")");
    cx0.imageSmoothingEnabled=true;cx0.imageSmoothingQuality="high";cx0.drawImage(im,0,0,c.width,c.height);
    const first=!IMG.src,oldK=IMG.K;IMG.place=first?0:IMG.next??-1;IMG.src=c;IMG.gen=(IMG.gen||0)+1;IMG.W=c.width;IMG.H=c.height;PL.t=0;PL.hold=0;IMG.K=Math.max(0.25,Math.max(c.width,c.height)/366);prepImage();SPR.clear();
    // a new picture keeps every effect's settings, layers and Spine edits: sizes in pixels follow the picture, like a preset does
    for(const k in CTX){CTX[k].P.scale=Math.max(c.width,c.height)>1400?0.25:Math.max(c.width,c.height)>700?0.5:1;if(first||!(oldK>0))applyFx(k);else rescaleFx(k,IMG.K/oldK)}
    if(name){IMG.name=clean(name)||"dissolve";$("nm").value=IMG.name}
    ensure(cur);fitScale();buildPanel();stats();fit();res();
  }catch(e){rej(e)}};im.onerror=()=>rej(new Error("не удалось прочитать картинку"));im.src=url})
}
const IMG_MAX=640,IMG_FIT=512;
function takeFile(f){if(busy)return toast("Дождитесь конца выгрузки",1);if($("bigdlg").open)return toast("Сначала ответьте на открытый вопрос",1);if(!f||!/^image\//.test(f.type))return toast("Это не картинка",1);
  const u=URL.createObjectURL(f),done=()=>URL.revokeObjectURL(u),go=max=>loadImage(u,f.name,max).then(()=>{if(max)toast("Картинка уменьшена до "+IMG.W+"×"+IMG.H)}).catch(e=>toast(e.message,1)).finally(done);
  const im=new Image();im.onerror=()=>{done();toast("Не удалось прочитать картинку",1)};
  im.onload=()=>{const w=im.naturalWidth,h=im.naturalHeight;if(Math.max(w,h)<=IMG_MAX)return go(0);
    const d=$("bigdlg"),k=IMG_FIT/Math.max(w,h);$("bigtxt").textContent=w+"×"+h+" px — предпросмотр будет тормозить.";
    $("bigsz").textContent=Math.round(w*k)+"×"+Math.round(h*k);d.returnValue="";d.onclose=()=>{d.returnValue==="fit"?go(IMG_FIT):d.returnValue==="keep"?go(0):done()};d.showModal()};
  im.src=u}
$("file").onchange=e=>{const f=e.target.files[0];e.target.value="";takeFile(f)};
["dragenter","dragover"].forEach(ev=>document.addEventListener(ev,e=>{e.preventDefault();$("view").classList.add("drag")}));
["dragleave","drop"].forEach(ev=>document.addEventListener(ev,e=>{e.preventDefault();$("view").classList.remove("drag")}));
document.addEventListener("drop",e=>{if(busy){e.preventDefault();return toast("Дождитесь конца выгрузки",1)}gather(e.dataTransfer).then(intake).catch(err=>toast("Не удалось прочитать: "+err.message,1))});
document.addEventListener("paste",e=>{for(const it of e.clipboardData.items)if(it.kind==="file")return takeFile(it.getAsFile())});
function say(m){$("msg").textContent=m||""}

/* ---------- export helpers ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;t[n]=c>>>0}return t})();
function crc32(u8){let c=-1;for(let i=0;i<u8.length;i++)c=CRC[(c^u8[i])&255]^c>>>8;return(c^-1)>>>0}
function zip(files){
  const enc=new TextEncoder(),chunks=[],central=[];let off=0;
  for(const f of files){
    const nm=enc.encode(f.name),crc=crc32(f.data),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);
    h.setUint16(10,0,true);h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,f.data.length,true);
    h.setUint32(22,f.data.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    chunks.push(new Uint8Array(h.buffer),nm,f.data);
    const c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true);c.setUint16(4,f.executable?0x0314:20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);
    c.setUint16(12,0,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,f.data.length,true);c.setUint32(24,f.data.length,true);
    c.setUint16(28,nm.length,true);if(f.executable)c.setUint32(38,0o100755<<16,true);c.setUint32(42,off,true);
    central.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+f.data.length;
  }
  let csize=0;for(const c of central)csize+=c.length;
  const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);
  e.setUint32(12,csize,true);e.setUint32(16,off,true);
  return new Blob([...chunks,...central,new Uint8Array(e.buffer)],{type:"application/zip"});
}
let DL=null;{let up=null;try{up=parent!==window&&parent.claude?parent:null}catch(e){}
const use=w=>w?.claude?.use?w.claude.use("downloads").catch(()=>null):Promise.resolve(null);
use(up).then(d=>d?{save:o=>d.save({filename:o.filename,data:new up.Blob([o.data],{type:o.data.type})})}:use(window)).then(d=>{DL=d})}
function saveLocal(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
async function save(blob,name){if(DL){try{await DL.save({filename:name,data:blob});return}catch(e){throw new Error("Сохранение отклонено: "+(e&&e.message||e))}}saveLocal(blob,name)}
const pngBytes=c=>new Promise((r,no)=>c.toBlob(b=>b?b.arrayBuffer().then(a=>r(new Uint8Array(a)),no):no(new Error("Картинка "+c.width+"×"+c.height+" не собралась в PNG — уменьшите Scale")),"image/png"));
const txt=s=>new TextEncoder().encode(s);
const R=(v,d=2)=>{const k=Math.pow(10,d);return Math.round(v*k)/k};
const hx=v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0");
const outName=()=>window.exportFileName?.()||IMG.name+"_"+P.fx+(P.reverse&&!S.loop?"_rev":"");

/* ---------- sprite sheet ---------- */
function buildSheet(nmo){ // nmo: the developer pack passes its template name, so frame keys and the animation match its files
  const L=sheetLayout(),nm=nmo||outName(),pack=$("pack").checked;
  if(!pack&&(L.w>8192||L.h>8192))throw new Error("Лист "+L.w+"×"+L.h+" больше 8192 px — уменьши Scale или FPS или включи плотную упаковку");
  const fr=mk(L.fw,L.fh),fc=fr.getContext("2d",{willReadFrequently:true}),frames={},names=[];let sheet,sc;
  if(!pack){sheet=mk(L.w,L.h);sc=sheet.getContext("2d")}const cut=[];let cutPx=0;
  for(let i=0;i<L.n;i++){
    fc.setTransform(1,0,0,1,0,0);fc.clearRect(0,0,L.fw,L.fh);render(fc,rt(frameT(i)),P.scale);
    const key=nm+"_"+String(i).padStart(4,"0");names.push(key);
    if(!pack){const x=(i%L.cols)*L.fw,y=Math.floor(i/L.cols)*L.fh;sc.drawImage(fr,x,y);
      frames[key]={frame:{x,y,w:L.fw,h:L.fh},rotated:false,trimmed:false,spriteSourceSize:{x:0,y:0,w:L.fw,h:L.fh},sourceSize:{w:L.fw,h:L.fh},duration:R(frameMs(),3)};continue}
    // cut the empty margin off every frame
    const d=fc.getImageData(0,0,L.fw,L.fh).data;let x0=L.fw,y0=L.fh,x1=-1,y1=-1;
    for(let y=0,p=3;y<L.fh;y++)for(let x=0;x<L.fw;x++,p+=4)if(d[p]>0){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    if(x1<0){x0=y0=0;x1=y1=0}const w=x1-x0+1,h=y1-y0+1;if((cutPx+=w*h)>200e6)throw new Error("Слишком много пикселей для плотной упаковки — уменьшите Scale или FPS");const c=mk(w,h);c.getContext("2d").drawImage(fr,-x0,-y0);cut.push({key,c,x0,y0,w,h});
  }
  if(pack){ // rows of frames sorted by height, 2 px apart, into a sheet that is roughly square
    const G=2,ord=cut.slice().sort((a,b)=>b.h-a.h||b.w-a.w);let area=0,mw=0;ord.forEach(f=>{area+=(f.w+G)*(f.h+G);mw=Math.max(mw,f.w)});if(mw>8192)throw new Error("Один кадр больше 8192 px — уменьшите Scale");
    const W=Math.min(8192,Math.max(mw,Math.ceil(Math.sqrt(area*1.08))));let x=0,y=0,rh=0,tw=0;
    ord.forEach(f=>{if(x&&x+f.w>W){x=0;y+=rh+G;rh=0}f.x=x;f.y=y;x+=f.w+G;rh=Math.max(rh,f.h);tw=Math.max(tw,f.x+f.w)});const TH=y+rh;
    if(TH>8192){ // too tall for one sheet: several sheets in TexturePacker multipack form (meta.related_multi_packs), the animation list in the first one
      const big=Math.max(...cut.map(f=>Math.max(f.w,f.h)));if(big>8192)throw new Error("Один кадр больше 8192 px — уменьшите Scale");
      const pages=packPages(cut.map(f=>Object.assign(f,{name:f.key})),big>4096?8192:4096,G),base=nm+"_sheet",jn=i=>base+"-"+i+".json",out=[];
      pages.forEach((pg,i)=>{const sh=mk(pg.w,pg.h),g=sh.getContext("2d"),fr2={};pg.items.sort((a,b)=>a.key<b.key?-1:1).forEach(f=>{g.drawImage(f.c,f.x,f.y);fr2[f.key]={frame:{x:f.x,y:f.y,w:f.w,h:f.h},rotated:false,trimmed:true,spriteSourceSize:{x:f.x0,y:f.y0,w:f.w,h:f.h},sourceSize:{w:L.fw,h:L.fh},duration:R(frameMs(),3)}});
        out.push({sheet:sh,name:base+"-"+i,json:{frames:fr2,animations:i?{}:{[nm]:names},meta:{app:"particle-dissolve",version:"3.0",effect:P.fx,image:base+"-"+i+".png",format:"RGBA8888",size:{w:pg.w,h:pg.h},scale:String(P.scale),fps:P.fps,frameCount:L.n,packed:true,frameSize:{w:L.fw,h:L.fh},padding:P.pad,paddingX:padX(),paddingY:padY(),sourceImage:{w:S.W,h:S.H},loop:!!S.loop,reversed:!!(P.reverse&&!S.loop),blend:P.fx==="glint"&&P.gOnly?"add":"normal",related_multi_packs:pages.map((q,j)=>jn(j)).filter((q,j)=>j!==i)}}})});
      return{sheets:out}}
    sheet=mk(tw,TH);sc=sheet.getContext("2d");L.w=tw;L.h=TH;L.cols=L.rows=0;
    cut.forEach(f=>{sc.drawImage(f.c,f.x,f.y);frames[f.key]={frame:{x:f.x,y:f.y,w:f.w,h:f.h},rotated:false,trimmed:true,spriteSourceSize:{x:f.x0,y:f.y0,w:f.w,h:f.h},sourceSize:{w:L.fw,h:L.fh},duration:R(frameMs(),3)}})}
  const json={frames,animations:{[nm]:names},meta:{app:"particle-dissolve",version:"3.0",effect:P.fx,image:nm+"_sheet.png",format:"RGBA8888",size:{w:L.w,h:L.h},scale:String(P.scale),fps:P.fps,frameCount:L.n,packed:pack,columns:L.cols,rows:L.rows,frameSize:{w:L.fw,h:L.fh},padding:P.pad,paddingX:padX(),paddingY:padY(),sourceImage:{w:S.W,h:S.H},loop:!!S.loop,reversed:!!(P.reverse&&!S.loop),blend:P.fx==="glint"&&P.gOnly?"add":"normal"}};
  return{sheet,json};
}

/* ---------- spine ---------- */
function scaledImage(src){
  const s=P.scale,c=mk(Math.max(1,Math.round(S.W*s)),Math.max(1,Math.round(S.H*s))),x=c.getContext("2d");x.imageSmoothingEnabled=P.smooth;x.drawImage(src,0,0,c.width,c.height);return c;
}
function spineWrap(bones,slots,att,anim,iw,ih,rnd,extra){extra=extra||[];
  // every timeline strictly in time order: a key that rounds onto the previous one's time moves a tenth of a millisecond later, so both stay (Spine reads equal times badly)
  for(const g of [anim.slots,anim.bones])for(const n in g||{})for(const tn in g[n]){const ks=g[n][tn];if(!Array.isArray(ks))continue;let prev=-1;
    for(const k of ks){let t=k.time??0;if(t<=prev){t=R(prev+0.0001,4);k.time=t}prev=t}}
  const s=P.scale,nm=IMG.name,cw=(S.W+2*P.pad)*s,ch=(S.H+2*P.pad)*s;
  const json={skeleton:{hash:"pd"+P.seed+"_"+bones.length,spine:"4.2.43",x:R(-cw/2),y:R(-ch/2),width:R(cw),height:R(ch),images:"./images/",audio:""},
    bones,slots,skins:[{name:"default",attachments:att}],animations:{[P.fx]:anim}};
  const f=P.smooth?"Linear":"Nearest",pg=n=>n+".png\nsize:"+iw+","+ih+"\nfilter:"+f+","+f+"\n"+n+"\nbounds:0,0,"+iw+","+ih+"\n";
  return{json,atlas:pg(nm)+(rnd?"\n"+pg(nm+"_round"):"")+extra.map(e=>"\n"+e.name+".png\nsize:"+e.canvas.width+","+e.canvas.height+"\nfilter:Linear,Linear\n"+e.name+"\nbounds:0,0,"+e.canvas.width+","+e.canvas.height+"\n").join(""),round:rnd,extra};
}
// a full-frame overlay (drawn at the export scale with the frame padding) trimmed to its pixels, and the region attachment that puts it back in place around the skeleton root (the symbol's centre)
function ovTrim(c){const w=c.width,h=c.height,d=c.getContext("2d").getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0,p=3;y<h;y++)for(let x=0;x<w;x++,p+=4)if(d[p]>1){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return null;const tw=x1-x0+1,th=y1-y0+1,o=mk(tw,th);o.getContext("2d").drawImage(c,-x0,-y0);return{c:o,x0,y0,w:tw,h:th}}
function ovAtt(T){const s=P.scale;return{x:R(T.x0+T.w/2-(P.pad+S.W/2)*s),y:R((P.pad+S.H/2)*s-T.y0-T.h/2),width:T.w,height:T.h}}
function sampleKeys(D,fn){const out=[],n=Math.max(1,Math.ceil(D*30));for(let i=0;i<=n;i++){const t=Math.min(D,i/30);out.push(fn(i===n?D:t,R(i===n?D:t,4)))}return out}
function buildSpine(){
  const s=P.scale,W=S.W,H=S.H,nm=IMG.name,iw=Math.max(1,Math.round(W*s)),ih=Math.max(1,Math.round(H*s));
  if(P.fx==="pop"){
    const sc=[],ro=[],n=Math.ceil(P.popDur*30);
    for(let i=0;i<=n;i++){const t=Math.min(P.popDur,i/30),st=popState(i===n?P.popDur:t);sc.push({time:R(t,4),x:R(st.sx,4),y:R(st.sy,4)});ro.push({time:R(t,4),value:R(-st.rot,3)})}
    if(P.popPause>0){sc.push({time:R(S.duration,4)});ro.push({time:R(S.duration,4)})}
    // the white flash at the hit: the same picture once more, additive, painted white by two-colour tint (dark = white), fading over the first quarter of the bounce
    const ta=R(0.18*P.popDur,4),tb=R((0.18+0.82*0.25)*P.popDur,4);
    const bones=[{name:"root"}],slots=[],att={},ab={},as={},extra=[];
    // ring and rays: the ring is a circle of short white bars on a "ring" bone whose scale is the ring's radius, each bar's height its line width;
    // each ray is a white capsule sliding out along its own line. A dark copy under them is the outline. Shown while the preview draws them
    const md=Math.max(20,Math.min(W/2+P.pad,H/2+P.pad)-P.popRing-softPx()*0.5),pr=P.popRing*s;
    if(pr>0.3){
      const D=P.popDur,t0=0.18*D,qe=1-0.3/pr,t1=Math.min(D,t0+0.82*D*qe/1.45),R0=md*s,N=Math.min(72,Math.max(16,Math.ceil(Math.PI*Math.sqrt(R0*0.94/0.8)))),L0=6.2832*R0/N*1.12,h0=16,ex=P.toonLineW>0?P.toonLineW*2*s:0,nr=P.popRays,cap=64;
      const bar=mk(8,h0),bx=bar.getContext("2d");bx.fillStyle="#fff";bx.fillRect(0,0,8,h0);
      const cp=mk(cap,h0),cx2=cp.getContext("2d");cx2.fillStyle="#fff";cx2.beginPath();cx2.arc(h0/2,h0/2,h0/2,Math.PI/2,Math.PI*1.5);cx2.arc(cap-h0/2,h0/2,h0/2,-Math.PI/2,Math.PI/2);cx2.closePath();cx2.fill();
      const bn=nm+"_pop_bar",cn=nm+"_pop_ray";extra.push({name:bn,canvas:bar});if(nr>0)extra.push({name:cn,canvas:cp});
      const keys=fn=>{const out=[],n=Math.max(1,Math.ceil((t1-t0)*30));for(let i=0;i<=n;i++){const t=t0+(t1-t0)*i/n,g=(t/D-0.18)/0.82,q=c01(g*1.45);out.push(fn(R(t,4),q,outCubic(q)))}return out};
      const vis=n2=>[{name:null},{time:R(t0,4),name:n2},{time:R(t1,4),name:null}];
      bones.push({name:"ring",parent:"root"});ab.ring={scale:[{x:0.5,y:0.5,curve:"stepped"}].concat(keys((tm,q,o)=>({time:tm,x:R(0.5+0.44*o,4),y:R(0.5+0.44*o,4)})))};
      const layer=(sfx,col,w0)=>{if(!(w0>0||sfx===""))return;
        for(let i=0;i<N;i++){const a=i/N*360,id="ring"+sfx+i;bones.push({name:id,parent:"ring",x:R(R0*Math.cos(a*Math.PI/180),2),y:R(R0*Math.sin(a*Math.PI/180),2),rotation:R(a+90,2)});
          slots.push({name:id,bone:id,color:col});att[id]={[bn]:{width:R(L0,2),height:h0}};as[id]={attachment:vis(bn)};
          ab[id]={scaley:keys((tm,q,o)=>({time:tm,value:R((P.popRing*(1-q)*s+w0)/(h0*(0.5+0.44*o)),4)}))}}
        for(let i=0;i<nr;i++){const a=-(i/nr*6.2832+0.26)*180/Math.PI,pv="rayp"+sfx+i,id="ray"+sfx+i;bones.push({name:pv,parent:"root",rotation:R(a,2)},{name:id,parent:pv});
          slots.push({name:id,bone:id,color:col});att[id]={[cn]:{width:cap,height:h0}};as[id]={attachment:vis(cn)};
          const tr=[],sk=[];keys((tm,q,o)=>{const lw=P.popRing*(1-q)*s*0.8+w0,r1=md*(0.55+0.3*o)*s,len=md*0.14*(1-q)*s;tr.push({time:tm,value:R(r1+len/2,2)});sk.push({time:tm,x:R((len+lw)/cap,4),y:R(lw/h0,4)})});ab[id]={translatex:tr,scale:sk}}};
      if(ex>0)layer("o",hex6(P.toonLine).slice(1)+"ff",ex);layer("",hex6(P.popCol).slice(1)+"ff",0)}
    bones.push({name:"img",parent:"root"});slots.push({name:"img",bone:"img",attachment:nm},{name:"flash",bone:"img",color:"ffffff00",dark:"ffffff",attachment:nm,blend:"additive"});
    att.img={[nm]:{width:iw,height:ih}};att.flash={[nm]:{width:iw,height:ih}};ab.img={scale:sc,rotate:ro};
    as.flash={rgba2:[{light:"ffffff00",dark:"ffffff",curve:"stepped"},{time:ta,light:"ffffffbf",dark:"ffffff"},{time:tb,light:"ffffff00",dark:"ffffff"}]};
    return spineWrap(bones,slots,att,{bones:ab,slots:as},iw,ih,false,extra);
  }
  if(FX[P.fx].tf){
    const D=S.duration,tr=[],sc=[],ro=[],shr=[],col=[];
    // the preview slants the picture's vertical axis and keeps its height (x += kx·y); in Spine that is shearY = atan(kx) with scaleY × √(1+kx²)
    sampleKeys(D,(t,tm)=>{const st=tfState(t),g=hx(255*(1-st.shade));tr.push({time:tm,x:R(st.x*s),y:R(-st.y*s)});sc.push({time:tm,x:R(st.sx,4),y:R(st.sy*Math.hypot(1,st.kx),4)});ro.push({time:tm,value:R(-st.rot,3)});
      shr.push({time:tm,x:0,y:R(Math.atan(st.kx)*180/Math.PI,3)});col.push({time:tm,color:g+g+g+hx(255*st.al)})});
    const bones=[{name:"root"},{name:"img",parent:"root"}],slots=[{name:"img",bone:"img",attachment:nm}],att={img:{[nm]:{width:iw,height:ih}}},an={slots:{img:{rgba:col}},bones:{img:{translate:tr,scale:sc,rotate:ro,shear:shr}}},extra=[];
    // the soft shadow under the picture, as in the preview: a black ellipse on the floor line that follows the picture sideways, widens and fades with it
    if(P.tfShadow>0){const an2=nm+"_shadow",c=mk(64,64),x=c.getContext("2d"),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,"rgba(0,0,0,1)");gr.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=gr;x.fillRect(0,0,64,64);extra.push({name:an2,canvas:c});
      const st2=[],ss=[],sa=[];sampleKeys(D,(t,tm)=>{const st=tfState(t),rx=W*0.36*st.shs*Math.max(0.15,Math.abs(st.sx))*s,ry=Math.max(2,H*0.045*st.shs*s);
        st2.push({time:tm,x:R(st.x*s),y:0});ss.push({time:tm,x:R(2*rx/64,4),y:R(2*ry/64,4)});sa.push({time:tm,value:st.al>0.02?R(0.5*P.tfShadow*st.al*Math.min(1,st.shs),3):0})});
      bones.push({name:"shadow",parent:"root",y:R((H/2-H*0.985)*s)});slots.unshift({name:"shadow",bone:"shadow",attachment:an2});att.shadow={[an2]:{width:64,height:64}};an.bones.shadow={translate:st2,scale:ss};an.slots.shadow={alpha:sa}}
    return spineWrap(bones,slots,att,an,iw,ih,false,extra);
  }
  if(P.fx==="stars"){
    const px=128,imgs=[{name:nm+"_star1",canvas:S.starSprites[0]},{name:nm+"_star2",canvas:S.starSprites[1]}],bones=[{name:"root"},{name:"img",parent:"root"}],back=[],front=[],att={img:{[nm]:{width:iw,height:ih}}},ab={},as={},D=P.stDur;
    ab.img={scale:sampleKeys(D,(t,tm)=>{const g=t/D,k=g<1?1+0.1*P.punch*Math.exp(-5*g)*Math.sin(g*11):1;return{time:tm,x:R(k,4),y:R(k,4)}})};
    S.bits.forEach((b,i)=>{const id="s"+i,an=imgs[b.col].name;bones.push({name:id,parent:"root"});(b.front?front:back).push({name:id,bone:id,attachment:an,color:"ffffff00"});att[id]={[an]:{width:px,height:px}};
      const tr=[],sc=[],ro=[],al=[{time:0,value:0}];let on=false;
      sampleKeys(D,(t,tm)=>{const st=starAt(b,t);if(!st){if(on){al.push({time:tm,value:0});on=false}return}const k=Math.max(0.001,P.stSize*b.sz*st.sc*s/px);
        if(!on){al.push({time:tm,value:1});on=true}tr.push({time:tm,x:R((st.x-W/2)*s),y:R((H/2-st.y)*s)});sc.push({time:tm,x:R(k,4),y:R(k,4)});ro.push({time:tm,value:R(-st.rot,2)})});
      al.forEach(k=>k.curve="stepped");ab[id]={translate:tr,scale:sc,rotate:ro};as[id]={alpha:al}}); // a star is either there or not: no fade between the keys
    return spineWrap(bones,back.concat([{name:"img",bone:"img",attachment:nm}],front),att,{slots:as,bones:ab},iw,ih,false,imgs);
  }
  if(P.fx==="aura"){
    const bones=[{name:"root"}],slots=[],att={},ab={},as={},imgs=[],seen=new Map(),D=S.duration;
    // Share the bloom artwork across the waves and sample the editor's exact layer state.
    const frames=sampleKeys(D,(t,time)=>({time,parts:auraState(t)}));
    frames[0].parts.forEach(({id,c,x,y},i)=>{
      if(!seen.has(c)){
        const canvas=mk(Math.max(1,Math.round(c.width*s)),Math.max(1,Math.round(c.height*s)));
        canvas.getContext("2d").drawImage(c,0,0,canvas.width,canvas.height);
        const img={name:nm+"_aura_"+(c===S.auBloom?"bloom":id),canvas};seen.set(c,img);imgs.push(img);
      }
      const {name,canvas}=seen.get(c);
      const moves=frames.some(f=>f.parts[i].sc!==1);
      if(moves){
        bones.push({name:id,parent:"root"});
        ab[id]={scale:frames.map(({time,parts})=>({time,x:R(parts[i].sc,5),y:R(parts[i].sc,5)}))};
      }
      slots.push({name:id,bone:moves?id:"root",attachment:name});
      att[id]={[name]:{x:R(x*s,3),y:R(-y*s,3),width:canvas.width,height:canvas.height}};
      as[id]={alpha:frames.map(({time,parts})=>({time,value:R(parts[i].al,4)}))};
    });
    bones.push({name:"img",parent:"root"});slots.push({name:"img",bone:"img",attachment:nm});att.img={[nm]:{width:iw,height:ih}};
    return spineWrap(bones,slots,att,{slots:as,bones:ab},iw,ih,false,imgs);
  }
  const parts=isParts(),rnd=parts&&P.round>0,tint=parts&&P.tintAmt>0;let C="ffffff";
  // over 600 pieces only every gstep-th piece gets a glow twin, √gstep times larger, so the runtime does not draw thousands of extra additive quads
  const glowOn=parts&&P.glow>0&&S.order.length>0,gstep=Math.max(1,Math.ceil(S.order.length/600)),gup=Math.sqrt(gstep),gslots=[],gname=nm+"_glow",extra=[];
  // the preview's glow is a blur of all flying pieces added on top; blur adds up piece by piece, so each piece gets a blurred twin:
  // one white picture (a piece-sized box blurred the way the preview blurs, at the glow's strength), coloured per piece with its mean colour and tint
  let gb=null;
  if(glowOn){const ws=S.order.map(p=>p.w).sort((a,b)=>a-b),hs=S.order.map(p=>p.h).sort((a,b)=>a-b),bw=Math.max(2,ws[ws.length>>1]*s),bh=Math.max(2,hs[hs.length>>1]*s),k=Math.max(2,P.glowR*s/3),m=Math.ceil(4*k);
    const cw=Math.ceil(bw+2*m),ch=Math.ceil(bh+2*m),box=mk(cw,ch),bx=box.getContext("2d");bx.fillStyle="#fff";bx.fillRect((cw-bw)/2,(ch-bh)/2,bw,bh);
    const down=(src,d)=>{const c=mk(Math.max(1,Math.ceil(cw/d)),Math.max(1,Math.ceil(ch/d))),x=c.getContext("2d");x.imageSmoothingEnabled=true;x.imageSmoothingQuality="high";x.drawImage(src,0,0,c.width,c.height);return c};
    const G=down(box,k),G2=down(G,2),out=mk(cw,ch),ox=out.getContext("2d");ox.imageSmoothingEnabled=true;ox.globalCompositeOperation="lighter";
    for(let g=P.glow;g>0;g-=1){ox.globalAlpha=Math.min(1,g)*0.8;ox.drawImage(G,0,0,G.width*k,G.height*k);ox.globalAlpha=Math.min(1,g)*0.6;ox.drawImage(G2,0,0,G2.width*2*k,G2.height*2*k)}
    extra.push({name:gname,canvas:out});gb={bw,bh,cw,ch,data:S.srcR.getContext?S.srcR.getContext("2d").getImageData(0,0,W,H).data:null}}
  // the preview paints the tint over the piece (picture × (1 − amount) + colour × amount); in Spine that is two-colour tint:
  // light = 1 − amount + colour × amount, dark = colour × amount. A runtime without tint black keeps the light colour alone, as before
  let DK="000000";if(tint){const c=P.tintCol,v=i=>parseInt(c.substr(1+i*2,2),16)*P.tintAmt,m=i=>255-255*P.tintAmt+v(i);C=hx(m(0))+hx(m(1))+hx(m(2));DK=hx(v(0))+hx(v(1))+hx(v(2))}
  const bones=[{name:"root"}],slots=[],att={},ab={},as={},fslots=[],hslots=[],kslots=[],rslots=[];
  // cracks: the shake and squash on a "shake" bone that carries the pieces; the light's strength over time; the crack lines and their glow per piece
  const crk=P.fx==="crack",cg=crk?crackGeo():null,tA=crk?S.ant+Math.max(0,P.crackTime):0,shk=[],shEnd=S.ant+0.5+1/120;let gRef=0,gk=null;
  if(crk){bones.push({name:"shake",parent:"root"});const tr=[],sc=[],push=t=>{const q=crackShake(t),tm=R(t,4);if(tr.length&&tm<=tr[tr.length-1].time)return;shk.push([t,q]);tr.push({time:tm,x:R(q.ox*s,2),y:R(-q.oy*s,2)});sc.push({time:tm,x:R(q.sq,4),y:R(q.sq,4)})};
    if(S.ant>0)for(let j=0;j<=10;j++)push(S.ant*j/10*0.9999);for(let j=0;j<=60;j++)push(S.ant+j/120);tr.push({time:R(shEnd,4)});sc.push({time:R(shEnd,4)});ab.shake={translate:tr,scale:sc};
    const gE=S.t0max+0.45;for(let j=0;j<=400;j++)gRef=Math.max(gRef,crackGlowI(S.ant+(gE-S.ant)*j/400));
    // Sample the rise and the short release pulse in the same time domain as the preview.
    // value = the layer's own strength, min(1, mul × light), so each picture is drawn at full strength and keyed like the preview's layer
    if(gRef>0.01)gk=(a,b,mul)=>{const out=[];for(let j=Math.floor(a*30);j<=Math.floor(b*30);j++){const t0=Math.max(a,j/30),t1=Math.min(b,(j+1)/30);if(t1-t0<4e-4)continue;
      const v=t=>{const g=crackGlowI(t);return g>0.01?R(Math.min(1,g*mul),3):0};out.push({time:R(t0,4),value:v(t0)},{time:R(t1-2e-4,4),value:v(t1-2e-4),curve:"stepped"})}
      out.push({time:R(b,4),value:0});return out}}
  S.order.forEach((p,i)=>{
    const id="p"+i,cx=p.x+p.w/2,cy=p.y+p.h/2,ox=p.cr?p.cr[0]:0,oy=p.cr?p.cr[1]:0;
    const poly=p.poly?p.poly.map(q=>[Math.min(W,Math.max(0,q[0])),Math.min(H,Math.max(0,q[1]))]):[[p.x+p.w,p.y+p.h],[p.x,p.y+p.h],[p.x,p.y],[p.x+p.w,p.y]];
    const uvs=[],vs=[],tri3=[],edges=[],n=poly.length;
    poly.forEach((q,k)=>{uvs.push(R(q[0]/W,5),R(q[1]/H,5));vs.push(R((q[0]+ox-cx)*s),R((cy-q[1]-oy)*s));edges.push(k*2,((k+1)%n)*2)});
    for(let k=1;k<n-1;k++)tri3.push(0,k,k+1);
    // a piece that starts falling while the shake still runs hangs on the root and carries the shake in its own keys up to its start (the preview shakes only pieces at rest)
    const early=crk&&p.t0<shEnd;
    bones.push({name:id,parent:crk&&!early?"shake":"root",x:R((cx-W/2)*s),y:R((H/2-cy)*s)});
    slots.push(tint?{name:id,bone:id,dark:"000000",attachment:id}:{name:id,bone:id,attachment:id});
    const mesh=path=>({type:"mesh",path,uvs,triangles:tri3,vertices:vs,hull:n,edges,width:iw,height:ih});
    att[id]={[id]:mesh(nm)};if(rnd)att[id][id+"r"]=mesh(nm+"_round");
    // the crack lines on this piece, clipped to it (a line between two pieces is half on each, so when one falls the other keeps its half, as in the preview);
    // shown once the cracks have spread, gone when the piece falls; the glow over them is a second picture whose strength follows the light
    if(crk&&R(p.t0,4)>tA){const pw=Math.max(1,Math.ceil(p.w*s)),ph=Math.max(1,Math.ceil(p.h*s)),line=f=>{const c=mk(pw,ph),x=c.getContext("2d");crackPath(x,[p],cg.far+1,s,-p.x,-p.y);x.lineCap="round";f(x);x.globalAlpha=1;x.globalCompositeOperation="destination-in";x.drawImage(p.c,0,0,p.w*s,p.h*s);return ovTrim(c)},
      put=(sid,T,an,keys)=>{if(!T)return;extra.push({name:an,canvas:T.c});slots.push({name:sid,bone:id,attachment:an,color:"ffffff00"});att[sid]={[an]:{x:R(T.x0+T.w/2-p.w*s/2,2),y:R(p.h*s/2-T.y0-T.h/2,2),width:T.w,height:T.h}};as[sid]={alpha:keys}},t0=R(p.t0,4);
      if(P.crackW>0)put(id+"l",line(x=>crackStroke(x,s)),nm+"_crack"+i,[{time:R(tA,4),value:1,curve:"stepped"},{time:t0,value:0}]);
      // each glow stroke its own picture drawn at full strength and keyed with its own strength in the preview: widest min(1, 0.22 × light), middle min(1, 0.55 × light), white core min(1, light)
      if(gk){put(id+"lw",line(x=>crackGlowStroke(x,s,1/0.22,1)),nm+"_crackwide"+i,gk(tA,p.t0,0.22));put(id+"lg",line(x=>crackGlowStroke(x,s,1/0.55,4)),nm+"_crackglow"+i,gk(tA,p.t0,0.55));put(id+"lc",line(x=>crackGlowStroke(x,s,1,2)),nm+"_crackcore"+i,gk(tA,p.t0,1))}}
    const dt=p.tEnd-p.t0,t0=R(p.t0,4),t1=R(p.tEnd,4);
    const dx=p.vx*dt*s,y1=-(p.vy*dt+0.5*p.g*dt*dt)*s,va=-p.vy*s,vb=-(p.vy+p.g*dt)*s,ta=R(p.t0+dt/3,4),tb=R(p.t0+2*dt/3,4);
    const b={translate:[{time:t0,curve:[ta,R(dx/3),tb,R(2*dx/3),ta,R(va*dt/3),tb,R(y1-vb*dt/3)]},{time:t1,x:R(dx),y:R(y1)}]};
    if(p.cr&&p.t0>0.001){const k0={x:R(-ox*s),y:R(oy*s)};b.translate.unshift(Object.assign({time:0},k0));if(p.tc>0.001&&p.tc<p.t0-0.001)b.translate.splice(1,0,Object.assign({time:R(p.tc,4)},k0))}
    const rs=p.rot||p.rs;if(rs)b.rotate=[{time:t0},{time:t1,value:R(-rs*dt)}];
    const sh=parts?P.shrink:0,pk=(parts?0.6:0.25)*P.punch;
    if(sh>0||pk>0){const sk=[{time:t0}],kv=(u,m)=>{const v=R((1-sh*u/dt)*m,3);return{time:R(p.t0+u,4),x:v,y:v}};
      if(pk>0&&dt>0.16)sk.push(kv(0.07,1+pk),kv(0.14,1));sk.push({time:t1,x:R(1-sh,3),y:R(1-sh,3)});b.scale=sk}
    if(early){const bx=(cx-W/2)*s,by=(H/2-cy)*s,pt=[],ps=[];for(const [t,q] of shk){if(t>=p.t0-1e-4)break;pt.push({time:R(t,4),x:R(q.ox*s+(q.sq-1)*bx,2),y:R(-q.oy*s+(q.sq-1)*by,2)});ps.push({time:R(t,4),x:R(q.sq,4),y:R(q.sq,4)})}
      if(pt.length){const tt=b.translate;if(tt[0].time===0&&pt[0].time===0)tt.shift();b.translate=pt.concat(tt);b.scale=ps.concat(b.scale||[{time:t0}])}}
    ab[id]=b;
    // the slash's white flash at the cut: each half once more, additive, painted white by two-colour tint, fading over 0.1 s (and gone when the halves fly)
    if(P.fx==="slash"&&p.tc!=null){const fa=p.tc,fb=Math.min(p.tc+0.1,p.t0),ka=[{light:"ffffff00",dark:"ffffff",curve:"stepped"}];
      if(fb>fa+0.001){ka.push({time:R(fa,4),light:"ffffffa6",dark:"ffffff"},{time:R(fb,4),light:"ffffff"+hx(255*0.65*(1-(fb-fa)/0.1)),dark:"ffffff",curve:"stepped"},{time:R(fb+0.0001,4),light:"ffffff00",dark:"ffffff"});
        fslots.push({name:id+"f",bone:id,color:"ffffff00",dark:"ffffff",attachment:id,blend:"additive"});att[id+"f"]={[id]:mesh(nm)};as[id+"f"]={rgba2:ka}}}
    // the slash's hot line along the cut on each half: the strokes clipped to the half, on the half's bone; it flickers at 40 Hz through the hold and fades over the first 0.3 s of the flight
    if(P.fx==="slash"&&p.tc!=null&&p.c){const g0=slashGeo(),hw=Math.max(1,Math.round(p.w*s)),hh=Math.max(1,Math.round(p.h*s)),hc=mk(hw,hh),hg=hc.getContext("2d"),Lh=(Math.hypot(W,H)/2+P.pad*0.5)*s,lx=(g0.c[0]-p.xr)*s,ly=(g0.c[1]-p.yr)*s;
      slashHot(hg,lx-g0.d[0]*Lh,ly-g0.d[1]*Lh,lx+g0.d[0]*Lh,ly+g0.d[1]*Lh,1,s,false);hg.globalCompositeOperation="destination-in";hg.drawImage(p.c,0,0,hw,hh);
      const hn=nm+"_hot"+i,hid=id+"h",ttEnd=Math.min(p.tEnd,p.t0+0.3),I=t=>t<p.t0?slashFl(t):c01(1-(t-p.t0)/0.3)*slashFl(t)*alphaOf(p,t),hk=[];
      if(ttEnd>p.tc+0.001){extra.push({name:hn,canvas:hc});hslots.push({name:hid,bone:id,attachment:hn,color:"ffffff00"});att[hid]={[hn]:{width:hw,height:hh}};
        for(let j=Math.floor(p.tc*40);j<=Math.floor(ttEnd*40);j++){const tA=Math.max(p.tc,j/40),tB=Math.min(ttEnd,(j+1)/40);if(tB-tA<4e-4)continue;
          if(tA>=p.t0-1e-6)hk.push({time:R(tA,4),value:R(I(tA),3)},{time:R(tB-2e-4,4),value:R(I(tB-2e-4),3),curve:"stepped"});else hk.push({time:R(tA,4),value:R(I(tA),3),curve:"stepped"})}
        hk.push({time:R(ttEnd,4),value:0});as[hid]={alpha:hk}}}
    const ks=[],tl={};let prev=-1;
    // flicker: the preview dims each flying piece by a random amount that changes 24 times a second; each step becomes a stepped key
    let src=p.keys;
    if(P.flicker>0&&parts){src=[];const j0=Math.floor(p.t0*24),j1=Math.floor(p.tEnd*24);
      for(let j=j0;j<=j1;j++){const tA=Math.max(p.t0,j/24),tB=Math.min(p.tEnd,(j+1)/24);if(tB-tA<4e-4)continue;const f=1-P.flicker*hash(p.i*13.7+j*7.3),aA=alphaOf(p,tA),aB=alphaOf(p,tB-1e-4);
        // within a step the piece's own fade goes on, so a step that fades gets an end key too (linear inside the step, a jump to the next one)
        const m=Math.min(6,Math.ceil(Math.abs(aA-aB)/0.08));if(m>0&&tB-tA>2e-3){for(let q=0;q<m;q++){const tq=tA+(tB-2e-4-tA)*q/m;src.push([tq,alphaOf(p,tq)*f,0])}src.push([tB-2e-4,aB*f,1])}else src.push([tA,aA*f,1])}
      src.push([p.tEnd,0,1])}
    const st=(k,c)=>{if(c)k.curve="stepped";return k},a0=src[0]&&src[0].length>2&&R(src[0][0],4)<=t0?src[0][1]:1;
    // tint as rgb2 (light and dark colour, a key or two) and transparency as its own alpha timeline: the flicker's many keys then carry one number instead of two colours,
    // which makes the JSON about a third lighter; Spine 4.x reads both on the same slot
    if(tint){const ck=[];if(P.heat>0&&p.t0-P.heat>0)ck.push({time:R(p.t0-P.heat,4),light:"ffffff",dark:"000000"});ck.push({time:t0,light:C,dark:DK});tl.rgb2=ck}
    if(t0>prev){prev=t0;ks.push(st({time:t0,value:R(a0,3)},src[0]&&src[0][2]))}
    for(const [t,a,c] of src){const tt=R(t,4);if(tt<=prev)continue;prev=tt;ks.push(st({time:tt,value:R(a,3)},c))}
    if(ks.length<2)ks.push({time:R(prev+0.0001,4),value:0});
    ks[ks.length-1].value=0;
    tl.alpha=ks;if(rnd)tl.attachment=[{time:t0,name:id+"r"}];
    as[id]=tl;
    if(gb&&i%gstep===0){let r=0,g=0,b=0,a=0,n=0;const d=gb.data;
      if(d)for(let y=Math.max(0,Math.floor(p.y));y<Math.min(H,Math.ceil(p.y+p.h));y++)for(let x=Math.max(0,Math.floor(p.x));x<Math.min(W,Math.ceil(p.x+p.w));x++){const o=(y*W+x)*4,al=d[o+3];r+=d[o]*al;g+=d[o+1]*al;b+=d[o+2]*al;a+=al;n++}
      if(a>0){const cv=a/(n*255),tc=P.tintCol,ta=tint?P.tintAmt:0,mix=(v,j)=>v/a*(1-ta)+parseInt(tc.substr(1+j*2,2),16)*ta,col=hx(mix(r,0))+hx(mix(g,1))+hx(mix(b,2)),fm=1-P.flicker*0.5;
        const gid="g"+i;gslots.push({name:gid,bone:id,attachment:gname,color:col+"00",blend:"additive"});att[gid]={[gname]:{width:gb.cw,height:gb.ch,scaleX:R(p.w*s/gb.bw*gup,4),scaleY:R(p.h*s/gb.bh*gup,4)}};
        const gk=[{time:t0,color:col+hx(255*cv*fm)}];for(const [t,al] of p.keys){const tt=R(t,4);if(tt<=gk[gk.length-1].time)continue;gk.push({time:tt,color:col+hx(255*cv*fm*al)})}
        gk[gk.length-1].color=col+"00";as[gid]={rgba:gk}}}
  });
  // sparks and flames (electric, fire, slash): a bone each with two additive slots, the soft edge colour and the small bright core, drawn over the pieces as in the preview
  const bslots=[],bimg={};
  S.blobs.forEach((q,i)=>{
    const u0c=Math.max(0,-q.t0),u1c=Math.min(q.life,R(S.duration,4)-q.t0);if(u0c>=u1c-1e-3)return; // nothing of it is on screen inside the animation: no bone, no slots
    const id="b"+i,t0=R(q.t0,4),t1=R(q.t0+q.life,4),L=q.life,sz=q.size*s;if(!(L>0)||!(sz>0))return;
    const pic=c=>{const h=hex6(c);if(!bimg[h]){bimg[h]=nm+"_blob_"+h.slice(1);extra.push({name:bimg[h],canvas:sprite(h)})}return bimg[h]};
    const a2=pic(q.c2),a1=pic(q.c1),pos=u=>[q.x+q.vx*u+Math.sin(u*9+q.ph)*q.wob,q.y+q.vy*u+0.5*q.g*u*u];
    bones.push({name:id,parent:"root",x:R((q.x-W/2)*s),y:R((H/2-q.y)*s)});
    bslots.push({name:id+"o",bone:id,attachment:a2,color:"ffffff00",blend:"additive"},{name:id+"i",bone:id,attachment:a1,color:"ffffff00",blend:"additive"});
    att[id+"o"]={[a2]:{width:64,height:64,scaleX:R(sz/64,4),scaleY:R(sz/64,4)}};att[id+"i"]={[a1]:{width:64,height:64,scaleX:R(sz/128,4),scaleY:R(sz/128,4)}};
    // a spark born before 0 (a very small delay) starts at time 0 already part-way through its life: keys from that point, its path sampled
    // one that outlives the animation (a short hold) stops at its end, as in the preview
    const u0=Math.max(0,-q.t0),u1=Math.min(L,R(S.duration,4)-q.t0);if(u0>=u1-1e-3)return;
    let us=[0,0.1*L];for(let u=1/15;u<L-0.02;u+=1/15)if(u>0.1*L+0.02)us.push(u);us.push(L);us.sort((x,y)=>x-y);if(u0>0)us=[u0].concat(us.filter(u=>u>u0+1e-3));if(u1<L)us=us.filter(u=>u<u1-1e-3).concat([u1]);
    const ao=[],ai=[];
    for(const u of us){const f=u/L,[x,y]=pos(u),al=(1-f)*Math.min(1,f*10)*edgeA(x,y,x,y),tm=R(q.t0+u,4);ao.push({time:tm,value:R(al*0.7,3)});ai.push({time:tm,value:R(al,3)})}
    as[id+"o"]={alpha:ao};as[id+"i"]={alpha:ai};
    const v0=R(1-0.5*u0/L,4),v1=R(1-0.5*u1/L,4),b={scale:[u0>0?{time:R(q.t0+u0,4),x:v0,y:v0}:{time:t0},{time:R(q.t0+u1,4),x:v1,y:v1}]};
    if(q.wob||u0>0||u1<L){b.translate=us.map(u=>{const [x,y]=pos(u);return{time:R(q.t0+u,4),x:R((x-q.x)*s),y:R((q.y-y)*s)}})}
    else{const dx=q.vx*L*s,y1=-(q.vy*L+0.5*q.g*L*L)*s,va=-q.vy*s,vb=-(q.vy+q.g*L)*s,ta=R(q.t0+L/3,4),tb=R(q.t0+2*L/3,4);
      b.translate=[{time:t0,curve:[ta,R(dx/3),tb,R(2*dx/3),ta,R(va*L/3),tb,R(y1-vb*L/3)]},{time:t1,x:R(dx),y:R(y1)}]}
    ab[id]=b});
  // the slash's blade (and the hot line growing along the cut just before it): drawn frame by frame at 30 fps, it lives under a quarter of a second
  if(P.fx==="slash"){const tc=P.delay,T1=0.07,tS=tc-T1,tE=tc+0.16,fw=Math.round((W+2*P.pad)*s),fh=Math.round((H+2*P.pad)*s),g0=slashGeo(),Lb=Math.hypot(W,H)/2+P.pad*0.5,X=(P.pad+g0.c[0])*s,Y=(P.pad+g0.c[1])*s,ak=[{name:null}],ba={};
    const c=mk(fw,fh),g=c.getContext("2d");
    for(let i=0;;i++){const t=tS+i/30;if(t>=tE)break;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation="source-over";g.clearRect(0,0,fw,fh);g.lineCap=g.lineJoin="round";
      if(t<tc){const head=P.ease==="lin"?c01((t-tS)/T1):outCubic((t-tS)/T1);if(head>0){slashHot(g,X-g0.d[0]*Lb*s,Y-g0.d[1]*Lb*s,X+g0.d[0]*Lb*s*(2*head-1),Y+g0.d[1]*Lb*s*(2*head-1),slashFl(t),s,false);
        g.globalCompositeOperation="destination-in";g.drawImage(S.src,P.pad*s,P.pad*s,W*s,H*s);g.globalCompositeOperation="source-over"}}
      slashBlade(g,t,s);const T=ovTrim(c),tm=R(Math.max(0,t),4);
      if(!T){if(ak[ak.length-1].name!==null)ak.push({time:tm,name:null});continue}
      const an=nm+"_blade_"+i;extra.push({name:an,canvas:T.c});ba[an]=ovAtt(T);if(tm>(ak[ak.length-1].time??0))ak.push({time:tm,name:an});else ak[ak.length-1].name=an}
    if(ak.length>1){if(ak[ak.length-1].name!==null)ak.push({time:R(tE,4),name:null});bones.push({name:"blade",parent:"root"});kslots.push({name:"blade",bone:"blade"});att.blade=ba;as.blade={attachment:ak}}}
  // electric bolts: one picture per flicker tick (the zigzag is new every tick), additive, on a bone that follows the front within the tick; the slot's alpha is the bolts' strength
  const vslots=[];
  if(P.fx==="electric"&&P.boltN>0&&P.dir!=="all"&&P.sweep>0){
    const rate=P.boltRate,ta=P.delay,tb=P.delay+P.sweep,fw=Math.round((W+2*P.pad)*s),fh=Math.round((H+2*P.pad)*s),k0=Math.floor(ta*rate),k1=Math.floor(tb*rate),ak=[{name:null}],tr=[],ba={},BC=mk(fw,fh);
    const dpos=(t,F0)=>{const F=boltFront(Math.min(tb-1e-6,Math.max(ta,t)));const d=F?F.pos-F0.pos:0;return F0.hz?{x:0,y:R(-d*s)}:{x:R(d*s),y:0}};
    for(let k=k0;k<=k1;k++){const tA=Math.max(ta,k/rate),tB=Math.min(tb,(k+1)/rate);if(tB-tA<0.0003)continue;const tm=(tA+tB)/2,F=boltFront(tm);
      let T=null;if(F&&F.ext){const g=BC.getContext("2d");g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation="source-over";g.clearRect(0,0,fw,fh);renderBolts(g,tm,s,{tick:k,bsp:1});T=ovTrim(BC)}
      if(!T){if(ak[ak.length-1].name!==null)ak.push({time:R(tA,4),name:null});continue}
      const an=nm+"_bolt_"+(k-k0);extra.push({name:an,canvas:T.c});ba[an]=ovAtt(T);if(R(tA,4)>(ak[ak.length-1].time??0))ak.push({time:R(tA,4),name:an});else ak[ak.length-1].name=an;
      tr.push(Object.assign({time:R(tA,4)},dpos(tA,F)),Object.assign({time:R(tB-0.0001,4)},dpos(tB,F)))}
    if(ak.length>1){if(ak[ak.length-1].name!==null)ak.push({time:R(tb,4),name:null});
      const al=[],na=Math.ceil((tb-ta)*30-1e-9);for(let j=0;j<=na;j++){const tt=j===na?tb:ta+j/30,F=boltFront(Math.min(tb-1e-6,tt)),v=F&&F.bsp>=0.06?F.bsp:0;al.push({time:R(tt,4),value:R(v,3)})}
      bones.push({name:"bolts",parent:"root"});vslots.push({name:"bolts",bone:"bolts",blend:"additive"});att.bolts=ba;as.bolts={attachment:ak,alpha:al};ab.bolts={translate:tr}}}
  if(crk){const pad=P.pad,fw=Math.ceil((W+2*pad)*s),fh=Math.ceil((H+2*pad)*s);
    // while the cracks spread, the lines over the whole picture as a short sequence on the shake bone, 30 pictures a second
    if(P.crackTime>0&&(P.crackW>0||gk)){const ak=[],ba={},n=Math.ceil(P.crackTime*30),c=mk(fw,fh),x=c.getContext("2d");
      for(let j=0;j<n;j++){const ta=S.ant+j/30,tm=Math.min(tA,ta+1/60),Rr=crackR(tm),gI=crackGlowI(tm);if(Rr<0)continue;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation="source-over";x.clearRect(0,0,fw,fh);
        crackPath(x,S.order,Rr,s,pad,pad);x.lineCap="round";crackStroke(x,s);if(gI>0.01)crackGlowStroke(x,s,gI);x.globalAlpha=1;x.globalCompositeOperation="destination-in";x.drawImage(S.src,pad*s,pad*s,W*s,H*s);
        const T=ovTrim(c),an=nm+"_cracks_"+j;if(!T){ak.push({time:R(ta,4),name:null});continue}extra.push({name:an,canvas:T.c});ba[an]=ovAtt(T);ak.push({time:R(ta,4),name:an})}
      if(ak.some(k=>k.name)){ak.push({time:R(tA,4),name:null});bones.push({name:"cracks",parent:"shake"});kslots.push({name:"cracks",bone:"cracks"});att.cracks=ba;as.cracks={attachment:ak}}}
    // the light behind the picture: each ray a picture on its own bone at the impact point that turns and grows like the preview's; the soft disc over them
    if(gk){const X=(cg.ix-W/2)*s,Y=(H/2-cg.iy)*s,tS=S.ant,tE=Math.min(S.t0max+0.45,S.duration),Lm=Math.max(W,H)/2+pad,rc=rgb(P.crGlowCol),col=a=>"rgba("+rc[0]+","+rc[1]+","+rc[2]+","+a+")";
      if(P.crRays>0){
        const beam=crackBeam(),an=nm+"_ray";extra.push({name:an,canvas:beam});
        for(let i=0;i<P.crRays;i++){
          const r=crackRay(i,s),id="crray"+i,gs=[{time:0,x:0,y:0}];
          for(let j=0;j<=Math.ceil((tE-r.start)*60);j++){
            const t=Math.min(r.start+j/60,tE),[x,y]=crackRayScale(r,t),time=R(t,4);
            if(time>gs[gs.length-1].time)gs.push({time,x:R(x,4),y:R(y,4)});
          }
          bones.push({name:id,parent:"root",x:R(X,2),y:R(Y,2),rotation:R(-r.a*180/Math.PI,3)});
          rslots.push({name:id,bone:id,attachment:an,color:"ffffff00"});
          att[id]={[an]:{x:R(r.l/2,3),width:beam.width,height:beam.height,scaleX:R(r.l/beam.width,5),scaleY:R(r.h/beam.height,5)}};
          as[id]={alpha:gk(tS,tE,1.2)};ab[id]={scale:gs};
        }
      }
      const D=Math.max(2,Math.ceil(Lm*0.9*s)),c=mk(D,D),x=c.getContext("2d"),g=x.createRadialGradient(D/2,D/2,0,D/2,D/2,D/2);g.addColorStop(0,col(1));g.addColorStop(1,col(0));x.fillStyle=g;x.fillRect(0,0,D,D);
      extra.push({name:nm+"_disc",canvas:c});bones.push({name:"crdisc",parent:"root",x:R(X,2),y:R(Y,2)});rslots.push({name:"crdisc",bone:"crdisc",attachment:nm+"_disc",color:"ffffff00"});att.crdisc={[nm+"_disc"]:{width:D,height:D}};as.crdisc={alpha:gk(tS,tE,0.85)}}}
  return spineWrap(bones,rslots.concat(slots,hslots,fslots,kslots,gslots,bslots,vslots),att,{slots:as,bones:ab},iw,ih,rnd,extra);
}
function buildRaw(){
  return{meta:{app:"particle-dissolve",version:"3.0",effect:P.fx,image:IMG.name+".png",width:S.W,height:S.H,scale:P.scale,cell:P.cell,padding:P.pad,softness:softPx(),duration:R(S.duration,4),fps:P.fps,
      round:P.round,shrink:P.shrink,punch:P.punch,tint:{color:P.tintCol,amount:P.tintAmt,heat:P.heat},
      note:"x,y — левый верх частицы в px исходной картинки, ось Y вниз. pos(t)=p+v*(t-t0), по Y ещё +0.5*g*(t-t0)^2. spin — °/с по часовой. alpha — линейно между ключами [t,a]; до первого ключа 1."},
    particles:S.order.map(p=>({src:[p.x,p.y,p.w,p.h],t0:R(p.t0,4),tEnd:R(p.tEnd,4),v:[R(p.vx),R(p.vy)],g:R(p.g),spin:R(p.rs||0),alpha:p.keys.map(k=>[R(k[0],4),R(k[1],3)])}))};
}
const nextFrame=()=>new Promise(r=>setTimeout(r,0));
// every Spine file the export draws (the effect itself and its layers) is loaded first, so no poster ends up in the frames
async function spReady(){if(typeof SPFX==="undefined")return;const ids=new Set();if(FX[P.fx].sp)ids.add(FX[P.fx].sp);for(const l of layParse(P.lay))if(!l.off&&own(FX,l.fx)&&FX[l.fx].sp)ids.add(FX[l.fx].sp);
  for(const id of ids){const E=SPFX[id];if(!E||E.state===2)continue;say("Жду загрузку Spine…");if(E.state===3){E.failAt=0;E.tries=Math.min(E.tries||0,2)}loadSp(id);for(let n=0;E.state<2&&n<200;n++)await new Promise(r=>setTimeout(r,100));
    if(E.state!==2)throw new Error("Не загрузился Spine-эффект «"+((Object.values(FX).find(f=>f.sp===id)||{}).name||id)+"» — проверьте сеть и попробуйте ещё раз")}}
async function run(fn,label){if(busy)return;busy=true;const cur0=cur;$("app").classList.add("exporting");const was=new Map([...document.querySelectorAll(".exports button")].map(b=>[b,b.disabled]));was.forEach((d,b)=>b.disabled=true);say("Собираю "+label+"…");await new Promise(r=>setTimeout(r,30));
  try{await spReady();const r=await fn();say("Готово: "+label+(typeof r==="string"?" — "+r:""))}catch(e){say(e.message)}finally{busy=false;$("app").classList.remove("exporting");use(cur);was.forEach((d,b)=>b.disabled=d);if(cur!==cur0)buildPanel();if(typeof wgtSoon==="function")wgtSoon()}}
$("pack").addEventListener("change",()=>stats());
$("ex_sheet").onclick=()=>run(async()=>{const b=buildSheet(),n=outName(),L0=sheetLayout();if(b.sheets){const files=[];for(const q of b.sheets)files.push({name:q.name+".png",data:await outPng(q.sheet)},{name:q.name+".json",data:txt(JSON.stringify(q.json))});
    await save(zip(files),n+"_spritesheet.zip");return "листов: "+b.sheets.length+" — "+b.sheets.map(q=>q.sheet.width+"×"+q.sheet.height).join(", ")+" (одним листом было бы больше 8192 px)"}const info=b.sheet.width+"×"+b.sheet.height+(b.sheet.width*b.sheet.height<L0.w*L0.h?" вместо "+L0.w+"×"+L0.h:"");
  await save(zip([{name:n+"_sheet.png",data:await outPng(b.sheet)},{name:n+"_sheet.json",data:txt(JSON.stringify(b.json))}]),n+"_spritesheet.zip");return info},"спрайт-лист");
// Spine, frame by frame: works for every effect. Each part becomes a slot whose attachment keys are the trimmed frames, so in Spine
// the animation opens as it looks here and every part can be retimed, recoloured or removed. A VFX preset is split into its layers and the symbol.
// a part cut from a frame, made smaller for a layer exported at a lower scale; the attachment keeps its size on screen through scaleX/scaleY
function spCut(fr,x0,y0,w,h,es){if(!(es<1))es=1;const cw=Math.max(1,Math.round(w*es)),ch=Math.max(1,Math.round(h*es)),c=mk(cw,ch),g=c.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(fr,x0,y0,w,h,0,0,cw,ch);return c}
function spAttSz(a,c,w,h){a.width=c.width;a.height=c.height;if(c.width!==w||c.height!==h){a.scaleX=R(w/c.width,4);a.scaleY=R(h/c.height,4)}return a}
async function buildSpineSeq(){use(cur);const L=sheetLayout(),fps=P.fps,sc=P.scale,nm=(IMG.name+"_"+P.fx).replace(/[^\w\-]+/g,"_");
  if(L.fw*L.fh*L.n>140e6)throw new Error("Слишком много пикселей для покадровой выгрузки — уменьшите Scale или FPS");
  let tracks=[{name:"fx",solo:null}];const LAY=layParse(P.lay).map((l,i)=>Object.assign({i:i+1},l)).filter(l=>!l.off&&CTX[l.fx]&&CTX[l.fx].P!==P&&FX[l.fx]);
  // timeline layers: the main effect and every layer go out as their own slots; a layer's start and speed are baked into its frames,
  // its blend mode becomes the slot blend and its opacity the slot colour
  if(LAY.length){const bd=S.baseDur||S.duration,base=t=>S.loop?t%bd:Math.min(t,bd);
    tracks=[{name:"fx",solo:null,draw:(c,t,s)=>renderOne(c,base(t),s)}];
    if(FX[P.fx].kit){const K=KIT[P.kit],back=[],front=[];K.L.forEach((L2,li)=>{if(L2.y==="sym")return;((L2.z||0)<0?back:front).push({name:("layer"+String(li+1).padStart(2,"0")+"_"+L2.y).replace(/[^\w]+/g,"_"),solo:li,draw:(c,t,s)=>renderOne(c,base(t),s)})});
      tracks=[...back,...(P.kOnly?[]:[{name:"symbol",solo:-2,draw:(c,t,s)=>renderOne(c,base(t),s)}]),...front]}
    for(const l of LAY)tracks.push({name:("tl"+l.i+"_"+l.fx).replace(/[^\w]+/g,"_"),solo:null,step:Math.max(1,Math.round(l.ef||1)),es:Math.max(0.1,Math.min(1,l.es||1)),blend:{add:"additive",screen:"screen",multiply:"multiply"}[l.bl]||null,op:l.op==null?1:l.op,
      draw:(c,t,s)=>{const d=layBuild(l.fx),bP=P,bS=S,fw=c.canvas.width,fh=c.canvas.height;P=CTX[l.fx].P;S=CTX[l.fx].S;
        try{let te=(t-(l.st||0))*(l.sp||1);if(te<0||(!S.loop&&te>d+1e-6))return;if(S.loop)te%=d;const w=Math.round(FW()*s),h=Math.round(FH()*s),lc=mk(w,h),g=lc.getContext("2d"),was=P.kOnly;P.kOnly=true;try{renderOne(g,te,s)}finally{P.kOnly=was}
          c.setTransform(1,0,0,1,0,0);c.drawImage(lc,Math.round((fw-w)/2),Math.round((fh-h)/2))}finally{P=bP;S=bS}}})}
  else if(FX[P.fx].kit){const K=KIT[P.kit],tr=(L2,li)=>({name:("layer"+String(li+1).padStart(2,"0")+"_"+L2.y).replace(/[^\w]+/g,"_"),solo:li}),back=[],front=[];K.L.forEach((L2,li)=>{if(L2.y==="sym")return;((L2.z||0)<0?back:front).push(tr(L2,li))});
    tracks=[...back,...(P.kOnly?[]:[{name:"symbol",solo:-2}]),...front]}
  const fr=mk(L.fw,L.fh),fc=fr.getContext("2d",{willReadFrequently:true}),gw=96,gh=Math.max(8,Math.round(96*L.fh/L.fw)),gc=mk(gw,gh),gx=gc.getContext("2d",{willReadFrequently:true}),kx=L.fw/gw,ky=L.fh/gh;
  const imgs=[],bones=[{name:"root"}],slots=[],att={},tl={},bt={},T=Math.round((S.loop?S.duration:L.n/fps)*1e4)/1e4,tm=i=>Math.round((S.loop?i*S.duration/L.n:i/fps)*1e4)/1e4,hx=v=>Math.max(0,Math.min(255,Math.round(v*255))).toString(16).padStart(2,"0");let done=0,rigid=0;
  // drops keys that a straight line already gives: every dropped key is checked against the segment it finally lies on, so the error stays within eps
  const thin=(keys,fs,eps)=>{if(keys.length<3)return keys;const out=[keys[0]];let ai=0;
    for(let ci=2;ci<keys.length;ci++){const a=keys[ai],c=keys[ci];let bad=false;for(let j=ai+1;j<ci&&!bad;j++){const b=keys[j],u=(b.time-a.time)/((c.time-a.time)||1);bad=fs.some((f,k)=>Math.abs(a[f]+(c[f]-a[f])*u-b[f])>eps[k])}
      if(bad){ai=ci-1;out.push(keys[ai])}}
    out.push(keys[keys.length-1]);return out};
  // the frames kept for all tracks together stay within what a browser tab can hold (each timeline layer adds its own frames)
  let keptPx=0;
  for(const tk of tracks){const seen=new Map(),keys=[],recs=[],timg=[],tatt={};let last;
    const step=tk.step||1,es=tk.es||1;let prev=null;
    for(let i=0;i<L.n;i++){if(step>1&&i%step){recs.push(prev);if(++done%3===0){say("Spine: кадр "+done+" из "+L.n*tracks.length);await nextFrame()}continue}use(cur);KSOLO=tk.solo;try{fc.setTransform(1,0,0,1,0,0);fc.clearRect(0,0,L.fw,L.fh);(tk.draw||(tk.solo==null?render:renderOne))(fc,rt(frameT(i)),sc)}finally{KSOLO=null;use(cur)}
      const d=fc.getImageData(0,0,L.fw,L.fh).data;let x0=L.fw,y0=L.fh,x1=-1,y1=-1;
      // bounds of the visible part: empty rows from the top and bottom are skipped, then each row is read only up to the edges found so far (alpha is the top byte of a pixel on little-endian machines)
      {const u=new Uint32Array(d.buffer,d.byteOffset,d.length>>2),W=L.fw,H=L.fh,rowHas=y=>{for(let x=0,r=y*W;x<W;x++)if((u[r+x]>>>24)>2)return true;return false};
        let ya=0;while(ya<H&&!rowHas(ya))ya++;if(ya<H){let yb=H-1;while(!rowHas(yb))yb--;y0=ya;y1=yb;
          for(let y=ya;y<=yb;y++){const r=y*W;for(let x=0;x<x0;x++)if((u[r+x]>>>24)>2){x0=x;break}for(let x=W-1;x>x1;x--)if((u[r+x]>>>24)>2){x1=x;break}}}}
      let name=null,rec=null;if(x1>=0){const w=x1-x0+1,h=y1-y0+1,u=new Uint32Array(d.buffer,d.byteOffset,d.length>>2);let hsh=2166136261>>>0;for(let y=y0;y<=y1;y++){const r=y*L.fw;for(let x=x0;x<=x1;x++){hsh^=u[r+x];hsh=Math.imul(hsh,16777619)>>>0}}const hk=hsh+"_"+x0+"_"+y0+"_"+w+"_"+h;name=seen.get(hk);
        if(!name){name=tk.name+"/"+tk.name+"_"+seen.size;seen.set(hk,name);const c=spCut(fr,x0,y0,w,h,es);if((keptPx+=c.width*c.height)>200e6)throw new Error("Слишком много разных кадров для Spine — уменьшите Scale, FPS или число слоёв на шкале");timg.push({name,canvas:c,x0,y0,w,h});tatt[name]=spAttSz({x:R(x0+w/2-L.fw/2),y:R(L.fh/2-(y0+h/2))},c,w,h)}
        gx.clearRect(0,0,gw,gh);gx.drawImage(fr,0,0,gw,gh);const g=gx.getImageData(0,0,gw,gh).data,al=new Uint8Array(gw*gh);let m=0,sx=0,sy=0;for(let q=0,y=0;y<gh;y++)for(let x=0;x<gw;x++,q++){const v=g[q*4+3];al[q]=v;m+=v;sx+=v*(x+0.5);sy+=v*(y+0.5)}
        if(m>0){const cx=sx/m,cy=sy/m;let rr=0;for(let q=0,y=0;y<gh;y++)for(let x=0;x<gw;x++,q++){const dx=(x+0.5-cx)*kx,dy=(y+0.5-cy)*ky;rr+=al[q]*(dx*dx+dy*dy)}rec={i,al,g:new Uint8ClampedArray(g),m,cx,cy,r:Math.sqrt(rr/m),name}}}
      recs.push(rec);prev=rec;if(name!==last||!keys.length){keys.push(i?{time:tm(i),name}:{name});last=name}
      if(++done%3===0){say("Spine: кадр "+done+" из "+L.n*tracks.length);await nextFrame()}}
    if(!seen.size)continue;
    // can this part be one picture moved, scaled and faded by a bone? then it goes out as a procedural animation instead of frames
    let fit=null;const live=[...new Set(recs.filter(Boolean))];
    // Moving bubbles inside a nearly solid sphere can pass the whole-frame
    // similarity test. Preserve the internal animation even when its rim fits.
    const layerDef=FX[P.fx].kit&&KIT[P.kit].L[tk.solo];
    const liquidCore=layerDef?.y==="orb"&&layerDef.pass==="core";
    if(seen.size>2&&live.length>2&&tk.solo!==-2&&!liquidCore){const ref=live.reduce((a,b)=>b.m/(b.r*b.r+4)>a.m/(a.r*a.r+4)?b:a),maxM=Math.max(...live.map(r=>r.m)),rc=mk(gw,gh),rx=rc.getContext("2d");rx.putImageData(new ImageData(ref.g,gw,gh),0,0);
      fit={ref,keys:[]};for(const r of live){const s2=ref.r>0.5?r.r/ref.r:1,a2=Math.min(1,(r.m/ref.m)/(s2*s2||1));gx.setTransform(1,0,0,1,0,0);gx.clearRect(0,0,gw,gh);gx.globalAlpha=a2;gx.setTransform(s2,0,0,s2,r.cx,r.cy);gx.drawImage(rc,-ref.cx,-ref.cy);gx.setTransform(1,0,0,1,0,0);gx.globalAlpha=1;
          const g=gx.getImageData(0,0,gw,gh).data,h=r.g;let df=0,mx=0;for(let q=0;q<gw*gh*4;q+=4){const A=g[q+3],B=h[q+3],ka=A/255,kb=B/255;df+=Math.abs(A-B)+Math.abs(g[q]*ka-h[q]*kb)+Math.abs(g[q+1]*ka-h[q+1]*kb)+Math.abs(g[q+2]*ka-h[q+2]*kb);mx+=4*(A>B?A:B)}
          if(r.m>maxM*0.05&&df/(mx+1)>0.085){fit=null;break}fit.keys.push({time:tm(r.i),x:R((r.cx-ref.cx)*kx),y:R(-(r.cy-ref.cy)*ky),s:R(s2,3),a:R(a2,3)})}}
    if(fit){rigid++;const ref=fit.ref,im=timg.find(t=>t.name===ref.name),cxp=ref.cx*kx,cyp=ref.cy*ky,an=tk.name,K2=fit.keys,endK=k=>{if(K2[K2.length-1].time<T&&recs[L.n-1])k.push(Object.assign({},S.loop?k[0]:k[k.length-1],{time:T}));return k};
      bones.push({name:tk.name,parent:"root",x:R(cxp-L.fw/2),y:R(L.fh/2-cyp)});slots.push(recs[0]?{name:tk.name,bone:tk.name,attachment:an}:{name:tk.name,bone:tk.name});
      att[tk.name]={[an]:spAttSz({x:R(im.x0+im.w/2-cxp),y:R(-(im.y0+im.h/2-cyp))},im.canvas,im.w,im.h)};imgs.push({name:an,canvas:im.canvas});
      const B={},tr=thin(endK(K2.map(k=>({time:k.time,x:k.x,y:k.y}))),["x","y"],[0.6,0.6]),sk=thin(endK(K2.map(k=>({time:k.time,x:k.s,y:k.s}))),["x","y"],[0.012,0.012]),ck=thin(endK(K2.map(k=>({time:k.time,a:k.a}))),["a"],[0.02]);
      if(tr.some(k=>k.x||k.y))B.translate=tr;if(sk.some(k=>Math.abs(k.x-1)>0.005))B.scale=sk;if(Object.keys(B).length)bt[tk.name]=B;
      const st={};if(ck.some(k=>k.a<0.99))st.rgba=ck.map(k=>({time:k.time,color:"ffffff"+hx(k.a)}));
      const vis=[];let on=null;recs.forEach((r,i)=>{const v=r?an:null;if(v!==on||!i){vis.push(i?{time:tm(i),name:v}:{name:v});on=v}});if(!S.loop&&on!==null)vis.push({time:T,name:null});if(vis.length>1||vis[0].name===null)st.attachment=vis;
      if(Object.keys(st).length)tl[tk.name]=st;continue}
    const first=keys[0].name,end=S.loop?first:null;if(last!==end)keys.push({time:T,name:end});else if(S.loop&&keys.length>1&&keys[keys.length-1].time!==T)keys.push({time:T,name:first});
    timg.forEach(t=>imgs.push({name:t.name,canvas:t.canvas}));att[tk.name]=tatt;
    slots.push(first?{name:tk.name,bone:"root",attachment:first}:{name:tk.name,bone:"root"});if(keys.length>1||!first)tl[tk.name]={attachment:keys}}
  if(!slots.length)throw new Error("В кадрах пусто — нечего выгружать");
  for(const tk of tracks){const sl=slots.find(q=>q.name===tk.name);if(!sl)continue;if(tk.blend)sl.blend=tk.blend;
    if(tk.op!=null&&tk.op<1){const st=tl[tk.name];if(st&&st.rgba)st.rgba=st.rgba.map(k=>Object.assign({},k,{color:k.color.slice(0,6)+hx(parseInt(k.color.slice(6),16)/255*tk.op)}));else sl.color="ffffff"+hx(tk.op)}}
  const anim={};if(Object.keys(tl).length)anim.slots=tl;if(Object.keys(bt).length)anim.bones=bt;
  const json={skeleton:{hash:"seq"+P.seed+"_"+imgs.length,spine:"4.2.43",x:R(-L.fw/2),y:R(-L.fh/2),width:L.fw,height:L.fh,fps:P.fps,images:"./images/",audio:""},bones,slots,skins:[{name:"default",attachments:att}],animations:{[P.fx.replace(/[^\w\-]+/g,"_")]:anim}};
  return{json,imgs,name:nm,T,slots:slots.length,rigid}}
const spSeqOn=()=>!(FX[P.fx].sp||(FX[P.fx].spine&&!revOn()&&!$("spSeq").checked));
// viewerFiles() — the current effect as a Spine runtime loads it (skeleton .json + packed .atlas) — lives in spine-out.js
// "Check": the Spine export of the current effect is built and opened straight away by our own Spine player, from the very files that would be saved
$("slotBtn").onclick=()=>run(async()=>{use(cur);const src=FX[cur].name,from=cur,t0=PL.t,v=await viewerFiles(),files={};v.files.forEach(f=>{files[f.name]=f.data});const sp=await spRead(files,v.name);if(!sp)throw new Error("выгрузка не прочиталась как скелет Spine");
  const K=await spBuild(sp.j,sp.bytes),id=registerSp({id:"chk_"+Date.now().toString(36),name:"Проверка · "+src,duration:K.dur,group:"user"},K);CTX[id].P.kOnly=true;
  const sourceRig=SPFX[FX[from]?.sp];
  if(sourceRig?.m.packed){
    const selected=sourceRig.ov?.solo;
    if(selected)CTX[id].P.spEd=JSON.stringify({solo:selected});
    K.camera=K.bounds=sourceRig.K.camera;
    SPFX[FX[id].sp].m.minPage=sourceRig.m.minPage;
  }
  addLocalTile(id);CHK={src:from,id};PL.t=Math.min(t0,S.duration);
  return "выгрузка открыта нашим Spine-плеером — "+sp.anims+" аним., слотов "+sp.slots+", картинок "+Object.keys(sp.bytes).length+" из "+sp.total+(sp.lost.length?" (не хватает: "+sp.lost.slice(0,3).join(", ")+")":"")+". Клавиша B — переключиться на эффект и обратно в тот же момент"},"проверка Spine");
// B flips between the effect and its export check at the same moment of time, so the two can be compared frame by frame
let CHK=null;
document.addEventListener("keydown",e=>{if(busy||e.code!=="KeyB"||e.metaKey||e.ctrlKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||!CHK||!FX[CHK.src]||!FX[CHK.id])return;const to=cur===CHK.id?CHK.src:cur===CHK.src?CHK.id:null;if(!to)return;const t=PL.t,pl=PL.playing;selectFx(to);PL.t=Math.min(t,S.duration);if(PL.playing!==pl)$("play").onclick()});
// the Spine card ($("ex_spine")) is wired in spine-out.js: one archive layout for all three kinds of Spine export
// GIF89a writer: one palette for the whole animation (median cut), transparent background, LZW
function gifEncode(frames,w,h,delayCs,ncol,onp){
  const samp=[],tot=frames.length*w*h,skip=Math.max(1,Math.floor(tot/40000));let c=0;
  for(const f of frames)for(let i=0;i<f.length;i+=4){if(f[i+3]<128)continue;if(c++%skip)continue;samp.push([f[i],f[i+1],f[i+2]])}
  if(!samp.length)samp.push([0,0,0]);const maxC=Math.max(1,Math.min(255,ncol-1));let boxes=[samp];
  const rng=b=>{let best=0,ch=0;for(let k=0;k<3;k++){let lo=255,hi=0;for(const p of b){if(p[k]<lo)lo=p[k];if(p[k]>hi)hi=p[k]}if(hi-lo>best){best=hi-lo;ch=k}}return[best,ch]};
  while(boxes.length<maxC){let bi=-1,bs=0,bc=0;boxes.forEach((b,i)=>{if(b.length<2)return;const[r,ch]=rng(b),sc=r*Math.sqrt(b.length);if(sc>bs){bs=sc;bi=i;bc=ch}});if(bi<0||bs===0)break;
    const b=boxes[bi];b.sort((p,q)=>p[bc]-q[bc]);const m=b.length>>1;boxes.splice(bi,1,b.slice(0,m),b.slice(m))}
  const pal=boxes.map(b=>{let r=0,g=0,bl=0;for(const p of b){r+=p[0];g+=p[1];bl+=p[2]}return[Math.round(r/b.length),Math.round(g/b.length),Math.round(bl/b.length)]});
  const bits=Math.max(2,Math.ceil(Math.log2(pal.length+1))),size=1<<bits,TR=pal.length,cache=new Int16Array(262144).fill(-1);
  const near=(r,g,b)=>{const key=(r>>2)<<12|(g>>2)<<6|(b>>2);let v=cache[key];if(v>=0)return v;let bd=1e9;for(let i=0;i<pal.length;i++){const p=pal[i],d=(p[0]-r)*(p[0]-r)*2+(p[1]-g)*(p[1]-g)*4+(p[2]-b)*(p[2]-b)*3;if(d<bd){bd=d;v=i}}cache[key]=v;return v};
  let out=new Uint8Array(1<<20),n=0;const need=k=>{if(n+k>out.length){const o=new Uint8Array(Math.max(out.length*2,n+k));o.set(out);out=o}},put=(...a)=>{need(a.length);for(const v of a)out[n++]=v},u16=v=>put(v&255,v>>8&255),str=s=>{for(let i=0;i<s.length;i++)put(s.charCodeAt(i))};
  str("GIF89a");u16(w);u16(h);put(0xF0|(bits-1),TR,0);for(let i=0;i<size;i++){const p=pal[i]||[0,0,0];put(p[0],p[1],p[2])}
  put(0x21,0xFF,11);str("NETSCAPE2.0");put(3,1,0,0,0);
  const idx=new Uint8Array(w*h),lz=new Uint8Array(w*h*2+64),tab=new Int16Array(1<<20),used=new Int32Array(4096);let fi=0;
  for(const f of frames){for(let i=0,j=0;i<f.length;i+=4,j++)idx[j]=f[i+3]<128?TR:near(f[i],f[i+1],f[i+2]);
    put(0x21,0xF9,4,(2<<2)|1);u16(delayCs);put(TR,0,0x2C);u16(0);u16(0);u16(w);u16(h);put(0,bits);
    const clear=1<<bits,eoi=clear+1;let cs=bits+1,next=eoi+1,cur=0,nb=0,m=0,nu=0;
    const emit=code=>{cur|=code<<nb;nb+=cs;while(nb>=8){lz[m++]=cur&255;cur>>>=8;nb-=8}if(code===clear){cs=bits+1;next=eoi+1;for(let i=0;i<nu;i++)tab[used[i]]=0;nu=0}else if(next>(1<<cs)-1&&cs<12)cs++};
    emit(clear);let p=idx[0];for(let i=1;i<idx.length;i++){const k=idx[i],key=p<<8|k,v=tab[key];if(v)p=v;else{emit(p);if(next<4096){tab[key]=next++;used[nu++]=key}else emit(clear);p=k}}
    emit(p);emit(eoi);if(nb>0)lz[m++]=cur&255;for(let i=0;i<nu;i++)tab[used[i]]=0;
    need(m+(m/255|0)+8);for(let i=0;i<m;i+=255){const k=Math.min(255,m-i);out[n++]=k;out.set(lz.subarray(i,i+k),n);n+=k}out[n++]=0;if(onp)onp(++fi)}
  put(0x3B);return out.slice(0,n);
}
// the encoder runs in a worker so the page stays responsive; falls back to the main thread
function gifWork(frames,w,h,delay,ncol,onp){return new Promise((res,rej)=>{let wk;let u="";try{u=URL.createObjectURL(new Blob([gifEncode.toString()+";onmessage=e=>{const d=e.data,g=gifEncode(d.frames,d.w,d.h,d.delay,d.ncol,i=>postMessage({p:i}));postMessage({g},[g.buffer])}"],{type:"text/javascript"}));wk=new Worker(u);URL.revokeObjectURL(u)}catch(e){if(u)URL.revokeObjectURL(u);return res(gifEncode(frames,w,h,delay,ncol))}
  wk.onmessage=e=>{if(e.data.g){wk.terminate();res(e.data.g)}else onp(e.data.p)};wk.onerror=e=>{wk.terminate();rej(new Error("Не удалось собрать GIF"))};wk.postMessage({frames,w,h,delay,ncol},frames.map(f=>f.buffer))})}
async function renderFrames(what,each){const L=sheetLayout(),c=mk(L.fw,L.fh),x=c.getContext("2d",{willReadFrequently:true}),frames=[];
  if(L.fw*L.fh*L.n>90e6)throw new Error("Слишком много пикселей — уменьшите Scale или FPS");
  for(let i=0;i<L.n;i++){use(cur);x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,L.fw,L.fh);render(x,rt(frameT(i)),P.scale);frames.push(each?await each(c):x.getImageData(0,0,L.fw,L.fh).data);say(what+": кадр "+(i+1)+" из "+L.n);await nextFrame()}return{L,frames}}
// the finished frames, post-effects included, as separate PNG files of one size
$("ex_frames").onclick=()=>run(async()=>{const n=outName(),{frames}=await renderFrames("PNG",outPng);await save(zip(frames.map((data,i)=>({name:n+"_"+String(i).padStart(3,"0")+".png",data}))),n+"_png.zip")},"PNG-кадры");
// a GIF frame lasts a whole number of hundredths of a second, so frames are drawn at the rate the GIF really plays (24 fps → 25, 15 fps → 14.3) to keep the length right
function gifRate(fps){const d=Math.max(2,Math.round(100/fps));return{d,fps:100/d}}
$("ex_gif").onclick=()=>run(async()=>{const ncol=parseInt(P.gifColors)||128,kf=P.fps,r=gifRate(kf);P.fps=r.fps;let L,frames;try{({L,frames}=await renderFrames("GIF"))}finally{P.fps=kf}
  const g=await gifWork(frames,L.fw,L.fh,r.d,ncol,i=>say("GIF: сжатие "+Math.round(i/L.n*100)+"%"));
  await save(new Blob([g],{type:"image/gif"}),outName()+".gif")},"GIF");
// video: frames are drawn first, then played into the browser's own encoder at the right speed (MP4 where it can, otherwise WebM)
$("ex_video").onclick=()=>run(async()=>{const types=["video/mp4;codecs=avc1.42E01E","video/mp4","video/webm;codecs=vp9","video/webm"],mime=window.MediaRecorder?types.find(t=>MediaRecorder.isTypeSupported(t)):null;
  if(!mime)throw new Error("Этот браузер не умеет записывать видео");
  const fps=P.fps,bg=/light|checker-l/.test($("bgsel").value)?"#ffffff":"#000000",{L,frames}=await renderFrames("Видео",c=>createImageBitmap(c));
  const c=mk(L.fw+(L.fw&1),L.fh+(L.fh&1)),x=c.getContext("2d"),st=c.captureStream(0),tr=st.getVideoTracks()[0],rec=new MediaRecorder(st,{mimeType:mime,videoBitsPerSecond:Math.min(12e6,Math.max(2e6,c.width*c.height*fps*0.2))}),chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};const done=new Promise(r=>{rec.onstop=r});
  const put=i=>{x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);x.drawImage(frames[i],0,0);if(tr.requestFrame)tr.requestFrame()};put(0);rec.start();const t0=performance.now();
  for(let i=0;i<L.n;i++){put(i);say("Видео: запись "+Math.round((i+1)/L.n*100)+"%");const w=t0+(i+1)*frameMs()-performance.now();if(w>0)await new Promise(r=>setTimeout(r,w))}
  await new Promise(r=>setTimeout(r,15));rec.stop();await done;frames.forEach(f=>f.close&&f.close());
  await save(new Blob(chunks,{type:mime.split(";")[0]}),outName()+(mime.includes("mp4")?".mp4":".webm"))},"видео");
$("ex_json").onclick=()=>run(async()=>{if(FX[P.fx].sp)return spExport();await save(new Blob([JSON.stringify(buildRaw())],{type:"application/json"}),outName()+"_particles.json")},"JSON частиц");

// the link may name one of the person's own effects, which come from the browser's database a moment later, so the link waits for them (5 s at most)
loadImage(DEFAULT_IMG,"high_chip_spade",576).then(()=>{requestAnimationFrame(t=>{last=t;tick(t)});histRec(); // the effect that opens first gets its starting point for undo too
return Promise.race([USERS,new Promise(r=>setTimeout(r,5000))])}).then(()=>{let raw=location.hash.slice(1);try{raw=decodeURIComponent(raw)}catch(e){}const cut=raw.indexOf("~"),h=cut<0?raw:raw.slice(0,cut);if(own(FX,h)&&h!==cur){selectFx(h);if(SPFX[FX[h].sp]?.m.element)setTab("set")}else if(h&&!own(FX,h)&&/^[\w.-]{1,80}$/.test(h))toast("Эффекта из ссылки здесь нет — возможно, он свой у автора ссылки",1);
  if(cut>=0&&own(FX,h)){try{const o=JSON.parse(decodeURIComponent(escape(atob(raw.slice(cut+1).replace(/-/g,"+").replace(/_/g,"/")))));if(o&&typeof o==="object"){applySnap(o);toast("Настройки из ссылки применены")}}catch(e){toast("Ссылка с настройками повреждена",1)}}histRec()});

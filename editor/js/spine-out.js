"use strict";
// One place for every Spine export. The three builders (frames hybrid buildSpineSeq, bones buildSpine, re-export of a loaded
// Spine file) give a model {kind,name,file,json,imgs,T}; spEditFiles turns any model into the same archive layout
// (skeleton .json + images/ + КАК ОТКРЫТЬ В SPINE.txt), and spCheck checks a model before it reaches a developer.
// ?selftest=1 in the editor address runs spCheck over every effect of the library and shows the result as a table.

// Spine counts an animation as long as its last key. When the effect ends on empty frames or a pause, the last key comes early and the
// animation would loop sooner than the preview; one key on the root bone at the full length keeps the timing (it changes nothing on screen)
function spPadEnd(j,T){if(!T)return j;let mx=0;const walk=v=>{if(Array.isArray(v)){for(const k of v)if(k&&typeof k==="object"){if(typeof k.time==="number"&&k.time>mx)mx=k.time;for(const q in k)if(q!=="curve"&&typeof k[q]==="object")walk(k[q])}}else if(v&&typeof v==="object")for(const q in v)walk(v[q])};
  for(const an in j.animations||{}){mx=0;const A=j.animations[an];walk(A);if(mx>=T-1e-4)continue;const root=j.bones[0].name;A.bones=A.bones||{};const B=A.bones[root]=A.bones[root]||{};if(B.rotate)continue;B.rotate=[{time:Math.round(T*1e4)/1e4}]}return j}
// kind: "seq" (frames + rigid parts on bones), "bones" (built-in effect as bones), "sp" (a loaded Spine file with the panel edits)
async function spModel(kind){use(cur);const f=FX[P.fx];
  kind=kind||(f.sp?"sp":spSeqOn()?"seq":"bones");
  if(kind==="sp"){const E=SPFX[f.sp],K=E&&E.K;if(!K||!K.raw)throw new Error("Эффект ещё загружается");const nm=f.name.replace(/[^\w\-]+/g,"_").replace(/^_+|_+$/g,"")||"effect",imgs=[];
    for(const p in K.img){const im=K.img[p];if(im&&!im._ph)imgs.push({name:p,src:im})}
    return{kind,name:nm,file:nm+"_spine",json:spBake(E),imgs,T:null,slots:K.names?K.names.length:0,rigid:0}}
  if(kind==="seq"){const q=await buildSpineSeq();return{kind,name:q.name,file:q.name+"_spine",json:spPadEnd(q.json,q.T),imgs:q.imgs.map(i=>({name:i.name,src:i.canvas})),T:q.T,slots:q.slots,rigid:q.rigid}}
  if(!f.spine||P.reverse)throw new Error("У этого эффекта нет выгрузки костями — только покадровая");
  const b=buildSpine(),nm=IMG.name,imgs=[{name:nm,src:scaledImage(S.src)}];if(b.round)imgs.push({name:nm+"_round",src:scaledImage(S.srcR)});for(const e of b.extra||[])imgs.push({name:e.name,src:e.canvas});
  return{kind,name:nm,file:outName()+"_spine",json:spPadEnd(b.json,Math.round(S.duration*1e4)/1e4),imgs,T:Math.round(S.duration*1e4)/1e4,slots:b.json.slots.length,rigid:b.json.slots.length}}
const spCanvas=src=>{if(src.getContext)return src;const w=src.naturalWidth||src.width,h=src.naturalHeight||src.height,c=mk(w,h);c.getContext("2d").drawImage(src,0,0);return c};
function spNotes(m){const j=m.json,an=Object.keys(j.animations||{});
  const how="1. Распакуйте архив целиком: файл "+m.name+".json и папка images должны лежать рядом.\n2. В Spine: меню Spine → Import Data… → выберите "+m.name+".json → New project → Import.\n3. Если картинки не появились: в дереве выберите узел Images и укажите путь к папке images из архива.\n\n";
  const what=m.kind==="seq"?"Внутри: "+m.slots+" слот(ов). "+m.rigid+" из них — одна картинка на своей кости с ключами Translate / Scale / Color (процедурная анимация), остальные — покадровые ключи Attachment; кадры лежат в images/<слот>/<слот>_N.png, как в обычном проекте с секвенциями. Их можно сдвигать по времени, красить, скрывать и удалять.\n"
    :m.kind==="bones"?"Внутри: "+m.slots+" слот(ов) на своих костях, движение — ключами костей и цвета слотов, картинок "+m.imgs.length+".\n"
    :"Внутри: загруженный Spine-эффект с правками из панели редактора (скорость и сдвиг анимаций, скрытые и перекрашенные слоты), картинок "+m.imgs.length+".\n";
  return how+what+(m.T?"Длительность "+m.T+" с, ":"")+(m.kind==="seq"?P.fps+" к/с, ":"")+"анимации: "+an.join(", ")+", версия данных "+((j.skeleton&&j.skeleton.spine)||"не указана")+".\n"}
// the archive for editing in Spine: skeleton .json, images/<name>.png, notes; the same layout for all three kinds
async function spEditFiles(m,onp){const files=[{name:m.name+".json",data:txt(JSON.stringify(m.json))}];let n=0;
  for(const im of m.imgs){files.push({name:"images/"+im.name+".png",data:await pngBytes(spCanvas(im.src))});if(++n%8===0){onp&&onp(n,m.imgs.length);await nextFrame()}}
  files.push({name:"КАК ОТКРЫТЬ В SPINE.txt",data:txt(spNotes(m))});return files}

/* ---------- checking an export ---------- */
// returns problems [{lvl:"err"|"warn",msg}] for a skeleton JSON whose pictures are named in imgs; T — the expected length in seconds, if known
function spCheck(j,imgs,T){const out=[],err=m=>{if(out.length<60)out.push({lvl:"err",msg:m})},warn=m=>{if(out.length<60)out.push({lvl:"warn",msg:m})},have=new Set(imgs||[]);
  if(!j||typeof j!=="object")return[{lvl:"err",msg:"нет JSON"}];
  if(!j.skeleton)warn("нет блока skeleton");
  const bones=j.bones||[],bi=new Map();if(!bones.length)err("нет костей");
  bones.forEach((b,i)=>{if(!b||!b.name)return err("кость №"+i+" без имени");if(bi.has(b.name))err("кость «"+b.name+"» повторяется");
    if(i===0&&b.parent)err("первая кость «"+b.name+"» не должна иметь родителя");if(i>0&&!b.parent)err("у кости «"+b.name+"» нет родителя");
    if(b.parent&&!bi.has(b.parent))err("родитель «"+b.parent+"» кости «"+b.name+"» не найден выше по списку");bi.set(b.name,i)});
  const slots=j.slots||[],si=new Map();if(!slots.length)err("нет слотов");
  slots.forEach((s,i)=>{if(!s||!s.name)return err("слот №"+i+" без имени");if(si.has(s.name))err("слот «"+s.name+"» повторяется");si.set(s.name,i);if(!bi.has(s.bone))err("кость «"+s.bone+"» слота «"+s.name+"» не найдена")});
  const skins=Array.isArray(j.skins)?j.skins:j.skins?Object.keys(j.skins).map(n=>({name:n,attachments:j.skins[n]})):[],inSkin={};
  if(!skins.length)err("нет скинов");
  const NOIMG=new Set(["boundingbox","clipping","path","point"]);
  for(const sk of skins)for(const sn in sk.attachments||{}){if(!si.has(sn))err("скин «"+sk.name+"»: слот «"+sn+"» не найден");const A=sk.attachments[sn];(inSkin[sn]=inSkin[sn]||new Set());
    for(const an in A){inSkin[sn].add(an);const a=A[an]||{},ty=a.type||"region";if(NOIMG.has(ty)){if(ty==="clipping"&&a.end&&!si.has(a.end))err("клиппинг «"+an+"»: конечный слот «"+a.end+"» не найден");continue}
      if(ty==="linkedmesh"){if(!a.parent)err("linkedmesh «"+an+"» без parent");}
      if(a.sequence){const c=a.sequence.count||0,st=a.sequence.start??1,dg=a.sequence.digits||0,base=a.path||an;for(let q=0;q<c;q++){const nm=base+String(st+q).padStart(dg,"0");if(!have.has(nm)){err("нет картинки «"+nm+"» для секвенции «"+an+"»");break}}continue}
      const p=a.path||an;if(!have.has(p))err("нет картинки «"+p+"» у вложения «"+an+"» слота «"+sn+"»");
      if(ty==="mesh"){const uv=a.uvs||[],vs=a.vertices||[],n=uv.length/2;if(uv.length%2)err("меш «"+an+"»: нечётное число uvs");
        if(vs.length!==uv.length){let k=0,cnt=0;while(k<vs.length){const bc=vs[k];k+=1+bc*4;cnt++}if(k!==vs.length||cnt!==n)err("меш «"+an+"»: вершин "+(vs.length===uv.length?n:cnt)+" при "+n+" uv")}
        for(const t of a.triangles||[])if(t<0||t>=n){err("меш «"+an+"»: треугольник ссылается на вершину "+t+" из "+n);break}
        if(a.hull&&a.hull>n)err("меш «"+an+"»: hull больше числа вершин")}}}
  slots.forEach(s=>{if(s.attachment&&!(inSkin[s.name]&&inSkin[s.name].has(s.attachment)))err("слот «"+s.name+"»: вложения «"+s.attachment+"» нет в скине")});
  const anims=j.animations||{},EPS=1e-3;let maxT=0;if(!Object.keys(anims).length)warn("нет анимаций");
  const keys=(arr,where)=>{if(!Array.isArray(arr))return err(where+": ключи не списком");let prev=-1;for(const k of arr){const t=k&&k.time||0;if(t<0)err(where+": время меньше нуля");if(t<prev-1e-6){err(where+": ключи идут не по времени ("+prev+" → "+t+")");break}prev=t;if(t>maxT)maxT=t;if(T&&t>T+EPS){err(where+": ключ на "+t+" с — дальше длительности "+T+" с");break}}};
  for(const an in anims){const A=anims[an]||{};
    for(const sn in A.slots||{}){if(!si.has(sn)){err(an+": слот «"+sn+"» не найден");continue}const TL=A.slots[sn];for(const ty in TL){keys(TL[ty],an+" / "+sn+" / "+ty);
      if(ty==="attachment")for(const k of TL[ty])if(k.name!=null&&!(inSkin[sn]&&inSkin[sn].has(k.name))){err(an+" / "+sn+": ключ на вложение «"+k.name+"», которого нет в скине");break}}}
    for(const bn in A.bones||{}){if(!bi.has(bn)){err(an+": кость «"+bn+"» не найдена");continue}const TL=A.bones[bn];for(const ty in TL)keys(TL[ty],an+" / "+bn+" / "+ty)}
    for(const n in A.ik||{})keys(A.ik[n],an+" / ik "+n);for(const n in A.transform||{})keys(A.transform[n],an+" / transform "+n);
    if(A.drawOrder||A.draworder)keys(A.drawOrder||A.draworder,an+" / drawOrder");if(A.events)keys(A.events,an+" / events");
    for(const sk in A.attachments||A.deform||{}){const D=(A.attachments||A.deform)[sk];for(const sn in D)for(const at in D[sn]){const v=D[sn][at];if(Array.isArray(v))keys(v,an+" / deform "+at);else for(const ty in v)keys(v[ty],an+" / "+ty+" "+at)}}}
  if(T&&maxT<T-0.05&&Object.keys(anims).length)warn("последний ключ на "+R(maxT,3)+" с, а длительность "+T+" с");
  for(const n of have)if(!n)err("картинка без имени");
  return out}

/* ---------- ?selftest=1: every effect's Spine export checked in memory ---------- */
(()=>{const q=new URLSearchParams(location.search).get("selftest");if(!q)return;const quick=q==="quick";
  const box=document.createElement("div");box.id="selftest";box.setAttribute("role","region");box.setAttribute("aria-label","Самопроверка выгрузки");
  box.style.cssText="position:fixed;inset:12px;z-index:50;background:var(--panel,#16181d);color:var(--tx,#eee);border:1px solid var(--line,#333);border-radius:12px;display:flex;flex-direction:column;font:13px/1.4 Inter,system-ui,sans-serif;box-shadow:0 10px 40px #0008";
  box.innerHTML="<div style='display:flex;gap:10px;align-items:center;padding:12px 14px;border-bottom:1px solid var(--line,#333)'><b style='font-size:15px'>Самопроверка выгрузки Spine</b><span id='stsum' style='color:var(--mut,#999)'></span><span style='flex:1'></span>"+
    "<button id='stcopy' class='sec'>Скопировать отчёт</button><button id='ststop' class='sec'>Стоп</button><button id='stclose' class='sec'>Закрыть</button></div>"+
    "<div style='overflow:auto;flex:1'><table id='sttab' style='width:100%;border-collapse:collapse'><thead><tr style='text-align:left;color:var(--mut,#999)'><th style='padding:6px 14px'>Эффект</th><th>Путь</th><th>Итог</th><th>Слотов</th><th>Картинок</th><th>Время</th><th style='padding-right:14px'>Что не так</th></tr></thead><tbody></tbody></table></div>";
  document.body.appendChild(box);const tb=box.querySelector("tbody"),sum=box.querySelector("#stsum");let stop=false;const rep=[];
  box.querySelector("#ststop").onclick=()=>{stop=true};box.querySelector("#stclose").onclick=()=>{stop=true;box.remove()};
  box.querySelector("#stcopy").onclick=async()=>{try{await navigator.clipboard.writeText(rep.map(r=>[r.name,r.kind,r.ok,r.slots,r.imgs,r.ms+" мс",r.msg].join("\t")).join("\n"));toast("Отчёт скопирован")}catch(e){toast("Браузер не дал доступ к буферу",1)}};
  const KIND={seq:"покадрово",bones:"кости",sp:"Spine-файл"};
  const row=r=>{const tr=document.createElement("tr");tr.style.borderTop="1px solid var(--line,#333)";const col=r.ok==="ошибка"?"var(--warn,#f66)":r.ok==="замечание"?"#e0b040":"var(--acc,#6c6)";
    [r.name,KIND[r.kind]||r.kind,r.ok,r.slots,r.imgs,r.ms+" мс",r.msg].forEach((v,i)=>{const td=document.createElement("td");td.textContent=v;td.style.padding="5px "+(i===0?"14px":"6px");td.style.verticalAlign="top";if(i===2){td.style.color=col;td.style.fontWeight="600"}if(i===6){td.style.whiteSpace="pre-wrap";td.style.color="var(--mut,#aaa)"}tr.appendChild(td)});tb.appendChild(tr)};
  window.SELFTEST={done:false,rows:rep};
  const go=async()=>{const keep=cur,list=[];for(const k in FX){const f=FX[k];if(f.sp)list.push([k,"sp"]);else{if(!quick)list.push([k,"seq"]);if(f.spine)list.push([k,"bones"])}}
    let bad=0,note=0,ok=0,i=0;
    for(const [k,kind] of list){if(stop)break;i++;sum.textContent="проверяю "+i+" из "+list.length+" · ошибок "+bad;
      const r={k,name:FX[k].name,kind,ok:"",slots:"",imgs:"",ms:0,msg:""},t0=performance.now();
      try{selectFx(k);if(kind==="sp"){const E=SPFX[FX[k].sp];loadSp(FX[k].sp);let n=0;while(E.state<2&&n++<300)await new Promise(res=>setTimeout(res,100));if(E.state!==2)throw new Error(E.err?E.err.message:"файлы эффекта не загрузились")}
        use(k);ensure(k);use(k);const m=await spModel(kind),pr=spCheck(m.json,m.imgs.map(x=>x.name),m.T);
        for(const im of m.imgs){const c=im.src,w=c.naturalWidth||c.width,h=c.naturalHeight||c.height;if(!(w>0&&h>0))pr.push({lvl:"err",msg:"пустая картинка «"+im.name+"»"})}
        const e=pr.filter(p=>p.lvl==="err"),w=pr.filter(p=>p.lvl==="warn");r.slots=(m.json.slots||[]).length;r.imgs=m.imgs.length;
        r.ok=e.length?"ошибка":w.length?"замечание":"ок";r.msg=pr.slice(0,6).map(p=>(p.lvl==="err"?"✕ ":"• ")+p.msg).join("\n")+(pr.length>6?"\n… ещё "+(pr.length-6):"")}
      catch(ex){r.ok="ошибка";r.msg="✕ выгрузка не собралась: "+(ex&&ex.message||ex)}
      r.ms=Math.round(performance.now()-t0);if(r.ok==="ошибка")bad++;else if(r.ok==="замечание")note++;else ok++;rep.push(r);row(r);await nextFrame()}
    sum.textContent=(stop?"остановлено · ":"готово · ")+"проверено "+rep.length+" из "+list.length+": ок "+ok+", с замечаниями "+note+", с ошибками "+bad;
    try{selectFx(keep)}catch(e){}window.SELFTEST.done=true;window.SELFTEST.summary={ok,note,bad,total:list.length}};
  setTimeout(go,400)})();

$("ex_spine").onclick=()=>run(async()=>{const m=await spModel(),files=await spEditFiles(m,(i,t)=>say("Spine: картинка "+i+" из "+t));await save(zip(files),m.file+".zip");
  return m.kind==="seq"?m.slots+" слот(ов): "+m.rigid+" костями, "+(m.slots-m.rigid)+" кадрами; "+m.imgs.length+" картинок":m.slots+" слот(ов), "+m.imgs.length+" картинок"},"Spine");

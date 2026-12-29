"use strict";
// One place for every Spine export. The three builders (frames hybrid buildSpineSeq, bones buildSpine, re-export of a loaded
// Spine file) give a model {kind,name,file,json,imgs,T}; spEditFiles turns any model into the same archive layout
// (skeleton .json + images/ + КАК ОТКРЫТЬ В SPINE.txt), and spCheck checks a model before it reaches a developer.
// ?selftest=1 in the editor address runs spCheck over every effect of the library and shows the result as a table.

// Spine counts an animation as long as its last key. When the effect ends on empty frames or a pause, the last key comes early and the
// animation would loop sooner than the preview; one key on the root bone at the full length keeps the timing (it changes nothing on screen), on whichever of its channels is not animated
function spPadEnd(j,T){if(!T)return j;let mx=0;const walk=v=>{if(Array.isArray(v)){for(const k of v)if(k&&typeof k==="object"){if(typeof k.time==="number"&&k.time>mx)mx=k.time;for(const q in k)if(q!=="curve"&&typeof k[q]==="object")walk(k[q])}}else if(v&&typeof v==="object")for(const q in v)walk(v[q])};
  for(const an in j.animations||{}){mx=0;const A=j.animations[an];walk(A);if(mx>=T-1e-4)continue;const root=j.bones[0].name,tt=Math.round(T*1e4)/1e4;A.bones=A.bones||{};const B=A.bones[root]=A.bones[root]||{};
    // a single key on a channel the root does not animate changes nothing (rotate/translate/shear add 0, scale multiplies by 1; translatex and the like count as that channel); if it animates all four, its last rotate value is held to the end
    const free=["rotate","translate","scale","shear"].find(c=>!B[c]&&!B[c+"x"]&&!B[c+"y"]);if(free){B[free]=[{time:tt}];continue}
    const R=B.rotate,last=R[R.length-1];if(last&&typeof last==="object"){const c=JSON.parse(JSON.stringify(last));delete c.curve;c.time=tt;R.push(c)}}return j}
// kind: "seq" (frames + rigid parts on bones), "bones" (built-in effect as bones), "sp" (a loaded Spine file with the panel edits)
// what a runtime has to support for this skeleton: two-colour tint (a slot's dark colour, rgb2/rgba2 keys) and blend modes other than normal
function spNeeds(j){let dark=(j.slots||[]).some(sl=>sl&&sl.dark),add=(j.slots||[]).some(sl=>sl&&sl.blend&&sl.blend!=="normal");if(!dark)for(const a in j.animations||{}){const S2=(j.animations[a]||{}).slots||{};for(const n in S2)if(S2[n]&&(S2[n].rgb2||S2[n].rgba2)){dark=true;break}if(dark)break}return{dark,add}}
const SP_HEAVY=800; // bones exports past this many slots get a hint about the frames mode (fire ≈2000, electric ≈1300 slots vs 1 slot in frames)
async function spModel(kind,id=cur){ensure(id); // a change made this frame is rebuilt before the export reads the pieces
  const f=FX[P.fx];
  kind=kind||(f.sp?"sp":spSeqOn()?"seq":"bones");
  if(kind==="sp"){const E=SPFX[f.sp],K=E&&E.K;if(!K||!K.raw)throw new Error("Эффект ещё загружается");const nm=clean(f.name)||"effect",imgs=[],ph=[];
    spFace(E,S.src);
    for(const p in K.img){const im=K.img[p];if(im)(im._ph?ph:imgs).push({name:p,src:im})}
    return{kind,name:nm,file:nm+"_spine",json:(j=>{if(j.skeleton)j.skeleton.images="./images/";if(P.kPause>0)for(const an of Object.keys(j.animations||{})){let mx=0;const w=v=>{if(Array.isArray(v)){for(const k of v)if(k&&typeof k==="object"){if(typeof k.time==="number"&&k.time>mx)mx=k.time;for(const q in k)if(q!=="curve"&&typeof k[q]==="object")w(k[q])}}else if(v&&typeof v==="object")for(const q in v)w(v[q])};w(j.animations[an]);
        const one={animations:{[an]:j.animations[an]},bones:j.bones};spPadEnd(one,Math.round((mx+P.kPause)*1e4)/1e4)}return j})(spBake(E)),imgs,ph,missing:ph.map(i=>i.name),T:null,slots:K.names?K.names.length:0,rigid:0}}
  if(kind==="seq"){const q=await buildSpineSeq();return{kind,name:q.name,file:q.name+"_spine",json:spPadEnd(q.json,q.T),imgs:q.imgs.map(i=>({name:i.name,src:i.canvas})),T:q.T,slots:q.slots,rigid:q.rigid}}
  if(!f.spine||revOn())throw new Error("У этого эффекта нет выгрузки костями — только покадровая");
  const b=buildSpine(),nm=IMG.name,imgs=[{name:nm,src:scaledImage(S.src)}];if(b.round)imgs.push({name:nm+"_round",src:scaledImage(S.srcR)});for(const e of b.extra||[])imgs.push({name:e.name,src:e.canvas});
  return{kind,name:nm,file:outName()+"_spine",json:spPadEnd(b.json,Math.round(S.duration*1e4)/1e4),imgs,T:Math.round(S.duration*1e4)/1e4,slots:b.json.slots.length,rigid:b.json.slots.length}}
const spCanvas=src=>{if(src.getContext)return src;const w=src.naturalWidth||src.width,h=src.naturalHeight||src.height,c=mk(w,h);c.getContext("2d").drawImage(src,0,0);return c};
function spNotes(m){const j=m.json,an=Object.keys(j.animations||{});
  const how="1. Распакуйте архив целиком: файл "+m.name+".json и папка images должны лежать рядом.\n2. В Spine: меню Spine → Import Data… → выберите "+m.name+".json → New project → Import.\n3. Если картинки не появились: в дереве выберите узел Images и укажите путь к папке images из архива.\n\n";
  const what=m.kind==="seq"?"Внутри: "+m.slots+" слот(ов). "+m.rigid+" из них — одна картинка на своей кости с ключами Translate / Scale / Color (процедурная анимация), остальные — покадровые ключи Attachment; кадры лежат в images/<слот>/<слот>_N.png, как в обычном проекте с секвенциями. Их можно сдвигать по времени, красить, скрывать и удалять.\n"
    :m.kind==="bones"?"Внутри: "+m.slots+" слот(ов) на своих костях, движение — ключами костей и цвета слотов, картинок "+m.imgs.length+".\n"
    :"Внутри: загруженный Spine-эффект с правками из панели редактора (скорость и сдвиг анимаций, скрытые и перекрашенные слоты), картинок "+m.imgs.length+".\n";
  // two-colour tint (slot "dark" or rgb2/rgba2 keys) and additive slots need the engine's support: said once, so a developer knows what to switch on
  const{dark,add}=spNeeds(j);
  const heavy=m.kind==="bones"&&m.slots>=SP_HEAVY?"Слотов много ("+m.slots+"): каждый слот рантайм считает и рисует отдельно, на телефоне это может быть тяжело. Галка «Spine покадрово» в редакторе собирает тот же эффект кадрами в один слот.\n":"";
  const eng=(dark?"Часть слотов окрашена двумя цветами (Tint Black, у слота есть тёмный цвет): в движке включите поддержку two-color tint, иначе тёмный цвет пропадёт и останется только светлый.\n":"")+(add?"Есть слоты в режиме смешивания Additive/Screen/Multiply — рендер движка должен их поддерживать.\n":"");
  return how+what+heavy+eng+(m.T?"Длительность "+m.T+" с, ":"")+(m.kind==="seq"?P.fps+" к/с, ":"")+"анимации: "+an.join(", ")+", версия данных "+((j.skeleton&&j.skeleton.spine)||"не указана")+".\n"}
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
      if(a.sequence){const c=a.sequence.count||0,st=a.sequence.start??1,dg=a.sequence.digits||0,base=a.path||a.name||an;for(let q=0;q<c;q++){const nm=base+String(st+q).padStart(dg,"0");if(!have.has(nm)){err("нет картинки «"+nm+"» для секвенции «"+an+"»");break}}continue}
      const p=a.path||a.name||an;if(!have.has(p))err("нет картинки «"+p+"» у вложения «"+an+"» слота «"+sn+"»");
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

/* ---------- packed atlas: "for the engine" archive ---------- */
// PNG writer over the browser's own deflate, so pages can be written premultiplied (a canvas would round dark pixels) and so the bytes are ours
async function pngEncode(w,h,px){const st=w*4,raw=new Uint8Array((st+1)*h),pr=new Uint8Array(st),cand=[new Uint8Array(st),new Uint8Array(st),new Uint8Array(st),new Uint8Array(st)];
  for(let y=0;y<h;y++){const row=px.subarray(y*st,(y+1)*st),up=y?px.subarray((y-1)*st,y*st):pr;let best=0,bs=Infinity;
    for(let f=0;f<4;f++){const o=cand[f],ft=[0,1,2,4][f];let sum=0;for(let i=0;i<st;i++){const a=i>=4?row[i-4]:0,b=up[i],c=i>=4?up[i-4]:0,x=row[i];let v;
        if(ft===0)v=x;else if(ft===1)v=x-a;else if(ft===2)v=x-b;else{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);v=x-(pa<=pb&&pa<=pc?a:pb<=pc?b:c)}
        v&=255;o[i]=v;sum+=v<128?v:256-v;if(sum>=bs)break}if(sum<bs){bs=sum;best=f}}
    raw[y*(st+1)]=[0,1,2,4][best];raw.set(cand[best],y*(st+1)+1)}
  const z=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const parts=[new Uint8Array([137,80,78,71,13,10,26,10])],chunk=(type,data)=>{const b=new Uint8Array(12+data.length),dv=new DataView(b.buffer);dv.setUint32(0,data.length);for(let i=0;i<4;i++)b[4+i]=type.charCodeAt(i);b.set(data,8);dv.setUint32(8+data.length,crc32(b.subarray(4,8+data.length)));parts.push(b)};
  const ih=new Uint8Array(13),dv=new DataView(ih.buffer);dv.setUint32(0,w);dv.setUint32(4,h);ih[8]=8;ih[9]=6;chunk("IHDR",ih);chunk("IDAT",z);chunk("IEND",new Uint8Array(0));
  let n=0;for(const p of parts)n+=p.length;const out=new Uint8Array(n);n=0;for(const p of parts){out.set(p,n);n+=p.length}return out}
// 256-colour PNG (palette + per-entry alpha), for the sprite sheet and engine atlas pages when «Сжатие PNG» is on.
// Colours are binned 5 bits a channel in premultiplied space (so faint pixels take few palette entries), split by median cut
// into 255 boxes, and every bin maps to its nearest palette entry; entry 0 is fully transparent. No dithering.
function png8Quant(px){const n=px.length>>2,idx=new Int32Array(1<<20).fill(-1),cnt=[],sr=[],sg=[],sb=[],sa=[],keyOf=new Int32Array(n);
  for(let i=0,p=0;i<n;i++,p+=4){const a=px[p+3];if(!a){keyOf[i]=-1;continue}const r=px[p]*a/255,g=px[p+1]*a/255,b=px[p+2]*a/255,k=((r>>3)<<15)|((g>>3)<<10)|((b>>3)<<5)|(a>>3);
    let j=idx[k];if(j<0){j=idx[k]=cnt.length;cnt.push(0);sr.push(0);sg.push(0);sb.push(0);sa.push(0)}cnt[j]++;sr[j]+=r;sg[j]+=g;sb[j]+=b;sa[j]+=a;keyOf[i]=j}
  const B=cnt.length,mr=new Float32Array(B),mg=new Float32Array(B),mb=new Float32Array(B),ma=new Float32Array(B);for(let j=0;j<B;j++){mr[j]=sr[j]/cnt[j];mg[j]=sg[j]/cnt[j];mb[j]=sb[j]/cnt[j];ma[j]=sa[j]/cnt[j]}
  const ch=[mr,mg,mb,ma],stat=ids=>{let w=0;const m=[0,0,0,0],v=[0,0,0,0];for(const j of ids){const c=cnt[j];w+=c;for(let q=0;q<4;q++)m[q]+=ch[q][j]*c}for(let q=0;q<4;q++)m[q]/=w||1;
      for(const j of ids){const c=cnt[j];for(let q=0;q<4;q++){const d=ch[q][j]-m[q];v[q]+=d*d*c}}let best=0;for(let q=1;q<4;q++)if(v[q]>v[best])best=q;return{w,m,score:v[0]+v[1]+v[2]+v[3],axis:best}};
  let boxes=B?[Object.assign({ids:Array.from({length:B},(_,j)=>j)},stat(Array.from({length:B},(_,j)=>j)))]:[];
  while(boxes.length<255){let bi=-1,bs=0;boxes.forEach((b,i)=>{if(b.ids.length>1&&b.score>bs){bs=b.score;bi=i}});if(bi<0)break;
    const b=boxes[bi],ax=ch[b.axis],ids=b.ids.slice().sort((x,y)=>ax[x]-ax[y]);let acc=0,cut=1;for(let i=0;i<ids.length-1;i++){acc+=cnt[ids[i]];if(acc>=b.w/2){cut=i+1;break}}
    const L=ids.slice(0,cut),R=ids.slice(cut);boxes.splice(bi,1,Object.assign({ids:L},stat(L)),Object.assign({ids:R},stat(R)))}
  const pal=[[0,0,0,0]].concat(boxes.map(b=>b.m)),P2=pal.length,map=new Uint8Array(B),near=()=>{for(let j=0;j<B;j++){let best=1,bd=Infinity;for(let k=1;k<P2;k++){const c=pal[k],d=(c[0]-mr[j])**2+(c[1]-mg[j])**2+(c[2]-mb[j])**2+(c[3]-ma[j])**2;if(d<bd){bd=d;best=k}}map[j]=best}};
  // two k-means passes over the bins pull every palette entry to the mean of the bins that use it
  for(let it=0;it<2;it++){near();const acc=pal.map(()=>[0,0,0,0,0]);for(let j=0;j<B;j++){const a=acc[map[j]],c=cnt[j];a[0]+=mr[j]*c;a[1]+=mg[j]*c;a[2]+=mb[j]*c;a[3]+=ma[j]*c;a[4]+=c}
    for(let k=1;k<P2;k++)if(acc[k][4])pal[k]=[acc[k][0]/acc[k][4],acc[k][1]/acc[k][4],acc[k][2]/acc[k][4],acc[k][3]/acc[k][4]]}near();
  const out=new Uint8Array(n);for(let i=0;i<n;i++)out[i]=keyOf[i]<0?0:map[keyOf[i]];
  // back to straight colour for PLTE / tRNS
  const plte=new Uint8Array(P2*3),trns=new Uint8Array(P2);pal.forEach((c,k)=>{const a=Math.round(c[3]);trns[k]=a;if(a){for(let q=0;q<3;q++)plte[k*3+q]=Math.max(0,Math.min(255,Math.round(c[q]*255/c[3])))}});
  return{out,plte,trns}}
async function png8Encode(w,h,px){const{out,plte,trns}=png8Quant(px),raw=new Uint8Array((w+1)*h);for(let y=0;y<h;y++)raw.set(out.subarray(y*w,(y+1)*w),y*(w+1)+1);
  const z=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const parts=[new Uint8Array([137,80,78,71,13,10,26,10])],chunk=(type,data)=>{const b=new Uint8Array(12+data.length),dv=new DataView(b.buffer);dv.setUint32(0,data.length);for(let i=0;i<4;i++)b[4+i]=type.charCodeAt(i);b.set(data,8);dv.setUint32(8+data.length,crc32(b.subarray(4,8+data.length)));parts.push(b)};
  const ih=new Uint8Array(13),dv=new DataView(ih.buffer);dv.setUint32(0,w);dv.setUint32(4,h);ih[8]=8;ih[9]=3;chunk("IHDR",ih);chunk("PLTE",plte);chunk("tRNS",trns);chunk("IDAT",z);chunk("IEND",new Uint8Array(0));
  let n=0;for(const p of parts)n+=p.length;const o=new Uint8Array(n);n=0;for(const p of parts){o.set(p,n);n+=p.length}return o}
const png8On=()=>{const e=document.getElementById("png8");return!!(e&&e.checked)};
// a canvas as PNG bytes for the game: 256 colours when «Сжатие PNG» is on, otherwise the browser's own PNG
async function outPng(c){if(!png8On())return pngBytes(c);const d=c.getContext("2d",{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;await nextFrame();return png8Encode(c.width,c.height,new Uint8Array(d.buffer,d.byteOffset,d.length))}
// MaxRects, best short side fit, no rotation: rectangles already include the padding
function mrBin(W,H){let free=[{x:0,y:0,w:W,h:H}];
  return{insert(w,h){let best=null,bs=Infinity,bl=Infinity;for(const f of free)if(w<=f.w&&h<=f.h){const a=f.w-w,b=f.h-h,s=Math.min(a,b),l=Math.max(a,b);if(s<bs||(s===bs&&l<bl)){best={x:f.x,y:f.y,w,h};bs=s;bl=l}}
      if(!best)return null;const nf=[],nw=[];for(const f of free){if(best.x>=f.x+f.w||best.x+w<=f.x||best.y>=f.y+f.h||best.y+h<=f.y){nf.push(f);continue}
        const add=r=>{r.n=1;nf.push(r);nw.push(r)};
        if(best.x>f.x)add({x:f.x,y:f.y,w:best.x-f.x,h:f.h});if(best.x+w<f.x+f.w)add({x:best.x+w,y:f.y,w:f.x+f.w-best.x-w,h:f.h});
        if(best.y>f.y)add({x:f.x,y:f.y,w:f.w,h:best.y-f.y});if(best.y+h<f.y+f.h)add({x:f.x,y:best.y+h,w:f.w,h:f.y+f.h-best.y-h})}
      // the rectangles kept from before never contain one another, so only pairs with a new one are checked (same result, far fewer checks)
      const ix=new Map();nf.forEach((r,i)=>ix.set(r,i));const inside=(a,b)=>a.x>=b.x&&a.y>=b.y&&a.x+a.w<=b.x+b.w&&a.y+a.h<=b.y+b.h,same=(a,b)=>a.x===b.x&&a.y===b.y&&a.w===b.w&&a.h===b.h;
      free=nf.filter((a,i)=>!(a.n?nf:nw).some(b=>{const j=ix.get(b);return j!==i&&inside(a,b)&&(j<i||!same(a,b))}));for(const r of free)delete r.n;return best}}}
// items [{w,h,...}] → pages [{w,h,items}] each item gets x,y; pages no bigger than max, cut to what is used
function packPages(items,max,pad){const pages=[],ord=items.slice().sort((a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h)||b.w*b.h-a.w*a.h);
  for(const it of ord){if(it.w>max||it.h>max)throw new Error("картинка «"+it.name+"» "+it.w+"×"+it.h+" больше страницы "+max+" px — выберите страницу крупнее или уменьшите Scale");
    let r=null,pg=null;for(const p of pages){r=p.bin.insert(it.w+pad,it.h+pad);if(r){pg=p;break}}
    if(!r){pg={bin:mrBin(max+pad,max+pad),items:[],w:0,h:0};pages.push(pg);r=pg.bin.insert(it.w+pad,it.h+pad)}
    it.x=r.x;it.y=r.y;pg.items.push(it);pg.w=Math.max(pg.w,it.x+it.w);pg.h=Math.max(pg.h,it.y+it.h)}
  pages.forEach(p=>{delete p.bin});return pages}
// cuts the empty margin off a picture: {c (trimmed canvas), ox, oy (offset from the left and from the BOTTOM, as Spine atlases count), ow, oh}
function trimImg(src){const c0=spCanvas(src),w=c0.width,h=c0.height,d=c0.getContext("2d",{willReadFrequently:true}).getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0,p=3;y<h;y++)for(let x=0;x<w;x++,p+=4)if(d[p]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0){x0=y0=0;x1=y1=0}const tw=x1-x0+1,th=y1-y0+1;let c=c0;if(tw!==w||th!==h){c=mk(tw,th);c.getContext("2d").drawImage(c0,-x0,-y0)}return{c,ox:x0,oy:h-y1-1,ow:w,oh:h,w:tw,h:th}}
// A local rig can contain regions wider than the user's usual page. Do not persist
// the temporary minimum when switching between the engine and edit archives.
function spPageLimit(){
  const pg=$("sppage"),m=SPFX[FX[cur]?.sp]?.m;
  if(!pg)return;
  const preferred=pg.dataset.preferred||pg.value;
  pg.dataset.preferred=preferred;
  const min=m?.minPage||0;
  for(const option of pg.options)option.disabled=+option.value<min;
  pg.value=String(Math.max(+preferred,min));
}
const spPrefs=()=>{const v=k=>{const e=document.getElementById(k);return e?e:null};return{mode:(v("spmode")||{}).value||"edit",page:+((v("sppage")||{}).value||2048),pma:!!(v("sppma")||{}).checked,png8:png8On()}};
// "for the engine": skeleton .json + .atlas + PNG pages (name.png, name_2.png, …), the layout every Spine runtime loads
// pictures that never loaded: a runtime refuses an atlas without their regions, so the engine export stops; the viewer check draws the pink stand-ins
function spMissText(m){const l=m.missing||[];return l.slice(0,5).map(n=>"«"+n+"»").join(", ")+(l.length>5?" и ещё "+(l.length-5):"")}
async function spEngineFiles(m,o,onp){o=Object.assign(spPrefs(),o||{});const pad=2,items=[];let i=0;
  if(m.missing&&m.missing.length&&!o.placeholders)throw new Error("Нет картинок: "+spMissText(m)+". Без них эффект не загрузится в движке. Добавьте эти PNG вместе с файлом эффекта и повторите.");
  const src=o.placeholders?m.imgs.concat(m.ph||[]):m.imgs;
  for(const im of src){const t=trimImg(im.src);items.push(Object.assign(t,{name:im.name}));if(++i%16===0){onp&&onp("обрезаю картинки "+i+" из "+src.length);await nextFrame()}}
  const pages=packPages(items,o.page,pad),files=[{name:m.name+".json",data:txt(JSON.stringify(m.json))}],f=P.smooth===false?"Nearest":"Linear";let atlas="",area=0;
  for(let pi=0;pi<pages.length;pi++){const pg=pages[pi],fn=m.name+(pi?"_"+(pi+1):"")+".png",c=mk(pg.w,pg.h),g=c.getContext("2d",{willReadFrequently:true});
    for(const it of pg.items)g.drawImage(it.c,it.x,it.y);const id=g.getImageData(0,0,pg.w,pg.h),px=id.data;
    if(o.pma)for(let q=0;q<px.length;q+=4){const a=px[q+3];if(a<255){px[q]=Math.round(px[q]*a/255);px[q+1]=Math.round(px[q+1]*a/255);px[q+2]=Math.round(px[q+2]*a/255)}}
    onp&&onp("страница атласа "+(pi+1)+" из "+pages.length);files.push({name:fn,data:await (o.png8?png8Encode:pngEncode)(pg.w,pg.h,new Uint8Array(px.buffer,px.byteOffset,px.length))});area+=pg.w*pg.h;
    atlas+=(pi?"\n":"")+fn+"\nsize:"+pg.w+","+pg.h+"\nfilter:"+f+","+f+(o.pma?"\npma:true":"")+"\n";
    for(const it of pg.items.slice().sort((a,b)=>a.name<b.name?-1:1)){atlas+=it.name+"\nbounds:"+it.x+","+it.y+","+it.w+","+it.h+"\n";if(it.ox||it.oy||it.ow!==it.w||it.oh!==it.h)atlas+="offsets:"+it.ox+","+it.oy+","+it.ow+","+it.oh+"\n"}}
  files.splice(1,0,{name:m.name+".atlas",data:txt(atlas)});
  const sum=items.reduce((s,t)=>s+t.ow*t.oh,0);
  files.push({name:"КАК ПОДКЛЮЧИТЬ.txt",data:txt("Spine для движка: "+m.name+".json (скелет), "+m.name+".atlas и "+pages.length+" PNG-страниц(ы) атласа. Положите все файлы в одну папку и загрузите скелет вместе с атласом средствами рантайма Spine.\n"+
    "Атлас: страница до "+o.page+" px, отступ "+pad+" px, картинки обрезаны по прозрачности (offsets), без поворота, "+(o.pma?"premultiplied alpha — включите PMA в рантайме.":"обычная (straight) альфа, без premultiplied alpha.")+(o.png8?" PNG сжаты до 256 цветов с прозрачностью (индексированные).":"")+"\n"+
    "Регионов "+items.length+", площадь страниц "+area+" px² вместо "+sum+" px² у исходных картинок.\nВерсия данных "+((m.json.skeleton&&m.json.skeleton.spine)||"не указана")+". Чтобы править эффект в самом Spine, выгрузите его в режиме «Для правки в Spine» (JSON + images).\n")});
  return{files,pages:pages.map(p=>({w:p.w,h:p.h,n:p.items.length})),regions:items.length,area,src:sum}}
async function viewerFiles(){const m=await spModel(),e=await spEngineFiles(m,{pma:false,placeholders:true},s=>say("Проверка: "+s));return{name:m.name,files:e.files}}
$("ex_spine").onclick=()=>run(async()=>{const m=await spModel(),o=spPrefs();
  if(o.mode==="engine"){const e=await spEngineFiles(m,o,s=>say("Spine: "+s));await save(zip(e.files),m.file+"_engine.zip");return e.regions+" регионов на "+e.pages.length+" стр. атласа ("+e.pages.map(p=>p.w+"×"+p.h).join(", ")+")"}
  const files=await spEditFiles(m,(i,t)=>say("Spine: картинка "+i+" из "+t));await save(zip(files),m.file+".zip");
  return (m.kind==="seq"?m.slots+" слот(ов): "+m.rigid+" костями, "+(m.slots-m.rigid)+" кадрами; "+m.imgs.length+" картинок":m.slots+" слот(ов), "+m.imgs.length+" картинок")+(m.missing&&m.missing.length?"; нет картинок: "+spMissText(m):"")+(m.kind==="bones"&&m.slots>=SP_HEAVY?"; слотов много — в движке легче будет с галкой «Spine покадрово»":"")},"Spine");
(()=>{const mo=$("spmode"),pg=$("sppage"),pm=$("sppma"),card=$("ex_spine");if(!mo)return;
  const p8=$("png8"),load=()=>{try{const s=JSON.parse(localStorage.getItem("cvfx.spout.v1")||"{}");if(s.mode)mo.value=s.mode;if(s.page)pg.value=String(s.page);pm.checked=!!s.pma;if(p8)p8.checked=!!s.png8}catch(e){}},
    sync=()=>{const en=mo.value==="engine";$("spatl").hidden=!en;card.querySelector("small").textContent=en?"JSON + атлас":"JSON + images";card.title=en?"Spine для движка: skeleton .json, .atlas и упакованные PNG-страницы":"Spine для правки: skeleton .json и папка images — открывается через Import Data";
      try{localStorage.setItem("cvfx.spout.v1",JSON.stringify({mode:mo.value,page:+(pg.dataset.preferred||pg.value),pma:pm.checked,png8:!!(p8&&p8.checked)}))}catch(e){}};
  const targets=document.querySelectorAll(".export-for button");
  function group(mode){
    const ids=mode==="edit"?["spine","gif","video"]:["spine","sheet","dev","json"];
    targets.forEach(b=>b.setAttribute("aria-pressed",mode===b.dataset.for));
    document.querySelectorAll(".exports .xc").forEach(b=>b.hidden=mode!=="all"&&!ids.includes(b.id.slice(3)));
  }
  targets.forEach(b=>b.onclick=()=>{const mode=b.dataset.for;if(mode!=="all"){mo.value=mode;sync()}group(mode)});
  group("all");
  load();spPageLimit();sync();mo.onchange=()=>{sync();group("all")};pg.onchange=()=>{pg.dataset.preferred=pg.value;sync()};pm.onchange=sync;if(p8)p8.addEventListener("change",sync)})();

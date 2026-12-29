"use strict";
// Weight estimate in the export pane, before anything is exported: a few frames spread over the effect are drawn, trimmed and
// saved as PNG the same way the sprite sheet is, and their average size is multiplied by the frame count.
// For the frame-by-frame Spine export only the most images it can have is shown: repeated frames and parts that move as one image are dropped at export.
const WGT={tok:0,timer:0,last:"",cache:new Map()};
function wgtKey(){const L=sheetLayout();return P.fx+"|"+L.fw+"x"+L.fh+"|"+L.n+"|"+(P.reverse?1:0)+"|"+$("pack").checked+"|"+IMG.name+"|"+(IMG.gen||0)+"|"+S.W+"x"+S.H+"|"+png8On()+"|"+JSON.stringify(P)+layParse(P.lay).map(l=>l.off||!CTX[l.fx]?"":"|"+JSON.stringify(CTX[l.fx].P)).join("")}
// images the frame-by-frame Spine export can have at most, in frames' worth: one per frame for every slot, fewer for a timeline layer that keeps every 2nd or 3rd frame
function wgtTracks(){const f=FX[P.fx],K=f.kit?KIT[P.kit]:null,main=K?K.L.filter(l=>l.y!=="sym").length+(P.kOnly?0:1):1,LAY=layParse(P.lay).filter(l=>!l.off&&CTX[l.fx]&&CTX[l.fx].P!==P&&FX[l.fx]);
  if(!LAY.length)return main;return main+LAY.reduce((a,l)=>a+1/Math.max(1,Math.round(l.ef||1)),0)}
const mbTxt=b=>b>=1048576?(b/1048576).toFixed(b>=10485760?0:1).replace(".",",")+" МБ":Math.max(1,Math.round(b/1024))+" КБ";
// frames that follow each other sit side by side in the sheet, and PNG packs their similar rows together, so the sample is
// a few strips of neighbouring frames rather than single frames
async function wgtSample(groups,run,tok){const L=sheetLayout(),fr=mk(L.fw,L.fh),fc=fr.getContext("2d",{willReadFrequently:true}),pack=$("pack").checked;let bytes=0,cnt=0;
  run=Math.min(run,L.n);groups=Math.max(1,Math.min(groups,Math.floor(L.n/run)));
  for(let g=0;g<groups;g++){const i0=Math.min(L.n-run,Math.floor(L.n*(g+0.5)/groups-run/2)),cuts=[];
    for(let i=i0;i<i0+run;i++){if(tok!==WGT.tok||busy)return null;use(cur);fc.setTransform(1,0,0,1,0,0);fc.clearRect(0,0,L.fw,L.fh);render(fc,rt(frameT(i)),P.scale);
      let x0=0,y0=0,x1=L.fw-1,y1=L.fh-1;if(pack){const d=fc.getImageData(0,0,L.fw,L.fh).data;x0=L.fw;y0=L.fh;x1=y1=-1;for(let y=0,p=3;y<L.fh;y++)for(let x=0;x<L.fw;x++,p+=4)if(d[p]>0){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}if(x1<0)x0=y0=x1=y1=0}
      const c=mk(x1-x0+1,y1-y0+1);c.getContext("2d").drawImage(fr,-x0,-y0);cuts.push(c)}
    const sw=cuts.reduce((a,c)=>a+c.width+2,0),sh=Math.max(...cuts.map(c=>c.height)),st=mk(sw,sh),sx=st.getContext("2d");let x=0;for(const c of cuts){sx.drawImage(c,x,0);x+=c.width+2}
    bytes+=(await outPng(st)).length;cnt+=cuts.length;await new Promise(r=>setTimeout(r,0))}
  return{bytes:bytes/cnt,n:cnt}}
// Spine files the sheet draws (the effect and its layers) that have not loaded yet: the estimate waits for them instead of measuring a poster
function wgtSpWait(){if(typeof SPFX==="undefined")return false;const ids=[];if(FX[P.fx].sp)ids.push(FX[P.fx].sp);for(const l of layParse(P.lay))if(!l.off&&own(FX,l.fx)&&FX[l.fx].sp)ids.push(FX[l.fx].sp);
  let wait=false;for(const id of ids){const E=SPFX[id];if(E&&E.state!==2&&E.state!==3){wait=true;if(!E.state)loadSp(id)}}return wait}
async function wgtRun(){const el=$("wgt");if(!el||!IMG.src)return;if(wgtSpWait()){el.textContent="Оценка веса: жду загрузку Spine…";WGT.run="";clearTimeout(WGT.timer);WGT.timer=setTimeout(wgtRun,800);return}const tok=++WGT.tok,key=wgtKey();WGT.run=key;try{
  let r=WGT.cache.get(key);if(!r){el.textContent="Оценка веса: считаю…";const s=await wgtSample(6,3,tok);if(!s)return;const L=sheetLayout();
    // the JSON adds about 0.26 KB a frame
    r={sheet:s.bytes*L.n+L.n*260,frames:L.n};if(WGT.cache.size>40)WGT.cache.clear();WGT.cache.set(key,r)}
  if(tok!==WGT.tok)return;const f=FX[P.fx],L=sheetLayout();let t="Оценка веса: спрайт-лист ≈ "+mbTxt(r.sheet)+" ("+r.frames+" кадр."+")";
  if(f.sp)t+=", Spine · images 1×, атлас ×"+P.scale+"";else if(spSeqOn())t+=", Spine покадрово — до "+Math.ceil(wgtTracks()*L.n)+" картинок";else{const n=1+((S.srcR&&P.round>0)?1:0);t+=", Spine костями — "+n+(n>1?" картинки":" картинка")+" и JSON"}
  t+=". Сколько весит готовый архив, видно после выгрузки.";el.textContent=t;WGT.last=t}finally{if(WGT.run===key)WGT.run=null}}
// the same settings while an estimate is running (the preview quality changing under load) do not restart it
function wgtSoon(){try{if(WGT.run&&WGT.run===wgtKey())return}catch(e){}clearTimeout(WGT.timer);WGT.tok++;const el=$("wgt");if(el&&!el.textContent)el.textContent="Оценка веса: считаю…";WGT.timer=setTimeout(function f(){if(busy){WGT.timer=setTimeout(f,900);return}wgtRun().catch(()=>{})},900)}
(()=>{if(typeof stats!=="function"||!$("wgt"))return;const base=stats;stats=function(){const r=base.apply(this,arguments);wgtSoon();return r};
  for(const id of ["spSeq","pack","png8"])$(id).addEventListener("change",wgtSoon);wgtSoon()})();

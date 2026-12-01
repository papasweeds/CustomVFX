"use strict";
// Ready-made Spine VFX from effects/spine/<id>/ played over the picture. Files are loaded on demand:
// until an effect is opened (or hovered in the library) only its small poster.png is used.
const SPFX={};
function registerSp(m,local){
  const id="s_"+m.id,E=SPFX[m.id]={m,state:local?2:0,K:local||null,poster:null,err:null};
  FX[id]={sp:m.id,grp:m.group||"ui",poster:m.poster??0.4,name:m.name,preset:{sp:m.id,pad:90,soft:14,kOnly:true,kT:1,kSize:1,kGlow:0,kPause:0,kC1:"#3aa0ff",spTint:0,spX:0,spY:0,spBehind:false}};
  CTX[id]={P:Object.assign({fx:id,scale:1,fps:30,smooth:true},BASE,FX[id].preset),S:blankS(),dirty:true,poster:true};
  if(!local){const im=new Image();im.onload=()=>{E.poster=im;CTX[id].poster=true};im.src=EFFECTS_BASE+"spine/"+m.id+"/poster.png"}
  return id;
}
function loadSp(id){
  const E=SPFX[id];if(E.state)return;E.state=1;const base=EFFECTS_BASE+"spine/"+id+"/";
  fetch(base+"skeleton.json").then(r=>{if(!r.ok)throw new Error("skeleton.json: "+r.status);return r.json()}).then(j=>{
    const K=SPL.parse(j);
    return Promise.all([...K.paths].map(p=>new Promise(res=>{const im=new Image();im.onload=()=>{K.img[p]=im;res()};im.onerror=()=>res();im.src=base+"images/"+p.split("/").map(encodeURIComponent).join("/")+".png"})))
      .then(()=>{K.bounds=SPL.bounds(K,40);E.K=K;E.state=2;for(const k in FX)if(FX[k].sp===id){CTX[k].dirty=true;CTX[k].poster=true}});
  }).catch(e=>{E.state=3;E.err=e});
}
// a Spine export dropped in as a .zip: skeleton .json plus an images folder
async function spFromZip(files,fallbackName){
  const names=Object.keys(files),dec=new TextDecoder();let j=null,jn="";
  for(const n of names){if(!/\.json$/i.test(n)||/(^|\/)\./.test(n))continue;try{const o=JSON.parse(dec.decode(files[n]));if(o&&o.bones&&o.slots&&o.skins){j=o;jn=n;break}}catch(e){}}
  if(!j)throw new Error("в архиве нет Spine JSON (нужны bones, slots, skins)");
  const K=SPL.parse(j),dir=jn.includes("/")?jn.slice(0,jn.lastIndexOf("/")+1):"",low={};names.forEach(n=>{low[n.toLowerCase()]=n});let missing=0;
  await Promise.all([...K.paths].map(p=>new Promise(res=>{const cand=[dir+"images/"+p+".png",dir+p+".png","images/"+p+".png",p+".png"].map(c=>low[c.toLowerCase()]).find(Boolean)||names.find(n=>n.toLowerCase().endsWith("/"+p.toLowerCase()+".png"));
    if(!cand){missing++;return res()}const u=URL.createObjectURL(new Blob([files[cand]],{type:"image/png"})),im=new Image();im.onload=()=>{K.img[p]=im;res()};im.onerror=()=>{missing++;res()};im.src=u})));
  if(!Object.keys(K.img).length)throw new Error("в архиве не нашлось картинок эффекта");
  K.bounds=SPL.bounds(K,40);const base=(jn.split("/").pop()||fallbackName).replace(/(_spine)?\.json$/i,""),sid=("u_"+base).replace(/[^a-zA-Z0-9_]/g,"_");
  return {id:registerSp({id:sid,name:base.replace(/_/g," "),duration:K.dur,group:"user"},K),missing};
}
function buildSp(){const E=SPFX[P.sp],d=(E.K?E.K.dur:E.m.duration||2)*P.kT;S.loop=!(P.kPause>0);S.duration=Math.max(0.2,d+(P.kPause>0?P.kPause:0))}
function renderSp(ctx,t,s,fw,fh){
  const E=SPFX[P.sp],pad=P.pad,W=S.W,H=S.H,X=(pad+W/2)*s,Y=(pad+H/2)*s;
  if(E.state===0&&(P.fx===cur||(typeof hov!=="undefined"&&P.fx===hov)))loadSp(P.sp);
  const sym=()=>{if(!P.kOnly){ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.drawImage(S.src,pad*s,pad*s,W*s,H*s)}};
  if(E.state!==2){sym();if(E.poster){const m=Math.min(fw,fh)*0.92;ctx.globalAlpha=E.state===1?0.45:1;ctx.drawImage(E.poster,X-m/2,Y-m/2,m,m);ctx.globalAlpha=1}return}
  const K=E.K,b=K.bounds,bw=Math.max(1,b[2]-b[0]),bh=Math.max(1,b[3]-b[1]),k=Math.min((W+2*pad)/bw,(H+2*pad)/bh)*0.96*P.kSize*s;
  const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,ox=P.spX/100*(W+2*pad)*s,oy=P.spY/100*(H+2*pad)*s,te=t/P.kT;
  if(!P.spBehind)sym();
  if(te<=K.dur+1e-6){
    const L=layer("SP",fw,fh);L.imageSmoothingEnabled=true;SPL.draw(L,K,Math.min(te,K.dur),[k,0,0,-k,X+ox-k*cx,Y+oy+k*cy]);
    if(P.spTint>0){const T=layer("SPT",fw,fh);T.drawImage(L.canvas,0,0);T.globalCompositeOperation="color";T.fillStyle=P.kC1;T.fillRect(0,0,fw,fh);T.globalCompositeOperation="destination-in";T.drawImage(L.canvas,0,0);
      L.globalCompositeOperation="source-atop";L.globalAlpha=Math.min(1,P.spTint);L.drawImage(T.canvas,0,0);L.globalAlpha=1;L.globalCompositeOperation="source-over"}
    ctx.setTransform(1,0,0,1,0,0);
    if(P.kGlow>0){const q=Math.max(2,Math.min(fw,fh)*0.012),gw=Math.max(1,Math.ceil(fw/q)),gh=Math.max(1,Math.ceil(fh/q)),G=layer("SPG",gw,gh);G.imageSmoothingEnabled=true;G.imageSmoothingQuality="high";G.drawImage(L.canvas,0,0,gw,gh);
      ctx.imageSmoothingEnabled=true;ctx.globalCompositeOperation="lighter";ctx.globalAlpha=Math.min(1,P.kGlow*0.6);ctx.drawImage(G.canvas,0,0,fw,fh);ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1}
    ctx.drawImage(L.canvas,0,0);ctx.imageSmoothingEnabled=P.smooth}
  if(P.spBehind)sym();
}

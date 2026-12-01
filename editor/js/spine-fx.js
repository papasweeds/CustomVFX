"use strict";
// Ready-made Spine VFX from effects/spine/<id>/ played over the picture. Files are loaded on demand:
// until an effect is opened (or hovered in the library) only its small poster.png is used.
const SPFX={};
function registerSp(m){
  const id="s_"+m.id,E=SPFX[m.id]={m,state:0,K:null,poster:null,err:null};
  FX[id]={sp:m.id,grp:"spine",poster:m.poster??0.4,name:m.name,preset:{sp:m.id,pad:90,soft:14,kOnly:true,kT:1,kSize:1,spX:0,spY:0,spBehind:false}};
  CTX[id]={P:Object.assign({fx:id,scale:1,fps:30,smooth:true},BASE,FX[id].preset),S:blankS(),dirty:true,poster:true};
  const im=new Image();im.onload=()=>{E.poster=im;CTX[id].poster=true};im.src=EFFECTS_BASE+"spine/"+m.id+"/poster.png";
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
function buildSp(){const E=SPFX[P.sp];S.loop=true;S.duration=Math.max(0.2,(E.K?E.K.dur:E.m.duration||2)*P.kT)}
function renderSp(ctx,t,s,fw,fh){
  const E=SPFX[P.sp],pad=P.pad,W=S.W,H=S.H,X=(pad+W/2)*s,Y=(pad+H/2)*s;
  if(E.state===0&&(P.fx===cur||(typeof hov!=="undefined"&&P.fx===hov)))loadSp(P.sp);
  const sym=()=>{if(!P.kOnly){ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.drawImage(S.src,pad*s,pad*s,W*s,H*s)}};
  if(E.state!==2){sym();if(E.poster){const m=Math.min(fw,fh)*0.92;ctx.globalAlpha=E.state===1?0.45:1;ctx.drawImage(E.poster,X-m/2,Y-m/2,m,m);ctx.globalAlpha=1}return}
  const K=E.K,b=K.bounds,bw=Math.max(1,b[2]-b[0]),bh=Math.max(1,b[3]-b[1]),k=Math.min((W+2*pad)/bw,(H+2*pad)/bh)*0.96*P.kSize*s;
  const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,ox=P.spX/100*(W+2*pad)*s,oy=P.spY/100*(H+2*pad)*s;
  if(!P.spBehind)sym();
  ctx.imageSmoothingEnabled=true;SPL.draw(ctx,K,Math.min(t/P.kT,K.dur),[k,0,0,-k,X+ox-k*cx,Y+oy+k*cy]);ctx.imageSmoothingEnabled=P.smooth;
  if(P.spBehind)sym();
}

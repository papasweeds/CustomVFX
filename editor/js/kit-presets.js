"use strict";
// Effect library loader. Presets live in /effects as JSON files listed in effects/manifest.json.
// Format of one file is documented in effects/README.md.
const KIT={},SPLIST=[];
const EFFECTS_BASE="../effects/";
function addKit(o){
  if(!o||typeof o.id!=="string"||!Array.isArray(o.layers))throw new Error("В файле нет полей id и layers");
  const id=o.id.replace(/[^a-zA-Z0-9_]/g,"_"),skipped=[];
  const L=o.layers.filter(l=>{const ok=l&&typeof l==="object"&&(l.y==="sym"||(own(KP,l.y)&&typeof KP[l.y]==="function"));if(!ok)skipped.push(l&&l.y);return ok});
  // an easing name the player does not know falls back to the layer's own default instead of breaking every frame
  L.forEach(l=>{for(const k in l)if(typeof l[k]==="number"&&!isFinite(l[k]))delete l[k];if(typeof l.n==="number")l.n=Math.max(0,Math.min(400,Math.round(l.n)));if(typeof l.sp==="number")l.sp=Math.max(0,Math.min(200,l.sp));if(typeof l.res==="number")l.res=Math.max(16,Math.min(400,Math.round(l.res)))});
  L.forEach(l=>{if(l.e!=null&&!Object.prototype.hasOwnProperty.call(KE,l.e))delete l.e});
  // a layer without a start or a length would never be drawn: it starts at 0 and lasts the whole effect
  L.forEach(l=>{if(l.y==="sym")return;l.a=Math.max(0,+l.a||0);if(!(+l.d>0))l.d=Math.max(0.05,Math.min(600,+o.duration||1))});
  KIT[id]={n:String(o.name||id),d:Math.max(0.05,Math.min(600,+o.duration||1)),pal:o.palette||"white",L,loop:!!o.loop,only:!!o.only,sym:!!o.sym,grp:o.group||"user"};
  return {id,skipped};
}
async function loadEffects(){
  const get=u=>fetch(EFFECTS_BASE+u,{cache:"no-cache"}).then(r=>{if(!r.ok)throw new Error(u+": "+r.status);return r.json()});
  const m=await get("manifest.json"),failed=[];
  const list=await Promise.all(m.kit.map(id=>get("kit/"+id+".json").catch(()=>null)));
  list.forEach((o,i)=>{try{addKit(o)}catch(e){failed.push(m.kit[i])}});
  (m.spine||[]).forEach(e=>{if(e&&e.id)SPLIST.push(e)});
  return failed;
}

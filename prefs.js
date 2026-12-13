"use strict";
// Shared interface preferences for the site shell and the editor (same origin, one localStorage key).
(function(){
  const KEY="cvfx.prefs.v1",DEF={theme:"dark",accent:"#2bb8ff",fs:100,fw:400,alpha:92,lang:"ru",tour:0,setup:0,snd:1};
  const THEMES=["dark","light","contrast","cyber"];
  // a value of the wrong kind (a hand-edited or old settings file) falls back to the default instead of breaking sizes and weights
  const clean=p=>{const o=Object.assign({},DEF);if(p&&typeof p==="object")for(const k in DEF){const v=p[k];if(v==null)continue;if(typeof DEF[k]==="number"){const n=+v;if(isFinite(n))o[k]=n}else if(typeof v===typeof DEF[k])o[k]=v}
    if(!/^#[0-9a-f]{6}$/i.test(o.accent))o.accent=DEF.accent;if(!/^(ru|en|uk)$/.test(o.lang))o.lang=DEF.lang;if(!THEMES.includes(o.theme))o.theme=DEF.theme;return o};
  const load=()=>{let p={};try{p=JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){}return clean(p)};
  const ink=hex=>{const n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;return 0.299*r+0.587*g+0.114*b>150?"#0b0b0d":"#ffffff"};
  function apply(p){const r=document.documentElement,s=r.style;r.dataset.theme=p.theme;r.lang=p.lang;
    if(p.theme==="contrast"||!/^#[0-9a-f]{6}$/i.test(p.accent)){s.removeProperty("--acc");s.removeProperty("--acc-ink")}else{s.setProperty("--acc",p.accent);s.setProperty("--acc-ink",ink(p.accent))}
    s.setProperty("--ui",Math.max(0.85,Math.min(1.35,p.fs/100)));s.setProperty("--fw",p.fw);s.setProperty("--fwb",Math.min(700,+p.fw+200));s.setProperty("--pa",Math.max(0.55,Math.min(1,p.alpha/100)))}
  let cur=load();apply(cur);
  const api=window.CVFX_PREFS={DEF,on:[],get:()=>Object.assign({},cur),
    set(patch){const lang=cur.lang;cur=Object.assign({},cur,patch);try{localStorage.setItem(KEY,JSON.stringify(cur))}catch(e){}apply(cur);api.on.forEach(f=>f(cur,cur.lang!==lang))}};
  addEventListener("storage",e=>{if(e.key!==KEY)return;const lang=cur.lang;cur=load();apply(cur);api.on.forEach(f=>f(cur,cur.lang!==lang))});
})();

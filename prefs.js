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
  // accent as text: the chosen colour, moved toward black (light theme) or white (dark themes) only as far as it takes to read at 4.5:1 on panels and fields
  const lum=hex=>{const n=parseInt(hex.slice(1),16);return[n>>16&255,n>>8&255,n&255].map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}).reduce((s,v,i)=>s+v*[0.2126,0.7152,0.0722][i],0)};
  const cr=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
  const BGS={dark:["#141418","#26262e"],light:["#fafafc","#e6e6ec"],cyber:["#0e0c1c","#19162e"]};
  const accTx=(hex,theme)=>{const bg=BGS[theme];if(!bg)return null;const to=theme==="light"?0:255,n=parseInt(hex.slice(1),16),c=[n>>16&255,n>>8&255,n&255];
    for(let k=0;k<=20;k++){const m="#"+c.map(v=>Math.round(v+(to-v)*k/20).toString(16).padStart(2,"0")).join("");if(Math.min(...bg.map(b=>cr(m,b)))>=4.5||k===20)return m}};
  function apply(p){const r=document.documentElement,s=r.style;r.dataset.theme=p.theme;r.lang=p.lang;
    if(p.theme==="contrast"||!/^#[0-9a-f]{6}$/i.test(p.accent)){s.removeProperty("--acc");s.removeProperty("--acc-ink");s.removeProperty("--acc-tx")}else{s.setProperty("--acc",p.accent);s.setProperty("--acc-ink",ink(p.accent));const t=accTx(p.accent,p.theme);if(t)s.setProperty("--acc-tx",t);else s.removeProperty("--acc-tx")}
    s.setProperty("--ui",Math.max(0.85,Math.min(1.35,p.fs/100)));s.setProperty("--fw",p.fw);s.setProperty("--fwb",Math.min(700,+p.fw+200));s.setProperty("--pa",Math.max(0.55,Math.min(1,p.alpha/100)))}
  let cur=load();apply(cur);
  const api=window.CVFX_PREFS={DEF,on:[],get:()=>Object.assign({},cur),
    set(patch){const lang=cur.lang;cur=Object.assign({},cur,patch);try{localStorage.setItem(KEY,JSON.stringify(cur))}catch(e){}apply(cur);api.on.forEach(f=>f(cur,cur.lang!==lang))}};
  // a change made in another tab or frame: the third argument says so, so a page does not reload and lose its work because of another tab
  addEventListener("storage",e=>{if(e.key!==KEY)return;const lang=cur.lang;cur=load();apply(cur);api.on.forEach(f=>f(cur,cur.lang!==lang,true))});
})();

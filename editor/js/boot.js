"use strict";
// Loads the effect library, registers it, then starts the UI.
const BOOT={failed:[],error:null};
loadEffects().then(f=>{BOOT.failed=f}).catch(e=>{BOOT.error=e}).finally(()=>{
  for(const k in KIT)registerKit(k);
  for(const m of SPLIST)registerSp(m);
  const s=document.createElement("script");s.src="js/app.js?v=12130104";s.onload=()=>{const o=document.createElement("script");o.src="js/spine-out.js?v=12130104";o.onload=()=>{const d=document.createElement("script");d.src="js/dev-pack.js?v=12130104";document.body.appendChild(d);const w=document.createElement("script");w.src="js/weight.js?v=12130104";document.body.appendChild(w);const u=document.createElement("script");u.src="js/ui.js?v=12130104";document.body.appendChild(u);const b=document.createElement("script");b.src="js/lib-bridge.js?v=12130104";document.body.appendChild(b)};document.body.appendChild(o)};document.body.appendChild(s);
});

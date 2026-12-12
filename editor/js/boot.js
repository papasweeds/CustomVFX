"use strict";
// Loads the effect library, registers it, then starts the UI.
const BOOT={failed:[],error:null};
loadEffects().then(f=>{BOOT.failed=f}).catch(e=>{BOOT.error=e}).finally(()=>{
  for(const k in KIT)registerKit(k);
  for(const m of SPLIST)registerSp(m);
  const s=document.createElement("script");s.src="js/app.js?v=12111950";s.onload=()=>{const u=document.createElement("script");u.src="js/ui.js?v=12111950";document.body.appendChild(u);const b=document.createElement("script");b.src="js/lib-bridge.js?v=12111950";document.body.appendChild(b)};document.body.appendChild(s);
});

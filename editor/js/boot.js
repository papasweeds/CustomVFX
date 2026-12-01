"use strict";
// Loads the effect library, registers it, then starts the UI.
const BOOT={failed:[],error:null};
loadEffects().then(f=>{BOOT.failed=f}).catch(e=>{BOOT.error=e}).finally(()=>{
  for(const k in KIT)registerKit(k);
  const s=document.createElement("script");s.src="js/app.js";document.body.appendChild(s);
});

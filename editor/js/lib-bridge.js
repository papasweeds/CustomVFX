"use strict";
// Bridge for the site's "Effects library" tab (fxlib/fxlib.js in the shell page).
// The shell asks for the list of effects and their preview pictures, and asks to open an effect here.
(function(){
  if(parent===window)return;
  const O=location.origin,send=m=>{try{parent.postMessage(m,O)}catch(e){}};
  const kindOf=k=>FX[k].sp?"spine":FX[k].kit?"json":"code";
  const list=()=>Object.keys(FX).map(k=>({id:k,name:FX[k].name,kind:kindOf(k),grp:FX[k].grp||"",sp:FX[k].sp||""}));
  const wait=(ok,ms)=>new Promise(res=>{const t0=performance.now(),f=()=>{if(ok()||performance.now()-t0>ms)res();else setTimeout(f,80)};f()});
  // previews are rendered one at a time between frames so the editor stays responsive
  const queue=[];let running=false;
  async function pump(){if(running)return;running=true;
    while(queue.length){const k=queue.shift();if(!FX[k]||!tiles[k])continue;
      try{await wait(()=>IMG.src,8000);
        if(FX[k].sp&&SPFX[FX[k].sp]){const E=SPFX[FX[k].sp];if(!E.state)loadSp(FX[k].sp);await wait(()=>E.state===2||E.err,10000)}
        await new Promise(r=>setTimeout(r,0));
        const keep=cur;ensure(k);drawTile(k,S.duration*(FX[k].poster||0.5));CTX[k].poster=false;use(keep);
        send({cvfx:"libPoster",id:k,url:tiles[k].cv.toDataURL("image/webp",0.86)})}catch(e){send({cvfx:"libPoster",id:k,url:""})}}
    running=false}
  addEventListener("message",e=>{if(e.origin!==O||e.source!==parent||!e.data)return;const d=e.data;
    if(d.cvfx==="libList")send({cvfx:"libList",items:list()});
    else if(d.cvfx==="libPosters"&&Array.isArray(d.ids)){for(const k of d.ids)if(typeof k==="string"&&FX[k]&&!queue.includes(k))queue.push(k);pump()}
    else if(d.cvfx==="libOpen"&&typeof d.id==="string"&&FX[d.id]){selectFx(d.id)}});
  send({cvfx:"libReady"});
})();

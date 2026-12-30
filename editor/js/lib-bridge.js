"use strict";
// Bridge for the site's "Effects library" tab (fxlib/fxlib.js in the shell page, same origin).
// The shell calls window.CVFX_LIB directly: list effects, draw one frame of an effect into its own canvas
// (posters and the hover preview), give an effect its own symbol for the library, open an effect here.
(function(){
  if(parent===window)return;
  const O=location.origin;
  const kindOf=k=>FX[k].sp?"spine":FX[k].kit?"json":"code";
  const wait=(ok,ms)=>new Promise(res=>{const t0=performance.now(),f=()=>{if(ok()||performance.now()-t0>ms)res();else setTimeout(f,60)};f()});
  // a symbol of the library's own for one effect: prepared like the editor's picture, swapped in only while that effect is drawn
  const SYM={},LC={},IK=["src","W","H","K","data","rowExt","colExt","area"],buf=document.createElement("canvas");
  function prepSym(o){const W=o.W,H=o.H,d=o.data=o.src.getContext("2d").getImageData(0,0,W,H).data;let area=0;o.rowExt=[];o.colExt=new Array(W).fill(null);
    for(let y=0;y<H;y++){let a=-1,b=-1;for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>24){area++;if(a<0)a=x;b=x;const c=o.colExt[x];if(!c)o.colExt[x]=[y,y];else c[1]=y}o.rowExt.push(a<0?null:[a,b+1])}
    o.area=Math.max(1,area)}
  function withImg(o,fn){if(!o)return fn();const keep={};IK.forEach(k=>keep[k]=IMG[k]);IK.forEach(k=>IMG[k]=o[k]);try{return fn()}finally{IK.forEach(k=>IMG[k]=keep[k])}}
  function ctxFor(k){const s=SYM[k];if(!s)return CTX[k];let c=LC[k];if(c&&c.stamp===s.stamp)return c;
    const pr=FX[k].preset,p=Object.assign({fx:k,scale:1,fps:30,smooth:true},BASE,pr);if(FX[k].toon||k==="blast")Object.assign(p,PAL[p.toonPal]);
    for(const q of PXKEYS)p[q]=nice(p[q]*s.K);if("pad" in pr){p.pad=Math.round(pr.pad*s.K);p.soft=Math.round(pr.soft*s.K)}p.padX=p.padY=p.pad;
    const prop=symbolProperty(k);
    if(prop)p[prop]=CTX[k].P[prop];
    if(FX[k].sp&&SPFX[FX[k].sp]?.m.wrap){p.spEd=CTX[k].P.spEd;p.kOnly=CTX[k].P.kOnly}
    return LC[k]={P:p,S:blankS(),dirty:true,stamp:s.stamp}}
  // build what is needed to draw k: the picture, a Spine effect's files
  async function load(k,retry=false){if(!FX[k])return false;await wait(()=>IMG.src,10000);
    const E=FX[k].sp&&SPFX[FX[k].sp];if(E&&E.state!==2){
      if(retry&&E.state===3){E.err=null;E.state=0;E.tries=0}
      if(!E.state)loadSp(FX[k].sp);
      // Start the preview on the first paint after decoding, without polling in 60 ms steps.
      if(E.ready){
        let timer;
        try{await Promise.race([E.ready,new Promise(r=>{timer=setTimeout(r,15000)})])}
        finally{clearTimeout(timer)}
      }else await wait(()=>E.state===2||E.err,15000);
      if(LC[k])LC[k].dirty=true}
    return !!IMG.src&&!(E&&E.state!==2)}// false: the picture or the Spine files are not there, nothing worth keeping can be drawn
  // draw effect k into the canvas out: at time t (seconds, wraps), or at the effect's poster moment when frac is given
  function frame(k,t,out,frac){if(!FX[k]||!IMG.src)return 0;const keep=cur;let d=0;
    try{withImg(SYM[k],()=>{const c=ctxFor(k);P=c.P;S=c.S;if(c.dirty){padNorm();build();c.dirty=false;S.baseDur=S.duration;layDur()}
      d=Math.max(0.05,S.duration||1);const tm=frac!=null?d*frac:S.loop?t%d:Math.min(t%(d+0.5),d);
      const W=out.width,H=out.height,cw=FW(),ch=FH(),ts=Math.min((W-4)/cw,(H-4)/ch),fw=Math.max(1,Math.round(cw*ts)),fh=Math.max(1,Math.round(ch*ts));
      if(buf.width!==fw||buf.height!==fh){buf.width=fw;buf.height=fh}const b=buf.getContext("2d");b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,fw,fh);
      const preview=frac==null&&SPFX[FX[k].sp]?.m.wrap&&typeof meshPreview!=="undefined"?meshPreview.draw:null;
      render(b,rt(tm),ts,preview);
      const x=out.getContext("2d");x.clearRect(0,0,W,H);x.drawImage(buf,(W-fw)>>1,(H-fh)>>1)})}
    finally{use(keep)}return d}
  async function setSym(k,blob){if(!FX[k])return;if(!blob){delete SYM[k];delete LC[k];return}
    const bm=await createImageBitmap(blob),m=Math.max(bm.width,bm.height),z=Math.min(1,360/m),c=document.createElement("canvas");c.width=Math.max(1,Math.round(bm.width*z));c.height=Math.max(1,Math.round(bm.height*z));
    const x=c.getContext("2d",{willReadFrequently:true});x.imageSmoothingQuality="high";x.drawImage(bm,0,0,c.width,c.height);
    const o={src:c,W:c.width,H:c.height,K:Math.max(0.25,Math.max(c.width,c.height)/366),stamp:performance.now()};prepSym(o);SYM[k]=o;delete LC[k]}
  const vOf=k=>{let h=2166136261;const s=JSON.stringify([FX[k].preset||null,FX[k].sp||"",FX[k].kit||"",FX[k].kit&&KIT[FX[k].kit]?[KIT[FX[k].kit].d,KIT[FX[k].kit].loop,KIT[FX[k].kit].L]:null]);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
  const example=k=>SPFX[FX[k].sp]?.m;
  // Borrow the live export controls without selecting a different editor effect.
  async function exportCard(k,name,project){
    if(!FX[k]||busy||$("libExport"))throw Error("Export unavailable");
    const label=(ru,en,uk)=>({ru,en,uk})[CVFX_PREFS.get().lang]||ru;
    const dialog=document.createElement("dialog");
    dialog.id="libExport";dialog.setAttribute("aria-labelledby","libExportTitle");
    dialog.innerHTML='<div class="le-head"><strong id="libExportTitle"></strong><button type="button"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 3L13 13M13 3L3 13"/></svg></button></div><div class="le-loading" role="status"></div><div data-pane="exp"></div>';
    const close=dialog.querySelector("button"),status=dialog.querySelector(".le-loading");
    if(project&&/^[a-z0-9-]+$/.test(project)){
      const link=document.createElement("a");
      link.download=project+".bngr";link.href="../bonegyre/projects/"+link.download;
      link.textContent="↓ .bngr";link.className="le-project";
      link.title=label("Исходный проект .bngr","Original .bngr project","Вихідний проєкт .bngr");
      close.before(link);
    }
    close.setAttribute("aria-label",label("Закрыть","Close","Закрити"));
    dialog.querySelector("strong").textContent=label("Экспорт","Export","Експорт")+" · "+name;
    status.textContent=label("Загрузка…","Loading…","Завантаження…");
    const panel=$("delivery"),marker=document.createComment("export panel");
    const root=document.documentElement;
    let restore=null;
    dialog.addEventListener("keydown",e=>e.stopPropagation());
    dialog.addEventListener("cancel",e=>{if(busy)e.preventDefault()});
    close.onclick=()=>{if(!busy)dialog.close()};
    dialog.onclick=e=>{
      const r=dialog.getBoundingClientRect();
      if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close.click();
    };
    const done=new Promise(resolve=>dialog.onclose=resolve);
    root.classList.add("library-export");
    document.body.append(dialog);
    try{
      dialog.showModal();
      const loaded=await Promise.race([load(k),done.then(()=>false)]);
      if(!dialog.open)return;
      if(!loaded){status.textContent=label("Эффект не загрузился","Effect unavailable","Ефект не завантажився");await done;return}
      if(histT)histRec();
      const prev={cur,edit,DEF,histOff,ctx:CTX[k],image:{...IMG},file:$("xp-file").value,
        seq:$("spSeq").checked,msg:$("msg").textContent,scroll:panel.parentElement.scrollTop};
      const source=ctxFor(k);
      restore=()=>{
        marker.replaceWith(panel);
        cur=prev.cur;edit=prev.edit;histOff=prev.histOff;DEF=prev.DEF;CTX[k]=prev.ctx;
        Object.assign(IMG,prev.image);use(cur);
        $("xp-file").value=prev.file;$("spSeq").checked=prev.seq;
        buildExportPanel();$("msg").textContent=prev.msg;
        panel.parentElement.scrollTop=prev.scroll;
      };
      histOff=true;edit=null;cur=k;
      if(SYM[k])for(const key of IK)IMG[key]=SYM[k][key];
      CTX[k]={...source,P:structuredClone(source.P),S:blankS(),dirty:true};
      ensure(k);DEF=defaultsOf(k);
      panel.replaceWith(marker);dialog.querySelector("[data-pane]").append(panel);
      $("msg").textContent="";$("xp-file").value="";$("spSeq").checked=!FX[k].spine;
      buildExportPanel();status.hidden=true;$("spatl").open=true;
      await done;
    }finally{
      try{restore?.()}finally{dialog.remove();root.classList.remove("library-export")}
    }
  }
  function symbolProperty(k){
    const f=FX[k];
    return f?.kit||SPFX[f?.sp]?.m.wrap?"kOnly":k==="glint"?"gOnly":f?.toon?"toonOnly":null;
  }
  window.CVFX_LIB={
    exportCard,
    async downloadSpine(k){
      const E=SPFX[FX[k]?.sp];
      if(!E?.m.packed||!E.K)throw Error("Spine");
      // spModel snapshots packed rigs synchronously before the first await.
      let snapshot;
      try{snapshot=spModel("sp",k)}finally{use(cur)}
      const m=await snapshot;
      if(m.missing.length)throw Error(m.missing.join(", "));
      return {blob:zip(await spEditFiles(m)),name:m.file+".zip"};
    },
    guide(k,show){
      const prop=symbolProperty(k);
      if(!prop||!CTX[k])return;
      if(show!==undefined){
        for(const c of [CTX[k],LC[k]])if(c){c.P[prop]=!show;c.dirty=c.poster=true}
        if(cur===k)buildPanel();
      }
      return !CTX[k].P[prop];
    },
    materials(k,host){
      const E=SPFX[FX[k]?.sp];
      if(E?.K&&E.m.coin)coinControls(E,host,false);
    },
    clips(k){
      const E=SPFX[FX[k]?.sp];
      if(!E?.K||!E.m.packed)return [];
      const ed=JSON.parse(CTX[k].P.spEd||"{}");
      return E.K.anims.map(a=>({name:a.name,label:E.m.coin?CoinStudio.labels[a.name]:E.m.wrap?(a.name==="idle"?["Мягкий","Soft","М’який"]:["Яркий","Bright","Яскравий"]):null,active:a.name===(E.m.coin?CoinStudio.clipName(ed.solo):ed.solo)}));
    },
    playClip(k,name){
      if(!this.clips(k).some(a=>a.name===name))return;
      for(const c of [CTX[k],LC[k]])if(c){
        const ed=JSON.parse(c.P.spEd||"{}");ed.solo=name;if(ed.an?.[name])delete ed.an[name].off;
        c.P.spEd=JSON.stringify(ed);c.dirty=c.poster=true;
      }
      if(cur===k){ensure(k);PL.t=0;PL.hold=0;buildPanel();stats()}
    },
    list:()=>Object.keys(FX).filter(k=>!FX[k].retired).map(k=>({id:k,name:FX[k].name,coin:example(k)?.coin,collection:example(k)?.collection,keywords:example(k)?.keywords,face:example(k)?.face,kind:kindOf(k),sp:FX[k].sp||"",poster:FX[k].poster||0.5,v:vOf(k)})),
    // Compile before playback when the card approaches the viewport. No rig download.
    warmPreview(k){
      if(SPFX[FX[k]?.sp]?.m.wrap&&typeof meshPreview!=="undefined")meshPreview.prepare();
    },
    load,frame,setSym,
    async source(id,name,files,download){
      if(Object.prototype.toString.call(files)==="[object ArrayBuffer]")files=await unzip(files);
      const sp=await spRead(files,name);
      if(!sp)throw Error("Spine JSON");
      if(sp.lost.length){
        if(download)throw Error(sp.lost[0]+".png");
        toast("⚠ "+sp.lost.length+" PNG · "+sp.lost[0],1);
      }
      if(download){
        // ZIP contains the original JSON and relative paths, not the runtime conversion.
        return zip(Object.entries(files).map(([name,data])=>({name,data})));
      }
      if(!Array.isArray(sp.j.skins))
        sp.j.skins=Object.entries(sp.j.skins).map(([name,attachments])=>({name,attachments}));
      const key="s_"+id;
      if(!FX[key])await userSpine({id,name,json:sp.j,imgs:sp.bytes},false);
      galFilter();
      return key;
    },
    open(k,pane){if(!FX[k])return;selectFx(k);if(typeof setTab==="function"&&(pane||FX[k].sp==="coin_studio"||SPFX[FX[k].sp]?.m.element))setTab(pane||"set");if(FX[k].sp==="coin_studio")$("ctrls").scrollTop=0}};
  try{parent.postMessage({cvfx:"libReady"},O)}catch(e){}
})();

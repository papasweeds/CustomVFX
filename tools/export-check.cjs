// Run with the local CustomVFX preview. Isolated Chrome profile, synthetic textures.
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const base="http://127.0.0.1:8427/";
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{
  const page=await browser.newPage({viewport:{width:1380,height:900}});
  page.setDefaultTimeout(10000);
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/api/spine",r=>r.abort());
  await page.route("https://**",r=>r.abort());
  await page.addInitScript(()=>{if(!localStorage.getItem("cvfx.prefs.v1"))localStorage.setItem("cvfx.prefs.v1",'{"setup":1,"tour":1}')});
  await page.goto(base+"#fxlib",{waitUntil:"domcontentloaded"});
  const ed=page.frameLocator("#f-editor");
  await page.locator(".fl-card").first().waitFor();
  await page.locator("#fxlib").evaluate(h=>h.scrollTo({top:650,behavior:"instant"}));
  await page.click("#lookBtn");
  await ed.locator("#prefs").waitFor();
  await ed.locator("#prefs .seg").first().getByText("English").click();
  await page.waitForFunction(()=>document.documentElement.lang==="en"&&document.querySelector("#fxlib")?.scrollTop===650);
  assert.equal(await page.locator("nav [aria-selected=true]").getAttribute("data-tab"),"fxlib");
  assert.equal(await page.locator("#mpBtn").isVisible(),false);
  assert.equal(await page.locator("#fxlib").getByText("Download layout").count(),0);
  await page.click("#lookBtn");
  await ed.locator("#prefs").waitFor();await page.keyboard.press("Escape");
  await ed.locator("#prefs").waitFor({state:"hidden"});
  const original=page.frames().find(f=>f.url().includes("/editor/"));
  const before=await original.evaluate(()=>[cur,location.hash,$("app").dataset.tab]);
  const effect=page.locator('.fl-card[data-id="dissolve"]').first();
  await effect.click();
  const button=page.locator('.fl-dlg').getByText("Export",{exact:true});
  await button.click();
  await ed.locator("#libExport #ex_spine").waitFor();
  assert.equal(await page.locator("nav [aria-selected=true]").getAttribute("data-tab"),"fxlib");
  await page.keyboard.press("Escape");await button.waitFor();
  await page.keyboard.press("Escape");await page.locator(".fl-dlg").waitFor({state:"hidden"});
  await effect.click({button:"right"});
  const top=await page.locator("#fxlib").evaluate(h=>h.scrollTop);
  await page.locator(".fl-menu").getByText("Export",{exact:true}).click();
  await ed.locator("#libExport #ex_spine").waitFor();
  await ed.locator("#libExport .le-head button").click();
  await page.locator("#f-editor.export-layer").waitFor({state:"detached"});
  assert.deepEqual(await original.evaluate(()=>[cur,location.hash,$("app").dataset.tab]),before);
  assert.equal(await page.locator("#fxlib").evaluate(h=>h.scrollTop),top);
  console.log("Library modal, context menu, editor selection and scroll OK");
  await page.click('[data-tab="editor"]');
  await ed.locator(".tabs [data-tab=exp]").click();
  await ed.locator('[data-type="json"]').click();
  await ed.locator("#spmode").selectOption("engine");
  await ed.locator("#spatl > summary").click();
  const frame=page.frames().find(f=>f.url().includes("/editor/"));
  const result=await frame.evaluate(async()=>{
    const img=mk(50,24),g=img.getContext("2d");
    g.fillStyle="red";g.fillRect(4,5,42,16);g.fillStyle="blue";g.fillRect(6,7,4,5);
    const empty=mk(20,16);
    const model={kind:"bones",name:"sample",imgs:[{name:"a",src:img},{name:"b",src:img},{name:"empty",src:empty}],
      json:{skeleton:{spine:"4.2.43"},skins:[{attachments:{one:{a:{},b:{}}}}]}};
    const opts={minWidth:22,minHeight:48,maxWidth:24,maxHeight:52,paddingX:4,paddingY:4,rotation:true,alias:true};
    const pack=async o=>spEngineFiles(model,{...opts,...o});
    const {files,pages,regions}=await pack({}),map=Object.fromEntries(files.map(f=>[f.name,f.data]));
    const atlas=new TextDecoder().decode(map["sample.atlas"]);
    const images=await atlasCut(map,"sample.atlas");
    const split=await pack({alias:false});
    const parts=Object.fromEntries(split.files.map(f=>[f.name,f.data]));
    const pieces=await atlasCut(parts,"sample.atlas");
    if(!pieces.a||!pieces.b||!parts["sample_2.png"])throw Error("Lost page in atlas");
    const pixels=g.getImageData(0,0,50,24).data;
    const same=Object.values(images).every(c=>c.width===50&&c.height===24&&c.getContext("2d").getImageData(0,0,50,24).data.every((v,i)=>v===pixels[i]));
    async function fail(o){try{await pack(o);return false}catch{return true}}
    return {pages,regions,rotated:atlas.includes("rotate:90"),same,aliases:split.pages.length,
      retained:(await pack({ignoreBlankImages:false})).regions,invalid:await fail({minWidth:80}),
      mustRotate:await fail({rotation:false}),noTrim:await fail({stripWhitespaceX:false})};
  });
  assert.deepEqual(result,{pages:[{w:22,h:48}],regions:2,rotated:true,same:true,aliases:2,retained:3,invalid:true,mustRotate:true,noTrim:true});
  console.log("Rotation, offsets, pixel identity, aliases, blank images and limits OK");
  for(const width of [1380,850,390,320]){
    await page.setViewportSize({width,height:840});
    for(const type of ["binary","json","html","gif","video","sheet","dev"]){
      const group=["binary","json"].includes(type)?"spine":["html","gif","video"].includes(type)?"preview":"assets";
      await ed.locator('[data-group="'+group+'"]').click();
      await ed.locator('[data-type="'+type+'"]').click();
      const excess=await ed.locator("#delivery").evaluate(x=>x.scrollWidth-x.clientWidth);
      assert(excess<=1,width+" "+type+" overflow "+excess);
    }
  }
  await page.setViewportSize({width:1380,height:900});
  await page.click('[data-tab="fxlib"]');
  await effect.click();
  await button.click();
  await ed.locator("#libExport #ex_spine").waitFor();
  // Switch while scrolled: neither the frame nor the two selectors or footer may move.
  const dialog=ed.locator("#libExport");
  for(const width of [1380,850,390,320]){
    await page.setViewportSize({width,height:width===320?568:840});
    const geometry=()=>dialog.evaluate(d=>[d,...d.querySelectorAll(".le-head,.sp-types,#xp-formats,#ex_spine")].map(el=>{
      const {x,y,width,height}=el.getBoundingClientRect();
      return [x,y,width,height];
    }));
    const initial=await geometry();
    for(const group of ["preview","assets","spine"]){
      await dialog.locator('[data-group="'+group+'"]').click();
      for(const tab of await dialog.locator("#xp-formats button:visible").all()){
        await dialog.locator(".xp-columns").evaluate(el=>el.scrollTop=el.scrollHeight);
        await tab.click();
        assert.equal(await tab.getAttribute("aria-pressed"),"true");
        assert.deepEqual(await geometry(),initial,width+" "+await tab.textContent());
      }
    }
  }
  await page.setViewportSize({width:1380,height:900});
  await dialog.locator('[data-type="project"]').click();
  console.log("Stable library export window, both tab rows and download button OK");
  await ed.locator("#libExport .le-head button").click();
  assert.deepEqual(errors,[]);
  console.log("Appearance, language, scroll position and responsive export panel OK");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

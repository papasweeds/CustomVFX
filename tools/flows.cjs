// Run against the local preview only. Uses disposable browser profiles and test data.
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
const base="http://127.0.0.1:8427/",errors=[];
(async()=>{
 const b=await chromium.launch({channel:"chrome"});
 try{
 async function profile(){
   const p=await b.newPage({viewport:{width:1440,height:900}});
   p.setDefaultTimeout(10000);
   await p.addInitScript(()=>{try{localStorage.setItem("cvfx.prefs.v1",'{"setup":1,"tour":1}')}catch{}});
   p.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
   await p.route("**/api/spine",r=>r.abort());
   await p.route("https://**",r=>{if(r.request().url().includes("microlink"))errors.push("automatic lookup");return r.abort()});
   return p;
 }
 const p=await profile(),other=await profile(),tab=(p,t)=>p.locator("nav [data-tab="+t+"]").click();
 const input=(p,s)=>p.locator("#"+s+" input[type=search]"),first=s=>p.locator(s).first();
 const go=(p,path)=>p.goto(base+path,{waitUntil:"domcontentloaded"});
 await go(p,"");await first(".fl-card").waitFor();
 assert.equal(new URL(p.url()).hash,"#fxlib");
 assert.equal(await p.locator("nav .coin-open, #soonPop .coin-open").count(),0);
 const total=async()=>Number(await p.locator(".fl-total").textContent());
 const cards=p.locator(".fl-card");
 assert.equal(await p.locator("#fxlib :is(.fl-view,.fl-density,.cx-share,.fl-folder)").count(),0);
 assert.equal(await p.locator('#fxlib .fl-all-zip, #fxlib a[href*="CustomVFX_Library.zip"]').count(),0);
 const blocks=p.locator(".fl-sec");
 assert.ok(await blocks.count()>5);
 assert.ok(await blocks.evaluateAll(nodes=>nodes.every(n=>n.querySelectorAll(".fl-card").length<=6)));
 assert.equal(await p.locator('.fl-card[data-id="s_coin_studio"]').count(),1);
 assert.ok(await p.locator('.fl-pack').count()>0);
 assert.equal(await p.locator('nav [data-tab="viewer"]').count(),0);
 await first(".fl-add").click();
 const personal=first(".fl-sec[data-section^=user_]");
 await personal.locator(".rn-in").fill("Custom section");await p.keyboard.press("Enter");
 assert.equal(await blocks.first().locator(".fl-hn").textContent(),"Custom section");
 await personal.locator(".fl-h").dragTo(blocks.nth(1).locator(".fl-h"));
 await p.reload();await personal.waitFor();
 assert.equal(await blocks.nth(1).locator(".fl-hn").textContent(),"Custom section");
 await personal.locator(".fl-h button").last().click();
 await first(".rf-bar .tr-chip").click();
 await personal.locator(".fl-h button").nth(2).click();
 assert.equal(await personal.count(),0);
 const cells=p.locator('.fl-types [data-type="cells"]');
 await first(".fl-tags").click();await cells.click();
 assert.deepEqual(await cards.locator(".fl-num").allTextContents(),
   [49,55,77,92,93,94,91,88,103,104,114,109,108,120,148,168].map(n=>"#"+String(n).padStart(3,"0")));
 await first(".fl-tags").click();await cells.click();
 const type=k=>p.locator('.fl-types [data-type="'+k+'"]');
 const sec=k=>p.locator('.fl-sec[data-section="'+k+'"]');
 const tile=(k,id)=>sec(k).locator('.fl-card[data-id="'+id+'"]');
 const count=await blocks.count();
 const expand=k=>sec(k).locator(".fl-expand").click();
 const layout=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("cvfx.fxlib.v1")||"{}").move);
 assert.equal(await blocks.locator(".fl-h .rf-ico svg").count(),count);
 assert.equal(await type("impact").locator("i").innerText(),"49");
 await expand("impact");assert.equal(await blocks.count(),count);
 assert.equal(await sec("impact").locator(".fl-card").count(),49);
 const id=await sec("cells").locator(".fl-card").first().getAttribute("data-id");
 const drag=async(id,src,dst)=>{
   await tile(src,id).dragTo(sec(dst).locator(".fl-h"));
   assert.equal(await tile(dst,id).count(),1);
   assert.equal(await tile(src,id).count(),0);
   assert.equal(await p.locator(".fl-full[data-section=impact]").count(),1);
   assert.equal(await p.locator("#fxlib.dragging,.fl-sec.drop").count(),0);
 };
 await drag(id,"cells","impact");assert.equal((await layout())[id],"impact");
 await drag(id,"impact","cells");assert.equal((await layout())[id],undefined);
 await drag("stars","impact","cells");
 await p.reload();await tile("cells","stars").waitFor();
 await expand("impact");await drag("stars","cells","impact");
 const packId="k_vortexArc";
 await first(".fl-tags").click();await tile("impact",packId).dragTo(type("cells"));
 assert.equal((await tile("cells",packId).getAttribute("data-items")).split(" ").length,4);
 await drag(packId,"cells","impact");
 assert.deepEqual(await layout(),{});
 await expand("cells");assert.equal(await p.locator(".fl-full").count(),2);
 await expand("impact");await expand("cells");
 console.log("in-place sections, bidirectional drag and persisted layout OK");
 await first(".fl-tags").click();await type("impact").click();
 const ids=await cards.evaluateAll(nodes=>nodes.flatMap(c=>(c.dataset.items||c.dataset.id).split(" ")));
 assert.equal(ids.length,53);assert.equal(new Set(ids).size,53);assert(!ids.includes("s_bg_collecting_energy"));
 await first(".fl-tags").click();await type("impact").click();
 for(const button of await blocks.locator(".fl-expand").all())await button.click();
 assert.equal(await p.locator(".fl-full").count(),count);
 const numbers=require("../effects/library.json").numbers;
 const reserved=[12,29,30,52,53,54,56,58,59,63,64];
 const visible=Object.entries(numbers).filter(([,n])=>!reserved.includes(n));
 const snapshot=await cards.evaluateAll(nodes=>Array.from(new Map(nodes.map(c=>[c.dataset.id,(c.dataset.items||c.dataset.id).split(" ")])).values()));
 assert.equal(await total(),snapshot.length);
 await p.reload();await cards.first().waitFor();
 const editor=p.frames().find(f=>f.url().includes("/editor/"));
 const extras=await editor.evaluate(()=>CVFX_LIB.list().filter(i=>i.collection));
 assert.equal(snapshot.length,211+extras.length);
 assert.equal(await p.locator(".fl-sources, .fl-tag, [data-source]").count(),0);
 for(const k of ["fire","vortex","volt","coins"]){
   await first(".fl-tags").click();await type(k).click();
   assert.equal(await cards.count(),Number(await type(k).locator("i").textContent()));
   if(["vortex","fire"].includes(k)&&extras.some(e=>e.id==="s_street_fire_a3"))
     assert.equal(await p.locator('.fl-card[data-id="s_street_fire_a3"]').count(),1);
 }
 await type("").click();
 assert.equal(await total(),snapshot.length);
 if(extras.length){
   await first(".fl-tags").click();await type("coins").click();
   assert.ok(await cards.count()>=1);
   const coin=p.locator('.fl-card[data-id="s_coin_studio"]');
   await coin.click();assert.match(p.url(),/example=s_coin_studio/);
   const dialog=p.locator('.fl-dlg[open]');
   await dialog.locator('.coin-tools').waitFor();
   assert.equal(await dialog.locator('.coin-part input[type=file]').count(),3);
   assert.deepEqual(await dialog.locator('.fl-clips button').evaluateAll(list=>list.map(b=>b.title)),
     ["perspective","straight","toss"]);
   await dialog.locator('.fl-clips button').last().click();
   assert.equal(await dialog.locator('.fl-clips button[aria-pressed=true]').getAttribute('title'),"toss");
   const result=await editor.evaluate(async()=>{
     const old=cur,{blob}=await CVFX_LIB.downloadSpine('s_coin_studio');
     const out=await spRead(await unzip(await blob.arrayBuffer()),'coin');
     return [old===cur,out.ver,out.lost.length,out.anims,Object.keys(out.bytes).sort()];
   });
   assert.deepEqual(result,[true,'4.2.43',0,3,['edge','face']]);
   const part=id=>dialog.locator('.coin-part input[data-part='+id+']');
   await part('back').setInputFiles('editor/assets/scarab.png');
   await editor.waitForFunction(()=>SPFX.coin_studio.K.img.face.width===485);
   await dialog.locator('.coin-auto input[type=color]').fill('#eb9b12');
   await editor.waitForFunction(()=>SPFX.coin_studio.K.materials.color==='#eb9b12');
   await part('face').setInputFiles('editor/assets/high_chip_spade.png');
   await editor.waitForFunction(()=>SPFX.coin_studio.K.img.back?.width===485);
   const dual=await editor.evaluate(async()=>{
     const {blob}=await CVFX_LIB.downloadSpine('s_coin_studio');
     const out=await spRead(await unzip(await blob.arrayBuffer()),'coin');
     return [out.lost.length,out.anims,Object.keys(out.bytes).sort()];
   });
   assert.deepEqual(dual,[0,3,['back','edge','face']]);
   await p.keyboard.press('Escape');
   await p.locator('.fl-types [data-type=""]').click();
 }
 assert.deepEqual(snapshot.filter(a=>a.length>1).map(a=>a.length).sort((a,b)=>a-b),[2,4,7,7,10]);
 assert.deepEqual(snapshot.flat().sort(),visible.map(([id])=>id).concat(extras.map(i=>i.id).filter(id=>!(id in numbers))).sort());
 const legacy=Object.keys(numbers).filter(k=>reserved.includes(numbers[k]));
 assert(await editor.evaluate(ids=>ids.every(k=>FX[k].retired&&tiles[k].el.hidden&&$("fx").querySelector('[value="'+k+'"]').hidden),legacy));
 const search=input(p,"fxlib");
 for(const [id,n] of visible.filter(([,n])=>n<65)){
   await search.fill("#"+n);assert.equal(await cards.count(),1);
   assert.equal(await cards.first().getAttribute("data-id"),id);
   assert.equal(await cards.locator(".fl-num").textContent(),"#"+String(n).padStart(3,"0"));
 }
 for(const [q,id] of [["3D5","tfPopOut"],["M1","tfDrop"],["6V","toonPerim"],["B7","k_orbWind"],["A1","k_swordBuff"]]){
   await search.fill(q);assert.equal(await cards.getAttribute("data-id"),id);
 }
 await search.fill("");
 const pack=p.locator('.fl-pack[data-items~="blast"]');
 await pack.hover();await p.locator(".fl-picker canvas").waitFor();
 const variantRow=p.locator('.fl-option[data-id="blast"]');await variantRow.hover();await variantRow.click();
 assert.equal(await p.locator(".fl-dlg .fl-num").textContent(),"#017");
 await p.keyboard.press("Escape");
 await input(p,"fxlib").fill("#097");
 assert.equal(await cards.count(),1);
 assert.equal(await cards.first().getAttribute("data-id"),"s_bg_wild_black_hole");
 await cards.first().click();await p.locator(".fl-hide").click();
 await p.reload();await cards.first().waitFor();
 assert.equal(await total(),snapshot.length-1);
 await p.locator(".fl-hidden").click();assert.equal(await cards.count(),1);
 await cards.first().click({button:"right"});await p.locator(".fl-menu").getByText("Вернуть").click();
 await p.locator(".fl-hidden").click();await first(".fl-sec").waitFor();
 assert.equal(await total(),snapshot.length);
 console.log("unified library, stable numbers, hide and restore OK");
 const k=await first(".fl-card").getAttribute("data-id");
 await first(".fl-card").hover();await first(".fl-star").click();
 await p.waitForFunction(k=>document.querySelector("#f-editor").contentDocument.querySelector('.tile[data-k="'+k+'"]')?.classList.contains("isfav"),k);
 await p.locator(".fl-fav").click();assert.equal(await p.locator(".fl-card").count(),1);
 await p.reload();await first(".fl-card").waitFor();
 assert.equal(await p.locator(".fl-fav i").textContent(),"1");
 for(const s of ["fxlib","refs","sfx"]){
   await tab(p,s);await input(p,s).fill("nothing_found_9999");
   await p.locator("#"+s+" .cx-clear").click();assert.equal(await input(p,s).inputValue(),"");
 }
 const row=first(".sx-row");await row.hover();
 const [wav]=await Promise.all([p.waitForEvent("download"),row.locator(".sx-wav").click()]);
 assert.equal(fs.readFileSync(await wav.path()).subarray(0,4).toString(),"RIFF");
 await go(p,"");await input(p,"sfx").waitFor();
 console.log("start, favourites, empty results, WAV and resume OK");
 await go(p,"?bg=wild-black-hole");await first(".fl-source video").waitFor();
 assert.equal(await p.getByText("Скачать ZIP",{exact:true}).count(),1);
 await p.keyboard.press("ArrowRight");assert.match(p.url(),/bg=wild-slam/);
 await p.reload();await first(".fl-source video").waitFor();assert.equal(await first(".fl-dn").inputValue(),"Wild — Slam");
 await p.keyboard.press("Escape");await p.waitForFunction(()=>!location.search.includes("bg="));
 await go(p,"?fx=k_thunder");await p.locator("#f-editor").waitFor();
 const ed=p.frameLocator("#f-editor");
 await ed.locator('[data-tab="exp"]').click();await ed.locator('#xp-formats [data-type="binary"]').click();
 assert.equal(await ed.locator("#spmode").inputValue(),"engine");
 await ed.locator('#xp-formats [data-type="json"]').click();
 await ed.locator('#spmode').selectOption('edit');
 assert.equal(await ed.locator("#spmode").inputValue(),"edit");
 assert.equal(await ed.locator("#ex_dev").isVisible(),false);
 console.log("direct links, preview-only, export groups OK");
 for(const [path,s] of [["effects/library.json","fxlib"],["bonegyre/data.json","fxlib"],["refs/data.json","refs"],["sounds/library.json","sfx"],["bonegyre/media/wild-black-hole.mp4","fxlib"]]){
   const video=path.endsWith(".mp4"),glob="**/"+path+"*";
   await p.route(glob,r=>r.fulfill({status:503,body:"down"}));
   await go(p,"?case="+path+(video?"&bg=wild-black-hole":"")+"#"+s);
   const button=first(".cx-retry");await button.waitFor();
   await p.unroute(glob);await button.click();
   if(video)await p.waitForFunction(()=>document.querySelector(".fl-source video")?.currentTime>0);
   else if(s==="fxlib")await p.locator(".fl-tags").waitFor();
   else await input(p,s).waitFor();
 }
 console.log("five simulated failures recovered");
 await p.keyboard.press("Escape");
 await tab(p,"refs");await p.locator("#refs .rf-tools button").first().click();
 await first("#rfAdd input").fill("https://example.org/games/a-test-slot");
 await first("#rfAdd input").blur();await p.locator("#rfAdd .pri").click();
 await p.locator("#rfAdd").waitFor({state:"detached"});
 await go(other,"#refs");
 for(const section of ["refs","sfx"]){
   const key="cvfx."+section+".v1";
   if(section!=="refs"){
     await tab(p,section);await input(p,section).waitFor();
     const id=await first(section==="sfx"?".sx-row":".fl-card").getAttribute("data-id");
     await p.evaluate(([key,id])=>localStorage.setItem(key,JSON.stringify({names:{[id]:"New title"}})),[key,id]);
     await p.reload();await input(p,section).waitFor();
     await tab(other,section);
   }
   const selector="#"+section+" .cx-share";
   await p.locator(selector).click();const [dl]=await Promise.all([p.waitForEvent("download"),p.locator(".cx-download").click()]);
   const file=await dl.path(),data=JSON.parse(fs.readFileSync(file));
   assert.equal(data.changes.length,1);assert.equal(data.section,section);await p.keyboard.press("Escape");
   const read=()=>other.evaluate(k=>localStorage.getItem(k),key);
   await other.locator(selector).click();
   const send=async obj=>other.locator(".cx-dialog input").setInputFiles({name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(obj))});
   const before=await read();
   await send({...data,changes:[...data.changes,["names","__proto__","test"]]});
   await other.locator(".cx-dialog p[role=status]").filter({hasText:"Проверьте"}).waitFor();
   assert.equal(await read(),before);await send(data);await other.locator(".cx-apply").click();
   const after=await read();assert.notEqual(before,after);
   assert.ok(after.includes(section==="refs"?"a-test-slot":"New title"));
   await other.locator(selector).click();await send(data);
   await other.locator(".cx-dialog p[role=status]").filter({hasText:"конфликты · 1"}).waitFor();
   assert.equal(await other.locator(".cx-apply").isVisible(),false);assert.equal(await read(),after);
   await other.keyboard.press("Escape");console.log(section,"exchange, atomic validation and duplicates OK");
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})()

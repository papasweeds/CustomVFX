// Opens the whole site in a headless Chrome and reports what is broken:
//   1. every tab at desktop and phone size: script errors and missing files of the site itself;
//   2. the editor's own self-test: every effect exported to Spine by every path.
//
//   npm i playwright          (once, outside the repository or in an ignored folder)
//   node tools/check.cjs            full, about 5 minutes
//   node tools/check.cjs quick      without the frame-by-frame exports, about 1 minute
//
// CHROME=<path> picks a browser; screenshots go to the folder in SHOTS=<folder> when it is set.
const {chromium}=require("playwright"),http=require("http"),fs=require("fs"),path=require("path");
const ROOT=path.resolve(__dirname,".."),quick=process.argv[2]==="quick",SHOTS=process.env.SHOTS;
const MIME={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml",".mp4":"video/mp4",".mp3":"audio/mpeg",".ogg":"audio/ogg",".wav":"audio/wav",".wasm":"application/wasm"};
const srv=http.createServer((q,r)=>{let p;try{p=path.join(ROOT,decodeURIComponent(q.url.split("?")[0]))}catch(e){r.writeHead(400);return r.end()}
  if(p!==ROOT&&!p.startsWith(ROOT+path.sep)){r.writeHead(403);return r.end()}
  if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,"index.html");
  fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{"Content-Type":MIME[path.extname(p)]||"application/octet-stream"});r.end(d)})});
srv.listen(0,"127.0.0.1",async()=>{const base="http://127.0.0.1:"+srv.address().port+"/";let bad=0;const fail=s=>{bad++;console.log("✕ "+s)};let b;
  try{b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
    const page=async(vp,mob)=>{const c=await b.newContext({viewport:vp,isMobile:mob,hasTouch:mob});
      await c.route("**/api/spine",r=>r.abort());await c.route("https://**",r=>r.abort());
      await c.addInitScript(()=>{try{localStorage.setItem("cvfx.prefs.v1",JSON.stringify({setup:1,tour:1,theme:"dark"}))}catch(e){}});return c.newPage()};
    for(const [n,vp,mob] of [["desktop",{width:1440,height:900},false],["phone",{width:390,height:844},true]]){const p=await page(vp,mob);let tab="start";
      p.on("pageerror",e=>fail(n+" · "+tab+": "+e.message));
      p.on("response",r=>{if(r.status()>=400&&r.url().startsWith(base))fail(n+" · "+tab+": "+r.status()+" "+r.url().slice(base.length))});
      await p.goto(base,{waitUntil:"domcontentloaded"});await p.waitForTimeout(5000);
      for(tab of ["editor","fxlib","bgfx","sfx","refs"]){if(tab==="bgfx"){
          await p.locator("#fxlib .fl-types [data-type]").first().click();
          const expected=JSON.parse(fs.readFileSync(path.join(ROOT,"bonegyre/data.json"))).items;
          const input=p.locator("#fxlib input[type=search]");
          await input.fill("BoneGyre");
          const ids=await p.locator("#fxlib .fl-card").evaluateAll(nodes=>nodes.map(el=>el.dataset.id));
          if(new Set(ids).size!==expected.length||ids.length!==expected.length)fail(n+" · catalog count");

          await p.locator("#fxlib .fl-card").first().click();
          await p.waitForFunction(()=>document.querySelector(".fl-source video")?.currentTime>0);
          await p.keyboard.press("Escape");await input.fill("");
        }else{
          await p.locator('[data-tab="'+tab+'"]').click();
          const visible=await p.locator('[data-tab="'+tab+'"]').evaluate(b=>{
            const r=b.getBoundingClientRect(),nav=b.parentElement.getBoundingClientRect();
            return r.left>=nav.left-1&&r.right<=nav.right+1;
          });
          if(!visible)fail(n+" · active tab clipped: "+tab);
        }
        await p.waitForTimeout(3000);
        if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await p.screenshot({path:path.join(SHOTS,n+"_"+tab+".png")})}}
      console.log("tabs, "+n+": done");await p.context().close()}
    const p=await page({width:1280,height:900},false);p.on("pageerror",e=>fail("self-test: "+e.message));
    await p.goto(base+"editor/?selftest="+(quick?"quick":"1"),{waitUntil:"domcontentloaded"});
    await p.waitForFunction(()=>window.SELFTEST&&window.SELFTEST.done,null,{timeout:20*60e3,polling:1000});
    const r=await p.evaluate(()=>({s:SELFTEST.summary,rows:SELFTEST.rows.filter(x=>x.ok!=="ок")}));
    console.log("Spine export: "+r.s.total+" checked, ok "+r.s.ok+", notes "+r.s.note+", errors "+r.s.bad);
    r.rows.forEach(x=>{const t=x.name+" ("+x.kind+"): "+x.msg;x.ok==="ошибка"?fail(t):console.log("• "+t)});
  }catch(e){fail(e.message)}
  if(b)await b.close();srv.close();console.log(bad?"problems: "+bad:"all good");process.exit(bad?1:0)});

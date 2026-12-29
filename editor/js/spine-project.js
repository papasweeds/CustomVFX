"use strict";
// Organise the exported copy only. Slot draw order, motion keys, clip names and image pixels stay intact.
const SpineProject=(()=>{
  const styles=[
    ["Main","gear","52baffff",/symbol|logo|face|body|main|tool|pick|coin|icon|character|badge|text|number|image|chip/],
    ["Base","shield","8fc2bbff",/base|ground|stone|rock|core|border|frame|plate|panel|shield|rim/],
    ["Details","diamond","fdbb47ff",/gold|gem|diamond|jewel|detail|decal|money|vein/],
    ["Glints","star","ffec79ff",/glint|shine|gleam|blink|twinkle|shimmer|star|lightband/],
    ["Motion","triangle","82e4b8ff",/swipe|swing|trail|orbit|arc|swirl|vortex|spin|streak|wave|ring|ribbon|flow|slash|spiral|beam|ray|wind|coil|band|wake|stroke/],
    ["Hit","lightning","fa8061ff",/hit|strike|pulse|flash|impact|zap|bolt|blast|shock|electric|crack|lightning|explosion/],
    ["Shards","square","ec92c6ff",/piece|fracture|shard|fragment|debris|splinter|flake|rubble|broken|break|confetti/],
    ["Sparks","fire","ffac55ff",/spark|ember|fire|flame|burn|burst|particle|cinder|dot|flicker/],
    ["Dust","circle","b49afeff",/dust|smoke|mist|vapor|puff|cloud|haze|fog|steam|ash/],
    ["LightShadow","flower","96a8cdff",/light|aura|shade|shadow|bloom|glow|halo|flare|disc|backdrop|gradient/]
  ];
  const group=i=>String(i+1).padStart(2,"0")+"_"+styles[i][0];
  const words=s=>String(s).replace(/([a-z])([A-Z])/g,"$1 $2").match(/[a-zA-Z0-9]+/g)||[];
  const camel=(s,fallback)=>words(s).map((w,i)=>i?w[0].toUpperCase()+w.slice(1):w[0].toLowerCase()+w.slice(1)).join("")||fallback;
  function unique(){
    const taken=new Set();
    return base=>{
      let name=base,i=2;
      while(taken.has(name.toLowerCase()))name=base+"_"+i++;
      taken.add(name.toLowerCase());return name;
    };
  }
  function role(s,fallback=0){
    const text=s.toLowerCase();
    if(/^crack(glow|line|core|wide|ray|disc)/.test(text))return 5;
    for(let i=styles.length-1;i>=0;i--)if(styles[i][3].test(text))return i;
    return fallback;
  }
  function remap(table,map){
    return Object.fromEntries(Object.entries(table).map(([k,v])=>[map.get(k)??k,v]));
  }
  const allSkins=j=>Array.isArray(j.skins)?j.skins:Object.entries(j.skins||{}).map(([name,attachments])=>({name,attachments}));
  function prepare(m,id,{keepPaths=false}={}){
    const j=m.json,bones=j.bones,slots=j.slots,skins=allSkins(j),root=bones[0];
    if(!root||!slots?.length||m.organized)return m;
    if(j.skeleton&&!keepPaths)j.skeleton.images="./images/";
    const family=bones[1]?.name||"",prefix=family.length>3&&slots.filter(s=>s.name.startsWith(family+"_")).length>slots.length/2?family+"_":"";
    function label(name){
      let s=prefix&&name.startsWith(prefix)?name.slice(prefix.length):name;
      if(s==="seq")return "frames";
      if(m.kind==="seq"){
        s=s.replace(/^layer(\d+)_([a-zA-Z]+)/,(_,n,part)=>(part==="nf"?"noiseFlow":part)+Number(n));
        s=s.replace(/^fx(?=_|$)/,()=>camel(id||"","frames")+"Frames");
      }
      if(m.kind==="bones"){
        const parts={l:"crackLine",lw:"crackWide",lg:"crackGlow",lc:"crackCore",f:"flash",h:"hotEdge"};
        s=s.replace(/^p(\d+)(l[wgc]?|f|h)?$/,(match,n,part)=>(parts[part]||"shard")+n)
          .replace(/^b(\d+)(o|i)?$/,(match,n,part)=>"spark"+n+(part==="o"?"Outer":part?"Inner":""))
          .replace(/^g(\d+)$/,"glow$1").replace(/^s(\d+)$/,"star$1")
          .replace(/^crray/,"crackRay").replace(/^crdisc/,"crackDisc").replace(/^img$/,"symbol");
      }
      return s;
    }
    const anims=Object.values(j.animations||{}),bm=new Map(),sm=new Map(),groups=new Map(),bn=unique(),sn=unique();
    const roles=new Map(),classify=(name,base)=>role(label(name),base);
    const safe=!["constraints","ik","transform","path","physics"].some(k=>j[k]?.length)&&!bones.some(b=>b.skin)&&!skins.some(sk=>sk.bones?.length);
    // Keep external constraint references and authored control hierarchies intact.
    const rename=!j.constraints?.length;
    const rootName=root.name;
    const main=bones[1]?.parent===root.name&&prefix?family:root.name;
    function folder(parent,i){
      const key=parent+"\n"+i;
      if(!groups.has(key)){
        const name=bn(group(i)+(parent===main?"":"_"+camel(label(parent),"base")));
        groups.set(key,{name,parent:bm.get(parent),color:styles[i][2],icon:styles[i][1]});
      }
      return groups.get(key).name;
    }
    const rig=[],index=[],owners=new Map(),byRole=new Map();
    for(const s of slots)if(!owners.has(s.bone))owners.set(s.bone,s.name);
    for(const [n,b] of bones.entries()){
      const old=b.name,par=b.parent;
      let i=classify(old,roles.get(par)??0);
      if(owners.has(old))i=classify(owners.get(old),i);
      roles.set(old,i);
      const next=rename?bn(n===0?"root":old===main?"effect":camel(label(old),"control"+n)):old;
      bm.set(old,next);b.name=next;
      if(par){
        b.parent=bm.get(par)??par;
        if(safe&&par===main&&old!==main)b.parent=folder(par,i);
      }
      b.color=n?styles[i][2]:"cad5deff";b.icon=n?styles[i][1]:"circle";
      rig.push(b);
    }
    for(const s of slots){
      const old=s.name,i=classify(old,roles.get(s.bone)??0);
      s.name=rename?sn(camel(label(old),"part")):old;
      sm.set(old,s.name);
      s.bone=safe&&s.bone===main?folder(main,i):bm.get(s.bone)??s.bone;
      if(!byRole.has(i))byRole.set(i,[]);
      byRole.get(i).push(s.name);
    }
    // Insert identity groups after their parent. Re-index every weighted vertex, including masks and paths.
    const first=main===rootName?1:2;
    const folders=[...groups.values()].sort((a,b)=>a.name.localeCompare(b.name));
    j.bones=[...rig.slice(0,first),...folders,...rig.slice(first)];
    for(let i=0;i<rig.length;i++)index.push(i<first?i:i+folders.length);
    j.editorGroups=[...byRole].sort(([a],[b])=>a-b).map(([i,list])=>({name:group(i),icon:styles[i][1],color:styles[i][2],slots:list}));
    for(const key of ["ik","transform","path","physics"])for(const c of j[key]||[]){
      if(c.bones)c.bones=c.bones.map(n=>bm.get(n)??n);
      if(c.bone)c.bone=bm.get(c.bone)??c.bone;
      if(c.target)c.target=(key==="path"?sm:bm).get(c.target)??c.target;
    }
    const images=new Map(),imgName=unique(),attachmentNames=new Map();
    // Numbered sequences rely on their literal prefix and digit count. Keep their paths unchanged.
    const sequence=skins.some(sk=>Object.values(sk.attachments||{}).some(g=>Object.values(g).some(a=>a.sequence)));
    for(const im of m.imgs){
      const old=im.name;
      if(!sequence&&!keepPaths)im.name=imgName(camel(label(old.split("/").pop()),"image"));
      images.set(old,im.name);
    }
    for(const sk of skins){
      if(sk.bones)sk.bones=sk.bones.map(n=>bm.get(n)??n);
      for(const [slot,g] of Object.entries(sk.attachments||{})){
        if(!attachmentNames.has(slot))attachmentNames.set(slot,{map:new Map(),next:unique()});
        const {map,next}=attachmentNames.get(slot);
        for(const [key,a] of Object.entries(g)){
          if(!map.has(key))map.set(key,rename?next(camel(label(key.split("/").pop()),"part")):key);
          if(a.end)a.end=sm.get(a.end)??a.end;
          if(!a.type||["region","mesh","linkedmesh","weightedmesh","skinnedmesh"].includes(a.type)){
            const orig=a.path||a.name||key;
            // The attachment key is now the display name. Texture lookup is explicit.
            if(rename&&a.name)a.name=map.get(key);
            if(!a.parent||a.path||images.has(orig))a.path=images.get(orig)??orig;
          }
          const v=a.vertices,count=a.uvs?.length??(a.vertexCount||0)*2;
          if(!v||!count||v.length===count||!folders.length)continue;
          for(let p=0;p<v.length;){
            const n=v[p++];
            if(!Number.isInteger(n)||n<1||p+4*n>v.length)throw Error("Spine · "+slot+" / vertices");
            for(let q=0;q<n;q++,p+=4){
              if(index[v[p]]===undefined)throw Error("Spine · "+slot+" / weights");
              v[p]=index[v[p]];
            }
          }
        }
      }
    }
    for(const sk of skins){
      for(const [slot,g] of Object.entries(sk.attachments||{})){
        const {map}=attachmentNames.get(slot);
        for(const a of Object.values(g))if(a.parent)a.parent=map.get(a.parent)??a.parent;
        sk.attachments[slot]=remap(g,map);
      }
      sk.attachments=remap(sk.attachments||{},sm);
    }
    j.skins=skins;
    let si=0;
    for(const old of sm.keys()){
      const s=slots[si++];
      if(s.attachment)s.attachment=attachmentNames.get(old)?.map.get(s.attachment)??s.attachment;
    }
    for(const a of anims){
      if(a.bones)a.bones=remap(a.bones,bm);
      for(const [slot,tl] of Object.entries(a.slots||{}))for(const k of tl.attachment||[])
        if(k.name!=null)k.name=attachmentNames.get(slot)?.map.get(k.name)??k.name;
      if(a.slots)a.slots=remap(a.slots,sm);
      for(const type of ["drawOrder","draworder"])for(const key of a[type]||[])for(const o of key.offsets||[])o.slot=sm.get(o.slot)??o.slot;
      for(const type of ["attachments","deform","ffd"])for(const [skin,table] of Object.entries(a[type]||{})){
        for(const [slot,g] of Object.entries(table))if(attachmentNames.has(slot))table[slot]=remap(g,attachmentNames.get(slot).map);
        a[type][skin]=remap(table,sm);
      }
    }
    m.organized=true;
    return m;
  }
  // Static hosts cannot run a desktop application. Ship all inputs and an explicit
  // user-run build step. Only a successful native import can create the project.
  function builders(name,version){
    if(!/^[a-zA-Z0-9_-]+$/.test(name)||!/^4\.[23]\.\d+$/.test(version))throw Error("Spine · "+name);
    const unix=mac=>`#!/bin/bash
cd -- "$(dirname -- "$0")" || exit 1
fail() { echo "$1"; read -r -p "Press Enter to close."; exit 1; }
${mac?`app="/Applications/Spine.app/Contents/MacOS/Spine"
if [ ! -x "$app" ]; then app="$HOME/Applications/Spine.app/Contents/MacOS/Spine"; fi
if [ ! -x "$app" ]; then
  folder=$(osascript -e 'POSIX path of (choose file with prompt "Select Spine.app" of type {"com.apple.application-bundle"})') || exit 1
  app="$folder/Contents/MacOS/Spine"
fi`:`app=$(command -v Spine || true)
if [ ! -x "$app" ]; then app="$HOME/Spine/Spine"; fi
if [ ! -x "$app" ]; then app="/opt/Spine/Spine"; fi`}
[ -x "$app" ] || fail "Spine not found. Use Import Data: ${name}.json"
[ -f "./${name}.json" ] && [ -d images ] || fail "Extract the entire ZIP first."
[ ! -e "./${name}.spine" ] && [ ! -e "./Game/${name}.skel" ] || fail "Project already exists. Extract to a new folder."
"$app" -u ${version} -i "./${name}.json" -o "./${name}.spine" -r "${name}" -i "./${name}.spine" -o "./Game" -e binary > Build.log 2>&1 || fail "Spine failed. See Build.log"
if grep -q 'ERROR:' Build.log; then fail "Spine failed. See Build.log"; fi
[ -s "./${name}.spine" ] && [ -s "./Game/${name}.skel" ] || fail "Incomplete build. See Build.log"
echo "Created ${name}.spine and Game/${name}.skel"
${mac?'open -R "./'+name+'.spine"':''}
`;
    const win=`@echo off
setlocal DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
set "app=%ProgramFiles%\\Spine\\Spine.com"
if not exist "%app%" set "app=%ProgramFiles%\\Spine\\Spine.exe"
if not exist "%app%" set "app=%LOCALAPPDATA%\\Programs\\Spine\\Spine.exe"
if not exist "%app%" for %%I in (Spine.com Spine.exe) do if not "%%~$PATH:I"=="" set "app=%%~$PATH:I"
if not exist "%app%" (
  echo Spine not found. Use Import Data: ${name}.json
  goto fail
)
if not exist "images\\" goto extract
if not exist "${name}.json" goto extract
if exist "${name}.spine" goto exists
if exist "Game\\${name}.skel" goto exists
"%app%" -u ${version} -i "${name}.json" -o "${name}.spine" -r "${name}" -i "${name}.spine" -o "Game" -e binary > Build.log 2>&1
if errorlevel 1 goto error
findstr /C:"ERROR:" Build.log >nul && goto error
for %%I in ("${name}.spine" "Game\\${name}.skel") do (
  if not exist "%%~I" goto error
  if %%~zI EQU 0 goto error
)
echo Created ${name}.spine and Game\\${name}.skel
explorer.exe /select,"%CD%\\${name}.spine"
popd
exit /b 0
:exists
echo Project already exists. Extract to a new folder.
goto fail
:extract
echo Extract the entire ZIP first.
goto fail
:error
echo Spine failed. See Build.log
:fail
popd
pause
exit /b 1
`;
    return [{name:"Build-macOS.command",data:txt(unix(true)),executable:true},
      {name:"Build-Windows.cmd",data:txt(win.replace(/\n/g,"\r\n"))},
      {name:"Build-Linux.sh",data:txt(unix(false)),executable:true}];
  }
  async function kit(m,result,progress){
    const name=m.name,j=m.json,version=j.skeleton.spine.startsWith("4.3")?"4.3.26":"4.2.43";
    const files=await spEditFiles(m,progress);
    files.push(...builders(name,version));
    for(const f of result.files)if(!f.name.endsWith(".txt"))
      files.push({name:"Game/"+f.name,data:f.name.endsWith(".json")?gameJSON(j):f.data});
    files.push({name:"README.txt",data:txt([
      "CustomVFX · Spine "+version,"",
      "Распакуйте весь ZIP. Для сборки нужен установленный Spine.",
      "Дважды нажмите Build-macOS.command или Build-Windows.cmd. Linux — Build-Linux.sh.",
      "После сборки откройте "+name+".spine рядом с images/. В Game появится .skel.",
      "Если запуск недоступен, в Spine выберите Import Data → "+name+".json → Save Project.",
      "Подробности ошибки сборки — в Build.log.","",
      "Extract the entire ZIP. Requires Spine. Run Build-macOS.command, Build-Windows.cmd or Build-Linux.sh.",
      "Open "+name+".spine beside images/. Game contains the runtime files. If blocked, use Spine → Import Data → "+name+".json → Save Project.",
      "See Build.log if conversion fails.","",
      "Розпакуйте ZIP. З установленим Spine запустіть Build-macOS.command, Build-Windows.cmd або Build-Linux.sh.",
      "Відкрийте "+name+".spine поруч з images/. Або виберіть Import Data → "+name+".json → Save Project."
    ].join("\n"))});
    return zip(files.map(f=>({...f,name:name+"/"+f.name})));
  }
  const gameJSON=j=>txt(JSON.stringify({...j,skeleton:{...j.skeleton,images:"../images/"}}));
  async function bundle(m,result){
    const j=m.json,name=m.name,files=[],binary=result.files.find(f=>f.name===name+".skel")?.data;
    if(!binary?.length||!result.project?.length||result.images.length!==m.imgs.length)throw Error("Spine · incomplete project");
    const add=(path,data)=>files.push({name:name+"/"+path,data});
    add(name+".spine",result.project);
    for(const f of result.images)add(f.name,f.data);
    add(name+".json",txt(JSON.stringify(j)));
    const data=gameJSON(j);
    add("Game/"+name+".json",data);
    for(const f of result.files)if(!f.name.endsWith(".txt"))add("Game/"+f.name,f.data);
    const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
    const info={bones:j.bones.length,slots:j.slots.length,images:m.imgs.length,region:0,mesh:0,vertices:0,triangles:0,
      constraints:["constraints","ik","path","physics","transform"].reduce((n,k)=>n+(j[k]?.length||0),0)};
    for(const sk of allSkins(j))for(const slot of Object.values(sk.attachments||{}))for(const a of Object.values(slot)){
      if(!a.type||a.type==="region")info.region++;
      if(a.type==="mesh"){info.mesh++;info.vertices+=(a.uvs?.length||0)/2;info.triangles+=(a.triangles?.length||0)/3}
    }
    const clips=Object.create(null),warnings={};
    const issues=spCheck(j,m.imgs.map(im=>im.name),m.T);
    if(issues.some(x=>x.lvl==="err"))throw Error(issues.find(x=>x.lvl==="err").msg);
    if(issues.length)warnings.model=issues.map(x=>x.msg);
    if(result.warnings)warnings.spine=result.warnings;
    const K=SPL.parse(j),check=j.skeleton.spine?.startsWith("4.2")?SPL.parse(SKEL.toJson(binary)):null;
    if(check&&(check.bones.length!==K.bones.length||check.slots.length!==K.slots.length||check.anims.length!==K.anims.length))
      throw Error("Spine · JSON / SKEL · "+name);
    for(const a of K.anims){
      const b=check?.anims.find(b=>b.name===a.name);
      if(check&&(!b||Math.abs(a.dur-b.dur)>.05))throw Error("Spine · "+a.name);
      clips[a.name]={sec:a.dur};
      if(b)clips[a.name].skelSec=b.dur;
    }
    const report={ok:true,name,json:await digest(data),skel:await digest(binary),info,clips,errors:{},warnings};
    add("Check.json",txt(JSON.stringify(report,null,2)));
    return zip(files);
  }
  return {prepare,bundle,kit};
})();

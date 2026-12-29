"use strict";
// A disk and the visible half of a cylindrical band. Coordinates are in radii,
// +Z towards the viewer. All projection is baked into standard 4.2 mesh keys.
const CoinStudio=(()=>{
  const labels={
    perspective:["Перспектива","Perspective","Перспектива"],
    straight:["Без перспективы","Orthographic","Без перспективи"],
    toss:["Подброс","Toss","Підкид"]
  };
  const pi=Math.PI,R=240,h=.112,round=x=>Math.round(x*1e4)/1e4;
  function grid(path,n,m,uv,point){
    // Spine stores the convex hull before interior vertices, clockwise in XY.
    const nodes=[],ids=[],triangles=[];
    const add=(i,j)=>{ids[j*(n+1)+i]=nodes.length;nodes.push([i/n,j/m])};
    for(let i=0;i<n;i++)add(i,0);
    for(let j=0;j<m;j++)add(n,j);
    for(let i=n;i>0;i--)add(i,m);
    for(let j=m;j>0;j--)add(0,j);
    const hull=nodes.length;
    for(let j=1;j<m;j++)for(let i=1;i<n;i++)add(i,j);
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const k=j*(n+1)+i,a=ids[k],b=ids[k+1],c=ids[k+n+1],d=ids[k+n+2];
      triangles.push(a,c,b,b,c,d);
    }
    // Explicit links preserve the editable lattice on Spine import.
    const edges=[];
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const k=j*(n+1)+i;
      if(i<n)edges.push(2*ids[k],2*ids[k+1]);
      if(j<m)edges.push(2*ids[k],2*ids[k+n+1]);
    }
    const vertices=pose=>nodes.flatMap(([u,v])=>point(u,v,pose).map(x=>round(x*R)));
    return {vertices,mesh:{type:"mesh",path,uvs:nodes.flatMap(([u,v])=>uv(u,v)),triangles,hull,edges}};
  }
  function disk(u,v){
    const x=u*2-1,y=1-2*v;
    return [x*Math.sqrt(1-y*y/2),y*Math.sqrt(1-x*x/2)];
  }
  function geometry(front,edge,back){
    const cap=(path,face)=>grid(path,10,10,(u,v)=>{
      const [x,y]=disk(u,v);
      // The painted top has a foreshortened lower arc and asymmetric shoulders.
      // Fit its ink boundary with radial samples. Inner artwork stays in place.
      let r=1;
      if(face.contour){
        const angle=Math.atan2(-y,Math.abs(x))*180/pi;
        const t=(angle+90)/15,i=Math.min(11,Math.floor(t)),a=face.contour;
        const outer=a[i]+(a[i+1]-a[i])*(t-i);
        r+=(outer-1)*(x*x+y*y)**2;
      }
      return [face.cx+x*face.rx*r,face.cy-y*face.ry*r].map(q=>Math.round(q*1e6)/1e6)
    },(u,v,{s,c,d})=>{
      const [x,y]=disk(u,v),side=c<0?-1:1,C=Math.abs(c),S=s*side;
      const k=(1-h*d)/(1-d*(h*C-x*S));
      return [(x*C*1.006+h*S)*k,y*k*1.006];
    });
    // u runs across the thickness, v around the cylinder. The two visible
    // halves have separate UVs so a supplied full wrap stays registered.
    const band=side=>grid("edge",1,36,(u,v)=>[side===1?v/2:1-v/2,side===1?u:1-u],
      (u,v,{s,c,d})=>{
        // The apparent horizon of a finite cylinder retreats from the poles.
        const limit=Math.acos(Math.min(.99999,d/Math.max(1e-6,Math.abs(s))));
        const angle=(1-2*v)*limit,x=-side*Math.cos(angle),y=Math.sin(angle),z=side*h*(2*u-1);
        const k=(1-h*d)/(1-d*(z*c-x*s));
        return [(x*c+z*s)*k,y*k];
      });
    const parts={left:band(1),right:band(-1),face:cap("face",front)};
    if(back)parts.back=cap("back",back);
    const pose=(angle,d)=>({s:Math.sin(angle),c:Math.cos(angle),d});
    for(const [name,p] of Object.entries(parts)){
      const img=name==="face"?front.img:name==="back"?back.img:edge;
      Object.assign(p.mesh,{vertices:p.vertices(pose(img!==edge?0:name==="left"?pi/2:-pi/2,0)),width:img.width,height:img.height});
    }
    const j={skeleton:{spine:"4.2.43",images:"./images/",fps:60,x:-326,y:-326,width:652,height:652},
      bones:[{name:"root"},{name:"lift",parent:"root"},{name:"axis",parent:"lift",length:R}],
      slots:[{name:"rim",bone:"axis"},{name:"disk",bone:"axis",attachment:"face"}],
      skins:[{name:"default",attachments:{rim:{left:parts.left.mesh,right:parts.right.mesh},disk:{face:parts.face.mesh,...(back?{back:parts.back.mesh}:{})}}}],animations:{}};
    function clip(name,seconds,turns,depth,move){
      const len=Math.round(seconds*60),lift={translate:[],scale:[]},axis={rotate:[]};
      const def={rim:{left:{deform:[]},right:{deform:[]}},disk:{face:{deform:[]}}};
      if(back)def.disk.back={deform:[]};
      const slots={rim:{attachment:[]},disk:{attachment:[]}};
      const select=(slot,time,name)=>{
        const a=slots[slot].attachment;
        if(!a.length||name!==a.at(-1).name)a.push({time,name});
      };
      const deform=(slot,key,time,at)=>{
        const p=parts[key],base=p.mesh.vertices,vertices=p.vertices(at).map((v,i)=>round(v-base[i]));
        def[slot][key].deform.push({time,vertices});
      };
      // Add keys exactly at the silhouette changes. Hidden intervals carry
      // the UV seam and the change from the front to the reverse cap.
      const times=new Set(Array.from({length:len+1},(_,i)=>round(i/60)));
      if(turns){
        // In orthographic view the cap jumps across the whole rim at
        // profile. Cut it at subpixel width, keying both sides separately.
        const enter=Math.asin(depth+.002)/(2*pi),exit=Math.acos(depth*h+(depth ? .002 : .0013))/(2*pi);
        for(let n=0;n<turns*2;n++)for(const f of [enter,exit,.5-exit,.5-enter]){
          const phase=(n*.5+f)/turns;
          times.add(round(seconds*(name==="toss" ? .15+.7*phase : phase)));
        }
      }
      for(const time of [...times].sort((a,b)=>a-b)){
        const t=time/seconds,{phase=t,roll=0,y=0,scale=1}=move(t);
        const at=pose(phase*turns*2*pi,depth),{c,s}=at;
        lift.translate.push({time,y:round(y)});lift.scale.push({time,x:round(scale),y:round(scale)});
        axis.rotate.push({time,value:round(roll)});
        if(!turns)continue;
        const rim=s>0?"left":"right",facing=s*c;
        const radial=Math.abs(s)-depth,axial=Math.abs(c)-depth*h;
        // Keep the last visible geometry as the attachment disappears.
        select("rim",time,radial>(facing>0 ? .001 : .003)?rim:null);
        const visible=depth ? axial>(facing<0 ? .001 : .003) : axial>(facing<0 ? .001 : .0016);
        const side=back&&c<0?"back":"face";
        select("disk",time,visible?side:null);
        if(radial>.001)deform("rim",rim,time,at);
        if(axial>.001)deform("disk",side,time,at);
      }
      const animation=j.animations[name]={bones:{lift,axis}};
      if(turns){animation.slots=slots;animation.attachments={default:def}}
      if(!lift.translate.some(k=>k.y))delete lift.translate;
      if(!lift.scale.some(k=>k.x!==1))delete lift.scale;
      if(!Object.keys(lift).length)delete animation.bones.lift;
      if(!axis.rotate.some(k=>k.value)&&turns)delete animation.bones.axis;
    }
    clip("perspective",2,1,.19,t=>({roll:-19*Math.sin(2*pi*t),y:12*Math.sin(2*pi*t)**2}));
    clip("straight",2,1,0,()=>({}));
    clip("toss",2,2,.12,t=>{
      const q=Math.max(0,Math.min(1,(t-.15)/.7)),dip=t<.15?Math.sin(pi*t/.15)**2:0;
      // Ease the final descent into the setup pose, then hold it.
      const height=4*q*(1-q),arc=q>.9 ? height*(1-((q-.9)/.1)**3) : height;
      return {phase:q,y:95*arc-32*dip,scale:1-.22*arc,roll:-18*arc+6*dip}
    });
    return j;
  }
  // A full turn starts at the north pole. The six white inserts on the
  // painted cap are not equidistant. Match their angular spans on both halves.
  function stripe(color){
    const cv=mk(1536,112),g=cv.getContext("2d"),px=cv.width/360;
    g.fillStyle=color||"#0943cb";g.fillRect(0,0,cv.width,112);
    if(!color)for(const [start,end] of [[-13.5,13.5],[43.5,70.5],[101.5,127.5],[161.5,198.5],[232.5,258.5],[289.5,316.5],[346.5,373.5]]){
      g.fillStyle="#290b49";g.fillRect(start*px-4,0,(end-start)*px+8,112);
      g.fillStyle="#e2defa";g.fillRect(start*px,0,(end-start)*px,112);
    }
    for(let i=0;i<60;i++){
      const x=i*6*px;
      g.fillStyle="#25115066";g.fillRect(x,0,3,112);
      g.fillStyle="#ffffff55";g.fillRect(x+3,0,2,112);
    }
    const grad=g.createLinearGradient(0,0,0,112);
    for(const [at,color] of [[0,"#24052d"],[.065,"#24052d"],[.08,"#fafaff80"],[.15,"#ffffff22"],[.44,"#12094711"],[.88,"#10043480"],[.94,"#350e47"],[1,"#24052d"]])grad.addColorStop(at,color);
    g.fillStyle=grad;g.fillRect(0,0,1536,112);return cv;
  }
  const fits=new WeakMap();
  function fit(img,standard){
    // Map the original elliptical top to the circular mesh. Keep the full PNG,
    // exclude the pre-drawn bottom extrusion from UVs.
    const w=img.width,h=img.height;
    if(standard&&w===1254&&h===1254)return {img,cx:627/w,cy:581/h,rx:529/w,ry:518/h,contour:[.992,.986,.971,.962,.960,.970,.984,.983,.963,.958,.974,.987,.996]};
    if(fits.has(img))return fits.get(img);
    const data=img.getContext("2d").getImageData(0,0,w,h).data;
    let l=w,r=0,t=h,b=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[4*(y*w+x)+3]>24){
      l=Math.min(x,l);r=Math.max(x+1,r);t=Math.min(y,t);b=Math.max(y+1,b)
    }
    if(r<=l||b<=t)throw Error("PNG · α = 0");
    const area={img,cx:(l+r)/(2*w),cy:(t+b)/(2*h),rx:(r-l)/(2*w),ry:(b-t)/(2*h)};
    fits.set(img,area);return area;
  }
  const defaults={},autoColor="#dc9e35";
  async function standard(part){
    if(!defaults[part]){
      if(part==="edge")defaults.edge=stripe();
      else if(part==="gold")defaults.gold=stripe(autoColor);
      else{const im=new Image();im.src=DEFAULT_IMG;await im.decode();const c=mk(im.width,im.height);c.getContext("2d").drawImage(im,0,0);defaults.face=c}
    }
    return defaults[part]
  }
  let storage;
  async function store(part,file){
    const db=await (storage??=new Promise((resolve,reject)=>{
      const req=indexedDB.open("cvfx-coin",1);
      req.onupgradeneeded=()=>req.result.createObjectStore("materials");
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
    }));
    return new Promise((resolve,reject)=>{
      const tx=db.transaction("materials",file===undefined?"readonly":"readwrite"),s=tx.objectStore("materials");
      const r=file===undefined?s.get(part):file?s.put(file,part):s.delete(part);
      tx.oncomplete=()=>resolve(r.result);tx.onabort=()=>reject(tx.error)
    });
  }
  async function decode(part,file){
    if(!file)return null;
    if(part==="edge"&&typeof file==="string"&&/^#[a-f0-9]{6}$/i.test(file))return stripe(file);
    const im=await createImageBitmap(file);
    try{
      if(Math.max(im.width,im.height)>4092)throw Error("≤ 4092 px");
      const c=mk(im.width,im.height);c.getContext("2d").drawImage(im,0,0);return c;
    }finally{im.close()}
  }
  // Keep the three choices independent. Only resolved textures are exported,
  // so either single uploaded side still produces the original two-PNG rig.
  async function make(materials){
    const {face,back,edge}=materials;
    const images={face:face||back||await standard("face"),edge:edge||await standard(face||back?"gold":"edge")};
    if(face&&back)images.back=back;
    const j=geometry(fit(images.face,images.face===defaults.face),images.edge,images.back&&fit(images.back,false)),K=SPL.parse(j);
    Object.assign(K.img,images);K.materials=materials;
    K.names=j.slots.map(s=>s.name);K.raw=j;K.camera=K.bounds=[-326,-326,326,326];
    return K;
  }
  function pageSize(E,K){
    E.m.minPage=Math.max(...Object.values(K.img).flatMap(im=>[im.width,im.height]))>2040?4096:2048;
    return K;
  }
  async function load(E){
    const materials={};
    await Promise.all(["edge","face","back"].map(async part=>{
      const file=await store(part).catch(()=>null);
      try{
        const img=await decode(part,file);
        if(img)fit(img,false);
        materials[part]=img;
        if(part==="edge"&&typeof file==="string")materials.color=file;
      }catch{materials[part]=null}
    }));
    return pageSize(E,await make(materials))
  }
  async function replace(E,part,file){
    const img=await decode(part,file);
    if(img)fit(img,false);
    const materials={...E.K.materials,[part]:img};
    if(part==="edge")materials.color=typeof file==="string"?file:null;
    const K=await make(materials);
    await store(part,file);
    E.K=pageSize(E,K);E.ed=null;
    const k="s_"+E.m.id;CTX[k].dirty=CTX[k].poster=true;
    if(cur===k){spPageLimit();ensure(k);stats();if(document.querySelector(".coin-tools"))buildPanel()}
    if(parent!==window)parent.postMessage({cvfx:"coinMaterial"},location.origin);
  }
  // Old browser presets can still select either of the two discontinued clips.
  const clipName=name=>["spin","float"].includes(name)?"perspective":name;
  return {labels,load,replace,defaults,autoColor,clipName};
})();

// The preview dialog and inspector share one material state, separate from the
// global symbol and the images attached to individual library cards.
function coinControls(E,host,inspector){
  const k="s_"+E.m.id,doc=host.ownerDocument;
  const l=(ru,en,uk)=>{
    let lang;try{lang=JSON.parse(localStorage.getItem("cvfx.prefs.v1")||"{}").lang}catch{}
    return lang==="en"?en:lang==="uk"?uk:ru;
  };
  const el=(tag,cls,txt)=>{const a=doc.createElement(tag);a.className=cls;if(txt)a.textContent=txt;return a};
  const box=el("section","coin-tools");
  if(inspector){
    box.append(el("strong","",l(...E.m.labels)));
    const clips=el("div","coin-modes"),ed=JSON.parse(CTX[k].P.spEd||"{}");
    for(const [name,label] of Object.entries(CoinStudio.labels)){
      const b=el("button","sec",l(...label));b.title=name;b.type="button";
      b.setAttribute("aria-pressed",CoinStudio.clipName(ed.solo)===name);
      b.onclick=()=>{
        const data=JSON.parse(CTX[k].P.spEd||"{}");
        data.solo=name;if(data.an?.[name])delete data.an[name].off;
        CTX[k].P.spEd=JSON.stringify(data);
        changed();PL.t=0;PL.hold=0;if(!PL.playing)$("play").click();
        for(const node of clips.children)node.setAttribute("aria-pressed",node===b);
      };
      clips.append(b)
    }
    box.append(clips)
  }
  const row=el("div","coin-parts"),note=el("small","coin-note"),options=el("div","coin-auto");
  note.setAttribute("role","status");
  const redraw=()=>{
    row.replaceChildren();options.replaceChildren();
    const mat=E.K.materials;
    note.textContent=mat.face&&mat.back?
      l("Две стороны · 3 PNG","Two sides · 3 PNGs","Дві сторони · 3 PNG"):
      l("Один рисунок на обе стороны","One image on both sides","Один малюнок на обидва боки");
    for(const part of ["face","back","edge"]){
      const face=part!=="edge",title=part==="face"?l("Лицо","Face","Лице"):face?l("Оборот","Back","Зворот"):l("Ребро","Edge","Ребро");
      const div=el("div","coin-part"),pick=el("button","sec"),icon=el("canvas",""),reset=el("button","sec","↺"),input=el("input","");
      icon.width=icon.height=72;
      const img=E.K.img[part]||E.K.img.face,g=icon.getContext("2d");
      if(face){const s=72/Math.max(img.width,img.height);g.drawImage(img,(72-img.width*s)/2,(72-img.height*s)/2,img.width*s,img.height*s)}
      else g.drawImage(img,0,0,img.width/3,img.height,0,18,72,36);
      input.type="file";input.accept="image/png,image/webp,image/jpeg";input.hidden=true;input.dataset.part=part;
      pick.type=reset.type="button";
      pick.append(icon,el("span","",title+" ↑"));
      pick.title=face?l("Круглый рисунок, PNG","Round artwork, PNG","Круглий малюнок, PNG"):l("Развёртка ребра по горизонтали","Full horizontal edge strip","Горизонтальна розгортка ребра");
      reset.title=l("Сбросить","Reset","Скинути")+" · "+title;
      reset.setAttribute("aria-label",reset.title);reset.disabled=!mat[part];
      const update=async file=>{
        box.inert=true;
        try{await CoinStudio.replace(E,part,file);redraw()}
        catch(e){note.textContent=l("Ошибка","Error","Помилка")+" · "+e.message}
        finally{box.inert=false}
      };
      if(!face){
        const custom=mat.edge&&!mat.color;
        if(custom){
          const auto=el("button","sec",l("Авто-ребро","Auto edge","Авто-ребро"));
          auto.type="button";auto.onclick=()=>update(null);options.append(auto)
        }else{
          const label=el("label","",l("Цвет ребра","Edge color","Колір ребра"));
          const color=el("input","");color.type="color";color.value=mat.color||(mat.face||mat.back?CoinStudio.autoColor:"#0943cb");
          color.onchange=()=>update(color.value);
          label.prepend(color);options.append(label)
        }
      }
      pick.onclick=()=>input.click();reset.onclick=()=>update(null);
      input.onchange=()=>{if(input.files[0])update(input.files[0]);input.value=""};
      div.append(pick,reset,input);row.append(div)
    }
  };
  redraw();const bottom=el("div","coin-bottom");bottom.append(options,note);box.append(row,bottom);host.prepend(box);
}

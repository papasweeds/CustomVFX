/* Spine binary skeleton (.skel, data version 4.2) → the same structure as the JSON export, so the built-in player can open it.
   Follows the layout of the official SkeletonBinary reader for 4.2. IK, transform, path and physics constraints with their timelines are converted. */
const SKEL={toJson(bytes){
  const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let p=0;const td=new TextDecoder();
  const u8=()=>dv.getUint8(p++),i8=()=>dv.getInt8(p++),bool=()=>u8()!==0,f32=()=>{const v=dv.getFloat32(p);p+=4;return v},i32=()=>{const v=dv.getInt32(p);p+=4;return v};
  const vi=pos=>{let b=u8(),r=b&0x7f;if(b&0x80){b=u8();r|=(b&0x7f)<<7;if(b&0x80){b=u8();r|=(b&0x7f)<<14;if(b&0x80){b=u8();r|=(b&0x7f)<<21;if(b&0x80){b=u8();r|=(b&0x7f)<<28}}}}return pos?r>>>0:((r>>>1)^-(r&1))};
  const str=()=>{const n=vi(true);if(n===0)return null;if(n===1)return"";const s=td.decode(bytes.subarray(p,p+n-1));p+=n-1;return s};
  const R=v=>{for(let q=1;q<9;q++){const r=+v.toPrecision(q);if(Math.fround(r)===v)return r}return v},hex=(v,n)=>(v>>>0).toString(16).padStart(8,"0").slice(0,n||8),cb=n=>{let s="";for(let i=0;i<n;i++)s+=u8().toString(16).padStart(2,"0");return s};
  p=8;const ver=str();if(!ver||!/^4\.2/.test(ver))throw new Error("бинарный .skel версии "+(ver||"?")+" — поддерживается только 4.2. Откройте проект в Spine и выгрузите JSON или .skel 4.2");const is42=/^4\.2/.test(ver);
  const sk={hash:"skel",spine:ver,x:R(f32()),y:R(f32()),width:R(f32()),height:R(f32())};if(is42){const rs=f32();if(rs!==100)sk.referenceScale=R(rs)}const non=bool();if(non){sk.fps=f32();sk.images=str();sk.audio=str()}
  const strings=[];for(let i=0,n=vi(true);i<n;i++)strings.push(str());const sref=()=>{const i=vi(true);return i===0?null:strings[i-1]};
  // bones
  const bones=[],INH=["normal","onlyTranslation","noRotationOrReflection","noScale","noScaleOrReflection"];
  for(let i=0,n=vi(true);i<n;i++){const b={name:str()};if(i)b.parent=bones[vi(true)].name;const rot=f32(),x=f32(),y=f32(),sx=f32(),sy=f32(),shx=f32(),shy=f32(),len=f32(),inh=vi(true),skinReq=bool();
    if(rot)b.rotation=R(rot);if(x)b.x=R(x);if(y)b.y=R(y);if(sx!==1)b.scaleX=R(sx);if(sy!==1)b.scaleY=R(sy);if(shx)b.shearX=R(shx);if(shy)b.shearY=R(shy);if(len)b.length=R(len);if(inh)b.inherit=INH[inh];if(skinReq)b.skin=true;
    if(non){i32();str();bool()}bones.push(b)}
  // slots
  const slots=[],BLEND=["normal","additive","multiply","screen"];
  for(let i=0,n=vi(true);i<n;i++){const s={name:str(),bone:bones[vi(true)].name},c=hex(i32()),dark=i32();if(c!=="ffffffff")s.color=c;if(dark!==-1)s.dark=hex(dark<<8,6);const a=sref();if(a)s.attachment=a;const bl=vi(true);if(bl)s.blend=BLEND[bl];if(non)bool();slots.push(s)}
  // constraints
  const list=f=>{const o=[];for(let i=0,n=vi(true);i<n;i++)o.push(f(vi(true)));return o},bn=i=>bones[i].name;
  const ik=[],transform=[],path=[];
  for(let i=0,n=vi(true);i<n;i++){const c={name:str(),order:vi(true)};c.bones=list(bn);c.target=bn(vi(true));const fl=u8();if(fl&1)c.skin=true;c.bendPositive=!!(fl&2);if(fl&4)c.compress=true;if(fl&8)c.stretch=true;if(fl&16)c.uniform=true;
    c.mix=fl&32?(fl&64?R(f32()):1):0;if(fl&128)c.softness=R(f32());ik.push(c)}
  for(let i=0,n=vi(true);i<n;i++){const c={name:str(),order:vi(true)};c.bones=list(bn);c.target=bn(vi(true));let fl=u8();if(fl&1)c.skin=true;if(fl&2)c.local=true;if(fl&4)c.relative=true;
    for(const [m,k] of [[8,"rotation"],[16,"x"],[32,"y"],[64,"scaleX"],[128,"scaleY"]])if(fl&m)c[k]=R(f32());fl=u8();if(fl&1)c.shearY=R(f32());
    for(const [m,k] of [[2,"mixRotate"],[4,"mixX"],[8,"mixY"],[16,"mixScaleX"],[32,"mixScaleY"],[64,"mixShearY"]])c[k]=fl&m?R(f32()):0;transform.push(c)}
  for(let i=0,n=vi(true);i<n;i++){const c={name:str(),order:vi(true)};if(bool())c.skin=true;c.bones=list(bn);c.target=slots[vi(true)].name;const fl=u8();
    c.positionMode=["fixed","percent"][fl&1];c.spacingMode=["length","fixed","percent","proportional"][(fl>>1)&3];c.rotateMode=["tangent","chain","chainScale"][(fl>>3)&3];if(fl&128)c.rotation=R(f32());
    c.position=R(f32());c.spacing=R(f32());c.mixRotate=R(f32());c.mixX=R(f32());c.mixY=R(f32());path.push(c)}
  const physics=[];
  if(is42)for(let i=0,n=vi(true);i<n;i++){const c={name:str(),order:vi(true),bone:bn(vi(true))};let fl=u8();if(fl&1)c.skin=true;
    for(const [m,k] of [[2,"x"],[4,"y"],[8,"rotate"],[16,"scaleX"],[32,"shearX"]])if(fl&m)c[k]=R(f32());if(fl&64)c.limit=R(f32());c.fps=u8();
    c.inertia=R(f32());c.strength=R(f32());c.damping=R(f32());const mi=fl&128?f32():1;if(mi!==1)c.mass=1/mi;c.wind=R(f32());c.gravity=R(f32());fl=u8();
    for(const [m,k] of [[1,"inertiaGlobal"],[2,"strengthGlobal"],[4,"dampingGlobal"],[8,"massGlobal"],[16,"windGlobal"],[32,"gravityGlobal"],[64,"mixGlobal"]])if(fl&m)c[k]=true;if(fl&128)c.mix=R(f32());physics.push(c)}
  // skins
  const verts=weighted=>{const n=vi(true);if(!weighted){const a=[];for(let i=0;i<n*2;i++)a.push(R(f32()));return{n,v:a}}const a=[];for(let i=0;i<n;i++){const bc=vi(true);a.push(bc);for(let k=0;k<bc;k++){a.push(vi(true),R(f32()),R(f32()),R(f32()))}}return{n,v:a}};
  const seq=()=>({count:vi(true),start:vi(true),digits:vi(true),setup:vi(true)});
  const attachment=(name)=>{const fl=u8(),nm=fl&8?sref():name,type=fl&7,a={};if(nm!==name)a.name=nm;
    if(type===0){const path=fl&16?sref():null,col=fl&32?hex(i32()):null,sq=fl&64?seq():null,rot=fl&128?f32():0,x=f32(),y=f32(),sx=f32(),sy=f32(),w=f32(),h=f32();if(path)a.path=path;if(col&&col!=="ffffffff")a.color=col;if(sq)a.sequence=sq;if(rot)a.rotation=R(rot);if(x)a.x=R(x);if(y)a.y=R(y);if(sx!==1)a.scaleX=R(sx);if(sy!==1)a.scaleY=R(sy);a.width=R(w);a.height=R(h)}
    else if(type===1){a.type="boundingbox";const v=verts(!!(fl&16));a.vertexCount=v.n;a.vertices=v.v;if(non)i32()}
    else if(type===2){a.type="mesh";const path=fl&16?sref():null,col=fl&32?hex(i32()):null,sq=fl&64?seq():null,hull=vi(true),v=verts(!!(fl&128)),uvs=[];for(let i=0;i<v.n*2;i++)uvs.push(R(f32()));const tn=(v.n*2-hull-2)*3,tri=[];for(let i=0;i<tn;i++)tri.push(vi(true));
      if(non){for(let i=0,n=vi(true);i<n;i++)vi(true);a.width=R(f32());a.height=R(f32())}if(path)a.path=path;if(col&&col!=="ffffffff")a.color=col;if(sq)a.sequence=sq;a.uvs=uvs;a.triangles=tri;a.vertices=v.v;a.hull=hull}
    else if(type===3){a.type="linkedmesh";const path=fl&16?sref():null,col=fl&32?hex(i32()):null,sq=fl&64?seq():null;a.timelines=!!(fl&128);a.skinIndex=vi(true);a.parent=sref();if(non){a.width=R(f32());a.height=R(f32())}if(path)a.path=path;if(col&&col!=="ffffffff")a.color=col;if(sq)a.sequence=sq;links.push(a)}
    else if(type===4){a.type="path";if(fl&16)a.closed=true;a.constantSpeed=!!(fl&32);const v=verts(!!(fl&64));a.vertexCount=v.n;a.vertices=v.v;a.lengths=[];for(let i=0;i<(v.n*2)/6;i++)a.lengths.push(R(f32()));if(non)i32()}
    else if(type===5){a.type="point";const r=f32(),x=f32(),y=f32();if(r)a.rotation=R(r);if(x)a.x=R(x);if(y)a.y=R(y);if(non)i32()}
    else if(type===6){a.type="clipping";a.end=slots[vi(true)].name;const v=verts(!!(fl&16));a.vertexCount=v.n;a.vertices=v.v;if(non)i32()}
    else throw new Error("неизвестный тип вложения "+type);return a};
  const links=[],skins=[],skin=(def)=>{let name="default",cnt,meta=null;if(def){cnt=vi(true);if(!cnt)return null}else{name=str();if(non)i32();
      meta={bones:list(bn),ik:list(i=>ik[i].name),transform:list(i=>transform[i].name),path:list(i=>path[i].name)};if(is42)meta.physics=list(i=>physics[i].name);cnt=vi(true)}
    const at={};for(let i=0;i<cnt;i++){const si=vi(true),o={};for(let k=0,n=vi(true);k<n;k++){const nm=sref();o[nm]=attachment(nm)}at[slots[si].name]=o}
    const r={name};if(meta)for(const k in meta)if(meta[k].length)r[k]=meta[k];r.attachments=at;return r};
  const d=skin(true);if(d)skins.push(d);for(let i=0,n=vi(true);i<n;i++)skins.push(skin(false));
  for(const a of links){const sk2=skins[a.skinIndex];if(sk2&&sk2.name!=="default")a.skin=sk2.name;delete a.skinIndex}
  // events
  const events=[];for(let i=0,n=vi(true);i<n;i++){const e={name:str(),int:vi(false),float:R(f32()),string:str()};e.audio=str();if(e.audio){e.volume=R(f32());e.balance=R(f32())}events.push(e)}
  // animations
  const animations={},bez=(k,n)=>{const c=[];for(let i=0;i<n*4;i++)c.push(R(f32()));k.curve=c},curve=(k,n)=>{const t=i8();if(t===1)k.curve="stepped";else if(t===2)bez(k,n)};
  const tl1=(fc,key,def)=>{const out=[];let time=f32(),v=f32();for(let f=0;;f++){const k={};if(time)k.time=R(time);if(v!==def)k[key]=R(v);out.push(k);if(f===fc-1)break;time=f32();v=f32();curve(k,1)}return out};
  const tl2=(fc,def)=>{const out=[];let time=f32(),x=f32(),y=f32();for(let f=0;;f++){const k={};if(time)k.time=R(time);if(x!==def)k.x=R(x);if(y!==def)k.y=R(y);out.push(k);if(f===fc-1)break;time=f32();x=f32();y=f32();curve(k,2)}return out};
  const colTl=(fc,nb,fmt)=>{const out=[];let time=f32(),c=cb(nb);for(let f=0;;f++){const k=Object.assign(time?{time:R(time)}:{},fmt(c));out.push(k);if(f===fc-1)break;time=f32();c=cb(nb);curve(k,nb)}return out};
  for(let ai=0,an=vi(true);ai<an;ai++){const name=str(),A={};vi(true);
    for(let i=0,n=vi(true);i<n;i++){const sn=slots[vi(true)].name,T={};for(let k=0,m=vi(true);k<m;k++){const type=i8(),fc=vi(true);
        if(type===0){const o=[];for(let f=0;f<fc;f++){const time=f32(),nm=sref();o.push(time?{time:R(time),name:nm}:{name:nm})}T.attachment=o;continue}
        vi(true);if(type===1)T.rgba=colTl(fc,4,c=>({color:c}));else if(type===2)T.rgb=colTl(fc,3,c=>({color:c}));else if(type===3)T.rgba2=colTl(fc,7,c=>({light:c.slice(0,8),dark:c.slice(8)}));else if(type===4)T.rgb2=colTl(fc,6,c=>({light:c.slice(0,6),dark:c.slice(6)}));
        else if(type===5){const o=[];let time=f32(),a=u8()/255;for(let f=0;;f++){const kk={};if(time)kk.time=R(time);if(a!==1)kk.value=R(a);o.push(kk);if(f===fc-1)break;time=f32();a=u8()/255;curve(kk,1)}T.alpha=o}
        else throw new Error("неизвестный таймлайн слота "+type)}
      (A.slots=A.slots||{})[sn]=T}
    for(let i=0,n=vi(true);i<n;i++){const bn=bones[vi(true)].name,T={};for(let k=0,m=vi(true);k<m;k++){const type=i8(),fc=vi(true);
        if(type===10){const o=[];for(let f=0;f<fc;f++){const time=f32();o.push({time:R(time),inherit:INH[u8()]})}T.inherit=o;continue}
        vi(true);if(type===0)T.rotate=tl1(fc,"value",0);else if(type===1)T.translate=tl2(fc,0);else if(type===2)T.translatex=tl1(fc,"value",0);else if(type===3)T.translatey=tl1(fc,"value",0);else if(type===4)T.scale=tl2(fc,1);else if(type===5)T.scalex=tl1(fc,"value",1);else if(type===6)T.scaley=tl1(fc,"value",1);
        else if(type===7)T.shear=tl2(fc,0);else if(type===8)T.shearx=tl1(fc,"value",0);else if(type===9)T.sheary=tl1(fc,"value",0);else throw new Error("неизвестный таймлайн кости "+type)}
      (A.bones=A.bones||{})[bn]=T}
    // constraint timelines
    for(let i=0,n=vi(true);i<n;i++){const c=ik[vi(true)],fc=vi(true),o=[];vi(true);let fl=u8(),time=f32(),mix=fl&1?(fl&2?f32():1):0,soft=fl&4?f32():0;
      for(let f=0;;f++){const k={};if(time)k.time=R(time);if(mix!==1)k.mix=R(mix);if(soft)k.softness=R(soft);k.bendPositive=!!(fl&8);if(fl&16)k.compress=true;if(fl&32)k.stretch=true;o.push(k);if(f===fc-1)break;
        fl=u8();time=f32();mix=fl&1?(fl&2?f32():1):0;soft=fl&4?f32():0;if(fl&64)k.curve="stepped";else if(fl&128)bez(k,2)}
      (A.ik=A.ik||{})[c.name]=o}
    const tlN=(fc,names)=>{const o=[];let time=f32(),v=names.map(()=>f32());for(let f=0;;f++){const k={};if(time)k.time=R(time);names.forEach((nm,q)=>{k[nm]=R(v[q])});o.push(k);if(f===fc-1)break;time=f32();v=names.map(()=>f32());curve(k,names.length)}return o};
    for(let i=0,n=vi(true);i<n;i++){const c=transform[vi(true)],fc=vi(true);vi(true);(A.transform=A.transform||{})[c.name]=tlN(fc,["mixRotate","mixX","mixY","mixScaleX","mixScaleY","mixShearY"])}
    for(let i=0,n=vi(true);i<n;i++){const c=path[vi(true)],T={};for(let k=0,m=vi(true);k<m;k++){const type=i8(),fc=vi(true);vi(true);
        if(type===2)T.mix=tlN(fc,["mixRotate","mixX","mixY"]);else T[type?"spacing":"position"]=tl1(fc,"value",0)}
      (A.path=A.path||{})[c.name]=T}
    if(is42)for(let i=0,n=vi(true);i<n;i++){const ci=vi(true)-1,T={};for(let k=0,m=vi(true);k<m;k++){const type=i8(),fc=vi(true);if(type===8){const o=[];for(let f=0;f<fc;f++){const time=f32();o.push(time?{time:R(time)}:{})}T.reset=o;continue}vi(true);
        const nm=["inertia","strength","damping",null,"mass","wind","gravity","mix"][type],o=tl1(fc,"value",0);if(nm)T[nm]=o}
      (A.physics=A.physics||{})[ci<0?"":physics[ci].name]=T}
    // deform and sequence timelines
    for(let i=0,n=vi(true);i<n;i++){const sk2=skins[vi(true)];for(let k=0,m=vi(true);k<m;k++){const sn=slots[vi(true)].name;for(let q=0,qn=vi(true);q<qn;q++){const an2=sref(),type=i8(),fc=vi(true),out=[];
          if(type===0){vi(true);let time=f32();for(let f=0;;f++){const kk={};if(time)kk.time=R(time);let end=vi(true);if(end){const start=vi(true),v=[];for(let z=0;z<end;z++)v.push(R(f32()));if(start)kk.offset=start;kk.vertices=v}out.push(kk);if(f===fc-1)break;time=f32();curve(kk,1)}
            const D=A.attachments=A.attachments||{};((D[sk2?sk2.name:"default"]=D[sk2?sk2.name:"default"]||{})[sn]=D[sk2?sk2.name:"default"][sn]||{})[an2]={deform:out}}
          else if(type===1){for(let f=0;f<fc;f++){const time=f32(),mi=i32(),delay=f32();out.push({time:R(time),mode:["hold","once","loop","pingpong","onceReverse","loopReverse","pingpongReverse"][mi&15],index:mi>>4,delay:R(delay)})}
            const D=A.attachments=A.attachments||{},sn2=sk2?sk2.name:"default";(((D[sn2]=D[sn2]||{})[sn]=D[sn2][sn]||{})[an2]=D[sn2][sn][an2]||{}).sequence=out}
          else throw new Error("неизвестный таймлайн вложения "+type)}}}
    // draw order
    const dn=vi(true);if(dn){const o=[];for(let i=0;i<dn;i++){const time=f32(),off=[];for(let k=0,m=vi(true);k<m;k++){const si=vi(true),am=vi(true)|0;off.push({slot:slots[si].name,offset:am})}o.push(off.length?{time:R(time),offsets:off}:{time:R(time)})}A.drawOrder=o}
    // events
    for(let i=0,n=vi(true);i<n;i++){const time=f32(),e=events[vi(true)],k={name:e?e.name:"?"};if(time)k.time=R(time);const iv=vi(false),fv=f32(),sv=str();if(e&&iv!==e.int)k.int=iv;if(e&&fv!==e.float)k.float=R(fv);if(sv!=null)k.string=sv;if(e&&e.audio){k.volume=R(f32());k.balance=R(f32())}(A.events=A.events||[]).push(k)}
    animations[name]=A}
  if(p>bytes.length)throw new Error("файл .skel обрывается раньше, чем кончаются данные");if(p!==bytes.length)console.warn("skel: прочитано "+p+" из "+bytes.length+" байт");
  const out={skeleton:sk,bones,slots};if(ik.length)out.ik=ik;if(transform.length)out.transform=transform;if(path.length)out.path=path;if(physics.length)out.physics=physics;
  if(events.length){out.events={};for(const e of events){const o={};if(e.int)o.int=e.int;if(e.float)o.float=e.float;if(e.string)o.string=e.string;if(e.audio){o.audio=e.audio;if(e.volume!==1)o.volume=e.volume;if(e.balance)o.balance=e.balance}out.events[e.name]=o}}
  Object.assign(out,{skins,animations});Object.defineProperties(out,{_read:{value:p},_size:{value:bytes.length}});return out}};
if(typeof module!=="undefined")module.exports=SKEL;

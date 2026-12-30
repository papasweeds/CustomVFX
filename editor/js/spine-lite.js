"use strict";
// Spine 4.x JSON player for canvas 2D, written for this editor (there is no Spine runtime inside).
// Bones: translate, rotate, scale and shear timelines (the split x / y ones too) and all five inherit modes, also as a timeline.
// Constraints: IK (one and two bones, bend direction, softness, compress, stretch, uniform) and transform constraints
// (world or local, absolute or relative), applied in the order the skeleton gives them, with their mix timelines.
// Attachments: regions, meshes (weighted too), linked meshes, image sequences, clipping polygons.
// Slots: attachment, colour (rgba, rgb, alpha) and the dark colour of two-colour tint (rgba2, rgb2), deform, draw order, sequence.
// Path constraints and physics constraints (Spine 4.2 springs, simulated from the start in steps of 1/60 s, see SPL.pose).
// Events are read for the timeline.
const SPL={};
SPL.hex=h=>{h=h||"ffffffff";return[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255,h.length>=8?parseInt(h.slice(6,8),16)/255:1]};
SPL.INH={normal:0,onlyTranslation:1,noRotationOrReflection:2,noScale:3,noScaleOrReflection:4};
SPL.own=(o,k)=>o!=null&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
SPL.parse=function(j){const ob=()=>Object.create(null),hk=SPL.own;
  const bi=ob(),bones=(j.bones||[]).map((b,i)=>{const p=b.parent!=null&&bi[b.parent]!=null?bi[b.parent]:-1;bi[b.name]=i;return{name:b.name,p,x:b.x||0,y:b.y||0,r:b.rotation||0,sx:b.scaleX??1,sy:b.scaleY??1,
    shx:b.shearX||0,shy:b.shearY||0,inh:hk(SPL.INH,b.inherit||b.transform)||0,len:b.length||0,skin:!!b.skin,kids:[]}});
  bones.forEach((b,i)=>{if(b.p>=0)bones[b.p].kids.push(i)});
  const si=ob(),slots=(j.slots||[]).map((s,i)=>{si[s.name]=i;return{name:s.name,b:bi[s.bone]||0,att:s.attachment||null,c:SPL.hex(s.color),d:s.dark?SPL.hex(s.dark+"ff").slice(0,3):null,blend:s.blend||"normal"}});
  // skins: the default one plus one named skin on top of it; pictures of every skin are listed so that all of them get loaded
  const skl=Array.isArray(j.skins)?j.skins:Object.keys(j.skins||{}).map(n=>({name:n,attachments:j.skins[n]})),rawSkins=ob(),skinMeta=ob();
  skl.forEach(s=>{rawSkins[s.name]=s.attachments||{};skinMeta[s.name]={bones:s.bones||[],ik:s.ik||[],transform:s.transform||[],path:s.path||[],physics:s.physics||[]}});
  const seqPath=(a,i)=>{const s=a.seq,f=String(s.start+i);return a.path+(f.length<s.digits?"0".repeat(s.digits-f.length):"")+f};
  const wok=(v,n)=>{if(!Array.isArray(v))return false;let k=0;for(let q=0;q<n;q++){const c=v[k];if(!Number.isInteger(c)||c<0||k+1+c*4>v.length)return false;for(let e=0;e<c;e++){const b=v[k+1+e*4];if(!Number.isInteger(b)||b<0||b>=bones.length)return false}k+=1+c*4}return k===v.length};
  const vok=(v,n,wt)=>Array.isArray(v)&&n>0&&(wt?wok(v,n):v.length>=n*2);
  const mkAtt=(a,an)=>{if(!a||typeof a!=="object")return null;const type=a.type||"region";
    if(type==="clipping"){const n=Math.floor(+a.vertexCount||0);if(!n||!vok(a.vertices,n,a.vertices&&a.vertices.length>n*2))return null;return{type,end:a.end!=null&&si[a.end]!=null?si[a.end]:-1,v:a.vertices,nv:n,wt:a.vertices.length>n*2,def:an,c:[1,1,1,1]}}
    if(type==="path"){const n=Math.floor(+a.vertexCount||0);if(!n||!vok(a.vertices,n,a.vertices&&a.vertices.length>n*2))return null;return{type,closed:!!a.closed,cs:a.constantSpeed!==false,len:a.lengths||[],v:a.vertices,nv:n,wt:a.vertices.length>n*2,def:an,c:[1,1,1,1]}}
    if(type!=="region"&&type!=="mesh"&&type!=="linkedmesh")return null;
    const path=a.path||a.name||an,o={type:type==="region"?"region":"mesh",path,x:a.x||0,y:a.y||0,r:(a.rotation||0)*Math.PI/180,sx:a.scaleX??1,sy:a.scaleY??1,w:a.width||0,h:a.height||0,c:SPL.hex(a.color),def:an,nm:a.name||an,seq:null};
    if(a.sequence){const s=a.sequence;o.seq={n:Math.max(1,Math.min(1000,Math.round(+s.count)||1)),start:Math.round(+(s.start??1))||0,digits:Math.max(0,Math.min(8,Math.round(+s.digits)||0)),setup:Math.max(0,Math.round(+s.setup)||0)}}
    if(type==="linkedmesh"){o.link={parent:a.parent,skin:a.skin||"default",tl:a.timelines??a.deform??true};return o}
    if(type==="mesh"){if(!a.uvs||!a.vertices||!a.triangles)return null;o.uv=a.uvs;o.v=a.vertices;o.tri=a.triangles;o.nv=a.uvs.length>>1;o.wt=a.vertices.length!==a.uvs.length;if(!vok(o.v,o.nv,o.wt)||!o.tri.every(t=>Number.isInteger(t)&&t>=0&&t<o.nv))return null}
    return o};
  const pathsOf=o=>o.seq?Array.from({length:o.seq.n},(_,i)=>seqPath(o,i)):[o.path];
  const paths=new Set();for(const sn2 in rawSkins)for(const sn in rawSkins[sn2])for(const an in rawSkins[sn2][sn]){const o=mkAtt(rawSkins[sn2][sn][an],an);if(o&&o.path)pathsOf(o).forEach(p=>paths.add(p))}
  // constraints
  const ok=c=>c.bones.length&&c.bones.every(b=>b!=null)&&c.t!=null;
  const IK=(j.ik||[]).map(c=>({kind:0,name:c.name,order:c.order||0,skin:!!c.skin,bones:(c.bones||[]).map(n=>bi[n]),t:bi[c.target],mix:c.mix??1,soft:c.softness||0,bend:c.bendPositive===false?-1:1,
    comp:!!c.compress,str:!!c.stretch,uni:!!c.uniform})).filter(c=>ok(c)&&c.bones.length<=2&&bones[c.bones[0]].p>=0);
  const TF=(j.transform||[]).map(c=>({kind:1,name:c.name,order:c.order||0,skin:!!c.skin,bones:(c.bones||[]).map(n=>bi[n]),t:bi[c.target],or:c.rotation||0,ox:c.x||0,oy:c.y||0,osx:c.scaleX||0,osy:c.scaleY||0,oshy:c.shearY||0,
    mix:[c.mixRotate??c.rotateMix??1,c.mixX??c.translateMix??1,c.mixY??c.mixX??c.translateMix??1,c.mixScaleX??c.scaleMix??1,c.mixScaleY??c.mixScaleX??c.scaleMix??1,c.mixShearY??c.shearMix??1],local:!!c.local,rel:!!c.relative})).filter(ok);
  // path constraints: the target is a slot that shows a path; c.t is that slot's bone (for activity), c.ts the slot
  const PM={length:0,fixed:1,percent:2,proportional:3},RM={tangent:0,chain:1,chainscale:2};
  const PC=(j.path||[]).map(c=>{const ts=si[c.target],mr=c.mixRotate??c.rotateMix??1,mx=c.mixX??c.translateMix??1;return{kind:2,name:c.name,order:c.order||0,skin:!!c.skin,bones:(c.bones||[]).map(n=>bi[n]),ts,t:ts!=null?slots[ts].b:null,
    pos:c.positionMode!=="fixed",sp:hk(PM,c.spacingMode)??0,rm:hk(RM,String(c.rotateMode||"tangent").toLowerCase())??0,or:c.rotation||0,mix:[mr,mx,c.mixY??mx,c.position||0,c.spacing||0]}}).filter(ok);
  // physics constraints: one bone each, moved, turned and stretched by springs as the skeleton moves (state lives in K.ph, see SPL.pose)
  const PH=(j.physics||[]).map(c=>{const b=bi[c.bone];return{kind:3,name:c.name,order:c.order||0,skin:!!c.skin,bones:[b],t:b,x:c.x||0,y:c.y||0,rot:c.rotate||0,scx:c.scaleX||0,shx:c.shearX||0,
    limit:c.limit??5000,step:1/Math.min(240,Math.max(1,+c.fps||60)),mix:[c.inertia??1,c.strength??100,c.damping??1,1/(c.mass??1),c.wind||0,c.gravity||0,c.mix??1],
    glob:[c.inertiaGlobal,c.strengthGlobal,c.dampingGlobal,c.massGlobal,c.windGlobal,c.gravityGlobal,c.mixGlobal].map(Boolean)}}).filter(ok);
  const cons=[...IK,...TF,...PC,...PH].sort((a,b)=>a.order-b.order),ci=ob(),CK=["i:","t:","p:","ph:"];
  cons.forEach((c,i)=>{ci[CK[c.kind]+c.name]=i;const own=new Set(c.bones),re=[],walk=b=>{for(const k of bones[b].kids){if(!own.has(k))re.push(k);walk(k)}};c.bones.forEach(walk);c.re=[...new Set(re)].sort((a,b)=>a-b)});
  const unsup=[];if(Array.isArray(j.constraints)&&j.constraints.length)unsup.push("constraints43"); // Spine 4.3 keeps IK, transform, path, physics and slider constraints in one "constraints" list, which this player does not read yet
  const atts=slots.map(()=>ob()),act=new Uint8Array(bones.length),cact=new Uint8Array(cons.length);
  const setSkin=name=>{atts.forEach(o=>{for(const k in o)delete o[k]});
    for(const nm of ["default",name]){const skin=rawSkins[nm];if(!skin||(nm!=="default"&&nm===undefined))continue;for(const sn in skin){const i=si[sn];if(i==null)continue;for(const an in skin[sn]){const o=mkAtt(skin[sn][an],an);if(o){o.dsk=nm;atts[i][an]=o}}}}
    // linked meshes take their shape from the parent mesh; with timelines on they also follow its deform keys
    atts.forEach((o,i)=>{for(const an in o){const a=o[an];if(!a.link)continue;const ps=rawSkins[a.link.skin]||rawSkins.default||{},pr=(ps[slots[i].name]||{})[a.link.parent];
      if(!pr||!pr.uvs||!pr.vertices||!pr.triangles){delete o[an];continue}a.uv=pr.uvs;a.v=pr.vertices;a.tri=pr.triangles;a.nv=pr.uvs.length>>1;a.wt=pr.vertices.length!==pr.uvs.length;if(a.link.tl){a.def=a.link.parent;a.dsk=rawSkins[a.link.skin]?a.link.skin:"default"}}});
    // bones and constraints that belong to a skin are active only with that skin (and so are their parents)
    const m=name&&name!=="default"&&skinMeta[name]||{bones:[],ik:[],transform:[],path:[],physics:[]};act.fill(1);bones.forEach((b,i)=>{if(b.skin)act[i]=0});
    for(const n of m.bones){let b=bi[n];while(b!=null&&b>=0){act[b]=1;b=bones[b].p}}
    const inSkin=[new Set(m.ik),new Set(m.transform),new Set(m.path),new Set(m.physics)];
    cons.forEach((c,k)=>{cact[k]=act[c.t]&&c.bones.every(b=>act[b])&&(!c.skin||inSkin[c.kind].has(c.name))?1:0})};
  const skinNames=skl.map(s=>s.name).filter(n=>n!=="default"),skinName=skinNames[0]||"default";setSkin(skinName);
  const K={bones,slots,atts,paths,img:{},anims:[],dur:0,ref:(j.skeleton&&j.skeleton.referenceScale)??100,ph:PH.length?cons.map(c=>c.kind===3?SPL.phNew():null):null,tint:new Map(),tintPx:0,skinNames,skin:skinName,cons,act,cact,unsup,seqPath,
    setSkin:n=>{if(n&&n!==K.skin&&(rawSkins[n]||n==="default")){K.skin=n;setSkin(n)}}};
  const key=(k,v)=>({t:Math.min(3600,Math.max(0,+k.time||0)),c:k.curve,v});
  const BT={rotate:[0,k=>[k.value??k.angle??0]],translate:[1,k=>[k.x||0,k.y||0]],translatex:[2,k=>[k.value||0]],translatey:[3,k=>[k.value||0]],scale:[4,k=>[k.x??1,k.y??1]],scalex:[5,k=>[k.value??1]],scaley:[6,k=>[k.value??1]],
    shear:[7,k=>[k.x||0,k.y||0]],shearx:[8,k=>[k.value||0]],sheary:[9,k=>[k.value||0]]};
  const SEQ={hold:0,once:1,loop:2,pingpong:3,onceReverse:4,loopReverse:5,pingpongReverse:6};
  for(const name in j.animations||{}){const A=j.animations[name],o={name,dur:0,loop:/^loop/i.test(name),bones:[],slots:[],deform:[],seq:[],ik:[],tf:[],pc:[],ph:[],phr:[],order:null,ev:[]},end=q=>{if(q&&q.length)o.dur=Math.max(o.dur,q[q.length-1].t)};
    for(const bn in A.bones||{}){const i=bi[bn];if(i==null)continue;const T=A.bones[bn],e={i,tl:[]};
      for(const tn in T){const keys=T[tn];if(!Array.isArray(keys)||!keys.length)continue;
        if(tn==="inherit"){e.tl.push({k:10,keys:keys.map(k=>({t:Math.min(3600,Math.max(0,+k.time||0)),c:"stepped",v:[hk(SPL.INH,k.inherit)||0]}))});end(e.tl[e.tl.length-1].keys);continue}
        const d=hk(BT,tn);if(!d)continue;e.tl.push({k:d[0],keys:keys.map(k=>key(k,d[1](k)))});end(e.tl[e.tl.length-1].keys)}
      if(e.tl.length)o.bones.push(e)}
    for(const sn in A.slots||{}){const i=si[sn];if(i==null)continue;const T=A.slots[sn],e={i};
      if(T.attachment)e.at=T.attachment.map(k=>({t:Math.min(3600,Math.max(0,+k.time||0)),n:k.name??null}));
      const rgba=T.rgba||(T.rgba2&&T.rgba2.map(k=>Object.assign({},k,{color:k.light}))),rgb=T.rgb||(T.rgb2&&T.rgb2.map(k=>Object.assign({},k,{color:k.light})));
      if(rgba)e.co=rgba.map(k=>key(k,SPL.hex(k.color)));
      else if(rgb)e.c3=rgb.map(k=>key(k,SPL.hex((k.color||"ffffff")+"ff").slice(0,3)));
      if(T.alpha)e.al=T.alpha.map(k=>key(k,[k.value??0])); // Spine reads a missing alpha value as 0 (readTimeline1 default), so a fade-out key is often just {"time":1}
      // the dark colour of two-colour tint; its curves follow the light ones (4 channels in rgba2, 3 in rgb2)
      const dk=T.rgba2?[T.rgba2,16]:T.rgb2?[T.rgb2,12]:null;if(dk&&slots[i].d)e.dk=dk[0].map(k=>({t:Math.min(3600,Math.max(0,+k.time||0)),c:Array.isArray(k.curve)?k.curve.slice(dk[1]):k.curve,v:SPL.hex((k.dark||"000000")+"ff").slice(0,3)}));
      end(e.at);end(e.co);end(e.c3);end(e.al);end(e.dk);o.slots.push(e)}
    for(const cn in A.ik||{}){const c=ci["i:"+cn],keys=A.ik[cn];if(c==null||!keys||!keys.length)continue;
      const e={c,keys:keys.map(k=>Object.assign(key(k,[k.mix??1,k.softness||0]),{bend:k.bendPositive===false?-1:1,comp:!!k.compress,str:!!k.stretch}))};end(e.keys);o.ik.push(e)}
    for(const cn in A.transform||{}){const c=ci["t:"+cn],keys=A.transform[cn];if(c==null||!keys||!keys.length)continue;
      const e={c,keys:keys.map(k=>{const mx=k.mixX??k.translateMix??1,ms=k.mixScaleX??k.scaleMix??1;return key(k,[k.mixRotate??k.rotateMix??1,mx,k.mixY??mx,ms,k.mixScaleY??ms,k.mixShearY??k.shearMix??1])})};end(e.keys);o.tf.push(e)}
    for(const cn in A.path||{}){const c=ci["p:"+cn],T=A.path[cn];if(c==null||!T)continue;
      for(const tn of ["position","spacing","mix"]){const keys=T[tn];if(!keys||!keys.length)continue;
        const e={c,k:tn==="mix"?2:tn==="position"?0:1,keys:keys.map(k=>{if(tn!=="mix")return key(k,[k.value||0]);const mx=k.mixX??k.translateMix??1;return key(k,[k.mixRotate??k.rotateMix??1,mx,k.mixY??mx])})};end(e.keys);o.pc.push(e)}}
    // physics timelines: inertia, strength, damping, mass, wind, gravity, mix (an empty constraint name is the global one) and reset keys
    for(const cn in A.physics||{}){const c=cn===""?-1:ci["ph:"+cn],T=A.physics[cn];if(c==null||!T)continue;
      for(const tn in T){const keys=T[tn];if(!Array.isArray(keys)||!keys.length)continue;
        if(tn==="reset"){const r=keys.map(k=>Math.fround(Math.min(3600,Math.max(0,+k.time||0))));o.phr.push({c,r});o.dur=Math.max(o.dur,r[r.length-1]);continue}
        const q=hk(SPL.PHK,tn);if(q==null)continue;const e={c,q,keys:keys.map(k=>key(k,[k.value||0]))};end(e.keys);o.ph.push(e)}}
    const DA=A.attachments||A.deform||{};for(const dsk in DA){const D=DA[dsk]||{};
      for(const sn in D){const i=si[sn];if(i==null)continue;for(const an in D[sn]){const d=D[sn][an],keys=Array.isArray(d)?d:d.deform;
        if(keys&&keys.length){const e={i,an,sk:dsk,keys:keys.map(k=>Object.assign(key(k,Array.isArray(k.vertices)?k.vertices:[]),{off:Math.max(0,Math.floor(+k.offset||0))}))};end(e.keys);o.deform.push(e)}
        if(!Array.isArray(d)&&d.sequence&&d.sequence.length){const e={i,an,sk:dsk,keys:d.sequence.map(k=>({t:Math.min(3600,Math.max(0,+k.time||0)),m:hk(SEQ,k.mode)||0,idx:Math.floor(+k.index||0),dl:+k.delay||0}))};end(e.keys);o.seq.push(e)}}}}
    if(A.drawOrder||A.draworder){o.order=(A.drawOrder||A.draworder).map(k=>({t:Math.min(3600,Math.max(0,+k.time||0)),offs:SPL.offs(slots.length,(Array.isArray(k.offsets)?k.offsets:[]).map(f=>[si[f&&f.slot],Math.round(+(f&&f.offset)||0)]))}));end(o.order)}
    if(Array.isArray(A.events)){const ED=j.events&&typeof j.events==="object"?j.events:{}; // a key without int, float or string takes the event's setup value, as in Spine
      o.ev=A.events.map(k=>{const d=Object.prototype.hasOwnProperty.call(ED,k.name)&&ED[k.name]||{};return{t:Math.min(3600,Math.max(0,+k.time||0)),name:k.name,i:k.int??d.int,f:k.float??d.float,s:k.string??d.string}});end(o.ev)}
    K.dur=Math.max(K.dur,o.dur);K.anims.push(o)}
  const nb=bones.length,F=()=>new Float64Array(nb),ns=slots.length;
  K.st={lx:F(),ly:F(),lr:F(),lsx:F(),lsy:F(),lshx:F(),lshy:F(),inh:new Uint8Array(nb),ax:F(),ay:F(),ar:F(),asx:F(),asy:F(),ashx:F(),ashy:F(),w:new Float64Array(nb*6),act,
    att:new Array(ns),col:slots.map(()=>[1,1,1,1]),dk:slots.map(s=>s.d?[0,0,0]:null),order:slots.map((_,i)=>i),def:new Array(ns),dbuf:new Array(ns),seq:new Int32Array(ns),
    cm:cons.map(c=>c.kind?c.mix.slice():[c.mix,c.soft]),pw:[],cb:cons.map(c=>c.kind?null:{bend:c.bend,comp:c.comp,str:c.str}),tmp:[0,0,0,0,0,0]};
  return K;
};
// draw order offsets as Spine applies them: slots in rising order, each moved to a free place inside the list; anything else means no change
SPL.offs=function(n,offs){if(offs.some(f=>f[0]==null))return[];offs.sort((a,b)=>a[0]-b[0]);const used=new Uint8Array(n);let last=-1;
  for(const [s,off] of offs){const to=s+off;if(s===last||to<0||to>=n||used[to])return[];used[to]=1;last=s}return offs};
// a Bezier curve between two keys is walked the way Spine does it: ten straight pieces by forward differencing
SPL.bez=function(t,t0,v0,cx1,cy1,cx2,cy2,t1,v1){
  const tx=(t0-cx1*2+cx2)*0.03,ty=(v0-cy1*2+cy2)*0.03,dddx=((cx1-cx2)*3-t0+t1)*0.006,dddy=((cy1-cy2)*3-v0+v1)*0.006;
  let ddx=tx*2+dddx,ddy=ty*2+dddy,dx=(cx1-t0)*0.3+tx+dddx*0.16666667,dy=(cy1-v0)*0.3+ty+dddy*0.16666667,x=t0+dx,y=v0+dy,px=t0,py=v0;
  for(let n=0;n<9;n++){if(x>=t)return x>px?py+(t-px)/(x-px)*(y-py):y;px=x;py=y;dx+=ddx;dy+=ddy;ddx+=dddx;ddy+=dddy;x+=dx;y+=dy}
  return t1>px?py+(t-px)/(t1-px)*(v1-py):v1};
SPL.find=function(keys,t){const n=keys.length;let i=n-1;if(t<keys[i].t){let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(keys[m].t<=t)lo=m;else hi=m}i=lo}return i};
// writes interpolated values into out; returns false when t is before the first key (setup pose stays)
SPL.samp=function(keys,t,out){
  const n=keys.length;if(!n||t<keys[0].t)return false;const i=SPL.find(keys,t),k=keys[i],v=k.v,m=v.length;
  if(i===n-1||k.c==="stepped"){for(let q=0;q<m;q++)out[q]=v[q];return true}
  const k2=keys[i+1],dt=k2.t-k.t,f=dt>0?(t-k.t)/dt:1,c=k.c;
  for(let q=0;q<m;q++){const o=q*4;out[q]=Array.isArray(c)&&c.length>=o+4?SPL.bez(t,k.t,v[q],c[o],c[o+1],c[o+2],c[o+3],k2.t,k2.v[q]):v[q]+(k2.v[q]-v[q])*f}
  return true;
};
// share of the way from key i to key i+1 (deform keys have one curve for all their vertices)
SPL.pct=function(keys,i,t){const k=keys[i],k2=keys[i+1],dt=k2.t-k.t,c=k.c;if(dt<=0)return 1;if(Array.isArray(c)&&c.length>=4)return SPL.bez(t,k.t,0,c[0],c[1],c[2],c[3],k2.t,1);return(t-k.t)/dt};
const SPLD=Math.PI/180;
// world transform of one bone from its applied local values; the parent must be up to date
SPL.upd=function(K,i,x,y,r,sx,sy,shx,shy){
  const st=K.st,w=st.w,o=i*6,p=K.bones[i].p;st.ax[i]=x;st.ay[i]=y;st.ar[i]=r;st.asx[i]=sx;st.asy[i]=sy;st.ashx[i]=shx;st.ashy[i]=shy;
  if(p<0){const rx=(r+shx)*SPLD,ry=(r+90+shy)*SPLD;w[o]=Math.cos(rx)*sx;w[o+1]=Math.cos(ry)*sy;w[o+2]=Math.sin(rx)*sx;w[o+3]=Math.sin(ry)*sy;w[o+4]=x;w[o+5]=y;return}
  const q=p*6;let pa=w[q],pb=w[q+1],pc=w[q+2],pd=w[q+3];w[o+4]=pa*x+pb*y+w[q+4];w[o+5]=pc*x+pd*y+w[q+5];
  switch(st.inh[i]){
    case 0:{const rx=(r+shx)*SPLD,ry=(r+90+shy)*SPLD,la=Math.cos(rx)*sx,lb=Math.cos(ry)*sy,lc=Math.sin(rx)*sx,ld=Math.sin(ry)*sy;
      w[o]=pa*la+pb*lc;w[o+1]=pa*lb+pb*ld;w[o+2]=pc*la+pd*lc;w[o+3]=pc*lb+pd*ld;return}
    case 1:{const rx=(r+shx)*SPLD,ry=(r+90+shy)*SPLD;w[o]=Math.cos(rx)*sx;w[o+1]=Math.cos(ry)*sy;w[o+2]=Math.sin(rx)*sx;w[o+3]=Math.sin(ry)*sy;return}
    case 2:{let s=pa*pa+pc*pc,prx=0;if(s>0.0001){s=Math.abs(pa*pd-pb*pc)/s;pb=pc*s;pd=pa*s;prx=Math.atan2(pc,pa)/SPLD}else{pa=0;pc=0;prx=90-Math.atan2(pd,pb)/SPLD}
      const rx=(r+shx-prx)*SPLD,ry=(r+shy-prx+90)*SPLD,la=Math.cos(rx)*sx,lb=Math.cos(ry)*sy,lc=Math.sin(rx)*sx,ld=Math.sin(ry)*sy;
      w[o]=pa*la-pb*lc;w[o+1]=pa*lb-pb*ld;w[o+2]=pc*la+pd*lc;w[o+3]=pc*lb+pd*ld;return}
    default:{const rr=r*SPLD,cs=Math.cos(rr),sn=Math.sin(rr);let za=pa*cs+pb*sn,zc=pc*cs+pd*sn,s=Math.sqrt(za*za+zc*zc);if(s>0.00001)s=1/s;za*=s;zc*=s;s=Math.sqrt(za*za+zc*zc);
      if(st.inh[i]===3&&pa*pd-pb*pc<0)s=-s;const rz=Math.PI/2+Math.atan2(zc,za),zb=Math.cos(rz)*s,zd=Math.sin(rz)*s,hx=shx*SPLD,hy=(90+shy)*SPLD,la=Math.cos(hx)*sx,lb=Math.cos(hy)*sy,lc=Math.sin(hx)*sx,ld=Math.sin(hy)*sy;
      w[o]=za*la+zb*lc;w[o+1]=za*lb+zb*ld;w[o+2]=zc*la+zd*lc;w[o+3]=zc*lb+zd*ld}}
};
SPL.updLocal=function(K,i){const s=K.st;SPL.upd(K,i,s.lx[i],s.ly[i],s.lr[i],s.lsx[i],s.lsy[i],s.lshx[i],s.lshy[i])};
// again from the applied values, which a constraint may have changed (a bone keeps what its constraint did when its parent moves later)
SPL.updApplied=function(K,i){const s=K.st;SPL.upd(K,i,s.ax[i],s.ay[i],s.ar[i],s.asx[i],s.asy[i],s.ashx[i],s.ashy[i])};
// applied local values back from a world transform a constraint changed
SPL.applied=function(K,i){
  const st=K.st,w=st.w,o=i*6,p=K.bones[i].p,a=w[o],b=w[o+1],c=w[o+2],d=w[o+3];
  if(p<0){st.ax[i]=w[o+4];st.ay[i]=w[o+5];st.ar[i]=Math.atan2(c,a)/SPLD;st.asx[i]=Math.sqrt(a*a+c*c);st.asy[i]=Math.sqrt(b*b+d*d);st.ashx[i]=0;st.ashy[i]=Math.atan2(a*b+c*d,a*d-b*c)/SPLD;return}
  const q=p*6;let pa=w[q],pb=w[q+1],pc=w[q+2],pd=w[q+3],pid=1/(pa*pd-pb*pc),ia=pd*pid,ib=pb*pid,ic=pc*pid,id=pa*pid;const dx=w[o+4]-w[q+4],dy=w[o+5]-w[q+5];
  st.ax[i]=dx*ia-dy*ib;st.ay[i]=dy*id-dx*ic;let ra,rb,rc,rd;const inh=st.inh[i];
  if(inh===1){ra=a;rb=b;rc=c;rd=d}
  else{if(inh===2){const s=Math.abs(pa*pd-pb*pc)/(pa*pa+pc*pc);pb=-pc*s;pd=pa*s;pid=1/(pa*pd-pb*pc);ia=pd*pid;ib=pb*pid}
    else if(inh>=3){const cs=Math.cos(st.lr[i]*SPLD),sn=Math.sin(st.lr[i]*SPLD);pa=pa*cs+pb*sn;pc=pc*cs+pd*sn;let s=Math.sqrt(pa*pa+pc*pc);if(s>0.00001)s=1/s;pa*=s;pc*=s;s=Math.sqrt(pa*pa+pc*pc);
      if(inh===3&&pid<0)s=-s;const r=Math.PI/2+Math.atan2(pc,pa);pb=Math.cos(r)*s;pd=Math.sin(r)*s;pid=1/(pa*pd-pb*pc);ia=pd*pid;ib=pb*pid;ic=pc*pid;id=pa*pid}
    ra=ia*a-ib*c;rb=ia*b-ib*d;rc=id*c-ic*a;rd=id*d-ic*b}
  st.ashx[i]=0;st.asx[i]=Math.sqrt(ra*ra+rc*rc);
  if(st.asx[i]>0.0001){const det=ra*rd-rb*rc;st.asy[i]=det/st.asx[i];st.ashy[i]=-Math.atan2(ra*rb+rc*rd,det)/SPLD;st.ar[i]=Math.atan2(rc,ra)/SPLD}
  else{st.asx[i]=0;st.asy[i]=Math.sqrt(rb*rb+rd*rd);st.ashy[i]=0;st.ar[i]=90-Math.atan2(rd,rb)/SPLD}
};
SPL.ik1=function(K,i,tx0,ty0,comp,str,uni,alpha){
  const st=K.st,w=st.w,B=K.bones[i],o=i*6,q=B.p*6;let pa=w[q],pb=w[q+1],pc=w[q+2],pd=w[q+3],rot=-st.ashx[i]-st.ar[i],tx=0,ty=0;const inh=st.inh[i];
  if(inh===1){tx=tx0-w[o+4];ty=ty0-w[o+5]}
  else{if(inh===2){const s=Math.abs(pa*pd-pb*pc)/Math.max(0.0001,pa*pa+pc*pc);pb=-pc*s;pd=pa*s;rot+=Math.atan2(pc,pa)/SPLD}
    const x=tx0-w[q+4],y=ty0-w[q+5],d=pa*pd-pb*pc;if(Math.abs(d)>0.0001){tx=(x*pd-y*pb)/d-st.ax[i];ty=(y*pa-x*pc)/d-st.ay[i]}}
  rot+=Math.atan2(ty,tx)/SPLD;if(st.asx[i]<0)rot+=180;if(rot>180)rot-=360;else if(rot<-180)rot+=360;
  let sx=st.asx[i],sy=st.asy[i];
  if(comp||str){if(inh>=3){tx=tx0-w[o+4];ty=ty0-w[o+5]}const b=B.len*sx;if(b>0.0001){const dd=tx*tx+ty*ty;if((comp&&dd<b*b)||(str&&dd>b*b)){const s=(Math.sqrt(dd)/b-1)*alpha+1;sx*=s;if(uni)sy*=s}}}
  SPL.upd(K,i,st.ax[i],st.ay[i],st.ar[i]+rot*alpha,sx,sy,st.ashx[i],st.ashy[i]);
};
SPL.ik2=function(K,pi,ci,tX,tY,bend,str,uni,soft,alpha){
  const st=K.st,w=st.w;if(st.inh[pi]!==0||st.inh[ci]!==0)return;
  let px=st.ax[pi],py=st.ay[pi],psx=st.asx[pi],psy=st.asy[pi],sx=psx,sy=psy,csx=st.asx[ci],os1=0,os2=0,s2=1;
  if(psx<0){psx=-psx;os1=180;s2=-1}if(psy<0){psy=-psy;s2=-s2}if(csx<0){csx=-csx;os2=180}
  const po=pi*6;let cx=st.ax[ci],cy=0,cwx,cwy,a=w[po],b=w[po+1],c=w[po+2],d=w[po+3];const u=Math.abs(psx-psy)<=0.0001;
  if(!u||str){cy=0;cwx=a*cx+w[po+4];cwy=c*cx+w[po+5]}else{cy=st.ay[ci];cwx=a*cx+b*cy+w[po+4];cwy=c*cx+d*cy+w[po+5]}
  const qo=K.bones[pi].p*6;a=w[qo];b=w[qo+1];c=w[qo+2];d=w[qo+3];let id=a*d-b*c,x=cwx-w[qo+4],y=cwy-w[qo+5];id=Math.abs(id)<=0.0001?0:1/id;
  const dx=(x*d-y*b)*id-px,dy=(y*a-x*c)*id-py,l1=Math.sqrt(dx*dx+dy*dy);let l2=K.bones[ci].len*csx,a1,a2;
  if(l1<0.0001){SPL.ik1(K,pi,tX,tY,false,str,false,alpha);SPL.upd(K,ci,cx,cy,0,st.asx[ci],st.asy[ci],st.ashx[ci],st.ashy[ci]);return}
  x=tX-w[qo+4];y=tY-w[qo+5];let tx=(x*d-y*b)*id-px,ty=(y*a-x*c)*id-py,dd=tx*tx+ty*ty;
  if(soft!==0){soft*=psx*(csx+1)*0.5;const td=Math.sqrt(dd),sd=td-l1-l2*psx+soft;if(sd>0){let p=Math.min(1,sd/(soft*2))-1;p=(sd-soft*(1-p*p))/td;tx-=p*tx;ty-=p*ty;dd=tx*tx+ty*ty}}
  outer:if(u){l2*=psx;let cos=(dd-l1*l1-l2*l2)/(2*l1*l2);
      if(cos<-1){cos=-1;a2=Math.PI*bend}else if(cos>1){cos=1;a2=0;if(str){a=(Math.sqrt(dd)/(l1+l2)-1)*alpha+1;sx*=a;if(uni)sy*=a}}else a2=Math.acos(cos)*bend;
      a=l1+l2*cos;b=l2*Math.sin(a2);a1=Math.atan2(ty*a-tx*b,tx*a+ty*b)}
    else{a=psx*l2;b=psy*l2;const aa=a*a,bb=b*b,ta=Math.atan2(ty,tx);c=bb*l1*l1+aa*dd-aa*bb;const c1=-2*bb*l1,c2=bb-aa;d=c1*c1-4*c2*c;
      if(d>=0){let q=Math.sqrt(d);if(c1<0)q=-q;q=-(c1+q)*0.5;let r0=q/c2;const r1=c/q,r=Math.abs(r0)<Math.abs(r1)?r0:r1;r0=dd-r*r;if(r0>=0){y=Math.sqrt(r0)*bend;a1=ta-Math.atan2(y,r);a2=Math.atan2(y/psy,(r-l1)/psx);break outer}}
      let minA=Math.PI,minX=l1-a,minD=minX*minX,minY=0,maxA=0,maxX=l1+a,maxD=maxX*maxX,maxY=0;c=-a*l1/(aa-bb);
      if(c>=-1&&c<=1){c=Math.acos(c);x=a*Math.cos(c)+l1;y=b*Math.sin(c);d=x*x+y*y;if(d<minD){minA=c;minD=d;minX=x;minY=y}if(d>maxD){maxA=c;maxD=d;maxX=x;maxY=y}}
      if(dd<=(minD+maxD)*0.5){a1=ta-Math.atan2(minY*bend,minX);a2=minA*bend}else{a1=ta-Math.atan2(maxY*bend,maxX);a2=maxA*bend}}
  const os=Math.atan2(cy,cx)*s2;let rot=st.ar[pi];a1=(a1-os)/SPLD+os1-rot;if(a1>180)a1-=360;else if(a1<-180)a1+=360;
  SPL.upd(K,pi,px,py,rot+a1*alpha,sx,sy,0,0);
  rot=st.ar[ci];a2=((a2+os)/SPLD-st.ashx[ci])*s2+os2-rot;if(a2>180)a2-=360;else if(a2<-180)a2+=360;
  SPL.upd(K,ci,cx,cy,rot+a2*alpha,st.asx[ci],st.asy[ci],st.ashx[ci],st.ashy[ci]);
};
SPL.tfc=function(K,c,m){
  const st=K.st,w=st.w,T=c.t,to=T*6,ta=w[to],tb=w[to+1],tc=w[to+2],td=w[to+3],[mr,mx,my,msx,msy,msh]=m,PI=Math.PI,wrap=r=>r>PI?r-2*PI:r<-PI?r+2*PI:r;
  if(!mr&&!mx&&!my&&!msx&&!msy&&!msh)return;
  if(c.local){for(const i of c.bones){
      if(c.rel){SPL.upd(K,i,st.ax[i]+(st.ax[T]+c.ox)*mx,st.ay[i]+(st.ay[T]+c.oy)*my,st.ar[i]+(st.ar[T]+c.or)*mr,st.asx[i]*((st.asx[T]-1+c.osx)*msx+1),st.asy[i]*((st.asy[T]-1+c.osy)*msy+1),st.ashx[i],st.ashy[i]+(st.ashy[T]+c.oshy)*msh);continue}
      let r=st.ar[i];if(mr)r+=(st.ar[T]-r+c.or)*mr;let x=st.ax[i],y=st.ay[i];x+=(st.ax[T]-x+c.ox)*mx;y+=(st.ay[T]-y+c.oy)*my;
      let sx=st.asx[i],sy=st.asy[i];if(msx&&sx)sx=(sx+(st.asx[T]-sx+c.osx)*msx)/sx;if(msy&&sy)sy=(sy+(st.asy[T]-sy+c.osy)*msy)/sy;
      let shy=st.ashy[i];if(msh)shy+=(st.ashy[T]-shy+c.oshy)*msh;SPL.upd(K,i,x,y,r,sx,sy,st.ashx[i],shy)}return}
  const refl=ta*td-tb*tc>0?SPLD:-SPLD,orr=c.or*refl,osh=c.oshy*refl,tx=ta*c.ox+tb*c.oy+w[to+4],ty=tc*c.ox+td*c.oy+w[to+5];
  for(const i of c.bones){const o=i*6;
    if(mr){const a=w[o],b=w[o+1],cc=w[o+2],d=w[o+3],r=wrap(c.rel?Math.atan2(tc,ta)+orr:Math.atan2(tc,ta)-Math.atan2(cc,a)+orr)*mr,cs=Math.cos(r),sn=Math.sin(r);
      w[o]=cs*a-sn*cc;w[o+1]=cs*b-sn*d;w[o+2]=sn*a+cs*cc;w[o+3]=sn*b+cs*d}
    if(mx||my){if(c.rel){w[o+4]+=tx*mx;w[o+5]+=ty*my}else{w[o+4]+=(tx-w[o+4])*mx;w[o+5]+=(ty-w[o+5])*my}}
    if(msx){let s;if(c.rel)s=(Math.sqrt(ta*ta+tc*tc)-1+c.osx)*msx+1;else{s=Math.sqrt(w[o]*w[o]+w[o+2]*w[o+2]);if(s)s=(s+(Math.sqrt(ta*ta+tc*tc)-s+c.osx)*msx)/s}w[o]*=s;w[o+2]*=s}
    if(msy){let s;if(c.rel)s=(Math.sqrt(tb*tb+td*td)-1+c.osy)*msy+1;else{s=Math.sqrt(w[o+1]*w[o+1]+w[o+3]*w[o+3]);if(s)s=(s+(Math.sqrt(tb*tb+td*td)-s+c.osy)*msy)/s}w[o+1]*=s;w[o+3]*=s}
    if(msh>0){const b=w[o+1],d=w[o+3],by=Math.atan2(d,b);let r;
      if(c.rel)r=by+(wrap(Math.atan2(td,tb)-Math.atan2(tc,ta))-PI/2+osh)*msh;else r=by+(wrap(Math.atan2(td,tb)-Math.atan2(tc,ta)-(by-Math.atan2(w[o+2],w[o])))+osh)*msh;
      const s=Math.sqrt(b*b+d*d);w[o+1]=Math.cos(r)*s;w[o+3]=Math.sin(r)*s}
    SPL.applied(K,i)}
};
// path constraint: bones are spaced along the cubic Bezier path a slot shows and turned to follow it
SPL.pathc=function(K,c,m){
  const st=K.st,w=st.w,an=st.att[c.ts],a=an&&K.atts[c.ts][an];if(!a||a.type!=="path")return;const [mr,mx,my]=m;if(!mr&&!mx&&!my)return;
  const B=K.bones,bs=c.bones,nb=bs.length,tan=c.rm===0,scl=c.rm===2,ns=tan?nb:nb+1;
  const sp=c._sp&&c._sp.length===ns?c._sp:(c._sp=new Float64Array(ns)),ln=c._ln||(c._ln=new Float64Array(nb)),spacing=m[4];sp[0]=0;
  const boneLen=i=>{const o=bs[i]*6,L=B[bs[i]].len,x=L*w[o],y=L*w[o+2];return Math.sqrt(x*x+y*y)};
  if(c.sp===2){if(scl)for(let i=0;i<ns-1;i++)ln[i]=boneLen(i);for(let i=1;i<ns;i++)sp[i]=spacing}
  else if(c.sp===3){let sum=0;for(let i=0;i<ns-1;i++){const L=B[bs[i]].len;if(L<0.00001){if(scl)ln[i]=0;sp[i+1]=spacing}else{const l=boneLen(i);if(scl)ln[i]=l;sp[i+1]=l;sum+=l}}
    if(sum>0){sum=ns/sum*spacing;for(let i=1;i<ns;i++)sp[i]*=sum}}
  else for(let i=0;i<ns-1;i++){const L=B[bs[i]].len;if(L<0.00001){if(scl)ln[i]=0;sp[i+1]=spacing}else{const l=boneLen(i);if(scl)ln[i]=l;sp[i+1]=(c.sp===0?L+spacing:spacing)*l/L}}
  const out=SPL.pathPos(K,c,a,sp,ns,tan,m[3]);
  let bx=out[0],by=out[1],off=c.or,tip=false;
  if(!off)tip=c.rm===1;else{const o=K.slots[c.ts].b*6;off*=w[o]*w[o+3]-w[o+1]*w[o+2]>0?SPLD:-SPLD}
  for(let i=0,p=3;i<nb;i++,p+=3){const o=bs[i]*6;w[o+4]+=(bx-w[o+4])*mx;w[o+5]+=(by-w[o+5])*my;
    const x=out[p],y=out[p+1],dx=x-bx,dy=y-by;
    if(scl&&ln[i]){const s=(Math.sqrt(dx*dx+dy*dy)/ln[i]-1)*mr+1;w[o]*=s;w[o+2]*=s}
    bx=x;by=y;
    if(mr>0){const A=w[o],Bb=w[o+1],C=w[o+2],D=w[o+3];let r=tan?out[p-1]:sp[i+1]===0?out[p+2]:Math.atan2(dy,dx);r-=Math.atan2(C,A);
      if(tip){const cs=Math.cos(r),sn=Math.sin(r),L=B[bs[i]].len;bx+=(L*(cs*A-sn*C)-dx)*mr;by+=(L*(sn*A+cs*C)-dy)*mr}else r+=off;
      if(r>Math.PI)r-=2*Math.PI;else if(r<-Math.PI)r+=2*Math.PI;r*=mr;const cs=Math.cos(r),sn=Math.sin(r);
      w[o]=cs*A-sn*C;w[o+1]=cs*Bb-sn*D;w[o+2]=sn*A+cs*C;w[o+3]=sn*Bb+cs*D}
    SPL.applied(K,bs[i])}
};
// positions (x, y, angle per bone) along the path; Bezier lengths are measured by forward differencing like in Spine
SPL.pathPos=function(K,c,a,sp,ns,tan,position){
  const out=c._out&&c._out.length===ns*3+2?c._out:(c._out=new Float64Array(ns*3+2)),P=SPL.verts(K,c.ts,K.st),L=a.nv*2,closed=a.closed;
  const pt=(o,q,x1,y1,cx1,cy1,cx2,cy2,x2,y2,tg)=>{
    if(q===0||isNaN(q)){out[o]=x1;out[o+1]=y1;out[o+2]=Math.atan2(cy1-y1,cx1-x1);return}
    const tt=q*q,ttt=tt*q,u=1-q,uu=u*u,uuu=uu*u,ut=u*q,ut3=ut*3,uut3=u*ut3,utt3=ut3*q,x=x1*uuu+cx1*uut3+cx2*utt3+x2*ttt,y=y1*uuu+cy1*uut3+cy2*utt3+y2*ttt;out[o]=x;out[o+1]=y;
    if(tg)out[o+2]=q<0.001?Math.atan2(cy1-y1,cx1-x1):Math.atan2(y-(y1*uu+cy1*ut*2+cy2*tt),x-(x1*uu+cx1*ut*2+cx2*tt))};
  const before=(q,W,i,o)=>{const x1=W[i],y1=W[i+1],r=Math.atan2(W[i+3]-y1,W[i+2]-x1);out[o]=x1+q*Math.cos(r);out[o+1]=y1+q*Math.sin(r);out[o+2]=r};
  const after=(q,W,i,o)=>{const x1=W[i+2],y1=W[i+3],r=Math.atan2(y1-W[i+1],x1-W[i]);out[o]=x1+q*Math.cos(r);out[o+1]=y1+q*Math.sin(r);out[o+2]=r};
  const mult=len=>c.sp===2?len:c.sp===3?len/ns:1;
  if(!a.cs){const cc=L/6-(closed?1:2),len=a.len[cc],mu=mult(len),W=c._w8||(c._w8=new Float64Array(8)),cp=(s0,o,n)=>{for(let q=0;q<n;q++)W[o+q]=P[s0+q]};
    if(c.pos)position*=len;let prev=-1;
    for(let i=0,o=0,cv=0;i<ns;i++,o+=3){const space=sp[i]*mu;position+=space;let q=position;
      if(closed){q%=len;if(q<0)q+=len;cv=0}
      else if(q<0){if(prev!==-2){prev=-2;cp(2,0,4)}before(q,W,0,o);continue}
      else if(q>len){if(prev!==-3){prev=-3;cp(L-6,0,4)}after(q-len,W,0,o);continue}
      for(;;cv++){const l=a.len[cv];if(q>l)continue;q=cv===0?q/l:(q-a.len[cv-1])/(l-a.len[cv-1]);break}
      if(cv!==prev){prev=cv;if(closed&&cv===cc){cp(L-4,0,4);cp(0,4,4)}else cp(cv*6+2,0,8)}
      pt(o,q,W[0],W[1],W[2],W[3],W[4],W[5],W[6],W[7],tan||(i>0&&space===0))}
    return out}
  // constant speed: lengths of the curves of the path as it is posed now
  let vl,cc;const W=c._w&&c._w.length>=L+2?c._w:(c._w=new Float64Array(L+2));
  if(closed){vl=L+2;cc=L/6;for(let q=2;q<L;q++)W[q-2]=P[q];W[L-2]=P[0];W[L-1]=P[1];W[L]=W[0];W[L+1]=W[1]}
  else{cc=L/6-1;vl=L-4;for(let q=0;q<vl;q++)W[q]=P[q+2]}
  const cu=c._cu&&c._cu.length>=cc?c._cu:(c._cu=new Float64Array(cc)),seg=c._seg||(c._seg=new Float64Array(10));let len=0,x1=W[0],y1=W[1],cx1,cy1,cx2,cy2,x2,y2,tx,ty,dddx,dddy,ddx,ddy,dx,dy;
  for(let i=0,k=2;i<cc;i++,k+=6){cx1=W[k];cy1=W[k+1];cx2=W[k+2];cy2=W[k+3];x2=W[k+4];y2=W[k+5];
    tx=(x1-cx1*2+cx2)*0.1875;ty=(y1-cy1*2+cy2)*0.1875;dddx=((cx1-cx2)*3-x1+x2)*0.09375;dddy=((cy1-cy2)*3-y1+y2)*0.09375;ddx=tx*2+dddx;ddy=ty*2+dddy;
    dx=(cx1-x1)*0.75+tx+dddx*0.16666667;dy=(cy1-y1)*0.75+ty+dddy*0.16666667;len+=Math.sqrt(dx*dx+dy*dy);dx+=ddx;dy+=ddy;ddx+=dddx;ddy+=dddy;len+=Math.sqrt(dx*dx+dy*dy);
    dx+=ddx;dy+=ddy;len+=Math.sqrt(dx*dx+dy*dy);dx+=ddx+dddx;dy+=ddy+dddy;len+=Math.sqrt(dx*dx+dy*dy);cu[i]=len;x1=x2;y1=y2}
  if(c.pos)position*=len;const mu=mult(len);let prev=-1,cl=0;
  for(let i=0,o=0,cv=0,sg=0;i<ns;i++,o+=3){const space=sp[i]*mu;position+=space;let q=position;
    if(closed){q%=len;if(q<0)q+=len;cv=0}
    else if(q<0){before(q,W,0,o);continue}
    else if(q>len){after(q-len,W,vl-4,o);continue}
    for(;;cv++){const l=cu[cv];if(q>l)continue;q=cv===0?q/l:(q-cu[cv-1])/(l-cu[cv-1]);break}
    if(cv!==prev){prev=cv;const k=cv*6;x1=W[k];y1=W[k+1];cx1=W[k+2];cy1=W[k+3];cx2=W[k+4];cy2=W[k+5];x2=W[k+6];y2=W[k+7];
      tx=(x1-cx1*2+cx2)*0.03;ty=(y1-cy1*2+cy2)*0.03;dddx=((cx1-cx2)*3-x1+x2)*0.006;dddy=((cy1-cy2)*3-y1+y2)*0.006;ddx=tx*2+dddx;ddy=ty*2+dddy;
      dx=(cx1-x1)*0.3+tx+dddx*0.16666667;dy=(cy1-y1)*0.3+ty+dddy*0.16666667;cl=Math.sqrt(dx*dx+dy*dy);seg[0]=cl;
      for(let n=1;n<8;n++){dx+=ddx;dy+=ddy;ddx+=dddx;ddy+=dddy;cl+=Math.sqrt(dx*dx+dy*dy);seg[n]=cl}
      dx+=ddx;dy+=ddy;cl+=Math.sqrt(dx*dx+dy*dy);seg[8]=cl;dx+=ddx+dddx;dy+=ddy+dddy;cl+=Math.sqrt(dx*dx+dy*dy);seg[9]=cl;sg=0}
    q*=cl;for(;;sg++){const l=seg[sg];if(q>l)continue;q=sg===0?q/l:sg+(q-seg[sg-1])/(l-seg[sg-1]);break}
    pt(o,q*0.1,x1,y1,cx1,cy1,cx2,cy2,x2,y2,tan||(i>0&&space===0))}
  return out;
};
SPL.pose0=function(K,t){
  const B=K.bones,S=K.slots,st=K.st,nb=B.length,tmp=st.tmp,cons=K.cons;
  for(let i=0;i<nb;i++){const b=B[i];st.lx[i]=b.x;st.ly[i]=b.y;st.lr[i]=b.r;st.lsx[i]=b.sx;st.lsy[i]=b.sy;st.lshx[i]=b.shx;st.lshy[i]=b.shy;st.inh[i]=b.inh}
  for(let i=0;i<S.length;i++){st.att[i]=S[i].att;const c=S[i].c,d=st.col[i];d[0]=c[0];d[1]=c[1];d[2]=c[2];d[3]=c[3];if(S[i].d){const z=st.dk[i];z[0]=S[i].d[0];z[1]=S[i].d[1];z[2]=S[i].d[2]}st.order[i]=i;st.def[i]=null;st.seq[i]=-1}
  for(let k=0;k<cons.length;k++){const c=cons[k],m=st.cm[k];if(c.kind){for(let q=0;q<m.length;q++)m[q]=c.mix[q]}else{m[0]=c.mix;m[1]=c.soft;const b=st.cb[k];b.bend=c.bend;b.comp=c.comp;b.str=c.str}}
  const solo=K.ov&&K.ov.solo;for(const A of K.anims){const oa=K.ov&&K.ov.an&&K.ov.an[A.name];if(solo?A.name!==solo:(oa&&oa.off))continue;const tt=oa?Math.max(0,t-(oa.sh||0))*(oa.sp||1):t,ta=A.dur<=0?0:(A.loop||solo)?tt%A.dur:Math.min(tt,A.dur);
    for(const e of A.bones){const i=e.i,b=B[i];
      for(const tl of e.tl){if(!SPL.samp(tl.keys,ta,tmp))continue;
        switch(tl.k){case 0:st.lr[i]=b.r+tmp[0];break;case 1:st.lx[i]=b.x+tmp[0];st.ly[i]=b.y+tmp[1];break;case 2:st.lx[i]=b.x+tmp[0];break;case 3:st.ly[i]=b.y+tmp[0];break;
          case 4:st.lsx[i]=b.sx*tmp[0];st.lsy[i]=b.sy*tmp[1];break;case 5:st.lsx[i]=b.sx*tmp[0];break;case 6:st.lsy[i]=b.sy*tmp[0];break;
          case 7:st.lshx[i]=b.shx+tmp[0];st.lshy[i]=b.shy+tmp[1];break;case 8:st.lshx[i]=b.shx+tmp[0];break;case 9:st.lshy[i]=b.shy+tmp[0];break;case 10:st.inh[i]=tmp[0]}}}
    for(const e of A.slots){const i=e.i;
      if(e.at&&ta>=e.at[0].t)st.att[i]=e.at[SPL.find(e.at,ta)].n;
      if(e.co)SPL.samp(e.co,ta,st.col[i]);
      if(e.c3&&SPL.samp(e.c3,ta,tmp)){st.col[i][0]=tmp[0];st.col[i][1]=tmp[1];st.col[i][2]=tmp[2]}
      if(e.al&&SPL.samp(e.al,ta,tmp))st.col[i][3]=tmp[0];
      if(e.dk)SPL.samp(e.dk,ta,st.dk[i])}
    for(const e of A.ik){if(!SPL.samp(e.keys,ta,tmp))continue;const m=st.cm[e.c],k=e.keys[SPL.find(e.keys,ta)],b=st.cb[e.c];m[0]=tmp[0];m[1]=tmp[1];b.bend=k.bend;b.comp=k.comp;b.str=k.str}
    for(const e of A.tf){if(!SPL.samp(e.keys,ta,tmp))continue;const m=st.cm[e.c];for(let q=0;q<6;q++)m[q]=tmp[q]}
    for(const e of A.ph){if(!SPL.samp(e.keys,ta,tmp))continue;const v=e.q===3?1/tmp[0]:tmp[0];
      if(e.c<0){for(let k=0;k<cons.length;k++)if(cons[k].kind===3&&cons[k].glob[e.q]&&K.cact[k])st.cm[k][e.q]=v}else st.cm[e.c][e.q]=v}
    for(const e of A.pc){if(!SPL.samp(e.keys,ta,tmp))continue;const m=st.cm[e.c];if(e.k===2){m[0]=tmp[0];m[1]=tmp[1];m[2]=tmp[2]}else m[3+e.k]=tmp[0]}
    // deform keys apply only while the slot shows that attachment (or a linked mesh that follows it)
    for(const e of A.deform){const an=st.att[e.i],a=an&&K.atts[e.i][an];if(!a||(a.type!=="mesh"&&a.type!=="path"&&a.type!=="clipping")||a.def!==e.an||a.dsk!==e.sk)continue;const keys=e.keys;if(ta<keys[0].t)continue;
      const n=a.wt?SPL.wlen(a):a.v.length;let d=st.dbuf[e.i];if(!d||d.length<n)d=st.dbuf[e.i]=new Float64Array(n);d.fill(0,0,n);const i=SPL.find(keys,ta),k=keys[i];
      if(i===keys.length-1||k.c==="stepped"){for(let q=0;q<k.v.length&&k.off+q<n;q++)d[k.off+q]=k.v[q]}
      else{const k2=keys[i+1],f=SPL.pct(keys,i,ta);for(let q=0;q<k.v.length&&k.off+q<n;q++)d[k.off+q]=k.v[q]*(1-f);for(let q=0;q<k2.v.length&&k2.off+q<n;q++)d[k2.off+q]+=k2.v[q]*f}
      st.def[e.i]=d}
    for(const e of A.seq){const an=st.att[e.i],a=an&&K.atts[e.i][an];if(!a||!a.seq||a.def!==e.an||a.dsk!==e.sk)continue;const keys=e.keys;if(ta<keys[0].t)continue;
      const i=SPL.find(keys,ta),k=keys[i],n=a.seq.n;let idx=k.idx;
      if(k.m){if(k.dl>0)idx+=((ta-k.t)/k.dl+0.00001)|0;switch(k.m){case 1:idx=Math.min(n-1,idx);break;case 2:idx%=n;break;case 3:{const m=n*2-2;idx=m?idx%m:0;if(idx>=n)idx=m-idx;break}
        case 4:idx=Math.max(n-1-idx,0);break;case 5:idx=n-1-(idx%n);break;case 6:{const m=n*2-2;idx=m?(idx+n-1)%m:0;if(idx>=n)idx=m-idx}}}
      st.seq[e.i]=idx}
    if(A.order&&ta>=A.order[0].t){const offs=A.order[SPL.find(A.order,ta)].offs,n=S.length;
      if(offs.length){const ord=new Array(n).fill(-1),un=[];let oi=0,ui=0;
        for(const [slot,off] of offs){while(oi!==slot)un[ui++]=oi++;ord[oi+off]=oi++}
        while(oi<n)un[ui++]=oi++;for(let i=n-1;i>=0;i--)if(ord[i]===-1)ord[i]=un[--ui];
        for(let i=0;i<n;i++)st.order[i]=ord[i]}}}
  if(K.el)for(let i=0;i<S.length;i++){const o=K.el[i];if(!o)continue;const d=st.col[i];if(o.c){d[0]=o.c[0];d[1]=o.c[1];d[2]=o.c[2]}d[3]*=o.a}
  if(K.ov&&K.ov.sl)for(let i=0;i<S.length;i++){const o=K.ov.sl[i];if(!o)continue;if(o.hide)st.att[i]=null;const d=st.col[i];if(o.c){d[0]*=o.c[0];d[1]*=o.c[1];d[2]*=o.c[2]}if(o.a!=null)d[3]*=o.a}
  const act=K.act;for(let i=0;i<nb;i++)if(act[i])SPL.updLocal(K,i);
  // constraints in their order; bones under the constrained ones are worked out again
  for(let k=0;k<cons.length;k++){if(!K.cact[k])continue;const c=cons[k],m=st.cm[k],w=st.w,to=c.t*6;
    if(c.kind===3)SPL.phys(K,K.ph[k],c,m);else if(c.kind===2)SPL.pathc(K,c,m);else if(c.kind)SPL.tfc(K,c,m);
    else{if(!m[0])continue;const b=st.cb[k];if(c.bones.length===1)SPL.ik1(K,c.bones[0],w[to+4],w[to+5],b.comp,b.str,c.uni,m[0]);else SPL.ik2(K,c.bones[0],c.bones[1],w[to+4],w[to+5],b.bend,b.str,c.uni,m[1],m[0])}
    for(const i of c.re)if(act[i])SPL.updApplied(K,i)}
  return st;
};
/* ---------- physics ---------- */
SPL.PHK={inertia:0,strength:1,damping:2,mass:3,wind:4,gravity:5,mix:6};
// spring state of one physics constraint: last bone positions, offsets and velocities, time not yet simulated
SPL.phNew=()=>({rs:1,rem:0,last:0,ux:0,uy:0,cx:0,cy:0,tx:0,ty:0,xo:0,xv:0,yo:0,yv:0,ro:0,rv:0,so:0,sv:0});
SPL.phReset=(s,time)=>{s.rem=0;s.last=time;s.rs=1;s.xo=s.xv=s.yo=s.yv=s.ro=s.rv=s.so=s.sv=0};
// one update of a physics constraint, the way Spine 4.2 does it with Physics.update; K._pht is the skeleton time
SPL.phys=function(K,s,c,m){
  const mix=m[6];if(!mix)return;const st=K.st,w=st.w,i=c.bones[0],o=i*6,L=K.bones[i].len,X=c.x>0,Y=c.y>0,RS=c.rot>0||c.shx>0,SX=c.scx>0,time=K._pht||0;
  const delta=Math.max(time-s.last,0);s.rem+=delta;s.last=time;const bx=w[o+4],by=w[o+5];
  if(s.rs){s.rs=0;s.ux=bx;s.uy=by}
  else{let a=s.rem,d=-1;const ine=m[0],t=c.step,f=K.ref,q=c.limit*delta;
    if(X||Y){if(X){const u=(s.ux-bx)*ine;s.xo+=u>q?q:u<-q?-q:u;s.ux=bx}if(Y){const u=(s.uy-by)*ine;s.yo+=u>q?q:u<-q?-q:u;s.uy=by}
      if(a>=t){d=Math.pow(m[2],60*t);const ms=m[3]*t,e=m[1],wd=m[4]*f,g=m[5]*f;
        do{if(X){s.xv+=(wd-s.xo*e)*ms;s.xo+=s.xv*t;s.xv*=d}if(Y){s.yv-=(g+s.yo*e)*ms;s.yo+=s.yv*t;s.yv*=d}a-=t}while(a>=t)}
      if(X)w[o+4]+=s.xo*mix*c.x;if(Y)w[o+5]+=s.yo*mix*c.y}
    if(RS||SX){const ca=Math.atan2(w[o+2],w[o]);let cs=0,sn=0,mr=0,dx=s.cx-w[o+4],dy=s.cy-w[o+5];dx=dx>q?q:dx<-q?-q:dx;dy=dy>q?q:dy<-q?-q:dy;
      if(RS){mr=(c.rot+c.shx)*mix;let r=Math.atan2(dy+s.ty,dx+s.tx)-ca-s.ro*mr;s.ro+=(r-Math.ceil(r/(2*Math.PI)-0.5)*2*Math.PI)*ine;r=s.ro*mr+ca;cs=Math.cos(r);sn=Math.sin(r);
        if(SX){r=L*Math.sqrt(w[o]*w[o]+w[o+2]*w[o+2]);if(r>0)s.so+=(dx*cs+dy*sn)*ine/r}}
      else{cs=Math.cos(ca);sn=Math.sin(ca);const r=L*Math.sqrt(w[o]*w[o]+w[o+2]*w[o+2]);if(r>0)s.so+=(dx*cs+dy*sn)*ine/r}
      a=s.rem;if(a>=t){if(d===-1)d=Math.pow(m[2],60*t);const ms=m[3]*t,e=m[1],wd=m[4],g=m[5],h=L/f;
        for(;;){a-=t;if(SX){s.sv+=(wd*cs-g*sn-s.so*e)*ms;s.so+=s.sv*t;s.sv*=d}
          if(RS){s.rv-=((wd*sn+g*cs)*h+s.ro*e)*ms;s.ro+=s.rv*t;s.rv*=d;if(a<t)break;const r=s.ro*mr+ca;cs=Math.cos(r);sn=Math.sin(r)}else if(a<t)break}}}
    s.rem=a}
  s.cx=w[o+4];s.cy=w[o+5];
  if(RS){let r0=s.ro*mix,sn,cs,a;
    if(c.shx>0){let r=0;if(c.rot>0){r=r0*c.rot;sn=Math.sin(r);cs=Math.cos(r);a=w[o+1];w[o+1]=cs*a-sn*w[o+3];w[o+3]=sn*a+cs*w[o+3]}
      r+=r0*c.shx;sn=Math.sin(r);cs=Math.cos(r);a=w[o];w[o]=cs*a-sn*w[o+2];w[o+2]=sn*a+cs*w[o+2]}
    else{r0*=c.rot;sn=Math.sin(r0);cs=Math.cos(r0);a=w[o];w[o]=cs*a-sn*w[o+2];w[o+2]=sn*a+cs*w[o+2];a=w[o+1];w[o+1]=cs*a-sn*w[o+3];w[o+3]=sn*a+cs*w[o+3]}}
  if(SX){const k=1+s.so*mix*c.scx;w[o]*=k;w[o+2]*=k}
  s.tx=L*w[o];s.ty=L*w[o+2];SPL.applied(K,i)};
// reset keys of one animation passed between animation times last and now (Spine's PhysicsConstraintResetTimeline)
SPL.phFire=function(r,last,now){if(last>now){if(SPL.phFire(r,last,Infinity))return true;last=-1}else if(last>=r[r.length-1])return false;
  if(now<r[0])return false;if(last<r[0])return true;let i=r.length-1;for(let k=1;k<r.length;k++)if(r[k]>last){i=k-1;break}return i+1<r.length&&now>=r[i+1]};
// animation time of A at skeleton time t, as SPL.pose0 works it out
SPL.animT=function(K,A,t){const solo=K.ov&&K.ov.solo,oa=K.ov&&K.ov.an&&K.ov.an[A.name];if(solo?A.name!==solo:(oa&&oa.off))return null;
  const tt=oa?Math.max(0,t-(oa.sh||0))*(oa.sp||1):t;return A.dur<=0?0:(A.loop||solo)?tt%A.dur:Math.min(tt,A.dur)};
// one step of the simulation at skeleton time T: reset keys passed since the last step, then the pose with physics
SPL.phStep=function(K,T){const P=K.ph,cons=K.cons,first=K.phT==null;
  for(const A of K.anims){if(!A.phr.length)continue;const now=SPL.animT(K,A,T);if(now==null)continue;const last=first?-1:SPL.animT(K,A,K.phT);
    for(const e of A.phr){if(!SPL.phFire(e.r,last,now))continue;for(let k=0;k<cons.length;k++)if(P[k]&&K.cact[k]&&(e.c<0||e.c===k))SPL.phReset(P[k],T)}}
  K._pht=T;K.phT=T;SPL.pose0(K,T)};
SPL.PHH=1/60;
// The pose at time t. With physics the springs are simulated from the start in steps of 1/60 s, so a moment looks the same
// however the preview or the export got there; steps already done are kept, and a scrub back starts the simulation over.
SPL.pose=function(K,t){if(!K.ph)return SPL.pose0(K,t);
  const h=SPL.PHH,gc=Math.ceil(t/h-1e-6)-1,sig=K.skin+"|"+(K.ov?JSON.stringify(K.ov):"");
  if(K.phG==null||K.phG>gc||K.phSig!==sig||gc-K.phG>36000){K.phSig=sig;K.phG=-1;K.phT=null;K.ph.forEach(s=>{if(s){Object.assign(s,SPL.phNew())}})}
  while(K.phG<gc){K.phG++;SPL.phStep(K,K.phG*h)}
  const keep=K.ph.map(s=>s&&Object.assign({},s)),pt=K.phT;SPL.phStep(K,Math.max(0,t));K.ph.forEach((s,k)=>{if(s)Object.assign(s,keep[k])});K.phT=pt;return K.st};
// length of the vertex list of a weighted mesh (two numbers per bone influence), cached on the attachment
SPL.wlen=function(a){if(a._wl!=null)return a._wl;let n=0;for(let k=0;k<a.v.length;){const c=a.v[k];n+=c*2;k+=1+c*4}return a._wl=n};
// world (skeleton space) vertices of what slot i shows now: a region as 4 corners (bottom-left, top-left, top-right, bottom-right), a mesh or clipping polygon per vertex
SPL.verts=function(K,i,st,shrink){
  st=st||K.st;const an=st.att[i],a=an&&K.atts[i][an];if(!a)return null;const w=st.w,o=K.slots[i].b*6,wa=w[o],wb=w[o+1],wc=w[o+2],wd=w[o+3],wx=w[o+4],wy=w[o+5];
  if(a.type==="region"){const P=a._p||(a._p=new Float64Array(8)),k=shrink||1,hw=a.w*a.sx/2*k,hh=a.h*a.sy/2*k,cs=Math.cos(a.r),sn=Math.sin(a.r),C=[-hw,-hh,-hw,hh,hw,hh,hw,-hh];
    for(let q=0;q<8;q+=2){const lx=a.x+C[q]*cs-C[q+1]*sn,ly=a.y+C[q]*sn+C[q+1]*cs;P[q]=wa*lx+wb*ly+wx;P[q+1]=wc*lx+wd*ly+wy}return P}
  const v=a.v,n=a.nv,P=a._p&&a._p.length===n*2?a._p:(a._p=new Float64Array(n*2)),d=a.type==="mesh"||a.type==="path"||a.type==="clipping"?st.def[i]:null; // any vertex attachment follows its deform keys, an animated mask too
  if(!a.wt){for(let q=0;q<n;q++){const lx=v[q*2]+(d?d[q*2]:0),ly=v[q*2+1]+(d?d[q*2+1]:0);P[q*2]=wa*lx+wb*ly+wx;P[q*2+1]=wc*lx+wd*ly+wy}return P}
  let k=0,f=0;for(let q=0;q<n;q++){const c=v[k++];let X=0,Y=0;for(let e=0;e<c;e++,k+=4,f+=2){const bo=v[k]*6,lx=v[k+1]+(d?d[f]:0),ly=v[k+2]+(d?d[f+1]:0),wt=v[k+3];
      X+=(w[bo]*lx+w[bo+1]*ly+w[bo+4])*wt;Y+=(w[bo+2]*lx+w[bo+3]*ly+w[bo+5])*wt}P[q*2]=X;P[q*2+1]=Y}
  return P;
};
// picture of the attachment now: for an image sequence the current frame (falling back to the plain path)
SPL.pic=function(K,i,a,st){if(!a.seq)return a.path;const n=a.seq.n,s=st.seq[i];let idx=s<0?a.seq.setup:s;idx=Math.max(0,Math.min(n-1,idx));const p=K.seqPath(a,idx);return K.img[p]?p:a.path};
// tinted copies of images are cached, keyed by a 5-bit-per-channel colour
SPL.tinted=function(K,path,img,r,g,b,dk){
  if(dk)return SPL.tinted2(K,path,img,r,g,b,dk);
  const qr=Math.round(r*31),qg=Math.round(g*31),qb=Math.round(b*31);if(qr===31&&qg===31&&qb===31)return img;
  const key=path+"|"+(qr<<10|qg<<5|qb);let c=K.tint.get(key);if(c)return c;
  if(K.tint.size>700||K.tintPx>48e6){K.tint.clear();K.tintPx=0}
  c=document.createElement("canvas");c.width=img.naturalWidth||img.width;c.height=img.naturalHeight||img.height;const x=c.getContext("2d");
  x.drawImage(img,0,0);x.globalCompositeOperation="multiply";x.fillStyle="rgb("+Math.round(qr/31*255)+","+Math.round(qg/31*255)+","+Math.round(qb/31*255)+")";x.fillRect(0,0,c.width,c.height);
  x.globalCompositeOperation="destination-in";x.drawImage(img,0,0);K.tint.set(key,c);K.tintPx+=c.width*c.height;return c;
};
// two-colour tint as Spine draws it: colour = picture × light + (1 − picture) × dark, alpha untouched (keyed by 5 bits a channel)
SPL.tinted2=function(K,path,img,r,g,b,dk){
  const q=v=>Math.max(0,Math.min(31,Math.round(v*31))),L=[q(r),q(g),q(b)],D=[q(dk[0]),q(dk[1]),q(dk[2])];if(!D[0]&&!D[1]&&!D[2])return SPL.tinted(K,path,img,r,g,b);
  const key=path+"|2|"+L.join(",")+"|"+D.join(",");let c=K.tint.get(key);if(c)return c;
  if(K.tint.size>700||K.tintPx>48e6){K.tint.clear();K.tintPx=0}
  c=document.createElement("canvas");c.width=img.naturalWidth||img.width;c.height=img.naturalHeight||img.height;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(img,0,0);
  try{const id=x.getImageData(0,0,c.width,c.height),p=id.data,l=L.map(v=>v/31),d=D.map(v=>v/31*255);
    for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;for(let k=0;k<3;k++){const t=p[i+k];p[i+k]=t*l[k]+(255-t)/255*d[k]}}x.putImageData(id,0,0)}catch(e){return SPL.tinted(K,path,img,r,g,b)}
  K.tint.set(key,c);K.tintPx+=c.width*c.height;return c;
};
SPL.BLEND={additive:"lighter",screen:"screen",multiply:"multiply",normal:"source-over"};
// M maps skeleton space (y up) to canvas pixels: [a,b,c,d,e,f] as in setTransform
SPL.draw=function(ctx,K,t,M,alpha,insert){
  const st=SPL.pose(K,t),w=st.w,S=K.slots,ga=alpha??1;let clipEnd=-1;
  for(let oi=0;oi<S.length;oi++){const i=st.order[oi];
    if(insert&&insert.index===i){
      ctx.save();ctx.setTransform(...M);ctx.scale(1,-1);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
      ctx.drawImage(insert.img,-insert.w/2,-insert.h/2,insert.w,insert.h);ctx.restore();
    }
    draw:{if(!st.act[S[i].b])break draw;const an=st.att[i];if(!an)break draw;const a=K.atts[i][an];if(!a)break draw;
      if(a.type==="clipping"){if(clipEnd>=0)break draw;const P=SPL.verts(K,i,st);ctx.save();ctx.setTransform(M[0],M[1],M[2],M[3],M[4],M[5]);ctx.beginPath();
        for(let q=0;q<P.length;q+=2)q?ctx.lineTo(P[q],P[q+1]):ctx.moveTo(P[q],P[q+1]);ctx.closePath();ctx.clip();clipEnd=a.end;break draw}
      if(a.type==="path")break draw;
      const path=SPL.pic(K,i,a,st),img=K.img[path];if(!img)break draw;
      const c=st.col[i],al=c[3]*a.c[3]*ga;if(al<=0.004)break draw;const src=SPL.tinted(K,path,img,c[0]*a.c[0],c[1]*a.c[1],c[2]*a.c[2],st.dk[i]),o=S[i].b*6;
      ctx.globalAlpha=al>1?1:al;ctx.globalCompositeOperation=SPL.BLEND[S[i].blend]||"source-over";
      if(a.type==="region"){ctx.setTransform(M[0],M[1],M[2],M[3],M[4],M[5]);ctx.transform(w[o],w[o+2],w[o+1],w[o+3],w[o+4],w[o+5]);ctx.translate(a.x,a.y);if(a.r)ctx.rotate(a.r);ctx.scale(a.sx,-a.sy);
        ctx.drawImage(src,-a.w/2,-a.h/2,a.w,a.h);break draw}
      const W=SPL.verts(K,i,st),uv=a.uv,tri=a.tri,iw=src.width,ih=src.height,n=a.nv,P=a.px||(a.px=new Float64Array(n*2));
      for(let q=0;q<n;q++){const X=W[q*2],Y=W[q*2+1];P[q*2]=M[0]*X+M[2]*Y+M[4];P[q*2+1]=M[1]*X+M[3]*Y+M[5]}
      for(let q=0;q<tri.length;q+=3){const i0=tri[q],i1=tri[q+1],i2=tri[q+2],x0=P[i0*2],y0=P[i0*2+1],x1=P[i1*2],y1=P[i1*2+1],x2=P[i2*2],y2=P[i2*2+1],
          u0=uv[i0*2]*iw,v0=uv[i0*2+1]*ih,u1=uv[i1*2]*iw,v1=uv[i1*2+1]*ih,u2=uv[i2*2]*iw,v2=uv[i2*2+1]*ih,den=(u1-u0)*(v2-v0)-(u2-u0)*(v1-v0);if(Math.abs(den)<1e-9)continue;
        const ma=((x1-x0)*(v2-v0)-(x2-x0)*(v1-v0))/den,mc=((x2-x0)*(u1-u0)-(x1-x0)*(u2-u0))/den,mb=((y1-y0)*(v2-v0)-(y2-y0)*(v1-v0))/den,md=((y2-y0)*(u1-u0)-(y1-y0)*(u2-u0))/den;
        ctx.setTransform(1,0,0,1,0,0);ctx.save();ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.lineTo(x2,y2);ctx.closePath();ctx.clip();
        ctx.setTransform(ma,mb,mc,md,x0-ma*u0-mc*v0,y0-mb*u0-md*v0);ctx.drawImage(src,0,0);ctx.restore()}}
    if(clipEnd===i){ctx.restore();clipEnd=-1}}
  if(clipEnd>=0)ctx.restore();
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
};
// union of everything visibly drawn over the whole animation, in skeleton space: [minX,minY,maxX,maxY]
SPL.bounds=function(K,samples){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const n=samples||32,add=(x,y)=>{if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y};
  for(let s=0;s<=n;s++){const st=SPL.pose(K,K.dur*s/n);
    for(let i=0;i<K.slots.length;i++){if(!st.act[K.slots[i].b])continue;const an=st.att[i];if(!an)continue;const a=K.atts[i][an];if(!a||a.type==="clipping"||a.type==="path"||st.col[i][3]*a.c[3]<0.06)continue;
      const P=SPL.verts(K,i,st,a.type==="region"?0.8:1);if(P)for(let q=0;q<P.length;q+=2)add(P[q],P[q+1])}}
  return x1>x0?[x0,y0,x1,y1]:[-100,-100,100,100];
};

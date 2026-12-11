"use strict";
// Minimal Spine 4.x JSON player for canvas 2D.
// Supports: bone translate/rotate/scale timelines, region and unweighted mesh attachments, slot colour and
// attachment timelines, mesh deform, draw order, additive/screen/multiply blending.
// Not supported: weighted meshes, IK/transform/path constraints, shear, clipping, events (ignored).
const SPL={};
SPL.hex=h=>{h=h||"ffffffff";return[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255,h.length>=8?parseInt(h.slice(6,8),16)/255:1]};
SPL.parse=function(j){
  const bi={},bones=j.bones.map((b,i)=>{bi[b.name]=i;return{p:b.parent!=null?bi[b.parent]:-1,x:b.x||0,y:b.y||0,r:b.rotation||0,sx:b.scaleX??1,sy:b.scaleY??1}});
  const si={},slots=j.slots.map((s,i)=>{si[s.name]=i;return{b:bi[s.bone]||0,att:s.attachment||null,c:SPL.hex(s.color),blend:s.blend||"normal"}});
  // skins: the default one plus one named skin on top of it; pictures of every skin are listed so that all of them get loaded
  const skl=Array.isArray(j.skins)?j.skins:Object.keys(j.skins||{}).map(n=>({name:n,attachments:j.skins[n]})),rawSkins={};skl.forEach(s=>{rawSkins[s.name]=s.attachments||{}});
  const skinNames=skl.map(s=>s.name).filter(n=>n!=="default"),atts=slots.map(()=>({})),paths=new Set(),mkAtt=(a,an)=>{const type=a.type||"region";if(type!=="region"&&type!=="mesh")return null;
      const path=a.path||a.name||an,o={type,path,x:a.x||0,y:a.y||0,r:(a.rotation||0)*Math.PI/180,sx:a.scaleX??1,sy:a.scaleY??1,w:a.width||0,h:a.height||0,c:SPL.hex(a.color)};
      if(type==="mesh"){if(!a.uvs||!a.vertices||a.vertices.length!==a.uvs.length||!a.triangles)return null;o.uv=a.uvs;o.v=a.vertices;o.tri=a.triangles;o.def=null}return o};
  for(const sn2 in rawSkins)for(const sn in rawSkins[sn2])for(const an in rawSkins[sn2][sn]){const o=mkAtt(rawSkins[sn2][sn][an],an);if(o)paths.add(o.path)}
  const setSkin=name=>{atts.forEach(o=>{for(const k in o)delete o[k]});for(const nm of ["default",name]){const skin=rawSkins[nm];if(!skin||(nm!=="default"&&nm===undefined))continue;for(const sn in skin){const i=si[sn];if(i==null)continue;for(const an in skin[sn]){const o=mkAtt(skin[sn][an],an);if(o)atts[i][an]=o}}}};
  const skinName=rawSkins.default?(skinNames[0]||"default"):(skinNames[0]||"default");setSkin(skinName);
  const K={bones,slots,atts,paths,img:{},anims:[],dur:0,tint:new Map(),tintPx:0,skinNames,skin:skinName,setSkin:n=>{if(n&&n!==K.skin&&(rawSkins[n]||n==="default")){K.skin=n;setSkin(n)}}};
  const key=k=>({t:k.time||0,c:k.curve});
  for(const name in j.animations||{}){const A=j.animations[name],o={name,dur:0,loop:/^loop/i.test(name),bones:[],slots:[],deform:[],order:null},end=q=>{if(q&&q.length)o.dur=Math.max(o.dur,q[q.length-1].t)};
    for(const bn in A.bones||{}){const i=bi[bn];if(i==null)continue;const T=A.bones[bn],e={i};
      if(T.translate)e.tr=T.translate.map(k=>Object.assign(key(k),{v:[k.x||0,k.y||0]}));
      if(T.rotate)e.ro=T.rotate.map(k=>Object.assign(key(k),{v:[k.value??k.angle??0]}));
      if(T.scale)e.sc=T.scale.map(k=>Object.assign(key(k),{v:[k.x??1,k.y??1]}));
      end(e.tr);end(e.ro);end(e.sc);o.bones.push(e)}
    for(const sn in A.slots||{}){const i=si[sn];if(i==null)continue;const T=A.slots[sn],e={i};
      if(T.attachment)e.at=T.attachment.map(k=>({t:k.time||0,n:k.name??null}));
      if(T.rgba)e.co=T.rgba.map(k=>Object.assign(key(k),{v:SPL.hex(k.color)}));
      else if(T.rgb)e.c3=T.rgb.map(k=>Object.assign(key(k),{v:SPL.hex((k.color||"ffffff")+"ff").slice(0,3)}));
      if(T.alpha)e.al=T.alpha.map(k=>Object.assign(key(k),{v:[k.value??1]}));
      end(e.at);end(e.co);end(e.c3);end(e.al);o.slots.push(e)}
    const DA=A.attachments||A.deform||{};for(const dsk in DA){const D=DA[dsk]||{};
    for(const sn in D){const i=si[sn];if(i==null)continue;for(const an in D[sn]){const d=D[sn][an],keys=Array.isArray(d)?d:d.deform;if(!keys)continue;
      const e={i,an,keys:keys.map(k=>Object.assign(key(k),{off:k.offset||0,v:k.vertices||[]}))};end(e.keys);o.deform.push(e)}}}
    if(A.drawOrder||A.draworder){o.order=(A.drawOrder||A.draworder).map(k=>({t:k.time||0,offs:(k.offsets||[]).map(f=>[si[f.slot],f.offset]).filter(f=>f[0]!=null)}));end(o.order)}
    K.dur=Math.max(K.dur,o.dur);K.anims.push(o)}
  const nb=bones.length;K.st={lx:new Float64Array(nb),ly:new Float64Array(nb),lr:new Float64Array(nb),lsx:new Float64Array(nb),lsy:new Float64Array(nb),w:new Float64Array(nb*6),
    att:new Array(slots.length),col:slots.map(()=>[1,1,1,1]),order:slots.map((_,i)=>i),tmp:[0,0,0,0]};
  return K;
};
SPL.bez=function(t,t0,v0,cx1,cy1,cx2,cy2,t1,v1){let lo=0,hi=1,s=0.5;for(let i=0;i<14;i++){s=(lo+hi)/2;const u=1-s,x=u*u*u*t0+3*u*u*s*cx1+3*u*s*s*cx2+s*s*s*t1;if(x<t)lo=s;else hi=s}
  const u=1-s;return u*u*u*v0+3*u*u*s*cy1+3*u*s*s*cy2+s*s*s*v1};
SPL.find=function(keys,t){const n=keys.length;let i=n-1;if(t<keys[i].t){let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(keys[m].t<=t)lo=m;else hi=m}i=lo}return i};
// writes interpolated values into out; returns false when t is before the first key (setup pose stays)
SPL.samp=function(keys,t,out){
  const n=keys.length;if(!n||t<keys[0].t)return false;const i=SPL.find(keys,t),k=keys[i],v=k.v,m=v.length;
  if(i===n-1||k.c==="stepped"){for(let q=0;q<m;q++)out[q]=v[q];return true}
  const k2=keys[i+1],dt=k2.t-k.t,f=dt>0?(t-k.t)/dt:1,c=k.c;
  for(let q=0;q<m;q++){const o=q*4;out[q]=Array.isArray(c)&&c.length>=o+4?SPL.bez(t,k.t,v[q],c[o],c[o+1],c[o+2],c[o+3],k2.t,k2.v[q]):v[q]+(k2.v[q]-v[q])*f}
  return true;
};
SPL.pose=function(K,t){
  const B=K.bones,S=K.slots,st=K.st,nb=B.length,tmp=st.tmp;
  for(let i=0;i<nb;i++){const b=B[i];st.lx[i]=b.x;st.ly[i]=b.y;st.lr[i]=b.r;st.lsx[i]=b.sx;st.lsy[i]=b.sy}
  for(let i=0;i<S.length;i++){st.att[i]=S[i].att;const c=S[i].c,d=st.col[i];d[0]=c[0];d[1]=c[1];d[2]=c[2];d[3]=c[3];st.order[i]=i}
  for(const an in K.defs||{})K.defs[an]=null;
  const solo=K.ov&&K.ov.solo;for(const A of K.anims){const oa=K.ov&&K.ov.an&&K.ov.an[A.name];if(solo?A.name!==solo:(oa&&oa.off))continue;const tt=oa?Math.max(0,t-(oa.sh||0))*(oa.sp||1):t,ta=A.dur<=0?0:(A.loop||solo)?tt%A.dur:Math.min(tt,A.dur);
    for(const e of A.bones){const i=e.i;
      if(e.tr&&SPL.samp(e.tr,ta,tmp)){st.lx[i]=B[i].x+tmp[0];st.ly[i]=B[i].y+tmp[1]}
      if(e.ro&&SPL.samp(e.ro,ta,tmp))st.lr[i]=B[i].r+tmp[0];
      if(e.sc&&SPL.samp(e.sc,ta,tmp)){st.lsx[i]=B[i].sx*tmp[0];st.lsy[i]=B[i].sy*tmp[1]}}
    for(const e of A.slots){const i=e.i;
      if(e.at&&ta>=e.at[0].t)st.att[i]=e.at[SPL.find(e.at,ta)].n;
      if(e.co)SPL.samp(e.co,ta,st.col[i]);
      if(e.c3&&SPL.samp(e.c3,ta,tmp)){st.col[i][0]=tmp[0];st.col[i][1]=tmp[1];st.col[i][2]=tmp[2]}
      if(e.al&&SPL.samp(e.al,ta,tmp))st.col[i][3]=tmp[0]}
    for(const e of A.deform){const a=K.atts[e.i][e.an];if(!a||a.type!=="mesh")continue;const keys=e.keys;if(ta<keys[0].t){a.def=null;continue}
      const i=SPL.find(keys,ta),k=keys[i],n=a.v.length,d=a.buf||(a.buf=new Float64Array(n));d.fill(0);
      if(i===keys.length-1||k.c==="stepped"){for(let q=0;q<k.v.length;q++)d[k.off+q]=k.v[q]}
      else{const k2=keys[i+1],f=(ta-k.t)/((k2.t-k.t)||1);for(let q=0;q<k.v.length;q++)d[k.off+q]=k.v[q]*(1-f);for(let q=0;q<k2.v.length;q++)d[k2.off+q]+=k2.v[q]*f}
      a.def=d}
    if(A.order&&ta>=A.order[0].t){const offs=A.order[SPL.find(A.order,ta)].offs,n=S.length;
      if(offs.length){const ord=new Array(n).fill(-1),un=[];let oi=0,ui=0;
        for(const [slot,off] of offs){while(oi!==slot)un[ui++]=oi++;ord[oi+off]=oi++}
        while(oi<n)un[ui++]=oi++;for(let i=n-1;i>=0;i--)if(ord[i]===-1)ord[i]=un[--ui];
        for(let i=0;i<n;i++)st.order[i]=ord[i]}}}
  if(K.ov&&K.ov.sl)for(let i=0;i<S.length;i++){const o=K.ov.sl[i];if(!o)continue;if(o.hide)st.att[i]=null;const d=st.col[i];if(o.c){d[0]*=o.c[0];d[1]*=o.c[1];d[2]*=o.c[2]}if(o.a!=null)d[3]*=o.a}
  const w=st.w,R=Math.PI/180;
  for(let i=0;i<nb;i++){const r=st.lr[i]*R,la=Math.cos(r)*st.lsx[i],lb=-Math.sin(r)*st.lsy[i],lc=Math.sin(r)*st.lsx[i],ld=Math.cos(r)*st.lsy[i],p=B[i].p,o=i*6;
    if(p<0){w[o]=la;w[o+1]=lb;w[o+2]=lc;w[o+3]=ld;w[o+4]=st.lx[i];w[o+5]=st.ly[i]}
    else{const q=p*6,pa=w[q],pb=w[q+1],pc=w[q+2],pd=w[q+3];w[o]=pa*la+pb*lc;w[o+1]=pa*lb+pb*ld;w[o+2]=pc*la+pd*lc;w[o+3]=pc*lb+pd*ld;w[o+4]=pa*st.lx[i]+pb*st.ly[i]+w[q+4];w[o+5]=pc*st.lx[i]+pd*st.ly[i]+w[q+5]}}
  return st;
};
// tinted copies of images are cached, keyed by a 5-bit-per-channel colour
SPL.tinted=function(K,path,img,r,g,b){
  const qr=Math.round(r*31),qg=Math.round(g*31),qb=Math.round(b*31);if(qr===31&&qg===31&&qb===31)return img;
  const key=path+"|"+(qr<<10|qg<<5|qb);let c=K.tint.get(key);if(c)return c;
  if(K.tint.size>700||K.tintPx>48e6){K.tint.clear();K.tintPx=0}
  c=document.createElement("canvas");c.width=img.naturalWidth||img.width;c.height=img.naturalHeight||img.height;const x=c.getContext("2d");
  x.drawImage(img,0,0);x.globalCompositeOperation="multiply";x.fillStyle="rgb("+Math.round(qr/31*255)+","+Math.round(qg/31*255)+","+Math.round(qb/31*255)+")";x.fillRect(0,0,c.width,c.height);
  x.globalCompositeOperation="destination-in";x.drawImage(img,0,0);K.tint.set(key,c);K.tintPx+=c.width*c.height;return c;
};
SPL.BLEND={additive:"lighter",screen:"screen",multiply:"multiply",normal:"source-over"};
// M maps skeleton space (y up) to canvas pixels: [a,b,c,d,e,f] as in setTransform
SPL.draw=function(ctx,K,t,M,alpha){
  const st=SPL.pose(K,t),w=st.w,S=K.slots,ga=alpha??1;
  for(let oi=0;oi<S.length;oi++){const i=st.order[oi],an=st.att[i];if(!an)continue;const a=K.atts[i][an];if(!a)continue;const img=K.img[a.path];if(!img)continue;
    const c=st.col[i],al=c[3]*a.c[3]*ga;if(al<=0.004)continue;const src=SPL.tinted(K,a.path,img,c[0]*a.c[0],c[1]*a.c[1],c[2]*a.c[2]),o=S[i].b*6;
    ctx.globalAlpha=al>1?1:al;ctx.globalCompositeOperation=SPL.BLEND[S[i].blend]||"source-over";
    if(a.type==="region"){ctx.setTransform(M[0],M[1],M[2],M[3],M[4],M[5]);ctx.transform(w[o],w[o+2],w[o+1],w[o+3],w[o+4],w[o+5]);ctx.translate(a.x,a.y);if(a.r)ctx.rotate(a.r);ctx.scale(a.sx,-a.sy);
      ctx.drawImage(src,-a.w/2,-a.h/2,a.w,a.h)}
    else{const v=a.v,d=a.def,uv=a.uv,tri=a.tri,iw=src.width,ih=src.height,n=v.length>>1,P=a.px||(a.px=new Float64Array(n*2));
      for(let q=0;q<n;q++){const lx=v[q*2]+(d?d[q*2]:0),ly=v[q*2+1]+(d?d[q*2+1]:0),X=w[o]*lx+w[o+1]*ly+w[o+4],Y=w[o+2]*lx+w[o+3]*ly+w[o+5];P[q*2]=M[0]*X+M[2]*Y+M[4];P[q*2+1]=M[1]*X+M[3]*Y+M[5]}
      for(let q=0;q<tri.length;q+=3){const i0=tri[q],i1=tri[q+1],i2=tri[q+2],x0=P[i0*2],y0=P[i0*2+1],x1=P[i1*2],y1=P[i1*2+1],x2=P[i2*2],y2=P[i2*2+1],
          u0=uv[i0*2]*iw,v0=uv[i0*2+1]*ih,u1=uv[i1*2]*iw,v1=uv[i1*2+1]*ih,u2=uv[i2*2]*iw,v2=uv[i2*2+1]*ih,den=(u1-u0)*(v2-v0)-(u2-u0)*(v1-v0);if(Math.abs(den)<1e-9)continue;
        const ma=((x1-x0)*(v2-v0)-(x2-x0)*(v1-v0))/den,mc=((x2-x0)*(u1-u0)-(x1-x0)*(u2-u0))/den,mb=((y1-y0)*(v2-v0)-(y2-y0)*(v1-v0))/den,md=((y2-y0)*(u1-u0)-(y1-y0)*(u2-u0))/den;
        ctx.setTransform(1,0,0,1,0,0);ctx.save();ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.lineTo(x2,y2);ctx.closePath();ctx.clip();
        ctx.setTransform(ma,mb,mc,md,x0-ma*u0-mc*v0,y0-mb*u0-md*v0);ctx.drawImage(src,0,0);ctx.restore()}}}
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
};
// union of everything visibly drawn over the whole animation, in skeleton space: [minX,minY,maxX,maxY]
SPL.bounds=function(K,samples){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const n=samples||32,add=(x,y)=>{if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y};
  for(let s=0;s<=n;s++){const st=SPL.pose(K,K.dur*s/n),w=st.w;
    for(let i=0;i<K.slots.length;i++){const an=st.att[i];if(!an)continue;const a=K.atts[i][an];if(!a||st.col[i][3]*a.c[3]<0.06)continue;const o=K.slots[i].b*6;
      if(a.type==="region"){const cs=Math.cos(a.r),sn=Math.sin(a.r);for(let q=0;q<4;q++){const px=(q&1?0.5:-0.5)*a.w*a.sx*0.8,py=(q&2?0.5:-0.5)*a.h*a.sy*0.8,lx=a.x+px*cs-py*sn,ly=a.y+px*sn+py*cs;add(w[o]*lx+w[o+1]*ly+w[o+4],w[o+2]*lx+w[o+3]*ly+w[o+5])}}
      else for(let q=0;q<a.v.length;q+=2){const lx=a.v[q]+(a.def?a.def[q]:0),ly=a.v[q+1]+(a.def?a.def[q+1]:0);add(w[o]*lx+w[o+1]*ly+w[o+4],w[o+2]*lx+w[o+3]*ly+w[o+5])}}}
  return x1>x0?[x0,y0,x1,y1]:[-100,-100,100,100];
};

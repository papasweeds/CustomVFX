"use strict";
// VFX-kit build/render and registration into the effect table
function buildKit(){const K=KIT[P.kit];S.loop=!!K.loop;S.tail=K.loop?0:Math.max(0,+P.kPause||0);S.duration=K.d*P.kT+(K.loop?0:P.kPause);
  const W=S.W,H=S.H,g=Math.max(2,Math.min(W,H)*0.035),m=Math.ceil(g+2),t=mk(W,H),tx=t.getContext("2d");tx.drawImage(S.src,0,0);tx.globalCompositeOperation="source-in";tx.fillStyle=P.kC1;tx.fillRect(0,0,W,H);
  const f=mk(W+2*m,H+2*m),fx=f.getContext("2d");for(let a=0;a<16;a++)fx.drawImage(t,m+Math.cos(a*Math.PI/8)*g,m+Math.sin(a*Math.PI/8)*g);S.sil=f;S.silM=m}
let KSOLO=null; // export: a layer index draws only that layer, -2 only the symbol
function renderKit(ctx,t,s,fw,fh){
  const K=KIT[P.kit],pad=P.pad,W=S.W,H=S.H,T=P.kT,U=(P.spFit?Math.sqrt(W*H):Math.min(W,H))/2*P.kSize,X=(pad+W/2)*s,Y=(pad+H/2)*s,D=K.d*T,tt=K.loop?t:Math.min(t,D+0.0001);
  const st={sc:P.kit==="swordBuff"?.73:1,fl:0,tint:0,tc:"#fff",glow:0,hide:0,sx:0};
  const prog=L=>{if(L.loop)return K.loop?((tt/D)%1+1)%1:0;let u=tt/T;if(K.loop&&!L.loop)u=((tt/D)%1)*K.d;const f=(u-L.a)/L.d;return f>=0&&f<1?f:-1};
  for(const L of K.L){if(L.y!=="sym")continue;const f=prog(L);if(f<0)continue;
    if(L.k==="flash")st.fl=Math.max(st.fl,(1-f)*L.v);else if(L.k==="pop")st.sc*=1+L.v*P.punch*1.6*Math.exp(-5*f)*Math.sin(f*11);else if(L.k==="tint"){st.tint=kfade(f,0.2,0.4)*L.v;st.tc=kcol(L.c)}
    else if(L.k==="glow")st.glow=kfade(f,0.2,0.3)*L.v;else if(L.k==="hide")st.hide=1;else if(L.k==="in")st.sc*=P.ease==="lin"?f:outBack(f,1+P.punch);else if(L.k==="shake")st.sx=L.v*U*Math.exp(-6*f)*Math.sin(f*40)}
  const pass=z=>{const c=layer("K"+z,fw,fh);c.imageSmoothingEnabled=true;let any=false;
    K.L.forEach((L,li)=>{if(L.y==="sym"||((L.z||0)<0)!==(z<0)||(KSOLO!=null&&KSOLO!==li))return;const f=prog(L);if(f<0)return;c.setTransform(U*s,0,0,U*s,X,Y);c.globalAlpha=1;c.globalCompositeOperation="source-over";KP[L.y](c,f,L,tt,li);any=true});
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;if(!any)return;
    if(P.kGlow>0){const k=Math.max(2,U*0.07*s/3),gw=Math.max(1,Math.ceil(fw/k)),gh=Math.max(1,Math.ceil(fh/k)),G=layer("KG",gw,gh);G.imageSmoothingEnabled=true;G.imageSmoothingQuality="high";G.drawImage(c.canvas,0,0,gw,gh);
      const G2=layer("KG2",Math.max(1,gw>>2),Math.max(1,gh>>2));G2.imageSmoothingEnabled=true;G2.imageSmoothingQuality="high";G2.drawImage(G.canvas,0,0,G2.canvas.width,G2.canvas.height);
      ctx.globalCompositeOperation="lighter";ctx.globalAlpha=Math.min(1,P.kGlow*0.7);ctx.drawImage(G2.canvas,0,0,fw,fh);ctx.globalAlpha=Math.min(1,P.kGlow*0.75);ctx.drawImage(G.canvas,0,0,fw,fh);ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1}
    ctx.drawImage(c.canvas,0,0)};
  ctx.imageSmoothingEnabled=true;pass(-1);
  if(!P.kOnly&&(KSOLO==null||KSOLO===-2)&&!st.hide&&st.sc>0.003){const k=st.sc,sx=X+st.sx*s;
    if(st.glow>0){const m=S.silM;ctx.globalAlpha=st.glow;ctx.drawImage(S.sil,sx-(W/2+m)*s*k,Y-(H/2+m)*s*k,(W+2*m)*s*k,(H+2*m)*s*k);ctx.globalAlpha=1}
    const O=layer("O",fw,fh);O.imageSmoothingEnabled=true;O.setTransform(k,0,0,k,sx,Y);O.drawImage(S.src,-W/2*s,-H/2*s,W*s,H*s);O.setTransform(1,0,0,1,0,0);
    if(st.tint>0){O.globalCompositeOperation="source-atop";O.globalAlpha=st.tint;O.fillStyle=st.tc;O.fillRect(0,0,fw,fh)}
    if(st.fl>0){O.globalCompositeOperation="source-atop";O.globalAlpha=Math.min(1,st.fl);O.fillStyle="#ffffff";O.fillRect(0,0,fw,fh)}
    ctx.drawImage(O.canvas,0,0)}
  pass(1);ctx.imageSmoothingEnabled=P.smooth;
}

const retiredKits=new Set(["darkEye","runeCircle","arrowUp","debuffMark","crystalBloom","hitDustRing","heartOrbit","cubeBlast","unlock","fireFrame"]);
function registerKit(k){const K=KIT[k],pl=Array.isArray(K.pal)&&K.pal.length>=3?K.pal:(KPAL[K.pal]||KPAL.white),id="k_"+k;
  FX[id]={kit:k,retired:retiredKits.has(k),grp:K.grp,poster:k==="swordBuff"?.376:K.loop?0.3:0.45,name:K.n,preset:{kit:k,...(K.grp==="orb"?{kGlow:0.42}:{}),pad:K.loop?90:120,soft:14,kOnly:!K.sym,kC1:pl[0],kC2:pl[1],kC3:pl[2]}};
  CTX[id]={P:Object.assign({fx:id,scale:1,fps:30,smooth:true},BASE,FX[id].preset),S:blankS(),dirty:true,poster:true};return id}

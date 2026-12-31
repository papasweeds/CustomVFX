// общий слой: контекст, загрузка, скелеты
const S=spine;
async function gunzip(b64){const b=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}
const loadImg=src=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=src});
// перекраска синих эффектов в золото
function gold(o){const f=x=>{if(Array.isArray(x))return x.map(f);if(x&&typeof x==='object'){const r={};for(const k in x)r[k]=(k==='color'||k==='light')&&typeof x[k]==='string'?tint(x[k]):f(x[k]);return r}return x};return f(o)}
function tint(h){const c=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)),M=Math.max(...c),m=Math.min(...c);if(!M||(M-m)/M<.25)return h;const g=[M,m+(M-m)*.68,m*.6].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');return g+h.slice(6)}
// пачка рисунков: до 8 картинок за один вызов, свечение без смены режима, привязка вершин один раз
function lean(ctx,B){const U=8,g=()=>ctx.gl,sh=new S.Shader(ctx,`attribute vec4 a_position;attribute vec4 a_color;attribute vec4 a_color2;attribute vec2 a_texCoords;uniform mat4 u_projTrans;varying highp float vX;varying highp float vY;varying mediump vec4 vL;varying mediump vec4 vD;varying highp vec2 vT;
void main(){vL=a_color;vD=a_color2;vT=a_texCoords;vX=a_position.x;vY=a_position.y;gl_Position=u_projTrans*a_position;}`,`precision mediump float;varying mediump vec4 vL;varying mediump vec4 vD;varying highp vec2 vT;varying highp float vX;varying highp float vY;uniform highp vec3 u_e;uniform highp vec2 u_f;uniform sampler2D u_t[8];
void main(){vec4 t;float i=vD.a;if(i<.5)t=texture2D(u_t[0],vT);else if(i<1.5)t=texture2D(u_t[1],vT);else if(i<2.5)t=texture2D(u_t[2],vT);else if(i<3.5)t=texture2D(u_t[3],vT);else if(i<4.5)t=texture2D(u_t[4],vT);else if(i<5.5)t=texture2D(u_t[5],vT);else if(i<6.5)t=texture2D(u_t[6],vT);else t=texture2D(u_t[7],vT);
gl_FragColor=vec4((t.a-t.rgb)*vD.rgb+t.rgb*vL.rgb,t.a*vL.a)*smoothstep(u_e.x,u_e.x+u_e.z,vX)*(1.-smoothstep(u_e.y-u_e.z,u_e.y,vX));float f=clamp((u_f.x-vY)/u_f.y,0.,1.);gl_FragColor*=f*f*(3.-2.*f);}`),M=B.mesh,T=[];let add=0,prog=null,buf=null;
 M.bind=()=>{const e=g();if(prog===sh.program&&buf===M.verticesBuffer)return;prog=sh.program;buf=M.verticesBuffer;e.bindBuffer(e.ARRAY_BUFFER,buf);let o=0;for(const[n,c]of[['a_position',2],['a_color',4],['a_texCoords',2],['a_color2',4]]){const l=e.getAttribLocation(prog,n);e.enableVertexAttribArray(l);e.vertexAttribPointer(l,c,e.FLOAT,false,48,o*4);o+=c}};M.unbind=()=>{};
 const loc={};let lp=null;sh.getUniformLocation=n=>{if(lp!==sh.program){lp=sh.program;for(const k in loc)delete loc[k]}return loc[n]??=g().getUniformLocation(sh.program,n)};
 sh.edge=(a=-1e5,b=1e5,w=1)=>g().uniform3f(sh.getUniformLocation('u_e'),a,b,w);
 sh.top=(y=1e5,w=1)=>g().uniform2f(sh.getUniformLocation('u_f'),y,w);
 sh.units=()=>{sh.edge();sh.top();g().uniform1iv(sh.getUniformLocation('u_t'),[0,1,2,3,4,5,6,7])};
 const mode=B.setBlendMode.bind(B),begin=B.begin.bind(B);
 B.begin=s=>{T.length=0;add=0;begin(s)};
 B.setBlendMode=(m,p)=>{add=m===S.BlendMode.Additive&&p;mode(add?S.BlendMode.Normal:m,p)};
 B.flush=()=>{if(!B.verticesLength)return;for(let i=0;i<T.length;i++)T[i].bind(i);M.draw(B.shader,g().TRIANGLES);B.verticesLength=B.indicesLength=0;M.setVerticesLength(0);M.setIndicesLength(0);T.length=0;B.drawCalls++};
 B.draw=(t,v,x)=>{const V=M.getVertices(),X=M.getIndices();let u=T.indexOf(t);if(B.verticesLength+v.length>V.length||B.indicesLength+x.length>X.length||(u<0&&T.length===U)){B.flush();u=-1}if(u<0)u=T.push(t)-1;
  const a=B.verticesLength,n=v.length,f=a/12;V.set(v,a);if(add)for(let i=a+5;i<a+n;i+=12)V[i]=0;for(let i=a+11;i<a+n;i+=12)V[i]=u;B.verticesLength+=n;M.setVerticesLength(B.verticesLength);
  let l=B.indicesLength;for(let i=0;i<x.length;i++)X[l++]=x[i]+f;B.indicesLength=l;M.setIndicesLength(l)};
 return sh}
class Core{
 constructor(cv){this.cv=cv;cv.addEventListener('webglcontextrestored',()=>{const g=this.gl;g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)});this.ctx=new S.ManagedWebGLRenderingContext(cv,{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:!!window.QA,antialias:true});this.gl=this.ctx.gl;
  this.batch=new S.PolygonBatcher(this.ctx);this.shader=lean(this.ctx,this.batch);this.sr=new S.SkeletonRenderer(this.ctx);this.mvp=new S.Matrix4;this.sk={};this.img={};
  S.Skeleton.yDown=false}
 async load(D){const gl=this.gl;this.uv=D.fx;this.num=D.num;this.font=D.font;this.cnum=D.cnum;this.numImg=await loadImg(D.img.coin_num.src);
  const tex=async src=>new S.GLTexture(this.ctx,await loadImg(src),false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const pages=await Promise.all(D.pages.map(tex));
  await Promise.all(Object.entries(D.img).map(async([k,v])=>{this.img[k]={...v,tex:await tex(v.src)}}));
  const J=JSON.parse(await gunzip(D.skels));
  for(const n of['Energy_Nova','lightning_arc','Spark_Halo'])J[n]=gold(J[n]);
  for(const n in J){const at=new S.TextureAtlas(D.atlas[n]);for(const p of at.pages)p.setTexture(pages[+p.name.match(/\d+/)[0]]);
   const r=new S.SkeletonJson(new S.AtlasAttachmentLoader(at));this.sk[n]=r.readSkeletonData(J[n])}}
 make(n){const sk=new S.Skeleton(this.sk[n]),sd=new S.AnimationStateData(this.sk[n]);sd.defaultMix=.15;const st=new S.AnimationState(sd);sk.setToSetupPose();return{n,sk,st}}
 // надпись строгими цифрами на холсте нужного размера
 // число умноженной монеты из полосы coin_num: контур и объём уже в картинке. kind 1 смазанная, 2 силуэт для блика
 numTex(txt,w,h,kind){const n=this.cnum,mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]},[cv,x]=mk(),[a,y]=mk(),W=this.numW(txt,n),k=Math.min(h*.666/150,w*.8/W);
  let p=w/2-W*k/2;for(const ch of txt){const[g,gw,gh,o]=n[ch];y.drawImage(this.numImg,g*2,0,gw*2,gh*2,p-o*k,h*.507-104*k,gw*k,gh*k);p+=(gw-2*o-2)*k}
  if(kind===1){x.globalAlpha=.3;for(let i=-3;i<=3;i++)x.drawImage(a,i*w*.012,0)}else x.drawImage(a,0,0);
  if(kind===2){const d=x.getImageData(0,0,w,h),q=d.data;for(let i=0;i<q.length;i+=4){q[i+3]=q[i]>215&&q[i+1]>110?q[i+3]:0;q[i]=255;q[i+1]=251;q[i+2]=230}x.putImageData(d,0,0)}
  const gl=this.gl;gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);return new S.GLTexture(this.ctx,cv,false)}
 // икс: свой цвет, наклон, отблеск sh (положение полосы в ширинах надписи)
 mul(n,t,cx,cy,h,a=1,r=0,sh=-9){const i=this.img[n],k=h/150,W=this.numW(t)*k,co=Math.cos(r),si=Math.sin(r),N=8;this.batch.setBlendMode(S.BlendMode.Normal,true);
  for(const add of sh>-1&&sh<2?[0,1]:[0]){let x=-W/2;for(const ch of t){const[g,gw,gh,o]=this.num[ch];for(let s=0;s<(add?N*3:1);s++){const q=add?N:1,m=s%q,z=add?3:1,e=Math.floor(s/q),V=[];for(const[u,v]of[[m/q,(e+1)/z],[(m+1)/q,(e+1)/z],[(m+1)/q,e/z],[m/q,e/z]]){const X=x-o*k+u*gw*k,Y=-h/2-o*k+v*gh*k,d=(X/W+.5-sh-(v-.5)*-.22)/.16,b=add?a*.6*Math.exp(-d*d):a;V.push(cx+X*co-Y*si,this.h-(cy+X*si+Y*co),b,b,b,add?0:a,(g+u*gw)/i.w,v*gh/i.h,0,0,0,1)}this.batch.draw(i.tex,V,[0,1,2,2,3,0])}x+=(gw-2*o-2)*k}}}
 numW(t,n=this.num){let w=0;for(const c of t)w+=n[c][1]-2*n[c][3]-2;return w}
 // число: центр, высота цифры
 text(t,cx,cy,h,a=1,c=1){const i=this.img.num,k=h/150;let x=cx-this.numW(t)*k/2;const y=cy-h/2;this.batch.setBlendMode(S.BlendMode.Normal,true);
  for(const ch of t){const[g,gw,gh,o]=this.num[ch],X=x-o*k,Y=y-o*k,V=[];for(const[u,v]of[[0,1],[1,1],[1,0],[0,0]])V.push(X+u*gw*k,this.h-(Y+v*gh*k),c*a,c*a,c*a,a,(g+u*gw)/i.w,v*gh/i.h,0,0,0,1);this.batch.draw(i.tex,V,[0,1,2,2,3,0]);x+=(gw-2*o-2)*k}}
 // объёмное число на лице монеты: идёт за костями front_* и back_* рига, наклоняется, сжимается и прячется на обороте вместе с ней
 // h высота цифры и y центр в единицах рига, лицо от -402 до 402
 face(o,t,h,y,a=1){const F=n=>[...'ABCD'].map(q=>{const b=o.sk.findBone(n+'_'+q);return[b.worldX,b.worldY]}),f=F('front'),r=F('back'),m=(p,i)=>(p[0][i]+p[1][i]+p[2][i]+p[3][i])/4,dx=m(f,0)-m(r,0),dy=m(f,1)-m(r,1),d=o.sk.findBone('disc');
  if(((f[1][0]-f[0][0])*(f[0][1]-f[3][1])-(f[1][1]-f[0][1])*(f[0][0]-f[3][0]))*Math.sign(d.a*d.d-d.b*d.c)<=0)return;
  const i=this.img.coin_num,k=Math.min(h/150,660/this.numW(t,this.cnum)),P=(x,Y,z)=>{const u=(x+402)/804,v=(Y+381)/788,c=j=>(f[3][j]*(1-u)+f[2][j]*u)*(1-v)+(f[0][j]*(1-u)+f[1][j]*u)*v;return[c(0)+dx*z,c(1)+dy*z]};this.batch.setBlendMode(S.BlendMode.Normal,true);
  const L=[[.92,1,1,1,1]]; // объём и тень уже в картинке
  for(const[z,R,G,B,A]of L){let x=-this.numW(t,this.cnum)*k/2;const al=a*A;for(const ch of t){const[g,gw,gh,p]=this.cnum[ch],V=[];for(const[u,v]of[[0,1],[1,1],[1,0],[0,0]]){const[X,Y]=P(x-p*k+u*gw*k,y+h/2+p*k-v*gh*k+(h/2-75*k)*-1,z);V.push(X,Y,R*al,G*al,B*al,al,(g+u*gw)/i.w,v*gh/i.h,0,0,0,1)}this.batch.draw(i.tex,V,[0,1,2,2,3,0]);x+=(gw-2*p-2)*k}}}
 // облик монеты с числом v: меняем только картинку надписи
 coinSkin(v){this.coins??={};if(this.coins[v])return this.coins[v];const d=this.sk.Coin,own=d.findSkin('v'+v);if(own)return this.coins[v]=own;const k=new S.Skin('v'+v),T={};
  for(const e of d.findSkin('v1').getAttachments()){const P=e.attachment.path,b=P.startsWith('tap')?1:P.startsWith('shine')?2:0,w=b===1?240:652,h=b===1?159:434,t=T[b]??=this.numTex(String(v),w,h,b),a=e.attachment.copy();
   a.region=Object.assign(new S.TextureRegion,{u:0,v:0,u2:1,v2:1,width:w,height:h,originalWidth:w,originalHeight:h,degrees:0,offsetX:0,offsetY:0,texture:t});a.updateRegion();k.setAttachment(e.slotIndex,e.name,a)}
  return this.coins[v]=k}
 // надпись панели: h высота заглавной буквы, al -1 влево, 0 по центру, 1 вправо
 lab(t,x,y,h,rgb=[1,1,1],al=0,a=1){const F=this.font,i=this.img.font,k=h/(F.cap[1]-F.cap[0]),sp=F.m['0'][2]*.42;let w=0;for(const c of t)w+=c===' '?sp:F.m[c][2];let X=x-w*k*(al+1)/2;const Y=y-h/2-F.cap[0]*k;this.batch.setBlendMode(S.BlendMode.Normal,true);
  for(const c of t){if(c===' '){X+=sp*k;continue}const[g,gw,ad]=F.m[c],V=[];for(const[u,v]of[[0,1],[1,1],[1,0],[0,0]])V.push(X-F.p*k+u*gw*k,this.h-(Y+v*F.h*k),rgb[0]*a,rgb[1]*a,rgb[2]*a,a,(g+u*gw)/i.w,v,0,0,0,1);this.batch.draw(i.tex,V,[0,1,2,2,3,0]);X+=ad*k}return w*k}
 // картинка на всю ширину
 wide(k,y,h){const V=[];for(const[u,v]of[[0,1],[1,1],[1,0],[0,0]])V.push(u*this.w,this.h-(y+v*h),1,1,1,1,u,v,0,0,0,1);this.batch.setBlendMode(S.BlendMode.Normal,true);this.batch.draw(this.img[k].tex,V,[0,1,2,2,3,0])}
 // заливка полосы y0..y1 с переходом цвета; mul умножает то, что под ней
 fill(y0,y1,A,B2,a,mul){const V=[];for(const[x,y,q]of[[0,y1,B2],[this.w,y1,B2],[this.w,y0,A],[0,y0,A]])V.push(x,this.h-y,q[0]*a,q[1]*a,q[2]*a,a,.5,.5,0,0,0,1);this.batch.setBlendMode(mul?S.BlendMode.Multiply:S.BlendMode.Normal,true);this.batch.draw(this.img.px.tex,V,[0,1,2,2,3,0])}
 // тряска поля: сдвиг всего, что рисуется дальше
 shift(x,y){const v=this.v;this.batch.flush();this.mvp.ortho2d(v[0]-x,this.h-v[1]-v[3]+y,v[2],v[3]);this.shader.setUniform4x4f(S.Shader.MVP_MATRIX,this.mvp.values)}
 // вин-скрины грузятся после старта макета
 async loadWin(D,make,old={}){const gl=this.gl,fx={...old},o={Mascot:this.sk.Bandito_Mascot};for(const n in D){const d=D[n],im={};for(const k in d.p)im[k]=await loadImg(d.p[k]);const at=new S.TextureAtlas(d.a);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);for(const p of at.pages)p.setTexture(new S.GLTexture(this.ctx,im[p.name],false));
   const b=Uint8Array.from(atob(d.s),c=>c.charCodeAt(0)),u=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),q=new S.SkeletonBinary(new S.AtlasAttachmentLoader(at)).readSkeletonData(u);const z=/^Bandito_(?:Win3?_(Back|Front)|(Mascot)_Win)$/.exec(n);if(z)o[z[1]||z[2]]=q;else{fx[n]=q;this.sk['W_'+n]=q}await new Promise(r=>setTimeout(r))}
  return make(S,{...o,fx})}
 // камера: какой кусок мира (x,y,ширина,высота, y вниз) виден на холсте
 cam(x,y,w,h){this.v=[x,y,w,h];this.shift(0,0)}
 // свой вид: центр и размер в единицах рига
 view(v){this.batch.flush();this.mvp.ortho2d(v[2]-v[0]/2,v[3]-v[1]/2,v[0],v[1]);this.shader.setUniform4x4f(S.Shader.MVP_MATRIX,this.mvp.values)}
 begin(w,h){const gl=this.gl;gl.viewport(0,0,this.cv.width,this.cv.height);gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  this.w=w;this.h=h;this.v=[0,0,w,h];this.mvp.ortho2d(0,0,w,h);this.shader.bind();this.shader.units();this.shader.setUniform4x4f(S.Shader.MVP_MATRIX,this.mvp.values);this.batch.begin(this.shader)}
 end(){this.batch.end();this.shader.unbind()}
 // координаты PSD: y вниз
 clip(x,y,w,h){this.batch.flush();const g=this.gl,v=this.v,k=this.cv.width/v[2];if(x==null){g.disable(g.SCISSOR_TEST);return}g.enable(g.SCISSOR_TEST);g.scissor(Math.round((x-v[0])*k),Math.round((v[1]+v[3]-y-h)*k),Math.round(w*k),Math.round(h*k))}
 pic(k,o={}){const i=this.img[k];if(!i)return;const x=(o.x??i.x)+(o.dx||0),y=(o.y??i.y)+(o.dy||0),s=o.s??1,a=o.a??1,c=o.c??1,sh=o.squash??0,r=o.r||0;
  const cx=x+i.w/2,cy=y+i.h/2,co=Math.cos(r),si=Math.sin(r),W=i.w/2*s*(1+sh),H=i.h/2*s*(1-sh);
  const p=(u,v)=>{const X=u*W,Y=v*H;return[cx+X*co-Y*si,this.h-(cy+X*si+Y*co)]};
  const V=[];for(const[u,v]of[[-1,1],[1,1],[1,-1],[-1,-1]]){const q=p(u,v);V.push(q[0],q[1],c*a,c*a,c*a,a,(u+1)/2,i.flip?(1-v)/2:(v+1)/2,0,0,0,1)}
  this.batch.setBlendMode(S.BlendMode.Normal,true);this.batch.draw(i.tex,V,[0,1,2,2,3,0])}
 // спрайт эффекта: центр, размер, цвет; add=1 складывает свет без смены режима (альфа вершины 0)
 fx(n,x,y,w,h,a,rgb,rot=0,add=0){const q=this.uv[n],co=Math.cos(rot),si=Math.sin(rot),V=[];for(const[u,v]of[[-1,1],[1,1],[1,-1],[-1,-1]]){const X=u*w/2,Y=v*h/2;V.push(x+X*co-Y*si,this.h-(y+X*si+Y*co),rgb[0]*a,rgb[1]*a,rgb[2]*a,add?0:a,u<0?q[0]:q[2],v<0?q[1]:q[3],0,0,0,add?0:1)}
  this.batch.setBlendMode(S.BlendMode.Normal,true);this.batch.draw(this.img.fx.tex,V,[0,1,2,2,3,0])}
 // свет картинкой (чистая прибавка): f(x,y) яркость в точке, сетка nx на ny, чтобы свет плавно менялся по полю
 light(k,f,nx=1,ny=1){const i=this.img[k];if(!i)return;const V=[],T=[];for(let q=0;q<=ny;q++)for(let p=0;p<=nx;p++){const x=i.x+i.w*p/nx,y=i.y+i.h*q/ny,a=f(x,y);V.push(x,this.h-y,a,a,a,0,p/nx,q/ny,0,0,0,1);if(p<nx&&q<ny){const b=q*(nx+1)+p,c=b+nx+1;T.push(b,b+1,c,b+1,c+1,c)}}this.batch.setBlendMode(S.BlendMode.Normal,true);this.batch.draw(i.tex,V,T)}
 // изгиб от основания: низ (доля base от высоты) стоит, верх уходит на amp пикселей
 bend(k,amp,base=1,rgb=0){const i=this.img[k],N=14,V=[],T=[];for(let j=0;j<=N;j++){const v=j/N,q=Math.max(0,(base-v)/base),d=amp*q*q,y=this.h-(i.y+i.h*v+Math.abs(amp)*q*q*.06);for(const u of[0,1])V.push(i.x+i.w*u+d,y,rgb?rgb[0]:1,rgb?rgb[1]:1,rgb?rgb[2]:1,rgb?0:1,u,v,0,0,0,1);if(j<N){const b=j*2;T.push(b,b+1,b+2,b+1,b+3,b+2)}}
  this.batch.setBlendMode(S.BlendMode.Normal,true);this.batch.draw(i.tex,V,T)}
 // fade: мягкие края по x [слева, справа, ширина] для слотов рига между from и to
 fade=null;
 spine(o,x,y,s,a=1){const k=o.sk;k.x=x;k.y=this.h-y;k.scaleX=s*(o.sx||1);k.scaleY=s*(o.sy||1);k.color.a=a;k.updateWorldTransform(S.Physics.update);this.sr.premultipliedAlpha=true;const f=this.fade;if(!f){this.sr.draw(this.batch,k);return}const at=v=>k.data.slots.findIndex(q=>q.name===v),n=k.data.slots.length-1,i=at(f.from),j=at(f.to),e=f.top?Math.max(j,at(f.topTo)):j,B=this.batch;this.sr.draw(B,k,0,i-1);B.flush();if(f.x)this.shader.edge(...f.x);if(f.top)this.shader.top(...f.top);this.sr.draw(B,k,i,j);B.flush();this.shader.edge();if(e>j){this.sr.draw(B,k,j+1,e);B.flush()}this.shader.top();if(e<n)this.sr.draw(B,k,e+1,n)}
}

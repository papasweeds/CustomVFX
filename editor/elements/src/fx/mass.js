'use strict';
const PAR=require('../par.js'),own=l=>l.map(q=>{const t=tri(q,simplify);return{p:q.p,a:q.a,t}});
/* Mass rig: a silhouette is lumps minus holes of air. Every lump and every hole is a bone.
   The contour of each drawing is a mesh whose points are bound to the lump or hole that made that part of the edge, so bones really move the shape. */
const earcut=require('earcut').default||require('earcut');
/* a fan of n-2 triangles or nothing: Spine drops a mesh whose outline is not filled to the end */
function tri(q,simp){if(q.t)return q.t;const p0=q.p;if(q.raw)for(const m of[1,1.6,.6,2.4,.35,3.5]){q.p=m===1?p0:q.redo?q.redo(q.tol*m):simp(q.raw,q.tol*m);if(q.p.length>2){const t=earcut(q.p.flat());if(t.length/3===q.p.length-2)return t}}q.p=p0;for(let k=0;k<7;k++){const t=earcut(q.p.flat());if(t.length/3===q.p.length-2)return t;if(!t.length&&q.p.length<4)return[];if(k<6){
    // drop the flattest corner and try again
    let b=1e9,j=-1;for(let i=0;i<q.p.length;i++){const n=q.p.length,a=q.p[(i+n-1)%n],c=q.p[i],d=q.p[(i+1)%n],s=Math.abs((c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0]));if(s<b){b=s;j=i}}if(q.p.length<4)return[];q.p=q.p.filter((_,i)=>i!==j)}}globalThis.LOST=(globalThis.LOST||0)+1;return[]}
const r2=x=>Math.round(x*100)/100,r3=x=>Math.round(x*1000)/1000,r4=x=>Math.round(x*1e4)/1e4,N=i=>String(i+1).padStart(2,'0'),clamp=(x,a,b)=>x<a?a:x>b?b:x;
const smax=(v,k)=>{let m=-1e9;for(const a of v)if(a>m)m=a;if(m<-1e8)return m;let s=0;for(const a of v)s+=Math.exp((a-m)/k);return m+k*Math.log(s)};
/* field at one pose. P={l:[[x,y,r]],h:[[x,y,r]],lr:[light radius],lo:[[dx,dy]],sh:[dx,dy],k} */
const mass=(P,x,y)=>smax(P.l.map(q=>q[2]>0?q[2]-Math.hypot(x-q[0],y-q[1]):-1e9),P.k);
const air=(P,x,y)=>smax(P.h.map(q=>q[2]>0?q[2]-Math.hypot(x-q[0],y-q[1]):-1e9),P.kh||.8);
const body=(P,x,y)=>Math.min(mass(P,x,y),-air(P,x,y),P.floor===undefined?1e9:P.floor-y);
const spots=(L,x,y)=>L&&L.length?smax(L.map(q=>q[2]>.05?q[2]-Math.hypot(x-q[0],y-q[1]):-1e9),.8):-1e9;
const lit=(P,x,y)=>Math.min(-spots(P.xs,x,y),body(P,x+P.sh[0],y+P.sh[1]),body(P,x,y)-(P.inset||0),smax([...P.l.map((q,i)=>q[2]>0?P.lr[i]-Math.hypot(x-q[0]-P.lo[i][0],y-q[1]-P.lo[i][1]):-1e9),spots(P.xl,x,y)],.8));
/* marching squares -> closed loops */
function loops(f,box,px){const[x0,y0,x1,y1]=box,nx=Math.ceil((x1-x0)/px)+1,ny=Math.ceil((y1-y0)/px)+1,V=new Float64Array(nx*ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)V[j*nx+i]=(i===0||j===0||i===nx-1||j===ny-1)?-1:f(x0+i*px,y0+j*px)||-1e-9;
  const next=new Map(),pt=new Map(),key=(a,b)=>a<b?a*4+(b-a===1?0:1):b*4+(a-b===1?0:1);const P=(a,b)=>{const k=key(a,b);if(!pt.has(k)){const u=V[a]/(V[a]-V[b]),ax=a%nx,ay=(a/nx)|0,bx=b%nx,by=(b/nx)|0;pt.set(k,[x0+(ax+(bx-ax)*u)*px,y0+(ay+(by-ay)*u)*px])}return k};
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=b+nx,d=a+nx,q=[a,b,c,d],s=q.map(z=>V[z]>0);const cr=[];for(let e=0;e<4;e++)if(s[e]!==s[(e+1)%4])cr.push([e,s[e]]);if(!cr.length)continue;
    const E=e=>P(q[e],q[(e+1)%4]);// walk: solid on the left. leave edge = in->out, enter = out->in
    if(cr.length===2){const A=cr.find(z=>z[1]),B=cr.find(z=>!z[1]);next.set(E(A[0]),E(B[0]))}else{const m=(V[a]+V[b]+V[c]+V[d])/4>0;for(const z of cr)if(z[1])next.set(E(z[0]),E(m?(z[0]+1)%4:(z[0]+3)%4))}}
  const L=[];while(next.size){const s=next.keys().next().value;let k=s;const l=[];while(next.has(k)){l.push(pt.get(k));const n=next.get(k);next.delete(k);k=n}if(l.length>2)L.push(l)}return L}
const area=l=>{let a=0;for(let i=0;i<l.length;i++){const p=l[i],q=l[(i+1)%l.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
function simplify(l,tol){ // closed Douglas-Peucker from the two farthest points
  let i0=0,i1=0,d=-1;for(let i=0;i<l.length;i++){const e=Math.hypot(l[i][0]-l[0][0],l[i][1]-l[0][1]);if(e>d){d=e;i1=i}}d=-1;for(let i=0;i<l.length;i++){const e=Math.hypot(l[i][0]-l[i1][0],l[i][1]-l[i1][1]);if(e>d){d=e;i0=i}}
  const R=[...l.slice(i0),...l.slice(0,i0)],m=(i1-i0+l.length)%l.length,Q=[...R,R[0]],keep=new Uint8Array(Q.length);keep[0]=keep[m]=keep[Q.length-1]=1;const st=[[0,m],[m,Q.length-1]];
  while(st.length){const[a,b]=st.pop();let z=0,k=-1;const p=Q[a],q=Q[b],dx=q[0]-p[0],dy=q[1]-p[1],L=dx*dx+dy*dy;for(let i=a+1;i<b;i++){const u=L?clamp(((Q[i][0]-p[0])*dx+(Q[i][1]-p[1])*dy)/L,0,1):0,e=Math.hypot(Q[i][0]-p[0]-dx*u,Q[i][1]-p[1]-dy*u);if(e>z){z=e;k=i}}if(z>tol){keep[k]=1;st.push([a,k],[k,b])}}
  return Q.slice(0,-1).filter((_,i)=>keep[i])}
const inside=(p,l)=>{let c=false;for(let i=0,j=l.length-1;i<l.length;j=i++)if((l[i][1]>p[1])!==(l[j][1]>p[1])&&p[0]<(l[j][0]-l[i][0])*(p[1]-l[i][1])/(l[j][1]-l[i][1])+l[i][0])c=!c;return c};
/* outer loops with their holes joined by a hair cut -> simple polygons */
function pieces(L0,minA,tol,tm){const L=tol?L0.filter(l=>Math.abs(area(l))>minA).map(l=>simplify(l,Math.min(tol,Math.max(tm||0,.03*Math.sqrt(Math.abs(area(l))))))).filter(l=>l.length>2):L0;const O=L.map(l=>({l,a:area(l)})).filter(q=>Math.abs(q.a)>minA),sg=O.length?Math.sign(O.reduce((m,q)=>Math.abs(q.a)>Math.abs(m.a)?q:m).a):1,out=O.filter(q=>Math.sign(q.a)===sg).map(q=>({p:q.l,a:Math.abs(q.a),h:[]}));
  for(const q of O)if(Math.sign(q.a)!==sg){const o=out.filter(z=>inside(q.l[0],z.p)).sort((a,b)=>a.a-b.a)[0];if(o)o.h.push(q.l)}
  return out.map(o=>{let p=o.p;o.h.sort((a,b)=>Math.min(...a.map(z=>z[0]))-Math.min(...b.map(z=>z[0])));for(const h of o.h){let b=[1e9,0,0];const cross=(A,B)=>{const T=[p,...o.h];for(const l of T)for(let i=0;i<l.length;i++){const C=l[i],D=l[(i+1)%l.length];if(C===A||D===A||C===B||D===B)continue;const s=(P,Q,R)=>(Q[0]-P[0])*(R[1]-P[1])-(Q[1]-P[1])*(R[0]-P[0]);if(s(A,B,C)*s(A,B,D)<0&&s(C,D,A)*s(C,D,B)<0)return true}return false};
      const Z=[];h.forEach((c,i)=>p.forEach((d,j)=>Z.push([Math.hypot(c[0]-d[0],c[1]-d[1]),i,j])));Z.sort((a,c)=>a[0]-c[0]);b=Z.find(z=>!cross(h[z[1]],p[z[2]]))||Z[0];const[,i,j]=b;p=[...p.slice(0,j+1),...h.slice(i),...h.slice(0,i+1),...p.slice(j)]}
    return{p,a:o.a,redo:tol?t=>{const z=pieces(L0,minA,t,tm).filter(q=>Math.abs(q.a-o.a)<o.a*.12+2).sort((m,n)=>Math.hypot(m.p[0][0]-p[0][0],m.p[0][1]-p[0][1])-Math.hypot(n.p[0][0]-p[0][0],n.p[0][1]-p[0][1]))[0];return z?z.p:p}:null}})}
const stout=q=>{let l=0;for(let i=0;i<q.p.length;i++){const a=q.p[i],b=q.p[(i+1)%q.p.length];l+=Math.hypot(a[0]-b[0],a[1]-b[1])}return 2*q.a/l};
const good=(q)=>{const l0=globalThis.LOST||0,ok=tri({...q},simplify).length>0;globalThis.LOST=l0;return ok};
/* an outline with many holes that cannot be filled in one go is cut into tiles that overlap a little */
function tiles(best,box,px,f,minA,tol){let out=[];for(const[nx,ny]of[[2,1],[2,2],[3,2],[4,3],[5,4]]){out=[];let lost=0;const w=(box[2]-box[0])/nx,h=(box[3]-box[1])/ny;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let r=null;for(let k=0;k<4;k++){const e=px*(3+.4*k),b=[box[0]+i*w-(i?e:0),box[1]+j*h-(j?e:0),box[0]+(i+1)*w+(i<nx-1?e:0),box[1]+(j+1)*h+(j<ny-1?e:0)],q=pieces(loops(f,b,px),minA,tol).map(z=>({...z,raw:z.p,tol})).filter(z=>z.p.length>2),bad=q.filter(z=>!good(z)).length;if(!r||bad<r.bad)r={q,bad};if(!bad)break}out.push(...r.q);lost+=r.bad}if(!lost)return out.sort((a,b)=>b.a-a.a)}return out.filter(good)}
/* which bones own this point of the edge */
function owners(P,p,light){const L=P.l.map((q,i)=>[['l',i],q[2]>0?q[2]-Math.hypot(p[0]-q[0],p[1]-q[1]):-1e9]),q2=light?[p[0]+P.sh[0],p[1]+P.sh[1]]:p,Hh=(z)=>P.h.map((q,i)=>[['h',i],q[2]>0?q[2]-Math.hypot(z[0]-q[0],z[1]-q[1]):-1e9]);
  const m=smax(L.map(z=>z[1]),P.k),H=Hh(p).concat(light?Hh(q2):[]),a=H.length?smax(H.map(z=>z[1]),.8):-1e9;let W=[];const soft=(A,k,s)=>{const t=Math.max(...A.map(z=>z[1]));for(const z of A){const w=Math.exp((z[1]-t)/k);if(w>.12)W.push([z[0],w*s])}};
  const near=1.2,eh=Math.abs(a),em=Math.abs(m),wh=a>-1e8?clamp(1-(eh-(light?0:0))/near,0,1):0,wm=light?(wh>0?.0:1):clamp(1-em/near,0,1);if(wh+wm<=0){soft(L,P.k,1)}else{if(wh>0)soft(H,1,wh);if(wm>0)soft(L,P.k,wm)}
  const M=new Map();for(const[k,w]of W){const n=k[0]+k[1];M.set(n,[k,(M.get(n)||[k,0])[1]+w])}W=[...M.values()].sort((a,b)=>b[1]-a[1]).slice(0,3);const s=W.reduce((a,z)=>a+z[1],0);return W.map(z=>[z[0],z[1]/s])}
/* model:{name,poses:[P],times:[sec],dur,scale,origin,tones:{shade,light},smooth} -> Spine json */
function build(M){const S=M.scale,O=M.origin,D=M.poses.length,bones=[{name:'root'},{name:'fx',parent:'root'},{name:'air',parent:'fx'}],ix={},T=M.times;
  const X=p=>[(p[0]-O[0])*S,(O[1]-p[1])*S],nl=M.poses[0].l.length,nh=M.poses[0].h.length,ref={},anim={bones:{},slots:{}};
  const peak=M.peak||0,mk=(kind,i)=>{const n=(kind==='l'?'lump_':'hole_')+N(i),K=M.poses.map(P=>P[kind][i]);let q=K[peak];if(!(q[2]>0))q=K.find(z=>z[2]>.5);if(!q)return;const R=Math.max(q[2],1)*S;ref[kind+i]={R};ix[kind+i]=bones.length;const x0=X(q);bones.push({name:n,parent:kind==='l'?'fx':'air',length:r2(R),x:r2(x0[0]),y:r2(x0[1]),color:kind==='l'?'ffc04dff':'4db8ffff'});
    const first=K.findIndex(z=>z[2]>.2),tr=[],sc=[];K.forEach((z,d)=>{const s=Math.max(.02,z[2]*S/R),p=X(z[2]>.2||first<0?z:K[Math.max(first,0)]);const c=M.smooth?{}:{curve:'stepped'};tr.push({time:r4(T[d]),x:r2(p[0]-x0[0]),y:r2(p[1]-x0[1]),...c});sc.push({time:r4(T[d]),x:r3(s),y:r3(s),...c})});anim.bones[n]={translate:tr,scale:sc}};
  for(let i=0;i<nl;i++)mk('l',i);for(let i=0;i<nh;i++)mk('h',i);
  const slots=[],att={},used={};let verts=0,n0=0;const box=M.box;M={...M,px:PAR.px(M.px||.5)};
  for(const[tone,fn0,z]of[['shade',body,0],...(M.poses[0].fd?[['deep',lit,1]]:[]),['light',lit,1]]){const by=[];M.poses.forEach((P,d)=>{by.push(PAR.step(()=>{const fn=tone==='shade'?(P.fb?(_,x,y)=>P.fb(x,y):fn0):tone==='deep'?(_,x,y)=>P.fd(x,y):(P.fl?(_,x,y)=>P.fl(x,y):fn0);let best=[],bl=99;for(let k=0,m=PAR.draft()?1:6;k<m&&bl;k++){const bx=[box[0]-.17*k,box[1]-.11*k,box[2],box[3]],q0=pieces(loops((x,y)=>fn(P,x,y),bx,M.px||.5),M.minArea||1.2,M.tol||.16,M.tolMin).map(q=>({...q,raw:q.p,tol:M.tol||.16})).filter(q=>q.p.length>2&&(!M.stout||stout(q)>M.stout)).sort((a,b)=>b.a-a.a).slice(0,M.maxPieces||14),l0=globalThis.LOST||0;q0.forEach(q=>tri({...q},simplify));const l=(globalThis.LOST||0)-l0;globalThis.LOST=l0;if(l<bl){bl=l;best=q0}}if(bl&&!PAR.draft())best=tiles(best,box,M.px||.5,(x,y)=>fn(P,x,y),M.minArea||1.2,M.tol||.16);return own(best)},[],T[d],d+1<T.length?T[d+1]:M.dur))});
    const ns=Math.max(...by.map(b=>b.length));for(let s=0;s<ns;s++){const sn=tone+'_'+N(s),A={},key=[];by.forEach((pc,d)=>{const q=pc[s],nm=sn+'_d'+N(d);if(q){let t=tri(q,simplify);if(t.length){const bx=[Math.min(...q.p.map(z=>z[0])),Math.min(...q.p.map(z=>z[1])),Math.max(...q.p.map(z=>z[0])),Math.max(...q.p.map(z=>z[1]))],P=M.poses[d],v=[];
          for(const p of q.p){const w=owners(P,p,tone!=='shade').filter(z=>ix[z[0][0]+z[0][1]]!==undefined),x=X(p),sum=w.reduce((a,z)=>a+z[1],0);v.push(w.length);for(const[k,ww]of w){const kk=k[0]+k[1],c=X(P[k[0]][k[1]]),sc=Math.max(.02,P[k[0]][k[1]][2]*S/ref[kk].R);v.push(ix[kk],r3((x[0]-c[0])/sc),r3((x[1]-c[1])/sc),r4(ww/sum))}}
          const n=q.p.length,E=[];for(let i=0;i<n;i++)E.push(i*2,((i+1)%n)*2);const sen=new Set();for(let i=0;i<n;i++)sen.add(Math.min(i,(i+1)%n)+','+Math.max(i,(i+1)%n));for(let i=0;i<t.length;i+=3)for(const[a,b]of[[t[i],t[i+1]],[t[i+1],t[i+2]],[t[i+2],t[i]]]){const k=Math.min(a,b)+','+Math.max(a,b);if(!sen.has(k)){sen.add(k);E.push(a*2,b*2)}}
          A[nm]={type:'mesh',path:'tone',uvs:q.p.flatMap(p=>[r4(.1+.8*(p[0]-bx[0])/(bx[2]-bx[0]||1)),r4(.1+.8*(p[1]-bx[1])/(bx[3]-bx[1]||1))]),triangles:t,vertices:v,hull:n,edges:E,width:32,height:32};verts+=n;n0++;key.push([d,nm]);return}}key.push([d,null])});
      if(!key.some(k=>k[1]))continue;att[sn]=A;const kk=[];let last;key.forEach(([d,nm])=>{if(nm!==last)kk.push({time:r4(T[d]),...(nm?{name:nm}:{})});last=nm});if(kk[kk.length-1].name)kk.push({time:r4(M.dur)});if(kk[0].time>0)kk.unshift({time:0});anim.slots[sn]={attachment:kk};slots.push({name:sn,bone:'fx',color:(M.pal||{shade:'#a6a6a6',light:'#e6e6e6'})[tone].slice(1)+'ff',...(key[peak][1]?{attachment:key[peak][1]}:{})})}}
  // full length
  anim.bones.fx={translate:[{time:0},{time:r4(M.dur)}]};
  const b=X([box[0],box[3]]),c=X([box[2],box[1]]);return{json:{skeleton:{spine:'4.2.43',x:r2(b[0]),y:r2(b[1]),width:r2(c[0]-b[0]),height:r2(c[1]-b[1]),fps:60,images:'./images/'},bones,slots,skins:[{name:'default',attachments:att}],animations:{play:anim}},stats:{bones:bones.length,slots:slots.length,meshes:n0,verts}}}
module.exports={tiles,build,body,lit,loops,pieces,simplify,smax};

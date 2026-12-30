/* поля модели (больше 0 внутри, строки сверху вниз) -> Spine 4.2: одна лестница точек на тон, ступенчатые ключи 24 к/с. Лестница из движка огня */
'use strict';
const S=200,r1=x=>Math.round(x*10)/10,r4=x=>Math.round(x*1e4)/1e4;
/* отрезки "внутри" на строке высоты y */
function spans(F,g,y){const{nx,ny}=g;let fj=(y-g.y)/g.px-.5;fj=fj<0?0:fj>ny-1.001?ny-1.001:fj;const j=fj|0,q=fj-j,o=j*nx,out=[];let p=F[o]*(1-q)+F[o+nx]*q,on=p>0?g.x:null;
 for(let i=1;i<nx;i++){const v=F[o+i]*(1-q)+F[o+nx+i]*q;if((v>0)!==(p>0)){const x=g.x+(i-.5+p/(p-v))*g.px;if(v>0)on=x;else{out.push([on,x]);on=null;}}p=v;}
 if(on!==null)out.push([on,g.x+nx*g.px]);return out;}
/* Каждый кадр режется на вертикальные ленты по строкам; лента это ряд ступеней (левая точка, правая точка).
   Ленты сшиты через точки нулевой ширины, поэтому весь огонь это одна лестница с постоянной сеткой. */
const ov=(a,b)=>Math.min(a[1],b[1])-Math.max(a[0],b[0]);
const LAP=.0012; // нахлёст лент на стыках, чтобы между ними не было щелей
function chains(F,g,dy){const n=Math.round(g.ny*g.px/dy),done=[];let live=[];
 for(let k=0;k<=n;k++){const y=g.y+k*dy,row=spans(F,g,y).filter(s=>s[1]-s[0]>.004),up=live.map(()=>[]),dn=row.map(()=>[]);
  live.forEach((c,i)=>row.forEach((b,j)=>{if(ov(c.s,b)>0){up[i].push(j);dn[j].push(i);}}));const next=new Array(row.length).fill(null),cut=(S,L,q,a)=>{const i=L.indexOf(q);return[i?(S[L[i-1]][1]+S[q][0])/2:a[0],i<L.length-1?(S[q][1]+S[L[i+1]][0])/2:a[1]];},LS=live.map(c=>c.s);
  live.forEach((c,i)=>{if(up[i].length===1&&dn[up[i][0]].length===1){const j=up[i][0];c.r.push([row[j][0],row[j][1],y]);c.s=row[j];next[j]=c;return;}
   if(up[i].length)c.link=1;if(!up[i].length){const m=(c.s[0]+c.s[1])/2;c.r.push([m,m,y-dy*.4]);}
   else{const b=up[i].length===1?row[up[i][0]]:null;if(b){const z=cut(LS,dn[up[i][0]],i,b);c.r.push([z[0],z[1],y+LAP]);};}
   if(up[i].length>1)for(const j of up[i])if(dn[j].length>1){const a=cut(row,up[i],j,LS[i]),b=cut(LS,dn[j],i,row[j]);const z=[[a[0],a[1],y-dy-LAP],[b[0],b[1],y+LAP]];z.link=1;done.push(z);}
   if(c.link)c.r.link=1;done.push(c.r);});
  row.forEach((b,j)=>{if(next[j])return;const c={s:b,r:[],link:dn[j].length?1:0};if(dn[j].length===0){if(k){const m=(b[0]+b[1])/2;c.r.push([m,m,y-dy*.6]);}}
   else if(dn[j].length===1){const p=dn[j][0],z=cut(row,up[p],j,LS[p]);c.r.push([z[0],z[1],y-dy-LAP]);}
   else{/* слияние: ленты снизу уже дотянуты до этой строки */}
   c.r.push([b[0],b[1],y]);next[j]=c;});
  live=next;}
 for(const c of live){if(c.link)c.r.link=1;done.push(c.r);}return done;}
/* лишние ступени убираем, пока обе стороны уходят от контура меньше чем на tol */
function thin(r,tol){const n=r.length;if(n<3)return r;const keep=new Uint8Array(n);keep[0]=keep[n-1]=1;const st=[[0,n-1]];
 const D=(p,a,b,i)=>{const dx=b[i]-a[i],dy=b[2]-a[2],l=Math.hypot(dx,dy)||1;return Math.abs((p[i]-a[i])*dy-(p[2]-a[2])*dx)/l;};
 while(st.length){const[a,b]=st.pop();let m=0,k=-1;for(let i=a+1;i<b;i++){const d=Math.max(D(r[i],r[a],r[b],0),D(r[i],r[a],r[b],1));if(d>m){m=d;k=i;}}if(m>tol){keep[k]=1;st.push([a,k],[k,b]);}}
 return r.filter((_,i)=>keep[i]);}
let MIN=.0009;function ladder(F,g,dy,tol){const out=[];const cs=chains(F,g,dy).map(r=>{let w=0;for(const q of r)w=Math.max(w,q[1]-q[0]);return[r,w*(r[r.length-1][2]-r[0][2])];}).filter(c=>c[1]>MIN||c[0].link).map(c=>thin(c[0],tol));
 const pt=(a)=>{const m=(a[0]+a[1])/2;return[m,m,a[2]];};
 for(const r of cs){if(r[0][1]-r[0][0]>1e-6)out.push(pt(r[0]));out.push(...r);const e=r[r.length-1];if(e[1]-e[0]>1e-6)out.push(pt(e));}
 return out;}
function mesh(Fs,g,q,dy=.0055,min=.0009){MIN=min;let L=Fs.map(F=>ladder(F,g,dy,.0027/q)),N=0;for(const l of L)N=Math.max(N,l.length);if(N>420)L=Fs.map(F=>ladder(F,g,dy,.0027/q*Math.min(1.7,Math.sqrt(N/420))));N=0;/* сложный контур: чуть грубее, отклонение меньше точки экрана */for(const l of L)N=Math.max(N,l.length);if(!N)return[];N=Math.max(N,2);
 let last=null;for(const l of L)if(l.length){last=l[0];break;}
 return L.map(l=>{const e=l.length?l[l.length-1]:last,p=[(e[0]+e[1])/2,(e[0]+e[1])/2,e[2]];if(l.length)last=l[l.length-1];while(l.length<N)l.push(p);return l;});}
/* вершины: левая сторона снизу вверх, правая сверху вниз */
function verts(l){const L=[],R=[];for(const c of l){L.push([c[0],c[2]]);R.push([c[1],c[2]]);}return L.concat(R.reverse()).flatMap(p=>[r1(p[0]*S),r1(p[1]*S)]);}
function topo(n){const t=[],uv=[],N=2*n;for(let i=0;i<n-1;i++){const A=N-1-i;t.push(i,i+1,A,i+1,A-1,A);}for(let i=0;i<n;i++)uv.push(.1,r4(.98-.96*i/(n-1)));for(let i=n-1;i>=0;i--)uv.push(.9,r4(.98-.96*i/(n-1)));return{t,uv};}

const U=1.25; // единиц Spine на точку примера
module.exports=function(o){const{w,h,scale,frames,fps=24,loop}=o,n=frames.length,px=U/scale/S,g={x:-w*px/2,y:0,px,nx:w,ny:h};
 const flip=F=>{const a=new Float32Array(w*h);for(let j=0;j<h;j++)a.set(F.subarray((h-1-j)*w,(h-j)*w),j*w);return a};
 const J={skeleton:{hash:' ',spine:'4.2.43',x:r1(g.x*S),y:0,width:r1(w*px*S),height:r1(h*px*S),images:'./images/',audio:''},bones:[{name:'root'},{name:'ctrl',parent:'root'}],slots:[],skins:[{name:'default',attachments:{}}],animations:{}},anim={attachments:{default:{}}},att=J.skins[0].attachments,stat={verts:0};
 const area=frames.map(f=>{let s=0;for(const v of f[o.tones[0].key])if(v>0)s++;return s}),f0=area.indexOf(Math.max(...area));
 for(const t of o.tones){const all=mesh(frames.map(f=>flip(f[t.key])),g,o.q||1.3);if(!all.length)continue;const N=all[0].length,tp=topo(N),base=verts(all[f0]),e=[];for(let i=0;i<2*N;i++)e.push(2*i,2*((i+1)%(2*N)));
  J.slots.push({name:t.name,bone:'ctrl',color:t.color+'ff',attachment:t.name});att[t.name]={[t.name]:{type:'mesh',path:'tone',uvs:tp.uv,triangles:tp.t,vertices:base,hull:2*N,edges:e,width:16,height:16}};
  const keys=[];for(let f=0;f<=n;f++){const v=verts(all[loop?f%n:Math.min(f,n-1)]).map((x,i)=>r1(x-base[i]));let a=0,b=v.length;while(a<b&&!v[a])a++;while(b>a&&!v[b-1])b--;const k={time:+(f/fps).toFixed(6)};if(f<n)k.curve='stepped';if(b>a){a&=~1;if(b&1)b++;if(a)k.offset=a;k.vertices=v.slice(a,b)}keys.push(k)}
  anim.attachments.default[t.name]={[t.name]:{deform:keys}};stat.verts+=2*N}
 J.animations[loop?'loop':'play']=anim;stat.kb=Math.round(JSON.stringify(J).length/1024);return{json:J,stat}};
Object.assign(module.exports,{mesh,verts,topo,S,U,r1});

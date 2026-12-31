'use strict';
/* curl: coil of smoke. tristar: three needles and a torn ring. halo: burst, soft ring, lightning. crescents: full screen, two blades cross. */
const C=require('./cloud.js'),Fl=require('./flow.js'),M=require('./merge.js'),Kit=require('./kit.js');
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},lp=(a,b,u)=>a+(b-a)*u,PI=Math.PI,D=PI/180,eo=(a,b,x,p=3)=>1-Math.pow(1-cl((x-a)/(b-a)),p);
function rng(s){let a=(s*7919+13)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const bell=(s,p=1,e=1)=>Math.pow(Math.sin(PI*Math.pow(lp(.015,.985,cl(s)),p)),e);
const pack=(ids,X,ch,o)=>({ids,W:256,H:180,fps:24,X,tm:X.map((_,t)=>t),taper:1,st:X.map(()=>[]),sl:X.map(()=>[]),cr:X.map(()=>[]),ct:X.map(()=>[]),...ch,...o});
const count=j=>{let m=0,v=0;for(const s of Object.values(j.skins[0].attachments))for(const a of Object.values(s))if(a.uvs){m++;v+=a.uvs.length/2}return{bones:j.bones.length,slots:j.slots.length,meshes:m,verts:v}};
const P2=(o,k,d)=>((o.pal||{})[k]||d).replace('#','');
function fl(F,o,pal,glow){return Fl.make(F,{...o,glow,size:1,pal:{...pal,...(o.pal||{})}}).json}



/* ---- curl: smoke winds upwards out of one point. A thick bud leans over into a hook, its bends run up and grow wider, the head tears first, then every bend is left as a thin sickle.
   Every row is one bend followed through time: [drawing, x, height, half width]; edit a row to move or swell that bend ---- */
const BENDS=[['base',[0,0,0,8],[3,0,0,9.5],[6,0,0,7],[11,0,0,5.5],[14,0,0,3],[17,1,6,1],[20,2,8,0]],
 ['low_right',[0,0,14,8],[3,0,16,9.5],[7,1,14,6.5],[11,3,15,5.5],[14,6,20,5],[17,5,28,4.5],[20,5,31,3],[23,5,33,1.5],[26,5,33,-1.3]],
 ['low_left',[0,0,26,8.5],[3,0,30,10],[7,-1,28,5.5],[11,-7,40,7],[14,-17,52,7.5],[17,-29,68,6.5],[20,-32,76,4.5],[23,-33,80,1.5],[26,-33,80,-1.3]],
 ['mid_right',[0,0,42,10],[3,2,48,11],[6,3,48,6.5],[8,8,62,6.5],[11,20,92,10.5],[14,33,108,10.5],[17,45,126,7.5],[20,49,136,4.6],[23,51,141,1.5],[26,51,141,-1.3]],
 ['mid_left',[0,0,58,13],[3,1,66,13],[4.5,-1,76,9],[6,-11,92,8.5],[8,-23,124,12.5],[11,-34,150,14],[14,-46,168,12.5],[17,-57,186,8.5],[20,-63,197,4.8],[23,-66,203,1.5],[26,-66,203,-1.3]],
 ['high_right',[0,2,76,16],[1.5,3,88,15],[3,12,112,16],[4.5,20,134,15.5],[6,28,172,13.5],[8,44,208,13.5],[11,61,232,10.5],[14,68,244,6.5],[17,72,252,3.4],[20,74,257,-1.5]],
 ['head_left',[0,-3,98,18],[1.5,-26,136,23],[3,-40,190,20],[4.5,-43,216,18],[6,-50,252,16.5],[8,-63,275,12],[11,-76,290,6.8],[14,-84,299,3],[17,-88,304,-1.5]],
 ['head_top',[0,-1,114,15],[1.5,0,190,21],[3,1,244,13],[4.5,-2,272,8.5],[6,-10,306,6.5],[8,-16,324,2.6],[11,-20,334,-1],[14,-22,338,-2]],
 ['head_right',[0,0,124,8],[1.5,25,178,13],[3,33,226,14],[4.5,35,244,13],[6,43,268,12],[8,52,287,9.5],[11,57,300,6.2],[14,61,308,2.6],[17,63,312,-1.5]],
 ['tip',[0,0,134,0],[1.5,27,146,0],[3,18,196,0],[4.5,18,214,0],[6,27,240,0],[8,37,260,0],[11,44,274,0],[14,50,284,0]]];
function curl(o){const SW=o.sway==null?1:o.sway,HI=o.high||1,FAT=o.fat||1,Lf=27,X=[],K=8,U=.485,at=(R,t)=>{const k=R.slice(1),n=k.length;if(t<=k[0][0])return k[0].slice(1);if(t>=k[n-1][0])return k[n-1].slice(1);let i=0;while(k[i+1][0]<t)i++;const a=k[Math.max(0,i-1)],b=k[i],c=k[i+1],d=k[Math.min(n-1,i+2)],h=c[0]-b[0],f=(t-b[0])/h;return[1,2,3].map(q=>{const s=(c[q]-b[q])/h,l=i?(b[q]-a[q])/(b[0]-a[0]):s,r=i+2<n?(d[q]-c[q])/(d[0]-c[0]):s,m=(u,v)=>u*v<=0?0:2*u*v/(u+v),m0=i?m(l,s):s,m1=i+2<n?m(s,r):0,f2=f*f,f3=f2*f;return(2*f3-3*f2+1)*b[q]+(f3-2*f2+f)*h*m0+(3*f2-2*f3)*c[q]+(f3-f2)*h*m1})};
  for(let t=0;t<Lf;t++){const B=BENDS.map(R=>at(R,t)),n=B.length,P=[],thin=.62*ss(4,9,t),gap=3.7*ss(12,20,t),T=lp(.5,.8,ss(3,11,t));
    const tan=i=>{const a=B[Math.max(0,i-1)],c=B[Math.min(n-1,i+1)],g=ss(1,4,t),k=i===7?[lp(.6,.72,g),.35]:i===8?[.3,.95]:i>0&&i<7?[lp(.5,.16,g),T]:[.9,.9];return[(c[0]-a[0])*k[0],(c[1]-a[1])*k[1]]};
    for(let i=0;i<n-1;i++){const b=B[i],c=B[i+1],ta=tan(i),tb=tan(i+1),head=i>5?ss(5.5,11,t)*3.4*(1-.5*thin):0;for(let m=0;m<K+(i===n-2);m++){const f=m/K,f2=f*f,f3=f2*f,p=[0,1].map(q=>(2*f3-3*f2+1)*b[q]+(f3-2*f2+f)*ta[q]+(3*f2-2*f3)*c[q]+(f3-f2)*tb[q]),s=Math.pow(Math.sin(PI*f),2),w=lp(b[2],c[2],i===n-2?Math.pow(f,1.35):f*f*(3-2*f))*(1-(i>1?thin:thin*.4)*s)-(gap+head)*s;P.push([128+p[0]*U*SW,180-p[1]*U*HI,Math.max(-.6,w*U*FAT)])}}
    X.push([P])}
  return pack(['ribbon'],X,{},{origin:[128,180],kind:'smoke',peak:7,px:.4,tol:.14,shade:4.6*(o.shade||1),H:200})}
/* ---- tristar: three needles and a ring that is torn into dashes ---- */
function tristar(o){const NP=o.points||3,LK=o.len||1,RK=o.ring||1,Lf=16,X=[],A=(NP===3?[[90,86,6.2],[-30,60,5.4],[210,60,5.4]]:[...Array(NP)].map((_,i)=>[90-360/NP*i,NP%2===0&&i%2===0||!i?86:60,!i?6.2:5.4])).map(a=>[a[0],a[1]*LK,a[2]]),ids=[...A.map((_,i)=>'needle_'+(i+1)),'ring_1','ring_2','ring_3','inner'],T0=2;
  for(let t=0;t<Lf;t++){const F=[];A.forEach(([a,L,w],i)=>{const g=eo(-.4,3,t-(i?.5:0),2.4),P=[],tl=.34*ss(1.6,3.4,t)+.45*ss(3.2,13,t),hd=g*(1+.012*t),R0=t<3?0:RK*(lp(3,25,eo(.3,5,t,2.5))+.35*t)/L;for(let m=0;m<23;m++){const v=m/22,r=lp(Math.max(tl,R0),hd,v)*L,z=r/L,w0=w*Math.pow(1-v,1.05)*(1-.75*ss(2.2,5,t))*bell(lp(.12,1,v),.5,.3)*(t<1.5?1.15:1)*(1-ss(8,14.6,t)),cut=ss(2.6,7,t)*3.1*Math.pow(.5+.5*Math.sin(z*23+i*2),1.1),tip=ss(3,5,t)*2.5*bell(v,3.4,2)*(1-ss(6,15,t));P.push([128+Math.cos(a*D)*r,90-Math.sin(a*D)*r,Math.max(-.5,Math.max(w0,tip)-cut*(1-.85*bell(v,3.4,2)))])}F.push(P)});
    const R=RK*(lp(3,25,eo(.3,5,t,2.5))+.35*t);for(let i=0;i<3;i++){const P=[],b=t-1;for(let m=0;m<17;m++){const v=m/16,a=(30+120*i+lp(-4,124,v))*D,w=b<0?0:3.1*(1-.62*ss(1,4,b))*(1-ss(8,13.5+i*.4,t)),cut=ss(1.6,8,b)*2.4*Math.pow(.5+.5*Math.sin(a*9+i*1.7+Math.sin(a*4)),1.2);P.push([128+Math.cos(a)*R,90-Math.sin(a)*R,b<0?0:Math.max(-.5,w-cut)])}F.push(P)}
    {const P=[],b=t-1.5,r=RK*lp(2,13,eo(-.5,5,b,2));for(let m=0;m<19;m++){const v=m/18,a=lp(-20,300,v)*D+b*.09;P.push([128+Math.cos(a)*r,90-Math.sin(a)*r,b<0?0:Math.max(-.5,1.9*(1-ss(2,8.5,b))*bell(v,1,.4)-ss(1,6,b)*1.6*Math.pow(.5+.5*Math.sin(a*5),1.3))])}F.push(P)}
    X.push(F)}
  return pack(ids,X,{},{origin:[128,90],peak:3,edge:.9,gw:16,gr:5,px:.36,tol:.13,K:.12,glowCut:1})}
/* ---- halo: a wide star bursts, breaks into ticks of light, leaves a soft ring with blue sparks inside; lightning flares beside it. Angles in degrees, radius in units: [start, drawings, [[angle, radius]..], half width] ---- */
/* One clock for the whole halo, in drawings: 0 charge, 2 burst, 3 peak and ring, discharges on 3, 5 and 8, all fades from 6.3 to 13.4.
   grow(t): everything thrown out by the burst (ring, ticks, sparks, lightning) moves by it. fade(t): everything dies by it */
const HT=14,grow=t=>eo(2.5,8,t,2.3),fade=t=>1-ss(6.3,13.4,t),RAD=t=>lp(15,40,grow(t));
const BOLTS=[[-.3,2.3,[[88,37],[108,46],[118,53],[131,44],[146,44],[156,38]],1.7],[-.3,2.3,[[24,46],[42,41],[52,45],[64,36]],1.2],[-.3,2.3,[[190,50],[201,42],[207,55],[222,50],[236,45],[246,53],[259,46],[270,47]],1.8],
 [2.7,1.9,[[176,46],[188,53],[204,50],[219,49],[231,43],[242,46]],1.7],[2.7,1.9,[[286,44],[297,51],[305,43],[312,48],[300,41]],1.5],[2.7,1.9,[[74,46],[86,40],[97,44],[106,38]],1.1],
 [4.7,1.9,[[148,41],[160,54],[178,61],[193,55],[206,58],[217,50],[228,55],[238,47]],1.9],[4.7,1.9,[[318,43],[327,57],[336,52],[330,41],[316,48],[304,55],[296,46],[284,50]],1.8],
 [7.7,3.1,[[126,60],[137,68],[148,56],[163,60],[180,52],[196,56],[208,66],[219,58],[212,49]],1.8],[7.7,3.1,[[20,46],[32,58],[22,66],[8,63],[-6,68],[-20,60],[-31,63]],1.9]];
// the coloured rim of the lightning is half transparent: a soft halo instead of an outline
function veil(j,k){const h=c=>c.slice(0,6)+Math.round(parseInt(c.slice(6)||'ff',16)*k).toString(16).padStart(2,'0');for(const z of j.slots)if(/edge/.test(z.name)){z.color=h(z.color||'ffffffff');const a=(j.animations.play.slots||{})[z.name];if(a&&a.rgba)a.rgba.forEach(q=>q.color=h(q.color))}return dark(j,{speed:SP})}
let SP=1;
// between two flashes the glow of a ribbon is off, it must not fade over the pause
function dark(j,o){const f=1/24/o.speed;for(const[n,z]of Object.entries(j.animations.play.slots))if(/glow/.test(n)&&z.rgba){const K=[];z.rgba.forEach((k,i,A)=>{const nx=A[i+1];if(nx&&nx.time-(k.time||0)>2.5*f){K.push({...k,curve:'stepped'},{time:Math.round(((k.time||0)+f)*1e4)/1e4,color:k.color.slice(0,6)+'00',curve:'stepped'})}else K.push(k)});z.rgba=K}return j}
const LANE=[0,1,2,0,1,2,0,1,0,1];// three ribbons take turns
function bolts(o){const Lf=HT,X=[],q=rng(o.seed||6),N=71,J=BOLTS.map(()=>[...Array(3)].map(()=>[...Array(64)].map(()=>q()*2-1)));
  for(let t=0;t<Lf;t++)X.push([0,1,2].map(slot=>{const i=BOLTS.findIndex((z,n)=>LANE[n]===slot&&t-z[0]>=0&&t-z[0]<z[1]);if(i<0)return[...Array(N)].map(()=>[128,90,-.6]);const[b0,l,A,w]=BOLTS[i];const b=t-b0,on=b>=0&&b<l,f=Math.min(2,Math.floor(Math.max(0,b))),j=J[i][0].map((a,z)=>lp(a,J[i][1][z],.16*b)),life=(o.bolt==null?1:o.bolt)*lp(1,.35,ss(.35,1,b/l))*lp(.55,1,fade(t)),P=[],C=[];/* corners: every span gets a kink; points beside each corner keep it sharp */
    A.forEach(([a,r],k)=>{const g=(a+j[k]*2.2)*D,R=r+j[k+20]*2.2,zz=(o.ring||1)*(b0<0?lp(1.04,.9,t/2):lp(.42,1,RAD(t)/40)),p=[Math.cos(g)*R*zz*1.06,Math.sin(g)*R*zz*.94];if(k){const z=C[C.length-1],m=.36+.28*Math.abs(j[k+30]),dx=p[0]-z[0],dy=p[1]-z[1],s=j[k+40]*.2;C.push([lp(z[0],p[0],m)-dy*s,lp(z[1],p[1],m)+dx*s])}C.push(p)});
    const V=[];C.forEach((c,k)=>{for(const e of[-.2,0,.2]){const z=C[k+Math.sign(e)];if(e&&!z)continue;V.push(e?[lp(c[0],z[0],Math.abs(e)),lp(c[1],z[1],Math.abs(e))]:C[k-1]&&C[k+1]?[0,1].map(q=>lp(c[q],(C[k-1][q]+C[k+1][q])/2,.1)):c)}});const last=b>l-1.4;
    for(let m=0;m<N;m++){const c=V[Math.min(m,V.length-1)],v=Math.min(1,m/(V.length-1)),k=Math.floor(m/3),fat=lp(.5,.85,Math.abs(j[(k*7+3)%64]))*(m%3===1?1.3:1),hole=n=>n>0&&j[(n*5+11)%64]>(last?.35:.86);P.push([128+c[0],90-c[1],!on||m>=V.length?-.6:Math.max(-.6,w*fat*bell(lp(.06,.94,v),1,.4)*life*(m%3===1&&hole(k)?.75:m%3===0&&hole(k-1)?.75:1)-(m%3===2&&hole(k)?2.6:0))])}return P}));
  return pack(['bolt_1','bolt_2','bolt_3'],X,{},{origin:[128,90],peak:0,edge:1.9,gw:22,gr:8,px:.3,tol:.12,K:.08,glowCut:1})}
// star: few uneven spikes with straight sides. [angle, length, half width at the root]
const STAR=[[96,43,9],[55,54,8.6],[24,29,6],[1,53,8.4],[-28,27,6],[-52,40,8],[-91,31,7],[-129,39,7.6],[-159,25,6],[183,42,8],[150,43,8.4],[122,27,6]];
function burst(o,z=1,turn=0,late=0,hold=0){const Lf=7,X=[];for(let t=0;t<Lf;t++){const b=t-1-late;X.push(STAR.map(([a,L,w],i)=>{const g=b<=0?lp(.33,.37,cl(b+1)):lp(.37,1.07,eo(0,2.1,b,2)),tl=ss(1.6,3.9+hold,b)*.88,q=(a+turn)*D;return[...Array(7)].map((_,m)=>{const v=m/6,r=lp(tl*g,g,v)*L*z*(o.star||1),k=lp(tl,1,v);return[128+Math.cos(q)*r*1.06,90-Math.sin(q)*r,late&&b<-.5?-.6:Math.max(-.6,lp(.4,1,cl(g))*w*z*(1-k)*(tl>.02?bell(lp(.12,1,v),.7,.5):1)*(1-ss(2.3,4.3+hold,b))*(1+.35*tl)-(tl>.02&&m===6?.3:0))]})}))}
  return pack(STAR.map((_,i)=>'ray_'+String(i+1).padStart(2,'0')),X,{},{origin:[128,90],peak:2,edge:z<1?.5:1.3,gw:24,gr:8,px:.36,tol:.12,K:.1,glowCut:1})}
// white-blue flare: starts in the heart of the star, opens from the middle and thins out into slivers
function flash(o){const X=[],q=rng(8),S=[...Array(11)].map((_,i)=>[i*32.7+(q()-.5)*20,lp(20,36,q()),lp(3.8,5.8,q()),q()]),Lf=4;for(let t=0;t<Lf;t++)X.push(S.map(([a,L,w,k])=>{const hd=[1,.86,1.12,1.22][t],tl=[0,0,.62,.88][t],h=[1,.6,.19,.07][t];return[...Array(7)].map((_,m)=>{const v=m/6,r=lp(tl,1,v)*hd*L;return[128+Math.cos(a*D+v*.3*(k>.5?1:-1))*r,90-Math.sin(a*D+v*.3*(k>.5?1:-1))*r,Math.max(-.5,w*h*(tl?bell(lp(.06,.97,v),.8,1)*.8:1-v))]})}));return pack(S.map((_,i)=>'flare_'+(i+1)),X,{},{origin:[128,90],peak:1,edge:1.1,gw:24,gr:8,px:.36,tol:.12,K:.12,glowCut:1})}
function ring(o){const T=HT,S=3,R=Kit(T,o.speed,[-240,-240,480,480],6,2),q=rng((o.seed||6)+5),c=P2(o,'ring','d08a1e'),dk=P2(o,'smoke','6a1c10'),zr=o.ring||1,zs=o.star||1,many=o.sparks==null?1:o.sparks,rad=t=>RAD(t)*zr,w=t=>lp(6.5,13.8,grow(t))*(o.band||1),al=t=>t<2.5?0:.84*ss(2.5,3.4,t)*fade(t);
  // faint dark smoke behind
  for(let i=0;i<8;i++){const a=(i*45+q()*24)*D,z=lp(26,38,q()),n='haze_'+(i+1);R.bone(n,'fx',t=>{const g=grow(t);return{x:Math.cos(a)*lp(16,58,g)*S*zr,y:Math.sin(a)*lp(16,56,g)*S*zr,sx:lp(.5,1.1,g),sy:lp(.5,1.1,g)}});R.sprite(n,n,'soft',z*S*1.5,dk,t=>.42*ss(2,4,t)*fade(t))}
  // ring: soft outer edge, flat middle, soft inner edge
  const B=['ring_outer','ring_high','ring_low','ring_inner'],K=[1.32,.26,-.26,-1.32];B.forEach((n,i)=>R.bone(n,'fx',t=>{const r=Math.max(2+(o.band>1||zr<1?3-i:0)*.5,rad(t)+K[i]*w(t))*S/100;return{sx:r,sy:r}}));
  for(let b=0;b<3;b++)for(let h=0;h<2;h++){const N=20,v=[],uv=[],tr=[],p=(b,i)=>[b,Math.cos((h+i/N)*PI)*100,Math.sin((h+i/N)*PI)*100],e=k=>k%3?[.5,.5]:[.5,.03];for(let i=0;i<=N;i++){v.push(p(B[b],i));uv.push(e(b))}for(let i=N;i>=0;i--){v.push(p(B[b+1],i));uv.push(e(b+1))}for(let i=0;i<N;i++)tr.push(i,i+1,2*N+1-i,i+1,2*N-i,2*N+1-i);R.mesh('ring_'+(b+1)+(h?'_low':'_up'),{v,tri:tr,uv,path:'soft',col:c,a:al})}
  R.sprite('flash','fx','soft',300,c,t=>.8*ss(0,2,t)*(1-ss(3,4.6,t)),'additive');
  // ticks: pieces of the star fly out over the ring, shrink into dots
  const L=[];for(let i=0;i<30;i++){const big=i<11,a=big?STAR[i%12][0]+(q()-.5)*10:i*137.5,b=2.9+q()*.4;L.push({n:'tick_'+String(i+1).padStart(2,'0'),a,b,l:big?lp(4.5,7.5,q()):lp(4,7.5,q()),r0:big?28:lp(18,27,q()),r1:big?lp(46,60,q()):lp(27,41,q()),z:big?lp(1.1,1.7,q()):lp(.7,1.15,q()),lg:big?lp(3.4,5.4,q()):lp(1.8,3,q()),c:P2(o,'tick','ffd76a'),g:'ff8a18'})}
  for(let i=0;i<7;i++)L.push({n:'shard_'+(i+1),a:i*51+18+(q()-.5)*16,b:3,l:lp(3.5,5,q()),r0:34,r1:lp(56,68,q()),z:.8,lg:lp(5,8,q()),c:'6fa8ff',g:'2c5cff'});
  for(let i=0;i<10;i++){const a=i*137.5+20;L.push({n:'spark_'+String(i+1).padStart(2,'0'),a,b:3.2+q()*.4,l:lp(6.5,10,q()),r0:lp(3,15,Math.sqrt((i+.5)/10)),r1:lp(5,21,Math.sqrt((i+.5)/10)),z:lp(.85,1.75,q()),lg:1,c:'eaf2ff',g:'3a6dff'})}
  if(zr!==1||zs!==1)for(const s of L){const k=s.n[0]==='s'&&s.n[1]==='p'?zr:s.n[0]==='t'&&s.r0===28?Math.max(zs,zr):zr;s.r0*=k;s.r1*=k}
  if(many<1){const c={};L.forEach(s=>{const k=s.n.replace(/_\d+$/,'');c[k]=(c[k]||0)+1;s.i=c[k]});for(let i=L.length;i--;){const k=L[i].n.replace(/_\d+$/,'');if(L[i].i>c[k]*many)L.splice(i,1)}}
  for(const s of L){R.bone(s.n,'fx',t=>{const b=cl(t-s.b,0,s.l),k=b/s.l,f=grow(t),r=lp(s.r0,s.r1,f)*S,z=(t<s.b?0:ss(-.6,.6,b))*(1-Math.pow(k,1.9));return{x:Math.cos(s.a*D)*r*1.04,y:Math.sin(s.a*D)*r*.97,r:s.a%360,sx:z*lp(s.lg,1,Math.pow(k,.55)),sy:z}});const on=t=>t>s.b-.3&&t<s.b+s.l?1:0;R.sprite(s.n+'_glow',s.n,'soft',s.z*S*6.4,s.g,t=>on(t)*.5,'additive')}
  for(const s of L){const v=[],tri=[],M=6;for(let i=0;i<M;i++){const a=i/M*2*PI;v.push([s.n,Math.cos(a)*s.z*S,Math.sin(a)*s.z*S*.85]);if(i>1)tri.push(0,i-1,i)}R.mesh(s.n,{v,tri,col:s.c,a:t=>t>s.b-.3&&t<s.b+s.l?1:0})}
  return R.done()}
/* ---- crescents, 1280x720 (units x5): big strokes of light whip over the screen on curved paths, cross, close it, then every stroke is torn from its tail into thin forked sickles.
   [path [x,y up].., start, half width, gone by, fork -1 0 1] ---- */
const CUTS=[[[[165,112],[118,46],[58,-14],[-24,-46],[-104,-44],[-160,-10],[-200,50]],-1.6,29,17.4,1],[[[-160,120],[-112,44],[-46,-18],[34,-56],[104,-70],[176,-62]],1.2,31,22.6,-1],[[[-164,-112],[-112,-30],[-52,34],[30,62],[110,58],[176,30]],2.6,35,20.6,1],[[[176,-104],[120,-40],[50,2],[-30,16],[-110,2],[-176,-34]],3.8,37,18.6,-1],[[[-176,64],[-90,62],[0,44],[86,8],[150,-44],[184,-96]],4.6,37,23.4,1]];
function crescents(o){const Lf=24,X=[],SL=[],N=49,cr=(P,u)=>{const z=u*(P.length-1),i=Math.min(P.length-2,Math.floor(z)),f=z-i,g=n=>P[Math.max(0,Math.min(P.length-1,n))],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);return[0,1].map(q=>.5*(2*b[q]+(c[q]-a[q])*f+(2*a[q]-5*b[q]+4*c[q]-d[q])*f*f+(3*b[q]-a[q]-3*c[q]+d[q])*f*f*f))};
  for(let t=0;t<Lf;t++){const F=[],sl=[];CUTS.forEach(([P0,b0,W,z,fk],i)=>{const b=t-b0,hd=eo(-.5,4.4,b,1.7),out=cl((t-9.6)/(z-9.6)),tl=lp(0,.66,Math.pow(out,1.15)),full=ss(5.2,8.6,t)*(1-ss(9.6,12.2,t)),P=[],C=[];
      for(let m=0;m<N;m++){const v=m/(N-1),u=lp(tl*hd,hd,v),p=cr(P0,u),e=.004,q0=cr(P0,Math.max(0,u-e)),q1=cr(P0,Math.min(1,u+e)),h=Math.hypot(q1[0]-q0[0],q1[1]-q0[1])||1,nx=-(q1[1]-q0[1])/h,ny=(q1[0]-q0[0])/h,sp=bell(lp(.02,.98,v),lp(1.25,1.15,out),lp(1.15,1.5,out)),w=b<-.4?0:(o.fat||1)*W*lp(lp(.5,1,ss(0,3,b)),0,Math.pow(out,.62))*lp(sp,1.12,full);
        P.push([128+p[0],72-p[1],w<.5?-.6:w]);/* the slit that splits the horn: opens from the tail while the stroke leaves */const s=v*1.7,off=(o.fork==null?1:o.fork)*fk*w*lp(.1,.34,s);C.push([128+p[0]+nx*off,72-p[1]-ny*off,s>1||full>.02||out>=1?0:Math.max(0,(b<6?.16:.34)*w*Math.pow(1-s,.8)*(b<6?ss(.6,2,b):ss(.12,.4,out)))])}
      F.push(P);sl.push(C)});X.push(F);SL.push(sl)}
  return pack(CUTS.map((_,i)=>'stroke_'+(i+1)),X,{sl:SL},{origin:[128,72],W:256,H:144,peak:4,edge:.95,gw:17,gr:7,px:.6,tol:.14,K:.12,glowCut:1})}
const G={crescents:o=>{const j=M([{id:'cuts',json:fl(crescents(o),o,{core:'#ffffff',edge:'#2f63ff',glow:'#1c45ff'},.8),scale:5/3}],25/24/o.speed);Object.assign(j.skeleton,{x:-640,y:-360,width:1280,height:720});return j},curl:o=>M([{id:'curl',json:Fl.make(curl(o),{speed:o.speed,pal:o.pal}).json,scale:o.size}],28/24/o.speed),
  tristar:o=>M([{id:'star',json:fl(tristar(o),o,{core:'#fff6cf',edge:'#ff8c1c',glow:'#ff4a10'},.8),scale:o.size}],16/24/o.speed),
  halo:o=>{SP=o.speed;return M([{id:'halo',json:ring(o),scale:o.size},{id:'burst',json:fl(burst(o),{...o,pal:{core:'#ffdf78',edge:'#ff7a1a',glow:'#ff4410',...((o.pal||{}).burst||{})}},{},.5),scale:o.size},{id:'heart',json:fl(burst(o,.6,14,.6),{...o,pal:{core:'#fffbe8',edge:'#ffe79a',glow:'#ffb040',...((o.pal||{}).heart||{})}},{},0),scale:o.size},{id:'flare',json:fl(flash(o),{...o,pal:{core:'#ffffff',edge:'#e2eaff',glow:'#3a5cff'}},{},.6),delay:3/24/o.speed,scale:o.size},...(o.bolt<.15?[]:[{id:'bolts',json:veil(fl(bolts(o),{...o,pal:{core:'#ffffff',edge:'#3d6bff',glow:'#1c45ff',...((o.pal||{}).bolts||{})}},{},1.35),.42),scale:o.size}])],HT/24/o.speed)}};
module.exports={make(F,opt){const o={size:1,speed:1,...F,...opt},j=G[F.kind](o);return{json:j,box:[0,0,1,1],stats:count(j)}}};

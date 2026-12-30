'use strict';
/* Clouds that burst: every puff flies out in two or three drawings and brakes, holds, then air eats it from the inner side and leaves a sickle on the outer side, the sickle breaks into shards.
   puff: [x, y, r, born, air comes, outer side in degrees (up = 90)] from the source, y up. Later puffs lie in front. Light comes from above: every puff has its own lit top and shaded bottom. */
const R=require('./mass.js'),{smax}=R;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},lp=(a,b,u)=>a+(b-a)*u;
function rng(s){let a=(s*7919+13)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const DEF={size:1,width:1,height:1,puff:1,life:22,eat:1,seed:1,chaos:.5,drift:1,shade:1,hold:0,speed:1,detail:1,rough:.8,holeRough:1,spike:1,stretch:1,crumbs:.55,beanMin:.75,beanFrom:7,airFrom:1.25,beanLife:1,air:9.5,bite:1,melt:1.5};
function poses(S,opt){const o={...DEF,...S.def,...opt},q=rng(o.seed),D=Math.PI/180,tm=[];for(let t=0;t<o.life;t+=S.hold&&t>=S.hold[0]&&t<S.hold[1]?2:1)tm.push(t);
  const fq=S.freq||1,sd=o.seed*3.7,wob=(x,y,f,s)=>[Math.sin(x*f+y*f*.6+s)+.6*Math.sin(y*f*1.9-x*f*.7+s*2.1),Math.sin(y*f-x*f*.5+s*1.3)+.6*Math.sin(x*f*1.7+y*f*.8+s*.7)];
  const P0=S.puffs.map(p=>{const j=[q()*2-1,q()*2-1,q()*2-1,q(),q(),q(),q()];return{x:p[0]*o.width+j[0]*3*o.chaos,y:p[1]*o.height+j[1]*3*o.chaos*(p[1]>5),r:p[2]*o.puff*(1+j[2]*.14*o.chaos),b:p[3],e:p[4]/o.eat+o.hold+j[3]*1.6*o.chaos,s:p[5]+j[0]*18*o.chaos,j,src:p[6]||[0,0]}});
  const first=Math.min(...P0.map(p=>p.e));
  const P=tm.map(t=>{const l=[],h=[],lr=[],lo=[],B=[],A=[],C=[];const add=(x,y,r)=>{l.push([x,-y,Math.max(0,r)]);lr.push(r*.8);lo.push([0,-.25*r])};
    for(const p of P0){const a=t-p.b,on=a>-.9,go=on?1-Math.exp(-(a+.9)/1.25):0,g=ss(-1.4,2.2,a),X0=lp(p.src[0],p.x,go)*(1+.004*o.drift*Math.max(0,a)),Y0=lp(p.src[1],p.y,go)+(S.spin?0:o.drift*.3*Math.max(0,a-2)*(p.y>8?1:.1)),sa=S.spin?-S.spin*Math.exp(-t/(S.spinT||4)):0,X=X0*Math.cos(sa)-Y0*Math.sin(sa),Y=X0*Math.sin(sa)+Y0*Math.cos(sa),r=on?p.r*g*(1+.008*Math.max(0,a)):0,live=t-p.e,sp=S.spin?-S.spin*Math.exp(-t/(S.spinT||4)):0,ex=p.s*D+sp,di=Math.atan2(p.y-p.src[1],p.x-p.src[0])+sp;
      const u=cl(live/o.air),st=1+o.stretch*.55*(1-ss(.2,3.2,a)),lob=[[X,Y,r],[X+Math.cos(ex+.9+p.j[3]*.5)*r*.66,Y+Math.sin(ex+.9+p.j[3]*.5)*r*.66,r*lp(.46,.62,p.j[4])],[X+Math.cos(ex-.75-p.j[4]*.6)*r*.74,Y+Math.sin(ex-.75-p.j[4]*.6)*r*.74,r*lp(.36,.56,p.j[5])]];
      lob.forEach(z=>add(...z));const spike=on?p.r*o.spike*(1-ss(1.2,3.6,a)):0;
      B.push({lob,r,X,Y,st,far:(()=>{let q=0;for(const z of lob)if(z[2]>0)q=Math.max(q,Math.hypot(z[0]-X,z[1]-Y)+(z[2]+12/fq)*st);return q*q})(),c:Math.cos(di),s:Math.sin(di),spike,j:p.j,cut:Math.min(.85,ss(-.3,2.6,a)),src:p.src});
      if(live>0&&r>0){const e=Math.pow(u,.7),dx=-Math.cos(ex),dy=-Math.sin(ex),hr=r*lp(.35,1.2,e)*(1+.32*ss(.8,1,u)),hx=X+dx*r*lp(o.airFrom,.42,e),hy=Y+dy*r*lp(o.airFrom,.42,e);h.push([hx,-hy,hr]);A.push([hx,hy,hr,p.s]);
        for(const[da,d0,s0]of[[.62+p.j[3]*.5,5.4,.62*o.bite],[-.6-p.j[5]*.5,6.2,.56*o.bite]]){const v=live-d0,rr=v<=0?0:r*s0*Math.pow(cl(v/4),.6),x=X+Math.cos(ex+da)*r*1.05,y=Y+Math.sin(ex+da)*r*1.05;h.push([x,-y,rr]);if(rr)A.push([x,y,rr,0])}
      }else for(let k=0;k<3;k++)h.push([X,-Y,0]);
      // what is left of the sickle: one or two soft beans that already lie inside its rim, melt from the ends and vanish
      const bn=p.j[6]<o.crumbs&&p.r>o.beanFrom?(p.j[1]>.25?2:1):0;for(let m=0;m<2;m++){const v=live-4.5,lf=(m?4.2:6.6)*o.beanLife*lp(.75,1.25,m?p.j[4]:p.j[5]),d=v/lf,ca=m?(p.j[0]>0?.95:-.95)+p.j[2]*.2:p.j[2]*.3,R1=Math.max(.1,r*.84)+.12*Math.max(0,v);let w=0,ln=0;if(m<bn&&v>0&&d<1&&r>0){w=p.r*(m?.13:.19)*lp(.8,1.25,p.j[3])*Math.pow(1-d,.55);ln=w*lp(m?1.1:2.3,.25,Math.pow(d,.7))}if(w<o.beanMin)w=0;
        const x=X+Math.cos(ex+ca)*R1,y=Math.max(S.floor?w+.5:-1e9,Y+Math.sin(ex+ca)*R1);l.push([x,-y,w]);lr.push(0);lo.push([0,0]);if(w)C.push([x,y,w,X,Y,Math.atan2(y-Y,x-X),Math.hypot(x-X,y-Y),ln/Math.hypot(x-X,y-Y),p.j[1]])}}
    // fields, y up inside
    const rh=o.holeRough*.8/fq,rg=o.rough/fq,pf=(b,x,y)=>{let m=-1e9;const fx=x-b.X,fy=y-b.Y;if(fx*fx+fy*fy>b.far)m=-12/fq;else for(const z of b.lob){if(!(z[2]>0))continue;const dx=x-z[0],dy=y-z[1],u=dx*b.c+dy*b.s,v=-dx*b.s+dy*b.c;m=Math.max(m,z[2]-Math.hypot(u/b.st,v*Math.sqrt(b.st)))}
      if(b.spike>.3){const L=Math.hypot(b.X-b.src[0],b.Y-b.src[1])||1,u=((x-b.src[0])*b.c+(y-b.src[1])*b.s),v=Math.abs(-(x-b.src[0])*b.s+(y-b.src[1])*b.c),tip=L+b.spike*2.1;// thin at the source, widest at the puff, sharp in front
        const w=u<=b.cut*L?-1e9:u<L?b.spike*.7*Math.pow((u/L-b.cut)/(1-b.cut),1.1):b.spike*.7*(1-(u-L)/(tip-L));m=Math.max(m,Math.min(w-v,u))}return m};
    // which puffs can touch a tile of 8 units, in the order they are drawn
    const TL=8,TM=new Map(),none=-12/fq,near=(x,y)=>{const i=Math.floor(x/TL),j=Math.floor(y/TL),k=i*4096+j;let L=TM.get(k);if(!L){const cx=(i+.5)*TL,cy=(j+.5)*TL;L=B.filter(z=>{const d=Math.max(0,Math.hypot(cx-z.X,cy-z.Y)-TL*.7072);return z.spike>.3||d*d<=z.far});TM.set(k,L)}return L};
    const wp=(x,y)=>{const a=wob(x,y,.16*fq,sd),b=wob(x,y,.41*fq,sd+2);return[x+rg*(a[0]*.75+b[0]*.33),y+rg*(a[1]*.75+b[1]*.33)]},wh=(x,y)=>{const a=wob(x,y,.13*fq,sd+5+t*.05),b=wob(x,y,.33*fq,sd+9);return[x+rh*(a[0]*1.7+b[0]*.8),y+rh*(a[1]*1.2+b[1]*.6)]};
    const fl0=S.floor?(x,y)=>{const e=y+.35*Math.sin(x*.21+sd)+.25*Math.sin(x*.47);return e}:null;
    const crumb=(x,y)=>{let m=-1e9;for(const z of C){const dx=x-z[3],dy=y-z[4];let a=Math.atan2(dy,dx)-z[5];a=Math.atan2(Math.sin(a),Math.cos(a));const h=z[7],q=Math.max(-h,Math.min(h,a)),f=h>0?q/h:0,wd=z[2]*(1-.3*f*f+.22*f*z[8]),A2=z[5]+q;m=Math.max(m,wd-Math.hypot(x-z[3]-Math.cos(A2)*z[6],y-z[4]-Math.sin(A2)*z[6]))}return m},crumbL=(x,y)=>{let e=.6;for(const z of C)if(Math.hypot(x-z[0],y-z[1])<z[2]*5)e=Math.max(e,z[2]*.75);return Math.min(crumb(x,y)-.06,crumb(x+.15*e,y-e))};
    const body0=(x,yd)=>{const y=-yd,[a,b]=wp(x,y);let m=none;for(const z of near(a,b))m=Math.max(m,pf(z,a,b));if(A.length&&m>-3){const[c,d]=wh(x,y);const g=[-m];for(const z of A){const v=z[2]-Math.hypot(c-z[0],d-z[1]);if(v>-9)g.push(v)}m=-smax(g,.55)}if(fl0){const f=fl0(x,y);m=m<3&&f<3?3-Math.hypot(3-m,3-f):Math.min(m,f)}return m};
    // melting: the field is smoothed once air has come in, so chips lose their corners and thin places part softly
    let G=null;const melt=()=>{const px=.5/fq,bx=[1e9,1e9,-1e9,-1e9];for(const b of B)for(const z of b.lob)if(z[2]>0){bx[0]=Math.min(bx[0],z[0]-z[2]);bx[1]=Math.min(bx[1],-z[1]-z[2]);bx[2]=Math.max(bx[2],z[0]+z[2]);bx[3]=Math.max(bx[3],-z[1]+z[2])}if(S.box)for(const k of[0,1]){bx[k]=Math.max(bx[k],S.box[k]-6);bx[k+2]=Math.min(bx[k+2],S.box[k+2]+6)}
      const x0=bx[0]-9/fq*.6,y0=bx[1]-9/fq*.6,nx=Math.ceil((bx[2]+9/fq*.6-x0)/px)+1,ny=Math.ceil((bx[3]+9/fq*.6-y0)/px)+1,cp=3.2/fq;let V=new Float32Array(nx*ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)V[j*nx+i]=Math.max(-cp,Math.min(cp,body0(x0+i*px,y0+j*px)));
      const k=Math.max(1,Math.round(o.melt*(S.floor?1:1)*ss(0,7,t-first)*2)),pass=(st,n,m,sm)=>{const O=new Float32Array(V.length);for(let a=0;a<m;a++){const b0=a*sm;for(let i=0;i<n;i++){let s=0;for(let d=-k;d<=k;d++)s+=V[b0+Math.max(0,Math.min(n-1,i+d))*st];O[b0+i*st]=s/(2*k+1)}}V=O};for(let r=0;r<2;r++){pass(1,nx,ny,nx);pass(nx,ny,nx,1)}
      return(x,y)=>{const u=Math.max(0,Math.min(nx-1.001,(x-x0)/px)),v=Math.max(0,Math.min(ny-1.001,(y-y0)/px)),i=u|0,j=v|0,a=u-i,b=v-j,q=j*nx+i;return(V[q]*(1-a)+V[q+1]*a)*(1-b)+(V[q+nx]*(1-a)+V[q+nx+1]*a)*b}};
    const bodyU=(x,yd)=>{let m;if(A.length&&o.melt>0&&t>first){G=G||melt();m=G(x,yd);if(fl0)m=Math.min(m,fl0(x,-yd))}else m=body0(x,yd);return C.length?smax([Math.max(m,-60),Math.max(crumb(x,-yd),-60)],.7):m};
    const fd=!S.worked?null:(x,yd)=>{const y=-yd,[a,b]=wp(x,y);let D=-1e9;for(const z of near(a,b)){const i=pf(z,a,b);if(i<-2.5)continue;if(z.r<(S.deepR||0)){D=Math.min(D,-i);continue}const an=Math.atan2(b-z.Y,a-z.X),e=z.r*(.2+.04*Math.sin(an*7+z.j[4]*6));D=Math.max(Math.min(D,-i),Math.min(i-.12,-pf(z,a-.1*z.r,b-e)))}return Math.min(D,bodyU(x,yd)-.15)};
    const f0=(x,yd)=>{const y=-yd,[a,b]=wp(x,y);let L=-1e9;for(const z of near(a,b)){const i=pf(z,a,b);if(i<-2.5)continue;let k=(S.shadeK||.56)*(1-.68*ss(4,11,t-first))*z.r*o.shade;if(S.worked){const an=Math.atan2(b-z.Y,a-z.X);k*=1+.12*Math.sin(an*5+z.j[3]*6)+.05*Math.sin(an*9+z.j[5]*6)}let li=Math.min(i-.08,pf(z,a-.12*z.r*Math.sign(z.X||1),b-k)-.04*z.r);if(S.worked&&z.r>(S.lumpR||15)&&li>-1&&(!S.lumps||z.j[1]>.4))for(let m=0;m<(S.lumps||(z.r>20?3:2));m++){// small lumps on the face of a big ball: only their shaded undersides are drawn
        const w=.7+m*1.05+z.j[m]*.5,R1=z.r*(.3+.2*z.j[m+3]),rr=z.r*[.34,.26,.2][m],bx=z.X+Math.cos(w)*R1,by=z.Y+Math.sin(w)*R1*.9+.06*z.r,d0=rr-Math.hypot(a-bx,b-by),d1=rr*1.06-Math.hypot(a-bx-.05*z.r,b-by-rr*.42);li=Math.min(li,-Math.min(d0,-d1))}
      L=z.r<(S.soloR||0)?Math.max(L,li):Math.max(Math.min(L,-i),li)}const c=C.length?crumbL(x,y):-1e9;return Math.max(Math.min(L,bodyU(x,yd)-.1,bodyU(x,yd+1.3*o.shade)),c)};
    return{l,h,lr,lo,sh:[.2,1.5*o.shade],k:1,fb:bodyU,fl:f0,...(fd?{fd}:{})}});
  return{P,T:tm.map(t=>t/24/o.speed),dur:o.life/24/o.speed,o}}
function make(S,opt){const{P,T,dur,o}=poses(S,opt);let b=[1e9,1e9,-1e9,-1e9];for(const p of P)for(const q of p.l)if(q[2]>0){b[0]=Math.min(b[0],q[0]-q[2]);b[1]=Math.min(b[1],q[1]-q[2]);b[2]=Math.max(b[2],q[0]+q[2]);b[3]=Math.max(b[3],q[1]+q[2])}if(S.floor)b[3]=1;b=S.box||[Math.floor(b[0]-9),Math.floor(b[1]-9),Math.ceil(b[2]+9),Math.ceil(b[3]+(S.floor?3:9))];
  const res=R.build({pal:{shade:'#a6a6a6',light:'#e6e6e6',...(opt&&opt.pal||{})},poses:P,times:T,dur,scale:(S.scale||2.6)*o.size,origin:[0,0],box:b,peak:S.peak||5,px:S.px||.5,tol:(S.tol||.19)/o.detail,tolMin:S.tolMin||0,minArea:S.minArea||1.6,maxPieces:S.maxPieces||26,stout:S.stout||.62});res.box=b;return res}
/* dust kicked up by a landing: low wedges both ways, two unequal towers that lean and curl back, the floor stays flat */
const LAND={floor:1,def:{life:21},puffs:[
  [64,23,11,1.0,8,30],[56,36,9,1.9,7,60],[45,43,7,2.6,6,100],[34,38,4,3,5.6,130],[49,13,9,.3,8.4,60],[66,7,11.5,.2,10,-25],[43,5,9,0,8.6,-70],[77,4,7,.9,8.6,-20],[55,4,6,.5,10.5,-60],[42,19,6,1.6,5.8,130],[31,2,6.5,.2,6.6,-60],
  [-49,26,9,1.0,8,150],[-45,43,10.5,1.6,7,95],[-34,35,5.5,2.6,5.6,40],[-46,11,11,0,8.6,150],[-61,8,12,.3,10,205],[-40,4,9,.1,9.4,250],[-74,3,7,1,8.4,200],[-55,3,6,.6,11,260],[-32,15,6,1.7,5.6,40],[-26,2,6.5,.2,6.4,-60]]};
/* comic burst: lobes fly out of one point like petals, meet in one cloud, air opens it from the middle, the rim stays last */
const BANG={def:{life:22,chaos:.35,rough:.38,crumbs:.3,beanLife:.72,beanMin:1.7,beanFrom:12,melt:1.5,bite:0,air:12.5,eat:1.15},puffs:[
  [-5,37,16,0,7.6,95],[-33,21,13,.3,9.2,150],[27,25,12.5,.6,8.6,40],[-46,0,14.5,.2,8.8,185],[47,3,19,0,10.4,-5],[-29,-25,17,.2,9.6,225],[31,-24,13.5,.8,8,-40],[3,-34,15,.4,9.2,-90],
  [17,37,7,1.6,13,60],[51,-17,7.5,1.6,17.5,-30],[-17,-38,7,1.7,13.2,-110],
  [-15,7,18,0,5.4,150],[16,9,17,0,6.2,40],[-2,-11,18,0,5.8,-90]]};
const SPEC={dust_landing:LAND,bang:BANG};
module.exports={make:(F,opt)=>make(typeof F==='string'||F.spec?SPEC[F.spec||F]:F,opt),SPEC,poses};

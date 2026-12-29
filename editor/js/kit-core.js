"use strict";
// VFX-kit primitives and the noise-field renderer
const KE={lin:x=>c01(x),out:outCubic,in:inCubic,io:x=>EZ.inOut(c01(x)),back:x=>outBack(x,1+P.punch),q:x=>{x=c01(x);return 1-(1-x)*(1-x)}};
const kfade=(f,a,b)=>Math.max(0,Math.min(1,(f+0.012)/(a||0.001),(1-f)/(b||0.001)));
const KH=(i,j)=>hash(i*12.9898+j*78.233+P.seed*3.7+1);
const lerp=(a,b,f)=>a+(b-a)*f;
const kcol=v=>v===0?P.kC1:v===1?P.kC2:v===2?"#ffffff":v===3?P.kC3:v;
// the same colour fully transparent, for any way a colour can be written ("#fc0", "red", "rgb(…)")
const kclr=(()=>{const M=new Map();let x=null;return c=>{c=String(c);if(M.has(c))return M.get(c);if(/^#[0-9a-f]{6}$/i.test(c)){M.set(c,c+"00");return c+"00"}
  if(!x)x=document.createElement("canvas").getContext("2d");x.fillStyle="#000";x.fillStyle=c;const f=x.fillStyle,m=/^#([0-9a-f]{6})$/i.exec(f),r=m?"#"+m[1]+"00":f.replace(/^rgba?\(([^,]+),([^,]+),([^,)]+).*$/,"rgba($1,$2,$3,0)");M.set(c,r);return r}})();
function jagU(a,b,r,amp,it){let pts=[a,b];const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
  for(let k=0;k<(it||5);k++){const o=[];for(let i=0;i<pts.length-1;i++){const p=pts[i],q=pts[i+1],d=(r()-0.5)*2*amp;o.push(p,[(p[0]+q[0])/2+nx*d,(p[1]+q[1])/2+ny*d])}o.push(pts[pts.length-1]);pts=o;amp*=0.55}return pts}
function kline(c,pts){c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]))}
function kribbon(c,pts,wf){const L=[],R2=[],n=pts.length;for(let i=0;i<n;i++){const p=pts[i],q=pts[Math.min(n-1,i+1)],o=pts[Math.max(0,i-1)],tx=q[0]-o[0],ty=q[1]-o[1],l=Math.hypot(tx,ty)||1,w=wf(i/(n-1))/2;L.push([p[0]+ty/l*w,p[1]-tx/l*w]);R2.push([p[0]-ty/l*w,p[1]+tx/l*w])}
  kline(c,L.concat(R2.reverse()));c.closePath()}
function kglyph(c,seed,sz){c.beginPath();for(let j=0;j<6;j++){const g=k=>(Math.floor(KH(seed,j*4+k)*3)-1)*sz*0.5;c.moveTo(g(0),g(1));c.lineTo(g(2),g(3))}}
function kshape(c,sh,R){c.beginPath();
  if(sh==="star"||sh==="spark"){const n=sh==="spark"?4:5,inn=sh==="spark"?0.2:0.45;for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,q=i%2?R*inn:R;i?c.lineTo(Math.cos(a)*q,Math.sin(a)*q):c.moveTo(Math.cos(a)*q,Math.sin(a)*q)}c.closePath()}
  else if(sh==="shard"){c.moveTo(R*1.5,0);c.lineTo(-R*0.5,R*0.55);c.lineTo(-R*0.9,-R*0.15);c.lineTo(-R*0.1,-R*0.6);c.closePath()}
  else if(sh==="line"){c.moveTo(-R*2,-R*0.18);c.lineTo(R*2,0);c.lineTo(-R*2,R*0.18);c.closePath()}
  else if(sh==="leaf"){c.moveTo(R*1.4,0);c.quadraticCurveTo(0,R*0.8,-R*1.2,0);c.quadraticCurveTo(0,-R*0.8,R*1.4,0);c.closePath()}
  else if(sh==="sq"){c.rect(-R*0.7,-R*0.7,R*1.4,R*1.4)}
  else c.arc(0,0,R,0,6.2832)}
const KP={
  ring(c,f,L,t,li){const e=KE[L.e||"out"](f),r=Math.max(0,lerp(L.r0,L.r1,e)),w=lerp(L.w0??0.08,L.w1??0.01,e);c.globalAlpha=kfade(f,L.fi??0.05,L.fo??0.4)*(L.al??1);c.strokeStyle=kcol(L.c);c.lineWidth=Math.max(0.004,w);c.lineJoin="round";c.beginPath();
    if(L.sp){const tk=Math.floor(t*24);for(let k=0;k<=L.sp*2;k++){const a=k/(L.sp*2)*6.2832+(L.rot||0)*f,rr=r*(1+(k%2?1:-0.4)*L.sa*(0.4+KH(k%(L.sp*2)+tk*3,li)));k?c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr*(L.sy||1)):c.moveTo(Math.cos(a)*rr,Math.sin(a)*rr*(L.sy||1))}c.closePath()}
    else c.ellipse(L.x||0,L.py||0,r,r*(L.sy||1),0,0,6.2832);
    if(L.fill){c.fillStyle=kcol(L.fill);const ga=c.globalAlpha;c.globalAlpha=ga*(L.fa??0.35);c.fill();c.globalAlpha=ga}c.stroke()},
  disc(c,f,L){const e=KE[L.e||"out"](f),r=lerp(L.r0,L.r1,e),al=lerp(L.a0??1,L.a1??0,f)*(L.loop?1:Math.min(1,f/(L.fi??0.02)));if(r<=0||al<=0)return;c.save();c.translate(L.x||0,(L.py||0)-(L.up||0)*e);c.scale(1,L.sy||1);
    if(L.soft){const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,kcol(L.c));g.addColorStop(L.core??0.35,kcol(L.c));g.addColorStop(1,kclr(kcol(L.c2??L.c)));c.fillStyle=g}else c.fillStyle=kcol(L.c);
    c.globalAlpha=al;c.beginPath();c.arc(0,0,r,0,6.2832);c.fill();c.restore()},
  burst(c,f,L,t,li){const n=Math.round(L.n*P.kCount);if(n<1)return;const tk=Math.floor(t*20);
    for(let k=0;k<n;k++){const h1=KH(k,li),h2=KH(k,li+17),h3=KH(k,li+31),h4=KH(k,li+53),d=h1*(L.stg||0),fk=L.loop?(f+h1)%1:(f-d)/(1-d);if(fk<=0||fk>=1)continue;
      const e=KE[L.e||"out"](fk);let ang=L.fan!=null?(L.dirA||-1.5708)+(h2-0.5)*L.fan:k/n*6.2832+(h2-0.5)*(L.jit??0.6);ang+=(L.spin||0)*fk;
      let x,y;if(L.helix){const a2=k/n*6.2832*L.helix+fk*(L.spinT||6);x=Math.cos(a2)*L.hr*(0.7+0.5*h3);y=(L.y0||0)-(L.rise||1)*fk+Math.sin(a2)*L.hr*0.25}
      else{const dist=(L.r0||0)+L.dist*(0.45+0.75*h3)*e;x=(L.x||0)+Math.cos(ang)*dist;y=(L.py||0)+Math.sin(ang)*dist*(L.sy||1)+(L.g||0)*fk*fk-(L.up||0)*fk}
      const sz=L.sz*(0.5+h4)*(L.grow?Math.min(1,fk*5):1)*(1-(L.shr??0.8)*inCubic(fk))*(L.tw?0.6+0.4*KH(k+tk*7,li):1);if(sz<=0.003)continue;
      c.save();c.translate(x,y);c.rotate(L.orient===0?h2*6.28+(L.rs||0)*fk*(h1-0.5)*8:ang);c.globalAlpha=kfade(fk,0.08,L.fo??0.35)*(L.al??1);kshape(c,L.shape,sz);
      if(L.ol){c.strokeStyle=kcol(L.olc??3);c.lineWidth=L.ol;c.lineJoin="round";c.stroke()}c.fillStyle=kcol(L.c2!=null&&k%2?L.c2:L.c);c.fill();c.restore()}},
  arms(c,f,L,t,li){const e=KE[L.e||"io"](f),R0=lerp(L.r0,L.r1,e),rot=L.turns*6.2832*(L.e2==="lin"?f:KE.q(f))*(L.dir||1),al=kfade(f,L.fi??0.1,L.fo??0.12),tk=Math.floor(t*20);
    for(let a=0;a<L.n;a++){const base=a/L.n*6.2832+rot,pts=[];for(let i=0;i<=14;i++){const u=i/14,an=base-u*L.len*(L.dir||1),rr=R0*(1+u*(L.flare??0.25));pts.push([Math.cos(an)*rr,Math.sin(an)*rr])}
      c.globalAlpha=al;kribbon(c,pts,u=>L.w*Math.pow(1-u,0.6)*(0.4+0.6*Math.min(1,u*8)));c.fillStyle=kcol(L.c);c.fill();
      kribbon(c,pts.slice(0,9),u=>L.w*0.42*Math.pow(1-u,0.8));c.fillStyle=kcol(L.c2??2);c.fill();
      const m=Math.round((L.rag??10)*P.kCount);for(let k=0;k<m;k++){const u=KH(k+a*40,li),an=base-u*L.len*(L.dir||1)+(KH(k+tk*5,li+3)-0.5)*0.25,rr=R0*(1+u*(L.flare??0.25))+(KH(k+a*40,li+9)-0.5)*L.w*2.2;
        c.globalAlpha=al*(0.5+0.5*KH(k+tk*3,li+5));c.beginPath();c.arc(Math.cos(an)*rr,Math.sin(an)*rr,L.w*(0.12+0.3*KH(k,li+11))*(1-u*0.5),0,6.2832);c.fillStyle=kcol(k%3?L.c:(L.c2??2));c.fill()}}},
  bolt(c,f,L,t,li){const tk=L.frz?0:Math.floor(t*(L.rate||30)),al=kfade(f,L.fi??0.02,L.fo??0.3)*(L.al??1),n=L.orb?Math.round(L.orb):1;c.lineJoin=c.lineCap="round";
    for(let q=0;q<n;q++){const r=rng(tk*7919+li*131+q*977+P.seed*31);let A=[L.x0,L.y0],B=[L.x1,L.y1];
      if(L.orb){const e=KE.io(f),R=lerp(L.r0,L.r1,e),a1=r()*6.2832,a2=a1+(0.5+r()*1.2);A=[Math.cos(a1)*R,Math.sin(a1)*R];B=[Math.cos(a2)*R*(0.7+0.6*r()),Math.sin(a2)*R*(0.7+0.6*r())]}
      const pts=jagU(A,B,r,L.amp??0.18),segs=[pts];for(let b=0;b<(L.br||0);b++){const p=pts[Math.floor(r()*pts.length)],ln=(0.2+r()*0.45)*(L.bl||1),a=r()*6.2832;segs.push(jagU(p,[p[0]+Math.cos(a)*ln,p[1]+Math.sin(a)*ln*0.6+ln*0.3],r,ln*0.3,3))}
      for(const sg of segs){const w=L.w*(sg===pts?1:0.55);kline(c,sg);
        if(L.dark){c.strokeStyle=kcol(L.c);c.globalAlpha=al*0.8;c.lineWidth=w*1.9;c.stroke();c.strokeStyle=kcol(3);c.globalAlpha=al;c.lineWidth=w*1.2;c.stroke()}
        else{c.strokeStyle=kcol(L.c);c.globalAlpha=al*0.3;c.lineWidth=w*4;c.stroke();c.globalAlpha=al*0.75;c.lineWidth=w*1.8;c.stroke();c.strokeStyle="#ffffff";c.globalAlpha=al;c.lineWidth=w*0.7;c.stroke()}}}},
  streak(c,f,L){const hd=KE.out(f/(L.hd||0.35)),tl=inCubic((f-(L.t0??0.25))/(1-(L.t0??0.25))),x0=-L.len+2*L.len*tl,x1=-L.len+2*L.len*hd,ln=x1-x0;if(ln<=0.01)return;
    c.save();c.translate(L.x||0,L.py||0);c.rotate((L.ang||0)*Math.PI/180);const w=L.w*(1-tl*0.6),bd=(L.bend||0)*w*3,mid=x0+ln*0.6,cr=k=>{c.beginPath();c.moveTo(x0,0);c.quadraticCurveTo(mid,-bd-w*k,x1,0);c.quadraticCurveTo(mid,-bd+w*k*0.6,x0,0);c.closePath()};
    c.globalAlpha=Math.min(1,(1-tl)*1.5)*(L.al??1);cr(1);if(L.ol){c.strokeStyle=kcol(3);c.lineWidth=L.ol;c.stroke()}c.fillStyle=kcol(L.c);c.fill();cr(0.45);c.fillStyle=kcol(L.c2??2);c.fill();c.restore()},
  rift(c,f,L,t,li){const op=KE.out(f/0.12),cl=1-inCubic((f-(L.hold??0.55))/(1-(L.hold??0.55))),w=L.w*op*cl,n=30,top=[],bot=[];if(w<=0.002)return;
    for(let i=0;i<=n;i++){const u=i/n,x=-L.len+2*L.len*u,tp=Math.pow(Math.sin(Math.PI*u),0.6),jt=(KH(i,li)-0.5)*w*1.4,jb=(KH(i,li+7)-0.5)*w*1.4;top.push([x,-w*tp*(0.25+1.9*Math.pow(KH(i,li+3),2.2))+jt*tp]);bot.push([x,w*tp*(0.25+1.9*Math.pow(KH(i,li+5),2.2))+jb*tp])}
    c.save();c.translate(L.x||0,L.py||0);c.rotate((L.ang||0)*Math.PI/180);c.lineJoin="round";kline(c,top.concat(bot.reverse()));c.closePath();
    c.globalAlpha=cl*0.25;c.strokeStyle=kcol(L.c);c.lineWidth=w*1.7;c.stroke();c.globalAlpha=cl*0.6;c.lineWidth=w*0.9;c.stroke();c.globalAlpha=Math.min(1,cl*1.3);c.strokeStyle=kcol(L.c2??1);c.lineWidth=w*0.45;c.stroke();c.fillStyle=kcol(3);c.fill();c.restore()},
  smoke(c,f,L,t,li){const n=L.n,ps=[];
    for(let k=0;k<n;k++){const h1=KH(k,li),h2=KH(k,li+13),h3=KH(k,li+29),d=h3*(L.stg||0.15),fk=c01((f-d)/(1-d));if(fk<=0)continue;
      const a=k/n*6.2832+h1*1.2,ds=(L.sp||0.4)*(0.45+0.9*h2)*KE.out(fk*1.6),r=L.r*(0.42+0.5*h1)*(P.ease==="lin"?c01(fk*4):outBack(fk*4,1+P.punch))*(1-inCubic((fk-(L.hold??0.45))/(1-(L.hold??0.45))));
      if(r>0.004)ps.push([(L.x||0)+Math.cos(a)*ds,(L.py||0)+Math.sin(a)*ds*(L.sy||0.8)-(L.up||0)*fk,r])}
    c.globalAlpha=kfade(f,0.03,L.fo??0.25)*(L.al??1);
    if(L.ol){c.strokeStyle=kcol(3);c.lineWidth=L.ol*2;c.beginPath();for(const p of ps){c.moveTo(p[0]+p[2],p[1]);c.arc(p[0],p[1],p[2],0,6.2832)}c.stroke()}
    c.fillStyle=kcol(L.c2??L.c);c.beginPath();for(const p of ps){c.moveTo(p[0]+p[2],p[1]);c.arc(p[0],p[1],p[2],0,6.2832)}c.fill();
    c.fillStyle=kcol(L.c);c.beginPath();for(const p of ps){const r=p[2]*0.8;c.moveTo(p[0]-p[2]*0.1+r,p[1]-p[2]*0.14);c.arc(p[0]-p[2]*0.1,p[1]-p[2]*0.14,r,0,6.2832)}c.fill()},
  orbit(c,f,L,t){const head=6.2832*((L.turns||1)*f+(L.ph||0)),pts=[],ti=(L.tilt||0)*Math.PI/180,ct=Math.cos(ti),st=Math.sin(ti),gr=L.grow?KE.out(f*3):1;
    if(L.wrap){
      const alpha=kfade(f,.1,.25)*(L.al??1);
      let run=[];
      const flush=()=>{if(run.length>1){
        const u0=run[0][2],u1=run[run.length-1][2];
        kribbon(c,run,v=>L.w*Math.sin(Math.PI*lerp(u0,u1,v))**.7);
        c.globalAlpha=alpha;c.fillStyle=kcol(L.c);c.fill();
      }run=[]};
      const pt=u=>{const a=head-u*L.len;return [Math.cos(a)*L.rx*gr,L.py-L.up*f+Math.sin(a)*L.ry*gr,u]};
      for(let j=0;j<64;j++){
        const u=j/64;
        if((Math.sin(head-(u+1/128)*L.len)<0)===(L.z<0)){
          if(!run.length)run.push(pt(u));run.push(pt(u+1/64));
        }else flush();
      }
      flush();return;
    }
    for(let i=0;i<=16;i++){const u=i/16,a=head-u*(L.len||2.2),x=Math.cos(a)*L.rx*gr,y=Math.sin(a)*L.ry*gr;pts.push([(L.x||0)+x*ct-y*st,(L.py||0)-(L.up||0)*f+x*st+y*ct])}
    c.globalAlpha=(L.loop?1:kfade(f,0.1,0.25))*(L.al??1);kribbon(c,pts,u=>L.w*Math.pow(Math.sin(Math.PI*Math.min(1,u*1.15+0.02)),0.7));c.fillStyle=kcol(L.c);c.fill()},
  glyphs(c,f,L,t,li){const rot=(L.turns||0)*6.2832*f,al=kfade(f,L.fi??0.05,L.fo??0.2)*(L.al??1);c.globalAlpha=al;c.strokeStyle=kcol(L.c);c.lineCap="round";
    if(L.band){c.strokeStyle=kcol(3);c.lineWidth=L.band;c.beginPath();c.arc(0,0,L.r,0,6.2832);c.stroke();c.strokeStyle=kcol(L.c);c.globalAlpha=al*0.35;c.lineWidth=L.band*0.8;c.stroke();c.globalAlpha=al}
    if(L.rim){c.lineWidth=L.rim;c.beginPath();c.arc(0,0,L.r*1.14,0,6.2832);c.moveTo(L.r*0.86,0);c.arc(0,0,L.r*0.86,0,6.2832);c.stroke()}
    c.lineWidth=L.lw||0.03;for(let k=0;k<L.n;k++){const a=k/L.n*6.2832+rot;c.save();c.translate(Math.cos(a)*L.r,Math.sin(a)*L.r);c.rotate(a+1.5708);kglyph(c,k+li*9,L.sz);c.stroke();c.restore()}
    for(let k=0;k<(L.big||0);k++){const a=k/L.big*6.2832-rot*1.6;c.save();c.translate(Math.cos(a)*L.r,Math.sin(a)*L.r);c.lineWidth=(L.lw||0.03)*2.6;kglyph(c,k+90+li,L.sz*2.6);c.strokeStyle=kcol(3);c.lineWidth=(L.lw||0.03)*4.5;c.stroke();c.strokeStyle=kcol(L.c);c.lineWidth=(L.lw||0.03)*2.4;c.stroke();c.restore()}},
  mark(c,f,L,t,li){const sc=lerp(L.s0??0,L.s1??1,KE[L.e||"back"](f/(L.in||0.3)));c.save();c.translate(L.x||0,L.py||0);c.scale(sc,sc);c.globalAlpha=kfade(f,0.03,L.fo??0.3);c.lineCap="round";kglyph(c,L.seed||7,L.sz);
    c.strokeStyle=kcol(3);c.lineWidth=L.lw*1.8;c.stroke();c.strokeStyle=kcol(L.c);c.lineWidth=L.lw;c.stroke();c.restore()},
  icon(c,f,L,t){const e=KE[L.e||"back"](f/(L.in||0.25)),sc=lerp(L.s0??0,L.s1??1,e)*(1+(L.pulse||0)*Math.sin(t*(L.pf||18))),R=L.sz;c.save();c.translate(L.x||0,(L.py||0)-(L.up||0)*KE.out(f)+(L.bob||0)*Math.sin(t*(L.bf||8)));c.rotate(((L.rot||0)+(L.spin||0)*f)*Math.PI/180);c.scale(sc*(L.sx||1),sc);
    c.globalAlpha=kfade(f,L.fi??0.04,L.fo??0.25)*(L.al??1)*(L.blink?0.55+0.45*Math.sin(t*L.blink):1);c.lineJoin="round";c.beginPath();const k=L.k;
    if(k==="up"||k==="down"){const d=k==="up"?-1:1;c.moveTo(0,d*R);c.lineTo(R*0.95,d*R*0.05);c.lineTo(R*0.42,d*R*0.05);c.lineTo(R*0.42,-d*R*0.8);c.lineTo(-R*0.42,-d*R*0.8);c.lineTo(-R*0.42,d*R*0.05);c.lineTo(-R*0.95,d*R*0.05);c.closePath()}
    else if(k==="gem"){c.moveTo(0,-R);c.lineTo(R*0.8,-R*0.2);c.lineTo(0,R);c.lineTo(-R*0.8,-R*0.2);c.closePath()}
    else if(k==="beam"){c.rect(-R*(L.bw||0.25),-R*4,R*2*(L.bw||0.25),R*8)}
    else if(k==="lock"){rr(c,-R*0.62,-R*0.1,R*1.24,R,R*0.2);c.moveTo(R*0.4,-R*0.1);c.arc(0,-R*0.1+(L.open?-R*0.25*KE.out(f*2):0),R*0.4,0,Math.PI,true)}
    else if(k==="crescent"){c.arc(0,0,R,-2.2,1.2);c.arc(R*0.25,-R*0.12,R*0.78,1.0,-2.0,true);c.closePath()}
    else if(k==="heart"){c.moveTo(0,R*0.8);c.bezierCurveTo(-R*1.3,-R*0.1,-R*0.6,-R,0,-R*0.35);c.bezierCurveTo(R*0.6,-R,R*1.3,-R*0.1,0,R*0.8)}
    else{const q=R*(L.rad??0.28);rr(c,-R,-R,R*2,R*2,q)}
    if(L.frame){c.strokeStyle=kcol(L.c);c.lineWidth=L.frame;if(L.dash){c.setLineDash([R*0.9,R*0.7]);c.lineDashOffset=R*0.45}c.stroke();c.setLineDash([])}
    else{if(L.ol){c.strokeStyle=kcol(3);c.lineWidth=L.ol*2;c.stroke()}if(k==="beam"){const g=c.createLinearGradient(-R*(L.bw||0.25),0,R*(L.bw||0.25),0);g.addColorStop(0,kclr(kcol(L.c)));g.addColorStop(0.5,kcol(L.c));g.addColorStop(1,kclr(kcol(L.c)));c.fillStyle=g}else c.fillStyle=kcol(L.c);c.fill();
      if(L.c2!=null&&k!=="beam"){c.globalAlpha*=0.55;c.fillStyle=kcol(L.c2);c.beginPath();if(k==="gem"){c.moveTo(0,-R);c.lineTo(R*0.8,-R*0.2);c.lineTo(0,-R*0.05);c.closePath()}else c.rect(-R*0.5,-R*0.7,R,R*0.35);c.fill()}}
    c.restore()},
  rays(c,f,L,t,li){const n=L.n,tk=Math.floor(t*(L.rate||18)),e=KE[L.e||"out"](f/(L.in||0.3)),al=kfade(f,0.03,L.fo??0.35);c.globalAlpha=al*(L.al??1);c.fillStyle=kcol(L.c);c.beginPath();
    for(let k=0;k<n;k++){const a=k/n*6.2832+(KH(k,li)-0.5)*0.4+(L.rot||0)*f,ln=L.len*(0.45+0.75*KH(k+tk*5,li+3))*e,hw=(L.hw||0.12)*(0.6+0.8*KH(k,li+7));let bx=Math.cos(a)*L.r,by=Math.sin(a)*L.r;
      if(L.sq){const m=Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));bx/=m;by/=m}
      c.moveTo(bx-Math.sin(a)*hw,by+Math.cos(a)*hw);c.lineTo(bx+Math.cos(a)*ln,by+Math.sin(a)*ln);c.lineTo(bx+Math.sin(a)*hw,by-Math.cos(a)*hw);c.closePath()}c.fill()},
  eye(c,f,L){const op=KE.out(f/0.3),h=L.h*op,w=L.w;c.globalAlpha=kfade(f,0.02,0.08);c.lineJoin="round";c.beginPath();c.moveTo(-w,0);c.quadraticCurveTo(0,-h*2,w,0);c.quadraticCurveTo(0,h*2,-w,0);c.closePath();
    c.fillStyle=kcol(3);c.fill();c.strokeStyle=kcol(L.c);c.lineWidth=L.lw;c.stroke();if(op>0.4){c.beginPath();c.moveTo(0,-h*0.8);c.lineTo(0,h*0.8);c.lineWidth=L.lw*1.4;c.stroke()}},
  crown(c,f,L,t,li){c.globalAlpha=L.al??1;c.fillStyle=kcol(L.c);c.beginPath();
    for(let k=0;k<L.n;k++){const a=k/L.n*6.2832+KH(k,li)*0.5,ph=6.2832*(f*(1+k%2)+KH(k,li+3)),ln=L.len*(0.35+0.65*(0.5+0.5*Math.sin(ph)))*(0.5+KH(k,li+5)),hw=L.hw*(0.7+0.6*KH(k,li+7)),bend=0.35*Math.sin(ph*0.5+k);
      const bx=Math.cos(a)*L.r,by=Math.sin(a)*L.r,tx=Math.cos(a+bend)*(L.r+ln),ty=Math.sin(a+bend)*(L.r+ln);
      c.moveTo(Math.cos(a-hw)*L.r*0.96,Math.sin(a-hw)*L.r*0.96);c.quadraticCurveTo(bx+(tx-bx)*0.35,by+(ty-by)*0.35,tx,ty);c.quadraticCurveTo(bx+(tx-bx)*0.35,by+(ty-by)*0.35,Math.cos(a+hw)*L.r*0.96,Math.sin(a+hw)*L.r*0.96);c.closePath()}c.fill()},
  curl(c,f,L,t){const pts=[];for(let i=0;i<=18;i++){const u=i/18;pts.push([(L.x||0)+L.amp*Math.sin(u*5.5-6.2832*f*(L.sp||1))*(0.3+u),(L.py||0)-u*L.h])}
    c.globalAlpha=L.al??0.9;kribbon(c,pts,u=>L.w*Math.sin(Math.PI*Math.min(1,u*0.9+0.1))*(1-u*0.5));c.fillStyle=kcol(L.c);c.fill()}
};
const NFCM=new Map();// noise-field buffers per resolution (a preset may mix two), kept with their image data so frames don't allocate
function nfDraw(c,L,S0,gI,al){ // S0(x,y)->field value; thresholds into bands on an offscreen canvas, then draws it in unit space
  const N=L.res||150,M=N*3,ext=L.ext||1.5;let NFC=NFCM.get(N);if(!NFC){if(NFCM.size>=4)NFCM.clear();const cv=mk(M,M),inv=(N-1)/M,XI=new Int32Array(M),XF=new Float64Array(M);
    for(let px=0;px<M;px++){const gx=Math.min(N-1.001,px*inv);XI[px]=gx|0;XF[px]=gx-(gx|0)}NFC={N,F:new Float32Array(N*N),CM:new Float32Array(N),XI,XF,cv,im:cv.getContext("2d").createImageData(M,M)};NFCM.set(N,NFC)}
  const F=NFC.F,stp=2*ext/(N-1);for(let j=0;j<N;j++)for(let i=0;i<N;i++)F[j*N+i]=S0(-ext+i*stp,-ext+j*stp);
  const x=NFC.cv.getContext("2d"),im=NFC.im,d=im.data;d.fill(0);const inv=(N-1)/M,aa=1/(1.3*gI*2*ext/M),c1=rgb(kcol(L.c)),c2=rgb(kcol(L.c2??L.c)),c3=rgb(kcol(L.c3??2)),cl=L.rim?c1.map(v=>v*L.rim):rgb(kcol(3)),lb=L.ol||0,tM=0.5+lb+(L.m??0.28),tC=0.5+lb+(L.co??0.62);
  // a pixel is a blend of its cell's four corners, so it can't be above their largest: cells (and whole rows of cells) whose corners are all
  // below the visible threshold are skipped (with a margin for rounding), the rest is the same arithmetic as before
  const XI=NFC.XI,XF=NFC.XF,CM=NFC.CM,vis=aa>0&&aa<Infinity?0.5-0.5/aa-1e-4:-Infinity;let cj=-1,rowOn=false;
  for(let py=0;py<M;py++){const gy=Math.min(N-1.001,py*inv),j=gy|0,fy=gy-j,r0=j*N,r1=r0+N;
    if(j!==cj){cj=j;rowOn=false;for(let i=0;i<N-1;i++){const m=Math.max(F[r0+i],F[r0+i+1],F[r1+i],F[r1+i+1]);CM[i]=m;if(m>vis)rowOn=true}}
    if(!rowOn)continue;for(let px=0;px<M;px++){const i=XI[px];if(CM[i]<=vis)continue;const fx=XF[px],a=F[r0+i],b=F[r0+i+1],v=a+(b-a)*fx+((F[r1+i]+(F[r1+i+1]-F[r1+i])*fx)-(a+(b-a)*fx))*fy,A=(v-0.5)*aa+0.5;if(A<=0)continue;
    const o=(py*M+px)*4;let R,G,B;
    if(lb>0&&v<0.5+lb){const k=c01((v-0.5-lb)*aa+1);R=cl[0]+(c1[0]-cl[0])*k;G=cl[1]+(c1[1]-cl[1])*k;B=cl[2]+(c1[2]-cl[2])*k}
    else{const k2=c01((v-tM)*aa*0.35+0.5),k3=c01((v-tC)*aa*0.35+0.5);R=c1[0]+(c2[0]-c1[0])*k2;G=c1[1]+(c2[1]-c1[1])*k2;B=c1[2]+(c2[2]-c1[2])*k2;R+=(c3[0]-R)*k3;G+=(c3[1]-G)*k3;B+=(c3[2]-B)*k3}
    d[o]=R;d[o+1]=G;d[o+2]=B;d[o+3]=A>=1?255:A*255}}
  x.putImageData(im,0,0);c.globalAlpha=al;c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";c.drawImage(NFC.cv,-ext,-ext,2*ext,2*ext);
}
const nfNoise=(x,y,t,fq,fl)=>0.7*pn(x*fq+3.1+t*fl*0.6,y*fq-t*fl)+0.3*pn(x*fq*2.3+9.7,y*fq*2.3+t*fl*1.7);
KP.nf=function(c,f,L,t,li){pnInit(P.seed);const e=KE[L.e||"io"](f),amp=L.amp??0.55,fq=L.fq||2.4,fl=L.fl??2.2,dir=L.dir||1;let S0,gI;
  if(L.k==="vortex"){const R=L.tail0!=null?lerp(L.r0,L.r1,KE.out(f*1.6)):lerp(L.r0,L.r1,e),rot=L.turns*6.2832*KE.q(f)*dir,n=L.n,len=L.len,th=L.th,fla=L.tail0!=null?Math.max(0,lerp(L.tail0,L.tail1,inCubic(f))/R-1):(L.flare??0.3);gI=1/th+amp*fq;
    S0=(x,y)=>{const r=Math.hypot(x,y),tha=Math.atan2(y,x);let best=-9;
      for(let a=0;a<n;a++){let du=((a/n*6.2832+rot-tha)*dir)%6.2832;if(du<0)du+=6.2832;const u=du/len,hd=du<0.25?(0.25-du)*3:0,v=1.32-Math.pow(Math.abs(r-R*(1+fla*Math.min(u,1.3)))/(th*Math.max(0.12,1-0.8*u)),1.25)-(u>1?(u-1)*7:0)-u*u*0.45-hd;if(v>best)best=v}
      return best+amp*1.5*nfNoise(x,y,t,fq,fl)*(0.3+0.7*(1-c01((best-0.55)/0.6)))}}
  else if(L.k==="comet"){const hx=lerp(L.x0,L.x1,e),hy=lerp(L.y0,L.y1,e),dx=L.x1-L.x0,dy=L.y1-L.y0,dl=Math.hypot(dx,dy)||1,ux=dx/dl,uy=dy/dl,tl=L.tail,th=L.th;gI=1/th+amp*fq;
    S0=(x,y)=>{const px=x-hx,py=y-hy,al=-(px*ux+py*uy),u=c01(al/tl),cxp=px+ux*u*tl,cyp=py+uy*u*tl,d=Math.hypot(cxp,cyp);return 1.35-Math.pow(d/(th*(1-0.82*u)),1.2)-u*0.35+amp*1.5*nfNoise(x-ux*t*3,y-uy*t*3,t,fq,fl)*(0.25+0.9*u)}}
  else if(L.k==="fan"){const R=L.r*KE.out(f*1.4),kill=1.3*inCubic((f-(L.hold??0.3))/(1-(L.hold??0.3))),cx0=L.x||0,cy0=L.py||0;gI=1/(L.r*0.5)+amp*fq;
    S0=(x,y)=>{const px=x-cx0,py=y-cy0,r=Math.hypot(px,py*1.15),up=c01(-py/(r+0.001)*1.6+0.35);return 1.3-Math.pow(r/(R*(0.25+0.95*up)),1.3)-(py>0.04?py*9:0)-kill+amp*1.6*nfNoise(px*1.0,py+t*1.5,t,fq,fl)*(0.4+0.6*c01(r/R))}}
  else if(L.k==="ring"){const R=lerp(L.r0,L.r1,KE.out(f)),th=lerp(L.th0,L.th1,f),kill=(L.kill??1)*1.25*inCubic(f);gI=1/th+amp*fq;
    S0=(x,y)=>{const d=Math.hypot(x,y)-R;return 1.28-Math.pow(Math.abs(d)/(d>0?th*1.7:th*0.55),1.2)-kill+amp*1.5*nfNoise(x,y,t,fq,fl)*(d>0?1:0.45)}}
  else if(L.k==="splash"){const R=L.r,n=L.n||7,sp=[],soft=L.soft||0.16,cf=Math.cos(6.2832*f)*0.6,sf=Math.sin(6.2832*f)*0.6;gI=1/soft;
    for(let k=0;k<n;k++)sp.push({a:k/n*6.2832+KH(k,li)*0.7-3.1416+(L.drift||0)*Math.sin(6.2832*(f+KH(k,li+9))),ln:L.len*(0.2+0.8*(0.5+0.5*Math.sin(6.2832*(f*(1+k%2)+KH(k,li+3)))))*(0.45+0.9*KH(k,li+5)),hw:L.hw*(0.6+0.8*KH(k,li+7))});
    S0=(x,y)=>{const r=Math.hypot(x,y),tha=Math.atan2(y,x);let ex=0;for(const q of sp){let d=Math.abs(tha-q.a);if(d>3.1416)d=6.2832-d;if(d<q.hw){const w=1-d/q.hw,e2=q.ln*w*w*w;if(e2>ex)ex=e2}}
      return 0.5+(R*(1+ex)+amp*0.3*pn(x*fq+cf+5,y*fq+sf+2)-r)/soft}}
  else if(L.k==="flame"){const x0=L.x||0,y0=L.py||0,h=L.h,w=L.w,sc=L.sc||3,nz=(x,y,ff)=>pn(x*fq+7,y*fq+ff*sc);gI=1/w+amp*fq;
    S0=(x,y)=>{const u=(y0-y)/h;if(u<-0.3)return -1;const uu=c01(u),d=Math.abs(x-x0-(L.sway||0.1)*Math.sin(u*4-6.2832*f)*uu),wd=w*(1-Math.pow(uu,1.4))+0.002;
      return 1.25-Math.pow(d/wd,1.3)-(u>1?(u-1)*8:0)+amp*1.4*(nz(x,y,f)*(1-f)+nz(x,y,f-1)*f)*(0.3+uu)}}
  else{const n=L.n||8,ps=[];for(let k=0;k<n;k++){const h1=KH(k,li),h2=KH(k,li+13),h3=KH(k,li+29),d=h3*(L.stg??0.12),fk=c01((f-d)/(1-d));if(fk<=0)continue;
      const a=k/n*6.2832+h1*1.2,ds=(L.sp||0.4)*(0.35+0.9*h2)*KE.out(fk*1.6),r=L.r*(0.5+0.6*h1)*(P.ease==="lin"?c01(fk*4):outBack(fk*4,1+P.punch));ps.push([(L.x||0)+Math.cos(a)*ds,(L.py||0)+Math.sin(a)*ds*(L.sy||0.85)-(L.up||0)*fk,Math.max(0.02,r)])}
    const kill=1.3*inCubic((f-(L.hold??0.45))/(1-(L.hold??0.45)));gI=1/(L.r*0.7)+amp*fq;if(!ps.length)return;
    S0=(x,y)=>{let best=-9;for(const p of ps){const v=1.3-Math.hypot(x-p[0],(y-p[1]))/p[2];if(v>best)best=v}return best-kill+amp*1.2*nfNoise(x,y-(L.up||0)*f,t,fq,fl*0.5)+(L.shade?(-0.22*(y-(L.py||0))/L.r):0)}}
  nfDraw(c,L,S0,gI,(L.loop?1:kfade(f,L.fi??0.06,L.fo??0.15))*(L.al??1))};
let ORBC=null;
KP.cells=function(c,f,L,t,li){pnInit(P.seed);const N=96,r=L.r*(1+0.025*Math.sin(6.2832*f*2));if(!ORBC)ORBC=mk(N,N);const x=ORBC.getContext("2d"),im=x.createImageData(N,N),d=im.data,
    c1=rgb(kcol(L.c)),c2=rgb(kcol(L.c2??1)),cd=rgb(kcol(L.c3??3)),n=L.n||46,px=[],py=[],br=[],dk=[],w=L.w||0.035,cf=Math.cos(6.2832*f),sf=Math.sin(6.2832*f);
  for(let k=0;k<n;k++){const a=KH(k,li)*6.2832,ds=Math.sqrt(KH(k,li+5))*1.4,h=KH(k,li+3)*6.2832;px.push(Math.cos(a)*ds+0.09*Math.cos(6.2832*f+h));py.push(Math.sin(a)*ds+0.09*Math.sin(6.2832*f*(k%2?1:-1)+h*1.7));
    br.push(0.5+0.5*Math.sin(6.2832*(f*(1+k%2)+KH(k,li+7))));dk.push(KH(k,li+11)<(L.dk||0)?1:0)}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=(i+0.5)/N*2-1,Y=(j+0.5)/N*2-1,rr=X*X+Y*Y;if(rr>=1)continue;const rad=Math.sqrt(rr),k=1+0.45*rr,wx=X*k,wy=Y*k;let R,G,B;
    if(L.blob){const bs=L.bs||1.25,n1=pn(wx*bs+cf*0.5+3,wy*bs+sf*0.5+8)+0.3*pn(wx*bs*2.2-sf*0.4,wy*bs*2.2+cf*0.4),kd=c01((n1-(L.thr??0.12))*14),kw=c01((-n1-(L.thr2??0.2))*12);
      R=c1[0]+(cd[0]-c1[0])*kd;G=c1[1]+(cd[1]-c1[1])*kd;B=c1[2]+(cd[2]-c1[2])*kd;R+=(255-R)*kw*0.9;G+=(255-G)*kw*0.9;B+=(255-B)*kw*0.9;const ke=c01(1-Math.abs(n1-(L.thr??0.12))*22)*0.6;R+=(c2[0]-R)*ke;G+=(c2[1]-G)*ke;B+=(c2[2]-B)*ke}
    else{let f1=9,f2=9,id=0;for(let q=0;q<n;q++){const dx=wx-px[q],dy=wy-py[q],dd=dx*dx+dy*dy;if(dd<f1){f2=f1;f1=dd;id=q}else if(dd<f2)f2=dd}
      const e=Math.sqrt(f2)-Math.sqrt(f1),ek=c01(1-(e-w)/0.03),b=br[id],lt=dk[id]?0:0.05+0.4*b*b;R=c1[0]+(c2[0]-c1[0])*lt;G=c1[1]+(c2[1]-c1[1])*lt;B=c1[2]+(c2[2]-c1[2])*lt;
      if(dk[id]){const q=0.55+0.35*b;R+=(cd[0]-R)*q;G+=(cd[1]-G)*q;B+=(cd[2]-B)*q}R+=(255-R)*ek;G+=(255-G)*ek;B+=(255-B)*ek}
    const rim=c01((rad-0.8)/0.2)*(L.rimA??0.75),hl=c01(1-Math.hypot(X+0.36,Y+0.42)/0.5)*0.3;R+=(c2[0]-R)*rim+(255-R)*hl;G+=(c2[1]-G)*rim+(255-G)*hl;B+=(c2[2]-B)*rim+(255-B)*hl;
    const o=(j*N+i)*4;d[o]=R;d[o+1]=G;d[o+2]=B;d[o+3]=255*c01((1-rad)*N*0.5)}
  x.putImageData(im,0,0);c.save();c.globalAlpha=L.al??1;c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";c.drawImage(ORBC,-r,-r,2*r,2*r);
  if(L.line){c.globalAlpha=1;c.strokeStyle=kcol(L.c2??1);c.lineWidth=L.line;c.beginPath();c.arc(0,0,r,0,6.2832);c.stroke()}c.restore()};
KP.smoke=function(c,f,L,t,li){KP.nf(c,f,Object.assign({k:"puff",amp:0.28,fq:3.2,m:0.2,co:9,shade:1,fo:L.fo??0.25,c:L.c2??L.c,c2:L.c,ol:L.ol?0.1:0},L,{c:L.c2??L.c,c2:L.c}),t,li)};
const KPAL={arc:["#e24bff","#ffa6ff","#3a0a5c"],fire:["#ff3a12","#ffc23a","#4a0d05"],water:["#1f7dff","#8fe6ff","#082a66"],volt:["#ffe24a","#fff7b0","#2a2208"],gold:["#ffc23a","#fff2a8","#5a3204"],blood:["#e0261c","#ff7a5c","#2a0606"],ice:["#7fd6ff","#e8fbff","#0c3a66"],teal:["#2fd3b5","#b8fff0","#06403a"],smoke:["#3d4f8a","#6f84c4","#141a33"],dust:["#c9b08f","#f3e3c8","#4a3a28"],green:["#2fe05a","#c8ffb0","#064016"],pink:["#ff5fd0","#ffc8f2","#5a0a4a"],slime:["#ffd23a","#fff6a0","#6a4a00"],violet:["#8a5cff","#d8c8ff","#1c0a4a"],white:["#ffffff","#dff3ff","#20304a"]};

// Three independently exportable passes, in symbol radii. Everything is periodic
// in f, including the drifting particles. Never reset the angle mid-stroke.
KP.orb=function(c,f,L){
  const tau=Math.PI*2,p=f*tau,k=L.k,A=P.kC1,B=P.kC2,D=P.kC3;
  const sin=Math.sin,cos=Math.cos,r=.582+.014*sin(2*p),lift=.042*sin(p),fire=k==="fire",pink=k==="pink";
  const disk=(x,y,r,col,al=1)=>{c.globalAlpha=al;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()};
  const shade=(x,y,r,stops)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);
    for(const [at,col] of stops)g.addColorStop(at,col);return g;
  };
  const bloom=(x,y,r,col,al)=>disk(x,y,r,shade(x,y,r,[[0,col],[1,kclr(col)]]),al);
  function ribbon(path,w,col,alpha){
    const pts=Array.from({length:37},(_,i)=>path(i/36));
    kribbon(c,pts,u=>w*Math.pow(Math.max(0,sin(Math.PI*u)),.8)*(.48+.72*u));
    c.globalAlpha=alpha;c.fillStyle=col;c.fill();
  }
  function bubble(x,y,s,al){
    disk(x,y,s,shade(x,y,s,[[0,kclr(A)],[.7,kclr(A)],[.94,B],[1,A]]),al*.85);
    disk(x-.35*s,y-.46*s,s*.19,"#fff",al);
    disk(x+.2*s,y+.72*s,s*.09,B,al);
  }
  function ring(front){
    c.save();c.rotate(-.38);
    for(let j=0;j<3;j++){
      const path=u=>{
        const a=Math.PI*(u+(front?0:1)),R=1.09+.042*sin(4*a-2*p)+j*.06;
        return [R*cos(a),R*.34*sin(a)+.05*cos(3*a-p)];
      };
      ribbon(path,j===0?.136:j===1?.054:.017,[A,B,"#fff"][j],j===2?.8:.94);
    }
    for(let j=0;j<8;j++){
      const a=p+tau*j/8;
      if((sin(a)>0)!==front)continue;
      const R=1.08+.04*sin(4*a-2*p);
      disk(R*cos(a),R*.34*sin(a)+.05*cos(3*a-p),.026+.013*cos(j*3),"#fff",.85);
    }
    c.restore();
  }
  c.save();c.translate(0,lift);
  if(L.pass==="back"){
    bloom(0,0,1.22,A,.40+.06*sin(2*p));
    if(k==="water")ring(false);
    if(pink||fire){
      if(fire)for(let j=0;j<8;j++){
        const u=(f+j/8)%1;
        bloom(.18*sin(6*u+2*j),-.7-.56*u,.24+.12*u,"#6d5363",sin(Math.PI*u)*.62);
      }
      for(let j=0;j<7;j++){
        const x=(j-3)*.145,h=(.97-.12*Math.abs(j-3))*(1+.18*sin(p*3+j*4));
        const flame=u=>[x*(1-.45*u)+.12*u*sin(8*u-2*p+j)+.05*sin(3*u-p),-.17-h*u];
        ribbon(flame,.34,A,.88);ribbon(flame,.19,B,.86);
      }
    }
    if(k==="slime")for(let j=0;j<5;j++){
      const u=(f+j*.4)%1,x=(j-2)*.205,y=.45+.71*u*u;
      const s=.13*sin(Math.PI*u)**.5;
      disk(x,y,s,A);disk(x-.03,y-.045,s*.28,B,s/.13);
      if(u<.74)ribbon(v=>[x,.32+v*(y-.32)],.25*(1-u/.74),A,Math.min(1,u*15));
    }
    if(k==="swirl")for(let j=0;j<3;j++){
      ribbon(u=>{const a=p+j*tau/3+2.8*u,R=.62+.36*u;return [cos(a)*R,sin(a)*R]},.13,A,.64);
    }
  }else if(L.pass==="core"){
    disk(0,0,r,shade(0,0,r,[[0,A],[.43,D],[.78,D],[.96,A],[1,B]]));
    c.save();c.beginPath();c.arc(0,0,r,0,tau);c.clip();
    bloom(-.16,-.22,.62,A,.7);
    if(k==="wind"){
      c.save();c.rotate(-.44);
      for(let j=0;j<5;j++){
        const u=(f*2+j*.4)%1;
        const path=v=>[2.55*u-1.72+v,(j-2)*.185+.065*sin(4*v-p*2+j)];
        ribbon(path,.105,A,.86);ribbon(path,.033,B,.9);
      }
      c.restore();
    }else if(k==="swirl"||pink){
      for(let j=0;j<(pink?5:3);j++){
        const path=u=>{const a=p+j*tau/(pink?5:3)+(pink?1.4:4.1)*u,R=.62-.58*u;
          return [R*cos(a),R*sin(a)]};
        ribbon(path,pink?.07:.175,A,.95);ribbon(path,.042,B,.86);
      }
    }else if(fire){
      for(let j=0;j<5;j++){
        const path=u=>[(j-2)*.155*(1-u*.56)+.08*sin(u*9-p*2+j),.56-u*(.93+.17*sin(j*3+3*p))];
        ribbon(path,.23,A,1);ribbon(path,.115,B,.86);
      }
    }else if(k==="water"||k==="slime"){
      for(let j=0;j<3;j++){
        c.beginPath();c.moveTo(-r,r);
        for(let i=0;i<=40;i++){
          const x=(i/20-1)*r;c.lineTo(x,-.12+.12*j+(k==="slime"?.14*sin(7*x+p+j*.5)+.04*cos(15*x-p):.08*sin(6*x+p*(j===1?-1:1)+3*j)+.055*sin(3*x+2*p)));
        }
        c.lineTo(r,r);c.closePath();c.fillStyle=[B,A,D][j];c.globalAlpha=[.72,.9,.55][j];c.fill();
      }
    }
    if(!pink&&!fire&&k!=="wind")for(let j=0;j<10;j++){
      const u=(f+KH(j,10))%1,s=.025+KH(j,4)*(k==="bubble"?.13:.046);
      bubble(.76*(KH(j,6)-.5)+.061*sin(tau*u+j),.57-u*1.14,s,.85*sin(Math.PI*u));
    }
    if(pink||fire||k==="swirl"){
      const y=fire?.13:0;
      bloom(0,y,.36,B,.94);bloom(0,y,.19,"#fff",.9);
      if(pink){c.save();c.rotate(p/4);kshape(c,"spark",.235+.036*cos(p*3));c.fillStyle="#fff";c.globalAlpha=1;c.fill();c.restore()}
    }
    c.restore();
    c.globalAlpha=.88;c.strokeStyle=B;c.lineWidth=.016;c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
    c.save();c.rotate(-.72+.06*sin(p));c.fillStyle="#fff";c.beginPath();c.ellipse(.03,-.482,.142,.038,0,0,tau);c.fill();
    disk(.219,-.424,.032,"#fff",.78);c.restore();
  }else{
    if(k==="water")ring(true);
    if(k==="wind"){
      c.save();c.rotate(-.44);
      for(let j=0;j<3;j++){
        const a=p*2+tau*j/3;
        const path=u=>[1.18*cos(a-2.92*u),.42*sin(a-2.92*u)+.19*(j-1)];
        ribbon(path,.084,A,.85);ribbon(path,.028,B,.96);
        c.save();c.translate(...path(0));c.rotate(Math.atan2(-.42*cos(a),1.18*sin(a)));
        kshape(c,"leaf",.081);c.fillStyle=B;c.fill();c.restore();
      }
      c.restore();
    }else if(pink){
      for(let j=0;j<3;j++){
        const path=u=>{const a=2*p+j*tau/3+2.25*u,R=.77+.11*sin(2*a-p);return [R*cos(a),R*sin(a)]};
        ribbon(path,.027,B,.92);
      }
    }
    const n=Math.round((L.n||12)*P.kCount);
    for(let j=0;j<n;j++){
      const u=(f+KH(j,32))%1,a=j*2.4+u*1.86,R=.64+.46*u;
      let x=R*cos(a),y=R*sin(a),s=.018+.03*KH(j,17),al=sin(Math.PI*u)**1.3;
      if(fire||pink||k==="bubble"){
        x=(KH(j,7)-.5)*1.48+.13*sin(j+6*u);y=.29-1.49*u;
      }
      if(k==="bubble"){bubble(x,y,s*3,al);continue}
      if(pink||k==="wind"){c.save();c.translate(x,y);kshape(c,"spark",s*1.75);c.fillStyle=B;c.globalAlpha=al;c.fill();c.restore()}
      else{bloom(x,y,s*2.8,A,al*.8);disk(x,y,s*.61,B,al)}
    }
  }
  c.restore();
};

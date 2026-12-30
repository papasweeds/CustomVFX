'use strict';
/* Sparks, own drawing. Behaviour from the example: a small star holds two drawings, in one drawing it throws unequal spikes, air opens the middle and slits the spikes along,
   then every spike snaps at once into dashes on its own line; the dashes thin into dots that drift out and sink a little. */
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},lp=(a,b,u)=>a+(b-a)*u;
function rng(s){let a=(s*7919+13)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const DEF={seed:1,rays:9,length:46,width:6.4,life:13,fan:360,dir:0,small:7,fall:1,uneven:1,squash:.86,center:[128,78],dots:20,open:.3};
function spark(opt){const p={...DEF,...opt},q=rng(p.seed),R=Math.PI/180,[cx,cy]=p.center,X=[],sl=[],st=[],tm=[],full=p.fan>=359;for(let f=0;f<p.life;f++)tm.push(f);
  const mk=(n,L,W,off)=>[...Array(n)].map((_,i)=>{const g=p.fan/(full?n:Math.max(1,n-1)),a=p.dir+(full?i*g+off:(i-(n-1)/2)*g+off*.2)+(q()*2-1)*g*.3*p.uneven,long=lp(1,[1,.62,.86,.55,1.12,.7,.94,.6,.8][(i*1+p.seed)%9],p.uneven);
    const side=full?1:lp(1,.55,Math.pow(Math.abs(i-(n-1)/2)/((n-1)/2||1),1.3));return{a,L:L*long*side*(.93+.14*q()),w:W*lp(1,long,.5),j:[q(),q(),q(),q(),q(),q()]}});
  const S=[...mk(p.rays,p.length,p.width,8),...mk(p.small,p.length*.42,p.width*.62,28)],ids=[];S.forEach((_,i)=>{for(let k=0;k<(i<p.rays?3:2);k++)ids.push((i<p.rays?'ray_':'short_')+String((i<p.rays?i:i-p.rays)+1).padStart(2,'0')+'_'+'abc'[k])});
  const DT=[...Array(p.dots)].map(()=>{const s=S[(q()*p.rays)|0];return{a:s.a+(q()*2-1)*16,v:s.L*(.35+.75*q()),w:.4+.5*q(),l:4+7*q(),t:3.4+q()}});
  for(const t of tm){const F=[],C=[],Z=[],grow=t<2?.36+.03*t:lp(.9,1,ss(2,3,t))+.012*Math.max(0,t-3);
    S.forEach((s,i)=>{const big=i<p.rays,n=big?3:2,a=s.a*R,ca=Math.cos(a),sa=Math.sin(a),L=s.L*grow*(big||t>1?1:1.2),W=s.w*(t<2?.5:1)*lp(1,.8,ss(2,4,t))*(full?1:.78),pt=(u,side)=>[cx+ca*L*u-sa*(side||0),cy-(sa*L*u+ca*(side||0))*p.squash+p.fall*.035*Math.pow(Math.max(0,t-4),2)];
      const inner=t<2?0:t<3?p.open*.55:lp(p.open,p.open*1.25,ss(3,6,t)),prof=u=>W*Math.pow(1-cl(u),.9)*(u<inner+.12?lp(.5,1,cl((u-inner)/.12)):1);
      for(let k=0;k<n;k++){const u0=k/n,u1=(k+1)/n,broke=t-3.4-s.j[5]*.5,N=5,P=[];
        if(broke<0){const a0=Math.max(inner,u0-.04),b0=Math.max(a0+.02,u1+(k===n-1?0:.04));for(let m=0;m<N;m++){const u=lp(a0,b0,m/(N-1));P.push([...pt(u),b0<=inner+.03?0:Math.max(k===n-1&&m===N-1?.14:.1,prof(u))])}}
        else{const life=(big?[1.3,4.6,9][k]:[1.2,5][k])*(.75+.5*s.j[k]),d=broke/life,ce=lp(u0,u1,.45+.3*s.j[k+2])+.018*broke*(1-.4*d),v0=s.j[(k*2+i)%6],hl=(.5/n)*lp(.38,k===n-1?1.35:1.05,v0)*lp(full?1:1.1,.24,Math.pow(cl(d*1.15),.7)),w0=lp(.62,1.12,s.j[(k+i*3+1)%6])*Math.min(big?1.45:1,s.w*([.2,.27,.24][k]))*(1-Math.pow(cl(d),1.6)),sd=(s.j[k]-.5)*s.w*.7;
          for(let m=0;m<N;m++){const v=m/(N-1);P.push([...pt(lp(ce-hl,ce+hl,v),sd),d>=1?0:Math.max(.12,w0*Math.sin(Math.PI*Math.pow(lp(.06,.96,v),lp(.9,1.8,s.j[(k+3)%6]))))])}}
        F.push(P)}
      if(big&&t>=3&&t<3.4+s.j[5]*.5){const o=(s.j[0]-.5)*s.w*.3,Q=[];for(let m=0;m<6;m++){const v=m/5,u=lp(inner-.05,.6+.2*s.j[1],v);Q.push([...pt(u,o*(1-v)+Math.sin(v*9+i*2)*.7*s.j[2]),prof(u)*.52*Math.sin(Math.PI*lp(.35,.97,v))*(1-.75*Math.pow(Math.sin(v*(6+5*s.j[4])+i),4))])}C.push(Q)}
      // the middle opens as a small star
      if(big&&t>=2&&t<4)C.push([0,1,2,3].map(m=>[...pt(p.open*(t<3?.85:1.25)*(.75+.5*s.j[4])*m/3),Math.max(.1,s.w*(t<3?.3:.42)*(1-m/3.2))]))});
    for(const d of DT){const a=t-d.t;if(a<0||a>d.l)continue;const k=a/d.l,r=d.v*(.75+.35*(1-Math.exp(-a/3))),b=d.a*R,Q=[];for(let m=0;m<3;m++){const e=r-(1-m/2)*2.2*(1-k);Q.push([cx+Math.cos(b)*e,cy-Math.sin(b)*e*p.squash+p.fall*.05*a*a,Math.max(.1,d.w*(1-k*k)*[.4,1,.5][m])])}Z.push(Q)}
    X.push(F);sl.push(C);st.push(Z)}
  const E=tm.map(()=>[]);return{ids,W:256,H:180,fps:24,edge:.5,gw:9,X,cr:E,ct:E,st,sl,peak:2}}
module.exports=spark;if(require.main===module)require('fs').writeFileSync(process.argv[2],JSON.stringify(spark(JSON.parse(process.argv[3]||'{}'))));

'use strict';
/* Energy nova, own drawing. A spark gathers dashes, flashes, a ring of commas runs out and brakes. Every comma overlaps the next one, its head throws a thorn outwards.
   The ring thins from the inside, the tails let go, commas pull apart and wind into hooks, splinters and drops go on by themselves. */
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},lp=(a,b,u)=>a+(b-a)*u;
function rng(s){let a=(s*7919+13)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const DEF={life:24,seed:2,arms:5,radius:45,width:7.6,spin:1,squash:.9,thorns:1,center:[128,78]};
function nova(opt){const p={...DEF,...opt},q=rng(p.seed),[cx,cy]=p.center,n=p.arms,N=17,X=[],st=[],sl=[],tm=[],ids=[],J=[...Array(n)].map(()=>[...Array(8)].map(()=>q())),at=(a,r)=>[cx+Math.cos(a)*r,cy-Math.sin(a)*r*p.squash];
  // unequal steps round the ring
  const A=[];let s0=0;for(let i=0;i<n;i++){A.push(s0);s0+=lp(.72,1.3,J[i][0])}A.forEach((a,i)=>A[i]=a/s0*Math.PI*2+.5);
  for(let i=0;i<n;i++)ids.push('comma_'+(i+1));for(let i=0;i<n;i++)ids.push('thorn_'+(i+1));ids.push('seed_a','seed_b');
  const SP=[...Array(26)].map(()=>({a:q()*Math.PI*2,v:16+44*q(),l:6+9*q(),t:5+q()*5,w:.5+.8*q(),r:p.radius*(.55+.4*q()),b:.25+.5*q()})),IN=[...Array(13)].map(()=>({a:q()*6.283,r:26+34*q(),t:q()*2.6,w:.5+.7*q()}));
  for(let t=0;t<p.life;t++){const F=[],Z=[],K=[],T=t-4,R0=T<0?0:p.radius*(1-Math.exp(-(T+.55)/2.3))*(1+.006*Math.max(0,T-6)),rot=p.spin*(1.5*(1-Math.exp(-Math.max(0,T)/4.5))+.05*Math.max(0,T));
    A.forEach((a,i)=>{const j=J[i],nx=(A[(i+1)%n]-a+Math.PI*4)%(Math.PI*2)||Math.PI*2,die=t-(11.5+j[1]*4),lf=7+4*j[2],k=cl(die/lf),let_=ss(-5,lf*.95,die),span=nx*lp(1.5,1.32,ss(1,9,T))*lp(1.12,.78,j[4]),P=[],W=p.width*lp(.8,1.22,j[3])*ss(-.6,.8,T)*lp(1.25,.62,ss(1,8,T));
      for(let m=0;m<N;m++){const s=m/(N-1),u=lp(let_*.52,1,s),hook=Math.pow(cl((u-.62)/.38),1.6),b=a+rot+span*u+.12*hook*ss(6,14,T)*j[5],r=R0*(1+(.26+.3*ss(3,14,T))*(u-.45)+(j[6]>.4?-.34:.2)*ss(6,17,T)*hook+.05*Math.sin(u*5+j[5]*6)*ss(3,9,T)),pr=Math.pow(Math.sin(Math.PI*Math.pow(lp(.01,.985,s),1.9)),.9);let h=W*pr;h=h*(1-.62*k)-W*.55*k*Math.sin(s*(5.5+i*.9)+i*2)**2;
        P.push([...at(b,r),T<0||k>=1?0:Math.max(0,h)])}F.push(P);
      // air on the inner side
      if(T>1.5&&T<17){const e=ss(1.5,7,T)*(1-ss(12,17,T)),Q=[];for(let m=0;m<7;m++){const s=lp(.5,.9,m/6),u=lp(let_*.52,1,s),hook=Math.pow(cl((u-.62)/.38),1.6),b=a+rot+span*u+.12*hook*ss(6,14,T)*j[5],r=R0*(1+(.26+.3*ss(3,14,T))*(u-.45)+(j[6]>.4?-.34:.2)*ss(6,17,T)*hook+.05*Math.sin(u*5+j[5]*6)*ss(3,9,T))-W*lp(.75,.34,e);Q.push([...at(b,r),W*.42*e*Math.sin(Math.PI*lp(.12,.9,m/6))])}K.push(Q)}});
    A.forEach((a,i)=>{const j=J[i],nx=(A[(i+1)%n]-a+Math.PI*4)%(Math.PI*2),P=[],b=t-4.4-j[1]*.8,g=1-Math.exp(-Math.max(0,b+.5)/.9),let_=ss(2.2,7.5,b),L=p.radius*lp(.34,.86,j[7])*p.thorns,on=b>-.4&&b<9;const a1=a+rot+nx*.98,r1=R0*1.0;for(let m=0;m<7;m++){const s=m/6,u=lp(let_*.95,1,s)*g,r=r1+L*u,bb=a1+.34*u*p.spin*(1-.4*u);P.push([...at(bb,r),on?Math.max(0,p.width*.52*(1-ss(3.5,8.5,b))*Math.pow(1-s*.98,.8)*(let_>.05?Math.pow(Math.sin(Math.PI*lp(.12,1,s)),.5):1)):0])}F.push(P)});
    // two small commas that wind up in the middle before the flash
    for(let c=0;c<2;c++){const u=cl(t/4.2),P=[],a0=c*3+1+u*4.2,r0=lp(c?15:20,3.5,u*u);for(let m=0;m<9;m++){const s=m/8;P.push([...at(a0-s*(1.2+u*1.4),r0*(1+.5*s*(1-u))),t<5?(c?2.2:3)*ss(-1,1.5,t)*lp(1,1.7,u)*Math.pow(Math.sin(Math.PI*Math.pow(lp(.06,.98,s),.6)),1):0])}F.push(P)}
    for(const z of IN){const b=t-z.t;if(b<0||t>4)continue;const u=cl(b/3.4),r=lp(z.r,5,u*u),Q=[];for(let m=0;m<4;m++)Q.push([...at(z.a+u*.7+m*.03,r+m*(1.6+4*u)),Math.max(.1,z.w*[.9,1,.7,.25][m])]);Z.push(Q)}
    for(const s of SP){const b=t-s.t;if(b<0||b>s.l)continue;const k=b/s.l,Q=[];for(let m=0;m<4;m++){const e=b-(1-m/3)*1.25*(1-.5*k),r=s.r+s.v*(1-Math.exp(-Math.max(0,e)/3.6));Q.push([...at(s.a+rot*.55+s.b*e*.09*p.spin,r),Math.max(.1,s.w*(1-k*k)*[.25,.75,1,.4][m])])}Z.push(Q)}
    X.push(F);st.push(Z);sl.push(K);tm.push(t)}
  const E=tm.map(()=>[]);return{ids,W:256,H:180,fps:24,X,cr:E,ct:E,st,sl,peak:8,edge:.9,gw:15}}
module.exports=nova;if(require.main===module)require('fs').writeFileSync(process.argv[2],JSON.stringify(nova(JSON.parse(process.argv[3]||'{}'))));

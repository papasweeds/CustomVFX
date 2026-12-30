/* Свет по форме. Тело «надувается»: решаем ∇²H=-1 внутри, для круга это точная полусфера. Нормаль и один источник света дают тень и блик.
   Тень зависит только от формы, поэтому едет вместе с массой и не прыгает. body: поле, строки сверху вниз, больше 0 внутри */
'use strict';
const DEF={lx:-.3,ly:.75,lz:.6,dark:.55,spec:.93,rim:.8,rimL:.7,wave:0,cap:9};
module.exports=function(body,w,h,scale,o={}){const p={...DEF,...o},n=w*h,I=[],id=new Int32Array(n).fill(-1);for(let k=w+1;k<n-w-1;k++)if(body[k]>0&&k%w&&k%w!==w-1){id[k]=I.length;I.push(k)}
 const m=I.length,sh=new Float32Array(n).fill(-1),li=new Float32Array(n).fill(-1);if(!m)return{shadow:sh,highlight:li,zone:li};
 const H=new Float64Array(n),om=1.9;// толщина ограничена cap: широкое тело плоское в середине, а не один большой шар
 const zn=new Float32Array(n).fill(-1),c=1/(p.cap*scale)**2;for(let t=0;t<140;t++)for(let i=0;i<m;i++){const k=I[i];const v=(H[k-1]+H[k+1]+H[k-w]+H[k+w]+1)/(4+c);H[k]+=om*(v-H[k]);if(H[k]<0)H[k]=0}
 const L=Math.hypot(p.lx,p.ly,p.lz),lx=p.lx/L,ly=p.ly/L,lz=p.lz/L,E=new Float32Array(n).fill(1e3);
 // расстояние до края (грубая, но гладкая метрика)
 for(const k of I)E[k]=1e3;for(let k=0;k<n;k++)if(body[k]<=0)E[k]=0;for(let k=w;k<n-w;k++)if(E[k])E[k]=Math.min(E[k],E[k-1]+1,E[k-w]+1,E[k-w-1]+1.414,E[k-w+1]+1.414);for(let k=n-w-1;k>=w;k--)if(E[k])E[k]=Math.min(E[k],E[k+1]+1,E[k+w]+1,E[k+w+1]+1.414,E[k+w-1]+1.414);
 for(const k of I){const nx=-(H[k+1]-H[k-1]),ny=(H[k+w]-H[k-w]),nz=2*Math.sqrt(H[k]),q=Math.hypot(nx,ny,nz)||1,q_=p.at?p.at(k%w,k/w|0):0,s=q_?(nx*q_[0]+ny*q_[1]+nz*q_[2])/q:(nx*lx+ny*ly+nz*lz)/q,d=E[k]/scale;
  const rad=Math.sqrt(H[k])*2/scale;sh[k]=Math.min((p.dark-s)*rad,d-p.rim)*1;li[k]=Math.min((s-p.spec)*rad*3,d-p.rimL);zn[k]=Math.min((s-(p.zone??.7))*rad*3,d-p.rimL)}
 if(p.half!=null){const hf=new Float32Array(n).fill(-1);for(const k of I){const rad=Math.sqrt(H[k])*2/scale;hf[k]=Math.min(sh[k]+p.half*rad,E[k]/scale-p.rim)}return{shadow:sh,half:hf}}return{shadow:sh,highlight:li,zone:zn}};

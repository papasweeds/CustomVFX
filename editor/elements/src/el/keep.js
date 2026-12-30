/* Кадр просят много раз, по разу на каждый кусок: готовые кадры лежат в памяти, а поля кусков обрезаны по своей рамке */
'use strict';
// far: значение вне куска
exports.crop=(a,w,far)=>{const h=a.length/w;let x0=w,x1=-1,y0=h,y1=-1;for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++)if(a[k]!==far){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y}
 const W=x1-x0+1,d=new Float32Array(Math.max(0,W*(y1-y0+1)));for(let y=y0,q=0;y<=y1;y++,q+=W)d.set(a.subarray(y*w+x0,y*w+x1+1),q);return{x0,x1,y0,y1,W,d}};
// куски, слитые по большему значению
exports.top=(o,c,w)=>{for(let y=c.y0,q=0;y<=c.y1;y++)for(let k=y*w+c.x0,z=y*w+c.x1;k<=z;k++,q++)if(c.d[q]>o[k])o[k]=c.d[q];return o};
const open=exports.open=(c,n,w,far)=>{const o=new Float32Array(n).fill(far);for(let y=c.y0,q=0;y<=c.y1;y++,q+=c.W)o.set(c.d.subarray(q,q+c.W),y*w+c.x0);return o};
// память на один набор настроек: целые поля кадра (n точек) лежат обрезанными и раскрываются, когда кадр просят
exports.keep=(max,n,w)=>{let set,M=new Map();return(p,i,make)=>{const s=JSON.stringify(p||0);if(s!==set){set=s;M.clear()}let v=M.get(i);if(!v){const m=make(),F={};for(const k in m)if(m[k]instanceof Float32Array&&m[k].length===n)F[k]=[exports.crop(m[k],w,m[k][0]),m[k][0]];if(M.size>=max)M.delete(M.keys().next().value);M.set(i,v={m:{...m,...Object.fromEntries(Object.keys(F).map(k=>[k,null]))},F});return m}
 const o={...v.m};for(const k in v.F)o[k]=open(v.F[k][0],n,w,v.F[k][1]);return o}};

/* Изгиб разряда: плавный сдвиг пространства в кадрах, где кольцо живёт. Ровная дуга становится рваной волной с крючками, острые места не трогаются. Обёртка над моделью, меняет только поле */
'use strict';
const hash=(a,b,s)=>{let n=Math.imul(a*374761393+b*668265263+s*1442695|0,1);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/2147483648-1},q5=t=>t*t*t*(t*(6*t-15)+10);
const noise=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),a=q5(x-i),b=q5(y-j);return(hash(i,j,s)*(1-a)+hash(i+1,j,s)*a)*(1-b)+(hash(i,j+1,s)*(1-a)+hash(i+1,j+1,s)*a)*b};
module.exports=function(M,o){let W=0;const O=M.origin;const w1=(p,i,F)=>{const A=(o.amp[i]||0)*(p.jag??1);if(!F||!F.body||!A)return F;const b=F.body,w=W,h=b.length/w,out=new Float32Array(b.length),sd=(p.seed||0)%9973+i*131,l=o.len;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x/3,Y=y/3,r=Math.hypot(X-O.x,Y-O.y),z=Math.min(1,Math.max(0,(r-o.r0)/8));/* середину не гнём, там сквозной разряд */
   /* где тихо, где комом: крупный шум */const k=A*z*(.35+1.3*Math.max(0,noise(X/26,Y/26,sd+5)+.25)),dx=k*(noise(X/l,Y/l,sd)+.22*noise(X/l*2.1,Y/l*2.1,sd+1)),dy=k*(noise(X/l,Y/l,sd+2)+.22*noise(X/l*2.1,Y/l*2.1,sd+3));
   let sx=x+dx*3,sy=y+dy*3;sx=Math.min(w-1.01,Math.max(0,sx));sy=Math.min(h-1.01,Math.max(0,sy));const i0=sx|0,j0=sy|0,u=sx-i0,v=sy-j0,c=j0*w+i0;out[y*w+x]=(b[c]*(1-u)+b[c+1]*u)*(1-v)+(b[c+w]*(1-u)+b[c+w+1]*u)*v}
  return{...F,body:out}};
 /* каждый рисунок новый, кусок живёт один кадр: своя кость ему не нужна. Все обрывки идут одной группой, самые мелкие точки убраны */
 const min=o.min||0,ok=m=>!m.free||m.r*m.stretch>=min,ms=(p,i)=>M.masses(p,i).filter(ok).map(m=>m.free&&o.pool?{...m,free:false,group:'scraps'}:m);
 const many=(L)=>{L=L.filter(f=>f&&f.body);if(!L.length)return null;const b=new Float32Array(L[0].body);for(const f of L)for(let k=0;k<b.length;k++)if(f.body[k]>b[k])b[k]=f.body[k];return{body:b}};
 const grp=(p,i,g)=>w1(p,i,g==='scraps'&&o.pool?many([...(M.masses(p,i).some(m=>!m.free&&m.group===g)?[M.fieldGroup(p,i,g)]:[]),...M.masses(p,i).filter(m=>m.free&&ok(m)).map(m=>M.fieldMass(p,i,m.id))]):M.fieldGroup(p,i,g));
 const whole=(p,i)=>o.pool?many([...new Set(ms(p,i).map(m=>m.group))].map(g=>grp(p,i,g)))||M.field(p,i):w1(p,i,M.field(p,i));
 return{...M,masses:ms,frames:p=>{const r=M.frames(p);W=r[0].w;return r},field:whole,fieldGroup:grp,fieldMass:(p,i,id)=>w1(p,i,M.fieldMass(p,i,id))}};

'use strict';
/* several rigs into one skeleton: each keeps its own branch of bones and its own slots. parts:[{id,json,delay(sec),x,y,scale,tint}] back to front */
const r4=x=>Math.round(x*1e4)/1e4;
module.exports=(parts,dur)=>{const bones=[{name:'root'}],slots=[],att={},an={bones:{},slots:{}};let b=[1e9,1e9,-1e9,-1e9];
  for(const p of parts){const J=p.json,ofs=bones.length,D=p.delay||0,k=p.scale||1,nm=n=>n==='fx'?p.id:p.id+'_'+n,A=J.animations.play,map={};let c=0;J.bones.forEach((q,i)=>{if(i===0)return;map[i]=bones.length;bones.push({...q,name:nm(q.name),parent:q.parent==='root'?'root':nm(q.parent),...(q.name==='fx'?{x:p.x||0,y:p.y||0,...(k!==1?{scaleX:k,scaleY:k}:{})}:{})})});
    const sh=v=>v.map(z=>({...z,time:r4((z.time||0)+D)}));
    for(const[n,tl]of Object.entries(A.bones)){if(n==='fx')continue;an.bones[nm(n)]=Object.fromEntries(Object.entries(tl).map(([a,v])=>[a,sh(v)]))}
    for(const s of J.slots){const n=nm(s.name),v={};for(const[a,e]of Object.entries(J.skins[0].attachments[s.name])){const m={...e};if(e.vertices&&e.vertices.length>e.uvs.length){const V=[];for(let i=0;i<e.vertices.length;){const c=e.vertices[i++];V.push(c);for(let j=0;j<c;j++,i+=4)V.push(map[e.vertices[i]],e.vertices[i+1],e.vertices[i+2],e.vertices[i+3])}m.vertices=V}v[e.type==='mesh'?p.id+'_'+a:a]=m}
      att[n]=v;const ren=a=>v[p.id+'_'+a]?p.id+'_'+a:a;slots.push({...s,name:n,bone:nm(s.bone),...(s.attachment?{attachment:ren(s.attachment)}:{})});const t=A.slots[s.name];if(t){const o={};for(const[a,k]of Object.entries(t)){let z=sh(k);if(a==='attachment'){z=z.map(q=>q.name?{...q,name:ren(q.name)}:q);if(D>0)z.unshift({time:0})}o[a]=z}an.slots[n]=o}}
    if(p.tint)for(const s of J.slots){const keys=p.tint(s.name);if(keys)an.slots[nm(s.name)].rgba=keys.map(q=>({time:r4(q[0]),color:q[1].slice(1)+'ff'}))}
    const S=J.skeleton,x=p.x||0,y=p.y||0;b=[Math.min(b[0],x+S.x*k),Math.min(b[1],y+S.y*k),Math.max(b[2],x+(S.x+S.width)*k),Math.max(b[3],y+(S.y+S.height)*k)]}
  // full length
  const f=parts[0].id;an.bones[f]={translate:[{time:0},{time:r4(dur)}]};
  return{skeleton:{spine:'4.2.43',x:Math.floor(b[0]),y:Math.floor(b[1]),width:Math.ceil(b[2]-b[0]),height:Math.ceil(b[3]-b[1]),fps:60,images:'./images/'},bones,slots,skins:[{name:'default',attachments:att}],animations:{play:an}}};

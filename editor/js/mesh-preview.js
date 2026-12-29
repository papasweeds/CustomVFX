"use strict";
// Live previews of wrapped ribbons only. Keep Spine's pose, weighted vertices,
// tint sources and draw order. Submit the mesh triangles together per slot.
// Unsupported attachments and unavailable/lost WebGL fall back to SPL.draw.
const meshPreview=(()=>{
  const quad=[0,1,2,0,2,3],uv=[0,1,0,0,1,0,1,1];
  let renderer;
  function create(){
    const canvas=document.createElement("canvas");
    const gl=canvas.getContext("webgl",{alpha:true,premultipliedAlpha:true,antialias:true,depth:false});
    if(!gl)return null;
    canvas.addEventListener("webglcontextlost",()=>{renderer=null});
    const program=gl.createProgram();
    function attach(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,`
      attribute vec2 pos, uv;
      attribute float alpha;
      varying vec2 tex;
      varying float opacity;
      void main(){ gl_Position=vec4(pos,0.,1.); tex=uv; opacity=alpha; }`);
    attach(gl.FRAGMENT_SHADER,`
      precision mediump float;
      uniform sampler2D image;
      varying vec2 tex;
      varying float opacity;
      void main(){ gl_FragColor=texture2D(image,tex)*opacity; }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    for(const [name,size,offset] of [["pos",2,0],["uv",2,8],["alpha",1,16]]){
      const loc=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,20,offset);
    }
    gl.enable(gl.BLEND);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    const textures=new WeakMap(),batches=[];
    let data=new Float32Array(40960);
    function texture(img){
      if(textures.has(img))return textures.get(img);
      const handle=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,handle);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      textures.set(img,handle);return handle;
    }
    return (ctx,K,t,M,guide)=>{
      const {width:w,height:h}=ctx.canvas;
      if(gl.isContextLost())return false;
      if(canvas.width!==w||canvas.height!==h){
        canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);
      }
      let count=0,n=0;
      function append(img,points,coords,indices,opacity,add){
        const end=n+indices.length*5;
        if(end>data.length){
          const old=data;data=new Float32Array(Math.max(end,n*2));data.set(old);
        }
        const tex=texture(img);
        let batch=batches[count-1];
        if(!batch||batch.tex!==tex||batch.add!==add){
          batch=batches[count]??={};count++;
          batch.tex=tex;batch.add=add;batch.start=n/5;batch.size=0;
        }
        batch.size+=indices.length;
        for(let k=0;k<indices.length;k++){
          const j=2*indices[k],x=points[j],y=points[j+1];
          data[n++]=(M[0]*x+M[2]*y+M[4])*2/w-1;
          data[n++]=1-(M[1]*x+M[3]*y+M[5])*2/h;
          data[n++]=coords[j];data[n++]=coords[j+1];data[n++]=opacity;
        }
      }
      const st=SPL.pose(K,t);
      for(let oi=0;oi<K.slots.length;oi++){
        const i=st.order[oi],slot=K.slots[i];
        if(guide&&i===guide.index){
          const x=guide.w/2,y=guide.h/2;
          append(guide.img,[-x,-y,-x,y,x,y,x,-y],uv,quad,1,false);
        }
        if(!st.act[slot.b]||!st.att[i])continue;
        const a=K.atts[i][st.att[i]];if(!a)continue;
        if(a.type!=="region"&&a.type!=="mesh"||slot.blend&&slot.blend!=="normal"&&slot.blend!=="additive")return false;
        const c=st.col[i],opacity=c[3]*a.c[3];
        if(opacity<=.004)continue;
        const path=SPL.pic(K,i,a,st),img=K.img[path];if(!img)continue;
        const src=SPL.tinted(K,path,img,c[0]*a.c[0],c[1]*a.c[1],c[2]*a.c[2],st.dk[i]);
        append(src,SPL.verts(K,i,st),a.uv||uv,a.tri||quad,Math.min(1,opacity),slot.blend==="additive");
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,n),gl.STREAM_DRAW);
      for(let i=0;i<count;i++){
        const b=batches[i];
        gl.blendFunc(gl.ONE,b.add?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);
        gl.bindTexture(gl.TEXTURE_2D,b.tex);gl.drawArrays(gl.TRIANGLES,b.start,b.size);
      }
      if(gl.isContextLost())return false;
      ctx.drawImage(canvas,0,0);return true;
    };
  }
  function prepare(){
    if(renderer===undefined){
      try{renderer=create()}catch{renderer=null}
    }
  }
  function draw(...args){
    try{
      prepare();
      return renderer?.(...args);
    }catch{renderer=null;return false}
  }
  return {prepare,draw};
})();

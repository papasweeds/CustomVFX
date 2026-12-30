'use strict';
/* Splits one heavy build between several workers. Every worker walks through the same steps, does its own share and keeps the results; the last run only joins them.
   step(fn, empty, from, to): fn returns plain data, from..to is the time when its drawing is on screen.
   mode: null (do everything here), 'part' (i of n), 'join' (data ready), 'draft' (only the drawings seen at the times in at, on a coarser grid). */
let S={mode:null,c:0},D=0;
const seen=(a,b)=>S.at.some(t=>t-D>=a-1e-6&&t-D<b-1e-6);
module.exports={
  start(mode,i,n,data,at,k,full){S={mode,i,n,data:data||{},c:0,at,k:k||(mode==='draft'?1.7:1),full}},
  out(){const d=S.data;S={mode:null,c:0};return d},
  steps(){return S.c},
  partial(){return S.mode==='part'},
  draft(){return S.mode==='draft'},
  /* the draft of all drawings at once can afford the passes that link neighbours in time */
  linked(){return S.mode!=='draft'||!!S.full},
  /* the grid step: k times coarser. 1.4 keeps the outline within a pixel and halves the time, the draft goes further */
  px(p){return p*(S.k||1)},
  /* a part of the effect that starts later */
  later(d,fn){const o=D;D+=d;try{return fn()}finally{D=o}},
  has(a,b){if(S.mode!=='draft')return true;S.c++;return seen(a,b)},
  step(fn,empty,a,b){if(!S.mode)return fn();const k=S.c++;if(S.mode==='draft')return a===undefined||seen(a,b)?fn():empty;if(S.mode==='join')return S.data[k];if(k%S.n!==S.i)return empty;return S.data[k]=fn()}};

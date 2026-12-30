'use strict';
/* Splits one heavy build between several workers. Every worker walks through the same steps, does its own share and keeps the results; the last run only joins them.
   step(fn): fn returns plain data. mode: null (do everything here), 'part' (i of n), 'join' (data ready). */
let S={mode:null,c:0};
module.exports={
  start(mode,i,n,data){S={mode,i,n,data:data||{},c:0}},
  out(){const d=S.data;S={mode:null,c:0};return d},
  partial(){return S.mode==='part'},
  step(fn,empty){if(!S.mode)return fn();const k=S.c++;if(S.mode==='join')return S.data[k];if(k%S.n!==S.i)return empty;return S.data[k]=fn()}};

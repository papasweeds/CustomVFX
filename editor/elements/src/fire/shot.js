'use strict';
/* Огненный снаряд: тот же рисунок, что в fire-procedural/v17 (fire_projectile), с настройками хвоста, толщины и изгиба. */
const L=require('./line.js'),W=require('./warp.js'),SM=require('./smooth.js'),B=require('./brig.js');
module.exports=(o={})=>{const tail=o.tail||1,thick=o.thick||1,bend=o.bend===undefined?1:o.bend,wave=o.wave||0,head=o.head||1,rim=o.rim||1;
 const own=(x,y)=>{const u=Math.max(0,.55-x);return[x>.55?x+.12*L.ss(.6,1.1,x)*Math.max(0,1-y*y*9):.55-u*(1.10+.08*u),-y*(1.12+.10*L.ss(.2,1.3,u))*(1-.42*L.ss(.62,1.12,x))+.05*bend*Math.sin(u*3.2)*u]};
 // хвост тянется плавно от середины головы; голова и хвост толстеют отдельно
 const F=(x,y)=>{const p=own(x,y),u=Math.max(0,.45-p[0]),k=L.ss(0,.9,u),X=p[0]>.45?.45+(p[0]-.45)*head:.45-(u*head*(1-k)+u*tail*k),Y=p[1]*(head*(1-k)+thick*k);return[X,Y+.16*wave*Math.sin(u*tail*3.4)*L.ss(.1,1.1,u)]};
 const D=SM(W('shot',{F}),18,1.0,.6);D.noholes=1;D.limit={up:()=>.14,dn:()=>.06,life:{r:.12,rl:.10,min:5},tup:.045,tdn:.05,small:.010,mix:.6};
 const x0=.45-2.15*Math.max(tail,head),ym=Math.max(.9,.9*Math.max(thick,head)+.2*Math.abs(wave)),r2=v=>Math.round(v*100)/100;
 D.paint=L.painterB({soft:.03,rim:.030*rim,cold:.055*rim,hot:x=>L.ss(-1.05,.55,x>.45?x:.45-(.45-x)/tail)});D.ext=[r2(Math.min(-1.7,x0)),-r2(ym),r2(Math.max(1.3,.45+.85*head)),r2(ym)];
 const gx=x=>.45-(.45-x)*tail;L.grips(D,[['head',.62,0],['middle',gx(0),0],['tail_top',gx(-.65),.32*thick],['tail_bottom',gx(-.65),-.32*thick],['tail_end',gx(-1.25),0]],.34*Math.max(1,tail,thick));
 const r=B.build(D,{un:2400,still:.12,px:.012,colors:['#ff5a08','#ff9612','#ffce2e','#fff4b4'],levels:[.5,.5],glow:.35,it:1.5,ic:1.1,fps:30,inf:3,seg:.24,halo:[[.085,'14'],[.034,'26']],tol:.0044,minA:.0025});return r&&r.json};

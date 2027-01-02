"use strict";
// own keys only: names like "__proto__" or "constructor" in a loaded file are never taken for an effect or a setting
const own=(o,k)=>o!=null&&typeof k==="string"&&Object.prototype.hasOwnProperty.call(o,k);
// Defaults, effect table, control groups
const DEFAULT_IMG="assets/high_chip_spade.png?v=01020753";
const BASE={ease:"snap",punch:0.6,reverse:false,
  cell:6,maxParts:500,round:0,shrink:0,life:0,pspin:0,seed:1,dir:"down",delay:0.3,sweep:1.2,jitter:0.18,gravity:1400,gvar:0.35,spread:60,kick:40,
  tintCol:"#ffffff",tintAmt:0,heat:0,glow:0,glowR:12,flicker:0,
  boltCol:"#5fd8ff",boltN:2,boltW:1.6,boltAmp:22,branches:6,boltRate:24,sparks:220,
  flameCol:"#ffd24a",flameCol2:"#ff4a12",flames:700,flameSize:26,flameRise:170,flameLife:0.6,
  crGlow:1,crGlowCol:"#ffd257",crGlowW:7,crRays:12,crRayLen:0.9,crRayW:9,shards:60,crackTime:0.45,crackW:1.2,crackCol:"#0a0a0c",spin:160,shake:6,burst:120,impX:50,impY:35,
  gType:"band",gCol:"#ffffff",gInt:0.9,gDur:0.9,gPause:0.6,gAngle:20,gWidth:60,gCount:14,gSize:36,gOnly:false,
  toonMode:"wave",toonPal:"fire",toonC1:"#ff4d14",toonC2:"#ff9a1a",toonC3:"#ffe24d",toonLine:"#4a0d05",toonLineW:0,toonGlow:1,toonHot:0.6,
  toonSize:54,toonH:150,toonStretch:1.5,toonRise:210,toonCurl:40,toonRag:0.62,toonHoles:0.6,toonBulb:0.9,toonSparks:30,toonIn:0.6,toonHold:1,toonDur:0.9,toonOut:0.8,toonMid:0.7,toonCore:0.44,toonBase:60,toonBehind:true,toonLoop:1.6,toonOnly:false,
  popAmt:0.22,popDur:0.8,popPause:0.5,popRot:5,popCol:"#ffe66b",popRing:10,popRays:12,
  puffN:9,puffSize:70,puffDist:90,puffDur:0.75,puffCol:"#ffffff",puffCol2:"#c9d2e8",
  slAngle:-18,slOff:0,slHold:0.35,slCreep:5,slW:10,slCurve:0.5,slSep:560,slSparks:46,slCol:"#ffffff",slGlow:"#ffc640",
  stN:16,stSize:46,stDist:150,stDur:0.9,stPause:0.4,stShape:"star",stCol:"#ffd83a",stCol2:"#ff5fa2",stSpin:200,
  fbN:12,fbH:120,fbSize:64,fbReach:0.9,fbDur:0.8,fbPause:0.5,fbCurl:26,fbKeep:"stay",fbBehind:false,
  auCol:"#ffe14a",auW:9,auN:2,auSpread:0.28,auDur:1.2,auGlow:1,
  tfKind:"drop",tfDur:0.9,tfPause:0.5,tfAmp:1,tfTurns:1,tfShadow:0.6,
  fxPix:0,fxPoster:0,fxNoise:0,fxScan:0,fxShift:0,fxCurve:0,gifColors:"128",
  sp:"",spEd:"",lay:"",padLink:true,spX:0,spY:0,spFit:false,spPull:35,spBehind:false,spTint:0,
  kit:"",kT:1,kSize:1,kCount:1,kGlow:0.8,kPause:0.4,kOnly:false,kC1:"#e24bff",kC2:"#ffa6ff",kC3:"#3a0a5c",
  pad:15,soft:15};
const PXKEYS=["cell","gravity","spread","kick","glowR","boltW","boltAmp","flameSize","flameRise","crackW","crGlowW","shake","burst","gWidth","gSize","toonSize","toonH","toonCurl","toonRise","toonLineW","popRing","puffSize","puffDist","slSep","slCreep","slW","fbH","fbSize","fbCurl","stSize","stDist","auW"];
const PAL={fire:{toonC1:"#ff4d14",toonC2:"#ff9a1a",toonC3:"#ffe24d",toonLine:"#4a0d05",toonLineW:0,toonGlow:1},
  purple:{toonC1:"#8a1ee6",toonC2:"#ec2f92",toonC3:"#f8e63c",toonLine:"#140a2e",toonLineW:3,toonGlow:0},
  blue:{toonC1:"#1b5cff",toonC2:"#2fc2ff",toonC3:"#eaffff",toonLine:"#071447",toonLineW:0,toonGlow:1},
  green:{toonC1:"#16a53a",toonC2:"#8fe63c",toonC3:"#f6ffb0",toonLine:"#06330f",toonLineW:3,toonGlow:0}};
const FX={
  dissolve:{poster:0.31,name:"1 · Осыпание",spine:1,raw:1,preset:{cell:32,maxParts:100,dir:"up",delay:0.16,sweep:0.86,ease:"lin",jitter:0.22,spread:98,kick:55,gravity:990,pspin:280,punch:0.18,shrink:0.32,pad:42,soft:28}},
  electric:{poster:0.37,name:"2 · Электрическая волна",spine:1,raw:1,preset:{cell:30,maxParts:100,dir:"left",ease:"lin",delay:0.16,sweep:0.76,pad:40,soft:26,round:0.22,shrink:0.6,jitter:0.08,spread:195,kick:185,gravity:1180,life:0.78,tintCol:"#74ddff",tintAmt:0.48,heat:0.1,glow:0.38,glowR:12,flicker:0.16,pspin:320,boltN:2,boltW:2.2,boltAmp:14,branches:4,sparks:110,punch:0.25}},
  fire:{poster:0.29,name:"3 · Волна огня (частицы)",spine:1,raw:1,preset:{cell:31,maxParts:100,ease:"lin",delay:0.16,sweep:0.88,pad:46,soft:28,jitter:0.15,round:0.72,shrink:0.85,life:0.78,gravity:-575,gvar:0.4,spread:96,kick:84,pspin:210,tintCol:"#ff6716",tintAmt:0.78,heat:0.14,glow:0.6,glowR:17,flicker:0.13,flames:195,flameSize:39,flameRise:205,flameLife:0.43,punch:0.18}},
  crack:{poster:0.4,name:"4 · Трещины и опадание",spine:1,preset:{pad:58,soft:34,delay:0.07,sweep:0.34,ease:"inOut",jitter:0.33,spread:56,kick:86,gvar:0.26,gravity:1150,burst:215,spin:340,shards:42,impY:46,crackTime:0.34,crGlowCol:"#ffae37",crGlowW:5,crRays:9,crRayW:12,crRayLen:1.05,punch:0.38,shake:4}},
  glint:{poster:0.3,name:"5 · Блики",preset:{}},
  toon:{toon:1,poster:0.36,name:"6а · Огонь: волна снизу вверх",preset:{toonMode:"wave",dir:"up",delay:0.3,sweep:1.6,pad:150,soft:8,toonBehind:false}},
  toonIdle:{toon:1,poster:0.3,name:"6б · Огонь: горение снизу (idle)",preset:{toonMode:"idle",pad:150,soft:8,toonBehind:false,toonBase:94,toonH:190}},
  toonPerim:{toon:1,poster:0.3,name:"6в · Огонь: горение по контуру",preset:{toonMode:"perim",pad:150,soft:8,toonBehind:true,toonH:120}},
  toonIgnite:{toon:1,poster:0.4,name:"6г · Огонь: воспламенение",preset:{toonMode:"ignite",pad:150,soft:8,toonBehind:true,toonH:120}},
  toonBurst:{toon:1,poster:0.4,name:"6д · Огонь: от центра к краям",preset:{toonMode:"burst",pad:126,soft:22,toonH:89,toonSize:48,toonRise:175,toonDur:0.78,toonOut:0.54,toonRag:0.46,toonBehind:false,delay:0.15}},
  toonImplode:{toon:1,poster:0.43,name:"6е · Огонь: от краёв к центру",preset:{toonMode:"implode",pad:126,soft:22,toonH:84,toonSize:46,toonRise:175,toonDur:0.92,toonOut:0.55,toonRag:0.46,toonBehind:false,delay:0.15}},
  pop:{retired:true,poster:0.24,name:"7 · Удар-пульс (win)",spine:1,preset:{pad:90,soft:14}},
  puff:{poster:0.42,name:"8 · Пуф — исчезновение в дым",preset:{pad:90,soft:18,puffN:10,puffSize:76,puffDist:123,puffDur:0.86,puffCol:"#f6f4ff",puffCol2:"#9c9bc8",toonLine:"#392957",toonLineW:2}},
  slash:{poster:0.42,name:"9 · Разрез пополам",spine:1,preset:{pad:90,soft:14,delay:0.3,spin:130,kick:150,gravity:2300,toonLine:"#1c1430",toonLineW:2.5}},
  stars:{poster:0.3,name:"10 · Взрыв звёзд",spine:1,preset:{pad:126,soft:16,stSize:52,stN:19,stDist:168,stDur:1.04,stSpin:240,stCol2:"#ff8546",toonLine:"#752208",toonLineW:1.8}},
  aura:{poster:0.2,name:"11 · Контур-свечение",spine:1,preset:{pad:70,soft:14,auCol:"#48caff",auW:7,auN:1,auDur:2.2,auSpread:0.11,auGlow:1.32}},
  blast:{poster:0.31,name:"12 · Огненный удар из центра",preset:{pad:132,soft:22,fbN:9,fbH:125,fbSize:78,fbReach:0.83,fbCurl:46,fbDur:0.76}},
  tfDrop:{tf:1,spine:1,poster:0.3,name:"М1 · Влёт: падение с отскоком",preset:{tfKind:"drop",tfDur:1,pad:50,soft:10}},
  tfSide:{tf:1,spine:1,poster:0.3,name:"М2 · Влёт сбоку с доводкой",preset:{tfKind:"side",tfDur:0.8,pad:50,soft:10}},
  tfZoom:{tf:1,spine:1,poster:0.3,name:"М3 · Вылет из глубины",preset:{tfKind:"zoom",tfDur:0.7,pad:60,soft:10}},
  tfFloat:{tf:1,spine:1,poster:0.25,name:"М4 · Парение (idle)",preset:{tfKind:"float",tfDur:2.2,pad:40,soft:10}},
  tfJelly:{tf:1,spine:1,poster:0.12,name:"М5 · Желе-покачивание (idle)",preset:{tfKind:"jelly",tfDur:1.4,pad:40,soft:10}},
  tfFlipY:{tf:1,spine:1,poster:0.2,name:"3D-1 · Переворот-монета",preset:{tfKind:"flipY",tfDur:0.9,pad:40,soft:10}},
  tfFlipX:{tf:1,spine:1,poster:0.2,name:"3D-2 · Кувырок",preset:{tfKind:"flipX",tfDur:0.9,pad:40,soft:10}},
  tfTilt:{tf:1,spine:1,poster:0.2,name:"3D-3 · Покачивание в перспективе",preset:{tfKind:"tilt",tfDur:2,pad:40,soft:10}},
  tfSpinIn:{tf:1,spine:1,poster:0.35,name:"3D-4 · Появление вращением",preset:{tfKind:"spinIn",tfDur:1,tfTurns:2,pad:50,soft:10}},
  tfPopOut:{tf:1,spine:1,poster:0.3,name:"3D-5 · Выпрыгивание на зрителя",preset:{tfKind:"popOut",tfDur:0.9,pad:120,soft:14}}
};
const IMG={src:null,data:null,W:0,H:0,K:1,rowExt:[],colExt:[],name:"dissolve",area:1};
const PL={t:0,playing:true,hold:0};
const blankS=()=>({src:null,srcR:null,data:null,W:0,H:0,parts:[],order:[],blobs:[],stars:[],tng:[],holes:[],puffs:[],trail:[],drops:[],fg:null,t0min:0,t0max:0,bits:[],sil:null,silM:0,rowExt:[],colExt:[],duration:0,loop:false,ant:0,cellUsed:0});
const CTX={};for(const k in FX)CTX[k]={P:Object.assign({fx:k,scale:1,fps:30,smooth:true},BASE,FX[k].preset),S:blankS(),dirty:true,poster:true};
let cur="dissolve",P=CTX[cur].P,S=CTX[cur].S;
function use(fx){P=CTX[fx].P;S=CTX[fx].S}
// the container margin can differ by width and height: the effect is computed with the larger one and the frame is cut to padX / padY
const padX=()=>P.padX==null?P.pad:P.padX,padY=()=>P.padY==null?P.pad:P.padY,FW=()=>S.W+2*padX(),FH=()=>S.H+2*padY();
function padNorm(){if(P.padX==null||P.padY==null){P.padX=P.padY=P.pad}P.pad=Math.max(P.padX,P.padY)}
function ensure(fx){use(fx);if(CTX[fx].dirty){padNorm();build();CTX[fx].dirty=false;S.baseDur=S.duration;layDur()}}
const PARTS=["dissolve","electric","fire"],FALL=["dissolve","electric","fire","crack"];
const GROUPS=[
  {t:"Движение",fx:null,items:[{k:"ease",l:"Характер",type:"select",opts:[["snap","Хлёсткий, мультяшный"],["inOut","Плавный (ease in-out)"],["lin","Линейный"]]},["punch","Оттяжка и перелёт",0,1,0.05],{k:"reverse",l:"Задом наперёд (появление вместо исчезновения)",type:"check"}]},
  {t:"Частицы",fx:PARTS,items:[["cell","Размер частицы, px",2,40,1],["maxParts","Макс. частиц (меньше — легче в Spine)",50,5000,50],["round","Скругление частиц",0,1,0.05],["shrink","Уменьшение в полёте",0,1,0.05],["pspin","Вращение частиц, °/с",0,720,5],["life","Время жизни, с (0 — до границы)",0,4,0.05],["seed","Сид (вариант разброса)",1,999,1]]},
  {t:"Осколки",fx:["crack"],items:[["shards","Количество осколков",6,300,1],["crackTime","Время растрескивания, с",0,3,0.05],["crackW","Толщина трещин, px",0,5,0.1],{k:"crackCol",l:"Цвет трещин",type:"color"},["crGlow","Свечение из трещин",0,2,0.05],{k:"crGlowCol",l:"Цвет свечения",type:"color"},["crGlowW","Ширина свечения, px",1,40,0.5],["crRays","Лучи из точки удара, шт",0,36,1],["crRayLen","Длина лучей, доля контейнера",0.1,1.2,0.05],["crRayW","Ширина лучей, °",1,40,0.5],["shake","Тряска от удара, px",0,40,1],["burst","Разлёт от точки удара, px/с",0,600,5],["spin","Вращение осколков, °/с",0,720,5],["impX","Точка удара X, %",0,100,1],["impY","Точка удара Y, %",0,100,1],["seed","Сид (рисунок трещин)",1,999,1]]},
  {t:"Волна",fx:FALL,items:[{k:"dir",l:"Направление",type:"select",opts:[["down","Сверху вниз"],["up","Снизу вверх"],["left","Слева направо"],["right","Справа налево"],["all","Всё сразу"]]},["delay","Пауза до распада, с",0,2,0.05],["sweep","Длительность волны, с",0,4,0.05],["jitter","Неровность волны",0,1,0.01]]},
  {t:"Физика",fx:FALL,items:[["gravity","Гравитация, px/с² (минус — вверх)",-3000,4000,10],["gvar","Разброс веса",0,0.9,0.01],["spread","Разлёт в стороны, px/с",0,400,1],["kick","Подброс вверх, px/с",0,400,1]]},
  {t:"Цвет и свечение",fx:PARTS,items:[{k:"tintCol",l:"Цвет окраски",type:"color"},["tintAmt","Сила окраски",0,1,0.05],["heat","Накал перед отрывом, с",0,1,0.01],["glow","Свечение",0,3,0.05],["glowR","Радиус свечения, px",2,60,1],["flicker","Мерцание",0,1,0.05]]},
  {t:"Молнии",fx:["electric"],items:[{k:"boltCol",l:"Цвет молнии",type:"color"},["boltN","Молний на фронте",0,6,1],["boltW","Толщина, px",0.5,6,0.1],["boltAmp","Размах зигзага, px",0,60,1],["branches","Ответвления",0,16,1],["boltRate","Частота мерцания, Гц",5,60,1],["sparks","Искры",0,600,10]]},
  {t:"Пламя",fx:["fire"],items:[{k:"flameCol",l:"Цвет ядра",type:"color"},{k:"flameCol2",l:"Цвет края",type:"color"},["flames","Количество языков",0,2000,10],["flameSize","Размер, px",4,80,1],["flameRise","Скорость подъёма, px/с",0,600,5],["flameLife","Время жизни, с",0.1,2,0.05]]},
  {t:"Блик",fx:["glint"],items:[{k:"gType",l:"Вид блика",type:"select",opts:[["band","Полоса"],["double","Двойная полоса"],["ring","Кольцо от центра"],["pulse","Вспышка"],["stars","Искры-звёзды"],["bandstars","Полоса + звёзды"]]},{k:"gCol",l:"Цвет",type:"color"},["gInt","Яркость",0,2,0.05],["gDur","Длительность, с",0.1,4,0.05],["gPause","Пауза перед повтором, с",0,4,0.05],["gAngle","Наклон полосы, °",-80,80,1],["gWidth","Ширина полосы / кольца, px",4,300,1],["gCount","Количество звёзд",1,60,1],["gSize","Размер звёзд, px",4,160,1],["impX","Центр кольца X, %",0,100,1],["impY","Центр кольца Y, %",0,100,1],["seed","Сид (места звёзд)",1,999,1],{k:"gOnly",l:"Только блик, без картинки",type:"check"}]},
  {t:"Огонь: вариант и тайминг",fx:["toon"],items:[{k:"toonMode",l:"Вариант",type:"select",mode:1,opts:[["wave","Волна — сжигает картинку"],["idle","Горение снизу (цикл)"],["perim","Горение по контуру (цикл)"],["ignite","Воспламенение → горение → затухание"],["burst","От центра к краям"],["implode","От краёв к центру"]]},
    {k:"dir",l:"Волна: направление",type:"select",opts:[["up","Снизу вверх"],["down","Сверху вниз"]]},["delay","Пауза до начала, с",0,2,0.05],["sweep","Волна: длительность, с",0.1,4,0.05],["toonDur","Центр/края: длительность, с",0.2,3,0.05],["toonIn","Воспламенение: разгорание, с",0.1,3,0.05],["toonHold","Воспламенение: горение, с",0,5,0.1],["toonOut","Затухание, с",0.1,3,0.05],["toonLoop","Цикл: длина, с",0.5,4,0.1],["toonBase","Горение снизу: линия огня, % высоты",0,100,1],{k:"toonBehind",l:"Огонь за картинкой",type:"check"},{k:"toonOnly",l:"Только огонь, без картинки",type:"check"}]},
  {t:"Пламя",fx:["toon"],items:[["toonH","Высота пламени, px",10,600,1],["toonSize","Размер клубов, px",10,300,1],["toonBulb","Объём очагов (0 — ровная полоса)",0,1,0.05],["toonStretch","Вытянутость",0.6,4,0.05],["toonRise","Скорость потока, px/с",0,1500,5],["toonCurl","Завихрение, px",0,200,1],["toonRag","Рваность края",0,1.5,0.05],["toonHoles","Прорехи и серпы",0,1.5,0.05],["toonSparks","Искры",0,200,2],["seed","Сид (рисунок пламени)",1,999,1]]},
  {t:"Цвета и обводка",fx:["toon"],items:[{k:"toonPal",l:"Палитра",type:"select",pal:1,opts:[["fire","Огненная"],["purple","Фиолетовая с обводкой"],["blue","Синяя"],["green","Зелёная с обводкой"]]},{k:"toonC1",l:"Внешний слой",type:"color"},{k:"toonC2",l:"Средний слой",type:"color"},{k:"toonC3",l:"Ядро",type:"color"},["toonMid","Размер среднего слоя",0.1,1,0.01],["toonCore","Размер ядра",0.1,1,0.01],["toonHot","Белый жар у основания",0,1,0.05],["toonGlow","Свечение вокруг",0,2,0.05],{k:"toonLine",l:"Цвет обводки",type:"color"},["toonLineW","Толщина обводки, px",0,12,0.5]]},
  {t:"Удар-пульс",fx:["pop"],items:[["popAmt","Сила увеличения",0,0.8,0.01],["popDur","Длительность, с",0.2,3,0.05],["popPause","Пауза перед повтором, с",0,4,0.05],["popRot","Покачивание, °",0,30,0.5],{k:"popCol",l:"Цвет кольца и лучей",type:"color"},["popRing","Толщина кольца и лучей, px",0,60,1],["popRays","Количество лучей",0,32,1],{k:"toonLine",l:"Цвет обводки",type:"color"},["toonLineW","Толщина обводки, px",0,12,0.5]]},
  {t:"Пуф",fx:["puff"],items:[["puffN","Клубов дыма",3,24,1],["puffSize","Размер клубов, px",8,300,1],["puffDist","Разлёт, px",0,400,1],["puffDur","Длительность дыма, с",0.2,3,0.05],{k:"puffCol",l:"Цвет дыма",type:"color"},{k:"puffCol2",l:"Цвет тени",type:"color"},{k:"toonLine",l:"Цвет обводки",type:"color"},["toonLineW","Толщина обводки, px",0,12,0.5],["seed","Сид (форма дыма)",1,999,1]]},
  {t:"Клинок",fx:["slash"],items:[["slAngle","Наклон разреза, °",-85,85,1],["slOff","Высота разреза, % (минус — выше)",-45,45,1],["slW","Толщина клинка, px",2,60,1],["slCurve","Изгиб клинка",0,1.5,0.05],{k:"slCol",l:"Цвет лезвия",type:"color"},{k:"slGlow",l:"Цвет накала",type:"color"},["slSparks","Искры",0,200,2],{k:"toonLine",l:"Цвет обводки",type:"color"},["toonLineW","Толщина обводки, px",0,12,0.5]]},
  {t:"Разрез: тайминг и разлёт",fx:["slash"],items:[["delay","Пауза до удара, с",0.1,2,0.05],["slHold","Замирание после удара, с",0,1.5,0.05],["slCreep","Сползание в замедлении, px",0,40,1],["slSep","Скорость разлёта, px/с",0,1500,10],["gravity","Гравитация, px/с²",-3000,6000,10],["kick","Подброс вверх, px/с",0,600,5],["spin","Вращение половин, °/с",0,540,5],["seed","Сид (искры)",1,999,1]]},
  {t:"Взрыв звёзд",fx:["stars"],items:[{k:"stShape",l:"Форма",type:"select",opts:[["star","Звезда"],["spark","Искра (4 луча)"],["circle","Кружок"]]},["stN","Количество",3,60,1],["stSize","Размер, px",6,200,1],["stDist","Разлёт, px",10,500,1],["stDur","Длительность, с",0.2,3,0.05],["stPause","Пауза перед повтором, с",0,4,0.05],["stSpin","Вращение, °/с",0,720,5],{k:"stCol",l:"Цвет 1",type:"color"},{k:"stCol2",l:"Цвет 2",type:"color"},{k:"toonLine",l:"Цвет обводки",type:"color"},["toonLineW","Толщина обводки, px",0,12,0.5],["seed","Сид (расклад)",1,999,1]]},
  {t:"Контур-свечение",fx:["aura"],items:[{k:"auCol",l:"Цвет",type:"color"},["auW","Толщина контура, px",1,40,1],["auN","Расходящихся волн",0,5,1],["auSpread","Размах волн",0,1,0.01],["auDur","Длина цикла, с",0.3,4,0.05],["auGlow","Мягкое свечение",0,2,0.05]]},
  {t:"Огненный удар",fx:["blast"],items:[{k:"fbKeep",l:"Символ",type:"select",opts:[["stay","Остаётся"],["vanish","Сгорает во вспышке"]]},{k:"fbBehind",l:"Огонь за символом",type:"check"},["fbDur","Длительность удара, с",0.3,3,0.05],["fbPause","Пауза перед повтором, с",0,4,0.05],["fbReach","Дальность, доля контейнера",0.3,1,0.01],["fbN","Количество языков",4,40,1],["fbH","Длина языков, px",10,500,1],["fbSize","Ширина языков, px",8,250,1],["fbCurl","Изгиб, px",0,120,1],["seed","Сид (рисунок)",1,999,1]]},
  {t:"Цвета и обводка",fx:["blast"],items:[{k:"toonPal",l:"Палитра",type:"select",pal:1,opts:[["fire","Огненная"],["purple","Фиолетовая с обводкой"],["blue","Синяя"],["green","Зелёная с обводкой"]]},{k:"toonC1",l:"Внешний слой",type:"color"},{k:"toonC2",l:"Средний слой",type:"color"},{k:"toonC3",l:"Ядро",type:"color"},["toonMid","Размер среднего слоя",0.1,1,0.01],["toonCore","Размер ядра",0.1,1,0.01],["toonHot","Белый жар в центре",0,1,0.05],["toonGlow","Свечение вокруг",0,2,0.05],{k:"toonLine",l:"Цвет обводки",type:"color"},["toonLineW","Толщина обводки, px",0,12,0.5]]},
  {t:"Движение символа",fx:["tf"],items:[["tfDur","Длительность, с",0.2,5,0.05],["tfPause","Пауза перед повтором, с (для циклов с паузой)",0,4,0.05],["tfAmp","Амплитуда",0,2.5,0.05],["tfTurns","Обороты (перевороты, вращение)",1,6,1],["tfShadow","Тень под символом",0,1,0.05]]},
  {t:"VFX-пресет",fx:["sp"],items:[["kT","Растяжение времени ×",0.3,4,0.05],["kSize","Размер эффекта ×",0.2,3,0.05],["kGlow","Свечение",0,2,0.05],["spTint","Перекраска",0,1,0.05],{k:"kC1",l:"Цвет перекраски",type:"color"},["kPause","Пауза после эффекта, с",0,3,0.05],["spX","Сдвиг по горизонтали, %",-60,60,1],["spY","Сдвиг по вертикали, %",-60,60,1],{k:"kOnly",l:"Только эффект, без картинки",type:"check"},{k:"spBehind",l:"Эффект под картинкой",type:"check"}]},
  {t:"VFX-пресет",fx:["kit"],items:[["kT","Растяжение времени ×",0.3,4,0.05],["kSize","Размер эффекта ×",0.3,2.5,0.05],["kCount","Количество частиц ×",0,3,0.1],["kGlow","Свечение",0,2,0.05],{k:"kC1",l:"Основной цвет",type:"color"},{k:"kC2",l:"Второй цвет",type:"color"},{k:"kC3",l:"Тёмный цвет / обводка",type:"color"},["kPause","Пауза после эффекта, с",0,3,0.05],["seed","Сид (вариант)",1,999,1],{k:"kOnly",l:"Только эффект, без картинки",type:"check"}]},
  {t:"Отступ контейнера и край",fx:null,items:[["padX","По ширине",0,200,1],["padY","По высоте",0,200,1],["soft","Мягкость края, px",0,200,1]]},
  {t:"Пост-эффекты",fx:null,note:"Есть в спрайт-листе, GIF и видео. В файл Spine не попадают.",items:[["fxPix","Пикселизация (размер пикселя; 0 — выкл.)",0,24,1],["fxPoster","Уровней цвета (0 — выкл.)",0,16,1],["fxNoise","Шум",0,1,0.05],["fxScan","Строки развёртки",0,1,0.05],["fxShift","CRT: сдвиг цветов",0,1,0.05],["fxCurve","CRT: выгнутый экран",0,1,0.05]]}
];

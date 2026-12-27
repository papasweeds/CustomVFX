/* Sounds tab: the team's sound library by category, with preview, simple editing and download as WAV, OGG or MP3.
   The list and categories come from sounds/library.json; the sound files sit next to it in sounds/.
   Everything runs in the browser: sounds are decoded with Web Audio, edits are rendered with OfflineAudioContext,
   WAV is written here, MP3 and OGG go through the LAME and Vorbis encoders in sfx/enc/ (wasm-media-encoders, MIT), loaded on first use.
   What a person changes (favourites, edits, moves between categories, settings) stays in that person's browser: localStorage "cvfx.sfx.v1".
   Own files dropped on the page are kept only until the page is reloaded. */
(function(){
  const host=document.getElementById("sfx");if(!host)return;
  const UIX=window.cvfxUI;
  const BASE="sounds/",ENC="sfx/enc/",KEY="cvfx.sfx.v1";
  let ST={fav:{},move:{},edit:{},names:{},cats:{},fmt:"wav",ql:"std",vol:.8,auto:true};
  try{const v=JSON.parse(localStorage.getItem(KEY)||"{}");if(v&&typeof v==="object")for(const k in ST)if(v[k]!=null&&typeof v[k]===typeof ST[k])ST[k]=v[k]}catch(e){}
  if(!/^(wav|ogg|mp3)$/.test(ST.fmt))ST.fmt="wav";if(!/^(low|std|max)$/.test(ST.ql))ST.ql="std";for(const k of["fav","move","edit","names","cats"])if(!ST[k]||Array.isArray(ST[k]))ST[k]={};if(!(ST.vol>=0&&ST.vol<=1))ST.vol=.8;
  const SHARED=["fav","move","edit","names","cats"],reread=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||"{}");if(v&&typeof v==="object")for(const k of SHARED)ST[k]=v[k]&&typeof v[k]==="object"&&!Array.isArray(v[k])?v[k]:{}}catch(e){}};
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){toast(UIX.t("failed"))}};
  const L=()=>{try{return JSON.parse(localStorage.getItem("cvfx.prefs.v1")||"{}").lang||"ru"}catch(e){return"ru"}};
  const TR={en:{"Поиск по названию":"Search by name","Все":"All","Избранное":"Favourites","Мои файлы":"My files","Прочее":"Other","Ничего не найдено":"Nothing found","Автопрослушивание":"Auto-preview","Громкость":"Volume","Скачать выбранные":"Download selected","Добавить файлы":"Add files","Скачать раскладку":"Download layout","Формат для выбранных":"Format for selected","Качество":"Quality","Сжато":"Small","Обычно":"Normal","Максимум":"Best","Слушать":"Play","Стоп":"Stop","Править":"Edit","В избранное":"Favourite","Скачать":"Download","Выбрать":"Select","стерео":"stereo","моно":"mono","изменён":"edited","Загрузка…":"Loading…","Не удалось загрузить список звуков":"Could not load the sound list","Не удалось открыть звук":"Could not open the sound","Готовлю":"Preparing","из":"of","Готово":"Done","Сбросить":"Reset","Прослушать":"Play","По кругу":"Loop","Громкость, дБ":"Gain, dB","Нормализовать":"Normalize","Плавное начало, мс":"Fade in, ms","Плавный конец, мс":"Fade out, ms","Скорость и тон":"Speed and pitch","Частота":"Sample rate","Каналы":"Channels","Как в исходнике":"As source","Моно":"Mono","Стерео":"Stereo","Задом наперёд":"Reverse","Начало":"Start","Конец":"End","Длина":"Length","Имя файла":"File name","Перетащите края, чтобы обрезать. Клик по волне — слушать с этого места.":"Drag the edges to trim. Click the wave to play from there.","Правки сохраняются в этом браузере и идут в скачивание.":"Edits are kept in this browser and go into the download.","Звуки скоро появятся здесь.":"Sounds will appear here soon.","Свои файлы можно перетащить на страницу: прослушать, обрезать и скачать в WAV, OGG или MP3.":"You can drop your own files on the page: play, trim and download them as WAV, OGG or MP3.","Отпустите, чтобы добавить файлы":"Drop to add the files","Этот файл не читается как звук":"This file does not read as audio","Свои файлы живут до перезагрузки страницы.":"Your own files stay until the page is reloaded.","Скачано":"Downloaded","Не получилось скачать":"Download failed","Выбрано":"Selected","Снять выбор":"Clear selection","Пробел — слушать, ↑↓ — соседний звук, E — править, F — в избранное":"Space plays, ↑↓ next sound, E edits, F favourites","Ещё":"More","Переименовать":"Rename","Убрать из избранного":"Remove from favourites","Переименовать раздел":"Rename the section","Назад ко всем":"Back to all","На всю страницу":"Full page","Другие разделы":"Other sections"},
    uk:{"Поиск по названию":"Пошук за назвою","Все":"Усі","Избранное":"Обране","Мои файлы":"Мої файли","Прочее":"Інше","Ничего не найдено":"Нічого не знайдено","Автопрослушивание":"Автопрослуховування","Громкость":"Гучність","Скачать выбранные":"Завантажити вибрані","Добавить файлы":"Додати файли","Скачать раскладку":"Завантажити розкладку","Формат для выбранных":"Формат для вибраних","Качество":"Якість","Сжато":"Стиснуто","Обычно":"Звичайно","Максимум":"Максимум","Слушать":"Слухати","Стоп":"Стоп","Править":"Правити","В избранное":"До обраного","Скачать":"Завантажити","Выбрать":"Вибрати","стерео":"стерео","моно":"моно","изменён":"змінено","Загрузка…":"Завантаження…","Готовлю":"Готую","из":"з","Готово":"Готово","Сбросить":"Скинути","Прослушать":"Прослухати","По кругу":"По колу","Громкость, дБ":"Гучність, дБ","Нормализовать":"Нормалізувати","Плавное начало, мс":"Плавний початок, мс","Плавный конец, мс":"Плавний кінець, мс","Скорость и тон":"Швидкість і тон","Частота":"Частота","Каналы":"Канали","Как в исходнике":"Як у вихідному","Моно":"Моно","Стерео":"Стерео","Задом наперёд":"Задом наперед","Начало":"Початок","Конец":"Кінець","Длина":"Довжина","Имя файла":"Ім'я файлу","Звуки скоро появятся здесь.":"Звуки скоро з'являться тут.","Скачано":"Завантажено","Выбрано":"Вибрано","Снять выбор":"Зняти вибір","Не удалось загрузить список звуков":"Не вдалося завантажити список звуків","Не удалось открыть звук":"Не вдалося відкрити звук","Перетащите края, чтобы обрезать. Клик по волне — слушать с этого места.":"Перетягніть краї, щоб обрізати. Клік по хвилі — слухати з цього місця.","Правки сохраняются в этом браузере и идут в скачивание.":"Правки зберігаються в цьому браузері та йдуть у завантаження.","Свои файлы можно перетащить на страницу: прослушать, обрезать и скачать в WAV, OGG или MP3.":"Свої файли можна перетягнути на сторінку: прослухати, обрізати й завантажити у WAV, OGG або MP3.","Отпустите, чтобы добавить файлы":"Відпустіть, щоб додати файли","Этот файл не читается как звук":"Цей файл не читається як звук","Свои файлы живут до перезагрузки страницы.":"Свої файли живуть до перезавантаження сторінки.","Не получилось скачать":"Не вдалося завантажити","Пробел — слушать, ↑↓ — соседний звук, E — править, F — в избранное":"Пробіл — слухати, ↑↓ — сусідній звук, E — правити, F — в обране","Ещё":"Ще","Переименовать":"Перейменувати","Убрать из избранного":"Прибрати з обраного","Переименовать раздел":"Перейменувати розділ","Назад ко всем":"Назад до всіх","На всю страницу":"На всю сторінку","Другие разделы":"Інші розділи"}};
  Object.assign(TR.en,{"При нормализации громкость задаётся сама":"Normalize sets the level by itself","Перенести в":"Move to","Не получилось":"Failed","Ещё":"More","Переименовать":"Rename","Переименовать раздел":"Rename the section","На всю страницу":"Full page","Назад ко всем":"Back to all","Другие разделы":"Other sections","Убрать из избранного":"Remove from favourites"});
  Object.assign(TR.uk,{"При нормализации громкость задаётся сама":"Нормалізація задає гучність сама","Перенести в":"Перенести до","Не получилось":"Не вдалося","Ещё":"Ще","Переименовать":"Перейменувати","Переименовать раздел":"Перейменувати розділ","На всю страницу":"На всю сторінку","Назад ко всем":"Назад до всіх","Другие разделы":"Інші розділи","Убрать из избранного":"Прибрати з обраного"});
  const t=s=>{const d=TR[L()];return d&&d[s]||s},el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
  const I=d=>"<svg viewBox='0 0 20 20' aria-hidden='true'>"+d+"</svg>";
  const ICO={play:"<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M6.5 4.5v11l9-5.5z' fill='currentColor' stroke='none'/></svg>",stop:"<svg viewBox='0 0 20 20' aria-hidden='true'><rect x='5.5' y='5.5' width='9' height='9' rx='1.5' fill='currentColor' stroke='none'/></svg>",
    star:I("<path d='M10 3l2.1 4.4 4.8.6-3.5 3.3.9 4.8L10 13.8 5.7 16.1l.9-4.8L3.1 8l4.8-.6z'/>"),edit:I("<path d='M12.5 4.5l3 3L8 15H5v-3z'/><path d='M11 6l3 3'/>"),
    dl:I("<path d='M10 3.5v9M6.5 9 10 12.5 13.5 9M4 16h12'/>"),add:I("<path d='M10 4.5v11M4.5 10h11'/>"),x:I("<path d='M5.5 5.5l9 9M14.5 5.5l-9 9'/>"),
    all:I("<rect x='3.5' y='3.5' width='5.5' height='5.5' rx='1.5'/><rect x='11' y='3.5' width='5.5' height='5.5' rx='1.5'/><rect x='3.5' y='11' width='5.5' height='5.5' rx='1.5'/><rect x='11' y='11' width='5.5' height='5.5' rx='1.5'/>"),
    sound:I("<path d='M3.5 10h1.5M7 6.5v7M10 3.5v13M13 6.5v7M16 9v2'/>"),more:I("<circle cx='5' cy='10' r='.6' fill='currentColor'/><circle cx='10' cy='10' r='.6' fill='currentColor'/><circle cx='15' cy='10' r='.6' fill='currentColor'/>"),max:I("<path d='M12 3.5h4.5V8M8 16.5H3.5V12M16.5 3.5 11.5 8.5M3.5 16.5l5-5'/>"),back:I("<path d='M12 4.5 6.5 10l5.5 5.5'/>"),mine:I("<path d='M3.5 6.5a2 2 0 0 1 2-2h3l1.5 2h4.5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2z'/>")};
  const QL={low:{mp3:{bitrate:128},ogg:{vbrQuality:3},bits:16},std:{mp3:{bitrate:192},ogg:{vbrQuality:5},bits:16},max:{mp3:{bitrate:320},ogg:{vbrQuality:8},bits:24}};
  let lib=null,cat="all",q="",cur=null,focusId=null,dragId=null,localN=0;const LOCAL=[],SEL=new Set();

  /* ---------- audio ---------- */
  let ac=null,master=null,src=null,playing=null,raf=0,want=0;// want: bumped by every stop and every new play, so a sound still loading never starts once it is no longer wanted
  function ctx(){if(!ac){const C=window.AudioContext||window.webkitAudioContext;ac=new C();master=ac.createGain();master.gain.value=ST.vol;master.connect(ac.destination)}if(ac.state!=="running"&&ac.state!=="closed"){const p=ac.resume();if(p&&p.catch)p.catch(()=>{})}return ac}
  try{if(navigator.audioSession)navigator.audioSession.type="playback"}catch(e){}
  const BUF=new Map(),RAW=new Map(),REN=new Map();
  const items=()=>(lib?lib.items:[]).concat(LOCAL),byId=id=>items().find(i=>i.id===id);
  function raw(it){if(it.bytes)return Promise.resolve(it.bytes);if(!RAW.has(it.id))RAW.set(it.id,fetch(BASE+it.file.split("/").map(encodeURIComponent).join("/")).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(b=>new Uint8Array(b)).catch(e=>{RAW.delete(it.id);throw e}));
    // bytes fetched only for a download (no decoded sound beside them) are kept for the last 8 files, so a big batch download doesn't stay in memory
    {let extra=0;for(const k of [...RAW.keys()].reverse())if(!BUF.has(k)&&++extra>8)RAW.delete(k)}return RAW.get(it.id)}
  // the sample rate written in a WAV, FLAC, OGG (Vorbis, Opus) or MP3 file, 0 when it can't be read
  function srOf(u){const s4=o=>String.fromCharCode(u[o],u[o+1],u[o+2],u[o+3]),le=o=>(u[o]|u[o+1]<<8|u[o+2]<<16|u[o+3]<<24)>>>0;if(!u||u.length<40)return 0;
    try{if(s4(0)==="RIFF"&&s4(8)==="WAVE"){let o=12;while(o+8<=u.length){const id=s4(o),n=le(o+4);if(id==="fmt ")return le(o+12);if(n>u.length)return 0;o+=8+n+(n&1)}return 0}
      // AIFF: the rate is an 80-bit float in the COMM chunk
      if(s4(0)==="FORM"&&/^AIF[FC]$/.test(s4(8))){let o=12;while(o+8<=u.length){const n=(u[o+4]<<24|u[o+5]<<16|u[o+6]<<8|u[o+7])>>>0;
        if(s4(o)==="COMM"){const p=o+16,e=((u[p]&127)<<8|u[p+1])-16383,m=(u[p+2]<<24|u[p+3]<<16|u[p+4]<<8|u[p+5])>>>0;return Math.round(m*Math.pow(2,e-31))}if(n>u.length)return 0;o+=8+n+(n&1)}return 0}
      // MP4 / M4A: the audio track's time scale (mdhd) is its sample rate
      {const be=o=>(u[o]<<24|u[o+1]<<16|u[o+2]<<8|u[o+3])>>>0;if(s4(4)==="ftyp"){const lim=Math.min(u.length-32,4<<20);for(let o=4;o<lim;o++)if(u[o]===109&&u[o+1]===100&&u[o+2]===104&&u[o+3]===100){const r=be(o+(u[o+4]===1?24:16));if(r>=3000&&r<=384000)return r}return 0}}
      if(s4(0)==="fLaC")return u[18]<<12|u[19]<<4|u[20]>>4;
      if(s4(0)==="OggS"){const o=27+u[26];if(o+16>u.length)return 0;if(u[o]===1&&String.fromCharCode(...u.subarray(o+1,o+7))==="vorbis")return le(o+12);if(s4(o)==="Opus")return 48000;return 0}
      // MP3 only when the file starts like one (an ID3 tag or a frame header): other formats can hold the same two bytes anywhere
      let o=0;if(u[0]===73&&u[1]===68&&u[2]===51)o=10+((u[6]&127)<<21|(u[7]&127)<<14|(u[8]&127)<<7|(u[9]&127));else if(!(u[0]===255&&(u[1]&224)===224))return 0;
      for(const e=Math.min(u.length-3,o+65536);o<e;o++)if(u[o]===255&&(u[o+1]&224)===224){const v=u[o+1]>>3&3,i=u[o+2]>>2&3;if(v===1||i===3||(u[o+1]>>1&3)===0)continue;return[44100,48000,32000][i]/(v===3?1:v===2?2:4)}}catch(e){}return 0}
  // decodes at the file's own sample rate when it is known (the page's audio context would turn everything into the device rate)
  function decode(bytes,sr){if(sr>=3000&&sr<=384000){const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(O){try{const off=new O(1,1,sr),copy=bytes.slice().buffer;return new Promise((ok,no)=>{const p=off.decodeAudioData(copy,ok,no);if(p&&p.then)p.then(ok,no)}).catch(()=>decode(bytes,0))}catch(e){}}}
    const c=ctx(),copy=bytes.slice().buffer;return new Promise((ok,no)=>{const p=c.decodeAudioData(copy,ok,no);if(p&&p.then)p.then(ok,no)})}
  // decoded sounds and file bytes are kept for the 40 most recently used library sounds (the one playing and the one in the editor stay)
  function buf(it){if(it.buffer)return Promise.resolve(it.buffer);let p=BUF.get(it.id);if(p){BUF.delete(it.id);BUF.set(it.id,p);return p}
    p=raw(it).then(u=>decode(u,it.sr||srOf(u))).catch(e=>{BUF.delete(it.id);throw e});BUF.set(it.id,p);
    for(const k of [...BUF.keys()]){if(BUF.size<=40)break;if((playing&&playing.id===k)||(ED&&ED.it.id===k))continue;const x=byId(k);if(x&&x.local)continue;BUF.delete(k);RAW.delete(k);REN.delete(k)}return p}
  const DEF={s:0,e:1,gain:0,norm:false,fi:0,fo:0,rate:1,sr:0,ch:0,rev:false};
  const editOf=it=>Object.assign({},DEF,it.local?it.edit:ST.edit[it.id]);
  const isDef=E=>Object.keys(DEF).every(k=>E[k]===DEF[k]);
  function setEdit(it,E){const v=isDef(E)?null:Object.assign({},E);if(it.local)it.edit=v;else{if(v)ST.edit[it.id]=v;else delete ST.edit[it.id];save()}}
  // edits: trim, reverse, speed (pitch moves with it), sample rate, channels, gain, fades, normalize to -1 dBFS
  // before the sample rate goes down (or the speed goes up), cut what the new rate can't hold, so it doesn't fold back as hiss:
  // two Butterworth sections run forwards and backwards (no phase shift), cutoff just under the new Nyquist
  function antiAlias(tb,nyq){const sr=tb.sampleRate;if(!(nyq<sr/2*0.98))return tb;const w=Math.tan(Math.PI*Math.min(0.45*sr,0.92*nyq)/sr),
      sec=[0.5412,1.3066].map(q=>{const n=1/(1+w/q+w*w),b0=w*w*n;return[b0,2*b0,b0,2*(w*w-1)*n,(1-w/q+w*w)*n]}),
      run=(d,f)=>{for(const[b0,b1,b2,a1,a2]of sec){let x1=0,x2=0,y1=0,y2=0;const L=d.length;for(let k=0;k<L;k++){const i=f?k:L-1-k,x=d[i],y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;d[i]=y}}};
    for(let c=0;c<tb.numberOfChannels;c++){const d=tb.getChannelData(c);run(d,true);run(d,false)}return tb}
  async function render(b,E){if(isDef(E))return b;
    const n0=b.length,a=Math.max(0,Math.min(n0-1,Math.floor(E.s*n0))),z=Math.max(a+1,Math.min(n0,Math.round(E.e*n0))),n=z-a,nc=b.numberOfChannels,sr0=b.sampleRate;
    const tb=new AudioBuffer({length:n,numberOfChannels:nc,sampleRate:sr0});
    for(let c=0;c<nc;c++){const s=b.getChannelData(c).subarray(a,z),d=tb.getChannelData(c);if(E.rev)for(let i=0;i<n;i++)d[i]=s[n-1-i];else d.set(s)}
    const sr=E.sr||sr0,ch=E.ch||nc,len=Math.max(1,Math.round(n/E.rate*sr/sr0)),O=window.OfflineAudioContext||window.webkitOfflineAudioContext,off=new O(ch,len,sr);antiAlias(tb,sr/2/E.rate);
    const s=off.createBufferSource(),g=off.createGain(),lin=Math.pow(10,E.gain/20),dur=len/sr,fi=Math.min(E.fi/1000,dur/2),fo=Math.min(E.fo/1000,dur/2);
    s.buffer=tb;s.playbackRate.value=E.rate;g.gain.setValueAtTime(fi>0?0:lin,0);if(fi>0)g.gain.linearRampToValueAtTime(lin,fi);
    if(fo>0){g.gain.setValueAtTime(lin,Math.max(fi,dur-fo));g.gain.linearRampToValueAtTime(0,dur)}
    s.connect(g);g.connect(off.destination);s.start(0);const r=await off.startRendering();
    if(E.norm){let pk=0;for(let c=0;c<r.numberOfChannels;c++){const d=r.getChannelData(c);for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);if(v>pk)pk=v}}
      if(pk>0){const k=Math.pow(10,-1/20)/pk;for(let c=0;c<r.numberOfChannels;c++){const d=r.getChannelData(c);for(let i=0;i<d.length;i++)d[i]*=k}}}
    return r}
  async function rendered(it){const b=await buf(it),E=editOf(it);if(isDef(E))return b;const k=it.id+JSON.stringify(E);if(!REN.has(k)){if(REN.size>12)REN.clear();REN.set(k,render(b,E).catch(e=>{REN.delete(k);throw e}))}return REN.get(k)}
  function stop(){want++;if(src){try{src.onended=null;src.stop()}catch(e){}src=null}const was=playing;playing=null;cancelAnimationFrame(raf);if(was)paint(was.id);if(edOpen&&ED)drawBig()}
  // plays a buffer; map turns 0..1 of what is heard into 0..1 of the original, for the playhead in the editor
  function playBuf(id,b,from,opt){stop();const c=ctx();src=c.createBufferSource();src.buffer=b;src.connect(master);const o=opt||{};if(o.loop){src.loop=true;src.loopStart=0;src.loopEnd=b.duration}
    const off=Math.max(0,Math.min(b.duration-.001,from||0));src.start(0,off);playing={id,t0:c.currentTime-off,dur:b.duration,map:o.map,loop:!!o.loop,ed:!!o.ed};const me=src;src.onended=()=>{if(src===me){src=null;const p=playing;playing=null;if(p)paint(p.id);if(edOpen)drawBig()}};paint(id);tick()}
  const pfrac=()=>playing&&playing.map?playing.map(frac()):frac();
  function frac(){if(!playing)return-1;let f=(ac.currentTime-playing.t0)/playing.dur;if(playing.loop)f=f%1;return Math.max(0,Math.min(1,f))}
  function tick(){cancelAnimationFrame(raf);if(!playing)return;if(playing.ed)drawBig();else{const r=rowOf(playing.id);if(r)drawWave(r.querySelector(".sx-wave"),PK(byId(playing.id)),pfrac())}raf=requestAnimationFrame(tick)}
  async function playItem(it,from){if(!it)return;ctx();if(playing&&playing.id===it.id&&!playing.ed&&from==null){stop();return}const my=++want;try{const b=await rendered(it);if(my!==want)return;
    const E=editOf(it),sp=E.e-E.s,ed=!isDef(E)&&sp>0;let f=from||0;if(ed&&from!=null){f=E.rev?(E.e-from)/sp:(from-E.s)/sp;if(!(f>=0&&f<1))f=0}
    playBuf(it.id,b,f*b.duration,{map:ed?(x=>E.rev?E.e-x*sp:E.s+x*sp):null})}catch(e){if(my===want)toast(t("Не удалось открыть звук"))}}
  ctx.vol=v=>{ST.vol=v;save();if(master)master.gain.value=v};

  /* ---------- waveforms ---------- */
  function peaksOf(b,n){const out=new Float32Array(n),len=b.length,nc=b.numberOfChannels,ds=[];for(let c=0;c<nc;c++)ds.push(b.getChannelData(c));
    for(let k=0;k<n;k++){const a=Math.floor(k*len/n),z=Math.max(a+1,Math.floor((k+1)*len/n));let m=0;const st=Math.max(1,Math.floor((z-a)/400));for(const d of ds)for(let i=a;i<z;i+=st){const v=d[i]<0?-d[i]:d[i];if(v>m)m=v}out[k]=Math.min(1,m)}return out}
  function NRM(a){let m=0;for(const v of a)if(v>m)m=v;if(m>0&&m<.98)for(let i=0;i<a.length;i++)a[i]/=m;return a}
  function PK(it){if(!it)return null;if(it._pk)return it._pk;if(typeof it.peaks==="string"){try{const s=atob(it.peaks),a=new Float32Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i)/255;return it._pk=NRM(a)}catch(e){}}if(it.buffer)return it._pk=NRM(peaksOf(it.buffer,96));return null}
  const css=n=>getComputedStyle(host).getPropertyValue(n).trim();
  function drawWave(cv,pk,f){if(!cv)return;const w=cv.clientWidth,h=cv.clientHeight,r=Math.min(2,devicePixelRatio||1);if(!w||!h)return;if(cv.width!==Math.round(w*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r)}
    const g=cv.getContext("2d");g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);const dim=css("--b2")||"#666",acc=css("--acc")||"#2bb8ff";
    if(!pk){g.fillStyle=dim;g.globalAlpha=.35;g.fillRect(0,h/2-.5,w,1);g.globalAlpha=1;return}
    const n=pk.length,bw=w/n,px=f>=0?f*w:-1;for(let i=0;i<n;i++){const x=i*bw,v=Math.max(.04,pk[i]),bh=v*(h-2);g.fillStyle=px>=0&&x<px?acc:dim;g.fillRect(x+bw*.18,(h-bh)/2,Math.max(1,bw*.64),bh)}
    if(px>=0){g.fillStyle=acc;g.fillRect(px-.5,0,1.5,h)}}

  /* ---------- small helpers ---------- */
  function toast(msg,keep){let b=document.getElementById("rfToast");if(!b){b=el("div");b.id="rfToast";b.setAttribute("role","status");document.body.appendChild(b)}b.textContent=msg;b.classList.add("on");clearTimeout(toast.t);if(!keep)toast.t=setTimeout(()=>b.classList.remove("on"),3200)}
  const fmtT=s=>{if(!(s>=0))return"";const m=Math.floor(s/60),x=s-m*60;return m?m+":"+(x<10?"0":"")+x.toFixed(1):x.toFixed(2)+" "+(L()==="en"?"s":"с")};
  const safe=s=>(String(s).replace(/[\\/:*?"<>|\u0000-\u001f]+/g,"_").trim()||"sound").slice(0,90);
  function saveAs(data,name,type){const a=document.createElement("a");a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:type||"application/octet-stream"}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),8000)}
  const cats=()=>{const c=(lib?lib.cats:[]).map(x=>ST.cats[x.id]?Object.assign({},x,{name:ST.cats[x.id]}):x);if(!c.some(x=>x.id==="other"))c.push({id:"other",name:t("Прочее"),group:""});return c};
  const catOf=it=>{if(it.local)return"mine";const c=ST.move[it.id]||it.cat;return cats().some(x=>x.id===c)?c:"other"};
  const catName=id=>id==="mine"?t("Мои файлы"):(cats().find(c=>c.id===id)||{name:id}).name;

  /* ---------- encoders ---------- */
  // PCM WAV: 16-bit rounded to the nearest step; 24-bit and more than two channels use WAVE_FORMAT_EXTENSIBLE, as the format asks; an odd data size gets its pad byte
  function wav(b,bits){const nc=b.numberOfChannels,n=b.length,by=bits/8,ext=bits>16||nc>2,fl=ext?40:16,hd=20+fl+8,dl=n*nc*by,size=hd+dl+(dl&1),dv=new DataView(new ArrayBuffer(size)),ds=[];for(let c=0;c<nc;c++)ds.push(b.getChannelData(c));
    const s=(o,x)=>{for(let i=0;i<x.length;i++)dv.setUint8(o+i,x.charCodeAt(i))};s(0,"RIFF");dv.setUint32(4,size-8,true);s(8,"WAVEfmt ");dv.setUint32(16,fl,true);dv.setUint16(20,ext?0xFFFE:1,true);dv.setUint16(22,nc,true);
    dv.setUint32(24,b.sampleRate,true);dv.setUint32(28,b.sampleRate*nc*by,true);dv.setUint16(32,nc*by,true);dv.setUint16(34,bits,true);
    if(ext){dv.setUint16(36,22,true);dv.setUint16(38,bits,true);dv.setUint32(40,[0,4,3,7,51,55,63,319,1599][nc]||0,true);[1,0,0,0,0,0,16,0,128,0,0,170,0,56,155,113].forEach((x,i)=>dv.setUint8(44+i,x))} // KSDATAFORMAT_SUBTYPE_PCM
    s(hd-8,"data");dv.setUint32(hd-4,dl,true);let o=hd;
    for(let i=0;i<n;i++)for(let c=0;c<nc;c++){const v=Math.max(-1,Math.min(1,ds[c][i]));if(bits===16){dv.setInt16(o,Math.round(v<0?v*32768:v*32767),true);o+=2}else{const x=Math.round(v<0?v*8388608:v*8388607);dv.setUint8(o,x&255);dv.setUint8(o+1,x>>8&255);dv.setUint8(o+2,x>>16&255);o+=3}}
    return new Uint8Array(dv.buffer)}
  let encLib=null;const MOD={};
  function loadEnc(){if(!encLib)encLib=new Promise((ok,no)=>{if(window.WasmMediaEncoder)return ok(window.WasmMediaEncoder);const s=document.createElement("script");s.src=ENC+"WasmMediaEncoder.min.js";s.onload=()=>window.WasmMediaEncoder?ok(window.WasmMediaEncoder):no(new Error("enc"));s.onerror=()=>{encLib=null;no(new Error("enc"))};document.head.appendChild(s)});return encLib}
  async function resample(b,sr,ch){const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,off=new O(ch,Math.max(1,Math.round(b.length*sr/b.sampleRate)),sr),s=off.createBufferSource();
    if(sr<b.sampleRate*0.98){const c=new AudioBuffer({length:b.length,numberOfChannels:b.numberOfChannels,sampleRate:b.sampleRate});for(let i=0;i<b.numberOfChannels;i++)c.getChannelData(i).set(b.getChannelData(i));b=antiAlias(c,sr/2)}s.buffer=b;s.connect(off.destination);s.start(0);return off.startRendering()}
  const MP3SR=[8000,11025,12000,16000,22050,24000,32000,44100,48000];
  async function lossy(b,fmt,ql){const W=await loadEnc(),mime=fmt==="mp3"?"audio/mpeg":"audio/ogg";let ch=Math.min(2,b.numberOfChannels);
    if(b.numberOfChannels>2||(fmt==="mp3"&&!MP3SR.includes(b.sampleRate)))b=await resample(b,fmt==="mp3"&&!MP3SR.includes(b.sampleRate)?(b.sampleRate%11025===0?44100:48000):b.sampleRate,ch);
    const e=await W.createEncoder(mime,MOD[mime]||ENC+(fmt==="mp3"?"mp3.wasm":"ogg.wasm"),m=>{MOD[mime]=m});e.configure(Object.assign({channels:ch,sampleRate:b.sampleRate},QL[ql][fmt]));
    const ds=[];for(let c=0;c<ch;c++)ds.push(b.getChannelData(c));const parts=[];let tot=0;const STEP=1152*32;
    for(let i=0;i<b.length;i+=STEP){const o=e.encode(ds.map(d=>d.subarray(i,Math.min(b.length,i+STEP))));if(o.length){parts.push(o.slice());tot+=o.length}}
    const f=e.finalize();if(f.length){parts.push(f.slice());tot+=f.length}const out=new Uint8Array(tot);let k=0;for(const p of parts){out.set(p,k);k+=p.length}return fmt==="mp3"?mp3Info(out,b.length):out}
  // an "Info" frame with a LAME tag in front of the MP3: it records the encoder delay and the padding at the end, so players that read it
  // (browsers, ffmpeg-based engines) start on the first real sample and stop on the last one; players that don't read it hear one silent frame
  function mp3Info(m,len){try{if(m.length<4||m[0]!==255||(m[1]&0xE6)!==0xE2)return m;const ver=m[1]>>3&3,v1=ver===3,srI=m[2]>>2&3,brI=m[2]>>4,mono=(m[3]>>6)===3;
      const SR=[[11025,12000,8000],null,[22050,24000,16000],[44100,48000,32000]][ver],BR=v1?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
      if(!SR||srI>2||!brI||brI>14)return m;const sr=SR[srI],spf=v1?1152:576,size=Math.floor((v1?144000:72000)*BR[brI]/sr),side=v1?(mono?17:32):(mono?9:17),o=4+side;
      if(size<o+156)return m;
      let frames=0;for(let i=0;i+4<=m.length;){if(m[i]!==255||(m[i+1]&0xE0)!==0xE0)break;const b2=m[i+2],bi=b2>>4,si=b2>>2&3;if(!bi||bi>14||si>2)break;i+=Math.floor((v1?144000:72000)*BR[bi]/SR[si])+(b2>>1&1);frames++}
      const delay=576,pad=Math.max(0,Math.min(4095,frames*spf-delay-len));if(!frames||frames*spf<len)return m;
      const t=new Uint8Array(size),dv=new DataView(t.buffer),w=(at,str)=>{for(let i=0;i<str.length;i++)t[at+i]=str.charCodeAt(i)};
      t[0]=255;t[1]=m[1]|1;t[2]=m[2]&0xFD;t[3]=m[3];w(o,"Info");dv.setUint32(o+4,15);dv.setUint32(o+8,frames);dv.setUint32(o+12,size+m.length);
      for(let i=0;i<100;i++)t[o+16+i]=Math.floor(i*256/100);dv.setUint32(o+116,0);
      const L=o+120;w(L,"LAME3.100");t[L+9]=0;t[L+10]=Math.min(255,Math.round(sr/2*0.92/100));t[L+21]=delay>>4;t[L+22]=(delay&15)<<4|pad>>8;t[L+23]=pad&255;
      dv.setUint32(L+28,size+m.length);const crc=d=>{let c=0;for(const x of d){c^=x;for(let j=0;j<8;j++)c=c&1?(c>>>1)^0xA001:c>>>1}return c};
      dv.setUint16(L+32,crc(m));dv.setUint16(L+34,crc(t.subarray(0,L+34)));
      const r=new Uint8Array(size+m.length);r.set(t,0);r.set(m,size);return r}catch(e){return m}}
  const extOf=it=>((it.local?it.ext:(it.file||"").split(".").pop())||"").toLowerCase();
  async function exportItem(it,fmt,ql){const E=editOf(it),name=safe(it.name)+"."+fmt;
    if(isDef(E)&&extOf(it)===fmt&&!(fmt==="wav"&&ql==="max"))return{name,data:await raw(it)};// untouched sound in its own format: the file as it is
    const r=await render(await buf(it),E);return{name,data:fmt==="wav"?wav(r,QL[ql].bits):await lossy(r,fmt,ql)}}
  const MIME={wav:"audio/wav",ogg:"audio/ogg",mp3:"audio/mpeg"};
  async function dlOne(it,fmt){toast(t("Готовлю")+" "+fmt.toUpperCase()+"…",true);try{const f=await exportItem(it,fmt,ST.ql);saveAs(f.data,f.name,MIME[fmt]);toast(t("Скачано")+": "+f.name)}catch(e){toast(t("Не получилось скачать"))}}
  const CRC=(()=>{const a=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;a[n]=c>>>0}return a})();
  function crc32(u){let c=-1;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^c>>>8;return(c^-1)>>>0}
  function zip(files){const en=new TextEncoder(),out=[],cen=[];let off=0;
    for(const f of files){const nm=en.encode(f.name),crc=crc32(f.data),h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,f.data.length,true);h.setUint32(22,f.data.length,true);h.setUint16(26,nm.length,true);
      out.push(new Uint8Array(h.buffer),nm,f.data);const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,f.data.length,true);c.setUint32(24,f.data.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
      cen.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+f.data.length}
    const cs=cen.reduce((s,a)=>s+a.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);return new Blob(out.concat(cen,[new Uint8Array(e.buffer)]),{type:"application/zip"})}
  let busy=false;
  async function dlSel(){const list=[...SEL].map(byId).filter(Boolean);if(!list.length||busy)return;if(list.length===1)return dlOne(list[0],ST.fmt);const files=[],used=new Set(),bad=[];busy=true;
    try{for(let i=0;i<list.length;i++){toast(t("Готовлю")+" "+(i+1)+" "+t("из")+" "+list.length+"…",true);let f;try{f=await exportItem(list[i],ST.fmt,ST.ql)}catch(e){bad.push(list[i].name);continue}let p=safe(catName(catOf(list[i])))+"/"+f.name,k=1;while(used.has(p))p=p.replace(/(\.\w+)$/,"_"+(++k)+"$1");used.add(p);files.push({name:p,data:f.data})}
      if(files.length)saveAs(zip(files),"CustomVFX_sounds_"+ST.fmt+".zip");
      toast(bad.length?(files.length?t("Скачано")+": "+files.length+". ":"")+t("Не получилось")+": "+bad.slice(0,3).join(", ")+(bad.length>3?" +"+(bad.length-3):""):t("Скачано")+": "+files.length)}catch(e){toast(t("Не получилось скачать"))}finally{busy=false}}

  /* ---------- list ---------- */
  const ROWS=new Map(),rowOf=id=>{const r=ROWS.get(id);return r&&r.isConnected?r:null};
  function paint(id){const r=rowOf(id);if(!r)return;const on=!!playing&&playing.id===id&&!playing.ed;r.classList.toggle("on",on);const b=r.querySelector(".sx-play");b.innerHTML=on?ICO.stop:ICO.play;b.setAttribute("aria-label",t(on?"Стоп":"Слушать"));drawWave(r.querySelector(".sx-wave"),PK(byId(id)),on?pfrac():-1)}
  function meta(it){const p=[fmtT(it.dur)];if(it.ch)p.push(it.ch>1?t("стерео"):t("моно"));if(it.sr)p.push(+(it.sr/1000).toFixed(1)+" kHz");const x=extOf(it);if(x)p.push(x.toUpperCase());return p.filter(Boolean).join(" · ")}
  // one sound: a square tile with its waveform; click plays, the wave seeks, ⋯ or right click opens the menu, the name renames on double click
  function row(it){const r=el("div","sx-row");r.dataset.id=it.id;ROWS.set(it.id,r);r.tabIndex=0;r.setAttribute("role","listitem");if(!it.local)r.draggable=true;r.title=it.name+"\n"+meta(it);
    const sq=el("div","sx-sq");
    const ck=el("input","sx-ck");ck.type="checkbox";ck.checked=SEL.has(it.id);ck.title=t("Выбрать");ck.setAttribute("aria-label",t("Выбрать")+": "+it.name);ck.onclick=e=>e.stopPropagation();ck.onchange=()=>{if(ck.checked)SEL.add(it.id);else SEL.delete(it.id);r.classList.toggle("picked",ck.checked);selBar()};if(SEL.has(it.id))r.classList.add("picked");
    const fav=el("button","sx-i sx-star"+(ST.fav[it.id]?" fav":""));fav.type="button";fav.innerHTML=ICO.star;fav.title=t("В избранное");fav.setAttribute("aria-pressed",!!ST.fav[it.id]);fav.onclick=e=>{e.stopPropagation();toggleFav(it)};if(it.local)fav.hidden=true;
    const more=el("button","sx-i sx-more");more.type="button";more.innerHTML=ICO.more;more.title=t("Ещё");more.setAttribute("aria-label",t("Ещё")+": "+it.name);more.onclick=e=>{e.stopPropagation();const b=more.getBoundingClientRect();tileMenu(it,b.left,b.bottom+4)};
    const cv=el("canvas","sx-wave");cv.onclick=e=>{e.stopPropagation();focusRow(r,false);const b=cv.getBoundingClientRect();playItem(it,(e.clientX-b.left)/b.width)};
    const pb=el("button","sx-play");pb.type="button";pb.innerHTML=ICO.play;pb.setAttribute("aria-label",t("Слушать"));pb.onclick=e=>{e.stopPropagation();focusRow(r,false);playItem(it)};
    const du=el("span","sx-du",fmtT(it.dur));if(it.local?it.edit:ST.edit[it.id])du.appendChild(el("em","sx-edd","✎"));
    const wav=el("button","sx-i sx-wav");wav.type="button";wav.innerHTML=ICO.dl;wav.title="WAV ↓ · "+it.name;
    wav.setAttribute("aria-label",wav.title);wav.onclick=e=>{e.stopPropagation();dlOne(it,"wav")};
    sq.append(ck,fav,more,cv,pb,du,wav);
    const nm=el("b","sx-n",it.name);nm.ondblclick=e=>{e.stopPropagation();renameUI(it)};nm.onclick=e=>{e.stopPropagation();if(!nm.querySelector("input"))focusRow(r,false)};
    r.append(sq,nm);
    r.onclick=()=>{focusRow(r,false);playItem(it)};
    r.oncontextmenu=e=>{e.preventDefault();tileMenu(it,e.clientX,e.clientY)};
    r.addEventListener("dragstart",e=>{if(r.querySelector(".sx-n input")){e.preventDefault();return}dragId=it.id;e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",it.name)}catch(x){}r.classList.add("drag");host.classList.add("dragging")});
    r.addEventListener("dragend",()=>{dragId=null;r.classList.remove("drag");host.classList.remove("dragging");host.querySelectorAll(".drop").forEach(n=>n.classList.remove("drop"))});
    requestAnimationFrame(()=>paint(it.id));return r}
  function renameUI(it){const r=rowOf(it.id),n=r&&r.querySelector(".sx-n");if(n&&window.cvfxRename)cvfxRename(n,it.name,v=>renameSnd(it,v))}
  function renameSnd(it,v){v=String(v).trim();if(!v||v===it.name)return;it.name=v;if(!it.local){if(v===it._base)delete ST.names[it.id];else ST.names[it.id]=v;save()}
    const r=rowOf(it.id);if(r){const n=r.querySelector(".sx-n");if(n&&!n.querySelector("input"))n.textContent=v;r.title=v+"\n"+meta(it)}if(ED&&ED.it===it&&UI.nm)UI.nm.value=v;dlBtn()}
  let menu=null,mBack=null;function menuOff(){if(menu){menu.remove();menu=null}}
  addEventListener("pointerdown",e=>{if(menu&&!menu.contains(e.target))menuOff()},true);addEventListener("keydown",e=>{if(e.key==="Escape"&&menu){menuOff();if(mBack&&mBack.isConnected)mBack.focus()}});
  function tileMenu(it,x,y){menuOff();mBack=document.activeElement;menu=el("div","fl-menu");menu.setAttribute("role","menu");menu.appendChild(el("div","fl-mh",it.name));
    const item=(label,fn)=>{const b=el("button",null,label);b.type="button";b.setAttribute("role","menuitem");b.onclick=()=>{menuOff();fn()};menu.appendChild(b);return b};
    item(playing&&playing.id===it.id?t("Стоп"):t("Слушать"),()=>playItem(it));item(t("Переименовать"),()=>renameUI(it));item(t("Править")+"…",()=>openEd(it));
    if(!it.local)item(ST.fav[it.id]?t("Убрать из избранного"):t("В избранное"),()=>toggleFav(it));
    if(!it.local){const to=cats().filter(c=>c.id!==catOf(it)&&c.id!=="other");if(to.length){const mv=el("label","fl-mrow");mv.appendChild(el("span",null,t("Перенести в")));const s=el("select");s.setAttribute("aria-label",t("Перенести в"));s.appendChild(el("option",null,"…"));to.forEach(c=>{const o=el("option",null,(c.group?c.group+" · ":"")+c.name);o.value=c.id;s.appendChild(o)});s.onchange=()=>{const v=s.value;menuOff();if(v)move(it.id,v)};mv.appendChild(s);menu.appendChild(mv)}}
    const dl=el("div","fl-mrow");dl.appendChild(el("span",null,t("Скачать")));["wav","ogg","mp3"].forEach(f=>{const b=el("button",null,f.toUpperCase());b.type="button";b.onclick=()=>{menuOff();dlOne(it,f)};dl.appendChild(b)});menu.appendChild(dl);
    document.body.appendChild(menu);const b=menu.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(x,innerWidth-b.width-8))+"px";menu.style.top=Math.max(8,Math.min(y,innerHeight-b.height-8))+"px";menu.querySelector("button").focus()}
  host.addEventListener("scroll",menuOff,{passive:true});
  function focusRow(r,scroll){host.querySelectorAll(".sx-row.cur").forEach(x=>x.classList.remove("cur"));if(!r)return;r.classList.add("cur");focusId=r.dataset.id;if(document.activeElement!==r)r.focus({preventScroll:!scroll});if(scroll)r.scrollIntoView({block:"nearest"})}
  function toggleFav(it){if(ST.fav[it.id])delete ST.fav[it.id];else ST.fav[it.id]=1;save();const r=rowOf(it.id);if(r){const b=r.querySelector(".sx-i");b.classList.toggle("fav",!!ST.fav[it.id]);b.setAttribute("aria-pressed",!!ST.fav[it.id])}chipCounts();if(cat==="fav")draw()}
  function move(id,to){const it=byId(id);if(!it||it.local||to==="mine"||to==="fav")return;const from=catOf(it);if(from===to)return;if(it.cat===to)delete ST.move[id];else ST.move[id]=to;save();toast("«"+it.name+"»: "+catName(from)+" → "+catName(to));build()}
  function dropTarget(node,cid){node.addEventListener("dragover",e=>{if(!dragId)return;e.preventDefault();e.dataTransfer.dropEffect="move";node.classList.add("drop")});node.addEventListener("dragleave",e=>{if(!node.contains(e.relatedTarget))node.classList.remove("drop")});
    node.addEventListener("drop",e=>{if(!dragId)return;e.preventDefault();e.stopPropagation();node.classList.remove("drop");const id=dragId;dragId=null;move(id,cid)})}
  const shown=i=>{const s=q.trim().toLowerCase();return!s||(i.name+" "+i.id+" "+(i.tags||[]).join(" ")+" "+catName(catOf(i))).toLowerCase().includes(s)};
  function inCat(i,c){return c==="all"||(c==="fav"?!!ST.fav[i.id]:c.startsWith("g:")?(cats().find(x=>x.id===catOf(i))||{}).group===c.slice(2):catOf(i)===c)}
  const TRAY=window.cvfxTray?cvfxTray("sfx"):null;let full=null;
  const hb=(ico,title,fn,txt)=>{const b=el("button","fl-hb");b.type="button";b.title=title;b.setAttribute("aria-label",title);b.innerHTML=ico;if(txt)b.append(el("span",null,txt));b.onclick=e=>{e.stopPropagation();fn()};return b};
  function draw(){const body=host.querySelector(".sx-body");if(!body)return;body.textContent="";ROWS.clear();const old=host.querySelector(".tr-tray");if(old)old.remove();menuOff();
    const list=items().filter(i=>shown(i)&&inCat(i,cat)),filt=q.trim()||cat==="fav",tray=[];
    const secs=(LOCAL.length?[{id:"mine",name:t("Мои файлы"),group:""}]:[]).concat(cats());
    const vis=secs.filter(c=>{const n=list.filter(i=>catOf(i)===c.id).length;if(!n&&(filt||c.id==="mine"||(cat!=="all"&&cat!==c.id&&!(cat.startsWith("g:")&&c.group===cat.slice(2)))))return false;return!(n===0&&c.id==="other"&&cat==="all")});
    if(full&&!vis.some(c=>c.id===full))full=null;const one=vis.length===1;
    vis.forEach(c=>{const its=list.filter(i=>catOf(i)===c.id),nm=(c.group?c.group+" · ":"")+c.name,ico=c.id==="mine"?ICO.mine:ICO.sound;
      if(full?c.id!==full:(TRAY&&TRAY.has(c.id)&&!one&&!filt)){tray.push({id:c.id,name:nm,ico,n:its.length,go:()=>{if(full){full=c.id;draw();host.scrollTop=0}else{TRAY.restore(c.id);draw()}},drop:c.id==="mine"?null:b=>dropTarget(b,c.id)});return}
      const open=!!full||one||filt,sec=el("section","fl-sec sx-sec"+(open?" fl-full":"")),h=el("h3","fl-h"),ic=el("span","rf-ico");ic.innerHTML=ico;
      const hn=el("span","fl-hn",nm);h.append(ic,hn,el("i",null,its.length));
      if(c.id!=="mine"&&c.id!=="other"){const ren=()=>{if(window.cvfxRename)cvfxRename(hn,c.name,v=>renameCat(c.id,v))};hn.title=t("Переименовать раздел");hn.ondblclick=ren;const pb=hb(ICO.edit,t("Переименовать раздел"),ren);pb.classList.add("fl-pen");h.appendChild(pb)}
      if(full)h.appendChild(hb(ICO.back,t("Назад ко всем"),()=>{full=null;draw()},t("Назад ко всем")));
      else if(!open){h.appendChild(hb(ICO.max,t("На всю страницу"),()=>{full=c.id;if(TRAY)TRAY.restore(c.id);draw();host.scrollTop=0},its.length>6?UIX.t("more")+" "+(its.length-6):null));if(TRAY)h.appendChild(hb(TRAY.icon,TRAY.title(),()=>{TRAY.min(c.id);draw()}))}
      const ls=el("div","sx-grid");ls.setAttribute("role","list");(open?its:its.slice(0,6)).forEach(i=>ls.appendChild(row(i)));if(!its.length)ls.appendChild(el("p","fl-none","—"));
      sec.appendChild(h);sec.appendChild(ls);if(c.id==="mine")sec.appendChild(el("p","sx-hint",t("Свои файлы живут до перезагрузки страницы.")));
      if(c.id!=="mine")dropTarget(sec,c.id);body.appendChild(sec)});
    if(lib.failed)body.append(UIX.notice(t("Не удалось загрузить список звуков"),"retry",window.sfxOpen));
    else if(!items().length){const p=el("div","sx-empty");p.append(el("b",null,t("Звуки скоро появятся здесь.")),el("span",null,t("Свои файлы можно перетащить на страницу: прослушать, обрезать и скачать в WAV, OGG или MP3.")));const b=el("button","fl-dl");b.type="button";b.innerHTML=ICO.add;b.append(el("span",null,t("Добавить файлы")));b.onclick=pick;p.appendChild(b);body.appendChild(p)}
    else if(!body.children.length&&!tray.length)body.append(UIX.notice(t("Ничего не найдено"),"clear",()=>{q="";cat="all";full=null;build()}));
    body.classList.toggle("fl-one",!!full||one);
    if(TRAY){const tr=TRAY.bar(tray,full?t("Другие разделы"):null);if(tr)host.appendChild(tr);host.classList.toggle("has-tray",!!tr)}}
  function renameCat(id,v){const base=((lib&&lib.cats)||[]).find(c=>c.id===id);if(!base)return;if(v===base.name)delete ST.cats[id];else ST.cats[id]=v;save();build()}
  let chipsEl=null,selEl=null,dlEl=null;
  function dlBtn(){if(dlEl)dlEl.hidden=!(Object.keys(ST.move).length||Object.keys(ST.names).length||Object.keys(ST.cats).length)}
  function chipCounts(){if(!chipsEl)return;chipsEl.querySelectorAll("button").forEach(b=>{const i=b.querySelector("i");if(i)i.textContent=items().filter(x=>inCat(x,b.dataset.c)).length})}
  function selBar(){if(!selEl)return;selEl.hidden=!SEL.size;selEl.querySelector("b").textContent=t("Выбрано")+": "+SEL.size}
  function build(){const keep=host.scrollTop;host.textContent="";const bar=el("div","rf-bar"),tools=el("div","rf-tools"),inp=el("input");
    inp.type="search";inp.value=q;inp.placeholder=t("Поиск по названию");inp.setAttribute("aria-label",inp.placeholder);let qT=0;inp.oninput=()=>{clearTimeout(qT);qT=setTimeout(()=>{q=inp.value;draw()},120)};
    const auto=el("button","sx-tg",t("Автопрослушивание"));auto.type="button";auto.setAttribute("aria-pressed",ST.auto);auto.title=t("Пробел — слушать, ↑↓ — соседний звук, E — править, F — в избранное");auto.onclick=()=>{ST.auto=!ST.auto;save();auto.setAttribute("aria-pressed",ST.auto)};
    const vol=el("label","sx-vol");vol.title=t("Громкость");vol.innerHTML="<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M4 8v4h3l4 3V5L7 8zM14 7.5a3.5 3.5 0 0 1 0 5'/></svg>";const vr=el("input");vr.type="range";vr.min=0;vr.max=1;vr.step=.01;vr.value=ST.vol;vr.setAttribute("aria-label",t("Громкость"));vr.oninput=()=>ctx.vol(+vr.value);vol.appendChild(vr);
    const add=el("button","fl-dl");add.type="button";add.innerHTML=ICO.add;add.append(el("span",null,t("Добавить файлы")));add.onclick=pick;
    add.append(el("small",null,UIX.t("session")));
    tools.append(inp,auto,vol,add,UIX.exchange("sfx",KEY,()=>({state:ST,items:lib.items,cats:cats()}),next=>{
      ST=next;for(const i of lib.items)i.name=ST.names[i.id]||i._base;build();
    }));
    dlEl=el("button","fl-dl",t("Скачать раскладку"));dlEl.type="button";dlEl.onclick=layout;tools.appendChild(dlEl);dlBtn();
    // download bar for selected sounds
    selEl=el("div","sx-sel");const fs=el("select"),qs=el("select");fs.setAttribute("aria-label",t("Формат для выбранных"));["wav","ogg","mp3"].forEach(f=>{const o=el("option",null,f.toUpperCase());o.value=f;fs.appendChild(o)});fs.value=ST.fmt;fs.onchange=()=>{ST.fmt=fs.value;save()};
    qs.setAttribute("aria-label",t("Качество"));[["low","Сжато"],["std","Обычно"],["max","Максимум"]].forEach(([v,l])=>{const o=el("option",null,t("Качество")+": "+t(l));o.value=v;qs.appendChild(o)});qs.value=ST.ql;qs.onchange=()=>{ST.ql=qs.value;save()};
    const go=el("button","fl-dl pri");go.type="button";go.innerHTML=ICO.dl;go.append(el("span",null,t("Скачать выбранные")));go.onclick=dlSel;const clr=el("button","fl-dl",t("Снять выбор"));clr.type="button";clr.onclick=()=>{SEL.clear();host.querySelectorAll(".sx-ck").forEach(c=>c.checked=false);host.querySelectorAll(".sx-row.picked").forEach(r=>r.classList.remove("picked"));selBar()};
    selEl.append(el("b"),fs,qs,go,clr);
    chipsEl=el("div","rf-chips");const mk=(id,name,ico)=>{const b=el("button");b.type="button";b.dataset.c=id;b.innerHTML=ico||ICO.sound;b.append(el("span",null,name),el("i",null,0));b.setAttribute("aria-pressed",cat===id);b.onclick=()=>{cat=id;[...chipsEl.querySelectorAll("button")].forEach(c=>c.setAttribute("aria-pressed",c===b));draw()};if(!id.startsWith("g:")&&id!=="all"&&id!=="fav"&&id!=="mine")dropTarget(b,id);chipsEl.appendChild(b)};
    mk("all",t("Все"),ICO.all);mk("fav",t("Избранное"),ICO.star);if(LOCAL.length)mk("mine",t("Мои файлы"),ICO.mine);let grp="";
    cats().forEach(c=>{if(c.group&&c.group!==grp){grp=c.group;mk("g:"+grp,c.group,ICO.all)}else if(!c.group&&grp){grp="";chipsEl.appendChild(el("span","fl-sep"))}if(c.id==="other"&&!items().some(i=>catOf(i)==="other"))return;mk(c.id,c.name)});
    bar.append(tools,chipsEl,selEl);host.append(bar,el("div","fl-body sx-body"));chipCounts();selBar();draw();host.scrollTop=keep}
  function layout(){const out={version:lib.version||1,note:lib.note,cats:cats().filter(c=>lib.cats.some(x=>x.id===c.id)),items:lib.items.map(i=>{const o=Object.assign({},i);delete o._pk;delete o._base;if(ST.move[i.id])o.cat=ST.move[i.id];return o})};saveAs(new Blob([JSON.stringify(out,null,1)],{type:"application/json"}),"library.json")}

  /* ---------- own files ---------- */
  let fileIn=null;function pick(){if(!fileIn){fileIn=el("input");fileIn.type="file";fileIn.multiple=true;fileIn.accept="audio/*,.wav,.ogg,.mp3,.flac,.m4a,.aif,.aiff";fileIn.hidden=true;fileIn.onchange=()=>{addFiles(fileIn.files);fileIn.value=""};document.body.appendChild(fileIn)}fileIn.click()}
  async function addFiles(fl){let n=0;for(const f of[...fl]){try{const bytes=new Uint8Array(await f.arrayBuffer()),b=await decode(bytes,srOf(bytes)),dot=f.name.lastIndexOf(".");
        LOCAL.push({id:"u"+(++localN),local:true,name:dot>0?f.name.slice(0,dot):f.name,ext:dot>0?f.name.slice(dot+1).toLowerCase():"",bytes,buffer:b,dur:b.duration,ch:b.numberOfChannels,sr:b.sampleRate});n++}catch(e){toast(t("Этот файл не читается как звук")+": "+f.name)}}
    if(n){cat=LOCAL.length&&cat!=="all"?"mine":cat;build()}}
  let dz=0;host.addEventListener("dragenter",e=>{if(dragId||!e.dataTransfer||![...e.dataTransfer.types].includes("Files"))return;dz++;host.classList.add("sx-drop")});
  host.addEventListener("dragleave",()=>{if(dz&&--dz===0)host.classList.remove("sx-drop")});
  host.addEventListener("dragover",e=>{if(!dragId&&e.dataTransfer&&[...e.dataTransfer.types].includes("Files"))e.preventDefault()});
  host.addEventListener("drop",e=>{dz=0;host.classList.remove("sx-drop");if(dragId||!e.dataTransfer||!e.dataTransfer.files.length)return;e.preventDefault();addFiles(e.dataTransfer.files)});

  /* ---------- editor ---------- */
  let stale=false;addEventListener("storage",e=>{if(e.key!==KEY||!e.newValue)return;reread();if(!lib)return;lib.items.forEach(i=>i.name=ST.names[i.id]||i._base);if(edOpen||dragId)stale=true;else{menuOff();build()}});
  let ED=null,edOpen=false,dlg=null,big=null,UI={};
  function ctl(lbl,inp,out){const l=el("label","sx-c");l.append(el("span",null,t(lbl)),inp);if(out)l.appendChild(out);return l}
  function rng(min,max,step){const r=el("input");r.type="range";r.min=min;r.max=max;r.step=step;return r}
  function mkDlg(){dlg=el("dialog","sx-ed");dlg.id="sxEd";const top=el("div","sx-et"),nm=el("input","sx-en");nm.setAttribute("aria-label",t("Имя файла"));nm.onchange=()=>{const v=nm.value.trim();if(v&&ED)renameSnd(ED.it,v)};
    const x=el("button","sx-i");x.type="button";x.innerHTML=ICO.x;x.setAttribute("aria-label","×");x.onclick=()=>dlg.close();top.append(nm,x);
    const wrap=el("div","sx-bw");big=el("canvas","sx-big");wrap.appendChild(big);
    const tr=el("div","sx-tr"),pl=el("button","sx-play big");pl.type="button";pl.innerHTML=ICO.play;pl.onclick=()=>edPlay();const lp=el("label","sx-lp"),lc=el("input");lc.type="checkbox";lp.append(lc,el("span",null,t("По кругу")));lc.onchange=()=>{if(playing&&playing.ed)edPlay(true)};
    const tm=el("span","sx-tm");tr.append(pl,lp,tm);
    const g=el("div","sx-ctl"),gain=rng(-24,12,.5),gv=el("output"),fi=rng(0,2000,10),fiv=el("output"),fo=rng(0,2000,10),fov=el("output"),rate=rng(.5,2,.01),rv=el("output");
    const norm=el("input");norm.type="checkbox";const rev=el("input");rev.type="checkbox";const sr=el("select"),ch=el("select");
    [[0,"Как в исходнике"],[48000,"48 kHz"],[44100,"44.1 kHz"],[32000,"32 kHz"],[22050,"22.05 kHz"]].forEach(([v,l])=>{const o=el("option",null,t(l));o.value=v;sr.appendChild(o)});
    [[0,"Как в исходнике"],[1,"Моно"],[2,"Стерео"]].forEach(([v,l])=>{const o=el("option",null,t(l));o.value=v;ch.appendChild(o)});
    g.append(ctl("Громкость, дБ",gain,gv),ctl("Плавное начало, мс",fi,fiv),ctl("Плавный конец, мс",fo,fov),ctl("Скорость и тон",rate,rv),ctl("Частота",sr),ctl("Каналы",ch));
    const ck=el("div","sx-cks");[[norm,"Нормализовать"],[rev,"Задом наперёд"]].forEach(([i,l])=>{const w=el("label","sx-lp");w.append(i,el("span",null,t(l)));ck.appendChild(w)});
    const hint=el("p","sx-hint",t("Перетащите края, чтобы обрезать. Клик по волне — слушать с этого места.")+" "+t("Правки сохраняются в этом браузере и идут в скачивание."));
    const ft=el("div","sx-ft"),rs=el("button","fl-dl",t("Сбросить"));rs.type="button";rs.onclick=()=>{ED.E=Object.assign({},DEF);sync();changed()};
    const qs=el("select");[["low","Сжато"],["std","Обычно"],["max","Максимум"]].forEach(([v,l])=>{const o=el("option",null,t("Качество")+": "+t(l));o.value=v;qs.appendChild(o)});qs.onchange=()=>{ST.ql=qs.value;save();const s=host.querySelectorAll(".sx-sel select")[1];if(s)s.value=ST.ql};
    const dls=el("div","sx-dl big");["wav","ogg","mp3"].forEach(f=>{const b=el("button",null,f.toUpperCase());b.type="button";b.title=t("Скачать")+" "+f.toUpperCase();b.onclick=()=>dlOne(ED.it,f);dls.appendChild(b)});
    const ok=el("button","fl-dl pri",t("Готово"));ok.type="button";ok.onclick=()=>dlg.close();ft.append(rs,el("span","sx-sp"),qs,dls,ok);
    dlg.append(top,wrap,tr,g,ck,hint,ft);document.body.appendChild(dlg);
    UI={nm,pl,lc,tm,gain,gv,fi,fiv,fo,fov,rate,rv,norm,rev,sr,ch,qs};
    const on=(i,k,f)=>i.addEventListener(i.type==="range"?"input":"change",()=>{ED.E[k]=f(i);out();changed()});
    on(gain,"gain",i=>+i.value);on(fi,"fi",i=>+i.value);on(fo,"fo",i=>+i.value);on(rate,"rate",i=>+i.value);on(norm,"norm",i=>i.checked);on(rev,"rev",i=>i.checked);on(sr,"sr",i=>+i.value);on(ch,"ch",i=>+i.value);
    dlg.addEventListener("close",()=>{edOpen=false;if(stale){stale=false;setTimeout(build,0)}if(playing&&playing.ed)stop();const id=ED&&ED.it.id;ED=null;if(id){const it=byId(id);const r=rowOf(id);if(r&&it){const m=r.querySelector(".sx-du");m.textContent=fmtT(it.dur);if(it.local?it.edit:ST.edit[id])m.appendChild(el("em","sx-edd","✎"))}}});
    dlg.addEventListener("keydown",e=>{if(e.key===" "&&!/^(INPUT|SELECT|BUTTON)$/.test(e.target.tagName)){e.preventDefault();edPlay()}});
    // trim handles: drag an edge; drag elsewhere to draw a new region; a plain click plays from that point
    let drag=null;const posOf=e=>{const b=big.getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-b.left)/b.width))};
    big.addEventListener("pointerdown",e=>{if(!ED)return;const p=posOf(e),w=big.getBoundingClientRect().width,tol=e.pointerType==="mouse"?10:24,near=x=>Math.abs(x-p)*w<tol;drag=near(ED.E.s)?{k:"s"}:near(ED.E.e)?{k:"e"}:{k:"new",p0:p,moved:false};big.setPointerCapture(e.pointerId)});
    big.addEventListener("pointermove",e=>{if(!ED)return;const p=posOf(e),w=big.getBoundingClientRect().width;if(!drag){big.style.cursor=(Math.abs(ED.E.s-p)*w<10||Math.abs(ED.E.e-p)*w<10)?"ew-resize":"pointer";return}
      const MIN=.002;if(drag.k==="s")ED.E.s=Math.min(p,ED.E.e-MIN);else if(drag.k==="e")ED.E.e=Math.max(p,ED.E.s+MIN);else{if(Math.abs(p-drag.p0)*w<4&&!drag.moved)return;drag.moved=true;ED.E.s=Math.min(p,drag.p0);ED.E.e=Math.max(Math.max(p,drag.p0),ED.E.s+MIN)}out();drawBig()});
    big.addEventListener("pointerup",e=>{if(!drag||!ED)return;const d=drag;drag=null;if(d.k==="new"&&!d.moved){const p=posOf(e);edPlay(false,p)}else changed()});
    addEventListener("resize",()=>{if(edOpen)drawBig()})}
  function sync(){const E=ED.E;UI.gain.value=E.gain;UI.fi.value=E.fi;UI.fo.value=E.fo;UI.rate.value=E.rate;UI.norm.checked=E.norm;UI.rev.checked=E.rev;UI.sr.value=E.sr;UI.ch.value=E.ch;UI.qs.value=ST.ql;out()}
  function out(){UI.gain.disabled=!!ED.E.norm;UI.gain.title=ED.E.norm?t("При нормализации громкость задаётся сама"):"";const E=ED.E,d=ED.b?ED.b.duration:ED.it.dur||0,len=(E.e-E.s)*d/E.rate;UI.gv.textContent=(E.gain>0?"+":"")+E.gain;UI.fiv.textContent=E.fi;UI.fov.textContent=E.fo;UI.rv.textContent="×"+E.rate.toFixed(2);
    UI.tm.textContent=t("Начало")+" "+fmtT(E.s*d)+" · "+t("Конец")+" "+fmtT(E.e*d)+" · "+t("Длина")+" "+fmtT(len)}
  let chT=0;function changed(){setEdit(ED.it,ED.E);clearTimeout(chT);drawBig();if(playing&&playing.ed)chT=setTimeout(()=>edPlay(true,null,true),180)}
  async function openEd(it){if(!dlg)mkDlg();stop();ED={it,E:editOf(it),b:null,pk:null};edOpen=true;UI.nm.value=it.name;sync();if(!dlg.open)dlg.showModal();drawBig();
    try{const b=await buf(it);if(!ED||ED.it!==it)return;ED.b=b;ED.pk=NRM(peaksOf(b,800));out();drawBig()}catch(e){toast(t("Не удалось открыть звук"))}}
  // keep: restart only if it was already playing (after an edit); at: 0..1 of the original to start from
  async function edPlay(keep,at,quiet){if(!ED)return;if(!quiet)ctx();if(playing&&playing.ed&&!keep&&at==null){stop();return}if(keep&&!(playing&&playing.ed)&&quiet)return;
    const my=++want;try{const it=ED.it,E=Object.assign({},ED.E),b=ED.b||await buf(it),r=await render(b,E);if(!ED||ED.it!==it||my!==want)return;const span=E.e-E.s;let from=0;
      if(at!=null&&at>E.s&&at<E.e)from=(E.rev?(E.e-at):(at-E.s))/span*r.duration;
      playBuf(it.id,r,from,{ed:true,loop:UI.lc.checked,map:f=>E.rev?E.e-f*span:E.s+f*span});UI.pl.innerHTML=ICO.stop}catch(e){toast(t("Не удалось открыть звук"))}}
  function drawBig(){if(!ED||!big)return;UI.pl.innerHTML=playing&&playing.ed?ICO.stop:ICO.play;const w=big.clientWidth,h=big.clientHeight,r=Math.min(2,devicePixelRatio||1);if(!w||!h)return;if(big.width!==Math.round(w*r)){big.width=Math.round(w*r);big.height=Math.round(h*r)}
    const g=big.getContext("2d");g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);const E=ED.E,acc=css("--acc")||"#2bb8ff",dim=css("--b2")||"#666",tx=css("--tx")||"#fff",pk=ED.pk||PK(ED.it),xs=E.s*w,xe=E.e*w,lin=Math.pow(10,E.gain/20);
    g.fillStyle=css("--field")||"#222";g.fillRect(0,0,w,h);g.fillStyle=css("--sel")||"#2bb8ff22";g.fillRect(xs,0,xe-xs,h);
    if(pk){const n=pk.length,bw=w/n;for(let i=0;i<n;i++){const x=i*bw,inR=x+bw>xs&&x<xe,v=Math.min(1,Math.max(.01,pk[i]*(inR?lin:1))),bh=v*(h-16);g.fillStyle=inR?tx:dim;g.globalAlpha=inR?.85:.35;g.fillRect(x,(h-bh)/2,Math.max(1,bw-.3),bh)}g.globalAlpha=1}
    // fades
    const d=(E.e-E.s)*(ED.b?ED.b.duration:ED.it.dur||1)/E.rate||1,fw=(E.fi/1000)/d*(xe-xs),fow=(E.fo/1000)/d*(xe-xs);g.strokeStyle=acc;g.lineWidth=1.5;g.beginPath();
    const [fl,fr]=E.rev?[fow,fw]:[fw,fow];if(fl>0){g.moveTo(xs,h-2);g.lineTo(xs+Math.min(fl,(xe-xs)/2),2)}if(fr>0){g.moveTo(xe-Math.min(fr,(xe-xs)/2),2);g.lineTo(xe,h-2)}g.stroke();
    g.fillStyle=acc;[xs,xe].forEach(x=>{g.fillRect(x-1,0,2,h);g.beginPath();g.roundRect?g.roundRect(x-5,h/2-14,10,28,4):g.rect(x-5,h/2-14,10,28);g.fill()});
    if(playing&&playing.ed&&playing.map){const p=playing.map(frac())*w;g.fillStyle=tx;g.fillRect(p-.75,0,1.5,h)}}

  /* ---------- keys ---------- */
  document.addEventListener("keydown",e=>{if(host.hidden||edOpen||e.metaKey||e.ctrlKey||e.altKey)return;const tg=e.target;if(tg&&(/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName)||tg.isContentEditable))return;
    if(menu){if(/^Arrow(Up|Down)$/.test(e.key)){e.preventDefault();const bs=[...menu.querySelectorAll("button")],i=bs.indexOf(document.activeElement);if(bs.length)bs[(i+(e.key==="ArrowDown"?1:-1)+bs.length)%bs.length].focus()}return}
    const rows=[...host.querySelectorAll(".sx-row")];if(!rows.length)return;const curR=rows.find(r=>r.dataset.id===focusId),k=e.key;
    if(/^Arrow(Down|Up|Left|Right)$/.test(k)){e.preventDefault();let i=rows.indexOf(curR);i=i<0?0:Math.max(0,Math.min(rows.length-1,i+(k==="ArrowDown"||k==="ArrowRight"?1:-1)));focusRow(rows[i],true);if(ST.auto)playItem(byId(rows[i].dataset.id),0)}
    else if(k===" "&&(!tg||tg.tagName!=="BUTTON")){e.preventDefault();const r=curR||rows[0];focusRow(r,true);playItem(byId(r.dataset.id))}
    else if((k==="e"||k==="E"||k==="у"||k==="У")&&curR){e.preventDefault();openEd(byId(curR.dataset.id))}
    else if((k==="f"||k==="F"||k==="а"||k==="А")&&curR){const it=byId(curR.dataset.id);if(it&&!it.local){e.preventDefault();toggleFav(it)}}
    else if(k==="Escape"&&playing)stop()});

  window.sfxOpen=function(){if(lib&&!lib.failed){build();return}host.textContent="";host.appendChild(el("p","rf-empty",t("Загрузка…")));
    UIX.json(BASE+"library.json").then(d=>{if(!Array.isArray(d?.items)||!Array.isArray(d.cats))throw Error();lib={version:d.version,note:d.note,cats:Array.isArray(d.cats)?d.cats.filter(c=>c&&c.id&&c.name):[],items:Array.isArray(d.items)?d.items.filter(i=>i&&typeof i.id==="string"&&typeof i.file==="string").map(i=>{const b=String(i.name||i.id);return Object.assign({},i,{name:ST.names[i.id]||b,_base:b})}):[]};build()})
      .catch(()=>{lib={cats:[],items:[],failed:1};build();toast(t("Не удалось загрузить список звуков"))})};
  window.sfxClose=function(){if(!edOpen)stop()};
})();

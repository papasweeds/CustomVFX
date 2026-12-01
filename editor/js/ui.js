"use strict";
// Interface layer on top of the editor: language, settings / first-run dialog, guided tour, UI sounds.
(function(){
const PR=CVFX_PREFS,$i=id=>document.getElementById(id),mob=()=>matchMedia("(max-width:860px)").matches;

/* ---------- language: Russian strings are the keys ---------- */
const D={
"Эффекты":["Effects","Ефекти"],"Настройки":["Settings","Налаштування"],"Экспорт":["Export","Експорт"],"Все":["All","Усі"],"Избранное":["Favourites","Обране"],
"Поиск эффекта":["Search effects","Пошук ефекту"],"Найти настройку":["Find a setting","Знайти налаштування"],"Картинка":["Image","Зображення"],"Границы":["Bounds","Межі"],
"Шашка":["Checker","Шахівниця"],"Тёмный":["Dark","Темний"],"Светлый":["Light","Світлий"],"⏸ Пауза":["⏸ Pause","⏸ Пауза"],"▶ Играть":["▶ Play","▶ Грати"],
"Основные":["Basics","Основні"],"Огонь":["Fire","Вогонь"],"Движение":["Motion","Рух"],"Боевые":["Combat","Бойові"],"Орбы":["Orbs","Орби"],"UI и удары":["UI & hits","UI та удари"],"Загруженные":["Imported","Завантажені"],
"Мои пресеты":["My presets","Мої пресети"],"Сохранить":["Save","Зберегти"],"Скачать .json":["Download .json","Завантажити .json"],"Загрузить .json":["Load .json","Відкрити .json"],
"Название пресета":["Preset name","Назва пресету"],"Хранятся в этом браузере. Чтобы передать коллеге, скачайте .json.":["Stored in this browser. Download the .json to share it.","Зберігаються в цьому браузері. Щоб передати колезі, завантажте .json."],
"Размер и кадры":["Size & frames","Розмір і кадри"],"Файлы":["Files","Файли"],"Выгрузка":["Output","Вивантаження"],"Имя файлов":["File name","Ім’я файлів"],"Версия Spine":["Spine version","Версія Spine"],
"Сглаживание (выкл. — чёткий пиксель-арт)":["Smoothing (off for crisp pixel art)","Згладжування (вимк. — чіткий піксель-арт)"],
"Спрайт-лист → ZIP":["Sprite sheet → ZIP","Спрайт-лист → ZIP"],".png + .json — эффект целиком, как в предпросмотре":[".png + .json — the whole effect as previewed",".png + .json — ефект повністю, як у перегляді"],
"Частицы → JSON":["Particles → JSON","Частинки → JSON"],"сырые данные: позиции, скорости, альфа-ключи":["raw data: positions, velocities, alpha keys","сирі дані: позиції, швидкості, альфа-ключі"],
"Закрепить в строке (до 4)":["Pin to the row (up to 4)","Закріпити в рядку (до 4)"],"Ничего не найдено":["Nothing found","Нічого не знайдено"],
"Большая картинка":["Large image","Велике зображення"],"Отмена":["Cancel","Скасувати"],"Оставить как есть":["Keep as is","Залишити як є"],
"Размер при выгрузке потом поднимается параметром Scale на вкладке «Экспорт».":["You can raise the output size later with Scale on the Export tab.","Розмір вивантаження можна збільшити параметром Scale на вкладці «Експорт»."],
"VFX-пресет":["VFX preset","VFX-пресет"],"Блик":["Glint","Відблиск"],"Взрыв звёзд":["Star burst","Вибух зірок"],"Волна":["Wave","Хвиля"],"Граница эффекта":["Effect bounds","Межа ефекту"],"Движение символа":["Symbol motion","Рух символу"],
"Клинок":["Blade","Клинок"],"Контур-свечение":["Outline glow","Контур-світіння"],"Молнии":["Lightning","Блискавки"],"Огненный удар":["Fire blast","Вогняний удар"],"Огонь: вариант и тайминг":["Fire: variant & timing","Вогонь: варіант і таймінг"],
"Осколки":["Shards","Уламки"],"Пламя":["Flame","Полум’я"],"Пуф":["Puff","Пуф"],"Разрез: тайминг и разлёт":["Slash: timing & spread","Розріз: таймінг і розліт"],"Удар-пульс":["Pulse hit","Удар-пульс"],
"Физика":["Physics","Фізика"],"Цвет и свечение":["Colour & glow","Колір і світіння"],"Цвета и обводка":["Colours & outline","Кольори та обведення"],"Частицы":["Particles","Частинки"],
"Настройки интерфейса":["Interface settings","Налаштування інтерфейсу"],"Оформление":["Appearance","Оформлення"],"Пипетка":["Eyedropper","Піпетка"],"Пипетка: взять цвет с экрана":["Eyedropper: pick a colour from the screen","Піпетка: взяти колір з екрана"],"Добро пожаловать в CustomVFX":["Welcome to CustomVFX","Ласкаво просимо до CustomVFX"],
"Минута на настройку под себя — и покажем, что где лежит.":["A minute to make it yours, then a quick look around.","Хвилина на налаштування під себе — і покажемо, що де лежить."],
"Меняется сразу. Всё хранится в этом браузере.":["Applies instantly. Everything is stored in this browser.","Змінюється одразу. Усе зберігається в цьому браузері."],
"Язык":["Language","Мова"],"Тема":["Theme","Тема"],"Тёмная":["Dark","Темна"],"Светлая":["Light","Світла"],"Контраст":["Contrast","Контраст"],
"Акцентный цвет":["Accent colour","Акцентний колір"],"Свой цвет":["Custom colour","Свій колір"],"Оттенок":["Hue","Відтінок"],"Сочетаются с выбранным":["Go well with your pick","Поєднуються з обраним"],
"Размер текста":["Text size","Розмір тексту"],"Жирность":["Weight","Жирність"],"Обычный":["Regular","Звичайний"],"Средний":["Medium","Середній"],"Жирный":["Bold","Жирний"],
"Прозрачность панелей":["Panel transparency","Прозорість панелей"],"Звуки интерфейса":["Interface sounds","Звуки інтерфейсу"],"Вкл":["On","Увімк"],"Выкл":["Off","Вимк"],
"Пропустить":["Skip","Пропустити"],"Начать тур":["Start the tour","Почати тур"],"Показать тур заново":["Replay the tour","Показати тур знову"],"Готово":["Done","Готово"],
"Больше не показывать":["Don’t show again","Більше не показувати"],"Назад":["Back","Назад"],"Далее":["Next","Далі"],
"Библиотека эффектов":["Effect library","Бібліотека ефектів"],"Наведите на карточку — эффект оживёт, клик откроет его на сцене. Сверху поиск, избранное ★ и свои категории через «+».":["Hover a card to see it move, click to open it on the stage. Search, favourites ★ and your own categories via “+” are on top.","Наведіть на картку — ефект оживе, клік відкриє його на сцені. Угорі пошук, обране ★ і свої категорії через «+»."],
"Свои эффекты":["Your own effects","Власні ефекти"],"Эта кнопка загружает экспорт Spine (.zip с json и папкой images) или файл пресета.":["This button loads a Spine export (.zip with json and an images folder) or a preset file.","Ця кнопка завантажує експорт Spine (.zip з json і текою images) або файл пресету."],
"Своя картинка":["Your own image","Власне зображення"],"Загрузите PNG с прозрачностью или просто перетащите в окно — эффект пойдёт по форме рисунка.":["Upload a transparent PNG or just drop it into the window — the effect follows its shape.","Завантажте PNG з прозорістю або просто перетягніть у вікно — ефект піде за формою малюнка."],
"Плеер":["Playback","Плеєр"],"Пробел — пауза, стрелки — по кадрам, R — в начало. Скорость и шкала времени здесь же.":["Space pauses, arrows step frames, R restarts. Speed and the timeline are here too.","Пробіл — пауза, стрілки — по кадрах, R — на початок. Швидкість і шкала часу тут само."],
"Тяните название параметра влево-вправо, чтобы менять значение. Двойной клик по названию — вернуть как было.":["Drag a setting’s name left or right to change it. Double-click the name to reset it.","Тягніть назву параметра вліво-вправо, щоб змінити значення. Подвійний клік по назві — повернути як було."],
"Сохраните удачные настройки под именем или скачайте файлом, чтобы передать коллеге.":["Save good settings under a name, or download them as a file to share.","Збережіть вдалі налаштування під іменем або завантажте файлом, щоб передати колезі."],
"Спрайт-лист, Spine или сырые данные частиц — готовые файлы одним архивом.":["Sprite sheet, Spine or raw particle data — ready files in one archive.","Спрайт-лист, Spine або сирі дані частинок — готові файли одним архівом."],
"Интерфейс под себя":["Make it yours","Інтерфейс під себе"],"Тема, акцент, размер текста, прозрачность и звуки. Тур можно запустить заново отсюда.":["Theme, accent, text size, transparency and sounds. You can replay this tour from here.","Тема, акцент, розмір тексту, прозорість і звуки. Тур можна запустити знову звідси."]
};
const lang=PR.get().lang,li=lang==="en"?0:lang==="uk"?1:-1,tr=window.tr=s=>li<0||!D[s]?s:D[s][li];
function trNode(n){if(li<0)return;
  if(n.nodeType===3){const t=n.nodeValue.trim();if(t&&D[t])n.nodeValue=n.nodeValue.replace(t,D[t][li]);return}
  if(n.nodeType!==1||n.tagName==="SCRIPT"||n.tagName==="STYLE")return;
  for(const a of ["title","placeholder","aria-label"]){const v=n.getAttribute&&n.getAttribute(a);if(v&&D[v])n.setAttribute(a,D[v][li])}
  n.childNodes.forEach(trNode)}
if(li>=0){trNode(document.body);new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(trNode))).observe(document.body,{childList:true,subtree:true})}
PR.on.push((p,langChanged)=>{if(langChanged)location.reload()});

/* ---------- tiny UI sounds ---------- */
let AC=null;
function sfx(kind){if(!PR.get().snd)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume();
  const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.connect(g);g.connect(AC.destination);
  const S={tap:[720,900,.035,.05,"sine"],tick:[1300,1300,.02,.03,"triangle"],pop:[520,190,.09,.09,"sine"],up:[420,880,.12,.07,"sine"],ok:[660,990,.16,.07,"triangle"]}[kind]||[700,700,.03,.04,"sine"];
  o.type=S[4];o.frequency.setValueAtTime(S[0],t);o.frequency.exponentialRampToValueAtTime(S[1],t+S[2]);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(S[3],t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+S[2]+0.05);o.start(t);o.stop(t+S[2]+0.08)}catch(e){}}
window.cvfxSfx=sfx;
document.addEventListener("click",e=>{const el=e.target.closest&&e.target.closest("button,summary,label.btn,.tog,.chk");if(!el||el.closest("#tourCard,.pf-foot"))return;sfx(el.classList.contains("tile")?"pop":"tap")},true);
document.addEventListener("change",e=>{if(e.target.matches&&e.target.matches("select,input[type=checkbox],input[type=color]"))sfx("tick")},true);

/* ---------- settings / first-run dialog ---------- */
const ACC=[["#ff3d9a","Розовый"],["#2bb8ff","Голубой"],["#b6ff2e","Кислотный зелёный"]];
const hsl2hex=(h,s,l)=>{h=((h%360)+360)%360;s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,"0")};return"#"+f(0)+f(8)+f(4)};
const hex2hsl=x=>{const n=parseInt(x.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,l=(mx+mn)/2;let h=0;if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[(h+360)%360,d?d/(1-Math.abs(2*l-1))*100:0,l*100]};
const dlg=document.createElement("dialog");dlg.id="prefs";dlg.setAttribute("aria-labelledby","pfT");document.body.appendChild(dlg);
function seg(key,opts){const d=document.createElement("div");d.className="seg";d.setAttribute("role","group");opts.forEach(([v,l])=>{const b=document.createElement("button");b.type="button";b.textContent=tr(l);b.setAttribute("aria-pressed",PR.get()[key]===v);b.onclick=()=>{PR.set({[key]:v});[...d.children].forEach(c=>c.setAttribute("aria-pressed",c===b))};d.appendChild(b)});return d}
function row(label,el,val){const r=document.createElement("div");r.className="pf-row";const l=document.createElement("span");l.className="l";l.textContent=tr(label);if(val){val.className="pf-val";l.appendChild(val)}r.append(l,el);return r}
function openPrefs(first){
  const p=PR.get();dlg.innerHTML="";const f=document.createElement("form");f.method="dialog";dlg.appendChild(f);
  const hero=document.createElement("div");hero.className="pf-hero";hero.innerHTML="<div class='pf-orb'></div><div class='pf-orb b'></div><h2 id='pfT'></h2><p></p>";hero.children[2].textContent=tr(first?"Добро пожаловать в CustomVFX":"Настройки интерфейса");hero.children[3].textContent=tr(first?"Минута на настройку под себя — и покажем, что где лежит.":"Меняется сразу. Всё хранится в этом браузере.");
  const body=document.createElement("div");body.className="pf-body";f.append(hero,body);
  body.appendChild(row("Язык",seg("lang",[["ru","Русский"],["en","English"],["uk","Українська"]])));
  body.appendChild(row("Тема",seg("theme",[["dark","Тёмная"],["light","Светлая"],["contrast","Контраст"],["cyber","Cyberpunk"]])));
  // accent: three presets, harmonies of the current pick, custom colour, hue slider
  const sw=document.createElement("div"),hue=document.createElement("input");sw.className="sw";hue.type="range";hue.className="hue";hue.min=0;hue.max=359;hue.setAttribute("aria-label",tr("Оттенок"));
  const paint=()=>{const cur=PR.get().accent,[h,s,l]=hex2hsl(cur);sw.innerHTML="";const add=(c,title)=>{const b=document.createElement("button");b.type="button";b.style.setProperty("--c",c);b.title=title;b.setAttribute("aria-label",title);b.setAttribute("aria-pressed",c.toLowerCase()===cur.toLowerCase());b.onclick=()=>{PR.set({accent:c});paint()};sw.appendChild(b)};
    ACC.forEach(a=>add(a[0],tr(a[1])));sw.appendChild(document.createElement("i"));[h+30,h+180,h-40].forEach(x=>add(hsl2hex(x,Math.max(70,s),Math.min(64,Math.max(52,l))),tr("Сочетаются с выбранным")));
    const c=document.createElement("label");c.className="cust";c.title=tr("Свой цвет");c.textContent="+";const ci=document.createElement("input");ci.type="color";ci.value=cur;ci.setAttribute("aria-label",tr("Свой цвет"));ci.oninput=()=>{PR.set({accent:ci.value});hue.value=Math.round(hex2hsl(ci.value)[0])};ci.onchange=paint;c.appendChild(ci);sw.appendChild(c);hue.value=Math.round(h)};
  hue.oninput=()=>{PR.set({accent:hsl2hex(+hue.value,92,58)})};hue.onchange=paint;paint();
  const aw=document.createElement("div");aw.style.cssText="display:flex;flex-direction:column;gap:10px";aw.append(sw,hue);body.appendChild(row("Акцентный цвет",aw));
  const rng=(key,min,max,step,fmt)=>{const i=document.createElement("input"),v=document.createElement("b");i.type="range";i.min=min;i.max=max;i.step=step;i.value=p[key];const up=()=>{v.textContent=fmt(+i.value);i.style.setProperty("--p",(i.value-min)/(max-min)*100+"%")};i.oninput=()=>{PR.set({[key]:+i.value});up();if(typeof fit==="function")fit()};up();return[i,v]};
  const [fsI,fsV]=rng("fs",90,130,5,v=>v+"%");body.appendChild(row("Размер текста",fsI,fsV));
  body.appendChild(row("Жирность",seg("fw",[[400,"Обычный"],[500,"Средний"],[600,"Жирный"]])));
  const [paI,paV]=rng("alpha",60,100,2,v=>100-v+"%");body.appendChild(row("Прозрачность панелей",paI,paV));
  body.appendChild(row("Звуки интерфейса",seg("snd",[[1,"Вкл"],[0,"Выкл"]])));
  const foot=document.createElement("div");foot.className="pf-foot";const btn=(t,cls,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=tr(t);if(cls)b.className=cls;b.onclick=fn;foot.appendChild(b);return b};
  if(first){btn("Пропустить","grow",()=>{PR.set({setup:1,tour:1});dlg.close()});btn("Начать тур","pri",()=>{PR.set({setup:1});dlg.close();sfx("up");startTour()})}
  else{btn("Показать тур заново","sec grow",()=>{dlg.close();startTour()});btn("Готово","pri",()=>{sfx("ok");dlg.close()})}
  f.appendChild(foot);dlg.oncancel=()=>{if(first)PR.set({setup:1,tour:1})};dlg.showModal()}
$i("prefsBtn").onclick=()=>openPrefs(false);
addEventListener("message",e=>{if(e.origin===location.origin&&e.data&&e.data.cvfx==="prefs"&&!dlg.open)openPrefs(false)});

/* ---------- guided tour ---------- */
const STEPS=[
  {sel:"#lib",tab:"lib",t:"Библиотека эффектов",d:"Наведите на карточку — эффект оживёт, клик откроет его на сцене. Сверху поиск, избранное ★ и свои категории через «+»."},
  {sel:".addfx",tab:"lib",t:"Свои эффекты",d:"Эта кнопка загружает экспорт Spine (.zip с json и папкой images) или файл пресета."},
  {sel:".file",t:"Своя картинка",d:"Загрузите PNG с прозрачностью или просто перетащите в окно — эффект пойдёт по форме рисунка."},
  {sel:".bar",t:"Плеер",d:"Пробел — пауза, стрелки — по кадрам, R — в начало. Скорость и шкала времени здесь же."},
  {sel:"#ctrls",tab:"set",t:"Настройки",d:"Тяните название параметра влево-вправо, чтобы менять значение. Двойной клик по названию — вернуть как было."},
  {sel:"#preBox",tab:"set",t:"Мои пресеты",d:"Сохраните удачные настройки под именем или скачайте файлом, чтобы передать коллеге."},
  {sel:".tabs button[data-tab=exp]",t:"Экспорт",d:"Спрайт-лист, Spine или сырые данные частиц — готовые файлы одним архивом."},
  {sel:"#prefsBtn",t:"Интерфейс под себя",d:"Тема, акцент, размер текста, прозрачность и звуки. Тур можно запустить заново отсюда."}];
let hole=null,card=null,ti=0;
function endTour(never){if(hole){hole.remove();card.remove();hole=card=null}removeEventListener("resize",place);removeEventListener("keydown",tourKey,true);PR.set({tour:1});if(!never)sfx("ok")}
function tourKey(e){if(e.key==="Escape"){e.preventDefault();endTour()}else if(e.key==="ArrowRight"||e.key==="Enter"){e.preventDefault();step(1)}else if(e.key==="ArrowLeft"){e.preventDefault();step(-1)}}
function place(){const s=STEPS[ti],el=document.querySelector(s.sel);if(!el)return;const r=el.getBoundingClientRect(),W=innerWidth,H=innerHeight,pad=6,
    x=Math.max(4,r.left-pad),y=Math.max(4,r.top-pad),w=Math.min(W-4,r.right+pad)-x,h=Math.min(H-4,r.bottom+pad)-y;
  hole.style.left=x+"px";hole.style.top=y+"px";hole.style.width=w+"px";hole.style.height=h+"px";
  const cw=card.offsetWidth,ch=card.offsetHeight,g=14;let cx,cy;
  if(W-(x+w)>=cw+g+8){cx=x+w+g;cy=y+Math.min(h/2-ch/2,Math.max(0,h-ch))}else if(x>=cw+g+8){cx=x-cw-g;cy=y+Math.min(h/2-ch/2,Math.max(0,h-ch))}
  else if(H-(y+h)>=ch+g+8){cx=x+w/2-cw/2;cy=y+h+g}else if(y>=ch+g+8){cx=x+w/2-cw/2;cy=y-ch-g}else{cx=W/2-cw/2;cy=H-ch-12}
  card.style.left=Math.max(8,Math.min(W-cw-8,cx))+"px";card.style.top=Math.max(8,Math.min(H-ch-8,cy))+"px"}
function step(d){ti+=d;if(ti<0)ti=0;if(ti>=STEPS.length)return endTour();const s=STEPS[ti];
  if(s.tab&&typeof setTab==="function"&&(mob()||s.tab!=="lib"))setTab(s.tab);if(!mob()&&s.tab==="lib")$i("app").classList.remove("nolib");
  const el=document.querySelector(s.sel);if(el&&el.scrollIntoView)el.scrollIntoView({block:"nearest"});
  card.innerHTML="<div class='tour-dots'></div><h3></h3><p></p><div class='tour-b'></div>";STEPS.forEach((_,i)=>{const dd=document.createElement("i");if(i===ti)dd.className="on";card.firstChild.appendChild(dd)});
  card.children[1].textContent=tr(s.t);card.children[2].textContent=tr(s.d);const bb=card.children[3],btn=(t,cls,fn)=>{const b=document.createElement("button");b.textContent=tr(t);b.className=cls;b.onclick=fn;bb.appendChild(b);return b};
  btn("Больше не показывать","grow",()=>endTour(true));if(ti>0)btn("Назад","sec",()=>{sfx("tap");step(-1)});const nx=btn(ti===STEPS.length-1?"Готово":"Далее","pri",()=>{sfx("pop");step(1)});
  card.style.animation="none";void card.offsetWidth;card.style.animation="";requestAnimationFrame(()=>{place();nx.focus({preventScroll:true})})}
function startTour(){if(hole)return;hole=document.createElement("div");hole.id="tourHole";card=document.createElement("div");card.id="tourCard";card.setAttribute("role","dialog");card.setAttribute("aria-live","polite");document.body.append(hole,card);
  addEventListener("resize",place);addEventListener("keydown",tourKey,true);ti=0;step(0)}
window.cvfxTour=startTour;
if(!PR.get().setup)setTimeout(()=>openPrefs(true),500);
})();

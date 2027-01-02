"use strict";
// Interface layer on top of the editor: language, settings / first-run dialog, guided tour, UI sounds.
(function(){
const PR=CVFX_PREFS,$i=id=>document.getElementById(id),mob=()=>matchMedia("(max-width:860px)").matches;

/* ---------- language: Russian strings are the keys ---------- */
const D={
"В Spine уходит всё: символ, мягкие волны и бегущий по контуру свет. Волны используют одну текстуру.":["Spine includes the symbol, soft waves and a light moving along the outline. All waves share one texture.","До Spine потрапляють символ, м’які хвилі та світло, що рухається вздовж контуру. Усі хвилі використовують одну текстуру."],
"Эффекты":["Effects","Ефекти"],"Настройки":["Settings","Налаштування"],"Свойства":["Properties","Властивості"],"Экспорт":["Export","Експорт"],"Все":["All","Усі"],"Избранное":["Favourites","Обране"],
"Поиск эффекта":["Search effects","Пошук ефекту"],"Найти настройку":["Find a setting","Знайти налаштування"],"Картинка":["Image","Картинка"],"Границы":["Bounds","Межі"],
"Шашка":["Checker","Шахівниця"],"Тёмный":["Dark","Темний"],"Светлый":["Light","Світлий"],"Пауза":["Pause","Пауза"],"Играть":["Play","Грати"],"Ссылка":["Link","Посилання"],
"Основные":["Basics","Основні"],"Огонь":["Fire","Вогонь"],"Движение":["Motion","Рух"],"Боевые":["Combat","Бойові"],"Орбы":["Orbs","Орби"],"UI и удары":["UI & hits","UI та удари"],"Загруженные":["Imported","Завантажені"],
"Мои пресеты":["My presets","Мої пресети"],"Сохранить":["Save","Зберегти"],"Скачать .json":["Download .json","Завантажити .json"],"Загрузить .json":["Load .json","Відкрити .json"],
"Название пресета":["Preset name","Назва пресету"],"Хранятся в этом браузере. Чтобы передать коллеге, скачайте .json.":["Stored in this browser. Download the .json to share it.","Зберігаються в цьому браузері. Щоб передати колезі, завантажте .json."],
"Размер и кадры":["Size & frames","Розмір і кадри"],"Файлы":["Files","Файли"],"Выгрузка":["Output","Вивантаження"],"Имя файлов":["File name","Ім’я файлів"],"Версия Spine":["Spine version","Версія Spine"],
"Сглаживание (выкл. — чёткий пиксель-арт)":["Smoothing (off for crisp pixel art)","Згладжування (вимк. — чіткий піксель-арт)"],

"Закрепить в строке (до 4)":["Pin to the row (up to 4)","Закріпити в рядку (до 4)"],"Ничего не найдено":["Nothing found","Нічого не знайдено"],
"Большая картинка":["Large image","Велике зображення"],"Отмена":["Cancel","Скасувати"],"Spine покадрово: части эффекта — отдельные слоты с кадрами, точно как в превью":["Spine frame by frame: parts of the effect as separate slots with frames, exactly as in the preview","Spine покадрово: частини ефекту — окремі слоти з кадрами, точно як у прев'ю"],"Проверить выгрузку Spine":["Check the Spine export","Перевірити вивантаження Spine"],"Шашка светлая":["Light checker","Шашка світла"],"Шашка тёмная":["Dark checker","Шашка темна"],"По ширине":["Width","По ширині"],"По высоте":["Height","По висоті"],"Отступ контейнера и край":["Container margin and edge","Відступ контейнера і край"],"Слой":["Layer","Шар"],"К основному":["Back to base","До основного"],"Убрать слой":["Remove layer","Прибрати шар"],"Добавить":["Add","Додати"],"в мои эффекты":["to my effects","до моїх ефектів"],"Посмотреть":["Preview","Переглянути"],"без сохранения":["without saving","без збереження"],"Анимации файла":["File animations","Анімації файлу"],"Слоты файла":["File slots","Слоти файлу"],"Встроенные":["Built-in","Вбудовані"],"Создать":["Create","Створити"],"Сохранить":["Save","Зберегти"],"Удалить":["Delete","Видалити"],"★ Избранное":["★ Favourites","★ Обране"],"Плотная упаковка листа (обрезать пустоту вокруг кадров)":["Tight sheet packing (trim empty space around frames)","Щільне пакування аркуша (обрізати порожнечу навколо кадрів)"],"Вписать":["Fit","Вписати"],"Вписать в окно":["Fit to window","Вписати у вікно"],"Увеличить ( + )":["Zoom in ( + )","Збільшити ( + )"],"Уменьшить ( − )":["Zoom out ( − )","Зменшити ( − )"],"На весь экран ( F )":["Full screen ( F )","На весь екран ( F )"],"Исходный вид и центр ( 0 или двойной клик )":["Reset view ( 0 or double click )","Початковий вигляд ( 0 або подвійний клік )"],"Готовые значения":["Presets","Готові значення"],"Уменьшить":["Downscale","Зменшити"],"Как есть":["Keep","Як є"],"медленнее":["slower","повільніше"],"Плиткой":["Grid","Плиткою"],"Списком":["List","Списком"],"Оставить как есть":["Keep as is","Залишити як є"],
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
"Прозрачность панелей":["Panel transparency","Прозорість панелей"],"Звуки в туре":["Tour sounds","Звуки в турі"],"Вкл":["On","Увімк"],"Выкл":["Off","Вимк"],
"Пропустить":["Skip","Пропустити"],"Начать тур":["Start the tour","Почати тур"],"Показать тур заново":["Replay the tour","Показати тур знову"],"Готово":["Done","Готово"],
"Больше не показывать":["Don’t show again","Більше не показувати"],"Назад":["Back","Назад"],"Далее":["Next","Далі"],
"Всё сохраняется само":["Everything saves itself","Усе зберігається саме"],
"Оформление, избранное, категории и ваши пресеты запоминаются в этом браузере. Откроете сайт снова — всё будет на месте.":["Appearance, favourites, categories and your presets are remembered in this browser. Open the site again and it is all still there.","Оформлення, обране, категорії та ваші пресети запам’ятовуються в цьому браузері. Відкриєте сайт знову — усе буде на місці."],
"Между устройствами настройки пока не переносятся — для этого в «Оформлении» есть файл настроек.":["Settings do not sync between devices yet — use the settings file in Appearance for that.","Між пристроями налаштування поки не переносяться — для цього в «Оформленні» є файл налаштувань."],
"Мои настройки":["My settings","Мої налаштування"],"Скачать файл":["Download file","Завантажити файл"],"Загрузить файл":["Load file","Відкрити файл"],
"Библиотека эффектов":["Effect library","Бібліотека ефектів"],"Наведите на карточку — эффект оживёт, клик откроет его на сцене. Сверху поиск, избранное ★ и свои категории через «+».":["Hover a card to see it move, click to open it on the stage. Search, favourites ★ and your own categories via “+” are on top.","Наведіть на картку — ефект оживе, клік відкриє його на сцені. Угорі пошук, обране ★ і свої категорії через «+»."],
"Свои эффекты":["Your own effects","Власні ефекти"],"Эта кнопка загружает экспорт Spine (.zip с json и папкой images) или файл пресета.":["This button loads a Spine export (.zip with json and an images folder) or a preset file.","Ця кнопка завантажує експорт Spine (.zip з json і текою images) або файл пресету."],
"Своя картинка":["Your own image","Власне зображення"],"Загрузите PNG с прозрачностью или просто перетащите в окно — эффект пойдёт по форме рисунка.":["Upload a transparent PNG or just drop it into the window — the effect follows its shape.","Завантажте PNG з прозорістю або просто перетягніть у вікно — ефект піде за формою малюнка."],
"Плеер":["Playback","Плеєр"],"Пробел — пауза, стрелки — по кадрам, R — в начало. Скорость и шкала времени здесь же.":["Space pauses, arrows step frames, R restarts. Speed and the timeline are here too.","Пробіл — пауза, стрілки — по кадрах, R — на початок. Швидкість і шкала часу тут само."],
"Тяните название параметра влево-вправо, чтобы менять значение. Двойной клик по названию — вернуть как было. Ctrl+Z (⌘Z) отменяет изменение, Ctrl+Shift+Z возвращает.":["Drag a setting’s name left or right to change it. Double-click the name to reset it. Ctrl+Z (⌘Z) undoes a change, Ctrl+Shift+Z redoes it.","Тягніть назву параметра вліво-вправо, щоб змінити значення. Подвійний клік по назві — повернути як було. Ctrl+Z (⌘Z) скасовує зміну, Ctrl+Shift+Z повертає."],
"Сохраните удачные настройки под именем или скачайте файлом, чтобы передать коллеге.":["Save good settings under a name, or download them as a file to share.","Збережіть вдалі налаштування під іменем або завантажте файлом, щоб передати колезі."],
"Спрайт-лист, Spine или сырые данные частиц — готовые файлы одним архивом.":["Sprite sheet, Spine or raw particle data — ready files in one archive.","Спрайт-лист, Spine або сирі дані частинок — готові файли одним архівом."],
"Интерфейс под себя":["Make it yours","Інтерфейс під себе"],"Кнопка «Оформление» вверху, рядом с музыкой: тема, акцент, размер текста, прозрачность. Тур можно запустить заново оттуда.":["The Appearance button at the top, next to the music: theme, accent, text size, transparency. You can replay the tour from there.","Кнопка «Оформлення» вгорі, поруч із музикою: тема, акцент, розмір тексту, прозорість. Тур можна запустити знову звідти."],"Спрайт-лист":["Sprite sheet","Спрайт-лист"],"Пост-эффекты":["Post effects","Пост-ефекти"],"CRT: сдвиг цветов":["CRT: colour shift","CRT: зсув кольорів"],"CRT: выгнутый экран":["CRT: curved screen","CRT: вигнутий екран"],"прозрачный фон":["transparent","прозорий фон"],"скоро":["soon","скоро"],"Видео":["Video","Відео"],"Тема, акцент, размер текста, прозрачность и звуки. Тур можно запустить заново отсюда.":["Theme, accent, text size, transparency and sounds. You can replay this tour from here.","Тема, акцент, розмір тексту, прозорість і звуки. Тур можна запустити знову звідси."]
};
Object.assign(D,{"Художнику":["Artist","Художнику"],"Разработчику":["Developer","Розробнику"],"Все":["All","Усі"]});
for(const k in window.EL_WORDS||{})if(!(k in D))D[k]=EL_WORDS[k];
const lang=PR.get().lang,li=lang==="en"?0:lang==="uk"?1:-1,tr=window.tr=s=>li<0||!D[s]?s:D[s][li];
function trNode(n){if(li<0)return;
  if(n.nodeType===3){const t=n.nodeValue.trim();if(t&&D[t])n.nodeValue=n.nodeValue.replace(t,D[t][li]);return}
  if(n.nodeType!==1||n.tagName==="SCRIPT"||n.tagName==="STYLE")return;
  for(const a of ["title","placeholder","aria-label"]){const v=n.getAttribute&&n.getAttribute(a);if(v&&D[v])n.setAttribute(a,D[v][li])}
  n.childNodes.forEach(trNode)}
if(li>=0){trNode(document.body);new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(trNode))).observe(document.body,{childList:true,subtree:true})}
// a new language needs a reload; inside the site the whole page reloads (header too), and a change from another tab waits for the next visit
PR.on.push((p,langChanged,remote)=>{if(!langChanged||remote)return;if(parent!==window)try{parent.postMessage({cvfx:"lang"},location.origin);return}catch(e){}location.reload()});

/* ---------- tiny UI sounds ---------- */
let AC=null;
function sfx(kind){if(!PR.get().snd)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume();
  const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.connect(g);g.connect(AC.destination);
  const S={tap:[760,900,.022,.04,"sine"],pop:[560,260,.045,.06,"sine"],up:[480,860,.06,.05,"sine"],ok:[700,1040,.07,.05,"triangle"]}[kind]||[760,900,.022,.04,"sine"];
  o.type=S[4];o.frequency.setValueAtTime(S[0],t);o.frequency.exponentialRampToValueAtTime(S[1],t+S[2]);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(S[3],t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+S[2]+0.025);o.start(t);o.stop(t+S[2]+0.05)}catch(e){}}
window.cvfxSfx=sfx;
/* ---------- settings / first-run dialog ---------- */
const ACC=[["#ff3d9a","Розовый"],["#2bb8ff","Голубой"],["#b6ff2e","Кислотный зелёный"]];
const hsl2hex=(h,s,l)=>{h=((h%360)+360)%360;s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,"0")};return"#"+f(0)+f(8)+f(4)};
const hex2hsl=x=>{const n=parseInt(x.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,l=(mx+mn)/2;let h=0;if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[(h+360)%360,d?d/(1-Math.abs(2*l-1))*100:0,l*100]};
const dlg=document.createElement("dialog");dlg.id="prefs";dlg.setAttribute("aria-labelledby","pfT");document.body.appendChild(dlg);
function seg(key,opts){const d=document.createElement("div");d.className="seg";d.setAttribute("role","group");opts.forEach(([v,l])=>{const b=document.createElement("button");b.type="button";b.textContent=tr(l);b.setAttribute("aria-pressed",PR.get()[key]===v);b.onclick=()=>{PR.set({[key]:v});[...d.children].forEach(c=>c.setAttribute("aria-pressed",c===b))};d.appendChild(b)});return d}
function row(label,el,val){const r=document.createElement("div");r.className="pf-row";const l=document.createElement("span");l.className="l";l.textContent=tr(label);if(val){val.className="pf-val";l.appendChild(val)}r.append(l,el);return r}
function openPrefs(first,right){
  const p=PR.get();dlg.innerHTML="";dlg.className=first?"first":"pop";dlg.style.setProperty("--pr",(right||8)+"px");const f=document.createElement("form");f.method="dialog";dlg.appendChild(f);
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
  body.appendChild(row("Звуки в туре",seg("snd",[[1,"Вкл"],[0,"Выкл"]])));
  if(!first){const io=document.createElement("div");io.className="seg";const mk=(t,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=tr(t);b.onclick=fn;io.appendChild(b);return b};
    const KEYS=["cvfx.prefs.v1","cvfx.fav.v1","cvfx.tabs.v1","cvfx.tl.v1","cvfx.view.v1","cvfx.presets.v1","cvfx.layout.v1","cvfx.music.v1","cvfx.names.v1","cvfx.spout.v1","cvfx.fxlib.v1","cvfx.refs.v1","cvfx.sfx.v1","cvfx.tray.fxlib","cvfx.tray.refs","cvfx.tray.sfx","cvfx.bg.v1"];
    // values that are not JSON (the gallery view is a bare word) travel as text in "raw"
    mk("Скачать файл",()=>{const o={type:"cvfx-settings",version:1,data:{},raw:{}};KEYS.forEach(k=>{let v=null;try{v=localStorage.getItem(k)}catch(e){}if(v==null)return;try{o.data[k]=JSON.parse(v)}catch(e){o.raw[k]=v}});
      const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(o,null,2)],{type:"application/json"}));a.download="customvfx-settings.json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)});
    const fi=document.createElement("input");fi.type="file";fi.accept=".json,application/json";fi.hidden=true;io.appendChild(fi);mk("Загрузить файл",()=>fi.click());
    // a file that is not ours, or a browser that runs out of room halfway, leaves the old settings as they were
    fi.onchange=async()=>{const f0=fi.files[0];fi.value="";if(!f0)return;const say=t=>{if(typeof toast==="function")toast(t,1)};let o;try{o=JSON.parse(await f0.text())}catch(e){o=null}
      if(!o||o.type!=="cvfx-settings"||!o.data||typeof o.data!=="object")return say("Это не файл настроек CustomVFX");
      const old={};KEYS.forEach(k=>{try{old[k]=localStorage.getItem(k)}catch(e){old[k]=null}});
      try{KEYS.forEach(k=>{if(k in o.data)localStorage.setItem(k,JSON.stringify(o.data[k]));else if(o.raw&&typeof o.raw[k]==="string")localStorage.setItem(k,o.raw[k])})}
      catch(e){KEYS.forEach(k=>{try{localStorage.removeItem(k)}catch(e2){}});KEYS.forEach(k=>{try{if(old[k]!=null)localStorage.setItem(k,old[k])}catch(e2){}});return say("Браузер не дал сохранить настройки: не хватило места. Старые настройки остались")}
      location.reload()};
    body.appendChild(row("Мои настройки",io))}
  const foot=document.createElement("div");foot.className="pf-foot";const btn=(t,cls,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=tr(t);if(cls)b.className=cls;b.onclick=fn;foot.appendChild(b);return b};
  if(first){btn("Пропустить","grow",()=>{PR.set({setup:1,tour:1});dlg.close()});btn("Начать тур","pri",()=>{PR.set({setup:1});dlg.close();sfx("up");startTour()})}
  else{btn("Показать тур заново","sec grow",()=>{dlg.close();if(parent!==window)parent.postMessage({cvfx:"tour"},location.origin);startTour()});btn("Готово","pri",()=>dlg.close())}
  f.appendChild(foot);dlg.oncancel=()=>{if(first)PR.set({setup:1,tour:1})};if(dlg.open)dlg.close();first?dlg.showModal():dlg.show()}
addEventListener("pointerdown",e=>{if(dlg.open&&dlg.className==="pop"&&!dlg.contains(e.target)&&!e.target.closest("#prefsBtn"))dlg.close()},true);
addEventListener("keydown",e=>{if(e.key==="Escape"&&dlg.open&&dlg.className==="pop")dlg.close()});
if(parent!==window)document.documentElement.classList.add("embedded");
$i("prefsBtn").onclick=()=>dlg.open?dlg.close():openPrefs(false,Math.max(8,innerWidth-$i("prefsBtn").getBoundingClientRect().right));
function endOverlay(){
  if(document.documentElement.classList.contains("prefs-only")){
    document.documentElement.classList.remove("prefs-only");
    parent.postMessage({cvfx:"prefsClosed"},location.origin);
  }
}
dlg.addEventListener("close",()=>{if(!dlg.open)endOverlay()});
addEventListener("message",e=>{
  if(e.origin!==location.origin||e.source!==parent)return;
  if(e.data?.cvfx==="prefsClose"){if(dlg.className==="pop")dlg.close();endOverlay();return}
  if(e.data?.cvfx!=="prefs")return;
  if(dlg.open&&dlg.className==="pop"){dlg.close();return}
  document.documentElement.classList.toggle("prefs-only",!!e.data.overlay);
  if(dlg.open)dlg.close();
  openPrefs(false,e.data.right);
  dlg.querySelector("button").focus({preventScroll:true});
});

/* ---------- guided tour ---------- */
const STEPS=[
  {sel:null,t:"Всё сохраняется само",d:"Оформление, избранное, категории и ваши пресеты запоминаются в этом браузере. Откроете сайт снова — всё будет на месте.",note:"Между устройствами настройки пока не переносятся — для этого в «Оформлении» есть файл настроек."},
  {sel:"#lib",tab:"lib",t:"Библиотека эффектов",d:"Наведите на карточку — эффект оживёт, клик откроет его на сцене. Сверху поиск, избранное ★ и свои категории через «+»."},
  {sel:".addfx",tab:"lib",t:"Свои эффекты",d:"Эта кнопка загружает экспорт Spine (.zip с json и папкой images) или файл пресета."},
  {sel:".file",t:"Своя картинка",d:"Загрузите PNG с прозрачностью или просто перетащите в окно — эффект пойдёт по форме рисунка."},
  {sel:".bar",t:"Плеер",d:"Пробел — пауза, стрелки — по кадрам, R — в начало. Скорость и шкала времени здесь же."},
  {sel:"#ctrls",tab:"set",t:"Настройки",d:"Тяните название параметра влево-вправо, чтобы менять значение. Двойной клик по названию — вернуть как было. Ctrl+Z (⌘Z) отменяет изменение, Ctrl+Shift+Z возвращает."},
  {sel:"#preBox",tab:"set",t:"Мои пресеты",d:"Сохраните удачные настройки под именем или скачайте файлом, чтобы передать коллеге."},
  {sel:".tabs",tab:"exp",t:"Экспорт",d:"Спрайт-лист, Spine или сырые данные частиц — готовые файлы одним архивом."},
  {sel:parent!==window?null:"#prefsBtn",t:"Интерфейс под себя",d:parent!==window?"Кнопка «Оформление» вверху, рядом с музыкой: тема, акцент, размер текста, прозрачность. Тур можно запустить заново оттуда.":"Тема, акцент, размер текста, прозрачность и звуки. Тур можно запустить заново отсюда."}];
let hole=null,card=null,ti=0;
function endTour(never){if(hole){hole.remove();card.remove();hole=card=null}removeEventListener("resize",place);removeEventListener("keydown",tourKey,true);PR.set({tour:1});if(!never)sfx("ok")}
// tour keys stay in the tour (the player does not also step); Enter on a tour button presses that button
function tourKey(e){const tg=e.target;if(tg&&tg!==document.body&&!(card&&card.contains(tg))&&(/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)||tg.isContentEditable))return;const onBtn=e.key==="Enter"&&card&&card.contains(document.activeElement)&&document.activeElement.tagName==="BUTTON";if(onBtn)return;
  if(e.key==="Escape"){e.preventDefault();e.stopPropagation();endTour()}else if(e.key==="ArrowRight"||e.key==="Enter"){e.preventDefault();e.stopPropagation();step(1)}else if(e.key==="ArrowLeft"){e.preventDefault();e.stopPropagation();step(-1)}}
// the highlight never touches the screen edge unevenly and never sits under the card
function place(){if(!hole)return;const s=STEPS[ti],el=s.sel&&document.querySelector(s.sel),W=innerWidth,H=innerHeight,g=16,cw=card.offsetWidth,ch=card.offsetHeight;
  if(!el){hole.style.cssText="left:"+W/2+"px;top:"+H/2+"px;width:0;height:0;box-shadow:0 0 0 9999px #000a";card.style.left=Math.max(8,(W-cw)/2)+"px";card.style.top=Math.max(8,(H-ch)/2)+"px";return}
  hole.style.boxShadow="";const r=el.getBoundingClientRect(),pad=Math.max(0,Math.min(8,r.left,r.top,W-r.right,H-r.bottom));
  let x=Math.max(0,r.left)-pad,y=Math.max(0,r.top)-pad,x1=Math.min(W,r.right)+pad,y1=Math.min(H,r.bottom)+pad;x=Math.max(0,x);y=Math.max(0,y);x1=Math.min(W,x1);y1=Math.min(H,y1);
  let cx,cy;const narrow=W<700;
  if(!narrow&&W-x1>=cw+g+8){cx=x1+g;cy=y+Math.min((y1-y)/2-ch/2,Math.max(0,y1-y-ch))}
  else if(!narrow&&x>=cw+g+8){cx=x-cw-g;cy=y+Math.min((y1-y)/2-ch/2,Math.max(0,y1-y-ch))}
  else{cx=(x+x1)/2-cw/2;if(y-g-ch>=8)cy=y-g-ch;else if(H-y1-g-ch>=8)cy=y1+g;
    else if((y+y1)/2>H/2){cy=8;y=Math.max(y,cy+ch+g)}else{cy=H-ch-8;y1=Math.min(y1,cy-g)}}
  cx=Math.max(8,Math.min(W-cw-8,cx));cy=Math.max(8,Math.min(H-ch-8,cy));
  hole.style.left=x+"px";hole.style.top=y+"px";hole.style.width=Math.max(0,x1-x)+"px";hole.style.height=Math.max(0,y1-y)+"px";card.style.left=cx+"px";card.style.top=cy+"px"}
function step(d){ti+=d;if(ti<0)ti=0;if(ti>=STEPS.length)return endTour();const s=STEPS[ti];
  if(s.tab&&typeof setTab==="function"&&(mob()||s.tab!=="lib"))setTab(s.tab);if(!mob()&&s.tab==="lib")$i("app").classList.remove("nolib");
  const el=s.sel&&document.querySelector(s.sel);if(el&&el.scrollIntoView)el.scrollIntoView({block:"nearest"});
  // keep the target clear of the sticky toolbar above it
  if(el){const tl=document.querySelector(".tools");if(tl&&!tl.contains(el)&&tl.offsetParent){let sc=el.parentElement;while(sc&&sc!==document.body&&!(/(auto|scroll)/.test(getComputedStyle(sc).overflowY)&&sc.scrollHeight>sc.clientHeight+1))sc=sc.parentElement;const d=tl.getBoundingClientRect().bottom+6-el.getBoundingClientRect().top,same=sc&&sc.contains(tl);if(same&&d>0){if(sc===document.body||!sc)scrollBy(0,-d);else sc.scrollTop-=d}}}
  card.innerHTML="<div class='tour-dots'></div><h3></h3><p></p><p class='tour-n'></p><div class='tour-b'></div><button class='tour-x'></button>";STEPS.forEach((_,i)=>{const dd=document.createElement("i");if(i===ti)dd.className="on";card.firstChild.appendChild(dd)});
  card.children[1].textContent=tr(s.t);card.children[2].textContent=tr(s.d);card.children[3].textContent=s.note?tr(s.note):"";card.children[3].hidden=!s.note;
  const bb=card.children[4],btn=(t,cls,fn)=>{const b=document.createElement("button");b.textContent=tr(t);b.className=cls;b.onclick=fn;bb.appendChild(b);return b};
  if(ti>0)btn("Назад","sec",()=>{sfx("tap");step(-1)});const nx=btn(ti===STEPS.length-1?"Готово":"Далее","pri",()=>{sfx("pop");step(1)});
  card.children[5].textContent=tr("Больше не показывать");card.children[5].onclick=()=>endTour(true);
  card.style.animation="none";void card.offsetWidth;card.style.animation="";requestAnimationFrame(()=>{place();nx.focus({preventScroll:true});setTimeout(place,360)})}
function startTour(){if(hole)return;hole=document.createElement("div");hole.id="tourHole";card=document.createElement("div");card.id="tourCard";card.setAttribute("role","dialog");card.setAttribute("aria-live","polite");document.body.append(hole,card);
  addEventListener("resize",place);addEventListener("keydown",tourKey,true);ti=0;step(0)}
window.cvfxTour=startTour;
// the page is ready: drop the loader here and tell the site shell
const ld=$i("loader");if(ld){ld.classList.add("out");setTimeout(()=>ld.remove(),450)}
try{if(parent!==window)parent.postMessage({cvfx:"ready"},location.origin)}catch(e){}
// The library borrows the hidden editor iframe for exports. Start onboarding
// only after the editor tab itself has been visible for the whole delay.
if(!PR.get().setup){
  const host=window.frameElement;
  let timer;
  const watch=new MutationObserver(scheduleWelcome);
  function scheduleWelcome(){
    clearTimeout(timer);
    if(host?.hidden){
      if(dlg.open&&dlg.classList.contains("first"))dlg.close();
      return;
    }
    timer=setTimeout(()=>{
      if(PR.get().setup){watch.disconnect();return}
      if(!host?.hidden&&!dlg.open&&!document.documentElement.classList.contains("library-export"))openPrefs(true);
    },650);
  }
  if(host)watch.observe(host,{attributes:true,attributeFilter:["hidden"]});
  scheduleWelcome();
}
})();

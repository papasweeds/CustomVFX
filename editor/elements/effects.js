/* Список эффектов страницы. Новый эффект это одна запись здесь, файлы его модели в src и готовый base/<id>.json (собирает tools/base.js).
   shape: настройки, которые меняют рисунок, их считает модель. [ключ, название, от, до, шаг, исходное, что меняется]
   colors: [ключ, название, цвет, какие слоты (по имени), место в палитре от тёмного 0 до светлого 1]
   build(v, need): v значения shape, need загружает модуль из src. heavy: считать в несколько потоков.
   glow: какие слоты это свечение. screen: переход на весь экран. */
(function (G) {
  const flow = { glow: /(^|_)glow_/ };
  const seed = d => ['seed', 'Номер рисунка', 1, 999, 1, d];
  const energy = [['glow', 'Свечение', '#1c4dff', /glow_/, .15], ['edge', 'Кромка', '#3f7dff', /edge_/, .4], ['core', 'Середина', '#ffffff', /core_/, 1]];
  const mk = (need, m, spec, v) => need(m).make(spec, v).json;
  const el = (need, name, v) => { const M = need('el/' + name); return need('el/rig')(name, M, { origin: M.origin || { x: 102.3, y: 60.5 }, params: v }).json };
  const rim = ['rim', 'Толщина каймы', .5, 1.8, .05, 1], burst = [['wide', 'Вытянуть вширь', .7, 1.35, .05, 1], ['tall', 'Вытянуть вверх', .7, 1.35, .05, 1], ['curl', 'Сила завитков', 0, 2, .1, 1], ['melt', 'Быстрота выгорания', .5, 1.8, .1, 1]];
  // у огня одинаковые тона: край со свечением, пламя, жар, середина
  const fire = (id, name, shape, build) => ({ id, name, group: 'Огонь', heavy: 1, threads: 3, img: 'fireglow', glow: /^(glow|halo|rim_halo)_/, shape,
    colors: [['edge', 'Край и свечение', '#ff5a08', /^(rim_)?(glow_|halo_|edge)/, .2], ['tone1', 'Пламя', '#ff9612', /^(rim_)?tone_1/, .5], ['tone2', 'Жар', '#ffce2e', /^(rim_)?tone_2/, .7], ['core', 'Середина', '#fff4b4', /^(rim_)?core/, 1]],
    build: build || ((v, need) => need('fire/forms')[id.slice(5)](v)) });
  G.EFFECTS = [
    { id: 'dust-landing', name: 'Удар о землю', group: 'Дым', heavy: 1,
      colors: [['shade', 'Тень', '#a6a6a6', /shade_/, .3], ['light', 'Свет', '#e6e6e6', /light_/, .85]],
      shape: [['width', 'Разлёт в стороны', .6, 1.5, .05, 1], ['height', 'Высота столбов', .5, 1.6, .05, 1], ['puff', 'Размер клубов', .75, 1.35, .05, 1], ['eat', 'Быстрота таяния', .6, 1.6, .05, 1], ['shade', 'Глубина тени', .3, 1.6, .05, 1], ['crumbs', 'Обрывки в конце', 0, 1, .05, .55], ['chaos', 'Неровность', 0, 1.5, .05, .5], seed(1)],
      build: (v, need) => mk(need, 'fx/cloud', { spec: 'dust_landing' }, v) },
    { id: 'spark-burst', name: 'Взрыв искр', group: 'Искры', colors: energy, glow: flow.glow,
      shape: [['rays', 'Длинных лучей', 4, 16, 1, 9], ['small', 'Коротких лучей', 0, 14, 1, 7], ['length', 'Длина лучей', 25, 80, 1, 46], ['width', 'Толщина', 3, 12, .2, 6.4], ['open', 'Пустота в центре', .05, .6, .05, .3], ['uneven', 'Разная длина', 0, 1.4, .05, 1], ['dots', 'Мелкие искры', 0, 50, 1, 20], ['fall', 'Падение вниз', 0, 6, .2, 1], seed(1)],
      build: (v, need) => mk(need, 'fx/flow', need('fx/spark')(v), {}) },
    { id: 'spark-hit', name: 'Искры в сторону', group: 'Искры', colors: energy, glow: flow.glow,
      shape: [['fan', 'Ширина веера', 30, 200, 2, 96], ['dir', 'Наклон веера', -60, 90, 2, 24], ['rays', 'Длинных лучей', 3, 14, 1, 8], ['small', 'Коротких лучей', 0, 14, 1, 6], ['length', 'Длина лучей', 40, 120, 1, 76], ['width', 'Толщина', 3, 12, .2, 6.4], ['open', 'Отступ от точки удара', .05, .6, .05, .2], ['uneven', 'Разная длина', 0, 1.4, .05, 1], ['dots', 'Мелкие искры', 0, 50, 1, 20], ['fall', 'Падение вниз', 0, 6, .2, 1], seed(3)],
      build: (v, need) => mk(need, 'fx/flow', need('fx/spark')(v), {}) },
    { id: 'energy-nova', name: 'Кольцо энергии', group: 'Энергия', colors: energy, glow: flow.glow,
      shape: [['arms', 'Количество завитков', 3, 9, 1, 5], ['radius', 'Радиус кольца', 28, 64, 1, 45], ['width', 'Толщина', 4, 13, .2, 7.6], ['spin', 'Закрутка', -1.6, 1.6, .1, 1], ['thorns', 'Длина шипов', 0, 1.8, .05, 1], ['squash', 'Наклон круга', .4, 1, .02, .9], seed(2)],
      build: (v, need) => mk(need, 'fx/flow', need('fx/nova')(v), {}) },
    { id: 'energy-slash', name: 'Взмах энергии', group: 'Энергия', colors: energy, glow: flow.glow,
      shape: [['sweep', 'Длина дуги', .45, 1.1, .05, 1], ['radius', 'Радиус', 34, 66, 1, 52], ['thickness', 'Толщина', .5, 1.8, .05, 1], ['breakup', 'Прорези', 0, 2, .1, 1], seed(4)],
      build: ({ sweep, radius, seed, ...v }, need) => mk(need, 'fx/batch2', { kind: 'slash', sweep, radius, seed }, v) },
    { id: 'energy-star', name: 'Вспышка-звезда', group: 'Энергия', colors: energy, glow: flow.glow,
      shape: [['points', 'Количество лучей', 3, 8, 1, 4], ['pointLen', 'Длина лучей', .6, 1.6, .05, 1], ['ring', 'Радиус кольца', .5, 1.7, .05, 1], ['thickness', 'Толщина', .6, 1.7, .05, 1], seed(3)],
      build: ({ points, pointLen, ring, seed, ...v }, need) => mk(need, 'fx/batch2', { kind: 'star', points, pointLen, ring, seed }, v) },
    fire('fire-shot', 'Огненный снаряд', [['tail', 'Длина хвоста', .55, 1.7, .05, 1], ['thick', 'Толщина хвоста', .5, 1.6, .05, 1], ['head', 'Размер головы', .75, 1.35, .05, 1], ['wave', 'Изгиб хвоста', -1.5, 1.5, .1, 0], rim], (v, need) => need('fire/shot')(v)),
    fire('fire-impact', 'Огненный удар', [...burst, rim]),
    fire('fire-puff', 'Огненный клуб', [...burst, ['rise', 'Подъём вверх', 0, 3, .1, 1], rim]),
    fire('fire-wave', 'Огненная волна', [['wide', 'Длина волны', .7, 1.35, .05, 1], ['tall', 'Высота гребней', .65, 1.4, .05, 1], ['curl', 'Наклон гребней', -.5, 2, .1, 1], rim]),
    fire('fire-strip', 'Полоса огня', [['len', 'Длина полосы', .6, 1.6, .1, 1], ['tongue', 'Высота языков', .5, 1.5, .05, 1], ['fat', 'Ширина языков', .75, 1.3, .05, 1], ['sway', 'Колыхание', 0, 3, .1, 1], rim]),
    fire('fire-ring', 'Кольцо огня', [['radius', 'Радиус', .75, 1.3, .05, 1], ['tongues', 'Количество языков', 6, 12, 3, 9], ['tongue', 'Высота языков', .5, 1.4, .05, 1], ['lean', 'Наклон языков', -1.4, 1.6, .1, 1], ['band', 'Толщина обода', .6, 1.6, .05, 1], ['turns', 'Скорость вращения', -3, 3, 1, 1], rim]),
    fire('fire-frame', 'Рамка огня', [['width', 'Ширина рамки', .75, 1.35, .05, 1], ['height', 'Высота рамки', .75, 1.35, .05, 1], ['tongue', 'Высота языков', .5, 1.3, .05, 1], ['band', 'Толщина полосы', .7, 1.6, .05, 1], rim]),
    { id: 'water-ring', name: 'Кольцо воды', group: 'Стихии', heavy: 1,
      colors: [['shade', 'Тень', '#0c5c64', /_shade$/, .1], ['body', 'Вода', '#52b8bd', /_body$/, .5], ['light', 'Блик', '#ffffff', /_light$/, 1]],
      shape: [['force', 'Сила всплеска', .7, 1.4, .05, 1], ['thickness', 'Толщина воды', .7, 1.4, .05, 1], ['aspect', 'Сплющить круг', .5, 1, .05, 1], ['lobes', 'Количество долей', 4, 7, 1, 5], ['holes', 'Количество дыр', 2, 4, 1, 3], ['tension', 'Держится вместе', .7, 1.4, .05, 1], ['hold', 'Задержка разрыва', .7, 1.4, .05, 1], seed(17)],
      build: (v, need) => el(need, 'wring', v) },
    { id: 'lightning-orb', name: 'Шар молний', group: 'Стихии', heavy: 1, img: 'boltglow', glow: /(^glow_|_glow\d)/,
      colors: [['far', 'Дальнее свечение', '#1f46ff', /(^glow_|_glow[345])/, .15], ['near', 'Кромка', '#5a88ff', /_glow[12]/, .45], ['core', 'Разряд', '#ffffff', /_core$/, 1]],
      shape: [['thickness', 'Толщина разряда', .5, 1.5, .05, 1], ['jag', 'Изломанность', .5, 1.5, .05, 1], ['chords', 'Молнии через центр', 0, 2, 1, 1], ['gaps', 'Разрывы круга', .5, 1.5, .05, 1], ['aspect', 'Вытянуть', .6, 1.5, .05, 1], ['loop', 'Живёт по кругу', 0, 1, 1, 0], ['seed', 'Номер рисунка', 1, 99999, 1, 14575]],
      build: (v, need) => el(need, 'orb', v) },
    { id: 'wind-swirl', name: 'Закрутка ветра', group: 'Стихии', heavy: 1,
      colors: [['shade', 'Тень', '#c3c9cb', /_shade$/, .5], ['half', 'Полутень', '#dde0e1', /_half$/, .75], ['body', 'Ветер', '#f2f3f3', /_body$/, 1]],
      shape: [['arms', 'Количество рукавов', 2, 4, 1, 2], ['spin', 'Сила вращения', .5, 1.6, .05, 1], ['burst', 'Разлёт', .7, 1.4, .05, 1], ['thickness', 'Толщина', .6, 1.4, .05, 1], ['puff', 'Клубы на концах', .6, 1.4, .05, 1], ['feather', 'Пряди', 0, 1.5, .1, 1], ['erosion', 'Быстрота таяния', .7, 1.4, .05, 1], ['crumbs', 'Обрывки', 0, 1.5, .1, 1], seed(170)],
      build: (v, need) => el(need, 'wind', v) },
    { id: 'comic-boom', name: 'Комикс BOOM', group: 'Комикс', heavy: 1, glow: /^rim_glow_/,
      text: ['text', 'Слово', 'BOOM!'],
      colors: [['cshade', 'Облако, тень', '#4a6172', /^cloud_shade/, .3], ['clight', 'Облако, свет', '#8fa9bb', /^cloud_light/, .6], ['rim', 'Электрическая кайма', '#22c8ff', /^rim_(edge|glow)/, .5], ['rimcore', 'Кайма, середина', '#ffffff', /^rim_core/, 1], ['ink', 'Звезда, контур', '#5a1d04', /star_ink/, 0], ['edge', 'Звезда, край', '#ff8b12', /star_edge/, .5], ['core', 'Звезда, середина', '#ffc62b', /star_core/, .75], ['letter', 'Буквы', '#4a1a06', /^text_ink/, 0], ['outline', 'Обводка букв', '#fff7dc', /^text_rim/, 1]],
      shape: [['wordWidth', 'Ширина слова', 160, 420, 5, 285], ['star', 'Размер звезды', .7, 1.4, .05, 1], ['cloud', 'Размер облака', .7, 1.4, .05, 1], seed(2)],
      build: (v, need) => mk(need, 'fx/comic2', { kind: 'boom' }, v) },
    { id: 'transition-smoke', name: 'Переход дымом', group: 'Переходы', heavy: 1, screen: 1,
      colors: [['deep', 'Глубокая тень', '#7e879c', /^deep_/, .15], ['shade', 'Тень', '#a3abbd', /^shade_/, .45], ['light', 'Свет', '#eef1f6', /^light_/, .95]],
      shape: [['hold', 'Держать закрытым, кадров', 0, 16, 1, 0], ['puff', 'Размер клубов', .95, 1.25, .05, 1], ['shade', 'Глубина тени', .5, 1.5, .05, 1], ['chaos', 'Неровность', 0, 1, .05, .3], seed(3)],
      // у модели два генератора: исходный рисунок получается, только если номер 3 не передавать; пауза прибавляется в двух местах
      build: ({ seed, hold, ...v }, need) => mk(need, 'fx/screen', { kind: 'smoke' }, { ...v, hold: hold / 2, life: 31 + hold, ...(seed === 3 ? {} : { seed }) }) },
    { id: 'transition-vortex', name: 'Переход вихрем', group: 'Переходы', heavy: 1, screen: 1,
      colors: [['edge', 'Кромка', '#27d9e8', /^edge_/, .5], ['core', 'Заливка', '#ffffff', /^core_/, 1]],
      shape: [['arms', 'Количество рукавов', 6, 14, 1, 9], ['shards', 'Штрихи вдогонку', 0, 60, 2, 30], seed(1)],
      build: (v, need) => mk(need, 'fx/screen', { kind: 'vortex' }, v) },
    { id: 'transition-streaks', name: 'Косые штрихи', group: 'Переходы', heavy: 1, screen: 1,
      colors: [['edge', 'Кромка', '#93a3c4', /^edge_/, .5], ['core', 'Заливка', '#ffffff', /^core_/, 1]],
      shape: [['angle', 'Наклон', -60, 60, 2, -24], ['strokes', 'Количество штрихов', 9, 24, 1, 15], ['bow', 'Выгиб', -30, 30, 1, 13], ['loose', 'Отдельные штрихи', 0, 60, 2, 26], seed(5)],
      build: (v, need) => mk(need, 'fx/screen', { kind: 'streaks' }, v) }
  ];
  /* файлы, которые загружает поток */
  G.SOURCES = ['par', 'fx/mass', 'fx/cloud', 'fx/spark', 'fx/nova', 'fx/flow', 'fx/screen', 'fx/batch2', 'fx/letters', 'fx/merge', 'fx/comic2', 'fx/bangers.json', 'el/rigfield', 'el/relight', 'el/strands', 'el/warp', 'el/rig', 'el/wring', 'el/orb', 'el/wind', 'fire/lobe', 'fire/mass_ref', 'fire/warp', 'fire/smooth', 'fire/line', 'fire/limit', 'fire/brig', 'fire/shot', 'fire/forms', 'fire/shot.json', 'fire/claw.json', 'fire/wave.json', 'fire/ground.json'];
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);

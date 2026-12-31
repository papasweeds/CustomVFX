/* Список эффектов страницы. Новый эффект это одна запись здесь, файлы его модели в src и готовый base/<id>.json (собирает tools/base.js).
   shape: настройки, которые меняют рисунок, их считает модель. [ключ, название, от, до, шаг, исходное, что меняется]
   colors: [ключ, название, цвет, какие слоты (по имени), место в палитре от тёмного 0 до светлого 1]
   fit: если форма выросла, кадр отъезжает, чтобы она в него входила.
   build(v, need): v значения shape, need загружает модуль из src. heavy: считать в несколько потоков.
   round: радиус окружности, если эффект круговой: его можно поставить на квадрат и рамку (bend.js).
   glow: какие слоты это свечение. screen: переход на весь экран. */
(function (G) {
  const flow = { glow: /(^|_)glow_/ };
  const few = ['seed', 'Номер рисунка', 1, 12, 1, 1], wind = [['shade', 'Тень', '#c3c9cb', /_shade$/, .5], ['half', 'Полутень', '#dde0e1', /_half$/, .75], ['body', 'Ветер', '#f2f3f3', /_body$/, 1]];
  const seed = d => ['seed', 'Номер рисунка', 1, 999, 1, d];
  const energy = [['glow', 'Свечение', '#1c4dff', /glow_/, .15], ['edge', 'Кромка', '#3f7dff', /edge_/, .4], ['core', 'Середина', '#ffffff', /core_/, 1]];
  const mk = (need, m, spec, v) => need(m).make(spec, v).json;
  const el = (need, name, v) => { const M = need('el/' + name); return need('el/rig')(name, M, { origin: M.origin || { x: 102.3, y: 60.5 }, params: v }).json };
  const rim = ['rim', 'Толщина каймы', .5, 1.8, .05, 1], burst = [['wide', 'Вытянуть вширь', .7, 1.35, .05, 1], ['tall', 'Вытянуть вверх', .7, 1.35, .05, 1], ['curl', 'Сила завитков', 0, 2, .1, 1], ['melt', 'Быстрота выгорания', .5, 1.8, .1, 1]];
  // у огня одинаковые тона: край со свечением, пламя, жар, середина
  const fire = (id, name, shape, build) => ({ id, name, group: 'Огонь', heavy: 1, threads: 2, linked: 1, rough: /ring|frame/.test(id) ? 2.3 : 1.7, img: 'fireglow', glow: /^(glow|halo|rim_halo)_/, shape,
    colors: [['edge', 'Край и свечение', '#ff5a08', /^(rim_)?(glow_|halo_|edge)/, .2], ['tone1', 'Пламя', '#ff9612', /^(rim_)?tone_1/, .5], ['tone2', 'Жар', '#ffce2e', /^(rim_)?tone_2/, .7], ['core', 'Середина', '#fff4b4', /^(rim_)?core/, 1]],
    build: build || ((v, need) => need('fire/forms')[id.slice(5)](v)) });
  // новые огни: у каждого свой модуль; спираль и разрез считаются рисунок за рисунком, поэтому делятся на все ядра
  const fire2 = (id, name, shape, o) => ({ ...fire(id, name, shape, (v, need) => need('fire/' + id.slice(5))(v)), ...o });
  const melt = burst[3], curl = burst[2], own = { threads: 0, linked: 0 };
  // эффекты партий 12–14
  const more = (m, kind) => (v, need) => { const j = need('fx2/' + m).make({ kind }, v).json, ev = EVENTS[kind]; if (ev) { j.events = { covered: {}, open: {} }; j.animations.play.events = [{ time: ev[0], name: 'covered' }, { time: ev[1], name: 'open' }] } return j };
  const EVENTS = { spiral: [.5417, .75], flash: [.2083, .4167], crescents: [.3333, .4583] };
  const energy2 = [['glow', 'Свечение', '#1c45ff', /_glow_/, .15], ['edge', 'Кромка', '#3d6bff', /_edge_/, .4], ['core', 'Середина', '#ffffff', /_core_/, 1]];
  const smoke = [['shade', 'Тень', '#a6a6a6', /_shade_/, .3], ['light', 'Свет', '#e6e6e6', /_light_/, .85]];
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
    fire2('fire-dash', 'Огненный рывок', [['len', 'Длина', .7, 1.4, .05, 1], ['thick', 'Толщина', .7, 1.4, .05, 1], ['bend', 'Изгиб пути', -1.4, 1.4, .1, 0], curl, melt, rim], { rough: 1.9 }),
    fire2('fire-bowl', 'Огненная чаша', [['wide', 'Ширина чаши', .7, 1.4, .05, 1], ['tall', 'Высота языков', .7, 1.4, .05, 1], ['open', 'Раскрыть края', -1, 1.5, .1, 0], ['lean', 'Наклон вбок', -1.5, 1.5, .1, 0], curl, melt, rim], { rough: 1.9 }),
    fire2('fire-jet', 'Огненная струя', [['len', 'Длина струи', .8, 1.4, .05, 1], ['tall', 'Высота волн', .7, 1.4, .05, 1], ['lean', 'Подъём струи', -1.5, 1.5, .1, 0], ['bend', 'Изгиб', -1.5, 1.5, .1, 0], curl, melt, rim], { rough: 2.1 }),
    fire2('fire-spiral', 'Огненная спираль', [['band', 'Толщина завитков', .6, 1.4, .05, 1], ['rose', 'Размер розетки', .75, 1.15, .05, 1], ['spin', 'Вращение розетки', .2, 1.8, .1, 1], ['arcs', 'Светлые серпы', 0, 1.6, .1, 1], ['far', 'Отлёт серпов', .85, 1.3, .05, 1], rim], { ...own, glow: /^(crescent_)?(glow|halo)_/, rough: 1.8,
      colors: [['edge', 'Край и свечение', '#ff5a08', /^(glow_|halo_|edge)/, .2], ['tone1', 'Пламя', '#ff9612', /^tone_1/, .5], ['tone2', 'Жар', '#ffce2e', /^tone_2/, .7], ['core', 'Середина', '#fff4b4', /^core/, 1], ['arc', 'Серпы', '#ffd27a', /^crescent_/, .85]] }),
    fire2('fire-slash', 'Огненный разрез', [['radius', 'Радиус окружности, px', 300, 1100, 10, 500], ['thick', 'Толщина пламени', .6, 1.5, .05, 1], ['tail', 'Длина следа', .6, 1.4, .05, 1], ['smear', 'Смаз движения', 0, 1.6, .1, 1], rim], { ...own, fit: 1, build: (v, need) => need('fire/slash')({ ...v, radius: v.radius / 500 }), glow: /^(glow|halo|smear|streak)_/, rough: 1.8,
      colors: [['edge', 'Край и свечение', '#e0220a', /^(glow_|halo_|smear_|edge|streak_wide)/, .2], ['tone1', 'Пламя', '#ff5a0e', /^tone_1/, .5], ['tone2', 'Жар', '#ffc42e', /^(tone_2|streak_[abc])/, .7], ['core', 'Середина', '#fff2a4', /^core/, 1]] }),
    fire2('fire-burst', 'Круговая вспышка', [['len', 'Размах вспышки', .6, 1.15, .05, 1], ['band', 'Толщина языков', .7, 1.4, .05, 1], ['bite', 'Вырезы воздухом', 0, 1.6, .1, 1], ['melt', 'Быстрота выгорания', .8, 1.5, .05, 1], ['disc', 'Шар в центре', .6, 1.4, .05, 1], ['smoke', 'Клубы в конце', 0, 1.4, .1, 1], ['bolt', 'Молнии', 0, 1.6, .1, 1], rim], { ...own, glow: /(^glow_|_glow)/, rough: 1.8,
      colors: [['edge', 'Край и свечение', '#ff5a08', /^(glow_|edge|smoke_edge|arm_glow|disc_glow)/, .2], ['tone1', 'Пламя', '#ff9612', /^(tone_1|smoke_tone_1|disc_swirl)/, .5], ['tone2', 'Жар', '#ffce2e', /^(tone_2|smoke_tone_2|disc_body|spark_)/, .7], ['core', 'Середина', '#fff4b4', /^(core|disc_core)/, 1], ['bolt', 'Свет молний', '#3a62ff', /^lightning.*glow/, .15], ['boltcore', 'Молнии', '#ffffff', /^lightning(_\d+)?$/, 1]] }),
    fire2('fire-vortex', 'Огненный вихрь, чаша', [['spin', 'Скорость вращения', .5, 1.6, .05, 1], ['depth', 'Глубина чаши', .7, 1.35, .05, 1]], { ...own, rough: 1.8,
      colors: [['edge', 'Край и свечение', '#f03e08', /^(glow_|halo_|edge)/, .2], ['tone1', 'Пламя', '#ff8a12', /^tone_1/, .5], ['tone2', 'Жар', '#ffce3a', /^tone_2/, .7], ['core', 'Середина', '#fff2ae', /^core/, 1], ['light', 'Светлые штрихи', '#fff6d8', /^light_/, 1]] }),
    fire2('fire-pillar', 'Огненный столб', [['tall', 'Высота столба', .7, 1.4, .05, 1], ['wide', 'Ширина столба', .7, 1.5, .05, 1], ['sway', 'Колыхание', 0, 2, .1, 1], ['foot', 'Ширина у земли', .5, 1.7, .05, 1], ['dust', 'Клубы у земли', 0, 1.4, .1, 1], ['bolt', 'Молнии', 0, 1.6, .1, 1]], { ...own, glow: /(^glow_|_glow)/, rough: 2,
      colors: [['edge', 'Край и свечение', '#ff5a08', /^(glow_|edge|smoke_edge|column_glow|ground_glow|streak_)/, .2], ['tone1', 'Пламя', '#ff9612', /^(tone_1|smoke_tone_1|smoke_light)/, .5], ['tone2', 'Жар', '#ffce2e', /^(tone_2|smoke_tone_2|ember_)/, .7], ['core', 'Середина', '#fff4b4', /^(core|smoke_core)/, 1], ['bolt', 'Свет молний', '#4470ff', /^(thread|ring).*glow/, .15], ['boltcore', 'Молнии', '#f2f6ff', /^(thread|ring|ring_\d+)$/, 1]] }),
    fire2('fire-camp', 'Костёр', [['wide', 'Ширина пламени', .7, 1.4, .05, 1], ['tall', 'Высота пламени', .7, 1.4, .05, 1], ['foot', 'Ширина у земли', .6, 1.4, .05, 1], ['lean', 'Наклон ветром', -1.5, 1.5, .1, 0], curl, rim], { threads: 1, rough: 1.9 }),
    { id: 'water-ring', name: 'Кольцо воды', group: 'Стихии', heavy: 1, threads: 2,
      colors: [['shade', 'Тень', '#0c5c64', /_shade$/, .1], ['body', 'Вода', '#52b8bd', /_body$/, .5], ['light', 'Блик', '#ffffff', /_light$/, 1]],
      shape: [['force', 'Сила всплеска', .7, 1.4, .05, 1], ['thickness', 'Толщина воды', .7, 1.4, .05, 1], ['aspect', 'Сплющить круг', .5, 1, .05, 1], ['lobes', 'Количество долей', 4, 7, 1, 5], ['holes', 'Количество дыр', 2, 4, 1, 3], ['tension', 'Держится вместе', .7, 1.4, .05, 1], ['hold', 'Задержка разрыва', .7, 1.4, .05, 1], seed(17)],
      build: (v, need) => el(need, 'wring', v) },
    { id: 'lightning-orb', name: 'Шар молний', group: 'Стихии', heavy: 1, threads: 1, img: 'boltglow', glow: /(^glow_|_glow\d)/,
      colors: [['far', 'Дальнее свечение', '#1f46ff', /(^glow_|_glow[345])/, .15], ['near', 'Кромка', '#5a88ff', /_glow[12]/, .45], ['core', 'Разряд', '#ffffff', /_core$/, 1]],
      shape: [['thickness', 'Толщина разряда', .5, 1.5, .05, 1], ['jag', 'Изломанность', .5, 1.5, .05, 1], ['chords', 'Молнии через центр', 0, 2, 1, 1], ['gaps', 'Разрывы круга', .5, 1.5, .05, 1], ['aspect', 'Вытянуть', .6, 1.5, .05, 1], ['loop', 'Живёт по кругу', 0, 1, 1, 0], ['seed', 'Номер рисунка', 1, 99999, 1, 14575]],
      build: (v, need) => el(need, 'orb', v) },
    { id: 'wind-swirl', name: 'Закрутка ветра', group: 'Стихии', heavy: 1, threads: 2,
      colors: wind,
      shape: [['arms', 'Количество рукавов', 2, 4, 1, 2], ['spin', 'Сила вращения', .5, 1.6, .05, 1], ['burst', 'Разлёт', .7, 1.4, .05, 1], ['thickness', 'Толщина', .6, 1.4, .05, 1], ['puff', 'Клубы на концах', .6, 1.4, .05, 1], ['feather', 'Пряди', 0, 1.5, .1, 1], ['erosion', 'Быстрота таяния', .7, 1.4, .05, 1], ['crumbs', 'Обрывки', 0, 1.5, .1, 1], seed(170)],
      build: (v, need) => el(need, 'wind', v) },
    { id: 'water-crown', name: 'Всплеск-корона', group: 'Стихии', heavy: 1, threads: 2,
      colors: [['shade', 'Тень', '#0c5c64', /_shade$/, .1], ['body', 'Вода', '#52b8bd', /^(?!ripple).*_body$/, .5], ['light', 'Блик', '#ffffff', /_light$/, 1], ['ripple', 'Кольцо на воде', '#ffffff', /^ripple_/, .95]],
      shape: [['height', 'Высота всплеска', .7, 1.3, .05, 1], ['spread', 'Разлёт в стороны', .8, 1.25, .05, 1], ['arms', 'Количество струй', 3, 5, 1, 3], ['holes', 'Количество дыр', 1, 3, 1, 3], ['ripple', 'Кольцо на воде', .6, 1.4, .05, 1], few],
      build: (v, need) => el(need, 'crown', v) },
    { id: 'water-fall', name: 'Водопад', group: 'Стихии', heavy: 1, threads: 2,
      colors: [['shade', 'Тень', '#166e9e', /_shade$/, .1], ['body', 'Вода', '#1c9ac2', /_body$/, .5], ['light', 'Пена', '#ffffff', /_light$/, 1]],
      shape: [['length', 'Высота', .75, 1.2, .05, 1], ['width', 'Ширина', .6, 1.4, .05, 1], ['bend', 'Изгиб потока', 0, 1.3, .05, 1], ['bands', 'Полос пены', 1, 3, 1, 2], ['foam', 'Количество пены', .6, 1.4, .05, 1], few],
      build: (v, need) => el(need, 'fall', v) },
    { id: 'lightning-spiral', name: 'Спираль молнии', group: 'Стихии', heavy: 1, img: 'boltglow', glow: /(^glow_|_glow\d)/,
      colors: [['far', 'Дальнее свечение', '#1f46ff', /(^glow_|_glow[345])/, .15], ['near', 'Кромка', '#5a88ff', /_glow[12]/, .45], ['core', 'Разряд', '#ffffff', /_core$/, 1]],
      shape: [['turns', 'Количество витков', 1.7, 3, .05, 2.25], ['thickness', 'Толщина разряда', .7, 1.4, .05, 1], ['jag', 'Изломанность', .4, 1.4, .05, 1], ['scraps', 'Обрывки', .5, 1.4, .05, 1], few],
      build: (v, need) => el(need, 'spiral', v) },
    { id: 'wind-crescent', name: 'Серп ветра', group: 'Стихии', heavy: 1, threads: 2, colors: wind,
      shape: [['sweep', 'Длина дуги', .7, 1.2, .05, 1], ['thickness', 'Толщина', .65, 1.35, .05, 1], ['strands', 'Количество прядей', 1, 3, 1, 2], ['aspect', 'Вытянуть', .8, 1.25, .05, 1], ['erosion', 'Быстрота таяния', .7, 1.3, .05, 1], few],
      build: (v, need) => el(need, 'cres', v) },
    { id: 'wind-vortex', name: 'Вихрь ветра', group: 'Стихии', heavy: 1, threads: 2, colors: wind,
      shape: [['turns', 'Сила закрутки', .75, 1.25, .05, 1], ['thickness', 'Толщина', .7, 1.35, .05, 1], ['bites', 'Вырезы воздухом', .7, 1.3, .05, 1], ['erosion', 'Быстрота таяния', .7, 1.3, .05, 1], few],
      build: (v, need) => el(need, 'gale', v) },
    { id: 'wind-wisp', name: 'Струйка ветра', group: 'Стихии', heavy: 1, threads: 2, colors: wind,
      shape: [['height', 'Высота', .7, 1.15, .05, 1], ['waves', 'Количество изгибов', 2, 4, 1, 3], ['amplitude', 'Размах изгибов', .7, 1.3, .05, 1], ['thickness', 'Толщина', .65, 1.35, .05, 1], ['erosion', 'Быстрота таяния', .7, 1.3, .05, 1], few],
      build: (v, need) => el(need, 'wisp', v) },
    { id: 'comic-boom', name: 'Комикс BOOM', group: 'Комикс', heavy: 1, glow: /^rim_glow_/,
      text: ['text', 'Слово', 'BOOM!'],
      colors: [['cshade', 'Облако, тень', '#4a6172', /^cloud_shade/, .3], ['clight', 'Облако, свет', '#8fa9bb', /^cloud_light/, .6], ['rim', 'Электрическая кайма', '#22c8ff', /^rim_(edge|glow)/, .5], ['rimcore', 'Кайма, середина', '#ffffff', /^rim_core/, 1], ['ink', 'Звезда, контур', '#5a1d04', /star_ink/, 0], ['edge', 'Звезда, край', '#ff8b12', /star_edge/, .5], ['core', 'Звезда, середина', '#ffc62b', /star_core/, .75], ['letter', 'Буквы', '#4a1a06', /^text_ink/, 0], ['outline', 'Обводка букв', '#fff7dc', /^text_rim/, 1]],
      shape: [['wordWidth', 'Ширина слова', 160, 420, 5, 285], ['star', 'Размер звезды', .7, 1.4, .05, 1], ['cloud', 'Размер облака', .7, 1.4, .05, 1], seed(2)],
      build: (v, need) => mk(need, 'fx/comic2', { kind: 'boom' }, v) },
    { id: 'transition-smoke', name: 'Переход дымом', group: 'Переходы', heavy: 1, screen: 1, rough: 2.6,
      colors: [['deep', 'Глубокая тень', '#7e879c', /^deep_/, .15], ['shade', 'Тень', '#a3abbd', /^shade_/, .45], ['light', 'Свет', '#eef1f6', /^light_/, .95]],
      shape: [['hold', 'Держать закрытым, кадров', 0, 16, 1, 0], ['puff', 'Размер клубов', .95, 1.25, .05, 1], ['shade', 'Глубина тени', .5, 1.5, .05, 1], ['chaos', 'Неровность', 0, 1, .05, .3], seed(3)],
      // у модели два генератора: исходный рисунок получается, только если номер 3 не передавать; пауза прибавляется в двух местах
      build: ({ seed, hold, ...v }, need) => mk(need, 'fx/screen', { kind: 'smoke' }, { ...v, hold: hold / 2, life: 31 + hold, ...(seed === 3 ? {} : { seed }) }) },
    { id: 'transition-vortex', name: 'Переход вихрем', group: 'Переходы', heavy: 1, screen: 1, rough: 2.6,
      colors: [['edge', 'Кромка', '#27d9e8', /^edge_/, .5], ['core', 'Заливка', '#ffffff', /^core_/, 1]],
      shape: [['arms', 'Количество рукавов', 6, 14, 1, 9], ['shards', 'Штрихи вдогонку', 0, 60, 2, 30], seed(1)],
      build: (v, need) => mk(need, 'fx/screen', { kind: 'vortex' }, v) },
    { id: 'transition-streaks', name: 'Косые штрихи', group: 'Переходы', heavy: 1, screen: 1, rough: 2.6,
      colors: [['edge', 'Кромка', '#93a3c4', /^edge_/, .5], ['core', 'Заливка', '#ffffff', /^core_/, 1]],
      shape: [['angle', 'Наклон', -60, 60, 2, -24], ['strokes', 'Количество штрихов', 9, 24, 1, 15], ['bow', 'Выгиб', -30, 30, 1, 13], ['loose', 'Отдельные штрихи', 0, 60, 2, 26], seed(5)],
      build: (v, need) => mk(need, 'fx/screen', { kind: 'streaks' }, v) },
    { id: 'energy-coil', name: 'Энергия спиралью', group: 'Энергия', glow: flow.glow,
      colors: [['glow', 'Свечение', '#0a7fe0', /_glow_/, .15], ['edge', 'Кромка', '#35c6ff', /^front_edge_/, .4], ['back', 'Кромка сзади', '#1fa4ee', /^back_edge_/, .35], ['core', 'Середина', '#ffffff', /^front_core_/, 1], ['backcore', 'Середина сзади', '#bdf6ff', /^back_core_/, .85]],
      shape: [['turns', 'Витков (половинок)', 4, 10, 1, 7], ['rise', 'Высота', .6, 1.5, .05, 1], ['radius', 'Радиус', .6, 1.6, .05, 1], ['flat', 'Наклон витков', .3, 1.8, .1, 1], ['thickness', 'Толщина', .5, 1.6, .05, 1]],
      build: more('batch9', 'coil') },
    { id: 'energy-ground', name: 'Кольцо по земле', group: 'Энергия', colors: energy2, glow: flow.glow,
      shape: [['radius', 'Радиус', .6, 1.4, .05, 1], ['tilt', 'Наклон круга', .4, 2.6, .1, 1], ['thickness', 'Толщина', .5, 1.7, .05, 1], ['tear', 'Разрывы', 0, 2, .1, 1]],
      build: more('batch9', 'ground') },
    { id: 'energy-wave', name: 'Волна энергии', group: 'Энергия', colors: energy2, glow: flow.glow, threads: 3,
      shape: [['len', 'Длина волны', .6, 1.4, .05, 1], ['waves', 'Высота изгибов', 0, 1.5, .05, 1], ['roll', 'Завиток на конце', 0, 1.3, .05, 1], ['thickness', 'Толщина', .5, 1.7, .05, 1], ['tear', 'Разрывы', 0, 2, .1, 1]],
      build: more('batch10', 'wave') },
    { id: 'energy-flourish', name: 'Завитки энергии', group: 'Энергия', colors: energy2, glow: flow.glow, heavy: 1, threads: 3,
      shape: [['len', 'Длина завитков', .6, 1.3, .05, 1], ['roll', 'Закрутка концов', .3, 1.4, .05, 1], ['rose', 'Размер середины', .5, 1.7, .05, 1], ['thickness', 'Толщина', .6, 1.6, .05, 1]],
      build: more('batch8', 'flourish') },
    { id: 'spark-tristar', name: 'Звезда из трёх лучей', group: 'Искры', glow: flow.glow,
      colors: [['glow', 'Свечение', '#ff4a10', /_glow_/, .15], ['edge', 'Кромка', '#ff8c1c', /_edge_/, .45], ['core', 'Середина', '#fff6cf', /_core_/, 1]],
      shape: [['points', 'Количество лучей', 2, 8, 1, 3], ['len', 'Длина лучей', .6, 1.4, .05, 1], ['ring', 'Радиус кольца', .5, 1.6, .05, 1], ['thickness', 'Толщина', .6, 1.7, .05, 1]],
      build: more('batch11', 'tristar') },
    { id: 'spark-halo', name: 'Вспышка с кольцом', group: 'Искры', glow: /_glow/,
      colors: [['ring', 'Кольцо и искры', '#ffab2c', /^halo_(ring|tick|flash)/, .5], ['haze', 'Дымка', '#6a1c10', /^halo_haze/, .1], ['shard', 'Синие осколки', '#4a86ff', /^halo_(shard|spark)/, .45], ['star', 'Звезда, край', '#ff7a1a', /^burst_(glow|edge)/, .4], ['heart', 'Звезда, середина', '#ffe79a', /^(burst_core|heart)/, .8], ['flare', 'Блик', '#ffffff', /^flare_/, 1], ['bolt', 'Свет молний', '#3d6bff', /^bolts_(glow|edge)/, .3], ['boltcore', 'Молнии', '#ffffff', /^bolts_core/, 1]],
      shape: [['star', 'Лучи звезды', .6, 1.4, .05, 1], ['ring', 'Радиус кольца', .7, 1.35, .05, 1], ['band', 'Толщина кольца', .5, 1.7, .05, 1], ['bolt', 'Молнии', 0, 1.6, .1, 1], ['sparks', 'Количество искр', 0, 1, .1, 1], ['thickness', 'Толщина лучей', .6, 1.6, .05, 1], seed(6)],
      build: more('batch11', 'halo') },
    { id: 'spark-fountain', name: 'Фонтан искр', group: 'Искры', heavy: 1, threads: 3, glow: /_glow/,
      colors: [['glow', 'Свечение', '#1c5dff', /^(jets_glow_|sparks_dash_.*_glow)/, .15], ['edge', 'Кромка струй', '#3aa0ff', /^jets_edge_/, .4], ['core', 'Струи и штрихи', '#ffffff', /^(jets_core_|sparks_dash_\d+_\d+$)/, 1], ['red', 'Красные искры', '#ff5a3c', /^sparks_red_/, .5], ['gold', 'Золотые искры', '#ffc552', /^sparks_gold_/, .75]],
      shape: [['jets', 'Количество струй', 5, 8, 1, 8], ['high', 'Высота', .6, 1.4, .05, 1], ['wide', 'Разлёт в стороны', .5, 1.6, .05, 1], ['thickness', 'Толщина струй', .5, 1.7, .05, 1], ['sparks', 'Количество искр', .1, 1, .1, 1], seed(4)],
      build: more('batch10', 'fountain') },
    { id: 'smoke-puff', name: 'Клуб дыма', group: 'Дым', heavy: 1, colors: smoke,
      shape: [['shade', 'Глубина тени', .4, 1.6, .05, 1], ['gap', 'Разрывы при распаде', .7, 1.5, .05, 1], ['drift', 'Разлёт кусков', 0, 4, .2, 1]],
      build: more('batch10', 'puff') },
    { id: 'smoke-trail', name: 'Дымный след', group: 'Дым', heavy: 1, colors: smoke,
      shape: [['len', 'Длина следа', .7, 1.4, .05, 1], ['puff', 'Размер клубов', .75, 1.3, .05, 1], ['tail', 'Толщина хвоста', .5, 1.6, .05, 1], ['wave', 'Изгиб хвоста', 0, 3, .1, 1], ['eat', 'Быстрота таяния', .7, 1.5, .05, 1], ['shade', 'Глубина тени', .4, 1.5, .05, 1], seed(3)],
      build: more('batch9', 'trail') },
    { id: 'smoke-curl', name: 'Вьющийся дым', group: 'Дым', heavy: 1, threads: 3, colors: smoke,
      shape: [['sway', 'Размах изгибов', .4, 1.5, .05, 1], ['high', 'Высота', .7, 1.3, .05, 1], ['fat', 'Толщина', .6, 1.4, .05, 1], ['shade', 'Глубина тени', .4, 1.6, .05, 1]],
      build: more('batch11', 'curl') },
    { id: 'transition-spiral', name: 'Переход спиралью', group: 'Переходы', screen: 1,
      colors: [['light', 'Заливка', '#4a4a4a', /./, .5]],
      shape: [['arms', 'Количество рукавов', 3, 5, 1, 3], ['spin', 'Вращение', .2, 2, .1, 1], ['strips', 'Полосы по краю', 0, 24, 1, 12], seed(5)],
      build: more('batch9', 'spiral') },
    { id: 'transition-flash', name: 'Переход вспышкой', group: 'Переходы', screen: 1, glow: /^halo$/,
      colors: [['glow', 'Свечение', '#1c3fe0', /^halo$/, .15], ['edge', 'Кромка', '#2c55f5', /_edge$/, .4], ['core', 'Заливка', '#ffffff', /^(disc|ray_\d+|drop_\d+)$/, 1]],
      shape: [['rays', 'Количество лучей', 8, 26, 1, 15], ['drops', 'Капли вдогонку', 0, 20, 1, 9], ['rim', 'Толщина кромки', .2, 2.4, .1, 1], seed(7)],
      build: more('batch10', 'flash') },
    { id: 'transition-crescents', name: 'Переход серпами', group: 'Переходы', heavy: 1, screen: 1, rough: 2.6, colors: energy2.map(c => c[0] === 'edge' ? ['edge', 'Кромка', '#2f63ff', c[3], .4] : c), glow: flow.glow,
      shape: [['fat', 'Ширина серпов', 1, 1.3, .05, 1], ['fork', 'Раздвоение концов', 0, 1.8, .1, 1]],
      build: more('batch11', 'crescents') }
  ];
  // круговые эффекты: радиус линии, по которой они стоят
  const ROUND = {'fire-ring': 285, 'water-ring': 46, 'lightning-orb': 60, 'energy-nova': 140, 'wind-swirl': 55, 'wind-vortex': 60, 'fire-spiral': 430, 'lightning-spiral': 62, 'fire-burst': 420, 'fire-slash': 440, 'spark-halo': 115, 'energy-slash': 140};
  for (const e of G.EFFECTS) if (ROUND[e.id]) e.round = ROUND[e.id];
  /* где у эффекта символ, ячейка или кнопка. frame: полуразмеры рамки, mid: её середина.
     place: kind base значит, что место стоит на земле эффекта; half: половина места в долях большей стороны кадра; dx, dy: сдвиг в долях кадра; most: предел растяжения */
  const PLACE = {
    'fire-frame': { frame: [467, 293], mid: [0, 12] },
    'dust-landing': { kind: 'base', half: .2 }, 'fire-strip': { kind: 'base', half: .4, most: 2 }, 'fire-wave': { kind: 'base' }, 'fire-camp': { kind: 'base' }, 'fire-pillar': { kind: 'base', dy: .1 }, 'fire-bowl': { kind: 'base' }, 'fire-vortex': { kind: 'base' },
    'water-crown': { kind: 'base' }, 'energy-ground': { kind: 'base' }, 'spark-fountain': { kind: 'base' }, 'spark-tristar': { dy: -.15 }
  };
  for (const e of G.EFFECTS) { const q = PLACE[e.id]; if (q) q.frame ? Object.assign(e, q) : e.place = q }
  /* файлы, которые загружает поток */
  G.SOURCES = ['par', 'fx/mass', 'fx/cloud', 'fx/spark', 'fx/nova', 'fx/flow', 'fx/screen', 'fx/batch2', 'fx/letters', 'fx/merge', 'fx/comic2', 'fx/bangers.json', 'fx/cyrillic.json', 'el/keep', 'el/rigfield', 'el/relight', 'el/strands', 'el/warp', 'el/rig', 'el/wring', 'el/orb', 'el/wind', 'el/foot', 'el/crown', 'el/fall', 'el/cres', 'el/gale', 'el/wisp', 'el/spiral', 'fx2/cloud', 'fx2/flow', 'fx2/mass', 'fx2/merge', 'fx2/kit', 'fx2/batch8', 'fx2/batch9', 'fx2/batch10', 'fx2/batch11', 'fire/lobe', 'fire/mass_ref', 'fire/warp', 'fire/smooth', 'fire/line', 'fire/limit', 'fire/brig', 'fire/shot', 'fire/forms', 'fire/kit', 'fire/dash', 'fire/bowl', 'fire/jet', 'fire/spiral', 'fire/slash', 'fire/burst', 'fire/camp', 'fire/pillar', 'fire/holes', 'fire/vortex', 'fire/shot.json', 'fire/claw.json', 'fire/wave.json', 'fire/ground.json'];
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);

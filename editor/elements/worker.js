/* Поток, который считает рисунок. Страница собирает его из этого файла, effects.js и модулей src (см. pool.js). */
Math.hypot = (a, b, c) => c === undefined ? Math.sqrt(a * a + b * b) : Math.sqrt(a * a + b * b + c * c);
const MODS = {}, DONE = {};
function def(name, fn) { MODS[name] = fn }
function load(name) {
  if (DONE[name]) return DONE[name].exports;
  if (!MODS[name]) throw Error('нет модуля ' + name);
  const m = DONE[name] = { exports: {} }, dir = name.includes('/') ? name.slice(0, name.lastIndexOf('/') + 1) : '';
  MODS[name](m, m.exports, r => {
    if (r[0] !== '.') return load(r);
    const p = []; for (const s of (dir + r).split('/')) s === '..' ? p.pop() : s !== '.' && s && p.push(s);
    return load(p.join('/').replace(/\.js$/, ''));
  }, '', '');
  return m.exports;
}
self.onmessage = ({ data: q }) => {
  try {
    const E = EFFECTS.find(e => e.id === q.effect), P = load('par');
    P.start(q.mode === 'all' ? null : q.mode, q.i, q.n, q.data, q.at, q.mode !== 'draft' ? q.fine : q.full ? 3.2 : E.rough, q.full);
    const json = E.build(q.v, load), steps = P.steps(), out = P.out();
    if (q.mode === 'part') postMessage({ part: out });
    else { for (const s of Object.values(json.skins[0].attachments)) for (const a of Object.values(s)) delete a.edges; /* рисунок без шагов всегда считается целиком */ postMessage({ json, exact: q.mode !== 'draft' || !steps }) }
  } catch (e) { postMessage({ error: String(e && e.stack || e) }) }
};

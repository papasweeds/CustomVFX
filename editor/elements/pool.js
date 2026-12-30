/* Потоки: тяжёлый рисунок делится между ядрами, новая правка отменяет старый счёт. */
window.Pool = (() => {
  let url = null, busy = [], idle = [], token = 0;
  const N = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1));
  const text = async p => { const r = await fetch('elements/' + p); if (!r.ok) throw Error(p + ' ' + r.status); return r.text() };
  const boot = () => url = url || (async () => {
    const lib = ['earcut', 'opentype.js'], L = await Promise.all([text('worker.js'), text('effects.js'), text('vendor/earcut.js'), text('vendor/opentype.js'), ...SOURCES.map(s => text('src/' + s + (/\.json$/.test(s) ? '' : '.js')))]);
    const wrap = (n, t) => `def(${JSON.stringify(n)},function(module,exports,require,__dirname,__filename){${/\.json$/.test(n) ? 'module.exports=' : ''}${t}\n});\n`;
    return URL.createObjectURL(new Blob([L[1], '\n', L[0], '\n', wrap(lib[0], L[2]), wrap(lib[1], L[3]), ...SOURCES.map((s, i) => wrap(s, L[4 + i]))], { type: 'text/javascript' }));
  })();
  const ask = (u, m) => new Promise((ok, no) => {
    const w = idle.pop() || new Worker(u); busy.push(w);
    w.onmessage = ({ data }) => { busy = busy.filter(b => b !== w); idle.push(w); data.error ? no(Error(data.error)) : ok(data) };
    w.onerror = e => { busy = busy.filter(b => b !== w); w.terminate(); no(Error(e.message || 'поток остановился')) };
    w.postMessage(m);
  });
  const stop = () => { token++; busy.forEach(w => w.terminate()); busy = [] };
  /* вернёт json скелета или null, если счёт отменён */
  async function run(E, v, step) {
    stop(); const my = token, u = await boot(); if (my !== token) return null;
    const n = E.heavy ? Math.min(N, E.threads || N) : 1, base = { effect: E.id, v };
    if (n === 1) { step(0, 1); const r = await ask(u, { ...base, mode: 'all' }); return my === token ? r.json : null }
    let k = 0; step(0, n + 1); const data = {};
    await Promise.all([...Array(n)].map((_, i) => ask(u, { ...base, mode: 'part', i, n }).then(r => { if (my === token) { Object.assign(data, r.part); step(++k, n + 1) } })));
    if (my !== token) return null;
    const r = await ask(u, { ...base, mode: 'join', i: 0, n, data }); return my === token ? r.json : null;
  }
  return { run, stop };
})();

/* Потоки. Черновик (один или несколько кадров) идёт вне очереди, точный рисунок делится между ядрами, новая правка его отменяет.
   Потоки с черновиком не закрываются, поэтому на движение ползунка всегда есть прогретый. */
window.Pool = (() => {
  let url = null, all = [], queue = [], token = 0;
  const N = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1));
  const text = async p => { const r = await fetch('elements/' + p); if (!r.ok) throw Error(p + ' ' + r.status); return r.text() };
  const boot = () => url = url || (async () => {
    const lib = ['earcut', 'opentype.js'], L = await Promise.all([text('worker.js'), text('effects.js'), text('vendor/earcut.js'), text('vendor/opentype.js'), ...SOURCES.map(s => text('src/' + s + (/\.json$/.test(s) ? '' : '.js')))]);
    const wrap = (n, t) => `def(${JSON.stringify(n)},function(module,exports,require,__dirname,__filename){${/\.json$/.test(n) ? 'module.exports=' : ''}${t}\n});\n`;
    return URL.createObjectURL(new Blob([L[1], '\n', L[0], '\n', wrap(lib[0], L[2]), wrap(lib[1], L[3]), ...SOURCES.map((s, i) => wrap(s, L[4 + i]))], { type: 'text/javascript' }));
  })().catch(e => { url = null; throw e });
  function next(u) {
    while (queue.length) {
      let h = all.find(h => !h.job);
      if (!h) { if (all.length > N) return; h = { w: new Worker(u), job: null }; all.push(h) }
      const job = h.job = queue.shift();
      h.w.onmessage = ({ data }) => { h.job = null; data.error ? job.no(Error(data.error)) : job.ok(data); next(u) };
      h.w.onerror = e => { all = all.filter(q => q !== h); h.w.terminate(); job.no(Error(e.message || 'поток остановился')); next(u) };
      h.w.postMessage(job.m);
    }
  }
  const ask = (u, m, first) => new Promise((ok, no) => { queue[first ? 'unshift' : 'push']({ m, ok, no }); next(u) });
  const stop = () => {
    token++; queue.splice(0).forEach(j => j.ok(null));
    all = all.filter(h => { if (!h.job || h.job.m.mode === 'draft') return true; h.w.terminate(); h.job.ok(null); return false });
  };
  /* рисунки, которые видны в моменты at (секунды), на грубой сетке: {json, exact} или null, если счёт отменён */
  async function draft(E, v, at, first, full) { const my = token, u = await boot(); return my !== token && !first ? null : ask(u, { effect: E.id, v, mode: 'draft', at, full }, first) }
  /* вернёт json точного скелета или null, если счёт отменён */
  async function run(E, v, step) {
    const my = token, u = await boot(); if (my !== token) return null;
    const n = E.heavy ? Math.min(N, E.threads || N) : 1, base = { effect: E.id, v, fine: window.FINE || E.fine || 1.4 };
    if (n === 1) { step(0, 1); const r = await ask(u, { ...base, mode: 'all' }); return my === token && r ? r.json : null }
    let k = 0; step(0, n + 1); const data = {};
    await Promise.all([...Array(n)].map((_, i) => ask(u, { ...base, mode: 'part', i, n }).then(r => { if (my === token && r) { Object.assign(data, r.part); step(++k, n + 1) } })));
    if (my !== token) return null;
    const r = await ask(u, { ...base, mode: 'join', i: 0, n, data }); return my === token && r ? r.json : null;
  }
  return { run, draft, stop, size: N + 1 };
})();

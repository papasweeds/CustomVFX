/* Круговой эффект по форме рамки. Готовый рисунок переносится с окружности на прямоугольник со скруглёнными углами:
   толщина и высота языков остаются прежними, меняется только линия, по которой они стоят. Всё движение записывается
   готовыми точками на корневую кость, поэтому узор бежит по рамке, а не крутит её. */
window.Bend = (() => {
  // w, h: половины сторон в долях радиуса; round: скругление 0..1 от меньшей стороны. При 1, 1, 1 это тождество
  function map(R, w, h, round) {
    const A = R * w, B = R * h, C = Math.min(A, B) * Math.max(.04, round), Q = Math.PI / 2;
    return (x, y) => {
      const r = Math.hypot(x, y); if (r < 1e-6) return [x, y, 0]; const u = r / R, k = u < 1 ? u * u * (3 - 2 * u) : 1;
      const a = Math.max(.02 * r, r + (A - R) * k), b = Math.max(.02 * r, r + (B - R) * k), c = Math.min(a, b, u < 1 ? r + (C - R) * (u < 1 ? k : 1) : C + r - R), cc = Math.max(0, c);
      const sx = x < 0 ? -1 : 1, sy = y < 0 ? -1 : 1, 
        // доли стороны и угла: внутри круга свои у каждого радиуса, снаружи как на самой линии
        q = u < 1, le = q ? b - cc : B - C, la = (q ? cc : C) * Q, lt = q ? a - cc : A - C, L = le + la + lt, s = Math.atan2(Math.abs(y), Math.abs(x)) / Q * L; let X, Y, n;
      if (s < le) { X = a; Y = (b - cc) * (s / le); n = 0 }
      else if (s <= le + la) { n = (s - le) / la * Q; X = a - cc + cc * Math.cos(n); Y = b - cc + cc * Math.sin(n) }
      else { X = (a - cc) * ((L - s) / lt); Y = b; n = Q }
      const from = Math.atan2(y, x), to = Math.atan2(sy * Math.sin(n), sx * Math.cos(n)); let t = to - from; t -= Math.round(t / (2 * Math.PI)) * 2 * Math.PI;
      return [sx * X, sy * Y, t] } }
  // рамка: углы остаются как есть и разъезжаются, тянутся только прямые стороны
  function slice([a, b], w, h) { const lim = v => v < -1 ? -1 : v > 1 ? 1 : v; return (x, y) => [x + lim(x / a) * a * (w - 1), y + lim(y / b) * b * (h - 1), 0] }
  // сетка для большой картинки: сначала край, потом середина
  const N = 6, GRID = (() => { const id = new Map(), P = [], put = (i, j) => { id.set(i + ',' + j, P.length); P.push([i / N, j / N]) }; for (let i = 0; i < N; i++) put(i, 0); for (let j = 0; j < N; j++) put(N, j); for (let i = N; i > 0; i--) put(i, N); for (let j = N; j > 0; j--) put(0, j); const hull = P.length;
    for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) put(i, j); const T = [], q = (i, j) => id.get(i + ',' + j); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) T.push(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j), q(i + 1, j + 1), q(i, j + 1)); return { P, T, hull } })(), QUAD = { P: [[0, 0], [1, 0], [1, 1], [0, 1]], T: [0, 1, 2, 0, 2, 3], hull: 4 };
  const ring = (P, l) => { let s = 0; for (let i = 0; i < l.length; i++) { const a = l[i] * 2, b = l[(i + 1) % l.length] * 2; s += P[a] * P[b + 1] - P[b] * P[a + 1] } return s }, cross = (P, a, b, c) => (P[b * 2] - P[a * 2]) * (P[c * 2 + 1] - P[a * 2 + 1]) - (P[b * 2 + 1] - P[a * 2 + 1]) * (P[c * 2] - P[a * 2]);
  // точки контура идут по порядку, и свободные рёбра есть только на нём; у сеток из строк это не так
  function hulled(m) {
    const n = m.uvs.length / 2, T = m.triangles, use = new Map(); if ((m.hull || n) !== n) return false;
    for (let t = 0; t < T.length; t += 3) for (const [a, b] of [[T[t], T[t + 1]], [T[t + 1], T[t + 2]], [T[t + 2], T[t]]]) { const k = a < b ? a * 65536 + b : b * 65536 + a; use.set(k, (use.get(k) || 0) + 1) }
    let odd = 0; for (const [k, c] of use) { if (c > 2) return false; const d = k % 65536 - Math.floor(k / 65536); if (c === 1 && d !== 1 && d !== n - 1) odd++ } return odd < use.size * .01 }
  // деление рёбер с сохранением прежних треугольников: общее ребро делится у обоих соседей, поэтому щелей нет
  function split(m, V, W, f, tol, soft) {
    const n0 = m.uvs.length / 2, X = V.map(v => Array.from(v)), Y = W.map(w => Array.from(w)), uv = Array.from(m.uvs), Z = X[X.length >> 1], key = (a, b) => a < b ? a * 65536 + b : b * 65536 + a; let T = [], n = n0;
    // точки, которые весь отрезок стоят вместе, это одна точка: мостики нулевой ширины исчезают и не дают на рамке волосяных линий
    const g = tol * (V.length > 1 ? .06 : .1), seen = new Map(), same = Array.from({ length: n0 }, (_, i) => i), near = (a, b) => X.every(x => Math.abs(x[a * 2] - x[b * 2]) < g && Math.abs(x[a * 2 + 1] - x[b * 2 + 1]) < g), Q = X[0];
    for (let i = 0; i < n0; i++) { const x = Math.floor(Q[i * 2] / g), y = Math.floor(Q[i * 2 + 1] / g); let hit = -1; for (let u = -1; u < 2 && hit < 0; u++) for (let v = -1; v < 2 && hit < 0; v++) for (const k of seen.get((x + u) + ',' + (y + v)) || []) if (near(k, i)) { hit = k; break } if (hit >= 0) same[i] = hit; else { const k = x + ',' + y; seen.has(k) ? seen.get(k).push(i) : seen.set(k, [i]) } }
    for (let t = 0; t < m.triangles.length; t += 3) { const a = same[m.triangles[t]], b = same[m.triangles[t + 1]], c = same[m.triangles[t + 2]]; if (a !== b && b !== c && c !== a) T.push(a, b, c) }
    if (!T.length) T = m.triangles;
    // сложенный в линию треугольник: обе его длинные стороны режутся в одном и том же месте, иначе между ними на изгибе откроется щель
    const q2 = (tol * .03) ** 2, t4 = tol * tol * 4, len = (x, a, b) => (x[b * 2] - x[a * 2]) ** 2 + (x[b * 2 + 1] - x[a * 2 + 1]) ** 2, flat = (a, b, c) => { let r = null; for (const x of X) { const l0 = len(x, a, b), l1 = len(x, b, c), l2 = len(x, c, a), l = Math.max(l0, l1, l2), s = cross(x, a, b, c); if (l < q2 || s * s > q2 * l) continue; const [u, v, w] = l === l0 ? [a, b, c] : l === l1 ? [b, c, a] : [c, a, b], t = ((x[w * 2] - x[u * 2]) * (x[v * 2] - x[u * 2]) + (x[w * 2 + 1] - x[u * 2 + 1]) * (x[v * 2 + 1] - x[u * 2 + 1])) / l; (r = r || []).push([u, v, w, t]) } return r };
    for (let pass = 0; pass < 7; pass++) {
      const E = new Map(), side = (a, b, c) => { const k = key(a, b), h = Math.abs(cross(Z, a, b, c)) / (Math.sqrt(len(Z, a, b)) || 1), e = E.get(k); if (e) { e[2]++; e[3] = Math.min(e[3], h) } else E.set(k, [a, b, 1, h]) }, cut = new Map(), want = new Map(), ties = [];
      for (let t = 0; t < T.length; t += 3) { side(T[t], T[t + 1], T[t + 2]); side(T[t + 1], T[t + 2], T[t]); side(T[t + 2], T[t], T[t + 1]) }
      // место разреза хранится долей от меньшего номера точки к большему
      const part = (a, b, s) => a < b ? s : 1 - s;
      for (const [k, [a, b, c, h]] of E) { const d = c === 1 ? tol : Math.max(tol, h * (m.tex ? 0 : soft ? .4 : 1)); if (X.some((x, q) => { const w = Y[q], p = f((x[a * 2] + x[b * 2]) / 2, (x[a * 2 + 1] + x[b * 2 + 1]) / 2); return (p[0] - (w[a * 2] + w[b * 2]) / 2) ** 2 + (p[1] - (w[a * 2 + 1] + w[b * 2 + 1]) / 2) ** 2 > d * d })) want.set(k, .5) }
      if (!want.size && X.length > 1) break;
      // вслед за соседом режется только то, что само заметно отходит от кривой, иначе разрезы разбегаются по всей сетке
      const S = new Map(), bend = (a, b) => { const k = key(a, b); let m = S.get(k); if (m === undefined) { m = 0; X.forEach((x, q) => { const w = Y[q]; for (const u of X.length > 1 ? [.5] : [.25, .5, .75]) { const p = f(x[a * 2] + (x[b * 2] - x[a * 2]) * u, x[a * 2 + 1] + (x[b * 2 + 1] - x[a * 2 + 1]) * u); m = Math.max(m, (p[0] - w[a * 2] - (w[b * 2] - w[a * 2]) * u) ** 2 + (p[1] - w[a * 2 + 1] - (w[b * 2 + 1] - w[a * 2 + 1]) * u) ** 2) } }); S.set(k, m) } return m > tol * tol * .015 };
      // шов: край куска, который лежит на краю соседнего, режется в тех же точках, что и сосед, иначе на изгибе шов раскроется
      if (X.length === 1) { const x = X[0], F = [], V1 = new Set(); for (const [k, e] of E) if (e[2] === 1) { V1.add(e[0]); V1.add(e[1]); if (bend(e[0], e[1])) F.push([k, Math.min(e[0], e[1]), Math.max(e[0], e[1])]) }
        for (const [k, a, b] of F) { const ax = x[a * 2], ay = x[a * 2 + 1], dx = x[b * 2] - ax, dy = x[b * 2 + 1] - ay, l = dx * dx + dy * dy; let best = 0, at = 0; for (const v of V1) { if (v === a || v === b) continue; const px = x[v * 2] - ax, py = x[v * 2 + 1] - ay, s = (px * dx + py * dy) / l, m = Math.min(s, 1 - s); if (m <= best || m * m * l < q2 * 9) continue; const c = px * dy - py * dx; if (c * c > tol * tol * .7 * l) continue; best = m; at = s } if (best) want.set(k, at) } }
      for (let t = 0; t < T.length; t += 3) for (const [u, v, w, s] of flat(T[t], T[t + 1], T[t + 2]) || []) { const k = key(u, v); if (s > .04 && s < .96) { if (Math.min(s, 1 - s) ** 2 * len(Z, u, v) > t4 && bend(u, v) && (want.has(k) || want.has(key(u, w)) || want.has(key(w, v)))) { if (!want.has(k) || want.get(k) === .5) want.set(k, part(u, v, s)) } } else ties.push(s <= .04 ? [v, u, w] : [u, v, w]) }
      for (let r = 0, go = 1; r < 8 && go; r++) { go = 0; for (const [o, a, b] of ties) { const ka = key(o, a), kb = key(o, b), A = want.get(ka), B = want.get(kb); if (A === undefined && B === undefined) continue; const sa = A === undefined ? undefined : part(o, a, A), sb = B === undefined ? undefined : part(o, b, B); if (sa === undefined || sb !== undefined && sa === .5 && sb !== .5) { if (bend(o, a)) { want.set(ka, part(o, a, sb)); go = 1 } } else if (sb === undefined || sb === .5 && sa !== .5) { if (bend(o, b)) { want.set(kb, part(o, b, sa)); go = 1 } } } }
      for (const [k, s] of want) { const e = E.get(k), a = Math.min(e[0], e[1]), b = Math.max(e[0], e[1]), i = (x, o) => x[a * 2 + o] + (x[b * 2 + o] - x[a * 2 + o]) * s; cut.set(k, n++); X.forEach((x, q) => { const u = i(x, 0), v = i(x, 1), p = f(u, v); x.push(u, v); Y[q].push(p[0], p[1]) }); uv.push(+i(uv, 0).toFixed(5), +i(uv, 1).toFixed(5)) }
      if (!cut.size) break; const O = [];
      for (let t = 0; t < T.length; t += 3) { let a = T[t], b = T[t + 1], c = T[t + 2], ab = cut.get(key(a, b)), bc = cut.get(key(b, c)), ca = cut.get(key(c, a)); const k = (ab !== undefined) + (bc !== undefined) + (ca !== undefined);
        if (!k) O.push(a, b, c); else if (k === 3) O.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
        else { while (k === 1 ? ab === undefined : ca !== undefined) [a, b, c, ab, bc, ca] = [b, c, a, bc, ca, ab]; if (k === 1) O.push(a, ab, c, ab, b, c); else O.push(ab, b, bc, a, ab, bc, a, bc, c) } }
      T = O }
    // больше 10920 точек и 32760 индексов за раз не рисует ни spine-webgl, ни большинство движков
    return T.length > 24000 || n > 6000 ? split(m, V, W, f, tol * 1.7, soft) : { W: Y, uvs: uv, triangles: T, hull: n, old: 1 } }
  /* Рисунок на рамке. Длинные отрезки края, которые срезали бы угол, делятся: новая точка стоит на старом отрезке, поэтому на окружности край тот же.
     Треугольники строятся заново по готовому краю. V: положения точек в нескольких соседних моментах */
  const LIM = 20, MUL = 2;
  function outline(m, V, f, tol, soft) {
    const X = V[V.length >> 1], Y = V.map(() => []), uv = [], t2 = tol * tol, W = V.map(v => { const w = new Float64Array(v.length); for (let i = 0; i < v.length; i += 2) { const p = f(v[i], v[i + 1]); w[i] = p[0]; w[i + 1] = p[1] } return w }), n = m.uvs.length / 2, l0 = [...Array(n).keys()]; if (soft || m.tex || !hulled(m)) return split(m, V, W, f, tol, soft); if (ring(X, l0) < 0) l0.reverse();
    const O = []; // точки, по которым строятся треугольники: среднее по всем моментам с каплей исходной окружности, иначе точки на прямой стороне выпали бы
    const mid = Q => { let x = 0, y = 0; for (const q of Q) { x += q[2] * .9 + q[0] * .1; y += q[3] * .9 + q[1] * .1 } O.push(x / Q.length, y / Q.length) };
    const cut = (P, Q, ua, va, ub, vb, d) => { // P, Q: концы отрезка во всех моментах, [x, y, X, Y]
      let far = false; const M = P.map((p, k) => { const q = Q[k], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, w = f(x, y), dx = w[0] - (p[2] + q[2]) / 2, dy = w[1] - (p[3] + q[3]) / 2; if (dx * dx + dy * dy > t2) far = true; return [x, y, w[0], w[1]] });
      if (!far || d > 5) return; const u = (ua + ub) / 2, v = (va + vb) / 2; cut(P, M, ua, va, u, v, d + 1); mid(M); M.forEach((q, k) => Y[k].push(q[2], q[3])); uv.push(+u.toFixed(5), +v.toFixed(5)); cut(M, Q, u, v, ub, vb, d + 1) };
    const at = i => V.map((v, k) => [v[i * 2], v[i * 2 + 1], W[k][i * 2], W[k][i * 2 + 1]]);
    l0.forEach((i, q) => { const e = l0[(q + 1) % n], P = at(i), Q = at(e); mid(P); P.forEach((q, k) => Y[k].push(q[2], q[3])); uv.push(m.uvs[i * 2], m.uvs[i * 2 + 1]); cut(P, Q, m.uvs[i * 2], m.uvs[i * 2 + 1], m.uvs[e * 2], m.uvs[e * 2 + 1], 0) });
    const Z = O, T = Earcut(Z), full = ring(Z, [...Array(uv.length / 2).keys()]); let s = 0; for (let k = 0; k < T.length; k += 3) s += Math.abs(cross(Z, T[k], T[k + 1], T[k + 2]));
    if (Math.abs(s - full) > full * .03 + t2) return { ...split(m, V, W, f, tol, soft), bad: 1 };
    // край мог сдвинуться вдоль угла, и треугольник среднего момента срезает его в другом: тогда делится исходная сетка
    const all = [...Array(uv.length / 2).keys()]; for (const y of Y) { const w = ring(y, all); let s = 0; for (let k = 0; k < T.length; k += 3) s += Math.abs(cross(y, T[k], T[k + 1], T[k + 2])); if (s - Math.abs(w) > LIM * t2) return { ...split(m, V, W, f, tol * MUL), bad: 1 } }
    return { W: Y, uvs: uv, triangles: T, hull: uv.length / 2 } }
  /* o: { R, w, h, round, root: {r, x, y}, dur, verts(t, slot) -> положения точек сетки или углов картинки } */
  function make(json, o) {
    const an = Object.values(json.animations)[0], name = Object.keys(json.animations)[0], sk = json.skins[0].attachments, D = o.dur, f = o.half ? slice(o.half, o.w, o.h) : map(o.R, o.w, o.h, o.round), cs = Math.cos(o.root.r * Math.PI / 180), sn = Math.sin(o.root.r * Math.PI / 180), dg = o.R > 200 ? 1 : 2, rd = v => +v.toFixed(dg), R0 = json.bones[0].name;
    const loc = (x, y) => { const a = x - o.root.x, b = y - o.root.y; return [a * cs + b * sn, -a * sn + b * cs] };
    const up = {}, bk = {}; json.bones.forEach(b => up[b.name] = b.parent); for (const b in an.bones || {}) { const T = new Set(); for (const q of Object.values(an.bones[b])) q.forEach(k => T.add(k.time || 0)); bk[b] = T }
    const S = {}, DF = {}, AT = {}, B0 = {}, stat = { all: 0, old: 0 };
    json.slots.forEach((sl, si) => {
      const box = sk[sl.name]; if (!box) return; const tl = an.slots && an.slots[sl.name] && an.slots[sl.name].attachment, K = tl ? tl.map(k => [k.time || 0, k.name || null]) : []; if (!K.length || K[0][0] > 0) K.unshift([0, sl.attachment || null]);
      const seen = {}, out = {}, keys = [], show = (t, a) => { if (!keys.length || keys[keys.length - 1].name !== a) keys.push(a ? { time: +t.toFixed(4), name: a } : { time: +t.toFixed(4) }) };
      const deform = (a, L, B) => { const d = []; let any = 0, last = null; for (const [t, p, st] of L) { const v = Array.from(p, (x, i) => rd(x - B[i])), zero = v.every(x => Math.abs(x) <= 10 ** -dg), key = zero ? '' : v.join(); if (!zero) any = 1; if (last && last.st && last.key === key && st) continue; last = { st, key }; d.push({ time: +t.toFixed(4), ...(zero ? {} : { vertices: v }), ...(st ? { curve: 'stepped' } : {}) }) } if (any) (DF[sl.name] = DF[sl.name] || {})[a] = { deform: d } };
      K.forEach(([t0, a], n) => {
        const m = a && box[a], t1 = n + 1 < K.length ? K[n + 1][0] : D; if (!m || o.only !== undefined && (o.only < t0 || o.only >= t1)) return show(t0, null); if (t1 - t0 < 1e-4) return; const mesh = !!m.uvs; if (!mesh && (m.type || 'region') !== 'region') return;
        let soft = false; const T = new Set([t0]), add = t => { if (t > t0 + 5e-4 && t < t1 - 5e-4) T.add(t) }, chain = new Set(), go = b => { while (b && !chain.has(b)) { chain.add(b); b = up[b] } }; go(sl.bone);
        if (mesh && m.vertices.length > m.uvs.length) for (let p = 0; p < m.vertices.length;) { const c = m.vertices[p++]; for (let i = 0; i < c; i++, p += 4) chain.has(json.bones[m.vertices[p]].name) || go(json.bones[m.vertices[p]].name) }
        for (const b of chain) if (bk[b]) bk[b].forEach(add); for (const g of Object.values(an.attachments || {})) { const d = g[sl.name] && g[sl.name][a] && g[sl.name][a].deform; if (d) { soft = d.length > 1; d.forEach(k => add(k.time || 0)) } }
        if (mesh && !soft && /tone/.test(m.path || a) && !hulled(m)) soft = true;
        const G = [...T].sort((x, y) => x - y), I = seen[a] = seen[a] || { m, keys: [], n: 0 }, L = mesh ? [] : I.keys; if (!mesh) show(t0, a);
        const at = t => { const V = o.verts(t, si); if (!V) return null; let W;
          if (mesh) return Float64Array.from(V);
          // картинка: V это углы низ-лево, верх-лево, верх-право, низ-право
          const big = I.big = I.big === undefined ? Math.max(Math.hypot(V[6] - V[0], V[7] - V[1]), Math.hypot(V[2] - V[0], V[3] - V[1])) > o.R * .7 : I.big, Q = big ? GRID : QUAD, cx = (V[0] + V[4]) / 2, cy = (V[1] + V[5]) / 2, [mx, my, tr] = big ? [0, 0, 0] : f(cx, cy), c = Math.cos(tr), s = Math.sin(tr); W = new Float64Array(Q.P.length * 2);
          Q.P.forEach(([u, v], i) => { const x = V[2] + (V[4] - V[2]) * u + (V[0] - V[2]) * v, y = V[3] + (V[5] - V[3]) * u + (V[1] - V[3]) * v, p = big ? f(x, y) : [mx + (x - cx) * c - (y - cy) * s, my + (x - cx) * s + (y - cy) * c], l = loc(p[0], p[1]); W[i * 2] = l[0]; W[i * 2 + 1] = l[1] }); return W };
        const far = (p, q) => { for (let i = 0; i < p.length; i++) if (Math.abs(p[i] - q[i]) > o.R * 4e-4) return true; return false };
        G.forEach((t, i) => { const e = i + 1 < G.length ? G[i + 1] : t1, p = at(Math.min(t + 2e-4, D - 2e-4)), q = at(Math.max(t + 2e-4, e - 4e-4)); if (!p || !q) return;
          if (!far(p, q)) { L.push([t, p, 1]); return } 
          // лестница, которая меняет ширину: каждый момент своя сетка (48 в секунду), тогда сложенные ступени убираются точно и на рамке не видны
          if (soft) { const st = Math.max(1, Math.round((e - t) * 48)); for (let k = 0; k < st; k++) { const u = t + (e - t) * k / st, v = at(k ? u : t + 2e-4); v && L.push([k ? u : t, v, 1]) } return }
          const st = Math.max(1, Math.round((e - t) * 24)); L.push([t, p, 0]); for (let k = 1; k < st; k++) { const u = t + (e - t) * k / st, v = at(u); v && L.push([u, v, 0]) } L.push([e - 4e-4, q, 1]) });
        // сетка: каждые несколько рисунков своя, с треугольниками под это место рамки
        for (let i = 0; mesh && i < L.length;) { let e = i; while (e + 1 < L.length && !soft && L[e + 1][0] - L[i][0] < .09) e++; if (e < L.length - 1 && !L[e][2]) e++; const C = L.slice(i, e + 1).map(k => [...k]), from = C[0][0]; if (o.only !== undefined && (o.only < from && i || o.only > (e + 1 < L.length ? L[e + 1][0] : t1) + 1e-3)) { i = e < L.length - 1 && !L[e][2] ? e : e + 1; continue } const q = outline({ ...m, tex: !/tone/.test(m.path || a) }, C.map(k => k[1]), f, o.R * .012, soft), one = C.length === 1 && C[0][1].join(); stat.all++; stat.old += q.old || 0; stat.bad = (stat.bad || 0) + (q.bad || 0);
          let nm = one && I.same && I.same.get(one); if (!nm) { I.n++; nm = I.n > 1 ? a + '__' + I.n : a; if (one) (I.same = I.same || new Map()).set(one, nm); q.W.forEach((w, k) => { for (let c = 0; c < w.length; c += 2) { const l = loc(w[c], w[c + 1]); w[c] = l[0]; w[c + 1] = l[1] } C[k][1] = w }); const { edges, ...z } = m, B = Array.from(q.W[0], rd); out[nm] = { ...z, path: m.path || a, uvs: q.uvs, triangles: q.triangles, vertices: B, hull: q.hull }; deform(nm, C, B) }
          show(from, nm); i = e < L.length - 1 && !L[e][2] ? e : e + 1 } });
      for (const a in seen) { const I = seen[a]; if (I.m.uvs || !I.keys.length) continue; const m = I.m, B = Array.from(I.keys[0][1], rd), Q = I.big ? GRID : QUAD;
        out[a] = { type: 'mesh', path: m.path || a, ...(m.color ? { color: m.color } : {}), width: m.width, height: m.height, uvs: Q.P.flatMap(p => p.map(v => +v.toFixed(5))), triangles: Q.T, vertices: B, hull: Q.hull }; deform(a, I.keys, B) }
      S[sl.name] = out; AT[sl.name] = keys; B0[sl.name] = keys[0] && keys[0].time < 1e-3 && keys[0].name || null });
    let end = 0; const walk = q => { if (Array.isArray(q)) q.forEach(walk); else if (q && typeof q === 'object') { if (typeof q.time === 'number') end = Math.max(end, q.time); Object.values(q).forEach(walk) } }; walk(an);
    const slots = { ...an.slots }; for (const n in AT) slots[n] = { ...slots[n], attachment: AT[n] };
    const { bones, attachments, ik, transform, path, physics, ...rest } = an, j = { ...json, bones: [json.bones[0]], slots: json.slots.map(({ attachment, ...s }) => ({ ...s, bone: R0, ...(B0[s.name] ? { attachment: B0[s.name] } : {}) })), skins: json.skins.map((q, i) => i ? q : { ...q, attachments: S }) }; for (const k of ['ik', 'transform', 'path', 'physics']) delete j[k];
    const k0 = json.skeleton, [ha, hb] = o.half || [o.R, o.R], gx = Math.max(0, o.w - 1) * ha, gy = Math.max(0, o.h - 1) * hb; if (gx || gy) j.skeleton = { ...k0, x: rd(k0.x - gx), y: rd(k0.y - gy), width: rd(k0.width + gx * 2), height: rd(k0.height + gy * 2) };
    j.animations = { ...json.animations, [name]: { ...rest, slots, bones: { [R0]: { translate: [{ time: 0 }, { time: end }] } }, ...(Object.keys(DF).length ? { attachments: { [json.skins[0].name]: DF } } : {}) } };
    make.stat = stat; return j }
  return { map, make };
})();

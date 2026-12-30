/* Детальность сетки. Берёт готовый скелет, убирает с контура точки, без которых край сдвигается меньше чем на tol, и чинит треугольники вокруг них.
   poses: для каждой сетки положения точек во всех рисунках, где она видна, поэтому живые сетки (вода, молния, ветер) не рвутся в движении.
   Зубцы держатся сами: острый угол всегда дальше от прямой, чем tol. Кости и привязки остаются. */
window.Lite = (() => {
  function thin(n, hull, tris, P, tol) {
    if (hull < 7) return null;
    const pin = new Uint8Array(n), A = P[0], seen = new Map();
    for (let i = 0; i < hull; i++) { const k = Math.round(A[i * 2] * 20) + ',' + Math.round(A[i * 2 + 1] * 20), s = seen.get(k); if (s !== undefined && P.every(p => Math.abs(p[i * 2] - p[s * 2]) + Math.abs(p[i * 2 + 1] - p[s * 2 + 1]) < .2)) pin[i] = pin[s] = 1; else seen.set(k, i) } // мостики к дырам
    let ends = []; for (let i = 0; i < hull; i++) if (pin[i]) ends.push(i);
    if (ends.length < 2) { let a = 0, b = 0, d = -1; for (let i = 1; i < hull; i++) if (A[i * 2] < A[a * 2]) a = i; for (let i = 0; i < hull; i++) { const q = (A[i * 2] - A[a * 2]) ** 2 + (A[i * 2 + 1] - A[a * 2 + 1]) ** 2; if (q > d) { d = q; b = i } } ends = [...new Set([...ends, a, b])].sort((x, y) => x - y) }
    const keep = new Uint8Array(n); for (let i = hull; i < n; i++) keep[i] = 1; for (const i of ends) keep[i] = 1; const t2 = tol * tol, st = ends.map((e, i) => [e, i + 1 < ends.length ? ends[i + 1] : ends[0] + hull]);
    while (st.length) {
      const [a, b] = st.pop(); if (b - a < 2) continue; let z = 0, k = -1; const ia = a % hull * 2, ib = b % hull * 2;
      for (const p of P) { const ax = p[ia], ay = p[ia + 1], dx = p[ib] - ax, dy = p[ib + 1] - ay, L = dx * dx + dy * dy; for (let i = a + 1; i < b; i++) { const q = i % hull * 2, x = p[q] - ax, y = p[q + 1] - ay; let u = L ? (x * dx + y * dy) / L : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const e = (x - dx * u) ** 2 + (y - dy * u) ** 2; if (e > z) { z = e; k = i } } }
      if (z > t2) { keep[k % hull] = 1; st.push([a, k], [k, b]) }
    }
    // точку убираем стягиванием к соседней по контуру; если треугольник при этом вывернется, точка остаётся
    const T = Array.from(tris), nt = T.length / 3, at = Array.from({ length: n }, () => []); for (let t = 0; t < nt; t++) for (let c = 0; c < 3; c++) at[T[t * 3 + c]].push(t);
    const nx = new Int32Array(hull), pv = new Int32Array(hull); for (let i = 0; i < hull; i++) { nx[i] = (i + 1) % hull; pv[i] = (i + hull - 1) % hull }
    const ar = (p, a, b, c) => (p[b * 2] - p[a * 2]) * (p[c * 2 + 1] - p[a * 2 + 1]) - (p[b * 2 + 1] - p[a * 2 + 1]) * (p[c * 2] - p[a * 2]);
    const sg = P.map(p => { let s = 0; for (let t = 0; t < nt; t++) s += ar(p, T[t * 3], T[t * 3 + 1], T[t * 3 + 2]); return s < 0 ? -1 : 1 }), eps = tol * tol * .5, dead = new Uint8Array(nt), gone = new Uint8Array(n); let left = hull;
    const tryTo = (v, u) => { const ch = []; for (const t of at[v]) { if (dead[t]) continue; const o = t * 3, a = T[o], b = T[o + 1], c = T[o + 2]; if (a === u || b === u || c === u) continue; const x = a === v ? u : a, y = b === v ? u : b, z = c === v ? u : c; for (let q = 0; q < P.length; q++) { const s = ar(P[q], x, y, z) * sg[q]; if (s < -eps && s < ar(P[q], a, b, c) * sg[q] - 1e-6) return false } ch.push(t) }
      for (const t of at[v]) if (!dead[t] && !ch.includes(t)) dead[t] = 1; for (const t of ch) { for (let c = 0; c < 3; c++) if (T[t * 3 + c] === v) T[t * 3 + c] = u; at[u].push(t) } return true };
    for (let pass = 0; pass < 3; pass++) { let any = 0; for (let v = 0; v < hull; v++) { if (keep[v] || gone[v] || left < 5) continue; const a = pv[v], b = nx[v], da = (A[v * 2] - A[a * 2]) ** 2 + (A[v * 2 + 1] - A[a * 2 + 1]) ** 2, db = (A[v * 2] - A[b * 2]) ** 2 + (A[v * 2 + 1] - A[b * 2 + 1]) ** 2, f = da < db ? a : b; if (tryTo(v, f) || tryTo(v, f === a ? b : a)) { gone[v] = 1; nx[a] = b; pv[b] = a; left--; any = 1 } } if (!any) break }
    if (left === hull) return null; const map = new Int32Array(n).fill(-1), ids = []; for (let i = 0; i < n; i++) if (!gone[i]) { map[i] = ids.length; ids.push(i) }
    const out = []; for (let t = 0; t < nt; t++) if (!dead[t]) out.push(map[T[t * 3]], map[T[t * 3 + 1]], map[T[t * 3 + 2]]);
    return { ids, hull: left, triangles: out };
  }
  /* poses: Map «слот/сетка» -> [Float32Array положений]; возвращает новый скелет, исходный не трогает */
  function make(json, poses, tol) {
    const j = { ...json, skins: json.skins.map(s => ({ ...s, attachments: { ...s.attachments } })) }, sk = j.skins[0].attachments, cut = {};
    for (const s in sk) for (const a in sk[s]) {
      const m = sk[s][a], P = m.uvs && poses.get(s + '/' + a); if (!P) continue; const n = m.uvs.length / 2, r = thin(n, m.hull || n, m.triangles, P, tol); if (!r) continue;
      const uvs = []; for (const i of r.ids) uvs.push(m.uvs[i * 2], m.uvs[i * 2 + 1]); let V = [];
      if (m.vertices.length > m.uvs.length) { const at = []; let p = 0; for (let i = 0; i < n; i++) { at.push(p); p += 1 + m.vertices[p] * 4 } for (const i of r.ids) { const e = at[i] + 1 + m.vertices[at[i]] * 4; for (let q = at[i]; q < e; q++) V.push(m.vertices[q]) } } else for (const i of r.ids) V.push(m.vertices[i * 2], m.vertices[i * 2 + 1]);
      sk[s] = { ...sk[s], [a]: { ...m, uvs, triangles: r.triangles, vertices: V, hull: r.hull } }; cut[s + '/' + a] = { ids: r.ids, n };
    }
    j.animations = Object.fromEntries(Object.entries(json.animations).map(([k, an]) => { if (!an.attachments) return [k, an]; const A = {}; for (const sn in an.attachments) { A[sn] = {}; for (const s in an.attachments[sn]) { A[sn][s] = {}; for (const a in an.attachments[sn][s]) { const c = cut[s + '/' + a], q = an.attachments[sn][s][a]; A[sn][s][a] = !c || !q.deform ? q : { ...q, deform: q.deform.map(f => { if (!f.vertices) return f; const D = new Float64Array(c.n * 2); D.set(f.vertices, f.offset || 0); const v = []; for (const i of c.ids) v.push(+D[i * 2].toFixed(3), +D[i * 2 + 1].toFixed(3)); const { offset, ...rest } = f; return { ...rest, vertices: v } }) } } } } return [k, { ...an, attachments: A }] }));
    return j;
  }
  /* реже рисунки: остаются только те, что попадают на fps, лишние сетки выбрасываются */
  function slow(json, fps, dur) {
    const n = Math.ceil(dur * fps - 1e-3), T = [...Array(n)].map((_, k) => k / fps), at = (K, t) => { let i = -1; while (i + 1 < K.length && (K[i + 1].time || 0) <= t + 1.1e-3) i++; return i }, r = v => +v.toFixed(4), used = {}, j = { ...json };
    for (const s of json.slots) if (s.attachment) (used[s.name] = used[s.name] || new Set()).add(s.attachment);
    j.animations = Object.fromEntries(Object.entries(json.animations).map(([k, an]) => { const o = { ...an, slots: { ...an.slots } };
      for (const s in o.slots) { const K = o.slots[s].attachment; if (!K) continue; const out = [], U = used[s] = used[s] || new Set(), setup = (json.slots.find(q => q.name === s) || {}).attachment || null; let last; for (const t of T) { const i = at(K, t), nm = i < 0 ? setup : K[i].name || null; if (nm !== last || !out.length) { out.push({ time: r(t), name: nm }); if (nm) U.add(nm); last = nm } } const e = K[K.length - 1]; if (e.time >= dur - 1e-3 && (e.name || null) !== last) out.push(e); o.slots[s] = { ...o.slots[s], attachment: out } }
      if (an.attachments) o.attachments = Object.fromEntries(Object.entries(an.attachments).map(([sn, S]) => [sn, Object.fromEntries(Object.entries(S).map(([s, A]) => [s, Object.fromEntries(Object.entries(A).filter(([a]) => !used[s] || used[s].has(a)).map(([a, q]) => { const K = q.deform; if (!K) return [a, q]; const out = []; let last = null;
        for (const t of T) { const i = Math.max(0, at(K, t)), A = K[i], B = K[i + 1], u = !B || A.curve === 'stepped' || !((B.time || 0) > (A.time || 0)) ? 0 : Math.min(1, Math.max(0, (t - (A.time || 0)) / (B.time - (A.time || 0)))); if (!u) { if (A === last) continue; last = A; out.push({ ...A, time: r(t), curve: 'stepped' }) } else { last = null; const D = {}, put = (F, w) => (F.vertices || []).forEach((v, k) => { const p = k + (F.offset || 0); D[p] = (D[p] || 0) + v * w }); put(A, 1 - u); put(B, u); const ks = Object.keys(D).map(Number), m = Math.max(-1, ...ks), v = []; for (let k = 0; k <= m; k++) v.push(+(D[k] || 0).toFixed(3)); out.push(v.length ? { time: r(t), vertices: v, curve: 'stepped' } : { time: r(t), curve: 'stepped' }) } }
        return [a, { ...q, deform: out }] }))]))])); return [k, o] }));
    j.skins = json.skins.map(s => ({ ...s, attachments: Object.fromEntries(Object.entries(s.attachments).map(([n, A]) => [n, used[n] ? Object.fromEntries(Object.entries(A).filter(([a]) => used[n].has(a))) : A])) }));
    return j;
  }
  /* без костей для ручной правки: сетка, которая за всё время показа не меняется, записывается готовыми точками на корневую кость.
     Картинка та же, привязок и лишних костей нет. poses: как в make, root: поворот и место корневой кости. marks: картинки свечения по рисункам, [[время, углы или null]] */
  function bare(json, poses, root, marks = new Map()) {
    const an = Object.values(json.animations)[0], live = new Set(), sk = json.skins[0].attachments, S = {}, moved = new Set(), c = Math.cos(root.r * Math.PI / 180), s = Math.sin(root.r * Math.PI / 180), r2 = v => Math.round(v * 100) / 100, R = json.bones[0].name;
    for (const g of Object.values(an.attachments || {})) for (const n in g) for (const a in g[n]) live.add(n);
    for (const n in sk) {
      const A = Object.entries(sk[n]); S[n] = sk[n]; if (live.has(n) || !A.length) continue;
      const ok = A.every(([a, m]) => { const P = m.uvs && poses.get(n + '/' + a); if (!P) return false; const q = P[0]; for (const p of P) for (let i = 0; i < q.length; i++) if (Math.abs(p[i] - q[i]) > .15) return false; return true }); if (!ok) continue;
      moved.add(n); S[n] = Object.fromEntries(A.map(([a, m]) => { const q = poses.get(n + '/' + a)[0], v = []; for (let i = 0; i < q.length; i += 2) { const x = q[i] - root.x, y = q[i + 1] - root.y; v.push(r2(x * c + y * s), r2(-x * s + y * c)) } return [a, { ...m, vertices: v }] }));
    }
    // картинка, которая стоит на месте весь рисунок: место, поворот и размер записаны в ней самой
    const keys = {}, setup = {};
    for (const [n, M] of marks) {
      const [a, m] = Object.entries(sk[n])[0], seen = new Map(), A = {}, K = []; let last, best = 0;
      for (const [t, q] of M) { let nm = null;
        if (q) { const w = Math.hypot(q[6] - q[0], q[7] - q[1]), h = Math.hypot(q[2] - q[0], q[3] - q[1]), f = (q[6] - q[0]) * (q[3] - q[1]) - (q[7] - q[1]) * (q[2] - q[0]) < 0 ? -1 : 1, x = (q[0] + q[4]) / 2 - root.x, y = (q[1] + q[5]) / 2 - root.y;
          if (w > .5 && h > .5) { const v = { x: r2(x * c + y * s), y: r2(-x * s + y * c), rotation: r2(Math.atan2(q[7] - q[1], q[6] - q[0]) * 180 / Math.PI - root.r), scaleX: +(w / m.width).toFixed(3), scaleY: +(f * h / m.height).toFixed(3) }, k = Object.values(v).join(); nm = seen.get(k); if (!nm) { nm = a + '_' + String(seen.size + 1).padStart(2, '0'); seen.set(k, nm); A[nm] = { ...m, path: m.path || a, ...v } } if (w * h > best) { best = w * h; setup[n] = nm } } }
        if (nm !== last) K.push(nm ? { time: +t.toFixed(4), name: nm } : { time: +t.toFixed(4) }); last = nm }
      moved.add(n); S[n] = A; keys[n] = K;
    }
    if (!moved.size) return json;
    const slots = json.slots.map(q => moved.has(q.name) ? { ...q, bone: R, ...(q.attachment && setup[q.name] ? { attachment: setup[q.name] } : {}) } : q), at = Object.fromEntries(json.bones.map((b, i) => [b.name, i])), use = new Set([0]), add = i => { while (i !== undefined && !use.has(i)) { use.add(i); i = at[json.bones[i].parent] } };
    for (const q of slots) add(at[q.bone]); for (const k of ['ik', 'transform', 'path', 'physics']) for (const q of json[k] || []) for (const b of [...(q.bones || []), q.bone, q.target]) if (at[b] !== undefined) add(at[b]);
    const each = (m, fn) => { if (!m.uvs || m.vertices.length === m.uvs.length) return; const V = m.vertices; for (let p = 0; p < V.length;) { const n = V[p++]; for (let i = 0; i < n; i++, p += 4) fn(V, p) } };
    for (const n in S) for (const m of Object.values(S[n])) each(m, (V, p) => add(V[p]));
    const ids = [...use].sort((a, b) => a - b), map = new Map(ids.map((v, i) => [v, i])), names = new Set(ids.map(i => json.bones[i].name));
    for (const n in S) if (!moved.has(n)) S[n] = Object.fromEntries(Object.entries(S[n]).map(([a, m]) => { if (!m.uvs || m.vertices.length === m.uvs.length) return [a, m]; const q = { ...m, vertices: m.vertices.slice() }; each(q, (V, p) => { V[p] = map.get(V[p]) }); return [a, q] }));
    let end = 0; const walk = o => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (typeof o.time === 'number') end = Math.max(end, o.time); Object.values(o).forEach(walk) } }; walk(an);
    const out = { ...json, bones: ids.map(i => json.bones[i]), slots, skins: json.skins.map((q, i) => i ? q : { ...q, attachments: S }) };
    out.animations = Object.fromEntries(Object.entries(json.animations).map(([k, a]) => { const b = Object.fromEntries(Object.entries(a.bones || {}).filter(([n]) => names.has(n))); if (!b[R]) b[R] = { translate: [{ time: 0 }, { time: end }] }; const T = { ...a.slots }; for (const n in keys) T[n] = { ...T[n], attachment: keys[n] }; return [k, { ...a, bones: b, slots: T }] })); // длина анимации держится на корневой кости
    return out;
  }
  return { make, slow, bare };
})();

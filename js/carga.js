// Descarga con progreso real y arma las mallas.
import * as T from './three.module.min.js';
import { tex } from './util.js';
export async function carga(avisa) {
  const base = './'; let hecho = 0; const total = 11, paso = p => p.then(v => { avisa(++hecho / total); return v; });
  const [bin, J, lf, lc, lp, s1, s2, sala, sillon] = await Promise.all([paso(fetch(base + 'mod/malla.json').then(r => { if (!r.ok) throw Error('modelos'); return r.json(); }).then(t => { const s = atob(t), n = s.length, o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = s.charCodeAt(i); return o.buffer; })), paso(fetch(base + 'mod/modelos.json').then(r => r.json())), paso(tex('img/luz-focos.webp')), paso(tex('img/luz-calida.webp')), paso(tex('img/luz-cancha.webp')), paso(tex('img/suelo1.webp', 0, { mip: 1, an: 8 })), paso(tex('img/suelo2.webp', 0, { mip: 1, an: 8 })), paso(tex('img/sala.webp', 0, { mip: 1, an: 4 })), paso(tex('img/sillon.webp', 0, { mip: 1, an: 4 }))]);
  const TI = { u2: Uint16Array, u1: Uint8Array, i1: Int8Array, i2: Int16Array, u4: Uint32Array, f4: Float32Array }, A = k => { const [o, n, t] = J[k]; return new TI[t](bin, o, n); };
  const pos = k => { const q = A(k), [lo, e] = J[k + '_c'], d = lo.length, o = new Float32Array(q.length); for (let i = 0; i < q.length; i++) o[i] = lo[i % d] + q[i] / 65535 * e[i % d]; return o; };
  const n3 = k => { const q = A(k), n = q.length / 3, o = new Int8Array(n * 4); for (let i = 0; i < n; i++) o.set([q[i * 3], q[i * 3 + 1], q[i * 3 + 2]], i * 4); const b = new T.InterleavedBuffer(o, 4); return new T.InterleavedBufferAttribute(b, 3, 0, true); };
  const M = {};
  for (const k of ['but0', 'butA', 'but1', 'butC']) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos(k + '.p'), 3)); g.setAttribute('normal', n3(k + '.n')); g.setAttribute('ao', new T.BufferAttribute(A(k + '.ao'), 1, true)); g.setAttribute('m', new T.BufferAttribute(A(k + '.m'), 1)); g.setIndex(new T.BufferAttribute(A(k + '.i'), 1)); M[k] = g; }
  for (const k of ['sala', 'sillon']) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos(k + '.p'), 3)); g.setAttribute('normal', n3(k + '.n')); g.setAttribute('uv', new T.BufferAttribute(A(k + '.uv'), 2, true)); g.setAttribute('m', new T.BufferAttribute(A(k + '.m'), 1)); g.setIndex(new T.BufferAttribute(A(k + '.i'), 1)); M[k] = g; }
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos('edi.p'), 3)); g.setAttribute('a', new T.BufferAttribute(A('edi.a'), 4, true)); g.setIndex(new T.BufferAttribute(A('edi.i'), 1)); M.edi = g; }
  const V = a => a.length > 2 ? new T.Vector3(...a) : new T.Vector2(...a), cu = (k, C, K = C) => ({ p: new K(A(k), J[k + '_c'][0].length, true), c0: V(J[k + '_c'][0]), c1: V(J[k + '_c'][1]) });
  M.caj = { ...cu('caj.p', T.InstancedBufferAttribute), a: new T.InstancedBufferAttribute(A('caj.a'), 4, true) }; M.caj.n = M.caj.p.count; M.arb = cu('arb', T.InstancedBufferAttribute); M.arb.n = M.arb.p.count; M.lam = cu('lam', T.BufferAttribute); M.rel = A('rel'); M.reln = J.rel_n;
  return { M, lf, lc, lp, s1, s2, sala, sillon };
}

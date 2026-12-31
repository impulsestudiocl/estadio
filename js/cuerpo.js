// Esqueleto de los jugadores: mezcla caminatas y carreras capturadas de personas reales, y arma los gestos de fútbol con cinemática inversa.
// Cuerpo y movimientos: Microsoft Rocketbox, licencia MIT.
export const NH = 22, H = {}; // huesos por nombre
const TAU = Math.PI * 2, lim = (v, a, b) => Math.min(b, Math.max(a, v));
let D = null; // datos: huesos, reposo y clips
export async function trae(base = './') {
  const [J, bin] = await Promise.all([fetch(base + 'mod/futbol.json').then(r => r.json()), fetch(base + 'mod/futbol.bin').then(r => { if (!r.ok) throw Error('futbol'); return r.arrayBuffer(); })]);
  const TI = { u2: Uint16Array, i1: Int8Array, u1: Uint8Array, i2: Int16Array }, A = k => { const [o, n, t] = J.v[k]; return new TI[t](bin, o, n); }, e = J.esq; e.huesos.forEach((h, i) => { H[h.replace(' ', '')] = i; });
  D = { J, A, padre: e.padre, pos: e.pos, rot: e.rot, clips: {} }; D.of = e.pos.map((p, i) => { const q = e.padre[i]; return q < 0 ? [0, 0, 0] : gira(inv(e.rot[q]), [p[0] - e.pos[q][0], p[1] - e.pos[q][1], p[2] - e.pos[q][2]]); }); D.loc = e.rot.map((r, i) => e.padre[i] < 0 ? r : por(inv(e.rot[e.padre[i]]), r)); D.irot = e.rot.map(inv);
  for (const k in J.clips) D.clips[k] = { ...J.clips[k], q: Float32Array.from(A(`a.${k}.q`), v => v / 32767), c: Float32Array.from(A(`a.${k}.c`), v => v / 1e4) };
  for (const [n, a, b] of [['LThigh', 'LCalf', 'LFoot'], ['RThigh', 'RCalf', 'RFoot'], ['LUpperArm', 'LForearm', 'LHand'], ['RUpperArm', 'RForearm', 'RHand']]) { const p = [n, a, b].map(k => e.pos[H[k]]), d1 = uni(res(p[1], p[0])), d2 = uni(res(p[2], p[1])), h = uni(cruz(d1, d2)); D[n] = { l1: lar(res(p[1], p[0])), l2: lar(res(p[2], p[1])), m1: t9(marco(d1, h)), m2: t9(marco(d2, h)), u: gira(inv(e.rot[H[n]]), d1) }; }
  return D; }
export const datos = () => D;
// ---------- cuentas ----------
export const res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], sum = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], lar = a => Math.hypot(a[0], a[1], a[2]), uni = a => { const l = lar(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pun = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const por = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], inv = q => [-q[0], -q[1], -q[2], q[3]];
export const gira = (q, v) => { const x = q[0], y = q[1], z = q[2], w = q[3], a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
export const eje = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const mezq = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -k : k, i = 1 - k, q = [a[0] * i + b[0] * s, a[1] * i + b[1] * s, a[2] * i + b[2] * s, a[3] * i + b[3] * s], l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
const marco = (d, h) => { const n = cruz(h, d); return [d[0], h[0], n[0], d[1], h[1], n[1], d[2], h[2], n[2]]; }, t9 = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]], por9 = (a, b) => { const o = Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[j + 3] + a[i * 3 + 2] * b[j + 6]; return o; };
const aQ = m => { const t = m[0] + m[4] + m[8]; if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; } if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; return [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; } if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; return [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; } const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s]; };

// ---------- postura: giros de cada hueso respecto de su padre, y dónde va la cadera ----------
export class Postura {
  constructor() { this.q = Array.from({ length: NH }, () => [0, 0, 0, 1]); this.c = [0, 0, .9]; this.G = Array(NH); this.P = Array(NH); }
  /** saca un cuadro de un movimiento capturado. f: parte del ciclo, de 0 a 1 */
  clip(n, f) { const k = D.clips[n], x = ((f % 1) + 1) % 1 * k.m, i = Math.floor(x) % k.m, j = (i + 1) % k.m, e = x - Math.floor(x); for (let h = 0; h < NH; h++) { const a = (i * NH + h) * 4, b = (j * NH + h) * 4, q = k.q; this.q[h] = mezq([q[a], q[a + 1], q[a + 2], q[a + 3]], [q[b], q[b + 1], q[b + 2], q[b + 3]], e); } for (let d = 0; d < 3; d++) this.c[d] = k.c[i * 3 + d] * (1 - e) + k.c[j * 3 + d] * e; return this; }
  /** mezcla con otra postura. peso: número, o uno por hueso */
  mez(o, k, solo) { if (k === 0) return this; for (let h = 0; h < NH; h++) { const w = solo ? k * solo[h] : k; if (w) this.q[h] = mezq(this.q[h], o.q[h], w); } const w = solo ? k * solo[0] : k; for (let d = 0; d < 3; d++) this.c[d] += (o.c[d] - this.c[d]) * w; return this; }
  /** posición y giro de cada hueso en el mundo del jugador (z arriba, mira hacia -y) */
  arma() { for (let h = 0; h < NH; h++) { const p = D.padre[h]; if (p < 0) { this.G[h] = this.q[h]; this.P[h] = [...this.c]; } else { this.G[h] = por(this.G[p], this.q[h]); this.P[h] = sum(this.P[p], gira(this.G[p], D.of[h])); } } return this; }
  /** cambia el giro global de un hueso y arrastra a los que cuelgan de él */
  pon(h, g) { const p = D.padre[h]; this.q[h] = p < 0 ? g : por(inv(this.G[p]), g); this.G[h] = g; }
  baja(desde) { for (let h = desde; h < NH; h++) { const p = D.padre[h]; if (p < 0) continue; this.G[h] = por(this.G[p], this.q[h]); this.P[h] = sum(this.P[p], gira(this.G[p], D.of[h])); } }
  /** pierna o brazo: lleva el tobillo o la muñeca a M doblando la rodilla o el codo hacia polo. pie: giro global con que queda la punta */
  lleva(n, M, polo, pie) {
    const L = D[n], a = H[n], b = a + 1, c = a + 2, O = this.P[a], v = res(M, O), d = lim(lar(v), .12, (L.l1 + L.l2) * .998), u = uni(v), x = (L.l1 * L.l1 - L.l2 * L.l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, L.l1 * L.l1 - x * x)), pl = uni(sum(polo, u, -pun(polo, u))), K = sum(sum(O, u, x), pl, y), F = sum(O, u, d); this.miembro(n, uni(res(K, O)), uni(res(F, K)), pl); this.P[b] = K; this.P[c] = F; if (pie) this.pon(c, pie); else this.G[c] = por(this.G[b], this.q[c]); if (c + 1 < NH && D.padre[c + 1] === c) { this.G[c + 1] = por(this.G[c], this.q[c + 1]); this.P[c + 1] = sum(F, gira(this.G[c], D.of[c + 1])); } }
  /** orienta los dos huesos de un miembro: d1 y d2 son hacia dónde apunta cada uno */
  miembro(n, d1, d2, polo) { const L = D[n], a = H[n]; let h = cruz(d1, d2); if (lar(h) < .05) h = cruz(polo, d1); if (lar(h) < 1e-4) h = [1, 0, 0]; h = uni(h); this.pon(a, por(aQ(por9(marco(d1, h), L.m1)), D.rot[a])); const h2 = uni(sum(h, d2, -pun(h, d2))); this.pon(a + 1, por(aQ(por9(marco(d2, h2), L.m2)), D.rot[a + 1])); }
}
const TR = [['idle_breathe_01', 0, 0], ['walk_neutral_01', 1.0, 1.21], ['walk_fast_01', 1.5, 1.6], ['run_slow_01', 2.41, 1.85], ['run_neutral_01', 3.3, 2.3], ['run_fast_01', 5.84, 3.5]];
/** largo del ciclo de dos pasos según la velocidad: al correr más rápido se alarga y también se acelera */
export const zancada = v => { if (v >= 5.84) return 3.5 * (v / 5.84) ** .55; for (let i = 2; i < TR.length; i++) if (v <= TR[i][1]) { const a = TR[i - 1], b = TR[i], k = lim((v - a[1]) / (b[1] - a[1]), 0, 1); return a[2] + (b[2] - a[2]) * k; } return 3.5; };
/** parte del ciclo en que el pie está en el suelo: [parte, dura] */
export const apoyo = v => { const k = lim((v - 1.6) / 1.2, 0, 1), r = lim((v - 2.5) / 3.5, 0, 1); return [.02 + .05 * k, (.60 - .24 * k) - .07 * r]; };
const Tb = [0, 1].map(() => null);
/** anda o corre a v metros por segundo; f: parte del ciclo; seg: para que respire al estar quieto */
export function anda(o, v, f, seg) { Tb[0] ??= new Postura(); if (v < .02) return o.clip('idle_breathe_01', seg / D.clips.idle_breathe_01.dur); let i = 1; while (i < TR.length - 1 && v > TR[i][1]) i++; const a = TR[i - 1], b = TR[i]; let k = (v - a[1]) / (b[1] - a[1]); if (k > 1) k = 1 + Math.min(.32, (k - 1) * .42); if (i === 1) o.clip(a[0], seg / D.clips.idle_breathe_01.dur); else o.clip(a[0], f); Tb[0].clip(b[0], f); for (let h = 0; h < NH; h++) o.q[h] = mezq(o.q[h], Tb[0].q[h], k); for (let d = 0; d < 3; d++) o.c[d] += (Tb[0].c[d] - o.c[d]) * k; return o; }
/** gesto hecho a mano. Todo en el marco del jugador: a adelante, i izquierda, z arriba. Los ángulos van en radianes
 *  c: cadera [a, i, z]; P: cuerpo [adelante, a la izquierda, gira a la izquierda]; T: tronco sobre la cadera; K: cabeza sobre el tronco
 *  pi, pd: tobillos [a, i, z, punta abajo, punta hacia afuera]; ri, rd: hacia dónde apunta la rodilla, o dónde está si rod; bi, bd: brazos [adelante, afuera, codo, giro] */
export function gesto(o, g) {
  const v = (a, i, z) => [i, -a, z], rot = ([p, r, y]) => por(eje(0, 0, 1, y), por(eje(1, 0, 0, p), eje(0, 1, 0, r))); o.c = v(...g.c); const R = rot(g.P), RT = por(R, rot(g.T.map(x => x))); o.q[0] = por(R, D.rot[0]);
  const part = [[1, .22], [2, .38], [3, .40]]; o.G[0] = o.q[0]; let ac = [0, 0, 0]; for (const [h, k] of part) { ac = ac.map((x, i) => x + g.T[i] * k); const G = por(por(R, rot(ac)), D.rot[h]); o.pon(h, G); } o.pon(4, por(por(RT, rot(g.K.map(x => x * .4))), D.rot[4])); o.pon(5, por(por(RT, rot(g.K)), D.rot[5])); for (const h of [6, 14]) o.q[h] = D.loc[h]; o.arma();
  for (const [s, n, b] of [[1, 'LUpperArm', g.bi], [-1, 'RUpperArm', g.bd]]) { const [ad, af, co, gi = 0] = b, d = [s * Math.sin(af), -Math.sin(ad) * Math.cos(af), -Math.cos(ad) * Math.cos(af)], m = [0, -Math.cos(ad), Math.sin(ad)], q = eje(...d, gi * s), pl = uni(gira(q, sum(m, d, -pun(m, d)))), e = uni(sum(d.map(x => x * Math.cos(co)), pl, Math.sin(co))); const G = x => gira(RT, x); o.q[H[n] + 2] = D.loc[H[n] + 2]; o.miembro(n, G(d), G(e), G(pl.map(x => -x))); }
  o.arma(); for (const [s, n, p, r] of [[1, 'LThigh', g.pi, g.ri], [-1, 'RThigh', g.pd, g.rd]]) o.lleva(n, v(...p), g.rod ? res(v(...r), o.P[H[n]]) : v(...(r || [1, 0, 0])), por(por(eje(0, 0, 1, (p[4] || 0) * s), eje(1, 0, 0, p[3] || 0)), D.rot[H[n] + 2]));
  o.q[H.LToe0] = D.loc[H.LToe0]; o.q[H.RToe0] = D.loc[H.RToe0]; return o; }

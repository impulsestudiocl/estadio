// Cómo se mueve cada jugador: camino, paso, pies que se plantan sin patinar, inclinación, mirada y gestos. Todo sale del segundo de la jugada: se puede saltar a cualquier momento.
// J es mod/jugada.json: por dónde pasó cada uno, cuándo pisó Messi y cuándo tocó la pelota, medido en la transmisión.
import { NH, datos, Postura, anda, gesto, zancada, apoyo, por, inv, gira, eje, sum, res, uni, pun, lar } from './cuerpo.js';
import { GESTOS, en } from './gestos.js';
import { GENTE, INICIO, REMATE, GOL, FIN, VUELO } from './jugada.js';
const HZ = 60, DE = INICIO - .5, N = Math.ceil((FIN + .2 - DE) * HZ) + 2, TAU = Math.PI * 2, lim = (v, a, b) => Math.min(b, Math.max(a, v)), su = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mez = (a, b, k) => a + (b - a) * k, vuelta = a => a - TAU * Math.round(a / TAU), fr = x => x - Math.floor(x), T = i => DE + i / HZ, I = t => lim(Math.round((t - DE) * HZ), 0, N - 1), lista = () => new Float32Array(N);
/** curva por los puntos [segundo, valor, valor…]. mono: nunca retrocede, para el reloj de los pasos */
function curva(K, mono) {
  const C = K[0].length - 1, pe = (a, b, j) => (b[j] - a[j]) / (b[0] - a[0] || 1), m = K.map((q, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(K.length - 1, i + 1)]; return Array.from({ length: C }, (_, j) => { if (!mono || a === q || b === q) return pe(a, b, j + 1); const s = pe(a, q, j + 1), r = pe(q, b, j + 1); return s * r <= 0 ? 0 : 2 * s * r / (s + r); }); }); let i = 0;
  return t => { t = lim(t, K[0][0], K.at(-1)[0]); if (K[i][0] > t) i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, v = u * u, w = v * u; return Array.from({ length: C }, (_, j) => (2 * w - 3 * v + 1) * a[j + 1] + (w - 2 * v + u) * h * m[i][j] + (3 * v - 2 * w) * b[j + 1] + (w - v) * h * m[i + 1][j]); }; }
export const suaviza = (A, r) => { const o = new Float32Array(A.length); let s = 0; const g = Array.from({ length: 2 * r + 1 }, (_, i) => { const w = Math.exp(-(((i - r) / r) ** 2) * 3); s += w; return w; }); for (let i = 0; i < A.length; i++) { let v = 0; for (let k = -r; k <= r; k++) v += A[lim(i + k, 0, A.length - 1)] * g[k + r]; o[i] = v / s; } return o; };
export const lee = (A, t) => { const x = lim((t - DE) * HZ, 0, N - 1.001), i = x | 0; return A[i] + (A[i + 1] - A[i]) * (x - i); };
const TOB = [12, 20], CAD = [10, 18], giz = a => [0, 0, Math.sin(a / 2), Math.cos(a / 2)], rz = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
// velocidad a la que el largo del ciclo es L: con pasos cortos y seguidos las piernas se abren como al trotar aunque el cuerpo vaya a fondo
const LARGOS = Array.from({ length: 601 }, (_, i) => zancada(i * .02)), trote = L => { let a = 0, b = 600; while (b - a > 1) { const m = a + b >> 1; LARGOS[m] < L ? a = m : b = m; } return b * .02; };
// parte del paso en que conviene entrar a cada gesto, para que la pierna correcta venga adelante: [segundo del gesto, parte del ciclo]
const espejo = p => ({ c: [p.c[0], -p.c[1], p.c[2]], P: [p.P[0], -p.P[1], -p.P[2]], T: [p.T[0], -p.T[1], -p.T[2]], K: [p.K[0], -p.K[1], -p.K[2]], bi: p.bd, bd: p.bi, pi: [p.pd[0], -p.pd[1], ...p.pd.slice(2)], pd: [p.pi[0], -p.pi[1], ...p.pi.slice(2)], ri: [p.rd[0], -p.rd[1], p.rd[2]], rd: [p.ri[0], -p.ri[1], p.ri[2]] });
// poses calcadas del video, cuadro a cuadro: [segundo, hacia dónde mira, qué pies apoya, y la postura en el orden de PARTES]. La cadera viene en metros de cancha y los pies respecto de ella
const PARTES = [['c', 3], ['P', 3], ['T', 3], ['K', 3], ['pi', 5], ['pd', 5], ['bi', 4], ['bd', 4], ['ri', 3], ['rd', 3]], abre = v => { const o = {}; let i = 0; for (const [k, n] of PARTES) { o[k] = v.slice(i, i + n); i += n; } return o; };
const ALTO = Array.from({ length: NH }, (_, h) => h === 0 || h === 1 || (h >= 10 && h <= 13) || h >= 18 ? 0 : 1);

/** tramos calcados de un jugador: entre cuadros la postura corre por una curva suave */
class Calco {
  constructor(K, m) {
    K = this.K = K.map(([t, g, s, x, y, ...v]) => { const [i, f] = rz([(x - lee(m.X, t)) / m.al, (y - lee(m.Y, t)) / m.al, 0], -g - Math.PI / 2), q = [-f, i, ...v]; for (const k of [12, 17]) { q[k] += q[0]; q[k + 1] += q[1]; }
      // la rodilla se guarda como lugar y no como dirección: entre dos cuadros va derecho de uno al otro, sin dar la vuelta
      const o = gesto(m.o ??= new Postura(), abre(q)), [lx, ly, lz] = gira(por(o.G[0], datos().irot[0]), [.03, 0, 0]); for (const [k, h] of [[30, 11], [33, 19]]) { const [a, b, c] = uni(res(o.P[h + 1], o.P[h - 1])), p = sum(o.P[h], [b * lz - c * ly, c * lx - a * lz, a * ly - b * lx]); q[k] = -p[1]; q[k + 1] = p[0]; q[k + 2] = p[2]; } return [t, g, s, ...q]; }); this.tr = []; let a = 0; for (let i = 1; i <= K.length; i++) if (i === K.length || K[i][0] - K[i - 1][0] > .3) { this.tr.push([K[a][0], K[i - 1][0], a, i - 1, curva(K.slice(a, i).map(([t, g, , ...v]) => [t, g, ...v]))]); a = i; } if (m.g.queda) this.tr.at(-1)[1] = 99;
    // entra y sale de a poco, sin pisar al tramo vecino
    this.tr.forEach((q, i) => { const a = this.tr[i - 1], b = this.tr[i + 1]; q.push(a ? Math.min(.3, (q[0] - a[1]) / 2) : .3, b ? Math.min(.3, (b[0] - q[1]) / 2) : .3); }); }
  tramo(t) { for (const q of this.tr) if (t > q[0] - q[5] && t < q[1] + q[6]) return q; return null; }
  /** cuánto manda la pose calcada en el segundo t */
  peso(t) { const q = this.tramo(t); return q ? su(q[0] - q[5], q[0], t) * su(q[1] + q[6], q[1], t) : 0; }
  // promedio de tres instantes a 20 ms: quita el golpecito al pisar y al despegar, y el pie plantado sigue quieto
  pose(t) { const f = this.tramo(t)[4], a = f(t - .02), b = f(t + .02), v = f(t).map((z, i) => (a[i] + 2 * z + b[i]) / 4); return [v[0], { ...abre(v.slice(1)), rod: 1 }]; } }

export class Movida {
  constructor(J, ya = true) { if (ya) for (const _ of this.partes(J)); }
  /** lo mismo que new Movida, en pedazos de unos 8 ms: entre uno y otro la página sigue dibujando */
  static async crea(J, libre) { const m = new Movida(J, false); let t = performance.now(); for (const _ of m.partes(J)) if (performance.now() - t > 8) { await libre(); t = performance.now(); } return m; }
  *partes(J) {
    this.o = new Postura(); this.a = new Postura(); this.gs = new Postura(); this.J = J; this.zm = Float32Array.from({ length: 50 }, (_, i) => { let z = 0; for (let k = 0; k < 12; k++) z += anda(this.a, Math.max(.3, i / 4), k / 12, 0).c[2] / 12; return z; });
    this.M = GENTE.map((g, j) => {
      const n = J.ids.indexOf(g.id), X = lista(), Y = lista(), f = curva(n < 0 ? g.K : (([x, y]) => { let a = 0, b = 0; return x.map((v, i) => [J.t0 + i * J.dt, (a += v) / 100, (b += y[i]) / 100]); })(J.xy[n])); for (let i = 0; i < N; i++) [X[i], Y[i]] = f(T(i));
      const ev = (g.gestos || []).map(([n, t, h, m, r = 1]) => { const G = GESTOS[n], a = h == null ? t + G.k[0][0] / r : t, b = h == null ? t + G.k.at(-1)[0] / r : h; return { n, G, t, m, r, a, b, fin: b + G.sale, ini: a - G.entra }; });
      return { g, j, al: g.alto || 1, X: suaviza(X, 3), Y: suaviza(Y, 3), ev }; });
    yield; this.aparta(); yield; for (const m of this.M) if (J.calco?.[m.g.id]) { m.cal = new Calco(J.calco[m.g.id], m); yield; } this.P = [0, 1, 2].map(lista); const q = J.toques.map(([t, p, x, y, f]) => [t, x, y, p, f]); this.rueda(q); for (const m of this.M) { this.ritmo(m); yield; } this.toca(q); yield; this.Pm = this.P.map(a => suaviza(a, 12)); for (const m of this.M) { this.hunde(m); yield; }
    const me = this.M[0]; this.C = [me.X, me.Y].map((A, e) => suaviza(Float32Array.from({ length: N }, (_, i) => { const t = T(i); return mez(A[i], this.P[e][i], mez(.42, .7, su(REMATE - .5, REMATE, t)) * (1 - su(GOL + .3, GOL + 1.0, t))); }), 26)); }
  /** nadie queda metido dentro de otro: si dos se juntan de más, se abren. Messi no se mueve de su camino */
  aparta() {
    const M = this.M, D = M.map(() => [lista(), lista()]); for (let i = 0; i < N; i++) for (let a = 0; a < M.length; a++) for (let b = a + 1; b < M.length; b++) { const dx = M[b].X[i] - M[a].X[i], dy = M[b].Y[i] - M[a].Y[i], d = Math.hypot(dx, dy); if (d < .56) { const f = Math.min(.4, .56 - d) / (d || 1), k = a ? .5 : 0; D[a][0][i] -= dx * f * k; D[a][1][i] -= dy * f * k; D[b][0][i] += dx * f * (1 - k); D[b][1][i] += dy * f * (1 - k); } }
    M.forEach((m, j) => { const [x, y] = D[j].map(d => suaviza(d, 14)); for (let i = 0; i < N; i++) { m.X[i] += x[i]; m.Y[i] += y[i]; } }); }
  /** velocidad, hacia dónde mira, hacia dónde van las piernas y en qué parte del paso está, 60 veces por segundo */
  ritmo(m) {
    const { X, Y, g } = m, V = lista(), R = lista(), D = lista(), S = lista(), F = lista(), A = lista(), L = lista(), Mv = lista(), W = lista(), Z = lista(), [px, py] = this.P, me = this.M[0], gi = g.giro && curva(g.giro), fg = gi && g.giro.at(-1)[0];
    let r = 0, d = 0;
    for (let i = 0; i < N; i++) {
      const a = Math.max(0, i - 2), b = Math.min(N - 1, i + 2), h = HZ / (b - a), vx = (X[b] - X[a]) * h, vy = (Y[b] - Y[a]) * h, v = V[i] = Math.hypot(vx, vy), t = T(i), q = g.messi ? 0 : su(GOL + .2, GOL + .8, t), al = Math.atan2(mez(py[i], me.Y[i], q) - Y[i], mez(px[i], me.X[i], q) - X[i]), k = g.messi ? 1 : g.eq === 'p' ? 0 : t > GOL + .3 ? su(.8, 2, v) : su(2.2, 4.2, v);
      let o = Math.atan2(mez(Math.sin(al), vy / (v || 1), k), mez(Math.cos(al), vx / (v || 1), k)); if (gi) o += vuelta(gi(t)[0] - o) * (1 - su(fg - .3, fg + .5, t)); if (i && g.messi && t > 5 && v < .5) o = r;
      if (i) { o = r + vuelta(o - r); r += lim(o - r, -.11, .11); } else r = o; R[i] = r; Mv[i] = v > .15 ? Math.atan2(vy, vx) : NaN; }
    m.R = suaviza(R, 11); m.V = suaviza(V, 5); if (m.cal) for (let i = 0; i < N; i++) { const t = T(i), k = m.cal.peso(t); if (k > 0) m.R[i] += vuelta(m.cal.pose(t)[0] - m.R[i]) * k; } let at = 1; for (let i = 0; i < N; i++) { let e = isNaN(Mv[i]) ? 0 : vuelta(Mv[i] - m.R[i]); if (at > 0 ? Math.abs(e) > 1.95 : Math.abs(e) < 1.2) at = -at; S[i] = at; if (at < 0) e = vuelta(e - Math.PI); d = lim(e, -.95, .95) * su(.2, .8, m.V[i]); D[i] = d * (1 - (m.cal?.peso(T(i)) || 0)); }
    m.D = suaviza(D, 9); m.S = suaviza(S, 7);
    // reloj de los pasos: el de Messi sale de las pisadas que se ven en el video; el de los demás, de su velocidad
    const corto = v => mez(1, g.paso || .82, su(1.6, 3.2, v)); let f = fr(m.j * .37); for (let i = 0; i < N; i++) { const v = m.V[i], a = Math.max(0, i - 4), b = Math.min(N - 1, i + 4); if (v > .12) f += m.S[i] * v / HZ / (zancada(v) * corto(v)); F[i] = f; A[i] = (m.V[b] - m.V[a]) * HZ / (b - a); const q = isNaN(Mv[a]) || isNaN(Mv[b]) ? 0 : vuelta(Mv[b] - Mv[a]) * HZ / (b - a); L[i] = lim(q * v / 9.8, -.6, .6) * su(1, 3, v); }
    m.A = suaviza(A, 14); m.L = suaviza(L, 26); m.F = F;
    if (g.messi) { const pa = this.J.pasos, K = pa.map(([p, t], n) => [t, (pa[0][0] === 'd' ? .5 : 0) + n * .5 + apoyo(m.V[I(t)])[0]]), q = curva(K, true), i0 = I(K[0][0]), i1 = I(K.at(-1)[0]), a = K[0][1] - F[i0], b = K.at(-1)[1] - F[i1]; for (let i = 0; i < N; i++) F[i] = i < i0 ? F[i] + a : i > i1 ? F[i] + b : q(T(i))[0]; }
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 5), b = Math.min(N - 1, i + 5), v = m.V[i], ci = Math.abs(F[b] - F[a]) * HZ / (b - a); W[i] = ci < .2 ? v : mez(v, lim(trote(v / ci), v * .5, v * 1.15), su(1.3, 2.2, v)); const w = Math.max(.3, W[i]); Z[i] = ci < .2 ? 1 : lim((w / zancada(w) / ci) ** 2, .25, 1); } m.W = suaviza(W, 9); m.Z = suaviza(Z, 9);
    if (m.cal) this.clavaCalco(m); if (g.bulto) { const q = curva(g.bulto), B = m.B = [lista(), lista()]; for (let i = 0; i < N; i++) [B[0][i], B[1][i]] = q(T(i)); }
    // cuándo está cada pie en el suelo
    m.pie = [0, 1].map(s => { const L = [], ix = new Int16Array(N); let den = false; for (let i = 0; i < N; i++) { const [a, du] = apoyo(m.W[i]), en = fr(F[i] + s * .5 - a) < du; if (en) { if (!den) L.push([i, i]); else L.at(-1)[1] = i; } den = en; ix[i] = en ? L.length - 1 : -L.length - 1; } return { L, ix, mem: [], aj: [] }; }); }
  /** dónde queda fija la punta de cada pie en los apoyos calcados: el promedio de los cuadros en que pisa, sin los de las puntas donde todavía viene llegando o ya se fue */
  clavaCalco(m) {
    m.pines = [0, 1].map(s => { const L = []; let g = []; const cierra = () => { const c = [1, 2].map(e => g.map(q => q[e]).sort((a, b) => a - b)[g.length >> 1]), lejos = q => q && Math.hypot(q[1] - c[0], q[2] - c[1]) > .06; while (lejos(g[0])) g.shift(); while (lejos(g.at(-1))) g.pop(); if (g.length > 1) L.push([g[0][0], g.at(-1)[0], ...[1, 2].map(e => g.reduce((a, q) => a + q[e], 0) / g.length)]); g = []; }; for (const [t, gi, su_, ...v] of m.cal.K) { if (!(su_ >> s & 1) || g.length && t - g.at(-1)[0] > .2) cierra(); if (su_ >> s & 1) { const p = rz(gesto(this.gs, abre(v)).P[TOB[s] + 1], gi + Math.PI / 2); g.push([t, lee(m.X, t) + p[0] * m.al, lee(m.Y, t) + p[1] * m.al]); } } cierra(); return L; }); }
  /** cuánto tiene que bajar la cadera para que las piernas lleguen a cada pisada. Se mira solo al pisar y al despegar, y se reparte suave entre medio */
  hunde(m) {
    const A = lista(); for (const s of [0, 1]) for (const [a, b] of m.pie[s].L) for (const i of [a, b]) { const t = T(i), o = this.paso(this.gs, m, t), th = lee(m.R, t) + lee(m.D, t) + Math.PI / 2, e = this.corre(m, s, t, o.P[TOB[s] + 1]), l = rz([e[0] / m.al, e[1] / m.al, 0], -th), p = o.P[TOB[s]], h = o.P[CAD[s]], L = datos()[s ? 'RThigh' : 'LThigh'], mx = (L.l1 + L.l2) * .985, dx = p[0] + l[0] - h[0], dy = p[1] + l[1] - h[1], z = h[2] - p[2], q = Math.sqrt(Math.max(0, mx * mx - dx * dx - dy * dy)), f = lim(z - q, 0, .13); for (let k = Math.max(0, i - 7); k <= Math.min(N - 1, i + 7); k++) A[k] = Math.max(A[k], f); } m.H = suaviza(A, 13); }
  /** postura de carrera pura, sin correcciones. Con pasos seguidos el cuerpo rebota menos */
  paso(o, m, t) { const w = lee(m.W, t); anda(o, w, lee(m.F, t), t + m.j * .61); const q = lim(w * 4, 0, 48.9), i = q | 0, z = mez(this.zm[i], this.zm[i + 1], q - i); o.c[2] = z + (o.c[2] - z) * lee(m.Z, t); return o.arma(); }
  mundo(m, p, t, gi = 0) { const q = rz(p, lee(m.R, t) + lee(m.D, t) + gi + Math.PI / 2); return [lee(m.X, t) + q[0] * m.al, lee(m.Y, t) + q[1] * m.al, q[2] * m.al]; }
  /** dónde queda clavada la punta del pie en el apoyo k (el talón se levanta solo al final), y cuánto se aparta la carrera pura de ese punto al pisar y al despegar */
  clava(m, s, k) { const q = m.pie[s]; if (k < 0 || k >= q.L.length) return null; return q.mem[k] ??= (() => { const [a, b] = q.L[k], tm = (T(a) + T(b)) / 2, pt = t => this.mundo(m, this.paso(this.a, m, t).P[TOB[s] + 1], t), an = pt(tm), y = lee(m.R, tm) + lee(m.D, tm), e = t => { const p = pt(t); return [an[0] - p[0], an[1] - p[1], y - lee(m.R, t) - lee(m.D, t)]; }, j = q.aj[k]; if (j) { an[0] += j[0]; an[1] += j[1]; } return { an, y, e0: e(T(a)), e1: e(T(b)), a: T(a), b: T(b) }; })(); }
  corre(m, s, t, p) { const q = m.pie[s], k = q.ix[I(t)]; if (k >= 0) { const c = this.clava(m, s, k), w = this.mundo(m, p, t); return [c.an[0] - w[0], c.an[1] - w[1], c.y - lee(m.R, t) - lee(m.D, t)]; } const i = -k - 2, a = this.clava(m, s, i), b = this.clava(m, s, i + 1); if (!a && !b) return [0, 0, 0]; const u = a && b ? su(a.b, b.a, t) : 0, x = a ? a.e1 : [0, 0, 0], y = b ? b.e0 : [0, 0, 0]; if (!a) return y.map(v => v * su(b.a - .3, b.a, t)); if (!b) return x.map(v => v * su(a.b + .3, a.b, t)); return x.map((v, d) => mez(v, y[d], u)); }
  /** la postura final del jugador m en el segundo t. Queda en this.o; devuelve el giro hacia el mundo */
  arma(m, t) {
    const o = this.o, R = lee(m.R, t), D = lee(m.D, t), th = R + D + Math.PI / 2, x = lee(m.X, t), y = lee(m.Y, t), al = m.al; this.paso(o, m, t); const met = [], yaw = []; for (const s of [0, 1]) { const p = o.P[TOB[s]], e = this.corre(m, s, t, o.P[TOB[s] + 1]), l = rz([e[0] / al, e[1] / al, 0], -th); met[s] = [p[0] + l[0], p[1] + l[1], p[2]]; yaw[s] = e[2]; }
    // el tronco mira a donde mira el jugador aunque las piernas vayan de lado, y se inclina o se agacha según se vio en el video
    const le = m.B ? lee(m.B[0], t) : 0, ja = rz([1, 0, 0], -D), dob = a => eje(ja[0], ja[1], 0, a); if (m.B) { o.c[2] -= lee(m.B[1], t); o.q[0] = por(dob(le * .3), o.q[0]); o.arma(); }
    let w = 0, pi = 0; if (Math.abs(D) + Math.abs(le) > .01) { o.pon(2, por(por(giz(-D * .45), dob(le * .35)), o.G[2])); o.baja(3); o.pon(3, por(por(giz(-D * .55), dob(le * .35)), o.G[3])); o.baja(4); }
    let mira = 1; const kc = m.cal ? m.cal.peso(t) : 0; if (kc > 0) { const g = gesto(this.gs, m.cal.pose(t)[1]); g.q[0] = por(giz(-D), g.q[0]); g.c = rz(g.c, -D); const pg = [0, 1].map(s => { const p = rz(g.P[TOB[s]], -D), f = m.pines?.[s].find(q => t > q[0] - .05 && t < q[1] + .05); if (f) { const l = rz([(f[2] - x) / al, (f[3] - y) / al, 0], -th), u = rz(g.P[TOB[s] + 1], -D), q = su(f[0] - .05, f[0], t) * su(f[1] + .05, f[1], t); p[0] += (l[0] - u[0]) * q; p[1] += (l[1] - u[1]) * q; } return p; }); o.mez(g, kc); for (const s of [0, 1]) { met[s] = met[s].map((z, i) => mez(z, pg[s][i], kc)); yaw[s] *= 1 - kc; } w = pi = kc; o.arma(); }
    for (const e of m.ev) if (t > e.ini && t < e.fin) { const G = e.G, k = su(e.ini, G.alto ? e.a : Math.min(e.a + .02, e.b), t) * su(e.fin, e.b, t) * (1 - kc); if (k <= 0) continue; const pose = tt => { const p = en(G, tt); return e.m ? espejo(p) : p; }, hace = (q, tt) => gesto(q, pose(tt)), tg = (t - e.t) * e.r;
      // los brazos suben desde abajo por su camino natural: mezclar directo una mano en alto con una abajo la haría saltar de lado
      if (G.alto) { const p = pose(tg), q = mez(su(.12, 1, k), 1, w), br = b => [b[0] * q, mez(.28, b[1], q), mez(.6, b[2], q), (b[3] || 0) * q], e3 = v => v.map(z => z * q); o.mez(gesto(this.gs, { ...p, T: e3(p.T), K: e3(p.K), bi: br(p.bi), bd: br(p.bd) }), su(0, .6, k) * G.alto, ALTO); o.c[2] -= (G.baja || 0) * k; o.arma(); continue; }
      const g = hace(this.gs, tg);
      g.q[0] = por(giz(-D), g.q[0]); g.c = rz(g.c, -D); const pg = [0, 1].map(s => rz(g.P[TOB[s]], -D)), kp = k * (G.piernas ?? 1);
      if (G.piernas) { const c = [...o.c]; o.mez(g, k); o.c = c.map((z, i) => mez(z, g.c[i], k * (i === 2 ? 1 : .5))); } else o.mez(g, k); for (const s of [0, 1]) { met[s] = met[s].map((z, i) => mez(z, pg[s][i], kp)); yaw[s] *= 1 - kp; } w = Math.max(w, k); pi = Math.max(pi, kp); mira = Math.min(mira, 1 - k * (1 - (G.mira ?? 0))); o.arma(); }
    // se inclina hacia adentro de la curva y hacia adelante al acelerar
    { const q = 1 - w, la = lim(lee(m.L, t) * .85, -.34, .34) * q, ac = lim(lee(m.A, t) * .035, -.16, .15) * q; if (Math.abs(la) + Math.abs(ac) > .002) { const g = por(eje(1, 0, 0, ac), eje(0, -1, 0, -la)); o.c = gira(g, o.c); o.q[0] = por(g, o.q[0]); o.arma(); } }
    // cabeza: sigue la pelota hasta donde da el cuello; después del gol, a Messi
    if (m.g.messi) mira *= 1 - su(GOL + .5, GOL + 1, t); if (mira > .02) { const pq = (this.Pm || this.P).map(a => lee(a, t)), me = this.M[0], fe = m.g.messi ? 0 : su(GOL + .3, GOL + 1, t), cab = o.P[5], l = rz([(mez(pq[0], lee(me.X, t), fe) - x) / al, (mez(pq[1], lee(me.Y, t), fe) - y) / al, 0], -th), pz = mez(pq[2], 1.35, fe), dx = l[0] - cab[0], dy = l[1] - cab[1], pe = -D, ps = vuelta(Math.atan2(dx, -dy) - pe), k = mira * (1 - su(2.0, 2.9, Math.abs(ps))), gy = lim(ps, -1.05, 1.05) * k * .85 * su(.15, .75, Math.hypot(dx, dy)), gp = lim(Math.atan2(cab[2] - pz / al, Math.hypot(dx, dy)) - .06, -.5, m.g.messi ? .62 : .5) * k * .75 * (1 - kc * .6), ax = rz([1, 0, 0], pe + gy); o.pon(4, por(por(eje(ax[0], ax[1], 0, gp * .35), giz(gy * .35)), o.G[4])); o.baja(5); o.pon(5, por(por(eje(ax[0], ax[1], 0, gp * .65), giz(gy * .65)), o.G[5])); o.baja(6); }
    if (m.H) { o.c[2] -= lee(m.H, t) * (1 - pi); o.arma(); }
    for (const s of [0, 1]) { const n = s ? 'RThigh' : 'LThigh', c = CAD[s], h = o.P[c], ro = o.P[c + 1], to = o.P[c + 2], e = uni(res(to, h)), q = res(ro, h); const po = sum(sum(q, e, -pun(q, e)), gira(o.G[c], gira(datos().irot[c], [0, -1, 0])), .06); const gp = por(giz(yaw[s]), o.G[c + 2]), r = res([met[s][0], met[s][1], Math.max(met[s][2], .05)], h), g = datos()[n], z = lar(r) / (g.l1 + g.l2) - .95; /* la pierna calcada no llega a trabarse derecha: así la rodilla no salta al despegar */ o.lleva(n, sum(h, r, z > 0 ? 1 - kc * (z - .045 * (1 - Math.exp(-z / .045))) / (z + .95) : 1), po, gp); }
    // las manos se apoyan en el pasto, no lo atraviesan
    for (const [n, c] of [['LUpperArm', 7], ['RUpperArm', 15]]) { const p = o.P[c + 2]; if (p[2] < .05) { const h = o.P[c], q = res(o.P[c + 1], h), e = uni(res(p, h)), po = sum(q, e, -pun(q, e)); po[2] += .06; o.lleva(n, [p[0], p[1], .05], po, o.G[c + 2]); } }
    return th; }
  donde(t) { return [lee(this.P[0], t), lee(this.P[1], t), lee(this.P[2], t)]; }
  mira(t) { return [lee(this.C[0], t), lee(this.C[1], t)]; }
  /** punta del pie s del jugador m, en el mundo, con a metros más adelante */
  punta(m, s, t, a = .15) { const th = this.arma(m, t), f = this.o.P[TOB[s]], p = this.o.P[TOB[s] + 1], q = rz(p, th), d = rz(res(p, f), th), l = Math.hypot(d[0], d[1]) || 1; return [lee(m.X, t) + q[0] * m.al + d[0] / l * a, lee(m.Y, t) + q[1] * m.al + d[1] / l * a, q[2] * m.al]; }
  /** los toques se midieron con unos 20 cm de error: corre un poco el pie, y la pelota sale justo de la punta */
  toca(q) {
    const xa = this.M.find(m => m.g.id === 'xa'); this.err = []; for (const k of q) { if (k[3] === '-') continue; const [t, x, y, p] = k, m = p === 'x' ? xa : this.M[0], s = p === 'i' ? 0 : 1, pie = m.pie[s], n = pie.L.findIndex(([a, b]) => T(a) > t - .11 && T(a) < t + .13), suelto = !m.ev.some(e => !e.G.alto && t > e.ini && t < e.fin); let w = this.punta(m, s, t), dx = x - w[0], dy = y - w[1], l = Math.hypot(dx, dy); if (n >= 0 && suelto) { const f = Math.min(1, .24 / l); pie.aj[n] = [dx * f, dy * f]; pie.mem[n] = undefined; w = this.punta(m, s, t); } this.err.push([t, p, +l.toFixed(2), n >= 0 && suelto]); dx = x - w[0]; dy = y - w[1]; l = Math.hypot(dx, dy); const f = Math.min(1, .07 / (l || 1)); k[1] = w[0] + dx * f; k[2] = w[1] + dy * f; } this.rueda(q); }
  /** la pelota: rueda de toque en toque perdiendo velocidad (lo que frenó en cada tramo del video, o un cuarto), y después del remate vuela al arco */
  rueda(q) {
    const [px, py, pz] = this.P, a = q[0], K = [[DE, a[1] + .15, a[2] + 3.3], ...q], u = q.at(-1), vu = curva([[REMATE, u[1], u[2], .13], ...VUELO]); let k = 0; for (let i = 0; i < N; i++) { const t = T(i); if (t >= REMATE) { [px[i], py[i], pz[i]] = vu(t); pz[i] = Math.max(.11, pz[i]); continue; } while (k < K.length - 2 && t >= K[k + 1][0]) k++; const a = K[k], b = K[k + 1], v = lim((t - a[0]) / (b[0] - a[0]), 0, 1), s = v + (a[4] ?? .25) * (v - v * v); px[i] = mez(a[1], b[1], s); py[i] = mez(a[2], b[2], s); pz[i] = .11; } }
}
export { HZ, N };

// Geometría del estadio. No depende de three: la misma función alimenta a la página y al horneado de luz en Blender.
// Ejes: x a lo largo de la cancha (Gol Nord en +x), y hacia la Tribuna, z arriba. Metros.
const PI = Math.PI, H = PI / 2;

// ---------- La curva: tres arcos tangentes por cuadrante (lateral, esquina, gol) ----------
export const HX = 62.5, HY = 41.5;
const R1 = 300, R3 = 150, RC = 20;
const Y1 = HY - R1, X3 = HX - R3;
const [CX, CY] = (() => {
  const a = R1 - RC, b = R3 - RC, dx = X3, dy = -Y1, L = Math.hypot(dx, dy), u = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(a * a - u * u);
  const mx = dx / L * u, my = Y1 + dy / L * u, nx = -dy / L, ny = dx / L, p = [mx + h * nx, my + h * ny], q = [mx - h * nx, my - h * ny];
  return p[0] + p[1] > q[0] + q[1] ? p : q;
})();
const TG = Math.atan2(CY, CX - X3), TL = Math.atan2(CY - Y1, CX); // ángulos donde cambia de arco
/** punto a distancia d de la primera fila, según el ángulo de la normal (0 = Gol Nord, 90° = Tribuna) */
export function punto(t, d, o = [0, 0]) {
  let a = t % (2 * PI); if (a < 0) a += 2 * PI;
  const q = Math.floor(a / H) % 4, b = q === 0 ? a : q === 1 ? PI - a : q === 2 ? a - PI : 2 * PI - a, c = Math.cos(b), s = Math.sin(b);
  let x, y;
  if (b < TG) { x = X3 + (R3 + d) * c; y = (R3 + d) * s; } else if (b > TL) { x = (R1 + d) * c; y = Y1 + (R1 + d) * s; } else { x = CX + (RC + d) * c; y = CY + (RC + d) * s; }
  o[0] = q === 1 || q === 2 ? -x : x; o[1] = q > 1 ? -y : y; return o;
}
/** largo de arco desde θ=0 dentro del primer cuadrante */
const S1 = (b, d) => b < TG ? (R3 + d) * b : (R3 + d) * TG + (b < TL ? (RC + d) * (b - TG) : (RC + d) * (TL - TG) + (R1 + d) * (b - TL));
export const cuarto = d => S1(H, d);
export function largo(t, d) { const n = Math.floor(t / H), r = t - n * H, Q = cuarto(d); return n * Q + ((n & 1) ? Q - S1(H - r, d) : S1(r, d)); }
export function angulo(s, d) {
  const Q = cuarto(d), n = Math.floor(s / Q + 1e-9); let r = s - n * Q; if (n & 1) r = Q - r;
  const a = (R3 + d) * TG, b = a + (RC + d) * (TL - TG), t = r < a ? r / (R3 + d) : r < b ? TG + (r - a) / (RC + d) : TL + (r - b) / (R1 + d);
  return n * H + ((n & 1) ? H - t : t);
}
export const DREF = 30;
/** posición 0..1 alrededor del estadio, y su versión reflejada 0..1 por cuadrante (para el mapa de luz) */
export const vuelta = t => largo(t, DREF) / (4 * cuarto(DREF));
export const espejo = t => { const v = vuelta(t) * 4, n = Math.floor(v), r = v - n; return n & 1 ? 1 - r : r; };

// ---------- Graderías ----------
const filas = (n, d0, z0, fondo, r0, r1) => { const f = []; let z = z0; for (let i = 0; i < n; i++) { f.push({ d: d0 + i * fondo, z, fondo }); z += r0 + (r1 - r0) * i / (n - 1); } f.fin = { d: d0 + n * fondo, z }; return f; };
export const G = [
  { n: 1, sectores: 36, filas: filas(25, 0, 1.15, .76, .28, .41), vom: null, base: 101 },
  { n: 2, sectores: 44, filas: filas(31, 17.6, 12.4, .78, .42, .52), vom: { r: 10, k: 5, w: 1.5 }, base: 201 },
  { n: 3, sectores: 56, filas: filas(28, 39.5, 33.4, .78, .54, .62), vom: { r: 7, k: 4, w: 1.5 }, base: 301 },
];
export const PAS = .6, BUT = .5; // medio pasillo y ancho de butaca
for (const g of G) { g.dm = (g.filas[0].d + g.filas.fin.d) / 2; const L = 4 * cuarto(g.dm); g.pas = Array.from({ length: g.sectores }, (_, i) => angulo((i + .5) / g.sectores * L, g.dm)); } // pasillo i: entre el sector i y el i+1
export const conVom = (g, i) => { if (!g.vom) return false; const m = g.sectores / 4, q = Math.floor((i + .5) / m), r = i - q * m, j = q & 1 ? m - 1 - r : r; return (j & 1) === 1; };
/** sector i: entre pasillos i-1 e i. Tramo de la fila r ocupado por butacas: [largo inicial, largo final] */
export function tramo(g, i, r) {
  const f = g.filas[r], n = g.sectores, a = (i + n - 1) % n, d = f.d + .5, P = 4 * cuarto(d); let s0 = largo(g.pas[a], d), s1 = largo(g.pas[i], d); if (s1 < s0) s0 -= P;
  const en = k => g.vom && conVom(g, k) && r >= g.vom.r && r < g.vom.r + g.vom.k ? g.vom.w + .12 : PAS; return [s0 + en(a), s1 - en(i), d];
}
export const butacas = (g, i, r) => { const [a, b] = tramo(g, i, r); return Math.floor((b - a) / BUT); };
/** centro del piso, normal hacia la cancha y ángulo de una butaca (c = 0..n-1) */
export function butaca(g, i, r, c) {
  const [a, b, d] = tramo(g, i, r), n = Math.floor((b - a) / BUT), s = a + (c + .5) * (b - a) / n, t = angulo((s + 4 * cuarto(d)) % (4 * cuarto(d)), d), p = punto(t, d);
  return { x: p[0], y: p[1], z: g.filas[r].z, t, n };
}
export const zona = t => { const [x, y] = punto(t, 10), a = Math.abs(x), b = Math.abs(y); return b > 47 && a < 50 ? (y > 0 ? 'Tribuna' : 'Lateral') : a > 66 && b < 31 ? (x > 0 ? 'Gol Nord' : 'Gol Sud') : 'Corner'; };
export const central = t => { const [x, y] = punto(t, 10); return Math.abs(y) > 47 && Math.abs(x) < 24; };

// ---------- Constructor de mallas ----------
export class Malla {
  constructor(extra = {}) { this.p = []; this.n = []; this.c = []; this.i = []; this.x = {}; for (const k in extra) this.x[k] = []; }
  get nv() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz, c, e) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c); if (e) for (const k in e) this.x[k].push(...e[k]); return this.nv - 1; }
  q(a, b, c, d) { // la cara se orienta sola según la normal guardada
    const p = this.p, n = this.n, A = a * 3, B = b * 3, C = c * 3, D = d * 3, ux = p[C] - p[A], uy = p[C + 1] - p[A + 1], uz = p[C + 2] - p[A + 2], vx = p[D] - p[B], vy = p[D + 1] - p[B + 1], vz = p[D + 2] - p[B + 2];
    if ((uy * vz - uz * vy) * n[A] + (uz * vx - ux * vz) * n[A + 1] + (ux * vy - uy * vx) * n[A + 2] >= 0) this.i.push(a, b, c, a, c, d); else this.i.push(a, c, b, a, d, c);
  }
}

// Colores base (id de material)
export const M = { horm: 0, escal: 1, blanco: 2, oscuro: 3, borde: 4, techo: 5, muro: 6, vidrio: 7, led: 8, metal: 10, calida: 13, tenue: 14, lama: 15, canto: 16, terraza: 17, hueco: 18 };

// ---------- Perfil barrido: cada tramo recto lleva su franja propia en el mapa de luz ----------
const T1 = G[0].filas, T2 = G[1].filas, T3 = G[2].filas, e1 = T1.fin, e2 = T2.fin, e3 = T3.fin, z1 = T1[24].z, z2 = T2[30].z, z3 = T3[27].z;
/** terrazas voladas de la fachada, de abajo hacia arriba: piso z, borde e, muro del fondo b y altura s donde nacen las lamas */
export const NIV = [{ z: 17.2, e: 73.6, b: 53.5, s: 5.8 }, { z: 31, e: 75, b: 60.2, s: 21.4 }, { z: 45.4, e: 75.8, b: 62.6, s: 35.4 }];
export const COR = { d: 62.9, z: 50.6 }, VIP = { d: 43.4, z0: 27.75, z1: 31.7 };
const PERFIL = [];
const L = (m, ...pts) => { for (let i = 0; i < pts.length - 1; i++) PERFIL.push({ m, a: pts[i], b: pts[i + 1] }); };
// 1a gradería: antepecho, pasillo delantero y explanada trasera
L(M.muro, [-1.3, 0], [-1.3, 2.1], [-1.12, 2.1], [-1.12, 1.15]); L(M.horm, [-1.12, 1.15], [0, 1.15]);
L(M.horm, [e1.d, z1], [25, z1]); L(M.muro, [25, z1], [25, 13.6]); L(M.tenue, [25, 13.6], [16.5, 11.3]);
// 2a
L(M.led, [16.4, 11.3], [16.4, 13.45]); L(M.muro, [16.4, 13.45], [16.58, 13.45], [16.58, 12.4]); L(M.horm, [16.58, 12.4], [17.6, 12.4]);
L(M.horm, [e2.d, z2], [43.4, z2]); L(M.muro, [43.4, z2], [43.4, VIP.z0]); L(M.vidrio, [43.4, VIP.z0], [43.4, VIP.z1]); L(M.oscuro, [43.4, VIP.z1], [43.4, 32.4]); L(M.techo, [43.4, 32.4], [38.4, 32.4]);
// 3a
L(M.led, [38.3, 32.4], [38.3, 34.45]); L(M.muro, [38.3, 34.45], [38.48, 34.45], [38.48, 33.4]); L(M.horm, [38.48, 33.4], [39.5, 33.4]);
L(M.horm, [e3.d, z3], [COR.d, z3]); L(M.blanco, [COR.d, z3], [COR.d, COR.z], [COR.d + .4, COR.z]); L(M.hueco, [COR.d + .4, COR.z], [COR.d + .4, NIV[2].z]);
// fachada: tres terrazas con el borde blanco y, debajo de cada una, la panza de lamas azulgrana
for (let k = 2; k >= 0; k--) { const { z, e, b, s } = NIV[k], ar = k === 2 ? COR.d + .4 : NIV[k + 1].b; L(M.terraza, [ar, z], [e - .4, z]); L(M.canto, [e - .4, z], [e - .4, z + .28], [e, z + .28], [e + .16, z - .3], [e - .1, z - .95]); L(M.lama, [e - .1, z - .95], [b, s]); L(M.hueco, [b, s], [b, k ? NIV[k - 1].z : 0]); }

// ---------- Techo ----------
/** alto de la membrana según la distancia: una lente que nace en el aro de afuera y sube hasta el anillo interior */
const ZT = [[21, 62.4], [28, 62.7], [37, 62.3], [47, 61.1], [57, 59.3], [66, 57.1], [73.6, 54.7]];
export function zTecho(d) { let i = 1; while (i < ZT.length - 1 && d > ZT[i][0]) i++; const q = k => ZT[Math.max(0, Math.min(ZT.length - 1, k))], a = q(i - 2), b = q(i - 1), c = q(i), e = q(i + 1), t = (d - b[0]) / (c[0] - b[0]), m0 = (c[1] - a[1]) / (c[0] - a[0] || 1) * (c[0] - b[0]), m1 = (e[1] - b[1]) / (e[0] - b[0] || 1) * (c[0] - b[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * m1; }
export const TECHO = { gajos: 96, din: 23.4, dcl: 36.5, dex: 73.6, dint: 66 }, ANILLO = { d: 21.6, z0: 58.3, z1: 61.6 };
export const FILAS_LUZ = {}; // fila de cada gradería → franjas del mapa
export const MAPA = { w: 2048, h: 0 };
{ let v = 0; const pon = (n) => { const a = v; v += n; return [a, n]; };
  for (const s of PERFIL) { const l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); s.l = l; s.px = pon(Math.max(3, Math.min(48, Math.round(l * 7)))); }
  for (const g of G) g.px = g.filas.map(() => ({ h: pon(5), c: pon(3) })); // huella y contrahuella
  MAPA.h = v; }
/** v del mapa: k=0..1 dentro de la franja. Para hornear cubre los píxeles completos; en la página queda medio píxel adentro y no se mezcla con la vecina. */
const vv = (px, k, hornea) => hornea ? (px[0] + px[1] * k) / MAPA.h : (px[0] + .5 + (px[1] - 1) * k) / MAPA.h;
const uu = (t, hornea) => { const e = espejo(t); return hornea ? e : (.5 + e * (MAPA.w - 1)) / MAPA.w; };

/** la fachada no se ve desde ningún asiento: guarda su lugar en el mapa de luz, pero no se construye */
const FUERA = new Set([M.lama, M.canto, M.terraza, M.hueco]);
/** Un cuadrante completo de hormigón. `m` recibe pos, normal, material, luz (uv del mapa) y met (coordenadas en metros para el grano) */
export function estructura(hornea = false) {
  const m = new Malla({ luz: 1, met: 1 }), o = [0, 0];
  const fran = (mat, d0, z0, d1, z1, t0, t1, px, seg, k0 = 0, k1 = 1) => { // cinta entre dos ángulos
    const L_ = Math.hypot(d1 - d0, z1 - z0) || 1, nd = -(z1 - z0) / L_, nz = (d1 - d0) / L_; let pa = -1, pb = -1;
    for (let i = 0; i <= seg; i++) {
      const t = t0 + (t1 - t0) * i / seg, c = Math.cos(t), s = Math.sin(t), u = uu(Math.min(t, H - 1e-9), hornea), sm = largo(t, (d0 + d1) / 2);
      punto(t, d0, o); const a = m.v(o[0], o[1], z0, nd * c, nd * s, nz, mat, { luz: [u, vv(px, k0, hornea)], met: [sm, 0] }); punto(t, d1, o); const b = m.v(o[0], o[1], z1, nd * c, nd * s, nz, mat, { luz: [u, vv(px, k1, hornea)], met: [sm, L_] });
      if (pa >= 0) m.q(pa, a, b, pb); pa = a; pb = b;
    }
  };
  const segs = (t0, t1, d) => Math.max(1, Math.ceil((t1 - t0) / H * (d > 20 ? 44 : 36)));
  const cortes = [0, TG, TL, H];
  for (const s of PERFIL) if (hornea || !FUERA.has(s.m)) for (let k = 0; k < 3; k++) { const n = [10, 34, 16][k]; fran(s.m, s.a[0], s.a[1], s.b[0], s.b[1], cortes[k], cortes[k + 1], s.px, n); }
  for (const g of G) {
    const nq = g.sectores / 4;
    g.filas.forEach((f, r) => {
      const zn = r + 1 < g.filas.length ? g.filas[r + 1].z : f.z, d1 = f.d + f.fondo, px = g.px[r], dm = f.d + f.fondo / 2, w = x => x / 1;
      const dA = (t, m_) => angulo(Math.max(0, largo(t, dm) + m_), dm);
      let ini = 0;
      for (let j = 0; j <= nq; j++) { // tramo de gradas hasta el pasillo j
        const tp = j < nq ? g.pas[j] : H, hay = j < nq, v = hay && conVom(g, j) && r >= g.vom.r && r < g.vom.r + g.vom.k, an = v ? g.vom.w : PAS, fin = hay ? dA(tp, -an) : H;
        const sg = segs(ini, fin, dm); fran(M.horm, f.d, f.z, d1, f.z, ini, fin, px.h, sg); if (zn > f.z) fran(M.horm, d1, f.z, d1, zn, ini, fin, px.c, sg);
        if (hay) { const b = Math.min(H, dA(tp, an));
          if (!v) { const zm = (f.z + zn) / 2, dd = f.d + f.fondo / 2; fran(M.escal, f.d, f.z, dd, f.z, fin, b, px.h, 1, 0, .5); if (zn > f.z) { fran(M.borde, dd, f.z, dd, zm, fin, b, px.c, 1, 0, .5); fran(M.escal, dd, zm, d1, zm, fin, b, px.h, 1, .5, 1); fran(M.borde, d1, zm, d1, zn, fin, b, px.c, 1, .5, 1); } else fran(M.escal, dd, f.z, d1, f.z, fin, b, px.h, 1, .5, 1); }
          ini = b; }
      }
    });
  }
  return m;
}
/** Vomitorios de un cuadrante: caja con muros, dintel y pasillo iluminado. `son` = sonda de luz (posición alrededor, fila global) */
export const filaGlobal = (g, r) => (g.n === 1 ? 0 : g.n === 2 ? 25 : 56) + r;
export function vomitorios(t0 = 0, t1 = H) {
  const m = new Malla({ son: 1 });
  for (const g of G) if (g.vom) g.pas.forEach((t, i) => {
    if (t < t0 || t >= t1 || !conVom(g, i)) return;
    const { r, k, w } = g.vom, f = g.filas, a = f[r], c = f[r + k], R = d => punto(t, d), T = [-Math.sin(t), Math.cos(t)], N = [Math.cos(t), Math.sin(t)], u = vuelta(t), fg = filaGlobal(g, r + k + 1);
    const pt = (s, d, z) => { const p = R(d); return [p[0] + T[0] * s, p[1] + T[1] * s, z, d - a.d, z - a.z]; };
    const quad = (A, B, C, D, n, mat, ex) => { const v = [A, B, C, D].map(p => m.v(p[0], p[1], p[2], ...n, mat, { son: [u, fg, p[3], ex ? -9 : p[4]] })); m.q(...v); };
    const d0 = a.d, d1 = c.d, hondo = d1 + 4, zt = c.z - .28, up = [0, 0, 1], dn = [0, 0, -1];
    quad(pt(-w, d0, a.z), pt(w, d0, a.z), pt(w, hondo, a.z), pt(-w, hondo, a.z), up, M.horm);
    for (const s of [-1, 1]) { const n = [-T[0] * s, -T[1] * s, 0], ext = [T[0] * s, T[1] * s, 0], ww = w * s, w2 = (w + .12) * s;
      for (let q = 0; q < k; q++) { const z = f[r + q].z + 1.0 + (q ? 0 : 0), da = f[r + q].d, db = f[r + q].d + f[r + q].fondo; quad(pt(ww, da, a.z), pt(ww, db, a.z), pt(ww, db, z), pt(ww, da, z), n, M.muro); quad(pt(w2, da, f[r + q].z), pt(w2, db, f[r + q].z), pt(w2, db, z), pt(w2, da, z), ext, M.muro, 1); quad(pt(ww, da, z), pt(ww, db, z), pt(w2, db, z), pt(w2, da, z), up, M.blanco); const zp = q ? f[r + q - 1].z + 1 : a.z; quad(pt(ww, da, zp), pt(w2, da, zp), pt(w2, da, z), pt(ww, da, z), [-N[0], -N[1], 0], M.blanco); }
      quad(pt(ww, d1, a.z), pt(ww, hondo, a.z), pt(ww, hondo, zt), pt(ww, d1, zt), n, 11); }
    quad(pt(-w, d1, zt), pt(w, d1, zt), pt(w, hondo, zt), pt(-w, hondo, zt), dn, 12); quad(pt(-w, hondo, a.z), pt(w, hondo, a.z), pt(w, hondo, zt), pt(-w, hondo, zt), [-N[0], -N[1], 0], 11);
    quad(pt(-w - .12, d1, zt), pt(w + .12, d1, zt), pt(w + .12, d1, c.z + 1.0), pt(-w - .12, d1, c.z + 1.0), [-N[0], -N[1], 0], M.muro); quad(pt(-w - .12, d1 + .14, c.z), pt(w + .12, d1 + .14, c.z), pt(w + .12, d1 + .14, c.z + 1.0), pt(-w - .12, d1 + .14, c.z + 1.0), [N[0], N[1], 0], M.muro); quad(pt(-w - .12, d1, c.z + 1), pt(w + .12, d1, c.z + 1), pt(w + .12, d1 + .14, c.z + 1), pt(-w - .12, d1 + .14, c.z + 1), up, M.blanco);
  });
  return m;
}
/** Todas las butacas en arreglos planos */
export function todas() {
  let n = 0; for (const g of G) { g.ini = []; for (let i = 0; i < g.sectores; i++) { g.ini.push(n); for (let r = 0; r < g.filas.length; r++) n += butacas(g, i, r); } g.fin = n; }
  const P = new Float32Array(n * 3), A = new Float32Array(n), U = new Float32Array(n), F = new Uint8Array(n), S = new Uint16Array(n), C = new Uint8Array(n); let k = 0, ns = 0;
  for (const g of G) for (let i = 0; i < g.sectores; i++, ns++) for (let r = 0; r < g.filas.length; r++) {
    const [a, b, d] = tramo(g, i, r), q = Math.floor((b - a) / BUT), Q = 4 * cuarto(d), o = [0, 0];
    for (let c = 0; c < q; c++, k++) { const t = angulo((a + (c + .5) * (b - a) / q + Q) % Q, d); punto(t, d, o); P[k * 3] = o[0]; P[k * 3 + 1] = o[1]; P[k * 3 + 2] = g.filas[r].z; A[k] = t; U[k] = vuelta(t); F[k] = filaGlobal(g, r); S[k] = ns; C[k] = c; }
  }
  return { n, P, A, U, F, S, C };
}

// ---------- Luces: 48 grupos de focos repartidos en el anillo interior del techo ----------
export const deVuelta = u => angulo((u - Math.floor(u)) * 4 * cuarto(DREF), DREF);
export const FOCOS = Array.from({ length: 48 }, (_, k) => { const t = deVuelta((k + .5) / 48), p = punto(t, 24.4); return { x: p[0], y: p[1], z: 57.7, t, u: (k + .5) / 48 }; });
/** membrana y anillo simplificados, solo para que la luz horneada los tenga en cuenta */
export function techoSimple() {
  const m = new Malla(), o = [0, 0], n = 96, cinta = (d0, z0, d1, z1, mat) => { let pa, pb; for (let i = 0; i <= n; i++) { const t = deVuelta(i / n % 1); punto(t, d0, o); const a = m.v(o[0], o[1], z0, 0, 0, -1, mat); punto(t, d1, o); const b = m.v(o[0], o[1], z1, 0, 0, -1, mat); if (i) m.q(pa, a, b, pb); pa = a; pb = b; } };
  for (const [a, b] of [[36.5, 44], [44, 52], [52, 60], [60, 66]]) cinta(a, zTecho(a) - 1.2, b, zTecho(b) - 1.2, 0); cinta(66, 55.8, 66, 52.4, 1); cinta(66, 52.4, 74, 51, 1); cinta(74, 51, 75.9, 53, 1); cinta(75.9, 53, 73.6, 54.7, 1); cinta(21.6, 58.3, 23.4, 58.3, 1); cinta(21.6, 58.3, 21.6, 61.6, 1); return m;
}
/** de un punto del plano a [ángulo, distancia a la primera fila] */
export function inversa(x, y) {
  const a = Math.abs(x), b = Math.abs(y), l = Math.atan2(b - Y1, a), g = Math.atan2(b, a - X3); let t, d;
  if (l >= TL) { t = l; d = Math.hypot(a, b - Y1) - R1; } else if (a > X3 && g <= TG) { t = g; d = Math.hypot(a - X3, b) - R3; } else { t = Math.atan2(b - CY, a - CX); d = Math.hypot(a - CX, b - CY) - RC; }
  return [x < 0 ? (y < 0 ? PI + t : PI - t) : (y < 0 ? 2 * PI - t : t), d];
}

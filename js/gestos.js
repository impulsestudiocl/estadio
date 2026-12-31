// Gestos de fútbol, cuadro a cuadro clave. Cada uno: [segundo, postura]. Lo que no se nombra sigue como venía. Ver gesto() en cuerpo.js para el significado de cada letra.
const BASE = { c: [0, 0, .88], P: [0, 0, 0], T: [0, 0, 0], K: [0, 0, 0], bi: [0, .28, .4, 0], bd: [0, .28, .4, 0], pi: [0, .10, .10, 0, .1], pd: [0, -.10, .10, 0, .1], ri: [1, .15, 0], rd: [1, -.15, 0] };
export const GESTOS = {
  // portero esperando, piernas abiertas y manos listas
  guardia: { entra: .5, sale: .25, mira: 1, k: [[0, { c: [0, 0, .70], P: [.18, 0, 0], T: [.36, 0, 0], K: [-.38, 0, 0], pi: [.02, .27, .10, .1, .35], pd: [.02, -.27, .10, .1, .35], bi: [.55, .5, .95, 0], bd: [.55, .5, .95, 0], ri: [1, .45, 0], rd: [1, -.45, 0] }]], piernas: .55 },
  // solo tronco y brazos: las piernas siguen corriendo
  acecha: { entra: .4, sale: .3, alto: 1, baja: .085, k: [[0, { T: [.40, 0, 0], K: [-.3, 0, 0], bi: [.25, .75, .75, 0], bd: [.25, .75, .75, 0] }]] },
  brazos: { entra: .25, sale: .3, alto: 1, baja: .07, k: [[0, { T: [.22, 0, 0], K: [-.1, 0, 0], bi: [.25, 1.35, .15, 0], bd: [.25, 1.35, .15, 0] }]] },
  festeja: { entra: .35, sale: .5, alto: 1, k: [[0, { T: [-.08, 0, 0], K: [-.2, 0, 0], bi: [2.65, .45, .25, 0], bd: [2.75, .40, .20, 0] }], [.7, { T: [.02, 0, .12], bi: [2.45, .60, .45, 0], bd: [2.9, .30, .12, 0] }], [1.4, { T: [-.08, 0, -.1], bi: [2.8, .38, .15, 0], bd: [2.5, .55, .4, 0] }]], vuelta: 2.1 },
  dedo: { entra: .3, sale: .4, alto: 1, k: [[0, { T: [-.04, 0, 0], K: [-.25, 0, 0], bi: [.2, .5, 1.2, 0], bd: [2.7, .25, .12, 0] }]] },
  abraza: { entra: .35, sale: .4, alto: 1, k: [[0, { T: [.16, 0, 0], K: [.05, .1, 0], bi: [1.35, .42, .65, .5], bd: [1.5, .35, .75, .5] }]] },
  lamenta: { entra: .6, sale: .6, alto: 1, k: [[0, { T: [.05, 0, 0], K: [.18, 0, 0], bi: [2.15, .85, 2.25, .3], bd: [2.15, .85, 2.25, .3] }]] },
  protesta: { entra: .4, sale: .5, alto: 1, k: [[0, { T: [-.02, 0, 0], K: [0, 0, 0], bi: [.55, .75, .55, 0], bd: [.55, .75, .55, 0] }]] },
  senala: { entra: .35, sale: .5, alto: 1, k: [[0, { bi: [1.45, .15, .05, 0], bd: [.1, .25, .3, 0] }]] },
};
for (const g of Object.values(GESTOS)) { let a = BASE; g.k = g.k.map(([t, p]) => [t, a = { ...a, ...p }]); if (g.vuelta) g.k.push([g.vuelta, g.k[0][1]]); }
const CL = Object.keys(BASE);
/** postura del gesto en el segundo t, con curva suave entre cuadros clave */
export function en(g, t) {
  const K = g.k; if (g.vuelta) t = ((t % g.vuelta) + g.vuelta) % g.vuelta; if (K.length === 1 || t <= K[0][0]) return K[0][1]; if (t >= K.at(-1)[0]) return K.at(-1)[1];
  let i = 0; while (t > K[i + 1][0]) i++; const c = g.vuelta, z = K.length, [t0, a] = K[i], [t1, b] = K[i + 1], h = t1 - t0, u = (t - t0) / h, [tp, p] = i ? K[i - 1] : c ? [K[z - 2][0] - c, K[z - 2][1]] : K[0], [tn, n] = i + 2 < z ? K[i + 2] : c ? [K[1][0] + c, K[1][1]] : K[z - 1], u2 = u * u, u3 = u2 * u, o = {}, an = i || c, si = i + 2 < z || c;
  const pend = (d, l, m) => l * d <= 0 ? 0 : Math.sign(d) * Math.min(Math.abs(m), 3 * Math.min(Math.abs(d), Math.abs(l))); // sin pasarse de largo entre dos cuadros clave
  for (const c of CL) o[c] = a[c].map((x, j) => { const y = b[c][j], d = (y - x) / h, m0 = an ? pend(d, (x - p[c][j]) / (t0 - tp), (y - p[c][j]) / (t1 - tp)) : d, m1 = si ? pend(d, (n[c][j] - y) / (tn - t1), (n[c][j] - x) / (tn - t0)) : 0; return (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * y + (u3 - u2) * h * m1; }); return o; }

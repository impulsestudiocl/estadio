// Las 81.782 butacas y los 136 sectores, sin nada de 3D: lo usan la portada y el mapa desde el primer momento.
import { G, angulo, cuarto, todas } from './geo.js';
export const D = todas(), NS = 136;
const TAU = Math.PI * 2;
export const sectores = []; { let s = 0, b = 0; for (const g of G) { for (let i = 0; i < g.sectores; i++, s++) { const fin = i + 1 < g.sectores ? g.ini[i + 1] : g.fin; const a = g.pas[(i + g.sectores - 1) % g.sectores] - (i ? 0 : TAU), L = 4 * cuarto(g.dm), t = angulo(i / g.sectores * L, g.dm); sectores.push({ g, i, s, num: g.base + i, ini: g.ini[i], fin, t: (t + TAU) % TAU, t0: a, t1: g.pas[i] }); } } }

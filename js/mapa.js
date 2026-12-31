// Mapa de sectores: una foto del estadio desde arriba y encima 136 formas calculadas con la misma cámara. No usa 3D.
import { G, punto, angulo, cuarto, tramo } from './geo.js';
import { sectores } from './asientos.js';
const ALTO = 560, TAN = Math.tan(13.4 * Math.PI / 180), SVG = 'http://www.w3.org/2000/svg', $ = s => document.getElementById(s);
/** de metros en el estadio a la foto, de 2000 x 1500: lo que está más alto queda más cerca de la cámara y se ve más grande */
const aFoto = (x, y, z) => { const k = 750 / ((ALTO - z) * TAN); return [1000 - x * k, 750 + y * k]; };
const forma = s => {
  const f = s.g.filas, o = [0, 0], borde = (r, atras) => { const [a, b, d] = tramo(s.g, s.i, r), Q = 4 * cuarto(d), q = f[r]; return [0, 1, 2, 3, 4, 5, 6].map(e => { punto(angulo((a + (b - a) * e / 6 + Q) % Q, d), atras ? q.d + q.fondo : q.d, o); return aFoto(o[0], o[1], q.z); }); };
  return [...borde(0), ...borde(f.length - 1, true).reverse()]; };
const FORMAS = sectores.map(forma), D_ = FORMAS.map(p => 'M' + p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z');
export const centro = s => { const p = FORMAS[s.s]; return [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length]; };
const capa = $('sectores'), marca = document.createElementNS(SVG, 'path'), P = sectores.map(s => { const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', D_[s.s]); p.dataset.s = s.s; return p; }); marca.id = 'marcado'; capa.append(...P, marca);
/** apaga los sectores que no pasan el filtro */
export const filtra = f => P.forEach((p, i) => p.classList.toggle('no', !f(sectores[i])));
export function resalta(s) { if (s) marca.setAttribute('d', D_[s.s]); marca.classList.toggle('ve', !!s); }
export const sectorDe = e => { const i = e.target?.dataset?.s; return i === undefined ? null : sectores[+i]; };
/** centro de un sector en la pantalla */
export function enPantalla(s) { const [x, y] = centro(s), q = new DOMPoint(x, y).matrixTransform(capa.getScreenCTM()); return [q.x, q.y]; }

// ---------- miniaturas: la vista desde el medio de cada sector, en una lámina por gradería ----------
const laminas = {}, ANCHO = 320, ALTURA = 192, COLS = 8;
const lamina = n => laminas[n] ??= fetch(`img/vistas${n}.avif`).then(r => { if (!r.ok) throw Error('lámina'); return r.blob(); }).then(createImageBitmap).catch(() => { delete laminas[n]; return null; });
export const traeMiniaturas = async () => { for (const g of G) await lamina(g.n); };
export async function miniatura(s, cv, vale = () => true) { const l = await lamina(s.g.n); if (!l || !vale()) return false; cv.getContext('2d').drawImage(l, s.i % COLS * ANCHO, (s.i / COLS | 0) * ALTURA, ANCHO, ALTURA, 0, 0, cv.width, cv.height); return true; }

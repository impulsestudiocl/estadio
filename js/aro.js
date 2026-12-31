// La transición: el aro de focos del estadio visto desde el centro de la cancha. Cada foco que se enciende es carga real; al cerrarse el aro, la vista ya está lista.
import { punto, angulo, cuarto } from './geo.js';
const $ = s => document.getElementById(s), A = $('aro'), F = $('focos'), quieto = matchMedia('(prefers-reduced-motion: reduce)'), espera = ms => new Promise(r => setTimeout(r, ms));
const N = 64, TAN = Math.tan(55 * Math.PI / 180), L = 4 * cuarto(24.3), focos = Array.from({ length: N }, (_, i) => { // misma cámara con que se sacó la foto del aro
  const t = angulo((i + .5) / N * L, 24.3), p = punto(t, 24.3), k = 50 / (55.9 * TAN), o = document.createElement('i'); o.style.cssText = `left:${50 - p[0] * k * .75}%;top:${50 - p[1] * k}%;rotate:${(Math.PI / 2 - Math.atan2(p[1], p[0])) * 180 / Math.PI}deg`; return [Math.abs(Math.atan2(p[0], p[1])), o]; }).sort((a, b) => a[0] - b[0]).map(q => q[1]);
F.append(...focos); let van = 0;
const enciende = n => { for (; van < n; van++) focos[van].className = 'on'; };
export function abre(nombre, linea) { van = 0; focos.forEach(f => { f.className = ''; }); $('aro-n').textContent = nombre; $('aro-l').textContent = linea; A.className = ''; A.hidden = false; void A.offsetWidth; A.className = 've'; }
/** enciende los focos a su ritmo, pero nunca más allá de lo que de verdad está cargado */
export async function acompana(promesa, avance, min = 950) {
  let listo = false, falla = null; promesa.then(() => { listo = true; }, e => { listo = true; falla = e; }); const t0 = performance.now(); let k = 0;
  while (k < 1) { await espera(33); if (falla) throw falla; const t = Math.min(1, (performance.now() - t0) / min), q = 1 - (1 - t) ** 1.6; k = Math.min(q, listo ? 1 : Math.min(.97, avance())); enciende(Math.round(k * N / 2) * 2); }
}
export async function destello() { A.className = 've listo'; await espera(quieto.matches ? 40 : 230); }
export async function cierra() { A.className = 've listo sale'; await espera(quieto.matches ? 60 : 620); if (A.classList.contains('sale')) A.hidden = true; }
export const corta = () => { A.hidden = true; };

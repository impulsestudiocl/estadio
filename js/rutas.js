// Los caminos de la cámara entre una vista y otra. Cada función devuelve por dónde pasa, hacia dónde mira y cuándo se abre el techo.
import { T, V, lim, suave } from './motor.js';
import { D } from './asientos.js';
import { punto } from './geo.js';
const O = V(0, 0, 0), mira = (m, de, a, up) => m.vista(de, a, 50, up).q, hacia = q => { const v = V(0, 0, -1).applyQuaternion(q); v.z = 0; return v.lengthSq() < 1e-4 ? V(0, 1, 0) : v.normalize(); };
/** el hueco del techo, a la altura justa para no rozar el anillo de pantallas. a: hacia qué lado del estadio */
const hueco = (a, d = 3, z = 76) => V(...punto(a, d), z);
/** para salir hacia arriba desde la tercera gradería primero hay que avanzar por debajo del techo */
const salida = p => { const a = Math.atan2(p.y, p.x); return p.z > 30 && p.z < 60 ? [V(...punto(a, 17), 45), hueco(a, -8)] : [hueco(a, -8)]; };
const NADIR = up => [O, V(up.x * .22, up.y * .22, -1), up];

/** de la portada al mapa, y de vuelta: el techo se recoge mientras la cámara sube hasta quedar justo encima */
export const aMapa = () => ({ seg: 2.5 });
export const aPortada = m => { const p = m.c.position; if (p.z > 300) return { seg: 2.3 }; const f = hacia(m.c.quaternion); return { seg: 3.2, pasa: [...salida(p), V(p.x * .3 + 60, p.y * .3 + 58, 150)], giros: [{ t: .34, q: mira(m, ...NADIR(f)) }], techo: k => suave(.05, .3, k) * (1 - suave(.6, .92, k)) }; };
/** desde adentro hacia el mapa: sube por el hueco del techo */
export const subeAlMapa = m => { const p = m.c.position, f = hacia(m.c.quaternion); return { seg: 2.7, pasa: salida(p), giros: [{ t: .42, q: mira(m, ...NADIR(f)) }], techo: k => suave(.04, .4, k) }; };
/** del mapa a un sector: baja en picada por el hueco y se endereza frente a las butacas */
export function aSector(m, d, s) {
  const c = Math.cos(s.t), n = Math.sin(s.t), p = d.p, up = V(c, n, 0), a = V(p.x * .4, p.y * .4, p.z + 105), b = V(p.x - c * 13, p.y - n * 13, p.z + 17);
  return { seg: 3, pasa: [a, b], giros: [{ t: .46, q: mira(m, ...NADIR(up)) }, { t: .84, q: mira(m, b, V(p.x + c * 20, p.y + n * 20, p.z)) }], techo: k => 1 - suave(.72, .97, k) }; }
/** a la butaca, pasando por afuera: sube por el hueco, rodea por encima viendo el estadio y la ciudad, y entra por detrás mirando siempre a la cancha */
export function aButaca(m, d, k, elige) {
  const a = D.A[k], e = V(Math.cos(a), Math.sin(a), 0), l = D.C[k] % 2 ? 1 : -1, q = V(-e.y * l, e.x * l, 0), p = d.p, en = (r, t, z) => p.clone().addScaledVector(e, r).addScaledVector(q, t).setZ(z);
  const w = [hueco(a + .3 * l, 0, 80), en(44, 100, 176), en(82, 16, 168), en(-15, 0, Math.max(p.z + 24, 50)), en(-5, 0, p.z + 5.5)], centro = V(p.x * .1, p.y * .1, 0);
  // el techo vuelve a cerrarse recién cuando la cámara ya pasó por debajo de él
  const cur = new T.CatmullRomCurve3([m.c.position.clone(), ...w, p], false, 'centripetal'); let k0 = .99; while (k0 > .7 && cur.getPointAt(k0 - .005).z < 52) k0 -= .005;
  return { seg: 4.8, elige, pasa: w, giros: [{ t: .22, q: mira(m, w[0], en(8, -4, p.z)) }, { t: .50, q: mira(m, w[1], en(-70, -6, 8)) }, { t: .70, q: mira(m, w[2], centro) }, { t: .95, q: mira(m, w[3], V(p.x * .22, p.y * .22, 0)) }], techo: k => suave(.03, .26, k) * (1 - suave(k0, 1, k)) }; }
/** de la butaca al sector: avanza sobre las filas y se da vuelta hacia ellas */
export function daVuelta(m, d) {
  const p = m.c.position, f = hacia(m.c.quaternion), l = V(-f.y, f.x, 0); return { seg: 2.3, pasa: [p.clone().addScaledVector(f, 11).addScaledVector(l, 7).setZ(p.z > 30 ? Math.min(p.z + 5, Math.max(p.z - 2, 47)) : p.z + (p.z > 9 && p.z < 13 ? 1.5 : 7))], giros: [{ t: .5, q: mira(m, O, l.clone().addScaledVector(f, .15).setZ(-.3)) }] }; }
/** al sector de al lado */
export const alLado = () => ({ seg: 1.1 });
export function aPalco(m, d) {
  const p = m.c.position, z = d.p.z, y = d.p.y, enf = Math.sign(p.y) > 0 && Math.abs(p.x) < 50; if (enf) return { seg: 3.2, pasa: [V(p.x * .7, p.y - 16, p.z + 7), V(0, y - 22, z + 2.2), V(0, y - 6, z + .35)] };
  return { seg: 4.2, pasa: [V(p.x * .55, p.y * .55, lim(p.z + (p.z > 9 && p.z < 13 ? 3 : 10), p.z > 30 ? 40 : 14, 44)), V(0, 20, 38), V(0, y - 20, z + 3), V(0, y - 6, z + .35)], giros: [{ t: .5, q: mira(m, V(0, 10, 38), V(0, -6, 0)) }] }; }
export const delPalco = (m, d) => { const p = m.c.position; return { seg: 3.4, pasa: [V(0, p.y - 10, p.z + 1), V(d.p.x * .5, d.p.y * .5 + 8, Math.max(34, d.p.z + 9))], giros: [{ t: .5, q: mira(m, V(0, 20, 34), O) }] }; };

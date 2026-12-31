// Partidos en casa que quedan de la temporada 2026-27, categorías y precios de ejemplo.
// Calendario: openfootball (dominio público) contrastado con prensa y sitios de entradas el 26-12-2026. LaLiga fija la hora, y a veces cambia el día, unas semanas antes.
// Precios de la 1a y 2a gradería: guías y revendedores consultados ese día; la 3a gradería y los partidos sin dato se estimaron desde ahí.
import { zona, central } from './geo.js';
const v = (a, b, n = 7) => `repeating-linear-gradient(90deg,${a} 0 ${n}px,${b} ${n}px ${n * 2}px)`, m = (...c) => `linear-gradient(${c.map((x, i) => `${x} ${i / c.length * 100}% ${(i + 1) / c.length * 100}%`).join(',')})`;
const P = (id, rival, corto, dia, n, mes, torneo, k, tela, hora = '') => ({ id, rival, corto, dia, n, mes, torneo, k, tela, hora, fecha: `${dia[0].toUpperCase()}${dia.slice(1, 3)} ${n} ${mes.slice(0, 3)} 2027`, larga: `${dia[0].toUpperCase()}${dia.slice(1)} ${n} de ${mes}` });
export const PARTIDOS = [
  P('elche', 'Elche CF', 'Elche', 'domingo', 17, 'enero', 'LaLiga, jornada 20', .92, m('#f4f6f2', '#f4f6f2', '#0b7a3b', '#f4f6f2', '#f4f6f2')),
  P('como', 'Como 1907', 'Como', 'miércoles', 27, 'enero', 'Champions League, jornada 8', 1.56, m('#1c4fa8', '#1c4fa8', '#1c4fa8', '#f2f5fb', '#1c4fa8'), '21:00'),
  P('valencia', 'Valencia CF', 'Valencia', 'domingo', 31, 'enero', 'LaLiga, jornada 22', 1, m('#f6f4ee', '#f6f4ee', '#f08a1c', '#17181c')),
  P('atletico', 'Atlético de Madrid', 'Atlético', 'domingo', 7, 'febrero', 'LaLiga, jornada 23', 1.65, v('#d0202c', '#f5f5f5')),
  P('levante', 'Levante UD', 'Levante', 'domingo', 21, 'febrero', 'LaLiga, jornada 25', .9, v('#1d3c8f', '#a51d3b')),
  P('betis', 'Real Betis', 'Betis', 'domingo', 7, 'marzo', 'LaLiga, jornada 27', 1.1, v('#0d8a45', '#f5f7f4')),
  P('deportivo', 'Deportivo de La Coruña', 'Dépor', 'domingo', 14, 'marzo', 'LaLiga, jornada 28', .95, v('#1f6fc4', '#f4f7fb', 9)),
  P('sevilla', 'Sevilla FC', 'Sevilla', 'domingo', 4, 'abril', 'LaLiga, jornada 30', 1.12, m('#f7f5f2', '#f7f5f2', '#f7f5f2', '#c3172b')),
  P('espanyol', 'RCD Espanyol', 'Espanyol', 'domingo', 18, 'abril', 'LaLiga, jornada 32', 1.35, v('#1a74c8', '#f6f8fb', 5)),
  P('osasuna', 'CA Osasuna', 'Osasuna', 'domingo', 2, 'mayo', 'LaLiga, jornada 34', .92, m('#b9142b', '#b9142b', '#b9142b', '#14204a')),
  P('malaga', 'Málaga CF', 'Málaga', 'domingo', 23, 'mayo', 'LaLiga, jornada 37', .95, v('#5fb4e6', '#f6fafc', 8)),
];
const BASE = { // Barça–Valencia, en euros
  1: { Gol: 199, Corner: 199, Lateral: 259, Tribuna: 263, LateralC: 289, TribunaC: 313 },
  '2b': { Gol: 195, Corner: 195, Lateral: 215, Tribuna: 259, LateralC: 255, TribunaC: 282 },
  '2a': { Gol: 175, Corner: 175, Lateral: 249, Tribuna: 279, LateralC: 269, TribunaC: 299 },
  3: { Gol: 125, Corner: 125, Lateral: 149, Tribuna: 159, LateralC: 165, TribunaC: 175 },
};
export const CATS = [ // orden de la leyenda
  { id: 1, n: 'Gol', c: '#e8415f' }, { id: 2, n: 'Corner', c: '#ff9d5c' }, { id: 3, n: 'Lateral', c: '#58b7ff' }, { id: 4, n: 'Tribuna', c: '#ffd24a' }, { id: 5, n: '3a gradería', c: '#9aa6c8' },
];
export const NIVEL = { 1: '1a gradería', 2: '2a gradería', 3: '3a gradería' };
export function ficha(s) { const z = zona(s.t), cen = central(s.t), tipo = z.startsWith('Gol') ? 'Gol' : z; return { zona: z + (cen ? ' central' : ''), tipo, cen, cat: s.g.n === 3 ? 5 : tipo === 'Gol' ? 1 : tipo === 'Corner' ? 2 : tipo === 'Lateral' ? 3 : 4 }; }
/** precio de una fila (0..): en la 3a gradería las últimas filas son las más baratas del estadio */
export function precio(p, s, f) { const q = ficha(s), t = BASE[s.g.n === 1 ? 1 : s.g.n === 3 ? 3 : f < 13 ? '2b' : '2a'], b = t[q.tipo + (q.cen ? 'C' : '')] * (s.g.n === 3 ? (f < 14 ? 1.08 : 1) : 1); return Math.round(b * p.k); }
export const desde = (p, s) => Math.min(precio(p, s, 0), precio(p, s, 20));
export const minimo = p => Math.round(BASE[3].Gol * p.k), maximo = p => Math.round(BASE[1].TribunaC * p.k);
export const VIP = { nombre: 'Palco central', zona: 'Tribuna', precio: 690 };
export const eur = n => n.toLocaleString('es-CL') + ' €';

// La jugada: 18 de abril de 2007, Barcelona 5, Getafe 2. El segundo 0 es el pase de Xavi.
// Los recorridos están en mod/jugada.json: salen de medir a cada jugador en la transmisión y en la toma de atrás del arco, 10 veces por segundo.
// Metros desde el centro de la cancha: x hacia el arco del Getafe, y hacia Tribuna. Después del segundo 15 la transmisión corta y la celebración es inventada.
export const INICIO = -.7, REMATE = 11.95, GOL = 12.36, FIN = 18.4;
/** vuelo del remate: [segundo, x, y, z]. Sale de un tiro con gravedad y roce ajustado a la pelota en tres tomas: 63 km/h, cruza la línea por el centro y lo frena la red del otro lado */
export const VUELO = [[12.0, 50.35, -6.0, .36], [12.1, 50.92, -4.46, .64], [12.2, 51.53, -2.96, .81], [12.3, 52.13, -1.52, .87], [12.4, 52.7, -.13, .82], [12.5, 53.25, 1.21, .66], [12.6, 53.78, 2.49, .38], [12.66, 54.06, 3.2, .18], [12.71, 54.24, 3.66, .12], [12.78, 54.3, 3.74, .11], [12.95, 54.22, 3.5, .11], [13.4, 54.1, 3.2, .11], [14.4, 54.02, 2.95, .11], [16, 54, 2.9, .11]];
/** esquinas de la alfombra de publicidad junto al arco, medidas en el video */
export const ALFOMBRA = [[53.2, -6.8], [53.0, -12.8], [55.5, -16.9], [55.7, -10.4]];
/** y las del escudo que hay en el pasto, afuera de la cancha, en la mitad */
export const ESCUDO = [[-1.02, -37.2], [1.02, -37.2], [1.02, -35.4], [-1.02, -35.4]];
const D = Math.PI / 180;
// eq: b Barcelona, g Getafe, p portero del Getafe, q portero del Barcelona, r árbitros. paso: qué tan largo da el tranco (1 = normal).
// gestos: [nombre, segundo del golpe, sin fin o hasta cuándo, con la otra pierna, rapidez]. giro: [segundo, hacia dónde mira en grados]. bulto: [segundo, inclinación, cuánto se agacha]
export const GENTE = [
  { id: 'me', eq: 'b', n: 19, nombre: 'MESSI', alto: .985, pelo: 0, bota: 1, melena: 1, messi: 1, giro: [[-.7, 118], [.7, 108], [1.05, 92], [1.5, 62], [2.0, 18], [2.6, 14], [3.1, 34], [3.5, 58], [3.9, 44], [4.3, 32]],
    gestos: [['festeja', 15, 18.6]] },
  { id: 'G1', eq: 'g', n: 3, nombre: 'PAREDES', alto: 1.045, pelo: 1, bota: 3, gestos: [['lamenta', 13.8, 17]] },
  { id: 'G2', eq: 'g', n: 15, nombre: 'NACHO', alto: 1.05, pelo: 1, gestos: [['lamenta', 13.4, 16.5]] },
  { id: 'G3', eq: 'g', n: 22, nombre: 'CASQUERO', alto: 1.03, pelo: 1 },
  { id: 'G5', eq: 'g', n: 7, nombre: 'COTELO', alto: 1.03, pelo: 1 },
  { id: 'G4', eq: 'g', n: 20, nombre: 'ALEXIS', alto: 1.06, pelo: 2, bota: 2, melena: 1, gestos: [['acecha', 5.6, 6.6], ['protesta', 13.1, 14.6]] },
  { id: 'G6', eq: 'g', n: 4, nombre: 'BELENGUER', alto: 1.03, pelo: 1, larga: 1, queda: 1 },
  { id: 'G7', eq: 'g', n: 21, nombre: 'CORTÉS', alto: 1.045, pelo: 1, bota: 1, queda: 1 },
  { id: 'U1', eq: 'g', n: 6, nombre: 'CELESTINI', alto: 1.04, pelo: 1, gestos: [['lamenta', 13.2, 17]] },
  { id: 'FW', eq: 'g', n: 14, nombre: 'MANU', alto: 1.05, pelo: 2, bota: 1 },
  { id: 'GK', eq: 'p', n: 1, nombre: 'LUIS GARCÍA', alto: 1.075, pelo: 1, queda: 1, gestos: [['guardia', 7, 10.3]] },
  { id: 'xa', eq: 'b', n: 6, nombre: 'XAVI', alto: .985, pelo: 1, bota: 4, gestos: [['festeja', 12.7, 16.6], ['abraza', 17, 19]] },
  { id: 'et', eq: 'b', n: 9, nombre: 'ETO’O', alto: 1.04, pelo: 1, piel: 2, bota: 1, gestos: [['brazos', 12.45, 13.0], ['dedo', 13.3, 16.2], ['abraza', 16.7, 19]] },
  { id: 'in', eq: 'b', n: 24, nombre: 'A. INIESTA', alto: .985, pelo: 1, bota: 1, gestos: [['festeja', 12.6, 17.8]] },
  { id: 'gu', eq: 'b', n: 7, nombre: 'GUDJOHNSEN', alto: 1.07, pelo: 4, gestos: [['festeja', 12.5, 19]] },
  { id: 'mi', eq: 'b', n: 20, nombre: 'DECO', alto: 1.04, pelo: 1, bota: 1, gestos: [['festeja', 12.8, 16]] },
  { id: 'cb1', eq: 'b', n: 4, nombre: 'R. MÁRQUEZ', alto: 1.06, pelo: 1 }, { id: 'cb2', eq: 'b', n: 5, nombre: 'PUYOL', alto: 1.06, pelo: 3, melena: 1 }, { id: 'fb', eq: 'b', n: 11, nombre: 'ZAMBROTTA', alto: 1.02, pelo: 1 },
  { id: 'ref', eq: 'r', n: 0, alto: 1.045, pelo: 1, gestos: [['senala', .2, 2.9], ['senala', 13, 15]] },
  { eq: 'g', n: 24, nombre: 'AGUILAR', alto: 1.03, pelo: 3, K: [[-1, -12, 24], [6, -2, 21], [12, 14, 17], [19, 22, 14]] },
  { eq: 'b', n: 12, nombre: 'GIO', alto: 1.03, pelo: 1, K: [[-1, -19, 23], [6, -5, 25], [12, 12, 24], [19, 20, 20]] },
  { eq: 'q', n: 25, nombre: 'JORQUERA', pelo: 1, alto: 1.07, K: [[-1, -44, 0], [8, -40, 0], [19, -38, 0]] },
  { eq: 'r', n: 0, alto: 1.03, pelo: 2, K: [[-1, 3.5, -35.3], [3, 8, -35.3], [6.4, 21, -35.3], [8, 27.5, -35.3], [10, 37, -35.3], [12, 47, -35.3], [13.4, 49, -35.3], [16, 44, -35.3], [19, 36, -35.3]] },
  { eq: 'r', n: 0, alto: 1.02, pelo: 3, K: [[-1, -14, 35.3], [6, -7, 35.3], [12, -1, 35.3], [19, 0, 35.3]] },
];
for (const g of GENTE) g.giro = g.giro?.map(([t, a]) => [t, a * D]);

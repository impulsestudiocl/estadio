// Recorrido: partido → sector → asiento → vista → ticket (y palco VIP).
import { Motor, T, V, u, uEnc, uTecho, sectores, D, lim, NS } from './motor.js';
import { G, inversa, filaGlobal, butacas } from './geo.js';
import { marcador } from './techo.js';
import { PARTIDOS, CATS, NIVEL, ficha, precio, desde, minimo, maximo, VIP, eur } from './datos.js';
const $ = s => document.getElementById(s), cu = $('lienzo'), B = document.body, espera = s => new Promise(r => setTimeout(r, s * 1000)), hace = (e, x, c) => Object.assign(document.createElement(e), { textContent: x ?? '' }, c && { className: c });
const raton = matchMedia('(hover: hover)').matches;
let m = null, vista = 'carga', partido = PARTIDOS[0], sec = null, asiento = null, libres = [], esVip = false, grupo = null, fotoCv = null, sel = null, volando = false, cuantas = 2, cat = 0, tope = 1e9; const fichas = sectores.map(ficha);
const EXP = { fuera: .36, sector: .36, bloque: .30, asiento: .29 }; // revelado de cada vista
const bolsa = { sitios: [], vip: 0 }; // lo elegido: números de butaca, o personas en el palco
const fila = k => { const s = sectores.find(q => k >= q.ini && k < q.fin); return { s, f: D.F[k] - filaGlobal(s.g, 0) + 1, a: D.C[k] + 1 }; };
/** butacas seguidas de la misma fila alrededor de k */
const juntas = (k, n = cuantas) => { const { s, f } = fila(k), a = k - D.C[k], l = butacas(s.g, s.i, f - 1); n = Math.min(n, l); const i = lim(k - ((n - 1) >> 1), a, a + l - n); return [i, i + n - 1]; };
const nombres = ([a, b]) => a === b ? 'asiento ' + (D.C[a] + 1) : `asientos ${D.C[a] + 1} ${b - a === 1 ? 'y' : 'a'} ${D.C[b] + 1}`, costo = k => { const { s, f } = fila(k); return precio(partido, s, f - 1); };

// ---------- textos ----------
function titulo(a, b = '') { const t = $('tit'), s = $('sub'); if (t.textContent !== a) { t.textContent = a; t.parentElement.classList.remove('cambia'); void t.offsetWidth; t.parentElement.classList.add('cambia'); } s.textContent = b; s.hidden = !b; }
const VISTAS = ['inicio', 'sector', 'asiento', 'vista', 'vip', 'ticket', 'fin'];
function muestra(v) {
  vista = v; B.dataset.vista = v; for (const p of VISTAS) $('p-' + p).hidden = p !== v; $('ticket').hidden = !(v === 'ticket' || v === 'fin'); $('nube').hidden = true; $('previa').hidden = true; cu.style.cursor = v === 'vista' || v === 'vip' ? 'grab' : ''; $('partido-actual').hidden = v === 'inicio'; $('derecha').hidden = $('pasos').hidden = false; $('aviso').hidden = ['vista', 'vip', 'asiento'].includes(v);
  const paso = { vista: 'asiento', vip: 'asiento', fin: 'ticket' }[v] || v, orden = ['inicio', 'sector', 'asiento', 'ticket']; document.querySelectorAll('[data-paso]').forEach(b => { const p = b.dataset.paso; if (p === paso) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.disabled = p === 'asiento' && !sec || p === 'ticket' && !hayEntradas(); b.classList.toggle('hecho', orden.indexOf(p) < orden.indexOf(paso)); });
}
async function vuela(f) { volando = true; B.classList.add('volando'); $('nube').hidden = true; if (!m.quieto && !F.classList.contains('fuera')) { m.exp = EXP.fuera; m.pon(m.aerea(0)); m.paso(0, m.reloj); m.pinta(); foto(false); } await f(); B.classList.remove('volando'); volando = false; }
const anima = (o, a, s, k = 'value') => { if (m.quieto) { o[k] = a; o._a = (o._a || 0) + 1; m.sucio = 3; return Promise.resolve(); } const t0 = performance.now(), de = o[k]; const id = o._a = (o._a || 0) + 1; return new Promise(ok => { const f = t => { if (o._a !== id) return ok(); const e = Math.min(1, (t - t0) / (s * 1000)); o[k] = de + (a - de) * e * e * (3 - 2 * e); m.sucio = 3; e < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); }); };

// ---------- portada y fundidos ----------
const F = $('foto'), K = $('corte'); let dormido = true, tFoto = 0; // dormido: se ve la foto de portada y el 3D no dibuja
const foto = si => { clearTimeout(tFoto); F.classList.toggle('fuera', !si); dormido = false; if (si) tFoto = setTimeout(() => { dormido = true; }, 650); };
/** en equipos justos no hay vuelo: la vista anterior se acerca y se funde con la nueva, que ya está dibujada. Lo mueve el navegador, no el 3D */
function corte(d) {
  clearTimeout(tFoto); dormido = false; m.corta = true; // despierta al 3D: dibuja la vista nueva detrás de la foto
  const f = !F.classList.contains('fuera'), hondo = d => d.libre ? 3 : d.ids || 0, atras = m.destino && hondo(d) < hondo(m.destino); if (!f) { m.copia(K); K.className = 've'; }
  const ve = () => { if (m.vuelo || m.nt < 1) return requestAnimationFrame(ve); m.corta = false; if (f) foto(false); else { void K.offsetWidth; K.className = atras ? 'sale atras' : 'sale'; } }; requestAnimationFrame(ve); }

// ---------- resaltado: sectores y butacas ----------
const M0 = new Float32Array(NS * 2), M1 = new Float32Array(NS * 2); let corre = false;
/** qué se apaga y qué se enciende en el mapa; solo repinta la señal, el estadio no se vuelve a dibujar */
function pintaMapa() {
  for (let i = 0; i < NS; i++) { const f = cat && fichas[i].cat !== cat || desde(partido, sectores[i]) > tope; M1[i * 2] = f ? 1 : sel && sel.s !== i ? .34 : 0; M1[i * 2 + 1] = sel?.s === i ? 1 : 0; } if (corre) return; corre = true; let ant = performance.now();
  const f = t => { const d = m.quieto ? 1 : 1 - Math.exp(-Math.min(.05, (t - ant) / 1000) * 16); ant = t; let q = 0; const I = m.mar.image.data; for (let i = 0; i < NS * 2; i++) { const e = M1[i] - M0[i]; M0[i] = Math.abs(e) < .012 ? M1[i] : M0[i] + e * d; q = Math.max(q, Math.abs(M1[i] - M0[i])); I[(i >> 1) * 4 + (i & 1)] = Math.round(M0[i] * 255); } m.mar.needsUpdate = true; m.marca(); if (q) requestAnimationFrame(f); else corre = false; }; f(ant + 16); }
function pintaButacas() { const g = m.sen, r = []; for (const k of [...bolsa.sitios].sort((a, b) => a - b)) { const z = r[r.length - 1]; if (z && z[1] === k - 1) z[1] = k; else r.push([k, k]); } g.uNc.value = Math.min(8, r.length); g.uCar.value.forEach((v, i) => r[i] ? v.set(...r[i]) : v.set(-9, -9)); if (grupo) g.uSob.value.set(...grupo); else g.uSob.value.set(-9, -9); m.marca(); }

// ---------- miniaturas de la vista ----------
const guarda = new Map(); let tMini = 0;
/** saca la foto desde la butaca cuando el mouse se detiene un momento; queda guardada para la próxima */
function miniatura(k, cv, ya = false) {
  clearTimeout(tMini); const x = cv.getContext('2d'), h = guarda.get(k); cv.hidden = false; if (h) { x.drawImage(h, 0, 0, cv.width, cv.height); cv.classList.remove('espera'); return; } cv.classList.add('espera');
  tMini = setTimeout(() => { if (volando || !['sector', 'asiento'].includes(vista)) return; m.mini(k, cv); cv.classList.remove('espera'); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); if (guarda.size > 60) guarda.delete(guarda.keys().next().value); guarda.set(k, c); }, ya ? 30 : m.nivel ? 90 : 170); }
const medio = s => { const r = s.g.filas.length >> 1; for (let k = s.ini; k < s.fin; k++) if (D.F[k] === filaGlobal(s.g, r) && D.C[k] === butacas(s.g, s.i, r) >> 1) return k; return (s.ini + s.fin) >> 1; };

// ---------- pasos ----------
function inicio() { muestra('inicio'); titulo('Mira la cancha desde tu asiento', 'Elige un partido y siéntate en cualquiera de las 81.782 butacas.'); }
async function irInicio() { limpia(); titulo('', ''); const dentro = m.c.position.length() < 190; if (m.quieto) { m.abre(false); foto(true); m.destino = null; return inicio(); } if (dentro) m.abre(true); await vuela(() => m.va(m.aerea(0), 2.4, { exp: EXP.fuera, pasa: dentro ? [V(m.c.position.x * .45, m.c.position.y * .45, 130)] : [], al: k => { if (k > .45) m.abre(false); } })); foto(true); inicio(); }
function limpia() { u.uLibre.value = 0; u.uEleg.value = -1; u.uElegF.value = -2; u.uBloque.value = -1; u.uSelK.value = 0; m.bloquea(undefined); grupo = null; quitaSel(); pintaButacas(); }
let pedido = false; const avance = k => { const b = $('b-empezar'); b.firstElementChild.style.transform = `scaleX(${pedido && k < 1 ? k : 0})`; b.lastElementChild.textContent = pedido && k < 1 ? `Preparando ${Math.round(k * 100)} %` : 'Elegir sector'; }; let kCarga = 0;
async function irSector(seg = 2.7) {
  if (!m) { pedido = true; avance(kCarga); return; } // el 3D todavía se arma: entra solo apenas esté
  if (vista === 'inicio' && !F.classList.contains('fuera')) { m.exp = EXP.fuera; m.pon(m.aerea(0)); }
  limpia(); m.abre(true); titulo('', ''); const a = m.c.position, alto = a.z < 120 && a.length() < 190; await vuela(() => m.va(m.cenital(), seg, { exp: EXP.sector, pasa: alto ? [V(a.x * .55, a.y * .55, a.z + 70)] : [] })); muestra('sector'); titulo('Elige tu sector', raton ? 'Pasa por encima para ver cómo se ve desde ahí.' : 'Toca un sector para ver cómo se ve desde ahí.'); ideas(); pintaMapa(); }
async function irAsiento(s, seg = 2.8, marcado = null) {
  const antes = sec; sec = s; const cerca = vista === 'asiento' && antes && antes.g === s.g, desdeVista = ['vista', 'ticket'].includes(vista), delMapa = vista === 'sector'; quitaSel(); u.uEleg.value = -1; u.uElegF.value = -2; grupo = null; pintaButacas(); u.uSel.value = s.s; u.uSelK.value = delMapa ? 1 : 0; const l0 = u.uLibre.value, d = m.bloque(s), c = Math.cos(s.t), n = Math.sin(s.t); titulo('', '');
  const pasa = cerca ? [] : desdeVista ? [V(m.c.position.x - c * 9, m.c.position.y - n * 9, m.c.position.z + 4)] : [V(d.p.x * .35 + m.c.position.x * .1, d.p.y * .35 + m.c.position.y * .1, d.p.z + 95), V(d.p.x - c * 12, d.p.y - n * 12, d.p.z + 14)]; m.bloquea(s.s); if (!cerca) u.uBloque.value = s.s;
  await vuela(() => m.va(d, cerca ? 1.1 : seg, { exp: EXP.bloque, al: k => { if (k > .80) m.abre(false); u.uSelK.value = delMapa ? Math.max(0, 1 - k * 2.2) : 0; if (cerca) { if (k > .5) u.uBloque.value = s.s; u.uLibre.value = l0 * Math.abs(1 - 2 * k); } else u.uLibre.value = lim((k - .6) / .4, 0, 1); }, pasa, giros: cerca ? [] : desdeVista ? [{ t: .45, q: m.vista(V(0, 0, 0), V(-n * s.lado || -n, c * (s.lado || 1), -.35), 50).q }] : [{ t: .46, q: m.vista(V(0, 0, 0), V(c * .25, n * .25, -1), 50, V(c, n, 0)).q }, { t: .80, q: m.vista(pasa[0], V(d.p.x + c * 22, d.p.y + n * 22, d.p.z), 50).q }], blur: cerca ? .35 : .8 }));
  u.uLibre.value = 1; u.uSelK.value = 0; libres = []; for (let k = s.ini; k < s.fin; k++) libres.push(k); muestra('asiento'); textoSector(); if (marcado !== null) apunta(marcado, true); }
function textoSector() { const s = sec, f = fichas[s.s], p = desde(partido, s); titulo('Sector ' + s.num, `${NIVEL[s.g.n]}, ${f.zona}. ${libres.length}\u00a0asientos libres desde ${eur(p)}.`); }
async function irVista(k) {
  asiento = k; esVip = false; sec = fila(k).s; const g = juntas(k); grupo = null; pintaButacas(); u.uEleg.value = g[0]; u.uElegF.value = g[1]; const d = m.asiento(k), a = D.A[k], c = Math.cos(a), s = Math.sin(a), lado = D.C[k] % 2 ? 1 : -1, p = d.p; titulo('', ''); $('nube').hidden = true;
  const P1 = V(p.x - c * 5 - s * 7 * lado, p.y - s * 5 + c * 7 * lado, p.z + 5.5), P2 = V(p.x - c * .4 - s * 2.2 * lado, p.y - s * .4 + c * 2.2 * lado, p.z + 1.5), q1 = m.vista(P1, V(p.x + s * 5 * lado, p.y - c * 5 * lado, p.z - 1.5), 50).q, q2 = m.vista(P2, V(p.x * .4 + s * 30 * lado, p.y * .4 - c * 30 * lado, 3), 50).q, l0 = u.uLibre.value;
  await vuela(() => m.va(d, 3.3, { exp: EXP.asiento, pasa: [P1, P2], giros: [{ t: .42, q: q1 }, { t: .78, q: q2 }], blur: 1.1, al: e => { u.uLibre.value = l0 * Math.max(0, 1 - e * 5); } })); u.uEleg.value = -1; u.uElegF.value = -2; u.uLibre.value = 0; m.bloquea(sec.s); muestra('vista'); textoVista(); }
function textoVista() { const { s, f } = fila(asiento), g = juntas(asiento), n = g[1] - g[0] + 1, x = D.P[asiento * 3], y = D.P[asiento * 3 + 1], z = D.P[asiento * 3 + 2]; titulo(`Fila ${f}, ${nombres(g)}`, `Sector ${s.num}, a ${Math.round(Math.hypot(x, y))}\u00a0m del centro y ${Math.round(z + 1.2)}\u00a0m de altura. Arrastra para mirar.`); $('b-elegir').textContent = (n > 1 ? `Elegir ${n} por ` : 'Elegir por ') + eur(n * costo(asiento)); }
const textoVip = () => titulo('Detrás del vidrio, a mitad de cancha', `${VIP.nombre}, ${VIP.zona}. ${eur(VIP.precio)} por persona, precio de ejemplo.`);
async function irVip() {
  titulo('', ''); const d = m.vip(), p = m.c.position.clone(), z = d.p.z, enf = Math.sign(p.y) > 0 && Math.abs(p.x) < 50; const pasa = enf ? [V(p.x * .7, p.y - 16, p.z + 7), V(0, d.p.y - 22, z + 2.2), V(0, d.p.y - 6, z + .35)] : [V(p.x * .55, p.y * .55, Math.max(p.z + 10, 34)), V(0, 20, 38), V(0, d.p.y - 20, z + 3), V(0, d.p.y - 6, z + .35)]; m.bloquea(undefined);
  await vuela(() => m.va(d, enf ? 3.2 : 4.6, { exp: EXP.asiento, pasa, giros: enf ? [] : [{ t: .5, q: m.vista(V(0, 10, 38), V(0, -6, 0), 50).q }], blur: .9 })); $('b-elegir-vip').textContent = cuantas > 1 ? `Elegir palco para ${cuantas} por ${eur(VIP.precio * cuantas)}` : 'Elegir palco'; muestra('vip'); textoVip(); }
async function irVuelta() { titulo('', ''); const k = asiento, d = m.asiento(k), p = m.c.position; m.bloquea(sec.s); await vuela(() => m.va(d, 3.4, { exp: EXP.asiento, pasa: [V(0, p.y - 10, p.z + 1), V(d.p.x * .5, d.p.y * .5 + 8, Math.max(34, d.p.z + 9))], giros: [{ t: .5, q: m.vista(V(0, 20, 34), V(0, 0, 0), 50).q }] })); esVip = false; muestra('vista'); textoVista(); }

// ---------- lo elegido ----------
const hayEntradas = () => bolsa.sitios.length || bolsa.vip, total = () => bolsa.vip * VIP.precio + bolsa.sitios.reduce((a, k) => a + costo(k), 0), nEntradas = () => bolsa.sitios.length + bolsa.vip, plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
function resumen() { $('partido-actual').replaceChildren(hace('b', 'Barça – ' + partido.rival), hayEntradas() ? `${plural(nEntradas(), 'entrada', 'entradas')}, ${eur(total())}` : partido.fecha); if (m) pintaButacas(); if (vista === 'ticket' || vista === 'fin') llena(); document.querySelectorAll('[data-paso=ticket]').forEach(b => { b.disabled = !hayEntradas(); }); }
function cantidad(n) { cuantas = lim(n, 1, 6); document.querySelectorAll('.n-ent').forEach(o => { o.textContent = cuantas; }); if (!m) return; if (vista === 'sector') ideas(); if (vista === 'asiento' && grupo) apunta(marcada, true); }

// ---------- ticket ----------
function llena() {
  const vip = bolsa.vip && (esVip || !bolsa.sitios.length); $('ticket').className = vip ? 'vip' : ''; $('t-partido').textContent = 'FC Barcelona – ' + partido.rival; $('t-fecha').textContent = partido.fecha + (partido.hora ? ', ' + partido.hora : ''); const dl = [];
  if (vip) { $('t-sector').textContent = VIP.nombre; dl.push(['Ubicación', VIP.zona], ['Nivel', 'Anillo VIP'], ['Personas', bolsa.vip]); } else if (bolsa.sitios.length) { const l = [...bolsa.sitios].sort((a, b) => a - b), { s, f } = fila(l.includes(asiento) ? asiento : l[0]), q = fichas[s.s], z = l.filter(k => fila(k).s === s && fila(k).f === f).map(k => D.C[k] + 1); $('t-sector').textContent = 'Sector ' + s.num; dl.push(['Ubicación', q.zona], ['Nivel', NIVEL[s.g.n]], ['Fila', f], [z.length > 1 ? 'Asientos' : 'Asiento', z.length > 2 && z[z.length - 1] - z[0] === z.length - 1 ? `${z[0]} a ${z[z.length - 1]}` : z.join(' y ')]); }
  $('t-datos').replaceChildren(...dl.map(([a, b]) => { const d = hace('div'); d.append(hace('dt', a), hace('dd', b)); return d; })); $('t-cuenta').textContent = nEntradas() > 1 ? `Total, ${nEntradas()} entradas` : 'Total';
  $('t-total').textContent = eur(total()); const x = $('t-foto').getContext('2d'); x.clearRect(0, 0, 520, 360); if (fotoCv) x.drawImage(fotoCv, 0, 0);
}
function ticket() { if (!hayEntradas()) return; esVip = !!bolsa.vip && esVip; llena(); muestra('ticket'); titulo('Tu ticket', ''); $('ticket').classList.remove('entra'); void $('ticket').offsetWidth; $('ticket').classList.add('entra'); $('b-confirmar').focus({ preventScroll: true }); }
/** anota las butacas o el palco elegidos */
function guardaSitios(vip) { esVip = vip; fotoCv = m.foto(520, 360); if (vip) { bolsa.vip = cuantas; bolsa.sitios = []; } else { const [a, b] = juntas(asiento); bolsa.vip = 0; const l = []; for (let k = a; k <= b; k++) l.push(k); bolsa.sitios = l; } resumen(); }
async function confirma() {
  $('ticket').classList.remove('entra'); titulo('', ''); const p = m.c.position.clone(), f = m.final(0), mi = V(0, 0, -1).applyQuaternion(m.c.quaternion), af = Math.atan2(mi.y, mi.x), dg = Math.atan2(Math.sin(Math.PI - .2 - af), Math.cos(Math.PI - .2 - af)), am = af + dg * .6, ce = m.vista(V(0, 0, 400), V(Math.cos(am) * 40, Math.sin(am) * 40, 0), 40).q, lejos = p.length() > 190; const out = lejos ? [] : esVip ? [V(0, p.y - 9, p.z + 1), V(0, 34, 70), V(-10, 0, 330)] : [V(p.x * .8, p.y * .8, p.z + 12), V(p.x * .3, p.y * .3, 110), V(-10, 0, 330)]; m.bloquea(undefined); if (!lejos) m.abre(true);
  await vuela(() => m.va(f, lejos ? 3 : 6, { al: k => { if (k > .42) m.abre(false); }, exp: EXP.fuera, pasa: out, giros: lejos ? [] : [{ t: .28, q: m.vista(V(0, 0, 70), V(Math.cos(af + dg * .15) * 32, Math.sin(af + dg * .15) * 32, 0), 50).q }, { t: .56, q: ce }], blur: .7 })); muestra('fin'); titulo('Así se siente comprar viendo', 'Esto es una demo: no se compró nada ni se guardó ningún dato.'); }

// ---------- elegir sector ----------
function sectorEn(x, y) {
  const n = m.bajo(x, y); if (n !== undefined) return n < 0 ? null : sectores[n]; // el mapa ya sabe qué sector hay en cada píxel; mientras no está listo, se lanza un rayo contra las graderías
  const { o, d } = m.rayo(x, y); const alto = (px, py) => { const [t, e] = inversa(px, py); for (const g of G) { const f = g.filas; if (e >= f[0].d && e < f.fin.d) return [f[Math.min(f.length - 1, Math.floor((e - f[0].d) / f[0].fondo))].z + .6, g, t]; } return e < 0 ? [0] : e > 62 ? [53] : [e < 40 ? 11 : 30]; };
  let t = (o.z - 56) / -d.z; if (d.z >= 0) return null; const fin = o.z / -d.z; for (let k = 0; k < 260; k++) { const a = t + (fin - t) * k / 260, h = alto(o.x + d.x * a, o.y + d.y * a); if (o.z + d.z * a <= h[0]) { if (!h[1]) return null; const g = h[1], an = h[2]; return sectores.find(s => s.g === g && (an >= s.t0 && an < s.t1 || an - Math.PI * 2 >= s.t0 && an - Math.PI * 2 < s.t1)) || null; } } return null;
}
function marcaSel(s) { if (sel === s) return; sel = s; if (m) pintaMapa(); }
function quitaSel() { marcaSel(null); $('ficha').hidden = true; $('lista').value = ''; }
function nube(x, y, a, b, c, e) { const n = $('nube'), q = n.children; q[1].textContent = a; q[2].textContent = b; q[3].textContent = c; q[3].hidden = !c; q[4].textContent = e; q[4].hidden = !e; n.hidden = false; const w = n.offsetWidth, h = n.offsetHeight; n.style.transform = `translate(${lim(x + 54 + w > innerWidth ? x - w - 50 : x + 54, 8, innerWidth - w - 8)}px,${lim(y - h * .6, 60, innerHeight - h - 8)}px)`; }
function abreFicha(s) { const f = fichas[s.s], p = desde(partido, s); marcaSel(s); $('f-n').textContent = 'Sector ' + s.num; $('f-z').textContent = `${NIVEL[s.g.n]}, ${f.zona}`; $('f-p').textContent = 'desde ' + eur(p); $('ficha').hidden = false; $('lista').value = s.s; miniatura(medio(s), $('f-foto'), true); }
const vecinoDe = (s, d) => sectores.find(q => q.g === s.g && q.i === (s.i + d + s.g.sectores) % s.g.sectores);
/** tres atajos calculados: qué tan bien se ve, qué tan cerca queda y cuánto cuesta, con los filtros puestos */
const NOTA = []; for (const s of sectores) for (let r = 0; r < s.g.filas.length; r++) { const f = s.g.filas[r], x = D.P, l = butacas(s.g, s.i, r); let k = s.ini; while (D.F[k] !== filaGlobal(s.g, r)) k++; k += l >> 1; const X = x[k * 3], Y = x[k * 3 + 1], z = f.z + 1.2, d = Math.hypot(X, Y), el = Math.atan2(z, d) * 57.3, la = Math.abs(Y) / d; NOTA.push({ s, r, k, d, z, v: 1 / (1 + ((d - 58) / 34) ** 2) / (1 + ((el - 17) / 11) ** 2) * (.45 + .55 * la * la) }); }
function ideas() {
  const ok = NOTA.filter(q => (!cat || fichas[q.s.s].cat === cat) && precio(partido, q.s, q.r) <= tope), max = f => ok.reduce((a, q) => !a || f(q) > f(a) ? q : a, null), L = ok.length ? [['Mejor vista', max(q => q.v)], ['Más cerca del césped', max(q => (q.r > 2 ? 0 : -3) - q.d - Math.hypot(Math.max(0, Math.abs(D.P[q.k * 3]) - 40), 0) * .3)], ['Buena vista por menos', max(q => q.v ** .75 / precio(partido, q.s, q.r))]] : [];
  $('ideas').replaceChildren(...L.map(([t, q]) => { const b = hace('button'); b.type = 'button'; b.append(hace('b', t), hace('span', `Sector ${q.s.num}, fila ${q.r + 1}`), hace('strong', eur(precio(partido, q.s, q.r)))); b.onclick = () => { if (!volando) irAsiento(q.s, 2.8, q.k); }; if (raton) { b.onmouseenter = () => marcaSel(q.s); b.onmouseleave = () => marcaSel(null); } return b; })); if (!L.length) $('ideas').append(hace('p', 'No hay asientos con ese filtro. Sube el precio máximo o quita la categoría.')); }

// ---------- elegir butaca ----------
let marcada = -1;
const cercana = (x, y, r) => { let b = -1, bd = r * r; const v = V(0, 0, 0); for (const k of libres) { const a = D.A[k]; v.set(D.P[k * 3] - Math.cos(a) * .02, D.P[k * 3 + 1] - Math.sin(a) * .02, D.P[k * 3 + 2] + .62); const q = m.aPantalla(v); if (q.z > 1) continue; const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < bd) { bd = d; b = k; } } return b; };
/** la butaca exacta bajo el dedo o el mouse, también las del sector de al lado */
const butacaEn = (x, y, r) => { const k = m.bajo(x, y, r); if (k === undefined || k < 0 && r > 40) return cercana(x, y, r); if (k < 0) return -1; const s = fila(k).s; return s.g === sec.g && [0, 1, s.g.sectores - 1].includes((s.i - sec.i + s.g.sectores) % s.g.sectores) ? k : -1; };
function apunta(k, fuerza = false) {
  if (k === marcada && grupo && !fuerza) return; marcada = k; if (k < 0) { if (raton || fuerza) { grupo = null; $('previa').hidden = true; pintaButacas(); } return; } grupo = juntas(k); pintaButacas(); const { s, f } = fila(k), n = grupo[1] - grupo[0] + 1, p = costo(k);
  $('a-n').textContent = `Fila ${f}, ${nombres(grupo)}`; $('a-z').textContent = `Sector ${s.num}, ${fichas[s.s].zona}`; $('a-p').textContent = n > 1 ? `${eur(n * p)}, ${eur(p)} cada una` : eur(p); $('previa').hidden = false; miniatura(k, $('a-foto'), !raton); }

// ---------- dedo, mouse y teclado ----------
let ap = null; const mirando = () => vista === 'vista' || vista === 'vip';
cu.addEventListener('pointerdown', e => { ap = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; try { cu.setPointerCapture(e.pointerId); } catch { } if (mirando()) cu.style.cursor = 'grabbing'; });
cu.addEventListener('pointermove', e => {
  if (volando || !m) return; if (ap && (e.buttons || e.pointerType === 'touch')) { const dx = e.clientX - ap.x, dy = e.clientY - ap.y; if (mirando()) { const k = m.c.fov * Math.PI / 180 / m.h; m.mirar(dx * k, dy * k); ap.x = e.clientX; ap.y = e.clientY; return; } }
  if (e.pointerType === 'touch') return; m.toca();
  if (vista === 'sector' && $('ficha').hidden) { const s = sectorEn(e.clientX, e.clientY), otro = s !== sel; marcaSel(s); cu.style.cursor = s ? 'pointer' : ''; if (s) { if (otro) miniatura(medio(s), $('n-foto')); nube(e.clientX, e.clientY, 'Sector ' + s.num, `${NIVEL[s.g.n]}, ${fichas[s.s].zona}`, 'desde ' + eur(desde(partido, s)), (s.fin - s.ini) + ' asientos libres'); } else { clearTimeout(tMini); $('nube').hidden = true; } }
  if (vista === 'asiento') { const k = butacaEn(e.clientX, e.clientY, 9); cu.style.cursor = k >= 0 ? 'pointer' : ''; if (k >= 0) apunta(k); }
});
const suelta = e => { if (mirando()) cu.style.cursor = 'grab'; if (!ap || volando || e.type === 'pointercancel') { ap = null; return; } const q = Math.hypot(e.clientX - ap.x0, e.clientY - ap.y0), dedo = e.pointerType === 'touch'; ap = null; if (q > 10) return;
  if (vista === 'sector') { const s = sectorEn(e.clientX, e.clientY); if (!s) return quitaSel(); if (dedo) { $('nube').hidden = true; if (sel === s && !$('ficha').hidden) irAsiento(s); else abreFicha(s); } else irAsiento(s); }
  else if (vista === 'asiento') { const k = butacaEn(e.clientX, e.clientY, dedo ? 46 : 14); if (k < 0) return; if (dedo && !(grupo && k >= grupo[0] && k <= grupo[1])) apunta(k); else irVista(dedo ? marcada : k); } };
cu.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // sin esto, el toque también apretaba el botón que aparecía debajo del dedo
cu.addEventListener('pointerup', suelta); cu.addEventListener('pointercancel', suelta); cu.addEventListener('pointerleave', () => { if (!volando && vista === 'sector' && $('ficha').hidden) { marcaSel(null); $('nube').hidden = true; } });
$('partidos').addEventListener('wheel', e => { const c = e.currentTarget; if (c.scrollWidth > c.clientWidth && !e.deltaX) { c.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
addEventListener('keydown', e => {
  if (volando || /SELECT|INPUT/.test(document.activeElement?.tagName)) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.key === 'Escape') ({ sector: irInicio, asiento: () => irSector(), vista: () => irAsiento(sec), ticket: sigue, vip: irVuelta })[vista]?.();
  if (vista === 'asiento') { if (d) { e.preventDefault(); if (marcada < 0 || !grupo) return apunta(libres[libres.length >> 1]); const v = k => m.aPantalla(V(D.P[k * 3], D.P[k * 3 + 1], D.P[k * 3 + 2] + .6)), o = v(marcada); let b = -1, bd = 1e9; for (const k of libres) { if (k === marcada) continue; const q = v(k), x = q.x - o.x, y = q.y - o.y, a = x * d[0] + y * d[1], l = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (a > 4 && a + l * 2.2 < bd) { bd = a + l * 2.2; b = k; } } if (b >= 0) apunta(b); } else if (e.key === 'Enter' && marcada >= 0 && grupo && document.activeElement === B) irVista(marcada); }
  if (mirando() && d) { e.preventDefault(); m.mirar(-d[0] * .12, -d[1] * .08); }
});
function sigue() { if (!asiento && !esVip) return irSector(); muestra(m.destino?.vip ? 'vip' : m.destino?.libre ? 'vista' : 'ticket'); if (vista === 'vip') textoVip(); else if (vista === 'vista') textoVista(); else irSector(); }

// ---------- botones ----------
const cl = (id, f) => $(id).addEventListener('click', () => { if (!volando) f(); });
document.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => { if (!volando) irSector(); }));
document.querySelectorAll('[data-paso]').forEach(b => b.addEventListener('click', () => { if (volando || b.getAttribute('aria-current')) return; ({ inicio: irInicio, sector: () => irSector(), asiento: () => sec && irAsiento(sec), ticket })[b.dataset.paso](); }));
document.addEventListener('click', e => { const b = e.target.closest?.('.cuantas [data-n]'); if (b) cantidad(cuantas + +b.dataset.n); });
cl('b-empezar', () => irSector()); cl('b-entrar', () => sel && irAsiento(sel)); cl('b-otro', () => irAsiento(sec, 2.4)); cl('b-elegir', () => { guardaSitios(false); ticket(); }); cl('b-vip', irVip); cl('b-elegir-vip', () => { guardaSitios(true); ticket(); }); cl('b-volver', irVuelta); cl('b-seguir', sigue); cl('b-confirmar', confirma); cl('b-denuevo', () => { B.dataset.vista = 'sector'; $('ticket').hidden = true; irSector(3); }); cl('marca', () => { if (vista !== 'inicio' && vista !== 'carga') { $('ticket').hidden = true; irInicio(); } });
cl('b-sentar', () => marcada >= 0 && irVista(marcada)); cl('f-antes', () => sel && abreFicha(vecinoDe(sel, 1))); cl('f-sigue', () => sel && abreFicha(vecinoDe(sel, -1))); cl('b-antes', () => irAsiento(vecinoDe(sec, 1))); cl('b-sigue', () => irAsiento(vecinoDe(sec, -1)));
$('lista').addEventListener('change', e => { const s = sectores[+e.target.value]; if (s) abreFicha(s); });
$('tope-i').addEventListener('input', e => { const x = e.target; tope = +x.value; $('tope-v').textContent = eur(tope); x.style.setProperty('--k', (tope - x.min) / (x.max - x.min)); ideas(); pintaMapa(); });
function precios() {
  const r = {}; sectores.forEach((s, i) => { const p = desde(partido, s), c = fichas[i].cat; r[c] = Math.min(r[c] ?? 1e9, p); }); cat = 0; const x = $('tope-i'); x.min = minimo(partido); x.max = tope = maximo(partido); x.step = 1; x.value = tope; x.style.setProperty('--k', 1); $('tope-v').textContent = eur(tope);
  $('leyenda').replaceChildren(...CATS.map(c => { const b = hace('button'), i = hace('i'); b.type = 'button'; b.id = 'cat-' + c.id; b.setAttribute('aria-pressed', 'false'); i.style.setProperty('--c', c.c); b.append(i, c.n, hace('span', 'desde ' + eur(r[c.id]))); b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; for (const o of $('leyenda').children) o.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', on); cat = on ? c.id : 0; quitaSel(); ideas(); pintaMapa(); }; return b; }));
}
function elige(p, ir = true) {
  partido = p; precios(); marcador(p); resumen(); if (m) { m.nt = 0; m.sucio = 2; } $('e-tela').style.setProperty('--tela', p.tela); $('e-n').textContent = 'Barça – ' + p.rival; $('e-m').textContent = `${p.larga}, ${p.hora || 'hora por confirmar'}. ${p.torneo}.`; $('e-p').textContent = 'desde ' + eur(minimo(p));
  if (ir) $('p-' + p.id).closest('label').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); }
{ let mes = '', g = null; for (const p of PARTIDOS) { if (p.mes !== mes) { mes = p.mes; g = hace('div', '', 'mes'); g.append(hace('p', mes[0].toUpperCase() + mes.slice(1)), hace('div', '', 'dias')); $('partidos').append(g); } const l = hace('label'), r = Object.assign(hace('input'), { type: 'radio', name: 'partido', id: 'p-' + p.id, checked: p === partido }); l.style.setProperty('--tela', p.tela); r.setAttribute('aria-label', `${p.rival}, ${p.larga}, desde ${eur(minimo(p))}`); l.append(r, hace('i'), hace('span', p.dia.slice(0, 3)), hace('b', p.n), hace('strong', p.corto), hace('em', eur(minimo(p)))); r.onchange = () => elige(p); l.ondblclick = () => { if (!volando) irSector(); }; g.lastChild.append(l); g.style.setProperty('--n', g.lastChild.children.length); } }

// ---------- arranque ----------
cantidad(2); elige(partido, false); inicio();
const sinEstadio = (a, b) => { $('sin3d').hidden = false; $('sin3d').firstElementChild.textContent = a; $('sin3d').lastElementChild.textContent = b; };
(async () => {
  try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) throw Error('sin webgl2'); g.getExtension('WEBGL_lose_context')?.loseContext(); } catch { $('sin3d').hidden = false; return; }
  $('lista').append(new Option('Elegir', '', true, true), ...sectores.map(s => new Option(`${s.num}, ${fichas[s.s].zona}`, s.s)));
  await F.lastElementChild.decode().catch(() => { }); await espera(.05); let n; // primero la foto en pantalla, después el 3D por detrás
  try { n = new Motor(cu); await n.carga(k => { kCarga = k * .97; avance(kCarga); }); } catch (e) { console.error(e); sinEstadio('No se pudo cargar el estadio', 'Revisa tu conexión y vuelve a abrir la página.'); return; }
  m = n; m.corte = corte; uEnc.value = 99; u.uFocos.value = 1; m.exp = EXP.fuera; marcador(partido); pintaButacas(); m.pon(m.aerea(0));
  m.oyentes.push(() => { if (volando || !m.destino) return; const f = { sector: () => m.cenital(), asiento: () => m.bloque(sec), vista: () => m.asiento(asiento), vip: () => m.vip(), fin: () => m.final(0) }[vista]; m.pon(f ? f() : m.destino.vip ? m.vip() : m.destino.libre ? m.asiento(asiento) : m.destino.ids === 1 ? m.cenital() : m.destino.ids === 2 ? m.bloque(sec) : m.aerea(0)); });
  // medidor: abre la página con #fps al final de la dirección. Muestra la velocidad real y la tarjeta de video que está usando el navegador
  let mide = null; if (/fps/.test(location.hash)) { const o = document.body.appendChild(hace('pre', '', 'fps')); let l = [], a = 0, w = 0; mide = t => { if (a) l.push(t - a); a = t; if (t - w < 500 || l.length < 2) return; w = t; const s = [...l].sort((x, y) => x - y), e = m.vuelo ? 'cámara en vuelo' : dormido ? '3D en pausa' : m.tra ? 'afinando la imagen' : 'imagen lista'; o.textContent = `${Math.round(1000 / s[s.length >> 1])} cuadros por segundo, el más lento ${Math.round(s.at(-1))} ms\n${e}. Tarjeta ocupada ${m.gm.toFixed(1)} de ${m.meta.toFixed(1)} ms, resolución en vuelo ${Math.round(m.esc * m.kb * 100)} %\nCalidad ${m.nivel} de 2, pantalla de ${Math.round(1000 / m.hz)} Hz, ${m.post.w} x ${m.post.h}\n${m.tarjeta}`; l = []; }; }
  let ant = 0; m.reloj = 0; let turno = 0;
  const cuadro = t => { requestAnimationFrame(cuadro); mide?.(t); if (document.hidden || dormido) { ant = t; return; } if (++turno % m.cada) return; let dt = (t - ant) / 1000; ant = t; if (m.quieta) { m.nota(dt); m.pinta(); return; } if (m.vuelo) m.ritmo(dt); dt = Math.min(dt, .05); m.reloj += dt; m.paso(dt, m.reloj); m.pinta(); }; requestAnimationFrame(cuadro);
  window.visor = { m, u, uEnc, uTecho, elige, PARTIDOS, irInicio, irSector, irAsiento, irVista, irVip, confirma, ticket, guardaSitios, sectores, D, T, V, bolsa, juntas, foto, marcador, get libres() { return libres; }, get vista() { return vista; }, get volando() { return volando; } };
  if (m.blanda && raton) { const n = $('sin-gpu'); n.hidden = false; n.lastElementChild.onclick = () => { n.hidden = true; }; setTimeout(() => { n.hidden = true; }, 14000); }
  kCarga = 1; avance(1); if (pedido) return irSector(); if (m.nivel) { F.classList.add('pasea'); B.classList.add('pasea'); }
})();

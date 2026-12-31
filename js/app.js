// Recorrido: partido → sector → asiento → vista → ticket (y palco VIP).
// Cada vista quieta es una foto. Entre una y otra la cámara vuela en 3D; si la tarjeta de video no alcanza, se encienden los focos y aparece la foto siguiente.
import { G, filaGlobal, butacas } from './geo.js';
import { sectores, D } from './asientos.js';
import { PARTIDOS, CATS, NIVEL, ficha, precio, desde, minimo, maximo, VIP, eur } from './datos.js';
import * as mapa from './mapa.js';
import * as aro from './aro.js';
const $ = s => document.getElementById(s), cu = $('lienzo'), B = document.body, espera = s => new Promise(r => setTimeout(r, s * 1000)), hace = (e, x, c) => Object.assign(document.createElement(e), { textContent: x ?? '' }, c && { className: c }), lim = (v, a, b) => Math.min(b, Math.max(a, v));
const raton = matchMedia('(hover: hover)').matches, reducido = matchMedia('(prefers-reduced-motion: reduce)');
let m = null, X3 = null, R = null, roto = null, vista = 'carga', partido = PARTIDOS[0], sec = null, asiento = null, libres = [], esVip = false, grupo = null, fotoCv = null, sel = null, volando = false, cuantas = 2, cat = 0, tope = 1e9; const fichas = sectores.map(ficha);
const bolsa = { sitios: [], vip: 0 }; // lo elegido: números de butaca, o personas en el palco
const fila = k => { const s = sectores.find(q => k >= q.ini && k < q.fin); return { s, f: D.F[k] - filaGlobal(s.g, 0) + 1, a: D.C[k] + 1 }; };
/** butacas seguidas de la misma fila alrededor de k */
const juntas = (k, n = cuantas) => { const { s, f } = fila(k), a = k - D.C[k], l = butacas(s.g, s.i, f - 1); n = Math.min(n, l); const i = lim(k - ((n - 1) >> 1), a, a + l - n); return [i, i + n - 1]; };
const nombres = ([a, b]) => a === b ? 'asiento ' + (D.C[a] + 1) : `asientos ${D.C[a] + 1} ${b - a === 1 ? 'y' : 'a'} ${D.C[b] + 1}`, costo = k => { const { s, f } = fila(k); return precio(partido, s, f - 1); };

// ---------- textos ----------
function titulo(a, b = '') { const t = $('tit'), s = $('sub'); if (t.textContent !== a) { t.textContent = a; t.parentElement.classList.remove('cambia'); void t.offsetWidth; t.parentElement.classList.add('cambia'); } s.textContent = b; s.hidden = !b; }
const VISTAS = ['inicio', 'sector', 'asiento', 'vista', 'vip', 'gol', 'ticket', 'fin'];
function muestra(v) {
  vista = v; B.dataset.vista = v === 'gol' ? 'vista' : v; for (const p of VISTAS) $('p-' + p).hidden = p !== v; $('ticket').hidden = !(v === 'ticket' || v === 'fin'); $('nube').hidden = true; $('previa').hidden = true; cu.style.cursor = mirando() ? 'grab' : ''; if (v !== 'ticket') capa({ inicio: 'estadio', sector: 'estadio', fin: 'final' }[v] || 'lienzo'); $('partido-actual').hidden = v === 'inicio'; $('derecha').hidden = $('pasos').hidden = false; $('aviso').hidden = ['vista', 'vip', 'gol', 'asiento'].includes(v);
  const paso = { vista: 'asiento', vip: 'asiento', gol: 'asiento', fin: 'ticket' }[v] || v, orden = ['inicio', 'sector', 'asiento', 'ticket']; document.querySelectorAll('[data-paso]').forEach(b => { const p = b.dataset.paso; if (p === paso) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.disabled = p === 'asiento' && !sec || p === 'ticket' && !hayEntradas(); b.classList.toggle('hecho', orden.indexOf(p) < orden.indexOf(paso)); });
}

// ---------- escenario: qué imagen se ve y cómo se pasa de una a otra ----------
const fl = $('flota'), es = $('estadio'), foto = $('e-foto'), plano = $('e-mapa'), K = $('copia'); let capaAct = '';
/** estadio: portada y mapa. lienzo: el 3D. final: la foto de cierre. Lo que no se ve se apaga entero */
function capa(n) { if (n === capaAct) return; capaAct = n; fl.classList.toggle('fuera', n !== 'estadio'); $('final').classList.toggle('fuera', n !== 'final'); cu.classList.toggle('fuera', n !== 'lienzo'); if (n !== 'lienzo') m?.esconde(); }
/** dónde va la foto del estadio en cada pantalla. La portada lo deja libre del título y del calendario; el mapa, de los filtros */
/** cuánto abarca cada foto hacia la izquierda, derecha, arriba y abajo del centro del estadio, en anchos del cuadro. El entorno siempre llena la pantalla */
const ABARCA = { inicio: [1.45, .95, .62, .85], alta: [.55, .55, .9, 1.4], sector: [1.4, 1.4, .85, 1.1] };
function lugar(v) { const q = sitioDe(v), w = innerWidth, h = innerHeight, [i, d, a, b] = ABARCA[v === 'inicio' && w <= h ? 'alta' : v], L = [q.x, w - q.x, q.y, h - q.y], M = q.r ? [b, a, i, d] : [i, d, a, b]; q.W = Math.max(q.W, ...L.map((l, k) => l / M[k] + 1)); return q; }
function sitioDe(v) {
  const w = innerWidth, h = innerHeight, ancha = w / h > 1.45 && (w > 980 || h < 560); if (v === 'sector') {
    if (ancha) { const x0 = h < 560 ? w * .39 + 34 : Math.min(430, w * .33) + Math.max(28, w * .034) + 14, t = h < 560 ? 52 : 66, a = h - t - 14, W = Math.min(a / .82, (w - x0 - 12) / .86); return { x: x0 + (w - x0) / 2, y: t + a / 2, W, r: 0 }; }
    if (w / h < .9) { const y0 = w < 700 ? 116 : 170, y1 = w < 700 ? 262 : 352, a = h - y0 - y1, W = Math.min(w * .93 / .72, a / .85); return { x: w / 2, y: y0 + a / 2, W, r: 90 }; }
    const a = Math.max(130, h - 128 - (w < 980 ? 346 : 280)); return { x: w / 2, y: 124 + a / 2, W: Math.min(a / .72, w * 1.1), r: 0 }; }
  if (ancha) { const a = h - (h < 560 ? 160 : 318), t = Math.max(28, w / 2 - 570) + Math.min(410, w * .3), W = Math.min(w * .56, a / .5, w * .97 - t); return { x: w - W * .5 - Math.max(w * .03, (w - t - W) / 2), y: (h < 560 ? 40 : 62) + a * .5 + W * .026, W, r: 0 }; }
  const y0 = w < 700 ? (h < 701 ? 108 : 156) : 190, y1 = w < 700 ? 374 : 350, a = Math.max(120, h - y0 - y1), W = Math.min(w * .97, a / .4); return { x: w / 2, y: y0 + a / 2 + W * .026, W, r: 0 }; }
let sitio = null; function acomoda(v = vista === 'sector' ? 'sector' : 'inicio') { const q = sitio = lugar(v); es.style.cssText = `left:${q.x - q.W / 2}px;top:${q.y - q.W * .375}px;width:${q.W}px;rotate:${q.r}deg`; es.dataset.v = v; }
/** todo el movimiento lo hace el navegador con imágenes ya listas: solo mover, agrandar y fundir */
const mueve = (e, k, ms, curva = 'cubic-bezier(.2,.7,.2,1)', fin = 'none') => reducido.matches ? { finished: Promise.resolve(), cancel() { } } : e.animate(k, { duration: ms, easing: curva, fill: fin });
const capaDe = n => ({ estadio: fl, lienzo: cu, final: $('final') })[n];
/** la vista actual se acerca hacia el punto elegido y se va a negro */
async function sale(o, atras) { const e = capaDe(capaAct); if (!e) return; const [x, y] = o || [innerWidth / 2, innerHeight / 2]; e.style.transformOrigin = `${x}px ${y}px`; const a = mueve(e, { transform: `scale(${atras ? .8 : 2})`, opacity: 0 }, 430, 'cubic-bezier(.5,0,.8,.6)', 'forwards'); await a.finished.catch(() => { }); return a; }
function entra(e, de, o) { const [x, y] = o || [innerWidth / 2, innerHeight / 2]; e.style.transformOrigin = `${x}px ${y}px`; return mueve(e, [{ transform: `scale(${de})`, opacity: 0 }, { transform: 'none', opacity: 1 }], 620).finished.catch(() => { }); }

// ---------- vuelos ----------
const vuela3d = () => m?.vuelos && !reducido.matches;
/** deja encima una copia de lo que se ve y la funde con lo que quede debajo */
function funde(ms = 340) { const k = Math.min(1, 1600 / cu.width); m.pinta(); K.width = Math.round(cu.width * k); K.height = Math.round(cu.height * k); K.getContext('2d', { alpha: false }).drawImage(cu, 0, 0, K.width, K.height); K.hidden = false; const a = K.animate({ opacity: [1, 0] }, { duration: ms, easing: 'ease-in-out', fill: 'forwards' }); a.finished.then(() => { K.hidden = true; a.cancel(); }, () => { }); }
/** vuela en vivo desde lo que se ve ahora hasta la vista d. ruta: arma el camino. Al llegar queda la foto nítida, que entra fundida apenas está lista */
async function vuela(d, ruta, al) {
  volando = true; B.classList.add('volando'); $('nube').hidden = true; titulo('', ''); clearTimeout(tAnt); clearTimeout(tMini);
  if (capaAct === 'estadio') { m.pon(m.deFoto(es.dataset.v, sitio)); cu.classList.remove('fuera'); m.pinta(); const a = cu.animate({ opacity: [0, 1] }, { duration: 200, easing: 'linear' }); a.finished.then(() => { if (capaAct === 'lienzo') fl.classList.add('fuera'); }, () => { }); capaAct = 'lienzo'; }
  await m.vuela(d, ruta(m)); if (d.fuera) { await (d.clave === 'sector' ? plano : foto).decode().catch(() => { }); funde(); acomoda(d.clave); capa('estadio'); }
  al(); B.classList.remove('volando'); volando = false;
  if (!d.fuera) m.prepara(d).then(() => { if (volando || capaAct !== 'lienzo' || m.suelo !== d) return; funde(); m.muestra(d, true); pintaButacas(); });
  return true; }

// ---------- el 3D, por detrás ----------
let kCarga = 0, listo3d; const con3d = new Promise((ok, no) => { listo3d = [ok, no]; }); con3d.catch(() => { });
/** Cambio de vista: la imagen actual se va, los focos se encienden al ritmo de la carga y la vista nueva entra cuando ya está terminada.
    d: qué vista. desde: punto de la pantalla hacia donde se acerca */
async function viaje({ d, nombre, linea, desde: o, atras, al }) {
  if (volando) return false; volando = true; B.classList.add('volando'); $('nube').hidden = true; titulo('', ''); let v, falla = null; const ya = !!m;
  const p = con3d.then(() => { v = d(); return m.prepara(v); }), ido = sale(o, atras); aro.abre(nombre, linea);
  try { await aro.acompana(p, () => ya ? m.avance(v) : v ? .7 + .3 * m.avance(v) : kCarga * .7, ya && m.avance(v ?? d()) === 1 ? 700 : 950); } catch (e) { falla = e; }
  const a = await ido; if (falla) { aro.corta(); a?.cancel(); volando = false; B.classList.remove('volando'); $('sin3d').hidden = false; return false; }
  await aro.destello(); m.muestra(v); capa('lienzo'); a?.cancel(); al(); aro.cierra(); const f = entra(cu, 1.12); await Promise.race([f, espera(.32)]); B.classList.remove('volando'); volando = false; return true; }

// ---------- resaltado de butacas ----------
function pintaButacas() { if (!m) return; const g = m.sen, r = []; for (const k of [...bolsa.sitios].sort((a, b) => a - b)) { const z = r[r.length - 1]; if (z && z[1] === k - 1) z[1] = k; else r.push([k, k]); } g.uNc.value = Math.min(8, r.length); g.uCar.value.forEach((v, i) => r[i] ? v.set(...r[i]) : v.set(-9, -9)); if (grupo) g.uSob.value.set(...grupo); else g.uSob.value.set(-9, -9); m.marca(); }

// ---------- miniaturas de la vista ----------
const guarda = new Map(); let tMini = 0, tAnt = 0;
/** al tiro aparece la vista del sector, que viene lista; cuando el mouse se detiene, la reemplaza la de esa butaca exacta */
function miniatura(k, cv, ya = false) {
  clearTimeout(tMini); const x = cv.getContext('2d'), h = guarda.get(k); cv.hidden = false; if (h) return x.drawImage(h, 0, 0, cv.width, cv.height); const s = fila(k).s; if (cv._s !== s.s) { cv._s = s.s; mapa.miniatura(s, cv, () => cv._s === s.s); }
  tMini = setTimeout(() => { if (volando || vista !== 'asiento') return; m.mini(k, cv); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); if (guarda.size > 60) guarda.delete(guarda.keys().next().value); guarda.set(k, c); }, ya ? 40 : m.nivel ? 110 : 260); }
/** mientras la persona mira la ficha, la vista siguiente ya se va preparando: al hacer clic suele estar lista */
function anticipa(d, ms) { clearTimeout(tAnt); if (d) tAnt = setTimeout(() => { if (m && !volando) m.prepara(d(), false); }, m?.blanda ? ms * 2.5 : ms); }

// ---------- pasos ----------
function inicio() { muestra('inicio'); titulo('Mira la cancha desde tu asiento', 'Elige un partido y siéntate en cualquiera de las 81.782 butacas.'); }
function limpia() { grupo = null; anticipa(); quitaSel(); pintaButacas(); }
async function irInicio() {
  if (volando) return; limpia(); if (vuela3d() && ['estadio', 'lienzo'].includes(capaAct) && vista !== 'ticket') return vuela(m.deFoto('inicio', lugar('inicio')), R.aPortada, inicio);
  volando = true; titulo('', ''); B.classList.add('volando'); const a = await sale(null, true); acomoda('inicio'); a?.cancel(); inicio(); await Promise.race([entra(fl, .9), espera(.3)]); B.classList.remove('volando'); volando = false; }
async function irSector() {
  if (volando) return; limpia(); if (!plano.src) traeMapa(); const de = vista, origen = sec, listo = () => { muestra('sector'); titulo('Elige tu sector', raton ? 'Pasa por encima para ver cómo se ve desde ahí.' : 'Toca un sector para ver cómo se ve desde ahí.'); ideas(); pintaMapa(); };
  if (vuela3d() && ['estadio', 'lienzo'].includes(capaAct)) return vuela(m.deFoto('sector', lugar('sector')), de === 'inicio' ? R.aMapa : R.subeAlMapa, listo);
  volando = true; titulo('', ''); B.classList.add('volando'); const nitido = plano.decode().catch(() => { }); { const a = await sale(null, de !== 'inicio'); await nitido; acomoda('sector'); a?.cancel(); listo(); const f = entra(fl, de === 'inicio' ? .84 : 1.7, de !== 'inicio' && origen ? mapa.enPantalla(origen) : null); await Promise.race([f, espera(.34)]); }
  B.classList.remove('volando'); volando = false; }
async function irAsiento(s, marcado = null) {
  if (volando) return; const o = vista === 'sector' ? mapa.enPantalla(s) : null, atras = ['vista', 'vip', 'ticket'].includes(vista); limpia(); const al = () => { sec = s; libres = []; for (let k = s.ini; k < s.fin; k++) libres.push(k); muestra('asiento'); textoSector(); if (marcado !== null) apunta(marcado, true); else pintaButacas(); };
  if (vuela3d() && ['estadio', 'lienzo'].includes(capaAct)) { const cerca = vista === 'asiento' && sec?.g === s.g, d = m.bloque(s); return vuela(d, m => vista === 'sector' ? R.aSector(m, d, s) : cerca ? R.alLado() : R.daVuelta(m, d), al); }
  if (await viaje({ d: () => m.bloque(s), nombre: 'Sector ' + s.num, linea: `${NIVEL[s.g.n]}, ${fichas[s.s].zona}`, desde: o, atras, al })) return true; }
function textoSector() { const s = sec, f = fichas[s.s], p = desde(partido, s); titulo('Sector ' + s.num, `${NIVEL[s.g.n]}, ${f.zona}. ${libres.length}\u00a0asientos libres desde ${eur(p)}.${vuela3d() ? raton ? ' Arrastra para recorrer la gradería y usa la rueda para acercarte.' : ' Arrastra para recorrer la gradería y pellizca para acercarte.' : ''}`); }
async function irVista(k) {
  if (volando) return; const { s, f } = fila(k), g = juntas(k), q = vista === 'asiento' && m.aPantalla(X3.V(D.P[k * 3], D.P[k * 3 + 1], D.P[k * 3 + 2] + .5)); grupo = null; anticipa(); clearTimeout(tMini);
  const al = () => { asiento = k; esVip = false; sec = s; muestra('vista'); textoVista(); alistaGol(); }; if (vuela3d() && capaAct === 'lienzo') { const d = m.asiento(k); return vuela(d, m => vista === 'vip' ? R.delPalco(m, d) : R.aButaca(m, d, k, g), al); }
  await viaje({ d: () => m.asiento(k), nombre: `Fila ${f}`, linea: `${nombres(g)[0].toUpperCase()}${nombres(g).slice(1)}, sector ${s.num}`, desde: q && [q.x, q.y], al }); }
function textoVista() { const { s, f } = fila(asiento), g = juntas(asiento), n = g[1] - g[0] + 1, x = D.P[asiento * 3], y = D.P[asiento * 3 + 1], z = D.P[asiento * 3 + 2]; titulo(`Fila ${f}, ${nombres(g)}`, `Sector ${s.num}, a ${Math.round(Math.hypot(x, y))}\u00a0m del centro y ${Math.round(z + 1.2)}\u00a0m de altura. Arrastra para mirar.`); $('b-elegir').textContent = (n > 1 ? `Elegir ${n} por ` : 'Elegir por ') + eur(n * costo(asiento)); }
const textoVip = () => titulo('Detrás del vidrio, a mitad de cancha', `${VIP.nombre}, ${VIP.zona}. ${eur(VIP.precio)} por persona, precio de ejemplo.`);
async function irVip() { if (volando) return; const al = () => { $('b-elegir-vip').textContent = cuantas > 1 ? `Elegir palco para ${cuantas} por ${eur(VIP.precio * cuantas)}` : 'Elegir palco'; muestra('vip'); textoVip(); alistaGol(); }; if (vuela3d() && capaAct === 'lienzo') { const d = m.vip(); return vuela(d, m => R.aPalco(m, d), al); } await viaje({ d: () => m.vip(), nombre: VIP.nombre, linea: 'Detrás del vidrio, en ' + VIP.zona, al }); }
const irVuelta = () => irVista(asiento);

// ---------- el gol de Messi al Getafe, visto desde la butaca ----------
let deVip = false; const alistaGol = () => { const ok = vuela3d(); document.querySelectorAll('.b-gol').forEach(b => { b.hidden = !ok; }); if (ok) setTimeout(() => { if (['vista', 'vip'].includes(vista) && !volando) m.traeGol().catch(() => { }); }, 900); };
async function verGol() {
  if (volando || !vuela3d() || !['vista', 'vip'].includes(vista)) return; deVip = vista === 'vip'; volando = true; B.classList.add('volando'); let va = false; try { funde(220); va = await m.juega(finGol); } catch (e) { console.error(e); } B.classList.remove('volando'); volando = false; if (!va) return;
  muestra('gol'); titulo('Messi ante Getafe', '18 de abril de 2007, semifinal de la Copa del Rey. Así se ve desde tu asiento. Acércate con la rueda o con dos dedos.'); }
function finGol(que) {
  if (que === 'gol') return titulo('¡Gol de Messi!', 'Partió en la mitad de la cancha y dejó atrás a cuatro rivales y al portero.');
  const d = m.suelo; if (vista === 'gol') { muestra(deVip ? 'vip' : 'vista'); if (deVip) textoVip(); else textoVista(); } m.prepara(d).then(() => { if (volando || capaAct !== 'lienzo' || m.suelo !== d || m.gol?.va) return; funde(); m.muestra(d, true); }); }

// ---------- lo elegido ----------
const hayEntradas = () => bolsa.sitios.length || bolsa.vip, total = () => bolsa.vip * VIP.precio + bolsa.sitios.reduce((a, k) => a + costo(k), 0), nEntradas = () => bolsa.sitios.length + bolsa.vip, plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
function resumen() { $('partido-actual').replaceChildren(hace('b', 'Barça – ' + partido.rival), hayEntradas() ? `${plural(nEntradas(), 'entrada', 'entradas')}, ${eur(total())}` : partido.fecha); pintaButacas(); if (vista === 'ticket' || vista === 'fin') llena(); document.querySelectorAll('[data-paso=ticket]').forEach(b => { b.disabled = !hayEntradas(); }); }
function cantidad(n) { cuantas = lim(n, 1, 6); document.querySelectorAll('.n-ent').forEach(o => { o.textContent = cuantas; }); if (vista === 'sector') ideas(); if (vista === 'asiento' && grupo) apunta(marcada, true); }

// ---------- ticket ----------
function llena() {
  const vip = bolsa.vip && (esVip || !bolsa.sitios.length); $('ticket').className = vip ? 'vip' : ''; $('t-partido').textContent = 'FC Barcelona – ' + partido.rival; $('t-fecha').textContent = partido.fecha + (partido.hora ? ', ' + partido.hora : ''); const dl = [];
  if (vip) { $('t-sector').textContent = VIP.nombre; dl.push(['Ubicación', VIP.zona], ['Nivel', 'Anillo VIP'], ['Personas', bolsa.vip]); } else if (bolsa.sitios.length) { const l = [...bolsa.sitios].sort((a, b) => a - b), { s, f } = fila(l.includes(asiento) ? asiento : l[0]), q = fichas[s.s], z = l.filter(k => fila(k).s === s && fila(k).f === f).map(k => D.C[k] + 1); $('t-sector').textContent = 'Sector ' + s.num; dl.push(['Ubicación', q.zona], ['Nivel', NIVEL[s.g.n]], ['Fila', f], [z.length > 1 ? 'Asientos' : 'Asiento', z.length > 2 && z[z.length - 1] - z[0] === z.length - 1 ? `${z[0]} a ${z[z.length - 1]}` : z.join(' y ')]); }
  $('t-datos').replaceChildren(...dl.map(([a, b]) => { const d = hace('div'); d.append(hace('dt', a), hace('dd', b)); return d; })); $('t-cuenta').textContent = nEntradas() > 1 ? `Total, ${nEntradas()} entradas` : 'Total';
  $('t-total').textContent = eur(total()); const x = $('t-foto').getContext('2d'); x.clearRect(0, 0, 520, 360); if (fotoCv) x.drawImage(fotoCv, 0, 0);
}
/** detrás del ticket queda la vista elegida; si ya no está guardada, solo el negro */
const suya = () => { const g = m?.obras.giro; return g?.lista && g.d.clave === (esVip ? 'vip' : 'a' + asiento) ? g.d : null; };
function fondoTicket() { if (capaAct === 'lienzo' && m.vis?.d.clave === suya()?.clave) return; const d = suya(); if (d) m.muestra(d); capa(d ? 'lienzo' : 'nada'); }
function ticket() { if (!hayEntradas()) return; esVip = !!bolsa.vip && esVip; llena(); fondoTicket(); muestra('ticket'); titulo('Tu ticket', ''); $('ticket').classList.remove('entra'); void $('ticket').offsetWidth; $('ticket').classList.add('entra'); $('b-confirmar').focus({ preventScroll: true }); }
/** anota las butacas o el palco elegidos */
function guardaSitios(vip) { esVip = vip; fotoCv = m.foto(520, 360); if (vip) { bolsa.vip = cuantas; bolsa.sitios = []; } else { const [a, b] = juntas(asiento); bolsa.vip = 0; const l = []; for (let k = a; k <= b; k++) l.push(k); bolsa.sitios = l; } resumen(); }
async function confirma() {
  if (volando) return; volando = true; B.classList.add('volando'); $('ticket').classList.remove('entra'); titulo('', ''); const im = $('final'); if (!im.src) traeFinal(); const [a] = await Promise.all([sale(null, true), im.decode().catch(() => { })]); capa('final'); a?.cancel(); muestra('fin'); titulo('Así se siente comprar viendo', 'Esto es una demo: no se compró nada ni se guardó ningún dato.'); await Promise.race([entra(im, 1.12), espera(.34)]); B.classList.remove('volando'); volando = false; }

// ---------- elegir sector ----------
/** apaga lo que no pasa el filtro y dibuja el borde del sector marcado */
function pintaMapa() { mapa.filtra(s => !(cat && fichas[s.s].cat !== cat) && desde(partido, s) <= tope); mapa.resalta(sel); }
function marcaSel(s) { if (sel === s) return; sel = s; mapa.resalta(s); }
function quitaSel() { marcaSel(null); $('ficha').hidden = true; $('lista').value = ''; }
function nube(x, y, a, b, c, e) { const n = $('nube'), q = n.children; q[1].textContent = a; q[2].textContent = b; q[3].textContent = c; q[3].hidden = !c; q[4].textContent = e; q[4].hidden = !e; n.hidden = false; const w = n.offsetWidth, h = n.offsetHeight; n.style.transform = `translate(${lim(x + 54 + w > innerWidth ? x - w - 50 : x + 54, 8, innerWidth - w - 8)}px,${lim(y - h * .6, 60, innerHeight - h - 8)}px)`; }
function abreFicha(s) { const f = fichas[s.s], p = desde(partido, s); marcaSel(s); $('f-n').textContent = 'Sector ' + s.num; $('f-z').textContent = `${NIVEL[s.g.n]}, ${f.zona}`; $('f-p').textContent = 'desde ' + eur(p); $('ficha').hidden = false; $('lista').value = s.s; const cv = $('f-foto'); mapa.miniatura(s, cv, () => sel === s); anticipa(() => m.bloque(s), 60); }
const vecinoDe = (s, d) => sectores.find(q => q.g === s.g && q.i === (s.i + d + s.g.sectores) % s.g.sectores);
/** tres atajos calculados: qué tan bien se ve, qué tan cerca queda y cuánto cuesta, con los filtros puestos */
const NOTA = []; for (const s of sectores) for (let r = 0; r < s.g.filas.length; r++) { const f = s.g.filas[r], x = D.P, l = butacas(s.g, s.i, r); let k = s.ini; while (D.F[k] !== filaGlobal(s.g, r)) k++; k += l >> 1; const X = x[k * 3], Y = x[k * 3 + 1], z = f.z + 1.2, d = Math.hypot(X, Y), el = Math.atan2(z, d) * 57.3, la = Math.abs(Y) / d; NOTA.push({ s, r, k, d, z, v: 1 / (1 + ((d - 58) / 34) ** 2) / (1 + ((el - 17) / 11) ** 2) * (.45 + .55 * la * la) }); }
function ideas() {
  const ok = NOTA.filter(q => (!cat || fichas[q.s.s].cat === cat) && precio(partido, q.s, q.r) <= tope), max = f => ok.reduce((a, q) => !a || f(q) > f(a) ? q : a, null), L = ok.length ? [['Mejor vista', max(q => q.v)], ['Más cerca del césped', max(q => (q.r > 2 ? 0 : -3) - q.d - Math.hypot(Math.max(0, Math.abs(D.P[q.k * 3]) - 40), 0) * .3)], ['Buena vista por menos', max(q => q.v ** .75 / precio(partido, q.s, q.r))]] : [];
  $('ideas').replaceChildren(...L.map(([t, q]) => { const b = hace('button'); b.type = 'button'; b.append(hace('b', t), hace('span', `Sector ${q.s.num}, fila ${q.r + 1}`), hace('strong', eur(precio(partido, q.s, q.r)))); b.onclick = () => { if (!volando) irAsiento(q.s, q.k); }; if (raton) { b.onmouseenter = () => { marcaSel(q.s); anticipa(() => m.bloque(q.s), 140); }; b.onmouseleave = () => marcaSel(null); } return b; })); if (!L.length) $('ideas').append(hace('p', 'No hay asientos con ese filtro. Sube el precio máximo o quita la categoría.')); }

// ---------- elegir butaca ----------
let marcada = -1;
const cercana = (x, y, r) => { let b = -1, bd = r * r; const v = X3.V(0, 0, 0); for (const k of libres) { const a = D.A[k]; v.set(D.P[k * 3] - Math.cos(a) * .02, D.P[k * 3 + 1] - Math.sin(a) * .02, D.P[k * 3 + 2] + .62); const q = m.aPantalla(v); if (q.z > 1) continue; const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < bd) { bd = d; b = k; } } return b; };
/** la butaca exacta bajo el dedo o el mouse, también las de los sectores vecinos */
const butacaEn = (x, y, r) => { const k = m.bajo(x, y, r); if (k === undefined || k < 0 && r > 40) return cercana(x, y, r); return k; };
function apunta(k, fuerza = false) {
  if (k === marcada && grupo && !fuerza) return; marcada = k; if (k < 0) { if (raton || fuerza) { grupo = null; $('previa').hidden = true; pintaButacas(); } return; } grupo = juntas(k); pintaButacas(); const { s, f } = fila(k), n = grupo[1] - grupo[0] + 1, p = costo(k);
  $('a-n').textContent = `Fila ${f}, ${nombres(grupo)}`; $('a-z').textContent = `Sector ${s.num}, ${fichas[s.s].zona}`; $('a-p').textContent = n > 1 ? `${eur(n * p)}, ${eur(p)} cada una` : eur(p); $('previa').hidden = false; miniatura(k, $('a-foto'), !raton); anticipa(() => m.asiento(k), raton ? 320 : 120); }

// ---------- dedo, mouse y teclado ----------
let ap = null; const dedos = new Map(), mirando = () => ['vista', 'vip', 'gol'].includes(vista);
/** al elegir butaca la cámara recorre la gradería. Mientras se mueve va en vivo; al detenerse queda la foto nítida de ese lugar */
function recorre(dx, dy, f, x, y) {
  if (volando || vista !== 'asiento' || !vuela3d()) return; if (m.vis) { funde(170); anticipa(); clearTimeout(tMini); grupo = null; marcada = -1; $('previa').hidden = true; } m.alQuedar = quedo; m.recorre(dx, dy, f, x, y); }
/** durante el gol: de la vista completa de la butaca (1) a nueve veces más cerca */
function acerca(f) { const g = m.gol?.va; if (g) g.z = lim(g.z * f, 1, 9); }
function quedo(d) {
  const s = sectores[d.fz]; if (s !== sec) { sec = s; libres = []; for (let k = s.ini; k < s.fin; k++) libres.push(k); textoSector(); }
  m.prepara(d).then(() => { if (volando || m.suelo !== d || m.rec) return; funde(260); m.muestra(d, true); pintaButacas(); }); }
cu.addEventListener('pointerdown', e => { dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size > 1) { if (ap) ap.arr = true; return; } ap = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; try { cu.setPointerCapture(e.pointerId); } catch { } if (mirando()) cu.style.cursor = 'grabbing'; });
cu.addEventListener('pointermove', e => {
  if (volando || !m) return; if (vista === 'gol' && dedos.has(e.pointerId)) { const ancho = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, dos = dedos.size === 2, l = dos && ancho(); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dos) { acerca(ancho() / Math.max(20, l)); return; } }
  if (ap && (e.buttons || e.pointerType === 'touch')) { const dx = e.clientX - ap.x, dy = e.clientY - ap.y; if (mirando()) { const k = 2 * Math.tan(m.c.fov * Math.PI / 360) / m.h; m.mirar(dx * k, dy * k); ap.x = e.clientX; ap.y = e.clientY; return; } }
  if (dedos.has(e.pointerId)) { const antes = [...dedos.values()]; dedos.set(e.pointerId, [e.clientX, e.clientY]); const l = [...dedos.values()]; if (l.length === 2 && vista === 'asiento') { const mide = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])], p = mide(antes), q = mide(l); recorre(q[0] - p[0], q[1] - p[1], q[2] / Math.max(20, p[2]), q[0], q[1]); return; } }
  if (ap && vista === 'asiento' && (e.buttons || e.pointerType === 'touch')) { if (!ap.arr && Math.hypot(e.clientX - ap.x0, e.clientY - ap.y0) < 7) return; const t = performance.now(), dx = e.clientX - ap.x, dy = e.clientY - ap.y, s = Math.max(4, t - (ap.t || t - 16)); ap.arr = true; ap.v = [dx / s, dy / s].map((v, i) => .6 * v + .4 * (ap.v?.[i] ?? v)); ap.t = t; ap.x = e.clientX; ap.y = e.clientY; cu.style.cursor = 'grabbing'; recorre(dx, dy); return; }
  if (e.pointerType === 'touch') return; m.toca(); if (m.rec) return;
  if (vista === 'asiento') { const k = butacaEn(e.clientX, e.clientY, 9); cu.style.cursor = k >= 0 ? 'pointer' : ''; if (k >= 0) apunta(k); }
});
const suelta = e => { dedos.delete(e.pointerId); if (dedos.size) { ap = null; return; } if (mirando()) cu.style.cursor = 'grab'; if (ap?.arr) { const v = ap.v, fresco = performance.now() - ap.t < 60; ap = null; cu.style.cursor = ''; if (v && fresco && !dedos.size) recorre(v[0] * 170, v[1] * 170); return; } if (!ap || volando || e.type === 'pointercancel') { ap = null; return; } const q = Math.hypot(e.clientX - ap.x0, e.clientY - ap.y0), dedo = e.pointerType === 'touch'; ap = null; if (q > 10) return;
  if (vista === 'asiento') { const k = butacaEn(e.clientX, e.clientY, dedo ? 46 : 14); if (k < 0) return; if (dedo && !(grupo && k >= grupo[0] && k <= grupo[1])) apunta(k); else irVista(dedo ? marcada : k); } };
cu.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // sin esto, el toque también apretaba el botón que aparecía debajo del dedo
addEventListener('wheel', e => { if (!['asiento', 'gol'].includes(vista) || volando) return; e.preventDefault(); if (vista === 'gol') return acerca(Math.exp(-lim(e.deltaY * (e.deltaMode ? 16 : 1), -160, 160) * .0022)); recorre(0, 0, Math.exp(-lim(e.deltaY * (e.deltaMode ? 16 : 1), -160, 160) * .0022), e.clientX, e.clientY); }, { passive: false });
cu.addEventListener('pointerup', suelta); cu.addEventListener('pointercancel', suelta);
// mapa: el navegador ya sabe qué forma hay bajo el mouse o el dedo
{ const S = $('sectores'), fuera = () => { marcaSel(null); $('nube').hidden = true; anticipa(); };
  S.addEventListener('pointermove', e => { if (volando || vista !== 'sector' || e.pointerType === 'touch' || !$('ficha').hidden) return; const s = mapa.sectorDe(e); if (!s) return fuera(); if (s !== sel) { marcaSel(s); const cv = $('n-foto'); cv.hidden = false; mapa.miniatura(s, cv, () => sel === s); anticipa(() => m.bloque(s), 140); } nube(e.clientX, e.clientY, 'Sector ' + s.num, `${NIVEL[s.g.n]}, ${fichas[s.s].zona}`, 'desde ' + eur(desde(partido, s)), (s.fin - s.ini) + ' asientos libres'); });
  S.addEventListener('pointerleave', () => { if (!volando && vista === 'sector' && $('ficha').hidden) fuera(); });
  addEventListener('click', e => { if (volando || vista !== 'sector' || !e.target.closest?.('#flota')) return; const s = mapa.sectorDe(e); if (!s) return quitaSel(); if (e.pointerType === 'touch' || !raton) { $('nube').hidden = true; if (sel === s && !$('ficha').hidden) irAsiento(s); else abreFicha(s); } else irAsiento(s); }); }
$('partidos').addEventListener('wheel', e => { const c = e.currentTarget; if (c.scrollWidth > c.clientWidth && !e.deltaX) { c.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
addEventListener('keydown', e => {
  if (volando || /SELECT|INPUT/.test(document.activeElement?.tagName)) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.key === 'Escape') ({ sector: irInicio, asiento: () => irSector(), vista: () => irAsiento(sec), gol: () => m.corta(), ticket: sigue, vip: irVuelta })[vista]?.();
  if (vista === 'asiento') { if (d) { e.preventDefault(); if (marcada < 0 || !grupo) return apunta(libres[libres.length >> 1]); const v = k => m.aPantalla(X3.V(D.P[k * 3], D.P[k * 3 + 1], D.P[k * 3 + 2] + .6)), o = v(marcada); let b = -1, bd = 1e9; for (const k of libres) { if (k === marcada) continue; const q = v(k), x = q.x - o.x, y = q.y - o.y, a = x * d[0] + y * d[1], l = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (a > 4 && a + l * 2.2 < bd) { bd = a + l * 2.2; b = k; } } if (b >= 0) apunta(b); } else if (e.key === 'Enter' && marcada >= 0 && grupo && document.activeElement === B) irVista(marcada); }
  if (mirando() && d) { e.preventDefault(); m.mirar(-d[0] * .12, -d[1] * .08); }
});
function sigue() { if (!asiento && !esVip) return irSector(); const q = capaAct === 'lienzo' && suya(); if (!q) return esVip ? irVip() : irVista(asiento); muestra(q.vip ? 'vip' : 'vista'); if (q.vip) textoVip(); else textoVista(); }

// ---------- botones ----------
const cl = (id, f) => $(id).addEventListener('click', () => { if (!volando) f(); });
document.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => { if (!volando) irSector(); }));
document.querySelectorAll('[data-paso]').forEach(b => b.addEventListener('click', () => { if (volando || b.getAttribute('aria-current')) return; ({ inicio: irInicio, sector: () => irSector(), asiento: () => sec && irAsiento(sec), ticket })[b.dataset.paso](); }));
document.addEventListener('click', e => { const b = e.target.closest?.('.cuantas [data-n]'); if (b) cantidad(cuantas + +b.dataset.n); });
cl('b-empezar', () => irSector()); cl('b-sin3d', () => { $('sin3d').hidden = true; irSector(); }); cl('b-entrar', () => sel && irAsiento(sel)); cl('b-otro', () => irAsiento(sec)); cl('b-elegir', () => { guardaSitios(false); ticket(); }); cl('b-vip', irVip); cl('b-elegir-vip', () => { guardaSitios(true); ticket(); }); cl('b-volver', irVuelta); document.querySelectorAll('.b-gol').forEach(b => b.addEventListener('click', verGol)); cl('b-corta', () => m.corta()); cl('b-seguir', sigue); cl('b-confirmar', confirma); cl('b-denuevo', () => { $('ticket').hidden = true; irSector(); }); cl('marca', () => { if (vista !== 'inicio' && vista !== 'carga') { $('ticket').hidden = true; irInicio(); } });
cl('b-sentar', () => marcada >= 0 && irVista(marcada)); cl('f-antes', () => sel && abreFicha(vecinoDe(sel, 1))); cl('f-sigue', () => sel && abreFicha(vecinoDe(sel, -1))); cl('b-antes', () => irAsiento(vecinoDe(sec, 1))); cl('b-sigue', () => irAsiento(vecinoDe(sec, -1)));
$('lista').addEventListener('change', e => { const s = sectores[+e.target.value]; if (s) abreFicha(s); });
$('tope-i').addEventListener('input', e => { const x = e.target; tope = +x.value; $('tope-v').textContent = eur(tope); x.style.setProperty('--k', (tope - x.min) / (x.max - x.min)); ideas(); pintaMapa(); });
function precios() {
  const r = {}; sectores.forEach((s, i) => { const p = desde(partido, s), c = fichas[i].cat; r[c] = Math.min(r[c] ?? 1e9, p); }); cat = 0; const x = $('tope-i'); x.min = minimo(partido); x.max = tope = maximo(partido); x.step = 1; x.value = tope; x.style.setProperty('--k', 1); $('tope-v').textContent = eur(tope);
  $('leyenda').replaceChildren(...CATS.map(c => { const b = hace('button'), i = hace('i'); b.type = 'button'; b.id = 'cat-' + c.id; b.setAttribute('aria-pressed', 'false'); i.style.setProperty('--c', c.c); b.append(i, c.n, hace('span', 'desde ' + eur(r[c.id]))); b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; for (const o of $('leyenda').children) o.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', on); cat = on ? c.id : 0; quitaSel(); ideas(); pintaMapa(); }; return b; }));
}
function elige(p, ir = true) {
  partido = p; precios(); if (m) { X3.marcador(p); m.olvida(); guarda.clear(); } resumen(); $('e-tela').style.setProperty('--tela', p.tela); $('e-n').textContent = 'Barça – ' + p.rival; $('e-m').textContent = `${p.larga}, ${p.hora || 'hora por confirmar'}. ${p.torneo}.`; $('e-p').textContent = 'desde ' + eur(minimo(p));
  if (ir) $('p-' + p.id).closest('label').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); }
{ let mes = '', g = null; for (const p of PARTIDOS) { if (p.mes !== mes) { mes = p.mes; g = hace('div', '', 'mes'); g.append(hace('p', mes[0].toUpperCase() + mes.slice(1)), hace('div', '', 'dias')); $('partidos').append(g); } const l = hace('label'), r = Object.assign(hace('input'), { type: 'radio', name: 'partido', id: 'p-' + p.id, checked: p === partido }); l.style.setProperty('--tela', p.tela); r.setAttribute('aria-label', `${p.rival}, ${p.larga}, desde ${eur(minimo(p))}`); l.append(r, hace('i'), hace('span', p.dia.slice(0, 3)), hace('b', p.n), hace('strong', p.corto), hace('em', eur(minimo(p)))); r.onchange = () => elige(p); l.ondblclick = () => { if (!volando) irSector(); }; g.lastChild.append(l); g.style.setProperty('--n', g.lastChild.children.length); } }

// ---------- arranque ----------
const traeMapa = () => { plano.sizes = '(max-aspect-ratio: 9/10) 200vw, 160vw'; plano.srcset = 'img/mapa-m.avif 2240w, img/mapa.avif 3500w'; plano.src = 'img/mapa.avif'; }, traeFinal = () => { $('final').src = `img/final${innerWidth < innerHeight ? '-v' : ''}.avif`; };
cantidad(2); elige(partido, false); acomoda('inicio'); inicio(); addEventListener('resize', () => acomoda());
$('lista').append(new Option('Elegir', '', true, true), ...sectores.map(s => new Option(`${s.num}, ${fichas[s.s].zona}`, s.s)));
(async () => {
  await foto.decode().catch(() => { }); await espera(.05); traeMapa(); // en orden: la portada, el mapa y recién después el 3D
  await plano.decode().catch(() => { });
  try {
    X3 = await import('./motor.js'); R = await import('./rutas.js'); const n = new X3.Motor(cu); await n.carga(k => { kCarga = k; }); n.oyentes.push(() => { const v = { asiento: () => n.bloque(sec), vista: () => n.asiento(asiento), vip: () => n.vip() }[vista]; if (!v || volando) return; const d = v(); n.prepara(d).then(() => { if (!volando && capaAct === 'lienzo') n.muestra(d); }); });
    X3.marcador(partido); m = n; pintaButacas(); listo3d[0](n);
  } catch (e) { console.error(e); roto = e; listo3d[1](e); }
  if (m?.blanda && raton) { const n = $('sin-gpu'); n.hidden = false; n.lastElementChild.onclick = () => { n.hidden = true; }; setTimeout(() => { n.hidden = true; }, 14000); }
  await mapa.traeMiniaturas(); traeFinal(); $('b-empezar').classList.add('lista'); window.visor.todo = true;
})();
window.visor = { get m() { return m; }, elige, PARTIDOS, irInicio, irSector, irAsiento, irVista, irVip, confirma, ticket, guardaSitios, sectores, D, mapa, bolsa, juntas, get X3() { return X3; }, get libres() { return libres; }, get vista() { return vista; }, get volando() { return volando; }, get kCarga() { return kCarga; } };
// medidor: abre la página con #fps al final de la dirección. Muestra la velocidad real y la tarjeta de video que está usando el navegador
if (/fps/.test(location.hash)) { const o = B.appendChild(hace('pre', '', 'fps')); let l = [], a = 0, w = 0; const f = t => { requestAnimationFrame(f); if (a) l.push(t - a); a = t; if (t - w < 500 || l.length < 2) return; w = t; const s = [...l].sort((x, y) => x - y), e = capaAct !== 'lienzo' ? '3D en pausa' : m.falta() ? 'afinando la imagen' : 'imagen lista, 3D en pausa'; o.textContent = `${Math.round(1000 / s[s.length >> 1])} cuadros por segundo, el más lento ${Math.round(s.at(-1))} ms\n${m ? `${e}\nCalidad ${m.nivel} de 2, ${m.msMP.toFixed(1)} ms por millón de píxeles, ${m.W} x ${m.H}\n${m.tarjeta}` : `Cargando el 3D: ${Math.round(kCarga * 100)} %`}`; l = []; }; requestAnimationFrame(f); }

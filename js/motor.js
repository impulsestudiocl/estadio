// Escena, calidad automática y vuelos de cámara.
import * as T from './three.module.min.js';
import { u } from './luz.js';
import { Post, Pano } from './post.js';
import { carga } from './carga.js';
import { boveda } from './cielo.js';
import { hormigon, bocas, columnas, barandal, letrero } from './estadio.js';
import { techo, uEnc, uTecho } from './techo.js';
import { gente } from './gente.js';
import { pasto, arcos } from './cancha.js';
import { cintas, losas, Cerca, sectores, D, info, lejos, NS } from './butacas.js';
import { ciudad } from './ciudad.js';
import { palco, Y0 } from './palco.js';
import { barandas, placas } from './detalle.js';
import { HX, HY, VIP, G, punto, FOCOS } from './geo.js';
const V = (x, y, z) => new T.Vector3(x, y, z), lim = (v, a, b) => Math.min(b, Math.max(a, v)), sua = t => Math.min(1, t * t * t * (t * (t * 6 - 15) + 10));

/** cronómetro de la tarjeta de video: dice cuántos milisegundos ocupó de verdad cada dibujo, sin frenar la página */
class Reloj {
  constructor(gl) { this.gl = gl; this.x = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.cola = []; this.libres = []; this.on = null; }
  abre(k) { if (!this.x || this.on || this.cola.length > 5) return; const q = this.libres.pop() || this.gl.createQuery(); this.gl.beginQuery(this.x.TIME_ELAPSED_EXT, q); this.on = [q, k]; }
  cierra() { if (!this.on) return; this.gl.endQuery(this.x.TIME_ELAPSED_EXT); this.cola.push(this.on); this.on = null; }
  lee(f) { const g = this.gl; if (!this.cola.length) return; const malo = g.getParameter(this.x.GPU_DISJOINT_EXT); while (this.cola.length && g.getQueryParameter(this.cola[0][0], g.QUERY_RESULT_AVAILABLE)) { const [q, k] = this.cola.shift(), ms = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; if (!malo) f(k, ms); this.libres.push(q); } }
}
const medio = l => [...l].sort((a, b) => a - b)[l.length >> 1];

export class Motor {
  constructor(lienzo) {
    this.movil = matchMedia('(pointer: coarse)').matches || innerWidth < 700; this.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const op = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }, gl = lienzo.getContext('webgl2', op); this.r = new T.WebGLRenderer({ canvas: lienzo, context: gl, ...op }); // sin transparencia: el navegador no tiene que mezclar el lienzo con lo que hay detrás
    this.rel = new Reloj(gl); { const x = gl.getExtension('WEBGL_debug_renderer_info'); this.tarjeta = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); this.blanda = /swiftshader|llvmpipe|softpipe|software|basic render|warp/i.test(this.tarjeta); }
    this.hz = 16.7; this.cada = 1; this.meta = 8.3; this.lote = 5; this.tr = 6; this.tra = null; this.pausa = 0; this.fr = []; this.lentos = [0, 0]; this.gm = 0; this.r.outputColorSpace = T.LinearSRGBColorSpace; this.r.info.autoReset = false; this.post = new Post(this.r);
    this.e = new T.Scene(); this.c = new T.PerspectiveCamera(40, 1, .12, 32000); this.c.up.set(0, 0, 1); this.exp = .17; this.zoom = 0; this.esc = 1; this.nivel = 2; this.ft = []; this.mira = { yaw: 0, pit: 0, ay: 0, ap: 0 }; this.vuelo = null; this.sucio = 9; this.oyentes = []; const so = this.movil ? 1024 : 2048; this.rs = new T.WebGLRenderTarget(so, so, { depthBuffer: true }); this.rs.depthTexture = new T.DepthTexture(so, so, T.UnsignedIntType); this.nada = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.nada.needsUpdate = true; u.tSo.value = this.nada; u.uMS.value = new T.Matrix4(); u.uLuz.value = V(0, 0, 60); this.cs = new T.PerspectiveCamera(20, 1, 1, 300); this.nt = 0; this.lento = 0; this.tomas = this.movil ? 12 : 24;
    this.mar = new T.DataTexture(new Uint8Array(NS * 4), NS, 1, T.RGBAFormat); this.mar.needsUpdate = true; this.post.fin.uniforms.tMar.value = this.mar; this.sen = this.post.fin.uniforms; this.ced = null; this.ocupa = 0;
    this.v = { p: V(0, -300, 200), q: new T.Quaternion(), f: 40 };
  }
  async carga(avisa) {
    await document.fonts.load('800 40px Archivo').catch(() => { }); const d = await carga(k => avisa(k * .8)), M = d.M; u.uLF.value = d.lf; u.uLC.value = d.lc; u.uLP.value = d.lp; u.uS1.value = d.s1; u.uS2.value = d.s2;
    const neg = new T.CubeTexture(Array(6).fill(0).map(() => { const c = document.createElement('canvas'); c.width = c.height = 4; return c; })); neg.needsUpdate = true; u.uEnv.value = neg;
    const pausa = () => new Promise(r => setTimeout(r)); await pausa();
    this.cie = boveda(); this.est = new T.Group(); this.hor = hormigon(lejos); this.est.add(this.hor); await pausa(); this.boc = bocas(); this.bar = barandas(); this.tec = techo(); this.gen = gente(this.movil); this.fac = new T.Group(); this.fac.add(columnas(), barandal(), letrero(), this.gen); this.est.add(this.boc, this.fac, this.tec, pasto(), arcos(), this.bar, placas()); await pausa(); avisa(.86); this.cin = cintas(); this.los = losas(); this.est.add(this.cin, this.los); await pausa(); this.cer = new Cerca(M, this.movil); this.est.add(this.cer.g); this.ciu = ciudad(M, this.movil); this.pal = palco(M, d.sala, d.sillon); this.e.add(this.cie, this.est, this.ciu, this.pal); avisa(.92); await pausa();
    this.e.traverse(o => { if (o.isMesh || o.isPoints) { o.matrixAutoUpdate = false; o.updateMatrix(); } }); this.e.updateMatrixWorld(true);
    // reflejo: foto de 360° desde el centro del estadio, con las luces encendidas
    u.uFocos.value = 1; uEnc.value = 99; this.cer.g.visible = false; const rt = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cc = new T.CubeCamera(.5, 32000, rt); cc.up.set(0, 0, 1); cc.position.set(0, 0, 18); cc.update(this.r, this.e); u.uEnv.value = rt.texture; this.cer.g.visible = true;
    avisa(.95); if (this.r.compileAsync) await this.r.compileAsync(this.e, this.c).catch(() => { }); await this.post.prepara(); this.medida(); addEventListener('resize', () => this.medida()); await pausa(); if (!this.blanda || /fps/.test(location.hash)) { await this.calienta(); avisa(.98); } await this.prueba(); avisa(1);
  }
  medida(avisa = true) {
    const w = this.r.domElement.clientWidth || innerWidth, h = this.r.domElement.clientHeight || innerHeight; this.w = w; this.h = h; this.asp = w / h; const tope = this.tope || (this.movil ? 1.25e6 : 2.5e6), d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(tope / (w * h))) * (this.chica || 1); this.dpr = d; this.r.setPixelRatio(1); this.r.setSize(Math.round(w * d), Math.round(h * d), false); this.post.medida(Math.round(w * d), Math.round(h * d)); this.ligera(); this.tra = null; this.sen.uPxm.value = Math.max(1, d); this.c.aspect = this.asp; this.ced = null; this.pan?.suelta(); this.pan = null; if (avisa) { this.sucio = 9; this.oyentes.forEach(f => f()); }
  }
  /** el lienzo del movimiento tiene como tope 1,5 millones de píxeles; esc dice qué parte se usa y cambia de un cuadro a otro */
  ligera() { this.kb = Math.min(1, Math.sqrt((this.movil ? 9e5 : 1.5e6) / (this.post.w * this.post.h))); this.post.ligera(this.kb, this.nivel && !this.movil ? 4 : 2); }
  /** espera a que la tarjeta termine, sin trabar la página */
  valla() { const gl = this.r.getContext(); return new Promise(ok => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); const f = () => { if (gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED) return setTimeout(f, 4); gl.deleteSync(s); ok(); }; f(); }); }
  movida(k = this.esc) { this.dibuja(this.post.mv, this.c, k); this.post.sale(this.exp, 0, this.post.mv, 0, true, k); }
  /** pasa por todas las vistas en chiquitito mientras se ve la portada: así ningún material se estrena en pleno vuelo, que es lo que pega el tirón */
  async calienta() {
    const s = sectores.find(q => q.num === 214) || sectores[0], k = s.ini + 200, p = this.post, so = this.fz; this.exp = .3;
    for (const [d, ab, fz] of [[this.aerea(0), 0], [this.cenital(), 1], [this.bloque(s), 0, s.s], [this.asiento(k), 0, s.s], [this.vip(), 0], [this.final(0), 0]]) {
      this.pon(d); this.fz = fz; uTecho.value = this.tAb = ab; this.paso(0, 0); u.uFino.value = 0; this.dibuja(p.mv, this.c, .1); await this.valla(); u.uFino.value = 1; if (d.zona) this.proyecta(1); p.a.scissorTest = true; p.a.scissor.set(0, 0, 64, 64); this.dibuja(p.a); p.a.scissorTest = false; await this.valla(); if (d.ids) { this.identifica(d.ids, false); await this.valla(); }
    }
    this.fz = so; uTecho.value = this.tAb = 0; this.cer.mira({ position: V(0, 0, 900) }); u.uSo.value = 0;
  }
  /** al cargar se cronometra la tarjeta en las dos vistas más pesadas, a tamaño completo y a la mitad. De ahí sale cuánta resolución aguanta el movimiento sin perder cuadros */
  async prueba() {
    const gl = this.r.getContext(), px = new Uint8Array(4), R = this.rel, s = sectores.find(q => q.num === 214) || sectores[0], cu = [];
    { const d = []; let a = 0; await Promise.race([new Promise(ok => { const f = t => { if (a) d.push(t - a); a = t; d.length < 16 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); }), new Promise(ok => setTimeout(ok, 700))]); if (d.length > 7) this.hz = lim(d.sort((x, y) => x - y)[d.length * .4 | 0], 4, 17); }
    this.cada = Math.max(1, Math.floor(16.7 / this.hz + .12)); this.meta = Math.min(8.3, this.hz * this.cada * .5); this.lote = Math.min(5, this.hz * .42); this.meta0 = this.meta; // en pantallas de 120 a 240 Hz el 3D va a la mitad o menos y los botones siguen a la velocidad de la pantalla
    const uno = this.blanda && !/fps/.test(location.hash) ? async k => 40 + 260 * k * k : async k => { // milisegundos de un cuadro en movimiento
      let ms = 1e9; if (R.x) { for (let i = 0; i < 4; i++) { R.abre('p'); this.movida(k); R.cierra(); await this.valla(); let v = 0; for (let e = 0; !v && e < 12; e++) { R.lee((_, x) => { v = x; }); if (!v) await new Promise(r => setTimeout(r, 4)); } if (v) ms = Math.min(ms, v); if (ms > 60 && ms < 1e9) break; } if (ms < 1e9) return ms; R.x = null; }
      const saca = () => { this.movida(k); this.r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; { const t = performance.now(); this.movida(k); await this.valla(); ms = performance.now() - t; } if (ms < 45) for (let i = 0; i < 4; i++) { const t = performance.now(); saca(); if (i) ms = Math.min(ms, performance.now() - t); } return ms; };
    u.uFino.value = 0; for (const d of [this.asiento(s.ini + 200), this.aerea(0)]) { this.pon(d); this.paso(0, 0); const m1 = await uno(1), m2 = m1 > 90 ? m1 * .5 : await uno(.5), b = Math.max(.01, (m1 - m2) / .75); cu.push({ m1, a: Math.max(0, m1 - b), b }); }
    const q = cu[0].m1 > cu[1].m1 ? cu[0] : cu[1], f = /calidad=(\d)/.exec(location.hash), k = Math.sqrt(Math.max(0, this.meta - q.a) / q.b); this.ms = q.m1; this.costo = q;
    this.nivel = f ? +f[1] : this.blanda || q.a + q.b * .2 > this.meta * 1.8 ? 0 : k > 1.1 ? 2 : 1; this.esc = lim(k, .45, 1); this.tr = lim(Math.ceil(q.m1 / this.kb ** 2 * 1.4 / this.lote), 1, 20);
    if (!this.nivel) { this.tomas = this.blanda ? 8 : this.movil ? 10 : 14; this.quieto = true; this.rs.setSize(1024, 1024); } else if (this.nivel === 1) this.tomas = Math.min(this.tomas, 18);
    this.post.suave(this.nivel === 2 && !this.movil ? 4 : 0); if (this.blanda && !f) { this.tope = 1e6; this.medida(false); } else this.ligera(); // nivel 0: sin vuelos, cada vista es una foto que se dibuja una vez
  }
  /** cuánta resolución usar mientras la cámara se mueve. ms: lo que ocupó la tarjeta en el último cuadro medido */
  ajusta(ms) { this.gm = ms; if (this.fijo) return; const r = ms / this.meta; if (r > 1.12) this.esc = Math.max(.45, this.esc * Math.max(.8, Math.sqrt(1 / r))); else if (r < .72 && this.esc < (this.techoE || 1)) this.esc = Math.min(1, this.esc * 1.03); }
  /** dt: tiempo real entre dos cuadros del 3D. Si se atrasan aunque la tarjeta diga que alcanza, baja la meta. Si ni con lo mínimo llega, las próximas vistas usan fundidos */
  ritmo(dt) {
    if (dt > .25) { this.ft = []; return; } this.ft.push(dt * 1000); if (this.ft.length < 10) return; const m = medio(this.ft), H = this.hz * this.cada; this.ft = []; if (this.fijo) return;
    if (m > H * 1.35) { if (this.rel.x && this.gm < this.meta) this.meta = Math.max(3.5, this.meta * .85); if (!this.rel.x) { this.techoE = this.esc * .97; this.ajusta(this.meta * m / H); } if (this.esc < .47 && m > 30 && ++this.lento > 2) { this.nivel = 0; this.quieto = true; } } else { this.lento = 0; this.meta = Math.min(this.meta0 || 9, this.meta * 1.02); if (!this.rel.x) this.ajusta(this.meta * .7); }
  }

  // ---------- Vistas ----------
  fovAjuste(ancho, alto, dist, margen = [1, 1]) { const a = Math.max(alto / margen[1], ancho / margen[0] / this.asp); return lim(2 * Math.atan(a / 2 / dist) * 180 / Math.PI, 8, 100); }
  vista(p, m, f, up = V(0, 0, 1)) { const o = new T.Matrix4().lookAt(p, m, up); return { p: p.clone(), q: new T.Quaternion().setFromRotationMatrix(o), f }; }
  aerea(t) { // en pantallas anchas el estadio queda a la derecha del título y sobre el calendario
    const v = this.asp < .8, ancha = this.ancha, a = .78 + t * .02, R = v ? 470 : ancha ? 392 : 430, z = v ? 300 : ancha ? 178 : 236, l = ancha ? -74 : 0, dx = -Math.sin(a) * l, dy = Math.cos(a) * l; if (v) { // en vertical: el estadio entra entero, centrado en el hueco entre el título y el calendario
      const c = this.hueco(this.h < 700 ? 112 : 160, this.h < 700 ? 322 : 350), lejos = Math.max(332 / this.asp, 142 / c.k), r = this.vista(V(Math.cos(a) * lejos * .84, Math.sin(a) * lejos * .81, lejos * .54), V(0, 0, 22), 44); r.q.multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.atan((.5 - c.c) * 2 * Math.tan(22 * Math.PI / 180)))); return r; }
    return this.vista(V(Math.cos(a) * R + dx, Math.sin(a) * R * .96 + dy, z), V(dx, dy, ancha ? -30 : -44), 38); }
  /** pantalla apaisada: los textos van a la izquierda y el estadio a la derecha. También en un celular acostado */
  get ancha() { return this.asp > 1.45 && (this.w > 980 || this.h < 560); }
  /** franja libre entre los textos de arriba y los controles de abajo, en fracción del alto */
  hueco(arriba, abajo) { const h = this.h, k = Math.max(h - arriba - abajo, h * .2); return { c: (arriba + k / 2) / h, k: k / h }; }
  cenital() { const d = this.cenital_(); d.ids = 1; return d; }
  cenital_() { const v = this.asp < .9, H = 560; const hu = this.hueco(112, 252), f = v ? this.fovAjuste(238, 284, H, [.98, hu.k]) : this.fovAjuste(284, 236, H, [.9, .80]); const ancha = this.ancha, f2 = ancha ? this.fovAjuste(284, 232, H, [.68, .95]) : f, des = V(ancha ? .13 * 2 * H * Math.tan(f2 * Math.PI / 360) * this.asp : 0, 0, 0); const sube = v ? (hu.c - .5) * 2 * H * Math.tan(f * Math.PI / 360) : 0; return this.vista(V(sube, v || ancha ? 0 : 14, H).add(des), V(sube, v || ancha ? 0 : 7, 0).add(des), f2, v ? V(1, 0, 0) : V(0, -1, 0)); }
  bloque(s) {
    const g = s.g, f = g.filas, a = f[0], b = f.fin, t = s.t, c = Math.cos(t), n = Math.sin(t), dm = (a.d + b.d) / 2, zm = (a.z + b.z) / 2 + .5, al = Math.atan2(b.z - a.z, b.d - a.d), be = al * .28 + (g.n === 1 ? .16 : .06), dist = this.asp < .8 ? 25 : 22, m = punto(t, dm), M = V(m[0], m[1], zm), P = V(m[0] - c * Math.cos(be) * dist, m[1] - n * Math.cos(be) * dist, zm + Math.sin(be) * dist);
    const lar = Math.hypot(b.z - a.z, b.d - a.d), ap = lar * Math.sin(al + be) + 1.6, an = 13.6; const v = this.asp < .8; const r = this.vista(P, M.clone().add(V(0, 0, v ? -.4 : 0)), this.fovAjuste(an, ap, dist, v ? [1.02, .78] : [.9, .88])); r.zona = [M, 15.5]; r.ids = 2; return r;
  }
  /** desde la butaca: la mirada queda a la altura en que entran la cancha entera y el anillo de focos */
  asiento(k) { const a = D.A[k], c = Math.cos(a), s = Math.sin(a), p = V(D.P[k * 3] + c * .02, D.P[k * 3 + 1] + s * .02, D.P[k * 3 + 2] + 1.2), v = this.asp < .8, m = V(p.x * .12, p.y * .08, 0), f = v ? 76 : 60, d = Math.hypot(m.x - p.x, m.y - p.y), an = (Math.atan2(63 - p.z, d + 92) * 180 / Math.PI - f * (v ? .27 : .335)) * Math.PI / 180; m.z = p.z + Math.tan(an) * d; const r = this.vista(p, m, f); r.libre = true; r.lente = .0045; r.zona = [V(p.x - c * 5, p.y - s * 5, p.z - 2.6), 13]; return r; }
  vip() { const v = this.asp < .8; const r = this.vista(V(0, Y0 + 2.95, VIP.z0 + 2.02), V(0, 4, v ? 3 : 1), v ? 82 : 62); r.libre = true; r.vip = true; r.lente = .006; r.zona = [V(0, Y0 - 5, VIP.z0 - 2), 13]; return r; }
  final(t = 0) { const v = this.asp < .8, a = -.203 + .09 * Math.sin(t * .07), R = 327, ancha = this.ancha; return this.vista(V(Math.cos(a) * R, Math.sin(a) * R, v ? 42 : 34), V(0, ancha ? -84 : 0, v ? -34 : ancha ? 32 : 10), v ? 70 : ancha ? 51 : 40); }

  // ---------- Vuelos ----------
  /** vuela por puntos intermedios; la mirada gira por su propio camino */
  va(d, seg, { pasa = [], giros = [], exp = .17, blur = 1, al } = {}) {
    if (this.quieto) { this.corte?.(d); seg = .01; pasa = []; giros = []; }
    const o = { p: this.c.position.clone(), q: this.c.quaternion.clone(), f: this.c.fov }; this.mirar0();
    const pts = [o.p, ...pasa, d.p], cur = pts.length > 2 ? new T.CatmullRomCurve3(pts, false, 'centripetal') : null; if (cur) cur.arcLengthDivisions = 400;
    this.vuelo = { o, d, cur, qs: [{ t: 0, q: o.q }, ...giros, { t: 1, q: d.q }], t: 0, seg, e0: this.exp, e1: exp, blur, al }; this.destino = d; this.sucio = 9; this.ft = []; this.techoE = Math.min(1, (this.techoE || 1) * 1.08); return new Promise(ok => this.vuelo.ok = ok);
  }
  pon(d) { this.vuelo = null; this.destino = d; this.c.position.copy(d.p); this.c.quaternion.copy(d.q); this.c.fov = d.f; this.c.updateProjectionMatrix(); this.mirar0(); this.sucio = 2; }
  mirar0() { const m = this.mira; m.yaw = m.pit = m.ay = m.ap = 0; this.mov = false; this.tp = 0; }
  /** gira la mirada desde el asiento */
  mirar(dy, dp) { const m = this.mira; m.yaw = lim(m.yaw + dy, -1.25, 1.25); m.pit = lim(m.pit + dp, -.62, .55); this.mov = true; }
  bloquea(k) { this.fz = k; }
  /** el techo se recoge para mirar todos los sectores desde arriba y para que la cámara pase */
  abre(si) { this.tAb = si ? 1 : 0; if (this.quieto) { uTecho.value = this.tAb; this.sucio = 9; } }
  paso(dt, t) {
    u.uT.value = t; const c = this.c, f = this.vuelo; let vel = 0;
    if (f) {
      f.t = Math.min(1, f.t + dt / f.seg); const k = sua(f.t), p0 = c.position.clone(); if (f.cur) f.cur.getPointAt(k, c.position); else c.position.lerpVectors(f.o.p, f.d.p, k); let i = 0; while (i < f.qs.length - 2 && k > f.qs[i + 1].t) i++; const a = f.qs[i], b = f.qs[i + 1], e = lim((k - a.t) / (b.t - a.t), 0, 1); c.quaternion.slerpQuaternions(a.q, b.q, f.qs.length > 2 ? e * e * (3 - 2 * e) : e); c.fov = f.o.f + (f.d.f - f.o.f) * k; this.exp = f.e0 + (f.e1 - f.e0) * k; vel = p0.distanceTo(c.position) / Math.max(dt, .004) * f.blur; if (f.al) f.al(k); this.sucio = 4; if (f.t >= 1) { this.vuelo = null; f.ok?.(); }
    } else if (this.destino?.libre) { const m = this.mira, d = this.destino, k = Math.min(1, dt * 14); m.ay += (m.yaw - m.ay) * k; m.ap += (m.pit - m.ap) * k; if (this.mov) { if (Math.abs(m.ay - m.yaw) + Math.abs(m.ap - m.pit) < 2e-4) { m.ay = m.yaw; m.ap = m.pit; this.mov = false; } if (!this.pan?.sirve(d)) this.sucio = 2; } c.quaternion.setFromAxisAngle(V(0, 0, 1), m.ay).multiply(d.q).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), m.ap)); }
    { const z = this.tAb || 0; if (uTecho.value !== z) { const d = dt / 1.5; uTecho.value = z > uTecho.value ? Math.min(z, uTecho.value + d) : Math.max(z, uTecho.value - d); this.sucio = Math.max(this.sucio, 3); } this.tec.visible = uTecho.value < 1; }
    c.near = c.position.z > 90 || Math.hypot(c.position.x, c.position.y) > 150 ? 3 : .12; c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.zoom += (lim(vel * .00055, 0, .11) - this.zoom) * Math.min(1, dt * 8); if (this.zoom < .002) this.zoom = 0; const lejos = c.position.length() > 240; const rc = Math.hypot(c.position.x, c.position.y); const dentro = rc < 112 && c.position.z < 56 && !this.tAb; this.fac.visible = !dentro; this.ciu.children.forEach(o => { o.visible = !dentro || !!o.lejos; }); this.pal.visible = Math.hypot(c.position.x, c.position.y - Y0) < 60 && c.position.z < 60; u.uPalco.value = this.pal.visible ? 1 : 0; if (lejos && this.fz === undefined) { if (this.cer.n) { this.cer.mira({ position: V(0, 0, 900) }); this.cer.g.visible = false; } } else { this.cer.g.visible = true; if (!(this.mov && this.pan?.sirve(this.destino))) this.cer.mira(c, this.fz ?? -1, true); }
  }
  /** elige un foco según cuánto alumbra la zona y guarda qué queda tapado visto desde él */
  proyecta(n) {
    const z = this.destino?.zona; if (!z) { u.uSo.value = 0; return; } const [q, R] = z;
    if (this.zz !== z) { this.zz = z; let a = 0; this.pes = FOCOS.map(f => { const x = q.x - f.x, y = q.y - f.y, k = q.z - f.z, l = Math.hypot(x, y, k), c = Math.cos(f.t), s = Math.sin(f.t); return a += Math.max(0, (-c * .943 * x - s * .943 * y - .333 * k) / l) ** 1.5 / (l * l); }); this.pes = this.pes.map(v => v / a); }
    const h = (n * .61803 + .3) % 1, i = Math.max(0, this.pes.findIndex(v => v >= h)), f = FOCOS[i], a = (n * .7549) % 1 - .5, b = (n * .5698) % 1 - .5, c = Math.cos(f.t), s = Math.sin(f.t), k = this.cs; k.position.set(f.x - s * 5.2 * a - c * .3, f.y + c * 5.2 * a - s * .3, f.z + 2.8 * b); const l = k.position.distanceTo(q); k.up.set(0, 0, 1); k.lookAt(q); k.fov = Math.atan(R / l) * 114.6; k.near = Math.max(1, l - R * 1.6); k.far = l + R * 1.8; k.updateProjectionMatrix(); k.updateMatrixWorld();
    const v = [this.cie, this.ciu, this.pal, ...this.est.children].map(o => [o, o.visible]); v.forEach(o => { o[0].visible = false; }); for (const o of [this.hor, this.boc, this.bar, this.cer.g]) o.visible = true; u.uSo.value = 0; u.uProf.value = 1; u.tSo.value = this.nada; this.r.setRenderTarget(this.rs); this.r.clear(); this.r.render(this.e, k); v.forEach(o => { o[0].visible = o[1]; }); this.cer.g.visible = true; u.uProf.value = 0; u.uSo.value = this.sk ?? 1; u.tSo.value = this.rs.depthTexture; u.uMS.value.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); u.uLuz.value.copy(k.position);
  }
  get quieta() { return this.sucio <= 0 && !this.vuelo && !this.mov; }
  dibuja(rt = this.post.a, c = this.c, k = 1) { if (rt === this.post.mv) { this.post.parte(k); u.uPx.value = this.dpr * this.kb * k; } else u.uPx.value = this.dpr; this.r.setRenderTarget(rt); this.r.clear(); this.r.render(this.e, c); }
  /** Tres estados. Se mueve: un cuadro liviano. Mira alrededor: recorre el panorama. Quieta: suma tomas hasta quedar limpia como foto y después no gasta nada */
  pinta() {
    this.r.info.reset(); const p = this.post, c = this.c, d = this.destino, R = this.rel; R.lee((k, ms) => { if (k === 'f') this.fr.push(ms); else if (k === this.esc) this.ajusta(ms); });
    if (this.mov && !this.vuelo && this.pan?.sirve(d)) { this.pan.mira(c); p.sale(this.exp, 0, p.b); this.nt = 0; this.tra = null; this.verP = true; this.sucio = 0; return; }
    if (!this.quieta) { u.uFino.value = 0; this.nt = 0; this.tra = null; this.pausa = 0; this.verP = false; this.ced = null; const s = this.so || 0; this.so = !this.zz || this.vuelo || this.zz !== d?.zona ? s * .86 : s + (.5 - s) * .3; if (this.so < .01) this.so = 0; u.uSo.value = this.s0 = this.so; const k = this.uk = this.esc; if (this.par = !this.par) R.abre(k); this.dibuja(p.mv, c, k); p.sale(this.exp, this.zoom, p.mv, 0, true, k); R.cierra(); this.sucio--; return; }
    const ocupada = performance.now() < this.ocupa && this.nt > 3; if (!ocupada && this.pausa > 0) this.pausa--; else if (!ocupada && this.avanza()) return;
    if (this.cambio) { this.cambio = false; p.repite(this.ced ? this.ced.modo : 0); }
  }
  /** Un solo paso corto por cuadro: anotar las butacas, la sombra, una franja de la imagen o sumarla. Así la tarjeta siempre queda libre para que el navegador mueva botones y fundidos. Devuelve si cambió lo que hay en pantalla */
  avanza() {
    const p = this.post, c = this.c, d = this.destino, tot = this.tomas, giros = [2, 4, 6][this.nivel], pan = d?.libre && this.panorama(d); let t = this.tra; u.uFino.value = 1;
    if (!t) {
      if (this.nt < 1 && d?.ids && !this.ced) { this.cer.g.visible && this.cer.mira(c, this.fz ?? -1); this.identifica(d.ids); return false; }
      const cara = pan && (this.nt > 2 && !pan.sirve(d) || this.nt >= tot) && pan.sigue(giros); if (!cara && this.nt >= tot) return false; const N = pan?.N; this.reparte();
      t = this.tra = cara ? { cara, n: cara.n, c: cara.cam, rt: pan.ms, W: N, H: N, l: 0, sk: cara.n === 1 ? .6 : 1, px: N / this.h * Math.tan(c.fov * Math.PI / 360) } : { n: this.nt + 1, c, rt: p.a, W: p.w, H: p.h, l: d?.lente || 0, px: this.dpr }; t.f = -1; t.N = lim(Math.round(this.tr * t.W * t.H / (p.w * p.h)), 1, 20); if (this.corta) t.N = Math.ceil(t.N / 5);
      if (!cara) { t.e = Math.min(1, (t.n - 1) / tot * 2.6); const s0 = this.s0 || 0; t.sk = this.verP ? 1 : s0 + (1 - s0) * t.e; }
    }
    do {
      if (t.f < 0) { this.cer.g.visible && this.cer.mira(t.c, this.fz ?? -1); this.sk = t.sk; this.proyecta(t.n); }
      else if (t.f < t.N) this.franja(t);
      else if (t.f === t.N) { if (t.cara) pan.suma(t.cara); else { this.nt = t.n; t.q = t.n === 1 ? 1 : .35 + t.e; this.sw = t.n === 1 ? 1 : this.sw + t.q; p.acumula(t.q / this.sw); } }
      else { this.tra = null; return !t.cara && this.muestra(t.n, tot); }
      t.f++;
    } while (t.N === 1); this.pausa = this.aire || 0; return false;
  }
  /** una franja de la toma, corrida menos de un píxel respecto de la anterior */
  franja({ n, c, rt, W, H, l, px, f, N }) {
    const h = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = i / b | 0; } return r; }, o = c.position.clone(), R = Math.sqrt(h(n, 5)) * l, a = h(n, 7) * 6.2832, y = Math.round(H * f / N), q = this.dpr; if (l) c.position.add(V(1, 0, 0).applyQuaternion(c.quaternion).multiplyScalar(Math.cos(a) * R)).add(V(0, 1, 0).applyQuaternion(c.quaternion).multiplyScalar(Math.sin(a) * R));
    c.setViewOffset(W, H, h(n, 2) - .5, h(n, 3) - .5, W, H); c.updateMatrixWorld(); rt.scissorTest = N > 1; rt.scissor.set(0, y, W, Math.round(H * (f + 1) / N) - y); this.dpr = px; this.rel.abre('f'); this.dibuja(rt, c); this.rel.cierra(); this.dpr = q; rt.scissorTest = false; c.clearViewOffset(); c.position.copy(o); c.updateMatrixWorld();
  }
  muestra(n, tot) {
    const p = this.post;
    if (this.verP) { const k = (n - tot * .5) / (tot * .4); if (k <= 0) return false; if (k < 1) { this.pan.mira(this.c); p.acumula(k, p.acu, p.b); p.sale(this.exp, 0, p.b); return true; } this.verP = false; }
    if (n < 3 && !p.a.samples && !this.corta || n > 4 && n % 2 && n < tot) return false; p.sale(this.exp, 0, p.acu, this.ced ? this.ced.modo : 0); this.cambio = false; return true; // sin suavizado por muestra, las dos primeras tomas se ven dentadas: se espera a la tercera
  }
  /** en cuántas franjas partir la imagen, según lo que tardó la más pesada de la toma anterior */
  reparte() {
    let r = 0; if (this.rel.x) { if (this.fr.length < Math.min(4, this.tr)) return; r = Math.max(...this.fr) / this.lote; this.fr = []; } else { const [n, m] = this.lentos; if (n < 8) return; r = m / n > .25 ? 1.5 : m ? 1 : .8; this.lentos = [0, 0]; }
    if (r > 1.2) this.tr = Math.min(20, Math.ceil(this.tr * Math.min(2, r))); else if (r < .6) this.tr = Math.max(1, Math.floor(this.tr * Math.max(.6, r / .8))); this.aire = this.tr >= 20 && r > 1.4 ? Math.min(5, Math.round(r) - 1) : 0;
  }
  /** cuadro atrasado mientras se terminaba la imagen quieta */
  nota(dt) { if (this.tra) { this.lentos[0]++; if (dt * 1000 > this.hz * 1.6) this.lentos[1]++; } }
  panorama(d) { if (!this.pan) { const f = this.post.h / 2 / Math.tan(d.f * Math.PI / 360); this.pan = new Pano(this.post, Math.min(this.movil || !this.nivel ? 1024 : 1536, Math.ceil(f * 2 / 64) * 64), this.post.a.samples); } this.pan.apunta(d); return this.pan; }
  /** anota qué sector o butaca hay en cada píxel. Se dibuja una vez por vista y se lee sin frenar la página */
  identifica(modo, lee = true) {
    const v = [this.cie, this.ciu, this.pal, ...this.est.children].map(o => [o, o.visible]), ver = modo === 1 ? [this.los] : [this.hor, this.boc, this.bar, this.cer.g, this.cin], p = this.post; v.forEach(o => { o[0].visible = false; }); ver.forEach(o => { o.visible = true; }); u.uProf.value = 2; this.r.setRenderTarget(p.id); const a = this.r.getClearAlpha(); this.r.setClearAlpha(0); this.r.clear(); this.r.render(this.e, this.c); this.r.setClearAlpha(a); u.uProf.value = 0; v.forEach(o => { o[0].visible = o[1]; });
    if (!lee) return; const { w, h, rt } = p.copiaId(), ced = this.ced = { modo, w, h, b: null }, b = new Uint8Array(w * h * 4); this.r.readRenderTargetPixelsAsync(rt, 0, 0, w, h, b).then(() => { ced.b = b; }).catch(() => { }); // se lee a media resolución: cuatro veces menos datos
  }
  /** qué hay bajo el punto (x, y): sector o butaca. Si cae en un hueco busca alrededor hasta r píxeles. undefined: todavía no se sabe */
  bajo(x, y, r = 0) {
    const c = this.ced; if (!c?.b) return undefined; const k = c.w / this.w, X = Math.round(x * k), Y = Math.round((this.h - y) * k), lee = (i, j) => { if (i < 0 || j < 0 || i >= c.w || j >= c.h) return -1; const q = (j * c.w + i) * 4, b = c.b; return c.modo === 1 ? b[q + 3] - 1 : b[q] + b[q + 1] * 256 + b[q + 2] * 65536 - 1; };
    let v = lee(X, Y); if (v >= 0 || !r) return v; for (let e = 2; e <= r * k; e += 2) for (let a = 0; a < 16; a++) { v = lee(Math.round(X + Math.cos(a * .3927) * e), Math.round(Y + Math.sin(a * .3927) * e)); if (v >= 0) return v; } return -1;
  }
  /** cambió el resaltado: basta repetir el último paso */
  marca() { this.cambio = true; if (this.quieta) this.ocupa = performance.now() + 90; }
  toca() { this.ocupa = performance.now() + 120; }
  /** copia lo que hay en pantalla, para fundirlo con la vista que sigue */
  copia(c) { const l = this.r.domElement, k = Math.min(1, 1440 / l.width), p = this.post; if (!p.ult) return; if (this.verP || this.mov) { this.pan?.mira(this.c); p.sale(this.exp, 0, p.b); } else p.repite(0); c.width = Math.round(l.width * k); c.height = Math.round(l.height * k); c.getContext('2d').drawImage(l, 0, 0, c.width, c.height); }
  /** foto de lo que se ve, para el ticket */
  foto(w, h) { const l = this.r.domElement, c = document.createElement('canvas'), p = this.post; c.width = w; c.height = h; if (this.verP || this.mov) { this.pan.mira(this.c); p.sale(this.exp, 0, p.b); } else if (this.nt > 2) p.sale(this.exp, 0, p.acu); else p.sale(this.exp, 0, p.mv, 0, true, this.uk); const k = Math.max(w / l.width, h / l.height), a = w / k, b = h / k; c.getContext('2d').drawImage(l, (l.width - a) / 2, (l.height - b) * .45, a, b, 0, 0, w, h); return c; }
  /** miniatura de la vista desde una butaca, sin mover la cámara grande */
  mini(k, cv) {
    const e = Math.min(1, this.r.domElement.width / cv.width), W = Math.floor(cv.width * e), H = Math.floor(cv.height * e), d = this.asiento(k), p = this.post; if (!this.mi || this.mi.width !== W || this.mi.height !== H) { this.mi?.dispose(); this.mi = p.rt({ samples: 4, ...p.liv }, W, H); this.cm = new T.PerspectiveCamera(50, W / H, .12, 32000); } const c = this.cm, a = D.A[k]; c.aspect = W / H; c.fov = 56; c.position.copy(d.p); c.position.x += Math.cos(a) * .1; c.position.y += Math.sin(a) * .1; c.position.z += .16; c.quaternion.copy(d.q); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const O = [this.fac, this.pal, this.tec, ...this.ciu.children], v = O.map(o => o.visible), te = uTecho.value, so = u.uSo.value, li = u.uLibre.value, fi = u.uFino.value; this.fac.visible = this.pal.visible = false; this.tec.visible = true; this.ciu.children.forEach(o => { o.visible = !!o.lejos; }); uTecho.value = 0; u.uSo.value = 0; u.uLibre.value = 0; u.uFino.value = 0; const px = this.dpr; this.dpr = .5; this.dibuja(this.mi, c); this.dpr = px; O.forEach((o, i) => { o.visible = v[i]; }); uTecho.value = te; u.uSo.value = so; u.uLibre.value = li; u.uFino.value = fi;
    p.esquina(this.mi, .30, W, H); const l = this.r.domElement; cv.getContext('2d').drawImage(l, 0, l.height - H, W, H, 0, 0, cv.width, cv.height); p.repite();
  }
  rayo(x, y) { const n = new T.Vector3(x / this.w * 2 - 1, 1 - y / this.h * 2, .5).unproject(this.c); return { o: this.c.position, d: n.sub(this.c.position).normalize() }; }
  aPantalla(p) { const v = p.clone().project(this.c); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, z: v.z }; }
}
export { T, V, u, uEnc, uTecho, sectores, D, info, lim, NS };

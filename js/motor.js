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

export class Motor {
  constructor(lienzo) {
    this.movil = matchMedia('(pointer: coarse)').matches || innerWidth < 700; this.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.r = new T.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); this.r.outputColorSpace = T.LinearSRGBColorSpace; this.r.info.autoReset = false; this.post = new Post(this.r);
    this.e = new T.Scene(); this.c = new T.PerspectiveCamera(40, 1, .12, 32000); this.c.up.set(0, 0, 1); this.exp = .17; this.zoom = 0; this.esc = 1; this.nivel = 2; this.ft = []; this.mira = { yaw: 0, pit: 0, ay: 0, ap: 0 }; this.vuelo = null; this.sucio = 9; this.oyentes = []; const so = this.movil ? 1024 : 2048; this.rs = new T.WebGLRenderTarget(so, so, { depthBuffer: true }); this.rs.depthTexture = new T.DepthTexture(so, so, T.UnsignedIntType); this.nada = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.nada.needsUpdate = true; u.tSo.value = this.nada; u.uMS.value = new T.Matrix4(); u.uLuz.value = V(0, 0, 60); this.cs = new T.PerspectiveCamera(20, 1, 1, 300); this.nt = 0; this.lento = 0; this.tomas = this.movil ? 14 : 28;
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
    avisa(.95); if (this.r.compileAsync) await this.r.compileAsync(this.e, this.c).catch(() => { }); this.medida(); addEventListener('resize', () => this.medida()); await pausa(); await this.prueba(); avisa(1);
  }
  medida(avisa = true) {
    const w = this.r.domElement.clientWidth || innerWidth, h = this.r.domElement.clientHeight || innerHeight; this.w = w; this.h = h; this.asp = w / h; const tope = this.tope || (this.movil ? 1.25e6 : 2.5e6), d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(tope / (w * h))) * (this.chica || 1); this.dpr = d; this.r.setPixelRatio(1); this.r.setSize(Math.round(w * d), Math.round(h * d), false); this.post.medida(Math.round(w * d), Math.round(h * d)); this.ligera(); this.sen.uPxm.value = Math.max(1, d); this.c.aspect = this.asp; this.ced = null; this.pan?.suelta(); this.pan = null; if (avisa) { this.sucio = 9; this.oyentes.forEach(f => f()); }
  }
  ligera() { this.post.ligera(this.esc, this.nivel ? 4 : 2); }
  /** al cargar se cronometra la tarjeta de video con la portada: de ahí sale cuánto dibujar mientras la cámara se mueve */
  async prueba() {
    const gl = this.r.getContext(), px = new Uint8Array(4), saca = () => { this.dibuja(this.post.mv); this.post.sale(this.exp, 0, this.post.mv); }; let ms = 1e9;
    /** avisa cuando la tarjeta terminó, sin trabar la página mientras tanto */
    const valla = () => new Promise(ok => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); const f = () => { if (gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED) return setTimeout(f, 4); gl.deleteSync(s); ok(); }; f(); });
    this.pon(this.aerea(0)); this.paso(0, 0); u.uFino.value = 0; saca(); await valla(); { const t = performance.now(); saca(); await valla(); ms = performance.now() - t; }
    if (ms < 45) for (let i = 0; i < 5; i++) { const t = performance.now(); saca(); this.r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i) ms = Math.min(ms, performance.now() - t); }
    this.ms = ms; const f = /calidad=(\d)/.exec(location.hash); this.nivel = f ? +f[1] : ms < 7 ? 2 : ms < 18 ? 1 : 0; this.esc = this.nivel === 2 ? 1 : lim(Math.sqrt(11 / ms), .58, 1);
    if (!this.nivel) { this.tomas = this.movil ? 10 : 16; this.quieto = true; this.post.suave(0); this.rs.setSize(1024, 1024); } this.ligera(); // nivel 0: sin vuelos, cada vista es una foto que se dibuja una vez
  }
  /** si un vuelo se atrasa, baja un poco la resolución del movimiento. La imagen quieta siempre va completa. Si ni así alcanza, desde la próxima vista usa fundidos */
  ritmo(dt) { if (dt > .25 || this.fijo) return; this.ft.push(dt); if (this.ft.length < 24) return; const m = this.ft.sort((a, b) => a - b)[12]; this.ft = []; const o = this.esc; if (m > 1 / 27 && o < .62 && ++this.lento > 1) { this.nivel = 0; this.quieto = true; } if (m > 1 / 45) this.esc = Math.max(.5, o * .86); else if (m < 1 / 57 && o < 1 && this.nivel === 2) this.esc = Math.min(1, o * 1.07); if (m > 1 / 45 && this.gira && this.esc < .8) { this.nivel = 1; this.frena?.(); } if (this.esc !== o) this.ligera(); }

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

  /** foto un poco más ancha que la pantalla, para recorrerla con un paneo lento */
  paseo(d) { return { ...d, paseo: true, ancho: Math.atan(Math.tan(d.f * Math.PI / 360) * 1.11) * 360 / Math.PI }; }

  // ---------- Vuelos ----------
  /** vuela por puntos intermedios; la mirada gira por su propio camino */
  va(d, seg, { pasa = [], giros = [], exp = .17, blur = 1, al } = {}) {
    if (this.quieto) { this.corte?.(d); seg = .01; pasa = []; giros = []; }
    const o = { p: this.c.position.clone(), q: this.c.quaternion.clone(), f: this.c.fov }; this.mirar0();
    const pts = [o.p, ...pasa, d.p], cur = pts.length > 2 ? new T.CatmullRomCurve3(pts, false, 'centripetal') : null; if (cur) cur.arcLengthDivisions = 400;
    this.vuelo = { o, d, cur, qs: [{ t: 0, q: o.q }, ...giros, { t: 1, q: d.q }], t: 0, seg, e0: this.exp, e1: exp, blur, al }; this.destino = d; this.sucio = 9; return new Promise(ok => this.vuelo.ok = ok);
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
    } else if (this.gira) { const d = this.gira(t); c.position.copy(d.p); c.quaternion.copy(d.q); c.fov = d.f; this.sucio = 2; }
    else if (this.destino?.libre) { const m = this.mira, d = this.destino, k = Math.min(1, dt * 14); m.ay += (m.yaw - m.ay) * k; m.ap += (m.pit - m.ap) * k; if (this.mov) { if (Math.abs(m.ay - m.yaw) + Math.abs(m.ap - m.pit) < 2e-4) { m.ay = m.yaw; m.ap = m.pit; this.mov = false; } if (!this.pan?.sirve(d)) this.sucio = 2; } c.quaternion.setFromAxisAngle(V(0, 0, 1), m.ay).multiply(d.q).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), m.ap)); }
    { const z = this.tAb || 0; if (uTecho.value !== z) { const d = dt / 1.5; uTecho.value = z > uTecho.value ? Math.min(z, uTecho.value + d) : Math.max(z, uTecho.value - d); this.sucio = Math.max(this.sucio, 3); } this.tec.visible = uTecho.value < 1; }
    c.near = c.position.z > 90 || Math.hypot(c.position.x, c.position.y) > 150 ? 3 : .12; c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.zoom += (lim(vel * .00055, 0, .11) - this.zoom) * Math.min(1, dt * 8); if (this.zoom < .002) this.zoom = 0; const lejos = c.position.length() > 240; const rc = Math.hypot(c.position.x, c.position.y); const dentro = rc < 112 && c.position.z < 56 && !this.tAb; this.fac.visible = !dentro; this.ciu.children.forEach(o => { o.visible = !dentro || !!o.lejos; }); this.pal.visible = Math.hypot(c.position.x, c.position.y - Y0) < 60 && c.position.z < 60; u.uPalco.value = this.pal.visible ? 1 : 0; if (lejos && this.fz === undefined) { if (this.cer.n) { this.cer.mira({ position: V(0, 0, 900) }); this.cer.g.visible = false; } } else { this.cer.g.visible = true; if (!(this.mov && this.pan?.sirve(this.destino))) this.cer.mira(c, this.fz ?? -1); }
  }
  /** elige un foco según cuánto alumbra la zona y guarda qué queda tapado visto desde él */
  proyecta(n) {
    const z = this.destino?.zona; if (!z) { u.uSo.value = 0; return; } const [q, R] = z;
    if (this.zz !== z) { this.zz = z; let a = 0; this.pes = FOCOS.map(f => { const x = q.x - f.x, y = q.y - f.y, k = q.z - f.z, l = Math.hypot(x, y, k), c = Math.cos(f.t), s = Math.sin(f.t); return a += Math.max(0, (-c * .943 * x - s * .943 * y - .333 * k) / l) ** 1.5 / (l * l); }); this.pes = this.pes.map(v => v / a); }
    const h = (n * .61803 + .3) % 1, i = Math.max(0, this.pes.findIndex(v => v >= h)), f = FOCOS[i], a = (n * .7549) % 1 - .5, b = (n * .5698) % 1 - .5, c = Math.cos(f.t), s = Math.sin(f.t), k = this.cs; k.position.set(f.x - s * 5.2 * a - c * .3, f.y + c * 5.2 * a - s * .3, f.z + 2.8 * b); const l = k.position.distanceTo(q); k.up.set(0, 0, 1); k.lookAt(q); k.fov = Math.atan(R / l) * 114.6; k.near = Math.max(1, l - R * 1.6); k.far = l + R * 1.8; k.updateProjectionMatrix(); k.updateMatrixWorld();
    const v = [this.cie, this.ciu, this.pal, ...this.est.children].map(o => [o, o.visible]); v.forEach(o => { o[0].visible = false; }); for (const o of [this.hor, this.boc, this.bar, this.cer.g]) o.visible = true; u.uSo.value = 0; u.uProf.value = 1; u.tSo.value = this.nada; this.r.setRenderTarget(this.rs); this.r.clear(); this.r.render(this.e, k); v.forEach(o => { o[0].visible = o[1]; }); this.cer.g.visible = true; u.uProf.value = 0; u.uSo.value = this.sk ?? 1; u.tSo.value = this.rs.depthTexture; u.uMS.value.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); u.uLuz.value.copy(k.position);
  }
  get quieta() { return this.sucio <= 0 && !this.vuelo && !this.gira && !this.mov; }
  dibuja(rt = this.post.a, c = this.c) { u.uPx.value = rt === this.post.mv ? this.dpr * this.esc : this.dpr; this.r.setRenderTarget(rt); this.r.clear(); this.r.render(this.e, c); }
  /** una toma corrida menos de un píxel, con la sombra de un foco distinto cada vez */
  toma(n, c, rt, W, H, l = 0) {
    const h = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = i / b | 0; } return r; }, o = c.position.clone(), R = Math.sqrt(h(n, 5)) * l, a = h(n, 7) * 6.2832; this.proyecta(n); if (l) c.position.add(V(1, 0, 0).applyQuaternion(c.quaternion).multiplyScalar(Math.cos(a) * R)).add(V(0, 1, 0).applyQuaternion(c.quaternion).multiplyScalar(Math.sin(a) * R));
    c.setViewOffset(W, H, h(n, 2) - .5, h(n, 3) - .5, W, H); c.updateMatrixWorld(); this.dibuja(rt, c); c.clearViewOffset(); c.position.copy(o); c.updateMatrixWorld();
  }
  /** Tres estados. Se mueve: un cuadro liviano. Mira alrededor: recorre el panorama. Quieta: suma tomas hasta quedar limpia como foto y después no gasta nada */
  pinta() {
    this.r.info.reset(); const p = this.post, c = this.c, d = this.destino;
    if (this.mov && !this.vuelo && this.pan?.sirve(d)) { this.pan.mira(c); p.sale(this.exp, 0, p.b); this.nt = 0; this.verP = true; this.sucio = 0; return; }
    if (!this.quieta) { u.uFino.value = 0; this.nt = 0; this.verP = false; this.ced = null; const s = this.so || 0; this.so = !this.zz || this.vuelo || this.gira || this.zz !== d?.zona ? s * .86 : s + (.5 - s) * .3; if (this.so < .01) this.so = 0; u.uSo.value = this.s0 = this.so; this.dibuja(p.mv); p.sale(this.exp, this.zoom, p.mv); this.sucio--; return; }
    u.uFino.value = 1; const tot = this.tomas, ahora = performance.now(), ocupada = ahora < Math.max(this.ocupa, this.aire || 0) && this.nt > 3, giros = [3, 5, 8][this.nivel], pan = d?.libre && this.panorama(d); let sumo = false;
    if (pan && this.nt > 3 && !pan.sirve(d) || pan && this.nt >= tot && pan.falta(giros)) { if (!ocupada) pan.paso(giros, (k, rt, n, N) => { this.cer.mira(k, this.fz ?? -1); const q = this.dpr; this.dpr = N / this.h * Math.tan(this.c.fov * Math.PI / 360); this.sk = n === 1 ? .6 : 1; this.toma(n, k, rt, N, N); this.dpr = q; }); if (!ocupada && !this.nivel) this.aire = performance.now() + Math.min(120, this.ms * .7); } // en equipos justos deja aire entre tomas para que los botones respondan al tiro
    else if (this.nt < tot && !ocupada) {
      const n = ++this.nt, e = Math.min(1, (n - 1) / tot * 2.6), q = n === 1 ? 1 : .35 + e; if (n === 1) { this.sw = 0; this.ced = null; } this.sw += q; if (d?.libre || n === 1) this.cer.g.visible && this.cer.mira(c, this.fz ?? -1); const f = c.fov; if (d?.paseo) { c.quaternion.copy(d.q); c.fov = d.ancho; c.updateProjectionMatrix(); }
      this.sk = this.verP ? 1 : (this.s0 || 0) + (1 - (this.s0 || 0)) * e; this.toma(n, c, p.a, p.w, p.h, d?.lente || 0); if (d?.paseo) { c.fov = f; c.updateProjectionMatrix(); } p.acumula(q / this.sw); if (!this.nivel) this.aire = performance.now() + Math.min(120, this.ms * .7); if (n === 1 && d?.ids) this.identifica(d.ids); sumo = true;
    }
    if (d?.paseo) { // portada en equipos justos: la foto nítida se recorre con un paneo lento
      const t = this.tp = (this.tp || 0) + (this.nt >= tot && !this.quieto ? Math.min(.05, (ahora - (this.ta || ahora)) / 1000) : 0); this.ta = ahora; if (this.quieto && !sumo) return; const e = 1 - Math.exp(-t * .5); c.quaternion.copy(d.q).premultiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -.036 * e * Math.sin(t * .14))).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), .012 * e * Math.sin(t * .21))); c.updateMatrixWorld();
      const g = p.plano.uniforms, k = Math.tan(d.f * Math.PI / 360), k0 = Math.tan(d.ancho * Math.PI / 360); g.t.value = p.acu.texture; g.uTan.value.set(k * this.asp, k); g.uT0.value.set(k0 * this.asp, k0); g.R.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(d.q.clone().invert().multiply(c.quaternion))); p.pasa(p.plano, p.b); p.sale(this.exp, 0, p.b); return; }
    if (this.verP) { if (!sumo) return; const k = (this.nt - tot * .5) / (tot * .4); if (k <= 0) return; if (k < 1) { this.pan.mira(c); p.acumula(k, p.acu, p.b); p.sale(this.exp, 0, p.b); return; } this.verP = false; }
    if (sumo) { p.sale(this.exp, 0, p.acu, this.ced ? this.ced.modo : 0); this.cambio = false; } else if (this.cambio) { this.cambio = false; p.repite(this.ced ? this.ced.modo : 0); }
  }
  panorama(d) { if (!this.pan) { const f = this.post.h / 2 / Math.tan(d.f * Math.PI / 360); this.pan = new Pano(this.post, Math.min(this.movil || !this.nivel ? 1024 : 1536, Math.ceil(f * 2 / 64) * 64), this.nivel ? 4 : 2); } this.pan.apunta(d); return this.pan; }
  /** anota qué sector o butaca hay en cada píxel. Se dibuja una vez por vista y se lee sin frenar la página */
  identifica(modo) {
    const v = [this.cie, this.ciu, this.pal, ...this.est.children].map(o => [o, o.visible]), ver = modo === 1 ? [this.los] : [this.hor, this.boc, this.bar, this.cer.g, this.cin], p = this.post; v.forEach(o => { o[0].visible = false; }); ver.forEach(o => { o.visible = true; }); u.uProf.value = 2; this.r.setRenderTarget(p.id); const a = this.r.getClearAlpha(); this.r.setClearAlpha(0); this.r.clear(); this.r.render(this.e, this.c); this.r.setClearAlpha(a); u.uProf.value = 0; v.forEach(o => { o[0].visible = o[1]; });
    const w = p.w, h = p.h, ced = this.ced = { modo, w, h, b: null }, b = new Uint8Array(w * h * 4); this.r.readRenderTargetPixelsAsync(p.id, 0, 0, w, h, b).then(() => { ced.b = b; }).catch(() => { });
  }
  /** qué hay bajo el punto (x, y): sector o butaca. Si cae en un hueco busca alrededor hasta r píxeles. undefined: todavía no se sabe */
  bajo(x, y, r = 0) {
    const c = this.ced; if (!c?.b) return undefined; const k = c.w / this.w, X = Math.round(x * k), Y = Math.round((this.h - y) * k), lee = (i, j) => { if (i < 0 || j < 0 || i >= c.w || j >= c.h) return -1; const q = (j * c.w + i) * 4, b = c.b; return c.modo === 1 ? b[q + 3] - 1 : b[q] + b[q + 1] * 256 + b[q + 2] * 65536 - 1; };
    let v = lee(X, Y); if (v >= 0 || !r) return v; for (let e = 2; e <= r * k; e += 2) for (let a = 0; a < 16; a++) { v = lee(Math.round(X + Math.cos(a * .3927) * e), Math.round(Y + Math.sin(a * .3927) * e)); if (v >= 0) return v; } return -1;
  }
  /** cambió el resaltado: basta repetir el último paso */
  marca() { this.cambio = true; if (!this.quieta || this.nt < 1) return; if (this.nt < this.tomas) { this.ocupa = performance.now() + 90; } }
  toca() { this.ocupa = performance.now() + 120; }
  /** copia lo que hay en pantalla, para fundirlo con la vista que sigue */
  copia(c) { const l = this.r.domElement, k = Math.min(1, 1440 / l.width), p = this.post; if (!p.ult) return; if (this.verP || this.mov) { this.pan?.mira(this.c); p.sale(this.exp, 0, p.b); } else p.repite(0); c.width = Math.round(l.width * k); c.height = Math.round(l.height * k); c.getContext('2d').drawImage(l, 0, 0, c.width, c.height); }
  /** foto de lo que se ve, para el ticket */
  foto(w, h) { const l = this.r.domElement, c = document.createElement('canvas'), p = this.post; c.width = w; c.height = h; if (this.verP || this.mov) { this.pan.mira(this.c); p.sale(this.exp, 0, p.b); } else if (this.nt > 2) p.sale(this.exp, 0, p.acu); else { this.dibuja(); p.sale(this.exp, 0); } const k = Math.max(w / l.width, h / l.height), a = w / k, b = h / k; c.getContext('2d').drawImage(l, (l.width - a) / 2, (l.height - b) * .45, a, b, 0, 0, w, h); return c; }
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

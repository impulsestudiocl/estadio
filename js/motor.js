// El 3D por dentro del estadio. Nunca dibuja en vivo: cada vista se prepara escondida, en pasos cortos, y se muestra cuando ya es una foto.
import * as T from './three.module.min.js';
import { u } from './luz.js';
import { Post } from './post.js';
import { carga } from './carga.js';
import { noche } from './cielo.js';
import { hormigon, bocas } from './estadio.js';
import { techo, uEnc, marcador } from './techo.js';
import { pasto, arcos } from './cancha.js';
import { cintas, Cerca, info, lejos } from './butacas.js';
import { sectores, D } from './asientos.js';
import { palco, Y0 } from './palco.js';
import { barandas, placas } from './detalle.js';
import { VIP, punto, FOCOS } from './geo.js';
const V = (x, y, z) => new T.Vector3(x, y, z), lim = (v, a, b) => Math.min(b, Math.max(a, v)), GR = Math.PI / 180;
const h_ = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = i / b | 0; } return r; }; // reparte las tomas parejo, sin repetir lugar
const CARAS6 = [0, 1, 2, 3, 4, 5], EXP = { bloque: .30, asiento: .29 }; // revelado de cada vista

export class Motor {
  constructor(lienzo) {
    this.movil = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
    const op = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }, gl = lienzo.getContext('webgl2', op); this.r = new T.WebGLRenderer({ canvas: lienzo, context: gl, ...op }); this.gl = gl;
    { const x = gl.getExtension('WEBGL_debug_renderer_info'); this.tarjeta = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); this.blanda = /swiftshader|llvmpipe|softpipe|software|basic render|warp/i.test(this.tarjeta); }
    this.r.outputColorSpace = T.LinearSRGBColorSpace; this.r.info.autoReset = false; this.post = new Post(this.r, this.movil); this.sen = this.post.sen.uniforms;
    this.e = new T.Scene(); this.c = new T.PerspectiveCamera(40, 1, .12, 900); this.c.up.set(0, 0, 1); this.ct = this.c.clone(); // c: lo que se ve; ct: la que saca las tomas
    const so = this.movil || this.blanda ? 1024 : 2048; this.rs = new T.WebGLRenderTarget(so, so, { depthBuffer: true }); this.rs.depthTexture = new T.DepthTexture(so, so, T.UnsignedIntType); this.nada = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.nada.needsUpdate = true; u.tSo.value = this.nada; u.uMS.value = new T.Matrix4(); u.uLuz.value = V(0, 0, 60); this.cs = new T.PerspectiveCamera(20, 1, 1, 300);
    this.mira = { yaw: 0, pit: 0, ay: 0, ap: 0 }; this.obras = {}; this.vis = null; this.urge = null; this.hz = 16.7; this.tam = .3; this.ocupa = 0; this.msMP = 0; this.oyentes = []; this.cuadro = this.cuadro.bind(this);
  }
  async carga(avisa) {
    await document.fonts.load('800 40px Archivo').catch(() => { }); const d = await carga(k => avisa(k * .6)), M = d.M; u.uLF.value = d.lf; u.uLC.value = d.lc; u.uLP.value = d.lp;
    const neg = new T.CubeTexture(Array(6).fill(0).map(() => { const c = document.createElement('canvas'); c.width = c.height = 4; return c; })); neg.needsUpdate = true; u.uEnv.value = neg;
    // cada pieza se arma por separado y entre una y otra la página respira
    const e = this.est = new T.Group(), arma = async (n, f) => { const o = f(); if (n) this[n] = o; await new Promise(r => setTimeout(r)); return o; };
    e.add(await arma('hor', () => hormigon(lejos)), await arma('boc', bocas), await arma('bar', barandas), await arma('tec', techo), await arma('', pasto), await arma('', arcos), await arma('', placas), await arma('cin', cintas)); avisa(.72);
    this.cer = await arma('', () => new Cerca(M, this.movil)); e.add(this.cer.g); this.pal = await arma('', () => palco(M, d.sala, d.sillon)); this.cie = noche(); this.e.add(this.cie, e, this.pal);
    this.e.traverse(o => { if (o.isMesh || o.isPoints) { o.matrixAutoUpdate = false; o.updateMatrix(); } }); this.e.updateMatrixWorld(true); uEnc.value = 99; u.uFocos.value = 1; avisa(.76); await this.respira();
    this.pal.visible = true; if (this.r.compileAsync) await this.r.compileAsync(this.e, this.c).catch(() => { }); this.pal.visible = false; await this.post.prepara(); avisa(.86);
    // reflejo: foto de 360° desde el centro de la cancha, una cara por vez
    { this.cer.g.visible = false; const rt = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType, generateMipmaps: false, minFilter: T.LinearMipmapLinearFilter }), cc = new T.CubeCamera(.5, 900, rt); cc.position.set(0, 0, 18); cc.coordinateSystem = this.r.coordinateSystem; cc.updateCoordinateSystem(); cc.updateMatrixWorld(true); for (let i = 0; i < 6; i++) { rt.texture.generateMipmaps = i === 5; this.r.setRenderTarget(rt, i); this.r.clear(); this.r.render(this.e, cc.children[i]); await this.valla(); } this.r.setRenderTarget(null); u.uEnv.value = rt.texture; this.cer.g.visible = true; }
    avisa(.9); this.medida(); await this.prueba(avisa); let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { this.medida(); this.oyentes.forEach(f => f()); }, 160); }); avisa(1);
  }
  respira() { return new Promise(r => setTimeout(r)); }
  /** espera a que la tarjeta termine, sin trabar la página */
  valla() { const gl = this.gl; return new Promise(ok => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); const f = () => { if (gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED) return setTimeout(f, 2); gl.deleteSync(s); ok(); }; setTimeout(f); }); }
  medida() { const l = this.r.domElement, w = this.w = l.clientWidth || innerWidth, h = this.h = l.clientHeight || innerHeight, tope = this.tope || (this.blanda ? 1e6 : this.movil ? 1.6e6 : 2.6e6); this.asp = w / h; this.dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(tope / (w * h))); this.W = Math.round(w * this.dpr); this.H = Math.round(h * this.dpr); this.c.aspect = this.asp; }
  /** al cargar, y escondido, dibuja un pedazo de cada vista: estrena los materiales y mide la tarjeta. De ahí sale cuántas tomas suma cada foto */
  async prueba(avisa) {
    { const d = []; let a = 0; await Promise.race([new Promise(ok => { const f = t => { if (a) d.push(t - a); a = t; d.length < 14 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); }), new Promise(ok => setTimeout(ok, 600))]); if (d.length > 6) this.hz = lim(d.sort((x, y) => x - y)[d.length * .4 | 0], 4, 17); }
    const p = this.post, s = sectores.find(q => q.num === 214), k = s.ini + 200, W = 512, H = 256, chico = 32; p.cabe(W, H); let ms = 0, fijo = 0;
    for (const [i, d] of [this.bloque(s), this.asiento(k), this.vip()].entries()) { this.aplica(d); const c = this.camara(d); this.cer.mira(c, this.fz); this.proyecta(d, 1); await this.valla(); for (const [v, h] of [H, H, chico].entries()) { const t = performance.now(); this.franja(c, { n: 1 + v, W, H, px: 1 }, 0, h); await this.valla(); const e = performance.now() - t; if (v === 1) ms = Math.max(ms, e); if (v === 2) fijo = Math.max(fijo, e); } if (d.ids) { this.identifica(d, false); await this.valla(); } avisa(.92 + i * .02); }
    await this.estrena(k); avisa(.98);
    this.msMP = Math.max(1, ms - fijo) / (W * (H - chico) / 1e6); fijo = Math.max(0, fijo - this.msMP * W * chico / 1e6); this.franjaMin = lim(fijo / this.msMP, .03, .3); // una franja no puede costar más por empezarla que por dibujarla
    const q = /calidad=(\d)/.exec(location.hash), m = this.msMP; this.nivel = q ? +q[1] : this.blanda ? 0 : m > 60 ? 0 : m > 14 ? 1 : 2;
    [this.min, this.tot, this.giros] = this.blanda && !q ? [2, 8, 2] : [[5, 12, 2], [7, 18, 4], [8, 24, 6]][this.nivel]; if (this.movil) this.tot = Math.min(this.tot, 14); p.suave(this.nivel === 2 && !this.movil ? 4 : 0); this.tam = lim(6 / m, this.franjaMin, 4);
  }

  /** usa una vez, en chico y sin mostrarlo, cada paso del revelado: la primera vez que una tarjeta usa un paso se demora, y es mejor que sea acá */
  async estrena(k) {
    const p = this.post, d = this.asiento(k), pasos = [() => { p.medida(64, 64); this.r.setSize(64, 64, false); p.acumula(1, p.acu, 64, 64); p.revela(1); }, () => p.pasa(p.sen, null), () => { p.lados(64, 64); p.apunta(d); for (const c of p.cara) p.acumula(1, c, 64, 64); }, ...CARAS6.map(i => () => p.resplandor(i, 1)), () => p.une(), () => { this.camara(d, this.c); p.mira(this.c, 1); }, () => { const c = document.createElement('canvas'); c.width = 60; c.height = 36; this.mini(k, c); }]; for (const f of pasos) { f(); await this.valla(); } this.mi?.dispose(); this.mi = null; }

  // ---------- vistas ----------
  fovAjuste(ancho, alto, dist, margen = [1, 1]) { const a = Math.max(alto / margen[1], ancho / margen[0] / this.asp); return lim(2 * Math.atan(a / 2 / dist) / GR, 8, 100); }
  vista(p, m, f) { const o = new T.Matrix4().lookAt(p, m, V(0, 0, 1)); return { p: p.clone(), q: new T.Quaternion().setFromRotationMatrix(o), f }; }
  bloque(s) {
    const g = s.g, f = g.filas, a = f[0], b = f.fin, t = s.t, c = Math.cos(t), n = Math.sin(t), dm = (a.d + b.d) / 2, zm = (a.z + b.z) / 2 + .5, al = Math.atan2(b.z - a.z, b.d - a.d), be = al * .28 + (g.n === 1 ? .16 : .06), dist = this.asp < .8 ? 25 : 22, m = punto(t, dm), M = V(m[0], m[1], zm), P = V(m[0] - c * Math.cos(be) * dist, m[1] - n * Math.cos(be) * dist, zm + Math.sin(be) * dist);
    const lar = Math.hypot(b.z - a.z, b.d - a.d), ap = lar * Math.sin(al + be) + 1.6, v = this.asp < .8, r = this.vista(P, M.clone().add(V(0, 0, v ? -.4 : 0)), this.fovAjuste(13.6, ap, dist, v ? [1.02, .78] : [.9, .88])); return Object.assign(r, { zona: [M, 15.5], ids: true, fz: s.s, clave: 'b' + s.s, exp: EXP.bloque });
  }
  /** desde la butaca: la mirada queda a la altura en que entran la cancha entera y el anillo de focos */
  asiento(k) { const a = D.A[k], c = Math.cos(a), s = Math.sin(a), p = V(D.P[k * 3] + c * .02, D.P[k * 3 + 1] + s * .02, D.P[k * 3 + 2] + 1.2), v = this.asp < .8, m = V(p.x * .12, p.y * .08, 0), f = v ? 76 : 60, d = Math.hypot(m.x - p.x, m.y - p.y), an = (Math.atan2(63 - p.z, d + 92) / GR - f * (v ? .27 : .335)) * GR; m.z = p.z + Math.tan(an) * d; return Object.assign(this.vista(p, m, f), { zona: [V(p.x - c * 5, p.y - s * 5, p.z - 2.6), 13], fz: D.S[k], clave: 'a' + k, exp: EXP.asiento, lente: .0045 }); }
  vip() { const v = this.asp < .8; return Object.assign(this.vista(V(0, Y0 + 2.95, VIP.z0 + 2.02), V(0, 4, v ? 3 : 1), v ? 82 : 62), { zona: [V(0, Y0 - 5, VIP.z0 - 2), 13], fz: -1, clave: 'vip', vip: true, exp: EXP.asiento, lente: .006 }); }
  camara(d, c = this.ct) { c.position.copy(d.p); c.quaternion.copy(d.q); c.fov = d.f; c.aspect = this.asp; c.updateProjectionMatrix(); c.updateMatrixWorld(); return c; }

  // ---------- la obra: preparar una vista sin que se note ----------
  /** empieza a preparar una vista (o sigue, si ya iba). prisa: hay una animación esperándola. Devuelve la promesa de que ya se puede mostrar */
  prepara(d, prisa = true) {
    const l = d.ids ? 'bloque' : 'giro', a = this.obras[l], clave = d.clave + (d.ids ? `@${this.W}x${this.H}` : ''); let o = a;
    if (!a || a.clave !== clave || a.sello !== this.sello) { o = this.obras[l] = { clave, d, l, k: 0, lista: false, fin: false, sello: this.sello }; o.prom = new Promise(ok => { o.ok = ok; }); o.gen = d.ids ? this.haceBloque(o) : this.haceGiro(o); } o.d = d; if (prisa) this.urge = o; this.pide(); return o.prom;
  }
  avance(d) { const o = this.obras[d.ids ? 'bloque' : 'giro']; return o && o.d.clave === d.clave ? o.lista ? 1 : o.k : 0; }
  /** cambió lo que muestran las pantallas del estadio: las fotos guardadas ya no sirven */
  olvida() { this.sello = (this.sello || 0) + 1; }
  /** deja los materiales como los necesita esta vista */
  aplica(d) { u.uLibre.value = d.ids ? 1 : 0; u.uBloque.value = d.ids ? d.fz : -1; u.uFino.value = 1; u.uProf.value = 0; this.fz = d.fz; this.pal.visible = Math.hypot(d.p.x, d.p.y - Y0) < 60; u.uPalco.value = this.pal.visible ? 1 : 0; }
  *haceBloque(o) {
    const p = this.post, { W, H, tot } = this, min = Math.min(this.min, tot), d = o.d, c = this.camara(d, new T.PerspectiveCamera(40, 1, .12, 900)); if (p.w !== W || p.h !== H) p.medida(W, H); o.dpr = this.dpr; o.c = c;
    this.aplica(d); this.cer.mira(c, d.fz); this.identifica(d); yield .4;
    for (let n = 1; n <= tot; n++) { yield* this.toma(o, c, { n, W, H, px: o.dpr, en: p.acu, q: 1 / n }, f => { o.k = Math.min(.96, (n - 1 + f) / min); }); if (n === min || n === tot) { p.revela(d.exp); yield W * H / 1e6; this.lista(o, n === tot); } }
  }
  *haceGiro(o) {
    const p = this.post, d = o.d, f = this.h * this.dpr / 2 / Math.tan(d.f * GR / 2), mult = v => Math.ceil(v / 64) * 64, N = Math.min(this.blanda ? 1024 : this.movil ? 1600 : 2048, mult(f * 2)), L = Math.min(this.blanda ? 512 : this.movil ? 768 : this.nivel ? 1280 : 1024, mult(f * 1.3)); p.lados(N, L); p.apunta(d); const min = Math.min(this.min, this.tot), n = [0, 0, 0, 0, 0, 0], self = this;
    const total = min + 4 * .4, lleva = { v: 0 }; const cara = function* (i) { const q = ++n[i], T_ = i ? i === 5 ? L >> 1 : L : N, c = p.haciaCara(i, d.p); c.updateMatrixWorld(); yield* self.toma(o, c, { n: q, W: T_, H: T_, px: T_ / 2 / Math.tan(d.f * GR / 2) / self.h * 1.1, en: p.cara[i], q: 1 / q, l: !i && q > 1 ? d.lente : 0, sinSombra: i && self.blanda && q === 1 }, f => { o.k = Math.min(.96, (lleva.v + f * (i ? .4 : 1)) / total); }); lleva.v += i ? .4 : 1; };
    for (let k = 0; k < min; k++) { yield* cara(0); if (k < 4) yield* cara(k + 1); } for (let i = 0; i < 6; i++) { p.resplandor(i, d.exp); yield .5; } p.une(); this.lista(o, false);
    for (let k = 1; k < this.giros; k++) for (let i = 1; i < 5; i++) yield* cara(i); while (n[0] < this.tot) yield* cara(0); yield* cara(5); for (let i = 0; i < 6; i++) { p.resplandor(i, d.exp); yield .5; } p.une(); this.lista(o, true);
  }
  lista(o, fin) { o.lista = true; o.fin = fin; o.k = 1; if (this.urge === o) this.urge = null; o.ok(); if (this.vis === o) this.cambio = true; }
  /** una toma completa: sombra de un foco, la imagen por franjas y la suma. Cada yield es un punto donde se puede cortar y seguir en el cuadro siguiente */
  *toma(o, c, { n, W, H, px, en, q, l = 0, sinSombra }, avisa) {
    const d = o.d; this.aplica(d); this.cer.mira(c, d.fz); if (sinSombra) u.uSo.value = 0; else this.proyecta(d, n); const so = [u.uSo.value, u.uLuz.value.clone(), u.uMS.value.clone()]; yield Math.max(.25, this.tam * .4);
    for (let y = 0; y < H;) { const h = Math.min(H - y, Math.max(16, Math.round(this.tam * 1e6 / W))); this.aplica(d); this.cer.mira(c, d.fz); u.uSo.value = so[0]; u.uLuz.value.copy(so[1]); u.uMS.value.copy(so[2]); if (so[0]) u.tSo.value = this.rs.depthTexture; this.franja(c, { n, W, H, px, l }, y, h); y += h; avisa(y / H * .95); yield W * h / 1e6; }
    this.post.acumula(q, en, W, H); yield W * H / 1e7;
  }
  /** una franja de la toma, corrida menos de un píxel respecto de la anterior */
  franja(c, { n, W, H, px, l = 0 }, y, h) {
    const rt = this.post.toma, o = c.position.clone(); if (l) { const R = Math.sqrt(h_(n, 5)) * l, a = h_(n, 7) * 6.2832; c.position.add(V(Math.cos(a) * R, Math.sin(a) * R, 0).applyQuaternion(c.quaternion)); }
    c.setViewOffset(W, H, h_(n, 2) - .5, h_(n, 3) - .5, W, H); c.updateMatrixWorld(); rt.viewport.set(0, 0, W, H); rt.scissor.set(0, y, W, h); rt.scissorTest = true; u.uPx.value = px; this.r.setRenderTarget(rt); this.r.clear(); this.r.render(this.e, c); rt.scissorTest = false; c.clearViewOffset(); c.position.copy(o); c.updateMatrixWorld();
  }
  /** elige un foco según cuánto alumbra la zona y guarda qué queda tapado visto desde él */
  proyecta(d, n) {
    const [q, R] = d.zona; d.pes ??= (() => { let a = 0; return FOCOS.map(f => { const x = q.x - f.x, y = q.y - f.y, k = q.z - f.z, l = Math.hypot(x, y, k), c = Math.cos(f.t), s = Math.sin(f.t); return a += Math.max(0, (-c * .943 * x - s * .943 * y - .333 * k) / l) ** 1.5 / (l * l); }).map(v => v / a); })();
    const h = (n * .61803 + .3) % 1, f = FOCOS[Math.max(0, d.pes.findIndex(v => v >= h))], a = (n * .7549) % 1 - .5, b = (n * .5698) % 1 - .5, c = Math.cos(f.t), s = Math.sin(f.t), k = this.cs; k.position.set(f.x - s * 5.2 * a - c * .3, f.y + c * 5.2 * a - s * .3, f.z + 2.8 * b); const l = k.position.distanceTo(q); k.up.set(0, 0, 1); k.lookAt(q); k.fov = Math.atan(R / l) * 114.6; k.near = Math.max(1, l - R * 1.6); k.far = l + R * 1.8; k.updateProjectionMatrix(); k.updateMatrixWorld();
    u.uSo.value = 0; u.uProf.value = 1; u.tSo.value = this.nada; this.solo([this.hor, this.boc, this.bar, this.cer.g], () => { this.r.setRenderTarget(this.rs); this.r.clear(); this.r.render(this.e, k); }); u.uProf.value = 0; u.uSo.value = 1; u.tSo.value = this.rs.depthTexture; u.uMS.value.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); u.uLuz.value.copy(k.position);
  }
  /** dibuja solo algunas piezas del estadio */
  solo(L, f) { const v = [this.cie, this.pal, ...this.est.children].map(o => [o, o.visible]); v.forEach(([o]) => { o.visible = L.includes(o); }); f(); v.forEach(([o, x]) => { o.visible = x; }); }
  /** anota qué butaca hay en cada píxel. Se dibuja una vez por sector y se lee sin frenar la página */
  identifica(d, lee = true) {
    const p = this.post, c = this.obras.bloque?.c || this.ct; u.uProf.value = 2; this.solo([this.hor, this.boc, this.bar, this.cer.g, this.cin], () => { const a = this.r.getClearAlpha(); this.r.setRenderTarget(p.id); this.r.setClearAlpha(0); this.r.clear(); this.r.render(this.e, c); this.r.setClearAlpha(a); }); u.uProf.value = 0; if (!lee) return;
    const rt = p.copiaId(), w = rt.width, h = rt.height, ced = this.ced = { w, h, b: null }, b = new Uint8Array(w * h * 4); this.r.readRenderTargetPixelsAsync(rt, 0, 0, w, h, b).then(() => { ced.b = b; }).catch(() => { }); // se lee a media resolución: cuatro veces menos datos
  }

  // ---------- cuadro a cuadro ----------
  pide() { if (!this.raf) this.raf = requestAnimationFrame(this.cuadro); }
  /** cuando no hay nada que mover ni preparar, no corre: el computador queda libre */
  cuadro(t) {
    this.raf = 0; const dt = Math.min(.05, (t - (this.ant || t)) / 1000); this.ant = t; this.mide?.(t);
    if (this.mov && this.vis?.l === 'giro') { this.gira(dt); this.ocupa = t + 140; } else if (this.cambio) { this.cambio = false; this.pinta(); } else if (t > this.ocupa || this.urge) this.trabaja();
    if (this.mov || this.cambio || this.falta()) this.pide(); else this.ant = 0;
  }
  falta() { const o = this.obras, vivas = [this.urge, this.vis, o.giro, o.bloque].filter(q => q && !q.fin && o[q.l] === q); return vivas[0]; }
  /** avanza la obra lo que alcance en un pedazo del cuadro. Si la tarjeta no terminó lo anterior, no le manda más: así nunca se atrasa lo que mueve el navegador */
  trabaja() {
    const o = this.falta(), gl = this.gl; if (!o) return; if (this.sig) { if (gl.clientWaitSync(this.sig, 0, 0) === gl.TIMEOUT_EXPIRED) { this.tam = Math.max(this.franjaMin, this.tam * .86); return; } gl.deleteSync(this.sig); this.sig = null; }
    this.r.info.reset(); const t0 = performance.now(), prisa = o === this.urge, tope = this.tam * (prisa ? 1 : .55); let g = 0; do { const q = o.gen.next(); if (q.done) { o.fin = true; break; } g += q.value; } while (g < tope && performance.now() - t0 < 5 && !(prisa && o.lista));
    this.sig = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); const s = this.sig, meta = this.hz * (prisa ? .62 : .4); clearTimeout(this.rev); this.rev = setTimeout(() => { if (this.sig === s && gl.clientWaitSync(s, 0, 0) !== gl.TIMEOUT_EXPIRED && g > tope * .7) this.tam = Math.min(6, this.tam * 1.16); }, meta);
  }
  /** pone una vista ya preparada en pantalla */
  muestra(d) { const o = this.obras[d.ids ? 'bloque' : 'giro'], m = this.mira; this.vis = o; m.yaw = m.pit = m.ay = m.ap = 0; this.mov = false; this.camara(d, this.c); this.lienzo(); this.pinta(); this.pide(); }
  esconde() { this.vis = null; }
  lienzo() { const l = this.r.domElement, k = this.blanda && this.mov ? .55 : 1, b = this.vis?.l === 'bloque' ? this.post : { w: Math.round(this.W * k), h: Math.round(this.H * k) }; // sin tarjeta de video, mientras se gira va con menos puntos; al soltar vuelve a la nitidez completa
    if (l.width !== b.w || l.height !== b.h) this.r.setSize(b.w, b.h, false); }
  pinta() { if (!this.vis?.lista) return; if (this.vis.l === 'giro') this.post.mira(this.c, this.vis.d.exp); else { this.caja(); this.post.pasa(this.post.sen, null); } }
  /** rectángulo de pantalla donde hay butacas marcadas: fuera de ahí no se calcula nada */
  caja() { const S = this.sen, k = this.vis.dpr, q = V(0, 0, 0), r = [1e9, 1e9, -1e9, -1e9]; S.uPxm.value = Math.max(1, k); for (const [a, b] of [S.uSob.value, ...S.uCar.value.slice(0, S.uNc.value)].map(v => [v.x, v.y])) if (a >= 0) for (const i of [a, b]) for (const z of [-.1, 1]) for (const e of [-.5, .5]) { const t = D.A[i]; q.set(D.P[i * 3] + Math.cos(t) * .4 - Math.sin(t) * e, D.P[i * 3 + 1] + Math.sin(t) * .4 + Math.cos(t) * e, D.P[i * 3 + 2] + z).project(this.c); if (q.z > 1) continue; const x = (q.x + 1) / 2 * this.post.w, y = (q.y + 1) / 2 * this.post.h; r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); } const m = 14 * k; S.uCaja.value.set(r[0] - m, r[1] - m, r[2] + m, r[3] + m); }
  /** cambió el resaltado de las butacas */
  marca() { if (this.vis?.l !== 'bloque') return; this.cambio = true; this.ocupa = performance.now() + 90; this.pide(); }
  toca() { this.ocupa = performance.now() + 110; }
  mirar(dy, dp) { const m = this.mira; m.yaw = lim(m.yaw + dy, -1.25, 1.25); m.pit = lim(m.pit + dp, -.62, .55); this.mov = true; this.pide(); }
  gira(dt) { const m = this.mira, c = this.c, k = 1 - Math.exp(-(dt || .016) * 18); m.ay += (m.yaw - m.ay) * k; m.ap += (m.pit - m.ap) * k; if (Math.abs(m.ay - m.yaw) + Math.abs(m.ap - m.pit) < 2e-4) { m.ay = m.yaw; m.ap = m.pit; this.mov = false; } this.lienzo(); c.quaternion.setFromAxisAngle(V(0, 0, 1), m.ay).multiply(this.vis.d.q).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), m.ap)); this.pinta(); }
  /** qué butaca hay bajo el punto (x, y). Si cae en un hueco busca alrededor hasta r píxeles. undefined: todavía no se sabe */
  bajo(x, y, r = 0) {
    const c = this.ced; if (!c?.b) return undefined; const k = c.w / this.w, X = Math.round(x * k), Y = Math.round((this.h - y) * k), lee = (i, j) => { if (i < 0 || j < 0 || i >= c.w || j >= c.h) return -1; const q = (j * c.w + i) * 4, b = c.b; return b[q] + b[q + 1] * 256 + b[q + 2] * 65536 - 1; };
    let v = lee(X, Y); if (v >= 0 || !r) return v; for (let e = 2; e <= r * k; e += 2) for (let a = 0; a < 16; a++) { v = lee(Math.round(X + Math.cos(a * .3927) * e), Math.round(Y + Math.sin(a * .3927) * e)); if (v >= 0) return v; } return -1;
  }
  aPantalla(p) { const v = p.clone().project(this.c); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, z: v.z }; }
  /** foto de lo que se ve, para el ticket */
  foto(w, h) { const l = this.r.domElement, c = document.createElement('canvas'); c.width = w; c.height = h; this.pinta(); const k = Math.max(w / l.width, h / l.height), a = w / k, b = h / k; c.getContext('2d').drawImage(l, (l.width - a) / 2, (l.height - b) * .45, a, b, 0, 0, w, h); return c; }
  /** miniatura de la vista desde una butaca, sin tocar la imagen grande */
  mini(k, cv) {
    const l = this.r.domElement, e = Math.min(1, l.width / cv.width, l.height / cv.height), W = Math.floor(cv.width * e), H = Math.floor(cv.height * e), d = this.asiento(k), p = this.post, a = D.A[k]; if (this.mi?.width !== W || this.mi?.height !== H) { this.mi?.dispose(); this.mi = p.rt({ samples: this.blanda ? 0 : 4, ...p.liv }, W, H); }
    d.p.add(V(Math.cos(a) * .1, Math.sin(a) * .1, .16)); d.f = 56; const c = this.ct; this.camara(d, c); c.aspect = W / H; c.updateProjectionMatrix(); this.aplica(d); this.pal.visible = false; u.uSo.value = 0; u.uFino.value = 0; u.uPx.value = .5; this.r.setRenderTarget(this.mi); this.r.clear(); this.r.render(this.e, c); p.esquina(this.mi, d.exp, W, H); cv.getContext('2d').drawImage(l, 0, l.height - H, W, H, 0, 0, cv.width, cv.height); this.pinta();
  }
}
export { T, V, u, uEnc, marcador, info, lim };

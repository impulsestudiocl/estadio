// 81.782 butacas. Lejos: cintas por fila con color exacto por butaca. Cerca: butacas 3D reales, solo alrededor de la cámara.
import * as T from './three.module.min.js';
import { G, tramo, butacas, punto, angulo, cuarto, vuelta, filaGlobal, todas, largo } from './geo.js';
import { mat } from './util.js';
import { escudo, spotify } from './logos.js';
export const D = todas(), NS = 136;
const W = 512, HT = Math.ceil(D.n / W), TAU = Math.PI * 2;
export const sectores = []; { let s = 0, b = 0; for (const g of G) { for (let i = 0; i < g.sectores; i++, s++) { const fin = i + 1 < g.sectores ? g.ini[i + 1] : g.fin; const a = g.pas[(i + g.sectores - 1) % g.sectores] - (i ? 0 : TAU), L = 4 * cuarto(g.dm), t = angulo(i / g.sectores * L, g.dm); sectores.push({ g, i, s, num: g.base + i, ini: g.ini[i], fin, t: (t + TAU) % TAU, t0: a, t1: g.pas[i] }); } } }

// ---------- Mosaico de colores: se dibuja en metros sobre la grada y cada butaca toma su color ----------
function lienzo(ancho, alto, f) { const c = document.createElement('canvas'), k = 8; c.width = ancho * k; c.height = alto * k; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(k, k); x.fillStyle = x.strokeStyle = '#fff'; f(x, ancho, alto); const d = x.getImageData(0, 0, c.width, c.height).data; return (px, py) => { const i = Math.round(px * k), j = Math.round(py * k); return i < 0 || j < 0 || i >= c.width || j >= c.height ? 0 : d[(j * c.width + i) * 4 + 3] / 255; }; }
/** el escudo a escala de butaca: cada asiento toma el color de la paleta que más superficie ocupa en su lugar */
function escudoButacas(ancho, alto) {
  const k = 6, c = document.createElement('canvas'); c.width = ancho * k; c.height = alto * k; const x = c.getContext('2d', { willReadFrequently: true }); x.translate(c.width / 2, 0); x.scale(.85, 1); escudo(x, 0, c.height / 2, alto * k - 4); const d = x.getImageData(0, 0, c.width, c.height).data;
  const paleta = [[[0, 0, 0], [13, 15, 30]], [[237, 187, 0], [238, 184, 34]], [[255, 255, 255], [226, 228, 234]], [[219, 0, 48], [196, 12, 40]], [[255, 237, 2], [246, 214, 40]], [[0, 77, 152], [20, 66, 168]], [[165, 0, 68], [150, 12, 58]]];
  return (px, py) => { const v = paleta.map(() => 0); let n = 0; for (let a = -1; a <= 1; a++) for (let b = -2; b <= 2; b++) { const X = Math.round((px + a * .15) * k), Y = Math.round((py + b * .17) * k); if (X < 0 || Y < 0 || X >= c.width || Y >= c.height) continue; const i = (Y * c.width + X) * 4; if (d[i + 3] < 128) continue; n++; let m = 1e9, q = 0; paleta.forEach(([p], e) => { const z = (p[0] - d[i]) ** 2 + (p[1] - d[i + 1]) ** 2 + (p[2] - d[i + 2]) ** 2; if (z < m) { m = z; q = e; } }); v[q] += q ? 1 : .8; } return n < 8 ? null : paleta[v.indexOf(Math.max(...v))][1]; };
}
function mosaico() {
  const fu = 'Archivo, Arial Black, sans-serif', L2 = 4 * cuarto(G[1].dm), L3 = 4 * cuarto(G[2].dm);
  const lema = 'MÉS QUE UN CLUB', letras = lienzo(136, 18, (x, w, h) => { x.font = `800 17.6px ${fu}`; try { x.fontStretch = 'semi-expanded'; } catch { } x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const m = x.measureText(lema); x.translate(w / 2, h - .8); x.scale(Math.min(1.25, (w - 2) / m.width), 1); x.fillText(lema, 0, 0); });
  const simbolo = lienzo(27, 27, x => spotify(x, 13.5, 13.5, 26.6)), esc = escudoButacas(42, 47), blanco = [226, 228, 236], marino = [16, 34, 112];
  const paso = .92, rojo = [172, 20, 48], azul = [28, 56, 160], lila = [36, 66, 172], oro = [232, 188, 70], px = new Uint8Array(W * HT * 4); let semilla = 11; const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < D.n; k++) {
    const f = D.F[k], v = D.U[k]; let c = rojo, y = 0, z = null, tinta = oro;
    const lej = (c0, L) => { let e = v - c0; e -= Math.round(e); return e * L; };
    if (f >= 25 && f < 56) { const r = f - 25; c = rnd() < Math.max(0, Math.min(1, (r - 3) / 17)) ? azul : rojo; const e = lej(.75, L2); y = letras(68 - e, 18 - (r - 10.6) * paso); if (y < .5) for (const q of [0, .5]) { const gx = lej(q, L2) / .86, gy = 27 - (r - .8) * paso; if (Math.hypot(gx, gy - 13.5) < 13.3) { if (simbolo(13.5 - gx, gy) > .5) { y = 1; tinta = blanco; } else z = marino; } } const h = lej(.25, L2); if (Math.abs(h) < 22) z = esc(21 - h, 47 - (r - .1) * paso); }
    else if (f >= 56) { const r = f - 56; c = lila; const h = lej(.25, L3) * L2 / L3; if (Math.abs(h) < 22) z = esc(21 - h, 47 - (30.9 + r) * paso); }
    const e_ = rnd(), n = .80 + rnd() * .30, sol = e_ < .035 ? .34 : e_ < .16 ? .13 : rnd() * .05, q = z || (y > .5 ? tinta : c), gr = (q[0] * .3 + q[1] * .5 + q[2] * .2) * .55 + 88; for (let j = 0; j < 3; j++) px[k * 4 + j] = Math.min(255, (q[j] * (1 - sol) + gr * sol) * n); px[k * 4 + 3] = 85;
  }
  return px;
}
const px = mosaico();
export const estado = new T.DataTexture(px, W, HT, T.RGBAFormat); estado.needsUpdate = true;
export const lejos = (() => { // el mismo mosaico, resumido por vuelta y fila, con mipmaps: de lejos no parpadea
  const w = 1024, h = 84, a = new Float32Array(w * h * 4), o = new Uint8Array(w * h * 4); for (let k = 0; k < D.n; k++) { const i = (D.F[k] * w + Math.min(w - 1, D.U[k] * w | 0)) * 4; for (let j = 0; j < 3; j++) a[i + j] += (px[k * 4 + j] / 255) ** 2.2; a[i + 3]++; }
  for (let y = 0; y < h; y++) { let u0 = -1; for (let p = 0; p < 2; p++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (a[i + 3]) u0 = i; else if (u0 >= 0 && !o[i + 3]) { for (let j = 0; j < 3; j++) o[i + j] = (a[u0 + j] / a[u0 + 3]) ** (1 / 2.2) * 255; } if (a[i + 3]) { for (let j = 0; j < 3; j++) o[i + j] = (a[i + j] / a[i + 3]) ** (1 / 2.2) * 255; o[i + 3] = 255; } } }
  const t = new T.DataTexture(o, w, h, T.RGBAFormat); t.wrapS = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
export const info = new T.DataTexture(new Uint8Array(NS * 4), NS, 1, T.RGBAFormat); info.needsUpdate = true; // r: usa butacas 3D, g: categoría, b: a la venta
const COL = /* glsl */`uniform sampler2D tE, tM, tS; uniform float uEleg, uElegF, uSel, uSelK, uLibre, uBloque;
vec4 dato(float k){ return texelFetch(tE, ivec2(int(k) % ${W}, int(k) / ${W}), 0); }
vec3 lin(vec3 c){ return c * c * (c * .305 + .695); }
/** número de butaca y sector pintados como color: sirve para saber qué hay bajo el mouse sin volver a dibujar */
vec4 cedula(float k, float sec){ float n = k + 1.; return vec4(mod(n, 256.), mod(floor(n / 256.), 256.), floor(n / 65536.), sec + 1.) / 255.; }
/** el sector que se elige queda iluminado y el resto se apaga un poco; la butaca de destino va en dorado */
vec3 marca(vec3 c, float k, float est, float sec, vec3 E, inout vec3 em){
  float bl = step(abs(sec - uBloque), .5), esta = step(abs(sec - uSel), .5); c = mix(c, mix(c, vec3(.25, .80, 1.), .30), uSelK * esta); em += vec3(.10, .52, .95) * uSelK * esta * .55;
  if (uBloque >= 0. && uLibre > .01) c *= 1. + uLibre * (bl * .35 - (1. - bl) * .45);
  float el = step(uEleg - .5, k) * step(k, uElegF + .5); c = mix(c, vec3(1., .78, .16), el); em += vec3(1., .72, .12) * el * 1.6; return c; }`;
const un = { tE: { value: estado }, tM: { value: lejos }, tS: { value: info } };

/** Lejos: tres caras por fila (frente, canto y espalda) */
export function cintas() {
  const P = [], N = [], A = [], F = [], I = [], o = [0, 0], perf = [[.045, .40, 0], [.10, .845, 1], [.155, .845, 1.25], [.185, .40, 2.25]].map(([y, z, t]) => [y + .40, z, t]), caras = [[0, 1, -.99, .12], [1, 2, 0, 1], [2, 3, 1, .05]];
  let k = 0; for (const s of sectores) { const { g, i } = s; for (let r = 0; r < g.filas.length; r++) {
    const [a, b, d] = tramo(g, i, r), n = butacas(g, i, r), Q = 4 * cuarto(d), f = g.filas[r], ang = (b - a) / 60, sg = Math.abs(angulo((b + Q) % Q, d) - angulo((a + Q) % Q, d)); const seg = (sg > 1 ? .1 : sg) > .16 ? 4 : (sg > 1 ? .1 : sg) > .06 ? 2 : 1;
    for (const [p, q, nr, nz] of caras) { let ant = -1, v0 = null; for (let e = 0; e <= seg; e++) { const t = angulo((a + (b - a) * e / seg + Q) % Q, d), c = Math.cos(t), h = Math.sin(t), j = P.length / 3; let vu = vuelta(t); if (v0 === null) v0 = vu; vu -= Math.round(vu - v0); for (const w of [p, q]) { const [y, z, pt] = perf[w]; punto(t, f.d + y, o); P.push(o[0], o[1], f.z + z); N.push(Math.round(c * nr * 127), Math.round(h * nr * 127), Math.round(nz * 127)); A.push(k, n * e / seg, pt, s.s); F.push(vu, filaGlobal(g, r)); } if (e) { I.push(ant, j, j + 1, ant, j + 1, ant + 1); } ant = j; } }
    k += n; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 3, true)); g.setAttribute('a', new T.BufferAttribute(new Float32Array(A), 4)); g.setAttribute('f', new T.BufferAttribute(new Float32Array(F), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(I), 1));
  const m = new T.Mesh(g, mat(`attribute vec4 a; attribute vec2 f; uniform sampler2D tS; flat varying float k0, sec; varying vec2 q, vf; varying vec3 w, n; void main(){ k0 = a.x; sec = a.w; q = a.yz; vf = f; w = position; n = normal; gl_Position = texelFetch(tS, ivec2(int(a.w + .5), 0), 0).r > .5 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    COL + `uniform float uProf; flat varying float k0, sec; varying vec2 q, vf; varying vec3 w, n;
    void main(){ float fw = max(fwidth(q.x), 1e-4), le = smoothstep(.35, 1.1, fw), ix = floor(q.x), lx = q.x - ix - .5; vec4 dt = dato(k0 + ix); vec3 mo = texture2D(tM, vec2(vf.x, (vf.y + .5) / 84.)).rgb; vec3 al = mix(lin(dt.rgb), lin(mo), le);
      float t = q.y, top = t < 1. ? t : t < 1.25 ? 1. : 1. - (t - 1.25), wd = .463 - .05 * pow(smoothstep(.72, 1., top), 2.) * step(.001, abs(t - 1.125) - .12), al_ = smoothstep(wd + fw, wd - fw, abs(lx)), cob = mix(al_, 1., le); if (cob < .02) discard; if (uProf > .5) { if (cob < .5) discard; gl_FragColor = cedula(k0 + ix, sec); return; }
      vec3 Eh = luzMapa(uvFila(vf.x, vf.y, 0.)), Ec = luzMapa(uvFila(vf.x, vf.y, 1.)), E = t < 1. ? Eh * .34 + Ec * .62 : t < 1.25 ? Eh : Eh * .42; E += tinte(w, vf.y) * (t < 1. ? .45 : 1.); float ao = mix(.30, 1., smoothstep(0., .62, top)); 
      if (t < 1. && le < 1.) { float bo = smoothstep(.02 + fw, .0, abs(max(abs(lx) - .30, (t - .52)) - .13)); ao *= 1. - .34 * bo * (1. - le) * step(t, .93); } 
      al *= mix(1., .86, le); vec3 em = vec3(0.), c = marca(al, k0 + ix, dt.a, sec, E, em) * E * ao; vec3 v = normalize(uCam - w); vec3 r = reflect(-v, normalize(n)); c += (t < 1.25 ? .055 : .02) * textureLod(uEnv, r, 5.).rgb * (.4 + pow(1. - max(dot(v, normalize(n)), 0.), 4.)); c += em * ao; gl_FragColor = vec4(aire(c, w), cob); }`, un, { alphaToCoverage: true, side: T.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = -3; return m;
}
/** una losa lisa por sector, solo para saber qué sector hay en cada píxel del mapa */
export function losas() {
  const P = [], A = [], I = [], o = [0, 0]; for (const s of sectores) { const { g, i } = s, R = [...new Set([0, 4, 9, 14, 19, 24, 30].filter(r => r < g.filas.length).concat(g.filas.length - 1))]; let ant = -1;
    R.forEach((r, q) => { const [a, b, d] = tramo(g, i, r), Q = 4 * cuarto(d), f = g.filas[r], y = q === R.length - 1 ? f.d + f.fondo : f.d, j = P.length / 3; for (let e = 0; e <= 6; e++) { punto(angulo((a + (b - a) * e / 6 + Q) % Q, d), y, o); P.push(o[0], o[1], f.z + .8); A.push(s.s); } if (ant >= 0) for (let e = 0; e < 6; e++) I.push(ant + e, ant + e + 1, j + e + 1, ant + e, j + e + 1, j + e); ant = j; }); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('a', new T.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: 'attribute float a; flat varying float s; void main(){ s = a; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'flat varying float s; void main(){ gl_FragColor = vec4(0., 0., 0., (s + 1.) / 255.); }', side: T.DoubleSide })); m.frustumCulled = false; m.visible = false; return m;
}
/** Cerca: niveles de detalle repartidos según la distancia a la cámara */
export class Cerca {
  constructor(M, movil) {
    // cuatro niveles: 2.696, 860, 188 y 66 triángulos
    this.max = movil ? [16, 110, 700, 2600] : [36, 280, 1500, 4600]; this.r = movil ? [2.2, 4.8, 10, 21] : [3, 7.5, 14, 28]; this.movil = movil; this.g = new T.Group();
    const vs = `attribute vec3 iP; attribute vec4 iD; attribute float ao, m; varying vec3 w, n, l; varying vec4 d; varying vec2 am; void main(){ float c = cos(iD.x), s = sin(iD.x); vec3 q = position; q.y -= .10; { float a_ = (fract(sin(iD.y * 12.9898) * 43758.5) - .5) * .07 * smoothstep(.34, .6, q.z); q.y += a_ * .8; q.x += a_ * .12; } mat3 R = mat3(-s, c, 0., c, s, 0., 0., 0., 1.); w = iP + R * q; n = R * normal; l = position; d = iD; am = vec2(ao, m); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
    const fs = COL + `varying vec3 w, n, l; varying vec4 d; varying vec2 am; uniform float uPx; flat varying float nada;
    void main(){ float k = floor(d.y + .5); vec4 dt = dato(k); vec3 al = mix(lin(dt.rgb), vec3(.055, .06, .07), am.y), N = normalize(n), v = normalize(uCam - w), h = vec3(cos(d.x), sin(d.x), 0.); if (dot(N, v) < 0. && am.y < .5) N = normalize(N - 1.02 * dot(N, v) * v);
      vec3 Eh = luzMapa(uvFila(d.z, d.w, 0.)), Ec = luzMapa(uvFila(d.z, d.w, 1.)); float in_ = max(-dot(N, h), 0.), out_ = max(dot(N, h), 0.), up = max(N.z, 0.), dn = max(-N.z, 0.); vec3 E = Eh * (up * up + out_ * out_ * .40 + dn * dn * .12) + (Ec * .82 + Eh * .14) * in_ * in_ + Eh * .25 * (1. - up * up - in_ * in_ - out_ * out_ - dn * dn); float ax = clamp(am.x, 0., 1.), ao = ax * ax * .25 + ax * .75; E *= sombra(w, N); E += tinte(w, d.w) * (up * .8 + out_ + in_ * .2);
      float dc = length(uCam - w); if (dc < 9. && uFino > .5) { float gr = az3(floor(l * 900.)) - .5; al *= 1. + gr * .06 * smoothstep(9., 3., dc); } float ra = .5; if (uFino > .5) { ra = ru(l.xz * vec2(60., 9.) + k * 3.1); al *= .90 + .18 * ra; float po = fbm(l.xz * 7. + k * 1.7); al = mix(al, vec3(.16, .15, .14), smoothstep(.52, .85, po) * .20 * step(am.y, .5)); } // en movimiento, sin el desgaste fino del plástico
      vec3 em = vec3(0.); vec3 c = marca(al, k, dt.a, S_, E, em) * E * ao; vec3 r = reflect(-v, N); float fr = .038 + .20 * pow(1. - max(dot(v, N), .12), 5.); vec3 e1 = textureLod(uEnv, r, 2.2 + ra * 1.6).rgb; e1 = min(e1, vec3(9.)); vec3 esp = e1 * fr * smoothstep(.05, .75, am.x) * (am.y > .5 ? .30 : 1.) * smoothstep(-.35, .35, r.z) * mix(1., .30, out_); c = min(c, vec3(2.)) + min(esp, vec3(mix(2., .09, smoothstep(3., 9., dc)))); c += em * mix(.35, 1., ao); gl_FragColor = vec4(aire(c, w), 1.); }`;
    this.niv = ['but0', 'butA', 'but1', 'butC'].map((k, i) => { const g = new T.InstancedBufferGeometry(), b = M[k]; for (const a in b.attributes) g.setAttribute(a, b.attributes[a]); g.setIndex(b.index); const P = new T.InstancedBufferAttribute(new Float32Array(this.max[i] * 3), 3), Q = new T.InstancedBufferAttribute(new Float32Array(this.max[i] * 4), 4), S = new T.InstancedBufferAttribute(new Uint8Array(this.max[i]), 1); for (const z of [P, Q, S]) z.setUsage(T.DynamicDrawUsage); g.setAttribute('iP', P); g.setAttribute('iD', Q); g.setAttribute('iS', S); g.instanceCount = 0;
      const m = new T.Mesh(g, mat(vs.replace('attribute vec3 iP;', 'attribute vec3 iP; attribute float iS; flat varying float se;').replace('void main(){', 'void main(){ se = iS;'), fs.replace('flat varying float nada;', 'flat varying float se;').replaceAll('S_', 'se'), un, { side: T.DoubleSide, sombra: true, id: 'cedula(floor(d.y + .5), se)' })); m.frustumCulled = false; m.renderOrder = -4 + i * .1; this.g.add(m); return { m, g, P, Q, S }; });
    this.g.visible = false; this.ult = new T.Vector3(1e6, 0, 0); this.dir = new T.Vector3(); this.du = new T.Vector3(); this.cen = sectores.map(s => { const f = s.g.filas, o = f.filter((_, i) => i % 6 === 0 || i === f.length - 1).flatMap(r => [s.t0 + .02, s.t, s.t1 - .02].map(t => [...punto(t, r.d + .4), r.z])); return o; });
  }
  /** fuerza: sector que siempre va en 3D completo (el que se está eligiendo) */
  mira(cam, fuerza = -1, ligera = false) {
    const p = cam.position, h = this.dir; if (cam.isCamera) cam.getWorldDirection(h); else h.set(0, 0, 0); const ya = performance.now(), giro = cam.isCamera ? h.dot(this.du) : 1, le = p.distanceToSquared(this.ult); // en vuelo se rearma pocas veces por segundo y con mallas más simples: no se nota y no traba
    if (ligera ? this.lig && fuerza === this.fz && (ya - this.ta < 110 || le < 6 && giro > .94) : !this.lig && fuerza === this.fz && le < .01 && giro > .999) return; this.ta = ya; this.lig = ligera; this.ult.copy(p); this.du.copy(h); this.fz = fuerza; const act = [], R = this.r[3], Q = this.r.map(v => v * v);
    this.cen.forEach((c, i) => { let d = 1e9; for (const q of c) { const e = Math.hypot(q[0] - p.x, q[1] - p.y, q[2] - p.z); if (e < d) d = e; } if (d < R || i === fuerza) act.push([i === fuerza ? -1 : d, i]); }); act.sort((a, b) => a[0] - b[0]);
    const n = [0, 0, 0, 0], I = info.image.data; let tot = 0; for (let i = 0; i < NS; i++) I[i * 4] = 0;
    for (const [, i] of act) { const s = sectores[i]; if (tot + s.fin - s.ini > this.max[3]) continue; tot += s.fin - s.ini; I[i * 4] = 255; for (let k = s.ini; k < s.fin; k++) { const x = D.P[k * 3], y = D.P[k * 3 + 1], z = D.P[k * 3 + 2], ex = x - p.x, ey = y - p.y, ez = z + .6 - p.z, d = ex * ex + ey * ey + ez * ez, al = ex * h.x + ey * h.y + ez * h.z; if (al < -.12 * Math.sqrt(d) && d > 4) continue; let l = d < Q[0] ? 0 : d < Q[1] ? 1 : d < Q[2] ? 2 : 3; if (ligera && l < 3) l++; while (l < 3 && n[l] >= this.max[l]) l++; const q = this.niv[l], j = n[l]++, a = q.P.array, b = q.Q.array, j3 = j * 3, j4 = j * 4; a[j3] = x; a[j3 + 1] = y; a[j3 + 2] = z; b[j4] = D.A[k]; b[j4 + 1] = k; b[j4 + 2] = D.U[k]; b[j4 + 3] = D.F[k]; q.S.array[j] = i; } }
    info.needsUpdate = true; this.niv.forEach((q, l) => { q.g.instanceCount = n[l]; q.m.visible = n[l] > 0; for (const [a, c] of [[q.P, 3], [q.Q, 4], [q.S, 1]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n[l] * c); a.needsUpdate = true; } }); this.n = n;
  }
}

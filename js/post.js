// Revelado: suma tomas, agrega el resplandor de las luces y pasa la luz a color de película. También el resaltado de butacas y la mirada alrededor.
import * as T from './three.module.min.js';
const V = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const LIM = 'vec3 lim(vec3 c){ c = mix(c, vec3(0.), isnan(c)); return clamp(c, 0., 60.); }\n'; // ningún píxel inválido puede manchar la imagen
const PELI = /* glsl */`
float gr(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 peli(vec3 c){ // AgX: las luces fuertes se van al blanco como en una cámara, sin colores de neón
  c = mat3(.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956) * max(c, 0.); c = mat3(.856627153315983, .137318972929847, .11189821299995, .0951212405381588, .761241990602591, .0767994186031903, .0482516061458583, .101439036467562, .811302368396859) * c;
  c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.); vec3 a = c * c, b = a * a; c = 15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + .4298 * a + .1191 * c - .00232;
  c = pow(max(c, 0.), vec3(1.36)); float l = dot(c, vec3(.2126, .7152, .0722)); c = l + (c - l) * 1.22;
  c = mat3(1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323, 1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257, 1.2519364065950405) * c; c = pow(max(c, 0.), vec3(2.2));
  c = clamp(mat3(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187) * c, 0., 1.);
  c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); return c + (gr(gl_FragCoord.xy * .731) - .5) * .012; }
`;
const PESOS = [.20, .17, .15, .15, .16];
/** Caras de un cubo en el orden de la tarjeta de video. Ejes: x derecha, y hacia donde se mira, z arriba. d(a, b) es la dirección de cada punto de la cara */
const CUBO = ['vec3(1., -b, -a)', 'vec3(-1., -b, a)', 'vec3(a, 1., b)', 'vec3(a, -1., -b)', 'vec3(a, -b, 1.)', 'vec3(-a, -b, -1.)'];
/** el panorama son seis fotos: frente, izquierda, derecha, abajo, arriba y atrás */
const CARAS = [[[0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1]], [[1, 0, 0], [0, 0, 1]], [[0, 0, -1], [0, 1, 0]], [[0, 0, 1], [0, -1, 0]], [[0, -1, 0], [0, 0, 1]]];
/** los mismos ejes de cada cara de CUBO, para volver de una dirección al punto de la cara: frente, a, b */
const EJES = [[[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[-1, 0, 0], [0, 0, 1], [0, -1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, -1]], [[0, 0, 1], [1, 0, 0], [0, -1, 0]], [[0, 0, -1], [-1, 0, 0], [0, -1, 0]]];
const TODO = 'uniform sampler2D c0, c1, c2, c3, c4, c5; uniform float uT; vec3 t(sampler2D s, vec2 q){ return textureLod(s, .5 + .5 * q / uT, 0.).rgb; } vec3 ve(vec3 d){ vec3 a = abs(d); if (a.y >= a.x && a.y >= a.z) return d.y > 0. ? t(c0, d.xz / a.y) : t(c5, vec2(-d.x, d.z) / a.y); if (a.x >= a.z) return d.x < 0. ? t(c1, d.yz / a.x) : t(c2, vec2(-d.y, d.z) / a.x); return d.z < 0. ? t(c3, d.xy / a.z) : t(c4, vec2(d.x, -d.y) / a.z); }\n';

export class Post {
  constructor(render, movil) {
    this.r = render; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.e = new T.Scene(); this.e.add(this.q); this.todos = [];
    const liv = this.liv = render.getContext().getExtension('EXT_color_buffer_float') ? { type: T.UnsignedInt101111Type, format: T.RGBFormat } : {}; // 4 bytes por muestra en vez de 8
    const rt = this.rt = (o = {}, w = 4, h = 4) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o }), nit = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
    const mat = (f, u) => { const m = new T.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 v;\n' + f, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false }); this.todos.push(m); return m; };
    const v2 = () => new T.Vector2();
    this.toma = rt({ ...liv }); this.acu = rt({ depthBuffer: false }); this.vis = rt({ type: T.UnsignedByteType, depthBuffer: false, ...nit }); this.id = new T.WebGLRenderTarget(4, 4, nit); this.idc = new T.WebGLRenderTarget(4, 4, { ...nit, depthBuffer: false });
    const cadena = (w, h) => [0, 1, 2, 3, 4].map(i => { const W = Math.max(2, w >> i), H = Math.max(2, h >> i); return [rt({ depthBuffer: false, ...liv }, W, H), rt({ depthBuffer: false, ...liv }, W, H)]; }); this.m = cadena(4, 4);
    this.suma = mat(LIM + 'uniform sampler2D t; uniform float k; uniform vec2 uK; void main(){ gl_FragColor = vec4(lim(textureLod(t, v * uK, 0.).rgb), k); }', { t: null, k: 1, uK: v2() }); this.suma.transparent = true;
    this.brillo = mat(LIM + 'uniform sampler2D t; uniform vec2 px; uniform float uU; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++){ vec3 s = lim(texture2D(t, v + vec2(i == 0 || i == 3 ? -1. : 1., i < 2 ? -1. : 1.) * px).rgb); float m = max(s.r, max(s.g, s.b)); c += s * smoothstep(uU, uU * 2.6, m) / (1. + m * .018); } gl_FragColor = vec4(c * .25, 1.); }', { t: null, px: v2(), uU: 3 });
    this.borra = mat('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, v).rgb * .1964; c += (texture2D(t, v + d * 1.411).rgb + texture2D(t, v - d * 1.411).rgb) * .2969; c += (texture2D(t, v + d * 3.294).rgb + texture2D(t, v - d * 3.294).rgb) * .0945; c += (texture2D(t, v + d * 5.176).rgb + texture2D(t, v - d * 5.176).rgb) * .0104; gl_FragColor = vec4(c, 1.); }', { t: null, d: v2() });
    const g = { g0: null, g1: null, g2: null, g3: null, g4: null }, G = 'uniform sampler2D g0, g1, g2, g3, g4; vec3 halo(vec2 p){ return ' + PESOS.map((k, i) => `texture2D(g${i}, p).rgb * ${k.toFixed(2)}`).join(' + ') + '; }\n';
    this.fin = mat(LIM + 'uniform sampler2D t; uniform float uExp, uHalo, uVi;' + G + PELI + 'void main(){ vec2 q = v - .5; float r2 = dot(q, q); vec2 k = q * r2 * .0014; vec3 c = lim(texture2D(t, v).rgb); c.r = lim(texture2D(t, v + k).rgb).r; c.b = lim(texture2D(t, v - k).rgb).b; gl_FragColor = vec4(peli((c + halo(v) * uHalo) * uExp * (1. - r2 * uVi)), 1.); }', { t: null, uExp: 1, uHalo: 1, uVi: .42, ...g });
    // La vista del sector ya revelada es una foto. Marcar una butaca es copiarla y repasar solo el rectángulo donde está
    this.sen = mat(`uniform sampler2D t, tId; uniform float uPxm; uniform int uNc; uniform vec2 uSob, uCar[8]; uniform vec4 uCaja;
      vec2 but(ivec2 p){ vec4 s = floor(texelFetch(tId, clamp(p, ivec2(0), textureSize(tId, 0) - 1), 0) * 255. + .5); float k = s.r + s.g * 256. + s.b * 65536. - 1.; if (k < 0.) return vec2(0.); float e = 0.; for (int i = 0; i < uNc; i++) e = max(e, step(uCar[i].x, k) * step(k, uCar[i].y)); return vec2(step(uSob.x, k) * step(k, uSob.y), e); }
      void main(){ ivec2 p = ivec2(gl_FragCoord.xy); vec3 c = texelFetch(t, p, 0).rgb; if (gl_FragCoord.x < uCaja.x || gl_FragCoord.y < uCaja.y || gl_FragCoord.x > uCaja.z || gl_FragCoord.y > uCaja.w) { gl_FragColor = vec4(c, 1.); return; }
        float r = max(1., floor(uPxm * 1.7 + .5)); vec2 m = vec2(0.), b = vec2(0.); for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) m += but(p + ivec2(i, j)) * float((2 - abs(i)) * (2 - abs(j))); m /= 16.;
        for (int k = 0; k < 12; k++) { float a = float(k) * .5236; b = max(b, but(p + ivec2(round(vec2(cos(a), sin(a)) * r * 1.5)))); } b = max(vec2(0.), b - m);
        float l = dot(c, vec3(.3, .5, .2)); c = mix(c, min(vec3(1., .76, .20) * (.62 + .85 * l), 1.), max(m.x, m.y) * .94); gl_FragColor = vec4(mix(c, vec3(1., .97, .86), max(b.x, b.y * .45)), 1.); }`,
      { t: this.vis.texture, tId: this.id.texture, uPxm: 1, uNc: 0, uSob: new T.Vector2(-9, -9), uCar: Array.from({ length: 8 }, () => new T.Vector2(-9, -9)), uCaja: new T.Vector4(0, 0, 0, 0) });
    // ---------- en vuelo ----------
    // El vuelo se dibuja en un lienzo de tamaño fijo y usa solo una parte (uK): cambiar la resolución de un cuadro a otro no cuesta nada. Se revela en chico y se estira
    this.mv = rt({ samples: 4, ...liv }); this.lis = rt({ type: T.UnsignedByteType, depthBuffer: false }); this.mz = cadena(4, 4);
    this.brilloV = mat(LIM + 'uniform sampler2D t; uniform vec2 px; uniform float uU, uK; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++){ vec3 s = lim(texture2D(t, min(v * uK + vec2(i == 0 || i == 3 ? -1. : 1., i < 2 ? -1. : 1.) * px, uK - px * .5)).rgb); float m = max(s.r, max(s.g, s.b)); c += s * smoothstep(uU, uU * 2.6, m) / (1. + m * .018); } gl_FragColor = vec4(c * .25, 1.); }', { t: null, px: v2(), uU: 3, uK: 1 });
    this.finV = mat(LIM + 'uniform sampler2D t; uniform float uExp, uVi, uK, uZoom; uniform vec2 uB;' + G + PELI + `vec3 im(vec2 p){ return lim(texture2D(t, clamp(p * uK, uB, uK - uB)).rgb); }
      void main(){ vec2 q = v - .5; float r2 = dot(q, q); vec3 c = im(v); if (uZoom > .001) { vec2 p = q * uZoom * smoothstep(.22, .9, length(q)); float j = gr(gl_FragCoord.xy); for (int i = 1; i < 6; i++) c += im(v - p * (float(i) - j) / 5.); c /= 6.; } gl_FragColor = vec4(peli((c + halo(v)) * uExp * (1. - r2 * uVi)), 1.); }`, { t: null, uExp: 1, uVi: .42, uK: 1, uZoom: 0, uB: v2(), ...g });
    this.estira = mat('uniform sampler2D t; uniform float uK; uniform vec2 uB; void main(){ gl_FragColor = vec4(texture2D(t, min(v * uK, uK - uB)).rgb, 1.); }', { t: this.lis.texture, uK: 1, uB: v2() });
    this.pasaId = mat('uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, v); }', { t: this.id.texture });
    // ---------- mirar alrededor ----------
    this.N = [4, 4]; this.cara = CARAS.map(() => rt({ depthBuffer: false })); const c = Object.fromEntries(this.cara.map((x, i) => ['c' + i, x.texture])); this.uT = 1; this.TB = 1.5; const n = movil ? 256 : 384; this.mb = cadena(n, n); this.res = CARAS.map(() => rt({ depthBuffer: false, ...liv }, n >> 1, n >> 1)); this.cubo = new T.WebGLCubeRenderTarget(movil ? 128 : 256, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...liv });
    this.brilloP = CUBO.map(q => mat(LIM + TODO + `uniform float uU, uTB, uN; void main(){ vec3 s = vec3(0.); for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { vec2 q = ((v * 2. - 1.) + (vec2(i, j) - 1.5) * .5 / uN) * uTB; float a = q.x, b = q.y; vec3 c = lim(ve(${q})); float m = max(c.r, max(c.g, c.b)); s += c * smoothstep(uU, uU * 2.6, m) / (1. + m * .018); } gl_FragColor = vec4(s / 16., 1.); }`, { ...c, uT: 1, uU: 3, uTB: this.TB, uN: n }));
    this.junta = mat(G + 'void main(){ gl_FragColor = vec4(halo(v), 1.); }', { ...g });
    // cada cara trae un borde de sobra: donde dos se pisan, una se funde en la otra y no queda costura en el cielo
    const r_ = Object.fromEntries(this.res.map((x, i) => ['r' + i, x.texture]));
    this.uneP = CUBO.map((q, k) => mat(`uniform sampler2D r0, r1, r2, r3, r4, r5; vec3 s = vec3(0.); float w = 0.; void pon(sampler2D t, float e, vec2 p){ if (e < .01) return; p /= e; float k = smoothstep(1.42, .68, max(abs(p.x), abs(p.y))); if (k > 0.) { s += textureLod(t, .5 + .5 * p / ${this.TB.toFixed(2)}, 0.).rgb * k; w += k; } }
      void main(){ float a = v.x * 2. - 1., b = v.y * 2. - 1.; vec3 d = ${q}; ${EJES.map(([f, der, u], i) => { const e = z => `dot(d, vec3(${z.map(h => h.toFixed(1)).join(', ')}))`; return `pon(r${i}, ${e(f)}, vec2(${e(der)}, ${e(u)}));`; }).join(' ')} gl_FragColor = vec4(s / max(w, 1e-4), 1.); }`, r_));
    /** un solo repaso de pantalla: girar la mirada cuesta lo mismo que mostrar una foto */
    this.mirada = mat(LIM + TODO + 'uniform samplerCube tB; uniform mat3 R; uniform vec2 uTan; uniform float uExp;' + PELI + 'void main(){ vec2 q = v - .5; vec3 d = R * vec3(q * 2. * uTan, -1.); gl_FragColor = vec4(peli((lim(ve(d)) + textureLod(tB, d, 0.).rgb) * uExp * (1. - dot(q, q) * .42)), 1.); }', { ...c, uT: 1, tB: this.cubo.texture, R: new T.Matrix3(), uTan: v2(), uExp: 1 });
    this.base = new T.Matrix4(); this.inv = new T.Matrix4(); this.cp = new T.PerspectiveCamera(90, 1, .12, 32000);
  }
  pasa(m, rt, cara) { this.q.material = m; this.r.setRenderTarget(rt, cara); this.r.render(this.e, this.cam); }
  /** la toma en curso usa una esquina de este lienzo, tanto para el sector como para las caras del panorama */
  cabe(w, h) { const t = this.toma; if (t.width < w || t.height < h) t.setSize(Math.max(t.width, w), Math.max(t.height, h)); }
  medida(w, h) { this.w = w; this.h = h; for (const x of [this.acu, this.vis, this.id]) x.setSize(w, h); this.idc.setSize(w >> 1, h >> 1); this.m.forEach(([x, y], i) => { const k = 4 << i, W = Math.max(2, w / k | 0), H = Math.max(2, h / k | 0); x.setSize(W, H); y.setSize(W, H); }); this.cabe(w, h); }
  ligera(w, h) { for (const x of [this.mv, this.lis]) x.setSize(w, h); this.mz.forEach(([x, y], i) => { const k = 4 << i, W = Math.max(2, w / k | 0), H = Math.max(2, h / k | 0); x.setSize(W, H); y.setSize(W, H); }); }
  parte(k) { for (const m of [this.mv, this.lis]) { const w = Math.round(m.width * k), h = Math.round(m.height * k); m.viewport.set(0, 0, w, h); m.scissor.set(0, 0, w, h); m.scissorTest = k < 1; } }
  /** revela el cuadro del vuelo. k: qué parte del lienzo se usó; vi: cuánto se oscurecen las esquinas */
  vuelo(exp, k, vi, zoom) {
    const m = this.mv, b = this.brilloV.uniforms, f = this.finV.uniforms, e = this.estira.uniforms; b.uU.value = 1.5 / exp; b.uK.value = k; b.t.value = m.texture; b.px.value.set(1 / m.width, 1 / m.height); this.pasa(this.brilloV, this.mz[0][0]); this.desenfoca(this.mz);
    this.mz.forEach((x, i) => { f['g' + i].value = x[0].texture; }); f.t.value = m.texture; f.uExp.value = exp; f.uK.value = k; f.uVi.value = vi; f.uZoom.value = zoom; f.uB.value.set(.5 / m.width, .5 / m.height); this.pasa(this.finV, this.lis); e.uK.value = k; e.uB.value = f.uB.value; this.pasa(this.estira, null); }
  suave(n) { if (this.toma.samples !== n) { this.toma.dispose(); this.toma.samples = n; } }
  /** compila todo antes de usarlo, sin congelar la página */
  async prepara() { for (const m of this.todos) { this.q.material = m; await this.r.compileAsync?.(this.e, this.cam).catch(() => { }); } }
  /** promedia la toma con las anteriores: bordes, sombras y brillos quedan limpios como en una foto larga */
  acumula(k, en, w, h, de = this.toma) { const u = this.suma.uniforms, c = this.r.autoClear; u.t.value = de.texture; u.k.value = k; u.uK.value.set(w / de.width, h / de.height); this.r.autoClear = false; this.pasa(this.suma, en); this.r.autoClear = c; }
  desenfoca(m) { m.forEach(([p, q], i) => { const f = i ? m[i - 1][0] : p, b = this.borra.uniforms; b.t.value = f.texture; b.d.value.set(1 / q.width, 0); this.pasa(this.borra, q); b.t.value = q.texture; b.d.value.set(0, 1 / q.height); this.pasa(this.borra, p); }); }
  /** revela la foto del sector y la deja guardada */
  revela(exp, vi = .42) { const b = this.brillo.uniforms, f = this.fin.uniforms; b.uU.value = 1.5 / exp; b.t.value = this.acu.texture; b.px.value.set(1 / this.w, 1 / this.h); this.pasa(this.brillo, this.m[0][0]); this.desenfoca(this.m); this.m.forEach((x, i) => { f['g' + i].value = x[0].texture; }); f.t.value = this.acu.texture; f.uExp.value = exp; f.uHalo.value = 1; f.uVi.value = vi; this.pasa(this.fin, this.vis); }
  copiaId() { this.pasa(this.pasaId, this.idc); return this.idc; }
  /** revela una miniatura en una esquina del lienzo; quien llama la copia y después repite la imagen grande */
  esquina(de, exp, w, h) { const f = this.fin.uniforms, r = this.r; f.t.value = de.texture; f.uExp.value = exp; f.uHalo.value = 0; f.uVi.value = .42; r.setRenderTarget(null); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setScissorTest(true); this.q.material = this.fin; r.render(this.e, this.cam); r.setScissorTest(false); const l = r.domElement; r.setViewport(0, 0, l.width, l.height); }

  // ---------- panorama ----------
  /** frente y lados: el frente lleva más detalle porque es lo que se ve al sentarse */
  lados(n, l) { if (this.N[0] === n && this.N[1] === l) return; this.N = [n, l]; this.uT = 1 + 6 / l; this.cara.forEach((c, i) => { const k = i ? i === 5 ? l >> 1 : l : n; c.setSize(k, k); }); for (const m of [this.mirada, ...this.brilloP]) m.uniforms.uT.value = this.uT; this.cp.fov = Math.atan(this.uT) * 114.5916; this.cp.updateProjectionMatrix(); this.cabe(n, n); }
  /** el frente del panorama queda justo hacia donde se mira al sentarse */
  apunta(d) { const e = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(d.q); this.base.makeBasis(e(1, 0, 0), e(0, 0, -1), e(0, 1, 0)); this.inv.copy(this.base).invert(); }
  haciaCara(i, p) { const [f, a] = CARAS[i], k = this.cp, w = v => new T.Vector3(...v).transformDirection(this.base); k.position.copy(p); k.up.copy(w(a)); k.lookAt(w(f).add(k.position)); return k; }
  /** el resplandor de una de las seis caras; se calcula con un borde de sobra para que no se note la unión */
  resplandor(i, exp) { const m = this.brilloP[i]; m.uniforms.uU.value = 1.5 / exp; this.pasa(m, this.mb[0][0]); this.desenfoca(this.mb); this.mb.forEach((x, k) => { this.junta.uniforms['g' + k].value = x[0].texture; }); this.pasa(this.junta, this.res[i]); }
  une() { this.uneP.forEach((m, i) => this.pasa(m, this.cubo, i)); }
  mira(c, exp) { const u = this.mirada.uniforms, t = Math.tan(c.fov * Math.PI / 360); u.uTan.value.set(t * c.aspect, t); u.uExp.value = exp; u.R.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(c.quaternion).premultiply(this.inv)); this.pasa(this.mirada, null); }
}

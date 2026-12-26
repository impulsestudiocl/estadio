// Salida final: resplandor de las luces, revelado tipo película, grano muy leve y el resaltado de sectores y butacas.
import * as T from './three.module.min.js';
const V = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const LIM = 'vec3 lim(vec3 c){ c = mix(c, vec3(0.), isnan(c)); return clamp(c, 0., 60.); }\n'; // ningún píxel inválido puede manchar la imagen
/** Resaltado: se pinta sobre la foto ya terminada. Cambiar de sector o de butaca cuesta un solo repaso de pantalla */
const SENAL = /* glsl */`
uniform sampler2D tId, tMar; uniform float uModo, uPxm; uniform int uNc; uniform vec2 uSob, uCar[8];
vec4 ced(ivec2 p){ return texelFetch(tId, clamp(p, ivec2(0), textureSize(tId, 0) - 1), 0) * 255. + .5; }
vec4 mar(ivec2 p){ int s = int(ced(p).a) - 1; return s < 0 ? vec4(0.) : texelFetch(tMar, ivec2(s, 0), 0); }
vec2 but(ivec2 p){ vec4 s = floor(ced(p)); float k = s.r + s.g * 256. + s.b * 65536. - 1.; if (k < 0.) return vec2(0.); float e = 0.; for (int i = 0; i < uNc; i++) e = max(e, step(uCar[i].x, k) * step(k, uCar[i].y)); return vec2(step(uSob.x, k) * step(k, uSob.y), e); }
vec3 senala(vec3 c, float ex){
  ivec2 p = ivec2(gl_FragCoord.xy); float r = max(1., floor(uPxm * 1.7 + .5)); float W = 0.;
  if (uModo < 1.5) { vec4 m = vec4(0.); for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { float g = float((2 - abs(i)) * (2 - abs(j))); m += mar(p + ivec2(i, j)) * g; W += g; } m /= W;
    float b = 0.; for (int k = 0; k < 12; k++) { float a = float(k) * .5236; b = max(b, mar(p + ivec2(round(vec2(cos(a), sin(a)) * r * 1.4))).g); } b = max(0., b - m.g);
    float l = dot(c, vec3(.3, .5, .2)); c = mix(c, vec3(l) * vec3(.20, .22, .32), m.r); c = c * (1. + 1.1 * m.g) + vec3(.16, .52, 1.) * m.g * .10 / ex; return mix(c, vec3(.75, .93, 1.) * 1.1 / ex, b * .95); }
  if (uNc == 0 && uSob.x < 0.) return c; // nada marcado: no hay nada que buscar
  vec2 m = vec2(0.); for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { float g = float((2 - abs(i)) * (2 - abs(j))); m += but(p + ivec2(i, j)) * g; W += g; } m /= W;
  vec2 b = vec2(0.); for (int k = 0; k < 12; k++) { float a = float(k) * .5236; b = max(b, but(p + ivec2(round(vec2(cos(a), sin(a)) * r * 1.5)))); } b = max(vec2(0.), b - m);
  float l = dot(c, vec3(.3, .5, .2)); c = mix(c, vec3(1., .56, .02) * (l * 2.2 + 1.25 / ex), max(m.x, m.y) * .94); return mix(c, vec3(1., .93, .72) * 1.3 / ex, max(b.x, b.y * .45)); }
`;
export class Post {
  constructor(render) {
    this.r = render; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.e = new T.Scene(); this.e.add(this.q);
    const gl = render.getContext(), chico = !!gl.getExtension('EXT_color_buffer_float'), liv = chico ? { type: T.UnsignedInt101111Type, format: T.RGBFormat } : {}; this.liv = liv; // 4 bytes por muestra en vez de 8
    this.rt = (o = {}, w = 4, h = 4) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o }); const rt = this.rt;
    const mat = this.mat = (f, u) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 v;\n' + f, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false });
    this.a = rt({ samples: 4, ...liv }); this.mv = rt({ samples: 4, ...liv }); this.b = rt({ depthBuffer: false, ...liv }); this.acu = rt({ depthBuffer: false }); this.id = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.m = [0, 1, 2, 3, 4].map(() => [rt({ depthBuffer: false, ...liv }), rt({ depthBuffer: false, ...liv })]);
    this.suma = mat(LIM + 'uniform sampler2D t; uniform float k; void main(){ gl_FragColor = vec4(lim(texture2D(t, v).rgb), k); }', { t: null, k: 1 }); this.suma.transparent = true;
    this.brillo = mat(LIM + 'uniform sampler2D t; uniform vec2 px; uniform float uU, uK; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++){ vec2 o = vec2(i == 0 || i == 3 ? -1. : 1., i < 2 ? -1. : 1.); vec3 s = lim(texture2D(t, min(v * uK + o * px, uK - px * .5)).rgb); float m = max(s.r, max(s.g, s.b)); c += s * smoothstep(uU, uU * 2.6, m) / (1. + m * .018); } gl_FragColor = vec4(c * .25, 1.); }', { t: null, px: new T.Vector2(), uU: 3, uK: 1 });
    this.borra = mat('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, v).rgb * .1964; c += (texture2D(t, v + d * 1.411).rgb + texture2D(t, v - d * 1.411).rgb) * .2969; c += (texture2D(t, v + d * 3.294).rgb + texture2D(t, v - d * 3.294).rgb) * .0945; c += (texture2D(t, v + d * 5.176).rgb + texture2D(t, v - d * 5.176).rgb) * .0104; gl_FragColor = vec4(c, 1.); }', { t: null, d: new T.Vector2() });
    this.lis = rt({ type: T.UnsignedByteType, depthBuffer: false }); this.estira = mat('uniform sampler2D t; uniform float uK; uniform vec2 uB; void main(){ gl_FragColor = vec4(texture2D(t, min(v * uK, uK - uB)).rgb, 1.); }', { t: this.lis.texture, uK: 1, uB: new T.Vector2() });
    this.pasaId = mat('uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, v); }', { t: this.id.texture }); this.idc = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
    this.fin = mat(`uniform sampler2D t, g0, g1, g2, g3, g4; uniform float uBrillo, uGrano; uniform float uExp, uZoom, uContr, uSat, uK; uniform vec2 uC, uB; vec3 im(vec2 p){ return texture2D(t, clamp(p * uK, uB, uK - uB)).rgb; } float az(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }${SENAL}
      vec3 peli(vec3 c){ // AgX: las luces fuertes se van al blanco como en una cámara, sin colores de neón
        c = mat3(.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956) * c; c = mat3(.856627153315983, .137318972929847, .11189821299995, .0951212405381588, .761241990602591, .0767994186031903, .0482516061458583, .101439036467562, .811302368396859) * c;
        c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.); vec3 a = c * c, b = a * a; c = 15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + .4298 * a + .1191 * c - .00232;
        c = pow(max(c, 0.), vec3(uContr)); float l = dot(c, vec3(.2126, .7152, .0722)); c = l + (c - l) * uSat;
        c = mat3(1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323, 1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257, 1.2519364065950405) * c; c = pow(max(c, 0.), vec3(2.2));
        return clamp(mat3(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187) * c, 0., 1.); }
      void main(){ vec2 q = v - .5; float r2 = dot(q, q); vec3 c = im(v); if (uZoom > .001) { vec2 o = v - uC; float l = length(o); vec2 p = o * uZoom * smoothstep(.22, .9, l); float j = az(gl_FragCoord.xy); for (int i = 1; i < 6; i++) c += im(v - p * (float(i) - j) / 5.); c /= 6.; } else { vec2 k = q * r2 * .0014; c.r = im(v + k).r; c.b = im(v - k).b; }
        if (uModo > .5) c = senala(c, uExp);
        c += (texture2D(g0, v).rgb * .20 + texture2D(g1, v).rgb * .17 + texture2D(g2, v).rgb * .15 + texture2D(g3, v).rgb * .15 + texture2D(g4, v).rgb * .16) * uBrillo; c = mix(c, vec3(0.), isnan(c)); c *= uExp * (1. - r2 * .42); c = peli(max(c, 0.));
        c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (az(gl_FragCoord.xy * .731) - .5) * uGrano; gl_FragColor = vec4(c, 1.); }`,
      { t: null, g0: null, g1: null, g2: null, g3: null, g4: null, uContr: 1.36, uSat: 1.22, uBrillo: 1, uGrano: .012, uExp: 1, uZoom: 0, uK: 1, uB: new T.Vector2(), uC: new T.Vector2(.5, .5), tId: this.id.texture, tMar: null, uModo: 0, uPxm: 1, uNc: 0, uSob: new T.Vector2(-9, -9), uCar: Array.from({ length: 8 }, () => new T.Vector2(-9, -9)) });
    this.mirada = mat(`uniform sampler2D c0, c1, c2, c3, c4, c5; uniform mat3 R; uniform vec2 uTan; uniform float uT; vec3 t(sampler2D s, vec2 q){ return textureLod(s, .5 + .5 * q / uT, 0.).rgb; }
      void main(){ vec3 d = R * vec3((v * 2. - 1.) * uTan, -1.), a = abs(d), c; if (a.y >= a.x && a.y >= a.z) c = d.y > 0. ? t(c0, d.xz / a.y) : t(c5, vec2(-d.x, d.z) / a.y); else if (a.x >= a.z) c = d.x < 0. ? t(c1, d.yz / a.x) : t(c2, vec2(-d.y, d.z) / a.x); else c = d.z < 0. ? t(c3, d.xy / a.z) : t(c4, vec2(d.x, -d.y) / a.z); gl_FragColor = vec4(c, 1.); }`, { c0: null, c1: null, c2: null, c3: null, c4: null, c5: null, R: new T.Matrix3(), uTan: new T.Vector2(), uT: 1 });
    this.ult = null;
  }
  /** Promedia la toma n con las anteriores: bordes y brillos quedan limpios como en una foto */
  acumula(k, de = this.a, en = this.acu) { const u = this.suma.uniforms; u.t.value = de.texture; u.k.value = k; const c = this.r.autoClear; this.r.autoClear = false; this.pasa(this.suma, en); this.r.autoClear = c; }
  medida(w, h) { this.w = w; this.h = h; for (const x of [this.a, this.b, this.acu, this.id]) x.setSize(w, h); this.m.forEach(([x, y], i) => { const k = 4 << i, W = Math.max(2, w / k | 0), H = Math.max(2, h / k | 0); x.setSize(W, H); y.setSize(W, H); }); }
  /** con muchas tomas sumadas los bordes ya quedan limpios: en equipos justos sobra el suavizado por muestra */
  suave(n) { if (this.a.samples !== n) { this.a.dispose(); this.a.samples = n; } }
  /** lienzo para cuando la cámara se mueve. Tiene tamaño fijo y se usa una parte (k): cambiar la resolución en pleno vuelo no cuesta nada */
  ligera(k, n) { if (this.mv.samples !== n) { this.mv.dispose(); this.mv.samples = n; } for (const m of [this.mv, this.lis]) m.setSize(Math.round(this.w * k), Math.round(this.h * k)); }
  parte(k) { for (const m of [this.mv, this.lis]) { const w = Math.round(m.width * k), h = Math.round(m.height * k); m.viewport.set(0, 0, w, h); m.scissor.set(0, 0, w, h); m.scissorTest = k < 1; } }
  /** compila todo antes de usarlo, sin congelar la página */
  async prepara() { for (const m of [this.brillo, this.borra, this.fin, this.suma, this.pasaId, this.mirada, this.estira]) { this.q.material = m; await this.r.compileAsync?.(this.e, this.cam).catch(() => { }); } }
  copiaId() { const w = this.w >> 1, h = this.h >> 1; this.idc.setSize(w, h); this.pasa(this.pasaId, this.idc); return { w, h, rt: this.idc }; }
  pasa(m, rt) { this.q.material = m; this.r.setRenderTarget(rt); this.r.render(this.e, this.cam); }
  /** revela en pantalla. luz = false: el resplandor ya está calculado y solo cambió el resaltado */
  sale(exp, zoom = 0, de = this.a, modo = 0, luz = true, k = 1) {
    this.ult = [exp, zoom, de, modo, k];
    if (luz) { this.brillo.uniforms.uU.value = .85 / exp; this.brillo.uniforms.uK.value = k; const u = this.brillo.uniforms; u.t.value = de.texture; u.px.value.set(1 / de.width, 1 / de.height); this.pasa(this.brillo, this.m[0][0]);
      this.m.forEach(([p, q], i) => { const f = i ? this.m[i - 1][0] : p, b = this.borra.uniforms; b.t.value = f.texture; b.d.value.set(1 / q.width, 0); this.pasa(this.borra, q); b.t.value = q.texture; b.d.value.set(0, 1 / q.height); this.pasa(this.borra, p); }); }
    const f = this.fin.uniforms; f.t.value = de.texture; f.uK.value = k; f.uB.value.set(.5 / de.width, .5 / de.height); this.m.forEach((x, i) => { f['g' + i].value = x[0].texture; }); f.uExp.value = exp; f.uZoom.value = zoom; f.uModo.value = modo; f.uBrillo.value = 1; if (de !== this.mv || modo) return this.pasa(this.fin, null);
    this.pasa(this.fin, this.lis); const e = this.estira.uniforms; e.uK.value = k; e.uB.value.set(.5 / de.width, .5 / de.height); this.pasa(this.estira, null); // en movimiento se revela en chico y se estira: el repaso caro no depende del tamaño de la pantalla
  }
  repite(modo) { if (this.ult) { const [e, z, d, m, k] = this.ult; this.sale(e, z, d, modo ?? m, false, k); } }
  /** revela una miniatura en una esquina del lienzo; quien llama la copia y después repite la imagen grande */
  esquina(de, exp, w, h) { const f = this.fin.uniforms; f.t.value = de.texture; f.uK.value = 1; f.uB.value.set(.5 / de.width, .5 / de.height); f.uExp.value = exp; f.uZoom.value = 0; f.uModo.value = 0; f.uBrillo.value = 0; const r = this.r; r.setRenderTarget(null); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setScissorTest(true); this.q.material = this.fin; r.render(this.e, this.cam); r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); }
}
/** Panorama: al sentarse se fotografía todo alrededor. Mirar para los lados solo recorre esas fotos, sin volver a dibujar el estadio */
const CARAS = [[[0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1]], [[1, 0, 0], [0, 0, 1]], [[0, 0, -1], [0, 1, 0]], [[0, 0, 1], [0, -1, 0]], [[0, -1, 0], [0, 0, 1]]]; // frente, izquierda, derecha, abajo, arriba, atrás
export class Pano {
  constructor(post, N, muestras = 4) {
    this.p = post; this.N = N; this.T = 1 + 6 / N; this.ms = post.rt({ samples: muestras, ...post.liv }, N, N); this.c = CARAS.map((_, i) => { const n = i === 5 ? N >> 1 : N; return post.rt({ depthBuffer: false }, n, n); }); this.n = [0, 0, 0, 0, 0, 0]; this.d = null; this.cam = new T.PerspectiveCamera(Math.atan(this.T) * 114.5916, 1, .12, 32000); this.base = new T.Matrix4(); this.inv = new T.Matrix4();
    this.m = post.mirada; const U = this.m.uniforms; this.c.forEach((c, i) => { U['c' + i].value = c.texture; }); U.uT.value = this.T;
  }
  /** destino nuevo: el frente queda hacia donde se mira al sentarse */
  apunta(d) { if (this.d === d) return; this.d = d; this.n.fill(0); const f = new T.Vector3(0, 0, -1).applyQuaternion(d.q); f.z = 0; f.normalize(); this.base.makeBasis(new T.Vector3(f.y, -f.x, 0), f, new T.Vector3(0, 0, 1)); this.inv.copy(this.base).invert(); }
  sirve(d) { return this.d === d && this.n.every((v, i) => v > 0 || i === 5); } // la de atrás casi nunca se alcanza a ver: va al final
  /** qué cara falta fotografiar: primero una pasada por todas y después las que afinan */
  sigue(tot) {
    let i = this.n.findIndex(v => !v); if (i < 0) i = this.n.findIndex((v, e) => v < (e === 5 ? 1 : tot)); if (i < 0) return null; const [f, a] = CARAS[i], k = this.cam, w = v => new T.Vector3(...v).transformDirection(this.base); k.position.copy(this.d.p); k.up.copy(w(a)); k.lookAt(w(f).add(k.position)); k.updateProjectionMatrix(); return { i, n: this.n[i] + 1, cam: k };
  }
  suma({ i, n }) { this.n[i] = n; this.p.acumula(1 / n, this.ms, this.c[i]); }
  suelta() { this.ms.dispose(); this.c.forEach(c => c.dispose()); }
  mira(c) { const u = this.m.uniforms, t = Math.tan(c.fov * Math.PI / 360); u.uTan.value.set(t * c.aspect, t); u.R.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(c.quaternion).premultiply(this.inv)); this.p.pasa(this.m, this.p.b); }
}

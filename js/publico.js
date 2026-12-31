// Público de la noche del partido: los mismos cuerpos de los jugadores con ropa de calle, retratados una sola vez en una lámina
// (8 posturas, 4 lados, 2 peinados) y sentados en las butacas. Cada persona reacciona a su tiempo: se levanta, salta y alza los brazos.
import * as T from './three.module.min.js';
import { datos, Postura, gesto } from './cuerpo.js';
import { malla, HUESO, huesos, ANCHO } from './malla.js';
import { D } from './asientos.js';
import { mat } from './util.js';
const AN = '1.2', AL = '2.3', BAJO = '.04'; // metros que cubre cada retrato, y cuánto baja del piso
const dos = b => ({ bi: b, bd: b }), sienta = { c: [0, 0, .50], pi: [.44, .13, .10, 0, .15], pd: [.44, -.13, .10, 0, .15], ri: [1, .25, 1.2], rd: [1, -.25, 1.2] }, para = { c: [0, 0, .90], pi: [.02, .12, .095, 0, .2], pd: [.02, -.12, .095, 0, .2], ri: [1, .1, 0], rd: [1, -.1, 0] };
const POSES = [
  { ...sienta, P: [-.08, 0, 0], T: [.12, 0, 0], K: [.08, 0, 0], ...dos([.55, .12, .95, .35]) }, // sentado
  { ...sienta, P: [.22, 0, 0], T: [.25, 0, 0], K: [-.2, 0, 0], ...dos([.35, .20, 1.5, .7]) }, // sentado hacia adelante
  { ...sienta, c: [.12, 0, .70], pi: [.30, .14, .10, 0, .15], pd: [.30, -.14, .10, 0, .15], P: [.40, 0, 0], T: [.15, 0, 0], K: [-.3, 0, 0], ...dos([.2, .35, .9, 0]) }, // se levanta
  { ...para, P: [.05, 0, 0], T: [0, 0, 0], K: [.05, 0, 0], ...dos([2.25, .55, 2.2, .5]) }, // manos en la cabeza
  { ...para, P: [-.05, 0, 0], T: [-.08, 0, 0], K: [-.15, 0, 0], ...dos([2.95, .30, .15, 0]) }, // brazos arriba
  { ...para, P: [0, .06, 0], T: [-.05, .05, 0], K: [-.1, 0, 0], bi: [2.6, .62, .35, 0], bd: [3.0, .18, .6, 0] }, // un puño en alto
  { ...para, P: [.05, 0, 0], T: [0, 0, 0], K: [0, 0, 0], ...dos([1.05, .02, 1.2, 1.0]) }, // aplaude
  { ...para, c: [0, 0, 1.02], pi: [-.10, .13, .24, .6, .1], pd: [-.06, -.13, .20, .6, .1], P: [.03, 0, 0], T: [-.1, 0, 0], K: [-.15, 0, 0], ...dos([2.7, .50, .25, 0]) }]; // salta

export class Publico {
  constructor(tC, movil) {
    const J = datos().J, H = new Float32Array(ANCHO * 4 * POSES.length); POSES.forEach((p, j) => { const o = gesto(new Postura(), p); huesos(H, j * ANCHO * 4, o.G, o.P, 0, 0, 1); }); const tH = new T.DataTexture(H, ANCHO, POSES.length, T.RGBAFormat, T.FloatType); tH.needsUpdate = true;
    // ---------- la lámina: rojo cuánto es piel, verde ropa, azul pantalón y pelo, ya con su sombra ----------
    const ma = new T.ShaderMaterial({ vertexShader: `${HUESO} attribute vec4 n, id; attribute vec2 q; attribute float r; varying vec3 N, l; varying vec2 v, c; varying float ao; flat varying float re;
      void main(){ l = uLo + position * uEx; mat4 M = hueso(id.x); vec3 w = (M * vec4(l, 1.)).xyz; float a = id.y < 2.5 ? id.y * .7854 : 3.14159; mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a)); w.xy = R * w.xy; N = mat3(M) * n.xyz; N.xy = R * N.xy; ao = n.w; v = q; re = r; c = vec2(w.x / ${AN} + .5, (w.z + ${BAJO}) / ${AL}); gl_Position = vec4((id.x * 2. + id.z + c.x) / 8. - 1., (id.y + c.y) / 2. - 1., w.y * .4, 1.); }`,
      fragmentShader: `uniform sampler2D tC; varying vec3 N, l; varying vec2 v, c; varying float ao; flat varying float re;
      void main(){ if (min(c.x, c.y) < .01 || max(c.x, c.y) > .99) discard; float r = floor(re + .5), x0 = abs(l.x); vec3 o;
        if (r > 9.5) { if (texture2D(tC, v).a < .42) discard; o = vec3(0., 0., .55); } else if (r > 8.5) { vec3 t = texture2D(tC, v).rgb; t *= t; o = mix(vec3(dot(t, vec3(.6, .5, .2)) * 1.6 + .25, 0., 0.), vec3(0., 0., .55), smoothstep(.12, .05, dot(t, vec3(.4, .4, .2))) * smoothstep(1.60, 1.66, l.z)); }
        else if (r > 7.5) o = x0 > .60 ? vec3(1., 0., 0.) : vec3(0., 1., 0.); else o = r < 3.5 ? vec3(0., 1., 0.) : vec3(0., 0., r > 6.5 ? .5 : 1.);
        vec3 n = normalize(N); if (!gl_FrontFacing) n = -n; float s = .34 + .30 * max(n.z, 0.) + .30 * max(dot(n, normalize(vec3(.35, -.75, .55))), 0.) + .12 * max(dot(n, normalize(vec3(-.6, -.4, .4))), 0.); gl_FragColor = vec4(o * s * mix(.45, 1., ao), 1.); }`,
      uniforms: { tH: { value: tH }, tC: { value: tC }, uLo: { value: new T.Vector3(...J.lo) }, uEx: { value: new T.Vector3(...J.ex) } }, side: T.DoubleSide });
    const ids = k => Array.from({ length: 32 }, (_, i) => [i % 8, i >> 3, k, 0]); this.es = new T.Scene(); for (const [n, l] of [['cuerpo', [...ids(0), ...ids(1)]], ['corto', ids(0)], ['melena', ids(1)]]) { const m = new T.Mesh(malla(n, l), ma); m.frustumCulled = false; this.es.add(m); }
    const e = movil ? 1024 : 2048; this.rt = new T.WebGLRenderTarget(e, e / 2, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, samples: 4 }); this.rt.texture.colorSpace = T.NoColorSpace; this.rt.texture.anisotropy = 4;
    this.un = { tA: { value: this.rt.texture }, uG: { value: 0 }, uTg: { value: 0 } }; this.m = this.gradas(movil); }

  /** dibuja la lámina una sola vez y suelta lo que usó */
  retrata(r) { if (!this.es) return; const o = r.getRenderTarget(), a = r.autoClear, c = r.getClearColor(new T.Color()), al = r.getClearAlpha(); r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.autoClear = true; r.render(this.es, new T.Camera()); r.setRenderTarget(o); r.autoClear = a; r.setClearColor(c, al); this.es.traverse(m => m.geometry?.dispose()); this.es = null; }

  gradas(movil) {
    let s = 7, lleno = 0, vacio = 0, fila = -1; const az = () => (s = s * 16807 % 2147483647) / 2147483647, P = [], F = [], pon = (x, y, z, a, u, f) => { P.push(x, y, z, Math.floor(((a / (Math.PI * 2)) % 1 + 1) % 1 * 255) + az() * .998); F.push(u, f); };
    // llegan en grupos: varias butacas seguidas con gente y después algunas vacías; arriba va menos gente
    for (let k = 0; k < D.n; k++) { const f = D.F[k]; if (f !== fila) { fila = f; lleno = 0; vacio = az() * 4 | 0; } if (vacio > 0) { vacio--; continue; } if (lleno <= 0) lleno = 1 + (az() * 7 | 0); const p = (f < 25 ? .80 : f < 56 ? .68 : .52) * (movil ? .42 : 1); pon(D.P[k * 3], D.P[k * 3 + 1], D.P[k * 3 + 2], D.A[k], D.U[k], f); if (--lleno <= 0) vacio = Math.round(az() * 8 * (1 - p) / p); }
    // personal con chaleco naranjo detrás de las vallas y pasapelotas de rojo
    for (const e of [1, -1]) { for (let y = -31; y <= 31; y += 5.2) if (Math.abs(y) > 6) pon(e * 58, y + az() * 2, 0, az() < .5 ? (e > 0 ? 0 : Math.PI) : (e > 0 ? Math.PI : 0), 0, -1); for (const y of [-26, -14.5, 14.5, 26]) pon(e * 57.9, y, 0, e > 0 ? 0 : Math.PI, 0, -2); } for (let x = -46; x <= 46; x += 9.2) pon(x + az() * 3, -38.3, 0, az() < .5 ? Math.PI / 2 : -Math.PI / 2, 0, -1);
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('p', new T.InstancedBufferAttribute(new Float32Array(P), 4)); g.setAttribute('f', new T.InstancedBufferAttribute(new Float32Array(F), 2)); g.instanceCount = F.length / 2;
    const m = new T.Mesh(g, mat(`attribute vec4 p; attribute vec2 f; uniform float uG, uTg; varying vec2 a, b; varying float k; varying vec3 w; flat varying vec3 s; flat varying vec2 vf; float al(float n){ return fract(sin(n * 91.345 + 1.7) * 47453.5453); }
      void main(){ float se = fract(p.w), an = floor(p.w) / 255. * 6.28319, s1 = al(se), s2 = al(se + 1.7), s3 = al(se + 3.1), s4 = al(se + 5.3), t = uTg; vec3 d = cameraPosition - p.xyz; bool tr = f.y < -.5; a = b = vec2(0.); k = 0.; w = p.xyz; s = vec3(s1, s2, s3); vf = f;
        if (s4 > uG * 1.02 || !tr && length(d) < 8. + 5. * s3) { gl_Position = vec4(2., 2., 2., 1.); return; }
        // antes del gol algunos se paran al ver venir a Messi; con el gol, casi todos
        float an0 = smoothstep(0., .5, t - 8.2 - 3.4 * s1) * step(s2, .5), fi = smoothstep(0., .42, t - 12.12 - .8 * s1 * s1) * step(s3, .95), A, B, sal = 0., se0 = step(.5, al(floor(t * .17 + s1 * 3.) + s2 * 13.)), pa = s3 < .22 || t > 15.2 + 3. * s1 ? 6. : s2 < .5 ? 4. : 5.;
        if (tr) { A = B = 6.; } else if (fi <= 0.) { A = an0 < .5 ? se0 : 2.; B = an0 < .5 ? 2. : 3.; k = fract(an0 * 1.9999); if (an0 >= .5) k = an0 * 2. - 1.; else k = an0 * 2.; } else if (fi < 1.) { if (an0 > .5) { A = 3.; B = pa; k = fi; } else { A = fi < .5 ? se0 : 2.; B = fi < .5 ? 2. : pa; k = fi < .5 ? fi * 2. : fi * 2. - 1.; } }
        else { float c = t * (1.35 + .7 * s2) + s1 * 9.; A = pa; B = pa > 5.5 ? (s1 < .4 ? 4. : 6.) : 7.; k = .5 - .5 * cos(c * 6.28319); if (pa < 5.5) sal = .17 * abs(sin(c * 3.14159)); }
        float de = tr ? 0. : max(an0, fi), h = (tr && f.y < -1.5 ? .78 : .90) + .17 * s1; vec2 cv = normalize(d.xy), fr = -vec2(cos(an), sin(an)), r = vec2(-cv.y, cv.x), q = position.xy; float co = dot(fr, cv), la = co > .92 ? 0. : co > .38 ? 1. : co > -.57 ? 2. : 3., x = (fr.x * cv.y - fr.y * cv.x > 0. ? -q.x : q.x) + .5, pe = step(.66, s4 / max(uG, .01) * .5 + s2 * .5);
        w = vec3(p.xy + r * q.x * ${AN} * h + (tr ? vec2(0.) : cv * .30 + fr * .18 * de), p.z + (q.y * ${AL} - ${BAJO}) * h + sal); a = vec2((A * 2. + pe + x) / 16., (la + q.y) / 4.); b = vec2((B * 2. + pe + x) / 16., (la + q.y) / 4.); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      `uniform sampler2D tA; varying vec2 a, b; varying float k; varying vec3 w; flat varying vec3 s; flat varying vec2 vf;
      void main(){ vec4 c = mix(texture2D(tA, a), texture2D(tA, b), k); if (c.a < .22) discard; c.rgb /= c.a; float r = s.y; vec3 pi = s.z > .86 ? vec3(.22, .115, .07) : vec3(.48, .27, .175), pa = s.x < .5 ? vec3(.016, .022, .045) : s.x < .8 ? vec3(.012) : vec3(.085, .072, .055);
        vec3 ro = vf.y < -1.5 ? vec3(.42, .010, .018) : vf.y < -.5 ? vec3(.78, .15, .008) : r < .17 ? mix(vec3(.010, .030, .19), vec3(.24, .008, .028), step(.5, fract(a.x * 96.))) : r < .27 ? vec3(.28, .010, .020) : r < .37 ? vec3(.012, .028, .12) : r < .60 ? vec3(.014, .015, .020) : r < .74 ? vec3(.095, .095, .105) : r < .83 ? vec3(.46, .46, .44) : r < .88 ? vec3(.46, .30, .02) : r < .95 ? vec3(.035, .060, .14) : vec3(.095, .048, .024);
        vec3 E = vf.y < -.5 ? vec3(5.0, 4.9, 4.7) * uFocos : luzMapa(uvFila(vf.x, vf.y, 1.)) * 1.25 + tinte(w, vf.y) * .3; gl_FragColor = vec4(aire((c.r * pi + c.g * ro + c.b * pa) * E, w), smoothstep(.22, .55, c.a)); }`, this.un, { side: T.DoubleSide, alphaToCoverage: true })); m.frustumCulled = false; return m; }
}

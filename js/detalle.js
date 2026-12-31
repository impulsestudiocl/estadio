// Lo que da escala: barandas, pasamanos, luces de los vomitorios y el número de cada sector.
import * as T from './three.module.min.js';
import { G, punto, angulo, cuarto, conVom } from './geo.js';
import { mat, Piezas } from './util.js';
import { sectores } from './asientos.js';
export function barandas() {
  const P = new Piezas(), up = [0, 0, 1], q = (t, d, z) => { const p = punto(t, d); return [p[0], p[1], z]; };
  for (const g of G) g.pas.forEach((t, i) => { const v = conVom(g, i), f = g.filas; // pasamanos al centro del pasillo
    for (let r = 2; r + 2 < f.length; r += 4) { if (v && r + 2 >= g.vom.r - 1 && r <= g.vom.r + g.vom.k) continue; const a = f[r], b = f[r + 2], A = a.d + .2, B = b.d + .2; P.tubo([q(t, A, a.z), q(t, A, a.z + .93), q(t, B, b.z + .93), q(t, B, b.z)], .022, 0, 5); }
    if (v) { const { r, k, w } = g.vom, T_ = [-Math.sin(t), Math.cos(t), 0], N = [Math.cos(t), Math.sin(t), 0], pt = (s, d, z) => { const p = punto(t, d); return [p[0] + T_[0] * s, p[1] + T_[1] * s, z]; }, a = f[r], c = f[r + k];
      for (const s of [-1, 1]) { const ww = (w + .06) * s, L = []; for (let e = 0; e <= k; e++) { const z = (e < k ? f[r + e].z : c.z) + 1.22; L.push(pt(ww, f[r + e].d + .04, z)); } P.tubo(L, .02, 0, 5); for (let e = 0; e < k; e += 2) P.tubo([pt(ww, f[r + e].d + .1, f[r + e].z + .9), pt(ww, f[r + e].d + .1, f[r + e].z + 1.27)], .014, 0, 4); P.caja(pt((w - .05) * s, a.d + 2.55, a.z + 2.0), T_, N, up, .10, .36, .13, 2); }
      P.tubo([pt(-w - .1, c.d + .07, c.z + 1.0), pt(-w - .1, c.d + .07, c.z + 1.24), pt(w + .1, c.d + .07, c.z + 1.24), pt(w + .1, c.d + .07, c.z + 1.0)], .02, 0, 5); } });
  for (const [d, z, h] of [[-1.21, 2.1, .30], [16.49, 13.45, .34], [38.39, 34.45, .34]]) { // baranda del frente de cada gradería
    const Q = 4 * cuarto(d), n = Math.round(Q / 1.6), L = []; for (let k = 0; k <= 260; k++) L.push(q(angulo((k / 260 * Q) % Q, d), d, z + h)); P.tubo(L, .024, 0, 5);
    for (let k = 0; k < n; k++) { const t = angulo((k + .5) / n * Q, d); P.caja(q(t, d, z + h / 2), [Math.cos(t), Math.sin(t), 0], [-Math.sin(t), Math.cos(t), 0], up, .035, .012, h, 0); } }
  const m = new T.Mesh(P.geo(), mat(`attribute float c; varying vec3 w, n; flat varying float id; void main(){ w = position; n = normal; id = c; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, `varying vec3 w, n; flat varying float id; void main(){ vec3 N = normalize(n), v = normalize(uCam - w); if (id > 1.5) { gl_FragColor = vec4(aire(vec3(1., .72, .42) * 26. * uCalida, w), 1.); return; }
    vec3 r = reflect(-v, N); float f = pow(1. - max(dot(v, N), 0.), 5.), up = .5 + .5 * N.z; vec3 E = mix(vec3(1.6, 1.0, .9), vec3(7., 7.2, 7.4), up * up) * uFocos + vec3(.05, .07, .14); vec3 c = vec3(.21, .215, .225) * E * .8 + min(textureLod(uEnv, r, 2.6).rgb, vec3(14.)) * (.34 + .5 * f); gl_FragColor = vec4(aire(c, w), 1.); }`, {}, { sombra: true })); m.frustumCulled = false; return m;
}
/** placa con el número del sector, en el muro de atrás de cada uno */
export function placas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 576; const x = c.getContext('2d'); x.fillStyle = '#0d1a52'; x.fillRect(0, 0, 2048, 576); x.fillStyle = '#fff'; x.font = '700 50px Archivo, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const P = [], U = [], I = []; sectores.forEach((s, k) => { const a = k % 16, b = k / 16 | 0; x.fillStyle = '#fff'; x.fillText(s.num, a * 128 + 64, b * 64 + 35); x.fillRect(a * 128, b * 64 + 59, 128, 5);
    const [d, z, w] = s.g.n === 1 ? [24.9, 12.35, 1.0] : s.g.n === 2 ? [43.42, 27.62, .92] : [62.95, 51.15, 1.0], [px, py] = punto(s.t, d), R = [Math.sin(s.t), -Math.cos(s.t)], j = P.length / 3; for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(px + R[0] * w * e, py + R[1] * w * e, z + w * .5 * f); U.push((a + (e + 1) / 2) / 16, 1 - (b + (1 - f) / 2) / 9); } I.push(j, j + 1, j + 2, j, j + 2, j + 3); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new T.Mesh(g, mat(`varying vec2 q; varying vec3 w; void main(){ q = uv; w = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, `uniform sampler2D tT; varying vec2 q; varying vec3 w; void main(){ vec3 c = texture2D(tT, q).rgb; if (dot(uCam.xy - w.xy, w.xy) > 0.) discard; c = c * c * (4.4 * uFocos + .3); gl_FragColor = vec4(aire(c, w), 1.); }`, { tT: { value: t } }, { side: T.DoubleSide })); m.frustumCulled = false; return m;
}

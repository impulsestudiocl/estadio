import * as T from './three.module.min.js';
import { u, glsl } from './luz.js';
import { CIELO } from './cielo.js';
/** material del estadio: comparte la luz y el cielo, y solo recibe su propio pedazo de shader */
export function mat(vs, fs, un = {}, op = {}) {
  const cab = /uniform (?:sampler2D|samplerCube|float|vec[234]|mat4) ([^;]+);/g, uniforms = {}, todo = glsl + CIELO + vs + fs; let m;
  while (m = cab.exec(todo)) for (const n of m[1].split(',').map(s => s.trim())) if (u[n]) uniforms[n] = u[n];
  Object.assign(uniforms, un);
  if (op.sombra) { uniforms.uProf = u.uProf; fs = 'uniform float uProf;\n' + fs.replace(/void main\(\)\s*\{/, 'void main(){ if (uProf > .5) { gl_FragColor = uProf > 1.5 ? ' + (op.id || 'vec4(0.)') + ' : vec4(1.); return; } '); op = { ...op }; delete op.sombra; delete op.id; }
  // pow con base negativa da basura en muchas tarjetas de video (rayas de colores): acá la base nunca baja de cero
  const seg = s => s.replace(/\bpow\(/g, 'pot('), pot = 'float pot(float a, float b){ return pow(max(a, 1e-7), b); } vec2 pot(vec2 a, vec2 b){ return pow(max(a, 1e-7), b); } vec3 pot(vec3 a, vec3 b){ return pow(max(a, 1e-7), b); }\n';
  return new T.ShaderMaterial({ vertexShader: pot + seg(vs), fragmentShader: 'precision highp float;\n' + pot + seg(glsl + CIELO + fs), uniforms, ...op });
}
export function geo(m, extra = {}) { // Malla → BufferGeometry
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(m.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(m.n.map(v => Math.round(v * 127))), 3, true)); g.setAttribute('c', new T.BufferAttribute(new Uint8Array(m.c), 1));
  for (const k in extra) g.setAttribute(k, new T.BufferAttribute(new Float32Array(m.x[k]), extra[k])); g.setIndex(new T.BufferAttribute(m.nv > 65535 ? new Uint32Array(m.i) : new Uint16Array(m.i), 1)); return g;
}
/** cajas y tubos sueltos en una sola malla (mástiles, columnas, arcos, bancas) */
export class Piezas {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  caja(o, ex, ey, ez, a, b, c, col) { // centro, ejes unitarios, medidas
    for (const [N, U, V, h, s, t] of [[ex, ey, ez, a, b, c], [ey, ez, ex, b, c, a], [ez, ex, ey, c, a, b]]) for (const k of [-1, 1]) {
      const j = this.p.length / 3; for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let e = 0; e < 3; e++) this.p.push(o[e] + N[e] * h / 2 * k + U[e] * s / 2 * q * k + V[e] * t / 2 * r); this.n.push(N[0] * k, N[1] * k, N[2] * k); this.c.push(col); } this.i.push(j, j + 1, j + 2, j, j + 2, j + 3);
    } return this;
  }
  tubo(P, r, col, n = 8) {
    let pr = -1; for (let k = 0; k < P.length; k++) { const a = new T.Vector3(...P[Math.max(0, k - 1)]), b = new T.Vector3(...P[Math.min(P.length - 1, k + 1)]), d = b.sub(a).normalize(), x = new T.Vector3(...(Math.abs(d.z) < .9 ? [0, 0, 1] : [1, 0, 0])).cross(d).normalize(), y = d.clone().cross(x), j = this.p.length / 3;
      for (let i = 0; i < n; i++) { const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), N = [x.x * c + y.x * s, x.y * c + y.y * s, x.z * c + y.z * s]; this.p.push(P[k][0] + N[0] * r, P[k][1] + N[1] * r, P[k][2] + N[2] * r); this.n.push(...N); this.c.push(col); if (pr >= 0) { const q = (i + 1) % n; this.i.push(pr + i, pr + q, j + q, pr + i, j + q, j + i); } } pr = j; } return this;
  }
  geo() { return geo({ p: this.p, n: this.n, c: this.c, i: this.i, x: {}, nv: this.p.length / 3 }); }
}
/** la imagen se abre fuera del hilo de la página: subirla a la tarjeta no traba nada */
export const tex = async (url, srgb = false, op = {}) => { const r = await fetch(url); if (!r.ok) throw Error(url); const t = new T.Texture(await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.colorSpace = T.NoColorSpace; t.flipY = false; t.generateMipmaps = !!op.mip; t.minFilter = op.mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = op.an || 1; t.needsUpdate = true; return t; };

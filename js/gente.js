// Gente llegando al estadio y en las terrazas: siluetas de un solo plano, dan la escala.
import * as T from './three.module.min.js';
import { punto, NIV } from './geo.js';
import { mat } from './util.js';
export function gente(movil) {
  let s = 5; const az = () => { s = s * 16807 % 2147483647; return s / 2147483647; }, n = movil ? 1500 : 3400, C = new Float32Array(n * 4), o = [0, 0]; let gx = 0, gy = 0, gr = 0, gz = 0;
  for (let i = 0; i < n; i++) {
    if (gr-- <= 0) { gr = Math.floor(az() * az() * 7); const t = az() * Math.PI * 2, te = az() < .30; if (te) { const k = Math.floor(az() * 3), q = NIV[k]; punto(t, q.e - .9 - az() * 5, o); gz = q.z; } else { punto(t, 57 + 70 * az() ** 1.25, o); gz = 0; } gx = o[0]; gy = o[1]; }
    const te = gz > 0; C.set([gx + (az() - .5) * (te ? 1.2 : 3), gy + (az() - .5) * (te ? 1.2 : 3), gz, az()], i * 4); }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('p', new T.InstancedBufferAttribute(C, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, mat(`attribute vec4 p; varying vec2 q; varying vec3 w; flat varying float s; void main(){ s = p.w; float h = 1.55 + .32 * fract(s * 37.); vec3 d = cameraPosition - p.xyz; vec2 r = normalize(vec2(-d.y, d.x)); q = vec2(position.x * 2., position.y); w = p.xyz + vec3(r * position.x * .74, position.y * h); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    `varying vec2 q; varying vec3 w; flat varying float s; void main(){ float x = abs(q.x), y = q.y; float cab = length(vec2(q.x * .37 / .10, (y - .925) / .068)), tor = max(x - mix(.40, .62, smoothstep(.45, .80, y)), max(y - .855, .44 - y)) , pie = max(abs(x - .20 - .10 * (.46 - y)) - .155, max(y - .46, -y)); float fw = max(fwidth(q.x), .001), a = max(max(smoothstep(1. + fw * 2., 1., cab), smoothstep(fw, -fw, tor)), smoothstep(fw, -fw, pie)); a = mix(a, .62 * step(x, .8), smoothstep(.5, 1.4, fw)); if (a < .1) discard;
    float r = fract(s * 91.7), r2 = fract(s * 13.3); vec3 ro = r < .30 ? vec3(.42, .012, .045) : r < .56 ? vec3(.018, .045, .34) : r < .70 ? vec3(.55) : r < .78 ? vec3(.62, .40, .03) : vec3(.045, .045, .055), al = y > .86 ? mix(vec3(.42, .27, .19), vec3(.05, .035, .03), step(.945, y) + step(.8, r2)) : y > .45 ? ro : mix(vec3(.03, .035, .06), vec3(.10, .10, .11), step(.6, r2)); if (r < .56 && y < .86 && y > .45) al = mix(al, r < .30 ? vec3(.018, .045, .34) : vec3(.42, .012, .045), step(.5, fract(q.x * 1.6 + .25)));
    vec3 E = (vec3(2.6, 2.5, 2.4) * (.55 + .45 * y) + vec3(.2, .28, .6)) * uCalida * (w.z > 5. ? .8 : mix(1.1, .5, smoothstep(170., 260., length(w.xy)))); gl_FragColor = vec4(aire(al * E, w), a); }`, {}, { side: T.DoubleSide, alphaToCoverage: true })); m.frustumCulled = false; return m;
}

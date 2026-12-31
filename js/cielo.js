// Anochecer sobre Barcelona. El sol se fue por el lado de Tribuna (+y).
import * as T from './three.module.min.js';
export const CIELO = /* glsl */`
vec3 cielo(vec3 d){
  float h = max(d.z, 0.), s = .5 + .5 * dot(normalize(d.xy + 1e-5), normalize(vec2(-.45, 1.))); s = s * s;
  vec3 c = mix(vec3(.30, .26, .62), vec3(.030, .070, .33), smoothstep(0., .26, h)); c = mix(c, vec3(.008, .018, .095), smoothstep(.16, .85, h));
  c += vec3(1.25, .40, .42) * exp(-h * 9.) * s * .62 + vec3(.72, .20, .62) * exp(-h * 3.6) * s * .34; c *= mix(.55, 1., s); return c; }
`;
import { mat } from './util.js';
export function boveda() {
  const m = new T.Mesh(new T.SphereGeometry(1, 48, 24), mat(`varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 1000., 1.); gl_Position = p.xyww; }`, `varying vec3 d;
  void main(){ vec3 n = normalize(d), c = cielo(n); if (n.z > .012) { vec2 q = n.xy / (n.z + .16); float f = fbm(q * vec2(1.1, 2.6) + vec2(uT * .004, 3.)), g = fbm(q * vec2(2.7, 6.1) - 4.); float k = smoothstep(.50, .86, f * .72 + g * .36) * smoothstep(.012, .14, n.z); float s = .5 + .5 * dot(normalize(n.xy), normalize(vec2(-.45, 1.))); vec3 nube = mix(vec3(.050, .070, .20), vec3(1.15, .42, .62), s * s * exp(-n.z * 2.4)); c = mix(c, nube, k * .62);
    vec2 e = floor(n.xy / (n.z + .5) * 260.); float r = az(e); c += step(.9972, r) * smoothstep(.20, .6, n.z) * .5 * (1. - k);
      { vec3 L = normalize(vec3(-.52, .30, .80)); float m = dot(n, L), a = acos(min(m, 1.)); vec2 lq = vec2(dot(n, normalize(cross(L, vec3(0., 0., 1.)))), n.z - L.z) * 60.; c += vec3(.85, .90, 1.) * (smoothstep(.0145, .0125, a) * 5. * (.72 + .28 * fbm(lq * 2.)) + .32 * exp(-a * 34.) + .10 * exp(-a * 7.)); } }
    gl_FragColor = vec4(bruma(c, uCam + n * 6000.), 1.); }`, {}, { side: T.BackSide, depthWrite: false, depthTest: true }));
  m.frustumCulled = false; m.renderOrder = 5; return m;
}

// Noche cerrada: el estadio flota en negro. cielo() solo tiñe los reflejos.
import * as T from './three.module.min.js';
export const CIELO = /* glsl */`
vec3 cielo(vec3 d){
  float h = max(d.z, 0.), s = .5 + .5 * dot(normalize(d.xy + 1e-5), normalize(vec2(-.45, 1.))); s = s * s;
  vec3 c = mix(vec3(.30, .26, .62), vec3(.030, .070, .33), smoothstep(0., .26, h)); c = mix(c, vec3(.008, .018, .095), smoothstep(.16, .85, h));
  c += vec3(1.25, .40, .42) * exp(-h * 9.) * s * .62 + vec3(.72, .20, .62) * exp(-h * 3.6) * s * .34; c *= mix(.55, 1., s); return c; }
`;
import { mat } from './util.js';
/** lo que se ve por la abertura del techo: negro, con la luz de los focos flotando en el aire */
export function noche() {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new T.Mesh(g, mat(`varying vec3 d; void main(){ gl_Position = vec4(position.xy, 1., 1.); vec4 e = inverse(projectionMatrix) * vec4(position.xy, 1., 1.); d = transpose(mat3(viewMatrix)) * (e.xyz / e.w); }`, `varying vec3 d; void main(){ gl_FragColor = vec4(bruma(vec3(.0012, .0016, .004), uCam + normalize(d) * 900.), 1.); }`, {}, { depthWrite: false }));
  m.frustumCulled = false; m.renderOrder = 5; return m;
}

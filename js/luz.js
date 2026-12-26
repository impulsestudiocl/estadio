// Luz y grano compartidos por todos los materiales del estadio.
import { MAPA, G } from './geo.js';
export const u = { // valores que cambian en vivo y comparten todos los materiales
  uFocos: { value: 0 }, uCalida: { value: 1 }, uT: { value: 0 }, uLF: { value: null }, uLC: { value: null }, uLP: { value: null }, uEnv: { value: null },
  uPalco: { value: 0 }, uBruma: { value: .00014 }, uSel: { value: -1 }, uSelK: { value: 0 }, uLibre: { value: 0 }, uPx: { value: 1 }, uEleg: { value: -1 }, uElegF: { value: -2 }, uBloque: { value: -1 }, uSo: { value: 0 }, uProf: { value: 0 }, uFino: { value: 1 }, uMS: { value: null }, uLuz: { value: null }, tSo: { value: null }
};
const B0 = G[0].px[0].h[0], F1 = G[0].filas.length, F2 = F1 + G[1].filas.length;
export const glsl = /* glsl */`
#define PI 3.14159265
uniform float uFocos, uCalida, uT, uBruma, uFino; uniform sampler2D uLF, uLC, uLP; uniform samplerCube uEnv;
#define uCam cameraPosition
float az(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 1.7 + p.y); }
float az3(vec3 p){ p = fract(p * vec3(.1031, .1130, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(az(i), az(i + vec2(1, 0)), f.x), mix(az(i + vec2(0, 1)), az(i + vec2(1, 1)), f.x), f.y); }
/** en movimiento bastan 2 capas; el detalle fino vuelve cuando la imagen se queda quieta */
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ if (i > 1 && uFino < .5) return s + .094; s += a * ru(p); p = p * 2.03 + 17.; a *= .5; } return s; }
/** luz difusa horneada en Blender: focos + cálida */
vec3 luzMapa(vec2 uv){ vec3 a = texture2D(uLF, uv).rgb, b = texture2D(uLC, uv).rgb; a *= a * 24.; a /= 1. + a * .045; return a * uFocos + b * b * 4. * uCalida * 2.6 + vec3(.05, .08, .17) * .5; }
vec2 uvFila(float vuelta, float fila, float contra){ float e = abs(mod(vuelta * 4. + 1., 2.) - 1.); return vec2((.5 + e * ${(MAPA.w - 1).toFixed(1)}) / ${MAPA.w.toFixed(1)}, (${B0.toFixed(1)} + fila * 8. + 2.5 + contra * 4.) / ${MAPA.h.toFixed(1)}); }
vec3 cielo(vec3 d);
/** las cintas LED tiñen las últimas filas de la gradería que tienen debajo, con el mismo color que muestran en ese tramo */
vec3 tinte(vec3 w, float fila){ float k = fila < ${F1.toFixed(1)} ? ${F1.toFixed(1)} - fila : fila < ${F2.toFixed(1)} ? ${F2.toFixed(1)} - fila : 99.; if (k > 14.) return vec3(0.); return mix(vec3(.10, .28, 1.9), vec3(2.1, .10, .32), smoothstep(-.35, .35, sin(atan(w.y, w.x) * 2. + uT * .12))) * exp(-k * .34) * 1.5 * uCalida; }
uniform float uSo; uniform mat4 uMS; uniform vec3 uLuz; uniform sampler2D tSo;
/** sombra del foco que toca en esta toma. Al sumar las tomas queda la penumbra de los 24; con la imagen quieta el borde además se difumina */
float sombra(vec3 w, vec3 N){ if (uSo < .01) return 1.; vec3 l = normalize(uLuz - w); float nl = dot(N, l); if (nl < .02) return 1.; vec4 p = uMS * vec4(w + N * .018 + l * .012, 1.); p.xyz = p.xyz / p.w * .5 + .5; vec2 b = min(p.xy, 1. - p.xy); if (min(b.x, b.y) < .002 || p.z > 1.) return 1.; float z = p.z - .00012, s = step(z, texture2D(tSo, p.xy).r); if (uFino > .5) { float g = az(gl_FragCoord.xy + uLuz.xy * 7.3) * 6.2832; vec2 r = vec2(cos(g), sin(g)) * .0019, q = vec2(-r.y, r.x) * .6; z -= .00006; s = (step(z, texture2D(tSo, p.xy + r).r) + step(z, texture2D(tSo, p.xy - r).r) + step(z, texture2D(tSo, p.xy + q).r) + step(z, texture2D(tSo, p.xy - q).r)) * .25; } return mix(1., mix(.26, 1., s), smoothstep(.002, .08, min(b.x, b.y)) * uSo); }
/** bruma: la luz de los focos se ve en el aire. Se mide cuántos metros de rayo cruzan el interior del estadio */
vec3 bruma(vec3 c, vec3 w){ vec3 o = uCam, v = w - o; float L = length(v); v /= L; vec2 ia = vec2(1. / 124., 1. / 103.), p = o.xy * ia, q = v.xy * ia; float A = dot(q, q) + 1e-6, B = dot(p, q), D = B * B - A * (dot(p, p) - 1.); if (D <= 0.) return c; D = sqrt(D);
  float iz = 1. / (abs(v.z) < 1e-4 ? 1e-4 : v.z), za = -o.z * iz, zb = (57. - o.z) * iz, t0 = max(max((-B - D) / A, 0.), min(za, zb)), t1 = min(min((-B + D) / A, L), max(za, zb)), l = t1 - t0; if (l <= 0.) return c; float zm = clamp((o.z + v.z * mix(t0, t1, .7)) / 64., 0., 1.), k = 1. - exp(-l * uBruma * (.55 + 1.1 * zm * zm)); return c * (1. - k * .85) + mix(vec3(1.1, 1.35, 1.6), vec3(2.1, 2.4, 3.1), zm * zm) * k * uFocos; }
/** aire: la luz de los focos flotando entre la cámara y lo que se mira */
vec3 aire(vec3 c, vec3 w){ return bruma(c, w); }
`;

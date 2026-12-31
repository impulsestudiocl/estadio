// Luz y grano compartidos por todos los materiales del estadio.
import { MAPA, G } from './geo.js';
export const u = { // valores que cambian en vivo y comparten todos los materiales
  uFocos: { value: 0 }, uCalida: { value: 1 }, uT: { value: 0 }, uLF: { value: null }, uLC: { value: null }, uLP: { value: null }, uEnv: { value: null }, uS1: { value: null }, uS2: { value: null },
  uPalco: { value: 0 }, uNiebla: { value: 1 }, uBruma: { value: .00014 }, uSel: { value: -1 }, uSelK: { value: 0 }, uLibre: { value: 0 }, uPx: { value: 1 }, uEleg: { value: -1 }, uElegF: { value: -2 }, uBloque: { value: -1 }, uCieloK: { value: 1 }, uSo: { value: 0 }, uProf: { value: 0 }, uFino: { value: 1 }, uMS: { value: null }, uLuz: { value: null }, tSo: { value: null }, tPies: { value: null }, uPies: { value: [0, 0, 0] }
};
const B0 = G[0].px[0].h[0], F1 = G[0].filas.length, F2 = F1 + G[1].filas.length;
export const glsl = /* glsl */`
#define PI 3.14159265
uniform float uFocos, uCalida, uT, uNiebla, uBruma, uFino; uniform sampler2D uLF, uLC, uLP, uS1, uS2; uniform samplerCube uEnv;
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
/** fachada: qué tan rojo (1) o azul (0) es cada tramo. s = metros alrededor, niv = 0, 1 o 2 desde abajo */
float rojo(float s, float niv){ float p = niv < .5 ? .92 : niv < 1.5 ? .56 : .15, k = niv < .5 ? .55 : 1.; return clamp(p + k * (.20 * sin(s * .052 + niv * 1.9) + .12 * sin(s * .021 + 2. * niv)), .04, .97); }
vec3 azulg(float r){ return mix(vec3(.018, .060, 1.), mix(vec3(.46, .02, .62), vec3(1., .018, .055), smoothstep(.35, .7, r)), smoothstep(.12, .5, r)); }
/** explanada: 0 en el centro del estadio, 1 en el borde de la plaza */
float plaza(vec2 p){ p = abs(p) / vec2(192., 166.); return pow(pow(p.x, 2.6) + pow(p.y, 2.6), 1. / 2.6); }
const vec3 FAROL = vec3(1., .60, .27);
/** suelo de la ciudad: x vegetación, y luz de farol, z pavimento */
vec3 suelo(vec2 p){ vec2 a = p / 840. + .5, b = p / 5200. + .5; vec3 l = texture2D(uS2, b).bgr; float k = smoothstep(.5, .47, max(abs(a.x - .5), abs(a.y - .5))); return k > 0. ? mix(l, texture2D(uS1, a).bgr, k) : l; }
/** ciudad lejana: puntos de luz que se funden en resplandor cuando ya no caben en un píxel */
vec3 luces(vec2 p){ float l = 0.; for (int k = 0; k < 2; k++) { float s = k == 0 ? 74. : 31.; vec2 q = mat2(.8, .6, -.6, .8) * p / s, id = floor(q), f = fract(q) - .5; vec2 o = vec2(az(id), az(id + 7.)) * .6 - .3; float fw = max(fwidth(q.x), fwidth(q.y)), r = az(id + 3.), b = smoothstep(.09 + fw * .8, .0, length(f - o)); l += mix(b * step(.42, r) * (.5 + 1.6 * r * r), .07, smoothstep(.45, 1.3, fw)) * (k == 0 ? 1.5 : .7); } float tq = az(floor(p / 74.)); return mix(mix(FAROL, vec3(1., .85, .65), tq * .8), vec3(.72, .42, 1.), step(.80, fract(tq * 7.3)) * .7) * l * 1.15 * uCalida; }
/** bruma: la luz de los focos se ve en el aire. Se mide cuántos metros de rayo cruzan el interior del estadio */
vec3 bruma(vec3 c, vec3 w){ vec3 o = uCam, v = w - o; float L = length(v); v /= L; vec2 ia = vec2(1. / 124., 1. / 103.), p = o.xy * ia, q = v.xy * ia; float A = dot(q, q) + 1e-6, B = dot(p, q), D = B * B - A * (dot(p, p) - 1.); if (D <= 0.) return c; D = sqrt(D);
  float iz = 1. / (abs(v.z) < 1e-4 ? 1e-4 : v.z), za = -o.z * iz, zb = (57. - o.z) * iz, t0 = max(max((-B - D) / A, 0.), min(za, zb)), t1 = min(min((-B + D) / A, L), max(za, zb)), l = t1 - t0; if (l <= 0.) return c; float zm = clamp((o.z + v.z * mix(t0, t1, .7)) / 64., 0., 1.), k = 1. - exp(-l * uBruma * (.55 + 1.1 * zm * zm)); return c * (1. - k * .85) + mix(vec3(1.1, 1.35, 1.6), vec3(2.1, 2.4, 3.1), zm * zm) * k * uFocos; }
/** aire: la distancia se va al color del horizonte */
vec3 aire(vec3 c, vec3 w){ vec3 v = w - uCam; float d = length(v), k = 1. - exp(-max(d - 260., 0.) * .00011 * uNiebla); return bruma(mix(c, cielo(vec3(v.xy / d, .02)) * .75, k), w); }
`;

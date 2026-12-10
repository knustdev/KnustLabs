// ShaderMaterial prepends its own precision header: never declare `precision` here.
// Palette: base #4B101D, rim #913246, wine #721C2D, white #F5F3F0 (accent only, never pink).

const PALETTE = /* glsl */ `
const vec3 BASE = vec3(0.294, 0.063, 0.114);
const vec3 RIM = vec3(0.569, 0.196, 0.275);
const vec3 WINE = vec3(0.447, 0.110, 0.176);
const vec3 WHITE = vec3(0.961, 0.953, 0.941);
`;

// Same formula as revealAt() in facePoints.ts; y01 is 0 at the bottom of the head, 1 at the top.
const REVEAL = /* glsl */ `
uniform float uReveal;
uniform float uYMin;
uniform float uYMax;
float revealAt(float worldY) {
  float fromTop = 1.0 - clamp((worldY - uYMin) / (uYMax - uYMin), 0.0, 1.0);
  return clamp((uReveal * 1.18 - fromTop) / 0.18, 0.0, 1.0);
}
`;

// Upper-lid blink: head-local vertices over the eye move down to just under the eye centre (upper half only,
// front of the ball only, so brow and lower lid stay put). Local space of the head group.
const LID = /* glsl */ `
uniform float uBlink;
uniform vec3 uEyeL;
uniform vec3 uEyeR;
uniform float uEyeRadius;
float lidMask(vec3 p, vec3 eye) {
  float r = uEyeRadius;
  float m = smoothstep(r * 1.6, r * 0.9, length((p.xy - eye.xy) * vec2(0.8, 1.4)));
  float front = smoothstep(eye.z - r, eye.z - 0.6 * r, p.z);
  float upper = smoothstep(eye.y - 0.1 * r, eye.y + 0.1 * r, p.y);
  // Fades out before the brow: nothing more than ~0.9 r above the eye centre moves.
  float belowBrow = smoothstep(eye.y + 0.9 * r, eye.y + 0.6 * r, p.y);
  return m * front * upper * belowBrow;
}
float lidAmount(vec3 p) {
  return max(lidMask(p, uEyeL), lidMask(p, uEyeR));
}
// ponytail: the lid only translates in y and the normals are not recalculated, so lighting on the closing lid is
// approximate; evolve with a per-vertex lid normal or a rotation about the eye centre if it reads wrong.
vec3 lidClose(vec3 p, float m) {
  float eyeY = p.x < 0.0 ? uEyeL.y : uEyeR.y;
  p.y = mix(p.y, eyeY - 0.15 * uEyeRadius, uBlink * m);
  return p;
}
`;

// Uniforms and varyings of the head passes. The model has real, open eyelids: the procedural eyeball (eye
// shaders below) sits in the skull socket and shows through the lid opening, so the skin needs no window cut.
const HEAD_COMMON = /* glsl */ `
uniform vec2 uNeckFade;
varying vec3 vLocal;
`;

/** Shared by the depth pre-pass and the visible head so both rasterize identical depth. */
export const headVertexShader = /* glsl */ `
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vLocal;
varying vec3 vWorldRight;
varying vec3 vWorldUp;
${LID}

void main() {
  vec3 pos = lidClose(position, lidAmount(position));
  vLocal = pos;
  vWorldRight = mat3(modelMatrix) * vec3(1.0, 0.0, 0.0);
  vWorldUp = mat3(modelMatrix) * vec3(0.0, 1.0, 0.0);
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorldPos = world.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const depthFragmentShader = /* glsl */ `
varying vec3 vWorldPos;
${REVEAL}
${HEAD_COMMON}

void main() {
  if (revealAt(vWorldPos.y) <= 0.0) discard;
  gl_FragColor = vec4(0.0);
}
`;

export const headFragmentShader = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform float uHue;
uniform float uHover;
uniform float uOpacity;
uniform float uScan;
uniform float uExposure;
uniform float uLight;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vWorldRight;
varying vec3 vWorldUp;
${PALETTE}
${REVEAL}
${HEAD_COMMON}

void main() {
  float reveal = revealAt(vWorldPos.y);
  if (reveal <= 0.0) discard;

  vec3 n = normalize(vWorldNormal);
  if (!gl_FrontFacing) n = -n;

  vec3 v = normalize(cameraPosition - vWorldPos);
  vec3 keyDir = normalize(vec3(-0.55, 0.62, 0.7));
  vec3 rimDir = normalize(vec3(0.85, 0.15, -0.45));

  float ndl = dot(n, keyDir);
  float key = max(ndl, 0.0);
  float wrap = max((ndl + 0.4) / 1.4, 0.0);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 2.3);

  // Real facial relief (nose, lips, lids, jaw) needs contrast: dark shadow side, bright key side, no flat clamp.
  vec3 col = BASE * (0.05 + 0.5 * wrap * wrap);
  col += mix(BASE, WINE, 0.85 + 0.15 * uHue) * pow(key, 1.2) * 1.45;
  col += mix(WINE, RIM, 0.3) * fres * (0.22 + 0.1 * uHover);
  col += WINE * pow(max(dot(n, rimDir), 0.0), 2.0) * 0.2;
  col = col / (1.0 + col * 0.9);
  // Curvature edge light on lips, lids, nostrils and the jaw line (the geometry is native, no sculpt).
  float curv = clamp(length(fwidth(n)) * 3.0, 0.0, 1.0);
  col += mix(WINE, RIM, 0.5) * curv * 0.2;
  col += WHITE * pow(max(dot(n, normalize(keyDir + v)), 0.0), 90.0) * 0.12;

  float lines = pow(0.5 + 0.5 * sin(vWorldPos.y * 210.0 + uTime * 0.8), 3.0);
  col *= 0.86 + 0.14 * lines;

  float bandY = mix(uYMin, uYMax, 1.0 - fract(uScan));
  float band = exp(-pow((vWorldPos.y - bandY) * 7.0, 2.0));
  col += RIM * band * 0.5 + WHITE * band * 0.04;

  float edge = reveal * (1.0 - reveal) * 4.0;
  col += mix(RIM, WHITE, 0.4) * edge * 0.55;

  float flicker = 1.0 - 0.02 * step(0.985, sin(uTime * 23.0) * sin(uTime * 4.1 + 1.3));
  col *= flicker * clamp(uIntensity, 0.0, 1.25) * uExposure;

  float shoulders = smoothstep(uNeckFade.x, uNeckFade.y, vLocal.y);
  float base = clamp(0.62 + 0.3 * fres + 0.2 * key + 0.15 * band, 0.0, 0.95);
  // Light theme: a translucent wine skin over a pale page washes out to rose. Denser and darker keeps it wine.
  col *= 1.0 - 0.25 * uLight;
  base = mix(base, min(base * 1.4 + 0.15, 0.99), uLight);
  float alpha = base * reveal * uOpacity * shoulders;
#ifdef OPAQUE
  alpha = 1.0;
#endif
  gl_FragColor = vec4(col, alpha);
}
`;

export const eyeVertexShader = /* glsl */ `
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vLocalDir;

void main() {
  vLocalDir = normalize(position);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const eyeFragmentShader = /* glsl */ `
uniform float uIntensity;
uniform float uOpacity;
uniform float uExposure;
uniform float uIris;
uniform vec2 uGaze;
uniform float uBlink;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vLocalDir;
${PALETTE}
${REVEAL}

void main() {
  float reveal = revealAt(vWorldPos.y);
  if (reveal < 0.6) discard;
  // The lid opening is low and narrow: the iris follows the gaze but not all the way, so it never rolls under a lid.
  vec2 g = uGaze * vec2(0.8, 0.45);
  vec3 gaze = vec3(sin(g.x) * cos(g.y), sin(g.y), cos(g.x) * cos(g.y));
  float a = acos(clamp(dot(normalize(vLocalDir), gaze), -1.0, 1.0));
  vec3 n = normalize(vWorldNormal);
  vec3 v = normalize(cameraPosition - vWorldPos);

  // Sclera: a dim neutral, never flat white; it darkens towards the lids and the corners.
  vec3 col = mix(vec3(0.25, 0.21, 0.21), vec3(0.16, 0.13, 0.13), smoothstep(0.0, 0.9, a));
  float iris = 1.0 - smoothstep(uIris * 0.92, uIris, a);
  float ring = smoothstep(uIris * 0.5, uIris * 0.85, a) * iris;
  vec3 irisCol = mix(vec3(0.06, 0.018, 0.026), WINE * 0.85, ring * 0.9 + 0.1 * (1.0 - smoothstep(uIris * 0.2, uIris * 0.55, a)));
  irisCol = mix(irisCol, vec3(0.03, 0.008, 0.014), smoothstep(uIris * 0.8, uIris, a) * 0.8);
  col = mix(col, irisCol, iris);
  col = mix(col, vec3(0.012, 0.003, 0.006), 1.0 - smoothstep(uIris * 0.38, uIris * 0.46, a));

  // The upper lid shades the top of the ball, the cheek lifts the bottom a little.
  col *= mix(1.0, 0.4, smoothstep(0.0, 0.32, vLocalDir.y));
  col *= 0.8 + 0.2 * smoothstep(-0.3, 0.0, vLocalDir.y);
  col += RIM * pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.12;
  vec3 keyDir = normalize(vec3(-0.55, 0.62, 0.7));
  col += WHITE * pow(max(dot(n, normalize(keyDir + v)), 0.0), 220.0) * 0.8;
  // Blink: the upper lid sweeps down over the ball (the skin behind it stays dark wine).
  float lidB = smoothstep(0.0, 0.6, uBlink);
  float lid = 0.75 - 1.9 * lidB;
  col = mix(col, BASE * 0.5, smoothstep(lid - 0.05, lid + 0.05, vLocalDir.y));
  gl_FragColor = vec4(col * clamp(uIntensity, 0.0, 1.2) * uExposure, uOpacity);
}
`;

export const pointsVertexShader = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform float uHover;
uniform float uPixelRatio;
uniform float uExposure;
uniform float uOrbit;
uniform vec2 uNeckFade;
attribute float aPhase;
varying float vAlpha;
varying float vWhite;
varying float vOrbit;
varying float vReveal;
${REVEAL}
${LID}

void main() {
  // The orbit shares this shader but lives in another space: no lid there.
  float lidM = lidAmount(position) * (1.0 - uOrbit);
  vec4 world = modelMatrix * vec4(lidClose(position, lidM), 1.0);
  vec4 mv = viewMatrix * world;
  gl_Position = projectionMatrix * mv;
  vReveal = revealAt(world.y) * mix(smoothstep(uNeckFade.x, uNeckFade.y, position.y), 1.0, uOrbit);

  vec3 n = normalize(mat3(modelMatrix) * normal);
  vec3 v = normalize(cameraPosition - world.xyz);
  float fres = pow(1.0 - abs(dot(n, v)), 1.6);
  float twinkle = 0.8 + 0.2 * sin(uTime * 1.7 + aPhase * 6.2831);
  float depth = clamp(-mv.z, 0.5, 20.0);
  float size = mix(3.4, 2.2, uOrbit) * (1.0 + 0.2 * uHover) * (0.8 + 0.5 * aPhase) * (1.0 + 0.5 * (uExposure - 1.0));
  gl_PointSize = size * uPixelRatio * (4.2 / depth);
  vWhite = step(0.93, aPhase) * (1.0 - uOrbit);
  vOrbit = uOrbit;
  float base = mix(0.35 + 0.65 * fres, 0.5, uOrbit);
  vAlpha = base * twinkle * uIntensity * uExposure * (1.0 + 0.8 * uBlink * lidM);
}
`;

export const pointsFragmentShader = /* glsl */ `
uniform float uOpacity;
uniform float uLight;
varying float vAlpha;
varying float vWhite;
varying float vOrbit;
varying float vReveal;
${PALETTE}

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0 || vReveal <= 0.0) discard;
  float disc = 1.0 - smoothstep(0.1, 1.0, d);
  // Additive points stack towards saturation: start from a wine/rim blend so dense areas stay wine, not rose.
  vec3 col = mix(mix(WINE, RIM, 0.35), WINE, vOrbit * 0.6);
  // Light theme: normal blending on a pale page, so points go deep wine and the sparkles turn dark, not white.
  col = mix(col, mix(BASE, WINE, 0.4), uLight * 0.55);
  col = mix(col, mix(WHITE, BASE, uLight), vWhite * 0.8);
  float a = disc * vAlpha * vReveal * uOpacity;
  gl_FragColor = vec4(col, min(a * (1.0 + 0.8 * uLight), 1.0));
}
`;

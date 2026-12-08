export const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform vec2 uPointer;
uniform float uHover;
uniform float uPixelRatio;
uniform float uBreath;
uniform float uBlink;
uniform float uAssemble;
attribute float aRegion;
attribute float aPhase;
varying float vAlpha;
varying float vDepth;
varying float vEye;
varying float vBand;
uniform float uScan;

float hash(vec3 p) {
  return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}

void main() {
  vec3 p = position;
  bool isEye = aRegion > 0.5 && aRegion < 2.5;
  bool isOrbit = aRegion > 4.5;

  // breathing: subtle scale + y/z drift
  float breath = sin(uTime * 1.2 + aPhase * 0.6) * uBreath;
  p *= 1.0 + breath * 0.012;
  p.y += breath * 0.01;
  p.z += breath * 0.008;

  // eyes follow pointer slightly
  if (isEye) p.xy += uPointer * vec2(0.025, 0.018);

  // intro: scattered start converges to target
  vec3 h = vec3(hash(position), hash(position.yzx + 1.7), hash(position.zxy + 3.1)) - 0.5;
  vec3 scattered = normalize(h + 1e-4) * (1.6 + aPhase * 1.8);
  float a = clamp((uAssemble - aPhase * 0.35) / 0.65, 0.0, 1.0);
  a = a * a * (3.0 - 2.0 * a);
  p = mix(scattered, p, a);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float depth = clamp(-mv.z, 0.5, 20.0);
  float size = isOrbit ? 1.6 : 2.2;
  size *= (1.0 + 0.5 * uHover);
  gl_PointSize = size * uPixelRatio * (4.0 / depth) * (0.8 + 0.4 * aPhase);

  // horizontal sweep band along y (uScan is a slow phase, a few seconds per pass)
  float bandY = fract(uScan) * 2.6 - 1.3;
  vBand = exp(-pow((p.y - bandY) * 7.0, 2.0)) * 0.35;

  float twinkle = 0.85 + 0.15 * sin(uTime * 2.0 + aPhase * 6.2831);
  float eyeGlow = isEye ? 0.35 * (1.0 - uBlink) : 0.0;
  float eyeDim = isEye ? (1.0 - 0.85 * uBlink) : 1.0;
  vEye = eyeGlow;
  vDepth = clamp(1.0 - (depth - 2.0) / 4.0, 0.25, 1.0);
  vAlpha = (isOrbit ? 0.55 : 0.8) * twinkle * eyeDim * uIntensity * mix(0.2, 1.0, a);
}
`;

export const fragmentShader = /* glsl */ `
precision mediump float;
uniform float uHue;
uniform float uHover;
uniform float uOpacity;
varying float vAlpha;
varying float vDepth;
varying float vEye;
varying float vBand;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  if (d > 1.0) discard;
  float disc = smoothstep(1.0, 0.0, d);
  vec3 cyan = vec3(0.302, 0.890, 1.0);
  vec3 blue = vec3(0.184, 0.420, 1.0);
  vec3 col = mix(cyan, blue, clamp(uHue, 0.0, 1.0));
  float glow = vEye + vBand + 0.25 * uHover;
  col += glow * 0.6;
  float alpha = disc * disc * (vAlpha * vDepth + vEye * 0.5 + vBand) * uOpacity;
  gl_FragColor = vec4(col, alpha);
}
`;

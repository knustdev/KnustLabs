// Flow space: s runs along the flow (-1 input edge, +1 output edge), n across it. Landscape flows left to right,
// portrait flows top to bottom. World space is NDC with x scaled by the aspect. No precision: three injects it.

const common = `
uniform float uAspect;
uniform float uTime;
uniform float uCore;
uniform float uOrder;
uniform vec3 uWine;
uniform vec3 uCoral;

float portrait() { return 1.0 - step(1.0, uAspect); }
float coreS() { return mix(0.35, 0.64, portrait()); }
float coreR() { return mix(0.19, 0.13, portrait()); }
vec2 toWorld(float s, float n) { return mix(vec2(s * uAspect, n), vec2(n * uAspect, -s), portrait()); }

// Across-position of an organised lane (lane -2..2) at v (0 at the core, 1 at the exit).
float laneN(float lane, float v) {
  float fan = smoothstep(0.0, 0.6, v);
  float gap = mix(0.19, 0.33, portrait());
  return (lane * gap + 0.04 * sin(v * 3.4 + lane * 1.9)) * fan;
}

// Keeps the flow quiet behind the copy: left column on landscape, upper screen on portrait.
float readable(vec2 ndc) {
  float wide = mix(0.42, 1.0, smoothstep(-0.25, 0.35, ndc.x));
  float tall = mix(0.85, 0.3, smoothstep(-0.62, -0.25, ndc.y));
  return mix(wide, tall, portrait());
}
`;

export const particleVertex = `
${common}
uniform float uChaos;
uniform vec2 uPointer;
uniform float uPointerForce;
uniform float uReveal;
uniform float uPixelRatio;
uniform float uExposure;
attribute vec4 aSeed;
varying vec3 vColor;
varying float vAlpha;

void main() {
  float t = fract(aSeed.x + uTime * (0.7 + 0.6 * aSeed.z));
  float h1 = fract(aSeed.x * 91.7 + aSeed.w * 13.1);
  float h2 = fract(aSeed.z * 57.3 + aSeed.x * 7.7);
  const float SPLIT = 0.56;
  float sc = coreS();
  float s;
  float n;
  float alpha;
  vec3 color;

  if (t < SPLIT) {
    // Manual work: scattered and jittery, pulled into the core.
    float u = t / SPLIT;
    float loose = 1.0 - smoothstep(0.15, 0.98, u);
    s = mix(-1.15, sc, u) + cos(uTime * 22.0 * (0.5 + h1) + h2 * 29.0) * 0.08 * uChaos * loose;
    n = ((h1 * 2.0 - 1.0) * 1.05 + sin(uTime * 30.0 * (0.4 + h2) + h1 * 31.0) * 0.17 * uChaos) * loose;
    // A weak core lets work pile up around it instead of getting through.
    n += (h2 * 2.0 - 1.0) * 0.4 * (1.0 - uCore) * smoothstep(0.2, 0.9, u) + (aSeed.w - 0.5) * 0.05;
    alpha = smoothstep(0.0, 0.1, u) * mix(0.55, 1.0, h2);
    color = mix(mix(uWine, vec3(0.45), 0.4), uCoral, (1.0 - loose) * (1.0 - loose) * uCore);
  } else {
    // Automated output: five lanes. Low order leaves them scattered and dim.
    float v = (t - SPLIT) / (1.0 - SPLIT);
    s = mix(sc, 1.2, v);
    n = laneN(aSeed.y - 2.0, v) + (aSeed.w - 0.5) * 0.028;
    n += (h1 * 2.0 - 1.0) * 0.85 * (1.0 - uOrder) * (1.0 - uOrder) * smoothstep(0.0, 0.8, v);
    float pulse = pow(fract(v * 1.5 - uTime * 6.0 + aSeed.y * 0.23), 3.0);
    alpha = mix(0.18, 0.55 + 0.45 * pulse, uOrder) * mix(0.45, 1.0, uCore) * (1.0 - smoothstep(0.82, 1.0, v));
    color = mix(uCoral, vec3(1.0), pulse * 0.25 * uOrder);
  }

  vec2 pos = toWorld(s, n);

  // Orbit inside the core while crossing it.
  float near = exp(-pow((t - SPLIT) / 0.07, 2.0));
  float angle = h2 * 6.2832 + uTime * 16.0 * (0.6 + h1);
  pos += vec2(cos(angle), sin(angle)) * coreR() * sqrt(aSeed.w) * near * (0.65 + 0.35 * uCore);
  color = mix(color, mix(uWine, uCoral, h1), near * 0.6);
  alpha = mix(alpha, 0.25 + 0.6 * uCore, near);

  vec2 away = pos - uPointer;
  pos += normalize(away + 1e-4) * 0.13 * uPointerForce * exp(-dot(away, away) / 0.04);

  gl_Position = vec4(pos.x / uAspect, pos.y, 0.0, 1.0);
  vColor = color;
  vAlpha = alpha * readable(gl_Position.xy) * clamp(uReveal * 1.7 - aSeed.x * 0.7, 0.0, 1.0);
  gl_PointSize = (1.8 + 3.0 * aSeed.w * aSeed.w * aSeed.w + near) * uExposure * uPixelRatio;
}
`;

export const particleFragment = `
varying vec3 vColor;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(vColor, vAlpha * smoothstep(1.0, 0.25, d));
  #include <colorspace_fragment>
}
`;

export const haloVertex = `
varying vec2 vNdc;

void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const haloFragment = `
${common}
uniform float uReveal;
uniform float uProgress;
varying vec2 vNdc;

float ring(float d, float radius, float width) {
  float x = (d - radius) / width;
  return exp(-x * x);
}

void main() {
  vec2 p = vNdc * vec2(uAspect, 1.0);
  vec2 rel = p - toWorld(coreS(), 0.0);
  float d = length(rel);
  float r = coreR();
  float angle = atan(rel.y, rel.x);
  float breathe = 1.0 + 0.07 * sin(uTime * 24.0);
  float focus = 1.0 - clamp(abs(uProgress - 2.0), 0.0, 1.0);

  float glow = (exp(-d * d / (r * r * 4.5)) * 0.42 + exp(-d * d / (r * r * 0.5)) * 0.55) * (0.3 + 0.7 * uCore) * breathe;
  float heart = exp(-d * d / (r * r * 0.045)) * (0.25 + 0.75 * uCore);
  float inner = ring(d, r * 1.12 * breathe, 0.0045) * (0.25 + 0.75 * smoothstep(-0.2, 0.9, sin(angle * 3.0 - uTime * 14.0)));
  float outer = ring(d, r * 1.55, 0.003) * step(0.45, fract(angle * 5.093 + uTime * 2.2)) * (0.35 + 0.4 * focus);

  // Faint guides for the five lanes, with a light pulse travelling on each.
  float s = mix(vNdc.x, -p.y, portrait());
  float n = mix(p.y, vNdc.x, portrait());
  float v = (s - coreS()) / (1.2 - coreS());
  float trail = 0.0;
  if (v > 0.0) {
    for (int i = 0; i < 5; i++) {
      float off = (n - laneN(float(i) - 2.0, v)) * mix(1.0, uAspect, portrait());
      float phase = fract(v * 1.3 - uTime * 6.0 + float(i) * 0.23);
      // Long tail, soft head: no hard cut where the phase wraps.
      float pulse = pow(phase, 5.0) * (1.0 - smoothstep(0.88, 1.0, phase));
      trail += exp(-off * off / 0.000009) * (0.22 + 1.1 * pulse) + exp(-off * off / 0.0003) * pulse * 0.25;
    }
    trail *= uOrder * smoothstep(0.05, 0.35, v) * (1.0 - smoothstep(0.75, 1.0, v));
  }

  float wineA = glow + outer * uCore;
  float coralA = heart + inner * uCore + trail;
  float total = wineA + coralA;
  vec3 color = (uWine * wineA + uCoral * coralA) / max(total, 0.0001);
  gl_FragColor = vec4(color, min(total, 1.0) * readable(vNdc) * uReveal);
  #include <colorspace_fragment>
}
`;

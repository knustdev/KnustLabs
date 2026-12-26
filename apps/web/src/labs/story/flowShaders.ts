// World space is NDC with x scaled by the aspect. Everything converges on the notebook screen (uScreenPos, in NDC).
// No precision: three injects it.

const common = `
uniform float uAspect;
uniform float uTime;
uniform float uCore;
uniform float uOrder;
uniform float uOpen;
uniform float uPulse;
uniform float uWide;
uniform vec2 uScreenPos;
uniform vec3 uWine;
uniform vec3 uCoral;

vec2 core() { return uScreenPos * vec2(uAspect, 1.0); }

// Keeps the flow quiet behind the copy, which is on the left of wide screens.
float readable(vec2 ndc) { return mix(1.0, mix(0.4, 1.0, smoothstep(-0.3, 0.25, ndc.x)), uWide); }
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

  // Manual work arrives from anywhere; automation gathers it into five lanes.
  float lane = aSeed.y * 1.2566 + 0.55 + (aSeed.w - 0.5) * 0.09;
  float angle = mix(h1 * 6.2832, lane, uOrder * (0.4 + 0.6 * step(0.25, h2)));
  float reach = length(vec2(uAspect, 1.0)) + 0.5;
  float r = mix(reach, 0.12, t * t * (3.0 - 2.0 * t) * 0.45 + t * 0.55);
  angle += (1.0 - r / reach) * 0.9;
  angle += sin(uTime * 26.0 * (0.4 + h2) + h1 * 31.0) * 0.09 * uChaos * (1.0 - t);
  vec2 pos = core() + vec2(cos(angle), sin(angle)) * r;

  vec2 away = pos - uPointer;
  pos += normalize(away + 1e-4) * 0.13 * uPointerForce * exp(-dot(away, away) / 0.04);

  float pulse = pow(fract(t * 2.0 - uTime * 5.0 + aSeed.y * 0.23), 3.0);
  gl_Position = vec4(pos.x / uAspect, pos.y, 0.0, 1.0);
  vColor = mix(mix(uWine, vec3(0.45), 0.3 * (1.0 - t)), uCoral, t * t * uCore);
  vColor = mix(vColor, vec3(1.0), pulse * 0.2 * uOrder);
  vAlpha = smoothstep(0.0, 0.15, t) * mix(0.35, 0.9, pulse) * (0.45 + 0.55 * uOpen + 0.3 * uPulse)
    * readable(gl_Position.xy) * clamp(uReveal * 1.7 - aSeed.x * 0.7, 0.0, 1.0);
  gl_PointSize = (1.6 + 3.0 * aSeed.w * aSeed.w * aSeed.w) * uExposure * uPixelRatio;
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
  vec2 rel = vNdc * vec2(uAspect, 1.0) - core();
  float d = length(rel);
  float angle = atan(rel.y, rel.x);
  float size = min(uAspect, 1.0);
  float focus = 1.0 - clamp(abs(uProgress - 2.0), 0.0, 1.0);

  // Light spilling from behind the screen, stronger as the lid opens.
  float glow = exp(-d * d / (size * size * 0.9)) * (0.18 + 0.4 * uOpen) * (0.6 + 0.4 * uCore);
  // One wave for each finished task.
  float wave = ring(d, size * (0.55 + 0.75 * (1.0 - uPulse)), 0.012 + 0.03 * (1.0 - uPulse)) * uPulse;
  float orbit = ring(d, size * 1.08, 0.0035) * step(0.45, fract(angle * 5.093 + uTime * 2.2)) * (0.3 + 0.4 * focus);

  // Five lanes feeding the screen, with a light travelling inwards.
  float trail = 0.0;
  for (int i = 0; i < 5; i++) {
    float lane = float(i) * 1.2566 + 0.55 + (1.0 - d / (length(vec2(uAspect, 1.0)) + 0.5)) * 0.9;
    float off = atan(sin(angle - lane), cos(angle - lane)) * d;
    float phase = fract(d * 1.1 + uTime * 6.0 + float(i) * 0.23);
    float head = pow(phase, 5.0) * (1.0 - smoothstep(0.88, 1.0, phase));
    trail += exp(-off * off / 0.00002) * (0.16 + 0.9 * head);
  }
  trail *= uOrder * uOpen * smoothstep(0.3, 0.8, d) * (1.0 - smoothstep(1.4, 2.2, d));

  float wineA = glow + orbit * uCore;
  float coralA = wave * 0.55 + trail;
  float total = wineA + coralA;
  vec3 color = (uWine * wineA + uCoral * coralA) / max(total, 0.0001);
  gl_FragColor = vec4(color, min(total, 1.0) * readable(vNdc) * uReveal);
  #include <colorspace_fragment>
}
`;

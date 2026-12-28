import { ShaderBackdrop } from '../components/ShaderBackdrop';
import './site-backdrop.css';

/** Page color, then the soft and the deepest wine tint. The darkest one still holds body text at 4.5:1. */
const COLORS = ['--lb-bg', '--lb-backdrop-soft', '--lb-backdrop-deep'] as const;

/** Slow folds of pale wine over white: the noise is warped by itself so the bands drift instead of sliding. */
const FRAGMENT = `precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = vec2(uv.x * u_res.x / u_res.y, uv.y) * 1.4;
  float t = mod(u_time, 1200.0) * 0.06;
  vec2 warp = vec2(noise(p + vec2(t, 0.0)), noise(p + vec2(5.2, t * 0.8)));
  float n = noise(p * 1.3 + warp * 1.8 - vec2(t * 0.6, t * 0.4));
  vec3 col = mix(u_c0, u_c1, smoothstep(0.3, 0.7, n));
  col = mix(col, u_c2, smoothstep(0.62, 0.95, n));
  gl_FragColor = vec4(col, 1.0);
}`;

/** The one animated background of the Labs pages: a window-sized layer, whatever the height of the page. */
export function SiteBackdrop() {
  return <ShaderBackdrop className="lb-site-backdrop" fragment={FRAGMENT} scale={0.35} colors={COLORS} />;
}

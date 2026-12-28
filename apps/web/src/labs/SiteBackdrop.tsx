import { ShaderBackdrop } from '../components/ShaderBackdrop';
import './site-backdrop.css';

/** Page color, then the soft and the deepest wine tint. The darkest one still holds body text at 4.5:1. */
const COLORS = ['--lb-bg', '--lb-backdrop-soft', '--lb-backdrop-deep'] as const;

/**
 * A waterfall of code: one 3x5 glyph per cell, and in each column a drop that lights the cells as it falls,
 * with a fading tail. Glyphs stay put; only the light moves, so nothing blinks. Sizes are canvas pixels, which
 * at half resolution are two CSS pixels: whole numbers keep the bitmaps sharp.
 */
const FRAGMENT = `precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
const vec2 CELL = vec2(10.0, 14.0);
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// Fifteen bits, three a row, top left first.
float glyph(float i) {
  if (i < 1.0) return 31599.0; // 0
  if (i < 2.0) return 11415.0; // 1
  if (i < 3.0) return 23497.0; // 4
  if (i < 4.0) return 29257.0; // 7
  if (i < 5.0) return 13715.0; // {
  if (i < 6.0) return 25814.0; // }
  if (i < 7.0) return 5393.0; // <
  if (i < 8.0) return 17492.0; // >
  if (i < 9.0) return 4772.0; // /
  if (i < 10.0) return 1044.0; // ;
  if (i < 11.0) return 3640.0; // =
  if (i < 12.0) return 5265.0; // (
  if (i < 13.0) return 17556.0; // )
  if (i < 14.0) return 13459.0; // [
  if (i < 15.0) return 25750.0; // ]
  return 2728.0; // *
}
void main() {
  gl_FragColor = vec4(u_c0, 1.0);
  vec2 px = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec2 cell = floor(px / CELL);
  // The 3x5 glyph, two canvas pixels a bit, inside the cell; the rest of the cell is gap.
  vec2 bit = floor((px - cell * CELL - 2.0) / 2.0);
  if (bit.x < 0.0 || bit.x > 2.0 || bit.y < 0.0 || bit.y > 4.0) return;

  // Each column has its own speed, phase, spacing between drops (in rows) and tail.
  float column = hash(vec2(cell.x, 1.0));
  float period = 34.0 + floor(hash(vec2(cell.x, 2.0)) * 24.0);
  float tail = 12.0 + floor(hash(vec2(cell.x, 3.0)) * 12.0);
  float loops = 70.0 + floor(column * 90.0);
  float t = mod(u_time, 3600.0);
  // Rows behind the head of the drop; whole loops an hour, so the clock wraps with no jump.
  float behind = period * fract(t * loops / 3600.0 + hash(vec2(cell.x, 4.0)) - cell.y / period);
  float light = smoothstep(0.0, 1.5, behind) * clamp(1.0 - behind / tail, 0.0, 1.0);
  if (light <= 0.0) return;

  // About one glyph in eight changes, once every six seconds.
  float seed = hash(cell);
  float epoch = seed > 0.875 ? mod(floor(t / 6.0 + seed * 8.0), 600.0) : 0.0;
  float bits = glyph(floor(hash(cell + epoch * 17.0) * 16.0));
  float place = floor(exp2(14.0 - bit.y * 3.0 - bit.x) + 0.5);
  if (mod(floor(bits / place), 2.0) < 0.5) return;

  vec3 col = mix(u_c0, u_c1, smoothstep(0.0, 0.35, light));
  gl_FragColor = vec4(mix(col, u_c2, smoothstep(0.2, 0.75, light)), 1.0);
}`;

/** The one animated background of the Labs pages: a window-sized layer, whatever the height of the page. */
export function SiteBackdrop() {
  return <ShaderBackdrop className="lb-site-backdrop" fragment={FRAGMENT} scale={0.5} maxWidth={960} colors={COLORS} />;
}

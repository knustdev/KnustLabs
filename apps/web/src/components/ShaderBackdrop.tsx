import { useEffect, useRef } from 'react';
import { webglAvailable } from '../lib/env';
import { isMotionPaused, subscribeMotion } from '../lib/motion';

/** Decorative WebGL backdrop for the Labs sections. Raw WebGL, one full-screen quad, no three. */

const MAX_PIXEL_RATIO = 1;
// A little under a thirtieth of a second, so a 60 Hz display draws every other frame despite timer jitter.
const FRAME_MS = 1000 / 30 - 2;

/** The drift is slow: thirty draws a second look the same as sixty at half the cost. */
export function frameDue(now: number, last: number): boolean {
  return now - last >= FRAME_MS;
}

/** Caps the device pixel ratio: the backdrop is soft, so retina density only costs GPU time. */
export function backdropPixelRatio(dpr: number): number {
  return Math.min(Math.max(dpr || 1, 1), MAX_PIXEL_RATIO);
}

/** Lowers the scale when the canvas would be wider than the cap, so a large screen does not cost more. */
export function canvasRatio(width: number, ratio: number, maxWidth = Infinity): number {
  return width * ratio > maxWidth ? maxWidth / width : ratio;
}

/** Animation time in seconds. Only the gap since the last drawn frame counts; `-Infinity` means the loop had stopped. */
export function advanceClock(time: number, now: number, last: number): number {
  return last === -Infinity ? time : time + (now - last) / 1000;
}

/** The loop runs only while the backdrop is on screen, the page is visible and motion is not paused. */
export function shouldAnimate({ inView, paused, hidden }: { inView: boolean; paused: boolean; hidden: boolean }): boolean {
  return inView && !paused && !hidden;
}

/** `#rgb` or `#rrggbb` (the built CSS shortens colors) as 0 to 1 components. */
export function hexToRgb(value: string): [number, number, number] {
  const hex = value.trim().slice(1);
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255) as [number, number, number];
}

const VERTEX = `attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

// Wine and coral drift over the Labs surface colour. Colours mirror --lb-wine-500, --lb-coral and --lb-surface.
const FRAGMENT = `precision mediump float;
uniform vec2 u_res;
uniform float u_time;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = vec2(uv.x * u_res.x / u_res.y, uv.y) * 1.6;
  float t = u_time * 0.05;
  float n = noise(p + vec2(t, -t * 0.7)) * 0.6 + noise(p * 2.0 - vec2(t * 0.5, t)) * 0.4;
  vec3 base = vec3(0.063, 0.047, 0.055);
  vec3 wine = vec3(0.557, 0.161, 0.278);
  vec3 coral = vec3(0.941, 0.502, 0.522);
  vec3 col = mix(base, wine, smoothstep(0.35, 0.95, n) * (1.0 - uv.y * 0.6) * 0.9);
  col = mix(col, coral, smoothstep(0.7, 1.0, n) * (1.0 - uv.y) * 0.3);
  gl_FragColor = vec4(col, 1.0);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function link(gl: WebGLRenderingContext, fragment: string): WebGLProgram | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  // Shaders can be flagged for deletion once attached; the program keeps the compiled code.
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

/** Frees the GPU context now: the browser only allows a few, and waiting for garbage collection keeps them taken. */
function release(gl: WebGLRenderingContext): void {
  gl.getExtension('WEBGL_lose_context')?.loseContext();
}

export interface ShaderBackdropProps {
  /** Host class: it sizes the layer and paints the CSS fallback. */
  className?: string;
  fragment?: string;
  /** Internal resolution as a fraction of the host's CSS size; by default the capped device ratio. */
  scale?: number;
  /** Widest the canvas may get, in pixels. */
  maxWidth?: number;
  /** CSS custom properties read from the host into the uniforms u_c0, u_c1 and so on. */
  colors?: readonly string[];
}

/**
 * Without WebGL, or when shaders fail, the element keeps its CSS gradient (.lb-backdrop) and nothing else happens.
 * Text never depends on this layer: it is aria-hidden and sits behind the content.
 */
export function ShaderBackdrop({ className = 'lb-backdrop', fragment = FRAGMENT, scale, maxWidth, colors }: ShaderBackdropProps = {}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !webglAvailable()) return;
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;
    const program = link(gl, fragment);
    if (!program) {
      release(gl);
      return;
    }

    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    const resLoc = gl.getUniformLocation(program, 'u_res');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    colors?.forEach((name, i) => {
      gl.uniform3f(gl.getUniformLocation(program, `u_c${i}`), ...hexToRgb(getComputedStyle(host).getPropertyValue(name)));
    });
    host.appendChild(canvas);

    let time = 0;
    let drawnAt = -Infinity;
    let raf = 0;
    let inView = true;
    let disposed = false;
    let io: IntersectionObserver | undefined;

    const resize = (): void => {
      const rect = host.getBoundingClientRect();
      const ratio = canvasRatio(rect.width, scale ?? backdropPixelRatio(window.devicePixelRatio), maxWidth);
      const w = Math.max(1, Math.round(rect.width * ratio));
      const h = Math.max(1, Math.round(rect.height * ratio));
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(resLoc, w, h);
    };

    const draw = (): void => {
      resize();
      gl.uniform1f(timeLoc, time);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const frame = (): void => {
      raf = 0;
      if (disposed) return;
      const now = performance.now();
      if (frameDue(now, drawnAt)) {
        time = advanceClock(time, now, drawnAt);
        drawnAt = now;
        draw();
      }
      if (running()) raf = requestAnimationFrame(frame);
    };

    const running = (): boolean => shouldAnimate({ inView, paused: isMotionPaused(), hidden: document.hidden });

    // Pausing keeps the last drawn frame on screen; resuming restarts the loop.
    const sync = (): void => {
      if (disposed) return;
      if (!running()) {
        cancelAnimationFrame(raf);
        raf = 0;
        drawnAt = -Infinity;
      } else if (!raf) {
        raf = requestAnimationFrame(frame);
      }
    };

    const onResize = (): void => {
      if (!disposed) draw();
    };

    const teardown = (): void => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      io?.disconnect();
      unsubscribe();
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onLost);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      release(gl);
      canvas.remove();
    };

    // Context loss: release everything and keep the CSS fallback visible.
    const onLost = (event: Event): void => {
      event.preventDefault();
      teardown();
    };

    const unsubscribe = subscribeMotion(sync);
    canvas.addEventListener('webglcontextlost', onLost);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('resize', onResize);
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(([entry]) => {
        inView = Boolean(entry?.isIntersecting);
        sync();
      });
      io.observe(host);
    }
    draw();
    sync();

    return teardown;
  }, [fragment, scale, maxWidth, colors]);

  return <div className={className} aria-hidden="true" ref={hostRef} />;
}

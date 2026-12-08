import { detectWebGL } from '../hologram/capabilities';

interface NavigatorExt extends Navigator {
  connection?: { saveData?: boolean };
  deviceMemory?: number;
}

let webgl: boolean | undefined;

export function webglAvailable(): boolean {
  webgl ??= detectWebGL(() => document.createElement('canvas'));
  return webgl;
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function saveDataOn(): boolean {
  return Boolean((navigator as NavigatorExt).connection?.saveData);
}

export function deviceMemoryGB(): number | undefined {
  return (navigator as NavigatorExt).deviceMemory;
}

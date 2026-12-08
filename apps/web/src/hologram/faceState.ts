export type FaceState =
  | 'INITIALIZING EXPERIENCE'
  | 'SYSTEM ONLINE'
  | 'EXPLORING SOLUTIONS'
  | 'ACCESSING PRODUCTS'
  | 'READY TO BUILD';

export interface FaceParams {
  intensity: number;
  orbitSpeed: number;
  scanSpeed: number;
  /** 0 neutral light .. 1 wine accent */
  hue: number;
}

const SECTION_STATE: Record<string, FaceState> = {
  hero: 'SYSTEM ONLINE',
  problema: 'EXPLORING SOLUTIONS',
  produto: 'EXPLORING SOLUTIONS',
  recursos: 'EXPLORING SOLUTIONS',
  demonstracao: 'EXPLORING SOLUTIONS',
  'como-funciona': 'EXPLORING SOLUTIONS',
  planos: 'ACCESSING PRODUCTS',
  seguranca: 'READY TO BUILD',
  faq: 'READY TO BUILD',
  cta: 'READY TO BUILD',
};

export function sectionToFaceState(id: string | null): FaceState {
  return (id !== null && SECTION_STATE[id]) || 'SYSTEM ONLINE';
}

const PARAMS: Record<FaceState, FaceParams> = {
  'INITIALIZING EXPERIENCE': { intensity: 0.45, orbitSpeed: 0.4, scanSpeed: 1.6, hue: 0 },
  'SYSTEM ONLINE': { intensity: 0.8, orbitSpeed: 0.6, scanSpeed: 0.8, hue: 0.1 },
  'EXPLORING SOLUTIONS': { intensity: 0.9, orbitSpeed: 1, scanSpeed: 1.1, hue: 0.3 },
  'ACCESSING PRODUCTS': { intensity: 1, orbitSpeed: 1.4, scanSpeed: 1.4, hue: 0.6 },
  'READY TO BUILD': { intensity: 1.1, orbitSpeed: 0.8, scanSpeed: 0.6, hue: 0.85 },
};

export function faceParams(state: FaceState): FaceParams {
  return { ...PARAMS[state] };
}

export function lerpParams(a: FaceParams, b: FaceParams, t: number): FaceParams {
  const k = Math.min(1, Math.max(0, t));
  const m = (x: number, y: number) => x + (y - x) * k;
  return {
    intensity: m(a.intensity, b.intensity),
    orbitSpeed: m(a.orbitSpeed, b.orbitSpeed),
    scanSpeed: m(a.scanSpeed, b.scanSpeed),
    hue: m(a.hue, b.hue),
  };
}

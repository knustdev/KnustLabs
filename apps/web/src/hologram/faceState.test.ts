import { describe, expect, it } from 'vitest';
import { NAV } from '../content/landing';
import { faceParams, lerpParams, sectionToFaceState, type FaceState } from './faceState';

describe('sectionToFaceState', () => {
  it('maps hero and null to SYSTEM ONLINE', () => {
    expect(sectionToFaceState(null)).toBe('SYSTEM ONLINE');
    expect(sectionToFaceState('hero')).toBe('SYSTEM ONLINE');
  });

  it('covers every NAV id plus cta', () => {
    for (const { id } of NAV) expect(sectionToFaceState(id)).toBeTruthy();
    expect(sectionToFaceState('cta')).toBe('READY TO BUILD');
  });

  it('maps known sections', () => {
    for (const id of ['produto', 'recursos', 'como-funciona']) expect(sectionToFaceState(id)).toBe('EXPLORING SOLUTIONS');
    expect(sectionToFaceState('planos')).toBe('ACCESSING PRODUCTS');
    for (const id of ['seguranca', 'faq', 'cta']) expect(sectionToFaceState(id)).toBe('READY TO BUILD');
  });

  it('falls back to SYSTEM ONLINE for unknown ids', () => {
    expect(sectionToFaceState('xyz')).toBe('SYSTEM ONLINE');
  });
});

describe('faceParams / lerpParams', () => {
  const states: FaceState[] = [
    'INITIALIZING EXPERIENCE', 'SYSTEM ONLINE', 'EXPLORING SOLUTIONS', 'ACCESSING PRODUCTS', 'READY TO BUILD',
  ];

  it('returns sane params for every state', () => {
    for (const s of states) {
      const p = faceParams(s);
      expect(p.intensity).toBeGreaterThan(0);
      expect(p.orbitSpeed).toBeGreaterThan(0);
      expect(p.scanSpeed).toBeGreaterThan(0);
      expect(p.hue).toBeGreaterThanOrEqual(0);
      expect(p.hue).toBeLessThanOrEqual(1);
    }
  });

  it('lerps endpoints and midpoint, clamping t', () => {
    const a = faceParams('SYSTEM ONLINE');
    const b = faceParams('READY TO BUILD');
    expect(lerpParams(a, b, 0)).toEqual(a);
    expect(lerpParams(a, b, 1)).toEqual(b);
    expect(lerpParams(a, b, 0.5).hue).toBeCloseTo((a.hue + b.hue) / 2);
    expect(lerpParams(a, b, 2)).toEqual(b);
    expect(lerpParams(a, b, -1)).toEqual(a);
  });
});

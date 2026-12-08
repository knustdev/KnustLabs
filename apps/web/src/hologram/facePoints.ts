import { MAX_PITCH, MAX_YAW } from './holoMath';
import type { Tier } from './quality';

/** Surface particles sampled from the head mesh, per quality tier. */
const SAMPLE_COUNT: Record<Tier, number> = { high: 6000, medium: 3000, low: 1200 };

export function sampleCount(tier: Tier): number {
  return SAMPLE_COUNT[tier];
}

/**
 * head.glb is the CC0 "Human Base Meshes" male realistic head (Blender Studio, Dan Ulrich), cut at the neck and baked
 * to scene units by the export script in docs/ASSETS.md: the face looks toward +z, the top of the head is +y, the
 * eye midpoint sits at (0, 0.016, 0.41). The mesh is used as exported: no runtime scaling, slimming or sculpting.
 */
/** The neck fades out between these heights so the shoulders do not spill past the hero card (chin is at ~ -0.56). */
export const NECK_FADE: readonly [number, number] = [-1.05, -0.66];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Eyeballs of the model (its sclera spheres, baked with the face), in scene units. The model has open lids, so the
 * procedural eyeball sits exactly where the skull socket is and shows through the lid opening.
 * Iris diameter ~11.7 mm on a ~24 mm eyeball: angular radius asin(5.85 / 12).
 */
const EYE_MODEL = { x: 0.1548, y: 0.016, z: 0.41, radius: 0.055 } as const;
const IRIS_ANGLE = Math.asin(5.85 / 12);

type Vec3 = [number, number, number];

/** Eyeball centres and radius in scene units; left/right are the viewer's left/right. `irisAngle` is the iris angular radius on the ball. */
export function eyeAnchors(): { left: Vec3; right: Vec3; radius: number; irisAngle: number } {
  return {
    left: [-EYE_MODEL.x, EYE_MODEL.y, EYE_MODEL.z],
    right: [EYE_MODEL.x, EYE_MODEL.y, EYE_MODEL.z],
    radius: EYE_MODEL.radius,
    irisAngle: IRIS_ANGLE,
  };
}

export const MAX_PUPIL = (20 * Math.PI) / 180;

/** Pointer in [-1,1]: head turn up to 12 deg, pupil turn up to 20 deg (radians, pitch positive looks up). */
export function clampGaze(nx: number, ny: number): { head: { yaw: number; pitch: number }; pupil: { yaw: number; pitch: number } } {
  const x = clamp(Number.isFinite(nx) ? nx : 0, -1, 1);
  const y = clamp(Number.isFinite(ny) ? ny : 0, -1, 1);
  return {
    head: { yaw: x * MAX_YAW, pitch: -y * MAX_PITCH || 0 },
    pupil: { yaw: x * MAX_PUPIL, pitch: -y * MAX_PUPIL || 0 },
  };
}

const REVEAL_EDGE = 0.18;

/**
 * Scan reveal, top to bottom. `progress` 0..1, `height01` 0 (bottom) .. 1 (top) of the point.
 * 0 hidden, 1 shown; the same formula runs in the shaders.
 */
export function revealAt(progress: number, height01: number): number {
  const fromTop = 1 - clamp(height01, 0, 1);
  return clamp((clamp(progress, 0, 1) * (1 + REVEAL_EDGE) - fromTop) / REVEAL_EDGE, 0, 1);
}

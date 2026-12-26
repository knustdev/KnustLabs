import { useSyncExternalStore } from 'react';

/**
 * Site-wide motion pause (#15). Motion runs by default, whatever the system setting says; this visitor control is
 * the only off switch. CSS reads html[data-motion="paused"], scripts subscribe here.
 */
export const MOTION_KEY = 'knust-motion';

type StorageSource = () => Pick<Storage, 'getItem' | 'setItem'>;
type Root = { dataset: Record<string, string | undefined> };

const browserStorage: StorageSource = () => window.localStorage;
const listeners = new Set<() => void>();
let paused = false;

function apply(root: Root): void {
  if (paused) root.dataset.motion = 'paused';
  else delete root.dataset.motion;
}

export const isMotionPaused = (): boolean => paused;

export function subscribeMotion(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useMotionPaused = (): boolean => useSyncExternalStore(subscribeMotion, isMotionPaused, () => false);

/** Restores the stored choice. Storage access can throw (blocked storage), so the getter runs inside try. */
export function initMotion(source: StorageSource = browserStorage, root: Root = document.documentElement): void {
  try {
    paused = source().getItem(MOTION_KEY) === 'paused';
  } catch {
    paused = false;
  }
  apply(root);
}

export function setMotionPaused(next: boolean, source: StorageSource = browserStorage, root: Root = document.documentElement): void {
  paused = next;
  apply(root);
  try {
    source().setItem(MOTION_KEY, next ? 'paused' : 'running');
  } catch {
    // Storage unavailable: the choice lasts for this page load only.
  }
  listeners.forEach((listener) => listener());
}

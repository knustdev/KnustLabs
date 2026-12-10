import type { FaceState } from '../hologram/faceState';

export type StageStatus = 'pending' | 'running' | 'fallback';

let state: FaceState = 'SYSTEM ONLINE';
let introActive = false;
let status: StageStatus = 'pending';
const stateListeners = new Set<() => void>();
const statusListeners = new Set<() => void>();

const emit = (set: Set<() => void>): void => set.forEach((l) => l());

export function getFaceState(): FaceState {
  return state;
}

/** Ignored while the intro owns the state. */
export function setFaceState(next: FaceState): void {
  if (introActive || next === state) return;
  state = next;
  emit(stateListeners);
}

export function isIntroActive(): boolean {
  return introActive;
}

export function startIntro(): void {
  introActive = true;
  state = 'INITIALIZING EXPERIENCE';
  emit(stateListeners);
}

export function endIntro(next: FaceState): void {
  if (!introActive) return;
  introActive = false;
  state = next;
  emit(stateListeners);
}

export function subscribeFaceState(listener: () => void): () => void {
  stateListeners.add(listener);
  return () => {
    stateListeners.delete(listener);
  };
}

export function getStageStatus(): StageStatus {
  return status;
}

export function setStageStatus(next: StageStatus): void {
  if (next === status) return;
  status = next;
  emit(statusListeners);
}

export function subscribeStageStatus(listener: () => void): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}

/** Test helper: back to the initial state. */
export function resetFaceStateStore(): void {
  state = 'SYSTEM ONLINE';
  introActive = false;
  status = 'pending';
  stateListeners.clear();
  statusListeners.clear();
}

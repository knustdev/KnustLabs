import { useEffect } from 'react';
import { getActiveSection, subscribeActiveSection } from '../lib/activeSection';
import { setFaceState } from '../lib/faceStateStore';
import { sectionToFaceState } from '../hologram/faceState';

/** Mirrors the active section into the face state store (HUD and 3D both read it). */
export function useFaceStateSync(): void {
  useEffect(() => {
    const sync = (): void => setFaceState(sectionToFaceState(getActiveSection()));
    sync();
    return subscribeActiveSection(sync);
  }, []);
}

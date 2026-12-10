// Store global da seção ativa. Escrito pelo hook useActiveSection; lido pelo rosto 3D via getActiveSection/subscribeActiveSection.
let active: string | null = null;
const listeners = new Set<() => void>();

export function getActiveSection(): string | null {
  return active;
}

export function setActiveSection(id: string | null): void {
  if (id === active) return;
  active = id;
  listeners.forEach((l) => l());
}

export function subscribeActiveSection(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

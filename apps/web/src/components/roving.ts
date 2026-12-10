/** Keyboard target for a roving group (tabs, accordion triggers). Returns null when the key is not handled. */
export function rovingTarget(key: string, current: number, count: number, horizontal: boolean): number | null {
  if (count <= 0) return null;
  const next = horizontal ? 'ArrowRight' : 'ArrowDown';
  const prev = horizontal ? 'ArrowLeft' : 'ArrowUp';
  if (key === next) return (current + 1) % count;
  if (key === prev) return (current - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}

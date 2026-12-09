import { useCallback, useState } from 'react';

/** Reads a string list from localStorage; [] on missing, malformed or blocked storage. */
export function readStoredList(key: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function writeStoredList(key: string, list: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Storage blocked: progress lasts only for this visit.
  }
}

export function useStoredList(key: string): [string[], (next: string[]) => void] {
  const [list, setList] = useState<string[]>(() => readStoredList(key));
  const update = useCallback(
    (next: string[]) => {
      setList(next);
      writeStoredList(key, next);
    },
    [key],
  );
  return [list, update];
}

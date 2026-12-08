export interface SectionEntry {
  id: string;
  ratio: number;
  top: number;
}

/** Fraction of the page scrolled, clamped to 0..1. No scrollable range means 0. */
export function scrollProgress(scrollY: number, maxScroll: number): number {
  if (maxScroll <= 0) return 0;
  return Math.min(1, Math.max(0, scrollY / maxScroll));
}

/** Id of the most visible section. Ties go to the smallest top. Empty input keeps current. */
export function pickActiveSection(entries: SectionEntry[], current: string | null): string | null {
  let best: SectionEntry | undefined;
  for (const e of entries) {
    if (!best || e.ratio > best.ratio || (e.ratio === best.ratio && e.top < best.top)) best = e;
  }
  return best ? best.id : current;
}

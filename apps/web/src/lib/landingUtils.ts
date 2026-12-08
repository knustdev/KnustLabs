/** Utilitários puros da landing (testáveis sem DOM). */

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - (1 - x) ** 3;
}

/** Valor inteiro do contador após `elapsed` ms de uma animação de `duration` ms. */
export function countAt(target: number, elapsed: number, duration: number): number {
  if (duration <= 0) return target;
  return Math.round(target * easeOutCubic(elapsed / duration));
}

/** Índice do último passo aceso (-1 se nenhum). Passos acendem em ordem: um buraco não conta. */
export function highestLit(flags: readonly boolean[]): number {
  let last = -1;
  flags.forEach((lit, i) => {
    if (lit) last = i;
  });
  return last;
}

/** Próximo índice de um tablist/radiogroup com roving tabindex; null se a tecla não navega. */
export function nextTabIndex(key: string, current: number, count: number): number | null {
  if (count <= 0) return null;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (current + 1) % count;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

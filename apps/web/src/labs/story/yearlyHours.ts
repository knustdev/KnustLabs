/** Weekly hours typed by the visitor, times 52 weeks. Null when empty, not a plain number, or outside (0, 168]. */
export function yearlyHours(raw: string): number | null {
  const text = raw.trim();
  if (!/^\d+([.,]\d+)?$/.test(text)) return null;
  const hours = Number(text.replace(',', '.'));
  return hours > 0 && hours <= 168 ? hours * 52 : null;
}

export type Theme = 'light' | 'dark';

export const DEFAULT_THEME: Theme = 'dark';

export function resolveTheme(saved: string | null): Theme {
  return saved === 'light' || saved === 'dark' ? saved : DEFAULT_THEME;
}

export function initialTheme(): Theme {
  return resolveTheme(localStorage.getItem('theme'));
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('theme', theme);
}

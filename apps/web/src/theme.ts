export type Theme = 'light' | 'dark';

export const DEFAULT_THEME: Theme = 'light';

const KEY = 'theme';

export type ThemeStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function resolveTheme(saved: string | null): Theme {
  return saved === 'light' || saved === 'dark' ? saved : DEFAULT_THEME;
}

/** Storage may throw (blocked cookies, private mode): fall back to the default theme. */
export function readTheme(storage: ThemeStorage): Theme {
  try {
    return resolveTheme(storage.getItem(KEY));
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveTheme(storage: ThemeStorage, theme: Theme): void {
  try {
    storage.setItem(KEY, theme);
  } catch {
    // Storage unavailable: the choice just does not persist.
  }
}

export function initialTheme(): Theme {
  try {
    return readTheme(localStorage);
  } catch {
    return DEFAULT_THEME;
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    saveTheme(localStorage, theme);
  } catch {
    // Accessing localStorage itself can throw (SecurityError).
  }
}

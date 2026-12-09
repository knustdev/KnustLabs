export const COLLAPSE_KEY = 'knust.portal.collapsed';

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Le o estado recolhido da sidebar. Storage indisponivel (SSR, modo privado) => expandida. */
export function readCollapsed(store?: Store): boolean {
  try {
    return (store ?? window.localStorage).getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeCollapsed(value: boolean, store?: Store): void {
  try {
    (store ?? window.localStorage).setItem(COLLAPSE_KEY, value ? '1' : '0');
  } catch {
    /* preferencia nao persistida: ignora */
  }
}

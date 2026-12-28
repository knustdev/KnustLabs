/** Cookie/storage choice. Essential storage (login session) does not depend on it. */
export type Consent = 'accepted' | 'rejected';

export const CONSENT_KEY = 'knust-cookie-consent';
export const OPEN_PREFERENCES_EVENT = 'knust:cookie-preferences';

type StorageSource = () => Pick<Storage, 'getItem' | 'setItem'>;

const browserStorage: StorageSource = () => window.localStorage;

// Keeps the choice for this visit when storage is blocked.
let memory: Consent | null = null;

export function readConsent(storage: StorageSource = browserStorage): Consent | null {
  try {
    const value = storage().getItem(CONSENT_KEY);
    return value === 'accepted' || value === 'rejected' ? value : memory;
  } catch {
    return memory;
  }
}

export function saveConsent(value: Consent, storage: StorageSource = browserStorage): void {
  memory = value;
  try {
    storage().setItem(CONSENT_KEY, value);
  } catch {
    // Blocked storage: the choice lasts until the page is closed.
  }
}

/** The single question any optional cookie, script or tracker must ask before running. Default: no. */
export function optionalCookiesAllowed(storage: StorageSource = browserStorage): boolean {
  return readConsent(storage) === 'accepted';
}

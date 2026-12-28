/** Cookie/storage choice. Essential storage (login session) does not depend on it. */
export type Consent = 'accepted' | 'rejected';

// Bump the version when optional items are added: the old answer does not cover them.
export const CONSENT_KEY = 'knust-cookie-consent-v1';
export const OPEN_PREFERENCES_EVENT = 'knust:cookie-preferences';

type StorageSource = () => Pick<Storage, 'getItem' | 'setItem'>;

const browserStorage: StorageSource = () => window.localStorage;

// A choice that could not be written: it beats whatever old value storage still holds.
let unsaved: Consent | null = null;

export function readConsent(storage: StorageSource = browserStorage): Consent | null {
  if (unsaved) return unsaved;
  try {
    const value = storage().getItem(CONSENT_KEY);
    return value === 'accepted' || value === 'rejected' ? value : null;
  } catch {
    return null;
  }
}

export function saveConsent(value: Consent, storage: StorageSource = browserStorage): void {
  try {
    storage().setItem(CONSENT_KEY, value);
    unsaved = null;
  } catch {
    // Blocked or full storage: the choice lasts until the page is closed.
    unsaved = value;
  }
}

/** The single question any optional cookie, script or tracker must ask before running. Default: no. */
export function optionalCookiesAllowed(storage: StorageSource = browserStorage): boolean {
  return readConsent(storage) === 'accepted';
}

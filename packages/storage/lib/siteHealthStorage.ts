import { createStorage, StorageType } from './base';

export interface SiteHealthEntry {
  /** 'ok' logged-in · 'invalid' previously active session expired · 'unused' never used/signed-in · 'unknown' check failed. */
  state?: 'ok' | 'invalid' | 'unknown' | 'unused';
  checkedAt?: number;
  /** Why the state is what it is: server message, missing login keys, UA mismatch hint. */
  message?: string;
  userName?: string;
  /** The local snapshot lacks the profile's required login cookies. */
  loginKeysMissing?: boolean;
}

export type SiteHealthMap = Record<string, SiteHealthEntry>;

const storage = createStorage<SiteHealthMap>(
  'cookiesync-site-health',
  {},
  {
    storageType: StorageType.Local,
    liveUpdate: true,
  },
);

export const siteHealthStorage = {
  ...storage,
  updateDomain: (domain: string, value: Partial<SiteHealthEntry>) =>
    storage.set(current => ({ ...current, [domain]: { ...current[domain], ...value } })),
};

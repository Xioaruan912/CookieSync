import { createStorage, StorageType } from './base';

export interface IUpdateStatus {
  /** 'idle' nothing to do · 'available' a newer release exists · 'downloading' · 'ready' saved in Downloads · 'error' last action failed. */
  state?: 'idle' | 'available' | 'downloading' | 'ready' | 'error';
  latestVersion?: string;
  latestBuild?: number;
  checkedAt?: number;
  zipUrl?: string;
  shaUrl?: string;
  /** Expected SHA-256 of the installation ZIP, from SHA256SUMS.txt. */
  sha256?: string;
  downloadedAt?: number;
  downloadName?: string;
  downloadId?: number;
  error?: string;
  /** Version waiting to display the one-time post-update "What's New" modal. */
  pendingWhatsNewVersion?: string;
  /** Previous version before the update, for displaying "vA → vB". */
  pendingWhatsNewFrom?: string;
  /** Last version whose post-update "What's New" modal has already been shown. */
  seenWhatsNewVersion?: string;
  /** True once right after a fresh install until the user dismisses the 3-step Welcome guide. */
  pendingWelcome?: boolean;
  /** Prevents the first-install Welcome guide from ever reappearing. */
  seenWelcome?: boolean;
}

const storage = createStorage<IUpdateStatus>(
  'cookiesync-update-status',
  {},
  {
    storageType: StorageType.Local,
    liveUpdate: true,
  },
);

export const updateStatusStorage = {
  ...storage,
  update: (value: Partial<IUpdateStatus>) => storage.set(current => ({ ...current, ...value })),
};

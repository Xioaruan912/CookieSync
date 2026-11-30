import { RuntimeMessageType } from '@sync-your-cookie/shared';
import { isUpdateForInstalledRelease } from '@sync-your-cookie/shared/lib/update';
import { updateStatusStorage } from '@sync-your-cookie/storage/lib/updateStatusStorage';
import { registerExtensionHandler } from './router';

const alarmName = 'cookiesync-update-check';
const alarmPeriodMinutes = 720;

/**
 * Chrome Web Store update check:
 * Strictly follows Chrome's native `requestUpdateCheck()` / `onUpdateAvailable`
 * pipeline so users only see updates that are actually live on the Web Store
 * (never reports GitHub tags before store review publishes them).
 */
async function requestChromeStoreCheck(): Promise<'update_available' | 'no_update' | 'throttled' | 'unsupported'> {
  if (typeof chrome.runtime?.requestUpdateCheck !== 'function') return 'unsupported';
  return new Promise(resolve => {
    try {
      chrome.runtime.requestUpdateCheck((status, details) => {
        if (chrome.runtime.lastError) {
          resolve('unsupported');
          return;
        }
        if (status === 'update_available' && details?.version && isUpdateForInstalledRelease(details.version)) {
          void updateStatusStorage
            .update({
              state: 'available',
              latestVersion: details.version,
              checkedAt: Date.now(),
              error: '',
            })
            .catch(() => {});
          resolve('update_available');
          return;
        }
        resolve(status === 'throttled' ? 'throttled' : 'no_update');
      });
    } catch {
      resolve('unsupported');
    }
  });
}

export async function runUpdateCheck(): Promise<void> {
  const storeStatus = await requestChromeStoreCheck();
  if (storeStatus === 'update_available') return;
  const current = chrome.runtime.getManifest().version;
  const existing = await updateStatusStorage.get();
  if (storeStatus === 'throttled') {
    await updateStatusStorage.update({ checkedAt: Date.now(), error: '' }).catch(() => {});
    return;
  }
  // Keep a staged `ready` update from `onUpdateAvailable`; otherwise clear any stale offer.
  if (existing.state === 'ready' && isUpdateForInstalledRelease(existing.latestVersion)) {
    await updateStatusStorage.update({ checkedAt: Date.now(), error: '' }).catch(() => {});
    return;
  }
  await updateStatusStorage
    .update({
      state: 'idle',
      latestVersion: current,
      checkedAt: Date.now(),
      error: '',
    })
    .catch(() => {});
}

export function initUpdateChecks() {
  chrome.runtime.onUpdateAvailable?.addListener(details => {
    if (!details?.version) return;
    void updateStatusStorage
      .update({
        state: 'ready',
        latestVersion: details.version,
        checkedAt: Date.now(),
        error: '',
      })
      .catch(() => {});
  });

  chrome.alarms.onAlarm.addListener(alarm => {
    if (alarm.name === alarmName) void runUpdateCheck();
  });
  chrome.runtime.onStartup.addListener(() => {
    void runUpdateCheck();
  });
  chrome.runtime.onInstalled.addListener(details => {
    void runUpdateCheck();
    void (async () => {
      const current = chrome.runtime.getManifest().version;
      const status = await updateStatusStorage.get();
      if (details.reason === 'update' && details.previousVersion && details.previousVersion !== current) {
        if (status.seenWhatsNewVersion !== current) {
          await updateStatusStorage.update({
            pendingWhatsNewVersion: current,
            pendingWhatsNewFrom: details.previousVersion,
            seenWhatsNewVersion: current,
            state: 'idle',
            latestVersion: current,
            error: '',
          });
          await chrome.tabs.create({ url: chrome.runtime.getURL('options/index.html#overview') }).catch(() => {});
        }
      } else if (details.reason === 'install') {
        const shouldWelcome = !status.seenWelcome;
        await updateStatusStorage.update({
          seenWhatsNewVersion: current,
          seenWelcome: true,
          ...(shouldWelcome ? { pendingWelcome: true } : {}),
        });
        if (shouldWelcome) {
          await chrome.tabs.create({ url: chrome.runtime.getURL('options/index.html#connection') }).catch(() => {});
        }
      }
    })();
  });

  registerExtensionHandler(RuntimeMessageType.CheckUpdate, async () => {
    await runUpdateCheck();
    const status = await updateStatusStorage.get();
    return { isOk: true, msg: '版本检查完成', result: status };
  });

  // The alarm survives MV3 worker restarts; a short delay keeps startup light.
  void chrome.alarms.create(alarmName, { delayInMinutes: 5, periodInMinutes: alarmPeriodMinutes });
}

import { extractDomainAndPort } from '@sync-your-cookie/shared';
import { domainConfigStorage } from '@sync-your-cookie/storage/lib/domainConfigStorage';
import { sitePolicyStorage } from '@sync-your-cookie/storage/lib/sitePolicyStorage';
import { setTransientBadgeSuccess } from './badgeController';
import { captureAutomaticSync } from './sync/capture';
import { injectBridgeIfAllowed } from './sync/pageBridge';

const MENU_ID = 'openSidePanel';
const ADD_CURRENT_SITE_ID = 'addCurrentSiteToSync';
let clickListenerBound = false;

export const initContextMenu = () => {
  if (!chrome.contextMenus) return;
  chrome.contextMenus.remove(MENU_ID, () => {
    void chrome.runtime.lastError;
    chrome.contextMenus.create({
      id: MENU_ID,
      title: chrome.i18n?.getMessage('contextOpenSidePanel') || '打开 Cookie 同步管理',
      contexts: ['all'],
    });
  });

  chrome.contextMenus.remove(ADD_CURRENT_SITE_ID, () => {
    void chrome.runtime.lastError;
    chrome.contextMenus.create({
      id: ADD_CURRENT_SITE_ID,
      title: chrome.i18n?.getMessage('contextAddCurrentSite') || '一键加入当前网站到同步名单',
      contexts: ['page'],
    });
  });

  if (!clickListenerBound) {
    clickListenerBound = true;
    chrome.contextMenus.onClicked.addListener((info, tab) => {
      if (info.menuItemId === MENU_ID && tab?.windowId) {
        void chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
        return;
      }
      if (info.menuItemId === ADD_CURRENT_SITE_ID && tab?.url && /^https?:\/\//.test(tab.url) && !tab.incognito) {
        void (async () => {
          try {
            const [host, port] = await extractDomainAndPort(tab.url!);
            const domain = port ? `${host}:${port}` : host;
            if (!domain) return;
            await sitePolicyStorage.setRule(domain, true);
            await domainConfigStorage.updateItem(domain, {
              autoPush: true,
              autoPull: true,
              sourceUrl: tab.url,
              ...(tab.favIconUrl ? { favIconUrl: tab.favIconUrl } : {}),
            });
            setTransientBadgeSuccess(`已加入同步名单：${domain}`);
            if (typeof tab.id === 'number') {
              void injectBridgeIfAllowed(tab.id, tab.url);
            }
            void captureAutomaticSync(domain, undefined, true, true).catch(() => {});
          } catch {
            /* Ignore invalid or restricted pages. */
          }
        })();
      }
    });
  }
};

export const removeContextMenu = () => {
  if (!chrome.contextMenus) return;
  chrome.contextMenus.remove(MENU_ID, () => {
    void chrome.runtime.lastError;
  });
  chrome.contextMenus.remove(ADD_CURRENT_SITE_ID, () => {
    void chrome.runtime.lastError;
  });
};

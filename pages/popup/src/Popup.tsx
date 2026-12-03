import { useGSAP } from '@gsap/react';
import {
  canonicalSiteHost,
  extractDomainAndPort,
  isUpdateForInstalledRelease,
  matchesSiteScope,
  normalizeIgnoredCookieNames,
  RuntimeMessageType,
  siteProfileFor,
  useLocale,
  useStorageSuspense,
  useTheme,
  withErrorBoundary,
  withSuspense,
} from '@sync-your-cookie/shared';
import { accountStorage, isLegacyProvider } from '@sync-your-cookie/storage/lib/accountStorage';
import { autoSyncStatusStorage } from '@sync-your-cookie/storage/lib/autoSyncStatusStorage';
import { isSiteAllowed } from '@sync-your-cookie/storage/lib/commonSites';
import { domainConfigStorage } from '@sync-your-cookie/storage/lib/domainConfigStorage';
import { settingsStorage } from '@sync-your-cookie/storage/lib/settingsStorage';
import { siteActivityStorage } from '@sync-your-cookie/storage/lib/siteActivityStorage';
import { siteHealthStorage } from '@sync-your-cookie/storage/lib/siteHealthStorage';
import { sitePolicyStorage } from '@sync-your-cookie/storage/lib/sitePolicyStorage';
import { updateStatusStorage } from '@sync-your-cookie/storage/lib/updateStatusStorage';
import { webdavStorage } from '@sync-your-cookie/storage/lib/webdavStorage';
import { Switch, Toaster } from '@sync-your-cookie/ui';
import gsap from 'gsap';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Globe2,
  PanelRightOpen,
  RefreshCw,
  RotateCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { useDomainConfig } from './hooks/useDomainConfig';

gsap.registerPlugin(useGSAP);

const Popup = () => {
  const rootRef = useRef<HTMLElement>(null);
  const { theme } = useTheme();
  const { isEn, t, toggleLanguage } = useLocale();
  const status = useStorageSuspense(autoSyncStatusStorage);
  const settings = useStorageSuspense(settingsStorage);
  const account = useStorageSuspense(accountStorage);
  const update = useStorageSuspense(updateStatusStorage);
  const webdav = useStorageSuspense(webdavStorage);
  const policy = useSyncExternalStore(sitePolicyStorage.subscribe, sitePolicyStorage.getSnapshot);
  const health = useStorageSuspense(siteHealthStorage);
  const activity = useStorageSuspense(siteActivityStorage);
  const config = useStorageSuspense(domainConfigStorage);
  const [tab, setTab] = useState<chrome.tabs.Tab>();
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState<'push' | 'pull'>();
  const [takingOver, setTakingOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [verifyingHealth, setVerifyingHealth] = useState(false);
  const [ignoredInput, setIgnoredInput] = useState('');
  const autoVerifiedDomainRef = useRef<string>();
  const { domain, setDomain, handlePush, handlePull, pushing, pulling, domainItemStatus, domainItemConfig } =
    useDomainConfig();

  useEffect(() => {
    setIgnoredInput((domainItemConfig.ignoredCookies || []).join(', '));
  }, [domain, domainItemConfig.ignoredCookies]);

  useEffect(() => {
    void chrome.tabs
      .query({ active: true, lastFocusedWindow: true })
      .then(async ([current]) => {
        if (!current?.url || !/^https?:\/\//.test(current.url) || current.incognito) return;
        const [host, port] = await extractDomainAndPort(current.url);
        setDomain(port ? host + ':' + port : host);
        setTab(current);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [setDomain]);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.cc-hero h1', { y: 10, opacity: 0, duration: 0.28, ease: 'power3.out', clearProps: 'transform,opacity' });
    },
    { scope: rootRef },
  );

  const legacy = isLegacyProvider(account);
  const connected = !legacy && !!webdav.url;
  const listed = !!domain && !!policy && isSiteAllowed(domain, policy);
  const healthProfile = domain ? siteProfileFor(domain) : undefined;
  const healthEntry = healthProfile ? health[healthProfile.domain] : undefined;
  const verifyCurrentHealth = async (targetDomain: string, silent = false) => {
    if (verifyingHealth) return;
    setVerifyingHealth(true);
    try {
      const response = await chrome.runtime.sendMessage({
        type: RuntimeMessageType.CheckSiteHealth,
        domain: targetDomain,
      });
      if (!response?.isOk && !silent) throw new Error();
    } catch {
      if (!silent) toast.error(t('验证未完成，请稍后重试', 'Verification failed, please retry'));
    } finally {
      setVerifyingHealth(false);
    }
  };

  useEffect(() => {
    if (!healthProfile) return;
    if (autoVerifiedDomainRef.current === healthProfile.domain) return;
    autoVerifiedDomainRef.current = healthProfile.domain;
    const stale = !healthEntry?.checkedAt || Date.now() - healthEntry.checkedAt > 2 * 60 * 1000;
    if (stale) {
      void verifyCurrentHealth(healthProfile.domain, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [healthProfile?.domain]);

  const healthText = healthProfile
    ? verifyingHealth
      ? t('正在验证…', 'Verifying…')
      : healthEntry?.state === 'unused'
        ? t('未登录', 'Not signed in')
        : healthProfile.healthCheck
          ? healthEntry?.state === 'ok'
            ? healthEntry.userName
              ? t(`登录有效（${healthEntry.userName}）`, `Valid (${healthEntry.userName})`)
              : t('登录有效', 'Session Valid')
            : healthEntry?.state === 'invalid'
              ? t('登录已失效', 'Session Expired')
              : healthEntry?.state === 'unknown'
                ? t('验证未完成', 'Check Incomplete')
                : t('尚未验证', 'Not Verified')
          : healthEntry?.state === 'invalid' || healthEntry?.loginKeysMissing
            ? t('缺少登录凭证', 'Missing Cookies')
            : healthEntry?.checkedAt
              ? t('登录要素齐全', 'Cookies OK')
              : t('未检查', 'Unchecked')
    : '';
  const healthBad = healthEntry?.state === 'invalid';
  const otherExpiredDomains = Object.entries(health || {})
    .filter(([host, entry]) => host !== healthProfile?.domain && entry?.state === 'invalid')
    .map(([host]) => host);
  const background = settings.backgroundSync !== false;
  const registered = !!config.domainMap[domain];
  const autoPush = domainItemConfig.autoPush !== false;
  const autoPull = domainItemConfig.autoPull !== false;
  const sessionStorageOn = domainItemConfig.includeSessionStorage ?? settings.includeSessionStorage ?? false;
  const indexedDbOn = domainItemConfig.includeIndexedDB ?? settings.includeIndexedDB ?? false;
  const busy = !!action || pushing || pulling || !!domainItemStatus.pushing || !!domainItemStatus.pulling;
  const role = status.deviceRole || 'active';
  const isStandby = role === 'standby';

  const siteState = !listed
    ? t('未加入名单', 'Not in allowlist')
    : !connected
      ? t('等待配置网盘', 'WebDAV not set')
      : !background
        ? t('后台同步已关闭', 'Auto-sync paused')
        : !registered && settings.autoDiscoverSites === false
          ? t('等待手动登记', 'Manual sync only')
          : !autoPush && !autoPull
            ? t('此站已暂停', 'Paused')
            : !registered
              ? t('等待自动登记', 'Ready to auto-sync')
              : autoPush && autoPull
                ? t('双向无感同步', 'Two-way auto sync')
                : autoPush
                  ? t('仅自动推送', 'Auto-push only')
                  : t('仅自动拉取', 'Auto-pull only');

  const transfer = async (direction: 'push' | 'pull') => {
    if (!tab?.url || busy) return;
    setAction(direction);
    try {
      if (direction === 'push') await handlePush(domain, tab.url, tab.favIconUrl);
      else await handlePull(tab.url, domain, true);
    } finally {
      setAction(undefined);
    }
  };

  const takeoverNow = async () => {
    if (!connected || takingOver) return;
    setTakingOver(true);
    try {
      const res = await chrome.runtime.sendMessage({ type: RuntimeMessageType.TakeoverNow });
      if (!res?.isOk) throw new Error(res?.msg || '接班同步失败');
      toast.success(res.msg || '已完成双机接班同步');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '接班同步失败');
    } finally {
      setTakingOver(false);
    }
  };

  const changeSite = async (save: () => Promise<void>) => {
    setSaving(true);
    try {
      await save();
    } catch {
      toast.error('网站设置保存失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  const joinCurrentSite = async () => {
    if (!domain || saving) return;
    setSaving(true);
    try {
      await sitePolicyStorage.setRule(domain, true);
      await domainConfigStorage.updateItem(domain, {
        autoPush: true,
        autoPull: true,
        ...(tab?.url ? { sourceUrl: tab.url } : {}),
        ...(tab?.favIconUrl ? { favIconUrl: tab.favIconUrl } : {}),
      });
      toast.success(`已将 ${domain} 加入同步名单`);
    } catch {
      toast.error('加入同步名单失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  const openManager = async () => {
    try {
      if (tab?.windowId !== undefined) await chrome.sidePanel.open({ windowId: tab.windowId });
      else await chrome.tabs.create({ url: chrome.runtime.getURL('sidepanel/index.html') });
    } catch {
      await chrome.tabs.create({ url: chrome.runtime.getURL('sidepanel/index.html') });
    }
  };

  const routeActive =
    listed &&
    connected &&
    background &&
    (registered || settings.autoDiscoverSites !== false) &&
    (autoPush || autoPull);

  const siteActivityEntry = (() => {
    if (!domain) return undefined;
    const direct = activity[domain] || activity[canonicalSiteHost(domain)];
    if (direct) return direct;
    const key = Object.keys(activity).find(host => matchesSiteScope(host, domain));
    return key ? activity[key] : undefined;
  })();

  const siteLastSyncText = (() => {
    if (!domain || !listed) return '';
    const pushAt = siteActivityEntry?.lastPushAt || 0;
    const pullAt = siteActivityEntry?.lastPullAt || 0;
    const latest = Math.max(pushAt, pullAt);
    if (!latest) return t('此站尚未同步', 'Not synced yet');
    const kind = pushAt >= pullAt ? t('推送', 'pushed') : t('拉取', 'pulled');
    const diffMin = Math.max(0, Math.floor((Date.now() - latest) / 60000));
    if (diffMin < 1) return t(`刚刚已${kind}`, `Just ${kind}`);
    if (diffMin < 60) return t(`${diffMin} 分钟前已${kind}`, `${diffMin}m ago · ${kind}`);
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return t(`${diffHour} 小时前已${kind}`, `${diffHour}h ago · ${kind}`);
    const formatted = new Intl.DateTimeFormat(isEn ? 'en-US' : 'zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(latest);
    return t(`${formatted} 已${kind}`, `${formatted} · ${kind}`);
  })();

  return (
    <main ref={rootRef} className="cc-popup">
      <header className="cc-header">
        <div className="cc-brand">
          <img
            src={chrome.runtime.getURL('options/logo.png')}
            className="size-6 shrink-0 rounded-md object-contain"
            alt=""
          />
          <div>
            <strong>CookieSync</strong>
            <small>{status.localDeviceName || t('双机无感同步', 'WebDAV Session Sync')}</small>
          </div>
        </div>
        <div className="cc-header-right">
          {connected ? (
            <button
              type="button"
              className="cc-role-pill"
              data-standby={isStandby}
              disabled={takingOver}
              title={t('点击立即检查并接班同步', 'Click to take over and sync now')}
              onClick={() => void takeoverNow()}>
              <span className="cc-dot" data-state={isStandby ? 'standby' : 'live'} aria-hidden="true" />
              <span>{takingOver ? t('接班中…', 'Syncing…') : isStandby ? t('待机中', 'Standby') : t('本机当家', 'Active')}</span>
            </button>
          ) : null}
          <button
            type="button"
            className="cc-icon-btn text-[11px] font-medium"
            aria-label={t('切换到英文', 'Switch to Chinese')}
            title={t('切换中/英', 'Switch EN/ZH')}
            onClick={() => void toggleLanguage()}>
            {isEn ? '中' : 'EN'}
          </button>
          <button
            type="button"
            className="cc-icon-btn"
            aria-label={t('打开设置', 'Open settings')}
            onClick={() => void chrome.runtime.openOptionsPage()}>
            <Settings size={14} aria-hidden />
          </button>
        </div>
      </header>

      <section className="cc-hero" aria-labelledby="current-site">
        <div className="cc-hero-top">
          <span className="cc-live-tag">
            <span
              className="cc-dot"
              data-state={!connected ? 'warn' : healthBad ? 'warn' : isStandby ? 'standby' : listed ? 'live' : 'idle'}
              aria-hidden="true"
            />
            {domain ? (policy ? siteState : t('正在读取名单…', 'Loading allowlist…')) : t('当前页无需同步', 'No sync needed')}
          </span>
          <span className="cc-proto-tag">{legacy ? t('待迁移', 'Legacy') : connected ? 'WebDAV' : t('未连接', 'Offline')}</span>
        </div>

        <h1 id="current-site">{loading ? t('正在识别网站…', 'Detecting site…') : domain || t('非普通网页', 'System page')}</h1>
        {siteLastSyncText ? (
          <p className="m-0 -mt-1 text-[11.5px] text-[var(--sbo-muted)]" role="status">
            {siteLastSyncText}
          </p>
        ) : null}

        <div className="cc-bridge" data-active={routeActive} data-moving={action} aria-hidden="true">
          <span>{t('本机', 'Local')}</span>
          <div className="cc-bridge-dots">
            <span className="cc-bridge-dot" />
            <span className="cc-bridge-dot" />
            <span className="cc-bridge-dot" />
            <span className="cc-bridge-dot" />
            <span className="cc-bridge-dot" />
            <span className="cc-bridge-dot" />
            <span className="cc-bridge-dot" />
          </div>
          <span>{t('云端', 'Cloud')}</span>
        </div>
      </section>

      {domain && policy ? (
        <section className="cc-controls" aria-label={t('当前网站操作', 'Current site actions')}>
          {!listed ? (
            <div className="cc-note">
              <span className="flex min-w-0 items-center gap-1.5">
                <Globe2 size={14} className="shrink-0" aria-hidden />
                <span className="truncate">{t('此站尚未加入自动同步名单', 'Not in auto-sync allowlist')}</span>
              </span>
              <button
                type="button"
                className="cc-note-btn"
                disabled={saving}
                onClick={() => void joinCurrentSite()}>
                {saving ? t('加入中…', 'Adding…') : t('一键加入', 'Add Site')}
              </button>
            </div>
          ) : null}

          <div className="cc-actions">
            <button
              type="button"
              className="cc-pill-primary"
              aria-label={t('推送并合并 Cookie', 'Push and merge cookies')}
              disabled={busy || !connected}
              onClick={() => void transfer('push')}>
              {action === 'push' ? <RefreshCw className="animate-spin" size={14} /> : <ArrowUpFromLine size={14} />}
              {action === 'push' ? t('推送中…', 'Pushing…') : t('推送到云端', 'Push to Cloud')}
            </button>
            <button
              type="button"
              className="cc-pill-ghost"
              aria-label={t('拉取并应用 Cookie', 'Pull and apply cookies')}
              disabled={busy || !connected}
              onClick={() => void transfer('pull')}>
              {action === 'pull' ? <RefreshCw className="animate-spin" size={14} /> : <ArrowDownToLine size={14} />}
              {action === 'pull' ? t('拉取中…', 'Pulling…') : t('拉取到本机', 'Pull to Device')}
            </button>
          </div>

          {listed ? (
            <div className="cc-switches">
              <label className="cc-switch-item">
                <span>{t('自动推送', 'Auto Push')}</span>
                <Switch
                  aria-label={t('自动推送', 'Auto Push')}
                  checked={autoPush}
                  disabled={saving || busy}
                  onCheckedChange={checked =>
                    void changeSite(() => domainConfigStorage.toggleAutoPushState(domain, checked))
                  }
                />
              </label>
              <label className="cc-switch-item">
                <span>{t('自动拉取', 'Auto Pull')}</span>
                <Switch
                  aria-label={t('自动拉取', 'Auto Pull')}
                  checked={autoPull}
                  disabled={saving || busy}
                  onCheckedChange={checked =>
                    void changeSite(() => domainConfigStorage.toggleAutoPullState(domain, checked))
                  }
                />
              </label>
            </div>
          ) : null}

          {listed ? (
            <details className="cc-details">
              <summary>{t('方向与高级存储选项', 'Direction & Storage Options')}</summary>
              <div className="cc-dir-pills">
                <button
                  type="button"
                  className="cc-dir-pill"
                  disabled={saving || busy}
                  onClick={() =>
                    void changeSite(() => domainConfigStorage.updateItem(domain, { autoPush: true, autoPull: false }))
                  }>
                  {t('仅推送', 'Push Only')}
                </button>
                <button
                  type="button"
                  className="cc-dir-pill"
                  disabled={saving || busy}
                  onClick={() =>
                    void changeSite(() => domainConfigStorage.updateItem(domain, { autoPush: false, autoPull: true }))
                  }>
                  {t('仅拉取', 'Pull Only')}
                </button>
                <button
                  type="button"
                  className="cc-dir-pill"
                  disabled={saving || busy}
                  onClick={() =>
                    void changeSite(() => domainConfigStorage.updateItem(domain, { autoPush: true, autoPull: true }))
                  }>
                  {t('双向同步', 'Two-Way')}
                </button>
              </div>
              <div className="cc-sub-switches">
                <label>
                  <span>{t('同步 sessionStorage', 'Sync sessionStorage')}</span>
                  <Switch
                    aria-label={t('同步此网站的 sessionStorage', 'Sync sessionStorage for this site')}
                    checked={sessionStorageOn}
                    disabled={saving || busy}
                    onCheckedChange={checked =>
                      void changeSite(() => domainConfigStorage.updateItem(domain, { includeSessionStorage: checked }))
                    }
                  />
                </label>
                <label>
                  <span>{t('同步 IndexedDB（实验）', 'Sync IndexedDB (Beta)')}</span>
                  <Switch
                    aria-label={t('同步此网站的 IndexedDB', 'Sync IndexedDB for this site')}
                    checked={indexedDbOn}
                    disabled={saving || busy}
                    onCheckedChange={checked =>
                      void changeSite(() => domainConfigStorage.updateItem(domain, { includeIndexedDB: checked }))
                    }
                  />
                </label>
                <div className="flex flex-col gap-1 pt-1">
                  <label htmlFor="popup-ignored-cookies" className="text-[11px] text-[var(--sbo-muted)]">
                    {t('忽略同步的 Cookie（防主题/语言偏好互相覆盖）', 'Ignored cookies (keep local theme/locale)')}
                  </label>
                  <input
                    id="popup-ignored-cookies"
                    type="text"
                    value={ignoredInput}
                    disabled={saving || busy}
                    placeholder={t('忽略的 Cookie 名，逗号分隔', 'Ignored cookie names, comma-separated')}
                    onChange={event => setIgnoredInput(event.target.value)}
                    onKeyDown={event => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        (event.currentTarget as HTMLInputElement).blur();
                      }
                    }}
                    onBlur={() => {
                      const next = normalizeIgnoredCookieNames(ignoredInput);
                      const prev = domainItemConfig.ignoredCookies || [];
                      setIgnoredInput(next.join(', '));
                      if (JSON.stringify(next) === JSON.stringify(prev)) return;
                      void changeSite(() =>
                        domainConfigStorage.updateItem(domain, { ignoredCookies: next.length ? next : undefined }),
                      );
                    }}
                    className="w-full rounded-lg border border-[var(--sbo-line)] bg-transparent px-2.5 py-1 text-xs outline-none focus:border-[var(--sbo-ink)]"
                  />
                </div>
              </div>
            </details>
          ) : null}
        </section>
      ) : null}

      {!connected ? (
        <div className="py-3 border-b border-[var(--sbo-line)]">
          <button
            type="button"
            className="cc-pill-primary w-full"
            onClick={() => void chrome.tabs.create({ url: chrome.runtime.getURL('options/index.html#connection') })}>
            {legacy ? t('旧后端已移除，前往配置 WebDAV', 'Legacy backend removed — Set up WebDAV') : t('前往配置私人网盘连接', 'Connect Private WebDAV')}
          </button>
        </div>
      ) : null}

      {healthProfile ? (
        <div className="cc-link-row" data-state={healthBad ? 'warn' : healthEntry?.state}>
          <button
            type="button"
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
            onClick={() => void chrome.tabs.create({ url: chrome.runtime.getURL('options/index.html#adaptations') })}>
            {healthBad ? <ShieldAlert size={14} className="shrink-0" /> : <ShieldCheck size={14} className="shrink-0" />}
            <span className="truncate">
              {healthProfile.domain} · {healthText}
            </span>
          </button>
          <span className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--sbo-line)] px-2 py-0.5 text-[11px] hover:border-[var(--sbo-ink)] disabled:opacity-50"
              disabled={verifyingHealth}
              title={t('立即验证当前站点登录状态', 'Verify session now')}
              onClick={() => void verifyCurrentHealth(healthProfile.domain)}>
              <RefreshCw size={11} className={verifyingHealth ? 'animate-spin' : undefined} aria-hidden="true" />
              <span>{t('验证', 'Check')}</span>
            </button>
            {healthBad && (healthProfile.qrLogin || healthProfile.loginPageUrl) ? (
              <button
                type="button"
                className="font-semibold"
                onClick={() =>
                  void chrome.tabs.create({ url: chrome.runtime.getURL('options/index.html#adaptations') })
                }>
                {t('去修复 →', 'Fix →')}
              </button>
            ) : null}
          </span>
        </div>
      ) : null}

      {otherExpiredDomains.length > 0 ? (
        <button
          type="button"
          className="cc-link-row"
          data-state="warn"
          onClick={() => void chrome.tabs.create({ url: chrome.runtime.getURL('options/index.html#adaptations') })}>
          <span className="flex min-w-0 items-center gap-2">
            <ShieldAlert size={14} className="shrink-0" aria-hidden="true" />
            <span className="truncate">
              {otherExpiredDomains.length === 1
                ? t(`${otherExpiredDomains[0]} 登录已失效`, `${otherExpiredDomains[0]} session expired`)
                : t(
                    `${otherExpiredDomains[0]} 等 ${otherExpiredDomains.length} 站登录已失效`,
                    `${otherExpiredDomains[0]} +${otherExpiredDomains.length - 1} expired`,
                  )}
            </span>
          </span>
          <span className="shrink-0 font-semibold">{t('去修复 →', 'Fix →')}</span>
        </button>
      ) : null}

      {(update.state === 'available' || update.state === 'ready') &&
      isUpdateForInstalledRelease(update.latestVersion) ? (
        <button
          type="button"
          className="cc-link-row"
          data-tone="accent"
          onClick={() => {
            if (update.state === 'ready') {
              chrome.runtime.reload();
              return;
            }
            void chrome.tabs.create({ url: chrome.runtime.getURL('options/index.html#about') });
          }}>
          <span className="flex items-center gap-2">
            {update.state === 'ready' ? (
              <RotateCw size={14} aria-hidden="true" />
            ) : (
              <Sparkles size={14} aria-hidden="true" />
            )}
            <span>
              {t(`新版本 v${update.latestVersion}`, `Update v${update.latestVersion}`)}{' '}
              {update.state === 'ready' ? t('已就绪，点击应用', 'ready — click to reload') : t('可更新', 'available')}
            </span>
          </span>
          <span>{update.state === 'ready' ? t('立即重载 →', 'Reload →') : t('查看 →', 'View →')}</span>
        </button>
      ) : null}

      <footer className="cc-footer">
        <div className="min-w-0 flex-1 overflow-hidden" role="status">
          <div className="cc-footer-title">
            {status.phase === 'taking-over'
              ? t('正在自动接班同步…', 'Taking over & syncing…')
              : status.phase === 'uploading'
                ? t('正在上传改动…', 'Uploading changes…')
                : status.phase === 'comparing'
                  ? t('正在比对云端…', 'Comparing cloud…')
                  : status.phase === 'checking'
                    ? t('正在检查同步…', 'Checking sync…')
                    : status.error
                      ? t('后台同步待重试', 'Background retry pending')
                      : status.pendingCount
                        ? t(`${status.pendingCount} 个网站待上传`, `${status.pendingCount} site(s) queued`)
                        : isStandby
                          ? t('待机护航中', 'Standby guard active')
                          : t('全部同步就绪', 'All synced & ready')}
          </div>
          <div className="cc-footer-sub">
            {status.error ||
              status.note ||
              (status.lastSuccess
                ? `${t('最近上传', 'Last push')} ${new Date(status.lastSuccess).toLocaleTimeString(isEn ? 'en-US' : 'zh-CN', { hour: '2-digit', minute: '2-digit' })}`
                : status.lastCheck
                  ? `${t('最近检查', 'Last check')} ${new Date(status.lastCheck).toLocaleTimeString(isEn ? 'en-US' : 'zh-CN', { hour: '2-digit', minute: '2-digit' })}`
                  : t('尚无同步记录', 'No sync yet'))}
          </div>
        </div>
        <button type="button" className="cc-manage-btn" aria-label={t('打开同步管理', 'Open side panel')} onClick={() => void openManager()}>
          <PanelRightOpen size={13} aria-hidden />
          {t('管理', 'Manage')}
        </button>
      </footer>

      <Toaster theme={theme} closeButton visibleToasts={1} richColors position="top-center" />
    </main>
  );
};

export default withErrorBoundary(
  withSuspense(Popup, <div className="p-4">加载中…</div>),
  <div className="p-4">页面加载失败，请重新打开</div>,
);

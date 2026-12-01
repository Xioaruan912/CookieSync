import { collectSiteCookies, matchesSiteScope, RuntimeMessageType } from '@sync-your-cookie/shared';
import {
  checkProfileHealth,
  missingLoginKeys,
  siteProfileFor,
  siteProfiles,
} from '@sync-your-cookie/shared/lib/siteProfiles';
import { cookieStorage } from '@sync-your-cookie/storage/lib/cookieStorage';
import { domainConfigStorage } from '@sync-your-cookie/storage/lib/domainConfigStorage';
import { siteHealthStorage, type SiteHealthMap } from '@sync-your-cookie/storage/lib/siteHealthStorage';
import { isDeviceStandby } from './activeDevice/leaseManager';
import { registerExtensionHandler } from './router';

/**
 * Login health checks verify whether the synced session is alive:
 * - Sites with a read-only `healthCheck` endpoint (e.g. 115) call it on the active device.
 * - Sites with `loginKeys` (e.g. Quark, Alipan, Baidu Pan) inspect the live browser cookie jar.
 */
const alarmName = 'cookiesync-site-health';
const minIntervalMs = 10 * 60000;

const checking = new Map<string, Promise<void>>();

export async function checkSiteHealth(
  domain: string,
  options?: { force?: boolean; minIntervalMs?: number },
): Promise<void> {
  if (!options?.force && isDeviceStandby()) return;
  const profile = siteProfileFor(domain);
  if (!profile) return;
  if (checking.has(profile.domain)) return checking.get(profile.domain);
  const threshold = options?.minIntervalMs ?? minIntervalMs;
  if (!options?.force) {
    const entry = (await siteHealthStorage.get())[profile.domain];
    if (entry?.checkedAt && Date.now() - entry.checkedAt < threshold) return;
  }
  const run = (async () => {
    const [cookies, config, cloudMap, currentHealth] = await Promise.all([
      collectSiteCookies(`https://${profile.domain}`).catch(() => []),
      domainConfigStorage.get().catch(() => ({ domainMap: {} as Record<string, unknown> })),
      cookieStorage.get().catch(() => ({ domainCookieMap: {} as Record<string, { cookies?: unknown[] }> })),
      siteHealthStorage.get().catch(() => ({}) as SiteHealthMap),
    ]);
    const missing = missingLoginKeys(profile, cookies);
    const prevEntry = currentHealth[profile.domain];
    const inDomainMap = Object.keys(config.domainMap || {}).some(host => matchesSiteScope(profile.domain, host));
    const hasCloudCookies = Object.entries(cloudMap?.domainCookieMap || {}).some(
      ([host, data]) => matchesSiteScope(profile.domain, host) && (data?.cookies?.length || 0) > 0,
    );
    const wasActive = inDomainMap || hasCloudCookies || prevEntry?.state === 'ok';

    if (profile.healthCheck) {
      // Skip noisy network probes & red alerts for sites the user has never logged into or synced.
      if (missing.length > 0 && !wasActive) {
        await siteHealthStorage.updateDomain(profile.domain, {
          state: 'unused',
          checkedAt: Date.now(),
          loginKeysMissing: false,
          message: undefined,
          userName: undefined,
        });
        return;
      }
      const result = await checkProfileHealth(profile);
      if (result.state === 'invalid' && !wasActive) {
        await siteHealthStorage.updateDomain(profile.domain, {
          state: 'unused',
          checkedAt: Date.now(),
          loginKeysMissing: false,
          message: undefined,
          userName: undefined,
        });
        return;
      }
      await siteHealthStorage.updateDomain(profile.domain, {
        state: result.state,
        checkedAt: Date.now(),
        loginKeysMissing: missing.length > 0,
        message: result.message,
        userName: result.state === 'ok' ? result.userName : undefined,
      });
      return;
    }

    if (!profile.loginKeys.length) {
      const hasCookies = cookies.length > 0;
      if (!hasCookies && !wasActive) {
        await siteHealthStorage.updateDomain(profile.domain, {
          state: 'unused',
          checkedAt: Date.now(),
          loginKeysMissing: false,
          message: undefined,
          userName: undefined,
        });
        return;
      }
      await siteHealthStorage.updateDomain(profile.domain, {
        state: hasCookies ? 'ok' : 'invalid',
        checkedAt: Date.now(),
        loginKeysMissing: false,
        message: hasCookies
          ? `本机已检测到 ${cookies.length} 条站点 Cookie（全子域家族同步）`
          : '本机未检测到该站点 Cookie，请点击「打开登录页」完成登录',
        userName: undefined,
      });
      return;
    }

    if (missing.length > 0 && !wasActive) {
      await siteHealthStorage.updateDomain(profile.domain, {
        state: 'unused',
        checkedAt: Date.now(),
        loginKeysMissing: false,
        message: undefined,
        userName: undefined,
      });
      return;
    }

    const total = profile.loginKeys.length;
    const present = total - missing.length;
    const actionLabel = profile.qrLogin ? '扫码重新登录' : '打开登录页';
    await siteHealthStorage.updateDomain(profile.domain, {
      state: missing.length === 0 ? 'ok' : 'invalid',
      checkedAt: Date.now(),
      loginKeysMissing: missing.length > 0,
      message:
        missing.length === 0
          ? `本机核心登录凭证齐全（${present}/${total}）`
          : `本机缺少核心登录凭证（${missing.join('、')}），请点击「${actionLabel}」完成登录`,
      userName: undefined,
    });
  })()
    .catch(() => {})
    .finally(() => {
      checking.delete(profile.domain);
    });
  checking.set(profile.domain, run);
  return run;
}

export async function checkAllSiteHealth(options?: { force?: boolean; minIntervalMs?: number }): Promise<void> {
  const targets = siteProfiles.filter(
    profile => profile.healthCheck || profile.loginKeys.length || profile.loginPageUrl || profile.fastSync,
  );
  await Promise.allSettled(targets.map(profile => checkSiteHealth(profile.domain, options)));
}

async function runPeriodicChecks() {
  if (isDeviceStandby()) return;
  try {
    const config = await domainConfigStorage.get();
    const configured = new Set(Object.keys(config.domainMap));
    const targets = siteProfiles.filter(
      profile => (profile.healthCheck || profile.loginKeys.length) && configured.has(profile.domain),
    );
    await Promise.allSettled(targets.map(profile => checkSiteHealth(profile.domain)));
  } catch {
    /* Try again on the next alarm. */
  }
}

export function initSiteHealthChecks() {
  void chrome.alarms.create(alarmName, { delayInMinutes: 10, periodInMinutes: 180 });
  chrome.alarms.onAlarm.addListener(alarm => {
    if (alarm.name === alarmName) void runPeriodicChecks();
  });
  registerExtensionHandler(RuntimeMessageType.CheckSiteHealth, async message => {
    if (message.all === true || message.domain === '*') {
      await checkAllSiteHealth({
        force: message.force !== false,
        minIntervalMs: typeof message.staleMs === 'number' ? message.staleMs : undefined,
      });
      return { isOk: true, msg: '全部站点健康检查完成' };
    }
    await checkSiteHealth(String(message.domain || ''), { force: true });
    return { isOk: true, msg: '健康检查完成' };
  });
}

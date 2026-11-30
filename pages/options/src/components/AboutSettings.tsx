import { useGSAP } from '@gsap/react';
import {
  isUpdateForInstalledRelease,
  releasesPageUrl,
  RuntimeMessageType,
  useLocale,
  useStorageSuspense,
} from '@sync-your-cookie/shared';
import { autoSyncStatusStorage } from '@sync-your-cookie/storage/lib/autoSyncStatusStorage';
import { domainConfigStorage } from '@sync-your-cookie/storage/lib/domainConfigStorage';
import { settingsStorage } from '@sync-your-cookie/storage/lib/settingsStorage';
import { siteHealthStorage } from '@sync-your-cookie/storage/lib/siteHealthStorage';
import { updateStatusStorage } from '@sync-your-cookie/storage/lib/updateStatusStorage';
import { webdavStorage } from '@sync-your-cookie/storage/lib/webdavStorage';
import { Button } from '@sync-your-cookie/ui';
import gsap from 'gsap';
import { ArrowUpRight, Check, ClipboardCopy, Heart, Loader2, RefreshCw, RotateCw, ShieldCheck } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

gsap.registerPlugin(useGSAP);

export function AboutSettings() {
  const { isEn, t } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const currentVersion = chrome.runtime.getManifest().version;
  const update = useStorageSuspense(updateStatusStorage);
  const [checking, setChecking] = useState(false);
  const [copiedDiag, setCopiedDiag] = useState(false);

  const copyDiagnostics = async () => {
    try {
      const [syncStatus, settings, webdav, domains, health] = await Promise.all([
        autoSyncStatusStorage.get(),
        settingsStorage.get(),
        webdavStorage.get(),
        domainConfigStorage.get(),
        siteHealthStorage.get(),
      ]);
      const expiredSites = Object.entries(health || {})
        .filter(([, entry]) => entry?.state === 'invalid' || entry?.loginKeysMissing === true)
        .map(([domain]) => domain);
      const webdavProtocol = webdav.url?.trim().startsWith('https://')
        ? 'https'
        : webdav.url?.trim().startsWith('http://')
          ? 'http'
          : 'unconfigured';
      const lines = [
        `CookieSync Diagnostics (redacted)`,
        `- Version: v${currentVersion}`,
        `- Platform: ${navigator.platform || 'unknown'}`,
        `- WebDAV: ${webdavProtocol}${webdav.allowUnsafeWrites ? ' (gateway-compat)' : ''}`,
        `- Encryption: ${settings.encryptionEnabled ? 'AES-256-GCM' : 'off'}`,
        `- Config Channel: ${settings.configChannel || 'chrome'}`,
        `- Device Role: ${syncStatus.deviceRole || 'active'} (phase: ${syncStatus.phase || 'idle'})`,
        `- Registered Sites: ${Object.keys(domains.domainMap || {}).length}`,
        `- Pending Queue: ${syncStatus.pendingCount || 0}`,
        `- Expired Adapted Sites: ${expiredSites.length ? expiredSites.join(', ') : 'none'}`,
        `- Last Error: ${syncStatus.error || 'none'}`,
      ];
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedDiag(true);
      toast.success(t('已复制脱敏诊断摘要（不含任何密码或 Cookie）', 'Redacted diagnostics copied (zero credentials or cookies)'));
      window.setTimeout(() => setCopiedDiag(false), 2000);
    } catch {
      toast.error(t('复制诊断信息失败', 'Failed to copy diagnostics'));
    }
  };

  const hasNewer = isUpdateForInstalledRelease(update.latestVersion);
  const isReady = update.state === 'ready' && hasNewer;
  const isAvailable = update.state === 'available' && hasNewer;

  const checkUpdate = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const response = await chrome.runtime.sendMessage({ type: RuntimeMessageType.CheckUpdate });
      if (!response?.isOk) throw new Error(response?.msg || '检查更新失败');
      const latest = await updateStatusStorage.get();
      if (latest.error) {
        toast.error(latest.error);
      } else if (isUpdateForInstalledRelease(latest.latestVersion)) {
        toast.success(t(`发现新版本 v${latest.latestVersion}`, `Update available: v${latest.latestVersion}`));
      } else {
        toast.success(t('当前已是最新版本', 'You are on the latest version'));
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('检查更新失败', 'Update check failed'));
    } finally {
      setChecking(false);
    }
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.about-wordmark', {
          yPercent: 105,
          duration: 0.72,
          ease: 'power4.out',
          clearProps: 'transform',
        });
      });
    },
    { scope: stageRef },
  );

  return (
    <section ref={stageRef} className="about-stage" aria-label={t('关于', 'About')}>
      <div className="about-top-bar">
        <div className="about-wordmark-wrap">
          <h1 id="settings-title" className="about-wordmark">
            About
          </h1>
        </div>
      </div>

      <div className="about-viewport">
        <div className="about-split" role="tabpanel">
          <div className="about-left">
            <div className="about-status-line" role="status">
              <span
                className="about-status-dot"
                data-tone={isReady || isAvailable ? 'accent' : update.error ? 'warn' : 'ok'}
                aria-hidden="true"
              />
              <span>
                {isReady
                  ? t(`新版本 v${update.latestVersion} 已由商店就绪，重启即可生效`, `v${update.latestVersion} ready — reload to apply`)
                  : isAvailable
                    ? t(`发现新版本 v${update.latestVersion}（商店同步推送中）`, `New version v${update.latestVersion} available`)
                    : update.error
                      ? update.error
                      : t('当前已是最新版本 · Chrome 应用商店托管更新', 'Up to date · Managed by Chrome Web Store')}
                {update.checkedAt && !update.error
                  ? ` · ${new Date(update.checkedAt).toLocaleTimeString(isEn ? 'en-US' : 'zh-CN', { hour: '2-digit', minute: '2-digit' })}`
                  : ''}
              </span>
            </div>

            <h2 className="about-version-hero">v{currentVersion}</h2>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {isReady ? (
                <Button type="button" className="adapt-btn-primary" onClick={() => chrome.runtime.reload()}>
                  <RotateCw size={14} aria-hidden="true" />
                  {t(`立即应用 v${update.latestVersion}`, `Reload to v${update.latestVersion}`)}
                </Button>
              ) : null}
              <Button
                type="button"
                variant={isReady ? 'outline' : 'default'}
                className={isReady ? 'adapt-btn-outline' : 'adapt-btn-primary'}
                disabled={checking}
                onClick={() => void checkUpdate()}>
                {checking ? (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw size={14} aria-hidden="true" />
                )}
                {checking ? t('检查中…', 'Checking…') : t('检查更新', 'Check for Updates')}
              </Button>
              {isAvailable ? (
                <Button type="button" variant="outline" className="adapt-btn-outline" asChild>
                  <a href={releasesPageUrl} target="_blank" rel="noreferrer">
                    {t('查看更新日志', 'Release Notes')}
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </Button>
              ) : null}
              <Button type="button" variant="outline" className="adapt-btn-outline" onClick={() => void copyDiagnostics()}>
                {copiedDiag ? <Check size={14} aria-hidden="true" /> : <ClipboardCopy size={14} aria-hidden="true" />}
                {copiedDiag ? t('已复制诊断信息', 'Copied') : t('复制诊断信息', 'Copy Diagnostics')}
              </Button>
            </div>

            <p className="about-sub">
              {t(
                '专为双机交替使用、常不关机与单会话防掉线打造的私人网盘登录态同步扩展。所有数据全程保存在你自己的私人 WebDAV 云端，无第三方中转服务器。',
                'Private WebDAV browser session sync built for seamless dual-PC handover and single-session anti-kick protection. Zero third-party relay servers.',
              )}
            </p>
            <p className="about-sub">
              {t(
                '基于 jackluson/sync-your-cookie 二次开发，采用 MIT 开源许可证，完整保留原作者 Jack Lu 的版权声明。',
                'Forked from jackluson/sync-your-cookie under the MIT License with full attribution to original author Jack Lu.',
              )}
            </p>
          </div>

          <div className="about-right">
            <p className="about-kicker">LINKS &amp; PRIVACY</p>
            <a
              href="https://github.com/Xioaruan912/CookieSync"
              target="_blank"
              rel="noreferrer"
              className="about-link-row">
              <span>
                {t('项目仓库', 'Repository')}
                <span className="block about-link-sub">github.com/Xioaruan912/CookieSync</span>
              </span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <a
              href="https://github.com/Xioaruan912/CookieSync/blob/main/PRIVACY.md"
              target="_blank"
              rel="noreferrer"
              className="about-link-row">
              <span>
                {t('隐私政策说明', 'Privacy Policy')}
                <span className="block about-link-sub">
                  {t('了解数据仅在你的设备与私人 WebDAV 间直传', 'Learn how data travels strictly between your browser and WebDAV')}
                </span>
              </span>
              <ShieldCheck size={16} aria-hidden="true" />
            </a>
            <a
              href="https://github.com/Xioaruan912/CookieSync/issues"
              target="_blank"
              rel="noreferrer"
              className="about-link-row">
              <span>
                {t('问题反馈与支持', 'Issues & Support')}
                <span className="block about-link-sub">github.com/Xioaruan912/CookieSync/issues</span>
              </span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <a
              href="https://ifdian.net/a/ppeea"
              target="_blank"
              rel="noreferrer"
              className="about-link-row">
              <span>
                {t('爱发电 · 赞助支持', 'Support on Afdian')}
                <span className="block about-link-sub">
                  {t('自愿赞助，助力开源持续维护（ifdian.net/a/ppeea）', 'Voluntary open-source sponsorship (ifdian.net/a/ppeea)')}
                </span>
              </span>
              <Heart size={16} aria-hidden="true" />
            </a>
            <a
              href="https://github.com/jackluson/sync-your-cookie"
              target="_blank"
              rel="noreferrer"
              className="about-link-row">
              <span>
                {t('原项目致谢 · Jack Lu', 'Original Project · Jack Lu')}
                <span className="block about-link-sub">github.com/jackluson/sync-your-cookie</span>
              </span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <div className="about-rail">
        <p className="about-rail-note">CookieSync v{currentVersion} · Chrome Web Store Edition · MIT License</p>
      </div>
    </section>
  );
}

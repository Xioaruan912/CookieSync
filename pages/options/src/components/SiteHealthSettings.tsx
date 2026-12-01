import { useGSAP } from '@gsap/react';
import {
  completeQrLogin,
  pollQrStatus,
  requestQrToken,
  siteProfiles,
  useLocale,
  useStorageSuspense,
  type SiteProfile,
} from '@sync-your-cookie/shared';
import { settingsStorage } from '@sync-your-cookie/storage/lib/settingsStorage';
import { siteHealthStorage, type SiteHealthEntry } from '@sync-your-cookie/storage/lib/siteHealthStorage';
import { Button, Label, Switch } from '@sync-your-cookie/ui';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight, ExternalLink, Loader2, QrCode, RefreshCw } from 'lucide-react';
import QRCode from 'qrcode';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

gsap.registerPlugin(useGSAP);

type QrStage =
  | { stage: 'idle' }
  | { stage: 'loading' }
  | { stage: 'waiting'; dataUrl: string }
  | { stage: 'scanned'; dataUrl: string }
  | { stage: 'success' }
  | { stage: 'failed'; error: string };

const AUTO_CHECK_STALE_MS = 2 * 60 * 1000;

type DotState = 'ok' | 'invalid' | 'unknown' | 'checking' | undefined;

const resolveDotState = (profile: SiteProfile, entry?: SiteHealthEntry, isChecking?: boolean): DotState => {
  if (isChecking) return 'checking';
  if (!entry?.checkedAt || entry.state === 'unused') return undefined;
  if (profile.healthCheck) return entry.state;
  if (!profile.loginKeys.length) return entry.state;
  return entry.state === 'invalid' || entry.loginKeysMissing ? 'invalid' : 'ok';
};

const stateText = (profile: SiteProfile, isEn: boolean, entry?: SiteHealthEntry, isChecking?: boolean) => {
  if (isChecking) {
    return isEn ? 'Verifying session…' : '正在验证登录状态…';
  }
  if (entry?.state === 'unused') {
    return isEn ? 'Not Signed In' : '未登录 / 未使用';
  }
  if (!profile.healthCheck) {
    if (!profile.loginKeys.length) {
      if (entry?.state === 'ok') return isEn ? 'Local Cookies Found' : '本机已有会话 Cookie';
      if (entry?.state === 'invalid') return isEn ? 'No Local Cookies' : '本机未检测到 Cookie';
      return isEn ? 'Not Verified Yet' : '尚未验证';
    }
    if (entry?.state === 'invalid' || entry?.loginKeysMissing) return isEn ? 'Missing Core Cookies' : '缺少核心凭证';
    if (entry?.checkedAt) return isEn ? 'Local Cookies Complete' : '本机凭证齐全';
    return isEn ? 'Not Verified Yet' : '尚未验证';
  }
  return entry?.state === 'ok'
    ? isEn
      ? 'Session Valid'
      : '登录有效'
    : entry?.state === 'invalid'
      ? isEn
        ? 'Session Expired'
        : '登录已失效'
      : entry?.state === 'unknown'
        ? isEn
          ? 'Check Incomplete'
          : '验证未完成'
        : isEn
          ? 'Not Verified Yet'
          : '尚未验证';
};

export function SiteHealthSettings() {
  const { isEn, t } = useLocale();
  const rootRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const slideDir = useRef(0);
  const health = useStorageSuspense(siteHealthStorage);
  const settings = useStorageSuspense(settingsStorage);
  const [checkingDomains, setCheckingDomains] = useState<Set<string>>(() => new Set());
  const [qrProfile, setQrProfile] = useState<SiteProfile>();
  const [qrStage, setQrStage] = useState<QrStage>({ stage: 'idle' });
  const [profileIndex, setProfileIndex] = useState(0);
  const pollTimer = useRef<ReturnType<typeof setTimeout> | undefined>();
  const autoCheckedRef = useRef(false);

  const trackedProfiles = useMemo(
    () =>
      siteProfiles.filter(
        profile => profile.healthCheck || profile.qrLogin || profile.singleSession || profile.loginPageUrl,
      ),
    [],
  );
  const activeProfile = trackedProfiles[profileIndex] || trackedProfiles[0];
  const entry = activeProfile ? health[activeProfile.domain] : undefined;
  const isCheckingAny = checkingDomains.size > 0;
  const isActiveChecking = activeProfile ? checkingDomains.has(activeProfile.domain) : false;

  useEffect(
    () => () => {
      if (pollTimer.current) clearTimeout(pollTimer.current);
    },
    [],
  );

  const verifyDomains = useCallback(
    async (domains: string[], options?: { silentError?: boolean }) => {
      const targets = Array.from(new Set(domains.filter(Boolean)));
      if (!targets.length) return;
      setCheckingDomains(prev => {
        const next = new Set(prev);
        for (const domain of targets) next.add(domain);
        return next;
      });

      let hadError = false;
      await Promise.allSettled(
        targets.map(async domain => {
          try {
            const response = await chrome.runtime.sendMessage({ type: 'CookieSyncCheckSiteHealth', domain });
            if (!response?.isOk) hadError = true;
          } catch {
            hadError = true;
          } finally {
            setCheckingDomains(prev => {
              if (!prev.has(domain)) return prev;
              const next = new Set(prev);
              next.delete(domain);
              return next;
            });
          }
        }),
      );

      if (hadError && !options?.silentError) {
        toast.error(
          t(
            '验证未完成，后台任务未启动，请重新加载扩展后重试',
            'Verification failed: background worker did not respond. Reload the extension and try again.',
          ),
        );
      }
    },
    [t],
  );

  useEffect(() => {
    if (autoCheckedRef.current) return;
    autoCheckedRef.current = true;
    const now = Date.now();
    const staleDomains = trackedProfiles
      .filter(profile => {
        const current = health[profile.domain];
        return !current?.checkedAt || now - current.checkedAt > AUTO_CHECK_STALE_MS;
      })
      .map(profile => profile.domain);
    if (staleDomains.length > 0) {
      void verifyDomains(staleDomains, { silentError: true });
    }
  }, [health, trackedProfiles, verifyDomains]);

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ defaults: { ease: 'power3.out', clearProps: 'transform,opacity' } })
          .from('.adapt-display-title', { yPercent: 105, duration: 0.52 })
          .from('.adapt-slide', { y: 12, opacity: 0, duration: 0.36 }, 0.14);
      });
      return () => media.revert();
    },
    { scope: rootRef },
  );

  useGSAP(
    () => {
      const dir = slideDir.current;
      slideDir.current = 0;
      if (!dir || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.fromTo(
        '.adapt-slide',
        { x: dir * 40, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.28, ease: 'power3.out', clearProps: 'transform,opacity', overwrite: 'auto' },
      );
    },
    { scope: rootRef, dependencies: [profileIndex], revertOnUpdate: true },
  );

  const verify = (domain: string) => verifyDomains([domain]);
  const verifyAll = () => verifyDomains(trackedProfiles.map(profile => profile.domain));

  const selectProfile = useCallback(
    (nextIndex: number) => {
      if (!trackedProfiles.length) return;
      const wrapped = (nextIndex + trackedProfiles.length) % trackedProfiles.length;
      if (wrapped === profileIndex) return;
      slideDir.current = wrapped > profileIndex ? 1 : -1;
      setProfileIndex(wrapped);
    },
    [profileIndex, trackedProfiles.length],
  );

  useEffect(() => {
    const activeTab = navRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    activeTab?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [profileIndex]);

  const summary = useMemo(() => {
    let ok = 0;
    let invalid = 0;
    let unknown = 0;
    for (const profile of trackedProfiles) {
      const state = resolveDotState(profile, health[profile.domain], false);
      if (state === 'ok') ok += 1;
      else if (state === 'invalid') invalid += 1;
      else if (state === 'unknown') unknown += 1;
    }
    return { ok, invalid, unknown };
  }, [health, trackedProfiles]);

  const completedInBatch = trackedProfiles.length - checkingDomains.size;

  const applyQrCookies = async (profile: SiteProfile, cookies: Record<string, string>) => {
    for (const [name, value] of Object.entries(cookies)) {
      if (!value) continue;
      await chrome.cookies.set({
        url: `https://${profile.domain}/`,
        domain: `.${profile.domain}`,
        name,
        value,
        path: '/',
        secure: true,
        httpOnly: true,
      });
    }
  };

  const startRepair = async (profile: SiteProfile) => {
    if (!profile.qrLogin) return;
    setQrProfile(profile);
    setQrStage({ stage: 'loading' });
    if (pollTimer.current) clearTimeout(pollTimer.current);
    try {
      const token = await requestQrToken(profile);
      const payload = token.qrcode.startsWith('http') ? token.qrcode : `https://${token.qrcode}`;
      const dataUrl = await QRCode.toDataURL(payload, { width: 220, margin: 1 });
      setQrStage({ stage: 'waiting', dataUrl });
      const deadline = Date.now() + 5 * 60000;
      const poll = async () => {
        if (Date.now() > deadline) {
          setQrStage({ stage: 'failed', error: '二维码已过期，请重新生成' });
          return;
        }
        try {
          const status = await pollQrStatus(profile, token);
          if (status === 2) {
            const result = await completeQrLogin(profile, token);
            await applyQrCookies(profile, result.cookies);
            await chrome.runtime.sendMessage({ type: 'CookieSyncRunAutomaticSync' });
            setQrStage({ stage: 'success' });
            toast.success(`${profile.domain} 会话已更新，正在推送`);
          } else if (status === 1) {
            setQrStage(current =>
              current.stage === 'waiting' ? { stage: 'scanned', dataUrl: current.dataUrl } : current,
            );
            pollTimer.current = setTimeout(poll, 2000);
          } else if (status === -1) {
            setQrStage({ stage: 'failed', error: '二维码已过期，请重新生成' });
          } else if (status === -2) {
            setQrStage({ stage: 'failed', error: '已在手机上取消，可重新生成' });
          } else {
            pollTimer.current = setTimeout(poll, 2000);
          }
        } catch (error) {
          setQrStage({ stage: 'failed', error: error instanceof Error ? error.message : '扫码流程失败' });
        }
      };
      pollTimer.current = setTimeout(poll, 1500);
    } catch (error) {
      setQrStage({ stage: 'failed', error: error instanceof Error ? error.message : '扫码流程启动失败' });
    }
  };

  const closeQr = () => {
    if (pollTimer.current) clearTimeout(pollTimer.current);
    setQrProfile(undefined);
    setQrStage({ stage: 'idle' });
  };

  return (
    <div ref={rootRef} className="adapt-stage" aria-label="已适配网站">
      <header className="adapt-top-bar">
        <div className="adapt-top-row">
          <div className="adapt-title-mask">
            <h1 id="settings-title" className="adapt-display-title">
              Adaptations
            </h1>
          </div>

          <div className="adapt-top-controls">
            <div className="adapt-pager" aria-label={t('切换适配站点', 'Switch adapted site')}>
              <button
                type="button"
                className="adapt-pager-btn"
                aria-label={t('上一个站点', 'Previous site')}
                onClick={() => selectProfile(profileIndex - 1)}>
                <ChevronLeft size={14} aria-hidden="true" />
              </button>
              <span className="adapt-pager-count">
                {String(profileIndex + 1).padStart(2, '0')} / {String(trackedProfiles.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                className="adapt-pager-btn"
                aria-label={t('下一个站点', 'Next site')}
                onClick={() => selectProfile(profileIndex + 1)}>
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              className="adapt-deck-refresh"
              disabled={isCheckingAny}
              onClick={() => void verifyAll()}>
              <RefreshCw size={12} className={isCheckingAny ? 'animate-spin' : undefined} aria-hidden="true" />
              <span>
                {isCheckingAny
                  ? t(
                      `验证中 ${completedInBatch}/${trackedProfiles.length}`,
                      `Checking ${completedInBatch}/${trackedProfiles.length}`,
                    )
                  : t('全部验证', 'Verify All')}
              </span>
            </button>
          </div>
        </div>

        <nav
          ref={navRef}
          className="adapt-deck-nav"
          role="tablist"
          aria-label="已适配站点"
          onWheel={event => {
            if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && navRef.current) {
              navRef.current.scrollLeft += event.deltaY;
            }
          }}>
          {trackedProfiles.map((profile, index) => {
            const tabEntry = health[profile.domain];
            const isTabChecking = checkingDomains.has(profile.domain);
            const tabDotState = resolveDotState(profile, tabEntry, isTabChecking);
            const tabStatusLabel = stateText(profile, isEn, tabEntry, isTabChecking);
            return (
              <button
                key={profile.domain}
                type="button"
                role="tab"
                aria-selected={profileIndex === index}
                title={`${profile.domain} · ${tabStatusLabel}${tabEntry?.userName ? ` (${tabEntry.userName})` : ''}`}
                className="adapt-deck-tab"
                onClick={() => selectProfile(index)}>
                <span className="adapt-tab-dot" data-state={tabDotState} aria-hidden="true" />
                <em>{String(index + 1).padStart(2, '0')}</em>
                <span>{profile.domain}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <div className="adapt-viewport">
        {activeProfile ? (
          <section className="adapt-slide" role="tabpanel" aria-label={activeProfile.domain}>
            <div className="adapt-split">
              <div className="adapt-col-left">
                <div className="adapt-status-line" role="status">
                  <span
                    className="adapt-dot"
                    data-state={resolveDotState(activeProfile, entry, isActiveChecking)}
                    aria-hidden="true"
                  />
                  <span>
                    {stateText(activeProfile, isEn, entry, isActiveChecking)}
                    {!isActiveChecking && entry?.userName
                      ? isEn
                        ? ` (${entry.userName})`
                        : `（${entry.userName}）`
                      : ''}
                    {!isActiveChecking && entry?.checkedAt
                      ? ` · ${new Date(entry.checkedAt).toLocaleString(isEn ? 'en-US' : 'zh-CN')}`
                      : ''}
                  </span>
                </div>

                <h2 className="adapt-domain-title">{activeProfile.domain}</h2>

                <p className="adapt-desc">
                  {activeProfile.healthCheck && activeProfile.qrLogin
                    ? t(
                        '恢复后使用只读接口校验服务端登录有效性，核心登录凭证不完整时自动拦截不覆盖云端，并支持内置扫码一键修复。',
                        'Verifies live server sessions via a read-only API, blocks incomplete local overwrites, and supports built-in QR re-login.',
                      )
                    : activeProfile.healthCheck && activeProfile.singleSession
                      ? t(
                          '支持只读接口校验服务端登录有效性，核心登录凭证不完整时自动拦截不覆盖云端，待机时自动休眠后台标签页防互踢。',
                          'Verifies live server sessions via a read-only API, guards core cookies, and discards idle background tabs on standby PCs.',
                        )
                      : activeProfile.healthCheck
                        ? t(
                            '支持只读接口校验服务端登录有效性，核心登录凭证不完整时自动拦截不覆盖云端，登录变更后快速同步。',
                            'Verifies live server sessions via a read-only API, protects core cookies, and syncs login changes quickly.',
                          )
                        : activeProfile.singleSession
                          ? t(
                              '核心登录凭证不完整时自动拦截不覆盖云端，待机时自动休眠后台标签页防止双机互踢。',
                              'Blocks incomplete local cookie overwrites and discards idle background tabs on standby PCs to prevent session kicks.',
                            )
                          : activeProfile.loginKeys?.length
                            ? t(
                                '核心登录凭证不完整时自动拦截不覆盖云端，登录态变化后快速同步并支持一键跳转登录页。',
                                'Protects core login cookies from incomplete overwrites and supports quick sign-in page access.',
                              )
                            : t(
                                '支持全子域家族 Cookie 捕获与登录后 1 秒快同步，换机免去反复登录。',
                                'Captures full subdomain family cookies with 1s fast sync right after sign-in.',
                              )}
                </p>

                {activeProfile.loginKeys?.length ? (
                  <div className="adapt-keys" aria-label={t('核心登录凭证', 'Core login cookies')}>
                    {activeProfile.loginKeys.map(key => (
                      <span
                        key={key}
                        className="adapt-key-tag"
                        data-healthy={entry?.state === 'ok' && !entry.loginKeysMissing ? 'true' : undefined}>
                        {key}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="adapt-actions">
                  <Button
                    type="button"
                    className="adapt-btn-primary"
                    disabled={isActiveChecking}
                    onClick={() => void verify(activeProfile.domain)}>
                    {isActiveChecking ? (
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <RefreshCw size={14} aria-hidden="true" />
                    )}
                    {t('立即验证', 'Verify Now')}
                  </Button>

                  {activeProfile.qrLogin ? (
                    <Button
                      type="button"
                      variant="outline"
                      className="adapt-btn-outline"
                      disabled={qrProfile?.domain === activeProfile.domain && qrStage.stage !== 'failed'}
                      onClick={() => void startRepair(activeProfile)}>
                      <QrCode size={14} aria-hidden="true" />
                      {t('扫码重新登录', 'QR Re-login')}
                    </Button>
                  ) : activeProfile.loginPageUrl ? (
                    <Button
                      type="button"
                      variant="outline"
                      className="adapt-btn-outline"
                      onClick={() => void chrome.tabs.create({ url: activeProfile.loginPageUrl })}>
                      <ExternalLink size={14} aria-hidden="true" />
                      {t('打开登录页', 'Open Sign-In Page')}
                    </Button>
                  ) : null}
                </div>

                {entry?.state === 'invalid' && entry?.loginKeysMissing ? (
                  <p className="adapt-msg" data-tone="error" role="status">
                    {t(
                      '本机缺少核心登录凭证，已自动拦截不上传，避免覆盖云端健康登录态。',
                      'Core login cookies are missing locally — upload is blocked to protect your healthy cloud session.',
                    )}
                  </p>
                ) : null}

                {entry?.message ? (
                  <p
                    className="adapt-msg"
                    data-tone={entry.state === 'invalid' ? 'error' : undefined}
                    role={entry.state === 'invalid' ? 'alert' : 'status'}>
                    {entry.message}
                  </p>
                ) : null}
              </div>

              <div className="adapt-col-right">
                <p className="adapt-eyebrow">Single-Session Guard</p>

                {trackedProfiles.some(profile => profile.singleSession) ? (
                  <div className="adapt-switch-row">
                    <Label htmlFor="adaptations-idle-tabs" className="adapt-switch-copy">
                      <strong>{t('待机时休眠单会话网站', 'Discard Idle Single-Session Tabs')}</strong>
                      <span>
                        {t(
                          '离开 90 秒或另一台电脑接班时，自动休眠闲置机上的单会话网盘后台标签页防互踢；绝不关闭标签页，也不打扰正在使用的电脑。',
                          'Automatically discards background tabs of single-session drives after 90s idle or peer handover — never closes tabs.',
                        )}
                      </span>
                    </Label>
                    <Switch
                      id="adaptations-idle-tabs"
                      checked={settings.discardIdleSingleSessionTabs !== false}
                      onCheckedChange={checked => void settingsStorage.update({ discardIdleSingleSessionTabs: checked })}
                    />
                  </div>
                ) : null}

                <dl className="adapt-specs">
                  <div>
                    <dt>{t('缺凭证防降级拦截', 'Anti-Downgrade Guard')}</dt>
                    <dd>
                      {activeProfile.loginKeys?.length
                        ? t('已开启', 'Enabled')
                        : t('全子域家族同步', 'Subdomain Family Sync')}
                    </dd>
                  </div>
                  <div>
                    <dt>{t('单会话待机休眠', 'Standby Tab Discard')}</dt>
                    <dd>{activeProfile.singleSession ? t('已开启', 'Enabled') : t('无需休眠', 'Not needed')}</dd>
                  </div>
                  <div>
                    <dt>{t('健康巡检模式', 'Health Probe Mode')}</dt>
                    <dd>
                      {activeProfile.healthCheck
                        ? t('只读接口 · 待机静默', 'Read-only API · Silent on standby')
                        : activeProfile.loginKeys?.length
                          ? t('本机凭证校验 · 待机静默', 'Local Cookie Check · Silent on standby')
                          : t('本机 Cookie 检测 · 待机静默', 'Local Cookie Probe · Silent on standby')}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>
        ) : null}
      </div>

      <footer className="adapt-bottom-rail">
        <span>
          {t(
            '进入页面自动验证全部站点；服务端风控或会话撤销属目标站行为，扩展负责状态透明与防双端互踢。',
            'Auto-verifies all sites on open; server-side risk control belongs to each target site.',
          )}
        </span>
        <span className="adapt-summary" role="status">
          {isCheckingAny ? (
            t(
              `正在自动验证 (${completedInBatch}/${trackedProfiles.length})…`,
              `Auto-verifying (${completedInBatch}/${trackedProfiles.length})…`,
            )
          ) : (
            <>
              {summary.ok > 0 ? (
                <span className="adapt-summary-item" data-state="ok">
                  {t(`${summary.ok} 有效`, `${summary.ok} valid`)}
                </span>
              ) : null}
              {summary.invalid > 0 ? (
                <span className="adapt-summary-item" data-state="invalid">
                  {t(`${summary.invalid} 失效`, `${summary.invalid} expired`)}
                </span>
              ) : null}
              {summary.unknown > 0 ? (
                <span className="adapt-summary-item" data-state="unknown">
                  {t(`${summary.unknown} 未完成`, `${summary.unknown} incomplete`)}
                </span>
              ) : null}
            </>
          )}
        </span>
      </footer>

      {qrProfile ? (
        <div className="adapt-qr-overlay" role="dialog" aria-modal="true" aria-label="扫码登录">
          <div className="adapt-qr-panel">
            <h3>{qrProfile.domain} 扫码登录</h3>
            {qrStage.stage === 'loading' ? (
              <p className="adapt-qr-status">
                <Loader2 className="mr-2 h-4 w-4 animate-spin inline" aria-hidden="true" />
                正在获取二维码…
              </p>
            ) : qrStage.stage === 'waiting' || qrStage.stage === 'scanned' ? (
              <>
                <div className="adapt-qr-box">
                  <img src={qrStage.dataUrl} alt="登录二维码" width={220} height={220} />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-2 top-2 h-0.5 rounded-full bg-sky-400 shadow-[0_0_12px_#38bdf8]"
                    style={{ animation: 'qr-scan-laser 2.4s ease-in-out infinite' }}
                  />
                </div>
                <p className="adapt-qr-status">
                  {qrStage.stage === 'scanned' ? '已扫码，请在手机上确认登录' : '使用 115 手机 APP 扫码'}
                </p>
              </>
            ) : qrStage.stage === 'success' ? (
              <p className="adapt-qr-status">扫码成功，会话已更新并推送</p>
            ) : qrStage.stage === 'failed' ? (
              <p className="adapt-qr-status" role="alert">
                {qrStage.error}
              </p>
            ) : null}
            <Button
              size="sm"
              variant="outline"
              className="adapt-btn-outline"
              onClick={qrStage.stage === 'failed' ? () => void startRepair(qrProfile) : closeQr}>
              {qrStage.stage === 'failed' ? '重新生成二维码' : '关闭'}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

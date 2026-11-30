import { getReleaseNote, releasesPageUrl, useLocale, useStorageSuspense } from '@sync-your-cookie/shared';
import { updateStatusStorage } from '@sync-your-cookie/storage/lib/updateStatusStorage';
import { Button } from '@sync-your-cookie/ui';
import { ArrowUpRight, CheckCircle2, Sparkles } from 'lucide-react';
import { OverviewDialog } from './OverviewDialog';

export function WhatsNewModal() {
  const { isEn, t } = useLocale();
  const update = useStorageSuspense(updateStatusStorage);

  if (update.pendingWelcome) {
    const dismissWelcome = () => {
      void updateStatusStorage.update({ pendingWelcome: undefined, seenWelcome: true });
    };
    const steps = [
      {
        title: t('1. 选择或粘贴你的私人 WebDAV', '1. Pick a WebDAV Preset or Paste Pairing Code'),
        detail: t(
          '支持坚果云、OpenList / AList、Nextcloud；换新电脑可直接把配对口令粘进地址框一键填入。',
          'Supports Jianguoyun, OpenList / AList, and Nextcloud — or paste a pairing code straight into the URL field.',
        ),
      },
      {
        title: t('2. 保存并测通连接', '2. Save & Verify Connection'),
        detail: t(
          '点击「保存并使用 WebDAV」，扩展会自动校验读写权限与网关兼容模式。',
          'Click Save & Use WebDAV; CookieSync verifies access and auto-enables gateway compatibility when needed.',
        ),
      },
      {
        title: t('3. 正常上网，双机自动无感同步', '3. Browse Normally — Zero-Touch Sync'),
        detail: t(
          '内置 300+ 常见站点自动发现同步，所有数据仅保存在你的私人网盘，无第三方服务器。',
          'Auto-discovers 300+ popular sites and syncs directly to your own WebDAV with zero third-party servers.',
        ),
      },
    ];

    return (
      <OverviewDialog title={t('欢迎使用 CookieSync', 'Welcome to CookieSync')} onClose={dismissWelcome}>
        <div className="flex flex-col gap-3">
          <p className="m-0 text-[13px] leading-relaxed text-[var(--sbo-muted,hsl(var(--muted-foreground)))]">
            {t('30 秒完成配置，开启多端无缝登录态同步：', 'Get set up in 30 seconds for seamless multi-device session sync:')}
          </p>
          <ul className="m-0 grid max-h-[48vh] list-none gap-2 overflow-y-auto p-0 pr-0.5">
            {steps.map(step => (
              <li
                key={step.title}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--sbo-line,hsl(var(--border)))] px-3 py-2">
                <CheckCircle2
                  size={15}
                  className="mt-0.5 shrink-0 text-[var(--sbo-accent,#6f8dff)]"
                  aria-hidden="true"
                />
                <div className="grid gap-0.5">
                  <strong className="text-[13px] font-medium leading-snug text-[var(--sbo-ink,hsl(var(--foreground)))]">
                    {step.title}
                  </strong>
                  <span className="text-[12px] leading-relaxed text-[var(--sbo-muted,hsl(var(--muted-foreground)))]">
                    {step.detail}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-end border-t border-[var(--sbo-line,hsl(var(--border)))] pt-3">
            <Button type="button" size="sm" className="ov-btn-primary" data-initial-focus onClick={dismissWelcome}>
              {t('开始配置', 'Get Started')}
            </Button>
          </div>
        </div>
      </OverviewDialog>
    );
  }

  const version = update.pendingWhatsNewVersion;
  if (!version) return null;

  const note = getReleaseNote(version);
  const fromVersion = update.pendingWhatsNewFrom;

  const dismiss = () => {
    void updateStatusStorage.update({
      pendingWhatsNewVersion: undefined,
      pendingWhatsNewFrom: undefined,
      seenWhatsNewVersion: version,
    });
  };

  return (
    <OverviewDialog
      title={t(`CookieSync 已更新至 v${version}`, `Updated to CookieSync v${version}`)}
      onClose={dismiss}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sbo-muted,hsl(var(--muted-foreground)))]">
          <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--sbo-accent,#6f8dff)_14%,transparent)] px-2.5 py-0.5 font-medium text-[var(--sbo-accent,#6f8dff)]">
            <Sparkles size={12} aria-hidden="true" />
            {fromVersion ? `v${fromVersion} → v${version}` : `v${version}`}
          </span>
          <span>{isEn ? note.summaryEn : note.summaryZh}</span>
        </div>

        <ul className="m-0 grid max-h-[48vh] list-none gap-2 overflow-y-auto p-0 pr-0.5">
          {note.highlights.map(item => (
            <li
              key={item.titleEn}
              className="flex items-start gap-2.5 rounded-xl border border-[var(--sbo-line,hsl(var(--border)))] px-3 py-2">
              <CheckCircle2
                size={15}
                className="mt-0.5 shrink-0 text-[var(--sbo-ok,#16a34a)]"
                aria-hidden="true"
              />
              <div className="grid gap-0.5">
                <strong className="text-[13px] font-medium leading-snug text-[var(--sbo-ink,hsl(var(--foreground)))]">
                  {isEn ? item.titleEn : item.titleZh}
                </strong>
                <span className="text-[12px] leading-relaxed text-[var(--sbo-muted,hsl(var(--muted-foreground)))]">
                  {isEn ? item.detailEn : item.detailZh}
                </span>
              </div>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--sbo-line,hsl(var(--border)))] pt-3">
          <Button type="button" size="sm" variant="outline" className="ov-btn-outline" asChild>
            <a href={releasesPageUrl} target="_blank" rel="noreferrer">
              {t('完整日志', 'Release Notes')}
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </Button>
          <Button type="button" size="sm" className="ov-btn-primary" data-initial-focus onClick={dismiss}>
            {t('知道了', 'Got it')}
          </Button>
        </div>
      </div>
    </OverviewDialog>
  );
}

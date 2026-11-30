import { getReleaseNote, releasesPageUrl, useLocale, useStorageSuspense } from '@sync-your-cookie/shared';
import { updateStatusStorage } from '@sync-your-cookie/storage/lib/updateStatusStorage';
import { Button } from '@sync-your-cookie/ui';
import { ArrowUpRight, CheckCircle2, Sparkles } from 'lucide-react';
import { OverviewDialog } from './OverviewDialog';

export function WhatsNewModal() {
  const { isEn, t } = useLocale();
  const update = useStorageSuspense(updateStatusStorage);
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
      <div className="grid gap-3.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sbo-muted,hsl(var(--muted-foreground)))]">
          <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--sbo-accent,#6f8dff)_14%,transparent)] px-2.5 py-0.5 font-medium text-[var(--sbo-accent,#6f8dff)]">
            <Sparkles size={12} aria-hidden="true" />
            {fromVersion ? `v${fromVersion} → v${version}` : `v${version}`}
          </span>
          <span>{isEn ? note.summaryEn : note.summaryZh}</span>
        </div>

        <ul className="m-0 grid list-none gap-2.5 p-0">
          {note.highlights.map(item => (
            <li
              key={item.titleEn}
              className="flex items-start gap-2.5 rounded-xl border border-[var(--sbo-line,hsl(var(--border)))] px-3 py-2.5">
              <CheckCircle2
                size={15}
                className="mt-0.5 shrink-0 text-[var(--sbo-ok,#16a34a)]"
                aria-hidden="true"
              />
              <div className="grid gap-0.5">
                <strong className="text-[13.5px] font-medium leading-snug text-[var(--sbo-ink,hsl(var(--foreground)))]">
                  {isEn ? item.titleEn : item.titleZh}
                </strong>
                <span className="text-[12.5px] leading-relaxed text-[var(--sbo-muted,hsl(var(--muted-foreground)))]">
                  {isEn ? item.detailEn : item.detailZh}
                </span>
              </div>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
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

import { useGSAP } from '@gsap/react';
import { normalizeIgnoredCookieNames, useLocale, type OverviewRow } from '@sync-your-cookie/shared';
import { domainConfigStorage } from '@sync-your-cookie/storage/lib/domainConfigStorage';
import { Button, Switch } from '@sync-your-cookie/ui';
import gsap from 'gsap';
import { ArrowDownToLine, ArrowUpFromLine, Loader2, QrCode, Trash2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { TransferDirection } from './DeviceStatus';

gsap.registerPlugin(useGSAP);

export const siteNeedsAttention = (site: OverviewRow) =>
  site.attention.some(hint => hint !== 'paused' && hint !== 'truncated') || !!site.error || !!site.retryError;

const rulesLabel = (site: OverviewRow, isEn: boolean) => {
  if (!site.listed) return isEn ? 'Unlisted' : '名单外';
  if (site.paused) return isEn ? 'Paused' : '已暂停';
  if (site.autoPull && site.autoPush) return isEn ? 'Two-way sync' : '双向同步';
  return site.autoPush ? (isEn ? 'Auto-push only' : '仅自动推送') : isEn ? 'Auto-pull only' : '仅自动拉取';
};

export function SiteState({ site, connected }: { site: OverviewRow; connected: boolean }) {
  const { isEn } = useLocale();
  let badge = { label: rulesLabel(site, isEn), tone: 'muted' };
  if (site.listed && !site.paused) {
    if (site.uploadState === 'uploading') badge = { label: isEn ? 'Uploading' : '上传中', tone: 'uploading' };
    else if (site.uploadState === 'retry' && site.autoPush) badge = { label: isEn ? 'Retry pending' : '失败待重试', tone: 'warn' };
    else if (site.error) badge = { label: isEn ? 'Sync error' : '同步异常', tone: 'warn' };
    else if (site.health?.state === 'invalid') badge = { label: isEn ? 'Session expired' : '会话失效', tone: 'warn' };
    else if (!connected) badge = { label: isEn ? 'Waiting' : '等待连接', tone: 'muted' };
    else if (site.pending && site.autoPush) badge = { label: isEn ? 'Queued' : '排队', tone: 'pending' };
    else if (site.lastPushAt || site.lastPullAt) badge = { label: isEn ? 'Synced' : '已同步', tone: 'live' };
  }
  return (
    <span className="overview-site-state" data-tone={badge.tone}>
      <span className="overview-status-dot" data-tone={badge.tone} aria-hidden="true" />
      {badge.label}
    </span>
  );
}

const displayDate = (isEn: boolean, time?: number) =>
  time
    ? new Intl.DateTimeFormat(isEn ? 'en-US' : 'zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(
        time,
      )
    : isEn
      ? 'No record'
      : '尚无记录';

type DetailTab = 'state' | 'storage' | 'history' | 'issues';

const detailTabs: [DetailTab, string, string][] = [
  ['state', '状态', 'Status'],
  ['storage', '存储', 'Storage'],
  ['history', '记录', 'History'],
  ['issues', '异常', 'Issues'],
];

export type InspectorAction = TransferDirection | 'remove';

interface Props {
  site: OverviewRow;
  connected: boolean;
  blocked: boolean;
  working?: InspectorAction;
  animate?: boolean;
  onTransfer: (direction: TransferDirection) => Promise<void>;
  onRemove?: () => Promise<void>;
}

export function OverviewSiteDetails({ site, connected, blocked, working, animate, onTransfer, onRemove }: Props) {
  const { isEn, t } = useLocale();
  const section = useRef<HTMLDivElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const lastAction = useRef<InspectorAction>();
  const slideDir = useRef(animate ? 1 : 0);
  const [tab, setTab] = useState<DetailTab>('state');
  const [confirm, setConfirm] = useState<InspectorAction>();
  const [ignoredInput, setIgnoredInput] = useState((site.ignoredCookies || []).join(', '));

  useEffect(() => {
    setIgnoredInput((site.ignoredCookies || []).join(', '));
  }, [site.domain, site.ignoredCookies]);
  const healthProblem =
    site.health?.state === 'invalid' || site.health?.state === 'unknown'
      ? site.health.message
      : undefined;
  const issues = [site.retryError || site.error, healthProblem].filter(Boolean);
  const hasIssues = issues.length > 0;
  const skippedCount = site.truncated || 0;
  const skippedIdb = site.indexedDbSkipped || [];
  const disabled = !connected || !site.listed || blocked;

  useLayoutEffect(() => {
    if (confirm) confirmButton.current?.focus({ preventScroll: true });
    else if (lastAction.current) {
      section.current
        ?.querySelector<HTMLElement>(`[data-action="${lastAction.current}"]`)
        ?.focus({ preventScroll: true });
      lastAction.current = undefined;
    }
  }, [confirm]);

  // Smooth horizontal slide when switching detail sub-tabs
  useGSAP(
    () => {
      const dir = slideDir.current;
      slideDir.current = 0;
      if (!dir || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.fromTo(
        '.overview-inspector-body',
        { x: dir * 24, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.24,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          overwrite: 'auto',
        },
      );
    },
    { scope: section, dependencies: [tab], revertOnUpdate: true },
  );

  const complete = async () => {
    if (!confirm) return;
    if (confirm === 'remove') {
      if (blocked || !onRemove) return;
      await onRemove();
      setConfirm(undefined);
      return;
    }
    if (disabled) return;
    await onTransfer(confirm);
    setConfirm(undefined);
  };

  const commitIgnoredCookies = () => {
    const next = normalizeIgnoredCookieNames(ignoredInput);
    const prev = site.ignoredCookies || [];
    setIgnoredInput(next.join(', '));
    if (JSON.stringify(next) === JSON.stringify(prev)) return;
    void domainConfigStorage
      .updateItem(site.domain, { ignoredCookies: next.length ? next : undefined })
      .then(() => {
        toast.success(
          next.length
            ? t(`已忽略 ${next.length} 个 Cookie 字段`, `Ignoring ${next.length} cookie(s) for ${site.domain}`)
            : t('已清空 Cookie 忽略名单', `Cleared ignored cookies for ${site.domain}`),
        );
      })
      .catch(() => {
        toast.error(t('保存忽略名单失败', 'Failed to save ignored cookies'));
      });
  };

  const healthExpired = site.health?.state === 'invalid';
  const healthLabel =
    site.health?.state === 'ok' && !site.health.loginKeysMissing
      ? site.health.userName
        ? t(`有效（${site.health.userName}）`, `Valid (${site.health.userName})`)
        : t('有效', 'Valid')
      : healthExpired
        ? t('登录已失效', 'Session expired')
        : site.health?.state === 'unused'
          ? t('未登录', 'Not signed in')
          : site.health?.state === 'unknown'
            ? t('验证未完成', 'Check incomplete')
            : t('未验证', 'Unchecked');
  const rows =
    tab === 'storage'
      ? [
          ['Cookie', site.cached?.cookies ?? 0],
          [t('本地存储', 'LocalStorage'), site.cached?.localStorageItems ?? 0],
          [t('会话存储', 'SessionStorage'), site.cached?.sessionStorageItems ?? 0],
          ['IndexedDB', site.cached?.indexedDBRecords ?? 0],
          [
            t('忽略 Cookie', 'Ignored cookies'),
            <input
              key={`ignored-${site.domain}`}
              type="text"
              value={ignoredInput}
              disabled={blocked}
              aria-label={t(`${site.domain} 忽略的 Cookie`, `Ignored cookies for ${site.domain}`)}
              placeholder={t('如 theme, locale', 'e.g. theme, locale')}
              onChange={event => setIgnoredInput(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  (event.currentTarget as HTMLInputElement).blur();
                }
              }}
              onBlur={commitIgnoredCookies}
              className="w-44 max-w-full rounded-md border border-[var(--sbo-line)] bg-transparent px-2 py-0.5 text-right text-xs outline-none focus:border-[var(--sbo-ink)]"
            />,
          ],
          ...(skippedCount > 0 ? [[t('已跳过超大缓存', 'Skipped oversized items'), t(`${skippedCount} 项（不影响登录）`, `${skippedCount} items (login unaffected)`)]] : []),
          ...(skippedIdb.length > 0 ? [[t('已跳过 IDB 仓库', 'Skipped IDB stores'), skippedIdb.join(', ')]] : []),
        ]
      : tab === 'history'
        ? [
            [t('最近推送', 'Last push'), displayDate(isEn, site.lastPushAt)],
            [t('最近拉取', 'Last pull'), displayDate(isEn, site.lastPullAt)],
          ]
        : [
            [t('同步状态', 'Sync status'), <SiteState site={site} connected={connected} />],
            [t('同步方向', 'Sync mode'), rulesLabel(site, isEn)],
            ...(site.listed
              ? [
                  [
                    t('自动开关', 'Auto toggles'),
                    <span key="auto-toggles" className="inline-flex items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs">
                        <span>{t('推送', 'Push')}</span>
                        <Switch
                          className="scale-75 origin-right"
                          checked={site.autoPush}
                          aria-label={t(`${site.domain} 自动推送`, `${site.domain} auto push`)}
                          onCheckedChange={checked =>
                            void domainConfigStorage.toggleAutoPushState(site.domain, checked)
                          }
                        />
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs">
                        <span>{t('拉取', 'Pull')}</span>
                        <Switch
                          className="scale-75 origin-right"
                          checked={site.autoPull}
                          aria-label={t(`${site.domain} 自动拉取`, `${site.domain} auto pull`)}
                          onCheckedChange={checked =>
                            void domainConfigStorage.toggleAutoPullState(site.domain, checked)
                          }
                        />
                      </label>
                    </span>,
                  ],
                ]
              : []),
            [t('最近同步', 'Last sync'), displayDate(isEn, Math.max(site.lastPushAt || 0, site.lastPullAt || 0))],
            ...(site.health
              ? [
                  [
                    t('登录状态', 'Session health'),
                    <span
                      key="health"
                      className="overview-site-state"
                      data-tone={
                        site.health.state === 'ok' && !site.health.loginKeysMissing
                          ? 'live'
                          : healthExpired
                            ? 'warn'
                            : 'muted'
                      }>
                      <span
                        className="overview-status-dot"
                        data-tone={
                          site.health.state === 'ok' && !site.health.loginKeysMissing
                            ? 'live'
                            : healthExpired
                              ? 'warn'
                              : 'muted'
                        }
                        aria-hidden="true"
                      />
                      {healthLabel}
                    </span>,
                  ],
                ]
              : []),
          ];

  const visibleTabs = detailTabs.filter(([key]) => key !== 'issues' || hasIssues);

  return (
    <div ref={section} className="overview-inspector-inner">
      <div className="overview-inspector-site">
        <span className="ov-inspector-eyebrow">Inspector</span>
        <strong title={site.domain}>{site.domain}</strong>
      </div>

      <div className="overview-segment" role="group" aria-label={t('详情分组', 'Detail tabs')}>
        {visibleTabs.map(([key, label, enLabel], index) => (
          <button
            type="button"
            key={key}
            aria-pressed={tab === key}
            onClick={event => {
              const curIdx = visibleTabs.findIndex(([k]) => k === tab);
              slideDir.current = event.detail > 0 ? (index >= curIdx ? 1 : -1) : 0;
              setTab(key);
              setConfirm(undefined);
            }}>
            {isEn ? enLabel : label}
          </button>
        ))}
      </div>

      <div className="overview-inspector-body">
        {confirm ? (
          <p role="status" className="overview-confirm-text">
            {confirm === 'remove'
              ? t(
                  '将从云端同步文件及本机登记列表中移除此网站（不会退出当前浏览器的登录状态，并自动留存回滚快照）。',
                  'Removes this site from your cloud sync file and local list (keeps your current browser login intact and saves a rollback snapshot).',
                )
              : confirm === 'push'
                ? t('将当前站点的数据合并到云端。', 'Merge this site’s local session into the cloud snapshot.')
                : t('将把云端数据应用到本机，并刷新该站点已打开的页面。', 'Restore the cloud session locally and reload open tabs for this site.')}
          </p>
        ) : tab === 'issues' && hasIssues ? (
          <ul className="overview-issues">
            {issues.map((issue, index) => (
              <li key={index}>{issue}</li>
            ))}
          </ul>
        ) : (
          <dl className="overview-detail-list">
            {rows.map(([label, value]) => (
              <div key={String(label)}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="overview-inspector-actions">
        {confirm ? (
          <>
            <Button
              ref={confirmButton}
              size="sm"
              className="ov-btn-primary"
              disabled={confirm === 'remove' ? blocked : disabled}
              onClick={() => void complete()}>
              {working ? <Loader2 className="overview-spinner" size={14} aria-hidden="true" /> : null}
              {working
                ? t('处理中…', 'Working…')
                : confirm === 'remove'
                  ? t('确认移除', 'Confirm Remove')
                  : confirm === 'push'
                    ? t('确认推送', 'Confirm Push')
                    : t('确认拉取', 'Confirm Pull')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="ov-btn-outline"
              disabled={!!working}
              onClick={() => setConfirm(undefined)}>
              {t('取消', 'Cancel')}
            </Button>
          </>
        ) : (
          <>
            <Button
              size="sm"
              className="ov-btn-primary"
              disabled={disabled}
              data-action="push"
              onClick={() => {
                lastAction.current = 'push';
                setConfirm('push');
              }}>
              <ArrowUpFromLine size={14} aria-hidden="true" />
              {t('推送到云端', 'Push to Cloud')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="ov-btn-outline"
              disabled={disabled}
              data-action="pull"
              onClick={() => {
                lastAction.current = 'pull';
                setConfirm('pull');
              }}>
              <ArrowDownToLine size={14} aria-hidden="true" />
              {t('拉取到本机', 'Pull to Device')}
            </Button>
            {healthExpired ? (
              <Button size="sm" variant="outline" className="ov-btn-outline ov-btn-repair" asChild>
                <a href="#adaptations">
                  <QrCode size={14} aria-hidden="true" />
                  {t('去扫码修复', 'Repair Login')}
                </a>
              </Button>
            ) : null}
            {onRemove ? (
              <Button
                size="sm"
                variant="outline"
                className="ov-btn-outline"
                disabled={blocked}
                data-action="remove"
                onClick={() => {
                  lastAction.current = 'remove';
                  setConfirm('remove');
                }}>
                <Trash2 size={14} aria-hidden="true" />
                {t('移除记录', 'Remove')}
              </Button>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

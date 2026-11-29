import { useGSAP } from '@gsap/react';
import { RuntimeMessageType, useLocale, useStorageSuspense, type OverviewRow } from '@sync-your-cookie/shared';
import { autoSyncStatusStorage } from '@sync-your-cookie/storage/lib/autoSyncStatusStorage';
import { settingsStorage } from '@sync-your-cookie/storage/lib/settingsStorage';
import { Button, Input } from '@sync-your-cookie/ui';
import gsap from 'gsap';
import { RefreshCw } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { DeviceTopologyGraph } from './DeviceTopologyGraph';
import { OverviewDialog } from './OverviewDialog';

gsap.registerPlugin(useGSAP);

export type TransferDirection = 'push' | 'pull';

interface Props {
  connected: boolean;
  operation?: TransferDirection;
  busy: boolean;
  sites: OverviewRow[];
  onSync: () => Promise<void>;
}

export function DeviceStatus({ connected, operation, busy, sites, onSync }: Props) {
  const hero = useRef<HTMLElement>(null);
  const status = useStorageSuspense(autoSyncStatusStorage);
  const settings = useStorageSuspense(settingsStorage);
  const { isEn, t } = useLocale();
  const [draft, setDraft] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [starting, setStarting] = useState(false);

  const localName = status.localDeviceName || t('本机', 'This PC');
  const handoverEnabled = settings.activeDeviceSync !== false;
  const standby = handoverEnabled && status.deviceRole === 'standby';
  const localActive = handoverEnabled && status.deviceRole === 'active';
  const takingOver = starting || status.deviceRole === 'taking-over' || status.phase === 'taking-over';
  const peer =
    connected && status.activeDeviceId && status.activeDeviceId !== status.localDeviceId ? status.activeDeviceName : '';

  const flow = !connected
    ? undefined
    : operation ||
      (takingOver
        ? 'pull'
        : status.phase === 'uploading'
          ? 'push'
          : status.phase === 'checking' || status.phase === 'comparing'
            ? 'check'
            : undefined);

  const roleText = !connected
    ? t('未连接 WebDAV', 'WebDAV not connected')
    : takingOver
      ? t('正在接班', 'Taking over')
      : flow === 'push'
        ? t('正在推送', 'Pushing')
        : flow === 'pull'
          ? t('正在拉取', 'Pulling')
          : flow === 'check'
            ? t('正在检查', 'Checking')
            : standby
              ? t('本机待机', 'Standby')
              : localActive
                ? status.lastTakeoverAt
                  ? t('本机已接班', 'Active (Handed over)')
                  : t('本机活跃', 'Active device')
                : t('本机同步', 'Sync ready');

  const lastSync = [status.lastSuccess, status.lastTakeoverAt].reduce<number>(
    (latest, time) => Math.max(latest, time || 0),
    0,
  );
  const formattedTime = lastSync
    ? new Intl.DateTimeFormat(isEn ? 'en-US' : 'zh-CN', { hour: '2-digit', minute: '2-digit' }).format(lastSync)
    : '';
  const lastSyncText = lastSync ? t(`最近同步 ${formattedTime}`, `Last sync ${formattedTime}`) : t('尚无同步记录', 'No sync yet');

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.ov-display-title', {
          yPercent: 105,
          duration: 0.52,
          ease: 'power3.out',
          clearProps: 'transform',
        });
      });
      return () => media.revert();
    },
    { scope: hero },
  );

  const rename = async () => {
    const name = draft?.trim();
    if (!name || saving) return;
    setSaving(true);
    try {
      const response = await chrome.runtime.sendMessage({ type: RuntimeMessageType.RenameDevice, name });
      if (!response?.isOk) throw new Error(response?.msg || '保存设备名失败');
      setDraft(undefined);
      toast.success('设备名已保存');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存设备名失败');
    } finally {
      setSaving(false);
    }
  };

  const takeOver = async () => {
    if (takingOver || busy) return;
    setStarting(true);
    try {
      const response = await chrome.runtime.sendMessage({ type: RuntimeMessageType.TakeoverNow });
      if (!response?.isOk) throw new Error(response?.msg || '接班同步失败');
      toast.success(response.msg || '已完成接班同步');
      await onSync();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '接班同步失败');
    } finally {
      setStarting(false);
    }
  };

  return (
    <>
      <header
        ref={hero}
        className="overview-hero"
        aria-label="双机连接"
        data-flow={flow}
        data-connected={connected}
        data-peer={!!peer}>
        <div className="ov-title-block">
          <div className="ov-title-mask">
            <h1 id="settings-title" className="ov-display-title">
              Overview
            </h1>
          </div>
          <div className="overview-hero-status" aria-live="polite">
            <span
              className="overview-status-dot"
              data-tone={connected ? (status.error ? 'warn' : flow ? 'uploading' : 'live') : 'muted'}
              aria-hidden="true"
            />
            <span>
              {roleText}
              {connected ? ` · ${lastSyncText}` : ''}
              {status.note ? ` · ${status.note}` : ''}
            </span>
          </div>
        </div>

        <div className="ov-continuity-right">
          {connected ? (
            <Button
              className="overview-takeover"
              onClick={() => void takeOver()}
              disabled={takingOver || busy}>
              <RefreshCw size={14} className={takingOver ? 'overview-spinner' : undefined} aria-hidden="true" />
              {t('接班同步', 'Take Over & Sync')}
            </Button>
          ) : (
            <Button className="overview-takeover" asChild>
              <a href="#connection">{t('配置 WebDAV', 'Set up WebDAV')}</a>
            </Button>
          )}
        </div>

        {draft !== undefined ? (
          <OverviewDialog title={t('修改设备名', 'Rename Device')} onClose={() => setDraft(undefined)}>
            <form
              className="overview-rename-form"
              onSubmit={event => {
                event.preventDefault();
                void rename();
              }}>
              <Input
                aria-label={t('本机名称', 'Device name')}
                data-initial-focus
                value={draft}
                onChange={event => setDraft(event.target.value)}
              />
              <Button type="submit" className="ov-btn-primary" disabled={saving || !draft.trim()}>
                {saving ? t('保存中…', 'Saving…') : t('保存', 'Save')}
              </Button>
            </form>
          </OverviewDialog>
        ) : null}
      </header>

      <DeviceTopologyGraph
        connected={connected}
        operation={operation}
        sites={sites}
        onRenameLocal={() => setDraft(localName)}
      />
    </>
  );
}

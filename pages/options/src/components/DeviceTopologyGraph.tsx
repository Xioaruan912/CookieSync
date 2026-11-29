import { useLocale, useStorageSuspense, type OverviewRow } from '@sync-your-cookie/shared';
import { autoSyncStatusStorage } from '@sync-your-cookie/storage/lib/autoSyncStatusStorage';
import { settingsStorage } from '@sync-your-cookie/storage/lib/settingsStorage';
import { webdavStorage } from '@sync-your-cookie/storage/lib/webdavStorage';
import { Cloud, Laptop, Lock, Monitor, Pencil, ShieldAlert, Smartphone } from 'lucide-react';
import type { TransferDirection } from './DeviceStatus';

interface Props {
  connected: boolean;
  operation?: TransferDirection;
  sites: OverviewRow[];
  onRenameLocal: () => void;
}

const formatRelative = (time: number | undefined, isEn: boolean): string => {
  if (!time) return isEn ? 'No activity' : '暂无记录';
  const diffMin = Math.max(0, Math.floor((Date.now() - time) / 60000));
  if (diffMin < 1) return isEn ? 'Just now' : '刚刚';
  if (diffMin < 60) return isEn ? `${diffMin}m ago` : `${diffMin} 分钟前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return isEn ? `${diffHour}h ago` : `${diffHour} 小时前`;
  return new Intl.DateTimeFormat(isEn ? 'en-US' : 'zh-CN', { month: '2-digit', day: '2-digit' }).format(time);
};

const shortHost = (url?: string): string => {
  if (!url?.trim()) return '';
  try {
    const parsed = new URL(url.trim());
    return parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname;
  } catch {
    return url.trim().slice(0, 28);
  }
};

export function DeviceTopologyGraph({ connected, operation, sites, onRenameLocal }: Props) {
  const { isEn, t } = useLocale();
  const status = useStorageSuspense(autoSyncStatusStorage);
  const settings = useStorageSuspense(settingsStorage);
  const webdav = useStorageSuspense(webdavStorage);

  const localName = status.localDeviceName || t('本机', 'This PC');
  const handoverEnabled = settings.activeDeviceSync !== false;
  const standby = handoverEnabled && status.deviceRole === 'standby';
  const takingOver = status.deviceRole === 'taking-over' || status.phase === 'taking-over';
  const localActive = !standby && !takingOver;

  const peerIsOwner =
    connected && !!status.activeDeviceId && !!status.localDeviceId && status.activeDeviceId !== status.localDeviceId;
  const peerName = peerIsOwner ? status.activeDeviceName : status.lastPeerDeviceName;
  const peerUa = status.lastPeerUaFamily;
  const peerTime = peerIsOwner ? status.activeLeaseAt || status.lastPeerSeenAt : status.lastPeerSeenAt;

  const mobileActive =
    connected &&
    !!status.activeMobileDeviceName &&
    (!status.activeMobileLeaseAt || Date.now() - status.activeMobileLeaseAt < 24 * 60 * 60 * 1000);

  const flow = !connected
    ? 'offline'
    : operation ||
      (takingOver
        ? 'pull'
        : status.phase === 'uploading'
          ? 'push'
          : status.phase === 'checking' || status.phase === 'comparing'
            ? 'check'
            : 'idle');

  const cloudHost = shortHost(webdav.url);
  const encrypted = settings.encryptionEnabled !== false;
  const expiredCount = sites.filter(s => s.health?.state === 'invalid' || s.health?.loginKeysMissing).length;
  const validCount = sites.filter(s => s.health?.state === 'ok' && !s.health?.loginKeysMissing).length;
  const lastSync = Math.max(status.lastSuccess || 0, status.lastTakeoverAt || 0) || undefined;

  const localRoleBadge = !connected
    ? { label: t('未连接', 'Offline'), tone: 'muted' }
    : takingOver
      ? { label: t('正在接班', 'Taking over'), tone: 'accent' }
      : standby
        ? { label: t('静默待机', 'Standby'), tone: 'muted' }
        : { label: t('当前主控', 'Active Writer'), tone: 'ok' };

  const localMeta = [
    status.localUaFamily,
    status.pendingCount ? t(`${status.pendingCount} 待上传`, `${status.pendingCount} queued`) : '',
    standby && status.discardedTabsCount
      ? t(`已休眠 ${status.discardedTabsCount} 标签`, `${status.discardedTabsCount} tabs paused`)
      : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <section
      className="ov-topo-graph"
      aria-label={t('设备同步关系图', 'Device sync topology')}
      data-flow={flow}
      data-connected={connected}
      data-local-active={localActive}
      data-peer-active={peerIsOwner}
      data-mobile-active={mobileActive}>
      {/* Left Node: Local Device */}
      <button
        type="button"
        className="ov-topo-node ov-topo-local"
        data-role={standby ? 'standby' : localActive && connected ? 'active' : 'idle'}
        onClick={onRenameLocal}
        title={t('点击修改本机名称', 'Click to rename this device')}>
        <div className="ov-topo-node-head">
          <span className="ov-topo-icon" aria-hidden="true">
            <Monitor size={14} />
          </span>
          <strong className="ov-topo-name">{localName}</strong>
          <Pencil size={11} className="ov-topo-edit" aria-hidden="true" />
          <span className="ov-topo-badge" data-tone={localRoleBadge.tone}>
            {localRoleBadge.label}
          </span>
        </div>
        <p className="ov-topo-meta">
          {localMeta || t('本机浏览器', 'Local browser')}
          {status.localDeviceId ? ` · #${status.localDeviceId.slice(0, 6)}` : ''}
        </p>
      </button>

      {/* Connector: Local <-> Cloud */}
      <div className="ov-topo-link" aria-hidden="true">
        <svg viewBox="0 0 88 28" preserveAspectRatio="none">
          <path className="ov-topo-path-base" d="M 2 14 L 86 14" />
          <path
            className="ov-topo-path-flow"
            data-dir={flow === 'push' ? 'right' : flow === 'pull' ? 'left' : 'steady'}
            d="M 2 14 L 86 14"
          />
        </svg>
        <span className="ov-topo-link-tag">
          {flow === 'push'
            ? t('推送中', 'Push')
            : flow === 'pull'
              ? t('拉取中', 'Pull')
              : standby
                ? t('只读待机', 'Standby')
                : connected
                  ? t('双向同步', 'Synced')
                  : t('未连接', 'Idle')}
        </span>
      </div>

      {/* Center Node: WebDAV Cloud Hub */}
      <a
        href="#connection"
        className="ov-topo-node ov-topo-hub"
        data-connected={connected}
        title={t('点击查看或修改 WebDAV 同步连接', 'Click to configure WebDAV connection')}>
        <div className="ov-topo-node-head">
          <span className="ov-topo-icon" aria-hidden="true">
            <Cloud size={14} />
          </span>
          <strong className="ov-topo-name">{cloudHost || 'WebDAV'}</strong>
          {connected && encrypted ? (
            <span className="ov-topo-badge" data-tone="accent" title={t('端到端 AES-GCM 加密', 'End-to-end AES-GCM encrypted')}>
              <Lock size={10} aria-hidden="true" />
              E2E
            </span>
          ) : null}
        </div>
        <p className="ov-topo-meta">
          {connected ? (
            <>
              <span>{t(`${sites.length} 站点`, `${sites.length} sites`)}</span>
              {validCount > 0 ? (
                <span className="ov-topo-health-ok">{t(`${validCount} 有效`, `${validCount} valid`)}</span>
              ) : null}
              {expiredCount > 0 ? (
                <span className="ov-topo-health-err">
                  <ShieldAlert size={11} aria-hidden="true" />
                  {t(`${expiredCount} 失效`, `${expiredCount} expired`)}
                </span>
              ) : null}
              <span>{formatRelative(lastSync, isEn)}</span>
            </>
          ) : (
            <span>{t('点击配置 WebDAV 云端仓库', 'Click to configure WebDAV hub')}</span>
          )}
        </p>
      </a>

      {/* Connector: Cloud <-> Peers (Desktop + Mobile branch) */}
      <div className="ov-topo-link ov-topo-link-branch" aria-hidden="true">
        <svg viewBox="0 0 88 58" preserveAspectRatio="none">
          <path className="ov-topo-path-base" d="M 2 29 C 34 29, 48 14, 86 14" />
          <path
            className="ov-topo-path-peer"
            data-active={peerIsOwner || undefined}
            d="M 2 29 C 34 29, 48 14, 86 14"
          />
          <path className="ov-topo-path-base" d="M 2 29 C 34 29, 48 44, 86 44" />
          <path
            className="ov-topo-path-mobile"
            data-active={mobileActive || undefined}
            d="M 2 29 C 34 29, 48 44, 86 44"
          />
        </svg>
      </div>

      {/* Right Column: Peer PC + Mobile Slot */}
      <div className="ov-topo-peers">
        <div
          className="ov-topo-peer-row"
          data-active={peerIsOwner || undefined}
          data-empty={!peerName || undefined}>
          <span className="ov-topo-icon" aria-hidden="true">
            <Laptop size={13} />
          </span>
          <div className="ov-topo-peer-copy">
            <div className="ov-topo-peer-line">
              <strong>{peerName || t('另一台电脑', 'Peer desktop')}</strong>
              <span className="ov-topo-badge" data-tone={peerIsOwner ? 'ok' : 'muted'}>
                {peerIsOwner
                  ? t('当前主控', 'Active')
                  : peerName
                    ? t('已待机', 'Standby')
                    : t('未接入', 'Waiting')}
              </span>
            </div>
            <span className="ov-topo-sub">
              {peerName
                ? [peerUa, formatRelative(peerTime, isEn)].filter(Boolean).join(' · ')
                : t('在另一台电脑登录同一 WebDAV 即可协同', 'Connect same WebDAV on another PC')}
            </span>
          </div>
        </div>

        <div className="ov-topo-peer-row" data-mobile="true" data-active={mobileActive || undefined}>
          <span className="ov-topo-icon" aria-hidden="true">
            <Smartphone size={13} />
          </span>
          <div className="ov-topo-peer-copy">
            <div className="ov-topo-peer-line">
              <strong>{mobileActive ? status.activeMobileDeviceName : t('手机端槽位', 'Mobile slot')}</strong>
              <span className="ov-topo-badge" data-tone={mobileActive ? 'ok' : 'muted'}>
                {mobileActive ? t('并行在线', 'Parallel') : t('离线', 'Offline')}
              </span>
            </div>
            <span className="ov-topo-sub">
              {mobileActive
                ? t(
                    `独立槽位互不抢占 · ${formatRelative(status.activeMobileLeaseAt, isEn)}`,
                    `Independent slot · ${formatRelative(status.activeMobileLeaseAt, isEn)}`,
                  )
                : t('支持 iOS Stay / 油猴并行同步', 'Supports iOS Stay / Tampermonkey')}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

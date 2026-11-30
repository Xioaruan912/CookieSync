import { editRemotePreference } from '@sync-your-cookie/storage/lib/remotePreferences';
import { useLocale, useStorageSuspense } from '@sync-your-cookie/shared';
import { settingsStorage } from '@sync-your-cookie/storage/lib/settingsStorage';
import { Popover, PopoverContent, PopoverTrigger, Switch } from '@sync-your-cookie/ui';
import { Check, Copy, Eye, EyeOff, KeyRound } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';

interface SettingsPopoverProps {
  trigger: React.ReactNode;
}

type PopTab = 'rhythm' | 'scope' | 'security';

export function SettingsPopover({ trigger }: SettingsPopoverProps) {
  const { t } = useLocale();
  const settingsInfo = useStorageSuspense(settingsStorage);
  const [tab, setTab] = useState<PopTab>('rhythm');
  const [openEye, setOpenEye] = useState(false);
  const [copiedPw, setCopiedPw] = useState(false);

  const generateStrongPassword = () => {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
    const bytes = new Uint8Array(20);
    crypto.getRandomValues(bytes);
    const next = Array.from(bytes, b => alphabet[b % alphabet.length]).join('');
    void settingsStorage.update({ encryptionPassword: next });
    setOpenEye(true);
    toast.success(t('已生成 20 位高强度加密密码，请同步到其他设备', 'Generated 20-char strong password — use the same on all devices'));
  };

  const copyEncryptionPassword = async () => {
    const value = settingsInfo.encryptionPassword || '';
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedPw(true);
      toast.success(t('已复制加密密码', 'Encryption password copied'));
      window.setTimeout(() => setCopiedPw(false), 1800);
    } catch {
      toast.error(t('复制失败', 'Copy failed'));
    }
  };

  const handleCheckChange = (
    checked: boolean,
    checkedKey:
      | 'protobufEncoding'
      | 'includeLocalStorage'
      | 'includeSessionStorage'
      | 'includeIndexedDB'
      | 'contextMenu'
      | 'encryptionEnabled'
      | 'startupPull'
      | 'backgroundSync'
      | 'activeDeviceSync',
  ) => {
    if (checkedKey === 'contextMenu') {
      void editRemotePreference('contextMenu', checked);
      return;
    }
    void settingsStorage.update({ [checkedKey]: checked });
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    void settingsStorage.update({ encryptionPassword: e.target.value });
  };

  return (
    <Popover>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="end" sideOffset={10} className="sbo-pop">
        <div className="sbo-pop-head">
          <h3 className="sbo-pop-title">{t('高级设置', 'Advanced')}</h3>
          <span className="sbo-pop-kicker">PREFERENCES</span>
        </div>

        <div className="sbo-pop-tabs" role="tablist" aria-label={t('高级设置分区', 'Preference sections')}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'rhythm'}
            className="sbo-pop-tab"
            onClick={() => setTab('rhythm')}>
            <span className="sbo-pop-tab-num">01</span>
            <span>{t('同步节奏', 'Sync')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'scope'}
            className="sbo-pop-tab"
            onClick={() => setTab('scope')}>
            <span className="sbo-pop-tab-num">02</span>
            <span>{t('数据范围', 'Scope')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'security'}
            className="sbo-pop-tab"
            onClick={() => setTab('security')}>
            <span className="sbo-pop-tab-num">03</span>
            <span>{t('隐私加密', 'Security')}</span>
          </button>
        </div>

        <div className="sbo-pop-body" role="tabpanel">
          {tab === 'rhythm' ? (
            <>
              <div className="sbo-pop-row">
                <div className="sbo-pop-row-text">
                  <label htmlFor="activeDeviceSync" className="sbo-pop-label">
                    {t('双机自动交接', 'Dual-PC Handover')}
                  </label>
                  <span className="sbo-pop-desc">
                    {t('识别正在使用的电脑单主上传，离开 90 秒后静默待机', 'Single-writer upload on active PC; idles to standby after 90s')}
                  </span>
                </div>
                <Switch
                  id="activeDeviceSync"
                  checked={settingsInfo.activeDeviceSync !== false}
                  onCheckedChange={checked => handleCheckChange(checked, 'activeDeviceSync')}
                />
              </div>

              <div className="sbo-pop-row">
                <div className="sbo-pop-row-text">
                  <label htmlFor="startupPull" className="sbo-pop-label">
                    {t('启动时自动拉取', 'Pull on Startup')}
                  </label>
                  <span className="sbo-pop-desc">
                    {t('打开浏览器后自动拉齐云端最新登录状态', 'Automatically restore latest cloud sessions when Chrome starts')}
                  </span>
                </div>
                <Switch
                  id="startupPull"
                  checked={settingsInfo.startupPull !== false}
                  onCheckedChange={checked => handleCheckChange(checked, 'startupPull')}
                />
              </div>

              <div className="sbo-pop-row">
                <div className="sbo-pop-row-text">
                  <label htmlFor="backgroundSync" className="sbo-pop-label">
                    {t('后台增量同步', 'Background Sync')}
                  </label>
                  <span className="sbo-pop-desc">
                    {t('运行期间静默监听变化，双端改动时自动保留较新一侧', 'Quietly watches changes and keeps the newer side on conflicts')}
                  </span>
                </div>
                <Switch
                  id="backgroundSync"
                  checked={settingsInfo.backgroundSync !== false}
                  onCheckedChange={checked => handleCheckChange(checked, 'backgroundSync')}
                />
              </div>

              <div className="sbo-pop-row">
                <div className="sbo-pop-row-text">
                  <label htmlFor="sync-interval" className="sbo-pop-label">
                    {t('检查间隔（分钟）', 'Check Interval (min)')}
                  </label>
                  <span className="sbo-pop-desc">{t('默认每 2 分钟合并检查一次（1–60）', 'Default every 2 minutes (1–60)')}</span>
                </div>
                <input
                  id="sync-interval"
                  type="number"
                  min={1}
                  max={60}
                  className="sbo-pop-num-input"
                  value={settingsInfo.syncIntervalMinutes ?? 2}
                  onChange={event => {
                    const value = Number(event.target.value);
                    if (Number.isFinite(value) && value >= 1 && value <= 60) {
                      void editRemotePreference('syncIntervalMinutes', value);
                    }
                  }}
                />
              </div>
            </>
          ) : null}

          {tab === 'scope' ? (
            <>
              <div className="sbo-pop-row">
                <div className="sbo-pop-row-text">
                  <label htmlFor="include" className="sbo-pop-label">
                    {t('包含 LocalStorage', 'Include LocalStorage')}
                  </label>
                  <span className="sbo-pop-desc">
                    {t('同步网站本地登录凭证与偏好，页面断连时自动注入自愈', 'Syncs web local storage with automatic self-healing injection')}
                  </span>
                </div>
                <Switch
                  id="include"
                  checked={settingsInfo.includeLocalStorage}
                  onCheckedChange={checked => handleCheckChange(checked, 'includeLocalStorage')}
                />
              </div>

              <div className="sbo-pop-row">
                <div className="sbo-pop-row-text">
                  <label htmlFor="include-session" className="sbo-pop-label">
                    {t('包含 sessionStorage', 'Include sessionStorage')}
                  </label>
                  <span className="sbo-pop-desc">
                    {t('默认关闭；按标签页生效，也可在弹窗为单个网站开启', 'Off by default; can also be enabled per site in Popup')}
                  </span>
                </div>
                <Switch
                  id="include-session"
                  checked={settingsInfo.includeSessionStorage === true}
                  onCheckedChange={checked => handleCheckChange(checked, 'includeSessionStorage')}
                />
              </div>

              <div className="sbo-pop-row">
                <div className="sbo-pop-row-text">
                  <label htmlFor="include-idb" className="sbo-pop-label">
                    {t('包含 IndexedDB（实验）', 'Include IndexedDB (Beta)')}
                  </label>
                  <span className="sbo-pop-desc">
                    {t('仅同步小型对象仓库，自动跳过超大缓存，默认关闭', 'Syncs small object stores only; skips oversized caches')}
                  </span>
                </div>
                <Switch
                  id="include-idb"
                  checked={settingsInfo.includeIndexedDB === true}
                  onCheckedChange={checked => handleCheckChange(checked, 'includeIndexedDB')}
                />
              </div>

              <div className="sbo-pop-row">
                <div className="sbo-pop-row-text">
                  <label htmlFor="contextMenu" className="sbo-pop-label">
                    {t('显示右键菜单', 'Show Context Menu')}
                  </label>
                  <span className="sbo-pop-desc">
                    {t('在网页右键菜单中提供快速推送与拉取入口', 'Quick push, pull, and add-site entries in right-click menu')}
                  </span>
                </div>
                <Switch
                  id="contextMenu"
                  checked={settingsInfo.contextMenu}
                  onCheckedChange={checked => handleCheckChange(checked, 'contextMenu')}
                />
              </div>
            </>
          ) : null}

          {tab === 'security' ? (
            <>
              <div className="sbo-pop-row">
                <div className="sbo-pop-row-text">
                  <label htmlFor="encoding" className="sbo-pop-label">
                    {t('Protobuf 紧凑编码', 'Protobuf Encoding')}
                  </label>
                  <span className="sbo-pop-desc">
                    {t('大幅减小网盘体积，开启端到端加密前需保持启用', 'Compact binary format; required for end-to-end encryption')}
                  </span>
                </div>
                <Switch
                  id="encoding"
                  checked={settingsInfo.protobufEncoding}
                  onCheckedChange={checked => handleCheckChange(checked, 'protobufEncoding')}
                />
              </div>

              <div className="sbo-pop-row">
                <div className="sbo-pop-row-text">
                  <label htmlFor="encryption" className="sbo-pop-label">
                    {t('端到端加密', 'End-to-End Encryption')}
                  </label>
                  <span className="sbo-pop-desc">
                    {t('上传前使用 AES-256-GCM 加密，云端仅保存密文', 'Encrypts with AES-256-GCM locally before upload')}
                  </span>
                </div>
                <Switch
                  id="encryption"
                  checked={settingsInfo.encryptionEnabled}
                  disabled={!settingsInfo.protobufEncoding}
                  onCheckedChange={checked => handleCheckChange(checked, 'encryptionEnabled')}
                />
              </div>

              {settingsInfo.encryptionEnabled && settingsInfo.protobufEncoding ? (
                <div className="pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="encryptionPassword" className="sbo-pop-desc block">
                      {t('加密密码（两台电脑需设置一致）', 'Encryption Password (must match across devices)')}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={generateStrongPassword}
                        className="inline-flex items-center gap-1 rounded-full border border-black/10 px-2 py-0.5 text-[11px] font-medium transition hover:border-black/30 dark:border-white/15 dark:hover:border-white/35">
                        <KeyRound size={11} aria-hidden="true" />
                        {t('随机生成', 'Generate')}
                      </button>
                      {settingsInfo.encryptionPassword ? (
                        <button
                          type="button"
                          onClick={() => void copyEncryptionPassword()}
                          className="inline-flex items-center gap-1 rounded-full border border-black/10 px-2 py-0.5 text-[11px] font-medium transition hover:border-black/30 dark:border-white/15 dark:hover:border-white/35">
                          {copiedPw ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
                          {copiedPw ? t('已复制', 'Copied') : t('复制', 'Copy')}
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <div className="sbo-pop-pw-wrap">
                    <input
                      type={openEye ? 'text' : 'password'}
                      id="encryptionPassword"
                      value={settingsInfo.encryptionPassword || ''}
                      onChange={handlePasswordChange}
                      className="sbo-pop-pw-input"
                      placeholder={t('输入端到端加密密码', 'Enter encryption password')}
                    />
                    <button
                      type="button"
                      className="sbo-pop-eye"
                      aria-label={openEye ? t('隐藏密码', 'Hide password') : t('显示密码', 'Show password')}
                      onClick={() => setOpenEye(prev => !prev)}>
                      {openEye ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {!settingsInfo.encryptionPassword?.trim() ? (
                    <p className="mt-1.5 text-[11.5px] font-medium text-amber-600 dark:text-amber-400" role="alert">
                      {t('密码为空时加密不会生效，请填写密码或点击「随机生成」。', 'Encryption is inactive while password is empty. Enter one or click Generate.')}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="sbo-pop-note">
                  {t('开启端到端加密后，网盘内只保存密文；加密密码仅保存在本机。', 'When enabled, only ciphertext is stored on WebDAV; your password stays local.')}
                </p>
              )}
            </>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}

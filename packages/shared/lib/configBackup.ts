import { normalizeSiteDomain, type SiteRules } from '@sync-your-cookie/storage/lib/commonSites';
import type { DomainItemConfig } from '@sync-your-cookie/storage/lib/domainConfigStorage';
import type { ISettings } from '@sync-your-cookie/storage/lib/settingsStorage';
import { normalizeIgnoredCookieNames } from './cookie/restore';

export interface CookieSyncConfigBackupV1 {
  kind: 'cookiesync-config-backup';
  version: 1;
  exportedAt: number;
  appVersion: string;
  rules: SiteRules;
  domainMap: Record<string, DomainItemConfig>;
  settings: Partial<ISettings>;
}

const MAX_RULES = 400;

const SAFE_SETTINGS_KEYS = [
  'language',
  'protobufEncoding',
  'includeLocalStorage',
  'includeSessionStorage',
  'includeIndexedDB',
  'contextMenu',
  'encryptionEnabled',
  'startupPull',
  'backgroundSync',
  'activeDeviceSync',
  'autoDiscoverSites',
  'discardIdleSingleSessionTabs',
  'configChannel',
  'syncIntervalMinutes',
] as const satisfies readonly (keyof ISettings)[];

function sanitizeDomainItem(raw: unknown): DomainItemConfig {
  const item = (raw && typeof raw === 'object' ? raw : {}) as Partial<DomainItemConfig>;
  const out: DomainItemConfig = {
    autoPush: item.autoPush !== false,
    autoPull: item.autoPull !== false,
  };
  if (typeof item.sourceUrl === 'string' && /^https?:\/\//i.test(item.sourceUrl.trim())) {
    out.sourceUrl = item.sourceUrl.trim();
  }
  if (typeof item.includeSessionStorage === 'boolean') {
    out.includeSessionStorage = item.includeSessionStorage;
  }
  if (typeof item.includeIndexedDB === 'boolean') {
    out.includeIndexedDB = item.includeIndexedDB;
  }
  const ignored = normalizeIgnoredCookieNames(item.ignoredCookies);
  if (ignored.length) {
    out.ignoredCookies = ignored;
  }
  return out;
}

function sanitizeSettings(raw: unknown): Partial<ISettings> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const source = raw as Record<string, unknown>;
  const out: Partial<ISettings> = {};
  for (const key of SAFE_SETTINGS_KEYS) {
    if (!(key in source)) continue;
    const value = source[key];
    if (key === 'language') {
      if (value === 'auto' || value === 'zh' || value === 'en') out.language = value;
    } else if (key === 'configChannel') {
      if (value === 'chrome-sync' || value === 'webdav' || value === 'off') out.configChannel = value;
    } else if (key === 'syncIntervalMinutes') {
      const minutes = Number(value);
      if (Number.isInteger(minutes) && minutes >= 1 && minutes <= 60) out.syncIntervalMinutes = minutes;
    } else if (typeof value === 'boolean') {
      (out as Record<string, boolean>)[key] = value;
    }
  }
  return out;
}

/**
 * Serializes site rules, per-site sync toggles/ignored-cookies, and non-secret settings
 * into a portable JSON backup (never includes WebDAV credentials, cookies, or encryption passwords).
 */
export function serializeConfigBackup(input: {
  appVersion: string;
  rules: SiteRules;
  domainMap: Record<string, DomainItemConfig>;
  settings: ISettings;
}): string {
  const rules: SiteRules = {};
  for (const [host, rule] of Object.entries(input.rules || {})) {
    if (!rule || typeof rule.enabled !== 'boolean') continue;
    try {
      const normalized = normalizeSiteDomain(host);
      rules[normalized] = {
        enabled: rule.enabled,
        updatedAt: Number(rule.updatedAt) || Date.now(),
        revision: typeof rule.revision === 'string' && rule.revision ? rule.revision : crypto.randomUUID(),
      };
    } catch {
      /* Skip invalid legacy rules safely. */
    }
  }

  const domainMap: Record<string, DomainItemConfig> = {};
  for (const [host, item] of Object.entries(input.domainMap || {})) {
    const trimmed = host.trim().toLowerCase();
    if (!trimmed) continue;
    domainMap[trimmed] = sanitizeDomainItem(item);
  }

  const payload: CookieSyncConfigBackupV1 = {
    kind: 'cookiesync-config-backup',
    version: 1,
    exportedAt: Date.now(),
    appVersion: input.appVersion || '0.0.0',
    rules,
    domainMap,
    settings: sanitizeSettings(input.settings),
  };
  return JSON.stringify(payload, null, 2);
}

/** Parses and validates an imported config backup JSON string, refreshing rule timestamps so imports win LWW merges. */
export function parseConfigBackup(raw: string): CookieSyncConfigBackupV1 {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('配置文件不是有效的 JSON 格式 / Invalid JSON configuration file');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('配置文件格式不正确 / Invalid configuration structure');
  }
  const obj = parsed as Partial<CookieSyncConfigBackupV1>;
  if (obj.kind !== 'cookiesync-config-backup' || obj.version !== 1) {
    throw new Error('不支持的备份版本或文件类型 / Unsupported CookieSync backup format');
  }
  if (!obj.rules || typeof obj.rules !== 'object' || Array.isArray(obj.rules)) {
    throw new Error('备份文件缺少网站规则字段 / Missing rules field in backup');
  }

  const now = Date.now();
  const rules: SiteRules = {};
  for (const [host, rule] of Object.entries(obj.rules)) {
    if (!rule || typeof rule !== 'object' || typeof (rule as { enabled?: unknown }).enabled !== 'boolean') {
      throw new Error(`网站规则 ${host} 格式无效 / Invalid rule entry for ${host}`);
    }
    const normalized = normalizeSiteDomain(host);
    const updatedAt = Math.max(now, Number((rule as { updatedAt?: unknown }).updatedAt) || 0);
    rules[normalized] = {
      enabled: (rule as { enabled: boolean }).enabled,
      updatedAt,
      revision: crypto.randomUUID(),
    };
  }
  if (Object.keys(rules).length > MAX_RULES) {
    throw new Error(`规则数量超过上限（最多 ${MAX_RULES} 条） / Too many rules (max ${MAX_RULES})`);
  }

  const domainMap: Record<string, DomainItemConfig> = {};
  if (obj.domainMap && typeof obj.domainMap === 'object' && !Array.isArray(obj.domainMap)) {
    for (const [host, item] of Object.entries(obj.domainMap)) {
      const trimmed = host.trim().toLowerCase();
      if (!trimmed || /[\s*@\\]/.test(trimmed)) continue;
      domainMap[trimmed] = sanitizeDomainItem(item);
    }
  }

  return {
    kind: 'cookiesync-config-backup',
    version: 1,
    exportedAt: Number(obj.exportedAt) || now,
    appVersion: typeof obj.appVersion === 'string' ? obj.appVersion : '0.0.0',
    rules,
    domainMap,
    settings: sanitizeSettings(obj.settings),
  };
}

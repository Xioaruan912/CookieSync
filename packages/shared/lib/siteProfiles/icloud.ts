import type { SiteProfile } from './index';

const ICLOUD_LOGIN_KEYS = ['X-APPLE-WEBAUTH-TOKEN', 'X-APPLE-WEBAUTH-USER'];

/**
 * iCloud Global (icloud.com) web login guard.
 * Protects core Apple WebAuth cookies across `*.icloud.com` subdomains and
 * expedites sync right after 2FA sign-in without hitting rate-limited Apple endpoints.
 */
export const profileIcloud: SiteProfile = {
  domain: 'icloud.com',
  loginKeys: ICLOUD_LOGIN_KEYS,
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://www.icloud.com/',
};

/**
 * iCloud China (icloud.com.cn / GCBD) web login guard.
 */
export const profileIcloudCn: SiteProfile = {
  domain: 'icloud.com.cn',
  loginKeys: ICLOUD_LOGIN_KEYS,
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://www.icloud.com.cn/',
};

import type { SiteProfile } from './index';

/**
 * GitHub (github.com / gist.github.com) web login guard.
 * Protects core session cookies and expedites sync right after 2FA / Passkey sign-in.
 */
export const profileGithub: SiteProfile = {
  domain: 'github.com',
  loginKeys: ['user_session', 'logged_in'],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://github.com/login',
};

/**
 * Notion (notion.so) web login guard.
 * Protects token_v2 so switching PCs does not require repeated 6-digit email codes.
 */
export const profileNotion: SiteProfile = {
  domain: 'notion.so',
  loginKeys: ['token_v2'],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://www.notion.so/login',
};

/**
 * Feishu (feishu.cn) workspace family sync guard.
 * Captures tenant & auth subdomains (`*.feishu.cn`) and expedites post-QR sync.
 */
export const profileFeishu: SiteProfile = {
  domain: 'feishu.cn',
  loginKeys: [],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://www.feishu.cn/',
};

/**
 * Yuque (yuque.com) web login guard.
 */
export const profileYuque: SiteProfile = {
  domain: 'yuque.com',
  loginKeys: ['_yuque_session'],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://www.yuque.com/login',
};

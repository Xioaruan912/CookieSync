import type { SiteProfile } from './index';

/**
 * V2EX (v2ex.com) web login guard.
 * Protects the A2 session cookie across desktop browsers.
 */
export const profileV2ex: SiteProfile = {
  domain: 'v2ex.com',
  loginKeys: ['A2'],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://www.v2ex.com/signin',
};

/**
 * LINUX DO (linux.do, Discourse) web login guard.
 * Protects the HttpOnly `_t` authentication token.
 */
export const profileLinuxDo: SiteProfile = {
  domain: 'linux.do',
  loginKeys: ['_t'],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://linux.do/login',
};

/**
 * NodeSeek (nodeseek.com) web login guard.
 */
export const profileNodeSeek: SiteProfile = {
  domain: 'nodeseek.com',
  loginKeys: ['session'],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://www.nodeseek.com/signIn.html',
};

/**
 * Steam Store (steampowered.com) web login guard.
 * Protects `steamLoginSecure` to avoid repeated Steam Guard prompts.
 */
export const profileSteamStore: SiteProfile = {
  domain: 'steampowered.com',
  loginKeys: ['steamLoginSecure'],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://store.steampowered.com/login/',
};

/**
 * Steam Community (steamcommunity.com) web login guard.
 */
export const profileSteamCommunity: SiteProfile = {
  domain: 'steamcommunity.com',
  loginKeys: ['steamLoginSecure'],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://steamcommunity.com/login/home/',
};

import type { SiteProfile } from './index';

/**
 * ChatGPT (chatgpt.com) web login guard.
 * Protects the NextAuth session cookie so logged-out tabs never overwrite a signed-in session.
 */
export const profileChatgpt: SiteProfile = {
  domain: 'chatgpt.com',
  loginKeys: ['__Secure-next-auth.session-token'],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://chatgpt.com/',
};

/**
 * Claude (claude.ai) web login guard.
 * Protects the HttpOnly sessionKey to avoid repeated email magic-link logins across PCs.
 */
export const profileClaude: SiteProfile = {
  domain: 'claude.ai',
  loginKeys: ['sessionKey'],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://claude.ai/login',
};

/**
 * DeepSeek (deepseek.com / chat.deepseek.com) family-wide sync guard.
 */
export const profileDeepseek: SiteProfile = {
  domain: 'deepseek.com',
  loginKeys: [],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://chat.deepseek.com/',
};

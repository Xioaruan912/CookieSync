import type { SiteProfile } from './index';

/**
 * Zhihu (zhihu.com / zhuanlan.zhihu.com) web login guard.
 * Uses the read-only `/api/v4/me` endpoint to verify live login state and account name.
 */
export const profileZhihu: SiteProfile = {
  domain: 'zhihu.com',
  loginKeys: ['z_c0'],
  healthCheck: {
    url: 'https://www.zhihu.com/api/v4/me',
    referrer: 'https://www.zhihu.com/',
    parse: (data, status) => {
      if (status >= 200 && status < 300 && typeof data.id === 'string' && data.id) {
        return {
          state: 'ok',
          userName: typeof data.name === 'string' && data.name ? data.name : undefined,
        };
      }
      const err = data.error as { code?: unknown; message?: unknown } | undefined;
      if (status === 401 || err?.code === 100 || err?.code === 401) {
        return {
          state: 'invalid',
          message: (typeof err?.message === 'string' && err.message) || '知乎报告未登录或会话已失效',
        };
      }
      return {
        state: 'unknown',
        message: status >= 200 && status < 300 ? '知乎返回未知登录状态' : `验证请求返回 HTTP ${status}`,
      };
    },
  },
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://www.zhihu.com/signin',
};

/**
 * Weibo (weibo.com / s.weibo.com / passport.weibo.com) web login guard.
 */
export const profileWeibo: SiteProfile = {
  domain: 'weibo.com',
  loginKeys: ['SUB', 'SUBP'],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://weibo.com/newlogin',
};

/**
 * X / Twitter (x.com) web login guard.
 */
export const profileX: SiteProfile = {
  domain: 'x.com',
  loginKeys: ['auth_token', 'ct0'],
  uaSensitive: false,
  singleSession: false,
  fastSync: true,
  loginPageUrl: 'https://x.com/i/flow/login',
};

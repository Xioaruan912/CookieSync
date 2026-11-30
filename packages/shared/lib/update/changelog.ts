export interface ReleaseNoteHighlight {
  titleZh: string;
  titleEn: string;
  detailZh: string;
  detailEn: string;
}

export interface ReleaseNoteEntry {
  version: string;
  summaryZh: string;
  summaryEn: string;
  highlights: ReleaseNoteHighlight[];
}

export const RELEASE_NOTES: Record<string, ReleaseNoteEntry> = {
  '2.6.7': {
    version: '2.6.7',
    summaryZh: '本次更新全面升级了多端可视化、同步流畅度与登录失效感知体验：',
    summaryEn: 'This update upgrades multi-device visibility, sync responsiveness, and session health alerts:',
    highlights: [
      {
        titleZh: '总览页「设备同步关系图」',
        titleEn: 'Device Sync Topology Graph',
        detailZh: '在总览页一眼看清本机、云端 WebDAV、对端电脑与手机并行槽位的主控/待机关系。',
        detailEn: 'See local PC, WebDAV hub, peer desktop, and parallel mobile slot roles at a glance in Overview.',
      },
      {
        titleZh: 'Adaptations 自动批量验证 & 状态点',
        titleEn: 'Auto-Verify Adapted Sites & Status Dots',
        detailZh: '打开适配页自动并行检测全部站点，标签直接显示红绿状态点；Popup 内也可直接点按复检。',
        detailEn: 'Automatically verifies adapted sites on open with inline status dots and quick Popup checks.',
      },
      {
        titleZh: '首次登录快通道 & 音视频防打断刷新',
        titleEn: 'Fresh Login Fast-Track & Media-Safe Reload',
        detailZh: '任意名单站点新登录 1 秒优先推送；换机同步时跳过正在播放音视频的标签页，静音后再轻刷新。',
        detailEn: 'Expedites fresh auth cookies within ~1s and defers reloading audible video/audio tabs.',
      },
      {
        titleZh: '失效站点图标角标 & 合规版本检测',
        titleEn: 'Expired Session Badge & Native Update Alerts',
        detailZh: '适配站掉登录时工具栏图标立即提示；支持商店原生更新检测、一键重载与本次更新说明弹窗。',
        detailEn: 'Alerts expired sessions on the toolbar badge with native Web Store update checks and release notes.',
      },
      {
        titleZh: '按需脚本注入与权限瘦身',
        titleEn: 'On-Demand Injection & Slimmer Permissions',
        detailZh: '移除全局网页注入，仅在命中同步名单的站点按需运行，零打扰无关网页。',
        detailEn: 'Removed global content script injection; runs strictly on demand for listed sites only.',
      },
    ],
  },
};

export function getReleaseNote(version: string): ReleaseNoteEntry {
  return (
    RELEASE_NOTES[version] || {
      version,
      summaryZh: `CookieSync 已成功更新至 v${version}，带来同步稳定性与体验优化。`,
      summaryEn: `CookieSync has been updated to v${version} with sync stability and UX improvements.`,
      highlights: [
        {
          titleZh: '同步体验与稳定性提升',
          titleEn: 'Sync Reliability & Polish',
          detailZh: '持续优化多端接班同步、登录态健康检测与 WebDAV 网关兼容性。',
          detailEn: 'Improved multi-device handover, session health checks, and WebDAV gateway compatibility.',
        },
      ],
    }
  );
}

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
  '2.7.1': {
    version: '2.7.1',
    summaryZh: '精简弹窗与工具栏角标提示，去掉常驻红色失效告警横幅：',
    summaryEn: 'Simplified Popup and toolbar badge visuals by removing intrusive expired-site red alerts:',
    highlights: [
      {
        titleZh: '移除弹窗失效报错横幅与工具栏 ! 告警角标',
        titleEn: 'Removed Popup Expiry Alert Banner & Toolbar ! Badge',
        detailZh: '打开弹窗不再出现刺眼的红色「等 X 站登录已失效 · 去修复」横幅或工具栏 ! 红标，适配状态保持中性简洁展示。',
        detailEn: 'Removed intrusive red session-expired banners in Popup and the persistent ! badge from the toolbar icon for a cleaner interface.',
      },
    ],
  },
  '2.7.0': {
    version: '2.7.0',
    summaryZh: '新增按站忽略 Cookie、总览一键移除记录、配置打包迁移与新版文档：',
    summaryEn: 'Added per-site cookie ignore rules, one-click site removal in Overview, config backup export/import, and refreshed docs:',
    highlights: [
      {
        titleZh: '单站「忽略指定 Cookie」黑白名单',
        titleEn: 'Per-Site Ignored Cookie Exclusion',
        detailZh: '在总览详情「存储」页或 Popup 高级选项填入 cookie 名称，即可防止深浅色主题、语言等非登录偏好跨机互相覆盖。',
        detailEn: 'Exclude theme/locale cookie names per site in Overview Storage tab or Popup options so devices keep their own UI preferences.',
      },
      {
        titleZh: '总览一键移除云端与本机同步记录',
        titleEn: 'One-Click Remove Site Record in Overview',
        detailZh: '在总览右侧详情即可直接清理不再需要的站点同步记录，自动留存回滚快照且不退出当前浏览器登录态。',
        detailEn: 'Remove unwanted site records straight from Overview inspector with automatic rollback snapshot and intact local login.',
      },
      {
        titleZh: '导出 / 导入脱敏配置备份',
        titleEn: 'Portable Redacted Config Export / Import',
        detailZh: '关于页支持一键导出/导入网站名单、逐站开关与同步偏好（绝不含密码或 Cookie），换浏览器或重装系统秒级恢复。',
        detailEn: 'Export or import allowlist rules, per-site toggles, and preferences from About (zero credentials or cookies) for instant browser migration.',
      },
    ],
  },
  '2.6.16': {
    version: '2.6.16',
    summaryZh: '优化未使用的适配站点状态展示，消除误报红点与弹窗失效提醒：',
    summaryEn: 'Silenced false red alerts for unused adapted sites across Adaptations, Popup, and toolbar badge:',
    highlights: [
      {
        titleZh: '区分「未登录/未使用」与「真实失效」',
        titleEn: 'Separate Unused Sites from Expired Sessions',
        detailZh: '从未登录或未同步过的适配站点显示为中性灰色「未登录 / 未使用」，不再标红、不计入失效数，也不会弹出红色「去修复」提醒或工具栏 ! 角标；仅已使用/已同步站点掉登录时才报警。',
        detailEn: 'Never-used sites stay neutral gray instead of triggering red dots, Popup repair banners, or toolbar ! alerts; only previously active sessions alert when expired.',
      },
    ],
  },
  '2.6.15': {
    version: '2.6.15',
    summaryZh: '修复双机协同下总览拓扑图对端电脑偶尔显示「未接入」的问题：',
    summaryEn: 'Fixed peer desktop sometimes showing as Waiting in the Overview topology graph:',
    highlights: [
      {
        titleZh: '云端租约持久化历史协同设备（peers）',
        titleEn: 'Persistent Peer History in Cloud Lease',
        detailZh: 'CookieSync-lease-v1.json 在双机接班与推送时自动保留对端电脑记录，即使本机接管、推送覆盖或重装更新扩展，总览图仍准确显示对端电脑名称与待机状态。',
        detailEn: 'Retains peer desktop metadata in CookieSync-lease-v1.json across takeovers, pushes, and extension reinstalls so your other PC stays visible.',
      },
    ],
  },
  '2.6.14': {
    version: '2.6.14',
    summaryZh: '修复适配页多站点顶部裁切、非扫码站点按钮文案及 ChatGPT/iCloud/DeepSeek 登录态识别问题：',
    summaryEn: 'Fixed Adaptations clipping with 25 sites, sign-in button labels, and ChatGPT/iCloud/DeepSeek session detection:',
    highlights: [
      {
        titleZh: '适配页重构为单行横向轨道 + 防裁切安全视口',
        titleEn: 'Single-Row Horizontal Deck Rail & Non-Clipping Viewport',
        detailZh: '25 个适配站点改为单行横向滑动轨道并增加翻页器与计数，彻底解决顶部多行换行挤压导致正文状态栏被裁切的问题。',
        detailEn: 'Converted the 25-site pill wall into a single-row horizontal rail with pager controls and safe scrolling, eliminating clipped headers.',
      },
      {
        titleZh: '修复 ChatGPT 分片凭证、iCloud 凭证与无 key 站点检测',
        titleEn: 'Fixed ChatGPT Chunked Cookies, iCloud & Family-Only Checks',
        detailZh: '支持 NextAuth 分片凭证（__Secure-next-auth.session-token.0）；iCloud 改以 X-APPLE-WEBAUTH-USER 精准判定；DeepSeek 与飞书支持本机 Cookie 检测；非扫码站点按钮改为「打开登录页」。',
        detailEn: 'Recognizes chunked NextAuth cookies (.0), uses X-APPLE-WEBAUTH-USER for iCloud, enables local cookie checks for DeepSeek/Feishu, and labels non-QR sites as Open Sign-In Page.',
      },
    ],
  },
  '2.6.13': {
    version: '2.6.13',
    summaryZh: '新增 7 个办公协作、技术社区与游戏平台站点的专项适配与防降级保护：',
    summaryEn: 'Added dedicated session protection & family sync for 7 workspace, tech community, and gaming sites:',
    highlights: [
      {
        titleZh: '飞书与语雀办公协作专项适配',
        titleEn: 'Feishu & Yuque Workspace Adaptation',
        detailZh: '支持飞书租户全子域（*.feishu.cn）家族捕获与语雀 _yuque_session 防降级，扫码登录后 1 秒快同步。',
        detailEn: 'Added full *.feishu.cn tenant subdomain family capture and Yuque _yuque_session anti-downgrade with 1s fast sync.',
      },
      {
        titleZh: 'V2EX、LINUX DO、NodeSeek 与 Steam 双站专项适配',
        titleEn: 'V2EX, LINUX DO, NodeSeek & Steam Adaptation',
        detailZh: '保护核心登录凭证（A2 / _t / session / steamLoginSecure），覆盖 Steam 商店与社区双域，防止未登录态覆盖云端会话并减少 Steam 令牌验证。',
        detailEn: 'Protects core auth cookies (A2 / _t / session / steamLoginSecure) across Steam Store & Community, preventing logged-out overwrites and extra Steam Guard prompts.',
      },
    ],
  },
  '2.6.12': {
    version: '2.6.12',
    summaryZh: '新增 8 个高频 AI、开发效率与社区站点的专项适配与防降级保护：',
    summaryEn: 'Added dedicated session protection & family sync for 8 popular AI, developer, and social sites:',
    highlights: [
      {
        titleZh: 'AI 三巨头专项适配（ChatGPT / Claude / DeepSeek）',
        titleEn: 'AI Trio Adaptation (ChatGPT / Claude / DeepSeek)',
        detailZh: 'ChatGPT 与 Claude 加入内置白名单并开启核心凭证防降级与 1 秒快同步，DeepSeek 支持全子域家族同步。',
        detailEn: 'Added ChatGPT & Claude to built-in allowlist with anti-downgrade guards and 1s fast sync; full subdomain sync for DeepSeek.',
      },
      {
        titleZh: 'GitHub、Notion、知乎、微博与 X（Twitter）专项适配',
        titleEn: 'GitHub, Notion, Zhihu, Weibo & X Adaptation',
        detailZh: '全面补齐跨子域 Cookie 捕获、强 2FA/邮箱码防降级与 1 秒快同步；知乎同步支持只读在线用户名体检。',
        detailEn: 'Added family-wide cookie capture, anti-downgrade guards, and fast sync; Zhihu also supports read-only live session checks.',
      },
    ],
  },
  '2.6.11': {
    version: '2.6.11',
    summaryZh: '新增 iCloud（国际区与中国区）专项适配与全子域登录态同步：',
    summaryEn: 'Added dedicated iCloud (Global & China) session adaptation and subdomain family sync:',
    highlights: [
      {
        titleZh: 'iCloud 国际区与云上贵州双区适配',
        titleEn: 'iCloud Global & China (icloud.com / icloud.com.cn)',
        detailZh: '内置加入白名单，支持全子域家族 Cookie 捕获与恢复、核心 Apple WebAuth 凭证防降级保护，以及登录后 1 秒快通道同步。',
        detailEn: 'Added to built-in allowlist with subdomain family capture, anti-downgrade guard for Apple WebAuth cookies, and 1s fresh-login fast sync.',
      },
    ],
  },
  '2.6.10': {
    version: '2.6.10',
    summaryZh: '本次更新面向 Chrome 应用商店正式上架做了全面细节打磨与闭环完善：',
    summaryEn: 'This update polishes Chrome Web Store readiness, bilingual consistency, and key UX loops:',
    highlights: [
      {
        titleZh: '版本检测严格以 Chrome 应用商店为准',
        titleEn: 'Store-Only Update Detection',
        detailZh: '仅在应用商店正式推送新版本时提示更新，不再因 GitHub 提前发布而误报。',
        detailEn: 'Only reports updates live on the Chrome Web Store, eliminating premature GitHub tag alerts.',
      },
      {
        titleZh: 'Popup 跨站失效提醒闭环 & 加密强口令防呆',
        titleEn: 'Cross-Site Expiry Alerts & Encryption Guardrails',
        detailZh: '任意适配站掉登录时在任意网页点开弹窗均可一眼看到并直达修复；加密空密码提醒并支持一键生成 20 位强口令。',
        detailEn: 'Surface expired adapted sites from any tab in Popup; warn on empty encryption passwords with one-click 20-char generator.',
      },
      {
        titleZh: '侧边栏、右键菜单与快捷键全量双语化',
        titleEn: 'Full Bilingual SidePanel, Menus & Shortcuts',
        detailZh: '补齐侧边栏、右键菜单、快捷键描述及隐私政策的中英双语支持，并优化更新弹窗高度与留白。',
        detailEn: 'Completed EN/ZH support across SidePanel, context menus, shortcuts, and Privacy Policy, with refined modal spacing.',
      },
      {
        titleZh: '总览详情页一键暂停 / 恢复自动同步',
        titleEn: 'Per-Site Auto Toggles in Overview',
        detailZh: '在总览右侧详情即可直接开关单个网站的自动推送与拉取，无需切换页面。',
        detailEn: 'Toggle auto-push and auto-pull directly from the Overview site inspector.',
      },
    ],
  },
  '2.6.9': {
    version: '2.6.9',
    summaryZh: '本次更新聚焦高频操作的顺手度、排错效率与防呆提醒：',
    summaryEn: 'This update sharpens everyday responsiveness, diagnostics, and guardrails:',
    highlights: [
      {
        titleZh: '右键一键加入绿钩反馈 & 即时入队',
        titleEn: 'Context-Menu ✓ Feedback & Instant Queue',
        detailZh: '右键将当前网站加入同步名单后，图标闪亮绿色 ✓ 并自动把当前登录态加入首次上传队列。',
        detailEn: 'Adding a site via right-click flashes a green ✓ badge and queues its session immediately.',
      },
      {
        titleZh: 'WebDAV 人话排错诊断 & 未保存防丢',
        titleEn: 'Human-Friendly WebDAV Diagnostics & Unsaved Guard',
        detailZh: '401/403/404/412 及网络失败直接给出针对性排查建议；配置未保存时提供醒目标记与离开提醒。',
        detailEn: 'Translates WebDAV errors into clear fixes and warns before leaving unsaved edits.',
      },
      {
        titleZh: '从已打开标签页一键加名单 & 总览最近动态',
        titleEn: 'Quick Add Open Tabs & Recent Activity Feed',
        detailZh: '自定义名单可直接点选当前打开的网页加入；总览新增「动态」弹窗，按时间倒序查看推拉流水并直达站点。',
        detailEn: 'One-click add unlisted open tabs and inspect the latest push/pull timeline in Overview.',
      },
      {
        titleZh: '数字键 1–6 切页 & 一键复制脱敏诊断',
        titleEn: '1–6 Section Shortcuts & Redacted Diagnostics',
        detailZh: '设置页支持按 1–6 快速切换 6 大视图；关于页可一键复制不含密码与 Cookie 的诊断摘要。',
        detailEn: 'Press 1–6 to jump across settings tabs and copy safe redacted diagnostics from About.',
      },
    ],
  },
  '2.6.8': {
    version: '2.6.8',
    summaryZh: '本次更新全面升级了多端可视化、同步流畅度与日常快捷手感：',
    summaryEn: 'This update upgrades multi-device visibility, sync responsiveness, and everyday polish:',
    highlights: [
      {
        titleZh: '总览页「设备同步关系图」与键盘导航',
        titleEn: 'Device Sync Topology Graph & Keyboard Nav',
        detailZh: '一眼看清本机、WebDAV、对端电脑与手机槽位关系；支持 / 搜索、←/→ 翻页与 ↑/↓ 选站。',
        detailEn: 'See local PC, WebDAV hub, peer desktop, and mobile slot roles; navigate with /, ←/→, and ↑/↓.',
      },
      {
        titleZh: 'Adaptations 自动批量验证 & 失效图标角标',
        titleEn: 'Auto-Verify Adapted Sites & Expired Session Badge',
        detailZh: '打开适配页自动并行验证并显示标签状态点；掉登录时工具栏角标与 Popup 同步提示。',
        detailEn: 'Auto-verifies adapted sites with status dots, toolbar badge alerts, and inline Popup checks.',
      },
      {
        titleZh: '首次登录快通道、音视频延迟刷新与断网自动补传',
        titleEn: 'Fresh Login Fast-Track, Media-Safe Reload & Online Retry',
        detailZh: '新登录 1 秒优先上云；跳过正在播音视频的标签页防打断；断网/切代理恢复后自动静默补传。',
        detailEn: 'Expedites fresh logins in ~1s, defers reloading audible tabs, and auto-retries on reconnect.',
      },
      {
        titleZh: '配对码盲贴自动识别 & 快捷键绿勾反馈',
        titleEn: 'Smart Pairing Paste & Shortcut ✓ Feedback',
        detailZh: '把配对口令直接粘进 WebDAV 地址框即可一键填完；快捷键推拉成功后图标闪亮绿色 ✓。',
        detailEn: 'Paste pairing codes straight into the WebDAV URL field; shortcuts flash a green ✓ badge.',
      },
      {
        titleZh: '按需脚本注入与首次安装 3 步引导',
        titleEn: 'On-Demand Injection & 3-Step Welcome Guide',
        detailZh: '移除全局网页注入，仅在名单内站点按需运行；新安装与版本更新均提供简洁一次性引导。',
        detailEn: 'Runs strictly on demand for listed sites, with one-time Welcome and What’s New guides.',
      },
    ],
  },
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

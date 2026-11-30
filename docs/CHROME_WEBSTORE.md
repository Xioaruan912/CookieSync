# Chrome Web Store 上架与发布指南（`main` 分支）

本分支（`main`）为 CookieSync 唯一扩展主分支，专用于自动构建 **Chrome 应用商店（Chrome Web Store）** 合规安装包：

- `chrome-extension/manifest.js` 默认开启 Web Store 模式（**不写入 `key` 字段**）。
- 推送到 `main` 分支后，GitHub Actions 会自动运行全量校验，确保 ZIP 不含 `key`、`downloads`、`activeTab`、全局 `content_scripts` 与 `eval()`，且 4 档标准 RGBA PNG 图标齐全，自动发布到 GitHub Release **`v<version>`**（附件 `CookieSync-webstore-<version>.zip`）。

---

## 本地验证构建商店包

```bash
__WEBSTORE__=true node scripts/workspace.mjs verify --output /tmp/cookiesync-verify-out
```

上传 GitHub Release 发布的 `CookieSync-webstore-<version>.zip` 至 Chrome Web Store 开发者后台即可。

---

## 商店详情页文案参考（Store Listing）

### 英文（English）
- **Title**: `CookieSync · Private WebDAV Session Sync`
- **Summary**: `Sync Cookies, LocalStorage, and IndexedDB across your browsers via your private WebDAV server.`
- **Description**:
  > CookieSync keeps your website login sessions seamlessly synchronized across your own desktop browsers using your private WebDAV server (Jianguoyun, Nextcloud, OpenList, AList, etc.) — with zero third-party relay servers.
  >
  > Key features:
  > - Direct private WebDAV sync with optional AES-256-GCM end-to-end encryption
  > - Automatic dual-PC active/standby handover (single-writer protection prevents session conflicts)
  > - Strict allowlist-based auto-discovery with on-demand script injection (never injects globally)
  > - One-click QR / pairing code setup across devices
  > - Read-only session health checks & one-click QR repair for adapted sites
  > - Media-safe deferred reload (never interrupts playing video or audio tabs)
  > - Full bilingual UI (English / 简体中文) and light/dark themes

### 中文（简体中文）
- **名称**：`CookieSync · 登录状态同步`
- **简述**：`通过私人 WebDAV 网盘在多台电脑间无感同步网站登录态（Cookie / LocalStorage / IndexedDB），支持端到端加密与双机自动交接。`

---

## 商店隐私审核表单参考（Privacy Practices）

### 1. 隐私权政策链接（Privacy Policy URL）

```text
https://github.com/Xioaruan912/CookieSync/blob/main/PRIVACY.md
```

### 2. 单一用途说明（Single Purpose Description）

```text
Syncs user-selected website login sessions (Cookies, LocalStorage, and optional SessionStorage/IndexedDB) across the user's own browsers via their private WebDAV server with optional AES-256-GCM end-to-end encryption.
```

### 3. 权限使用理由（Permission Justifications）

| 权限 | 说明（可直接粘贴至英文表单） |
| --- | --- |
| `cookies` & `<all_urls>` | Read and restore login cookies for user-selected allowlisted websites, connect to the user's self-configured WebDAV server, and run read-only session health checks on adapted sites. |
| `storage` | Store user preferences, site sync allow/deny rules, WebDAV connection settings, and local session health status. |
| `tabs` | Identify the active site in Popup/context menu, detect open tabs for allowlisted sites, defer reloads on audible media tabs, and discard idle single-session tabs on standby devices to prevent session kicks. |
| `scripting` | Inject the web-storage bridge strictly on demand for allowlisted sites to read and restore LocalStorage/SessionStorage/IndexedDB (no global content scripts are used). |
| `alarms` / `idle` | Schedule periodic background sync checks and detect 90-second user inactivity for single-active-device handover. |
| `sidePanel` / `contextMenus` | Provide the Cookie inspection side panel and right-click menu to add the current site to the sync allowlist. |

> Note: Off-store `downloads` permission, `activeTab`, global `content_scripts`, `web_accessible_resources`, and `manifest.key` are completely removed on `main`. All extension bundles are statically verified to contain zero `eval()` or `new Function()` calls.

### 4. 远程代码（Remote Code）

选择 **No — I am not using remote code**：所有扩展脚本均随安装包本地打包，不动态加载外部 JS。

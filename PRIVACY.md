# Privacy Policy / 隐私说明

> English version first for Chrome Web Store review, followed by the Chinese version below.

---

## English

CookieSync synchronizes website login sessions (Cookies, LocalStorage, and optional SessionStorage / IndexedDB) across your own browsers using **your own private WebDAV server**. CookieSync operates no cloud servers, collects no analytics or telemetry, and never sells or shares user data with any third party.

### 1. What Data Is Handled
- **Site session data**: Cookies and enabled web storage (LocalStorage, and optional SessionStorage / IndexedDB) strictly for websites within the bundled allowlist or your explicit custom allowlist.
- **No broad scraping**: Unlisted sites are never automatically captured or synced. Incognito windows are never captured.
- **Site rules & preferences**: Your allowlist overrides, sync preferences, and device handover metadata.

### 2. Where Data Is Stored & Transmitted
- **Direct WebDAV transfer only**: Session snapshots travel directly between your browser and the WebDAV endpoint you configure. No GitHub Gist, Cloudflare KV, Google Drive, or third-party relay servers are used.
- **Optional end-to-end encryption**: When AES-256-GCM encryption is enabled, session data is encrypted locally before upload so your WebDAV provider only stores ciphertext. Without encryption enabled, Protobuf/Base64 encoding does not provide confidentiality.
- **Configuration sync**: Allowlist overrides and general preferences sync through `chrome.storage.sync` by default, or optionally via `CookieSync-config-v1.json` in your WebDAV folder (which never contains Cookies, WebDAV credentials, or your encryption password). WebDAV credentials stay local unless you explicitly opt in to syncing them via Chrome Sync.
- **On-demand page access (`scripting`)**: Content scripts are never injected globally across all websites; they run strictly on demand on allowlisted sites when reading or restoring web storage.
- **Read-only session health checks**: For adapted sites (`my.115.com`, `pan.baidu.com`, `pan.quark.cn`, `api.bilibili.com`, `www.zhihu.com`), CookieSync performs read-only account status checks using that site's own cookies on demand, after restore, or periodically on the active PC (silent while standby). For 115 QR re-login, it communicates directly with official `qrcodeapi.115.com` / `passportapi.115.com` endpoints.
- **Updates**: The Chrome Web Store edition relies on Chrome Web Store's native update mechanism, does not request the `downloads` permission, and only performs a read-only release version check when explicitly triggered or as a fallback.

### 3. User Control
- You can pause automatic sync globally or per site, edit allowlist rules, disable LocalStorage/SessionStorage/IndexedDB capture, or clear local data at any time.
- Uninstalling CookieSync removes all local browser extension storage. Files already stored on your private WebDAV server remain under your control and can be deleted there directly.

---

## 中文

CookieSync 通过**你自己的私人 WebDAV 网盘**在你的多台浏览器之间同步网站登录状态（Cookie、LocalStorage，以及可选的 SessionStorage / IndexedDB）。本扩展不设任何自建中转服务器，不采集遥测或行为数据，也不会向任何第三方出售或共享用户数据。

### 1. 数据范围
- 默认仅自动发现内置常见站点名单及用户自定义名单内、普通窗口访问过的 HTTP(S) 网站；名单外网站与无痕窗口不会被自动捕获或同步。
- 名单外的旧站点和待传队列会自动暂停后台收发，本地与云端已有数据保留，手动操作仍可使用。

### 2. 存储与传输
- **私人 WebDAV 直传**：同步数据仅在你的浏览器与所配置的 WebDAV 地址之间直传。扩展不向 GitHub、Cloudflare 或 Google Drive 传输任何同步数据。
- **可选端到端加密**：开启 AES-256-GCM 加密后，数据在本机加密后再上传，网盘仅保存密文；未开启加密时，Protobuf 与 Base64 不提供保密性。
- **配置与凭据**：网站规则与通用偏好默认随 Chrome Sync 同步，也可选择写入 WebDAV 目录下的 `CookieSync-config-v1.json`（该文件绝不含 Cookie、WebDAV 密码或加密密码）。WebDAV 凭据默认仅保存在本机，除非你主动开启同步。
- **按需脚本注入（`scripting`）**：扩展不向全部网页全局注入内容脚本，仅在名单内网站需要读写页面存储时按需注入。
- **只读登录态体检**：对已适配站点（`my.115.com`、`pan.baidu.com`、`pan.quark.cn`、`api.bilibili.com`、`www.zhihu.com`），仅在手动验证、恢复后或主控电脑定期检查（待机静默）时调用对应网站的只读用户信息接口；115 扫码修复仅直连官网 `qrcodeapi.115.com` 与 `passportapi.115.com`，绝不调用会踢出其他设备的 SSO 端点。
- **应用商店更新**：Chrome 应用商店版由商店托管自动更新，不申请 `downloads` 权限。

### 3. 用户控制
- 你可以随时调整自动同步开关、逐站暂停推送或拉取、管理网站名单或关闭高级存储同步。
- 卸载扩展会清除本机扩展存储；你私人 WebDAV 中的备份文件与历史版本由你自己管理和清理。
- 请只同步你自己的账号，切勿使用公共共享目录保存登录数据。

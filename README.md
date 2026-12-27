# 拾记 · 专注番茄钟（静态站点）

## 在线地址（2026-12-26 已上线并实测）

- GitHub Pages：<https://wanghaaoming.github.io/pomodoro-timer/>
- Cloudflare Pages：<https://pomodoro-timer-8zc.pages.dev/>

仓库：<https://github.com/wanghaaoming/pomodoro-timer> （`main` 为源码；`gh-pages` 分支为站点根目录，供 Pages 发布）

原 EdgeOne Pages 站点（`https://pomodoro-timer-gck6ehq3.edgeone.run`）的静态版本，已改托管到 GitHub Pages / Cloudflare Pages。

## 目录结构

```
index.html        整个站点（单文件：HTML + 内联 CSS + 内联 JS，无任何外部依赖）
functions/api/state.js  Cloudflare Pages Functions：云端同步接口（GET/POST /api/state?code=）
wrangler.jsonc    Cloudflare Pages 配置（静态输出目录 + KV 绑定 SYNC_STATE）
.nojekyll         关闭 GitHub Pages 的 Jekyll 处理
screenshots/      本地实测截图
deploy.sh         一键部署脚本（GitHub Pages + Cloudflare Pages）
```

站点是纯静态单文件：没有 CSS/JS/字体等外部资源，页面路径无相对路径引用，因此放在仓库根目录或子目录都能正常访问。

## 云端同步（已恢复，2026-12-26）

原站用 EdgeOne Pages 云函数 + Blob 做「同步码」跨设备同步，迁到纯静态托管后曾被停用。
现在已在 Cloudflare Pages 上补齐 **Pages Functions + Workers KV**，`functions/api/state.js` 提供接口：

- `GET /api/state?code=XXXX` → `{ data, updatedAt }`（尚无数据时返回 `{ data: null, updatedAt: 0 }`）
- `POST /api/state?code=XXXX`，body `{ data, updatedAt }` → `{ ok:true, updatedAt }`；
  若云端版本更新则返回 `{ conflict:true, existing:{ data, updatedAt } }`，由客户端 `mergeState` 合并后回推
- 同步码限 4–32 位 `A-Z0-9_-`，作为 KV 键 `state:<code>`；接口带 `Access-Control-Allow-Origin: *`，
  因此 GitHub Pages 那份也能跨域调用同一个接口

KV 绑定：`wrangler.jsonc` 中 `kv_namespaces` → `SYNC_STATE`（id `bce201cdef2247c3bccb309c47f62b43`）。

用法：

1. 电脑 A 打开站点 → 右上角同步胶囊 → 设置 → 「一键开启云端同步」，自动生成 8 位同步码并连接。
2. 电脑 B 打开同一站点 → 输入同一个同步码 → 点「连接」，待办 / 灵感 / 历史即自动双向同步。
3. 之后每 20 秒自动拉取一次云端更新；点「立即同步」可立刻上推，「从云端合并」强制拉取合并。

接口基址在 `index.html` 中自动判断：Cloudflare Pages 同源用相对路径 `/api/state`；
GitHub Pages（`*.github.io`）用绝对地址 `https://pomodoro-timer-8zc.pages.dev/api/state`。

其余功能（计时、开始/暂停/重置/跳过、专注—短休息—长休息切换、待办、灵感日记、统计与历史、导入导出备份、设置）保持原样，数据同时存在浏览器 localStorage 与云端。

## 访问口令锁（2026-12-27）

两个线上站点现在都需要输入访问口令才能打开（初始口令由使用者线下分发，不写在公开仓库里；可在设置里随时改）。

实现方式（纯前端，不改服务端接口）：

- 口令哈希存浏览器 localStorage（`salt + '|' + 口令` 的 SHA-256，随机盐），
  解锁状态另存一份 token 在本机；**换设备 / 清缓存需要重新输入**。
- 未解锁时：`<html>` 带 `locked` 类，整站内容（`.app` / 弹窗 / toast）不渲染也不可操作，
  主程序 `boot()` 根本不会启动；只有锁页可见可交互。
- 设置面板新增「访问口令」一栏：填「当前口令」+「新口令（4-32位）」即可修改，本机立即生效。
- 口令哈希会跟着云端同步状态一起走（`cloudPayload().lock`），所以**其他设备同步后会被要求重新输入**；
  另外设置面板提供「设备链接」（URL `#lock=` 片段，只含哈希、不含明文口令），
  换设备时用该链接打开、再输入口令即可解锁，无需服务端鉴权。
- 校验用内置的纯 JS SHA-256（不依赖 WebCrypto，便于跨环境），因此**这只是访问门槛，不是加密保护**。

## 本地自测

```bash
python -m http.server 8765   # 在本目录
# 打开 http://127.0.0.1:8765/
```

实测（无头 Edge，CDP 驱动）：计时 25:00 → 开始 → 24:58 → 暂停 → 重置 → 25:00；控制台错误 0；失败请求 0。
截图见 `screenshots/`。

## 部署

### GitHub Pages

```bash
gh auth login            # 需要你先登录
gh repo create pomodoro-timer --public --source=. --remote=origin --push
gh api -X POST repos/{owner}/{repo}/pages -f source[branch]=main -f source[path]=/   # 或在仓库 Settings → Pages 里选 main / root
```

也可以纯用网页设置：Settings → Pages → Source 选 `main` 分支、目录选 `/ (root)`。

### Cloudflare Pages

```bash
npx wrangler login      # 需要你先登录
npx wrangler kv namespace create SYNC_STATE      # 一次性；把返回的 id 填进 wrangler.jsonc
npx wrangler pages project create pomodoro-timer
npx wrangler pages deploy . --project-name pomodoro-timer --branch main
```

部署完成后地址为 `https://<project-subdomain>.pages.dev`（本项目为 `pomodoro-timer-8zc.pages.dev`）。
注意：`functions/` 目录会被 Pages 自动打包成 Functions，不要用 `wrangler deploy`（那会建成 Workers，且国内无法直连 workers.dev）。

### 两条路都行

```bash
bash deploy.sh
```

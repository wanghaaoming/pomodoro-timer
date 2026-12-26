# 拾记 · 专注番茄钟（静态站点）

## 在线地址（2026-12-26 已上线并实测）

- GitHub Pages：<https://wanghaaoming.github.io/pomodoro-timer/>
- Cloudflare Pages：<https://pomodoro-timer-8zc.pages.dev/>

仓库：<https://github.com/wanghaaoming/pomodoro-timer> （`main` 为源码；`gh-pages` 分支为站点根目录，供 Pages 发布）

原 EdgeOne Pages 站点（`https://pomodoro-timer-gck6ehq3.edgeone.run`）的静态版本，已改托管到 GitHub Pages / Cloudflare Pages。

## 目录结构

```
index.html        整个站点（单文件：HTML + 内联 CSS + 内联 JS，无任何外部依赖）
.nojekyll         关闭 GitHub Pages 的 Jekyll 处理
screenshots/      本地实测截图
deploy.sh         一键部署脚本（GitHub Pages + Cloudflare Pages）
```

站点是纯静态单文件：没有 CSS/JS/字体等外部资源，页面路径无相对路径引用，因此放在仓库根目录或子目录都能正常访问。

## 与原站的差异（唯一功能改动）

原站有一个 EdgeOne Pages 云函数 `cloud-functions/api/state.js`（用 EdgeOne Makers Blob 做「同步码」跨设备同步）。
GitHub Pages 与 Cloudflare Pages 都是纯静态托管，没有服务端函数，因此**云端同步已停用**：

- 同步相关按钮会提示「本站为静态托管，不支持云端同步；数据已保存在本机浏览器」，不会发起任何网络请求（无 404、无控制台报错）。
- 其余功能（计时、开始/暂停/重置/跳过、专注—短休息—长休息切换、待办、灵感日记、统计与历史、导入导出备份、设置）全部保持原样，数据存在浏览器 localStorage。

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
npx wrangler pages project create pomodoro-timer
npx wrangler pages deploy . --project-name pomodoro-timer --branch main
```

部署完成后地址为 `https://<project>.pages.dev`。

### 两条路都行

```bash
bash deploy.sh
```

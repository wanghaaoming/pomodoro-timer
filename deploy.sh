#!/usr/bin/env bash
# 一键部署：GitHub Pages + Cloudflare Pages（静态单文件站点）
# 需要先登录：gh auth login  /  npx wrangler login
set -e
cd "$(dirname "$0")"
REPO=pomodoro-timer

echo "== GitHub Pages =="
if ! gh auth status >/dev/null 2>&1; then
  echo "gh 未登录，请先运行: gh auth login"; exit 1
fi
if ! gh repo view "$REPO" >/dev/null 2>&1; then
  gh repo create "$REPO" --public --source=. --remote=origin --push
fi
git push -u origin HEAD
# 开启 Pages：gh-pages 分支 + 根目录
OWNER_REPO=$(gh repo view --json owner,name -q '.owner.login + "/" + .name')
# 把站点根目录发布到 gh-pages 分支
git subtree push --prefix . gh-pages 2>/dev/null || true
gh api -X POST "repos/$OWNER_REPO/pages" \
  -f source[branch]=gh-pages -f source[path]=/ >/dev/null 2>&1 || \
  gh api -X PUT "repos/$OWNER_REPO/pages" \
  -f source[branch]=gh-pages -f source[path]=/ >/dev/null
echo "Pages 状态: $(gh api "repos/$OWNER_REPO/pages" -q '.html_url + " | " + .status')"

echo "== Cloudflare Pages =="
# 注意：wrangler v4 的 pages deploy 行为有变，这里固定用 v3（可正常创建 *.pages.dev 项目）
npx --yes wrangler@3 pages project create "$REPO" --production-branch=main >/dev/null 2>&1 || true
npx --yes wrangler@3 pages deploy . --project-name "$REPO" --branch main

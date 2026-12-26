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
# 开启 Pages：main 分支 + 根目录
gh api -X POST "repos/$(gh repo view --json owner,name -q '.owner.login + "/" + .name')/pages" \
  -f source[branch]=main -f source[path]=/ >/dev/null 2>&1 || \
  gh api -X PUT "repos/$(gh repo view --json owner,name -q '.owner.login + "/" + .name')/pages" \
  -f source[branch]=main -f source[path]=/ >/dev/null
echo "Pages 状态: $(gh api "repos/$(gh repo view --json owner,name -q '.owner.login + "/" + .name')/pages" -q '.html_url + " | " + .status')"

echo "== Cloudflare Pages =="
npx --yes wrangler pages project create "$REPO" >/dev/null 2>&1 || true
npx --yes wrangler pages deploy . --project-name "$REPO" --branch main

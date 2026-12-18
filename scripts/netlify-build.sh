#!/usr/bin/env bash
# Netlify build: the site and the admin (admin/) use the shared hub with file: dependencies
#   ../rajesh-hub  (@rajesh-hub/tokens, web-growth; the admin's ui, print, supabase-kit)
# Netlify only checks out this repo, so clone it next to it first. Box maths are in packages/box-core (this repo).
# For private repos set GITHUB_TOKEN (read-only, fine-grained) in Netlify's environment variables.
# HUB_REF picks a branch (default: the repo's default branch).
set -euo pipefail
cd "$(dirname "$0")/.."

clone() { # url dir ref
  local url="$1" dir="$2" ref="${3:-}"
  [ -d "$dir/.git" ] && { echo "using existing $dir"; return; }
  if [ -n "${GITHUB_TOKEN:-}" ]; then url="${url/https:\/\//https://x-access-token:${GITHUB_TOKEN}@}"; fi
  git clone --depth 1 ${ref:+--branch "$ref"} "$url" "$dir"
}
# Netlify no longer lets a build create folders beside the repo (/opt/build/rajesh-hub: "Permission denied", Dec 2026),
# so on Netlify the hub goes inside the repo, .hub/rajesh-hub (git-ignored; not under /tmp: Astro then mistakes the
# /tmp/... path for a page address), and the file: dependencies are pointed there for this build only.
# Locally (../rajesh-hub) nothing changes.
HUB="${HUB:-}"
if [ -z "$HUB" ]; then
  if [ -n "${NETLIFY:-}" ]; then HUB=.hub/rajesh-hub; else HUB=../rajesh-hub; fi
fi
clone https://github.com/yuvarajeshsp-cloud/rajesh-hub.git "$HUB" "${HUB_REF:-}"
if [ "$HUB" != "../rajesh-hub" ]; then
  # npm wants relative paths in its lock files: from the repo (and from admin/) to the hub
  rel="$(node -e 'console.log(require("path").relative(process.argv[1], process.argv[2]))' "$PWD" "$HUB")"
  rel_admin="$(node -e 'console.log(require("path").relative(process.argv[1], process.argv[2]))' "$PWD/admin" "$HUB")"
  sed -i.bak -e "s#\"\.\./rajesh-hub/#\"${rel}/#g" -e "s#file:\.\./rajesh-hub/#file:${rel}/#g" package.json package-lock.json
  sed -i.bak -e "s#\"\.\./\.\./rajesh-hub/#\"${rel_admin}/#g" -e "s#file:\.\./\.\./rajesh-hub/#file:${rel_admin}/#g" admin/package.json admin/package-lock.json
  rm -f package.json.bak package-lock.json.bak admin/package.json.bak admin/package-lock.json.bak
  echo "hub: $HUB (file: dependencies pointed there for this build: $rel, admin $rel_admin)"
fi
export HUB

npm ci || npm install
npm test
npm run build
# Honey Packers admin at /admin/ (same Supabase project as the shop).
bash scripts/build-admin.sh

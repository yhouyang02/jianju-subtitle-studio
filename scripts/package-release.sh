#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
version="v$(node -p "require('./package.json').version")"
out="dist"
mkdir -p "$out"
offline="jianju-$version-offline.zip"
web="jianju-$version-web.zip"
npm test
npm run build
git diff --exit-code -- jianju.html
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
zip -q -X "$tmp/$offline" jianju.html launch-jianju.command LICENSE
(cd web && zip -q -X "$tmp/$web" index.html jianju.svg styles.css app.js engine.js history.js timing.js timing-ui.js)
(cd "$tmp" && shasum -a 256 "$offline" "$web" > SHA256SUMS.txt && shasum -a 256 -c SHA256SUMS.txt)
mv "$tmp/$offline" "$tmp/$web" "$tmp/SHA256SUMS.txt" "$out/"

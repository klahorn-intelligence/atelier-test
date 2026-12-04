#!/usr/bin/env bash
# Construction unique : site/ -> dist/ ; injecte le SHA du commit et écrit version.json
set -euo pipefail
SHA="${GITHUB_SHA:-$(git rev-parse HEAD 2>/dev/null || echo local)}"
rm -rf dist
mkdir -p dist
sed "s/__SHA__/${SHA}/g" site/index.html > dist/index.html
HASH="$(sha256sum dist/index.html | cut -d' ' -f1)"
BUILT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
printf '{"sha":"%s","index_sha256":"%s","built_at":"%s"}\n' "$SHA" "$HASH" "$BUILT" > dist/version.json
echo "Construit : sha=${SHA} index_sha256=${HASH}"

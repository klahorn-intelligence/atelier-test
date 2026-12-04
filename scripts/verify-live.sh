#!/usr/bin/env bash
# Contrôle après publication : la version en ligne doit être le paquet testé (dist/)
# Usage : scripts/verify-live.sh https://<compte>.github.io/atelier-test
set -euo pipefail
BASE="${1%/}"
EXPECTED_SHA="$(sed -E 's/.*"sha":"([^"]+)".*/\1/' dist/version.json)"
EXPECTED_HASH="$(sed -E 's/.*"index_sha256":"([^"]+)".*/\1/' dist/version.json)"
for i in $(seq 1 20); do
  LIVE="$(curl -fsSL "${BASE}/version.json?t=$(date +%s)" || true)"
  LIVE_SHA="$(echo "$LIVE" | sed -E 's/.*"sha":"([^"]+)".*/\1/')"
  if [ "$LIVE_SHA" = "$EXPECTED_SHA" ]; then break; fi
  sleep 15
done
LIVE_HASH="$(curl -fsSL "${BASE}/index.html?t=$(date +%s)" | sha256sum | cut -d' ' -f1)"
echo "Attendu : sha=${EXPECTED_SHA} index_sha256=${EXPECTED_HASH}"
echo "En ligne : sha=${LIVE_SHA} index_sha256=${LIVE_HASH}"
if [ "$LIVE_SHA" = "$EXPECTED_SHA" ] && [ "$LIVE_HASH" = "$EXPECTED_HASH" ]; then
  echo "verify-live : CONFORME"
else
  echo "verify-live : NON CONFORME"; exit 1
fi

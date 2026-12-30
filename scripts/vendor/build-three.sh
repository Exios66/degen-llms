#!/usr/bin/env bash
# Rebuild docs/vendor/three.bundle.js from the pinned npm release. The site ships
# this file so neither the casino nor the RPG depends on a CDN at runtime.
set -euo pipefail
THREE_VERSION="${THREE_VERSION:-0.188.0}"
ESBUILD_VERSION="${ESBUILD_VERSION:-0.25.0}"
ROOT="$(cd -- "$(dirname "$0")/../.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
cp "$ROOT/scripts/vendor/three-entry.js" "$WORK/entry.js"
(cd "$WORK" && npm init -y >/dev/null && npm install --silent --no-audit --no-fund "three@$THREE_VERSION")
npx --yes "esbuild@$ESBUILD_VERSION" "$WORK/entry.js" --bundle --format=esm --minify --target=es2020 \
  --legal-comments=none --banner:js="/* three.js r${THREE_VERSION#0.} — MIT License, Copyright 2010-2026 three.js authors — https://threejs.org/license ; with the meshopt decoder of meshoptimizer — MIT License, Copyright 2016-2026 Arseny Kapoulkine */" \
  --outfile="$ROOT/docs/vendor/three.bundle.js"
ls -la "$ROOT/docs/vendor/three.bundle.js"

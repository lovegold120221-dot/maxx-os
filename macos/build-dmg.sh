#!/usr/bin/env bash
set -euo pipefail

if [[ "$(uname)" != "Darwin" ]]; then
  echo "Building a native macOS .dmg requires macOS (or the included GitHub Actions workflow)."
  exit 1
fi

cd "$(dirname "$0")"
npm install
npm run build:mac
echo "Done! Your DMG installer is in macos/release/."

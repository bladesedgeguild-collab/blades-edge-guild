#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DL="$ROOT/public/downloads"
mkdir -p "$DL"

cd "$ROOT/addon"
zip -r "$DL/BladesEdge-Addon.zip" BladesEdge -x "*.DS_Store"

cd "$ROOT/companion"
zip -r "$DL/BladesEdge-Companion.zip" . -x "*.DS_Store" -x "config.local.ps1"

echo "Packaged $DL/BladesEdge-Addon.zip and $DL/BladesEdge-Companion.zip"
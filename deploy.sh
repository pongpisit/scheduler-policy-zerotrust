#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
config="${1:-wrangler.jsonc}"
exec npm run deploy -- --config "$config"

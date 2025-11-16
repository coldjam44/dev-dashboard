#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export NODE_ENV=production
# Run the package.json 'start' script (next start) and pass port
exec npm run start -- -p 49160

#!/usr/bin/env bash
# Helper script to always run Next dev on port 49160
set -euo pipefail
cd "$(dirname "$0")"
export PORT=49160
# Use npm run dev which already sets PORT in package.json; export keeps it consistent
exec npm run dev -s

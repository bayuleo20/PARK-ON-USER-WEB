#!/usr/bin/env bash
# Menyalin api/openapi.yaml dari repo backend lalu men-generate tipe client.
# Pemakaian:
#   ./scripts/sync-openapi.sh                      # ambil dari ../PARK-ON-BACKEND
#   ./scripts/sync-openapi.sh /path/ke/backend     # folder repo backend lain
#   ./scripts/sync-openapi.sh --github [ref]       # ambil dari GitHub (default main)
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ "${1:-}" == "--github" ]]; then
  ref="${2:-main}"
  curl -fsSL "https://raw.githubusercontent.com/bayuleo20/PARK-ON-BACKEND/${ref}/api/openapi.yaml" -o api/openapi.yaml
else
  src="${1:-../PARK-ON-BACKEND}"
  cp "${src}/api/openapi.yaml" api/openapi.yaml
fi

# Repo ini publik: alamat server internal (IP privat) di bagian servers diganti localhost.
sed -i.bak -E '/^  - url: http:\/\/(10|172\.(1[6-9]|2[0-9]|3[01])|192\.168)\./{s#^  - url: .*#  - url: http://localhost:8080#;n;s#^    description: .*#    description: Backend lokal#;}' api/openapi.yaml
rm -f api/openapi.yaml.bak

npx openapi-typescript api/openapi.yaml -o src/api/schema.d.ts
grep -m1 '^  version:' api/openapi.yaml

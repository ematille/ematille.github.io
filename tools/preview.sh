#!/bin/bash
# Builds .preview/ the way GitHub Pages will serve ematille.com, then serves it on http://localhost:8080
#   home repo at /            (minus worker/, tests/, tools/)
#   Scheme's site/ at /scheme/
#   Imprint's dist-site/ at /imprint/ (IMPRINT_SITE=... to override)
# Usage: tools/preview.sh [path-to-scheme-site]   (default ~/Developer/Scheme/site)
set -euo pipefail
HOME_REPO="$(cd "$(dirname "$0")/.." && pwd)"
SCHEME_SITE="${1:-$HOME/Developer/Scheme/site}"
OUT="$HOME_REPO/.preview"
[ -d "$SCHEME_SITE" ] || { echo "No Scheme site at $SCHEME_SITE"; exit 1; }
rm -rf "$OUT"
mkdir -p "$OUT/scheme"
rsync -a --exclude '.git' --exclude '.preview' --exclude 'worker' --exclude 'tests' --exclude 'tools' --exclude 'node_modules' --exclude '.DS_Store' "$HOME_REPO/" "$OUT/"
rsync -a --exclude '.DS_Store' --exclude 'test' --exclude 'CNAME' "$SCHEME_SITE/" "$OUT/scheme/"
IMPRINT_SITE="${IMPRINT_SITE:-$HOME/Developer/imprint/dist-site}"
if [ -d "$IMPRINT_SITE" ]; then mkdir -p "$OUT/imprint" && rsync -a --exclude '.DS_Store' "$IMPRINT_SITE/" "$OUT/imprint/"; else echo "No Imprint build at $IMPRINT_SITE (run npm run site in the Imprint folder)"; fi
echo "Preview built in $OUT"
exec python3 -m http.server 8080 -d "$OUT"

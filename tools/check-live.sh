#!/bin/bash
# Checks the live ematille.com after the switch-over. Read-only (curl). Exit code 1 on any FAIL.
# Usage: tools/check-live.sh [votes-worker-url]
BASE="${BASE:-https://ematille.com}"; VOTES="${1:-}"; FAILS=0
ok()   { echo "PASS  $1"; }
bad()  { echo "FAIL  $1"; FAILS=$((FAILS+1)); }
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$1"; }
for p in / /scheme/ /scheme/app/ /imprint/ /imprint/app/ /imprint/app/help/privacy.html /privacy.html /shared/bar.js /shared/bar.css /data/tools.json /js/forward.js /app/sw.js; do
  c=$(code "$BASE$p"); [ "$c" = 200 ] && ok "$p 200" || bad "$p $c"
done
body=$(curl -s --max-time 15 "$BASE/app/"); [[ "$body" == *"/scheme/app/"* ]] && ok "/app/ forwards to /scheme/app/" || bad "/app/ forwarding page"
[[ "$(curl -s --max-time 15 "$BASE/app/sw.js")" == *"unregister"* ]] && ok "/app/sw.js is the retirement worker" || bad "/app/sw.js content"
[[ "$(curl -s --max-time 15 "$BASE/imprint/")" == *"ematille-bar"*"Open Imprint"* ]] && ok "/imprint/ is the real Imprint page with the bar" || bad "/imprint/ content"
read -r c loc < <(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' --max-time 15 https://www.ematille.com/)
[[ "$c" == 301 && "$loc" == https://ematille.com/* ]] && ok "www 301 → apex" || bad "www $c $loc"
c=$(curl -sL -o /dev/null -w '%{http_code}' --max-time 60 https://github.com/ematille/scheme-site/releases/latest/download/Scheme-mac.zip)
[ "$c" = 200 ] && ok "old Mac download link 200" || bad "old Mac download link $c"
if [ -n "$VOTES" ]; then
  h=$(curl -s -D - -o /dev/null --max-time 15 -H 'Origin: https://ematille.com' "$VOTES/ideas")
  [[ "$h" == *" 200"* && "$h" == *"ccess-control-allow-origin: https://ematille.com"* ]] && ok "votes /ideas 200 with CORS" || bad "votes /ideas CORS"
  [[ "$(curl -s --max-time 15 "$BASE/")" == *"$VOTES"* ]] && ok "home page points at $VOTES" || bad "home page still has the placeholder vote URL"
fi
echo; [ $FAILS = 0 ] && echo "All checks passed." || { echo "$FAILS check(s) failed."; exit 1; }

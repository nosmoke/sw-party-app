#!/bin/bash
# runs every test before a version is tagged: tests/smoke, tests/features, tests/bugs (each file on its own; see tests/README.md)
# usage: bash tools/test.sh            – everything
#        bash tools/test.sh bugs        – only the files whose path contains "bugs"
cd "$(dirname "$0")/../tests" || exit 2
[ -d node_modules/playwright ] || npm install --silent --no-audit --no-fund >/dev/null 2>&1 || { echo "לא הצלחתי להתקין את playwright"; exit 2; }
bash ../tools/build.sh || { echo "הבנייה נכשלה"; exit 2; }
rm -rf shots; mkdir -p shots
pass=0; fail=0; failed=()
for f in $(ls smoke/*.test.js features/*.test.js bugs/*.test.js 2>/dev/null | grep -- "${1:-}"); do
  out=$(timeout 600 node "$f" 2>&1); code=$?
  if [ $code -eq 0 ]; then pass=$((pass+1)); echo "✓ $f — $(echo "$out" | tail -1 | sed 's/^✓ //')"
  else fail=$((fail+1)); failed+=("$f"); echo "✗ $f"; echo "$out" | grep -E "✗|Error|error" | head -15 | sed 's/^/    /'; fi
done
echo
echo "סיכום: $pass קבצים עברו, $fail נכשלו. צילומי מסך: tests/shots/"
[ $fail -eq 0 ] || { printf 'נכשלו:\n'; printf '  %s\n' "${failed[@]}"; exit 1; }

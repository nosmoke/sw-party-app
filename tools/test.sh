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
  # each file at most ${SW_TEST_TIMEOUT:-300} seconds; SW_TEST_VERBOSE=1 prints every check as it runs (GitHub does)
  out=$(mktemp)
  if [ -n "$SW_TEST_VERBOSE" ]; then echo "▶ $f"; timeout "${SW_TEST_TIMEOUT:-300}" node "$f" 2>&1 | tee "$out" | sed 's/^/    /'; code=${PIPESTATUS[0]}
  else timeout "${SW_TEST_TIMEOUT:-300}" node "$f" >"$out" 2>&1; code=$?; fi
  if [ $code -eq 0 ]; then pass=$((pass+1)); echo "✓ $f — $(tail -1 "$out" | sed 's/^✓ //')"
  else fail=$((fail+1)); failed+=("$f"); [ $code -eq 124 ] && echo "✗ $f – נעצר אחרי ${SW_TEST_TIMEOUT:-300} שניות" || echo "✗ $f"
    [ -z "$SW_TEST_VERBOSE" ] && grep -E "✗|Error|error" "$out" | head -15 | sed 's/^/    /'; fi
  rm -f "$out"
done
echo
echo "סיכום: $pass קבצים עברו, $fail נכשלו. צילומי מסך: tests/shots/"
[ $fail -eq 0 ] || { printf 'נכשלו:\n'; printf '  %s\n' "${failed[@]}"; exit 1; }

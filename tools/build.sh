#!/bin/bash
# builds the site page (index.html, for GitHub Pages + Firebase) from src/app.html and tools/ext-head.html, inside this repository
set -e
cd "$(dirname "$0")/.."
H='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style>'
I='<link rel="icon" href="logo-32.png" sizes="32x32" type="image/png"><link rel="icon" href="logo-192.png" sizes="192x192" type="image/png"><link rel="apple-touch-icon" href="apple-touch-icon.png">'
{ printf '%s<title>אפליקציית החבורה</title>%s\n' "$H" "$I"; cat tools/ext-head.html; printf '</head><body>\n'; cat src/app.html; printf '\n</body></html>\n'; } > index.html
touch .nojekyll
# version.json: the running app compares it with its own APP_VERSION and offers to update (see verCheck in src/app.html)
python3 - <<'PY'
import re, json
s=open("src/app.html",encoding="utf-8").read()
v=re.search(r'const APP_VERSION="([^"]+)"',s).group(1)
m=re.search(r'const RELEASES=\[\s*\["([^"]+)","((?:[^"\\]|\\.)*)"\]',s)
note=json.loads('"'+m.group(2)+'"') if m and m.group(1)==v else ""
json.dump({"v":v,"note":note},open("version.json","w",encoding="utf-8"),ensure_ascii=False)
PY

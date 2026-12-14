#!/bin/sh
# Download Tiro Devanagari Sanskrit (SIL Open Font License) woff2 subsets for embedding.
# Usage: sh fetch_font.sh <out-dir>
set -e
OUT="$1"
UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
curl -s -A "$UA" "https://fonts.googleapis.com/css2?family=Tiro+Devanagari+Sanskrit&display=swap" -o "$OUT/tiro.css"
grep -o 'https://fonts.gstatic.com/[^)]*\.woff2' "$OUT/tiro.css" > "$OUT/tiro-urls.txt"
grep -B1 -o '/\* [a-z-]* \*/' "$OUT/tiro.css" > "$OUT/tiro-subsets.txt" || true
n=0
while read -r url; do
  n=$((n + 1))
  curl -s "$url" -o "$OUT/tiro-$n.woff2"
done < "$OUT/tiro-urls.txt"
ls -la "$OUT"

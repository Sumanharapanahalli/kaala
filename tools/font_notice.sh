#!/bin/sh
# Print the copyright (nameID 0), licence (13) and licence URL (14) of the embedded font files.
set -e
pip install --quiet --no-cache-dir fonttools brotli
for f in /font/tiro-3.woff2 /font/tiro-deva-mantras.woff2; do
  ttx -q -t name -o - "$f" | grep -A1 -E 'nameID="(0|13|14)" platformID="3"' | grep -v -E 'namerecord|^--' | sed 's/^ *//'
done

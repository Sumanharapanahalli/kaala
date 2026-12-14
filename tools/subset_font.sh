#!/bin/sh
# Subset the Devanagari woff2 to the glyphs the mantras use. Run in python:3.11-slim with the font dir at /font.
set -e
pip install --quiet --no-cache-dir fonttools brotli
pyftsubset /font/tiro-1.woff2 --text-file=/font/mantra-text.txt --layout-features='*' --flavor=woff2 \
  --output-file=/font/tiro-deva-mantras.woff2
ls -la /font/tiro-deva-mantras.woff2

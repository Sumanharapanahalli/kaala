#!/bin/sh
# Fetch astronomy-engine (MIT) into /out. Run inside node:20-slim with app/vendor mounted at /out.
set -e
cd /tmp
npm pack astronomy-engine --silent
tar xzf astronomy-engine-*.tgz
ls package
cp package/astronomy.browser.min.js package/astronomy.js package/package.json package/README.md /out/
ls -la /out

#!/bin/sh
# Profile bench.js and print the functions that take the most time (developer check).
# Run: sh /app/test/profile.sh   (inside the node:20-slim container, app mounted at /app)
node --cpu-prof --cpu-prof-dir=/tmp/prof /app/test/bench.js > /dev/null
node /app/test/profile_summary.js /tmp/prof

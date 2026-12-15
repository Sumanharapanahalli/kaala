#!/bin/sh
# Every check, in order; stops at the first failure.
# Run inside node:20-slim with the repo at /app:  sh /app/test/run_all.sh
set -e
export TZ=Pacific/Kiritimati # an unusual device zone, so a time-zone leak shows up
node /app/test/compare.js       # JS engine vs the Python reference (Swiss Ephemeris), activities add up
node /app/test/timing_check.js  # dasha to five levels and Panchanga changes vs Swiss Ephemeris
node /app/test/lite_check.js    # lite day plans (year, finder) equal full plans; day packing
node /app/test/vedic_check.js   # sixteen divisional charts vs XALEN at every boundary; eclipses vs the catalogue
node /app/test/agent_check.js   # agent tools equal the engine; MCP over stdio; no birth details in answers
node /app/test/rules_check.js   # docs/rules.json matches the engine
node /app/test/privacy_check.js # no personal details in tracked files
echo "ALL CHECKS PASS"

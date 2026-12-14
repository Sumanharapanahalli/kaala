// docs/rules.json must match the engine. If this fails, run: node /app/tools/export_rules.js
const fs = require('fs');
const { rules, file } = require('../tools/export_rules.js');
const now = `${JSON.stringify(rules(), null, 1)}\n`, saved = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
console.log(now === saved ? 'docs/rules.json matches the engine' : 'FAIL: docs/rules.json is stale; run node /app/tools/export_rules.js');
process.exit(now === saved ? 0 : 1);

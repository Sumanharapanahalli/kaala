#!/usr/bin/env node
// Kaala's agent tools from a shell, for agents without MCP: prints JSON on stdout, errors on stderr (exit 1).
//   node agent/cli.js list
//   node agent/cli.js find_dates '{"activity":"travel","length_days":7,"within_days":120}'
// The profile is read from KAALA_PROFILE or personal.json.
'use strict';
const { loadProfile, createKaala, TOOLS } = require('./kaala.js');

const [tool, json] = process.argv.slice(2);
if (!tool || tool === 'list' || tool === '--help') {
  process.stdout.write(`${JSON.stringify(TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })), null, 1)}\n`);
} else {
  try {
    const args = json ? JSON.parse(json) : {};
    process.stdout.write(`${JSON.stringify(createKaala(loadProfile()).call(tool, args), null, 1)}\n`);
  } catch (e) {
    process.stderr.write(`kaala: ${e.message}\n`);
    process.exitCode = 1;
  }
}

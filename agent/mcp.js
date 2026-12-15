#!/usr/bin/env node
// Kaala as an MCP server over stdio: newline-delimited JSON-RPC 2.0, no dependencies. It answers both the initialize
// handshake (MCP 2024-11-05 to 2025-11-25) and the stateless 2026-07-28 flow (server/discover, per-request _meta).
// Only protocol messages go to stdout; anything else goes to stderr. The profile is read from KAALA_PROFILE or personal.json.
'use strict';
const readline = require('readline');
const { loadProfile, createKaala, TOOLS, INSTRUCTIONS, UserError } = require('./kaala.js');

const LEGACY = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'], MODERN = ['2026-07-28'], VERSION = 'io.modelcontextprotocol/protocolVersion';
const INFO = { name: 'kaala', title: 'Kaala', version: '1.0.0', description: 'Vedic (Jyotish) timing for the user, computed locally from their birth chart' };
const listed = TOOLS.map(({ name, title, description, inputSchema }) => ({ name, title, description, inputSchema }));
let kaala = null; // made on the first call, so a missing profile comes back as a tool error rather than a crash

function handle(msg) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return msg && msg.id !== undefined ? fail(msg.id, -32600, 'Invalid request') : null;
  if (msg.id === undefined) return null; // notifications (notifications/initialized and the like) need no answer
  const asked = msg.params && msg.params._meta && msg.params._meta[VERSION], modern = asked !== undefined;
  if (modern && !MODERN.includes(asked)) return fail(msg.id, -32022, 'Unsupported protocol version', { supported: [...MODERN, ...LEGACY], requested: asked });
  const done = result => ({ jsonrpc: '2.0', id: msg.id, result: modern ? { resultType: 'complete', ...result } : result });
  switch (msg.method) {
    case 'initialize': {
      const want = msg.params && msg.params.protocolVersion;
      return done({ protocolVersion: LEGACY.includes(want) ? want : LEGACY[0], capabilities: { tools: {} }, serverInfo: INFO, instructions: INSTRUCTIONS });
    }
    case 'server/discover':
      return done({ supportedVersions: [...MODERN, ...LEGACY], capabilities: { tools: {} }, instructions: INSTRUCTIONS, _meta: { 'io.modelcontextprotocol/serverInfo': INFO } });
    case 'ping':
      return done({});
    case 'tools/list':
      return done({ tools: listed });
    case 'tools/call': {
      const name = msg.params && msg.params.name;
      if (!TOOLS.some(t => t.name === name)) return fail(msg.id, -32602, `Unknown tool: ${name}`);
      try {
        if (!kaala) kaala = createKaala(loadProfile());
        const out = kaala.call(name, msg.params.arguments);
        return done({ content: [{ type: 'text', text: JSON.stringify(out) }], structuredContent: out, isError: false });
      } catch (e) {
        if (!(e instanceof UserError)) process.stderr.write(`kaala: ${e.stack || e}\n`);
        return done({ content: [{ type: 'text', text: e instanceof UserError ? e.message : `Kaala failed: ${e.message}` }], isError: true });
      }
    }
    default:
      return fail(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}
function fail(id, code, message, data) { return { jsonrpc: '2.0', id, error: { code, message, ...(data ? { data } : {}) } }; }

const send = reply => { if (reply) process.stdout.write(`${JSON.stringify(reply)}\n`); };
readline.createInterface({ input: process.stdin, terminal: false }).on('line', line => {
  if (!line.trim()) return;
  let msg;
  try { msg = JSON.parse(line); } catch { send(fail(null, -32700, 'Parse error')); return; }
  if (Array.isArray(msg)) { const out = msg.map(handle).filter(Boolean); if (out.length) send(out); } else send(handle(msg));
});

// The agent tools (agent/): answers equal the engine's, the shared finder keeps its rules, bad input is refused,
// no answer carries the birth details, and a real MCP session over stdio works in both protocol eras. Fictional sample chart.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const JE = require('../src/engine.js'), { createKaala, KEYS, TOOLS } = require('../agent/kaala.js'), { SAMPLE, LONDON } = require('./sample.js');
const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const profile = { birth: SAMPLE.birth, birthLat: SAMPLE.lat, birthLon: SAMPLE.lon, lat: LONDON.lat, lon: LONDON.lon, tz: LONDON.tz };
const NOW = Date.parse('2026-12-16T10:00:00Z'), K = createKaala(profile, { now: () => NOW }), loc = { lat: LONDON.lat, lon: LONDON.lon, tz: LONDON.tz };
const N = JE.natalChart({ birth: SAMPLE.birth, lat: SAMPLE.lat, lon: SAMPLE.lon }), outputs = [];
const call = (name, args) => { const out = K.call(name, args); outputs.push(JSON.stringify(out)); return out; };

// answers equal the engine's
const pl = JE.dayPlan(N, loc, '2026-12-17'), day = call('day_summary', { date: '2026-12-17', detail: true });
ok(JSON.stringify(day.areas) === JSON.stringify(pl.avg), 'day_summary areas differ from dayPlan');
for (const a of JE.ACTS) ok(day.activities[a.k].score === pl.actAvg[a.k] && day.activities[a.k].bestTime === pl.actBest[a.k].label, `day_summary ${a.k} differs from dayPlan`);
const slot = pl.slots.find(s => s.start >= pl.lo && s.end <= pl.hi), iso = ms => new Date(ms).toISOString();
const ranked = call('rank_times', { activity: 'talks', candidates: [{ start: iso(slot.start), end: iso(slot.end) }, { start: '2026-12-17T07:00', end: '2026-12-17T08:00' }] });
ok(ranked.ranked.find(r => r.index === 0).score === slot.acts.talks, 'rank_times: one whole slot should score as that slot');
ok(/^2026-12-17T07:00:00\+00:00$/.test(ranked.ranked.find(r => r.index === 1).start), 'rank_times: a local time should come back as RFC 3339 with the offset');
const best = call('best_windows', { activity: 'study', date: '2026-12-17', count: 2 });
ok(best.windows.length === 2 && best.windows[0].score >= best.windows[1].score && best.dayScore === pl.actAvg.study, 'best_windows order or day score');
const found = call('find_dates', { activity: 'travel', length_days: 7, within_days: 60, from: '2026-12-20' });
const dates = Array.from({ length: 60 }, (_, i) => JE.addDays('2026-12-20', i));
const direct = JE.findStretches({ dates, values: dates.map(d => JE.unpackDay(JE.packDay(JE.dayPlan(N, loc, d, { lite: true }))).raw.travel), len: 7, key: 'travel', planOf: d => JE.dayPlan(N, loc, d), now: NOW });
ok(JSON.stringify(found.picks.map(p => p.from)) === JSON.stringify(direct.picks.map(w => dates[w.i])), 'find_dates differs from the shared finder on the same values');
for (const t of ['now', 'periods', 'chart', 'activities']) call(t, {});
ok(call('periods', { date: '2026-12-17' }).vimshottari.length === 5, 'periods: five Vimshottari levels');

// early, late and overnight times are scored like any other; spans run forwards; nothing pins down the birth moment
const edge = call('rank_times', { activity: 'talks', candidates: [{ start: '2026-12-17T06:00', end: '2026-12-17T07:00' }, { start: '2026-12-17T23:15', end: '2026-12-18T00:15' }] });
ok(edge.ranked.every(r => r.score !== null && r.outsideWakingHours === true && r.verdict !== 'unknown'), 'rank_times must score early and late times that slots cover');
const night = call('rank_times', { activity: 'talks', candidates: [{ start: '2026-12-17T02:00', end: '2026-12-17T03:00' }, { start: '2026-12-17T23:30', end: '2026-12-18T00:30' }] }).ranked;
ok(night.some(r => r.verdict === 'unknown' && r.score === null && r.note) && night.some(r => r.score !== null && r.scoredFraction > 0 && r.scoredFraction < 1), 'rank_times: the small hours are unknown with a reason; a partly scored span says how much');
for (const t of ['2026-12-16T02:00:00Z', '2026-12-16T06:30:00Z', '2026-12-16T22:30:00Z']) {
  const at = Date.parse(t), n = createKaala(profile, { now: () => at }).call('now', {});
  ok(n.slot ? Date.parse(n.slot.start) <= at + 60e3 && at < Date.parse(n.slot.end) : Boolean(n.note), `now at ${t}: the slot must contain the time, or say why there is none`);
}
ok(day.timeline.every(s => Date.parse(s.start) < Date.parse(s.end)), 'the detail timeline must run forwards');
ok(/^\d{4}-\d{2}-\d{2}$/.test(call('periods', {}).year.started), 'periods: the year start is a date only');
ok(!/"degree"/.test(JSON.stringify(call('chart', {}))), 'chart: signs only, no degrees');

// the shared finder's rules on synthetic days: strained days, the first day, non-overlap
const stub = d => ({ actBest: { travel: { start: Date.parse(`${d}T12:00:00Z`), label: '12:00–14:00' } }, actAvg: { travel: 70 }, reason: { moon: [] }, slots: [] });
const syn = (values, len) => JE.findStretches({ dates: values.map((_, i) => JE.addDays('2030-01-01', i)), values, len, key: 'travel', planOf: stub, now: 0 }).picks.map(p => p.i);
ok(JSON.stringify(syn([70, 70, 38, 70, 70, 70, 70, 70, 70, 70], 3)) === JSON.stringify([3, 6]), 'finder: a strained day must keep short stretches out');
ok(syn([38, 80, 80], 1).every(i => i !== 0), 'finder: a strained first day is never picked');
ok(syn(Array(30).fill(60).map((v, i) => (i === 10 ? 38 : v)), 14).length > 0, 'finder: long stays allow one strained day a week');

// bad input is refused with a clear message
for (const [name, args] of [['day_summary', { date: '2026-13-01' }], ['day_summary', { date: '16/12/2026' }], ['rank_times', { activity: 'nap', candidates: [] }],
  ['rank_times', { activity: 'talks', candidates: [{ start: 'tomorrow', end: 'later' }] }], ['find_dates', { activity: 'travel', within_days: 5000 }],
  ['best_windows', { activity: 'study', place: { lat: 80, lon: 0, tz: 'UTC' } }], ['nope', {}]]) {
  let refused = false;
  try { K.call(name, args); } catch (e) { refused = e.constructor.name === 'UserError'; }
  ok(refused, `${name} ${JSON.stringify(args)} should be refused`);
}

// a real MCP session over stdio: the initialize era, then the 2026-07-28 stateless era
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kaala-')), file = path.join(tmp, 'profile.json');
fs.writeFileSync(file, JSON.stringify(profile));
const meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {} };
const lines = [
  { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } } },
  { jsonrpc: '2.0', method: 'notifications/initialized' },
  { jsonrpc: '2.0', id: 2, method: 'tools/list' },
  ...TOOLS.map((t, i) => ({ jsonrpc: '2.0', id: 10 + i, method: 'tools/call', params: { name: t.name, arguments: t.inputSchema.required.includes('activity') ? { activity: 'talks', ...(t.name === 'rank_times' ? { candidates: [{ start: '2027-01-05T10:00', end: '2027-01-05T11:00' }] } : {}) } : {} } })),
  { jsonrpc: '2.0', id: 30, method: 'tools/call', params: { name: 'day_summary', arguments: { date: 'soon' } } },
  { jsonrpc: '2.0', id: 31, method: 'tools/call', params: { name: 'nope', arguments: {} } },
  { jsonrpc: '2.0', id: 40, method: 'server/discover', params: { _meta: meta } },
  { jsonrpc: '2.0', id: 41, method: 'tools/call', params: { _meta: meta, name: 'activities', arguments: {} } },
  { jsonrpc: '2.0', id: 42, method: 'tools/list', params: { _meta: { ...meta, 'io.modelcontextprotocol/protocolVersion': '2099-01-01' } } },
].map(m => JSON.stringify(m)).join('\n') + '\nnot json\n';
const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'agent', 'mcp.js')], { input: lines, env: { ...process.env, KAALA_PROFILE: file }, encoding: 'utf8', timeout: 120000 });
const replies = run.stdout.trim().split('\n').map(l => JSON.parse(l)), by = Object.fromEntries(replies.map(r => [r.id, r]));
outputs.push(run.stdout);
ok(by[1] && by[1].result.protocolVersion === '2025-06-18' && by[1].result.instructions && by[1].result.capabilities.tools, 'initialize reply');
ok(by[2] && by[2].result.tools.length === TOOLS.length && by[2].result.tools.every(t => t.inputSchema && t.inputSchema.type === 'object'), 'tools/list reply');
TOOLS.forEach((t, i) => { const r = by[10 + i]; ok(r && r.result && r.result.isError === false && JSON.parse(r.result.content[0].text) && r.result.structuredContent, `tools/call ${t.name}: ${r && JSON.stringify(r).slice(0, 200)}`); });
ok(by[30] && by[30].result.isError === true, 'a bad date should come back as isError, not a protocol error');
ok(by[31] && by[31].error && by[31].error.code === -32602, 'an unknown tool is a protocol error');
ok(by[40] && by[40].result.resultType === 'complete' && by[40].result.supportedVersions.includes('2026-07-28'), 'server/discover reply');
ok(by[41] && by[41].result.resultType === 'complete' && by[41].result.isError === false, 'a 2026-07-28 tools/call reply');
ok(by[42] && by[42].error && by[42].error.code === -32022, 'an unsupported version is refused with -32022');
ok(replies.some(r => r.id === null && r.error && r.error.code === -32700), 'a line that is not JSON gets a parse error');
ok(!replies.some(r => r.id === undefined), 'notifications get no reply');
const cli = spawnSync(process.execPath, [path.join(__dirname, '..', 'agent', 'cli.js'), 'find_dates', '{"activity":"study","within_days":10}'], { env: { ...process.env, KAALA_PROFILE: file }, encoding: 'utf8' });
ok(cli.status === 0 && JSON.parse(cli.stdout).picks, `cli: ${cli.stderr}`);
outputs.push(cli.stdout);
fs.rmSync(tmp, { recursive: true });

// no answer carries the birth details
const all = outputs.join('\n');
for (const secret of [SAMPLE.birth, SAMPLE.birth.slice(0, 10), String(SAMPLE.lat), String(SAMPLE.lon)]) ok(!all.includes(secret), `an answer contains the birth detail ${secret}`);

console.log(`agent tools: ${TOOLS.length} tools agree with the engine and the shared finder, bad input refused, MCP over stdio in both protocol eras, CLI works, no birth details in ${outputs.length} answers`);
fails.forEach(f => console.log('  FAIL:', f));
process.exit(fails.length ? 1 : 0);

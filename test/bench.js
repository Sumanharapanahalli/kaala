// Where does a day's computation spend its time? (developer check)
// Run: node /app/test/bench.js
const JE = require('../src/engine.js');
const { sidLon, ascSid, at } = JE._internal;
const { SAMPLE, LONDON } = require('./sample.js');
const N = JE.natalChart(SAMPLE), loc = LONDON;
const time = (label, n, fn) => { const t = process.hrtime.bigint(); for (let i = 0; i < n; i++) fn(i); const ms = Number(process.hrtime.bigint() - t) / 1e6; console.log(`${label.padEnd(34)} ${(ms / n).toFixed(4)} ms each, ${ms.toFixed(0)} ms total`); };
for (let i = 0; i < 5; i++) JE.dayPlan(N, loc, JE.addDays('2027-01-01', i)); // warm up
time('dayPlan', 30, i => JE.dayPlan(N, loc, JE.addDays('2027-02-01', i)));
time('dayPlan lite', 60, i => JE.dayPlan(N, loc, JE.addDays('2027-02-01', i), { lite: true }));
const t0 = Date.parse('2027-02-01T00:00:00Z');
time('ascSid (720 per day today)', 2000, i => ascSid(at(t0 + i * 120000), loc.lat, loc.lon));
time('sidLon Moon', 2000, i => sidLon('Moon', at(t0 + i * 60000)));
time('sidLon Saturn', 2000, i => sidLon('Saturn', at(t0 + i * 60000)));
time('at()', 2000, i => at(t0 + i * 60000));

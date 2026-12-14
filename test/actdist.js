// How widely do activity scores spread? Day averages and slot scores over many days (developer check).
// Run: node /app/test/actdist.js 2026-12-13 120
const JE = require('../src/engine.js');
const { SAMPLE, LONDON } = require('./sample.js');
const N = JE.natalChart(SAMPLE), loc = LONDON;
const start = process.argv[2] || '2026-12-13', n = +(process.argv[3] || 120);
const day = {}, slot = {};
for (const a of JE.ACTS) { day[a.k] = []; slot[a.k] = []; }
for (let i = 0; i < n; i++) {
  const pl = JE.dayPlan(N, loc, JE.addDays(start, i));
  for (const a of JE.ACTS) { day[a.k].push(pl.actAvg[a.k]); for (const s of pl.slots) slot[a.k].push(s.acts[a.k]); }
}
const pct = (xs, f) => Math.round(100 * xs.filter(f).length / xs.length);
console.log('activity'.padEnd(26), 'day: min mean max  >=65% <=40% <=45% | slot: min max >=65% <=40%');
for (const a of JE.ACTS) {
  const d = day[a.k], s = slot[a.k], mean = d.reduce((x, y) => x + y, 0) / d.length;
  console.log(a.name.padEnd(26), `     ${String(Math.min(...d)).padStart(3)} ${mean.toFixed(0).padStart(4)} ${String(Math.max(...d)).padStart(3)}  ${String(pct(d, x => x >= 65)).padStart(5)} ${String(pct(d, x => x <= 40)).padStart(5)} ${String(pct(d, x => x <= 45)).padStart(5)} |       ${String(Math.min(...s)).padStart(3)} ${String(Math.max(...s)).padStart(3)} ${String(pct(s, x => x >= 65)).padStart(5)} ${String(pct(s, x => x <= 40)).padStart(5)}`);
}

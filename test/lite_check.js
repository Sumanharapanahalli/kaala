// Lite day plans (used for months, years and the finder) must give exactly the full plan's scores.
// Days cover both clock changes in London and a second city. Run: node /app/test/lite_check.js
const JE = require('../src/engine.js');
const { SAMPLE, LONDON, NEW_YORK } = require('./sample.js');
const N = JE.natalChart(SAMPLE);
const cases = [[LONDON, '2027-03-15', 30], [LONDON, '2027-10-20', 20], [NEW_YORK, '2027-03-01', 15]];
let days = 0, msFull = 0, msLite = 0;
const fails = [];
for (const [loc, start, n] of cases) for (let i = 0; i < n; i++) {
  const d = JE.addDays(start, i);
  let t = Date.now(); const full = JE.dayPlan(N, loc, d); msFull += Date.now() - t;
  t = Date.now(); const lite = JE.dayPlan(N, loc, d, { lite: true }); msLite += Date.now() - t;
  days++;
  for (const c of JE.CATS) if (full.avg[c] !== lite.avg[c] || full.raw.areas[c] !== lite.raw.areas[c]) fails.push(`${loc.tz} ${d} ${c}`);
  for (const a of JE.ACTS) if (full.actAvg[a.k] !== lite.actAvg[a.k] || full.raw.acts[a.k] !== lite.raw.acts[a.k]) fails.push(`${loc.tz} ${d} ${a.k}`);
  // what the year keeps on the device: shown values exactly, unrounded values to 0.05
  const u = JE.unpackDay(JE.packDay(lite));
  for (const c of JE.CATS) if (u.shown[c] !== full.avg[c] || Math.abs(u.raw[c] - Math.min(129.5, Math.max(0, full.raw.areas[c]))) > 0.051) fails.push(`${loc.tz} ${d} pack ${c}`);
  for (const a of JE.ACTS) if (u.shown[a.k] !== full.actAvg[a.k] || Math.abs(u.raw[a.k] - Math.min(129.5, Math.max(0, full.raw.acts[a.k]))) > 0.051) fails.push(`${loc.tz} ${d} pack ${a.k}`);
}
console.log(`lite vs full over ${days} days: ${fails.length ? fails.length + ' differences' : 'identical'}; full ${(msFull / days).toFixed(1)} ms/day, lite ${(msLite / days).toFixed(1)} ms/day`);
fails.slice(0, 10).forEach(f => console.log('  FAIL:', f));
process.exit(fails.length ? 1 : 0);

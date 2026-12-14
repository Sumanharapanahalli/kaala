// Offline calibration of the activity scores (developer tool, not part of the app).
// Samples many birth charts and two years of days each; prints, per activity, the mean day score over all
// chart-days and the spread of the per-chart means. An activity whose mean sits away from 50 on every chart
// is biased by the formula; one that moves with the chart is astrology.
//   node /app/tools/calibrate.js raw [charts] [stepDays]  measures uncalibrated scores and prints ACT_CAL for engine.js
//   node /app/tools/calibrate.js check [charts] [stepDays] measures the shipped scores (expect mean ~50, sd ~ACT_SD)
const JE = require('../src/engine.js');
const MODE = process.argv[2] || 'check', K = +(process.argv[3] || 40), STEP = +(process.argv[4] || 6);
const { ACT_CAL, ACT_SD } = JE._internal;
if (MODE === 'raw') for (const k in ACT_CAL) ACT_CAL[k] = [50, ACT_SD]; // identity: score = 50 + raw points
let seed = 7;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const places = [{ lat: 53.35, lon: -6.26, tz: 'Europe/Dublin' }, { lat: 28.61, lon: 77.21, tz: 'Asia/Kolkata' },
  { lat: 40.71, lon: -74.01, tz: 'America/New_York' }, { lat: -33.87, lon: 151.21, tz: 'Australia/Sydney' }];
const charts = [];
for (let i = 0; i < K; i++) {
  const ms = Date.UTC(1950, 0, 1) + rnd() * (Date.UTC(2005, 0, 1) - Date.UTC(1950, 0, 1));
  charts.push({ birth: new Date(Math.round(ms / 60000) * 60000).toISOString(), lat: -35 + rnd() * 95, lon: -120 + rnd() * 260 });
}
const all = {}, perChart = {};
for (const a of JE.ACTS) { all[a.k] = []; perChart[a.k] = []; }
charts.forEach((c, i) => {
  const N = JE.natalChart(c), loc = places[i % places.length], sums = {};
  let days = 0;
  for (let d = 0; d < 730; d += STEP) {
    const pl = JE.dayPlan(N, loc, JE.addDays('2026-01-01', d));
    if (!pl.slots.length) continue;
    days++;
    for (const a of JE.ACTS) { all[a.k].push(pl.actAvg[a.k]); sums[a.k] = (sums[a.k] || 0) + pl.actAvg[a.k]; }
  }
  for (const a of JE.ACTS) perChart[a.k].push(sums[a.k] / days);
});
const mean = xs => xs.reduce((x, y) => x + y, 0) / xs.length;
const sd = xs => { const m = mean(xs); return Math.sqrt(mean(xs.map(x => (x - m) ** 2))); };
const pct = (xs, f) => Math.round(100 * xs.filter(f).length / xs.length);
console.log(`${MODE}: ${K} charts x ${Math.ceil(730 / STEP)} days`);
console.log('activity'.padEnd(26), 'mean   sd | chart means min..max | >=65% <=40%');
let worst = 0;
for (const a of JE.ACTS) {
  const xs = all[a.k], pc = perChart[a.k];
  worst = Math.max(worst, pct(xs, x => x >= 65), pct(xs, x => x <= 40));
  console.log(a.name.padEnd(26), `${mean(xs).toFixed(1).padStart(4)} ${sd(xs).toFixed(1).padStart(4)} | ${Math.min(...pc).toFixed(0).padStart(4)}..${Math.max(...pc).toFixed(0).padEnd(4)}          | ${String(pct(xs, x => x >= 65)).padStart(4)}  ${String(pct(xs, x => x <= 40)).padStart(4)}`);
}
if (MODE === 'raw') console.log('\nconst ACT_CAL = { ' + JE.ACTS.map(a => `${a.k}: [${mean(all[a.k]).toFixed(1)}, ${sd(all[a.k]).toFixed(1)}]`).join(', ') + ' };');
else { console.log(worst <= 30 ? 'PASS: no activity green or red on more than 30% of chart-days' : `FAIL: an activity is green or red on ${worst}% of chart-days`); process.exitCode = worst <= 30 ? 0 : 1; }

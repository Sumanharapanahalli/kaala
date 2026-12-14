// Compare the JavaScript engine with the Python reference days (app/test/ref_days.json).
// Run with an unusual device zone to catch time-zone leaks:
//   TZ=Pacific/Kiritimati node /app/test/compare.js
const JE = require('../src/engine.js');
const ref = require('./ref_days.json');
const { SAMPLE: profile } = require('./sample.js'); // the chart ref_days.json was made from

let t = Date.now();
const N = JE.natalChart(profile);
const natalMs = Date.now() - t;
const P = ref[0].natal_points;
const arcsec = (a, b) => (((((a - b) % 360) + 540) % 360) - 180) * 3600;
console.log(`natal: Moon ${arcsec(N.points.Moon.lon, P.Moon.longitude).toFixed(1)}" Lagna ${arcsec(N.points.Lagna.lon, P.Lagna.longitude).toFixed(1)}" (${natalMs} ms)`);
const mahaDiff = ref[0].mahadashas.slice(0, 6).map((m, i) => (N.mahas[i][1] - Date.parse(m.start + 'T00:00:00+05:30')) / 86400000);
console.log('mahadasha starts, days later than Python (date-rounded):', mahaDiff.map(x => x.toFixed(2)).join(' '));

let cells = 0, within5 = 0, exact = 0, worstBound = 0, failures = [], actFail = [];
for (const { case: c, plan } of ref) {
  t = Date.now();
  const js = JE.dayPlan(N, { lat: c.lat, lon: c.lon, tz: c.tz }, c.date);
  const ms = Date.now() - t;
  const head = `${c.date} ${c.place}`.padEnd(22);
  if (js.slots.length !== plan.slots.length) { failures.push(`${head} slot count ${js.slots.length} vs ${plan.slots.length}`); continue; }
  let bound = 0;
  plan.slots.forEach((s, i) => {
    const j = js.slots[i];
    bound = Math.max(bound, Math.abs(j.start - Date.parse(s.start)) / 1000, Math.abs(j.end - Date.parse(s.end)) / 1000);
    for (const k of JE.CATS) { cells++; const d = Math.abs(j.scores[k] - s.scores[k]); if (d <= 5) within5++; if (d === 0) exact++; }
    if (j.comment !== s.comment) failures.push(`${head} ${s.label} comment "${j.comment}" vs "${s.comment}"`);
  });
  worstBound = Math.max(worstBound, bound);
  const avgDiff = JE.CATS.map(k => js.avg[k] - plan.day_average[k]).join(',');
  // activity layer (no Python reference): complete, in range, factors add up, reasoning covers the day
  const ok5 = v => Number.isFinite(v) && v >= 5 && v <= 95 && v % 5 === 0;
  for (const a of JE.ACTS) {
    if (!ok5(js.actAvg[a.k]) || !js.slots.every(s => ok5(s.acts[a.k]))) actFail.push(`${head} ${a.k} score out of range`);
    const sum = 50 + js.actWhy[a.k].reduce((t, [, v]) => t + v, 0), want = JE._internal.round5(Math.max(5, Math.min(95, sum)));
    if (want !== js.actAvg[a.k]) actFail.push(`${head} ${a.k} factors add to ${sum.toFixed(1)} (${want}), score ${js.actAvg[a.k]}`);
    const bs = js.slots.find(s => s.start === js.actBest[a.k].start);
    if (!bs || bs.acts[a.k] !== Math.max(...js.slots.map(s => s.acts[a.k]))) actFail.push(`${head} ${a.k} best window is not the best slot`);
  }
  // each slot's explanations add up exactly to its scores (areas and activities)
  const r5 = v => JE._internal.round5(Math.max(5, Math.min(95, v)));
  for (const s of js.slots) {
    for (const c of JE.CATS) if (r5(50 + s.why.cat[c].reduce((t, [, v]) => t + v, 0)) !== s.scores[c]) actFail.push(`${head} ${s.label} ${c} factors do not add up`);
    for (const a of JE.ACTS) if (r5(50 + s.why.act[a.k].reduce((t, [, v]) => t + v, 0)) !== s.acts[a.k]) actFail.push(`${head} ${s.label} ${a.k} factors do not add up`);
  }
  const noon = js.slots[0].start + (js.slots[js.slots.length - 1].end - js.slots[0].start) / 2;
  if (js.reason.dasha.length !== 3 || !js.reason.dasha.every(d => d.start <= noon && noon < d.end)) actFail.push(`${head} dasha periods do not cover the day`);
  if (!js.reason.moon.every((m, i, l) => i === 0 || m.start === l[i - 1].end)) actFail.push(`${head} Moon segments have gaps`);
  const mantraJs = js.mantras.map(m => m.text).join(' + '), mantraPy = plan.mantras.map(m => m.split(':')[0]).join(' + ');
  if (mantraJs !== mantraPy) failures.push(`${head} mantras ${mantraJs} vs ${mantraPy}`);
  console.log(`${head} slots ${js.slots.length}  worst boundary ${bound.toFixed(0)} s  day-average diff [${avgDiff}]  ${ms} ms`);
}
console.log(`score cells: ${cells}, exact ${(100 * exact / cells).toFixed(1)}%, within ±5 ${(100 * within5 / cells).toFixed(1)}%; worst boundary ${worstBound.toFixed(0)} s`);
failures.slice(0, 15).forEach(f => console.log('  note:', f));
console.log(`activity checks: ${actFail.length ? actFail.length + ' failed' : 'all passed'}`);
actFail.slice(0, 15).forEach(f => console.log('  FAIL:', f));
const pass = within5 / cells >= 0.95 && worstBound <= 120 && !actFail.length;
console.log(pass ? 'PASS' : 'FAIL');
process.exit(pass ? 0 : 1);

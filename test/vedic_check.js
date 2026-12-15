// The Chart page's Vedic extras against independent references.
//   Divisional charts: test/ref_vargas.json (XALEN Ephemeris, black box), every part boundary ±1e-7°.
//   Eclipses: published 2026-2028 dates (NASA eclipse catalogues), kind and UTC date.
// Run: node /app/test/vedic_check.js
const JV = require('../src/vedic.js'), JE = require('../src/engine.js');
const ref = require('./ref_vargas.json');
const fails = [], perVarga = {};
for (const row of ref.rows) {
  const lon = row[0];
  ref.vargas.forEach((n, i) => {
    const mine = JV.varga(lon, n), theirs = row[i + 1];
    perVarga[n] = perVarga[n] || { same: 0, diff: [] };
    if (mine === theirs) perVarga[n].same++; else perVarga[n].diff.push([lon, mine, theirs]);
  });
}
const SIGN = JE.RASHI_NAME;
for (const n of ref.vargas) {
  const v = perVarga[n], total = v.same + v.diff.length;
  console.log(`D${String(n).padEnd(3)} ${v.same}/${total} agree${v.diff.length ? `; e.g. ${v.diff.slice(0, 2).map(([l, a, b]) => `${l.toFixed(4)}° ours ${SIGN[a]}, theirs ${SIGN[b]}`).join('; ')}` : ''}`);
  if (v.diff.length) fails.push(`D${n}: ${v.diff.length} differ`);
}
// birth-time margins of the ascendant against brute force, minute by minute, on the sample chart
const { SAMPLE } = require('./sample.js'), N = JE.natalChart(SAMPLE), { ascSid, at } = JE._internal;
const ascAt = ms => ascSid(at(ms), N.birthLat, N.birthLon);
let worstMargin = 0;
for (const [n, early, late] of JV.birthMargins(N, JE)) {
  const s0 = JV.varga(ascAt(N.birthMs), n);
  for (const [dir, m] of [[-1, early], [1, late]]) {
    let k = 1;
    while (k <= 1440 && JV.varga(ascAt(N.birthMs + dir * k * 60000), n) === s0) k++;
    const brute = k > 1440 ? null : k; // first whole minute in the next sign
    if ((brute === null) !== (m === null) || (m !== null && (m > brute || m <= brute - 1))) fails.push(`D${n} margin ${dir < 0 ? 'earlier' : 'later'} ${m} vs brute force ${brute}`);
    else if (m !== null) worstMargin = Math.max(worstMargin, brute - m);
  }
}
console.log(`birth-time margins of the ascendant, 16 divisions: agree with minute-by-minute stepping (worst rounding ${worstMargin.toFixed(2)} min)`);
// eclipses: date (UTC) and kind, from the published catalogues
const KNOWN = [['2026-02-17', 'solar', 'annular'], ['2026-03-03', 'lunar', 'total'], ['2026-08-12', 'solar', 'total'], ['2026-08-28', 'lunar', 'partial'],
  ['2027-02-06', 'solar', 'annular'], ['2027-02-20', 'lunar', 'penumbral'], ['2027-07-18', 'lunar', 'penumbral'], ['2027-08-02', 'solar', 'total'],
  ['2027-08-17', 'lunar', 'penumbral'], ['2028-01-12', 'lunar', 'partial'], ['2028-01-26', 'solar', 'annular'], ['2028-07-06', 'lunar', 'partial'],
  ['2028-07-22', 'solar', 'total'], ['2028-12-31', 'lunar', 'total']];
const found = JE.eclipses(Date.parse('2026-01-01T00:00:00Z'), Date.parse('2029-01-01T00:00:00Z')).map(e => [new Date(e.peak).toISOString().slice(0, 10), e.body, e.kind]);
for (const k of KNOWN) if (!found.some(f => f.join() === k.join())) fails.push(`eclipse ${k.join(' ')} not found`);
if (found.length !== KNOWN.length) fails.push(`found ${found.length} eclipses, expected ${KNOWN.length}: ${found.map(f => f.join(' ')).join(', ')}`);
console.log(`eclipses 2026-2028: ${found.length} found, ${KNOWN.filter(k => found.some(f => f.join() === k.join())).length} of ${KNOWN.length} match the catalogue`);
fails.forEach(f => console.log('  FAIL:', f));
process.exit(fails.length ? 1 : 0);

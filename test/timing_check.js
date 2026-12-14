// Vimshottari to five levels against the Python reference (Swiss Ephemeris), and the dasha terms inside the scores.
// Regenerate the reference with app/test/swiss_dasha.py. Run: node /app/test/dasha_check.js
const JE = require('../src/engine.js');
const ref = require('./ref_dasha.json');
const N = JE.natalChart({ birth: ref.birth, lat: ref.lat, lon: ref.lon });
const fails = [], mins = ms => ms / 60000;
let worst = 0;
ref.mahas.forEach(([lord, s, e], i) => {
  const [l, a, b] = N.mahas[i];
  if (l !== lord) fails.push(`maha ${i} lord ${l} vs ${lord}`);
  worst = Math.max(worst, Math.abs(mins(a - s)), Math.abs(mins(b - e)));
});
for (const [t, chain] of Object.entries(ref.chains)) {
  const js = JE.dashaChain(N, Date.parse(t), 5);
  chain.forEach(([lord, s, e], i) => {
    if (!js[i] || js[i][0] !== lord) fails.push(`${t} level ${i} lord ${js[i] && js[i][0]} vs ${lord}`);
    else worst = Math.max(worst, Math.abs(mins(js[i][1] - s)), Math.abs(mins(js[i][2] - e)));
  });
  const old = JE._internal.dashaAt(N.mahas, Date.parse(t));
  if (old.some((p, i) => p[0] !== js[i][0] || p[1] !== js[i][1] || p[2] !== js[i][2])) fails.push(`${t} dashaChain disagrees with dashaAt`);
}
// every level tiles its parent: children start at the parent's start, end at its end, with no gaps
const a = Date.parse('2026-11-01T00:00:00Z'), b = Date.parse('2027-02-01T00:00:00Z');
for (let lvl = 1; lvl < 5; lvl++) {
  const kids = JE.dashaRange(N, a, b, lvl);
  for (let i = 1; i < kids.length; i++) if (kids[i][1] !== kids[i - 1][2]) fails.push(`level ${lvl} gap at ${new Date(kids[i][1]).toISOString()}`);
  if (!(kids[0][1] <= a && kids[kids.length - 1][2] >= b)) fails.push(`level ${lvl} does not cover the range`);
}
// the dasha entries in a day's activity factors equal dashaPoints for the running lords
const loc = { lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' }, pl = JE.dayPlan(N, loc, '2026-12-20');
const chain = JE.dashaChain(N, pl.slots[0].start, 3), names = ['maha', 'antar', 'pratyantar'];
for (const act of JE.ACTS) {
  const want = chain.reduce((t, p, i) => t + JE.dashaPoints(N, names[i], p[0]).acts[act.k], 0);
  const got = pl.actWhy[act.k].filter(([s]) => s.endsWith('dasha')).reduce((t, [, v]) => t + v, 0);
  if (Math.abs(want - got) > 1e-6) fails.push(`${act.k} dasha points ${got.toFixed(3)} vs ${want.toFixed(3)}`);
}
// Panchanga limbs against Swiss (New Delhi days): same limbs, changes within a minute
const pref = require('./ref_panchanga.json');
let worstPan = 0;
for (const [date, r] of Object.entries(pref)) {
  const [y, m, d] = date.split('-').map(Number), d2 = JE.addDays(date, 1).split('-').map(Number);
  const pan = JE._internal.panchanga(JE.localTime(y, m, d, 0, 'Asia/Kolkata'), JE.localTime(...d2, 0, 'Asia/Kolkata'));
  ['tithi', 'karana', 'yoga'].forEach((limb, j) => {
    const spans = pan[limb], changes = spans.slice(1).map(s => [s[0], s[2]]);
    if (spans[0][2] !== r.first[j]) fails.push(`${date} ${limb} starts ${spans[0][2]} vs ${r.first[j]}`);
    if (changes.length !== r[limb].length || changes.some((c, i) => c[1] !== r[limb][i][1])) { fails.push(`${date} ${limb} changes differ`); return; }
    changes.forEach((c, i) => { worstPan = Math.max(worstPan, Math.abs(c[0] - r[limb][i][0]) / 1000); });
  });
}
console.log(`tithi, karana, yoga changes vs Swiss: worst ${worstPan.toFixed(0)} s over ${Object.keys(pref).length} days`);
if (worstPan > 60) fails.push('Panchanga changes more than a minute off');
const shiftDays = N.dashaShiftPerMin / 86400000;
// Boundaries can differ from Swiss only through the natal Moon: each arcsecond moves all of them by the same
// number of hours (first lord's years × 365.25 × 24 / 48000). So: the arithmetic must explain the whole gap,
// and the Moon itself must be close (astronomy-engine's Moon: about 8″ mean, 45″ worst against Swiss).
const dMoon = Math.abs(((((N.points.Moon.lon - ref.moon) % 360) + 540) % 360) - 180) * 3600;
const hPerArc = (JE.DASHA_YEARS[N.mahas[0][0]] * 365.25 * 24) / 48000, explained = dMoon * hPerArc * 60;
console.log(`maha and 5-level boundaries vs Swiss: worst ${worst.toFixed(1)} min; natal Moon off by ${dMoon.toFixed(2)}″, which explains ${explained.toFixed(1)} min; birth-time sensitivity ${shiftDays.toFixed(3)} days/min (Swiss ${ref.shift_days_per_birth_minute.toFixed(3)})`);
if (Math.abs(shiftDays - ref.shift_days_per_birth_minute) > 0.01) fails.push('birth-time sensitivity differs');
if (Math.abs(worst - explained) > 5) fails.push('dasha boundaries differ by more than the natal Moon explains');
if (dMoon > 2) fails.push('the natal Moon is more than 2″ from Swiss Ephemeris for the sample chart');
fails.forEach(f => console.log('  FAIL:', f));
const pass = !fails.length;
console.log(pass ? 'PASS' : 'FAIL');
process.exit(pass ? 0 : 1);

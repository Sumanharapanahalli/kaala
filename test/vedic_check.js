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
// Ashta Koota against PyJHora (North Indian), all 108 x 108 nakshatra-pada pairs, koota by koota. Two documented
// differences: Tara (classical rule: PyJHora scores 0 where both counts fall on Janma, or on Sampat and Parama Mitra) and
// Bhakoot (PyJHora scores 7 for a Cancer boy with an Aquarius girl, a 6-8 pair; classical 0).
const kref = require('./ref_koota.json'), KEYS = ['varna', 'vashya', 'tara', 'yoni', 'maitri', 'gana', 'bhakoot', 'nadi'];
const kdiff = Object.fromEntries(KEYS.map(k => [k, 0])), unexplained = [];
for (const [bn, bp, gn, gp, ...v] of kref.rows) {
  const r = JV.ashtaKoota([bn - 1, bp], [gn - 1, gp]);
  KEYS.forEach((k, i) => {
    if (r.scores[k] === v[i]) return;
    kdiff[k]++;
    const c1 = ((bn - gn + 27) % 27 + 1) % 9, c2 = ((gn - bn + 27) % 27 + 1) % 9, bs = Math.floor(((bn - 1) * 4 + bp - 1) / 9), gs = Math.floor(((gn - 1) * 4 + gp - 1) / 9);
    const documented = (k === 'tara' && ['1|1', '0|2', '2|0'].includes(`${c1}|${c2}`) && r.scores.tara === 3 && v[i] === 0)
      || (k === 'bhakoot' && bs === 3 && gs === 10 && r.scores.bhakoot === 0 && v[i] === 7)
      || (k === 'vashya' && [bs, gs].some(s => s === 8 || s === 9)); // PyJHora splits Sagittarius and Capricorn by nakshatra halves, not at 15°
    if (!documented) unexplained.push(`${k} boy ${bn}.${bp} girl ${gn}.${gp}: ours ${r.scores[k]}, PyJHora ${v[i]}`);
  });
}
console.log(`Ashta Koota vs PyJHora over ${kref.rows.length} pairs: ${KEYS.map(k => `${k} ${kdiff[k] ? `${kdiff[k]} documented differences` : 'identical'}`).join(', ')}`);
unexplained.slice(0, 8).forEach(u => fails.push(u));
// eclipses: date (UTC) and kind, from the published catalogues
// yogas and doshas against PyJHora (black box) over 1000 random charts; its stricter readings are pinned exactly, never "may differ"
const yref = require('./ref_yogas.json'), ycol = n => yref.names.indexOf(n), ydiff = {};
const SAME = ['ruchaka', 'bhadra', 'hamsa', 'maalavya', 'sasa', 'budha_aaditya', 'chandra_mangala', 'kala_sarpa', 'guru_chandala', 'shrapit'];
const LORD = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
const yh = (a, b) => ((a - b + 12) % 12) + 1;
for (const [lons] of [[[0, 100.2, 0, 100.4, 200, 300, 100.9, 50, 10, 190]], [[0, 0, 0, 359.6, 200, 0.3, 120, 50, 10, 190]]]) { // planetary war, across 0° too
  const war = JV.yogas({ points: Object.fromEntries(JV.POINTS.map((g, i) => [g, { lon: lons[i], sign: Math.floor(lons[i] / 30) }])) }).find(x => x.key === 'graha_yuddha');
  if (!war.present || war.notes.length !== 1) fails.push(`graha yuddha missed for ${lons}: ${war.notes}`);
}
for (const [lons, out] of yref.rows) {
  const s = lons.map(l => Math.floor(l / 30)), [L, Sun, Moon, , , Jup, , , Rahu, Ketu] = s, at = g => s[JV.POINTS.indexOf(g)];
  const ys = Object.fromEntries(JV.yogas({ points: Object.fromEntries(JV.POINTS.map((g, i) => [g, { lon: lons[i], sign: s[i] }])) }).map(x => [x.key, x]));
  const check = (key, theirs, expected, why, ours = expected) => { if (theirs !== expected) fails.push(`${key} ${JSON.stringify(s)}: PyJHora ${theirs}, expected ${expected} (${why})`); else if (theirs !== ours) ydiff[key] = (ydiff[key] || 0) + 1; };
  for (const k of SAME) check(k, out[ycol(k)], ys[k].present, 'same rule');
  [['manglik_lagna', 'lagna'], ['manglik_moon', 'Moon'], ['manglik_venus', 'Venus']].forEach(([k, l]) => check('manglik', out[ycol(k)], ys.manglik.from.includes(l), `from the ${l}`));
  // Gaja Kesari: PyJHora applies the stricter reading (not debilitated, enemy sign or combust), judging combustion by sharing the Sun's sign
  check('gaja_kesari', out[ycol('gaja_kesari')], ys.gaja_kesari.present && Jup !== 9 && ![1, 2, 5, 6].includes(Jup) && Jup !== Sun, 'stricter reading', ys.gaja_kesari.present);
  // Kemadruma: PyJHora also counts the nodes beside the Moon, and cancels for any graha with the Moon or Sun..Ketu in a kendra from the lagna
  const others = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
  check('kemadruma', out[ycol('kemadruma')], ys.kemadruma.present && ![Rahu, Ketu].some(x => [2, 12].includes(yh(x, Moon))) && !others.some(g => at(g) === Moon)
    && !['Sun', ...others].some(g => [1, 4, 7, 10].includes(yh(at(g), L))), 'PyJHora cancellations', ys.kemadruma.present);
  // Viparita: PyJHora counts only the lord in its own house; for Scorpio and Aquarius it may take Ketu or Rahu as the lord
  for (const [k, n] of [['harsha', 6], ['sarala', 8], ['vimala', 12]]) {
    const sign = (L + n - 1) % 12, own = at(LORD[sign]) === sign, theirs = out[ycol(k)];
    check(k, theirs, [7, 10].includes(sign) && own ? theirs : ys[k].present && own, 'own house only', ys[k].present);
  }
}
console.log(`yogas and doshas vs PyJHora over ${yref.rows.length} charts: ${SAME.join(', ')} and Manglik (3 references) identical; documented stricter readings in PyJHora: ${Object.entries(ydiff).map(([k, v]) => `${k} ${v}`).join(', ')}`);
// Jaimini against PyJHora (black box): its eight-karaka scheme exactly, the seven-karaka order inside it, and the arudha padas;
// for a house in Scorpio or Aquarius PyJHora picks the stronger of the two lords, so its pada must be one of the two Kaala shows
const jref = require('./ref_jaimini.json'), PID = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu'];
let dualPicks = 0;
for (const [lons, kar, aru] of jref.rows) {
  const NJ = { points: Object.fromEntries(JV.POINTS.map((g, i) => [g, { lon: lons[i], sign: Math.floor(lons[i] / 30) }])) }, tag = JSON.stringify(lons);
  const k8 = JV.charaKarakas(NJ, true).map(x => x.planet), k7 = JV.charaKarakas(NJ, false).map(x => x.planet), theirs = kar.map(i => PID[i]);
  if (k8.join() !== theirs.join()) fails.push(`karakas ${tag}: ours ${k8}, PyJHora ${theirs}`);
  if (k7.join() !== theirs.filter(g => g !== 'Rahu').join()) fails.push(`seven karakas ${tag}: ${k7}`);
  JV.arudhas(NJ).forEach((a, i) => {
    if (a.coLord ? ![a.sign, a.alt ?? a.sign].includes(aru[i]) : a.sign !== aru[i]) fails.push(`A${a.n} ${tag}: ours ${a.sign}/${a.alt}, PyJHora ${aru[i]}`);
    else if (a.alt !== null && aru[i] === a.alt) dualPicks++;
  });
}
console.log(`Jaimini vs PyJHora over ${jref.rows.length} charts: eight chara karakas identical, seven in the same order; arudha padas identical, PyJHora taking the second lord of Scorpio or Aquarius in ${dualPicks} padas (both shown here)`);
// Varshaphala against PyJHora (black box) on the sample chart, ages 1-60: return moment, year lagna (birth place), Muntha
const vref = require('./ref_varsha.json');
let worstReturn = 0, worstPast = 0, edgeLagnas = 0;
for (const [age, local, lagna, muntha] of vref.rows) {
  const v = JV.varsha(N, JE, age), secs = Math.abs(v.ms - Date.parse(`${local.replace(' ', 'T')}+05:30`)) / 1000, deg = v.points.Lagna.lon % 30;
  worstReturn = Math.max(worstReturn, secs);
  if (local < '2027') worstPast = Math.max(worstPast, secs); // later years carry the two ΔT forecasts' difference
  if (v.points.Lagna.sign !== lagna) { if (Math.min(deg, 30 - deg) * 240 > secs + 1) fails.push(`year lagna age ${age}: ${v.points.Lagna.sign} vs ${lagna}`); else edgeLagnas++; }
  if (v.muntha !== muntha) fails.push(`muntha age ${age}: ${v.muntha} vs ${muntha}`);
}
if (worstReturn > 60) fails.push(`solar return off by ${worstReturn.toFixed(0)} s`);
console.log(`Varshaphala vs PyJHora, sample chart ages 1-60: solar return within ${worstPast.toFixed(1)} s to 2026 and ${worstReturn.toFixed(1)} s to 2050; year lagna identical${edgeLagnas ? ` but for ${edgeLagnas} within that time of a sign edge` : ''}; Muntha by the classical rule`);
// Day-frame extras against PyJHora (black box): Choghadiya names and boundaries, Brahma muhurta, Disha Shool.
// PyJHora's sunrise is a few minutes later and its sunset earlier (another sunrise definition), so a boundary may differ by no more
// than the sunrise or sunset gap it is interpolated between, plus 2 s of rounding
const mref = require('./ref_muhurta.json'), CHOG = ['Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'], DIRS = ['east', 'south', 'west', 'north'];
const MPLACE = { chennai: { lat: 13.0827, lon: 80.2707, tz: 'Asia/Kolkata' }, london: { lat: 51.5074, lon: -0.1278, tz: 'Europe/London' } };
let worstGap = 0;
for (const [key, date, chog, brahma, shool] of mref.rows) {
  const loc = MPLACE[key], r = JE.dayPlan(N, loc, date).reason, [y, mo, d] = date.split('-').map(Number), midnight = JE.localTime(y, mo, d, 0, loc.tz);
  let prev = -1;
  const local = hms => { let h = hms.split(':').reduce((a, v, i) => a + Number(v) / 60 ** i, 0); if (h < prev) h += 24; prev = h; return midnight + h * 3600e3; };
  const theirs = chog.map(([i, start, end]) => [CHOG[i], local(start), local(end)]);
  const gap = [r.choghadiya[0].start - theirs[0][1], r.choghadiya[8].start - theirs[8][1], r.choghadiya[15].end - theirs[15][2]].map(Math.abs);
  worstGap = Math.max(worstGap, ...gap);
  theirs.forEach(([name, start], k) => {
    if (r.choghadiya[k].name !== name) fails.push(`choghadiya ${key} ${date} #${k + 1}: ours ${r.choghadiya[k].name}, PyJHora ${name}`);
    if (Math.abs(r.choghadiya[k].start - start) > Math.max(...(k < 8 ? gap.slice(0, 2) : gap.slice(1))) + 2000) fails.push(`choghadiya ${key} ${date} #${k + 1} starts off`);
  });
  const allow = gap[0] + (2 * (gap[0] + gap[1])) / 15 + 2000; // the rise, and twice a fifteenth of the night's length
  brahma.forEach((h, k) => { if (Math.abs(r.brahma[k] - (midnight + h * 3600e3)) > allow) fails.push(`brahma muhurta ${key} ${date} off by ${((r.brahma[k] - (midnight + h * 3600e3)) / 1000).toFixed(0)} s`); });
  if (r.dishaShool !== DIRS[shool]) fails.push(`disha shool ${key} ${date}: ours ${r.dishaShool}, PyJHora ${DIRS[shool]}`);
}
console.log(`day-frame extras vs PyJHora, ${mref.rows.length} days in Chennai and London: Choghadiya names identical and boundaries within the sunrise and sunset gaps (at most ${(worstGap / 1000).toFixed(0)} s, another sunrise definition); Brahma muhurta by the same night rule; Disha Shool identical`);
// Sensitive degrees against PyJHora (black box), 1000 random charts; Gandanta on synthetic longitudes either side of each edge
const dref = require('./ref_degrees.json'), GID = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
let wider = 0;
for (const [lons, [nav, bhaga], mrit] of dref.rows) {
  const ND = { points: Object.fromEntries(JV.POINTS.map((g, i) => [g, { lon: lons[i], sign: Math.floor(lons[i] / 30) }])) };
  const mine = Object.fromEntries(JV.degrees(ND).map(x => [x.point, x])), tag = JSON.stringify(lons);
  GID.forEach((g, i) => {
    if (mine[g].pushkaraNavamsa !== nav.includes(i)) fails.push(`pushkara navamsa ${g} ${tag}`);
    if (mine[g].pushkaraBhaga !== bhaga.includes(i)) fails.push(`pushkara bhaga ${g} ${tag}`);
    if (i < 7) { // PyJHora's orb is narrower than the 1° used here: everything it finds must be found here too
      const theirs = mrit.some(m => m[0] === i);
      if (theirs && !mine[g].mrityu) fails.push(`mrityu bhaga ${g} ${tag}: PyJHora finds it, Kaala does not`); else if (mine[g].mrityu && !theirs) wider++;
    }
  });
}
for (const [lon, expect] of [[0.5, true], [358, true], [116.7, true], [116.6, false], [123.3, true], [123.4, false], [243.3, true], [243.4, false], [60, false]]) {
  const x = JV.degrees({ points: Object.fromEntries(JV.POINTS.map(g => [g, { lon, sign: Math.floor(lon / 30) }])) })[0];
  if (x.gandanta !== expect) fails.push(`gandanta at ${lon}°: ${x.gandanta}`);
}
console.log(`sensitive degrees vs PyJHora over ${dref.rows.length} charts: Pushkara navamsa and bhaga identical for the nine grahas; Mrityu bhaga (Sun to Saturn) finds all of PyJHora's, plus ${wider} from the wider 1° orb; Gandanta edges exact`);
// Yogini and Ashtottari against PyJHora (black box) for ten fictional births: maha and antar lords in order, maha starts within 5 days
const aref = require('./ref_dashas.json'), APID = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu'];
const altWorst = { yogini: [0, 0], ashtottari: [0, 0] }; // [maha, antar] worst gap in days
for (const b of aref.births) {
  const NB = JE.natalChart({ birth: b.birth, lat: 13.0827, lon: 80.2707 }), ms = jd => (jd - 2440587.5) * 864e5 - 5.5 * 36e5;
  for (const sys of ['yogini', 'ashtottari']) {
    const rows = b[sys], ours = JV.altDasha(NB, sys, ms(rows[rows.length - 1][1]) + 1).flatMap(m => m.antars.map(a => [m, a]));
    rows.forEach(([[ml, al], start], i) => {
      const [m, a] = ours[i] || [];
      if (!m || m.lord !== APID[ml] || a.lord !== APID[al]) { fails.push(`${sys} ${b.birth} row ${i}: ours ${m && m.lord}/${a && a.lord}, PyJHora ${APID[ml]}/${APID[al]}`); return; }
      const gap = Math.abs(a.start - ms(start)) / 864e5;
      if (ml === al) { altWorst[sys][0] = Math.max(altWorst[sys][0], gap); if (gap > 5) fails.push(`${sys} ${b.birth} maha ${m.lord} starts ${gap.toFixed(1)} days apart`); }
      altWorst[sys][1] = Math.max(altWorst[sys][1], gap);
    });
  }
}
console.log(`Yogini and Ashtottari vs PyJHora, ${aref.births.length} births over 108 years: lords identical; maha starts within ${altWorst.yogini[0].toFixed(1)} and ${altWorst.ashtottari[0].toFixed(1)} days, antar starts within ${altWorst.yogini[1].toFixed(1)} and ${altWorst.ashtottari[1].toFixed(1)} days`);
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

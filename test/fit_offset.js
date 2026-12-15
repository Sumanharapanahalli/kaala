// Measure astronomy-engine against Swiss Ephemeris and fit the Lahiri ayanamsha polynomial.
// Run: node /app/test/fit_offset.js  (inside node:20-slim with the app folder mounted at /app)
const A = require('../vendor/astronomy.js');
const ref = require('./ref_positions.json');

const wrap = d => ((((d % 360) + 540) % 360) - 180);
const dateOf = jd => new Date((jd - 2440587.5) * 86400000);
const stat = xs => { const a = xs.map(Math.abs); return { max: Math.max(...a).toFixed(2), mean: (a.reduce((s, x) => s + x, 0) / a.length).toFixed(2) }; };

// 1. Swiss's sidereal offset (tropical - sidereal) vs its mean ayanamsha: does it carry nutation?
const offMinusAyan = [], dpsi = [];
for (const r of ref) {
  const t = A.MakeTime(dateOf(r.jd_ut));
  offMinusAyan.push(wrap(r.trop.Sun - r.sid.Sun - r.ayanamsa_ut) * 3600);
  dpsi.push(A.e_tilt(t).dpsi);
}
console.log('swiss offset - ayanamsa_ut (arcsec):', stat(offMinusAyan));
console.log('  ... minus astronomy-engine dpsi   :', stat(offMinusAyan.map((x, i) => x - dpsi[i])));

// 2. Fit ayanamsa_ut = a0 + a1 T + a2 T^2 + a3 T^3 (T = Julian centuries TT from J2000), least squares
const rows = ref.map(r => { const t = A.MakeTime(dateOf(r.jd_ut)); const T = t.tt / 36525; return [[1, T, T * T, T * T * T], r.ayanamsa_ut]; });
const n = 4, M = Array.from({ length: n }, () => Array(n + 1).fill(0));
for (const [x, y] of rows) for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] += x[i] * x[j]; M[i][n] += x[i] * y; }
for (let i = 0; i < n; i++) { for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; } }
const c = Array(n).fill(0);
for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * c[j]; c[i] = s / M[i][i]; }
console.log('AYAN coefficients:', JSON.stringify(c));
const ayan = t => { const T = t.tt / 36525; return c[0] + T * (c[1] + T * (c[2] + T * c[3])); };
console.log('fit residual (arcsec):', stat(rows.map(([x, y], i) => (y - (c[0] + x[1] * c[1] + x[2] * c[2] + x[3] * c[3])) * 3600)));

// 3. Tropical agreement per body, and the sidereal result with offset = ayan + dpsi
const bodyLon = (g, t) => g === 'Sun' ? A.SunPosition(t).elon : g === 'Moon' ? A.EclipticGeoMoon(t).lon
  : A.Ecliptic(A.GeoVector(A.Body[g], t, true)).elon;
for (const g of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']) {
  const trop = [], sid = [];
  for (const r of ref) {
    const t = A.MakeTime(dateOf(r.jd_ut));
    const L = bodyLon(g, t);
    trop.push(wrap(L - r.trop[g]) * 3600);
    sid.push(wrap(L - ayan(t) - A.e_tilt(t).dpsi / 3600 - r.sid[g]) * 3600);
  }
  console.log(g.padEnd(8), 'tropical err', JSON.stringify(stat(trop)), ' sidereal err', JSON.stringify(stat(sid)));
  if (g === 'Moon') { // birth charts are in the past; future dates also carry the engines' different ΔT forecasts
    const past = ref.map((r, i) => (r.jd_ut < 2461406.5 ? sid[i] : null)).filter(x => x !== null), future = sid.filter((x, i) => ref[i].jd_ut >= 2461406.5);
    console.log('  Moon before 2027 (birth charts)', JSON.stringify(stat(past)), ' from 2027', JSON.stringify(stat(future)));
  }
}
// 4. Mean node (Meeus) and ascendant
const node = t => { const T = t.tt / 36525; return 125.04452 - 1934.136261 * T + 0.0020708 * T * T + T * T * T / 450000; };
console.log('Rahu     sid err (mean node, no dpsi)', JSON.stringify(stat(ref.map(r => { const t = A.MakeTime(dateOf(r.jd_ut)); return wrap(node(t) - ayan(t) - r.sid.Rahu) * 3600; }))));
const D = Math.PI / 180;
const asc = (t, lat, lon) => { const ramc = (A.SiderealTime(t) * 15 + lon) * D, e = A.e_tilt(t).tobl * D;
  return Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(e) + Math.tan(lat * D) * Math.sin(e))) / D; };
for (const k of [0, 1, 4]) console.log('Asc', ref[0].asc[k].place.padEnd(9), JSON.stringify(stat(ref.map(r => { const t = A.MakeTime(dateOf(r.jd_ut)); const a = r.asc[k];
  return wrap(asc(t, a.lat, a.lon) - ayan(t) - A.e_tilt(t).dpsi / 3600 - a.sid) * 3600; }))));

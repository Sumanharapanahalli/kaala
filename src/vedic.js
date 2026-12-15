/* Kaala Vedic extras for the Chart page: the sixteen divisional charts (Shodasavarga) and helpers to read a chart
   in any of them. Pure functions over sidereal longitudes and JE natal charts; display only (nothing here feeds the
   day scores). Rules: Brihat Parashara Hora Shastra (Parashari vargas); see docs/JYOTISH.md.
   UMD: globalThis.JV in the browser, require() in Node (tests). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.JV = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  // [division, name, what it is read for]
  const VARGAS = [[1, 'Rashi', 'body and life overall'], [2, 'Hora', 'wealth'], [3, 'Drekkana', 'siblings and courage'],
    [4, 'Chaturthamsa', 'home, property, fortune'], [7, 'Saptamsa', 'children'], [9, 'Navamsa', 'spouse, dharma, inner strength'],
    [10, 'Dasamsa', 'career and status'], [12, 'Dwadasamsa', 'parents'], [16, 'Shodasamsa', 'vehicles and comforts'],
    [20, 'Vimsamsa', 'spiritual life'], [24, 'Chaturvimsamsa', 'learning and education'], [27, 'Bhamsa', 'strengths and weaknesses'],
    [30, 'Trimsamsa', 'misfortunes and character'], [40, 'Khavedamsa', 'maternal legacy'], [45, 'Akshavedamsa', 'paternal legacy, conduct'],
    [60, 'Shashtyamsa', 'past karma; the finest overall chart']];
  // Trimsamsa: [end degree, sign]: odd signs Mars 5, Saturn 5, Jupiter 8, Mercury 7, Venus 5; even signs the reverse
  const D30_ODD = [[5, 0], [10, 10], [18, 8], [25, 2], [30, 6]], D30_EVEN = [[5, 1], [12, 5], [20, 11], [25, 9], [30, 7]];

  function varga(lon, n) { // the sign (0 = Aries) a sidereal longitude falls in, in the D-n chart (Parashari)
    const L = ((lon % 360) + 360) % 360, s = Math.floor(L / 30), d = L - 30 * s, p = Math.floor((d * n) / 30);
    const odd = s % 2 === 0, kind = s % 3, from = (s0, k) => (((s0 + k) % 12) + 12) % 12; // odd = Aries, Gemini, ...; kind 0 movable, 1 fixed, 2 dual
    switch (n) {
      case 1: return s;
      case 2: return (d < 15) === odd ? 4 : 3; // odd signs: Sun's hora (Leo) then Moon's (Cancer); even signs the reverse
      case 3: return from(s, 4 * p); // the sign, its 5th, its 9th
      case 4: return from(s, 3 * p); // the sign, its 4th, 7th, 10th
      case 7: return from(odd ? s : s + 6, p);
      case 9: return Math.floor((L * 9) / 30) % 12; // movable from itself, fixed from the 9th, dual from the 5th
      case 10: return from(odd ? s : s + 8, p);
      case 12: return from(s, p);
      case 16: return from([0, 4, 8][kind], p); // movable Aries, fixed Leo, dual Sagittarius
      case 20: return from([0, 8, 4][kind], p); // movable Aries, fixed Sagittarius, dual Leo
      case 24: return from(odd ? 4 : 3, p); // odd Leo, even Cancer
      case 27: return from([0, 3, 6, 9][s % 4], p); // fire Aries, earth Cancer, air Libra, water Capricorn
      case 30: return (odd ? D30_ODD : D30_EVEN).find(([end]) => d < end)[1];
      case 40: return from(odd ? 0 : 6, p); // odd Aries, even Libra
      case 45: return from([0, 4, 8][kind], p); // movable Aries, fixed Leo, dual Sagittarius
      case 60: return from(s, p); // counted from the sign itself
      default: throw new Error(`no D${n} chart`);
    }
  }
  const POINTS = ['Lagna', 'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
  function vargaChart(N, n) { // { point: sign } for the lagna and the nine grahas
    const out = {};
    for (const g of POINTS) out[g] = varga(N.points[g].lon, n);
    return out;
  }
  function vargaTable(N) { // every point in all sixteen charts, and vargottama (same sign in D1 and D9)
    const rows = {};
    for (const g of POINTS) rows[g] = { signs: VARGAS.map(([n]) => varga(N.points[g].lon, n)), vargottama: varga(N.points[g].lon, 1) === varga(N.points[g].lon, 9) };
    return rows;
  }
  // How far the birth time can move before a point changes sign in each division: [division, minutes earlier, minutes
  // later], to about a second; null when more than a day. Divisions are only as reliable as the birth time.
  function birthMargins(N, JE, point = 'Lagna') {
    const { ascSid, sidLon, at } = JE._internal, MIN = 60000, LIMIT = 24 * 60, step = point === 'Lagna' ? 0.25 : 5; // minutes
    const lonAt = ms => (point === 'Lagna' ? ascSid(at(ms), N.birthLat, N.birthLon) : sidLon(point, at(ms)));
    return VARGAS.map(([n]) => {
      const s0 = varga(lonAt(N.birthMs), n), same = m => varga(lonAt(N.birthMs + m * MIN), n) === s0;
      const edge = dir => {
        let a = 0, b = step;
        while (b <= LIMIT && same(dir * b)) { a = b; b += step; }
        if (b > LIMIT) return null;
        for (let i = 0; i < 25; i++) { const c = (a + b) / 2; if (same(dir * c)) a = c; else b = c; }
        return b;
      };
      return [n, edge(-1), edge(1)];
    });
  }
  return { VARGAS, POINTS, varga, vargaChart, vargaTable, birthMargins };
});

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
  // ---- Ashta Koota (North Indian Guna Milan, 36 points) from the two Moons' nakshatra and pada.
  // Varna, Yoni, Graha Maitri, Gana and Nadi are the classical tables. Vashya follows Jagannatha Hora / PyJHora (North
  // style): Sagittarius human throughout, Capricorn split. Tara and Bhakoot are classical; see docs/JYOTISH.md for the
  // differences from PyJHora. Roles are the classical boy (groom) and girl (bride); the tables are not symmetric.
  const ANIMALS = ['Horse', 'Elephant', 'Sheep', 'Serpent', 'Dog', 'Cat', 'Rat', 'Cow', 'Buffalo', 'Tiger', 'Deer', 'Monkey', 'Mongoose', 'Lion'];
  const YONI_OF = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1]; // by nakshatra
  const YONI = [ // boy animal (row) with girl animal (column), order of ANIMALS
    [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 1, 3, 2, 1], [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0], [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
    [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2], [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1], [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
    [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2], [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1], [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
    [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1], [1, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1], [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
    [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2], [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4]];
  const GANA = ['Deva', 'Manushya', 'Rakshasa', 'Manushya', 'Deva', 'Manushya', 'Deva', 'Deva', 'Rakshasa', 'Rakshasa', 'Manushya', 'Manushya',
    'Deva', 'Rakshasa', 'Deva', 'Rakshasa', 'Deva', 'Rakshasa', 'Rakshasa', 'Manushya', 'Manushya', 'Deva', 'Rakshasa', 'Rakshasa', 'Manushya', 'Manushya', 'Deva'];
  const GANA_PTS = { Deva: { Deva: 6, Manushya: 5, Rakshasa: 1 }, Manushya: { Deva: 6, Manushya: 6, Rakshasa: 0 }, Rakshasa: { Deva: 0, Manushya: 0, Rakshasa: 6 } }; // [boy][girl]
  const NADI = ['Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi', 'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi', 'Adi', 'Madhya', 'Antya',
    'Antya', 'Madhya', 'Adi', 'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi', 'Adi', 'Madhya', 'Antya'];
  const SIGN_LORD = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
  const FRIEND = { Sun: [['Moon', 'Mars', 'Jupiter'], ['Venus', 'Saturn']], Moon: [['Sun', 'Mercury'], []], Mars: [['Sun', 'Moon', 'Jupiter'], ['Mercury']],
    Mercury: [['Sun', 'Venus'], ['Moon']], Jupiter: [['Sun', 'Moon', 'Mars'], ['Mercury', 'Venus']], Venus: [['Mercury', 'Saturn'], ['Sun', 'Moon']],
    Saturn: [['Mercury', 'Venus'], ['Sun', 'Moon', 'Mars']] }; // naisargika (BPHS): [friends, enemies]
  // classical split by degree: Sagittarius human then quadruped, Capricorn quadruped then aquatic, at 15°
  const VASHYA_CAT = (s, deg) => (s === 8 ? (deg < 15 ? 'M' : 'C') : s === 9 ? (deg < 15 ? 'C' : 'J') : ['C', 'C', 'M', 'J', 'V', 'M', 'M', 'K', '', '', 'M', 'J'][s]);
  const VASHYA = { C: { C: 2, M: 0.5, J: 1, V: 0, K: 1 }, M: { C: 0.5, M: 2, J: 0, V: 0, K: 0 }, J: { C: 1, M: 0, J: 2, V: 2, K: 1 },
    V: { C: 0, M: 0, J: 2, V: 2, K: 0 }, K: { C: 2, M: 0, J: 2, V: 0, K: 2 } }; // [boy][girl]: Chatushpada, Manava, Jalachara, Vanachara, Keeta
  const KOOTAS = [['varna', 'Varna', 1, 'temperament and ego'], ['vashya', 'Vashya', 2, 'mutual attraction and influence'], ['tara', 'Tara', 3, 'fortune and health together'],
    ['yoni', 'Yoni', 4, 'physical and sexual compatibility'], ['maitri', 'Graha Maitri', 5, 'friendship of minds'], ['gana', 'Gana', 6, 'nature and behaviour'],
    ['bhakoot', 'Bhakoot', 7, 'family welfare and finances'], ['nadi', 'Nadi', 8, 'health and children']];
  const signOf = (nak, pada) => Math.floor((nak * 4 + pada - 1) / 9); // nak 0-26, pada 1-4
  function moonNakPada(lon) { const k = Math.floor((((lon % 360) + 360) % 360) * 108 / 360); return [Math.floor(k / 4), (k % 4) + 1]; }
  function maitri(a, b) { // the two Moon-sign lords, each seen by the other
    if (a === b) return 5;
    const view = (x, y) => (FRIEND[x][0].includes(y) ? 'f' : FRIEND[x][1].includes(y) ? 'e' : 'n'), k = [view(a, b), view(b, a)].sort().join('');
    return { ff: 5, fn: 4, nn: 3, ef: 1, en: 0.5, ee: 0 }[k];
  }
  function ashtaKoota(boy, girl) { // boy and girl: [nakshatra 0-26, pada 1-4, Moon's degree in its sign (optional: else the pada's middle)]
    const [bn, bp] = boy, [gn, gp] = girl, bs = signOf(bn, bp), gs = signOf(gn, gp);
    const rank = s => [1, 3, 2, 0][s % 4]; // Brahmin 0 (water signs), Kshatriya 1 (fire), Vaishya 2 (air), Shudra 3 (earth), as Jagannatha Hora
    const deg = (n, p, d) => (d !== undefined ? d : ((((n * 4 + p - 1) % 9) + 0.5) * 10) / 3);
    const vcat = (s, n, p, d) => VASHYA_CAT(s, deg(n, p, d));
    const taraOk = c => ![3, 5, 7].includes(((c - 1) % 9) + 1); // the count's tara: Vipat, Pratyari, Naidhana are bad
    const count = (from, to) => ((to - from + 27) % 27) + 1, dist = ((bs - gs + 12) % 12) + 1;
    const s = {
      varna: rank(bs) <= rank(gs) ? 1 : 0,
      vashya: VASHYA[vcat(bs, bn, bp, boy[2])][vcat(gs, gn, gp, girl[2])],
      tara: 1.5 * (taraOk(count(gn, bn)) + taraOk(count(bn, gn))),
      yoni: YONI[YONI_OF[bn]][YONI_OF[gn]],
      maitri: maitri(SIGN_LORD[bs], SIGN_LORD[gs]),
      gana: GANA_PTS[GANA[bn]][GANA[gn]],
      bhakoot: [2, 12, 5, 9, 6, 8].includes(dist) ? 0 : 7,
      nadi: NADI[bn] === NADI[gn] ? 0 : 8,
    };
    const total = Object.values(s).reduce((a, b) => a + b, 0);
    const doshas = [s.nadi === 0 && 'Nadi dosha (same Nadi)', s.bhakoot === 0 && `Bhakoot dosha (Moon signs ${dist === 2 || dist === 12 ? '2-12' : dist === 5 || dist === 9 ? '5-9' : '6-8'})`,
      s.gana === 0 && 'Gana dosha'].filter(Boolean);
    return { scores: s, total, doshas, info: { boy: { animal: ANIMALS[YONI_OF[bn]], gana: GANA[bn], nadi: NADI[bn], sign: bs }, girl: { animal: ANIMALS[YONI_OF[gn]], gana: GANA[gn], nadi: NADI[gn], sign: gs } } };
  }
  const KOOTA_TABLES = { animals: ANIMALS, animalOfNakshatra: YONI_OF, yoni: YONI, ganaOfNakshatra: GANA, gana: GANA_PTS, nadiOfNakshatra: NADI,
    vashya: VASHYA, signLord: SIGN_LORD, varnaRank: 'water 0 Brahmin, fire 1 Kshatriya, air 2 Vaishya, earth 3 Shudra; 1 point when the boy ranks at or above the girl' };
  return { VARGAS, POINTS, varga, vargaChart, vargaTable, birthMargins, KOOTAS, KOOTA_TABLES, ashtaKoota, moonNakPada };
});

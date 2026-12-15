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
  // ---- named yogas and doshas: XALEN's set, by whole signs, each with the rule used; qualifiers and cancellations are notes, never applied
  const OWN = { Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5], Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10] };
  const EXALT = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 };
  const FIVE = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'], SEVEN = ['Sun', 'Moon', ...FIVE];
  const SARP_TYPE = ['Anant', 'Kulik', 'Vasuki', 'Shankhpal', 'Padma', 'Mahapadma', 'Takshak', 'Karkotak', 'Shankhachud', 'Ghatak', 'Vishdhar', 'Sheshnag'];
  const H = (x, from) => ((x - from + 12) % 12) + 1;
  function yogas(N) { // N.points[g]: { lon, sign, combust? }. Returns [{ key, name, kind, present, rule, notes, from? }]
    const p = N.points, sg = Object.fromEntries(POINTS.map(g => [g, p[g].sign])), hs = (g, from = 'Lagna') => H(sg[g], sg[from]);
    const kendra = h => [1, 4, 7, 10].includes(h), lord = n => SIGN_LORD[(sg.Lagna + n - 1) % 12], list = a => a.join(', ');
    const y = (key, name, kind, present, rule, notes = []) => ({ key, name, kind, present, rule, notes: present ? notes.filter(Boolean) : [] });
    const mahapurusha = (g, name, key) => y(key, `${name} (Mahapurusha)`, 'yoga', (OWN[g].includes(sg[g]) || EXALT[g] === sg[g]) && kendra(hs(g)), `${g} in its own or exaltation sign in a kendra from the lagna`);
    const jupWeak = [sg.Jupiter === (EXALT.Jupiter + 6) % 12 && 'debilitated', FRIEND.Jupiter[1].includes(SIGN_LORD[sg.Jupiter]) && "in an enemy's sign", p.Jupiter.combust && 'combust'].filter(Boolean);
    const kendraPlanets = ['Sun', ...FIVE].filter(g => kendra(hs(g)) || kendra(hs(g, 'Moon')));
    const vip = (n, name, key) => y(key, `${name} (Viparita Raja)`, 'yoga', [6, 8, 12].includes(hs(lord(n))), `the ${n}th lord (${lord(n)}) in the 6th, 8th or 12th`);
    const war = [];
    FIVE.forEach((a, i) => FIVE.slice(i + 1).forEach(b => { const d = Math.abs(p[a].lon - p[b].lon) % 360, s = Math.min(d, 360 - d); if (s <= 1) war.push(`${a} and ${b} ${s.toFixed(2)}° apart`); }));
    const mangFrom = [['Lagna', 'lagna'], ['Moon', 'Moon'], ['Venus', 'Venus']].filter(([g]) => [1, 2, 4, 7, 8, 12].includes(hs('Mars', g))).map(([, l]) => l);
    const marsNak = Math.floor((p.Mars.lon % 360) * 27 / 360);
    const mangCancel = [OWN.Mars.includes(sg.Mars) && 'Mars in its own sign', sg.Mars === EXALT.Mars && 'Mars exalted', [5, 7, 9].includes(hs('Mars', 'Jupiter')) && 'Jupiter aspects Mars',
      [4, 13, 22].includes(marsNak) && 'Mars in Mrigashira, Chitra or Dhanishta'].filter(Boolean);
    const fromRahu = SEVEN.map(g => hs(g, 'Rahu')), sarp = fromRahu.every(h => h <= 7), amrit = !sarp && fromRahu.every(h => h >= 7 || h === 1);
    return [
      mahapurusha('Mars', 'Ruchaka', 'ruchaka'), mahapurusha('Mercury', 'Bhadra', 'bhadra'), mahapurusha('Jupiter', 'Hamsa', 'hamsa'),
      mahapurusha('Venus', 'Malavya', 'maalavya'), mahapurusha('Saturn', 'Sasa', 'sasa'),
      y('gaja_kesari', 'Gaja Kesari', 'yoga', kendra(hs('Jupiter', 'Moon')), 'Jupiter in a kendra from the Moon',
        [jupWeak.length ? `weaker: Jupiter ${list(jupWeak)}` : 'Jupiter is not debilitated, in an enemy\'s sign or combust (the stricter reading also holds)']),
      y('budha_aaditya', 'Budha-Aditya', 'yoga', sg.Sun === sg.Mercury, 'Sun and Mercury in the same sign', [p.Mercury.combust && 'weaker: Mercury combust']),
      y('chandra_mangala', 'Chandra-Mangala', 'yoga', sg.Moon === sg.Mars, 'Moon and Mars in the same sign'),
      vip(6, 'Harsha', 'harsha'), vip(8, 'Sarala', 'sarala'), vip(12, 'Vimala', 'vimala'),
      y('kemadruma', 'Kemadruma', 'dosha', FIVE.every(g => ![2, 12].includes(hs(g, 'Moon'))), 'no planet (Mars to Saturn) 2nd or 12th from the Moon',
        [kendraPlanets.length ? `often taken as cancelled: ${list(kendraPlanets)} in a kendra from the lagna or the Moon` : 'no planet in a kendra from the lagna or the Moon to cancel it']),
      { ...y('manglik', 'Manglik (Mangal dosha)', 'dosha', mangFrom.length > 0, 'Mars in the 1st, 2nd, 4th, 7th, 8th or 12th from the lagna, the Moon or Venus',
        [`counted from the ${list(mangFrom)}`, mangCancel.length && `cancellations often cited: ${list(mangCancel)}`]), from: mangFrom },
      y('kala_sarpa', amrit ? 'Kaal Amrit' : 'Kaal Sarp', 'dosha', sarp || amrit, 'all seven planets on one side of the Rahu-Ketu axis',
        [`${SARP_TYPE[hs('Rahu') - 1]} type (Rahu in the ${hs('Rahu')}${['st', 'nd', 'rd'][hs('Rahu') - 1] || 'th'} house)`, SEVEN.some(g => sg[g] === sg.Rahu || sg[g] === sg.Ketu) && 'partial: a planet shares a sign with Rahu or Ketu']),
      y('guru_chandala', 'Guru Chandala', 'dosha', sg.Jupiter === sg.Rahu || sg.Jupiter === sg.Ketu, 'Jupiter with Rahu or Ketu'),
      y('shrapit', 'Shrapit', 'dosha', sg.Saturn === sg.Rahu, 'Saturn with Rahu'),
      y('graha_yuddha', 'Graha Yuddha (planetary war)', 'dosha', war.length > 0, 'two of Mars to Saturn within 1° of longitude', war),
    ];
  }
  // ---- Jaimini: chara karakas (Jaimini's seven, Parashara's eight with Rahu) and the twelve arudha padas
  const KARAKAS = ['Atmakaraka', 'Amatyakaraka', 'Bhratrikaraka', 'Matrikaraka', 'Pitrikaraka', 'Putrakaraka', 'Gnatikaraka', 'Darakaraka'];
  function charaKarakas(N, eight) { // highest degree in its sign first; in the eight scheme Rahu counts back from the end of its sign
    const deg = g => (g === 'Rahu' ? 30 - (N.points.Rahu.lon % 30) : N.points[g].lon % 30);
    const names = eight ? KARAKAS : KARAKAS.filter(k => k !== 'Pitrikaraka');
    return [...SEVEN, ...(eight ? ['Rahu'] : [])].sort((a, b) => deg(b) - deg(a)).map((planet, i) => ({ karaka: names[i], planet, deg: deg(planet) }));
  }
  const PADAS = ['Arudha Lagna', 'Dhana', 'Vikrama', 'Matri', 'Mantra', 'Roga', 'Dara', 'Mrityu', 'Pitri', 'Rajya', 'Labha', 'Upapada'];
  const CO_LORD = { 7: 'Ketu', 10: 'Rahu' }; // Scorpio and Aquarius have a second lord in Jaimini
  function arudhas(N) { // A1..A12: count from the house to its lord, as far again; the 1st or 7th from the house becomes the 10th from there
    const sg = g => N.points[g].sign, pada = (h, l) => { const p = (2 * l - h + 24) % 12, d = (p - h + 12) % 12; return d === 0 || d === 6 ? (p + 9) % 12 : p; };
    return PADAS.map((name, i) => {
      const h = (sg('Lagna') + i) % 12, sign = pada(h, sg(SIGN_LORD[h])), alt = CO_LORD[h] ? pada(h, sg(CO_LORD[h])) : sign;
      return { n: i + 1, name, sign, lord: SIGN_LORD[h], coLord: CO_LORD[h], alt: alt === sign ? null : alt };
    });
  }
  // ---- sensitive degrees: Gandanta (3°20′ either side of a water-fire junction), Pushkara navamsa and bhaga, Mrityu bhaga (1° orbs)
  const PUSHKARA_NAV = [[7, 9], [3, 5], [6, 8], [1, 3]]; // the navamsas (1-9 within the sign) of fire, earth, air and water signs
  const PUSHKARA_BHAGA = [21, 14, 24, 7]; // the 21st degree of fire signs, 14th of earth, 24th of air, 7th of water
  const MRITYU = { // the commonly quoted table, degree in each sign from Aries; nodes and lagna left out (their rows vary)
    Sun: [20, 9, 12, 6, 8, 24, 16, 17, 22, 2, 3, 23], Moon: [26, 12, 13, 25, 24, 11, 26, 14, 13, 25, 5, 12], Mars: [19, 28, 25, 23, 29, 28, 14, 21, 2, 15, 11, 6],
    Mercury: [15, 14, 13, 12, 8, 18, 20, 10, 21, 22, 7, 5], Jupiter: [19, 29, 12, 27, 6, 4, 13, 10, 17, 11, 15, 28], Venus: [28, 15, 11, 17, 10, 13, 4, 6, 27, 12, 29, 19],
    Saturn: [10, 4, 7, 9, 12, 16, 3, 18, 28, 14, 13, 15] };
  function degrees(N) { // for the lagna and the nine grahas
    return POINTS.map(g => {
      const lon = N.points[g].lon, s = Math.floor(lon / 30), d = lon % 30, pb = PUSHKARA_BHAGA[s % 4];
      return { point: g, gandanta: Math.min(...[0, 120, 240, 360].map(b => Math.abs(lon - b))) <= 10 / 3,
        pushkaraNavamsa: PUSHKARA_NAV[s % 4].includes(Math.floor(d / (10 / 3)) + 1), pushkaraBhaga: d > pb - 1 && d <= pb,
        mrityu: MRITYU[g] ? Math.abs(d - MRITYU[g][s]) <= 1 : false };
    });
  }
  // ---- Yogini (36-year cycle) and Ashtottari (108 years) dashas from the natal Moon; years of 365.25 days, as for Vimshottari
  const YOGINI = [['Mangala', 'Moon', 1], ['Pingala', 'Sun', 2], ['Dhanya', 'Jupiter', 3], ['Bhramari', 'Mars', 4], ['Bhadrika', 'Mercury', 5],
    ['Ulka', 'Saturn', 6], ['Siddha', 'Venus', 7], ['Sankata', 'Rahu', 8]];
  const ASHTOTTARI = [['Sun', 6], ['Moon', 15], ['Mars', 8], ['Mercury', 17], ['Saturn', 10], ['Jupiter', 19], ['Rahu', 12], ['Venus', 21]].map(([l, y]) => [l, l, y]);
  const ASHTOTTARI_NAKS = [[5, 6, 7, 8], [9, 10, 11], [12, 13, 14, 15], [16, 17, 18], [19, 20, 21], [22, 23, 24], [25, 26, 0, 1], [2, 3, 4]]; // from Ardra; Abhijit dropped
  function altDasha(N, system, upTo) { // mahas with their antars, from the one running at birth until upTo (ms)
    const list = system === 'yogini' ? YOGINI : ASHTOTTARI, total = system === 'yogini' ? 36 : 108, YEAR = 365.25 * 864e5;
    const pos = (N.points.Moon.lon * 27) / 360, nk = Math.floor(pos);
    // the Yogini starts (nakshatra number + 3) mod 8 into its list; Ashtottari's balance runs over the whole group of nakshatras
    const i0 = system === 'yogini' ? (nk + 3) % 8 : ASHTOTTARI_NAKS.findIndex(g => g.includes(nk));
    const done = system === 'yogini' ? pos - nk : (ASHTOTTARI_NAKS[i0].indexOf(nk) + pos - nk) / ASHTOTTARI_NAKS[i0].length;
    const out = [];
    for (let k = 0, t = N.birthMs - done * list[i0][2] * YEAR; t < upTo; k++) {
      const [name, lord, y] = list[(i0 + k) % 8];
      let a = t;
      const antars = list.map((_, j) => { const [n2, l2, y2] = list[(i0 + k + j) % 8], r = { name: n2, lord: l2, start: a, end: a + ((y * y2) / total) * YEAR }; a = r.end; return r; });
      out.push({ name, lord, start: t, end: t + y * YEAR, antars });
      t += y * YEAR;
    }
    return out;
  }
  // ---- Varshaphala (Tajaka): the chart of the moment the Sun returns to its birth sidereal longitude
  const SID_YEAR = 365.256363 * 864e5, wrap180 = d => ((d % 360) + 540) % 360 - 180;
  function varsha(N, JE, age, lat = N.birthLat, lon = N.birthLon) { // age: completed years; lat, lon: where the year is cast
    const { sidLon, ascSid, at } = JE._internal, gap = ms => wrap180(sidLon('Sun', at(ms)) - N.points.Sun.lon);
    let ms = N.birthMs + age * SID_YEAR;
    for (let i = 0; i < 5; i++) ms -= (gap(ms) / 0.9856) * 864e5; // the Sun's mean daily motion: each step cuts the error about 30-fold
    const t = at(ms), points = {};
    for (const g of POINTS) {
      const l = g === 'Lagna' ? ascSid(t, lat, lon) : sidLon(g, t);
      points[g] = { lon: l, sign: Math.floor(l / 30), retro: !['Lagna', 'Rahu', 'Ketu'].includes(g) && wrap180(sidLon(g, at(ms + 432e5)) - sidLon(g, at(ms - 432e5))) < 0 };
    }
    const muntha = (N.points.Lagna.sign + age) % 12; // starts in the birth lagna, one sign a year
    return { ms, points, muntha, munthaHouse: ((muntha - points.Lagna.sign + 12) % 12) + 1, munthaLord: SIGN_LORD[muntha] };
  }
  const KOOTA_TABLES = { animals: ANIMALS, animalOfNakshatra: YONI_OF, yoni: YONI, ganaOfNakshatra: GANA, gana: GANA_PTS, nadiOfNakshatra: NADI,
    vashya: VASHYA, signLord: SIGN_LORD, varnaRank: 'water 0 Brahmin, fire 1 Kshatriya, air 2 Vaishya, earth 3 Shudra; 1 point when the boy ranks at or above the girl' };
  return { VARGAS, POINTS, varga, vargaChart, vargaTable, birthMargins, KOOTAS, KOOTA_TABLES, ashtaKoota, moonNakPada, yogas, charaKarakas, arudhas, varsha, degrees, altDasha };
});

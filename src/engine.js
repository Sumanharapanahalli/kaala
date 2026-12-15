/*! Jyotish day engine: a port of engine.py + dayplan.py (scoring_version 1) to JavaScript.
 * Positions: astronomy-engine (MIT, Don Cross) with a Lahiri ayanamsha fitted to Swiss Ephemeris output
 * (app/test/fit_offset.js); checked against the Python reference by app/test/compare.js. */
(function (root, factory) {
  const A = root.Astronomy || (typeof require === 'function' ? require('../vendor/astronomy.js') : undefined);
  const api = factory(A);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.JE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (A) {
  'use strict';
  const DAY = 86400000, MIN = 60000, D2R = Math.PI / 180;
  const NAK = 360 / 27, ORB = 1;
  const RASHI_LORD = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
  const DASHA_ORDER = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
  const DASHA_YEARS = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };
  const YEAR = 365.25 * DAY;
  const PLANETS7 = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const GRAHAS = [...PLANETS7, 'Rahu', 'Ketu'];
  const NATURAL_MALEFIC = new Set(['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu']);
  const EXALT = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 };
  const OWN = { Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5], Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10] };
  const COMBUST = { Moon: 12, Mars: 17, Mercury: 14, Jupiter: 11, Venus: 10, Saturn: 15 };
  const COMBUST_RETRO = { Mercury: 12, Venus: 8 };
  const KAKSHYA = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon', 'Lagna'];
  const BAV = {
    Sun: { Sun: [1, 2, 4, 7, 8, 9, 10, 11], Moon: [3, 6, 10, 11], Mars: [1, 2, 4, 7, 8, 9, 10, 11], Mercury: [3, 5, 6, 9, 10, 11, 12], Jupiter: [5, 6, 9, 11], Venus: [6, 7, 12], Saturn: [1, 2, 4, 7, 8, 9, 10, 11], Lagna: [3, 4, 6, 10, 11, 12] },
    Moon: { Sun: [3, 6, 7, 8, 10, 11], Moon: [1, 3, 6, 7, 10, 11], Mars: [2, 3, 5, 6, 9, 10, 11], Mercury: [1, 3, 4, 5, 7, 8, 10, 11], Jupiter: [1, 4, 7, 8, 10, 11, 12], Venus: [3, 4, 5, 7, 9, 10, 11], Saturn: [3, 5, 6, 11], Lagna: [3, 6, 10, 11] },
    Mars: { Sun: [3, 5, 6, 10, 11], Moon: [3, 6, 11], Mars: [1, 2, 4, 7, 8, 10, 11], Mercury: [3, 5, 6, 11], Jupiter: [6, 10, 11, 12], Venus: [6, 8, 11, 12], Saturn: [1, 4, 7, 8, 9, 10, 11], Lagna: [1, 3, 6, 10, 11] },
    Mercury: { Sun: [5, 6, 9, 11, 12], Moon: [2, 4, 6, 8, 10, 11], Mars: [1, 2, 4, 7, 8, 9, 10, 11], Mercury: [1, 3, 5, 6, 9, 10, 11, 12], Jupiter: [6, 8, 11, 12], Venus: [1, 2, 3, 4, 5, 8, 9, 11], Saturn: [1, 2, 4, 7, 8, 9, 10, 11], Lagna: [1, 2, 4, 6, 8, 10, 11] },
    Jupiter: { Sun: [1, 2, 3, 4, 7, 8, 9, 10, 11], Moon: [2, 5, 7, 9, 11], Mars: [1, 2, 4, 7, 8, 10, 11], Mercury: [1, 2, 4, 5, 6, 9, 10, 11], Jupiter: [1, 2, 3, 4, 7, 8, 10, 11], Venus: [2, 5, 6, 9, 10, 11], Saturn: [3, 5, 6, 12], Lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11] },
    Venus: { Sun: [8, 11, 12], Moon: [1, 2, 3, 4, 5, 8, 9, 11, 12], Mars: [3, 5, 6, 9, 11, 12], Mercury: [3, 5, 6, 9, 11], Jupiter: [5, 8, 9, 10, 11], Venus: [1, 2, 3, 4, 5, 8, 9, 10, 11], Saturn: [3, 4, 5, 8, 9, 10, 11], Lagna: [1, 2, 3, 4, 5, 8, 9, 11] },
    Saturn: { Sun: [1, 2, 4, 7, 8, 10, 11], Moon: [3, 6, 11], Mars: [3, 5, 6, 10, 11, 12], Mercury: [6, 8, 9, 10, 11, 12], Jupiter: [5, 6, 11, 12], Venus: [6, 11, 12], Saturn: [3, 5, 6, 11], Lagna: [1, 3, 4, 6, 10, 11] },
  };
  const BAV_TOTALS = { Sun: 48, Moon: 49, Mars: 39, Mercury: 54, Jupiter: 56, Venus: 52, Saturn: 39 };
  const GOCHARA = {
    Sun: { 3: 9, 6: 12, 10: 4, 11: 5 }, Moon: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 }, Mars: { 3: 12, 6: 9, 11: 5 },
    Mercury: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 }, Jupiter: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
    Venus: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 }, Saturn: { 3: 12, 6: 9, 11: 5 },
    Rahu: { 3: 12, 6: 9, 11: 5 }, Ketu: { 3: 12, 6: 9, 11: 5 },
  };
  const NO_VEDHA = new Set(['Sun|Saturn', 'Saturn|Sun', 'Moon|Mercury', 'Mercury|Moon']);
  const ASPECTS = { Mars: [4, 7, 8], Jupiter: [5, 7, 9], Saturn: [3, 7, 10], Rahu: [5, 7, 9], Ketu: [5, 7, 9] };
  const CHANDRABALA = new Set([1, 3, 6, 7, 10, 11]);
  const TARAS = ['Janma', 'Sampat', 'Vipat', 'Kshema', 'Pratyari', 'Sadhaka', 'Naidhana', 'Mitra', 'Parama Mitra'];
  const GOOD_TARAS = new Set(['Sampat', 'Kshema', 'Sadhaka', 'Mitra', 'Parama Mitra']);
  const WEAK_TARAS = new Set(['Vipat', 'Pratyari', 'Naidhana']);
  const VARA = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']; // by UTC weekday of the local date
  const RK_PART = [8, 2, 7, 5, 6, 4, 3], YAMA_PART = [5, 4, 3, 2, 1, 7, 6], GULIKA_PART = [7, 6, 5, 4, 3, 2, 1]; // eighths of daytime
  // Panchanga: tithi = (Moon − Sun) / 12°, karana = half a tithi, yoga = (Sun + Moon, sidereal) / 13°20′
  const TITHI = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
    'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];
  const TITHI_GROUP = ['Nanda', 'Bhadra', 'Jaya', 'Rikta', 'Purna'];
  const YOGA = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi',
    'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla',
    'Brahma', 'Indra', 'Vaidhriti'];
  const KARANA7 = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garaja', 'Vanija', 'Vishti'];
  const tithiName = i => (i === 14 ? 'Purnima' : i === 29 ? 'Amavasya' : `${i < 15 ? 'Shukla' : 'Krishna'} ${TITHI[i % 15]}`);
  const karanaName = i => (i === 0 ? 'Kimstughna' : i >= 57 ? ['Shakuni', 'Chatushpada', 'Naga'][i - 57] : KARANA7[(i - 1) % 7]);
  const DASHA_LEVELS = ['Maha', 'Antar', 'Pratyantar', 'Sookshma', 'Prana'];
  const NAT_FRIEND = { // naisargika maitri (BPHS): [friends, enemies]; the rest are neutral
    Sun: [['Moon', 'Mars', 'Jupiter'], ['Venus', 'Saturn']], Moon: [['Sun', 'Mercury'], []], Mars: [['Sun', 'Moon', 'Jupiter'], ['Mercury']],
    Mercury: [['Sun', 'Venus'], ['Moon']], Jupiter: [['Sun', 'Moon', 'Mars'], ['Mercury', 'Venus']], Venus: [['Mercury', 'Saturn'], ['Sun', 'Moon']],
    Saturn: [['Mercury', 'Venus'], ['Sun', 'Moon', 'Mars']] };
  const CHALDEAN = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];
  // Lahiri ayanamsha (deg) = cubic in Julian centuries TT from J2000, fitted to Swiss Ephemeris 1950-2080
  const AYAN = [23.857092325670802, 1.3968879372605192, 0.0003070804444377602, -3.76877980878652e-8];

  // ---- day-plan scoring (dayplan.py, scoring_version 1)
  const SCORING_VERSION = 2; // 2: activities with the Panchanga; bump on any scoring change (it keys the year cache)
  const CATS = ['Work', 'Money', 'Personal', 'Health', 'Mind'];
  const HOUSE_WEIGHT = { 1: { Health: 1.0, Mind: 0.4 }, 2: { Money: 1.0, Personal: 0.4 }, 3: { Work: 0.5, Mind: 0.3 },
    4: { Personal: 0.8, Mind: 0.6 }, 5: { Mind: 0.6, Personal: 0.6, Money: 0.4 }, 6: { Work: 0.6, Health: 0.4 },
    7: { Personal: 1.0, Work: 0.4 }, 8: {}, 9: { Mind: 0.6, Money: 0.3, Work: 0.3 }, 10: { Work: 1.0 },
    11: { Money: 1.0, Personal: 0.3 }, 12: {} };
  const PENALTY = { 8: { Health: -1.0, Mind: -1.0, Money: -0.5 }, 12: { Money: -1.0, Health: -0.5, Mind: -0.5 } };
  const NATURE = { yogakaraka: 1.0, benefic: 0.6, neutral: 0.0, malefic: -0.6 };
  const DASHA_WEIGHT = { maha: 2, antar: 3, pratyantar: 2 };
  const SLOW_WEIGHT = { Saturn: 1.0, Jupiter: 1.0, Rahu: 1.0, Ketu: 1.0, Sun: 0.6, Mars: 0.6, Mercury: 0.6, Venus: 0.6 };
  const W = { slow: 6, slowPen: 3, moon: 12, moonPen: 6, lagna: 14, lagnaPen: 6, hora: 8, event: 10 };
  const WAKING = [7, 23];
  const RASHI_NAME = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
  const NAK_NAME = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha',
    'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha',
    'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
  // Muhurta classes of the 27 nakshatras (fixed, movable, fierce, mixed, swift, soft, sharp)
  const NAK_NATURE = ['Kshipra', 'Ugra', 'Mishra', 'Dhruva', 'Mridu', 'Tikshna', 'Chara', 'Kshipra', 'Tikshna', 'Ugra', 'Ugra', 'Dhruva',
    'Kshipra', 'Mridu', 'Chara', 'Mishra', 'Mridu', 'Tikshna', 'Tikshna', 'Ugra', 'Dhruva', 'Chara', 'Chara', 'Chara', 'Ugra', 'Dhruva', 'Mridu'];

  // ---- activities (scoring v1): houses that speak for each, the planets that rule it, then classical timing rules
  const ACTS = [
    ['career', 'Career moves', { 10: 1, 11: 0.4, 6: 0.3 }, { Sun: 0.5, Saturn: 0.5, Mercury: 0.3 }],
    ['money', 'Invest or buy', { 2: 1, 11: 1, 5: 0.3, 12: -0.8 }, { Jupiter: 0.6, Venus: 0.4, Mercury: 0.3 }],
    ['risk', 'Take risks', { 5: 1, 8: 0.5, 11: 0.5, 12: -0.5 }, { Rahu: 0.6, Mars: 0.5, Jupiter: 0.4 }],
    ['travel', 'Travel', { 3: 0.8, 9: 0.8, 12: 0.6, 7: 0.3 }, { Moon: 0.5, Mercury: 0.3, Rahu: 0.3 }],
    ['sport', 'Sports and exercise', { 1: 0.8, 6: 0.6, 3: 0.6 }, { Mars: 0.7, Sun: 0.5 }],
    ['health', 'Health care, treatment', { 6: 0.8, 1: 0.6, 8: -0.6, 12: 0.3 }, { Moon: 0.5, Jupiter: 0.4, Sun: 0.3, Mars: 0.3 }],
    ['rest', 'Rest and recovery', { 12: 0.8, 4: 0.6 }, { Moon: 0.5, Ketu: 0.4 }],
    ['love', 'Love and romance', { 7: 0.8, 5: 0.8 }, { Venus: 0.7, Moon: 0.4 }],
    ['home', 'Family and home', { 4: 1, 2: 0.6 }, { Moon: 0.6, Venus: 0.3 }],
    ['talks', 'Talks, deals, contracts', { 3: 0.6, 7: 0.8, 11: 0.4 }, { Mercury: 0.7, Jupiter: 0.4 }],
    ['study', 'Study and exams', { 4: 0.4, 5: 0.8, 9: 0.6 }, { Mercury: 0.6, Jupiter: 0.6 }],
    ['create', 'Creative work', { 5: 1, 3: 0.4 }, { Venus: 0.6, Moon: 0.4, Mercury: 0.3 }],
    ['spirit', 'Spiritual practice', { 9: 0.8, 12: 0.8, 5: 0.3 }, { Jupiter: 0.6, Ketu: 0.5, Moon: 0.3 }],
    ['start', 'Start something new', { 1: 0.6, 10: 0.6, 11: 0.6 }, { Jupiter: 0.5, Sun: 0.4, Moon: 0.4 }],
    ['property', 'Property or vehicle', { 4: 1 }, { Venus: 0.5, Mars: 0.4, Moon: 0.3 }],
    ['dispute', 'Disputes, competition', { 6: 1, 3: 0.5 }, { Mars: 0.6, Saturn: 0.4, Sun: 0.3 }],
    ['social', 'Networking, social', { 11: 1, 7: 0.4, 3: 0.3 }, { Venus: 0.4, Mercury: 0.4, Jupiter: 0.3 }],
    ['decide', 'Big decisions', { 1: 0.4, 9: 0.4, 10: 0.4 }, { Jupiter: 0.5, Mercury: 0.5, Moon: 0.5 }],
  ];
  const ACT_BY_HOUSE = {};
  for (const [k, , hs] of ACTS) for (const h in hs) (ACT_BY_HOUSE[h] = ACT_BY_HOUSE[h] || []).push([k, hs[h]]);
  // Chart-independent centre and spread of each activity's raw day score, measured by tools/calibrate.js over many
  // charts and two years. Each activity is rescaled to mean 50 and spread ACT_SD, so none is green or red by formula.
  const ACT_SD = 9;
  const ACT_CAL = { career: [50.2, 9.5], money: [50.9, 10.1], risk: [50.0, 8.7], travel: [50.0, 10.4], sport: [51.4, 9.4],
    health: [56.6, 9.2], rest: [52.0, 8.3], love: [52.6, 8.9], home: [53.1, 8.7], talks: [44.5, 7.9], study: [56.8, 6.9],
    create: [55.3, 8.4], spirit: [57.0, 7.9], start: [51.2, 13.5], property: [53.5, 8.5], dispute: [53.0, 8.0],
    social: [48.6, 7.3], decide: [52.6, 11.1] }; // calibrate.js raw 40 6, 2026-12-13, with the Panchanga rules
  const W_KARAKA = 10;
  const NATURE_EN = { Chara: 'movable', Kshipra: 'swift', Dhruva: 'fixed', Mridu: 'soft', Ugra: 'fierce', Tikshna: 'sharp', Mishra: 'mixed' };
  function actRule(k, f, slow) { // classical muhurta adjustments, as [reason, score points]
    const n = f.moonNature, good = GOOD_TARAS.has(f.tara), weak = WEAK_TARAS.has(f.tara), fierce = n === 'Ugra' || n === 'Tikshna';
    const out = [], moon = p => out.push([`Moon in a ${NATURE_EN[n]} (${n}) nakshatra`, p]);
    const c8 = p => { if (f.chandrashtama) out.push(['Chandrashtama', p]); };
    const tara = (g, w) => { if (good && g) out.push([`Tara ${f.tara}`, g]); else if (weak && w) out.push([`Tara ${f.tara}`, w]); };
    const cb = p => out.push([f.chandrabala ? 'Chandrabala' : 'No Chandrabala', f.chandrabala ? p : -p]);
    const me = slow.Mercury;
    switch (k) {
      case 'travel': if (n === 'Chara') moon(8); else if (n === 'Kshipra') moon(4); else if (n === 'Dhruva') moon(-4); c8(-8); break;
      case 'start': tara(6, -8); cb(6); c8(-10); if (n === 'Dhruva') moon(4); else if (fierce) moon(-4); break;
      case 'risk': c8(-10); tara(0, -6); break;
      case 'health': c8(-10); if (f.moonKb) out.push(['Moon on a kakshya bindu', 4]); break;
      case 'sport': if (slow.Mars && slow.Mars.q < 0) out.push(['Mars weak in transit', -6]); break;
      case 'talks': if (me && (me.combust || me.retro)) out.push([`Mercury ${[me.combust && 'combust', me.retro && 'retrograde'].filter(Boolean).join(' and ')}`, -6]); break;
      case 'property': if (n === 'Dhruva') moon(8); break;
      case 'love': if (n === 'Mridu') moon(4); else if (fierce) moon(-4); break;
      case 'create': if (n === 'Mridu') moon(4); break;
      case 'dispute': if (fierce) moon(6); break;
      case 'decide': cb(6); c8(-10); break;
      case 'money': tara(4, -4); break;
    }
    return out;
  }

  // ---- behavioural vocabulary (what an influence feels like; no planet names reach the reader)
  const TRAIT = { Sun: ['Confident', 'Ego-prone'], Moon: ['Calm', 'Moody'], Mars: ['Driven', 'Impatient'],
    Mercury: ['Articulate', 'Scattered'], Jupiter: ['Optimistic', 'Over-promising'], Venus: ['Warm', 'Indulgent'],
    Saturn: ['Disciplined', 'Weighed down'], Rahu: ['Ambitious', 'Restless'], Ketu: ['Intuitive', 'Withdrawn'] };
  const THEME = { 1: 'Self and health', 2: 'Money, family, speech', 3: 'Calls, writing, errands', 4: 'Home and rest',
    5: 'Creative work, learning', 6: 'Chores, fixing problems', 7: 'Partners and clients', 8: 'Research; avoid risks',
    9: 'Mentors, planning, faith', 10: 'Career spotlight', 11: 'Networking and gains', 12: 'Quiet solo work, rest' };
  const AREA_OF_HOUSE = { 1: 'yourself and your health', 2: 'money and family', 3: 'communication and effort',
    4: 'home and peace of mind', 5: 'creativity and learning', 6: 'daily work and routines', 7: 'partners and clients',
    8: 'research and shared finances', 9: 'mentors and beliefs', 10: 'career and status', 11: 'gains and networks',
    12: 'spending, rest and travel' };
  const SAY = { Work: ['push key work and meetings', 'keep work to routine'], Money: ['money decisions are fine', 'hold off on spending'],
    Personal: ['good for family and partner time', 'avoid touchy conversations'], Health: ['good energy, exercise', 'rest, go easy on the body'],
    Mind: ['clear head: plan, study, decide', 'mood may dip, keep it light'] };
  const CARE = { Work: 'Keep work simple', Money: 'Hold off on spending', Personal: 'Go gently with people',
    Health: 'Rest more', Mind: 'Protect your mood' };
  // the full Navagraha bija mantras
  const MANTRA = {
    Sun: ['ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः', 'Om Hraam Hreem Hraum Sah Suryaya Namah'],
    Moon: ['ॐ श्रां श्रीं श्रौं सः चन्द्राय नमः', 'Om Shraam Shreem Shraum Sah Chandraya Namah'],
    Mars: ['ॐ क्रां क्रीं क्रौं सः भौमाय नमः', 'Om Kraam Kreem Kraum Sah Bhaumaya Namah'],
    Mercury: ['ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः', 'Om Braam Breem Braum Sah Budhaya Namah'],
    Jupiter: ['ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः', 'Om Graam Greem Graum Sah Gurave Namah'],
    Venus: ['ॐ द्रां द्रीं द्रौं सः शुक्राय नमः', 'Om Draam Dreem Draum Sah Shukraya Namah'],
    Saturn: ['ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः', 'Om Praam Preem Praum Sah Shanaishcharaya Namah'],
    Rahu: ['ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः', 'Om Bhraam Bhreem Bhraum Sah Rahave Namah'],
    Ketu: ['ॐ स्रां स्रीं स्रौं सः केतवे नमः', 'Om Sraam Sreem Sraum Sah Ketave Namah'] };

  // ---- small helpers
  const norm = x => ((x % 360) + 360) % 360;
  const wrap = x => ((((x % 360) + 540) % 360) - 180);
  const clamp = (x, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, x));
  const rashi = lon => Math.floor(lon / 30);
  const nak = lon => Math.floor(lon * 27 / 360);
  const navamsa = lon => Math.floor(lon * 108 / 360) % 12; // D9 sign
  const kakshyaLord = lon => KAKSHYA[Math.floor((lon % 30) / 3.75)];
  const house = (sign, ref) => ((sign - ref + 12) % 12) + 1;
  const pyRound = x => { const f = Math.floor(x), d = x - f; return d > 0.5 ? f + 1 : d < 0.5 ? f : (f % 2 === 0 ? f : f + 1); };
  const round5 = x => 5 * pyRound(x / 5);

  // ---- time zones (never the device zone)
  const fmtCache = {};
  function parts(ms, tz) {
    const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    const o = {};
    for (const p of f.formatToParts(new Date(ms))) o[p.type] = p.value;
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour, mi: +o.minute, s: +o.second };
  }
  function offsetMin(ms, tz) {
    const p = parts(ms, tz);
    return Math.round((Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000) / MIN);
  }
  function localTime(y, m, d, h, tz) { // ms of local y-m-d h:00 in tz
    const want = Date.UTC(y, m - 1, d, h);
    let g = want;
    for (let i = 0; i < 4; i++) g = want - offsetMin(g, tz) * MIN;
    return g;
  }
  const hhmm = (ms, tz) => { const p = parts(ms, tz); return String(p.h).padStart(2, '0') + ':' + String(p.mi).padStart(2, '0'); };
  const ymd = s => s.split('-').map(Number);
  const addDays = (s, n) => { const [y, m, d] = ymd(s); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };

  // ---- astronomy
  const at = ms => A.MakeTime(new Date(ms));
  const ayan = t => { const T = t.tt / 36525; return AYAN[0] + T * (AYAN[1] + T * (AYAN[2] + T * AYAN[3])); };
  function sidLon(g, t) {
    if (g === 'Rahu' || g === 'Ketu') { // mean node (Meeus), mean equinox: no nutation term
      const T = t.tt / 36525;
      const n = 125.04452 - 1934.136261 * T + 0.0020708 * T * T + T * T * T / 450000;
      return norm(n - ayan(t) + (g === 'Ketu' ? 180 : 0));
    }
    const L = g === 'Sun' ? A.SunPosition(t).elon : g === 'Moon' ? A.EclipticGeoMoon(t).lon
      : A.Ecliptic(A.GeoVector(A.Body[g], t, true)).elon;
    return norm(L - ayan(t) - A.e_tilt(t).dpsi / 3600);
  }
  const speed = (g, ms) => wrap(sidLon(g, at(ms + DAY / 2)) - sidLon(g, at(ms - DAY / 2)));
  function ascSid(t, lat, lon) {
    const ramc = (A.SiderealTime(t) * 15 + lon) * D2R, e = A.e_tilt(t).tobl * D2R;
    const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(e) + Math.tan(lat * D2R) * Math.sin(e))) / D2R;
    return norm(asc - ayan(t) - A.e_tilt(t).dpsi / 3600);
  }
  function dignity(g, sign) {
    if (!(g in EXALT)) return '';
    if (sign === EXALT[g]) return 'exalted';
    if (sign === (EXALT[g] + 6) % 12) return 'debilitated';
    return OWN[g].includes(sign) ? 'own' : '';
  }
  function combust(g, lon, sp, sunLon) {
    if (!(g in COMBUST)) return false;
    const orb = sp < 0 && g in COMBUST_RETRO ? COMBUST_RETRO[g] : COMBUST[g];
    return Math.abs(wrap(lon - sunLon)) <= orb;
  }

  // ---- natal chart
  function functionalNature(ls) {
    const out = {};
    for (const g of PLANETS7) {
      const H = OWN[g].map(s => house(s, ls)).sort((a, b) => a - b);
      const has = hs => hs.some(h => H.includes(h));
      let nature;
      if (H.includes(1)) nature = 'benefic';
      else if (has([4, 7, 10]) && has([5, 9])) nature = 'yogakaraka';
      else if (has([5, 9])) nature = 'benefic';
      else if (has([3, 6, 11]) || (H.includes(8) && g !== 'Sun' && g !== 'Moon')) nature = 'malefic';
      else if (has([4, 7, 10])) nature = NATURAL_MALEFIC.has(g) ? 'benefic' : 'neutral';
      else nature = 'neutral';
      out[g] = { owns_houses: H, nature };
    }
    return out;
  }
  function ashtakavarga(signs) {
    const bav = {}, who = {};
    for (const p in BAV) {
      const row = Array(12).fill(0), contrib = Array.from({ length: 12 }, () => []);
      for (const c in BAV[p]) for (const h of BAV[p][c]) { const s = (signs[c] + h - 1) % 12; row[s]++; contrib[s].push(c); }
      if (row.reduce((a, b) => a + b, 0) !== BAV_TOTALS[p]) throw new Error('BAV total ' + p);
      bav[p] = row; who[p] = contrib;
    }
    const sav = Array.from({ length: 12 }, (_, s) => Object.keys(bav).reduce((a, p) => a + bav[p][s], 0));
    return { bav, who, sav };
  }
  function mahadashas(moonLon, birthMs) {
    const first = nak(moonLon) % 9;
    let start = birthMs - ((moonLon % NAK) / NAK) * DASHA_YEARS[DASHA_ORDER[first]] * YEAR;
    const out = [];
    for (let k = 0; k < 10; k++) {
      const lord = DASHA_ORDER[(first + k) % 9];
      out.push([lord, start, start + DASHA_YEARS[lord] * YEAR]);
      start = out[out.length - 1][2];
    }
    return out;
  }
  function subPeriods([lord, start, end]) {
    const i = DASHA_ORDER.indexOf(lord), span = end - start, out = [];
    for (let k = 0; k < 9; k++) {
      const sub = DASHA_ORDER[(i + k) % 9];
      out.push([sub, start, start + span * DASHA_YEARS[sub] / 120]);
      start = out[out.length - 1][2];
    }
    out[8][2] = end; // the last child ends exactly with its parent
    return out;
  }
  function dashaChain(N, ms, levels = 5) { // the running period at each level, Maha first: [lord, start, end]
    const out = [];
    let periods = N.mahas;
    for (let lvl = 0; lvl < levels; lvl++) {
      const p = periods.find(x => x[1] <= ms && ms < x[2]);
      if (!p) break;
      out.push(p);
      periods = subPeriods(p);
    }
    return out;
  }
  function dashaRange(N, a, b, level) { // every period of one level (0 = Maha) overlapping [a, b)
    let periods = N.mahas.filter(p => p[1] < b && a < p[2]);
    for (let lvl = 0; lvl < level; lvl++) periods = periods.flatMap(p => subPeriods(p).filter(q => q[1] < b && a < q[2]));
    return periods;
  }
  function dashaAt(mahas, ms) { // [maha, antar, pratyantar] periods
    const out = [];
    let periods = mahas;
    for (let lvl = 0; lvl < 3; lvl++) {
      const p = periods.find(x => x[1] <= ms && ms < x[2]);
      out.push(p);
      periods = subPeriods(p);
    }
    return out;
  }
  function natalChart(profile) {
    const ms = Date.parse(profile.birth);
    if (!Number.isFinite(ms)) throw new Error('Birth date and time are not valid');
    const t = at(ms), raw = {};
    for (const g of GRAHAS) raw[g] = [sidLon(g, t), speed(g, ms)];
    raw.Lagna = [ascSid(t, profile.lat, profile.lon), 0];
    const ls = rashi(raw.Lagna[0]), points = {};
    for (const g in raw) {
      const [lon, sp] = raw[g], s = rashi(lon);
      points[g] = { lon, sign: s, deg: lon % 30, nak: nak(lon), d9: navamsa(lon), house: house(s, ls), dignity: dignity(g, s), retro: sp < 0,
        combust: combust(g, lon, sp, raw.Sun[0]) };
    }
    const func = functionalNature(ls);
    for (const node of ['Rahu', 'Ketu']) {
      const lord = RASHI_LORD[points[node].sign];
      func[node] = { owns_houses: [], house: points[node].house, dispositor: lord, dispositor_nature: func[lord].nature };
    }
    const signs = {};
    for (const g of [...PLANETS7, 'Lagna']) signs[g] = points[g].sign;
    // every dasha boundary moves this far (ms) per minute of birth-time error, as engine.py's sensitivity()
    const dashaShiftPerMin = -(raw.Moon[1] / 1440) / NAK * DASHA_YEARS[DASHA_ORDER[nak(raw.Moon[0]) % 9]] * YEAR;
    return { birthMs: ms, birthLat: profile.lat, birthLon: profile.lon, points, func, av: ashtakavarga(signs), mahas: mahadashas(raw.Moon[0], ms), ls, dashaShiftPerMin,
      moonSign: points.Moon.sign, janma: points.Moon.nak,
      inSign: Array.from({ length: 12 }, (_, s) => GRAHAS.filter(g => points[g].sign === s)),
      inNak: Array.from({ length: 27 }, (_, n) => GRAHAS.filter(g => points[g].nak === n)) };
  }

  // ---- the influences, measured against the natal chart
  function natureOf(N, g) {
    const f = N.func[g];
    if (g === 'Rahu' || g === 'Ketu') return 0.5 * NATURE[f.dispositor_nature];
    const H = f.owns_houses, base = H.includes(1) && (H.includes(6) || H.includes(8)) ? 0.3 : NATURE[f.nature];
    const dig = N.points[g].dignity;
    return base + (dig === 'exalted' ? 0.2 : dig === 'debilitated' ? -0.2 : 0);
  }
  const housesOf = (N, g) => (g === 'Lagna' ? [1] : [N.points[g].house, ...N.func[g].owns_houses]);
  const aspected = (N, g, s) => (ASPECTS[g] || [7]).flatMap(h => N.inSign[(s + h - 1) % 12]);

  function slowAt(N, pos, retro) { // every graha but the Moon, as engine.py's slow.csv
    const signs = {};
    for (const g of PLANETS7) signs[g] = rashi(pos[g]);
    const out = {};
    for (const g of GRAHAS) {
      if (g === 'Moon') continue;
      const lon = pos[g], s = rashi(lon), hm = house(s, N.moonSign);
      const good = GOCHARA[g][hm] !== undefined;
      const vedha = good ? PLANETS7.filter(x => x !== g && !NO_VEDHA.has(g + '|' + x) && house(signs[x], N.moonSign) === GOCHARA[g][hm]) : [];
      const hasAv = g in BAV;
      const r = { house: house(s, N.ls), favourable: good, vedha, bav: hasAv ? N.av.bav[g][s] : null,
        kb: hasAv ? N.av.who[g][s].includes(kakshyaLord(lon)) : null, combust: combust(g, lon, retro[g] ? -1 : 1, pos.Sun),
        conj: N.inSign[s], asp: aspected(N, g, s),
        sign: s, deg: lon % 30, nak: nak(lon), kakshya: kakshyaLord(lon), fromMoon: hm, retro: g === 'Rahu' || g === 'Ketu' || !!retro[g] };
      let q = natureOf(N, g) + (r.favourable && !r.vedha.length ? 0.3 : -0.3);
      if (r.bav !== null) q += r.bav >= 4 ? 0.2 : -0.2;
      q += (r.kb ? 0.2 : 0) - (r.combust ? 0.3 : 0);
      r.q = clamp(q);
      out[g] = r;
    }
    return out;
  }

  function score(N, f, slow, events, full = true) { // dayplan.Scorer.row; activities ride on the same house activations
    // full = false (lite) does the same arithmetic but keeps no per-source explanations
    const acc = {}, by = {}, act = {}, actBy = {}, accBy = {}; // accBy: each area's points by source, for the explanations
    for (const c of CATS) { acc[c] = 0; accBy[c] = {}; }
    for (const [k] of ACTS) { act[k] = 0; actBy[k] = {}; }
    const note = full ? (k, src, v) => { act[k] += v; actBy[k][src] = (actBy[k][src] || 0) + v; } : (k, src, v) => { act[k] += v; };
    const add = (houses, amount, planet, table = HOUSE_WEIGHT, src = planet) => {
      for (const h of houses) {
        for (const c in table[h] || {}) {
          acc[c] += amount * table[h][c];
          by[planet] = (by[planet] || 0) + amount * table[h][c];
          if (full) accBy[c][src] = (accBy[c][src] || 0) + amount * table[h][c];
        }
        if (table === HOUSE_WEIGHT) for (const [k, w] of ACT_BY_HOUSE[h] || []) note(k, src, amount * w);
      }
    };
    for (const lvl of ['maha', 'antar', 'pratyantar']) add(housesOf(N, f[lvl]), DASHA_WEIGHT[lvl] * natureOf(N, f[lvl]), f[lvl], HOUSE_WEIGHT, `${f[lvl]} ${lvl}dasha`);
    for (const g in slow) {
      const r = slow[g], k = SLOW_WEIGHT[g], src = `${g} transit`;
      add([r.house], W.slow * k * r.q, g, HOUSE_WEIGHT, src);
      if (r.q < 0) add([r.house], W.slowPen * k, g, PENALTY, src);
      for (const x of r.conj) add(housesOf(N, x), 3 * k * (r.q + natureOf(N, x)) / 2, g, HOUSE_WEIGHT, src);
      for (const x of r.asp) add(housesOf(N, x), 2 * k * (r.q + natureOf(N, x)) / 2, g, HOUSE_WEIGHT, src);
    }
    const tara = GOOD_TARAS.has(f.tara) ? 0.3 : WEAK_TARAS.has(f.tara) ? -0.3 : -0.1;
    const qm = clamp((f.chandrabala ? 0.5 : -0.5) + tara + (f.moonKb ? 0.2 : 0));
    add([f.moonHouse], W.moon * qm, 'Moon', HOUSE_WEIGHT, 'Moon transit');
    add([f.moonHouse], W.moonPen, 'Moon', PENALTY, 'Moon transit');
    const mind = (f.chandrabala ? 8 : -8) + 16 * tara;
    acc.Mind += mind; by.Moon = (by.Moon || 0) + mind; accBy.Mind['Chandrabala and tara'] = mind;
    for (const x of new Set([...f.natalInMoonSign, ...f.natalInMoonNak, ...f.natalAspectedByMoon])) add(housesOf(N, x), 3 * (qm + natureOf(N, x)) / 2, 'Moon', HOUSE_WEIGHT, 'Moon transit');
    const ql = clamp(0.5 * natureOf(N, f.hora) + 0.5 * natureOf(N, RASHI_LORD[f.lagnaSign])
      + 0.2 * f.natalInLagna.reduce((a, x) => a + natureOf(N, x), 0));
    add([f.lagnaHouse], W.lagna * ql, f.hora, HOUSE_WEIGHT, 'Rising sign and hora');
    add([f.lagnaHouse], W.lagnaPen, f.hora, PENALTY, 'Rising sign and hora');
    add(N.func[f.hora].owns_houses, W.hora * natureOf(N, f.hora), f.hora, HOUSE_WEIGHT, 'Rising sign and hora');
    const rahu = N.func.Rahu;
    if (f.rahuKalam && NATURE[rahu.dispositor_nature] < 0) add([rahu.house], -4, 'Rahu', HOUSE_WEIGHT, 'Rahu Kalam');
    for (const e of events) add(housesOf(N, e.natal), W.event * natureOf(N, e.transit), e.transit, HOUSE_WEIGHT, `${e.transit} exact on natal ${e.natal}`);
    for (const [k, , , kar] of ACTS) {
      for (const g in kar) note(k, `${g} (karaka)`, W_KARAKA * kar[g] * (g === 'Moon' ? qm : slow[g] ? slow[g].q : 0));
      for (const [why, v] of actRule(k, f, slow)) note(k, why, v);
    }
    return { acc, by, act, actBy, accBy }; // activities still raw: dayPlan adds the Panchanga, then calibrate()
  }
  function calibrate(act, actBy) { // chart-independent centre and spread (ACT_CAL), so every factor ends in final score points
    for (const [k] of ACTS) {
      const [mu, sd] = ACT_CAL[k], sc = ACT_SD / sd;
      if (actBy) {
        for (const src in actBy[k]) actBy[k][src] *= sc;
        actBy[k].Calibration = -sc * (mu - 50);
      }
      act[k] = sc * (act[k] - (mu - 50));
    }
  }
  function dashaPoints(N, lvl, lord) { // what one dasha lord adds (score points) to each area and activity, as score()'s dasha term
    const areas = {}, acts = {}, amount = DASHA_WEIGHT[lvl] * natureOf(N, lord);
    for (const c of CATS) areas[c] = 0;
    for (const [k] of ACTS) acts[k] = 0;
    for (const h of housesOf(N, lord)) {
      for (const c in HOUSE_WEIGHT[h] || {}) areas[c] += amount * HOUSE_WEIGHT[h][c];
      for (const [k, w] of ACT_BY_HOUSE[h] || []) acts[k] += amount * w * ACT_SD / ACT_CAL[k][1];
    }
    return { areas, acts, houses: housesOf(N, lord), amount };
  }

  // ---- Panchanga through a stretch of time, and its muhurta rules for activities
  function panchanga(a, b) { // tithi, karana and yoga spans covering [a, b]: [start, end, index], ends found to the second
    const ix = ms => { const t = at(ms), mo = sidLon('Moon', t), su = sidLon('Sun', t), e = norm(mo - su);
      return [Math.floor(e / 12) % 30, Math.floor(e / 6) % 60, Math.floor(norm(mo + su) / NAK) % 27]; };
    const out = [[], [], []], start = [a, a, a], cur = ix(a);
    for (let p = a; p < b;) {
      const t = Math.min(p + 60 * MIN, b), k = ix(t); // no limb changes twice within an hour
      for (let j = 0; j < 3; j++) if (k[j] !== cur[j]) {
        let lo = p, hi = t;
        while (hi - lo > 1000) { const c = (lo + hi) / 2; if (ix(c)[j] === cur[j]) lo = c; else hi = c; }
        out[j].push([start[j], hi, cur[j]]); start[j] = hi; cur[j] = k[j];
      }
      p = t;
    }
    for (let j = 0; j < 3; j++) out[j].push([start[j], b, cur[j]]);
    return { tithi: out[0], karana: out[1], yoga: out[2] };
  }
  // Muhurta rules from the Panchanga (raw points): tithi groups (Nanda joy, Bhadra prosperity, Jaya victory, Rikta empty,
  // Purna full), Amavasya, Vishti karana, Vyatipata and Vaidhriti yogas, Abhijit muhurta
  function panchaRules(kind, i) {
    if (kind === 'karana') return karanaName(i) === 'Vishti' ? [['Vishti karana', { start: -8, travel: -8, money: -4, property: -4, love: -4, decide: -4, dispute: 4 }]] : [];
    if (kind === 'yoga') return i === 16 || i === 26 ? [[`${YOGA[i]} yoga`, { start: -8, travel: -6, money: -4, property: -4, decide: -6 }]] : [];
    if (kind === 'abhijit') return [['Abhijit muhurta', { start: 6, decide: 4, career: 3 }]];
    const out = [], g = TITHI_GROUP[(i % 15) % 5], name = tithiName(i);
    if (i === 29) out.push(['Amavasya', { start: -8, travel: -6, money: -4, property: -4, love: -4, decide: -6, spirit: 4 }]);
    else if (g === 'Rikta') out.push([`Rikta tithi (${name})`, { start: -6, travel: -4, money: -4, property: -4, love: -3, decide: -4, dispute: 4 }]);
    else if (g === 'Purna') out.push([`Purna tithi (${name})`, { start: 3, money: 3 }]);
    else if (g === 'Jaya') out.push([`Jaya tithi (${name})`, { dispute: 4, sport: 3 }]);
    else if (g === 'Bhadra') out.push([`Bhadra tithi (${name})`, { property: 3, money: 2 }]);
    else out.push([`Nanda tithi (${name})`, { create: 3, social: 3 }]);
    if (i === 10 || i === 25) out.push(['Ekadashi', { spirit: 4 }]);
    if (i === 14) out.push(['Purnima', { spirit: 3 }]);
    return out;
  }

  // ---- a day's scores in 69 characters, for keeping many days on the device:
  // 23 shown values (multiples of 5, one base-36 character each), then the 23 unrounded values ×10 (two characters each)
  const PACK_KEYS = [...CATS, ...ACTS.map(a => a[0])];
  const packDay = pl => PACK_KEYS.map(k => (Math.round((k in pl.avg ? pl.avg[k] : pl.actAvg[k]) / 5)).toString(36)).join('')
    + PACK_KEYS.map(k => Math.round(Math.min(129.5, Math.max(0, k in pl.raw.areas ? pl.raw.areas[k] : pl.raw.acts[k])) * 10).toString(36).padStart(2, '0')).join('');
  function unpackDay(s) {
    const out = { shown: {}, raw: {} }, n = PACK_KEYS.length;
    PACK_KEYS.forEach((k, i) => { out.shown[k] = 5 * parseInt(s[i], 36); out.raw[k] = parseInt(s.substr(n + 2 * i, 2), 36) / 10; });
    return out;
  }

  // ---- the finder, shared by the Year tab and the agent tools: the best stretches of len days for one key (docs/SCORING.md, Finder)
  // values: each date's unrounded value, null where unknown; planOf(date): a full day plan, read only for the few candidates that need it
  function findStretches({ dates, values, len, key, planOf, now = Date.now(), count = 5 }) {
    const r5 = v => 5 * Math.round(v / 5), isAct = !CATS.includes(key) && key !== 'overall', all = [];
    for (let i = 0; i + len <= values.length; i++) {
      const seg = values.slice(i, i + len);
      if (!seg.some(x => x === null)) all.push({ i, seg, mean: seg.reduce((s, x) => s + x, 0) / len, min: Math.min(...seg), bad: seg.filter(x => r5(x) <= 40).length });
    }
    const val = s => (key === 'overall' ? CATS.reduce((t, c) => t + s.scores[c], 0) : s.scores[key]);
    const bestOf = pl => (isAct ? pl.actBest[key] : pl.slots.reduce((p, s) => (val(s) > val(p) ? s : p)));
    const maxBad = len <= 7 ? 0 : Math.floor(len / 7); // long stays: at most one strained day a week
    const picks = [];
    for (const w of all.filter(x => x.bad <= maxBad && r5(x.seg[0]) > 40).sort((p, q) => q.mean - p.mean)) {
      if (picks.length >= count) break;
      if (picks.some(p => Math.abs(p.i - w.i) < len)) continue; // the best stretches that do not overlap
      const pl = planOf(dates[w.i]), best = bestOf(pl);
      if (best.start + 3600e3 < now) continue; // the first day's best hour has gone
      if ((key === 'travel' || key === 'start') && (pl.actAvg[key] < 55 || pl.reason.moon.some(m => m.chandrashtama && m.start <= best.start && best.start < m.end))) continue; // the departure decides
      picks.push({ ...w, best, pct: Math.max(1, Math.round((100 * (all.filter(x => x.mean > w.mean).length + 1)) / all.length)) });
    }
    return { picks, total: all.length };
  }

  // ---- slow-planet turning points over a stretch of days: sign changes of Jupiter, Saturn and the nodes, Jupiter and Saturn stations
  function slowEvents(N, a, b) { // sampled once a day, so dates are good to the day
    const out = [], G = ['Jupiter', 'Saturn', 'Rahu', 'Ketu'];
    let prev = null;
    for (let ms = a; ms <= b; ms += DAY) {
      const t = at(ms), cur = {};
      for (const g of G) cur[g] = { sign: rashi(sidLon(g, t)), retro: g === 'Rahu' || g === 'Ketu' || speed(g, ms) < 0 };
      if (prev) for (const g of G) {
        if (cur[g].sign !== prev[g].sign) out.push({ ms, g, kind: 'sign', sign: cur[g].sign, house: house(cur[g].sign, N.ls), fromMoon: house(cur[g].sign, N.moonSign) });
        if (cur[g].retro !== prev[g].retro) out.push({ ms, g, kind: 'station', retro: cur[g].retro });
      }
      prev = cur;
    }
    return out;
  }

  // ---- eclipses between two moments (astronomy-engine searches), each with where it falls in the sidereal zodiac
  function eclipses(a, b, loc) {
    const out = [];
    for (let e = A.SearchLunarEclipse(new Date(a)); e.peak.date.getTime() < b; e = A.NextLunarEclipse(e.peak)) {
      const r = { body: 'lunar', kind: e.kind, peak: e.peak.date.getTime(), lon: sidLon('Moon', e.peak) };
      if (loc) { // seen from this place when the Moon is above the horizon at mid-eclipse
        const o = new A.Observer(loc.lat, loc.lon, 0), q = A.Equator(A.Body.Moon, e.peak, o, true, true);
        r.local = A.Horizon(e.peak, o, q.ra, q.dec, 'normal').altitude > 0 ? { kind: e.kind } : null;
      }
      out.push(r);
    }
    for (let e = A.SearchGlobalSolarEclipse(new Date(a)); e.peak.date.getTime() < b; e = A.NextGlobalSolarEclipse(e.peak)) {
      const r = { body: 'solar', kind: e.kind, peak: e.peak.date.getTime(), lon: sidLon('Sun', e.peak) };
      if (loc) { // seen from this place: the next local eclipse starting a day before the global peak, if it is the same one
        const l = A.SearchLocalSolarEclipse(new Date(r.peak - DAY), new A.Observer(loc.lat, loc.lon, 0));
        r.local = Math.abs(l.peak.time.date.getTime() - r.peak) < DAY && l.peak.altitude > 0 ? { kind: l.kind, obscuration: l.obscuration, peak: l.peak.time.date.getTime() } : null;
      }
      out.push(r);
    }
    return out.sort((p, q) => p.peak - q.peak);
  }

  // ---- the sky at any moment, for the charts
  function transitAt(N, loc, ms) {
    const t = at(ms), lagna = ascSid(t, loc.lat, loc.lon), planets = {};
    for (const g of GRAHAS) {
      const lon = sidLon(g, t), s = rashi(lon);
      planets[g] = { lon, sign: s, deg: lon % 30, nak: nak(lon), house: house(s, N.ls), fromMoon: house(s, N.moonSign),
        retro: g === 'Rahu' || g === 'Ketu' || (g !== 'Sun' && g !== 'Moon' && speed(g, ms) < 0) };
    }
    return { ms, lagna: rashi(lagna), lagnaDeg: lagna % 30, planets };
  }

  // Choghadiya (shown, not scored): the day's eighths step forward through CHOG_ORDER from the weekday lord;
  // the night's start two places back and step back two at a time
  const CHOG_ORDER = ['Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter', 'Mars'];
  const CHOG_NAME = { Sun: 'Udveg', Venus: 'Char', Mercury: 'Labh', Moon: 'Amrit', Saturn: 'Kaal', Jupiter: 'Shubh', Mars: 'Rog' };
  const DISHA_SHOOL = { Sun: 'west', Moon: 'east', Mars: 'north', Mercury: 'north', Jupiter: 'south', Venus: 'west', Saturn: 'east' };
  function choghadiya(f) {
    const d0 = CHOG_ORDER.indexOf(f.vara);
    return Array.from({ length: 16 }, (_, i) => {
      const day = i < 8, k = i % 8, len = day ? (f.set - f.rise) / 8 : (f.next - f.set) / 8, start = (day ? f.rise : f.set) + k * len;
      const name = CHOG_NAME[CHOG_ORDER[day ? (d0 + k) % 7 : (((d0 - 2 * (k + 1)) % 7) + 7) % 7]];
      return { start, end: start + len, name, good: ['Amrit', 'Shubh', 'Labh'].includes(name) };
    });
  }

  // ---- one local day
  function dayFrame(date, loc) { // sunrise-based horas and Rahu Kalam for the local date
    const [y, m, d] = ymd(date), obs = new A.Observer(loc.lat, loc.lon, 0);
    const mid = localTime(y, m, d, 0, loc.tz);
    const r = A.SearchRiseSet(A.Body.Sun, obs, +1, new Date(mid), 1.2);
    if (!r) return null; // no sunrise (polar day or night)
    const s = A.SearchRiseSet(A.Body.Sun, obs, -1, r.date, 1.2), r2 = A.SearchRiseSet(A.Body.Sun, obs, +1, s.date, 1.2);
    const rise = r.date.getTime(), set = s.date.getTime(), next = r2.date.getTime();
    const vara = VARA[new Date(Date.UTC(y, m - 1, d)).getUTCDay()], v0 = CHALDEAN.indexOf(vara);
    const horas = [];
    for (let n = 0; n < 24; n++) {
      const st = n < 12 ? rise + n * (set - rise) / 12 : set + (n - 12) * (next - set) / 12;
      const en = n < 12 ? rise + (n + 1) * (set - rise) / 12 : set + (n - 11) * (next - set) / 12;
      horas.push([st, en, CHALDEAN[(v0 + n) % 7]]);
    }
    const part = (set - rise) / 8, wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay(), seg = k => [rise + (k - 1) * part, rise + k * part];
    const mu = (set - rise) / 15; // Abhijit: the 8th of the 15 daytime muhurtas
    return { vara, rise, set, next, horas, rk: seg(RK_PART[wd]), yama: seg(YAMA_PART[wd]), gulika: seg(GULIKA_PART[wd]), abhijit: [rise + 7 * mu, rise + 8 * mu] };
  }

  function dayPlan(N, loc, date, opts = {}) { // opts.lite: scores only (same values), for scanning months and years
    const lite = !!opts.lite;
    const [y, m, d] = ymd(date), tz = loc.tz;
    const t0 = localTime(y, m, d, 0, tz), [y2, m2, d2] = ymd(addDays(date, 1)), t1 = localTime(y2, m2, d2, 0, tz);
    const frames = [dayFrame(addDays(date, -1), loc), dayFrame(date, loc)].filter(Boolean);
    if (frames.length < 2) throw new Error('The sun does not rise and set here on this date, so the day cannot be divided.');
    const horas = frames.flatMap(f => f.horas), rks = frames.map(f => f.rk);
    const horaAt = ms => { let h = horas[0]; for (const x of horas) if (x[0] <= ms) h = x; return h; };
    const ascAt = ms => ascSid(at(ms), loc.lat, loc.lon);

    // change points of everything the score reads quickly
    const cuts = new Map([[t0, new Set()], [t1, new Set()]]); // time -> what changes then
    const cut = (t, why) => { if (t > t0 && t < t1) { if (!cuts.has(t)) cuts.set(t, new Set()); cuts.get(t).add(why); } };
    for (const h of horas) cut(h[0], 'hora');
    for (const [a, b] of rks) { cut(a, 'rk'); cut(b, 'rk'); }
    const lagnaCuts = [];
    let prev = rashi(ascAt(t0));
    for (let t = t0 + 2 * MIN; t <= t1; t += 2 * MIN) {
      const s = rashi(ascAt(Math.min(t, t1)));
      if (s === prev) continue;
      let a = t - 2 * MIN, b = Math.min(t, t1);
      while (b - a > 1000) { const c = (a + b) / 2; if (rashi(ascAt(c)) === prev) a = c; else b = c; }
      lagnaCuts.push(b); cut(b, 'lagna'); prev = s;
    }
    const L0 = sidLon('Moon', at(t0)), span = norm(sidLon('Moon', at(t1)) - L0);
    const moonAt = target => { let t = t0 + (norm(target - L0) / span) * (t1 - t0);
      for (let i = 0; i < 8; i++) { const dl = wrap(target - sidLon('Moon', at(t))); t += dl / 13.176 * DAY; if (Math.abs(dl) < 1e-7) break; } return t; };
    const targets = [];
    for (let k = Math.floor(L0 / 3.75) + 1; k * 3.75 <= L0 + span; k++) targets.push([k * 3.75, 'moon']);
    for (let k = Math.floor(L0 / NAK) + 1; k * NAK <= L0 + span; k++) targets.push([k * NAK, 'moon']);
    for (const p of GRAHAS.filter(g => g !== 'Ketu').concat('Lagna')) for (const a of [0, 180]) for (const e of [-ORB, ORB]) {
      const x = norm(N.points[p].lon + a + e);
      if (norm(x - L0) <= span) targets.push([L0 + norm(x - L0), 'contact']);
    }
    for (const [x, why] of targets) cut(moonAt(norm(x)), why);
    for (const p of dashaAt(N.mahas, t0)) cut(p[2], 'dasha');
    const pts = [...cuts.keys()].sort((a, b) => a - b);

    // contacts count on the day they become exact (as engine.py's events.csv)
    const exactToday = {};
    const posAt = ms => { const t = at(ms), o = {}; for (const g of GRAHAS) o[g] = sidLon(g, t); return o; };
    const p0 = posAt(t0), p1 = posAt(t1);
    for (const g of GRAHAS) if (g !== 'Ketu') for (const p of GRAHAS.filter(x => x !== 'Ketu').concat('Lagna')) for (const a of [0, 180]) {
      const goal = norm(N.points[p].lon + a), d0 = wrap(p0[g] - goal), d1 = wrap(p1[g] - goal);
      if ((d0 <= 0) !== (d1 <= 0) && Math.abs(d0 - d1) < 90) exactToday[g + '|' + p + '|' + a] = goal;
    }
    const retro = {}; // combustion orbs read Mercury and Venus; the reasoning view shows them all
    for (const g of ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']) retro[g] = speed(g, t0 + DAY / 2) < 0;

    const rows = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], mid = (a + b) / 2, pos = posAt(mid), t = at(mid);
      const L = rashi(ascSid(t, loc.lat, loc.lon)), ml = pos.Moon, msn = rashi(ml), mn = nak(ml);
      const [maha, antar, praty] = dashaAt(N.mahas, mid), h = horaAt(mid);
      const f = { maha: maha[0], antar: antar[0], pratyantar: praty[0], hora: h[2], rahuKalam: rks.some(([s, e]) => s <= mid && mid < e),
        lagnaSign: L, lagnaHouse: house(L, N.ls), natalInLagna: N.inSign[L], moonHouse: house(msn, N.ls),
        chandrabala: CHANDRABALA.has(house(msn, N.moonSign)), tara: TARAS[(((mn - N.janma) % 9) + 9) % 9],
        moonKb: N.av.who.Moon[msn].includes(kakshyaLord(ml)), natalInMoonSign: N.inSign[msn], natalInMoonNak: N.inNak[mn],
        natalAspectedByMoon: N.inSign[(msn + 6) % 12],
        moonSign: msn, moonNak: mn, moonNature: NAK_NATURE[mn], moonFromMoon: house(msn, N.moonSign), chandrashtama: house(msn, N.moonSign) === 8,
        moonKakshya: kakshyaLord(ml) };
      const events = [];
      for (const key in exactToday) {
        const [g, p] = key.split('|');
        if (Math.abs(wrap(pos[g] - exactToday[key])) <= ORB) events.push({ transit: g, natal: p });
      }
      const { acc, by, act, actBy, accBy } = score(N, f, slowAt(N, pos, retro), events, !lite);
      rows.push({ a, b, f, acc, by, act, actBy, accBy, events, why: cuts.get(a) });
    }
    // Panchanga muhurta rules for activities, weighted by exact overlap (rows stay as they are: the five areas keep parity)
    const pan = panchanga(t0, t1), frame = frames[frames.length - 1];
    const panSpans = [...pan.tithi.map(s => ['tithi', ...s]), ...pan.karana.map(s => ['karana', ...s]), ...pan.yoga.map(s => ['yoga', ...s]),
      ['abhijit', ...frame.abhijit, 0]];
    for (const r of rows) {
      for (const [kind, s, e, i] of panSpans) {
        const ov = Math.min(r.b, e) - Math.max(r.a, s);
        if (ov > 0) for (const [label, pts] of panchaRules(kind, i)) for (const k in pts) {
          const v = pts[k] * ov / (r.b - r.a);
          r.act[k] += v;
          if (!lite) r.actBy[k][label] = (r.actBy[k][label] || 0) + v;
        }
      }
      calibrate(r.act, lite ? null : r.actBy);
    }

    // slots: one per rising sign; keep those overlapping waking hours
    const lo = localTime(y, m, d, WAKING[0], tz), hi = localTime(y, m, d, WAKING[1], tz);
    const bounds = [t0, ...lagnaCuts, t1], slots = [], dayBy = {}, dayActBy = {}, dayCatBy = {}, dayAct = {}, dayArea = {};
    for (const [k] of ACTS) { dayActBy[k] = {}; dayAct[k] = 0; }
    for (const c of CATS) { dayCatBy[c] = {}; dayArea[c] = 0; }
    const sorted = o => Object.entries(o).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]));
    for (let i = 0; i + 1 < bounds.length; i++) {
      const a = bounds[i], b = bounds[i + 1];
      if (!(a < hi && lo < b)) continue;
      const tot = {}, by = {}, ta = {}, tw = {}, tc = {};
      let secs = 0;
      for (const c of CATS) { tot[c] = 0; tc[c] = {}; }
      for (const [k] of ACTS) { ta[k] = 0; tw[k] = {}; }
      for (const r of rows) {
        if (r.a < a || r.b > b) continue;
        const w = (r.b - r.a) / 1000;
        for (const c of CATS) {
          tot[c] += r.acc[c] * w;
          if (!lite) for (const src in r.accBy[c]) tc[c][src] = (tc[c][src] || 0) + r.accBy[c][src] * w;
        }
        for (const [k] of ACTS) {
          ta[k] += r.act[k] * w;
          if (!lite) for (const src in r.actBy[k]) tw[k][src] = (tw[k][src] || 0) + r.actBy[k][src] * w;
        }
        if (!lite) for (const g in r.by) { by[g] = (by[g] || 0) + r.by[g] * w; dayBy[g] = (dayBy[g] || 0) + r.by[g] * w; }
        secs += w;
      }
      const wake = Math.min(b, hi) - Math.max(a, lo); // the slot's weight in the day average, as weight() below
      for (const [k] of ACTS) dayAct[k] += wake * ta[k] / secs;
      for (const c of CATS) dayArea[c] += wake * tot[c] / secs;
      const scores = {}, acts = {};
      for (const c of CATS) scores[c] = round5(clamp(50 + tot[c] / secs, 5, 95));
      for (const [k] of ACTS) acts[k] = round5(clamp(50 + ta[k] / secs, 5, 95));
      if (lite) { slots.push({ start: a, end: b, scores, acts }); continue; }
      const slotAct = {}, slotCat = {}; // points by source; 50 plus their sum is the slot's score before rounding
      for (const [k] of ACTS) {
        for (const src in tw[k]) { tw[k][src] /= secs; dayActBy[k][src] = (dayActBy[k][src] || 0) + wake * tw[k][src]; }
        slotAct[k] = sorted(tw[k]);
      }
      for (const c of CATS) {
        for (const src in tc[c]) { tc[c][src] /= secs; dayCatBy[c][src] = (dayCatBy[c][src] || 0) + wake * tc[c][src]; }
        slotCat[c] = sorted(tc[c]);
      }
      const first = rows.find(r => r.a >= a);
      const ranked = Object.keys(by).sort((p, q) => by[q] - by[p]);
      const up = ranked[0], down = ranked[ranked.length - 1];
      const traits = [TRAIT[up][0]];
      if (by[down] < 0 && down !== up) traits.push(TRAIT[down][1]);
      slots.push({ start: a, end: b, label: hhmm(a, tz) + '–' + hhmm(b, tz), scores, acts, theme: THEME[first.f.lagnaHouse],
        house: first.f.lagnaHouse, traits, minutes: Math.round((b - a) / MIN),
        why: { act: slotAct, cat: slotCat, lagna: RASHI_NAME[first.f.lagnaSign], house: first.f.lagnaHouse, rising: first.f.natalInLagna,
          drivers: Object.entries(by).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])).slice(0, 4).map(([g, v]) => [g, Math.round(v / secs)]) } });
    }
    const weight = s => Math.min(s.end, hi) - Math.max(s.start, lo), wsum = slots.reduce((x, s) => x + weight(s), 0);
    const avg = {}, actAvg = {}, actBest = {}, actWhy = {}, catWhy = {}, raw = { areas: {}, acts: {} };
    for (const c of CATS) avg[c] = round5(slots.reduce((x, s) => x + s.scores[c] * weight(s), 0) / wsum);
    // the same arithmetic in both modes; raw keeps the unrounded day values for ranking
    for (const c of CATS) raw.areas[c] = 50 + dayArea[c] / wsum;
    for (const [k] of ACTS) { raw.acts[k] = 50 + dayAct[k] / wsum; actAvg[k] = round5(clamp(raw.acts[k], 5, 95)); }
    if (lite) return { date, avg, actAvg, raw, lite: true };
    // area factors over waking hours; the area's day score is the average of its rounded slot scores (Python parity), so ±2.5
    for (const c of CATS) catWhy[c] = Object.entries(dayCatBy[c]).map(([src, v]) => [src, v / wsum]).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]));
    for (const [k] of ACTS) {
      // factors in score points averaged over waking hours; the day score is 50 plus their sum, rounded to 5
      actWhy[k] = Object.entries(dayActBy[k]).map(([src, v]) => [src, v / wsum]).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]));
      const bs = slots.reduce((p, s) => (s.acts[k] > p.acts[k] ? s : p)), a = Math.max(bs.start, lo), b = Math.min(bs.end, hi);
      actBest[k] = { label: hhmm(a, tz) + '–' + hhmm(b, tz), score: bs.acts[k], start: bs.start }; // shown within waking hours
    }
    for (const s of slots) {
      const delta = {};
      for (const c of CATS) delta[c] = s.scores[c] - avg[c];
      const up = CATS.reduce((p, c) => (delta[c] > delta[p] || (delta[c] === delta[p] && s.scores[c] > s.scores[p]) ? c : p));
      const down = CATS.reduce((p, c) => (delta[c] < delta[p] || (delta[c] === delta[p] && s.scores[c] < s.scores[p]) ? c : p));
      s.hint = delta[up] >= 10 ? SAY[up][0] : delta[down] <= -10 ? SAY[down][1] : 'steady, routine tasks';
      s.comment = s.theme + ': ' + s.hint;
    }
    const best = CATS.reduce((p, c) => (avg[c] > avg[p] ? c : p)), worst = CATS.reduce((p, c) => (avg[c] < avg[p] ? c : p));
    const tops = CATS.filter(c => avg[c] === avg[best]), lows = CATS.filter(c => avg[c] === avg[worst]);
    const bestSlot = slots.reduce((p, s) => (s.scores[best] > p.scores[best] ? s : p));
    const worstSlot = slots.reduce((p, s) => (s.scores[worst] < p.scores[worst] ? s : p));

    const antar = rows[0].f.antar, mantras = [];
    if (['yogakaraka', 'benefic'].includes((N.func[antar] || {}).nature)) {
      const merged = [];
      for (const h of horas) { const a = Math.max(h[0], t0), b = Math.min(h[1], t1); if (a < b) merged.push([a, b, h[2]]); }
      const w = merged.find(h => h[2] === antar && h[0] < hi && lo < h[1]);
      mantras.push({ planet: antar, purpose: 'strengthen', deva: MANTRA[antar][0], text: MANTRA[antar][1], count: 108,
        window: w ? [w[0], w[1]] : null, label: w ? hhmm(w[0], tz) + '–' + hhmm(w[1], tz) : '' });
    }
    const weakest = Object.keys(dayBy).filter(g => g !== antar).sort((p, q) => dayBy[p] - dayBy[q])[0];
    if (weakest && dayBy[weakest] < 0) mantras.push({ planet: weakest, purpose: 'ease', deva: MANTRA[weakest][0], text: MANTRA[weakest][1], count: 108, window: null, label: '' });

    const helpers = Object.keys(dayBy).filter(g => dayBy[g] > 0).sort((p, q) => dayBy[q] - dayBy[p]);
    const strain = Object.keys(dayBy).sort((p, q) => dayBy[p] - dayBy[q])[0];
    const up = helpers.slice(0, 2).map(g => TRAIT[g][0]);
    const caution = strain && dayBy[strain] < 0 ? TRAIT[strain][1] : '';
    let headline = up.map((t, i) => (i ? t.toLowerCase() : t)).join(' and ');
    if (caution) headline = headline ? `${headline}, a little ${caution.toLowerCase()}` : `A little ${caution.toLowerCase()}`;
    headline = headline || 'A steady day';
    const traits = caution ? [...up, caution] : up;
    // the exact-minute picture: every stretch where the rounded scores hold, and what changed at each boundary
    const moments = [];
    for (const r of rows) {
      if (!(r.a < hi && lo < r.b)) continue;
      const scores = {};
      for (const c of CATS) scores[c] = round5(clamp(50 + r.acc[c], 5, 95));
      const last = moments[moments.length - 1];
      if (last && CATS.every(c => last.scores[c] === scores[c])) { last.end = r.b; continue; }
      const why = [...r.why], h = r.f.hora;
      const what = why.includes('lagna') ? `${THEME[r.f.lagnaHouse]} begins`
        : why.includes('hora') ? `${natureOf(N, h) >= 0 ? TRAIT[h][0] : TRAIT[h][1]} hour begins`
          : why.includes('contact') ? 'A sharp moment' : why.includes('moon') ? 'Mood shifts'
            : why.includes('dasha') ? 'A new phase begins' : 'The day shifts';
      let delta = '';
      if (last) {
        const d = CATS.map(c => [c, scores[c] - last.scores[c]]).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]))[0];
        delta = `${d[0]} ${d[1] > 0 ? 'lifts' : 'dips'}`;
      }
      moments.push({ start: Math.max(r.a, lo), end: r.b, scores, what, delta, at: hhmm(Math.max(r.a, lo), tz) });
    }
    if (moments.length) moments[moments.length - 1].end = Math.min(moments[moments.length - 1].end, hi);
    for (const mo of moments) mo.label = `${hhmm(mo.start, tz)}–${hhmm(mo.end, tz)}`;
    const noon = localTime(y, m, d, 12, tz), noonPos = posAt(noon), noonSlow = slowAt(N, noonPos, retro);

    // the reasoning, for an astrologer to check: period, Moon through the day, planets, day frame, exact contacts
    const today = frame, reason = { vara: today.vara, sunrise: today.rise, sunset: today.set, rk: today.rk, yama: today.yama, gulika: today.gulika,
      abhijit: today.abhijit, saturnFromMoon: noonSlow.Saturn.fromMoon };
    const night = frames.length > 1 ? today.rise - frames[0].set : today.next - today.set; // the night that ends at this sunrise
    reason.choghadiya = choghadiya(today);
    reason.brahma = [today.rise - (2 * night) / 15, today.rise - night / 15]; // the 14th of the night's 15 muhurtas
    reason.dishaShool = DISHA_SHOOL[today.vara];
    reason.panchanga = { tithi: pan.tithi.map(([s, e, i]) => ({ start: s, end: e, name: tithiName(i), group: i === 29 ? 'Amavasya' : TITHI_GROUP[(i % 15) % 5] })),
      karana: pan.karana.map(([s, e, i]) => ({ start: s, end: e, name: karanaName(i) })), yoga: pan.yoga.map(([s, e, i]) => ({ start: s, end: e, name: YOGA[i] })) };
    reason.dasha = dashaAt(N.mahas, noon).map((p, i) => ({ level: ['Maha', 'Antar', 'Pratyantar'][i], lord: p[0], start: p[1], end: p[2],
      nature: N.func[p[0]].nature || `like its sign lord (${N.func[p[0]].dispositor_nature})`, house: N.points[p[0]].house,
      owns: N.func[p[0]].owns_houses, dignity: N.points[p[0]].dignity }));
    reason.moon = [];
    for (const r of rows) {
      if (!(r.a < hi && lo < r.b)) continue;
      const last = reason.moon[reason.moon.length - 1], f = r.f;
      if (last && last.nakI === f.moonNak && last.signI === f.moonSign) { last.end = r.b; continue; }
      reason.moon.push({ start: Math.max(r.a, lo), end: r.b, signI: f.moonSign, nakI: f.moonNak, sign: RASHI_NAME[f.moonSign], nak: NAK_NAME[f.moonNak],
        nature: f.moonNature, houseL: f.moonHouse, houseM: f.moonFromMoon, tara: f.tara, chandrabala: f.chandrabala, chandrashtama: f.chandrashtama });
    }
    reason.planets = GRAHAS.filter(g => g !== 'Moon').map(g => { const r = noonSlow[g];
      return { g, sign: RASHI_NAME[r.sign], deg: r.deg, nak: NAK_NAME[r.nak], houseL: r.house, houseM: r.fromMoon, favourable: r.favourable,
        vedha: r.vedha, bav: r.bav, kakshya: r.kakshya, kb: r.kb, retro: r.retro, combust: r.combust, q: Math.round(r.q * 100) / 100,
        nature: N.func[g].nature || `like its sign lord (${N.func[g].dispositor_nature})` }; });
    reason.horas = horas.filter(hh => hh[0] < hi && lo < hh[1]).map(hh => ({ lord: hh[2], start: hh[0], end: hh[1], nature: N.func[hh[2]].nature }));
    reason.contacts = Object.keys(exactToday).map(key => {
      const [g, p, a] = key.split('|'), goal = exactToday[key], fn = t => wrap(sidLon(g, at(t)) - goal);
      let lo2 = t0, hi2 = t1;
      for (let i = 0; i < 40; i++) { const c = (lo2 + hi2) / 2; if ((fn(c) <= 0) === (fn(lo2) <= 0)) lo2 = c; else hi2 = c; }
      return { transit: g, natal: p, aspect: a === '0' ? 'conjunct' : 'opposite', at: (lo2 + hi2) / 2 };
    }).sort((p, q) => p.at - q.at);
    reason.drivers = Object.entries(dayBy).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])).map(([g, v]) => [g, v]);

    return { scoringVersion: SCORING_VERSION, date, tz, slots, moments, actAvg, actBest, actWhy, catWhy, raw, reason, avg, tops, lows, best, worst, bestSlot: bestSlot.label, worstSlot: worstSlot.label,
      note: `Strongest today: ${tops.join(' and ')} (${avg[best]}%). Weakest: ${lows.join(' and ')} (${avg[worst]}%). Best window for ${best.toLowerCase()}: ${bestSlot.label}. Go easy on ${worst.toLowerCase()} around ${worstSlot.label}.`,
      headline, traits, upTraits: up, caution, care: CARE[worst],
      doList: [cap(SAY[best][0]), cap(SAY[worst][1])], mantras, dasha: { maha: rows[0].f.maha, antar, pratyantar: rows[0].f.pratyantar },
      slow: noonSlow, sunrise: frames[frames.length - 1].rise, sunset: frames[frames.length - 1].set, lo, hi, t0, t1 };
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);

  return { natalChart, dayPlan, CATS, ACTS: ACTS.map(([k, name, houses, karakas]) => ({ k, name, houses, karakas })), RASHI_NAME, NAK_NAME,
    TRAIT, THEME, AREA_OF_HOUSE, SAY, CARE, MANTRA, parts, hhmm, addDays, localTime,
    dashaChain, dashaRange, dashaPoints, transitAt, slowEvents, eclipses, packDay, unpackDay, findStretches, DASHA_LEVELS, DASHA_YEARS, NAT_FRIEND, natureOf: (N, g) => natureOf(N, g),
    offsetMin, SCORING_VERSION, _internal: { sidLon, ascSid, at, ayan, round5, dashaAt, panchanga, ACT_CAL, ACT_SD },
    // every table and weight the scores use, for tools/export_rules.js (docs/rules.json); read-only by convention
    MODEL: { HOUSE_WEIGHT, PENALTY, NATURE, DASHA_WEIGHT, SLOW_WEIGHT, W, W_KARAKA, ACT_SD, ACT_CAL, WAKING, GOCHARA,
      NO_VEDHA: [...NO_VEDHA], ASPECTS, CHANDRABALA: [...CHANDRABALA], TARAS, GOOD_TARAS: [...GOOD_TARAS], WEAK_TARAS: [...WEAK_TARAS],
      NAK_NATURE, NATURE_EN, KAKSHYA, BAV, BAV_TOTALS, VARA, CHALDEAN, RK_PART, YAMA_PART, GULIKA_PART, TITHI_GROUP, YOGA,
      DASHA_ORDER, panchaRules, tithiName, karanaName } };
});

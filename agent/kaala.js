// Kaala for agents: the app's own engine answering scheduling questions as JSON. Node 18+, no dependencies.
// agent/mcp.js serves these tools over MCP (stdio); agent/cli.js runs them from a shell. Everything is computed here;
// the calling agent decides what to pass on to its model. Outputs never contain the birth date, time or place.
'use strict';
const fs = require('fs');
const path = require('path');
const JE = require('../src/engine.js');
const JV = require('../src/vedic.js');

const DAY = 864e5, SID_YEAR = 365.256363 * DAY, AREAS = JE.CATS, ACTS = JE.ACTS, KEYS = [...ACTS.map(a => a.k), ...AREAS, 'overall'];
const z = n => String(n).padStart(2, '0'), round1 = v => Math.round(v * 10) / 10;
class UserError extends Error {} // the caller's input was wrong: reported back as a tool error so the model can correct itself
const NIGHT = 'Kaala scores the hours around waking time (the rising-sign periods that overlap 07:00 to 23:00), not the small hours of the night.';

function loadProfile(file = process.env.KAALA_PROFILE || path.join(__dirname, '..', 'personal.json')) {
  let p;
  try { p = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {
    throw new UserError(`No readable profile at ${file}. Copy personal.example.json to personal.json and fill it in, or set KAALA_PROFILE.`);
  }
  for (const k of ['birth', 'birthLat', 'birthLon', 'lat', 'lon', 'tz']) if (p[k] === undefined || p[k] === '') throw new UserError(`The profile is missing "${k}" (see personal.example.json).`);
  return p;
}

// ---- input checks at the trust boundary
const checkKey = k => { if (!KEYS.includes(k)) throw new UserError(`activity must be one of: ${KEYS.join(', ')}`); return k; };
function checkDate(s, name) {
  const t = typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.parse(`${s}T00:00:00Z`) : NaN;
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== s) throw new UserError(`${name} must be a real date as YYYY-MM-DD`);
  if (s < '1900-01-01' || s > '2100-12-31') throw new UserError(`${name} must be between 1900 and 2100`);
  return s;
}
function checkInt(v, name, lo, hi, dflt) {
  if (v === undefined) return dflt;
  if (!Number.isInteger(v) || v < lo || v > hi) throw new UserError(`${name} must be a whole number from ${lo} to ${hi}`);
  return v;
}
function parseTime(s, tz, name) { // RFC 3339 with an offset, or a local time in the user's zone
  const m = typeof s === 'string' && s.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/);
  if (!m) throw new UserError(`${name} must be a time such as 2026-12-16T15:00:00+05:30 (or 2026-12-16T15:00 in the user's time zone)`);
  checkDate(`${m[1]}-${m[2]}-${m[3]}`, name);
  const ms = m[7] ? Date.parse(s.replace(' ', 'T')) : JE.localTime(+m[1], +m[2], +m[3], +m[4], tz) + (+m[5] * 60 + +(m[6] || 0)) * 1000;
  if (!Number.isFinite(ms)) throw new UserError(`${name} is not a valid time`);
  return ms;
}

function createKaala(profile, { now = () => Date.now() } = {}) {
  const N = JE.natalChart({ birth: profile.birth, lat: profile.birthLat, lon: profile.birthLon });
  const home = { lat: profile.lat, lon: profile.lon, tz: profile.tz };
  const full = new Map(), lite = new Map();
  const remember = (cache, max, k, make) => { if (!cache.has(k)) { cache.set(k, make()); if (cache.size > max) cache.delete(cache.keys().next().value); } return cache.get(k); };

  function placeOf(place) {
    if (place === undefined) return home;
    const { lat, lon, tz } = place || {};
    if (typeof lat !== 'number' || Math.abs(lat) > 66 || typeof lon !== 'number' || Math.abs(lon) > 180) throw new UserError('place needs lat (-66 to 66) and lon (-180 to 180) in degrees');
    try { new Intl.DateTimeFormat('en', { timeZone: tz }); } catch { throw new UserError('place.tz must be an IANA time zone such as Europe/London'); }
    if (typeof tz !== 'string') throw new UserError('place.tz must be an IANA time zone such as Europe/London');
    return { lat, lon, tz };
  }
  const todayIn = tz => { const p = JE.parts(now(), tz); return `${p.y}-${z(p.m)}-${z(p.d)}`; };
  const dateOf = (ms, tz) => { const p = JE.parts(ms, tz); return `${p.y}-${z(p.m)}-${z(p.d)}`; };
  const iso = (ms, tz) => {
    const p = JE.parts(ms, tz), o = JE.offsetMin(ms, tz), a = Math.abs(o);
    return `${p.y}-${z(p.m)}-${z(p.d)}T${z(p.h)}:${z(p.mi)}:${z(p.s)}${o < 0 ? '-' : '+'}${z(Math.floor(a / 60))}:${z(a % 60)}`;
  };
  const span = (a, b, tz) => ({ start: iso(a, tz), end: iso(b, tz), label: `${JE.hhmm(a, tz)}–${JE.hhmm(b, tz)}` });
  const plan = (date, loc) => remember(full, 60, `${date}|${loc.lat}|${loc.lon}|${loc.tz}`, () => {
    try { return JE.dayPlan(N, loc, date); } catch { throw new UserError(`Kaala cannot read ${date} at that place (no sunrise there that day?)`); }
  });
  const liteValue = (date, loc, key) => {
    const u = remember(lite, 4000, `${date}|${loc.lat}|${loc.lon}|${loc.tz}`, () => { try { return JE.unpackDay(JE.packDay(JE.dayPlan(N, loc, date, { lite: true }))); } catch { return null; } });
    return u === null ? null : key === 'overall' ? AREAS.reduce((t, c) => t + u.raw[c], 0) / 5 : u.raw[key]; // as the app's year cache
  };
  const valueOf = (s, key) => (key === 'overall' ? AREAS.reduce((t, c) => t + s.scores[c], 0) / 5 : AREAS.includes(key) ? s.scores[key] : s.acts[key]);
  const verdict = v => (v >= 60 ? 'go' : v <= 40 ? 'avoid' : 'neutral'); // docs/SCORING.md, Display
  const nameOf = k => (ACTS.find(a => a.k === k) || {}).name || (k === 'overall' ? 'All five areas' : k);
  function windowsOf(pl) { // the day's traditional windows, shown in the app's Why box; none of them changes a score here
    const r = pl.reason, w = (name, [a, b], kind, why) => ({ name, kind, a, b, why });
    return [w('Rahu Kalam', r.rk, 'avoid', 'traditionally avoided for new starts'), w('Yamaganda', r.yama, 'avoid', 'traditionally avoided for new starts'),
      w('Gulika', r.gulika, 'avoid', 'traditionally avoided for new starts'),
      ...r.moon.filter(m => m.chandrashtama).map(m => w('Chandrashtama', [m.start, m.end], 'avoid', 'a personal low for risks and new starts')),
      w('Abhijit muhurta', r.abhijit, 'good', 'favoured for starting things'), w('Brahma muhurta', r.brahma, 'good', 'study, prayer and planning'),
      ...r.choghadiya.filter(c => c.good).map(c => w(`${c.name} choghadiya`, [c.start, c.end], 'good', 'a favourable part of the day'))];
  }
  function assess(key, a, b, loc) { // time-weighted score of [a, b) and the windows it touches; each day counts from midnight to midnight (t0, t1)
    let sum = 0, weight = 0, outside = false;
    const touches = [];
    for (let d = dateOf(a, loc.tz); d <= dateOf(b - 1, loc.tz); d = JE.addDays(d, 1)) {
      const pl = plan(d, loc);
      for (const s of pl.slots) { const o = Math.min(b, s.end, pl.t1) - Math.max(a, s.start, pl.t0); if (o > 0) { sum += o * valueOf(s, key); weight += o; } }
      if (Math.max(a, pl.t0) < pl.lo || Math.min(b, pl.t1) > pl.hi) outside = true; // the app's averages count waking hours only (lo to hi)
      for (const w of windowsOf(pl)) if (Math.min(b, w.b) > Math.max(a, w.a) && !touches.some(t => t.name === w.name && t.a === w.a)) touches.push(w);
    }
    const mean = weight ? sum / weight : null; // slots cover the rising-sign periods that overlap waking hours; the small hours are not scored
    return { score: mean === null ? null : Math.round(mean), verdict: mean === null ? 'unknown' : verdict(5 * Math.round(mean / 5)), // the app's bands, after its rounding to 5
      ...(outside ? { outsideWakingHours: true } : {}), ...(weight < b - a ? { scoredFraction: Math.round((100 * weight) / (b - a)) / 100 } : {}),
      ...(mean === null ? { note: NIGHT } : {}),
      avoidWindows: touches.filter(w => w.kind === 'avoid').map(w => ({ name: w.name, ...span(w.a, w.b, loc.tz), why: w.why })), goodWindows: touches.filter(w => w.kind === 'good').map(w => w.name) };
  }
  const topActs = (s, n, dir = -1) => ACTS.map(x => [x.k, s.acts[x.k]]).sort((p, q) => dir * (p[1] - q[1])).slice(0, n).map(([k, v]) => ({ key: k, name: nameOf(k), score: v }));

  const tools = {
    activities() {
      return { areas: AREAS, activities: ACTS.map(a => ({ key: a.k, name: a.name })), scale: 'Scores run 5 to 95 around 50. 60 or more: go for it. 40 or less: avoid. Between: neutral.' };
    },
    rank_times({ activity, candidates, place } = {}) {
      const key = checkKey(activity), loc = placeOf(place);
      if (!Array.isArray(candidates) || !candidates.length || candidates.length > 50) throw new UserError('candidates must list 1 to 50 {start, end} times');
      const rows = candidates.map((c, i) => {
        const a = parseTime(c && c.start, loc.tz, `candidates[${i}].start`), b = parseTime(c && c.end, loc.tz, `candidates[${i}].end`);
        if (!(b > a) || b - a > DAY) throw new UserError(`candidates[${i}]: end must be after start and at most 24 hours later`);
        return { index: i, ...span(a, b, loc.tz), ...assess(key, a, b, loc) };
      });
      const ranked = [...rows].sort((p, q) => (q.score ?? -1) - (p.score ?? -1) || p.index - q.index).map((r, n) => ({ rank: n + 1, ...r }));
      return { activity: { key, name: nameOf(key) }, timeZone: loc.tz, ranked, scale: tools.activities().scale };
    },
    best_windows({ activity, date, place, count } = {}) {
      const key = checkKey(activity), loc = placeOf(place), d = date === undefined ? todayIn(loc.tz) : checkDate(date, 'date'), n = checkInt(count, 'count', 1, 12, 3);
      const [y, m, dd] = d.split('-').map(Number), wake = [JE.localTime(y, m, dd, 7, loc.tz), JE.localTime(y, m, dd, 23, loc.tz)]; // the app's waking hours
      const pl = plan(d, loc), wins = pl.slots.map(s => [Math.max(s.start, wake[0]), Math.min(s.end, wake[1])]).filter(([a, b]) => b > a)
        .map(([a, b]) => ({ ...span(a, b, loc.tz), ...assess(key, a, b, loc) })).sort((p, q) => q.score - p.score).slice(0, n);
      return { activity: { key, name: nameOf(key) }, date: d, timeZone: loc.tz, dayScore: key === 'overall' ? null : AREAS.includes(key) ? pl.avg[key] : pl.actAvg[key], windows: wins };
    },
    find_dates({ activity, length_days, within_days, from, place } = {}) {
      const key = checkKey(activity), loc = placeOf(place), f = from === undefined ? todayIn(loc.tz) : checkDate(from, 'from');
      const len = checkInt(length_days, 'length_days', 1, 30, 1), within = checkInt(within_days, 'within_days', 1, 366, 90);
      if (len > within) throw new UserError('length_days cannot exceed within_days');
      const dates = Array.from({ length: within }, (_, i) => JE.addDays(f, i));
      const { picks, total } = JE.findStretches({ dates, values: dates.map(d => liteValue(d, loc, key)), len, key, planOf: d => plan(d, loc), now: now() });
      return { activity: { key, name: nameOf(key) }, lengthDays: len, searched: { from: f, to: dates[dates.length - 1], stretches: total }, timeZone: loc.tz,
        picks: picks.map(w => ({ from: dates[w.i], to: dates[w.i + len - 1], score: round1(w.mean), weakestDay: Math.round(w.min), strainedDays: w.bad, topPercent: w.pct,
          bestTimeOnFirstDay: { label: w.best.label, start: iso(w.best.start, loc.tz) } })),
        note: !picks.length ? 'Every stretch in this range has too many strained days: try a shorter length or a longer range.'
          : picks.length > 1 && picks[0].mean - picks[picks.length - 1].mean < 2 ? 'These are within 2 points of each other: any of them is as good.' : 'Best first.' };
    },
    day_summary({ date, place, detail } = {}) {
      const loc = placeOf(place), d = date === undefined ? todayIn(loc.tz) : checkDate(date, 'date'), pl = plan(d, loc), r = pl.reason, t = ms => JE.hhmm(ms, loc.tz);
      const seq = xs => xs.map((x, i) => `${x.name}${i < xs.length - 1 ? ` until ${t(x.end)}` : ''}`).join(', then ');
      const out = {
        date: d, weekday: new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`)), timeZone: loc.tz,
        summary: pl.note, headline: pl.headline, do: pl.doList, care: pl.care, areas: pl.avg,
        activities: Object.fromEntries(ACTS.map(a => [a.k, { score: pl.actAvg[a.k], verdict: verdict(pl.actAvg[a.k]), bestTime: pl.actBest[a.k].label }])),
        sun: { rise: t(r.sunrise), set: t(r.sunset) },
        windows: windowsOf(pl).map(w => ({ name: w.name, kind: w.kind, ...span(w.a, w.b, loc.tz), why: w.why })),
        panchanga: { tithi: seq(r.panchanga.tithi), moonNakshatra: seq(r.moon.map(m => ({ name: m.nak, end: m.end }))), yoga: seq(r.panchanga.yoga), karana: seq(r.panchanga.karana) },
        period: pl.dasha,
      };
      if (detail === true) {
        out.timeline = pl.slots.map(s => ({ ...span(Math.max(s.start, pl.t0), Math.min(s.end, pl.t1), loc.tz), areas: s.scores, bestFor: topActs(s, 3), weakFor: topActs(s, 2, 1) }));
        out.drivers = (r.drivers || []).slice(0, 8).map(([g, v]) => ({ planet: g, points: Math.round(v) }));
      }
      return out;
    },
    now({ place } = {}) {
      const loc = placeOf(place), ms = now(), pl = plan(todayIn(loc.tz), loc), s = pl.slots.find(x => x.start <= ms && ms < x.end);
      return { time: iso(ms, loc.tz), timeZone: loc.tz,
        slot: s ? { ...span(Math.max(s.start, pl.t0), Math.min(s.end, pl.t1), loc.tz), areas: s.scores, bestFor: topActs(s, 3), weakFor: topActs(s, 2, 1) } : null,
        ...(s ? {} : { note: NIGHT }),
        inWindows: windowsOf(pl).filter(w => w.a <= ms && ms < w.b).map(w => ({ name: w.name, kind: w.kind, until: JE.hhmm(w.b, loc.tz), why: w.why })),
        period: JE.dashaChain(N, ms).map(([lord, , end], i) => ({ level: JE.DASHA_LEVELS[i], lord, until: dateOf(end, loc.tz) })) };
    },
    periods({ date } = {}) {
      const tz = home.tz, d = date === undefined ? todayIn(tz) : checkDate(date, 'date'), [y, m, dd] = d.split('-').map(Number), ms = Math.max(JE.localTime(y, m, dd, 12, tz), N.birthMs);
      const running = sys => { const p = JV.altDasha(N, sys, ms + DAY).find(x => x.start <= ms && ms < x.end), a = p.antars.find(x => x.start <= ms && ms < x.end);
        return { maha: p.name === p.lord ? p.lord : `${p.name} (${p.lord})`, mahaUntil: dateOf(p.end, tz), antar: a.name === a.lord ? a.lord : `${a.name} (${a.lord})`, antarUntil: dateOf(a.end, tz) }; };
      let age = Math.floor((ms - N.birthMs) / SID_YEAR);
      if (age > 0 && JV.varsha(N, JE, age).ms > ms) age--;
      const v = age > 0 ? JV.varsha(N, JE, age, home.lat, home.lon) : null, sat = plan(d, home).reason.saturnFromMoon;
      return { date: d, timeZone: tz,
        vimshottari: JE.dashaChain(N, ms).map(([lord, start, end], i) => ({ level: JE.DASHA_LEVELS[i], lord, from: dateOf(start, tz), until: dateOf(end, tz) })),
        yogini: running('yogini'), ashtottari: running('ashtottari'),
        sadeSati: { 12: 'rising phase', 1: 'peak', 2: 'setting phase' }[sat] || null,
        year: v && { started: dateOf(v.ms, tz), yearLagna: JE.RASHI_NAME[v.points.Lagna.sign], muntha: JE.RASHI_NAME[v.muntha], munthaHouse: v.munthaHouse }, // a date only: the exact return would give away the birth moment
        turningPoints: JE.slowEvents(N, ms, ms + 180 * DAY).map(e => ({ date: dateOf(e.ms, tz), planet: e.g, event: e.kind === 'sign' ? `enters ${JE.RASHI_NAME[e.sign]}` : e.kind })) };
    },
    chart() { // signs, not degrees: degrees (above all the lagna's) would pin down the birth time
      const p = N.points, a = JV.arudhas(N);
      return { system: 'sidereal Lahiri, whole-sign houses',
        lagna: { sign: JE.RASHI_NAME[p.Lagna.sign] },
        planets: Object.fromEntries(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'].map(g => [g, { sign: JE.RASHI_NAME[p[g].sign],
          nakshatra: JE.NAK_NAME[p[g].nak], house: p[g].house, ...(p[g].dignity ? { dignity: p[g].dignity } : {}), ...(p[g].retro && g !== 'Rahu' && g !== 'Ketu' ? { retrograde: true } : {}),
          ...(p[g].combust ? { combust: true } : {}) }])),
        yogasAndDoshas: JV.yogas(N).filter(y => y.present).map(y => ({ name: y.name, kind: y.kind, rule: y.rule, notes: y.notes })),
        charaKarakas: Object.fromEntries(JV.charaKarakas(N, false).map(k => [k.karaka, k.planet])),
        arudhaLagna: JE.RASHI_NAME[a[0].sign], upapada: JE.RASHI_NAME[a[11].sign],
        sensitiveDegrees: JV.degrees(N).map(x => ({ point: x.point, marks: [x.gandanta && 'Gandanta', x.pushkaraNavamsa && 'Pushkara navamsa', x.pushkaraBhaga && 'Pushkara bhaga', x.mrityu && 'Mrityu bhaga'].filter(Boolean) })).filter(x => x.marks.length) };
    },
  };
  return { call(name, args) { if (!tools[name]) throw new UserError(`unknown tool ${name}`); return tools[name](args || {}); } };
}

// ---- tool descriptions for MCP and the CLI
const activity = { type: 'string', enum: KEYS, description: 'An activity key (see activities), an area (Work, Money, Personal, Health, Mind) or "overall"' };
const date = { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: "Local date, YYYY-MM-DD. Default: today where the user is" };
const place = { type: 'object', description: 'Only when the user will be somewhere other than home', properties: { lat: { type: 'number' }, lon: { type: 'number' }, tz: { type: 'string', description: 'IANA time zone' } }, required: ['lat', 'lon', 'tz'], additionalProperties: false };
const obj = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const TOOLS = [
  { name: 'rank_times', title: 'Rank candidate times', description: "Score the user's free time slots for one activity and rank them, best first. The scheduling tool: take the free slots from the calendar, then ask this. Each result has a score, a verdict (go, neutral, avoid) and any traditional windows it touches.",
    inputSchema: obj({ activity, candidates: { type: 'array', minItems: 1, maxItems: 50, items: obj({ start: { type: 'string', description: 'RFC 3339 time, or YYYY-MM-DDTHH:MM in the user\'s time zone' }, end: { type: 'string' } }, ['start', 'end']) }, place }, ['activity', 'candidates']) },
  { name: 'best_windows', title: 'Best windows in a day', description: 'The best times on one day for an activity, within waking hours (07:00 to 23:00), best first.',
    inputSchema: obj({ activity, date, count: { type: 'integer', minimum: 1, maximum: 12 }, place }, ['activity']) },
  { name: 'find_dates', title: 'Find the best dates', description: 'The best day, or stretch of days, for an activity within the coming weeks or months: the same finder as the app\'s Year tab. For a trip, use activity "travel" and the trip length.',
    inputSchema: obj({ activity, length_days: { type: 'integer', minimum: 1, maximum: 30 }, within_days: { type: 'integer', minimum: 1, maximum: 366 }, from: date, place }, ['activity']) },
  { name: 'day_summary', title: 'Day summary', description: 'One day at a glance: the five areas, all 18 activities with their best times, the windows to avoid or use, the Panchanga and the running period. detail: true adds the hour-by-hour timeline.',
    inputSchema: obj({ date, detail: { type: 'boolean' }, place }) },
  { name: 'now', title: 'Right now', description: 'The current period of the day: what it favours, any window in force, and the running dasha at all five levels.', inputSchema: obj({ place }) },
  { name: 'periods', title: 'Life periods', description: 'The running Vimshottari, Yogini and Ashtottari dashas, Sade Sati, the Varshaphala year and the slow-planet turning points of the next six months.', inputSchema: obj({ date }) },
  { name: 'chart', title: 'Birth chart summary', description: 'The natal chart: lagna, planets, yogas and doshas, karakas, arudhas, sensitive degrees. Context for explanations; for timing use the other tools.', inputSchema: obj({}) },
  { name: 'activities', title: 'Activities and scale', description: 'The activity keys, the five areas and what the scores mean.', inputSchema: obj({}) },
];
const INSTRUCTIONS = [
  "Kaala scores times for the user from their Vedic (Jyotish) birth chart, where they are. Use it whenever you choose or suggest times or dates for the user: meetings, calls, travel, signing, purchases, health care, study, exercise, rest.",
  'To schedule, get the free slots from the calendar first, then call rank_times with the activity. For "when should I" questions over weeks or months, call find_dates (for a trip, activity travel and the trip length). For a day overview, call day_summary.',
  'Scores run 5 to 95 around 50: 60 or more means go for it, 40 or less means avoid, anything between is neutral. Times are RFC 3339 in the user\'s time zone.',
  "Kaala is advisory. Never let it override calendar conflicts, deadlines, travel logistics, health or safety, or what the user asked for. Offer it as a preference with one plain reason, for example \"a steadier time for agreements\", not as a prediction.",
  'Speak in everyday language. Name planets or Sanskrit terms only when the user asks why. The user can see the same answers in the Kaala app (Day, Week, Year finder, Chart).',
  "The tools never state the user's birth date, time or place. Do not ask for them, and do not try to work them out from period dates or chart signs.",
].join('\n');

module.exports = { loadProfile, createKaala, TOOLS, INSTRUCTIONS, UserError, KEYS };

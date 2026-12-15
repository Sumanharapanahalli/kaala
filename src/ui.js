/* Kaala UI: renders JE (engine.js) day plans as a wheel, ribbons, grids and barcodes. No planet names on screen. */
(function () {
  'use strict';
  // this whole page as it was loaded, so it can save copies of itself (with or without your details)
  const SOURCE = '<!doctype html>\n' + document.documentElement.outerHTML;
  const CATS = JE.CATS;
  const KEY = globalThis.KAALA_STORE || 'kaala.v1'; // one key per build, so the shared copy never mixes with yours
  const NOUN = { Sun: ['confidence', 'ego'], Moon: ['calm', 'moodiness'], Mars: ['drive', 'impatience'],
    Mercury: ['clarity', 'scatter'], Jupiter: ['optimism', 'over-promising'], Venus: ['warmth', 'indulgence'],
    Saturn: ['discipline', 'heaviness'], Rahu: ['ambition', 'restlessness'], Ketu: ['intuition', 'withdrawal'] };
  const ICON = {
    Work: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17"/>',
    Money: '<ellipse cx="12" cy="6.5" rx="7" ry="2.8"/><path d="M5 6.5v5c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-5M5 11.5v5c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-5"/>',
    Personal: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3 2.8-5 5.5-5s4.9 2 5.5 5"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M15.6 14.1c2.4.3 4.3 2 4.9 4.9"/>',
    Health: '<path d="M3 12.5h4l2-5.5 3.5 11 2.5-7 1.5 1.5H21"/>',
    Mind: '<path d="M12 19c-4.2 0-7.6-2.5-8.5-6 2.6-.4 5.4.5 7.1 2.3M12 19c4.2 0 7.6-2.5 8.5-6-2.6-.4-5.4.5-7.1 2.3M12 19c-2.1-2.3-2.9-5.2-2.1-8.6.5-1.9 1.2-3.3 2.1-4.6.9 1.3 1.6 2.7 2.1 4.6.8 3.4 0 6.3-2.1 8.6z"/>',
    now: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12V6.5M12 12l3.5 2.2"/>',
    day: '<circle cx="12" cy="12" r="3.6"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
    week: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M3.5 14.5h17"/>',
    month: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/><path d="M4 12h3M11 12h9"/><circle cx="9" cy="12" r="2.2"/>',
    moon: '<path d="M19.5 14.8A8 8 0 1 1 9.2 4.5a6.4 6.4 0 0 0 10.3 10.3z"/>',
    auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
    reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4M4.5 4.5v4h4"/>',
    year: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M3.5 14.5h17M9.2 4.5v15M14.8 4.5v15"/>',
    chart: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 3.5l17 17M20.5 3.5l-17 17M12 3.5 20.5 12 12 20.5 3.5 12z"/>',
    dasha: '<rect x="3.5" y="4.5" width="17" height="4" rx="1.5"/><rect x="3.5" y="10.5" width="11" height="4" rx="1.5"/><rect x="3.5" y="16.5" width="6" height="3.5" rx="1.5"/>',
  };
  Object.assign(ICON, { // one line icon per activity
    a_career: ICON.Work, a_money: ICON.Money, a_social: ICON.Personal, a_rest: ICON.moon,
    a_risk: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/>',
    a_travel: '<path d="M21 3 3 10.5l7 2.5 2.5 7L21 3zM10 13l5-5"/>',
    a_sport: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    a_health: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
    a_love: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10C19.5 15.4 12 20 12 20z"/>',
    a_home: '<path d="M4 11.5 12 5l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>',
    a_talks: '<path d="M4 6.5h16v10H9l-5 4z"/>',
    a_study: '<path d="M4 5.5h6a2 2 0 0 1 2 2V19a2 2 0 0 0-2-2H4zM20 5.5h-6a2 2 0 0 0-2 2V19a2 2 0 0 1 2-2h6z"/>',
    a_create: '<path d="M12 3.5l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8z"/>',
    a_spirit: '<path d="M12 4c2 3 3 4.5 3 6.5a3 3 0 0 1-6 0C9 8.5 10 7 12 4z"/><path d="M5 15h14c0 2.8-3.1 5-7 5s-7-2.2-7-5z"/>',
    a_start: '<path d="M12 20v-8M12 12c0-3.5-2.5-6-6.5-6 0 3.5 2.5 6 6.5 6zM12 14c0-3 2.2-5 5.5-5 0 3-2.2 5-5.5 5z"/>',
    a_property: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>',
    a_dispute: '<path d="M12 3.5l7 3v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6.5z"/>',
    a_decide: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  });
  const ACTS = JE.ACTS;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const tone = v => (v >= 70 ? 't-f3' : v >= 60 ? 't-f2' : v >= 55 ? 't-f1' : v >= 50 ? 't-n0' : v >= 45 ? 't-s1' : v >= 35 ? 't-s2' : 't-s3');
  const word = v => (v >= 65 ? 'favourable' : v <= 40 ? 'strained' : 'mixed');
  const areaSay = (c, v) => (v >= 65 ? JE.SAY[c][0] : v <= 40 ? JE.SAY[c][1] : 'mixed, keep it steady');
  const ymdParts = s => s.split('-').map(Number);
  const utc = s => { const [y, m, d] = ymdParts(s); return Date.UTC(y, m - 1, d); };
  const dayName = (s, opt) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...opt }).format(utc(s));
  const weekday = s => new Date(utc(s)).getUTCDay();
  const canHover = globalThis.matchMedia ? matchMedia('(hover: hover)').matches : true;
  const why = m => (m.purpose === 'strengthen' ? `Builds ${NOUN[m.planet][0]}` : `Eases ${NOUN[m.planet][1]}`);

  // ---- storage (stays on this device)
  let store;
  try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { store = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode: keep in memory */ } };
  store.japa = store.japa || {};
  if (!store.profile && globalThis.KAALA_DEFAULTS) store.profile = { ...globalThis.KAALA_DEFAULTS };
  if (store.theme) document.documentElement.dataset.theme = store.theme;

  const state = { view: 'now', date: null, sel: null, intro: true, natal: null, cache: new Map(), monthJob: 0, drange: 'week', dsel: null, dchart: 'natal',
    yfilter: (store.find && store.find.k) || 'travel', ydim: false, find: store.find || { k: 'travel', len: 7, within: 6 },
    cstyle: store.cstyle || 'south', cvarga: 1 };
  const P = () => store.profile;
  const today = () => { const p = JE.parts(Date.now(), P().tz); return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`; };
  function natal() {
    if (!state.natal) state.natal = JE.natalChart({ birth: P().birth, lat: P().birthLat, lon: P().birthLon });
    return state.natal;
  }
  function plan(date) {
    const k = `${date}|${P().lat}|${P().lon}|${P().tz}`;
    if (!state.cache.has(k)) {
      state.cache.set(k, JE.dayPlan(natal(), { lat: P().lat, lon: P().lon, tz: P().tz }, date));
      if (state.cache.size > 60) state.cache.delete(state.cache.keys().next().value); // full plans are large: keep the latest 60
    }
    return state.cache.get(k);
  }
  const curIndex = (pl, now) => pl.slots.findIndex(s => s.start <= now && now < s.end);
  const bestSlot = (pl, c) => pl.slots.reduce((p, s) => (s.scores[c] > p.scores[c] ? s : p));
  const japa = (date, m) => store.japa[`${date}|${m.planet}`] || 0;

  // ---- wheel: the day as a 24-hour circle; noon at the top, midnight at the bottom
  const C = 200, R0 = 176, RW = 15, RG = 4;
  const ringR = i => R0 - i * (RW + RG); // 0 = Work (outer) ... 4 = Mind (inner)
  function arc(r, a0, a1) {
    const x0 = C + r * Math.cos(a0), y0 = C + r * Math.sin(a0), x1 = C + r * Math.cos(a1), y1 = C + r * Math.sin(a1);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  }
  function wheel(pl, sel, now) {
    const ang = ms => (Math.PI / 180) * (90 + (360 * (ms - pl.t0)) / (pl.t1 - pl.t0));
    const out = [];
    CATS.forEach((c, i) => out.push(`<circle class="track" cx="${C}" cy="${C}" r="${ringR(i)}" fill="none" stroke-width="${RW}"/>`));
    for (let h = 0; h < 24; h++) {
      const a = ang(JE.localTime(...ymdParts(pl.date), h, pl.tz)), major = h % 6 === 0;
      const r1 = R0 + RW / 2 + 5, r2 = r1 + (major ? 8 : 4);
      out.push(`<line class="tick ${major ? 'tick-major' : ''}" x1="${C + r1 * Math.cos(a)}" y1="${C + r1 * Math.sin(a)}" x2="${C + r2 * Math.cos(a)}" y2="${C + r2 * Math.sin(a)}" stroke-width="${major ? 1.5 : 1}"/>`);
      if (major) out.push(`<text class="hour" x="${C + (r2 + 11) * Math.cos(a)}" y="${C + (r2 + 11) * Math.sin(a) + 4}" text-anchor="middle">${String(h).padStart(2, '0')}</text>`);
    }
    pl.slots.forEach((s, k) => {
      const a0 = ang(Math.max(s.start, pl.t0)), a1 = ang(Math.min(s.end, pl.t1));
      const label = `${s.label}, ${s.theme}. ` + CATS.map(c => `${c} ${s.scores[c]}`).join(', ');
      out.push(`<g class="slot" tabindex="0" role="button" data-slot="${k}" data-pop="wheel" data-date="${pl.date}" data-k="${k}" aria-label="${esc(label)}" aria-pressed="${k === sel}">`);
      out.push(`<path class="hit" d="${arc((ringR(0) + ringR(4)) / 2, a0, a1)}" stroke-width="${ringR(0) - ringR(4) + RW}" fill="none"/>`);
      CATS.forEach((c, i) => {
        const r = ringR(i), g = 1.4 / r;
        out.push(`<path class="arc ${tone(s.scores[c])}" style="--ring:${i};--k:${k}" pathLength="1" d="${arc(r, a0 + g, a1 - g)}" stroke-width="${RW}" fill="none"/>`);
      });
      out.push('</g>');
      if (k === sel) out.push(`<path class="sel" d="${arc(R0 + RW / 2 + 2.5, a0 + 0.004, a1 - 0.004)}" stroke-width="3" stroke-linecap="round"/>`);
    });
    const first = pl.slots[0], nightMid = ang((pl.t0 + Math.max(pl.t0 + 3600e3, first.start)) / 2);
    CATS.forEach((c, i) => {
      const r = ringR(i), cx = C + r * Math.cos(nightMid), cy = C + r * Math.sin(nightMid);
      out.push(`<circle class="ring-dot" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="9.5"/><g class="ring-ic" transform="translate(${(cx - 7.5).toFixed(1)} ${(cy - 7.5).toFixed(1)}) scale(.625)"><svg width="24" height="24" viewBox="0 0 24 24" class="ic" aria-hidden="true">${ICON[c]}</svg></g>`);
    });
    for (const [ms, name] of [[pl.sunrise, 'Sunrise'], [pl.sunset, 'Sunset']]) {
      const a = ang(ms), r = R0 + RW / 2 + 5;
      out.push(`<circle class="sun" cx="${C + r * Math.cos(a)}" cy="${C + r * Math.sin(a)}" r="3"><title>${name} ${JE.hhmm(ms, pl.tz)}</title></circle>`);
    }
    if (now !== null && now >= pl.t0 && now < pl.t1) {
      const a = ang(now), r1 = ringR(4) - RW / 2 - 6, r2 = R0 + RW / 2 + 9;
      out.push(`<line class="hand" x1="${C + r1 * Math.cos(a)}" y1="${C + r1 * Math.sin(a)}" x2="${C + r2 * Math.cos(a)}" y2="${C + r2 * Math.sin(a)}" stroke-width="3"/>`);
      out.push(`<circle class="hand-dot" cx="${C + r2 * Math.cos(a)}" cy="${C + r2 * Math.sin(a)}" r="5"/>`);
    }
    return `<svg class="wheel ${state.intro ? 'intro' : ''}" viewBox="-24 -24 448 448" role="group" aria-label="Your day as a wheel: five rings for work, money, personal, health and mind, from outside in">${out.join('')}</svg>`;
  }

  // ---- small charts
  const bar = v => (v === 50 ? '' : `<span class="fill ${v > 50 ? 'up' : 'down'} ${tone(v)}" style="width:${((Math.abs(v - 50) / 45) * 50).toFixed(1)}%"></span>`);
  const mini = (scores, mark) => `<ul class="mini">${CATS.map(c => `<li class="${c === mark ? 'on' : ''}">${icon(c)}<span class="bar">${bar(scores[c])}</span><span class="val">${scores[c]}</span></li>`).join('')}</ul>`;
  const code = scores => `<span class="code" aria-hidden="true">${CATS.map(c => `<i class="${tone(scores[c])}" style="height:${Math.min(100, Math.max(12, ((scores[c] - 25) / 60) * 100)).toFixed(0)}%"></i>`).join('')}</span>`;
  // the month's barcode: value above each bar and the area's icon below (labels hide on narrow phones)
  const codeL = scores => `<span class="codeL" aria-hidden="true">${CATS.map(c => `<span class="col"><b>${scores[c]}</b><i class="${tone(scores[c])}" style="--h:${Math.min(1, Math.max(0.12, (scores[c] - 25) / 60)).toFixed(2)}"></i>${icon(c)}</span>`).join('')}</span>`;
  const traitChips = (up, caution) => `<ul class="chips">${up.map(t => `<li class="chip good">${esc(t)}</li>`).join('')}${caution ? `<li class="chip warn">${esc(caution)}</li>` : ''}</ul>`;
  const slotChips = s => traitChips(s.traits.slice(0, 1), s.traits[1]);
  // the slot's advice, or its character when the advice is only "steady"
  const slotLine = s => (s.hint !== 'steady, routine tasks' ? `${cap(s.hint)}.`
    : `${s.traits[0]}${s.traits[1] ? `, a little ${s.traits[1].toLowerCase()}` : ''}. Steady, routine tasks.`);
  function ringSvg(f, size = 20) {
    const r = size / 2 - 2.5, len = 2 * Math.PI * r;
    return `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle class="bg" cx="${size / 2}" cy="${size / 2}" r="${r}"/><circle class="fg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-dasharray="${len.toFixed(2)}" stroke-dashoffset="${(len * (1 - f)).toFixed(2)}"/></svg>`;
  }
  // aggregate traits over several days: most frequent strengths, most frequent caution
  function traitSummary(plans) {
    const up = {}, down = {};
    for (const p of plans) { for (const t of p.upTraits) up[t] = (up[t] || 0) + 1; if (p.caution) down[p.caution] = (down[p.caution] || 0) + 1; }
    const top = Object.keys(up).sort((a, b) => up[b] - up[a]).slice(0, 2), low = Object.keys(down).sort((a, b) => down[b] - down[a])[0];
    return { top, low };
  }

  // ---- the deity each mantra is addressed to: traditional colour and best-known emblem (symbols, not faces)
  const DEITY = {
    Sun: ['Surya', 'Sun', 'the sun', '#d9622b', '#fff', '<circle cx="24" cy="24" r="7.5" fill="currentColor"/><path d="M24 6v5M24 37v5M6 24h5M37 24h5M11.3 11.3l3.5 3.5M33.2 33.2l3.5 3.5M11.3 36.7l3.5-3.5M33.2 14.8l3.5-3.5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'],
    Moon: ['Chandra', 'Moon', 'the crescent', '#61779a', '#fff', '<path d="M29.5 9.5a15 15 0 1 0 0 29a12 12 0 1 1 0-29z" fill="currentColor"/>'],
    Mars: ['Mangala', 'Mars', 'his spear', '#c0392b', '#fff', '<path d="M24 5c6 6.5 6 12 0 16c-6-4-6-9.5 0-16z" fill="currentColor"/><path d="M24 21v21M18 26h12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'],
    Mercury: ['Budha', 'Mercury', 'his sword', '#2e8b57', '#fff', '<path d="M24 5l3.5 5v20h-7V10z" fill="currentColor"/><path d="M15.5 30.5h17M24 31v7" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="41" r="2.6" fill="currentColor"/>'],
    Jupiter: ['Guru', 'Jupiter', 'the teacher’s book', '#e1a90f', '#3a2a00', '<path d="M8 13.5c5.5-2 11-1.5 16 1.5c5-3 10.5-3.5 16-1.5v20c-5.5-2-11-1.5-16 1.5c-5-3-10.5-3.5-16-1.5z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 15v20" stroke="currentColor" stroke-width="2.6"/><path d="M12 20c3-1 6-.8 8.5.6M12 25c3-1 6-.8 8.5.6M27.5 20.6c2.5-1.3 5.5-1.6 8.5-.5M27.5 25.6c2.5-1.3 5.5-1.6 8.5-.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'],
    Venus: ['Shukra', 'Venus', 'the diamond', '#f4eef8', '#6b4c8a', '<path d="M13 19l6-8h10l6 8-11 18z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M13 19h22M19 11l5 8 5-8M19 19l5 18 5-18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'],
    Saturn: ['Shani', 'Saturn', 'the ringed planet', '#26336b', '#fff', '<ellipse cx="24" cy="25" rx="18" ry="6" transform="rotate(-18 24 25)" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="24" cy="24" r="9.5" fill="currentColor"/><path d="M41.12 19.44A18 6 -18 0 1 6.88 30.56" fill="none" style="stroke:var(--dc)" stroke-width="5.5"/><path d="M41.12 19.44A18 6 -18 0 1 6.88 30.56" fill="none" stroke="currentColor" stroke-width="2.4"/>'],
    Rahu: ['Rahu', 'north node', 'the eclipse', '#454b5a', '#fff', '<circle cx="24" cy="24" r="11" fill="currentColor"/><circle cx="29" cy="20" r="10.5" style="fill:var(--dc)"/><path d="M24 4v4M24 40v4M4 24h4M40 24h4M9.9 9.9l2.8 2.8M35.3 35.3l2.8 2.8M9.9 38.1l2.8-2.8M35.3 12.7l2.8-2.8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'],
    Ketu: ['Ketu', 'south node', 'his flag', '#8a6a50', '#fff', '<path d="M14 42V7" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M15.5 8.5h19l-5.5 7 5.5 7h-19z" fill="currentColor"/>'],
  };
  const deity = (g, size) => { const [name, planet, , bg, ink, art] = DEITY[g];
    return `<span class="deity" style="--dc:${bg};--di:${ink};width:${size}px;height:${size}px" role="img" aria-label="${name} (${planet})"><svg viewBox="0 0 48 48" aria-hidden="true">${art}</svg></span>`; };
  const deityName = g => `${DEITY[g][0]} <span>(${DEITY[g][1]})</span>`;

  // ---- chants
  function chants(pl) {
    if (!pl.mantras.length) return '';
    const now = Date.now();
    return `<section class="chants" aria-label="Chants for the day">${pl.mantras.map(m => {
      const key = `${pl.date}|${m.planet}`, n = japa(pl.date, m), done = n >= m.count;
      const live = m.window && m.window[0] <= now && now < m.window[1];
      const dash = 2 * Math.PI * 30;
      return `<article class="chant"><div class="who">${deity(m.planet, 46)}<div><p class="dname">${deityName(m.planet)}</p>
          <p class="why">${why(m)}. <span>${m.count} times${m.label ? `, best ${live ? 'now, until ' + esc(m.label.split('–')[1]) : esc(m.label)}` : ''}</span></p></div></div>
        <p class="deva" lang="sa">${m.deva}</p><p class="tr">${esc(m.text)}</p>
        <button class="japa ${done ? 'done' : ''}" data-japa-open="${esc(key)}" aria-label="Start chanting: ${n} of ${m.count} so far">
          <svg viewBox="0 0 74 74" aria-hidden="true"><circle class="bg" cx="37" cy="37" r="30" fill="none" stroke-width="6"/><circle class="fg" cx="37" cy="37" r="30" fill="none" stroke-width="6" stroke-linecap="round" stroke-dasharray="${dash}" stroke-dashoffset="${(dash * (1 - Math.min(n, m.count) / m.count)).toFixed(1)}"/></svg>
          <span class="n">${done ? '✓' : n}<small>${done ? 'done' : n ? 'continue' : 'start'}</small></span></button>
        ${n ? `<button class="iconbtn japa-reset" data-japa-reset="${esc(key)}" aria-label="Start the count again">${icon('reset')}</button>` : ''}</article>`;
    }).join('')}</section>`;
  }
  // which mantra on which days, with progress for each day
  function chantPlan(dates, plans, title) {
    const rows = new Map();
    plans.forEach((p, i) => p.mantras.forEach(m => {
      const r = rows.get(m.planet) || { m, days: new Set() };
      r.days.add(dates[i]); rows.set(m.planet, r);
    }));
    if (!rows.size) return '';
    const list = [...rows.values()].sort((a, b) => b.days.size - a.days.size), t = today();
    const isWeek = dates.length === 7;
    const cells = (m, days) => dates.map(d => {
      if (!days.has(d)) return `<span class="cp-off" aria-hidden="true"></span>`;
      const n = japa(d, m), f = Math.min(1, n / m.count), lbl = `${dayName(d, { weekday: 'long', day: 'numeric', month: 'short' })}: ${f >= 1 ? 'done' : `${n} of ${m.count}`}`;
      return isWeek ? `<button class="cp-ring ${f >= 1 ? 'done' : ''} ${d === t ? 'today' : ''}" data-go="${d}" title="${esc(lbl)}" aria-label="${esc(lbl)}">${ringSvg(f)}</button>`
        : `<button class="sq ${f >= 1 ? 'done' : f > 0 ? 'part' : ''} ${d === t ? 'today' : ''}" data-go="${d}" title="${esc(lbl)}" aria-label="${esc(lbl)}"></button>`;
    }).join('');
    return `<section class="card chantplan" aria-label="${esc(title)}"><h3 class="h3">${esc(title)}</h3>
      ${isWeek ? `<div class="cp-row cp-hrow" aria-hidden="true"><span></span><div class="cp-days cp-head">${dates.map(d => `<span>${dayName(d, { weekday: 'narrow' })}</span>`).join('')}</div></div>` : ''}
      ${list.map(({ m, days }) => `<div class="cp-row"><div class="cp-txt">${deity(m.planet, 40)}<div><p class="dname">${deityName(m.planet)}</p><p class="deva" lang="sa">${m.deva}</p><p class="tr">${esc(m.text)}</p>
        <p class="cp-why">${why(m)}, 108 times, ${days.size === dates.length ? 'every day' : `${days.size} ${days.size === 1 ? 'day' : 'days'}`}</p></div></div>
        <div class="${isWeek ? 'cp-days' : 'cp-strip'}" style="--n:${dates.length}">${cells(m, days)}</div></div>`).join('')}
      <p class="cp-key">${isWeek ? 'Rings fill as you count; tap one to open that day.' : 'Each square is a day it applies; it fills as you count. Tap to open that day.'}</p></section>`;
  }

  // ---- activities: what to go for and what to avoid
  const actRank = (score, best) => ACTS.map(a => ({ ...a, v: score[a.k], best: best ? best[a.k] : null })).sort((x, y) => y.v - x.v);
  function guideCard(pl) {
    const ranked = actRank(pl.actAvg, pl.actBest), go = ranked.filter(a => a.v >= 60).slice(0, 6), avoid = ranked.filter(a => a.v <= 40).reverse().slice(0, 6);
    return `<section class="card guide" aria-label="Today at a glance"><h3 class="h3">Today at a glance</h3><p class="hint">Tap any dial to see what moved it.</p>
      ${areaGauges(pl.avg, pl.date, '', 'day')}
      <div class="guide-grid"><div><h4>Go for</h4>${go.length ? actGauges(go, pl.date, '', 'go', true) : '<p class="hint">Nothing stands out today; keep to routine.</p>'}</div>
        <div><h4>Avoid</h4>${avoid.length ? actGauges(avoid, pl.date, '', 'avoid') : '<p class="hint">Nothing to avoid today.</p>'}</div></div>
      <details class="all"><summary>All ${ACTS.length} activities</summary>${actGauges(ranked, pl.date, '', 'all', true)}</details>
    </section>`;
  }
  function nowActs(pl, k) { // tap a chip for its reasons in this slot
    const s = pl.slots[k], chip = (a, cls) => `<button class="chip ${cls}" ${gPop(pl.date, 'act', a.k, k)}>${icon('a_' + a.k)}${esc(a.name)} <b>${s.acts[a.k]}</b></button>`;
    const go = ACTS.filter(a => s.acts[a.k] >= 60).sort((x, y) => s.acts[y.k] - s.acts[x.k]).slice(0, 4);
    const no = ACTS.filter(a => s.acts[a.k] <= 40).sort((x, y) => s.acts[x.k] - s.acts[y.k]).slice(0, 3);
    if (!go.length && !no.length) return '';
    return `<div class="nowacts">${go.length ? `<p><span class="lab">Good now</span>${go.map(a => chip(a, 'good')).join('')}</p>` : ''}
      ${no.length ? `<p><span class="lab">Avoid now</span>${no.map(a => chip(a, 'warn')).join('')}</p>` : ''}</div>`;
  }
  function timelineCard(pl, isToday) { // one timeline: the ribbon, then each rising-sign slot with its exact-minute changes inside
    const now = Date.now(), on = (a, b) => isToday && a <= now && now < b;
    const rows = pl.slots.map(s => {
      const inside = pl.moments.slice(1).filter(m => m.start > s.start && m.start < s.end); // [0] is only the start of waking hours
      return `<li class="${on(s.start, s.end) ? 'cur' : ''}"><div class="ag-head"><span class="time">${esc(s.label)}</span><span class="what"><b>${esc(s.theme)}</b><br><span class="muted">${esc(cap(s.hint))}</span></span>${code(s.scores)}</div>
        ${inside.length ? `<ol class="chg">${inside.map(m => `<li class="${on(m.start, m.end) ? 'cur' : ''}"><time>${esc(m.at)}</time><span>${esc(m.what)}</span>
          <span class="d ${m.delta.endsWith('lifts') ? 'up' : 'down'}">${m.delta ? `${m.delta.endsWith('lifts') ? '▲' : '▼'} ${esc(m.delta)}` : ''}</span></li>`).join('')}</ol>` : ''}</li>`;
    }).join('');
    return `<section class="card timeline" aria-label="Through the day"><h3 class="h3">Through the day</h3><p class="hint">${pl.slots.length} rising-sign slots and ${Math.max(0, pl.moments.length - 1)} exact changes, to the minute.</p>
      ${ribbon(pl)}<ol class="agenda">${rows}</ol>
      <details class="table"><summary>Show as a table</summary><div class="tblwrap"><table class="tbl"><thead><tr><th>Time</th>${CATS.map(c => `<th>${c}</th>`).join('')}<th>Meaning</th></tr></thead>
        <tbody>${pl.slots.map(s => `<tr><td>${esc(s.label)}</td>${CATS.map(c => `<td>${s.scores[c]}</td>`).join('')}<td>${esc(s.comment)}</td></tr>`).join('')}</tbody></table></div></details></section>`;
  }

  // ---- the reasoning, for an astrologer
  const strength = q => (q >= 0.5 ? 'strong' : q >= 0.15 ? 'good' : q > -0.15 ? 'neutral' : q > -0.5 ? 'weak' : 'afflicted');
  const ordn = h => `${h}${h === 1 ? 'st' : h === 2 ? 'nd' : h === 3 ? 'rd' : 'th'}`;
  const longDate = ms => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: P().tz }).format(ms);
  function planetTable(list) {
    return `<div class="tblwrap"><table class="tbl why-t"><thead><tr><th>Planet</th><th>Sign</th><th>Nakshatra</th><th>House</th><th>From Moon</th><th>Gochara</th><th>BAV</th><th>Kakshya</th><th>State</th><th>Transit score</th></tr></thead><tbody>
      ${list.map(p => `<tr><td>${p.g}</td><td>${p.sign} ${p.deg.toFixed(1)}°</td><td>${p.nak}</td><td>${ordn(p.houseL)}</td><td>${ordn(p.houseM)}</td>
        <td>${p.favourable ? (p.vedha.length ? `favourable, vedha by ${p.vedha.join(', ')}` : 'favourable') : 'unfavourable'}</td><td>${p.bav ?? '–'}</td>
        <td>${p.kakshya ?? '–'}${p.kb === null ? '' : p.kb ? ' (bindu)' : ''}</td>
        <td>${[p.retro && p.g !== 'Rahu' && p.g !== 'Ketu' ? 'retrograde' : '', p.combust ? 'combust' : ''].filter(Boolean).join(', ') || '–'}</td><td>${strength(p.q)} (${p.q})</td></tr>`).join('')}</tbody></table></div>`;
  }
  const signed = v => `${v >= 0 ? '+' : '-'}${Math.abs(Math.round(v))}`;
  const SATURN = { 12: 'Sade Sati, rising phase (Saturn 12th from the natal Moon)', 1: 'Sade Sati, peak (Saturn over the natal Moon)',
    2: 'Sade Sati, setting phase (Saturn 2nd from the natal Moon)', 4: 'Ardhashtama Shani (Saturn 4th from the natal Moon)', 8: 'Ashtama Shani (Saturn 8th from the natal Moon)' };
  const saturnLine = h => (SATURN[h] ? `<h4>Long transit</h4><p class="hint">${SATURN[h]}: a slow, testing stretch for comfort and stamina; its effect is already inside the daily scores through Saturn's transit.</p>` : '');
  function actFactors(list) { // the largest factors, the rest summed, and the calibration: the shown numbers add up to the total
    const total = Math.round(list.reduce((t, [, v]) => t + v, 0)), cal = Math.round((list.find(([s]) => s === 'Calibration') || [0, 0])[1]);
    const main = list.filter(([s, v]) => s !== 'Calibration' && Math.abs(v) >= 1).slice(0, 5).map(([s, v]) => [s, Math.round(v)]);
    const rest = total - cal - main.reduce((t, [, v]) => t + v, 0);
    return [...main.map(([s, v]) => `${esc(s)} ${signed(v)}`), rest ? `others ${signed(rest)}` : '', cal ? `calibration ${signed(cal)}` : ''].filter(Boolean).join(', ');
  }
  const METHOD_NOTE = `Sidereal Lahiri, mean node, whole-sign houses. Favourability starts at 50. Dasha lords, slow transits (gochara with vedha, Ashtakavarga bindus, kakshya, combustion), the Moon (Chandrabala, tara, kakshya), the rising sign and hora lord (functional nature for this chart) and exact contacts add or subtract through the houses each area or activity rules. Activities also weigh their karakas and muhurta rules: the Moon's nakshatra nature (movable for travel, fixed for property), Chandrashtama and weak tara against starts and risks, and the Panchanga (Rikta tithis and Amavasya against starts, Jaya tithis for competition, Vishti karana and Vyatipata or Vaidhriti yoga against new ventures, Abhijit muhurta for them). Each is then centred and scaled by constants measured over many unrelated charts, so no activity is green or red by formula alone. Scoring version ${JE.SCORING_VERSION}.`;
  function whyDay(pl) {
    const r = pl.reason, tz = pl.tz, t = ms => JE.hhmm(ms, tz);
    return `<details class="card whybox"><summary><h3 class="h3">Why</h3><span class="muted">the astrology behind this day</span></summary>
      <h4>Running period (Vimshottari)</h4><ul class="pts">${r.dasha.map(d => `<li><b>${d.level}: ${d.lord}</b>, ${longDate(d.start)} to ${longDate(d.end)}. ${esc(cap(d.nature))}; natal ${ordn(d.house)} house${d.owns.length ? `, rules the ${d.owns.map(ordn).join(' and ')}` : ''}${d.dignity ? `, ${d.dignity}` : ''}.</li>`).join('')}</ul>
      <h4>Moon today</h4><ul class="pts">${r.moon.map(m => `<li>${t(m.start)}–${t(m.end)}: ${m.sign}, ${m.nak} (${m.nature}); ${ordn(m.houseL)} from lagna, ${ordn(m.houseM)} from natal Moon; tara ${m.tara}; ${m.chandrabala ? 'Chandrabala' : 'no Chandrabala'}${m.chandrashtama ? '; Chandrashtama' : ''}.</li>`).join('')}</ul>
      <h4>Planets at noon</h4>${planetTable(r.planets)}
      <h4>Panchanga</h4><ul class="pts">${[['Tithi', r.panchanga.tithi.map(x => ({ ...x, name: `${x.name} (${x.group})` }))], ['Karana', r.panchanga.karana], ['Yoga', r.panchanga.yoga]]
        .map(([n, xs]) => `<li>${n}: ${xs.map((x, i) => `${x.name}${i < xs.length - 1 ? ` until ${t(x.end)}` : ''}`).join(', then ')}.</li>`).join('')}
        <li>Abhijit muhurta ${t(r.abhijit[0])}–${t(r.abhijit[1])}. Yamaganda ${t(r.yama[0])}–${t(r.yama[1])}, Gulika ${t(r.gulika[0])}–${t(r.gulika[1])} (shown, not scored).</li></ul>
      ${saturnLine(r.saturnFromMoon)}
      <h4>Day frame</h4><ul class="pts"><li>${r.vara}'s day. Sunrise ${t(r.sunrise)}, sunset ${t(r.sunset)}. Rahu Kalam ${t(r.rk[0])}–${t(r.rk[1])}; it counts only when natal Rahu's sign lord is a malefic.</li>
        <li>Horas: ${r.horas.map(h => `${t(h.start)} ${h.lord} (${h.nature})`).join(', ')}.</li>
        <li>Choghadiya (shown, not scored; Amrit, Shubh and Labh are the good ones): ${r.choghadiya.map(c => `${t(c.start)} ${c.good ? `<b>${c.name}</b>` : c.name}`).join(', ')}.</li>
        <li>Brahma muhurta ${t(r.brahma[0])}–${t(r.brahma[1])}. Disha Shool: travel toward the ${r.dishaShool} is traditionally avoided today.</li></ul>
      ${r.contacts.length ? `<h4>Exact contacts with the birth chart</h4><ul class="pts">${r.contacts.map(c => `<li>${t(c.at)}: transit ${c.transit} ${c.aspect} natal ${c.natal}.</li>`).join('')}</ul>` : ''}
      <h4>What drove each slot (points across the five areas)</h4><ul class="pts">
        ${pl.slots.map(s => `<li><b>${s.label}</b> ${s.why.lagna} rising, ${ordn(s.why.house)} house${s.why.rising.length ? ` (natal ${s.why.rising.join(', ')})` : ''}: ${s.why.drivers.map(([g, v]) => `${g} ${signed(v)}`).join(', ')}.</li>`).join('')}</ul>
      <h4>Activities: score = 50 + factors (points averaged over waking hours, then rounded to 5)</h4><ul class="pts">
        ${actRank(pl.actAvg).map(a => `<li><b>${esc(a.name)} ${a.v}</b>: ${actFactors(pl.actWhy[a.k])}. <span class="muted">Houses ${Object.entries(a.houses).map(([h, w]) => `${h}${w < 0 ? ' (against)' : ''}`).join(', ')}; karakas ${Object.keys(a.karakas).join(', ')}.</span></li>`).join('')}</ul>
      <h4>Day as a whole</h4><p class="hint">Helping most: ${r.drivers.filter(d => d[1] > 0).slice(0, 3).map(d => d[0]).join(', ') || 'none'}. Straining most: ${r.drivers.filter(d => d[1] < 0).slice(0, 2).map(d => d[0]).join(', ') || 'none'}.</p>
      <p class="hint">${esc(METHOD_NOTE)}</p></details>`;
  }
  function whyPeriod(dates, plans) {
    const periods = [], changes = [];
    plans.forEach(p => { const d = p.reason.dasha, k = d.map(x => x.lord).join(' / '); if (!periods.length || periods[periods.length - 1].k !== k) periods.push({ k, d: d[2] }); });
    for (let i = 1; i < plans.length; i++) for (const g of ['Sun', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu']) {
      const a = plans[i - 1].slow[g], b = plans[i].slow[g];
      if (a.sign !== b.sign) changes.push([dates[i], `${g} enters ${JE.RASHI_NAME[b.sign]}: ${ordn(b.house)} house, ${ordn(b.fromMoon)} from natal Moon`]);
      if (a.retro !== b.retro && g !== 'Rahu' && g !== 'Ketu') changes.push([dates[i], `${g} turns ${b.retro ? 'retrograde' : 'direct'}`]);
      if (a.combust !== b.combust) changes.push([dates[i], `${g} ${b.combust ? 'becomes combust' : 'leaves combustion'}`]);
    }
    const c8 = dates.filter((d, i) => plans[i].reason.moon.some(m => m.chandrashtama));
    return `<details class="card whybox"><summary><h3 class="h3">Why</h3><span class="muted">the astrology behind these days</span></summary>
      <h4>Running periods (maha / antar / pratyantar)</h4><ul class="pts">${periods.map(p => `<li>${p.k}: ${longDate(p.d.start)} to ${longDate(p.d.end)}</li>`).join('')}</ul>
      <h4>Planets on ${dayName(dates[0], { day: 'numeric', month: 'short' })} at noon</h4>${planetTable(plans[0].reason.planets)}
      ${saturnLine(plans[0].reason.saturnFromMoon)}
      <h4>Changes in this range</h4><ul class="pts">${changes.map(([d, t]) => `<li>${dchip(d)} ${t}</li>`).join('') || '<li>No sign changes, stations or combustion changes.</li>'}</ul>
      ${c8.length ? `<h4>Chandrashtama days (Moon 8th from natal Moon)</h4><p class="dchips">${c8.map(dchip).join(' ')}</p>` : ''}
      <p class="hint">${esc(METHOD_NOTE)}</p></details>`;
  }

  // ---- explainers on hover, focus or tap
  const pop = document.createElement('div');
  pop.className = 'pop'; pop.hidden = true; pop.setAttribute('role', 'tooltip'); pop.id = 'pop';
  let popFor = null;
  function popHtml(el) {
    const d = el.dataset, pl = plan(d.date), open = canHover ? '' : `<button class="btn ghost open" data-go="${d.date}">Open this day</button>`;
    if (d.pop === 'moment') {
      const mo = pl.moments[Number(d.k)];
      return `<h3>${esc(mo.what)}</h3><p class="pt">${esc(mo.label)}${mo.delta ? `, ${esc(mo.delta.toLowerCase())}` : ''}</p>${mini(mo.scores, d.cat)}`;
    }
    if (d.pop === 'slot' || d.pop === 'wheel') {
      const s = pl.slots[Number(d.k)];
      return `<h3>${esc(s.theme)}</h3><p class="pt">${esc(s.label)}</p>${slotChips(s)}${mini(s.scores, d.cat)}<p>${esc(slotLine(s))}</p>`;
    }
    if (d.pop === 'cell') {
      const c = d.cat, v = pl.avg[c], bs = bestSlot(pl, c);
      return `<h3>${icon(c)} ${c} ${v}</h3><p class="pt">${esc(dayName(d.date, { weekday: 'long', day: 'numeric', month: 'long' }))}, ${word(v)}</p>
        ${d.best ? `<p class="badge">Best day of these 7 for ${c.toLowerCase()}</p>` : ''}<p>${esc(cap(areaSay(c, v)))}.</p>
        <p class="pt">Best window for ${c.toLowerCase()}: ${esc(bs.label)}, ${esc(bs.theme.toLowerCase())}</p>${open}`;
    }
    if (d.pop === 'day') {
      return `<h3>${esc(dayName(d.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</h3><p>${esc(pl.headline)}.</p>${mini(pl.avg)}
        <p class="pt">Best window for ${pl.best.toLowerCase()}: ${esc(pl.bestSlot)}</p>
        ${pl.mantras.length ? `<p class="pt">Chant: ${pl.mantras.map(m => esc(m.text)).join(', ')}</p>` : ''}${open}`;
    }
    if (d.pop === 'yday') {
      const v = yget(d.date, state.yfilter, true);
      return `<h3>${esc(dayName(d.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</h3>${v === null ? '' : `<p class="pt">${esc(fname(state.yfilter))}: ${Math.round(v)}, ${word(r5(v))}</p>`}
        <p>${esc(pl.headline)}.</p>${mini(pl.avg)}${open}`;
    }
    if (d.pop === 'gauge') { // what moved this score, in points
      const s = d.k === '' ? null : pl.slots[Number(d.k)], a = d.kind === 'act' ? ACTS.find(x => x.k === d.key) : null;
      const v = a ? (s ? s.acts[d.key] : pl.actAvg[d.key]) : (s ? s.scores[d.key] : pl.avg[d.key]);
      const list = a ? (s ? s.why.act[d.key] : pl.actWhy[d.key]) : (s ? s.why.cat[d.key] : pl.catWhy[d.key]);
      return `<h3>${icon(a ? 'a_' + d.key : d.key)} ${esc(a ? a.name : d.key)} ${v}</h3>
        <p class="pt">${s ? esc(s.label) : 'Whole day'}, ${word(v)}${a && !s ? `; best ${esc(pl.actBest[d.key].label)}` : ''}</p>${factorBars(list)}
        ${!a && !s ? '<p class="pt">The day score averages the rounded slot scores and is rounded again, so it can differ from this sum by up to 5.</p>' : ''}`;
    }
    return '';
  }
  function showPop(el) {
    const html = popHtml(el);
    if (!html) return;
    if (!pop.isConnected) document.body.appendChild(pop);
    pop.innerHTML = html; pop.hidden = false; popFor = el;
    const r = el.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
    let top = r.bottom + 8;
    if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 8);
    pop.style.left = `${left}px`; pop.style.top = `${top}px`;
  }
  function hidePop() { pop.hidden = true; popFor = null; }

  // ---- gauges: a fuel-gauge dial per area or activity; red on the left, green on the right, the icon in the middle
  const D2R = Math.PI / 180, G0 = 160, G1 = 380, GR = 38, GCX = 50, GCY = 46;
  const gAng = v => G0 + ((G1 - G0) * (Math.min(95, Math.max(5, v)) - 5)) / 90;
  const gPt = a => `${(GCX + GR * Math.cos(a * D2R)).toFixed(2)} ${(GCY + GR * Math.sin(a * D2R)).toFixed(2)}`;
  const gArc = (v0, v1) => `M${gPt(gAng(v0))}A${GR} ${GR} 0 ${gAng(v1) - gAng(v0) > 180 ? 1 : 0} 1 ${gPt(gAng(v1))}`;
  // the scale uses the same tone bands as every other mark: s3 ≤30, s2 35–40, s1 45, n0 50, f1 55, f2 60–65, f3 ≥70
  const G_SCALE = [[5, 32.5, 's3'], [32.5, 42.5, 's2'], [42.5, 47.5, 's1'], [47.5, 52.5, 'n0'], [52.5, 57.5, 'f1'], [57.5, 67.5, 'f2'], [67.5, 95, 'f3']]
    .map(([a, b, t]) => `<path class="gseg t-${t}" d="${gArc(a + 0.6, b - 0.6)}"/>`).join('');
  const gaugeLast = new Map(); // the needle swings from the value last shown under the same id
  function gauge(id, v, ic, label, pop = '', sub = '') {
    const to = gAng(v), last = gaugeLast.get(id), from = last === undefined ? (state.intro ? gAng(50) : to) : gAng(last);
    gaugeLast.set(id, v);
    return `<button class="gauge" ${pop} aria-label="${esc(`${label}: ${v}, ${word(v)}${sub ? `, ${sub}` : ''}`)}"><svg viewBox="0 0 100 72" aria-hidden="true">${G_SCALE}
      <line class="gneedle" x1="${GCX + 15}" y1="${GCY}" x2="${GCX + GR - 2}" y2="${GCY}" style="--from:${from.toFixed(1)}deg;--to:${to.toFixed(1)}deg"/>
      <svg x="${GCX - 13}" y="${GCY - 18}" width="26" height="26" viewBox="0 0 24 24" class="ic">${ICON[ic]}</svg>
      <text class="gval" x="${GCX}" y="71" text-anchor="middle">${v}</text></svg><span class="glabel">${esc(label)}</span>${sub ? `<span class="gsub">${esc(sub)}</span>` : ''}</button>`;
  }
  const gPop = (date, kind, key, k) => `data-pop="gauge" data-date="${date}" data-kind="${kind}" data-key="${key}" data-k="${k}"`;
  const areaGauges = (scores, date, k, idp) => `<div class="gauges five">${CATS.map(c => gauge(`${idp}:${c}`, scores[c], c, c, gPop(date, 'area', c, k))).join('')}</div>`;
  const actGauges = (list, date, k, idp, best) => `<div class="gauges">${list.map(a => gauge(`${idp}:${a.k}`, a.v, 'a_' + a.k, a.name, gPop(date, 'act', a.k, k), best && a.best ? `best ${a.best.label}` : '')).join('')}</div>`;
  function barRows(rows) { // signed points as bars either side of neutral
    const max = Math.max(8, ...rows.map(([, v]) => Math.abs(v)));
    return `<ul class="fbars">${rows.map(([s, v]) => `<li><span class="fl">${esc(s)}</span><span class="fb"><i class="${v >= 0 ? 'up' : 'down'}" style="width:${((50 * Math.abs(v)) / max).toFixed(1)}%"></i></span><span class="fv">${signed(v)}</span></li>`).join('')}</ul>`;
  }
  function factorBars(list) { // the biggest factors, the rest summed, and the total
    const main = list.filter(([, v]) => Math.abs(v) >= 0.5).slice(0, 6), rest = list.slice(main.length).reduce((t, [, v]) => t + v, 0);
    const total = list.reduce((t, [, v]) => t + v, 0);
    return `${barRows(Math.abs(rest) >= 0.5 ? [...main, ['Others', rest]] : main)}
      <p class="pt">50 ${total >= 0 ? '+' : '−'} ${Math.abs(total).toFixed(1)} = ${(50 + total).toFixed(1)}, shown rounded to 5.</p>`;
  }

  // ---- dasha helpers: the five Vimshottari levels to the minute, and why each period reads as it does
  const ABBR = { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' };
  const LV = JE.DASHA_LEVELS, LV_KEY = ['maha', 'antar', 'pratyantar'];
  const fmtDT = ms => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: P().tz }).format(ms);
  const fmtWhen = (ms, lvl) => (lvl >= 2 ? fmtDT(ms) : longDate(ms)); // Pratyantar and below to the minute
  function spanText(ms) {
    const m = Math.max(0, Math.round(ms / 60000)), d = Math.floor(m / 1440);
    return d >= 730 ? `${(m / 525960).toFixed(1)} years` : d >= 60 ? `${Math.round(d / 30.44)} months` : d >= 1 ? `${d} d ${Math.floor((m % 1440) / 60)} h` : m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
  }
  const natTone = g => tone(50 + 20 * JE.natureOf(natal(), g)); // yogakaraka f3, benefic f2, neutral n0, malefic s2
  const fromSign = (a, b) => ((a - b + 12) % 12) + 1;
  function relation(N, child, parent) { // BPHS dasha-phala: the sub-lord's place from the period lord, and natural friendship
    const h = fromSign(N.points[child].sign, N.points[parent].sign);
    const place = [1, 4, 5, 7, 9, 10].includes(h) ? 'supportive (kendra or trikona from it)' : [3, 11].includes(h) ? 'growing (upachaya from it)'
      : [6, 8, 12].includes(h) ? 'strained (6th, 8th or 12th from it)' : 'neutral (2nd from it)';
    const f = JE.NAT_FRIEND[parent], rel = !f || !JE.NAT_FRIEND[child] ? 'the nodes act through their sign lords'
      : f[0].includes(child) ? `${child} is a natural friend of ${parent}` : f[1].includes(child) ? `${child} is a natural enemy of ${parent}` : `${child} is neutral to ${parent}`;
    return { h, place, rel };
  }
  const SOUTH = [11, 0, 1, 2, 10, -1, -1, 3, 9, -1, -1, 4, 8, 7, 6, 5]; // South Indian chart: fixed signs round a 4x4 grid
  // any chart in the chosen style: pos { graha: { sign, retro } }; o: { title, sub, note, sel, lords, tint (Set of signs) }
  const retroMark = (pos, g) => (pos[g].retro && g !== 'Rahu' && g !== 'Ketu');
  const chartLabel = (pos, lagna, o, style) => `${o.title}, ${style} style; ascendant ${JE.RASHI_NAME[lagna]}; ${Object.keys(ABBR).map(g => `${g} in ${JE.RASHI_NAME[pos[g].sign]}`).join(', ')}`;
  const chartView = (pos, lagna, o) => (state.cstyle === 'north' ? northChart(pos, lagna, o) : southGrid(pos, lagna, o));
  function southGrid(pos, lagna, o) { // fixed signs round a 4x4 grid
    const cells = SOUTH.map((s, i) => {
      if (s < 0) return i === 5 ? `<div class="sc-mid"><b>${esc(o.title)}</b>${o.sub ? `<span>${esc(o.sub)}</span>` : ''}${o.note ? `<span class="muted">${esc(o.note)}</span>` : ''}</div>` : '';
      const here = Object.keys(ABBR).filter(g => pos[g].sign === s);
      return `<div class="sc-cell ${o.tint && o.tint.has(s) ? 'own' : ''}"><span class="sn">${JE.RASHI_NAME[s]}</span>${s === lagna ? '<span class="as">Asc</span>' : ''}
        ${here.map(g => `<span class="pl ${g === o.sel ? 'sel' : (o.lords || []).includes(g) ? 'lord' : ''}">${ABBR[g]}${retroMark(pos, g) ? '<sup>R</sup>' : ''}</span>`).join('')}</div>`;
    });
    return `<div class="south" role="img" aria-label="${esc(chartLabel(pos, lagna, o, 'South Indian'))}">${cells.join('')}</div>`;
  }
  // North Indian: fixed houses (1st at the top, counter-clockwise), sign numbers move; text centre and columns per house
  const NORTH = [[150, 75, 2], [75, 27, 2], [27, 75, 1], [75, 150, 2], [27, 225, 1], [75, 273, 2], [150, 225, 2], [225, 273, 2], [273, 225, 1], [225, 150, 2], [273, 75, 1], [225, 27, 2]];
  function northChart(pos, lagna, o) {
    const body = NORTH.map(([x, y, cols], h) => {
      const s = (lagna + h) % 12, here = Object.keys(ABBR).filter(g => pos[g].sign === s), rows = Math.ceil(here.length / cols);
      const top = y - (rows * 15) / 2 + 4;
      return `${o.tint && o.tint.has(s) ? `<circle class="nc-tint" cx="${x}" cy="${y}" r="17"/>` : ''}<text class="nc-sn" x="${x}" y="${top - 6}" text-anchor="middle">${s + 1}</text>`
        + here.map((g, k) => `<text class="nc-pl ${g === o.sel ? 'sel' : (o.lords || []).includes(g) ? 'lord' : ''}" x="${x + (cols === 2 && here.length > 1 ? ((k % 2) - 0.5) * 30 : 0)}" y="${top + 12 + Math.floor(k / cols) * 15}" text-anchor="middle">${ABBR[g]}${retroMark(pos, g) ? 'ᴿ' : ''}</text>`).join('');
    }).join('');
    return `<figure class="north"><svg viewBox="0 0 300 300" role="img" aria-label="${esc(chartLabel(pos, lagna, o, 'North Indian'))}"><rect x="1" y="1" width="298" height="298" rx="6"/><path d="M1 1L299 299M299 1L1 299M150 1L299 150L150 299L1 150Z"/>${body}</svg>
      <figcaption><b>${esc(o.title)}</b>${o.sub ? ` · ${esc(o.sub)}` : ''}${o.note ? ` · <span class="muted">${esc(o.note)}</span>` : ''}. Numbers are signs (1 Mesha … 12 Meena); the top diamond is the ascendant.</figcaption></figure>`;
  }
  function southChart(N, lords, sel, mode, at) { // the dasha reasoning's chart: birth, or the sky at a moment
    const tr = mode === 'now' ? JE.transitAt(N, { lat: P().lat, lon: P().lon, tz: P().tz }, at) : null, pos = {};
    for (const g of Object.keys(ABBR)) pos[g] = tr ? tr.planets[g] : N.points[g];
    const tint = new Set((N.func[sel].owns_houses || []).map(h => (N.ls + h - 1) % 12)); // signs the selected lord rules
    return chartView(pos, tr ? tr.lagna : N.ls, { title: mode === 'now' ? 'Sky' : 'Birth chart', sub: mode === 'now' ? fmtDT(at) : 'Rashi (D1)', note: `tinted: ruled by ${sel}`, sel, lords, tint });
  }

  // ---- views
  function viewNow() {
    const pl = plan(state.date), isToday = state.date === today(), now = Date.now();
    const live = isToday ? curIndex(pl, now) : -1;
    const sel = state.sel ?? (live >= 0 ? live : pl.slots.indexOf(bestSlot(pl, pl.best)));
    const s = pl.slots[sel], first = pl.slots[0], last = pl.slots[pl.slots.length - 1];
    const at = sel === live ? now : s.start;
    return `<section class="now">
      <div class="wheel-col"><div class="wheel-wrap">${wheelInner(pl, sel, live, isToday ? now : null)}</div>
        <label class="scrub"><span>Slide through the day <b id="scrub-at">${esc(JE.hhmm(at, pl.tz))}</b></span>
          <input type="range" id="scrub" min="${first.start}" max="${last.end - 60000}" step="60000" value="${at}" aria-label="Time of day"></label>
        <p class="rings-key"><span>Rings, outside in:</span>${CATS.map(c => `<span>${icon(c)}${c}</span>`).join('')}</p></div>
      <div class="stack">${nowStack(pl, sel, live, isToday, now)}</div></section>`;
  }
  function wheelInner(pl, sel, live, now) {
    const s = pl.slots[sel], when = sel === live ? `until ${JE.hhmm(s.end, pl.tz)}` : s.label;
    return `${wheel(pl, sel, now)}<div class="wheel-center" aria-hidden="true"><p class="theme">${esc(s.theme)}</p><p class="when">${esc(when)}</p></div>`;
  }
  function nowStack(pl, sel, live, isToday, now) {
    const s = pl.slots[sel], change = isToday && sel === live ? pl.moments.find(m => m.start > now) : pl.moments.find(m => m.start > s.start);
    return `<div class="slot-head"><h2 class="theme">${esc(slotLine(s))}</h2><p class="when">${esc(s.theme)}, ${esc(s.label)}${sel === live ? ', now' : ''}</p></div>
        ${slotChips(s)}
        ${nowActs(pl, sel)}
        <div class="card">${areaGauges(s.scores, pl.date, sel, 'now')}</div>
        ${change ? `<p class="next">Next change <b>${esc(change.at)}</b> ${esc(change.what)}${change.delta ? `, ${esc(change.delta.toLowerCase())}` : ''}</p>` : ''}
        ${chants(pl)}`;
  }

  function ribbon(pl) {
    const lo = pl.lo, hi = pl.hi, x = ms => (100 * (Math.min(Math.max(ms, lo), hi) - lo)) / (hi - lo);
    const [y, m, d] = ymdParts(pl.date), now = Date.now();
    // drawn from the exact-minute moments: colour changes when a factor changes, not on a fixed grid
    const rows = CATS.map(c => `<span title="${c}">${icon(c)}<span class="sr">${c}</span></span><div class="row">${pl.moments.map((s, k) => {
      const a = x(s.start), b = x(s.end);
      return b - a <= 0 ? '' : `<button class="seg ${tone(s.scores[c])}" data-pop="moment" data-date="${pl.date}" data-k="${k}" data-cat="${c}" style="left:calc(${a.toFixed(3)}% + 1px);width:max(2px, calc(${(b - a).toFixed(3)}% - 2px))" aria-label="${esc(`${s.label}, ${c} ${s.scores[c]}, ${word(s.scores[c])}`)}"></button>`;
    }).join('')}</div>`).join('');
    const ticks = [8, 10, 12, 14, 16, 18, 20, 22].map(h => `<span style="left:${x(JE.localTime(y, m, d, h, pl.tz)).toFixed(2)}%">${String(h).padStart(2, '0')}</span>`).join('');
    const nowLine = state.date === today() && now > lo && now < hi ? `<span class="nowline" style="left:calc(36px + (100% - 36px) * ${(x(now) / 100).toFixed(4)})"></span>` : '';
    return `<div class="ribbon-wrap"><div class="ribbon" role="group" aria-label="Favourability through the day, 07:00 to 23:00">${rows}<span></span><div class="axis" aria-hidden="true">${ticks}</div></div>${nowLine}</div>`;
  }

  function viewDay() {
    const pl = plan(state.date), isToday = state.date === today();
    const sub = `Best for ${pl.tops.map(c => c.toLowerCase()).join(' and ')}. ${pl.care}.`;
    return `<section class="day">
      <header><h2 class="headline">${esc(pl.headline)}</h2><p class="sub">${esc(sub)}</p></header>
      <ul class="chips">${pl.doList.map((d, i) => `<li class="chip ${i === 0 ? 'good' : 'warn'}">${esc(d)}</li>`).join('')}</ul>
      ${guideCard(pl)}
      ${timelineCard(pl, isToday)}
      ${chants(pl)}
      ${whyDay(pl)}
    </section>`;
  }

  // the week is the 7 days starting from the chosen day (today by default), not the calendar week
  const weekDates = date => Array.from({ length: 7 }, (_, i) => JE.addDays(date, i));
  const range = (a, b) => `${dayName(a, { weekday: 'short', day: 'numeric', month: 'short' })} to ${dayName(b, { weekday: 'short', day: 'numeric', month: 'short' })}`;
  const periodNav = (prevLabel, label, nextLabel, atStart, startLabel) => `<div class="periodnav">
      <button class="btn ghost" data-act="prev">${icon('left')}<span>${prevLabel}</span></button>
      <span class="pn-mid">${esc(label)}${atStart ? '' : ` <button class="today-btn" data-act="today">${startLabel}</button>`}</span>
      <button class="btn ghost" data-act="next"><span>${nextLabel}</span>${icon('right')}</button></div>`;
  // the bigger plan for a run of days: slow influences, best and weak points, dates to note, chant focus
  const HOUSE_RANK = [10, 1, 11, 2, 9, 5, 7, 4, 3, 6, 8, 12];
  const dchip = d => `<button class="dchip ${d < today() ? 'past' : ''}" data-go="${d}" ${d < today() ? 'title="Already past"' : ''}>${dayName(d, { weekday: 'short', day: 'numeric' })}</button>`;
  function periodPlan(dates, plans, title) {
    const N = natal(), n = plans.length, mid = plans[Math.floor(n / 2)];
    const avg = {};
    for (const c of CATS) avg[c] = plans.reduce((a, p) => a + p.avg[c], 0) / n;
    const order = [...CATS].sort((a, b) => avg[b] - avg[a]);
    // big picture: the running period's lord, then the slow planets, read through the chart
    const g = mid.dasha.antar, f = N.func[g], good = ['yogakaraka', 'benefic', 'neutral'].includes(f.nature || f.dispositor_nature);
    const homes = (f.owns_houses || []).length ? f.owns_houses : [N.points[g].house];
    const area = JE.AREA_OF_HOUSE[HOUSE_RANK.find(h => homes.includes(h)) || homes[0]];
    const big = [good ? `A phase of ${NOUN[g][0]}: effort on ${area} tends to pay off.` : `A phase that asks for care with ${area}; watch for ${NOUN[g][1]}.`];
    for (const p of ['Saturn', 'Jupiter', 'Rahu', 'Ketu']) {
      const r = mid.slow[p];
      if (r && r.q >= 0.25) big.push(`${cap(NOUN[p][0])} supports ${JE.AREA_OF_HOUSE[r.house]}.`);
      else if (r && r.q <= -0.25) big.push(`${cap(NOUN[p][1])} around ${JE.AREA_OF_HOUSE[r.house]}; go steady.`);
    }
    // make the most of: the two strongest areas, their best days and the best window on the best one
    const most = order.slice(0, 2).map(c => {
      const ds = dates.map((d, i) => [d, plans[i]]).sort((a, b) => b[1].avg[c] - a[1].avg[c]).slice(0, n > 7 ? 3 : 2);
      const w = bestSlot(ds[0][1], c);
      return `<li>${icon(c)}<span><b>${c}</b>: best ${dchip(ds[0][0])} <span class="muted">${esc(w.label)}</span>${ds.length > 1 ? `, then ${ds.slice(1).map(([d]) => dchip(d)).join(' ')}` : ''}</span></li>`;
    });
    // be careful with: the lowest day-and-area points
    const seen = new Set(), careful = [];
    for (const [v, c, d] of dates.flatMap((d, i) => CATS.map(c => [plans[i].avg[c], c, d])).sort((a, b) => a[0] - b[0])) {
      if (v > 45 || seen.has(c) || careful.length >= (n > 7 ? 3 : 2)) continue;
      seen.add(c);
      careful.push(`<li>${icon(c)}<span><b>${c}</b>: low on ${dchip(d)} <span class="muted">${esc(JE.CARE[c])}.</span></span></li>`);
    }
    if (!careful.length) careful.push(`<li>${icon(order[4])}<span><b>${order[4]}</b> is the softest area; ${esc(JE.CARE[order[4]].toLowerCase())}.</span></li>`);
    // best days and days to keep light, by the average of all five areas
    const mean = p => CATS.reduce((a, c) => a + p.avg[c], 0) / 5;
    const ranked = dates.map((d, i) => [d, mean(plans[i])]).sort((a, b) => b[1] - a[1]), k = n > 7 ? 4 : 2;
    const turns = shifts(dates, plans);
    // chant focus: the mantra that applies most often, and the next one
    const freq = {};
    plans.forEach(p => p.mantras.forEach(m => { freq[m.planet] = freq[m.planet] || { m, d: 0 }; freq[m.planet].d++; }));
    const focus = Object.values(freq).sort((a, b) => b.d - a.d).slice(0, 2);
    // activities: the strongest over the period with their best dates; the weakest day-and-activity points
    const aAvg = {};
    for (const a of ACTS) aAvg[a.k] = plans.reduce((s, p) => s + p.actAvg[a.k], 0) / n;
    // good on every day of the range: one line each; the rest by their best day, with up to two dates at 60 or more
    const steady = ACTS.filter(a => plans.every(p => p.actAvg[a.k] >= 60)), peak = a => Math.max(...plans.map(p => p.actAvg[a.k]));
    const goFor = [...steady.map(a => `<li>${icon('a_' + a.k)}<span><b>${esc(a.name)}</b> every day</span></li>`),
      ...ACTS.filter(a => !steady.includes(a) && peak(a) >= 60).sort((x, y) => peak(y) - peak(x) || aAvg[y.k] - aAvg[x.k]).slice(0, n > 7 ? 5 : 4).map(a => {
        const days = dates.map((d, i) => [d, plans[i].actAvg[a.k]]).filter(([, v]) => v >= 60).sort((x, y) => y[1] - x[1]).slice(0, 2);
        return `<li>${icon('a_' + a.k)}<span><b>${esc(a.name)}</b> ${days.map(([d]) => dchip(d)).join(' ')}</span></li>`;
      })];
    const seenA = new Set(), avoidA = [];
    for (const [v, a, d] of dates.flatMap((d, i) => ACTS.map(a => [plans[i].actAvg[a.k], a, d])).sort((x, y) => x[0] - y[0])) {
      if (v > 40 || seenA.has(a.k) || avoidA.length >= (n > 7 ? 5 : 4)) continue;
      seenA.add(a.k);
      avoidA.push(`<li>${icon('a_' + a.k)}<span><b>${esc(a.name)}</b>: not on ${dchip(d)}</span></li>`);
    }
    return `<section class="card plan" aria-label="${esc(title)}"><h3 class="h3">${esc(title)}</h3>
      <div class="plan-grid">
        <div><h4>Big picture</h4><ul class="pts">${big.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>
        <div><h4>Make the most of</h4><ul class="pts with-icon">${most.join('')}</ul>
          <h4>Be careful with</h4><ul class="pts with-icon">${careful.join('')}</ul></div>
        <div><h4>Best days</h4><p class="dchips">${ranked.slice(0, k).map(([d]) => dchip(d)).join(' ')}</p>
          <h4>Days to keep light</h4><p class="dchips">${ranked.slice(-Math.max(1, k - 1)).reverse().map(([d]) => dchip(d)).join(' ')}</p>
          ${turns.length ? `<h4>Turning points</h4><ul class="pts">${turns.map(([d, , text]) => `<li>${dchip(d)} ${esc(text)}</li>`).join('')}</ul>` : ''}
          ${focus.length ? `<h4>Chant focus</h4><ul class="pts">${focus.map(({ m, d }) => `<li>${deity(m.planet, 22)} ${DEITY[m.planet][0]} bija, ${d === n ? 'every day' : `${d} ${d === 1 ? 'day' : 'days'}`}. <span class="muted">${why(m)}.</span></li>`).join('')}</ul>` : ''}</div>
      </div>
      <div class="plan-grid two"><div><h4>Go for</h4>${goFor.length ? `<ul class="pts with-icon">${goFor.join('')}</ul>` : '<p class="hint">Nothing stands out; keep to routine.</p>'}</div>
        <div><h4>Avoid</h4>${avoidA.length ? `<ul class="pts with-icon">${avoidA.join('')}</ul>` : '<p class="hint">Nothing to avoid in this range.</p>'}</div></div></section>`;
  }

  function viewWeek() {
    const days = weekDates(state.date), plans = days.map(plan), t = today();
    const best = {};
    for (const c of CATS) best[c] = days[plans.reduce((bi, p, i) => (p.avg[c] > plans[bi].avg[c] ? i : bi), 0)];
    const lows = days.flatMap((d, i) => CATS.map(c => [plans[i].avg[c], c, d])).sort((a, b) => a[0] - b[0]).filter(x => x[0] <= 40).slice(0, 2);
    const wk = {};
    for (const c of CATS) wk[c] = Math.round(plans.reduce((a, p) => a + p.avg[c], 0) / 7);
    const top = CATS.reduce((p, c) => (wk[c] > wk[p] ? c : p)), ts = traitSummary(plans);
    const fromToday = days[0] === t;
    return `<section class="week stack">
      ${periodNav('Previous 7 days', range(days[0], days[6]), 'Next 7 days', fromToday, 'From today')}
      <header><h2 class="headline">${esc(top)} leads ${fromToday ? 'the next 7 days' : 'these 7 days'}</h2></header>
      ${traitChips(ts.top, ts.low)}
      ${periodPlan(days, plans, fromToday ? 'Your plan for the next 7 days' : 'Your plan for these 7 days')}
      <ul class="chips">${CATS.map(c => `<li class="chip best">${icon(c)} ${c}: ${dayName(best[c], { weekday: 'short' })}</li>`).join('')}${lows.map(([, c, d]) => `<li class="chip warn">Go easy: ${c.toLowerCase()}, ${dayName(d, { weekday: 'short' })}</li>`).join('')}</ul>
      <div class="card"><p class="legend top"><span><i class="best-key" aria-hidden="true"></i>Best day of these 7 for that area. ${canHover ? 'Point at' : 'Tap'} any square to see what it means.</span></p>
        <table class="wk"><caption class="sr">Favourability by day and area</caption>
        <thead><tr><td></td>${CATS.map(c => `<th scope="col" title="${c}">${icon(c)}<span class="lbl">${c}</span></th>`).join('')}</tr></thead>
        <tbody>${days.map((d, i) => `<tr><th scope="row"><button class="dn ${d === t ? 'today' : ''}" data-go="${d}">${dayName(d, { weekday: 'short' })}<small>${dayName(d, { day: 'numeric', month: 'short' })}</small></button></th>${CATS.map(c => {
          const v = plans[i].avg[c], isBest = best[c] === d;
          return `<td><button class="cellbtn ${tone(v)} ${v >= 70 || v <= 30 ? 'tone-dark' : ''}" data-pop="cell" data-date="${d}" data-cat="${c}" ${isBest ? 'data-best="1"' : ''} data-go="${d}" aria-label="${esc(`${dayName(d, { weekday: 'long' })}, ${c} ${v}, ${word(v)}${isBest ? ', best of these 7 days' : ''}`)}">${v}${isBest ? '<i class="best" aria-hidden="true"></i>' : ''}</button></td>`;
        }).join('')}</tr>`).join('')}</tbody></table></div>
      ${chantPlan(days, plans, fromToday ? 'Chants for the next 7 days' : 'Chants for these 7 days')}
      ${whyPeriod(days, plans)}
    </section>`;
  }

  function monthDates(date) {
    const [y, m] = ymdParts(date), first = `${y}-${String(m).padStart(2, '0')}-01`;
    const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return { days: Array.from({ length: n }, (_, i) => JE.addDays(first, i)), lead: (weekday(first) + 6) % 7 };
  }
  function shifts(dates, plans) {
    const out = [], N = natal();
    for (let i = 1; i < plans.length; i++) {
      const a = plans[i - 1], b = plans[i];
      if (b.dasha.pratyantar !== a.dasha.pratyantar) {
        const g = b.dasha.pratyantar, good = ['yogakaraka', 'benefic', 'neutral'].includes(N.func[g].nature || N.func[g].dispositor_nature);
        out.push([dates[i], 0, `A new phase: more ${NOUN[g][good ? 0 : 1]}`]);
      }
      ['Saturn', 'Jupiter', 'Rahu', 'Mars', 'Sun', 'Venus', 'Mercury'].forEach((g, rank) => {
        if (b.slow[g].house !== a.slow[g].house) {
          const h = b.slow[g].house, q = b.slow[g].q;
          out.push([dates[i], rank + 1, q >= 0 ? `More ${NOUN[g][0]} for ${JE.AREA_OF_HOUSE[h]}` : `${cap(NOUN[g][1])} around ${JE.AREA_OF_HOUSE[h]}`]);
        }
      });
    }
    return out.sort((x, y) => x[1] - y[1] || (x[0] < y[0] ? -1 : 1)).slice(0, 5).sort((x, y) => (x[0] < y[0] ? -1 : 1));
  }

  function viewMonth() {
    const { days, lead } = monthDates(state.date), t = today(), job = ++state.monthJob;
    const title = dayName(days[0], { month: 'long', year: 'numeric' }), blank = { Work: 50, Money: 50, Personal: 50, Health: 50, Mind: 50 };
    const cells = Array.from({ length: lead }, () => '<span class="dc out" aria-hidden="true"></span>').join('')
      + days.map(d => `<button class="dc wait ${d === t ? 'today' : ''}" data-go="${d}" data-day="${d}" data-pop="day" data-date="${d}" aria-label="${dayName(d, { weekday: 'long', day: 'numeric', month: 'long' })}"><span class="d">${ymdParts(d)[2]}</span>${codeL(blank)}</button>`).join('');
    setTimeout(() => fillMonth(days, job), 0);
    const thisMonth = days[0].slice(0, 7) === t.slice(0, 7);
    return `<section class="month stack">
      ${periodNav('Previous month', title, 'Next month', thisMonth, 'This month')}
      <header><h2 class="headline">${esc(title)}</h2><p class="sub" id="month-sub">Reading the month…</p></header>
      <div id="month-traits"></div>
      <div id="month-plan"></div>
      <div class="card"><p class="legend top">${CATS.map(c => `<span>${icon(c)} ${c}</span>`).join('')}<span>Each day: five bars in this order, taller is better. ${canHover ? 'Point at' : 'Tap'} a day for its summary.</span></p>
        <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(w => `<span class="wd">${w}</span>`).join('')}${cells}</div>
        <p class="legend"><span><i class="sw t-s3"></i>strained</span><span><i class="sw t-n0"></i>neutral</span><span><i class="sw t-f3"></i>favourable</span></p></div>
      <div id="month-chants"></div>
    </section>`;
  }
  function fillMonth(days, job) {
    const plans = [];
    const step = i => {
      if (job !== state.monthJob) return;
      const end = Math.min(days.length, i + 4);
      for (; i < end; i++) {
        const p = plan(days[i]); plans.push(p);
        const el = document.querySelector(`[data-day="${days[i]}"]`);
        if (el) {
          el.classList.remove('wait'); el.querySelector('.codeL').outerHTML = codeL(p.avg);
          el.setAttribute('aria-label', `${dayName(days[i], { weekday: 'long', day: 'numeric', month: 'long' })}: ${CATS.map(c => `${c} ${p.avg[c]}`).join(', ')}`);
        }
      }
      if (i < days.length) return setTimeout(() => step(i), 0);
      const avg = {};
      for (const c of CATS) avg[c] = Math.round(plans.reduce((a, p) => a + p.avg[c], 0) / plans.length);
      const top = CATS.reduce((p, c) => (avg[c] > avg[p] ? c : p)), low = CATS.reduce((p, c) => (avg[c] < avg[p] ? c : p));
      const bestDay = days[plans.reduce((bi, p, k) => (p.avg[top] > plans[bi].avg[top] ? k : bi), 0)];
      const sub = $('#month-sub');
      if (sub) sub.textContent = `Strongest: ${top.toLowerCase()}, best on the ${ordinal(ymdParts(bestDay)[2])}. Go easy on ${low.toLowerCase()}.`;
      const ts = traitSummary(plans), tr = $('#month-traits');
      if (tr) tr.innerHTML = traitChips(ts.top, ts.low);
      const pp = $('#month-plan');
      if (pp) pp.innerHTML = periodPlan(days, plans, `Your plan for ${dayName(days[0], { month: 'long' })}`);
      const ch = $('#month-chants');
      if (ch) ch.innerHTML = chantPlan(days, plans, 'Chants this month') + whyPeriod(days, plans);
    };
    step(0);
  }
  const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

  // ---- year: lite day scores for many days, kept on this device; the year grid and the finder read them
  const pad2 = n => String(n).padStart(2, '0');
  const isoDay = ms => { const p = JE.parts(ms, P().tz); return `${p.y}-${pad2(p.m)}-${pad2(p.d)}`; };
  const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
  const ENGINE_ID = fnv((Array.from(document.scripts).find(s => s.textContent.includes('function dayPlan')) || { textContent: '' }).textContent);
  const r5 = v => 5 * Math.round(v / 5);
  const Y = { sig: null, days: new Map(), job: 0 };
  function yload() { // the cache follows the engine's code, the birth details and the place
    const p = P(), sig = [ENGINE_ID, JE.SCORING_VERSION, p.birth, p.birthLat, p.birthLon, p.lat, p.lon, p.tz].join('|');
    if (Y.sig === sig) return;
    Y.sig = sig; Y.days = new Map();
    try { const o = JSON.parse(localStorage.getItem(`${KEY}.year`)); if (o && o.sig === sig) for (const d in o.days) Y.days.set(d, o.days[d]); } catch { /* nothing kept yet */ }
  }
  function ysave() {
    const keep = [...Y.days.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-1100); // about three years, ~100 KB
    try { localStorage.setItem(`${KEY}.year`, JSON.stringify({ sig: Y.sig, days: Object.fromEntries(keep) })); } catch { /* storage full: memory only */ }
  }
  const yunpacked = new Map();
  function yget(d, k, shown) { // a day's value for an area, an activity or the five areas' mean: shown (as Day, Week, Month) or unrounded (for ranking)
    const s = Y.days.get(d);
    if (!s || s.length !== 69) return null;
    if (!yunpacked.has(s)) yunpacked.set(s, JE.unpackDay(s));
    const u = yunpacked.get(s)[shown ? 'shown' : 'raw'];
    return k === 'overall' ? CATS.reduce((t, c) => t + u[c], 0) / 5 : u[k];
  }
  function yfill(dates, onStep, onDone) { // read missing days in short bursts so the page stays responsive; a newer scan replaces this one
    const job = ++Y.job, loc = { lat: P().lat, lon: P().lon, tz: P().tz };
    const todo = dates.filter(d => { const s = Y.days.get(d); return s === undefined || (s !== '' && s.length !== 69); }); // '' = no sunrise that day
    let i = 0, saved = 0;
    const step = () => {
      if (job !== Y.job) return;
      if (document.hidden || J.el) { setTimeout(step, 1000); return; } // wait while hidden or chanting
      const t0 = performance.now();
      while (i < todo.length && performance.now() - t0 < 40) {
        const d = todo[i++];
        try { Y.days.set(d, JE.packDay(JE.dayPlan(natal(), loc, d, { lite: true }))); } catch { Y.days.set(d, ''); } // no sunrise there that day
        if (onStep) onStep(d, i, todo.length);
      }
      if (i - saved >= 40 || i >= todo.length) { ysave(); saved = i; }
      if (i < todo.length) setTimeout(step, 0); else if (onDone) onDone();
    };
    setTimeout(step, 0);
  }
  const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const yearMonths = date => { const [y, m] = ymdParts(date); return Array.from({ length: 12 }, (_, i) => [y + Math.floor((m - 1 + i) / 12), ((m - 1 + i) % 12) + 1]); };
  const monthDays = ([y, m]) => Array.from({ length: daysIn(y, m) }, (_, i) => `${y}-${pad2(m)}-${pad2(i + 1)}`);
  const FILTERS = [['overall', 'All five areas'], ...CATS.map(c => [c, c]), ...ACTS.map(a => [a.k, a.name])];
  const fname = k => (FILTERS.find(f => f[0] === k) || [k, k])[1];
  function ycls(d) {
    const v = yget(d, state.yfilter, true), base = v === null ? 'yc wait' : `yc ${tone(r5(v))}${state.ydim && r5(v) < 60 ? ' dim' : ''}`; // shown values, as Week and Month
    return `${base}${state.ymarks && state.ymarks.has(d) ? ' mark' : ''}${state.findWins && state.findWins.has(d) ? ' win' : ''}${d === today() ? ' today' : ''}`;
  }
  const yrepaint = () => document.querySelectorAll('[data-yd]').forEach(el => { el.className = ycls(el.dataset.yd); });

  // the finder: the best stretch of days for one activity or area
  const FIND_LEN = [[1, '1 day'], [3, '3 days'], [7, '1 week'], [14, '2 weeks'], [30, '1 month']], FIND_IN = [[3, '3 months'], [6, '6 months'], [12, '12 months']];
  const findDates = () => Array.from({ length: Math.round(state.find.within * 30.44) }, (_, i) => JE.addDays(today(), i));
  function findHtml() {
    const f = state.find, dates = findDates(), have = dates.filter(d => Y.days.has(d)).length, isAct = ACTS.some(a => a.k === f.k);
    if (have < dates.length) return `<p class="hint">Reading ${dates.length} days: ${have} done. The first time takes a little while; after that it opens in a second or two.</p><div class="prog"><i class="t-f2" style="width:${((100 * have) / dates.length).toFixed(1)}%"></i></div>`;
    const v = dates.map(d => yget(d, f.k)), all = [];
    for (let i = 0; i + f.len <= v.length; i++) {
      const seg = v.slice(i, i + f.len);
      if (!seg.some(x => x === null)) all.push({ i, seg, mean: seg.reduce((s, x) => s + x, 0) / f.len, min: Math.min(...seg), bad: seg.filter(x => r5(x) <= 40).length });
    }
    const maxBad = f.len <= 7 ? 0 : Math.floor(f.len / 7); // long stays: at most one strained day a week
    const ranked = all.filter(w => w.bad <= maxBad && r5(w.seg[0]) > 40).sort((p, q) => q.mean - p.mean), picks = [];
    for (const w of ranked) { // the best stretches that do not overlap; for travel and starts the departure day must hold up
      if (picks.length >= 5) break;
      if (picks.some(p => Math.abs(p.i - w.i) < f.len)) continue;
      if (w.i === 0) { const pl = plan(dates[0]); if ((isAct ? pl.actBest[f.k] : bestSlot(pl, f.k)).start + 3600e3 < Date.now()) continue; } // today's best hour has gone
      if (f.k === 'travel' || f.k === 'start') {
        const pl = plan(dates[w.i]), best = pl.actBest[f.k];
        if (pl.actAvg[f.k] < 55 || pl.reason.moon.some(m => m.chandrashtama && m.start <= best.start && best.start < m.end)) continue;
      }
      picks.push(w);
    }
    state.findWins = new Set(picks.flatMap(w => dates.slice(w.i, w.i + f.len)));
    if (!picks.length) return '<p class="hint">Every stretch in this range has too many strained days. Try a shorter length or a longer range.</p>';
    const close = picks.length > 1 && picks[0].mean - picks[picks.length - 1].mean < 2;
    return `<ol class="fwins">${picks.map((w, n) => {
      const d0 = dates[w.i], d1 = dates[w.i + f.len - 1], pl = plan(d0), when = isAct ? pl.actBest[f.k].label : bestSlot(pl, f.k).label;
      const pct = Math.max(1, Math.round((100 * (all.filter(x => x.mean > w.mean).length + 1)) / all.length));
      return `<li><button class="fwin" data-go="${d0}" data-goview="${f.len === 1 ? 'day' : f.len >= 30 ? 'month' : 'week'}">
        <span class="fhead"><span><b>${n + 1}</b> ${esc(f.len === 1 ? dayName(d0, { weekday: 'short', day: 'numeric', month: 'short' }) : `${dayName(d0, { weekday: 'short', day: 'numeric', month: 'short' })} to ${dayName(d1, { weekday: 'short', day: 'numeric', month: 'short' })}`)}</span><span class="sc ${tone(r5(w.mean))}">${Math.round(w.mean)}</span></span>
        ${f.len > 1 ? `<span class="fspark" aria-hidden="true">${w.seg.map(x => `<i class="${tone(r5(x))}" style="height:${Math.min(100, Math.max(12, ((x - 25) / 60) * 100)).toFixed(0)}%"></i>`).join('')}</span>` : ''}
        <span class="muted">${f.len > 1 ? 'Start' : 'Best'} ${esc(dayName(d0, { weekday: 'short', day: 'numeric' }))} at ${esc(when)} · ${w.bad ? `${w.bad} strained ${w.bad === 1 ? 'day' : 'days'}` : `weakest day ${Math.round(w.min)}`} · top ${pct}% of ${all.length} ${f.len === 1 ? 'days' : 'stretches'}</span></button></li>`;
    }).join('')}</ol>${close ? '<p class="hint">These are within 2 points of each other: any of them is as good.</p>' : ''}`;
  }
  function viewYear() {
    yload();
    const months = yearMonths(state.date), dates = months.flatMap(monthDays), N = natal(), tz = P().tz;
    const msA = JE.localTime(...ymdParts(dates[0]), 0, tz), msB = JE.localTime(...ymdParts(JE.addDays(dates[dates.length - 1], 1)), 0, tz);
    const turns = []; // Antar and Pratyantar changes, slow-planet sign changes and stations
    for (const lvl of [1, 2]) for (const p of JE.dashaRange(N, msA, msB, lvl)) if (p[1] >= msA) turns.push([p[1], `${LV[lvl]} ${p[0]} begins`]);
    for (const e of JE.eclipses(msA, msB, { lat: P().lat, lon: P().lon })) turns.push([e.peak, eclipseLine(N, e, tz)]);
    for (const e of JE.slowEvents(N, msA, msB)) turns.push([e.ms, e.kind === 'sign' ? `${e.g} enters ${JE.RASHI_NAME[e.sign]}: ${ordn(e.house)} house, ${ordn(e.fromMoon)} from the natal Moon${e.g === 'Saturn' && SATURN[e.fromMoon] ? `; ${SATURN[e.fromMoon].split(' (')[0]}` : ''}` : `${e.g} turns ${e.retro ? 'retrograde' : 'direct'}`]);
    turns.sort((x, y) => x[0] - y[0]);
    state.ymarks = new Set(turns.map(([ms]) => isoDay(ms)));
    const f = state.find, title = `${dayName(dates[0], { month: 'short', year: 'numeric' })} to ${dayName(dates[dates.length - 1], { month: 'short', year: 'numeric' })}`;
    const sel = (id, list, val) => `<select id="${id}">${list.map(([v, l]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    const rows = months.map((ym, i) => `<div class="yrow"><button class="ym" data-go="${ym[0]}-${pad2(ym[1])}-01" data-goview="month" aria-label="Open ${esc(dayName(`${ym[0]}-${pad2(ym[1])}-01`, { month: 'long', year: 'numeric' }))}">${dayName(`${ym[0]}-${pad2(ym[1])}-01`, { month: 'short' })}${i === 0 || ym[1] === 1 ? `<small>${ym[0]}</small>` : ''}</button>
      <div class="ycells">${monthDays(ym).map(d => `<button class="${ycls(d)}" data-yd="${d}" data-go="${d}" data-pop="yday" data-date="${d}" aria-label="${esc(dayName(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}"></button>`).join('')}</div></div>`).join('');
    setTimeout(() => yearScan(dates), 0);
    return `<section class="year stack">
      ${periodNav('Previous 12 months', title, 'Next 12 months', dates[0].slice(0, 7) === today().slice(0, 7), 'From this month')}
      <div class="card finder"><h3 class="h3">Find the best time</h3>
        <div class="frow"><label>For ${sel('f-k', FILTERS.filter(x => x[0] !== 'overall'), f.k)}</label><label>How long ${sel('f-len', FIND_LEN, f.len)}</label><label>Within ${sel('f-in', FIND_IN, f.within)}</label></div>
        <div id="find-out">${findHtml()}</div>
        <p class="hint">Stretches are ranked by their average. Up to a week they have no strained day; longer ones at most one a week${f.k === 'travel' || f.k === 'start' ? '; the first day must suit setting out (55 or better, no Chandrashtama at the best hour)' : ''}. Scores are for ${esc(P().place)}; times are local. Tap a result to open it.</p></div>
      <div class="card"><div class="dhead"><h3 class="h3">The year at a glance</h3><label class="ysel">Show ${sel('y-filter', FILTERS, state.yfilter)}</label></div>
        <label class="chk"><input type="checkbox" id="y-dim" ${state.ydim ? 'checked' : ''}> Only good days (60 and up)</label>
        <p class="hint" id="y-prog"></p>
        <div class="ygrid" role="group" aria-label="${esc(`${fname(state.yfilter)} for each day, ${title}`)}">${rows}</div>
        <p class="legend"><span><i class="sw t-s3"></i>strained</span><span><i class="sw t-n0"></i>neutral</span><span><i class="sw t-f3"></i>favourable</span><span><i class="sw ring"></i>turning point</span><span><i class="sw box"></i>finder's pick</span></p>
        <h4>Turning points</h4><ul class="pts">${turns.map(([ms, txt]) => { const d = isoDay(ms);
          return `<li><button class="dchip ${d < today() ? 'past' : ''}" data-go="${d}">${dayName(d, { day: 'numeric', month: 'short' })}</button> ${esc(txt)}</li>`; }).join('') || '<li>None in these months.</li>'}</ul></div>
    </section>`;
  }
  function yearScan(gridDates) { // the finder's range first, then the grid, nearest days first
    const t = utc(today()), want = [...new Set([...findDates(), ...gridDates])].sort((a, b) => Math.abs(utc(a) - t) - Math.abs(utc(b) - t));
    const prog = $('#y-prog');
    yfill(want, (d, i, n) => {
      const el = document.querySelector(`[data-yd="${d}"]`);
      if (el) el.className = ycls(d);
      if (prog) prog.textContent = i < n ? `Reading the days: ${i} of ${n}` : '';
      if (i % 25 === 0 && $('#find-out')) $('#find-out').innerHTML = findHtml();
    }, () => { if (prog) prog.textContent = ''; if ($('#find-out')) { $('#find-out').innerHTML = findHtml(); yrepaint(); } });
  }

  // ---- dasha tab: running periods, changes in the chosen range to the minute, drill-down, and the reasons
  function dashaRange() { // the chosen day, the 7 days from it, or its calendar month, in the profile's zone
    const [y, m] = ymdParts(state.date), tz = P().tz, mid = s => JE.localTime(...ymdParts(s), 0, tz);
    if (state.drange === 'day') return [mid(state.date), mid(JE.addDays(state.date, 1))];
    if (state.drange === 'month') return [JE.localTime(y, m, 1, 0, tz), JE.localTime(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1, 0, tz)];
    if (state.drange === 'year') return [JE.localTime(y, m, 1, 0, tz), JE.localTime(y + 1, m, 1, 0, tz)];
    return [mid(state.date), mid(JE.addDays(state.date, 7))];
  }
  const rangeLabel = () => (state.drange === 'day' ? dayName(state.date, { weekday: 'short', day: 'numeric', month: 'short' })
    : state.drange === 'year' ? `12 months from ${dayName(state.date, { month: 'long', year: 'numeric' })}`
    : state.drange === 'month' ? dayName(state.date, { month: 'long', year: 'numeric' }) : range(state.date, JE.addDays(state.date, 6)));
  // ---- the Chart page: one page with the dashas, the chart in any division, the divisional table, Ashtakavarga, eclipses
  const RASHI_SHORT = ['Mes', 'Vrs', 'Mit', 'Kar', 'Sim', 'Kan', 'Tul', 'Vrc', 'Dha', 'Mak', 'Kum', 'Mee'];
  const CHART_SECTIONS = [['c-dasha', 'Dasha'], ['c-chart', 'Chart'], ['c-vargas', 'Divisional'], ['c-av', 'Ashtakavarga'], ['c-yoga', 'Yogas'], ['c-degrees', 'Degrees'], ['c-jaimini', 'Jaimini'], ['c-varsha', 'Varsha'], ['c-altdasha', 'Other dashas'], ['c-match', 'Match'], ['c-ecl', 'Eclipses']];
  function viewChart() {
    const N = natal();
    return `<section class="chartpage">
      <nav class="cnav" aria-label="Sections">${CHART_SECTIONS.map(([id, l]) => `<a class="chip" href="#${id}">${l}</a>`).join('')}</nav>
      <div id="c-dasha" class="dasha stack">${viewDasha()}</div>
      <div class="stack chart-more">${chartCard(N)}${vargaCard(N)}${avCard(N)}${yogaCard(N)}${degreesCard(N)}${jaiminiCard(N)}${varshaCard(N)}${altDashaCard(N)}${matchCard(N)}${eclipseCard(N)}</div></section>`;
  }
  const margins = N => (N._marg = N._marg || { asc: JV.birthMargins(N, JE), moon: JV.birthMargins(N, JE, 'Moon') }); // once per chart
  const fmMin = m => (m === null ? 'over a day' : m < 10 ? `${m.toFixed(1)} min` : m < 120 ? `${Math.round(m)} min` : `${(m / 60).toFixed(m < 600 ? 1 : 0)} h`);
  function chartCard(N) {
    const n = state.cvarga || 1, v = JV.VARGAS.find(x => x[0] === n), signs = JV.vargaChart(N, n), pos = {}, [, early, late] = margins(N).asc.find(x => x[0] === n);
    for (const g of Object.keys(ABBR)) pos[g] = { sign: signs[g], retro: N.points[g].retro };
    return `<div class="card" id="c-chart"><div class="dhead"><h3 class="h3">Birth chart</h3>
        <div class="seg3" role="group" aria-label="Chart style">${[['south', 'South'], ['north', 'North']].map(([s, l]) => `<button data-cstyle="${s}" aria-pressed="${(state.cstyle || 'south') === s}">${l}</button>`).join('')}</div></div>
      <label class="ysel">Division <select id="c-varga">${JV.VARGAS.map(([d, name, use]) => `<option value="${d}" ${d === n ? 'selected' : ''}>D${d} ${name}: ${use}</option>`).join('')}</select></label>
      ${chartView(pos, signs.Lagna, { title: `D${n} ${v[1]}`, sub: v[2] })}
      <p class="hint"><b>Birth-time margin:</b> this chart's ascendant changes sign if the birth was more than ${fmMin(early)} earlier or ${fmMin(late)} later. Read the finer divisions only as far as the birth time is sure.</p>
      <p class="hint">Planets keep their birth retrograde marks. Divisions follow Parashara (BPHS); checked against an independent implementation at every boundary.</p></div>`;
  }
  function vargaCard(N) {
    const rows = JV.vargaTable(N), short = s => `<span title="${JE.RASHI_NAME[s]}">${s + 1}</span>`;
    return `<div class="card" id="c-vargas"><h3 class="h3">All sixteen divisions</h3><p class="hint">Sign numbers (1 Mesha … 12 Meena) of each point in each division. ★ vargottama: the same sign in D1 and D9, a mark of strength.</p>
      <div class="tblwrap"><table class="tbl vtbl"><thead><tr><th></th>${JV.VARGAS.map(([d, name]) => `<th title="${name}">D${d}</th>`).join('')}</tr></thead>
      <tbody>${JV.POINTS.map(g => `<tr><th scope="row">${g === 'Lagna' ? 'Asc' : g}${rows[g].vargottama ? ' ★' : ''}</th>${rows[g].signs.map(s => `<td>${short(s)}</td>`).join('')}</tr>`).join('')}
        ${[['asc', 'Asc margin'], ['moon', 'Moon margin']].map(([k, l]) => `<tr class="marg"><th scope="row">${l}</th>${margins(N)[k].map(([, a, b]) => `<td>−${fmMin(a)}<br>+${fmMin(b)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="hint">Margins: how much earlier (−) or later (+) the birth would have to be for that point to change sign in that division.</p></div>`;
  }
  function avCard(N) {
    const order = Array.from({ length: 12 }, (_, i) => (N.ls + i) % 12), cell = (v, good, weak) => `<td class="${v >= good ? 'av-good' : v <= weak ? 'av-weak' : ''}">${v}</td>`;
    return `<div class="card" id="c-av"><h3 class="h3">Ashtakavarga</h3><p class="hint">Bindus each planet gives each sign, counted from your ascendant (house 1 first). A transit through a sign with more bindus goes better. Totals per BPHS: 48, 49, 39, 54, 56, 52, 39; all signs 337.</p>
      <div class="tblwrap"><table class="tbl vtbl"><thead><tr><th></th>${order.map((s, i) => `<th title="${JE.RASHI_NAME[s]}">${i + 1}<small>${RASHI_SHORT[s]}</small></th>`).join('')}<th>Sum</th></tr></thead>
      <tbody>${Object.keys(N.av.bav).map(g => `<tr><th scope="row">${g}</th>${order.map(s => cell(N.av.bav[g][s], 5, 2)).join('')}<td>${N.av.bav[g].reduce((a, b) => a + b, 0)}</td></tr>`).join('')}
        <tr class="sav"><th scope="row">All (SAV)</th>${order.map(s => cell(N.av.sav[s], 30, 24)).join('')}<td>${N.av.sav.reduce((a, b) => a + b, 0)}</td></tr></tbody></table></div></div>`;
  }
  function yogaCard(N) { // named yogas and doshas of the birth chart; display only
    const all = JV.yogas(N), part = (kind, title) => {
      const on = all.filter(y => y.kind === kind && y.present), off = all.filter(y => y.kind === kind && !y.present);
      return `<h4>${title}</h4>${on.length ? `<ul class="pts">${on.map(y => `<li><b>${esc(y.name)}</b>: ${esc(y.rule)}.${y.notes.length ? ` <span class="note">${esc(cap(y.notes.join('; ')))}.</span>` : ''}</li>`).join('')}</ul>` : '<p class="hint">None.</p>'}
        <p class="hint">Not formed: ${off.map(y => esc(y.name)).join(', ')}.</p>`;
    };
    return `<div class="card" id="c-yoga"><h3 class="h3">Yogas and doshas</h3>${part('yoga', 'Yogas')}${part('dosha', 'Doshas')}
      <p class="hint">Whole-sign houses. Each line gives the rule used; stricter readings and cancellations are notes, not applied. Checked against an independent implementation (docs/JYOTISH.md).</p></div>`;
  }
  function degreesCard(N) { // Gandanta, Pushkara and Mrityu bhaga placements; display only
    const hits = JV.degrees(N).map(x => [x.point, [x.gandanta && 'Gandanta', x.pushkaraNavamsa && 'Pushkara navamsa', x.pushkaraBhaga && 'Pushkara bhaga', x.mrityu && 'Mrityu bhaga'].filter(Boolean)]).filter(([, f]) => f.length);
    return `<div class="card" id="c-degrees"><h3 class="h3">Sensitive degrees</h3>
      ${hits.length ? `<ul class="pts">${hits.map(([g, f]) => `<li><b>${g === 'Lagna' ? 'Lagna' : g}</b> (${JE.RASHI_NAME[N.points[g].sign]} ${(N.points[g].lon % 30).toFixed(1)}°): ${f.join(', ')}.</li>`).join('')}</ul>` : '<p class="hint">No point sits on a sensitive degree.</p>'}
      <p class="hint">Gandanta: within 3°20′ of a water–fire sign junction, a knot read as delicate. Pushkara navamsa and Pushkara bhaga: nourishing parts that strengthen a planet. Mrityu bhaga: within 1° of the planet's weakening degree for its sign (Sun to Saturn). Tables differ between texts (docs/JYOTISH.md).</p></div>`;
  }
  function jaiminiCard(N) { // chara karakas in both schemes and the twelve arudha padas; display only
    const k7 = Object.fromEntries(JV.charaKarakas(N, false).map(k => [k.karaka, k])), cell = k => (k ? `${k.planet} ${k.deg.toFixed(1)}°` : '–');
    const fromL = s => ordn(((s - N.points.Lagna.sign + 12) % 12) + 1);
    return `<div class="card" id="c-jaimini"><h3 class="h3">Jaimini</h3>
      <h4>Chara karakas</h4><div class="tblwrap"><table class="tbl jtbl"><thead><tr><th></th><th>Seven (Jaimini)</th><th>Eight (Parashara)</th></tr></thead><tbody>
        ${JV.charaKarakas(N, true).map(k => `<tr><th scope="row">${k.karaka}</th><td>${cell(k7[k.karaka])}</td><td>${cell(k)}</td></tr>`).join('')}</tbody></table></div>
      <h4>Arudha padas</h4><div class="tblwrap"><table class="tbl jtbl"><thead><tr><th>Pada</th><th>Sign</th><th>House</th></tr></thead><tbody>
        ${JV.arudhas(N).map(a => `<tr><th scope="row">A${a.n} ${a.name}</th><td>${JE.RASHI_NAME[a.sign]}${a.alt === null ? '' : `<br><small>${JE.RASHI_NAME[a.alt]} with ${a.coLord} as lord</small>`}</td><td>${fromL(a.sign)}${a.alt === null ? '' : `<br><small>${fromL(a.alt)}</small>`}</td></tr>`).join('')}</tbody></table></div>
      <p class="hint">Karakas rank the planets by degree within their sign, highest first; in the eight scheme Rahu counts back from the end of its sign. A pada counts from the house to its lord and as far again; if that lands on the house or the 7th from it, the 10th from there is taken. Scorpio and Aquarius have a second lord (Ketu, Rahu); where it gives another pada, both are shown.</p></div>`;
  }
  function altDashaCard(N) { // Yogini and Ashtottari: the running periods and the next ones; display only
    const now = Date.now(), label = x => (x.name === x.lord ? x.lord : `${x.name} (${x.lord})`);
    const part = (sys, title) => {
      const ms = JV.altDasha(N, sys, now + 60 * 365.25 * 864e5), i = ms.findIndex(m => m.start <= now && now < m.end), a = ms[i].antars.find(x => x.start <= now && now < x.end);
      return `<h4>${title}</h4><ul class="pts"><li><b>Now:</b> ${label(ms[i])} until ${longDate(ms[i].end)}; within it ${label(a)} until ${longDate(a.end)}.</li>
        <li><b>Next:</b> ${ms.slice(i + 1, i + 4).map(x => `${label(x)} from ${longDate(x.start)}`).join(', ')}.</li></ul>`;
    };
    return `<div class="card" id="c-altdasha"><h3 class="h3">Other dashas</h3>${part('yogini', 'Yogini (36-year cycle)')}${part('ashtottari', 'Ashtottari (108 years)')}
      <p class="hint">Both run from the natal Moon, with years of 365.25 days as for Vimshottari. BPHS uses Ashtottari when Rahu is in a kendra or trikona from the lagna lord, but not in the lagna. Period starts agree with an independent implementation within 5 days.</p></div>`;
  }
  function varshaCard(N) { // Tajaka year chart, cast for where you live now; display only
    let now = Math.floor((Date.now() - N.birthMs) / (365.256363 * 864e5));
    if (now > 0 && JV.varsha(N, JE, now).ms > Date.now()) now--;
    const age = Math.max(1, state.vage || now), v = JV.varsha(N, JE, age, P().lat, P().lon), pos = {}, by = Number(JE.parts(N.birthMs, P().tz).y);
    for (const g of Object.keys(ABBR)) pos[g] = { sign: v.points[g].sign, retro: v.points[g].retro };
    const lordHouse = ((v.points[v.munthaLord].sign - v.points.Lagna.sign + 12) % 12) + 1;
    return `<div class="card" id="c-varsha"><h3 class="h3">Varshaphala (year chart)</h3>
      <label class="ysel">Year <select id="v-age">${Array.from({ length: Math.max(now, 1) + 10 }, (_, i) => i + 1).map(a => `<option value="${a}" ${a === age ? 'selected' : ''}>${by + a} (age ${a})</option>`).join('')}</select></label>
      <p class="hint">The year starts <b>${esc(fmtDT(v.ms))}</b>, when the Sun returns to its birth position (sidereal).</p>
      ${chartView(pos, v.points.Lagna.sign, { title: `Year ${by + age}`, sub: 'cast for where you live now', tint: new Set([v.muntha]) })}
      <ul class="pts"><li><b>Year lagna:</b> ${JE.RASHI_NAME[v.points.Lagna.sign]}.</li>
        <li><b>Muntha</b> (tinted): ${JE.RASHI_NAME[v.muntha]}, the ${ordn(v.munthaHouse)} house of the year chart. Its lord ${v.munthaLord} is in the ${ordn(lordHouse)}.</li>
        <li><b>Sudarshana chakra:</b> this year wakes the ${ordn((age % 12) + 1)} house from the lagna, the Moon and the Sun: ${['Lagna', 'Moon', 'Sun'].map(g => JE.RASHI_NAME[(N.points[g].sign + age) % 12]).join(', ')}${new Set(['Lagna', 'Moon', 'Sun'].map(g => (N.points[g].sign + age) % 12)).size < 3 ? '; a sign woken twice makes the year stronger for it' : ''}.</li></ul>
      <p class="hint">The Muntha starts in the birth lagna and moves one sign a year. The year lord, chosen from five office-bearers by Tajaka strength, and the Tajaka yogas are not computed. The return time is checked against an independent implementation.</p></div>`;
  }
  function matchCard(N) { // Ashta Koota: your Moon with a partner's nakshatra and pada (kept on this device only)
    const m = store.match || { nak: 0, pada: 1, role: 'boy' }, lon = N.points.Moon.lon, [mn, mp] = JV.moonNakPada(lon), me = [mn, mp, lon % 30], them = [m.nak, m.pada];
    const r = m.role === 'boy' ? JV.ashtaKoota(me, them) : JV.ashtaKoota(them, me), who = m.role === 'boy' ? ['you', 'partner'] : ['partner', 'you'];
    const verdict = r.total < 18 ? 'below the traditional minimum of 18' : r.total < 25 ? 'acceptable' : r.total < 33 ? 'good' : 'excellent';
    const detail = { yoni: `${r.info.boy.animal} (${who[0]}) and ${r.info.girl.animal} (${who[1]})`, gana: `${r.info.boy.gana} and ${r.info.girl.gana}`, nadi: `${r.info.boy.nadi} and ${r.info.girl.nadi}`,
      maitri: `Moon signs ${JE.RASHI_NAME[r.info.boy.sign]} and ${JE.RASHI_NAME[r.info.girl.sign]}`, bhakoot: `Moon signs ${JE.RASHI_NAME[r.info.boy.sign]} and ${JE.RASHI_NAME[r.info.girl.sign]}` };
    const sel = (id, opts, v) => `<select id="${id}">${opts.map(([val, l]) => `<option value="${val}" ${String(val) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    return `<div class="card" id="c-match"><h3 class="h3">Match (Ashta Koota)</h3>
      <p class="hint">Your Moon: ${JE.NAK_NAME[mn]} pada ${mp}. Enter your partner's Moon nakshatra and pada (any Jyotish chart shows them). Saved on this device only.</p>
      <div class="frow"><label>Partner's nakshatra ${sel('m-nak', JE.NAK_NAME.map((n, i) => [i, n]), m.nak)}</label><label>Pada ${sel('m-pada', [1, 2, 3, 4].map(p => [p, p]), m.pada)}</label>
        <label>You are the ${sel('m-role', [['boy', 'groom'], ['girl', 'bride']], m.role)}</label></div>
      <p class="lead"><b>${r.total} of 36</b>: ${verdict}.${r.doshas.length ? ` ${esc(r.doshas.join('; '))}.` : ''}</p>
      <ul class="fbars kbars">${JV.KOOTAS.map(([k, name, max]) => { const f = r.scores[k] / max;
        return `<li><span class="fl">${name}</span><span class="kb"><i class="${f >= 0.75 ? 't-f2' : f <= 0.25 ? 't-s2' : 't-n0'}" style="width:${(100 * f).toFixed(0)}%"></i></span><span class="fv">${r.scores[k]}/${max}</span></li>`; }).join('')}</ul>
      <ul class="pts">${JV.KOOTAS.map(([k, name, max, use]) => `<li><b>${name}</b> (${use}): ${r.scores[k]} of ${max}${detail[k] ? `; ${esc(detail[k])}` : ''}.</li>`).join('')}</ul>
      <p class="hint">North Indian Guna Milan; roles follow the classical groom and bride tables. Some traditions cancel Nadi or Bhakoot dosha (for example when the Moon-sign lords are the same or friends); not applied here. Variants used: Tara by the classical rule, Vashya split at 15° (see docs/JYOTISH.md).</p></div>`;
  }
  function eclipseLine(N, e, tz) { // when, where in the sky, whether it is seen here, and natal points it falls on
    const sign = Math.floor(e.lon / 30), near = Object.keys(ABBR).concat('Lagna').filter(g => Math.abs((((e.lon - N.points[g].lon) % 360) + 540) % 360 - 180) <= 3);
    const seen = !e.local ? 'not seen here' : `seen here${e.local.kind !== e.kind ? ` as ${e.local.kind}` : ''}${e.local.obscuration ? ` (${Math.round(e.local.obscuration * 100)}% covered)` : ''}`;
    return `${cap(e.kind)} ${e.body} eclipse in ${JE.RASHI_NAME[sign]} ${(e.lon % 30).toFixed(0)}°, ${seen}${near.length ? `; on your natal ${near.map(g => (g === 'Lagna' ? 'ascendant' : g)).join(', ')}` : ''}`;
  }
  function eclipseCard(N) { // the searches are slow-ish: once per day and place
    const now = Date.now(), tz = P().tz, key = `${today()}|${P().lat}|${P().lon}`;
    if (!state.ecl || state.ecl.key !== key) state.ecl = { key, list: JE.eclipses(now, now + 2 * 365.25 * 86400000, { lat: P().lat, lon: P().lon }) };
    const list = state.ecl.list;
    return `<div class="card" id="c-ecl"><h3 class="h3">Eclipses, next two years</h3><p class="hint">Traditionally a time to pause new starts. One within 3° of a natal point marks that area of life. Visibility is for ${esc(P().place)}.</p>
      <ul class="pts">${list.map(e => `<li><b>${esc(new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: tz }).format(e.peak))}</b> ${esc(eclipseLine(N, e, tz))}.</li>`).join('')}</ul></div>`;
  }
  function viewDasha() {
    const N = natal(), tz = P().tz, isToday = state.date === today(), now = Date.now();
    const at = isToday ? now : JE.localTime(...ymdParts(state.date), 12, tz), chain = JE.dashaChain(N, at, 5);
    let sel = null;
    if (state.dsel) { const [lvl, start] = state.dsel, c = JE.dashaChain(N, start + 1, lvl + 1); if (c[lvl] && c[lvl][1] === start) sel = { lvl, p: c[lvl], chain: c }; }
    if (!sel) sel = { lvl: 2, p: chain[2], chain: chain.slice(0, 3) };
    const key = (lvl, p) => `${lvl}|${p[1]}`, isSel = (lvl, p) => sel.lvl === lvl && sel.p[1] === p[1];
    // precision: how far boundaries move per minute of birth time and per arcsecond of ayanamsha, and what each level needs
    const shift = Math.abs(N.dashaShiftPerMin), shiftH = shift / 3600000, arcH = (JE.DASHA_YEARS[N.mahas[0][0]] * 365.25 * 24) / 48000;
    const need = p => { const s = ((p[2] - p[1]) / shift) * 60; return s >= 90 ? `${Math.round(s / 60)} minutes` : `${Math.max(1, Math.round(s))} seconds`; };
    // the chain running at this moment
    const running = chain.map((p, i) => {
      const f = Math.min(1, Math.max(0, (at - p[1]) / (p[2] - p[1])));
      return `<li><button class="drow ${isSel(i, p) ? 'on' : ''}" data-dsel="${key(i, p)}">${deity(p[0], 26)}<span class="who"><span class="lv">${LV[i]}</span><b>${p[0]}</b><span class="muted">${esc(fmtWhen(p[1], i))} to ${esc(fmtWhen(p[2], i))}</span></span>
        <span class="left"><span class="prog"><i class="${natTone(p[0])}" style="width:${(f * 100).toFixed(1)}%"></i></span><span class="muted">${isToday ? `ends in ${spanText(p[2] - now)}` : spanText(p[2] - p[1])}</span></span></button></li>`;
    }).join('');
    // every change in the chosen range, at Pratyantar, Sookshma and Prana, grouped by instant
    const [a, b] = dashaRange(), byTime = new Map();
    for (let lvl = 0; lvl < (state.drange === 'year' ? 3 : 5); lvl++) for (const p of JE.dashaRange(N, a, b, lvl)) if (p[1] >= a && p[1] < b) { // a year at Prana would be ~1000 rows
      if (!byTime.has(p[1])) byTime.set(p[1], []);
      byTime.get(p[1]).push([lvl, p]);
    }
    const changes = [...byTime.entries()].sort((x, y) => x[0] - y[0]).map(([t, list]) => `<li class="${isToday && t <= now && now < (list[list.length - 1][1][2]) ? 'cur' : ''}"><time>${esc(fmtDT(t))}</time>
      <span>${list.map(([lvl, p]) => `<button class="lk" data-dsel="${key(lvl, p)}">${LV[lvl]} ${p[0]}</button>`).join(' · ')}</span></li>`).join('');
    // drill-down: the selected period's children as a proportional band, then as a list
    const kids = sel.lvl < 4 ? JE.dashaRange(N, sel.p[1], sel.p[2], sel.lvl + 1) : [], len = sel.p[2] - sel.p[1];
    const nowPct = at >= sel.p[1] && at < sel.p[2] ? (100 * (at - sel.p[1])) / len : null;
    const band = kids.map(q => { const w = (100 * (q[2] - q[1])) / len;
      return `<button class="dseg ${natTone(q[0])} ${q[1] <= at && at < q[2] ? 'cur' : ''}" style="flex:${w.toFixed(4)} 1 0" data-dsel="${key(sel.lvl + 1, q)}" aria-label="${esc(`${LV[sel.lvl + 1]} ${q[0]}, ${fmtWhen(q[1], sel.lvl + 1)} to ${fmtWhen(q[2], sel.lvl + 1)}`)}">${w > 7 ? ABBR[q[0]] : ''}</button>`; }).join('');
    const kidList = kids.map(q => `<li class="${q[1] <= at && at < q[2] ? 'cur' : ''}"><button class="drow slim" data-dsel="${key(sel.lvl + 1, q)}">${deity(q[0], 20)}<span class="who"><b>${q[0]}</b><span class="muted">${esc(fmtWhen(q[1], sel.lvl + 1))} to ${esc(fmtWhen(q[2], sel.lvl + 1))}</span></span>
      <span class="muted">${isToday && q[1] <= now && now < q[2] ? `ends in ${spanText(q[2] - now)}` : spanText(q[2] - q[1])}</span></button></li>`).join('');
    const crumbs = sel.chain.map((p, i) => `<button class="lk ${i === sel.lvl ? 'on' : ''}" data-dsel="${key(i, p)}">${LV[i]} ${p[0]}</button>`).join(' › ');
    const segs = [['day', 'Day'], ['week', '7 days'], ['month', 'Month'], ['year', 'Year']];
    return `
      <div class="card"><h3 class="h3">${isToday ? 'Running now' : `On ${esc(dayName(state.date, { day: 'numeric', month: 'short', year: 'numeric' }))} at noon`}</h3><p class="hint">Vimshottari, five levels. Tap a period for its reasons.</p><ol class="dchain">${running}</ol>
        <p class="hint">Precision: times are exact for this birth time with Lahiri (Swiss Ephemeris) and 365.25-day years; software set to another year length or Lahiri variant gives different times (each arcsecond of ayanamsha moves every period about ${arcH.toFixed(1)} hours). Each minute of birth-time error moves every period about ${shiftH.toFixed(0)} hours. To keep a boundary within one period, the birth time must be right to about ${chain.slice(2).map((p, i) => `${need(p)} (${LV[i + 2]})`).join(', ')}.</p></div>
      <div class="card"><div class="dhead"><h3 class="h3">Changes</h3><div class="seg3" role="group" aria-label="Range">${segs.map(([v, l]) => `<button data-drange="${v}" aria-pressed="${state.drange === v}">${l}</button>`).join('')}</div></div>
        <p class="hint">${esc(rangeLabel())}: every period change from Maha to ${state.drange === 'year' ? 'Pratyantar' : 'Prana'}, to the minute (${esc(tz)}).</p>
        ${changes ? `<ol class="chg dchg">${changes}</ol>` : '<p class="hint">No period changes in this range.</p>'}</div>
      <div class="card"><p class="crumbs">${crumbs}</p>
        <h3 class="h3">${LV[sel.lvl]} ${sel.p[0]} <span class="muted">${esc(fmtWhen(sel.p[1], sel.lvl))} to ${esc(fmtWhen(sel.p[2], sel.lvl))}, ${spanText(len)}</span></h3>
        ${kids.length ? `<div class="dband" role="group" aria-label="${LV[sel.lvl + 1]} periods inside">${band}${nowPct !== null ? `<span class="nowline" style="left:${nowPct.toFixed(3)}%"></span>` : ''}</div>
          <p class="hint">Colour is each lord's nature for this chart (green helpful, grey neutral, red harsh), not the outcome of the whole period.</p>
          <ol class="dkids">${kidList}</ol>` : '<p class="hint">Prana is the finest level shown: the next level (Deha) lasts minutes, finer than birth times allow.</p>'}</div>
      ${dashaWhy(N, sel, at)}`;
  }
  function dashaWhy(N, sel, at) {
    const g = sel.p[0], pt = N.points[g], fn = N.func[g], nat = JE.natureOf(N, g), lvl = sel.lvl;
    const houses = [...new Set([...(fn.owns_houses || []), pt.house])], parent = lvl > 0 ? sel.chain[lvl - 1][0] : null;
    const rel = parent && parent !== g ? relation(N, g, parent) : null, pts = lvl <= 2 ? JE.dashaPoints(N, LV_KEY[lvl], g) : null;
    const tr = JE.transitAt(N, { lat: P().lat, lon: P().lon, tz: P().tz }, at).planets[g];
    const goch = g === 'Moon' ? null : plan(state.date).reason.planets.find(x => x.g === g);
    const head = `${cap(NOUN[g][nat >= 0 ? 0 : 1])} runs through ${houses.map(h => JE.AREA_OF_HOUSE[h]).join('; ')}.`;
    const acts = pts ? ACTS.map(a => ({ ...a, v: pts.acts[a.k] })).filter(a => Math.abs(a.v) >= 1).sort((x, y) => y.v - x.v) : [];
    const mode = state.dchart || 'natal', lords = sel.chain.map(p => p[0]);
    const actRows = [...acts.filter(a => a.v > 0).slice(0, 3), ...acts.filter(a => a.v < 0).slice(-2)].map(a => [a.name, a.v]);
    return `<details class="card whybox" ${state.dwhyOpen === false ? '' : 'open'}><summary><h3 class="h3">Why</h3><span class="muted">${LV[lvl]} ${g}: the reasons</span></summary>
      <p class="lead">${esc(head)}</p>
      ${pts ? `<h4>What this period adds to every day's scores (points)</h4>${barRows(CATS.map(c => [c, pts.areas[c]]))}${actRows.length ? barRows(actRows) : ''}
        <p class="hint">Dasha lords weigh less in the daily scores than the Moon and transits, so these are small.</p>`
        : '<p class="hint">Timing only: Sookshma and Prana are not part of the daily scores.</p>'}
      <h4>${g} in the birth chart</h4><ul class="pts">
        <li>${JE.RASHI_NAME[pt.sign]} ${pt.deg.toFixed(1)}°, ${JE.NAK_NAME[pt.nak]}, ${ordn(pt.house)} house; navamsa (D9) ${JE.RASHI_NAME[pt.d9]}${pt.dignity ? `; ${pt.dignity}` : ''}${pt.retro && g !== 'Rahu' && g !== 'Ketu' ? '; retrograde' : ''}${pt.combust ? '; combust' : ''}.</li>
        <li>${fn.owns_houses && fn.owns_houses.length ? `Rules the ${fn.owns_houses.map(ordn).join(' and ')}` : `Rules no sign; acts for ${fn.dispositor}, its sign lord`}. For this lagna it is ${esc(fn.nature || `like its sign lord (${fn.dispositor_nature})`)}.</li>
        ${rel ? `<li>${ordn(rel.h)} from ${parent}, the ${LV[lvl - 1]} lord: ${rel.place}; ${esc(rel.rel)}.</li>` : ''}
        <li>${pts ? `In the daily scores it adds ${pts.amount >= 0 ? '+' : ''}${pts.amount.toFixed(1)} points through houses ${pts.houses.join(', ')} (${LV[lvl]} weight × functional nature).` : 'Not scored.'}</li></ul>
      <h4>${g} ${state.date === today() ? 'now' : 'on this day'}</h4><ul class="pts"><li>${JE.RASHI_NAME[tr.sign]} ${tr.deg.toFixed(1)}°, ${JE.NAK_NAME[tr.nak]}; ${ordn(tr.house)} from the lagna, ${ordn(tr.fromMoon)} from the natal Moon${tr.retro && g !== 'Rahu' && g !== 'Ketu' ? '; retrograde' : ''}.${goch ? ` Gochara ${goch.favourable ? (goch.vedha.length ? `favourable but blocked (vedha by ${goch.vedha.join(', ')})` : 'favourable') : 'unfavourable'}${goch.bav !== null ? `, ${goch.bav} bindus` : ''}.` : ''}</li></ul>
      <div class="dhead"><h4>Chart</h4><div class="seg3" role="group" aria-label="Chart">${[['natal', 'Birth'], ['now', state.date === today() ? 'Now' : 'This day']].map(([v, l]) => `<button data-dchart="${v}" aria-pressed="${mode === v}">${l}</button>`).join('')}</div></div>
      ${southChart(N, lords, g, mode, at)}
      <p class="hint">Highlighted: ${esc(lords.join(', '))} (the running lords), ${g} strongest. Method: Vimshottari from the Moon's nakshatra at birth, 365.25-day years, Lahiri. For births before 2027 the Moon matches Swiss Ephemeris to about 0.9″ on average (4″ at worst), so dates agree with Swiss-based software within about 1–3 hours, about 15 hours at worst: well under a minute of birth time. Reading of a sub-period from its lord's place counted from the parent lord and natural friendship follows BPHS.</p></details>`;
  }

  // ---- frame
  const TABS = [['now', 'Now'], ['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['chart', 'Chart'], ['settings', 'Settings']];
  const unit = () => { const v = state.view === 'chart' ? state.drange : state.view; return v === 'year' ? 'year' : v === 'month' ? 'month' : v === 'week' ? 'week' : 'day'; };
  function render() {
    hidePop();
    const root = $('#app');
    if (!P()) state.view = 'settings';
    else if (!state.date) state.date = today();
    let body;
    try { body = { now: viewNow, day: viewDay, week: viewWeek, month: viewMonth, year: viewYear, chart: viewChart, settings: viewSettings }[state.view](); } catch (e) { body = `<div class="empty"><h2>This day can't be read</h2><p class="muted">${esc(e.message)}</p></div>`; }
    const head = state.view === 'settings' ? `<header class="top"><div class="grow"><h1>${P() ? 'Settings' : 'Welcome'}</h1></div></header>`
      : `<header class="top">
        <button class="iconbtn" data-act="prev" aria-label="Previous ${unit()}">${icon('left')}</button>
        <div class="grow"><h1>${esc(dayName(state.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</h1>
          <button class="place" data-act="settings">${icon('pin')} ${esc(P().place)}</button></div>
        ${state.date === today() ? '' : '<button class="today-btn" data-act="today">Today</button>'}
        <label class="iconbtn datepick" title="Choose a date">${icon('month')}<input type="date" id="pick-date" value="${state.date}" aria-label="Choose a date"></label>
        <button class="iconbtn" data-act="next" aria-label="Next ${unit()}">${icon('right')}</button></header>`;
    root.innerHTML = `${head}
      ${P() ? `<nav class="tabs" aria-label="Views">${TABS.map(([v, l]) => `<button data-view="${v}" ${state.view === v ? 'aria-current="page"' : ''}>${icon(v)}<span>${l}</span></button>`).join('')}</nav>` : ''}
      <main id="view">${body}</main>
      <p class="foot">Favourability is a reading of traditional chart factors for comparing times and areas, not a prediction of events. Your details stay on this device.</p>`;
    if (state.view === 'settings') wireSettings();
    state.intro = false;
  }

  // ---- settings
  const cityLabel = c => `${c[0]}, ${c[1]}`;
  const findCity = s => globalThis.KAALA_CITIES.find(c => cityLabel(c).toLowerCase() === String(s).trim().toLowerCase() || c[0].toLowerCase() === String(s).trim().toLowerCase());
  const TZS = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : [...new Set(globalThis.KAALA_CITIES.map(c => c[4]))];
  const okTz = z => { try { new Intl.DateTimeFormat('en', { timeZone: z }); return !!z; } catch { return false; } };
  const fmtOffset = min => `${min < 0 ? '-' : '+'}${String(Math.floor(Math.abs(min) / 60)).padStart(2, '0')}:${String(Math.abs(min) % 60).padStart(2, '0')}`;
  function offsetAt(date, time, tz) { // the zone's UTC offset at that local date and time (clock changes included)
    const [y, m, d] = ymdParts(date), [hh, mm] = (time || '12:00').split(':').map(Number);
    let ms = JE.localTime(y, m, d, 0, tz) + (hh * 60 + mm) * 60000;
    ms += (JE.offsetMin(JE.localTime(y, m, d, 0, tz), tz) - JE.offsetMin(ms, tz)) * 60000;
    return fmtOffset(JE.offsetMin(ms, tz));
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function saveCopy(withMe) { // a single-file copy of this app, with your details built in or blank for someone else
    const me = withMe ? `globalThis.KAALA_DEFAULTS = ${JSON.stringify(P()).replace(/</g, '\\u003c')};\n` : '';
    const html = SOURCE.replace(/globalThis\.KAALA_DEFAULTS = .*?;\n/, '')
      .replace(/globalThis\.KAALA_STORE = '[^']*';/, `${me}globalThis.KAALA_STORE = 'kaala.${withMe ? 'personal' : 'public'}.v1';`);
    const who = (P().name || 'my').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my';
    download(withMe ? `kaala-${who}.html` : 'kaala.html', html, 'text/html');
  }
  const THEMES = [['', 'Auto', 'auto'], ['light', 'Day', 'day'], ['dark', 'Night', 'moon']];
  function viewSettings() {
    const p = P() || {};
    const bdate = p.birth ? p.birth.slice(0, 10) : '', btime = p.birth ? p.birth.slice(11, 16) : '', boff = p.birth ? p.birth.slice(19) : '';
    const num = (n, name, val, label, hint) => `<div class="field"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" inputmode="decimal" value="${val ?? ''}" ${hint ? `placeholder="${hint}"` : ''}></div>`;
    return `<form class="settings" id="settings-form" novalidate>
      ${P() ? '' : '<div class="welcome"><h2 class="headline">Your day, as a wheel</h2><p class="sub">Enter your birth details once. They stay on this device and are never sent anywhere.</p></div>'}
      <datalist id="cities">${globalThis.KAALA_CITIES.map(c => `<option value="${esc(cityLabel(c))}"></option>`).join('')}</datalist>
      <datalist id="zones">${TZS.map(z => `<option value="${esc(z)}"></option>`).join('')}</datalist>
      <fieldset class="card"><legend>Your birth details</legend>
        <div class="field"><label for="f-name">Name (optional)</label><input id="f-name" name="name" value="${esc(p.name || '')}" autocomplete="off"></div>
        <div class="row2"><div class="field"><label for="f-bd">Date</label><input id="f-bd" name="bdate" type="date" value="${bdate}"></div>
          <div class="field"><label for="f-bt">Time</label><input id="f-bt" name="btime" type="time" value="${btime}"></div></div>
        <div class="field"><label for="f-bp">Place (optional: fills the numbers below)</label><input id="f-bp" name="bplace" list="cities" value="${esc(p.birthPlace || '')}" placeholder="Start typing a city" autocomplete="off"></div>
        <div class="row3">${num(0, 'blat', p.birthLat, 'Latitude', 'e.g. 17.3850')}${num(0, 'blon', p.birthLon, 'Longitude', 'e.g. 78.4867')}
          <div class="field"><label for="f-boff">UTC offset</label><input id="f-boff" name="boff" value="${esc(boff)}" placeholder="+05:30"></div></div>
        <input type="hidden" name="btz" value="${esc(p.birthTz || '')}">
        <p class="hint">North and east are positive, south and west negative. The UTC offset is the clock offset at the moment of birth, for example +05:30 in India.</p>
      </fieldset>
      <fieldset class="card"><legend>Where you are now</legend>
        <div class="field"><label for="f-np">Place</label><input id="f-np" name="place" list="cities" value="${esc(p.place || '')}" placeholder="Start typing a city" autocomplete="off"></div>
        <div class="row3">${num(0, 'lat', p.lat, 'Latitude', 'e.g. 51.5074')}${num(0, 'lon', p.lon, 'Longitude', 'e.g. -0.1278')}
          <div class="field"><label for="f-tz">Time zone</label><input id="f-tz" name="tz" list="zones" value="${esc(p.tz || Intl.DateTimeFormat().resolvedOptions().timeZone)}" autocomplete="off"></div></div>
        <div class="acts" style="justify-content:flex-start"><button type="button" class="btn ghost" data-act="locate">Use my location</button></div>
      </fieldset>
      <fieldset class="card"><legend>Day and night</legend>
        <div class="seg3" role="radiogroup" aria-label="Theme">${THEMES.map(([v, l, ic]) => `<button type="button" role="radio" aria-checked="${(store.theme || '') === v}" data-theme-set="${v}">${icon(ic)}<span>${l}</span></button>`).join('')}</div>
        <p class="hint">Auto follows your device: light by day, dark at night if your device does that.</p>
      </fieldset>
      <fieldset class="card"><legend>Reminders</legend>
        <label class="check"><input type="checkbox" name="notify" ${store.notify ? 'checked' : ''}> Remind me while this page is open: a morning summary and each new time slot</label>
        <div class="field narrow"><label for="f-mt">Morning summary at</label><input id="f-mt" name="morning" type="time" value="${store.morning || '07:00'}"></div>
        <div class="callout"><b>Reminders when this page is closed</b><p>Phones don't let a saved web page pop up on its own. Instead, add the reminders to your phone's calendar, which then alerts you as usual.</p>
          <div class="row2"><div class="field"><label for="f-span">For the next</label><select id="f-span" name="span"><option value="7">7 days</option><option value="30">30 days</option></select></div>
            <div class="field"><span class="lab">Include</span><label class="check"><input type="checkbox" name="incMorning" checked> Morning summary</label><label class="check"><input type="checkbox" name="incChant" checked> Best time to chant</label><label class="check"><input type="checkbox" name="incSlots"> Every time slot</label></div></div>
          <button type="button" class="btn ghost" data-act="ics">Add to my calendar</button></div>
      </fieldset>
      ${P() ? `<fieldset class="card"><legend>Copies of this app</legend><p class="hint">Each copy is one file that works offline, with nothing to install. A blank copy asks each person for their own birth details.</p>
        <div class="acts" style="justify-content:flex-start"><button type="button" class="btn ghost" data-act="copy-mine">Save a copy with my details</button><button type="button" class="btn ghost" data-act="copy-blank">Save a blank copy to share</button></div></fieldset>` : ''}
      <fieldset class="card"><legend>About</legend>
        <p class="hint"><b>Opening it:</b> on Android, Windows, Mac and Linux, open the saved file in Chrome, Edge, Firefox or Safari. iPhone and iPad do not run saved web files, so open it there from a web link (for example a free GitHub Pages site).</p>
        <p class="hint">Favourability is a reading of traditional chart factors for comparing times and areas, not a prediction of events. Positions: astronomy-engine (MIT). Devanagari type: Tiro Devanagari Sanskrit (SIL Open Font License).</p>
      </fieldset>
      <p class="err" id="f-err" role="alert"></p>
      <div class="acts sticky ${P() ? '' : 'solo'}">${P() ? '<button type="button" class="btn ghost" data-act="close">Cancel</button>' : ''}<button class="btn" type="submit">${P() ? 'Save' : 'Show my day'}</button></div>
    </form>`;
  }
  function wireSettings() {
    const f = $('#settings-form');
    if (!f) return;
    const refreshOffset = () => { if (okTz(f.btz.value) && f.bdate.value) f.boff.value = offsetAt(f.bdate.value, f.btime.value, f.btz.value); };
    f.bplace.addEventListener('change', () => { const c = findCity(f.bplace.value); if (c) { f.blat.value = c[2]; f.blon.value = c[3]; f.btz.value = c[4]; refreshOffset(); } });
    f.bdate.addEventListener('change', refreshOffset); f.btime.addEventListener('change', refreshOffset);
    f.place.addEventListener('change', () => { const c = findCity(f.place.value); if (c) { f.lat.value = c[2]; f.lon.value = c[3]; f.tz.value = c[4]; } });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(f));
      const err = msg => { $('#f-err').textContent = msg; };
      const n = x => (String(x).trim() === '' ? NaN : Number(String(x).trim()));
      if (!v.bdate || !v.btime) return err('Add the birth date and time.');
      if (!(Math.abs(n(v.blat)) <= 90)) return err('Birth latitude must be a number from -90 to 90.');
      if (!(Math.abs(n(v.blon)) <= 180)) return err('Birth longitude must be a number from -180 to 180.');
      if (!/^[+-]\d{2}:\d{2}$/.test(v.boff.trim())) return err('Write the UTC offset at birth like +05:30 or -04:00.');
      if (!(Math.abs(n(v.lat)) <= 90 && Math.abs(n(v.lon)) <= 180)) return err('Add where you are now: choose a city, use your location, or type the latitude and longitude.');
      if (!okTz(v.tz)) return err('Choose a time zone from the list, for example Europe/Dublin.');
      store.profile = { name: v.name.trim(), birth: `${v.bdate}T${v.btime}:00${v.boff.trim()}`, birthPlace: v.bplace, birthLat: n(v.blat), birthLon: n(v.blon), birthTz: v.btz,
        place: v.place || 'My location', lat: n(v.lat), lon: n(v.lon), tz: v.tz };
      store.notify = !!v.notify; store.morning = v.morning || '07:00';
      save(); state.natal = null; state.dsel = null; state.cache.clear(); state.date = today(); state.sel = null; state.view = 'now'; state.intro = true;
      if (store.notify && 'Notification' in globalThis && Notification.permission === 'default') { try { Notification.requestPermission().then(schedule); } catch { /* not offered here */ } }
      render(); scrollTo(0, 0); schedule(); toast('Saved');
    });
  }
  function setTheme(v) {
    store.theme = v; save();
    if (v) document.documentElement.dataset.theme = v; else delete document.documentElement.dataset.theme;
    document.querySelectorAll('[data-theme-set]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.themeSet === v)));
  }

  // ---- reminders in the phone's own calendar (an .ics file it imports; it alerts even when this page is closed)
  const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const icsTime = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  function icsFold(line) {
    const enc = new TextEncoder();
    let out = '', len = 0;
    for (const ch of line) { const b = enc.encode(ch).length; if (len + b > 74) { out += '\r\n '; len = 1; } out += ch; len += b; }
    return out;
  }
  const vevent = (uid, start, end, summary, desc) => ['BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${icsTime(Date.now())}`, `DTSTART:${icsTime(start)}`, `DTEND:${icsTime(end)}`,
    `SUMMARY:${icsText(summary)}`, `DESCRIPTION:${icsText(desc)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(summary)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  function addToCalendar() {
    const f = $('#settings-form'), span = Number(f.span.value), inc = { morning: f.incMorning.checked, chant: f.incChant.checked, slots: f.incSlots.checked };
    if (!inc.morning && !inc.chant && !inc.slots) return toast('Choose at least one kind of reminder.');
    const t = today(), [mh, mm] = (store.morning || '07:00').split(':').map(Number);
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kaala//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Kaala'];
    let count = 0;
    for (let i = 0; i < span; i++) {
      const d = JE.addDays(t, i);
      let pl;
      try { pl = plan(d); } catch { continue; }
      const [y, m, dd] = ymdParts(d);
      if (inc.morning) {
        const at = JE.localTime(y, m, dd, 0, P().tz) + (mh * 60 + mm) * 60000;
        const desc = [`Best for ${pl.tops.map(c => c.toLowerCase()).join(' and ')}. ${pl.care}.`,
          `Best window for ${pl.best.toLowerCase()}: ${pl.bestSlot}. Go easy on ${pl.worst.toLowerCase()} around ${pl.worstSlot}.`,
          ...pl.mantras.map(x => `Chant ${DEITY[x.planet][0]}: ${x.deva} (${x.text}), 108 times${x.label ? `, best ${x.label}` : ''}.`)].join('\n');
        lines.push(...vevent(`${d}-morning@kaala`, at, at + 15 * 60000, `☀ ${pl.headline}`, desc)); count++;
      }
      if (inc.chant) for (const x of pl.mantras) if (x.window) {
        lines.push(...vevent(`${d}-chant-${x.planet}@kaala`, x.window[0], x.window[1], `ॐ Chant ${DEITY[x.planet][0]}, 108 times`, `${x.deva}\n${x.text}\n${why(x)}.`)); count++;
      }
      if (inc.slots) for (const s of pl.slots) if (s.start >= pl.lo && s.start < pl.hi) {
        lines.push(...vevent(`${d}-${s.start}@kaala`, s.start, s.end, `${s.theme}: ${s.hint}`, `${s.traits.join(', ')}.\n${CATS.map(c => `${c} ${s.scores[c]}`).join(', ')}`)); count++;
      }
    }
    lines.push('END:VCALENDAR');
    download(`kaala-${t}.ics`, lines.map(icsFold).join('\r\n') + '\r\n', 'text/calendar');
    toast(`${count} reminders saved. Open the file to add them to your calendar.`, 5000);
  }

  // ---- japa mode: full screen; tap anywhere, a key, a clicker or the earphone button counts
  const FULL_COUNT = { Sun: 7000, Moon: 11000, Mars: 10000, Mercury: 9000, Jupiter: 19000, Venus: 16000, Saturn: 23000, Rahu: 18000, Ketu: 17000 };
  const canVibrate = typeof navigator.vibrate === 'function';
  const J = { el: null, key: '', m: null, target: 108, last: 0, wake: null, audio: null, ctx: null, opts: false };
  store.japaPrefs = store.japaPrefs || { buzz: true, sound: true, ear: false };
  store.japaTarget = store.japaTarget || {};
  const buzz = p => { if (canVibrate) try { navigator.vibrate(p); } catch { /* ignored */ } };
  function beep(freq, peak, secs, at = 0) {
    const c = J.ctx;
    if (!c) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + secs + 0.05);
  }
  const bell = () => { for (const at of [0, 1.1]) for (const [f, p, s] of [[528, 0.5, 3], [528 * 2.76, 0.16, 1.5], [528 * 5.4, 0.07, 0.8]]) beep(f, p, s, at); };
  function audioOn() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback'; // ring/silent switch must not mute the bell
      J.ctx = J.ctx || new (globalThis.AudioContext || globalThis.webkitAudioContext)();
      J.ctx.resume();
    } catch { J.ctx = null; }
  }
  async function wakeOn() { try { if (J.el && navigator.wakeLock) J.wake = await navigator.wakeLock.request('screen'); } catch { /* not allowed here */ } }
  function silentWav() { // one second of silence, so the page owns the media buttons
    const n = 8000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, s) => [...s].forEach((ch, i) => { b[o + i] = ch.charCodeAt(0); });
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  }
  const MEDIA = ['play', 'pause', 'nexttrack', 'previoustrack'];
  function earOn() {
    if (!('mediaSession' in navigator)) { toast('This browser cannot use headset buttons. Tap the screen instead.'); return; }
    if (!J.audio) { J.audio = new Audio(silentWav()); J.audio.loop = true; }
    J.audio.play().catch(() => toast('Tap once on the screen, then the earphone button will count.'));
    for (const a of MEDIA) try { navigator.mediaSession.setActionHandler(a, () => { countJapa(); J.audio.play().catch(() => {}); }); } catch { /* unsupported action */ }
    mediaMeta();
  }
  function earOff() {
    if (J.audio) J.audio.pause();
    if ('mediaSession' in navigator) for (const a of MEDIA) try { navigator.mediaSession.setActionHandler(a, null); } catch { /* unsupported action */ }
  }
  function mediaMeta() {
    if (!store.japaPrefs.ear || !('mediaSession' in navigator) || !globalThis.MediaMetadata || !J.m) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: `${store.japa[J.key] || 0} of ${J.target}`, artist: J.m.text, album: 'Kaala' });
  }
  function openJapa(key) {
    const [date, planet] = key.split('|');
    const m = plan(date).mantras.find(x => x.planet === planet) || { planet, deva: JE.MANTRA[planet][0], text: JE.MANTRA[planet][1], count: 108 };
    const target = store.japaTarget[key] || m.count;
    Object.assign(J, { key, m, target, round: [27, 54, 108, 1008].includes(target) ? target : m.count, opts: false, last: 0 });
    hidePop();
    J.el = document.createElement('div');
    J.el.className = 'japa-mode'; J.el.tabIndex = -1;
    J.el.setAttribute('role', 'dialog'); J.el.setAttribute('aria-modal', 'true'); J.el.setAttribute('aria-label', `Chant ${m.text}`);
    document.body.appendChild(J.el); document.body.classList.add('japa-open');
    audioOn(); wakeOn();
    if (store.japaPrefs.ear) earOn();
    drawJapa(); J.el.focus();
  }
  function closeJapa() {
    if (!J.el) return;
    earOff();
    try { J.wake && J.wake.release(); } catch { /* already released */ }
    J.wake = null; J.el.remove(); J.el = null; document.body.classList.remove('japa-open');
    render();
  }
  function drawJapa() {
    const n = store.japa[J.key] || 0, done = n >= J.target, m = J.m, R = 118, len = 2 * Math.PI * R;
    const quarters = [1, 2, 3].map(q => { const a = (q / 4) * 2 * Math.PI; return `<line class="q" x1="${130 + (R - 9) * Math.cos(a)}" y1="${130 + (R - 9) * Math.sin(a)}" x2="${130 + (R + 9) * Math.cos(a)}" y2="${130 + (R + 9) * Math.sin(a)}"/>`; }).join('');
    J.el.innerHTML = `<div class="jm-top"><button class="jm-btn" data-j="close" aria-label="Close">×</button><span class="jm-spacer"></span>
        <button class="jm-btn" data-j="undo" aria-label="Take one count back" ${n ? '' : 'disabled'}>−1</button>
        <button class="jm-btn" data-j="opts" aria-label="Options" aria-expanded="${J.opts}">${icon('settings')}</button></div>
      ${J.opts ? `<div class="jm-opts">
        <div class="jm-targets" role="group" aria-label="Count to">${[27, 54, 108, 1008].map(t => `<button data-j="target" data-t="${t}" class="${t === J.target ? 'on' : ''}" aria-pressed="${t === J.target}">${t}</button>`).join('')}</div>
        <label><input type="checkbox" data-j="buzz" ${store.japaPrefs.buzz && canVibrate ? 'checked' : ''} ${canVibrate ? '' : 'disabled'}> Short vibration on every count${canVibrate ? '' : ' (this phone’s browser cannot vibrate)'}</label>
        <label><input type="checkbox" data-j="sound" ${store.japaPrefs.sound ? 'checked' : ''}> Bell when the count is complete</label>
        <label><input type="checkbox" data-j="ear" ${store.japaPrefs.ear ? 'checked' : ''}> Count with the earphone or headset button</label>
        <p class="jm-note">Every 27 you get a double pulse; at the end a long vibration${canVibrate ? '' : ' (where supported)'} and a bell. Traditional full count for this mantra: ${FULL_COUNT[m.planet].toLocaleString('en-GB')}.</p></div>` : ''}
      <div class="jm-who">${deity(m.planet, 64)}<p class="dname">${deityName(m.planet)}</p><p class="jm-sym">Shown by ${DEITY[m.planet][2]}. ${why(m)}.</p></div>
      <div class="jm-mantra"><p class="deva" lang="sa">${m.deva}</p><p class="tr">${esc(m.text)}</p></div>
      <div class="jm-ring ${done ? 'done' : ''}"><svg viewBox="0 0 260 260" aria-hidden="true"><circle class="bg" cx="130" cy="130" r="${R}"/>
        <circle class="fg" cx="130" cy="130" r="${R}" stroke-dasharray="${len.toFixed(1)}" stroke-dashoffset="${(len * (1 - Math.min(1, n / J.target))).toFixed(1)}"/>${quarters}</svg>
        <div class="jm-count" aria-live="polite"><b>${n}</b><span>${done ? 'complete' : `of ${J.target}`}</span></div></div>
      ${done ? `<div class="jm-acts"><button class="btn" data-j="more">Another ${J.round}</button><button class="btn ghost" data-j="close">Close</button></div>`
        : `<p class="jm-hint">Tap anywhere to count${store.japaPrefs.ear ? ', or press the earphone button' : ''}</p>`}`;
  }
  function countJapa() {
    if (!J.el) return;
    const n = store.japa[J.key] || 0, now = performance.now();
    if (n >= J.target || now - J.last < 140) return; // ignore an accidental double tap
    J.last = now; store.japa[J.key] = n + 1; save();
    const v = n + 1;
    if (v >= J.target) { buzz([500, 200, 500, 200, 500]); if (store.japaPrefs.sound) bell(); }
    else if (v % 27 === 0) { buzz([70, 90, 70]); if (store.japaPrefs.sound) beep(660, 0.12, 0.4); }
    else if (store.japaPrefs.buzz) buzz(14);
    drawJapa(); mediaMeta();
  }
  function japaControl(el) {
    const j = el.dataset.j;
    if (j === 'close') return closeJapa();
    if (j === 'undo') { store.japa[J.key] = Math.max(0, (store.japa[J.key] || 0) - 1); save(); }
    if (j === 'opts') J.opts = !J.opts;
    if (j === 'target') { J.target = J.round = Number(el.dataset.t); store.japaTarget[J.key] = J.target; save(); }
    if (j === 'more') { J.target += J.round; store.japaTarget[J.key] = J.target; save(); }
    if (j === 'buzz' || j === 'sound' || j === 'ear') {
      store.japaPrefs[j] = el.checked; save();
      if (j === 'ear') { if (el.checked) earOn(); else earOff(); }
    }
    drawJapa(); mediaMeta();
  }

  // ---- pop-ups while the page is open
  let timer = null;
  function upcoming() {
    const t = today(), out = [], [mh, mm] = (store.morning || '07:00').split(':').map(Number);
    for (const d of [t, JE.addDays(t, 1)]) {
      let pl;
      try { pl = plan(d); } catch { continue; }
      const [y, m, dd] = ymdParts(d), morning = JE.localTime(y, m, dd, 0, P().tz) + (mh * 60 + mm) * 60000;
      let body = `${pl.headline}. Best for ${pl.tops.map(c => c.toLowerCase()).join(' and ')}. ${pl.care}.`;
      if (pl.mantras[0]) body += ` Chant ${pl.mantras[0].text} ${pl.mantras[0].count} times.`;
      if (weekday(d) === 1) body += ' A new week: open the Week view.';
      if (dd === 1) body += ' A new month: open the Month view.';
      out.push({ at: morning, title: dayName(d, { weekday: 'long', day: 'numeric', month: 'long' }), body, tag: `m${d}` });
      for (const s of pl.slots) if (s.start >= pl.lo && s.start < pl.hi) out.push({ at: s.start, title: s.theme, body: slotLine(s), tag: `s${s.start}` });
    }
    return out.sort((a, b) => a.at - b.at);
  }
  function schedule() {
    clearTimeout(timer);
    if (!store.notify || !P()) return;
    const now = Date.now(), e = upcoming().find(x => x.at > now + 500);
    if (e) timer = setTimeout(() => { fire(e); if (state.view !== 'settings' && !J.el) render(); schedule(); }, Math.min(e.at - now, 2147483000));
  }
  function fire(e) {
    if ('Notification' in globalThis && Notification.permission === 'granted') {
      try { const n = new Notification(e.title, { body: e.body, tag: e.tag }); n.onclick = () => focus(); return; } catch { /* phones need a background worker for this; use the banner */ }
    }
    toast(`${e.title}. ${e.body}`, 12000);
    buzz([200, 120, 200]);
    if (J.ctx) beep(660, 0.15, 0.6);
  }
  function toast(msg, ms = 2400) {
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), ms);
  }

  // ---- events
  document.addEventListener('pointerdown', e => {
    if (!J.el || !J.el.contains(e.target)) return;
    if (e.target.closest('.jm-top, .jm-opts, .jm-acts')) return; // controls, not a count
    e.preventDefault(); countJapa();
  });
  document.addEventListener('click', e => {
    const pick = e.target.closest('.datepick input');
    if (pick) { try { pick.showPicker(); } catch { /* the browser opens its own picker */ } return; }
    if (J.el && J.el.contains(e.target)) {
      const c = e.target.closest('[data-j]');
      if (c && c.dataset.j !== 'buzz' && c.dataset.j !== 'sound' && c.dataset.j !== 'ear') japaControl(c);
      return;
    }
    const popEl = e.target.closest('[data-pop]');
    if (!canHover && popEl && popEl.dataset.pop !== 'wheel' && popFor !== popEl) { showPop(popEl); return; } // first tap explains
    if (!e.target.closest('.pop') && !popEl) hidePop();
    const el = e.target.closest('[data-act],[data-view],[data-slot],[data-go],[data-japa-open],[data-japa-reset],[data-theme-set],[data-dsel],[data-drange],[data-dchart],[data-cstyle]');
    if (!el) return;
    const act = el.dataset.act;
    if (el.dataset.dsel) { const [l, s] = el.dataset.dsel.split('|').map(Number); state.dsel = [l, s]; render(); return; }
    if (el.dataset.drange) { state.drange = el.dataset.drange; render(); return; }
    if (el.dataset.dchart) { state.dchart = el.dataset.dchart; render(); return; }
    if (el.dataset.cstyle) { state.cstyle = store.cstyle = el.dataset.cstyle; save(); render(); return; }
    if (el.dataset.themeSet !== undefined) { setTheme(el.dataset.themeSet); return; }
    if (el.dataset.japaOpen) { openJapa(el.dataset.japaOpen); return; }
    if (el.dataset.view) { state.view = el.dataset.view; state.sel = null; render(); return; }
    if (el.dataset.slot !== undefined) { state.sel = Number(el.dataset.slot); render(); return; }
    if (el.dataset.go) { state.date = el.dataset.go; state.view = el.dataset.goview || 'day'; state.sel = null; render(); scrollTo(0, 0); return; }
    if (el.dataset.japaReset) { store.japa[el.dataset.japaReset] = 0; delete store.japaTarget[el.dataset.japaReset]; save(); render(); return; }
    const step = unit() === 'month' || unit() === 'year' ? null : unit() === 'week' ? 7 : 1, months = unit() === 'year' ? 12 : 1;
    if (act === 'prev' || act === 'next' || act === 'today') state.dsel = null; // the drill-down follows the new date
    if (act === 'prev' || act === 'next') {
      if (step) state.date = JE.addDays(state.date, act === 'prev' ? -step : step);
      else { const [y, m] = ymdParts(state.date), d = new Date(Date.UTC(y, m - 1 + (act === 'prev' ? -months : months), 1)); state.date = d.toISOString().slice(0, 10); }
      state.sel = null; render();
    } else if (act === 'today') { state.date = today(); state.sel = null; render(); }
    else if (act === 'settings') { state.view = 'settings'; render(); scrollTo(0, 0); }
    else if (act === 'close') { state.view = 'now'; render(); scrollTo(0, 0); }
    else if (act === 'ics') addToCalendar();
    else if (act === 'copy-mine') saveCopy(true);
    else if (act === 'copy-blank') saveCopy(false);
    else if (act === 'locate') {
      if (!navigator.geolocation) return toast('Location is not available here. Choose a city instead.');
      navigator.geolocation.getCurrentPosition(pos => {
        const f = $('#settings-form');
        f.lat.value = pos.coords.latitude.toFixed(4); f.lon.value = pos.coords.longitude.toFixed(4);
        f.tz.value = Intl.DateTimeFormat().resolvedOptions().timeZone; f.place.value = 'My location';
      }, () => toast('Location was refused. Choose a city instead.'), { timeout: 10000 });
    }
  });
  if (canHover) {
    document.addEventListener('pointerover', e => {
      const el = e.target.closest('[data-pop]');
      if (el && el !== popFor) showPop(el);
      else if (!el && popFor && !e.target.closest('.pop')) hidePop();
    });
  }
  document.addEventListener('focusin', e => { const el = e.target.closest('[data-pop]'); if (el) showPop(el); });
  document.addEventListener('focusout', e => { if (e.target.closest('[data-pop]') && !(e.relatedTarget && e.relatedTarget.closest('.pop'))) hidePop(); });
  document.addEventListener('scroll', () => { if (canHover) hidePop(); }, { passive: true });
  document.addEventListener('change', e => { if (J.el && e.target.closest('[data-j]')) japaControl(e.target.closest('[data-j]')); });
  document.addEventListener('change', e => { // the header's date picker: the same view, for the chosen date
    if (e.target.id !== 'pick-date' || !/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return;
    state.date = e.target.value; state.sel = null; state.dsel = null; render(); scrollTo(0, 0);
  });
  document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('.dasha .whybox')) state.dwhyOpen = e.target.open; }, true); // keep it as left
  document.addEventListener('change', e => { // the year's filter and the finder
    const id = e.target.id;
    if (id === 'c-varga') { state.cvarga = Number(e.target.value); render(); $('#c-chart').scrollIntoView(); return; }
    if (id === 'v-age') { state.vage = Number(e.target.value); $('#c-varsha').outerHTML = varshaCard(natal()); return; }
    if (id === 'm-nak' || id === 'm-pada' || id === 'm-role') {
      const m = store.match || { nak: 0, pada: 1, role: 'boy' };
      if (id === 'm-nak') m.nak = Number(e.target.value); else if (id === 'm-pada') m.pada = Number(e.target.value); else m.role = e.target.value;
      store.match = m; save(); $('#c-match').outerHTML = matchCard(natal()); return;
    }
    if (id === 'y-filter') { state.yfilter = e.target.value; yrepaint(); return; }
    if (id === 'y-dim') { state.ydim = e.target.checked; yrepaint(); return; }
    if (id !== 'f-k' && id !== 'f-len' && id !== 'f-in') return;
    const f = state.find;
    if (id === 'f-k') { f.k = e.target.value; state.yfilter = f.k; } else if (id === 'f-len') f.len = Number(e.target.value); else f.within = Number(e.target.value);
    store.find = f; save(); render();
  });
  const COUNT_KEYS = new Set([' ', 'Enter', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'PageDown', 'PageUp', 'AudioVolumeUp', 'AudioVolumeDown', 'MediaTrackNext', 'MediaPlayPause', 'MediaPlay', 'MediaPause']);
  document.addEventListener('keydown', e => {
    if (J.el) { // a keyboard, Bluetooth clicker or ring that sends keys
      if (e.key === 'Escape') { closeJapa(); return; }
      if (e.target.closest && e.target.closest('.jm-top button, .jm-opts, .jm-acts button')) return;
      if (COUNT_KEYS.has(e.key)) { e.preventDefault(); countJapa(); }
      else if (e.key === 'Backspace' || e.key === 'ArrowLeft') { e.preventDefault(); japaControl({ dataset: { j: 'undo' } }); }
      return;
    }
    if (e.key === 'Escape') hidePop();
    const g = e.target.closest && e.target.closest('[data-slot]');
    if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    if (g && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      const n = plan(state.date).slots.length, k = Number(g.dataset.slot);
      state.sel = (k + (e.key === 'ArrowRight' ? 1 : n - 1)) % n; render(); $(`[data-slot="${state.sel}"]`)?.focus();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (J.el) { wakeOn(); return; } // the screen lock is dropped when the page is hidden
    if (P()) { render(); schedule(); }
  });
  setInterval(() => { // keep "now" current: the Now view whole; on the Chart page only the dasha section, so tables keep their scroll
    if (document.hidden || !P() || J.el || popFor || (document.activeElement && document.activeElement.matches('select'))) return;
    if (state.view === 'now' && state.sel === null) render();
    else if (state.view === 'chart' && $('#c-dasha')) $('#c-dasha').innerHTML = viewDasha();
  }, 60000);
  document.addEventListener('input', e => { // the Now view's slider: move through the day, the dials follow
    if (e.target.id !== 'scrub') return;
    const pl = plan(state.date), v = Number(e.target.value), k = pl.slots.findIndex(s => s.start <= v && v < s.end);
    $('#scrub-at').textContent = JE.hhmm(v, pl.tz);
    if (k < 0 || k === state.sel) return;
    state.sel = k; hidePop();
    const isToday = state.date === today(), now = Date.now(), live = isToday ? curIndex(pl, now) : -1;
    $('.wheel-wrap').innerHTML = wheelInner(pl, k, live, isToday ? now : null);
    $('.now .stack').innerHTML = nowStack(pl, k, live, isToday, now);
  });

  render();
  document.addEventListener('pointerdown', () => audioOn(), { once: true, capture: true }); // sound needs one tap first
  // read the coming months in the background once the page has settled, so the year and the finder open ready
  setTimeout(() => { if (P() && !document.hidden && state.view !== 'year') { yload(); yfill([...new Set([...findDates(), ...yearMonths(today()).flatMap(monthDays)])]); } }, 4000);
  if (P()) schedule();
})();

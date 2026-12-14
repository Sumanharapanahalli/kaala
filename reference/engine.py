"""Personal micro-level Jyotish engine: the exact natal chart, then every transit factor measured against it.

Writes to --out-dir:
  natal.json     D1 + D9 chart, lordships and functional nature, Ashtakavarga, dashas, birth-time sensitivity
  fast.csv       change-point segments of the fast personal factors: Moon vs natal chart, transit lagna,
                 hora lord and Rahu Kalam (columns only), Vimshottari down to prana
  slow.csv       change-point segments per graha (Sun..Ketu) vs natal chart: sign, nakshatra, pada, houses,
                 kakshya, Ashtakavarga, gochara with vedha, dignity, combustion, natal planets joined/aspected
  events.csv     exact moments a transit graha conjoins or opposes a natal point, with the +-ORB window
  positions.csv  fixed-step sidereal positions, for graphs only (not a prediction input)
Boundaries are exact to about a second. Rule tables and their sources: METHOD.md. Run in the container.
"""
import argparse
import csv
import json
from bisect import bisect_right
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import swisseph as swe
from stellium.data.paths import initialize_ephemeris
from stellium.electional.planetary_hours import get_planetary_hours_for_day, get_sunrise_sunset

RASHIS = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya",
          "Tula", "Vrischika", "Dhanu", "Makara", "Kumbha", "Meena"]
RASHI_LORD = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
              "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"]
NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu",
              "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta",
              "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha",
              "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada",
              "Uttara Bhadrapada", "Revati"]
DASHA_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
DASHA_YEARS = {"Ketu": 7, "Venus": 20, "Sun": 6, "Moon": 10, "Mars": 7, "Rahu": 18,
               "Jupiter": 16, "Saturn": 19, "Mercury": 17}
YEAR_DAYS = 365.25
DASHA_LEVELS = ["maha", "antar", "pratyantar", "sookshma", "prana"]
TARAS = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhaka", "Naidhana", "Mitra", "Parama Mitra"]
VARA_LORD = ["Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Sun"]  # Monday..Sunday
RAHU_KALAM_PART = [2, 7, 5, 6, 4, 3, 8]  # eighth of daytime, Monday..Sunday
PLANETS7 = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]
GRAHAS = PLANETS7 + ["Rahu", "Ketu"]
SWE_ID = {"Sun": swe.SUN, "Moon": swe.MOON, "Mars": swe.MARS, "Mercury": swe.MERCURY,
          "Jupiter": swe.JUPITER, "Venus": swe.VENUS, "Saturn": swe.SATURN}
NATURAL_MALEFIC = {"Sun", "Mars", "Saturn", "Rahu", "Ketu"}
EXALT = {"Sun": 0, "Moon": 1, "Mars": 9, "Mercury": 5, "Jupiter": 3, "Venus": 11, "Saturn": 6}
OWN = {"Sun": [4], "Moon": [3], "Mars": [0, 7], "Mercury": [2, 5], "Jupiter": [8, 11],
       "Venus": [1, 6], "Saturn": [9, 10]}
COMBUST = {"Moon": 12, "Mars": 17, "Mercury": 14, "Jupiter": 11, "Venus": 10, "Saturn": 15}
COMBUST_RETRO = {"Mercury": 12, "Venus": 8}
KAKSHYA = ["Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon", "Lagna"]  # 3deg45' each
# Bhinnashtakavarga (BPHS): houses, counted from each contributor, where it gives the planet a bindu.
BAV = {
    "Sun": {"Sun": [1, 2, 4, 7, 8, 9, 10, 11], "Moon": [3, 6, 10, 11], "Mars": [1, 2, 4, 7, 8, 9, 10, 11],
            "Mercury": [3, 5, 6, 9, 10, 11, 12], "Jupiter": [5, 6, 9, 11], "Venus": [6, 7, 12],
            "Saturn": [1, 2, 4, 7, 8, 9, 10, 11], "Lagna": [3, 4, 6, 10, 11, 12]},
    "Moon": {"Sun": [3, 6, 7, 8, 10, 11], "Moon": [1, 3, 6, 7, 10, 11], "Mars": [2, 3, 5, 6, 9, 10, 11],
             "Mercury": [1, 3, 4, 5, 7, 8, 10, 11], "Jupiter": [1, 4, 7, 8, 10, 11, 12],
             "Venus": [3, 4, 5, 7, 9, 10, 11], "Saturn": [3, 5, 6, 11], "Lagna": [3, 6, 10, 11]},
    "Mars": {"Sun": [3, 5, 6, 10, 11], "Moon": [3, 6, 11], "Mars": [1, 2, 4, 7, 8, 10, 11],
             "Mercury": [3, 5, 6, 11], "Jupiter": [6, 10, 11, 12], "Venus": [6, 8, 11, 12],
             "Saturn": [1, 4, 7, 8, 9, 10, 11], "Lagna": [1, 3, 6, 10, 11]},
    "Mercury": {"Sun": [5, 6, 9, 11, 12], "Moon": [2, 4, 6, 8, 10, 11], "Mars": [1, 2, 4, 7, 8, 9, 10, 11],
                "Mercury": [1, 3, 5, 6, 9, 10, 11, 12], "Jupiter": [6, 8, 11, 12],
                "Venus": [1, 2, 3, 4, 5, 8, 9, 11], "Saturn": [1, 2, 4, 7, 8, 9, 10, 11],
                "Lagna": [1, 2, 4, 6, 8, 10, 11]},
    "Jupiter": {"Sun": [1, 2, 3, 4, 7, 8, 9, 10, 11], "Moon": [2, 5, 7, 9, 11], "Mars": [1, 2, 4, 7, 8, 10, 11],
                "Mercury": [1, 2, 4, 5, 6, 9, 10, 11], "Jupiter": [1, 2, 3, 4, 7, 8, 10, 11],
                "Venus": [2, 5, 6, 9, 10, 11], "Saturn": [3, 5, 6, 12], "Lagna": [1, 2, 4, 5, 6, 7, 9, 10, 11]},
    "Venus": {"Sun": [8, 11, 12], "Moon": [1, 2, 3, 4, 5, 8, 9, 11, 12], "Mars": [3, 5, 6, 9, 11, 12],
              "Mercury": [3, 5, 6, 9, 11], "Jupiter": [5, 8, 9, 10, 11], "Venus": [1, 2, 3, 4, 5, 8, 9, 10, 11],
              "Saturn": [3, 4, 5, 8, 9, 10, 11], "Lagna": [1, 2, 3, 4, 5, 8, 9, 11]},
    "Saturn": {"Sun": [1, 2, 4, 7, 8, 10, 11], "Moon": [3, 6, 11], "Mars": [3, 5, 6, 10, 11, 12],
               "Mercury": [6, 8, 9, 10, 11, 12], "Jupiter": [5, 6, 11, 12], "Venus": [6, 11, 12],
               "Saturn": [3, 5, 6, 11], "Lagna": [1, 3, 4, 6, 10, 11]},
}
BAV_TOTALS = {"Sun": 48, "Moon": 49, "Mars": 39, "Mercury": 54, "Jupiter": 56, "Venus": 52, "Saturn": 39}
# Gochara from the natal Moon (Phaladeepika ch. 26): favourable house -> its vedha (obstruction) house.
GOCHARA = {
    "Sun": {3: 9, 6: 12, 10: 4, 11: 5},
    "Moon": {1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8},
    "Mars": {3: 12, 6: 9, 11: 5},
    "Mercury": {2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12},
    "Jupiter": {2: 12, 5: 4, 7: 3, 9: 10, 11: 8},
    "Venus": {1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3},
    "Saturn": {3: 12, 6: 9, 11: 5},
    "Rahu": {3: 12, 6: 9, 11: 5},
    "Ketu": {3: 12, 6: 9, 11: 5},
}
NO_VEDHA = [{"Sun", "Saturn"}, {"Moon", "Mercury"}]
ASPECTS = {"Mars": (4, 7, 8), "Jupiter": (5, 7, 9), "Saturn": (3, 7, 10), "Rahu": (5, 7, 9), "Ketu": (5, 7, 9)}
CHANDRABALA = {1, 3, 6, 7, 10, 11}
ORB = 1.0  # degrees either side of an exact transit-to-natal contact
NAK, PADA, SEC = 360 / 27, 360 / 108, 1 / 86400
SID = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED
NODE = swe.MEAN_NODE


def jd_of(dt):
    u = dt.astimezone(timezone.utc)
    return swe.utc_to_jd(u.year, u.month, u.day, u.hour, u.minute, u.second + u.microsecond / 1e6, swe.GREG_CAL)[1]


def iso(jd, tz):
    y, m, d, h, mi, s = swe.jdut1_to_utc(jd)
    dt = datetime(y, m, d, h, mi, tzinfo=timezone.utc) + timedelta(seconds=round(s))
    return dt.astimezone(tz).isoformat(timespec="seconds")


def pos(jd, g):
    """Sidereal longitude and speed (deg/day) of a graha."""
    if g == "Ketu":
        lon, speed = pos(jd, "Rahu")
        return (lon + 180) % 360, speed
    xx, ret = swe.calc_ut(jd, NODE if g == "Rahu" else SWE_ID[g], SID)
    assert ret & swe.FLG_SWIEPH, "Swiss Ephemeris files not found; refusing the low-precision fallback"
    return xx[0], xx[3]


def asc(jd, lat, lon):
    return swe.houses_ex(jd, lat, lon, b"W", swe.FLG_SIDEREAL)[1][0]


def rashi(lon):
    return int(lon // 30)


def nak(lon):  # multiply first: 360/27 and 360/108 are inexact floats and misplace exact boundaries
    return int(lon * 27 / 360)


def pada(lon):
    return int(lon * 108 / 360) % 4 + 1


def navamsa(lon):
    return int(lon * 108 / 360) % 12


def kakshya(lon):
    return KAKSHYA[int(lon % 30 // 3.75)]


def house(sign, ref):
    return (sign - ref) % 12 + 1


def dignity(g, sign):
    if g not in EXALT:
        return ""
    if sign == EXALT[g]:
        return "exalted"
    if sign == (EXALT[g] + 6) % 12:
        return "debilitated"
    return "own" if sign in OWN[g] else ""


def combust(g, lon, speed, sun_lon):
    if g not in COMBUST:
        return False
    orb = COMBUST_RETRO[g] if speed < 0 and g in COMBUST_RETRO else COMBUST[g]
    return abs((lon - sun_lon + 180) % 360 - 180) <= orb


def functional_nature(lagna_sign):
    """Parashari functional nature from house lordship (rules in METHOD.md)."""
    out = {}
    for g in PLANETS7:
        H = sorted(house(s, lagna_sign) for s in OWN[g])
        kendra, trikona, dusthana = set(H) & {4, 7, 10}, set(H) & {5, 9}, set(H) & {3, 6, 11}
        if 1 in H:
            nature, why = "benefic", "lagna lord"
        elif kendra and trikona:
            nature, why = "yogakaraka", "lord of a kendra and a trikona"
        elif trikona:
            nature, why = "benefic", "trikona lord"
        elif dusthana or (8 in H and g not in ("Sun", "Moon")):
            nature, why = "malefic", "lord of 3/6/8/11"
        elif kendra:
            nature, why = (("benefic", "natural malefic owning a kendra") if g in NATURAL_MALEFIC
                           else ("neutral", "natural benefic owning a kendra"))
        else:
            nature, why = "neutral", "lord of 2/12 only"
        out[g] = {"owns_houses": H, "nature": nature, "reason": why, "maraka": bool(set(H) & {2, 7})}
    return out


def ashtakavarga(signs):
    """BAV per planet by rashi, the contributors behind each bindu, and SAV. `signs`: contributor -> rashi."""
    bav, who = {}, {}
    for p, table in BAV.items():
        row, contrib = [0] * 12, [[] for _ in range(12)]
        for c, houses in table.items():
            for h in houses:
                s = (signs[c] + h - 1) % 12
                row[s] += 1
                contrib[s].append(c)
        assert sum(row) == BAV_TOTALS[p], p
        bav[p], who[p] = row, contrib
    sav = [sum(bav[p][s] for p in bav) for s in range(12)]
    assert sum(sav) == 337
    return bav, who, sav


def mahadashas(moon_lon, birth_jd):
    first = nak(moon_lon) % 9
    start = birth_jd - (moon_lon % NAK) / NAK * DASHA_YEARS[DASHA_ORDER[first]] * YEAR_DAYS
    out = []
    for k in range(10):
        lord = DASHA_ORDER[(first + k) % 9]
        out.append((lord, start, start + DASHA_YEARS[lord] * YEAR_DAYS))
        start = out[-1][2]
    return out


def sub_periods(lord, start, end):
    i, out, span = DASHA_ORDER.index(lord), [], end - start
    for k in range(9):
        sub = DASHA_ORDER[(i + k) % 9]
        out.append((sub, start, start + span * DASHA_YEARS[sub] / 120))
        start = out[-1][2]
    assert abs(out[-1][2] - end) < 1e-6, "sub-periods must tile the parent period"
    return out


def dasha_at(mahas, jd):
    out, periods = [], mahas
    for _ in DASHA_LEVELS:
        p = next(x for x in periods if x[1] <= jd < x[2])
        out.append(p)
        periods = sub_periods(*p)
    return out


def natal_chart(birth_jd, lat, lon, tz):
    raw = {g: pos(birth_jd, g) for g in GRAHAS}
    raw["Lagna"] = (asc(birth_jd, lat, lon), 0.0)
    ls, sun = rashi(raw["Lagna"][0]), raw["Sun"][0]
    points = {}
    for g, (l, sp) in raw.items():
        points[g] = {"longitude": round(l, 4), "rashi": RASHIS[rashi(l)], "degree": round(l % 30, 4),
                     "nakshatra": NAKSHATRAS[nak(l)], "pada": pada(l), "nakshatra_lord": DASHA_ORDER[nak(l) % 9],
                     "navamsa": RASHIS[navamsa(l)], "house": house(rashi(l), ls), "dignity": dignity(g, rashi(l)),
                     "retrograde": sp < 0, "combust": combust(g, l, sp, sun)}
    func = functional_nature(ls)
    for node in ("Rahu", "Ketu"):
        lord = RASHI_LORD[rashi(raw[node][0])]
        func[node] = {"house": points[node]["house"], "dispositor": lord,
                      "dispositor_nature": func[lord]["nature"], "dispositor_house": points[lord]["house"]}
    bav, who, sav = ashtakavarga({g: rashi(raw[g][0]) for g in PLANETS7 + ["Lagna"]})
    mahas = mahadashas(raw["Moon"][0], birth_jd)
    return raw, {
        "points": points,
        "functional_nature": func,
        "ashtakavarga": {"bav_by_rashi": {p: dict(zip(RASHIS, r)) for p, r in bav.items()},
                         "sav_by_rashi": dict(zip(RASHIS, sav))},
        "mahadashas": [{"lord": m[0], "start": iso(m[1], tz)[:10], "end": iso(m[2], tz)[:10]} for m in mahas],
    }, (bav, who, sav, mahas)


def sensitivity(birth_jd, lat, lon, raw, minutes):
    """What changes if the birth time is off by a few minutes."""
    shifts = {}
    for m in minutes:
        jd = birth_jd + m / 1440
        L, M = asc(jd, lat, lon), pos(jd, "Moon")[0]
        shifts[f"{m:+d} min"] = {
            "lagna": f"{RASHIS[rashi(L)]} {L % 30:.2f}", "lagna_navamsa": RASHIS[navamsa(L)],
            "moon": f"{NAKSHATRAS[nak(M)]} pada {pada(M)}",
            "dasha_dates_shift_days": round(-(M - raw["Moon"][0]) / NAK
                                            * DASHA_YEARS[DASHA_ORDER[nak(M) % 9]] * YEAR_DAYS, 2)}
    margins = {}
    for g in GRAHAS + ["Lagna"]:
        l = raw[g][0]
        nxt = asc(birth_jd + 1 / 1440, lat, lon) if g == "Lagna" else pos(birth_jd + 1 / 1440, g)[0]
        per_min = abs((nxt - l + 180) % 360 - 180)
        margins[g] = {name: {"deg_into": round(l % size, 3), "deg_left": round(size - l % size, 3),
                             "birth_minutes_to_change": round(min(l % size, size - l % size) / per_min, 1)}
                      for name, size in (("rashi", 30), ("nakshatra", NAK), ("pada_navamsa", PADA))}
    return {"if_birth_time_differs_by": shifts, "boundary_margins": margins}


def segments(state, t0, t1, step):
    """[(start_jd, state)] where the state changes, each change located to about a second."""
    cur = state(t0)
    out, t = [(t0, cur)], t0
    while t < t1:
        nxt = min(t + step, t1)
        end_state, lo = state(nxt), t
        while end_state != cur:
            a, b = lo, nxt
            while b - a > SEC:
                m = (a + b) / 2
                a, b = (m, b) if state(m) == cur else (a, m)
            cur, lo = state(b), b
            out.append((b, cur))
        t = nxt
    return out


def write_segments(path, segs, t1, tz, prefix):
    rows = []
    for i, (start, st) in enumerate(segs):
        end = segs[i + 1][0] if i + 1 < len(segs) else t1
        rows.append({"row_id": f"{prefix}{i + 1}", "start": iso(start, tz), "end": iso(end, tz), **dict(st)})
    write_csv(path, rows)
    return rows


def write_csv(path, rows):
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def crossing_times(f, t0, t1, step):
    """Times where f (a wrapped angle difference) passes through zero."""
    out, t, a = [], t0, f(t0)
    while t < t1:
        n = min(t + step, t1)
        b = f(n)
        if (a <= 0) != (b <= 0) and abs(a - b) < 90:
            lo, hi = t, n
            while hi - lo > SEC:
                m = (lo + hi) / 2
                lo, hi = (m, hi) if (f(m) <= 0) == (a <= 0) else (lo, m)
            out.append((lo + hi) / 2)
        t, a = n, b
    return out


def orb_edge(f, exact, step, direction):
    """Walk from an exact contact until |f| exceeds ORB, then bisect the edge."""
    t = exact
    for _ in range(2000):
        n = t + direction * step
        if abs(f(n)) > ORB:
            lo, hi = t, n
            while abs(hi - lo) > SEC:
                m = (lo + hi) / 2
                lo, hi = (m, hi) if abs(f(m)) <= ORB else (lo, m)
            return lo
        t = n
    return t


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--birth", required=True, help="ISO datetime with offset, e.g. 1990-06-15T09:30:00+05:30")
    ap.add_argument("--birth-lat", type=float, required=True)
    ap.add_argument("--birth-lon", type=float, required=True)
    ap.add_argument("--birth-place", default="")
    ap.add_argument("--node", choices=["mean", "true"], default="mean")
    ap.add_argument("--start", required=True, help="first local date, YYYY-MM-DD")
    ap.add_argument("--days", type=int, default=1)
    ap.add_argument("--place", required=True)
    ap.add_argument("--lat", type=float, required=True)
    ap.add_argument("--lon", type=float, required=True)
    ap.add_argument("--tz", required=True)
    ap.add_argument("--step-min", type=int, default=15, help="positions.csv sampling step")
    ap.add_argument("--out-dir", required=True)
    a = ap.parse_args()

    global NODE
    initialize_ephemeris()
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    tz, out = ZoneInfo(a.tz), Path(a.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    birth = datetime.fromisoformat(a.birth)
    birth_jd, birth_tz = jd_of(birth), birth.tzinfo

    other = {"mean": swe.TRUE_NODE, "true": swe.MEAN_NODE}[a.node]
    NODE = other
    other_rahu = pos(birth_jd, "Rahu")[0]
    NODE = swe.MEAN_NODE if a.node == "mean" else swe.TRUE_NODE
    raw, natal, (bav, who, sav, mahas) = natal_chart(birth_jd, a.birth_lat, a.birth_lon, birth_tz)
    natal["birth"] = {"datetime": a.birth, "place": a.birth_place, "lat": a.birth_lat, "lon": a.birth_lon}
    natal["conventions"] = {"ayanamsha": "Lahiri", "houses": "whole sign from lagna", "node": a.node,
                            "other_node_rahu": f"{RASHIS[rashi(other_rahu)]} {other_rahu % 30:.2f}",
                            "vimshottari_year_days": YEAR_DAYS}
    natal["sensitivity"] = sensitivity(birth_jd, a.birth_lat, a.birth_lon, raw, (-5, -2, -1, 1, 2, 5))

    nl, nm = rashi(raw["Lagna"][0]), rashi(raw["Moon"][0])
    janma = nak(raw["Moon"][0])
    in_sign = {s: "+".join(g for g in GRAHAS if rashi(raw[g][0]) == s) for s in range(12)}
    in_nak = {n: "+".join(g for g in GRAHAS if nak(raw[g][0]) == n) for n in range(27)}
    func = natal["functional_nature"]

    def aspected(g, s):
        """Natal grahas in the signs a transit graha in sign s aspects (Vedic sign aspects)."""
        return "+".join(x for h in ASPECTS.get(g, (7,)) for x in in_sign[(s + h - 1) % 12].split("+") if x)

    def gochara(g, s, signs):
        hm = house(s, nm)
        if hm not in GOCHARA[g]:
            return "unfavourable", ""
        vh = GOCHARA[g][hm]
        return "favourable", "+".join(x for x in PLANETS7 if x != g and {g, x} not in NO_VEDHA
                                      and house(signs[x], nm) == vh)

    # Location-dependent day structure: horas and Rahu Kalam, a day either side of the range
    first = date.fromisoformat(a.start)
    t0 = jd_of(datetime(first.year, first.month, first.day, tzinfo=tz))
    t1 = jd_of(datetime.combine(first + timedelta(days=a.days), datetime.min.time(), tz))
    horas, rk = [], []
    for i in range(-1, a.days + 1):
        d = first + timedelta(days=i)
        day = datetime(d.year, d.month, d.day)
        hs = get_planetary_hours_for_day(day, a.lat, a.lon)
        assert hs[0].ruler == VARA_LORD[d.weekday()]
        rise, sset = get_sunrise_sunset(day, a.lat, a.lon)
        part = (sset - rise) / 8
        rk.append((rise + (RAHU_KALAM_PART[d.weekday()] - 1) * part, rise + RAHU_KALAM_PART[d.weekday()] * part))
        horas += [(h.start_jd, h.ruler, hs[0].ruler) for h in hs]
    hora_starts = [h[0] for h in horas]

    def fast_state(jd):
        m_lon = pos(jd, "Moon")[0]
        ms, mn = rashi(m_lon), nak(m_lon)
        L = rashi(asc(jd, a.lat, a.lon))
        signs = {g: rashi(pos(jd, g)[0]) for g in PLANETS7}
        h = horas[bisect_right(hora_starts, jd) - 1]
        goch, vedha = gochara("Moon", ms, signs)
        dl = dasha_at(mahas, jd)
        return (("vara_lord", h[2]), ("hora_lord", h[1]), ("hora_lord_nature", func[h[1]]["nature"]),
                ("rahu_kalam", any(s <= jd < e for s, e in rk)),
                ("transit_lagna", RASHIS[L]), ("transit_lagna_house", house(L, nl)),
                ("natal_in_transit_lagna", in_sign[L]),
                ("moon_rashi", RASHIS[ms]), ("moon_nakshatra", NAKSHATRAS[mn]), ("moon_pada", pada(m_lon)),
                ("moon_navamsa", RASHIS[navamsa(m_lon)]),
                ("moon_house_from_lagna", house(ms, nl)), ("moon_house_from_moon", house(ms, nm)),
                ("tara", TARAS[(mn - janma) % 9]), ("chandrabala", house(ms, nm) in CHANDRABALA),
                ("moon_gochara", goch), ("moon_vedha_by", vedha),
                ("moon_kakshya", kakshya(m_lon)), ("moon_kakshya_bindu", kakshya(m_lon) in who["Moon"][ms]),
                ("moon_bav", bav["Moon"][ms]), ("sav", sav[ms]),
                ("natal_in_moon_rashi", in_sign[ms]), ("natal_in_moon_nakshatra", in_nak[mn]),
                ("natal_aspected_by_moon", aspected("Moon", ms)),
                *((lvl, p[0]) for lvl, p in zip(DASHA_LEVELS, dl)))

    def slow_state(g):
        def state(jd):
            lon, speed = pos(jd, g)
            s = rashi(lon)
            signs = {x: rashi(pos(jd, x)[0]) for x in PLANETS7}
            goch, vedha = gochara(g, s, signs)
            has_av = g in BAV
            return (("graha", g), ("rashi", RASHIS[s]), ("nakshatra", NAKSHATRAS[nak(lon)]), ("pada", pada(lon)),
                    ("navamsa", RASHIS[navamsa(lon)]), ("house_from_lagna", house(s, nl)),
                    ("house_from_moon", house(s, nm)), ("gochara", goch), ("vedha_by", vedha),
                    ("kakshya", kakshya(lon) if has_av else ""),
                    ("kakshya_bindu", (kakshya(lon) in who[g][s]) if has_av else ""),
                    ("bav", bav[g][s] if has_av else ""), ("sav", sav[s]),
                    ("dignity", dignity(g, s)), ("retrograde", speed < 0),
                    ("combust", combust(g, lon, speed, pos(jd, "Sun")[0])),
                    ("natal_in_same_rashi", in_sign[s]), ("natal_aspected", aspected(g, s)),
                    ("natal_in_same_nakshatra", in_nak[nak(lon)]))
        return state

    fast = write_segments(out / "fast.csv", segments(fast_state, t0, t1, 1 / 1440), t1, tz, "F")
    slow_rows = []
    for g in GRAHAS:
        if g == "Moon":
            continue
        for i, (start, st) in enumerate(segs := segments(slow_state(g), t0, t1, 1 / 24)):
            end = segs[i + 1][0] if i + 1 < len(segs) else t1
            slow_rows.append({"start": iso(start, tz), "end": iso(end, tz), **dict(st)})
    slow_rows.sort(key=lambda r: (r["start"], GRAHAS.index(r["graha"])))
    for i, r in enumerate(slow_rows):
        slow_rows[i] = {"row_id": f"S{i + 1}", **r}
    write_csv(out / "slow.csv", slow_rows)

    events = []
    for g in GRAHAS:
        if g == "Ketu":
            continue  # transit Ketu contacts are the transit Rahu oppositions/conjunctions below
        step = 1 / 48 if g == "Moon" else 0.25
        for target in GRAHAS + ["Lagna"]:
            if target == "Ketu":
                continue  # contacts to natal Ketu are the opposite contacts to natal Rahu
            for aspect, angle in (("conjunction", 0), ("opposition", 180)):
                goal = (raw[target][0] + angle) % 360
                f = (lambda jd, g=g, goal=goal: (pos(jd, g)[0] - goal + 180) % 360 - 180)
                for exact in crossing_times(f, t0, t1, step):
                    events.append({
                        "exact": iso(exact, tz),
                        "window_start": iso(orb_edge(f, exact, step, -1), tz),
                        "window_end": iso(orb_edge(f, exact, step, 1), tz),
                        "transit": g, "aspect": aspect, "natal_point": target,
                        "natal_point_house": natal["points"][target]["house"],
                        "natal_point_nature": func.get(target, {}).get("nature", ""),
                        "transit_house_from_lagna": house(rashi(pos(exact, g)[0]), nl),
                        "note": "; ".join(n for n in (
                            f"also transit Ketu {'opposite' if angle == 0 else 'conjunct'} natal {target}" if g == "Rahu" else "",
                            "also involves natal Ketu (opposite natal Rahu)" if target == "Rahu" else "") if n)})
    events.sort(key=lambda e: e["exact"])
    for i, e in enumerate(events):
        events[i] = {"event_id": f"E{i + 1}", **e}
    if events:
        write_csv(out / "events.csv", events)

    positions, jd = [], t0
    while jd < t1:
        row = {"time": iso(jd, tz)}
        for g in GRAHAS:
            lon = pos(jd, g)[0]
            row |= {f"{g}_lon": round(lon, 4), f"{g}_rashi": RASHIS[rashi(lon)],
                    f"{g}_nakshatra_pada": f"{NAKSHATRAS[nak(lon)]}-{pada(lon)}", f"{g}_house": house(rashi(lon), nl)}
        L = asc(jd, a.lat, a.lon)
        positions.append(row | {"Lagna_lon": round(L, 4), "Lagna_rashi": RASHIS[rashi(L)]})
        jd += a.step_min / 1440
    write_csv(out / "positions.csv", positions)

    natal["run"] = {"place": a.place, "lat": a.lat, "lon": a.lon, "timezone": a.tz, "start": a.start, "days": a.days,
                    "orb_deg": ORB, "rows": {"fast": len(fast), "slow": len(slow_rows), "events": len(events)}}
    (out / "natal.json").write_text(json.dumps(natal, indent=1, ensure_ascii=False))
    print(json.dumps(natal["run"]))


if __name__ == "__main__":
    main()

"""Turn one engine run into a simple day plan.

For each waking time slot it gives a favourability score (5-95 %) for Work, Money, Personal, Health and
Mind, plus a short comment. It also writes a morning note with the day's mantras, a one-page view
(day.html), the calendar file holding every planned day (out/jyotish.ics), and the evening rating pop-up
(feedback_queue.json).

Scores are a fixed weighted sum of the chart factors in METHOD.md (weights below, version SCORING_VERSION).
They are an index for comparing slots and areas, not probabilities, and are meant to be calibrated against
your ratings. Run in the reference container: python /work/reference/dayplan.py --run-dir <engine.py --out-dir>
"""
import argparse
import csv
import html
import json
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from icalendar import Calendar, Event

SCORING_VERSION = 1
CATS = ["Work", "Money", "Personal", "Health", "Mind"]
RASHIS = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya",
          "Tula", "Vrischika", "Dhanu", "Makara", "Kumbha", "Meena"]
RASHI_LORD = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
              "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"]
# What each natal house speaks for (bhava significations, simplified to five areas)
HOUSE_WEIGHT = {1: {"Health": 1.0, "Mind": 0.4}, 2: {"Money": 1.0, "Personal": 0.4}, 3: {"Work": 0.5, "Mind": 0.3},
                4: {"Personal": 0.8, "Mind": 0.6}, 5: {"Mind": 0.6, "Personal": 0.6, "Money": 0.4},
                6: {"Work": 0.6, "Health": 0.4}, 7: {"Personal": 1.0, "Work": 0.4}, 8: {},
                9: {"Mind": 0.6, "Money": 0.3, "Work": 0.3}, 10: {"Work": 1.0}, 11: {"Money": 1.0, "Personal": 0.3},
                12: {}}
# Strain when the 8th or 12th house is activated
PENALTY = {8: {"Health": -1.0, "Mind": -1.0, "Money": -0.5}, 12: {"Money": -1.0, "Health": -0.5, "Mind": -0.5}}
NATURE = {"yogakaraka": 1.0, "benefic": 0.6, "neutral": 0.0, "malefic": -0.6}
DASHA_WEIGHT = {"maha": 2, "antar": 3, "pratyantar": 2}  # sookshma/prana left out: birth-time sensitive
# Amount per unit of house weight x quality. Day-level factors (dasha, slow planets) set the baseline;
# slot-level ones (rising house, hora, Moon, exact contacts) are weighted up so slots can be told apart.
W_SLOW, W_SLOW_PEN, W_MOON, W_MOON_PEN, W_LAGNA, W_LAGNA_PEN, W_HORA, W_EVENT = 6, 3, 12, 6, 14, 6, 8, 10
HOUSE_THEME = {1: "Self and health", 2: "Money, family, speech", 3: "Calls, writing, errands",
               4: "Home and rest", 5: "Creative work, learning", 6: "Chores, fixing problems",
               7: "Partners and clients", 8: "Research; avoid risks", 9: "Mentors, planning, faith",
               10: "Career spotlight", 11: "Networking and gains", 12: "Quiet solo work, rest"}
SLOW_WEIGHT = {"Saturn": 1.0, "Jupiter": 1.0, "Rahu": 1.0, "Ketu": 1.0, "Sun": 0.6, "Mars": 0.6, "Mercury": 0.6,
               "Venus": 0.6}
GOOD_TARAS, WEAK_TARAS = {"Sampat", "Kshema", "Sadhaka", "Mitra", "Parama Mitra"}, {"Vipat", "Pratyari", "Naidhana"}
WAKING = (7, 23)
MANTRA = {"Sun": "Om Hraam Hreem Hraum Sah Suryaya Namah", "Moon": "Om Shraam Shreem Shraum Sah Chandraya Namah",
          "Mars": "Om Kraam Kreem Kraum Sah Bhaumaya Namah", "Mercury": "Om Braam Breem Braum Sah Budhaya Namah",
          "Jupiter": "Om Graam Greem Graum Sah Gurave Namah", "Venus": "Om Draam Dreem Draum Sah Shukraya Namah",
          "Saturn": "Om Praam Preem Praum Sah Shanaishcharaya Namah",
          "Rahu": "Om Bhraam Bhreem Bhraum Sah Rahave Namah", "Ketu": "Om Sraam Sreem Sraum Sah Ketave Namah"}  # bija
SAY = {"Work": ("push key work and meetings", "keep work to routine"),
       "Money": ("money decisions are fine", "hold off on spending"),
       "Personal": ("good for family and partner time", "avoid touchy conversations"),
       "Health": ("good energy, exercise", "rest, go easy on the body"),
       "Mind": ("clear head: plan, study, decide", "mood may dip, keep it light")}


def t(s):
    return datetime.fromisoformat(s)


def read(path):
    with open(path, newline="") as f:
        return list(csv.DictReader(f))


def names(s):
    return [x for x in s.split("+") if x]


def clamp(x, lo=-1.0, hi=1.0):
    return max(lo, min(hi, x))


class Scorer:
    def __init__(self, natal):
        self.n = natal

    def nature(self, g):
        f = self.n["functional_nature"][g]
        if g in ("Rahu", "Ketu"):
            return 0.5 * NATURE[f["dispositor_nature"]]
        v = 0.3 if 1 in f["owns_houses"] and {6, 8} & set(f["owns_houses"]) else NATURE[f["nature"]]
        dig = self.n["points"][g]["dignity"]
        return v + (0.2 if dig == "exalted" else -0.2 if dig == "debilitated" else 0.0)

    def houses(self, g):
        """Natal houses a planet speaks for: the one it occupies and the ones it owns."""
        if g == "Lagna":
            return [1]
        return [self.n["points"][g]["house"], *self.n["functional_nature"][g].get("owns_houses", [])]

    def row(self, fr, slow, events):
        """Category contributions for one fast.csv row, and the same totals per planet (for mantras)."""
        acc, by = defaultdict(float), defaultdict(float)

        def add(houses, amount, planet, table=HOUSE_WEIGHT):
            for h in houses:
                for c, w in table.get(h, {}).items():
                    acc[c] += amount * w
                    by[planet] += amount * w

        for lvl, wt in DASHA_WEIGHT.items():
            add(self.houses(fr[lvl]), wt * self.nature(fr[lvl]), fr[lvl])
        for g, sr in slow.items():
            q = self.nature(g) + (0.3 if sr["gochara"] == "favourable" and not sr["vedha_by"] else -0.3)
            if sr["bav"]:
                q += 0.2 if int(sr["bav"]) >= 4 else -0.2
            q += (0.2 if sr["kakshya_bindu"] == "True" else 0.0) - (0.3 if sr["combust"] == "True" else 0.0)
            q, k, h = clamp(q), SLOW_WEIGHT[g], int(sr["house_from_lagna"])
            add([h], W_SLOW * k * q, g)
            if q < 0:
                add([h], W_SLOW_PEN * k, g, PENALTY)
            for x in names(sr["natal_in_same_rashi"]):
                add(self.houses(x), 3 * k * (q + self.nature(x)) / 2, g)
            for x in names(sr["natal_aspected"]):
                add(self.houses(x), 2 * k * (q + self.nature(x)) / 2, g)

        cb = fr["chandrabala"] == "True"
        tara = 0.3 if fr["tara"] in GOOD_TARAS else -0.3 if fr["tara"] in WEAK_TARAS else -0.1
        qm = clamp((0.5 if cb else -0.5) + tara + (0.2 if fr["moon_kakshya_bindu"] == "True" else 0.0))
        hm = int(fr["moon_house_from_lagna"])
        add([hm], W_MOON * qm, "Moon")
        add([hm], W_MOON_PEN, "Moon", PENALTY)
        acc["Mind"] += (8 if cb else -8) + 16 * tara
        by["Moon"] += (8 if cb else -8) + 16 * tara
        for x in {*names(fr["natal_in_moon_rashi"]), *names(fr["natal_in_moon_nakshatra"]),
                  *names(fr["natal_aspected_by_moon"])}:
            add(self.houses(x), 3 * (qm + self.nature(x)) / 2, "Moon")

        hora, hl = fr["hora_lord"], int(fr["transit_lagna_house"])
        rising_lord = RASHI_LORD[RASHIS.index(fr["transit_lagna"])]
        ql = clamp(0.5 * self.nature(hora) + 0.5 * self.nature(rising_lord)
                   + 0.2 * sum(self.nature(x) for x in names(fr["natal_in_transit_lagna"])))
        add([hl], W_LAGNA * ql, hora)
        add([hl], W_LAGNA_PEN, hora, PENALTY)
        add(self.n["functional_nature"][hora]["owns_houses"], W_HORA * self.nature(hora), hora)
        rahu = self.n["functional_nature"]["Rahu"]
        if fr["rahu_kalam"] == "True" and NATURE[rahu["dispositor_nature"]] < 0:
            add([rahu["house"]], -4, "Rahu")  # Rahu Kalam counts only if natal Rahu's sign lord is a malefic
        for e in events:
            add(self.houses(e["natal_point"]), W_EVENT * self.nature(e["transit"]), e["transit"])
        return acc, by


def plan(run):
    natal = json.loads((run / "natal.json").read_text())
    tz = ZoneInfo(natal["run"]["timezone"])
    day = date.fromisoformat(natal["run"]["start"])
    fast, slow, events = read(run / "fast.csv"), read(run / "slow.csv"), []
    if (run / "events.csv").exists():
        events = read(run / "events.csv")
    sc = Scorer(natal)

    slots = []  # consecutive fast rows with the same rising sign
    for fr in fast:
        if slots and slots[-1]["rows"][-1]["transit_lagna"] == fr["transit_lagna"]:
            slots[-1]["rows"].append(fr)
        else:
            slots.append({"rows": [fr]})
    lo = datetime(day.year, day.month, day.day, WAKING[0], tzinfo=tz)
    hi = datetime(day.year, day.month, day.day, WAKING[1], tzinfo=tz)
    out, day_by = [], defaultdict(float)
    for s in slots:
        start, end = s["rows"][0]["start"], s["rows"][-1]["end"]
        if not (t(start) < hi and lo < t(end)):
            continue
        tot, total_secs = defaultdict(float), 0.0
        for fr in s["rows"]:
            mid = t(fr["start"]) + (t(fr["end"]) - t(fr["start"])) / 2
            secs = (t(fr["end"]) - t(fr["start"])).total_seconds()
            sl = {r["graha"]: r for r in slow if t(r["start"]) <= mid < t(r["end"])}
            ev = [e for e in events if t(e["window_start"]) <= mid < t(e["window_end"])]
            acc, by = sc.row(fr, sl, ev)
            for c in CATS:
                tot[c] += acc[c] * secs
            for g, v in by.items():
                day_by[g] += v * secs
            total_secs += secs
        scores = {c: int(5 * round(clamp(50 + tot[c] / total_secs, 5, 95) / 5)) for c in CATS}
        out.append({"start": start, "end": end, "label": f"{t(start).astimezone(tz):%H:%M}-{t(end).astimezone(tz):%H:%M}",
                    "scores": scores, "theme": HOUSE_THEME[int(s["rows"][0]["transit_lagna_house"])],
                    "minutes": round((t(end) - t(start)).total_seconds() / 60)})

    weight = {id(s): min(t(s["end"]), hi).timestamp() - max(t(s["start"]), lo).timestamp() for s in out}
    avg = {c: int(5 * round(sum(s["scores"][c] * weight[id(s)] for s in out) / sum(weight.values()) / 5)) for c in CATS}
    for s in out:  # the hint names what stands out in this slot against the day
        delta = {c: s["scores"][c] - avg[c] for c in CATS}
        up = max(CATS, key=lambda c: (delta[c], s["scores"][c]))
        down = min(CATS, key=lambda c: (delta[c], s["scores"][c]))
        s["comment"] = f"{s['theme']}: " + (SAY[up][0] if delta[up] >= 10 else SAY[down][1] if delta[down] <= -10
                                            else "steady, routine tasks")
    best_c, worst_c = max(CATS, key=avg.get), min(CATS, key=avg.get)
    tops = " and ".join(c for c in CATS if avg[c] == avg[best_c])
    lows = " and ".join(c for c in CATS if avg[c] == avg[worst_c])
    best_slot = max(out, key=lambda s: s["scores"][best_c])
    worst_slot = min(out, key=lambda s: s["scores"][worst_c])

    horas = []  # whole hora windows: fast.csv splits a hora wherever any other factor changes
    for f in fast:
        if horas and horas[-1][0] == f["hora_lord"] and horas[-1][2] == f["start"]:
            horas[-1][2] = f["end"]
        else:
            horas.append([f["hora_lord"], f["start"], f["end"]])
    antar = fast[0]["antar"]
    mantras = []
    if natal["functional_nature"].get(antar, {}).get("nature") in ("yogakaraka", "benefic"):
        hora = next((h for h in horas if h[0] == antar and t(h[1]) < hi and lo < t(h[2])), None)
        when = f", best in its hora {t(hora[1]).astimezone(tz):%H:%M}-{t(hora[2]).astimezone(tz):%H:%M}" if hora else ""
        mantras.append(f"{MANTRA[antar]}: 108x to strengthen {antar}, your running period lord{when}")
    weakest = min((g for g in day_by if g != antar), key=day_by.get)
    if day_by[weakest] < 0:
        mantras.append(f"{MANTRA[weakest]}: 108x to ease {weakest}, the day's main strain")
    note = (f"Strongest today: {tops} ({avg[best_c]}%). Weakest: {lows} ({avg[worst_c]}%). "
            f"Best window for {best_c.lower()}: {best_slot['label']}. "
            f"Go easy on {worst_c.lower()} around {worst_slot['label']}.")
    return {"scoring_version": SCORING_VERSION, "date": day.isoformat(), "timezone": natal["run"]["timezone"],
            "place": natal["run"]["place"], "day_average": avg, "note": note, "mantras": mantras, "slots": out,
            "do": [SAY[best_c][0][0].upper() + SAY[best_c][0][1:], SAY[worst_c][1][0].upper() + SAY[worst_c][1][1:]]}


def dot(v):
    return "🟢" if v >= 65 else "🔴" if v <= 40 else "🟡"


def page(p):
    def cell(v):
        tone = "good" if v >= 65 else "weak" if v <= 40 else "mixed"
        return f'<td class="{tone}"><span class="bar" style="width:{v}%"></span><b>{v}%</b></td>'
    rows = "\n".join(f"<tr><th>{s['label']}</th>{''.join(cell(s['scores'][c]) for c in CATS)}"
                     f"<td class=\"c\">{html.escape(s['comment'])}</td></tr>" for s in p["slots"])
    avg = "".join(cell(p["day_average"][c]) for c in CATS)
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Day plan {p['date']}</title>
<style>
:root{{--bg:#fff;--fg:#1d1d1f;--mute:#6b6b70;--good:#2e9e5b;--mixed:#d79b00;--weak:#d1453b;--line:#e4e4e7}}
@media (prefers-color-scheme:dark){{:root{{--bg:#18181b;--fg:#f4f4f5;--mute:#a1a1aa;--line:#3f3f46}}}}
body{{font:15px/1.45 system-ui,sans-serif;background:var(--bg);color:var(--fg);max-width:980px;margin:24px auto;padding:0 16px}}
h1{{font-size:20px;margin:0 0 4px}} .sub{{color:var(--mute);margin:0 0 16px}}
.note{{border-left:4px solid var(--good);padding:8px 12px;margin:0 0 16px}} .note p{{margin:4px 0}}
table{{border-collapse:collapse;width:100%}} th,td{{padding:6px 8px;border-bottom:1px solid var(--line);text-align:left}}
thead th{{font-size:13px;color:var(--mute);font-weight:600}} tbody th{{white-space:nowrap;font-weight:600}}
td{{position:relative;min-width:72px}} td b{{position:relative;font-weight:600}}
.bar{{position:absolute;left:0;top:6px;bottom:6px;border-radius:3px;opacity:.28}}
.good .bar{{background:var(--good)}} .mixed .bar{{background:var(--mixed)}} .weak .bar{{background:var(--weak)}}
td.c{{color:var(--mute);min-width:200px}} tfoot th,tfoot td{{border-top:2px solid var(--line);border-bottom:0}}
.legend{{color:var(--mute);font-size:13px;margin-top:10px}}
</style>
<h1>{date.fromisoformat(p['date']):%A %d %B %Y}</h1>
<p class="sub">Favourability by area and time slot ({html.escape(p['place'])}, {p['timezone']})</p>
<div class="note"><p>{html.escape(p['note'])}</p>
<p><b>Do:</b> {html.escape('; '.join(p['do']))}.</p>
{''.join(f'<p><b>Chant:</b> {html.escape(m)}</p>' for m in p['mantras'])}</div>
<table><thead><tr><th>Time</th>{''.join(f'<th>{c}</th>' for c in CATS)}<th>What it means</th></tr></thead>
<tbody>
{rows}
</tbody><tfoot><tr><th>Day</th>{avg}<td></td></tr></tfoot></table>
<p class="legend">Green 65%+ favourable, amber mixed, red 40% or less: go easy. Scores compare slots and areas; they are not probabilities.</p>
</html>
"""


def write_calendar(out_dir, host_root):
    cal = Calendar()
    cal.add("prodid", "-//jyotish-planner//EN")
    cal.add("version", "2.0")
    cal.add("x-wr-calname", "Jyotish")
    for f in sorted(Path(out_dir).glob("*/dayplan.json")):
        p = json.loads(f.read_text())
        d = date.fromisoformat(p["date"])
        ev = Event()
        ev.add("uid", f"{p['date']}-day@jyotish-planner")
        ev.add("dtstamp", datetime.now().astimezone())
        ev.add("dtstart", d)
        ev.add("dtend", d + timedelta(days=1))
        ev.add("summary", "☀ Day plan: " + " · ".join(f"{c} {p['day_average'][c]}%" for c in CATS))
        table = "\n".join(f"{s['label']}  " + "  ".join(f"{c[:2]} {s['scores'][c]}{dot(s['scores'][c])}" for c in CATS)
                          + f"  {s['comment']}" for s in p["slots"])
        ev.add("description", "\n".join([p["note"], "", "Do: " + "; ".join(p["do"]), "", *[f"Chant: {m}" for m in p["mantras"]],
                                         "", table, "", f"One-page view: file://{host_root}/out/{f.parent.name}/day.html"]))
        cal.add_component(ev)
        for s in p["slots"]:
            ev = Event()
            ev.add("uid", f"{p['date']}-{s['start']}@jyotish-planner")
            ev.add("dtstamp", datetime.now().astimezone())
            ev.add("dtstart", t(s["start"]).astimezone(timezone.utc))
            ev.add("dtend", t(s["end"]).astimezone(timezone.utc))
            ev.add("summary", f"{s['comment']} · " + " ".join(f"{c} {s['scores'][c]}{dot(s['scores'][c])}" for c in CATS))
            cal.add_component(ev)
    data = cal.to_ical()
    assert Calendar.from_ical(data).walk("VEVENT")
    (Path(out_dir) / "jyotish.ics").write_bytes(data)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run-dir", required=True)
    ap.add_argument("--feedback", default="", help="feedback CSV; refuse to re-plan a day that already has ratings")
    ap.add_argument("--host-root", default=".",
                    help="the project folder as the desktop sees it (links in the calendar)")
    a = ap.parse_args()
    run = Path(a.run_dir)
    p = plan(run)
    if a.feedback and Path(a.feedback).exists():
        with open(a.feedback, newline="") as f:
            assert not any(r["event_id"] == f"{p['date']}-day" for r in csv.DictReader(f)), \
                "this day already has ratings; plan into a new run directory instead"
    (run / "dayplan.json").write_text(json.dumps(p, indent=1, ensure_ascii=False))
    (run / "day.html").write_text(page(p))
    rate_at = datetime.fromisoformat(p["date"]).replace(hour=21, tzinfo=ZoneInfo(p["timezone"]))
    labels = [s["label"] for s in p["slots"] if t(s["start"]) < rate_at]  # only slots that have begun
    (run / "feedback_queue.json").write_text(json.dumps([{
        "event_id": f"{p['date']}-day", "title": f"How did {date.fromisoformat(p['date']):%A} go?",
        "text": "Rate each area (5 = great, 1 = bad).", "rate_at_iso": rate_at.isoformat(),
        "questions": [{"label": c, "values": ["5", "4", "3", "2", "1", "n/a"]} for c in CATS]
                     + [{"label": "Best time", "values": labels + ["none"]},
                        {"label": "Worst time", "values": labels + ["none"]}]}], indent=1))
    write_calendar(run.parent, a.host_root)
    print(json.dumps({"date": p["date"], "day_average": p["day_average"], "slots": len(p["slots"])}))


if __name__ == "__main__":
    main()

# Kaala: your day as a wheel

Kaala is a Vedic astrology (Jyotish) day planner in a single HTML file. Open it in any browser on a phone or computer and enter a birth date, time and place. It shows how work, money, personal life, health and mind are likely to go through the day, and when to do things.

Everything is computed on your device. Nothing is installed, nothing is sent anywhere, and it works offline.

**Get it:** download [`dist/kaala.html`](dist/kaala.html) and open it. On an iPhone, open a hosted link instead (see [Sharing](#sharing)).

## What it shows

| Tab | Shows |
|---|---|
| Now | A 24-hour wheel with five rings, one per life area. A slider moves through the day, and the dials, the advice and what's good or best avoided right now all follow it. |
| Day | Dials for the five areas and 18 activities (travel, risks, sport, health care, love, money, talks, study, property, big decisions and more). Tap any dial for what moved it. One timeline gives the rising-sign slots and every exact-minute change. The chants follow, then the full astrological reasoning. |
| Week, Month | A plan for the period: big picture, best days, activities to go for or avoid with dates, turning points, chant focus, and the reasoning. |
| Year | Find the best time for any activity: for example, the best week to travel in the next 6 months, with when to set out. The whole year is coloured by any activity, with the turning points marked. |
| Chart | Everything about the birth chart on one page, with section links at the top:<br>• **Dasha:** Vimshottari periods to five levels (Maha to Prana), to the minute. Tap into any period for its lord's placement, its relation to the parent period and its current transit. It also says how much a birth-time error moves each date.<br>• **The chart in any of the 16 divisions,** in South or North Indian style.<br>• **The full divisional table,** with vargottama marked.<br>• **The Ashtakavarga grid.**<br>• **Yogas and doshas:** Pancha Mahapurusha, Gaja Kesari, Viparita Raja, Kemadruma, Manglik, Kaal Sarp and more, each with the rule used and any cancellations.<br>• **Sensitive degrees:** Gandanta, Pushkara navamsa and bhaga, and Mrityu bhaga.<br>• **Jaimini:** chara karakas in both the seven- and eight-planet schemes, and the twelve arudha padas.<br>• **Varshaphala:** the year chart from the exact sidereal solar return, for any year, with the Muntha and the Sudarshana chakra year.<br>• **Other dashas:** Yogini and Ashtottari, the running periods and the next ones.<br>• **Match (Ashta Koota):** enter a partner's Moon nakshatra and pada to get the 36-point score koota by koota, with doshas.<br>• **The next two years' eclipses:** whether they are seen from where you are, and which natal points they fall on. |
| Settings | Birth details, current place, theme, reminders, calendar export (.ics), and saving a copy with or without your details. |

Chant mode counts the full Navagraha bija mantras by tap, key, clicker or earphone button, with a vibration or bell at the target.

## Method, in one paragraph

- **The chart:** sidereal Lahiri, whole-sign houses, mean node, Vimshottari dashas with 365.25-day years.
- **What moves the scores:** dasha lords; slow transits (gochara with vedha, Ashtakavarga, kakshya, combustion); the Moon (Chandrabala, tara, Chandrashtama); the rising sign and hora; exact contacts; muhurta and Panchanga rules (tithi, karana, yoga, Abhijit).
- **How they are weighed:** functional nature for the chart, through the houses each life area or activity rules.
- **Accuracy:** positions are checked against Swiss Ephemeris; see [docs/ACCURACY.md](docs/ACCURACY.md). Every rule and weight is in [docs/SCORING.md](docs/SCORING.md) and [docs/rules.json](docs/rules.json).

## Please read

Kaala applies traditional rules to help you reflect and plan. It doesn't predict events and isn't medical, legal or financial advice. Dasha dates are only as good as the birth time: one minute of error moves them by days. The app shows this for each chart.

## Sharing

- **The file:** send `dist/kaala.html`. It opens on the set-up form and carries no one's details.
- **A link, needed for iPhones:**
  1. Push this repository to GitHub.
  2. Go to **Settings → Pages**, choose *Deploy from a branch*, then `main` and `/ (root)`.
  3. `index.html` opens the app, so the link is `https://<you>.github.io/<repo>/`.
  4. On the phone: **Share → Add to Home Screen**.
- **Your own copy:** copy `personal.example.json` to `personal.json` (git-ignored), fill it in, and build. You get `dist/kaala-personal.html`, which opens with your chart; don't share it. See [docs/PRIVACY.md](docs/PRIVACY.md).

## Build and test

You need Docker; nothing else is installed.

```
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/work python:3.11-slim python /work/tools/build.py
docker run --rm -v "$PWD":/app -w /app node:20-slim sh /app/test/run_all.sh
```

## For your AI agent

Your personal agent can plan by the same answers you see: Claude, Hermes, Gemini CLI, Codex, or anything that speaks MCP or runs a command. `agent/` serves Kaala's engine as eight tools:
- rank your free slots for a call or a contract;
- find the best week for a trip;
- summarise a day;
- show the running periods.

It runs locally and its answers never state your birth date, time or place. Set-up and privacy notes: [agent/README.md](agent/README.md).

## For contributors and coding agents

Start with [AGENTS.md](AGENTS.md): the commands, the rules that must hold, where to change what, and when a change is done. [llms.txt](llms.txt) indexes the docs. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) maps every file and function.

## Licence

The code is under the MIT License ([LICENSE](LICENSE)). It bundles astronomy-engine (MIT) and the Tiro Devanagari Sanskrit font (SIL OFL 1.1). The test-data tools use AGPL packages, which are not included. Details are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

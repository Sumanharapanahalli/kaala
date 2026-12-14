# Privacy

## In the app

- Everything is computed on the device. The page makes no network requests.
- The profile, theme, chant counts and year cache live in that browser's `localStorage`.
- "Use my location" asks the browser for coordinates, which stay on the device.
- Settings can save a copy of the app "with my details" (opens straight to your chart) or "blank" (safe to send to anyone).

## In this repository

A birth date, time and place identify a person, so they must never enter git history.

- **The shared build:** `dist/kaala.html` carries no one's details. `tools/build.py` asserts this.
- **Your own build:** put your details in `personal.json`, which is git-ignored and has the keys of `personal.example.json`. The build then also writes `dist/kaala-personal.html`, also git-ignored, which opens with your chart. Do not share it.
- **Tests** use only the fictional chart in `test/sample.js`.
- **Guard against slips:** list anything private in `privacy_terms.local.txt`, one term per line and git-ignored. Good candidates are the birth date, birth time, birth coordinates, birthplace, your name and your email. `test/privacy_check.js` (in `run_all.sh`) then fails if any file git would track contains one. It also checks `personal.json`'s birth time and name.
- **Never print personal details** in commit messages, logs, test output or issues.
- **Private analysis,** such as birth-time rectification notes, stays outside the repo or in a git-ignored folder (`rectify/` is ignored).

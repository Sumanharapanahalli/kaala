"""Reference day plans from the Python engine, for checking the JavaScript port.

Run in the reference container (see reference/README.md), repo mounted at /work:
  python /work/reference/ref_dayplans.py /work/test/ref_days.json
The chart is a fictional sample (SAMPLE in docs/TESTING.md); never commit references made from a real person's chart.
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

BIRTH = ["--birth", "1990-06-15T09:30:00+05:30", "--birth-lat", "13.0827", "--birth-lon", "80.2707"]  # fictional sample
CASES = [("2026-12-10", "London", 51.5074, -0.1278, "Europe/London"),
         ("2027-03-28", "London", 51.5074, -0.1278, "Europe/London"),      # clocks go forward
         ("2027-10-31", "London", 51.5074, -0.1278, "Europe/London"),      # clocks go back
         ("2026-12-10", "Chennai", 13.0827, 80.2707, "Asia/Kolkata"),
         ("2027-06-21", "New York", 40.7128, -74.0060, "America/New_York"),
         ("2027-01-15", "Sydney", -33.8688, 151.2093, "Australia/Sydney"),
         ("2027-03-01", "Reykjavik", 64.1466, -21.9426, "Atlantic/Reykjavik")]

out = []
with tempfile.TemporaryDirectory() as tmp:
    for day, place, lat, lon, tz in CASES:
        run = Path(tmp) / f"{day}-{place.replace(' ', '')}"
        subprocess.run([sys.executable, "/work/reference/engine.py", *BIRTH, "--start", day, "--days", "1", "--place", place,
                        "--lat", str(lat), "--lon", str(lon), "--tz", tz, "--out-dir", str(run)],
                       check=True, capture_output=True)
        subprocess.run([sys.executable, "/work/reference/dayplan.py", "--run-dir", str(run)], check=True, capture_output=True)
        plan = json.loads((run / "dayplan.json").read_text())
        natal = json.loads((run / "natal.json").read_text())
        out.append({"case": {"date": day, "place": place, "lat": lat, "lon": lon, "tz": tz},
                    "plan": plan, "natal_points": natal["points"],
                    "mahadashas": natal["mahadashas"]})
json.dump(out, open(sys.argv[1], "w"), indent=1, ensure_ascii=False)
print(f"{len(out)} reference days")

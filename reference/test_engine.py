"""Self-checks for the engine's rule tables. Run in the reference container: cd /work/reference && python test_engine.py"""
import engine as e

# Ashtakavarga: BPHS totals per planet and 337 overall are asserted inside ashtakavarga()
e.ashtakavarga({g: 0 for g in e.PLANETS7 + ["Lagna"]})
e.ashtakavarga({g: i for i, g in enumerate(e.PLANETS7 + ["Lagna"])})

# Functional nature from lordship, against BPHS statements
taurus = e.functional_nature(1)
assert taurus["Saturn"]["nature"] == "yogakaraka" and taurus["Saturn"]["owns_houses"] == [9, 10]
assert taurus["Jupiter"]["nature"] == "malefic" and taurus["Jupiter"]["owns_houses"] == [8, 11]
assert taurus["Mercury"]["nature"] == "benefic" and taurus["Moon"]["nature"] == "malefic"
assert taurus["Sun"]["nature"] == "benefic" and taurus["Mars"]["maraka"] and taurus["Venus"]["owns_houses"] == [1, 6]
assert e.functional_nature(4)["Mars"]["nature"] == "yogakaraka"  # Simha: Mars rules 4 and 9
assert e.functional_nature(3)["Mars"]["nature"] == "yogakaraka"  # Karka: Mars rules 5 and 10
assert e.functional_nature(0)["Mars"]["nature"] == "benefic"     # Mesha: lagna lord, 8th-lord blemish waived

# Divisions
assert e.navamsa(40.88) == 0                            # 10.88 Vrishabha: Vrishabha's navamsas start at Makara
assert e.navamsa(30.0) == 9 and e.navamsa(119.99) == 11 and e.navamsa(0.0) == 0
assert e.kakshya(30.0) == "Saturn" and e.kakshya(59.99) == "Lagna" and e.kakshya(41.0) == "Mars" and e.kakshya(42.0) == "Sun"
assert e.pada(0.0) == 1 and e.pada(e.NAK - 1e-9) == 4 and e.nak(359.99) == 26
assert e.dignity("Saturn", 6) == "exalted" and e.dignity("Saturn", 0) == "debilitated" and e.dignity("Mars", 7) == "own"
assert e.house(1, 1) == 1 and e.house(0, 1) == 12

# Vimshottari: sub-periods start with the parent's lord, follow the years and tile the parent
subs = e.sub_periods("Mars", 0.0, 7 * e.YEAR_DAYS)
assert subs[0][0] == "Mars" and subs[1][0] == "Rahu"
assert abs((subs[0][2] - subs[0][1]) - 7 * 7 / 120 * e.YEAR_DAYS) < 1e-9

# Gochara: classical favourable houses, and vedha pairs exempted
assert sorted(e.GOCHARA["Jupiter"]) == [2, 5, 7, 9, 11] and sorted(e.GOCHARA["Saturn"]) == [3, 6, 11]
assert len(e.GOCHARA["Venus"]) == 9 and e.GOCHARA["Sun"][11] == 5
print("engine self-checks passed")

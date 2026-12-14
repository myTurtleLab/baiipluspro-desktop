"""Write tests/fresh/freshtemp_cases.json: the 82 tests of freshtemp-labs/ba2plus-calculator
(commit 1c77578, tests/cfa-test-runner.js), rewritten as PracCalc Financial's own cases.

That repository has no licence, so none of its code is copied: each case below is our own
key sequence for this app, with the source test's name and expected answer cited.
Groups:  calc      a calculation case, ported (key sequence on the app, value read back)
         device    a test of their code that matches the device, rewritten as key presses
         replaced  a test of their code that contradicts the device; replaced by device behaviour
         na        a test of their own helper functions; not applicable (reason given)
Run: python tools/make_fresh_cases.py   (c) 2026 Law Sir."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = {"repo": "https://github.com/freshtemp-labs/ba2plus-calculator", "commit": "1c77578",
       "file": "tests/cfa-test-runner.js", "licence": "none (all rights reserved) - cases rewritten, no code copied"}


def bond(sdt, cpn, rdt, yld, annual=False, rv="100"):
    seq = f"BOND {sdt} ENTER DOWN {cpn} ENTER DOWN {rdt} ENTER DOWN {rv} ENTER DOWN DOWN "
    seq += "SET DOWN " if annual else "DOWN "
    return seq + f"{yld} ENTER DOWN CPT"


def depr(sets, life, cost, sal, year, db=False):
    # 0.1.5 field order (guidebook p.59): method, DB % (DB/DBX only), LIF, M01, CST, SAL, YR.
    seq = "DEPR " + "SET " * sets + ("DOWN " if db else "")   # DB factor 200 (default)
    return seq + f"DOWN {life} ENTER DOWN DOWN {cost} ENTER DOWN {sal} ENTER DOWN {year} ENTER DOWN"


def data1(xs):
    return "DATA " + " ".join(f"{x} ENTER DOWN DOWN" for x in xs)


def data2(pts):
    return "DATA " + " ".join(f"{x} ENTER DOWN {y} ENTER DOWN" for x, y in pts)


C = []


def add(no, group, src_name, src_expected, tol, keys=None, read=None, expected=None, label=None,
        scale=None, note=""):
    C.append({"id": f"F{no:02d}", "group": group, "source": src_name, "sourceExpected": src_expected,
              "tol": tol, "keys": keys, "read": read, "expected": src_expected if expected is None else expected,
              "label": label, "scale": scale, "note": note})


# ---- 1-27 (first block of the source) ---------------------------------------------------------
add(1, "calc", "TVM1: FV from PV (N=10, I/Y=8, PV=-1000)", 2158.92, 0.01,
    "10 N 8 IY -1000 PV 0 PMT CPT FV", "tvm.FV", label="FV")
add(2, "calc", "TVM2: PMT (N=5, I/Y=10, PV=-1000, FV=1500)", 18.10, 0.01,
    "5 N 10 IY -1000 PV 1500 FV CPT PMT", "tvm.PMT", label="PMT")
add(3, "calc", "TVM3: Mortgage PMT (N=30yr, I/Y=6, PV=200000, P/Y=12)", -1199.10, 0.01,
    "PY 12 ENTER QUIT 30 xPY N 6 IY 200000 PV 0 FV CPT PMT", "tvm.PMT", label="PMT",
    note="Source enters N in years with P/Y=12; on the device N is the number of payments: 30 2ND xP/Y N = 360.")
add(4, "calc", "TVM4: Solve I/Y (N=5, PV=-10000, FV=15000)", 8.45, 0.01,
    "5 N -10000 PV 0 PMT 15000 FV CPT IY", "tvm.IY", label="I/Y")
add(5, "calc", "TVM5: Solve N (I/Y=10, PV=-1000, FV=2000)", 7.27, 0.01,
    "10 IY -1000 PV 0 PMT 2000 FV CPT N", "tvm.N", label="N")
add(6, "calc", "TVM6: BGN mode PV (N=10, I/Y=8, PMT=100)", -724.69, 0.01,
    "BGN SET QUIT 10 N 8 IY 100 PMT 0 FV CPT PV", "tvm.PV", label="PV")
add(7, "calc", "Bond1: Discount bond price (6% coupon, 8% YTM, 10yr)", 865.80, 0.01,
    bond("1.012026", 6, "1.012036", 8, annual=True), "data.bond.pri", label="PRI", scale=10,
    note="Source prices a 1000 face bond without dates; on the device: BOND worksheet, RV 100, dates 10 years apart (settlement on a coupon date), 1/Y; price x 10.")
add(8, "calc", "Bond2: Premium bond price (8% coupon, 6% YTM, 5yr)", 1084.25, 0.01,
    bond("1.012026", 8, "1.012031", 6, annual=True), "data.bond.pri", label="PRI", scale=10)
add(9, "calc", "Bond3: Par bond (coupon=YTM=5%)", 1000.00, 0.01,
    bond("1.012026", 5, "1.012036", 5, annual=True), "data.bond.pri", label="PRI", scale=10)
add(10, "calc", "Bond4: Semi-annual bond (6% coupon, 8% YTM, 10yr)", 864.10, 0.01,
    bond("1.012026", 6, "1.012036", 8), "data.bond.pri", label="PRI", scale=10)
add(11, "calc", "CF1: NPV (-10000, +3000, +4000, +5000, +2000 @10%)", 1155.66, 0.01,
    "CF -10000 ENTER DOWN 3000 ENTER DOWN DOWN 4000 ENTER DOWN DOWN 5000 ENTER DOWN DOWN 2000 ENTER "
    "NPV 10 ENTER DOWN CPT", "data.cf.npv", label="NPV")
add(12, "calc", "CF2: IRR (-10000, +3000, +4000, +5000, +2000)", 15.32, 0.01,
    "CF -10000 ENTER DOWN 3000 ENTER DOWN DOWN 4000 ENTER DOWN DOWN 5000 ENTER DOWN DOWN 2000 ENTER IRR CPT",
    "data.cf.irr", label="IRR")
add(13, "calc", "CF3: NPV with frequencies (-100, +30x5 @10%)", 13.72, 0.01,
    "CF -100 ENTER DOWN 30 ENTER DOWN 5 ENTER NPV 10 ENTER DOWN CPT", "data.cf.npv", label="NPV")
add(14, "calc", "Depr1: SL (cost=10000, salvage=2000, life=5)", 1600, 0.01,
    depr(0, 5, 10000, 2000, 1), "data.depr.dep", label="DEP")
add(15, "calc", "Depr2: DB Year 1 (cost=10000, salvage=1000, life=5)", 4000, 0.01,
    depr(2, 5, 10000, 1000, 1, db=True), "data.depr.dep", label="DEP",
    note="Source's DB is double declining balance: DB factor 200 % (the device default).")
add(16, "calc", "Depr3: SYD Year 1 (cost=10000, salvage=1000, life=5)", 3000, 0.01,
    depr(1, 5, 10000, 1000, 1), "data.depr.dep", label="DEP")
add(17, "calc", "Stat1: Mean of [1,2,3,4,5] = 3", 3, 0.01,
    data1([1, 2, 3, 4, 5]) + " STAT DOWN DOWN", "display", label="x̄")
add(18, "calc", "Stat2: Sample std dev of [1,2,3,4,5] ≈ 1.58", 1.58, 0.01,
    data1([1, 2, 3, 4, 5]) + " STAT DOWN DOWN DOWN", "display", label="Sx")
add(19, "calc", "Stat3: Correlation r of (1,2),(2,4),(3,6) = 1.0", 1.0, 0.001,
    data2([(1, 2), (2, 4), (3, 6)]) + " STAT SET" + " DOWN" * 10, "display", label="r")
add(20, "calc", "Stat4: Slope of (1,2),(2,4),(3,6) = 2.0", 2.0, 0.001,
    data2([(1, 2), (2, 4), (3, 6)]) + " STAT SET" + " DOWN" * 9, "display", label="b")
add(21, "calc", "Basic1: 100 + 200 = 300", 300, 0.001, "100 + 200 =", "display")
add(22, "calc", "Basic2: 12 * 12 = 144", 144, 0.001, "12 * 12 =", "display")
add(23, "calc", "Basic3: 144 / 12 = 12", 12, 0.001, "144 / 12 =", "display")
add(24, "calc", "Iconv1: NOM=12%, C/Y=12 → EFF≈12.68%", 12.68, 0.01,
    "ICONV 12 ENTER DOWN DOWN 12 ENTER UP CPT", "data.iconv.eff", label="EFF")
add(25, "calc", "Iconv2: EFF=12.68%, C/Y=12 → NOM≈12.00%", 12.00, 0.01,
    "ICONV DOWN 12.68 ENTER DOWN 12 ENTER UP UP CPT", "data.iconv.nom", label="NOM")
add(26, "calc", "Date1: ACT days Jan 1 - Dec 31, 2024 = 365", 365, 0.01,
    "DATE 1.012024 ENTER DOWN 12.312024 ENTER DOWN CPT", "data.date.dbd", label="DBD")
add(27, "calc", "Date2: 30/360 days Jan 1 - Jun 15, 2024 = 164", 164, 0.01,
    "DATE 1.012024 ENTER DOWN 6.152024 ENTER DOWN DOWN SET UP CPT", "data.date.dbd", label="DBD")
# ---- 28-56 (additional calculation cases) ------------------------------------------------------
add(28, "calc", "TVM7: PV of annuity (N=10, I/Y=8, PMT=100, END mode)", -671.01, 0.01,
    "10 N 8 IY 100 PMT 0 FV CPT PV", "tvm.PV", label="PV")
add(29, "calc", "TVM8: BGN mode FV (N=10, I/Y=8, PMT=100)", -1564.55, 0.01,
    "BGN SET QUIT 10 N 8 IY 0 PV 100 PMT CPT FV", "tvm.FV", label="FV")
add(30, "calc", "TVM9: Zero I/Y solve FV (N=5, I/Y=0, PV=-100, PMT=0)", 100, 0.01,
    "5 N 0 IY -100 PV 0 PMT CPT FV", "tvm.FV", label="FV")
add(31, "calc", "TVM10: Zero I/Y solve PV (N=5, I/Y=0, FV=100, PMT=0)", -100, 0.01,
    "5 N 0 IY 0 PMT 100 FV CPT PV", "tvm.PV", label="PV")
add(32, "calc", "TVM11: BGN mode PMT (N=10, I/Y=8, PV=-5000, FV=0)", 689.95, 0.1,
    "BGN SET QUIT 10 N 8 IY -5000 PV 0 FV CPT PMT", "tvm.PMT", label="PMT")
add(33, "calc", "TVM12: Retirement savings (N=30, I/Y=7, PMT=500, P/Y=12)", 609985.50, 10.0,
    "PY 12 ENTER QUIT 30 xPY N 7 IY 0 PV -500 PMT CPT FV", "tvm.FV", label="FV",
    note="Source sets PMT=-500 (its name says 500) and enters N in years with P/Y=12; device: 30 2ND xP/Y N = 360.")
add(34, "calc", "Bond5: Zero-coupon bond (face=1000, YTM=5%, 10yr)", 613.91, 0.01,
    bond("1.012026", 0, "1.012036", 5, annual=True), "data.bond.pri", label="PRI", scale=10)
add(35, "calc", "Bond6: 1-year bond (face=1000, 10% coupon, 8% YTM)", 1018.52, 0.01,
    bond("1.012026", 10, "1.012027", 8, annual=True), "data.bond.pri", label="PRI", scale=10)
add(36, "calc", "Bond7: Semi-annual premium bond (face=1000, 8% coupon, 6% YTM, 5yr)", 1085.30, 0.01,
    bond("1.012026", 8, "1.012031", 6), "data.bond.pri", label="PRI", scale=10)
add(37, "calc", "Bond8: Short semi-annual bond (face=1000, 5% coupon, 7% YTM, 2yr)", 963.27, 0.01,
    bond("1.012026", 5, "1.012028", 7), "data.bond.pri", label="PRI", scale=10)
add(38, "calc", "CF4: Single positive flow IRR (CF0=-100, CF1=120)", 20.00, 0.01,
    "CF -100 ENTER DOWN 120 ENTER IRR CPT", "data.cf.irr", label="IRR")
add(39, "calc", "CF5: NPV with decreasing flows (-500, 200, 150, 100, 50 @12%)", -98.90, 0.01,
    "CF -500 ENTER DOWN 200 ENTER DOWN DOWN 150 ENTER DOWN DOWN 100 ENTER DOWN DOWN 50 ENTER "
    "NPV 12 ENTER DOWN CPT", "data.cf.npv", label="NPV")
add(40, "calc", "CF6: Even cash flows NPV (CF0=-10000, CF=2000x6 @10%)", -1289.48, 0.1,
    "CF -10000 ENTER DOWN 2000 ENTER DOWN 6 ENTER NPV 10 ENTER DOWN CPT", "data.cf.npv", label="NPV")
add(41, "calc", "CF7: IRR with frequencies (CF0=-100, CF=30x3, CF=10x2)", 4.01, 0.01,
    "CF -100 ENTER DOWN 30 ENTER DOWN 3 ENTER DOWN 10 ENTER DOWN 2 ENTER IRR CPT", "data.cf.irr", label="IRR")
add(42, "calc", "Depr4: DB Year 2 (cost=10000, salvage=1000, life=5)", 2400, 0.01,
    depr(2, 5, 10000, 1000, 2, db=True), "data.depr.dep", label="DEP")
add(43, "calc", "Depr5: SYD Year 5 (cost=10000, salvage=1000, life=5)", 600, 0.01,
    depr(1, 5, 10000, 1000, 5), "data.depr.dep", label="DEP")
add(44, "calc", "Depr6: SL with salvage=0 (cost=50000, salvage=0, life=10)", 5000, 0.01,
    depr(0, 10, 50000, 0, 1), "data.depr.dep", label="DEP")
add(45, "calc", "Stat5: Sum of [10, 20, 30, 40, 50] = 150", 150, 0.01,
    data1([10, 20, 30, 40, 50]) + " STAT" + " DOWN" * 5, "display", label="ΣX")
add(46, "calc", "Stat6: Sum of squares [1,2,3] = 14", 14, 0.01,
    data1([1, 2, 3]) + " STAT" + " DOWN" * 6, "display", label="ΣX²")
add(47, "calc", "Stat7: Population std dev of [2,4,6,8] = 2.24", 2.24, 0.01,
    data1([2, 4, 6, 8]) + " STAT" + " DOWN" * 4, "display", label="σx")
add(48, "calc", "Stat8: Intercept of (1,3),(2,5),(3,7) = 1.0", 1.0, 0.001,
    data2([(1, 3), (2, 5), (3, 7)]) + " STAT SET" + " DOWN" * 8, "display", label="a")
add(49, "calc", "Iconv3: NOM=8%, C/Y=4 quarterly → EFF≈8.24%", 8.24, 0.01,
    "ICONV 8 ENTER DOWN DOWN 4 ENTER UP CPT", "data.iconv.eff", label="EFF")
add(50, "calc", "Iconv4: NOM=5%, C/Y=1 (annual) → EFF=5%", 5.00, 0.01,
    "ICONV 5 ENTER DOWN DOWN 1 ENTER UP CPT", "data.iconv.eff", label="EFF")
add(51, "calc", "Date3: ACT days in leap year 2024 (366 days)", 365, 0.01,
    "DATE 1.012024 ENTER DOWN 12.312024 ENTER DOWN CPT", "data.date.dbd", label="DBD",
    note="Source error: the name says 366 days, but 1 Jan to 31 Dec 2024 is 365 days apart; its expected value (365) is right.")
add(52, "calc", "Date4: Same day diff = 0", 0, 0.01,
    "DATE 7.042024 ENTER DOWN 7.042024 ENTER DOWN CPT", "data.date.dbd", label="DBD")
add(53, "calc", "Date5: 30/360 Jan 31 - Feb 28 = 28 days", 28, 0.01,
    "DATE 1.312024 ENTER DOWN 2.282024 ENTER DOWN DOWN SET UP CPT", "data.date.dbd", label="DBD")
add(54, "calc", "Date6: ACT days cross year (Dec 15 - Jan 15) = 31", 31, 0.01,
    "DATE 12.152024 ENTER DOWN 1.152025 ENTER DOWN CPT", "data.date.dbd", label="DBD")
add(55, "calc", "Basic4: Subtraction 500 - 123 = 377", 377, 0.001, "500 - 123 =", "display")
add(56, "calc", "Basic5: Negative result 100 - 500 = -400", -400, 0.001, "100 - 500 =", "display")
# ---- 57-82 (tests of the source's own code) -------------------------------------------------------
add(57, "device", "Basic6: Division by zero returns 'Error'", "Error", None, "10 / 0 =", "error", expected="Error",
    note="Device shows an error code; the code number is an open item for the physical calculator (O-02).")
add(58, "na", "Fmt1: undefined → 'Error'", "Error", None, note="Tests the source's fmt() helper with a JavaScript undefined; no key sequence gives it.")
add(59, "na", "Fmt2: NaN → 'Error'", "Error", None, note="Tests the source's fmt() helper with NaN; covered on the device by F57 and F60 (errors).")
add(60, "replaced", "Fmt3: Infinity → '∞'", "∞", None, "10 ^ 400 =", "error", expected="Error",
    note="Contradicts the device: an overflow shows an error, never ∞.")
add(61, "na", "Fmt4: Integer → string", "42", None, note="Tests the source's number-to-text helper; display format is covered by every 'display' case.")
add(62, "na", "Fmt5: Float rounding", "3.14159265", None, note="Tests the source's formatter at its own precision; device rounding to DEC places is covered by the display cases.")
add(63, "na", "Fmt6: String passthrough", "hello", None, note="Tests the source's formatter with text; the device has no text values.")
add(64, "device", "Fmt7: Very large number → exponential", "1.000000e+20", None, "10 ^ 20 =", "display", expected=1e20,
    note="Device shows 10^20 in scientific notation: mantissa, space, exponent (guidebook p.11; 0.1.5).")
add(65, "device", "Fmt8: Very small number → exponential", "1.000000e-10", None, "1 / 10 ^ 10 =", "display", expected=1e-10,
    note="Device shows 10^-10 in scientific notation (see O-01).")
add(66, "na", "Date7: fmtDate null → '—'", "—", None, note="Tests the source's date formatter with null; device dates are always shown.")
add(67, "na", "Date8: parseDate ISO format", "2024-07-04", None, note="The device takes dates only as MM.DDYYYY; ISO text input does not exist.")
add(68, "na", "Date9: parseDate compact format", "2024-07-04", None, note="The device takes dates only as MM.DDYYYY; compact text input does not exist.")
add(69, "na", "Date10: parseDate invalid → null", None, None, note="Text parsing of the source; an invalid MM.DDYYYY entry on the device is upstream test territory (Error 6).")
add(70, "na", "Int1: tvmAdj with P/Y=12", 120.006666666, None, note="Internal helper of the source (sum of its periods and rate); no device equivalent.")
add(71, "na", "Int2: solveTVM default case returns undefined", 1, None, note="Calls the source's solver with an unknown variable name; impossible from the keypad.")
add(72, "replaced", "Int3: tvm edge case - negative salvage SL", 1100, None, "DEPR DOWN 10 ENTER DOWN DOWN 10000 ENTER DOWN -1000 ENTER",
    "error", expected="Error 4",
    note="Contradicts the device: the guidebook (p.96) gives Error 4 for SAL < 0 (settles open item O-03, 0.1.5).")
add(73, "device", "Int4: Bond compute with semi-annual = true and face=100", 97.34, 0.01,
    bond("1.012026", 6, "1.012029", 7), "data.bond.pri", label="PRI",
    note="Price per 100 is the device's own unit (RV 100); 3 years, 2/Y.")
add(74, "replaced", "Int5: CF IRR with single flow returns initial guess (10%)", 10.00, None,
    "CF 100 ENTER IRR CPT", "error", expected="Error 5",
    note="Contradicts the device: with no change of sign there is no IRR, and the device shows Error 5.")
add(75, "na", "Int6: compute default op returns b", 20, None, note="Calls the source's compute() with an unknown operator; impossible from the keypad.")
add(76, "device", "Int7: pressTVM CLR_TVM resets tvm state", 1, None,
    "PY 12 ENTER QUIT BGN SET QUIT 10 N 8 IY -1000 PV 500 PMT 2000 FV CLRTVM", "clrtvm", expected=1,
    note="2ND CLR TVM sets N, I/Y, PV, PMT, FV to 0 and leaves BGN and P/Y as they were (as the source expects).")
add(77, "device", "Int8: pressTVM BGN_TOGGLE switches mode", 1, None, "BGN SET", "flag.begin", expected=True,
    note="2ND BGN, 2ND SET: BGN on; a second 2ND SET returns to END (checked in the test).")
add(78, "replaced", "Int9: pressTVM P/YR toggles pyr between 1 and 12", 1201, None, "PY 12 ENTER", "py", expected=12,
    note="Contradicts the device: P/Y is typed in (2ND P/Y 12 ENTER), which also sets C/Y to 12; there is no 1/12 toggle.")
add(79, "device", "Int10: pressTVM SOLVE_FV computes FV in display text", 1611, 0.1,
    "5 N 10 IY -1000 PV 0 PMT CPT FV", "display", label="FV", expected=1610.51,
    note="The source rounds the shown FV to 1611; the display shows 1,610.51 (4 decimals by default here).")
add(80, "device", "Int11: calculator doOp sets calc operator state", 1, None, "10 + 5 =", "display", expected=15,
    note="Source checks its pending-operator state after 10 +; on the keypad the same thing is 10 + 5 = 15.")
add(81, "device", "Int12: calculator doOp chains operations", 1, None, "10 + 5 * 2 =", "display", expected=30,
    note="Chain (Chn) mode, the device default: (10 + 5) x 2 = 30.")
add(82, "na", "Int13: compute default op returns b", 20, None, note="Duplicate of Int6 in the source; impossible from the keypad.")

assert len(C) == 82, len(C)
groups = {}
for c in C:
    groups[c["group"]] = groups.get(c["group"], 0) + 1
out = {"source": SRC, "counts": groups, "cases": C}
dest = ROOT / "tests" / "fresh" / "freshtemp_cases.json"
dest.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print("wrote", dest, groups)

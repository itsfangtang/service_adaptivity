"""Reproduce every experiment, number and data figure of the paper in one run.

    python reproduce_all.py            # everything (about 3 minutes on a laptop)
                                       # the first run also joins the BART year files (about 1 minute)
    python reproduce_all.py --quick    # skip the brute-force DP check (code/verify.py, ~40 s)

Each script's console output goes to results/logs/<name>.txt and the data figures to
results/figures/. At the end every number quoted in the paper is compared with the value the
scripts reproduce, rounded to the precision the paper prints, and the comparison is written
to results/paper_check.md. The run exits with status 1 if any check fails.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
import zlib
from pathlib import Path

import split_demand

ROOT = Path(__file__).resolve().parent
CODE = ROOT / "code"
LOGS = ROOT / "results" / "logs"

# (name, working directory, script, arguments). Order matters: make_demand writes demand.npy,
# curves writes curves.json, the BART scripts write the tables the figures read.
STEPS = [
    ("make_demand", CODE, "make_demand.py", []),
    ("test_evloader", CODE, "tests/test_evloader_phase.py", []),
    ("reproduce_boards", CODE, "reproduce_boards.py", []),
    ("contval", CODE, "contval.py", []),
    ("curves", CODE, "curves.py", []),
    ("s4_partition", CODE, "s4_partition.py", []),
    ("s4_drift", CODE, "s4_drift.py", []),
    ("s5_shape", CODE, "s5_shape.py", []),
    ("s6_nested", CODE, "s6_nested.py", []),
    ("verify", CODE, "verify.py", []),
    ("bart_observed_demand", ROOT, "code/bart/bart_observed_demand.py", []),
    ("bart_newell_systemwide", ROOT, "code/bart/bart_newell_systemwide.py", []),
    ("bart_macarthur", ROOT, "code/bart/bart_macarthur.py", []),
    ("bart_24th_profiles", ROOT, "code/bart/bart_24th_profiles.py", []),
    ("bart_data_lineage", ROOT, "code/bart/bart_data_lineage.py", []),
    ("bart_monthly_index_check", ROOT, "code/bart/bart_monthly_index_check.py", []),
    ("phoenix", ROOT, "code/phoenix/phoenix_monthly_experiment.py", []),
    ("king_county", ROOT, "code/king_county/kingcounty_experiment.py", []),
    ("fig01", CODE / "figures", "fig01_three_timescales.py", []),
    ("fig03", CODE / "figures", "fig03_two_clocks.py", []),
    ("fig04", CODE / "figures", "fig04_toy_plane.py", []),
    ("fig05", CODE / "figures", "fig05_ordinary_waiting.py", []),
    ("fig06", CODE / "figures", "fig06_regimes.py", []),
    ("fig07", CODE / "figures", "fig07_bart_network.py", []),
    ("fig08", CODE / "figures", "fig08_branch.py", []),
    ("fig09", CODE / "figures", "fig09_cost_curves.py", []),
    ("fig10", CODE / "figures", "fig10_shape.py", []),
    ("fig12", CODE / "figures", "fig12_macarthur.py", []),
    ("fig13", CODE / "figures", "fig13_agency_maps.py", []),
]


def write_incomplete(reason: str) -> None:
    """Replace any earlier paper_check.md so a failed run never leaves a stale pass table behind."""
    (ROOT / "results").mkdir(exist_ok=True)
    (ROOT / "results" / "paper_check.md").write_text(
        "# Paper check\n\n**Run incomplete: " + reason + "** No numbers were compared.\n")


def ensure_archive() -> None:
    """Join data/BART/demand_by_year/ into data/BART/demand.csv.gz unless the joined file is already there."""
    archive = ROOT / "data" / "BART" / "demand.csv.gz"
    if archive.exists() and archive.stat().st_size > 1_000_000:   # smaller: an old Git LFS pointer
        return
    parts, tmp = ROOT / "data" / "BART" / "demand_by_year", archive.with_name("demand.csv.gz.part")
    print("[join] data/BART/demand_by_year -> data/BART/demand.csv.gz (first run only, about 1 minute)", flush=True)
    try:
        ok = split_demand.join(parts, tmp)["matches_manifest"]
        reason = "the joined BART year files do not match data/BART/demand_by_year/MANIFEST.json."
    except (OSError, EOFError, zlib.error, SystemExit) as e:
        ok, reason = False, f"the BART year files could not be joined ({e})."
    if not ok:
        tmp.unlink(missing_ok=True)
        write_incomplete(reason)
        sys.exit(f"Stopped: {reason} Restore data/BART/demand_by_year/ from the repository.")
    os.replace(tmp, archive)              # only a complete, checked file gets the final name


def run_steps(quick: bool) -> dict[str, float]:
    ensure_archive()
    LOGS.mkdir(parents=True, exist_ok=True)
    for old in LOGS.glob("*.txt"):          # never compare against logs of an earlier run
        old.unlink()
    times = {}
    for name, cwd, script, args in STEPS:
        if quick and name == "verify":
            continue
        t0 = time.time()
        print(f"[run] {name:26s}", end="", flush=True)
        p = subprocess.run([sys.executable, script, *args], cwd=cwd, capture_output=True, text=True,
                           env={**os.environ, "PYTHONWARNINGS": "ignore", "MPLBACKEND": "Agg"})
        (LOGS / f"{name}.txt").write_text(p.stdout + ("\n--- stderr ---\n" + p.stderr if p.stderr.strip() else ""))
        times[name] = time.time() - t0
        print(f" {times[name]:6.1f} s" + ("" if p.returncode == 0 else f"   FAILED (exit {p.returncode}); see results/logs/{name}.txt"))
        if p.returncode != 0:
            write_incomplete(f"step {name} failed (exit {p.returncode}); see results/logs/{name}.txt.")
            sys.exit(1)
    return times


# ----------------------------------------------------------------------------- readers
def log(name: str) -> str:
    return (LOGS / f"{name}.txt").read_text()


def grab(name: str, pattern: str, group: int = 1) -> float:
    m = re.search(pattern, log(name), re.M)
    if not m:
        raise ValueError(f"pattern {pattern!r} not found in results/logs/{name}.txt")
    return float(m.group(group).replace(",", ""))


def js(path: str) -> dict:
    return json.load(open(ROOT / path))


def nested_cell(delta: str, M: int, N: int) -> float:
    block = log("s6_nested").split(f"delta={delta}:")[1]
    return float(re.search(rf"M<={M}\s.*?N<={N}:\s*([\d.]+)%", block).group(1))


def curve(key: str) -> list[float]:
    return js("code/curves.json")[key]["J"]


# ----------------------------------------------------------------------------- checks
# (exhibit, quantity, value printed in the paper, function returning the reproduced value).
# A check passes when the reproduced value, rounded to the decimals the paper prints, equals it.
def checks():
    obs = lambda: js("code/bart/output/observed_demand_stats.json")
    mac = lambda: js("code/bart/output/macarthur_MCAR.json")
    lin = lambda: js("code/bart/output/data_lineage.json")
    phx = lambda: js("code/phoenix/output/experiment_summary.json")
    kc = lambda: js("code/king_county/output/experiment_summary.json")
    kcx = lambda: kc()["cross_line_newell"]
    mon = lambda: js("code/bart/output/monthly_index_check.json")
    C = []
    add = lambda ex, q, paper, f: C.append((ex, q, paper, f))

    # Section 1 / 7.1, Figure 1 (main plot)
    add("Fig. 1, Sec. 1, 7.1", "weekday demand at the April 2020 trough, % of 2019", "6.5", lambda: mon()["trough_index"])
    add("Fig. 1, Sec. 1, 7.1", "weekday demand in June 2026, % of 2019 (BART report)", "51.4", lambda: mon()["latest_index"])
    add("Fig. 1 (data check)", "trough recomputed from the hourly OD archive, % of Oct-Dec 2019", "6.4", lambda: mon()["trough_index_from_archive"])
    # Section 2.5, Figure 7: network and path pool
    add("Sec. 2.5, Fig. 7", "physical stations", "50", lambda: lin()["nodes"]["metro_station"])
    add("Sec. 2.5, Fig. 7", "service nodes", "430", lambda: lin()["nodes"]["metro_station"] + lin()["nodes"]["metro_service_node"])
    add("Sec. 2.5, Fig. 7", "route-specific links", "1,122", lambda: lin()["links_total"])
    add("Sec. 2.5", "OD markets in the path pool", "2,450", lambda: lin()["column_pool"]["od_pairs"])
    add("Sec. 2.5", "candidate paths in the path pool", "4,898", lambda: lin()["column_pool"]["paths"])
    # Sections 2-3: hand-traceable example (Figures 5, 6, 8; Table 3)
    add("Fig. 5, Sec. 2.2", "waiting 08-09, 15-minute headway, day 1 (pass.-h)", "137.4", lambda: grab("reproduce_boards", r"f= 4 waiting ([\d.]+)"))
    add("Fig. 5, Sec. 2.2", "waiting 08-09, 10-minute headway, day 1 (pass.-h)", "91.6", lambda: grab("reproduce_boards", r"f= 6 waiting ([\d.]+)"))
    add("Fig. 6, Sec. 2.3", "backlog at 10:00, day 10, plan A (passengers)", "988", lambda: grab("reproduce_boards", r"queue at 10:00: ([\d.]+)"))
    add("Fig. 8, Sec. 3.4", "passengers left just after the 08:00 departure", "419.8", lambda: grab("reproduce_boards", r"day 10 plan A: ([\d.]+)"))
    add("Fig. 8, Sec. 3.4", "keep (4,6): queue at 09:00", "906.5", lambda: grab("reproduce_boards", r"^\(4, 6\) 09:00 queue ([\d.]+)"))
    add("Fig. 8, Sec. 3.4", "keep (4,6): waiting 08-09 (pass.-h)", "831.9", lambda: grab("reproduce_boards", r"^\(4, 6\) .*?waiting ([\d.]+)"))
    add("Fig. 8, Sec. 3.4", "switch (6,6): queue at 09:00", "231.5", lambda: grab("reproduce_boards", r"^\(6, 6\) 09:00 queue ([\d.]+)"))
    add("Fig. 8, Sec. 3.4", "switch (6,6): waiting 08-09 (pass.-h)", "494.4", lambda: grab("reproduce_boards", r"^\(6, 6\) .*?waiting ([\d.]+)"))
    kM3 = r"cE=1.0 keep   M<=3: l\(08-09\)=\s*([\d.]+) J9\*=\s*([\d.]+) l\+J9=\s*[\d.]+ day total=\s*([\d.]+)"
    sM3 = kM3.replace("keep  ", "switch")
    add("Table 3", "keep: hour cost", "879.9", lambda: grab("contval", kM3, 1))
    add("Table 3", "keep: from 09:00", "13,433.4", lambda: grab("contval", kM3, 2))
    add("Table 3", "keep: day", "19,070.2", lambda: grab("contval", kM3, 3))
    add("Table 3", "switch: hour cost", "566.4", lambda: grab("contval", sM3, 1))
    add("Table 3", "switch: from 09:00", "16,569.4", lambda: grab("contval", sM3, 2))
    add("Table 3", "switch: day", "21,892.6", lambda: grab("contval", sM3, 3))
    add("Sec. 3.4", "continuations differ by", "3,136.0", lambda: grab("contval", sM3, 2) - grab("contval", kM3, 2))
    add("Sec. 3.4", "saved in the hour by switching", "313.5", lambda: grab("contval", kM3, 1) - grab("contval", sM3, 1))
    add("Sec. 3.4", "best 4-stage day equals keep with a 4th stage", "1", lambda: float(abs(grab("contval", r"cE=1.0 keep   M<=4: .*day total=\s*([\d.]+)") - curve("cE1_day10")[3]) < 0.05))
    # Section 3.5: exact DP, Figure 9
    add("Sec. 3.5", "DP equals complete enumeration (all m <= 3, both weightings)", "1",
        lambda: float(all(abs(float(a) - float(b)) < 1e-6 for a, b in re.findall(r"brute ([\d.]+) dp ([\d.]+)", log("verify"))) and len(re.findall(r"brute ([\d.]+) dp ([\d.]+)", log("verify"))) == 6))
    add("Sec. 3.5", "plans enumerated at M <= 3", "64,729", lambda: grab("verify", r"plans enumerated \(at most 3 stages\): (\d+)"))
    add("Fig. 9, Sec. 3.5", "day 10: gain of the 1st added stage, J(1)-J(2)", "3,168.3", lambda: curve("cE1_day10")[0] - curve("cE1_day10")[1])
    add("Fig. 9, Sec. 3.5", "day 10: gain of the 2nd added stage, J(2)-J(3)", "3,536.8", lambda: curve("cE1_day10")[1] - curve("cE1_day10")[2])
    add("Fig. 9, Sec. 3.5", "break-even charge, 1 -> 3 stages", "3,352.6", lambda: grab("curves", r"cE1_day10 .*m=1->3: ([\d.]+)"))
    add("Fig. 9, Sec. 3.5", "break-even charge, 3 -> 5 stages", "2,362.6", lambda: grab("curves", r"cE1_day10 .*m=3->5: ([\d.]+)"))
    add("Fig. 9, Sec. 3.5", "break-even charge, 5 -> 6 stages", "474.1", lambda: grab("curves", r"cE1_day10 .*m=5->6: ([\d.]+)"))
    add("Sec. 3.5", "five-stage saving over one stage, day 10", "49", lambda: grab("curves", r"cE1_day10 .*five stages save ([\d.]+)%"))
    add("Sec. 3.5", "same, without unused-capacity weight (c_E = 0)", "3.5", lambda: grab("curves", r"cE0_day10 .*five stages save ([\d.]+)%"))
    # Section 4.1: Table 5
    L = lambda k: float(re.findall(r"np\.float64\(([\d.]+)\)", log("s4_partition").split("L(m')")[1].split("\n")[0])[k])
    G = lambda k: float(re.findall(r"np\.float64\(([\d.]+)\)", log("s4_partition").split("gains")[1].split("\n")[0])[k])
    add("Table 5", "Newell's continuous optimum (pass.-h)", "2,595.5", lambda: grab("s4_partition", r"Newell optimum ([\d.]+)"))
    for k, v in enumerate(["289.5", "159.0", "57.9", "46.9", "35.1", "24.7", "16.0", "12.9"]):
        add("Table 5", f"L({k + 1})", v, lambda k=k: L(k))
    for k, v in enumerate(["130.5", "101.1", "11.0", "11.8", "10.3", "8.7", "3.1"]):
        add("Table 5", f"gain {k + 1} -> {k + 2} stages", v, lambda k=k: G(k))
    add("Sec. 4.1", "Newell saving over one all-day frequency, day 10 (%)", "10.0",
        lambda: 100 * L(0) / (L(0) + grab("s4_partition", r"Newell optimum ([\d.]+)")))
    # Section 5.2: shape
    sh = lambda: js("code/s5_shape.json")
    add("Sec. 5.2", "uniform shock factor sqrt(0.40)", "0.632", lambda: sh()["uniform"][0])
    add("Sec. 5.2", "period factor, 1 stage", "0.62", lambda: sh()["period"][0])
    add("Sec. 5.2", "period factor, 3+ stages, lowest", "0.43", lambda: min(sh()["period"][2:]))
    add("Sec. 5.2", "period factor, 3+ stages, highest", "0.46", lambda: max(sh()["period"][2:]))
    # Section 6: Table 9
    tab9 = {"0.3": "0.0 2.5 3.2 3.2 35.8 36.4 36.9 37.1 49.0 52.0 53.4 53.7",
            "0.58": "0.0 8.8 10.5 11.7 33.0 38.6 39.3 39.9 44.4 50.0 52.0 53.2",
            "0.8": "0.0 14.3 17.4 18.4 30.1 39.7 41.9 42.5 41.5 49.3 52.1 52.9"}
    for delta, row in tab9.items():
        for i, v in enumerate(row.split()):
            M, N = (1, 3, 5)[i // 4], i % 4 + 1
            add("Table 9", f"delta={float(delta):.2f}, M<={M}, N<={N} (%)", v, lambda d=delta, M=M, N=N: nested_cell(d, M, N))
    # Section 7.2 and Table 11: observed BART
    add("Sec. 7.2", "non-holiday weekdays in the window", "123", lambda: obs()["n_weekdays_used"])
    add("Sec. 7.2", "mean weekday boardings", "167,988", lambda: obs()["daily_total_mean"])
    add("Sec. 7.2", "coefficient of variation of daily totals", "0.149", lambda: obs()["daily_total_cv_ddof1"])
    add("Sec. 7.2, Fig. 1", "mean weekday rate at 05:00 (pax/h)", "2,176", lambda: obs()["mean_profile_pax_per_h"]["5"])
    add("Sec. 7.2, Fig. 1", "mean weekday rate at 08:00 (pax/h)", "18,246", lambda: obs()["mean_profile_pax_per_h"]["8"])
    add("Sec. 7.2, Fig. 1", "mean weekday rate at 17:00 (pax/h)", "19,728", lambda: obs()["mean_profile_pax_per_h"]["17"])
    add("Table 11, Fig. 1", "BART systemwide Newell saving (%)", "8.7", lambda: 100 * js("code/bart/output/newell_systemwide.json")["saving"])
    for h, v in zip(range(4), ["33.9", "115.9", "306.2", "525.7"]):
        add("Fig. 12, Sec. 7.2", f"MacArthur rate {5 + h:02d}:00-{6 + h:02d}:00 (pax/h)", v, lambda h=h: mac()["rates_pax_per_h_05_08"][h])
    add("Fig. 12, Sec. 7.2", "MacArthur uniform dispatch waiting (pass.-h)", "81.8", lambda: mac()["uniform_event_pax_h"])
    add("Fig. 12, Sec. 7.2", "MacArthur square-root dispatch waiting (pass.-h)", "66.7", lambda: mac()["sqrt_event_pax_h"])
    add("Table 11, Fig. 12", "MacArthur saving (%)", "18.4", lambda: 100 * mac()["sqrt_event_saving"])
    add("Sec. 7.2", "MacArthur one-minute-grid optimum (pass.-h)", "66.2", lambda: mac()["grid1min_optimum_pax_h"])
    add("Sec. 7.2", "MacArthur continuum saving (%)", "17.2", lambda: 100 * mac()["continuum_saving"])
    # Section 8, Table 11, Appendix D: Phoenix and Seattle
    add("Sec. 8", "Phoenix stations matched to GTFS", "46", lambda: phx()["n_stations_matched"])
    add("Sec. 8", "Phoenix gravity beta (1/km)", "0.115", lambda: phx()["beta_per_km"])
    add("Sec. 8", "Phoenix mean trip length, Oct 2023 (km)", "7.2", lambda: phx()["ref_mean_trip_km"])
    add("Table 11, D2", "Phoenix months in the window", "51", lambda: phx()["n_months_window"])
    add("Table 11, D2", "Phoenix saving, Apr 2020-Jun 2024 (%)", "1.28", lambda: phx()["newell_pct_saving_vs_uniform"])
    add("Table D2", "Phoenix saving, continuous Newell (%)", "1.28", lambda: phx()["newell_star_pct_saving_vs_uniform"])
    add("Table 11, D2", "Phoenix saving, 2019 (%)", "0.11", lambda: phx()["year2019_pct_saving_vs_uniform"])
    add("Sec. 8", "RapidRide directed routes", "14", lambda: kc()["n_directed_route_sequences"])
    add("Sec. 8", "RapidRide directed-route-month records", "750", lambda: kc()["od_estimation_rows"])
    add("Sec. 8", "RapidRide mean trip length (km)", "3.5", lambda: kc()["mean_trip_km_avg"])
    add("Sec. 8", "RapidRide trips/h, October 2023", "83", lambda: kcx()["total_freq"])
    add("Table 11", "RapidRide saving vs uniform split (%)", "6.4", lambda: kcx()["pct_sqrt_vs_uniform"])
    add("Sec. 8", "RapidRide saving vs archived frequencies (%)", "3.5", lambda: kcx()["pct_sqrt_vs_observed"])
    add("Sec. 8", "archived frequencies below uniform (%)", "3.0", lambda: kcx()["pct_observed_vs_uniform"])
    add("Table 11", "RapidRide months", "50", lambda: kc()["monthly_n"])
    add("Table 11", "RapidRide saving across months (%)", "2.1", lambda: kc()["monthly_pct_sqrt_vs_uniform"])
    return C


def compare(paper: str, value: float) -> tuple[str, bool]:
    s = paper.replace(",", "")
    dec = len(s.split(".")[1]) if "." in s else 0
    shown = f"{value:,.{dec}f}"
    return shown, shown.replace(",", "") == f"{float(s):.{dec}f}"


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--quick", action="store_true", help="skip the brute-force check in code/verify.py")
    ap.add_argument("--check-only", action="store_true", help="only compare, using the logs of an earlier run")
    a = ap.parse_args()
    t0 = time.time()
    if not a.check_only:
        run_steps(a.quick)
    rows, n_fail = [], 0
    for ex, q, paper, f in checks():
        try:
            shown, ok = compare(paper, float(f()))
        except (FileNotFoundError, ValueError, KeyError, IndexError, AttributeError) as e:
            if a.quick and "verify" in str(e):
                rows.append((ex, q, paper, "skipped (--quick)", "-")); continue
            shown, ok = f"error: {e}", False
        if paper == "1" and ok:
            paper, shown = "yes", "yes"
        n_fail += not ok
        rows.append((ex, q, paper, shown, "PASS" if ok else "FAIL"))
    md = ["# Paper check", "",
          "Every number quoted in the paper that the code computes, against the value reproduced by "
          "`python reproduce_all.py`, rounded to the precision the paper prints.", "",
          f"**{len(rows) - n_fail} of {len(rows)} checks pass.**", "",
          "| Exhibit | Quantity | Paper | Reproduced | |", "|---|---|---:|---:|---|"]
    md += [f"| {ex} | {q} | {p} | {r} | {s} |" for ex, q, p, r, s in rows]
    (ROOT / "results" / "paper_check.md").write_text("\n".join(md) + "\n")
    for ex, q, p, r, s in rows:
        if s != "PASS":
            print(f"  {s:4s} {ex:20s} {q}: paper {p}, reproduced {r}")
    print(f"\n{len(rows) - n_fail} of {len(rows)} paper checks pass; table in results/paper_check.md, "
          f"figures in results/figures/ ({time.time() - t0:.0f} s)")
    sys.exit(1 if n_fail else 0)


if __name__ == "__main__":
    main()

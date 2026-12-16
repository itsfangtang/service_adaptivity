"""Cross-check of the 2019-2026 monthly demand index (Figure 1, main plot).

data/BART/monthly_index.csv is the monthly weekday-ridership index plotted in Figure 1
(2019 = 100), taken from BART's monthly ridership reports. For every month that the hourly
OD archive also covers (Oct 2019 - Apr 2025) this script recomputes the index from
data/BART/demand.csv.gz: mean weekday systemwide boardings (same-station records excluded)
divided by the Oct-Dec 2019 mean, the only 2019 months in the archive. The base therefore
differs slightly from the reports' calendar-2019 base, so agreement within about 2 index
points is expected. Points after April 2025 (including June 2026, 51.4%) are beyond the
archive and are reported values only.
Output: code/bart/output/monthly_index_check.csv and .json
"""
from __future__ import annotations

import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent / "output"


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    tot = None
    for ch in pd.read_csv(ROOT / "data" / "BART" / "demand.csv.gz",
                          usecols=["date", "day_type", "origin", "destination", "volume"], chunksize=4_000_000):
        ch = ch[(ch.day_type == "Weekday") & (ch.origin != ch.destination)]
        g = ch.groupby("date").volume.sum()
        tot = g if tot is None else tot.add(g, fill_value=0)
    tot.index = pd.to_datetime(tot.index)
    monthly = tot.groupby(tot.index.to_period("M")).mean()
    base = monthly[monthly.index.year == 2019].mean()
    rep = pd.read_csv(ROOT / "data" / "BART" / "monthly_index.csv")
    rep["archive_index"] = [round(100 * monthly.get(pd.Period(m, "M"), float("nan")) / base, 2) for m in rep.month]
    rep["difference"] = (rep.archive_index - rep.weekday_demand_index_2019eq100).round(2)
    rep.to_csv(OUT / "monthly_index_check.csv", index=False)
    both = rep.dropna(subset=["archive_index"])
    trough = rep.loc[rep.weekday_demand_index_2019eq100.idxmin()]
    res = {
        "months_compared": int(len(both)),
        "max_abs_difference_index_points": float(both.difference.abs().max()),
        "trough_month": trough.month, "trough_index": float(trough.weekday_demand_index_2019eq100),
        "trough_index_from_archive": float(trough.archive_index),
        "latest_month": rep.month.iloc[-1], "latest_index": float(rep.weekday_demand_index_2019eq100.iloc[-1]),
    }
    json.dump(res, open(OUT / "monthly_index_check.json", "w"), indent=2)
    print(both[["month", "weekday_demand_index_2019eq100", "archive_index", "difference"]].to_string(index=False))
    print(f"trough {res['trough_month']}: {res['trough_index']:.1f}% (archive {res['trough_index_from_archive']:.1f}%); "
          f"latest {res['latest_month']}: {res['latest_index']:.1f}% (paper: 6.5% and 51.4%); "
          f"max |difference| over {res['months_compared']} months = {res['max_abs_difference_index_points']:.2f} points")


if __name__ == "__main__":
    main()

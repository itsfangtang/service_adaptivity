"""Figure 1: BART demand and service on three timescales.

Main plot (years): data/BART/monthly_index.csv and data/BART/frequency_levels.csv.
Callouts (days, hours): the 123 weekdays of the analysis window, from
code/bart/output/weekday_day_hour_demand.csv (written by code/bart/bart_observed_demand.py).
"""
import datetime as dt

import matplotlib
import numpy as np
import pandas as pd

matplotlib.use("Agg")
import matplotlib.dates as mdates  # noqa: E402
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import ConnectionPatch, FancyArrowPatch  # noqa: E402

from _paths import CODE, OUT, ROOT  # noqa: E402

plt.rcParams.update({"font.family": ["Arial", "DejaVu Sans"], "font.size": 11, "axes.linewidth": 0.9})
YEL, BLU, RED, GRY, PUR, LRED = "#e0a100", "#1f63b4", "#c62d2d", "#8a8a8a", "#5b4a9b", "#f1b8b8"


def decimal_year(s):
    d = pd.Timestamp(s)
    return d.year + (d.day_of_year - 1) / (366 if d.is_leap_year else 365)


idx = pd.read_csv(ROOT / "data" / "BART" / "monthly_index.csv")
dm = idx[["decimal_year", "weekday_demand_index_2019eq100"]].to_numpy()
fl = pd.read_csv(ROOT / "data" / "BART" / "frequency_levels.csv")
xs = [decimal_year(s) for s in fl.start] + [2027.0]
both_y = fl.frequency_index_both_lines.fillna(fl.frequency_index_yellow_line).tolist()
yl = np.array(list(zip(xs, both_y + [both_y[-1]])))
ot = np.array(list(zip(xs, fl.frequency_index_other_lines.fillna(0).tolist() + [fl.frequency_index_other_lines.iloc[-1]])))

mat = pd.read_csv(CODE / "bart" / "output" / "weekday_day_hour_demand.csv", index_col=0)
h = np.array([int(c) for c in mat.columns])
m = mat.mean().to_numpy(); p10 = mat.quantile(0.10).to_numpy(); p90 = mat.quantile(0.90).to_numpy()
dates = [dt.date.fromisoformat(s) for s in mat.index]
daily = mat.sum(axis=1).to_numpy() / 1000
roll = np.convolve(daily, np.ones(5) / 5, mode="valid"); rd = dates[2:-2]

fig, A = plt.subplots(figsize=(10.6, 7.6))
TOP = 330
split = decimal_year(fl.start.iloc[-1])          # 11 Sep 2023 redistribution
both = yl[yl[:, 0] <= split + 1e-9]; y2 = yl[yl[:, 0] >= split - 1e-9]; o2 = ot[ot[:, 0] >= split - 1e-9]
w0, w1 = 2024 + 274 / 366, 2025 + 90 / 365          # 1 Oct 2024, 1 Apr 2025
for t in range(0, 161, 20): A.plot([2019, 2027], [t, t], color="0.92", lw=0.8, zorder=0)
A.fill_between([w0, w1], 0, 160, color="0.82", lw=0, zorder=0.5)
A.step(both[:, 0], both[:, 1], where="post", color=PUR, lw=2.4, ls=(0, (6, 2, 1.5, 2)), label="Frequency, both lines")
A.plot([split, split], [100, 150], color=YEL, lw=2.4); A.plot([split, split], [100, 75], color=BLU, lw=2.4, ls=(0, (1.2, 1.2)))
A.step(y2[:, 0], y2[:, 1], where="post", color=YEL, lw=2.8, ls=(0, (5, 2)), label="Frequency, Yellow Line")
A.step(o2[:, 0], o2[:, 1], where="post", color=BLU, lw=2.4, ls=(0, (1.2, 1.2)), label="Frequency, other lines")
A.plot(dm[:, 0], dm[:, 1], color=RED, lw=2.0, marker="o", ms=5, label="Weekday demand", zorder=3)
for x, lab in [(2020.268, "Apr 2020"), (2021.584, "Aug 2021"), (2023.693, "Sep 2023"), (2026.606, "Aug 2026")]:
    A.plot([x, x], [0, 160], color=GRY, lw=0.8, ls=":")
    A.text(x, 162, lab, ha="center", va="bottom", fontsize=10, color="0.3")
A.annotate("Trough 6.5%", xy=(2020.287, 6.53), xytext=(2020.55, 26), fontsize=10, color=RED, arrowprops=dict(arrowstyle="-", lw=0.8, color=RED))
A.annotate("June 2026: 51.4%", xy=(dm[-1, 0], dm[-1, 1]), xytext=(2025.55, 64), fontsize=10, color=RED, arrowprops=dict(arrowstyle="-", lw=0.8, color=RED))
A.text(2021.0, 112, "4 frequency levels\nin 7 years", fontsize=10.5, color=PUR, ha="center", va="bottom", style="italic")
A.text((w0 + w1) / 2, 4, "OD\nwindow", fontsize=9, color="0.25", ha="center", va="bottom")
A.set_xlim(2019, 2027); A.set_ylim(0, TOP); A.set_xticks(range(2019, 2028)); A.set_yticks(range(0, 161, 20))
A.spines["left"].set_bounds(0, 160); A.spines["top"].set_visible(False); A.spines["right"].set_visible(False)
A.set_xlabel("Year"); A.set_ylabel("Index (2019 = 100)", y=0.25)
A.legend(loc="upper center", bbox_to_anchor=(0.5, -0.09), ncol=4, frameon=False, fontsize=10.5)

# ---- callout 1: days in the OD window (placed right, above the shaded window)
D = A.inset_axes([0.545, 0.60, 0.42, 0.37])
D.plot(dates, daily, color=GRY, lw=0.7, marker="o", ms=2.6, alpha=0.8, label="Weekday total")
D.plot(rd, roll, color=RED, lw=2.0, label="5-day mean")
D.set_ylim(60, 235); D.set_xlim(dt.date(2024, 9, 29), dt.date(2025, 4, 3))
D.xaxis.set_major_locator(mdates.MonthLocator()); D.xaxis.set_major_formatter(mdates.DateFormatter("%b"))
D.yaxis.tick_right(); D.yaxis.set_label_position("right"); D.set_ylabel("Boardings per day\n(thousand)", fontsize=10); D.tick_params(labelsize=9.5)
D.set_title("Days: 123 weekdays, 1 Oct 2024 – 1 Apr 2025", fontsize=10.5, loc="left", pad=4)
D.annotate("Thanksgiving", xy=(dt.date(2024, 11, 27), 141), xytext=(dt.date(2024, 10, 20), 95), fontsize=9, arrowprops=dict(arrowstyle="-", lw=0.6))
D.annotate("Year-end holidays", xy=(dt.date(2024, 12, 24), 78), xytext=(dt.date(2025, 1, 12), 82), fontsize=9, va="center", arrowprops=dict(arrowstyle="-", lw=0.6))
D.legend(loc="upper right", ncol=2, frameon=False, fontsize=9)
D.yaxis.grid(True, color="0.92"); D.set_axisbelow(True); D.set_facecolor("white")
for xa, corner in [(w0, 0), (w1, 1)]:
    A.add_artist(ConnectionPatch(xyA=(xa, 160), coordsA=A.transData, xyB=(corner, 0), coordsB=D.transAxes, color="0.5", lw=0.8, ls="--", zorder=0.8))

# ---- callout 2: hours of the average weekday, with departure shares
Hh = A.inset_axes([0.065, 0.60, 0.39, 0.37])
S = m.sum(); share = m / S * 100; lo = p10 / S * 100; hi = p90 / S * 100
sq = np.sqrt(m) / np.sqrt(m).sum() * 100
Hh.fill_between(h, lo, hi, color=RED, alpha=0.16, lw=0, label="Demand, 10–90th pct.")
Hh.plot(h, share, color=RED, lw=2, marker="o", ms=3.5, label="Demand, mean")
Hh.step(np.r_[h - 0.5, h[-1] + 0.5], np.r_[sq, sq[-1]], where="post", color=BLU, lw=2, label="Departures, square root")
Hh.plot([4.5, 23.5], [100 / len(h)] * 2, color="0.2", lw=1.3, ls=(0, (4, 2)), label="Departures, uniform")
Hh.set_xlim(4.5, 23.5); Hh.set_xticks([5, 8, 12, 17, 20, 23]); Hh.set_ylim(0, 18); Hh.set_yticks([0, 5, 10, 15])
Hh.set_xlabel("Hour of day", fontsize=10, labelpad=1); Hh.set_ylabel("Share of daily\ntotal (%)", fontsize=10); Hh.tick_params(labelsize=9.5)
Hh.set_title("Hours: the average weekday in that window", fontsize=10.5, loc="left", pad=4)
Hh.legend(loc="upper left", frameon=False, fontsize=8.2, ncol=2, columnspacing=0.6, handlelength=1.5, borderaxespad=0.3)
Hh.text(12.2, 1.0, "square-root rule:\n8.7% less modeled waiting", fontsize=9, color=BLU, ha="center")
Hh.yaxis.grid(True, color="0.92"); Hh.set_axisbelow(True); Hh.set_facecolor("white")
A.add_artist(FancyArrowPatch(posA=(0.543, 0.70), posB=(0.458, 0.70), transform=A.transAxes, arrowstyle="-|>", mutation_scale=14, color="0.35", lw=1.2))
A.text(0.5005, 0.715, "average\nweekday", transform=A.transAxes, ha="center", va="bottom", fontsize=9, color="0.3")
fig.savefig(OUT / "fig01_three_timescales.png", dpi=220, bbox_inches="tight", pad_inches=0.08)
print("sqrt reduction %.2f%%" % (100 * (1 - np.sqrt(m).sum() ** 2 / (len(m) * m.sum()))))

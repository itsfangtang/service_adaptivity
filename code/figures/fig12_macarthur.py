"""Figure 12: uniform and square-root dispatch of 24 departures at MacArthur, weekday morning 05:00-09:00.
Arrival rates: mean weekday hourly boardings at MacArthur in the analysis window, from
code/bart/output/macarthur_MCAR.json (code/bart/bart_macarthur.py). Every departure carries everyone waiting.
Prints the waiting under each schedule (paper: 81.8 and 66.7 passenger-hours, 18.4%)."""
import json

import numpy as np

from _paths import CODE, OUT
from _style import K, plt

rates = json.load(open(CODE / "bart" / "output" / "macarthur_MCAR.json"))["rates_pax_per_h_05_08"]
t0, T, ndep = 5.0, 9.0, 24


def A(t):
    t = np.atleast_1d(np.asarray(t, float)); out = np.zeros_like(t)
    for k, r in enumerate(rates):
        out += r * np.clip(t - (t0 + k), 0, 1)
    return out


def waiting(deps):
    w, prev = 0.0, t0
    for d in sorted(deps):
        tt = np.linspace(prev, d, 400); w += np.trapezoid(A(tt) - A(prev), tt); prev = d
    return w


uni = t0 + np.arange(1, ndep + 1) * (T - t0) / ndep
tt = np.linspace(t0, T, 4001); lam = np.zeros_like(tt)
for k, r in enumerate(rates):
    lam[(tt >= t0 + k) & (tt < t0 + k + 1)] = r
lam[-1] = rates[-1]
S = np.concatenate([[0], np.cumsum(np.sqrt(lam[1:]) * np.diff(tt))]); S /= S[-1]
sq = np.interp(np.arange(1, ndep + 1) / ndep, S, tt); sq[-1] = T
wu, ws = waiting(uni), waiting(sq)
print(f"uniform waiting {wu:.1f}, square-root waiting {ws:.1f}, saving {100 * (1 - ws / wu):.1f}%")

fig, axes = plt.subplots(1, 2, figsize=(7.2, 3.1), sharey=True)
for ax, deps, ttl, w in ((axes[0], uni, "(a) Uniform 10-minute dispatch", wu), (axes[1], sq, "(b) Square-root dispatch", ws)):
    ts = np.linspace(t0, T, 801); ax.plot(ts, A(ts), color=K, lw=1.3, label="cumulative arrivals A(t)")
    xs, ys = [t0], [0.0]
    for d in deps:
        xs += [d, d]; ys += [ys[-1], float(A(d)[0])]
    ax.plot(xs, ys, color="0.35", lw=1.0, ls="--", label="cumulative boardings D(t); each step is a departure")
    ax.fill_between(ts, np.interp(ts, xs, ys), A(ts), color="0.8", lw=0, label="waiting (area between the curves)")
    ax.text(0.04, 0.93, f"{ttl}\nwaiting = {w:.1f} passenger-hours", transform=ax.transAxes, va="top", fontsize=8)
    ax.set_xticks([5, 6, 7, 8, 9]); ax.set_xticklabels(["05:00", "06:00", "07:00", "08:00", "09:00"]); ax.set_xlabel("time of day")
    ax.set_xlim(t0, T); ax.set_ylim(0, 1000)
axes[0].set_ylabel("cumulative passengers")
h, l = axes[0].get_legend_handles_labels()
fig.legend(h, l, loc="lower center", ncol=3, fontsize=7.5, bbox_to_anchor=(0.5, -0.01))
fig.tight_layout(rect=(0, 0.07, 1, 1)); fig.savefig(OUT / "fig12_macarthur.png")

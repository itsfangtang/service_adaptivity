"""Figure 9: gross cost J(m) with exactly m stages, and net cost with a transition charge."""

import json, numpy as np, matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
from pathlib import Path
from _paths import CODE, OUT
C = json.load(open(CODE / "curves.json"))
plt.rcParams.update({"font.family": "Arial", "font.size": 11, "mathtext.fontset": "custom",
                     "mathtext.rm": "Arial", "mathtext.it": "Arial:italic"})
def hull(J):
    pts = list(zip(range(1, len(J) + 1), J)); h = []
    for p in pts:
        while len(h) >= 2 and (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) >= (p[1] - h[-2][1]) * (h[-1][0] - h[-2][0]):
            h.pop()
        h.append(p)
    return [p[0] for p in h]
COL = {1: "#9a9a9a", 10: "#2a7ab9", 20: "#3aa63a", 30: "#d9302c"}
m = np.arange(1, 9)
fig, ax = plt.subplots(1, 3, figsize=(13, 4.6))
for k, (key, title) in enumerate([("cE1", r"(a) $c_E$ = 1 per unused space"), ("cE0", r"(b) $c_E$ = 0")]):
    a = ax[k]
    for d in (1, 10, 20, 30):
        J = np.array(C[f"{key}_day{d}"]["J"]) / 1000; on = hull(list(J))
        a.plot(m, J, "-", color=COL[d], lw=1.8, zorder=2, label=f"day {d}")
        for mm, jj in zip(m, J):
            a.plot(mm, jj, "o", ms=10, zorder=3, mec=COL[d], mew=1.6, mfc=COL[d] if mm in on else "white")
        print(key, d, "off hull:", [mm for mm in m if mm not in on])
    a.set_title(title); a.set_ylabel("J(m), thousand cost units")
    if k == 0: a.legend(loc="upper right", frameon=True, edgecolor="0.3", borderpad=0.8, labelspacing=1.0)
J10 = np.array(C["cE1_day10"]["J"])
for chi, st, col, lab in [(3000, "-", "black", None), (1500, "--", COL[10], None), (300, ":", COL[20], None)]:
    N = (J10 + chi * (m - 1)) / 1000; b = int(np.argmin(N))
    ax[2].plot(m, N, st, color=col, lw=1.8, marker="o", ms=10, label=rf"$\chi_W$ = {chi}")
    ax[2].plot(m[b], N[b], "o", color=col, ms=16)
    ax[2].text(m[b], N[b] - 1.0, f"m = {m[b]}", color=col, style="italic", fontsize=12, ha="center", va="top")
ax[2].set_title(r"(c) Net cost, day 10, $c_E$ = 1"); ax[2].set_ylabel(r"J(m) + $\chi_W$(m − 1), thousand")
ax[2].legend(loc="upper left", frameon=True, edgecolor="0.3", borderpad=0.8, labelspacing=1.0)
ax[2].set_ylim(10.3, 33)
for a in ax:
    for l in a.lines: l.set_clip_on(False)
    a.set_xticks(m); a.set_xlim(1, 8); a.set_xlabel("Implemented stages, m", style="italic")
    a.yaxis.grid(True, color="0.9", lw=1.2); a.set_axisbelow(True)
fig.tight_layout(w_pad=2.5); fig.savefig(OUT / "fig09_cost_curves.png", dpi=220)

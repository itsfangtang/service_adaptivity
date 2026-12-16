"""Figure 5: ordinary waiting with sufficient capacity, modeled day 1, 08:00-09:00.
Prints the hourly waiting for 15- and 10-minute headways (paper: 137.4 and 91.6 passenger-hours)."""
import numpy as np

from _paths import CODE, OUT
from _style import FULL, GL, K, plt, tag, xlab
from evloader import KAPPA

lam = np.load(CODE / "demand.npy")[0][8]          # 1,099.3 passengers/h on modeled day 1, 08:00-09:00
cap = KAPPA * 6                                    # 337.5 spaces per six-car departure
fig, axs = plt.subplots(1, 2, figsize=(FULL, 2.55), sharey=True)
for ax, f, let in ((axs[0], 4, "a"), (axs[1], 6, "b")):
    H = 60 / f; tt = np.linspace(0, 60, 1201); A = lam * tt / 60
    deps = np.arange(H, 60 + 1e-6, H); Dv = np.zeros_like(tt); C = np.zeros_like(tt)
    for x in deps:
        Dv[tt >= x - 1e-9] = lam * x / 60; C[tt >= x - 1e-9] += cap
    ax.fill_between(tt, Dv, A, color=GL, lw=0)
    ax.plot(tt, A, color=K, lw=1.0); ax.step(tt, Dv, where="post", color=K, lw=1.2)
    ax.step(tt, C, where="post", color=K, lw=0.7, ls=(0, (1.2, 1.6)))
    print(f"{int(H)}-minute headway: waiting {lam / (2 * f):.1f} passenger-hours")
    ax.text(0.04, 0.93, f"{int(H)}-minute headway\nWaiting = {lam / (2 * f):.1f} pass-hr", transform=ax.transAxes, va="top", fontsize=7.5)
    ax.set_xlim(0, 60); ax.set_ylim(0, 2100); ax.set_xticks(range(0, 61, 10 if f == 6 else 15)); xlab(ax, "Time after 08:00 (min)", let)
tag(axs[0], "Arrivals", (37, lam * 37 / 60), (27, 1150), ha="right")
tag(axs[0], "Boardings", (52, lam * 45 / 60), (54, 470), ha="center")
tag(axs[1], "Capacity offered", (45, 1350), (33, 1650), ha="right")
axs[0].set_ylabel("Cumulative passengers or spaces")
fig.tight_layout(w_pad=1.2); fig.savefig(OUT / "fig05_ordinary_waiting.png")

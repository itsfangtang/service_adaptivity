"""Figure 8: keep (a) or switch (b) from the same state just after 08:00 on modeled day 10 (plan A).
Prints the queue carried in (paper: 419.8) and, per branch, the 08-09 waiting and the queue at 09:00
(paper: keep 831.9 / 906.5, switch 494.4 / 231.5)."""
import numpy as np

from _paths import CODE, OUT
from _style import FULL, GD, GL, K, plt, tag, xlab
from evloader import KAPPA, run_plan, simulate_segment

lam = np.load(CODE / "demand.npy")[9]; w = dict(c0=1, cQ=1, cE=1, c_op=2)
q8, ld8, _ = run_plan(lam, [(0, (2, 8)), (6, (4, 6))], w, 0, 8)
print(f"queue carried into 08:00: {q8:.1f}")
fig, axs = plt.subplots(1, 2, figsize=(FULL, 2.55), sharey=True)
for ax, f, let, lab in ((axs[0], 4, "a", "Keep 15-minute headway"), (axs[1], 6, "b", "Switch to 10-minute headway")):
    q9, _, c, _ = simulate_segment(lam, 8, 9, q8, ld8, (f, 6), w); W = c["wait0"] + c["waitQ"]
    print(f"{lab}: waiting 08-09 {W:.1f} passenger-hours, left at 09:00 {q9:.1f}")
    tt = np.linspace(0, 60, 3601); A = q8 + lam[8] * tt / 60; Dv = np.zeros_like(tt); D0 = np.full_like(tt, q8); cum = 0.0
    for x in np.arange(60 / f, 60 + 1e-6, 60 / f):
        Ax = q8 + lam[8] * x / 60; cum = min(Ax, cum + KAPPA * 6); Dv[tt >= x - 1e-9] = cum; D0[tt >= x - 1e-9] = Ax
    ax.fill_between(tt, np.maximum(D0, Dv), A, color=GL, lw=0)
    ax.fill_between(tt, Dv, np.maximum(D0, Dv), facecolor="white", hatch="//////", edgecolor=GD, lw=0)
    ax.plot(tt, A, color=K, lw=1.0); ax.step(tt, Dv, where="post", color=K, lw=1.2)
    ax.annotate("", xy=(61.5, A[-1]), xytext=(61.5, Dv[-1]), arrowprops=dict(arrowstyle="<->", lw=0.6), annotation_clip=False)
    ax.text(0.97, 0.05, f"{lab}\nWaiting = {W:.1f} pass-hr\nLeft at 09:00 = {q9:.1f}", transform=ax.transAxes, ha="right", va="bottom",
            fontsize=7.5, bbox=dict(fc="white", ec="none", pad=0.8))
    ax.set_xlim(0, 60); ax.set_xticks(range(0, 61, 15)); xlab(ax, "Time after 08:00 (min)", let)
tag(axs[0], r"Ordinary waiting $P^0$", (6, 470), (3, 1900)); tag(axs[0], r"Backlog waiting $Q$", (10, 200), (4, 1500))
axs[0].set_ylabel("Cumulative passengers")
fig.tight_layout(w_pad=1.2); fig.savefig(OUT / "fig08_branch.png")

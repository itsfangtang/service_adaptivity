"""Figure 4: (a) one day of the hand-traceable example, arrivals and capacity rate; (b) the day-time plane:
plan A (M=3) on days 1-3, a plan change j: 0 -> 1, plan C (M=4) from day 4."""
from _paths import OUT
from _style import FULL, GD, GL, K, plt, tag, xlab

fig, axs = plt.subplots(1, 2, figsize=(FULL, 2.6), gridspec_kw=dict(width_ratios=[1, 1.08]))
ax = axs[0]
ax.step([0, 6, 12, 20, 24], [4, 24, 6, 2, 2], where="post", color=K, lw=1.1)
ax.step([0, 8, 16, 24], [10, 20, 10, 10], where="post", color=K, lw=1.1, ls=(0, (5, 2.5)))
ax.plot([8, 16], [0.7, 0.7], "o", color=K, ms=3.5, clip_on=False)
tag(ax, r"$\lambda(t)$", (10, 24), (10.5, 27.5)); tag(ax, r"$\mu(t)$", (14, 20), (14.5, 23.5))
tag(ax, "Transitions", (16, 0.9), (17.6, 14.0))
ax.set_xlim(0, 24); ax.set_ylim(0, 30); ax.set_xticks(range(0, 25, 4)); ax.set_ylabel("Flow rate (pass/hr)"); xlab(ax, "Hour of day", "a")
ax = axs[1]
for d in range(1, 8):
    ax.add_patch(plt.Rectangle((0, d - 0.3), 24, 0.6, facecolor=(GL if d <= 3 else "white"), edgecolor=GD, lw=0.4))
    for x in ((6, 20) if d <= 3 else (6, 8, 20)):
        ax.plot(x, d, "o", ms=3.6, mfc=(K if d <= 3 else "white"), mec=K, mew=0.8)
ax.axhline(3.5, color=K, lw=1.4)
ax.text(24.5, 3.5, r"Plan change, $j$: 0$\to$1", fontsize=7.5, va="center")
ax.text(24.5, 2.0, r"Plan A, $M$=3", fontsize=7.5, va="center"); ax.text(24.5, 5.5, r"Plan C, $M$=4", fontsize=7.5, va="center")
ax.text(6, 0.35, r"$i$=1", fontsize=7.5, ha="center"); ax.text(20, 0.35, r"$i$=2", fontsize=7.5, ha="center")
ax.set_xlim(0, 24); ax.set_ylim(7.6, 0.0); ax.set_xticks([0, 6, 8, 12, 20, 24]); ax.set_yticks(range(1, 8))
ax.set_ylabel("Day, $d$"); xlab(ax, "Hour of day", "b")
fig.tight_layout(w_pad=1.2); fig.savefig(OUT / "fig04_toy_plane.png")

"""Figure 3: two clocks, one coupled problem (24th St Mission).

(a) Observed hourly boardings at 24th St Mission, Monday-Thursday 2-5 October 2023, against the
    capacity rate of two modeled daily plans: plan A (4 stages) on days 1-2, plan B (6 stages) from day 3.
(b) Observed cumulative arrivals at 24th St Mission on Tuesday 8 October 2019 against boardings
    under modeled plan A (event-based, FIFO, capacity kappa*n per departure). Arrivals exceed the
    capacity of the action in force from 08:00, so a backlog forms and is carried forward.
Input: code/bart/output/fig03_fig06_24th_profiles.csv (code/bart/bart_24th_profiles.py).
The archive starts at 05:00, so hours 00-04 are not drawn. Capacities and boardings are modeled.
"""
import numpy as np
import pandas as pd

from _paths import CODE, OUT
from _style import C, plt
from evloader import KAPPA

prof = pd.read_csv(CODE / "bart" / "output" / "fig03_fig06_24th_profiles.csv")
prof = prof[prof.variant == prof.variant.iloc[0]].set_index("date")
hours = np.array([int(c) for c in prof.columns if c != "variant"])
PLAN_A = [(0, 6, 2, 8), (6, 8, 3, 6), (8, 20, 4, 6), (20, 24, 2, 8)]                                  # (start, end, f, n)
PLAN_B = [(0, 6, 2, 8), (6, 7, 3, 6), (7, 10, 4, 8), (10, 16, 3, 6), (16, 19, 4, 8), (19, 24, 2, 8)]


def mu(plan, t):
    return np.array([next(f * KAPPA * n for a, b, f, n in plan if a <= x < b or (x == 24 and b == 24)) for x in t])


fig = plt.figure(figsize=(8.0, 9.0))
ax = fig.add_axes([-0.08, 0.40, 1.16, 0.62], projection="3d"); ax.view_init(elev=24, azim=-58)
ax.set_box_aspect((2.6, 1.6, 1.1))
days = ["2023-10-02", "2023-10-03", "2023-10-04", "2023-10-05"]
tt = np.linspace(0, 24, 961)
for d, day in enumerate(days, start=1):
    lam = prof.loc[day, [str(h) for h in hours]].to_numpy(float)
    xs = np.r_[hours, hours[-1] + 1]; ys = np.r_[lam, lam[-1]]
    ax.plot(np.repeat(xs, 2)[1:-1], [d] * (2 * len(xs) - 2), np.repeat(ys, 2)[:-2], color="k", lw=1.2)
    plan = PLAN_A if d <= 2 else PLAN_B
    ax.plot(tt, [d] * len(tt), mu(plan, tt), color="0.5", lw=1.8)
    if d in (1, 3):
        for a, b, f, n in plan:
            ax.text((a + b) / 2, d, f * KAPPA * n + 120, f"({f},{n})", fontsize=8, ha="center", color="0.25")
ax.plot([0, 24], [2.5, 2.5], [0, 0], color="k", lw=0.8, ls="--")
ax.set_xlim(0, 24); ax.set_ylim(1, 4); ax.set_zlim(0, 2200)
ax.set_xticks([0, 6, 12, 18, 24]); ax.set_yticks([1, 2, 3, 4]); ax.set_yticklabels(["Mon\n10-02", "Tue\n10-03", "Wed\n10-04", "Thu\n10-05"])
ax.set_xlabel("within-day time t (h)", labelpad=6); ax.set_ylabel("day d", labelpad=16); ax.set_zlabel("passengers / h", labelpad=6)
ax.tick_params(labelsize=7, pad=1)
for p in (ax.xaxis.pane, ax.yaxis.pane, ax.zaxis.pane):
    p.fill = False
ax.grid(False)
ax.text2D(0.08, 0.93, r"(a) observed arrivals $\lambda_d(t)$ (black) at 24th St Mission, 2-5 Oct 2023; modeled capacity $\mu_d(t)$ (grey)"
             "\ndashed: the daily plan is replaced between day 2 and day 3 (charge $\\chi_D$)", fontsize=8.5, transform=ax.transAxes)

# (b) cumulative curves on Tue 8 Oct 2019 under plan A, event-based
lam = prof.loc["2019-10-08", [str(h) for h in hours]].to_numpy(float)
t0, t1 = 5.0, 12.0
def A(t):
    return sum(r * np.clip(t - h, 0, 1) for h, r in zip(hours, lam) if h < t1)
deps, Dcum, boarded, q = [], [], 0.0, 0.0
tm = int(t0 * 60)                       # integer minutes, so a departure at 08:00 uses the 08:00 action
while True:
    f, n = next((f, n) for a, b, f, n in PLAN_A if a * 60 <= tm < b * 60)
    tm += 60 // f
    if tm > t1 * 60:
        break
    t = tm / 60
    boarded += min(A(t) - boarded, KAPPA * n); deps.append(t); Dcum.append(boarded)
q8 = A(8.0) - max([b for x, b in zip(deps, Dcum) if x <= 8.0] or [0])
ts = np.linspace(t0, t1, 1401); At = np.array([A(x) for x in ts])
Dt = np.array([max([b for x, b in zip(deps, Dcum) if x <= y] or [0]) for y in ts])
ax2 = fig.add_axes([0.1, 0.06, 0.85, 0.32])
ax2.plot(ts, At, "k", lw=1.6, label="arrivals A(t)")
ax2.step(ts, Dt, where="post", color="0.45", lw=1.6, label="boardings D(t)")
ax2.fill_between(ts, Dt, At, color="0.85", lw=0)
ax2.axvline(8, color="0.4", ls=":", lw=0.9); ax2.text(7.25, 300, "stage boundary 08:00", fontsize=9)
ax2.annotate("total waiting $P = P^0 + Q$\n($Q$ carried across)", xy=(8.8, (A(8.8) + np.interp(8.8, ts, Dt)) / 2), xytext=(10.2, 2800),
             fontsize=9, arrowprops=dict(arrowstyle="->", lw=0.8))
ax2.set_xlim(t0, t1); ax2.set_xlabel("within-day time t (h)"); ax2.set_ylabel("cumulative passengers"); ax2.legend(loc="upper left")
ax2.set_title("(b) the carried state under plan A: cumulative arrivals at 24th St Mission, Tue 8 Oct 2019, vs. modeled boardings",
              fontsize=9, loc="left")
fig.savefig(OUT / "fig03_two_clocks.png")
print(f"Tue 8 Oct 2019: cumulative arrivals 05:00-12:00 {A(12.0):,.0f}; left behind after the last departure before 08:00 {q8:.1f}; "
      f"backlog at 12:00 {A(12.0) - Dt[-1]:.1f}")

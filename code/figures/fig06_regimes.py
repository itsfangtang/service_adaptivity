"""Figure 6: the 4 regimes under one unchanged action (modeled day 10, plan A)."""

import numpy as np, matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
from pathlib import Path
from _paths import CODE, OUT
from evloader import KAPPA, cum_arr, run_plan
plt.rcParams.update({"font.family": "Arial", "font.size": 11, "axes.linewidth": 0.9,
                     "mathtext.fontset": "custom", "mathtext.rm": "Arial", "mathtext.it": "Arial:italic"})
lam = np.load(CODE / "demand.npy")[9]
w = dict(c0=1, cQ=1, cE=1, c_op=2)
q6, last6, _ = run_plan(lam, [(0, (2, 8))], w, 0, 6)          # plan A before 06:00
f, n = 4, 6; H = 1 / f; C = KAPPA * n; mu = C * f
t0, t1 = 6.0, 13.0
# departures from 06:00 to 13:00 (headway continues from the last departure)
deps = []; d = last6 + H
while d <= t1 + 1e-9:
    if d > t0 - 1e-9: deps.append(d)
    d += H
Q = q6 - (cum_arr(lam, 6) - cum_arr(lam, last6)); Q = max(Q, 0.0)   # backlog carried at 06:00
A0 = cum_arr(lam, t0); prev = t0
left, unused, boarded = [], [], []
P = q6
for d in deps:
    P += cum_arr(lam, d) - cum_arr(lam, prev); prev = d
    B = min(P, C); boarded.append(B); unused.append(C - B); P -= B; left.append(P)
left = np.array(left); unused = np.array(unused); boarded = np.array(boarded)
deps = np.array(deps)
t_first = deps[np.argmax(left > 1e-9)]                          # first departure leaving passengers behind
tx = next(h for h in range(6, 13) if h > t_first and lam[h] < mu)  # arrivals fall below capacity
k_clear = next(i for i in range(len(deps)) if deps[i] > tx and left[i] < 1e-9)
q_tx = left[np.argmin(abs(deps - tx))]
print(f"q at 06:00 = {q6:.2f}; t_x = {tx}:00; queue at t_x = {q_tx:.2f}; "
      f"clears at {deps[k_clear]:.2f} h, unused there = {unused[k_clear]:.2f}; mu = {mu:.0f}")
tb = deps[left > 1e-9]; tb_start = deps[np.argmax(left > 1e-9)] - H     # backlog starts after this departure
print("first left-behind at", deps[np.argmax(left > 1e-9)])

# ---- plot
tt = np.linspace(t0, t1, 1401)
A = np.array([cum_arr(lam, t) for t in tt]) - A0 + q6       # count from passengers waiting at 06:00
def stair(vals):
    out = np.zeros_like(tt); 
    for d, v in zip(deps, vals): out[tt >= d - 1e-12] += v
    return out
D = stair(boarded)
D0 = np.zeros_like(tt)                                     # boardings if every departure carried everyone
for d in deps: D0[tt >= d - 1e-12] = cum_arr(lam, d) - A0 + q6
D0 = np.minimum(D0, A)
fig, ax = plt.subplots(4, 1, figsize=(10, 7.6), sharex=True,
                       gridspec_kw=dict(height_ratios=[1.2, 1.8, 1.1, 0.8], hspace=0.08))
hh = np.arange(6, 14)
ax[0].step(np.r_[hh[:-1], 13], np.r_[lam[6:13], lam[12]], where="post", color="k", lw=1.8)
ax[0].axhline(mu, color="k", ls="--", lw=1.4)
ax[0].text(7.6, lam[7] + 140, r"$\lambda$", fontsize=13)
ax[0].text(11.2, mu + 90, rf"$\mu$ = {mu:,.0f}", fontsize=11, style="italic")
ax[0].set_ylim(0, 2300); ax[0].set_ylabel("Flow rate\n(pass/hr)")
ax[1].plot(tt, A, color="k", lw=1.6)
ax[1].fill_between(tt, D0, A, color="0.82", lw=0)
ax[1].fill_between(tt, D, D0, facecolor="white", edgecolor="0.25", hatch="////", lw=0)
ax[1].plot(tt, D, color="k", lw=1.0, drawstyle="steps-post")
ax[1].set_ylabel("Cumulative\npassengers")
ax[1].annotate(r"Ordinary waiting $P^0$", xy=(6.55, np.interp(6.55, tt, (A + D0) / 2)), xytext=(6.15, 4200),
               arrowprops=dict(arrowstyle="-", lw=0.8))
ax[1].annotate(r"Backlog waiting $Q$", xy=(9.4, np.interp(9.4, tt, (D + D0) / 2)), xytext=(8.0, 6600),
               arrowprops=dict(arrowstyle="-", lw=0.8))
ax[2].plot(deps, left, "o-", color="k", ms=5, lw=1.2)
ax[2].set_ylabel("Left behind\n(pass)"); ax[2].set_ylim(-40, max(left) * 1.2)
hm = deps[k_clear]; lab = f"{int(hm)}:{int(round((hm % 1) * 60)):02d}"
ax[2].annotate(f"Clears at {lab}", xy=(hm, 0), xytext=(hm - 0.08, max(left) * 0.9), ha="right", arrowprops=dict(arrowstyle="-", lw=0.8))
ax[3].bar(deps, unused, width=0.035, color="k")
ax[3].set_ylabel("Unused\n(spaces)"); ax[3].set_ylim(0, max(unused) * 1.15)
tstart = deps[np.argmax(left > 1e-9)] - H if left[0] < 1e-9 else t0
for a_ in ax:
    for v in (tstart, tx, hm): a_.axvline(v, color="k", ls=":", lw=0.9)
for i, a_ in enumerate(ax): a_.text(0.008, 0.86, f"({'abcd'[i]})", transform=a_.transAxes)
for x, s in [((t0 + tstart) / 2, "Sufficient\ncapacity"), ((tstart + tx) / 2, "Backlog grows"),
             ((tx + hm) / 2, "Backlog clears"), ((hm + t1) / 2, "Capacity\nunused")]:
    ax[0].text(x, 2400, s, ha="center", va="bottom")
ax[3].set_xlim(t0, t1); ax[3].set_xticks(range(6, 14)); ax[3].set_xticklabels([f"{h:02d}:00" for h in range(6, 14)])
ax[3].set_xlabel("Time of day (modeled day 10, plan A: 4 six-car trains/h, $\\mu$ = 1,350 pass/h)")
fig.align_ylabels(ax)
fig.savefig(OUT / "fig06_regimes.png", dpi=250, bbox_inches="tight")

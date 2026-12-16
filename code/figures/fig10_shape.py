"""Figure 10: depth versus shape of a demand shock."""

import numpy as np, json, matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
from pathlib import Path
from _paths import CODE, OUT
hour = np.arange(0, 24, 1/60) + 1/120; dt = 1/60
full = 380 + 2050*np.exp(-0.5*((hour-8)/1.45)**2) + 760*np.exp(-0.5*((hour-13)/3.1)**2) + 2250*np.exp(-0.5*((hour-17.4)/1.65)**2)
mult = np.where((hour>=6)&(hour<10),0.350,np.where((hour>=10)&(hour<15),0.484,np.where((hour>=15)&(hour<19),0.391,0.383)))
def gap(lam, Mmax=6, k=10):
    lb = lam.reshape(-1,k).mean(1); N = len(lb); cs = np.concatenate([[0], np.cumsum(lb)])
    blk = lambda i,j: (j-i)*k*dt*np.sqrt((cs[j]-cs[i])/(j-i))
    F = np.full((Mmax+1,N+1),1e18); F[0,0] = 0
    for m in range(1,Mmax+1):
        for j in range(1,N+1): F[m,j] = min((F[m-1,i]+blk(i,j) for i in range(m-1,j)), default=1e18)
    G = np.sum(np.sqrt(lb))*k*dt
    return np.array([F[m,N]-G for m in range(1,Mmax+1)])
base = gap(full); uni = gap(0.40*full)/base; per = gap(full*mult)/base
print("uniform", np.round(uni,3), "period", np.round(per,3))
plt.rcParams.update({"font.family":"Arial","font.size":11,"mathtext.fontset":"custom","mathtext.rm":"Arial","mathtext.it":"Arial:italic"})
GREY, BLUE, RED = "#8c8c8c", "#4a6fae", "#c0504d"
fig, ax = plt.subplots(1, 2, figsize=(11, 3.9))
ax[0].plot(hour, full, color=GREY, lw=2, label="full-recovery profile (modeled)")
ax[0].plot(hour, 0.40*full, color=BLUE, lw=2, label="uniform factor 0.40")
ax[0].plot(hour, full*mult, color=RED, lw=2, label="period factors 0.35/0.48/0.39/0.38")
ax[0].set_xlabel("Hour of day"); ax[0].set_ylabel("Arrivals, passengers/h")
ax[0].set_title("(a) Two shocks of similar size", loc="left"); ax[0].set_xticks(range(0,25,4)); ax[0].set_xlim(0,24); ax[0].set_ylim(0,4000)
ax[0].legend(fontsize=9.5, loc="upper left", frameon=True, edgecolor="0.3")
M = np.arange(1,7); w = 0.38
ax[1].bar(M-w/2, uni, w, color=BLUE, label="uniform factor 0.40")
ax[1].bar(M+w/2, per, w, color=RED, label="period factors")
ax[1].axhline(np.sqrt(0.40), color=BLUE, ls=":", lw=1.2)
ax[1].text(0.55, np.sqrt(0.40)+0.015, r"$\sqrt{0.40}$", color=BLUE, fontsize=10)
ax[1].set_xlabel("Stages $m$"); ax[1].set_ylabel("Stage loss relative to full profile")
ax[1].set_ylim(0, 0.8); ax[1].set_xticks(M); ax[1].set_title("(b) Stage loss with optimal boundaries", loc="left")
ax[1].legend(fontsize=9.5, loc="upper right", frameon=True, edgecolor="0.3")
for a in ax: a.spines[["top","right"]].set_visible(False)
fig.tight_layout(); fig.savefig(OUT / "fig10_shape.png", dpi=250)

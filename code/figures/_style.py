"""Common figure style: black line art, boxed axes with inward ticks, Arial (DejaVu Sans if Arial is missing)."""
import logging

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

logging.getLogger("matplotlib.font_manager").setLevel(logging.ERROR)
K, GL, GD = "black", "0.86", "0.45"
plt.rcParams.update({
    "font.family": "sans-serif", "font.sans-serif": ["Arial", "Helvetica", "DejaVu Sans"],
    "mathtext.fontset": "custom", "mathtext.rm": "Arial", "mathtext.it": "Arial:italic", "mathtext.fallback": "stixsans",
    "font.size": 8, "axes.labelsize": 8, "xtick.labelsize": 7.5, "ytick.labelsize": 7.5, "legend.fontsize": 7.5,
    "legend.frameon": False, "axes.linewidth": 0.8, "xtick.direction": "in", "ytick.direction": "in",
    "xtick.major.size": 3.5, "ytick.major.size": 3.5, "lines.linewidth": 1.0, "hatch.linewidth": 0.5,
    "savefig.dpi": 250, "savefig.bbox": "tight", "savefig.pad_inches": 0.03,
})
FULL = 6.5
C = dict(black="#000000", blue="#1f63b4", sky="#56B4E9", red="#c62d2d", orange="#E69F00", grey="#7F7F7F")


def xlab(ax, text, letter=None):
    ax.set_xlabel(text + (f"\n({letter})" if letter else ""), linespacing=1.6)


def tag(ax, text, xy, xytext, ha="left", va="center", size=7.5):
    """Direct label with a thin leader line."""
    ax.annotate(text, xy=xy, xytext=xytext, fontsize=size, ha=ha, va=va,
                arrowprops=dict(arrowstyle="-", lw=0.5, color=K, shrinkA=0, shrinkB=1))

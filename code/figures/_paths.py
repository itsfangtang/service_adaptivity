"""Shared paths for the figure scripts: model code in code/, figures to results/figures/."""
import sys
from pathlib import Path

CODE = Path(__file__).resolve().parents[1]
ROOT = CODE.parent
OUT = ROOT / "results" / "figures"
OUT.mkdir(parents=True, exist_ok=True)
for p in (CODE, CODE / "bart"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

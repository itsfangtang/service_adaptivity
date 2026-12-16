"""The paper's analysis window, read directly from the hourly OD archive.

The paper's BART statistics use the 174 archived dates from 1 October 2024 to
1 April 2025 (123 of them weekdays). Earlier releases shipped this slice as a
separate 158 MB file (data/BART/GMNS/OD_demand_td.csv); it was row-for-row
identical to the date filter below, so it is now built on the fly (about 10 s).
"""
from __future__ import annotations

from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
ARCHIVE = ROOT / "data" / "BART" / "demand.csv.gz"
START, END = "2024-10-01", "2025-04-01"


def read_window(usecols: list[str] | None = None) -> pd.DataFrame:
    """Rows of demand.csv.gz dated START..END inclusive, in archive order."""
    if usecols is not None and "date" not in usecols:
        usecols = ["date", *usecols]
    parts = [ch[(ch.date >= START) & (ch.date <= END)]
             for ch in pd.read_csv(ARCHIVE, usecols=usecols, chunksize=4_000_000)]
    return pd.concat(parts, ignore_index=True)

# Phoenix monthly experiment

Origin-only monthly boardings → production-constrained gravity OD → monthly Newell check.

```
# from repo package root
python code/phoenix/phoenix_monthly_experiment.py
```

(Uses the machine’s `pandas`/`numpy`/`matplotlib` environment.)

## Inputs
- `data/Phoenix/boardings-by-station-database---fy09-to-present-1738184335.xlsx`
- `data/Phoenix/GTFS/stops.txt` (coordinates)
- `data/Phoenix/GMNS/` (network context; distances use great-circle on stop coords)

## Outputs (`code/phoenix/output/`)
- `station_coordinate_match.csv`
- `monthly_od_diagnostics.csv`
- `od_YYYYMM.csv` (example month)
- `monthly_newell_shares.csv`
- `experiment_summary.json`
- `fig_phoenix_monthly.pdf` (also copied to `figures/`)

## Month labels

In the first sheet of the agency workbook (Total Boardings, All Days), columns FI–FN are stamped July–December 2023, but every other sheet labels the same columns July–December 2022, and the real July–December 2023 follow in FU–FZ. The script takes the month labels from the *Total Weekday Boardings* sheet and stops if any month appears twice.

## Main numbers (current run)
- 46/46 light-rail stations matched
- β ≈ 0.115 /km; mean trip ≈ 7.2 km (Oct 2023 calibration)
- Apr 2020–Jun 2024 (51 months) Newell saving vs uniform: **1.28%**
- Calendar 2019: **0.11%**

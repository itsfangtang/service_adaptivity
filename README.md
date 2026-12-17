# Adaptive Public Transit Service Planning: open data and code

Companion repository for

> Xuesong (Simon) Zhou and Fang (Alicia) Tang.
> *Adaptive Public Transit Service Planning: A Multi-Timescale Decision Framework.*
> Urban Rail Transit, 2026 (manuscript URRT-D-26-00160).

Figure, table and section numbers below follow the published (R3) version of the paper.

## Reproduce everything with one command

```bash
git lfs install                      # the BART hourly OD archive (148 MB) is stored with Git LFS
git clone https://github.com/itsfangtang/service_adaptivity.git
cd service_adaptivity
pip install -r requirements.txt      # Python 3.11 or later (the pinned numpy, pandas and matplotlib need it)
python reproduce_all.py
```

The run takes 2 to 8 minutes, depending on the machine (`--quick` skips the brute-force check in `code/verify.py`). It does three things:

1. It runs every experiment of the paper and writes each script's console output to `results/logs/`.
2. It redraws the data figures into `results/figures/`.
3. It compares **123 numbers quoted in the paper** with the values just computed, each rounded to the precision the paper prints. The comparison is written to [`results/paper_check.md`](results/paper_check.md).

The checks cover Tables 3, 5, 9 and 11, and the numbers in the text of Sections 1–8 and Appendix D. All 123 checks pass with the pinned versions in `requirements.txt`. If one fails, the script exits with status 1 and names the failing check.

### Getting the BART archive

`data/BART/demand.csv.gz` is the only file stored with Git LFS. If it is a 130-byte text pointer after cloning, Git LFS was not installed or GitHub's LFS bandwidth was exhausted. Run `git lfs install && git lfs pull`. Without the archive, `reproduce_all.py` stops at the start and writes no pass table. Alternatively, download the complete release from Zenodo: v1.1.0, DOI [10.5281/zenodo.25361337](https://doi.org/10.5281/zenodo.25361337), is a 166 MB zip that includes the full `demand.csv.gz`. Unzip it and run `python reproduce_all.py` inside; no Git or Git LFS is needed. (The earlier v1.0.0 holds only the LFS pointer.)

## BART Service Lab: an interactive simulator

https://github.com/user-attachments/assets/31641c57-fbdd-4eab-890a-9059a168aa70

*35-second demo of the simulator. The same file is in [`BART_Service_Lab/BART_Service_Demo.mp4`](BART_Service_Lab/BART_Service_Demo.mp4?raw=true).*

[`BART_Service_Lab/`](BART_Service_Lab/) is a self-contained teaching viewer built on this repository's BART data. Download [`BART_Service_Lab.html`](BART_Service_Lab/BART_Service_Lab.html) and open it in a desktop browser. It runs offline, with no installation or server. It replays the BART weekday timetable (50 stations, 1,005 trips) with capacity-limited boarding, transfers and station queues. Three views are available: the network map, a platform view and a time–space diagram. You can compare a fixed service plan with a plan revised once across days. Ready-made examples cover 7 recorded weekdays, a 30-day recovery and a Yellow Line disruption, and you can import your own daily totals.

- Start with [`START_HERE.md`](BART_Service_Lab/START_HERE.md).
- The data and the passenger model are described in [`DATA.md`](BART_Service_Lab/DATA.md) and [`ENGINE.md`](BART_Service_Lab/ENGINE.md). The checks are in [`VALIDATION.md`](BART_Service_Lab/VALIDATION.md).
- `python prepare.py && python build.py` rebuilds the page from `inputs/`. `node validate.js` reruns the checks.

The simulator is a scenario tool for teaching. Its network loading and day-to-day rules are separate from the paper's experiments, so `reproduce_all.py` does not check it.

## What reproduces what

| Paper exhibit | Script (under `code/`) | Data |
|---|---|---|
| Fig. 1 main plot (demand and frequency, 2019–2026) | `figures/fig01_three_timescales.py`, check: `bart/bart_monthly_index_check.py` | `data/BART/monthly_index.csv`, `frequency_levels.csv` |
| Fig. 1 callouts; Sec. 7.2 (123 weekdays, mean 167,988, CV 0.149) | `bart/bart_observed_demand.py` | `data/BART/demand.csv.gz` |
| Sec. 7.2, Table 11 (systemwide square-root saving 8.7%) | `bart/bart_newell_systemwide.py` | same |
| Fig. 3 (two clocks, 24th St Mission) | `bart/bart_24th_profiles.py`, `figures/fig03_two_clocks.py` | same |
| Figs. 4–6, 8; Table 3 (08:00 keep or switch) | `reproduce_boards.py`, `contval.py`, `figures/fig04…fig08` | modeled 30×24 demand (`make_demand.py`) |
| Fig. 7, Sec. 2.5 (network, 4,898 candidate paths) | `bart/bart_data_lineage.py`, `figures/fig07_bart_network.py` | `data/BART/GMNS/`, `data/BART/column_pool/` |
| Fig. 9, Sec. 3.5 (J(m), break-even charges) | `curves.py`, `dayDP.py`, `figures/fig09_cost_curves.py` | modeled |
| Sec. 3.5: exact DP = complete enumeration of 64,729 plans | `verify.py` | modeled |
| Tables 5, 6, Sec. 4 (partition, Newell 2,595.5) | `s4_partition.py`, `s4_drift.py` | modeled |
| Fig. 10 (shape of a shock) | `s5_shape.py`, `figures/fig10_shape.py` | modeled |
| Table 9 (value of M stages and N daily plans) | `s6_nested.py` | modeled, 2.5% hourly noise, seed 19 |
| Fig. 12, Sec. 7.2 (MacArthur 81.8 vs 66.7 pass.-h, 18.4%) | `bart/bart_macarthur.py`, `figures/fig12_macarthur.py` | `data/BART/demand.csv.gz` |
| Fig. 13, Sec. 8, Table 11, App. D (Phoenix 1.28%, Seattle 6.4%) | `phoenix/…`, `king_county/…`, `figures/fig13_agency_maps.py` | `data/Phoenix/`, `data/King_county/` |

Figs. 2, 11 and 14 are conceptual diagrams with no data behind them.

**Not reproduced here: Appendix E.** The Red-Line corridor stress-replay values in Appendix E (96–116 car-departures saved per day, 85.1% structural spatial surplus) come from an earlier archived experiment under a previous cost ledger. As the paper states, they are background only and are not reproduced by this repository.

The published versions of Figs. 3–5, 7, 8 and 12 were redrawn in PowerPoint from the same numbers. The scripts here regenerate their content, not their exact typography.

## Data

### BART (`data/BART/`)

| File | Content |
|---|---|
| `demand.csv.gz` (LFS, 148 MB) | BART public hourly OD ridership: 1,924 dates, 1 Oct 2019–1 Apr 2025, hours 05–23, 50 stations. Fields: `date, hour, day_type, origin, o_zone_id, destination, d_zone_id, volume`. The paper's analysis window is 1 Oct 2024–1 Apr 2025: 174 dates, of which 123 are weekdays. Scripts read the window directly with `code/bart/window.py`. |
| `monthly_index.csv` | Monthly weekday-ridership index plotted in Fig. 1 (2019 = 100). Each row names its source. Months up to April 2025 are cross-checked against `demand.csv.gz`, and agree within 1.7 index points. Later months (May 2025–June 2026) come from BART's monthly ridership reports. |
| `frequency_levels.csv` | The four weekday frequency levels of Fig. 1, with their dates. |
| `GTFS/` | BART feed version 68, valid 1–14 Jan 2024, carrying the weekday service pattern introduced on 11 Sep 2023. |
| `GMNS/node.csv`, `GMNS/link.csv` | The 07:00–08:00 GTFS trips converted to GMNS: 430 nodes and 1,122 links. |
| `GMNS/OD_demand_7_Wed.csv`, `GMNS/route_assignment.csv` | DTALite input (07:00, Wed 12 Feb 2025) and its path assignment (2,971 paths). |
| `GMNS/run_dtalite.py`, `settings.csv`, `mode_type.csv` | Rebuild the assignment. This needs the `DTALite` package, and the script overwrites `node.csv` and `link.csv`, so run it on a copy. |
| `column_pool/columns.csv` | The candidate path set used in the paper: 4,898 paths over all 2,450 OD markets. |

Holidays are absent from the archive rather than flagged. All statistics in the paper drop same-station records (origin = destination).

### Phoenix (`data/Phoenix/`) and Seattle (`data/King_county/`)

- **Phoenix:** Valley Metro Rail monthly boardings by station from FY2009, with 46 station records. The GTFS is reduced to its rail routes (light rail, streetcar, Sky Train).
- **Seattle:** King County Metro RapidRide average weekday AM-peak boardings by directed route and month, June 2019–May 2024. The GTFS is reduced to the RapidRide lines.

Their OD matrices are gravity estimates, not surveyed travel; see `TEACHING_GUIDE.md`, Section 9.

## Layout

```
reproduce_all.py      run everything and check the paper's numbers
BART_Service_Lab/     interactive offline BART simulator (open BART_Service_Lab.html)
code/                 event loader, exact DP, experiments (see code/README.md)
code/bart/            observed BART statistics (see code/bart/README.md)
code/phoenix/, code/king_county/   thinner-data checks
code/figures/         one script per data figure
data/                 BART, Phoenix and King County data
results/              written by reproduce_all.py (logs, figures, paper_check.md)
TEACHING_GUIDE.md     how the demand, network, paths and DP fit together
```

## Notes on the code

- **Departure timing.** After a change of action, the next departure comes max{0, 60/f_new − φ} minutes later, as in the paper. Release v1.0.0 scheduled it too early when a change fell between departures. That case never occurs on the paper's whole-hour grid, so no published number changes. `code/tests/test_evloader_phase.py` covers it.
- **End-of-day clearance.** Passengers still waiting at 24:00 are cleared at no operating charge. In the Table 9 solutions the residual queue is zero to numerical tolerance.

## Citation

```bibtex
@article{zhou2026adaptive,
  title   = {Adaptive Public Transit Service Planning: A Multi-Timescale Decision Framework},
  author  = {Zhou, Xuesong and Tang, Fang},
  journal = {Urban Rail Transit},
  year    = {2026}
}
@software{tang2026serviceadaptivity,
  author  = {Tang, Fang and Zhou, Xuesong},
  title   = {service\_adaptivity: open data and code},
  doi     = {10.5281/zenodo.24387601},   % all versions; v1.1.0 is 10.5281/zenodo.25361337
  year    = {2026}
}
```

## Acknowledgments and license

This work was supported by the U.S. National Science Foundation CMMI LEAP-HI program, Award No. 2053373.

The code is released under the MIT license (`LICENSE`). The agency data in `data/` keep their publishers' terms: BART; Valley Metro / City of Phoenix; King County Metro. Please cite the agencies when you reuse them.

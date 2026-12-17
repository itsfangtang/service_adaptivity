# BART inputs and replay limits

The starting point is Fang Tang's supplied `service_adaptivity_offline.zip` for *Adaptive Public Transit Service Planning* by Xuesong Zhou and Fang Tang. The [companion repository](https://github.com/itsfangtang/service_adaptivity/tree/d17ce9a01f1c720acb07570eaaeb1764f43ded73) contains the BART schedule. The two small derived demand tables came from the supplied offline package. This simulation does not require the full Git LFS archive.

## What the data support

| Input | Coverage | Role in the simulator |
|---|---|---|
| `inputs/GTFS/` | Bay Area Rapid Transit feed 68, valid January 1–14, 2024 | The template for all simulated days is the Tuesday, January 2 timetable, with calendar exceptions applied. The scheduled service day starts at 04:36 Pacific and ends at 01:51 the next morning. |
| `inputs/bart_daily_weekday_boardings.csv` | 123 available weekdays from October 1, 2024 through April 1, 2025 | Each row gives the recorded system total for that weekday. Missing dates do not represent zero demand. The mean is 167,988.33 entries per weekday. |
| `inputs/bart_od_weekday_mean.csv.gz` | 45,274 positive station-pair and hour combinations, covering all 2,450 directed pairs across the day | The entries are mean volumes derived from the same 123 weekdays. Same-station trips are excluded. The first hour starts at 05:00 and the final hour ends at midnight. There is no measured demand profile for 00:00–04:59. |

A dated replay applies a common station-pair and time distribution to a daily total. The schedule and demand come from different periods. A day's individual trips, ridership by train, route choices, queues, and waiting times are modeled. They cannot establish what happened on the selected date. The model uses scheduled trip IDs. The schedule alone gives no train size, remaining seats, disruption history, or fleet and crew feasibility.

## Rebuilding the inputs

Run `python prepare.py` from this folder with Python 3.10 or later. It uses only the Python standard library, reads the included files, validates the supplied snapshot and writes `src/data.json`. Refresh the standalone viewer with the package build step after modifying the data. The assertions in the preparer intentionally apply to this snapshot.

- **Service** includes 222 Yellow, 120 Orange, 93 Green, 90 Red and 120 Blue trips, plus 360 Oakland Airport connector trips. These are 1,005 scheduled runs. The count includes partial routes and both directions. The app names the feed's Beige service “Airport”.
- **Stop events** use minute offsets from service-day midnight, including minutes above 1,440. For 116 trips, two consecutive San Francisco International Airport calls have the same station ID and distance along the track. The preparer treats each pair as one dwell, keeping the first arrival and last departure. This converts 15,373 source records to 15,257 calls, with positive travel time between successive stations.
- **Geometry** comes from the scheduled shapes. The preparer finds the nearest shape vertex for each stop, checks the order, snaps segment endpoints to station coordinates and simplifies the line at approximately 25 m tolerance. The map reuses the first geometry for each directed station pair, giving 101 directed segments. This is an illustration of train movement. It cannot distinguish individual parallel tracks.
- **Demand** uses fractional passenger volumes. The supplied OD cells were rounded to four decimals. They sum to 167,988.3768 before scaling, within 0.05 of the average daily total. Normalizing the OD shares before multiplying by the requested daily total removes the rounding discrepancy.

## Reading the data file

`stops` holds station IDs, labels and coordinates. The numeric indices in `trips` and `od` are zero based. Each trip stores the original GTFS ID, line index `l`, direction `dir`, stop sequence `s`, arrival and departure minutes `a` and `d`, and segment indices `g`. Each segment contains longitude and latitude pairs in travel order. Each OD row contains origin index, destination index, hour and weekday mean passengers. Each `days` row contains the date and total entries.

## Credit

Schedule, station geometry and original ridership data come from [Bay Area Rapid Transit](https://www.bart.gov/). Agency data retain the publisher's terms. The GTFS conversion adapts ideas from Fang Tang's map example in the supplied package. The accompanying MIT notice for that source is in `inputs/LICENSE.txt`.

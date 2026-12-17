# BART Service Lab

Open **BART_Service_Lab.html** in a modern desktop browser. The map, 50 stations, trains and passenger model run offline. No installation, login or local web server is needed. The 35-second video shows the three views and the day-to-day comparison.

## Try this first

1. Pause at **08:24 on Day 3**. MacArthur is selected. Switch between **Fixed plan** and **Revised plan**. The model keeps arrivals identical. Check the station queue, departure loads and network waiting trace. The solid line is the displayed plan. The dashed line is the other plan.
2. Choose **Platform**, then a slower playback speed such as **15×**. Watch a single departure and compare the people who board with the people left waiting. The platform count includes all lines. A rider refused on two departures counts twice in the refusal total.
3. Choose **Time–space** and the Yellow Line. Click a train path for its passenger load and downstream stops. Rows are equally spaced stations. Line slope indicates time per stop, with no distance scale. Click **Network** and **Locate** to see the selected train on the map.
4. Select **Play days** to compare the same clock time across service days. The ordinary play button advances the timetable continuously, moving into the next service day after 01:51. Use **Fit all stations** on the map to see the full Bay Area network.
5. In **Daily results**, choose a metric or click any bar to jump back to that day. **Export** saves the selected day's minute-by-minute queues, network totals, train calls, scenario settings or the daily comparison. The exports contain fractional flows before display rounding.

## Three ready-to-run examples

In **Service plans**, choose an example and press **Run comparison**. A revision is allowed once. The committed plan remains in place until the revision takes effect.

| Example | What changes | Question for a class or project meeting |
|---|---|---|
| 7 recorded weekdays | Six-car trains become eight-car trains on peak mainline trips starting on Day 3. | Which stations see the largest drop in queues, and how many additional car-hours does the change require? |
| 30-day recovery | The initial drop is 58%. Demand recovers toward the weekday mean. A daily total of at least 140,000 triggers longer peak trains the following morning. | Why do Days 15 and 16 differ even though demand increases gradually? |
| Yellow Line disruption | The fixed plan loses alternate Yellow trips starting from 06:00 to before 09:00 on Days 1–3 in each direction. The revised plan restores those trips from Day 2 and uses eight cars on eligible runs thereafter. | Untick restoration and run again. How much of the effect comes from train size alone? |

The 7-day and 30-day examples use the same timetable. Mainline capacity is assumed to be 56.25 usable places per car, so six cars provide 337.5 passenger equivalents and eight provide 450. The airport connector has an assumed 100 places per trip. Trip start windows are 06:00–09:00 and 15:00–18:00, using the first departure time, including the start and excluding the end. Car-hours exclude the airport connector, turnbacks and layovers.

## Results from the included settings

| Modeled measure | 7 days, fixed | 7 days, revised | 30 days, fixed | 30 days, revised |
|---|---:|---:|---:|---:|
| Entries | 1,289,358 | 1,289,358 | 4,028,706 | 4,028,706 |
| Mean platform wait per entrant, min | 26.68 | 18.30 | 11.32 | 7.70 |
| Unfinished journeys, rounded | 11,499 | 4,158 | 255 | 255 |
| Mainline car-hours | 36,597.4 | 39,537.4 | 156,846.0 | 165,666.0 |

In the 30-day example, Day 14 has 139,739 entries and Day 15 has 142,305. The change takes effect on Day 16. That day has 144,638 entries under both plans. Mean wait changes from 11.20 to 6.63 minutes and the network queue peak changes from 4,450 to 2,196 passengers. Over the full month, the revised plan requires 8,820 additional mainline car-hours.

The results are scenario comparisons. The simulation does not optimize or certify a timetable. It omits fleet circulation, crew constraints, extra dwell from crowding and the cost of switching plans. Actual crowding would need independent field evidence. Report unfinished journeys with waiting time because waiting stops accruing when service ends.

## Run your own days

Choose **Service plans → Daily totals → Import my own CSV**. Download the example inside the viewer, or use the copy in the inputs directory. Supply 1–123 distinct dates in increasing order. Use one positive whole-number total per row, without thousands separators. The app reads only the local file. A one-day run can use **No revision**.

```csv
date,weekday_boardings
2024-10-01,195465
2024-10-02,192007
2024-10-03,194289
```

The model scales a common weekday origin–destination pattern with each day's total, including when you enter weekend dates. To replay all 123 supplied totals, use the first date, October 1, 2024, and select 123 service days. The viewer skips gaps in the source dates. At the start of each day, passengers start at zero and the service decision carries forward. The model records unmet demand at the end of each day.

## Rebuild or inspect

The included HTML already contains all data, fonts and code. To regenerate the simulation and its numerical checks on a machine with Python 3.10+ and Node.js 18+, run these commands from this directory. These scripts use only standard libraries.

```sh
python prepare.py
python build.py
node validate.js
```

- **DATA.md** describes GTFS, the demand tables and the difference between timetable and ridership dates.
- **ENGINE.md** explains routing, transfers, boarding, capacity, passenger balance and waiting.
- **VALIDATION.md** describes the checks and reference run settings. The outputs directory includes two daily CSVs, model settings and validation results. The day_03 directory adds one detailed example exported by the viewer.
- **src/** contains the timetable loader, plan logic, map, station animation, diagram and controls. **assets/** contains offline fonts, a simplified Bay Area land outline from the US counties file distributed by basemap-data 2.0.0, and relevant licenses. The bridge outlines and grid are orientation aids. **inputs/** contains the necessary BART files and the source license.

The simulation uses the BART inputs supplied with Zhou and Tang's service adaptivity materials. Its new network loading and day-to-day rules are separate from the paper's experiments.

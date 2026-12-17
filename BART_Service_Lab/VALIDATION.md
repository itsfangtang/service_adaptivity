# Checking the simulation

Run `node validate.js` from the project directory. Node.js 18 or later is sufficient. The script uses the same loader and policy code as the viewer and needs no external packages. It regenerates the two CSV files, the scenario settings, and the validation log. A failed assertion stops execution with a nonzero status. Use the CSVs only after the log shows `PASS`.

## Replaying the two examples

Start with **Restore defaults** in Service plans. Both examples hold the timetable fixed, assume six cars per mainline train, and allow one revision to eight cars for mainline departures starting from 06:00 to before 09:00 and 15:00 to before 18:00. Usable capacity is 56.25 riders per mainline car. The airport connector keeps 100 places per trip.

| File in outputs | How to reproduce in the viewer |
|---|---|
| `default_7_days.csv` | Keep the default first seven recorded service days. The scheduled revision begins on day 3. |
| `recovery_30_days.csv` | Choose modeled recovery, 30 days and a 58% initial drop. Choose reopening after a high-demand day and set the threshold to 140,000. Day 15 is the first to reach that level, so the change applies from day 16. |

Each CSV contains one row per service day and plan. The revised plan mirrors the fixed plan until its change takes effect. Daily queue peaks are post-event stocks, and their times use minutes since the service date began. Sum passenger-minutes and divide by total entries to get wait per entrant across the run. Read the change in waiting alongside extra mainline car-hours and unserved riders. The model assigns no monetary price to these resources.

For day d of recovery, the example multiplies the mean of all 123 weekday totals by 1 − 0.58 exp(−(d−1)/10.5) and rounds the result to a whole passenger. This is a hypothetical trajectory. Neither the day of revision nor train sizes are optimized. The model does not establish fleet or crew feasibility.

## What the checks cover

- Six small cases have known answers for capacity limits and carried queues, total cancellations and restored service, empty demand, a one-minute minimum transfer, preference for a through train, and proportional allocation of scarce space.
- Both plans run independently for every day of each example. Three more tests cover restoring canceled trains, keeping cancellations despite a train-size change, and holding the plan fixed throughout.
- For every train call, the test reconstructs load from boardings and alightings and checks capacity. A recorded refusal requires a full departure. For every minute it compares network passenger balance, on-train counts from station events, and queues summed over all stations.
- Waiting is checked by independently integrating the post-event queues and adding half a minute per entrant for continuous arrivals within each minute. Network and individual train balances have absolute tolerances of 0.00001 and 0.000001 passengers. The plotted station queues use 32-bit floating-point values, so summed queues and station waiting integrals allow a small relative rounding difference.
- `scenarios.json` contains all five parameter sets. `validation.json` records source hashes, test counts, numerical discrepancies, and summary results. These checks test accounting and implementation consistency. Independent field evidence is needed to assess actual queues and crowding.

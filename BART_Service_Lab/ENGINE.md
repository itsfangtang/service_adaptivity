# How the platform and train simulation works

Each service day uses the same dated timetable as a template. The input to the loader is a service-day demand total and one usable passenger capacity per scheduled trip. A zero capacity cancels the entire trip and changes the connections passengers can use. Demand, capacity and cancellations can change across days. Each day starts empty. The simulation records remaining passengers at the end of service as unserved before the next day begins.

## What comes from the data

The supplied BART weekday schedule has 50 stations and 1,005 trips. It starts at 04:36 and ends at 25:51, or 01:51 the next calendar day. Times use local service-day minutes. The 05:00 through 23:59 hourly origin–destination weights come from the supplied mean over 123 weekdays. The loader scales the entire profile to each selected total. It assumes no entries outside those hours. Varying the total preserves the hourly and geographical shares, so a given date's exact station demand cannot be inferred from this replay.

Train capacities, passenger choices, waiting times, queues, transfer flows and loads are modeled. The timetable remains fixed for each retained train. Passenger volumes can be fractional. Treat them as expected flows, with rounding reserved for display. The engine does not check crew, vehicle circulation, track conflicts or extra dwell time from crowding.

## One passenger's journey

1. An origin–destination flow enters uniformly over its hour. A passenger can board an eligible train at that station until departure.
2. A backward scan of the timetable finds the earliest arrival at the destination with a five-minute penalty per change. A transfer requires at least one real minute from arrival to departure. The penalty changes route choice only. Staying aboard wins ties against changing. Boarding now wins ties against waiting for a later train. Simultaneous departures use the order in the schedule data.
3. At a stop, passengers reaching their destination leave the system. Transferring passengers join the station queue. Through passengers keep their places. New boardings are the smaller of eligible demand and remaining capacity.
4. If a train fills, the loader allocates space in proportion to each eligible destination's waiting volume. It does not prioritize the longest-waiting passenger. Any residual waits for a later eligible departure. Passengers know the day's timetable and cancellations at the outset, but do not forecast crowding.
5. Empty space on a departed train cannot be saved for a later train. Passengers with no remaining connection stay in the station queue through 25:51. They contribute waiting only up to that point, so compare waiting and unserved passengers together.

## How to read the outputs

| Field | Meaning |
| --- | --- |
| `entered`, `arrived`, `unserved` | Unique passenger mass entering, reaching the final destination and remaining at close |
| `boardings`, `transfers` | All boardings including changes, and intermediate alightings to transfer queues |
| `denied` | Capacity refusals summed across departures. A passenger can experience more than one refusal. Those without an eligible connection do not add a refusal. |
| `wait`, `waitByStation` | Integrated platform waiting in passenger-minutes, including transfers and passengers unserved at close |
| `peak`, `peakTime` | Highest network queue sampled just after each minute's events and the first service minute attaining it |
| `maxLoad`, `activeTrips` | Greatest departure load on one train and the number of trips with positive capacity |
| `q[s][t]` | Station queue after events at minute t |
| `totals` | Network values by absolute minute. Waiting and riding are stocks. Entries, arrivals, boardings and capacity refusals are cumulative. |
| `load[j][k]`, `board[j][k]`, `alight[j][k]`, `denied[j][k]` | Train j at stop position k. Load is measured after departure, including through passengers. Alighting occurs at arrival. Terminal load is zero. |

Waiting over one minute equals the previous post-event queue plus half of the new entries during that minute. This integrates the queue exactly under the uniform-entry assumption with all train events at integer minutes. Divide total passenger-minutes by entries for the accumulated platform wait per entrant. A transfer penalty is never added to that reported wait. The post-event peak can be lower than the instantaneous queue just before a departure.

## Reproduce one day in Node.js

Run this from the package root. The example assigns every train 500 usable places solely to check the loader.

```js
const D = require('./src/data.json')
const simulate = require('./src/engine.js')(D)
const capacities = D.trips.map(() => 500)
const result = simulate(167988.3768, capacities)
console.log(result.summary)
```

The expected wait is approximately 1,106,131 passenger-minutes. About 10.61 passenger equivalents remain unserved. The largest departure load is 500.

The loader checks entered = arrived + waiting + riding at each minute, the capacity of each departure, nonnegative station queues, and closure with empty trains. At close it also checks boardings = arrivals + intermediate alightings. These are accounting checks. Independent validation of real crowding would require observed loads and queues.

The routing design adapts the supplied service adaptivity package's `examples/gtfs_map/build_map.py` by Fang Tang, distributed under MIT. This implementation adds capacity limits, daily scaling, trip cancellations, a minimum transfer time and explicit queue integration.

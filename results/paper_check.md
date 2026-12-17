# Paper check

Every number quoted in the paper that the code computes, against the value reproduced by `python reproduce_all.py`, rounded to the precision the paper prints.

**123 of 123 checks pass.**

| Exhibit | Quantity | Paper | Reproduced | |
|---|---|---:|---:|---|
| Fig. 1, Sec. 1, 7.1 | weekday demand at the April 2020 trough, % of 2019 | 6.5 | 6.5 | PASS |
| Fig. 1, Sec. 1, 7.1 | weekday demand in June 2026, % of 2019 (BART report) | 51.4 | 51.4 | PASS |
| Fig. 1 (data check) | trough recomputed from the hourly OD archive, % of Oct-Dec 2019 | 6.4 | 6.4 | PASS |
| Sec. 2.5, Fig. 7 | physical stations | 50 | 50 | PASS |
| Sec. 2.5, Fig. 7 | service nodes | 430 | 430 | PASS |
| Sec. 2.5, Fig. 7 | route-specific links | 1,122 | 1,122 | PASS |
| Sec. 2.5 | OD markets in the path pool | 2,450 | 2,450 | PASS |
| Sec. 2.5 | candidate paths in the path pool | 4,898 | 4,898 | PASS |
| Fig. 5, Sec. 2.2 | waiting 08-09, 15-minute headway, day 1 (pass.-h) | 137.4 | 137.4 | PASS |
| Fig. 5, Sec. 2.2 | waiting 08-09, 10-minute headway, day 1 (pass.-h) | 91.6 | 91.6 | PASS |
| Fig. 6, Sec. 2.3 | backlog at 10:00, day 10, plan A (passengers) | 988 | 988 | PASS |
| Fig. 8, Sec. 3.4 | passengers left just after the 08:00 departure | 419.8 | 419.8 | PASS |
| Fig. 8, Sec. 3.4 | keep (4,6): queue at 09:00 | 906.5 | 906.5 | PASS |
| Fig. 8, Sec. 3.4 | keep (4,6): waiting 08-09 (pass.-h) | 831.9 | 831.9 | PASS |
| Fig. 8, Sec. 3.4 | switch (6,6): queue at 09:00 | 231.5 | 231.5 | PASS |
| Fig. 8, Sec. 3.4 | switch (6,6): waiting 08-09 (pass.-h) | 494.4 | 494.4 | PASS |
| Table 3 | keep: hour cost | 879.9 | 879.9 | PASS |
| Table 3 | keep: from 09:00 | 13,433.4 | 13,433.4 | PASS |
| Table 3 | keep: day | 19,070.2 | 19,070.2 | PASS |
| Table 3 | switch: hour cost | 566.4 | 566.4 | PASS |
| Table 3 | switch: from 09:00 | 16,569.4 | 16,569.4 | PASS |
| Table 3 | switch: day | 21,892.6 | 21,892.6 | PASS |
| Sec. 3.4 | continuations differ by | 3,136.0 | 3,136.0 | PASS |
| Sec. 3.4 | saved in the hour by switching | 313.5 | 313.5 | PASS |
| Sec. 3.4 | best 4-stage day equals keep with a 4th stage | yes | yes | PASS |
| Sec. 3.5 | DP equals complete enumeration (all m <= 3, both weightings) | yes | yes | PASS |
| Sec. 3.5 | plans enumerated at M <= 3 | 64,729 | 64,729 | PASS |
| Fig. 9, Sec. 3.5 | day 10: gain of the 1st added stage, J(1)-J(2) | 3,168.3 | 3,168.3 | PASS |
| Fig. 9, Sec. 3.5 | day 10: gain of the 2nd added stage, J(2)-J(3) | 3,536.8 | 3,536.8 | PASS |
| Fig. 9, Sec. 3.5 | break-even charge, 1 -> 3 stages | 3,352.6 | 3,352.6 | PASS |
| Fig. 9, Sec. 3.5 | break-even charge, 3 -> 5 stages | 2,362.6 | 2,362.6 | PASS |
| Fig. 9, Sec. 3.5 | break-even charge, 5 -> 6 stages | 474.1 | 474.1 | PASS |
| Sec. 3.5 | five-stage saving over one stage, day 10 | 49 | 49 | PASS |
| Sec. 3.5 | same, without unused-capacity weight (c_E = 0) | 3.5 | 3.5 | PASS |
| Table 5 | Newell's continuous optimum (pass.-h) | 2,595.5 | 2,595.5 | PASS |
| Table 5 | L(1) | 289.5 | 289.5 | PASS |
| Table 5 | L(2) | 159.0 | 159.0 | PASS |
| Table 5 | L(3) | 57.9 | 57.9 | PASS |
| Table 5 | L(4) | 46.9 | 46.9 | PASS |
| Table 5 | L(5) | 35.1 | 35.1 | PASS |
| Table 5 | L(6) | 24.7 | 24.7 | PASS |
| Table 5 | L(7) | 16.0 | 16.0 | PASS |
| Table 5 | L(8) | 12.9 | 12.9 | PASS |
| Table 5 | gain 1 -> 2 stages | 130.5 | 130.5 | PASS |
| Table 5 | gain 2 -> 3 stages | 101.1 | 101.1 | PASS |
| Table 5 | gain 3 -> 4 stages | 11.0 | 11.0 | PASS |
| Table 5 | gain 4 -> 5 stages | 11.8 | 11.8 | PASS |
| Table 5 | gain 5 -> 6 stages | 10.3 | 10.3 | PASS |
| Table 5 | gain 6 -> 7 stages | 8.7 | 8.7 | PASS |
| Table 5 | gain 7 -> 8 stages | 3.1 | 3.1 | PASS |
| Sec. 4.1 | Newell saving over one all-day frequency, day 10 (%) | 10.0 | 10.0 | PASS |
| Sec. 5.2 | uniform shock factor sqrt(0.40) | 0.632 | 0.632 | PASS |
| Sec. 5.2 | period factor, 1 stage | 0.62 | 0.62 | PASS |
| Sec. 5.2 | period factor, 3+ stages, lowest | 0.43 | 0.43 | PASS |
| Sec. 5.2 | period factor, 3+ stages, highest | 0.46 | 0.46 | PASS |
| Table 9 | delta=0.30, M<=1, N<=1 (%) | 0.0 | 0.0 | PASS |
| Table 9 | delta=0.30, M<=1, N<=2 (%) | 2.5 | 2.5 | PASS |
| Table 9 | delta=0.30, M<=1, N<=3 (%) | 3.2 | 3.2 | PASS |
| Table 9 | delta=0.30, M<=1, N<=4 (%) | 3.2 | 3.2 | PASS |
| Table 9 | delta=0.30, M<=3, N<=1 (%) | 35.8 | 35.8 | PASS |
| Table 9 | delta=0.30, M<=3, N<=2 (%) | 36.4 | 36.4 | PASS |
| Table 9 | delta=0.30, M<=3, N<=3 (%) | 36.9 | 36.9 | PASS |
| Table 9 | delta=0.30, M<=3, N<=4 (%) | 37.1 | 37.1 | PASS |
| Table 9 | delta=0.30, M<=5, N<=1 (%) | 49.0 | 49.0 | PASS |
| Table 9 | delta=0.30, M<=5, N<=2 (%) | 52.0 | 52.0 | PASS |
| Table 9 | delta=0.30, M<=5, N<=3 (%) | 53.4 | 53.4 | PASS |
| Table 9 | delta=0.30, M<=5, N<=4 (%) | 53.7 | 53.7 | PASS |
| Table 9 | delta=0.58, M<=1, N<=1 (%) | 0.0 | 0.0 | PASS |
| Table 9 | delta=0.58, M<=1, N<=2 (%) | 8.8 | 8.8 | PASS |
| Table 9 | delta=0.58, M<=1, N<=3 (%) | 10.5 | 10.5 | PASS |
| Table 9 | delta=0.58, M<=1, N<=4 (%) | 11.7 | 11.7 | PASS |
| Table 9 | delta=0.58, M<=3, N<=1 (%) | 33.0 | 33.0 | PASS |
| Table 9 | delta=0.58, M<=3, N<=2 (%) | 38.6 | 38.6 | PASS |
| Table 9 | delta=0.58, M<=3, N<=3 (%) | 39.3 | 39.3 | PASS |
| Table 9 | delta=0.58, M<=3, N<=4 (%) | 39.9 | 39.9 | PASS |
| Table 9 | delta=0.58, M<=5, N<=1 (%) | 44.4 | 44.4 | PASS |
| Table 9 | delta=0.58, M<=5, N<=2 (%) | 50.0 | 50.0 | PASS |
| Table 9 | delta=0.58, M<=5, N<=3 (%) | 52.0 | 52.0 | PASS |
| Table 9 | delta=0.58, M<=5, N<=4 (%) | 53.2 | 53.2 | PASS |
| Table 9 | delta=0.80, M<=1, N<=1 (%) | 0.0 | 0.0 | PASS |
| Table 9 | delta=0.80, M<=1, N<=2 (%) | 14.3 | 14.3 | PASS |
| Table 9 | delta=0.80, M<=1, N<=3 (%) | 17.4 | 17.4 | PASS |
| Table 9 | delta=0.80, M<=1, N<=4 (%) | 18.4 | 18.4 | PASS |
| Table 9 | delta=0.80, M<=3, N<=1 (%) | 30.1 | 30.1 | PASS |
| Table 9 | delta=0.80, M<=3, N<=2 (%) | 39.7 | 39.7 | PASS |
| Table 9 | delta=0.80, M<=3, N<=3 (%) | 41.9 | 41.9 | PASS |
| Table 9 | delta=0.80, M<=3, N<=4 (%) | 42.5 | 42.5 | PASS |
| Table 9 | delta=0.80, M<=5, N<=1 (%) | 41.5 | 41.5 | PASS |
| Table 9 | delta=0.80, M<=5, N<=2 (%) | 49.3 | 49.3 | PASS |
| Table 9 | delta=0.80, M<=5, N<=3 (%) | 52.1 | 52.1 | PASS |
| Table 9 | delta=0.80, M<=5, N<=4 (%) | 52.9 | 52.9 | PASS |
| Sec. 7.2 | non-holiday weekdays in the window | 123 | 123 | PASS |
| Sec. 7.2 | mean weekday boardings | 167,988 | 167,988 | PASS |
| Sec. 7.2 | coefficient of variation of daily totals | 0.149 | 0.149 | PASS |
| Sec. 7.2, Fig. 1 | mean weekday rate at 05:00 (pax/h) | 2,176 | 2,176 | PASS |
| Sec. 7.2, Fig. 1 | mean weekday rate at 08:00 (pax/h) | 18,246 | 18,246 | PASS |
| Sec. 7.2, Fig. 1 | mean weekday rate at 17:00 (pax/h) | 19,728 | 19,728 | PASS |
| Table 11, Fig. 1 | BART systemwide Newell saving (%) | 8.7 | 8.7 | PASS |
| Fig. 12, Sec. 7.2 | MacArthur rate 05:00-06:00 (pax/h) | 33.9 | 33.9 | PASS |
| Fig. 12, Sec. 7.2 | MacArthur rate 06:00-07:00 (pax/h) | 115.9 | 115.9 | PASS |
| Fig. 12, Sec. 7.2 | MacArthur rate 07:00-08:00 (pax/h) | 306.2 | 306.2 | PASS |
| Fig. 12, Sec. 7.2 | MacArthur rate 08:00-09:00 (pax/h) | 525.7 | 525.7 | PASS |
| Fig. 12, Sec. 7.2 | MacArthur uniform dispatch waiting (pass.-h) | 81.8 | 81.8 | PASS |
| Fig. 12, Sec. 7.2 | MacArthur square-root dispatch waiting (pass.-h) | 66.7 | 66.7 | PASS |
| Table 11, Fig. 12 | MacArthur saving (%) | 18.4 | 18.4 | PASS |
| Sec. 7.2 | MacArthur one-minute-grid optimum (pass.-h) | 66.2 | 66.2 | PASS |
| Sec. 7.2 | MacArthur continuum saving (%) | 17.2 | 17.2 | PASS |
| Sec. 8 | Phoenix stations matched to GTFS | 46 | 46 | PASS |
| Sec. 8 | Phoenix gravity beta (1/km) | 0.115 | 0.115 | PASS |
| Sec. 8 | Phoenix mean trip length, Oct 2023 (km) | 7.2 | 7.2 | PASS |
| Table 11, D2 | Phoenix months in the window | 51 | 51 | PASS |
| Table 11, D2 | Phoenix saving, Apr 2020-Jun 2024 (%) | 1.28 | 1.28 | PASS |
| Table D2 | Phoenix saving, continuous Newell (%) | 1.28 | 1.28 | PASS |
| Table 11, D2 | Phoenix saving, 2019 (%) | 0.11 | 0.11 | PASS |
| Sec. 8 | RapidRide directed routes | 14 | 14 | PASS |
| Sec. 8 | RapidRide directed-route-month records | 750 | 750 | PASS |
| Sec. 8 | RapidRide mean trip length (km) | 3.5 | 3.5 | PASS |
| Sec. 8 | RapidRide trips/h, October 2023 | 83 | 83 | PASS |
| Table 11 | RapidRide saving vs uniform split (%) | 6.4 | 6.4 | PASS |
| Sec. 8 | RapidRide saving vs archived frequencies (%) | 3.5 | 3.5 | PASS |
| Sec. 8 | archived frequencies below uniform (%) | 3.0 | 3.0 | PASS |
| Table 11 | RapidRide months | 50 | 50 | PASS |
| Table 11 | RapidRide saving across months (%) | 2.1 | 2.1 | PASS |

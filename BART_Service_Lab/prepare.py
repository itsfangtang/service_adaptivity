"""Prepare the BART weekday and demand tables. Run with Python 3.10+.

Adapted from Fang Tang's examples/gtfs_map/build_map.py. See inputs/LICENSE.txt.
No internet, external Python packages or large OD archive required.
"""
import csv
import gzip
import json
import math
import statistics
from collections import defaultdict
from datetime import datetime
from pathlib import Path

BASE = Path(__file__).resolve().parent
SRC = BASE / "inputs"
DAY = "20240102"
COLORS = {
    "Yellow": "#F6C641",
    "Orange": "#FF8A36",
    "Green": "#2BC781",
    "Red": "#F45165",
    "Blue": "#3499FF",
    "Airport": "#B6AACD",
}


def table(name):
    path = SRC / name
    opener = gzip.open if path.suffix == ".gz" else open
    with opener(path, "rt", encoding="utf-8-sig", newline="") as f:
        yield from csv.DictReader(f)


def feed(name):
    return table("GTFS/" + name + ".txt")


def minute(t):
    """Preserve hours above 23 rather than wrapping to the next service day."""
    h, m, s = map(int, t.split(":"))
    assert s == 0
    return h * 60 + m


def distance2(a, b):
    return ((a[0] - b[0]) * 88000) ** 2 + ((a[1] - b[1]) * 111000) ** 2


def thin(points, tol=25):
    """Douglas-Peucker simplification in approximate local meters."""
    if len(points) < 3:
        return points
    a, b = points[0], points[-1]
    dx = (b[0] - a[0]) * 88000
    dy = (b[1] - a[1]) * 111000
    denom = dx * dx + dy * dy

    def err(p):
        x = (p[0] - a[0]) * 88000
        y = (p[1] - a[1]) * 111000
        u = max(0, min(1, (x * dx + y * dy) / denom)) if denom else 0
        return (x - dx * u) ** 2 + (y - dy * u) ** 2

    d, k = max((err(p), i) for i, p in enumerate(points[1:-1], 1))
    if d <= tol ** 2:
        return [a, b]
    return thin(points[:k + 1], tol)[:-1] + thin(points[k:], tol)


def read_schedule():
    assert next(feed("feed_info"))["feed_version"] == "68"
    assert next(feed("agency"))["agency_timezone"] == "America/Los_Angeles"
    weekday = "monday tuesday wednesday thursday friday saturday sunday".split()[
        datetime.strptime(DAY, "%Y%m%d").weekday()
    ]
    services = {
        r["service_id"] for r in feed("calendar")
        if r["start_date"] <= DAY <= r["end_date"] and r[weekday] == "1"
    }
    for r in feed("calendar_dates"):
        if r["date"] == DAY:
            update = services.add if r["exception_type"] == "1" else services.discard
            update(r["service_id"])
    route = {}
    for r in feed("routes"):
        if r["route_type"] == "1":
            name = r["route_short_name"].split("-")[0].replace("Beige", "Airport")
            route[r["route_id"]] = list(COLORS).index(name)
    trips = {r["trip_id"]: r for r in feed("trips") if r["service_id"] in services}
    calls = defaultdict(list)
    for r in feed("stop_times"):
        if r["trip_id"] in trips:
            assert r["pickup_type"] in ("", "0") and r["drop_off_type"] in ("", "0")
            calls[r["trip_id"]].append(r)
    assert set(calls) == set(trips) and len(calls) == 1005
    used = {r["stop_id"] for v in calls.values() for r in v}
    stations = [
        dict(id=r["stop_id"], name=r["stop_name"],
             lat=float(r["stop_lat"]), lon=float(r["stop_lon"]))
        for r in feed("stops") if r["stop_id"] in used
    ]
    return route, trips, calls, stations


def calls_for_trip(group, ids):
    s, a, d = [], [], []
    for j, r in enumerate(group):
        i = ids[r["stop_id"]]
        t, u = minute(r["arrival_time"]), minute(r["departure_time"])
        assert t <= u and (not d or d[-1] < t)
        if s and i == s[-1]:
            # Two SFIA calls at the same track position represent a dwell.
            assert r["stop_id"] == "SFIA"
            assert r["shape_dist_traveled"] == group[j - 1]["shape_dist_traveled"]
            d[-1] = u
        else:
            s.append(i)
            a.append(t)
            d.append(u)
    return s, a, d


def build():
    route, trips, calls, stations = read_schedule()
    ids = {s["id"]: i for i, s in enumerate(stations)}
    assert len(stations) == len(ids) == 50
    ll = [[s["lon"], s["lat"]] for s in stations]
    shapes = defaultdict(list)
    for r in feed("shapes"):
        p = [float(r["shape_pt_lon"]), float(r["shape_pt_lat"])]
        shapes[r["shape_id"]].append((int(r["shape_pt_sequence"]), p))
    shapes = {k: [p for _, p in sorted(v)] for k, v in shapes.items()}

    runs, segments, offsets = [], [], []
    seen, patterns = {}, {}
    merged = 0
    for tid, record in sorted(trips.items()):
        group = sorted(calls[tid], key=lambda r: int(r["stop_sequence"]))
        s, a, d = calls_for_trip(group, ids)
        merged += len(group) - len(s)
        sh = record["shape_id"]
        pattern = (sh, tuple(s))
        if pattern not in patterns:
            # The two GTFS tables do not share a reliable distance scale.
            # Match stations to the nearest track vertex, verify order, then snap.
            track = shapes[sh]
            at = [min(range(len(track)), key=lambda j: distance2(track[j], ll[i])) for i in s]
            assert all(y > x for x, y in zip(at, at[1:])), (tid, sh, at)
            offsets.extend(math.sqrt(distance2(track[j], ll[i])) for i, j in zip(s, at))
            g = []
            for k, (i, j) in enumerate(zip(s, s[1:])):
                key = (i, j)
                if key not in seen:
                    pts = [ll[i]] + track[at[k] + 1:at[k + 1]] + [ll[j]]
                    simple = thin(pts)
                    mid = [[round(x, 6), round(y, 6)] for x, y in simple[1:-1]]
                    path = [ll[i]] + mid + [ll[j]]
                    assert all(distance2(x, y) > 0 for x, y in zip(path, path[1:]))
                    seen[key] = len(segments)
                    segments.append(path)
                g.append(seen[key])
            patterns[pattern] = g
        runs.append(dict(id=tid, l=route[record["route_id"]], s=s, a=a, d=d,
                         g=patterns[pattern], dir=int(record["direction_id"])))
    runs.sort(key=lambda r: (r["d"][0], r["id"]))
    assert merged == 116 and sum(len(t["s"]) for t in runs) == 15257
    assert min(t["a"][0] for t in runs) == 276 and max(t["a"][-1] for t in runs) == 1551
    assert max(t["d"][-1] for t in runs) == 1551
    assert all(t["dir"] in (0, 1) and len(t["g"]) == len(t["s"]) - 1 for t in runs)
    assert len(segments) == 101 and max(offsets) < 75

    od = [
        [ids[r["origin"]], ids[r["destination"]], int(r["hour"]),
         float(r["mean_weekday_riders"])]
        for r in table("bart_od_weekday_mean.csv.gz")
    ]
    days = [[r["date"], int(r["weekday_boardings"])]
            for r in table("bart_daily_weekday_boardings.csv")]
    assert len(od) == len(set((o, d, h) for o, d, h, q in od)) == 45274
    assert len(set((o, d) for o, d, h, q in od)) == 2450
    assert all(o != d and 5 <= h <= 23 and q > 0 for o, d, h, q in od)
    assert len(days) == len(set(t[0] for t in days)) == 123 and sorted(days) == days
    mean = statistics.mean(r[1] for r in days)
    assert abs(sum(r[3] for r in od) - mean) < 0.1

    print(f"{len(stations)} stations, {len(segments)} directed segments, "
          f"{len(runs)} trips, {merged} adjacent SFIA records consolidated.")
    print(f"Nearest vertex distance in meters, median {statistics.median(offsets):.1f}, "
          f"max {max(offsets):.1f}.")
    print(f"OD records {len(od)}, weekday totals {len(days)}, average {mean:,.3f}.")
    lines = [dict(name=n, color=c) for n, c in COLORS.items()]
    return dict(stops=stations, lines=lines, trips=runs, segments=segments,
                od=od, days=days, start=276, end=1551)


if __name__ == "__main__":
    data = build()
    target = BASE / "src" / "data.json"
    target.parent.mkdir(exist_ok=True)
    target.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False,
                                 separators=(",", ":")), encoding="utf-8")
    print(target.name, target.stat().st_size, "bytes")

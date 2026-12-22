#!/usr/bin/env python3
"""Split the BART hourly OD archive into one gzip file per calendar year, check the parts, or join them back.

  python split_demand.py split --archive demand.csv.gz --out demand_by_year
  python split_demand.py check --archive demand.csv.gz --parts demand_by_year
  python split_demand.py join  --parts demand_by_year --out demand.csv.gz

split  writes demand_<year>.csv.gz (each starts with the header line), MANIFEST.csv and MANIFEST.json.
       Rows keep their order. Parts are written with gzip level 9 and no time stamp, so the same
       archive always gives the same files (the sha256 values in MANIFEST.csv can be compared).
check  confirms that header + rows of the parts, in year order, are byte for byte the unpacked archive.
join   writes one archive from the parts and checks its unpacked content against MANIFEST.json.
       The joined .gz is not the same bytes as the original .gz (other compressor), its content is.
Only the Python standard library is used.
"""
import argparse, csv, gzip, hashlib, json, pathlib, sys

BLOCK = 1 << 24


def _blocks(path):
    """Unpacked content of a gzip file, in blocks that end on a line end."""
    rest = b""
    with gzip.open(path, "rb") as f:
        while True:
            b = f.read(BLOCK)
            if not b:
                break
            b = rest + b
            cut = b.rfind(b"\n") + 1
            rest = b[cut:]
            if cut:
                yield b[:cut]
    if rest:
        yield rest


def _runs(block):
    """Cut a block of whole lines into runs of lines of one year: (year, bytes, lines)."""
    y = block[:4]
    n = block.count(b"\n") + (0 if block.endswith(b"\n") else 1)
    if 1 + block.count(b"\n" + y) == n:
        yield y, block, n
        return
    cur, buf, k = None, [], 0
    for line in block.splitlines(keepends=True):
        if line[:4] != cur:
            if buf:
                yield cur, b"".join(buf), k
            cur, buf, k = line[:4], [], 0
        buf.append(line); k += 1
    if buf:
        yield cur, b"".join(buf), k


def _sha_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 22), b""):
            h.update(b)
    return h.hexdigest()


def split(archive, out):
    archive, out = pathlib.Path(archive), pathlib.Path(out)
    out.mkdir(parents=True, exist_ok=True)
    h_all, header, W, info, order, grouped = hashlib.sha256(), None, {}, {}, [], True
    for block in _blocks(archive):
        h_all.update(block)
        if header is None:
            cut = block.find(b"\n") + 1
            header, block = block[:cut], block[cut:]
            if not block:
                continue
        for y, data, n in _runs(block):
            if not y.isdigit():
                sys.exit(f"a row does not start with a year: {data[:60]!r}")
            if y not in W:
                raw = open(out / f"demand_{y.decode()}.csv.gz", "wb")
                W[y] = (gzip.GzipFile(filename="", mode="wb", fileobj=raw, compresslevel=9, mtime=0), raw)
                W[y][0].write(header)
                info[y] = dict(rows=0, first=data[:10].decode(), last="")
            if order and order[-1] != y and y in order:
                grouped = False                       # a year comes back after another year: order cannot be rebuilt by year
            if not order or order[-1] != y:
                order.append(y)
            W[y][0].write(data)
            info[y]["rows"] += n
            last = data.rstrip(b"\n")
            info[y]["last"] = last[last.rfind(b"\n") + 1:][:10].decode()
    for gz, raw in W.values():
        gz.close(); raw.close()
    years = sorted(W)
    grouped = grouped and order == years
    parts = []
    for y in years:
        p = out / f"demand_{y.decode()}.csv.gz"
        parts.append(dict(file=p.name, rows=info[y]["rows"], bytes=p.stat().st_size, MiB=round(p.stat().st_size / 2**20, 2),
                          first_date=info[y]["first"], last_date=info[y]["last"], sha256=_sha_file(p)))
    with open(out / "MANIFEST.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(parts[0])); w.writeheader(); w.writerows(parts)
    man = dict(archive_bytes=archive.stat().st_size, archive_sha256=_sha_file(archive), unpacked_sha256=h_all.hexdigest(), header=header.decode().strip(),
               rows=sum(p["rows"] for p in parts), parts=len(parts), parts_bytes=sum(p["bytes"] for p in parts),
               largest_part_MiB=max(p["MiB"] for p in parts), rows_grouped_by_year_in_archive=grouped)
    json.dump(man, open(out / "MANIFEST.json", "w"), indent=1)
    return man, parts


def _parts(folder):
    fs = sorted(pathlib.Path(folder).glob("demand_*.csv.gz"))
    if not fs:
        sys.exit(f"no demand_<year>.csv.gz in {folder}")
    return fs


def _joined(folder):
    """Header once, then the rows of every part in year order."""
    first = True
    for p in _parts(folder):
        skip = True
        for block in _blocks(p):
            if skip:
                cut = block.find(b"\n") + 1
                if first:
                    yield block[:cut]
                block, skip, first = block[cut:], False, False
            if block:
                yield block


def check(archive, folder):
    ha, hp, na, npn = hashlib.sha256(), hashlib.sha256(), 0, 0
    for b in _blocks(archive):
        ha.update(b); na += len(b)
    for b in _joined(folder):
        hp.update(b); npn += len(b)
    return dict(archive_unpacked_bytes=na, parts_unpacked_bytes=npn, archive_unpacked_sha256=ha.hexdigest(), parts_unpacked_sha256=hp.hexdigest(),
                identical=ha.hexdigest() == hp.hexdigest())


def join(folder, out):
    h = hashlib.sha256()
    with open(out, "wb") as raw, gzip.GzipFile(filename="", mode="wb", fileobj=raw, compresslevel=9, mtime=0) as gz:
        for b in _joined(folder):
            gz.write(b); h.update(b)
    want = json.load(open(pathlib.Path(folder) / "MANIFEST.json"))["unpacked_sha256"]
    return dict(out=str(out), unpacked_sha256=h.hexdigest(), matches_manifest=h.hexdigest() == want)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("split"); s.add_argument("--archive", required=True); s.add_argument("--out", required=True)
    c = sub.add_parser("check"); c.add_argument("--archive", required=True); c.add_argument("--parts", required=True)
    j = sub.add_parser("join"); j.add_argument("--parts", required=True); j.add_argument("--out", required=True)
    a = ap.parse_args()
    if a.cmd == "split":
        man, parts = split(a.archive, a.out)
        print(json.dumps(dict(manifest=man, parts=parts), indent=1))
    elif a.cmd == "check":
        r = check(a.archive, a.parts); print(json.dumps(r, indent=1)); sys.exit(0 if r["identical"] else 1)
    else:
        r = join(a.parts, a.out); print(json.dumps(r, indent=1)); sys.exit(0 if r["matches_manifest"] else 1)


if __name__ == "__main__":
    main()

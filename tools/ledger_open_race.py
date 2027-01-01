#!/usr/bin/env python3
"""Open one durable ledger from four processes at the same moment, many times.

    python ledger_open_race.py DIR_WITH_durable_ledger.py

Compares a ledger that does not exist yet with one that does.
"""
import multiprocessing as mp
import sqlite3
import sys
import tempfile

sys.path.insert(0, sys.argv[1])
from durable_ledger import DurableLedger  # noqa: E402

TRIALS = 300


def work(path, gate, out):
    gate.wait()
    try:
        DurableLedger(path).append({"x": 1})
        out.put("ok")
    except sqlite3.OperationalError as e:
        out.put(str(e))


def failed(existing):
    with tempfile.TemporaryDirectory() as folder:
        path = folder + "/ledger.db"
        if existing:
            DurableLedger(path).close()
        gate, out = mp.Event(), mp.SimpleQueue()
        workers = [mp.Process(target=work, args=(path, gate, out)) for _ in range(4)]
        for w in workers:
            w.start()
        gate.set()
        for w in workers:
            w.join()
        return any(out.get() != "ok" for _ in workers)


if __name__ == "__main__":
    for name, existing in (("new", False), ("existing", True)):
        count = sum(failed(existing) for _ in range(TRIALS))
        print(f"{name} ledger: {count} of {TRIALS} trials had an error")
        if count:
            print(f"{name} ledger: FAULT SEEN")

#!/usr/bin/env python3
"""Stress the first moments of a durable ledger's life.

    python ledger_init_stress.py DIR_WITH_durable_ledger.py

Scenarios and pass criteria, fixed before the fix was written:

  first-open   6 processes open a ledger that does not exist and append once.
               Pass: no process reports an error and all 6 entries are there.
  killed-init  6 processes do the same; 3 are killed at a random moment in the
               first 15 ms. Pass: no survivor reports an error, every
               acknowledged entry is present, and the ledger opens, verifies
               and accepts another entry.
  restart      4 processes each close and reopen the ledger 10 times, appending
               once each time. Pass: no error and all 40 entries are there.

Exit code 1 if any trial fails. Every distinct error is printed, not only counted.
"""
import collections
import multiprocessing as mp
import os
import random
import signal
import sys
import tempfile
import time

sys.path.insert(0, sys.argv[1])
from durable_ledger import DurableLedger  # noqa: E402

TRIALS = {"first-open": 400, "killed-init": 400, "restart": 40}
SEED = 20270101


def work(path, gate, ack, err, rounds):
    os.close(gate[1])
    os.read(gate[0], 1)  # returns when the parent closes its end; safe if a sibling is killed
    try:
        for _ in range(rounds):
            led = DurableLedger(path)
            entry = led.append({"pid": os.getpid()})
            os.write(ack, f"{entry.hash}\n".encode())
            led.close()
    except Exception as e:
        os.write(err, f"{type(e).__name__}: {e}\n".encode())


def trial(processes, rounds, kills, rng):
    """Return the list of things that went wrong."""
    with tempfile.TemporaryDirectory() as folder:
        path, gate = f"{folder}/ledger.db", os.pipe()
        flags = os.O_WRONLY | os.O_CREAT | os.O_APPEND
        ack, err = os.open(f"{folder}/ack", flags), os.open(f"{folder}/err", flags)
        workers = [mp.Process(target=work, args=(path, gate, ack, err, rounds)) for _ in range(processes)]
        for w in workers:
            w.start()
        os.close(gate[1])
        for w in rng.sample(workers, kills):
            time.sleep(rng.uniform(0, 0.005))
            os.kill(w.pid, signal.SIGKILL)
        for w in workers:
            w.join()
        for fd in (gate[0], ack, err):
            os.close(fd)
        wrong = open(f"{folder}/err").read().splitlines()
        acked = set(open(f"{folder}/ack").read().split())
        try:
            led = DurableLedger(path)
            led.verify()
            present = {e.hash for e in led}
            if not kills and len(present) != processes * rounds:
                wrong.append(f"expected {processes * rounds} entries")
            if acked - present:
                wrong.append("acknowledged entry lost")
            led.append({"after": True})
            led.verify()
            led.close()
        except Exception as e:
            wrong.append(f"afterwards, {type(e).__name__}: {e}")
        return wrong


if __name__ == "__main__":
    rng, failed = random.Random(SEED), 0
    for name, (processes, rounds, kills) in {"first-open": (6, 1, 0), "killed-init": (6, 1, 3),
                                             "restart": (4, 10, 0)}.items():
        results = [trial(processes, rounds, kills, rng) for _ in range(TRIALS[name])]
        bad = sum(bool(r) for r in results)
        failed += bad
        print(f"{name}: {bad} of {TRIALS[name]} trials failed", flush=True)
        for text, n in collections.Counter(x for r in results for x in r).most_common():
            print(f"    {n} x {text}")
    print("STRESS PASS" if not failed else "STRESS FAIL")
    sys.exit(bool(failed))

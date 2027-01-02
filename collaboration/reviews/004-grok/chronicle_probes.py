"""Grok's probes for the merged Chronicle reader fix.

    python3 chronicle_probes.py MERGED_DIR [BEFORE_FIX_DIR] [PRE_REVIEW_DIR]

Each DIR holds a chronicle.py. Faults are injected in-process, except the
SIGKILL cases and the read-only mount case, which are real. No power is cut.

HELD = the property held. FOUND = a weakness was observed. NOTE = observation.
"""
import contextlib, errno, fcntl, importlib.util, os, signal, subprocess, sys, tempfile, threading, time

REAL_FSYNC, REAL_TRUNC, REAL_OPEN, REAL_WRITE = os.fsync, os.ftruncate, os.open, os.write


def load(d, name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(d, "chronicle.py"))
    m = importlib.util.module_from_spec(spec)
    sys.modules[name] = m
    spec.loader.exec_module(m)
    return m


def say(found, pid, text):
    print(f"{'FOUND' if found else 'HELD '} {pid}  {text}")


def note(pid, text):
    print(f"NOTE  {pid}  {text}")


def ns(c):
    return [e.payload["n"] for e in c.entries]


def fresh(m, d, name):
    p = os.path.join(d, name)
    c = m.Chronicle(p)
    c.append({"n": 0}, 0)
    return p, c


def kill_before_final_sync(d, p, n=1):
    """A real child process writes a complete entry and SIGKILLs itself at its second fsync."""
    code = f"""
import os, signal, sys
sys.path.insert(0, {d!r})
from chronicle import Chronicle
c = Chronicle({p!r}); real = os.fsync; w = os.write; done = [False]
def wr(fd, b):
    if b == b"\\n": done[0] = True
    return w(fd, b)
def f(fd):
    if done[0]: os.kill(os.getpid(), signal.SIGKILL)
    real(fd)
os.fsync = f; os.write = wr
c.append({{"n": {n}}}, 1)
"""
    r = subprocess.run([sys.executable, "-c", code])
    assert r.returncode == -signal.SIGKILL, r.returncode


@contextlib.contextmanager
def patched(**kw):
    old = {k: getattr(os, k) for k in kw}
    for k, v in kw.items():
        setattr(os, k, v)
    try:
        yield
    finally:
        for k, v in old.items():
            setattr(os, k, v)


def sync_counter(path):
    ino = os.stat(path).st_ino
    calls = []

    def f(fd):
        if os.fstat(fd).st_ino == ino:
            calls.append(fd)
        REAL_FSYNC(fd)
    return calls, f


def fail(code):
    def f(*a):
        raise OSError(code, os.strerror(code))
    return f


def opens(m, p):
    try:
        return ns(m.Chronicle(p))
    except OSError as e:
        return errno.errorcode.get(e.errno, str(e))


def main():
    merged = os.path.abspath(sys.argv[1])
    m = load(merged, "merged")
    d = tempfile.mkdtemp(prefix="chron-probe-")

    # R1: real cross-process writer paused at final sync, then fails.
    p, _ = fresh(m, d, "r1")
    code = f"""
import os, sys, errno
sys.path.insert(0, {merged!r})
from chronicle import Chronicle
c = Chronicle({p!r}); real = os.fsync; k = [0]
def f(fd):
    k[0] += 1
    if k[0] == 2:
        print("paused", flush=True); sys.stdin.readline()
        raise OSError(errno.EIO, "injected")
    real(fd)
os.fsync = f
try: c.append({{"n": 1}}, 1)
except OSError: pass
"""
    w = subprocess.Popen([sys.executable, "-c", code], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    assert w.stdout.readline().strip() == "paused"
    seen = {}

    def look(tag, mod):
        seen[tag] = ns(mod.Chronicle(p))
    t = threading.Thread(target=look, args=("new", m)); t.start(); t.join(0.5)
    waited = t.is_alive()
    if len(sys.argv) > 2:
        look("old", load(sys.argv[2], "before"))
    w.stdin.write("go\n"); w.stdin.flush(); w.wait(); t.join(5)
    say(not waited or seen["new"] != [0], "R1", f"reader in another process during a failing final sync: waited={waited}, saw={seen['new']}")
    if "old" in seen:
        note("R1b", f"a reader from before this fix saw {seen['old']} in the same window (the documented mixed-version case)")

    # R2
    p, _ = fresh(m, d, "r2")
    kill_before_final_sync(merged, p)
    calls, f = sync_counter(p)
    with patched(fsync=f):
        got = ns(m.Chronicle(p))
    say(not calls, "R2", f"open after a writer was SIGKILLed before its final sync: saw={got}, ledger syncs={len(calls)}")

    # R3: gap between the shared lock and the exclusive lock on the torn-tail path.
    p, _ = fresh(m, d, "r3")
    with open(p, "ab") as fh:
        fh.write(b'{"torn')
    orig = m.Chronicle._locked
    calls, f = sync_counter(p)

    @contextlib.contextmanager
    def racing(self):
        kill_before_final_sync(merged, p)   # another writer repairs the tail, appends, dies before final sync
        calls.clear()
        with orig(self) as fd:
            yield fd
    m.Chronicle._locked = racing
    try:
        with patched(fsync=f):
            c = m.Chronicle(p)
    finally:
        m.Chronicle._locked = orig
    anchor = m.make_anchor(c)
    say(ns(c) == [0, 1] and not calls, "R3", f"torn-tail open racing a writer killed before final sync: saw={ns(c)}, ledger syncs after that write={len(calls)}, anchor count={anchor['count']}")

    # R4: an already-open handle takes in an unsynced entry, then its own append fails before any sync.
    p, _ = fresh(m, d, "r4")
    other = m.Chronicle(p)
    kill_before_final_sync(merged, p)
    calls, f = sync_counter(p)
    with patched(write=fail(errno.ENOSPC), ftruncate=fail(errno.EIO), fsync=f):
        try:
            other.append({"n": 2}, 2)
        except OSError:
            pass
    anchor = m.make_anchor(other)
    say(ns(other) == [0, 1] and not calls, "R4", f"open handle whose catch-up is followed by ENOSPC and a failed rollback: holds={ns(other)}, ledger syncs={len(calls)}, anchor count={anchor['count']} (needs two faults)")

    # R5: error handling on the read sync.
    p, _ = fresh(m, d, "r5")
    res = {}
    for code_ in (errno.EIO, errno.EROFS, errno.EINVAL, errno.ENOTSUP):
        with patched(fsync=fail(code_)):
            res[errno.errorcode[code_]] = opens(m, p)
    say(any(isinstance(v, list) for v in res.values()), "R5", f"read-sync errors on a writable file system: {res}")
    real_vfs = os.fstatvfs

    class RO:
        f_flag = os.ST_RDONLY
    res = {}
    for code_ in (errno.EIO, errno.EROFS, errno.EINVAL):
        with patched(fsync=fail(code_), fstatvfs=lambda fd: RO):
            res[errno.errorcode[code_]] = opens(m, p)
    say(res != {"EIO": "EIO", "EROFS": "EROFS", "EINVAL": [0]}, "R6", f"read-sync errors with ST_RDONLY injected: {res}")

    # R7: failed final sync and failed rollback.
    p, c = fresh(m, d, "r7")
    other = m.Chronicle(p)
    k = [0]

    def second(fd):
        k[0] += 1
        if k[0] >= 2:
            raise OSError(errno.EIO, "injected")
        REAL_FSYNC(fd)
    with patched(fsync=second, ftruncate=fail(errno.EIO)):
        try:
            c.append({"n": 1}, 1)
        except OSError:
            pass
    note("R7", f"after failed final sync and failed rollback: writer handle={ns(c)}, reopened={ns(m.Chronicle(p))}")
    other.append({"n": 2}, 2)
    note("R7b", f"another handle already open builds on that entry without reopening: {ns(other)}")
    again = m.Chronicle(p); again.append({"n": 1}, 1)
    note("R7c", f"a blind retry after reopening gives {ns(again)} (documented)")

    # R8: rollback truncates, then its sync fails.
    p, c = fresh(m, d, "r8")
    k[0] = 0
    with patched(fsync=second):
        try:
            c.append({"n": 1}, 1)
        except OSError:
            pass
    note("R8", f"rollback truncated but its sync failed: reopened={ns(m.Chronicle(p))}")

    # R9: torn tail on a read-only file system.
    p, _ = fresh(m, d, "r9")
    with open(p, "ab") as fh:
        fh.write(b'{"torn')

    def ro(path, flags, *a, **kw):
        if flags & os.O_ACCMODE != os.O_RDONLY:
            raise OSError(errno.EROFS, os.strerror(errno.EROFS))
        return REAL_OPEN(path, flags, *a, **kw)
    with patched(open=ro):
        r = opens(m, p)
    say(r != [0], "R9", f"torn tail, write open fails with EROFS (injected): {r}")
    if len(sys.argv) > 2:
        with patched(open=ro):
            note("R9b", f"same case before this fix: {opens(sys.modules['before'], p)}")

    # R10: no fcntl.
    p, _ = fresh(m, d, "r10")
    saved = m.fcntl; m.fcntl = None
    try:
        with patched(fsync=fail(errno.EBADF)):
            r = opens(m, p)
    finally:
        m.fcntl = saved
    say(r != [0], "R10", f"without fcntl (simulated) an open does not sync: {r}")

    # R11: many readers and writers, real processes.
    p, _ = fresh(m, d, "r11")
    wr = f"import sys; sys.path.insert(0,{merged!r}); from chronicle import Chronicle\nc=Chronicle({p!r})\nfor i in range(40): c.append({{'n':i}})"
    rd = f"import sys; sys.path.insert(0,{merged!r}); from chronicle import Chronicle\nlast=0\nfor i in range(60):\n c=Chronicle({p!r}); assert c.verify()[0] and len(c.entries)>=last; last=len(c.entries)"
    ps = [subprocess.Popen([sys.executable, "-c", s]) for s in [wr] * 3 + [rd] * 3]
    codes = [x.wait() for x in ps]
    c = m.Chronicle(p)
    say(any(codes) or len(c.entries) != 121 or not c.verify()[0], "R11", f"3 writer and 3 reader processes: exit codes={codes}, entries={len(c.entries)}")

    if len(sys.argv) > 3:
        pre = load(sys.argv[3], "pre")
        p, _ = fresh(m, d, "r12")
        res = {}
        for code_ in (errno.EROFS, errno.EINVAL):
            with patched(fsync=fail(code_)):
                res[errno.errorcode[code_]] = opens(pre, p)
        note("R12", f"the pre-review version on a writable file system: {res}")


if __name__ == "__main__":
    main()

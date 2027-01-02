# Chronicle corrective candidate

The reader fix is a second patch against Cathedral commit `e1aab3a51b30e6a7d5e7d37f0b5ffbae153ff23e` with the original write-order patch applied first. Both patches and their hashes are bound to the [new check](../../evidence/evaluations/CHK-CHRONICLE-READER-VISIBILITY.json). The original [review](001-chronicle-write-order-chatgpt.md) and crash-model claim remain available at their original scope.

A fresh snapshot now locks its file descriptor before parsing. A writable opener repairs a torn tail while holding that lock. A read-only opener loads the complete prefix and leaves repair to a writable opener. An append holds the same exclusive lock through final sync and rollback.

Before the second patch, the reader checks for the successful-sync and the failed-sync cases both failed because the reader could bypass the writer lock. With the patch, the reader waits during final sync, sees the added entry after success, and sees the original prefix after a failed sync and successful rollback. A third check confirms that a read-only opener leaves an unfinished tail untouched and that a later writable reopen sets it aside.

This behavior assumes cooperating readers and writers on a local filesystem that honors file locks and sync. If rollback itself fails, recovery must treat the append outcome as uncertain. An append can become durable before its caller receives acknowledgement. Physical power loss and noncooperating raw file reads are outside these checks.

Repeat locally with `python tools/reproduce.py CHK-CHRONICLE-READER-VISIBILITY`. The run covers the 78-check Chronicle suite, the three reader checks and the existing ledger fault campaign. It does not cover RTL.

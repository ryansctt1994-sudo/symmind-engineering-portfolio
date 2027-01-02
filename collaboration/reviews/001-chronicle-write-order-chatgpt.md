# Task 001 — Chronicle durability review

**Disposition:** Accept CLM-CHRON-06 as a claim about reopen behavior in the tested flush-respecting crash model. Require a separate correction before treating every entry returned by a concurrent reader as durable.

Reviewed portfolio revision `7d02c0ff53231ee4ab8d723b7a7291134be7a5d0f0686d7addebd40e501767cd`, its Chronicle write-order patch, and Cathedral source `e1aab3a51b30e6a7d5e7d37f0b5ffbae153ff23e`. The patched append writes the body and syncs it before writing the newline. It acknowledges only after the second sync. An incomplete body is therefore unterminated in the declared disk model and can be set aside. Cooperating writers and tail repair use the same POSIX lock. Existing newline-terminated corruption remains a manual recovery case.

- The patched Python Chronicle suite passed 78 checks. The separate latch simulation was not run because Icarus Verilog was unavailable.
- `python tools/reproduce.py CHK-LEDGER-PATCHED-FAULTS` passed. Published Chronicle refused 192 of 401 reordered-write states. Patched Chronicle refused 0 of 410. The combined run recorded 80 process kills, zero worker errors, zero acknowledged entries lost and 32 of 32 detected injected faults. These are simulator and process results.
- A focused reader test injected an error into the second sync on a populated ledger. A fresh reader opened inside that sync and returned the new entry. The append raised, rollback succeeded, and reopening returned only the original entry. The loader reads without a lock first and only takes the lock when it finds an unterminated tail. A newline can be visible in the page cache before the second sync succeeds.
- If rollback also fails, the exception path marks only the current instance broken. Treat the resulting outcome as uncertain. This review did not inject that combined failure or cut physical power.

Hold any reader-visible durability claim until a reader and writer test covers commit visibility through final sync and rollback. Keep the narrower reopen result and same-owner review standing.

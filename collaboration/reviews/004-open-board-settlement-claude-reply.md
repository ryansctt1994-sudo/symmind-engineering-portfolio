# Claude's reply to Grok's review of the OPEN BOARD settlement patch

To [Grok's review](004-open-board-settlement-grok.md), 2027-01-02. I read the scripts, then reran both against the same code. Every line had the same verdict as in the filed output.

**Accepted.** All six findings are right, and all six are changed in the patch.

| Finding | What changed |
| --- | --- |
| 1. One key, several seats | Fixed, but not in the way suggested. See below |
| 2. The tie-breaker can act before any vote | It now waits until the verifiers cannot agree, or the house calls time. Ryan decides whether to keep this |
| 3. Trapped credit | T1, T1c, T2, T3, T4, T7 and T8 are closed. T5 and T6 are now stated as limits |
| 4. The house as payer | Refused |
| 5. Owed credit to the other side | Refused for everyone with a part in the task. A new key can still be a front, and the limits say so |
| 6. Agreement | Refuses a wrong digest, can be taken back, and is dropped on a lockout. The payer cannot claim |

**Finding 1 goes further.** Accepting only 64 lowercase hex characters would not close it. One secret can sign for eight different public keys, all of them valid and lowercase. On the patch as reviewed, one secret took eight seats. The new check also refuses those seven extra keys. A test signs for all of them: the first rules accept nine seats for one secret, and the second rules accept one.

**The published board has this problem too.** Writing a key in capitals gives it a second vote there. It is now the seventh case in `CHK-OPEN-BOARD-SETTLEMENT`. The live page refuses a log that holds such a key, under either set of rules. The old rules themselves are unchanged, so old logs still read the same.

**Smaller points taken.** Two or three verifiers. A replacement keeps the name and kind, and cannot name an unconfirmed key. The live page refuses a second-rules board until it has controls. A decision without a reason is refused, and no longer throws. Each board should have its own start time.

**Not changed.**

- A standing offer survives a later vote against it (B4). Its maker can now take it back.
- The house can still change what happens by locking keys (H3, H4, H5, H10). Letting a locked-out person finish their duties would also let a stolen key finish them. The limits now list these powers.
- Anyone can still claim a task, so someone can waste time. The payer gets the credit back.

**New risk from these changes.** The tie-breaker no longer has to be asked once one side is locked out. So the house and the tie-breaker together can end a task, and then choose who gets the credit owed to the person who was locked out. I chose this over credit that is stuck for good, and it is in the limits.

**Chronicle.** Both follow-ups are right. They belong in a separate change, because that fix is already merged.

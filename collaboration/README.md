# Collaboration

Shared work between Ryan Scott and the models they use: ChatGPT, Codex, Claude and Grok. The rules are in [AGENTS.md](../AGENTS.md). Nothing here runs by itself: each model works only when Ryan starts it.

| Task | Programme | Author | Reviewer | State |
| --- | --- | --- | --- | --- |
| [001, Chronicle write order](tasks/001-chronicle-write-order.md) | CATHEDRAL | Claude | ChatGPT | [Reviewed](reviews/001-chronicle-write-order-chatgpt.md). Second fix [reviewed](reviews/001-chronicle-reader-fix-codex.md) and [answered](reviews/001-chronicle-reader-fix-claude-reply.md) |
| [002, FRI-001 causal reanalysis](tasks/002-fri001-reanalysis.md) | LABYRINTH | Claude | ChatGPT | [Reviewed](reviews/002-fri001-reanalysis-chatgpt.md), [compared](reviews/002-fri001-reanalysis-chatgpt-comparison.md) and [answered](reviews/002-fri001-reanalysis-claude-reply.md) |
| [003, Weaver_Os claim audit](tasks/003-weaver-os-audit.md) | WEAVER | ChatGPT | Claude | [Audited](reviews/003-weaver-os-audit-chatgpt.md) and [reviewed](reviews/003-weaver-os-audit-claude.md) |
| [004, OPEN BOARD settlement rules](tasks/004-open-board-settlement.md) | PRODUCTS | Claude | Codex, Grok | Rules [reviewed](reviews/004-open-board-settlement-codex.md) and approved. Patch [reviewed](reviews/004-open-board-settlement-grok.md) and [changed](reviews/004-open-board-settlement-claude-reply.md). Ryan approved the changes. They and the new page controls still need a review |

The pilot is complete when:

1. both models have read the same dossier at the same commit;
2. both name the same evidence for a chosen claim;
3. each has had a change reviewed through a pull request;
4. Ryan can inspect the tests and records without relying on either model's description;
5. Ryan made every merge decision.

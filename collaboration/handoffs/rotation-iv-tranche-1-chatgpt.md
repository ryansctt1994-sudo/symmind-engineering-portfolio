# Rotation IV first tranche

## ENG-01

The original review commit `7bcc79a` remains the basis for disposition. Send that commit and this follow-up branch to a reviewer who did not author either change. Ask for two recorded decisions. First, accept, revise or reject the bounded Chronicle crash-reopen claim and the proposed reader correction separately. Second, accept, revise or reject the WEAVER evidence limits and the distinction between the demo and replay tests. Record the rationale, exact revision and evidence for each. The author has prepared the handoff. The disposition and Ryan's publication approval remain pending.

## ENG-02

The [corrective candidate](../reviews/001-chronicle-reader-correction-chatgpt.md) applies after the existing write-order patch. In `CHK-CHRONICLE-READER-VISIBILITY`, all 78 baseline checks and three reader checks passed. Patched Chronicle reopened in all 410 tested states with reordered writes. Published Chronicle refused 192 of 401. The original review and checks remain available for comparison.

## SCI-01

The [reviewer instructions](../../research/studies/fri-001-causal-paired/REPRODUCE.md) cover the pinned FRI-001 causal study, separate exploratory sensitivity analysis and reproducibility receipt. The original source requires owner-cleared access. An external reviewer should run under separate custody and return the environment, output hashes, mismatch details and their own interpretation.

The local clean-environment run used Python 3.12.14 and NumPy 2.3.5. It reproduced the 37/40 versus 35/40 baseline, matched the 4,000 frozen outcome rows byte for byte, and matched the stored exploratory log byte for byte. The outcome SHA-256 is `cdc1f5c7df3a966fd0f7a6c95ec8f9f364b66bd5e69443667ef7a41a7c722b04`. The runner also rejected a wrong source hash and an existing output directory. These are same-owner results.

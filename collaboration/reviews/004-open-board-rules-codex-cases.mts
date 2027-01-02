import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const engine = await import(pathToFileURL(process.argv[2]).href);
const legacy = await import(pathToFileURL(process.argv[3]).href);
const at = "2027-01-02T00:00:00.000Z";
const secret = (label: string) => ("local fixture " + label + " ").repeat(3);
const reason = "Reviewer recorded a dispute decision for this fixture";

function board(rules = 2, api = engine, fund = true) {
  const ids: Record<string, string> = { house: api.HOUSE_ID };
  const vault = { [api.HOUSE_ID]: secret("house") };
  let log = [api.genesisEntry(vault[api.HOUSE_ID], at, rules)];
  const state = () => api.fold(log);
  const task = () => state().tasks[0];
  function cmd(who: string, type: string, body: object = {}, ok = true) {
    const result = api.apply(
      log,
      { actorId: ids[who], taskId: task()?.id, type, ...body, at },
      vault,
    );
    assert.equal(result.ok, ok, result.reason);
    assert.equal(result.state.chain.ok, true);
    log = result.log;
    return result;
  }
  function join(name: string, predecessor?: string) {
    const result = cmd("none", "REGISTER", {
      name,
      kind: "human",
      secret: secret(name),
      ...(predecessor ? { replaces: ids[predecessor] } : {}),
    });
    ids[name] = result.storeSecret.id;
    vault[ids[name]] = result.storeSecret.secret;
  }
  for (const name of [
    "author",
    "payer",
    "worker",
    "judgeA",
    "judgeB",
    "tie",
    "other",
  ])
    join(name);
  if (rules === 2)
    for (const name of ["judgeA", "judgeB", "tie"])
      cmd("house", "ADMIT", { targetId: ids[name] });
  cmd("house", "MINT", { toId: ids.payer, amount: 20 });
  cmd("author", "POST", {
    title: "Review fixture",
    pinnedInput: "policy input",
    knownDefects: "none",
    bounty: 20,
  });
  if (fund) {
    cmd(
      "payer",
      "FUND",
      rules === 2
        ? { verifiers: [ids.judgeA, ids.judgeB], tiebreakerId: ids.tie }
        : {},
    );
  }
  const submit = (who = "worker", digest = task().committedDigest) => {
    cmd(who, "CLAIM");
    cmd(who, "SUBMIT", { transcript: "review fixture", manifestHash: digest });
  };
  const agree = (who: string, outcome: string) =>
    cmd(who, "AGREE", { submission: task().submission, outcome });
  const decide = (outcome: string, ok = true) =>
    cmd("tie", "DECIDE", { reason, outcome }, ok);
  const tally = () =>
    Object.values(state().balances).reduce((a, b) => Number(a) + Number(b), 0) +
    task().escrow +
    task().owed;
  return {
    ids,
    cmd,
    join,
    task,
    state,
    submit,
    agree,
    decide,
    tally,
    get log() {
      return log;
    },
  };
}

{
  const b = board();
  b.submit("payer");
  b.agree("payer", "PAID");
  assert.equal(b.task().status, "PAID");
  assert.equal(b.tally(), 20);
  console.log(
    "FAIL dual consent invariant: same payer/worker key settles via one AGREE",
  );
}
{
  const b = board();
  b.submit("worker", "0".repeat(64));
  b.cmd("worker", "ASK");
  b.decide("PAID", false);
  b.agree("payer", "PAID");
  b.agree("worker", "PAID");
  assert.equal(b.task().status, "PAID");
  console.log(
    "POLICY GAP: tie-breaker refuses digest mismatch, mutual agreement pays",
  );
}
{
  const b = board();
  b.submit();
  b.cmd("judgeA", "VERDICT", { vote: "PASS" });
  b.cmd("house", "REVOKE", { targetId: b.ids.judgeB });
  b.cmd("judgeB", "VERDICT", { vote: "PASS" }, false);
  assert.equal(b.task().verdicts.length, 1);
  b.cmd("payer", "ASK");
  b.decide("REFUNDED");
  assert.equal(b.state().balances[b.ids.payer], 20);
  assert.equal(b.tally(), 20);
  console.log(
    "POLICY GAP: selective house revocation preserves a vote but disables matching quorum",
  );
}
{
  const b = board();
  b.submit();
  b.cmd("judgeA", "VERDICT", { vote: "PASS" });
  b.join("secondKey", "judgeA");
  b.cmd("other", "REPLACE", { targetId: b.ids.secondKey }, false);
  b.cmd("secondKey", "VERDICT", { vote: "PASS" }, false);
  b.cmd("judgeA", "REPLACE", { targetId: b.ids.secondKey });
  b.cmd("secondKey", "VERDICT", { vote: "PASS" }, false);
  b.cmd("judgeA", "VERDICT", { vote: "PASS" }, false);
  b.cmd("judgeB", "VERDICT", { vote: "PASS" });
  b.cmd("payer", "CANCEL", {}, false);
  assert.equal(b.task().status, "PAID");
  assert.equal(b.state().balances[b.ids.worker], 20);
  assert.equal(b.tally(), 20);
  console.log(
    "PASS rotation retains a counted vote, and settled escrow cannot be cancelled or paid again",
  );
}
{
  const b = board();
  b.submit();
  b.cmd("house", "REVOKE", { targetId: b.ids.payer });
  b.cmd("worker", "ASK");
  b.decide("REFUNDED");
  assert.equal(b.task().owed, 20);
  b.cmd("house", "PAYOUT", { toId: b.ids.tie }, false);
  b.cmd("tie", "PAYOUT", { toId: b.ids.house }, false);
  b.cmd("tie", "PAYOUT", { toId: b.ids.other });
  b.cmd("house", "REVOKE", { targetId: b.ids.tie });
  b.cmd("house", "PAYOUT", { toId: b.ids.other });
  assert.equal(b.task().owed, 0);
  b.cmd("house", "PAYOUT", { toId: b.ids.other }, false);
  assert.equal(b.state().balances[b.ids.other], 20);
  assert.equal(b.tally(), 20);
  console.log(
    "POLICY GAP: refund reaches any co-approved destination, even after the first signer is revoked; second payment refused",
  );
}
{
  const b = board();
  b.cmd("worker", "CLAIM");
  b.cmd("payer", "ASK");
  b.cmd("tie", "RELEASE");
  b.cmd("worker", "CLAIM");
  b.cmd("tie", "RELEASE", {}, false);
  b.cmd("house", "REVOKE", { targetId: b.ids.worker });
  b.cmd("payer", "CANCEL");
  assert.equal(b.state().balances[b.ids.payer], 20);
  assert.equal(b.tally(), 20);
  console.log(
    "PASS reacquisition clears the previous release request; revocation releases an unfiled claim",
  );
}
{
  const b = board(1, legacy);
  b.submit();
  b.cmd("judgeA", "VERDICT", { vote: "PASS" });
  b.cmd("judgeB", "VERDICT", { vote: "PASS" });
  const updated = engine.fold(b.log);
  const old = legacy.fold(b.log);
  assert.equal(updated.chain.ok, true);
  assert.equal(updated.rules, 1);
  assert.deepEqual(updated.balances, old.balances);
  for (const [k, v] of Object.entries(old.tasks[0]))
    assert.deepEqual(updated.tasks[0][k], v);
  assert.equal(legacy.verifyChain(board().log).ok, false);
  console.log(
    "PASS fresh v1 settlement replays with identical legacy task fields and balances; old engine rejects v2",
  );
}
{
  const b = board();
  b.submit();
  b.cmd("worker", "ASK");
  b.cmd("house", "REVOKE", { targetId: b.ids.tie });
  b.cmd("judgeA", "VERDICT", { vote: "INCONCLUSIVE" });
  b.cmd("judgeB", "VERDICT", { vote: "INCONCLUSIVE" });
  b.cmd("payer", "CANCEL", {}, false);
  b.decide("REFUNDED", false);
  assert.equal(b.task().escrow, 20);
  assert.equal(b.tally(), 20);
  console.log(
    "KNOWN LIMIT: with two inconclusives, revoked tie-breaker and no agreement, escrow remains locked",
  );
}
{
  const b = board();
  b.submit();
  b.cmd("worker", "ASK");
  const vault = { [b.ids.tie]: secret("tie") };
  const decision = {
    type: "DECIDE",
    actorId: b.ids.tie,
    taskId: b.task().id,
    reason,
    at,
  };
  const paid = engine.apply(b.log, { ...decision, outcome: "PAID" }, vault);
  const refunded = engine.apply(
    b.log,
    { ...decision, outcome: "REFUNDED" },
    vault,
  );
  assert.equal(paid.ok, true);
  assert.equal(refunded.ok, true);
  assert.equal(engine.verifyChain(paid.log).ok, true);
  assert.equal(engine.verifyChain(refunded.log).ok, true);
  const sync = await import(
    new URL("./sync.ts", pathToFileURL(process.argv[2]))
  );
  assert.equal(
    sync.compareLogs(paid.log, refunded.log, b.log[0].body.publicKey).kind,
    "fork",
  );
  console.log(
    "PASS fork detection: opposite settlements can both verify separately; sync classifies them as a fork",
  );
}
{
  const b = board(2, engine, false);
  const panel = [b.ids.judgeA, b.ids.judgeB];
  for (let index = 2; index < 10; index++) {
    const name = `Panel ${index}`;
    b.join(name);
    b.cmd("house", "ADMIT", { targetId: b.ids[name] });
    panel.push(b.ids[name]);
  }
  const fund = (verifiers: string[], ok: boolean) =>
    b.cmd("payer", "FUND", { verifiers, tiebreakerId: b.ids.tie }, ok);
  assert.match(fund(panel.slice(0, 1), false).reason, /two to nine/);
  assert.match(fund(panel, false).reason, /two to nine/);
  fund(panel.slice(0, 9), true);
  assert.equal(b.task().verifiers.length, 9);
  b.submit();
  b.cmd("judgeA", "VERDICT", { vote: "PASS" });
  b.cmd("judgeB", "VERDICT", { vote: "PASS" });
  assert.equal(b.task().status, "PAID");
  assert.equal(b.tally(), 20);
  console.log(
    "PASS one and ten verifiers refused; a nine-seat panel still settles on two matching votes",
  );
}

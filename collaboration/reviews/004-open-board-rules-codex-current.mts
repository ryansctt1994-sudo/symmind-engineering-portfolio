import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const engineUrl = pathToFileURL(process.argv[2]);
const e = await import(engineUrl.href);
const old = await import(pathToFileURL(process.argv[3]).href);
const { compareLogs } = await import(new URL("./sync.ts", engineUrl));
const { publicKeyOf } = await import(new URL("./sign.ts", engineUrl));
const at = "2027-01-02T00:01:00.000Z";
const key = (label: string) => ("review fixture " + label + " ").repeat(3);
const names = [
  "author",
  "payer",
  "worker",
  "judgeA",
  "judgeB",
  "tie",
  "destination",
];
const reason = "Fixture decision with a written reason";

function fixture(api = e, rules = 2) {
  const ids: Record<string, string> = { house: api.HOUSE_ID };
  const vault: Record<string, string> = { [api.HOUSE_ID]: key("house") };
  let log = [api.genesisEntry(key("house"), at, rules)];
  const read = () => api.fold(log);
  const task = () => read().tasks[0];
  function send(who: string, type: string, extra: object = {}, allowed = true) {
    const result = api.apply(
      log,
      { actorId: ids[who], taskId: task()?.id, type, at, ...extra },
      vault,
    );
    assert.equal(result.ok, allowed, result.reason);
    assert.equal(result.state.chain.ok, true);
    log = result.log;
    return result;
  }
  function register(
    label: string,
    name = label,
    seed = key(label),
    replaces?: string,
  ) {
    const result = send("none", "REGISTER", {
      name,
      kind: "human",
      secret: seed,
      replaces,
    });
    ids[label] = result.storeSecret.id;
    vault[ids[label]] = seed;
  }
  for (const name of names) register(name);
  if (rules === 2) {
    for (const who of ["judgeA", "judgeB", "tie"])
      send("house", "ADMIT", { targetId: ids[who] });
  }
  send("house", "MINT", { toId: ids.payer, amount: 20 });
  send("author", "POST", {
    title: "Review fixture",
    pinnedInput: "input",
    knownDefects: "none",
    bounty: 20,
  });
  function fund(tie = "tie") {
    send(
      "payer",
      "FUND",
      rules === 2
        ? { verifiers: [ids.judgeA, ids.judgeB], tiebreakerId: ids[tie] }
        : {},
    );
  }
  function submit(digest = task().committedDigest) {
    send("worker", "CLAIM");
    send("worker", "SUBMIT", {
      manifestHash: digest,
      transcript: "receipt from the review fixture",
    });
  }
  return {
    send,
    register,
    fund,
    submit,
    ids,
    read,
    task,
    get log() {
      return log;
    },
  };
}

{
  const f = fixture();
  f.fund();
  assert.match(
    f.send("payer", "CLAIM", {}, false).reason,
    /payer cannot claim/,
  );
  f.submit("0".repeat(64));
  f.send(
    "payer",
    "AGREE",
    { submission: f.task().submission, outcome: "PAID" },
    false,
  );
  assert.equal(f.task().escrow, 20);
  console.log(
    "PASS v2 refuses the payer as worker and refuses payment by agreement on a wrong digest",
  );
}

{
  const f = fixture();
  f.fund();
  f.submit();
  f.send("payer", "AGREE", {
    submission: f.task().submission,
    outcome: "REFUNDED",
  });
  f.send("house", "REVOKE", { targetId: f.ids.payer });
  assert.equal(f.task().offers.payer, null);
  f.send("worker", "AGREE", {
    submission: f.task().submission,
    outcome: "REFUNDED",
  });
  assert.equal(f.task().escrow, 20);
  assert.match(
    f.send("tie", "DECIDE", { outcome: "REFUNDED", reason }, false).reason,
    /verifiers can still agree/,
  );
  f.send("house", "TIME");
  f.send("judgeA", "VERDICT", { vote: "PASS" });
  assert.equal(f.task().timeCalled, true);
  f.send("tie", "DECIDE", { outcome: "REFUNDED", reason });
  assert.equal(f.task().owed, 20);
  f.send("judgeB", "VERDICT", { vote: "PASS" }, false);
  console.log(
    "PASS revoked party's offer drops and ordinary quorum initially blocks the tie-breaker",
  );
  console.log(
    "APPROVED TRUST LIMIT: lockout permits TIME immediately and the tie-breaker can settle before the second PASS",
  );
}

{
  const f = fixture();
  f.register("alias", "Operator alias", key("house"));
  const principals = f.read().principals;
  const house = principals.find((p) => p.id === f.ids.house);
  const alias = principals.find((p) => p.id === f.ids.alias);
  assert.equal(house.publicKey, alias.publicKey);
  assert.notEqual(house.id, alias.id);
  f.send("house", "ADMIT", { targetId: f.ids.alias });
  f.fund("alias");
  f.submit();
  f.send("house", "REVOKE", { targetId: f.ids.payer });
  f.send("house", "TIME");
  f.send("alias", "DECIDE", { outcome: "REFUNDED", reason });
  assert.equal(f.task().owed, 20);
  f.send("house", "PAYOUT", { toId: f.ids.destination });
  assert.equal(f.task().owed, 20);
  f.send("alias", "PAYOUT", { toId: f.ids.destination });
  assert.equal(f.task().owed, 0);
  assert.equal(f.read().balances[f.ids.destination], 20);
  assert.equal(e.verifyChain(f.log, house.publicKey).ok, true);
  console.log(
    "FAIL v2 allows the canonical house public key in an ordinary seat; one key satisfies both owed-payout roles",
  );
}

{
  const f = fixture();
  f.fund();
  f.submit();
  const canonical = publicKeyOf(key("judgeA"));
  const spelling = canonical.toUpperCase();
  assert.notEqual(spelling, canonical);
  const alternate = e.principalId(spelling);
  const replay = e.seal(
    f.log,
    "REGISTER",
    alternate,
    {
      id: alternate,
      name: "Alternate spelling",
      kind: "human",
      publicKey: spelling,
    },
    key("judgeA"),
    at,
  );
  const ruling = e.verifyChain([...f.log, replay]);
  assert.equal(ruling.ok, false);
  assert.match(ruling.reason, /standard form/);
  f.register("successor", "judgeA", key("successor"), f.ids.judgeA);
  f.send("judgeA", "VERDICT", { vote: "PASS" });
  f.send("successor", "VERDICT", { vote: "PASS" }, false);
  f.send("judgeA", "REPLACE", { targetId: f.ids.successor });
  f.send("successor", "VERDICT", { vote: "PASS" }, false);
  f.send("judgeB", "VERDICT", { vote: "PASS" });
  assert.equal(f.read().balances[f.ids.worker], 20);
  console.log(
    "PASS alternate text spelling rejected; same-name replacement keeps the prior vote",
  );
}

{
  const f = fixture(old, 1);
  f.fund();
  f.submit();
  f.send("judgeA", "VERDICT", { vote: "PASS" });
  f.send("judgeB", "VERDICT", { vote: "PASS" });
  const prior = old.fold(f.log);
  const current = e.fold(f.log);
  assert.equal(current.rules, 1);
  assert.equal(current.chain.ok, true);
  assert.deepEqual(prior.balances, current.balances);
  for (const [field, value] of Object.entries(prior.tasks[0]))
    assert.deepEqual(current.tasks[0][field], value);
  const v2 = fixture();
  assert.equal(old.verifyChain(v2.log).ok, false);
  const incoming = compareLogs([], v2.log, v2.log[0].body.publicKey);
  assert.equal(incoming.kind, "refused");
  assert.match(incoming.reason, /no controls for the second rules/);
  console.log(
    "PASS legacy replay keeps legacy fields and balances; old engine and current page import refuse v2",
  );
}

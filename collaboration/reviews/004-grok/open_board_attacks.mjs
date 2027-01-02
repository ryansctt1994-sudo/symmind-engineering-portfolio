// Grok's adversarial probes for the OPEN BOARD rules-2 patch (review of PR 7).
//
//   node --experimental-strip-types open_board_attacks.mjs PATCHED_SRC PUBLISHED_SRC [GAMES]
//
// PATCHED_SRC   grok-workspace-archive at c41a7d7e with both Open Board patches applied
// PUBLISHED_SRC the same commit, unpatched
// Both need node_modules (for @noble/curves). All keys are invented and public.
//
// Each probe prints one line:
//   HELD   the engine refused the attack or kept the property
//   FOUND  the attack or weakness was observed
//   NOTE   an observation with no pass or fail
// Setup steps throw if refused, so a probe cannot pass because setup failed.

import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { createHash } from "node:crypto";

const load = (root, file) => import(pathToFileURL(resolve(root, "src/lib/board", file)).href);
const [NEW, OLD, GAMES = "40"] = process.argv.slice(2);
const E = await load(NEW, "engine.ts");
const O = await load(OLD, "engine.ts");
const S = await load(NEW, "sign.ts");
const Y = await load(NEW, "sync.ts");
const YO = await load(OLD, "sync.ts");
const D = await load(OLD, "demo.ts");
const DN = await load(NEW, "demo.ts");

const H = E.HOUSE_ID;
const AT = "2027-01-02T12:00:00.000Z";
const WHY = "reviewer probe reason text";
const sha = (t) => createHash("sha256").update(t).digest("hex");
const secretOf = (n) => `grok-review-probe-key::${n}::0000`;
const BAD = "0".repeat(64);

const tally = { HELD: 0, FOUND: 0, NOTE: 0 };
function say(kind, id, text) {
  tally[kind] += 1;
  console.log(`${kind.padEnd(5)} ${id}  ${text}`);
}
// attackSucceeded true => FOUND
const probe = (id, attackSucceeded, text) => say(attackSucceeded ? "FOUND" : "HELD", id, text);
const section = (t) => console.log(`\n## ${t}`);

class B {
  constructor(engine = E, rules = 2) {
    this.e = engine;
    this.vault = { [H]: secretOf("house") };
    this.log = [rules === 2 ? engine.genesisEntry(this.vault[H], AT, 2) : engine.genesisEntry(this.vault[H], AT)];
    this.st = engine.fold(this.log);
    this.id = { house: H };
  }
  clone() {
    const c = Object.create(B.prototype);
    Object.assign(c, this, { vault: { ...this.vault }, id: { ...this.id }, log: [...this.log] });
    return c;
  }
  get t() { return this.focus ? this.st.tasks.find((t) => t.id === this.focus) : this.st.tasks[this.st.tasks.length - 1]; }
  bal(n) { return this.st.balances[this.k(n)] ?? 0; }
  k(n) { return this.id[n] ?? n; }
  cmd(who, c) { return { taskId: this.t?.id, ...c, actorId: this.k(who), at: AT }; }
  can(who, c) { return this.e.preview(this.log, this.cmd(who, c), this.vault).ok; }
  go(who, c) {
    const r = this.e.apply(this.log, this.cmd(who, c), this.vault);
    if (r.ok) { this.log = r.log; this.st = r.state; }
    return r.ok;
  }
  must(who, c) {
    const r = this.e.apply(this.log, this.cmd(who, c), this.vault);
    if (!r.ok) throw new Error(`setup ${who} ${c.type}: ${r.reason}`);
    this.log = r.log; this.st = r.state;
    return r;
  }
  reg(n, extra = {}) {
    const r = this.e.apply(this.log, { type: "REGISTER", name: n, kind: "human", secret: secretOf(n), at: AT, ...extra }, this.vault);
    if (r.ok) {
      this.log = r.log; this.st = r.state;
      this.vault[r.storeSecret.id] = r.storeSecret.secret;
      this.id[n] = r.storeSecret.id;
    }
    return r.ok;
  }
  join(n, extra) { if (!this.reg(n, extra)) throw new Error(`setup join ${n}`); return this.id[n]; }
  swap(a, b, extra = {}) { this.join(b, { replaces: this.k(a), ...extra }); this.must(a, { type: "REPLACE", targetId: this.k(b) }); return b; }
  lock(n) { this.must("house", { type: "REVOKE", targetId: this.k(n) }); }
  admit(...ns) { for (const n of ns) this.must("house", { type: "ADMIT", targetId: this.k(n) }); }
  mint(n, amount = 40) { this.must("house", { type: "MINT", toId: this.k(n), amount }); }
  post(who = "author", bounty = 40) { this.must(who, { type: "POST", title: "probe task", pinnedInput: "pinned", knownDefects: "none", bounty }); return this.t.id; }
  panel(vs = ["v1", "v2", "v3"], tb = "tie") { return { type: "FUND", verifiers: vs.map((v) => this.k(v)), tiebreakerId: this.k(tb) }; }
  vote(n, vote) { return this.go(n, { type: "VERDICT", vote, reason: WHY }); }
  file(n = "worker", manifestHash = sha("pinned")) { this.must(n, { type: "SUBMIT", transcript: "trace", manifestHash }); }
  agree(n, outcome) { return this.go(n, { type: "AGREE", submission: this.t.submission ?? "", outcome }); }
  decide(outcome, n = "tie") { return this.go(n, { type: "DECIDE", outcome, reason: WHY }); }
  pay(n, to) { return this.go(n, { type: "PAYOUT", toId: this.k(to) }); }
  // Append a hand-built, validly signed entry and report whether the audit accepts it.
  forge(kind, who, body, secret = this.vault[this.k(who)]) {
    const next = [...this.log, this.e.seal(this.log, kind, this.k(who), body, secret, AT)];
    const ok = this.e.verifyChain(next).ok;
    if (ok) { this.log = next; this.st = this.e.fold(next); }
    return ok;
  }
  alias(n, secret, publicKey) {
    const id = this.e.principalId(publicKey);
    const ok = this.forge("REGISTER", id, { id, name: n, kind: "human", publicKey }, secret);
    if (ok) { this.vault[id] = secret; this.id[n] = id; }
    return ok;
  }
  total() { return Object.values(this.st.balances).reduce((a, b) => a + b, 0) + this.st.tasks.reduce((a, t) => a + t.escrow + t.owed, 0); }
}

// Shared starting board.
const base = new B();
for (const n of ["author", "payer", "worker", "v1", "v2", "v3", "v4", "tie", "other"]) base.join(n);
base.admit("v1", "v2", "v3", "v4", "tie");
base.mint("payer");
base.post();
function at(stage, { vs, manifest, payer = "payer", worker = "worker" } = {}) {
  const b = base.clone();
  b.must(payer, b.panel(vs));
  if (stage === "funded") return b;
  b.must(worker, { type: "CLAIM" });
  if (stage === "claimed") return b;
  b.file(worker, manifest);
  return b;
}

// Can anyone free the escrow of the last task? Tries every route, assuming all live keys cooperate.
function freeable(b0) {
  const t0 = b0.t;
  const live = b0.st.principals.filter((p) => !p.revoked && !p.replaces).map((p) => p.id);
  const routes = [];
  const finish = (b) => {
    if (b.t.status === "SUBMITTED" || b.t.status === "SPLIT") {
      const c = b.clone();
      for (const v of c.t.verifiers) c.vote(v, "FAIL");
      if (c.t.escrow === 0) return true;
      const d = b.clone();
      for (const w of [d.t.funderId, d.t.claimerId]) d.go(w, { type: "ASK" });
      if (d.decide("REFUNDED", d.t.tiebreakerId)) return true;
      const g = b.clone();
      g.agree(g.t.funderId, "REFUNDED"); g.agree(g.t.claimerId, "REFUNDED");
      return g.t.escrow === 0;
    }
    return b.t.escrow === 0;
  };
  const first = (b, type) => { for (const w of live) if (b.go(w, { type })) return; };
  routes.push(() => {
    const b = b0.clone();
    if (b.t.status === "CLAIMED") { first(b, "ASK"); first(b, "RELEASE"); }
    if (b.t.status === "FUNDED") first(b, "CANCEL");
    return finish(b);
  });
  routes.push(() => {
    const b = b0.clone();
    if (b.t.status === "FUNDED") for (const w of live) if (b.go(w, { type: "CLAIM" })) break;
    if (b.t.status === "CLAIMED") b.go(b.t.claimerId, { type: "SUBMIT", transcript: "x", manifestHash: BAD });
    return finish(b);
  });
  if (t0.escrow === 0) throw new Error("nothing in escrow");
  return routes.some((r) => r());
}

section("Controls");
{
  const b = at("filed");
  b.vote("v1", "PASS"); b.vote("v2", "PASS");
  if (b.bal("worker") !== 40 || !E.verifyChain(b.log).ok) throw new Error("control failed");
  if (!freeable(at("funded")) || !freeable(at("claimed")) || !freeable(at("filed"))) throw new Error("liveness control failed");
  say("NOTE", "C0", "controls pass: a normal task pays 40, and escrow is freeable at every stage");
}

section("Steal or double-spend");
{
  // Every terminal route followed by every other terminal route.
  const ends = {
    vote: (b) => { b.vote("v1", "PASS"); b.vote("v2", "PASS"); },
    decide: (b) => { b.go("payer", { type: "ASK" }); b.decide("REFUNDED"); },
    agree: (b) => { b.agree("payer", "PAID"); b.agree("worker", "PAID"); },
  };
  let twice = false;
  for (const first of Object.keys(ends)) {
    const b = at("filed");
    ends[first](b);
    if (b.t.settlementSeq === null) throw new Error("setup settle");
    const seq = b.t.settlementSeq;
    for (const second of Object.keys(ends)) ends[second](b);
    for (const w of ["payer", "worker", "tie", "house"]) for (const type of ["CANCEL", "RELEASE", "ASK", "CLAIM"]) b.go(w, { type });
    b.pay("house", "other"); b.pay("tie", "other");
    b.go("payer", b.panel());
    if (b.t.settlementSeq !== seq || b.total() !== 40) twice = true;
  }
  probe("S1", twice, "settle one task a second time by any other route");

  const b = at("funded");
  b.post("author", 40);
  probe("S2", b.go("payer", b.panel()), "fund a second task with credit already in escrow");
  b.swap("payer", "payer2");
  probe("S3", b.go("payer2", b.panel()) || b.bal("payer") !== 0, "fund again after moving to a replacement key");

  const c = at("funded");
  c.must("payer", { type: "CANCEL" });
  probe("S4", c.go("payer", { type: "CANCEL" }) || c.bal("payer") !== 40, "cancel twice");
  probe("S5", at("claimed").go("payer", { type: "CANCEL" }) || at("filed").go("payer", { type: "CANCEL" }), "cancel after a claim");

  const d = at("filed");
  probe("S6", d.decide("PAID"), "tie-breaker decides with no request");
  const d2 = at("claimed"); d2.must("payer", { type: "ASK" }); d2.file();
  probe("S7", d2.decide("REFUNDED"), "reuse a pre-filing request to decide the filed work");

  const f = at("filed");
  f.must("worker", { type: "ASK" });
  const body = { taskId: f.t.id, outcome: "PAID", reason: WHY, settlement: "PAID", amount: 400, toId: f.k("worker") };
  probe("S8", f.forge("DECIDE", "tie", body), "hand-signed DECIDE with an inflated amount");
  probe("S9", f.forge("DECIDE", "tie", { ...body, amount: 40, owedTo: f.k("worker") }), "hand-signed DECIDE naming both toId and owedTo");
  probe("S10", f.forge("AGREE", "payer", { taskId: f.t.id, submission: f.t.submission, outcome: "REFUNDED", settlement: "REFUNDED", amount: 40, toId: f.k("payer") }), "hand-signed one-sided AGREE that claims settlement");
  probe("S11", f.forge("DECIDE", "tie", { ...body, amount: 40, outcome: ["PAID"] }), "DECIDE with a non-string outcome");
  probe("S12", !f.forge("DECIDE", "tie", { ...body, amount: 40 }), "(control, inverted) the honest hand-signed DECIDE is accepted");

  const g = at("filed");
  g.lock("worker"); g.vote("v1", "PASS"); g.vote("v2", "PASS");
  probe("S13", g.forge("PAYOUT", "house", { taskId: g.t.id, toId: g.k("other"), amount: 40 }), "hand-signed one-sided PAYOUT carrying an amount");
  g.pay("house", "other");
  probe("S14", g.pay("house", "other") || g.bal("other") !== 0, "house signs the same payout twice");
  g.pay("tie", "other");
  probe("S15", g.pay("house", "v4") || g.pay("tie", "v4") || g.bal("other") !== 40, "pay out owed credit twice");

  // Same genesis twice: entries from one board are valid on the other.
  const x = new B(), y = new B();
  say("NOTE", "S16", `two rules-2 boards from one house key and one timestamp share a genesis: ${x.log[0].hash === y.log[0].hash} (inherited from rules 1)`);
}

section("Trap credit");
{
  let b = at("funded"); b.lock("payer");
  const nobody = ["house", "tie", "v1", "author", "other"].some((w) => b.can(w, { type: "CANCEL" }));
  probe("T1", !nobody, "payer locked out before any claim: nobody can cancel the escrow");
  say("NOTE", "T1b", `...freeable only if a third party volunteers to claim and file and judges rule: ${freeable(b)}`);
  const lone = b.clone();
  for (const n of ["worker", "other", "v4"]) lone.lock(n);
  probe("T1c", !freeable(lone), "same, with no third party able to claim: escrow is stuck with the tie-breaker alive");

  b = at("claimed"); b.lock("payer");
  const asked = ["house", "tie", "worker", "v1"].some((w) => b.can(w, { type: "ASK" }));
  probe("T2", !asked && !b.can("tie", { type: "RELEASE" }), "payer locked out while a worker sits silent: nobody can ask for release");

  b = at("filed"); b.vote("v1", "PASS"); b.vote("v2", "FAIL"); b.vote("v3", "INCONCLUSIVE"); b.lock("worker");
  probe("T3", !["house", "tie", "worker", "v1", "author"].some((w) => b.can(w, { type: "ASK" })), "worker locked out after filing, panel deadlocked: only the payer can call the tie-breaker");
  const m = at("filed"); m.vote("v1", "PASS"); m.vote("v2", "FAIL"); m.vote("v3", "INCONCLUSIVE"); m.lock("worker"); m.lock("payer");
  probe("T4", !freeable(m), "both parties locked out with a deadlocked panel: stuck although the tie-breaker is alive");

  b = at("filed"); b.vote("v1", "PASS"); b.vote("v2", "PASS"); b.lock("worker");
  probe("T5", b.bal("worker") === 40 && b.t.owed === 0 && !b.pay("house", "other"), "credit paid one entry before a lockout stays on the dead key, with no recovery path");

  b = at("filed"); b.lock("worker"); b.vote("v1", "PASS"); b.vote("v2", "PASS"); b.lock("tie");
  b.pay("house", "other");
  probe("T6", b.t.owed === 40 && !["v1", "v2", "v3", "payer", "author"].some((w) => b.pay(w, "other")), "tie-breaker locked out: owed credit can never be paid");

  b = at("claimed");
  let loops = 0;
  for (let i = 0; i < 5; i++) {
    b.must("payer", { type: "ASK" }); b.must("tie", { type: "RELEASE" });
    if (b.go("worker", { type: "CLAIM" })) loops++;
  }
  probe("T7", loops === 5, `a released worker re-claims ahead of the payer's cancel (${loops} of 5 rounds)`);
  b.must("payer", { type: "ASK" }); b.must("tie", { type: "RELEASE" }); b.join("fresh1");
  probe("T8", b.go("fresh1", { type: "CLAIM" }), "an unadmitted, just-made key can take the claim");

  b = base.clone(); b.join("succ", { replaces: b.k("payer") }); b.lock("payer");
  probe("T9", !b.go("payer", { type: "REPLACE", targetId: b.k("succ") }), "a successor registered in advance cannot be used after lockout (as designed)");
}

section("One person counted twice");
{
  let b = at("filed"); b.vote("v1", "PASS");
  b.swap("v1", "v1b"); b.swap("v1b", "v1c");
  probe("D1", b.vote("v1c", "PASS") || b.vote("v1", "PASS") || b.vote("v1b", "PASS"), "vote again after a chain of two replacements");

  b = at("funded"); b.swap("v2", "v2b");
  probe("D2", b.go("v2b", { type: "CLAIM" }), "a named verifier claims under a replacement key");
  b.admit("author"); b.swap("author", "author2");
  probe("D3", b.go("author2", { type: "CLAIM" }), "author claims under a replacement key");

  b = base.clone();
  probe("D4", b.go("payer", b.panel(["v1", "v1"])) || b.go("payer", b.panel(["v1", "v2"], "v1")), "name one person twice");
  probe("D5", b.go("payer", { type: "FUND", verifiers: [`${b.k("v1")},${b.k("v2")}`, b.k("v3")], tiebreakerId: b.k("tie") }), "smuggle two ids in one verifier slot");
  b.swap("v1", "v1b");
  probe("D6", b.go("payer", b.panel(["v1", "v1b"])), "name both the old and the new key of one person");

  b = base.clone(); b.join("s1", { replaces: b.k("v1") }); b.join("s2", { replaces: b.k("v1") });
  b.must("v1", { type: "REPLACE", targetId: b.k("s1") });
  probe("D7", b.go("v1", { type: "REPLACE", targetId: b.k("s2") }) || b.go("s1", { type: "REPLACE", targetId: b.k("s2") }), "confirm two successors for one key");
  probe("D8", b.reg("s3", { replaces: b.k("s2") }), "register a successor of a successor that was never confirmed (dead-end seat)");
  probe("D9", b.go("v2", { type: "REPLACE", targetId: b.k("other") }) || b.reg("other", { replaces: b.k("v2") }), "absorb a key that is already seated");

  // Same Ed25519 key, different spelling of its hex.
  b = base.clone();
  const sec = b.vault[b.k("v1")], pk = S.publicKeyOf(sec);
  const twin = b.alias("twin", sec, pk.toUpperCase());
  probe("D10", twin, "register the same Ed25519 key a second time by upper-casing its hex (inherited from rules 1)");
  if (twin) {
    b.admit("twin");
    const ok = b.go("payer", b.panel(["v1", "twin"]));
    b.must("worker", { type: "CLAIM" }); b.file();
    b.vote("v1", "PASS");
    // apply() compares key spellings locally, so the second vote is hand-signed, as an outsider would send it.
    b.forge("VERDICT", "twin", { taskId: b.t.id, verifierId: b.k("twin"), vote: "PASS", pass: 2, fail: 0, inconclusive: 0, settlement: "PAID", amount: 40, toId: b.k("worker") });
    probe("D11", ok && b.t.status === "PAID", "one Ed25519 key fills both verifier seats and pays a task (needs the house to admit the alias)");

    const c = at("filed"); c.lock("worker"); c.vote("v1", "PASS"); c.vote("v2", "PASS");
    const ts = c.vault[c.k("tie")];
    c.alias("tiealias", ts, S.publicKeyOf(ts).toUpperCase());
    c.pay("house", "tiealias"); c.pay("tie", "tiealias");
    probe("D12", c.bal("tiealias") === 40, "the tie-breaker's own key, re-spelled, receives the owed credit it co-signs");

    const d = at("filed"); d.lock("v1");
    const back = d.alias("v1again", sec, pk.toUpperCase());
    probe("D13", back, "a locked-out key comes back under another spelling");

    const e = base.clone();
    const hs = e.vault[H];
    probe("D14", e.alias("notHouse", hs, S.publicKeyOf(hs).toUpperCase()), "the house's own key takes an ordinary seat under another spelling");

    const f = base.clone();
    const lower = f.clone().alias("demo1", D.SECRETS.north, S.publicKeyOf(D.SECRETS.north));
    f.alias("demo2", D.SECRETS.north, S.publicKeyOf(D.SECRETS.north).toUpperCase());
    const g = base.clone(); g.alias("demo1", D.SECRETS.north, S.publicKeyOf(D.SECRETS.north));
    const hk = S.publicKeyOf(hs);
    probe("D15", lower && Y.compareLogs([], g.log, hk).kind === "refused" && Y.compareLogs([], f.log, hk).kind !== "refused", "a public demo key passes the live page's demo-key block when upper-cased");
  }
  const o = new B(O, 1);
  say("NOTE", "D16", `the same re-spelling is accepted by the published engine: ${o.alias("a1", sec, pk) && o.alias("a2", sec, pk.toUpperCase())}`);

  b = at("funded", { worker: "payer" });
  const self = b.go("payer", { type: "CLAIM" });
  if (self) { b.file("payer", BAD); b.agree("payer", "PAID"); }
  probe("D17", self && b.t.status === "PAID", "the payer claims their own task and one AGREE settles it as PAID, even on a wrong digest");

}

section("House power over a result");
{
  let b = at("filed");
  probe("H1", b.vote("house", "PASS") || b.go("house", { type: "ASK" }) || b.agree("house", "PAID") || b.decide("PAID", "house"), "house votes, asks, agrees or decides on someone else's task");

  b = at("filed", { vs: ["v1", "v2", "v3", "v4"] });
  b.vote("v1", "PASS"); b.vote("v2", "FAIL");
  b.lock("v3");
  b.vote("v4", "FAIL");
  probe("H2", b.t.status === "REFUNDED", "in a 1-1 split the house picks the winner by locking out the remaining verifier it disagrees with");

  b = at("filed", { vs: ["v1", "v2"] }); b.vote("v1", "PASS"); b.lock("v2");
  probe("H3", b.t.status === "SUBMITTED" && b.t.escrow === 40, "with a two-person panel one lockout ends any chance of a voted result");

  b = at("filed", { vs: ["v1", "v2"] }); b.vote("v1", "PASS"); b.vote("v2", "FAIL");
  b.must("worker", { type: "ASK" }); b.lock("tie");
  probe("H4", !b.decide("PAID"), "the house vetoes a pending tie-break by locking out the tie-breaker");

  b = at("claimed"); b.lock("worker");
  probe("H5", b.t.status === "FUNDED", "the house removes a worker's claim without the tie-breaker");

  b = at("filed"); b.agree("worker", "REFUNDED"); b.lock("worker");
  b.agree("payer", "REFUNDED");
  probe("H6", b.t.status === "REFUNDED", "an offer made before lockout stays open, and the other side can take it when the offerer can no longer change it");

  b = base.clone();
  const minted = b.go("house", { type: "MINT", toId: H, amount: 40 });
  const funded = minted && b.go("house", b.panel());
  probe("H7", funded, "the house grants itself credit and becomes the payer of a task");
  if (funded) {
    b.must("worker", { type: "CLAIM" }); b.file();
    probe("H8", b.go("house", { type: "ASK" }) && b.agree("house", "REFUNDED"), "as payer, the house calls the tie-breaker and signs settlement offers");
    b.lock("v1"); b.lock("v2"); b.lock("worker");
    b.decide("PAID");
    b.pay("house", "other"); b.pay("tie", "other");
    probe("H9", b.bal("other") === 40, "as payer, the house locks out the worker and then co-signs where the worker's pay goes");
  }
  b = base.clone(); b.join("succ", { replaces: b.k("v1") }); b.lock("succ");
  probe("H10", !b.go("v1", { type: "REPLACE", targetId: b.k("succ") }), "the house blocks a key rotation by locking out the pending successor");
}

section("Details filled in by the builder");
{
  let b = at("filed"); b.vote("v1", "PASS");
  b.must("payer", { type: "ASK" }); b.decide("REFUNDED");
  probe("B1", b.t.status === "REFUNDED" && !b.vote("v2", "PASS"), "payer and tie-breaker alone refund correct work while two verifiers have yet to vote");
  b = at("filed"); b.must("worker", { type: "ASK" });
  probe("B2", b.decide("PAID"), "worker and tie-breaker alone pay before any verifier votes");

  b = at("filed", { manifest: sha("pinned\n") });
  b.agree("payer", "PAID"); b.agree("worker", "PAID");
  probe("B3", b.t.status === "PAID", "AGREE pays for the known trailing-newline defect that votes and DECIDE refuse");

  b = at("filed"); b.agree("payer", "PAID"); b.vote("v1", "FAIL"); b.agree("worker", "PAID");
  probe("B4", b.t.status === "PAID", "a standing offer survives a later contrary vote");

  b = at("filed"); b.lock("worker"); b.vote("v1", "PASS"); b.vote("v2", "PASS");
  b.pay("house", "payer"); b.pay("tie", "payer");
  probe("B5", b.bal("payer") === 40, "pay owed to a locked-out worker is handed back to the payer");
  b = at("filed"); b.lock("worker"); b.vote("v1", "PASS"); b.vote("v2", "PASS");
  b.pay("house", "v1"); b.pay("tie", "v1");
  probe("B6", b.bal("v1") === 40, "owed pay goes to a verifier who voted for it");
  b = at("filed"); b.lock("worker"); b.must("payer", { type: "ASK" }); b.decide("PAID");
  b.join("fresh2"); b.pay("tie", "fresh2"); b.pay("house", "fresh2");
  probe("B7", b.bal("fresh2") === 40, "the tie-breaker creates the debt by DECIDE, then co-signs it to a fresh unadmitted key");

  b = at("filed", { vs: ["v1", "v2"] }); b.vote("v1", "PASS"); b.vote("v2", "INCONCLUSIVE");
  probe("B8", b.t.escrow === 40 && b.t.verdicts.length === 2, "two-person panel: one inconclusive vote leaves no voted result");

  b = base.clone();
  const many = ["v1", "v2", "v3", "v4"];
  for (let i = 5; i <= 9; i++) { b.join(`v${i}`); b.admit(`v${i}`); many.push(`v${i}`); }
  b.must("payer", b.panel(many)); b.must("worker", { type: "CLAIM" }); b.file();
  b.vote("v1", "FAIL"); b.vote("v2", "FAIL");
  probe("B9", b.t.status === "REFUNDED" && !b.vote("v3", "PASS"), "nine-person panel: the first two matching votes decide and the other seven are shut out");

  b = base.clone();
  probe("B10", !b.reg("v1new", { name: "v1", replaces: b.k("v1") }), "a replacement key cannot keep the person's display name");
  b.swap("v1", "v1bot", { kind: "agent" });
  const p = b.st.principals.find((q) => q.id === b.k("v1bot"));
  probe("B11", p.kind === "agent" && p.admitted, "a human's admitted seat passes to a key of another kind and name, with no say from the house");
  let squat = 0;
  for (let i = 0; i < 10; i++) if (b.reg(`squat${i}`, { replaces: b.k("v2") })) squat++;
  probe("B12", squat === 10 && !b.reg("squat0", { secret: secretOf("legit") }), "anyone can file unlimited replacement requests against another key and hold those names");
  b.lock("v2");
  probe("B13", !b.go("squat0", { type: "REVOKE", targetId: b.k("squat0") }), "an orphaned pending key cannot even revoke itself");

  b = base.clone();
  let threw = false;
  try { b.can("tie", { type: "DECIDE", outcome: "PAID" }); } catch { threw = true; }
  say("NOTE", "B14", `local preview of DECIDE without a reason throws instead of refusing: ${threw}`);
  say("NOTE", "B15", `genesisEntry(secret, at, 3) silently builds a rules-${E.fold([E.genesisEntry(secretOf("house"), AT, 3)]).rules} board`);
}

section("Old boards");
{
  const strip = (st) => {
    const { rules, ...rest } = structuredClone(st);
    for (const p of rest.principals) { delete p.admitted; delete p.replaces; }
    for (const t of rest.tasks) for (const k of ["verifiers", "tiebreakerId", "submission", "asked", "offers", "owed", "payout"]) delete t[k];
    return rest;
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const diffDemo = D.STAGES.filter((s, i) => !same(s.log, DN.STAGES[i].log) || !same(O.fold(s.log), strip(E.fold(s.log)))).length;
  probe("O1", diffDemo > 0, `${D.STAGES.length} demo logs: ${diffDemo} differ in bytes or in folded state`);

  // Differential play on rules-1 boards.
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
  const pick = (a) => a[rnd(a.length)];
  let steps = 0, diffs = 0, accepted = 0, ended = 0;
  for (let g = 0; g < Number(GAMES); g++) {
    const o = new B(O, 1);
    const ids = ["aa", "bb", "cc", "dd", "ee", "ff"].map((n) => o.join(n));
    for (const i of ids.slice(0, 3)) o.mint(i, 100);
    o.post("aa", 30);
    let nl = [...o.log];
    for (let i = 0; i < 50; i++) {
      const t = o.st.tasks.length ? (rnd(3) ? o.t : pick(o.st.tasks)) : null;
      const who = rnd(10) ? pick(ids) : H;
      const flow = { OPEN: "FUND", FUNDED: "CLAIM", CLAIMED: "SUBMIT", SUBMITTED: "VERDICT", SPLIT: "VERDICT", PAID: "POST", REFUNDED: "POST" };
      const type = t && rnd(3) ? flow[t.status] : pick(["POST", "FUND", "FUND", "CLAIM", "CLAIM", "SUBMIT", "SUBMIT", "VERDICT", "VERDICT", "VERDICT", "VERDICT", "MINT", "REVOKE"]);
      if (type === "REVOKE" && rnd(4)) continue;
      const actorId = type === "SUBMIT" && t?.claimerId && rnd(4) ? t.claimerId : type === "FUND" && rnd(4) ? pick(ids.slice(0, 3)) : type === "MINT" || (type === "REVOKE" && rnd(2)) ? H : who;
      const c = { type, actorId, taskId: t?.id ?? "t-0", toId: pick(ids), targetId: pick(ids), amount: pick([0, 50, 101]),
        title: "diff task", pinnedInput: "pinned", knownDefects: "none", bounty: pick([10, 10, 30, 0]),
        transcript: "trace", manifestHash: rnd(4) ? sha("pinned") : BAD, vote: pick(["PASS", "PASS", "FAIL", "FAIL", "INCONCLUSIVE"]),
        reason: rnd(3) ? WHY : undefined, at: AT };
      const r1 = O.apply(o.log, c, o.vault), r2 = E.apply(nl, c, o.vault);
      steps++; if (r1.ok) accepted++;
      if (r1.ok !== r2.ok || r1.reason !== r2.reason || !same(r1.log.at(-1), r2.log.at(-1))) diffs++;
      o.log = r1.log; o.st = r1.state; nl = r2.log;
    }
    const a = O.fold(o.log), z = E.fold(o.log);
    if (!same(a, strip(z))) diffs++;
    ended += a.tasks.filter((t) => t.settlementSeq !== null).length;
    for (const [i, t] of a.tasks.entries()) if (!same(O.roster(t, a.principals), E.roster(z.tasks[i], z.principals))) diffs++;
  }
  probe("O2", diffs > 0, `differential play, ${GAMES} old boards, ${steps} commands (${accepted} accepted, ${ended} tasks settled): ${diffs} differences`);

  // Invalid old logs.
  const o = new B(O, 1);
  const a = o.join("aa"), bb = o.join("bb"); o.mint(bb, 50); o.post("aa", 20);
  const cases = [
    ["CANCEL", bb, { taskId: o.t.id }], ["ADMIT", H, { targetId: a }], ["PAYOUT", H, { taskId: o.t.id, toId: a }],
    ["FUND", bb, { taskId: o.t.id, fromId: bb, amount: 20, verifiers: `${a},${bb}`, tiebreakerId: a }],
    ["FUND", bb, { taskId: o.t.id, fromId: bb, amount: 20, owedTo: bb }],
  ];
  const ns = secretOf("zz"), npk = S.publicKeyOf(ns), nid = O.principalId(npk);
  o.vault[nid] = ns;
  cases.push(["REGISTER", nid, { id: nid, name: "zz", kind: "human", publicKey: npk, replaces: a }]);
  let flipped = 0, reworded = 0;
  for (const [kind, who, body] of cases) {
    const l = [...o.log, O.seal(o.log, kind, who, body, o.vault[who], AT)];
    const c1 = O.verifyChain(l), c2 = E.verifyChain(l);
    if (c1.ok !== c2.ok || c1.at !== c2.at) flipped++;
    else if (c1.reason !== c2.reason) reworded++;
    if (!same(O.fold(l), strip(E.fold(l))) && c1.reason === c2.reason) flipped++;
  }
  probe("O3", flipped > 0, `${cases.length} invalid old logs using rules-2 kinds or fields: ${flipped} change verdict or position`);
  say("NOTE", "O4", `${reworded} of those ${cases.length} are refused at the same entry with different wording`);

  let g2 = 0;
  for (const rules of [1, "2", 2.5, 0, 3, null, true, [2]]) {
    const body = { ...o.log[0].body, rules };
    if (E.verifyChain([E.seal([], "GENESIS", H, body, o.vault[H], AT)]).ok) g2++;
  }
  probe("O5", g2 > 0, `genesis with 8 unsupported rules values: ${g2} accepted`);
  const up = structuredClone(o.log); up[0].body.rules = 2; up[0].hash = E.entryHash(up[0]);
  probe("O6", E.verifyChain(up).ok, "add rules: 2 to an old genesis without the house signature");
  const later = [...o.log, O.seal(o.log, "GENESIS", H, { ...o.log[0].body, rules: 2 }, o.vault[H], AT)];
  probe("O7", E.verifyChain(later).ok || E.fold(later).rules !== 1, "a second, house-signed genesis later in an old log switches rules");
  const rej = [...o.log, O.seal(o.log, "REJECT", "unsigned", { rules: 2, taskId: o.t.id, owedTo: a, verifiers: a, replaces: a }, null, AT)];
  probe("O8", E.fold(rej).rules !== 1 || !same(O.fold(rej), strip(E.fold(rej))), "an unsigned REJECT carrying rules-2 fields changes an old board");

  const live = { type: "FUND", actorId: bb, taskId: o.t.id, verifiers: [], at: AT };
  say("NOTE", "O9", `live FUND on an old board with an extra verifiers field: published accepts=${O.apply(o.log, live, o.vault).ok}, patched accepts=${E.apply(o.log, live, o.vault).ok}`);
  say("NOTE", "O10", `folded state of an old board has the same shape: ${same(O.fold(o.log), E.fold(o.log))} (patched adds default fields)`);

  const nb = at("filed");
  const hk = S.publicKeyOf(nb.vault[H]);
  probe("O11", O.verifyChain(nb.log).ok || YO.compareLogs([], nb.log, hk).kind !== "refused", "the published engine accepts a rules-2 log");
  say("NOTE", "O12", `the patched live page's join check on a rules-2 log returns: ${Y.compareLogs([], nb.log, hk).kind}`);
  const down = structuredClone(nb.log); delete down[0].body.rules; down[0].hash = E.entryHash(down[0]);
  probe("O13", E.verifyChain(down).ok, "strip rules: 2 from a new genesis without the house signature");
}

section("Own random games, with an outside ledger");
{
  let seed = 20270102;
  const rnd = (n) => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) % n; };
  const pick = (a) => a[rnd(a.length)];
  let viol = 0, moves = 0, settles = 0, stuck = 0, stuckTieAlive = 0, stranded = 0;
  const bad = (m) => { viol++; console.log(`VIOLATION ${m}`); };
  for (let g = 0; g < Number(GAMES); g++) {
    const b = new B();
    const who = new Map([[H, "house"]]); // key -> person, kept outside the engine
    const cur = {}; // person -> current key
    const names = ["p0", "p1", "p2", "p3", "p4", "p5", "p6", "p7"];
    for (const n of names) { cur[n] = b.join(n); who.set(cur[n], n); }
    for (const n of names) b.admit(n);
    let minted = 0;
    for (const n of names.slice(0, 4)) { b.mint(n, 60); minted += 60; }
    const ledger = {}; for (const n of names) ledger[n] = b.bal(n); ledger.house = 0;
    const owner = {}; // task -> outside record
    let n2 = 0;
    const live = () => names.filter((n) => !b.st.principals.find((p) => p.id === cur[n]).revoked);
    for (let i = 0; i < 45; i++) {
      const L = live(); if (L.length < 4) break;
      const open = b.st.tasks.filter((t) => t.settlementSeq === null || t.owed > 0);
      const t = open.length ? pick(open) : null;
      const r = rnd(20);
      let c, actor;
      if (r === 0) {
        const n = pick(L), nn = `r${n2++}`;
        b.join(nn, { replaces: cur[n] });
        b.must(cur[n], { type: "REPLACE", targetId: b.k(nn) });
        cur[n] = b.k(nn); who.set(cur[n], n); moves++;
      } else if (r === 1) {
        b.lock(cur[pick(L)]); moves++;
      } else {
        if (!t || r === 2) { actor = cur[pick(L)]; c = { type: "POST", title: "game task", pinnedInput: "pinned", knownDefects: "none", bounty: 20 }; }
        else {
          const any = () => (rnd(6) ? null : cur[pick(names)]);
          const rec = owner[t.id];
          if (t.status === "OPEN") {
            const cand = L.filter((n) => ledger[n] >= 20);
            const n = cand.length ? pick(cand) : pick(L);
            const rest = L.filter((x) => x !== n && x !== rec.author).sort(() => rnd(3) - 1);
            actor = cur[n];
            c = { type: "FUND", verifiers: rest.slice(1, 3 + rnd(3)).map((x) => cur[x]), tiebreakerId: cur[rest[0]] };
          } else if (t.status === "FUNDED") {
            if (rnd(5)) { actor = cur[pick(L)]; c = { type: "CLAIM" }; } else { actor = any() ?? cur[rec.payer]; c = { type: "CANCEL" }; }
          } else if (t.status === "CLAIMED") {
            const q = rnd(6);
            if (q < 4) { actor = any() ?? cur[rec.worker]; c = { type: "SUBMIT", transcript: "t", manifestHash: rnd(4) ? sha("pinned") : BAD }; }
            else if (q === 4) { actor = cur[rec.payer]; c = { type: "ASK" }; }
            else { actor = rnd(2) ? cur[rec.worker] : cur[rec.tie]; c = { type: "RELEASE" }; }
          } else if (t.settlementSeq === null) {
            const q = rnd(8);
            if (q < 4) { actor = any() ?? cur[pick(rec.vs)]; c = { type: "VERDICT", vote: pick(["PASS", "FAIL", "INCONCLUSIVE"]), reason: WHY }; }
            else if (q === 4) { actor = cur[pick([rec.payer, rec.worker])]; c = { type: "ASK" }; }
            else if (q === 5) { actor = any() ?? cur[rec.tie]; c = { type: "DECIDE", outcome: pick(["PAID", "REFUNDED"]), reason: WHY }; }
            else { actor = cur[pick([rec.payer, rec.worker])]; c = { type: "AGREE", submission: t.submission, outcome: pick(["PAID", "REFUNDED"]) }; }
          } else {
            actor = rnd(2) ? H : cur[rec.tie];
            rec.to ??= pick(L);
            c = { type: "PAYOUT", toId: cur[rec.to] };
          }
          c.taskId = t.id;
        }
        if (!b.go(actor, c)) continue;
        moves++;
        const e = b.log.at(-1), me = who.get(actor), id = e.body.taskId;
        if (e.kind === "POST") owner[id] = { author: me, votes: {}, done: false, offers: {} };
        const rec = owner[id];
        if (rec.done && e.kind !== "PAYOUT") bad(`${e.kind} on a finished task`);
        if (e.kind === "FUND") { rec.payer = me; rec.vs = c.verifiers.map((v) => who.get(v)); rec.tie = who.get(c.tiebreakerId); ledger[me] -= 20; }
        if (e.kind === "CLAIM") { rec.worker = me; if ([rec.author, rec.tie, ...rec.vs].includes(me)) bad("conflicted claim"); }
        if (e.kind === "VERDICT") { if (rec.votes[me] || !rec.vs.includes(me)) bad("bad vote"); rec.votes[me] = c.vote; }
        if (e.kind === "AGREE") rec.offers[me === rec.payer ? "p" : "w"] = c.outcome;
        if (e.body.settlement) {
          const out = e.body.settlement;
          if (e.kind === "VERDICT" && Object.values(rec.votes).filter((v) => v === (out === "PAID" ? "PASS" : "FAIL")).length !== 2) bad("vote settle");
          if (e.kind === "DECIDE" && me !== rec.tie) bad("decide settle");
          if (e.kind === "AGREE" && rec.payer !== rec.worker && rec.offers.p !== rec.offers.w) bad("agree settle");
          rec.done = true; settles++;
          const due = out === "PAID" ? rec.worker : rec.payer;
          if (live().includes(due)) ledger[due] += 20; else rec.owed = 20;
        }
        if (e.kind === "PAYOUT" && e.body.amount !== undefined) {
          if (!rec.owed) bad("payout without debt");
          rec.owed = 0; ledger[who.get(c.toId)] += 20;
        }
      }
      for (const [k, n] of who) if ((b.st.balances[k] ?? 0) !== (n === "house" || cur[n] === k ? ledger[n] : 0)) bad(`ledger mismatch game ${g}`);
      if (b.total() !== minted) bad("supply changed");
    }
    if (!E.verifyChain(b.log).ok) bad("replay failed");
    for (const t of b.st.tasks) {
      if (t.escrow > 0) {
        const c = b.clone(); c.focus = t.id;
        if (!freeable(c)) { stuck++; if (live().includes(who.get(t.tiebreakerId))) stuckTieAlive++; }
      }
    }
    for (const n of names) if (!live().includes(n) && ledger[n] > 0) stranded++;
  }
  probe("G1", viol > 0, `${GAMES} games, ${moves} accepted moves, ${settles} settlements: ${viol} violations against an outside ledger`);
  say("NOTE", "G2", `tasks still in escrow that no cooperation of live keys can free: ${stuck}, of which ${stuckTieAlive} have a live tie-breaker`);
  say("NOTE", "G3", `locked-out people left holding an unrecoverable balance: ${stranded}`);
}

console.log(`\nheld: ${tally.HELD}  found: ${tally.FOUND}  notes: ${tally.NOTE}`);

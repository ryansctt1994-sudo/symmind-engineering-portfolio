// Grok's second-round probes for the revised OPEN BOARD rules-2 patch (PR 7 at 1e7c88f0).
//
//   node --experimental-strip-types --no-warnings round2_attacks.mjs PATCHED_SRC PUBLISHED_SRC [GAMES]
//
// HELD = refused or property kept. FOUND = weakness or open design choice observed. NOTE = observation.
// All keys are invented and public. Output uses my own wording, not the engine's messages.

import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";

const load = (root, file) => import(pathToFileURL(resolve(root, "src/lib/board", file)).href);
const [NEW, OLD, GAMES = "30"] = process.argv.slice(2);
const E = await load(NEW, "engine.ts");
const O = await load(OLD, "engine.ts");
const S = await load(NEW, "sign.ts");
const Y = await load(NEW, "sync.ts");
const D = await load(OLD, "demo.ts");
const DN = await load(NEW, "demo.ts");
const curves = createRequire(resolve(NEW, "package.json")).resolve("@noble/curves/ed25519.js");
const { ed25519 } = await import(pathToFileURL(curves).href);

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
  req(a, b, extra = {}) { const o = this.st.principals.find((p) => p.id === this.k(a)); return this.reg(b, { name: o.name, kind: o.kind, replaces: o.id, ...extra }); }
  swap(a, b, extra = {}) { if (!this.req(a, b, extra)) throw new Error("setup req"); this.must(a, { type: "REPLACE", targetId: this.k(b) }); return b; }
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

const base = new B();
for (const n of ["author", "payer", "worker", "v1", "v2", "v3", "v4", "tie", "other"]) base.join(n);
base.admit("v1", "v2", "v3", "v4", "tie");
base.mint("payer");
base.post();
function at(stage, { vs, manifest } = {}) {
  const b = base.clone();
  b.must("payer", b.panel(vs));
  if (stage === "funded") return b;
  b.must("worker", { type: "CLAIM" });
  if (stage === "claimed") return b;
  b.file("worker", manifest);
  return b;
}
const ask = (b, w = "payer") => b.go(w, { type: "ASK" });
const time = (b, w = "house") => b.go(w, { type: "TIME" });
const canDecide = (b) => b.can("tie", { type: "DECIDE", outcome: "REFUNDED", reason: WHY });
const deadlock = (b) => { for (const v of b.t.verifiers) b.vote(v, "INCONCLUSIVE"); };
const owedBoard = () => { const b = at("filed"); b.lock("worker"); b.vote("v1", "PASS"); b.vote("v2", "PASS"); return b; };

// Can the given set of cooperating keys free the escrow, without locking anyone else out?
function freeable(b0, { without = [], volunteer = true } = {}) {
  const skip = new Set(without.map((w) => b0.k(w)));
  const live = b0.st.principals.filter((p) => !p.revoked && !p.replaces && !skip.has(p.id)).map((p) => p.id);
  const act = (b, w, c) => !skip.has(b.k(w)) && b.go(w, c);
  const finish = (b) => {
    const t = b.t;
    if (t.escrow === 0) return true;
    if (t.status !== "SUBMITTED" && t.status !== "SPLIT") return false;
    const c = b.clone();
    for (const v of t.verifiers) act(c, v, { type: "VERDICT", vote: "FAIL", reason: WHY });
    if (c.t.escrow === 0) return true;
    const g = b.clone();
    for (const w of [t.funderId, t.claimerId]) act(g, w, { type: "AGREE", submission: t.submission, outcome: "REFUNDED" });
    if (g.t.escrow === 0) return true;
    const d = b.clone();
    for (const w of [t.funderId, t.claimerId]) act(d, w, { type: "ASK" });
    act(d, H, { type: "TIME" });
    return act(d, t.tiebreakerId, { type: "DECIDE", outcome: "REFUNDED", reason: WHY });
  };
  const b = b0.clone();
  if (b.t.status === "CLAIMED") {
    act(b, b.t.funderId, { type: "ASK" });
    act(b, b.t.tiebreakerId, { type: "RELEASE" });
  }
  if (b.t.status === "FUNDED") for (const w of [b.t.funderId, H]) act(b, w, { type: "CANCEL" });
  if (finish(b)) return true;
  if (!volunteer) return false;
  const c = b0.clone();
  if (c.t.status === "FUNDED") for (const w of live) if (act(c, w, { type: "CLAIM" })) break;
  if (c.t.status === "CLAIMED") act(c, c.t.claimerId, { type: "SUBMIT", transcript: "x", manifestHash: BAD });
  return finish(c);
}

section("Controls");
{
  const b = at("filed"); b.vote("v1", "PASS"); b.vote("v2", "PASS");
  if (b.bal("worker") !== 40) throw new Error("control");
  for (const s of ["funded", "claimed", "filed"]) if (!freeable(at(s))) throw new Error("liveness control");
  say("NOTE", "C0", "controls pass");
}

section("Earlier findings, played again");
{
  let b = at("filed"); b.vote("v1", "PASS"); ask(b);
  probe("F2a", b.decide("REFUNDED"), "payer and tie-breaker refund while verifiers can still agree");
  b = at("filed"); ask(b, "worker");
  probe("F2b", b.decide("PAID"), "worker and tie-breaker pay before any vote");
  b = at("funded"); b.lock("payer");
  probe("F3a", !b.go("house", { type: "CANCEL" }) || b.t.owed !== 40, "locked-out payer before a claim: escrow cannot be cancelled");
  b = at("claimed"); b.lock("payer");
  probe("F3b", !b.go("tie", { type: "RELEASE" }) || b.t.owed !== 40, "locked-out payer, silent worker: claim cannot be ended");
  b = at("filed"); deadlock(b); b.lock("worker");
  probe("F3c", !b.decide("PAID") || b.t.owed !== 40, "locked-out worker, deadlocked panel: tie-breaker cannot act");
  b = at("filed"); deadlock(b); b.lock("worker"); b.lock("payer");
  probe("F3d", !freeable(b), "both parties locked out, deadlocked panel: stuck");
  b = at("claimed"); ask(b); b.must("tie", { type: "RELEASE" });
  probe("F3e", b.go("worker", { type: "CLAIM" }) || b.go("other", { type: "CLAIM" }) || b.bal("payer") !== 40, "re-claim after the tie-breaker ends a claim");
  b = base.clone(); b.mint("house");
  probe("F4", b.go("house", b.panel()), "house funds a task");
  b = owedBoard();
  probe("F5a", ["author", "payer", "v1", "v2", "v3", "tie", "house"].some((w) => b.pay("house", w)), "owed credit signed to anyone with a part in the task");
  b.swap("payer", "payer2"); b.swap("v1", "v1b"); b.swap("author", "author2");
  probe("F5b", ["payer2", "v1b", "author2"].some((w) => b.pay("tie", w)), "same, after those people change keys");
  b = at("filed", { manifest: sha("pinned\n") });
  probe("F6a", b.agree("payer", "PAID") || b.agree("worker", "PAID"), "agree to pay on a wrong digest");
  b = at("filed"); b.agree("payer", "PAID"); b.agree("payer", "NONE"); b.agree("worker", "PAID");
  probe("F6b", b.t.status === "PAID", "a withdrawn offer is accepted");
  b = at("filed"); b.agree("worker", "REFUNDED"); b.lock("worker"); b.agree("payer", "REFUNDED");
  probe("F6c", b.t.status === "REFUNDED", "an offer survives its maker's lockout");
  b = at("filed"); b.agree("payer", "NONE"); b.agree("worker", "NONE");
  probe("F6d", b.t.settlementSeq !== null || b.forge("AGREE", "payer", { taskId: b.t.id, submission: b.t.submission, outcome: null }), "two withdrawals, or a null outcome, settle");
  probe("F6e", at("funded").go("payer", { type: "CLAIM" }), "payer claims own task");
  b = at("funded"); b.swap("payer", "payer2");
  probe("F6f", b.go("payer2", { type: "CLAIM" }), "payer claims own task under a new key");
  probe("F7a", base.clone().go("payer", base.panel(["v1", "v2", "v3", "v4"])), "panel of four");
  b = base.clone();
  probe("F7b", b.req("v1", "n1", { name: "someone else" }) || b.req("v1", "n2", { kind: "agent" }), "replacement with another name or kind");
  b.req("v1", "n3");
  probe("F7c", b.req("n3", "n4"), "successor of an unconfirmed key");
  probe("F7d", b.req("v1", "other"), "an already seated key asks to take over another");
  let threw = false; try { base.can("tie", { type: "DECIDE", outcome: "PAID" }); } catch { threw = true; }
  probe("F7e", threw, "local DECIDE without a reason throws");
  probe("F7f", E.verifyChain([E.genesisEntry(secretOf("house"), AT, 3)]).ok, "genesisEntry with rules 3 yields a valid board");
}

section("Key forms");
{
  const P = ed25519.Point, L = P.Fn.ORDER;
  const le = (buf) => BigInt("0x" + Buffer.from(buf).reverse().toString("hex"));
  const toLe = (n) => Buffer.from(n.toString(16).padStart(64, "0"), "hex").reverse();
  const h512 = (...xs) => le(createHash("sha512").update(Buffer.concat(xs)).digest()) % L;
  const ext = (sec) => ed25519.utils.getExtendedPublicKey(Buffer.from(sha(JSON.stringify(["openboard-ed25519-seed-v1", sec])), "hex"));
  // My own signer for an arbitrary encoded public key A and secret scalar a.
  const signFor = (a, pubHex, log, kind, actorId, body) => {
    const seq = log.length, prev = seq ? log[seq - 1].hash : "GENESIS";
    const part = { seq, prev, kind, actorId, at: AT, body };
    const m = Buffer.from(JSON.stringify(["sig-v3", seq, prev, kind, actorId, AT, E.stableBody(body)]));
    const r = h512(Buffer.from("grok-nonce"), m);
    const R = Buffer.from(P.BASE.multiply(r).toBytes());
    const k = h512(R, Buffer.from(pubHex, "hex"), m);
    const sig = Buffer.concat([R, toLe((r + k * a) % L)]).toString("hex");
    return { ...part, sig, hash: E.entryHash({ ...part, sig }) };
  };
  const tryReg = (eng, log, a, pubHex, name) => {
    const id = eng.principalId(pubHex);
    const e = signFor(a, pubHex, log, "REGISTER", id, { id, name, kind: "human", publicKey: pubHex });
    return eng.verifyChain([...log, e]).ok ? [...log, e] : null;
  };
  // Find an order-8 point by clearing the prime-order part of arbitrary points.
  let T;
  for (let i = 3; !T; i++) {
    try { const q = P.fromBytes(toLe(BigInt(i))); const t = q.multiplyUnsafe(L - 1n).add(q); if (!t.multiplyUnsafe(4n).is0()) T = t; } catch {}
  }
  const { scalar } = ext(secretOf("v1"));
  const A = P.BASE.multiply(scalar);
  const forms = [A.toHex(), A.toHex().toUpperCase()];
  let acc = A;
  for (let i = 1; i < 8; i++) { acc = acc.add(T); forms.push(acc.toHex()); }
  const count = (eng, log) => { let n = 0; forms.forEach((f, i) => { const r = tryReg(eng, log, scalar, f, `form${i}`); if (r) { log = r; n++; } }); return n; };
  const oldN = count(O, new B(O, 1).log), newN = count(E, new B().log);
  say("NOTE", "K0", `seats one secret obtains on the published engine across 9 forms: ${oldN}`);
  probe("K1", newN !== 1, `seats one secret obtains under rules 2 across 9 forms: ${newN}`);
  const g = new B().log[0];
  const hs = ext(secretOf("house")).scalar;
  const gOdd = signFor(hs, P.BASE.multiply(hs).add(T).toHex(), [], "GENESIS", H, { ...g.body, publicKey: P.BASE.multiply(hs).add(T).toHex() });
  probe("K2", E.verifyChain([gOdd]).ok, "rules-2 genesis under a mixed-order house key");

  // Small-order and non-canonical encodings.
  const Fp = 2n ** 255n - 19n;
  const odd = [];
  for (let y = 0n; y < 19n; y++) for (const v of [y, y + Fp]) for (const sign of [0n, 1n]) odd.push(toLe(v + (sign << 255n)).toString("hex"));
  odd.push(T.toHex(), T.double().toHex(), T.double().double().toHex());
  const seated = odd.filter((f) => tryReg(E, new B().log, 0n, f, "zero"));
  probe("K3", seated.length > 0, `${odd.length} small-order, non-canonical or sign-flipped encodings tried with scalar 0: ${seated.length} seated`);
  // A non-string public key in the body.
  const pk = S.publicKeyOf(secretOf("zz")), zid = E.principalId(pk);
  probe("K4", base.clone().forge("REGISTER", zid, { id: zid, name: "zz", kind: "human", publicKey: [pk] }, secretOf("zz")), "public key given as an array");
  probe("K5", base.clone().forge("REGISTER", E.principalId(pk + "\n"), { id: E.principalId(pk + "\n"), name: "zz", kind: "human", publicKey: pk + "\n" }, secretOf("zz")), "public key with a trailing newline");

  // Old board: the engine still takes such a key, the page then refuses the whole log.
  const o = new B(E, 1); o.join("aa");
  const hk = S.publicKeyOf(o.vault[H]);
  const before = Y.compareLogs([], o.log, hk).kind;
  const poisoned = tryReg(E, o.log, scalar, forms[2], "intruder");
  const after = poisoned ? Y.compareLogs(o.log, poisoned, hk).kind : "n/a";
  probe("K6", before === "newer" && after === "refused", `anyone can append a mixed-order seat to an old board; the page's answer goes from ${before} to ${after}`);
  say("NOTE", "K7", `published engine accepts that same old-board log: ${poisoned ? O.verifyChain(poisoned).ok : "n/a"}`);
  const W = await load(NEW, "witness.ts");
  const w = W.witnessLog(poisoned, [], secretOf("witness"), hk, AT);
  const clean = o.clone(); clean.join("bb");
  probe("K7b", w.ok && !W.witnessLog(clean.log, [w.checkpoint], secretOf("witness"), hk, AT).ok, "a witness signs that poisoned old log, and then refuses the clean continuation");
  say("NOTE", "K8", `isStandardKey alone accepts the identity point (only the signature check stops it): ${S.isStandardKey(P.ZERO.toHex())}`);
  const hb = base.clone();
  const twin = hb.reg("twin", { secret: hb.vault[H] });
  if (twin) { hb.admit("twin"); hb.must("payer", hb.panel(["twin", "v1"])); }
  probe("K9", twin, "the house's own secret takes a second seat in standard form and is named verifier");
}

section("Calling time and stepping in unasked");
{
  let b = at("filed");
  probe("N1", time(b), "house calls time with no request and nobody locked out");
  ask(b);
  probe("N2", ["payer", "worker", "tie", "v1"].some((w) => time(b, w)), "someone other than the house calls time");
  probe("N3", time(at("claimed")), "time called before filing");
  b = at("filed"); ask(b); time(b);
  probe("N4", b.decide("REFUNDED"), "payer asks, house calls time at once, tie-breaker refunds, all with zero votes (documented coalition)");
  b = at("filed"); ask(b, "worker"); b.vote("v1", "PASS"); time(b);
  probe("N5", b.decide("REFUNDED"), "a worker's own early request, which cannot be withdrawn, later lets house and tie-breaker refund");
  b = at("filed"); b.lock("worker"); time(b);
  probe("N6", b.decide("PAID"), "house locks out the worker and calls time; tie-breaker decides with no request (documented)");
  b.join("front"); b.pay("house", "front"); b.pay("tie", "front");
  probe("N6b", b.bal("front") === 40, "...and the two then direct the credit to a fresh unadmitted key (documented)");
  b = at("filed", { vs: ["v1", "v2"] }); b.lock("v2"); b.lock("worker");
  probe("N7", b.decide("PAID"), "same without calling time: the house locks out one verifier instead");
  b = at("claimed"); b.lock("payer");
  probe("N8", b.go("tie", { type: "RELEASE" }) && b.t.status === "REFUNDED", "tie-breaker ends an active worker's claim unasked once the payer is locked out");
  b = at("funded"); b.lock("payer");
  probe("N9", b.go("other", { type: "CLAIM" }), "anyone may still claim a task whose payer is already locked out");
  b = at("filed"); ask(b); time(b); b.vote("v1", "PASS"); b.vote("v2", "PASS");
  say("NOTE", "N10", `votes landing after time is called still settle: ${b.t.status === "PAID"}`);
  b = at("filed"); b.swap("v1", "v1b"); b.vote("v1b", "PASS"); b.vote("v2", "FAIL"); ask(b);
  probe("N11", canDecide(b), "a replaced verifier is miscounted, opening the tie-break early");
  b.lock("v3");
  probe("N12", !canDecide(b), "locking out the last open verifier fails to open the tie-break");

  b = at("filed"); deadlock(b); ask(b);
  say("NOTE", "N14", `time can be called when the verifiers already cannot agree: ${time(b)}`);
  b = at("filed"); b.must("worker", { type: "REVOKE", targetId: b.k("worker") }); time(b);
  say("NOTE", "N15", `a worker who revokes their own key opens the same unasked path: ${canDecide(b)}`);
  b = at("claimed");
  probe("N16", !freeable(b, { without: ["payer"], volunteer: false }), "payer absent but not locked out, worker silent: house and tie-breaker need a lockout first");

  // Exhaustive check of the gate over every vote and lockout pattern for panels of 2 and 3.
  let cases = 0, wrong = 0;
  const opts = ["wait", "out", "PASS", "FAIL", "INCONCLUSIVE", "PASSout", "FAILout"];
  const combos = (n) => n === 0 ? [[]] : combos(n - 1).flatMap((c) => opts.map((o) => [...c, o]));
  for (const vs of [["v1", "v2"], ["v1", "v2", "v3"]]) {
    const root = at("filed", { vs }); ask(root);
    const memo = new Map([["", root]]);
    for (const combo of combos(vs.length)) {
      let cur = root, key = "";
      combo.forEach((o, i) => {
        key += o + "|";
        if (!memo.has(key)) {
          const c = cur.clone();
          const vote = o.replace("out", "");
          if (vote && vote !== "wait") c.vote(vs[i], vote);
          if (o.endsWith("out")) c.lock(vs[i]);
          memo.set(key, c);
        }
        cur = memo.get(key);
      });
      const p = combo.filter((o) => o.startsWith("PASS")).length, f = combo.filter((o) => o.startsWith("FAIL")).length, w = combo.filter((o) => o === "wait").length;
      const expect = p < 2 && f < 2 && p + w < 2 && f + w < 2;
      cases++;
      if (canDecide(cur) !== expect) wrong++;
    }
  }
  probe("N13", wrong > 0, `tie-break gate over all ${cases} vote and lockout patterns: ${wrong} disagree with my own reckoning`);
}

section("Remaining traps");
{
  let b = at("filed"); ask(b, "worker");
  probe("L1", !freeable(b, { without: ["v1", "v2", "v3", "house", "payer"] }), "silent verifiers, unwilling payer, absent or unwilling house: stuck though the tie-breaker is willing");
  b = at("funded"); b.lock("payer");
  probe("L2", !freeable(b, { without: ["house"], volunteer: false }), "locked-out payer, no claim, absent house: nobody can cancel");
  b = at("claimed"); b.lock("tie");
  probe("L3", !freeable(b, { volunteer: false }), "tie-breaker gone and worker silent before filing: payer cannot recover without a lockout");
  b.lock("worker");
  say("NOTE", "L3b", `...the house locking out that worker frees it: ${freeable(b)}`);
  b = at("filed"); deadlock(b); b.lock("tie"); b.lock("worker");
  probe("L4", !freeable(b), "tie-breaker and one party gone, panel deadlocked: no agreement is possible");
  b = at("claimed"); let n = 0;
  for (let i = 0; i < 3; i++) { b.must("worker", { type: "RELEASE" }); if (b.go("worker", { type: "CLAIM" })) n++; }
  probe("L5", n === 3, "a worker gives up and re-claims in a loop (acknowledged nuisance)");
}

section("Requests, payouts and stolen keys");
{
  let b = base.clone(); let n = 0;
  for (let i = 0; i < 10; i++) if (b.req("payer", `stranger${i}`)) n++;
  probe("R1", n === 10 && !b.can("payer", { type: "REVOKE", targetId: b.k("stranger0") }), `${n} of 10 stranger requests against one seat accepted, and that seat cannot refuse any`);
  b = base.clone(); b.req("payer", "typo");
  probe("R2", !b.can("typo", { type: "REVOKE", targetId: b.k("typo") }) && !b.reg("typo", { name: "fresh start" }), "a mistaken request cannot be withdrawn, and its key cannot take another seat");
  b = base.clone(); b.req("v1", "thief"); b.must("v1", { type: "REPLACE", targetId: b.k("thief") });
  probe("R3", !b.go("v1", { type: "REVOKE", targetId: b.k("v1") }) && b.st.principals.find((p) => p.id === b.k("thief")).admitted, "whoever holds a stolen key moves the admitted seat away, and the owner's revoke then fails");
  b = owedBoard(); b.pay("tie", "other");
  const back = b.go("tie", { type: "PAYOUT", toId: "" }) || b.go("tie", { type: "PAYOUT", toId: "NONE" });
  probe("R4", !back && b.pay("house", "other") && b.bal("other") === 40, "a lone payout signature cannot be withdrawn");
  b = owedBoard(); b.pay("house", "other"); b.swap("other", "other2");
  say("NOTE", "R5", `a payout signature follows the payee to a later key: ${b.pay("tie", "other2") && b.bal("other2") === 40}`);
  b = owedBoard();
  probe("R6", !b.reg("again", { name: "worker" }), "the locked-out person's new key cannot reuse their name");
}

section("Double spending");
{
  const ends = {
    vote: (b) => { b.vote("v1", "PASS"); b.vote("v2", "PASS"); },
    decide: (b) => { ask(b); time(b); b.decide("REFUNDED"); },
    agree: (b) => { b.agree("payer", "PAID"); b.agree("worker", "PAID"); },
  };
  let twice = false;
  const boards = Object.values(ends).map((f) => { const b = at("filed"); f(b); return b; });
  const r = at("claimed"); ask(r); r.must("tie", { type: "RELEASE" }); boards.push(r);
  const c = at("funded"); c.lock("payer"); c.must("house", { type: "CANCEL" }); boards.push(c);
  for (const b of boards) {
    const seq = b.t.settlementSeq; if (seq === null) throw new Error("setup");
    for (const f of Object.values(ends)) f(b);
    for (const w of ["payer", "worker", "tie", "house"]) for (const type of ["CANCEL", "RELEASE", "ASK", "TIME", "CLAIM"]) b.go(w, { type });
    b.agree("payer", "NONE");
    if (b.t.settlementSeq !== seq || b.total() !== 40) twice = true;
  }
  probe("X1", twice, "settle again after any of five endings");
  const b = owedBoard(); b.pay("house", "other"); b.pay("tie", "other");
  probe("X2", b.pay("house", "v4") || b.pay("tie", "v4") || b.bal("other") !== 40, "pay out owed credit twice");
  const d = at("claimed"); ask(d);
  probe("X3", d.forge("RELEASE", "tie", { taskId: d.t.id }), "hand-signed tie-breaker RELEASE that reopens instead of refunding");
}

section("Old boards");
{
  const strip = (st) => {
    const { rules, ...rest } = structuredClone(st);
    for (const p of rest.principals) { delete p.admitted; delete p.replaces; }
    for (const t of rest.tasks) for (const k of ["verifiers", "tiebreakerId", "submission", "asked", "timeCalled", "offers", "owed", "payout"]) delete t[k];
    return rest;
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const dd = D.STAGES.filter((s, i) => !same(s.log, DN.STAGES[i].log) || !same(O.fold(s.log), strip(E.fold(s.log)))).length;
  probe("O1", dd > 0, `${D.STAGES.length} demo logs: ${dd} differ`);
  let seed = 99;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
  const pick = (a) => a[rnd(a.length)];
  let steps = 0, diffs = 0, accepted = 0, ended = 0;
  const flow = { OPEN: "FUND", FUNDED: "CLAIM", CLAIMED: "SUBMIT", SUBMITTED: "VERDICT", SPLIT: "VERDICT", PAID: "POST", REFUNDED: "POST" };
  for (let g = 0; g < Number(GAMES); g++) {
    const o = new B(O, 1);
    const ids = ["aa", "bb", "cc", "dd", "ee", "ff"].map((n) => o.join(n));
    for (const i of [...ids.slice(0, 3), H]) o.mint(i, 100);
    o.post("aa", 30);
    let nl = [...o.log];
    for (let i = 0; i < 50; i++) {
      const t = rnd(3) ? o.t : pick(o.st.tasks);
      const type = rnd(3) ? flow[t.status] : pick(["POST", "FUND", "CLAIM", "SUBMIT", "VERDICT", "MINT", "REVOKE"]);
      if (type === "REVOKE" && rnd(4)) continue;
      const who = rnd(10) ? pick(ids) : H;
      const actorId = type === "SUBMIT" && t.claimerId && rnd(4) ? t.claimerId : type === "FUND" && rnd(4) ? pick([...ids.slice(0, 3), H]) : type === "CLAIM" && t.funderId && !rnd(4) ? t.funderId : type === "MINT" || (type === "REVOKE" && rnd(2)) ? H : who;
      const c = { type, actorId, taskId: t.id, toId: pick(ids), targetId: pick(ids), amount: pick([0, 50, 101]), title: "diff task", pinnedInput: "pinned", knownDefects: "none", bounty: pick([10, 10, 30, 0]), transcript: "trace", manifestHash: rnd(4) ? sha("pinned") : BAD, vote: pick(["PASS", "PASS", "FAIL", "FAIL", "INCONCLUSIVE"]), reason: rnd(3) ? WHY : undefined, at: AT };
      const r1 = O.apply(o.log, c, o.vault), r2 = E.apply(nl, c, o.vault);
      steps++; if (r1.ok) accepted++;
      if (r1.ok !== r2.ok || r1.reason !== r2.reason || !same(r1.log.at(-1), r2.log.at(-1))) diffs++;
      o.log = r1.log; o.st = r1.state; nl = r2.log;
    }
    if (!same(o.st, strip(E.fold(o.log)))) diffs++;
    ended += o.st.tasks.filter((t) => t.settlementSeq !== null).length;
  }
  probe("O2", diffs > 0, `${GAMES} old boards including house funding and payer claims, ${steps} commands (${accepted} accepted, ${ended} settled): ${diffs} differences`);
  const o = new B(O, 1); const a = o.join("aa"); o.mint(a); o.post("aa");
  const l = [...o.log, O.seal(o.log, "TIME", H, { taskId: o.t.id }, o.vault[H], AT)];
  probe("O3", E.verifyChain(l).ok, "TIME entry accepted on an old board");
}

section("Random games against an outside ledger");
{
  let seed = 424242;
  const rnd = (n) => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) % n; };
  const pick = (a) => a[rnd(a.length)];
  let viol = 0, moves = 0, settles = 0, stuck = 0, stuckAlive = 0;
  const kinds = {};
  const bad = (m) => { viol++; console.log(`VIOLATION ${m}`); };
  for (let g = 0; g < Number(GAMES); g++) {
    const b = new B();
    const who = new Map([[H, "house"]]), cur = { house: H }, ledger = { house: 0 }, out = new Set();
    const names = ["p0", "p1", "p2", "p3", "p4", "p5", "p6", "p7"];
    for (const n of names) { cur[n] = b.join(n); who.set(cur[n], n); b.admit(n); ledger[n] = 0; }
    for (const n of names.slice(0, 4)) { b.mint(n, 60); ledger[n] = 60; }
    const rec = {}; let k = 0;
    const live = () => names.filter((n) => !out.has(n));
    for (let i = 0; i < 70; i++) {
      const L = live(); if (L.length < 4) break;
      const open = b.st.tasks.filter((t) => t.settlementSeq === null || t.owed > 0);
      const t = open.length ? pick(open) : null;
      const r = rnd(24);
      if (r === 0) { const n = pick(L), nn = `r${k++}`; b.swap(cur[n], nn); cur[n] = b.k(nn); who.set(cur[n], n); moves++; }
      else if (r <= 2 && rnd(3)) { const n = pick(L); b.lock(cur[n]); out.add(n); moves++; for (const x of Object.values(rec)) if (!x.done) { if (x.payer === n) x.op = null; if (x.worker === n) x.ow = null; } }
      else {
        let actor, c; const R = t && rec[t.id];
        const any = (d) => cur[rnd(7) ? d : pick(names)];
        if (!t || r === 3) { actor = cur[pick(L)]; c = { type: "POST", title: "game task", pinnedInput: "pinned", knownDefects: "none", bounty: 20 }; }
        else {
          if (t.status === "OPEN") {
            const cand = L.filter((n) => ledger[n] >= 20); const n = cand.length ? pick(cand) : pick(L);
            const rest = L.filter((x) => x !== n && x !== R.author); for (let j = rest.length - 1; j > 0; j--) { const q = rnd(j + 1); [rest[j], rest[q]] = [rest[q], rest[j]]; }
            actor = cur[n]; c = { type: "FUND", verifiers: rest.slice(1, 3 + rnd(2)).map((x) => cur[x]), tiebreakerId: cur[rest[0]] };
          } else if (t.status === "FUNDED") { const free = L.filter((n) => ![R.author, R.payer, R.tie, ...R.vs].includes(n)); if (rnd(10) && free.length) { actor = cur[rnd(8) ? pick(free) : pick(L)]; c = { type: "CLAIM" }; } else { actor = out.has(R.payer) ? H : any(R.payer); c = { type: "CANCEL" }; } }
          else if (t.status === "CLAIMED") { const q = rnd(6); if (q < 3) { actor = any(R.worker); c = { type: "SUBMIT", transcript: "t", manifestHash: rnd(4) ? sha("pinned") : BAD }; } else if (q < 5 && !R.asked) { actor = any(R.payer); c = { type: "ASK" }; } else { actor = cur[rnd(2) ? R.worker : R.tie]; c = { type: "RELEASE" }; } }
          else if (t.settlementSeq === null) {
            const q = rnd(10);
            if (q < 4) { actor = any(pick(R.vs)); c = { type: "VERDICT", vote: pick(R.lean), reason: WHY }; }
            else if (q < 6) { actor = cur[pick([R.payer, R.worker])]; c = { type: "ASK" }; }
            else if (q === 6) { actor = rnd(5) ? H : cur[R.payer]; c = { type: "TIME" }; }
            else if (q < 9) { actor = any(R.tie); c = { type: "DECIDE", outcome: pick(["PAID", "REFUNDED"]), reason: WHY }; }
            else { actor = cur[pick([R.payer, R.worker])]; c = { type: "AGREE", submission: t.submission, outcome: rnd(3) ? R.mood : pick(["PAID", "REFUNDED", "NONE"]) }; }
          } else { actor = rnd(2) ? H : cur[R.tie]; R.to ??= pick(L); c = { type: "PAYOUT", toId: cur[R.to] }; }
          c.taskId = t.id;
        }
        if (!b.go(actor, c)) continue;
        moves++;
        const e = b.log.at(-1), me = who.get(actor), id = e.body.taskId;
        if (e.kind === "POST") rec[id] = { author: me, votes: {} };
        const x = rec[id];
        if (x.done && e.kind !== "PAYOUT") bad("act after end");
        const called = () => x.asked || out.has(x.payer) || (x.worker && out.has(x.worker));
        if (e.kind === "FUND") { Object.assign(x, { payer: me, vs: c.verifiers.map((v) => who.get(v)), tie: who.get(c.tiebreakerId) }); ledger[me] -= 20; }
        if (e.kind === "CLAIM") { x.worker = me; x.asked = false; if ([x.author, x.payer, x.tie, ...x.vs].includes(me)) bad("conflicted claim"); }
        if (e.kind === "SUBMIT") { x.asked = false; x.good = c.manifestHash !== BAD; x.lean = pick([["PASS", "PASS", "FAIL"], ["FAIL", "FAIL", "PASS"], ["PASS", "FAIL", "INCONCLUSIVE", "INCONCLUSIVE"]]); x.mood = pick(["PAID", "REFUNDED"]); }
        if (e.kind === "ASK") x.asked = true;
        if (e.kind === "TIME") { if (me !== "house" || !called()) bad("time"); x.time = true; }
        if (e.kind === "VERDICT") { if (x.votes[me] || !x.vs.includes(me)) bad("vote"); x.votes[me] = c.vote; }
        if (e.kind === "AGREE") x[me === x.payer ? "op" : "ow"] = c.outcome === "NONE" ? null : c.outcome;
        if (e.kind === "CANCEL" && me !== x.payer && !(me === "house" && out.has(x.payer))) bad("cancel");
        if (e.kind === "RELEASE" && me !== x.worker && !(me === x.tie && called() && e.body.settlement)) bad("release");
        if (e.body.settlement) {
          const o = e.body.settlement, cnt = (v) => Object.values(x.votes).filter((y) => y === v).length;
          if (o === "PAID" && !x.good) bad("paid bad digest");
          if (e.kind === "VERDICT" && cnt(o === "PAID" ? "PASS" : "FAIL") !== 2) bad("vote settle");
          if (e.kind === "AGREE" && x.op !== x.ow) bad("agree settle");
          if (e.kind === "DECIDE") { const w = x.vs.filter((v) => !x.votes[v] && !out.has(v)).length; if (me !== x.tie || !called() || (!x.time && Math.max(cnt("PASS"), cnt("FAIL")) + w >= 2)) bad("decide settle"); }
          x.done = true; settles++; kinds[e.kind] = (kinds[e.kind] ?? 0) + 1;
          const due = o === "PAID" ? x.worker : x.payer;
          if (out.has(due)) x.owed = 20; else ledger[due] += 20;
        }
        if (e.kind === "PAYOUT") {
          const to = who.get(c.toId);
          if (["house", x.author, x.payer, x.worker, x.tie, ...x.vs].includes(to)) bad("payee has a part");
          if (e.body.amount !== undefined) { if (!x.owed) bad("payout"); x.owed = 0; ledger[to] += 20; }
        }
      }
      for (const [key, n] of who) if ((b.st.balances[key] ?? 0) !== (cur[n] === key ? ledger[n] : 0)) bad(`ledger game ${g}`);
      if (b.total() !== 240) bad("supply");
    }
    if (!E.verifyChain(b.log).ok) bad("replay");
    for (const t of b.st.tasks) if (t.escrow > 0) { const c = b.clone(); c.focus = t.id; if (!freeable(c)) { stuck++; if (!out.has(rec[t.id].tie)) stuckAlive++; } }
  }
  probe("G1", viol > 0, `${GAMES} games, ${moves} accepted moves, ${settles} settlements ${JSON.stringify(kinds)}: ${viol} violations`);
  probe("G2", stuckAlive > 0, `escrow nobody can free: ${stuck}, of which ${stuckAlive} with a live tie-breaker`);
}

console.log(`\nheld: ${tally.HELD}  found: ${tally.FOUND}  notes: ${tally.NOTE}`);

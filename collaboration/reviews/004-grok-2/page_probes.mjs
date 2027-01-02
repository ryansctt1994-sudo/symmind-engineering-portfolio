// Grok's probes for the OPEN BOARD page controls (PR 10 at 0012d34b).
//
//   node --experimental-strip-types --no-warnings page_probes.mjs PATCHED_SRC [BASE_URL]
//
// PATCHED_SRC has all three Open Board patches and node_modules. With BASE_URL (the built app
// under vite preview) the browser part runs too. Set CHROMIUM_PATH if needed.
// HELD = property kept. FOUND = weakness or open design choice observed. NOTE = observation.
// All keys are invented and public. Output uses my own wording, not the page's text.

import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";

const load = (root, file) => import(pathToFileURL(resolve(root, "src/lib/board", file)).href);
const [NEW, URL_] = process.argv.slice(2);
const E = await load(NEW, "engine.ts");
const S = await load(NEW, "sign.ts");
const Y = await load(NEW, "sync.ts");
const M = await load(NEW, "settlement.ts");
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
for (const n of ["author", "payer", "worker", "v1", "v2", "v3", "tie", "other"]) base.join(n);
base.admit("v1", "v2", "v3", "tie");
base.mint("payer");
base.post();
function at(stage, { vs = ["v1", "v2"], manifest } = {}) {
  const b = base.clone();
  b.must("payer", b.panel(vs));
  if (stage === "funded") return b;
  b.must("worker", { type: "CLAIM" });
  if (stage === "claimed") return b;
  b.file("worker", manifest);
  return b;
}
const ask = (b, w = "payer") => b.must(w, { type: "ASK" });
const chk = (b) => (c) => E.previewOn(b.st, b.log.length, c, b.vault);
const moves = (b, w) => M.movesFor(b.st, b.t, b.k(w), chk(b));
const said = (b) => M.standing(b.st, b.t).join(" | ");
const owed = () => { const b = at("filed"); b.lock("worker"); b.vote("v1", "PASS"); b.vote("v2", "PASS"); return b; };
const split = () => { const b = at("filed"); b.vote("v1", "PASS"); b.vote("v2", "FAIL"); return b; };

section("Offered against accepted");
{
  // My own enumeration of every rules-2 act, including ones the author's list leaves out.
  const norm = (c) => [c.type, c.actorId, c.taskId, c.targetId, c.toId, c.outcome, (c.verifiers ?? []).join(), c.tiebreakerId].join(":");
  function every(b, id, g) {
    const t = b.t, on = { actorId: id, taskId: t.id };
    const out = [];
    const full = g % 8 === 0; // each check derives a key, so try every pair only in some games
    for (const p of b.st.principals) {
      if (full || id === H) out.push({ type: "ADMIT", actorId: id, targetId: p.id });
      if (full || p.replaces === id) out.push({ type: "REPLACE", actorId: id, targetId: p.id });
      if (full || (t.owed && (id === H || id === t.tiebreakerId))) out.push({ type: "PAYOUT", ...on, toId: p.id });
    }
    for (const type of ["CANCEL", "RELEASE", "ASK", "TIME"]) out.push({ type, ...on });
    for (const o of ["PAID", "REFUNDED", "NONE"]) out.push({ type: "AGREE", ...on, submission: t.submission ?? "", outcome: o }, { type: "DECIDE", ...on, outcome: o, reason: WHY });
    return out;
  }
  function offered(b, id) {
    const t = b.t, c = chk(b), on = { actorId: id, taskId: t.id };
    const seat = b.st.principals.find((p) => p.id === id);
    if (seat.replaces && !seat.revoked) return []; // the page hides the panel for a pending key
    return [
      ...(id === H ? M.admittable(b.st, c).map((p) => ({ type: "ADMIT", actorId: id, targetId: p.id })) : []),
      ...M.takeovers(b.st, id).map((p) => ({ type: "REPLACE", actorId: id, targetId: p.id })),
      ...M.movesFor(b.st, t, id, c).map((m) => m.cmd),
      ...M.decisionsFor(t, id, c).map((outcome) => ({ type: "DECIDE", ...on, outcome })),
      ...M.payeesFor(b.st, t, id, c).map((p) => ({ type: "PAYOUT", ...on, toId: p.id })),
    ];
  }
  let seed = 777, points = 0, diff = 0, count = 0, wrongNow = 0, wrongOnly = 0, onlyCases = 0, stale = 0;
  const rnd = (n) => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) % n; };
  const pick = (a) => a[rnd(a.length)];
  for (let g = 0; g < 24; g++) {
    const b = at(pick(["funded", "claimed", "filed", "filed"]), { vs: rnd(2) ? ["v1", "v2"] : ["v1", "v2", "v3"], manifest: rnd(5) ? undefined : BAD });
    for (let i = 0; i < 14; i++) {
      const c = chk(b), pool = [];
      for (const { id } of b.st.principals) {
        const q = b.t;
        if (g % 8 && ![H, q.funderId, q.claimerId, q.tiebreakerId].includes(id) && !q.verifiers.includes(id) && !b.st.principals.some((p) => p.replaces === id)) continue;
        const want = every(b, id, g).filter((x) => c(x).ok);
        const have = offered(b, id);
        points++; count += want.length;
        if (want.map(norm).sort().join() !== have.map(norm).sort().join()) {
          const out = b.st.principals.find((p) => p.id === id).revoked;
          if (out && !want.length && have.every((x) => x.type === "REPLACE")) stale++; else diff++;
        }
        pool.push(...want.filter((x) => x.type !== "ADMIT" && !(x.type === "CANCEL" && rnd(6))));
      }
      const t = b.t, s = said(b);
      const tieCan = M.decisionsFor(t, t.tiebreakerId, c).length > 0;
      if ((t.status === "SUBMITTED" || t.status === "SPLIT") && tieCan !== s.includes("can decide now")) wrongNow++;
      if (s.includes("together can end")) { onlyCases++; if ([t.funderId, t.claimerId].some((x) => b.st.principals.find((p) => p.id === x).revoked)) wrongOnly++; }
      const r = rnd(12);
      const live = b.st.principals.filter((p) => p.kind !== "house" && !p.revoked && !p.replaces).map((p) => p.id);
      if (!live.length) break;
      if (r < 2) b.lock(rnd(2) ? pick(live) : pick([t.funderId, t.claimerId, t.tiebreakerId, ...t.verifiers].filter((x) => live.includes(x)).concat(live[0])));
      else if (r === 2) b.req(pick(live), `k${g}x${i}`);
      else if (t.status === "FUNDED" && r < 9) b.go(pick(live), { type: "CLAIM" });
      else if (t.status === "CLAIMED" && r < 8) b.go(t.claimerId, { type: "SUBMIT", transcript: "t", manifestHash: sha("pinned") });
      else if (t.submission && t.settlementSeq === null && r < 7) b.go(pick(t.verifiers), { type: "VERDICT", vote: pick(["PASS", "FAIL", "INCONCLUSIVE"]), reason: WHY });
      else if (pool.length) { const x = pick(pool); b.go(x.actorId, x); }
      if (b.t.settlementSeq !== null && !b.t.owed) break;
    }
  }
  probe("P1", diff > 0, `${points} seat views over 24 random games, ${count} accepted acts: ${diff} views where offered and accepted differ, apart from P1b`);
  probe("P1b", stale > 0, `views where a locked-out seat is still offered a takeover the engine refuses: ${stale}`);
  probe("P2", wrongNow > 0, `the page says the tie-breaker can decide exactly when it can: ${wrongNow} mismatches`);
  say("NOTE", "P3", `random views naming joint agreement as the only way out: ${onlyCases}, of which one side could not agree: ${wrongOnly}`);
  // Funding: every pair the form allows is accepted, and nobody left out could be named.
  const b = base.clone(); b.admit("author", "payer"); b.lock("v3"); b.swap("v1", "v1b");
  let bad = 0;
  const js = M.judgesFor(b.st, b.t, b.k("payer")).map((p) => p.id);
  for (const x of js) for (const y of js) for (const z of js) if (x < y && z !== x && z !== y && !b.can("payer", b.panel([x, y], z))) bad++;
  for (const p of b.st.principals) if (!js.includes(p.id) && b.can("payer", b.panel([js[0], js[1]], p.id))) bad++;
  probe("P4", bad > 0, `judges offered when funding: ${bad} disagreements with the engine`);
}

section("What the page says");
{
  let b = split(); b.lock("tie"); b.lock("worker");
  probe("W1", said(b).includes("together can end") && !b.can("worker", { type: "AGREE", submission: b.t.submission, outcome: "REFUNDED" }), "tie-breaker and worker locked out: page still names joint agreement as the way out");
  b = at("claimed"); b.lock("tie");
  probe("W2", moves(b, "payer").some((m) => m.cmd.type === "ASK"), "claimed, tie-breaker locked out: the payer is still offered asking that tie-breaker");
  ask(b);
  say("NOTE", "W2b", `after that request the card has ${M.standing(b.st, b.t).length} line(s) and the payer ${moves(b, "payer").length} controls`);
  b = at("funded"); b.lock("tie");
  probe("W3", b.can("other", { type: "CLAIM" }), "a task whose tie-breaker is already locked out can still be claimed");
  b = at("funded"); b.lock("v1");
  probe("W4", said(b) === "" && b.can("other", { type: "CLAIM" }), "a panel of two with one verifier locked out says nothing before the claim");
  b = owed(); b.pay("house", "other"); b.lock("other");
  probe("W5", said(b).includes("signed for other") && !said(b).includes("other is locked") && !said(b).includes("other, who"), "a payout signature for a since-locked-out payee is still shown as standing");
  b = owed(); b.lock("other"); b.lock("v3");
  probe("W6", M.payeesFor(b.st, b.t, H, chk(b)).length === 0 && said(b).includes("each sign"), "no eligible payee exists: no form, and the page still says to sign");
  b = at("filed"); ask(b);
  probe("W7", said(b).includes("has been asked") && !said(b).includes("payer"), "after filing, the page does not say which side asked");
  b = at("filed"); b.lock("worker"); b.agree("payer", "PAID");
  probe("W8", said(b).includes("payer offers"), "the surviving side can post an offer nobody can accept");
  b = at("claimed"); b.must("worker", { type: "RELEASE" }); b.must("payer", { type: "CANCEL" });
  say("NOTE", "W9", `a task cancelled after a claim was given up is described as never claimed: ${M.ending(b.st, b.t, b.log).includes("before anyone claimed")}`);
}

section("One press, no warning");
{
  const b = at("filed");
  const a = moves(b, "worker").find((m) => m.cmd.type === "ASK");
  probe("Q1", a && !a.warning, "asking the tie-breaker to decide is one press, though it is open at once and cannot be withdrawn");
  const c = at("claimed");
  const a2 = moves(c, "payer").find((m) => m.cmd.type === "ASK");
  probe("Q2", a2 && !a2.warning && !/return|refund|end.*good/i.test(a2.label), "asking to end a claim is one press and does not mention that it leads to a final refund");
  const o = moves(b, "worker").find((m) => m.cmd.outcome === "REFUNDED");
  probe("Q3", o && !o.warning, "a worker offering to give the credit back is one press");
  b.agree("worker", "REFUNDED");
  const o2 = moves(b, "payer").find((m) => m.cmd.outcome === "REFUNDED");
  probe("Q4", !o2.warning, "accepting the other side's offer skips the confirmation");
  const t = at("filed"); ask(t); t.must("house", { type: "TIME" });
  say("NOTE", "Q5", `the decision form opens with zero votes cast after an immediate call of time: ${M.decisionsFor(t.t, t.k("tie"), chk(t)).length === 2 && t.t.verdicts.length === 0}`);
}

if (URL_) {
  section("In a real browser");
  const K = await load(NEW, "keyfile.ts");
  const req_ = createRequire(resolve(NEW, "package.json"));
  const { chromium } = req_("playwright");
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const STORE = "openboard.live.v1", PASS = "reviewer probe passphrase";
  const hk = S.publicKeyOf(base.vault[H]);
  const files = {};
  const errors = [];
  const open = async (who, b) => {
    const secret = b.vault[b.k(who)] ?? secretOf(who);
    files[secret] ??= await K.sealKey(secret, PASS);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(new URL("/live", URL_).href);
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [STORE, JSON.stringify({ key: files[secret], backedUp: true, houseKey: hk, log: b.log, witness: { key: "", checkpoint: "" } })]);
    await page.reload();
    await page.getByLabel("Passphrase", { exact: true }).fill(PASS);
    const btn = (name) => page.getByRole("button", { name, exact: true });
    await btn("Unlock").click();
    await btn("Lock").waitFor();
    const d = { page, ctx, btn };
    d.log = () => page.evaluate((k) => JSON.parse(localStorage[k]).log, STORE);
    d.st = async () => E.fold(await d.log());
    d.task = async () => (await d.st()).tasks[0];
    d.text = () => page.locator("body").innerText();
    d.take = async (log) => {
      await page.getByLabel("Someone else’s newer copy").fill(JSON.stringify(log));
      await btn("Check and take it").click();
      if (await page.getByTestId("fork").count()) { await btn("Take their copy").click(); await btn("Drop mine and take theirs").click(); }
      if ((await d.log()).at(-1).hash !== log.at(-1).hash) throw new Error("setup take");
    };
    d.desk = () => page.getByText(/^Desk — /).click();
    d.notes = async () => (await page.getByTestId("task-notes").count()) ? page.getByTestId("task-notes").innerText() : "";
    return d;
  };
  const step = async (id, fn) => { try { await fn(); } catch (e) { say("NOTE", id, `probe did not finish: ${String(e).split("\n")[0].slice(0, 120)}`); } };

  await step("U1", async () => {
    // A stranger files a request for the payer's seat first; the owner's real one comes second.
    const b = base.clone(); b.req("payer", "stranger"); b.req("payer", "mine");
    const d = await open("payer", b);
    const boxes = d.page.locator("div.border-oxide").filter({ has: d.btn("Move my seat to this key") });
    const n = await boxes.count();
    const first = await boxes.first().innerText();
    probe("U1", n === 2 && first.includes(S.publicKeyOf(secretOf("stranger"))), `${n} identical takeover boxes; the stranger's earlier request is on top`);
    probe("U2", !/compare|match|check/i.test(first), "the box does not tell the owner to compare the key with the other device");
    const inside = await boxes.first().getByRole("button").count();
    probe("U3", inside === 1, `buttons in a takeover box: ${inside} (nothing refuses a stranger's request)`);
    const m = await open("mine", b);
    const mt = await m.text();
    probe("U4", mt.includes("Move my seat to this key") && !/compare|matches|same key|check that/i.test(mt.split("Now confirm")[1].split("\n")[0]), "the new device names the button to press and says nothing about comparing keys");
    await m.ctx.close();
    await d.ctx.close();
  });

  await step("U5", async () => {
    // The owner expects to move, and is handed a copy that holds only a stranger's request.
    const f = base.clone(); f.req("payer", "stranger");
    const d = await open("payer", base);
    await d.take(f.log);
    await d.btn("Move my seat to this key").click();
    const warn = await d.page.getByRole("alertdialog").innerText();
    probe("U5", !/compare|match|check/i.test(warn), "with only the stranger's request in the copy, neither step asks for a comparison");
    await d.btn("The new key is mine — move my seat").click();
    const st = await d.st();
    say("NOTE", "U6", `following those steps moves the payer's 40 to the stranger: ${st.balances[f.k("stranger")] === 40}`);
    await d.ctx.close();
  });

  await step("U7", async () => {
    const b = at("filed");
    const d = await open("worker", b);
    await d.btn("Ask tie to decide").click();
    probe("U7", (await d.task()).asked && (await d.log()).length === b.log.length + 1, "one press on the ask button, right after filing, records a permanent request");
    const left = await d.page.getByRole("button", { name: /^(ask|withdraw|take|cancel)/i }).count();
    say("NOTE", "U8", `controls left to withdraw that request: ${left}`);
    await d.desk();
    const deskText = await d.page.locator("details").last().innerText();
    await d.btn("Revoke worker").click();
    const gone = (await d.st()).principals.find((p) => p.id === b.k("worker")).revoked;
    probe("U9", gone && !/tie|aside|stays|offer/i.test(deskText), "one press revokes one's own key; the text omits stranded credit, dropped offers and the tie-breaker's new power");
    await d.ctx.close();
  });

  await step("U10", async () => {
    const b = owed(); b.join("worker 2"); b.join("w0rker");
    const d = await open("tie", b);
    const sel = d.page.getByLabel(/new key, to receive/);
    const label = await d.page.locator("label").filter({ has: d.page.locator("select") }).first().innerText();
    const opts = await sel.locator("option").allInnerTexts();
    probe("U10", label.includes("worker’s new key") && opts.includes("v3") && opts.includes("other"), `the list headed as the owner's new key holds ${opts.length - 1} unrelated seats`);
    await sel.selectOption({ label: "worker 2" });
    await d.btn("Sign for worker 2").click();
    await sel.selectOption({ label: "w0rker" });
    const armed = await d.btn("I checked — sign").count();
    probe("U11", armed === 1, "a confirmation opened for one payee stays open after switching to another");
    await sel.selectOption({ label: "worker 2" });
    const c = b.clone(); c.pay("house", "worker 2");
    await d.take(c.log);
    const armed2 = await d.btn("I checked — sign").count();
    if (armed2) await d.btn("I checked — sign").click();
    probe("U12", armed2 === 1 && (await d.task()).owed === 0, "a confirmation opened as a first signature stays open and pays at once after the other signature arrives");
    await d.ctx.close();
  });

  await step("U13", async () => {
    const b = split(); b.lock("worker");
    const d = await open("tie", b);
    const form = d.page.getByRole("form", { name: "Decide as tie-breaker" });
    const opts = (await form.locator("option").allInnerTexts()).join(" ");
    probe("U13", opts.includes("for worker") && !/aside|locked/.test(opts), "the decision choices do not say the credit will be kept aside for a locked-out worker");
    const c = at("claimed"); c.lock("payer");
    await d.take(c.log);
    probe("U14", (await d.page.getByRole("button", { name: /^End worker/ }).count()) === 1, "the tie-breaker is offered ending a fresh claim, unasked, once the payer is locked out");
    await d.ctx.close();
  });

  await step("U15", async () => {
    const b = split(); b.lock("tie"); b.lock("worker");
    const d = await open("payer", b);
    const n = await d.notes();
    await d.page.getByRole("button", { name: /^Offer to keep/ }).click();
    const t = await d.task();
    probe("U15", n.includes("together can end") && t.offers.payer === "PAID" && t.settlementSeq === null, "the card names joint agreement as the way out; the payer can post an offer that nobody can accept");
    await d.ctx.close();
  });

  await step("U16", async () => {
    const b = at("funded"); b.lock("payer");
    const d = await open("other", b);
    const card = await d.notes();
    const claim = d.btn("Claim the task");
    const near = await claim.locator("xpath=following-sibling::p[1]").innerText();
    probe("U16", (await claim.count()) === 1 && !/locked/.test(near) && card.includes("locked out"), "claiming is one press on a task with a locked-out payer; only the card further down says so");
    await d.ctx.close();
  });

  await step("U17", async () => {
    const b = base.clone();
    const d = await open("house", b);
    await d.desk();
    const form = d.page.getByRole("form", { name: "Admit someone" });
    await form.getByRole("button").click();
    const st = await d.st();
    probe("U17", st.principals.find((p) => p.id === b.k("author")).admitted, "the first waiting person is preselected and admitted with one press; admission cannot be undone");
    await d.ctx.close();
  });

  await step("U18", async () => {
    // Orphaned request: the old key was locked out before confirming.
    const b = base.clone(); b.req("payer", "late"); b.lock("payer");
    const d = await open("late", b);
    const t = await d.text();
    probe("U18", t.includes("Now confirm this key") && (await d.btn("Take a seat").count()) === 0, "a request whose old key is locked out is still told to go and confirm, with no way forward");
    await d.ctx.close();
  });

  await step("U19", async () => {
    // Old board with a re-spelled key already in storage from before the update.
    const o = new B(E, 1); o.join("payer");
    o.alias("dup", secretOf("payer"), S.publicKeyOf(secretOf("payer")).toUpperCase());
    const d = await open("payer", o);
    await d.desk();
    await d.page.getByLabel("Title").fill("still writes");
    await d.page.getByLabel("Pinned input").fill("x");
    await d.page.getByLabel("Known defects").fill("none");
    await d.btn("Post unreserved challenge").click();
    const log = await d.log();
    probe("U19", log.length === o.log.length + 1 && Y.compareLogs([], log, hk).kind === "refused", "a stored old log holding a re-spelled key still takes entries here, but no other device will accept it");
    await d.ctx.close();
  });

  await step("U20", async () => {
    const b = base.clone(); b.req("payer", "late"); b.lock("payer");
    const d = await open("payer", b);
    await d.btn("Move my seat to this key").click();
    await d.btn("The new key is mine — move my seat").click();
    probe("U20", (await d.log()).at(-1).kind === "REJECT", "a locked-out seat is offered the takeover, and confirming it only logs a refusal");
    await d.ctx.close();
  });

  await step("U21", async () => {
    // Positive control: the ordinary path for the tie-breaker works through the page.
    const b = split(); ask(b);
    const d = await open("tie", b);
    const form = d.page.getByRole("form", { name: "Decide as tie-breaker" });
    await form.getByLabel("Your decision").selectOption("PAID");
    await form.getByLabel(/^Why/).fill(WHY);
    await d.btn("Sign my decision").click();
    probe("U21", (await d.task()).status !== "PAID", "control: a normal decision through the page fails");
    await d.ctx.close();
  });
  probe("U22", errors.length > 0, `uncaught page errors: ${errors.length}`);
  await browser.close();
}
console.log(`\nheld: ${tally.HELD}  found: ${tally.FOUND}  notes: ${tally.NOTE}`);

/**
 * Do the proposed OPEN BOARD rules close the settlement problems?
 *
 *     node open_board_rules.mts PATH_TO/src/lib/board/engine.ts [GAMES] [FIRST]
 *
 * First the seven known problems, played again under the new rules. Then what
 * the review of those rules found. Then random games, where every seat tries
 * legal and illegal moves and every accepted move is checked from outside the
 * engine. SETTLEMENT.md in the patch has the rules.
 */
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const source = pathToFileURL(process.argv[2]!);
const engine = await import(source.href);
const { publicKeyOf } = await import(new URL("sign.ts", source).href);
const curves = createRequire(source).resolve("@noble/curves/ed25519.js");
const { ed25519 } = await import(pathToFileURL(curves).href);
const GAMES = Number(process.argv[3] ?? 120);
const FIRST = Number(process.argv[4] ?? 0);
const MOVES = 60;
const at = "2027-01-02T00:00:00.000Z";
const HOUSE = engine.HOUSE_ID;
const WHY = "a written reason for this";
/** Keys here are made up and public. */
const madeUp = (name: string) => `${name} `.repeat(8);

class Board {
  vault: Record<string, string> = { [HOUSE]: madeUp("house") };
  log = [engine.genesisEntry(this.vault[HOUSE], at, 2)];
  state = engine.fold(this.log);
  get task() { return this.state.tasks.at(-1); }
  /** Play a move. A refused one is left out, so the log holds only what counted. */
  send(cmd: Record<string, unknown>) {
    const full = { taskId: this.task?.id, ...cmd, at };
    const check = engine.preview(this.log, full, this.vault);
    if (!check.ok) return check;
    const r = engine.apply(this.log, full, this.vault);
    this.log = r.log;
    this.state = r.state;
    if (r.storeSecret) this.vault[r.storeSecret.id] = r.storeSecret.secret;
    return r;
  }
  must(cmd: Record<string, unknown>) {
    const r = this.send(cmd);
    if (!r.ok) throw new Error(`refused: ${JSON.stringify(cmd)}: ${r.reason}`);
    return r;
  }
  /** Add an entry made outside the board's own code, if its audit takes it. */
  slip(entry: any): boolean {
    const log = [...this.log, entry];
    if (!engine.verifyChain(log).ok) return false;
    this.log = log;
    this.state = engine.fold(log);
    return true;
  }
  name(id: string) { return this.state.principals.find((p: any) => p.id === id)?.name; }
  join(name: string, replaces?: string): string {
    return this.must({ type: "REGISTER", name: replaces ? this.name(replaces) : name, kind: "human", secret: madeUp(name), replaces }).storeSecret.id;
  }
  swap(oldId: string, name: string): string {
    const id = this.join(name, oldId);
    this.must({ type: "REPLACE", actorId: oldId, targetId: id });
    return id;
  }
  vote(actorId: string, vote: string) { return this.send({ type: "VERDICT", actorId, vote, reason: WHY }); }
}

function start(upTo: "FUNDED" | "CLAIMED" | "SUBMITTED") {
  const b = new Board();
  const [author, payer, worker, v1, v2, v3, tie] = ["Author", "Payer", "Worker", "Verifier 1", "Verifier 2", "Verifier 3", "Tie"].map((n) => b.join(n)) as string[];
  for (const targetId of [v1, v2, v3, tie]) b.must({ type: "ADMIT", actorId: HOUSE, targetId });
  b.must({ type: "MINT", actorId: HOUSE, toId: payer, amount: 50 });
  b.must({ type: "POST", actorId: author, title: "A task", pinnedInput: "abc", knownDefects: "none", bounty: 50 });
  b.must({ type: "FUND", actorId: payer, verifiers: [v1, v2, v3], tiebreakerId: tie });
  if (upTo !== "FUNDED") b.must({ type: "CLAIM", actorId: worker });
  if (upTo === "SUBMITTED") b.must({ type: "SUBMIT", actorId: worker, transcript: "log", manifestHash: b.task.committedDigest });
  return { b, author: author!, payer: payer!, worker: worker!, v: [v1!, v2!, v3!], tie: tie! };
}

let closed = 0;
function report(name: string, isClosed: boolean) {
  if (isClosed) closed += 1;
  console.log(`${isClosed ? "CLOSED" : "STILL OPEN"}: ${name}`);
}
const held = (b: Board, id: string) => b.state.balances[id];

{
  const { b, v } = start("SUBMITTED");
  b.vote(v[0]!, "PASS");
  const again = b.vote(b.swap(v[0]!, "Verifier again"), "PASS");
  report("one person votes, replaces the key and votes again", !again.ok && b.task.status === "SUBMITTED");
}
{
  const { b } = start("SUBMITTED");
  const votes = ["Helper one", "Helper two"].map((n) => b.vote(b.join(n), "PASS"));
  report("a worker makes two extra keys to approve their own work", votes.every((r) => !r.ok) && b.task.escrow === 50);
}
{
  const { b, payer } = start("FUNDED");
  b.send({ type: "CANCEL", actorId: payer });
  report("nobody claims the task", held(b, payer) === 50);
}
{
  const { b, payer, tie } = start("CLAIMED");
  for (const [type, actorId] of [["ASK", payer], ["RELEASE", tie]]) b.send({ type, actorId });
  report("the worker goes silent", held(b, payer) === 50);
}
{
  const { b, worker, v, tie } = start("SUBMITTED");
  for (const id of v) b.vote(id, "INCONCLUSIVE");
  const stayed = b.task.escrow === 50;
  b.send({ type: "ASK", actorId: worker });
  b.send({ type: "DECIDE", actorId: tie, outcome: "PAID", reason: WHY });
  report("every verifier is inconclusive", stayed && held(b, worker) === 50);
}
{
  const { b, payer, v, tie } = start("SUBMITTED");
  b.must({ type: "REVOKE", actorId: payer, targetId: payer });
  for (const id of v.slice(0, 2)) b.vote(id, "FAIL");
  const kept = b.task.owed === 50 && held(b, payer) === 0;
  const toId = b.join("Payer again");
  const alone = b.send({ type: "PAYOUT", actorId: HOUSE, toId }).ok && held(b, toId) === 0;
  b.send({ type: "PAYOUT", actorId: tie, toId });
  const twice = [HOUSE, tie].some((actorId) => b.send({ type: "PAYOUT", actorId, toId }).ok);
  report("a refund goes to a locked-out payer", kept && alone && !twice && held(b, toId) === 50);
}

/** All nine ways to write a key for one secret: in capitals, and as eight related keys. */
function forms(secret: string): string[] {
  const order8 = ed25519.Point.fromHex("c7176a703d4dd84fba3c0b760d10670f2a2053fa2c39ccc64ec7fd7792ac037a");
  let point = ed25519.Point.fromHex(publicKeyOf(secret));
  const related = Array.from({ length: 8 }, () => {
    const key = point.toHex();
    point = point.add(order8);
    return key;
  });
  return [...related, related[0]!.toUpperCase()];
}
/** Sign an entry with one secret so that it checks under any of those keys. */
function signAs(secret: string, publicKey: string, log: any[], kind: string, body: any) {
  const entry = { seq: log.length, prev: log.at(-1).hash, kind, actorId: engine.principalId(publicKey), at, body };
  const text = Buffer.from(JSON.stringify(["sig-v3", entry.seq, entry.prev, kind, entry.actorId, at, engine.stableBody(body)]));
  const seed = createHash("sha256").update(JSON.stringify(["openboard-ed25519-seed-v1", secret])).digest();
  const order = ed25519.Point.Fn.ORDER;
  const number = (...parts: Uint8Array[]) =>
    BigInt(`0x${createHash("sha512").update(Buffer.concat(parts)).digest().reverse().toString("hex")}`) % order;
  const { prefix, scalar } = ed25519.utils.getExtendedPublicKey(seed);
  const r = number(prefix, text);
  const head = ed25519.Point.BASE.multiply(r).toBytes();
  const s = (r + number(head, Buffer.from(publicKey, "hex"), text) * scalar) % order;
  const sig = Buffer.concat([head, Buffer.from(s.toString(16).padStart(64, "0"), "hex").reverse()]).toString("hex");
  return { ...entry, sig, hash: engine.entryHash({ ...entry, sig }) };
}
{
  const b = new Board();
  const old = [engine.genesisEntry(madeUp("house"), at)];
  const secret = madeUp("One person");
  let seats = 0;
  let before = 0;
  for (const [i, publicKey] of forms(secret).entries()) {
    const body = { id: engine.principalId(publicKey), name: `One person ${i}`, kind: "human", publicKey };
    if (b.slip(signAs(secret, publicKey, b.log, "REGISTER", body))) seats += 1;
    old.push(signAs(secret, publicKey, old, "REGISTER", body));
    if (engine.verifyChain(old).ok) before += 1;
  }
  // The first rules give it nine seats. If not, the attack itself is broken and proves nothing.
  report("one key takes two seats, by writing it in capitals", before === 9 && seats === 1);
}
const known = closed;
console.log(`known problems closed: ${known}`);

// What the review of the first version found.
const undecided = (b: Board, v: string[]) => v.forEach((id) => b.vote(id, "INCONCLUSIVE"));
const lock = (b: Board, ...ids: string[]) => ids.forEach((targetId) => b.must({ type: "REVOKE", actorId: HOUSE, targetId }));
const decideIt = (b: Board, tie: string, outcome: string) => b.send({ type: "DECIDE", actorId: tie, outcome, reason: WHY }).ok;
const agree = (b: Board, actorId: string, outcome: string) => b.send({ type: "AGREE", actorId, submission: b.task.submission, outcome }).ok;
{
  const { b, payer, worker, tie } = start("SUBMITTED");
  for (const actorId of [payer, worker]) b.send({ type: "ASK", actorId });
  report("one side and the tie-breaker end a task before anyone votes", !decideIt(b, tie, "REFUNDED") && !decideIt(b, tie, "PAID"));
  const early = b.send({ type: "TIME", actorId: payer }).ok;
  const called = b.send({ type: "TIME", actorId: HOUSE }).ok;
  report("the verifiers stay silent", !early && called && decideIt(b, tie, "PAID") && held(b, worker) === 50);
}
{
  const { b } = start("FUNDED");
  b.must({ type: "MINT", actorId: HOUSE, toId: HOUSE, amount: 50 });
  const { verifiers, tiebreakerId, authorId } = b.task;
  b.must({ type: "POST", actorId: authorId, title: "Another", pinnedInput: "abc", knownDefects: "none", bounty: 50 });
  report("the house pays for a task", !b.send({ type: "FUND", actorId: HOUSE, verifiers, tiebreakerId }).ok);
}
{
  const { b, payer } = start("FUNDED");
  lock(b, payer);
  b.send({ type: "CANCEL", actorId: HOUSE });
  report("the payer is locked out before anyone claims", b.task.owed === 50);
}
{
  const { b, payer, tie } = start("CLAIMED");
  lock(b, payer);
  b.send({ type: "RELEASE", actorId: tie });
  report("the payer is locked out and the worker is silent", b.task.owed === 50);
}
{
  const ends = (["worker", "payer", "both"] as const).map((who) => {
    const { b, payer, worker, v, tie } = start("SUBMITTED");
    undecided(b, v);
    const waits = !decideIt(b, tie, "REFUNDED");
    lock(b, ...(who === "both" ? [payer, worker] : [who === "payer" ? payer : worker]));
    return waits && decideIt(b, tie, "REFUNDED") && b.task.escrow === 0;
  });
  report("one side or both are locked out, and the verifiers reach no result", ends.every(Boolean));
}
{
  const { b, payer, worker, tie } = start("CLAIMED");
  b.send({ type: "ASK", actorId: payer });
  b.send({ type: "RELEASE", actorId: tie });
  report("a released worker claims again before the payer can cancel", !b.send({ type: "CLAIM", actorId: worker }).ok && held(b, payer) === 50);
}
{
  const { b, author, payer, worker, v, tie } = start("SUBMITTED");
  lock(b, worker);
  for (const id of v.slice(0, 2)) b.vote(id, "PASS");
  const part = [author, payer, tie, HOUSE, ...v].some((toId) => [HOUSE, tie].some((actorId) => b.send({ type: "PAYOUT", actorId, toId }).ok));
  report("owed credit goes to someone with a part in the task", b.task.owed === 50 && !part);
}
{
  const { b, payer } = start("FUNDED");
  report("the payer claims their own task", !b.send({ type: "CLAIM", actorId: payer }).ok);
}
{
  const { b, payer, worker } = start("CLAIMED");
  b.must({ type: "SUBMIT", actorId: worker, transcript: "log", manifestHash: createHash("sha256").update("abc\n").digest("hex") });
  const paid = [payer, worker].some((id) => agree(b, id, "PAID"));
  report("an agreement pays for work with the wrong digest", !paid && agree(b, payer, "REFUNDED") && agree(b, worker, "REFUNDED") && held(b, payer) === 50);
}
{
  const { b, payer, worker } = start("SUBMITTED");
  const back = agree(b, worker, "REFUNDED") && agree(b, worker, "NONE");
  agree(b, payer, "REFUNDED");
  const open = b.task.escrow === 50;
  lock(b, payer);
  agree(b, worker, "REFUNDED");
  report("an offer cannot be taken back, or outlives its maker's key", back && open && b.task.escrow === 50);
}
{
  const { b, payer } = start("SUBMITTED");
  const ask = (secret: string, replaces: string, change: object = {}) =>
    b.send({ type: "REGISTER", name: b.name(replaces), kind: "human", secret: madeUp(secret), replaces, ...change });
  const changed = ask("New one", payer, { kind: "agent" }).ok || ask("New one", payer, { name: "Stranger" }).ok;
  const pending = ask("New one", payer);
  report("a replacement key changes who someone is, or replaces an unconfirmed key", !changed && pending.ok && !ask("New two", pending.storeSecret.id).ok);
}
{
  // Asked for as a new seat, and as the tie-breaker's new key.
  const { b, tie } = start("SUBMITTED");
  const secret = b.vault[HOUSE]!;
  const again = [
    { name: "House again" },
    { name: b.name(tie), replaces: tie },
  ].map((who) => b.send({ type: "REGISTER", kind: "human", secret, ...who }).ok);
  report("the house key takes a second seat, and can sign for owed credit twice", !again.includes(true));
}
console.log(`review findings closed: ${closed - known}`);

/** Small seeded generator, so a failing game can be played again. */
function random(seed: number) {
  let x = seed + 1;
  return (n: number) => {
    x = (x + 0x6d2b79f5) | 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}

const ENDS = ["VERDICT", "CANCEL", "RELEASE", "DECIDE", "AGREE"];
const TYPES = ["ADMIT", "MINT", "POST", "FUND", "CLAIM", "SUBMIT", "VERDICT", "CANCEL", "RELEASE", "ASK", "TIME", "DECIDE", "AGREE", "PAYOUT", "REVOKE", "JOIN", "REPLACE"];
/** What moves a task on from each status. Most moves are drawn from here, so games get somewhere. */
const NEXT: Record<string, string[]> = {
  OPEN: ["FUND"],
  FUNDED: ["CLAIM", "CLAIM", "CLAIM", "CANCEL"],
  CLAIMED: ["SUBMIT", "SUBMIT", "SUBMIT", "SUBMIT", "ASK", "RELEASE", "CANCEL"],
  SUBMITTED: ["VERDICT", "VERDICT", "VERDICT", "ASK", "TIME", "DECIDE", "AGREE", "AGREE"],
  SPLIT: ["VERDICT", "ASK", "TIME", "DECIDE", "AGREE"],
  PAID: ["PAYOUT", "POST"],
  REFUNDED: ["PAYOUT", "POST"],
};
const count = { accepted: 0, refused: 0, settled: 0, freed: 0, stuck: 0, violations: 0 };
const seen: Record<string, number> = {};

for (let game = FIRST; game < FIRST + GAMES; game++) {
  const pick = random(game);
  const any = <T,>(list: T[]): T => list[pick(list.length)]!;
  const b = new Board();
  /** The person behind each key, kept here and not taken from the engine. */
  const person = new Map<string, number>([[HOUSE, -1]]);
  const asks = new Map<string, string>();
  for (let i = 0; i < 8; i++) person.set(b.join(`Person ${i}`), i);
  const everyone = () => [...person.keys()];
  for (const targetId of everyone().slice(1)) if (pick(4)) b.must({ type: "ADMIT", actorId: HOUSE, targetId });
  // The house gets credit too, so that it can try to pay for a task.
  for (const toId of everyone().slice(0, 4)) b.must({ type: "MINT", actorId: HOUSE, toId, amount: 60 });
  let minted = 240;
  const ended = new Map<string, string>();
  const bad = (what: string) => {
    count.violations += 1;
    console.log(`VIOLATION game ${game} entry ${b.log.length - 1}: ${what}`);
  };

  for (let move = 0; move < MOVES; move++) {
    const before = b.state;
    const open = before.tasks.filter((t: any) => t.escrow + t.owed > 0 || t.status === "OPEN");
    const task = open.length && pick(5) ? any(open as any[]) : before.tasks.length ? any(before.tasks as any[]) : undefined;
    const alive = (id: string) => before.principals.some((p: any) => p.id === id && !p.revoked);
    const waiting = [...asks].filter(([id, old]) => alive(old) && before.principals.find((p: any) => p.id === id)?.replaces);
    const type = waiting.length && pick(3) === 0 ? "REPLACE"
      : pick(8) === 0 ? any(["JOIN", "REVOKE"])
      : pick(5) === 0 ? any(TYPES)
      : task ? any(NEXT[task.status]!) : "POST";
    // Half the time, the seat that the move is meant for. Otherwise anyone.
    const meant: Record<string, unknown[]> = {
      ADMIT: [HOUSE], MINT: [HOUSE], REVOKE: [HOUSE], FUND: everyone().slice(0, 4),
      SUBMIT: [task?.claimerId], VERDICT: task?.verifiers, CANCEL: [task?.funderId, HOUSE], TIME: [HOUSE],
      RELEASE: [task?.claimerId, task?.tiebreakerId], ASK: [task?.funderId, task?.claimerId],
      DECIDE: [task?.tiebreakerId], AGREE: [task?.funderId, task?.claimerId], PAYOUT: [HOUSE, task?.tiebreakerId],
    };
    const swap = type === "REPLACE" && waiting.length && pick(5) ? any(waiting) : undefined;
    const actorId = (swap?.[1] ?? ((pick(4) && meant[type]?.length ? any(meant[type]!) : null) ?? any(everyone()))) as string;
    const party = type === "REVOKE" && pick(2) ? any([task?.funderId, task?.claimerId]) : null;
    const targetId = swap?.[0] ?? party ?? any(everyone());
    const toId = (pick(3) && (task?.payout.house ?? task?.payout.tiebreaker)) || any(everyone());
    // Most panels are ones the rules allow. The rest name anyone.
    const lax = pick(4) === 0;
    const fit = before.principals.filter((p: any) => p.admitted && !p.revoked && (lax || (p.id !== actorId && p.id !== task?.authorId))).map((p: any) => p.id);
    const panel = pick(6) && fit.length > 2
      ? fit.map((id: string) => [pick(1000), id]).sort((x: any, y: any) => x[0] - y[0]).map((x: any) => x[1])
      : Array.from({ length: 4 }, () => any(everyone()));
    const wide = 2 + pick(2);
    if (type === "REVOKE" && pick(2)) continue;
    let owner: string | null = null;
    const r = type === "JOIN"
      ? (() => {
          const replaces = pick(4) ? actorId : undefined;
          const name = replaces && pick(5) ? b.name(replaces) : `Key ${move}`;
          // Sometimes the key is one that somebody here already uses, the house included.
          owner = pick(3) === 0 ? any(everyone()) : null;
          const secret = owner ? b.vault[owner] : madeUp(`Key ${move}`);
          return b.send({ type: "REGISTER", name, kind: "human", secret, replaces });
        })()
      : b.send({
          type, actorId, targetId, toId, taskId: task?.id, amount: 10,
          title: "A task", pinnedInput: "abc", knownDefects: "none", bounty: 20,
          verifiers: panel.slice(1, 1 + wide), tiebreakerId: panel[0],
          transcript: "log", manifestHash: pick(5) ? task?.committedDigest : "0".repeat(64),
          vote: any(["PASS", "FAIL", "INCONCLUSIVE"]), reason: WHY,
          outcome: type === "AGREE" && pick(6) === 0 ? "NONE" : any(["PAID", "REFUNDED"]), submission: pick(5) ? (task?.submission ?? "") : "other",
        });
    if (!r.ok) { count.refused += 1; continue; }
    count.accepted += 1;
    seen[type] = (seen[type] ?? 0) + 1;
    const entry = b.log.at(-1)!;
    const body = entry.body as Record<string, any>;
    if (type === "MINT") minted += 10;
    if (type === "JOIN") {
      if (body.replaces) asks.set(body.id, body.replaces);
      person.set(body.id, owner ? person.get(owner)! : 100 + move);
    }
    if (type === "REPLACE") {
      if (asks.get(targetId) !== actorId) bad("a key was replaced by one that never asked");
      person.set(targetId, person.get(actorId)!);
    }

    const { balances, tasks, principals } = b.state;
    const total = Object.values(balances as Record<string, number>).reduce((a, n) => a + n, 0) + tasks.reduce((a: number, t: any) => a + t.escrow + t.owed, 0);
    if (total !== minted) bad(`credit is ${total}, but ${minted} was granted`);
    if (new Set(principals.map((p: any) => p.publicKey)).size !== principals.length) bad("one key holds two seats");
    if (Object.values(balances as Record<string, number>).some((n) => n < 0)) bad("a balance is below zero");
    if (type !== "JOIN" && before.principals.find((p: any) => p.id === actorId).revoked) bad("a locked-out key acted");
    if (type === "RELEASE") {
      const t = before.tasks.find((x: any) => x.id === body.taskId);
      if (actorId !== t.claimerId && tasks.find((x: any) => x.id === t.id).settlementSeq === null) bad("the tie-breaker ended a claim without a refund");
    }
    if (type === "PAYOUT" && body.amount !== undefined) {
      const signers = b.log.filter((e: any) => e.kind === "PAYOUT" && e.body.taskId === body.taskId).map((e: any) => person.get(e.actorId));
      if (!signers.includes(-1) || new Set(signers).size < 2) bad("credit that was owed went out on one signature");
      const t = tasks.find((x: any) => x.id === body.taskId);
      const part = [t.authorId, t.funderId, t.claimerId, t.tiebreakerId, ...t.verifiers].filter(Boolean).map((id: string) => person.get(id));
      if ([-1, ...part].includes(person.get(body.toId)!)) bad("owed credit went to someone with a part in the task");
    }
    for (const t of tasks) {
      const who = (id: string | null) => (id === null ? null : person.get(id));
      const judges = [...t.verifiers, t.tiebreakerId].filter(Boolean).map(who);
      if (new Set(judges).size !== judges.length) bad("one person is named twice");
      if (judges.some((p) => p === -1 || [t.authorId, t.funderId, t.claimerId].map(who).includes(p))) bad("a judge has a stake in the task");
      const voters = t.verdicts.map((v: any) => who(v.verifierId));
      if (new Set(voters).size !== voters.length) bad("one person voted twice");
      if (voters.some((p: number) => !t.verifiers.map(who).includes(p))) bad("someone who was not named voted");
      if (ended.has(t.id) && ended.get(t.id) !== `${t.status} ${t.settlementSeq}`) bad("a settled task changed");
      const shut = (id: string | null) => id !== null && principals.find((p: any) => p.id === id).revoked;
      if (t.settlementSeq === null) {
        if ((t.offers.payer && shut(t.funderId)) || (t.offers.worker && shut(t.claimerId))) bad("a locked-out person's offer is still open");
        if ([t.offers.payer, t.offers.worker].includes("PAID") && t.manifestHash !== t.committedDigest) bad("someone could sign to pay for work with the wrong digest");
      }
      if (t.settlementSeq === null || ended.has(t.id)) continue;
      ended.set(t.id, `${t.status} ${t.settlementSeq}`);
      count.settled += 1;
      const votes = (vote: string) => t.verdicts.filter((v: any) => v.vote === vote).length;
      const agreed = t.offers.payer === t.status && t.offers.worker === t.status;
      const was = before.tasks.find((x: any) => x.id === t.id);
      const gone = (id: string | null) => id !== null && !alive(id);
      const called = was.asked || gone(was.funderId) || gone(was.claimerId);
      const left = was.verifiers.filter((id: string) => alive(id) && !was.verdicts.some((v: any) => v.verifierId === id)).length;
      const most = Math.max(...["PASS", "FAIL"].map((vote) => was.verdicts.filter((v: any) => v.vote === vote).length));
      const timed = b.log.some((e: any) => e.kind === "TIME" && e.body.taskId === t.id);
      if (who(t.funderId) === -1) bad("the house paid for a task");
      if (t.claimerId && who(t.claimerId) === who(t.funderId)) bad("the payer worked on their own task");
      if (t.status === "PAID" && t.manifestHash !== t.committedDigest) bad("work with the wrong digest was paid");
      const fair =
        type === "VERDICT" ? votes(t.status === "PAID" ? "PASS" : "FAIL") === 2
        : type === "DECIDE" ? actorId === t.tiebreakerId && called && (timed || left + most < 2)
        : type === "RELEASE" ? actorId === t.tiebreakerId && called && was.status === "CLAIMED" && t.status === "REFUNDED"
        : type === "CANCEL" ? (actorId === t.funderId || (actorId === HOUSE && gone(t.funderId))) && t.status === "REFUNDED" && t.claimerId === null
        : type === "AGREE" && agreed;
      if (!ENDS.includes(type) || !fair) bad(`${type} settled a task without the right to`);
      const due = t.status === "PAID" ? t.claimerId : t.funderId;
      const out = principals.find((p: any) => p.id === due).revoked;
      const gained = (balances[due] ?? 0) - (before.balances[due] ?? 0);
      if (out ? t.owed !== t.bounty || gained !== 0 : t.owed !== 0 || gained !== t.bounty) bad("the wrong person was credited");
    }
  }

  const chain = engine.verifyChain(b.log);
  if (!chain.ok) bad(`the log does not replay: ${chain.reason}`);
  // Nothing may be trapped while the tie-breaker and the house can still act, whoever else is gone.
  for (const { id } of b.state.tasks) {
    const now = () => b.state.tasks.find((t: any) => t.id === id);
    if (now().escrow + now().owed === 0) continue;
    const can = (key: string) => !b.state.principals.find((p: any) => p.id === key).revoked;
    const { funderId, tiebreakerId } = now();
    if (!can(tiebreakerId)) { count.stuck += 1; continue; }
    const rescue = (type: string, actorId: string, more = {}) => b.send({ type, actorId, taskId: id, ...more });
    if (can(funderId) && !now().asked) rescue("ASK", funderId);
    rescue("CANCEL", can(funderId) ? funderId : HOUSE);
    rescue("RELEASE", tiebreakerId);
    rescue("TIME", HOUSE);
    rescue("DECIDE", tiebreakerId, { outcome: "REFUNDED", reason: WHY });
    if (now().owed > 0) {
      const toId = b.join(`Back for ${id}`);
      for (const actorId of [HOUSE, tiebreakerId]) rescue("PAYOUT", actorId, { toId });
    }
    if (now().escrow + now().owed === 0) count.freed += 1;
    else bad("credit is trapped though the tie-breaker and the house can act");
  }
  if (!engine.verifyChain(b.log).ok) bad("the log does not replay after the rescue");
}
console.log(`random games: ${GAMES}`);
console.log(`moves accepted: ${count.accepted}, refused: ${count.refused}`);
console.log(`accepted by kind: ${Object.entries(seen).sort().map(([k, n]) => `${k} ${n}`).join(", ")}`);
console.log(`tasks settled: ${count.settled}`);
console.log(`unfinished tasks freed: ${count.freed}, not tried because the tie-breaker is locked out: ${count.stuck}`);
console.log(`violations: ${count.violations}`);

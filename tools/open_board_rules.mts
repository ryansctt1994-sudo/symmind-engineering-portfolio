/**
 * Do the proposed OPEN BOARD rules close the settlement problems?
 *
 *     node open_board_rules.mts PATH_TO/src/lib/board/engine.ts [GAMES] [FIRST]
 *
 * First the six known problems, played again under the new rules. Then random
 * games, where every seat tries legal and illegal moves and every accepted move
 * is checked from outside the engine. SETTLEMENT.md in the patch has the rules.
 */
import { pathToFileURL } from "node:url";
const engine = await import(pathToFileURL(process.argv[2]!).href);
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
  join(name: string, replaces?: string): string {
    return this.must({ type: "REGISTER", name, kind: "human", secret: madeUp(name), replaces }).storeSecret.id;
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
  return { b, payer: payer!, worker: worker!, v: [v1!, v2!, v3!], tie: tie! };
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
  for (const [type, actorId] of [["ASK", payer], ["RELEASE", tie], ["CANCEL", payer]]) b.send({ type, actorId });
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
console.log(`known problems closed: ${closed}`);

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

const ENDS = ["VERDICT", "CANCEL", "DECIDE", "AGREE"];
const TYPES = ["ADMIT", "MINT", "POST", "FUND", "CLAIM", "SUBMIT", "VERDICT", "CANCEL", "RELEASE", "ASK", "DECIDE", "AGREE", "PAYOUT", "REVOKE", "JOIN", "REPLACE"];
/** What moves a task on from each status. Most moves are drawn from here, so games get somewhere. */
const NEXT: Record<string, string[]> = {
  OPEN: ["FUND"],
  FUNDED: ["CLAIM", "CLAIM", "CLAIM", "CANCEL"],
  CLAIMED: ["SUBMIT", "SUBMIT", "SUBMIT", "ASK", "RELEASE"],
  SUBMITTED: ["VERDICT", "VERDICT", "VERDICT", "ASK", "DECIDE", "AGREE", "AGREE"],
  SPLIT: ["VERDICT", "ASK", "DECIDE", "AGREE"],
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
  for (const toId of everyone().slice(1, 4)) b.must({ type: "MINT", actorId: HOUSE, toId, amount: 60 });
  let minted = 180;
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
      ADMIT: [HOUSE], MINT: [HOUSE], REVOKE: [HOUSE], FUND: everyone().slice(1, 4),
      SUBMIT: [task?.claimerId], VERDICT: task?.verifiers, CANCEL: [task?.funderId],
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
    const r = type === "JOIN"
      ? b.send({ type: "REGISTER", name: `Key ${move}`, kind: "human", secret: madeUp(`Key ${move}`), replaces: pick(4) ? actorId : undefined })
      : b.send({
          type, actorId, targetId, toId, taskId: task?.id, amount: 10,
          title: "A task", pinnedInput: "abc", knownDefects: "none", bounty: 20,
          verifiers: panel.slice(1, 1 + wide), tiebreakerId: panel[0],
          transcript: "log", manifestHash: pick(5) ? task?.committedDigest : "0".repeat(64),
          vote: any(["PASS", "FAIL", "INCONCLUSIVE"]), reason: WHY,
          outcome: any(["PAID", "REFUNDED"]), submission: pick(5) ? (task?.submission ?? "") : "other",
        });
    if (!r.ok) { count.refused += 1; continue; }
    count.accepted += 1;
    seen[type] = (seen[type] ?? 0) + 1;
    const entry = b.log.at(-1)!;
    const body = entry.body as Record<string, any>;
    if (type === "MINT") minted += 10;
    if (type === "JOIN") {
      if (body.replaces) asks.set(body.id, body.replaces);
      person.set(body.id, 100 + move);
    }
    if (type === "REPLACE") {
      if (asks.get(targetId) !== actorId) bad("a key was replaced by one that never asked");
      person.set(targetId, person.get(actorId)!);
    }

    const { balances, tasks, principals } = b.state;
    const total = Object.values(balances as Record<string, number>).reduce((a, n) => a + n, 0) + tasks.reduce((a: number, t: any) => a + t.escrow + t.owed, 0);
    if (total !== minted) bad(`credit is ${total}, but ${minted} was granted`);
    if (Object.values(balances as Record<string, number>).some((n) => n < 0)) bad("a balance is below zero");
    if (type !== "JOIN" && before.principals.find((p: any) => p.id === actorId).revoked) bad("a locked-out key acted");
    if (type === "PAYOUT" && body.amount !== undefined) {
      const signers = b.log.filter((e: any) => e.kind === "PAYOUT" && e.body.taskId === body.taskId).map((e: any) => person.get(e.actorId));
      if (!signers.includes(-1) || new Set(signers).size < 2) bad("credit that was owed went out on one signature");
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
      if (t.settlementSeq === null || ended.has(t.id)) continue;
      ended.set(t.id, `${t.status} ${t.settlementSeq}`);
      count.settled += 1;
      const votes = (vote: string) => t.verdicts.filter((v: any) => v.vote === vote).length;
      const agreed = t.offers.payer === t.status && t.offers.worker === t.status;
      const fair =
        type === "VERDICT" ? votes(t.status === "PAID" ? "PASS" : "FAIL") === 2
        : type === "DECIDE" ? actorId === t.tiebreakerId && before.tasks.find((x: any) => x.id === t.id).asked
        : type === "CANCEL" ? actorId === t.funderId && t.status === "REFUNDED" && t.claimerId === null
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
  // Nothing may be trapped while the payer and the tie-breaker can still act.
  for (const { id } of b.state.tasks) {
    const now = () => b.state.tasks.find((t: any) => t.id === id);
    if (now().escrow === 0) continue;
    const can = (key: string) => !b.state.principals.find((p: any) => p.id === key).revoked;
    const { funderId, tiebreakerId } = now();
    if (!can(funderId) || !can(tiebreakerId)) { count.stuck += 1; continue; }
    if (now().status !== "FUNDED" && !now().asked) b.send({ type: "ASK", actorId: funderId, taskId: id });
    if (now().status === "CLAIMED") b.send({ type: "RELEASE", actorId: tiebreakerId, taskId: id });
    b.send(now().status === "FUNDED"
      ? { type: "CANCEL", actorId: funderId, taskId: id }
      : { type: "DECIDE", actorId: tiebreakerId, taskId: id, outcome: "REFUNDED", reason: WHY });
    if (now().escrow === 0) count.freed += 1;
    else bad("credit is trapped though the payer and the tie-breaker can act");
  }
}
console.log(`random games: ${GAMES}`);
console.log(`moves accepted: ${count.accepted}, refused: ${count.refused}`);
console.log(`accepted by kind: ${Object.entries(seen).sort().map(([k, n]) => `${k} ${n}`).join(", ")}`);
console.log(`tasks settled: ${count.settled}`);
console.log(`unfinished tasks freed: ${count.freed}, not tried because the payer or tie-breaker is locked out: ${count.stuck}`);
console.log(`violations: ${count.violations}`);

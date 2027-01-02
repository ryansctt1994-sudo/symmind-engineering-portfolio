/**
 * What can the OPEN BOARD settlement rules not prevent?
 *
 *     node open_board_settlement.mts PATH_TO/src/lib/board/engine.ts
 *
 * Plays each case through the board's own engine. CONFIRMED means the problem
 * is there. The control must be refused, or the cases mean nothing.
 */
import { pathToFileURL } from "node:url";
const source = pathToFileURL(process.argv[2]!);
const engine = await import(source.href);
const { publicKeyOf } = await import(new URL("sign.ts", source).href);
const at = "2027-01-02T00:00:00.000Z";
/** Keys here are made up and public. */
const madeUp = (name: string) => `${name} `.repeat(8);

class Board {
  vault: Record<string, string> = { [engine.HOUSE_ID]: madeUp("house") };
  log = [engine.genesisEntry(this.vault[engine.HOUSE_ID], at)];
  get state() { return engine.fold(this.log); }
  get task() { return this.state.tasks[0]; }
  send(cmd: object) {
    const r = engine.apply(this.log, { ...cmd, at }, this.vault);
    this.log = r.log;
    if (r.storeSecret) this.vault[r.storeSecret.id] = r.storeSecret.secret;
    return r;
  }
  must(cmd: object) {
    const r = this.send(cmd);
    if (!r.ok) throw new Error(`setup refused: ${JSON.stringify(cmd)}: ${r.reason}`);
    return r;
  }
  join(name: string): string {
    return this.must({ type: "REGISTER", name, kind: "human", secret: madeUp(name) }).storeSecret.id;
  }
  vote(actorId: string, vote: string) {
    return this.send({ type: "VERDICT", actorId, taskId: this.task.id, vote, reason: "a written reason for this vote" });
  }
}

/** A board with one funded task, taken as far as asked. */
function start(upTo: "FUNDED" | "CLAIMED" | "SUBMITTED") {
  const b = new Board();
  const [author, payer, worker] = ["Author", "Payer", "Worker"].map((n) => b.join(n));
  b.must({ type: "MINT", actorId: engine.HOUSE_ID, toId: payer, amount: 50 });
  b.must({ type: "POST", actorId: author, title: "A task", pinnedInput: "abc", knownDefects: "none", bounty: 50 });
  const taskId = b.task.id;
  b.must({ type: "FUND", actorId: payer, taskId });
  if (upTo !== "FUNDED") b.must({ type: "CLAIM", actorId: worker, taskId });
  if (upTo === "SUBMITTED") {
    b.must({ type: "SUBMIT", actorId: worker, taskId, transcript: "log", manifestHash: b.task.committedDigest });
  }
  return { b, author: author!, payer: payer!, worker: worker!, taskId };
}

/** Everything the payer and the house can try. True if the payer's credit came back. */
function recovered(b: Board, payer: string, others: string[]): boolean {
  const taskId = b.task.id;
  for (const targetId of others) b.send({ type: "REVOKE", actorId: engine.HOUSE_ID, targetId });
  for (const actorId of [payer, engine.HOUSE_ID]) {
    b.send({ type: "FUND", actorId, taskId });
    b.send({ type: "SUBMIT", actorId, taskId, transcript: "x", manifestHash: b.task.committedDigest });
    for (const vote of ["PASS", "FAIL", "INCONCLUSIVE"]) b.vote(actorId, vote);
  }
  return b.task.escrow === 0;
}

let confirmed = 0;
function report(name: string, problem: boolean) {
  if (problem) confirmed += 1;
  console.log(`${problem ? "CONFIRMED" : "NOT FOUND"}: ${name}`);
}

{
  const { b } = start("SUBMITTED");
  const v = b.join("Verifier");
  b.vote(v, "PASS");
  const second = b.vote(v, "PASS");
  console.log(`CONTROL ${!second.ok && b.task.status === "SUBMITTED" ? "HOLDS" : "BROKEN"}: one key cannot vote twice`);
}
{
  const { b } = start("SUBMITTED");
  const v = b.join("Verifier");
  b.vote(v, "PASS");
  b.must({ type: "REVOKE", actorId: v, targetId: v });
  b.vote(b.join("Verifier again"), "PASS");
  report("one person votes, replaces the key and votes again; both votes count", b.task.status === "PAID");
}
{
  const { b, worker } = start("SUBMITTED");
  for (const n of ["Helper one", "Helper two"]) b.vote(b.join(n), "PASS");
  report("a worker with two extra keys approves their own work and is paid", b.state.balances[worker] === 50);
}
{
  const { b, payer } = start("FUNDED");
  report("nobody claims the task; payer and house cannot free the escrow", !recovered(b, payer, []));
}
{
  const { b, payer, worker } = start("CLAIMED");
  report("the worker goes silent; payer and house cannot free the escrow", !recovered(b, payer, [worker]));
}
{
  const { b, payer, worker } = start("SUBMITTED");
  for (let i = 0; i < 10; i++) b.vote(b.join(`Verifier ${i}`), "INCONCLUSIVE");
  report("ten verifiers say inconclusive; the escrow stays locked", b.task.verdicts.length === 10 && !recovered(b, payer, [worker]));
}
{
  const { b, payer } = start("SUBMITTED");
  const [v, w] = [b.join("Verifier one"), b.join("Verifier two")];
  b.must({ type: "REVOKE", actorId: payer, targetId: payer });
  b.vote(v, "FAIL");
  b.vote(w, "FAIL");
  const stuck = b.task.status === "REFUNDED" && b.state.balances[payer] === 50;
  report("a refund goes to a payer whose key is revoked, and cannot be used", stuck && b.send({ type: "FUND", actorId: payer, taskId: b.task.id }).reason === "revoked key is locked out");
}
{
  const { b, worker } = start("SUBMITTED");
  const v = b.join("Verifier");
  b.vote(v, "PASS");
  // The same key written in capitals. The board's own pages never write this, so it is signed by hand.
  const secret = madeUp("Verifier");
  const publicKey = publicKeyOf(secret).toUpperCase();
  const id = engine.principalId(publicKey);
  const vote = { taskId: b.task.id, verifierId: id, vote: "PASS", pass: 2, fail: 0, inconclusive: 0, settlement: "PAID", amount: 50, toId: worker };
  for (const [kind, body] of [["REGISTER", { id, name: "Same verifier", kind: "human", publicKey }], ["VERDICT", vote]] as const) {
    b.log = [...b.log, engine.seal(b.log, kind, id, body, secret, at)];
  }
  report("one key takes two seats, by writing it in capitals, and both votes count", b.state.chain.ok && b.state.balances[worker] === 50);
}
console.log(`problems confirmed: ${confirmed}`);

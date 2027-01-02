// Plays OPEN BOARD's pages in a real browser, each person on a device of their own.
// Run it in a copy of the source, after `npm ci` and `npm run build`:
//   node open_board_pages.mjs [SCREENSHOT_FOLDER]
// Set CHROMIUM_PATH if it does not find your browser.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";

const JOURNEYS = [
  [["live board", "live-board-e2e"], ["second rules", "live-settlement-e2e"]],
  [["demo", "open-board-e2e"]],
];

function findBrowser() {
  const given = process.env.CHROMIUM_PATH;
  if (given) return given;
  const fixed = "/opt/pw-browsers/chromium";
  if (existsSync(fixed)) return fixed;
  for (const name of ["google-chrome", "chromium", "chromium-browser"]) {
    const found = spawnSync("which", [name], { encoding: "utf8" }).stdout.trim();
    if (found) return found;
  }
  throw new Error("no Chrome or Chromium found; set CHROMIUM_PATH");
}

const freePort = () =>
  new Promise((done) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => done(port));
    });
  });

const browser = findBrowser();
const port = await freePort();
const url = `http://127.0.0.1:${port}`;
const shots = resolve(process.argv[2] ?? mkdtempSync(join(tmpdir(), "open-board-shots-")));
mkdirSync(shots, { recursive: true });
const env = {
  ...process.env,
  CHROMIUM_PATH: browser,
  PATH: `${resolve("node_modules/.bin")}${delimiter}${process.env.PATH}`,
};

const server = spawn(
  process.execPath,
  ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", port, "--strictPort"],
  { env, stdio: "ignore" },
);

async function ready() {
  for (let i = 0; i < 120; i += 1) {
    if (server.exitCode !== null) break;
    if (await fetch(`${url}/live`).then((r) => r.ok, () => false)) return;
    await new Promise((done) => setTimeout(done, 250));
  }
  throw new Error("the built app did not start");
}

const play = (name, script) =>
  new Promise((done) => {
    const args = ["--no-warnings", `scripts/${script}.mjs`, url, shots];
    const child = spawn(process.execPath, args, { env });
    let text = "";
    for (const stream of [child.stdout, child.stderr]) stream.on("data", (part) => (text += part));
    child.on("close", (code) => done({ name, code, text }));
  });

let failed = 0;
try {
  await ready();
  for (const together of JOURNEYS) {
    for (const { name, code, text } of await Promise.all(together.map((item) => play(...item)))) {
      const passed = text.match(/^PASS /gm)?.length ?? 0;
      const broken = text.match(/^FAIL /gm)?.length ?? 0;
      // A journey that stops early has to count as a failure, even if nothing says FAIL.
      failed += broken || (code === 0 ? 0 : 1);
      console.log(`== ${name}\n${text.trim()}\n${name} checks passed: ${passed}`);
    }
  }
} finally {
  server.kill();
}
console.log(`browser checks failed: ${failed}`);
process.exit(failed ? 1 : 0);

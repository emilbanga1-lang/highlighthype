/* Round 431 tests — auto-crowning Hype of the Month
   (2027-01-01, Emil).
   Until R431, crowning was a manual owner tap (POST
   /api/contest/winner) and December 2026 sat uncrowned past
   its close. R431:
   - applyContestCrown431(id, period) is the ONE crowning
     core — the winner row, the monthly crown move, and the
     same R339/R414 winner notifications. The owner endpoint
     calls it; so does the auto-crown check. No new tables.
   - maybeAutoCrown431 runs 20s after boot and every 15
     minutes. It takes every CLOSED period (before the
     current ET month) with entries but no recorded winner,
     oldest first, and crowns it ONLY when all safeguards
     hold: the standings leader (the /api/contest counting)
     is R182-eligible (not retired, athlete not sitting
     out), has at least one vote, and leads STRICTLY (a tie
     at the top holds). A failed safeguard logs one
     [autocrown] HOLD line per boot and crowns nothing —
     the period stays open for the owner's manual tap.
   Blocks:
   - (A) Statics: the shared core, the check, the log tag,
     the boot/interval wiring, the endpoint refactor, and
     the 431 pins/tag.
   - (B) Boot on the pinned fixture: the December 2026
     catch-up — 2026-12 crowns play 81 (70 votes, clear of
     play 88's 17), November's winner is untouched, the
     current month stays uncrowned.
   - (C) Tie at the top (play 88 lifted to 70): HOLD with
     the tie reason, nothing crowned.
   - (D) Sit-out leader (play 81's athlete set to November's
     winning athlete): HOLD with the sitout reason.
   - (E) Already crowned (a 2026-12 winner pre-recorded):
     the check skips the period — the recorded winner
     stands, no [autocrown] crown line.
   Run from the tree root: node tests/test-r431.js */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = path.join(ROOT, "tests", "fixtures", "r425-pre-merge-2026-12-26.db");
const PORT = 9432;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r431-owner-token";

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(method, p) {
  return new Promise((resolve, reject) => {
    const r = http.request(BASE + p, { method }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, text: Buffer.concat(chunks).toString("utf8") }));
    });
    r.on("error", reject);
    r.end();
  });
}
const getContest = async (period) => JSON.parse((await req("GET", `/api/contest?period=${period}`)).text);

const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

/* ---------- (A) statics ---------- */
console.log("— (A) statics —");
{
  ok(serverJs.includes("function applyContestCrown431(id, period)"), "A: the shared crowning core ships");
  ok(serverJs.includes("function maybeAutoCrown431()"), "A: the auto-crown check ships");
  ok(serverJs.includes("[autocrown] crowned") && serverJs.includes("[autocrown] HOLD"), "A: crowns and holds carry the [autocrown] log tag");
  ok(serverJs.includes("setTimeout(() => { maybeAutoCrown431(); }, 20000); setInterval(() => { maybeAutoCrown431(); }, 15 * 60 * 1000);"), "A: boot pass (20s) + 15-minute interval wiring");
  const handler = serverJs.slice(serverJs.indexOf('"/api/contest/winner"'), serverJs.indexOf('"/api/nudge/unsubscribe"'));
  ok(handler.includes("applyContestCrown431(id, period)"), "A: the owner endpoint crowns through the shared core");
  ok(!handler.includes("INSERT INTO contest_winners"), "A: the owner endpoint no longer carries its own winner insert (no second crowning path)");
  const core = serverJs.slice(serverJs.indexOf("function applyContestCrown431"), serverJs.indexOf("const autocrownHolds431"));
  ok(core.includes('INSERT INTO contest_winners(period,highlight_id)') && core.includes("awardCrown105(id, \"monthly\", period)") && core.includes("notifySetText339") && core.includes("notifyPushWinner414"), "A: the core is the manual path exactly (winner row + crown move + R339 text + R414 push)");
  ok(serverJs.includes("contestBlock182(lead.row, period)"), "A: eligibility is the R182 block check, not a re-implementation");
  ok(indexHtml.includes("Build 431") && indexHtml.includes('src="app.js?v=431"'), "A: Build tag 431; app pin v=431");
  ok(swJs.includes('const HH_SW_VERSION = "r431-v431";'), "A: HH_SW_VERSION rides at r431-v431");
}

/* ---------- boot harness (the r430 shape) ---------- */
const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
fs.mkdirSync(tmpBase, { recursive: true });
async function boot(mutate) {
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r431-"));
  fs.mkdirSync(path.join(tmpRoot, "uploads"), { recursive: true });
  fs.mkdirSync(path.join(tmpRoot, "hype-frames"), { recursive: true });
  const dbPath = path.join(tmpRoot, "highlighthype.db");
  fs.copyFileSync(FIXTURE, dbPath);
  if (mutate) { const m = new DatabaseSync(dbPath); mutate(m); m.close(); }
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r431@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
  let up = false;
  for (let i = 0; i < 90 && !up; i++) { try { const r = await req("GET", "/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
  if (!up) { srv.kill("SIGKILL"); throw new Error("server did not come up:\n" + log.slice(-2000)); }
  return { srv, getLog: () => log };
}
async function stop(srv) { try { srv.kill("SIGTERM"); } catch {} await sleep(300); try { srv.kill("SIGKILL"); } catch {} }
async function waitFor(fn, timeoutMs, label) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) { if (await fn()) return true; await sleep(2000); }
  console.log("  (timed out waiting for:", label + ")");
  return false;
}

/* ---------- (B) December catch-up / clear leader ---------- */
console.log("— (B) December 2026 catch-up —");
ok(fs.existsSync(FIXTURE), "fixture: the pinned 2026-12-26 snapshot exists");
{
  const { srv, getLog } = await boot(null);
  try {
    const crowned = await waitFor(async () => (await getContest("2026-12")).winnerId === 81, 150000, "2026-12 winnerId 81");
    ok(crowned, "B: December 2026 auto-crowns its clear leader, play 81");
    const dec = await getContest("2026-12");
    const e81 = dec.entries.find((e) => e.id === 81);
    ok(!!e81 && e81.isWinner === true && e81.voteCount === 70, "B: play 81 stands as winner with its 70 votes");
    ok(!!e81 && (e81.crowns || []).some((c) => c.kind === "monthly" && c.ref === "2026-12"), "B: play 81 carries the monthly crown for 2026-12 (Hall of Fame record)");
    ok(getLog().includes("[autocrown] crowned 2026-12 -> play 81"), "B: the crowning is logged as an auto-crown");
    const nov = await getContest("2026-11");
    ok(nov.winnerId === 75, "B: November's recorded winner (play 75) is untouched");
    const cur = JSON.parse((await req("GET", "/api/contest")).text);
    ok(cur.winnerId === null && cur.period !== "2026-12", "B: the current (open) month is never a crowning candidate");
  } finally { await stop(srv); }
}

/* ---------- (C) tie at the top ---------- */
console.log("— (C) tie at the top holds —");
{
  const { srv, getLog } = await boot((m) => {
    const ins = m.prepare("INSERT INTO votes(highlight_id, voter_token, created_at, period) VALUES(88, ?, '2026-12-20 12:00:00', '2026-12')");
    for (let i = 0; i < 53; i++) ins.run("r431tie-" + i); // play 88: 17 + 53 = 70, level with play 81
  });
  try {
    const held = await waitFor(async () => getLog().includes("[autocrown] HOLD 2026-12"), 150000, "tie HOLD log line");
    ok(held, "C: the tie produces an [autocrown] HOLD line");
    ok(getLog().includes("tie at the top"), "C: the hold reason is the tie");
    const dec = await getContest("2026-12");
    ok(dec.winnerId === null, "C: nothing is crowned on a tie (no fall-through to a runner-up)");
  } finally { await stop(srv); }
}

/* ---------- (D) sit-out leader ---------- */
console.log("— (D) sit-out leader holds —");
{
  const { srv, getLog } = await boot((m) => {
    // Play 81's athlete becomes November's winning athlete
    // (play 75's bf76409cc549a0b2): the December leader is
    // now in its sit-out month under the R182 rules.
    m.prepare("UPDATE highlights SET athlete_id='bf76409cc549a0b2' WHERE id=81").run();
  });
  try {
    const held = await waitFor(async () => getLog().includes("[autocrown] HOLD 2026-12"), 150000, "sitout HOLD log line");
    ok(held, "D: the sit-out leader produces an [autocrown] HOLD line");
    ok(getLog().includes("(sitout)"), "D: the hold reason is the R182 sit-out");
    const dec = await getContest("2026-12");
    ok(dec.winnerId === null, "D: nothing is crowned behind a sitting-out leader");
  } finally { await stop(srv); }
}

/* ---------- (E) already crowned ---------- */
console.log("— (E) already-crowned period is skipped —");
{
  const { srv, getLog } = await boot((m) => {
    m.prepare("INSERT INTO contest_winners(period, highlight_id) VALUES('2026-12', 84)").run();
  });
  try {
    await sleep(55000); // the boot pass (20s) fires well inside this window
    const dec = await getContest("2026-12");
    ok(dec.winnerId === 84, "E: the pre-recorded December winner (play 84) stands — never overwritten");
    ok(!getLog().includes("[autocrown] crowned 2026-12"), "E: no auto-crown fires for an already-crowned period");
  } finally { await stop(srv); }
}

console.log(`\nR431: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

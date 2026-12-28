/* Round 429 tests — the contest month is an EASTERN month
   (2026-12-28, Emil).
   The bug: currentPeriod() and period164() read the UTC month
   (toISOString), which rolls December into January at 7 PM ET
   on Dec 31 — five hours before the midnight-ET close the
   rally countdown promises — and monthlyVoteCount bucketed by
   the UTC month of the timestamp, so votes cast in those five
   hours missed December entirely. R429:
   - currentPeriod() and period164() read the ET calendar
     month through etDay164 (the rally's own machinery).
   - monthlyVoteCount buckets by the vote's stored period
     stamp, the single source of truth.
   Blocks:
   - (A) Statics: the three changes stand; the vote INSERT
     still stamps the period.
   - (B) The REAL currentPeriod/period164/etDay164/now164
     sources, evaluated at pinned instants: Dec 31 7:30 PM ET
     and 11:59:59 PM ET read as December; Jan 1 12:00 AM ET
     reads as January; the EDT side of the year agrees.
   - (C) Boot on the pinned fixture copy: a vote timestamped
     Jan 1 UTC but stamped 2026-12 counts in December's
     standings and not January's; a vote timestamped in
     December but stamped 2027-01 counts in January's and not
     December's.
   - (D) Boot with the nudge clock pinned to Dec 31, 7:30 PM
     ET: a contest read fires the guardian rally (under the
     bug the rally gate was already shut — its period had
     rolled to January while its own window said Dec 31).
   Run from the tree root: node tests/test-r429.js */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import vm from "node:vm";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = path.join(ROOT, "tests", "fixtures", "r425-pre-merge-2026-12-26.db");
const PORT = 9430;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r429-owner-token";

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(method, p) {
  return new Promise((resolve, reject) => {
    const r = http.request(BASE + p, { method }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c));
      res.on("end", () => { const text = Buffer.concat(chunks).toString("utf8"); let body = null; try { body = JSON.parse(text); } catch {} resolve({ status: res.statusCode, text, body }); });
    });
    r.on("error", reject);
    r.end();
  });
}

const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");

/* ---------- (A) statics ---------- */
console.log("— (A) statics —");
{
  ok(serverJs.includes("function currentPeriod() { return etDay164(new Date()).slice(0, 7); }"), "A: currentPeriod reads the ET month");
  ok(serverJs.includes("function period164() { return etDay164(now164()).slice(0, 7); }"), "A: period164 reads the ET month of its clock");
  const mvc = serverJs.slice(serverJs.indexOf("function monthlyVoteCount"), serverJs.indexOf("function monthlyVoteCount") + 400);
  ok(mvc.includes("period=?") && !mvc.includes("substr(created_at"), "A: monthlyVoteCount buckets by the stored period stamp");
  ok(serverJs.includes("INSERT INTO votes(highlight_id,voter_token,created_at,period) VALUES(?,?,datetime('now'),?)"), "A: the vote INSERT still stamps the period at cast time");
}

/* ---------- (B) the real functions at pinned instants ---------- */
console.log("— (B) boundary behavior of the shipped functions —");
{
  const grabFn = (name) => {
    const start = serverJs.indexOf(`function ${name}(`);
    if (start < 0) throw new Error("not found: " + name);
    const end = serverJs.indexOf("\n}\n", start);
    return serverJs.slice(start, end + 3);
  };
  const grabLine = (name) => {
    const start = serverJs.indexOf(`function ${name}(`);
    return serverJs.slice(start, serverJs.indexOf("\n", start));
  };
  const code = [
    "const __ov = { v: null }; function getSetting(k) { return __ov.v; }",
    grabFn("now164"), grabFn("etDay164"), grabLine("currentPeriod"), grabLine("period164"),
    "globalThis.__fns = { currentPeriod, period164, __ov };",
  ].join("\n");
  const ctx = vm.createContext({});
  vm.runInContext(code, ctx);
  const fakeDate = (pin) => class extends Date { constructor(...a) { super(...(a.length ? a : [pin])); } static now() { return pin; } };
  const cases = [
    ["2027-01-01T00:30:00.000Z", "2026-12", "Dec 31, 7:30 PM ET (the old UTC flip point) still reads December"],
    ["2027-01-01T04:59:59.000Z", "2026-12", "Dec 31, 11:59:59 PM ET still reads December"],
    ["2027-01-01T05:00:00.000Z", "2027-01", "Jan 1, 12:00 AM ET reads January — the roll happens at ET midnight"],
    ["2026-12-31T23:59:00.000Z", "2026-12", "Dec 31, 6:59 PM ET reads December"],
    ["2027-07-01T03:30:00.000Z", "2027-06", "Jun 30, 11:30 PM EDT (DST side) reads June"],
    ["2027-07-01T04:00:00.000Z", "2027-07", "Jul 1, 12:00 AM EDT reads July"],
  ];
  for (const [iso, want, label] of cases) {
    const pin = Date.parse(iso);
    ctx.Date = fakeDate(pin);
    ctx.__fns.__ov.v = iso;
    ok(ctx.__fns.currentPeriod() === want, `B: currentPeriod at ${label}`);
    ok(ctx.__fns.period164() === want, `B: period164 at ${label}`);
  }
}

/* ---------- boot harness ---------- */
ok(fs.existsSync(FIXTURE), "fixture: the pinned 2026-12-26 snapshot exists");
const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
fs.mkdirSync(tmpBase, { recursive: true });
function makeCopy(seedFn) {
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r429-"));
  fs.mkdirSync(path.join(tmpRoot, "uploads"), { recursive: true });
  fs.mkdirSync(path.join(tmpRoot, "hype-frames"), { recursive: true });
  const dbPath = path.join(tmpRoot, "highlighthype.db");
  fs.copyFileSync(FIXTURE, dbPath);
  if (seedFn) { const d = new DatabaseSync(dbPath); try { seedFn(d); } finally { d.close(); } }
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  return { tmpRoot, mailFile };
}
async function boot(tmpRoot, mailFile) {
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r429@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" }, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
  let up = false;
  for (let i = 0; i < 90 && !up; i++) { try { const r = await req("GET", "/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
  if (!up) { srv.kill("SIGKILL"); throw new Error("server did not come up:\n" + log.slice(-2000)); }
  return srv;
}
async function stop(srv) {
  srv.kill("SIGTERM");
  await new Promise((r) => { srv.on("exit", r); setTimeout(r, 5000); });
  try { srv.kill("SIGKILL"); } catch {}
}
const votesOf = (contestBody, id) => { const e = (contestBody.entries || []).find((x) => x.id === id); return e ? e.voteCount : null; };

/* ---------- (C) standings bucket by the stamp ---------- */
console.log("— (C) standings bucketing —");
{
  const c1 = makeCopy(null);
  const srv1 = await boot(c1.tmpRoot, c1.mailFile);
  let A, B, A0, B0;
  try {
    const dec = await req("GET", "/api/contest?period=2026-12");
    const entries = dec.body.entries || [];
    ok(entries.length >= 2, "C: the fixture carries a December board to test against");
    A = entries[0].id; B = entries[1].id; A0 = entries[0].voteCount; B0 = entries[1].voteCount;
  } finally { await stop(srv1); }

  const c2 = makeCopy((d) => {
    d.prepare("INSERT INTO votes(highlight_id,voter_token,created_at,period) VALUES(?,?,?,?)").run(A, "r429-edge", "2027-01-01 01:00:00", "2026-12");
    d.prepare("INSERT INTO votes(highlight_id,voter_token,created_at,period) VALUES(?,?,?,?)").run(B, "r429-ctrl", "2026-12-15 12:00:00", "2027-01");
    d.prepare("INSERT INTO contest_entries(highlight_id,period,created_at) VALUES(?,?,?)").run(A, "2027-01", "2026-12-28 00:00:00");
    d.prepare("INSERT INTO contest_entries(highlight_id,period,created_at) VALUES(?,?,?)").run(B, "2027-01", "2026-12-28 00:00:00");
  });
  const srv2 = await boot(c2.tmpRoot, c2.mailFile);
  try {
    const dec = await req("GET", "/api/contest?period=2026-12");
    ok(votesOf(dec.body, A) === A0 + 1, "C: the Jan-1-UTC vote stamped 2026-12 counts in December (the 7 PM–midnight voter is saved)");
    ok(votesOf(dec.body, B) === B0, "C: the December-timestamped vote stamped 2027-01 does NOT count in December");
    const jan = await req("GET", "/api/contest?period=2027-01");
    ok(votesOf(jan.body, A) === 0, "C: the edge vote does not leak into January's standings");
    ok(votesOf(jan.body, B) === 1, "C: the control vote counts in January, its stamped month");
  } finally { await stop(srv2); }
}

/* ---------- (D) the rally gate at Dec 31, 7:30 PM ET ---------- */
console.log("— (D) rally at the boundary —");
{
  const c3 = makeCopy((d) => {
    d.prepare("INSERT INTO settings(key,value) VALUES('nudge_now_override164',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run("2027-01-01T00:30:00.000Z");
  });
  const srv3 = await boot(c3.tmpRoot, c3.mailFile);
  try {
    await req("GET", "/api/contest?period=2026-12"); // the read IS the lazy rally evaluation
    await sleep(600);
    const mail = fs.readFileSync(c3.mailFile, "utf8");
    const rallyMails = mail.split("\n").filter((l) => l.includes("Final push:"));
    ok(rallyMails.length >= 1, "D: at Dec 31, 7:30 PM ET the rally still fires (its period reads December, matching its own ET window)");
    ok(rallyMails.length === 0 || rallyMails[0].includes("voting ends"), "D: the rally mail carries the voting-ends deadline");
  } finally { await stop(srv3); }
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

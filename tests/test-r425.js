/* Round 425 tests — the Nicholas merge: five athlete
   records become one.
   Nicholas stood in the registry five times (HH-5770
   "Nicholas" with no guardian email; HH-6971, HH-5540,
   HH-1333, HH-9842 "Nicholas B."). Plays 98/99 stand on the
   email-less HH-5770, and Emil's push device — registered
   through HH-5770 — sits in push_devices414 bound to an
   EMPTY email hash, so no approval push can ever reach it.
   R425 is a one-time, marker-guarded boot migration in the
   Round 366 shape: HH-9842 (Dyanna's email, jersey 13,
   Plainview Hawks, plays 71/84/85/93) survives; the other
   four records' plays re-point to it; the guardian sets
   union onto its profile; the empty-hash push device is
   rebound to the survivor's guardian email hash; the
   duplicate athlete + profile rows are deleted.
   Blocks:
   - (A) Statics: the migration + pins (425; styles 420).
   - (B) First boot against a COPY of the pristine
     pre-merge production snapshot (tests/fixtures/
     r425-pre-merge-2026-12-26.db, pulled 2026-12-26 via
     the backup endpoint and kept as the rollback copy):
     the [r425] merge line logs, and the database lands in
     the full merged end state.
   - (C) Second boot on the same database: the marker
     short-circuits the pass and nothing changes.
   Run from the tree root: node tests/test-r425.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = path.join(ROOT, "tests", "fixtures", "r425-pre-merge-2026-12-26.db");
const PORT = 9426;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r425-owner-token";

const SURVIVOR = "6c1188de1afb0274";
const DUPS = ["0aaa0c115ecdc358", "2bb2be6cf8d9d82f", "6e832b365b02704d", "5fb7930a85cbcc00"];
const PLAYS = [71, 83, 84, 85, 93, 95, 98, 99];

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

/* ---------- (A) statics ---------- */
console.log("— (A) statics —");
{
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");
  ok(serverJs.includes("r425MergeNicholas425") && serverJs.includes('"r425_nicholas_merge_v1"'), "A: the R425 merge + marker stand in server.js");
  ok(serverJs.includes('R425_SURVIVOR_KEY425 = "6c1188de1afb0274"'), "A: the survivor key is HH-9842's");
  ok(serverJs.includes("r425MergeNicholas425();"), "A: the merge runs with the boot migrations");
  ok(indexHtml.includes('src="app.js?v=425"') && indexHtml.includes("Build 425") && swJs.includes('const HH_SW_VERSION = "r425-v425";'), "A: pins + build tag ride at 425");
  ok(indexHtml.includes('href="styles.css?v=420"'), "A: the styles pin stays at 420 (styles.css unchanged)");
}

/* ---------- fixture pre-state ---------- */
ok(fs.existsSync(FIXTURE), "fixture: the pristine pre-merge snapshot exists");
const pre = new DatabaseSync(FIXTURE, { readOnly: true });
const preSurv = pre.prepare("SELECT * FROM athletes WHERE athlete_key=?").get(SURVIVOR);
const preHash = preSurv.email_hash;
const prePlays = new Map(pre.prepare("SELECT id, title, status FROM highlights WHERE id IN (71,83,84,85,93,95,98,99)").all().map((r) => [r.id, r]));
const preNicholasCount = pre.prepare("SELECT COUNT(*) n FROM athletes WHERE athlete_key IN (?,?,?,?,?)").get(SURVIVOR, ...DUPS).n;
const preDevice = pre.prepare("SELECT email_hash FROM push_devices414").all();
pre.close();
ok(preNicholasCount === 5, "fixture: five Nicholas records stand pre-merge");
ok(preHash && preHash.length === 64, "fixture: the survivor carries a guardian email hash");
ok(preDevice.length === 1 && preDevice[0].email_hash === "", "fixture: exactly one push device, bound to an empty hash");

/* ---------- boot harness ---------- */
const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
fs.mkdirSync(tmpBase, { recursive: true });
const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r425-"));
fs.mkdirSync(path.join(tmpRoot, "uploads"), { recursive: true });
fs.mkdirSync(path.join(tmpRoot, "hype-frames"), { recursive: true });
fs.copyFileSync(FIXTURE, path.join(tmpRoot, "highlighthype.db"));
const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");

async function boot() {
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r425@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
  let up = false;
  for (let i = 0; i < 90 && !up; i++) { try { const r = await req("GET", "/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
  if (!up) { srv.kill("SIGKILL"); throw new Error("server did not come up:\n" + log.slice(-2000)); }
  await sleep(300);
  srv.kill("SIGTERM");
  await new Promise((r) => { srv.on("exit", r); setTimeout(r, 5000); });
  try { srv.kill("SIGKILL"); } catch {}
  return log;
}

function endState() {
  const db = new DatabaseSync(path.join(tmpRoot, "highlighthype.db"), { readOnly: true });
  const out = {};
  out.nicholas = db.prepare("SELECT athlete_key, tag, display_name, email_hash, division, jersey FROM athletes WHERE athlete_key IN (?,?,?,?,?)").all(SURVIVOR, ...DUPS);
  out.plays = db.prepare("SELECT id, athlete_id, athlete_tag, title, status FROM highlights WHERE id IN (71,83,84,85,93,95,98,99) ORDER BY id").all();
  out.profiles = db.prepare("SELECT athlete_key, pin_play_id, avatar_play_id, guardian_contacts FROM athlete_profiles WHERE athlete_key IN (?,?,?,?,?)").all(SURVIVOR, ...DUPS);
  out.devices = db.prepare("SELECT email_hash FROM push_devices414").all();
  const marker = db.prepare("SELECT value FROM settings WHERE key='r425_nicholas_merge_v1'").get();
  out.marker = marker ? JSON.parse(marker.value) : null;
  db.close();
  return out;
}

function assertMerged(st, tag) {
  ok(st.nicholas.length === 1 && st.nicholas[0].athlete_key === SURVIVOR && st.nicholas[0].tag === "HH-9842", `${tag}: exactly one Nicholas athlete remains — HH-9842`);
  ok(st.nicholas[0].display_name === "Nicholas B." && st.nicholas[0].division === "boys" && st.nicholas[0].jersey === "13", `${tag}: the survivor keeps "Nicholas B.", boys, jersey 13`);
  ok(st.nicholas[0].email_hash === preHash, `${tag}: the survivor's email hash is unchanged (Dyanna's)`);
  ok(st.plays.length === 8 && st.plays.every((p) => p.athlete_id === SURVIVOR && p.athlete_tag === "HH-9842"), `${tag}: all 8 plays stand on the survivor key + tag`);
  ok(st.plays.every((p) => prePlays.get(p.id).title === p.title && prePlays.get(p.id).status === p.status), `${tag}: no play title or status moved`);
  ok(st.profiles.length === 1 && st.profiles[0].athlete_key === SURVIVOR, `${tag}: only the survivor's profile row remains`);
  const contacts = JSON.parse(st.profiles[0].guardian_contacts || "[]");
  ok(contacts.some((c) => c.k === "email" && c.v === "dyanna.n.rossini@gmail.com") && contacts.some((c) => c.k === "phone" && c.v === "+15168402454"), `${tag}: the guardian union (Dyanna's email + phone) is persisted on the survivor profile`);
  ok(st.devices.length === 1 && st.devices[0].email_hash === preHash, `${tag}: the one push device is rebound to the survivor's guardian hash`);
  ok(!!st.marker, `${tag}: the completion marker is set`);
}

/* ---------- (B) first boot merges ---------- */
console.log("— (B) first boot: the merge applies —");
const log1 = await boot();
ok(log1.includes("[r425] merged duplicate athletes"), "B: the [r425] merge line logged");
ok(log1.includes("push devices rebound 1"), "B: the log reports the push device rebound");
{
  const st = endState();
  assertMerged(st, "B");
  ok(st.marker && st.marker.playsMoved === 4 && st.marker.devicesRebound === 1, "B: the marker note records 4 plays moved, 1 device rebound");
}

/* ---------- (C) second boot: no-op ---------- */
console.log("— (C) second boot: the marker makes it a no-op —");
const log2 = await boot();
ok(!log2.includes("[r425] merged duplicate athletes") && !log2.includes("[r425] Nicholas merge already in effect"), "C: the second boot runs no merge pass");
{
  const st = endState();
  assertMerged(st, "C");
}

console.log(`\nR425: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);

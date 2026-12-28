/* Round 427 tests — document-route timing traces for the
   Render stall ticket (2026-12-28, Emil's sequence).
   Jérémy's Dec 28 spec: log arrival at Node, before/after the
   static handler's synchronous filesystem check, and response
   finish, after idle minutes. R427 MEASURES ONLY: the check
   stays in place this round and comes out later only if the
   traces convict it. Traces are gated on HH_DOC_TRACE427=1.
   Blocks:
   - (A) Statics: the trace code stands; the sync check is
     UNTOUCHED (this round must not remove it).
   - (B) Boot WITH the flag on the pinned fixture copy:
     document GETs produce [r427trace] pre + finish lines with
     sane fields; an asset GET produces none.
   - (C) Boot WITHOUT the flag: documents still serve, and no
     trace lines appear.
   Run from the tree root: node tests/test-r427.js */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = path.join(ROOT, "tests", "fixtures", "r425-pre-merge-2026-12-26.db");
const PORT = 9428;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r427-owner-token";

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
  ok(serverJs.includes('process.env.HH_DOC_TRACE427 === "1"'), "A: the trace flag is HH_DOC_TRACE427");
  ok(serverJs.includes("[r427trace]") && serverJs.includes("fs_check_ms=") && serverJs.includes("handler_to_static_ms="), "A: the trace lines carry the staged marks");
  ok(serverJs.includes("!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()"), "A: the synchronous check is UNTOUCHED this round (measure first)");
}

/* ---------- boot harness ---------- */
ok(fs.existsSync(FIXTURE), "fixture: the pinned 2026-12-26 snapshot exists");
const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
fs.mkdirSync(tmpBase, { recursive: true });

async function boot(traceOn) {
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r427-"));
  fs.mkdirSync(path.join(tmpRoot, "uploads"), { recursive: true });
  fs.mkdirSync(path.join(tmpRoot, "hype-frames"), { recursive: true });
  fs.copyFileSync(FIXTURE, path.join(tmpRoot, "highlighthype.db"));
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r427@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  if (traceOn) env.HH_DOC_TRACE427 = "1"; else delete env.HH_DOC_TRACE427;
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
  let up = false;
  for (let i = 0; i < 90 && !up; i++) { try { const r = await req("GET", "/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
  if (!up) { srv.kill("SIGKILL"); throw new Error("server did not come up:\n" + log.slice(-2000)); }
  return { srv, getLog: () => log };
}
async function stop(srv) {
  srv.kill("SIGTERM");
  await new Promise((r) => { srv.on("exit", r); setTimeout(r, 5000); });
  try { srv.kill("SIGKILL"); } catch {}
}

/* ---------- (B) flag on ---------- */
console.log("— (B) boot with HH_DOC_TRACE427=1 —");
{
  const { srv, getLog } = await boot(true);
  try {
    const home = await req("GET", "/");
    ok(home.status === 200 && home.text.includes("Build 426"), "B: homepage serves (Build 426 shell)");
    const hiw = await req("GET", "/how-it-works");
    ok(hiw.status === 200, "B: /how-it-works serves");
    const asset = await req("GET", "/app.js?v=425");
    ok(asset.status === 200, "B: asset serves");
    await sleep(400);
    const log = getLog();
    const pre = log.match(/\[r427trace\] id=\d+ url=\/ entry=[^ ]+ handler_to_static_ms=\d+ fs_check_ms=\d+/g) || [];
    const fin = log.match(/\[r427trace\] id=\d+ url=\/ total_ms=\d+/g) || [];
    ok(pre.length >= 1, "B: homepage produced a pre-check trace line with staged marks");
    ok(fin.length >= 1, "B: homepage produced a finish trace line with total_ms");
    ok(/\[r427trace\] id=\d+ url=\/how-it-works /.test(log), "B: /how-it-works is traced as a document");
    ok(!/\[r427trace\][^\n]*app\.js/.test(log), "B: the app.js asset is NOT traced");
  } finally { await stop(srv); }
}

/* ---------- (C) flag off ---------- */
console.log("— (C) boot without the flag —");
{
  const { srv, getLog } = await boot(false);
  try {
    const home = await req("GET", "/");
    ok(home.status === 200, "C: homepage serves with the flag off");
    await sleep(300);
    ok(!getLog().includes("[r427trace]"), "C: no trace lines with the flag off");
  } finally { await stop(srv); }
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

// Round 254 (2026-11-28) — two approved workstreams.
//
// WORKSTREAM A — the play 71 poster re-pick (Emil approved
// 2026-11-28 13:55). Nicholas B. "Double" (play 71) rode the
// board with a dugout-side poster (~11.5s), not the moment —
// the open R246 finding. A one-time, self-retiring boot
// migration in the R241 pattern re-picks it to the AT-BAT
// frame: the R246 scorer's pick, 2.0s (fresh studio entry has
// defaulted there since R246). The at-bat frames are shot
// through the backstop fence, so the grab rides the Round 227
// fence-clean stage itself and must end up fence-free, like
// the 2026-11-27 library pass posters (poster-66).
//   B. Seeded boot on the production-shaped 2026-11-28 nightly
//      backup (full DB + play 71's master, rendition, poster
//      and preclean), with the vision + fence-edit endpoints
//      stubbed in-process (the house pattern): the vision stub
//      answers fence:true; the edit stub returns a known
//      fence-free PNG. After boot: poster_time is 2 via the
//      API, the r227time record carries origin "repick-r254",
//      r209 is untouched (kept-flat, chosenTime null), the
//      poster file IS the stub's cleaned image (dHash), the
//      -preclean file IS the raw at-bat grab (dHash — proof
//      the grab, not the old poster, went through the clean),
//      the outgoing poster survives byte-identical as
//      poster-71-prerepick254.jpg, the r227 verdict record
//      reads "cleaned" against the new poster's sig, and plays
//      75/51 are byte-untouched.
//   C. Second boot on the migrated data is a strict no-op:
//      poster md5 + mtime, enhance_json, preclean, prerepick
//      and the stub call counts all unchanged.
//
// WORKSTREAM B — studio form fixes (Emil 2026-11-28 14:07,
// interpretation confirmed 14:08). In the Hype Frame studio
// config form: (1) the sections sat too far apart — R247's
// site-wide 40px rhythm rode the studio's three boundary
// rules; inside the studio the boundary is now a compact
// 20px (--sec-gap itself untouched); (2) the section heads'
// selected-value echoes ("Name" / the label / "Back" / the
// picked-frame line) are deleted — elements, the
// hfSyncRowStates215 writer and every call site — because
// the highlighted pill already shows the selection.
//   A. Statics for both workstreams.
//   D. Chromium at 390px on the production-shaped fixture:
//      no echo element renders, each head's text is its label
//      alone, the six studio boundaries measure ~20px (they
//      were 40 under R253), and the form still completes to
//      the Review screen with its summary rows intact.
//
// Pins: app.js v248 / styles v237.
// Run: node test-r254.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { execFileSync, spawn } from "node:child_process";

const ROOT = new URL(".", import.meta.url).pathname;
let oks = 0, failures = 0;
function assert(cond, msg) { if (cond) { oks++; console.log("ok -", msg); } else { failures++; console.error("FAIL -", msg); } }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const md5 = (buf) => crypto.createHash("md5").update(buf).digest("hex");
const sigOf = (abs) => { const st = fs.statSync(abs); return st.size + ":" + Math.round(st.mtimeMs); };

const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
const home = fs.readFileSync(path.join(ROOT, "public/index.html"), "utf8");
const appJs = fs.readFileSync(path.join(ROOT, "public/app.js"), "utf8");
const css = fs.readFileSync(path.join(ROOT, "public/styles.css"), "utf8");

const BACKUP = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-11-28");
const V71 = "1794621491977-7103f47b9118.mp4";
const S71 = "1794621491977-7103f47b9118-stream.mp4";

// dHash frame identity (test-r241's helper): the pipeline's
// grabs and re-encodes differ in JPEG bytes across encoders
// while the decoded frames are the same.
function dhash(file) {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", "scale=9:8", "-f", "rawvideo", "-pix_fmt", "gray", "-"], { maxBuffer: 1 << 20 });
  let bits = "";
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) bits += raw[r * 9 + c] > raw[r * 9 + c + 1] ? "1" : "0";
  return bits;
}
const dhashDist = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d; };

// ================= A. statics =================
{
  assert(home.includes('src="app.js?v=323"') && home.includes('href="styles.css?v=323"'), "A: asset pins — app.js v248 / styles v237 (Round 254) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
  // Workstream A machinery.
  assert(serverJs.includes("async function r254Repick71()") && serverJs.includes("R254_REPICK = { id: 71, t: 2.0 }") && serverJs.includes('"repick-r254"'), "A: the r254 migration, its re-pick spec (play 71 @ 2.0s) and the repick-r254 marker ship in server.js");
  const fnAt = serverJs.indexOf("async function r254Repick71()");
  const phase1Code = serverJs.slice(fnAt, serverJs.indexOf("// ---- Phase 2", fnAt))
    .split("\n").filter((l) => { const t = l.trim(); return !t.startsWith("//") && !t.startsWith("*"); }).join("\n");
  assert(!phase1Code.includes("await") && phase1Code.includes("r254WriteEj254") && phase1Code.includes('origin: "repick-r254"'), "A: phase 1 writes the record with NO await above it — durable inside the listen callback, ahead of every backfill timer");
  assert(serverJs.includes("r124MakePoster(bins, job.videoAbs, job.posterAbs, R254_REPICK.t)"), "A: the grab rides r124MakePoster (the pipeline's own poster maker, as in R241)");
  assert(serverJs.includes("r227ProcessPoster227(bins, R254_REPICK.id)"), "A: the fence-clean pass rides the Round 227 stage itself — detection, edit, -preclean preservation and the verdict record");
  assert(serverJs.includes("poster-${R254_REPICK.id}-prerepick254.jpg"), "A: the outgoing poster is preserved as poster-71-prerepick254.jpg before the grab");
  const listenAt = serverJs.indexOf("server.listen(PORT");
  assert(serverJs.indexOf("r254Repick71();", listenAt) > serverJs.indexOf("r241RepickPosters();", listenAt)
    && serverJs.indexOf("r254Repick71();", listenAt) < serverJs.indexOf("r227Backfill", listenAt), "A: the migration is invoked in the listen callback alongside R241, ahead of the backfill timers");
  // Workstream B: echoes gone.
  for (const id of ["hfRowPhotoState215", "hfRowBackTextState215", "hfRowDesignState246", "hfRowPlacementState215"])
    assert(!home.includes(`id="${id}"`), `A: index.html no longer carries the echo span #${id}`);
  assert(!css.includes(".hf-sec-v222{"), "A: the .hf-sec-v222 echo style rule is gone from styles.css");
  assert(!appJs.includes("function hfSyncRowStates215") && !appJs.includes("hfSyncRowStates215()"), "A: hfSyncRowStates215 — the echo writer — and every call site are deleted from app.js");
  for (const id of ["hfRowPhotoState215", "hfRowBackTextState215", "hfRowDesignState246", "hfRowPlacementState215"])
    assert(!appJs.includes(`$("#${id}")`), `A: app.js no longer queries #${id}`);
  // →260 REMOVED-BY-SPEC: the row heads are gone — the pane's
  // steps carry the mockup's titles instead (pinned in §D +
  // test-r260). The Design label survives as the caption
  // field's label inside Make it yours.
  for (const label of [">Name on design</span>", ">Print placement</span>"])
    assert(!home.includes(label), `A: the section head label is gone — ${label} (→260)`);
  assert(home.includes("Design label — the moment in a few words"), "A: the Design label stands as the caption field's label (→260: a field, not a section head)");
  assert(!home.includes(">Your moment</span>"), "A: the Your moment head — →258 REMOVED-BY-SPEC (Studio v3): the section is gone from the configurator");
  // Round 256: the Color & size section became Steps 4 + 5
  // (Hoodie color / Choose your size) — test-r256 pins them.
  // Review is out of scope and intact.
  assert(home.includes('id="hfReviewSize206"') && home.includes('id="hfReviewPlacement206"') && home.includes('id="hfReviewBack206"') && appJs.includes("hfReviewSync206"), "A: the Review screen's summary rows + sync stand untouched (out of scope)");
  // Workstream B: the compact studio rhythm.
  for (const rule of [".hf-sec-head222:not(.hf-sec-in-card222){margin-top:20px}", "#hfBuyCard215{margin-top:20px}", "#hfStickyBar215{margin-top:20px}"]) {
    assert(css.includes(rule), "A: R254 compact studio rule ships — " + rule);
    const wide = rule.replace("{margin-top:20px}", "{margin-top:var(--sec-gap)}");
    assert(css.indexOf(rule) > css.indexOf(wide), "A: the R254 rule lands after the R247 rule it overrides — " + rule);
  }
  // →257: the compact rhythm tightened once more — the same
  // three boundaries at 12px, landing after the R254 rules
  // they override (the Phase 2 compact pass).
  for (const rule of [".hf-sec-head222:not(.hf-sec-in-card222){margin-top:12px}", "#hfBuyCard215{margin-top:12px}", "#hfStickyBar215{margin-top:12px}"]) {
    assert(css.includes(rule), "A: R257 tighter studio rule ships — " + rule);
    const prev = rule.replace("{margin-top:12px}", "{margin-top:20px}");
    assert(css.indexOf(rule) > css.indexOf(prev), "A: the R257 rule lands after the R254 rule it overrides — " + rule);
  }
  assert(css.includes(":root{--sec-gap:40px}"), "A: --sec-gap itself is untouched (40px — homepage/shop/athlete/My Plays keep the R247 rhythm)");
  assert(css.includes(".hf-sec-in-card222{margin:6px 0 2px}"), "A: the in-card Color & size head keeps its card-internal margin (not a section boundary)");
}

// ================= B/C. the migration, on the backup fixture =================
const { DatabaseSync } = await import("node:sqlite");
const seedEj = (dir, id) => {
  const db = new DatabaseSync(path.join(dir, "highlighthype.db"), { readOnly: true });
  try { const r = db.prepare("SELECT enhance_json FROM highlights WHERE id=?").get(id); return r ? r.enhance_json : null; } finally { db.close(); }
};
const readEj = (dir, id) => { try { return JSON.parse(seedEj(dir, id) || "{}") || {}; } catch { return {}; } };

const fixDir = fs.mkdtempSync("/tmp/hh-r254-");
const dataDir = path.join(fixDir, "data");
fs.mkdirSync(path.join(dataDir, "uploads"), { recursive: true });
fs.copyFileSync(path.join(BACKUP, "highlighthype.db"), path.join(dataDir, "highlighthype.db"));
for (const f of [V71, S71, "poster-71.jpg", "poster-71-preclean.jpg"])
  fs.copyFileSync(path.join(BACKUP, "uploads", f), path.join(dataDir, "uploads", f));
const SEED_POSTER_MD5 = md5(fs.readFileSync(path.join(BACKUP, "uploads", "poster-71.jpg")));
const seedStat = fs.statSync(path.join(BACKUP, "uploads", "poster-71.jpg"));
const SEED_TOKEN = `poster-71.jpg?v=${seedStat.size}-${Math.round(seedStat.mtimeMs)}`;
const SEED_EJ71 = seedEj(dataDir, 71), SEED_EJ75 = seedEj(dataDir, 75), SEED_EJ51 = seedEj(dataDir, 51);
assert(JSON.parse(SEED_EJ71).r209.chosenTime === null && !("r227time" in JSON.parse(SEED_EJ71)), "B: seed sanity — play 71 starts kept-flat with NO recorded frame time (poster_time null, the R246 finding)");

// The reference at-bat grab (pipeline-shaped) + the stub's
// fence-free image (the seed's own cleaned poster, as a PNG —
// the stub stands in for the edit model; what is under test
// is the pipeline wiring, not the model's eye).
const refGrab = path.join(fixDir, "ref-2s.jpg");
execFileSync("ffmpeg", ["-y", "-v", "error", "-ss", "2", "-i", path.join(BACKUP, "uploads", V71), "-frames:v", "1", "-q:v", "3", refGrab]);
const DH_GRAB = dhash(refGrab);
const cleanPng = path.join(fixDir, "clean.png");
execFileSync("ffmpeg", ["-y", "-v", "error", "-i", path.join(BACKUP, "uploads", "poster-71.jpg"), cleanPng]);
const CLEAN_B64 = fs.readFileSync(cleanPng).toString("base64");
const DH_CLEAN = dhash(cleanPng);
assert(dhashDist(DH_GRAB, DH_CLEAN) > 8, "B: fixture sanity — the at-bat grab and the stub's clean image are genuinely different frames (dHash distance " + dhashDist(DH_GRAB, DH_CLEAN) + ")");

const calls = { vision: 0, openai: 0 };
const visionStub = http.createServer((req, res) => {
  const chunks = []; req.on("data", (c) => chunks.push(c));
  req.on("end", () => { calls.vision++; res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ content: [{ type: "text", text: JSON.stringify({ fence: true }) }] })); });
});
const openaiStub = http.createServer((req, res) => {
  const chunks = []; req.on("data", (c) => chunks.push(c));
  req.on("end", () => { calls.openai++; res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ data: [{ b64_json: CLEAN_B64 }] })); });
});
await new Promise((r) => visionStub.listen(8961, r));
await new Promise((r) => openaiStub.listen(8962, r));

async function boot254(port, dir) {
  const child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dir,
      AI_VISION_API_KEY: "test-vision-key", OPENAI_API_KEY: "test-openai-key",
      AI_VISION_BASE_URL: "http://127.0.0.1:8961", HF_AVATAR_BASE_URL: "http://127.0.0.1:8962",
      HH_NO_ENHANCE: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", HH_NO_STREAM: "1" },
    stdio: "pipe",
  });
  let log = "";
  child.stdout.on("data", (d) => { log += d; });
  child.stderr.on("data", (d) => { log += d; });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return { child, getLog: () => log }; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the fixture server did not boot on port " + port + "\n" + log.slice(-1500));
}
const waitFor = async (fn, what, timeoutMs = 90000, getLog) => {
  const t0 = Date.now();
  for (;;) {
    const v = fn();
    if (v) return v;
    if (Date.now() - t0 > timeoutMs) throw new Error("FAIL: timed out waiting for " + what + (getLog ? "\n--- server log tail ---\n" + getLog().slice(-2000) : ""));
    await wait(600);
  }
};

{
  const s1 = await boot254(8954, dataDir);
  try {
    // Completion means the whole chain landed: the record, the
    // grab (poster bytes changed) AND the clean (the r227
    // verdict's sig matches the poster file now on disk). The
    // seed's own r227 record already reads "cleaned" — against
    // the OLD poster — so the sig is the only honest witness.
    await waitFor(() => {
      const ej = readEj(dataDir, 71);
      const posterAbs = path.join(dataDir, "uploads", "poster-71.jpg");
      if (!(ej.r227time && ej.r227time.origin === "repick-r254" && ej.r227 && ej.r227.decision === "cleaned")) return null;
      if (ej.r227.sig !== sigOf(posterAbs)) return null;
      if (md5(fs.readFileSync(posterAbs)) === SEED_POSTER_MD5) return null;
      return ej;
    }, "the r254 migration to record, grab and clean play 71's poster", 90000, s1.getLog);
    assert(true, "B: the migration settled — r227time recorded (repick-r254) and the r227 verdict reads 'cleaned'");
    const ej = readEj(dataDir, 71);
    assert(ej.r227time.t === 2 && ej.r254 && ej.r254.origin === "repick-r254" && ej.r254.field === "r227time", "B: the records name the pick — r227time.t = 2.0 with the r254 marker alongside");
    assert(ej.r209 && ej.r209.chosenTime === null && ej.r209.status === "kept-flat", "B: the r209 kept-flat record is untouched (the re-pick rode the fallback slot, like play 75 in R241)");
    const posterAbs = path.join(dataDir, "uploads", "poster-71.jpg");
    assert(ej.r227.poster === "poster-71.jpg" && ej.r227.sig === sigOf(posterAbs), "B: the r227 verdict record settles the NEW poster (name + size:mtime sig)");
    assert(md5(fs.readFileSync(posterAbs)) !== SEED_POSTER_MD5, "B: the poster file itself changed");
    assert(dhashDist(dhash(posterAbs), DH_CLEAN) <= 4, "B: the served poster IS the fence-cleaned image (dHash distance to the clean frame " + dhashDist(dhash(posterAbs), DH_CLEAN) + " — the stub stood in for the edit model; production rides the same code path the 2026-11-27 pass used)");
    const precleanAbs = path.join(dataDir, "uploads", "poster-71-preclean.jpg");
    assert(fs.existsSync(precleanAbs) && dhashDist(dhash(precleanAbs), DH_GRAB) <= 4, "B: poster-71-preclean.jpg holds the raw AT-BAT grab (dHash distance " + dhashDist(dhash(precleanAbs), DH_GRAB) + ") — proof the 2.0s frame, not the old poster, went through the clean, and it stays recoverable");
    assert(md5(fs.readFileSync(path.join(dataDir, "uploads", "poster-71-prerepick254.jpg"))) === SEED_POSTER_MD5, "B: the outgoing poster survives byte-identical as poster-71-prerepick254.jpg");
    assert(calls.vision >= 1 && calls.openai >= 1, `B: both stubbed stages were exercised (vision ×${calls.vision}, fence edit ×${calls.openai})`);
    assert(seedEj(dataDir, 75) === SEED_EJ75 && seedEj(dataDir, 51) === SEED_EJ51, "B: no other play was touched — plays 75 and 51 keep their exact enhance_json");
    const api = await (await fetch("http://127.0.0.1:8954/api/highlights")).json();
    const p71 = (api.highlights || api).find((h) => h.id === 71);
    assert(p71 && p71.poster_time === 2, "B: the API reports play 71's poster_time = 2 (was null)");
    assert(p71 && p71.poster_url.includes("poster-71.jpg?v=") && !p71.poster_url.includes(SEED_TOKEN), "B: the served poster URL carries a FRESH cache token (the R232 size:mtime bust) — the new poster replaces itself everywhere immediately");
    // ---- C. second boot: strict no-op ----
    var snapC = {
      posterMd5: md5(fs.readFileSync(posterAbs)),
      posterMtime: Math.round(fs.statSync(posterAbs).mtimeMs),
      precleanMd5: md5(fs.readFileSync(precleanAbs)),
      prerepickMd5: md5(fs.readFileSync(path.join(dataDir, "uploads", "poster-71-prerepick254.jpg"))),
      ej71: seedEj(dataDir, 71),
      vision: calls.vision, openai: calls.openai,
    };
  } finally {
    s1.child.kill("SIGKILL");
    await wait(400);
  }
  const s2 = await boot254(8954, dataDir);
  try {
    await wait(10000); // cross the 8s r227 backfill — a settled poster must not churn
    const posterAbs = path.join(dataDir, "uploads", "poster-71.jpg");
    assert(md5(fs.readFileSync(posterAbs)) === snapC.posterMd5 && Math.round(fs.statSync(posterAbs).mtimeMs) === snapC.posterMtime, "C: second boot leaves the poster byte- and mtime-identical (self-retired)");
    assert(seedEj(dataDir, 71) === snapC.ej71, "C: second boot leaves play 71's enhance_json exactly as the first boot left it");
    assert(md5(fs.readFileSync(path.join(dataDir, "uploads", "poster-71-preclean.jpg"))) === snapC.precleanMd5
      && md5(fs.readFileSync(path.join(dataDir, "uploads", "poster-71-prerepick254.jpg"))) === snapC.prerepickMd5, "C: the preserved frames (preclean + prerepick) are untouched by the second boot");
    assert(calls.vision === snapC.vision && calls.openai === snapC.openai, "C: the second boot made NO vision or fence-edit calls — nothing reprocessed");
  } finally {
    s2.child.kill("SIGKILL");
    await wait(400);
  }
}
visionStub.close();
openaiStub.close();

// ================= D. Chromium: the studio form =================
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "D: the headless Chromium shell is available");
const FIXTURE_IDS = [71, 75, 51, 50, 66, 77];
function buildFixtureD(dir) {
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  const src = new DatabaseSync(path.join(BACKUP, "highlighthype.db"), { readOnly: true });
  const rows = {};
  for (const id of FIXTURE_IDS) {
    rows[id] = src.prepare("SELECT * FROM highlights WHERE id=?").get(id);
    if (!rows[id]) throw new Error("backup missing play " + id);
    for (const f of [rows[id].media_url, rows[id].poster_url, rows[id].stream_url]) {
      if (!f) continue;
      const name = path.basename(String(f).split("?")[0]);
      const from = path.join(BACKUP, "uploads", name);
      if (fs.existsSync(from)) fs.copyFileSync(from, path.join(dir, "uploads", name));
    }
  }
  const entries = FIXTURE_IDS.flatMap((id) => src.prepare("SELECT * FROM contest_entries WHERE highlight_id=?").all(id));
  const votes = FIXTURE_IDS.flatMap((id) => src.prepare("SELECT * FROM votes WHERE highlight_id=?").all(id));
  src.close();
  const db = new DatabaseSync(path.join(dir, "highlighthype.db"));
  const cols = Object.keys(rows[FIXTURE_IDS[0]]);
  const ins = db.prepare(`INSERT INTO highlights (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`);
  for (const id of FIXTURE_IDS) { const r = rows[id]; ins.run(...cols.map((c) => r[c])); }
  if (entries.length) {
    const eCols = Object.keys(entries[0]);
    const eIns = db.prepare(`INSERT INTO contest_entries (${eCols.join(",")}) VALUES (${eCols.map(() => "?").join(",")})`);
    for (const e of entries) eIns.run(...eCols.map((c) => e[c]));
  }
  if (votes.length) {
    const vCols = Object.keys(votes[0]);
    const vIns = db.prepare(`INSERT INTO votes (${vCols.join(",")}) VALUES (${vCols.map(() => "?").join(",")})`);
    for (const v of votes) vIns.run(...vCols.map((c) => v[c]));
  }
  db.close();
}
const GAPFN = () => {
  const box = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY, el }; };
  return { box };
};
{
  const dirD = fs.mkdtempSync("/tmp/hh-r254d-");
  const bootD = async () => {
    const child = spawn(process.execPath, ["server.js"], {
      cwd: ROOT,
      env: { ...process.env, PORT: "8955", DATA_DIR: dirD, OPENAI_API_KEY: "", AI_VISION_API_KEY: "",
        HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
      stdio: "ignore",
    });
    for (let i = 0; i < 80; i++) {
      try { const r = await fetch("http://127.0.0.1:8955/api/health"); if (r.ok) return child; } catch { /* not up yet */ }
      await wait(250);
    }
    child.kill("SIGKILL");
    throw new Error("FAIL: the §D fixture server did not boot");
  };
  let child = await bootD(); // first boot creates the schema
  child.kill("SIGKILL"); await wait(400);
  buildFixtureD(dirD);
  child = await bootD();
  try {
    const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
    try {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" });
      const page = await ctx.newPage();
      await page.addInitScript(() => { try { localStorage.setItem("hh_a2hs_dismissed161", "1"); } catch { /* fine */ } });
      page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 160)));
      await page.goto("http://127.0.0.1:8955/", { waitUntil: "load", timeout: 60000 });
      await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
      await page.evaluate(() => window.openHypeFrame(71));
      await page.waitForFunction(() => { const s = document.querySelector("#hfStudio"); return !!s && s.offsetParent !== null; }, null, { timeout: 20000 });
      await page.waitForFunction(() => !!document.querySelector("#hfName").value, null, { timeout: 20000 });
      await page.waitForTimeout(1500);
      // No echoes render; heads carry their labels alone.
      const heads = await page.evaluate(() => {
        const txt = (sel) => { const el = document.querySelector(sel); return el ? el.textContent.replace(/\s+/g, " ").trim() : null; };
        return {
          echoEls: document.querySelectorAll(".hf-sec-v222").length,
          stateIds: ["hfRowPhotoState215", "hfRowBackTextState215", "hfRowDesignState246", "hfRowPlacementState215"].filter((id) => document.getElementById(id)).length,
          photo: txt("#hfRowPhoto215"), name: txt("#hfRowBackText215"), design: txt("#hfRowDesign246"),
          placement: txt("#hfRowPlacement215"),
          steps: [...document.querySelectorAll(".hf-sec-name260")].map((e) => e.textContent.trim()),
        };
      });
      assert(heads.echoEls === 0 && heads.stateIds === 0, "D: no selected-value echo renders anywhere in the studio form (no .hf-sec-v222 element, none of the four state spans)");
      assert(heads.photo === null && heads.name === null && heads.design === null && heads.placement === null && JSON.stringify(heads.steps) === JSON.stringify(["Choose your style", "Pick your lettering color", "Make it yours", "Hoodie color", "Choose your size"]),
        `D: each section head reads as its label alone — →258 (Studio v3): the Your moment head is GONE (photo === null — REMOVED-BY-SPEC) — →260 REMOVED-BY-SPEC: the row heads (Name on design / Design label / Print placement) are gone too; the pane's five step heads carry the mockup's titles (${JSON.stringify(heads)})`);
      // The gaps: ~12 now (Round 257's compact pass), 20 under
      // R254, 40 under R253. Round 256: the pairs follow the v2
      // shell — preview column → steps → buy card.
      const gaps = await page.evaluate((src) => {
        const G = eval("(" + src + ")")();
        return {
          garmentStyle: G.box(".hf-pane260").top - G.box(".hf-prev260").bottom,
          stylePers: G.box('[data-hf-step256="letter"]').top - G.box('[data-hf-step256="style"]').bottom,
          persLetter: G.box('[data-hf-step256="pers"]').top - G.box('[data-hf-step256="letter"]').bottom,
          letterHoodie: G.box('[data-hf-step256="hoodie"]').top - G.box('[data-hf-step256="pers"]').bottom,
          hoodieSize: G.box('[data-hf-step256="size"]').top - G.box('[data-hf-step256="hoodie"]').bottom,
          sizeFoot: G.box(".hf-pane-foot260").top - G.box('[data-hf-step256="size"]').bottom,
        };
      }, GAPFN.toString());
      for (const [k, v] of Object.entries(gaps))
        assert(v === 0, `D: studio boundary ${k} = ${v}px — →260: the pane is ONE card; its steps and foot sit flush, hairline-divided (the stacked ~12px rhythm of R257 and its predecessors is removed by spec with the mockup screen)`);
      // The form still completes to Review, rows intact.
      // →258 (Studio v3): entry composes the SAMPLE preview —
      // no strip, no frame pick, no freeze tap.
      await page.waitForFunction(() => typeof hfState !== "undefined" && hfState.frozen === true && !!hfState.printDataUrl, null, { timeout: 30000 });
      const frameTime = await page.evaluate(() => hfState.frameTime205);
      assert(frameTime === null || frameTime === undefined, "D: →258: no frame was ever picked in the configurator (frameTime205 stays null — the R254 strip pick is REMOVED-BY-SPEC)");
      assert(true, "D: →258: the sample preview composes on entry (frozen + print ready without any frame interaction)");
      await page.locator('#hfSizes [data-hf-size="YM"]').click();
      await page.locator("#hfReviewBtn215").click();
      await page.waitForFunction(() => !document.querySelector("#hfReview215").hidden, null, { timeout: 15000 });
      assert(true, "D: the form completes to the Review screen (size tapped, Review tapped)");
      const review = await page.evaluate(() => ({
        size: document.querySelector("#hfReviewSize206").textContent,
        placement: document.querySelector("#hfReviewPlacement206").textContent,
        back: document.querySelector("#hfReviewBack206").textContent,
      }));
      assert(review.size.length > 0 && review.placement === "Back print" && review.back.length > 0, `D: the Review summary rows carry the order (${JSON.stringify(review)}) — Round 256 kept the rows and added its own around them`);
      await ctx.close();
    } finally {
      await browser.close();
    }
  } finally {
    child.kill("SIGKILL");
    fs.rmSync(dirD, { recursive: true, force: true });
  }
}
fs.rmSync(fixDir, { recursive: true, force: true });

console.log(`\ntest-r254: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

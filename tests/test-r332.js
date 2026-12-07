/* Round 332 (2026-12-06): the Jaxon play poster re-pick —
   a guarded, self-retiring boot migration keyed by ONE
   re-keyable spec (R332_REPICK_SPEC in server.js). Built
   and first tested against the play-80 placeholder
   { 80, 20.283, 3.4 }, then RE-KEYED to the replacement
   play and re-run: { playId: 81, fromTime: 20.617,
   toTime: 3.3 }.
   The original play 80's smart-poster pick evidently ran
   against a wrong source (poster-80.jpg was a frame from
   a different game); play 80 was deleted and replaced by
   a corrected re-upload, play 81, whose fresh pick
   misfired the same way: poster_time 20.617 (Jaxon
   crossing home — the END of the play, not the swing),
   so the Round 223 feed start also opens the play ~20s
   in, past the swing. The migration supersedes the pick
   IN THE SLOT THAT OWNS IT (the Round 209 chosenTime
   first, else the Round 227 r227time record — the Round
   318 resolution), re-grabs the poster at the curated
   3.3s contact frame from the play's OWN enhanced media,
   and preserves the outgoing poster as
   poster-81-prerepick332.jpg. The re-grab moves the
   poster file's size:mtime, which moves the Round 232
   ?v= token.
   Fixture PINNED to the 2026-12-02 nightly (the test-r299
   rule) — the fixture has NO play 81, so:
     (A) a plain-fixture boot is a complete no-op for this
         migration (not-found log line, no poster-81.jpg,
         no r332 record anywhere, every settled poster_time
         exactly where the earlier rounds leave it);
     (B) a synthetic play 81 carrying the production-shaped
         bad pick (an r209 record with chosenTime 20.617,
         method blurdetect, an r227time initial record
         underneath) is re-picked: poster_time 3.3 in the
         payload, chosenTime moved in place (the rest of
         the r209 record stands), the r227time record
         untouched, an r332 marker written, the poster file
         re-grabbed (SSIM vs the 3.3s frame of the play's
         own media), the outgoing poster preserved, the
         ?v= token moved — and a second boot changes
         nothing;
     (C) a play 81 standing at any OTHER poster_time
         (7.25) is left strictly alone (never stomped);
     (D) a play 81 whose bad pick lives in the r227time
         slot (r209 kept-flat, chosenTime null) is
         re-picked through that slot (origin repick-r332);
     (E) the OBSERVED feed start, measured in a real
         browser (Playwright/Chromium, phone viewport):
         the same synthetic bad pick served by the R331
         tree (no migration) opens the Watch feed deep in
         the play (measured ≈20.7s at the stored 20.617 —
         Chromium's fastSeek lands on the target; Emil's
         iPhone showed ~16 because WebKit's fastSeek
         settles on a keyframe at-or-before the target);
         served by THIS tree after the migration, the feed
         opens at the swing (≤3.3s + a frame of settle;
         on WebKit it settles on the head keyframe, 0s).
         The landing is captured inside the 'seeked'
         handler — a poll-based read runs +0.07–0.08s of
         playback overshoot into the number.
   Rig: the server boots from THIS tree with DATA_DIR = a
   COPY of the pinned nightly (DB + uploads), the pipeline
   stages off (HH_NO_*), API keys blanked, OWNER_TOKEN set,
   mail captured — the test-r318/r331 shape. The synthetic
   media is a generated 30s testsrc2 clip (every second
   visually distinct, so SSIM separates the frames; stock
   libx264 keyframes every 250 frames ≈ 8.33s, the same
   GOP shape the production encodes carry — no -g is set
   anywhere in server.js).
   Run from the tree root:  node tests/test-r332.js */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { spawn, execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9332;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r332-owner-token";
const SPEC = { playId: 81, fromTime: 20.617, toTime: 3.3 };
const MEDIA_NAME = "r332-81-enhanced-upscaled.mp4";

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function get(p, token) {
  return new Promise((resolve, reject) => {
    const req = http.request(BASE + p, { method: "GET", headers: token ? { "x-owner-token": token } : {} }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString("utf8") }));
    });
    req.on("error", reject); req.end();
  });
}
const run = (bin, args) => new Promise((resolve) => execFile(bin, args, { maxBuffer: 32 * 1024 * 1024 }, (err, stdout, stderr) => resolve({ err, stdout: String(stdout || ""), stderr: String(stderr || "") })));
async function grabFrame(file, t, out) {
  const r = await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", String(t), "-i", file, "-frames:v", "1", "-q:v", "3", "-y", out]);
  return !r.err && fs.existsSync(out);
}
async function ssim(a, b) {
  /* Scale-normalized, the test-r318 shape: the poster
     pipeline may resize, so b is scaled to a's dims. */
  const pr = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", a]);
  const dims = (pr.stdout.trim().split(",").map(Number) || []);
  if (!(dims[0] > 0 && dims[1] > 0)) return 0;
  const r = await run("ffmpeg", ["-hide_banner", "-i", a, "-i", b, "-filter_complex", `[1:v]scale=${dims[0]}:${dims[1]}[b];[0:v][b]ssim`, "-f", "null", "-"]);
  const m = r.stderr.match(/All:([\d.]+)/); return m ? parseFloat(m[1]) : 0;
}
const sha = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const sigOf = (file) => { const st = fs.statSync(file); return `${st.size}-${Math.round(st.mtimeMs)}`; };
function effPosterTime(ej) {
  const ct = ej && ej.r209 ? Number(ej.r209.chosenTime) : NaN;
  if (Number.isFinite(ct) && ct > 0) return ct;
  const t227 = ej && ej.r227time ? Number(ej.r227time.t) : NaN;
  if (Number.isFinite(t227) && t227 > 0) return t227;
  return null;
}

function bootServerAt(cwd, port, dataDir, tmpRoot) {
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(port), DATA_DIR: dataDir, OWNER_TOKEN: OWNER,
    SMTP_USER: "r332@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    ANTHROPIC_API_KEY: "", OPENAI_API_KEY: "", HH_AVATAR_API_KEY: "",
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; srv.stdout.on("data", (d) => { log += d; }); srv.stderr.on("data", (d) => { log += d; });
  console.log(`    (server pid ${srv.pid})`);
  return { srv, log: () => log };
}
function bootServer(dataDir, tmpRoot) { return bootServerAt(ROOT, PORT, dataDir, tmpRoot); }
async function killServer(srv) {
  if (!srv || srv.exitCode !== null) return;
  const pid = srv.pid;
  try { srv.kill("SIGKILL"); } catch {}
  await new Promise((r) => { srv.once("exit", r); setTimeout(r, 5000); });
  console.log(`    (server pid ${pid} killed)`);
}
async function waitUpUrl(url) {
  for (let i = 0; i < 90; i++) {
    const up = await new Promise((resolve) => { http.get(url, (res) => { res.resume(); resolve(res.statusCode === 200); }).on("error", () => resolve(false)); });
    if (up) return true;
    await sleep(500);
  }
  throw new Error("server did not come up at " + url);
}
async function waitUp(log) {
  for (let i = 0; i < 90; i++) { try { const r = await get("/api/highlights"); if (r.status === 200) return true; } catch {} await sleep(500); }
  throw new Error("server did not come up. Log tail:\n" + log().slice(-2500));
}
/* Case E's browser measurement: open the Watch feed at the
   synthetic play in a real Chromium (phone viewport) and
   record where the video element's playhead LANDS once the
   Round 223 poster-start logic (feedSeekPoster223) has run
   — the OBSERVED start, as opposed to the stored
   poster_time the slide's data-feed-poster-time carries. */
async function measureFeedLanding(baseUrl) {
  const os = await import("node:os");
  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(baseUrl + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
    let opened = false;
    for (let i = 0; i < 60 && !opened; i++) {
      opened = await page.evaluate((id) => {
        if (typeof window.openFeed189 !== "function") return false;
        try { window.openFeed189([id], id, null); } catch (e) { return false; }
        return !!document.querySelector(`[data-feed-slide="${id}"] video`);
      }, SPEC.playId).catch(() => false);
      if (!opened) await sleep(1500);
    }
    if (!opened) return { err: "feed slide never opened" };
    return await page.evaluate(async (id) => {
      const slide = document.querySelector(`[data-feed-slide="${id}"]`);
      const v = slide && slide.querySelector("video");
      if (!v) return { err: "no video in slide" };
      const attr = slide.getAttribute("data-feed-poster-time");
      /* The landing is captured synchronously inside the
         'seeked' handler (and the video paused there), so
         the read is the seek's own result — not the target
         plus however much playback accrued before a poll
         noticed. (A poll-based read measured +0.07–0.08s
         of overshoot on both legs of the first run.) */
      let seekedAt = null;
      v.addEventListener("seeked", () => { if (seekedAt === null) { seekedAt = v.currentTime; try { v.pause(); } catch (e) {} } });
      try { const q = v.play(); if (q && q.catch) q.catch(() => {}); } catch (e) {}
      const t0 = Date.now();
      let landing = null;
      while (Date.now() - t0 < 30000) {
        if (seekedAt !== null) { landing = seekedAt; break; }
        if (!v.seeking && v.readyState >= 1 && v.currentTime > 1.0) { landing = v.currentTime; break; }
        await new Promise((r) => setTimeout(r, 100));
      }
      /* Sought to the head keyframe (0) and held there: the
         playhead sitting at exactly 0 with metadata in IS
         the landing. */
      if (landing === null && !v.seeking && v.readyState >= 1 && v.currentTime === 0) landing = 0;
      return { attr, landing, seeked: seekedAt !== null, paused: v.paused, ct: v.currentTime, dur: v.duration };
    }, SPEC.playId);
  } finally { await browser.close().catch(() => {}); }
}
async function payload() { const r = await get("/api/highlights?division=all"); return (JSON.parse(r.body).highlights || []); }
async function waitForPlayTime(id, t, ms = 150000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try { const p = (await payload()).find((h) => h.id === id); if (p && p.poster_time === t) return p; } catch {}
    await sleep(1500);
  }
  return null;
}
async function waitForLog(log, needle, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (log().includes(needle)) return true; await sleep(500); }
  return false;
}
function freshCopy(tag) {
  const tmp = fs.mkdtempSync(path.join(ROOT, "..", `.hh-r332-${tag}-`));
  const dataDir = path.join(tmp, "data");
  fs.cpSync(NIGHTLY, dataDir, { recursive: true });
  return { tmp, dataDir };
}
/* Insert the synthetic play 81: play 51's row cloned (its
   settled stage stamps ride along, so no backfill stage
   adopts the play), with the media/poster/contact fields
   and the enhance_json replaced. ejR209/ejR227time shape
   the pick state. */
function insertPlay81(dataDir, ej) {
  const db = new DatabaseSync(path.join(dataDir, "highlighthype.db"));
  const src = db.prepare("SELECT * FROM highlights WHERE id=51").get();
  const row = { ...src, id: SPEC.playId, title: "Jaxon's Inside-the-Park Home Run", player_name: "Jaxon B",
    media_url: `/uploads/${MEDIA_NAME}`, stream_url: "", poster_url: `/uploads/poster-${SPEC.playId}.jpg`,
    media_hash: null, status: "approved", enhance_json: JSON.stringify(ej) };
  const cols = Object.keys(src);
  db.prepare(`INSERT INTO highlights (${cols.join(",")}) VALUES (${cols.map((c) => "@" + c).join(",")})`).run(row);
  db.close();
}
function readEj(dataDir, id) {
  const db = new DatabaseSync(path.join(dataDir, "highlighthype.db"), { readOnly: true });
  const r = db.prepare("SELECT enhance_json FROM highlights WHERE id=?").get(id);
  db.close();
  if (!r) return null;
  try { return JSON.parse(r.enhance_json || "{}") || {}; } catch { return {}; }
}
const R209_BAD_PICK = { at: "2026-12-06T20:03:00.000Z", origin: "backfill", status: "poster", peakTime: 20.9, chosenTime: SPEC.fromTime, method: "blurdetect", peak: 19.9, background: 2.1, candidates: 6, v: 213, window: [1.2, 24.0], tier: 2, transSteps: 7, lumaGate: 27.6, chosenBlur: 5.1, chosenLuma: 61 };

async function makeMedia(dataDir, posterAt) {
  const upDir = path.join(dataDir, "uploads");
  const mediaAbs = path.join(upDir, MEDIA_NAME);
  const r = await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=duration=30:size=640x360:rate=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-y", mediaAbs]);
  if (r.err) throw new Error("synthetic media generation failed: " + r.stderr.slice(-300));
  const posterAbs = path.join(upDir, `poster-${SPEC.playId}.jpg`);
  if (!(await grabFrame(mediaAbs, posterAt, posterAbs))) throw new Error("synthetic poster grab failed");
  return { upDir, mediaAbs, posterAbs };
}

async function main() {
  if (!fs.existsSync(path.join(NIGHTLY, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY);

  /* ---------- statics ---------- */
  console.log("— statics —");
  const serverSrc = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const indexSrc = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  ok(serverSrc.includes("R332_REPICK_SPEC = { playId: 81, fromTime: 20.617, toTime: 3.3 }"), "server carries the re-keyable R332_REPICK_SPEC (final key: play 81, 20.617 → 3.3)");
  ok(serverSrc.includes("r332RepickPoster332") && serverSrc.includes("repick-r332") && serverSrc.includes("prerepick332"), "server carries the r332 migration, its origin and its poster preservation");
  ok(indexSrc.includes("styles.css?v=336") && indexSrc.includes("app.js?v=336"), "pins are v332");

  /* ---------- fixture truth ---------- */
  console.log("— fixture truth (pristine pinned nightly) —");
  const fxDb = new DatabaseSync(path.join(NIGHTLY, "highlighthype.db"), { readOnly: true });
  const fxPoster = {};
  let fxHasTarget = false;
  for (const r of fxDb.prepare("SELECT id, enhance_json FROM highlights ORDER BY id").all()) {
    if (r.id === SPEC.playId) fxHasTarget = true;
    let ej = {}; try { ej = r.enhance_json ? JSON.parse(r.enhance_json) : {}; } catch {}
    fxPoster[r.id] = effPosterTime(ej);
  }
  fxDb.close();
  ok(!fxHasTarget, "fixture truth: the pinned nightly has no play 81 (the migration's no-op case is the fixture's own)");

  /* ---------- (A) plain fixture: complete no-op ---------- */
  console.log("— (A) plain fixture boot —");
  {
    const { tmp, dataDir } = freshCopy("a");
    const upDir = path.join(dataDir, "uploads");
    const { srv, log } = bootServer(dataDir, tmp);
    try {
      await waitUp(log);
      ok(await waitForLog(log, `[r332] play ${SPEC.playId}: not found — poster re-pick skipped`, 30000), "A: the migration logs its not-found skip on a database without the play");
      /* Let the earlier rounds' re-picks settle, then compare
         the whole board's poster_times against the settled
         end state the earlier suites pin (75→15 via r316+
         r323, 71→5 via r318+r319, 66→17.5, 51→7.75) and the
         fixture values everywhere else. */
      const settled = { 75: 15.0, 71: 5.0, 66: 17.5, 51: 7.75 };
      let settledOk = false;
      for (let i = 0; i < 60 && !settledOk; i++) {
        const plays = await payload();
        settledOk = Object.entries(settled).every(([id, t]) => { const p = plays.find((h) => h.id === Number(id)); return p && p.poster_time === t; });
        if (!settledOk) await sleep(2000);
      }
      ok(settledOk, "A: the earlier rounds' re-picks settle exactly as their own suites pin them");
      const plays = await payload();
      let othersOk = true;
      for (const h of plays) { if (!(h.id in settled) && (h.poster_time ?? null) !== (fxPoster[h.id] ?? null)) { othersOk = false; console.log(`    play ${h.id}: poster_time ${h.poster_time} != fixture ${fxPoster[h.id]}`); } }
      ok(othersOk, "A: no other play's poster_time moved on the plain fixture");
      ok(!fs.existsSync(path.join(upDir, `poster-${SPEC.playId}.jpg`)), "A: no poster-81.jpg was created");
      ok(!fs.readdirSync(upDir).some((f) => f.includes("prerepick332")), "A: no prerepick332 preservation file was created");
    } finally { await killServer(srv); }
    const db = new DatabaseSync(path.join(dataDir, "highlighthype.db"), { readOnly: true });
    const marked = db.prepare("SELECT COUNT(*) AS n FROM highlights WHERE enhance_json LIKE '%\"r332\"%'").get();
    db.close();
    ok(marked.n === 0, "A: no row in the database carries an r332 record");
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  /* ---------- (B) the production-shaped bad pick (r209 owns it) ---------- */
  console.log("— (B) synthetic play 81: r209 chosenTime 20.617 —");
  {
    const { tmp, dataDir } = freshCopy("b");
    const { upDir, mediaAbs, posterAbs } = await makeMedia(dataDir, SPEC.fromTime);
    insertPlay81(dataDir, { r209: { ...R209_BAD_PICK }, r227time: { t: 6.5, origin: "initial", at: "2026-12-06T20:01:56.000Z" } });
    const preSig = sigOf(posterAbs), preHash = sha(posterAbs);
    const refNew = path.join(tmp, "ref-3.3.jpg"), refOld = path.join(tmp, "ref-20.617.jpg");
    await grabFrame(mediaAbs, SPEC.toTime, refNew); await grabFrame(mediaAbs, SPEC.fromTime, refOld);
    const { srv, log } = bootServer(dataDir, tmp);
    let afterSig = null;
    try {
      await waitUp(log);
      const p = await waitForPlayTime(SPEC.playId, SPEC.toTime);
      ok(!!p, `B: play 81's payload poster_time settles at ${SPEC.toTime} (the curated contact frame)`);
      /* Phase 1 (the record) is what moves poster_time; the
         phase-2 grab lands behind the other migrations' grabs
         on the shared ffmpeg serializer. Every file assertion
         below waits for the grab's own log line, so nothing
         reads the poster mid-encode. */
      ok(await waitForLog(log, `[r332] play ${SPEC.playId}: poster re-grabbed at ${SPEC.toTime}s`, 150000), `B: phase 2 completes — the poster is re-grabbed at ${SPEC.toTime}s`);
      const pLive = (await payload()).find((h) => h.id === SPEC.playId);
      if (pLive) {
        const vTok = (String(pLive.poster_url || "").match(/v=([\d-]+)/) || [])[1] || "";
        ok(!!vTok && vTok !== preSig && vTok === sigOf(posterAbs), `B: the ?v= token moved with the re-grab (was ${preSig}, now ${vTok})`);
      } else ok(false, "B: play 81 still present in the payload after the re-grab");
      afterSig = sigOf(posterAbs);
      ok(sha(posterAbs) !== preHash, "B: the poster file itself changed");
      const sNew = await ssim(posterAbs, refNew), sOld = await ssim(posterAbs, refOld);
      ok(sNew > 0.9, `B: poster-81.jpg is the ${SPEC.toTime}s frame of the play's own media (SSIM ${sNew.toFixed(3)})`);
      ok(sOld < sNew && sOld < 0.9, `B: poster-81.jpg is no longer the ${SPEC.fromTime}s frame (SSIM ${sOld.toFixed(3)})`);
      const preserved = path.join(upDir, `poster-${SPEC.playId}-prerepick332.jpg`);
      ok(fs.existsSync(preserved), "B: the outgoing poster is preserved as poster-81-prerepick332.jpg");
      if (fs.existsSync(preserved)) { const sP = await ssim(preserved, refOld); ok(sP > 0.9, `B: the preserved poster is the outgoing ${SPEC.fromTime}s frame (SSIM ${sP.toFixed(3)})`); }
      ok(await waitForLog(log, `[r332] play ${SPEC.playId} poster re-pick: r209 ${SPEC.fromTime} → ${SPEC.toTime} (repick-r332)`, 10000), "B: the boot log records the r209-slot re-pick");
    } finally { await killServer(srv); }
    const ej = readEj(dataDir, SPEC.playId);
    ok(ej && ej.r209 && ej.r209.chosenTime === SPEC.toTime, `B: r209.chosenTime now stands at ${SPEC.toTime} — the smart pick superseded in its own slot`);
    ok(ej && ej.r209 && ej.r209.method === "blurdetect" && ej.r209.peakTime === 20.9 && ej.r209.candidates === 6, "B: the rest of the r209 evaluation record stands untouched");
    ok(ej && ej.r227time && ej.r227time.t === 6.5 && ej.r227time.origin === "initial", "B: the r227time record underneath is untouched (the r209 slot owned the time)");
    ok(ej && ej.r332 && ej.r332.origin === "repick-r332" && ej.r332.t === SPEC.toTime && ej.r332.from === SPEC.fromTime && ej.r332.field === "r209.chosenTime", `B: the r332 marker records the supersede (from ${SPEC.fromTime}, field r209.chosenTime)`);
    /* Second boot: a strict no-op. */
    const boot2 = bootServer(dataDir, tmp);
    try {
      await waitUp(boot2.log);
      const p2 = (await payload()).find((h) => h.id === SPEC.playId);
      ok(p2 && p2.poster_time === SPEC.toTime, `B: second boot — poster_time stands at ${SPEC.toTime}`);
      await sleep(6000);
      ok(sigOf(posterAbs) === afterSig, "B: second boot — the poster file is NOT re-grabbed (sig unchanged)");
      ok(!boot2.log().includes(`[r332] play ${SPEC.playId} poster re-pick:`), "B: second boot — the migration does not re-fire");
    } finally { await killServer(boot2.srv); }
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  /* ---------- (C) any other value: never stomped ---------- */
  console.log("— (C) synthetic play 81 standing at 7.25 —");
  {
    const { tmp, dataDir } = freshCopy("c");
    const { posterAbs } = await makeMedia(dataDir, 7.25);
    insertPlay81(dataDir, { r209: { ...R209_BAD_PICK, chosenTime: 7.25 }, r227time: { t: 6.5, origin: "initial", at: "2026-12-06T20:01:56.000Z" } });
    const preHash = sha(posterAbs);
    const { srv, log } = bootServer(dataDir, tmp);
    try {
      await waitUp(log);
      ok(await waitForLog(log, "re-pick skipped, never stomped", 30000), "C: the migration logs its never-stomp skip");
      const p = (await payload()).find((h) => h.id === SPEC.playId);
      ok(p && p.poster_time === 7.25, "C: poster_time stands at 7.25, untouched");
      ok(sha(posterAbs) === preHash, "C: the poster file is untouched");
      ok(!fs.existsSync(path.join(dataDir, "uploads", `poster-${SPEC.playId}-prerepick332.jpg`)), "C: no preservation file was made");
    } finally { await killServer(srv); }
    const ej = readEj(dataDir, SPEC.playId);
    ok(ej && ej.r209 && ej.r209.chosenTime === 7.25 && !ej.r332, "C: the records stand exactly as inserted (no r332 marker)");
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  /* ---------- (D) the bad pick in the r227time slot ---------- */
  console.log("— (D) synthetic play 81: r227time owns 20.617 (r209 kept-flat) —");
  {
    const { tmp, dataDir } = freshCopy("d");
    const { mediaAbs, posterAbs } = await makeMedia(dataDir, SPEC.fromTime);
    insertPlay81(dataDir, {
      r209: { at: "2026-12-06T20:03:00.000Z", origin: "backfill", status: "kept-flat", peakTime: null, chosenTime: null, method: null, peak: null, background: null, candidates: 0, v: 213 },
      r227time: { t: SPEC.fromTime, origin: "initial", at: "2026-12-06T20:01:56.000Z" },
    });
    const refNew = path.join(tmp, "ref-3.3.jpg");
    await grabFrame(mediaAbs, SPEC.toTime, refNew);
    const { srv, log } = bootServer(dataDir, tmp);
    try {
      await waitUp(log);
      const p = await waitForPlayTime(SPEC.playId, SPEC.toTime);
      ok(!!p, `D: play 81's payload poster_time settles at ${SPEC.toTime} through the r227time slot`);
      ok(await waitForLog(log, `[r332] play ${SPEC.playId}: poster re-grabbed at ${SPEC.toTime}s`, 150000), `D: phase 2 completes — the poster is re-grabbed at ${SPEC.toTime}s`);
      const sNew = await ssim(posterAbs, refNew);
      ok(sNew > 0.9, `D: poster-81.jpg is the ${SPEC.toTime}s frame (SSIM ${sNew.toFixed(3)})`);
      ok(await waitForLog(log, `[r332] play ${SPEC.playId} poster re-pick: r227time ${SPEC.fromTime} → ${SPEC.toTime} (repick-r332)`, 10000), "D: the boot log records the r227time-slot re-pick");
    } finally { await killServer(srv); }
    const ej = readEj(dataDir, SPEC.playId);
    ok(ej && ej.r227time && ej.r227time.t === SPEC.toTime && ej.r227time.origin === "repick-r332" && ej.r227time.prevOrigin === "initial", `D: r227time moved to ${SPEC.toTime} with origin repick-r332 (prevOrigin initial)`);
    ok(ej && ej.r209 && (ej.r209.chosenTime === null || ej.r209.chosenTime === undefined), "D: the kept-flat r209 record is untouched (chosenTime still null)");
    ok(ej && ej.r332 && ej.r332.field === "r227time", "D: the r332 marker names the r227time field");
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  /* ---------- (E) the OBSERVED feed start, in a real browser ---------- */
  console.log("— (E) observed Watch-feed start (Playwright, phone viewport) —");
  {
    const R331_TREE = path.join(ROOT, "..", "highlighthype-deploy-r331");
    ok(fs.existsSync(path.join(R331_TREE, "server.js")), "E: the R331 tree (the pre-fix code) is available for the before measurement");
    /* BEFORE: the R331 server (no r332 migration) on a fresh
       synthetic bad-pick copy — the stored 20.617 stands, and
       the browser shows where the feed actually starts. */
    {
      const { tmp, dataDir } = freshCopy("ebefore");
      await makeMedia(dataDir, SPEC.fromTime);
      insertPlay81(dataDir, { r209: { ...R209_BAD_PICK }, r227time: { t: 6.5, origin: "initial", at: "2026-12-06T20:01:56.000Z" } });
      const port = 9334, base = `http://127.0.0.1:${port}`;
      const { srv } = bootServerAt(R331_TREE, port, dataDir, tmp);
      try {
        await waitUpUrl(base + "/api/highlights");
        const m = await measureFeedLanding(base);
        console.log(`    before: ${JSON.stringify(m)}`);
        ok(m && !m.err && Number(m.attr) === SPEC.fromTime, `E-before: the slide carries the stored bad pick (data-feed-poster-time=${m && m.attr})`);
        ok(m && typeof m.landing === "number" && m.landing > 10, `E-before: the OBSERVED feed start lands deep in the play (${m && typeof m.landing === "number" ? m.landing.toFixed(2) + "s" : "unmeasured"}) — the defect Emil reported (stored ${SPEC.fromTime}; Chromium's fastSeek lands on the target itself, his iPhone showed ~16 because WebKit's fastSeek settles on a keyframe at-or-before the target — either way the start sits ~17 seconds past the swing at ${SPEC.toTime}s)`);
      } finally { await killServer(srv); }
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    /* AFTER: this tree's server — the migration fires at
       boot, then the identical measurement. */
    {
      const { tmp, dataDir } = freshCopy("eafter");
      await makeMedia(dataDir, SPEC.fromTime);
      insertPlay81(dataDir, { r209: { ...R209_BAD_PICK }, r227time: { t: 6.5, origin: "initial", at: "2026-12-06T20:01:56.000Z" } });
      const { srv, log } = bootServer(dataDir, tmp);
      try {
        await waitUp(log);
        ok(!!(await waitForPlayTime(SPEC.playId, SPEC.toTime)), `E-after: the migration settles poster_time at ${SPEC.toTime} before the browser measurement`);
        const m = await measureFeedLanding(BASE);
        console.log(`    after: ${JSON.stringify(m)}`);
        ok(m && !m.err && Number(m.attr) === SPEC.toTime, `E-after: the slide carries the curated time (data-feed-poster-time=${m && m.attr})`);
        ok(m && typeof m.landing === "number" && m.landing <= SPEC.toTime + 0.15, `E-after: the OBSERVED feed start lands at ${m && typeof m.landing === "number" ? m.landing.toFixed(2) + "s" : "unmeasured"} — at the swing (≤ ${SPEC.toTime}s + a frame of seek settle; on WebKit the same seek settles on the keyframe at-or-before ${SPEC.toTime} — the head keyframe — so the swing is never skipped there either)`);
      } finally { await killServer(srv); }
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  console.log(`\n== test-r332: ${pass} passed, ${fail} failed ==`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error("SUITE ERROR:", e && e.message); process.exit(1); });

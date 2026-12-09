/* Round 319 test — "Upload a Hype" template cuts (Emil's
   design, approved 2026-12-04): the upload flow gains Pick a
   style → Mark the big moment → Preview → Submit; the cut
   renders async on the existing ffmpeg pipeline ONLY once the
   play is approved; My Plays re-cuts replace.
   Coverage:
   (0) statics — server/client/index/styles carry the round.
   (1) the beats registry endpoint (a fixture beat synthesized
       by this suite: silence until its 6s drop, then a 440Hz
       tone at 0.6 — the drop/duck measurements below key on
       exactly that shape).
   (2) an upload WITH cut fields stores the request as 'queued'
       and renders NOTHING while the play is pending.
   (3) approval releases the render: a real 720×1280 MP4 of the
       planned duration; the stakes line is present in an early
       frame and absent at the moment frame; the end card is
       the reference card (black, gold wordmark pixels); the
       public payload carries the ready cut; voting still works.
   (4) beat alignment + ducking, measured on a SILENT source:
       pre-drop RMS ≈ 0, the drop lands on the marked moment,
       the reaction window sits at the ducked level.
   (5) Keep Original sound: the play's own tone survives at
       level with no beat in the mix.
   (6) My Plays re-cut: wrong guardian 403, bad template 400,
       Run It Back replaces the cut (duration = full + slowed
       replay + card, cut_url changes).
   (7) My First: the title card frame carries the typed text
       (black card, bright text pixels), duration = title +
       window + card.
   (8) samples are excluded from cuts (owner sample-flag flip
       on a live play → the endpoint refuses in plain words).
   (9) a no-cut-fields upload behaves exactly as before: no
       request stored, no file, payload silent.
   (10) the browser: the play detail renders the finished cut;
       the upload block appears on a video pick with the silent
       defaults standing (Clutch + original sound); a UI submit
       with NO cut interaction stores the default request; the
       scrubber writes the hidden moment field; the style seg
       writes the hidden template field and swaps the stakes
       row; Preview starts the simulated playback at the
       window's start.
   Fixture PINNED to the 2026-12-02 nightly (the test-r299
   rule). Rig mirrors test-r317's env (pipeline stages off
   except the stream stage) plus HH_BEATS_DIR319 pointing at
   this suite's synthesized registry. Run from the hosting
   tree root: node tests/test-r319.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn, execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9019;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r319-owner-token";
const GUARD = "cut319@example.com";
let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(method, p, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = body != null ? (typeof body === "string" ? body : JSON.stringify(body)) : null;
    const r = http.request(BASE + p, { method, headers: { ...(data ? { "content-type": "application/json", "content-length": Buffer.byteLength(data) } : {}), ...headers } }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => { const t = Buffer.concat(chunks).toString("utf8"); let j = null; try { j = JSON.parse(t); } catch {} resolve({ status: res.statusCode, body: j, text: t }); });
    });
    r.on("error", reject); if (data) r.write(data); r.end();
  });
}
const jget = (p, headers) => req("GET", p, null, headers);
const jpost = (p, body, headers) => req("POST", p, body, headers);
const run = (bin, args, opts = {}) => new Promise((resolve) => execFile(bin, args, { maxBuffer: 64 * 1024 * 1024, ...opts }, (err, stdout, stderr) => resolve({ err, stdout, stderr: String(stderr || "") })));
const runBuf = (bin, args) => run(bin, args, { encoding: "buffer" });
async function probeDur(file) { const r = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]); return parseFloat(r.stdout.trim()) || 0; }
async function probeDims(file) { const r = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file]); const [w, h] = r.stdout.trim().split(",").map(Number); return { w, h }; }
async function frameGray(file, t) {
  const r = await runBuf("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", String(t), "-i", file, "-frames:v", "1", "-vf", "format=gray", "-f", "rawvideo", "-"]);
  const buf = r.stdout; if (!buf || !buf.length) return { mean: -1, bright: -1 };
  let sum = 0, bright = 0; for (let i = 0; i < buf.length; i++) { sum += buf[i]; if (buf[i] > 200) bright++; }
  return { mean: sum / buf.length, bright: bright / buf.length };
}
async function frameGold(file, t) {
  const r = await runBuf("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", String(t), "-i", file, "-frames:v", "1", "-vf", "format=rgb24", "-f", "rawvideo", "-"]);
  const buf = r.stdout; if (!buf || !buf.length) return 0;
  let gold = 0; for (let i = 0; i + 2 < buf.length; i += 3) { if (buf[i] > 150 && buf[i + 1] > 100 && buf[i + 2] < 95) gold++; }
  return gold;
}
async function audioRms(file, t0, t1) {
  const r = await runBuf("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", file, "-ss", String(t0), "-t", String(t1 - t0), "-vn", "-ac", "1", "-ar", "8000", "-f", "f32le", "-"]);
  const buf = r.stdout; if (!buf || buf.length < 4) return -1;
  const n = Math.floor(buf.length / 4); let sum = 0;
  for (let i = 0; i < n; i++) { const v = buf.readFloatLE(i * 4); sum += v * v; }
  return Math.sqrt(sum / n);
}
async function upload(fields, filePath) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, String(v));
  if (filePath) fd.append("file", new Blob([fs.readFileSync(filePath)], { type: "video/mp4" }), path.basename(filePath));
  const r = await fetch(BASE + "/api/highlights", { method: "POST", body: fd });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r319-"));
fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
const dbPath = path.join(tmpRoot, "highlighthype.db");
/* The read helper retries the "database is locked" signature:
   on this VM (1.5 shared CPUs) a render-completion write can
   hold the DB for a beat, and a bare read throws SQLITE_BUSY —
   the documented environment-signature family (see R318-NOTES),
   not an app defect. */
const dbq = (sql, ...args) => {
  let lastErr = null;
  for (let i = 0; i < 6; i++) {
    try { const d = new DatabaseSync(dbPath, { readOnly: true }); const r = d.prepare(sql).get(...args); d.close(); return r; }
    catch (e) { lastErr = e; if (!/locked/i.test(e.message || "")) throw e; const u = Date.now() + 700; while (Date.now() < u) {} }
  }
  throw lastErr;
};
const upDir = path.join(tmpRoot, "uploads");

/* ---------- suite-synthesized media ---------- */
const work = path.join(tmpRoot, "work"); fs.mkdirSync(work, { recursive: true });
const beatsDir = path.join(tmpRoot, "beats"); fs.mkdirSync(beatsDir, { recursive: true });
const CLIPS = {
  dark: path.join(work, "clip-dark.mp4"),
  tone: path.join(work, "clip-tone.mp4"),
  silent: path.join(work, "clip-silent.mp4"),
  tone2: path.join(work, "clip-tone2.mp4"),
  short: path.join(work, "clip-short.mp4"),
  long: path.join(work, "clip-long.mp4"),
};
async function makeMedia() {
  const ff = async (args) => { const r = await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args]); if (r.err) throw new Error("ffmpeg synth failed: " + r.stderr.slice(-200)); };
  await ff(["-f", "lavfi", "-i", "color=c=0x181818:size=640x360:rate=30:duration=12", "-f", "lavfi", "-i", "aevalsrc=0.5*sin(2*PI*300*t):d=12", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", CLIPS.dark]);
  await ff(["-f", "lavfi", "-i", "testsrc2=size=640x360:rate=30:duration=12", "-f", "lavfi", "-i", "aevalsrc=0.5*sin(2*PI*300*t):d=12", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", CLIPS.tone]);
  await ff(["-f", "lavfi", "-i", "testsrc2=size=640x360:rate=30:duration=12", "-c:v", "libx264", "-pix_fmt", "yuv420p", CLIPS.silent]);
  await ff(["-f", "lavfi", "-i", "testsrc2=size=640x360:rate=30:duration=12", "-f", "lavfi", "-i", "aevalsrc=0.5*sin(2*PI*400*t):d=12", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", CLIPS.tone2]);
  await ff(["-f", "lavfi", "-i", "testsrc2=size=640x360:rate=30:duration=3", "-f", "lavfi", "-i", "aevalsrc=0.5*sin(2*PI*300*t):d=3", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", CLIPS.short]);
  await ff(["-f", "lavfi", "-i", "testsrc2=size=640x360:rate=30:duration=30", "-f", "lavfi", "-i", "aevalsrc=0.45*sin(2*PI*350*t):d=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", CLIPS.long]);
  await ff(["-f", "lavfi", "-i", "aevalsrc=0.6*sin(2*PI*440*t)*gt(t\\,6):d=20", "-c:a", "libmp3lame", path.join(beatsDir, "testbeat.mp3")]);
  fs.writeFileSync(path.join(beatsDir, "beats.json"), JSON.stringify([{ id: "testbeat", name: "Test Beat", file: "testbeat.mp3", drop: 6 }]));
}
async function pollCut(id, timeoutMs = 240000) {
  const t0 = Date.now();
  for (;;) {
    const row = dbq("SELECT cut_status, cut_url FROM highlights WHERE id=?", id);
    if (row && (row.cut_status === "ready" || row.cut_status === "failed")) return row;
    if (Date.now() - t0 > timeoutMs) return row;
    await sleep(3000);
  }
}

let child = null;
try {
  await makeMedia();
  child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r319-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", HH_BEATS_DIR319: beatsDir, OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverLog = "";
  child.stdout.on("data", (d) => { serverLog += d; });
  child.stderr.on("data", (d) => { serverLog += d; });
  for (let i = 0; i < 90; i++) { try { const h = await jget("/api/health"); if (h.status === 200) break; } catch {} await sleep(500); }

  /* ---------- (0) statics ---------- */
  console.log("— (0) statics —");
  const server = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  for (const s of ["CUT319_TEMPLATES", "r319SanitizeCutRequest", "r319BuildCutNow", "r319MaybeStartCut", "r319Beats", '"/api/cuts/beats"', "cutMatch319", "ADD COLUMN cut_status", "r319BootScan319", "r319Repick71Correction319", "repick-r319"])
    ok(server.includes(s), `server carries ${s}`);
  for (const s of ["wireCutControls319", "cutControlsHtml319", "cutRowHtml319", "cutDetailHtml319", "openCutEditor319", "shareCut319", "Make a template cut", "armCutPoll319"])
    ok(appJs.includes(s), `app.js carries ${s}`);
  ok(index.includes('id="cutBlock319"') && index.includes('name="cutTemplate"') && index.includes('name="cutMoment"'), "the upload form carries the cut block + hidden fields");
  ok(index.includes("styles.css?v=337") && index.includes("app.js?v=337"), "pins are v319");
  ok(css.includes(".cut-block319") && css.includes(".mine-cut319") && css.includes(".cut-detail319"), "styles carry the 319 cut classes");

  /* ---------- (1) beats registry ---------- */
  console.log("— (1) beats registry —");
  const beatsRes = await jget("/api/cuts/beats");
  ok(beatsRes.status === 200 && (beatsRes.body.beats || []).some((b) => b.id === "testbeat" && b.drop === 6), "GET /api/cuts/beats lists the fixture beat with its drop point");

  /* ---------- (11) the play-71 poster correction (the R318 post-deploy fix) ----------
     The fixture's play 71 starts at the pre-R318 state
     (2.0s, repick-r254); R318's own migration takes it to
     19.5/repick-r318 at this boot, and the correction —
     on its 12s timer, after R318's grabs settle — must
     then take it to 5.0/repick-r319 and preserve the
     outgoing poster. The fixture footage differs from
     production's, so the guard and the records are what
     is asserted here, never the visual. */
  console.log("— (11) play 71 poster correction —");
  const eff71 = () => { const r = dbq("SELECT enhance_json FROM highlights WHERE id=71"); let ej = {}; try { ej = JSON.parse(r.enhance_json || "{}"); } catch {} const ct = ej.r209 ? Number(ej.r209.chosenTime) : NaN; if (Number.isFinite(ct) && ct > 0) return { slot: "r209", t: ct, origin: null, r227: ej.r227time || null }; return { slot: ej.r227time ? "r227time" : null, t: ej.r227time ? Number(ej.r227time.t) : null, origin: ej.r227time ? ej.r227time.origin : null, r227: ej.r227time || null }; };
  let corr = eff71();
  for (let i = 0; i < 45 && !(corr.origin === "repick-r319" && corr.t === 5); i++) { await sleep(2000); corr = eff71(); }
  ok(corr.origin === "repick-r319" && corr.t === 5, `the correction applies on the R318 state (effective ${corr.t}s, origin ${corr.origin})`);
  ok(fs.existsSync(path.join(upDir, "poster-71-prerepick319.jpg")), "the outgoing poster is preserved as poster-71-prerepick319.jpg");

  /* ---------- (2) upload with a cut request: stored, not rendered ---------- */
  console.log("— (2) the request rides the upload; approval gates the render —");
  const up1 = await upload({ title: "Cutkid's Dark Play", playerName: "Cutkid A", sport: "baseball", division: "boys", guardianConsent: "1", notifyEmail: GUARD, contestOptin: "0", category: "plays", cutTemplate: "clutch", cutMoment: "8", cutBeat: "testbeat", cutStakes: "ZZ STAKES LINE", cutFullClip: "0" }, CLIPS.dark);
  ok(up1.status === 201 && up1.body.id > 0, `the cut upload lands (id ${up1.body.id}, HTTP ${up1.status})`);
  const id1 = up1.body.id;
  const row1 = dbq("SELECT status, cut_status, cut_template, cut_moment, cut_beat, cut_stakes FROM highlights WHERE id=?", id1);
  ok(row1.status === "pending" && row1.cut_status === "queued" && row1.cut_template === "clutch" && row1.cut_moment === 8 && row1.cut_beat === "testbeat" && row1.cut_stakes === "ZZ STAKES LINE", "the request is stored verbatim on the pending play");
  await sleep(5000);
  const row1b = dbq("SELECT cut_status FROM highlights WHERE id=?", id1);
  ok(row1b.cut_status === "queued" && !fs.existsSync(path.join(upDir, `cut-${id1}.mp4`)), "while pending: still queued, NO cut file exists (the approval gate)");
  const lk1 = await jget(`/api/athletes/lookup?email=${encodeURIComponent(GUARD)}`);
  const lkPlay1 = (lk1.body.plays || []).find((p) => p.id === id1) || {};
  ok(lkPlay1.canCut === false && lkPlay1.cut && lkPlay1.cut.status === "queued", "the guardian lookup shows the queued cut and canCut=false before approval");

  /* ---------- (3) approval renders the Clutch cut ---------- */
  console.log("— (3) approval renders —");
  await jpost(`/api/highlights/${id1}/status`, { status: "approved" }, { "x-owner-token": OWNER });
  const ready1 = await pollCut(id1);
  ok(ready1.cut_status === "ready" && !!ready1.cut_url, `the cut renders after approval (status ${ready1.cut_status})`);
  const cutFile1 = path.join(upDir, `cut-${id1}.mp4`);
  ok(fs.existsSync(cutFile1), "the cut file exists in uploads");
  const dur1 = await probeDur(cutFile1);
  ok(Math.abs(dur1 - 13.2) <= 0.5, `Clutch duration ≈ window 12s + 1.2s card (got ${dur1.toFixed(2)}s)`);
  const dims1 = await probeDims(cutFile1);
  ok(dims1.w === 720 && dims1.h === 1280, `the cut is 720×1280 portrait (got ${dims1.w}×${dims1.h})`);
  const stakesEarly = await frameGray(cutFile1, 0.9);
  const stakesMoment = await frameGray(cutFile1, 5.0);
  ok(stakesEarly.bright > 0.004, `the stakes line is present in an early frame (bright fraction ${stakesEarly.bright.toFixed(4)})`);
  ok(stakesMoment.bright < 0.0015, `the stakes line is gone by the moment frame (bright fraction ${stakesMoment.bright.toFixed(4)})`);
  const endGold = await frameGold(cutFile1, dur1 - 0.3);
  const endGray = await frameGray(cutFile1, dur1 - 0.3);
  ok(endGold > 400 && endGray.mean < 45, `the end card is the reference card (gold pixels ${endGold}, mean luma ${endGray.mean.toFixed(1)})`);
  const board1 = await jget("/api/highlights?division=all");
  const pub1 = (board1.body.highlights || []).find((h) => h.id === id1) || {};
  ok(pub1.cut_status === "ready" && String(pub1.cut_url || "").includes(`cut-${id1}.mp4`), "the public payload carries the ready cut");
  const vote1 = await jpost(`/api/highlights/${id1}/vote`, { voterToken: "cut319voter" });
  ok(vote1.status === 200 && vote1.body.ok, "voting on a cut play still works (contest integrity untouched)");

  /* ---------- (4) beat alignment + ducking on a silent source ---------- */
  console.log("— (4) the drop lands on the moment; the reaction ducks —");
  const up2 = await upload({ title: "Cutkid's Silent Play", playerName: "Cutkid B", sport: "baseball", division: "boys", guardianConsent: "1", notifyEmail: GUARD, contestOptin: "0", category: "plays", cutTemplate: "clutch", cutMoment: "8", cutBeat: "testbeat" }, CLIPS.silent);
  const id2 = up2.body.id;
  await jpost(`/api/highlights/${id2}/status`, { status: "approved" }, { "x-owner-token": OWNER });
  const ready2 = await pollCut(id2);
  ok(ready2.cut_status === "ready", "the silent-source cut renders");
  const cutFile2 = path.join(upDir, `cut-${id2}.mp4`);
  const rmsPre = await audioRms(cutFile2, 5.5, 7.5);
  const rmsDrop = await audioRms(cutFile2, 8.05, 8.3);
  const rmsDuck = await audioRms(cutFile2, 9.5, 11.5);
  ok(rmsPre >= 0 && rmsPre < 0.012, `before the drop the mix is silent (RMS ${rmsPre.toFixed(4)})`);
  ok(rmsDrop > 0.2, `the beat's drop lands ON the marked moment (RMS ${rmsDrop.toFixed(3)} in the drop window)`);
  ok(rmsDuck > 0.02 && rmsDuck < 0.13 && rmsDuck < rmsDrop * 0.5, `through the reaction the music sits ducked (RMS ${rmsDuck.toFixed(3)})`);

  /* ---------- (5) original sound survives ---------- */
  console.log("— (5) Keep Original sound —");
  const up3 = await upload({ title: "Cutkid's Tone Play", playerName: "Cutkid C", sport: "soccer", division: "boys", guardianConsent: "1", notifyEmail: GUARD, contestOptin: "0", category: "plays", cutTemplate: "clutch", cutMoment: "6" }, CLIPS.tone);
  const id3 = up3.body.id;
  await jpost(`/api/highlights/${id3}/status`, { status: "approved" }, { "x-owner-token": OWNER });
  const ready3 = await pollCut(id3);
  ok(ready3.cut_status === "ready", "the original-sound cut renders");
  const rmsTone = await audioRms(path.join(upDir, `cut-${id3}.mp4`), 2, 4);
  ok(rmsTone > 0.2 && rmsTone < 0.5, `the play's own tone carries the mix at level (RMS ${rmsTone.toFixed(3)}, source 0.354)`);

  /* ---------- (6) My Plays re-cut: Run It Back replaces ---------- */
  console.log("— (6) re-cut from My Plays —");
  const badAuth = await jpost(`/api/highlights/${id1}/cut`, { email: "stranger@example.com", template: "clutch", moment: 8 });
  ok(badAuth.status === 403, "a stranger's email is refused 403");
  const badTpl = await jpost(`/api/highlights/${id1}/cut`, { email: GUARD, template: "bogus", moment: 8 });
  ok(badTpl.status === 400, "an unknown template is refused 400");
  const urlBefore = ready1.cut_url;
  const re1 = await jpost(`/api/highlights/${id1}/cut`, { email: GUARD, template: "runitback", moment: 8, beat: "testbeat" });
  ok(re1.status === 200 && re1.body.cut_status === "queued", "the re-cut request queues");
  const ready6 = await pollCut(id1);
  ok(ready6.cut_status === "ready" && ready6.cut_url !== urlBefore, "the re-cut replaces the old cut (new cut_url)");
  const dur6 = await probeDur(cutFile1);
  ok(Math.abs(dur6 - 25.2) <= 0.7, `Run It Back duration ≈ full 12 + replay 6×2 + card 1.2 (got ${dur6.toFixed(2)}s)`);

  /* ---------- (7) My First ---------- */
  console.log("— (7) My First —");
  const re2 = await jpost(`/api/highlights/${id1}/cut`, { email: GUARD, template: "myfirst", moment: 8, firstTitle: "MY FIRST TEST TITLE" });
  ok(re2.status === 200, "the My First re-cut queues");
  const ready7 = await pollCut(id1);
  ok(ready7.cut_status === "ready", "the My First cut renders");
  const dur7 = await probeDur(cutFile1);
  ok(Math.abs(dur7 - 14.8) <= 0.6, `My First duration ≈ title 1.6 + window 12 + card 1.2 (got ${dur7.toFixed(2)}s)`);
  const titleFrame = await frameGray(cutFile1, 0.8);
  ok(titleFrame.mean < 35 && titleFrame.bright > 0.003, `the title card carries the typed text (mean luma ${titleFrame.mean.toFixed(1)}, bright fraction ${titleFrame.bright.toFixed(4)})`);

  /* ---------- (8) samples excluded ---------- */
  console.log("— (8) samples excluded —");
  await jpost(`/api/highlights/${id3}/status`, { status: "approved", sample: true }, { "x-owner-token": OWNER });
  const sampleCut = await jpost(`/api/highlights/${id3}/cut`, { email: GUARD, template: "clutch", moment: 6 });
  ok(sampleCut.status === 400 && /[Ss]ample/.test(sampleCut.body.message || ""), `a sample play is refused in plain words (\"${sampleCut.body.message || ""}\")`);
  await jpost(`/api/highlights/${id3}/status`, { status: "approved", sample: false }, { "x-owner-token": OWNER });

  /* ---------- (9) no cut fields = no cut ---------- */
  console.log("— (9) the no-fields regression —");
  const up4 = await upload({ title: "Plain Upload Play", playerName: "Cutkid D", sport: "baseball", division: "boys", guardianConsent: "1", notifyEmail: GUARD, contestOptin: "0", category: "plays" }, CLIPS.tone2);
  const id4 = up4.body.id;
  ok(dbq("SELECT cut_status FROM highlights WHERE id=?", id4).cut_status === "", "an upload without cut fields stores no request");
  await jpost(`/api/highlights/${id4}/status`, { status: "approved" }, { "x-owner-token": OWNER });
  await sleep(6000);
  ok(dbq("SELECT cut_status FROM highlights WHERE id=?", id4).cut_status === "" && !fs.existsSync(path.join(upDir, `cut-${id4}.mp4`)), "approval of a field-less upload renders nothing");
  const board4 = await jget("/api/highlights?division=all");
  const pub4 = (board4.body.highlights || []).find((h) => h.id === id4) || {};
  ok(pub4.cut_status === "" && pub4.cut_url === "", "the payload stays silent for a cut-less play");

  /* ---------- (10) browser ---------- */
  console.log("— (10) browser —");
  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof openPlayDetail === "function", null, { timeout: 30000 });
  /* the finished cut on the play detail */
  await page.evaluate((id) => openPlayDetail(id), id1);
  await page.waitForFunction(() => !!document.querySelector(".cut-detail319 video"), null, { timeout: 20000 });
  const detailSrc = await page.evaluate(() => document.querySelector(".cut-detail319 video").getAttribute("src") || "");
  ok(detailSrc.includes(`cut-${id1}.mp4`), `the play detail renders the finished cut (${detailSrc})`);
  await page.evaluate(() => { if (typeof hidePlayDetail === "function") hidePlayDetail(); });
  /* the upload block: defaults standing, skip path submits the default */
  await page.evaluate(() => openUploadOverlay());
  await page.setInputFiles("#fileInput", CLIPS.short);
  await page.waitForFunction(() => { const b = document.querySelector("#cutBlock319"); return b && !b.hidden; }, null, { timeout: 15000 });
  const defaults = await page.evaluate(() => {
    const form = document.querySelector("#uploadForm");
    return {
      template: form.elements.cutTemplate.value,
      pressed: document.querySelector('[data-cut-style319="clutch"]').getAttribute("aria-pressed"),
      orig: document.querySelector(".cut-orig319"),
      beat: form.elements.cutBeat.value,
    };
  });
  ok(defaults.template === "clutch" && defaults.pressed === "true" && defaults.orig === null && defaults.beat === "", "the block stands on the silent defaults (Clutch; R340: the sound choice is removed — no .cut-orig319 control — and the beat field stands empty = the standard audio plan)");
  await page.click("#createContinue329"); /* →329: the details fields live on step 2 of Create a Post */
  await page.fill("#uploadForm input[name=playerName]", "Cutkid Ui");
  await page.evaluate(() => {
    const form = document.querySelector("#uploadForm");
    form.elements.sport.value = "baseball";
    form.elements.notifyEmail.value = "cutui319@example.com";
    form.elements.guardianConsent.checked = true;
    form.elements.title.value = "UI Cut Play";
  });
  await page.evaluate(() => document.querySelector("#uploadForm").requestSubmit());
  await page.waitForFunction(() => { const f = document.querySelector("#uploadForm"); return f && f.classList.contains("upload-done"); }, null, { timeout: 90000 });
  const lkUi = await jget(`/api/athletes/lookup?email=${encodeURIComponent("cutui319@example.com")}`);
  const uiPlay = (lkUi.body.plays || [])[0] || {};
  ok(uiPlay.cut && uiPlay.cut.template === "clutch" && uiPlay.cut.status === "queued", "a UI submit with NO cut interaction stores the default Clutch request, queued behind approval");
  /* the moment scrub + style seg write the hidden fields */
  await page.evaluate(() => document.querySelector("#uploadSuccessAnother").click());
  await page.setInputFiles("#fileInput", CLIPS.tone);
  await page.waitForFunction(() => { const v = document.querySelector(".cut-video319"); return v && Number.isFinite(v.duration) && v.duration > 0; }, null, { timeout: 20000 });
  const anchor = await page.evaluate(() => {
    const s = document.querySelector(".cut-scrub319");
    s.value = "7.5"; s.dispatchEvent(new Event("input", { bubbles: true }));
    const form = document.querySelector("#uploadForm");
    return { hidden: form.elements.cutMoment.value, label: document.querySelector(".cut-moment-label319").textContent };
  });
  ok(anchor.hidden === "7.5" && anchor.label.includes("0:07.5"), `the scrubber sets the anchor (hidden cutMoment \"${anchor.hidden}\", label \"${anchor.label}\")`);
  const segSwap = await page.evaluate(() => {
    document.querySelector('[data-cut-style319="runitback"]').click();
    const form = document.querySelector("#uploadForm");
    const rib = { template: form.elements.cutTemplate.value, stakesHidden: document.querySelector(".cut-stakes-row319").hidden };
    document.querySelector('[data-cut-style319="clutch"]').click();
    return { rib, back: form.elements.cutTemplate.value, stakesBack: !document.querySelector(".cut-stakes-row319").hidden };
  });
  ok(segSwap.rib.template === "runitback" && segSwap.rib.stakesHidden && segSwap.back === "clutch" && segSwap.stakesBack, "the style seg writes the template field and swaps the stakes row");
  /* Preview simulates the edit: on a 30s clip with the moment
     at 20s the Clutch plan is [14, 30] (5s buildup, extended to
     the 16s target), so playback must start at ≈14s — a start
     near 0 would mean the plan was ignored. (On the 12s clips
     above, the same extension makes the window the whole clip
     and 0 IS the correct start.) */
  await page.setInputFiles("#fileInput", CLIPS.long);
  await page.waitForFunction(() => { const v = document.querySelector(".cut-video319"); return v && Number.isFinite(v.duration) && v.duration > 25; }, null, { timeout: 20000 });
  await page.evaluate(() => { const s = document.querySelector(".cut-scrub319"); s.value = "20"; s.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.evaluate(() => document.querySelector(".cut-preview-btn319").click());
  await sleep(1400);
  const pv = await page.evaluate(() => { const v = document.querySelector(".cut-video319"); return { t: v.currentTime, paused: v.paused }; });
  ok(!pv.paused && pv.t >= 13.4, `Preview plays the Clutch window from its planned start (t=${pv.t.toFixed(2)}, paused=${pv.paused})`);
  await browser.close();

  /* ---------- (12) the correction never stomps a later pick ----------
     A smart (r209) pick planted over play 71 owns the
     poster: on a second boot the correction must stand
     down and leave both records exactly as planted. */
  console.log("— (12) poster correction guard (second boot) —");
  try { child.kill("SIGKILL"); } catch {}
  await sleep(800);
  { const d = new DatabaseSync(dbPath); const r = d.prepare("SELECT enhance_json FROM highlights WHERE id=71").get(); const ej = JSON.parse(r.enhance_json || "{}"); ej.r209 = { ...(ej.r209 || {}), chosenTime: 9.25 }; d.prepare("UPDATE highlights SET enhance_json=? WHERE id=71").run(JSON.stringify(ej)); d.close(); }
  child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r319-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", HH_BEATS_DIR319: beatsDir, OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", () => {}); child.stderr.on("data", () => {});
  for (let i = 0; i < 90; i++) { try { const h = await jget("/api/health"); if (h.status === 200) break; } catch {} await sleep(500); }
  await sleep(16000);
  const after12 = eff71();
  ok(after12.slot === "r209" && after12.t === 9.25, `a later smart pick owns the poster — the correction stands down (effective ${after12.t}s via ${after12.slot})`);
  ok(after12.r227 && after12.r227.origin === "repick-r319" && Number(after12.r227.t) === 5, "the corrected r227time record is left exactly as it stood");
} catch (e) {
  fail++; console.log("  FAIL (exception)", e && e.message);
} finally {
  if (child) { try { child.kill("SIGKILL"); } catch {} }
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}

/* Round 321 test — hero encode quality (Emil approved
   option A, 2026-12-05: the SAME 45.48s Hero C edit at
   higher quality). The R315/R316 hero encode targets
   starved play 75's renditions (production measured:
   desktop hero ~334 kbps, phone hero 854x480 at
   ~138 kbps, against a 1080p ~2.1 Mbps master). R321
   moves ONLY the hero encode targets:
   (1) desktop hero rendition: 1280x720 at a 2000k video
       target (accepted band 1.8–2.2 Mbps measured);
   (2) phone hero rendition: the new 960-wide hero fit
       (play 75: 960x540) at a 1000k target (band
       0.9–1.1 Mbps);
   (3) the r316hero record gains the `r321enc`
       encode-version marker: existing renditions are
       re-derived exactly once on the first R321 boot
       (boot B below strips the marker to simulate a
       pre-R321 record), and a later boot (C) no-ops;
   (4) the Hero C edit is unchanged — frame 0 is still
       the tight at-bat crop (SSIM vs the modelled crop,
       no GAMECHANGER band in the top rows, frame differs
       from the full-frame source at the same timestamp),
       the duration is still ≈45.48s, and the homepage
       still resolves hero-m at phone width and hero at
       desktop width.
   Fixture PINNED to the 2026-12-02 nightly (the
   test-r299 rule). Rig mirrors test-r318's env: the
   server boots from the run-tree root with DATA_DIR = a
   COPY of the pinned nightly (DB + uploads), ffmpeg
   ENABLED (no HH_NO_STREAM192 — the hero stage rides
   that switch), the other pipeline stages off, API keys
   blanked, OWNER_TOKEN set, mail captured.
   Run from the hosting tree root: node test-r321.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { spawn, execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9021;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r321-owner-token";
const ENC_SIG = "r321e:d2000-m1000x960";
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
async function probeVid(file) {
  const r = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,bit_rate", "-show_entries", "format=duration", "-of", "json", file]);
  try { const j = JSON.parse(r.stdout); const s = (j.streams || [])[0] || {}; return { w: s.width || 0, h: s.height || 0, br: Number(s.bit_rate) || 0, dur: Number(j.format && j.format.duration) || 0 }; }
  catch { return { w: 0, h: 0, br: 0, dur: 0 }; }
}
async function grabFrame(file, t, out, vf) { const args = ["-hide_banner", "-loglevel", "error", "-ss", String(t), "-i", file, "-frames:v", "1"]; if (vf) args.push("-vf", vf); args.push("-q:v", "3", "-y", out); const r = await run("ffmpeg", args); return !r.err && fs.existsSync(out); }
async function ssim(a, b) {
  /* Scale-normalized (the test-r318 helper): b is scaled to
     a's dims before the comparison. */
  const pr = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", a]);
  const dims = (pr.stdout.trim().split(",").map(Number) || []);
  if (!(dims[0] > 0 && dims[1] > 0)) return 0;
  const r = await run("ffmpeg", ["-hide_banner", "-i", a, "-i", b, "-filter_complex", `[1:v]scale=${dims[0]}:${dims[1]}[b];[0:v][b]ssim`, "-f", "null", "-"]);
  const m = r.stderr.match(/All:([\d.]+)/); return m ? parseFloat(m[1]) : 0;
}
/* The Hero C crop at rendition-time t (the test-r318
   model): x holds 30 until 2.5s, then pans linearly to
   the 330 stop at 5.0s, on the 1280x720 basis. */
function heroCx321(t) {
  const clip = (v) => Math.max(0, Math.min(1, v));
  return Math.round(30 + 300 * clip((t - 2.5) / 2.5));
}
const cropVf321 = (t) => `crop=914:514:${heroCx321(t)}:170,scale=1280:720`;
const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r321-"));
fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
const dbPath = path.join(tmpRoot, "highlighthype.db");
const upDir = path.join(tmpRoot, "uploads");
let child = null, serverLog = "";
function boot() {
  serverLog = "";
  child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r321-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (d) => { serverLog += d; });
  child.stderr.on("data", (d) => { serverLog += d; });
  return (async () => { for (let i = 0; i < 90; i++) { try { const h = await get("/api/health"); if (h.status === 200) return; } catch {} await sleep(500); } throw new Error("server did not come up. Log tail:\n" + serverLog.slice(-2000)); })();
}
async function stop() { if (child) { try { child.kill("SIGKILL"); } catch {} child = null; await sleep(400); } }
async function payload() { const r = await get("/api/highlights"); return (JSON.parse(r.body).highlights || []); }
function readHeroRecord() {
  let db = null;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
    const row = db.prepare("SELECT enhance_json FROM highlights WHERE id=75").get();
    const ej = row && row.enhance_json ? JSON.parse(row.enhance_json) : {};
    return (ej && typeof ej.r316hero === "object" && ej.r316hero) || null;
  } catch { return null; } finally { try { db && db.close(); } catch {} }
}
async function waitHeroReady() {
  for (let i = 0; i < 175; i++) {
    try { const plays = await payload(); const p75 = plays.find((h) => h.id === 75); if (p75 && p75.hero_url && p75.hero_url_m) return p75; } catch {}
    await sleep(4000);
  }
  return null;
}

try {
  if (!fs.existsSync(path.join(NIGHTLY, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY);

  /* ---------- boot A: fresh derivation at the new targets ---------- */
  console.log("— boot A: hero derivation —");
  await boot();
  const idx = await get("/");
  ok(idx.status === 200 && idx.body.includes("styles.css?v=324") && idx.body.includes("app.js?v=324"), "pins are v321 on the served index");
  const p75 = await waitHeroReady();
  ok(!!p75, `play 75 hero_url + hero_url_m in the payload (${p75 && p75.hero_url}, ${p75 && p75.hero_url_m})`);
  const heroFile = path.join(upDir, path.basename(((p75 && p75.hero_url) || "").split("?")[0]) /* →322: hero URLs carry the R322 ?v= token; the file name is the part before it */);
  const heroMFile = path.join(upDir, path.basename(((p75 && p75.hero_url_m) || "").split("?")[0]) /* →322 */);
  ok(fs.existsSync(heroFile) && fs.existsSync(heroMFile), "both hero rendition files exist on disk");
  ok(path.basename(heroFile).endsWith("-hero.mp4") && path.basename(heroMFile).endsWith("-hero-m.mp4"), "the rendition names are the R316 hero names (payload contract unchanged)");

  const hv = await probeVid(heroFile), mv = await probeVid(heroMFile);
  console.log(`    [r321 figures] hero ${hv.w}x${hv.h} video ${(hv.br / 1e6).toFixed(2)} Mbps, ${fs.statSync(heroFile).size}B, ${hv.dur.toFixed(2)}s · hero-m ${mv.w}x${mv.h} video ${(mv.br / 1e6).toFixed(2)} Mbps, ${fs.statSync(heroMFile).size}B, ${mv.dur.toFixed(2)}s`);
  ok(hv.w === 1280 && hv.h === 720, `desktop hero is 1280x720 (got ${hv.w}x${hv.h})`);
  ok(hv.br >= 1.8e6 && hv.br <= 2.2e6, `desktop hero video bitrate in the 1.8–2.2 Mbps band (got ${(hv.br / 1e6).toFixed(3)} Mbps)`);
  ok(Math.abs(hv.dur - 27.24) <= 0.5, `desktop hero duration ≈27.24s (got ${hv.dur.toFixed(2)}s) — →323: the hero is now the V3 edit, superseding the 45.48s Hero C cut; the encode targets this suite guards are unchanged`);
  ok(mv.w === 960 && mv.h === 540, `phone hero is 960x540 (got ${mv.w}x${mv.h})`);
  ok(mv.br >= 0.9e6 && mv.br <= 1.1e6, `phone hero video bitrate in the 0.9–1.1 Mbps band (got ${(mv.br / 1e6).toFixed(3)} Mbps)`);
  ok(Math.abs(mv.dur - 27.24) <= 0.5, `phone hero duration ≈27.24s (got ${mv.dur.toFixed(2)}s) — →323: the V3 edit`);
  ok(Math.abs(mv.dur - hv.dur) < 0.35, "hero-m duration matches the hero's");

  /* Frame 0 still carries the Hero C edit. */
  console.log("— boot A: frame 0 framing —");
  const stream75 = path.join(upDir, "1794695420867-8f5df70347ec-trimmed-stream.mp4");
  const hF0 = path.join(tmpRoot, "hero-f0.jpg"), dF0 = path.join(tmpRoot, "direct-f0.jpg"), fullF = path.join(tmpRoot, "full-f15.jpg");
  ok(await grabFrame(heroFile, 0, hF0) && await grabFrame(stream75, 15.0, dF0, cropVf321(0)) && await grabFrame(stream75, 15.0, fullF), "frame grabs for the framing checks");
  const sCrop = await ssim(hF0, dF0);
  ok(sCrop > 0.9, `hero frame 0 is the modelled Hero C crop of the 15.0s frame (SSIM ${sCrop.toFixed(3)})`);
  const sFull = await ssim(hF0, fullF);
  ok(sFull < 0.85, `hero frame 0 differs from the full-frame source at the same timestamp (SSIM ${sFull.toFixed(3)})`);
  const bandRaw = path.join(tmpRoot, "band.raw");
  await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", "0", "-i", heroFile, "-frames:v", "1", "-vf", "crop=280:35:500:0,format=gray", "-f", "rawvideo", "-y", bandRaw]);
  let minRow = Infinity;
  try {
    const raw = fs.readFileSync(bandRaw);
    for (let y = 0; y < 35; y++) { let sum = 0; for (let x = 0; x < 280; x++) sum += raw[y * 280 + x]; const mean = sum / 280; if (mean < minRow) minRow = mean; }
  } catch {}
  ok(minRow > 145, `no GAMECHANGER band in the hero's top rows (dimmest sampled row mean luma ${minRow === Infinity ? "n/a" : minRow.toFixed(1)} — sky, not the band)`);

  /* The marker + the treatment's exclusivity. */
  const recA = readHeroRecord();
  ok(recA && recA.r321enc === ENC_SIG, `the r316hero record carries the R321 encode marker ("${recA && recA.r321enc}")`);
  ok(recA && typeof recA.r318spec === "string" && recA.r318spec.startsWith("r323v3:r323c:15:1372x772@254:44-494"), `the spec signature is the V3 signature ("${recA && recA.r318spec}") — →323: the edit supersedes Hero C in the r318spec slot`);
  const playsA = await payload();
  let onlyHero75 = true;
  for (const h of playsA) { if (h.id !== 75 && (h.hero_url || h.hero_url_m)) { onlyHero75 = false; console.log(`    play ${h.id} unexpectedly has hero renditions`); } }
  ok(onlyHero75, "no other fixture play has hero renditions");

  /* Homepage source selection (browser). */
  console.log("— boot A: homepage hero sources —");
  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
  try {
    const desk = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await desk.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await desk.waitForFunction(() => typeof heroSrc315 === "function" && typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((h) => h.id === 75 && h.hero_url), null, { timeout: 60000 });
    const deskSrc = await desk.evaluate(() => heroSrc315(ALL_PLAYS.find((h) => h.id === 75)));
    ok(deskSrc.split("?")[0].endsWith("-hero.mp4") && !deskSrc.split("?")[0].endsWith("-hero-m.mp4") /* →322: ignore the ?v= token */, `desktop: the homepage hero resolves play 75 to the desktop hero rendition (${deskSrc.split("/").pop()})`);
    const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mob.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await mob.waitForFunction(() => typeof heroSrc315 === "function" && typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((h) => h.id === 75 && h.hero_url_m), null, { timeout: 60000 });
    const mobSrc = await mob.evaluate(() => heroSrc315(ALL_PLAYS.find((h) => h.id === 75)));
    ok(mobSrc.split("?")[0].endsWith("-hero-m.mp4") /* →322 */, `phone: the homepage hero resolves play 75 to the phone hero rendition (${mobSrc.split("/").pop()})`);
  } finally { await browser.close(); }

  const stateA = {
    hero: fs.statSync(heroFile).mtimeMs, heroM: fs.statSync(heroMFile).mtimeMs,
    heroHash: sha256(heroFile), heroMHash: sha256(heroMFile),
  };
  await stop();

  /* ---------- boot B: a pre-R321 record re-derives exactly once ---------- */
  console.log("— boot B: marker stripped (pre-R321 record) —");
  {
    const db = new DatabaseSync(dbPath);
    const row = db.prepare("SELECT enhance_json FROM highlights WHERE id=75").get();
    const ej = JSON.parse(row.enhance_json);
    delete ej.r316hero.r321enc;
    db.prepare("UPDATE highlights SET enhance_json=? WHERE id=75").run(JSON.stringify(ej));
    db.close();
  }
  ok(readHeroRecord() && readHeroRecord().r321enc === undefined, "the marker is stripped for boot B (the pre-R321 state)");
  await boot();
  let markerBack = false;
  for (let i = 0; i < 175 && !markerBack; i++) {
    const rec = readHeroRecord();
    if (rec && rec.r321enc === ENC_SIG) markerBack = true; else await sleep(4000);
  }
  ok(markerBack, "boot B re-derives and re-records the encode marker");
  const stateB = {
    hero: fs.statSync(heroFile).mtimeMs, heroM: fs.statSync(heroMFile).mtimeMs,
    heroHash: sha256(heroFile), heroMHash: sha256(heroMFile),
  };
  ok(stateB.hero > stateA.hero && stateB.heroM > stateA.heroM, "both renditions were re-derived on boot B (mtimes advanced)");
  const hvB = await probeVid(heroFile), mvB = await probeVid(heroMFile);
  ok(hvB.br >= 1.8e6 && hvB.br <= 2.2e6 && mvB.br >= 0.9e6 && mvB.br <= 1.1e6, `the re-derived renditions hold the bands (desktop ${(hvB.br / 1e6).toFixed(3)} Mbps, phone ${(mvB.br / 1e6).toFixed(3)} Mbps)`);
  await stop();

  /* ---------- boot C: marker present — no second re-derive ---------- */
  console.log("— boot C: idempotency —");
  await boot();
  let settled = false;
  for (let i = 0; i < 120 && !settled; i++) { if (serverLog.includes("[r316] hero backfill complete")) settled = true; else await sleep(4000); }
  ok(settled, "the hero backfill settles on boot C");
  const stateC = {
    hero: fs.statSync(heroFile).mtimeMs, heroM: fs.statSync(heroMFile).mtimeMs,
    heroHash: sha256(heroFile), heroMHash: sha256(heroMFile),
  };
  ok(stateC.hero === stateB.hero && stateC.heroM === stateB.heroM && stateC.heroHash === stateB.heroHash && stateC.heroMHash === stateB.heroMHash, "boot C leaves both renditions byte-identical (no second re-derive)");
  await stop();
} catch (e) {
  fail++; console.log("  FAIL (exception)", e && e.message);
} finally {
  await stop();
  try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {}
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}

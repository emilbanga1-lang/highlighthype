/* Round 323 test — the hero becomes the V3 edit + sound
   toggle + stakes line (Emil picked V3 and approved both
   add-ons, 2026-12-05). The approved preview is
   ../hh-hero-variants-2026-12-05/hero-v3-tight-slomo.mp4
   (27.24s, cut offline from the 1080p trimmed master:
   hero 0-6.5 with 1.35-2.60 at 0.5x slow motion, 6.5-15,
   30-41, the preview grade chain, the 1372x772@y254
   x44->494 crop). R323 productionizes it:
   (1) the hero stage derives play 75's renditions AS the
       V3 edit — from the play's MASTER file (the fixture
       comparison behind the source decision: master SSIM
       0.972-0.976 vs the preview at five matched
       timestamps, stream 0.926-0.937) — at the R321
       targets (desktop 1280x720 ~2.0 Mbps, phone 960x540
       ~1.0 Mbps), duration ~27.24s, real audio carried on
       the same segment map (atempo 0.5 through the slow
       segment) so the bat crack lands on contact;
   (2) the record stamps r323enc + an r323v3 spec
       signature, heroUrl322's token gains the r323 part
       (fresh URLs), the first boot re-derives exactly
       once (boot B simulates the pre-R323 record), a
       later boot (C) no-ops;
   (3) play 75's poster follows the cut: 20.0 -> 15.0
       (the new opening frame), origin repick-r323;
   (4) the payload carries hero_stakes for play 75 only,
       the exact line; both heroes render it, plus a
       >=40px sound toggle that starts muted, unmutes on
       tap and re-mutes on the second tap; a hero without
       a stakes line renders none; the R310/R314 guards
       hold (fresh load lands on the homepage, the intro
       film opens only from its doors, the R314 gold link
       is intact).
   Fixture PINNED to the 2026-12-02 nightly (the
   test-r299 rule). Rig mirrors test-r321's env: the
   server boots from the run-tree root with DATA_DIR = a
   COPY of the pinned nightly (DB + uploads), ffmpeg
   ENABLED (no HH_NO_STREAM192 — the hero stage rides
   that switch), the other pipeline stages off, API keys
   blanked, OWNER_TOKEN set, mail captured.
   Run from the hosting tree root: node test-r323.js    →326 REPAIRS (2026-12-05, annotate-only): the stakes
   line's RENDER retired (the server payload asserts stand —
   the field still ships); the hero asserts now read the
   watch label that replaced the chip + the retired gold
   link. test-r326 owns the label's own asserts.
*/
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
const PREVIEW = path.join(ROOT, "..", "hh-hero-variants-2026-12-05", "hero-v3-tight-slomo.mp4");
const PORT = 9023;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r323-owner-token";
const ENC_SIG = "r321e:d2000-m1000x960";
const ENC323 = "r323e:v3edit-g1-mstr";
const SPEC323 = "r323v3:r323c:15:1372x772@254:44-494";
const STAKES = "Last inning. 2 outs. The walk-off that sent them to the playoffs.";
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
async function probeFull(file) {
  const r = await run("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,width,height,bit_rate", "-show_entries", "format=duration", "-of", "json", file]);
  try {
    const j = JSON.parse(r.stdout); const v = (j.streams || []).find((s) => s.codec_type === "video") || {};
    const a = (j.streams || []).find((s) => s.codec_type === "audio") || null;
    return { w: v.width || 0, h: v.height || 0, br: Number(v.bit_rate) || 0, dur: Number(j.format && j.format.duration) || 0, hasAudio: !!a };
  } catch { return { w: 0, h: 0, br: 0, dur: 0, hasAudio: false }; }
}
async function grabFrame(file, t, out) { const r = await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", String(t), "-i", file, "-frames:v", "1", "-q:v", "3", "-y", out]); return !r.err && fs.existsSync(out); }
async function ssim(a, b) {
  const pr = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", a]);
  const dims = (pr.stdout.trim().split(",").map(Number) || []);
  if (!(dims[0] > 0 && dims[1] > 0)) return 0;
  const r = await run("ffmpeg", ["-hide_banner", "-i", a, "-i", b, "-filter_complex", `[1:v]scale=${dims[0]}:${dims[1]}[b];[0:v][b]ssim`, "-f", "null", "-"]);
  const m = r.stderr.match(/All:([\d.]+)/); return m ? parseFloat(m[1]) : 0;
}
async function countFrames(file, ss, t) {
  const r = await run("ffmpeg", ["-hide_banner", "-ss", String(ss), "-i", file, "-t", String(t), "-f", "null", "-"]);
  const ms = [...r.stderr.matchAll(/frame=\s*(\d+)/g)];
  return ms.length ? Number(ms[ms.length - 1][1]) : 0;
}
/* The dominant 50ms peak bin of a file's audio in a window
   (the bat-crack locator — the crack is the loudest event
   of the at-bat by a wide margin). */
async function dominantPeak(file, seek, winA, winB, tag) {
  const rawPath = path.join(tmpRoot, `peak-${tag}.raw`);
  await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", String(seek), "-i", file, "-t", "8", "-ac", "1", "-ar", "8000", "-f", "s16le", "-y", rawPath]);
  const buf = fs.readFileSync(rawPath); const sr = 8000, bin = 0.05;
  let best = { t: 0, peak: -1 };
  for (let s = winA; s < winB; s += bin) {
    let peak = 0; const from = Math.floor(s * sr), to = Math.min(buf.length / 2, Math.floor((s + bin) * sr));
    for (let i = from; i < to; i++) { const v = Math.abs(buf.readInt16LE(i * 2)); if (v > peak) peak = v; }
    if (peak > best.peak) best = { t: s, peak };
  }
  return best;
}
const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r323-"));
fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
const dbPath = path.join(tmpRoot, "highlighthype.db");
const upDir = path.join(tmpRoot, "uploads");
let child = null, serverLog = "";
function boot() {
  serverLog = "";
  child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r323-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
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
async function waitRecord323() {
  for (let i = 0; i < 175; i++) {
    const rec = readHeroRecord();
    if (rec && rec.r323enc === ENC323 && rec.r318spec === SPEC323) return rec;
    await sleep(4000);
  }
  return readHeroRecord();
}

try {
  if (!fs.existsSync(path.join(NIGHTLY, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY);
  if (!fs.existsSync(PREVIEW)) throw new Error("approved V3 preview missing: " + PREVIEW);

  /* ---------- boot A: the V3 derivation ---------- */
  console.log("— boot A: V3 hero derivation —");
  await boot();
  const idx = await get("/");
  ok(idx.status === 200 && idx.body.includes("styles.css?v=328") && idx.body.includes("app.js?v=328"), "pins are v323 on the served index");
  const p75 = await waitHeroReady();
  ok(!!p75, `play 75 hero_url + hero_url_m in the payload (${p75 && p75.hero_url}, ${p75 && p75.hero_url_m})`);
  const heroFile = path.join(upDir, path.basename(((p75 && p75.hero_url) || "").split("?")[0]));
  const heroMFile = path.join(upDir, path.basename(((p75 && p75.hero_url_m) || "").split("?")[0]));
  ok(fs.existsSync(heroFile) && fs.existsSync(heroMFile), "both hero rendition files exist on disk");
  ok(path.basename(heroFile).endsWith("-hero.mp4") && path.basename(heroMFile).endsWith("-hero-m.mp4"), "the rendition names are the R316 hero names (payload contract unchanged)");

  const hv = await probeFull(heroFile), mv = await probeFull(heroMFile);
  console.log(`    [r323 figures] hero ${hv.w}x${hv.h} video ${(hv.br / 1e6).toFixed(2)} Mbps, ${fs.statSync(heroFile).size}B, ${hv.dur.toFixed(2)}s, audio ${hv.hasAudio} · hero-m ${mv.w}x${mv.h} video ${(mv.br / 1e6).toFixed(2)} Mbps, ${fs.statSync(heroMFile).size}B, ${mv.dur.toFixed(2)}s, audio ${mv.hasAudio}`);
  ok(hv.w === 1280 && hv.h === 720, `desktop hero is 1280x720 (got ${hv.w}x${hv.h})`);
  ok(hv.br >= 1.8e6 && hv.br <= 2.2e6, `desktop hero video bitrate in the R321 band 1.8–2.2 Mbps (got ${(hv.br / 1e6).toFixed(3)} Mbps)`);
  ok(Math.abs(hv.dur - 27.24) <= 0.5, `desktop hero duration ≈27.24s — the V3 edit (got ${hv.dur.toFixed(2)}s)`);
  ok(mv.w === 960 && mv.h === 540, `phone hero is 960x540 (got ${mv.w}x${mv.h})`);
  ok(mv.br >= 0.9e6 && mv.br <= 1.1e6, `phone hero video bitrate in the R321 band 0.9–1.1 Mbps (got ${(mv.br / 1e6).toFixed(3)} Mbps)`);
  ok(Math.abs(mv.dur - 27.24) <= 0.5, `phone hero duration ≈27.24s (got ${mv.dur.toFixed(2)}s)`);
  ok(Math.abs(mv.dur - hv.dur) < 0.35, "hero-m duration matches the hero's");
  ok(hv.hasAudio && mv.hasAudio, "both renditions carry the real audio track (the previews were muted; the shipped cut is not)");

  /* SSIM against the approved preview at matched screen
     timestamps — the phone rendition is the preview's own
     geometry (960x540 off the 1080p master). */
  console.log("— boot A: SSIM vs the approved preview —");
  for (const t of [0.5, 2.45, 5.0, 12.0, 20.0]) {
    const a = path.join(tmpRoot, `ssim-m-${t}.jpg`), b = path.join(tmpRoot, `ssim-p-${t}.jpg`);
    await grabFrame(heroMFile, t, a); await grabFrame(PREVIEW, t, b);
    const s = await ssim(a, b);
    ok(s >= 0.95, `phone hero frame at ${t}s matches the approved preview (SSIM ${s.toFixed(3)} ≥ 0.95)`);
  }

  /* The slow-mo segment: screen 1.35-3.83 (≈2.48s) must
     hold ≈2x the frames of the 1.25s of source it slows. */
  console.log("— boot A: slow motion + audio sync —");
  const master75 = path.join(upDir, "1794695420867-8f5df70347ec-trimmed.mp4");
  const slowFrames = await countFrames(heroMFile, 1.35, 2.48);
  const srcFrames = await countFrames(master75, 16.35, 1.25);
  ok(slowFrames >= 64 && slowFrames <= 80, `the slow-mo window holds ≈72 frames at 29fps (got ${slowFrames})`);
  ok(srcFrames >= 32 && srcFrames <= 41, `the source window it slows holds ≈36 frames (got ${srcFrames})`);
  ok(Math.abs(slowFrames / Math.max(1, srcFrames) - 2) < 0.25, `the slow-mo stretch is ≈2x (ratio ${(slowFrames / Math.max(1, srcFrames)).toFixed(2)})`);
  const srcCrack = await dominantPeak(master75, 15.0, 1.35, 2.60, "src");
  const outCrack = await dominantPeak(heroMFile, 0, 1.0, 3.9, "out");
  const expectedCrack = 1.35 + (srcCrack.t - 1.35) * 2;
  console.log(`    [crack] source transient at hero ${srcCrack.t.toFixed(2)}s → expected on screen at ${expectedCrack.toFixed(2)}s; derived file's transient at ${outCrack.t.toFixed(2)}s`);
  ok(Math.abs(outCrack.t - expectedCrack) <= 0.25, `the bat crack lands on contact through the slow motion (Δ ${Math.abs(outCrack.t - expectedCrack).toFixed(2)}s ≤ 0.25)`);

  /* Markers, token, stakes payload. */
  console.log("— boot A: markers, URL token, stakes —");
  const recA = await waitRecord323();
  ok(recA && recA.r323enc === ENC323, `the r316hero record carries the R323 edit marker ("${recA && recA.r323enc}")`);
  ok(recA && recA.r318spec === SPEC323, `the spec signature is the V3 crop on the master ("${recA && recA.r318spec}")`);
  ok(recA && recA.r321enc === ENC_SIG, `the R321 encode marker is still stamped ("${recA && recA.r321enc}")`);
  const playsA = await payload();
  const p75A = playsA.find((h) => h.id === 75);
  ok(p75A && p75A.hero_url.includes("r323e-v3edit-g1-mstr"), `the served hero URL token carries the sanitized r323 marker (${p75A && p75A.hero_url.split("?v=")[1]})`);
  ok(p75A && p75A.hero_url.includes("r323v3-r323c-15-1372x772-254-44-494"), "the served hero URL token carries the sanitized V3 spec");
  ok(p75A && p75A.hero_stakes === STAKES, `play 75's hero_stakes is the exact line ("${p75A && p75A.hero_stakes}")`);
  let stakesExclusive = true;
  for (const h of playsA) { if (h.id !== 75 && h.hero_stakes) { stakesExclusive = false; console.log(`    play ${h.id} unexpectedly has hero_stakes`); } }
  ok(stakesExclusive, "no other fixture play carries a stakes line");
  let onlyHero75 = true;
  for (const h of playsA) { if (h.id !== 75 && (h.hero_url || h.hero_url_m)) { onlyHero75 = false; console.log(`    play ${h.id} unexpectedly has hero renditions`); } }
  ok(onlyHero75, "no other fixture play has hero renditions");

  /* The poster follows the cut. */
  console.log("— boot A: poster 20.0 → 15.0 —");
  let posterT = null;
  for (let i = 0; i < 45; i++) {
    const plays = await payload(); const p = plays.find((h) => h.id === 75);
    if (p && p.poster_time === 15.0) { posterT = 15.0; break; }
    await sleep(4000);
  }
  ok(posterT === 15.0, `play 75 poster_time settles at 15.0 — the V3 cut's opening frame (got ${posterT})`);
  ok(fs.existsSync(path.join(upDir, "poster-75-prerepick323.jpg")), "the outgoing poster is preserved as poster-75-prerepick323.jpg");

  /* Browser: toggle + stakes on both heroes, R310/R314 guards. */
  console.log("— boot A: browser (toggle, stakes, guards) —");
  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
  try {
    const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mob.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await mob.waitForFunction(() => { const v = document.querySelector("#hm309Hero .hd306-video"); return v && v.getAttribute("src"); }, null, { timeout: 60000 });
    const intro = await mob.evaluate(() => ({ hidden: document.querySelector("#homeIntro265").hidden, open: document.body.classList.contains("intro-open265") }));
    ok(intro.hidden && !intro.open, "R310/R307 guard: a fresh load lands on the homepage — the intro film did not open on arrival");
    const linkTxt = await mob.evaluate(() => { const b = document.querySelector("#homeHero309 .hero-watch326"); return b ? b.textContent.trim() : ""; });
    ok(/Watch Charlotte’s Highlight/.test(linkTxt), `→326: the gold link below the phone hero is retired — its line rides the video as the watch label ("${linkTxt}" — the fixture's featured play is Charlotte; test-r314 B6 documents the same)`);
    const phoneBox = await mob.locator("#hm309Hero .hero-snd323").boundingBox();
    ok(!!phoneBox && phoneBox.height >= 40 && phoneBox.width >= 40, `phone hero: the sound toggle is a ≥40px target (${phoneBox ? `${Math.round(phoneBox.width)}x${Math.round(phoneBox.height)}` : "missing"})`);
    /* The fixture's featured play is Charlotte (no stakes
       line), so play 75's stakes rendering is asserted on
       the builders' own output for the play-75 payload
       object, and the LIVE hero asserts the negative: the
       toggle rides it, no stakes overlay appears. */
    /* →326: the stakes line is retired on both heroes.
       Play 75's builder output now asserts the ABSENCE of
       the chip and the PRESENCE of its replacement (the
       watch label), and the LIVE hero asserts the same
       shape for the featured play. The server's hero_stakes
       payload asserts above are unchanged — the field still
       ships; only its render retired. */
    const phoneStakes = await mob.evaluate(() => { const p = ALL_PLAYS.find((h) => h.id === 75); const d = document.createElement("div"); d.innerHTML = hm311HeroHtml(p); const el = d.querySelector(".hero-stakes323"); const lab = d.querySelector(".hero-watch326"); return { stakes: el ? el.textContent.trim() : null, label: lab ? lab.textContent.trim() : null }; });
    ok(phoneStakes.stakes === null && phoneStakes.label === "Watch Kameron’s Walk-Off", `→326: phone hero: play 75 renders NO stakes chip — the watch label carries the line instead ("${phoneStakes.label}")`);
    const liveStakes = await mob.evaluate(() => ({ stakes: !!document.querySelector("#hm309Hero .hero-stakes323"), label: (document.querySelector("#homeHero309 .hero-watch326") || { textContent: "" }).textContent.trim() }));
    ok(liveStakes.stakes === false && liveStakes.label === "Watch Charlotte’s Highlight", "→326: phone hero: the featured play (Charlotte) renders NO stakes overlay — her watch label rides the video");
    const m0 = await mob.evaluate(() => document.querySelector("#hm309Hero .hd306-video").muted);
    ok(m0 === true, "phone hero: the video starts muted (muted autoplay unchanged)");
    await mob.locator("#hm309Hero .hero-snd323").click();
    const m1 = await mob.evaluate(() => document.querySelector("#hm309Hero .hd306-video").muted);
    ok(m1 === false, "phone hero: the first tap unmutes the hero (real audio state)");
    const pressed1 = await mob.evaluate(() => document.querySelector("#hm309Hero .hero-snd323").getAttribute("aria-pressed"));
    ok(pressed1 === "true", "phone hero: the toggle reports aria-pressed=true while sound is on");
    await mob.locator("#hm309Hero .hero-snd323").click();
    const m2 = await mob.evaluate(() => document.querySelector("#hm309Hero .hd306-video").muted);
    ok(m2 === true, "phone hero: the second tap re-mutes");
    const noStakes = await mob.evaluate(() => {
      const fake = { id: 999, title: "Ordinary Play", player_name: "Test Kid", media_kind: "file", hero_url: "/uploads/fake-hero.mp4", hero_url_m: "/uploads/fake-hero-m.mp4", stream_url: "/uploads/fake-stream.mp4" };
      const html = hm311HeroHtml(fake);
      return { stakes: html.includes("hero-stakes323"), toggle: html.includes("hero-snd323") };
    });
    ok(noStakes.stakes === false && noStakes.toggle === true, "a hero play WITHOUT a stakes line renders the toggle but no stakes overlay (renders as before, plus the toggle) — →326: no play renders the chip at all now; the toggle half still guards");

    const desk = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await desk.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await desk.waitForFunction(() => { const v = document.querySelector("#hd302Hero .hd306-video"); return v && v.getAttribute("src"); }, null, { timeout: 60000 });
    /* →324: the box read polls briefly — the toggle is the
       44px icon now and the carousel's first paint can lag
       the video-src wait by a frame or two (the R324 battery
       run read null once while the same selector's click
       asserts below all passed; test-r324 measures the box
       at 44x44 on its own waits). */
    let deskBox = null;
    for (let i = 0; i < 20 && !deskBox; i++) { deskBox = await desk.locator("#hd302Hero .hero-snd323").boundingBox().catch(() => null); if (!deskBox) await sleep(500); }
    ok(!!deskBox && deskBox.height >= 40 && deskBox.width >= 40, `desktop hero: the sound toggle is a ≥40px target (${deskBox ? `${Math.round(deskBox.width)}x${Math.round(deskBox.height)}` : "missing"})`);
    const deskStakes = await desk.evaluate(() => { const p = ALL_PLAYS.find((h) => h.id === 75); const d = document.createElement("div"); d.innerHTML = hd302HeroHtml(p); const el = d.querySelector(".hd306-slide .hero-stakes323"); const btn = d.querySelector(".hd306-slide .hd302-hero-btn"); return { stakes: el ? el.textContent.trim() : null, btn: btn ? btn.textContent.replace(/\s+/g, " ").trim() : null }; });
    ok(deskStakes.stakes === null && /Watch Kameron’s Walk-Off/.test(deskStakes.btn || ""), `→326: desktop hero: play 75's slide 1 renders NO stakes chip — the slide's own gold button carries the label ("${deskStakes.btn}")`);
    const deskLiveStakes = await desk.evaluate(() => !!document.querySelector("#hd302Hero .hero-stakes323"));
    ok(deskLiveStakes === false, "desktop hero: the featured play (Charlotte, no stakes line) renders NO stakes overlay — →326: no slide renders one");
    const d0 = await desk.evaluate(() => document.querySelector("#hd302Hero .hd306-video").muted);
    ok(d0 === true, "desktop hero: the video starts muted");
    await desk.locator("#hd302Hero .hero-snd323").click();
    const d1 = await desk.evaluate(() => document.querySelector("#hd302Hero .hd306-video").muted);
    ok(d1 === false, "desktop hero: the tap unmutes the hero");
    await desk.evaluate(() => hd306Step(1));
    await sleep(700);
    const dPaused = await desk.evaluate(() => document.querySelector("#hd302Hero .hd306-video").paused);
    ok(dPaused === true, "desktop hero: advancing the carousel pauses the hero (its audio cannot keep playing off-slide)");
    await desk.locator("#hd302Hero .hero-snd323").click();
    const d2 = await desk.evaluate(() => document.querySelector("#hd302Hero .hd306-video").muted);
    ok(d2 === true, "desktop hero: the second tap re-mutes");
  } finally { await browser.close(); }

  const stateA = {
    hero: fs.statSync(heroFile).mtimeMs, heroM: fs.statSync(heroMFile).mtimeMs,
    heroHash: sha256(heroFile), heroMHash: sha256(heroMFile),
  };
  await stop();

  /* ---------- boot B: a pre-R323 record re-derives exactly once ---------- */
  console.log("— boot B: r323 markers stripped (pre-R323 record) —");
  {
    const db = new DatabaseSync(dbPath);
    const row = db.prepare("SELECT enhance_json FROM highlights WHERE id=75").get();
    const ej = JSON.parse(row.enhance_json);
    delete ej.r316hero.r323enc;
    ej.r316hero.r318spec = "r318c:15:914x514@170:30-330";
    db.prepare("UPDATE highlights SET enhance_json=? WHERE id=75").run(JSON.stringify(ej));
    db.close();
  }
  ok(readHeroRecord() && readHeroRecord().r323enc === undefined, "the r323 marker is stripped for boot B (the pre-R323 state)");
  await boot();
  const recB = await waitRecord323();
  ok(recB && recB.r323enc === ENC323 && recB.r318spec === SPEC323, "boot B re-derives and re-stamps the V3 markers");
  const stateB = {
    hero: fs.statSync(heroFile).mtimeMs, heroM: fs.statSync(heroMFile).mtimeMs,
    heroHash: sha256(heroFile), heroMHash: sha256(heroMFile),
  };
  ok(stateB.hero > stateA.hero && stateB.heroM > stateA.heroM, "both renditions were re-derived on boot B (mtimes advanced)");
  const mvB = await probeFull(heroMFile);
  ok(Math.abs(mvB.dur - 27.24) <= 0.5 && mvB.br >= 0.9e6 && mvB.br <= 1.1e6, `the re-derived phone rendition holds the V3 spec (${mvB.dur.toFixed(2)}s, ${(mvB.br / 1e6).toFixed(3)} Mbps)`);
  await stop();

  /* ---------- boot C: markers present — no second re-derive ---------- */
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

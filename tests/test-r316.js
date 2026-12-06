/* Round 316 test — the six fixes Emil approved 2026-12-04:
   (1) the "YOUR MOMENT. YOUR HYPE." headline holds ONE line
   on the mobile homepage (360/390/430) and on desktop hero
   slide 1 (1280/1440/1920); (2) every Moment Pack control
   opens the Hype Frame STUDIO (play attached for
   play-specific doors, browse mode for the Store/hero door)
   with the pack pre-picked — the Round 289 sheet never
   opens; (3) play 75 gains slate-cut hero renditions
   (hero_url / hero_url_m): first frame is field footage,
   duration = the stream's minus the detected slate
   (~0.414s), the hero <video> uses them on desktop + phone,
   the feed keeps the stream source, and every other fixture
   play (incl. play 50's fade-in head) gets NO hero
   rendition; (4) Watch-feed slide changes never show a
   black frame — the outgoing frame / incoming poster holds
   until the incoming video renders, then crossfades;
   (5) board tiles rest on an <img> poster base (complete &&
   naturalWidth > 0 for all 15 plays), a 404'd variant falls
   back to the full poster, a 404'd full poster to the
   branded placeholder; (6) play 75's poster_time migrates
   17.5 → 20.0 at boot, its poster is re-grabbed from the
   20.0s frame (SSIM), its ?v= token moves, its Round 315
   variants refresh, and no other play's poster_time moves.
   Fixture PINNED to the 2026-12-02 nightly (the test-r299
   rule). Rig: the server boots from THIS tree (the hosting
   tree — the suite is copied to its root, like every round
   suite) with DATA_DIR = a COPY of the pinned
   nightly (DB + uploads), ffmpeg ENABLED (no
   HH_NO_STREAM192 — the hero stage rides the rendition
   switch; no HH_NO_FFMPEG), the other pipeline stages off,
   API keys blanked, OWNER_TOKEN set, mail captured.
   Run from the hosting tree root:
     node tests/test-r316.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn, execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9016;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r316-owner-token";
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
const run = (bin, args) => new Promise((resolve) => execFile(bin, args, { maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) => resolve({ err, stdout: String(stdout || ""), stderr: String(stderr || "") })));
async function probeDur(file) { const r = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]); return parseFloat(r.stdout.trim()) || 0; }
async function grabFrame(file, t, out) { const r = await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", String(t), "-i", file, "-frames:v", "1", "-q:v", "3", "-y", out]); return !r.err && fs.existsSync(out); }
async function ssim(a, b) { const r = await run("ffmpeg", ["-hide_banner", "-i", a, "-i", b, "-filter_complex", "ssim", "-f", "null", "-"]); const m = r.stderr.match(/All:([\d.]+)/); return m ? parseFloat(m[1]) : 0; }

async function main() {
  if (!fs.existsSync(path.join(NIGHTLY, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY);
  /* Expected poster_times from the PRISTINE fixture (the
     payload's resolution: r209.chosenTime, else r227time.t). */
  const fxDb = new DatabaseSync(path.join(NIGHTLY, "highlighthype.db"), { readOnly: true });
  const fxPlays = fxDb.prepare("SELECT id, enhance_json FROM highlights ORDER BY id").all();
  const fxNotify78 = (fxDb.prepare("SELECT notify_email FROM highlights WHERE id=78").get() || {}).notify_email || "";
  const fxPosterTime = {};
  for (const r of fxPlays) {
    let ej = {}; try { ej = r.enhance_json ? JSON.parse(r.enhance_json) : {}; } catch {}
    const ct = ej.r209 ? Number(ej.r209.chosenTime) : NaN;
    const t227 = ej.r227time ? Number(ej.r227time.t) : NaN;
    fxPosterTime[r.id] = Number.isFinite(ct) && ct > 0 ? ct : (Number.isFinite(t227) && t227 > 0 ? t227 : null);
  }
  fxDb.close();
  ok(fxPosterTime[75] === 17.5, `fixture truth: play 75 poster_time starts at 17.5 (got ${fxPosterTime[75]})`);

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r316-"));
  const dataDir = path.join(tmpRoot, "data");
  fs.cpSync(NIGHTLY, dataDir, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, OWNER_TOKEN: OWNER,
    SMTP_USER: "r316@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "",
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => { srvLog += d; }); srv.stderr.on("data", (d) => { srvLog += d; });
  const cleanup = () => { try { srv.kill("SIGKILL"); } catch {} try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {} };
  process.on("exit", cleanup);
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch { await sleep(500); } }
    if (!up) throw new Error("server did not come up. Log tail:\n" + srvLog.slice(-2500));

    /* ---------- (6) the poster re-pick migration ---------- */
    console.log("— (6) play 75 poster_time 17.5 → 20.0 —");
    let p75 = null, plays = [];
    for (let i = 0; i < 60; i++) {
      const r = await get("/api/highlights");
      plays = JSON.parse(r.body).highlights || [];
      p75 = plays.find((h) => h.id === 75) || null;
      if (p75 && p75.poster_time === 20.0) break;
      await sleep(1000);
    }
    ok(!!p75, "play 75 in the payload");
    ok(p75 && p75.poster_time === 20.0, `play 75 poster_time == 20.0 after boot (got ${p75 && p75.poster_time})`);
    let othersUntouched = true;
    for (const h of plays) { if (h.id !== 75 && !(h.id in { 71: 1, 66: 1, 51: 1 }) && (h.poster_time ?? null) !== (fxPosterTime[h.id] ?? null)) { othersUntouched = false; console.log(`    play ${h.id}: poster_time ${h.poster_time} != fixture ${fxPosterTime[h.id]}`); } }
    ok(othersUntouched, "no other play's poster_time moved — →318: beyond Round 318's own varied-frame re-picks (71→19.5, 66→17.5, 51→7.75; asserted in test-r318) — →319: play 71 then moves to 5.0 under the poster correction (asserted in test-r319)");
    /* The re-grab: poster-75.jpg on disk is the 20.0s frame. */
    const upDir = path.join(dataDir, "uploads");
    const stream75 = path.join(upDir, "1794695420867-8f5df70347ec-trimmed-stream.mp4");
    const poster75 = path.join(upDir, "poster-75.jpg");
    let tokenMoved = false, ssim20 = 0, ssim175 = 0;
    for (let i = 0; i < 90; i++) {
      const f20 = path.join(tmpRoot, "f20.jpg"), f175 = path.join(tmpRoot, "f175.jpg");
      if (await grabFrame(stream75, 20.0, f20) && await grabFrame(stream75, 17.5, f175)) {
        ssim20 = await ssim(poster75, f20); ssim175 = await ssim(poster75, f175);
        if (ssim20 > 0.9 && ssim175 < ssim20) { tokenMoved = true; break; }
      }
      await sleep(2000);
    }
    ok(tokenMoved, `poster-75.jpg is the 20.0s frame (SSIM vs 20.0s grab ${ssim20.toFixed(3)}, vs 17.5s grab ${ssim175.toFixed(3)})`);
    const sig = fs.statSync(poster75);
    const fresh75 = (JSON.parse((await get("/api/highlights")).body).highlights || []).find((h) => h.id === 75) || {};
    ok((fresh75.poster_url || "").includes(`?v=${sig.size}-${Math.round(sig.mtimeMs)}`), "poster_url ?v= token matches the re-grabbed file (size-mtime sig, read fresh after the grab)");
    const v640 = await get(p75.poster_url.replace("poster-75.jpg", "poster-75-640.jpg"));
    const v320 = await get(p75.poster_url.replace("poster-75.jpg", "poster-75-320.jpg"));
    ok(v640.status === 200 && fs.existsSync(path.join(upDir, "poster-75-640.jpg")), "poster-75-640.jpg variant serves for the new poster");
    ok(v320.status === 200 && fs.existsSync(path.join(upDir, "poster-75-320.jpg")), "poster-75-320.jpg variant serves for the new poster");
    ok(fs.statSync(path.join(upDir, "poster-75-640.jpg")).mtimeMs >= sig.mtimeMs - 1000, "the 640 variant is at least as fresh as the new poster");

    /* ---------- (3) hero slate cut ---------- */
    console.log("— (3) hero renditions —");
    let heroReady = false;
    for (let i = 0; i < 150; i++) {
      const r = await get("/api/highlights");
      plays = JSON.parse(r.body).highlights || [];
      p75 = plays.find((h) => h.id === 75) || p75;
      if (p75 && p75.hero_url && p75.hero_url_m) { heroReady = true; break; }
      await sleep(4000);
    }
    ok(heroReady, `play 75 hero_url + hero_url_m in the payload (got hero_url=${p75 && p75.hero_url}, hero_url_m=${p75 && p75.hero_url_m})`);
    const heroFile = path.join(upDir, path.basename((p75.hero_url || "").split("?")[0]) /* →322: hero URLs carry the R322 ?v= token; the file name is the part before it */);
    const heroMFile = path.join(upDir, path.basename((p75.hero_url_m || "").split("?")[0]) /* →322 */);
    ok(fs.existsSync(heroFile) && fs.existsSync(heroMFile), "both hero rendition files exist on disk");
    const streamDur = await probeDur(stream75);
    const heroDur = await probeDur(heroFile), heroMDur = await probeDur(heroMFile);
    const cut = streamDur - heroDur;
    ok(Math.abs(heroDur - 27.24) <= 0.5, `hero duration ≈27.24s (stream ${streamDur.toFixed(2)}s, hero ${heroDur.toFixed(2)}s) — →323: the hero is now the V3 edit (0-6.5 + 6.5-15 + 30-41, the 1.35-2.60 swing at 0.5x), superseding the R316/R318 "stream − start" shape; the slate still lies inside the skipped span`);
    ok(Math.abs(heroMDur - heroDur) < 0.35, `hero-m duration matches the hero's (${heroMDur.toFixed(2)}s vs ${heroDur.toFixed(2)}s)`);
    console.log(`    [r316 figures] play 75: stream ${fs.statSync(stream75).size}B/${streamDur.toFixed(2)}s → hero ${fs.statSync(heroFile).size}B/${heroDur.toFixed(2)}s, hero-m ${fs.statSync(heroMFile).size}B/${heroMDur.toFixed(2)}s, slate cut ${cut.toFixed(3)}s`);
    const hFirst = path.join(tmpRoot, "hero-first.jpg"), sFirst = path.join(tmpRoot, "stream-first.jpg"), sField = path.join(tmpRoot, "stream-field.jpg");
    await grabFrame(heroFile, 0, hFirst); await grabFrame(stream75, 0, sFirst); await grabFrame(stream75, 0.6, sField);
    const ssimSlate = await ssim(hFirst, sFirst), ssimField = await ssim(hFirst, sField);
    /* →318: the first frame is now the Hero C frame — the
       stream's 15.0s frame under the r318 crop (914x514 at
       x=30,y=170, scaled back to 1280x720). Build that
       reference and compare; the old 0.6s field frame must
       now score LOW (different moment, different framing). */
    const sCrop = path.join(tmpRoot, "stream-15-crop.jpg");
    await new Promise((res2) => execFile("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", "15", "-i", stream75, "-frames:v", "1", "-vf", "crop=914:514:30:170,scale=1280:720", "-q:v", "3", "-y", sCrop], () => res2()));
    const ssimCrop318 = await ssim(hFirst, sCrop);
    ok(ssimCrop318 > 0.9, `hero first frame is the cropped 15.0s frame (SSIM vs the direct crop ${ssimCrop318.toFixed(3)}) — →318 (was: the 0.6s field frame, now ${ssimField.toFixed(3)})`);
    ok(ssimSlate < 0.8, `hero first frame is NOT the slate (SSIM vs the stream's frame 0 ${ssimSlate.toFixed(3)})`);
    let onlyHero75 = true;
    for (const h of plays) { if (h.id !== 75 && (h.hero_url || h.hero_url_m)) { onlyHero75 = false; console.log(`    play ${h.id} unexpectedly has hero renditions`); } }
    ok(onlyHero75, "no other fixture play has hero renditions (play 50's fade-in head included)");

    /* ---------- browser ---------- */
    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
    const sheetClosed = (page) => page.evaluate(() => { const s = document.querySelector("#mpSheet289"); return !s || s.hidden || getComputedStyle(s).display === "none"; });
    const studioState = (page) => page.evaluate(() => ({
      playId: (typeof hfState !== "undefined" && hfState.play) ? hfState.play.id : null,
      browse: typeof hfState !== "undefined" && !!hfState.browse281,
      mpAdded: typeof hfState !== "undefined" && !!hfState.mpAdded287,
      mpCardsOnly: typeof hfState !== "undefined" && !!hfState.mpCardsOnly287,
      mpOption: typeof hfState !== "undefined" ? hfState.mpOption287 : "",
      studioVisible: (() => { const s = document.querySelector("#hfStudio"); return !!s && s.getClientRects().length > 0; })(),
    }));
    const closeStudio = (page) => page.evaluate(() => { const b = document.querySelector("#hfBackBtn246"); if (b) { b.click(); return; } if (typeof showHome === "function") showHome(); });

    /* ---------- (1) headline one line ---------- */
    console.log("— (1) headline one line —");
    const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mob.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await mob.waitForFunction(() => !!document.querySelector(".hm316-oneline"), null, { timeout: 30000 });
    for (const w of [360, 390, 430]) {
      await mob.setViewportSize({ width: w, height: 844 });
      await sleep(350);
      const m = await mob.evaluate(() => {
        const h2 = document.querySelector(".hm316-oneline");
        const cs = getComputedStyle(h2);
        return { oneLine: h2.offsetHeight <= parseFloat(cs.lineHeight) * 1.3, scrollW: h2.scrollWidth, clientW: h2.clientWidth, text: h2.textContent.replace(/\s+/g, " ").trim() };
      });
      ok(m.oneLine && m.scrollW <= m.clientW + 1, `mobile ${w}px: headline on ONE line inside its box (oneLine=${m.oneLine}, scrollW=${m.scrollW} ≤ clientW=${m.clientW}) — "${m.text}"`);
    }
    const desk = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await desk.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await desk.waitForFunction(() => !!document.querySelector(".hd316-oneline"), null, { timeout: 30000 });
    for (const w of [1280, 1440, 1920]) {
      await desk.setViewportSize({ width: w, height: 900 });
      await sleep(350);
      const m = await desk.evaluate(() => {
        const h2 = document.querySelector(".hd316-oneline");
        const cs = getComputedStyle(h2);
        return { oneLine: h2.offsetHeight <= parseFloat(cs.lineHeight) * 1.3, scrollW: h2.scrollWidth, boxW: h2.parentElement.clientWidth };
      });
      ok(m.oneLine && m.scrollW <= m.boxW + 1, `desktop ${w}px: slide-1 headline on ONE line inside the copy box (oneLine=${m.oneLine}, textW=${m.scrollW} ≤ boxW=${m.boxW})`);
    }
    const twoLineKept = await desk.evaluate(() => {
      const titles = [...document.querySelectorAll("#hd302Hero .hd302-hero-title")];
      return titles.length >= 3 && titles[0].classList.contains("hd316-oneline") && !titles[1].classList.contains("hd316-oneline") && titles[1].innerHTML.includes("<br>") && titles[2].innerHTML.includes("<br>");
    });
    ok(twoLineKept, "slides 2/3 keep their two-line titles (only slide 1 carries the one-line class)");

    /* ---------- (3b) hero <video> sources ---------- */
    console.log("— (3b) hero video sources —");
    const deskRes = await desk.evaluate(() => { const p = ALL_PLAYS.find((h) => h.id === 75); const f = ALL_PLAYS.find((h) => h.id === 79); const v = document.querySelector("#hd302Hero .hd306-slide video.hd306-video"); return { p75: heroSrc315(p), featured: f ? heroSrc315(f) : "", dom: v ? (v.getAttribute("src") || "") : "", fStream: f ? f.stream_url : "" }; });
    ok(deskRes.p75.split("?")[0].endsWith("-hero.mp4") /* →322: ignore the ?v= token */, `desktop: heroSrc315 resolves play 75 to its hero rendition (${deskRes.p75.split("/").pop()})`);
    ok(deskRes.dom === deskRes.featured && deskRes.featured === deskRes.fStream, `desktop: the featured play (79, no slate) keeps its stream source in the hero (${deskRes.dom.split("/").pop()})`);
    const mobRes = await mob.evaluate(() => { const p = ALL_PLAYS.find((h) => h.id === 75); const f = ALL_PLAYS.find((h) => h.id === 79); return { p75: heroSrc315(p), featured: f ? heroSrc315(f) : "", fStreamM: f ? f.stream_url_m : "" }; });
    ok(mobRes.p75.split("?")[0].endsWith("-hero-m.mp4") /* →322 */, `phone: heroSrc315 resolves play 75 to its hero phone rendition (${mobRes.p75.split("/").pop()})`);
    ok(mobRes.featured === mobRes.fStreamM && !!mobRes.fStreamM, `phone: the featured play (79, no slate) keeps its Round 315 phone encode (${mobRes.featured.split("/").pop()})`);

    /* ---------- (2) Moment Pack → studio ---------- */
    console.log("— (2) Moment Pack doors open the studio —");
    // (a) hero slide-3 button (desktop, browse mode)
    await desk.evaluate(() => { const slides = document.querySelectorAll("#hd302Hero .hd306-slide"); const b = slides[2] && slides[2].querySelector("button"); if (b) b.click(); });
    await sleep(600);
    let st = await studioState(desk);
    ok(st.browse === true && st.studioVisible && st.mpAdded && st.mpCardsOnly && st.mpOption === "pack", `hero slide-3 "Get the Moment Pack" → studio browse mode, pack pre-picked (browse=${st.browse}, added=${st.mpAdded}, cardsOnly=${st.mpCardsOnly}, option=${st.mpOption})`);
    ok(await sheetClosed(desk), "…and the Round 289 sheet did not open (hero door)");
    await closeStudio(desk);
    await sleep(300);
    // (b) Store section door (desktop, browse mode)
    await desk.evaluate(() => { const b = document.querySelector(".hs-mp-cta289"); if (b) b.click(); });
    await sleep(600);
    st = await studioState(desk);
    ok(st.browse === true && st.mpAdded && st.mpCardsOnly, `Store section pack door → studio browse mode, pack pre-picked (browse=${st.browse})`);
    ok(await sheetClosed(desk), "…and the sheet did not open (Store door)");
    await closeStudio(desk);
    await sleep(300);
    // (c) board tile 🎴 Pack (play 75)
    await desk.evaluate(() => { if (typeof showPanel === "function") showPanel("plays"); });
    await desk.waitForFunction(() => [...document.querySelectorAll(".tile-mp-btn290")].some((x) => (x.getAttribute("onclick") || "").includes("(75)")), null, { timeout: 20000 }).catch(() => {});
    const tileClicked = await desk.evaluate(() => { const b = document.querySelector('.tile-mp-btn290[onclick*="openMpStudio316(75)"]') || [...document.querySelectorAll(".tile-mp-btn290")].find((x) => (x.getAttribute("onclick") || "").includes("(75)")); if (b) { b.scrollIntoView(); b.click(); return true; } return false; });
    ok(tileClicked, "board tile 🎴 Pack button for play 75 found + clicked");
    await sleep(600);
    st = await studioState(desk);
    ok(st.playId === 75 && st.mpAdded && st.mpCardsOnly && st.mpOption === "pack", `tile 🎴 Pack → studio with play 75 attached, pack pre-picked (play=${st.playId}, option=${st.mpOption})`);
    ok(await sheetClosed(desk), "…and the sheet did not open (tile door)");
    await closeStudio(desk);
    await sleep(300);
    // (d) play-detail "Get the Moment Pack" (play 71)
    await desk.evaluate(() => { if (typeof goToPlayCard === "function") goToPlayCard(71); else if (typeof openPlayDetail === "function") openPlayDetail(71); });
    await desk.waitForFunction(() => [...document.querySelectorAll("button")].some((x) => (x.getAttribute("onclick") || "").includes("openMpStudio316(71)")), null, { timeout: 20000 }).catch(() => {});
    await sleep(400);
    const detailClicked = await desk.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => (x.getAttribute("onclick") || "").includes("openMpStudio316(71)") && /Moment Pack/.test(x.textContent)); if (b) { b.click(); return true; } return false; });
    ok(detailClicked, "play-detail Moment Pack button for play 71 found + clicked");
    await sleep(600);
    st = await studioState(desk);
    ok(st.playId === 71 && st.mpAdded && st.mpCardsOnly, `detail door → studio with play 71 attached, pack pre-picked (play=${st.playId})`);
    ok(await sheetClosed(desk), "…and the sheet did not open (detail door)");
    await closeStudio(desk);
    await sleep(300);
    // (e) athlete card MP button (cardHtml, play 78 — Kameron's other play)
    /* →318: Kameron's profile pin resolves to his most
       recent play (78), and the pinned play no longer also
       renders in the list (the de-dup fix) — so pin his
       OTHER play (75) through the guardian door first,
       which leaves 78 listed as the card under test. */
    await desk.evaluate(async (email) => { const p = (typeof ALL_PLAYS !== "undefined" ? ALL_PLAYS : []).find((h) => h.id === 78); if (p) await fetch("/api/profile/update", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, athleteId: p.athlete_id || p.athlete_group || "", pinPlayId: 75 }) }); }, fxNotify78);
    await desk.evaluate(() => { const p = (typeof ALL_PLAYS !== "undefined" ? ALL_PLAYS : []).find((h) => h.id === 78); if (p && typeof openAthlete === "function") openAthlete(p.athlete_id || p.athlete_group || ""); });
    await desk.waitForFunction(() => [...document.querySelectorAll("#athleteBoard button")].some((x) => (x.getAttribute("onclick") || "").includes("openMpStudio316(78)")), null, { timeout: 20000 }).catch(() => {});
    await sleep(400);
    const cardClicked = await desk.evaluate(() => { const b = [...document.querySelectorAll("#athleteBoard button")].find((x) => (x.getAttribute("onclick") || "").includes("openMpStudio316(78)")); if (b) { b.click(); return true; } return false; });
    ok(cardClicked, "athlete-card Moment Pack button for play 78 found + clicked");
    await sleep(600);
    st = await studioState(desk);
    ok(st.playId === 78 && st.mpAdded && st.mpCardsOnly, `athlete-card door → studio with play 78 attached (play=${st.playId})`);
    ok(await sheetClosed(desk), "…and the sheet did not open (card door)");
    await closeStudio(desk);
    await sleep(300);
    // (f) mobile merch door — →324: the pair's "Get the Moment Pack"
    // door (mpStorePick289, browse + pack pre-picked) left the
    // homepage with the pair. The homepage's one merch door is now
    // the compact shop section's "Shop Hype Frame" button, which
    // rides the R316 studio door with the Kameron sample attached.
    await mob.evaluate(() => { const b = document.querySelector('#homeShop324 .hs324-btn'); if (b) b.click(); });
    await mob.waitForFunction(() => typeof hfState !== "undefined" && hfState.play && hfState.play.id === 75, null, { timeout: 15000 }).catch(() => {});
    await sleep(400);
    st = await studioState(mob);
    ok(st.playId === 75 && st.studioVisible, `mobile merch "Shop Hype Frame" → studio with the Kameron sample (play 75) attached (play=${st.playId})`);
    ok(await sheetClosed(mob), "…and the sheet did not open (mobile merch door)");
    // (g) Crown claimed → the pre-pick resolves to pack-only (R292 rule)
    const claimDb = new DatabaseSync(path.join(dataDir, "highlighthype.db"));
    claimDb.prepare("INSERT INTO crown_claims (highlight_id, order_id, claimed_at) VALUES (71, 0, ?)").run(new Date().toISOString());
    claimDb.close();
    await mob.reload({ waitUntil: "domcontentloaded" });
    await mob.waitForFunction(() => (typeof ALL_PLAYS !== "undefined") && ALL_PLAYS.some((h) => h.id === 71 && h.crownClaimed), null, { timeout: 30000 });
    await mob.evaluate(() => openMpStudio316(71));
    await sleep(600);
    const crownSt = await mob.evaluate(() => ({
      option: hfState.mpOption287, crownGone: !!hfState.mpCrownGone287,
      crownBtnHidden: (() => { const b = document.querySelector('[data-hf-mp-opt292="crown"], [data-hf-mp-opt292="combo"]'); return b ? (b.hidden || getComputedStyle(b).display === "none" || b.hasAttribute("disabled")) : null; })(),
    }));
    ok(crownSt.option === "pack", `claimed play 71: the studio pre-pick resolves to pack-only (option=${crownSt.option}, crownGone=${crownSt.crownGone})`);

    /* ---------- (5) board tiles ---------- */
    console.log("— (5) board tiles load cleanly —");
    const board = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await board.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await board.waitForFunction(() => document.querySelectorAll("[data-full316]").length > 0, null, { timeout: 30000 });
    await board.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 100)); } window.scrollTo(0, 0); });
    /* "After settle": visit BOTH leaderboard tabs (a lazy
       thumb in the inactive tab panel legitimately loads
       only when its tab is shown — that is the browser's
       lazy contract, not a tile defect), scroll again, and
       give lazy imgs + first-time server variant
       generations the time a real visit gives them. The
       assertion then covers every LAID-OUT tile img — an
       img in a display:none subtree is not a presented
       tile; its chain is covered by the board + 404 checks. */
    await board.evaluate(async () => {
      const tabs = [...document.querySelectorAll("#homeLb230 button, .hd302-lb button")].filter((b) => /Hall of Fame|This Month/.test(b.textContent));
      for (const b of tabs) { b.click(); await new Promise((r) => setTimeout(r, 700)); }
      for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); }
      window.scrollTo(0, 0);
    });
    /* Wait for the home render itself to settle first: the
       laid-out tile count must hold steady (and reach the
       full desktop set) before completeness means anything —
       under load the sections stream in over several seconds. */
    await board.waitForFunction(() => {
      const n = [...document.querySelectorAll(".view-home [data-full316]")].filter((img) => img.getClientRects().length > 0).length;
      if (window.__r316lastN === n) window.__r316stable = (window.__r316stable || 0) + 1; else { window.__r316lastN = n; window.__r316stable = 0; }
      return n >= 6 && window.__r316stable >= 3;
    }, null, { timeout: 45000, polling: 500 }).catch(() => {});
    await board.waitForFunction(() => [...document.querySelectorAll(".view-home [data-full316]")].filter((img) => img.getClientRects().length > 0).every((img) => img.complete), null, { timeout: 30000 }).catch(() => {});
    await sleep(400);
    const homeTiles = await board.evaluate(() => [...document.querySelectorAll(".view-home [data-full316]")].filter((img) => img.getClientRects().length > 0).map((img) => ({ src: (img.getAttribute("src") || "").split("/").pop().split("?")[0], complete: img.complete, nw: img.naturalWidth })));
    const homeLoaded = homeTiles.filter((t) => t.complete && t.nw > 0);
    if (homeLoaded.length !== homeTiles.length) console.log("    unloaded home imgs:", JSON.stringify(homeTiles.filter((t) => !(t.complete && t.nw > 0))));
    ok(homeTiles.length >= 6 && homeLoaded.length === homeTiles.length, `homepage tile imgs all loaded (${homeLoaded.length}/${homeTiles.length} laid-out imgs complete with naturalWidth > 0)`);
    /* The phone homepage carries its own tile set (hero
       track, More Plays rail, leaderboard rows, battle
       teaser) in the mobile subtree — same check there. */
    const homePhone = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await homePhone.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await homePhone.waitForFunction(() => [...document.querySelectorAll(".view-home [data-full316]")].some((img) => img.getClientRects().length > 0), null, { timeout: 20000 }).catch(() => {});
    await homePhone.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 450) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); } window.scrollTo(0, 0); });
    await homePhone.waitForFunction(() => [...document.querySelectorAll(".view-home [data-full316]")].filter((img) => img.getClientRects().length > 0).every((img) => img.complete), null, { timeout: 30000 }).catch(() => {});
    const homePhoneTiles = await homePhone.evaluate(() => [...document.querySelectorAll(".view-home [data-full316]")].filter((img) => img.getClientRects().length > 0).map((img) => ({ complete: img.complete, nw: img.naturalWidth })));
    const homePhoneLoaded = homePhoneTiles.filter((t) => t.complete && t.nw > 0);
    if (homePhoneLoaded.length !== homePhoneTiles.length) console.log("    unloaded phone-home imgs:", JSON.stringify(homePhoneTiles.filter((t) => !(t.complete && t.nw > 0))));
    ok(homePhoneTiles.length >= 6 && homePhoneLoaded.length === homePhoneTiles.length, `phone homepage tile imgs all loaded (${homePhoneLoaded.length}/${homePhoneTiles.length} laid-out imgs complete with naturalWidth > 0)`);
    await homePhone.close().catch(() => {});
    await board.evaluate(() => { if (typeof showPanel === "function") showPanel("plays"); });
    await sleep(1200);
    /* Scroll the board so the gate loads its tiles, then settle. */
    await board.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } window.scrollTo(0, 0); });
    await sleep(2500);
    const tileReport = await board.evaluate(() => {
      const bases = [...document.querySelectorAll(".tile-media .tile-poster316")];
      return { count: bases.length, loaded: bases.filter((img) => img.complete && img.naturalWidth > 0).length,
        plays: [...document.querySelectorAll(".tile-media")].map((t) => { const m = (t.closest("[data-play-id]") || {}).dataset; return m ? m.playId : null; }) };
    });
    ok(tileReport.count >= 9 && tileReport.loaded === tileReport.count, `board tiles: every tile's poster <img> loaded (${tileReport.loaded}/${tileReport.count}) — →320: the floor is 9, not 15 (the six sample plays were removed at boot, item 11)`);
    /* Variant 404 → full poster. */
    const fb = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await fb.route("**/uploads/poster-71-640.jpg**", (route) => route.fulfill({ status: 404, body: "nope" }));
    await fb.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await fb.waitForFunction(() => [...document.querySelectorAll("[data-full316]")].some((img) => (img.getAttribute("data-full316") || "").includes("poster-71")), null, { timeout: 30000 });
    await fb.evaluate(async () => { window.scrollTo(0, 300); await new Promise((r) => setTimeout(r, 300)); });
    await fb.waitForFunction(() => { const img = [...document.querySelectorAll("[data-full316]")].find((i) => (i.getAttribute("data-full316") || "").includes("poster-71")); return !!img && (img.getAttribute("src") || "").includes("poster-71.jpg") && !(img.getAttribute("src") || "").includes("-640") && img.complete && img.naturalWidth > 0; }, null, { timeout: 20000 }).catch(() => {});
    await sleep(400);
    const fbState = await fb.evaluate(() => { const img = [...document.querySelectorAll("[data-full316]")].find((i) => (i.getAttribute("data-full316") || "").includes("poster-71")); return img ? { src: img.getAttribute("src") || "", nw: img.naturalWidth, complete: img.complete } : null; });
    ok(!!fbState && fbState.src.includes("poster-71.jpg") && !fbState.src.includes("-640") && fbState.complete && fbState.nw > 0, `variant 404 → the tile falls back to the full poster (src=${fbState && fbState.src.split("/").pop()}, naturalWidth=${fbState && fbState.nw})`);
    await fb.close();
    /* Variant + full 404 → branded placeholder. */
    const pb = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await pb.route("**/uploads/poster-71*.jpg**", (route) => route.fulfill({ status: 404, body: "nope" }));
    await pb.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await pb.waitForFunction(() => [...document.querySelectorAll("[data-full316]")].some((img) => (img.getAttribute("data-full316") || "").includes("poster-71")), null, { timeout: 30000 });
    await sleep(2000);
    const pbState = await pb.evaluate(() => {
      const img = [...document.querySelectorAll("[data-full316]")].find((i) => (i.getAttribute("data-full316") || "").includes("poster-71"));
      if (!img) return null;
      const ph = img.parentElement && img.parentElement.querySelector(".tile-ph316");
      return { imgHidden: img.style.display === "none", phShown: !!ph && !ph.hidden && ph.classList.contains("tile-ph-on316"), phText: ph ? ph.textContent.replace(/\s+/g, " ").trim() : "" };
    });
    ok(!!pbState && pbState.imgHidden && pbState.phShown && /HIGHLIGHTHYPE/.test(pbState.phText), `variant + full poster 404 → branded placeholder with the play title (shown=${pbState && pbState.phShown}, text="${pbState && pbState.phText}")`);
    await pb.close();

    /* ---------- (4) feed transitions ---------- */
    console.log("— (4) feed transitions never show black —");
    const feed = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await feed.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await feed.waitForFunction(() => typeof openPlay189 === "function" && typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.length >= 9, null, { timeout: 30000 }); /* →320: >= 9, not 10 — the sample plays were removed (item 11) */
    await feed.evaluate(() => { openFeed189(ALL_PLAYS.map((h) => h.id), ALL_PLAYS[0].id, null); });
    await feed.waitForFunction(() => typeof feed189 !== "undefined" && feed189.open && document.querySelectorAll("[data-feed-slide]").length > 3, null, { timeout: 30000 });
    const feedIds = await feed.evaluate(() => feed189.ids.slice());
    const feedSrc75 = await feed.evaluate(() => { const s = document.querySelector('[data-feed-slide="75"]'); const v = s && s.querySelector("video"); return v ? (v.getAttribute("src") || v.currentSrc || "") : ""; });
    if (feedIds.includes(75)) ok(feedSrc75.includes("-trimmed-stream.mp4") && !feedSrc75.includes("-hero"), `feed keeps play 75's STREAM source, not the hero rendition (${feedSrc75.split("/").pop()})`);
    await feed.evaluate(() => {
      window.__s316 = [];
      const sampleSlide = (slide) => {
        if (!slide) return null;
        const hold = slide.querySelector(".feed316-hold");
        const v = slide.querySelector("video");
        const c = document.createElement("canvas"); c.width = 64; c.height = 36;
        const x = c.getContext("2d", { willReadFrequently: true });
        let el = null, via = "none";
        const holdVis = !!hold && parseFloat(getComputedStyle(hold).opacity) > 0.5 && hold.complete && hold.naturalWidth > 0;
        if (holdVis) { el = hold; via = "hold"; }
        else if (v && v.readyState >= 2) { el = v; via = "video"; }
        if (!el) return { via, bad: true, mean: 0, blackFrac: 1 };
        try { x.drawImage(el, 0, 0, 64, 36); } catch (e) { return { via, bad: true, mean: 0, blackFrac: 1 }; }
        const d = x.getImageData(0, 0, 64, 36).data;
        let sum = 0, black = 0; const n = d.length / 4;
        for (let i = 0; i < d.length; i += 4) { const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; sum += lum; if (lum < 8) black++; }
        const mean = sum / n, blackFrac = black / n;
        return { via, bad: mean < 3 && blackFrac > 0.98, mean: Math.round(mean * 10) / 10, blackFrac: Math.round(blackFrac * 100) / 100 };
      };
      window.__s316timer = setInterval(() => {
        const slides = [...document.querySelectorAll("[data-feed-slide]")];
        const idx = typeof feed189 !== "undefined" ? feed189.index : 0;
        for (const j of [idx, idx + 1]) { const s = sampleSlide(slides[j]); if (s) window.__s316.push({ slide: j, ...s }); }
      }, 90);
    });
    let badSamples = 0, totalSamples = 0, transitions = 0;
    const steps = Math.min(feedIds.length - 1, 14);
    for (let sIdx = 0; sIdx < steps; sIdx++) {
      await feed.evaluate(() => { window.__s316 = []; if (typeof feedStep306 === "function") feedStep306(1); });
      await sleep(1500);
      const batch = await feed.evaluate(() => window.__s316.slice());
      totalSamples += batch.length;
      badSamples += batch.filter((s) => s.bad).length;
      transitions++;
      const bad = batch.filter((s) => s.bad);
      if (bad.length) console.log(`    transition ${sIdx + 1}: ${bad.length} bad samples`, JSON.stringify(bad.slice(0, 3)));
    }
    await feed.evaluate(() => { clearInterval(window.__s316timer); });
    ok(transitions >= 8, `swiped through ${transitions} feed transitions (${feedIds.length} plays in the feed)`);
    ok(totalSamples > 60, `transition sampling collected ${totalSamples} frame samples`);
    ok(badSamples === 0, `no fully-black frame in any transition sample (${badSamples} bad of ${totalSamples})`);
    const settled = await feed.evaluate(() => {
      const slides = [...document.querySelectorAll("[data-feed-slide]")];
      const s = slides[feed189.index];
      const hold = s && s.querySelector(".feed316-hold");
      const v = s && s.querySelector("video");
      return { holdOut: !!hold && hold.classList.contains("feed316-out"), playing: !!v && !v.paused, rs: v ? v.readyState : 0 };
    });
    ok(settled.holdOut && settled.playing, `settled slide: poster hold crossfaded out, video playing (holdOut=${settled.holdOut}, playing=${settled.playing}, readyState=${settled.rs})`);

    await browser.close();
  } finally {
    cleanup();
  }
  console.log(`\nR316: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error("R316 ERROR:", e.message); process.exit(2); });

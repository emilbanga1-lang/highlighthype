/* Round 307 (2026-12-03, Emil): the intro film NO LONGER
   plays on arrival — "replace the film with the carousel."
   A plain landing opens straight onto the homepage: the
   desktop hero carousel (Round 306) is the first thing
   playing, phones land on the swipe feed. The film itself
   is untouched and still opens from its Brand film doors
   (header button / menu item); every overlay behavior
   (Skip, sound, tap-to-pause, ended) is unchanged once
   open. The fixture night is PINNED to 2026-12-02
   (test-r299). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
const FIXTURE = path.join(NIGHTLY, "2026-12-02", "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: the 2026-12-02 nightly backup DB exists");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r307-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
fs.cpSync(path.join(NIGHTLY, "2026-12-02", "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });

const PORT = 9007, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r307-owner-token";

const server = spawn(process.execPath, ["server.js"], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT), DATA_DIR, OWNER_TOKEN: OWNER,
    SMTP_USER: "owner@example.com", SMTP_PASS: "x",
    HH_MAIL_CAPTURE: path.join(DATA_DIR, "mail.jsonl"),
    OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "",
    HH_NO_FFMPEG: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1",
    HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", (d) => (serverLog += d));
server.stderr.on("data", (d) => (serverLog += d));

let browser = null;
try {
  for (let i = 0; i < 60; i++) { try { const h = await fetch(BASE + "/api/health"); if (h.ok) break; } catch { /* not up yet */ } await sleep(500); }

  /* ---------- A. statics ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=309"'), "A: app.js pin is v307");
  assert(home.includes('href="styles.css?v=309"'), "A: styles pin is v307");
  assert(home.includes('id="homeIntro265"'), "A: the intro overlay markup still ships (the film is kept, just not auto-played)");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("Round 307"), "A: the Round 307 change is in app.js");
  assert(!appSrc.includes("introShouldShow265()) openIntro265()"), "A: the arrival auto-open call is gone");
  assert(appSrc.includes('getElementById("brandFilmBtn265")') && appSrc.includes('getElementById("menuBrandFilm265")'), "A: both Brand film doors stay wired to open the film on demand");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });

  /* ---------- B. desktop arrival: no film, carousel playing ---------- */
  const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageB = await ctxB.newPage();
  pageB.on("pageerror", (e) => console.log("  [pageerror:desk]", String(e).slice(0, 200)));
  await pageB.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(1200);
  const arrB = await pageB.evaluate(() => {
    const ov = document.getElementById("homeIntro265");
    const v = document.getElementById("introVideo265");
    return { hidden: ov ? ov.hidden : null,
      lock: document.body.classList.contains("intro-open265"),
      filmSrc: v ? (v.getAttribute("src") || "") : "missing" };
  });
  assert(arrB.hidden === true, "B1: the intro overlay stays hidden on a plain desktop landing");
  assert(arrB.lock === false, "B1: the page is not scroll-locked on arrival");
  assert(arrB.filmSrc === "", "B1: the film file is not even fetched on arrival (no src set)");
  /* →309 REPAIR: a plain landing now opens the ARRIVAL SWIPE
     FEED over the homepage (Round 309, Emil) — the film rule
     above is unchanged, but the carousel-rotation check below
     now rides the feed's own exit: Continue to homepage
     closes the feed, and only then can the rotation run
     (while the feed is open it holds, by the R309 rule). */
  await pageB.click("#feedContinue309");
  await pageB.waitForFunction(() => typeof feed189 !== "undefined" && !feed189.open, null, { timeout: 10000 }).catch(() => {});
  await pageB.waitForFunction(() => document.querySelectorAll("#hd302WatchGrid .hd302-tile").length === 4, null, { timeout: 25000 }).catch(() => {});
  const tilesB = await pageB.evaluate(() => document.querySelectorAll("#hd302WatchGrid .hd302-tile").length);
  assert(tilesB === 4, "B1: the homepage grid renders immediately (got " + tilesB + " tiles)");
  /* the carousel rotates once the visitor is on the homepage
     with NO closeIntro call — the film never stood in between
     (→309: the arrival feed did, and Continue dismissed it
     above; the rotation is the homepage's own from there) */
  await pageB.waitForFunction(() => { const t = document.querySelector("#hd306Track"); return t && t.style.transform.includes("-100%"); }, null, { timeout: 16000 }).catch(() => {});
  const trB = await pageB.evaluate(() => { const t = document.querySelector("#hd306Track"); return t ? t.style.transform : ""; });
  assert(trB.includes("-100%"), "B2: the hero carousel auto-swiped to slide 2 on arrival, no film in between (transform \"" + trB + "\")");

  /* ---------- C. the Brand film door still opens the film ---------- */
  await pageB.click("#brandFilmBtn265");
  await pageB.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 }).catch(() => {});
  const doorC = await pageB.evaluate(() => ({ hidden: document.getElementById("homeIntro265").hidden, lock: document.body.classList.contains("intro-open265") }));
  assert(doorC.hidden === false && doorC.lock === true, "C: the header Brand film button still opens the film (overlay up, page locked)");
  await pageB.click("#introSkip265");
  await pageB.waitForFunction(() => document.getElementById("homeIntro265").hidden, null, { timeout: 10000 }).catch(() => {});
  const skipC = await pageB.evaluate(() => document.getElementById("homeIntro265").hidden);
  assert(skipC === true, "C: Skip still closes the film");

  /* ---------- D. phone arrival: straight onto the feed ---------- */
  const ctxD = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageD = await ctxD.newPage();
  pageD.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await pageD.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(1200);
  const arrD = await pageD.evaluate(() => {
    const ov = document.getElementById("homeIntro265");
    const feed = document.getElementById("homeFeed265");
    return { hidden: ov ? ov.hidden : null, lock: document.body.classList.contains("intro-open265"), feed: !!feed,
      feedOpen: typeof feed189 !== "undefined" ? feed189.open : null };
  });
  assert(arrD.hidden === true && arrD.lock === false, "D: on a phone the film does not open on arrival either");
  assert(arrD.feed === true, "D: the swipe feed section is right there on arrival");
  /* →309: on a phone the arrival is now the swipe PAGE
     itself — the full-screen feed opens over the homepage
     (this is the landing R307's header promised: "phones
     land on the swipe feed"). */
  assert(arrD.feedOpen === true, "D: →309 — the phone arrival opens the full-screen swipe feed");

  /* ---------- E. deep link guard ---------- */
  const ctxE = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageE = await ctxE.newPage();
  await pageE.goto(BASE + "/?view=fame", { waitUntil: "domcontentloaded" });
  await sleep(800);
  const arrE = await pageE.evaluate(() => document.getElementById("homeIntro265").hidden);
  assert(arrE === true, "E: a targeted landing (?view=fame) shows no film, as before");

  console.log(`test-r307: ${ok} passed, ${failed} failed`);
  if (failed) { console.log(serverLog.slice(-800)); process.exitCode = 1; }
} finally {
  try { if (browser) await browser.close(); } catch { /* already gone */ }
  try { server.kill("SIGTERM"); } catch { /* already gone */ }
  await sleep(300);
  try { fs.rmSync(DATA_DIR, { recursive: true, force: true }); } catch { /* tmp litter is reaped by the OS */ }
}

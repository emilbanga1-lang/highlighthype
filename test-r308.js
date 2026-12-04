/* Round 308 (2026-12-03, Emil): the hoodie flash. "When I
   go to the site it flashed a hoodie then goes to the home
   page." The homepage Hype Frame card (#merchTeaser125) was
   the one home block NOT hidden in the static markup, so a
   landing painted it — big hoodie photo and all — in the
   gap before the app booted and the feed took its place at
   the top. (Before Round 307 the intro film covered the
   same gap; removing the film exposed it.) The section now
   starts hidden like every other home section, and
   renderHome230 lifts the flag in the same pass that
   paints the rest of the home. The fixture night is PINNED
   to 2026-12-02 (test-r299). */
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

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r308-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
fs.cpSync(path.join(NIGHTLY, "2026-12-02", "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });

const PORT = 9008, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r308-owner-token";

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
  assert(home.includes('src="app.js?v=310"'), "A: app.js pin is v308");
  assert(home.includes('href="styles.css?v=310"'), "A: styles pin is v308");
  assert(home.includes('<div class="merch-teaser125 view-home" id="merchTeaser125" hidden>'), "A: the merch teaser starts hidden in the markup");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("Round 308") && appSrc.includes('merch308.hidden = false'), "A: renderHome230 lifts the flag in the home pass");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });

  /* ---------- B. phone: no hoodie in the pre-boot paint ---------- */
  const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageB = await ctxB.newPage();
  pageB.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await pageB.route("**/app.js*", async (route) => { await sleep(2500); await route.continue(); });
  await pageB.goto(BASE + "/", { waitUntil: "commit" });
  await sleep(1200); /* CSS painted, app.js still in flight */
  const preB = await pageB.evaluate(() => {
    const m = document.getElementById("merchTeaser125");
    const img = document.querySelector(".hft207-hero-img");
    const ir = img ? img.getBoundingClientRect() : null;
    return { hidden: m ? m.hidden : null,
      imgInViewport: !!(ir && ir.width > 0 && ir.top < 844 && ir.bottom > 0),
      introHidden: document.getElementById("homeIntro265").hidden };
  });
  assert(preB.hidden === true, "B1: pre-boot, the merch teaser is hidden (no hoodie flash)");
  assert(preB.imgInViewport === false, "B1: pre-boot, the hoodie photo is nowhere in the viewport");
  assert(preB.introHidden === true, "B1: pre-boot, the intro overlay is hidden too (arrival stays clean)");
  /* let the boot land */
  await pageB.waitForFunction(() => { const m = document.getElementById("merchTeaser125"); return m && m.hidden === false; }, null, { timeout: 20000 }).catch(() => {});
  await pageB.waitForFunction(() => { const f = document.getElementById("homeFeed265"); return f && !f.hidden; }, null, { timeout: 20000 }).catch(() => {});
  const postB = await pageB.evaluate(() => {
    const m = document.getElementById("merchTeaser125");
    const f = document.getElementById("homeFeed265");
    const mr = m.getBoundingClientRect(), fr = f.getBoundingClientRect();
    return { merchHidden: m.hidden, feedTop: fr.top + window.scrollY, merchTop: mr.top + window.scrollY };
  });
  assert(postB.merchHidden === false, "B2: after boot the merch teaser is shown again (the card is not lost)");
  assert(postB.merchTop > postB.feedTop, "B2: and it sits below the feed in the page, where it belongs");
  /* →310 REPAIR (was →309): the arrival swipe feed whose
     scroll lock this dismissal served is REMOVED — the
     phone landing is the homepage itself and the page
     scrolls freely. One timing consequence: the R309
     dismissal also cancelled the Round 261 top guard
     (feedContinue309 called hhCancelTopGuard261), which
     made this scroll deterministic. The guard itself is
     unchanged product behavior — it reasserts the top
     against gesture-less scrolls for 3.4s after boot and
     stands down on any real touch/wheel/key — so the
     scroll below waits out its window (arm + 3.4s; the
     arm precedes the waits above) instead of racing it. */
  await sleep(3600);
  await pageB.evaluate(() => document.getElementById("merchTeaser125").scrollIntoView());
  /* the hero img is loading="lazy" — wait for the real load
     before measuring it */
  await pageB.waitForFunction(() => { const i = document.querySelector(".hft207-hero-img"); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 }).catch(() => {});
  await sleep(400);
  const visB = await pageB.evaluate(() => {
    const img = document.querySelector(".hft207-hero-img");
    const r = img.getBoundingClientRect();
    return r.top < 844 && r.bottom > 0 && r.width > 100;
  });
  assert(visB === true, "B2: scrolled to it, the hoodie card renders normally");

  /* ---------- C. desktop: the desk home still owns the page ---------- */
  const ctxC = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageC = await ctxC.newPage();
  pageC.on("pageerror", (e) => console.log("  [pageerror:desk]", String(e).slice(0, 200)));
  await pageC.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await pageC.waitForFunction(() => !!document.querySelector("#hd306Track"), null, { timeout: 25000 }).catch(() => {});
  await sleep(600);
  const deskC = await pageC.evaluate(() => {
    const m = document.getElementById("merchTeaser125");
    return { desk: document.body.classList.contains("desk-home302"),
      merchDisplay: getComputedStyle(m).display,
      hero: !!document.querySelector("#hd306Track") };
  });
  assert(deskC.desk === true && deskC.hero === true, "C: the desktop homepage renders as before");
  assert(deskC.merchDisplay === "none", "C: on desktop the merch teaser stays CSS-hidden under the desk home (its unhide is attribute-only)");
} catch (e) {
  failed++;
  console.log("  ✗ suite error:", String(e && e.message || e).slice(0, 300));
  console.log(serverLog.slice(-800));
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
}
console.log(`test-r308: ${ok} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

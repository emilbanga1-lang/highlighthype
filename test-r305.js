/* Round 305 (2026-12-03, Emil): the studio build page's
   Subtotal bar on PHONES moves into the page. His screenshot
   of the R298 build: the bar was pinned flush to the bottom
   of the screen but sat ON the Step 1 style cards — their
   visible area ended exactly at the bar's top edge, so the
   first choice on the page opened half-covered. Offered two
   fixes, he picked "Move the bar into the page on phones"
   (the Round 237 treatment). At ≤640px the bar is now a
   plain in-flow block at the pane foot: position:static, the
   fixed overlay's 54px side insets and 200px bottom reserve
   retired, its top shadow gone. Desktop keeps the R293
   sticky bar. The fixture night is PINNED to 2026-12-02
   (see test-r299's note).
   A. statics: pins v305; the R305 block shipped after the
   R298 fixed rule; the desktop sticky base rule intact.
   B. PHONE (390×844), browse-mode studio: the bar is
   static, below the fold on load, intersecting nothing;
   scrolled into view it sits directly after the Moment
   Pack section with the pane's bottom padding at 16px; the
   Subtotal still paints by mode; the Review flow still
   runs from the in-flow bar through the picker gate.
   C. DESKTOP (1280×800): the bar is still position:sticky
   at $110.00 — the R293 behavior stands. */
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

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r305-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
fs.cpSync(path.join(NIGHTLY, "2026-12-02", "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });

const PORT = 9005, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r305-owner-token";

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
  assert(home.includes('src="app.js?v=315"'), "A: app.js pin is v305");
  assert(home.includes('href="styles.css?v=315"'), "A: styles pin is v305");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes("Round 305") && cssSrc.includes(".hf-stickybar293{position:static;padding-left:0;padding-right:0;box-shadow:none}"), "A: the R305 in-flow bar rule shipped");
  assert(cssSrc.includes("#hfProduct215{padding-bottom:16px}") && cssSrc.indexOf("#hfProduct215{padding-bottom:16px}") > cssSrc.indexOf("#hfProduct215{padding-bottom:200px}"), "A: the 200px fixed-bar reserve is superseded by 16px, later in the file");
  assert(cssSrc.indexOf(".hf-stickybar293{position:static") > cssSrc.indexOf(".hf-stickybar293{position:fixed;left:0;right:0;bottom:0"), "A: the R305 static rule comes after the R298 fixed rule, so it wins at ≤640px");
  assert(cssSrc.includes(".hf-stickybar293{position:sticky;bottom:0"), "A: the desktop R293 sticky base rule is intact");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });

  const openBrowse = async (page) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await page.waitForFunction(() => typeof openHfStudio281 === "function", null, { timeout: 20000 });
    await page.evaluate(() => window.openHfStudio281());
    await page.waitForFunction(() => { const p = document.querySelector("#hfProduct215"); return !!p && p.offsetParent !== null; }, null, { timeout: 20000 });
    await sleep(600);
  };

  /* ---------- B. phone 390x844 ---------- */
  const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageB = await ctxB.newPage();
  pageB.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await openBrowse(pageB);
  const b0 = await pageB.evaluate(() => {
    const bar = document.querySelector(".hf-stickybar293");
    const r = bar.getBoundingClientRect();
    const card = document.querySelector(".hf-style-card256, [class*=hf-style]") || null;
    const cr = card ? card.getBoundingClientRect() : null;
    const overlap = cr ? !(r.bottom <= cr.top || r.top >= cr.bottom || r.right <= cr.left || r.left >= cr.right) : null;
    return { pos: getComputedStyle(bar).position, top: r.top, bottom: r.bottom, vh: window.innerHeight,
      subtotal: (document.querySelector("#hfPriceTop222") || {}).textContent || "", overlap,
      padBottom: getComputedStyle(document.querySelector("#hfProduct215")).paddingBottom };
  });
  assert(b0.pos === "static", "B1 (phone): the bar is position:static — in the page, not floating (got \"" + b0.pos + "\")");
  assert(b0.top > b0.vh, "B1 (phone): on load the bar waits at the pane foot below the fold (top " + Math.round(b0.top) + " vs viewport " + b0.vh + ")");
  assert(b0.overlap === false || b0.overlap === null, "B1 (phone): the bar intersects no style card in the opening view");
  assert(b0.subtotal === "$110.00", "B1 (phone): the bar opens on the hoodie Subtotal $110.00 — got \"" + b0.subtotal + "\"");
  assert(b0.padBottom === "16px", "B1 (phone): the build pane's bottom padding is the in-flow 16px, not the 200px reserve (got \"" + b0.padBottom + "\")");

  /* Wheel-scroll to the page bottom (the house way: programmatic
     window scrolls are fought by the top guard / scroll lock in
     the studio-open state; real wheel input is not). */
  await pageB.mouse.move(195, 400);
  for (let i = 0; i < 6; i++) { await pageB.mouse.wheel(0, 6000); await sleep(450); const t = await pageB.evaluate(() => document.querySelector(".hf-stickybar293").getBoundingClientRect().top); if (t < 844) break; }
  const b1 = await pageB.evaluate(() => {
    const bar = document.querySelector(".hf-stickybar293");
    const r = bar.getBoundingClientRect();
    const mp = document.querySelector("#hfMpBuild291");
    const mr = mp ? mp.getBoundingClientRect() : null;
    return { top: r.top, bottom: r.bottom, vh: window.innerHeight, mpBottom: mr ? mr.bottom : null };
  });
  assert(b1.top >= -2 && b1.bottom <= b1.vh + 2, "B2 (phone): scrolled to it, the in-flow bar is fully in view (top " + Math.round(b1.top) + ", bottom " + Math.round(b1.bottom) + " vs " + b1.vh + ")");
  assert(b1.mpBottom !== null && b1.mpBottom <= b1.top + 2, "B2 (phone): the Moment Pack section ends directly above the bar — adjacent in flow, nothing covered (section bottom " + Math.round(b1.mpBottom || 0) + " ≤ bar top " + Math.round(b1.top) + ")");

  await pageB.locator('#hfMpBuildMode292 [data-mp-mode292="cards"]').click();
  await sleep(250);
  await pageB.locator("#hfMpBuildOptCrown291").click();
  await sleep(250);
  const b2 = await pageB.evaluate(() => (document.querySelector("#hfPriceTop222") || {}).textContent || "");
  assert(b2 === "$64.99", "B3 (phone): Cards + Crown only paints the in-flow bar's Subtotal $64.99 — got \"" + b2 + "\"");
  /* Stay in Cards mode for the gate walk (test-r298's E5 path):
     cards need no size, so Review goes straight to the choice
     modal; hoodie mode would stop at the size gate first. */

  await pageB.mouse.wheel(0, -12000);
  await sleep(450);
  await pageB.locator("#hfReviewBtn215").click();
  await pageB.waitForFunction(() => { const m = document.querySelector("#hfChoiceModal"); return !!m && !m.hidden && getComputedStyle(m).display !== "none"; }, null, { timeout: 20000 });
  await pageB.locator('button[onclick="hfChoicePosted()"]').click();
  await pageB.waitForFunction(() => { const p = document.querySelector("#hfPickerPanel"); return !!p && !p.hidden; }, null, { timeout: 20000 });
  await pageB.locator('.hf-picker-row[onclick="hfPickerPick202(71)"]').click();
  await pageB.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
  assert(true, "B4 (phone): the Review flow runs from the in-flow bar through the play-picker gate to the Review screen");
  await ctxB.close();

  /* ---------- C. desktop 1280x800 ---------- */
  const ctxC = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageC = await ctxC.newPage();
  pageC.on("pageerror", (e) => console.log("  [pageerror:desktop]", String(e).slice(0, 200)));
  await openBrowse(pageC);
  const c0 = await pageC.evaluate(() => { const bar = document.querySelector(".hf-stickybar293"); return { pos: getComputedStyle(bar).position, subtotal: (document.querySelector("#hfPriceTop222") || {}).textContent || "" }; });
  assert(c0.pos === "sticky" && c0.subtotal === "$110.00", "C (desktop): the bar is still the R293 sticky bar at $110.00 (pos \"" + c0.pos + "\", subtotal \"" + c0.subtotal + "\")");
  await ctxC.close();
} catch (e) {
  failed++;
  console.log("  ✗ suite error:", String(e && e.stack || e).slice(0, 600));
  console.log(serverLog.slice(-800));
} finally {
  try { if (browser) await browser.close(); } catch { /* already down */ }
  try { server.kill("SIGKILL"); } catch { /* already down */ }
  try { fs.rmSync(DATA_DIR, { recursive: true, force: true }); } catch { /* best effort */ }
}
console.log(`test-r305: ${ok} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

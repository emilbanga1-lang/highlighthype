/* Round 290 (2026-12-02): the one-surface fix for Moment
   Pack placement (1). Round 289 wired the shared order
   sheet's button into the full card and the watch card, but
   live verification found the homepage Watch board grid
   renders TILES (tileHtml), not those cards — so the button
   was missing from the surface parents actually use. This
   round adds the tile button only: beside the tile's Frame
   button, under the same sample gate, in the tile's compact
   idiom (🎴 Pack), opening the same Round 289 sheet. The
   resolver needs no tile-side registration: the board grid
   renders ALL_PLAYS objects, and mpSheetPlay289's fallback
   reads ALL_PLAYS — this suite proves that path end to end
   with a real click on a real board tile.
   A. static: pins v290; the tileHtml source carries the
   button (class, stopPropagation + openMpSheet289 wiring,
   aria-label, sample gate, after the Frame button); the
   R290 styles rule shipped.
   B. real Chromium: tileHtml structure for a real play vs a
   sample; the rendered board tile for play 71 carries the
   button and a rendered sample tile carries neither order
   button; a real click on the tile's Pack button opens the
   sheet for that play (and does NOT open the feed player —
   stopPropagation holds against the tile's own openPlay189)
   with the three options' totals + shipping read as REAL
   visibility (the Round 288 rule).
   Fixture discipline (house standard): a COPY of the newest
   nightly backup's DB in a throwaway DATA_DIR — the backup
   itself is never the server's DB. The video / AI pipeline
   stays off (HH_NO_* kill switches, blank keys). */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
const night = fs.readdirSync(NIGHTLY).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().pop();
const FIXTURE = path.join(NIGHTLY, night, "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: nightly backup DB exists (" + night + ")");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r290-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
const PORT = 8997, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r290-owner-token";

const server = spawn(process.execPath, ["server.js"], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT), DATA_DIR, OWNER_TOKEN: OWNER,
    SMTP_USER: "owner@example.com", SMTP_PASS: "x",
    HH_MAIL_CAPTURE: path.join(DATA_DIR, "mail.jsonl"),
    OPENAI_API_KEY: "", AI_VISION_API_KEY: "",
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

  /* ---------- A. static: pins + the tile button in source ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=318"'), "A: app.js pin is v290");
  assert(home.includes('href="styles.css?v=318"'), "A: styles pin is v290");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const tileFn = appSrc.slice(appSrc.indexOf("function tileHtml"), appSrc.indexOf("function tileHtml") + 6000);
  assert(tileFn.includes("tile-mp-btn290"), "A: tileHtml carries the tile-mp-btn290 button");
  assert(tileFn.includes("event.stopPropagation();openMpStudio316(${h.id})"), "A: the tile button stops propagation and opens the pack order path — →316: the Hype Frame studio (openMpStudio316), not the retired sheet");
  assert(tileFn.includes('aria-label="Moment Pack · $49.99 — order the Moment Pack for this play"') && tileFn.includes("🎴 Pack"), "A: the tile button's aria-label + compact label shipped");
  assert(/\$\{h\.isSample \? "" : `<button type="button" class="mini-btn tile-hf-btn tile-mp-btn290"/.test(tileFn), "A: the tile button rides the same isSample gate as the Frame button");
  assert(tileFn.indexOf("tile-mp-btn290") > tileFn.indexOf("tile-hf-btn\" onclick=\"event.stopPropagation();openHypeFrame"), "A: the Pack button sits beside (after) the Frame button in the tile's action row");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes(".tile-mp-btn290{"), "A: the R290 styles rule shipped");

  /* ---------- B. Chromium: tile structure, board DOM, the real click ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("  [pageerror]", String(e).slice(0, 200)));
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await page.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((p) => p.id === 71) && typeof tileHtml === "function" && typeof openMpStudio316 === "function");
  const vis290 = (sel) => page.evaluate((s) => { const el = document.querySelector(s); if (!el) return false; return getComputedStyle(el).display !== "none" && el.offsetParent !== null; }, sel);
  const txt290 = (sel) => page.evaluate((s) => { const el = document.querySelector(s); return el ? el.textContent.trim() : ""; }, sel);

  /* B1. tileHtml structure — real play yes (beside Frame), sample no. */
  const tiles = await page.evaluate(() => {
    const real = tileHtml(ALL_PLAYS.find((p) => p.id === 71), { rank: 1 });
    const sample = ALL_PLAYS.find((p) => p.isSample);
    return { real, sampleId: sample ? sample.id : null, sampleHtml: sample ? tileHtml(sample, { rank: 2 }) : "" };
  });
  assert(tiles.real.includes("openHypeFrame(71)") && tiles.real.includes("tile-mp-btn290") && tiles.real.includes("openMpStudio316(71)"), "B1: a real play's tile carries Frame + Moment Pack buttons");
  assert(tiles.real.indexOf("openMpStudio316(71)") > tiles.real.indexOf("openHypeFrame(71)"), "B1: the Pack button renders beside (after) the Frame button");
  assert(tiles.real.includes("event.stopPropagation();openMpStudio316(71)"), "B1: the tile Pack button carries the stopPropagation wiring");
  assert(tiles.sampleId != null && !tiles.sampleHtml.includes("openMpStudio316(") && !tiles.sampleHtml.includes("openMpSheet289(") && !tiles.sampleHtml.includes("openHypeFrame(") && !tiles.sampleHtml.includes("tile-mp-btn290"), "B1: a sample play's tile carries NEITHER order button (play " + tiles.sampleId + ")");

  /* B2. the rendered board — play 71's tile has the button; a sample tile has neither.
     The board lives in #viewAll, hidden until the visitor takes the
     "See all plays" path — the test takes the same path. */
  /* →318 harness repair (annotated, no assert changed): let
     the boot router settle before taking the See-all path.
     Probed 2026-12-04 on BOTH the R317 and R318 trees: a
     seeAllPlays() landing during boot is undone ~0.7s later
     when the boot router re-applies its view (#viewAll back
     to display:none, the B3 click then times out on a 0×0
     button); after a settle wait the view sticks and the
     click lands. The race is pre-existing — R317's battery
     happened to win it; this VM's load does not. */
  await page.waitForTimeout(3500);
  await page.evaluate(() => seeAllPlays());
  await page.waitForSelector('#allBoard [data-tile-id="71"] .tile-mp-btn290', { state: "visible" });
  assert(true, "B2: the rendered board tile for play 71 carries the Moment Pack button");
  const boardSample = await page.evaluate((sid) => {
    const t = document.querySelector(`#allBoard [data-tile-id="${sid}"]`);
    if (!t) return { rendered: false };
    return { rendered: true, mp: !!t.querySelector(".tile-mp-btn290"), hf: !!t.querySelector(".tile-hf-btn") };
  }, tiles.sampleId);
  assert(boardSample.rendered && !boardSample.mp && !boardSample.hf, "B2: the rendered sample tile (play " + tiles.sampleId + ") carries neither the Pack nor the Frame button");

  /* B3. the real click — →316: the STUDIO opens for the
     tile's play with the pack pre-picked; the sheet never
     opens; the feed does NOT. */
  await page.click('#allBoard [data-tile-id="71"] .tile-mp-btn290');
  await page.waitForFunction(() => typeof hfState !== "undefined" && hfState.play && hfState.play.id === 71 && hfState.mpAdded287 && hfState.mpCardsOnly287);
  assert(true, "B3: →316: the studio opens for the tile's play (play 71) with the pack pre-picked");
  assert(await page.evaluate(() => { const s = document.querySelector("#mpSheet289"); return !s || s.hidden || getComputedStyle(s).display === "none"; }), "B3: →316: the sheet did NOT open");
  const feedState = await page.evaluate(() => {
    const wrap = document.querySelector("#feed189");
    const pd = document.querySelector("#playDetail");
    return { feedOpen: document.body.classList.contains("feed-open189") || (wrap && !wrap.hidden && getComputedStyle(wrap).display !== "none"),
      detailOpen: !!pd && !pd.hidden && getComputedStyle(pd).display !== "none" && pd.offsetParent !== null };
  });
  assert(!feedState.feedOpen && !feedState.detailOpen, "B3: the click did NOT open the feed player or the play detail (stopPropagation held)");
  assert(await page.evaluate(() => hfState.mpOption287 === "pack"), "B3: →316: the studio's pre-pick stands on the pack (the sheet-row check retired with the sheet door)");
  /* →316 (repair completed): the sheet-total tail below the
     studio assertions was retired with the sheet door — the
     sheet's own totals stay covered by test-r289 C2/C3 and
     test-r292, which drive the dormant sheet directly. The
     studio equivalents ride the build page's own option
     rows (data-mp-opt291): the same three options, the same
     prices, the pick landing on hfState.mpOption287. */
  assert((await txt290('#hfMpBuildOptPack291 .hf-mp-opt-price287')) === "$49.99", "B3: →316: the studio's pack row carries $49.99");
  await page.click('[data-mp-opt291="packcrown"]');
  await page.waitForFunction(() => typeof hfState !== "undefined" && hfState.mpOption287 === "packcrown");
  assert((await txt290('#hfMpBuildOptPackCrown291 .hf-mp-opt-price287')) === "$99.99", "B3: →316: pack + Crown — the studio's combo row carries $99.99 (the Crown at $50 with the pack)");
  await page.click('[data-mp-opt291="crown"]');
  await page.waitForFunction(() => typeof hfState !== "undefined" && hfState.mpOption287 === "crown");
  assert((await txt290('#hfMpBuildOptCrown291 .hf-mp-opt-price287')) === "$64.99", "B3: →316: Crown only — the studio's Crown row carries the $64.99 standalone price");
  await page.click('[data-mp-opt291="pack"]');
  await page.waitForFunction(() => typeof hfState !== "undefined" && hfState.mpOption287 === "pack");
  assert(true, "B3: →316: the studio pick returns to the pack");
  await page.evaluate(() => { const b = document.querySelector("#hfBackBtn246"); if (b) b.click(); });

  console.log(`test-r290: ${ok} ok, ${failed} failed`);
} catch (e) {
  failed++;
  console.log("  ✗ EXCEPTION:", e && e.message ? e.message : e);
  console.log(serverLog.slice(-1500));
  console.log(`test-r290: ${ok} ok, ${failed} failed (aborted)`);
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
}
process.exit(failed ? 1 : 0);

/* Round 292 (2026-12-02, Emil): three refinements to the
   studio's Moment Pack, all riding the Round 287 state —
   (1) the Crown showcase: the slab at fan-comparable size
   (.hf-mp-crown292) directly under the fan on the build
   page AND the Review card, captioned as a sample;
   (2) the option order everywhere (build section, Review
   card, Round 289 sheet): pack · Crown only · pack +
   Crown, with the Store price line reordered to match;
   (3) the Hoodie · Cards · Both selector — a segmented
   control above the build options, mirrored on the Review
   card where the Round 287 fulfillment radios stood. The
   mode is a view over the one state (hfMpMode292): no
   pick = Hoodie, a pick with mpCardsOnly287 = Cards, a
   pick without it = Both. →Hoodie clears the pick;
   entering Cards/Both with no pick defaults to the pack;
   Cards ↔ Both keeps the option; Cards needs NO size to
   reach Review and its button reads "Review My Order";
   the build price line is a pure function of (mode, pick).
   A. statics: pins v292; the showcase + selector shipped;
   the old radio ids are gone; DOM order in the served
   HTML for all three option lists; the Store line.
   B. fixture: a fresh approved play whose Crown is
   claimed through the API.
   C. real Chromium, REAL-visibility reads (the Round 288
   rule): (1) from play 71 — showcase + order + the Hoodie
   default; (2) browse + Cards with NO size — defaults,
   price line, button label, the gate, cards-only Review;
   Cards + combo at Review; (3) Both — $209.99 line +
   Review, Cards ↔ Both keeps the option, Both + Crown
   only $174.99; (4) Both → Hoodie clears, and a Review-
   side mode change shows on the build page; (5) the
   claimed play in Cards mode.
   Fixture discipline (house standard): a COPY of the
   newest nightly backup's DB in a throwaway DATA_DIR —
   the backup itself is never the server's DB. The video /
   AI pipeline stays off (HH_NO_* kill switches, blank
   keys).
   →293 retargets (2026-12-02, Emil's mock): the build
   section's standalone showcase figure is GONE (the slab
   stands large in the Crown option row; the showcase
   survives on the Review card only, so the document count
   drops 2 → 1 and C1's build-showcase reads become a
   build-absence read); the build price line's element now
   carries the sticky bar's Subtotal amount, so every
   price-line expectation below is the bare amount
   ($110.00 / $49.99 / $99.99 / $159.99 / $174.99 /
   $209.99); the Review button reads "Review order" in
   every mode, superseding the mode-split labels. The new
   layout itself is covered by test-r293.js. */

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

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r292-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
const PORT = 8997, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r292-owner-token";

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

const api292 = async (method, p, body, owner) => {
  const r = await fetch(BASE + p, { method, headers: { "content-type": "application/json", ...(owner ? { "x-owner-token": OWNER } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch { /* keep null */ }
  return { status: r.status, body: j, text: t };
};

let browser = null;
try {
  for (let i = 0; i < 60; i++) { try { const h = await fetch(BASE + "/api/health"); if (h.ok) break; } catch { /* not up yet */ } await sleep(500); }

  /* ---------- A. statics: pins + shipped markup / code ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=320"'), "A: app.js pin is v292");
  assert(home.includes('href="styles.css?v=320"'), "A: styles pin is v292");
  assert((home.match(/class="hf-mp-crown292"/g) || []).length === 1, "A: →293 the Crown showcase stands on the Review card only (the build section's figure moved into the Crown row)");
  assert(home.includes("Crown Edition 1/1 — sample, in its slab case"), "A: the showcase caption labels the slab a sample");
  assert(home.includes('id="hfMpBuildMode292"') && home.includes('id="hfMpModeSegReview292"'), "A: both Hoodie · Cards · Both selectors shipped");
  assert(home.includes('data-mp-mode292="hoodie"') && home.includes('data-mp-mode292="cards"') && home.includes('data-mp-mode292="both"'), "A: the selector carries its three modes");
  assert(!home.includes('id="hfMpWithHoodie287"') && !home.includes('id="hfMpCardsOnly287"'), "A: the Round 287 fulfillment radios are gone (replaced, not duplicated)");
  const ord292 = (attr) => { const p = home.indexOf(`${attr}="pack"`), c = home.indexOf(`${attr}="crown"`), pc = home.indexOf(`${attr}="packcrown"`); return p > -1 && c > p && pc > c; };
  assert(ord292("data-mp-opt291"), "A: build-page options stand in the new order — pack · Crown only · pack + Crown");
  assert(ord292("data-mp-opt287"), "A: Review-card options stand in the new order — pack · Crown only · pack + Crown");
  assert(ord292("data-mp-opt289"), "A: sheet options stand in the new order — pack · Crown only · pack + Crown");
  assert(home.includes("Moment Pack $49.99 · Crown 1/1 only $64.99 · Pack + Crown 1/1 $99.99"), "A: the Store price line follows the new order");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("function hfMpMode292") && appSrc.includes("function hfMpSetMode292") && appSrc.includes("function hfMpCardsTotal292"), "A: the mode is derived from the Round 287 state (hfMpMode292) with one writer (hfMpSetMode292)");
  assert(appSrc.includes('hfMpMode292() !== "cards"'), "A: the Review gate's size check stands down in Cards mode");
  assert(appSrc.includes('"Review order ›"') && appSrc.includes("subtotal293"), "A: →293 the sticky bar's fixed Review-order label + Subtotal painting shipped (supersedes the mode-split labels + worded price line)");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes(".hf-mp-crown292 img{") && cssSrc.includes(".hf-mp-mode-btn292.sel{"), "A: the showcase + selector rules shipped in styles.css");

  /* ---------- B. fixture: a fresh play with a claimed Crown ---------- */
  const up = await api292("POST", "/api/highlights", { title: "Claimed Crown Play", sport: "baseball", division: "boys", playerName: "Test Kid", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: "claimed292@example.com" });
  const claimedId = up.body && up.body.id;
  assert(Number.isInteger(claimedId), "B: fresh play created (" + claimedId + ")");
  await api292("POST", `/api/highlights/${claimedId}/status`, { status: "approved" }, true);
  const claim = await api292("POST", "/api/hype-frame/orders", { highlightId: claimedId, guardianEmail: "claimed292@example.com", momentPack: true, crown1of1: true, cardsOnly: true });
  assert(claim.status === 201 && claim.body.crown1of1 === true, "B: the fresh play's Crown is claimed through the API");
  const pub = await api292("GET", "/api/highlights");
  const pubList = pub.body.highlights || pub.body || [];
  const pub71 = pubList.find((p) => p.id === 71);
  const pubClaimed = pubList.find((p) => p.id === claimedId);
  assert(pub71 && pub71.crownClaimed === false, "B: play 71's Crown is unclaimed in the fixture");
  assert(pubClaimed && pubClaimed.crownClaimed === true, "B: the fresh play's payload now reports crownClaimed");

  /* ---------- C. Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("  [pageerror]", String(e).slice(0, 200)));
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await page.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((p) => p.id === 71) && typeof openHypeFrame === "function" && typeof openHfStudio281 === "function" && typeof openMpSheet289 === "function");

  const snap292 = () => page.evaluate(() => {
    const V = (s) => { const el = document.querySelector(s); return !!el && getComputedStyle(el).display !== "none" && el.offsetParent !== null; };
    const T = (s) => { const el = document.querySelector(s); return el ? el.textContent.trim() : ""; };
    const sel = (s) => { const el = document.querySelector(s); return !!el && el.classList.contains("sel"); };
    const dis = (s) => { const el = document.querySelector(s); return !!el && el.hasAttribute("disabled"); };
    const modeOf = (root) => { const b = document.querySelector(root + " [data-mp-mode292].sel"); return b ? b.dataset.mpMode292 : ""; };
    const orderOf = (root, attr) => [...document.querySelectorAll(root + " [" + attr + "]")].map((b) => b.getAttribute(attr));
    const crownFig = (root) => { const f = document.querySelector(root + " .hf-mp-crown292"); const img = f ? f.querySelector("img") : null; return { present: !!f, visible: !!f && V(root + " .hf-mp-crown292 img"), w: img ? img.offsetWidth : 0, cap: f ? f.textContent.trim() : "" }; };
    return {
      product: V("#hfProduct215"), review: V("#hfReview215"),
      buildCrown: crownFig("#hfMpBuild291"), revCrown: crownFig("#hfMpCard287"),
      buildOrder: orderOf("#hfMpBuildOptions291", "data-mp-opt291"),
      revOrder: orderOf("#hfMpOptions287", "data-mp-opt287"),
      sheetOrder: orderOf("#mpSheetOptions289", "data-mp-opt289"),
      buildMode: modeOf("#hfMpBuildMode292"), revMode: modeOf("#hfMpModeSegReview292"),
      priceLine: T("#hfPriceTop222"), reviewBtn: T("#hfReviewBtn215"),
      buildShip: T("#hfMpBuildShip292"), buildNote: T("#hfMpBuildNote292"),
      buildSel: { pack: sel("#hfMpBuildOptPack291"), packcrown: sel("#hfMpBuildOptPackCrown291"), crown: sel("#hfMpBuildOptCrown291") },
      buildDis: { pack: dis("#hfMpBuildOptPack291"), packcrown: dis("#hfMpBuildOptPackCrown291"), crown: dis("#hfMpBuildOptCrown291") },
      buildClaimed: V("#hfMpBuildClaimed291"), revClaimed: V("#hfMpClaimed287"),
      grand: T("#hfTotalGrand287"), ship: T("#hfTotalShip287"),
      packRow: V("#hfTotalPackRow287"), crownRow: V("#hfTotalCrownRow287"), hoodieRow: V("#hfTotalHoodieRow287"),
      browse: typeof hfState !== "undefined" && !!hfState.browse281,
      size: typeof hfState !== "undefined" ? hfState.size : "?",
      mpOption: typeof hfState !== "undefined" ? hfState.mpOption287 : "",
      mpAdded: typeof hfState !== "undefined" ? !!hfState.mpAdded287 : false,
      mpCardsOnly: typeof hfState !== "undefined" ? !!hfState.mpCardsOnly287 : false,
    };
  });
  const openStudio292 = async (id) => {
    await page.evaluate((pid) => window.openHypeFrame(pid), id);
    await page.waitForFunction((pid) => hfState.play && hfState.play.id === pid && hfState.frozen && !!hfState.printDataUrl, id, { timeout: 40000 });
    await page.waitForFunction(() => { const p = document.querySelector("#hfProduct215"); return !!p && p.offsetParent !== null; }, null, { timeout: 20000 });
  };
  const toReview292 = async () => {
    await page.locator("#hfReviewBtn215").click();
    await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
  };
  const toBuild292 = async () => {
    await page.locator("#hfReviewBack215").click();
    await page.waitForFunction(() => { const p = document.querySelector("#hfProduct215"); return !!p && p.offsetParent !== null; }, null, { timeout: 20000 });
  };
  const pickAtGate292 = async (id) => {
    await page.waitForFunction(() => { const m = document.querySelector("#hfChoiceModal"); return !!m && !m.hidden && getComputedStyle(m).display !== "none"; }, null, { timeout: 20000 });
    await page.locator('button[onclick="hfChoicePosted()"]').click();
    await page.waitForFunction(() => { const p = document.querySelector("#hfPickerPanel"); return !!p && !p.hidden; }, null, { timeout: 20000 });
    await page.locator(`.hf-picker-row[onclick="hfPickerPick202(${id})"]`).click();
    await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
  };

  /* C1. from play 71 — the showcase, the option order, the Hoodie default. */
  await openStudio292(71);
  const c1a = await snap292();
  assert(!c1a.buildCrown.present, "C1: →293 the build section carries NO standalone Crown showcase figure (the slab stands large in the Crown option row — test-r293.js)");
  assert(c1a.revCrown.present, "C1: →293 the Review card keeps its Crown showcase figure");
  assert(JSON.stringify(c1a.buildOrder) === '["pack","crown","packcrown"]', "C1: the build options render pack · Crown only · pack + Crown");
  assert(c1a.buildMode === "hoodie" && c1a.priceLine === "$110.00" && c1a.reviewBtn.startsWith("Review order"), "C1: the default is Hoodie — the selector on Hoodie, the standing $110 line, the Hoodie button label");
  await page.locator('#hfSizes [data-hf-size="YM"]').click();
  await toReview292();
  await page.locator("#hfMpAdd287").click();
  const c1b = await snap292();
  assert(c1b.revCrown.present && c1b.revCrown.visible && c1b.revCrown.w >= 100, "C1: the Review card's Crown showcase stands large under its fan (rendered width " + c1b.revCrown.w + "px)");
  assert(JSON.stringify(c1b.revOrder) === '["pack","crown","packcrown"]', "C1: the Review options render pack · Crown only · pack + Crown");
  assert(c1b.revMode === "hoodie" && c1b.grand === "$110.00" && !c1b.packRow && !c1b.crownRow, "C1: Review in Hoodie mode — $110.00 with no card lines (real visibility)");
  await page.evaluate(() => openMpSheet289(71));
  await page.waitForFunction(() => { const s = document.querySelector("#mpSheet289"); return s && !s.hidden && getComputedStyle(s).display !== "none"; });
  const c1c = await snap292();
  assert(JSON.stringify(c1c.sheetOrder) === '["pack","crown","packcrown"]', "C1: the order sheet renders pack · Crown only · pack + Crown");
  await page.evaluate(() => closeMpSheet289());

  /* C2. browse + Cards, NO size picked — the mode carries its own Review. */
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await page.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((p) => p.id === 71) && typeof openHfStudio281 === "function", null, { timeout: 20000 });
  await page.evaluate(() => window.openHfStudio281());
  await page.waitForFunction(() => hfState.browse281 === true && hfState.frozen && !!hfState.printDataUrl, null, { timeout: 40000 });
  await page.locator('#hfMpBuildMode292 [data-mp-mode292="cards"]').click();
  const c2a = await snap292();
  assert(c2a.browse && c2a.size === "" && c2a.mpAdded && c2a.mpCardsOnly && c2a.mpOption === "pack", "C2: Cards from browse with NO size picked — the pack defaults in, cards-only stands in the shared state");
  assert(c2a.buildMode === "cards" && c2a.buildSel.pack && c2a.priceLine === "$49.99" && c2a.reviewBtn.startsWith("Review order"), "C2: the selector shows Cards, the price line reads the pack's $49.99 as Cards only, the button reads Review My Order");
  assert(c2a.buildShip.includes("Ships on its own"), "C2: the build section's ship sentence follows the mode (no hoodie in this order)");
  await page.locator("#hfReviewBtn215").click();
  await pickAtGate292(71);
  const c2b = await snap292();
  assert(c2b.review && c2b.grand === "$49.99" && c2b.ship === "Calculated at checkout" && c2b.packRow && !c2b.hoodieRow && !c2b.crownRow, "C2: the gate attaches the play and Review is the cards-only pack — $49.99, shipping calculated at checkout, no hoodie line");
  assert(c2b.revMode === "cards", "C2: the Review selector mirrors Cards after the gate round trip");
  await page.locator("#hfMpOptPackCrown287").click();
  const c2c = await snap292();
  assert(c2c.grand === "$99.99" && c2c.ship === "Free" && c2c.crownRow, "C2: Cards + the combo — $99.99 with Free shipping");

  /* C3. Both — combined line + totals; Cards ↔ Both keeps the option. */
  await openStudio292(71);
  await page.locator('#hfMpBuildMode292 [data-mp-mode292="both"]').click();
  const c3a = await snap292();
  assert(c3a.buildMode === "both" && c3a.mpOption === "pack" && c3a.priceLine === "$159.99", "C3: entering Both defaults to the pack — the line reads the combined $159.99");
  await page.locator("#hfMpBuildOptPackCrown291").click();
  const c3b = await snap292();
  assert(c3b.priceLine === "$209.99" && c3b.reviewBtn.startsWith("Review order"), "C3: Both + the combo — the line reads $209.99 and the button stays Review My Hoodie");
  await page.locator('#hfSizes [data-hf-size="YM"]').click();
  await toReview292();
  const c3c = await snap292();
  assert(c3c.grand === "$209.99" && c3c.ship === "Free" && c3c.revMode === "both", "C3: Review totals Both + the combo at $209.99, Free shipping");
  await toBuild292();
  await page.locator('#hfMpBuildMode292 [data-mp-mode292="cards"]').click();
  const c3d = await snap292();
  assert(c3d.mpOption === "packcrown" && c3d.priceLine === "$99.99", "C3: Both → Cards keeps the combo picked — the line drops to the cards-only $99.99");
  await page.locator('#hfMpBuildMode292 [data-mp-mode292="both"]').click();
  await page.locator("#hfMpBuildOptCrown291").click();
  const c3e = await snap292();
  assert(c3e.priceLine === "$174.99" && c3e.mpOption === "crown", "C3: back to Both, Crown only picked — the line reads $174.99");
  await toReview292();
  const c3f = await snap292();
  assert(c3f.grand === "$174.99" && c3f.crownRow && !c3f.packRow, "C3: Review totals Both + Crown only at $174.99, Crown line only");

  /* C4. Both → Hoodie clears; a Review-side mode change shows on the build page. */
  await toBuild292();
  await page.locator('#hfMpBuildMode292 [data-mp-mode292="hoodie"]').click();
  const c4a = await snap292();
  assert(!c4a.mpAdded && !c4a.buildSel.pack && !c4a.buildSel.crown && !c4a.buildSel.packcrown && c4a.buildMode === "hoodie", "C4: switching to Hoodie clears the card pick entirely");
  assert(c4a.priceLine === "$110.00" && c4a.reviewBtn.startsWith("Review order"), "C4: the price line + button return to the hoodie alone");
  await toReview292();
  const c4b = await snap292();
  assert(c4b.grand === "$110.00" && !c4b.packRow && !c4b.crownRow, "C4: Review is back to the hoodie alone — $110.00, no card lines (real visibility)");
  await page.locator("#hfMpAdd287").click();
  await page.locator('#hfMpModeSegReview292 [data-mp-mode292="both"]').click();
  const c4c = await snap292();
  assert(c4c.revMode === "both" && c4c.mpOption === "pack" && c4c.grand === "$159.99", "C4: picking Both at Review defaults the pack in — $159.99");
  await toBuild292();
  const c4d = await snap292();
  assert(c4d.buildMode === "both" && c4d.buildSel.pack && c4d.priceLine === "$159.99", "C4: the build page reflects the Review-side mode change (one shared state)");

  /* C5. the claimed play in Cards mode — Crown stood down, the pack stands. */
  await openStudio292(claimedId);
  await page.locator('#hfMpBuildMode292 [data-mp-mode292="cards"]').click();
  const c5a = await snap292();
  assert(c5a.buildDis.packcrown && c5a.buildDis.crown && !c5a.buildDis.pack && c5a.buildClaimed, "C5: for a claimed play both Crown options are disabled in Cards mode, the claimed note shows, the pack is not disabled");
  assert(c5a.mpOption === "pack" && c5a.priceLine === "$49.99" && c5a.size === "", "C5: Cards defaults to the pack at $49.99 — and still no size has been picked");
  await toReview292();
  const c5b = await snap292();
  assert(c5b.review && c5b.grand === "$49.99" && c5b.ship === "Calculated at checkout" && c5b.revClaimed && !c5b.crownRow && c5b.revMode === "cards", "C5: Review is reached with no size — the cards-only pack at $49.99 with the claimed note, no Crown line");

  console.log(`test-r292: ${ok} ok, ${failed} failed`);
} catch (e) {
  failed++;
  console.log("  ✗ EXCEPTION:", e && e.message ? e.message : e);
  console.log(serverLog.slice(-1500));
  console.log(`test-r292: ${ok} ok, ${failed} failed (aborted)`);
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
}
process.exit(failed ? 1 : 0);

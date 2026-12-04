/* Round 293 (2026-12-02, Emil's mock): the studio BUILD
   page's Moment Pack section in its approved shape — layout
   only; every state machine underneath is Rounds 287/291/
   292's and stays untouched.
   (1) The fan strip is retired: the four sample designs
   stand in a 2×2 GRID inside the pack option's area, each
   cell the card image with its design name, the "Sample
   designs" labeling and the pack copy standing, and the
   hint "Tap a card to enlarge" under the grid.
   (2) Tap-to-enlarge: a grid card (or the Crown slab)
   opens a full-screen overlay with that card large and
   its design name; tap anywhere or Esc closes. Enlarging
   is looking, never picking — the selection cannot move.
   (3) The Crown option is a row in the mock's shape: the
   slab LARGE at the left (the Round 292 standalone
   showcase figure leaves the build section; it stays on
   the Review card), "Crown Edition", a gold "👑 1 OF 1"
   badge, "One authenticated card for this play." plus the
   standing authenticated line, $64.99. The combo row
   stays slim with the "All 5 cards" subline. Option order
   unchanged: pack · Crown only · pack + Crown.
   (4) The pane foot is a STICKY BAR: a Subtotal row (the
   price line's element, painted by hfMpSync287 as the
   plain mode amount — $110.00 Hoodie / the option's price
   in Cards / the combined total in Both) over the gold
   Review button, which reads "Review order" in EVERY
   mode. The bar lives inside the build screen, so it
   shows only there.
   A. statics: pins v294; the grid / badge / overlay /
   sticky rules shipped; the fan + build showcase gone.
   B. fixture: a fresh approved play whose Crown is
   claimed through the API.
   C. real Chromium, REAL-visibility/geometry reads (the
   Round 288 rule): (1) play 71 — grid, names, hint,
   Crown row, combo, order, the Hoodie subtotal; (2)
   enlarge — open / tap-close / Esc-close, the Crown
   slab too, selection unmoved throughout; (3) the sticky
   bar's geometry while scrolled + the Subtotal and the
   button label across all three modes; (4) the bar is
   gone on the Review screen; (5) browse → Cards → gate →
   the cards-only Review at $49.99; (6) Both + combo with
   a size → Review $209.99; (7) the claimed play — Crown
   rows stand down, the pack + grid stand.
   Fixture discipline (house standard): a COPY of the
   newest nightly backup's DB in a throwaway DATA_DIR —
   the backup itself is never the server's DB. The video /
   AI pipeline stays off (HH_NO_* kill switches, blank
   keys).
   →294 (2026-12-02, Emil, from his phone): the Crown slab
   in the build row is THE SAME SIZE as the grid cards —
   sized with the grid's own formula, calc((100% - 8px)/2),
   no cap (the 32%/160px cap is what left it small). C1
   asserts the width equality at the suite's desktop width;
   C8 proves it at a phone-width viewport (390px), with the
   Crown row's heading, badge, lines and price fully inside
   the row — no overflow, no truncation — at both. */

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

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r293-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
const PORT = 8996, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r293-owner-token";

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

const api293 = async (method, p, body, owner) => {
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
  assert(home.includes('src="app.js?v=304"'), "A: app.js pin is v294");
  assert(home.includes('href="styles.css?v=304"'), "A: styles pin is v294");
  assert(home.includes('class="hf-mp-grid293"'), "A: the 2×2 grid shipped in the build section");
  assert((home.match(/data-mp-zoom293=/g) || []).length === 5, "A: five tap-to-enlarge targets shipped (four grid cards + the Crown slab)");
  assert(home.includes("Tap a card to enlarge"), "A: the enlarge hint shipped (the mock's wording)");
  assert(home.includes("👑 1 OF 1"), "A: the gold 1 OF 1 badge shipped on the Crown row");
  assert(home.includes("One authenticated card for this play."), "A: the Crown row's authenticated line shipped");
  assert(home.includes("All 5 cards"), "A: the combo row's All 5 cards subline shipped");
  assert(home.includes('id="hfMpZoom293"') && home.includes('id="hfMpZoomImg293"') && home.includes('id="hfMpZoomCap293"'), "A: the enlarge overlay shipped");
  assert(home.includes('class="hf-pane-foot260 hf-stickybar293"') && home.includes("Subtotal"), "A: the sticky Subtotal bar shipped in the pane foot");
  assert(!home.includes("hf-mp-fan291"), "A: the fan strip is gone from the served page");
  assert((home.match(/class="hf-mp-crown292"/g) || []).length === 1, "A: the standalone Crown showcase stands on the Review card only");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("function hfMpZoomOpen293") && appSrc.includes("wireHf293"), "A: the enlarge open/close + wiring shipped in app.js");
  assert(appSrc.includes('"Review order ›"'), "A: the fixed Review-order label painting shipped");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes(".hf-mp-grid293{") && cssSrc.includes(".hf-mp-badge293{") && cssSrc.includes(".hf-stickybar293{") && cssSrc.includes(".hf-mp-zoom293{"), "A: the grid / badge / sticky bar / overlay rules shipped in styles.css");
  assert(cssSrc.includes(".hf-mp-slab293{width:calc((100% - 8px)/2);flex:none"), "A: →294 the slab is sized with the grid's own formula — the same width as a grid card, no cap");
  assert(cssSrc.includes("#hfMpBuildOptCrown291{flex-wrap:wrap}"), "A: →294 the Crown row wraps its price under the text at phone widths rather than overflowing");
  assert(!cssSrc.includes(".hf-mp-slab293{width:32%"), "A: →294 the old capped slab rule (32% / max-width 160px) is retired");
  assert(!cssSrc.includes(".hf-mp-fan291{"), "A: the fan rule is retired from styles.css");

  /* ---------- B. fixture: a fresh play with a claimed Crown ---------- */
  const up = await api293("POST", "/api/highlights", { title: "Claimed Crown Play", sport: "baseball", division: "boys", playerName: "Test Kid", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: "claimed293@example.com" });
  const claimedId = up.body && up.body.id;
  assert(Number.isInteger(claimedId), "B: fresh play created (" + claimedId + ")");
  await api293("POST", `/api/highlights/${claimedId}/status`, { status: "approved" }, true);
  const claim = await api293("POST", "/api/hype-frame/orders", { highlightId: claimedId, guardianEmail: "claimed293@example.com", momentPack: true, crown1of1: true, cardsOnly: true });
  assert(claim.status === 201 && claim.body.crown1of1 === true, "B: the fresh play's Crown is claimed through the API");

  /* ---------- C. Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("  [pageerror]", String(e).slice(0, 200)));
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await page.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((p) => p.id === 71) && typeof openHypeFrame === "function" && typeof openHfStudio281 === "function");

  const snap293 = () => page.evaluate(() => {
    const V = (s) => { const el = document.querySelector(s); return !!el && getComputedStyle(el).display !== "none" && el.offsetParent !== null; };
    const T = (s) => { const el = document.querySelector(s); return el ? el.textContent.trim() : ""; };
    const sel = (s) => { const el = document.querySelector(s); return !!el && el.classList.contains("sel"); };
    const dis = (s) => { const el = document.querySelector(s); return !!el && el.hasAttribute("disabled"); };
    const grid = document.querySelector("#hfMpBuild291 .hf-mp-grid293");
    const packBtn = document.querySelector("#hfMpBuildOptPack291");
    const crownBtn = document.querySelector("#hfMpBuildOptCrown291");
    const comboBtn = document.querySelector("#hfMpBuildOptPackCrown291");
    const slab = document.querySelector("#hfMpBuildOptCrown291 .hf-mp-slab293");
    const gridImg = grid ? grid.querySelector("img") : null;
    const crownMain = crownBtn ? crownBtn.querySelector(".hf-mp-opt-main287") : null;
    const crownPrice = crownBtn ? crownBtn.querySelector(".hf-mp-opt-price287") : null;
    const crownBadge = crownBtn ? crownBtn.querySelector(".hf-mp-badge293") : null;
    const within294 = (el, box) => { if (!el || !box) return false; const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1 && r.top >= b.top - 1 && r.bottom <= b.bottom + 1; };
    const noHOver294 = (el) => !!el && el.scrollWidth <= el.clientWidth + 1;
    const bar = document.querySelector(".hf-stickybar293");
    const zoom = document.querySelector("#hfMpZoom293");
    return {
      product: V("#hfProduct215"), review: V("#hfReview215"),
      gridInPack: !!grid && !!packBtn && packBtn.contains(grid),
      gridImgs: grid ? grid.querySelectorAll("img").length : 0,
      gridVisible: V("#hfMpBuild291 .hf-mp-grid293 img"),
      gridNames: grid ? [...grid.querySelectorAll(".hf-mp-cell-name293")].map((n) => n.textContent.trim()) : [],
      gridCols: grid ? getComputedStyle(grid).gridTemplateColumns.split(" ").length : 0,
      hint: T("#hfMpBuild291 .hf-mp-zoomhint293"),
      sampleLabel: T("#hfMpBuild291 .hf-mp-sample287"),
      copy: T("#hfMpBuild291 .hf-mp-copy287"),
      order: [...document.querySelectorAll("#hfMpBuildOptions291 [data-mp-opt291]")].map((b) => b.getAttribute("data-mp-opt291")),
      slabW: slab ? slab.offsetWidth : 0,
      slabRectW: slab ? slab.getBoundingClientRect().width : 0,
      gridImgW: gridImg ? gridImg.getBoundingClientRect().width : 0,
      crownNoOverflow: !!crownBtn && noHOver294(crownBtn) && noHOver294(crownMain) && noHOver294(crownBadge) && noHOver294(crownPrice) && within294(crownMain, crownBtn) && within294(crownBadge, crownBtn) && within294(crownPrice, crownBtn) && within294(slab, crownBtn),
      badge: T("#hfMpBuildOptCrown291 .hf-mp-badge293"),
      crownText: crownBtn ? crownBtn.textContent : "",
      comboText: comboBtn ? comboBtn.textContent : "",
      crownH: crownBtn ? crownBtn.offsetHeight : 0,
      comboH: comboBtn ? comboBtn.offsetHeight : 0,
      barPos: bar ? getComputedStyle(bar).position : "",
      barVisible: V(".hf-stickybar293"),
      subtotalLabel: T(".hf-subtotal-label293"),
      subtotal: T("#hfPriceTop222"),
      reviewBtn: T("#hfReviewBtn215"),
      caption: T(".hf-pane-note260"),
      zoomOpen: !!zoom && !zoom.hidden && getComputedStyle(zoom).display !== "none",
      zoomCap: T("#hfMpZoomCap293"),
      zoomSrc: (document.querySelector("#hfMpZoomImg293") || {}).src || "",
      buildSel: { pack: sel("#hfMpBuildOptPack291"), packcrown: sel("#hfMpBuildOptPackCrown291"), crown: sel("#hfMpBuildOptCrown291") },
      buildDis: { pack: dis("#hfMpBuildOptPack291"), packcrown: dis("#hfMpBuildOptPackCrown291"), crown: dis("#hfMpBuildOptCrown291") },
      buildClaimed: V("#hfMpBuildClaimed291"),
      grand: T("#hfTotalGrand287"), ship: T("#hfTotalShip287"),
      packRow: V("#hfTotalPackRow287"), crownRow: V("#hfTotalCrownRow287"), hoodieRow: V("#hfTotalHoodieRow287"),
      browse: typeof hfState !== "undefined" && !!hfState.browse281,
      mpOption: typeof hfState !== "undefined" ? hfState.mpOption287 : "",
      mpAdded: typeof hfState !== "undefined" ? !!hfState.mpAdded287 : false,
    };
  });
  const openStudio293 = async (id) => {
    await page.evaluate((pid) => window.openHypeFrame(pid), id);
    await page.waitForFunction((pid) => hfState.play && hfState.play.id === pid && hfState.frozen && !!hfState.printDataUrl, id, { timeout: 40000 });
    await page.waitForFunction(() => { const p = document.querySelector("#hfProduct215"); return !!p && p.offsetParent !== null; }, null, { timeout: 20000 });
  };
  const toReview293 = async () => {
    await page.locator("#hfReviewBtn215").click();
    await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
  };
  const toBuild293 = async () => {
    await page.locator("#hfReviewBack215").click();
    await page.waitForFunction(() => { const p = document.querySelector("#hfProduct215"); return !!p && p.offsetParent !== null; }, null, { timeout: 20000 });
  };
  const pickAtGate293 = async (id) => {
    await page.waitForFunction(() => { const m = document.querySelector("#hfChoiceModal"); return !!m && !m.hidden && getComputedStyle(m).display !== "none"; }, null, { timeout: 20000 });
    await page.locator('button[onclick="hfChoicePosted()"]').click();
    await page.waitForFunction(() => { const p = document.querySelector("#hfPickerPanel"); return !!p && !p.hidden; }, null, { timeout: 20000 });
    await page.locator(`.hf-picker-row[onclick="hfPickerPick202(${id})"]`).click();
    await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
  };

  /* C1. from play 71 — the grid, the Crown row, the Hoodie subtotal. */
  await openStudio293(71);
  const c1 = await snap293();
  assert(c1.product && c1.gridInPack && c1.gridImgs === 4 && c1.gridVisible, "C1: the 2×2 grid stands inside the pack option's area with the four design images, visible");
  assert(JSON.stringify(c1.gridNames) === '["The Original","Chrome Hype","Aftershock","Golden Hour"]', "C1: each grid cell names its design — " + c1.gridNames.join(" · "));
  assert(c1.gridCols === 2, "C1: the grid lays out in two columns (rendered " + c1.gridCols + ")");
  assert(c1.hint === "Tap a card to enlarge", "C1: the hint under the grid reads “Tap a card to enlarge”");
  assert(c1.sampleLabel === "Sample designs" && c1.copy.includes("Four cards of this play"), "C1: the Sample designs labeling and the pack copy stand");
  assert(JSON.stringify(c1.order) === '["pack","crown","packcrown"]', "C1: the option order is pack · Crown only · pack + Crown");
  assert(Math.abs(c1.slabRectW - c1.gridImgW) <= 4 && c1.gridImgW > 0, "C1: →294 the Crown slab renders THE SAME width as a grid card (" + Math.round(c1.slabRectW) + "px vs " + Math.round(c1.gridImgW) + "px)");
  assert(c1.crownNoOverflow, "C1: →294 the Crown row's heading, badge, lines and price stay fully inside the row at this width — no overflow");
  assert(c1.badge.includes("1 OF 1"), "C1: the Crown row carries the gold 1 OF 1 badge");
  assert(c1.crownText.includes("One authenticated card for this play.") && c1.crownText.includes("Only one authenticated Crown will ever be issued for this play.") && c1.crownText.includes("$64.99"), "C1: the Crown row carries both Crown lines and its $64.99");
  assert(c1.comboText.includes("All 5 cards") && c1.comboText.includes("$99.99") && c1.comboH < c1.crownH, "C1: the combo row stays slim (rendered " + c1.comboH + "px vs the Crown row's " + c1.crownH + "px) with All 5 cards at $99.99");
  assert(c1.subtotalLabel === "Subtotal" && c1.subtotal === "$110.00" && c1.reviewBtn.startsWith("Review order"), "C1: the bar opens on the Hoodie subtotal $110.00 and the button reads Review order");
  assert(c1.caption.includes("No payment today"), "C1: the no-payment caption rides the bar");

  /* C2. tap-to-enlarge — looking never picks. */
  await page.locator('#hfMpBuild291 [data-mp-zoom293="aftershock"]').click();
  await sleep(250);
  const c2a = await snap293();
  assert(c2a.zoomOpen && c2a.zoomCap === "Aftershock" && c2a.zoomSrc.includes("mp-sample-aftershock"), "C2: tapping the Aftershock card opens the overlay with that card large and named");
  assert(!c2a.mpAdded && !c2a.buildSel.pack && !c2a.buildSel.crown && !c2a.buildSel.packcrown, "C2: enlarging did not pick anything — no option selected, nothing added");
  await page.locator("#hfMpZoom293").click({ position: { x: 24, y: 24 } });
  await sleep(250);
  const c2b = await snap293();
  assert(!c2b.zoomOpen, "C2: a tap anywhere on the overlay closes it");
  await page.locator('#hfMpBuild291 [data-mp-zoom293="original"]').click();
  await sleep(250);
  const c2c = await snap293();
  assert(c2c.zoomOpen && c2c.zoomCap === "The Original", "C2: the Original enlarges with its name");
  await page.keyboard.press("Escape");
  await sleep(250);
  const c2d = await snap293();
  assert(!c2d.zoomOpen && !c2d.mpAdded, "C2: Esc closes the overlay — and the selection is still untouched");
  await page.locator('#hfMpBuildOptCrown291 [data-mp-zoom293="crown"]').click();
  await sleep(250);
  const c2e = await snap293();
  assert(c2e.zoomOpen && c2e.zoomCap === "Crown Edition 1/1" && c2e.zoomSrc.includes("mp-sample-crown"), "C2: the Crown slab enlarges the same way");
  assert(!c2e.buildSel.crown && !c2e.mpAdded, "C2: enlarging the slab did not pick the Crown either");
  await page.keyboard.press("Escape");
  await sleep(200);

  /* C3. the sticky bar — geometry while scrolled + the mode amounts. */
  await page.evaluate(() => document.querySelector("#hfMpBuild291").scrollIntoView());
  await sleep(400);
  const barGeo = await page.evaluate(() => {
    const bar = document.querySelector(".hf-stickybar293");
    const r = bar.getBoundingClientRect();
    return { pos: getComputedStyle(bar).position, bottom: r.bottom, top: r.top, ih: window.innerHeight };
  });
  assert(barGeo.pos === "sticky" || barGeo.pos === "fixed", "C3: the bar is pinned (computed position " + barGeo.pos + ")");
  assert(Math.abs(barGeo.bottom - barGeo.ih) <= 3 && barGeo.top < barGeo.ih, "C3: with the Moment Pack section scrolled into view, the bar sits at the viewport's bottom edge (bottom " + Math.round(barGeo.bottom) + " of " + barGeo.ih + ")");
  await page.locator('#hfMpBuildMode292 [data-mp-mode292="cards"]').click();
  await sleep(250);
  const c3a = await snap293();
  assert(c3a.subtotal === "$49.99" && c3a.reviewBtn.startsWith("Review order"), "C3: Cards mode — the Subtotal reads the pack's $49.99 and the button still reads Review order");
  await page.locator('#hfMpBuildMode292 [data-mp-mode292="both"]').click();
  await sleep(200);
  await page.locator("#hfMpBuildOptPackCrown291").click();
  await sleep(250);
  const c3b = await snap293();
  assert(c3b.subtotal === "$209.99" && c3b.reviewBtn.startsWith("Review order"), "C3: Both + the combo — the Subtotal reads the combined $209.99, the button reads Review order");
  await page.locator('#hfMpBuildMode292 [data-mp-mode292="hoodie"]').click();
  await sleep(250);
  const c3c = await snap293();
  assert(c3c.subtotal === "$110.00" && !c3c.mpAdded, "C3: back to Hoodie — the pick clears and the Subtotal returns to $110.00");

  /* C4. the bar belongs to the build screen only. */
  await page.locator('#hfSizes [data-hf-size="YM"]').click();
  await toReview293();
  const c4 = await snap293();
  assert(c4.review && !c4.barVisible, "C4: on the Review screen the sticky bar is not visible (it lives on the build screen)");
  assert(c4.grand === "$110.00", "C4: the Review totals the hoodie alone at $110.00");
  await toBuild293();
  const c4b = await snap293();
  assert(c4b.product && c4b.barVisible, "C4: back on the build screen the bar stands again");

  /* C5. browse → Cards → the gate → the cards-only Review at $49.99. */
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await page.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((p) => p.id === 71) && typeof openHfStudio281 === "function", null, { timeout: 20000 });
  await page.evaluate(() => window.openHfStudio281());
  await page.waitForFunction(() => { const p = document.querySelector("#hfProduct215"); return !!p && p.offsetParent !== null; }, null, { timeout: 20000 });
  const c5a = await snap293();
  assert(c5a.browse && c5a.gridVisible && c5a.subtotal === "$110.00", "C5: browse mode opens on the new layout — grid visible, Subtotal $110.00");
  await page.locator('#hfMpBuildMode292 [data-mp-mode292="cards"]').click();
  await sleep(250);
  const c5b = await snap293();
  assert(c5b.subtotal === "$49.99" && c5b.reviewBtn.startsWith("Review order"), "C5: Cards picked in browse — Subtotal $49.99, button Review order (no size needed)");
  await page.locator("#hfReviewBtn215").click();
  await pickAtGate293(71);
  const c5c = await snap293();
  assert(c5c.review && c5c.grand === "$49.99" && c5c.packRow && !c5c.hoodieRow, "C5: through the gate, the cards-only Review totals $49.99 with no hoodie row");

  /* C6. Both + combo with a size → Review $209.99. */
  await toBuild293();
  await page.locator('#hfMpBuildMode292 [data-mp-mode292="both"]').click();
  await sleep(200);
  await page.locator("#hfMpBuildOptPackCrown291").click();
  await sleep(200);
  await page.locator('#hfSizes [data-hf-size="YM"]').click();
  const c6a = await snap293();
  assert(c6a.subtotal === "$209.99", "C6: Both + combo on the build page — Subtotal $209.99 before Review");
  await toReview293();
  const c6b = await snap293();
  assert(c6b.grand === "$209.99" && c6b.ship === "Free" && c6b.packRow && c6b.crownRow, "C6: the Review totals $209.99 with free shipping and both card rows");

  /* C7. the claimed play — the Crown rows stand down, the rest stands. */
  await openStudio293(claimedId);
  const c7 = await snap293();
  assert(c7.buildDis.crown && c7.buildDis.packcrown && !c7.buildDis.pack && c7.buildClaimed, "C7: on the claimed play the Crown + combo rows disable with the claimed note — the pack stays live");
  assert(c7.gridInPack && c7.gridImgs === 4 && c7.slabW >= 100 && c7.badge.includes("1 OF 1"), "C7: the new layout stands whole on the claimed play (grid, large slab, badge)");

  /* C8. →294 at a phone-width viewport — the slab EQUALS a
     grid card, and the Crown row's text fits its narrower
     column whole: no overflow, no truncation. */
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await page.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((p) => p.id === 71) && typeof openHypeFrame === "function", null, { timeout: 20000 });
  await openStudio293(71);
  const c8 = await snap293();
  assert(c8.gridVisible && c8.gridImgW > 0 && c8.gridCols === 2, "C8: →294 phone width (390px) — the 2×2 grid renders, one card " + Math.round(c8.gridImgW) + "px wide");
  assert(Math.abs(c8.slabRectW - c8.gridImgW) <= 4, "C8: →294 the slab's rendered width EQUALS a grid card's at phone width (" + Math.round(c8.slabRectW) + "px vs " + Math.round(c8.gridImgW) + "px, tolerance 4px)");
  assert(c8.crownNoOverflow, "C8: →294 the Crown row's heading, badge, lines and price remain fully visible at phone width — no overflow");
  assert(c8.badge.includes("1 OF 1") && c8.crownText.includes("One authenticated card for this play.") && c8.crownText.includes("Only one authenticated Crown will ever be issued for this play.") && c8.crownText.includes("$64.99"), "C8: →294 the Crown row still reads whole at phone width (badge, both lines, $64.99)");

  console.log(`\ntest-r293: ${ok} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
} catch (e) {
  console.log("test-r293 ERROR:", e && e.message ? e.message : e);
  if (serverLog) console.log("--- server log tail ---\n" + serverLog.slice(-1500));
  process.exitCode = 1;
} finally {
  try { if (browser) await browser.close(); } catch { /* already closed */ }
  try { server.kill(); } catch { /* already dead */ }
}

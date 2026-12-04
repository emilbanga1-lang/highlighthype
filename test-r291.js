/* Round 291 (2026-12-02, Emil): the Moment Pack stands on
   the studio BUILD page — an optional block after Step 5
   (Size), before the pane's foot — not only on the Review
   card. Emil's two refinements: (a) NO play pick is needed
   to use it — the block works in a browse session on the
   Kameron sample; (b) the Kameron sample cards are VISIBLE
   on the build page. The block and the Round 287 Review card
   are two views of the ONE hfState selection (mpAdded287 /
   mpOption287 / mpCardsOnly287), both painted by
   hfMpSync287; a build-page pick rides the Round 281 gate
   snapshot (keep281) through the play-picker attach into
   Review, where a claimed Crown resolves to the pack alone.
   A. static: pins v291; the section shipped in index.html
   after the size section and before the pane foot, with the
   fan, the three options + prices and the Crown line; the
   app.js paint + wiring + keep281 carry shipped; the R291
   fan rule shipped in styles.css.
   B. fixture: a fresh approved play whose Crown is claimed
   through the API (the claimed-play flows stand on it).
   C. real Chromium, REAL-visibility reads throughout (the
   Round 288 rule): (1) entered from play 71 — the section's
   content + default state; (2) browse mode — pick pack +
   Crown on the build page, pick play 71 at the gate, Review
   carries it in at $209.99; (3) entered from play 71 — the
   pack alone at $159.99, then un-picked on the build page
   back to the hoodie alone; (4) a Review-side change shows
   on the build page on the way back (one shared state);
   (5) the claimed play — the build section stands its Crown
   options down with the note, the pack still picks, Review
   totals the pack alone; (6) browse + a Crown pre-pick +
   the gate attaches the CLAIMED play — Review resolves to
   the pack alone at $159.99 with the claimed note.
   Fixture discipline (house standard): a COPY of the newest
   nightly backup's DB in a throwaway DATA_DIR — the backup
   itself is never the server's DB. The video / AI pipeline
   stays off (HH_NO_* kill switches, blank keys).
   →293 retargets (2026-12-02, Emil's mock): the build
   section's fan strip became the pack option's 2×2 grid —
   the fan reads below now read the grid (same four sample
   images, same count); the pack-option clicks aim at the
   option's head row, because the button's center now lands
   on the grid (a card tap enlarges instead of picking —
   the new layout is covered by test-r293.js). */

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

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r291-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
const PORT = 8998, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r291-owner-token";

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

const api291 = async (method, p, body, owner) => {
  const r = await fetch(BASE + p, { method, headers: { "content-type": "application/json", ...(owner ? { "x-owner-token": OWNER } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch { /* keep null */ }
  return { status: r.status, body: j, text: t };
};

let browser = null;
try {
  for (let i = 0; i < 60; i++) { try { const h = await fetch(BASE + "/api/health"); if (h.ok) break; } catch { /* not up yet */ } await sleep(500); }

  /* ---------- A. static: pins + shipped markup / code ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=310"'), "A: app.js pin is v291");
  assert(home.includes('href="styles.css?v=310"'), "A: styles pin is v291");
  assert(home.includes('id="hfMpBuild291"') && home.includes('id="hfMpBuildOptions291"'), "A: the build-page Moment Pack section shipped");
  assert(home.includes("Moment Pack — cards of this play") && home.includes('data-mp-opt291="pack"') && home.includes('data-mp-opt291="packcrown"') && home.includes('data-mp-opt291="crown"'), "A: the section's heading + three options shipped");
  assert(home.includes('id="hfMpBuildAdded291"') && home.includes('id="hfMpBuildClaimed291"') && home.includes("The Crown for this play has already been claimed."), "A: the section's ADDED chip + claimed note shipped");
  assert(home.indexOf('data-hf-step256="size"') > -1 && home.indexOf('id="hfMpBuild291"') > home.indexOf('data-hf-step256="size"') && home.indexOf('id="hfMpBuild291"') < home.indexOf('hf-pane-foot260'), "A: the section stands after Step 5 (Size) and before the pane's foot (price / Review button) — →293: the foot's class list gained hf-stickybar293, so the search drops the closing quote");
  assert((home.match(/class="hf-sec260" data-hf-step256=/g) || []).length === 5, "A: the five numbered step sections are untouched (the Moment Pack block is not a numbered step)");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert((appSrc.match(/\$\$\("#hfMpBuildOptions291 \[data-mp-opt291\]"\)/g) || []).length >= 2, "A: hfMpSync287 paints the build options and wireHf291 wires them (one state, two surfaces)");
  assert(appSrc.includes("mpAdded: hfState.mpAdded287, mpOption: hfState.mpOption287, mpCardsOnly: hfState.mpCardsOnly287"), "A: the Round 281 gate snapshot carries the Moment Pack pick");
  assert(appSrc.includes("if (keep.mpAdded) { hfState.mpAdded287 = true; hfState.mpOption287 = keep.mpOption || \"pack\";"), "A: the attach restores the Moment Pack pick after the re-seed");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes(".hf-mp-grid293{"), "A: →293 the build grid rule shipped (the R291 fan retired into the pack option's 2×2 grid)");

  /* ---------- B. fixture: a fresh play with a claimed Crown ---------- */
  const up = await api291("POST", "/api/highlights", { title: "Claimed Crown Play", sport: "baseball", division: "boys", playerName: "Test Kid", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: "claimed291@example.com" });
  const claimedId = up.body && up.body.id;
  assert(Number.isInteger(claimedId), "B: fresh play created (" + claimedId + ")");
  await api291("POST", `/api/highlights/${claimedId}/status`, { status: "approved" }, true);
  const claim = await api291("POST", "/api/hype-frame/orders", { highlightId: claimedId, guardianEmail: "claimed291@example.com", momentPack: true, crown1of1: true, cardsOnly: true });
  assert(claim.status === 201 && claim.body.crown1of1 === true, "B: the fresh play's Crown is claimed through the API");
  const pub = await api291("GET", "/api/highlights");
  const pubList = pub.body.highlights || pub.body || [];
  const pub71 = pubList.find((p) => p.id === 71);
  const pubClaimed = pubList.find((p) => p.id === claimedId);
  assert(pub71 && pub71.crownClaimed === false, "B: play 71's Crown is unclaimed in the fixture (the pick flows stand on it)");
  assert(pubClaimed && pubClaimed.crownClaimed === true, "B: the fresh play's payload now reports crownClaimed");

  /* ---------- C. Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("  [pageerror]", String(e).slice(0, 200)));
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await page.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((p) => p.id === 71) && typeof openHypeFrame === "function" && typeof openHfStudio281 === "function");

  const snap291 = () => page.evaluate(() => {
    const V = (s) => { const el = document.querySelector(s); return !!el && getComputedStyle(el).display !== "none" && el.offsetParent !== null; };
    const T = (s) => { const el = document.querySelector(s); return el ? el.textContent.trim() : ""; };
    const sel = (s) => { const el = document.querySelector(s); return !!el && el.classList.contains("sel"); };
    const dis = (s) => { const el = document.querySelector(s); return !!el && el.hasAttribute("disabled"); };
    return {
      product: V("#hfProduct215"), review: V("#hfReview215"),
      buildFanImgs: document.querySelectorAll("#hfMpBuild291 .hf-mp-grid293 img").length,
      buildFanVisible: V("#hfMpBuild291 .hf-mp-grid293 img"),
      buildSlab: !!document.querySelector('#hfMpBuildOptCrown291 img[src="/mp-sample-crown.jpg"]'),
      buildSampleLabel: T("#hfMpBuild291 .hf-mp-sample287"),
      buildPrices: ["#hfMpBuildOptPack291", "#hfMpBuildOptPackCrown291", "#hfMpBuildOptCrown291"].map((s) => T(s)),
      buildSel: { pack: sel("#hfMpBuildOptPack291"), packcrown: sel("#hfMpBuildOptPackCrown291"), crown: sel("#hfMpBuildOptCrown291") },
      buildDis: { pack: dis("#hfMpBuildOptPack291"), packcrown: dis("#hfMpBuildOptPackCrown291"), crown: dis("#hfMpBuildOptCrown291") },
      buildChip: V("#hfMpBuildAdded291"), buildClaimed: V("#hfMpBuildClaimed291"),
      totals: V("#hfTotals287"), grand: T("#hfTotalGrand287"), ship: T("#hfTotalShip287"),
      packRow: V("#hfTotalPackRow287"), crownRow: V("#hfTotalCrownRow287"), crownPrice: T("#hfTotalCrown287"),
      revSel: { pack: sel("#hfMpOptPack287"), packcrown: sel("#hfMpOptPackCrown287"), crown: sel("#hfMpOptCrown287") },
      revClaimed: V("#hfMpClaimed287"),
      browse: typeof hfState !== "undefined" && !!hfState.browse281,
      mpOption: typeof hfState !== "undefined" ? hfState.mpOption287 : "",
      mpAdded: typeof hfState !== "undefined" ? !!hfState.mpAdded287 : false,
    };
  });
  const openStudio291 = async (id) => {
    await page.evaluate((pid) => window.openHypeFrame(pid), id);
    await page.waitForFunction((pid) => hfState.play && hfState.play.id === pid && hfState.frozen && !!hfState.printDataUrl, id, { timeout: 40000 });
    await page.waitForFunction(() => { const p = document.querySelector("#hfProduct215"); return !!p && p.offsetParent !== null; }, null, { timeout: 20000 });
  };
  const toReview291 = async () => {
    await page.locator("#hfReviewBtn215").click();
    await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
  };
  const toBuild291 = async () => {
    await page.locator("#hfReviewBack215").click();
    await page.waitForFunction(() => { const p = document.querySelector("#hfProduct215"); return !!p && p.offsetParent !== null; }, null, { timeout: 20000 });
  };
  const pickAtGate291 = async (id) => {
    await page.waitForFunction(() => { const m = document.querySelector("#hfChoiceModal"); return !!m && !m.hidden && getComputedStyle(m).display !== "none"; }, null, { timeout: 20000 });
    await page.locator('button[onclick="hfChoicePosted()"]').click();
    await page.waitForFunction(() => { const p = document.querySelector("#hfPickerPanel"); return !!p && !p.hidden; }, null, { timeout: 20000 });
    await page.locator(`.hf-picker-row[onclick="hfPickerPick202(${id})"]`).click();
    await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
  };

  /* C1. entered from play 71 — the section's content + default state. */
  await openStudio291(71);
  const c1 = await snap291();
  assert(c1.product && c1.buildFanImgs === 4 && c1.buildFanVisible, "C1: the build page shows the four Kameron sample designs, visible (→293: in the pack option's 2×2 grid)");
  assert(c1.buildSlab && c1.buildSampleLabel === "Sample designs", "C1: the Crown slab rides the Crown option and the samples are labeled “Sample designs”");
  assert(c1.buildPrices[0].includes("$49.99") && c1.buildPrices[1].includes("$99.99") && c1.buildPrices[2].includes("$64.99"), "C1: the three options carry their prices ($49.99 / $99.99 / $64.99)");
  assert(c1.buildPrices[1].includes("Only one authenticated Crown will ever be issued for this play.") && c1.buildPrices[2].includes("Only one authenticated Crown will ever be issued for this play."), "C1: the authenticated-Crown line stands on both Crown options");
  assert(!c1.buildSel.pack && !c1.buildSel.packcrown && !c1.buildSel.crown && !c1.mpAdded && !c1.buildChip, "C1: the default is nothing selected — no option lit, no ADDED chip");
  assert(!c1.buildDis.pack && !c1.buildDis.packcrown && !c1.buildDis.crown && !c1.buildClaimed, "C1: an unclaimed play leaves every option live and the claimed note hidden");

  /* C2. browse mode — no play pick asked; the pick rides the gate into Review. */
  await page.evaluate(() => window.openHfStudio281());
  await page.waitForFunction(() => hfState.browse281 === true && hfState.frozen && !!hfState.printDataUrl, null, { timeout: 40000 });
  const c2a = await snap291();
  assert(c2a.browse && c2a.buildFanVisible, "C2: browse mode (no play attached) — the build section stands with the samples visible (→293: the grid)");
  await page.locator("#hfMpBuildOptPackCrown291").click();
  const c2b = await snap291();
  assert(c2b.buildSel.packcrown && c2b.mpAdded && c2b.mpOption === "packcrown" && c2b.buildChip, "C2: tapping pack + Crown on the build page selects it in the shared state — no play was picked");
  await page.locator('#hfSizes [data-hf-size="YM"]').click();
  await page.locator("#hfReviewBtn215").click();
  await pickAtGate291(71);
  const c2c = await snap291();
  assert(c2c.review && !c2c.browse && c2c.revSel.packcrown && c2c.grand === "$209.99", "C2: after the gate pick the Review carries the build pick in — pack + Crown, total $209.99");
  assert(c2c.packRow && c2c.crownRow && c2c.crownPrice === "$50.00" && c2c.ship === "Free", "C2: the totals show pack + Crown ($50 with-pack) and Free shipping");

  /* C3. entered from a play — the pack alone, then un-picked on the build page. */
  await openStudio291(71);
  await page.locator("#hfMpBuildOptPack291 .hf-mp-opt-head293").click(); /* →293: the head row — the button center is the grid now */
  await page.locator('#hfSizes [data-hf-size="YM"]').click();
  await toReview291();
  const c3a = await snap291();
  assert(c3a.grand === "$159.99" && c3a.packRow && !c3a.crownRow && c3a.revSel.pack, "C3: a build-page pack pick totals $159.99 on Review, pack line only");
  await toBuild291();
  await page.locator("#hfMpBuildOptPack291 .hf-mp-opt-head293").click(); /* →293: the head row — the button center is the grid now */
  const c3b = await snap291();
  assert(!c3b.mpAdded && !c3b.buildSel.pack && !c3b.buildChip, "C3: tapping the picked option again on the build page leaves the pack out");
  await toReview291();
  const c3c = await snap291();
  assert(!c3c.totals && c3c.grand === "$110.00" && !c3c.packRow && !c3c.crownRow, "C3: Review is back to the hoodie alone — totals block hidden, $110.00, no card lines (real visibility)");

  /* C4. a Review-side change shows on the build page (one shared state). */
  await page.locator("#hfMpAdd287").click();
  await page.locator("#hfMpOptCrown287").click();
  const c4a = await snap291();
  assert(c4a.revSel.crown && c4a.grand === "$174.99", "C4: the Review-side Crown-only pick totals $174.99 (the $64.99 standalone)");
  await toBuild291();
  const c4b = await snap291();
  assert(c4b.buildSel.crown && !c4b.buildSel.pack && c4b.buildChip && c4b.mpOption === "crown", "C4: back on the build page the section reflects the Review choice — Crown lit, ADDED showing");

  /* C5. the claimed play — Crown stood down on the build page, the pack still picks. */
  await openStudio291(claimedId);
  const c5a = await snap291();
  assert(c5a.buildDis.packcrown && c5a.buildDis.crown && !c5a.buildDis.pack, "C5: for a claimed play both Crown options are disabled on the build page; the pack is not");
  assert(c5a.buildClaimed, "C5: the claimed note shows on the build page");
  await page.locator("#hfMpBuildOptPack291 .hf-mp-opt-head293").click(); /* →293: the head row — the button center is the grid now */
  await page.locator('#hfSizes [data-hf-size="YM"]').click();
  await toReview291();
  const c5b = await snap291();
  assert(c5b.grand === "$159.99" && c5b.packRow && !c5b.crownRow && c5b.revClaimed, "C5: the pack still orders for a claimed play — Review totals $159.99 with the claimed note, no Crown line");

  /* C6. browse + Crown pre-pick + the gate attaches the CLAIMED play. */
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await page.waitForFunction((cid) => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((p) => p.id === cid) && typeof openHfStudio281 === "function", claimedId, { timeout: 20000 });
  await page.evaluate(() => window.openHfStudio281());
  await page.waitForFunction(() => hfState.browse281 === true && hfState.frozen && !!hfState.printDataUrl, null, { timeout: 40000 });
  await page.locator("#hfMpBuildOptPackCrown291").click();
  await page.locator('#hfSizes [data-hf-size="YM"]').click();
  await page.locator("#hfReviewBtn215").click();
  await pickAtGate291(claimedId);
  const c6 = await snap291();
  assert(c6.review && c6.grand === "$159.99" && c6.packRow && !c6.crownRow, "C6: the claimed attach resolves the Crown pre-pick to the pack alone — $159.99, no Crown line, no stale Crown in totals");
  assert(c6.revSel.pack && !c6.revSel.packcrown && c6.revClaimed && c6.mpOption === "pack", "C6: the Review card shows the pack selected with the claimed note; the state itself resolved to the pack");

  console.log(`test-r291: ${ok} ok, ${failed} failed`);
} catch (e) {
  failed++;
  console.log("  ✗ EXCEPTION:", e && e.message ? e.message : e);
  console.log(serverLog.slice(-1500));
  console.log(`test-r291: ${ok} ok, ${failed} failed (aborted)`);
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
}
process.exit(failed ? 1 : 0);

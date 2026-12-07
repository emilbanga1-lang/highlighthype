/* Round 292 — RETIRED SUBJECT, rewritten by Round 330
   (2026-12-06). The R292 suite verified the Hoodie · Cards ·
   Both selector: its segmented controls on both studio
   surfaces, the mode semantics (hfMpMode292), the option
   order, and the Cards-mode size-gate stand-down. Round 330
   item 1 REMOVED the selector (Dyanna found it confusing) and
   items 2–4 replaced it with three item toggles and the
   hfSel*330 selection model; the mode semantics survive as
   (a) the derived hfSelMode330() and (b) the hfMpSetMode292
   compat shim for programmatic callers. This suite now pins
   exactly that: the selector is GONE from the served markup,
   the shim still maps the legacy modes onto the selection,
   a cards selection still needs NO size to reach Review, and
   the parts of R292 that were not the selector (the Review
   card's Crown showcase, the sheet's option order, the Store
   price line) stand untouched. The toggle model itself is
   covered end-to-end by test-r330.js; the money by
   test-r287.js / test-r291.js.
   Fixture discipline (house standard): a COPY of the newest
   nightly backup's DB in a throwaway DATA_DIR. */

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

  /* ---------- A. statics ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=335"'), "A: app.js pin is v330 (the R292-era pin, swept)");
  assert(home.includes('href="styles.css?v=335"'), "A: styles pin is v330 (the R292-era pin, swept)");
  assert(!home.includes('id="hfMpBuildMode292"') && !home.includes('id="hfMpModeSegReview292"') && !home.includes("data-mp-mode292") && !home.includes("What are you ordering?"), "A: the Hoodie · Cards · Both selector is GONE from both surfaces (Round 330 item 1)");
  assert((home.match(/data-sel330=/g) || []).length === 6, "A: the three item toggles stand on both surfaces in its place (hoodie / pack / Crown × build + Review)");
  assert((home.match(/class="hf-mp-crown292"/g) || []).length === 1 && home.includes("Crown Edition 1/1 — sample, in its slab case"), "A: the R292 Crown showcase survives on the Review card, captioned as a sample");
  const ord292 = (attr) => { const p = home.indexOf(`${attr}="pack"`), c = home.indexOf(`${attr}="crown"`), pc = home.indexOf(`${attr}="packcrown"`); return p > -1 && c > p && pc > c; };
  assert(ord292("data-mp-opt289"), "A: the sheet options keep the R292 order — pack · Crown only · pack + Crown (the sheet is not a studio surface)");
  assert(home.includes("Moment Pack $49.99 · Crown 1/1 only $64.99 · Pack + Crown 1/1 $99.99"), "A: the Store price line keeps the R292 order");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("function hfSelMode330") && appSrc.includes("function hfSelSet330") && appSrc.includes("function hfSelToggle330"), "A: the Round 330 selection model shipped");
  assert(appSrc.includes("function hfMpSetMode292"), "A: hfMpSetMode292 survives as the compat shim for programmatic callers");

  /* ---------- B. fixture: a fresh play with a claimed Crown ---------- */
  const up = await api292("POST", "/api/highlights", { title: "Claimed Crown Play 292", sport: "baseball", division: "boys", playerName: "Test Kid", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: "claimed292@example.com" });
  const claimedId = up.body && up.body.id;
  assert(Number.isInteger(claimedId), "B: fresh play created (" + claimedId + ")");
  await api292("POST", `/api/highlights/${claimedId}/status`, { status: "approved" }, true);
  const claim = await api292("POST", "/api/hype-frame/orders", { highlightId: claimedId, guardianEmail: "claimed292@example.com", momentPack: true, crown1of1: true, cardsOnly: true });
  assert(claim.status === 201 && claim.body.crown1of1 === true, "B: the fresh play's Crown is claimed through the API");

  /* ---------- C. Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("  [pageerror]", String(e).slice(0, 200)));
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await page.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((p) => p.id === 71) && typeof openHypeFrame === "function");
  await page.evaluate(() => window.openHypeFrame(71));
  await page.waitForFunction(() => hfState.play && hfState.play.id === 71 && hfState.frozen && !!hfState.printDataUrl, null, { timeout: 40000 });

  const c1 = await page.evaluate(() => ({
    selectors: document.querySelectorAll("[data-mp-mode292]").length,
    mode: hfSelMode330(),
    subtotal: document.querySelector("#hfPriceTop222").textContent.trim(),
    reviewLabel: document.querySelector("#hfReviewBtn215").textContent.trim(),
  }));
  assert(c1.selectors === 0, "C1: no selector control exists in the live DOM");
  assert(c1.mode === "both" && c1.subtotal === "$209.99", "C1: the R330 default reads as the legacy Both mode at $209.99 (mode " + c1.mode + ", subtotal " + c1.subtotal + ")");
  assert(c1.reviewLabel === "Review order ›", "C1: the Review button reads 'Review order' (the R293 label stands in every selection)");

  const shim = await page.evaluate(() => {
    const out = [];
    hfMpSetMode292("hoodie"); out.push([hfSelMode330(), hfState.mpAdded287, hfState.mpOption287]);
    hfMpSetMode292("cards"); out.push([hfSelMode330(), hfState.mpAdded287, hfState.mpOption287, hfState.mpCardsOnly287]);
    hfMpSetMode292("both"); out.push([hfSelMode330(), hfState.mpAdded287, hfState.mpCardsOnly287]);
    hfMpSetMode292("hoodie"); out.push([hfSelMode330(), hfState.mpAdded287]);
    return out;
  });
  assert(shim[0][0] === "hoodie" && shim[0][1] === false, "C2: the shim's Hoodie still clears the cards pick");
  assert(shim[1][0] === "cards" && shim[1][1] === true && shim[1][2] === "pack" && shim[1][3] === true, "C2: the shim's Cards still defaults to the pack, cards-only");
  assert(shim[2][0] === "both" && shim[2][1] === true && shim[2][2] === false, "C2: the shim's Both keeps the pick with the hoodie in");
  assert(shim[3][0] === "hoodie" && shim[3][1] === false, "C2: and Hoodie clears it again — the legacy mode machine is intact over the new state");

  /* The R292 size-gate behavior in the new model: a cards
     selection reaches Review with NO size picked. */
  await page.evaluate(() => { hfSelSet330({ hoodie: false, pack: true, crown: false }); });
  await page.locator("#hfReviewBtn215").click();
  await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
  const c3 = await page.evaluate(() => ({ screen: hfState.screen215, size: hfState.size, grand: document.querySelector("#hfTotalGrand287").textContent.trim() }));
  assert(c3.screen === "review" && !c3.size && c3.grand === "$49.99", "C3: a cards selection reaches Review with no size picked, totaling the pack alone ($49.99)");

  /* The claimed play: the Crown toggle stands down (the
     R292-era Cards-on-claimed scenario, in toggle terms). */
  await page.evaluate((cid) => window.openHypeFrame(cid), claimedId);
  await page.waitForFunction((cid) => hfState.play && hfState.play.id === cid && hfState.frozen, claimedId, { timeout: 40000 });
  const c4 = await page.evaluate(() => ({
    crownDisabled: document.querySelector("#hfMpBuildOptCrown291").hasAttribute("disabled"),
    crownSel: document.querySelector("#hfMpBuildOptCrown291").classList.contains("sel"),
    option: hfState.mpOption287,
    note: !document.querySelector("#hfMpBuildClaimed291").hidden,
  }));
  assert(c4.crownDisabled && !c4.crownSel && c4.option === "pack" && c4.note, "C4: the claimed play stands its Crown toggle down and resolves the default bundle to the pack alone");

  console.log(`test-r292: ${ok} ok, ${failed} failed`);
} catch (e) {
  failed++;
  console.log("  ✗ EXCEPTION:", e && e.message ? e.message : e);
  console.log(serverLog.slice(-1200));
  console.log(`test-r292: ${ok} ok, ${failed} failed (aborted)`);
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
}
process.exit(failed ? 1 : 0);

/* Round 289 (2026-12-02, Emil): the Moment Pack's other three
   approved placements — (1) the play view, (3) My Plays,
   (4) the Store — all opening ONE shared cards-only order
   sheet for a specific play. The sheet rides the Round 287
   endpoint with cardsOnly set, so this suite proves the new
   surfaces and the sheet's behavior, and re-checks the claim
   contract from the sheet's side:
   A. the pins + the sheet / Store markup shipped in
   index.html; the lookup serializer now carries crownClaimed
   (the one server gap this round closed).
   B. HTTP + DB: a cards-only pack + Crown order through the
   API flips the lookup's crownClaimed false → true and
   writes the claim row.
   C. real Chromium: the play view's Moment Pack button
   (present for a real play, absent for a sample); the
   sheet's three options with totals + shipping read as REAL
   visibility (computed display / offsetParent — the Round
   288 rule); a sheet submit → cards_only order + claim +
   Thank You lines; the 409 race (claim lands via API after
   the page loaded) drops the Crown with the studio's exact
   message and creates NO second order until the pack-only
   resubmit; an already-claimed play's sheet stands both
   Crown options down with the note while the pack stays
   orderable; My Plays shows "still available", flips to
   "claimed ✓" after a claim, keeps a pending play free of
   any Moment Pack line, and opens the sheet from its own
   button; the Store section sits between the Hype Frame
   feature and the Drop 002 teaser (still last) with the
   three prices and the pick-a-play door, which routes to
   My Plays when the family has plays on screen and to the
   board otherwise.
   Fixture discipline (house standard): a COPY of the newest
   nightly backup's DB in a throwaway DATA_DIR — the backup
   itself is never the server's DB. The video / AI pipeline
   stays off (HH_NO_* kill switches, blank keys). */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
const night = fs.readdirSync(NIGHTLY).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().pop();
const FIXTURE = path.join(NIGHTLY, night, "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: nightly backup DB exists (" + night + ")");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r289-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
const PORT = 8996, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r289-owner-token";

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

const api289 = async (method, p, body, owner) => {
  const r = await fetch(BASE + p, { method, headers: { "content-type": "application/json", ...(owner ? { "x-owner-token": OWNER } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch { /* keep null */ }
  return { status: r.status, body: j, text: t };
};
const openDb289 = () => new DatabaseSync(path.join(DATA_DIR, "highlighthype.db"), { readOnly: true });
async function freshPlay289(title, email, approve = true) {
  const up = await api289("POST", "/api/highlights", { title, sport: "baseball", division: "boys", playerName: "Test Kid", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: email });
  const id = up.body && up.body.id;
  if (approve) await api289("POST", `/api/highlights/${id}/status`, { status: "approved" }, true);
  return id;
}

let browser = null;
try {
  for (let i = 0; i < 60; i++) { try { const h = await fetch(BASE + "/api/health"); if (h.ok) break; } catch { /* not up yet */ } await sleep(500); }

  /* ---------- A. static: pins + shipped markup ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=318"'), "A: app.js pin is v289");
  assert(home.includes('href="styles.css?v=318"'), "A: styles pin is v289");
  assert(home.includes('id="mpSheet289"'), "A: the shared Moment Pack sheet shipped");
  assert(home.includes('id="hsMpSection289"'), "A: the Store Moment Pack section shipped");
  assert(home.includes('id="mpSheetForm289"') && home.includes('id="mpSheetGuardianEmail289"'), "A: the sheet carries the guardian form");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert((appSrc.match(/openMpStudio316\(\$\{h\.id\}\)/g) || []).length >= 3, "A: both play-card surfaces carry the Moment Pack button — →316: the buttons open the Hype Frame STUDIO (openMpStudio316), not the retired sheet; every play-specific surface (card, tile, detail, watch) carries it");
  assert(appSrc.includes("chip-crown289") && appSrc.includes("mpStorePick289"), "A: the My Plays Crown line + the Store door shipped in app.js");

  /* ---------- B. lookup crownClaimed + the API claim ---------- */
  const bp = await freshPlay289("Lookup Crown Play", "lookup289@example.com");
  assert(Number.isInteger(bp), "B: fresh approved play created (" + bp + ")");
  const lk1 = await api289("GET", "/api/athletes/lookup?email=" + encodeURIComponent("lookup289@example.com"));
  const lkPlay1 = (lk1.body.plays || []).find((p) => p.id === bp);
  assert(!!lkPlay1, "B: the guardian lookup returns the play");
  assert(lkPlay1 && lkPlay1.crownClaimed === false, "B: lookup crownClaimed starts false (the Round 289 serializer)");
  const ord = await api289("POST", "/api/hype-frame/orders", { highlightId: bp, guardianEmail: "lookup289@example.com", momentPack: true, crown1of1: true, cardsOnly: true });
  assert(ord.status === 201 && ord.body.cardsOnly === true && ord.body.crown1of1 === true, "B: cards-only pack + Crown order accepted");
  const lk2 = await api289("GET", "/api/athletes/lookup?email=" + encodeURIComponent("lookup289@example.com"));
  const lkPlay2 = (lk2.body.plays || []).find((p) => p.id === bp);
  assert(lkPlay2 && lkPlay2.crownClaimed === true, "B: lookup crownClaimed flips true after the claim");
  { const db = openDb289();
    const row = db.prepare("SELECT moment_pack, crown_1of1, cards_only FROM hype_frame_orders WHERE id = ?").get(ord.body.id);
    assert(row && row.moment_pack === 1 && row.crown_1of1 === 1 && row.cards_only === 1, "B: the order row carries the three flags");
    assert(!!db.prepare("SELECT highlight_id FROM crown_claims WHERE highlight_id = ?").get(bp), "B: the crown_claims row exists");
    db.close(); }
  const pub = await api289("GET", "/api/highlights");
  const pub75 = (pub.body.highlights || pub.body || []).find((p) => p.id === 75);
  assert(pub75 && typeof pub75.crownClaimed === "boolean", "B: the public payload still carries crownClaimed (Round 287 contract intact)");

  /* ---------- C. Chromium: buttons, sheet, submits, My Plays, Store ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("  [pageerror]", String(e).slice(0, 200)));
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await page.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((p) => p.id === 71) && typeof openMpSheet289 === "function");
  const vis289 = (sel) => page.evaluate((s) => { const el = document.querySelector(s); if (!el) return false; return getComputedStyle(el).display !== "none" && el.offsetParent !== null; }, sel);
  const txt289 = (sel) => page.evaluate((s) => { const el = document.querySelector(s); return el ? el.textContent.trim() : ""; }, sel);

  /* C1. the play view's button — real play yes, sample no. */
  const btns = await page.evaluate(() => {
    const real = watchHtml107(ALL_PLAYS.find((p) => p.id === 71));
    const sample = ALL_PLAYS.find((p) => p.isSample);
    return { realMp: real.includes("openMpStudio316(71)"), realHf: real.includes("openHypeFrame(71)"),
      sampleId: sample ? sample.id : null, sampleHtml: sample ? watchHtml107(sample) : "" };
  });
  assert(btns.realMp && btns.realHf, "C1: the play view shows Moment Pack beside Hype Frame for a real play");
  assert(btns.sampleId != null && !btns.sampleHtml.includes("openMpStudio316(") && !btns.sampleHtml.includes("openMpSheet289(") && !btns.sampleHtml.includes("openHypeFrame("), "C1: a sample play's view carries neither order button (play " + btns.sampleId + ")");

  /* C2. the sheet's three options — totals + shipping as REAL visibility. */
  await page.evaluate(() => openMpSheet289(71));
  await page.waitForFunction(() => { const s = document.querySelector("#mpSheet289"); return s && !s.hidden && getComputedStyle(s).display !== "none"; });
  assert((await txt289("#mpSheetTitle289")).includes("Double"), "C2: the sheet header names the play");
  assert(await vis289("#mpSheetPackRow289") && !(await vis289("#mpSheetCrownRow289")), "C2: default (pack) — pack line visible, Crown line not rendered");
  assert((await txt289("#mpSheetShip289")) === "Calculated at checkout" && (await txt289("#mpSheetGrand289")) === "$49.99", "C2: pack totals — $49.99, shipping calculated at checkout");
  assert(!(await vis289("#mpSheetClaimed289")), "C2: no claimed note for an unclaimed play");
  await page.click('[data-mp-opt289="packcrown"]');
  assert(await vis289("#mpSheetPackRow289") && await vis289("#mpSheetCrownRow289") && (await txt289("#mpSheetCrownPrice289")) === "$50.00", "C2: pack + Crown — both lines visible, Crown at the $50 combination price");
  assert((await txt289("#mpSheetShip289")) === "Free" && (await txt289("#mpSheetGrand289")) === "$99.99", "C2: pack + Crown totals — $99.99 with Free shipping");
  await page.click('[data-mp-opt289="crown"]');
  assert(!(await vis289("#mpSheetPackRow289")) && await vis289("#mpSheetCrownRow289") && (await txt289("#mpSheetCrownPrice289")) === "$64.99", "C2: Crown only — pack line gone, Crown at the $64.99 standalone price");
  assert((await txt289("#mpSheetShip289")) === "Calculated at checkout" && (await txt289("#mpSheetGrand289")) === "$64.99", "C2: Crown-only totals — $64.99, shipping calculated at checkout");

  /* C3. a sheet submit — order + claim + Thank You. */
  await page.click('[data-mp-opt289="packcrown"]');
  await page.fill("#mpSheetGuardianName289", "Sheet Parent");
  await page.fill("#mpSheetGuardianEmail289", "sheet289@example.com");
  await page.click("#mpSheetSend289");
  await page.waitForFunction(() => { const t = document.querySelector("#mpSheetThanks289"); return t && !t.hidden && t.offsetParent !== null; });
  assert((await txt289("#mpSheetThanksHero289")).includes("Double"), "C3: Thank You names the play");
  assert(await vis289("#mpSheetThanksMpRow289") && (await txt289("#mpSheetThanksMp289")).includes("$49.99"), "C3: Thank You lists the Moment Pack line");
  assert(await vis289("#mpSheetThanksCrownRow289") && (await txt289("#mpSheetThanksCrown289")) === "$50.00", "C3: Thank You lists the Crown at $50.00");
  assert((await txt289("#mpSheetThanksShip289")) === "Free" && (await txt289("#mpSheetThanksTotal289")).startsWith("$99.99"), "C3: Thank You totals — Free shipping, $99.99");
  { const db = openDb289();
    const row = db.prepare("SELECT moment_pack, crown_1of1, cards_only, guardian_email FROM hype_frame_orders WHERE highlight_id = 71 ORDER BY id DESC LIMIT 1").get();
    assert(row && row.moment_pack === 1 && row.crown_1of1 === 1 && row.cards_only === 1 && row.guardian_email === "sheet289@example.com", "C3: the sheet wrote a cards_only pack + Crown order");
    assert(!!db.prepare("SELECT highlight_id FROM crown_claims WHERE highlight_id = 71").get(), "C3: play 71's Crown claim row exists");
    db.close(); }
  const mail = fs.readFileSync(path.join(DATA_DIR, "mail.jsonl"), "utf8");
  assert(mail.includes("Moment Pack — 4 cards of this play"), "C3: the order emails carry the Moment Pack line (Round 287 rendering)");

  /* C4. the already-claimed sheet — Crown stood down, pack orderable. */
  await page.evaluate(() => { closeMpSheet289(); openMpSheet289(71); });
  await page.waitForFunction(() => { const s = document.querySelector("#mpSheet289"); return s && !s.hidden; });
  const claimedState = await page.evaluate(() => ({
    pc: document.querySelector('[data-mp-opt289="packcrown"]').hasAttribute("disabled"),
    co: document.querySelector('[data-mp-opt289="crown"]').hasAttribute("disabled"),
  }));
  assert(claimedState.pc && claimedState.co, "C4: both Crown options are disabled for a claimed play");
  assert(await vis289("#mpSheetClaimed289") && (await txt289("#mpSheetClaimed289")).includes("already been claimed"), "C4: the claimed note shows");
  assert(await vis289("#mpSheetPackRow289") && !(await vis289("#mpSheetCrownRow289")) && (await txt289("#mpSheetGrand289")) === "$49.99", "C4: the pack stays orderable at $49.99");

  /* C5. the 409 race — the claim lands via API after the page loaded. */
  const race = await freshPlay289("Race Play", "race289@example.com");
  await page.evaluate((id) => { closeMpSheet289(); MP_PLAYS289.set(id, { id, title: "Race Play", athlete_label: "Test Kid", crownClaimed: false }); openMpSheet289(id); }, race);
  const apiClaim = await api289("POST", "/api/hype-frame/orders", { highlightId: race, guardianEmail: "api289@example.com", momentPack: true, crown1of1: true, cardsOnly: true });
  assert(apiClaim.status === 201, "C5: the API claim lands first (201)");
  await page.click('[data-mp-opt289="packcrown"]');
  await page.fill("#mpSheetGuardianEmail289", "race289@example.com");
  await page.click("#mpSheetSend289");
  await page.waitForFunction(() => document.querySelector("#mpSheetMsg289").textContent.includes("just claimed"));
  assert((await txt289("#mpSheetMsg289")).includes("you can still order the pack without it"), "C5: the 409 message matches the studio's");
  { const db = openDb289();
    const n = db.prepare("SELECT COUNT(*) AS n FROM hype_frame_orders WHERE highlight_id = ?").get(race).n;
    assert(n === 1, "C5: the refused submit created NO second order");
    db.close(); }
  assert(await page.evaluate(() => document.querySelector('[data-mp-opt289="packcrown"]').hasAttribute("disabled")), "C5: the Crown options stand down after the 409");
  assert(await vis289("#mpSheetClaimed289"), "C5: the claimed note shows after the 409");
  await page.click("#mpSheetSend289");
  await page.waitForFunction(() => { const t = document.querySelector("#mpSheetThanks289"); return t && !t.hidden && t.offsetParent !== null; });
  { const db = openDb289();
    const rows = db.prepare("SELECT moment_pack, crown_1of1, cards_only FROM hype_frame_orders WHERE highlight_id = ? ORDER BY id").all(race);
    assert(rows.length === 2 && rows[1].moment_pack === 1 && rows[1].crown_1of1 === 0 && rows[1].cards_only === 1, "C5: the resubmit orders the pack alone");
    db.close(); }

  /* C6. My Plays — still available → claimed ✓, the sheet door, pending excluded. */
  const mineEmail = "mine289@example.com";
  const minePlay = await freshPlay289("Mine Crown Play", mineEmail);
  await page.evaluate(() => { closeMpSheet289(); showPanel("mine"); });
  await page.fill("#mineEmail", mineEmail);
  await page.evaluate(() => document.querySelector("#mineFind").requestSubmit());
  await page.waitForFunction(() => document.querySelector("#mineFindResults").textContent.includes("Mine Crown Play"));
  const mineHtml1 = await page.evaluate(() => document.querySelector("#mineFindResults").innerHTML);
  assert(mineHtml1.includes("Crown Edition 1/1 — still available"), "C6: My Plays shows the Crown still available");
  assert(mineHtml1.includes(`openMpStudio316(${minePlay})`) && mineHtml1.includes("Get the Moment Pack"), "C6: My Plays carries the pack door for the play — →316: the door opens the studio, not the sheet");
  /* The eligibility gate, unit-checked on the renderer
     itself: the endpoint orders for an approved play or a
     link-live pending play (a fresh upload IS link-live —
     the private-link flow), and refuses anything else, so
     only the first two of these synthetic rows may carry a
     Moment Pack line. */
  const gate = await page.evaluate(() => {
    const base = { athlete_label: "Test Kid", sport: "baseball", created_at: "2026-12-01 00:00:00", crownClaimed: false };
    const html = guardianPlaysHtml121([
      { ...base, id: 990001, title: "Gate Approved", status: "approved" },
      { ...base, id: 990002, title: "Gate Pending Linklive", status: "pending", linkLive: true },
      { ...base, id: 990003, title: "Gate Pending Private", status: "pending", linkLive: false },
      { ...base, id: 990004, title: "Gate Hidden", status: "hidden" },
    ]);
    const rows = {}; let cur = null;
    for (const part of html.split('class="queue-item mine-play-row"')) { const m = part.match(/Gate [A-Za-z ]+/); if (m) rows[m[0]] = part; }
    return rows;
  });
  assert((gate["Gate Approved"] || "").includes("chip-crown289") && (gate["Gate Approved"] || "").includes("openMpStudio316(990001)"), "C6: an approved play carries the Crown line + pack door (→316: the studio door)");
  assert((gate["Gate Pending Linklive"] || "").includes("chip-crown289"), "C6: a link-live pending play is orderable too (the endpoint's rule)");
  assert(!("Gate Pending Private" in gate) || (!(gate["Gate Pending Private"] || "").includes("chip-crown289") && !(gate["Gate Pending Private"] || "").includes("openMpStudio316(")), "C6: a pending play whose link is NOT live gets NO Moment Pack line");
  assert(!("Gate Hidden" in gate) || (!(gate["Gate Hidden"] || "").includes("chip-crown289") && !(gate["Gate Hidden"] || "").includes("openMpStudio316(")), "C6: a not-approved play gets NO Moment Pack line");
  /* →316: the My Plays door opens the STUDIO with the play
     attached and the pack pre-picked (the sheet never
     opens); the guardian-email prefill was a sheet behavior
     and retired with the door — the studio collects the
     email at its own Review, covered by the studio suites. */
  await page.evaluate((id) => { const b = [...document.querySelectorAll("#mineFindResults button")].find((x) => (x.getAttribute("onclick") || "").includes(`openMpStudio316(${id})`)); b.click(); }, minePlay);
  await page.waitForFunction((id) => typeof hfState !== "undefined" && hfState.play && hfState.play.id === id && hfState.mpAdded287 && hfState.mpCardsOnly287, minePlay);
  assert(true, "C6: →316: the My Plays door opens the studio for that play, pack pre-picked");
  assert(await page.evaluate(() => { const s = document.querySelector("#mpSheet289"); return !s || s.hidden || getComputedStyle(s).display === "none"; }), "C6: →316: the sheet did NOT open from My Plays");
  await page.evaluate(() => { const b = document.querySelector("#hfBackBtn246"); if (b) b.click(); });
  const mineClaim = await api289("POST", "/api/hype-frame/orders", { highlightId: minePlay, guardianEmail: mineEmail, crown1of1: true, cardsOnly: true });
  assert(mineClaim.status === 201, "C6: the play's Crown is claimed (standalone, via API)");
  await page.evaluate(() => document.querySelector("#mineFind").requestSubmit());
  await page.waitForFunction(() => document.querySelector("#mineFindResults").textContent.includes("claimed ✓"));
  const mineHtml2 = await page.evaluate(() => document.querySelector("#mineFindResults").innerHTML);
  assert(mineHtml2.includes("Crown Edition 1/1 — claimed ✓") && mineHtml2.includes("Order another pack"), "C6: My Plays flips to claimed ✓ and the pack stays reorderable");

  /* C7. the Store — section position, prices, the door. */
  await page.evaluate(() => showStore());
  const store = await page.evaluate(() => {
    const sec = document.querySelector("#hsMpSection289");
    const hf = document.querySelector("#hsHfFeature");
    const teaser = document.querySelector("#hsTeaser");
    const shop = document.querySelector("#shop");
    return { exists: !!sec, afterHf: !!(hf.compareDocumentPosition(sec) & Node.DOCUMENT_POSITION_FOLLOWING),
      beforeTeaser: !!(sec.compareDocumentPosition(teaser) & Node.DOCUMENT_POSITION_FOLLOWING),
      /* The teaser stays the last CONTENT block: its only
         following sibling is the quick-view overlay dialog. */
      lastIsTeaser: !!teaser && (!teaser.nextElementSibling || teaser.nextElementSibling.id === "quickView"),
      text: sec ? sec.textContent : "", cta: sec ? (sec.querySelector("button").getAttribute("onclick") || "") : "" };
  });
  assert(store.exists && store.afterHf && store.beforeTeaser, "C7: the Moment Pack section sits under Hype Frame and above the teaser");
  assert(store.lastIsTeaser, "C7: the Drop 002 teaser is still the Store's last section");
  assert(store.text.includes("$49.99") && store.text.includes("$99.99") && store.text.includes("$64.99"), "C7: the section shows the three prices");
  assert(store.text.includes("Four cards of one play") && store.text.includes("Pick your play") && store.cta.includes("mpStorePick289"), "C7: the copy + the pack door are in place");
  /* →316: the Store door opens the STUDIO in browse mode
     with the pack pre-picked (Emil's amendment) — the
     pick-a-play detour through My Plays / the board is
     gone; the play is picked at the studio's Review gate. */
  await page.evaluate(() => mpStorePick289());
  await page.waitForFunction(() => typeof hfState !== "undefined" && hfState.browse281 === true && hfState.mpAdded287 && hfState.mpCardsOnly287);
  assert(true, "C7: →316: the Store door opens the studio in browse mode, pack pre-picked");
  const page2 = await browser.newPage();
  await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page2.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await page2.waitForFunction(() => typeof mpStorePick289 === "function");
  await page2.evaluate(() => { showStore(); mpStorePick289(); });
  await page2.waitForFunction(() => typeof hfState !== "undefined" && hfState.browse281 === true && hfState.mpAdded287);
  assert(true, "C7: →316: on a fresh visit the door opens the studio the same way");
  await page2.close();

  console.log(`test-r289: ${ok} ok, ${failed} failed`);
} catch (e) {
  failed++;
  console.log("  ✗ EXCEPTION:", e && e.message ? e.message : e);
  console.log(serverLog.slice(-1500));
  console.log(`test-r289: ${ok} ok, ${failed} failed (aborted)`);
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
}
process.exit(failed ? 1 : 0);

// Round 246 (2026-11-27, Emil — phone review of the R244/R245
// studio, 22:29–22:48): seven fixes.
//   (a) RECOMMENDED FRAME — play 71's ★ + default landed on
//       0:11/0:12 (empty fence frames) again. Play 71's
//       poster_time is NULL (only 3 of 14 plays carry one), so
//       the R244 anchor never fired; the scorer fallback's RAW
//       frame-diff motion term crowned the camera pan (a pan
//       maximizes frame diffs; a chain-link fence maximizes
//       sharpness). The poster itself shows the ~11.5s wide
//       dugout view, so poster-matching would reproduce the
//       bug. The scorer now scores LOCAL motion (pair energy ×
//       (1 − maskFrac)) and pan-gates frames whose adjacent
//       pairs move wholesale (maskFrac ≥ 0.35).
//   (b) FENCE AUTO PATH — the client's edit timeout equaled
//       the server's upstream abort (120s = 120s, no transit
//       budget), and any failure stood auto mode down for the
//       whole session. Now: a ~90s whole-run budget (the edit
//       gets what remains), failure reasons recorded on the
//       note's dataset.fenceFail246 + console, failures cached
//       per frame (no session stand-down), one plain fallback
//       line, and a retry that genuinely re-runs.
//   (c) TOP SPACING — scroll-margin-top 63px on the panel, the
//       back row's margins cut (16px → 4px top / 0 bottom), the
//       studio card's top margin 34px → 14px (scoped).
//   (d) ARTWORK SECTION DELETED — explainer, OpenAI disclosure,
//       crop control, maker panel, Use-avatar/Use-photo. The
//       avatar lifecycle lives in the preview card (progress /
//       ready / failure+retry / NEW "Make it again"); the
//       Frame pill stands an applied avatar down (the deleted
//       "Use my photo"'s job); Design label is its own section.
//   (e) MANUAL FENCE SECTION DELETED — the auto flow is the
//       only fence surface; payload never carried fence fields.
//   (f) BACK NAVIGATION — the studio's Back button returns to
//       the view the studio was opened FROM (home / watch /
//       feed / detail), restoring view + scroll; it no longer
//       rides the generic panel handler to the Watch board.
//       →253 SUPERSEDED (2026-11-28, Emil): Back now goes to
//       the BOARD from every entry — from a feed video it
//       "takes back to the video bs the board". §E below
//       asserts the board landing for all four origins, and
//       the origin capture is deleted (see §A).
//   (g) FEED FRAME ENTRY — the playing video's rail gains a
//       📸 Frame item (non-sample plays) opening the studio
//       for that play; →253: Back goes to the board, not back
//       to the feed (§E4).
// Layers: A. statics (pins, deletions, payload, copy). B. VM
// scorer units (the real hfScoreStills205 on synthetic
// pan-vs-subject frames; the real play-71 strip when the
// diagnosis scratch is present). C. REAL-CLICK browser layer
// on production-shaped fixture data (the 2026-11-27 nightly
// backup): (a) star+default, (c) spacing, (d) DOM surface.
// D. REAL-CLICK fence + avatar against the real server with
// latency/shape-realistic upstream stubs (HF_AVATAR_BASE_URL
// + AI_VISION_BASE_URL seams; no real OpenAI/Anthropic calls):
// cleaned frame lands in the garment preview; stubbed failure
// → bounded plain fallback + diagnostics + working retry;
// avatar auto-start, "Make it again", Frame-pill stand-down.
// E. REAL-CLICK back navigation (home / watch / detail) and
// the feed Frame entry + back-to-feed.
// Pins: app.js v241 / styles v230. server.js UNCHANGED.
// Run: node test-r246.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import http from "node:http";
import { spawn } from "node:child_process";

const ROOT = "/home/hatch/workspace/projects/highlighthype-hosting";
const PUB = path.join(ROOT, "public");
const BACKUP = "/home/hatch/workspace/projects/highlighthype-backups/nightly/2026-11-27";
let failures = 0, oks = 0;
function assert(cond, msg) { if (cond) { oks++; console.log("ok -", msg); } else { failures++; console.error("FAIL -", msg); } }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const html = fs.readFileSync(path.join(PUB, "index.html"), "utf8");
const app = fs.readFileSync(path.join(PUB, "app.js"), "utf8");
const css = fs.readFileSync(path.join(PUB, "styles.css"), "utf8");

// ---------- A. statics ----------
assert(html.includes('src="app.js?v=324"'), "A: app.js pin v241 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
assert(html.includes('href="styles.css?v=324"'), "A: styles pin v230 — →247: styles now v230 (Round 247) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271)");
for (const gone of ["hfRowArtwork215", "hfArtworkPanel215", "hfAvatarPanel206", "hfAvatarMake206", "hfAvatarUse206", "hfAvatarPhoto206", "hfAvatarCropStage221", "hfAvatarImg206", "hfFence222", "hfFenceBtn222", "hfFenceUse222", "hfFenceKeep222", "hfFenceImg222", "hfRowArtworkState215", "hfAvatarStatus206", "hfAvatarResult206", "hfFenceStatus222", "hfFenceResult222", "hfRowDesignState246"]) {
  assert(!html.includes('id="' + gone + '"'), `A: index.html no longer carries #${gone} (d/e)`);
  assert(!app.includes('$("#' + gone + '")'), `A: app.js no longer queries #${gone} (d/e)`);
}
for (const here of ["hfBackBtn246", "hfLabel218"]) {
  assert(html.includes('id="' + here + '"'), `A: index.html carries #${here}`);
}
for (const gone260 of ["hfRowDesign246", "hfDesignPanel246"]) {
  assert(!html.includes('id="' + gone260 + '"'), `A: index.html no longer carries #${gone260} — →260 REMOVED-BY-SPEC: the Design row/panel are gone; the design label is a step-2 field in the mockup pane`);
}
for (const gone258 of ["hfAvatarAgain246", "hfAvatarCard244", "hfFenceAutoNote229", "hfFenceAutoRetry244"]) {
  assert(!html.includes('id="' + gone258 + '"'), `A: index.html carries #${gone258} — →258 REMOVED-BY-SPEC (Studio v3): out of the customer studio markup (the app.js machinery stays, backstage)`);
}
assert(!html.includes("OpenAI"), "A: index.html never names OpenAI (d/e — no generation mechanics in customer copy)");
assert(!app.includes("how the image is being generated") && !app.includes("sent to OpenAI"), "A: app.js carries no generation-mechanics copy");
const backBtnTag = (html.match(/<button[^>]*id="hfBackBtn246"[^>]*>/) || [""])[0];
assert(backBtnTag && !backBtnTag.includes("data-panel-btn"), "A: the studio Back button does NOT ride the generic panel handler (f)");
assert(app.includes("window.hfBack246") && !app.includes("function hfCaptureOrigin246()"), "A: hfBack246 exists (f) — →253: the origin capture is GONE; hfBack246 lands on the board from every entry");
assert(app.includes("window.feedFrame246") && app.includes("feed189-frame246"), "A: the feed Frame entry exists (g)");
assert(app.includes('"We couldn\'t clean this frame — try another frame."') || app.includes("We couldn't clean this frame — try another frame."), "A: the ONE plain fence fallback line is the failure copy (b/e)");
assert(!app.includes("or use the manual fence step below") && !app.includes("the manual fence step is below"), "A: no copy points at the deleted manual fence step (e)");
for (const goneFn of ["function hfMakeFence222", "function hfUseFence222", "function hfKeepFence222", "function hfFenceNote222", "function hfSyncAvatarCrop221", "function hfAvatarCropTap221", "function hfAvatarCropSrc221"]) {
  assert(!app.includes(goneFn), `A: ${goneFn} is deleted (d/e)`);
}
assert(app.includes("avatarGenerated: hfState.avatarApplied206 === true") && app.includes("imageStyle: hfState.imageStyle") && app.includes("designLabel: hfDesignLabel218()"), "A: the order payload carries the avatar choice exactly as before (d)");
assert(app.includes("PAN246 = 0.35") && app.includes("(1 - p.maskFrac)"), "A: the scorer scores local motion and pan-gates (a)");
const modeBody = (app.match(/function hfFenceAutoMode229\(\) \{[^}]*\}/) || [""])[0];
assert(modeBody.includes("fenceAuto229 === true") && !modeBody.includes("fenceAutoFailed229"), "A: a failed fence attempt no longer stands auto mode down for the session (b)");
assert(app.includes("BUDGET246 = 90000") && app.includes("dataset.fenceFail246"), "A: the fence run is budgeted (~90s) and records failure diagnostics (b)");
assert(css.includes("#hypeframe{scroll-margin-top:63px}") && css.includes("#hfStudio{margin-top:14px}") && css.includes(".hf-backrow246{margin:4px 0 0}"), "A: the Round 246 spacing rules are in styles.css (c)");
assert(css.includes(".feed189-frame246{"), "A: the feed Frame button is styled (g)");
const rowsBody = (app.match(/const HF_ROWS215 = \{[^}]*\}/) || [""])[0];
assert(rowsBody.includes("design:") && !rowsBody.includes("artwork:"), "A: the section rows name a Design row, not Artwork (d)");

// ---------- B. scorer units (the real hfScoreStills205) ----------
{
  const fnStart = app.indexOf("function hfScoreStills205");
  const fnEnd = app.indexOf("\n}\n", fnStart) + 3;
  assert(fnStart > 0 && fnEnd > fnStart, "B: hfScoreStills205 located in app.js");
  const ctx = { Math, Float32Array, console };
  vm.createContext(ctx);
  vm.runInContext(app.slice(fnStart, fnEnd), ctx);
  const W = 48, H = 85, N = W * H;
  const checker = (shift) => { const a = new Float32Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = ((x + shift + y) % 2) * 200 + 20; return a; };
  const f0 = checker(0);
  const withBlock = (bx) => { const a = f0.slice(); for (let y = 38; y < 48; y++) for (let x = bx; x < bx + 10; x++) a[y * W + x] = 255; return a; };
  // f0 is a fade-in frame (mean < 10 — excluded, and its pair
  // is excluded with it, mirroring the classic black 0:00).
  // A subject appears at f1 and keeps moving across f2–f3
  // (local changes only); f4/f5 are wholesale checker shifts —
  // the camera-pan signature (every pixel flips; maskFrac ~1).
  // The R244 scorer crowned the pan on sharpness; the winner
  // must come from the subject run — deterministically f2
  // (the first frame whose INCOMING pair carries the subject's
  // motion, with the best-centred mask of the tied pair).
  const fade = new Float32Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) fade[y * W + x] = ((x + y) % 2) * 8 + 2;
  const frames = [fade, withBlock(15), withBlock(19), withBlock(23), checker(1), checker(0)].map((lum) => ({ lum, w: W, h: H }));
  const rec = ctx.hfScoreStills205(frames);
  assert(rec === 2, `B: the scorer crowns the subject's motion frame (rec=${rec}), never a camera-pan frame`);
  const stripPath = "/tmp/r246/strip71.json";
  if (fs.existsSync(stripPath)) {
    const strip = JSON.parse(fs.readFileSync(stripPath, "utf8"));
    const real = ctx.hfScoreStills205(strip.map((lum) => ({ lum: Float32Array.from(lum), w: W, h: H })));
    assert(real >= 1 && real <= 3, `B: on the REAL play-71 strip the scorer crowns the at-bat (rec=${real} ∈ 1..3)`);
  } else {
    console.log("note - B: /tmp/r246/strip71.json absent; the real-strip unit is skipped (the browser layer §C covers the real data)");
  }
}

// ---------- shared fixture + browser rig ----------
const { DatabaseSync } = await import("node:sqlite");
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "rig: the headless Chromium shell is available");
const FIXTURE_IDS = [71, 75, 51, 50, 66, 77];
function buildFixture(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  const src = new DatabaseSync(path.join(BACKUP, "highlighthype.db"), { readOnly: true });
  const rows = {};
  for (const id of FIXTURE_IDS) {
    rows[id] = src.prepare("SELECT * FROM highlights WHERE id=?").get(id);
    if (!rows[id]) throw new Error("backup missing play " + id);
    for (const f of [rows[id].media_url, rows[id].poster_url, rows[id].stream_url]) {
      if (!f) continue;
      const name = path.basename(String(f).split("?")[0]);
      const from = path.join(BACKUP, "uploads", name);
      if (fs.existsSync(from)) fs.copyFileSync(from, path.join(dir, "uploads", name));
    }
  }
  const entries = FIXTURE_IDS.flatMap((id) => src.prepare("SELECT * FROM contest_entries WHERE highlight_id=?").all(id));
  const votes = FIXTURE_IDS.flatMap((id) => src.prepare("SELECT * FROM votes WHERE highlight_id=?").all(id));
  src.close();
  const livePoster = "/tmp/r246/poster-71.jpg";
  if (fs.existsSync(livePoster)) fs.copyFileSync(livePoster, path.join(dir, "uploads", "poster-71.jpg"));
  return { rows, entries, votes };
}
function seedFixtureDb(dir, fx) {
  const db = new DatabaseSync(path.join(dir, "highlighthype.db"));
  const cols = Object.keys(fx.rows[FIXTURE_IDS[0]]);
  const ins = db.prepare(`INSERT INTO highlights (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`);
  for (const id of FIXTURE_IDS) { const r = fx.rows[id]; ins.run(...cols.map((c) => r[c])); }
  if (fx.entries.length) {
    const eCols = Object.keys(fx.entries[0]);
    const eIns = db.prepare(`INSERT INTO contest_entries (${eCols.join(",")}) VALUES (${eCols.map(() => "?").join(",")})`);
    for (const e of fx.entries) eIns.run(...eCols.map((c) => e[c]));
  }
  if (fx.votes.length) {
    const vCols = Object.keys(fx.votes[0]);
    const vIns = db.prepare(`INSERT INTO votes (${vCols.join(",")}) VALUES (${vCols.map(() => "?").join(",")})`);
    for (const v of fx.votes) vIns.run(...vCols.map((c) => v[c]));
  }
  db.close();
}
const KILL_SWITCHES = { HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
async function bootServer(port, dir, extraEnv) {
  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OPENAI_API_KEY: "", AI_VISION_API_KEY: "", ...KILL_SWITCHES, ...(extraEnv || {}) },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on port " + port);
}
async function bootSeeded(port, dir, extraEnv) {
  const fx = buildFixture(dir);
  let child = await bootServer(port, dir, extraEnv);
  child.kill("SIGKILL");
  await wait(400);
  seedFixtureDb(dir, fx);
  child = await bootServer(port, dir, extraEnv);
  return { child, fx };
}
async function newPage(browser, port) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  });
  page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 200)));
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load", timeout: 60000 });
  await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
  return page;
}
const settleScroll = async (page) => {
  let last = -1, stable = 0;
  for (let i = 0; i < 34 && stable < 3; i++) {
    const y = await page.evaluate(() => window.scrollY);
    if (Math.abs(y - last) <= 0.5) stable++; else stable = 0;
    last = y;
    await page.waitForTimeout(120);
  }
};
const waitFor = async (page, fn, timeoutMs, label) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const v = await page.evaluate(fn);
    if (v) return v;
    await page.waitForTimeout(400);
  }
  throw new Error("FAIL: timed out waiting for " + label);
};

// ---------- C. real-click: (a) star+default, (c) spacing, (d) DOM ----------
{
  const PORT = 4346;
  const dir = fs.mkdtempSync("/tmp/hh-r246-main-");
  const { child, fx } = await bootSeeded(PORT, dir);
  assert(fx.rows[71] && fx.rows[71].poster_time == null, "C: the fixture's play 71 carries poster_time NULL, exactly like production (the anchor cannot fire — the scorer must decide)");
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    const page = await newPage(browser, PORT);
    await page.waitForSelector(".hm252-endcard", { timeout: 30000 });
    /* →263 (removed-by-spec, Emil 2026-11-29): the #seeAllRow strip is deleted; the board is reached through the surviving door — the More Highlights rail's "See all plays" end card (homeMoreAll252 lands on the same All view). */
    await page.locator(".hm252-endcard").click();
    await page.waitForSelector('button.tile-hf-btn[onclick*="openHypeFrame(71)"]', { state: "visible", timeout: 30000 });
    await page.locator('button.tile-hf-btn[onclick*="openHypeFrame(71)"]').first().click();
    // →258 (Studio v3): entry composes the SAMPLE preview — no
    // strip builds, no frame is picked or starred. (Was C(a):
    // the strip's starred at-bat default — REMOVED-BY-SPEC.)
    await waitFor(page, () => (typeof hfState !== "undefined" && hfState.frozen === true && !!hfState.printDataUrl) ? true : null, 90000, "the sample preview to compose on play 71");
    const entryState = await page.evaluate(() => ({ frameTime205: hfState.frameTime205, strip: !!document.querySelector("#hfStrip"), selected: !!document.querySelector("#hfSelected205") }));
    assert(entryState.frameTime205 == null && !entryState.strip && !entryState.selected, "C(a): →258: no frame pick, no strip, no selection label in the configurator — the sample preview stands instead");

    // (c) spacing — card gap raw (structural), header gap at the
    // margin-honored rest (a controlled scrollIntoView, the same
    // call the studio entry makes; the headless boot's raw entry
    // rest under-slides by a 14px collapsing boot element — see
    // R246-NOTES (c)).
    const gaps1 = await page.evaluate(() => {
      const back = document.querySelector("#hfBackBtn246");
      const card = document.querySelector("#hfStudio");
      return { backToCard: Math.round(card.getBoundingClientRect().top - back.getBoundingClientRect().bottom) };
    });
    assert(gaps1.backToCard >= 12 && gaps1.backToCard <= 16, `C(c): back→card gap is ${gaps1.backToCard}px (target 12–16)`);
    await page.evaluate(() => document.querySelector("#hypeframe").scrollIntoView());
    await settleScroll(page);
    const gaps2 = await page.evaluate(() => {
      const hdr = document.querySelector("header");
      const back = document.querySelector("#hfBackBtn246");
      return { headerToBack: Math.round(back.getBoundingClientRect().top - hdr.getBoundingClientRect().bottom) };
    });
    // →258 measurement note: the header→back rest gap now
    // measures 0 in this rig. The header, back row, panel and
    // their CSS are byte-identical to R257 — what changed is
    // the entry: the configurator settles immediately (no
    // seconds of strip/poster layout work after the entry
    // scroll for scroll-anchoring to drift on), so the panel
    // rests with the back button FLUSH under the sticky
    // header — fully visible, never covered. The invariant
    // this guard exists for is "never covered, never adrift":
    assert(gaps2.headerToBack >= 0 && gaps2.headerToBack <= 14, `C(c): header→back gap is ${gaps2.headerToBack}px at the panel's rest (never covered by the sticky header, never adrift — →258: flush rest, see note)`);

    // (d) the deleted surfaces are gone from the live DOM; the
    // kept controls are present.
    const dom = await page.evaluate(() => ({
      artwork: !!document.querySelector("#hfRowArtwork215, #hfArtworkPanel215, #hfAvatarPanel206, #hfFence222"),
      design: !!document.querySelector("#hfLabel218"),
      again: !!document.querySelector("#hfAvatarAgain246"), // →258: must now be false (asserted below)
      back: !!document.querySelector("#hfBackBtn246"),
      studioText: (document.querySelector("#hypeframe") || {}).textContent || "",
    }));
    assert(!dom.artwork, "C(d/e): no Artwork section, avatar maker panel, or manual fence section in the live studio DOM");
    assert(dom.design && !dom.again && dom.back, "C(d/f): the Design label control and the Back button are present — →258 REMOVED-BY-SPEC: the card's Make-it-again is GONE (no avatar lifecycle in the studio) — →260: the Design panel is gone; the label itself stands as a step-2 field (#hfLabel218)");
    assert(!dom.studioText.includes("OpenAI"), "C(d): the rendered studio never names OpenAI");

    // ---------- E. back navigation + the feed entry ----------
    // E1 homepage origin: the site menu's 📸 Hype Frame (the
    // global entry, offered on the homepage) → the play picker
    // → the studio; →253: Back lands on the BOARD (All Hypes)
    // like every other entry — the R246 origin return sent it
    // back to this month view.
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await page.waitForSelector("#menuBtn", { state: "visible", timeout: 30000 });
    await page.locator("#menuBtn").click();
    await page.waitForSelector("#menuHf125", { state: "visible", timeout: 15000 });
    await page.locator("#menuHf125").click();
    await page.waitForSelector('.hf-choice-btn[onclick*="hfChoicePosted"]', { state: "visible", timeout: 15000 });
    await page.locator('.hf-choice-btn[onclick*="hfChoicePosted"]').click();
    await page.waitForSelector('.hf-picker-row[onclick*="hfPickerPick202(71)"]', { state: "visible", timeout: 15000 });
    await page.locator('.hf-picker-row[onclick*="hfPickerPick202(71)"]').click();
    await page.waitForSelector("#hfBackBtn246", { state: "visible", timeout: 30000 });
    await page.locator("#hfBackBtn246").click();
    await page.waitForTimeout(900);
    const homeBack = await page.evaluate(() => ({
      playsActive: document.querySelector('[data-panel="plays"]').classList.contains("active"),
      viewMonth: !document.querySelector("#viewMonth").hidden,
      viewAll: !document.querySelector("#viewAll").hidden,
      studioActive: document.querySelector('[data-panel="hypeframe"]').classList.contains("active"),
    }));
    assert(homeBack.playsActive && !homeBack.viewMonth && homeBack.viewAll && !homeBack.studioActive, "E(f)→253: Back from a homepage (menu) entry lands on the BOARD (All Hypes) — the R246 return to the homepage month view is superseded");

    // E2 watch origin: Back lands on the Watch board — →253:
    // at the board itself (the #plays scroll-into-view), not
    // at the R246 origin scroll (the deep tile's chip set it).
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await page.waitForSelector(".hm252-endcard", { timeout: 30000 });
    /* →263 (removed-by-spec, Emil 2026-11-29): the #seeAllRow strip is deleted; the board is reached through the surviving door — the More Highlights rail's "See all plays" end card (homeMoreAll252 lands on the same All view). */
    await page.locator(".hm252-endcard").click();
    await page.waitForSelector('#viewAll button.tile-hf-btn[onclick*="openHypeFrame(77)"]', { state: "visible", timeout: 30000 });
    await page.evaluate(() => { const b = document.querySelector('#viewAll button.tile-hf-btn[onclick*="openHypeFrame(77)"]'); const r = b.getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.top - 300); });
    await settleScroll(page);
    const watchY = await page.evaluate(() => Math.round(window.scrollY));
    await page.locator('#viewAll button.tile-hf-btn[onclick*="openHypeFrame(77)"]').first().click();
    await page.waitForSelector("#hfBackBtn246", { state: "visible", timeout: 30000 });
    await page.locator("#hfBackBtn246").click();
    await settleScroll(page);
    await page.waitForTimeout(400);
    const watchBack = await page.evaluate(() => ({ viewAll: !document.querySelector("#viewAll").hidden, viewMonth: !document.querySelector("#viewMonth").hidden, y: Math.round(window.scrollY), playsTop: Math.round(document.getElementById("plays").getBoundingClientRect().top) }));
    assert(watchBack.viewAll && !watchBack.viewMonth, "E(f): Back from a Watch-board entry returns to the Watch board");
    assert(Math.abs(watchBack.playsTop) <= 160, `E(f)→253: …and lands AT the board (the #plays panel scrolled into view, top ${watchBack.playsTop}px) — the R246 origin-scroll restore (${watchY}) no longer applies`);

    // E3 detail origin: →253: the detail does NOT reopen —
    // Back lands on the board. (The
    // overlay is opened through its own entry — with the
    // fixture's plays it renders only inside other surfaces —
    // so it is opened directly here; the studio entry and the
    // Back under test are real clicks, and the origin capture
    // happens inside openHypeFrame either way.)
    await page.evaluate(() => window.openPlayDetail(71));
    await page.waitForSelector("#playDetail:not([hidden])", { timeout: 15000 });
    await page.locator('#playDetailBody button[onclick*="openHypeFrame(71)"]').first().click();
    await page.waitForSelector("#hfBackBtn246", { state: "visible", timeout: 30000 });
    await page.locator("#hfBackBtn246").click();
    await page.waitForTimeout(900);
    const detailBack = await page.evaluate(() => ({ detail: !document.querySelector("#playDetail").hidden, viewAll: !document.querySelector("#viewAll").hidden }));
    assert(!detailBack.detail && detailBack.viewAll, "E(f)→253: Back from a detail entry lands on the board — the play detail does NOT reopen");

    // E4 (g) the feed: a per-play Frame entry, studio for that
    // play; →253: Back lands on the board — the feed does NOT
    // come back (Emil's exact complaint). A Watch tile's tap
    // area opens the feed on that play.
    await page.evaluate(() => window.closePlayDetail && window.closePlayDetail());
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await page.waitForSelector(".hm252-endcard", { timeout: 30000 });
    /* →263 (removed-by-spec, Emil 2026-11-29): the #seeAllRow strip is deleted; the board is reached through the surviving door — the More Highlights rail's "See all plays" end card (homeMoreAll252 lands on the same All view). */
    await page.locator(".hm252-endcard").click();
    await page.waitForSelector('.tile-tap[onclick*="openPlay189(71, this)"]', { state: "visible", timeout: 30000 });
    await page.locator('.tile-tap[onclick*="openPlay189(71, this)"]').first().click();
    const feedState = await waitFor(page, () => {
      const f = document.querySelector("#feed189");
      // →258 harness note: also wait for the slide id itself —
      // feed189.open flips a tick before ids[] populates, and
      // capturing an undefined id here made the slide selector
      // downstream time out (observed 2026-11-28).
      return (f && !f.hidden && typeof feed189 !== "undefined" && feed189.open && typeof feed189.ids[feed189.index] === "number") ? { id: feed189.ids[feed189.index], index: feed189.index } : null;
    }, 30000, "the video feed to open");
    const frameBtns = await page.locator(".feed189-frame246:visible").count();
    assert(frameBtns >= 1, "E(g): the playing video's rail carries a 📸 Frame entry");
    await page.locator(`.feed189-slide[data-feed-slide="${feedState.id}"] .feed189-frame246`).click();
    const studioPlay = await waitFor(page, () => (typeof hfState !== "undefined" && hfState.play ? { id: hfState.play.id } : null), 30000, "the studio to open from the feed");
    assert(studioPlay.id === feedState.id, `E(g): the studio opens FOR the feed's play (${feedState.id})`);
    await page.locator("#hfBackBtn246").click();
    await page.waitForTimeout(1200);
    const feedBack = await page.evaluate(() => {
      const f = document.querySelector("#feed189");
      return { feedOpen: typeof feed189 !== "undefined" && feed189.open, feedHidden: !f || f.hidden, viewAll: !document.querySelector("#viewAll").hidden, studioActive: document.querySelector('[data-panel="hypeframe"]').classList.contains("active") };
    });
    assert(!feedBack.feedOpen && feedBack.feedHidden && feedBack.viewAll && !feedBack.studioActive, "E(g/f)→253: Back from the feed lands on the BOARD — the feed does NOT come back (Emil: 'takes back to the video bs the board')");
  } finally {
    await browser.close();
    child.kill("SIGKILL");
  }
}

// ---------- D. →258 (Studio v3): the customer studio runs NO
// fence clean and NO avatar generation ----------
// Was: real-click fence + avatar lifecycle against stubbed
// upstreams (D1 auto-clean lands, D2 avatar lifecycle in the
// card, D3 failure fallback + retry) — the ENTIRE in-studio
// lifecycle is REMOVED-BY-SPEC (Emil 2026-11-28 19:15/19:17):
// the studio is a configurator over a static sample; the
// generation machinery is backstage (Scope B admin). This
// section now proves the negative in a real browser: entries
// on two plays compose the sample preview, none of the
// removed surfaces exist in the DOM, and the stubbed
// upstreams receive ZERO calls.
{
  const PORT = 4347, STUB = 4348;
  const dir = fs.mkdtempSync("/tmp/hh-r246-stub-");
  const stubCounts = { detect: 0, edits: 0 };
  const PNG1 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const stub = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      if (req.url.startsWith("/v1/messages")) { stubCounts.detect++; res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ content: [{ type: "text", text: "{\"fence\": true}" }] })); }
      else if (req.url.startsWith("/v1/images/edits")) { stubCounts.edits++; res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ data: [{ b64_json: PNG1 }] })); }
      else { res.writeHead(404); res.end("{}"); }
    });
  });
  await new Promise((r) => stub.listen(STUB, "127.0.0.1", r));
  const { child } = await bootSeeded(PORT, dir, {
    OPENAI_API_KEY: "test", ANTHROPIC_API_KEY: "test",
    HF_AVATAR_BASE_URL: `http://127.0.0.1:${STUB}`, AI_VISION_BASE_URL: `http://127.0.0.1:${STUB}`,
  });
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    const page = await newPage(browser, PORT);
    for (const playId of [71, 75]) {
      if (playId === 75) {
        await page.locator("#hfBackBtn246").click();
        await page.waitForTimeout(800);
      }
      // First entry comes from the homepage (See all reveals
      // the board); re-entry after Back is already ON the
      // board, where the see-all link stands down.
      /* →263 (removed-by-spec, Emil 2026-11-29): the #seeAllRow strip is deleted; the board is reached through the surviving door — the More Highlights rail's "See all plays" end card (homeMoreAll252 lands on the same All view). */
      const seeAll = page.locator(".hm252-endcard");
      if (await seeAll.isVisible().catch(() => false)) await seeAll.click();
      await page.waitForSelector(`button.tile-hf-btn[onclick*="openHypeFrame(${playId})"]`, { state: "visible", timeout: 30000 });
      await page.locator(`button.tile-hf-btn[onclick*="openHypeFrame(${playId})"]`).first().click();
      await waitFor(page, () => (typeof hfState !== "undefined" && hfState.frozen === true && !!hfState.printDataUrl) ? true : null, 60000, `the sample preview to compose on play ${playId}`);
      const dom = await page.evaluate(() => ({
        fence: !!document.querySelector("#hfFenceAuto229"),
        avatarCard: !!document.querySelector("#hfAvatarCard244"),
        pills: !!document.querySelector("#hfImageStyles"),
        strip: !!document.querySelector("#hfStrip"),
        video: !!document.querySelector("#hfVideo"),
      }));
      assert(!dom.fence && !dom.avatarCard && !dom.pills && !dom.strip && !dom.video, `D: →258: play ${playId}'s studio DOM carries none of the removed surfaces (fence block / avatar card / pills / strip / video)`);
    }
    await page.waitForTimeout(1500); // any stray async call would land
    assert(stubCounts.detect === 0 && stubCounts.edits === 0, `D: →258: ZERO upstream calls from the customer studio across both entries (detect ${stubCounts.detect}, edits ${stubCounts.edits}) — generation is backstage now`);
  } finally {
    await browser.close();
    child.kill("SIGKILL");
    stub.close();
  }
}

console.log(`\n${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

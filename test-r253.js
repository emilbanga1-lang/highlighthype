// Round 253 test: two navigation fixes Emil reported on his
// iPhone on 2026-11-28 (~13:53 EST), back to back:
//
// FIX 1 — THE HH LOGO GOES HOME. "In the top level corner
// the HH is not going back to the home page." Emil's
// screenshot is the full-screen Watch feed: the HH mark at
// its top-left is Round 191's slimmed crest, a bare <img>
// with NO handler at all. The header and footer logos
// already ride goHome (bound since Round 132), but the feed
// overlay (position:fixed, z-index 80) covers them — in the
// feed, the crest is the only HH mark a viewer can tap, and
// it did nothing. The audit of every HH logo instance:
//   - header .brand → goHome ✓ (already)
//   - footer .brand → goHome ✓ (already)
//   - feed crest .feed191-crest → FIXED: rides in a real
//     button (.feed253-home) wired to feedHome253, which
//     closes the feed and runs the same goHome reset.
//   - Thank You lockup .hf-thanks-lockup250 → FIXED: rides
//     in a home button (.hf-thanks-home253) wired to goHome.
//   - .board-crest + the garment crests are aria-hidden
//     decorative watermarks / print art (alt="") — not logo
//     instances; left alone.
// goHome itself gains the matching guard: if the feed
// overlay is up, a logo tap closes it too, so "home" lands
// on the homepage from every view.
//
// FIX 2 — STUDIO "BACK TO BOARD" GOES TO THE BOARD. "When
// in a video click hype frame then click back To board
// takes back to the video bs the board." Round 246 made the
// studio's Back button return to the entry point (feed /
// detail / homepage / board, with scroll); Emil's rule now
// supersedes it: the button is LABELED "Back to board", so
// it lands on the board — the plays panel's All Hypes view,
// scrolled to the board — from EVERY entry point, exactly
// the Round 252 "See all plays" end card's landing. The
// R246 origin capture (hfCaptureOrigin246 / hfOrigin246) is
// deleted with the behavior. hfBack246 keeps its name: both
// exits ride it — the studio's Back button and the Thank
// You screen's "← Back to the board", whose label has
// always promised the board; layer D + test-r250's C6
// verify that button leaves the studio through this exit.
//
// Pins: app.js v247 / styles v236. server.js UNCHANGED.
// Run: node test-r253.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { spawn } from "node:child_process";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
let ok = 0, failed = 0;
function assert(cond, msg) {
  if (cond) { ok++; console.log("ok -", msg); }
  else { failed++; console.log("FAIL:", msg); }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const home = fs.readFileSync(path.join(ROOT, "public/index.html"), "utf8");
const appJs = fs.readFileSync(path.join(ROOT, "public/app.js"), "utf8");
const css = fs.readFileSync(path.join(ROOT, "public/styles.css"), "utf8");
const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");

// ---- A. pins + markers ----
assert(home.includes('href="styles.css?v=305"') && home.includes('src="app.js?v=305"'), "A: asset pins — app.js v247 / styles v236 (Round 253) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
assert(css.includes("Round 253") && appJs.includes("Round 253"), "A: the Round 253 markers ship in app.js + styles.css");
assert(!serverJs.includes("Round 253"), "A: server.js carries no Round 253 code — both fixes are client-only");

// ---- B. statics: the logo audit + the board landing ----
assert(home.includes('class="feed253-home"') && home.includes('onclick="feedHome253()"'), "B: the feed crest rides in a real home button wired to feedHome253 (FIX 1 — it was a bare <img>)");
assert(home.includes('<img class="feed191-crest" src="/crest-watermark.png?v=174"'), "B: the crest art itself is unchanged (Round 191's slim mark, same pin)");
assert(appJs.includes("function feedHome253()") && appJs.includes("window.feedHome253 = feedHome253"), "B: feedHome253 exists and is window-exposed for the inline handler");
const fhFn = appJs.slice(appJs.indexOf("function feedHome253()"), appJs.indexOf("\n}\n", appJs.indexOf("function feedHome253()")) + 3);
assert(fhFn.includes("closeFeed189") && fhFn.includes("goHome()"), "B: feedHome253 closes the feed, then runs the shared goHome reset");
const ghFn = appJs.slice(appJs.indexOf("function goHome()"), appJs.indexOf('$$("[data-store-link]")'));
assert(ghFn.includes("Round 253") && ghFn.includes("feed189.open") && ghFn.includes("closeFeed189"), "B: goHome closes the feed overlay when it is up — a logo tap lands on the homepage from every view");
assert(appJs.includes('$$(".brand").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); goHome(); }));'), "B: the header + footer .brand logos still ride goHome (the audit's already-working instances)");
assert(home.includes('class="hf-thanks-home253"') && home.includes('onclick="goHome()"'), "B: the Thank You lockup rides in a home button wired to goHome (the audit's last logo instance)");
assert(css.includes(".feed253-home{") && css.includes(".hf-thanks-home253{"), "B: both new home buttons carry chrome-reset styles — the marks render exactly as before, only tappable");
const hbFn = appJs.slice(appJs.indexOf("function hfBack246()"), appJs.indexOf("\n}\n", appJs.indexOf("function hfBack246()")) + 3);
assert(hbFn.includes('showPanel("plays")') && hbFn.includes('switchView("all")') && hbFn.includes('getElementById("plays")') && hbFn.includes("scrollIntoView"), "B: hfBack246 lands on the board — plays panel, All Hypes view, the #plays scroll (the R252 end card's landing)");
assert(!hbFn.includes("openFeed189") && !hbFn.includes("openPlayDetail") && !hbFn.includes("hfOrigin246"), "B: hfBack246 restores NOTHING — no feed, no detail, no origin scroll (FIX 2)");
assert(!appJs.includes("hfCaptureOrigin246") && !appJs.includes("hfOrigin246"), "B: the Round 246 origin capture is deleted from app.js entirely");
assert(appJs.includes('$("#hfBackBtn246")') && appJs.includes('$("#hfThanksBack250")') && appJs.includes("hfBack246()"), "B: both exits still ride hfBack246 — the studio Back button and the Thank You 'Back to the board' (whose landing is therefore the board, as labeled)");

// ---- C. VM drives: the landings, with and without the feed up ----
{
  const calls = [];
  const playsEl = { scrollIntoView: (o) => calls.push("scrollBoard:" + (o && o.behavior)) };
  const sb = {
    console,
    location: { hash: "#hype-frame-71", pathname: "/" },
    history: { replaceState: (s, t, u) => calls.push("hash:" + u) },
    feed189: { open: true },
    closeMenu: () => calls.push("closeMenu"),
    showHome: () => calls.push("showHome"),
    showPanel: (p) => calls.push("showPanel:" + p),
    switchView: (v) => calls.push("switchView:" + v),
    document: { getElementById: (id) => (id === "plays" ? playsEl : null) },
  };
  sb.window = { closeFeed189: () => { calls.push("closeFeed"); sb.feed189.open = false; } };
  vm.createContext(sb);
  vm.runInContext(hbFn, sb);
  sb.hfBack246();
  assert(calls.includes("closeFeed"), "C: Back with the feed somehow still up closes it first — the landing can never be the video");
  assert(calls.includes("showPanel:plays") && calls.includes("switchView:all") && calls.includes("scrollBoard:smooth") && calls.includes("hash:#top"), "C: hfBack246's landing is the board — plays panel, All Hypes, board scrolled into view, studio deep link dropped: " + calls.join(" → "));
  calls.length = 0;
  sb.hfBack246();
  assert(!calls.includes("closeFeed") && calls.includes("showPanel:plays") && calls.includes("switchView:all"), "C: with no feed up, the same board landing — the entry point no longer matters");
}
{
  const calls = [];
  const sb = {
    console,
    location: { pathname: "/", hash: "#hype-frame-71" },
    history: { replaceState: (s, t, u) => calls.push("hash:" + u) },
    feed189: { open: true },
    requestAnimationFrame: (fn) => fn(),
    showHome: () => calls.push("showHome"),
    showPanel: (p) => calls.push("showPanel:" + p),
    switchView: (v) => calls.push("switchView:" + v),
    $: () => null,
    $$: () => [],
  };
  sb.window = { scrollTo: (x, y) => calls.push(`scrollTo:${x},${y}`), closeFeed189: () => { calls.push("closeFeed"); sb.feed189.open = false; } };
  vm.createContext(sb);
  vm.runInContext(ghFn, sb);
  sb.goHome();
  assert(calls.includes("closeFeed"), "C: goHome with the feed up closes the feed — the logo lands on the homepage, not under the overlay");
  assert(calls.includes("showPanel:plays") && calls.includes("switchView:all") && calls.includes("scrollTo:0,0"), "C: …and the reset itself is unchanged — plays panel, Watch view, page top: " + calls.join(" → "));
  calls.length = 0;
  sb.goHome();
  assert(!calls.includes("closeFeed") && calls.includes("scrollTo:0,0"), "C: with the feed down, goHome is byte-for-byte the old reset");
}
{
  const calls = [];
  const sb = { console, goHome: () => calls.push("goHome") };
  sb.window = { closeFeed189: () => calls.push("closeFeed") };
  vm.createContext(sb);
  vm.runInContext(fhFn, sb);
  sb.feedHome253();
  assert(calls.join(",") === "closeFeed,goHome", "C: feedHome253 = close the feed, then the shared home reset — in that order");
}

// ---- D. Chromium: real taps on production-shaped data ----
const { DatabaseSync } = await import("node:sqlite");
const BACKUP = "/home/hatch/workspace/projects/highlighthype-backups/nightly/2026-11-27";
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "D: the headless Chromium shell is available");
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
async function bootServer(port, dir) {
  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OPENAI_API_KEY: "", AI_VISION_API_KEY: "", ...KILL_SWITCHES },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the fixture server did not boot on port " + port);
}
const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
async function newPage(browser, port) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IPHONE_UA });
  const page = await ctx.newPage();
  await page.addInitScript(() => { try { localStorage.setItem("hh_a2hs_dismissed161", "1"); } catch { /* fine */ } });
  page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 160)));
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load", timeout: 60000 });
  await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
  return { ctx, page };
}
const waitFor = async (page, fn, timeoutMs, label) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const v = await page.evaluate(fn);
    if (v) return v;
    await page.waitForTimeout(300);
  }
  throw new Error("FAIL: timed out waiting for " + label);
};
const openFeedOn71 = async (page) => {
  await page.waitForSelector(".hm252-endcard", { timeout: 30000 });
  /* →263 (removed-by-spec, Emil 2026-11-29): the #seeAllRow strip is deleted; the board is reached through the surviving door — the More Highlights rail's "See all plays" end card (homeMoreAll252 lands on the same All view). */
    await page.locator(".hm252-endcard").click();
  await page.waitForSelector('.tile-tap[onclick*="openPlay189(71, this)"]', { state: "visible", timeout: 30000 });
  await page.locator('.tile-tap[onclick*="openPlay189(71, this)"]').first().click();
  return waitFor(page, () => {
    const f = document.querySelector("#feed189");
    return (f && !f.hidden && typeof feed189 !== "undefined" && feed189.open) ? { id: feed189.ids[feed189.index] } : null;
  }, 30000, "the watch feed to open on play 71");
};
const boardState = (page) => page.evaluate(() => ({
  feedOpen: typeof feed189 !== "undefined" && feed189.open,
  feedHidden: document.querySelector("#feed189").hidden,
  viewAll: !document.querySelector("#viewAll").hidden,
  viewMonth: !document.querySelector("#viewMonth").hidden,
  currentView: typeof currentView !== "undefined" ? currentView : null,
  studioActive: document.querySelector('[data-panel="hypeframe"]').classList.contains("active"),
  playsActive: document.querySelector('[data-panel="plays"]').classList.contains("active"),
  detailHidden: document.querySelector("#playDetail").hidden,
  y: Math.round(window.scrollY),
}));

{
  const PORT = 8953;
  const dir = fs.mkdtempSync("/tmp/hh-r253-");
  const fx = buildFixture(dir);
  let child = await bootServer(PORT, dir);
  child.kill("SIGKILL"); await wait(400);
  seedFixtureDb(dir, fx);
  child = await bootServer(PORT, dir);
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    // D1 (FIX 1): feed open → tap the HH crest → homepage, feed closed.
    {
      const { ctx, page } = await newPage(browser, PORT);
      const feed = await openFeedOn71(page);
      assert(feed.id === 71, "D1: the feed is open on Nicholas's Double (Emil's screenshot view)");
      await page.locator(".feed253-home").click();
      const landed = await waitFor(page, () => {
        const f = document.querySelector("#feed189");
        return (f && f.hidden && typeof feed189 !== "undefined" && !feed189.open) ? true : null;
      }, 15000, "the crest tap to close the feed");
      assert(landed === true, "D1: tapping the feed's HH crest closes the feed (it was a dead <img> before)");
      const topY = await waitFor(page, () => (window.scrollY <= 48 ? { y: Math.round(window.scrollY) } : null), 10000, "the home landing to settle at the page top");
      const st = await boardState(page);
      assert(st.playsActive && st.currentView === "all" && topY.y <= 48, `D1: …and lands on the HOMEPAGE in its default state — plays panel, Watch view, at the very top (y=${topY.y}; goHome scrolls to 0,0 and the feed teardown's settling can nudge a few px)`);
      const brandVisible = await page.evaluate(() => { const b = document.querySelector("header .brand"); const r = b ? b.getBoundingClientRect() : null; return !!r && r.top >= -2 && r.top < 120; });
      assert(brandVisible, "D1: the site header (with its own working logo) is back in view at the top");
      await ctx.close();
    }
    // D2 (FIX 2): board tile → studio → Back to board → the board.
    {
      const { ctx, page } = await newPage(browser, PORT);
      await page.waitForSelector(".hm252-endcard", { timeout: 30000 });
      /* →263 (removed-by-spec, Emil 2026-11-29): the #seeAllRow strip is deleted; the board is reached through the surviving door — the More Highlights rail's "See all plays" end card (homeMoreAll252 lands on the same All view). */
    await page.locator(".hm252-endcard").click();
      await page.waitForSelector('button.tile-hf-btn[onclick*="openHypeFrame(71)"]', { state: "visible", timeout: 30000 });
      await page.locator('button.tile-hf-btn[onclick*="openHypeFrame(71)"]').first().click();
      await page.waitForSelector("#hfBackBtn246", { state: "visible", timeout: 30000 });
      await page.locator("#hfBackBtn246").click();
      await waitFor(page, () => (typeof currentView !== "undefined" && currentView === "all" && !document.querySelector("#viewAll").hidden) ? true : null, 15000, "the board landing after Back");
      const st = await boardState(page);
      assert(st.viewAll && !st.studioActive && !st.feedOpen && st.detailHidden, "D2: Back from a board entry lands on the board — All Hypes live, studio closed, no feed, no detail");
      await ctx.close();
    }
    // D3 (FIX 2, Emil's exact path): feed video → Frame → studio → Back to board → the BOARD, not the video.
    {
      const { ctx, page } = await newPage(browser, PORT);
      const feed = await openFeedOn71(page);
      await page.locator(`.feed189-slide[data-feed-slide="${feed.id}"] .feed189-frame246`).click();
      const studioPlay = await waitFor(page, () => (typeof hfState !== "undefined" && hfState.play ? { id: hfState.play.id } : null), 30000, "the studio to open from the feed");
      assert(studioPlay.id === feed.id, "D3: the studio opens for the feed's play");
      await page.locator("#hfBackBtn246").click();
      await waitFor(page, () => (typeof currentView !== "undefined" && currentView === "all" && !document.querySelector("#viewAll").hidden) ? true : null, 15000, "the board landing after Back from the feed entry");
      await page.waitForTimeout(600);
      const st = await boardState(page);
      assert(st.viewAll && !st.feedOpen && st.feedHidden && !st.studioActive, "D3: Back to board from a FEED entry lands on the BOARD — the feed/video does NOT come back (Emil's report, fixed)");
      await ctx.close();
    }
    // D4 (FIX 1 regression): the header logo still does its Round 181 landing.
    {
      const { ctx, page } = await newPage(browser, PORT);
      await page.waitForSelector("#homeMore230:not([hidden])", { timeout: 30000 });
      await page.evaluate(() => window.scrollTo(0, 1200));
      await page.waitForTimeout(400);
      const before = await page.evaluate(() => ({ y: Math.round(window.scrollY), pos: getComputedStyle(document.querySelector("header")).position }));
      assert(before.y > 400 && (before.pos === "sticky" || before.pos === "fixed"), `D4: precondition — the page is scrolled deep (y=${before.y}) with the sticky header (position ${before.pos}) and its logo in reach`);
      await page.locator("header .brand").click();
      await waitFor(page, () => (typeof currentView !== "undefined" && currentView === "all" && window.scrollY <= 2) ? true : null, 15000, "the header logo's home landing");
      assert(true, "D4: from deep in the page, the header HH logo still lands home — Watch view at the page top (the R132/R181 behavior, untouched)");
      await ctx.close();
    }
  } finally {
    await browser.close();
    child.kill("SIGKILL");
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\ntest-r253: ${ok} ok, ${failed} failed`);
process.exit(failed ? 1 : 0);

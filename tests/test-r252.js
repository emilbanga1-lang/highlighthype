// Round 252 test: Emil (2026-11-28) asked whether the
// homepage's More Highlights section should swipe sideways to
// see more videos, then approved the rail as its own round
// (09:28, "Add the swipe rail to the build queue").
//
// THE CHANGE (presentation only):
// - The section's two-column grid is now a horizontal snap
//   RAIL: the host keeps its R230 id/class (#homeMoreGrid230 /
//   .hm230-grid — a dozen suites address it) and gains the
//   .hm252-rail modifier; styles.css re-flows it into a flex
//   strip that bleeds to the screen edges, scroll-snaps card
//   to card, and hides its scrollbar. Card width is sized so
//   two cards plus the gaps leave a ~26px PEEK of the next
//   card at a 390px phone viewport ((350 − 12) / 2.25 ≈ 150px
//   cards; 2 cards + 2 gaps = 324px of the 350px content box)
//   — the peek is the swipe affordance.
// - renderHomeMore230 appends the "See all plays →" END CARD
//   (homeMoreAllCard252) whenever tiles exist; it rides Round
//   86's in-site All Hypes path (homeMoreAll252 mirrors the
//   menu handler: showHome → showPanel("plays") →
//   switchView("all") → scroll to the board).
// - Vote stays on the cards behind a DRAG GUARD in the Round
//   150 pattern (reviewDrag150 / reviewSwallowClick150):
//   pointer travel past 8px on the rail arms a 350ms swallow
//   window, and a document capture-phase click listener drops
//   any click inside the rail while the window is live — a
//   swipe starting on a card can never fire Vote or open the
//   play on release. Clean taps are untouched (media →
//   homeOpenPlay232, pill → toggleVote, exactly as the grid).
// - touch-action: pan-x pan-y — horizontal drags scroll the
//   rail, vertical drags still scroll the PAGE; wheel and
//   trackpad scroll the strip as any overflow container;
//   prefers-reduced-motion drops the snap to proximity.
//
// SELECTION IS UNCHANGED (asserted against the old logic in
// layer C): the same athlete-identity exclusions (the daily
// battle pair + the featured athlete — identity, not play
// id), the same ALL_PLAYS payload order, the same four-tile
// cap (test-r240's B2 pin stands). The Watch board (All
// Hypes) is not touched — Round 251 owns its loading.
//
// LOAD DISCIPLINE (R247/R251): rail tiles are poster <img>s
// by construction (homePosterMedia230 never emits a <video>);
// layer D asserts zero <video> elements inside the rail and
// that homepage load fetches none of the rail tiles' video
// files. (The board's own gated tiles below the fold attach
// on approach per Round 251's full-viewport margin — that
// behavior is R251's, unchanged, and not the rail's bill.)
//
// Pins: app.js v246 / styles v235. server.js UNCHANGED.
// Run: node test-r252.js — exits non-zero on failure.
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
assert(home.includes('href="styles.css?v=329"') && home.includes('src="app.js?v=329"'), "A: asset pins — app.js v246 / styles v235 (Round 252) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
assert(css.includes("Round 252") && appJs.includes("Round 252"), "A: the Round 252 markers ship in app.js + styles.css");
assert(!serverJs.includes("Round 252"), "A: server.js carries no Round 252 code — the rail is client-only");

// ---- B. statics: markup, styles, code shape ----
assert(home.includes('<div class="hm230-grid hm252-rail" id="homeMoreGrid230"></div>'), "B: the More Highlights host keeps its R230 id/class and gains the .hm252-rail modifier");
assert(home.includes('<div class="tile-grid" id="allBoard"></div>') && !home.includes('tile-grid hm252-rail'), "B: the Watch board's grid is untouched — the rail modifier exists on the homepage section only");
const railRule = css.slice(css.indexOf(".hm230-grid.hm252-rail{"));
assert(css.includes(".hm230-grid.hm252-rail{") && railRule.includes("display:flex") && railRule.includes("overflow-x:auto") && railRule.includes("scroll-snap-type:x mandatory"), "B: the rail rule — flex strip, horizontal overflow, mandatory x snap");
assert(railRule.includes("touch-action:pan-x pan-y"), "B: touch-action pan-x pan-y — horizontal drags scroll the rail, vertical drags still scroll the page");
assert(css.includes(".hm230-grid.hm252-rail .hm230-tile{flex:0 0 calc((100% - 12px)/2.25);scroll-snap-align:start}"), "B: card width — two cards plus the gaps leave the next card peeking ((100% − 12px) / 2.25)");
assert(css.includes(".hm230-grid.hm252-rail[hidden]{display:none}"), "B: the rail's [hidden] guard outranks its own display:flex — an empty section still hides");
assert(css.includes(".hm252-endcard{") && css.includes("@media(prefers-reduced-motion:reduce){ .hm230-grid.hm252-rail{scroll-snap-type:x proximity} }"), "B: the end card ships styled, and reduced motion drops the snap to proximity");
assert(css.includes(":root{--sec-gap:40px}") && css.includes(".home-more230{padding-top:calc(var(--sec-gap) - 4px);padding-bottom:30px}"), "B: the 40px section-gap standard around the section is untouched (R247)");
const moreRender = appJs.slice(appJs.indexOf("function renderHomeMore230"), appJs.indexOf("function renderHome230()"));
assert(moreRender.includes(".slice(0, 3)") && moreRender.includes("homeSameAthlete230(x, h)") && moreRender.includes("renderHomeLb230()"), "B: renderHomeMore230's selection stands — athlete-identity filter, the tile cap (→311: three tiles, Emil's mock — was four), the leaderboard call");
assert(moreRender.includes('tiles.map(homeMoreTile230).join("") + (tiles.length ? homeMoreAllCard252() : "")'), "B: the end card is appended after the tiles, and only when tiles exist");
const r252 = appJs.slice(appJs.indexOf("/* ---------------- Round 252"), appJs.indexOf("} catch (e) { /* no DOM in this context — the guard simply stays unwired */ }"));
assert(r252.includes("homeMoreAllCard252") && r252.includes("See all plays") && r252.includes('href="/?view=all"'), "B: the end card — 'See all plays', riding the board's own /?view=all href as its fallback");
const allFn = appJs.slice(appJs.indexOf("function homeMoreAll252"), appJs.indexOf("function homeRailBind252"));
assert(allFn.includes('showPanel("plays")') && allFn.includes('switchView("all")') && allFn.includes('scrollIntoView'), "B: homeMoreAll252 mirrors Round 86's menu path — show the board panel, switch to All Hypes, scroll to it");
assert(r252.includes("Math.abs(e.clientX - d.x0) > 8") && r252.includes("homeRailSwallow252 = Date.now() + 350") && r252.includes('{ capture: true }') && r252.includes('closest("#homeMoreGrid230")'), "B: the drag guard — 8px travel arms a 350ms swallow, enforced by a capture-phase click listener scoped to the rail");
assert(appJs.includes('if (typeof homeRailBind252 === "function") homeRailBind252();'), "B: renderHome230 binds the guard against the persistent host, beside the R233 tile gate");

// ---- C. VM drives: selection vs the old grid logic + the guard ----
{
  const line = (anchor) => { const i = appJs.indexOf(anchor); return appJs.slice(i, appJs.indexOf("\n", i)); };
  function mkEl(id) {
    return {
      id: id || "", innerHTML: "", hidden: false, disabled: false, children: [], attrs: {}, dataset: {}, style: {}, listeners: {},
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      appendChild(c) { this.children.push(c); return c; },
      remove() {},
      addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
      scrollIntoView() {},
    };
  }
  const REG = new Map();
  const $id = (id) => { if (!REG.has(id)) REG.set(id, mkEl(id)); return REG.get(id); };
  const docListeners = [];
  const sb = {
    console,
    document: {
      getElementById: (id) => $id(id),
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: () => mkEl(""),
      addEventListener: (ev, fn, opts) => docListeners.push({ ev, fn, opts }),
    },
    setTimeout: () => 0,
    fameRowHtml134: (h) => `<div data-tile-id="${h.id}"></div>`,
    posterUrlFor134: (h) => "/uploads/poster-" + h.id + ".jpg",
    fmtCount151: (n) => String(n),
    shortTitle: (t) => String(t || ""),
    toggleVote: () => {},
  };
  sb.window = sb;
  vm.createContext(sb);
  const helpers = [
    line("const esc ="), line("const cap ="),
    appJs.slice(appJs.indexOf("let homeLbTab230"), appJs.indexOf("function renderHome230()")),
    appJs.slice(appJs.indexOf("/* ---------------- Round 252"), appJs.indexOf("\n", appJs.indexOf("the guard simply stays unwired"))),
  ].join("\n");
  vm.runInContext(helpers, sb);
  const run = (code) => vm.runInContext(code, sb);
  const play = (id, name, aid) => ({ id, player_name: name, athlete_label: name, athlete_id: aid, title: "Play " + id, sport: "baseball", voteCount: 5, viewCount: 3, hasVoted: false, isSample: false });
  const P75 = play(75, "Kameron A.", "athK"), P71 = play(71, "Nicholas B.", "athN"), P51 = play(51, "Juliana", "athJ");
  const P50 = play(50, "Charlotte", "athC"), P77 = play(77, "Marco", "athM"), P76 = play(76, "Aaron D.", "athA"), P66 = play(66, "christian", "athCh");
  const P78 = play(78, "Kameron A.", "athK");   // the featured athlete's OTHER play — identity exclusion
  const P99 = play(99, "Kameron A.", "");        // the featured athlete by label, no id — identity exclusion
  const P80 = play(80, "Extra Kid", "athE");     // a fifth qualifier — the cap's proof
  sb.CONTEST = { period: "2026-11", entries: [P75, P71, P50] };
  sb.d100 = { daily: { available: true, practice: false, a: P71, b: P51, yourPick: null, split: null } };
  sb.ALL_PLAYS = [P75, P71, P50, P51, P77, P76, P66, P78, P99, P80];
  run("renderHomeMore230()");
  const grid = $id("homeMoreGrid230").innerHTML;
  const tileIds = [...grid.matchAll(/onclick="homeOpenPlay232\((\d+)\)/g)].map((m) => Number(m[1]));
  assert(JSON.stringify(tileIds) === JSON.stringify([50, 77, 76]), "C: the rail's tiles are the old grid's selection EXACTLY — exclusions by athlete identity (75/78/99 featured, 71/51 battle pair), payload order, capped at 3 (→311: three tiles — 66 and 80 cut): " + tileIds.join(","));
  assert((grid.match(/hm230-tile/g) || []).length === 3 && grid.includes("toggleVote(50, this)"), "C: three tiles (→311), Vote still wired to toggleVote on the card");
  assert(!grid.includes("<video") && grid.includes('<img src="/uploads/poster-50.jpg"'), "C: rail tiles are poster stills — no <video> element ever renders in the rail (R247/R251 load discipline)");
  const endAt = grid.indexOf("hm252-endcard");
  assert(endAt > grid.indexOf("homeOpenPlay232(66)") && grid.includes("See all plays") && grid.includes('onclick="homeMoreAll252(event)"'), "C: the 'See all plays' end card renders AFTER the last tile, wired to homeMoreAll252");
  assert($id("homeMore230").hidden === false, "C: the section unhides with tiles present");
  // the guard, driven through its own listeners
  run("homeRailBind252()");
  const rail = $id("homeMoreGrid230");
  const fire = (type, ev) => (rail.listeners[type] || []).forEach((fn) => fn(ev));
  /* →265 (2026-11-29): the feed's own drag guard (the same
     pattern, scoped to #homeFeedTrack265) now registers its
     capture click listener earlier in this span than the
     rail's — the rail's handler is the LAST click listener
     registered here. Original: docListeners.find((l) => l.ev === "click"). */
  const clickHandler = (docListeners.filter((l) => l.ev === "click").pop() || {}).fn;
  assert(typeof clickHandler === "function", "C: the capture-phase click listener registered at eval");
  const mkClick = (inRail) => ({ target: { closest: (sel) => (inRail && sel === "#homeMoreGrid230" ? rail : null) }, pd: false, sp: false, preventDefault() { this.pd = true; }, stopPropagation() { this.sp = true; }, stopImmediatePropagation() {} });
  fire("pointerdown", { pointerId: 1, clientX: 100, clientY: 200, button: 0 });
  fire("pointermove", { pointerId: 1, clientX: 190, clientY: 204 });
  fire("pointerup", { pointerId: 1, clientX: 190, clientY: 204 });
  const dragClick = mkClick(true); clickHandler(dragClick);
  assert(dragClick.pd && dragClick.sp, "C: a 90px drag's release click inside the rail is SWALLOWED — no Vote, no open");
  const outsideClick = mkClick(false); clickHandler(outsideClick);
  assert(!outsideClick.pd, "C: the swallow is scoped to the rail — a click elsewhere in the same window passes");
  run("homeRailSwallow252 = 0");
  fire("pointerdown", { pointerId: 2, clientX: 100, clientY: 200, button: 0 });
  fire("pointermove", { pointerId: 2, clientX: 103, clientY: 201 });
  fire("pointerup", { pointerId: 2, clientX: 103, clientY: 201 });
  const tapClick = mkClick(true); clickHandler(tapClick);
  assert(!tapClick.pd && !tapClick.sp, "C: a clean tap (3px of travel) is NOT swallowed — Vote and open keep their tap");
  const kbClick = mkClick(true); clickHandler(kbClick);
  assert(!kbClick.pd, "C: a click with no pointer gesture behind it (keyboard) is never swallowed");
}

// ---- D. Chromium: the real homepage, end to end (R247 fixture pattern) ----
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
{
  const PORT = 8952;
  const dir = fs.mkdtempSync("/tmp/hh-r252-");
  const fx = buildFixture(dir);
  let child = await bootServer(PORT, dir);
  child.kill("SIGKILL"); await wait(400);
  seedFixtureDb(dir, fx);
  child = await bootServer(PORT, dir);
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 160)));
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await page.waitForSelector("#homeBattle230:not([hidden])", { timeout: 30000 });
    await page.waitForSelector("#homeMore230:not([hidden]) .hm230-tile", { timeout: 30000 });
    await page.waitForTimeout(1200);
    // D1: structure, computed style, selection vs the live payload
    const S = await page.evaluate(async () => {
      const rail = document.getElementById("homeMoreGrid230");
      const cs = getComputedStyle(rail);
      const onclickId = (el) => { const m = /homeOpenPlay232\((\d+)\)/.exec((el && el.getAttribute("onclick")) || ""); return m ? Number(m[1]) : null; };
      const tiles = [...rail.querySelectorAll(".hm230-tile")];
      const items = [...rail.children].map((el) => el.getBoundingClientRect());
      const railRect = rail.getBoundingClientRect();
      const plays = await (await fetch("/api/highlights")).json();
      const list = Array.isArray(plays) ? plays : (plays.highlights || plays.plays || []);
      const keys = (h) => { const s = new Set(); if (!h) return s; if (h.athlete_id) s.add("id:" + h.athlete_id); const n = (x) => String(x || "").trim().toLowerCase().replace(/\s+/g, " "); if (n(h.athlete_label)) s.add("nm:" + n(h.athlete_label)); if (n(h.player_name)) s.add("nm:" + n(h.player_name)); return s; };
      const same = (a, b) => { const ka = keys(a); for (const k of keys(b)) if (ka.has(k)) return true; return false; };
      /* →265 REMOVED-BY-SPEC (Emil 2026-11-29): the Featured
         Play card is gone — the excluded leader is now read
         from the Swipe Feed's first card (its media routes
         through homeLbOpenPlay243). Original: onclickId(document.querySelector("#homeFeatBody230 .feat230-media")). */
      const featId = (() => { const el = document.querySelector("#homeFeedTrack265 .hfeed265-card .hfeed265-media"); const m = /homeLbOpenPlay243\((\d+)\)/.exec((el && el.getAttribute("onclick")) || ""); return m ? Number(m[1]) : null; })();
      const battleIds = [...document.querySelectorAll("#homeBattleBody230 .hb255-side")].map((el) => Number(el.getAttribute("data-play-id"))).filter(Boolean);
      const byId = (id) => list.find((h) => h.id === id);
      const excluded = [byId(featId), ...battleIds.map(byId)].filter(Boolean);
      const expected = list.filter((h) => !excluded.some((x) => same(x, h))).slice(0, 4).map((h) => h.id);
      return {
        isRail: rail.classList.contains("hm252-rail"),
        overflowX: cs.overflowX, snap: cs.scrollSnapType, touchAction: cs.touchAction,
        tileIds: tiles.map((t) => onclickId(t.querySelector(".hm230-media"))),
        expected,
        title: document.querySelector("#homeMore230 .hm230-title").textContent.trim(),
        lbInside: !!document.querySelector("#homeLb230 #homeLbRows230"),
        boardPlain: !!document.querySelector("#allBoard.tile-grid") && !document.querySelector("#allBoard").classList.contains("hm252-rail"),
        endCard: !!rail.querySelector(".hm252-endcard"),
        endIsLast: rail.lastElementChild && rail.lastElementChild.classList.contains("hm252-endcard"),
        endText: rail.querySelector(".hm252-endcard") ? rail.querySelector(".hm252-endcard").textContent : "",
        videos: rail.querySelectorAll("video").length,
        imgs: rail.querySelectorAll(".hm230-tile img").length,
        docScrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
        railScrollW: rail.scrollWidth, railClientW: rail.clientWidth,
        second: items[1] ? { right: items[1].right } : null,
        third: items[2] ? { left: items[2].left, right: items[2].right } : null,
        railRight: railRect.right,
      };
    });
    assert(S.isRail && S.overflowX === "auto" && /x/.test(S.snap), "D1: the section renders as a horizontal snap rail (overflow-x auto, snap on x)");
    assert(S.touchAction === "pan-x pan-y", "D1: computed touch-action is pan-x pan-y — the page's vertical scroll is never trapped by the rail");
    assert(JSON.stringify(S.tileIds) === JSON.stringify(S.expected), `D1: live rail selection == the old grid logic on the live payload (tiles ${S.tileIds} == expected ${S.expected})`);
    assert(S.title === "More Highlights" && S.lbInside && S.boardPlain, "D1: the section header stands, the leaderboard lives in its own section (→255) and the Watch board keeps its plain grid");
    assert(S.endCard && S.endIsLast && /See all plays/.test(S.endText), "D1: the rail ends with the 'See all plays' end card");
    assert(S.videos === 0 && S.imgs === S.tileIds.length && S.tileIds.length > 0, "D1: zero <video> in the rail; every tile is a poster still");
    assert(S.docScrollW <= S.innerW, `D1: NO horizontal page overflow at 390px (document scrollWidth ${S.docScrollW} <= ${S.innerW}) — only the rail scrolls sideways`);
    assert(S.railScrollW > S.railClientW, "D1: the rail itself overflows and scrolls (scrollWidth > clientWidth)");
    assert(S.second && S.third && S.second.right <= S.railRight + 1 && S.third.left < S.railRight && S.third.right > S.railRight, "D1: two cards fit whole and the NEXT card peeks in from the right edge, cut off mid-card");
    // D1b: with every play-video request ABORTED, the rail must
    // still paint in full — its first paint is posters only.
    // (Per-file network attribution can't isolate the rail: the
    // same plays sit in the board below, whose gated tiles
    // attach on approach per Round 251 — the abort probe is
    // the honest form of the check.)
    {
      const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" });
      const page2 = await ctx2.newPage();
      await page2.route(/\/uploads\/[^?]*\.mp4/, (route) => route.abort());
      await page2.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
      await page2.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await page2.waitForSelector("#homeMore230:not([hidden]) .hm230-tile", { timeout: 30000 });
      await page2.waitForTimeout(800);
      const P = await page2.evaluate(() => {
        const rail = document.getElementById("homeMoreGrid230");
        const imgs = [...rail.querySelectorAll(".hm230-tile img")];
        return { tiles: rail.querySelectorAll(".hm230-tile").length, painted: imgs.length > 0 && imgs.every((i) => i.complete && i.naturalWidth > 0), endCard: !!rail.querySelector(".hm252-endcard") };
      });
      assert(P.tiles > 0 && P.painted && P.endCard, "D1b: with every play video aborted, the rail still paints every tile from its poster and keeps its end card — first paint is posters only");
      await ctx2.close();
    }
    // D2: a mouse drag that starts on the Vote pill must not vote
    const railLoc = page.locator("#homeMoreGrid230");
    await railLoc.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const voteBtn = page.locator("#homeMoreGrid230 .hm230-tile .hm230-votebtn").first();
    const before = await voteBtn.evaluate((b) => ({ cls: b.className, text: b.textContent }));
    const box = await voteBtn.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 150, box.y + box.height / 2, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(400);
    const afterDrag = await voteBtn.evaluate((b) => ({ cls: b.className, text: b.textContent }));
    assert(afterDrag.cls === before.cls && afterDrag.text === before.text, "D2: a 150px drag starting on the Vote pill does NOT vote on release (drag guard)");
    assert(await page.locator("#feed189").evaluate((f) => f.hidden), "D2: the drag did not open the play either");
    // D3: a clean tap on the same pill votes — the tap path is intact
    await voteBtn.click();
    await page.waitForFunction(() => { const b = document.querySelector("#homeMoreGrid230 .hm230-tile .hm230-votebtn"); return b && (b.classList.contains("voted") || /Voted/.test(b.textContent)); }, null, { timeout: 10000 });
    assert(true, "D3: a clean tap on the Vote pill votes (toggleVote fires, pill shows the voted state)");
    // D4: a touch drag scrolls the rail and opens nothing
    const railBox = await railLoc.boundingBox();
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    const yMid = Math.round(railBox.y + railBox.height / 2);
    await touch("touchStart", [{ x: 300, y: yMid, id: 1 }]);
    for (let i = 1; i <= 6; i++) await touch("touchMove", [{ x: 300 - i * 25, y: yMid, id: 1 }]);
    await touch("touchEnd", []);
    await page.waitForTimeout(600);
    const sl = await railLoc.evaluate((r) => r.scrollLeft);
    assert(sl > 20, `D4: a touch drag scrolls the rail natively (scrollLeft ${Math.round(sl)} > 0)`);
    assert(await page.locator("#feed189").evaluate((f) => f.hidden), "D4: the touch drag opened nothing — no feed, no detail");
    // D5: a clean touch tap on a tile opens the play, as the grid's tap did
    await railLoc.evaluate((r) => { r.scrollLeft = 0; });
    await page.waitForTimeout(500);
    const mediaBox = await page.locator("#homeMoreGrid230 .hm230-tile .hm230-media").first().boundingBox();
    const mx = Math.round(mediaBox.x + mediaBox.width / 2), my = Math.round(mediaBox.y + mediaBox.height / 2);
    await touch("touchStart", [{ x: mx, y: my, id: 2 }]);
    await touch("touchEnd", []);
    await page.waitForSelector("#feed189:not([hidden])", { timeout: 15000 });
    assert(true, "D5: a clean touch tap on a tile opens the play in the swipe feed (homeOpenPlay232, as the grid)");
    await page.locator("#feedClose189").click();
    await page.waitForFunction(() => document.getElementById("feed189").hidden, null, { timeout: 10000 });
    // D6: the end card rides to the Watch board (All Hypes)
    await railLoc.evaluate((r) => { r.scrollLeft = r.scrollWidth; });
    await page.waitForTimeout(500);
    await page.locator(".hm252-endcard").click();
    await page.waitForFunction(() => {
      const v = document.querySelector("#viewAll");
      const m = document.querySelector("#viewMonth");
      return v && !v.hidden && m && m.hidden && typeof currentView !== "undefined" && currentView === "all";
    }, null, { timeout: 10000 });
    assert(true, "D6: the end card lands on the Watch board — the All Hypes panel is the live view (currentView 'all', Month panel hidden)");
  } finally {
    await browser.close();
    child.kill("SIGKILL");
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\ntest-r252: ${ok} ok, ${failed} failed`);
process.exit(failed ? 1 : 0);

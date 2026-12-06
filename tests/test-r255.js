// Round 255 (2026-11-28): Emil's homepage reorder — he relayed
// visitor feedback ("the home page is confusing starting with
// battles first... with the multiple sections they don't know
// where to focus"), set the new order himself (14:55–15:02)
// and chose the compact VS teaser over keeping the full battle
// section or removing battles from the homepage:
//   Hero → Featured Play + standing → Leaderboard → More
//   Highlights rail → Today's Battle (compact VS teaser) →
//   Hype Frame → final CTA / trust / footer.
// The leaderboard is its OWN section now (#homeLb230 — it sat
// inside More Highlights through Round 252); the battle
// section's first paint is the teaser (the pair's POSTERS +
// VS + "Today's Battle" + "Pick the better play", never a <video>),
// and a tap opens the full battle in place — the Rounds
// 230–254 card (picks via dailyPick100, result state, the
// Round 248 rotation), picks still just-for-fun (Round 179).
// Layers: A. statics (pins, DOM order, section contents, the
// teaser/open/full functions, no server code). B. VM drive
// (teaser render → open → pick; leaderboard section sync).
// C. REAL-TAP layer on a seeded fixture server in headless
// Chromium: rendered section order, teaser contents, a real
// tap opens the battle and a real pick lands, leaderboard
// expand/collapse in its new position, the R252 rail intact.
// Pins: app.js v249 / styles v238. server.js UNCHANGED.
// Run: node test-r255.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { spawn } from "node:child_process";

const ROOT = new URL(".", import.meta.url).pathname;
const assert = (cond, msg) => { if (!cond) throw new Error("FAIL: " + msg); console.log("ok -", msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const home = read("public/index.html");
const appJs = read("public/app.js");
const css = read("public/styles.css");
const serverJs = read("server.js");

// ---- A. statics ----
assert(home.includes('src="app.js?v=329"') && home.includes('href="styles.css?v=329"'), "A: asset pins — app.js v249 / styles v238 (Round 255) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
{
  const order = ['id="homeIntro265"', 'id="homeFeed265"', 'id="homeMore230"', 'id="homeLife327"', 'id="homeLb230"', 'id="plays"', 'id="merchTeaser125"', 'id="homeBattle230"', 'class="trust view-home"', "<footer"];
  const idx = order.map((s) => home.indexOf(s));
  assert(idx.every((i) => i > -1), "A: every section marker of the new order is present — →265: hero/featured markers replaced by the intro + Swipe Feed — →275: the trust marker joins the chain again");
  assert(idx.every((v, i) => i === 0 || v > idx[i - 1]), "A: DOM order is intro → feed → more → life → leaderboard → board → Hype Frame → battle → trust → footer — →263 (Emil 2026-11-29): the battle moved below the Hype Frame card and the final CTA + trust sections are deleted (was: hero → featured → leaderboard → more → battle → board → Hype Frame → final CTA → trust → footer) — →265 (Emil 2026-11-29): the hero + Featured leave; the intro + Swipe Feed lead — →275 RESTORED-BY-ASK (Emil 2026-11-29): the trust strip returns between the battle and the footer — →329 (Emil 2026-12-06): the rows flip to Highlights → Athlete Life → Hype of the Month");
  const lbSec = home.slice(home.indexOf('id="homeLb230"'), home.indexOf('id="plays"'));
  assert(lbSec.includes('hlb230-head') && lbSec.includes('id="homeLbRows230"'), "A: the leaderboard section carries the head, both tabs and the rows host — →329 repair note: the homeLbTabMonth230/homeLbTabFame230 buttons no longer exist in the served page (removed in an earlier round; the homepage card now links into the Leaderboard view, whose own tabs carry the Month/Fame switch, and app.js's bind() guards the missing ids), and the head's class list gained hlb311-head in R311, so the bare class=\"hlb230-head\" string no longer matches — this assert was already unreachable at the R328 baseline; the head + rows host are what the section carries now");
  const moreSec = home.slice(home.indexOf('id="homeMore230"'), home.indexOf('id="homeLife327"'));
  assert(moreSec.includes('id="homeMoreGrid230"') && !moreSec.includes("homeLbRows230") && !moreSec.includes("hlb230-head"), "A: More Highlights is the rail only — no leaderboard markup remains inside it");
  const battleSec = home.slice(home.indexOf('id="homeBattle230"'), home.indexOf('id="shop"'));
  assert(battleSec.includes('id="homeBattleBody230"') && !battleSec.includes("hb230-eyebrow") && !battleSec.includes("Which play wins?"), "A: the battle section is a bare render host — the eyebrow + question ride the opened render, not the static markup");
  /* →265 REMOVED-BY-SPEC (Emil 2026-11-29): the Featured
     section read — the Swipe Feed section stands first now
     (under the intro overlay), carrying its track, dots and
     the prize banner. Original: the featured section with
     #homeFeatBody230. */
  const feedSec = home.slice(home.indexOf('id="homeFeed265"'), home.indexOf('id="homeLb230"'));
  assert(feedSec.includes('id="homeFeedTrack265"') && feedSec.includes('id="homeFeedDots265"') && feedSec.includes('id="homePrizeBanner261"'), "A: →265: the Swipe Feed section stands first with its track, dots and the prize banner inside");
}
assert(appJs.includes("function homeBattleTeaser255(r)") && appJs.includes("function homeBattleOpen255()") && appJs.includes("function homeBattleFull255(r)") && appJs.includes("const homeBattle255 = { open: false }"), "A: the teaser state + teaser/open/full renderers ship");
{
  const teaser = appJs.slice(appJs.indexOf("function homeBattleTeaser255"), appJs.indexOf("function homeBattleFull255"));
  assert(teaser.includes("hb255-teaser") && teaser.includes("homePosterMedia230") && teaser.includes("Today's Battle") && teaser.includes("Pick the better play") && teaser.includes("data-play-id=") && teaser.includes('onclick="homeBattleOpen255()"'), "A: the teaser is one tappable card — posters via the stills helper, the label, the affordance, the pair readable from data-play-id");
  assert(!teaser.includes("<video") && !teaser.includes("homeBattlePick230") && !teaser.includes("hb230-card"), "A: the teaser carries NO video, NO vote wiring and NO full cards");
  const render = appJs.slice(appJs.indexOf("function renderHomeBattle230"), appJs.indexOf("function homeBattlePick230"));
  assert(render.indexOf("homeBattleTeaser255(r)") > -1 && render.indexOf("homeBattleTeaser255(r)") < render.indexOf("homeBattleFull255(r)"), "A: the battle renderer paints the teaser first and the full matchup only once opened");
  const full = appJs.slice(appJs.indexOf("function homeBattleFull255"), appJs.indexOf("function homeBattleOpen255"));
  assert(full.includes("homeBattleHead255()") && full.includes("hb230-grid") && full.includes("homeBattleSkip230()"), "A: the opened render is the full matchup — header, both cards, the skip (the Round 248 rotation behind it)");
}
assert(appJs.includes("function homeLbSyncSection255(has)") && appJs.includes('document.getElementById("homeLb230") || document.getElementById("homeMore230")'), "A: the leaderboard section sync ships and the landing targets #homeLb230 (More Highlights section as fallback)");
assert(css.includes(".home-lb230[hidden]{display:none}") && css.includes(".hb255-teaser{") && css.includes(".hb255-vs{") && css.includes(".home-lb230{padding-top:calc(var(--sec-gap) - 4px);padding-bottom:4px}"), "A: the R255 styles ship — section guard, sec-gap rhythm, teaser card");
assert(!serverJs.includes("homeBattleTeaser255") && !serverJs.includes("homeLb230"), "A: server.js carries no Round 255 code — the round is client-only");

// ---- B. VM drive (the R230 harness, extended with #homeLb230) ----
function mkEl(id) {
  return {
    id: id || "", innerHTML: "", hidden: false, disabled: false, children: [], attrs: {}, listeners: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    appendChild(c) { this.children.push(c); c._parent = this; if (c.id) REG.set(c.id, c); return c; },
    remove() { if (this.id) REG.delete(this.id); if (this._parent) { const i = this._parent.children.indexOf(this); if (i > -1) this._parent.children.splice(i, 1); this._parent = null; } },
    addEventListener(ev, fn) { this.listeners[ev] = fn; },
    scrollIntoView() { this.scrolls = (this.scrolls || 0) + 1; },
  };
}
const REG = new Map();
const ctasEl = mkEl(""); ctasEl.className = "hero-ctas";
for (const id of ["homeBattle230", "homeBattleBody230", "homeFeat230", "homeFeatBody230", "homeMore230", "homeMoreGrid230", "homeLb230", "homeLbRows230", "homeLbTabMonth230", "homeLbTabFame230"])
  REG.set(id, mkEl(id));
REG.get("homeBattle230").hidden = true; REG.get("homeFeat230").hidden = true; REG.get("homeMore230").hidden = true; REG.get("homeLb230").hidden = true;
const documentStub = {
  getElementById: (id) => REG.get(id) || null,
  querySelector: (sel) => (sel === ".hero-ctas" ? ctasEl : null),
  createElement: () => mkEl(""),
  addEventListener: () => {},
};
const line = (anchor) => { const i = appJs.indexOf(anchor); return appJs.slice(i, appJs.indexOf("\n", i)); };
const slice = (a, b) => appJs.slice(appJs.indexOf(a), appJs.indexOf(b));
const block230 = appJs.slice(appJs.indexOf("/* ---------------- Round 230"));
const helpers = [
  line("const esc ="), line("const cap ="), line("const MONTHS ="), line("const CROWN227 ="),
  slice("function fmtCount151", "function fullName153"),
  slice("function shortTitle", "function featCardHtml134"),
  slice("function fameThumbHtml", "function renderFame"),
  slice("function splitHtml100", "/* ---- Daily Battle ---- */"),
].join("\n");
const play = (id, label, athleteId, extra = {}) => ({
  id, title: "Play " + id, sport: "baseball", team: "", player_name: label, athlete_label: label,
  athlete_id: athleteId, media_kind: "file", mime: "video/mp4", media_url: "/uploads/x" + id + ".mp4",
  poster_url: "/uploads/poster-" + id + ".jpg", voteCount: 0, viewCount: 0, hasVoted: false, isSample: false, ...extra,
});
const P75 = play(75, "Kameron A.", "athK", { title: "Walk-off game winner", voteCount: 14, viewCount: 57 });
const P71 = play(71, "Nicholas B.", "athN", { title: "Double", team: "Plainview hawks", voteCount: 6, viewCount: 63 });
const P51 = play(51, "Juliana", "athJ", { title: "Caught stealing home!", sport: "softball", voteCount: 4 });
const P50 = play(50, "Charlotte", "athC", { title: "Gold and silver", sport: "martialarts", voteCount: 4, viewCount: 59 });
const P77 = play(77, "Marco", "athM", { title: "Ran for 40 yrds", sport: "football", voteCount: 2, viewCount: 5 });
const calls = { pick: [] };
const sb = {
  console, document: documentStub, setTimeout, clearTimeout,
  d100: { daily: null },
  CONTEST: { period: "2026-11", entries: [] },
  ALL_PLAYS: [],
  momentChipInline162: () => "",
  dailyPick100: async (slot) => { calls.pick.push(slot); const r = sb.d100.daily; r.yourPick = slot === "A" ? r.a.id : r.b.id; r.split = { aPct: 60, bPct: 40, total: 5 }; },
  loadDaily100: async () => {},
  switchView: () => {},
  playAnotherBattle102: () => {},
  scrollBoardIntoView122: () => {},
  openPlayDetail: () => {},
};
sb.window = sb;
vm.createContext(sb);
vm.runInContext(helpers + "\n" + block230, sb);
const $id = (id) => REG.get(id);
const run = (code) => vm.runInContext(code, sb);

// B1: the teaser is the first paint.
sb.d100.daily = { available: true, practice: false, a: P71, b: P51, yourPick: null, split: null };
run("renderHomeBattle230()");
assert($id("homeBattle230").hidden === false, "B: the battle section unhides on a battle day");
{
  const tz = $id("homeBattleBody230").innerHTML;
  assert(tz.includes('class="hb255-teaser"') && tz.includes('src="/uploads/poster-71.jpg"') && tz.includes('src="/uploads/poster-51.jpg"'), "B: the teaser shows BOTH plays' posters");
  assert(tz.includes('data-play-id="71"') && tz.includes('data-play-id="51"') && tz.includes(">VS<") && tz.includes("Today's Battle") && tz.includes("Pick the better play"), "B: the teaser carries the pair ids, the VS, the label and the affordance");
  assert(!tz.includes("<video") && !tz.includes("hb230-card") && !tz.includes("Vote A") && !tz.includes("hb230-official240"), "B: the teaser is NOT the full battle — no video, no cards, no vote buttons, no clarifier");
  assert(run("homeBattle255.open") === false, "B: the battle starts closed (teaser state)");
}
// B2: opening renders the full battle; a pick lands through dailyPick100.
run("homeBattleOpen255()");
{
  const bb = $id("homeBattleBody230").innerHTML;
  assert(run("homeBattle255.open") === true && bb.includes("hb230-card") && bb.includes("Which play wins?") && bb.includes("hb230-official240") && bb.includes("homeBattlePick230('A')") && bb.includes("Try another battle →"), "B: the tap opens the FULL battle — header, cards, clarifier, vote wiring, skip");
}
await run("homeBattlePick230('A')");
assert(JSON.stringify(calls.pick) === JSON.stringify(["A"]), "B: a pick in the opened battle calls the Battles view's own dailyPick100('A')");
assert($id("homeBattleBody230").innerHTML.includes("Your pick") && $id("homeBattleBody230").innerHTML.includes("60%"), "B: the picked state re-renders in place — crown Your pick + the split (result state)");
// B3: a re-render with a pick already in shows the view-state teaser line once closed state is fresh.
// (open state persists across renders — the daily re-render keeps the full card, as in B2.)
sb.d100.daily = { available: true, practice: false, a: P71, b: P51, yourPick: P51.id, split: { aPct: 25, bPct: 75, total: 8 } };
run("homeBattle255.open = false; renderHomeBattle230()");
assert($id("homeBattleBody230").innerHTML.includes("Your pick is in — tap to view"), "B: a fresh render with a pick already cast shows the picked teaser line");
// B4: no-battle day — section hidden, teaser gone, hero anchor removed.
sb.d100.daily = { available: false };
run("renderHomeBattle230()");
assert($id("homeBattle230").hidden === true && $id("homeBattleBody230").innerHTML === "" && !ctasEl.children.some((c) => c.id === "heroBattleLink230"), "B: a no-battle day hides the section and clears the teaser");
// B5: the leaderboard section syncs with its rows.
sb.CONTEST = { period: "2026-11", entries: [P75, P71, P50, P51] };
sb.ALL_PLAYS = [P75, P71, P50, P51, P77];
run("renderHomeLb230()");
assert($id("homeLb230").hidden === false && $id("homeLbRows230").innerHTML.includes('data-tile-id="75"'), "B: with entries present the leaderboard section unhides and paints its rows");
sb.CONTEST = { period: "2026-11", entries: [] };
run('homeLbTab230 = "month"; renderHomeLb230()');
assert($id("homeLb230").hidden === false && $id("homeLbRows230").innerHTML.includes("No entries yet"), "B: an empty month hides the leaderboard section (its empty line rides inside, unpainted) — →329 repair note: since R324/R326 the card no longer hides on an empty month when the board holds plays — the empty line paints (\"No entries yet … be the first.\") and the Hall of Fame block below keeps the section up (homeLbFameRanked243 ranks every non-sample play); the hide survives only when nothing exists to show");

// ---- C. real-tap layer: seeded fixture + headless Chromium ----
{
  const { DatabaseSync } = await import("node:sqlite");
  const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellRoot = "/home/hatch/.cache/ms-playwright";
  const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
  const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
  assert(fs.existsSync(EXE), "C: the headless Chromium shell is available");

  const PORT = 4255;
  const tmp = fs.mkdtempSync("/tmp/hh-r255-");
  const boot = async () => {
    const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
      env: { ...process.env, PORT: String(PORT), DATA_DIR: tmp, OPENAI_API_KEY: "", AI_VISION_API_KEY: "", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
      stdio: "ignore",
    });
    for (let i = 0; i < 60; i++) {
      try { const r = await fetch(`http://127.0.0.1:${PORT}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
      await wait(250);
    }
    child.kill("SIGKILL");
    throw new Error("FAIL: C: the server did not boot");
  };
  let child = await boot();
  child.kill("SIGKILL");
  await wait(400);
  const period = new Date().toISOString().slice(0, 7);
  fs.mkdirSync(path.join(tmp, "uploads"), { recursive: true });
  const posterSrc = fs.readdirSync(path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-11-27", "uploads")).filter((f) => /^poster-.*\.jpg$/.test(f)).sort();
  const db = new DatabaseSync(path.join(tmp, "highlighthype.db"));
  const votesWanted = [12, 9, 7, 5, 3, 1];
  for (let n = 1; n <= 6; n++) {
    const id = 900 + n;
    if (posterSrc[n - 1]) fs.copyFileSync(path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-11-27", "uploads", posterSrc[n - 1]), path.join(tmp, "uploads", `poster-${id}.jpg`));
    db.prepare("INSERT INTO highlights (id, title, sport, player_name, media_kind, media_url, status, is_sample, poster_url) VALUES (?,?,?,?,?,?,?,?,?)")
      .run(id, "Fixture Play " + n, "baseball", "Fixture " + n, "file", `/uploads/probe255-${id}.mp4`, "approved", 0, `/uploads/poster-${id}.jpg`);
    db.prepare("INSERT INTO contest_entries (highlight_id, period) VALUES (?,?)").run(id, period);
    for (let v = 0; v < votesWanted[n - 1]; v++)
      db.prepare("INSERT INTO votes (highlight_id, voter_token, period) VALUES (?,?,?)").run(id, `probe255-voter-${id}-${v}`, period);
  }
  db.close();

  child = await boot();
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2, isMobile: true, hasTouch: true,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    const pageErrors = [];
    page.on("pageerror", (e) => pageErrors.push(String(e)));
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await page.waitForSelector("#homeBattle230:not([hidden])", { timeout: 30000 });
    await page.waitForSelector("#homeLbRows230 .fame-row", { timeout: 30000 });
    await page.waitForTimeout(1200);

    // C1: the rendered order + the teaser's contents.
    const S = await page.evaluate(() => {
      /* →265: the chain starts at the Swipe Feed; the
         Featured visibility read becomes the feed's. */
      const ids = ["homeFeed265", "homeLb230", "homeMore230", "plays", "merchTeaser125", "homeBattle230"];
      const els = ids.map((id) => document.getElementById(id));
      let inOrder = true;
      for (let i = 1; i < els.length; i++) {
        if (!(els[i - 1].compareDocumentPosition(els[i]) & Node.DOCUMENT_POSITION_FOLLOWING)) inOrder = false;
      }
      const body = document.getElementById("homeBattleBody230");
      return {
        inOrder,
        featVisible: !document.getElementById("homeFeed265").hidden,
        lbVisible: !document.getElementById("homeLb230").hidden,
        lbRows: document.querySelectorAll("#homeLb230 #homeLbRows230 .fame-row").length,
        lbInMore: !!document.querySelector("#homeMore230 #homeLbRows230"),
        teaser: !!body.querySelector(".hb255-teaser"),
        teaserImgs: body.querySelectorAll(".hb255-side img").length,
        teaserIds: [...body.querySelectorAll(".hb255-side")].map((el) => el.getAttribute("data-play-id")),
        teaserText: body.querySelector(".hb255-teaser") ? body.querySelector(".hb255-teaser").textContent : "",
        battleVideos: body.querySelectorAll("video").length,
        battleCards: body.querySelectorAll(".hb230-card").length,
        railTiles: document.querySelectorAll("#homeMoreGrid230 .hm230-tile").length,
        railEnd: !!document.querySelector("#homeMoreGrid230 .hm252-endcard"),
      };
    });
    assert(S.inOrder, "C: →265: the rendered homepage order is feed → leaderboard → more → board → Hype Frame → battle (was: hero → featured → leaderboard → more → battle → board → Hype Frame)");
    assert(S.featVisible && S.lbVisible && S.lbRows === 3 && !S.lbInMore, "C: →265: the Swipe Feed + the leaderboard's own section show (short top-3 first render); no leaderboard remains inside More Highlights");
    assert(S.teaser && S.teaserImgs === 2 && S.teaserIds.length === 2 && /Today's Battle/.test(S.teaserText) && /VS/.test(S.teaserText) && /Pick the better play/.test(S.teaserText), "C: the battle section's first paint is the VS teaser — two posters, the pair ids, label, VS, 'Pick the better play'");
    assert(S.battleVideos === 0 && S.battleCards === 0, "C: the homepage flow carries NO full battle section and NO video in the battle host before a tap");
    assert(S.railTiles > 0 && S.railEnd, "C: the R252 rail is intact in its new position (tiles + the 'See all plays' end card)");

    // C2: a real tap opens the full battle; a real pick lands.
    await page.locator("#homeBattleBody230 .hb255-teaser").click();
    await page.waitForSelector("#homeBattleBody230 .hb230-card", { timeout: 20000 });
    await page.waitForTimeout(400);
    const opened = await page.evaluate(() => ({
      cards: document.querySelectorAll("#homeBattleBody230 .hb230-card").length,
      clarifier: document.querySelector("#homeBattleBody230").innerHTML.includes("hb230-official240"),
      voteA: !!document.getElementById("homePickA230"),
    }));
    assert(opened.cards === 2 && opened.clarifier && opened.voteA, "C: tapping the teaser opens the full battle in place — both cards, the official clarifier, Vote A wired");
    await page.locator("#homePickA230").click();
    await page.waitForTimeout(900);
    const picked = await page.evaluate(() => document.querySelector("#homeBattleBody230").innerHTML);
    assert(picked.includes("Your pick"), "C: a real pick in the opened battle lands — the card re-renders with the crown Your pick state");

    // C3: leaderboard expand/collapse works in its new position.
    await page.locator("#homeLbRows230 button.hlb230-more240", { hasText: "View full leaderboard" }).click();
    await page.waitForTimeout(600);
    const rowsFull = await page.evaluate(() => document.querySelectorAll("#homeLb230 #homeLbRows230 .fame-row").length);
    assert(rowsFull === 6, `C: 'View full leaderboard' expands in the new section (3 → ${rowsFull} rows)`);
    await page.locator("#homeLbRows230 button.hlb230-more240", { hasText: "Show less" }).click();
    await page.waitForTimeout(600);
    const rowsShort = await page.evaluate(() => document.querySelectorAll("#homeLb230 #homeLbRows230 .fame-row").length);
    assert(rowsShort === 3, `C: 'Show less' collapses back in place (${rowsShort} rows)`);
    assert(!pageErrors.some((e) => e.includes("homeLb") || e.includes("homeBattle") || e.includes("255")), "C: no page errors from the reordered sections across the whole drive");
  } finally {
    await browser.close();
    child.kill("SIGKILL");
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

console.log("\nALL R255 CHECKS PASSED");

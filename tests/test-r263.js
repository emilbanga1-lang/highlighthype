// test-r263.js — Round 263 (2026-11-29, Emil): the homepage
// five fixes + the studio front/back compaction.
//
// PART 1 — THE FIVE FIXES (his numbering, approved 2026-11-29,
// visual spec = homepage-mock-a-fixes-2026-11-29.png):
//   1. The Featured Play card's contest box shrinks to ONE
//      line — the standing only, rendered from the live contest
//      leader ("Kameron A. leads with 15 votes"). The prize
//      restatement is out of the card; the R261 banner above
//      the card is the single prize announcement.
//   2. The SECOND see-all strip (#boardUnder: "See all plays →"
//      + the Posting guidelines row, between the board and the
//      Hype Frame card) is DELETED. The FIRST door stays (the
//      More Highlights rail's end card, "See all plays / Every
//      hype on the board"). Posting guidelines moves to the
//      FOOTER links, same openGuidelines() behavior.
//   3. The "HAVE A PLAY TO SHARE?" section is DELETED; the
//      header "+ Post a Play" pill is the single upload entry.
//   4. The Today's Battle teaser moves BELOW the Hype Frame
//      card and gains a small "Just for fun" tag.
//   5. The brand statements block (Every Athlete Has a Moment /
//      The Hype Generation) is DELETED from the homepage.
// Finished homepage order: Header → Hero (unchanged) → banner
// → Featured Play → Leaderboard → More Highlights → board →
// Hype Frame card → Today's Battle teaser → Footer.
//
// PART 2 — STUDIO FRONT/BACK COMPACTION (Emil, from his live
// phone screenshots): the R260 side column — the Front/Back
// toggle + a large other-side card in their own row under the
// stage, ~174px tall on phones — is GONE. The toggle rides the
// stage's top-right as a compact pill; the other-side card is
// a small overlay (84–96px) at the stage's bottom-right. Same
// ids, same wiring, same swap; the R262 fixed samples and the
// stage's invariance to edits stand.
//
// Layers: A statics · B VM drive of the real renderers (the
// R230/R255 harness) · C real Chromium on the R255 synthetic
// fixture (homepage) · D real Chromium on the 2026-11-28
// nightly-backup fixture (studio, the R262 pattern).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
let oks = 0, failures = 0;
function assert(cond, msg) {
  if (cond) { oks++; console.log("  ok:", msg); }
  else { failures++; console.log("FAIL:", msg); }
}
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const home = read("public/index.html");
const appJs = read("public/app.js");
const css = read("public/styles.css");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- A. statics ----------
assert(home.includes('src="app.js?v=329"') && home.includes('href="styles.css?v=329"'), "A: asset pins — app.js v256 / styles v246 (Round 263) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
{
  /* →265 REMOVED-BY-SPEC (Emil 2026-11-29): Mock A's first two
     markers (hero, Featured) are gone — the intro overlay
     leads the markup, the Swipe Feed is the first section,
     and the banner rides inside it. Original order: hero →
     banner → Featured → Leaderboard → More Highlights →
     board → Hype Frame card → Today's Battle → footer. */
  const order = ['id="homeIntro265"', 'id="homeFeed265"', 'id="homePrizeBanner261"', 'id="homeLb230"', 'id="homeMore230"', 'id="plays"', 'id="merchTeaser125"', 'id="homeBattle230"', "<footer"];
  const idx = order.map((s) => home.indexOf(s));
  assert(idx.every((i) => i > -1), "A: →265: every section marker of the new order is present (intro, feed, banner, leaderboard, more, board, Hype Frame, battle, footer)");
  assert(idx.every((v, i) => i === 0 || v > idx[i - 1]), "A: →265: DOM order is intro → Swipe Feed (banner inside) → Leaderboard → More Highlights → board → Hype Frame card → Today's Battle → footer");
}
// Fix 1: the standing shrinks; the prize line leaves app.js's card.
assert(!appJs.includes("Win a homepage feature, a social shoutout and free swag."), "A(1): the prize restatement is GONE from app.js — no renderer carries it anymore");
assert(appJs.includes("🏆 HYPE OF THE MONTH · ${monthName.toUpperCase()} — Enter to Win Free Swag"), "A(1): the R261 banner remains the single prize announcement (its copy untouched)");
// Fix 2: second strip gone, first door stays, guidelines in the footer.
assert(!home.includes('id="boardUnder"') && !home.includes('id="seeAllRow"') && !home.includes("See all plays →") && !home.includes('class="guidelines-row"'), "A(2): the second strip is deleted — no #boardUnder, no #seeAllRow, no strip link, no guidelines row");
assert(appJs.includes("See all plays") && appJs.includes("Every hype on the board") && appJs.includes("homeMoreAll252"), "A(2): the FIRST door stays — the rail's end card copy + its landing (renderHomeMore252 / homeMoreAll252)");
{
  const foot = home.slice(home.indexOf("<footer"));
  const priv = foot.indexOf('href="/privacy"'), guide = foot.indexOf('class="foot-guidelines263"'), story = foot.indexOf('href="/about"');
  assert(priv > -1 && guide > priv && story > guide && foot.includes('onclick="openGuidelines()"') && foot.includes("Posting guidelines"), "A(2): Posting guidelines rides the footer link row (Privacy · Posting guidelines · Our Story), wired to openGuidelines() — the same modal as before");
  assert(home.includes('id="guidelinesModal"'), "A(2): the guidelines modal itself is untouched");
  assert(css.includes(".foot-guidelines263{"), "A(2): the footer guidelines button is styled to sit in the link row");
}
// Fix 3: upload section gone, header entry stays.
assert(!home.includes('class="final view-home"') && !home.includes("Have a play to share?"), "A(3): the 'Have a play to share?' upload section is deleted");
assert(home.includes('id="postPlayBtn"') && home.includes("+ Post a Play"), "A(3): the header '+ Post a Play' pill stays — the single upload entry");
// Fix 4: the teaser wears the tag.
assert(appJs.includes('class="hb255-fun263"') && appJs.includes("Just for fun"), "A(4): the battle teaser renderer carries the 'Just for fun' tag");
assert(css.includes(".hb255-fun263{"), "A(4): the tag is styled as a small pill in site styling");
// Fix 5: brand block gone from the homepage — →275: restored (below).
assert(home.includes('class="trust view-home"') && home.includes("Every Athlete Has a Moment") && home.includes("The Hype Generation"), "A(5): the brand statements block is deleted from the homepage — →275 RESTORED-BY-ASK (Emil 2026-11-29): Emil asked the block back; it ships again, byte-for-byte its pre-deletion markup, between Today's Battle and the footer (the other four fixes stand as written)");
// Part 2 statics: overlays on the stage, no side column anywhere.
assert(!home.includes('id="hfStageSide260"') && !css.includes(".hf-stage-side260"), "A(P2): no side-column element and no side-column styles remain");
{
  const prod = home.slice(home.indexOf('id="hfProduct215"'), home.indexOf('id="hfReview215"'));
  const stage = prod.slice(prod.indexOf('id="hfGarmentStage206"'), prod.indexOf('id="hfStyleCards256"'));
  assert(stage.includes('id="hfGarmentFlip206"') && stage.includes("hf-flip-overlay263") && stage.includes('id="hfSideCard260"') && stage.includes("hf-sidecard-overlay263"), "A(P2): the flip pill + the other-side card ride INSIDE the stage as overlays");
  assert(css.includes(".hf-flip-overlay263{position:absolute") && css.includes(".hf-sidecard-overlay263{position:absolute"), "A(P2): both overlays are absolutely positioned on the stage (zero added height)");
  assert(css.includes(".hf-sidecard-overlay263{position:absolute;right:10px;bottom:10px") && css.includes("width:72px"), "A(P2): the other-side card is the small bottom-right thumbnail (72px wide)");
  const sync = appJs.slice(appJs.indexOf("function hfGarmentSync206"), appJs.indexOf("function hfReviewSync206"));
  assert(!sync.includes("hfStageSide260") && !appJs.includes("hfStageSide260"), "A(P2): hfGarmentSync206 no longer drives a side column — the overlays hide with the garment wrap itself");
  assert(appJs.includes("function hfSamplePaint262(") && stage.includes('id="hfThumbCap260"'), "A(P2): the R262 sample painter + the card's caption survive the move");
}

// ---------- B. VM drive: standing + teaser from the real renderers ----------
function mkEl(id) {
  return {
    id: id || "", innerHTML: "", hidden: false, disabled: false, children: [], attrs: {}, listeners: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    appendChild(c) { this.children.push(c); c._parent = this; if (c.id) REG.set(c.id, c); return c; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    remove() { if (this.id) REG.delete(this.id); if (this._parent) { const i = this._parent.children.indexOf(this); if (i > -1) this._parent.children.splice(i, 1); this._parent = null; } },
    addEventListener(ev, fn) { this.listeners[ev] = fn; },
    scrollIntoView() { this.scrolls = (this.scrolls || 0) + 1; },
  };
}
const REG = new Map();
const ctasEl = mkEl(""); ctasEl.className = "hero-ctas";
/* →324: homeLbTabMonth230 / homeLbTabFame230 leave the id lists — the homepage card's tabs are retired (the Leaderboard view keeps its own sub-tabs). */
for (const id of ["homeBattle230", "homeBattleBody230", "homeFeat230", "homeFeatBody230", "homePrizeBanner261", "homeMore230", "homeMoreGrid230", "homeLb230", "homeLbRows230", "homeFeed265", "homeFeedTrack265", "homeFeedDots265", "homeFeedHint265"])
  REG.set(id, mkEl(id));
for (const id of ["homeBattle230", "homeFeat230", "homeMore230", "homeLb230", "homeFeed265"]) REG.get(id).hidden = true;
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
const sb = {
  console, document: documentStub, setTimeout, clearTimeout,
  d100: { daily: null },
  CONTEST: { period: "2026-11", entries: [] },
  ALL_PLAYS: [],
  momentChipInline162: () => "",
  dailyPick100: async () => {},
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

/* B1 →265 REMOVED-BY-SPEC (Emil 2026-11-29): the Featured
   renderer and its one-line standing are gone — the Swipe
   Feed's first card IS the leader now, and the count rides
   its Vote button (the mock carries no standing line).
   Original B1 drove renderHomeFeatured230 and asserted the
   in-card standing box ("Kameron A. leads with 14 votes",
   one line, no prize restatement). The banner assertion
   below is unchanged — the banner still announces the
   prize, now from inside the feed section. */
sb.CONTEST = { period: "2026-11", entries: [P75, P71, P51] };
run("renderHomeFeed265()");
{
  const track = $id("homeFeedTrack265").innerHTML;
  assert(track.indexOf("Kameron A.") > -1 && track.indexOf("Kameron A.") < track.indexOf("Nicholas B.") && track.indexOf("Walk-off game winner") > -1 && track.indexOf(">14 votes<") > -1 && track.indexOf(">14 votes<") < track.indexOf(">6 votes<"), "B(1): →265: the feed's first card is the live leader — name, title and the count on its Vote button, nothing hard-coded");
  assert(!track.includes("leads with") && !track.includes("Win a homepage feature"), "B(1): →265: no standing line and no prize restatement anywhere in the feed — the banner is the single announcement");
  assert($id("homePrizeBanner261").textContent === "🏆 HYPE OF THE MONTH · NOVEMBER 2026 — Enter to Win Free Swag", "B(1): the banner below the feed still announces the prize (Emil's exact line, month from the period)");
}
// B2: the teaser carries the tag; opening still works.
sb.d100.daily = { available: true, practice: false, a: P71, b: P51, yourPick: null, split: null };
run("renderHomeBattle230()");
{
  const tz = $id("homeBattleBody230").innerHTML;
  assert(tz.includes('class="hb255-fun263"') && tz.includes("Just for fun"), "B(4): the teaser's first paint carries the 'Just for fun' tag");
  run("homeBattleOpen255()");
  assert($id("homeBattleBody230").innerHTML.includes("hb230-card"), "B(4): the tap still opens the full battle in place (behavior unchanged)");
}

// ---------- shared browser boot ----------
const { DatabaseSync } = await import("node:sqlite");
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "C/D: the headless Chromium shell is available");
async function boot(port, dir) {
  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-263", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on " + port);
}

// ---------- C. homepage on the synthetic fixture ----------
{
  const PORT = 4263;
  const dir = fs.mkdtempSync("/tmp/hh-r263-home-");
  let child = await boot(PORT, dir);
  child.kill("SIGKILL"); await wait(400);
  const period = new Date().toISOString().slice(0, 7);
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  const posterSrc = fs.readdirSync(path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-11-28", "uploads")).filter((f) => /^poster-.*\.jpg$/.test(f)).sort();
  const db = new DatabaseSync(path.join(dir, "highlighthype.db"));
  const votesWanted = [12, 9, 7, 5, 3, 1];
  const names = ["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot"];
  for (let n = 1; n <= 6; n++) {
    const id = 900 + n;
    if (posterSrc[n - 1]) fs.copyFileSync(path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-11-28", "uploads", posterSrc[n - 1]), path.join(dir, "uploads", `poster-${id}.jpg`));
    db.prepare("INSERT INTO highlights (id, title, sport, player_name, media_kind, media_url, status, is_sample, poster_url) VALUES (?,?,?,?,?,?,?,?,?)")
      .run(id, "Fixture Play " + n, "baseball", names[n - 1], "file", `/uploads/probe263-${id}.mp4`, "approved", 0, `/uploads/poster-${id}.jpg`);
    db.prepare("INSERT INTO contest_entries (highlight_id, period) VALUES (?,?)").run(id, period);
    // The server's monthly count reads votes.created_at — seed
    // it like the real vote path does (the R255 fixture's
    // count-less rows are why no older suite asserts a count).
    for (let v = 0; v < votesWanted[n - 1]; v++)
      db.prepare("INSERT INTO votes (highlight_id, voter_token, period, created_at) VALUES (?,?,?,datetime('now'))").run(id, `probe263-voter-${id}-${v}`, period);
  }
  db.close();
  child = await boot(PORT, dir);
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await page.waitForSelector("#homeBattle230:not([hidden])", { timeout: 30000 });
    await page.waitForSelector("#homeLbRows230 .fame-row", { timeout: 30000 });
    await page.waitForTimeout(1200);
    const S = await page.evaluate(() => {
      /* →265: the chain starts at the Swipe Feed (the #top
         anchor rides inside it now); the Featured reads are
         replaced by the feed's first card + the banner's new
         home below the dots. */
      const ids = ["homeFeed265", "homeLb230", "homeMore230", "plays", "merchTeaser125", "homeBattle230"];
      const els = ids.map((id) => document.getElementById(id));
      let inOrder = true;
      for (let i = 1; i < els.length; i++)
        if (!(els[i - 1].compareDocumentPosition(els[i]) & Node.DOCUMENT_POSITION_FOLLOWING)) inOrder = false;
      const foot = document.querySelector("footer");
      const battleAfterHf = !!(els[5].compareDocumentPosition(els[4]) & Node.DOCUMENT_POSITION_PRECEDING);
      const footerAfterBattle = !!(els[5].compareDocumentPosition(foot) & Node.DOCUMENT_POSITION_FOLLOWING);
      const feed = document.getElementById("homeFeed265");
      const firstCard = feed.querySelector(".hfeed265-card");
      const banner = document.getElementById("homePrizeBanner261");
      const dots = document.getElementById("homeFeedDots265");
      const guideBtn = [...foot.querySelectorAll("button, a")].find((el) => el.textContent.trim() === "Posting guidelines");
      return {
        inOrder, battleAfterHf, footerAfterBattle,
        leaderText: firstCard ? (firstCard.querySelector(".hfeed265-title .who").textContent.trim() + " · " + firstCard.querySelector(".feat-vote-count134").textContent.trim()) : null,
        feedPrizeText: feed.textContent.includes("Win a homepage feature"),
        bannerText: banner ? banner.textContent.trim() : null,
        bannerBelowDots: !!(banner && dots && (dots.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING) && !!banner.closest("#homeFeed265")),
        strip: !!document.getElementById("boardUnder") || !!document.getElementById("seeAllRow"),
        finalSec: !!document.querySelector(".final.view-home"),
        trustSec: !!document.querySelector(".trust.view-home"),
        brandText: document.body.textContent.includes("Every Athlete Has a Moment") || document.body.textContent.includes("The Hype Generation"),
        endcard: !!document.querySelector("#homeMoreGrid230 .hm252-endcard"),
        postBtn: !!document.getElementById("postPlayBtn"),
        guideInFooter: !!guideBtn,
        teaserFun: (document.querySelector("#homeBattleBody230 .hb255-fun263") || {}).textContent || null,
      };
    });
    assert(S.inOrder && S.battleAfterHf && S.footerAfterBattle, "C: →265: the rendered order is Swipe Feed → Leaderboard → More Highlights → board → Hype Frame → battle → footer (was: hero → Featured → …) — →275 (Emil 2026-11-29): the restored trust band rides between the battle and the footer; the battle→footer relation this asserts still holds");
    assert(S.leaderText === "Alpha · 12 votes", `C(1): →265: the feed's first card is the live leader with its count on the Vote button (got: "${S.leaderText}"; was: the Featured card's standing line "Alpha leads with 12 votes")`);
    assert(S.feedPrizeText === false, "C(1): →265: no prize restatement anywhere inside the feed section");
    assert(/HYPE OF THE MONTH/.test(S.bannerText || "") && /Enter to Win Free Swag/.test(S.bannerText || "") && S.bannerBelowDots, "C(1): →265: the banner stands inside the feed section below the dots as the single prize announcement (was: above the Featured card)");
    assert(S.strip === false && S.endcard === true, "C(2): the second strip is absent from the live page; the rail's end card (the first door) is present");
    assert(S.guideInFooter === true, "C(2): Posting guidelines is reachable from the footer");
    await page.locator("footer .foot-guidelines263").click();
    await page.waitForTimeout(600);
    const modal = await page.evaluate(() => { const m = document.getElementById("guidelinesModal"); return { hidden: m.hidden, text: m.textContent.trim().slice(0, 60) }; });
    assert(modal.hidden === false && modal.text.length > 10, "C(2): a real tap on the footer entry opens the guidelines modal (same destination as the old strip row)");
    await page.evaluate(() => { const m = document.getElementById("guidelinesModal"); if (window.closeGuidelines) closeGuidelines(); else m.hidden = true; });
    assert(S.finalSec === false && S.postBtn === true, "C(3): the upload section is absent; the header + Post a Play entry is present");
    assert(S.trustSec === true && S.brandText === true, "C(5): the brand statements block is absent from the homepage — →275 RESTORED-BY-ASK (Emil 2026-11-29): the block renders on the live page again");
    assert((S.teaserFun || "").trim() === "Just for fun", "C(4): the battle teaser (below the Hype Frame card) carries the 'Just for fun' tag");
    await page.locator("#homeBattleBody230 .hb255-teaser").click();
    await page.waitForSelector("#homeBattleBody230 .hb230-card", { timeout: 20000 });
    assert(true, "C(4): tapping the moved teaser still opens the full battle in place");
  } finally {
    await browser.close();
    child.kill("SIGKILL");
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---------- D. studio on the backup fixture ----------
{
  const BACKUP = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-11-28");
  const PORT = 4264;
  const dir = fs.mkdtempSync("/tmp/hh-r263-studio-");
  let child = await boot(PORT, dir);
  child.kill("SIGKILL"); await wait(400);
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  const src = new DatabaseSync(path.join(BACKUP, "highlighthype.db"), { readOnly: true });
  const rows = {};
  for (const id of [71, 75, 31]) {
    rows[id] = src.prepare("SELECT * FROM highlights WHERE id=?").get(id);
    for (const f of [rows[id].media_url, rows[id].poster_url, rows[id].stream_url]) {
      if (!f) continue;
      const name = path.basename(String(f).split("?")[0]);
      const from = path.join(BACKUP, "uploads", name);
      if (fs.existsSync(from)) fs.copyFileSync(from, path.join(dir, "uploads", name));
    }
  }
  src.close();
  const db = new DatabaseSync(path.join(dir, "highlighthype.db"));
  const cols = Object.keys(rows[71]);
  const ins = db.prepare(`INSERT INTO highlights (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`);
  for (const id of [71, 75, 31]) { const r = rows[id]; ins.run(...cols.map((c) => r[c])); }
  db.close();
  child = await boot(PORT, dir);
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await mob.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await mob.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await mob.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
    await mob.evaluate(() => window.openHypeFrame(71));
    await mob.waitForFunction(() => { const s = document.querySelector("#hfGarmentImg206"); return !!s && s.naturalWidth > 0; }, null, { timeout: 30000 });
    await mob.waitForTimeout(500);
    const M = await mob.evaluate(() => {
      const R = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
      const stage = R("#hfGarmentStage206");
      return {
        sideRow: !!document.querySelector("#hfStageSide260"),
        stage, flip: R("#hfGarmentFlip206"), card: R("#hfSideCard260"), pane: R(".hf-pane260"),
        stageSrc: document.querySelector("#hfGarmentImg206").getAttribute("src"),
        thumbSrc: document.querySelector("#hfThumbImg260").getAttribute("src"),
        cap: document.querySelector("#hfThumbCap260").textContent.trim(),
        stageToPane: stage ? Math.round(document.querySelector(".hf-pane260").getBoundingClientRect().top - stage.bottom) : null,
      };
    });
    assert(M.sideRow === false, "D(P2): no separate front/back row element exists on the phone studio");
    assert(M.stage && M.flip && M.flip.x >= M.stage.x && M.flip.right <= M.stage.right && M.flip.y >= M.stage.y && M.flip.y < M.stage.y + 60, "D(P2): the Front/Back toggle is a compact pill overlaid at the stage's top-right");
    assert(M.card && M.card.right <= M.stage.right && M.card.bottom <= M.stage.bottom + 2 && M.card.h >= 84 && M.card.h <= 96, `D(P2): the other-side card is a small overlay at the stage's bottom-right (${M.card ? M.card.h : "?"}px tall, inside the 84–96 band)`);
    assert(M.stageToPane !== null && M.stageToPane <= 24, `D(P2): the overlays add ZERO height — the controls pane follows the stage directly (${M.stageToPane}px seam; the R262 side row cost 190px stage→pane)`);
    assert((M.stageSrc || "").includes("hf-sample-hoodie-brush279-blue.jpg?v=284") && (M.thumbSrc || "").includes("hf-sample-front262.jpg") && M.cap === "Front", "D(P2): the stage + card still wear the fixed R262 samples (back stage, front card, 'Front' caption) — →264 REMOVED-BY-SPEC (Emil 2026-11-29: the stage follows the style pick): the back stage is now the preselected Brush style's supplied hoodie; the front card stands — →279 (Emil 2026-11-30: the stage follows the lettering color): the back sample is Brush in flat Blue (the standing selection)");
    // Swap both ways — pill first, then the card.
    await mob.locator('#hfGarmentFlip206 [data-hf-garment-view="front"]').click();
    await mob.waitForTimeout(400);
    const S1 = await mob.evaluate(() => ({
      stage: document.querySelector("#hfGarmentImg206").getAttribute("src"),
      thumb: document.querySelector("#hfThumbImg260").getAttribute("src"),
      cap: document.querySelector("#hfThumbCap260").textContent.trim(),
      pressed: document.querySelector('#hfGarmentFlip206 [data-hf-garment-view="front"]').getAttribute("aria-pressed"),
    }));
    assert((S1.stage || "").includes("hf-sample-front262.jpg") && (S1.thumb || "").includes("hf-sample-hoodie-brush279-blue.jpg?v=284") && S1.cap === "Back" && S1.pressed === "true", "D(P2): the pill swap works — stage wears the front sample, the card flips to the back sample + 'Back' caption — →264 REMOVED-BY-SPEC (Emil 2026-11-29): the card's back sample is the current style's supplied hoodie (Brush here) — →279 (Emil 2026-11-30: the stage follows the lettering color): the back sample is Brush in flat Blue (the standing selection)");
    await mob.locator("#hfSideCard260").click();
    await mob.waitForTimeout(400);
    const S2 = await mob.evaluate(() => ({
      stage: document.querySelector("#hfGarmentImg206").getAttribute("src"),
      cap: document.querySelector("#hfThumbCap260").textContent.trim(),
    }));
    assert((S2.stage || "").includes("hf-sample-hoodie-brush279-blue.jpg?v=284") && S2.cap === "Front", "D(P2): tapping the small card swaps back — stage wears the back sample again — →264 REMOVED-BY-SPEC (Emil 2026-11-29): the back sample is the current style's supplied hoodie (Brush here) — →279 (Emil 2026-11-30: the stage follows the lettering color): the back sample is Brush in flat Blue (the standing selection)");
    // Stage invariance under edits (the R262 rule stands).
    await mob.locator('#hfStyleCards256 [data-hf-style256="varsity"]').click();
    await mob.locator('#hfLetters256 [data-hf-letter256="Gold"]').click();
    await mob.locator("#hfName").fill("ZEKE");
    await mob.waitForTimeout(400);
    const S3 = await mob.evaluate(() => document.querySelector("#hfGarmentImg206").getAttribute("src"));
    assert((S3 || "").includes("hf-sample-hoodie-varsity279-gold.jpg?v=284"), "D(P2): the stage stays the fixed R262 sample under style / color / name edits — →264 REMOVED-BY-SPEC (Emil 2026-11-29): the style pick repaints the stage to Varsity's supplied hoodie; the lettering / name edits then hold it there (invariance narrowed, not repealed) — →279 REMOVED-BY-SPEC (Emil 2026-11-30: the stage follows the lettering color): the edits DO repaint — Varsity in flat Gold after the Gold pick; the name edit alone would not");
    await mob.close();
    // Desktop: the same overlay treatment.
    const desk = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await desk.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await desk.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await desk.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
    await desk.evaluate(() => window.openHypeFrame(71));
    await desk.waitForFunction(() => { const s = document.querySelector("#hfGarmentImg206"); return !!s && s.naturalWidth > 0; }, null, { timeout: 30000 });
    await desk.waitForTimeout(500);
    const D2 = await desk.evaluate(() => {
      const R = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
      return { sideRow: !!document.querySelector("#hfStageSide260"), stage: R("#hfGarmentStage206"), flip: R("#hfGarmentFlip206"), card: R("#hfSideCard260") };
    });
    assert(D2.sideRow === false && D2.stage && D2.flip && D2.card && D2.flip.right <= D2.stage.right && D2.card.bottom <= D2.stage.bottom + 2 && D2.card.h >= 84 && D2.card.h <= 96, "D(P2): desktop gets the same treatment — no side column; pill + small card overlay the stage");
    await desk.close();
  } finally {
    await browser.close();
    child.kill("SIGKILL");
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\ntest-r263: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

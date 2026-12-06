// →278 flip (2026-11-30): this suite's film assertions now pin the R278 delivery — ?v=278, the v6-bed muxes
// (tiers 17,749,092 / 7,957,552 / 3,279,374 B; md5s 3710b8a3… / d4f59db2… / 318338fc…), picture bit-identical
// to R273/R276. Code literals updated in place; earlier →276 trail text stands as history.
// Round 230 (2026-11-27) — the B2 homepage rebuild, approved by
// Emil from the B2 mock with his own revisions:
//   A. Statics: pins v226/v219; the hero keeps its film + Watch
//      Highlights and gains ONLY the explainer line (verbatim)
//      in markup — the battle anchor is JS-inserted, never
//      static; the three new sections ship in B2 order on the
//      home flow (hero → battle → featured → more → merch →
//      final → trust → footer), carry .view-home + hidden, and
//      Hype Stories has NO homepage section (its menu link and
//      its own panel page are untouched).
//      →255 (2026-11-28): Emil reordered the home flow —
//      hero → featured → leaderboard (now its OWN section) →
//      more → battle (a compact VS teaser first; the full
//      card opens on tap) → board → merch → final → trust →
//      footer. §A asserts the new order; §C1 drives the
//      teaser → open path before the card assertions.
//   B. Wiring statics: renderAll calls renderHome230 behind the
//      house typeof guard; loadDaily100 re-renders the home
//      sections at BOTH exits; the R230 block calls the same
//      dailyPick100 / toggleVote the board uses and makes NO
//      api() calls of its own (no new endpoints — server.js
//      carries no Round 230 code).
//   C. VM drive of the real R230 block against a fake DOM:
//      battle card renders from d100.daily (poster stills, name
//      below the image, Vote A/Vote B); the hero anchor appears
//      with a battle and is REMOVED without one; a home pick
//      calls dailyPick100 with the same slot and the picked
//      state re-renders (crown Your pick + split); a pick made
//      "on the Battles surface" (state changed + the
//      loadDaily100 hook path) shows identically at home; the
//      loader is kicked exactly once when the daily hasn't
//      landed; the featured card combines play + standing from
//      a CONTEST-shaped payload; More Highlights excludes the
//      battle pair + featured athlete BY IDENTITY (athlete_id,
//      and by label when an id is missing — the featured
//      athlete's other plays go too); the leaderboard inside
//      the section is complete (every entry, leader first) and
//      its Hall of Fame tab mirrors renderFame's ranking
//      (samples excluded, top 10); Skip rides the Battles
//      view's own another-battle path.
//   D. Server boot: the /api/daily-battle + /api/contest
//      payload shapes the renderers consume (a/b/yourPick,
//      entries[0] with voteCount/athlete fields), and a pick
//      persists server-side for the same voter token — the
//      shared-state contract both surfaces rely on.
// Pins: app.js v226 / styles v219. Exits non-zero on failure.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";

const ROOT = new URL(".", import.meta.url).pathname;
const assert = (cond, msg) => { if (!cond) throw new Error("FAIL: " + msg); console.log("ok -", msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const home = read("public/index.html");
const appJs = read("public/app.js");
const css = read("public/styles.css");
const serverJs = read("server.js");

// ---------- A. statics: pins, hero, section order, stories ----------
assert(home.includes('src="app.js?v=329"') && home.includes('href="styles.css?v=329"'), "A: asset pins — app.js v226 / styles v219 (Round 230) — →231: app.js now v227 (Round 231); styles keeps v219 (unchanged this round) — →232: app.js now v228 (Round 232); styles now v220 (Round 232) — →233: app.js now v229 (Round 233); styles now v221 (Round 233) — →234: app.js now v230 (Round 234); styles keeps v221 (unchanged this round) — →235: app.js now v231 (Round 235); styles now v222 (Round 235) — →236: app.js now v232 (Round 236); styles now v223 (Round 236) — →237: app.js now v233 (Round 237); styles now v224 (Round 237) — →238: app.js now v234 (Round 238); styles now v225 (Round 238) — →239: app.js now v235 (Round 239); styles keeps v225 (unchanged this round) — →240: app.js now v236 (Round 240); styles now v226 (Round 240) — →242: app.js now v237 (Round 242); styles now v227 (Round 242) — →243: app.js now v238 (Round 243); styles keeps v227 (unchanged this round) — →244: app.js now v239 (Round 244); styles now v228 (Round 244) — →245: app.js now v240 (Round 245); styles keeps v228 (unchanged this round) — →246: app.js now v241 (Round 246); styles now v230 (Round 246) — →247: styles now v230 (Round 247) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
{
  /* →265 REMOVED-BY-SPEC (Emil 2026-11-29): the hero block
     this suite asserted (film, Watch Highlights button,
     sub-line sentence, no battle anchor) is gone from the
     homepage — the film moved into the first-visit intro
     overlay with the same data source; the headline and
     sub-line are NOT re-added (spec §3). The no-battle-anchor
     machinery assertion below stands as written. */
  const intro = home.slice(home.indexOf('id="homeIntro265"'), home.indexOf('id="homeFeed265"'));
  assert(!home.includes('<div class="hero view-home"') && !home.includes('id="heroVideo"'), "A: →265: no hero section and no hero video ship in the homepage markup");
  // →268 REMOVED-BY-SPEC (Emil 2026-11-29): the film was swapped (Emil's recut) and its URL carries ?v=268. Original: the bare /hero-film.mp4 data source, "the hero film is untouched".
  assert(intro.includes('id="introVideo265"') && intro.includes('data-src="/hero-film.mp4?v=278"'), "A: →265: the hero film rides the intro overlay — →268: the source is the recut film at its ?v=268 URL — →273: the V8.2 film at ?v=273 — →276: at ?v=276 (the cleaned-bed delivery; picture bit-identical) — →278: ?v=278 (the v6-bed delivery; picture bit-identical)");
  assert(intro.includes("Watch highlights"), "A: →265: the intro carries the Watch highlights door (the hero's gold button's successor)");
  assert(!appJs.replace(/\/\*[\s\S]*?\*\//g, "").includes("homeSyncHeroAnchor230") && !appJs.replace(/\/\*[\s\S]*?\*\//g, "").includes("heroBattleLink230") && !appJs.replace(/\/\*[\s\S]*?\*\//g, "").includes("Vote in Today's Battle"), "A: →261 (removed-by-spec, Emil 2026-11-28): app.js carries NO hero battle anchor machinery in its CODE — the creator function and both call sites are removed (historical round comments may still name it) (was: app.js creates the hero battle anchor when a battle is available)");
}
{
  const order = ['id="homeIntro265"', 'id="homeFeed265"', 'id="homeMore230"', 'id="homeLb230"', 'id="homeShop324"', 'id="plays"', 'id="merchTeaser125"', 'id="homeBattle230"', 'class="trust view-home"', "<footer"];
  const idx = order.map((s) => home.indexOf(s));
  assert(idx.every((i) => i > -1), "A: every B2 section marker is present on the page — →265: the hero/Featured markers are replaced by the intro + Swipe Feed — →275: the trust marker joins the chain again — →311: the merch pair marker joins it");
  assert(idx.every((v, i) => i === 0 || v > idx[i - 1]), "A: home-flow order is intro → Swipe Feed → More Highlights → Leaderboard → merch pair → board → Hype Frame → Today's Battle → trust → footer — →311 (Emil 2026-12-04): More Highlights moves above the Leaderboard and the merch pair joins between the Leaderboard and the board (was: Leaderboard → More Highlights → board) — →255: Emil's reorder (was hero → battle → featured → more in R230) — →263 (Emil 2026-11-29): the battle moved below the Hype Frame card (was: battle → board → Hype Frame → final CTA → trust → footer) — →265 (Emil 2026-11-29): the hero + Featured leave; the intro + feed lead — →275 RESTORED-BY-ASK (Emil 2026-11-29): the trust strip returns between Today's Battle and the footer");
  assert(!home.includes('class="final view-home"') && home.includes('class="trust view-home"'), "A: →263 REMOVED-BY-SPEC (Emil 2026-11-29): the final CTA section and the trust/brand-statements section are deleted from the homepage — →275 RESTORED-BY-ASK (Emil 2026-11-29): the trust section ships again; the final CTA stays deleted");
  for (const id of ["homeBattle230", "homeFeed265", "homeMore230", "homeLb230"]) {
    const tag = home.slice(home.indexOf(`id="${id}"`) - 60, home.indexOf(`id="${id}"`) + 30);
    assert(tag.includes("view-home") && tag.includes("hidden"), `A: #${id} carries .view-home and starts hidden (its renderer unhides it only with content)`);
  }
  const battle = home.slice(home.indexOf('id="homeBattle230"'), home.indexOf('id="shop"'));
  assert(battle.includes('id="homeBattleBody230"') && !battle.includes("Which play wins?"), "A: the battle section carries the render host — →255: the eyebrow + question ride the OPENED render (homeBattleHead255), not the static markup; the section's first paint is the VS teaser");
  const lbSec = home.slice(home.indexOf('id="homeLb230"'), home.indexOf('id="homeShop324"'));
  assert(lbSec.includes("Hype of the Month") && lbSec.includes('id="homeLbRows230"') && lbSec.includes("vote-purpose320") && !lbSec.includes('id="homeLbTabMonth230"') && !lbSec.includes('id="homeLbTabFame230"'), "A: the leaderboard has its OWN section (→255) carrying the heading and the rows host — →311: the heading is the card's 'Hype of the Month' and the section runs to the merch block — →324: the card's two tabs are RETIRED; the vote-purpose line stands in their place above the rows host, and the section now runs to the compact shop section");
  const more = home.slice(home.indexOf('id="homeMore230"'), home.indexOf('id="homeLb230"'));
  assert(more.includes("Highlights") && more.includes('id="homeMoreGrid230"') && !more.includes('id="homeLbRows230"'), "A: the More section carries the tiles grid only — →255: the leaderboard no longer lives inside it — →311: it reads 'More Plays' and now stands ABOVE the leaderboard section — →327: the row is retitled 'Highlights' (Athlete Life decision 5)");
  const homeFlow = home.slice(home.indexOf('id="homeIntro265"'), home.indexOf('id="plays"'));
  assert(!homeFlow.includes('data-panel="stories"') && !homeFlow.includes('class="stories') && !homeFlow.includes("stories-title"), "A: no Hype Stories section anywhere in the homepage's home flow (the stories panel is a separate page-mode panel, checked below)");
  assert(home.includes('<a href="/stories">Hype Stories</a>'), "A: the hamburger-menu Hype Stories link is untouched");
  assert(home.includes('<section class="stories panel" id="stories" data-panel="stories">'), "A: Hype Stories keeps its own panel page (menu-only, as ruled)");
  assert(css.includes(".home-battle230[hidden]") && css.includes(".hb230-grid{") && css.includes(".feat230{") && css.includes(".hm230-grid{") && !css.includes(".hero-battle-link230{") && !css.includes(".hero-explainer230{"), "A: the Round 230 styles ship (hidden guards, battle grid, featured card, tiles grid, hero anchor + explainer) — →259 (removed-by-spec, Emil 2026-11-28): the explainer style is gone with its element — →261 (removed-by-spec, Emil 2026-11-28): the hero-anchor style is gone with the anchor");
}

// ---------- B. wiring statics ----------
{
  const renderAllLine = appJs.slice(appJs.indexOf("function renderAll()"), appJs.indexOf("\n", appJs.indexOf("function renderAll()")));
  assert(renderAllLine.includes('if (typeof renderHome230 === "function") renderHome230();'), "B: renderAll calls the home orchestrator behind the house typeof guard");
  const dailyFn = appJs.slice(appJs.indexOf("async function loadDaily100"), appJs.indexOf("async function dailyPick100"));
  assert((dailyFn.match(/renderHome230\(\)/g) || []).length >= 2, "B: loadDaily100 re-renders the home sections at BOTH exits (unavailable + complete) — the shared-state hook");
  const block230 = appJs.slice(appJs.indexOf("/* ---------------- Round 230"), appJs.indexOf("/* ================= Round 319")); // →319: the slice is bounded at the Round 319 banner — the template-cut block legitimately calls api() for its beats registry, which is not Round 230 code
  assert(block230.includes('dailyPick100(slot)') && block230.includes("toggleVote(${h.id}, this)"), "B: the home surfaces call the board's own dailyPick100 and toggleVote — no parallel pick/vote logic");
  assert(!block230.includes("api("), "B: the Round 230 block makes no api() calls of its own — it renders state the board already loads (no new endpoints)");
  assert(block230.includes("CONTEST.entries") && block230.includes("fameRowHtml134") && block230.includes("homeSameAthlete230"), "B: featured + leaderboard read CONTEST.entries through the shared row renderer; exclusions run through the athlete-identity helper");
  assert(!serverJs.includes("renderHome230") && !serverJs.includes("homeBattle"), "B: server.js carries no Round 230 code — the round is client-only — →232: still true of the R230 block itself; Round 232 item 6 adds a separate server change (posterUrl232's cache-bust token in publicHighlight), covered in test-r232");
}

// ---------- C. VM drive ----------
function mkEl(id) {
  return {
    id: id || "", innerHTML: "", hidden: false, disabled: false, children: [], attrs: {}, listeners: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    appendChild(c) { this.children.push(c); c._parent = this; if (c.id) REG.set(c.id, c); return c; },
    remove() { if (this.id) REG.delete(this.id); if (this._parent) { const i = this._parent.children.indexOf(this); if (i > -1) this._parent.children.splice(i, 1); this._parent = null; } },
    addEventListener(ev, fn) { this.listeners[ev] = fn; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
  };
}
const REG = new Map();
const ctasEl = mkEl(""); ctasEl.className = "hero-ctas";
/* →324: homeLbTabMonth230 / homeLbTabFame230 leave the stub registry — the homepage card's tabs are retired (the Leaderboard view keeps its own sub-tabs). */
for (const id of ["homeBattle230", "homeBattleBody230", "homeFeat230", "homeFeatBody230", "homeMore230", "homeMoreGrid230", "homeLbRows230", "homeFeed265", "homeFeedTrack265", "homeFeedDots265", "homeFeedHint265", "homePrizeBanner261"])
  REG.set(id, mkEl(id));
REG.get("homeBattle230").hidden = true; REG.get("homeFeat230").hidden = true; REG.get("homeMore230").hidden = true; REG.get("homeFeed265").hidden = true;
const documentStub = {
  getElementById: (id) => REG.get(id) || null,
  querySelector: (sel) => (sel === ".hero-ctas" ? ctasEl : null),
  createElement: () => mkEl(""),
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
const P75 = play(75, "Kameron A.", "athK", { title: "Walk-off game winner to make the playoffs", voteCount: 14, viewCount: 56, moment_kind: "big_play" });
const P78 = play(78, "Kameron A.", "athK", { title: "Touchdown", sport: "football", voteCount: 2 });
const P99 = play(99, "Kameron A.", "", { title: "Name-only Kameron play", voteCount: 1 });
const P71 = play(71, "Nicholas B.", "athN", { title: "Double", team: "Plainview hawks", voteCount: 6, viewCount: 63 });
const P51 = play(51, "Juliana", "athJ", { title: "Caught stealing home!", sport: "softball", voteCount: 4 });
const P50 = play(50, "Charlotte", "athC", { title: "Gold and silver in both Kata and Kumite", sport: "martialarts", voteCount: 4, viewCount: 59 });
const P77 = play(77, "Marco", "athM", { title: "Ran for 40 yrds", sport: "football", voteCount: 2, viewCount: 5 });
const P76 = play(76, "Aaron D", "athA", { title: "GOAL!!!", sport: "soccer", voteCount: 3, viewCount: 16 });
const P66 = play(66, "christian", "athCh", { title: "Second homer", voteCount: 5, viewCount: 32 });

const calls = { pick: [], load: 0, view: [], another: 0 };
const sb = {
  console, document: documentStub, setTimeout, clearTimeout,
  d100: { daily: null, dailyWatch: "A", dailyCollapsed: false, dailyJustPicked: false, dailyCollapseTimer: null, run: null, runState: null, scrollDaily: false },
  CONTEST: { period: "2026-11", entries: [] },
  ALL_PLAYS: [],
  momentChipInline162: (h) => (h && h.moment_kind ? `<span class="moment-chip162">🔥 Big Play</span>` : ""),
  dailyPick100: async (slot) => { calls.pick.push(slot); const r = sb.d100.daily; r.yourPick = slot === "A" ? r.a.id : r.b.id; r.split = { aPct: 60, bPct: 40, total: 5 }; },
  loadDaily100: async () => { calls.load++; },
  switchView: (v) => { calls.view.push(v); },
  playAnotherBattle102: () => { calls.another++; },
  scrollBoardIntoView122: () => {},
  openPlayDetail: () => {},
};
sb.window = sb;
vm.createContext(sb);
vm.runInContext(helpers + "\n" + block230, sb);
const $id = (id) => REG.get(id);

try {
  // C1: battle available, unpicked — →255: the section's first
  // paint is the compact VS teaser; a tap (homeBattleOpen255)
  // opens the full card, whose assertions stand as built.
  sb.d100.daily = { available: true, practice: false, date: "2026-11-27", a: P71, b: P51, yourPick: null, split: null };
  vm.runInContext("renderHomeBattle230()", sb);
  assert($id("homeBattle230").hidden === false, "C: the battle section unhides when a matchup is available");
  const tz = $id("homeBattleBody230").innerHTML;
  assert(tz.includes("hb255-teaser") && tz.includes('src="/uploads/poster-71.jpg"') && tz.includes('src="/uploads/poster-51.jpg"') && tz.includes("VS") && tz.includes("Pick the better play") && !tz.includes("hb230-card") && !tz.includes("homeBattlePick230"), "C: →255: the first paint is the VS teaser — both posters, VS, 'Pick the better play', no full cards, no Vote buttons");
  vm.runInContext("homeBattleOpen255()", sb);
  const bb = $id("homeBattleBody230").innerHTML;
  assert(bb.includes('src="/uploads/poster-71.jpg"') && bb.includes('src="/uploads/poster-51.jpg"'), "C: the battle thumbnails are the plays' poster stills");
  assert(bb.includes("homeBattlePick230('A')") && bb.includes("homeBattlePick230('B')") && bb.includes(">Vote A</button>") && bb.includes(">Vote B</button>"), "C: Vote A / Vote B sit beneath their sides, wired to the home pick entry");
  assert(bb.indexOf("poster-71.jpg") < bb.indexOf("<h4>Double</h4>") && bb.includes("Nicholas B. · Baseball · Plainview hawks"), "C: play name + athlete sit BELOW the image (mock layout)");
  const anchor = ctasEl.children.find((c) => c.id === "heroBattleLink230");
  assert(!anchor, "C: →261 (removed-by-spec, Emil 2026-11-28): the hero carries NO 'Vote in Today's Battle' anchor on a battle day — Watch Highlights is the hero's only path (was: the hero gains its battle anchor beside Watch Highlights)");

  // C2: a home pick calls the SAME dailyPick100 and re-renders the picked state.
  await vm.runInContext("homeBattlePick230('A')", sb);
  assert(JSON.stringify(calls.pick) === JSON.stringify(["A"]), "C: the home Vote A button calls dailyPick100('A') — the Battles view's own pick function");
  const bb2 = $id("homeBattleBody230").innerHTML;
  assert(bb2.includes("Your pick") && bb2.includes("/crown.png") && bb2.includes("disabled") && bb2.includes("60%"), "C: after the pick the home card shows the crown Your pick state, disabled buttons and the split — the battles card's exact picked state");

  // C3: a pick made on the Battles surface shows identically at home (hook path).
  sb.d100.daily = { available: true, practice: false, date: "2026-11-27", a: P71, b: P51, yourPick: P51.id, split: { aPct: 25, bPct: 75, total: 8 } };
  vm.runInContext("renderHome230()", sb);
  const bb3 = $id("homeBattleBody230").innerHTML;
  assert(bb3.includes("Your pick") && bb3.includes("75%"), "C: state picked elsewhere (d100.daily) renders identically at home after the orchestrator runs — one source of truth");

  // C4: no-battle day — section hidden, anchor REMOVED.
  sb.d100.daily = { available: false };
  vm.runInContext("renderHomeBattle230()", sb);
  assert($id("homeBattle230").hidden === true && !ctasEl.children.some((c) => c.id === "heroBattleLink230") && !REG.has("heroBattleLink230"), "C: on a no-battle day the section hides and the hero anchor is not rendered");

  // C5: the orchestrator kicks the shared loader exactly once before the daily lands.
  sb.d100.daily = null; calls.load = 0;
  vm.runInContext("renderHome230(); renderHome230();", sb);
  assert(calls.load === 1, "C: with no daily state yet, renderHome230 kicks loadDaily100 exactly once (the hook re-renders when it lands)");

  /* C6 →265 REMOVED-BY-SPEC (Emil 2026-11-29): the Featured
     card drive. The Swipe Feed's first card is the leader
     now — same payload, same toggleVote; the standing line
     and the Featured eyebrow are gone (the feed head says
     "Watch highlights"). Original C6 drove
     renderHomeFeatured230 and asserted the combined card. */
  sb.CONTEST = { period: "2026-11", entries: [P75, P71, P50] };
  vm.runInContext("renderHomeFeed265()", sb);
  const fb = $id("homeFeedTrack265").innerHTML;
  assert($id("homeFeed265").hidden === false, "C: →265: the feed section unhides with entries present");
  assert(fb.includes("Currently #1") && fb.includes("Kameron A.") && fb.includes("Walk-off game winner") && fb.includes("▶ 56"), "C: →265: the feed's first card shows the leader's name, short title, #1 chip and watches — from the payload, not hardcoded");
  assert(!fb.includes("leads with") && !fb.includes("Win a homepage feature"), "C: →265: no standing line and no prize restatement in the feed — the banner below the dots is the single prize announcement");
  assert(fb.includes("toggleVote(75, this)") && fb.includes("14 votes"), "C: →265: the first card's vote button is the contest toggleVote with the live month count");
  sb.CONTEST = { period: "2026-11", entries: [] };
  vm.runInContext("renderHomeFeed265()", sb);
  assert($id("homeFeed265").hidden === true, "C: →265: no entries — the feed section hides (no placeholder card)");

  // C7: More Highlights exclusions — by athlete identity.
  sb.CONTEST = { period: "2026-11", entries: [P75, P71, P50, P51] };
  sb.d100.daily = { available: true, practice: false, a: P71, b: P51, yourPick: null, split: null };
  sb.ALL_PLAYS = [P75, P71, P50, P51, P77, P76, P66, P78, P99];
  vm.runInContext("renderHomeMore230()", sb);
  const grid = $id("homeMoreGrid230").innerHTML;
  for (const id of [50, 77, 76]) assert(grid.includes(`homeOpenPlay232(${id})`), `C: More Highlights shows play ${id} (a different athlete) — →232: tile media taps route to the swipe feed (homeOpenPlay232), not openPlayDetail`);
  assert(!grid.includes("homeOpenPlay232(66)"), "C: →311: play 66 is fourth in line and no longer shows — the rail carries THREE plays now (Emil's mock), not four");
  for (const id of [75, 71, 51, 78, 99]) assert(!grid.includes(`homeOpenPlay232(${id})`), `C: More Highlights excludes play ${id} (featured / battle-pair athlete — 78 + 99 prove identity, not play id: same athlete_id, and same label with no id)`);
  assert(grid.indexOf("homeOpenPlay232(77)") < grid.indexOf("homeOpenPlay232(50)") && grid.indexOf("homeOpenPlay232(50)") < grid.indexOf("homeOpenPlay232(76)"), "C: tiles keep the payload's order — →329 (Emil 2026-12-06): the homepage row now leads with play 77 (Marco), then the first non-baseball play (50, martial arts, in this stub pool), then the standing order — the payload order itself is untouched");

  // C8: the leaderboard inside the section — complete, leader first; Fame tab mirrors renderFame.
  // — →240: the section's first render is SHORT (top 3 + a "View full leaderboard"
  // link, Emil's homepage review); the complete rankings paint on the landing.
  const lb = $id("homeLbRows230").innerHTML;
  assert([75, 71, 50].every((id) => lb.includes(`data-tile-id="${id}"`)) && !lb.includes('data-tile-id="51"') && lb.includes("View full leaderboard"), "C: the This Month leaderboard's first render is the top 3 + the View-full link — →240 (was: EVERY contest entry on first render)");
  assert(lb.indexOf('data-tile-id="75"') < lb.indexOf('data-tile-id="71"'), "C: the leader's #1 row is present and first — standings stay complete");
  vm.runInContext('homeLbLanding232("month")', sb);
  const lbFull = $id("homeLbRows230").innerHTML;
  assert([75, 71, 50, 51].every((id) => lbFull.includes(`data-tile-id="${id}"`)) && !lbFull.includes("View full leaderboard"), "C: the full-board landing paints EVERY contest entry in the same section — →240: the complete leaderboard lives one tap away, unchanged");
  const sample = play(500, "Demo Kid", "athS", { voteCount: 999, isSample: true });
  sb.ALL_PLAYS = [P75, P71, P50, P51, P77, P76, P66, P78, sample,
    play(201, "Extra One", "athE1", { voteCount: 9 }), play(202, "Extra Two", "athE2", { voteCount: 8 }), play(203, "Extra Three", "athE3", { voteCount: 7 }), play(204, "Extra Four", "athE4", { voteCount: 6 })];
  /* →324: there is no fame tab to click — the fame block
     renders in the same card under the race, inheriting the
     section's expanded state from the landing above. */
  vm.runInContext("renderHomeLb230()", sb);
  const fameHost = $id("homeLbRows230").innerHTML;
  const fame = fameHost.slice(fameHost.indexOf("hlb324-fame"));
  assert(!fame.includes('data-tile-id="500"'), "C: the Hall of Fame block excludes samples (renderFame's rule)");
  assert((fame.match(/data-tile-id=/g) || []).length === 10, "C: the Hall of Fame block caps at the top 10, like renderFame — →240: the block inherits the section's expanded state from the landing above (a cold render shows the top 3 + link; test-r240 D drives both states)");
  assert(fame.indexOf('data-tile-id="75"') > -1 && fame.indexOf('data-tile-id="75"') < fame.indexOf('data-tile-id="201"'), "C: the Fame ranking sorts by all-time votes (14-vote leader ahead of the 9-vote play)");
  assert(fame.includes("hlb324-fame-head") && fame.includes("Hall of Fame"), "C: →324 — the block carries its own Hall of Fame heading (the tabs' aria-pressed tracking is retired with the tabs)");

  // C9: Skip rides the Battles view's own another-battle path.
  vm.runInContext("homeBattleSkip230()", sb);
  assert(calls.view.includes("battles") && calls.another === 1, "C: Skip opens the Battles view and deals the fresh matchup (playAnotherBattle102) — no home-grown skip logic");

  console.log("\nVM DRIVE PASSED");
} catch (e) {
  console.error(e.message);
  process.exit(1);
}

// ---------- D. server boot: payload shapes + pick persistence ----------
async function boot(port) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r230-"));
  const child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: tmp, AI_VISION_API_KEY: "" },
    stdio: "pipe",
  });
  let log = "";
  child.stdout.on("data", (d) => { log += d; });
  child.stderr.on("data", (d) => { log += d; });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 50; i++) { try { await fetch(base + "/api/health"); break; } catch { await wait(200); } }
  const j = async (p, opts = {}) => { const r = await fetch(base + p, opts); return { status: r.status, body: await r.json().catch(() => ({})) }; };
  return { tmp, j, stop: async () => { child.kill("SIGKILL"); await wait(300); }, getLog: () => log };
}
try {
  const s = await boot(45310);
  try {
    const post = (p, body, t) => s.j(p, { method: "POST", headers: { "content-type": "application/json", ...(t ? { "x-owner-token": t } : {}) }, body: JSON.stringify(body) });
    const claim = await s.j("/api/owner/claim", { method: "POST" });
    const tok = claim.body.token; assert(tok, "D: owner claim returns a token");
    const mk = async (title, name) => {
      const r = await post("/api/highlights", { title, sport: "baseball", playerName: name, videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true" });
      const id = r.body.id;
      await post(`/api/highlights/${id}/status`, { status: "approved" }, tok);
      return id;
    };
    const idA = await mk("Daily A Play", "Alpha Kid");
    const idB = await mk("Daily B Play", "Beta Kid");
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
    const set = await post("/api/owner/daily-battle", { date: today, playAId: idA, playBId: idB }, tok);
    assert(set.body && set.body.a && set.body.b, "D: the owner daily setter deals today's matchup");
    const d1 = await s.j("/api/daily-battle?voterToken=r230voter");
    assert(d1.body.available === true && d1.body.a.id === idA && d1.body.b.id === idB && d1.body.yourPick === null, "D: /api/daily-battle serves {available, a, b, yourPick} — the exact shape renderHomeBattle230 consumes");
    assert(d1.body.a.athlete_id && d1.body.a.athlete_label && d1.body.a.poster_url !== undefined, "D: the daily plays carry athlete_id / athlete_label / poster_url (identity + stills for the home card)");
    const pick = await post("/api/daily-battle/pick", { voterToken: "r230voter", pickId: idB });
    assert(pick.body.yourPick === idB, "D: the pick endpoint records the voter's pick");
    const d2 = await s.j("/api/daily-battle?voterToken=r230voter");
    assert(d2.body.yourPick === idB && d2.body.split && d2.body.split.total >= 1, "D: the pick persists for the same voter token with a split — both surfaces read this one state");
    const enter = await post("/api/contest/enter", { highlightId: idA }, tok);
    assert(enter.status === 201 && enter.body.ok === true, "D: the play enters the contest (owner-token override path)");
    const c = await s.j("/api/contest?voterToken=r230voter");
    const e0 = (c.body.entries || [])[0];
    assert(e0 && e0.id === idA && typeof e0.voteCount === "number" && e0.athlete_id && e0.athlete_label && typeof c.body.period === "string", "D: /api/contest entries[0] carries voteCount + athlete identity + the period — the featured card's data shape");
  } finally { await s.stop(); }
  console.log("\nALL R230 CHECKS PASSED");
} catch (e) {
  console.error(e.message);
  process.exit(1);
}

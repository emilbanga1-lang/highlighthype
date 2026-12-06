// →278 flip (2026-11-30): this suite's film assertions now pin the R278 delivery — ?v=278, the v6-bed muxes
// (tiers 17,749,092 / 7,957,552 / 3,279,374 B; md5s 3710b8a3… / d4f59db2… / 318338fc…), picture bit-identical
// to R273/R276. Code literals updated in place; earlier →276 trail text stands as history.
// Round 265 (2026-11-29) — Emil's C3 concept, approved after
// the intro/C3 mocks ("Let's do C3", 2026-11-29):
//   1. FIRST-VISIT FILM INTRO — a full-screen overlay plays
//      the hero film (the SAME asset set: hero-film.mp4 + the
//      Round 233 connection renditions + hero-poster.jpg; no
//      new video file) once per device. hhIntroSeen265 is set
//      the moment it shows. Skip is always visible; the film
//      ending dismisses it; the gold Watch highlights button
//      dismisses it; it starts muted with a visible sound
//      toggle; the page behind it does not scroll. It shows
//      ONLY on a plain homepage landing (the Round 261 test)
//      — never on deep links or sub-pages, and never again on
//      in-app view changes (it is evaluated once at boot).
//   2. HEADER REPLAY — "▶ Brand film" reopens the intro on
//      demand regardless of the flag: the header bar on wide
//      screens, the menu on phones. "+ Post a Play" and every
//      nav item stay.
//   3. The film HERO section leaves the homepage entirely.
//   4. The C3 SWIPE FEED is the new top section: one big
//      contest play at a time in CONTEST.entries order (the
//      leaderboard's order), leader first, every approved
//      contest play in the feed; real Vote buttons on
//      toggleVote; a drag/swipe NEVER votes (the Round 252
//      rule); a media tap opens the play in Watch via the
//      leaderboard's own list (homeLbOpenPlay243); a
//      "‹ Swipe for next ›" hint + position dots; NO loop —
//      an end card points at the leaderboard. The Featured
//      Play card is replaced by the feed. No fabricated
//      durations anywhere (the mock's invented "0:29" chip
//      does NOT ship).
//   5. Below the feed, the R263 order stands: banner
//      (directly under the feed) → Leaderboard → More
//      Highlights → board + strip → Hype Frame card →
//      Battle teaser → footer. The R261 top guard, the R263
//      fixes and the R264 studio are untouched.
// Layers: A. statics · B. VM drive (feed renderer + intro
//   controller against stub DOMs) · C. real Chromium on a
//   synthetic fixture (intro lifecycle, feed order, swipe,
//   drag-never-votes, a real vote, Watch open, section
//   order, deep-link/sub-page exclusion, menu + bar replay,
//   screenshots).
// Pins: app.js v258 / styles v247. server.js UNCHANGED.
// →266: pins now app.js v259 / styles v248 (Round 266); the
// position dots are real <button class="hfeed265-dot">
// elements (clickable), not <i> — the dot assertions below
// were flipped to the new markup, tagged →266.
// →267 (2026-11-29, Emil: "always show the hero video when
// we go to the site"): the once-per-device gating above is
// REVERSED — the intro shows on every plain homepage
// landing. The flag is still written when the intro shows
// but no longer read into the show decision. The
// suppression assertions below were flipped, tagged →267;
// pins now app.js v260 / styles v248 (styles unchanged).
// →268: pins now app.js v261 / styles v249 (Round 268); the
// A(1) film-URL assertion below was flipped to the ?v=268
// URLs, tagged →268 REMOVED-BY-SPEC (Emil 2026-11-29).
// Run: node test-r265.js — exits non-zero on failure.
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
const SHOTS = process.env.HH_SHOTS265 || "/tmp/hh-r265-shots";
fs.mkdirSync(SHOTS, { recursive: true });

// ---------- A. statics ----------
assert(home.includes('src="app.js?v=329"') && home.includes('href="styles.css?v=329"'), "A: asset pins — app.js v258 / styles v247 (Round 265) — →266: app.js now v259 (Round 266); styles now v248 (Round 266) — →267: app.js now v260 (Round 267); styles unchanged at v248 — →268: app.js now v261 (Round 268); styles now v249 (Round 268) — →269: app.js now v262 (Round 269); styles now v250 (Round 269) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
// (3) The hero is gone from the homepage DOM.
assert(!home.includes('class="hero view-home"') && !home.includes('id="heroVideo"') && !home.includes('id="heroMute"') && !home.includes('id="heroPlay233"'), "A(3): the film hero section is absent from the homepage — no hero element, no hero video, no hero chrome");
// (1) The intro overlay carries the hero's own asset set.
{
  const intro = home.slice(home.indexOf('id="homeIntro265"'), home.indexOf('id="homeFeed265"'));
  // →268 REMOVED-BY-SPEC (Emil 2026-11-29): the film files were swapped in place (Emil's recut) and every film URL now carries the ?v=268 cache-bust. Original: the four bare URLs.
  assert(intro.includes('id="introVideo265"') && intro.includes('data-src="/hero-film.mp4?v=278"') && intro.includes('data-src-lite="/hero-film-lite.mp4?v=278"') && intro.includes('data-src-mobile="/hero-film-mobile.mp4?v=278"') && intro.includes('poster="/hero-poster.jpg?v=278"'), "A(1): →268 — the intro reuses the hero film asset set (full/lite/mobile + the same poster), now the recut film riding ?v=268 URLs — →273: the V8.2 film riding ?v=273 URLs — →276: riding ?v=276 URLs (the cleaned v3 bed) — →278: riding ?v=278 URLs (the v6 bed)");
  assert(!intro.includes("loop"), "A(1): the intro film does not loop — its ending is a dismissal path");
  assert(intro.includes('id="introSkip265"') && intro.includes("Skip intro"), "A(1): the Skip intro control ships in the overlay's top bar");
  assert(intro.includes('id="introWatch265"') && intro.includes("Watch highlights"), "A(1): the gold Watch highlights button ships");
  assert(intro.includes('id="introSound265"') && intro.includes("Sound off"), "A(1): the sound toggle ships, labelled with the muted start state");
  assert(intro.includes('id="introPlay265"') && intro.includes("Watch the film"), "A(1): the tap-class Watch the film door ships (the heroPlay233 pattern)");
  // →269 REMOVED-BY-SPEC (Emil 2026-11-29): the slim intro — the kicker + title wording came off the film; the bottom block is controls only. Original: the intro carries the brand moment ('Your moment. Your hype.').
  assert(!intro.includes("intro265-title") && !intro.includes("intro265-kicker") && !intro.includes("Your moment."), "A(1): →269 — no wording sits on the film: the kicker + title elements are gone from the intro markup");
  assert(!intro.includes("Every athlete deserves"), "A(1): the old hero headline is NOT re-added — the intro carries the brand moment instead");
}
// A(1) original (Round 265): the once-per-device flag is hhIntroSeen265, read and set through the house storage helper.
// →267 REMOVED-BY-SPEC (Emil 2026-11-29): the read side of the flag is gone — the show decision no longer consults it.
assert(appJs.includes('hhStorageSet("hhIntroSeen265", "1")') && !appJs.includes("introSeen265") && !appJs.includes('hhStorageGet("hhIntroSeen265")'), "A(1): →267 — the hhIntroSeen265 flag is still SET through the house storage helper the moment the intro shows, but it is never read: no introSeen265 gate remains (Emil 2026-11-29: the intro greets every plain homepage landing)");
assert(appJs.includes("function openIntro265()") && appJs.includes("function closeIntro265()") && appJs.includes("introShouldShow265()"), "A(1): the intro controller ships (open / close / the plain-landing gate)");
assert(appJs.includes('addEventListener("ended"'), "A(1): the film's ending dismisses the intro");
assert(css.includes("body.intro-open265{overflow:hidden}"), "A(1): while the intro is up, the page behind it does not scroll");
assert(css.includes(".intro265{position:fixed;inset:0;z-index:120"), "A(1): the intro is a full-screen fixed overlay above the page chrome");
// (2) Header replay.
assert(home.includes('id="brandFilmBtn265"') && home.includes('id="menuBrandFilm265"'), "A(2): the Brand film replay ships in the header bar AND the menu");
assert(home.includes('id="postPlayBtn"') && home.includes("+ Post a Play") && home.includes("Watch Highlights") && home.includes("Swag Shop") && home.includes("My Plays") && home.includes("How It Works"), "A(2): '+ Post a Play' and every existing nav item stay");
assert(css.includes("@media(max-width:760px){ .brand-film265{display:none} }"), "A(2): on phone widths the bar control stands down (the menu carries the replay)");
assert(css.includes("@media(min-width:761px){ #menuBrandFilm265{display:none} }"), "A(2): on wide screens the menu duplicate stands down (the bar carries the replay)");
// (4)+(5) The feed section and the order below it.
{
  const order = ['id="homeFeed265"', 'id="homeFeedTrack265"', 'id="homeFeedHint265"', 'id="homeFeedDots265"', 'id="homePrizeBanner261"', 'id="homeMore230"', 'id="homeLb230"', 'id="homeShop324"', 'id="plays"', 'id="merchTeaser125"', 'id="homeBattle230"', "<footer"];
  const idx = order.map((s) => home.indexOf(s));
  assert(idx.every((i) => i > -1), "A(4/5): every marker of the new order is present (feed, track, hint, dots, banner, more, leaderboard, the merch block, board, Hype Frame, battle, footer)");
  assert(idx.every((v, i) => i === 0 || v > idx[i - 1]), "A(4/5): DOM order is Swipe Feed → banner → More Highlights → Leaderboard → merch block (→311 pair → →324 compact shop section) → board → Hype Frame card → Today's Battle → footer");
}
assert(!home.includes('id="homeFeat230"') && !home.includes('id="homeFeatBody230"') && !appJs.includes("homeFeat230"), "A(4): the Featured Play card is gone — markup and renderer references both");
assert(appJs.includes("function renderHomeFeed265()") && appJs.includes("function homeFeedCard265("), "A(4): the feed renderer ships");
{
  const feed = appJs.slice(appJs.indexOf("function homeFeedCard265("), appJs.indexOf("function homeFeedEndCard265()"));
  assert(feed.includes("toggleVote(${h.id}, this)"), "A(4): a feed card's Vote button rides the site's contest-vote mechanics (toggleVote)");
  assert(feed.includes("homeLbOpenPlay243(${h.id})"), "A(4): a feed card's media tap opens the play through the leaderboard's own feed list");
  assert(feed.includes("Currently #1"), "A(4): the leader's card carries the #1 chip");
  assert(!feed.includes("0:29") && !/dur/i.test(feed), "A(4): no fabricated duration ships on a feed card (the mock's invented chip stays in the mock)");
}
assert(appJs.includes("homeFeedSwallow265") && appJs.includes('closest("#homeFeedTrack265")'), "A(4): the drag guard ships — a swipe's trailing click is swallowed on the feed track (a drag never votes)");
assert(appJs.includes("function homeFeedEndCard265()") && appJs.includes("See the leaderboard"), "A(4): the feed does not loop — it ends on a card pointing at the leaderboard");
assert(appJs.includes("homeFeedSeeLb265") && appJs.includes('homeLbLanding232("month")'), "A(4): the end card's door is the established leaderboard landing");
assert(home.includes("‹&nbsp; Swipe for next &nbsp;›"), "A(4): the '‹ Swipe for next ›' hint ships under the feed");
assert(css.includes(".hfeed265-track{display:flex") && css.includes("scroll-snap-type:x mandatory") && css.includes(".hfeed265-dot.on{background:var(--gold)"), "A(4): the feed track is a snap rail and the dots are styled (gold = current) — →266 REMOVED-BY-SPEC (Emil 2026-11-29: the dots are clickable buttons): the dot rule is .hfeed265-dot.on, not .hfeed265-dots i.on");
assert(appJs.includes("🏆 HYPE OF THE MONTH · ${monthName.toUpperCase()} — Enter to Win Free Swag"), "A(5): the R261 banner copy is untouched — it simply renders under the feed now");
assert(appJs.includes("function renderHomeLb230()") && appJs.includes("function renderHomeMore230()") && appJs.includes("function renderHomeBattle230()"), "A(5): the sections below the feed keep their renderers (R263 behavior stands)");

// ---------- shared stub DOM ----------
function mkEl(id) {
  return {
    id: id || "", innerHTML: "", textContent: "", hidden: false, disabled: false, children: [], attrs: {}, listeners: {}, dataset: {},
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, f) { if (f === undefined) f = !this._s.has(c); if (f) this._s.add(c); else this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    addEventListener(ev, fn) { this.listeners[ev] = fn; },
    querySelector: () => null,
    scrollIntoView() {},
  };
}
const line = (anchor) => { const i = appJs.indexOf(anchor); return appJs.slice(i, appJs.indexOf("\n", i)); };
const slice = (a, b) => appJs.slice(appJs.indexOf(a), appJs.indexOf(b));
const helpers = [
  line("const esc ="), line("const cap ="), line("const MONTHS ="), line("const CROWN227 ="),
  slice("function fmtCount151", "function fullName153"),
  slice("function shortTitle", "function featCardHtml134"),
].join("\n");
const play = (id, label, extra = {}) => ({
  id, title: "Play " + id, sport: "baseball", team: "", player_name: label, athlete_label: label,
  media_kind: "file", media_url: "/uploads/x" + id + ".mp4", poster_url: "/uploads/poster-" + id + ".jpg",
  voteCount: 0, viewCount: 0, hasVoted: false, isSample: false, ...extra,
});

// ---------- B1. VM drive: the feed renderer ----------
{
  const REG = new Map();
  const sec = mkEl("homeFeed265"); sec.hidden = true;
  const track = mkEl("homeFeedTrack265");
  track.clientWidth = 362; track.scrollLeft = 0;
  track.querySelector = () => ({ offsetWidth: 350 });
  const dots = mkEl("homeFeedDots265");
  Object.defineProperty(dots, "innerHTML", {
    get() { return this._html || ""; },
    set(v) { this._html = v; this.children = (String(v).match(/<button/g) || []).map(() => mkEl("")); }, // →266: dots render as <button class="hfeed265-dot">, not <i>
  });
  const banner = mkEl("homePrizeBanner261"); banner.hidden = true;
  const hint = mkEl("homeFeedHint265");
  for (const el of [sec, track, dots, banner, hint]) REG.set(el.id, el);
  const documentStub = { getElementById: (id) => REG.get(id) || null, querySelector: () => null, addEventListener: () => {}, createElement: () => mkEl("") };
  const sb = {
    console, document: documentStub, setTimeout, clearTimeout,
    requestAnimationFrame: (fn) => { fn(); return 0; },
    CONTEST: { period: "2026-11", entries: [] },
    posterUrlFor134: (h) => h.poster_url,
  };
  sb.window = sb;
  vm.createContext(sb);
  const feedBlock = slice("function homeSameAthlete230", "function homeMoreTile230");
  vm.runInContext(helpers + "\n" + feedBlock, sb);
  const run = (code) => vm.runInContext(code, sb);
  const P75 = play(75, "Kameron A.", { title: "Walk-off game winner", voteCount: 15, viewCount: 89 });
  const P71 = play(71, "Nicholas B.", { title: "Double", voteCount: 6, viewCount: 76 });
  const P51 = play(51, "Juliana", { title: "Caught stealing home!", sport: "softball", voteCount: 4 });
  sb.CONTEST = { period: "2026-11", entries: [P75, P71, P51] };
  run("renderHomeFeed265()");
  const html = track.innerHTML;
  assert(sec.hidden === false, "B1(4): the feed section unhides when the contest has entries");
  assert((html.match(/class="hfeed265-card"/g) || []).length === 3 && html.includes('class="hfeed265-card hfeed265-end"'), "B1(4): one card per contest play plus the end card — no loop, nothing extra");
  assert(html.indexOf("toggleVote(75") > -1 && html.indexOf("toggleVote(75") < html.indexOf("toggleVote(71") && html.indexOf("toggleVote(71") < html.indexOf("toggleVote(51"), "B1(4): the cards render in leaderboard order — the leader (75, 15 votes) first");
  assert(html.includes("Currently #1") && html.includes("Kameron A.") && html.includes("15 votes"), "B1(4): the first card is the leader's — #1 chip, name and live count from the payload");
  assert(html.includes('onclick="homeLbOpenPlay243(75)"'), "B1(4): the leader card's media tap routes to Watch through the leaderboard's list");
  assert(banner.hidden === false && banner.textContent === "🏆 HYPE OF THE MONTH · NOVEMBER 2026 — Enter to Win Free Swag", "B1(5): the banner paints under the feed with Emil's exact line (month from the period)");
  assert(dots.children.length === 4, "B1(4): one position dot per card, the end card included");
  run("homeFeedIdx265 = 2");
  run("renderHomeFeed265()");
  assert(track.scrollLeft === 2 * (350 + 12), "B1(4): a repaint (a vote's refresh) restores the visitor's place in the feed");
  sb.CONTEST = { period: "2026-11", entries: [] };
  run("renderHomeFeed265()");
  assert(sec.hidden === true && banner.hidden === true, "B1(4): with no entries the feed section (and its banner) stay hidden");
}

// ---------- B2. VM drive: the intro controller ----------
function introSandbox({ seen = false, pathname = "/" } = {}) {
  const REG = new Map();
  const store = new Map();
  if (seen) store.set("hhIntroSeen265", "1");
  const body = mkEl(""); body.classList = { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, f) { if (f) this._s.add(c); else this._s.delete(c); }, contains(c) { return this._s.has(c); } };
  const ov = mkEl("homeIntro265"); ov.hidden = true;
  const v = mkEl("introVideo265");
  v.dataset = {}; v.src = ""; v.muted = false; v.played = 0;
  v.getAttribute = (k) => (k === "src" ? (v.src || null) : null);
  v.play = () => { v.played++; return Promise.resolve(); };
  v.pause = () => { v.pausedFlag = true; };
  const snd = mkEl("introSound265"); snd.querySelector = () => mkEl("");
  const els = [ov, v, snd, mkEl("introSkip265"), mkEl("introWatch265"), mkEl("introPlay265"), mkEl("brandFilmBtn265"), mkEl("menuBrandFilm265"), mkEl("introSoundLabel265")];
  els[5].hidden = true;
  for (const el of els) REG.set(el.id, el);
  const documentStub = { getElementById: (id) => REG.get(id) || null, querySelector: (s) => REG.get(String(s).slice(1)) || null, addEventListener: () => {}, body };
  const sb = {
    console, document: documentStub, setTimeout, clearTimeout,
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, val) => store.set(k, String(val)) },
    hhStorageGet: (k) => (store.has(k) ? store.get(k) : null),
    hhStorageSet: (k, val) => store.set(k, String(val)),
    location: { pathname, search: "", hash: "" },
    hhPlainHomeLoad261: (p, t) => p === "/" && !t,
    heroHeld233: () => false,
    heroFilmUrl233: () => "/hero-film.mp4",
    heroArmUpgrade239: () => {},
    closeMenu: () => {},
  };
  sb.window = sb;
  sb.$ = (s) => REG.get(String(s).slice(1)) || null;
  vm.createContext(sb);
  const introBlock = slice("let introOpen265 = false;", "/* ---------------- countdown");
  vm.runInContext(introBlock, sb);
  return { sb, REG, store, body, ov, v };
}
{
  const { REG, store, body, ov, v } = introSandbox({});
  /* →307 (Emil 2026-12-03): the film no longer plays on
     arrival — the hero carousel replaced it. A plain
     landing shows nothing; the Brand film doors are the
     only way in, and the behaviors below are exercised
     through them. */
  assert(ov.hidden === true && v.played === 0 && !body.classList.contains("intro-open265"), "B2(1): →307 — on a plain first homepage landing the intro does NOT show (the carousel is the arrival)");
  REG.get("brandFilmBtn265").listeners.click();
  assert(ov.hidden === false, "B2(2): the header Brand film control opens the intro on demand");
  assert(store.get("hhIntroSeen265") === "1", "B2(1): the device flag is set the moment the intro shows");
  assert(v.src === "/hero-film.mp4" && v.muted === true && v.played >= 1, "B2(1): the film starts on the connection pick, muted (autoplay rules), playing");
  assert(body.classList.contains("intro-open265"), "B2(1): the scroll lock is on while the intro is up");
  REG.get("introSkip265").listeners.click();
  assert(ov.hidden === true && v.pausedFlag === true && !body.classList.contains("intro-open265"), "B2(1): Skip dismisses — film paused, overlay hidden, scroll released");
  REG.get("brandFilmBtn265").listeners.click();
  assert(ov.hidden === false, "B2(2): the header Brand film control replays the intro even with the flag set");
  v.listeners.ended();
  assert(ov.hidden === true, "B2(1): the film ending dismisses the intro");
  REG.get("brandFilmBtn265").listeners.click();
  REG.get("introSound265").listeners.click();
  assert(v.muted === false, "B2(1): the sound toggle unmutes the film");
  REG.get("introWatch265").listeners.click();
  assert(ov.hidden === true, "B2(1): the Watch highlights button dismisses the intro");
}
{
  const { ov } = introSandbox({ seen: true });
  // B2(1) original (Round 265): a returning device (flag set) never auto-shows the intro.
  // →267 (Emil 2026-11-29): the flag stopped suppressing; every landing showed it.
  // →307 (Emil 2026-12-03): NO landing auto-shows it — the carousel replaced the film.
  assert(ov.hidden === true, "B2(1): →307 — a returning device (flag set) does not auto-show the intro either; arrival is the homepage");
}
{
  const { ov } = introSandbox({ pathname: "/how-it-works" });
  assert(ov.hidden === true, "B2(1): a sub-page / deep-link landing never shows the intro");
}

// ---------- C. real Chromium on a synthetic fixture ----------
const { DatabaseSync } = await import("node:sqlite");
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "C: the headless Chromium shell is available");
async function boot(port, dir) {
  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-265", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on " + port);
}
{
  const PORT = 4265;
  const dir = fs.mkdtempSync("/tmp/hh-r265-home-");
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
      .run(id, "Fixture Play " + n, "baseball", names[n - 1], "file", `/uploads/probe265-${id}.mp4`, "approved", 0, `/uploads/poster-${id}.jpg`);
    db.prepare("INSERT INTO contest_entries (highlight_id, period) VALUES (?,?)").run(id, period);
    for (let v = 0; v < votesWanted[n - 1]; v++)
      db.prepare("INSERT INTO votes (highlight_id, voter_token, period, created_at) VALUES (?,?,?,datetime('now'))").run(id, `probe265-voter-${id}-${v}`, period);
  }
  db.close();
  child = await boot(PORT, dir);
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const phoneUA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  try {
    // --- phone, first visit: the intro, then the feed ---
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: phoneUA,
    });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    /* →307 (Emil 2026-12-03): the film no longer plays on
       arrival — the homepage (feed here, carousel on
       desktop) is the arrival. The film is exercised below
       through its Brand film doors. */
    await page.waitForTimeout(1200);
    const arrival = await page.evaluate(() => ({ intro: !document.getElementById("homeIntro265").hidden, flag: localStorage.getItem("hhIntroSeen265"), locked: document.body.classList.contains("intro-open265") }));
    assert(arrival.intro === false && arrival.flag === null && arrival.locked === false, "C(1): →307 — on a first visit the intro does NOT show: no overlay, no flag, no scroll lock");
    await page.evaluate(() => window.openIntro265());
    await page.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    assert(true, "C(1): opened on demand, the intro overlay is up");
    const flag = await page.evaluate(() => localStorage.getItem("hhIntroSeen265"));
    assert(flag === "1", "C(1): the device flag is set on the live page the moment the intro shows");
    const locked = await page.evaluate(() => document.body.classList.contains("intro-open265"));
    assert(locked === true, "C(1): the scroll lock is on while the intro is up");
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(SHOTS, "r265-intro-phone.png") });
    await page.locator("#introSkip265").click();
    await page.waitForFunction(() => document.getElementById("homeIntro265").hidden, { timeout: 10000 });
    assert(true, "C(1): Skip intro dismisses the overlay");
    await page.waitForSelector("#homeFeed265:not([hidden])", { state: "attached", timeout: 30000 });
    /* →309: the strip's cards still render, but the strip's
       stage stands down below 1024 now (the carousel serves
       as the top section) — wait for the cards ATTACHED, not
       visible. The DOM render assertions below are unchanged.
       →311: the whole Round 265 section is display:none on
       phones now, so the section wait is ATTACHED too — its
       hidden flag still lifts at boot; it just never paints. */
    await page.waitForSelector("#homeFeedTrack265 .hfeed265-card", { state: "attached", timeout: 30000 });
    await page.waitForTimeout(800);
    const top = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("#homeFeedTrack265 .hfeed265-card")];
      const dots = [...document.querySelectorAll("#homeFeedDots265 .hfeed265-dot")]; // →266: dots are buttons now
      const track = document.getElementById("homeFeedTrack265");
      const banner = document.getElementById("homePrizeBanner261");
      const ids = ["homeFeed265", "homeMore230", "homeLb230", "homeShop324", "plays", "merchTeaser125", "homeBattle230"];
      const els = ids.map((id) => document.getElementById(id));
      let inOrder = true;
      for (let i = 1; i < els.length; i++)
        if (!(els[i - 1].compareDocumentPosition(els[i]) & Node.DOCUMENT_POSITION_FOLLOWING)) inOrder = false;
      const foot = document.querySelector("footer");
      return {
        cardCount: cards.length,
        firstTitle: cards[0] ? cards[0].textContent : "",
        secondTitle: cards[1] ? cards[1].textContent : "",
        lastIsEnd: cards.length ? cards[cards.length - 1].classList.contains("hfeed265-end") : false,
        dots: dots.length, dotOn: dots.findIndex((d) => d.classList.contains("on")),
        bannerBelowFeed: !!(banner && track && (track.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING)),
        inOrder,
        footerAfter: !!(els[els.length - 1].compareDocumentPosition(foot) & Node.DOCUMENT_POSITION_FOLLOWING),
        hero: !!document.querySelector(".hero"),
        feat: !!document.getElementById("homeFeat230"),
        hint: (document.getElementById("homeFeedHint265") || {}).textContent || "",
      };
    });
    assert(top.cardCount === 7, `C(4): the feed renders every contest play + the end card (got ${top.cardCount} cards)`);
    assert(top.firstTitle.includes("Alpha") && top.firstTitle.includes("12 votes"), "C(4): the first card is the leader, with its live vote count");
    assert(top.secondTitle.includes("Bravo") && top.secondTitle.includes("9 votes"), "C(4): the second card is the runner-up — leaderboard order throughout");
    assert(top.lastIsEnd === true, "C(4): the feed ends on the leaderboard end card — it does not loop");
    assert(top.dots === 7 && top.dotOn === 0, "C(4): position dots — one per card, the first lit");
    assert(top.bannerBelowFeed === true, "C(5): the swag banner stands directly below the feed");
    assert(top.inOrder && top.footerAfter, "C(5): the order below stands — →311: More Highlights → Leaderboard → merch pair → board → Hype Frame → battle → footer");
    assert(top.hero === false && top.feat === false, "C(3/4): no hero and no Featured Play card on the live homepage");
    assert(top.hint.includes("Swipe for next"), "C(4): the swipe hint is under the feed");
    await page.screenshot({ path: path.join(SHOTS, "r265-feed-card1-phone.png") });
    /* →309 SUPERSESSION (Emil, 2026-12-04): the strip
       interactions that stood here (track swipes, the drag
       guard, the strip-card vote, the media tap into Watch)
       tested a surface that no longer displays at any width
       — below 1024 the hero carousel is the phone homepage's
       top section and the strip's stage stands down; at
       >=1024 the desk homepage already stood it down (R302).
       They are retired with the surface, not silently: the
       behaviors live on where they ship — the feed's vote
       rail and close (test-r189, test-r194), the board's
       vote pills (test-r302), the drag guard's math
       (test-r266 section B) — and this section now proves
       the phone landing on this very fixture.
       →310 (Emil, 2026-12-04): the R309 arrival swipe page
       is REMOVED — a fresh load lands on the homepage
       itself (the intro above was opened over it through
       its door and skipped; no feed ever opened beneath
       it, and there is no Continue pill to dismiss). The
       carousel is the displayed top section; the strip's
       stage stands down; the leaderboard below is intact. */
    const feedUp265 = await page.evaluate(() => typeof feed189 !== "undefined" && feed189.open);
    assert(feedUp265 === false, "C(4): →310 — no arrival feed on the phone landing: the homepage itself is the arrival");
    assert(await page.evaluate(() => !document.querySelector("#feedContinue309")), "C(4): →310 — the Continue to homepage pill is gone from the feed top bar");
    const top309 = await page.evaluate(() => {
      const disp = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : "missing"; };
      return { stage: disp(".hfeed265-stage266"), hero: disp("#homeHero309"), heroSlides: document.querySelectorAll("#hm309Hero .hd306-slide").length, heroFrame: !!document.querySelector("#hm309Hero .hm311-frame"),
        lb: document.getElementById("homeLbRows230").textContent };
    });
    assert(top309.stage === "none" && top309.hero !== "none" && top309.heroSlides === 0 && top309.heroFrame === true, "C(4): →311 — below 1024 the PERMANENT hero is the top section and the strip's stage stands down (stage \"" + top309.stage + "\", hero \"" + top309.hero + "\", frame " + top309.heroFrame + ")");
    assert(top309.lb.includes("Alpha") && top309.lb.includes("12"), "C(4): the leaderboard below is intact (Alpha leads on 12)");
    await page.screenshot({ path: path.join(SHOTS, "r265-homepage-phone-309.png") });
    /* (The strip-card vote and media-tap blocks that stood
       here are retired with the surface — see the →309
       supersession note above.) */
    // --- reload: no greeting (Round 307) ---
    // C(1) original (Round 265): a reload on the same device does NOT re-show the intro.
    // →267 (Emil 2026-11-29): every plain landing showed it, reloads included.
    // →307 (Emil 2026-12-03): NO landing shows it — the carousel replaced the film.
    await page.reload({ waitUntil: "load" });
    await page.waitForTimeout(1500);
    const introAgain = await page.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(introAgain === false, "C(1): →307 — a reload on the same device does NOT re-show the intro; the homepage is the arrival");
    await page.waitForSelector("#homeFeed265:not([hidden])", { state: "attached", timeout: 30000 });
    /* →310: the reload is a fresh load and lands on the
       homepage directly — no arrival feed to dismiss
       before the menu flow. */
    assert(await page.evaluate(() => typeof feed189 !== "undefined" && !feed189.open), "C(1): →310 — the reload lands on the homepage too, no arrival feed");
    // --- phone replay rides the menu ---
    await page.locator("#menuBtn").click();
    await page.waitForTimeout(400);
    await page.locator("#menuBrandFilm265").click();
    await page.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    assert(true, "C(2): on a phone, the menu's Brand film entry replays the intro");
    await page.locator("#introSkip265").click();
    await page.waitForFunction(() => document.getElementById("homeIntro265").hidden, { timeout: 10000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOTS, "r265-homepage-full-phone.png"), fullPage: true });
    await ctx.close();
    // --- deep links never show the intro ---
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: phoneUA });
    const p2 = await ctx2.newPage();
    await p2.goto(`http://127.0.0.1:${PORT}/#play-901`, { waitUntil: "load", timeout: 60000 });
    await p2.waitForTimeout(2500);
    const deepIntro = await p2.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(deepIntro === false, "C(1): a play deep link never shows the intro");
    await p2.goto(`http://127.0.0.1:${PORT}/how-it-works`, { waitUntil: "load", timeout: 60000 });
    await p2.waitForTimeout(1500);
    const subIntro = await p2.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(subIntro === false, "C(1): a sub-page never shows the intro");
    await ctx2.close();
    // --- desktop: intro, then the bar replay ---
    const ctx3 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p3 = await ctx3.newPage();
    await p3.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    /* →307: a desktop landing lands on the desk homepage
       directly — no film first. */
    await p3.waitForTimeout(1200);
    const deskArrival = await p3.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(deskArrival === false, "C(1): →307 — on desktop the intro does not show on arrival either");
    /* →310: no desktop arrival feed either — the desk
       homepage is the landing, ready for the Brand film
       door flow below. */
    assert(await p3.evaluate(() => typeof feed189 !== "undefined" && !feed189.open), "C(1): →310 — no arrival feed on the desktop landing");
    await p3.waitForSelector("#homeDesk302", { state: "visible", timeout: 30000 });
    await p3.waitForTimeout(800);
    await p3.screenshot({ path: path.join(SHOTS, "r265-feed-desktop.png") });
    await p3.locator("#brandFilmBtn265").click();
    await p3.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    assert(true, "C(2): on desktop, the header bar's Brand film control opens the intro on demand");
    await p3.waitForTimeout(900);
    await p3.screenshot({ path: path.join(SHOTS, "r265-intro-desktop.png") });
    await p3.locator("#introWatch265").click();
    await p3.waitForFunction(() => document.getElementById("homeIntro265").hidden, { timeout: 10000 });
    assert(true, "C(1): the Watch highlights button dismisses the intro (desktop)");
    await p3.locator("#brandFilmBtn265").click();
    await p3.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    assert(true, "C(2): the Brand film control replays the intro after a dismissal");
    await p3.locator("#introSkip265").click();
    await ctx3.close();
  } finally {
    await browser.close();
    child.kill("SIGKILL");
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\ntest-r265: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

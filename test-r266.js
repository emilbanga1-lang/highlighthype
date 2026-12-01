// Round 266 (2026-11-29) — the Swipe Feed's DESKTOP
// navigation. Verified live after the Round 265 deploy:
// the feed advanced by touch swipe, but with a mouse
// nothing moved it — repeated drags never scrolled the
// track and the dots were inert indicators, so desktop
// visitors only ever saw the leader's card. The fix:
//   1. MOUSE DRAG drives the track (pointerType "mouse"
//      only; the native touch path is untouched — no
//      pointer capture, so click targeting stays native).
//   2. The Round 265 drag guard covers mouse drags too:
//      travel past 8px swallows the trailing click — a
//      mouse drag never votes and never opens Watch,
//      wherever on the card it started; a clean click on
//      the media still opens Watch, a clean click on the
//      Vote button still votes.
//   3. The dots are real buttons — a click smooth-scrolls
//      to that card (the end card's dot included).
//   4. Prev/next arrows flank the track at ≥720px and
//      stand down below it (phones keep the swipe).
// Layers: A. statics · B. VM drive (dots renderer, the
//   goTo/step math, arrow sync, dot delegation) ·
//   C. real Chromium with REAL MOUSE input (page.mouse
//   down/move/up sequences — no touchscreen taps).
// Pins: app.js v259 / styles v248. server.js UNCHANGED.
// →267: app.js now v260 (Round 267); styles unchanged.
// →268: app.js now v261 / styles now v249 (Round 268).
// Run: node test-r266.js — exits non-zero on failure.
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
const SHOTS = process.env.HH_SHOTS266 || "/tmp/hh-r266-shots";
fs.mkdirSync(SHOTS, { recursive: true });

// ---------- A. statics ----------
assert(home.includes('src="app.js?v=282"') && home.includes('href="styles.css?v=252"'), "A: asset pins — app.js v259 / styles v248 (Round 266) — →267: app.js now v260 (Round 267); styles unchanged at v248 — →268: app.js now v261 (Round 268); styles now v249 (Round 268) — →269: app.js now v262 (Round 269); styles now v250 (Round 269) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
{
  const prev = home.indexOf('id="homeFeedPrev266"'), track = home.indexOf('id="homeFeedTrack265"'), next = home.indexOf('id="homeFeedNext266"');
  assert(prev > -1 && track > prev && next > track, "A(4): the stage wraps the track — prev arrow, track, next arrow in DOM order");
  assert(home.includes('class="hfeed265-arrow266 hfeed265-prev266" id="homeFeedPrev266" aria-label="Previous play"') && home.includes('class="hfeed265-arrow266 hfeed265-next266" id="homeFeedNext266" aria-label="Next play"'), "A(4): both arrows ship as labelled buttons in the site's pill language");
}
assert(home.includes('<div class="hfeed265-dots" id="homeFeedDots265"></div>') && !home.includes('id="homeFeedDots265" aria-hidden'), "A(3): the dots host is no longer aria-hidden — its buttons are interactive");
assert(css.includes(".hfeed265-arrow266{display:none") && css.includes("@media(min-width:720px){ .hfeed265-arrow266{display:flex} }"), "A(4): the arrows stand down below 720px and stand up at/above it");
assert(css.includes(".hfeed265-track.hfeed265-dragging266{scroll-snap-type:none"), "A(1): while a mouse drag drives, the snap stands down so the track follows the pointer 1:1");
assert(css.includes(".hfeed265-dot{") && css.includes(".hfeed265-dot.on{background:var(--gold)"), "A(3): the dot buttons keep the 7px/9px look and the gold current state");
assert(appJs.includes('e.pointerType === "mouse"') && appJs.includes("homeFeedMouse266"), "A(1): the drag-scroll arms on mouse pointers only — the touch path is never double-driven");
assert(appJs.includes('addEventListener("dragstart"'), "A(1): a poster image can never start a native HTML5 drag mid-gesture");
assert(appJs.includes("function homeFeedGoTo266(") && appJs.includes("function homeFeedStep266(") && appJs.includes("function homeFeedSyncArrows266("), "A(3/4): the navigation helpers ship (goTo / step / arrow sync)");
assert(appJs.includes('data-feed-dot266="${i}"') && appJs.includes("Go to play ${i + 1}") && appJs.includes("Go to the end of the feed"), "A(3): the dots render as buttons with per-card aria-labels — the end card's dot carries its own");
assert(appJs.includes("homeFeedSwallow265") && appJs.includes('closest("#homeFeedTrack265")'), "A(2): the Round 265 drag guard stands — the swallow that covers mouse drags is the same one");

// ---------- shared stub DOM (the Round 265 B1 pattern) ----------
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

// ---------- B. VM drive: dots, goTo/step, arrow sync, delegation ----------
{
  const REG = new Map();
  const sec = mkEl("homeFeed265"); sec.hidden = true;
  const track = mkEl("homeFeedTrack265");
  track.clientWidth = 362; track.scrollLeft = 0;
  track.querySelector = () => ({ offsetWidth: 350 });
  const dots = mkEl("homeFeedDots265");
  Object.defineProperty(dots, "innerHTML", {
    get() { return this._html || ""; },
    set(v) { this._html = v; this.children = (String(v).match(/<button/g) || []).map(() => mkEl("")); },
  });
  const banner = mkEl("homePrizeBanner261"); banner.hidden = true;
  const hint = mkEl("homeFeedHint265");
  const prev = mkEl("homeFeedPrev266"), next = mkEl("homeFeedNext266");
  for (const el of [sec, track, dots, banner, hint, prev, next]) REG.set(el.id, el);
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
  sb.CONTEST = { period: "2026-11", entries: [play(75, "Kameron A.", { voteCount: 15 }), play(71, "Nicholas B.", { voteCount: 6 }), play(51, "Juliana", { voteCount: 4 })] };
  run("renderHomeFeed265()");
  const dhtml = dots.innerHTML;
  assert(dots.children.length === 4 && dhtml.includes("<button") && dhtml.includes('data-feed-dot266="0"') && dhtml.includes('data-feed-dot266="3"'), "B(3): the dots render as one button per card, the end card included");
  assert(dhtml.includes('aria-label="Go to play 1"') && dhtml.includes('aria-label="Go to play 3"') && dhtml.includes('aria-label="Go to the end of the feed"'), "B(3): every dot carries its aria-label — plays named, the end card's dot its own");
  assert(prev.disabled === true && next.disabled === false, "B(4): at the feed's start the prev arrow is disabled and next is live");
  track.children = [mkEl(""), mkEl(""), mkEl(""), mkEl("")];
  run("homeFeedGoTo266(3)");
  assert(track.scrollLeft === 3 * (350 + 12), "B(3): goTo lands the track exactly on the asked card (the scrollTo fallback path in a stub DOM)");
  assert(next.disabled === true && prev.disabled === false, "B(4): on the end card the next arrow disables — the feed does not loop");
  run("homeFeedStep266(1)");
  assert(track.scrollLeft === 3 * (350 + 12), "B(4): stepping past the end clamps — no wrap-around");
  run("homeFeedStep266(-1)");
  assert(track.scrollLeft === 2 * (350 + 12), "B(4): the prev arrow steps back exactly one card");
  // the delegated dot listener (registered by homeFeedBind265 on the dots host)
  dots.listeners.click({ target: { closest: () => ({ getAttribute: () => "1" }) } });
  assert(track.scrollLeft === 1 * (350 + 12), "B(3): a dot click routes through the delegation to that card");
  dots.listeners.click({ target: { closest: () => null } });
  assert(track.scrollLeft === 1 * (350 + 12), "B(3): a click on the dots host itself (not a dot) goes nowhere");
}

// ---------- C. real Chromium, REAL MOUSE input ----------
const { DatabaseSync } = await import("node:sqlite");
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "C: the headless Chromium shell is available");
async function boot(port, dir) {
  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-266", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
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
  const PORT = 4266;
  const dir = fs.mkdtempSync("/tmp/hh-r266-home-");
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
      .run(id, "Fixture Play " + n, "baseball", names[n - 1], "file", `/uploads/probe266-${id}.mp4`, "approved", 0, `/uploads/poster-${id}.jpg`);
    db.prepare("INSERT INTO contest_entries (highlight_id, period) VALUES (?,?)").run(id, period);
    for (let v = 0; v < votesWanted[n - 1]; v++)
      db.prepare("INSERT INTO votes (highlight_id, voter_token, period, created_at) VALUES (?,?,?,datetime('now'))").run(id, `probe266-voter-${id}-${v}`, period);
  }
  db.close();
  child = await boot(PORT, dir);
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const feedState = () => page.evaluate(() => {
      const track = document.getElementById("homeFeedTrack265");
      const card = track.querySelector(".hfeed265-card");
      const step = card.offsetWidth + 12;
      return {
        sl: track.scrollLeft, step,
        idx: Math.round(track.scrollLeft / step),
        dotOn: [...document.querySelectorAll("#homeFeedDots265 .hfeed265-dot")].findIndex((d) => d.classList.contains("on")),
        feedOpen: !document.getElementById("feed189").hidden,
      };
    });
    const waitIdx = (i) => page.waitForFunction((want) => {
      const track = document.getElementById("homeFeedTrack265");
      const card = track.querySelector(".hfeed265-card");
      const step = card.offsetWidth + 12;
      return Math.abs(track.scrollLeft - want * step) < 3
        && [...document.querySelectorAll("#homeFeedDots265 .hfeed265-dot")].findIndex((d) => d.classList.contains("on")) === want;
    }, i, { timeout: 15000 });
    const contestStr = () => page.evaluate(async () => {
      const r = await fetch("/api/contest");
      const j = await r.json();
      return (j.entries || []).map((e) => `${e.id}:${e.voteCount}`).join(",");
    });
    const trackInView = async () => {
      await page.locator("#homeFeedTrack265").scrollIntoViewIfNeeded();
      await page.waitForTimeout(350);
    };
    const mouseDragLeft = async (box, frac) => {
      const x0 = box.x + box.width / 2, y0 = box.y + box.height / 2;
      await page.mouse.move(x0, y0);
      await page.mouse.down();
      await page.mouse.move(x0 - box.width * frac, y0, { steps: 16 });
      await page.mouse.up();
    };
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await page.waitForSelector("#homeIntro265:not([hidden])", { timeout: 30000 });
    await page.locator("#introSkip265").click();
    await page.waitForSelector("#homeFeed265:not([hidden])", { timeout: 30000 });
    await page.waitForSelector("#homeFeedTrack265 .hfeed265-card", { timeout: 30000 });
    await page.waitForTimeout(900);
    // (g) arrows at desktop width
    const arrows = await page.evaluate(() => {
      const p = document.getElementById("homeFeedPrev266"), n = document.getElementById("homeFeedNext266");
      const vis = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== "none" && r.width > 0; };
      return { prevVis: vis(p), nextVis: vis(n), prevDis: p.disabled, nextDis: n.disabled };
    });
    assert(arrows.prevVis && arrows.nextVis, "C(g): at 1280px both arrows are visible, flanking the track");
    assert(arrows.prevDis === true && arrows.nextDis === false, "C(g): on the first card prev starts disabled, next live");
    await page.screenshot({ path: path.join(SHOTS, "r266-feed-desktop-arrows.png") });
    // (f) dot clicks — a middle card, then the end card's dot
    await page.locator("#homeFeedDots265 .hfeed265-dot").nth(2).click();
    await waitIdx(2);
    assert(true, "C(f): clicking dot 3 smooth-scrolls the track to card 3 and the active dot follows");
    await page.locator("#homeFeedDots265 .hfeed265-dot").nth(6).click();
    await waitIdx(6);
    const atEnd = await page.evaluate(() => document.getElementById("homeFeedNext266").disabled);
    assert(atEnd === true, "C(f): the end card's dot behaves the same — and next disables on the end card");
    // (g) arrows retreat and advance one card
    await page.locator("#homeFeedPrev266").click();
    await waitIdx(5);
    assert(true, "C(g): the prev arrow retreats exactly one card");
    await page.locator("#homeFeedNext266").click();
    await waitIdx(6);
    assert(true, "C(g): the next arrow advances exactly one card");
    await page.locator("#homeFeedDots265 .hfeed265-dot").nth(0).click();
    await waitIdx(0);
    // (a)+(b) a mouse drag on the card body advances one card — no vote, no Watch
    const votesBefore = await contestStr();
    await trackInView();
    const bodyBox = await page.locator("#homeFeedTrack265 .hfeed265-card .hfeed265-body").first().boundingBox();
    await mouseDragLeft(bodyBox, 0.55);
    await waitIdx(1);
    const afterA = await feedState();
    assert(afterA.idx === 1 && afterA.dotOn === 1, "C(a): a mouse drag left on the track advances exactly one card and the active dot follows");
    assert((await contestStr()) === votesBefore, "C(b): that drag cast NO vote (counts byte-identical)");
    assert(afterA.feedOpen === false, "C(b): that drag did not open Watch on release");
    await page.screenshot({ path: path.join(SHOTS, "r266-feed-after-mouse-drag.png") });
    // (c) a mouse drag starting on the media advances too — still no Watch, no vote
    await trackInView();
    const mediaBox = await page.locator("#homeFeedTrack265 .hfeed265-card .hfeed265-media").nth(1).boundingBox();
    await mouseDragLeft(mediaBox, 0.55);
    await waitIdx(2);
    const afterC = await feedState();
    assert(afterC.idx === 2, "C(c): a mouse drag starting on the media also advances the feed");
    assert(afterC.feedOpen === false && (await contestStr()) === votesBefore, "C(c): the media drag neither opened Watch nor cast a vote");
    // (d) a clean mouse click on the media still opens Watch
    await page.locator("#homeFeedDots265 .hfeed265-dot").nth(0).click();
    await waitIdx(0);
    await trackInView();
    const media0 = await page.locator("#homeFeedTrack265 .hfeed265-card .hfeed265-media").first().boundingBox();
    await page.mouse.move(media0.x + media0.width / 2, media0.y + media0.height / 2);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForSelector("#feed189:not([hidden])", { timeout: 20000 });
    assert(true, "C(d): a clean mouse click on the media (no move) still opens the play in Watch");
    await page.locator("#feedClose189").click();
    await page.waitForFunction(() => document.getElementById("feed189").hidden, { timeout: 10000 });
    // (e) a clean mouse click on the Vote button still votes
    await trackInView();
    const voteBox = await page.locator("#homeFeedTrack265 .hfeed265-card .feat-vote134").first().boundingBox();
    await page.mouse.move(voteBox.x + voteBox.width / 2, voteBox.y + voteBox.height / 2);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForFunction(() => {
      const b = document.querySelector("#homeFeedTrack265 .hfeed265-card .feat-vote134");
      return b && b.textContent.includes("13 votes");
    }, { timeout: 20000 });
    assert(true, "C(e): a clean mouse click on the Vote button still votes (12 → 13)");
    // (g) the 720px split, both sides of the line
    await page.setViewportSize({ width: 719, height: 800 });
    await page.waitForTimeout(400);
    const at719 = await page.evaluate(() => getComputedStyle(document.getElementById("homeFeedNext266")).display);
    assert(at719 === "none", "C(g): at 719px the arrows are hidden");
    await page.setViewportSize({ width: 720, height: 800 });
    await page.waitForTimeout(400);
    const at720 = await page.evaluate(() => getComputedStyle(document.getElementById("homeFeedNext266")).display);
    assert(at720 !== "none", "C(g): at 720px the arrows show");
    await ctx.close();
    // phone width: no arrows, dots still work
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p2 = await ctx2.newPage();
    await p2.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await p2.waitForSelector("#homeIntro265:not([hidden])", { timeout: 30000 });
    await p2.locator("#introSkip265").click();
    await p2.waitForSelector("#homeFeedTrack265 .hfeed265-card", { timeout: 30000 });
    await p2.waitForTimeout(800);
    const phoneArrows = await p2.evaluate(() => getComputedStyle(document.getElementById("homeFeedNext266")).display);
    assert(phoneArrows === "none", "C(g): at phone width (390px) the arrows stay hidden — the swipe owns the feed");
    await p2.screenshot({ path: path.join(SHOTS, "r266-feed-phone-no-arrows.png") });
    await p2.locator("#homeFeedDots265 .hfeed265-dot").nth(1).click();
    // Below 860px the track carries 20px side padding, so the
    // snap landing sits one padding-width past the naive step
    // (card 1 settles at 390, not 370) — the honest signal is
    // the active dot + a settled scroll past half a step.
    await p2.waitForFunction(() => {
      const track = document.getElementById("homeFeedTrack265");
      const card = track.querySelector(".hfeed265-card");
      const step = card.offsetWidth + 12;
      return track.scrollLeft > step / 2
        && [...document.querySelectorAll("#homeFeedDots265 .hfeed265-dot")].findIndex((d) => d.classList.contains("on")) === 1;
    }, { timeout: 15000 });
    assert(true, "C(f): on a phone the dots are buttons too — a tap jumps a card");
    await ctx2.close();
  } finally {
    await browser.close();
    child.kill("SIGKILL");
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\ntest-r266: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

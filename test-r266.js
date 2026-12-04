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
assert(home.includes('src="app.js?v=313"') && home.includes('href="styles.css?v=313"'), "A: asset pins — app.js v259 / styles v248 (Round 266) — →267: app.js now v260 (Round 267); styles unchanged at v248 — →268: app.js now v261 (Round 268); styles now v249 (Round 268) — →269: app.js now v262 (Round 269); styles now v250 (Round 269) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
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
    /* →307 (Emil 2026-12-03): no intro greets the arrival
       anymore — the film is behind its Brand film doors.
       The feed mechanics below never needed it. */
    await page.waitForTimeout(1000);
    const arr266 = await page.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(arr266 === false, "C: →307 — the intro does not show on arrival");
    await page.waitForFunction(() => document.querySelectorAll("#homeFeedTrack265 .hfeed265-card").length >= 2, null, { timeout: 30000 });
    await page.waitForTimeout(900);
    /* R302 supersession (2026-12-03): the desktop mouse drive
       that stood here (arrows, dot clicks, drags at 1280px)
       is retired with the desktop feed itself — Emil's mock
       homepage stands the feed down at >=1024px and
       #homeDesk302 serves instead. The feed's mechanics stay
       proven where the feed serves: the stub-DOM drive
       (section B), the phone drive below, and test-r301's
       phone section. What this context still proves is the
       supersession itself, plus the 720px arrow split just
       under the desktop gate. */
    const sup266 = await page.evaluate(() => {
      const disp = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : "missing"; };
      return { feed: disp("#homeFeed265"), desk: disp("#homeDesk302") };
    });
    assert(sup266.feed === "none" && sup266.desk !== "none", "C(g): R302 supersession — at 1280px the feed stands down and the desk homepage serves (feed \"" + sup266.feed + "\", desk \"" + sup266.desk + "\")");
    await page.screenshot({ path: path.join(SHOTS, "r266-feed-desktop-arrows.png") });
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
    // phone width: no arrows; the strip itself now stands down
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p2 = await ctx2.newPage();
    await p2.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await p2.waitForSelector("#homeFeedTrack265 .hfeed265-card", { state: "attached", timeout: 30000 });
    await p2.waitForTimeout(800);
    const phoneArrows = await p2.evaluate(() => getComputedStyle(document.getElementById("homeFeedNext266")).display);
    assert(phoneArrows === "none", "C(g): at phone width (390px) the arrows stay hidden — the swipe owns the feed");
    await p2.screenshot({ path: path.join(SHOTS, "r266-feed-phone-no-arrows.png") });
    /* →309 SUPERSESSION (Emil, 2026-12-04): the dot-tap drive
       that stood here tested the strip as the phone's top
       section. Below 1024 the hero carousel holds that place
       now and the strip's stage stands down — the dot drive
       is retired with the surface (the dots' renderer and
       goTo math stay proven in section B's stub-DOM drive).
       What this context still proves: the stand-down itself,
       and the replacement's own advance — tap the carousel's
       next arrow, land on slide 2. The carousel's full phone
       geometry is test-r309's ground.
       →310 (Emil, 2026-12-04): the arrival feed this context
       used to dismiss first is REMOVED — the phone landing
       is the homepage itself, so the carousel is reachable
       directly. */
    const sup266p = await p2.evaluate(() => {
      const disp = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : "missing"; };
      return { stage: disp(".hfeed265-stage266"), dots: disp(".hfeed265-dots"), hero: disp("#homeHero309") };
    });
    assert(sup266p.stage === "none" && sup266p.dots === "none" && sup266p.hero !== "none", "C(f): →311 — on a phone the strip (stage + dots) stands down and the permanent hero serves (stage \"" + sup266p.stage + "\", hero \"" + sup266p.hero + "\")");
    assert(await p2.evaluate(() => typeof feed189 !== "undefined" && !feed189.open), "C(f): →310 — no arrival feed over the phone landing to dismiss");
    /* →311 SUPERSESSION: the carousel advance this block
       tapped (→309) retired with the mobile carousel —
       the phone top section is the permanent hero now:
       one frame, no arrows. Its geometry is test-r311's
       section C ground. */
    const hero266 = await p2.evaluate(() => ({ frame: !!document.querySelector("#hm309Hero .hm311-frame"), next: !!document.querySelector("#hm309Hero .hd306-next"), slides: document.querySelectorAll("#hm309Hero .hd306-slide").length }));
    assert(hero266.frame === true && hero266.next === false && hero266.slides === 0, "C(f): →311 — the phone top section is the permanent hero: one frame, no carousel arrows to advance");
    await ctx2.close();
  } finally {
    await browser.close();
    child.kill("SIGKILL");
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\ntest-r266: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

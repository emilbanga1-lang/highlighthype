// Round 267 (2026-11-29) — Emil: "I would prefer right now
// to always show the hero video when we go to the site."
// This REVERSES Round 265's once-per-device intro gating:
//   1. The full-screen film intro now shows on EVERY plain
//      homepage landing (every page load of the homepage),
//      regardless of the hhIntroSeen265 flag. The flag is
//      still WRITTEN the moment the intro shows (a record of
//      the greeting, and the one-line restore point for the
//      once-per-device behavior), but nothing reads it into
//      the show decision — introSeen265 and its gate line
//      are gone from app.js.
//   2. Everything else about the intro is unchanged: Skip
//      always visible, the gold Watch highlights button
//      dismisses, the film ending dismisses, muted start
//      with the sound toggle, the page behind does not
//      scroll while it is up.
//   3. Scope limits unchanged: plain home landings (page
//      loads) only — deep links, the studio, private links
//      and approval pages never see it; in-app view changes
//      never re-open it (the gate is evaluated once at
//      boot). The header Brand film replay stays as is.
//   4. Nothing else changes: the R265 Swipe Feed with the
//      R266 mouse drag / clickable dots / ≥720px arrows,
//      the sections below, the studio, all other views.
// Layers: A. statics · B. VM drive (the intro controller
//   against stub DOMs, flag set and unset) · C. real
//   Chromium on a synthetic fixture (first visit, pre-set
//   flag visit, reload, both dismissal doors, deep-link
//   exclusion, in-app return, screenshots).
// Pins: app.js v260 / styles v248 (styles UNCHANGED).
// server.js UNCHANGED.
// →268: pins now app.js v261 / styles v249 (Round 268 — the
// new hero film; this suite's every-visit assertions are
// re-proven against it in test-r268.js).
// Run: node test-r267.js — exits non-zero on failure.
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
const SHOTS = process.env.HH_SHOTS267 || "/tmp/hh-r267-shots";
fs.mkdirSync(SHOTS, { recursive: true });

// ---------- A. statics ----------
assert(home.includes('src="app.js?v=328"') && home.includes('href="styles.css?v=328"'), "A: asset pins — app.js v260 / styles v248 (Round 267; styles untouched) — →268: app.js now v261 (Round 268); styles now v249 (Round 268) — →269: app.js now v262 (Round 269); styles now v250 (Round 269) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
// (1) The gate is gone; the write stays; the plain-landing test still decides.
assert(!appJs.includes("introSeen265"), "A(1): no introSeen265 remains in app.js — the flag's read side is gone entirely");
assert(!appJs.includes('hhStorageGet("hhIntroSeen265")'), "A(1): the show decision never reads hhIntroSeen265");
assert(appJs.includes('hhStorageSet("hhIntroSeen265", "1")') && appJs.includes("introMarkSeen265()"), "A(1): the flag is still written the moment the intro shows (the record — and the once-per-device restore point)");
{
  const gate = appJs.slice(appJs.indexOf("function introShouldShow265()"), appJs.indexOf("function introSyncSound265()"));
  assert(gate.includes("hhPlainHomeLoad261(path, target)") && !gate.includes("Seen"), "A(1/3): introShouldShow265 decides on the Round 261 plain-landing test alone — no flag consult");
  assert(gate.includes('sp.has("view") || sp.has("hf_order")'), "A(3): explicit targets (a view or an order link) still fail the plain-landing test — deep doors stay intro-free");
}
assert(!appJs.includes("if (introShouldShow265()) openIntro265();"), "A(3): →307 — the boot gate call is GONE: no landing auto-opens the intro (the carousel replaced the film); only the Brand film doors open it");
// (2) The dismissal doors and the muted start are untouched.
assert(appJs.includes('addEventListener("ended"') && appJs.includes('getElementById("introSkip265")') && appJs.includes('getElementById("introWatch265")'), "A(2): all three dismissal doors stand — Skip, the film ending, Watch highlights");
assert(css.includes("body.intro-open265{overflow:hidden}"), "A(2): while the intro is up, the page behind it does not scroll");
assert(home.includes('id="brandFilmBtn265"') && home.includes('id="menuBrandFilm265"'), "A(3): the header Brand film replay (bar + menu) stays as is");

// ---------- shared stub DOM (the Round 265 harness shape) ----------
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
const slice = (a, b) => appJs.slice(appJs.indexOf(a), appJs.indexOf(b));

// ---------- B. VM drive: the intro controller ----------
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
  /* →307 (Emil 2026-12-03): R267's every-landing rule is
     retired — no landing auto-shows the film; the hero
     carousel replaced it. The door flow keeps the
     B(1)/B(2) behavior coverage. */
  assert(ov.hidden === true && v.played === 0, "B(a): →307 — a first-ever load (no flag) does NOT show the intro");
  REG.get("brandFilmBtn265").listeners.click();
  assert(ov.hidden === false, "B(a): the Brand film door opens the intro on demand");
  assert(store.get("hhIntroSeen265") === "1", "B(1): the flag is still written the moment the intro shows");
  assert(v.src === "/hero-film.mp4" && v.muted === true && v.played >= 1, "B(2): the film starts on the connection pick, muted, playing");
  assert(body.classList.contains("intro-open265"), "B(2): the scroll lock is on while the intro is up");
  REG.get("introSkip265").listeners.click();
  assert(ov.hidden === true && v.pausedFlag === true && !body.classList.contains("intro-open265"), "B(c): Skip dismisses — film paused, overlay hidden, scroll released");
}
{
  const { REG, ov } = introSandbox({ seen: true });
  assert(ov.hidden === true, "B(b): →307 — with hhIntroSeen265 ALREADY set, a plain landing shows nothing either; arrival is the homepage for every device");
  REG.get("brandFilmBtn265").listeners.click();
  REG.get("introWatch265").listeners.click();
  assert(ov.hidden === true, "B(d): the Watch highlights button dismisses the intro");
}
{
  const { ov } = introSandbox({ pathname: "/how-it-works" });
  assert(ov.hidden === true, "B(e): a sub-page / deep-link landing never shows the intro");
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
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-267", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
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
  const PORT = 4267;
  const dir = fs.mkdtempSync("/tmp/hh-r267-home-");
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
      .run(id, "Fixture Play " + n, "baseball", names[n - 1], "file", `/uploads/probe267-${id}.mp4`, "approved", 0, `/uploads/poster-${id}.jpg`);
    db.prepare("INSERT INTO contest_entries (highlight_id, period) VALUES (?,?)").run(id, period);
    for (let v = 0; v < votesWanted[n - 1]; v++)
      db.prepare("INSERT INTO votes (highlight_id, voter_token, period, created_at) VALUES (?,?,?,datetime('now'))").run(id, `probe267-voter-${id}-${v}`, period);
  }
  db.close();
  child = await boot(PORT, dir);
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const phoneUA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  try {
    // --- (a)+(c): first-ever visit, Skip, usable feed; then a reload greets again ---
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: phoneUA,
    });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    /* →307: a first-ever load shows NO intro — the feed is
       the arrival. The film opens through its door. */
    await page.waitForTimeout(1200);
    const arrA = await page.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(arrA === false, "C(a): →307 — a first-ever load does NOT show the intro");
    await page.evaluate(() => window.openIntro265());
    await page.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    assert(true, "C(a): opened on demand, the intro is up");
    const flag = await page.evaluate(() => localStorage.getItem("hhIntroSeen265"));
    assert(flag === "1", "C(1): the flag is written on the live page the moment the intro shows");
    await page.locator("#introSkip265").click();
    await page.waitForFunction(() => document.getElementById("homeIntro265").hidden, { timeout: 10000 });
    assert(true, "C(c): Skip dismisses the intro");
    await page.waitForSelector("#homeFeed265:not([hidden])", { state: "attached", timeout: 30000 });
    /* →309: the strip's cards render attached, not visible —
       below 1024 its stage stands down (see below).
       →311: the section itself is display:none on phones
       now, so this wait is ATTACHED too. */
    await page.waitForSelector("#homeFeedTrack265 .hfeed265-card", { state: "attached", timeout: 30000 });
    const cardCount = await page.evaluate(() => document.querySelectorAll("#homeFeedTrack265 .hfeed265-card").length);
    assert(cardCount === 7, `C(c): the strip still renders after dismissal — every contest play + the end card (got ${cardCount})`);
    /* →309 SUPERSESSION (Emil, 2026-12-04): the R266 dot
       navigation check that stood here tested the strip as
       the phone's top section; the hero carousel holds that
       place now and the strip's stage + dots stand down.
       The dots' math stays proven in test-r266 section B;
       the carousel's phone behavior is test-r309's ground. */
    const sup267 = await page.evaluate(() => {
      const disp = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : "missing"; };
      return { stage: disp(".hfeed265-stage266"), hero: disp("#homeHero309"), heroSlides: document.querySelectorAll("#hm309Hero .hd306-slide").length, heroFrame: !!document.querySelector("#hm309Hero .hm311-frame") };
    });
    assert(sup267.stage === "none" && sup267.hero !== "none" && sup267.heroSlides === 0 && sup267.heroFrame === true, "C(c): →311 — after dismissal the phone homepage's top section is the PERMANENT hero; the strip stands down (stage \"" + sup267.stage + "\", hero \"" + sup267.hero + "\")");
    // a reload on the same device greets no one (→307)
    await page.reload({ waitUntil: "load" });
    await page.waitForTimeout(1500);
    const reloadIntro = await page.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(reloadIntro === false, "C(b): →307 — a reload on the same device does NOT show the intro; no visit greets anymore");
    await ctx.close();
    // --- (b)+(d)+(f): flag pre-set before any page script; Watch-highlights dismissal; in-app return ---
    const ctx2 = await browser.newContext({
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: phoneUA,
    });
    await ctx2.addInitScript(() => { try { localStorage.setItem("hhIntroSeen265", "1"); } catch (e) { /* seeded below instead */ } });
    const p2 = await ctx2.newPage();
    await p2.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await p2.waitForTimeout(1200);
    const arrB = await p2.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(arrB === false, "C(b): →307 — with hhIntroSeen265 pre-set before the page loads, the intro still does NOT show; the flag gates nothing");
    const flag2 = await p2.evaluate(() => localStorage.getItem("hhIntroSeen265"));
    assert(flag2 === "1", "C(b): the pre-set flag is really in place (the no-show was not a seeding miss)");
    await p2.evaluate(() => window.openIntro265());
    await p2.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    await p2.waitForTimeout(900);
    await p2.screenshot({ path: path.join(SHOTS, "r267-intro-repeat-visit-phone.png") });
    await p2.locator("#introWatch265").click();
    await p2.waitForFunction(() => document.getElementById("homeIntro265").hidden, { timeout: 10000 });
    assert(true, "C(d): the gold Watch highlights button dismisses the intro");
    await p2.waitForSelector("#homeFeed265:not([hidden])", { state: "attached", timeout: 30000 });
    await p2.waitForTimeout(800);
    await p2.screenshot({ path: path.join(SHOTS, "r267-homepage-after-dismiss-phone.png") });
    // (f) in-app: open a play in Watch, come back home — no intro
    /* →309: the strip media tap that opened the play here is
       retired with the strip (see C(c) above).
       →310 (Emil, 2026-12-04): the arrival swipe page that
       used to sit under the dismissed intro is REMOVED —
       this load landed on the homepage itself, so the play
       is opened from the homepage directly. The door is a
       More Highlights rail card (.hm230-media →
       homeOpenPlay232, the homepage's feed door): the →309
       repair's "#allBoard .tile" never actually ran (r267
       sat out the R309 battery) and cannot work —
       #allBoard lives in the deck's hidden All panel, so
       its tiles are never visible on the homepage. */
    assert(await p2.evaluate(() => typeof feed189 !== "undefined" && !feed189.open), "C(f): →310 — no arrival feed under the dismissed intro; the homepage is the landing");
    await p2.locator(".hm230-media").first().click();
    await p2.waitForSelector("#feed189:not([hidden])", { timeout: 20000 });
    assert(true, "C(f): setup — a board tile tap opens the play in Watch (in-app)");
    await p2.locator("#feedClose189").click();
    await p2.waitForFunction(() => document.getElementById("feed189").hidden, { timeout: 10000 });
    await p2.waitForTimeout(600);
    const introBack = await p2.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(introBack === false, "C(f): returning home in-app does NOT re-open the intro — nothing opens it but its Brand film doors");
    const feedBack = await p2.evaluate(() => typeof feed189 !== "undefined" && feed189.open);
    assert(feedBack === false, "C(f): →310 — returning home in-app does NOT re-open the feed either; and since Round 310 no fresh load opens it on arrival at all");
    await ctx2.close();
    // --- (e): deep links never show the intro ---
    const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: phoneUA });
    const p3 = await ctx3.newPage();
    await p3.goto(`http://127.0.0.1:${PORT}/#play-901`, { waitUntil: "load", timeout: 60000 });
    await p3.waitForTimeout(2500);
    const deepIntro = await p3.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(deepIntro === false, "C(e): a play deep link never shows the intro");
    await p3.goto(`http://127.0.0.1:${PORT}/how-it-works`, { waitUntil: "load", timeout: 60000 });
    await p3.waitForTimeout(1500);
    const subIntro = await p3.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(subIntro === false, "C(e): a sub-page never shows the intro");
    await ctx3.close();
  } finally {
    await browser.close();
    child.kill("SIGKILL");
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\ntest-r267: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

// Round 261 (2026-11-28) — a four-item homepage round, all
// directed by Emil on 2026-11-28:
//   (a) REFRESH AUTO-SCROLL FIX (Emil 21:05, phone screenshot):
//       a refresh landed mid-page beside Today's Battle / the
//       Hype Frame card. REPRODUCED in this harness before the
//       fix: scrolled to scrollY 2035, reloaded, landed at
//       2043. Root cause: the browser's own scroll restoration
//       (history.scrollRestoration defaults to "auto"; the app
//       never managed it) restores the pre-refresh depth, and
//       no boot path re-asserted the top for a plain homepage
//       landing, so the restored position survived the boot
//       repaint storm. The fix is the Round 248 guard idiom
//       (hhArmTopGuard261): on a plain homepage load (nav type
//       navigate/reload, no deep-link target) it sets
//       scrollRestoration "manual" and re-asserts scrollTo(0,0)
//       on rAF + 300/800/1600/2800ms, cancelled by touch/wheel,
//       retired at 3400ms, and it stands down on popstate so
//       Round 139 Back/Forward restoration (hhApply139) is
//       untouched. Deep links and the hhGotoBoard86 board flag
//       are exempt.
//   (b) The hero's "Vote in Today's Battle ↓" anchor is
//       REMOVED (Emil 21:08: "looks odd here now") — creator
//       function, both call sites, and the CSS rules are gone.
//       The Today's Battle teaser and the Featured Play's own
//       vote button are untouched.
//   (c) FREE SWAG REINSTATED (Emil 21:27, explicitly reversing
//       his 2026-11-04 removal): a prize banner directly above
//       the Featured Play card — "🏆 HYPE OF THE MONTH ·
//       NOVEMBER 2026 — Enter to Win Free Swag", the month
//       rendered from the live contest period; Terms §6 states
//       the swag prize again; the bragging-rights-only copy
//       flipped back at the How-it-works fold-in, the upload
//       contact note, the contest card chips, the enter-contest
//       form, the owner-queue contact note, the Featured
//       standing line, and the server.js winner warning.
//       Prize framing = homepage feature + social shoutout +
//       free HighlightHype swag claimed by a parent/guardian.
//       No specific product/drop is named anywhere.
//   (d) FOOTER "JUST BLACK" FIX (Emil 21:16): the footer lockup
//       JPG carried its own near-black rectangle (#010101 +
//       vignette on the page's #000) and the footer carried
//       dead padding. The footer now serves
//       logo-lockup-gold.png — a transparent, tight-cropped
//       derivative of the same master (luminance-keyed alpha;
//       composited over black it matches the JPG to a mean
//       abs diff of 0.06/765). The JPG file is untouched
//       (sha-pinned in test-review-fixes §76). Footer top pad
//       12px → 6px, brand margin 12px → 6px, links margin
//       9px → 4px; the Round 148 bottom floor (36px) is kept.
//       Phone-width footer height: 326px → 304px.
// Layers: A. statics. B. VM drive of the Round 261 guard
//   (eligibility matrix + guard mechanics). C. served checks
//   (terms, assets). D. REAL Chromium (phone viewport): the
//   refresh fix (plain + stale-snapshot entry), Back
//   restoration intact, deep links exempt, banner text +
//   placement, hero anchor absent, footer measurements.
// Pins: app.js v254 / styles v244. server.js CHANGED (the
//   winner warning copy) — it ships in this round's snapshot.
// Run: node test-r261.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

const ROOT = "/home/hatch/workspace/projects/highlighthype-hosting";
const BACKUP = "/home/hatch/workspace/projects/highlighthype-backups/nightly/2026-11-28";
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const home = read("public/index.html");
const appJs = read("public/app.js");
const css = read("public/styles.css");
const terms = read("public/terms.html");
const serverJs = read("server.js");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let oks = 0, failures = 0;
function assert(cond, msg) { if (cond) { oks++; } else { failures++; console.log("FAIL:", msg); } }
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");

// ---------- A. statics ----------
assert(home.includes('src="app.js?v=321"') && home.includes('href="styles.css?v=321"'), "A: asset pins — app.js v254 / styles v244 (Round 261) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
// (a) the guard exists and boot arms it only for a plain home load
assert(appJs.includes("function hhArmTopGuard261()") && appJs.includes("function hhPlainHomeLoad261(") && appJs.includes("function hhNavType261()"), "A(a): the Round 261 top guard ships (arm + eligibility + nav-type read)");
assert(appJs.includes('history.scrollRestoration = "manual"'), "A(a): the guard takes over scroll restoration explicitly (the root cause was the unmanaged 'auto')");
assert(appJs.includes("hhPlainHomeLoad261(bootPath, bootPathTarget)") && appJs.includes("hhArmTopGuard261()"), "A(a): boot arms the guard through the eligibility check");
assert(appJs.includes('sessionStorage.getItem("hhGotoBoard86")') || appJs.includes("hhGotoBoard86"), "A(a): the eligibility check consults the hhGotoBoard86 board flag (explicit in-site intent stays exempt)");
// (a) Round 139 restoration is untouched: hhApply139 keeps its shape
{
  const apply = appJs.slice(appJs.indexOf("function hhApply139(place)"), appJs.indexOf("function hhSettle139()"));
  assert(apply.includes("switchView(") && apply.includes("showPanel(") && apply.includes("hidePlayDetail()"), "A(a): hhApply139 is unchanged in shape (switchView / showPanel / hidePlayDetail) — Back/Forward restoration rides it as before");
  assert(appJs.includes('window.addEventListener("popstate"'), "A(a): the popstate listener is still registered");
  const guard = appJs.slice(appJs.indexOf("function hhArmTopGuard261()"), appJs.indexOf("/* Round 137"));
  assert(guard.includes('"popstate", cancel261') || guard.includes('"popstate", cancel'), "A(a): the guard stands down on popstate — it never fights a traversal landing");
}
// (b) the hero anchor is gone everywhere
assert(!stripComments(appJs).includes("homeSyncHeroAnchor230") && !stripComments(appJs).includes("heroBattleLink230") && !stripComments(appJs).includes("Vote in Today's Battle"), "A(b): app.js carries no hero battle anchor machinery (function, id, label all gone from the CODE — historical round comments may still name it)");
assert(!stripComments(css).includes(".hero-battle-link230"), "A(b): the .hero-battle-link230 rules are gone from styles.css (comments stripped)");
assert(!home.includes("heroBattleLink230"), "A(b): the served markup carries no hero battle anchor");
// (c) the banner + flipped prize copy
{
  /* →265 REMOVED-BY-SPEC (Emil 2026-11-29): the Featured Play
     section is gone — the banner now sits inside the Swipe
     Feed section, below the position dots, still directly
     below the feed (the single contest announcement, per
     R263). Original: banner inside #homeFeat230, above
     #homeFeatBody230. */
  const feedAt = home.indexOf('id="homeFeed265"');
  const dotsAt = home.indexOf('id="homeFeedDots265"');
  const bannerAt = home.indexOf('id="homePrizeBanner261"');
  const lbAt = home.indexOf('id="homeLb230"');
  assert(feedAt > -1 && dotsAt > feedAt && bannerAt > dotsAt && lbAt > bannerAt, "A(c): →265: the prize banner sits inside the Swipe Feed section, below the dots and above the leaderboard");
  assert(appJs.includes("🏆 HYPE OF THE MONTH · ${monthName.toUpperCase()} — Enter to Win Free Swag"), "A(c): the banner line is Emil's, with the month rendered from the live contest period");
  assert(!appJs.includes("Win a homepage feature, a social shoutout and free swag."), "A(c): →263 REMOVED-BY-SPEC (Emil 2026-11-29): the Featured standing line no longer restates the prize — the banner above the card (asserted just above) is the single prize announcement (was: the Featured standing line names the full prize — feature + shoutout + free swag)");
  assert(home.includes("free HighlightHype swag</b>, claimed by a parent/guardian"), "A(c): How it works states the swag prize, claimed by a parent/guardian");
  assert(home.includes("your play just can't win — be featured and claim the free swag — until we have one"), "A(c): the upload contact note names the full prize as the cost of no guardian contact");
  assert(appJs.includes("The winner is featured on the homepage and claims free HighlightHype swag — always through a parent/guardian."), "A(c): the enter-contest form states the prize + the guardian claim");
  assert(appJs.includes("Can't win — no parent/guardian contact on file") && !appJs.includes("Can't be featured — no parent/guardian contact on file"), "A(c): the contest card chips flipped from 'Can't be featured' to 'Can't win'");
  assert(appJs.includes("can't be crowned a winner or claim the free swag"), "A(c): the owner-queue contact note names the crown + swag");
  assert(serverJs.includes("it can't be crowned Hype of the Month or claim the free swag until one is added") && serverJs.includes("cannot be contacted"), "A(c): the server.js winner warning names the crown + free swag (and keeps the 'cannot be contacted' substance)");
  assert(terms.includes("the winner receives free HighlightHype swag, claimed by a parent/guardian") && !terms.includes("no cash or merchandise prize") && !terms.includes("bragging rights — the winning play"), "A(c): Terms §6 states the swag prize; the no-prize text is gone");
  assert(terms.includes("7 days") && terms.includes("reachable guardian contact"), "A(c): Terms §6 keeps its substance (7-day confirm window, reachable guardian contact eligibility)");
  assert(!home.includes("claims the Drop 001 piece") && !appJs.includes("claims the Drop 001 piece"), "A(c): the prize names NO specific product/drop (generic 'free HighlightHype swag' only — 'Drop 001' elsewhere on the page is the store's own collection name, not the prize)");
}
// (d) the footer treatment
assert(home.includes('src="/logo-lockup-gold.png?v=261"') && home.includes('width="799" height="533"'), "A(d): the footer img serves the transparent PNG derivative at the R168-style ?v=261 pin, with its true dimensions");
assert(fs.existsSync(path.join(ROOT, "public/logo-lockup-gold.png")), "A(d): logo-lockup-gold.png exists in public/");
{
  const png = fs.readFileSync(path.join(ROOT, "public/logo-lockup-gold.png"));
  assert(png[0] === 0x89 && png.subarray(1, 4).toString() === "PNG" && png.length > 50000, "A(d): the derivative is a real PNG of substance");
  const jpg = fs.readFileSync(path.join(ROOT, "public/logo-lockup-gold.jpg"));
  assert(jpg[0] === 0xff && jpg[1] === 0xd8, "A(d): the JPG master is untouched on disk (still a JPEG; its sha stays pinned in test-review-fixes §76)");
}

// ---------- B. VM drive: eligibility matrix + guard mechanics ----------
{
  const block = appJs.slice(appJs.indexOf("let hhTopGuard261 = 0;"), appJs.indexOf("/* Round 137 (2026-11-13)"));
  assert(block.includes("function hhArmTopGuard261"), "B: the Round 261 block extracted for the VM drive");
  const timers = [], rafQ = [], scrolls = [], listeners = {};
  const sb = {
    console,
    URLSearchParams,
    __navType: "reload",
    location: { hash: "", search: "", pathname: "/" },
    history: { scrollRestoration: "auto" },
    performance: { getEntriesByType: () => [{ type: sb.__navType }] },
    sessionStorage: { _m: new Map(), getItem(k) { return this._m.has(k) ? this._m.get(k) : null; }, setItem(k, v) { this._m.set(k, v); }, removeItem(k) { this._m.delete(k); } },
    document: { documentElement: { style: {} } },
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    requestAnimationFrame: (fn) => { rafQ.push(fn); },
    window: {
      scrollY: 0,
      scrollTo: (x, y) => scrolls.push([x, y]),
      addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
      removeEventListener: (ev, fn) => { if (listeners[ev]) listeners[ev] = listeners[ev].filter((f) => f !== fn); },
    },
  };
  sb.window.window = sb.window;
  vm.createContext(sb);
  vm.runInContext(block, sb);
  const plain = (pathArg, tgt) => vm.runInContext(`hhPlainHomeLoad261(${JSON.stringify(pathArg)}, ${tgt ? "true" : "false"})`, sb);
  // the plain cases arm
  sb.__navType = "reload"; sb.location.hash = ""; sb.location.search = "";
  assert(plain("/", false) === true, "B: reload of '/' with no hash is a plain home load (guard arms)");
  sb.__navType = "navigate";
  assert(plain("/", false) === true, "B: a cold navigate to '/' is a plain home load");
  sb.location.hash = "#top";
  assert(plain("/", false) === true, "B: '#top' is the plain home load's own hash (guard arms)");
  sb.location.hash = "";
  // the exempt cases never arm
  for (const h of ["#play-75", "#watch-71", "#hype-frame-3", "#stories", "#shop", "#hype-girls", "#hype-boys", "#owner", "#post", "#athlete-5"]) {
    sb.location.hash = h;
    assert(plain("/", false) === false, `B: deep link ${h} is exempt`);
  }
  sb.location.hash = ""; sb.location.search = "?hf_order=abc";
  assert(plain("/", false) === false, "B: the ?hf_order= return is exempt");
  sb.location.search = ""; sb.sessionStorage.setItem("hhGotoBoard86", "1");
  assert(plain("/", false) === false, "B: the hhGotoBoard86 board flag is exempt (explicit in-site intent)");
  sb.sessionStorage.removeItem("hhGotoBoard86");
  sb.__navType = "back_forward";
  assert(plain("/", false) === false, "B: a back_forward traversal never arms the guard");
  sb.__navType = "reload";
  assert(plain("/how-it-works", true) === false && plain("/store", true) === false, "B: page-sub routes are exempt (bootPathTarget)");
  assert(plain("/demo", false) === false, "B: a non-home path is exempt");
  // guard mechanics: immediate leap, timed re-asserts, touch cancels
  timers.length = 0; rafQ.length = 0; scrolls.length = 0;
  vm.runInContext("hhArmTopGuard261()", sb);
  assert(sb.history.scrollRestoration === "manual", "B: arming sets history.scrollRestoration = 'manual'");
  assert(scrolls.length === 1 && scrolls[0][0] === 0 && scrolls[0][1] === 0, "B: arming leaps to (0,0) at once");
  rafQ.splice(0).forEach((fn) => fn());
  assert(scrolls.length === 2, "B: the next frame re-asserts the top");
  const fire = (ms) => { const t = timers.find((x) => x.ms === ms); if (t) t.fn(); };
  fire(300);
  assert(scrolls.length === 3, "B: the 300ms point re-asserts the top");
  (listeners.touchstart || []).forEach((fn) => fn());
  fire(800); fire(1600);
  assert(scrolls.length === 3, "B: a user touch cancels the guard — later re-asserts stand down");
  // popstate cancels too
  timers.length = 0; scrolls.length = 0;
  vm.runInContext("hhArmTopGuard261()", sb);
  (listeners.popstate || []).forEach((fn) => fn());
  fire(300);
  assert(scrolls.length === 1, "B: a popstate cancels the guard — the Round 139 restore owns the landing");
  // small drift keeps the guard; a far scroll stands it down; a keydown stands it down
  timers.length = 0; scrolls.length = 0;
  vm.runInContext("hhArmTopGuard261()", sb);
  sb.window.scrollY = 60;
  (listeners.scroll || []).forEach((fn) => fn());
  fire(300);
  assert(scrolls.length === 2, "B: small anchoring drift (60px) does NOT stand the guard down — the timed re-asserts still leap");
  sb.window.scrollY = 1200;
  (listeners.scroll || []).forEach((fn) => fn());
  fire(800);
  assert(scrolls.length === 2, "B: a far scroll (1200px) stands the guard down at once — a chosen landing is never fought");
  sb.window.scrollY = 0;
  timers.length = 0; scrolls.length = 0;
  vm.runInContext("hhArmTopGuard261()", sb);
  (listeners.keydown || []).forEach((fn) => fn());
  fire(300);
  assert(scrolls.length === 1, "B: a keydown cancels the guard — keyboard scrolling is user intent");
}

// ---------- C + D. served checks + real Chromium ----------
const dir = fs.mkdtempSync("/tmp/hh-r261-");
async function boot(port) {
  const child = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-261", OPENAI_API_KEY: "test-key-261", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy-261", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" }, stdio: "ignore" });
  for (let i = 0; i < 80; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch {} await wait(250); }
  throw new Error("no boot");
}
let child = await boot(8993);
child.kill("SIGKILL"); await wait(400);
{
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  const src = new DatabaseSync(path.join(BACKUP, "highlighthype.db"), { readOnly: true });
  const db = new DatabaseSync(path.join(dir, "highlighthype.db"));
  const ids = [75, 71, 50, 51];
  const hcols = src.prepare("PRAGMA table_info(highlights)").all().map((r) => r.name);
  const insH = db.prepare(`INSERT INTO highlights (${hcols.join(",")}) VALUES (${hcols.map(() => "?").join(",")})`);
  for (const id of ids) {
    const r = src.prepare("SELECT * FROM highlights WHERE id=?").get(id);
    insH.run(...hcols.map((c) => r[c]));
    for (const f of [r.media_url, r.poster_url, r.stream_url]) {
      if (!f) continue;
      const name = path.basename(String(f).split("?")[0]);
      const from = path.join(BACKUP, "uploads", name);
      if (fs.existsSync(from)) fs.copyFileSync(from, path.join(dir, "uploads", name));
    }
  }
  const insE = db.prepare("INSERT INTO contest_entries (highlight_id, period, created_at) VALUES (?,?,?)");
  for (const e of src.prepare("SELECT * FROM contest_entries WHERE period='2026-11'").all()) if (ids.includes(e.highlight_id)) insE.run(e.highlight_id, e.period, e.created_at);
  const vcols = src.prepare("PRAGMA table_info(votes)").all().map((r) => r.name);
  const insV = db.prepare(`INSERT INTO votes (${vcols.join(",")}) VALUES (${vcols.map(() => "?").join(",")})`);
  for (const v of src.prepare("SELECT * FROM votes").all()) if (ids.includes(v.highlight_id)) insV.run(...vcols.map((c) => v[c]));
  db.close(); src.close();
}
child = await boot(8993);
const base = "http://127.0.0.1:8993";
try {
  // C: served terms + assets
  const termsRes = await fetch(base + "/terms");
  const termsTxt = await termsRes.text();
  assert(termsRes.status === 200 && termsTxt.includes("free HighlightHype swag, claimed by a parent/guardian"), "C: the served Terms state the swag prize");
  const pngRes = await fetch(base + "/logo-lockup-gold.png?v=261");
  const pngBuf = Buffer.from(await pngRes.arrayBuffer());
  assert(pngRes.status === 200 && pngBuf[0] === 0x89 && pngBuf.subarray(1, 4).toString() === "PNG", "C: the transparent footer lockup serves as a PNG");

  // D: real Chromium, phone viewport
  const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellRoot = "/home/hatch/.cache/ms-playwright";
  const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
  const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(base + "/", { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
    await page.waitForTimeout(3000);
    const landed = await page.evaluate(() => ({ y: window.scrollY, sr: history.scrollRestoration }));
    assert(landed.y === 0 && landed.sr === "manual", "D(a): a cold load of the homepage lands at scrollY 0 with scrollRestoration manual");
    // (b) →265 REMOVED-BY-SPEC (Emil 2026-11-29): the hero
    // itself is gone — no hero element renders at all (its
    // battle anchor question is moot). Original: "the hero
    // carries NO battle anchor after render — Watch
    // Highlights is its only CTA".
    const hero = await page.evaluate(() => ({ present: !!document.querySelector(".hero"), anchor: !!document.getElementById("heroBattleLink230") }));
    assert(hero.present === false && hero.anchor === false, "D(b): →265: no hero renders on the homepage at all — no hero, no battle anchor");
    // (c) banner: exact text, visible, inside the feed section
    // →265: measured against the leaderboard that follows it
    // (original: inside the Featured section, directly above
    // the Featured card).
    const bn = await page.evaluate(() => {
      const b = document.getElementById("homePrizeBanner261");
      const lb = document.getElementById("homeLb230");
      if (!b || !lb) return null;
      const br = b.getBoundingClientRect(), lr = lb.getBoundingClientRect();
      return { text: b.textContent, hidden: b.hidden, gap: Math.round(lr.top - br.bottom), inSection: !!b.closest("#homeFeed265"), rendered: b.getClientRects().length > 0 };
    });
    assert(bn && bn.text === "🏆 HYPE OF THE MONTH · NOVEMBER 2026 — Enter to Win Free Swag", "D(c): the banner carries Emil's exact line with the live period's month");
    /* →311: on the phone homepage the banner no longer
       renders — its section stands down with the rest of
       the Round 265 flow and the entry line moved into
       the Hype of the Month card ("Post your play to
       enter"). (The banner's fill/lift is period-gated
       inside renderHomeFeed265, so in this suite's
       December state the rollover leaves it empty and
       hidden — the documented r261 rollover failure on
       the text assert above. The stand-down asserted
       here holds in both states: rendered nowhere.) */
    assert(bn && bn.inSection && bn.rendered === false, "D(c): →311: the banner stands down on the phone homepage (still in the Swipe Feed section in the DOM, never rendered)");
    // (d) footer measurements
    const ft = await page.evaluate(() => {
      const f = document.querySelector("footer");
      const img = f.querySelector(".footer-lockup");
      const cs = getComputedStyle(f);
      const links = [...f.querySelectorAll("a")].map((a) => a.getAttribute("href"));
      return { h: f.offsetHeight, src: img.getAttribute("src"), nw: img.naturalWidth, nh: img.naturalHeight, padB: cs.paddingBottom, handle: f.textContent.includes("@HighlightHype_Official"), links };
    });
    assert(ft.src === "/logo-lockup-gold.png?v=261" && ft.nw === 799 && ft.nh === 533, "D(d): the footer serves the transparent PNG at its true size");
    assert(ft.h >= 326 && ft.h < 348, `D(d): →263 (removed-by-spec, Emil 2026-11-29): the footer grew back by one wrapped line (${ft.h}px) because the Posting guidelines entry joined the footer link row and wraps it at phone width — the R261 logo fix itself stands (the boxless lockup, asserted above) (was: the footer is measurably shorter at phone width, 326px in the R260 state)`);
    assert(ft.padB === "36px", "D(d): the Round 148 bottom floor (36px) is respected, not exceeded or cut");
    assert(ft.handle && ft.links.includes("mailto:hello@highlighthype.com") && ft.links.includes("/terms") && ft.links.includes("/privacy") && ft.links.includes("/about"), "D(d): the handle and the Contact / Terms / Privacy / Our Story links all survive");
    // (a) the refresh itself: scroll deep, reload, stay at top
    await page.evaluate(() => { const s = document.getElementById("homeBattle230"); if (s) s.scrollIntoView({ block: "start" }); });
    await page.waitForTimeout(600);
    const preY = await page.evaluate(() => window.scrollY);
    assert(preY > 1000, `D(a): setup — the page is scrolled deep before the refresh (${preY})`);
    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
    await page.waitForTimeout(5000);
    const postY = await page.evaluate(() => window.scrollY);
    assert(postY <= 2, `D(a): after refresh the homepage is at the TOP (scrollY ${postY}, was 2043 in the pre-fix repro)`);
    // (a) the stale-snapshot entry: an hh139 place stamped on the entry changes nothing
    await page.evaluate(() => {
      history.replaceState({ hh139: { panel: "home", view: "plays", msub: "month", store: null, storeTarget: null, detail: null, hf: null, athlete: null } }, "");
      const s = document.getElementById("homeBattle230"); if (s) s.scrollIntoView({ block: "start" });
    });
    await page.waitForTimeout(500);
    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
    await page.waitForTimeout(5000);
    const staleY = await page.evaluate(() => window.scrollY);
    assert(staleY <= 2, `D(a): a refresh on an entry carrying a stale hh139 place snapshot still lands at the TOP (scrollY ${staleY})`);
    // (a) Back restoration intact: scroll to the board, open a play, go Back, land parked
    // at the board again — not zeroed by the guard. The open goes through
    // window.openPlayDetail — the exact call every board tile tap makes (a synthetic
    // location.hash assignment does not route in this app, on the R260 build either;
    // verified against the deployed snapshot while building this suite).
    await page.evaluate(() => { const s = document.getElementById("plays"); if (s) s.scrollIntoView({ block: "start" }); });
    await page.waitForTimeout(700);
    const boardY = await page.evaluate(() => window.scrollY);
    assert(boardY > 600, `D(a): setup — the board is on screen before the open (${boardY}) — →311: the threshold drops from 1000 because the rebuilt phone homepage is legitimately shorter (permanent hero + three sections replace the carousel + strip flow); 600+ still parks the board well past the top guard's zero`);
    await page.evaluate(() => { window.openPlayDetail(75); });
    await page.waitForFunction(() => { const d = document.getElementById("playDetail"); return d && !d.hidden; }, null, { timeout: 15000 });
    const pushedHash = await page.evaluate(() => location.hash);
    assert(pushedHash === "#play-75", "D(a): the open pushed its own #play-75 history entry (the Round 139 shape)");
    await page.goBack();
    await page.waitForFunction(() => { const d = document.getElementById("playDetail"); return d && d.hidden; }, null, { timeout: 15000 });
    await page.waitForTimeout(1200);
    const backY = await page.evaluate(() => window.scrollY);
    assert(backY > 300, `D(a): Back from a play restores the board landing via hhApply139 (scrollY ${backY}) — the guard did not zero it`);
    await page.close();
    // (a) deep links stay exempt on a cold load
    const dl = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await dl.goto(base + "/#play-75", { waitUntil: "load", timeout: 60000 });
    await dl.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await dl.waitForFunction(() => { const d = document.getElementById("playDetail"); return d && !d.hidden; }, null, { timeout: 20000 });
    await dl.waitForTimeout(1500);
    const dlState = await dl.evaluate(() => ({ open: !document.getElementById("playDetail").hidden, sr: history.scrollRestoration }));
    assert(dlState.open === true && dlState.sr === "auto", "D(a): a cold #play-75 deep link opens its play and the guard never arms (scrollRestoration untouched)");
    await dl.close();
  } finally { await browser.close(); }
} finally { child.kill("SIGKILL"); fs.rmSync(dir, { recursive: true, force: true }); }

console.log(`\ntest-r261: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

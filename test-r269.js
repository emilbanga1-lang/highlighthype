// →278 flip (2026-11-30): this suite's film assertions now pin the R278 delivery — ?v=278, the v6-bed muxes
// (tiers 17,749,092 / 7,957,552 / 3,279,374 B; md5s 3710b8a3… / d4f59db2… / 318338fc…), picture bit-identical
// to R273/R276. Code literals updated in place; earlier →276 trail text stands as history.
// Round 268 (2026-11-29) — Emil: the new hero film. Emil cut
// a new brand film (the site's real plays + free stock
// hockey/gymnastics/soccer for the sports the site has no
// plays for yet, the old hero music re-laid over it, cleaned
// up) and directed: try the full 48s cut first, cut the
// blurry soccer clip and the distant field clip (both cut —
// the recut runs 50.9s with the stock inserts). The staged
// recut in ~/workspace/projects/hh-hero-film-2026-11-29/
// replaces the four hero assets IN PLACE:
//   hero-film.mp4        10,558,652 B (was 6,964,246 B)
//   hero-film-mobile.mp4  7,537,425 B
//   hero-film-lite.mp4    3,266,139 B (was 1,759,358 B)
// V4 ASSET REFRESH (2026-11-29): Emil approved the v4 cut
// (Marco's real run + Kameron's TD finish swapped in) — the
// staged canonical files and public/ now carry v4:
//   hero-film.mp4        18,970,258 B, md5 de69f0131962b5bcdd107726d6541f78
//   hero-film-mobile.mp4  8,308,385 B, md5 178f49058b0c413fc950c449cd4b578e
//   hero-film-lite.mp4    3,376,517 B, md5 0f2a34f4ecc46f59438d9559c7464694
//   hero-poster.jpg       md5 25e1efddfeaf96b5054e6476f20ff0b7
// Duration 50.944s — inside the ±0.5s tolerance below, unchanged.
// →269 FLIP (2026-11-29): the V7 cut (sharper real plays,
// Marco full-frame, Nicholas's Double from his original,
// brighter grade) replaced V4 in place — the staged
// canonical files, the tier sizes and every ?v=268 below
// were flipped to the V7 values at ?v=269, and the pins to
// v262/v250. test-r269.js is this round's own suite; this
// suite keeps proving the swap mechanics against V7.
//   hero-poster.jpg       the new film's opener frame
// The new film is PORTRAIT 720x1280 and 50.93s (the old film
// was landscape 1280x720, 32.08s), H.264 + AAC in every tier.
// Consequences handled in this round:
//   1. CACHE — the film URLs were unversioned and the server
//      gives media a day-long cache (Round 84), so returning
//      browsers would have kept playing the OLD film. Every
//      film/poster URL now carries ?v=268 — the house
//      convention (the logo rides ?v=119, the Hype Frame film
//      ?v=7) — and the server answers ?v= URLs with a WEEK
//      (the version IS the invalidation). The data-* URLs in
//      index.html, the poster preload, the element's poster
//      and all five hardcoded fallbacks in app.js (the pick
//      + the upgrade) carry it consistently.
//   2. PRESENTATION — the intro video's standing rule is
//      object-fit:cover. For a portrait film on a landscape
//      (desktop) viewport, cover shows only a ~35% slice of
//      the frame. One media query added: on viewports wider
//      than the film's 9:16, the film is shown whole
//      (contain, pillarboxed on the overlay's black). Phone
//      (portrait) presentation is byte-for-byte the old rule.
//   3. The R267 every-visit intro behavior is untouched and
//      re-proven here against the new film.
// Layers: A. statics + file identity (md5 vs the staged
//   recut, ffprobe) · B. the server's actual answers (the
//   versioned film serves the new bytes under the week-long
//   ?v= cache rule) · C. real Chromium (phone + desktop:
//   the intro loads the new film — duration ~50.9s, 720x1280
//   — the poster is the new one, object-fit cover on phone /
//   contain on desktop, R267 every-visit intact, screenshots).
// Pins: app.js v261 / styles v249. server.js UNCHANGED.
// Run: node test-r268.js — exits non-zero on failure.
// Round 269 (2026-11-29) — Emil approved: (1) the V7 hero
// film replaces V4, (2) the intro overlay is slimmed — the
// title wording comes off the film and the remaining chrome
// auto-fades while the film plays.
// V7 (built in ~/workspace/projects/hh-hero-film-2026-11-29/):
// the sharper cut — Marco's run full-frame again (the V5
// blurred-fill bars were rejected), Nicholas's swing now
// from his actual Double video (the original GameChanger
// file Emil sent; V6 had pulled the wrong clip), a gentle
// brightness lift, no denoise pass. Same edit, same music,
// same 50.94s. The staged canonical files carry:
//   hero-film.mp4        18,970,258 B, md5 e0c4a1661b19bf91c70dbb42109a3e26
//   hero-film-mobile.mp4  8,308,385 B, md5 70ade90d607e8fef06ec42f9f95bbed6
//   hero-film-lite.mp4    3,376,517 B, md5 a900434f268984a4b9d447b337bbcd27
//   hero-poster.jpg          50,900 B, md5 d2fd586ea62bb6bb8f8b4fae6a3e8477
// (mobile/lite encoded from the V7 master to the standing
// tier definitions: 720x1280 H.264 + AAC, mobile video in
// the 1.0-1.3 Mbps band with the full tier's audio bed,
// lite ~425 kbps video + 96k audio; poster = the dunk
// frame at t=2.5s.) Every film/poster URL moves ?v=268 ->
// ?v=269 (the week-long ?v= cache makes the version the
// invalidation, Round 268's mechanism, unchanged).
// THE SLIM INTRO: index.html's bottom block lost the
// kicker + title elements entirely — a compact row remains
// (sound toggle + the Watch the film door when held + the
// gold Watch highlights pill); the top bar (mark + Skip)
// stands. While the film plays, both bars fade to opacity
// 0 after ~2.5s without pointer activity (the
// chrome-hidden269 class + pointer-events:none, styles);
// any pointermove/tap re-shows them and re-arms the timer;
// a tap on the film toggles play/pause AND re-shows them;
// paused/ended/not-started keeps the chrome up. The R267
// every-visit behavior and the desktop contain rule are
// untouched.
// →271 FLIP (2026-11-29): the auto-fade half of the slim
// intro is retired — Emil, reviewing R270 live: the rail
// "should not disappear, it should stay fixed," the top
// bar stays up with it, and the sound toggle left the
// bottom row for the top bar (immediately left of Skip).
// The fade assertions below flipped to absence / still-up
// checks; the film half of this suite is untouched.
// →273 FLIP (2026-11-29): the film half of this suite WAS
// touched — the V8.2 cut (Marco's segment rebuilt as the
// wide letterboxed run; Nicholas's celebration insert
// kept) replaced V7 in place: the staged canonical files,
// the tier sizes and every ?v=269 below flipped to the
// V8.2 values at ?v=273. The poster is unchanged. The
// slim-overlay half is untouched. Pins stand at app.js
// v263 / styles v252. test-r273.js is the round's suite.
// →276 FLIP (2026-11-29): Round 276 re-delivers the SAME
// V8.2 picture with the cleaned music bed (hero-music-
// recut-v3 — every trace of the original clip audio
// removed at Emil's direction): the tier sizes and
// every ?v=273 below flipped to the R276 values at
// ?v=276. The poster is unchanged. Pins stand.
// test-r276.js is the round's own suite.
// Layers: A. statics + file identity (md5 vs the staged
//   V7 files, ffprobe) + the slim-overlay statics ·
//   B. the server's answers (versioned film serves the new
//   bytes under the week-long ?v= cache) · C. real Chromium
//   (phone: intro loads the V7 film at ?v=269, chrome
//   visible -> fades during playback -> returns on a
//   pointer move, screenshots; desktop: contain stands).
// Pins: app.js v262 / styles v250. server.js UNCHANGED.
// Run: node test-r269.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const STAGED = path.join(ROOT, "..", "hh-hero-film-2026-11-29");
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
const SHOTS = process.env.HH_SHOTS269 || "/tmp/hh-r269-shots";
fs.mkdirSync(SHOTS, { recursive: true });
const md5 = (buf) => crypto.createHash("md5").update(buf).digest("hex");

// ---------- A. statics + file identity ----------
assert(home.includes('src="app.js?v=310"') && home.includes('href="styles.css?v=310"'), "A: asset pins — app.js v262 / styles v250 (Round 269) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
const FILMS = ["hero-film.mp4", "hero-film-mobile.mp4", "hero-film-lite.mp4", "hero-poster.jpg"];
for (const f of FILMS) {
  const pub = fs.readFileSync(path.join(ROOT, "public", f));
  const stg = fs.readFileSync(path.join(STAGED, f));
  assert(md5(pub) === md5(stg) && pub.length === stg.length, `A: public/${f} is byte-identical to the staged recut (md5 ${md5(pub)}, ${pub.length} B)`);
}
assert(fs.statSync(path.join(ROOT, "public/hero-film.mp4")).size === 17749092
  && fs.statSync(path.join(ROOT, "public/hero-film-mobile.mp4")).size === 7957552
  && fs.statSync(path.join(ROOT, "public/hero-film-lite.mp4")).size === 3279374,
  "A: the tier sizes are the V7 cut\'s (18,970,258 / 8,308,385 / 3,376,517 B) — →273: the V8.2 cut's (17,755,663 / 7,964,123 / 3,279,415 B) — →276: the R276 delivery's (17,749,098 / 7,957,558 / 3,279,581 B)");
const probe = (f) => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-show_entries", "stream=codec_type,codec_name,width,height", "-of", "json", path.join(ROOT, "public", f)], { encoding: "utf8" }));
for (const f of ["hero-film.mp4", "hero-film-mobile.mp4", "hero-film-lite.mp4"]) {
  const p = probe(f);
  const v = p.streams.find((s) => s.codec_type === "video");
  const a = p.streams.find((s) => s.codec_type === "audio");
  assert(v.codec_name === "h264" && v.width === 720 && v.height === 1280 && a && a.codec_name === "aac" && Math.abs(Number(p.format.duration) - 50.933) < 0.5,
    `A: ${f} is H.264 720x1280 (portrait) + AAC, 50.93s (actual ${p.format.duration}s)`);
}
{
  const p = probe("hero-poster.jpg");
  const v = p.streams.find((s) => s.codec_type === "video");
  assert(v.width === 720 && v.height === 1280, "A: the poster is the new film's frame — 720x1280 portrait (was the landscape brand still)");
}
// The versioned URLs, everywhere the film is named.
const heroTag = home.slice(home.indexOf('<video id="introVideo265"'), home.indexOf(">", home.indexOf('<video id="introVideo265"')) + 1);
assert(heroTag.includes('data-src="/hero-film.mp4?v=278"') && heroTag.includes('data-src-lite="/hero-film-lite.mp4?v=278"') && heroTag.includes('data-src-mobile="/hero-film-mobile.mp4?v=278"') && heroTag.includes('poster="/hero-poster.jpg?v=278"'),
  "A: the intro video's three data URLs + poster all carry ?v=268 — →273: ?v=273 (the V8.2 film; the poster frame itself is unchanged) — →276: ?v=276 (the cleaned-bed delivery; picture + poster unchanged)");
assert(home.includes('<link rel="preload" as="image" href="/hero-poster.jpg?v=278" fetchpriority="high">'), "A: the poster preload carries ?v=268 — →273: ?v=273 — →276: ?v=276 — →278: ?v=278");
assert(!home.includes('"/hero-film.mp4"') && !home.includes('"/hero-poster.jpg"') && !home.includes('href="/hero-poster.jpg"'),
  "A: no bare (unversioned) film/poster URL remains in index.html");
assert(appJs.includes('"/hero-film.mp4?v=278"') && appJs.includes('"/hero-film-mobile.mp4?v=278"') && appJs.includes('"/hero-film-lite.mp4?v=278"'),
  "A: the app.js fallbacks (pick + upgrade) carry ?v=268 — →273: ?v=273 (the film version lives in app.js; the app.js pin itself stands at v263 — its fallbacks read the element's data-* URLs first) — →276: ?v=276 (pin still stands) — →278: ?v=278 (pin stands at v264 after Round 277)");
assert(!appJs.includes('"/hero-film.mp4"') && !appJs.includes('"/hero-film-mobile.mp4"') && !appJs.includes('"/hero-film-lite.mp4"'),
  "A: no bare film fallback remains in app.js");
// The presentation rule.
assert(css.includes(".intro265 video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 30%}"),
  "A: the standing intro video rule (cover, center 30%) is untouched — phone presentation unchanged");
assert(css.includes("@media (min-aspect-ratio: 9/16){ .intro265 video{object-fit:contain} }"),
  "A: →268: on viewports wider than the film's 9:16 the film is shown whole (contain) instead of cover-cropped to a slice");


// ---------- A2. the slim overlay (Round 269) ----------
{
  const intro = home.slice(home.indexOf('id="homeIntro265"'), home.indexOf('id="homeFeed265"'));
  const bottom = intro.slice(intro.indexOf("intro265-bottom"));
  assert(!intro.includes("intro265-kicker") && !intro.includes("intro265-title") && !intro.includes("Your moment."),
    "A2: the kicker + title wording is GONE from the intro markup — no text sits on the film");
  assert(!bottom.includes('id="introSound265"') && bottom.includes('id="introWatch265"') && bottom.includes('id="introPlay265"'),
    "A2: the bottom block is a compact controls row — the held door (Watch the film) and the Watch highlights pill — →271: the sound toggle left the row for the top bar (Emil)");
  assert(intro.includes('id="introSkip265"') && intro.includes("/logo-header-gold.png?v=119") && intro.indexOf('id="introSound265"') > -1 && intro.indexOf('id="introSound265"') < intro.indexOf('id="introSkip265"'),
    "A2: the top bar stands — the mark + the Skip control — →271: the sound toggle rides in the top bar too, immediately left of Skip");
  assert(!css.includes(".intro265-kicker{") && !css.includes(".intro265-title{"),
    "A2: the retired kicker/title style rules left with their elements");
  assert(!css.includes("chrome-hidden269") && !css.includes(".intro265-top,.intro265-bottom{transition:opacity .45s ease}"),
    "A2: →271: the faded state is retired — no chrome-hidden269 rules and no opacity transition remain in the stylesheet (the chrome never fades)");
  assert(!appJs.includes("function introChromeArm269(") && !appJs.includes("function introChromeShow269(") && !appJs.includes("function introChromeStop269(") && !appJs.includes('classList.add("chrome-hidden269")'),
    "A2: →271: the fade driver is gone — no show/arm/stop functions ship and no code path adds the retired class");
  assert(!appJs.includes('ov.addEventListener("pointermove"') && !appJs.includes('ov.addEventListener("pointerdown"') && appJs.includes('v.addEventListener("click"'),
    "A2: →271: no pointer-activity listeners tend a fade state anymore; the tap on the film still toggles play/pause");
}

// ---------- server boot (shared by B + C) ----------
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "C: the headless Chromium shell is available");
async function boot(port, dir) {
  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-269", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on " + port);
}
const PORT = 4269;
const dir = fs.mkdtempSync("/tmp/hh-r269-home-");
const child = await boot(PORT, dir);
try {
  // ---------- B. the server's answers ----------
  {
    const r = await fetch(`http://127.0.0.1:${PORT}/hero-film.mp4?v=278`);
    const body = Buffer.from(await r.arrayBuffer());
    assert(r.status === 200 && md5(body) === md5(fs.readFileSync(path.join(STAGED, "hero-film.mp4"))),
      "B: GET /hero-film.mp4?v=278 serves the NEW film's bytes (md5 matches the staged recut) — →273: the staged recut is V8.2 — →276: the staged delivery is the R276 mux (V8.2 picture + cleaned v3 bed) — →278: the staged delivery is the R278 mux (V8.2 picture + v6 bed)");
    assert((r.headers.get("cache-control") || "").includes("max-age=604800"),
      "B: the versioned film URL gets the week-long ?v= cache (Round 84: the version IS the invalidation) — actual: " + r.headers.get("cache-control"));
    const rb = await fetch(`http://127.0.0.1:${PORT}/hero-film.mp4`);
    await rb.arrayBuffer();
    assert((rb.headers.get("cache-control") || "").includes("max-age=86400") && !(rb.headers.get("cache-control") || "").includes("604800"),
      "B: the BARE film URL still gets only the day-long media cache — the contrast that makes ?v=268 the delivery mechanism");
    const rp = await fetch(`http://127.0.0.1:${PORT}/hero-poster.jpg?v=278`);
    const pbody = Buffer.from(await rp.arrayBuffer());
    assert(rp.status === 200 && md5(pbody) === md5(fs.readFileSync(path.join(STAGED, "hero-poster.jpg"))),
      "B: GET /hero-poster.jpg?v=278 serves the NEW poster (the recut's opener frame) — →273: the poster frame is unchanged (the dunk frame); only its URL version moved — →276: ?v=276 — →278: ?v=278");
  }

  // ---------- C. real Chromium ----------
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const phoneUA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  try {
    // --- phone: the intro loads the new film; cover stands; R267 intact ---
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: phoneUA });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    /* →307: the film opens through its door now, not on arrival. */
    await page.waitForTimeout(1000);
    const arr269 = await page.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(arr269 === false, "C: →307 — the intro does not show on arrival");
    await page.evaluate(() => window.openIntro265());
    await page.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    assert(true, "C: opened on demand, the intro loads the new film");
    await page.waitForFunction(() => { const v = document.getElementById("introVideo265"); return v && v.readyState >= 2 && v.duration > 0; }, { timeout: 30000 });
    const pv = await page.evaluate(() => {
      const v = document.getElementById("introVideo265");
      return { src: v.currentSrc || v.getAttribute("src") || "", dur: v.duration, vw: v.videoWidth, vh: v.videoHeight, poster: v.poster || "", fit: getComputedStyle(v).objectFit };
    });
    assert(pv.src.includes("/hero-film") && pv.src.includes("v=278"), "C: the intro video's loaded source is a ?v=268 film URL — actual: " + pv.src);
    assert(Math.abs(pv.dur - 50.933) < 0.6, `C: the loaded film's duration is the recut's ~50.9s (actual ${pv.dur}s — the old film was 32.08s)`);
    assert(pv.vw === 720 && pv.vh === 1280, `C: the loaded film is portrait 720x1280 (actual ${pv.vw}x${pv.vh})`);
    assert(pv.poster.endsWith("/hero-poster.jpg?v=278"), "C: the element's poster is the new poster at its ?v=268 URL");
    assert(pv.fit === "cover", "C: on a portrait phone viewport the film keeps object-fit:cover (the standing presentation)");
    // Round 269: the chrome fade, live — visible while the
    // film starts, gone after ~2.5s of playback, back on a
    // pointer move.
    // →271: the fade is retired — the same checkpoints now
    // prove the chrome NEVER leaves: up at the start, still
    // up after the old fade interval, still up after a move.
    await page.waitForFunction(() => { const v = document.getElementById("introVideo265"); return v && !v.paused; }, { timeout: 30000 });
    await page.mouse.move(120, 300); await page.mouse.move(210, 430);
    await page.waitForTimeout(350);
    const chromeUp = await page.evaluate(() => {
      const ov = document.getElementById("homeIntro265");
      const top = ov.querySelector(".intro265-top");
      return { hidden: ov.classList.contains("chrome-hidden269"), op: getComputedStyle(top).opacity };
    });
    assert(!chromeUp.hidden && chromeUp.op === "1", "C: the chrome is up while the film starts (class off, top bar opacity 1)");
    await page.screenshot({ path: path.join(SHOTS, "r269-intro-chrome.png") });
    await page.waitForTimeout(4200);
    const chromeGone = await page.evaluate(() => {
      const ov = document.getElementById("homeIntro265");
      const top = ov.querySelector(".intro265-top");
      const bot = ov.querySelector(".intro265-bottom");
      return { hidden: ov.classList.contains("chrome-hidden269"), opTop: getComputedStyle(top).opacity, opBot: getComputedStyle(bot).opacity };
    });
    assert(!chromeGone.hidden && chromeGone.opTop === "1" && chromeGone.opBot === "1", "C: →271: after the old ~2.5s fade interval (and then some) of undisturbed playback the chrome is STILL up — both bars at opacity 1, the class never lands");
    await page.screenshot({ path: path.join(SHOTS, "r269-intro-stillup.png") });
    await page.mouse.move(150, 500); await page.mouse.move(230, 380);
    await page.waitForTimeout(500);
    const chromeBack = await page.evaluate(() => {
      const ov = document.getElementById("homeIntro265");
      const top = ov.querySelector(".intro265-top");
      return { hidden: ov.classList.contains("chrome-hidden269"), op: getComputedStyle(top).opacity };
    });
    assert(!chromeBack.hidden && chromeBack.op === "1", "C: →271: a pointer move changes nothing — the chrome was never gone (class off, opacity 1)");
    await page.screenshot({ path: path.join(SHOTS, "r269-intro-back.png") });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(SHOTS, "r269-intro-phone.png") });
    // R267: dismissal + a reload greets again, flag written.
    const flag = await page.evaluate(() => localStorage.getItem("hhIntroSeen265"));
    assert(flag === "1", "C: the R267 flag write stands (recorded the moment the intro showed)");
    await page.mouse.move(200, 400); await page.waitForTimeout(150); await page.locator("#introSkip265").click();
    await page.waitForFunction(() => document.getElementById("homeIntro265").hidden, { timeout: 10000 });
    await page.reload({ waitUntil: "load" });
    await page.waitForTimeout(1500);
    const reload269 = await page.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(reload269 === false, "C: →307 — a reload does NOT greet; the film waits behind its doors");
    await ctx.close();
    // --- desktop: contain on a landscape viewport ---
    const dctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const dp = await dctx.newPage();
    await dp.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await dp.evaluate(() => window.openIntro265());
    await dp.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    await dp.waitForFunction(() => { const v = document.getElementById("introVideo265"); return v && v.readyState >= 2 && v.duration > 0; }, { timeout: 30000 });
    const dv = await dp.evaluate(() => {
      const v = document.getElementById("introVideo265");
      return { dur: v.duration, fit: getComputedStyle(v).objectFit };
    });
    assert(Math.abs(dv.dur - 50.933) < 0.6, `C: desktop loads the same recut (~50.9s; actual ${dv.dur}s)`);
    assert(dv.fit === "contain", "C: on a landscape desktop viewport the portrait film is shown whole — object-fit:contain (cover would show only a ~35% slice)");
    await dp.waitForTimeout(1200);
    await dp.screenshot({ path: path.join(SHOTS, "r269-intro-desktop.png") });
    await dctx.close();
  } finally {
    await browser.close();
  }
} finally {
  child.kill("SIGKILL");
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(`\ntest-r269: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

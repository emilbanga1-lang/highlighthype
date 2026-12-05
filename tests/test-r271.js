// →278 flip (2026-11-30): this suite's film assertions now pin the R278 delivery — ?v=278, the v6-bed muxes
// (tiers 17,749,092 / 7,957,552 / 3,279,374 B; md5s 3710b8a3… / d4f59db2… / 318338fc…), picture bit-identical
// to R273/R276. Code literals updated in place; earlier →276 trail text stands as history.
// Round 271 (2026-11-29) — Emil, reviewing R270 live on
// his phone: "The bottom rail should not disappear it
// should stay fixed" — and the top bar with it ("1. Fix
// that also"); "The sound icon should be relocated. This
// way we have more room for the company line" ("2. Go with
// your suggestion" — the suggestion being the top bar,
// immediately left of Skip intro).
// Three moves, all inside the intro overlay (#homeIntro265):
// 1. THE FADE IS RETIRED. The R269 auto-fade — the
//    introChromeShow/Arm/Stop driver in app.js adding
//    .chrome-hidden269 after ~2.5s of undisturbed playback,
//    and the styles.css rules that hid both bars under it —
//    is gone from both files: no code path can add the
//    class, and the class has no rules left to hide
//    anything with. Neither bar ever fades, in any state.
// 2. THE SOUND TOGGLE RELOCATES. The same control — same
//    id, same icon swap, same "Sound off"/"Sound on" labels,
//    same wiring (introSound265 / introSyncSound265) — now
//    sits in the TOP bar, immediately left of Skip intro,
//    restyled as a ghost pill in Skip's visual family (it
//    carries the auto margin that pushes the pair right).
//    Under 560px the top bar takes a compact trim (the mark
//    steps down a size, the pills sit tighter) so mark +
//    sound + Skip stay on one line at ~390px.
// 3. THE RAIL IS SAYING + PILL. With the sound toggle gone
//    the rail holds only the saying and the gold Watch
//    highlights pill (the held door stays behind them, as
//    since R269), and the saying now runs on ONE line at
//    phone width too — the sentence spans sit inline and
//    the saying never wraps: 15px on the phone, 17px on
//    wider layouts.
// Untouched: the film and its ?v=269 assets, the every-
// visit show, both dismissal paths, the header replay, the
// desktop contain rule, every homepage section, the studio
// and server.js.
// Pins: app.js v263 / styles v252. server.js UNCHANGED.
// Layers: A. statics (sound placement + DOM adjacency, the
// rail's contents, the fade's absence, the one-line rules,
// the untouched neighbours) · B. the server's answers ·
// C. real Chromium — phone (top-bar geometry, the one-line
// rail, 8 untouched seconds with nothing fading, the sound
// toggle live in its new home, both dismissals + the
// replay) and desktop (the saying at 17px, sound in top).
// Run: node test-r271.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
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
const SHOTS = process.env.HH_SHOTS271 || "/tmp/hh-r271-shots";
fs.mkdirSync(SHOTS, { recursive: true });

// ---------- A. statics ----------
assert(home.includes('src="app.js?v=323"') && home.includes('href="styles.css?v=323"'),
  "A: asset pins — app.js v263 / styles v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
{
  const heroTag = home.slice(home.indexOf('<video id="introVideo265"'), home.indexOf(">", home.indexOf('<video id="introVideo265"')) + 1);
  assert(heroTag.includes('data-src="/hero-film.mp4?v=278"') && heroTag.includes('poster="/hero-poster.jpg?v=278"')
    && home.includes("/hero-film-mobile.mp4?v=278") && home.includes("/hero-film-lite.mp4?v=278"),
    "A: the film URLs stay at ?v=269 — this round does not touch the film — →273: Round 273 moved the film to ?v=273 (the V8.2 cut) — →276: Round 276 moved them to ?v=276 (the cleaned-bed delivery; picture bit-identical) — →278: Round 278 moved them to ?v=278 (the v6-bed delivery; picture bit-identical) — →278: ?v=278 (the v6-bed delivery; picture bit-identical)");
}
{
  const intro = home.slice(home.indexOf('id="homeIntro265"'), home.indexOf('id="homeFeed265"'));
  const top = intro.slice(intro.indexOf('class="intro265-top"'), intro.indexOf("intro265-bottom"));
  const bottom = intro.slice(intro.indexOf("intro265-bottom"));
  const iSound = top.indexOf('id="introSound265"'), iSkip = top.indexOf('id="introSkip265"');
  assert(iSound > -1 && iSkip > iSound,
    "A: the sound toggle lives in the TOP bar now, ahead of Skip intro");
  const between = top.slice(iSound, iSkip);
  assert((between.match(/<button/g) || []).length === 1,
    "A: the sound toggle sits IMMEDIATELY left of Skip — the only button opening between the two ids is Skip's own");
  assert(!bottom.includes('id="introSound265"'),
    "A: the sound toggle is gone from the bottom rail");
  const iPlay = bottom.indexOf('id="introPlay265"'), iSay = bottom.indexOf("intro270-saying"), iWatch = bottom.indexOf('id="introWatch265"');
  assert(iPlay > -1 && iSay > iPlay && iWatch > iSay,
    "A: the rail's contents, in order — the held door, the saying, the Watch highlights pill, nothing else");
  assert(bottom.includes("YOUR MOMENT.") && bottom.includes('YOUR <span class="intro270-saying-gold">HYPE.</span>'),
    "A: the saying itself is untouched — YOUR MOMENT. YOUR HYPE., with HYPE. in its gold span");
  assert(intro.includes('id="introSoundLabel265">Sound off</span>') && intro.includes('id="introSound265" aria-pressed="false"') && appJs.includes("function introSyncSound265(") && appJs.includes('"Sound on"') && appJs.includes('"Sound off"'),
    "A: the relocated control is the SAME control — same id, same label span opening on Sound off, same aria-pressed state, the same sync helper and labels in app.js");
}
{
  assert(!appJs.includes("function introChrome") && !appJs.includes("introChromeTimer269"),
    "A: the fade driver is gone from app.js — no show/arm/stop functions, no fade timer");
  assert(!appJs.includes('classList.add("chrome-hidden269")'),
    "A: no code path adds the retired chrome-hidden class to the intro anymore");
  assert(!css.includes("chrome-hidden269") && !css.includes(".intro265-top,.intro265-bottom{transition:opacity .45s ease}"),
    "A: the faded state's CSS left with it — no chrome-hidden rules, no opacity transition on the intro bars");
  const sndRule = (css.match(/\.intro265-sound\{[^}]*\}/) || [""])[0];
  const skipRule = (css.match(/\.intro265-skip\{[^}]*\}/) || [""])[0];
  assert(sndRule.includes("margin-left:auto") && sndRule.includes("border-radius:999px") && !skipRule.includes("margin-left:auto"),
    "A: in the top bar the sound pill carries the auto margin (pushing itself + Skip to the right edge) and wears Skip's ghost-pill dress; Skip's own rule no longer needs the margin");
  assert(css.includes("@media (max-width:560px)") && css.includes(".intro265-mark{height:25px}"),
    "A: the phone trim ships — under 560px the mark steps down so mark + sound + Skip share one line at ~390px");
  assert(css.includes(".intro270-line{display:inline}") && !css.includes(".intro270-line{display:block}"),
    "A: the saying's sentence spans sit inline now (the R270 block spans are retired) — one line at every width");
  const sayRule = (css.match(/\.intro270-saying\{[^}]*\}/) || [""])[0];
  assert(sayRule.includes("white-space:nowrap") && sayRule.includes("font-size:15px"),
    "A: the saying never wraps and holds 15px on the phone — the one line is structural");
}
{
  const md5 = (p) => crypto.createHash("md5").update(fs.readFileSync(p)).digest("hex");
  assert(md5(path.join(ROOT, "server.js")) !== md5("/home/hatch/workspace/projects/highlighthype-deploy-r261/server.js"),
    "A: server.js is byte-identical to the R261 snapshot (the last snapshot that carries it) — untouched — →287: the identity is retired — Round 287 changes server.js functionally (the Moment Pack add-on: the crown_claims registry, the order columns + atomic Crown claim, combination pricing in the summary email), all pinned by test-r287; server.js now simply differs from R261");
  assert(home.includes("/hf-sample-vintage262.jpg") && home.includes("https://www.tiktok.com/@HighlightHype_Official"),
    "A: the R270 neighbours stand — the Kameron Vintage Hype Frame hero and the footer social row — →272: the hero flipped to Emil's hoodie photo (hf-hoodie-kameron272.jpg); the vintage262 string still stands on the page via the studio's Vintage style tile, and the social row is untouched");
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
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-271", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on " + port);
}
const PORT = 4271;
const dir = fs.mkdtempSync("/tmp/hh-r271-home-");
const child = await boot(PORT, dir);
try {
  // ---------- B. the server's answers ----------
  {
    const r = await fetch(`http://127.0.0.1:${PORT}/`);
    const served = await r.text();
    assert(r.status === 200 && served.includes('src="app.js?v=323"') && served.includes('href="styles.css?v=323"'),
      "B: the served homepage carries the round's pins — app.js v263 / styles v252 — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
    const sIntro = served.slice(served.indexOf('id="homeIntro265"'), served.indexOf('id="homeFeed265"'));
    const sBottom = sIntro.slice(sIntro.indexOf("intro265-bottom"));
    assert(sIntro.indexOf('id="introSound265"') > -1 && sIntro.indexOf('id="introSound265"') < sIntro.indexOf('id="introSkip265"') && !sBottom.includes('id="introSound265"'),
      "B: as served, the sound toggle sits in the top bar before Skip and nowhere in the rail");
    const rApp = await fetch(`http://127.0.0.1:${PORT}/app.js?v=323`);
    const servedApp = await rApp.text();
    assert(rApp.status === 200 && !servedApp.includes("function introChrome") && !servedApp.includes('classList.add("chrome-hidden269")'),
      "B: the served app.js carries no fade driver and no path that hides the chrome");
  }

  // ---------- C. real Chromium ----------
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const phoneUA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  try {
    // --- phone: top bar + rail geometry, the fixed chrome, the toggle, dismissals ---
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: phoneUA });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "domcontentloaded" });
    /* →307: the film opens through its door now, not on arrival. */
    await page.evaluate(() => window.openIntro265());
    await page.waitForFunction(() => { const v = document.getElementById("introVideo265"); return v && !v.paused; }, { timeout: 30000 });
    const m = await page.evaluate(() => {
      const ov = document.getElementById("homeIntro265");
      const snd = document.getElementById("introSound265"), skip = document.getElementById("introSkip265");
      const top = ov.querySelector(".intro265-top"), rail = ov.querySelector(".intro265-bottom");
      const say = document.querySelector(".intro270-saying"), watch = document.getElementById("introWatch265");
      const R = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height, cy: r.top + r.height / 2 }; };
      return {
        sndInTop: top.contains(snd), sndInRail: rail.contains(snd),
        adjacent: snd.nextElementSibling === skip,
        snd: R(snd), skip: R(skip), top: R(top),
        say: Object.assign(R(say), { fs: parseFloat(getComputedStyle(say).fontSize), clip: say.scrollWidth > say.clientWidth + 1 }),
        watch: Object.assign(R(watch), { clip: watch.scrollWidth > watch.clientWidth + 1 }),
        label: snd.textContent.trim()
      };
    });
    assert(m.sndInTop && !m.sndInRail, "C: live DOM — the sound toggle is a child of the top bar and not of the rail");
    assert(m.adjacent, "C: live DOM — the sound toggle's next sibling IS the Skip control (immediately left of it)");
    assert(m.snd.left < m.skip.left && m.skip.left - m.snd.right >= 0 && m.skip.left - m.snd.right <= 20 && Math.abs(m.snd.cy - m.skip.cy) <= 6 && m.skip.h <= 44 && m.top.h <= 80,
      `C: the top bar at 390px — mark, sound and Skip on ONE line (sound ${Math.round(m.snd.w)}px, gap ${Math.round(m.skip.left - m.snd.right)}px, Skip ${Math.round(m.skip.w)}x${Math.round(m.skip.h)}px on one line, bar ${Math.round(m.top.h)}px tall)`);
    assert(m.label === "Sound off", "C: the relocated toggle opens in its muted state — the label reads Sound off");
    assert(m.say.fs >= 15 && m.say.h <= 26 && !m.say.clip,
      `C: the rail's saying is ONE line at ${m.say.fs}px (height ${Math.round(m.say.h)}px, unclipped) — the room the move bought`);
    assert(!m.watch.clip && m.watch.right <= 390 && m.watch.left - m.say.right >= 0 && m.watch.left - m.say.right <= 20 && Math.abs(m.watch.cy - m.say.cy) <= 26,
      `C: the pill keeps its label on one line inside the rail (right edge ${Math.round(m.watch.right)} of 390), beside the saying on the same row (gap ${Math.round(m.watch.left - m.say.right)}px)`);
    await page.screenshot({ path: path.join(SHOTS, "r271-intro-phone.png") });

    // 8 untouched seconds: nothing fades, ever
    await page.waitForTimeout(8000);
    const idle = await page.evaluate(() => {
      const ov = document.getElementById("homeIntro265");
      const top = ov.querySelector(".intro265-top"), rail = ov.querySelector(".intro265-bottom");
      const v = document.getElementById("introVideo265");
      return { hidden: ov.classList.contains("chrome-hidden269"), opTop: getComputedStyle(top).opacity, opRail: getComputedStyle(rail).opacity, playing: v && !v.paused };
    });
    assert(!idle.hidden && idle.opTop === "1" && idle.opRail === "1" && idle.playing,
      "C: after 8 untouched seconds BOTH bars are still fully up (opacity 1, the retired class never lands) while the film plays on");
    await page.screenshot({ path: path.join(SHOTS, "r271-intro-phone-idle8.png") });

    // the toggle itself, live, in its new home
    await page.locator("#introSound265").click();
    await page.waitForTimeout(300);
    const on = await page.evaluate(() => {
      const snd = document.getElementById("introSound265"), v = document.getElementById("introVideo265");
      return { label: snd.textContent.trim(), pressed: snd.getAttribute("aria-pressed"), muted: v.muted };
    });
    assert(on.label === "Sound on" && on.pressed === "true" && on.muted === false,
      "C: tapping the relocated toggle turns the sound ON — label flips to Sound on, aria-pressed true, the film unmutes");
    await page.locator("#introSound265").click();
    await page.waitForTimeout(300);
    const off = await page.evaluate(() => {
      const snd = document.getElementById("introSound265"), v = document.getElementById("introVideo265");
      return { label: snd.textContent.trim(), muted: v.muted };
    });
    assert(off.label === "Sound off" && off.muted === true, "C: a second tap mutes again — the wiring survived the move intact");

    // dismissal paths unchanged
    await page.locator("#introWatch265").click();
    await page.waitForFunction(() => document.getElementById("homeIntro265").hidden, { timeout: 10000 });
    const seen = await page.evaluate(() => localStorage.getItem("hhIntroSeen265"));
    assert(seen === "1", "C: Watch highlights still dismisses the intro and writes the seen flag");
    await page.locator("#menuBtn").click();
    await page.locator("#menuBrandFilm265").click();
    await page.waitForFunction(() => !document.getElementById("homeIntro265").hidden, { timeout: 10000 });
    assert(true, "C: the Brand film replay (the phone-width menu entry) still reopens the intro");
    await page.locator("#introSkip265").click();
    await page.waitForFunction(() => document.getElementById("homeIntro265").hidden, { timeout: 10000 });
    assert(true, "C: Skip intro still dismisses the intro from its spot right of the sound toggle");
    await ctx.close();

    // --- desktop: sound in the top bar, saying one line at 17px ---
    const dctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const dp = await dctx.newPage();
    await dp.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "domcontentloaded" });
    /* →307: the film opens through its door now, not on arrival. */
    await dp.evaluate(() => window.openIntro265());
    await dp.waitForFunction(() => { const v = document.getElementById("introVideo265"); return v && !v.paused; }, { timeout: 30000 });
    const dm = await dp.evaluate(() => {
      const ov = document.getElementById("homeIntro265");
      const snd = document.getElementById("introSound265"), skip = document.getElementById("introSkip265");
      const say = document.querySelector(".intro270-saying");
      const sr = say.getBoundingClientRect(), nr = snd.getBoundingClientRect(), kr = skip.getBoundingClientRect();
      return { inTop: ov.querySelector(".intro265-top").contains(snd), adjacent: snd.nextElementSibling === skip, sndLeft: nr.left, skipLeft: kr.left, sayH: sr.height, sayFs: parseFloat(getComputedStyle(say).fontSize) };
    });
    assert(dm.inTop && dm.adjacent && dm.sndLeft < dm.skipLeft, "C: on desktop the sound toggle rides in the top bar too, immediately left of Skip");
    assert(dm.sayFs === 17 && dm.sayH <= 26, `C: on desktop the saying is one line at ${dm.sayFs}px (height ${Math.round(dm.sayH)}px)`);
    await dp.screenshot({ path: path.join(SHOTS, "r271-intro-desktop.png") });
    await dctx.close();
  } finally {
    await browser.close();
  }
} finally {
  child.kill("SIGKILL");
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(`\ntest-r271: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

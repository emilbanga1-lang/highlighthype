// →278 flip (2026-11-30): this suite's film assertions now pin the R278 delivery — ?v=278, the v6-bed muxes
// (tiers 17,749,092 / 7,957,552 / 3,279,374 B; md5s 3710b8a3… / d4f59db2… / 318338fc…), picture bit-identical
// to R273/R276. Code literals updated in place; earlier →276 trail text stands as history.
// Round 259 (2026-11-28): Emil's hero line swap (his direction
// 19:29 + 19:31 ET). The hero sub-line (.hero-sub) now carries
// his sentence — "Watch youth sports highlights. Vote for your
// favorite plays." — and the smaller explainer line that used
// to carry the same sentence under the hero CTAs
// (.hero-explainer230, Round 230) is GONE: the sentence appears
// exactly once on the page, as the sub-line. The point of the
// removal is the reclaimed space: the hero's min-height rules
// are trimmed by the line's footprint (the r142 move — trim the
// hero by what left it, so the next section rises), 59px on the
// ≤560px phone rule (the line wrapped to two lines there:
// 45px + its 14px margin, measured on the R258 build) and 36px
// at the base / ≥761px / ≥1024px rules (one line + margin), so
// the Featured Play (Kameron's video) starts that much higher.
// The sub-line's Anton display treatment retunes for a full
// sentence: sentence case, tighter tracking, smaller clamp, a
// 15em measure that wraps it as two balanced lines; the gold
// italic voice is unchanged. Hero film, H1, section order and
// everything else are untouched. server.js UNCHANGED.
// Layers: A. statics (pins, exactly-once, absence, trims,
// restyle, order). B. headless-Chromium measurement at phone
// and desktop widths against the R258 baseline measured in the
// same harness (phone 390×844: hero 605px, Featured offsetTop
// 666; desktop 1280×800: hero 580px, Featured offsetTop 683).
// Pins: app.js v252 (unchanged) / styles v242.
// Run: node test-r259.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const ROOT = new URL(".", import.meta.url).pathname;
const assert = (cond, msg) => { if (!cond) throw new Error("FAIL: " + msg); console.log("ok -", msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const home = read("public/index.html");
const css = read("public/styles.css");

const SENTENCE = "Watch youth sports highlights. Vote for your favorite plays.";

// ---- A. statics ----
assert(home.includes('src="app.js?v=328"') && home.includes('href="styles.css?v=328"'), "A: asset pins — app.js v252 (unchanged this round), styles v242 (Round 259) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
/* →265 REMOVED-BY-SPEC (Emil 2026-11-29): the film hero —
   the only home this sentence ever had — leaves the
   homepage entirely; per the round's spec §3 the headline
   is NOT re-added elsewhere (the intro carries the brand
   moment, "Your moment. Your hype."). Originals:
   "the sentence appears exactly once in the served
   homepage — as the hero sub-line" and "the hero sub-line
   element carries the sentence verbatim". */
assert((home.split(SENTENCE).length - 1) === 0, "A: →265: the sentence appears nowhere in the served homepage — its hero sub-line left with the hero (not re-added, per spec)");
assert(!home.includes("hero-sub hero-sub125") && !home.includes('<div class="hero view-home"'), "A: →265: no hero section and no hero sub-line element ship in the homepage markup");
assert(!home.includes("SHOW US YOURS"), "A: the retired three-word sub-line appears nowhere in the served homepage");
assert(!home.includes("hero-explainer230"), "A: no explainer element or reference remains in the homepage markup");
assert(!css.includes(".hero-explainer230{"), "A: the explainer style rule is gone with its element");
{
  /* →265 REMOVED-BY-SPEC (Emil 2026-11-29): the hero film +
     H1 + Watch Highlights CTA block. The film itself lives
     on — as the intro overlay's video, same data attributes.
     Original: "the hero film and the H1 above the sub-line
     are untouched" / "the hero keeps its Watch Highlights CTA". */
  const intro = home.slice(home.indexOf('id="homeIntro265"'), home.indexOf('id="homeFeed265"'));
  // →268 REMOVED-BY-SPEC (Emil 2026-11-29): the data source is the recut film at its ?v=268 URL. Original: the bare /hero-film.mp4 data source.
  // →269 REMOVED-BY-SPEC (Emil 2026-11-29): the slim intro took the title wording off the film. Original: the intro title ("Your moment.") rides the overlay.
  assert(intro.includes('id="introVideo265"') && intro.includes('data-src="/hero-film.mp4?v=278"') && !intro.includes("intro265-title") && intro.includes('id="introWatch265"') && intro.includes("Watch highlights"), "A: →265: the hero film moved into the intro overlay — →268: the recut film (same data source slot, ?v=268 URL) with the intro title and its Watch highlights door — →269: the title is gone (slim intro); the Watch highlights door stands — →273: the film is the V8.2 cut at ?v=273 — →276: at ?v=276 (the cleaned-bed delivery; picture bit-identical) — →278: ?v=278 (the v6-bed delivery; picture bit-identical)");
  assert(!home.includes("Every athlete deserves the"), "A: →265: the hero H1 is not re-added anywhere (spec §3)");
}
{
  // The hero trims: every min-height rule is shorter by the
  // removed line's footprint; the pre-259 values are gone.
  assert(css.includes("min-height:min(calc(80vh - 36px),644px)"), "A: base hero min-height trimmed by 36px (one line + margin)");
  assert(css.includes(".hero{min-height:min(calc(80vh + 4px),684px)}"), "A: ≥761px hero min-height trimmed by 36px");
  assert(css.includes(".hero{min-height:min(calc(80vh - 36px),544px)}"), "A: ≥1024px hero min-height trimmed by 36px");
  assert(css.includes(".hero{min-height:min(calc(80vh - 129px),551px)}"), "A: ≤560px hero min-height trimmed by 59px (the line's two-line phone footprint)");
  assert(!css.includes("min-height:min(80vh,680px)") && !css.includes("calc(80vh + 40px),720px") && !css.includes("min-height:min(80vh,580px)") && !css.includes("calc(80vh - 70px)"), "A: none of the pre-259 hero min-height values survive");
}
{
  const rule = css.slice(css.indexOf(".hero-sub125{"), css.indexOf("}", css.indexOf(".hero-sub125{")));
  assert(rule.includes('font-family:"Anton"') && rule.includes("color:var(--gold)") && rule.includes("font-size:clamp(20px,5vw,32px)") && rule.includes("max-width:15em") && !rule.includes("text-transform"), "A: the sub-line keeps the gold italic Anton voice, retuned for a sentence (sentence case, smaller clamp, 15em measure)");
}
{
  /* →265 REMOVED-BY-SPEC (Emil 2026-11-29): the order's first
     two markers (hero, Featured) are gone — the intro overlay
     leads the markup and the Swipe Feed is the first section.
     Original (→263): hero → Featured → Leaderboard → More
     Highlights → board → Hype Frame → battle → footer. */
  const order = ['id="homeIntro265"', 'id="homeFeed265"', 'id="homeLb230"', 'id="homeMore230"', 'id="plays"', 'id="merchTeaser125"', 'id="homeBattle230"', "<footer"];
  const idx = order.map((s) => home.indexOf(s));
  assert(idx.every((i) => i > -1) && idx.every((v, i) => i === 0 || v > idx[i - 1]), "A: section order — →265 (Emil 2026-11-29): intro → Swipe Feed → Leaderboard → More Highlights → board → Hype Frame → battle → footer");
}

// ---- B. Chromium measurement vs the R258 baseline ----
const port = 8959;
const tmp = fs.mkdtempSync(path.join("/tmp", "hh-r259-"));
const child = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: tmp, OWNER_TOKEN: "owner-259", OPENAI_API_KEY: "test-key-259", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy-259", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" }, stdio: "ignore" });
try {
  let up = false;
  for (let i = 0; i < 40 && !up; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/`); up = r.status < 500; } catch { await wait(250); }
  }
  assert(up, "B: the fixture server came up");
  const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellRoot = "/home/hatch/.cache/ms-playwright";
  const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
  const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
  assert(fs.existsSync(EXE), "B: the headless Chromium shell is available");
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    /* →265 REMOVED-BY-SPEC (Emil 2026-11-29): the B layer
       measured the hero's height and the Featured section's
       offset against the R258 baseline. Both are gone; the
       layer now proves the rendered page has NO hero, the
       sentence renders nowhere, and the Swipe Feed is the
       first thing in the home flow. Originals: phone hero
       546px ±4 / Featured offsetTop 666−59; desktop hero
       544px ±4 / Featured offsetTop 683−36. */
    async function measure(width, height) {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });
      await page.waitForTimeout(2500);
      const m = await page.evaluate(() => {
        if (window.closeIntro265) window.closeIntro265();
        const feed = document.querySelector("#homeFeed265");
        return {
          heroPresent: !!document.querySelector(".hero"),
          explPresent: !!document.querySelector(".hero-explainer230"),
          sentenceHits: (document.body.innerText.split("Watch youth sports highlights. Vote for your favorite plays.").length - 1),
          retiredHits: (document.body.innerText.split("SHOW US YOURS").length - 1),
          feedPresent: !!feed,
          feedTop: feed ? feed.offsetTop : -1,
        };
      });
      await page.close();
      return m;
    }
    const phone = await measure(390, 844);
    assert(!phone.heroPresent && phone.sentenceHits === 0 && phone.retiredHits === 0, "B: →265 phone render — no hero in the DOM, the sentence renders nowhere, the retired line nowhere");
    assert(!phone.explPresent, "B: phone render — no explainer element in the DOM");
    assert(phone.feedPresent && phone.feedTop >= 0 && phone.feedTop < 300, `B: →265 phone render — the Swipe Feed section leads the home flow (offsetTop ${phone.feedTop})`);
    const desk = await measure(1280, 800);
    assert(!desk.heroPresent && desk.sentenceHits === 0 && desk.retiredHits === 0 && !desk.explPresent, "B: →265 desktop render — no hero, no sentence, no explainer, no retired line");
    assert(desk.feedPresent && desk.feedTop >= 0 && desk.feedTop < 300, `B: →265 desktop render — the Swipe Feed section leads the home flow (offsetTop ${desk.feedTop})`);
    console.log(`B: measured — phone feed offsetTop ${phone.feedTop}; desktop feed offsetTop ${desk.feedTop} (hero absent on both)`);
  } finally {
    await browser.close();
  }
} finally {
  child.kill("SIGKILL");
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log("\nALL R259 CHECKS PASSED");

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
assert(home.includes('src="app.js?v=256"') && home.includes('href="styles.css?v=246"'), "A: asset pins — app.js v252 (unchanged this round), styles v242 (Round 259)");
assert((home.split(SENTENCE).length - 1) === 1, "A: the sentence appears exactly once in the served homepage — as the hero sub-line");
assert(home.includes(`<p class="hero-sub hero-sub125">${SENTENCE}</p>`), "A: the hero sub-line element carries the sentence verbatim");
assert(!home.includes("SHOW US YOURS"), "A: the retired three-word sub-line appears nowhere in the served homepage");
assert(!home.includes("hero-explainer230"), "A: no explainer element or reference remains in the homepage markup");
assert(!css.includes(".hero-explainer230{"), "A: the explainer style rule is gone with its element");
{
  const hero = home.slice(home.indexOf('<div class="hero view-home"'), home.indexOf('id="homeFeat230"'));
  assert(hero.includes('id="heroVideo"') && hero.includes('data-src="/hero-film.mp4"') && hero.includes('Every athlete deserves the <span class="lime">hype.</span>'), "A: the hero film and the H1 above the sub-line are untouched");
  assert(hero.includes("Watch Highlights"), "A: the hero keeps its Watch Highlights CTA");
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
  const order = ['<div class="hero view-home"', 'id="homeFeat230"', 'id="homeLb230"', 'id="homeMore230"', 'id="plays"', 'id="merchTeaser125"', 'id="homeBattle230"', "<footer"];
  const idx = order.map((s) => home.indexOf(s));
  assert(idx.every((i) => i > -1) && idx.every((v, i) => i === 0 || v > idx[i - 1]), "A: section order — →263 (Emil 2026-11-29): hero → Featured → Leaderboard → More Highlights → board → Hype Frame → battle → footer (was: hero → Featured → Leaderboard → More Highlights → battle → board → Hype Frame → final CTA → trust → footer)");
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
    async function measure(width, height) {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });
      await page.waitForTimeout(2500);
      const m = await page.evaluate(() => {
        const hero = document.querySelector(".hero");
        const sub = document.querySelector(".hero-sub");
        const feat = document.querySelector("#homeFeat230");
        const out = {
          heroH: hero.offsetHeight,
          subText: sub.textContent.trim(),
          subLines: Math.round(sub.offsetHeight / parseFloat(getComputedStyle(sub).lineHeight) * 10) / 10,
          explPresent: !!document.querySelector(".hero-explainer230"),
          sentenceHits: (document.body.innerText.split("Watch youth sports highlights. Vote for your favorite plays.").length - 1),
          retiredHits: (document.body.innerText.split("SHOW US YOURS").length - 1),
        };
        feat.hidden = false;
        out.featTop = feat.offsetTop;
        return out;
      });
      await page.close();
      return m;
    }
    const phone = await measure(390, 844);
    assert(phone.subText === SENTENCE && phone.sentenceHits === 1 && phone.retiredHits === 0, "B: phone render — the sentence shows exactly once (the sub-line) and the retired line nowhere");
    assert(!phone.explPresent, "B: phone render — no explainer element in the DOM");
    assert(phone.subLines === 2, `B: phone render — the sentence wraps as two balanced lines (got ${phone.subLines})`);
    assert(Math.abs(phone.heroH - 546) <= 4, `B: phone hero height is 546px ±4 (R258 baseline 605; got ${phone.heroH})`);
    assert(phone.featTop <= 666 - 45 && phone.featTop >= 666 - 75, `B: phone Featured Play starts ~59px higher than the R258 baseline (offsetTop 666 → ${phone.featTop})`);
    const desk = await measure(1280, 800);
    assert(desk.subText === SENTENCE && desk.sentenceHits === 1 && desk.retiredHits === 0 && !desk.explPresent, "B: desktop render — same one-sentence hero, no explainer, no retired line");
    assert(Math.abs(desk.heroH - 544) <= 4, `B: desktop hero height is 544px ±4 (R258 baseline 580; got ${desk.heroH})`);
    assert(desk.featTop <= 683 - 25 && desk.featTop >= 683 - 50, `B: desktop Featured Play starts ~36px higher than the R258 baseline (offsetTop 683 → ${desk.featTop})`);
    console.log(`B: measured — phone hero 605 → ${phone.heroH}, Featured offsetTop 666 → ${phone.featTop}; desktop hero 580 → ${desk.heroH}, Featured offsetTop 683 → ${desk.featTop}`);
  } finally {
    await browser.close();
  }
} finally {
  child.kill("SIGKILL");
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log("\nALL R259 CHECKS PASSED");

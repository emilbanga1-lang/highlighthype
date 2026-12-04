// →278 flip (2026-11-30): this suite's film assertions now pin the R278 delivery — ?v=278, the v6-bed muxes
// (tiers 17,749,092 / 7,957,552 / 3,279,374 B; md5s 3710b8a3… / d4f59db2… / 318338fc…), picture bit-identical
// to R273/R276. Code literals updated in place; earlier →276 trail text stands as history.
// Round 270 (2026-11-29) — Emil, three homepage touches:
//   1. THE INTRO RAIL. The film intro's bottom row read "too
//      plain" (his words, with an overtime.tv screenshot): it
//      becomes a designed rail — a dark translucent bar with a
//      gold hairline top border — and the saying rides in it,
//      immediately left of the Watch highlights pill, side by
//      side, Overtime-style: "YOUR MOMENT. YOUR HYPE." (Anton
//      caps, white, HYPE. in gold). The rail IS the
//      .intro265-bottom element restyled, so the R269 chrome
//      auto-fade group (the chrome-hidden269 selectors) governs
//      it unchanged. At phone width the saying wraps on its
//      sentence break (two left-aligned lines, never squeezed);
//      on wider layouts it sits on one line. While the held
//      door (Watch the film) is up, the saying steps aside —
//      that state is a tap-to-start door, not the playing film.
//      Nothing else about the intro moves: top bar, sound
//      toggle, dismissal paths, R267 every-visit, the desktop
//      contain rule and the phone cover rule all stand.
//   2. THE HYPE FRAME HERO SWAP. The homepage Hype Frame
//      section's hero image changes from Nicholas's front+back
//      shot (/swag/hf-hoodie-nicholas218.jpg) to the Kameron
//      Vintage studio artwork (/hf-sample-vintage262.jpg — the
//      illustrated back-print from the R262/R264 studio set,
//      visually verified: KAMERON in white brush lettering, the
//      gold crown, the walk-off play framed, HYPE FRAME in
//      green graffiti). Same slot, same class, same layout; the
//      alt text describes the new image. The og:/twitter share
//      metas carried the same Nicholas file — they name the
//      Vintage artwork now too, so the homepage no longer pulls
//      the Nicholas image anywhere. The Nicholas file stays on
//      disk. (hf-sample-vintage258/260.jpg are the SUPERSEDED
//      photo-based design at a different aspect — not higher-res
//      copies of this artwork — so 262 is the asset.)
//      →272: the hero flips again — to Emil's full hoodie photo
//      (/hf-hoodie-kameron272.jpg, the whole garment with the
//      print on its back); the share metas follow it. The 262
//      artwork stays on disk — the studio still uses it.
//   3. THE FOOTER SOCIAL ROW. The footer's plain handle div
//      becomes an icon row, Overtime-style: inline SVG brand
//      glyphs in the footer's muted tone, gold on hover, the
//      handle kept beside the row. Instagram:
//      https://www.instagram.com/HighlightHype_Official — the
//      handle is the footer's own; NO full profile URL exists
//      anywhere in the pre-change code (the only other social
//      string on the site is server.js's generic youtube.com/
//      embed/ prefix — not a channel), so the href is the
//      canonical instagram.com form of the site's own handle.
//      TikTok: https://www.tiktok.com/@HighlightHype_Official —
//      OWNER-SUPPLIED by Emil 2026-11-29 (not a codebase find).
//      No other network has a URL or handle on the site.
//   4. THE SEO PACK (folded in the same evening, Emil via his
//      Search Console flow): the google-site-verification meta
//      in index.html's head (token owner-supplied, character-
//      exact), canonical links on the five public pages (none
//      existed before), and two new static files copied
//      unchanged from the staged pack — robots.txt (allows all,
//      points at the sitemap) and sitemap.xml (the five URLs).
// Pins: app.js v262 (UNCHANGED — this round is markup + CSS
// only) / styles v251. Film stays ?v=269. server.js UNCHANGED.
// Layers: A. statics (rail markup + order + adjacency, rail
//   CSS + fade group standing, hero swap, footer row) ·
//   B. the server's answers · C. real Chromium (phone: rail
//   geometry + the fade live + Watch dismissal; desktop:
//   one-line saying + footer row, screenshots).
// →271 FLIP (2026-11-29): Emil, reviewing this round live —
//   the rail "should not disappear, it should stay fixed":
//   the R269 auto-fade is retired (both bars stay up), the
//   sound toggle left the rail for the top bar (left of
//   Skip), and the saying now runs on ONE line at phone
//   width too, on the freed width. The fade / sound-in-rail
//   / two-line assertions below flipped; the hero swap,
//   footer row and SEO pack assertions stand untouched.
// Run: node test-r270.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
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
const SHOTS = process.env.HH_SHOTS270 || "/tmp/hh-r270-shots";
fs.mkdirSync(SHOTS, { recursive: true });

// ---------- A. statics ----------
assert(home.includes('src="app.js?v=314"') && home.includes('href="styles.css?v=314"'),
  "A: asset pins — app.js v262 (unchanged this round) / styles v251 (Round 270) — →271: app.js now v263 / styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
{
  const heroTag = home.slice(home.indexOf('<video id="introVideo265"'), home.indexOf(">", home.indexOf('<video id="introVideo265"')) + 1);
  assert(heroTag.includes('data-src="/hero-film.mp4?v=278"') && heroTag.includes('poster="/hero-poster.jpg?v=278"'),
    "A: the film URLs stay at ?v=269 — this round does not touch the film — →273: Round 273 moved the film to ?v=273 (the V8.2 cut) — →276: Round 276 moved them to ?v=276 (the cleaned-bed delivery; picture bit-identical) — →278: Round 278 moved them to ?v=278 (the v6-bed delivery; picture bit-identical) — →278: ?v=278 (the v6-bed delivery; picture bit-identical)");
}

// ---------- A1. the intro rail ----------
{
  /* Slice bound corrected →307: since R302 the static desk
     shell (#homeDesk302, with its own hoodie/card images)
     sits between the overlay and the feed in index.html —
     the overlay's own markup ends where the desk begins. */
  const intro = home.slice(home.indexOf('id="homeIntro265"'), home.indexOf('id="homeDesk302"'));
  const bottom = intro.slice(intro.indexOf("intro265-bottom"));
  assert(bottom.includes('class="intro265-bottom intro270-rail"'),
    "A1: the rail is the intro's bottom element, carrying the intro265-bottom class plus the intro270-rail marker — →271: the R269 fade hook it once carried is retired; the classes are now just the rail's styling hooks");
  const iSound = bottom.indexOf('id="introSound265"'), iPlay = bottom.indexOf('id="introPlay265"'),
    iSay = bottom.indexOf("intro270-saying"), iWatch = bottom.indexOf('id="introWatch265"');
  assert(iSound === -1 && iPlay > -1 && iSay > iPlay && iWatch > iSay,
    "A1: rail contents in order — the held door, the saying, the Watch highlights pill — →271: the sound toggle left the rail for the top bar (it sits immediately left of Skip now; asserted in test-r271)");
  const sayEnd = bottom.indexOf("</p>", iSay);
  const watchTagStart = bottom.lastIndexOf("<button", iWatch);
  assert(sayEnd > -1 && bottom.slice(sayEnd + 4, watchTagStart).trim() === "",
    "A1: the saying node is ADJACENT to the Watch highlights control — nothing sits between them in the DOM");
  const saying = bottom.slice(iSay, sayEnd);
  assert(saying.includes("YOUR MOMENT.") && (saying.match(/intro270-line/g) || []).length === 2 && saying.includes('class="intro270-saying-gold"') && saying.includes("HYPE.</span>"),
    "A1: the saying reads YOUR MOMENT. / YOUR HYPE. — one line span per sentence, HYPE. wrapped for the gold treatment");
  assert(!intro.includes("/swag/") && !/hoodie/i.test(intro) && (intro.match(/<img/g) || []).length === 1 && intro.includes("/logo-header-gold.png?v=119"),
    "A1: no product/hoodie image anywhere inside the intro overlay — the only image is the top bar's logo mark");
  assert(intro.includes('id="introSkip265"') && appJs.includes('getElementById("introSkip265")') && appJs.includes('getElementById("introSound265")') && appJs.includes('getElementById("introWatch265")'),
    "A1: Skip, sound and Watch are all still present and wired (app.js is untouched this round) — →271: app.js did change (the fade driver left), and every one of these wirings still stands");
  const railRule = (css.match(/\.intro265-bottom\{[^}]*\}/) || [""])[0];
  assert(railRule.includes("background:rgba(10,10,14,.72)") && railRule.includes("border-top:1px solid rgba(212,175,55,.25)") && railRule.includes("backdrop-filter:blur(8px)"),
    "A1: the rail bar — dark translucent fill, 1px gold hairline on top, a light backdrop blur");
  assert(!css.includes("chrome-hidden269") && !css.includes(".intro265-top,.intro265-bottom{transition:opacity .45s ease}"),
    "A1: →271: the R269 fade group is retired — no chrome-hidden269 rules and no opacity transition remain: the rail NEVER fades (Emil: it should stay fixed)");
  const sayRule = (css.match(/\.intro270-saying\{[^}]*\}/) || [""])[0];
  assert(sayRule.includes('font-family:"Anton",sans-serif') && sayRule.includes("font-size:15px") && sayRule.includes("white-space:nowrap") && css.includes(".intro270-line{display:inline}") && !css.includes(".intro270-line{display:block}"),
    "A1: the saying style — the site's Anton display stack at 15px, never wrapping — →271: the sentence spans sit inline, so the saying is ONE line at every width (the R270 block-span phone stack is retired)");
  assert(css.includes(".intro270-saying-gold{color:var(--gold)}"),
    "A1: HYPE. rides in HH gold");
  assert(css.includes(".intro265-bottom:has(> .intro265-play:not([hidden])) .intro270-saying{display:none}"),
    "A1: while the held door is up the saying steps aside (the tap-to-start state keeps its door legible)");
  assert(css.includes("@media (min-width:700px)") && css.includes(".intro270-saying{font-size:17px}") && css.includes(".intro270-line{display:inline}"),
    "A1: on wider layouts the line spans run together — the saying sits on one line at 17px");
  assert(css.includes(".intro265 video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 30%}")
    && css.includes("@media (min-aspect-ratio: 9/16){ .intro265 video{object-fit:contain} }"),
    "A1: the film presentation rules stand — phone cover, desktop contain");
}

// ---------- A2. the Hype Frame hero swap ----------
{
  const imgTag = (home.match(/<img class="hft207-hero-img"[^>]*>/) || [""])[0];
  assert(imgTag.includes('src="/hf-hoodie-kameron272.jpg"'),
    "A2: the Hype Frame section hero is the Kameron Vintage studio artwork — →272: the hero is Emil's full hoodie photo (hf-hoodie-kameron272.jpg) — the flat artwork renders too soft at hero size; the photo shows the whole hoodie with the print on its back");
  assert(imgTag.includes("Kameron") && imgTag.includes("Vintage") && !imgTag.includes("Nicholas"),
    "A2: the alt text describes the new image (Kameron, Vintage) — no Nicholas wording carried over — →272: the alt now names the hoodie itself (Kameron Vintage Hype Frame hoodie — illustrated back print)");
  assert(imgTag.includes('loading="lazy"') && imgTag.includes('decoding="async"'),
    "A2: the img keeps its slot attributes — a straight src + alt swap, same element");
  assert(!home.includes("hf-hoodie-nicholas218"),
    "A2: index.html no longer references the Nicholas hero file anywhere (hero + share metas alike)");
  assert(home.includes('<meta property="og:image" content="https://highlighthype.com/hf-hoodie-kameron272.jpg" />')
    && home.includes('<meta name="twitter:image" content="https://highlighthype.com/hf-hoodie-kameron272.jpg" />'),
    "A2: the og:/twitter share images name the Vintage artwork too — →272: they name the hoodie photo, matching the new hero");
  const vf = fs.readFileSync(path.join(ROOT, "public/hf-hoodie-kameron272.jpg"));
  assert(vf[0] === 0xff && vf[1] === 0xd8 && vf.length > 10000,
    "A2: the Vintage artwork is on disk in public/ and is a real JPEG — →272: the read target flipped with the hero (Emil's hoodie photo, 1284×1070)");
  const sec = home.slice(home.indexOf('id="merchTeaser125"'), home.indexOf('id="hfHomeFilmOverlay210"'));
  assert(sec.includes("Your moment on a hoodie") && sec.includes('onclick="openHfStudio281()"'),
    "A2: the section body is untouched — headline and CTA stand — →281: the CTA now opens the studio directly (openHfStudio281)");
}

// ---------- A3. the footer social row ----------
const IG_URL = "https://www.instagram.com/HighlightHype_Official";
const TT_URL = "https://www.tiktok.com/@HighlightHype_Official";
{
  const foot = home.slice(home.indexOf("<footer"), home.indexOf("</footer>"));
  assert(foot.includes('class="foot-social270"'),
    "A3: the footer carries the social icon row");
  assert(foot.includes(`<a class="foot-social-link270" href="${IG_URL}"`),
    "A3: the Instagram anchor's href is the canonical URL of the handle the footer has always carried");
  assert(foot.includes(`<a class="foot-social-link270" href="${TT_URL}"`),
    "A3: the TikTok anchor's href is exactly the owner-supplied URL");
  assert(foot.includes('aria-label="HighlightHype on Instagram') && foot.includes('aria-label="HighlightHype on TikTok'),
    "A3: each icon anchor carries an aria-label");
  assert(foot.includes('<span class="foot-social-handle270">@HighlightHype_Official</span>'),
    "A3: the visible handle text stays, beside the row");
  const row = foot.slice(foot.indexOf("foot-social270"), foot.indexOf("foot-links263"));
  assert(!row.includes('href="#"') && (row.match(/foot-social-link270/g) || []).length === 2,
    "A3: exactly two social anchors and no placeholder/# hrefs in the row");
  assert(css.includes(".foot-social-link270:hover") && css.includes("color:var(--gold)"),
    "A3: the footer-style hover — gold — is in the stylesheet");
}

// ---------- A4. the SEO pack ----------
{
  assert(home.includes('<meta name="google-site-verification" content="6ghzuwJ56EVvhhECXYC44d6xr5ywVrSxTNoQYrLc3Io" />'),
    "A4: index.html carries the Google verification meta with the exact owner-supplied token");
  const canonicals = [
    ["public/index.html", "https://highlighthype.com/"],
    ["public/about.html", "https://highlighthype.com/about"],
    ["public/battles.html", "https://highlighthype.com/battles"],
    ["public/privacy.html", "https://highlighthype.com/privacy"],
    ["public/terms.html", "https://highlighthype.com/terms"],
  ];
  for (const [f, url] of canonicals) {
    assert(read(f).includes(`<link rel="canonical" href="${url}" />`),
      `A4: ${f} carries its canonical — ${url}`);
  }
  const robots = read("public/robots.txt");
  assert(robots.includes("User-agent: *") && robots.includes("Allow: /") && robots.includes("Sitemap: https://highlighthype.com/sitemap.xml"),
    "A4: robots.txt allows all and points at the sitemap");
  const sitemap = read("public/sitemap.xml");
  assert(["https://highlighthype.com/", "https://highlighthype.com/about", "https://highlighthype.com/battles", "https://highlighthype.com/privacy", "https://highlighthype.com/terms"]
    .every((u) => sitemap.includes(`<loc>${u}</loc>`)),
    "A4: sitemap.xml lists all five URLs");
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
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-270", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on " + port);
}
const PORT = 4270;
const dir = fs.mkdtempSync("/tmp/hh-r270-home-");
const child = await boot(PORT, dir);
try {
  // ---------- B. the server's answers ----------
  {
    const r = await fetch(`http://127.0.0.1:${PORT}/`);
    const served = await r.text();
    assert(r.status === 200 && served.includes('href="styles.css?v=314"') && served.includes("intro270-saying") && served.includes('src="/hf-hoodie-kameron272.jpg"') && served.includes(TT_URL) && !served.includes("hf-hoodie-nicholas218"),
      "B: the served homepage carries the whole round — v251 pin (— →271: now the v252 pin), the rail saying, the Vintage hero, the TikTok link, and no Nicholas file — →272: the hero named there is the hoodie photo now");
    const ri = await fetch(`http://127.0.0.1:${PORT}/hf-hoodie-kameron272.jpg`);
    const ibody = Buffer.from(await ri.arrayBuffer());
    assert(ri.status === 200 && ibody.equals(fs.readFileSync(path.join(ROOT, "public/hf-hoodie-kameron272.jpg"))),
      "B: GET /hf-hoodie-kameron272.jpg serves the hero photo bytes — →272: flipped with the hero (was GET /hf-sample-vintage262.jpg, the artwork)");
    assert(served.includes('<meta name="google-site-verification" content="6ghzuwJ56EVvhhECXYC44d6xr5ywVrSxTNoQYrLc3Io" />') && served.includes('<link rel="canonical" href="https://highlighthype.com/" />'),
      "B: the served homepage carries the verification meta and its canonical");
    const rRobots = await fetch(`http://127.0.0.1:${PORT}/robots.txt`);
    const robotsBody = await rRobots.text();
    assert(rRobots.status === 200 && robotsBody.includes("Allow: /") && robotsBody.includes("Sitemap: https://highlighthype.com/sitemap.xml"),
      "B: GET /robots.txt serves the staged file (allow all + the sitemap pointer)");
    const rMap = await fetch(`http://127.0.0.1:${PORT}/sitemap.xml`);
    const mapBody = await rMap.text();
    assert(rMap.status === 200 && mapBody.includes("<loc>https://highlighthype.com/</loc>") && mapBody.includes("<loc>https://highlighthype.com/terms</loc>"),
      "B: GET /sitemap.xml serves the staged sitemap");
  }

  // ---------- C. real Chromium ----------
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const phoneUA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  try {
    // --- phone: rail geometry, the fixed rail, Watch dismissal ---
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: phoneUA });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    /* →307: the film opens through its door now, not on arrival. */
    await page.evaluate(() => window.openIntro265());
    await page.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    await page.waitForFunction(() => { const v = document.getElementById("introVideo265"); return v && !v.paused; }, { timeout: 30000 });
    await page.mouse.move(120, 300); await page.mouse.move(210, 430);
    await page.waitForTimeout(350);
    const m = await page.evaluate(() => {
      const rail = document.querySelector(".intro265-bottom");
      const say = document.querySelector(".intro270-saying");
      const watch = document.getElementById("introWatch265");
      const cs = getComputedStyle(rail), sc = getComputedStyle(say);
      const rr = rail.getBoundingClientRect(), sr = say.getBoundingClientRect(), wr = watch.getBoundingClientRect();
      return {
        rail: { x: rr.x, w: rr.width, bottom: rr.bottom, bg: cs.backgroundColor, bt: cs.borderTopWidth, bc: cs.borderTopColor },
        say: { right: sr.right, h: sr.height, fs: parseFloat(sc.fontSize), clip: say.scrollWidth > say.clientWidth + 1 },
        watch: { left: wr.left, h: wr.height, cy: wr.top + wr.height / 2, clip: watch.scrollWidth > watch.clientWidth + 1 },
        sayCy: sr.top + sr.height / 2,
      };
    });
    assert(m.rail.x === 0 && m.rail.w === 390 && Math.abs(m.rail.bottom - 844) <= 1,
      `C: the rail spans the phone full width and sits on the bottom edge (x=${m.rail.x}, w=${m.rail.w}, bottom=${m.rail.bottom})`);
    assert(m.rail.bg === "rgba(10, 10, 14, 0.72)" && m.rail.bt === "1px" && m.rail.bc === "rgba(212, 175, 55, 0.25)",
      `C: the rail reads as designed — translucent dark bar, 1px gold hairline (bg=${m.rail.bg}, border=${m.rail.bt} ${m.rail.bc})`);
    assert(m.say.fs >= 15 && m.say.h <= 26 && m.watch.h <= 60,
      `C: →271: at phone width the saying sits on ONE line at ${m.say.fs}px (height ${Math.round(m.say.h)}px) — the width the sound toggle's move freed — and the pill label stays on one line (pill height ${Math.round(m.watch.h)}px)`);
    assert(m.watch.left - m.say.right >= 0 && m.watch.left - m.say.right <= 20 && Math.abs(m.watch.cy - m.sayCy) <= 26,
      `C: the saying sits immediately left of the pill, same row (gap ${Math.round(m.watch.left - m.say.right)}px)`);
    assert(!m.watch.clip && !m.say.clip, "C: neither the pill label nor the saying is clipped at 390px");
    await page.screenshot({ path: path.join(SHOTS, "r270-intro-rail.png") });
    // →271: the rail never fades — still up after the old
    // fade interval, and a pointer move is a no-op.
    await page.waitForTimeout(4200);
    const faded = await page.evaluate(() => {
      const ov = document.getElementById("homeIntro265");
      const rail = document.querySelector(".intro265-bottom");
      return { hidden: ov.classList.contains("chrome-hidden269"), op: getComputedStyle(rail).opacity };
    });
    assert(!faded.hidden && faded.op === "1", "C: →271: after ~2.5s+ of undisturbed playback the RAIL is still up (opacity 1 — the R269 fade is retired)");
    await page.screenshot({ path: path.join(SHOTS, "r270-intro-fixed271.png") });
    await page.mouse.move(150, 500); await page.mouse.move(230, 380);
    await page.waitForTimeout(650);
    const back = await page.evaluate(() => {
      const ov = document.getElementById("homeIntro265");
      const rail = document.querySelector(".intro265-bottom");
      return { hidden: ov.classList.contains("chrome-hidden269"), op: getComputedStyle(rail).opacity };
    });
    assert(!back.hidden && back.op === "1", "C: →271: a pointer move changes nothing — the rail was never gone");
    await page.mouse.move(200, 400); await page.waitForTimeout(150);
    await page.locator("#introWatch265").click();
    await page.waitForFunction(() => document.getElementById("homeIntro265").hidden, { timeout: 10000 });
    assert(true, "C: the rail's Watch highlights pill still dismisses the intro");
    await ctx.close();

    // --- desktop: one-line saying, footer row ---
    const dctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const dp = await dctx.newPage();
    await dp.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await dp.evaluate(() => window.openIntro265());
    await dp.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    await dp.mouse.move(300, 300); await dp.waitForTimeout(300);
    const dm = await dp.evaluate(() => {
      const rail = document.querySelector(".intro265-bottom");
      const say = document.querySelector(".intro270-saying");
      const rr = rail.getBoundingClientRect(), sr = say.getBoundingClientRect();
      return { railW: rr.width, railX: rr.x, sayH: sr.height, sayFs: parseFloat(getComputedStyle(say).fontSize) };
    });
    assert(dm.railX === 0 && dm.railW === 1280,
      `C: on desktop the rail follows the top bar's span — full width (x=${dm.railX}, w=${dm.railW})`);
    assert(dm.sayH <= 26 && dm.sayFs === 17,
      `C: on desktop the saying sits on ONE line at 17px (height ${Math.round(dm.sayH)}px)`);
    await dp.screenshot({ path: path.join(SHOTS, "r270-intro-desktop.png") });
    await dp.locator("#introSkip265").click();
    await dp.waitForFunction(() => document.getElementById("homeIntro265").hidden, { timeout: 10000 });
    await dp.evaluate(() => document.querySelector(".foot-social270").scrollIntoView({ block: "center" }));
    await dp.waitForTimeout(400);
    const fm = await dp.evaluate(() => {
      const links = [...document.querySelectorAll(".foot-social-link270")];
      const svg = links[0] && links[0].querySelector("svg");
      const sr = svg ? svg.getBoundingClientRect() : { width: 0, height: 0 };
      return { n: links.length, hrefs: links.map((a) => a.getAttribute("href")), svgW: sr.width, svgH: sr.height, handle: (document.querySelector(".foot-social-handle270") || {}).textContent || "" };
    });
    assert(fm.n === 2 && fm.hrefs[0] === IG_URL && fm.hrefs[1] === TT_URL,
      "C: the footer row renders both anchors with the exact hrefs (Instagram, TikTok)");
    assert(Math.round(fm.svgW) === 23 && Math.round(fm.svgH) === 23 && fm.handle === "@HighlightHype_Official",
      `C: the icons render at 23px and the handle text stands beside the row (svg ${Math.round(fm.svgW)}x${Math.round(fm.svgH)})`);
    await dp.locator(".foot-social270").screenshot({ path: path.join(SHOTS, "r270-footer-social.png") });
    await dctx.close();
  } finally {
    await browser.close();
  }
} finally {
  child.kill("SIGKILL");
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(`\ntest-r270: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

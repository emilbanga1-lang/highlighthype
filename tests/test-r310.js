/* Round 310 (2026-12-04, Emil): the arrival reversal + the
   mobile hero slide-1 rebuild.
   (1) NO ARRIVAL SWIPE PAGE: Round 309's arrival feed is
   removed the same morning it shipped (Emil, on his phone:
   it doesn't look good — take them directly to the
   homepage). A fresh load of / lands on the homepage on
   desktop and phone; the "Continue to homepage" pill is
   gone from the feed top bar and the end card; the feed
   itself still opens from a play, and the film still never
   plays on arrival.
   (2) MOBILE HERO SLIDE 1 (the hm309 carousel): the
   featured clip is landscape GameChanger footage (the
   stream encode is 1280×720). In R309's tall cover crop
   the play sat small behind the headline, the caption
   collided with the Play button, and the burned-in
   GAMECHANGER banner rode across the top. Now the clip
   sits in a wide frame at the slide's top — aspect
   1280/620, cover, bottom-anchored — so the top 100px of
   the footage (13.9%) falls outside the frame. The banner
   was measured on the master: its slate ends at y≈48 of
   1080 (4.4%), ≈32px in the 720 encode — out with ~68px
   of sky to spare, the bottom of the frame (home plate,
   the batter) untouched. Headline, sub, Play button and
   caption stack BELOW the frame; the caption gets its
   own line. Slides 2/3 are R309's, untouched; the desktop
   hero is byte-for-byte R306/R307.
   The fixture night is PINNED to 2026-12-02 (test-r299). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
const FIXTURE = path.join(NIGHTLY, "2026-12-02", "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: the 2026-12-02 nightly backup DB exists");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r310-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
fs.cpSync(path.join(NIGHTLY, "2026-12-02", "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });
const SHOTS = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r310-shots-"));

const PORT = 9010, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r310-owner-token";

const server = spawn(process.execPath, ["server.js"], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT), DATA_DIR, OWNER_TOKEN: OWNER,
    SMTP_USER: "owner@example.com", SMTP_PASS: "x",
    HH_MAIL_CAPTURE: path.join(DATA_DIR, "mail.jsonl"),
    OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "",
    HH_NO_FFMPEG: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1",
    HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", (d) => (serverLog += d));
server.stderr.on("data", (d) => (serverLog += d));

/* banner-slate pixel scan: the GAMECHANGER slate measured
   on the master is RGB ≈ (98,108,117); the dusk sky behind
   it is ≈ (154,168,181) — far outside this band. The scan
   region is where the slate would sit if the crop failed:
   top-center of the frame (the slate is centered in the
   footage, ~16% of its width, at its very top). Scene
   grays elsewhere (light poles at the edges) are outside
   the region by construction. Returns the matching
   fraction OF THE REGION. */
const scanSlate = (pngPath) => {
  const rawPath = pngPath + ".raw";
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", pngPath, "-f", "rawvideo", "-pix_fmt", "rgb24", rawPath]);
  const buf = fs.readFileSync(rawPath);
  const info = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", pngPath]).toString().trim().split(",");
  const w = Number(info[0]), h = Number(info[1]);
  const x0 = Math.floor(w * 0.36), x1 = Math.ceil(w * 0.64), y1 = Math.ceil(h * 0.14);
  let match = 0, total = 0;
  for (let y = 0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * w + x) * 3, r = buf[i], g = buf[i + 1], b = buf[i + 2];
    total++;
    if (r >= 82 && r <= 114 && g >= 92 && g <= 124 && b >= 100 && b <= 134 && b > r + 3 && b >= g + 1) match++;
  }
  return { frac: total ? match / total : 0, w, h };
};

let browser = null;
try {
  for (let i = 0; i < 60; i++) { try { const h = await fetch(BASE + "/api/health"); if (h.ok) break; } catch { /* not up yet */ } await sleep(500); }

  /* ---------- A. statics ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=322"'), "A: app.js pin is v310");
  assert(home.includes('href="styles.css?v=322"'), "A: styles pin is v310");
  assert(!home.includes('id="feedContinue309"'), "A: the Continue pill is out of the feed top bar markup");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(!appSrc.includes("function maybeOpenArrivalFeed309") && !appSrc.includes("function arrivalFeedIds309") && !appSrc.includes("function arrivalFeedShouldShow309"), "A: the R309 arrival block is removed from app.js");
  assert(!appSrc.includes("function feedContinue309"), "A: feedContinue309 is removed from app.js");
  assert(appSrc.includes("Round 310") && appSrc.includes("hm310-frame") && appSrc.includes('P === "hm309"'), "A: the Round 310 mobile slide-1 branch is in hd302HeroHtml");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(!cssSrc.includes(".feed309-continue{"), "A: the Continue pill's styles are removed");
  assert(cssSrc.includes(".hm309-hero .hm310-frame{") && cssSrc.includes("aspect-ratio:1280/620"), "A: the wide crop frame rule shipped (aspect 1280/620)");
  assert(cssSrc.includes("object-position:50% 100%"), "A: the frame's media is bottom-anchored (object-position 50% 100%)");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
  const fanGeom = (page, heroSel) => page.evaluate((hs) => {
    const hero = document.querySelector(hs);
    const slide = hero.querySelectorAll(".hd306-slide")[2];
    const sr = slide.getBoundingClientRect();
    const items = [...slide.querySelectorAll(".hd307-fan figure")].map((f) => {
      const r = f.querySelector("img").getBoundingClientRect();
      return { x: r.x - sr.x, y: r.y - sr.y, right: r.right - sr.x, bottom: r.bottom - sr.y, w: r.width, h: r.height, crown: f.classList.contains("hd307-crown") };
    });
    return { slide: { w: sr.width, h: sr.height }, items };
  }, heroSel);
  const fanAsserts = (g, tag) => {
    assert(g.items.length === 5, tag + ": the fan has five pieces (got " + g.items.length + ")");
    g.items.forEach((it, i) => {
      assert(it.x >= -1 && it.y >= -1 && it.right <= g.slide.w + 1 && it.bottom <= g.slide.h + 1,
        tag + ": piece " + (i + 1) + (it.crown ? " (Crown)" : "") + " is fully inside the slide");
    });
    for (let i = 0; i < g.items.length; i++) for (let j = i + 1; j < g.items.length; j++) {
      const a = g.items[i], b = g.items[j];
      const ox = Math.min(a.right, b.right) - Math.max(a.x, b.x);
      const oy = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
      const area = (ox > 0 && oy > 0) ? ox * oy : 0;
      assert(area <= 30, tag + ": pieces " + (i + 1) + " and " + (j + 1) + " do not overlap (area " + Math.round(area) + "px²)");
    }
    const crown = g.items.find((it) => it.crown);
    assert(!!crown && crown.w >= 90, tag + ": the Crown slab is full-size (w " + (crown ? Math.round(crown.w) : 0) + "px)");
  };

  /* ---------- B. desktop arrival: straight to the homepage ---------- */
  const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageB = await ctxB.newPage();
  pageB.on("pageerror", (e) => console.log("  [pageerror:desk]", String(e).slice(0, 200)));
  await pageB.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const arrB = await pageB.evaluate(() => {
    const s1 = document.querySelector("#hd302Hero .hd306-slide");
    const cap = s1 ? s1.querySelector(".hd302-hero-cap") : null;
    return { feedOpen: feed189.open, feedHidden: document.querySelector("#feed189").hidden,
      lock: document.body.classList.contains("feed-open189"),
      filmHidden: document.querySelector("#homeIntro265").hidden,
      deskSlide1: s1 ? { scrim: !!s1.querySelector(".hd302-hero-scrim"), hmFrame: !!s1.querySelector(".hm310-frame"), capPos: cap ? getComputedStyle(cap).position : "" } : null,
      hmFrameAnywhere: !!document.querySelector("#hd302Hero .hm310-frame") };
  });
  assert(arrB.feedOpen === false && arrB.feedHidden === true && arrB.lock === false, "B1: a fresh desktop load lands on the homepage — no feed overlay, no scroll lock");
  assert(arrB.filmHidden === true, "B1: and no film on arrival (R307 stands)");
  assert(arrB.deskSlide1 && arrB.deskSlide1.scrim === true && arrB.deskSlide1.capPos === "absolute" && arrB.hmFrameAnywhere === false, "B2: the DESKTOP hero slide 1 is the classic overlay form (scrim + absolute caption, no hm310 frame) — R310 is mobile-only");

  /* ---------- C. phone: the landing + slide 1 layout ---------- */
  const ctxC = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageC = await ctxC.newPage();
  pageC.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await pageC.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const landC = await pageC.evaluate(() => ({ feedOpen: feed189.open, feedHidden: document.querySelector("#feed189").hidden, pill: !!document.querySelector("#feedContinue309") }));
  assert(landC.feedOpen === false && landC.feedHidden === true, "C1: a fresh phone load lands on the homepage — no arrival feed");
  assert(landC.pill === false, "C1: no Continue pill in the DOM");
  /* →311 SUPERSESSION: the phone hero is no longer a
     carousel slide — Emil's mock made it a permanent
     hero (one wide frame, the copy overlaid, no slides
     to lay out). The slide-1 layout this section
     measured (the 1280×620 window, copy below the frame,
     the caption in flow) retired with the .hm310-frame
     markup; the permanent hero's geometry is test-r311's
     section C/D ground. What stays live here: the
     landing itself (C1 above) and the new hero's form. */
  const heroC310 = await pageC.evaluate(() => { const hero = document.querySelector("#hm309Hero"); return { frame: !!hero.querySelector(".hm311-frame"), slides: hero.querySelectorAll(".hd306-slide").length, hm310: !!hero.querySelector(".hm310-frame") }; });
  assert(heroC310.frame === true && heroC310.slides === 0 && heroC310.hm310 === false, "C2: →311 — the phone hero is the permanent R311 frame (no carousel slides, no hm310 frame)");

  /* ---------- D. the banner crop, on the Kameron clip itself ---------- */
  /* The fixture's featured play is the current contest
     leader; the banner rule is about the champion's clip —
     render the mobile hero from play 75 through the page's
     own markup function and read THAT video's encode. */
  await pageC.evaluate(() => {
    const h = (typeof ALL_PLAYS !== "undefined" ? ALL_PLAYS : []).find((p) => Number(p.id) === 75);
    document.getElementById("hm309Hero").innerHTML = hd302HeroHtml(h, "hm309");
    if (typeof hm309Go === "function") hm309Go(0);
  });
  await pageC.waitForFunction(() => { const v = document.querySelector("#hm309Hero .hd306-video"); return v && v.videoWidth === 1280 && v.videoHeight === 720; }, null, { timeout: 20000 }).catch(() => {});
  /* →311 SUPERSESSION: the crop geometry + pixel proof
     this section ran belonged to the retired .hm310
     frame. The shipped hero crops deeper (the 125%
     media box), proven the same three ways — geometry,
     pixel scan, letterboxed positive control — in
     test-r311's section D. The encode fact stands and
     still feeds that proof. */
  const encD = await pageC.evaluate(() => { const v = document.querySelector("#hm309Hero .hd306-video"); return { vw: v.videoWidth, vh: v.videoHeight }; });
  assert(encD.vw === 1280 && encD.vh === 720, "D1: the featured Kameron stream encode is 1280×720 (got " + encD.vw + "×" + encD.vh + ")");

  /* ---------- E. the feed door (the mobile slides retired →311) ---------- */
  /* →311 SUPERSESSION: E1/E2 (the mobile hoodie fit and
     the phone fan) retired with the mobile carousel —
     phones have no slides 2/3 anymore. The fan's
     geometry is desktop ground (test-r309 B7, test-r311
     B3); the hoodie lives on the merch pair card
     (test-r311 H2). */
  /* the feed still opens from a play and closes (feed
     internals are the r189 family's ground — this is the
     R310 smoke: the door the arrival used to use) */
  await pageC.evaluate(() => { const ids = ALL_PLAYS.slice(0, 3).map((p) => p.id); window.openFeed189(ids, ids[0], null); });
  await sleep(900);
  const feedE = await pageC.evaluate(() => feed189.open);
  assert(feedE === true, "E3: the feed still opens from a play on the phone");
  await pageC.click("#feedClose189");
  await sleep(600);
  const feedE2 = await pageC.evaluate(() => feed189.open);
  assert(feedE2 === false, "E3: and the ✕ closes it — the feed's exits are its own again");

  /* ---------- F. deep links keep their landings ---------- */
  const ctxF = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageF = await ctxF.newPage();
  await pageF.goto(BASE + "/#play-75", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const deepF = await pageF.evaluate(() => ({ feedOpen: feed189.open, detail: typeof detailPlayId !== "undefined" ? detailPlayId : null }));
  assert(deepF.feedOpen === false && deepF.detail === 75, "F1: a #play-75 deep link opens the play's detail, no feed on arrival (detail=" + deepF.detail + ")");
  const ctxF2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageF2 = await ctxF2.newPage();
  await pageF2.goto(BASE + "/battles", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const batF = await pageF2.evaluate(() => ({ feedOpen: feed189.open, battles: !document.querySelector("#viewBattles").hidden }));
  assert(batF.feedOpen === false && batF.battles === true, "F2: /battles still opens Battles");

  console.log(`test-r310: ${ok} passed, ${failed} failed`);
  console.log("shots: " + SHOTS);
  if (failed) { console.log(serverLog.slice(-800)); process.exitCode = 1; }
} catch (e) {
  failed++;
  console.log("  ✗ suite error:", String(e && e.message || e).slice(0, 300));
  console.log(serverLog.slice(-800));
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
  try { fs.rmSync(DATA_DIR, { recursive: true, force: true }); } catch { /* tmp litter is reaped by the OS */ }
}

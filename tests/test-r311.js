/* Round 311 (2026-12-04, Emil's mobile mock + his two
   desktop notes): the phone homepage rebuild, built 1:1
   to the mock Emil sent and approved ("Correct").
   PHONE (below 1024px), in order:
   (1) THE PERMANENT HERO — the R309/R310 mobile carousel
   retires. One hero: the featured play in a wide crop
   frame (aspect 8/5, the mock's proportions), headline +
   sub over its lower corner, one button naming the play
   ("Watch Kameron's Walk-Off") into the feed. The R310
   GAMECHANGER crop deepens: the media box is 125% of the
   frame height, bottom-anchored, so the top fifth of the
   footage — the slate's band included — falls outside
   the frame and the play renders larger.
   (2) MORE PLAYS — the Round 230 rail under its mock
   name: three large swipeable tiles (board order, the
   standing exclusions), titles overlaid on the posters,
   a play badge, View all in the head.
   (3) HYPE OF THE MONTH — one card: the contest month
   under the title, This Month / Hall of Fame pill tabs
   (the R296 default stands), top-3 rows with the vote
   pills at the rows' right edge, "Vote for Your
   Favorite" riding the Watch board door, and the
   "Post your play to enter" line that replaces the
   Round 261 prize banner (its section stands down on
   phones now).
   (4) THE MERCH PAIR — "His walk-off. His hoodie. His
   1-of-1.": the Hype Frame card (the champion's hoodie
   whole, nothing over the artwork) beside the Moment
   Pack card (the Crown slab fronting the four designs),
   taking the Round 125 merch teaser's place in the flow
   (the teaser stands down below 1024px).
   Then the board, Today's Battle, the brand band and
   the footer, as they were.
   DESKTOP (Emil's two notes): the hero headline shrinks
   (clamp(38px,4.2vw,58px) → clamp(30px,3.2vw,44px)) so
   the video reads, and slide 3's fan + copy stop
   colliding — the fan is 240px tall (was 330) and the
   copy block 240px wide (was 300); at the old sizes the
   fan's first column hid the middle of the sub-line at
   every desktop width. (→313: the fan is 312px tall now —
   R311's shrink overshot on space; the copy block and its
   indent stand as R311 left them, and the fan geometry
   asserts below still bind at the new size.)
   The fixture night is PINNED to 2026-12-02 (test-r299).
   In the fixture the featured play is Charlotte's karate
   clip (December's only entry; the crowning lives in the
   Dec 3 backup), so the hero button reads "Watch
   Charlotte's Highlight" here — the Kameron form is
   asserted against play 75's own render in section D.
   →314 (2026-12-04): Emil, live on his phone — "The
   text is all over the video? Also, do we need a big
   play button like that." The overlay stack and the
   pill are GONE from the phone hero: the frame plays
   clean, the copy (headline, sub, and a gold TEXT LINK
   naming the play) stands below the frame, and the
   frame itself is the tap target. Sections C, D and I
   below are repaired to that truth (marked →314); the
   crop proof in D is unchanged — it measures the same
   frame. test-r314 carries the new layout's own
   assertions.    →326 REPAIRS (2026-12-05, annotate-only): the hero link
   reads as the on-video watch label (C/D/I sections), and
   the card section drives two entries before its race
   asserts — the fixture's single entry renders the card's
   featured mode natively now (test-r326 owns it).
*/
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

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r311-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
fs.cpSync(path.join(NIGHTLY, "2026-12-02", "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });
const SHOTS = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r311-shots-"));

const PORT = 9011, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r311-owner-token";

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

/* The banner-slate pixel scan, carried from test-r310:
   the GAMECHANGER slate is RGB ≈ (98,108,117); the dusk
   sky behind it is far outside this band. The scan region
   is where the slate would sit if the crop failed. */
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
  assert(home.includes('src="app.js?v=328"'), "A: app.js pin is v311");
  assert(home.includes('href="styles.css?v=328"'), "A: styles pin is v311");
  assert(home.includes('id="homeShop324"') && home.includes('His walk-off. <span class="gold">His hoodie.</span>') && !home.includes('id="homePair311"'), "A: →324 REPAIR — the compact Hype Frame shop section replaces the merch pair in the markup (the pair is gone; its headline line survives on the shop card) — →325: the headline needle reads the card's real h2 markup (with its gold span) — the R324 needle's contiguous string lived only inside a source comment, which R325 strips at serve time");
  assert(home.includes('id="homeLbMonth311"') && home.includes('id="homeLbVote311"') && home.includes("Vote for This Month's Winner"), "A: →324 — the Hype of the Month card carries the month line and the Vote button (R324 label: Vote for This Month's Winner)");
  assert(home.includes('<h2 class="hm230-title">Highlights</h2>'), "A: the rail's head reads Highlights (→327 retitle of the More Plays row)");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("function hm311HeroHtml") && appSrc.includes("Round 311"), "A: the permanent-hero builder shipped");
  assert(!appSrc.includes("function hm309Arm") && !appSrc.includes("window.hm309Go"), "A: the mobile carousel controller is retired");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes("aspect-ratio:8/5") && cssSrc.includes("height:125%"), "A: the hero frame is 8/5 with the 125% media box (the deepened crop)");
  assert(cssSrc.includes("height:min(312px,calc(100% - 24px))"), "A: the desktop fan is 312px tall — →313 REPAIR: R311's 240px shrink (from 330) fixed the collision but left the spread floating in empty slide (Emil's laptop photos); R313 grows it back to 312px, the largest size whose first piece still clears the copy — test-r313 measures the boxes at 1280/1440/1920");
  assert(cssSrc.includes("clamp(30px,3.2vw,44px)"), "A: the desktop hero headline is the reduced clamp");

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
    const sub = slide.querySelector(".hd302-hero-sub");
    const sr2 = sub ? sub.getBoundingClientRect() : null;
    const prev = hero.querySelector(".hd306-prev");
    const pr = prev ? prev.getBoundingClientRect() : null;
    return { slide: { w: sr.width, h: sr.height }, items,
      prevArrow: pr ? { x: pr.x - sr.x, y: pr.y - sr.y, right: pr.right - sr.x, bottom: pr.bottom - sr.y } : null,
      sub: sr2 ? { x: sr2.x - sr.x, y: sr2.y - sr.y, right: sr2.right - sr.x, bottom: sr2.bottom - sr.y } : null };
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
    /* Emil's desktop note: the fan hid the middle of the
       sub-line. The sub's box must clear EVERY fan piece. */
    assert(!!g.sub, tag + ": the sub-line is present on slide 3");
    if (g.sub && g.prevArrow) {
      const ox = Math.min(g.sub.right, g.prevArrow.right) - Math.max(g.sub.x, g.prevArrow.x);
      const oy = Math.min(g.sub.bottom, g.prevArrow.bottom) - Math.max(g.sub.y, g.prevArrow.y);
      const area = (ox > 0 && oy > 0) ? ox * oy : 0;
      assert(area === 0, tag + ": the sub-line also clears the carousel's Prev arrow (overlap " + Math.round(area) + "px² — the arrow covered its left edge)");
    }
    if (g.sub) g.items.forEach((it, i) => {
      const ox = Math.min(g.sub.right, it.right) - Math.max(g.sub.x, it.x);
      const oy = Math.min(g.sub.bottom, it.bottom) - Math.max(g.sub.y, it.y);
      const area = (ox > 0 && oy > 0) ? ox * oy : 0;
      assert(area === 0, tag + ": the sub-line clears fan piece " + (i + 1) + " (overlap " + Math.round(area) + "px²)");
    });
  };

  /* ---------- B. desktop: arrival, smaller headline, the fan fix ---------- */
  const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageB = await ctxB.newPage();
  pageB.on("pageerror", (e) => console.log("  [pageerror:desk]", String(e).slice(0, 200)));
  await pageB.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const arrB = await pageB.evaluate(() => ({
    feedOpen: feed189.open, filmHidden: document.querySelector("#homeIntro265").hidden,
    pairDisplay: getComputedStyle(document.querySelector("#homeShop324")).display,
    titlePx: parseFloat(getComputedStyle(document.querySelector("#hd302Hero .hd302-hero-title")).fontSize),
  }));
  assert(arrB.feedOpen === false && arrB.filmHidden === true, "B1: a fresh desktop load lands on the homepage — no feed, no film");
  assert(arrB.pairDisplay === "none", "B1: →324 — the compact shop section is mobile-only like the pair it replaced (display " + arrB.pairDisplay + " at 1280px; desktop carries its own Hype Frame card)");
  assert(arrB.titlePx <= 46, "B2: the desktop hero headline is reduced (computed " + arrB.titlePx.toFixed(1) + "px at 1280 — the old clamp gave ~54px)");
  await pageB.evaluate(() => window.hd306Go(2));
  await sleep(900);
  fanAsserts(await fanGeom(pageB, "#hd302Hero"), "B3 (desktop fan)");
  await pageB.screenshot({ path: path.join(SHOTS, "r311-desktop-slide3.png") });

  /* ---------- C. phone: the permanent hero ---------- */
  const ctxC = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageC = await ctxC.newPage();
  pageC.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await pageC.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const heroC = await pageC.evaluate(() => {
    const hero = document.querySelector("#hm309Hero");
    const frame = hero.querySelector(".hm311-frame");
    const fr = frame.getBoundingClientRect();
    const R = (el) => { const r = el.getBoundingClientRect(); return { top: r.top - fr.top, bottom: r.bottom - fr.top, left: r.left - fr.left, right: r.right - fr.left, w: r.width, h: r.height }; };
    const v = hero.querySelector(".hd306-video");
    return { feedOpen: feed189.open,
      slides: hero.querySelectorAll(".hd306-slide").length, tracks: hero.querySelectorAll(".hd306-track").length, dots: hero.querySelectorAll(".hd306-dot").length,
      frame: { w: fr.width, h: fr.height },
      title: R(hero.querySelector(".hm314-copy .hd302-hero-title")),
      label: R(hero.querySelector(".hero-watch326")),
      labelText: hero.querySelector(".hero-watch326").textContent.replace(/\s+/g, " ").trim(),
      overlayGone: !hero.querySelector(".hm311-overlay") && !hero.querySelector(".hm311-scrim") && !hero.querySelector(".hd302-hero-btn"),
      video: v ? { paused: v.paused, ready: v.readyState } : null };
  });
  assert(heroC.feedOpen === false, "C1: a fresh phone load lands on the homepage — no arrival feed");
  assert(heroC.slides === 0 && heroC.tracks === 0 && heroC.dots === 0, "C1: the mobile carousel is gone — no slides, track or dots in the hero");
  const ratioHero = heroC.frame.w / heroC.frame.h;
  assert(Math.abs(ratioHero - 1.6) < 0.03, "C2: the hero frame is the mock's wide frame (ratio " + ratioHero.toFixed(3) + " ≈ 8/5)");
  assert(heroC.overlayGone === true, "C3: →314 REPAIR — the overlay stack is gone from the phone hero (no overlay, no scrim, no pill; R311 asserted them over the frame — Emil: \"The text is all over the video\")");
  assert(heroC.title.top >= heroC.frame.h - 1 && heroC.label.bottom <= heroC.frame.h + 1 && heroC.label.top >= 0, "C3: →314 — headline stands BELOW the frame (title top " + Math.round(heroC.title.top) + " vs frame height " + Math.round(heroC.frame.h) + "); →326 — the link that stood under it is retired and its successor, the watch label, rides INSIDE the frame's bottom-left");
  const hostC = await pageC.evaluate(() => ({ hostH: document.querySelector("#hm309Hero").getBoundingClientRect().height, frameH: document.querySelector(".hm311-frame").getBoundingClientRect().height, copyH: document.querySelector(".hm314-copy").getBoundingClientRect().height, frameW: document.querySelector(".hm311-frame").getBoundingClientRect().width }));
  assert(Math.abs(hostC.hostH - (hostC.frameH + hostC.copyH)) <= 3, "C5: →314 — the hero host hugs frame + copy block, no dead well (host " + Math.round(hostC.hostH) + " vs frame " + Math.round(hostC.frameH) + " + copy " + Math.round(hostC.copyH) + "; R311 measured host vs frame alone, when the frame was the whole hero)");
  assert(hostC.frameW >= 385, "C5: the hero is full-bleed like the mock (frame " + Math.round(hostC.frameW) + "px wide on a 390px phone)");
  assert(/Watch Charlotte/.test(heroC.labelText), "C3: →314 — the hero link names the featured play; →326 — the on-video label carries the line (\"" + heroC.labelText + "\" — the fixture's featured play is Charlotte)");
  assert(heroC.video && heroC.video.paused === false, "C4: the hero video is playing on the landing");
  await pageC.screenshot({ path: path.join(SHOTS, "r311-phone-hero.png") });

  /* ---------- D. the banner crop, on the Kameron clip itself ---------- */
  await pageC.evaluate(() => {
    const h = (typeof ALL_PLAYS !== "undefined" ? ALL_PLAYS : []).find((p) => Number(p.id) === 75);
    document.getElementById("hm309Hero").innerHTML = hm311HeroHtml(h);
  });
  await pageC.waitForFunction(() => { const v = document.querySelector("#hm309Hero .hd306-video"); return v && v.videoWidth === 1280 && v.videoHeight === 720; }, null, { timeout: 20000 }).catch(() => {});
  const geoD = await pageC.evaluate(() => {
    const v = document.querySelector("#hm309Hero .hd306-video");
    const frame = document.querySelector("#hm309Hero .hm311-frame");
    const fr = frame.getBoundingClientRect(), vr = v.getBoundingClientRect();
    const label = document.querySelector("#hm309Hero .hero-watch326");
    return { vw: v.videoWidth, vh: v.videoHeight, fw: fr.width, fh: fr.height, mediaH: vr.height, mediaBottom: vr.bottom - fr.top, fit: getComputedStyle(v).objectFit, labelText: label.textContent.replace(/\s+/g, " ").trim() };
  });
  assert(geoD.vw === 1280 && geoD.vh === 720, "D1: the Kameron stream encode is 1280×720 (got " + geoD.vw + "×" + geoD.vh + ")");
  assert(geoD.fit === "cover", "D1: the frame renders cover (fit \"" + geoD.fit + "\")");
  const cropFracD = (geoD.mediaH - geoD.fh) / geoD.mediaH;
  const cropPxD = cropFracD * geoD.vh;
  assert(cropFracD >= 0.15 && cropFracD <= 0.25, "D2: the top crop is " + (cropFracD * 100).toFixed(1) + "% of the footage (the media box overflows the frame's top)");
  assert(cropPxD > 64, "D2: the crop clears the banner's measured bottom edge (≈32px in this encode) with 2× margin — " + Math.round(cropPxD) + "px of 720 cropped");
  assert(Math.abs(geoD.mediaBottom - geoD.fh) <= 1.5, "D2: the media is bottom-anchored — its bottom is the frame's bottom (Δ " + Math.abs(geoD.mediaBottom - geoD.fh).toFixed(1) + "px), so the play's bottom (home plate) is never cropped");
  assert(/Watch Kameron’s Walk-Off/.test(geoD.labelText), "D3: →314 — on the champion's own render the LINK carries the mock's naming; →326 — the on-video LABEL carries it (\"" + geoD.labelText + "\"; R311 asserted the same words on the pill button)");
  await pageC.evaluate(async () => {
    const v = document.querySelector("#hm309Hero .hd306-video");
    v.pause();
    await new Promise((res) => { const done = () => { v.removeEventListener("seeked", done); res(); }; v.addEventListener("seeked", done); try { v.currentTime = 1.0; } catch (e) { res(); } setTimeout(res, 3000); });
  });
  await sleep(500);
  const clipD = await pageC.evaluate(() => { const r = document.querySelector("#hm309Hero .hm311-frame").getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }; });
  const shotCrop = path.join(SHOTS, "r311-frame-cropped.png");
  await pageC.screenshot({ path: shotCrop, clip: clipD });
  const scanCrop = scanSlate(shotCrop);
  assert(scanCrop.frac < 0.005, "D4: pixel scan of the cropped frame's top-center finds no banner slate (match " + (scanCrop.frac * 100).toFixed(3) + "% of the region)");
  await pageC.evaluate(() => { const v = document.querySelector("#hm309Hero .hd306-video"); v.style.height = "100%"; v.style.objectFit = "contain"; v.style.objectPosition = "50% 50%"; });
  await sleep(400);
  const shotCtrl = path.join(SHOTS, "r311-frame-control-contain.png");
  await pageC.screenshot({ path: shotCtrl, clip: clipD });
  const scanCtrl = scanSlate(shotCtrl);
  assert(scanCtrl.frac > 0.05, "D4: positive control — the same frame letterboxed DOES show the slate (match " + (scanCtrl.frac * 100).toFixed(1) + "%), so the cropped negative is real");
  /* restore the shipped hero for the flow sections */
  await pageC.evaluate(() => { if (typeof renderHome230 === "function") renderHome230(); });
  await sleep(800);

  /* ---------- E. phone flow: the section order + the stand-downs ---------- */
  const orderE = await pageC.evaluate(() => {
    const top = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return r.top + window.scrollY; };
    const disp = (sel) => getComputedStyle(document.querySelector(sel)).display;
    return { hero: top("#homeHero309"), more: top("#homeMore230"), lb: top("#homeLb230"), pair: top("#homeShop324"),
      board: top("#plays"), battle: top("#homeBattle230"), battleHidden: document.querySelector("#homeBattle230").hidden,
      feedDisp: disp("#homeFeed265"), merchDisp: disp("#merchTeaser125"), bannerVis: (() => { const b = document.querySelector("#homePrizeBanner261"); return b ? getComputedStyle(b).display !== "none" && !b.hidden && b.offsetParent !== null : false; })() };
  });
  assert(orderE.hero < orderE.more && orderE.more < orderE.lb && orderE.lb < orderE.pair && orderE.pair < orderE.board, "E1: →324 — the phone flow runs hero → More Plays → Hype of the Month → Hype Frame shop → board");
  assert(orderE.battleHidden || orderE.board < orderE.battle, "E1: Today's Battle stays below the board");
  assert(orderE.feedDisp === "none", "E2: the Round 265 swipe-feed section stands down on phones (display " + orderE.feedDisp + ")");
  assert(orderE.merchDisp === "none", "E2: the Round 125 merch teaser stands down on phones — the shop section replaces it (display " + orderE.merchDisp + ")");
  assert(orderE.bannerVis === false, "E2: the prize banner shows nowhere on the phone homepage — its job moved into the Hype of the Month card");

  /* ---------- F. More Plays ---------- */
  const moreF = await pageC.evaluate(() => {
    const grid = document.querySelector("#homeMoreGrid230");
    const tiles = [...grid.querySelectorAll(".hm230-tile")];
    const first = tiles[0];
    const fr = first ? first.getBoundingClientRect() : null;
    const rail = grid.getBoundingClientRect();
    const second = tiles[1] ? tiles[1].getBoundingClientRect() : null;
    return { tiles: tiles.length, endCard: !!grid.querySelector(".hm252-endcard"),
      headTitle: document.querySelector("#homeMore230 .hm230-title").textContent.trim(),
      viewAll: !!document.querySelector(".hm311-viewall"),
      tileW: fr ? fr.width : 0, peek: second ? second.left < rail.right - 4 : false,
      bodyPos: first ? getComputedStyle(first.querySelector(".hm230-body")).position : "",
      pillDisp: first ? getComputedStyle(first.querySelector(".hm230-votebtn")).display : "",
      badgeDisp: first ? getComputedStyle(first.querySelector(".hm311-badge")).display : "" };
  });
  assert(moreF.tiles === 3, "F1: More Plays shows three plays (got " + moreF.tiles + ")");
  assert(moreF.endCard === true, "F1: the rail still ends with the See all plays card");
  assert(moreF.headTitle === "Highlights" && moreF.viewAll === true, "F2: the head is the mock's — Highlights + View all (→327 retitle)");
  assert(moreF.tileW >= 200 && moreF.peek === true, "F3: the tiles are large and the row swipes — first tile " + Math.round(moreF.tileW) + "px wide, the next tile peeks into the rail");
  assert(moreF.bodyPos === "absolute" && moreF.pillDisp === "none" && moreF.badgeDisp === "grid", "F4: the overlay look is live — title over the poster, vote pill stood down, play badge shown");
  await pageC.evaluate(() => document.querySelector("#homeMore230").scrollIntoView());
  await sleep(600);
  await pageC.click("#homeMoreGrid230 .hm230-tile .hm230-media");
  await sleep(900);
  const feedF = await pageC.evaluate(() => feed189.open);
  assert(feedF === true, "F5: a More Plays tile tap opens the play in the feed");
  await pageC.click("#feedClose189");
  await sleep(600);
  assert(await pageC.evaluate(() => feed189.open) === false, "F5: and the feed's ✕ closes it");

  /* ---------- G. the Hype of the Month card ---------- */
  /* →326: the fixture's single entry renders the card's
     FEATURED mode natively (test-r326 owns it); this
     section's subject is the race + fame shape, so the
     card is driven to two entries first. */
  await pageC.evaluate(() => {
    const e71 = { ...ALL_PLAYS.find((p) => p.id === 71), voteCount: 0, hasVoted: false };
    CONTEST.entries = [CONTEST.entries[0], e71];
    renderHomeLb230();
  });
  await sleep(400);
  const cardG = await pageC.evaluate(() => {
    const rows = [...document.querySelectorAll("#homeLbRows230 .fame-row")];
    const raceRows = [...document.querySelectorAll("#homeLbRows230 .hlb324-race .fame-row")];
    return { title: document.querySelector(".hlb311-title").textContent.trim(),
      month: document.querySelector("#homeLbMonth311").textContent.trim(),
      tabBtns: document.querySelectorAll("#homeLb230 #homeLbTabMonth230, #homeLb230 #homeLbTabFame230").length,
      rows: rows.length, firstRow: rows.length ? rows[0].textContent.replace(/\s+/g, " ").trim() : "",
      raceRows: raceRows.length, raceFirst: raceRows.length ? raceRows[0].textContent.replace(/\s+/g, " ").trim() : "",
      voteBtn: document.querySelector("#homeLbVote311").textContent.trim(),
      enterBtn: document.querySelector(".hlb311-enter-btn").getAttribute("onclick") };
  });
  assert(/Hype of the Month/.test(cardG.title), "G1: the card is titled Hype of the Month");
  assert(cardG.month === "December", "G1: the month line reads from the live contest period (\"" + cardG.month + "\")");
  assert(cardG.tabBtns === 0, "G2: →324 — the card carries no tabs; the race always presents first (the R296/R311 tab default is retired)");
  assert(cardG.raceRows >= 1 && /Charlotte/.test(cardG.raceFirst), "G2: →324 — the race rows show December's standings — Charlotte first (race rows " + cardG.raceRows + ")");
  const rowG = await pageC.evaluate(() => {
    const row = document.querySelector("#homeLbRows230 .fame-row");
    const h4 = row.querySelector(".fame-info h4");
    const thumb = row.querySelector(".fame-thumb134");
    return { h4W: h4.clientWidth, thumbW: thumb.getBoundingClientRect().width };
  });
  assert(rowG.thumbW <= 70 && rowG.h4W >= 110, "G3: the card's rows use mock-sized thumbs and the name line has room to read (thumb " + Math.round(rowG.thumbW) + "px, name column " + rowG.h4W + "px — the board's wide-thumb grid squeezed it to ~36px)");
  assert(cardG.voteBtn === "Vote for This Month's Winner", "G3: →324 — the Vote button carries the R324 label");
  assert(cardG.enterBtn && cardG.enterBtn.includes("goSubmit()"), "G3: the entry line rides the Post a Play door (goSubmit)");
  const fameG = await pageC.evaluate(() => {
    const rows = [...document.querySelectorAll("#homeLbRows230 .hlb324-fame .fame-row")];
    return { n: rows.length, first: rows.length ? rows[0].textContent.replace(/\s+/g, " ").trim() : "" };
  });
  assert(fameG.n >= 3 && /Kameron/.test(fameG.first), "G4: →324 — the Hall of Fame block sits in the same card below the race, Kameron's play leading it (rows " + fameG.n + ")");
  await pageC.evaluate(() => document.querySelector("#homeLb230").scrollIntoView());
  await sleep(500);
  await pageC.screenshot({ path: path.join(SHOTS, "r311-phone-card.png") });
  await pageC.click("#homeLbVote311");
  await sleep(1400);
  const boardG = await pageC.evaluate(() => ({ view: typeof currentView !== "undefined" ? currentView : null, sub: typeof monthSub !== "undefined" ? monthSub : null, monthHidden: document.querySelector("#viewMonth").hidden }));
  assert(boardG.view === "month" && boardG.sub === "month" && boardG.monthHidden === false, "G5: →324 — Vote for This Month's Winner lands on the Leaderboard view's This Month tab (view " + boardG.view + ", sub " + boardG.sub + ")");

  /* ---------- H. the merch block (→324: the compact shop section) ---------- */
  const pairH = await pageC.evaluate(() => {
    const sec = document.querySelector("#homeShop324");
    const img = sec.querySelector(".hs324-img");
    const btn = sec.querySelector(".hs324-btn");
    return { hidden: sec.hidden, pairGone: !document.querySelector("#homePair311"),
      title: sec.querySelector(".hs324-title").textContent.replace(/\s+/g, " ").trim(),
      price: sec.querySelector(".hs324-line").textContent.replace(/\s+/g, " ").trim(),
      imgLoaded: img ? img.naturalWidth > 0 : false,
      btn: btn ? btn.textContent.trim() + "|" + btn.getAttribute("onclick") : "" };
  });
  assert(pairH.hidden === false && pairH.pairGone === true, "H1: →324 — the compact shop section is live on the phone homepage and the merch pair is gone");
  assert(pairH.title === "His walk-off. His hoodie.", "H1: →324 — the shop card carries the pair's headline line (\"" + pairH.title + "\")");
  assert(pairH.imgLoaded === true && /Hype Frame hoodie — \$110/.test(pairH.price), "H2: →324 — the Kameron hoodie sample loaded and the established price line reads on the card");
  assert(/Shop Hype Frame/.test(pairH.btn) && pairH.btn.includes("openHfStudio281()"), "H3: →324 — the Shop Hype Frame button rides the studio door");
  await pageC.evaluate(() => document.querySelector("#homeShop324").scrollIntoView());
  await sleep(700);
  await pageC.screenshot({ path: path.join(SHOTS, "r311-phone-pair.png") });

  /* ---------- I. the hero link opens the featured play ---------- */
  await pageC.evaluate(() => window.scrollTo(0, 0));
  await sleep(600);
  await pageC.click("#hm309Hero .hero-watch326");
  await sleep(900);
  const feedI = await pageC.evaluate(() => ({ open: feed189.open, current: feed189.open ? feed189.ids[feed189.index] : null }));
  assert(feedI.open === true && feedI.current === 79, "I1: →314 — the hero link opens the feed AT the featured play; →326 — the on-video watch label is the tap (current slide id " + feedI.current + " — the fixture's featured play is Charlotte, 79; the frame tap carries its own assert in test-r314)");
  await pageC.click("#feedClose189");
  await sleep(500);

  /* ---------- J. deep links keep their landings ---------- */
  const ctxJ = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageJ = await ctxJ.newPage();
  await pageJ.goto(BASE + "/#play-75", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const deepJ = await pageJ.evaluate(() => ({ feedOpen: feed189.open, detail: typeof detailPlayId !== "undefined" ? detailPlayId : null }));
  assert(deepJ.feedOpen === false && deepJ.detail === 75, "J1: a #play-75 deep link opens the play's detail, no feed on arrival");
  const ctxJ2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageJ2 = await ctxJ2.newPage();
  await pageJ2.goto(BASE + "/battles", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const batJ = await pageJ2.evaluate(() => ({ feedOpen: feed189.open, battles: !document.querySelector("#viewBattles").hidden }));
  assert(batJ.feedOpen === false && batJ.battles === true, "J2: /battles still opens Battles");

  console.log(`test-r311: ${ok} passed, ${failed} failed`);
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

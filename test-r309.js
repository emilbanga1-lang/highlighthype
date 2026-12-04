/* Round 309 (2026-12-04, Emil): the arrival swipe page +
   the carousel on mobile + the carousel fixes from his
   laptop photos.
   (1) ARRIVAL: a fresh page load of the homepage opens the
   full-screen swipe feed on its own — Kameron's walk-off
   (play 75) first, then the board's own order. The
   "Continue to homepage" control rides the feed's top bar
   from the first slide (and the end card); it closes the
   feed (video stopped) and lands on the homepage. Internal
   navigation never re-opens it; deep links keep their
   landings; the film still never plays on arrival.
   (2) ONE VIDEO AT A TIME: while the feed is open the hero
   carousel's video is paused and its rotation held; on
   Continue the visible hero resumes.
   (3) MOBILE HOMEPAGE: below 1024px the top section is the
   hero carousel (hm309), replacing the swipe-feed strip;
   everything below is unchanged.
   (4) THE CAROUSEL FIXES (Emil's photos, 2026-12-04 ~08:10):
   the hoodie slide's photo runs contain on desktop — the
   whole garment in frame (the R307 scale(1.48) zoom is
   gone) — and the Moment Pack fan is a spread with NO
   overlaps: all four designs + the Crown slab fully inside
   the slide, pairwise non-overlapping, at desktop and at
   phone width (geometry asserted below).
   The fixture night is PINNED to 2026-12-02 (test-r299). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
const FIXTURE = path.join(NIGHTLY, "2026-12-02", "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: the 2026-12-02 nightly backup DB exists");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r309-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
fs.cpSync(path.join(NIGHTLY, "2026-12-02", "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });

const PORT = 9009, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r309-owner-token";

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

let browser = null;
try {
  for (let i = 0; i < 60; i++) { try { const h = await fetch(BASE + "/api/health"); if (h.ok) break; } catch { /* not up yet */ } await sleep(500); }

  /* ---------- A. statics ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=309"'), "A: app.js pin is v309");
  assert(home.includes('href="styles.css?v=309"'), "A: styles pin is v309");
  assert(home.includes('id="feedContinue309"') && home.includes("Continue to homepage"), "A: the Continue control ships in the feed top bar");
  assert(home.includes('<section class="home-hero309 view-home" id="homeHero309" hidden>'), "A: the mobile hero section ships, starting hidden like every home section");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("Round 309") && appSrc.includes("maybeOpenArrivalFeed309") && appSrc.includes("arrivalFeedIds309"), "A: the Round 309 arrival block is in app.js");
  assert(appSrc.includes("window.feedContinue309 = feedContinue309") || appSrc.includes("feedContinue309"), "A: feedContinue309 is wired");
  assert(appSrc.includes('hd302HeroHtml(featured, "hm309")'), "A: the mobile hero paints the shared carousel markup under the hm309 prefix");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes(".hd307-zoom{object-fit:contain;transform:none}"), "A: the hoodie photo runs contain — the R307 zoom is retired");
  assert(!cssSrc.includes("scale(1.48)") && !cssSrc.includes("margin:0 0 0 -72px"), "A: the old zoom + fan overlap rules are gone");
  assert(cssSrc.includes(".feed309-continue{"), "A: the Continue pill's styles shipped");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

  const waitFeedOpen = (page) => page.waitForFunction(() => { const w = document.querySelector("#feed189"); return w && !w.hidden && typeof feed189 !== "undefined" && feed189.open; }, null, { timeout: 25000 }).catch(() => {});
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
        tag + ": piece " + (i + 1) + (it.crown ? " (Crown)" : "") + " is fully inside the slide (" + JSON.stringify(it) + " in " + JSON.stringify(g.slide) + ")");
    });
    for (let i = 0; i < g.items.length; i++) for (let j = i + 1; j < g.items.length; j++) {
      const a = g.items[i], b = g.items[j];
      const ox = Math.min(a.right, b.right) - Math.max(a.x, b.x);
      const oy = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
      const area = (ox > 0 && oy > 0) ? ox * oy : 0;
      assert(area <= 30, tag + ": pieces " + (i + 1) + " and " + (j + 1) + " do not overlap (area " + Math.round(area) + "px²)");
    }
    const crown = g.items.find((it) => it.crown);
    assert(!!crown && crown.w >= 90, tag + ": the Crown slab is full-size (w " + (crown ? Math.round(crown.w) : 0) + "px — its CROWN EDITION / 1/1 lines stay readable)");
  };

  /* ---------- B. desktop arrival: the feed opens, Kameron first ---------- */
  const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageB = await ctxB.newPage();
  pageB.on("pageerror", (e) => console.log("  [pageerror:desk]", String(e).slice(0, 200)));
  await pageB.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await waitFeedOpen(pageB);
  await sleep(1200);
  const arrB = await pageB.evaluate(() => {
    const first = document.querySelector("#feedTrack189 [data-feed-slide]");
    const cont = document.querySelector("#feedContinue309");
    const cr = cont ? cont.getBoundingClientRect() : null;
    const hv = document.querySelector("#hd302Hero .hd306-video");
    const iv = document.querySelector("#introVideo265");
    return { open: feed189.open, idx: feed189.index,
      firstId: first ? first.getAttribute("data-feed-slide") : null,
      slideCount: document.querySelectorAll("#feedTrack189 [data-feed-slide]").length,
      cont: cr ? { w: Math.round(cr.width), h: Math.round(cr.height), inView: cr.top >= 0 && cr.left >= 0 && cr.bottom <= 800 && cr.right <= 1280 } : null,
      heroPaused: hv ? hv.paused : null,
      filmHidden: document.querySelector("#homeIntro265").hidden, filmSrc: iv ? (iv.getAttribute("src") || "") : "missing",
      lock: document.body.classList.contains("feed-open189") };
  });
  assert(arrB.open === true && arrB.idx === 0, "B1: a fresh desktop load opens the swipe feed on its own");
  assert(arrB.firstId === "75", "B1: the first slide is Kameron's walk-off, play 75 (got " + arrB.firstId + ")");
  assert(arrB.slideCount >= 5, "B1: the feed carries the board behind it (" + arrB.slideCount + " slides)");
  assert(arrB.cont && arrB.cont.w > 100 && arrB.cont.inView, "B1: 'Continue to homepage' is visible on the first slide");
  assert(arrB.heroPaused === true, "B1: one video at a time — the hero carousel's video is paused while the feed is open");
  assert(arrB.filmHidden === true && arrB.filmSrc === "", "B1: the brand film still never plays on arrival (R307 stands)");
  assert(arrB.lock === true, "B1: the page is scroll-locked behind the feed");
  /* rotation holds while the feed is open: past the video
     slide's 9s hold, the track must not have advanced */
  await sleep(9800);
  const holdB = await pageB.evaluate(() => { const t = document.querySelector("#hd306Track"); return t ? t.style.transform : ""; });
  assert(!holdB.includes("-100%") && !holdB.includes("-200%"), "B2: the carousel rotation holds while the feed is open (transform \"" + holdB + "\")");
  /* Continue: feed closes, its video stops, the homepage
     lands and the hero resumes */
  await pageB.click("#feedContinue309");
  await sleep(700);
  const contB = await pageB.evaluate(() => ({ open: feed189.open, hidden: document.querySelector("#feed189").hidden, lock: document.body.classList.contains("feed-open189") }));
  assert(contB.open === false && contB.hidden === true && contB.lock === false, "B3: Continue closes the feed and lands on the homepage");
  await pageB.waitForFunction(() => { const v = document.querySelector("#hd302Hero .hd306-video"); return v && !v.paused; }, null, { timeout: 8000 }).catch(() => {});
  const resumeB = await pageB.evaluate(() => { const v = document.querySelector("#hd302Hero .hd306-video"); return v ? !v.paused : false; });
  assert(resumeB === true, "B3: the hero video resumes on the homepage");
  await pageB.waitForFunction(() => { const t = document.querySelector("#hd306Track"); return t && t.style.transform.includes("-100%"); }, null, { timeout: 16000 }).catch(() => {});
  const rotB = await pageB.evaluate(() => document.querySelector("#hd306Track").style.transform);
  assert(rotB.includes("-100%"), "B3: and the carousel rotation resumes (transform \"" + rotB + "\")");
  /* internal navigation home does NOT reopen the feed */
  await pageB.evaluate(() => { if (typeof switchView === "function") switchView("battles"); });
  await sleep(400);
  await pageB.evaluate(() => { if (typeof goHome === "function") goHome(); });
  await sleep(900);
  const navB = await pageB.evaluate(() => ({ open: feed189.open, hidden: document.querySelector("#feed189").hidden }));
  assert(navB.open === false && navB.hidden === true, "B4: navigating away and back home in-session does not reopen the swipe page");
  /* the end card carries Continue too */
  await pageB.evaluate(() => { const ids = ALL_PLAYS.slice(0, 3).map((p) => p.id); window.openFeed189(ids, ids[0], null); });
  await sleep(600);
  await pageB.evaluate(() => { const t = document.querySelector("#feedTrack189"); t.scrollTop = t.scrollHeight; });
  await sleep(900);
  const endB = await pageB.evaluate(() => {
    const end = document.querySelector("[data-feed-end]");
    const btns = end ? [...end.querySelectorAll("button")].map((b) => b.textContent.trim()) : [];
    return { btns, caught: end ? end.textContent.includes("You're all caught up") : false };
  });
  assert(endB.caught && endB.btns.some((t) => t === "Continue to homepage"), "B5: the end card carries 'Continue to homepage' too (" + endB.btns.join(" / ") + ")");
  await pageB.evaluate(() => { const end = document.querySelector("[data-feed-end]"); const b = [...end.querySelectorAll("button")].find((x) => x.textContent.trim() === "Continue to homepage"); if (b) b.click(); });
  await sleep(600);
  const endCloseB = await pageB.evaluate(() => feed189.open);
  assert(endCloseB === false, "B5: the end card's Continue closes the feed");
  /* the hoodie slide: contain, the whole garment */
  const fitB = await pageB.evaluate(() => { const img = document.querySelector("#hd302Hero img.hd307-zoom"); return img ? getComputedStyle(img).objectFit : ""; });
  assert(fitB === "contain", "B6: on desktop the hoodie photo runs contain — the whole garment in frame (got \"" + fitB + "\")");
  /* the fan geometry, desktop */
  await pageB.evaluate(() => window.hd306Go(2));
  await sleep(900);
  fanAsserts(await fanGeom(pageB, "#hd302Hero"), "B7 (desktop fan)");

  /* ---------- C. phone arrival + mobile homepage ---------- */
  const ctxC = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageC = await ctxC.newPage();
  pageC.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await pageC.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await waitFeedOpen(pageC);
  await sleep(1000);
  const arrC = await pageC.evaluate(() => {
    const first = document.querySelector("#feedTrack189 [data-feed-slide]");
    const cont = document.querySelector("#feedContinue309");
    const cr = cont ? cont.getBoundingClientRect() : null;
    return { open: feed189.open, firstId: first ? first.getAttribute("data-feed-slide") : null,
      cont: cr ? { w: Math.round(cr.width), h: Math.round(cr.height), inView: cr.top >= 0 && cr.left >= 0 && cr.bottom <= 844 && cr.right <= 390 } : null };
  });
  assert(arrC.open === true && arrC.firstId === "75", "C1: a fresh phone load opens the swipe feed, Kameron first");
  assert(arrC.cont && arrC.cont.inView && arrC.cont.h >= 28, "C1: 'Continue to homepage' is visible on the phone's first slide (its own row under the top bar)");
  await pageC.click("#feedContinue309");
  await sleep(800);
  const homeC = await pageC.evaluate(() => {
    const sec = document.querySelector("#homeHero309");
    const hero = document.querySelector("#hm309Hero");
    const hr = hero.getBoundingClientRect();
    const stage = document.querySelector("#homeFeed265 .hfeed265-stage266");
    const banner = document.querySelector("#homePrizeBanner261");
    const lb = document.querySelector("#homeLb230");
    return { secHidden: sec.hidden, heroW: Math.round(hr.width), heroH: Math.round(hr.height),
      heroTop: Math.round(hr.top + window.scrollY),
      slides: hero.querySelectorAll(".hd306-slide").length,
      track: !!hero.querySelector("#hm309Track"),
      stripShown: stage ? !!(stage.offsetWidth || stage.offsetHeight) : null,
      bannerShown: banner ? !banner.hidden : null,
      lbThere: !!lb };
  });
  assert(homeC.secHidden === false && homeC.track && homeC.slides === 3, "C2: the mobile homepage's top section is the hero carousel (3 slides)");
  assert(homeC.heroW >= 340 && homeC.heroW <= 390 && homeC.heroH >= 440, "C2: the carousel is sized for the phone (got " + homeC.heroW + "×" + homeC.heroH + ")");
  assert(homeC.stripShown === false, "C2: the swipe-feed strip stands down — the carousel replaced it at the top");
  assert(homeC.bannerShown === true && homeC.lbThere === true, "C2: below it, the page is unchanged (prize banner, leaderboard section)");
  /* the mobile fan geometry */
  await pageC.evaluate(() => window.hm309Go(2));
  await sleep(900);
  fanAsserts(await fanGeom(pageC, "#hm309Hero"), "C3 (phone fan)");
  /* slide 3's button still opens the Store pick-a-play door
     (mpStorePick289 — a navigation door: it lands the visitor
     on the plays/mine panel to pick a play; its own behavior
     is the R289 suites' ground. Here: the mobile instance's
     button must actually call it.) */
  await pageC.evaluate(() => { window.__mpCalls309 = 0; const orig = window.mpStorePick289; window.mpStorePick289 = () => { window.__mpCalls309++; return orig(); }; });
  await pageC.click("#hm309Hero .hd306-slide:nth-child(3) .hd306-ghost");
  await sleep(700);
  const doorC = await pageC.evaluate(() => window.__mpCalls309);
  assert(doorC >= 1, "C4: the mobile fan slide's button still opens the Store pick-a-play door (mpStorePick289 called " + doorC + "×)");

  /* ---------- D. deep links keep their landings ---------- */
  const ctxD = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageD = await ctxD.newPage();
  await pageD.goto(BASE + "/#play-75", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const deepD = await pageD.evaluate(() => ({ feedOpen: feed189.open, detail: typeof detailPlayId !== "undefined" ? detailPlayId : null }));
  assert(deepD.feedOpen === false && deepD.detail === 75, "D1: a #play-75 deep link opens the play's detail, NOT the arrival feed (detail=" + deepD.detail + ")");
  const ctxD2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageD2 = await ctxD2.newPage();
  await pageD2.goto(BASE + "/battles", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const batD = await pageD2.evaluate(() => ({ feedOpen: feed189.open, battles: !document.querySelector("#viewBattles").hidden }));
  assert(batD.feedOpen === false && batD.battles === true, "D2: /battles still opens Battles, no arrival feed");

  console.log(`test-r309: ${ok} passed, ${failed} failed`);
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

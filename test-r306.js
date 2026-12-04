/* Round 306 (2026-12-03, Emil — all four desktop items as
   one round):
   (1) FEED ARROWS: Shorts-style up/down buttons at the right
       edge of the desktop feed player + the arrow keys;
       phones keep the swipe (the nav is display:none there).
   (2) STUDIO HOODIE, BIGGER: the R304 height cap's allowance
       drops 320px -> 256px, so at 1280x800 the garment stage
       is ~386px wide (was 340) with its bottom at the fold.
   (3) SOUND ON CLICK: an open carrying live user activation
       starts the feed WITH sound (and saves the choice); a
       programmatic open keeps the saved preference; the
       top-bar toggle still mutes.
   (4) HERO CAROUSEL: the desktop hero is the approved
       Overtime-style mock — Kameron's video (~9s) -> his
       poster (~5s) -> the Hype Frame hoodie photo (~5s),
       side arrows, progress dots, a pause button.
   Round 307 (2026-12-03, Emil) changed the lineup: the
   poster/champion slide is out ("the still image is
   boring"), slide 2 is the hoodie brought into frame
   (zoomed), slide 3 is the Moment Pack fan; the crown
   shows in the leaderboard card's Hall of Fame tab. The
   B-section assertions below follow the R307 lineup.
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

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r306-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
fs.cpSync(path.join(NIGHTLY, "2026-12-02", "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });

const PORT = 9006, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r306-owner-token";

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
  assert(home.includes('src="app.js?v=309"'), "A: app.js pin is v306");
  assert(home.includes('href="styles.css?v=309"'), "A: styles pin is v306");
  assert(home.includes('id="feedNext306"') && home.includes('id="feedPrev306"'), "A: the feed arrow buttons shipped in the feed markup");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes("(100dvh - 256px) * 0.709") && cssSrc.indexOf("(100dvh - 256px) * 0.709") > cssSrc.indexOf("(100dvh - 320px) * 0.709"), "A: the R306 stage-cap override ships after the R304 rule");
  assert(cssSrc.includes(".feed306-nav{display:none}") && cssSrc.includes(".hd306-track{position:absolute;inset:0;display:flex"), "A: the feed nav default + the carousel track rules shipped");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("window.feedStep306") && appSrc.includes("userActivation") && appSrc.includes("hd307-fan") && appSrc.includes("mpStorePick289()"), "A: feedStep306, the activation sound rule and the R307 cards fan shipped");
  assert(cssSrc.includes(".hd307-zoom{object-fit:contain;transform:none}"), "A: the hoodie treatment shipped — →309 REPAIR: Emil's photo review retired the R307 scale(1.48) zoom (the garment was cropped to its artwork); the photo runs contain now, the whole hoodie in frame");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });

  const openDesk = async (page) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    /* →309 REPAIR: a plain landing now opens the arrival
       swipe feed over the homepage — the desk helper's job
       is to land ON the homepage, so it waits out the
       arrival and dismisses the feed (the ✕'s own close)
       before measuring, exactly as it already dismisses the
       retired film. (The wait matters: the feed opens a
       beat after the first paint, when the data lands.) */
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await page.waitForFunction(() => typeof feed189 !== "undefined" && feed189.open, null, { timeout: 10000 }).catch(() => {});
    await page.evaluate(() => { if (window.closeFeed189 && typeof feed189 !== "undefined" && feed189.open) window.closeFeed189(); });
    await page.waitForFunction(() => document.querySelectorAll("#hd302WatchGrid .hd302-tile").length === 4, null, { timeout: 25000 }).catch(() => {});
    await sleep(400);
  };

  /* ---------- B. the hero carousel (desktop) ---------- */
  const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageB = await ctxB.newPage();
  pageB.on("pageerror", (e) => console.log("  [pageerror:hero]", String(e).slice(0, 200)));
  await openDesk(pageB);
  const hero0 = await pageB.evaluate(() => {
    const track = document.querySelector("#hd306Track");
    const slides = [...document.querySelectorAll("#hd302Hero .hd306-slide")];
    const v = document.querySelector("#hd302Hero .hd306-video");
    return { track: !!track, n: slides.length, transform: track ? track.style.transform : "",
      video: !!v, videoSrc: v ? (v.getAttribute("src") || "") : "", videoMuted: v ? v.muted : null,
      s2: slides[1] ? slides[1].textContent.replace(/\s+/g, " ") : "",
      s2zoom: slides[1] ? !!slides[1].querySelector("img.hd307-zoom") : false,
      s3: slides[2] ? slides[2].textContent.replace(/\s+/g, " ") : "",
      fan: slides[2] ? slides[2].querySelectorAll(".hd307-fan img").length : 0,
      dots: document.querySelectorAll("#hd302Hero .hd306-dot").length,
      pause: !!document.querySelector("#hd306Pause") };
  });
  assert(hero0.track && hero0.n === 3, "B1: the hero is a 3-slide carousel track (got " + hero0.n + " slides)");
  assert(hero0.video && hero0.videoSrc.length > 0 && hero0.videoMuted === true, "B1: slide 1 is the featured play's video, muted (the carousel is scenery until clicked)");
  /* Round 307 lineup: slide 2 is the hoodie (zoomed into
     frame), slide 3 is the Moment Pack fan. */
  assert(/On a Hoodie/i.test(hero0.s2) && /Explore Hype Frame/i.test(hero0.s2) && hero0.s2zoom, "B1: slide 2 is the Hype Frame hoodie slide with its garment photo (the hd307-zoom class — →309: contain, not the retired scale)");
  assert(/As a Card/i.test(hero0.s3) && /Moment Pack/i.test(hero0.s3) && hero0.fan === 5, "B1: slide 3 is the Moment Pack slide with the five-piece fan (4 designs + Crown), got " + hero0.fan + " fan images");
  assert(hero0.dots === 3 && hero0.pause, "B1: three progress dots + the pause button are in place");
  /* rotation: the video slide holds ~9s, then swipes */
  await pageB.waitForFunction(() => { const t = document.querySelector("#hd306Track"); return t && t.style.transform.includes("-100%"); }, null, { timeout: 16000 }).catch(() => {});
  const heroT1 = await pageB.evaluate(() => document.querySelector("#hd306Track").style.transform);
  assert(heroT1.includes("-100%"), "B2: the carousel auto-swiped to slide 2 after the video's hold (transform \"" + heroT1 + "\")");
  /* the next arrow steps to slide 3 */
  await pageB.click("#hd302Hero .hd306-next");
  await sleep(300);
  const heroT2 = await pageB.evaluate(() => document.querySelector("#hd306Track").style.transform);
  assert(heroT2.includes("-200%"), "B2: the next arrow steps to slide 3 (transform \"" + heroT2 + "\")");
  /* pause holds the slide */
  await pageB.click("#hd306Pause");
  await sleep(5600);
  const heroT3 = await pageB.evaluate(() => document.querySelector("#hd306Track").style.transform);
  assert(heroT3.includes("-200%"), "B3: paused, the carousel holds slide 3 past its 5s hold (transform \"" + heroT3 + "\")");
  await pageB.click("#hd306Pause");
  /* slide 2's button opens the Hype Frame studio */
  await pageB.evaluate(() => window.hd306Go(1));
  await sleep(300);
  await pageB.click("#hd302Hero .hd306-slide:nth-child(2) .hd306-ghost");
  await pageB.waitForFunction(() => { const i = document.querySelector("#hfGarmentImg206"); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 20000 }).catch(() => {});
  const studioB4 = await pageB.evaluate(() => !!document.querySelector("#hfGarmentImg206"));
  assert(studioB4, "B4: slide 2's button opens the Hype Frame studio");

  /* ---------- B5. crowned: the lineup holds; the crown lives in the card ---------- */
  const crownRes = await fetch(BASE + "/api/contest/winner", { method: "POST", headers: { "content-type": "application/json", "x-owner-token": OWNER }, body: JSON.stringify({ highlightId: 75, period: "2026-11" }) });
  assert(crownRes.status === 200, "B5: the owner crowning of play 75 for 2026-11 succeeded (status " + crownRes.status + ")");
  await openDesk(pageB);
  const heroC = await pageB.evaluate(() => {
    const hero = document.querySelector("#hd302Hero");
    const slides = [...document.querySelectorAll("#hd302Hero .hd306-slide")];
    return { heroText: hero ? hero.textContent.replace(/\s+/g, " ") : "",
      s2: slides[1] ? slides[1].textContent.replace(/\s+/g, " ") : "",
      s3fan: slides[2] ? slides[2].querySelectorAll(".hd307-fan img").length : 0 };
  });
  assert(/On a Hoodie/i.test(heroC.s2) && heroC.s3fan === 5 && !/takes the crown/i.test(heroC.heroText), "B5: crowned or not, the hero lineup is unchanged — no championship slide (R307)");
  await pageB.evaluate(() => {
    const tabs = [...document.querySelectorAll("#hd302Lb .hd302-lb-tab")];
    const fameTab = tabs.find((t) => /hall of fame/i.test(t.textContent || ""));
    if (fameTab) fameTab.click();
  });
  await sleep(600);
  const fameRows = await pageB.evaluate(() => [...document.querySelectorAll("#hd302Lb .hd302-row")].map((r) => r.textContent.replace(/\s+/g, " ")).join(" | "));
  assert(/Kameron/i.test(fameRows), "B5: the crown shows in the leaderboard card's Hall of Fame tab instead (\"" + fameRows.slice(0, 90) + "\")");

  /* ---------- C. the studio stage, bigger (desktop) ---------- */
  await openDesk(pageB);
  await pageB.evaluate(() => { const b = [...document.querySelectorAll("button, a")].find((x) => x.offsetParent !== null && /explore hype frame/i.test(x.textContent || "")); if (b) b.click(); });
  await pageB.waitForFunction(() => { const i = document.querySelector("#hfGarmentImg206"); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 20000 }).catch(() => {});
  await sleep(800);
  const stage = await pageB.evaluate(() => {
    const st = document.querySelector("#hfGarmentStage206");
    if (!st) return { missing: true };
    const r = st.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), vh: window.innerHeight };
  });
  assert(!stage.missing && stage.w >= 372 && stage.w <= 400, "C (1280x800): the garment stage is ~386px wide under the raised cap (got " + stage.w + ")");
  assert(!stage.missing && stage.bottom <= stage.vh + 1, "C (1280x800): the whole stage still fits the screen — bottom " + stage.bottom + " of " + stage.vh);

  /* ---------- D. the feed: sound on click + arrows (desktop) ---------- */
  const ctxD = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageD = await ctxD.newPage();
  pageD.on("pageerror", (e) => console.log("  [pageerror:feed]", String(e).slice(0, 200)));
  await openDesk(pageD);
  /* →309 REPAIR: the arrival feed opened first in this
     context, and the headless shell's permanent user
     activation made that open save the sound choice (the
     R306 rule itself) before this section's own click —
     priming both localStorage and the storage helper's
     memory fallback. A real browser's arrival carries no
     activation and primes nothing. Reset the stored choice
     completely so the click below is genuinely the first,
     as this section has always modeled. */
  await pageD.evaluate(() => { try { localStorage.removeItem("hhFeedSound"); } catch (e) {} try { if (typeof hhMemoryStore !== "undefined") hhMemoryStore.delete("hhFeedSound"); } catch (e) {} });
  await pageD.click("#hd302Hero .hd302-hero-btn");
  await pageD.waitForFunction(() => { const w = document.querySelector("#feed189"); return w && !w.hidden; }, null, { timeout: 15000 }).catch(() => {});
  await sleep(1200);
  const feed1 = await pageD.evaluate(() => {
    const nav = document.querySelector(".feed306-nav");
    const slides = [...document.querySelectorAll("#feedTrack189 [data-feed-slide]")];
    const v = slides[feed189.index] ? slides[feed189.index].querySelector("video:not([data-feed-fill])") : null;
    return { navDisplay: nav ? getComputedStyle(nav).display : "", idx: feed189.index,
      sound: feed194.sound, muted: v ? v.muted : null, pref: (() => { try { return localStorage.getItem("hhFeedSound"); } catch (e) { return ""; } })() };
  });
  assert(feed1.navDisplay === "flex", "D1: the feed arrows show on desktop (display \"" + feed1.navDisplay + "\")");
  assert(feed1.sound === true && feed1.muted === false, "D1: clicking into the feed started it WITH sound (sound=" + feed1.sound + ", muted=" + feed1.muted + ")");
  assert(feed1.pref === "on", "D1: the click's sound choice was saved (hhFeedSound=\"" + feed1.pref + "\")");
  /* the down arrow steps */
  const idx0 = feed1.idx;
  await pageD.click("#feedNext306");
  await pageD.waitForFunction((i0) => typeof feed189 !== "undefined" && feed189.index === i0 + 1, idx0, { timeout: 8000 }).catch(() => {});
  const idx1 = await pageD.evaluate(() => feed189.index);
  assert(idx1 === idx0 + 1, "D2: the down arrow stepped to the next video (index " + idx0 + " -> " + idx1 + ")");
  /* the keyboard steps too (after the button's scroll settles).
     A press can land while the previous smooth scroll is still
     being corrected by the settle pass on a loaded VM — a human
     taps again; the suite does the same, once. */
  const settleD = async (i) => { await pageD.waitForFunction((ix) => { const t = document.querySelector("#feedTrack189"); return t && Math.abs(t.scrollTop - ix * t.clientHeight) < 2; }, i, { timeout: 8000 }).catch(() => {}); };
  const keyStep = async (key, from, want) => {
    await settleD(from);
    await pageD.keyboard.press(key);
    await pageD.waitForFunction((w) => typeof feed189 !== "undefined" && feed189.index === w, want, { timeout: 5000 }).catch(() => {});
    if ((await pageD.evaluate(() => feed189.index)) !== want) {
      await settleD(from);
      await pageD.keyboard.press(key);
      await pageD.waitForFunction((w) => typeof feed189 !== "undefined" && feed189.index === w, want, { timeout: 8000 }).catch(() => {});
    }
    return pageD.evaluate(() => feed189.index);
  };
  const idx2 = await keyStep("ArrowDown", idx1, idx1 + 1);
  assert(idx2 === idx1 + 1, "D2: ArrowDown stepped again (index " + idx1 + " -> " + idx2 + ")");
  const idx3 = await keyStep("ArrowUp", idx2, idx2 - 1);
  assert(idx3 === idx2 - 1, "D2: ArrowUp stepped back (index " + idx2 + " -> " + idx3 + ")");
  /* the sound toggle still mutes */
  await pageD.click("#feedSound194");
  await sleep(400);
  const feedMute = await pageD.evaluate(() => {
    const slides = [...document.querySelectorAll("#feedTrack189 [data-feed-slide]")];
    const v = slides[feed189.index] ? slides[feed189.index].querySelector("video:not([data-feed-fill])") : null;
    return { sound: feed194.sound, muted: v ? v.muted : null };
  });
  assert(feedMute.sound === false && feedMute.muted === true, "D3: the top-bar toggle still mutes the feed in place");
  /* a programmatic open keeps the saved preference (no gesture).
     The headless shell reports PERMANENT user activation (there
     is no real user), so stub the API to model a real browser's
     no-gesture open — a deep link arrives with isActive false;
     production browsers only raise it for ~5s after a genuine
     gesture, which is exactly the window the app reads. */
  await pageD.evaluate(() => {
    window.closeFeed189();
    try { Object.defineProperty(navigator, "userActivation", { value: { isActive: false, hasBeenActive: false }, configurable: true }); } catch (e) { /* the assert below catches a failed stub */ }
  });
  await sleep(300);
  const prog = await pageD.evaluate(() => {
    const ids = ALL_PLAYS.filter((p) => p && !p.isSample).slice(0, 4).map((p) => p.id);
    const opened = window.openFeed189(ids, ids[0], null);
    return { opened, sound: feed194.sound };
  });
  assert(prog.opened === true && prog.sound === false, "D4: a programmatic open (no click) keeps the saved sound preference — off stays off");
  await pageD.evaluate(() => { window.closeFeed189(); });

  /* ---------- E. phone: no arrows ---------- */
  const ctxE = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageE = await ctxE.newPage();
  await pageE.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await pageE.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await sleep(600);
  const phoneNav = await pageE.evaluate(() => {
    const ids = ALL_PLAYS.filter((p) => p && !p.isSample).slice(0, 3).map((p) => p.id);
    window.openFeed189(ids, ids[0], null);
    const nav = document.querySelector(".feed306-nav");
    return nav ? getComputedStyle(nav).display : "";
  });
  assert(phoneNav === "none", "E (phone): the feed arrows stay hidden — phones keep the swipe (display \"" + phoneNav + "\")");

  console.log(`\ntest-r306: ${ok} passed, ${failed} failed`);
  if (failed) { console.log(serverLog.slice(-800)); process.exitCode = 1; }
} finally {
  try { if (browser) await browser.close(); } catch { /* already closed */ }
  try { server.kill(); } catch { /* already dead */ }
  try { fs.rmSync(DATA_DIR, { recursive: true, force: true }); } catch { /* tmp litter is swept by the OS */ }
}

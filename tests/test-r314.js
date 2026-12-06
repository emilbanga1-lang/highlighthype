/* Round 314 (2026-12-04, Emil, after seeing R311/R312
   live on his phone): "The text is all over the video?
   Also, do we need a big play button like that." The
   mobile hero cleanup:
   (1) THE FRAME PLAYS CLEAN — the R311 overlay stack
   (headline, sub, gold pill button) and its scrim come
   OFF the video. The R311 frame and crop treatment are
   untouched: 8/5, full-bleed, the media box at 125% of
   the frame height, bottom-anchored (the GAMECHANGER
   slate stays out — test-r311 section D still proves
   the crop on this same markup).
   (2) THE COPY STANDS BELOW THE FRAME, on the page's
   dark background inside the hero section, stacked:
   headline → sub-line → the action link. The headline
   keeps the overlay's type treatment (34px Anton; the
   sub at 12.5px).
   (3) THE ACTION IS A TEXT LINK — the big gold pill is
   gone. The whole frame is the tap target (role=button,
   the .hm230-media pattern) and under the sub-line a
   compact gold text link, "Watch Charlotte's
   Highlight →" on this fixture (the name is driven by
   the featured play, the naming logic the button
   used), performs the same open. Both ride
   homeOpenPlay232.
   (4) THE RHYTHM HOLDS FROM THE NEW BOTTOM EDGE — the
   hero section now ends at the link; the R312 joint
   (hero section bottom → More Plays head) still
   measures inside ~32±8px.
   Desktop is untouched (section E guards it).
   FIXTURE pinned to the 2026-12-02 nightly per the
   standing rule: the featured play is Charlotte (79),
   so the link names her play here; the Kameron form of
   the same naming is asserted on play 75's own render
   in test-r311 section D (→314 repair).    →326 REPAIRS (2026-12-05, annotate-only): the gold text
   link this round created is retired — its line rides the
   video as the .hero-watch326 label. The B/C asserts follow
   the label (same words, same destination); the copy stack
   below the frame is headline → sub now.
*/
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

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r314-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
fs.cpSync(path.join(NIGHTLY, "2026-12-02", "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });
const SHOTS = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r314-shots-"));

const PORT = 9014, BASE = `http://127.0.0.1:${PORT}`;
const server = spawn(process.execPath, ["server.js"], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT), DATA_DIR, OWNER_TOKEN: "r314-owner-token",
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

  /* ---------- S. statics ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=328"'), "S: app.js pin is v314");
  assert(home.includes('href="styles.css?v=328"'), "S: styles pin is v314");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("hm314-copy") && appSrc.includes("Round 314"), "S: the R314 copy block ships in the hero builder");
  assert(!appSrc.includes("hm314-link") && appSrc.includes("heroWatchLabel326"), "S: →326 the text link is retired — the on-video watch label ships in its place");
  assert(!appSrc.includes("hm311-overlay") && !appSrc.includes("hm311-scrim"), "S: the builder no longer emits the overlay or the scrim");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes(".hm314-copy{") && cssSrc.includes(".hero-watch326{") && !cssSrc.includes(".hm314-link{"), "S: the copy rule ships; →326 the link rule is retired and the watch-label rule ships");
  assert(!cssSrc.includes(".hm311-overlay{") && !cssSrc.includes(".hm311-scrim{"), "S: the dead overlay/scrim rules are removed with their markup");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

  /* ---------- B. phone: the clean frame + the copy below ---------- */
  const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageB = await ctxB.newPage();
  pageB.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await pageB.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const heroB = await pageB.evaluate(() => {
    const hero = document.querySelector("#hm309Hero");
    const frame = hero.querySelector(".hm311-frame");
    const copy = hero.querySelector(".hm314-copy");
    const B = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, w: r.width, h: r.height }; };
    const fr = B(frame);
    const inter = (a) => { if (!a) return null; const ox = Math.min(a.right, fr.right) - Math.max(a.left, fr.left); const oy = Math.min(a.bottom, fr.bottom) - Math.max(a.top, fr.top); return (ox > 0 && oy > 0) ? ox * oy : 0; };
    const link = hero.querySelector(".hm314-link");
    const label = frame.querySelector(".hero-watch326");
    const v = hero.querySelector(".hd306-video");
    return { feedOpen: feed189.open,
      inFrame: { title: !!frame.querySelector(".hd302-hero-title"), sub: !!frame.querySelector(".hd302-hero-sub"),
        link: !!frame.querySelector(".hm314-link"), btn: !!frame.querySelector(".hd302-hero-btn"),
        overlay: !!frame.querySelector(".hm311-overlay"), scrim: !!frame.querySelector(".hm311-scrim") },
      heroWide: { overlay: !!hero.querySelector(".hm311-overlay"), scrim: !!hero.querySelector(".hm311-scrim"), pill: !!hero.querySelector(".hd302-hero-btn") },
      frame: fr, title: B(copy && copy.querySelector(".hd302-hero-title")), sub: B(copy && copy.querySelector(".hd302-hero-sub")), link: B(link), label: B(label),
      inter: { title: inter(B(copy && copy.querySelector(".hd302-hero-title"))), sub: inter(B(copy && copy.querySelector(".hd302-hero-sub"))), link: inter(B(link)) },
      follows: !!(frame && copy && (frame.compareDocumentPosition(copy) & Node.DOCUMENT_POSITION_FOLLOWING)),
      frameRole: frame.getAttribute("role"), frameOnclick: frame.getAttribute("onclick") || "",
      linkText: link ? link.textContent.replace(/\s+/g, " ").trim() : "",
      labelText: label ? label.textContent.replace(/\s+/g, " ").trim() : "",
      labelStyle: label ? { bg: getComputedStyle(label).backgroundColor, color: getComputedStyle(label).color } : null,
      linkStyle: link ? { bg: getComputedStyle(link).backgroundColor, color: getComputedStyle(link).color, radius: getComputedStyle(link).borderRadius } : null,
      titlePx: copy ? parseFloat(getComputedStyle(copy.querySelector(".hd302-hero-title")).fontSize) : 0,
      video: v ? { paused: v.paused } : null };
  });
  assert(heroB.feedOpen === false, "B1: a fresh phone load lands on the homepage — no arrival feed");
  assert(!heroB.inFrame.title && !heroB.inFrame.sub && !heroB.inFrame.link && !heroB.inFrame.btn && !heroB.inFrame.overlay && !heroB.inFrame.scrim,
    "B2: THE FRAME IS CLEAN — no headline, sub, link, button, overlay or scrim inside the frame (→323: the Emil-directed exceptions ride the frame — the .hero-snd323 sound toggle and, →326, the .hero-watch326 label that replaced both the stakes line and the link below; none of the R311 overlay family returns)");
  assert(!heroB.heroWide.overlay && !heroB.heroWide.scrim && !heroB.heroWide.pill, "B2: the overlay, the scrim and the gold pill exist nowhere in the mobile hero");
  const ratioB = heroB.frame.w / heroB.frame.h;
  assert(Math.abs(ratioB - 1.6) < 0.03 && heroB.frame.w >= 385, "B3: the frame keeps R311's treatment — 8/5 (ratio " + ratioB.toFixed(3) + "), full-bleed (" + Math.round(heroB.frame.w) + "px)");
  assert(heroB.title && heroB.inter.title === 0 && heroB.title.top >= heroB.frame.bottom - 1, "B4: the headline stands below the frame (top " + Math.round(heroB.title.top) + " vs frame bottom " + Math.round(heroB.frame.bottom) + ", intersection 0)");
  assert(heroB.sub && heroB.inter.sub === 0 && heroB.sub.top > heroB.title.top, "B4: the sub-line stands below the headline, clear of the frame");
  assert(heroB.link === null && heroB.label && heroB.label.bottom <= heroB.frame.bottom + 1 && heroB.label.left >= heroB.frame.left - 1, "B4: →326 the link below the sub-line is retired — the stack reads headline → sub, and the watch label rides the frame's bottom-left instead");
  assert(heroB.follows === true, "B5: the copy block follows the frame in the hero (it is the section's new bottom edge)");
  assert(Math.abs(heroB.titlePx - 24.6) < 1.5, "B5: the headline keeps the overlay's type treatment — →316: the size now steps down with the viewport (min(34px, 6.3vw)) so the headline holds ONE line as Emil directed; at this suite's 390px phone that computes to ~24.6px (the overlay ran 34px at two lines)");
  assert(/Watch Charlotte’s Highlight/.test(heroB.labelText), "B6: →326 the on-video label names the featured play (\"" + heroB.labelText + "\" — the fixture's featured play is Charlotte; the retired link's line, minus its arrow)");
  assert(heroB.labelStyle && heroB.labelStyle.color === "rgb(212, 175, 55)",
    "B6: →326 the label keeps the link's gold text, on the chip's dark backing (bg " + (heroB.labelStyle && heroB.labelStyle.bg) + ", color " + (heroB.labelStyle && heroB.labelStyle.color) + ")");
  assert(heroB.frameRole === "button" && /homeOpenPlay232\(79\)/.test(heroB.frameOnclick), "B7: the frame itself is the tap target (role=button, riding homeOpenPlay232 for the featured play)");
  assert(heroB.video && heroB.video.paused === false, "B8: the clean frame's video is playing on the landing");
  const shotHero = path.join(SHOTS, "r314-phone-hero.png");
  await pageB.screenshot({ path: shotHero, clip: { x: 0, y: 0, width: 390, height: 660 } });

  /* ---------- C. both tap targets open the featured play ---------- */
  await pageB.click("#hm309Hero .hm311-frame");
  await sleep(900);
  const tapC1 = await pageB.evaluate(() => ({ open: feed189.open, current: feed189.open ? feed189.ids[feed189.index] : null }));
  assert(tapC1.open === true && tapC1.current === 79, "C1: tapping the VIDEO FRAME opens the feed AT the featured play (current " + tapC1.current + ")");
  await pageB.click("#feedClose189");
  await sleep(600);
  assert(await pageB.evaluate(() => feed189.open) === false, "C1: and the feed's ✕ closes it");
  await pageB.click("#hm309Hero .hero-watch326");
  await sleep(900);
  const tapC2 = await pageB.evaluate(() => ({ open: feed189.open, current: feed189.open ? feed189.ids[feed189.index] : null }));
  assert(tapC2.open === true && tapC2.current === 79, "C2: →326 tapping the WATCH LABEL (the retired link's successor) opens the feed AT the featured play (current " + tapC2.current + ")");
  await pageB.click("#feedClose189");
  await sleep(600);

  /* ---------- D. the rhythm from the hero's new bottom edge ---------- */
  const gapD = await pageB.evaluate(() => {
    const box = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY }; };
    const heroSec = box("#homeHero309"), frame = box("#hm309Hero .hm311-frame"), title = box(".hm314-copy .hd302-hero-title"), moreHead = box("#homeMore230 .hm230-head");
    return { heroToHead: Math.round(moreHead.top - heroSec.bottom), frameToTitle: Math.round(title.top - frame.bottom) };
  });
  console.log("  joints @390px:", JSON.stringify(gapD));
  assert(gapD.heroToHead >= 26 && gapD.heroToHead <= 40, "D1: hero section (new bottom edge = the copy block; →326 the link that formed it is retired) → More Plays head measures " + gapD.heroToHead + "px — the R312 rhythm holds (was 32 from the frame)");
  assert(gapD.frameToTitle >= 8 && gapD.frameToTitle <= 28, "D2: frame → headline measures " + gapD.frameToTitle + "px — a tight internal joint, no void under the clean frame");

  /* ---------- E. desktop is untouched ---------- */
  const ctxE = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageE = await ctxE.newPage();
  await pageE.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const deskE = await pageE.evaluate(() => ({
    heroSecDisp: getComputedStyle(document.querySelector("#homeHero309")).display,
    slides: document.querySelectorAll("#hd302Hero .hd306-slide").length,
    deskBtn: !!document.querySelector("#hd302Hero .hd302-hero-btn"),
    deskCopy: !!document.querySelector("#hm309Hero .hm314-copy") && getComputedStyle(document.querySelector("#homeHero309")).display !== "none",
  }));
  assert(deskE.heroSecDisp === "none" && deskE.slides === 3, "E1: at 1280px the mobile hero section stands down and the desktop carousel owns the top (slides " + deskE.slides + ")");
  assert(deskE.deskBtn === true && deskE.deskCopy === false, "E2: the desktop hero keeps its overlay copy and its button — R314 is phone-only");

  console.log(`test-r314: ${ok} passed, ${failed} failed`);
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

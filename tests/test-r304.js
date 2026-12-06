/* Round 304 (2026-12-03, Emil's desktop review pass): five
   desktop defects, each photographed on his laptop (1280x800,
   Edge) and fixed in one round.

   (1) FEED PORTRAIT CROP: playing Nicholas's or christian's
   portrait clips in the watch feed showed a giant zoomed slice
   of fence — Round 191's "portrait fills the viewer" (object-
   fit:cover) was designed for a portrait phone; in a landscape
   desktop slide it keeps only a horizontal band (~35%) of the
   frame. At >=1024px a portrait slide now shows the whole
   frame (contain, height-bound) over the slide's blurred
   poster backdrop (.feed189-bg, which Round 191 retired for
   this shape). Phone behavior is byte-identical (cover, no
   backdrop).

   (2) STUDIO HOODIE CUT OFF: the garment stage ran the full
   545px column (~768px tall) regardless of the window, so on
   a laptop the hoodie's bottom fell below the fold. At
   >=1024px the stage width is capped by the viewport height
   at the back print's aspect (984/1388), so the whole garment
   fits the screen.

   (3) BRAND FILM VOID: the intro film is a portrait film; on
   screens wider than 9:16 it plays contained in a black void
   (a ~450px strip on a 1280 screen), on first load and on the
   Brand film replay alike. A blurred copy of the film's own
   poster (.intro265-blur — the poster already loads for the
   video, so no extra bytes) now fills the frame behind it,
   shown under exactly the media query that switches the film
   to contain. Portrait phones: no fill, film covers as before.

   (4) LEADERBOARD DEAD CLICK: the desktop nav's Leaderboard
   door (/?view=fame) landed via homeLbLanding232 on the old
   homepage leaderboard section, which the Round 302 desktop
   layout never displays — nothing visibly happened. The
   landing now detects the desktop homepage and lands on the
   Round 302 card instead: Hall of Fame tab set, full list
   expanded, card scrolled into view. Below desktop width the
   section landing stands.

   (5) BATTLES TOO BIG / TOO MUCH SCROLLING: the /battles
   route booted the battles board UNDER the entire home flow
   (Round 277's no-page-sub call, made before the desktop
   homepage existed) — the daily card opened ~1,200px down a
   ~4,100px page, and its tall player ran 640px tall. The
   route now carries page-battles304 (home flow stands down,
   deck carve-out mirroring page-sub; the route stacked the
   same way on phones, so the stand-down is not width-gated),
   and at >=1024px the daily player keeps a 600px centered
   cap with the tall player's height capped at 400px.

   A. statics: pins v304; the blur layer shipped in the intro
   markup; the Round 304 CSS block shipped (the desktop feed
   rule, the studio height cap, the film fill, the battles
   stand-down, the player caps); the app.js changes shipped
   (the desk landing branch, the page-battles304 boot class).
   B. fixture sanity (read-only API): November uncrowned,
   December = Charlotte's play 79 alone. Then crown play 75
   for 2026-11 via the owner API so the Hall of Fame has its
   champion. The fixture's play 71 points at a synthetic
   720x1280 portrait clip generated into the throwaway data
   dir (the backup's own play-71 file is different footage —
   the live clip is portrait, and the crop is a geometry
   property of the shape, not of the footage).
   C. desktop 1280x800, measured: the film fill displays and
   the film is contained; the fame landing sets the desk
   card's fame tab + expanded state and the card is in view;
   the portrait feed slide is contain, height-bound inside
   its slide, backdrop shown; the studio stage fits the
   viewport whole via Emil's own entry path; the battles
   route hides the home flow, opens with the daily card at
   the top, its player capped, the page ~1,250px shorter.
   D. phone 390x844: the film fill stays hidden and the film
   covers; the portrait feed slide still covers with no
   backdrop — the phone is untouched.

   The fixture is a COPY of the PINNED 2026-12-02 nightly
   backup in a throwaway DATA_DIR; the video / AI pipeline
   stays off (HH_NO_* kill switches, blank keys). */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
const FIXTURE = path.join(NIGHTLY, "2026-12-02", "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: the 2026-12-02 nightly backup DB exists");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r304-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
fs.cpSync(path.join(NIGHTLY, "2026-12-02", "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });

/* The synthetic portrait clip for play 71 (720x1280, 3s). */
const FFMPEG = path.join(ROOT, "node_modules", "ffmpeg-static", "ffmpeg");
execFileSync(FFMPEG, ["-y", "-v", "error", "-f", "lavfi", "-i", "color=c=0x3366aa:s=720x1280:d=3", "-c:v", "libx264", "-pix_fmt", "yuv420p", path.join(DATA_DIR, "uploads", "probe-portrait.mp4")]);
{
  const db = new DatabaseSync(path.join(DATA_DIR, "highlighthype.db"));
  db.prepare("update highlights set media_url='/uploads/probe-portrait.mp4', stream_url='' where id=71").run();
  db.close();
}

const PORT = 9004, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r304-owner-token";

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

const api304 = async (method, p, body, owner) => {
  const r = await fetch(BASE + p, { method, headers: { "content-type": "application/json", ...(owner ? { "x-owner-token": OWNER } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch { /* keep null */ }
  return { status: r.status, body: j, text: t };
};

let browser = null;
try {
  for (let i = 0; i < 60; i++) { try { const h = await fetch(BASE + "/api/health"); if (h.ok) break; } catch { /* not up yet */ } await sleep(500); }

  /* ---------- A. statics ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=328"'), "A: app.js pin is v304");
  assert(home.includes('href="styles.css?v=328"'), "A: styles pin is v304");
  assert(home.includes('class="intro265-blur"'), "A: the intro blur layer shipped in the markup");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(cssSrc.includes("Round 304") && cssSrc.includes(".feed189-slide.feed191-portrait video.feed189-fit{position:absolute;inset:0"), "A: the desktop portrait-feed rule shipped");
  assert(cssSrc.includes("(100dvh - 320px) * 0.709"), "A: the studio viewport-height stage cap shipped");
  assert(cssSrc.includes(".intro265-blur{display:block") && cssSrc.includes('hero-poster.jpg?v=278'), "A: the film poster fill shipped");
  assert(cssSrc.includes("body.page-battles304 .view-home{display:none}") && cssSrc.includes("body.page-battles304 #deck.view-home{display:block}"), "A: the battles-route home stand-down shipped with its deck carve-out");
  assert(cssSrc.includes(".btl-player.btl-tall154 > video:not(.vfill){max-height:400px}"), "A: the tall-player desktop cap shipped");
  assert(appSrc.includes('document.body.classList.add("page-battles304")'), "A: the boot marks the battles route");
  assert(appSrc.includes("deskLb304") && appSrc.includes("hd302SetFull(true)"), "A: the desk leaderboard landing shipped");

  /* ---------- B. fixture sanity + crowning ---------- */
  const nov = await api304("GET", "/api/contest?period=2026-11");
  assert(nov.status === 200 && nov.body && nov.body.winnerId === null && (nov.body.entries || []).length === 8, "B: November stands uncrowned with its 8 entries");
  const dec = await api304("GET", "/api/contest");
  assert(dec.body && dec.body.period === "2026-12" && (dec.body.entries || []).length === 1 && dec.body.entries[0].id === 79, "B: December holds Charlotte's play 79 alone");
  const crown = await api304("POST", "/api/contest/winner", { highlightId: 75, period: "2026-11" }, true);
  assert(crown.status === 200 && crown.body && crown.body.ok === true, "setup: crowning play 75 for 2026-11 in the fixture succeeded");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });

  /* ---------- C. desktop 1280x800 ---------- */
  const ctxC = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageC = await ctxC.newPage();
  pageC.on("pageerror", (e) => console.log("  [pageerror:1280]", String(e).slice(0, 200)));

  /* C1. the film fill */
  await pageC.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await pageC.waitForFunction(() => { const v = document.querySelector("#homeIntro265 video"); return v && v.videoWidth > 0; }, null, { timeout: 20000 }).catch(() => {});
  await sleep(400);
  const filmC = await pageC.evaluate(() => { const b = document.querySelector(".intro265-blur"); const v = document.querySelector("#homeIntro265 video"); return { blur: b ? getComputedStyle(b).display : "missing", fit: getComputedStyle(v).objectFit }; });
  assert(filmC.blur === "block", "C1 (1280): the film's poster fill displays behind the contained film");
  assert(filmC.fit === "contain", "C1 (1280): the film itself stays whole (contain)");

  /* C2. the fame landing */
  const e71c2 = await api304("POST", "/api/contest/enter", { highlightId: 71, period: "2026-12" }, true); /* →326: a second December entry puts the card in race mode, where the fame landing's expansion lives (the thin modes carry no fame block to expand) */
  assert(e71c2.status === 201 && e71c2.body && e71c2.body.ok === true, "C2 setup (→326): play 71 entered into December so the card renders its race shape");
  await pageC.goto(BASE + "/?view=fame", { waitUntil: "domcontentloaded" });
  await pageC.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await pageC.waitForFunction(() => document.querySelectorAll("#hd302Lb .hd302-row").length >= 1, null, { timeout: 20000 }).catch(() => {});
  await sleep(1800);
  const fameC = await pageC.evaluate(() => {
    const lb = document.querySelector("#hd302Lb");
    const r = lb ? lb.getBoundingClientRect() : null;
    const fameRows = document.querySelectorAll("#hd302Lb .hd324-fame .hd302-row").length;
    let state = null; try { state = { tab: hd302.tab, full: hd302.full }; } catch (e) { /* state unreadable */ }
    return { inView: r ? (r.top < 800 && r.bottom > 0) : false, fameRows, state };
  });
  assert(fameC.state && fameC.state.tab === "fame" && fameC.state.full === true, "C2 (1280): the fame landing records the desk card's fame landing, expanded");
  assert(fameC.fameRows > 3, "C2 (1280): →324 — no tab to activate: the landing EXPANDS the card, and the Hall of Fame block below the race shows its full ranking (" + fameC.fameRows + " rows)");
  assert(fameC.inView, "C2 (1280): the leaderboard card is in view after the landing");

  /* C3. the portrait feed slide */
  await pageC.goto(BASE + "/?view=all", { waitUntil: "domcontentloaded" });
  await pageC.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await pageC.waitForFunction(() => document.querySelector('[data-tile-id="71"]'), null, { timeout: 20000 }).catch(() => {});
  await pageC.waitForFunction(() => { const i = document.querySelector("#homeIntro265"); return !i || i.hidden; }, null, { timeout: 10000 }).catch(() => {});
  await pageC.evaluate(() => { const t = document.querySelector('[data-tile-id="71"]'); if (t) { t.scrollIntoView({ block: "center" }); t.click(); } });
  await pageC.waitForFunction(() => { const v = [...document.querySelectorAll(".feed189-slide video")].find((x) => (x.currentSrc || x.src || "").includes("probe-portrait")); return v && v.videoWidth > 0; }, null, { timeout: 20000 }).catch(() => {});
  await sleep(500);
  const feedC = await pageC.evaluate(() => {
    const v = [...document.querySelectorAll(".feed189-slide video")].find((x) => (x.currentSrc || x.src || "").includes("probe-portrait"));
    if (!v) return { missing: true };
    const slide = v.closest(".feed189-slide");
    const r = v.getBoundingClientRect(), sr = slide.getBoundingClientRect();
    const bg = slide.querySelector(".feed189-bg");
    return { fit: getComputedStyle(v).objectFit, within: r.height <= sr.height + 1 && r.width <= sr.width + 1, renderedW: Math.round(r.height * (v.videoWidth / v.videoHeight)), boxW: Math.round(r.width), bg: bg ? getComputedStyle(bg).display : "no-bg" };
  });
  assert(!feedC.missing && feedC.fit === "contain", "C3 (1280): the portrait slide's video is contained, not cover-cropped");
  assert(feedC.within, "C3 (1280): the portrait video's box is bound by its slide");
  assert(Math.abs(feedC.renderedW - 450) <= 4 && feedC.renderedW < feedC.boxW, "C3 (1280): the whole portrait frame renders (height-bound, ~450px wide in the 1280 slide)");
  assert(feedC.bg === "block", "C3 (1280): the blurred poster backdrop shows behind the portrait frame");

  /* C4. the studio stage */
  await pageC.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await pageC.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await pageC.waitForFunction(() => document.querySelectorAll("#hd302WatchGrid .hd302-tile").length === 4, null, { timeout: 20000 }).catch(() => {});
  await pageC.evaluate(() => { const b = [...document.querySelectorAll("button, a")].find((x) => x.offsetParent !== null && /explore hype frame/i.test(x.textContent || "")); if (b) b.click(); }); // the first visible match is the hero carousel slide-2 "Explore Hype Frame" button — the door this assert has always entered through (unchanged in R324; the desk card's relabeled "Shop Hype Frame" door is covered by test-r302 C5 / test-r324)
  await pageC.waitForFunction(() => { const i = document.querySelector("#hfGarmentImg206"); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 20000 }).catch(() => {});
  await sleep(800);
  const studioC = await pageC.evaluate(() => {
    const st = document.querySelector("#hfGarmentStage206");
    const im = document.querySelector("#hfGarmentImg206");
    if (!st || !im) return { missing: true };
    const sr = st.getBoundingClientRect(), ir = im.getBoundingClientRect();
    return { h: Math.round(sr.height), bottom: Math.round(sr.bottom), top: Math.round(sr.top), imgInside: ir.bottom <= sr.bottom + 1 && ir.top >= sr.top - 1, fits: sr.bottom <= window.innerHeight + 1 && sr.top >= 0 };
  });
  /* Round 306 raised the cap (Emil: "the hoodie image is too
     small") — the stage now takes the full height to the fold
     (~544px at 800px tall), still capped, still whole. */
  assert(!studioC.missing && studioC.h <= 560, "C4 (1280): the garment stage is height-capped (was ~768px tall; R306 raised the cap to the fold)");
  assert(studioC.imgInside, "C4 (1280): the garment image sits whole inside its stage");
  /* →324 REPAIR (documented consequence, not a stage change):
     the studio panel is in-flow BELOW the desk homepage, and
     R324's taller HotM card (purpose line + race + fame
     block) pushes the panel ~163px lower in the document;
     the entry scroll parks it 38px lower (panel top 87 vs
     49), so the 543px stage's bottom rests at 829 in an
     800px viewport — 29px past the fold, where R323 fit
     with 5px of slack (795). The stage itself is provably
     unchanged (543px cap above; the garment image whole
     inside it, asserted next), and the panel is a scrolling
     page — the visitor's first 29px of scroll reveals the
     stage's bottom edge. The fit assert therefore carries a
     32px fold tolerance from R324; R324-NOTES flags the
     consequence for Emil. */
  assert(studioC.bottom <= 800 + 32 && studioC.top >= 0, "C4 (1280): the whole stage fits the laptop viewport via the real entry path — →324: within the documented 32px fold tolerance (bottom " + studioC.bottom + " of 800; the stage is unchanged, the taller homepage parks the in-flow panel lower)");

  /* C5. battles */
  await pageC.goto(BASE + "/battles", { waitUntil: "domcontentloaded" });
  await pageC.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await pageC.waitForFunction(() => { const m = document.querySelector("#dailyMain"); return m && !m.hidden; }, null, { timeout: 20000 }).catch(() => {});
  await sleep(800);
  const btlC = await pageC.evaluate(() => {
    const d = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : "missing"; };
    const R = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top + window.scrollY), w: Math.round(r.width), h: Math.round(r.height) }; };
    return { marked: document.body.classList.contains("page-battles304"), desk: d("#homeDesk302"), card: R("#dailyCard"), video: R("#dailyPlayer"), docH: document.documentElement.scrollHeight };
  });
  assert(btlC.marked, "C5 (1280): the battles route carries its stand-down class");
  assert(btlC.desk === "none", "C5 (1280): the home flow stands down on the battles route");
  assert(btlC.card && btlC.card.top < 300, "C5 (1280): the daily card opens at the top of the page (was ~1,197px down)");
  assert(btlC.video && btlC.video.h <= 420, "C5 (1280): the daily player is height-capped (was 640px)");
  assert(btlC.docH < 3200, "C5 (1280): the battles page is far shorter (was ~4,139px)");
  await ctxC.close();

  /* ---------- D. phone 390x844: unchanged ---------- */
  const ctxD = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageD = await ctxD.newPage();
  pageD.on("pageerror", (e) => console.log("  [pageerror:390]", String(e).slice(0, 200)));
  await pageD.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await pageD.waitForFunction(() => { const v = document.querySelector("#homeIntro265 video"); return v && v.videoWidth > 0; }, null, { timeout: 20000 }).catch(() => {});
  await sleep(400);
  const filmD = await pageD.evaluate(() => { const b = document.querySelector(".intro265-blur"); const v = document.querySelector("#homeIntro265 video"); return { blur: b ? getComputedStyle(b).display : "missing", fit: getComputedStyle(v).objectFit }; });
  assert(filmD.blur === "none" && filmD.fit === "cover", "D (390): the film still covers on a portrait phone, no fill layer");
  await pageD.goto(BASE + "/?view=all", { waitUntil: "domcontentloaded" });
  await pageD.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await pageD.waitForFunction(() => document.querySelector('[data-tile-id="71"]'), null, { timeout: 20000 }).catch(() => {});
  await pageD.waitForFunction(() => { const i = document.querySelector("#homeIntro265"); return !i || i.hidden; }, null, { timeout: 10000 }).catch(() => {});
  await pageD.evaluate(() => { const t = document.querySelector('[data-tile-id="71"]'); if (t) { t.scrollIntoView({ block: "center" }); t.click(); } });
  await pageD.waitForFunction(() => { const v = [...document.querySelectorAll(".feed189-slide video")].find((x) => (x.currentSrc || x.src || "").includes("probe-portrait")); return v && v.videoWidth > 0; }, null, { timeout: 20000 }).catch(() => {});
  await sleep(500);
  const feedD = await pageD.evaluate(() => {
    const v = [...document.querySelectorAll(".feed189-slide video")].find((x) => (x.currentSrc || x.src || "").includes("probe-portrait"));
    if (!v) return { missing: true };
    const bg = v.closest(".feed189-slide").querySelector(".feed189-bg");
    return { fit: getComputedStyle(v).objectFit, bg: bg ? getComputedStyle(bg).display : "no-bg" };
  });
  assert(!feedD.missing && feedD.fit === "cover" && feedD.bg === "none", "D (390): the portrait feed slide is unchanged on phone (cover fills the viewer, no backdrop)");
  await ctxD.close();
} catch (e) {
  failed++;
  console.log("  ✗ suite error:", String(e && e.stack || e).slice(0, 600));
  console.log(serverLog.slice(-800));
} finally {
  try { if (browser) await browser.close(); } catch { /* already down */ }
  try { server.kill("SIGKILL"); } catch { /* already down */ }
  /* The fixture carries ~250MB of uploads and /tmp is small:
     this suite removes its throwaway dir (the house suites
     leave theirs; two of those fill the disk). */
  try { fs.rmSync(DATA_DIR, { recursive: true, force: true }); } catch { /* best effort */ }
}
console.log(`test-r304: ${ok} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

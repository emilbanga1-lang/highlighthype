/* Round 300 (2026-12-03, Emil): the desktop swipe feed's
   peek is slimmed and dimmed. Measured live after R299:
   the neighboring card showed ~338px of its 480 (70% of a
   card) inside the column, its content sliced mid-word at
   the column edge — the end card's headline cut at
   "THAT'S EVERY PLAY IN THE R…" and its button chopped
   flat. Emil picked the fix: slim the peek, dim what peeks.

   A. statics: pins v300; the R300 CSS block shipped (the
   clip-path window, the .45 dim, the on300 full-strength
   rule, the outboard arrows); the app.js mirror shipped
   (homeFeedSyncActive300, called from homeFeedSyncDots265).
   B. fixture sanity (read-only API): November uncrowned,
   December = Charlotte's play 79 alone, no monthly crowns.
   Then crown play 75 for 2026-11 via the owner API (the
   R295 request shape) — the phone fame spot-check needs it.
   C. Chromium, DESKTOP 1440×900 — the feed window:
   C1. the track's computed clip-path is set (not none);
   the first (active) card is full opacity, the next card
   is dimmed to ≤0.55.
   C2. the active card is centered on the column center.
   C3. the next card's VISIBLE sliver (its rect clipped to
   the 616px window) measures 40–72px; hit-testing agrees
   (a point inside the sliver hits the next card, a point
   past the window does not).
   C4. the Next arrow advances: the end card becomes the
   active card — centered, full opacity, its rect and its
   leaderboard button fully inside the window, headline
   whole — and the first card is now the dimmed one with
   a ≤72px sliver on the left.
   C5. back to the first card (Prev arrow), then a mouse
   drag on the card (the R266 technique) still advances
   the feed exactly one card and the dim follows.
   C6. no horizontal page overflow.
   D. Chromium, DESKTOP 1920×1080: clip set, active card
   centered, sliver ≤72px, opacities as C1, card 480×720.
   E. Chromium, PHONE 390×844 — nothing moved below
   desktop: the track's clip-path is none, every feed card
   is full opacity, the card spans the track's content box
   as shipped; plus the R298 spot-checks (fame crownline
   on its own line; the studio bar fixed at the bottom).
   R301 ADDENDUM (2026-12-03): Round 301 supersedes this
   round's desktop treatment — the feed is vertical now,
   so the clip window, the slivers and the dim this suite
   was written to verify are GONE at ≥1024px, replaced by
   the one-at-a-time vertical stage. Sections C and D
   assert the R301 behavior now (each spot marked inline);
   the statics in A still pass because the R300 block
   remains in the file, stood down by R301's later block,
   and section E (phone) is unmodified — below 1024px
   R300's world is exactly what R301 kept.
   Fixture discipline (house standard): a COPY of the
   2026-12-02 nightly backup's DB in a throwaway DATA_DIR
   — the backup itself is never the server's DB, and the
   night is PINNED (newer backups carry the real crowning
   and break the pre-crowning baselines). The video / AI
   pipeline stays off (HH_NO_* kill switches, blank keys). */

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

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r300-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
const PORT = 9001, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r300-owner-token";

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

const api300 = async (method, p, body, owner) => {
  const r = await fetch(BASE + p, { method, headers: { "content-type": "application/json", ...(owner ? { "x-owner-token": OWNER } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch { /* keep null */ }
  return { status: r.status, body: j, text: t };
};

let browser = null;
try {
  for (let i = 0; i < 60; i++) { try { const h = await fetch(BASE + "/api/health"); if (h.ok) break; } catch { /* not up yet */ } await sleep(500); }

  /* ---------- A. statics: pins + shipped code ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=311"'), "A: app.js pin is v300");
  assert(home.includes('href="styles.css?v=311"'), "A: styles pin is v300");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(cssSrc.includes("Round 300"), "A: the Round 300 block shipped");
  assert(cssSrc.includes(".hfeed265-track{clip-path:inset(0 calc(50% - 308px))}"), "A: the 616px clip window shipped (inset 50% − 308px)");
  assert(cssSrc.includes(".hfeed265-card{opacity:.45;transition:opacity .35s ease}") && cssSrc.includes(".hfeed265-card.hfeed265-on300{opacity:1}"), "A: the dim shipped (.45 for neighbors, full strength for .hfeed265-on300)");
  assert(cssSrc.includes(".hfeed265-prev266{left:max(10px,calc(50% - 360px))}") && cssSrc.includes(".hfeed265-next266{right:max(10px,calc(50% - 360px))}"), "A: the arrows stepped outboard to flank the window (±360)");
  assert(appSrc.includes("function homeFeedSyncActive300()") && appSrc.includes("homeFeedSyncActive300();"), "A: the active-card mirror shipped (homeFeedSyncActive300, called from the dots sync)");

  /* ---------- B. fixture sanity: no champion anywhere yet ---------- */
  const nov = await api300("GET", "/api/contest?period=2026-11");
  assert(nov.status === 200 && nov.body && nov.body.winnerId === null && (nov.body.entries || []).length === 8, "B: November stands uncrowned with its 8 entries");
  const dec = await api300("GET", "/api/contest");
  assert(dec.body && dec.body.period === "2026-12" && (dec.body.entries || []).length === 1 && dec.body.entries[0].id === 79, "B: December holds Charlotte's play 79 alone");
  const hl = await api300("GET", "/api/highlights?division=all&sort=top");
  const crowned = ((hl.body && hl.body.highlights) || []).filter((h) => (h.crowns || []).some((c) => c.kind === "monthly"));
  assert(crowned.length === 0, "B: no play carries a monthly crown yet");

  /* Crown November in the fixture (the R295 owner shape). */
  const crown = await api300("POST", "/api/contest/winner", { highlightId: 75, period: "2026-11" }, true);
  assert(crown.status === 200 && crown.body && crown.body.ok === true, "setup: crowning play 75 for 2026-11 in the fixture succeeded");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });

  const loadLb = async (page) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && typeof LAST_MONTH !== "undefined" && LAST_MONTH.period === "2026-11" && !!document.querySelector('#homeLbRows230 [data-tile-id="75"]'), null, { timeout: 20000 });
    await page.waitForFunction(() => document.querySelectorAll("#homeFeedTrack265 .hfeed265-card").length >= 2, null, { timeout: 20000 });
  };
  const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  const rowGeom = (page, id) => page.evaluate((rid) => {
    const row = document.querySelector(`#homeLbRows230 [data-tile-id="${rid}"]`);
    if (!row) return null;
    const h4 = row.querySelector(".fame-info h4");
    const chips = [...row.querySelectorAll(".fame-crown297")].map((chip) => {
      const r = chip.getBoundingClientRect();
      return { text: chip.textContent.trim(), w: r.width, h: r.height, inMeta: !!chip.closest(".fame-info p"), inLine: !!chip.closest(".fame-crownline298") };
    });
    return { h4Text: h4 ? h4.textContent.trim() : "", h4ClientH: h4 ? h4.clientHeight : 0, h4ScrollH: h4 ? h4.scrollHeight : 0,
      chips, visibleChips: chips.filter((c) => c.w > 0 && c.h > 0) };
  }, id);
  /* The feed's geometry against the R301 VERTICAL stage:
     a card's VISIBLE height is its rect intersected with
     the track's box (what the stage actually shows) —
     under R301 a neighbor's visible height is 0: it waits
     fully above or below the stage. (This helper measured
     the R300 clip window's horizontal slivers until R301
     superseded that geometry.) */
  const feedGeom = (page) => page.evaluate(() => {
    const track = document.querySelector("#homeFeedTrack265");
    const cards = [...track.querySelectorAll(".hfeed265-card")];
    const tr = track.getBoundingClientRect();
    const cx = tr.left + tr.width / 2;
    const visV = (r) => Math.max(0, Math.min(r.bottom, tr.bottom) - Math.max(r.top, tr.top));
    return {
      clip: getComputedStyle(track).clipPath,
      trackCx: cx, trackTop: tr.top, trackBottom: tr.bottom, trackLeft: tr.left, trackRight: tr.right, scrollTop: track.scrollTop,
      cards: cards.map((c) => {
        const r = c.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height,
          cx: r.left + r.width / 2, cy: r.top + r.height / 2, visV: visV(r),
          op: parseFloat(getComputedStyle(c).opacity), on: c.classList.contains("hfeed265-on300") };
      }),
      endText: cards.length ? (cards[cards.length - 1].querySelector(".hfeed265-end-big") || {}).textContent || "" : "",
      endBtn: (() => { const b = cards.length ? cards[cards.length - 1].querySelector(".hfeed265-end-btn") : null; if (!b) return null; const r = b.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width }; })(),
    };
  });
  const hitCard = (page, x, y) => page.evaluate(([hx, hy]) => {
    const el = document.elementFromPoint(hx, hy);
    const card = el && typeof el.closest === "function" ? el.closest(".hfeed265-card") : null;
    const cards = [...document.querySelectorAll("#homeFeedTrack265 .hfeed265-card")];
    return card ? cards.indexOf(card) : -1;
  }, [x, y]);
  /* The settle condition (probe-verified against this
     fixture): the snap rest for card w is exactly
     w * step on the feed's axis — scrollTop since R301
     turned the desktop feed vertical (it was scrollLeft
     through R300). The dot must agree with the scroll
     position. */
  const waitFeedIdx = (page, want) => page.waitForFunction((w) => {
    const track = document.getElementById("homeFeedTrack265");
    const card = track.querySelector(".hfeed265-card");
    const step = card.offsetHeight + 12;
    return Math.abs(track.scrollTop - w * step) < 3
      && [...document.querySelectorAll("#homeFeedDots265 .hfeed265-dot")].findIndex((d) => d.classList.contains("on")) === w;
  }, want, { timeout: 15000 });

  /* ----- C. desktop: 1440×900 ----- */
  const ctxC = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pageC = await ctxC.newPage();
  pageC.on("pageerror", (e) => console.log("  [pageerror:1440]", String(e).slice(0, 200)));
  await loadLb(pageC);
  await sleep(400);

  /* R302 supersession (2026-12-03): Emil's mock homepage
     stands the desktop swipe feed down — at >=1024px on the
     home route the feed section is display:none and
     #homeDesk302 serves instead (test-r302 proves the new
     screen). The desktop feed geometry that stood here is
     retired with the behavior; the feed's rules still ship
     (section A) and its phone behavior is section E. */
  const supC = await pageC.evaluate(() => {
    const disp = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : "missing"; };
    return { feed: disp("#homeFeed265"), desk: disp("#homeDesk302"), tiles: document.querySelectorAll("#hd302WatchGrid .hd302-tile").length, cards: document.querySelectorAll("#homeFeedTrack265 .hfeed265-card").length };
  });
  assert(supC.feed === "none" && supC.desk !== "none", "C (1440): R302 supersession — the swipe feed stands down on desktop and the desk homepage serves (feed \"" + supC.feed + "\", desk \"" + supC.desk + "\")");
  assert(supC.cards >= 2 && supC.tiles === 4, "C (1440): the feed still renders its cards underneath (inert), and the desk grid serves its 4 plays (cards " + supC.cards + ", tiles " + supC.tiles + ")");
  assert(await noOverflow(pageC), "C (1440): the homepage has no horizontal overflow");
  await ctxC.close();

  /* ----- D. desktop: 1920x1080 ----- */
  const ctxD = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const pageD = await ctxD.newPage();
  pageD.on("pageerror", (e) => console.log("  [pageerror:1920]", String(e).slice(0, 200)));
  await loadLb(pageD);
  await sleep(400);
  const supD = await pageD.evaluate(() => {
    const disp = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : "missing"; };
    return { feed: disp("#homeFeed265"), desk: disp("#homeDesk302") };
  });
  assert(supD.feed === "none" && supD.desk !== "none", "D (1920): R302 supersession — the feed stands down and the desk homepage serves at 1920 too (feed \"" + supD.feed + "\", desk \"" + supD.desk + "\")");
  assert(await noOverflow(pageD), "D (1920): the homepage has no horizontal overflow");
  await ctxD.close();

  /* ----- E. phone: 390×844 — below desktop, nothing moved ----- */
  const ctxE = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageE = await ctxE.newPage();
  pageE.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await loadLb(pageE);
  const gE = await pageE.evaluate(() => {
    const track = document.querySelector("#homeFeedTrack265");
    const cards = [...track.querySelectorAll(".hfeed265-card")];
    const disp = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : "missing"; };
    return { stage: disp(".hfeed265-stage266"), hero: disp("#homeHero309"), heroSlides: document.querySelectorAll("#hm309Track .hd306-slide").length,
      cards: cards.map((c) => ({ w: c.getBoundingClientRect().width, op: parseFloat(getComputedStyle(c).opacity) })) };
  });
  /* →309 SUPERSESSION (Emil, 2026-12-04): below 1024 the
     hero carousel replaces the strip as the phone homepage's
     top section — the strip's stage stands down and its
     cards render inert underneath, the same shape R302's
     supersession took on desktop (section C above). The
     strip geometry assertions that stood here are retired
     with the surface; the strip's rules still ship (section
     A) and the carousel's phone geometry is test-r309's. */
  assert(gE.stage === "none", "E (phone): →309 — the strip's stage stands down below 1024 (display \"" + gE.stage + "\")");
  assert(gE.cards.length === 2, "E (phone): →309 — the strip still renders its cards underneath (inert), as on desktop (cards " + gE.cards.length + ")");
  assert(gE.hero !== "none" && gE.heroSlides === 3, "E (phone): →309 — the hero carousel serves as the phone top section (display \"" + gE.hero + "\", " + gE.heroSlides + " slides)");
  const e75 = await rowGeom(pageE, 75);
  assert(!!e75 && e75.visibleChips.length === 1 && e75.visibleChips[0].inLine && !e75.visibleChips[0].inMeta, "E (phone): the visible crown chip is R298's full-width-line copy, not the meta-line copy");
  assert(!!e75 && e75.h4Text.includes("Walk-off game winner to make the playoffs") && e75.h4ScrollH <= e75.h4ClientH + 2, "E (phone): the fame title is still full and unclipped");
  /* The R298 studio spot-check (the r299 openBrowse path). */
  await pageE.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await pageE.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await pageE.waitForFunction(() => typeof openHfStudio281 === "function", null, { timeout: 20000 });
  await pageE.evaluate(() => window.openHfStudio281());
  await pageE.waitForFunction(() => { const p = document.querySelector("#hfProduct215"); return !!p && p.offsetParent !== null; }, null, { timeout: 20000 });
  await sleep(600);
  const eBar = await pageE.evaluate(() => {
    const bar = document.querySelector(".hf-stickybar293");
    if (!bar) return null;
    const r = bar.getBoundingClientRect();
    return { pos: getComputedStyle(bar).position, bottom: r.bottom, vh: window.innerHeight };
  });
  assert(!!eBar && eBar.pos === "static", "E (phone): the studio bar is R305's in-flow bar at the pane foot (pos \"" + (eBar && eBar.pos) + "\") — REPAIR (in the R309 pass): this spot-check still demanded R298's fixed bar, stale since R305 shipped 2026-12-03");
  await ctxE.close();

  console.log(`\ntest-r300: ${ok} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
} catch (e) {
  console.log("test-r300 ERROR:", e && e.message ? e.message : e);
  if (serverLog) console.log("--- server log tail ---\n" + serverLog.slice(-1500));
  process.exitCode = 1;
} finally {
  try { if (browser) await browser.close(); } catch { /* already closed */ }
  try { server.kill(); } catch { /* already dead */ }
}

/* Round 301 (2026-12-03, Emil): the desktop swipe feed
   goes VERTICAL — one play at a time, the YouTube Shorts /
   TikTok desktop pattern Emil picked after live research
   on both (measured 2026-12-03: one video on screen, ~90%
   of the viewport height, no side neighbors, up/down
   arrows at the right edge, one step per action). R299's
   bounded stage and R300's slimmed side peek both shipped
   and Emil's verdict stood: still not good. The axis was
   the problem.

   A. statics: pins v301; the R301 CSS block shipped (the
   column track at min(88vh, 920px), the stage-filling
   card, the rotated up/down arrow pair); the app.js half
   shipped (homeFeedVertical301, homeFeedOverlayOpen301,
   the wheel lockout, the keyboard door).
   B. fixture sanity (read-only API): November uncrowned,
   December = Charlotte's play 79 alone, no monthly crowns.
   Then crown play 75 for 2026-11 via the owner API (the
   R295 request shape) — the load path's fame-row wait
   rides on it, as in R299/R300.
   C. Chromium, DESKTOP 1440×900 — the vertical stage:
   C1. the track is a column: computed flex-direction
   column, overflow-y auto / overflow-x hidden, snap y,
   NO clip-path; stage height inside 84–92vh (≈792).
   C2. exactly one card inside the stage box: the active
   card fills it (height = stage height, width = height
   × 2/3 ≈ 528, centered); the next card's visible
   height inside the stage is 0 — it stacks fully below;
   nothing of a neighbor shows left or right.
   C3. the active card is the tracked one: its dot is on,
   it carries the hfeed265-on300 mirror. (The feed's
   cards are poster stills by construction — Round 232:
   homePosterMedia230 never emits a <video> — so the
   "playing" state of this feed IS the active-card
   tracking; if a card ever does carry a video, C3/C4
   also assert the active card's is the playing one.)
   C4. a mouse wheel down over the stage advances
   EXACTLY one card: the end card becomes active, fully
   inside the stage, headline and leaderboard button
   whole; a wheel up steps back one.
   C5. the up/down arrows: 56px circles at the stage's
   right edge, centered as a pair; down steps one, up
   steps back.
   C6. ArrowDown / ArrowUp step one card each while the
   stage is on screen.
   C7. a vertical mouse drag (the R266 technique on the
   new axis) advances one card.
   C8. at the feed's ends the wheel does NOT trap the
   page: wheel down on the last card scrolls the PAGE
   down; wheel up on the first card scrolls it up.
   C9. no horizontal page overflow.
   D. Chromium, DESKTOP 1920×1080: the stage stands at
   its 920px cap (inside 84–92vh), the card at its
   600×920 caps, one card in the stage, neighbor below.
   E. Chromium, PHONE 390×844 — below 1024 nothing moved:
   the track is a row again (flex-direction row, snap x,
   overflow-x auto, no clip), the card spans the track's
   content box at the R300-era mobile width, every card
   full opacity, and a horizontal mouse drag still
   advances the feed on scrollLeft (scrollTop stays 0).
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

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r301-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
const PORT = 9002, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r301-owner-token";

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

const api301 = async (method, p, body, owner) => {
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
  assert(home.includes('src="app.js?v=328"'), "A: app.js pin is v301");
  assert(home.includes('href="styles.css?v=328"'), "A: styles pin is v301");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(cssSrc.includes("Round 301"), "A: the Round 301 block shipped");
  assert(cssSrc.includes(".hfeed265-track{flex-direction:column;align-items:center;overflow-x:hidden;overflow-y:auto;scroll-snap-type:y mandatory;clip-path:none;height:min(88vh,920px);padding:0}"), "A: the vertical stage shipped (column track, y snap, no clip, min(88vh, 920px))");
  assert(cssSrc.includes(".hfeed265-card{flex:0 0 100%;width:min(600px,58.6667vh,613.33px);opacity:1;transition:none}"), "A: the stage-filling card shipped (basis 100%, width = height × 2/3 capped 600, no dim)");
  assert(cssSrc.includes(".hfeed265-prev266{left:auto;right:14px;top:calc(50% - 64px);transform:rotate(90deg)}") && cssSrc.includes(".hfeed265-next266{left:auto;right:14px;top:calc(50% + 8px);transform:rotate(90deg)}"), "A: the up/down arrow pair shipped (right edge, centered as a pair, chevrons rotated)");
  assert(appSrc.includes("function homeFeedVertical301()") && appSrc.includes("function homeFeedOverlayOpen301()"), "A: the axis + overlay helpers shipped");
  assert(appSrc.includes('addEventListener("wheel"') && appSrc.includes("homeFeedWheelAt301") && appSrc.includes('e.key !== "ArrowDown"'), "A: the wheel door (with its lockout) and the keyboard door shipped");

  /* ---------- B. fixture sanity: no champion anywhere yet ---------- */
  const nov = await api301("GET", "/api/contest?period=2026-11");
  assert(nov.status === 200 && nov.body && nov.body.winnerId === null && (nov.body.entries || []).length === 8, "B: November stands uncrowned with its 8 entries");
  const dec = await api301("GET", "/api/contest");
  assert(dec.body && dec.body.period === "2026-12" && (dec.body.entries || []).length === 1 && dec.body.entries[0].id === 79, "B: December holds Charlotte's play 79 alone");
  const hl = await api301("GET", "/api/highlights?division=all&sort=top");
  const crowned = ((hl.body && hl.body.highlights) || []).filter((h) => (h.crowns || []).some((c) => c.kind === "monthly"));
  assert(crowned.length === 0, "B: no play carries a monthly crown yet");

  /* Crown November in the fixture (the R295 owner shape). */
  const crown = await api301("POST", "/api/contest/winner", { highlightId: 75, period: "2026-11" }, true);
  assert(crown.status === 200 && crown.body && crown.body.ok === true, "setup: crowning play 75 for 2026-11 in the fixture succeeded");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });

  const loadLb = async (page, needCard = true) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && typeof LAST_MONTH !== "undefined" && LAST_MONTH.period === "2026-11", null, { timeout: 20000 });
    if (needCard) {
      /* →326: the fame rows this loader waits on live in the
         card's RACE mode — with December's single entry the
         card renders featured and carries none, so drive a
         second entry in and re-render. The phone E load passes
         needCard=false: its feed-count asserts read the track
         the INITIAL build produced, and a re-render rebuilds
         the track with the driven entry pooled in. */
      await page.evaluate(() => { try { const e71 = { ...ALL_PLAYS.find((p) => p.id === 71), voteCount: 0, hasVoted: false }; if (CONTEST.entries.length < 2) CONTEST.entries = [CONTEST.entries[0], e71]; renderHomeLb230(); if (typeof renderHomeDesk302 === "function") renderHomeDesk302(); } catch (e) {} });
      await page.waitForFunction(() => !!document.querySelector('#homeLbRows230 [data-tile-id="75"]'), null, { timeout: 20000 });
    }
    await page.waitForFunction(() => document.querySelectorAll("#homeFeedTrack265 .hfeed265-card").length >= 2, null, { timeout: 20000 });
  };
  const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  /* The feed's geometry against the vertical stage: a
     card's VISIBLE height is its rect intersected with
     the track's box — what the stage actually shows. */
  const feedGeom = (page) => page.evaluate(() => {
    const track = document.querySelector("#homeFeedTrack265");
    const cards = [...track.querySelectorAll(".hfeed265-card")];
    const tr = track.getBoundingClientRect();
    const visV = (r) => Math.max(0, Math.min(r.bottom, tr.bottom) - Math.max(r.top, tr.top));
    const cs = getComputedStyle(track);
    return {
      clip: cs.clipPath, flexDir: cs.flexDirection, snap: cs.scrollSnapType,
      ovY: cs.overflowY, ovX: cs.overflowX,
      trackH: track.clientHeight, trackTop: tr.top, trackBottom: tr.bottom, trackLeft: tr.left, trackRight: tr.right,
      trackCx: tr.left + tr.width / 2, scrollTop: track.scrollTop,
      dotOn: [...document.querySelectorAll("#homeFeedDots265 .hfeed265-dot")].findIndex((d) => d.classList.contains("on")),
      cards: cards.map((c) => {
        const r = c.getBoundingClientRect();
        const v = c.querySelector("video");
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height,
          cx: r.left + r.width / 2, cy: r.top + r.height / 2, visV: visV(r),
          op: parseFloat(getComputedStyle(c).opacity), on: c.classList.contains("hfeed265-on300"),
          hasVideo: !!v, videoPaused: v ? v.paused : null };
      }),
      endText: cards.length ? (cards[cards.length - 1].querySelector(".hfeed265-end-big") || {}).textContent || "" : "",
      endBtn: (() => { const b = cards.length ? cards[cards.length - 1].querySelector(".hfeed265-end-btn") : null; if (!b) return null; const r = b.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width }; })(),
    };
  });
  /* The settle condition on the vertical axis: the snap
     rest for card w is exactly w * step (step = card
     height + the 12px gap) and the dot agrees. */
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

  /* ----- E. phone: 390×844 — below 1024, nothing moved ----- */
  const ctxE = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageE = await ctxE.newPage();
  pageE.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await loadLb(pageE, false); /* →326: feed-only section — no card drive (see loadLb) */
  const gE = await pageE.evaluate(() => {
    const track = document.querySelector("#homeFeedTrack265");
    const cards = [...track.querySelectorAll(".hfeed265-card")];
    const cs = getComputedStyle(track);
    return { clip: cs.clipPath, flexDir: cs.flexDirection, snap: cs.scrollSnapType, ovX: cs.overflowX,
      trackClientW: track.clientWidth, scrollTop: track.scrollTop,
      cards: cards.map((c) => ({ w: c.getBoundingClientRect().width, op: parseFloat(getComputedStyle(c).opacity) })) };
  });
  assert(gE.flexDir === "row" && gE.snap.includes("x") && gE.ovX === "auto", "E (phone): the track is the horizontal feed again (flex \"" + gE.flexDir + "\", snap \"" + gE.snap + "\", overflow-x \"" + gE.ovX + "\")");
  assert(gE.clip === "none", "E (phone): the track has NO clip window below desktop (clip-path \"" + gE.clip + "\")");
  assert(gE.cards.length === 2 && gE.cards.every((c) => c.op === 1), "E (phone): every feed card is full opacity — no dim below desktop");
  /* →309 SUPERSESSION (Emil, 2026-12-04): below 1024 the
     hero carousel replaces the strip as the phone homepage's
     top section — the strip's stage stands down (its cards
     render inert underneath, measuring 0 wide) and the
     carousel serves instead. The card-span geometry and the
     strip drag check that stood here are retired with the
     surface; in their place, the replacement surface's own
     advance: the carousel's next arrow steps the phone hero
     one slide. The strip's scroll rules still ship (the
     style assertions above) and the carousel's full phone
     geometry is test-r309's ground. */
  const supE = await pageE.evaluate(() => {
    const disp = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : "missing"; };
    return { stage: disp(".hfeed265-stage266"), hero: disp("#homeHero309"), heroSlides: document.querySelectorAll("#hm309Hero .hd306-slide").length, heroFrame: !!document.querySelector("#hm309Hero .hm311-frame") };
  });
  assert(supE.stage === "none" && supE.hero !== "none" && supE.heroSlides === 0 && supE.heroFrame === true, "E (phone): →311 — the strip's stage stands down and the PERMANENT hero serves as the top section (stage \"" + supE.stage + "\", hero \"" + supE.hero + "\", frame " + supE.heroFrame + ")");
  /* →311 SUPERSESSION: the carousel advance that stood
     here (→309/→310) retired with the mobile carousel —
     the permanent hero has no next arrow; there is
     nothing to advance. Its geometry is test-r311's
     section C ground. */
  await ctxE.close();

  console.log(`\ntest-r301: ${ok} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
} catch (e) {
  console.log("test-r301 ERROR:", e && e.message ? e.message : e);
  if (serverLog) console.log("--- server log tail ---\n" + serverLog.slice(-1500));
  process.exitCode = 1;
} finally {
  try { if (browser) await browser.close(); } catch { /* already closed */ }
  try { server.kill(); } catch { /* already dead */ }
}

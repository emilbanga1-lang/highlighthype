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
  assert(home.includes('src="app.js?v=301"'), "A: app.js pin is v301");
  assert(home.includes('href="styles.css?v=301"'), "A: styles pin is v301");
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

  const loadLb = async (page) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && typeof LAST_MONTH !== "undefined" && LAST_MONTH.period === "2026-11" && !!document.querySelector('#homeLbRows230 [data-tile-id="75"]'), null, { timeout: 20000 });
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
  await pageC.locator("#homeFeed265").scrollIntoViewIfNeeded();
  await sleep(400);

  const g0 = await feedGeom(pageC);
  assert(g0.flexDir === "column" && g0.ovY === "auto" && g0.ovX === "hidden" && g0.snap.includes("y"), "C1 (1440): the track is a vertical snap column (flex \"" + g0.flexDir + "\", overflow " + g0.ovX + "/" + g0.ovY + ", snap \"" + g0.snap + "\")");
  assert(g0.clip === "none", "C1 (1440): the track wears NO clip window (clip-path \"" + g0.clip + "\")");
  assert(g0.trackH >= 0.84 * 900 && g0.trackH <= 0.92 * 900, "C1 (1440): the stage height is inside 84–92vh (" + g0.trackH + "px of 900)");
  assert(Math.abs(g0.trackH - 792) <= 6, "C1 (1440): the stage stands at min(88vh, 920px) = 792 (got " + g0.trackH + ")");
  assert(g0.cards.length === 2 && Math.abs(g0.cards[0].h - g0.trackH) <= 2 && g0.cards[0].visV >= g0.cards[0].h - 2, "C2 (1440): the active card fills the stage (card height " + Math.round(g0.cards[0].h) + " vs stage " + g0.trackH + ")");
  assert(Math.abs(g0.cards[0].w - g0.cards[0].h * 2 / 3) <= 6, "C2 (1440): the card's width is its height × 2/3 (" + Math.round(g0.cards[0].w) + " vs " + Math.round(g0.cards[0].h * 2 / 3) + ")");
  assert(Math.abs(g0.cards[0].cx - g0.trackCx) <= 4, "C2 (1440): the active card is centered on the column (card center " + Math.round(g0.cards[0].cx) + " vs track center " + Math.round(g0.trackCx) + ")");
  assert(g0.cards[1].visV === 0 && g0.cards[1].top >= g0.trackBottom - 1, "C2 (1440): exactly one card is inside the stage — the next card shows 0px inside it and stacks fully below (top " + Math.round(g0.cards[1].top) + " ≥ stage bottom " + Math.round(g0.trackBottom) + ")");
  assert(g0.dotOn === 0 && g0.cards[0].on && !g0.cards[1].on, "C3 (1440): the first card is the tracked active one (dot 0 on, the mirror on card 0)");
  assert(!g0.cards.some((c) => c.hasVideo) || (g0.cards[0].videoPaused === false && g0.cards.slice(1).every((c) => !c.hasVideo || c.videoPaused)), "C3 (1440): if a feed card carries a video, the active card's is the playing one");

  /* C4 — the wheel steps exactly one card, each way. */
  const stageCx = g0.cards[0].cx, stageCy = g0.cards[0].cy;
  await pageC.mouse.move(stageCx, stageCy);
  await pageC.mouse.wheel(0, 600);
  await waitFeedIdx(pageC, 1);
  await sleep(400);
  const g1 = await feedGeom(pageC);
  assert(g1.dotOn === 1 && g1.cards[1].on && !g1.cards[0].on, "C4 (1440): one wheel-down advanced exactly one card — the end card is active (dot 1)");
  assert(g1.cards[1].top >= g1.trackTop - 1 && g1.cards[1].bottom <= g1.trackBottom + 1 && g1.cards[1].visV >= g1.cards[1].h - 2, "C4 (1440): the end card sits fully inside the stage (" + Math.round(g1.cards[1].top) + "–" + Math.round(g1.cards[1].bottom) + " within " + Math.round(g1.trackTop) + "–" + Math.round(g1.trackBottom) + ")");
  assert(g1.endText.toLowerCase().includes("every play in the race"), "C4 (1440): the end card's headline is whole (\"" + g1.endText.trim() + "\")");
  assert(!!g1.endBtn && g1.endBtn.left >= g1.trackLeft - 1 && g1.endBtn.right <= g1.trackRight + 1 && g1.endBtn.top >= g1.trackTop - 1 && g1.endBtn.bottom <= g1.trackBottom + 1, "C4 (1440): the end card's leaderboard button is fully inside the stage (not chopped)");
  assert(g1.cards[0].visV === 0 && g1.cards[0].bottom <= g1.trackTop + 1, "C4 (1440): the first card now waits fully above the stage");
  assert(!g1.cards.some((c) => c.hasVideo) || (g1.cards[1].videoPaused === false && g1.cards[0].videoPaused !== false), "C4 (1440): if a feed card carries a video, the NEW active card's is the playing one");
  await pageC.mouse.wheel(0, -600);
  await waitFeedIdx(pageC, 0);
  await sleep(300);
  assert((await feedGeom(pageC)).dotOn === 0, "C4 (1440): one wheel-up stepped back exactly one card (dot 0)");

  /* C5 — the up/down arrow pair. */
  const arrows = await pageC.evaluate(() => {
    const stage = document.querySelector(".hfeed265-stage266").getBoundingClientRect();
    const prev = document.querySelector("#homeFeedPrev266").getBoundingClientRect();
    const next = document.querySelector("#homeFeedNext266").getBoundingClientRect();
    return { stageR: stage.right, stageCy: stage.top + stage.height / 2,
      prev: { w: prev.width, h: prev.height, cy: prev.top + prev.height / 2, right: prev.right },
      next: { w: next.width, h: next.height, cy: next.top + next.height / 2, right: next.right } };
  });
  assert(Math.abs(arrows.prev.w - 56) <= 2 && Math.abs(arrows.prev.h - 56) <= 2 && Math.abs(arrows.next.w - 56) <= 2 && Math.abs(arrows.next.h - 56) <= 2, "C5 (1440): the arrows are 56px circles (prev " + Math.round(arrows.prev.w) + "×" + Math.round(arrows.prev.h) + ", next " + Math.round(arrows.next.w) + "×" + Math.round(arrows.next.h) + ")");
  assert(arrows.stageR - arrows.next.right >= 8 && arrows.stageR - arrows.next.right <= 24, "C5 (1440): the pair hugs the stage's right edge (" + Math.round(arrows.stageR - arrows.next.right) + "px in from it)");
  assert(arrows.prev.cy < arrows.stageCy && arrows.next.cy > arrows.stageCy && Math.abs((arrows.prev.cy + arrows.next.cy) / 2 - arrows.stageCy) <= 6, "C5 (1440): the pair is vertically centered as a pair (centers " + Math.round(arrows.prev.cy) + " / " + Math.round(arrows.next.cy) + " around stage center " + Math.round(arrows.stageCy) + ")");
  await pageC.click("#homeFeedNext266");
  await waitFeedIdx(pageC, 1);
  assert((await feedGeom(pageC)).dotOn === 1, "C5 (1440): the DOWN arrow stepped one card (dot 1)");
  await pageC.click("#homeFeedPrev266");
  await waitFeedIdx(pageC, 0);
  assert((await feedGeom(pageC)).dotOn === 0, "C5 (1440): the UP arrow stepped back one card (dot 0)");

  /* C6 — the keyboard door. */
  await pageC.keyboard.press("ArrowDown");
  await waitFeedIdx(pageC, 1);
  assert((await feedGeom(pageC)).dotOn === 1, "C6 (1440): ArrowDown stepped one card (dot 1)");
  await pageC.keyboard.press("ArrowUp");
  await waitFeedIdx(pageC, 0);
  assert((await feedGeom(pageC)).dotOn === 0, "C6 (1440): ArrowUp stepped back one card (dot 0)");

  /* C7 — the R266 mouse drag on the vertical axis. */
  const box0 = await pageC.evaluate(() => {
    const r = document.querySelector("#homeFeedTrack265 .hfeed265-card").getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  });
  await pageC.mouse.move(box0.x + box0.width / 2, box0.y + box0.height / 2);
  await pageC.mouse.down();
  /* 500px up: past half the 804px step, so the mandatory
     snap settles on card 1 instead of falling back. */
  await pageC.mouse.move(box0.x + box0.width / 2, box0.y + box0.height / 2 - 500, { steps: 20 });
  await pageC.mouse.up();
  await waitFeedIdx(pageC, 1);
  await sleep(300);
  assert((await feedGeom(pageC)).dotOn === 1, "C7 (1440): a vertical mouse drag advanced the feed one card (dot 1)");

  /* C8 — the wheel never traps the page at the feed's ends. */
  const yBefore1 = await pageC.evaluate(() => window.scrollY);
  await pageC.mouse.wheel(0, 600);
  await sleep(700);
  const yAfter1 = await pageC.evaluate(() => window.scrollY);
  assert(yAfter1 > yBefore1 + 40, "C8 (1440): wheel-down on the LAST card scrolled the page on (" + Math.round(yBefore1) + " → " + Math.round(yAfter1) + ")");
  assert((await feedGeom(pageC)).dotOn === 1, "C8 (1440): the feed stayed on the last card while the page scrolled");
  await pageC.locator("#homeFeed265").scrollIntoViewIfNeeded();
  await sleep(300);
  await pageC.click("#homeFeedPrev266");
  await waitFeedIdx(pageC, 0);
  const gBack = await feedGeom(pageC);
  const yBefore2 = await pageC.evaluate(() => window.scrollY);
  assert(yBefore2 > 40, "C8 (1440): setup — the page stands scrolled above the feed (scrollY " + Math.round(yBefore2) + ")");
  await pageC.mouse.move(gBack.cards[0].cx, gBack.cards[0].cy);
  await pageC.mouse.wheel(0, -600);
  await sleep(700);
  const yAfter2 = await pageC.evaluate(() => window.scrollY);
  assert(yAfter2 < yBefore2 - 40, "C8 (1440): wheel-up on the FIRST card scrolled the page back up (" + Math.round(yBefore2) + " → " + Math.round(yAfter2) + ")");
  assert(await noOverflow(pageC), "C9 (1440): the homepage has no horizontal overflow");
  await ctxC.close();

  /* ----- D. desktop: 1920×1080 ----- */
  const ctxD = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const pageD = await ctxD.newPage();
  pageD.on("pageerror", (e) => console.log("  [pageerror:1920]", String(e).slice(0, 200)));
  await loadLb(pageD);
  await pageD.locator("#homeFeed265").scrollIntoViewIfNeeded();
  await sleep(400);
  const gD = await feedGeom(pageD);
  assert(gD.trackH >= 0.84 * 1080 && gD.trackH <= 0.92 * 1080 && Math.abs(gD.trackH - 920) <= 6, "D (1920): the stage stands at its 920px cap, inside 84–92vh (got " + gD.trackH + ")");
  assert(Math.abs(gD.cards[0].w - 600) <= 8 && Math.abs(gD.cards[0].h - 920) <= 6, "D (1920): the feed card fills the stage at its caps (got " + Math.round(gD.cards[0].w) + "×" + Math.round(gD.cards[0].h) + ", want 600×920)");
  assert(Math.abs(gD.cards[0].cx - gD.trackCx) <= 4, "D (1920): the active card is centered (center " + Math.round(gD.cards[0].cx) + " vs " + Math.round(gD.trackCx) + ")");
  assert(gD.cards[1].visV === 0 && gD.cards[1].top >= gD.trackBottom - 1, "D (1920): exactly one card is inside the stage — the next stacks fully below it");
  assert(await noOverflow(pageD), "D (1920): the homepage has no horizontal overflow");
  await ctxD.close();

  /* ----- E. phone: 390×844 — below 1024, nothing moved ----- */
  const ctxE = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageE = await ctxE.newPage();
  pageE.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await loadLb(pageE);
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
  assert(Math.abs(gE.cards[0].w - (gE.trackClientW - 40)) <= 6, "E (phone): the feed card spans the track's content box as shipped (card " + Math.round(gE.cards[0].w) + " vs track content " + (gE.trackClientW - 40) + ")");
  /* A horizontal mouse drag still advances the phone feed
     on scrollLeft — and scrollTop stays out of it. */
  const boxE = await pageE.evaluate(() => {
    const r = document.querySelector("#homeFeedTrack265 .hfeed265-card").getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  });
  await pageE.mouse.move(boxE.x + boxE.width / 2, boxE.y + boxE.height / 2);
  await pageE.mouse.down();
  await pageE.mouse.move(boxE.x + boxE.width / 2 - 220, boxE.y + boxE.height / 2, { steps: 12 });
  await pageE.mouse.up();
  await pageE.waitForFunction(() => {
    const track = document.getElementById("homeFeedTrack265");
    const card = track.querySelector(".hfeed265-card");
    const step = card.offsetWidth + 12;
    return Math.abs(track.scrollLeft - step) < 3 && track.scrollTop === 0
      && [...document.querySelectorAll("#homeFeedDots265 .hfeed265-dot")].findIndex((d) => d.classList.contains("on")) === 1;
  }, null, { timeout: 15000 });
  assert(true, "E (phone): a horizontal drag advanced the feed one card on scrollLeft (scrollTop stayed 0, dot 1 on)");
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

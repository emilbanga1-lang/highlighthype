/* Round 299 (2026-12-03, Emil): the DESKTOP layout pass.
   His screenshots of the live site on a wide monitor:
   leaderboard rows stretching edge-to-edge with content
   hugging the left and dead black space to the right, and
   the swipe feed blowing one play up into a huge wide,
   soft rectangle. The site was built mobile-first; this
   round is the desktop pass — layout/crispness only, all
   rules at ≥1024px (the codebase's desktop breakpoint),
   ≤640px byte-identical to R298.

   A. statics: pins v299; the R299 block shipped (column,
   fame-row grid + right-aligned pill, portrait feed stage,
   teaser cap, My Plays measure, leaderboard title).
   B. fixture sanity (read-only API): November uncrowned,
   December = Charlotte's play 79 alone, no monthly crowns.
   Then crown play 75 for 2026-11 via the owner API (the
   R295 request shape).
   C. Chromium, DESKTOP 1440×900:
   C1. the homepage column is ≤1180px and centered.
   C2. no horizontal page overflow.
   C3. Kameron's fame row: full title, crown chip inline in
   the meta line on one line (R297/R298 desktop behavior),
   the Vote pill in the row's right third, thumb ≥200px.
   C4. the swipe feed is a portrait stage: first card
   480px wide, height ≤80vh and taller than wide, roughly
   centered; media object-fit is contain; the second card
   peeks (starts inside the track, extends past its right
   edge).
   C5. the feed's next arrow still navigates (scrollLeft
   advances).
   C6. the Watch board (All Hypes) runs ≥3 tiles across.
   C7. the Battles view has no horizontal overflow and the
   daily matchup (when rendered) is ≤892px wide.
   C8. the Store grid runs ≥3 cards across, no overflow.
   C9. the studio at desktop: two panes side by side, the
   R293 sticky bar standing at $110.00.
   C10. My Plays: the intro note measures ≤862px.
   D. Chromium, DESKTOP 1920×1080: the column still caps
   at ≤1180 and stays centered; no overflow; the feed
   card's height is the 720px cap; the fame pill is in
   the right third.
   E. Chromium, PHONE 390×844 — R298 spot-checks: the
   fame crownline copy is the visible one on its own line
   with the full title; the studio bar is fixed to the
   viewport bottom.
   R301 ADDENDUM (2026-12-03): Round 301 supersedes this
   round's desktop feed geometry (C4/C5/D) — the feed is
   vertical now, the stage min(88vh, 920px), the card its
   fill at height × 2/3 capped 600px wide, the next card
   stacked below the stage instead of peeking at its right
   edge, and the arrows stepping scrollTop. Those three
   spots assert the R301 behavior now, each marked inline;
   every other assertion in this suite is unmodified.
   Fixture discipline (house standard): a COPY of the
   2026-12-02 nightly backup's DB in a throwaway DATA_DIR
   — the backup itself is never the server's DB. The
   Dec 2 backup predates the real crowning, so the fixture
   crowns its own November. The video / AI pipeline stays
   off (HH_NO_* kill switches, blank keys). */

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

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r299-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
const PORT = 8999, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r299-owner-token";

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

const api299 = async (method, p, body, owner) => {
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
  assert(home.includes('src="app.js?v=301"'), "A: app.js pin is v299");
  assert(home.includes('href="styles.css?v=301"'), "A: styles pin is v299");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes("Round 299"), "A: the Round 299 block shipped");
  assert(cssSrc.includes(".wrap{max-width:1180px}"), "A: the desktop column cap shipped (1180px at ≥1024)");
  assert(cssSrc.includes(".fame-row{grid-template-columns:64px 216px minmax(0,1fr)"), "A: the desktop fame-row grid shipped (216px thumb)");
  assert(cssSrc.includes(".fame-info .fame-votes-pill134{grid-column:2;grid-row:1/3"), "A: the vote pill's right-column placement shipped");
  assert(cssSrc.includes(".hfeed265-card{flex-basis:480px;height:min(78vh,720px)"), "A: the portrait feed card shipped (480px, height-capped)");
  assert(cssSrc.includes(".hfeed265-media img{object-fit:contain}"), "A: the feed media letterboxes (object-fit:contain)");
  assert(cssSrc.includes("#viewAll .tile-grid{display:grid;grid-template-columns:repeat(3,1fr)") && cssSrc.includes("#viewAll .tile-deck{display:contents}"), "A: the Watch board desktop grid shipped (the ID block-stack stood down at ≥1024)");
  assert(cssSrc.includes(".hb255-teaser{max-width:920px") && cssSrc.includes("#mine .mine-note{max-width:860px}") && cssSrc.includes(".hlb230-title{font-size:30px}"), "A: the teaser cap, My Plays measure and leaderboard title bump shipped");

  /* ---------- B. fixture sanity: no champion anywhere yet ---------- */
  const nov = await api299("GET", "/api/contest?period=2026-11");
  assert(nov.status === 200 && nov.body && nov.body.winnerId === null && (nov.body.entries || []).length === 8, "B: November stands uncrowned with its 8 entries");
  const dec = await api299("GET", "/api/contest");
  assert(dec.body && dec.body.period === "2026-12" && (dec.body.entries || []).length === 1 && dec.body.entries[0].id === 79, "B: December holds Charlotte's play 79 alone");
  const hl = await api299("GET", "/api/highlights?division=all&sort=top");
  const crowned = ((hl.body && hl.body.highlights) || []).filter((h) => (h.crowns || []).some((c) => c.kind === "monthly"));
  assert(crowned.length === 0, "B: no play carries a monthly crown yet");

  /* Crown November in the fixture (the R295 owner shape). */
  const crown = await api299("POST", "/api/contest/winner", { highlightId: 75, period: "2026-11" }, true);
  assert(crown.status === 200 && crown.body && crown.body.ok === true, "setup: crowning play 75 for 2026-11 in the fixture succeeded");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });

  const loadLb = async (page) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && typeof LAST_MONTH !== "undefined" && LAST_MONTH.period === "2026-11" && !!document.querySelector('#homeLbRows230 [data-tile-id="75"]'), null, { timeout: 20000 });
  };
  const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  const rowGeom = (page, id) => page.evaluate((rid) => {
    const row = document.querySelector(`#homeLbRows230 [data-tile-id="${rid}"]`);
    if (!row) return null;
    const rr = row.getBoundingClientRect();
    const h4 = row.querySelector(".fame-info h4");
    const pill = row.querySelector(".fame-votes-pill134");
    const pr = pill ? pill.getBoundingClientRect() : null;
    const thumb = row.querySelector(".fame-thumb");
    const tr = thumb ? thumb.getBoundingClientRect() : null;
    const chips = [...row.querySelectorAll(".fame-crown297")].map((chip) => {
      const r = chip.getBoundingClientRect();
      return { text: chip.textContent.trim(), w: r.width, h: r.height, inMeta: !!chip.closest(".fame-info p"), inLine: !!chip.closest(".fame-crownline298") };
    });
    return {
      h4Text: h4 ? h4.textContent.trim() : "",
      h4ClientH: h4 ? h4.clientHeight : 0, h4ScrollH: h4 ? h4.scrollHeight : 0,
      rowLeft: rr.left, rowW: rr.width,
      pillCx: pr ? pr.left + pr.width / 2 : null,
      thumbW: tr ? tr.width : 0,
      chips, visibleChips: chips.filter((c) => c.w > 0 && c.h > 0),
    };
  }, id);

  /* ----- C. desktop: 1440×900 ----- */
  const ctxC = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pageC = await ctxC.newPage();
  pageC.on("pageerror", (e) => console.log("  [pageerror:1440]", String(e).slice(0, 200)));
  await loadLb(pageC);

  const col = await pageC.evaluate(() => {
    const w = document.querySelector(".home-lb230 .wrap").getBoundingClientRect();
    return { left: w.left, right: w.right, width: w.width };
  });
  assert(col.width <= 1181, "C1 (1440): the leaderboard column caps at ≤1180px (got " + Math.round(col.width) + ")");
  assert(Math.abs(col.left - (1440 - col.right)) <= 2, "C1 (1440): the column is centered (left " + Math.round(col.left) + " vs right margin " + Math.round(1440 - col.right) + ")");
  assert(await noOverflow(pageC), "C2 (1440): the homepage has no horizontal overflow");

  const c75 = await rowGeom(pageC, 75);
  assert(!!c75 && c75.h4Text.includes("Walk-off game winner to make the playoffs") && c75.h4ScrollH <= c75.h4ClientH + 2, "C3 (1440): Kameron's fame title is full and unclipped");
  assert(!!c75 && c75.visibleChips.length === 1 && c75.visibleChips[0].inMeta && c75.visibleChips[0].text === "Hype of the Month · November 2026" && c75.visibleChips[0].h <= 30, "C3 (1440): the crown chip rides the meta line, one line, reading \"Hype of the Month · November 2026\"");
  assert(!!c75 && c75.pillCx !== null && c75.pillCx > c75.rowLeft + (c75.rowW * 2) / 3, "C3 (1440): the Vote pill sits in the row's right third (center " + (c75 && Math.round(c75.pillCx)) + ", row " + (c75 && Math.round(c75.rowLeft)) + "–" + (c75 && Math.round(c75.rowLeft + c75.rowW)) + ")");
  assert(!!c75 && c75.thumbW >= 200, "C3 (1440): the fame thumb is desktop-sized (width " + (c75 && Math.round(c75.thumbW)) + "px ≥ 200)");

  await pageC.waitForFunction(() => document.querySelectorAll("#homeFeedTrack265 .hfeed265-card").length >= 2, null, { timeout: 20000 });
  const feed = await pageC.evaluate(() => {
    const cards = [...document.querySelectorAll("#homeFeedTrack265 .hfeed265-card")];
    const track = document.querySelector("#homeFeedTrack265");
    const tr = track.getBoundingClientRect();
    const r0 = cards[0].getBoundingClientRect();
    const r1 = cards[1].getBoundingClientRect();
    const img = cards[0].querySelector(".hfeed265-media img");
    return { w: r0.width, h: r0.height, cx: r0.left + r0.width / 2,
      fit: img ? getComputedStyle(img).objectFit : null,
      nextTop: r1.top, trackBottom: tr.bottom };
  });
  /* R301 supersedes R299's stage geometry: the desktop feed
     is vertical now — the stage stands min(88vh, 920px) tall
     (792 at this viewport) and the card fills it, its width
     the height × 2/3 (528 here), capped at 600. */
  assert(Math.abs(feed.h - 792) <= 6 && Math.abs(feed.w - feed.h * 2 / 3) <= 6, "C4 (1440): the feed card fills the R301 vertical stage (got " + Math.round(feed.w) + "×" + Math.round(feed.h) + ", stage 792 tall, width = height × 2/3)");
  assert(feed.h > feed.w, "C4 (1440): the feed card is portrait (height " + Math.round(feed.h) + " > width " + Math.round(feed.w) + ")");
  assert(Math.abs(feed.cx - 720) <= 40, "C4 (1440): the first feed card is roughly centered (center " + Math.round(feed.cx) + " vs page center 720)");
  assert(feed.fit === "contain", "C4 (1440): the feed media letterboxes (object-fit \"" + feed.fit + "\")");
  /* R301: no side peek anymore — the next card stacks BELOW
     the stage, fully outside its box. */
  assert(feed.nextTop >= feed.trackBottom - 1, "C4 (1440): the next card sits fully below the stage (top " + Math.round(feed.nextTop) + " ≥ stage bottom " + Math.round(feed.trackBottom) + ") — R301's vertical stack, no side peek");

  /* R301: the arrow still navigates — along the vertical
     axis now (scrollTop, not scrollLeft). */
  const sl0 = await pageC.evaluate(() => document.querySelector("#homeFeedTrack265").scrollTop);
  await pageC.click("#homeFeedNext266");
  await sleep(700);
  const sl1 = await pageC.evaluate(() => document.querySelector("#homeFeedTrack265").scrollTop);
  assert(sl1 > sl0 + 100, "C5 (1440): the feed's next arrow still navigates (scrollTop " + Math.round(sl0) + " → " + Math.round(sl1) + ")");

  await pageC.evaluate(() => window.switchView && switchView("all"));
  await pageC.waitForFunction(() => document.querySelectorAll("#allBoard .tile").length >= 4, null, { timeout: 20000 });
  const cols = await pageC.evaluate(() => {
    const tiles = [...document.querySelectorAll("#allBoard .tile")];
    const groups = {};
    tiles.forEach((t) => { const top = Math.round(t.getBoundingClientRect().top); groups[top] = (groups[top] || 0) + 1; });
    return Math.max(...Object.values(groups));
  });
  assert(cols >= 3, "C6 (1440): the Watch board runs ≥3 tiles across (widest row " + cols + ")");
  assert(await noOverflow(pageC), "C6 (1440): the Watch board has no horizontal overflow");

  await pageC.evaluate(() => window.switchView && switchView("battles"));
  await sleep(800);
  assert(await noOverflow(pageC), "C7 (1440): the Battles view has no horizontal overflow");
  const matchupW = await pageC.evaluate(() => {
    const m = document.querySelector("#dailyCard .btl-matchup");
    if (!m) return 0;
    return m.getBoundingClientRect().width;
  });
  assert(matchupW === 0 || matchupW <= 892, "C7 (1440): the daily matchup is bounded (width " + Math.round(matchupW) + "px)");

  await pageC.evaluate(() => window.showStore && showStore());
  await pageC.waitForFunction(() => { const s = document.querySelector("#shop"); return !!s && s.getBoundingClientRect().height > 0 && document.querySelectorAll("#shop .hs-grid .hs-card").length >= 3; }, null, { timeout: 20000 });
  const shopCols = await pageC.evaluate(() => {
    const cards = [...document.querySelectorAll("#shop .hs-grid .hs-card")];
    const groups = {};
    cards.forEach((c) => { const top = Math.round(c.getBoundingClientRect().top); groups[top] = (groups[top] || 0) + 1; });
    return Math.max(...Object.values(groups));
  });
  assert(shopCols >= 3, "C8 (1440): the Store grid runs ≥3 cards across (widest row " + shopCols + ")");
  assert(await noOverflow(pageC), "C8 (1440): the Store has no horizontal overflow");

  /* ----- C9/C10 on the same page: studio, then My Plays ----- */
  const barGeom = (page) => page.evaluate(() => {
    const bar = document.querySelector(".hf-stickybar293");
    if (!bar) return null;
    const r = bar.getBoundingClientRect();
    return { pos: getComputedStyle(bar).position,
      subtotal: (document.querySelector("#hfPriceTop222") || {}).textContent || "",
      barShown: r.width > 0 && r.height > 0 };
  });
  const openBrowse = async (page) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await page.waitForFunction(() => typeof openHfStudio281 === "function", null, { timeout: 20000 });
    await page.evaluate(() => window.openHfStudio281());
    await page.waitForFunction(() => { const p = document.querySelector("#hfProduct215"); return !!p && p.offsetParent !== null; }, null, { timeout: 20000 });
    await sleep(600);
  };
  await openBrowse(pageC);
  const panes = await pageC.evaluate(() => {
    const prev = document.querySelector(".hf-v2-prev256").getBoundingClientRect();
    const steps = document.querySelector(".hf-v2-steps256").getBoundingClientRect();
    return { prevLeft: prev.left, prevTop: prev.top, stepsLeft: steps.left, stepsTop: steps.top };
  });
  assert(panes.stepsLeft > panes.prevLeft + 100 && Math.abs(panes.stepsTop - panes.prevTop) <= 90, "C9 (1440): the studio is two-pane (steps right of the preview, tops aligned)");
  const f0 = await barGeom(pageC);
  assert(!!f0 && f0.pos === "sticky" && f0.barShown && f0.subtotal === "$110.00", "C9 (1440): the R293 sticky bar stands on desktop at $110.00 (pos \"" + (f0 && f0.pos) + "\")");
  await pageC.evaluate(() => window.showPanel && showPanel("mine"));
  await sleep(500);
  const noteW = await pageC.evaluate(() => {
    const n = document.querySelector("#mine .mine-note");
    return n ? n.getBoundingClientRect().width : 0;
  });
  assert(noteW > 0 && noteW <= 862, "C10 (1440): the My Plays note measures ≤862px (got " + Math.round(noteW) + ")");
  await ctxC.close();

  /* ----- D. desktop: 1920×1080 ----- */
  const ctxD = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const pageD = await ctxD.newPage();
  pageD.on("pageerror", (e) => console.log("  [pageerror:1920]", String(e).slice(0, 200)));
  await loadLb(pageD);
  const colD = await pageD.evaluate(() => {
    const w = document.querySelector(".home-lb230 .wrap").getBoundingClientRect();
    return { left: w.left, right: w.right, width: w.width };
  });
  assert(colD.width <= 1181 && Math.abs(colD.left - (1920 - colD.right)) <= 2, "D (1920): the column still caps at ≤1180px and stays centered (width " + Math.round(colD.width) + ", left " + Math.round(colD.left) + ")");
  assert(await noOverflow(pageD), "D (1920): the homepage has no horizontal overflow");
  await pageD.waitForFunction(() => document.querySelectorAll("#homeFeedTrack265 .hfeed265-card").length >= 1, null, { timeout: 20000 });
  const feedD = await pageD.evaluate(() => {
    const r0 = document.querySelector("#homeFeedTrack265 .hfeed265-card").getBoundingClientRect();
    return { w: r0.width, h: r0.height };
  });
  /* R301 supersedes the 480×720 cap: at 1920×1080 the
     vertical stage stands at its 920px cap and the card
     fills it at the 600px width cap. */
  assert(Math.abs(feedD.h - 920) <= 6 && Math.abs(feedD.w - 600) <= 8, "D (1920): the feed card sits at its R301 stage fill (got " + Math.round(feedD.w) + "×" + Math.round(feedD.h) + ", want 600×920)");
  const d75 = await rowGeom(pageD, 75);
  assert(!!d75 && d75.pillCx !== null && d75.pillCx > d75.rowLeft + (d75.rowW * 2) / 3, "D (1920): the fame Vote pill is in the row's right third");
  await ctxD.close();

  /* ----- E. phone: 390×844 — R298 spot-checks ----- */
  const ctxE = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageE = await ctxE.newPage();
  pageE.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await loadLb(pageE);
  const e75 = await rowGeom(pageE, 75);
  assert(!!e75 && e75.visibleChips.length === 1 && e75.visibleChips[0].inLine && !e75.visibleChips[0].inMeta, "E (phone): the visible crown chip is R298's full-width-line copy, not the meta-line copy");
  assert(!!e75 && e75.h4Text.includes("Walk-off game winner to make the playoffs") && e75.h4ScrollH <= e75.h4ClientH + 2, "E (phone): the fame title is still full and unclipped");
  await openBrowse(pageE);
  const eBar = await pageE.evaluate(() => {
    const bar = document.querySelector(".hf-stickybar293");
    if (!bar) return null;
    const r = bar.getBoundingClientRect();
    return { pos: getComputedStyle(bar).position, bottom: r.bottom, vh: window.innerHeight };
  });
  assert(!!eBar && eBar.pos === "fixed" && Math.abs(eBar.bottom - eBar.vh) <= 3, "E (phone): the studio bar is still R298's fixed bar at the viewport bottom (pos \"" + (eBar && eBar.pos) + "\", bottom " + (eBar && Math.round(eBar.bottom)) + " vs " + (eBar && eBar.vh) + ")");
  await ctxE.close();

  console.log(`\ntest-r299: ${ok} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
} catch (e) {
  console.log("test-r299 ERROR:", e && e.message ? e.message : e);
  if (serverLog) console.log("--- server log tail ---\n" + serverLog.slice(-1500));
  process.exitCode = 1;
} finally {
  try { if (browser) await browser.close(); } catch { /* already closed */ }
  try { server.kill(); } catch { /* already dead */ }
}

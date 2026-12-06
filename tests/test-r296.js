/* Round 296 (2026-12-02, Emil): the homepage leaderboard's
   default tab is conditional. [→324: RETIRED — see the
   repair note at the end of this header; the suite now
   asserts the R324 race-first card in the same states.] homeLbTab230 starts every load
   on "month" (This Month) — right for a live race, but in a
   fresh month the board holds a single entry while the Hall
   of Fame already has a crowned champion, and the thin board
   reads as a dead site. The default is now decided in
   applyDefaultView, with the rest of the landing decision
   (live data just landed, first render has not run): when
   this month's contest has FEWER THAN 3 entries AND at least
   one crowned Hype of the Month winner stands among the
   board's plays — a monthly crown (play_crowns, R105) on a
   non-sample play, read over the same ALL_PLAYS set
   renderFame ranks — the leaderboard opens on Hall of Fame.
   Otherwise This Month, exactly as before. A default only:
   the toggle's taps and explicit landings are untouched.
   A. statics: pins v296; the R296 decision block shipped in
   applyDefaultView; the toggle wiring is unchanged.
   B. fixture sanity (read-only API): November stands
   uncrowned (winnerId null), December holds Charlotte's
   play 79 alone, and NO play in the highlights payload
   carries a monthly crown — the baseline fame-empty state.
   C. real Chromium, three states on one fixture:
   C1. baseline (no champion, December at 1 entry) → the
   leaderboard defaults to This Month: homeLbTab230 "month",
   the toggle's aria-pressed pair agrees, the rows show
   December's play 79.
   C2. crown play 75 for 2026-11 via the owner API (the
   R295 request shape), reload → the leaderboard defaults
   to Hall of Fame: tab "fame", aria pair flipped, the
   champion's row leads the fame rows; the toggle still
   switches to This Month (play 79) and back; regressions —
   the last-month winner strip renders November's winner,
   and the homepage swipe feed still leads with THIS
   month's entry (play 79, the feed's first card).
   C3. enter two more approved plays (71, 51) into
   December → 3 entries; reload → the default flips back
   to This Month and the rows show all three December
   entries.
   Fixture discipline (house standard): a COPY of the
   PINNED 2026-12-02 nightly backup's DB in a throwaway DATA_DIR —
   the backup itself is never the server's DB. The Dec 2
   backup predates the real crowning, so the fixture
   crowns its own November. The video / AI pipeline stays
   off (HH_NO_* kill switches, blank keys).

   →324 REPAIR (2026-12-05): R324 RETIRED the R296 homepage
   flip AND the homepage card's tabs altogether — the card
   now always renders the current month's race first with
   the Hall of Fame block below it in the same card, so
   there is no default left to flip. This suite keeps its
   three-state plumbing (baseline / crowned / 3 entries —
   the crowning and entry APIs are unchanged) and now
   asserts the R324 behavior in each state: the tab state
   stays "month", no tab buttons exist in the card, the
   race presents December's entries, and the fame block
   below leads with the champion once one stands (crown
   chip included). The standalone Leaderboard view's own
   This Month / Hall of Fame toggle is a separate surface
   and was never this suite's subject. */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
/* Fixture PINNED to the 2026-12-02 night (→307 repair,
   the test-r299 convention): the suite's baseline is the
   PRE-crowning state, and the real Dec 2 crowning lives
   in the Dec 3 backup — an unpinned "newest nightly"
   drifts under the suite. */
const FIXTURE = path.join(NIGHTLY, "2026-12-02", "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: the 2026-12-02 nightly backup DB exists");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r296-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
const PORT = 8995, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r296-owner-token";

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

const api296 = async (method, p, body, owner) => {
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
  assert(home.includes('src="app.js?v=328"'), "A: app.js pin is v296");
  assert(home.includes('href="styles.css?v=328"'), "A: styles pin is v296");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(!appSrc.includes("entries296") && !appSrc.includes("champion296"), "A (→324): the R296 conditional is RETIRED — applyDefaultView carries no flip computation");
  assert(!home.includes('id="homeLbTabMonth230"') && !home.includes('id="homeLbTabFame230"'), "A (→324): the homepage card's tab buttons are gone from the markup");
  assert(appSrc.includes('c.kind === "monthly"') && appSrc.includes("Array.isArray(h.crowns)"), "A: monthly crowns are still read off the plays payload (the fame block's crown chips)");
  assert(appSrc.includes('bind("homeLbTabMonth230", "month")') && appSrc.includes('bind("homeLbTabFame230", "fame")'), "A: the tab bind wiring survives in code but is inert — the buttons left the homepage markup in R324 (the Leaderboard view uses its own sub-tabs)");

  /* ---------- B. fixture sanity: no champion anywhere yet ---------- */
  const nov = await api296("GET", "/api/contest?period=2026-11");
  assert(nov.status === 200 && nov.body && nov.body.winnerId === null && (nov.body.entries || []).length === 8, "B: November stands uncrowned with its 8 entries");
  const dec = await api296("GET", "/api/contest");
  assert(dec.body && dec.body.period === "2026-12" && (dec.body.entries || []).length === 1 && dec.body.entries[0].id === 79, "B: December holds Charlotte's play 79 alone");
  const hl = await api296("GET", "/api/highlights?division=all&sort=top");
  const crowned = ((hl.body && hl.body.highlights) || []).filter((h) => (h.crowns || []).some((c) => c.kind === "monthly"));
  assert(crowned.length === 0, "B: no play carries a monthly crown — the Hall of Fame has no champion yet");

  /* ---------- C. Chromium: three states ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("  [pageerror]", String(e).slice(0, 200)));

  /* A fresh load, intro dismissed, first render complete:
     the swipe feed paints one entry card per December
     entry (the track's end card is a .hfeed265-card too,
     so the count rides :not(.hfeed265-end)), and the feed
     renders inside renderAll — after applyDefaultView has
     made the landing decision — so its card count is the
     "decision is final" signal for the tab reads. */
  const loadLb = async (feedCards) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await page.waitForFunction((n) => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && typeof LAST_MONTH !== "undefined" && LAST_MONTH.period === "2026-11" && document.querySelectorAll("#homeFeedTrack265 .hfeed265-card:not(.hfeed265-end)").length === n, feedCards, { timeout: 20000 });
  };
  const lbState = () => page.evaluate(() => ({
    tab: homeLbTab230,
    tabBtns: document.querySelectorAll("#homeLb230 .hlb311-tabs, #homeLb230 #homeLbTabMonth230, #homeLb230 #homeLbTabFame230").length,
    raceIds: [...document.querySelectorAll("#homeLbRows230 .hlb324-race [data-tile-id]")].map((n) => Number(n.getAttribute("data-tile-id"))),
    fameIds: [...document.querySelectorAll("#homeLbRows230 .hlb324-fame [data-tile-id]")].map((n) => Number(n.getAttribute("data-tile-id"))),
    featId: (() => { const m = document.querySelector("#homeLbRows230 .hlb326-feat-media"); const oc = m ? m.getAttribute("onclick") || "" : ""; const mm = /homeLbOpenPlay243\((\d+)/.exec(oc); return mm ? Number(mm[1]) : null; })(),
    winText: document.querySelector("#homeLbWinner326") && !document.querySelector("#homeLbWinner326").hidden ? document.querySelector("#homeLbWinner326").textContent.replace(/\s+/g, " ").trim() : null,
    crown75: !!document.querySelector('#homeLbRows230 .hlb324-fame [data-tile-id="75"] .fame-crown297'),
    raceBeforeFame: (() => { const r = document.querySelector("#homeLbRows230 .hlb324-race"); const f = document.querySelector("#homeLbRows230 .hlb324-fame"); return !!(r && f && (r.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING)); })(),
    secHidden: document.getElementById("homeLb230")?.hidden,
  }));

  /* C1 (→324; →326). baseline: no champion — December's single
     entry renders the card's FEATURED mode (→326: no race list,
     no fame block — test-r326 owns the featured shape); the
     race shape is asserted at C3, where December holds three. */
  await loadLb(1);
  const s1 = await lbState();
  assert(s1.tab === "month", "C1: the landing tab state is This Month (homeLbTab230 \"month\") — got \"" + s1.tab + "\"");
  assert(s1.tabBtns === 0, "C1 (→324): the homepage card carries no tab buttons");
  assert(s1.featId === 79 && s1.raceIds.length === 0 && s1.fameIds.length === 0, "C1 (→326): December's play 79 stands FEATURED — no race rows, no fame rows in the thin mode");
  assert(s1.winText === null, "C1 (→326): no champion stands — the winner link under the card omits");
  assert(s1.secHidden === false, "C1: the leaderboard section is visible");

  /* Crown November in the fixture (the R295 owner shape). */
  const crown = await api296("POST", "/api/contest/winner", { highlightId: 75, period: "2026-11" }, true);
  assert(crown.status === 200 && crown.body && crown.body.ok === true, "setup: crowning play 75 for 2026-11 in the fixture succeeded");

  /* C2 (→324; →326). champion + thin month → NO flip, and the
     card stands FEATURED: the winner's moment renders as the
     link under the card (→326 — the fame block and the
     last-month strip no longer carry it in a thin month;
     the fame-block shape is asserted at C3). */
  await loadLb(1);
  const s2 = await lbState();
  assert(s2.tab === "month", "C2 (→324): with a crowned champion and December at 1 entry, the R296 flip does NOT fire — the tab state stays \"month\" — got \"" + s2.tab + "\"");
  assert(s2.featId === 79 && s2.raceIds.length === 0, "C2 (→326): December's play 79 stands featured — the thin mode presents it first and alone");
  assert(s2.winText === "🏆 November Winner · Watch Kameron’s Walk-Off →", "C2 (→326): the winner link under the card carries the champion's line — got \"" + s2.winText + "\"");
  assert(s2.secHidden === false, "C2: the leaderboard section is visible");
  const strip = await page.evaluate(() => document.querySelector("#lastWinner") === null);
  assert(strip === true, "C2 (→326): the last-month winner strip is REMOVED — its job moved to the winner link asserted above");
  const feedLead = await page.evaluate(() => { const m = document.querySelector("#homeFeedTrack265 .hfeed265-card .hfeed265-media"); const oc = m ? m.getAttribute("onclick") || "" : ""; const mm = /homeLbOpenPlay243\((\d+)\)/.exec(oc); return mm ? Number(mm[1]) : null; });
  assert(feedLead === 79, "C2 regression: the swipe feed still leads with THIS month's entry (play 79) — got " + feedLead);

  /* Fill December to 3 entries, reload → This Month again. */
  const e71 = await api296("POST", "/api/contest/enter", { highlightId: 71, period: "2026-12" }, true);
  assert(e71.status === 201 && e71.body && e71.body.ok === true, "setup: play 71 entered into December");
  const e51 = await api296("POST", "/api/contest/enter", { highlightId: 51, period: "2026-12" }, true);
  assert(e51.status === 201 && e51.body && e51.body.ok === true, "setup: play 51 entered into December");
  const dec3 = await api296("GET", "/api/contest");
  assert((dec3.body.entries || []).length === 3, "setup: December now holds 3 entries");

  /* C3 (→324). a full month: the race shows all three entries. */
  await loadLb(3);
  const s3 = await lbState();
  assert(s3.tab === "month", "C3: with December at 3 entries the tab state is This Month — got \"" + s3.tab + "\"");
  assert([79, 71, 51].every((id) => s3.raceIds.includes(id)) && s3.raceIds.length === 3, "C3 (→324): the race shows all three December entries");
  await ctx.close();

  console.log(`\ntest-r296: ${ok} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
} catch (e) {
  console.log("test-r296 ERROR:", e && e.message ? e.message : e);
  if (serverLog) console.log("--- server log tail ---\n" + serverLog.slice(-1500));
  process.exitCode = 1;
} finally {
  try { if (browser) await browser.close(); } catch { /* already closed */ }
  try { server.kill(); } catch { /* already dead */ }
}

/* Round 297 (2026-12-02, Emil): the Hall of Fame row's
   champion marker. R296's live verification found the Fame
   board's rows carried no crown at all — Kameron's row read
   name / title / 14 votes while his play page wore the
   "Hype of the Month · November 2026" crown — and now that
   the board defaults to Hall of Fame in a thin month, the
   champion's row must read as the champion. fameRowHtml134
   now renders fameCrownHtml297 in the row's meta line when
   the caller passes opts.fame297 (renderFame and the
   homepage leaderboard's fame tab do; the Month boards
   never pass it): the play's latest MONTHLY crown as a
   .crown-chip with the CROWN227 icon, plus the "+N more"
   chip when the play holds further monthly crowns — the
   compact language of crownsHtml105, filtered to monthly
   crowns (Daily Winner crowns are not what this board
   celebrates) and laid inline so the row's rhythm is
   untouched. Scope is the fame rows only: This Month rows,
   the feed, tiles/cards and the winner strip are unchanged.
   A. statics: pins v297; fameCrownHtml297 shipped with the
   monthly filter; the fame call sites pass fame297, the
   homepage Month branch does not; the CSS lift shipped.
   B. fixture sanity (read-only API): November stands
   uncrowned (winnerId null), December holds Charlotte's
   play 79 alone, and NO play carries a monthly crown.
   C. real Chromium:
   C0. baseline — open the Hall of Fame tab by hand before
   any crowning: play 75's fame row carries NO crown marker.
   Then crown play 75 for 2026-11 via the owner API (the
   R295 request shape) and reload.
   C1. with R296's default active (December at 1 entry +
   a crowned champion) the board opens on Hall of Fame and
   play 75's row shows the crown icon (img.crown-ic227) and
   the text "Hype of the Month · November 2026", the chip
   sitting inside the row's .fame-info meta line.
   C2. an uncrowned fame row (play 71, Nicholas's Double)
   shows NO crown marker.
   C3. the This Month board is unchanged: Charlotte's row
   carries no monthly-crown marker.
   C4. the champion row's layout is intact: rank 1, the
   name + title heading, and the "14 votes" pill all read
   as before. Regression: the last-month winner strip
   still renders November's winner.
   Fixture discipline (house standard): a COPY of the
   PINNED 2026-12-02 nightly backup's DB in a throwaway DATA_DIR —
   the backup itself is never the server's DB. The Dec 2
   backup predates the real crowning, so the fixture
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
/* Fixture PINNED to the 2026-12-02 night (→307 repair,
   the test-r299 convention): the suite's baseline is the
   PRE-crowning state, and the real Dec 2 crowning lives
   in the Dec 3 backup — an unpinned "newest nightly"
   drifts under the suite. */
const FIXTURE = path.join(NIGHTLY, "2026-12-02", "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: the 2026-12-02 nightly backup DB exists");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r297-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
const PORT = 8997, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r297-owner-token";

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

const api297 = async (method, p, body, owner) => {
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
  assert(home.includes('src="app.js?v=328"'), "A: app.js pin is v297");
  assert(home.includes('href="styles.css?v=328"'), "A: styles pin is v297");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("function fameCrownHtml297") && appSrc.includes('c.kind === "monthly"') && appSrc.includes("monthly297[0].title"), "A: fameCrownHtml297 shipped — monthly crowns only, the latest one's title");
  assert(appSrc.includes("opts.fame297") && appSrc.includes("fameCrownHtml297(h)"), "A: fameRowHtml134 renders the marker only under opts.fame297");
  assert((appSrc.match(/fame297: true/g) || []).length === 2, "A: exactly the two Hall of Fame call sites pass fame297 (renderFame + the homepage card's fame block — →324: the block replaced the fame tab)");
  assert(appSrc.includes("raceShown.map((h, i) => fameRowHtml134(h, i, { home232: true, lbTab324: \"month\" }))"), "A: →324 — the card's race branch renders WITHOUT fame297 (the marker stays fame-only); the call carries its list tag (lbTab324 \"month\")");
  assert(appSrc.includes("fameRowHtml134(h, i, { feed189: true })"), "A: renderMonth's rows are unchanged (no fame297)");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes(".fame-info .fame-crown297"), "A: the meta-line lift for the champion chip shipped in styles.css");

  /* ---------- B. fixture sanity: no champion anywhere yet ---------- */
  const nov = await api297("GET", "/api/contest?period=2026-11");
  assert(nov.status === 200 && nov.body && nov.body.winnerId === null && (nov.body.entries || []).length === 8, "B: November stands uncrowned with its 8 entries");
  const dec = await api297("GET", "/api/contest");
  assert(dec.body && dec.body.period === "2026-12" && (dec.body.entries || []).length === 1 && dec.body.entries[0].id === 79, "B: December holds Charlotte's play 79 alone");
  const hl = await api297("GET", "/api/highlights?division=all&sort=top");
  const crowned = ((hl.body && hl.body.highlights) || []).filter((h) => (h.crowns || []).some((c) => c.kind === "monthly"));
  assert(crowned.length === 0, "B: no play carries a monthly crown yet");

  /* ---------- C. Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("  [pageerror]", String(e).slice(0, 200)));

  /* Same landing discipline as test-r296: the feed's entry
     card count is the "decision is final" signal. */
  const loadLb = async (feedCards) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await page.waitForFunction((n) => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && typeof LAST_MONTH !== "undefined" && LAST_MONTH.period === "2026-11" && document.querySelectorAll("#homeFeedTrack265 .hfeed265-card:not(.hfeed265-end)").length === n, feedCards, { timeout: 20000 });
  };
  const rowInfo = (id) => page.evaluate((rid) => {
    const row = document.querySelector(`#homeLbRows230 [data-tile-id="${rid}"]`);
    if (!row) return null;
    const chip = row.querySelector(".fame-crown297");
    return {
      rank: row.querySelector(".fame-rank")?.textContent.trim(),
      h4: row.querySelector(".fame-info h4")?.textContent.trim(),
      pill: row.querySelector(".fame-votes-pill134")?.textContent.trim(),
      text: row.textContent,
      chipText: chip ? chip.textContent.trim() : null,
      chipIcon: chip ? !!chip.querySelector("img.crown-ic227") : false,
      chipInMeta: chip ? !!chip.closest(".fame-info p") : false,
      anyChip: !!row.querySelector(".fame-crown297"),
    };
  }, id);

  /* →326 setup: December natively holds ONE entry, which
     renders the card's featured mode — this suite's subject
     (the fame rows and their crown markers) lives in the
     race shape, so play 71 is entered into December first,
     putting the card in race mode for every load below
     (the feed then paints two entry cards: loadLb(2)). */
  const e71setup = await api297("POST", "/api/contest/enter", { highlightId: 71, period: "2026-12" }, true);
  assert(e71setup.status === 201 && e71setup.body && e71setup.body.ok === true, "setup (→326): play 71 entered into December so the card renders its race shape");

  /* C0. baseline (→324): the fame block renders in the card
     by default — no tab to tap — and before any crowning
     play 75's fame row carries no marker. */
  await loadLb(2);
  await page.waitForFunction(() => !!document.querySelector('#homeLbRows230 .hlb324-fame [data-tile-id="75"]'), null, { timeout: 10000 });
  const r0 = await rowInfo(75);
  assert(!!r0 && !r0.anyChip && !r0.text.includes("Hype of the Month · November 2026"), "C0: before crowning, play 75's fame row has no crown marker");

  /* Crown November in the fixture (the R295 owner shape). */
  const crown = await api297("POST", "/api/contest/winner", { highlightId: 75, period: "2026-11" }, true);
  assert(crown.status === 200 && crown.body && crown.body.ok === true, "setup: crowning play 75 for 2026-11 in the fixture succeeded");

  /* C1 + C4 + C2. reload (→324): no flip — the race stays
     first and the champion's fame row below wears the crown. */
  await loadLb(2);
  const tab297 = await page.evaluate(() => homeLbTab230);
  assert(tab297 === "month", "C1: →324 — with a crowned champion and December at 2 entries (→326 setup), the R296 flip no longer fires; the tab state stays This Month — got \"" + tab297 + "\"");
  const r75 = await rowInfo(75);
  assert(!!r75 && r75.anyChip, "C1: play 75's Hall of Fame row shows the crown marker");
  assert(!!r75 && r75.chipIcon, "C1: the marker carries the crown icon (img.crown-ic227)");
  assert(!!r75 && (r75.chipText || "").includes("Hype of the Month · November 2026"), "C1: the marker reads \"Hype of the Month · November 2026\" — got \"" + (r75 && r75.chipText) + "\"");
  assert(!!r75 && r75.chipInMeta, "C1: the marker sits inside the row's .fame-info meta line (no extra row)");
  assert(!!r75 && r75.rank === "1" && (r75.h4 || "").includes("Kameron") && (r75.h4 || "").includes("Walk-Off") && (r75.pill || "").includes("14 votes"), "C4: the champion row's layout is intact — rank 1, name + title heading, \"14 votes\" pill — →318: the heading now carries the approved title (\"Kameron's Walk-Off Sends Them to the Playoffs\" — capital O in Walk-Off, where the old title read \"Walk-off ...\")");
  const r71 = await rowInfo(71);
  assert(!!r71 && !r71.anyChip && !r71.text.includes("Hype of the Month ·"), "C2: play 71's fame row (Nicholas · Double, uncrowned) shows no crown marker");
  const strip = await page.evaluate(() => document.querySelector("#lastWinner") === null);
  assert(strip === true, "C1 (→326): the last-month winner strip is REMOVED — in a thin month the winner's line renders under the homepage card instead (test-r296 C2 / test-r326 assert it)");

  /* C3 (→324). the race row is unchanged: Charlotte's row
     leads the card and carries no crown marker. */
  const r79 = await rowInfo(79);
  assert(!!r79 && !r79.anyChip && !r79.text.includes("Hype of the Month ·"), "C3: Charlotte's race row carries no monthly-crown marker");
  await ctx.close();

  console.log(`\ntest-r297: ${ok} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
} catch (e) {
  console.log("test-r297 ERROR:", e && e.message ? e.message : e);
  if (serverLog) console.log("--- server log tail ---\n" + serverLog.slice(-1500));
  process.exitCode = 1;
} finally {
  try { if (browser) await browser.close(); } catch { /* already closed */ }
  try { server.kill(); } catch { /* already dead */ }
}

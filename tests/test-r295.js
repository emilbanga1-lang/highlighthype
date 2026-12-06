/* Round 295 (2026-12-02): crowning LAST month's winner from
   the site works again. The bug: window.markWinner POSTed
   {highlightId} with NO period, and POST /api/contest/winner
   defaults a missing period to currentPeriod() — the CURRENT
   month. Once November rolled into December, play 75 (entered
   in 2026-11, the verified November winner with 14 votes) was
   not entered in the current month, so the owner's Mark winner
   click bounced with "That play is not entered in this
   month's contest" and November could never be crowned. The
   endpoint already accepted an explicit body.period — the
   client just never sent it.
   The fix (client-side only; server.js untouched):
   (1) markWinner(id, period) sends the period explicitly;
   both call sites pass the period of the contest whose entry
   the button belongs to — cardHtml via opts.period, the
   watch view via renderPlayDetail's markPeriod295.
   (2) renderPlayDetail resolves a LAST_MONTH entry too: while
   LAST_MONTH.winnerId is null, a play entered last month
   shows the owner Mark winner button in its play detail,
   carrying LAST_MONTH.period. Before this round no button
   rendered anywhere for a previous-month entry. The watch
   view's `entry` stays current-month only (vote label and
   enter state are this month's, untouched), and the button
   stays owner-only via the same ownerToken() gate.
   (3) After crowning, loadData() refetches LAST_MONTH with
   winnerId set, so the winner strip and Hall of Fame pick
   the crowned winner up with no further change.
   A. statics: pins v295; the new signature + both call
   sites + the LAST_MONTH wiring shipped; the old no-period
   onclick is gone.
   B. fixture sanity (read-only API): November stands
   uncrowned — 8 entries, play 75 on top with 14 votes,
   winnerId null; December holds Charlotte's play 79 alone.
   C. real Chromium: an anonymous visitor sees NO Mark
   winner button on play 75; the owner sees it on play 75
   AND play 71 carrying '2026-11', and on December's play 79
   carrying '2026-12'; a REAL click on play 75's button
   crowns November end-to-end — LAST_MONTH.winnerId becomes
   75, the winner strip shows November's winner, the button
   leaves the re-rendered detail, and December is untouched
   in-page.
   D. API aftermath on the same fixture: the OLD request
   shape (no period) for play 75 still correctly FAILS
   against December (the bug, proven); the NEW shape returns
   ok with an empty warning (guardian email on file) and the
   November payload shows winnerId 75, play 75 isWinner with
   its monthly crown; December's contest is untouched
   (winnerId null, play 79 intact); the Round 182 rules hold
   — play 75 is retired in December AND in 2027-01, and
   Kameron's other play (78) sits out December but is
   eligible again in 2027-01.
   Fixture discipline (house standard): a COPY of the
   newest nightly backup's DB in a throwaway DATA_DIR —
   the backup itself is never the server's DB. The video /
   AI pipeline stays off (HH_NO_* kill switches, blank
   keys). Nothing here crowns anything outside the fixture. */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
const night = fs.readdirSync(NIGHTLY).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().pop();
const FIXTURE = path.join(NIGHTLY, night, "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: nightly backup DB exists (" + night + ")");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r295-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
const PORT = 8999, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r295-owner-token";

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

const api295 = async (method, p, body, owner) => {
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
  assert(home.includes('src="app.js?v=328"'), "A: app.js pin is v295");
  assert(home.includes('href="styles.css?v=328"'), "A: styles pin is v295");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("window.markWinner = async (id, period)"), "A: markWinner takes (id, period)");
  assert(appSrc.includes("period ? { highlightId: id, period } : { highlightId: id }"), "A: markWinner sends the period explicitly when one is given");
  assert(appSrc.includes("markWinner(${h.id}, '${opts.period || \"\"}')"), "A: the cardHtml call site passes opts.period");
  assert(appSrc.includes("(entry || markPeriod)") && appSrc.includes("markWinner(${h.id}, '${markPeriod || \"\"}')"), "A: the watch-view call site passes its markPeriod");
  assert(appSrc.includes("lmEntry295") && appSrc.includes("!LAST_MONTH.winnerId") && appSrc.includes("watchHtml107(entry || play, entry, markPeriod295)"), "A: renderPlayDetail resolves an uncrowned LAST_MONTH entry into the button's period");
  assert(!appSrc.includes('onclick="markWinner(${h.id})"'), "A: the old no-period Mark winner onclick is gone");

  /* ---------- B. fixture sanity: November uncrowned, December live ---------- */
  const nov = await api295("GET", "/api/contest?period=2026-11");
  assert(nov.status === 200 && nov.body && nov.body.period === "2026-11", "B: the November contest payload loads");
  assert(nov.body.winnerId === null, "B: November has NO winner yet (winnerId null)");
  assert((nov.body.entries || []).length === 8, "B: November holds its 8 entries");
  const e75 = (nov.body.entries || []).find((e) => e.id === 75);
  assert(!!e75 && e75.voteCount === 14, "B: play 75 is a November entry with its verified 14 votes");
  const title75 = e75 ? e75.title : "";
  const dec = await api295("GET", "/api/contest");
  assert(dec.body && dec.body.period === "2026-12" && dec.body.winnerId === null, "B: December is the live contest, uncrowned");
  assert((dec.body.entries || []).length === 1 && dec.body.entries[0].id === 79, "B: December holds Charlotte's play 79 alone");

  /* ---------- C. Chromium: the button, then the click ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });

  const waitData = async (page) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await page.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((p) => p.id === 75) && typeof LAST_MONTH !== "undefined" && LAST_MONTH.period === "2026-11" && typeof openPlayDetail === "function", null, { timeout: 20000 });
  };
  const winnerBtn = (page) => page.locator("#playDetailBody button", { hasText: "Mark winner (owner)" });
  const openAndReadBtn = async (page, id) => {
    await page.evaluate((pid) => window.openPlayDetail(pid), id);
    await page.waitForFunction((pid) => { const b = document.querySelector("#playDetailBody"); return !!b && !!b.querySelector(`[data-play-id="${pid}"]`); }, id, { timeout: 15000 });
    const btn = winnerBtn(page);
    return (await btn.count()) ? await btn.first().getAttribute("onclick") : null;
  };

  /* C1. anonymous: no owner button anywhere near play 75. */
  const anonCtx = await browser.newContext();
  const anon = await anonCtx.newPage();
  anon.on("pageerror", (e) => console.log("  [pageerror anon]", String(e).slice(0, 200)));
  await waitData(anon);
  assert(await openAndReadBtn(anon, 75) === null, "C1: an anonymous visitor sees NO Mark winner button on the November leader");
  await anonCtx.close();

  /* C2. owner: the button carries each contest's own period. */
  const ownCtx = await browser.newContext();
  await ownCtx.addInitScript((tok) => { try { localStorage.setItem("hh_owner_token", tok); } catch { /* ignore */ } }, OWNER);
  const page = await ownCtx.newPage();
  page.on("pageerror", (e) => console.log("  [pageerror]", String(e).slice(0, 200)));
  const dialogs = [];
  page.on("dialog", async (d) => { dialogs.push(d.message()); await d.accept(); });
  await waitData(page);
  assert(await openAndReadBtn(page, 75) === "markWinner(75, '2026-11')", "C2: play 75's owner button crowns period 2026-11");
  assert(await openAndReadBtn(page, 71) === "markWinner(71, '2026-11')", "C2: play 71 (another November entry) carries 2026-11 too — the period follows the entry, not the play");
  assert(await openAndReadBtn(page, 79) === "markWinner(79, '2026-12')", "C2: play 79 (December's live entry) still carries the current period 2026-12");

  /* C3. the real click crowns November, end to end. */
  await page.evaluate(() => window.openPlayDetail(75));
  await page.waitForFunction(() => { const b = document.querySelector("#playDetailBody"); return !!b && [...b.querySelectorAll("button")].some((x) => x.textContent.includes("Mark winner (owner)")); }, null, { timeout: 15000 });
  await winnerBtn(page).first().click();
  await page.waitForFunction(() => typeof LAST_MONTH !== "undefined" && LAST_MONTH.winnerId === 75, null, { timeout: 20000 });
  assert(true, "C3: clicking play 75's Mark winner button crowned November (LAST_MONTH.winnerId === 75)");
  assert(!dialogs.some((m) => /not entered/i.test(m)), "C3: no 'not entered in this month's contest' bounce on the click");
  const strip = await page.evaluate(() => ({ gone: document.querySelector("#lastWinner") === null, winHidden: document.querySelector("#homeLbWinner326").hidden, winText: document.querySelector("#homeLbWinner326").textContent.replace(/\s+/g, " ").trim() }));
  assert(strip.gone && !strip.winHidden && strip.winText === "🏆 November Winner · Watch Kameron’s Walk-Off →", "C3: →326: the winner strip is retired — with November crowned, the winner's line renders as the link under the homepage card (\"" + strip.winText + "\")");
  const after = await page.evaluate(() => ({ lmWinner: LAST_MONTH.winnerId, lm75Winner: (LAST_MONTH.entries || []).some((e) => e.id === 75 && e.isWinner), decWinner: CONTEST.winnerId, decIds: (CONTEST.entries || []).map((e) => e.id) }));
  assert(after.lmWinner === 75 && after.lm75Winner, "C3: the reloaded November payload marks play 75 as the winner");
  assert(after.decWinner === null && after.decIds.length === 1 && after.decIds[0] === 79, "C3: December is untouched in-page (no winner, play 79 intact)");
  assert(await openAndReadBtn(page, 75) === null, "C3: with November crowned, the Mark winner button leaves play 75's detail");
  await ownCtx.close();

  /* ---------- D. API aftermath on the crowned fixture ---------- */
  const oldShape = await api295("POST", "/api/contest/winner", { highlightId: 75 }, true);
  assert(oldShape.status === 400 && oldShape.body && oldShape.body.message === "That play is not entered in this month's contest.", "D: the OLD shape (no period) still fails against December — that failure was the bug");
  const newShape = await api295("POST", "/api/contest/winner", { highlightId: 75, period: "2026-11" }, true);
  assert(newShape.status === 200 && newShape.body && newShape.body.ok === true && newShape.body.period === "2026-11" && newShape.body.highlightId === 75, "D: the NEW shape (explicit 2026-11) returns ok for play 75");
  assert(newShape.body.warning === "", "D: the winner warning is empty — Kameron's guardian email is on file");
  const nov2 = await api295("GET", "/api/contest?period=2026-11");
  const e75b = (nov2.body.entries || []).find((e) => e.id === 75);
  assert(nov2.body.winnerId === 75, "D: the contest_winners row stands for 2026-11 (payload winnerId 75)");
  assert(!!e75b && e75b.isWinner === true, "D: play 75 reads isWinner in the November payload");
  assert(!!e75b && (e75b.crowns || []).some((c) => c.kind === "monthly" && c.title === "Hype of the Month · November 2026"), "D: play 75 carries its monthly crown (Hype of the Month · November 2026)");
  const dec2 = await api295("GET", "/api/contest");
  assert(dec2.body.winnerId === null && (dec2.body.entries || []).length === 1 && dec2.body.entries[0].id === 79, "D: December's contest is untouched (no winner; Charlotte's entry intact)");

  /* Round 182 aftermath: the crown retires the play and sits the athlete out. */
  const reDec = await api295("POST", "/api/contest/enter", { highlightId: 75, period: "2026-12" }, true);
  assert(reDec.status === 400 && reDec.body && reDec.body.reason182 === "retired", "D: play 75 can never re-enter — refused as retired in December");
  const reJan = await api295("POST", "/api/contest/enter", { highlightId: 75, period: "2027-01" }, true);
  assert(reJan.status === 400 && reJan.body && reJan.body.reason182 === "retired", "D: play 75 stays retired in 2027-01 — retirement is forever");
  const sitDec = await api295("POST", "/api/contest/enter", { highlightId: 78, period: "2026-12" }, true);
  assert(sitDec.status === 400 && sitDec.body && sitDec.body.reason182 === "sitout", "D: Kameron's other play (78) sits out December — the champion's sit-out month");
  const sitJan = await api295("POST", "/api/contest/enter", { highlightId: 78, period: "2027-01" }, true);
  assert(sitJan.status === 201 && sitJan.body && sitJan.body.ok === true, "D: play 78 is eligible again in 2027-01 — the sit-out lasts exactly one month");

  console.log(`\ntest-r295: ${ok} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
} catch (e) {
  console.log("test-r295 ERROR:", e && e.message ? e.message : e);
  if (serverLog) console.log("--- server log tail ---\n" + serverLog.slice(-1500));
  process.exitCode = 1;
} finally {
  try { if (browser) await browser.close(); } catch { /* already closed */ }
  try { server.kill(); } catch { /* already dead */ }
}

/* Round 312 (2026-12-04, Emil, from his phone screenshot of
   the live R311 homepage): two jobs.
   (1) "Can you tighten up the spacing?" — the R311 phone
   stack inherited the R247 40px section rhythm and stacked
   the R311 card's own 26px top margin on top of it. The
   measured joints at 390px (content edge to content edge)
   before this round: hero → More Plays head 38px; More
   Plays tiles → Hype of the Month card 91px (rail section
   bottom pad 29 + the card section's 26px margin + its
   36px top pad) — the tall black voids in his screenshot.
   The phone rhythm is now ONE tight standard: ~32px
   between sections, ~14px from a heading to its content,
   no joint over ~40px, all of it padding (never margins
   between sections), so the rhythm holds whichever
   optional sections render. Desktop keeps the R247 40px
   standard untouched — every R312 rule sits inside the
   ≤1023px query (section D proves it at 1280px).
   (2) THE MORE PLAYS SPEC CORRECTION — Emil's screenshot:
   the row LED WITH THE HERO PLAY ITSELF (play 75, the
   walk-off, as the first tile under its own hero). The
   R311 rail's exclusions anchor to the contest leader,
   but the hero features hd302Featured() — the standing
   monthly champion while one stands — so once Kameron
   was crowned, his play was nobody's exclusion.
   renderHomeMore230 now excludes the hero's featured
   play BY PLAY, read from the same hd302Featured():
   the row is the next three plays after the featured one.
   FIXTURES: the spacing + invariant sections pin the
   2026-12-02 nightly per the standing rule. On that
   fixture no champion stands yet (the crowning is in the
   Dec 3 backup), so the hero features the contest leader
   (Charlotte, 79) — a play the standing athlete exclusion
   already removes, and the correction is a no-op there
   (section C guards exactly that). The correction BITES
   where a champion stands, so section E boots the
   2026-12-03 nightly — the state Emil screenshotted —
   and asserts the champion's play is out of the row and
   Nicholas's "Double" leads it.
   →314 (2026-12-04): the hero grew a copy block below
   its frame (the overlay came off the video — Emil:
   "The text is all over the video"), so the hero
   section's bottom edge is the copy's link now, not
   the frame. B2 below is repaired to measure the joint
   from the section's new bottom edge (the rhythm holds:
   the More section's 30px top pad under the hero
   section's 2px bottom pad), and E2 reads the hero's
   naming from the text link that replaced the pill
   button. Both marked →314. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
const FIX2 = path.join(NIGHTLY, "2026-12-02", "highlighthype.db");
const FIX3 = path.join(NIGHTLY, "2026-12-03", "highlighthype.db");
assert(fs.existsSync(FIX2), "fixture: the 2026-12-02 nightly backup DB exists");
assert(fs.existsSync(FIX3), "fixture: the 2026-12-03 nightly backup DB exists (the crowning state, for section E)");
const SHOTS = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r312-shots-"));

function boot(night, port) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r312-"));
  fs.copyFileSync(path.join(NIGHTLY, night, "highlighthype.db"), path.join(dir, "highlighthype.db"));
  fs.cpSync(path.join(NIGHTLY, night, "uploads"), path.join(dir, "uploads"), { recursive: true });
  const srv = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "r312-owner-token",
      SMTP_USER: "owner@example.com", SMTP_PASS: "x",
      HH_MAIL_CAPTURE: path.join(dir, "mail.jsonl"),
      OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "",
      HH_NO_FFMPEG: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1",
      HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  srv.stdout.on("data", (d) => (log += d));
  srv.stderr.on("data", (d) => (log += d));
  return { srv, dir, log: () => log, base: `http://127.0.0.1:${port}` };
}
async function waitUp(base) {
  for (let i = 0; i < 60; i++) { try { const h = await fetch(base + "/api/health"); if (h.ok) return true; } catch { /* not up yet */ } await sleep(500); }
  return false;
}
function stop(b) {
  try { b.srv.kill(); } catch { /* already down */ }
  try { fs.rmSync(b.dir, { recursive: true, force: true }); } catch { /* tmp litter is reaped by the OS */ }
}

let browser = null;
try {
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");

  /* ================= Boot A — the pinned 2026-12-02 fixture ================= */
  const A = boot("2026-12-02", 9012);
  try {
    assert(await waitUp(A.base), "boot A (2026-12-02 fixture) comes up");

    /* ---------- S. statics ---------- */
    const home = await (await fetch(A.base + "/")).text();
    assert(home.includes('src="app.js?v=329"'), "S: app.js pin is v312");
    assert(home.includes('href="styles.css?v=329"'), "S: styles pin is v312");
    const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
    assert(cssSrc.includes(".home-more230{padding-top:30px;padding-bottom:6px}"), "S: the R312 More Plays pads ship (30 top / 6 bottom)");
    assert(cssSrc.includes("#homeMore230 .hm252-rail{margin-top:0}"), "S: the rail's 4px top margin stands down at phone widths");
    assert(cssSrc.includes(".home-lb230{margin-top:0;padding-top:26px}"), "S: the R312 card-section rule ships (margin 0, top pad 26)");
    assert(cssSrc.includes(":root{--sec-gap:40px}"), "S: the R247 --sec-gap standard itself is untouched (desktop + the other pages keep it)");
    const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
    assert(appSrc.includes("heroFeat312") && appSrc.includes("hd302Featured"), "S: the hero-play exclusion ships in renderHomeMore230");

    browser = await pw.chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

    /* ---------- B. phone: the tightened rhythm ---------- */
    const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageB = await ctxB.newPage();
    pageB.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
    await pageB.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await sleep(2500);
    const meas = await pageB.evaluate(() => {
      const box = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY }; };
      const J = {
        heroSec: box("#homeHero309"), heroFrame: box("#hm309Hero .hm311-frame"),
        moreSec: box("#homeMore230"), moreHead: box("#homeMore230 .hm230-head"), firstTile: box("#homeMoreGrid230 .hm230-tile"),
        lbSec: box("#homeLb230"), lbCard: box("#homeLb230 .hlb311-card"),
        pairSec: box("#homeShop324"), pairHead: box("#homeShop324"), pairGrid: box("#homeShop324 .hs324-card"),
        mpCard: box("#homeMp326 .hmp326-card"),
        board: box("#plays"), battleSec: box("#homeBattle230"), battleBody: box("#homeBattleBody230"),
        trust: box(".trust.view-home"), footer: box("footer"),
      };
      const gap = (a, b) => (a && b) ? Math.round(b.top - a.bottom) : null;
      return { J,
        /* →314: measured from the hero SECTION's bottom
           edge (the copy block's link) — the frame is no
           longer the section's bottom. */
        heroToHead: gap(J.heroSec, J.moreHead),
        headToTiles: gap(J.moreHead, J.firstTile),
        tilesToCard: gap(J.firstTile, J.lbCard),
        cardToPairHead: gap(J.lbCard, J.pairHead),
        pairHeadToGrid: gap(J.pairHead, J.pairGrid),
        pairToMp: gap(J.pairGrid, J.mpCard),
        mpToBoard: gap(J.mpCard, J.board),
        battleToTrust: gap(J.battleBody, J.trust),
        trustToFooter: gap(J.trust, J.footer),
        docH: document.documentElement.scrollHeight };
    });
    console.log("  joints @390px:", JSON.stringify({ heroToHead: meas.heroToHead, headToTiles: meas.headToTiles, tilesToCard: meas.tilesToCard, cardToPairHead: meas.cardToPairHead, pairHeadToGrid: meas.pairHeadToGrid, pairToMp: meas.pairToMp, mpToBoard: meas.mpToBoard, battleToTrust: meas.battleToTrust, trustToFooter: meas.trustToFooter, docH: meas.docH }));
    const tops = [meas.J.heroSec, meas.J.moreSec, meas.J.lbSec, meas.J.pairSec, meas.J.board, meas.J.battleSec, meas.J.trust, meas.J.footer].map((b) => b && b.top);
    assert(tops.every((t, i) => t !== null && (i === 0 || t > tops[i - 1])), "B1: the R311 section order still holds (hero → More → card → shop → board → battle → band → footer) — →324: the compact shop section stands in the pair's slot");
    assert(meas.heroToHead !== null && meas.heroToHead <= 40 && meas.heroToHead >= 26, "B2: hero → More Plays head measures " + meas.heroToHead + "px (was 38; the rhythm is ~32, cap 40; →314: measured from the hero section's new bottom edge — the copy block's link — not the frame)");
    assert(meas.headToTiles !== null && meas.headToTiles <= 20, "B3: More Plays head → tile tops measures " + meas.headToTiles + "px (was 18; the heading rhythm is ~14)");
    assert(meas.tilesToCard !== null && meas.tilesToCard <= 40 && meas.tilesToCard >= 26, "B4: More Plays tiles → Hype of the Month card measures " + meas.tilesToCard + "px (was 91 — the tall void in Emil's screenshot)");
    assert(meas.cardToPairHead !== null && meas.cardToPairHead <= 40, "B5: →324 — the card → shop section measures " + meas.cardToPairHead + "px (the pair's slot)");
    assert(meas.pairHeadToGrid !== null && meas.pairHeadToGrid <= 40, "B6: →324 — shop section → its card measures " + meas.pairHeadToGrid + "px (the section's own 28px top pad — the pair's pads, carried over)");
    assert(meas.pairToMp !== null && meas.pairToMp <= 40 && meas.mpToBoard !== null && meas.mpToBoard <= 40, "B7: →324 — shop card → board measured the joint directly; →326 — the Moment Pack block sits in it: shop card → pack card measures " + meas.pairToMp + "px and pack card → board " + meas.mpToBoard + "px — both sub-joints hold the rhythm");
    assert(meas.battleToTrust !== null && meas.battleToTrust <= 40, "B8: battle teaser → brand band measures " + meas.battleToTrust + "px (was 30, unchanged)");
    assert(meas.trustToFooter !== null && meas.trustToFooter <= 40, "B9: brand band → footer measures " + meas.trustToFooter + "px");
    /* the rhythm holds with an optional section absent:
       stand the battle teaser down and re-measure its joint */
    const noBattle = await pageB.evaluate(() => {
      const sec = document.querySelector("#homeBattle230");
      sec.hidden = true;
      const box = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY }; };
      const board = box("#plays"), trust = box(".trust.view-home");
      return { gap: Math.round(trust.top - board.bottom), battleDisp: getComputedStyle(sec).display };
    });
    assert(noBattle.battleDisp === "none" && noBattle.gap <= 40, "B10: with the battle teaser absent, board → brand band measures " + noBattle.gap + "px — no stood-down section leaves a hole");
    await pageB.screenshot({ path: path.join(SHOTS, "r312-phone-full.png"), fullPage: true });

    /* ---------- C. More Plays on the pinned fixture (no champion yet) ---------- */
    const railC = await pageB.evaluate(() => {
      /* the B10 probe hid the battle section; restore the
         rendered state before reading the rail (the rail
         itself never moved — this is the page's own flag) */
      const sec = document.querySelector("#homeBattle230"); if (sec) sec.hidden = false;
      const tiles = [...document.querySelectorAll("#homeMoreGrid230 .hm230-tile")].map((t) => {
        const oc = t.querySelector(".hm230-media").getAttribute("onclick");
        const m = /homeOpenPlay232\((\d+)\)/.exec(oc || "");
        return { id: m ? Number(m[1]) : null, title: t.querySelector("h4").textContent.trim() };
      });
      return { tiles, heroId: typeof hd302Featured === "function" ? (hd302Featured() || {}).id : null };
    });
    assert(railC.tiles.length === 3, "C1: More Plays still shows exactly three plays (got " + railC.tiles.length + ")");
    assert(railC.heroId === 79, "C2: on the pinned fixture the hero features Charlotte (79) — no champion stands yet (got " + railC.heroId + ")");
    assert(!railC.tiles.some((t) => t.id === railC.heroId), "C3: the hero's featured play is not in the row");
    assert(JSON.stringify(railC.tiles.map((t) => t.id)) === JSON.stringify([77, 51, 75]), "C4: →324 — the R324 sport-mix rule orders the row (tiles " + railC.tiles.map((t) => t.id).join(",") + " — Nicholas's Double first, Juliana's softball play second, then the pool's standing order; the Dec-2 pool still holds play 75, so it takes slot three) — →329 (Emil 2026-12-06): the lead is now play 77 (Marco's 40-Yard Run); Juliana's play still takes the first-non-baseball slot; play 71 returns to its standing position (here slot three is 75, the pool's standing head)");

    /* ---------- D. desktop: the R247 rhythm is untouched ---------- */
    const ctxD = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pageD = await ctxD.newPage();
    await pageD.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await sleep(2000);
    const desk = await pageD.evaluate(() => ({
      morePadT: getComputedStyle(document.querySelector("#homeMore230")).paddingTop,
      lbPadT: getComputedStyle(document.querySelector("#homeLb230")).paddingTop,
      lbMarT: getComputedStyle(document.querySelector("#homeLb230")).marginTop,
      pairDisp: getComputedStyle(document.querySelector("#homeShop324")).display,
    }));
    assert(desk.morePadT === "36px" && desk.lbPadT === "36px", "D1: at 1280px the section pads are still the R247 calc values (More " + desk.morePadT + ", card " + desk.lbPadT + ") — the R312 tightening is phone-only");
    assert(desk.lbMarT === "0px" && desk.pairDisp === "none", "D2: →324 — desktop card margin/shop display as before (margin " + desk.lbMarT + ", shop section " + desk.pairDisp + " — the phone shop block stands down on desktop, as the pair did)");
  } finally { stop(A); }

  /* ================= Boot B — the 2026-12-03 fixture (champion standing) ================= */
  const B = boot("2026-12-03", 9013);
  try {
    assert(await waitUp(B.base), "boot B (2026-12-03 fixture) comes up");
    const ctxE = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageE = await ctxE.newPage();
    pageE.on("pageerror", (e) => console.log("  [pageerror:phoneB]", String(e).slice(0, 200)));
    await pageE.goto(B.base + "/", { waitUntil: "domcontentloaded" });
    await sleep(2500);
    const railE = await pageE.evaluate(() => {
      const tiles = [...document.querySelectorAll("#homeMoreGrid230 .hm230-tile")].map((t) => {
        const oc = t.querySelector(".hm230-media").getAttribute("onclick");
        const m = /homeOpenPlay232\((\d+)\)/.exec(oc || "");
        return { id: m ? Number(m[1]) : null, title: t.querySelector("h4").textContent.trim() };
      });
      const label = document.querySelector("#hm309Hero .hero-watch326");
      return { tiles, heroId: typeof hd302Featured === "function" ? (hd302Featured() || {}).id : null,
        champId: typeof hd302Champion === "function" ? (hd302Champion() || {}).id : null,
        linkText: label ? label.textContent.replace(/\s+/g, " ").trim() : "" };
    });
    assert(railE.champId === 75 && railE.heroId === 75, "E1: on the Dec 3 fixture the standing champion is the hero play (champion " + railE.champId + ", featured " + railE.heroId + ") — the state in Emil's screenshot");
    assert(/Watch Kameron/.test(railE.linkText), "E2: →314 REPAIR — the hero LINK names Kameron's play (\"" + railE.linkText + "\"; R312 read the same naming off the pill button, which R314 replaced with the text link) — →326: the on-video watch LABEL carries the naming now");
    assert(railE.tiles.length === 3, "E3: More Plays shows exactly three plays (got " + railE.tiles.length + ")");
    assert(!railE.tiles.some((t) => t.id === 75), "E4: THE CORRECTION — the hero play (75) is NOT in the row (tiles " + railE.tiles.map((t) => t.id).join(",") + ")");
    assert(railE.tiles.length && railE.tiles[0].id === 77 && railE.tiles[0].title === "Marco's 40-Yard Run", "E5: the row leads with Nicholas's \"Double\" (first tile " + (railE.tiles[0] ? railE.tiles[0].id + " \"" + railE.tiles[0].title + "\"" : "none") + ") — →318: the play's title is now the approved \"Nicholas Crushes a Double\" (was \"Double\") — →329 (Emil 2026-12-06): the row now leads with Marco's 40-Yard Run (play 77)");
    assert(JSON.stringify(railE.tiles.map((t) => t.id)) === JSON.stringify([77, 51, 71]), "E6: →324 — the row follows the sport-mix rule: Nicholas, then Juliana's softball play, then Christian (tiles " + railE.tiles.map((t) => t.id).join(",") + ") — →329: Marco leads, Juliana's play takes the first-non-baseball slot, then the standing order (Nicholas's Double here)");
    await pageE.evaluate(() => document.querySelector("#homeMore230").scrollIntoView());
    await sleep(600);
    await pageE.screenshot({ path: path.join(SHOTS, "r312-phone-moreplays.png") });
  } finally { stop(B); }

  console.log(`test-r312: ${ok} passed, ${failed} failed`);
  console.log("shots: " + SHOTS);
  if (failed) process.exitCode = 1;
} catch (e) {
  failed++;
  console.log("  ✗ suite error:", String(e && e.message || e).slice(0, 300));
} finally {
  if (browser) await browser.close().catch(() => {});
}

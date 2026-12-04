// Round 247 (2026-11-28, Emil): "Go through each page and make
// sure each section is separated by the same length." ONE
// standard — --sec-gap: 40px of content-to-content separation
// between consecutive major sections — measured BEFORE in a real
// browser (full table in R247-NOTES.md: homepage boundaries ran
// 17/30/38/40, the studio's internal boundaries 0/12/20, the
// shop's 36/40/44/44, athlete 22/12, My Plays 33/26/30, the
// standalone pages 22–42) and normalized via one scoped CSS
// block (styles v230) plus literal 40px edits in the standalone
// pages' own inline styles. 40px is the value the site's
// best-kept boundaries already used (Featured → More Highlights,
// Shop by Sport → grid). Full-bleed bands (hero, .final, .trust,
// footer), page-top chrome and modal sheets are recorded
// exceptions in R247-NOTES.md. CSS-ONLY round: app.js stays
// v241 and every R246 behavior is untouched — the studio's
// page-top guards (back→card 14) are asserted below.
// Layers: A. statics (token, rules, pins, exceptions intact,
// standalone values). B. REAL-BROWSER measurement layer on
// production-shaped fixture data (2026-11-27 nightly backup):
// homepage + Watch + athlete + My Plays + studio + shop +
// standalone pages, every normalized gap == 40 (±2).
// Pins: app.js v241 (unchanged) / styles v230. server.js
// UNCHANGED. Run: node test-r247.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
let ok = 0, failed = 0;
function assert(cond, msg) {
  if (cond) { ok++; }
  else { failed++; console.log("FAIL:", msg); }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- A. statics ----------
{
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  const home = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  assert(home.includes('href="styles.css?v=310"'), "A: index pins styles v230 — →247: styles now v230 (Round 247) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271)");
  assert(home.includes('src="app.js?v=310"'), "A: app.js pin stays v241 (CSS-only round) — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
  assert(css.includes(":root{--sec-gap:40px}"), "A: the --sec-gap:40px token ships on :root");
  const r247 = css.slice(css.indexOf("Round 247"));
  /* →265 REMOVED-BY-SPEC (Emil 2026-11-29): the Featured
     section's rhythm line left the R247 block with the
     section — the Swipe Feed's own line (.home-feed265,
     a 22px page-top offset per the C3 mock) stands in its
     place in the same block. Original:
     ".home-feat230{padding-top:calc(var(--sec-gap) - 4px)}". */
  for (const rule of [
    ".home-battle230{padding-top:var(--sec-gap)}",
    ".home-feed265{padding-top:22px}",
    ".home-more230{padding-top:calc(var(--sec-gap) - 4px);padding-bottom:30px}",
    ".merch-teaser125{padding-top:var(--sec-gap)}",
    "#athlete .athlete-head{margin-bottom:var(--sec-gap)}",
    "#athlete .board-note{margin-top:var(--sec-gap)}",
    "#mine .mine-note{margin-top:24px}",
    "#mineFind{margin-top:var(--sec-gap)}",
    "#mine .mine-points{margin-top:var(--sec-gap)}",
    ".hf-sec-head222:not(.hf-sec-in-card222){margin-top:var(--sec-gap)}",
    "#hfBuyCard215{margin-top:var(--sec-gap)}",
    "#hfStickyBar215{margin-top:var(--sec-gap)}",
    "#shop .hs-hero{margin-bottom:var(--sec-gap)}",
    "#shop .hs-grid{margin-bottom:var(--sec-gap)}",
    "#shop .hs-hf{margin-bottom:var(--sec-gap)}",
  ]) assert(r247.includes(rule), "A: R247 rule ships — " + rule);
  // the R247 block must come AFTER the base rules it overrides
  assert(css.indexOf(".home-battle230{padding-top:var(--sec-gap)}") > css.indexOf(".home-battle230{padding:30px 0 4px}"), "A: R247 battle override lands after the base rule");
  assert(css.indexOf(".hf-sec-head222:not(.hf-sec-in-card222){margin-top:var(--sec-gap)}") > css.indexOf(".hf-sec-head222{display:flex"), "A: R247 studio-head override lands after the base rule");
  // R246 guards intact (hard constraint)
  assert(css.includes("#hfStudio{margin-top:14px}"), "A: R246 guard — studio card margin-top stays 14px");
  assert(css.includes("#hypeframe .hf-backrow246{margin:4px 0 0}"), "A: R246 guard — back row margin stays 4px 0 0");
  assert(css.includes("#hypeframe{scroll-margin-top:63px}"), "A: R246 guard — studio scroll-margin stays 63px");
  assert(css.includes(".hf-sec-in-card222{margin:6px 0 2px}"), "A: in-card Color & size head keeps its card-internal 6px margin (not a section boundary)");
  // standalone pages carry the standard by hand
  const about = fs.readFileSync(path.join(ROOT, "public", "about.html"), "utf8");
  assert(about.includes(".about-story173b{margin-top:40px}"), "A: about story at 40px");
  assert(about.includes(".about-credo184{") && about.includes("margin:40px 0 4px"), "A: about credo at 40px");
  assert(about.includes(".about-foot173{margin-top:40px"), "A: about foot at 40px");
  for (const f of ["privacy.html", "terms.html"]) {
    const t = fs.readFileSync(path.join(ROOT, "public", f), "utf8");
    assert(t.includes("margin:40px 0 6px"), `A: ${f} h2 sections at 40px`);
  }
  for (const f of ["demo.html", "demo-rockets.html"]) {
    const t = fs.readFileSync(path.join(ROOT, "public", f), "utf8");
    assert(t.includes(".demo-sec166{margin-top:40px}"), `A: ${f} sections at 40px`);
    assert(t.includes(".demo-closing166{margin-top:40px"), `A: ${f} closing at 40px`);
  }
  const gc = fs.readFileSync(path.join(ROOT, "public", "gamechanger.html"), "utf8");
  assert(gc.includes("margin-top:40px") && gc.includes(".gc-faq{margin-top:40px}"), "A: gamechanger cards + faq at 40px");
}

// ---------- shared fixture + browser rig (R246 pattern) ----------
const { DatabaseSync } = await import("node:sqlite");
const BACKUP = "/home/hatch/workspace/projects/highlighthype-backups/nightly/2026-11-27";
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "rig: the headless Chromium shell is available");
const FIXTURE_IDS = [71, 75, 51, 50, 66, 77];
function buildFixture(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  const src = new DatabaseSync(path.join(BACKUP, "highlighthype.db"), { readOnly: true });
  const rows = {};
  for (const id of FIXTURE_IDS) {
    rows[id] = src.prepare("SELECT * FROM highlights WHERE id=?").get(id);
    if (!rows[id]) throw new Error("backup missing play " + id);
    for (const f of [rows[id].media_url, rows[id].poster_url, rows[id].stream_url]) {
      if (!f) continue;
      const name = path.basename(String(f).split("?")[0]);
      const from = path.join(BACKUP, "uploads", name);
      if (fs.existsSync(from)) fs.copyFileSync(from, path.join(dir, "uploads", name));
    }
  }
  const entries = FIXTURE_IDS.flatMap((id) => src.prepare("SELECT * FROM contest_entries WHERE highlight_id=?").all(id));
  const votes = FIXTURE_IDS.flatMap((id) => src.prepare("SELECT * FROM votes WHERE highlight_id=?").all(id));
  src.close();
  const livePoster = "/tmp/r246/poster-71.jpg";
  if (fs.existsSync(livePoster)) fs.copyFileSync(livePoster, path.join(dir, "uploads", "poster-71.jpg"));
  return { rows, entries, votes };
}
function seedFixtureDb(dir, fx) {
  const db = new DatabaseSync(path.join(dir, "highlighthype.db"));
  const cols = Object.keys(fx.rows[FIXTURE_IDS[0]]);
  const ins = db.prepare(`INSERT INTO highlights (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`);
  for (const id of FIXTURE_IDS) { const r = fx.rows[id]; ins.run(...cols.map((c) => r[c])); }
  if (fx.entries.length) {
    const eCols = Object.keys(fx.entries[0]);
    const eIns = db.prepare(`INSERT INTO contest_entries (${eCols.join(",")}) VALUES (${eCols.map(() => "?").join(",")})`);
    for (const e of fx.entries) eIns.run(...eCols.map((c) => e[c]));
  }
  if (fx.votes.length) {
    const vCols = Object.keys(fx.votes[0]);
    const vIns = db.prepare(`INSERT INTO votes (${vCols.join(",")}) VALUES (${vCols.map(() => "?").join(",")})`);
    for (const v of fx.votes) vIns.run(...vCols.map((c) => v[c]));
  }
  db.close();
}
const KILL_SWITCHES = { HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
async function bootServer(port, dir) {
  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OPENAI_API_KEY: "", AI_VISION_API_KEY: "", ...KILL_SWITCHES },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on port " + port);
}
const GAPFN = () => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return cs.display !== "none" && r.height > 0; };
  const box = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY, el }; };
  const cTop = (sel) => { const b = box(sel); if (!b) return null; const kids = [...b.el.children].filter(vis); return kids.length ? kids[0].getBoundingClientRect().top + scrollY : b.top; };
  const cBottom = (sel) => { const b = box(sel); if (!b) return null; const kids = [...b.el.children].filter(vis); return kids.length ? kids[kids.length - 1].getBoundingClientRect().bottom + scrollY : b.bottom; };
  return { box, cTop, cBottom };
};
const near40 = (label, v) => assert(v !== null && Math.abs(v - 40) <= 2, `B: ${label} = ${v} (standard 40 ±2)`);
// →257: the studio's compact rhythm tightened again — 20px
// (Round 254) to 12px (Emil: the shipped studio scrolled too
// much against his mockup). The helper measures the studio's
// internal boundaries only; everything else in this section
// keeps the 40px standard.
const near20 = (label, v) => assert(v !== null && Math.abs(v - 12) <= 2, `B: ${label} = ${v} (studio compact 12 ±2 — Round 257, was 20 in Round 254)`);

// ---------- B. real-browser measurement layer ----------
{
  const PORT = 4355;
  const dir = fs.mkdtempSync("/tmp/hh-r247-main-");
  const fx = buildFixture(dir);
  let child = await bootServer(PORT, dir);
  child.kill("SIGKILL"); await wait(400);
  seedFixtureDb(dir, fx);
  child = await bootServer(PORT, dir);
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 160)));
    // HOME
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await page.waitForSelector("#homeBattle230:not([hidden])", { timeout: 30000 });
    await page.waitForTimeout(2000);
    {
      const r = await page.evaluate((src) => {
        const G = eval("(" + src + ")")();
        return {
          /* →265 REMOVED-BY-SPEC (Emil 2026-11-29): the
             hero→featured and featured→leaderboard boundaries
             are gone with both sections; the chain now starts
             at the Swipe Feed (the prize banner rides inside
             it, so feed bottom → leaderboard top is the first
             boundary). Originals measured #homeFeat230 against
             .hero and #homeLb230. */
          feedLb: G.cTop("#homeLb230") - G.cBottom("#homeFeed265"),
          lbMore: G.cTop("#homeMore230") - G.cBottom("#homeLb230"),
          deckMerch: G.cTop("#merchTeaser125") - G.box("#plays").bottom,
          hfBattle: G.cTop("#homeBattle230") - G.cBottom("#merchTeaser125"),
        };
      }, GAPFN.toString());
      // →255: the more→battle boundary is measured from the rail
      // TILES' bottom edge, not the section box: the rail carries
      // 14px of bottom padding inside its scroll box, canceled by
      // its −14px bottom margin (Round 252), so the section's
      // border box overhangs the visible content by exactly that
      // pad. Tiles → teaser is the gap a visitor sees.
      // →263 (Emil 2026-11-29): the battle moved below the Hype
      // Frame card, so the rail's next neighbor is the BOARD —
      // the same tiles'-edge measurement now runs tiles → board,
      // and the battle boundary is measured at its new home
      // (Hype Frame card → teaser).
      const moreDeck = await page.evaluate(() => {
        const tile = document.querySelector("#homeMoreGrid230 .hm230-tile").getBoundingClientRect();
        const plays = document.querySelector("#plays").getBoundingClientRect();
        return Math.round((plays.top + window.scrollY) - (tile.bottom + window.scrollY));
      });
      near40("homepage feed→leaderboard", r.feedLb);
      near40("homepage leaderboard→more", r.lbMore);
      near40("homepage more→board (rail tiles → board)", moreDeck);
      near40("homepage board→Hype Frame card", r.deckMerch);
      near40("homepage Hype Frame→battle", r.hfBattle);
    }
    // WATCH board — the same merch rule carries the standard under the board
    /* →263 (removed-by-spec, Emil 2026-11-29): the #seeAllRow strip is deleted; the board is reached through the surviving door — the More Highlights rail's "See all plays" end card (homeMoreAll252 lands on the same All view). */
    await page.locator(".hm252-endcard").click();
    await page.waitForTimeout(1500);
    {
      const r = await page.evaluate((src) => {
        const G = eval("(" + src + ")")();
        return { boxGap: G.box("#merchTeaser125").top - G.box("#plays").bottom, padT: getComputedStyle(document.querySelector("#merchTeaser125")).paddingTop };
      }, GAPFN.toString());
      assert(Math.abs(r.boxGap) <= 2, `B: watch board→merch sections stay adjacent in flow (box gap ${r.boxGap})`);
      assert(r.padT === "40px", `B: watch board — merch section carries the standard padT (${r.padT})`);
    }
    // ATHLETE
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await page.waitForTimeout(1800);
    await page.evaluate(() => openAthlete("6c1188de1afb0274"));
    await page.waitForTimeout(1300);
    {
      const r = await page.evaluate((src) => {
        const G = eval("(" + src + ")")();
        return { headBoard: G.box("#athleteBoard").top - G.box("#athlete .athlete-head").bottom, boardNote: G.box("#athlete .board-note").top - G.box("#athleteBoard").bottom };
      }, GAPFN.toString());
      near40("athlete head→board", r.headBoard);
      near40("athlete board→note", r.boardNote);
    }
    // MY PLAYS
    await page.evaluate(() => showPanel("mine"));
    await page.waitForTimeout(900);
    {
      const r = await page.evaluate((src) => {
        const G = eval("(" + src + ")")();
        return {
          headNote: G.cTop("#mine .mine-note") - G.cBottom("#mine .sec-head"),
          noteForm: G.box("#mineFind").top - G.box("#mine .mine-note").bottom,
          formPoints: G.box("#mine .mine-points").top - G.box("#mineFind").bottom,
        };
      }, GAPFN.toString());
      near40("mine head→note", r.headNote);
      near40("mine note→form", r.noteForm);
      near40("mine form→points", r.formPoints);
    }
    // STUDIO — internal boundaries at the standard, R246 top untouched
    // →254: the studio's internal boundaries ride the COMPACT 20px
    // rhythm now (Emil: the sections sat too far apart); the 40px
    // standard stands everywhere else measured in this section.
    // →257: the compact rhythm is 12px now (the Phase 2 compact
    // pass — same boundaries, tighter).
    await page.evaluate(() => openHypeFrame(71));
    await page.waitForTimeout(2500);
    {
      const r = await page.evaluate((src) => {
        const G = eval("(" + src + ")")();
        return {
          garmentStyle: G.box(".hf-pane260").top - G.box(".hf-prev260").bottom,
          stylePers: G.box('[data-hf-step256="letter"]').top - G.box('[data-hf-step256="style"]').bottom,
          persLetter: G.box('[data-hf-step256="pers"]').top - G.box('[data-hf-step256="letter"]').bottom,
          letterPlacement: G.box('[data-hf-step256="hoodie"]').top - G.box('[data-hf-step256="pers"]').bottom,
          placementBuy: G.box('[data-hf-step256="size"]').top - G.box('[data-hf-step256="hoodie"]').bottom,
          buyReview: G.box(".hf-pane-foot260").top - G.box('[data-hf-step256="size"]').bottom,
          backCard: G.box("#hfStudio").top - G.box(".hf-backrow246").bottom,
        };
      }, GAPFN.toString());
      // →260 REMOVED-BY-SPEC: the stacked studio rhythm is gone —
      // the mockup screen is two panes (one card of flush,
      // hairline-divided steps + its foot), so every internal
      // boundary measures 0. The 40px standard still governs the
      // homepage sections measured elsewhere in this suite.
      assert(r.garmentStyle === 0, `B: studio preview pane→controls pane flush (${r.garmentStyle}) — →260 one screen, two panes`);
      assert(r.stylePers === 0 && r.persLetter === 0 && r.letterPlacement === 0 && r.placementBuy === 0 && r.buyReview === 0, `B: studio steps + foot flush inside the one pane card (style→letter ${r.stylePers}, letter→pers ${r.persLetter}, pers→hoodie ${r.letterPlacement}, hoodie→size ${r.placementBuy}, size→foot ${r.buyReview}) — →260 — →280: the pairs follow Emil's step order (color at step 2)`);
      assert(Math.abs(r.backCard - 14) <= 2, `B: R246 guard — studio back→card still 14 (${r.backCard})`);
    }
    // SHOP
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await page.waitForTimeout(1200);
    await page.evaluate(() => { const s = document.querySelector("#shop"); s.hidden = false; s.style.display = "block"; document.querySelectorAll(".view-home").forEach((e) => { e.style.display = "none"; }); });
    await page.waitForTimeout(900);
    {
      const r = await page.evaluate((src) => {
        const G = eval("(" + src + ")")();
        return {
          heroTiles: G.box("#hsBySport").top - G.box("#hsHero").bottom,
          tilesGrid: G.box("#hsGridSection").top - G.box("#hsBySport").bottom,
          gridFeat: G.box("#hsHfFeature").top - G.box("#hsGridSection").bottom,
          featMp: G.box("#hsMpSection289").top - G.box("#hsHfFeature").bottom,
          mpTeaser: G.box("#hsTeaser").top - G.box("#hsMpSection289").bottom,
        };
      }, GAPFN.toString());
      near40("shop hero→by sport", r.heroTiles);
      near40("shop by sport→grid", r.tilesGrid);
      near40("shop grid→HF feature", r.gridFeat);
      /* →289: the Moment Pack section now sits between the
         Hype Frame feature and the teaser (Emil's approved
         placement) — the feature→teaser pair becomes the two
         pairs around it, each held to the same 40px standard. */
      near40("shop HF feature→Moment Pack", r.featMp);
      near40("shop Moment Pack→teaser", r.mpTeaser);
    }
    // STANDALONE pages
    const seq = async (url, sels, label) => {
      await page.goto(`http://127.0.0.1:${PORT}${url}`, { waitUntil: "load", timeout: 60000 });
      await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await page.waitForTimeout(800);
      const r = await page.evaluate((list) => {
        const B = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY }; };
        const out = [];
        for (let i = 1; i < list.length; i++) { const a = B(list[i - 1]), b = B(list[i]); out.push(a && b ? Math.round(b.top - a.bottom) : null); }
        return out;
      }, sels);
      r.forEach((v, i) => near40(`${label} gap ${i + 1}`, v));
    };
    await seq("/about.html", [".about-hero173", ".about-story173b", ".about-credo184", ".about-foot173"], "about");
    await seq("/demo.html", ["#roster", "#plays", "#standings", ".demo-closing166"], "demo");
    {
      await page.goto(`http://127.0.0.1:${PORT}/gamechanger.html`, { waitUntil: "load", timeout: 60000 });
      await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await page.waitForTimeout(800);
      const r = await page.evaluate(() => {
        const els = [document.querySelector(".gc-hero"), ...document.querySelectorAll(".gc-card"), document.querySelector(".gc-faq")];
        const out = [];
        for (let i = 1; i < els.length; i++) { const a = els[i - 1].getBoundingClientRect(), b = els[i].getBoundingClientRect(); out.push(Math.round(b.top - a.bottom)); }
        return out;
      });
      r.forEach((v, i) => near40(`gamechanger gap ${i + 1}`, v));
    }
    for (const url of ["/privacy.html", "/terms.html"]) {
      await page.goto(`http://127.0.0.1:${PORT}${url}`, { waitUntil: "load", timeout: 60000 });
      await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await page.waitForTimeout(600);
      const mt = await page.evaluate(() => getComputedStyle(document.querySelector("main h2")).marginTop);
      assert(mt === "40px", `B: ${url} h2 section margin-top is the standard (${mt})`);
    }
  } finally {
    await browser.close();
    child.kill("SIGKILL");
  }
}

console.log(`\ntest-r247: ${ok} ok, ${failed} failed`);
process.exit(failed ? 1 : 0);

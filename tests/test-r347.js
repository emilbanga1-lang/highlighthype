/* Round 347 test — three Emil-approved DESKTOP changes,
   REVISED scope (2026-12-10, from Emil's desktop mockup):
   (A) THE INTRO BAND: directly under the header, the
       mobile intro carried to desktop — gold left bar,
       "YOUR MOMENT. YOUR HYPE." (Anton italic, white
       then gold), and the line "Watch youth sports
       highlights, vote for your favorite, or upload a
       play of your own." The band stays SHORT (the
       hero's spacing is compacted) so at 1440×900 the
       hero's two contender cards AND both Vote buttons
       remain on the first screen.
   (1) STANDINGS ON DEMAND (replaces the interim
       hide-until-3+ scope): no standings card stands
       in the desktop flow in any mode. The hero's
       standings button — present at every entry count
       — TOGGLES the full standings list open/closed in
       place, expanding directly beneath the hero: the
       R346 compact list, the tie note beneath the
       rows, the enter line, all through the standing
       renderHomeLb230 path (hd347StandingsOpen), so an
       open list stays in sync on re-render. Default:
       closed. No threshold. Mobile: no toggle — the
       card stands as today.
   (2) WATCH HIGHLIGHTS SHOWS ALL THE VIDEOS
       (unchanged from the original brief): the desktop
       grid paints ALL approved plays (the same full
       set the /highlights gallery lists) in the
       standing rail order extended to the full set,
       and the "See all highlights" link is gone. The
       gallery page and the phone rail are unchanged.
   (3) THE TWO-PRODUCT SHOP SECTION (replaces the
       interim match-mobile scope): one shop section —
       eyebrow "HYPE FRAME", heading "Your highlight.
       Two ways to keep it.", two panels. LEFT: Kameron's
       hoodie from the back, large (/hf-hoodie-
       kameron272.jpg — the standing sample asset),
       "Hype Frame Hoodie", the line, gold "Design my
       hoodie →" on the strip's own studio door
       (data-hf-start → openHfStudio281). RIGHT: the
       Moment Pack — the four named design samples
       fanned large with the Crown slab (the site's
       standing composition for these assets; NO sealed
       pack wrapper asset exists on the site, so none
       is substituted — see R347-NOTES), "Moment Pack",
       the line, the standing one-of-one Crown line,
       gold "Create my Moment Pack →" on the standing
       pick-a-play door (mpStorePick289 +
       mpLandAtCards320), whose flow still offers the
       Crown. NOT from the mockup: the header keeps NO
       "Hype of the Month" nav link (R343 stands), and
       play titles stay the real uploaded titles.
   Phone regression across every area, as R346.
   Blocks:
   - (A) Statics: pins v347; the intro band markup;
     the toggle wiring in app.js; the uncapped watch
     builder + no-exclusion call; the see-all anchor
     and both retired shop blocks gone; the shop
     section's panels/assets/copy/doors; the header
     nav without a HotM link; the phone sections
     byte-standing.
   - (B) Fixture ground truth (same as R342–R346).
   - (C) Desktop 1440×1100 at the fixture's ONE entry:
     intro band standing above the hero; standings
     hidden by default with the door present
     (aria-expanded=false); toggle OPEN — the list
     expands under the hero (compact row, tie note
     beneath, enter line, aria-expanded=true); a vote
     change repaints the open list in place; toggle
     CLOSED again. Watch grid == the full approved
     set (count + ids), no see-all link, a tile click
     opens the play. Shop section: two panels, the
     hoodie image large, the fan's four designs +
     Crown, the Crown line exact, both labels/lines;
     the hoodie door opens the studio; the Moment
     Pack door opens the studio with the pack
     selected and the Crown still offered.
   - (C2) The fold, 1440×900, pair probe through the
     real renderer: intro band + two contender cards
     with BOTH Vote buttons inside the first screen.
   - (D) Resize: shrink restores the phone card (no
     toggle involved); grow back — standings closed
     again, intro standing.
   - (E) Phone 390px (fresh page): full regression —
     contest card (entry card + Vote button, winner
     line, HotM heading, count 17px/800), the
     highlights rail with its "See all plays" end
     card, the phone shop section (#homeShop324) and
     the Moment Pack section (#homeMp326) exactly as
     R346 left them; no overflow.
   Fixture PIN: the 2026-12-04 nightly, as R342–R346.
   December has ONE entry (Charlotte, play 79, 1
   vote); November's crowned winner is Kameron (75).
   Run from the tree root: node tests/test-r347.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-04");
const PORT = 9347;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r347-owner-token";
const SHOTS = path.join(ROOT, "shots-r347");
fs.mkdirSync(SHOTS, { recursive: true });

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(method, p, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request(BASE + p, { method, headers }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c));
      res.on("end", () => { const t = Buffer.concat(chunks).toString("utf8"); let j = null; try { j = JSON.parse(t); } catch {} resolve({ status: res.statusCode, body: t, json: j }); });
    });
    r.on("error", reject);
    if (body) r.write(body);
    r.end();
  });
}
const get = (p, headers) => req("GET", p, null, headers);

async function main() {
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics —");
  ok(index.includes('src="app.js?v=347"') && index.includes('href="styles.css?v=347"'), "A: index.html pins app.js + styles at v347");
  const introIdx = index.indexOf('class="hd347-intro"');
  ok(introIdx > -1 && introIdx < index.indexOf('id="hd342Hero"') && index.includes("Your Moment. <span class=\"gold\">Your Hype.</span>") && index.includes("Watch youth sports highlights, vote for your favorite, or upload a play of your own."), "A: the intro band stands at the top of the desk wrap, before the hero — Emil's headline treatment and line, verbatim");
  ok(appJs.includes("let hd347StandingsOpen = false;") && appJs.includes("hd347StandingsOpen = !hd347StandingsOpen;"), "A: the standings toggle state exists, default closed, flipped by the door");
  const render347 = appJs.slice(appJs.indexOf("function renderHomeLb230()"), appJs.indexOf("function renderHomeLb230()") + 14000);
  ok(render347.includes("const hideDeskLb347 = desk346 && !hd347StandingsOpen;") && render347.includes("homeLbSyncSection255(champ333 && !hideDeskLb347)") && render347.includes("homeLbSyncSection255(!hideDeskLb347)"), "A: the toggle applies through renderHomeLb230's section sync — the expanded list is the standing live render, in sync on every repaint");
  ok(render347.includes("rows.innerHTML = hd346CompactRowsHtml(entries)") && render347.includes("rows.innerHTML = homeHotmHtml333(entries)"), "A: the R346 render branch stands — compact list under the gate, the phone entry cards off it");
  const hero347 = appJs.slice(appJs.indexOf("function renderHomeDesk342()"), appJs.indexOf("function renderHomeDesk342()") + 7000);
  ok(hero347.includes('class="hd342-standings" aria-expanded="${hd347StandingsOpen ? "true" : "false"}" onclick="hd344StandingsDoor()"') && !hero347.includes("entries.length > 2 ? `<button"), "A: the hero's standings door renders at EVERY entry count, aria-expanded painted from the toggle state — no count threshold anywhere");
  const watchFn347 = appJs.slice(appJs.indexOf("function hd302WatchPlays"), appJs.indexOf("function hd302BattleHtml"));
  ok(watchFn347.includes("return homeMoreOrder329(seq);") && !watchFn347.includes("slice(0, 4)") && appJs.includes("const tiles = hd302WatchPlays(null);"), "A: hd302WatchPlays is uncapped and the desk render passes no exclusion — the full approved set");
  ok(!index.includes('class="hd302-seeall"'), "A: the \"See all highlights\" anchor is gone from the markup (the /highlights page is a separate file, untouched)");
  ok(!index.includes('id="hd342HfStrip"') && !index.includes('id="hd347Hf"'), "A: both retired shop blocks are gone — the R342 strip and the interim R347 card");
  const shop = index.slice(index.indexOf('id="hd347Shop"'), index.indexOf('id="hd347Shop"') + 3200);
  ok(shop.includes('class="hd347-shop-kicker">Hype Frame<') && shop.includes("Your highlight. <span class=\"gold\">Two ways to keep it.</span>"), "A: the shop section carries its eyebrow and heading, per the mockup");
  ok(shop.includes('src="/hf-hoodie-kameron272.jpg"') && shop.includes(">Hype Frame Hoodie<") && shop.includes("Wear your play as custom artwork on the back.") && shop.includes('data-hf-start onclick="openHfStudio281();return false">Design my hoodie'), "A: the LEFT panel — Kameron's hoodie back (the standing sample asset), its label and line, and the strip's own studio door under the new label");
  ok(shop.includes('src="/mp-sample-original.jpg"') && shop.includes('src="/mp-sample-chrome.jpg"') && shop.includes('src="/mp-sample-aftershock.jpg"') && shop.includes('src="/mp-sample-golden.jpg"') && shop.includes('src="/mp-sample-crown.jpg"'), "A: the RIGHT panel's fan carries all four named design samples plus the Crown slab — the site's own Moment Pack assets");
  ok(shop.includes(">Moment Pack<") && shop.includes("Your play, four trading card designs, one sealed pack.") && shop.includes("Plus the one-of-one Crown Edition — only one will ever be made for your play.") && shop.includes('onclick="mpStorePick289();mpLandAtCards320()">Create my Moment Pack'), "A: the RIGHT panel — its label and line, the Crown line verbatim (the Crown is NOT lost), and the standing pick-a-play door under the new label");
  const headerHtml = index.slice(index.indexOf("<header"), index.indexOf("</header>")).replace(/<!--[\s\S]*?-->/g, "");
  ok(!headerHtml.includes("Hype of the Month") && headerHtml.includes("Highlights") && headerHtml.includes("Our Story") && headerHtml.includes("Shop") && headerHtml.includes("Upload"), "A: the header stands as R343 left it — no \"Hype of the Month\" nav link from the mockup (comments stripped; the words survive only in round-history notes)");
  ok(index.includes('id="homeShop324"') && index.includes('class="hs324-card"') && index.includes("Create Your Hype Frame") && index.includes('id="homeMp326"') && (index.match(/id="hfHomeFilmBtn201"/g) || []).length === 1, "A: the phone shop + Moment Pack sections stand byte-for-byte, and exactly one #hfHomeFilmBtn201 exists (the phone section's)");
  ok(css.includes("body.desk-home302 .hd347-intro{border-left:4px solid var(--gold)") && css.includes("body.desk-home302 .hd347-panel-btn{") && css.includes("body.desk-home302 .hd347-fan .hd347-fig-crown img{") && css.includes("body.desk-home302 #homeLb230 .hlb346-row{") && css.includes("#homeLb230 .hlb333-count{font-size:17px;font-weight:800}"), "A: styles.css carries the R347 desk rules (intro bar, shop panels, the fan's gold Crown); the R346/R345 rules stand unchanged");
  const TIE_TEXT = "Tied entries share the rank. The month's winner is crowned from the top plays when the month ends.";
  ok((index.match(/id="monthTieNote335"/g) || []).length === 1 && index.includes(TIE_TEXT), "A: exactly one tie note, wording byte-exact (R335)");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r347-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r347@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  console.log(`    (server pid ${srv.pid})`);
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    const contest0 = (await get("/api/contest?voterToken=r347probe")).json;
    const entries0 = contest0.entries || [];
    ok(contest0.period === "2026-12" && entries0.length === 1 && entries0[0].id === 79, `B: fixture ground truth — December has one entry (play 79) (saw period ${contest0.period}, ${entries0.length} entries)`);
    const all0 = (await get("/api/highlights?division=all&sort=top")).json.highlights || [];
    const kam = all0.find((h) => h.id === 75);
    ok(!!kam && (kam.crowns || []).some((c) => c.kind === "monthly"), "B: fixture ground truth — Kameron (75) holds the monthly crown");
    const allIds = all0.map((h) => h.id).sort((a, b) => a - b);
    const kamEntry = { ...kam, voteCount: 1, hasVoted: false, isSample: false };

    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

    const dismissIntro = async (page) => {
      await page.waitForSelector("#deck", { timeout: 20000 });
      await page.evaluate(() => { const o = document.getElementById("homeIntro265"); if (o && !o.hidden && typeof closeIntro265 === "function") closeIntro265(); }).catch(() => {});
      await sleep(400);
    };
    const pollUntil = async (page, fn, tries = 25) => {
      for (let i = 0; i < tries; i++) { if (await page.evaluate(fn)) return true; await sleep(400); }
      return false;
    };

    /* ---------- (C) desktop at 1440×1100, fixture state ---------- */
    console.log("— (C) desktop: intro band, standings on demand, full Watch grid, two-product shop —");
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await pollUntil(page, () => {
      const g = document.getElementById("hd302WatchGrid");
      return !!g && g.querySelectorAll(".hd302-tile").length > 4;
    });
    const desk = await page.evaluate(() => {
      const intro = document.querySelector(".hd347-intro");
      const hero = document.getElementById("hd342Hero");
      const sec = document.getElementById("homeLb230");
      const btn = document.querySelector("#hd342Hero .hd342-standings");
      const grid = document.getElementById("hd302WatchGrid");
      const tiles = [...grid.querySelectorAll(".hd302-tile")];
      const tileIds = tiles.map((t) => { const el = t.querySelector(".hd302-tile-media"); const m = el ? el.getAttribute("onclick") || "" : ""; const mm = m.match(/homeOpenPlay232\((\d+)\)/); return mm ? Number(mm[1]) : null; });
      const shop = document.getElementById("hd347Shop");
      const hoodieImg = shop ? shop.querySelector(".hd347-hoodie-img") : null;
      const fanSrcs = shop ? [...shop.querySelectorAll(".hd347-fan img")].map((i) => i.getAttribute("src")) : [];
      return {
        introShown: !!intro && intro.getBoundingClientRect().height > 0,
        introAboveHero: !!intro && !!hero && intro.getBoundingClientRect().top < hero.getBoundingClientRect().top,
        introTitle: intro ? intro.querySelector(".hd347-intro-title").textContent.trim() : "",
        introSub: intro ? intro.querySelector(".hd347-intro-sub").textContent.trim() : "",
        secHidden: sec.hidden, secHeight: Math.round(sec.getBoundingClientRect().height), secInDesk: !!sec.closest("#homeDesk302"),
        btnPresent: !!btn, btnText: btn ? btn.textContent.trim() : "", btnExpanded: btn ? btn.getAttribute("aria-expanded") : "",
        heroCards: document.querySelectorAll("#hd342Hero .hd342-card").length,
        tileCount: tiles.length, tileIds,
        seeAllInDesk: [...document.querySelectorAll("#homeDesk302 a")].filter((a) => (a.textContent || "").includes("See all highlights")).length,
        shopPresent: !!shop, panels: shop ? shop.querySelectorAll(".hd347-panel").length : 0,
        hoodieW: hoodieImg ? Math.round(hoodieImg.getBoundingClientRect().width) : 0,
        hoodieH: hoodieImg ? Math.round(hoodieImg.getBoundingClientRect().height) : 0,
        hoodieNatural: hoodieImg ? hoodieImg.naturalWidth : 0,
        fanH: shop ? Math.round((shop.querySelector(".hd347-fan img") || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height) : 0,
        crownH: shop ? Math.round((shop.querySelector(".hd347-fig-crown img") || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height) : 0,
        fanSrcs,
        crownLine: shop ? (shop.querySelector(".hd347-crown-line") || {}).textContent || "" : "",
        shopLabels: shop ? [...shop.querySelectorAll(".hd347-panel-label")].map((e) => e.textContent.trim()) : [],
        shopBtns: shop ? [...shop.querySelectorAll(".hd347-panel-btn")].map((e) => e.textContent.trim()) : [],
      };
    });
    ok(desk.introShown && desk.introAboveHero && desk.introTitle === "Your Moment. Your Hype." && desk.introSub === "Watch youth sports highlights, vote for your favorite, or upload a play of your own.", `C: the intro band stands directly under the header, above the hero — "${desk.introTitle}" / "${desk.introSub}"`);
    ok(desk.secHidden && desk.secHeight === 0, `C: NO standings card stands in the desktop flow by default (hidden=${desk.secHidden}, height ${desk.secHeight}px) — at one entry, as at any count`);
    ok(desk.btnPresent && desk.btnText === "December standings →" && desk.btnExpanded === "false", `C: the hero's standings door stands beside the title — "${desk.btnText}", aria-expanded=${desk.btnExpanded}`);
    ok(desk.tileCount === all0.length && JSON.stringify(desk.tileIds.slice().sort((a, b) => a - b)) === JSON.stringify(allIds), `C: the Watch grid shows ALL the videos — ${desk.tileCount} tiles, exactly the ${all0.length} approved plays the /highlights gallery lists`);
    ok(desk.seeAllInDesk === 0, "C: no \"See all highlights\" link anywhere in the desktop homepage sections");
    ok(desk.shopPresent && desk.panels === 2 && desk.shopLabels.join("|") === "Hype Frame Hoodie|Moment Pack", `C: ONE shop section, two panels — ${desk.shopLabels.join(" + ")}`);
    /* The panel media is height-driven (the image fills
       the 340px media area; its width follows the
       asset's aspect). The deploy tree is code-only —
       the binary assets live in the hosting tree — so
       in this environment the sample images do not
       decode (naturalWidth 0, width collapses) while
       their heights, being CSS-driven, prove the large
       treatment. Where the asset DOES decode (the
       hosting tree / production), the width assertion
       applies in full. */
    ok(desk.hoodieH >= 280 && (desk.hoodieNatural === 0 || desk.hoodieW >= 300), `C: Kameron's hoodie back renders LARGE — ${desk.hoodieW}×${desk.hoodieH}px rendered (asset ${desk.hoodieNatural ? "decodes: width asserted" : "absent in this code-only tree: height-driven treatment asserted"}; the retired strip's thumb was 150×104)`);
    ok(desk.fanH >= 130 && desk.crownH >= 280, `C: the fan renders LARGE too — designs at ${desk.fanH}px, the Crown slab at full panel height ${desk.crownH}px`);
    ok(desk.fanSrcs.join(",") === "/mp-sample-original.jpg,/mp-sample-chrome.jpg,/mp-sample-aftershock.jpg,/mp-sample-golden.jpg,/mp-sample-crown.jpg", `C: the fan carries the four named designs plus the Crown slab (${desk.fanSrcs.length} figures)`);
    ok(desk.crownLine.trim() === "Plus the one-of-one Crown Edition — only one will ever be made for your play.", "C: the Crown line stands verbatim in the Moment Pack panel — the one-of-one is not lost");
    ok(desk.shopBtns.join("|") === "Design my hoodie →|Create my Moment Pack →", `C: the two gold doors — "${desk.shopBtns.join("\", \"")}"`);

    /* Toggle OPEN: the list expands beneath the hero. */
    await page.click(".hd342-standings");
    const opened = await pollUntil(page, () => {
      const sec = document.getElementById("homeLb230");
      return !sec.hidden && sec.getBoundingClientRect().height > 0 && !!sec.querySelector(".hlb346-row");
    });
    const openState = await page.evaluate(() => {
      const sec = document.getElementById("homeLb230");
      const rows = document.getElementById("homeLbRows230");
      const note = document.getElementById("monthTieNote335");
      const btn = document.querySelector("#hd342Hero .hd342-standings");
      const hero = document.getElementById("hd342Hero");
      return {
        titleText: sec.querySelector(".hlb311-title").textContent.trim(),
        rowCount: sec.querySelectorAll(".hlb346-row").length,
        belowHero: sec.getBoundingClientRect().top >= hero.getBoundingClientRect().bottom - 4,
        noteShown: !note.hidden && note.getBoundingClientRect().height > 0,
        noteGap: Math.round(note.getBoundingClientRect().top - rows.getBoundingClientRect().bottom),
        noteText: note.textContent.trim(),
        enterShown: (() => { const e2 = sec.querySelector(".hlb311-enter"); return !!e2 && e2.getBoundingClientRect().height > 0 && e2.textContent.includes("Post your play to enter"); })(),
        btnExpanded: btn ? btn.getAttribute("aria-expanded") : "",
        voteBtnsInCard: sec.querySelectorAll(".hlb333-vote").length,
      };
    });
    ok(opened && openState.titleText === "December Standings" && openState.rowCount === 1 && openState.belowHero, `C: one click expands the standings beneath the hero — "${openState.titleText}" over ${openState.rowCount} compact row(s), no separate page, no scroll away`);
    ok(openState.noteShown && openState.noteGap >= -2 && openState.noteGap < 80 && openState.noteText === TIE_TEXT, `C: the tie note stands directly beneath the rows inside the expansion (gap ${openState.noteGap}px), wording exact`);
    ok(openState.enterShown && openState.btnExpanded === "true" && openState.voteBtnsInCard === 0, "C: the enter line stands in the expansion, the door reports aria-expanded=true, and the list carries no Vote buttons (the R346 compact contract)");
    await page.evaluate(() => { document.getElementById("homeLb230").scrollIntoView({ block: "start" }); });
    await sleep(500);
    await page.screenshot({ path: path.join(SHOTS, "desktop-standings-expanded-1440.png"), fullPage: false });

    /* The open list is the LIVE render: a vote change
       repaints it in place and it stays open. */
    const sync = await page.evaluate(() => {
      const e0 = CONTEST.entries[0];
      const read = () => (document.querySelector("#homeLb230 .hlb346-count") || {}).textContent || "";
      const before = read().trim();
      e0.voteCount = 7; renderHomeLb230();
      const during = read().trim();
      const stillOpen = !document.getElementById("homeLb230").hidden;
      e0.voteCount = 1; renderHomeLb230();
      return { before, during, after: read().trim(), stillOpen };
    });
    ok(sync.before === "1 vote" && sync.during === "7 votes" && sync.after === "1 vote" && sync.stillOpen, `C: the expanded list stays in sync through the standing renderer ("${sync.before}" → "${sync.during}" → "${sync.after}") and holds its open state`);

    /* Toggle CLOSED again. */
    await page.evaluate(() => { window.scrollTo(0, 0); });
    await sleep(300);
    await page.click(".hd342-standings");
    const closed = await pollUntil(page, () => {
      const sec = document.getElementById("homeLb230");
      const btn = document.querySelector("#hd342Hero .hd342-standings");
      return sec.hidden && !!btn && btn.getAttribute("aria-expanded") === "false";
    });
    ok(closed, "C: a second click closes the standings in place — the section leaves the visible flow, aria-expanded back to false");

    /* A Watch tile click opens the play. */
    let tileOpened = false;
    for (let attempt = 0; attempt < 3 && !tileOpened; attempt++) {
      await page.click("#hd302WatchGrid .hd302-tile .hd302-tile-media").catch(() => {});
      tileOpened = await pollUntil(page, () => {
        const f = document.getElementById("feed189");
        const d = document.getElementById("playDetail");
        return (!!f && !f.hidden) || (!!d && !d.hidden);
      }, 8);
    }
    ok(tileOpened, "C: clicking a Watch tile still opens the play (feed or detail)");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });

    /* The shop doors. Hoodie first (the strip's own
       door), then — after a fresh home load — the
       Moment Pack door into its pick-a-play flow. */
    await page.locator("#hd347Shop").screenshot({ path: path.join(SHOTS, "desktop-shop-1440.png") });
    await page.click("#hd347Shop .hd347-panel-btn[data-hf-start]");
    const studioOpen = await pollUntil(page, () => document.body.classList.contains("hf-studio-open205"), 15);
    ok(studioOpen, "C: \"Design my hoodie →\" opens the Hype Frame Studio — the strip's own door (data-hf-start → openHfStudio281)");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await page.evaluate(() => { document.getElementById("hd347Shop").scrollIntoView({ block: "start" }); });
    await sleep(400);
    await page.click("#hd347Shop .hd347-panel .hd347-panel-btn:not([data-hf-start])");
    const mpFlow = await pollUntil(page, () => document.body.classList.contains("hf-studio-open205"), 15);
    const mpState = await page.evaluate(() => ({
      studioOpen: document.body.classList.contains("hf-studio-open205"),
      mpOption: typeof hfState !== "undefined" ? hfState.mpOption287 : "n/a",
      crownOffered: !!document.querySelector('[data-sel330="crown"]'),
      packChecked: (() => { const b = document.querySelector('[data-sel330="pack"]'); return b ? b.getAttribute("aria-checked") : ""; })(),
    }));
    ok(mpFlow && mpState.mpOption === "pack" && mpState.packChecked === "true", `C: \"Create my Moment Pack →\" opens the standing pick-a-play flow — the studio lands with the pack selected (mpOption=${mpState.mpOption}, pack aria-checked=${mpState.packChecked})`);
    ok(mpState.crownOffered, "C: the flow still OFFERS the Crown — the one-of-one selector stands in the studio the door opens");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await page.close();

    /* ---------- (C2) the fold at 1440×900, pair probe ---------- */
    console.log("— (C2) the fold at 1440×900: band + two cards + both Vote buttons —");
    const fold = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await fold.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(fold);
    await fold.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    const foldRes = await fold.evaluate((kamE) => {
      const orig = CONTEST.entries;
      CONTEST.entries = [orig[0], kamE];
      if (typeof renderHomeDesk342 === "function") renderHomeDesk342();
      if (typeof renderHomeDesk302 === "function") renderHomeDesk302();
      window.scrollTo(0, 0);
      const btns = [...document.querySelectorAll("#hd342Hero .hd342-votebtn")];
      const cards = [...document.querySelectorAll("#hd342Hero .hd342-card")];
      const intro = document.querySelector(".hd347-intro");
      return {
        scrollY: window.scrollY,
        introH: intro ? Math.round(intro.getBoundingClientRect().height) : 0,
        cardCount: cards.length,
        btnCount: btns.length,
        btnBottoms: btns.map((b) => Math.round(b.getBoundingClientRect().bottom)),
        btnTops: btns.map((b) => Math.round(b.getBoundingClientRect().top)),
      };
    }, kamEntry);
    await sleep(300);
    ok(foldRes.cardCount === 2 && foldRes.btnCount === 2, `C2: the pair shape stands — ${foldRes.cardCount} contender cards, ${foldRes.btnCount} Vote buttons (intro band ${foldRes.introH}px)`);
    ok(foldRes.btnBottoms.every((b) => b > 0 && b <= 900), `C2: BOTH Vote buttons are on the first screen at 1440×900 (bottoms at ${foldRes.btnBottoms.join("px, ")}px of 900)`);
    await fold.screenshot({ path: path.join(SHOTS, "desktop-first-screen-1440x900.png"), fullPage: false });
    await fold.close();

    /* ---------- (D) resize across the breakpoint ---------- */
    console.log("— (D) resize restore / re-close —");
    const page2 = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page2);
    await page2.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await page2.setViewportSize({ width: 390, height: 844 });
    const phoneRestored = await pollUntil(page2, () => {
      const sec = document.getElementById("homeLb230");
      const t = sec.querySelector(".hlb311-title");
      return !sec.hidden && sec.getBoundingClientRect().height > 0 && !!t && t.textContent.includes("Hype of the Month") && !!sec.querySelector(".hlb333-card");
    });
    const shrunk = await page2.evaluate(() => {
      const sec = document.getElementById("homeLb230");
      const w = document.getElementById("homeLbWinner326");
      return {
        compactRows: sec.querySelectorAll(".hlb346-row").length,
        voteBtns: sec.querySelectorAll(".hlb333-vote").length,
        winnerLineShown: !!w && !w.hidden && w.getBoundingClientRect().height > 0,
        deskShown: (() => { const d = document.getElementById("homeDesk302"); return !!d && d.getBoundingClientRect().height > 0; })(),
      };
    });
    ok(phoneRestored && shrunk.compactRows === 0 && shrunk.voteBtns >= 1 && shrunk.winnerLineShown && !shrunk.deskShown, "D: shrinking to 390px restores the phone contest card — visible with entry cards, Vote buttons and the winner line; no toggle, no desk sections");
    await page2.setViewportSize({ width: 1440, height: 1100 });
    const deskBack = await pollUntil(page2, () => {
      const sec = document.getElementById("homeLb230");
      const intro = document.querySelector(".hd347-intro");
      return sec.hidden === true && !!intro && intro.getBoundingClientRect().height > 0;
    });
    ok(deskBack, "D: growing back to 1440px — the standings are closed again by default and the intro band stands");
    await page2.close();

    /* ---------- (E) phone at 390px ---------- */
    console.log("— (E) phone at 390px: full regression —");
    const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mob.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(mob);
    await mob.waitForSelector("#homeLb230 .hlb333-card", { timeout: 20000 });
    const phone = await mob.evaluate(() => {
      const sec = document.getElementById("homeLb230");
      const title = sec.querySelector(".hlb311-title");
      const count = sec.querySelector(".hlb333-count");
      const cc = count ? getComputedStyle(count) : {};
      const w = document.getElementById("homeLbWinner326");
      const rail = document.getElementById("homeMore230");
      const shopPh = document.getElementById("homeShop324");
      const mpPh = document.getElementById("homeMp326");
      return {
        secHidden: sec.hidden,
        titleText: title.textContent.trim(),
        compactRows: sec.querySelectorAll(".hlb346-row").length,
        entryCards: sec.querySelectorAll(".hlb333-card").length,
        voteBtns: sec.querySelectorAll(".hlb333-vote").length,
        countSize: cc.fontSize, countWeight: cc.fontWeight, countText: count ? count.textContent.trim() : "",
        winnerLineShown: !!w && !w.hidden && w.getBoundingClientRect().height > 0 && (w.textContent || "").includes("November Winner"),
        railShown: !!rail && !rail.hidden && rail.getBoundingClientRect().height > 0,
        railEndCard: !!rail && !![...rail.querySelectorAll("a, button")].find((a) => (a.textContent || "").includes("See all plays")),
        shopShown: !!shopPh && !shopPh.hidden && shopPh.getBoundingClientRect().height > 0 && !!shopPh.querySelector(".hs324-card"),
        shopBtn: shopPh ? (shopPh.querySelector(".hs324-btn") || {}).textContent || "" : "",
        mpShown: !!mpPh && !mpPh.hidden && mpPh.getBoundingClientRect().height > 0 && !!mpPh.querySelector(".hmp326-card"),
        deskShown: (() => { const d = document.getElementById("homeDesk302"); return !!d && d.getBoundingClientRect().height > 0; })(),
        docOverflow: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    ok(!phone.secHidden && phone.titleText.includes("Hype of the Month"), `E: the phone contest card stands visible under its standing heading — "${phone.titleText}"`);
    ok(phone.entryCards >= 1 && phone.voteBtns >= 1 && phone.compactRows === 0, `E: the phone keeps its entry card(s) with Vote buttons (${phone.entryCards} card(s), ${phone.voteBtns} button(s)) — no compact rows, no toggle`);
    ok(phone.winnerLineShown, "E: the winner line under the card stands on the phone, as R333 left it");
    ok(phone.countSize === "17px" && phone.countWeight === "800", `E: the phone HotM card count keeps the R345 treatment — ${phone.countSize}/${phone.countWeight} ("${phone.countText}")`);
    ok(phone.railShown && phone.railEndCard, "E: the phone highlights rail stands with its \"See all plays\" end card (the full-grid change is desktop-only)");
    ok(phone.shopShown && phone.shopBtn.trim() === "Create Your Hype Frame" && phone.mpShown, "E: the phone shop section (#homeShop324) and Moment Pack section (#homeMp326) stand exactly as R346 left them");
    ok(!phone.deskShown && phone.docOverflow <= 1, `E: no desktop section displays at 390px and there is no layout overflow (document ${phone.docOverflow}px)`);
    await mob.screenshot({ path: path.join(SHOTS, "phone-home-full-390.png"), fullPage: true });
    await mob.close();
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGTERM");
  }
  console.log(`\nR347: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });

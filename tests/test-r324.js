/* Round 324 test — Emil's confirmed homepage mapping
   (2026-12-05): (1) the hero sound pill shrinks to a
   compact icon-only button; (2) the homepage Hype of the
   Month card (phone + desktop) becomes a LIVE RACE
   PREVIEW — purpose line, the current month's top three
   with this-month counts, a "Vote for This Month's
   Winner" button onto the Leaderboard view's This Month
   tab, and the Hall of Fame BELOW the race — the R296
   homepage flip and the card's tabs are retired, the
   standalone Leaderboard view is untouched; (3) the
   phone More Plays row mixes sports by rule (play 71,
   then the highest-ranked non-baseball play, then the
   pool's order) — the desktop grid is NOT reordered;
   (4) a compact Hype Frame section replaces the merch
   pair directly below the race (one merch block in the
   phone flow; the desk card keeps the desktop slot with
   the same button label).
   Fixture PINNED to the 2026-12-02 nightly (the
   test-r299 rule); boot B uses the 2026-12-03 nightly
   for the champion-standing state (the test-r312
   precedent) — the state where the R296 flip used to
   fire. Rig mirrors test-r320's env. NOTE the pinned
   fixture is PRE-crowning: December holds play 79 alone
   (1 entry, 1 vote) and no play carries a monthly crown,
   so the fame block's crown chip is asserted on boot B,
   where the real Dec 2 crowning stands. The Dec-2 pool
   for the More Plays row legitimately contains play 75
   (the hero features the contest leader, Charlotte), so
   the rule's outcome there is [71, 51, 75]; the brief's
   [71, 51, 66] is the same rule where 75 is out of the
   pool — asserted on boot B and as a unit on synthetic
   pools. Run from the hosting tree root: node test-r324.js
   →326 REPAIRS (2026-12-05, annotate-only): Round 326 gave
   the card THIN modes (1 entry → featured, 0 → empty;
   test-r326 owns those asserts), retired the hero stakes
   line for the on-video watch label, removed the gold
   link under the phone frame, and set the Moment Pack
   block between the shop section and the board. This
   suite's race asserts now DRIVE the card to two entries
   in-page (a 0-vote second entry, so the race order and
   pills read as before) and assert the R324 shape there;
   the hero geometry asserts the label that replaced the
   stakes line; the shop→board joint is measured as its
   two ≤40px sub-joints; the hero guard's poll window is
   lengthened (the V3 encode starves under parallel load —
   a rig-timing repair, not an app change).
   →329 REPAIRS (2026-12-06, annotate-only): Round 329
   changed the Highlights lead rule — Marco's play 77
   leads now (homeMoreOrder329), play 71 returns to its
   standing-order place, and the DESKTOP Watch grid takes
   the same rule (it was R324's explicit non-goal). This
   suite's order asserts follow: units re-derived under
   the new lead, boot A row [77, 51, 75], boot B row
   [77, 51, 71], desktop grid [77, 51, 75, 71]. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY_A = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-02");
const NIGHTLY_B = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-03");
const OWNER = "r324-owner-token";
const PURPOSE = "Watch the plays and vote for your favorite. The play with the most votes earns a homepage feature and HighlightHype swag."; // →335 REPAIR: Emil's replacement invitation copy, verbatim (Round 335 item 4)
const STAKES = "Last inning. 2 outs. The walk-off that sent them to the playoffs."; /* →326: retired copy — kept as the record of what the label replaced */
let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function get(base, p) {
  return new Promise((resolve, reject) => {
    const req = http.request(base + p, { method: "GET" }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString("utf8") }));
    });
    req.on("error", reject); req.end();
  });
}
function boot(nightly, port) {
  /* HH_TMPBASE: workspace-backed scratch when /tmp is too small for two
     fixture copies plus hero encodes (the test-r318 precedent). */
  const tmpBase = process.env.HH_TMPBASE || os.tmpdir();
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r324-"));
  fs.cpSync(nightly, tmpRoot, { recursive: true });
  const state = { tmpRoot, log: "", child: null, base: `http://127.0.0.1:${port}` };
  state.child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r324-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  state.child.stdout.on("data", (d) => { state.log += d; });
  state.child.stderr.on("data", (d) => { state.log += d; });
  return state;
}
async function waitUp(state) { for (let i = 0; i < 90; i++) { try { const h = await get(state.base, "/api/health"); if (h.status === 200) return true; } catch {} await sleep(500); } return false; }
async function stop(state) { if (state.child) { try { state.child.kill("SIGKILL"); } catch {} state.child = null; await sleep(400); } if (state.tmpRoot) { try { fs.rmSync(state.tmpRoot, { recursive: true, force: true }); } catch {} } }

try {
  if (!fs.existsSync(path.join(NIGHTLY_A, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY_A);

  /* ---------- (0) statics ---------- */
  console.log("— (0) statics —");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  ok(index.includes("styles.css?v=336") && index.includes("app.js?v=336"), "pins are v324");
  ok(!index.includes('id="homeLbTabMonth230"') && !index.includes('id="homeLbTabFame230"'), "(2) the homepage card's tabs are gone from the markup");
  ok(index.indexOf("vote-purpose320") > -1 && index.indexOf("vote-purpose320") < index.indexOf('id="homeLbRows230"'), "(2) the purpose line sits above the rows host in the card");
  ok(index.includes("Vote for This Month's Winner") && index.includes('onclick="homeLbVote324()"'), "(2) the Vote button carries the new label and door");
  ok(!index.includes('id="homePair311"') && !index.includes("hp311-"), "(4) the merch pair markup is gone");
  ok(index.includes('id="homeShop324"') && index.includes("Shop Hype Frame") && index.includes("Hype Frame hoodie — $110 · Made to order"), "(4) the compact Hype Frame section is in with the established price line");
  ok(index.indexOf('id="homeLb230"') < index.indexOf('id="homeShop324"') && index.indexOf('id="homeShop324"') < index.indexOf('id="deck"'), "(4) the shop section sits directly below the leaderboard section in the flow");
  ok(!appJs.includes("hero-snd-lab") && !appJs.includes(">Sound</span>"), "(1) the sound button renders no visible label");
  ok(appJs.includes("homeMoreOrder329") && appJs.includes("hlb324-fame") && appJs.includes("homeLbVote324"), "(2)(3) app.js carries the race structure, the vote door and the row ordering rule (→329: homeMoreOrder329 — Marco's 77 leads)")
  ok(!appJs.includes("entries296"), "(2) the R296 homepage flip computation is retired");
  ok(css.includes(".hero-snd323{") && css.includes("width:44px;height:44px"), "(1) the sound button is a 44px circle");
  ok(css.includes("max-width:calc(100% - 64px)"), "(1) the phone hero's bottom-left overlay clears the icon (64px reserve) — →326: the reserve now belongs to the watch label that replaced the stakes line");
  ok(css.includes(".hlb324-fame-head") && css.includes(".hs324-card") && css.includes(".hd302-vote324"), "(2)(4) styles carry the fame head, the shop card and the desk vote button");

  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

  /* ================= Boot A — pinned 2026-12-02 fixture ================= */
  const A = boot(NIGHTLY_A, 9024);
  try {
    ok(await waitUp(A), "boot A (2026-12-02 fixture) comes up");
    /* The hero stage encodes play 75's renditions at boot (the r323
       suite polls the same way) — poll until they land. */
    let p75 = null;
    for (let i = 0; i < 170 && !p75; i++) {
      try {
        const hl = await get(A.base, "/api/highlights");
        const cand = (JSON.parse(hl.body).highlights || []).find((h) => h.id === 75);
        if (cand && cand.hero_url && cand.hero_url_m) p75 = cand;
      } catch {}
      if (!p75) await new Promise((r) => setTimeout(r, 3000));
    }
    ok(!!p75, "guard: play 75's hero renditions still serve (server untouched this round)");

    /* ---------- phone: joints, then structure ---------- */
    const ctxP = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctxP.newPage();
    page.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
    await page.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && !!document.querySelector("#homeLbRows230 .hlb326-feat, #homeLbRows230 .fame-row"), null, { timeout: 30000 });
    await sleep(1200);

    const joints = await page.evaluate(() => {
      const box = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY }; };
      const J = { heroSec: box("#homeHero309"), moreHead: box("#homeMore230 .hm230-head"), firstTile: box("#homeMoreGrid230 .hm230-tile"), lbCard: box("#homeLb230 .hlb311-card"), shopCard: box("#homeShop324 .hs324-card"), mpCard: box("#homeMp326 .hmp326-card"), board: box("#plays"), battleBody: box("#homeBattleBody230"), trust: box(".trust.view-home"), footer: box("footer") };
      const gap = (a, b) => (a && b) ? Math.round(b.top - a.bottom) : null;
      return { J, heroToHead: gap(J.heroSec, J.moreHead), headToTiles: gap(J.moreHead, J.firstTile), tilesToCard: gap(J.firstTile, J.lbCard), cardToShop: gap(J.lbCard, J.shopCard), shopToMp: gap(J.shopCard, J.mpCard), mpToBoard: gap(J.mpCard, J.board), battleToTrust: gap(J.battleBody, J.trust), trustToFooter: gap(J.trust, J.footer) };
    });
    console.log("  joints @390px:", JSON.stringify({ heroToHead: joints.heroToHead, headToTiles: joints.headToTiles, tilesToCard: joints.tilesToCard, cardToShop: joints.cardToShop, shopToMp: joints.shopToMp, mpToBoard: joints.mpToBoard, battleToTrust: joints.battleToTrust, trustToFooter: joints.trustToFooter }));
    ok(joints.heroToHead !== null && joints.heroToHead <= 40 && joints.heroToHead >= 26, `joint hero → More Plays head ${joints.heroToHead}px (R312 rhythm)`);
    ok(joints.headToTiles !== null && joints.headToTiles <= 40, `joint head → tiles ${joints.headToTiles}px ≤40`);
    ok(joints.tilesToCard !== null && joints.tilesToCard <= 40 && joints.tilesToCard >= 26, `joint tiles → HotM card ${joints.tilesToCard}px (R312 rhythm)`);
    ok(joints.cardToShop !== null && joints.cardToShop <= 40, `joint HotM card → shop card ${joints.cardToShop}px ≤40 (the pair's slot, the pair's pads)`);
    ok(joints.shopToMp !== null && joints.shopToMp <= 40 && joints.mpToBoard !== null && joints.mpToBoard <= 40, `→326: the Moment Pack block sits in the old shop→board joint — both sub-joints hold ≤40 (shop→pack ${joints.shopToMp}px, pack→board ${joints.mpToBoard}px)`);
    ok(joints.battleToTrust !== null && joints.battleToTrust <= 40, `joint battle → brand band ${joints.battleToTrust}px ≤40`);
    ok(joints.trustToFooter !== null && joints.trustToFooter <= 40, `joint brand band → footer ${joints.trustToFooter}px ≤40`);

    /* ---------- (2) the phone card ---------- */
    console.log("— (2) phone HotM card —");
    /* →326: natively the fixture's single entry renders the
       FEATURED mode now (test-r326 owns its asserts); this
       suite's subject is the RACE shape, so the card is
       driven to two entries first — a 0-vote second entry,
       keeping December's own row first with its real count. */
    const native326 = await page.evaluate(() => ({ feat: !!document.querySelector("#homeLbRows230 .hlb326-feat"), voteHidden: document.querySelector("#homeLbVote311").hidden }));
    ok(native326.feat === true && native326.voteHidden === true, "→326: natively the card stands in featured mode (one entry) and the race Vote door stands down");
    await page.evaluate(() => {
      const e71 = { ...ALL_PLAYS.find((p) => p.id === 71), voteCount: 0, hasVoted: false };
      CONTEST.entries = [CONTEST.entries[0], e71];
      renderHomeLb230();
    });
    await sleep(400);
    const card = await page.evaluate(() => {
      const cardEl = document.querySelector("#homeLb230 .hlb311-card");
      const purpose = cardEl.querySelector(".vote-purpose320");
      const rowsHost = document.querySelector("#homeLbRows230");
      const race = rowsHost.querySelector(".hlb324-race"), fame = rowsHost.querySelector(".hlb324-fame");
      const rowIds = (host) => [...host.querySelectorAll(".fame-row")].map((r) => Number(r.dataset.tileId));
      const raceRow = race.querySelector(".fame-row");
      return {
        purpose: purpose ? purpose.textContent.trim() : null,
        purposeBeforeRows: !!(purpose && rowsHost && (purpose.compareDocumentPosition(rowsHost) & Node.DOCUMENT_POSITION_FOLLOWING)),
        month: document.querySelector("#homeLbMonth311").textContent.trim(),
        tabs: !!cardEl.querySelector("#homeLbTabMonth230, #homeLbTabFame230"),
        raceIds: rowIds(race), fameIds: rowIds(fame),
        racePill: raceRow ? raceRow.querySelector(".fame-votes-pill134").textContent.replace(/\s+/g, " ").trim() : null,
        raceTitle: raceRow ? raceRow.querySelector("h4").textContent.replace(/\s+/g, " ").trim() : null,
        fameHead: fame.querySelector(".hlb324-fame-head") ? fame.querySelector(".hlb324-fame-head").textContent.trim() : null,
        fameBeforeRace: !!(fame && race && (fame.compareDocumentPosition(race) & Node.DOCUMENT_POSITION_FOLLOWING)),
        crownInFame: !!fame.querySelector(".fame-crown297"),
        tabState: typeof homeLbTab230 !== "undefined" ? homeLbTab230 : null,
        voteBtn: document.querySelector("#homeLbVote311").textContent.trim(),
      };
    });
    ok(card.purpose === PURPOSE, "(2) the card carries the vote-purpose line verbatim");
    ok(card.purposeBeforeRows, "(2) the purpose line renders above the rows");
    ok(card.month === "December", `(2) the card's month line names the current month (got "${card.month}")`);
    ok(card.tabs === false, "(2) no tab buttons render in the card");
    ok(JSON.stringify(card.raceIds) === JSON.stringify([79, 71]), `(2) the race shows the month's entries in race order — December's play 79 first, the driven second entry behind it (got ${JSON.stringify(card.raceIds)}; →326 drive, see the section note)`);
    ok(/1 vote/.test(card.racePill || ""), `(2) the race row's count is THIS month's (pill "${card.racePill}")`);
    ok((card.raceTitle || "").startsWith("Charlotte"), `(2) the race row leads with the athlete ("${card.raceTitle}")`);
    ok(card.fameHead === "Hall of Fame", "(2) the Hall of Fame block carries its own heading");
    ok(JSON.stringify(card.fameIds) === JSON.stringify([75, 71, 66]), `(2) the fame block shows the all-time top three (got ${JSON.stringify(card.fameIds)})`);
    ok(card.fameBeforeRace === false, "(2) DOM order: the Hall of Fame renders BELOW the race");
    ok(card.crownInFame === false, "(2) fixture honesty: pre-crowning, no crown chip renders (boot B asserts the chip)");
    ok(card.tabState === "month", "(2) homeLbTab230 stays on month — no flip on a thin month");
    ok(card.voteBtn === "Vote for This Month's Winner", "(2) the Vote button label is exact");

    /* ---------- (3) the phone row ---------- */
    console.log("— (3) More Plays row —");
    const row = await page.evaluate(() => {
      const tiles = [...document.querySelectorAll("#homeMoreGrid230 .hm230-tile")].map((t) => { const m = /homeOpenPlay232\((\d+)\)/.exec(t.querySelector(".hm230-media").getAttribute("onclick") || ""); return m ? Number(m[1]) : null; });
      const byId = (id) => ALL_PLAYS.find((p) => p.id === id);
      /* rebuild the pool the way renderHomeMore230 does and
         run the rule over it, live in the page */
      const entries = CONTEST.entries || []; const feat = entries.length ? entries[0] : null;
      let daily = null; try { daily = d100 ? d100.daily : null; } catch (e) {}
      const excluded = []; if (feat) excluded.push(feat);
      if (daily && daily.available) { if (daily.a) excluded.push(daily.a); if (daily.b) excluded.push(daily.b); }
      let heroFeat = null; try { heroFeat = hd302Featured(); } catch (e) {}
      const pool = ALL_PLAYS.filter((h) => !(heroFeat && Number(h.id) === Number(heroFeat.id)) && !excluded.some((x) => homeSameAthlete230(x, h)));
      const expected = homeMoreOrder329(pool).slice(0, 3).map((h) => h.id);
      const unit = (arr) => homeMoreOrder329(arr.map((id) => { const p = byId(id); return p || { id, sport: "baseball" }; })).map((h) => h.id);
      return { tiles, expected, sports: tiles.map((id) => (byId(id) || {}).sport), u1: unit([71, 66, 51]), u2: unit([75, 71, 66, 51]), u3: unit([66, 75]), u4: unit([71, 77, 51]) };
    });
    ok(JSON.stringify(row.u1) === JSON.stringify([51, 71, 66]), `(3) unit: pool [71,66,51] orders to [51,71,66] — no 77 in the pool, so the non-baseball slot leads and 71 keeps its standing place (got ${JSON.stringify(row.u1)})`);
    ok(JSON.stringify(row.u2) === JSON.stringify([51, 75, 71, 66]), `(3) unit: pool [75,71,66,51] orders to [51,75,71,66] (got ${JSON.stringify(row.u2)})`);
    ok(JSON.stringify(row.u3) === JSON.stringify([66, 75]), `(3) unit: an all-baseball pool without 77 keeps its order (got ${JSON.stringify(row.u3)})`);
    ok(JSON.stringify(row.u4) === JSON.stringify([77, 51, 71]), `(3) unit: →329 — pool [71,77,51] orders to [77,51,71]: Marco leads, Juliana's non-baseball slot follows, 71 stands in order (got ${JSON.stringify(row.u4)})`);
    ok(JSON.stringify(row.tiles) === JSON.stringify(row.expected), `(3) the live row matches the rule over the live pool (tiles ${JSON.stringify(row.tiles)}, expected ${JSON.stringify(row.expected)})`);
    ok(row.tiles[0] === 77 && row.tiles[1] === 51, `(3) →329: the row leads Marco's 40-Yard Run, then Juliana's softball play (got ${JSON.stringify(row.tiles)} — the Dec-2 pool holds play 75, so slot three is 75; boot B asserts [77,51,71])`);
    ok(row.sports[0] === "football" && row.sports[1] !== "baseball", `(3) the first two tiles mix sports (${JSON.stringify(row.sports)})`);

    /* ---------- (1) the sound icon ---------- */
    console.log("— (1) sound icon + stakes geometry —");
    const snd = await page.evaluate(() => {
      const b = document.querySelector("#hm309Hero .hero-snd323");
      const v = document.querySelector("#hm309Hero .hd306-video");
      const r = b.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), text: b.textContent.trim(), muted: v.muted, aria: b.getAttribute("aria-label") };
    });
    ok(snd.w >= 40 && snd.h >= 40 && snd.w <= 50 && snd.h <= 50, `(1) the phone sound button is a compact ≥40px target (${snd.w}x${snd.h} — the R323 pill measured 119 wide)`);
    ok(snd.text === "", "(1) the button shows no visible text");
    ok(snd.muted === true && snd.aria === "Play the hero with sound", "(1) it starts muted with its accessible name");
    await page.locator("#hm309Hero .hero-snd323").click();
    const snd1 = await page.evaluate(() => ({ muted: document.querySelector("#hm309Hero .hd306-video").muted, aria: document.querySelector("#hm309Hero .hero-snd323").getAttribute("aria-label") }));
    ok(snd1.muted === false && snd1.aria === "Mute the hero sound", "(1) the first tap unmutes; the accessible name flips with the state");
    await page.locator("#hm309Hero .hero-snd323").click();
    const snd2 = await page.evaluate(() => document.querySelector("#hm309Hero .hd306-video").muted);
    ok(snd2 === true, "(1) the second tap re-mutes");
    /* →326: the stakes line is retired — the geometry now
       guards the on-video WATCH LABEL that replaced it
       (same disjointness rule against the sound icon),
       built from the play-75 builder output injected at
       phone width (the fixture's live hero is Charlotte). */
    const geo = await page.evaluate(() => {
      const p = ALL_PLAYS.find((h) => h.id === 75);
      const host = document.createElement("div");
      host.className = "hm309-hero";
      host.style.cssText = "position:fixed;left:0;top:0;width:390px;z-index:9999;background:#000";
      host.innerHTML = hm311HeroHtml(p);
      document.body.appendChild(host);
      const lab = host.querySelector(".hero-watch326");
      const s = lab.getBoundingClientRect();
      const b = host.querySelector(".hero-snd323").getBoundingClientRect();
      const out = { labelText: lab.textContent.trim(), stakesGone: !host.querySelector(".hero-stakes323"), overlap: !(s.right <= b.left + 1 || b.right <= s.left + 1 || s.bottom <= b.top + 1 || b.bottom <= s.top + 1), labelRight: Math.round(s.right), btnLeft: Math.round(b.left) };
      host.remove();
      return out;
    });
    ok(geo.labelText === "Watch Kameron’s Walk-Off", "→326: play 75's hero carries the watch label with the retired link's exact line");
    ok(geo.stakesGone === true && geo.overlap === false, `→326: no stakes chip, and at 390px the label and the icon do not overlap (label right edge ${geo.labelRight}, icon left edge ${geo.btnLeft})`);
    const guards = await page.evaluate(() => ({ introHidden: document.querySelector("#homeIntro265").hidden, linkGone: !document.querySelector(".hm314-link"), label: (document.querySelector("#homeHero309 .hero-watch326") || { textContent: "" }).textContent.replace(/\s+/g, " ").trim() }));
    ok(guards.introHidden === true, "guard R310: a fresh load lands on the homepage (intro closed)");
    ok(guards.linkGone === true && /Watch Charlotte’s Highlight/.test(guards.label), `→326: the gold link under the hero is retired — its line rides the video as the label ("${guards.label}")`);

    /* ---------- (2) the Vote button door (fresh page) ---------- */
    const ctxV = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageV = await ctxV.newPage();
    await pageV.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await pageV.waitForFunction(() => document.querySelector("#homeLbVote311") && typeof CONTEST !== "undefined" && CONTEST.period === "2026-12", null, { timeout: 30000 });
    /* →326: the Vote door stands down in featured mode —
       drive the card to two entries so the door stands. */
    await pageV.evaluate(() => {
      const e71 = { ...ALL_PLAYS.find((p) => p.id === 71), voteCount: 0, hasVoted: false };
      CONTEST.entries = [CONTEST.entries[0], e71];
      renderHomeLb230();
    });
    await pageV.waitForFunction(() => { const b = document.querySelector("#homeLbVote311"); return b && !b.hidden; }, null, { timeout: 10000 });
    await pageV.click("#homeLbVote311");
    await sleep(900);
    const vote = await pageV.evaluate(() => ({ view: typeof currentView !== "undefined" ? currentView : null, sub: typeof monthSub !== "undefined" ? monthSub : null, monthHidden: document.querySelector("#viewMonth").hidden, allHidden: document.querySelector("#viewAll").hidden }));
    ok(vote.view === "month" && vote.sub === "month" && vote.monthHidden === false && vote.allHidden === true, `(2) the Vote button lands on the Leaderboard view's This Month tab (view ${vote.view}, sub ${vote.sub})`);
    await ctxV.close();

    /* ---------- (4) the shop section (fresh page) ---------- */
    const ctxS = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageS = await ctxS.newPage();
    await pageS.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await pageS.waitForFunction(() => { const s = document.querySelector("#homeShop324"); return s && !s.hidden; }, null, { timeout: 30000 });
    await sleep(600);
    const shop = await pageS.evaluate(() => {
      const sec = document.querySelector("#homeShop324"), lb = document.querySelector("#homeLb230");
      const vis = (el) => !!el && el.checkVisibility();
      return {
        pairGone: !document.querySelector("#homePair311"),
        visible: vis(sec),
        afterLb: !!(lb.compareDocumentPosition(sec) & Node.DOCUMENT_POSITION_FOLLOWING),
        btn: sec.querySelector(".hs324-btn").textContent.trim(),
        line: sec.querySelector(".hs324-line").textContent.trim(),
        img: sec.querySelector(".hs324-img").getAttribute("src"),
        teaserVisible: vis(document.querySelector("#merchTeaser125")),
      };
    });
    ok(shop.pairGone === true, "(4) the merch pair section is gone from the page");
    ok(shop.visible === true && shop.afterLb === true, "(4) the shop section renders directly below the Hype of the Month section");
    ok(shop.btn === "Shop Hype Frame" && shop.line === "Hype Frame hoodie — $110 · Made to order" && shop.img === "/hf-hoodie-kameron272.jpg", "(4) one real play as the product, the established price line, the Shop Hype Frame button");
    ok(shop.teaserVisible === false, "(4) exactly one merch block is visible at phone width (the teaser stands down, as it did for the pair)");
    await pageS.locator("#homeShop324 .hs324-btn").click();
    await sleep(1200);
    const studio = await pageS.evaluate(() => { const st = document.querySelector("#hfStudio"); return { exists: !!st, visible: !!st && st.checkVisibility(), seed: typeof hfState !== "undefined" && hfState.play ? hfState.play.id : null }; });
    ok(studio.exists && studio.visible, "(4) the Shop Hype Frame button opens the Hype Frame studio");
    ok(studio.seed === 75, `(4) the studio opens on the Kameron sample (seed play ${studio.seed})`);
    await ctxS.close();
    await ctxP.close();

    /* ---------- desktop: card, grid, hero ---------- */
    console.log("— desktop —");
    const ctxD = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pageD = await ctxD.newPage();
    pageD.on("pageerror", (e) => console.log("  [pageerror:desk]", String(e).slice(0, 200)));
    await pageD.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await pageD.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && !!document.querySelector("#hd302Lb .hd326-feat, #hd302Lb .hd302-row"), null, { timeout: 30000 });
    await sleep(1000);
    /* →326: drive the desktop card to race mode (two
       entries) — its native state here is featured. */
    await pageD.evaluate(() => {
      const e71 = { ...ALL_PLAYS.find((p) => p.id === 71), voteCount: 0, hasVoted: false };
      CONTEST.entries = [CONTEST.entries[0], e71];
      renderHomeDesk302();
    });
    await sleep(400);
    const desk = await pageD.evaluate(() => {
      const lb = document.querySelector("#hd302Lb");
      const raceIds = [...lb.querySelectorAll(".hd324-race .hd302-row")].map((r) => { const m = /hd302OpenPlay\((\d+)/.exec(r.querySelector(".hd302-thumb").getAttribute("onclick") || ""); return m ? Number(m[1]) : null; });
      const fameIds = [...lb.querySelectorAll(".hd324-fame .hd302-row")].map((r) => { const m = /hd302OpenPlay\((\d+)/.exec(r.querySelector(".hd302-thumb").getAttribute("onclick") || ""); return m ? Number(m[1]) : null; });
      const raceRow = lb.querySelector(".hd324-race .hd302-row");
      const gridIds = [...document.querySelectorAll("#hd302WatchGrid .hd302-tile")].map((t) => { const m = /homeOpenPlay232\((\d+)\)/.exec(t.querySelector(".hd302-tile-media").getAttribute("onclick") || ""); return m ? Number(m[1]) : null; });
      const b = document.querySelector("#hd302Hero .hero-snd323");
      const br = b.getBoundingClientRect();
      return {
        purpose: lb.querySelector(".vote-purpose320") ? lb.querySelector(".vote-purpose320").textContent.trim() : null,
        tabs: lb.querySelectorAll(".hd302-lb-tab").length,
        raceIds, fameIds,
        racePill: raceRow ? raceRow.querySelector(".hd302-votepill").textContent.replace(/\s+/g, " ").trim() : null,
        raceName: raceRow ? raceRow.querySelector(".hd302-name").textContent.trim() : null,
        raceTitle: raceRow ? raceRow.querySelector(".hd302-rowtitle324").textContent.trim() : null,
        fameHead: lb.querySelector(".hd302-fame-head324") ? lb.querySelector(".hd302-fame-head324").textContent.trim() : null,
        voteBtn: lb.querySelector(".hd302-vote324") ? lb.querySelector(".hd302-vote324").textContent.trim() : null,
        gridIds,
        sndW: Math.round(br.width), sndH: Math.round(br.height), sndText: b.textContent.trim(),
        shopDisp: getComputedStyle(document.querySelector("#homeShop324")).display,
        hfBtn: document.querySelector(".hd302-hf-btn").textContent.replace(/\s+/g, " ").trim(),
      };
    });
    ok(desk.purpose === PURPOSE && desk.tabs === 0, "(2) desktop card: purpose line present, tabs retired");
    ok(JSON.stringify(desk.raceIds) === JSON.stringify([79, 71]) && /1 vote/.test(desk.racePill || ""), `(2) desktop race: December's play 79 first with its month count, the driven entry behind it (pill "${desk.racePill}"; →326 drive)`);
    ok(desk.raceName === "Charlotte" && (desk.raceTitle || "").length > 0, `(2) desktop race row names athlete + play ("${desk.raceName}" · "${desk.raceTitle}")`);
    ok(desk.fameHead === "Hall of Fame" && JSON.stringify(desk.fameIds) === JSON.stringify([75, 71, 66]), `(2) desktop fame block below the race, all-time top three (got ${JSON.stringify(desk.fameIds)})`);
    ok(desk.voteBtn === "Vote for This Month's Winner", "(2) the desktop card carries the same Vote button");
    ok(JSON.stringify(desk.gridIds) === JSON.stringify([77, 51, 75, 71]), `(3) →329: the DESKTOP Watch grid takes the same lead rule — Marco, Juliana, then the standing order (75, 71) (got ${JSON.stringify(desk.gridIds)}; R324 asserted this grid unchanged at [75,71,66,51])`);
    ok(desk.sndW >= 40 && desk.sndH >= 40 && desk.sndW <= 50 && desk.sndText === "", `(1) the desktop sound button is the same compact icon (${desk.sndW}x${desk.sndH}, no text)`);
    ok(desk.shopDisp === "none" && desk.hfBtn.startsWith("Shop Hype Frame"), `(4) desktop: the phone shop section stands down; the desk Hype Frame card carries the Shop Hype Frame door ("${desk.hfBtn}")`);
    await pageD.locator("#hd302Hero .hero-snd323").click();
    const dMuted = await pageD.evaluate(() => document.querySelector("#hd302Hero .hd306-video").muted);
    ok(dMuted === false, "(1) desktop hero: the icon tap unmutes");
    await pageD.locator("#hd302Hero .hero-snd323").click();
    const dMuted2 = await pageD.evaluate(() => document.querySelector("#hd302Hero .hd306-video").muted);
    ok(dMuted2 === true, "(1) desktop hero: the second tap re-mutes");
    await ctxD.close();
  } finally { await stop(A); }

  /* ================= Boot B — 2026-12-03 fixture (champion standing) ================= */
  if (fs.existsSync(path.join(NIGHTLY_B, "highlighthype.db"))) {
    const B = boot(NIGHTLY_B, 9025);
    try {
      ok(await waitUp(B), "boot B (2026-12-03 fixture, champion standing) comes up");
      const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const pageB = await ctxB.newPage();
      pageB.on("pageerror", (e) => console.log("  [pageerror:phoneB]", String(e).slice(0, 200)));
      await pageB.goto(B.base + "/", { waitUntil: "domcontentloaded" });
      await pageB.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && !!document.querySelector("#homeLbRows230 .hlb326-feat, #homeLbRows230 .fame-row"), null, { timeout: 30000 });
      await sleep(1200);
      /* →326: December still holds one entry on boot B —
         the card stands featured; drive it to race mode
         for this suite's race + fame asserts. The winner
         link the thin modes carry is test-r326's subject. */
      await pageB.evaluate(() => {
        const e71 = { ...ALL_PLAYS.find((p) => p.id === 71), voteCount: 0, hasVoted: false };
        CONTEST.entries = [CONTEST.entries[0], e71];
        renderHomeLb230();
      });
      await sleep(400);
      const b = await pageB.evaluate(() => {
        const rowsHost = document.querySelector("#homeLbRows230");
        const race = rowsHost.querySelector(".hlb324-race"), fame = rowsHost.querySelector(".hlb324-fame");
        const ids = (host) => [...host.querySelectorAll(".fame-row")].map((r) => Number(r.dataset.tileId));
        const tiles = [...document.querySelectorAll("#homeMoreGrid230 .hm230-tile")].map((t) => { const m = /homeOpenPlay232\((\d+)\)/.exec(t.querySelector(".hm230-media").getAttribute("onclick") || ""); return m ? Number(m[1]) : null; });
        return { tabState: homeLbTab230, raceIds: ids(race), fameIds: ids(fame), crownChip: !!fame.querySelector(".fame-crown297"), tiles, champ: typeof hd302Champion === "function" ? (hd302Champion() || {}).id : null };
      });
      ok(b.champ === 75, `boot B state: play 75 stands as the crowned champion (got ${b.champ})`);
      ok(b.tabState === "month", "(2) R296 RETIRED: with a champion standing and December at 1 entry, the homepage tab state stays on month — the flip no longer fires");
      ok(JSON.stringify(b.raceIds) === JSON.stringify([79, 71]), `(2) boot B: the race still presents first — December's play 79, then the driven entry (got ${JSON.stringify(b.raceIds)}; →326 drive)`);
      ok(b.fameIds[0] === 75 && b.crownChip === true, "(2) boot B: the champion leads the Hall of Fame block below, crown chip rendered");
      ok(JSON.stringify(b.tiles) === JSON.stringify([77, 51, 71]), `(3) boot B: the row is [77, 51, 71] — Marco, Juliana (softball), then Nicholas in his standing-order place (got ${JSON.stringify(b.tiles)}; →329 lead)`);
      await ctxB.close();
    } finally { await stop(B); }
  } else {
    console.log("  (boot B skipped — the 2026-12-03 nightly is not in the retention window)");
  }

  await browser.close();
  console.log(`\ntest-r324: ${pass} passed, ${fail} failed`);
  if (fail) process.exitCode = 1;
} catch (e) {
  console.log("test-r324 ERROR:", e && e.message ? e.message : e);
  process.exitCode = 1;
}

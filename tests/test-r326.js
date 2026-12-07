/* Round 326 test — Emil's second homepage round
   (2026-12-05): (1) the hero's stakes line is replaced by
   a tappable "Watch Kameron's Walk-Off" label on the
   video and the gold link under the phone frame is gone
   (the desktop slide keeps its in-body gold button as its
   on-video label; its stakes chip is gone too); (2) the
   Hype of the Month card gains THIN modes — exactly one
   current-month entry → a FEATURED block (bigger poster,
   title, "first entry · n votes", Watch Play + Vote, no
   rank numeral, no Hall of Fame block), zero entries →
   an empty state, 2+ → the Round 324 race shape byte for
   byte — and a winner link ("🏆 November Winner · Watch
   Kameron's Walk-Off →") renders under the card in the
   thin modes when a crowned winner stands; (3) the
   Moment Pack cards return to the homepage under the
   shop section (phone) and under the desk Hype Frame row
   (desktop) — four designs + the black-backdrop Crown on
   the standing Pack door; (4) the Round 9 last-winner
   strip is removed (element + render); (5) the battle
   teaser's name/title labels stack inside the name bar
   instead of overlapping; (6) the hero sound button is
   MEASURED at phone width (44×44, exactly one glyph per
   state) — the round changes it only if the defect
   reproduces.
   Fixture PINNED to the 2026-12-02 nightly (pre-crowning:
   December holds play 79 alone — featured mode is the
   native state — and NO winner stands, so the winner
   link's omission is asserted there and its rendering is
   asserted by an in-page crown drive + boot B); boot B
   uses the 2026-12-03 nightly, where the real Dec 2
   crowning stands (play 75, November) and December still
   holds play 79 alone. The 0-entry and 2+-entry modes are
   asserted by in-page CONTEST drives (the test-r232/r240
   renderer-drive precedent). Rig mirrors test-r324's env.
   Run from the hosting tree root: node test-r326.js
   →329 REPAIRS (2026-12-06, annotate-only): Round 329
   replaced the under-card winner link with the Hall of
   Fame invitation ("🏆 Check Out the Hall of Fame →",
   homeFameLinkHtml329) landing on the Leaderboard view's
   Hall of Fame tab, and removed the dynamic winner
   builder (homeWinner326/homeWinnerLinkHtml326). This
   suite's link text + tap asserts follow; the render
   conditions (thin modes + a standing champion) are
   unchanged.
   →333 REPAIRS (2026-12-06, annotate-only): Round 333
   rebuilt the card around the entry-card component
   (homeHotmHtml333 / hd333HotmHtml): the featured block
   is .hlb333-feat / .hd333-feat with the count as its
   own element (the meta line no longer carries it), the
   still is the watch door (no Watch Play button), the
   2-entry mode is the PAIR (two cards, no in-card Hall
   of Fame block, the card's Vote door stands down in
   every mode), and the under-card line is the WINNER
   line again — the R326 line verbatim — rendering in
   EVERY mode and opening the winning play in the feed
   (the R329 fame-tab landing is retired with the fame
   door). This suite's selectors, mode asserts and tap
   assert follow.
   →335 REPAIRS (2026-12-06, annotate-only): Round 335
   replaced the invitation line (the PURPOSE constant
   below is Emil's verbatim text now) and the card's
   footer link label ("View December standings →",
   replacing the counted "View All {N} … Entries →") —
   the desktop PAIR assert follows the label. Badges
   also became vote-derived competition ranks in R335;
   this suite's driven counts are distinct where it
   asserts them, so no badge assert moved. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY_A = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-02");
const NIGHTLY_B = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-03");
const OWNER = "r326-owner-token";
const PURPOSE = "Watch the plays and vote for your favorite. The play with the most votes earns a homepage feature and HighlightHype swag."; // →335 REPAIR: Emil's replacement invitation copy, verbatim (Round 335 item 4)
const EXPLAINER = "Your Play. As a Card. Four designs in a sealed pack. The one-of-one Crown Edition is available separately — only one will ever be made for your play.";
const WINNER_LINK = "🏆 November Winner · Watch Kameron’s Walk-Off →"; /* →329: the line was the Hall of Fame invitation; →333: the winner line again, verbatim the R326 original */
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
  const tmpBase = process.env.HH_TMPBASE || os.tmpdir();
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r326-"));
  fs.cpSync(nightly, tmpRoot, { recursive: true });
  const state = { tmpRoot, log: "", child: null, base: `http://127.0.0.1:${port}` };
  state.child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r326-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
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
  ok(index.includes("styles.css?v=337") && index.includes("app.js?v=337"), "pins are v326");
  const fnBody328 = (name) => { const i = appJs.indexOf("function " + name); if (i < 0) return ""; const j = appJs.indexOf("\nfunction ", i + 10); return appJs.slice(i, j < 0 ? undefined : j); };
  ok(!appJs.includes("heroStakes323") && !fnBody328("hm311HeroHtml").includes("hero-stakes323") && !fnBody328("hd302HeroHtml").includes("hero-stakes323") && css.includes(".hero-stakes323{"), "(1) →328: the stakes line is gone from the PLAY hero — the builder is deleted (R326) and neither play-hero builder emits the chip; the class survives ONLY as the R327 life hero's title chip (its emitters are hm327LifeHeroHtml/hd327LifeHeroHtml, and the merge restored the rules for that chip alone)");
  ok(appJs.includes("heroWatchLabel326") && css.includes(".hero-watch326"), "(1) the on-video watch label is in");
  ok(!appJs.includes("hm314-link") && !css.includes(".hm314-link{"), "(1) the gold link under the phone frame is gone (markup + rule)");
  ok(appJs.includes("function homeHotmHtml333") && appJs.includes("function hd333HotmHtml") && appJs.includes("function homeWinnerLineHtml333") && appJs.includes("homeWinnerOpen333") && !appJs.includes("function homeFeatHtml326") && !appJs.includes("function homeFameLinkHtml329"), "(2) app.js carries the R333 mode builders + the winner line and its door (→333: the R326 featured builders and the R329 fame invitation are replaced)");
  ok(index.includes('id="homeLbWinner326"') && index.includes("hd302-lbcol326") && index.includes('id="hd302Winner326"'), "(2) both winner-link hosts are in the markup (the desk one in the card's new column)");
  ok(!index.includes('id="lastWinner"') && !appJs.includes("lastWinner") && !css.includes(".last-winner"), "(4) the Round 9 winner strip is gone — element, render and rules");
  ok(index.includes('id="homeMp326"') && index.includes('id="hd302Mp326"'), "(3) both Moment Pack blocks are in the markup");
  ok((index.match(/mp-sample-crown-black\.jpg/g) || []).length >= 2 && index.includes("/mp-sample-original.jpg") && index.includes("/mp-sample-chrome.jpg") && index.includes("/mp-sample-aftershock.jpg") && index.includes("/mp-sample-golden.jpg"), "(3) the blocks carry the four designs + the black-backdrop Crown");
  ok((index.split(EXPLAINER).length - 1) >= 2, "(3) the established explainer line rides both blocks");
  ok(index.indexOf('id="homeShop324"') < index.indexOf('id="homeMp326"') && index.indexOf('id="homeMp326"') < index.indexOf('id="deck"'), "(3) the phone Moment Pack block sits directly below the shop section");
  ok(appJs.includes("hb255-nm326") && css.includes(".hb255-nm326"), "(5) the battle name line has its own stacked-line span + rule");
  ok(css.includes(".hlb326-feat") && css.includes(".hd326-feat") && css.includes(".hmp326-card") && css.includes(".winner-link326"), "(2)(3) styles carry the featured blocks, the pack card and the winner link");

  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

  /* ================= Boot A — pinned 2026-12-02 fixture ================= */
  const A = boot(NIGHTLY_A, 9026);
  try {
    ok(await waitUp(A), "boot A (2026-12-02 fixture) comes up");
    let p75 = null;
    /* The V3 hero encode (minterpolate from the 1080p
       master) takes minutes on this VM when other work
       shares it — poll long; the loop exits the moment
       both renditions land. */
    for (let i = 0; i < 170 && !p75; i++) {
      try {
        const hl = await get(A.base, "/api/highlights");
        const cand = (JSON.parse(hl.body).highlights || []).find((h) => h.id === 75);
        if (cand && cand.hero_url && cand.hero_url_m) p75 = cand;
      } catch {}
      if (!p75) await sleep(3000);
    }
    ok(!!p75, "guard: play 75's hero renditions still serve (server untouched this round)");

    const ctxP = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctxP.newPage();
    page.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
    await page.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && !!document.querySelector("#homeLbRows230 .hlb333-feat"), null, { timeout: 30000 });
    await sleep(1200);

    /* ---------- (2) featured mode, native on the fixture ---------- */
    console.log("— (2) phone HotM card: featured mode —");
    const card = await page.evaluate(() => {
      const cardEl = document.querySelector("#homeLb230 .hlb311-card");
      const rowsHost = document.querySelector("#homeLbRows230");
      const feat = rowsHost.querySelector(".hlb333-feat");
      const p79 = ALL_PLAYS.find((p) => p.id === 79);
      const img = feat ? feat.querySelector(".hlb333-media img") : null;
      const ir = img ? img.getBoundingClientRect() : null;
      return {
        purpose: cardEl.querySelector(".vote-purpose320") ? cardEl.querySelector(".vote-purpose320").textContent.trim() : null,
        month: document.querySelector("#homeLbMonth311").textContent.trim(),
        featPresent: !!feat,
        raceGone: !rowsHost.querySelector(".hlb324-race"),
        fameGone: !rowsHost.querySelector(".hlb324-fame"),
        fameRows: rowsHost.querySelectorAll(".fame-row").length,
        rankNumerals: [...rowsHost.querySelectorAll(".hlb333-badge")].length,
        title: feat ? feat.querySelector(".hlb333-title").textContent.trim() : null,
        title79: p79 ? p79.title : null,
        meta: feat ? feat.querySelector(".hlb333-feat-meta").textContent.trim() : null,
        imgW: ir ? Math.round(ir.width) : 0, imgH: ir ? Math.round(ir.height) : 0,
        watchLabel: feat ? feat.querySelector(".hlb333-media").getAttribute("aria-label") : null,
        voteLabel: feat ? feat.querySelector(".hlb333-vote").textContent.trim() : null,
        voteBtnHidden: document.querySelector("#homeLbVote311").hidden,
        enterPresent: !!cardEl.querySelector(".hlb311-enter"),
        winnerHidden: document.querySelector("#homeLbWinner326").hidden,
        winnerText: document.querySelector("#homeLbWinner326").textContent.trim(),
      };
    });
    ok(card.purpose === PURPOSE, "(2) the purpose line stays, verbatim");
    ok(card.month === "December", "(2) the month line names the current month");
    ok(card.featPresent && card.raceGone && card.fameGone && card.fameRows === 0, "(2) FEATURED: the featured block stands where the race + Hall of Fame stood — neither renders");
    ok(card.rankNumerals === 0, "(2) FEATURED: no rank badge anywhere in the card (→333: badges are the 2+ modes' furniture)");
    ok(card.title === card.title79.replace(/^Charlotte's /, ""), `(2) FEATURED: the title is the play's own, name-stripped per the R320 rule ("${card.title}"; →333: the card shows name and title on separate lines)`);
    ok(card.meta === "December’s first entry", `(2) FEATURED: the meta line names the month and the first entry ("${card.meta}"; →333: the count is its own element now)`);
    ok(card.imgW >= 280 && card.imgH >= 120, `(2) FEATURED: the poster is clearly bigger than a race row's 64px thumb (${card.imgW}x${card.imgH})`);
    ok(card.watchLabel !== null && card.watchLabel.startsWith("Watch Charlotte") && card.voteLabel === "Vote", "(2) FEATURED: the actions are the still itself (the watch door) and Vote (→333: no separate Watch Play button)");
    ok(card.voteBtnHidden === true, "(2) FEATURED: the race's Vote-for-This-Month's-Winner door stands down");
    ok(card.enterPresent === true, "(2) FEATURED: the tail keeps the Post-your-play line");
    ok(card.winnerHidden === true && card.winnerText === "", "(2) fixture honesty: pre-crowning, no winner stands — the winner link omits");

    /* the featured Vote rides the real vote path */
    await page.locator("#homeLbRows230 .hlb333-vote").click();
    await page.waitForFunction(() => { const c = document.querySelector("#homeLbRows230 .hlb333-count"); return c && c.textContent.includes("2 votes"); }, null, { timeout: 60000 });
    const afterVote = await page.evaluate(() => ({ count: document.querySelector("#homeLbRows230 .hlb333-count").textContent.trim(), vote: document.querySelector("#homeLbRows230 .hlb333-vote").textContent.trim(), pressed: document.querySelector("#homeLbRows230 .hlb333-vote").getAttribute("aria-pressed") }));
    ok(afterVote.count === "2 votes" && afterVote.vote === "Voted" && afterVote.pressed === "true", `(2) the featured Vote casts through toggleVote — the count moves and the button reads Voted ("${afterVote.count}"; →333: the count is its own element)`);

    /* the featured still is the watch door (→333) */
    await page.locator("#homeLbRows230 .hlb333-media").click();
    await sleep(1200);
    const feedOpen = await page.evaluate(() => (typeof feed189 !== "undefined" && feed189 && feed189.open) === true);
    ok(feedOpen === true, "(2) tapping the still opens the play in the feed (the card rows' own door)");
    await page.evaluate(() => { if (typeof window.closeFeed189 === "function") window.closeFeed189(); });
    await sleep(600);

    /* ---------- (2) mode drives: winner link, empty, race ---------- */
    console.log("— (2) mode drives —");
    const drives = await page.evaluate(() => {
      const out = {};
      const rowsHost = document.querySelector("#homeLbRows230");
      const savedEntries = CONTEST.entries;
      const savedCrowns = (ALL_PLAYS.find((p) => p.id === 75) || {}).crowns;
      /* a crowned winner stands (the boot-B shape, driven early) */
      const p75p = ALL_PLAYS.find((p) => p.id === 75);
      p75p.crowns = [{ kind: "monthly", title: "Hype of the Month · November 2026" }];
      renderHomeLb230();
      out.winFeat = { hidden: document.querySelector("#homeLbWinner326").hidden, text: document.querySelector("#homeLbWinner326").textContent.replace(/\s+/g, " ").trim() };
      const cardR = document.querySelector("#homeLb230 .hlb311-card").getBoundingClientRect();
      const winR = document.querySelector("#homeLbWinner326").getBoundingClientRect();
      out.winBelow = winR.top >= cardR.bottom - 1;
      /* zero entries */
      CONTEST.entries = [];
      renderHomeLb230();
      out.empty = { text: rowsHost.textContent.replace(/\s+/g, " ").trim(), feat: !!rowsHost.querySelector(".hlb333-feat"), race: !!rowsHost.querySelector(".hlb324-race"), voteHidden: document.querySelector("#homeLbVote311").hidden, winHidden: document.querySelector("#homeLbWinner326").hidden, winText: document.querySelector("#homeLbWinner326").textContent.replace(/\s+/g, " ").trim() };
      /* two entries → the Round 333 pair (was the Round 324 race shape) */
      const e71 = { ...ALL_PLAYS.find((p) => p.id === 71), voteCount: 5, hasVoted: false };
      CONTEST.entries = [savedEntries[0], e71];
      renderHomeLb230();
      out.race = { pair: !!rowsHost.querySelector(".hlb333-pair"), fame: !!rowsHost.querySelector(".hlb324-fame"), rows: rowsHost.querySelectorAll(".hlb333-pair .hlb333-card").length, voteHidden: document.querySelector("#homeLbVote311").hidden, winHidden: document.querySelector("#homeLbWinner326").hidden, feat: !!rowsHost.querySelector(".hlb333-feat") };
      /* restore the native state */
      CONTEST.entries = savedEntries;
      p75p.crowns = savedCrowns;
      renderHomeLb230();
      out.restored = { feat: !!rowsHost.querySelector(".hlb333-feat"), winHidden: document.querySelector("#homeLbWinner326").hidden };
      return out;
    });
    ok(drives.winFeat.hidden === false && drives.winFeat.text === WINNER_LINK, `(2) with a winner standing, the line renders under the featured card ("${drives.winFeat.text}"; →333: the winner line again)`);
    ok(drives.winBelow === true, "(2) the winner link sits directly BELOW the card, outside it");
    ok(drives.empty.text.includes("No entries yet for December — be the first.") && !drives.empty.feat && !drives.empty.race, `(2) EMPTY: the be-the-first line stands, no featured block, no race ("${drives.empty.text}")`);
    ok(drives.empty.voteHidden === true && drives.empty.winHidden === false && drives.empty.winText === WINNER_LINK, "(2) EMPTY: the Vote door stands down and the winner link still renders");
    ok(drives.race.pair === true && drives.race.fame === false && drives.race.rows === 2 && drives.race.feat === false, "(2) PAIR (2): →333 the two-up entry cards stand — no in-card Hall of Fame block, no featured block");
    ok(drives.race.voteHidden === true && drives.race.winHidden === false, "(2) PAIR (2): →333 the Vote door stands down in every mode (each card carries its own Vote) and the winner line renders in every mode");
    ok(drives.restored.feat === true && drives.restored.winHidden === true, "(2) the drives restore the native featured state");

    /* desktop card drives (the builder's HTML under the same states) */
    const deskDrives = await page.evaluate(() => {
      const out = {};
      const savedEntries = CONTEST.entries;
      const savedCrowns = (ALL_PLAYS.find((p) => p.id === 75) || {}).crowns;
      out.expectedMeta = "December’s first entry"; /* →333: the count is its own element; the meta no longer carries it */
      out.feat = hd302LbHtml();
      CONTEST.entries = [];
      out.empty = hd302LbHtml();
      const e71 = { ...ALL_PLAYS.find((p) => p.id === 71), voteCount: 5, hasVoted: false };
      CONTEST.entries = [savedEntries[0], e71];
      out.race = hd302LbHtml();
      CONTEST.entries = savedEntries;
      (ALL_PLAYS.find((p) => p.id === 75) || {}).crowns = savedCrowns;
      return out;
    });
    ok(deskDrives.feat.includes("hd333-feat") && deskDrives.feat.includes(deskDrives.expectedMeta) && !deskDrives.feat.includes("hd324-fame") && !deskDrives.feat.includes("hd302-vote324"), "(2) desktop FEATURED: featured block, no fame block, no race Vote button (→333 classes)");
    ok(deskDrives.empty.includes("No entries yet for December — be the first."), "(2) desktop EMPTY: the be-the-first line");
    ok(deskDrives.race.includes("hd333-pair") && deskDrives.race.includes("View December standings →") && !deskDrives.race.includes("hd324-fame") && !deskDrives.race.includes("hd302-vote324"), "(2) desktop PAIR (2): →333 the two-up cards + the standings link (→335 label; was the counted View All link); no fame block, no card Vote door");

    /* ---------- (1)+(6) the hero label and the sound button ---------- */
    console.log("— (1)(6) hero label + sound button —");
    const hero326 = await page.evaluate(async (p75arg) => {
      const host = document.createElement("div");
      host.className = "hm309-hero";
      host.style.cssText = "position:fixed;left:0;top:0;width:390px;z-index:99999;background:#000";
      host.innerHTML = hm311HeroHtml(p75arg);
      document.body.appendChild(host);
      await new Promise((r) => setTimeout(r, 700));
      const frame = host.querySelector(".hm311-frame");
      const lab = host.querySelector(".hero-watch326");
      const snd = host.querySelector(".hero-snd323");
      const g = (el) => el ? el.getBoundingClientRect() : null;
      const labR = g(lab), sndR = g(snd), frR = g(frame);
      const glyph = (btn, sel) => { const s = btn.querySelector(sel); const r = s.getBoundingClientRect(); const cs = getComputedStyle(s); return { disp: cs.display, w: Math.round(r.width), h: Math.round(r.height) }; };
      const before = { off: glyph(snd, ".hero-snd-ic-off"), on: glyph(snd, ".hero-snd-ic-on") };
      const out = {
        stakes: host.querySelectorAll(".hero-stakes323").length,
        goldLink: host.querySelectorAll(".hm314-link").length,
        labelText: lab ? lab.textContent.trim() : null,
        labW: labR ? Math.round(labR.width) : 0, labH: labR ? Math.round(labR.height) : 0,
        labLeft: labR && frR ? Math.round(labR.left - frR.left) : -1,
        labBottom: labR && frR ? Math.round(frR.bottom - labR.bottom) : -1,
        gap: labR && sndR ? Math.round(sndR.left - labR.right) : -1,
        sndW: sndR ? Math.round(sndR.width) : 0, sndH: sndR ? Math.round(sndR.height) : 0,
        before,
      };
      host.remove();
      return out;
    }, p75);
    ok(hero326.stakes === 0, "(1) the stakes chip is gone from the play-75 hero");
    ok(hero326.goldLink === 0, "(1) the gold link under the phone frame is gone from the hero block");
    ok(hero326.labelText === "Watch Kameron’s Walk-Off", `(1) the on-video label reads exactly the retired link's line ("${hero326.labelText}")`);
    ok(hero326.labLeft >= 8 && hero326.labLeft <= 14 && hero326.labBottom >= 8 && hero326.labBottom <= 14, `(1) the label rides bottom-left on the video (${hero326.labLeft}px in, ${hero326.labBottom}px up)`);
    ok(hero326.labH >= 38 && hero326.gap >= 10, `(1) the label is a real tap target and clears the sound button (h ${hero326.labH}, gap ${hero326.gap}px)`);
    ok(hero326.sndW >= 43 && hero326.sndW <= 45 && hero326.sndH >= 43 && hero326.sndH <= 45, `(6) the sound button measures 44×44 (${hero326.sndW}x${hero326.sndH})`);
    ok(hero326.before.off.disp !== "none" && hero326.before.off.w >= 18 && hero326.before.on.disp === "none", `(6) muted state: ONLY the muted glyph shows (off ${hero326.before.off.disp}/${hero326.before.off.w}px, on ${hero326.before.on.disp}) — the R324 build showed both; the swap now rides the state class (see NOTES)`);

    /* the live homepage hero on boot A (Charlotte leads December):
       label facts + the sound toggle's full cycle — the toggle
       scopes its videos to the real hero containers
       (heroSoundVideos323), so the cycle is driven here, on
       the production markup, not on the injected host. */
    const liveHero = await page.evaluate(async () => {
      const frame = document.querySelector("#homeHero309 .hm311-frame");
      const lab = frame ? frame.querySelector(".hero-watch326") : null;
      const snd = frame ? frame.querySelector(".hero-snd323") : null;
      const sr = snd ? snd.getBoundingClientRect() : null;
      const vid = frame ? frame.querySelector("video") : null;
      const glyph = (sel) => { const s = snd.querySelector(sel); const cs = getComputedStyle(s); return { disp: cs.display, w: Math.round(s.getBoundingClientRect().width) }; };
      const cyc = { before: { off: glyph(".hero-snd-ic-off"), on: glyph(".hero-snd-ic-on"), muted: vid ? vid.muted : null } };
      snd.click();
      await new Promise((r) => setTimeout(r, 700));
      cyc.after = { off: glyph(".hero-snd-ic-off"), on: glyph(".hero-snd-ic-on"), onClass: snd.classList.contains("on"), muted: vid ? vid.muted : null };
      snd.click();
      await new Promise((r) => setTimeout(r, 700));
      cyc.back = { off: glyph(".hero-snd-ic-off"), on: glyph(".hero-snd-ic-on"), muted: vid ? vid.muted : null };
      return {
        label: lab ? lab.textContent.trim() : null,
        stakes: document.querySelectorAll(".hero-stakes323").length,
        goldLinks: document.querySelectorAll("#homeHero309 .hm314-link").length,
        sndW: sr ? Math.round(sr.width) : 0, sndH: sr ? Math.round(sr.height) : 0,
        cyc,
      };
    });
    ok(liveHero.label === "Watch Charlotte’s Highlight" && liveHero.stakes === 0 && liveHero.goldLinks === 0, `(1) the live hero carries its own label and no stakes chip or gold link ("${liveHero.label}")`);
    ok(liveHero.sndW >= 43 && liveHero.sndW <= 45 && liveHero.sndH >= 43 && liveHero.sndH <= 45, `(6) the live hero's sound button measures 44×44 (${liveHero.sndW}x${liveHero.sndH})`);
    ok(liveHero.cyc.before.off.disp !== "none" && liveHero.cyc.before.on.disp === "none" && liveHero.cyc.before.muted === true, "(6) live hero, muted: only the muted glyph shows");
    ok(liveHero.cyc.after.on.disp !== "none" && liveHero.cyc.after.on.w >= 18 && liveHero.cyc.after.off.disp === "none" && liveHero.cyc.after.onClass === true && liveHero.cyc.after.muted === false, "(6) live hero, tapped: ONLY the speaker glyph shows, the video unmutes, the button takes its .on state");
    ok(liveHero.cyc.back.off.disp !== "none" && liveHero.cyc.back.on.disp === "none" && liveHero.cyc.back.muted === true, "(6) live hero, tapped again: back to the single muted glyph, video re-muted — exactly one glyph per state, every state");

    /* ---------- (5) battle teaser geometry ---------- */
    console.log("— (5) battle teaser labels —");
    const battleGeo = await page.evaluate(async () => {
      const p50 = ALL_PLAYS.find((p) => p.id === 50), p79 = ALL_PLAYS.find((p) => p.id === 79);
      const host = document.createElement("div");
      host.style.cssText = "position:fixed;left:0;top:0;width:358px;z-index:99999;background:#111;padding:0";
      host.innerHTML = homeBattleTeaser255({ a: p50, b: p79, available: true, practice: false, yourPick: null });
      document.body.appendChild(host);
      await new Promise((r) => setTimeout(r, 500));
      const side = host.querySelectorAll(".hb255-side")[1];
      const bar = side.querySelector(".hb255-name");
      const nm = side.querySelector(".hb255-nm326");
      const pl = side.querySelector(".hb255-play320");
      const R = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; };
      /* →337 REPAIR: the name is a link BUTTON now — its box
         carries the house link hit-area (padding +11px /
         margin −11px), so element boxes overlap by design
         while the GLYPHS stay stacked. The R326 invariant is
         about the text itself (Emil's screenshot showed glyph
         on glyph), so disjointness is measured on text ranges;
         box containment below still uses the element boxes. */
      const TR = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); const r = rg.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; };
      const out = {
        short79: shortPlayLabel320(p79),
        name: nm.textContent.trim(), play: pl.textContent.trim(),
        nm: R(nm), pl: R(pl), bar: R(bar), side: R(side),
        nmT: TR(nm), plT: TR(pl),
      };
      host.remove();
      return out;
    });
    ok(battleGeo.short79 === "Lightning-Fast Spinning Kick…", `(5) the R320 short-label rule is unchanged ("${battleGeo.short79}")`);
    ok(battleGeo.name === "Charlotte" && battleGeo.play === "Lightning-Fast Spinning Kick…", `(5) the bar carries the name line over the title line ("${battleGeo.name}" / "${battleGeo.play}")`);
    ok(battleGeo.nmT.bottom <= battleGeo.plT.top + 0.5, `(5) name and title TEXT are DISJOINT — stacked, never overlapping (name text bottom ${Math.round(battleGeo.nmT.bottom)}, title text top ${Math.round(battleGeo.plT.top)}; →337: measured on text ranges — the name button's hit-area box extends past its glyphs by design)`);
    ok(battleGeo.nm.top >= battleGeo.bar.top - 0.5 && battleGeo.pl.bottom <= battleGeo.bar.bottom + 0.5 && battleGeo.nm.left >= battleGeo.bar.left - 0.5 && battleGeo.pl.right <= battleGeo.bar.right + 0.5, "(5) both lines sit fully inside the name bar");
    const liveTeaser = await page.evaluate(() => {
      const t = document.querySelector("#homeBattleBody255 .hb255");
      if (!t) return null;
      const bars = [...t.querySelectorAll(".hb255-name")].map((bar) => {
        const nm = bar.querySelector(".hb255-nm326"), pl = bar.querySelector(".hb255-play320");
        if (!nm || !pl) return { stacked: false };
        /* →337: text-range disjointness (the name is a link
           button; its hit-area box overlaps by design) with
           the element-box containment kept. */
        const rgA = document.createRange(); rgA.selectNodeContents(nm);
        const rgB = document.createRange(); rgB.selectNodeContents(pl);
        const a = rgA.getBoundingClientRect(), b = rgB.getBoundingClientRect(), c = bar.getBoundingClientRect();
        const nmBox = nm.getBoundingClientRect(), plBox = pl.getBoundingClientRect();
        return { stacked: a.bottom <= b.top + 0.5 && nmBox.top >= c.top - 12 && plBox.bottom <= c.bottom + 0.5 };
      });
      return { bars };
    });
    ok(!liveTeaser || liveTeaser.bars.every((b) => b.stacked), "(5) the live homepage teaser (when a matchup renders) stacks its labels the same way");

    /* ---------- (3)+(4) Moment Pack block + banner absence ---------- */
    console.log("— (3)(4) Moment Pack block / banner —");
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(400);
    const mp = await page.evaluate(() => {
      const sec = document.querySelector("#homeMp326");
      const card = sec.querySelector(".hmp326-card");
      const imgs = [...sec.querySelectorAll(".hmp326-fig img")].map((i) => i.getAttribute("src"));
      const shop = document.querySelector("#homeShop324 .hs324-card");
      const board = document.querySelector("#plays .panel, #plays");
      const cr = card.getBoundingClientRect(), sr = shop.getBoundingClientRect(), br = board.getBoundingClientRect();
      return {
        visible: getComputedStyle(sec).display !== "none",
        imgs, explainer: sec.querySelector(".hmp326-line").textContent.trim(),
        btn: sec.querySelector(".hmp326-btn").textContent.trim(),
        jointShopMp: Math.round(cr.top - sr.bottom), jointMpBoard: Math.round(br.top - cr.bottom),
        bannerGone: document.querySelector("#lastWinner") === null,
      };
    });
    ok(mp.visible === true, "(3) the Moment Pack block renders on the phone homepage");
    ok(mp.imgs.length === 5 && mp.imgs[0] === "/mp-sample-original.jpg" && mp.imgs[1] === "/mp-sample-chrome.jpg" && mp.imgs[2] === "/mp-sample-aftershock.jpg" && mp.imgs[3] === "/mp-sample-golden.jpg" && mp.imgs[4] === "/mp-sample-crown-black.jpg", "(3) five visuals: the four designs + the Crown on its black backdrop");
    ok(mp.explainer === EXPLAINER && mp.btn === "Get the Moment Pack", "(3) the explainer line is the studio's, verbatim, over the Get the Moment Pack door");
    ok(mp.jointShopMp >= 0 && mp.jointShopMp <= 40 && mp.jointMpBoard >= 0 && mp.jointMpBoard <= 40, `(3) the block holds the ≤40px joint rhythm (shop→pack ${mp.jointShopMp}px, pack→board ${mp.jointMpBoard}px)`);
    ok(mp.bannerGone === true, "(4) the Round 9 winner strip is absent from the homepage DOM");
    /* the pack door lands on the studio's Moment Pack section */
    await page.locator("#homeMp326 .hmp326-btn").scrollIntoViewIfNeeded();
    await page.locator("#homeMp326 .hmp326-btn").click();
    await page.waitForFunction(() => { const s = document.querySelector("#hfStudio"); return s && getComputedStyle(s).display !== "none"; }, null, { timeout: 15000 });
    await sleep(2600);
    const landed = await page.evaluate(() => {
      const el = document.querySelector("#hfMpBuild291");
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), cardsOnly: typeof hfState !== "undefined" && hfState.mpCardsOnly287 === true };
    });
    ok(landed.top > -120 && landed.top < 240 && landed.cardsOnly === true, `(3) the pack door lands on the studio's Moment Pack section in Cards mode (section top ${landed.top}px)`);

    /* ---------- desktop boot A ---------- */
    const ctxD = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const dp = await ctxD.newPage();
    dp.on("pageerror", (e) => console.log("  [pageerror:desk]", String(e).slice(0, 200)));
    await dp.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await dp.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && !!document.querySelector("#hd302Lb .hd333-feat"), null, { timeout: 30000 });
    await sleep(1200);
    console.log("— desktop —");
    const desk = await dp.evaluate((p75arg) => {
      const lb = document.querySelector("#hd302Lb");
      const feat = lb.querySelector(".hd333-feat");
      const img = feat ? feat.querySelector(".hd333-media img") : null;
      const ir = img ? img.getBoundingClientRect() : null;
      const slide = hd302HeroHtml(p75arg);
      const mp = document.querySelector("#hd302Mp326");
      return {
        feat: !!feat, race: !!lb.querySelector(".hd324-race"), fame: !!lb.querySelector(".hd324-fame"),
        meta: feat ? feat.querySelector(".hd333-feat-meta").textContent.trim() : null,
        expectedMeta: "December’s first entry", /* →333: the count is its own element */
        imgH: ir ? Math.round(ir.height) : 0,
        purpose: !!lb.querySelector(".vote-purpose320"),
        winHidden: document.querySelector("#hd302Winner326").hidden,
        slideStakes: (slide.match(/hero-stakes323/g) || []).length,
        slideBtn: (slide.match(/hd302-hero-btn/g) || []).length,
        mpVisible: getComputedStyle(mp).display !== "none",
        mpImgs: mp.querySelectorAll(".hmp326-fig img").length,
        mpAfterHf: !!(document.querySelector("#hd302Hf").compareDocumentPosition(mp) & Node.DOCUMENT_POSITION_FOLLOWING),
      };
    }, p75);
    ok(desk.feat === true && desk.race === false && desk.fame === false && desk.purpose === true, "(2) desktop FEATURED: the featured block stands in the card; no race, no fame block, purpose line kept");
    ok(desk.meta === desk.expectedMeta && desk.imgH >= 100, `(2) desktop FEATURED: meta line + a poster far above race-thumb size ("${desk.meta}", ${desk.imgH}px tall)`);
    ok(desk.winHidden === true, "(2) desktop: no winner stands on the fixture — the winner link omits");
    ok(desk.slideStakes === 0 && desk.slideBtn >= 1, "(1) desktop hero: the stakes chip is gone from slide 1; the slide's own gold button remains as its on-video label");
    ok(desk.mpVisible === true && desk.mpImgs === 5 && desk.mpAfterHf === true, "(3) desktop: the Moment Pack block renders below the Hype Frame row with all five visuals");
    const deskWin = await dp.evaluate(() => {
      const p75p = ALL_PLAYS.find((p) => p.id === 75);
      const saved = p75p.crowns;
      p75p.crowns = [{ kind: "monthly", title: "Hype of the Month · November 2026" }];
      renderHomeDesk302();
      const w = document.querySelector("#hd302Winner326");
      const out = { hidden: w.hidden, text: w.textContent.replace(/\s+/g, " ").trim() };
      p75p.crowns = saved;
      renderHomeDesk302();
      return out;
    });
    ok(deskWin.hidden === false && deskWin.text === WINNER_LINK, `(2) desktop: the winner link renders under the card when a winner stands ("${deskWin.text}")`);
    await ctxD.close();
    await ctxP.close();
  } finally { await stop(A); }

  /* ================= Boot B — 2026-12-03 nightly (the crowning stands) ================= */
  const B = boot(NIGHTLY_B, 9027);
  try {
    ok(await waitUp(B), "boot B (2026-12-03 fixture) comes up");
    const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const bp = await ctxB.newPage();
    bp.on("pageerror", (e) => console.log("  [pageerror:bootB]", String(e).slice(0, 200)));
    await bp.goto(B.base + "/", { waitUntil: "domcontentloaded" });
    await bp.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && !!document.querySelector("#homeLbRows230 .hlb333-feat"), null, { timeout: 30000 });
    await sleep(1200);
    console.log("— boot B: the crowned winner —");
    const bb = await bp.evaluate(() => {
      const w = document.querySelector("#homeLbWinner326");
      const cardR = document.querySelector("#homeLb230 .hlb311-card").getBoundingClientRect();
      const wR = w.getBoundingClientRect();
      const meta = document.querySelector("#homeLbRows230 .hlb333-feat-meta");
      const lab = document.querySelector("#homeHero309 .hero-watch326");
      const hero75 = typeof hd302Featured === "function" && hd302Featured() && hd302Featured().id === 75;
      return {
        hidden: w.hidden, text: w.textContent.replace(/\s+/g, " ").trim(), below: wR.top >= cardR.bottom - 1,
        meta: meta ? meta.textContent.trim() : null, expectedMeta: "December’s first entry", /* →333: the count is its own element */
        label: lab ? lab.textContent.trim() : null, hero75,
      };
    });
    ok(bb.hidden === false && bb.text === WINNER_LINK, `(2) boot B: the line renders with the exact text ("${bb.text}"; →333: the winner line, the R326 original)`);
    ok(bb.below === true, "(2) boot B: the line sits directly below the featured card");
    ok(bb.meta === bb.expectedMeta, `(2) boot B: December is still featured ("${bb.meta}"; →333: the count is its own element, asserted in test-r333)`);
    ok(bb.hero75 === true && bb.label === "Watch Kameron’s Walk-Off", `(1) boot B: the live hero features play 75 and its label is the exact line ("${bb.label}")`);
    /* →333: tapping the line opens the winning play in
       the feed again (the R326 behavior; R329's fame-tab
       landing retired with the fame door) */
    await bp.locator("#homeLbWinner326 .winner-link326").click();
    await sleep(1200);
    const opened = await bp.evaluate(() => (typeof feed189 !== "undefined" && feed189 && feed189.open) === true);
    ok(opened === true, "(2) →333: the line opens the winning play in the feed");
    await bp.evaluate(() => { if (typeof window.closeFeed189 === "function") window.closeFeed189(); });
    await sleep(600);
    /* the Month view carries no winner strip anymore */
    await bp.evaluate(() => { switchView("month"); });
    await sleep(600);
    const monthView = await bp.evaluate(() => ({ strip: document.querySelector("#lastWinner") === null, stripText: document.querySelector("#viewMonth").textContent.includes("Last month (November)") }));
    ok(monthView.strip === true && monthView.stripText === false, "(4) the board's Month view shows no winner strip (its only render location was there — see NOTES)");
    await ctxB.close();
  } finally { await stop(B); }

  await browser.close();
} catch (e) {
  fail++;
  console.log("ERROR:", e && e.message ? e.message : e);
}
console.log(`\nRound 326: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

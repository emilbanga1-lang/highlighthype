/* Round 333 test — the Hype of the Month homepage
   redesign + three copy rulings (Emil, 2026-12-06):
   (1) the HotM homepage card is rebuilt around ONE
   entry-card component (16:9 still, play affordance,
   name + title under the still, a Vote button with the
   count as its own element) in four modes by eligible
   entry count — 0 = the existing empty state, 1 =
   full-width feature (no rank badge), 2 = two
   side-by-side cards with #1/#2 badges, 3+ = a swipeable
   row (nearly two cards visible, the next peeking, a
   "1–2 of 5" position line + progress bar) — with
   "View All {N} {Month} Entries →" under the entries in
   the 2+ modes on the standing standings door
   (homeLbVote324); the in-card Hall of Fame block, the
   race rows and the card's Vote door button retire;
   (2) the line under the card is the WINNER line again —
   "🏆 {Month} Winner · Watch {Name}’s {ShortTitle} →"
   derived from the most recent crowned winner
   (hd302Champion + its crown title), rendering in EVERY
   mode and opening the winning play; the R329 Hall of
   Fame invitation + door are removed (the Hall of Fame
   view itself is untouched);
   (3) the homepage battle teaser reads "Watch & Pick a
   Winner" (was "Pick the better play");
   (4) the homepage Hype Frame section: headline
   "His Walk-Off. His Hoodie.", the added subline
   "Turn your play into a custom hoodie", and the entry
   button "Create Your Hype Frame" (the desk card's
   button takes the same label).
   Fixture PINNED to the 2026-12-02 nightly (December
   holds play 79 alone → featured mode native; NO winner
   stands → the winner line's omission is asserted there
   and its rendering by an in-page crown drive); boot B
   uses the 2026-12-03 nightly, where the real Dec 2
   crowning stands (play 75, November) and December
   still holds play 79 alone. The 2- and 5-entry modes
   are asserted by in-page CONTEST drives (the
   test-r232/r240/r326 renderer-drive precedent) with
   fixture plays only — no invented athletes. Geometry
   is MEASURED at 390px against the adopted mock's
   proportions (the R329/R330 lesson: behavior-only
   asserts are not sufficient for a visual round).
   Rig mirrors test-r326's env. Run from the tree root:
   node tests/test-r333.js
   →335 REPAIRS (Round 335, Emil's HotM refinements): (1)
   the footer link under the entries is now "View
   December standings →" — the counted "View All {N} …
   Entries →" label was replaced; the four label asserts
   below were re-pointed at the new label (destination
   and shape unchanged). (2) Badges are no longer
   positional: they carry the vote-derived competition
   rank (ties share it as T-n). The R333 swipe drives fed
   the card an UNSORTED entry list (votes 2,0,3,1,2) and
   pinned positional badges #1..#5 — data the production
   payload never sends (/api/contest returns entries
   vote-sorted). The swipe drives now use distinct
   descending counts (5,4,3,2,1) in display order,
   mirroring the payload contract, so the continuing-
   badge asserts keep their meaning under the new rank
   semantics. Tie patterns are asserted in test-r335. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY_A = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const NIGHTLY_B = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-03");
const OWNER = "r333-owner-token";
const WINNER_LINE = "🏆 November Winner · Watch Kameron’s Walk-Off →";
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
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r333-"));
  fs.cpSync(nightly, tmpRoot, { recursive: true });
  const state = { tmpRoot, log: "", child: null, base: `http://127.0.0.1:${port}` };
  state.child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r333-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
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
  if (!fs.existsSync(path.join(NIGHTLY_B, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY_B);

  /* ---------- (0) statics ---------- */
  console.log("— (0) statics —");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  ok(index.includes("styles.css?v=335") && index.includes("app.js?v=335"), "pins are v334");
  ok(appJs.includes("function homeHotmHtml333") && appJs.includes("function homeHotmCard333") && appJs.includes("function homeHotmVote333") && appJs.includes("function hd333HotmHtml") && appJs.includes("homeHotmScroll333"), "(1) app.js carries the R333 entry-card component, both mode builders and the swipe indicator");
  ok(appJs.includes("function homeWinnerLineHtml333") && appJs.includes("function homeWinnerInfo333") && appJs.includes("homeWinnerOpen333"), "(2) app.js carries the winner line, its record derivation and its door");
  ok(!appJs.includes("function homeFameLinkHtml329") && !appJs.includes("function homeFameDoor329") && !appJs.includes("homeFameDoor329()"), "(2) the R329 Hall of Fame invitation + door are removed (historical comments may still name them — no function or call survives)");
  ok(!appJs.includes("function homeFeatHtml326") && !appJs.includes("function hd302FeatHtml326"), "(1) the R326 featured builders are replaced, not forked");
  ok(!appJs.includes("Pick the better play") && appJs.includes("Watch & Pick a Winner"), "(3) the battle teaser reads Watch & Pick a Winner; the R329 wording is gone");
  ok(index.includes("His Walk-Off. <span class=\"gold\">His Hoodie.</span>") && index.includes("Turn your play into a custom hoodie") && (index.split("Create Your Hype Frame").length - 1) >= 2 && !index.includes("Shop Hype Frame"), "(4) the Hype Frame copy: headline, the added subline, and Create Your Hype Frame on both homepage entry buttons; Shop Hype Frame is gone");
  ok(css.includes(".hlb333-pair{") && css.includes(".hlb333-row{") && css.includes(".hlb333-badge{") && css.includes(".hlb333-fill{") && css.includes(".hd333-card{") && css.includes(".hs324-sub333{"), "(1)(4) styles carry the pair/swipe/badge/progress rules, the desk mirrors and the subline");
  ok(css.includes("flex:0 0 calc((100% - 46px)/2)"), "(1) the swipe card basis leaves the next card peeking (the mock's proportion)");

  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

  /* ================= Boot A — pinned 2026-12-02 fixture ================= */
  const A = boot(NIGHTLY_A, 9333);
  try {
    ok(await waitUp(A), "boot A (2026-12-02 fixture) comes up");
    const ctxP = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctxP.newPage();
    page.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
    await page.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && !!document.querySelector("#homeLbRows230 .hlb333-feat"), null, { timeout: 60000 });
    await sleep(1200);

    /* ---------- (1) featured mode, native on the fixture ---------- */
    console.log("— (1) phone HotM card: featured mode (native) —");
    const feat = await page.evaluate(() => {
      const rowsHost = document.querySelector("#homeLbRows230");
      const card = rowsHost.querySelector(".hlb333-card");
      const media = card ? card.querySelector(".hlb333-media") : null;
      const mr = media ? media.getBoundingClientRect() : null;
      const title = card ? card.querySelector(".hlb333-title") : null;
      return {
        cards: rowsHost.querySelectorAll(".hlb333-card").length,
        badges: rowsHost.querySelectorAll(".hlb333-badge").length,
        raceGone: !rowsHost.querySelector(".hlb324-race") && !rowsHost.querySelector(".hlb324-fame") && !rowsHost.querySelector(".fame-row"),
        name: card ? card.querySelector(".hlb333-name").textContent.trim() : null,
        title: title ? title.textContent.trim() : null,
        titleClipped: title ? title.scrollHeight > title.clientHeight + 1 : null,
        meta: rowsHost.querySelector(".hlb333-feat-meta") ? rowsHost.querySelector(".hlb333-feat-meta").textContent.trim() : null,
        count: card ? card.querySelector(".hlb333-count").textContent.trim() : null,
        mediaW: mr ? Math.round(mr.width) : 0, mediaH: mr ? Math.round(mr.height) : 0,
        voteBtnHidden: document.querySelector("#homeLbVote311").hidden,
        winnerHidden: document.querySelector("#homeLbWinner326").hidden,
        winnerText: document.querySelector("#homeLbWinner326").textContent.trim(),
      };
    });
    ok(feat.cards === 1 && feat.badges === 0, "(1) FEATURED: one full-width card, no rank badge");
    ok(feat.raceGone === true, "(1) FEATURED: no race rows and no in-card Hall of Fame block render");
    ok(feat.name === "Charlotte" && feat.title.includes("Spinning Kick"), `(1) FEATURED: name + title under the still ("${feat.name}" / "${feat.title}")`);
    ok(feat.titleClipped === false, "(1) FEATURED: the title is not clipped at 390px");
    ok(feat.meta === "December’s first entry", `(1) FEATURED: the first-entry line stands ("${feat.meta}")`);
    ok(feat.count === "1 vote", `(1) FEATURED: the count is its own element beside the Vote button ("${feat.count}")`);
    ok(feat.mediaW >= 300 && Math.abs(feat.mediaW / feat.mediaH - 16 / 9) < 0.06, `(1) FEATURED geometry: the still is full-width 16:9 (${feat.mediaW}x${feat.mediaH})`);
    ok(feat.voteBtnHidden === true, "(1) FEATURED: the card's old Vote door button stands down (the card carries its own Vote)");
    ok(feat.winnerHidden === true && feat.winnerText === "", "(2) fixture honesty: pre-crowning, no winner stands — the winner line omits");

    /* the featured Vote rides the real vote path */
    await page.locator("#homeLbRows230 .hlb333-vote").click();
    await page.waitForFunction(() => { const c = document.querySelector("#homeLbRows230 .hlb333-count"); return c && c.textContent.includes("2 votes"); }, null, { timeout: 60000 });
    const afterVote = await page.evaluate(() => ({ count: document.querySelector("#homeLbRows230 .hlb333-count").textContent.trim(), vote: document.querySelector("#homeLbRows230 .hlb333-vote").textContent.trim(), pressed: document.querySelector("#homeLbRows230 .hlb333-vote").getAttribute("aria-pressed") }));
    ok(afterVote.count === "2 votes" && afterVote.vote === "Voted" && afterVote.pressed === "true", `(1) the featured Vote casts through toggleVote — the count moves and the button reads Voted ("${afterVote.count}")`);

    /* the still is the watch door */
    await page.locator("#homeLbRows230 .hlb333-media").click();
    await sleep(1200);
    const feedOpen = await page.evaluate(() => (typeof feed189 !== "undefined" && feed189 && feed189.open) === true);
    ok(feedOpen === true, "(1) tapping the still opens the play in the feed");
    await page.evaluate(() => { if (typeof window.closeFeed189 === "function") window.closeFeed189(); });
    await sleep(600);

    /* ---------- (2) winner line, driven crown ---------- */
    console.log("— (2) winner line (in-page crown drive) —");
    const winDrive = await page.evaluate(() => {
      const p75p = ALL_PLAYS.find((p) => p.id === 75);
      p75p.crowns = [{ kind: "monthly", title: "Hype of the Month · November 2026" }];
      renderHomeLb230();
      renderHomeDesk302();
      const el = document.querySelector("#homeLbWinner326");
      const desk = document.querySelector("#hd302Winner326");
      return {
        hidden: el.hidden, text: el.textContent.replace(/\s+/g, " ").trim(),
        deskHidden: desk.hidden, deskText: desk.textContent.replace(/\s+/g, " ").trim(),
        featStill: !!document.querySelector("#homeLbRows230 .hlb333-feat"),
      };
    });
    ok(winDrive.hidden === false && winDrive.text === WINNER_LINE, `(2) with a winner standing, the line renders under the featured card ("${winDrive.text}")`);
    ok(winDrive.deskHidden === false && winDrive.deskText === WINNER_LINE, "(2) the desktop card's copy renders the same line");
    ok(winDrive.featStill === true, "(2) the featured card stands alongside the line");
    await page.locator("#homeLbWinner326 .winner-link326").click();
    await sleep(1200);
    const winFeed = await page.evaluate(() => (typeof feed189 !== "undefined" && feed189 && feed189.open) === true);
    ok(winFeed === true, "(2) the winner line opens the winning play (the feed)");
    await page.evaluate(() => { if (typeof window.closeFeed189 === "function") window.closeFeed189(); });
    await sleep(600);

    /* ---------- (1) pair mode, driven ---------- */
    console.log("— (1) phone HotM card: pair mode (driven) —");
    const pair = await page.evaluate(() => {
      const e79 = CONTEST.entries[0];
      const p71 = ALL_PLAYS.find((p) => p.id === 71);
      CONTEST.entries = [e79, { ...p71, voteCount: 0, hasVoted: false }];
      renderHomeLb230();
      const rowsHost = document.querySelector("#homeLbRows230");
      const cards = [...rowsHost.querySelectorAll(".hlb333-card")];
      const g = (c, sel) => { const el = c.querySelector(sel); return el ? el.getBoundingClientRect() : null; };
      const m0 = g(cards[0], ".hlb333-media"), m1 = g(cards[1], ".hlb333-media");
      const b0 = g(cards[0], ".hlb333-badge");
      const t0 = cards[0].querySelector(".hlb333-title"), t1 = cards[1].querySelector(".hlb333-title");
      return {
        pair: !!rowsHost.querySelector(".hlb333-pair"), cards: cards.length,
        badges: cards.map((c) => c.querySelector(".hlb333-badge").textContent.trim()),
        names: cards.map((c) => c.querySelector(".hlb333-name").textContent.trim()),
        counts: cards.map((c) => c.querySelector(".hlb333-count").textContent.trim()),
        viewAll: rowsHost.querySelector(".hlb333-viewall") ? rowsHost.querySelector(".hlb333-viewall").textContent.trim() : null,
        voteBtnHidden: document.querySelector("#homeLbVote311").hidden,
        winnerHidden: document.querySelector("#homeLbWinner326").hidden,
        m0: { w: Math.round(m0.width), h: Math.round(m0.height), left: Math.round(m0.left), top: Math.round(m0.top) },
        m1: { w: Math.round(m1.width), left: Math.round(m1.left), top: Math.round(m1.top) },
        badgeOff: { x: Math.round(b0.left - m0.left), y: Math.round(b0.top - m0.top) },
        clip0: t0.scrollHeight > t0.clientHeight + 1, clip1: t1.scrollHeight > t1.clientHeight + 1,
      };
    });
    ok(pair.pair === true && pair.cards === 2, "(1) PAIR: two cards side by side");
    ok(pair.badges.join(",") === "#1,#2", `(1) PAIR: rank badges on the stills (${pair.badges.join(", ")})`);
    ok(pair.names.join(",") === "Charlotte,Nicholas", `(1) PAIR: athlete names under the stills (${pair.names.join(", ")})`);
    ok(pair.counts[1] === "0 votes" && /^\d+ votes?$/.test(pair.counts[0]), `(1) PAIR: counts are separate elements, visible even at zero ("${pair.counts.join('" / "')}")`);
    ok(pair.viewAll === "View December standings →", `(1) PAIR: the footer link is the standings label, Round 335 ("${pair.viewAll}")`);
    ok(pair.voteBtnHidden === true, "(1) PAIR: the old Vote door button stands down in pair mode too");
    ok(pair.winnerHidden === false, "(2) PAIR: the winner line renders in pair mode as well (every mode)");
    ok(pair.m0.w >= 148 && pair.m0.w <= 166 && Math.abs(pair.m0.w / pair.m0.h - 16 / 9) < 0.06, `(1) PAIR geometry: each still is ~half the card at 16:9 (${pair.m0.w}x${pair.m0.h} at 390px)`);
    ok(Math.abs(pair.m0.top - pair.m1.top) <= 2 && pair.m1.left - (pair.m0.left + pair.m0.w) >= 6 && pair.m1.left - (pair.m0.left + pair.m0.w) <= 14, `(1) PAIR geometry: the stills share a top edge with a ~10px gap (gap ${pair.m1.left - (pair.m0.left + pair.m0.w)}px)`);
    ok(pair.badgeOff.x >= 4 && pair.badgeOff.x <= 14 && pair.badgeOff.y >= 4 && pair.badgeOff.y <= 14, `(1) PAIR geometry: the badge sits top-left ON the still (${pair.badgeOff.x},${pair.badgeOff.y})`);
    ok(pair.clip0 === false && pair.clip1 === false, "(1) PAIR: neither title clips at 390px");

    /* ---------- (1) swipe mode, driven (5 entries) ---------- */
    console.log("— (1) phone HotM card: swipe mode (driven, 5 entries) —");
    const swipe = await page.evaluate(() => {
      const keep = CONTEST.entries[0];
      const mk = (id, vc) => { const p = ALL_PLAYS.find((x) => x.id === id); return { ...p, voteCount: vc, hasVoted: false }; };
      CONTEST.entries = [{ ...keep, voteCount: 5, hasVoted: false }, mk(71, 4), mk(66, 3), mk(51, 2), mk(50, 1)]; // →335 REPAIR: distinct descending counts, mirroring the payload's vote-sorted contract (see header)
      renderHomeLb230();
      const rowsHost = document.querySelector("#homeLbRows230");
      const row = rowsHost.querySelector(".hlb333-row");
      const cards = [...row.querySelectorAll(".hlb333-card")];
      const rr = row.getBoundingClientRect();
      const c1 = cards[0].getBoundingClientRect(), c2 = cards[1].getBoundingClientRect(), c3 = cards[2].getBoundingClientRect();
      return {
        cards: cards.length,
        badges: cards.map((c) => c.querySelector(".hlb333-badge").textContent.trim()),
        pos: rowsHost.querySelector(".hlb333-pos").textContent.trim(),
        fillW: parseFloat(rowsHost.querySelector(".hlb333-fill").style.width) || 0,
        viewAll: rowsHost.querySelector(".hlb333-viewall").textContent.trim(),
        scrollable: row.scrollWidth > row.clientWidth,
        c1in: c1.left >= rr.left - 1 && c1.right <= rr.right + 1,
        c2in: c2.left >= rr.left - 1 && c2.right <= rr.right + 1,
        peek: Math.round(rr.right - c3.left),
      };
    });
    ok(swipe.cards === 5 && swipe.badges.join(",") === "#1,#2,#3,#4,#5", `(1) SWIPE: all five entries render as cards with continuing badges (${swipe.badges.join(", ")})`);
    ok(swipe.pos === "1–2 of 5", `(1) SWIPE: the position line reads the mock's form ("${swipe.pos}")`);
    ok(swipe.viewAll === "View December standings →", `(1) SWIPE: the footer link is the standings label, Round 335 ("${swipe.viewAll}")`);
    ok(swipe.scrollable === true && swipe.c1in && swipe.c2in, "(1) SWIPE geometry: the row scrolls; the first two cards sit fully in view");
    ok(swipe.peek >= 12 && swipe.peek <= 48, `(1) SWIPE geometry: the third card peeks ${swipe.peek}px at the edge (the mock's tell)`);
    const swipe2 = await page.evaluate(async () => {
      const row = document.querySelector("#homeLbRows230 .hlb333-row");
      const card = row.querySelector(".hlb333-card");
      const step = card.getBoundingClientRect().width + 10;
      row.scrollLeft = step * 2;
      await new Promise((r) => setTimeout(r, 500));
      const rowsHost = document.querySelector("#homeLbRows230");
      return { pos: rowsHost.querySelector(".hlb333-pos").textContent.trim(), fillW: parseFloat(rowsHost.querySelector(".hlb333-fill").style.width) || 0 };
    });
    ok(swipe2.pos === "3–4 of 5" && swipe2.fillW > swipe.fillW, `(1) SWIPE: scrolling advances the position line and the bar ("${swipe2.pos}", fill ${swipe.fillW}% → ${swipe2.fillW}%)`);

    /* ---------- (1) empty mode, driven ---------- */
    console.log("— (1) phone HotM card: empty mode (driven) —");
    const empty = await page.evaluate(() => {
      CONTEST.entries = [];
      renderHomeLb230();
      const rowsHost = document.querySelector("#homeLbRows230");
      return {
        text: rowsHost.textContent.replace(/\s+/g, " ").trim(),
        cards: rowsHost.querySelectorAll(".hlb333-card").length,
        winnerHidden: document.querySelector("#homeLbWinner326").hidden,
        sectionHidden: document.querySelector("#homeLb230").hidden,
      };
    });
    ok(empty.text.includes("No entries yet for December — be the first.") && empty.cards === 0, "(1) EMPTY: the existing empty state stands, no cards");
    ok(empty.winnerHidden === false && empty.sectionHidden === false, "(2) EMPTY: the winner line still renders (and holds the section open)");

    /* ---------- (3) battle teaser wording ---------- */
    console.log("— (3) battle teaser —");
    const teaser = await page.evaluate(() => {
      const p50 = ALL_PLAYS.find((p) => p.id === 50), p79 = ALL_PLAYS.find((p) => p.id === 79);
      return homeBattleTeaser255({ a: p50, b: p79, available: true, practice: false, yourPick: null });
    });
    ok(teaser.includes("Watch & Pick a Winner") && !teaser.includes("Pick the better play"), "(3) the homepage battle teaser reads Watch & Pick a Winner");

    /* ---------- (4) Hype Frame copy, live DOM ---------- */
    console.log("— (4) Hype Frame homepage copy —");
    const hf = await page.evaluate(() => ({
      title: document.querySelector("#homeShop324 .hs324-title").textContent.replace(/\s+/g, " ").trim(),
      sub: document.querySelector("#homeShop324 .hs324-sub333") ? document.querySelector("#homeShop324 .hs324-sub333").textContent.trim() : null,
      price: document.querySelector("#homeShop324 .hs324-line").textContent.trim(),
      btn: document.querySelector("#homeShop324 .hs324-btn").textContent.trim(),
      deskBtn: document.querySelector(".hd302-hf-btn").textContent.replace(/\s+/g, " ").trim(),
    }));
    ok(hf.title === "His Walk-Off. His Hoodie.", `(4) the headline reads His Walk-Off. His Hoodie. ("${hf.title}")`);
    ok(hf.sub === "Turn your play into a custom hoodie", `(4) the added subline stands ("${hf.sub}")`);
    ok(hf.price === "Hype Frame hoodie — $110 · Made to order", "(4) the established price line is untouched");
    ok(hf.btn === "Create Your Hype Frame" && hf.deskBtn.startsWith("Create Your Hype Frame"), `(4) both homepage entry buttons read Create Your Hype Frame ("${hf.btn}" / "${hf.deskBtn}")`);

    /* ---------- desktop builder drives ---------- */
    console.log("— desktop card drives —");
    const desk = await page.evaluate(() => {
      const out = {};
      const keep = CONTEST.entries;
      const p79 = ALL_PLAYS.find((p) => p.id === 79);
      const mk = (id, vc) => { const p = ALL_PLAYS.find((x) => x.id === id); return { ...p, voteCount: vc, hasVoted: false }; };
      CONTEST.entries = [{ ...p79, voteCount: 1, hasVoted: false }];
      out.feat = hd302LbHtml();
      CONTEST.entries = [];
      out.empty = hd302LbHtml();
      CONTEST.entries = [{ ...p79, voteCount: 1, hasVoted: false }, mk(71, 0)];
      out.pair = hd302LbHtml();
      CONTEST.entries = [{ ...p79, voteCount: 5, hasVoted: false }, mk(71, 4), mk(66, 3), mk(51, 2), mk(50, 1)]; // →335 REPAIR: distinct descending counts (see header)
      out.swipe = hd302LbHtml();
      CONTEST.entries = keep;
      return out;
    });
    ok(desk.feat.includes("hd333-feat") && desk.feat.includes("December’s first entry") && !desk.feat.includes("hd333-badge"), "(1) desktop FEATURED: the featured mirror, no badge");
    ok(desk.empty.includes("No entries yet for December — be the first."), "(1) desktop EMPTY: the be-the-first line");
    ok(desk.pair.includes("hd333-pair") && desk.pair.includes("View December standings →") && !desk.pair.includes("hd324-fame") && !desk.pair.includes("hd302-vote324"), "(1) desktop PAIR: two-up cards + the View standings link (Round 335 label); no fame block, no card Vote door");
    ok(desk.swipe.includes("hd333-row") && desk.swipe.includes("1–2 of 5") && desk.swipe.includes("View December standings →"), "(1) desktop SWIPE: the row, the position line and the standings link (Round 335 label)");
    await ctxP.close();
  } finally { await stop(A); }

  /* ================= Boot B — pinned 2026-12-03 fixture (the crowning stands) ================= */
  const B = boot(NIGHTLY_B, 9334);
  try {
    ok(await waitUp(B), "boot B (2026-12-03 fixture) comes up");
    const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageB = await ctxB.newPage();
    pageB.on("pageerror", (e) => console.log("  [pageerror:phoneB]", String(e).slice(0, 200)));
    await pageB.goto(B.base + "/", { waitUntil: "domcontentloaded" });
    await pageB.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && !!document.querySelector("#homeLbRows230 .hlb333-feat"), null, { timeout: 60000 });
    await sleep(1200);
    console.log("— (2) winner line, native on the post-crowning fixture —");
    const nat = await pageB.evaluate(() => {
      const el = document.querySelector("#homeLbWinner326");
      return { hidden: el.hidden, text: el.textContent.replace(/\s+/g, " ").trim() };
    });
    ok(nat.hidden === false && nat.text === WINNER_LINE, `(2) boot B: the real November crowning renders the line with no drive ("${nat.text}")`);
    await pageB.locator("#homeLbWinner326 .winner-link326").click();
    await sleep(1200);
    const bFeed = await pageB.evaluate(() => (typeof feed189 !== "undefined" && feed189 && feed189.open) === true);
    ok(bFeed === true, "(2) boot B: the line opens Kameron's winning play");
    await ctxB.close();
  } finally { await stop(B); }

  await browser.close();
} catch (e) {
  fail++;
  console.log("  FAIL (exception)", e && e.message ? e.message : e);
} finally {
  console.log(`\ntest-r333: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}

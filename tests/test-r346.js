/* Round 346 test — the DESKTOP standings card becomes a
   compact list (2026-12-10).
   After R345, a live inventory showed the December
   contest still presented TWICE on the desktop
   homepage: the R342 hero's contender cards AND the
   standings card's own entry cards (the phone's
   homeHotmHtml333 cards — media stills, Vote buttons,
   the View-All footer), plus the November winner shown
   twice (the hero's winner strip AND the R333 winner
   line R344's relocation carried under the card).
   Emil picked the compact-list fix. R346:
   - (A) Statics: pins at v346; app.js carries the
     compact builder (hd346CompactRowsHtml) riding the
     EXISTING render path — renderHomeLb230 branches on
     the desk gate, hd344PlaceStandings re-runs the
     renderer across the breakpoint (homeLbMode346);
     the winner line stands down under the gate
     (showWin346); the phone builder homeHotmHtml333 is
     byte-standing (entry cards, Vote buttons, the
     View-All footer on homeLbVote324); styles.css
     carries the desk-gated .hlb346 rules with the count
     at the R345 treatment (17px/800); the R345 rules
     and the tie note stand where they were.
   - (B) Fixture ground truth (same as R342–R345).
   - (C) Desktop 1440px: the card stands in the desk
     flow headed "December Standings"; its rows are the
     compact list — one .hlb346-row (fixture: Charlotte
     alone) carrying badge "#1", the name, the title and
     the count at 17px/800; NO entry media cards, NO
     Vote buttons, NO View-All footer inside the card;
     the tie note directly beneath the rows, wording
     exact; vote-purpose + enter lines stand; the
     winner line under the card is stood down and the
     hero's winner strip is the ONE winner presentation
     on the page; the hero keeps its contender card(s)
     with named Vote buttons. Then two live-render
     proofs: a vote-count change repaints the compact
     row through renderHomeLb230 (the rows are the live
     render, not a stale transform), and a synthetic
     second entry (Kameron's play at an equal vote —
     the live December T-1 shape) renders TWO compact
     rows badged T-1 with the hero at two contender
     cards, then restores. The hero standings door
     still scrolls the card into view, and clicking a
     compact row opens the play (feed or detail).
   - (D) Resize across the breakpoint: shrinking to
     390px restores the phone presentation (entry
     cards, winner line, standing heading); growing
     back re-applies the compact list.
   - (E) Phone 390px (fresh page): full regression —
     featured entry card with its Vote button, the
     winner line under the card, the standing HotM
     heading, the count at 17px/800, no compact rows,
     no overflow.
   Fixture PIN: the 2026-12-04 nightly, as R342–R345
   (the 2026-12-02 night has rotated off disk). On that
   fixture December has ONE entry (Charlotte, play 79,
   1 vote) and November's crowned winner is Kameron
   (play 75). Run from the tree root:
   node tests/test-r346.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-04");
const PORT = 9346;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r346-owner-token";
const SHOTS = path.join(ROOT, "shots-r346");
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
  ok(index.includes('src="app.js?v=346"') && index.includes('href="styles.css?v=346"'), "A: index.html pins app.js + styles at v346");
  const builder346 = appJs.slice(appJs.indexOf("function hd346CompactRowHtml"), appJs.indexOf("function renderHomeLb230()"));
  ok(appJs.includes("function hd346CompactRowHtml") && builder346.includes("contestRanks335(entries)") && builder346.includes("hotmBadge335"), "A: app.js carries the compact builder, ranked by the standing tie-aware helpers");
  const row346 = appJs.slice(appJs.indexOf("function hd346CompactRowHtml"), appJs.indexOf("function hd346CompactRowsHtml"));
  ok(row346.includes("homeLbOpenPlay243(${h.id},'month')") && row346.includes("hlb346-count") && !row346.includes("toggleVote"), "A: the compact row rides the standing play door (homeLbOpenPlay243) and carries NO vote control");
  const render346 = appJs.slice(appJs.indexOf("function renderHomeLb230()"), appJs.indexOf("function renderHomeLb230()") + 14000);
  ok(render346.includes("if (desk346)") && render346.includes("rows.innerHTML = hd346CompactRowsHtml(entries)") && render346.includes("rows.innerHTML = homeHotmHtml333(entries)"), "A: renderHomeLb230 branches on the desk gate — compact list on desktop, the standing entry cards off it (the live render path, not a DOM transform)");
  ok(render346.includes("const showWin346 = champ333 && !desk346;") && render346.includes("winEl326.hidden = !showWin346"), "A: the winner line stands down under the desk gate only (showWin346) — the phone keeps it in every mode");
  const place346 = appJs.slice(appJs.indexOf("function hd344PlaceStandings()"), appJs.indexOf("function hd345CardHead()"));
  ok(place346.includes("homeLbMode346 !== want346") && place346.includes("renderHomeLb230()"), "A: hd344PlaceStandings re-runs the renderer when a paint or breakpoint crossing finds the rows on the wrong side (homeLbMode346)");
  const phoneBuilder = appJs.slice(appJs.indexOf("function homeHotmHtml333"), appJs.indexOf("window.homeHotmScroll333"));
  ok(phoneBuilder.includes("hlb333-viewall") && phoneBuilder.includes('onclick="homeLbVote324()"') && phoneBuilder.includes("homeHotmCard333"), "A: the phone builder homeHotmHtml333 is byte-standing — entry cards, Vote buttons and the View-All footer untouched");
  const countRule346 = css.slice(css.indexOf(".hlb346-count{"), css.indexOf("}", css.indexOf(".hlb346-count{")));
  ok(css.includes("body.desk-home302 #homeLb230 .hlb346-row{") && countRule346.includes("font-size:17px") && countRule346.includes("font-weight:800"), "A: styles.css carries the desk-gated compact-row rules; the compact count keeps the R345 treatment (17px/800)");
  ok(css.includes("#homeLb230 .hlb333-count{font-size:17px;font-weight:800}") && css.includes("body.desk-home302 .hd342-count{font-size:17px;font-weight:800}"), "A: the R345 count rules stand unchanged (phone card count + hero count)");
  const TIE_TEXT = "Tied entries share the rank. The month's winner is crowned from the top plays when the month ends.";
  ok((index.match(/id="monthTieNote335"/g) || []).length === 1 && index.includes(TIE_TEXT), "A: exactly one tie note, wording byte-exact (R335)");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r346-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r346@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  console.log(`    (server pid ${srv.pid})`);
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    const contest0 = (await get("/api/contest?voterToken=r346probe")).json;
    const entries0 = contest0.entries || [];
    ok(contest0.period === "2026-12" && entries0.length === 1 && entries0[0].id === 79, `B: fixture ground truth — December has one entry (play 79) (saw period ${contest0.period}, ${entries0.length} entries)`);
    const all0 = (await get("/api/highlights?division=all&sort=top")).json.highlights || [];
    const kam = all0.find((h) => h.id === 75);
    ok(!!kam && (kam.crowns || []).some((c) => c.kind === "monthly"), "B: fixture ground truth — Kameron (75) holds the monthly crown");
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
    const compactSettled = (page) => pollUntil(page, () => {
      const t = document.querySelector("#homeLb230 .hlb311-title");
      return !!t && t.textContent.trim() === "December Standings" && !!document.querySelector("#homeLb230 .hlb346-row");
    });

    /* ---------- (C) desktop at 1440px ---------- */
    console.log("— (C) desktop: the compact standings list —");
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    ok(await compactSettled(page), "C: the card settles into the desktop presentation — \"December Standings\" over compact rows");
    const desk = await page.evaluate(() => {
      const sec = document.getElementById("homeLb230");
      const rows = document.getElementById("homeLbRows230");
      const note = document.getElementById("monthTieNote335");
      const nr = note.getBoundingClientRect(), rr = rows.getBoundingClientRect();
      const row = sec.querySelector(".hlb346-row");
      const cnt = sec.querySelector(".hlb346-count");
      const cc = cnt ? getComputedStyle(cnt) : {};
      const heroStrip = document.getElementById("hd342Winner");
      const heroStripShown = !!heroStrip && heroStrip.getBoundingClientRect().height > 0 && heroStrip.textContent.includes("November");
      const winLine = document.getElementById("homeLbWinner326");
      const winLineShown = !!winLine && !winLine.hidden && winLine.getBoundingClientRect().height > 0 && !!winLine.querySelector(".winner-link326");
      return {
        inDesk: !!sec.closest("#homeDesk302"),
        titleText: sec.querySelector(".hlb311-title").textContent.trim(),
        rowCount: sec.querySelectorAll(".hlb346-row").length,
        badge: row ? (row.querySelector(".hlb346-badge") || {}).textContent || "" : "",
        name: row ? (row.querySelector(".hlb346-name") || {}).textContent || "" : "",
        rowTitle: row ? (row.querySelector(".hlb346-title") || {}).textContent || "" : "",
        countText: cnt ? cnt.textContent.trim() : "",
        countSize: cc.fontSize, countWeight: cc.fontWeight,
        entryCards: sec.querySelectorAll(".hlb333-card, .hd333-card").length,
        mediaImgs: rows.querySelectorAll("img, video").length,
        voteBtns: sec.querySelectorAll(".hlb333-vote, .hd333-vote").length,
        viewAll: sec.querySelectorAll(".hlb333-viewall, .hlb333-allrow, .hd333-viewall, .hd333-allrow").length,
        nonRowBtns: [...rows.querySelectorAll("button")].filter((b) => !b.classList.contains("hlb346-row")).length,
        noteShown: nr.height > 0 && !note.hidden,
        noteGap: Math.round(nr.top - rr.bottom),
        noteText: note.textContent.trim(),
        purposeShown: (() => { const p = sec.querySelector(".vote-purpose320"); return !!p && p.getBoundingClientRect().height > 0 && p.textContent.includes("vote for your favorite"); })(),
        enterShown: (() => { const e2 = sec.querySelector(".hlb311-enter"); return !!e2 && e2.getBoundingClientRect().height > 0 && e2.textContent.includes("Post your play to enter"); })(),
        heroCards: document.querySelectorAll("#hd342Hero .hd342-card").length,
        heroVoteBtns: document.querySelectorAll("#hd342Hero .hd342-votebtn").length,
        heroStripShown, winLineShown,
        winnerPresentations: (heroStripShown ? 1 : 0) + (winLineShown ? 1 : 0),
      };
    });
    ok(desk.inDesk && desk.titleText === "December Standings", `C: the standings card stands in the desk flow under the R345 heading (saw "${desk.titleText}")`);
    ok(desk.rowCount === 1 && desk.badge === "#1" && desk.name === "Charlotte" && desk.rowTitle.includes("Lightning-Fast Spinning Kick"), `C: one compact row — badge "${desk.badge}", name "${desk.name}", title "${desk.rowTitle}"`);
    ok(desk.countText === "1 vote" && desk.countSize === "17px" && desk.countWeight === "800", `C: the compact count keeps the R345 treatment — "${desk.countText}" at ${desk.countSize}/${desk.countWeight}`);
    ok(desk.entryCards === 0 && desk.mediaImgs === 0, `C: NO entry media cards inside the desktop card (${desk.entryCards} cards, ${desk.mediaImgs} media elements in the rows)`);
    ok(desk.voteBtns === 0 && desk.nonRowBtns === 0, `C: NO Vote buttons inside the desktop card — the only buttons in the rows are the rows themselves`);
    ok(desk.viewAll === 0, "C: NO \"View December standings →\" self-referential footer inside the card");
    ok(desk.noteShown && desk.noteGap >= -2 && desk.noteGap < 80 && desk.noteText === TIE_TEXT, `C: the tie note stands directly beneath the rows (gap ${desk.noteGap}px), wording exact`);
    ok(desk.purposeShown && desk.enterShown, "C: the vote-purpose line and \"Post your play to enter\" stand unchanged");
    ok(desk.heroCards >= 1 && desk.heroVoteBtns >= 1, `C: the hero keeps its contender card(s) with named Vote buttons (${desk.heroCards} card(s), ${desk.heroVoteBtns} button(s))`);
    ok(desk.heroStripShown && !desk.winLineShown && desk.winnerPresentations === 1, `C: exactly ONE November winner presentation on the desktop page — the hero's strip stands, the line under the card is stood down`);

    /* Screenshots: the homepage top, then the card. */
    await page.evaluate(() => { window.scrollTo(0, 0); });
    await sleep(400);
    await page.screenshot({ path: path.join(SHOTS, "desktop-home-top-1440.png"), fullPage: false });
    await page.evaluate(() => { document.getElementById("homeLb230").scrollIntoView({ block: "start" }); });
    await sleep(500);
    await page.screenshot({ path: path.join(SHOTS, "desktop-standings-card-1440.png"), fullPage: false });

    /* Live-render proof 1: a vote change repaints the
       compact row through the standing renderer. */
    const sync = await page.evaluate(() => {
      const e0 = CONTEST.entries[0];
      const read = () => (document.querySelector("#homeLb230 .hlb346-count") || {}).textContent || "";
      const before = read().trim();
      e0.voteCount = 7; renderHomeLb230();
      const during = read().trim();
      e0.voteCount = 1; renderHomeLb230();
      return { before, during, after: read().trim() };
    });
    ok(sync.before === "1 vote" && sync.during === "7 votes" && sync.after === "1 vote", `C: the compact rows are the LIVE render — a vote change repaints the count through renderHomeLb230 ("${sync.before}" → "${sync.during}" → "${sync.after}")`);

    /* Live-render proof 2: a second entry at an equal
       vote — the live December T-1 shape — renders two
       compact rows and a two-card hero, then restores. */
    const probe = await page.evaluate((kamE) => {
      const sec = document.getElementById("homeLb230");
      const orig = CONTEST.entries;
      CONTEST.entries = [orig[0], kamE];
      renderHomeLb230();
      if (typeof renderHomeDesk342 === "function") renderHomeDesk342();
      const rows = [...sec.querySelectorAll(".hlb346-row")];
      const out = {
        rowCount: rows.length,
        badges: rows.map((r) => ((r.querySelector(".hlb346-badge") || {}).textContent || "").trim()),
        names: rows.map((r) => ((r.querySelector(".hlb346-name") || {}).textContent || "").trim()),
        counts: rows.map((r) => ((r.querySelector(".hlb346-count") || {}).textContent || "").trim()),
        viewAll: sec.querySelectorAll(".hlb333-viewall, .hlb333-allrow").length,
        voteBtns: sec.querySelectorAll(".hlb333-vote").length,
        entryCards: sec.querySelectorAll(".hlb333-card").length,
        heroCards: document.querySelectorAll("#hd342Hero .hd342-card").length,
        heroVoteBtns: document.querySelectorAll("#hd342Hero .hd342-votebtn").length,
      };
      CONTEST.entries = orig;
      renderHomeLb230();
      if (typeof renderHomeDesk342 === "function") renderHomeDesk342();
      out.restoredRows = sec.querySelectorAll(".hlb346-row").length;
      out.restoredHeroCards = document.querySelectorAll("#hd342Hero .hd342-card").length;
      return out;
    }, kamEntry);
    ok(probe.rowCount === 2 && probe.badges.every((b) => b === "T-1") && probe.counts.every((c) => c === "1 vote"), `C: pair mode renders TWO compact rows, both badged T-1 at equal votes (badges ${probe.badges.join(", ")}, names ${probe.names.join(", ")})`);
    ok(probe.viewAll === 0 && probe.voteBtns === 0 && probe.entryCards === 0, "C: pair mode still carries no View-All footer, no Vote buttons, no entry cards inside the card");
    ok(probe.heroCards === 2 && probe.heroVoteBtns === 2, `C: the hero shows both contender cards with their Vote buttons in pair mode (${probe.heroCards} cards)`);
    ok(probe.restoredRows === 1 && probe.restoredHeroCards === 1, "C: the probe restores the standing single-entry render on both surfaces");

    /* The hero standings door still scrolls the card
       into view (R344/R345 behavior, re-proved). */
    await page.reload({ waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await compactSettled(page);
    let scrolled = false;
    for (let attempt = 0; attempt < 3 && !scrolled; attempt++) {
      await page.click(".hd342-standings");
      for (let i = 0; i < 7 && !scrolled; i++) {
        await sleep(400);
        scrolled = await page.evaluate(() => {
          const r = document.getElementById("homeLb230").getBoundingClientRect();
          return window.scrollY > 100 && r.top > -80 && r.top < 300;
        });
      }
    }
    ok(scrolled, "C: clicking the hero standings button still smooth-scrolls the standings card into view");

    /* Row click opens the play (the feed, or the
       detail fallback — either is the standing door's
       landing). Reload first for a clean home state,
       retrying across repaints like R344's click test. */
    await page.reload({ waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await compactSettled(page);
    let opened = false;
    for (let attempt = 0; attempt < 3 && !opened; attempt++) {
      await page.click("#homeLb230 .hlb346-row").catch(() => {});
      opened = await pollUntil(page, () => {
        const f = document.getElementById("feed189");
        const d = document.getElementById("playDetail");
        return (!!f && !f.hidden) || (!!d && !d.hidden);
      }, 8);
    }
    ok(opened, "C: clicking a compact row opens the play through homeLbOpenPlay243 (feed or detail)");

    /* ---------- (D) resize across the breakpoint ---------- */
    console.log("— (D) resize restore / re-apply —");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await compactSettled(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const phoneRestored = await pollUntil(page, () => {
      const t = document.querySelector("#homeLb230 .hlb311-title");
      return !!t && t.textContent.includes("Hype of the Month") && !!document.querySelector("#homeLb230 .hlb333-card");
    });
    const shrunk = await page.evaluate(() => {
      const sec = document.getElementById("homeLb230");
      const w = document.getElementById("homeLbWinner326");
      return {
        compactRows: sec.querySelectorAll(".hlb346-row").length,
        voteBtns: sec.querySelectorAll(".hlb333-vote").length,
        winnerLineShown: !!w && !w.hidden && w.getBoundingClientRect().height > 0,
      };
    });
    ok(phoneRestored && shrunk.compactRows === 0 && shrunk.voteBtns >= 1 && shrunk.winnerLineShown, "D: shrinking to 390px restores the phone presentation — entry cards with Vote buttons, the winner line, the standing heading, no compact rows");
    await page.setViewportSize({ width: 1440, height: 1100 });
    const deskBack = await compactSettled(page);
    const regrown = await page.evaluate(() => {
      const w = document.getElementById("homeLbWinner326");
      return { winnerLineShown: !!w && !w.hidden && w.getBoundingClientRect().height > 0 };
    });
    ok(deskBack && !regrown.winnerLineShown, "D: growing back to 1440px re-applies the compact list and stands the winner line down again");
    await page.close();

    /* ---------- (E) phone at 390px ---------- */
    console.log("— (E) phone at 390px —");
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
      return {
        titleText: title.textContent.trim(),
        compactRows: sec.querySelectorAll(".hlb346-row").length,
        entryCards: sec.querySelectorAll(".hlb333-card").length,
        voteBtns: sec.querySelectorAll(".hlb333-vote").length,
        countSize: cc.fontSize, countWeight: cc.fontWeight, countText: count ? count.textContent.trim() : "",
        winnerLineShown: !!w && !w.hidden && w.getBoundingClientRect().height > 0 && (w.textContent || "").includes("November Winner"),
        docOverflow: document.documentElement.scrollWidth - window.innerWidth,
        cardOverflow: sec.scrollWidth - sec.clientWidth,
      };
    });
    ok(phone.titleText.includes("Hype of the Month"), `E: the phone card title is unchanged — "${phone.titleText}"`);
    ok(phone.entryCards >= 1 && phone.voteBtns >= 1 && phone.compactRows === 0, `E: the phone keeps its entry card(s) with Vote buttons (${phone.entryCards} card(s), ${phone.voteBtns} button(s)) — no compact rows`);
    ok(phone.winnerLineShown, "E: the winner line under the card stands on the phone, as R333 left it");
    ok(phone.countSize === "17px" && phone.countWeight === "800", `E: the phone HotM card count keeps the R345 treatment — ${phone.countSize}/${phone.countWeight} ("${phone.countText}")`);
    ok(phone.docOverflow <= 1 && phone.cardOverflow <= 1, `E: no layout overflow at 390px (document ${phone.docOverflow}px, card ${phone.cardOverflow}px)`);
    await mob.evaluate(() => { document.getElementById("homeLb230").scrollIntoView({ block: "start" }); });
    await sleep(400);
    await mob.screenshot({ path: path.join(SHOTS, "phone-card-390.png"), fullPage: false });
    await mob.close();
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGTERM");
  }
  console.log(`\nR346: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });

/* Round 345 test — bigger/bolder vote counts + the
   desktop standings card's heading (2026-12-10).
   Emil, on the live homepage: "the vote count should be
   bigger and bolder" (approved for BOTH the standings
   rows and the hero contender cards), and the desktop
   card R344 stood up still titled itself "Hype of the
   Month" — a second HotM section under the hero.
   R345:
   - (A) Statics: pins at v345; the R345 count rules stand
     (#homeLb230 .hlb333-count and the desk-gated
     .hd342-count at 17px/800); the standing base rules are
     unchanged (.hlb333-count 13.5px/700 base, the Month
     view's .fame-votes-pill134 at its 12.5px/800 base —
     the enlargement is scoped to the homepage card, so
     the standalone Leaderboard / Month view, the gallery,
     board tiles and play pages are untouched); app.js
     carries hd345CardHead riding hd344PlaceStandings; the
     static card markup still carries the standing title
     (the swap is runtime-only, desktop-gated); the tie
     note stands where R343/R344 left it.
     NOTE on the count element: since Round 333 the
     homepage card's standings entries render as
     homeHotmHtml333 entry cards, whose vote count is
     .hlb333-count — there is no .fame-votes-pill134
     inside #homeLb230 in any mode (the pill renders only
     in the standalone Month / Hall of Fame views). The
     card's count and the phone HotM cards' count are one
     and the same element.
   - (B) Fixture ground truth (same as R342–R344).
   - (C) Desktop 1440px: the card stands in the desk flow;
     its heading reads "December Standings" (the fixture
     month, from the live period), the trophy is gone, the
     month line stands down, and NO visible "Hype of the
     Month" text remains anywhere inside #homeLb230 —
     while the hero still carries the HotM title. The
     card's count and the hero card's count both compute
     17px/800 (baseline 13.5px/700). The tie note stands
     directly beneath the rows. The hero standings button
     still smooth-scrolls the card into view. Finally:
     the fame pill renders NOWHERE in the app — both of
     its hosts (#monthRows, #fameList) were retired in
     Round 232 and renderMonth / renderFame write to them
     as guarded no-ops — so the scoping proof is static
     (its base rule byte-unchanged, no rule enlarging it,
     in (A)) plus a live count of zero pill elements in
     the document.
   - (D) Resize across the breakpoint: shrinking to 390px
     restores the standing head (trophy + "Hype of the
     Month" + the month line); growing back re-applies
     "December Standings".
   - (E) Phone 390px (fresh page): the card title is
     still "Hype of the Month" with its trophy and month
     line; the count computes 17px/800; no layout
     overflow (document, card, and a synthetic pair-mode
     probe built with the app's own homeHotmHtml333 at a
     two-digit vote count — the live December shape).
   Fixture PIN: the standing rule pins suites to the
   2026-12-02 nightly, but that night has ROTATED OFF
   DISK (nightly/ now starts at 2026-12-04). Like R342–
   R344, this suite pins the earliest surviving night,
   2026-12-04. On that fixture December has ONE entry
   (Charlotte, play 79, 1 vote) and November's crowned
   winner is Kameron (play 75). Run from the tree root:
   node tests/test-r345.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-04");
const PORT = 9345;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r345-owner-token";
const SHOTS = path.join(ROOT, "shots-r345");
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
  ok(index.includes('src="app.js?v=345"') && index.includes('href="styles.css?v=345"'), "A: index.html pins app.js + styles at v345");
  ok(css.includes("#homeLb230 .hlb333-count{font-size:17px;font-weight:800}"), "A: the card's count rule stands — 17px/800, scoped to #homeLb230");
  ok(css.includes("body.desk-home302 .hd342-count{font-size:17px;font-weight:800}"), "A: the desk hero count rule stands — 17px/800 under the desk gate");
  ok(css.includes(".hlb333-count{font-size:13.5px;font-weight:700"), "A: the standing .hlb333-count base rule is unchanged (13.5px/700) — the enlargement is the scoped override only");
  const pillBase = css.slice(css.indexOf(".fame-votes-pill134{"), css.indexOf("}", css.indexOf(".fame-votes-pill134{")));
  const pillSizes = [...css.matchAll(/\.fame-votes-pill134[^{]*\{([^}]*)\}/g)].map((m) => { const f = m[1].match(/font-size:([\d.]+px)/); return f ? f[1] : null; }).filter(Boolean);
  ok(pillBase.includes("font-size:12.5px") && pillBase.includes("font-weight:800") && pillSizes.length > 0 && pillSizes.every((s) => s === "12.5px" || s === "13.5px"), `A: every .fame-votes-pill134 rule keeps a standing font-size (${pillSizes.join(", ")}) — base 12.5px/800 unchanged, NO rule enlarges the pill; the scoping held in the stylesheet (the legacy #homeLb230 pill rule declares position only, no size)`);
  ok(appJs.includes("function hd345CardHead()") && appJs.includes("`${mName345} Standings`") && appJs.includes("hd345HeadOrig"), "A: app.js carries hd345CardHead — the heading composed from the live period month, the standing head restorable");
  ok(appJs.includes("try { hd345CardHead(); }") && appJs.includes("try { hd344PlaceStandings(); }"), "A: the heading swap rides hd344PlaceStandings (every desk paint + resize), which renderHomeDesk302 still calls");
  ok(index.includes('<h3 class="hlb230-title hlb311-title">') && index.includes("Hype of the Month</h3>"), "A: the static card markup still carries the standing title — the swap is runtime-only, so the phone markup is untouched");
  ok(appJs.includes("window.homeLbVote324 = () => {") && appJs.includes('setMonthSub("month")'), "A: homeLbVote324 itself is unchanged");
  const TIE_TEXT = "Tied entries share the rank. The month's winner is crowned from the top plays when the month ends.";
  ok((index.match(/id="monthTieNote335"/g) || []).length === 1 && index.includes(TIE_TEXT), "A: exactly one tie note, wording byte-exact (R335)");
  const noteIdx = index.indexOf('id="monthTieNote335"');
  const lbIdx = index.indexOf('id="homeLb230"');
  const rowsIdx = index.indexOf('id="homeLbRows230"');
  ok(lbIdx > -1 && rowsIdx > lbIdx && noteIdx > rowsIdx, "A: R343 carry-over — the tie note sits inside #homeLb230, directly after #homeLbRows230");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r345-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r345@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  console.log(`    (server pid ${srv.pid})`);
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    const contest0 = (await get("/api/contest?voterToken=r345probe")).json;
    const entries0 = contest0.entries || [];
    ok(contest0.period === "2026-12" && entries0.length === 1 && entries0[0].id === 79, `B: fixture ground truth — December has one entry (play 79) (saw period ${contest0.period}, ${entries0.length} entries)`);
    const all0 = (await get("/api/highlights?division=all&sort=top")).json.highlights || [];
    const kam = all0.find((h) => h.id === 75);
    ok(!!kam && (kam.crowns || []).some((c) => c.kind === "monthly"), "B: fixture ground truth — Kameron (75) holds the monthly crown");

    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

    const dismissIntro = async (page) => {
      await page.waitForSelector("#deck", { timeout: 20000 });
      await page.evaluate(() => { const o = document.getElementById("homeIntro265"); if (o && !o.hidden && typeof closeIntro265 === "function") closeIntro265(); }).catch(() => {});
      await sleep(400);
    };
    /* Evaluate-polling settle (waitForFunction's rAF
       cadence stalls under this rig's CPU limits). */
    const pollUntil = async (page, fn, tries = 25) => {
      for (let i = 0; i < tries; i++) { if (await page.evaluate(fn)) return true; await sleep(400); }
      return false;
    };

    /* ---------- (C) desktop at 1440px ---------- */
    console.log("— (C) desktop: heading + counts —");
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await page.waitForSelector("#homeLb230 .hlb333-card, #homeLb230 .hlb326-feat", { timeout: 20000 });
    const headSettled = await pollUntil(page, () => {
      const t = document.querySelector("#homeLb230 .hlb311-title");
      return !!t && t.textContent.trim() === "December Standings";
    });
    ok(headSettled, "C: the card heading settles to the standings form on desktop");
    const desk = await page.evaluate(() => {
      const sec = document.getElementById("homeLb230");
      const title = sec.querySelector(".hlb311-title");
      const monthLine = document.getElementById("homeLbMonth311");
      const rows = document.getElementById("homeLbRows230");
      const note = document.getElementById("monthTieNote335");
      const nr = note.getBoundingClientRect(), rr = rows.getBoundingClientRect();
      /* Every VISIBLE leaf text inside the card — the
         no-second-HotM scan. */
      const leaves = [];
      sec.querySelectorAll("*").forEach((el) => {
        if (el.children.length) return;
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") return;
        const r = el.getBoundingClientRect();
        if (r.height <= 0 || r.width <= 0) return;
        const t = (el.textContent || "").trim();
        if (t) leaves.push(t);
      });
      const cardCount = sec.querySelector(".hlb333-count");
      const heroCount = document.querySelector("#hd342Hero .hd342-count");
      const cc = cardCount ? getComputedStyle(cardCount) : {};
      const hc = heroCount ? getComputedStyle(heroCount) : {};
      return {
        inDesk: !!sec.closest("#homeDesk302"),
        secShown: !sec.hidden && getComputedStyle(sec).display !== "none" && sec.getBoundingClientRect().height > 0,
        titleText: title.textContent.trim(),
        trophyGone: !sec.querySelector(".hlb311-trophy"),
        monthLineDisplay: getComputedStyle(monthLine).display,
        monthLineText: monthLine.textContent.trim(),
        visibleText: leaves.join(" | "),
        heroTitle: (document.querySelector(".hd342-title") || {}).textContent || "",
        cardCountSize: cc.fontSize, cardCountWeight: cc.fontWeight, cardCountText: cardCount ? cardCount.textContent.trim() : "",
        heroCountSize: hc.fontSize, heroCountWeight: hc.fontWeight, heroCountText: heroCount ? heroCount.textContent.trim() : "",
        noteShown: nr.height > 0 && !note.hidden,
        noteGap: Math.round(nr.top - rr.bottom),
        noteText: note.textContent.trim(),
        purposeShown: (() => { const p = sec.querySelector(".vote-purpose320"); return !!p && p.getBoundingClientRect().height > 0 && p.textContent.includes("vote for your favorite"); })(),
        enterShown: (() => { const e2 = sec.querySelector(".hlb311-enter"); return !!e2 && e2.getBoundingClientRect().height > 0 && e2.textContent.includes("Post your play to enter"); })(),
        winnerLineShown: (() => { const w = document.getElementById("homeLbWinner326"); return !!w && !w.hidden && w.getBoundingClientRect().height > 0; })(),
      };
    });
    ok(desk.inDesk && desk.secShown, "C: the standings card stands visible in the desktop flow (R344 carry-over)");
    ok(desk.titleText === "December Standings", `C: the card heading reads "December Standings" — the fixture month from the live period (saw "${desk.titleText}")`);
    ok(desk.trophyGone && desk.monthLineDisplay === "none" && desk.monthLineText === "December", `C: the trophy title is gone and the month line stands down under the gate (its text still fills from the period: "${desk.monthLineText}")`);
    ok(!desk.visibleText.includes("Hype of the Month"), "C: NO visible \"Hype of the Month\" text anywhere inside the desktop card");
    ok(desk.heroTitle.includes("Hype of the Month"), `C: the hero still carries the one Hype of the Month title ("${desk.heroTitle.trim()}")`);
    ok(desk.cardCountSize === "17px" && desk.cardCountWeight === "800", `C: the standings count is bigger + bolder — ${desk.cardCountSize}/${desk.cardCountWeight} vs the 13.5px/700 baseline ("${desk.cardCountText}")`);
    ok(desk.heroCountSize === "17px" && desk.heroCountWeight === "800", `C: the hero contender count is bigger + bolder — ${desk.heroCountSize}/${desk.heroCountWeight} vs the 13.5px/700 baseline ("${desk.heroCountText}")`);
    ok(desk.purposeShown && desk.enterShown && desk.winnerLineShown, "C: everything else in the card stands — vote-purpose line, 'Post your play to enter', the winner line");
    ok(desk.noteShown && desk.noteGap >= -2 && desk.noteGap < 80 && desk.noteText === TIE_TEXT, `C: the tie note stands directly beneath the rows (gap ${desk.noteGap}px), wording exact`);

    /* Screenshots: the hero, then the standings card. */
    await page.evaluate(() => { window.scrollTo(0, 0); });
    await sleep(400);
    await page.screenshot({ path: path.join(SHOTS, "desktop-hero-1440.png"), fullPage: false });
    await page.evaluate(() => { document.getElementById("homeLb230").scrollIntoView({ block: "start" }); });
    await sleep(500);
    await page.screenshot({ path: path.join(SHOTS, "desktop-standings-card-1440.png"), fullPage: false });

    /* The hero standings door still scrolls the card
       into view (R344 behavior, re-proved under R345). */
    await page.reload({ waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await page.waitForSelector("#homeLb230 .hlb333-card, #homeLb230 .hlb326-feat", { timeout: 20000 });
    let settled = false;
    for (let attempt = 0; attempt < 3 && !settled; attempt++) {
      await page.click(".hd342-standings");
      for (let i = 0; i < 7 && !settled; i++) {
        await sleep(400);
        settled = await page.evaluate(() => {
          const r = document.getElementById("homeLb230").getBoundingClientRect();
          return window.scrollY > 100 && r.top > -80 && r.top < 240;
        });
      }
    }
    ok(settled, "C: clicking the hero standings button still smooth-scrolls the standings card into view");
    await sleep(400);
    await page.screenshot({ path: path.join(SHOTS, "desktop-standings-scrolled-1440.png"), fullPage: false });

    /* The fame pill's dormancy, live: open the Month
       view (the standings door's own target) and count
       pill elements in the whole document. Both pill
       hosts were retired in Round 232 (#monthRows and
       #fameList are absent from the markup; the renders
       that wrote to them are guarded no-ops), so the
       pill renders nowhere — its standing size is the
       static proof in (A), and the counts that DO render
       (card + hero, measured above) are the enlarged
       ones. (Last on this page: it navigates.) */
    await page.evaluate(() => { homeLbVote324(); });
    const monthShown = await pollUntil(page, () => document.getElementById("viewMonth").hidden === false, 15);
    const pillCount = await page.evaluate(() => document.querySelectorAll(".fame-votes-pill134").length);
    ok(monthShown && pillCount === 0, `C: the Month view opens via the standing door and the fame pill renders nowhere in the document (${pillCount} elements) — dormant since Round 232, untouched by this round`);

    /* ---------- (D) resize across the breakpoint ---------- */
    console.log("— (D) resize restore / re-apply —");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#homeLb230 .hlb333-card, #homeLb230 .hlb326-feat", { timeout: 20000 });
    await pollUntil(page, () => { const t = document.querySelector("#homeLb230 .hlb311-title"); return !!t && t.textContent.trim() === "December Standings"; });
    await page.setViewportSize({ width: 390, height: 844 });
    const restored = await pollUntil(page, () => {
      const t = document.querySelector("#homeLb230 .hlb311-title");
      return !!t && t.textContent.includes("Hype of the Month");
    });
    const shrunkHead = await page.evaluate(() => {
      const sec = document.getElementById("homeLb230");
      const ml = document.getElementById("homeLbMonth311");
      return {
        inDesk: !!sec.closest("#homeDesk302"),
        trophyBack: !!sec.querySelector(".hlb311-trophy"),
        monthLineShown: getComputedStyle(ml).display !== "none" && ml.getBoundingClientRect().height > 0,
      };
    });
    ok(restored && shrunkHead.trophyBack && shrunkHead.monthLineShown && !shrunkHead.inDesk, "D: shrinking to 390px restores the standing head — trophy + \"Hype of the Month\" + the month line — and the section's standing home");
    await page.setViewportSize({ width: 1440, height: 900 });
    const reapplied = await pollUntil(page, () => { const t = document.querySelector("#homeLb230 .hlb311-title"); return !!t && t.textContent.trim() === "December Standings"; });
    ok(reapplied, "D: growing back to 1440px re-applies \"December Standings\"");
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
      const ml = document.getElementById("homeLbMonth311");
      const count = sec.querySelector(".hlb333-count");
      const cc = count ? getComputedStyle(count) : {};
      return {
        titleText: title.textContent.trim(),
        trophy: !!sec.querySelector(".hlb311-trophy"),
        monthLineShown: getComputedStyle(ml).display !== "none" && ml.getBoundingClientRect().height > 0,
        monthLineText: ml.textContent.trim(),
        countSize: cc.fontSize, countWeight: cc.fontWeight, countText: count ? count.textContent.trim() : "",
        docOverflow: document.documentElement.scrollWidth - window.innerWidth,
        cardOverflow: sec.scrollWidth - sec.clientWidth,
      };
    });
    ok(phone.titleText.includes("Hype of the Month") && phone.trophy, `E: the phone card title is unchanged — "${phone.titleText}" with its trophy`);
    ok(phone.monthLineShown && phone.monthLineText === "December", `E: the phone month line stands as before ("${phone.monthLineText}")`);
    ok(phone.countSize === "17px" && phone.countWeight === "800", `E: the phone HotM card count is bigger + bolder — ${phone.countSize}/${phone.countWeight} vs the 13.5px/700 baseline ("${phone.countText}")`);
    ok(phone.docOverflow <= 1 && phone.cardOverflow <= 1, `E: no layout overflow at 390px (document ${phone.docOverflow}px, card ${phone.cardOverflow}px)`);

    /* Pair-mode probe: the live December shape (two
       entries) built with the app's own builder at a
       two-digit count — the widest voterow the enlarged
       count has to fit. Restores via the standing
       renderer afterwards. */
    const probe = await mob.evaluate(() => {
      const rows = document.getElementById("homeLbRows230");
      const e = (typeof CONTEST !== "undefined" && CONTEST && CONTEST.entries || [])[0];
      if (!e || typeof homeHotmHtml333 !== "function") return { ok: false, why: "no entry or builder" };
      const big = { ...e, voteCount: 12 };
      rows.innerHTML = homeHotmHtml333([big, { ...big }]);
      const pair = rows.querySelector(".hlb333-pair");
      if (!pair) return { ok: false, why: "no pair rendered" };
      const vr = [...rows.querySelectorAll(".hlb333-voterow")].map((v) => v.scrollWidth - v.clientWidth);
      const cnt = rows.querySelector(".hlb333-count");
      const ccs = cnt ? getComputedStyle(cnt) : {};
      const out = { ok: true, pairOverflow: pair.scrollWidth - pair.clientWidth, voterowOverflow: Math.max(...vr), countSize: ccs.fontSize, countText: cnt ? cnt.textContent.trim() : "" };
      renderHomeLb230();
      out.restored = !!rows.querySelector(".hlb333-feat");
      return out;
    });
    ok(probe.ok && probe.pairOverflow <= 1 && probe.voterowOverflow <= 1, `E: pair mode fits the enlarged count — pair overflow ${probe.pairOverflow}px, worst voterow overflow ${probe.voterowOverflow}px at "${probe.countText}" (${probe.countSize})`);
    ok(probe.ok && probe.restored, "E: the probe restores the standing featured render");
    await mob.evaluate(() => { document.getElementById("homeLb230").scrollIntoView({ block: "start" }); });
    await sleep(400);
    await mob.screenshot({ path: path.join(SHOTS, "phone-card-390.png"), fullPage: false });
    await mob.close();
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGTERM");
  }
  console.log(`\nR345: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });

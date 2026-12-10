/* Round 344 test — the DESKTOP standings fix (2026-12-10).
   R343 moved the Round 335 tie note under the homepage
   leaderboard's rows, but on desktop the section itself
   (#homeLb230) was display:none (the Round 302 desk gate's
   hide list), so the standings and the note were unreachable
   on desktop and the R342 hero's standings door rode
   homeLbVote324 into the Round 232-emptied Month board.
   R344:
   - (A) Statics: pins at v344; #homeLb230 is OUT of the
     desk hide list (the rest of the list intact); the R344
     desk rules stand (the section's wrap stands down in
     the desk wrap, #homeLbVote311 gated off under
     body.desk-home302); app.js carries hd344PlaceStandings
     + hd344StandingsDoor; the desk hero's standings doors
     (.hd342-standings, the desk mirror's .hd333-viewall)
     ride hd344StandingsDoor while the phone card's
     .hlb333-viewall still rides homeLbVote324, and
     homeLbVote324 itself is unchanged; the tie note still
     sits inside #homeLb230 directly after #homeLbRows230.
   - (B) Fixture ground truth (same as R342/R343).
   - (C) Desktop 1440px: #homeLb230 is VISIBLE, relocated
     into the desk wrap after the winner strip and before
     Watch Highlights; its content renders (month line,
     vote-purpose line, Charlotte's standings entry, the
     tie note visible directly beneath the rows with the
     exact wording, the "Post your play to enter" line);
     #homeLbVote311 computes display:none. Clicking the
     hero's standings button smooth-scrolls the standings
     section into view WITHOUT switching to the Month view.
   - (D) Resize across the breakpoint: shrinking to 390px
     restores the section to its standing home; growing
     back to 1440px relocates it again.
   - (E) Phone 390px (fresh page): the section is NOT in
     the desk section, the phone card + tie note render
     exactly as R343 left them, #homeLbVote311 keeps its
     standing state (hidden, as since Round 333), and
     homeLbVote324 still opens the Month view — the
     standing door behavior.
   Fixture PIN: the standing rule pins suites to the
   2026-12-02 nightly, but that night has ROTATED OFF
   DISK (nightly/ now starts at 2026-12-04). Like R342
   and R343, this suite pins the earliest surviving night,
   2026-12-04. On that fixture December has ONE entry
   (Charlotte, play 79, 1 vote) and November's crowned
   winner is Kameron (play 75). Run from the tree root:
   node tests/test-r344.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-04");
const PORT = 9344;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r344-owner-token";
const SHOTS = path.join(ROOT, "shots-r344");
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
const postJson = (p, obj, headers = {}) => req("POST", p, JSON.stringify(obj), { "content-type": "application/json", ...headers });

async function main() {
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics —");
  ok(index.includes('src="app.js?v=344"') && index.includes('href="styles.css?v=344"'), "A: index.html pins app.js + styles at v344");
  const hideBlock = css.slice(css.indexOf("body.desk-home302 #homeFeed265"), css.indexOf("body.desk-home302 .trust"));
  ok(!hideBlock.includes("#homeLb230") && hideBlock.includes("#homeMore230") && hideBlock.includes("#homeLife327") && hideBlock.includes("#homeBattle230"), "A: #homeLb230 is OUT of the desk hide list — the rest of the list stands intact");
  ok(css.includes("body.desk-home302 #homeLbVote311{display:none}"), "A: the card's Vote door button is gated off under the desk gate (R344 rule)");
  ok(css.includes("body.desk-home302 #homeLb230 .wrap{max-width:none"), "A: inside the desk wrap the section's own wrap stands down (the desk wrap carries the width)");
  ok(css.includes("body.desk-home302 #homeLb230{margin:30px 0 0"), "A: the relocated section takes the desk rhythm's spacing");
  ok(css.includes("body.desk-home302 #homeLb230 .hlb333-feat{max-width:720px}"), "A: a lone featured entry is capped at desk width (its media does not stretch the full wrap)");
  ok(appJs.includes("function hd344PlaceStandings()") && appJs.includes("window.hd344StandingsDoor"), "A: app.js carries the R344 placement + door functions");
  ok(appJs.includes("try { hd344PlaceStandings(); }"), "A: renderHomeDesk302 places the standings on every desk paint");
  ok(appJs.includes('class="hd342-standings" onclick="hd344StandingsDoor()"'), "A: the hero standings button rides hd344StandingsDoor");
  ok((appJs.match(/class="hd333-viewall" onclick="hd344StandingsDoor\(\)"/g) || []).length === 2, "A: the desk card mirror's View-all doors (pair + swipe) ride hd344StandingsDoor");
  ok((appJs.match(/class="hlb333-viewall" onclick="homeLbVote324\(\)"/g) || []).length === 2, "A: the PHONE card's View-all doors still ride homeLbVote324 — untouched");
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
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r344-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r344@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  console.log(`    (server pid ${srv.pid})`);
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    const contest0 = (await get("/api/contest?voterToken=r344probe")).json;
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

    /* ---------- (C) desktop at 1440px ---------- */
    console.log("— (C) desktop standings —");
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await page.waitForSelector("#homeLb230 .hlb333-card, #homeLb230 .hlb326-feat", { timeout: 20000 });
    const desk = await page.evaluate(() => {
      const sec = document.getElementById("homeLb230");
      const rows = document.getElementById("homeLbRows230");
      const note = document.getElementById("monthTieNote335");
      const winner = document.getElementById("hd342Winner");
      const watch = document.querySelector("#homeDesk302 .hd302-watch");
      const cs = getComputedStyle(sec);
      const sr = sec.getBoundingClientRect(), rr = rows.getBoundingClientRect(), nr = note.getBoundingClientRect();
      const purpose = sec.querySelector(".vote-purpose320");
      const enter = sec.querySelector(".hlb311-enter");
      return {
        secHidden: sec.hidden,
        secDisplay: cs.display,
        secH: Math.round(sr.height),
        inDesk: !!sec.closest("#homeDesk302"),
        afterWinner: !!(winner.compareDocumentPosition(sec) & Node.DOCUMENT_POSITION_FOLLOWING),
        beforeWatch: !!(sec.compareDocumentPosition(watch) & Node.DOCUMENT_POSITION_FOLLOWING),
        monthLine: (document.getElementById("homeLbMonth311") || {}).textContent || "",
        purposeShown: !!purpose && purpose.getBoundingClientRect().height > 0 && purpose.textContent.includes("vote for your favorite"),
        rowsText: rows.textContent,
        rowsHasCard: !!rows.querySelector(".hlb333-card, .hlb326-feat"),
        featW: (() => { const f = rows.querySelector(".hlb333-feat"); return f ? Math.round(f.getBoundingClientRect().width) : 0; })(),
        cardStyle: (() => { const c = sec.querySelector(".hlb311-card"); const cs2 = getComputedStyle(c); return { border: cs2.borderTopWidth, bg: cs2.backgroundImage, radius: cs2.borderTopLeftRadius }; })(),
        monthCaps: getComputedStyle(document.getElementById("homeLbMonth311")).textTransform,
        enterBtnColor: getComputedStyle(sec.querySelector(".hlb311-enter-btn")).color,
        noteHidden: note.hidden,
        noteShown: nr.height > 0,
        noteGap: Math.round(nr.top - rr.bottom),
        noteText: note.textContent.trim(),
        vote311Display: getComputedStyle(document.getElementById("homeLbVote311")).display,
        enterShown: !!enter && enter.getBoundingClientRect().height > 0 && enter.textContent.includes("Post your play to enter"),
        winnerLineShown: (() => { const w = document.getElementById("homeLbWinner326"); return !!w && !w.hidden && w.getBoundingClientRect().height > 0; })(),
      };
    });
    ok(!desk.secHidden && desk.secDisplay !== "none" && desk.secH > 0, `C: the standings section is VISIBLE on desktop (display ${desk.secDisplay}, height ${desk.secH})`);
    ok(desk.inDesk && desk.afterWinner && desk.beforeWatch, "C: the section sits in the desk layout — after the winner strip, before Watch Highlights");
    ok(desk.monthLine === "December" && desk.purposeShown, `C: the card's month line + vote-purpose line render ("${desk.monthLine}")`);
    ok(desk.rowsHasCard && desk.rowsText.includes("Charlotte"), "C: the standings rows render — Charlotte's December entry stands in the section");
    ok(desk.featW > 300 && desk.featW <= 760, `C: the lone featured entry is capped at desk width (${desk.featW}px of the ~1140px card)`);
    ok(desk.cardStyle.border === "1px" && desk.cardStyle.bg.includes("linear-gradient") && desk.cardStyle.radius === "18px", `C: the card carries its treatment on desktop (gold hairline, warm gradient, 18px radius — border ${desk.cardStyle.border}, radius ${desk.cardStyle.radius})`);
    ok(desk.monthCaps === "uppercase" && desk.enterBtnColor === "rgb(212, 175, 55)", `C: the month line reads in letterspaced caps and the entry link is gold (transform ${desk.monthCaps}, link ${desk.enterBtnColor})`);
    ok(!desk.noteHidden && desk.noteShown && desk.noteGap >= -2 && desk.noteGap < 80, `C: the tie note is VISIBLE directly beneath the rows (gap ${desk.noteGap}px)`);
    ok(desk.noteText === TIE_TEXT, "C: the tie note's wording is exact");
    ok(desk.vote311Display === "none", `C: the card's own Vote door button is hidden on desktop (computed display: ${desk.vote311Display})`);
    ok(desk.enterShown, "C: the 'Post your play to enter' line renders");
    ok(desk.winnerLineShown, "C: the winner line under the card renders (the standing champion stands on the fixture)");

    /* Screenshot: the standings section with the note. */
    await page.evaluate(() => { document.getElementById("homeLb230").scrollIntoView({ block: "start" }); });
    await sleep(500);
    await page.screenshot({ path: path.join(SHOTS, "desktop-standings-1440.png"), fullPage: false });

    /* The hero standings door: a smooth scroll, NOT a
       view switch. Reload to the top first. */
    await page.reload({ waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await page.waitForSelector("#homeLb230 .hlb333-card, #homeLb230 .hlb326-feat", { timeout: 20000 });
    /* Instrument the fallback: if the door fell back to
       homeLbVote324 the counter moves. (On the home page
       the board's standing state is already the Month
       view — currentView "month", #viewMonth unhidden —
       so the invariants are UNCHANGED state + the counter
       at zero + the standings section in view.) */
    const before = await page.evaluate(() => {
      window.__lb344Calls = 0;
      const orig = window.homeLbVote324;
      window.homeLbVote324 = (...a) => { window.__lb344Calls++; return orig(...a); };
      return { y: window.scrollY, view: typeof currentView !== "undefined" ? currentView : null, monthHidden: document.getElementById("viewMonth").hidden };
    });
    /* Click with retry: the home load paints the desk hero
       several times (boot paint, contest paint, highlights
       paint), and a synthetic mousedown/mouseup pair that
       straddles a repaint lands on the replaced node and
       fires nothing — measured on this rig: the door is
       never at fault (the fallback counter stays at 0, the
       section stands visible in the desk wrap, the button
       is the hit target; a fresh-load click settles every
       time). A human re-taps; so does the suite. The
       invariants below are read after the click that lands.
       Settle is checked by evaluate-polling, not
       waitForFunction (rAF cadence stalls under this rig's
       CPU limits while the scroll has long since landed). */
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
    if (!settled) throw new Error("the standings door click never scrolled the section into view (3 attempts)");
    const afterClick = await page.evaluate(() => ({
      calls: window.__lb344Calls,
      view: typeof currentView !== "undefined" ? currentView : null,
      monthHidden: document.getElementById("viewMonth").hidden,
      deskShown: getComputedStyle(document.getElementById("homeDesk302")).display !== "none",
      scrollY: Math.round(window.scrollY),
      secTop: Math.round(document.getElementById("homeLb230").getBoundingClientRect().top),
    }));
    ok(afterClick.calls === 0 && afterClick.scrollY > 100 && afterClick.view === before.view && afterClick.monthHidden === before.monthHidden && afterClick.deskShown, `C: clicking the hero standings button smooth-scrolls the standings into view — homeLbVote324 never fired, no view switch (scrollY ${before.y} → ${afterClick.scrollY}, section top ${afterClick.secTop}px)`);
    await sleep(400);
    await page.screenshot({ path: path.join(SHOTS, "desktop-standings-scrolled-1440.png"), fullPage: false });

    /* ---------- (D) resize across the breakpoint ---------- */
    console.log("— (D) resize restore / relocate —");
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(600);
    const shrunk = await page.evaluate(() => ({ inDesk: !!document.getElementById("homeLb230").closest("#homeDesk302") }));
    ok(!shrunk.inDesk, "D: shrinking to 390px restores the section to its standing home (out of the desk section)");
    await page.setViewportSize({ width: 1440, height: 900 });
    await sleep(600);
    const grown = await page.evaluate(() => ({ inDesk: !!document.getElementById("homeLb230").closest("#homeDesk302") }));
    ok(grown.inDesk, "D: growing back to 1440px relocates the section into the desk layout again");
    await page.close();

    /* ---------- (E) phone at 390px ---------- */
    console.log("— (E) phone regression at 390px —");
    const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mob.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(mob);
    await mob.waitForSelector("#homeLb230 .hlb333-card", { timeout: 20000 });
    const phone = await mob.evaluate(() => {
      const sec = document.getElementById("homeLb230");
      const note = document.getElementById("monthTieNote335");
      const rows = document.getElementById("homeLbRows230");
      const nr = note.getBoundingClientRect(), rr = rows.getBoundingClientRect();
      return {
        postVisible: getComputedStyle(document.getElementById("postPlayBtn")).display !== "none",
        navDisplay: getComputedStyle(document.querySelector(".desk-nav")).display,
        inDesk: !!sec.closest("#homeDesk302"),
        lbCards: sec.querySelectorAll(".hlb333-card").length,
        noteInLb: !!note.closest("#homeLb230"),
        noteHidden: note.hidden,
        noteShown: nr.height > 0,
        noteBelowRows: nr.top >= rr.bottom - 2,
        vote311Hidden: document.getElementById("homeLbVote311").hidden,
      };
    });
    ok(phone.postVisible, "E: the phone header keeps its + Post pill — visible at 390px");
    ok(phone.navDisplay === "none", "E: the desk nav never displays at 390px");
    ok(!phone.inDesk, "E: the standings section is NOT relocated on the phone — it keeps its standing home");
    ok(phone.lbCards >= 1, `E: the phone HotM card renders its entries as before (${phone.lbCards} cards)`);
    ok(phone.noteInLb && !phone.noteHidden && phone.noteShown && phone.noteBelowRows, `E: the tie note stands visibly under the standings rows (shown=${phone.noteShown}, below=${phone.noteBelowRows})`);
    ok(phone.vote311Hidden === true, "E: the card's Vote door button keeps its standing state on mobile (stood down by the renderer, as since Round 333)");
    await mob.evaluate(() => { document.getElementById("homeLb230").scrollIntoView({ block: "start" }); });
    await sleep(400);
    await mob.screenshot({ path: path.join(SHOTS, "phone-standings-note-390.png"), fullPage: false });
    /* homeLbVote324 unchanged on mobile: it still opens
       the Month view. (Last — it navigates away from the
       home flow.) */
    await mob.evaluate(() => { homeLbVote324(); });
    await mob.waitForFunction(() => document.getElementById("viewMonth").hidden === false, null, { timeout: 10000 });
    ok(true, "E: homeLbVote324 still opens the Month view on mobile — the standing door behavior");
    await mob.close();
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGTERM");
  }
  console.log(`\nR344: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });

/* Round 298 (2026-12-02, Emil): TWO phone-width fixes.
   Part 1 — the Hall of Fame row at PHONE width. Emil's
   screenshot of the live board (~390px)
   showed the champion's row broken two ways: (1) the title
   clipped mid-word — "Kameron · Walk-off game winner to
   make…" — under the .fame-info h4 2-line clamp; (2) the
   R297 crown pill fragmented across two lines inside the
   meta line ("Hype of the" / "Month · November 2026" in a
   broken pill outline), because .crown-chip was a plain
   inline span. R297's tests ran at desktop width, where
   everything fits on one line — this suite runs the fame
   assertions at 390×844 AND desktop.
   The fix (fame rows only — fameRowHtml134 adds the
   fame-row-hof298 class under opts.fame297; Month rows
   never carry it):
   - the fame title loses the clamp and wraps in full;
   - the crown chip (and its "+N more" sibling) is
     inline-block + nowrap wherever it rides, so it can
     never fragment;
   - the pill's natural width (~243px at 10.5px) exceeds
     the phone meta column (~158px at 390px, ~140px at
     360px — measured), so at ≤640px the meta-line copy
     (separator wrapped with it in .fame-crownwrap298)
     steps aside and the same chip renders on its own
     full-width line under the row (.fame-crownline298)
     at natural size. Above 640px the line stays hidden
     and the meta-line copy shows, exactly as R297 shipped.
   A. statics: pins v298; the hof class / wrap / line
   markup hooks shipped; the CSS rules shipped (unclamp,
   chip nowrap, the ≤640px line swap).
   B. fixture sanity (read-only API): November uncrowned,
   December = Charlotte's play 79 alone, no monthly crowns.
   Then crown play 75 for 2026-11 via the owner API (the
   R295 request shape).
   C. Chromium, PHONE viewport (390×844):
   C1. R296's default opens the board on Hall of Fame.
   C2. play 75's title is FULLY visible: the h4 text holds
   the whole title and nothing is clipped (scrollHeight
   fits clientHeight, and the box grew past the old
   2-line clamp height).
   C3. exactly one crown chip is visible; it is the
   full-width-line copy; its text is exactly
   "Hype of the Month · November 2026" on ONE line (height
   of a single line), fully inside the row, and the row
   shows no horizontal overflow (scrollWidth ≤ clientWidth).
   The Big Play moment chip is also one unbroken line.
   C4. play 71's fame row (uncrowned) has no crown chip.
   C5. This Month is unchanged: Charlotte's row 79 intact,
   no crown marker.
   D. Chromium, DESKTOP viewport (1280×900): the same
   checks against the meta-line copy — one visible chip,
   in the meta line, one line, inside the row; title
   unclipped; R296 default still fame.
   Part 2 — the studio build page's Subtotal bar (Emil's
   second screenshot): the R293 position:sticky bar floated
   under the Step 1 cards on his phone instead of pinning
   to the viewport bottom. Sticky bottom can never pin a
   box above its containing block's top edge (the bar is
   the steps pane's last child, ~700px into the page —
   measured in Chromium: at scrollY 0 the bar's bottom sat
   35px below the fold), and the panel's fill-both panelIn
   transform (identity matrix, not none) would defeat
   position:fixed the way Round 22 fenced for the upload
   form. The ≤640px fix: retire the studio-open panel's
   entry animation, take the bar fixed full-width with its
   content inset by the pane's padding stack (16+14+22+2
   = 54px), and give #hfProduct215 200px of bottom padding
   so the last section always scrolls clear of the bar.
   →305 (2026-12-03, Emil, "Move the bar into the page on
   phones"): the fixed overlay still covered the Step 1
   cards at the studio's opening position, so the bar is
   back IN FLOW on phones — position:static at the pane
   foot, no side insets, no bottom reserve. Section E below
   asserts the R305 behavior; section F (desktop sticky)
   is unchanged.
   E. PHONE (390×844), browse-mode studio: the bar is
   in flow with the panel transform gone, seated at the
   viewport bottom at scroll top / mid / bottom; the
   Moment Pack section ends fully above the bar at max
   scroll; Cards + Crown only paints $64.99; the Review
   order button runs the play-picker gate to the Review
   screen, where the bar is gone.
   F. DESKTOP (1280×900): the bar is still the R293 sticky
   bar, visible on the build screen at $110.00.
   Fixture discipline (house standard): a COPY of the
   PINNED 2026-12-02 nightly backup's DB in a throwaway
   DATA_DIR — the backup itself is never the server's DB.
   The Dec 2 backup predates the real crowning, so the fixture
   crowns its own November. The video / AI pipeline stays
   off (HH_NO_* kill switches, blank keys). */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
/* PINNED to the 2026-12-02 night (R305): the newest nightly
   carries the real Dec 2 crowning, which broke this suite's
   pre-crowning baselines from fixture drift (see AGENTS.md). */
const FIXTURE = path.join(NIGHTLY, "2026-12-02", "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: the 2026-12-02 nightly backup DB exists");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r298-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
const PORT = 8998, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r298-owner-token";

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

const api298 = async (method, p, body, owner) => {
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
  assert(home.includes('src="app.js?v=328"'), "A: app.js pin is v298");
  assert(home.includes('href="styles.css?v=328"'), "A: styles pin is v298");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("fame-row-hof298") && appSrc.includes('opts.fame297 ? " fame-row-hof298" : ""'), "A: fameRowHtml134 marks fame rows with fame-row-hof298 (fame297 rows only)");
  assert(appSrc.includes("fame-crownwrap298") && appSrc.includes("fame-crownline298"), "A: the separator wrap + the full-width crown line shipped in the row markup");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes(".fame-row-hof298 .fame-info h4{display:block;-webkit-line-clamp:none;overflow:visible}"), "A: the fame title clamp override shipped");
  assert(cssSrc.includes(".fame-row-hof298 .fame-info .crown-chip{display:inline-block;white-space:nowrap}"), "A: the fame crown chip is inline-block + nowrap");
  assert(cssSrc.includes(".fame-crownline298{display:none}") && cssSrc.includes(".fame-row-hof298 .fame-crownwrap298{display:none}") && cssSrc.includes(".fame-row-hof298 .fame-crownline298{display:block;grid-column:1/-1}"), "A: the ≤640px swap shipped — meta-line copy aside, full-width line shown");
  assert(cssSrc.includes("body.hf-studio-open205 .panel.active{animation:none}") && cssSrc.includes(".hf-stickybar293{position:static;padding-left:0;padding-right:0;box-shadow:none}") && cssSrc.indexOf(".hf-stickybar293{position:static") > cssSrc.indexOf(".hf-stickybar293{position:fixed") && cssSrc.includes("#hfProduct215{padding-bottom:16px}"), "A: part 2 as superseded by R305 — the retired panel animation stands, the ≤640px bar is back in flow (static, no insets, no shadow) after the R298 fixed rule, the bottom reserve is 16px");

  /* ---------- B. fixture sanity: no champion anywhere yet ---------- */
  const nov = await api298("GET", "/api/contest?period=2026-11");
  assert(nov.status === 200 && nov.body && nov.body.winnerId === null && (nov.body.entries || []).length === 8, "B: November stands uncrowned with its 8 entries");
  const dec = await api298("GET", "/api/contest");
  assert(dec.body && dec.body.period === "2026-12" && (dec.body.entries || []).length === 1 && dec.body.entries[0].id === 79, "B: December holds Charlotte's play 79 alone");
  const hl = await api298("GET", "/api/highlights?division=all&sort=top");
  const crowned = ((hl.body && hl.body.highlights) || []).filter((h) => (h.crowns || []).some((c) => c.kind === "monthly"));
  assert(crowned.length === 0, "B: no play carries a monthly crown yet");

  /* Crown November in the fixture (the R295 owner shape). */
  const crown = await api298("POST", "/api/contest/winner", { highlightId: 75, period: "2026-11" }, true);
  assert(crown.status === 200 && crown.body && crown.body.ok === true, "setup: crowning play 75 for 2026-11 in the fixture succeeded");

  /* ---------- C/D. Chromium at phone + desktop widths ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });

  const loadLb = async (page) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    /* →310 REPAIR (was →309): the arrival swipe feed is
       REMOVED — a plain landing IS the homepage again, so
       the loader goes straight to its content wait. */
    await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && typeof LAST_MONTH !== "undefined" && LAST_MONTH.period === "2026-11", null, { timeout: 20000 });
    /* →326: the fame rows this suite measures live in the
       card's RACE mode — with December's single entry the
       card renders featured and carries no fame rows, so
       drive a second entry in and re-render both widths. */
    await page.evaluate(() => { try { const e71 = { ...ALL_PLAYS.find((p) => p.id === 71), voteCount: 0, hasVoted: false }; if (CONTEST.entries.length < 2) CONTEST.entries = [CONTEST.entries[0], e71]; renderHomeLb230(); if (typeof renderHomeDesk302 === "function") renderHomeDesk302(); } catch (e) {} });
    await page.waitForFunction(() => !!document.querySelector('#homeLbRows230 [data-tile-id="75"]'), null, { timeout: 20000 });
  };
  /* Geometry reader: the title's clip state, every crown
     chip in the row with its rendered box + which copy it
     is (meta line vs full-width line), and the row's own
     overflow state. A display:none copy measures 0×0. */
  const rowGeom = (page, id) => page.evaluate((rid) => {
    const row = document.querySelector(`#homeLbRows230 [data-tile-id="${rid}"]`);
    if (!row) return null;
    const rr = row.getBoundingClientRect();
    const h4 = row.querySelector(".fame-info h4");
    const chips = [...row.querySelectorAll(".fame-crown297")].map((chip) => {
      const r = chip.getBoundingClientRect();
      return {
        text: chip.textContent.trim(),
        w: r.width, h: r.height,
        inside: r.left >= rr.left - 1 && r.right <= rr.right + 1 && r.bottom <= rr.bottom + 1,
        inMeta: !!chip.closest(".fame-info p"),
        inLine: !!chip.closest(".fame-crownline298"),
      };
    });
    const moment = row.querySelector(".moment-chip162");
    const mr = moment ? moment.getBoundingClientRect() : null;
    return {
      rank: row.querySelector(".fame-rank")?.textContent.trim(),
      pill: row.querySelector(".fame-votes-pill134")?.textContent.trim(),
      text: row.textContent,
      h4Text: h4 ? h4.textContent.trim() : "",
      h4ClientH: h4 ? h4.clientHeight : 0,
      h4ScrollH: h4 ? h4.scrollHeight : 0,
      rowClientW: row.clientWidth, rowScrollW: row.scrollWidth,
      chips, visibleChips: chips.filter((c) => c.w > 0 && c.h > 0),
      momentH: mr ? mr.height : 0,
    };
  }, id);

  /* ----- C. phone: 390×844 ----- */
  const ctxP = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageP = await ctxP.newPage();
  pageP.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await loadLb(pageP);
  const tabP = await pageP.evaluate(() => homeLbTab230);
  assert(tabP === "month", "C1 (phone): →324 — no R296 flip: the card's tab state stays This Month and the champion's row renders in the Hall of Fame block below the race — got \"" + tabP + "\"");
  const p75 = await rowGeom(pageP, 75);
  assert(!!p75 && p75.h4Text.includes("Kameron") && p75.h4Text.includes("· Walk-Off Sends Them to the Playoffs") && !p75.h4Text.includes("Kameron's"), "C2 (phone): the h4 holds the FULL title — got \"" + (p75 && p75.h4Text) + "\" — →318: the full title is now the approved \"Kameron's Walk-Off Sends Them to the Playoffs\" (was \"Walk-off game winner to make the playoffs\") — →320 (item 12): the row shows the name ONCE — the displayed title drops its leading name token (\"Kameron · Walk-Off Sends Them to the Playoffs\"); the stored title is unchanged");
  assert(!!p75 && p75.h4ScrollH <= p75.h4ClientH + 2, "C2 (phone): the title is not clipped (scrollHeight " + (p75 && p75.h4ScrollH) + " ≤ clientHeight " + (p75 && p75.h4ClientH) + " + 2)");
  assert(!!p75 && p75.h4ClientH > 44, "C2 (phone): the title box grew past the old 2-line clamp (clientHeight " + (p75 && p75.h4ClientH) + " > 44)");
  assert(!!p75 && p75.visibleChips.length === 1, "C3 (phone): exactly one crown chip is visible (got " + (p75 && p75.visibleChips.length) + ")");
  const pc = p75 && p75.visibleChips[0];
  assert(!!pc && pc.text === "Hype of the Month · November 2026", "C3 (phone): the visible chip reads exactly \"Hype of the Month · November 2026\" — got \"" + (pc && pc.text) + "\"");
  assert(!!pc && pc.inLine && !pc.inMeta, "C3 (phone): the visible chip is the full-width-line copy, not the meta-line copy");
  assert(!!pc && pc.h > 0 && pc.h <= 30, "C3 (phone): the chip renders on ONE line (height " + (pc && Math.round(pc.h)) + "px ≤ 30)");
  assert(!!pc && pc.inside, "C3 (phone): the chip sits fully inside the row's box");
  assert(!!p75 && p75.rowScrollW <= p75.rowClientW, "C3 (phone): the row has no horizontal overflow (scrollWidth " + (p75 && p75.rowScrollW) + " ≤ clientWidth " + (p75 && p75.rowClientW) + ")");
  assert(!!p75 && p75.momentH > 0 && p75.momentH <= 30, "C3 (phone): the Big Play moment chip is one unbroken line (height " + (p75 && Math.round(p75.momentH)) + "px)");
  assert(!!p75 && p75.rank === "1" && (p75.pill || "").includes("14 votes"), "C3 (phone): the champion row's rank + votes pill are intact");
  const p71 = await rowGeom(pageP, 71);
  assert(!!p71 && p71.chips.length === 0 && !p71.text.includes("Hype of the Month ·"), "C4 (phone): play 71's fame row (uncrowned) has no crown chip in either copy");
  const p79 = await rowGeom(pageP, 79);
  assert(!!p79 && p79.chips.length === 0 && !p79.text.includes("Hype of the Month ·") && (p79.pill || "").includes("1 vote"), "C5 (phone): →324 — Charlotte's race row (the card's first row now) is unchanged — no crown marker, her votes pill intact");
  await ctxP.close();

  /* ----- D. desktop: 1280×900 ----- */
  const ctxD = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const pageD = await ctxD.newPage();
  pageD.on("pageerror", (e) => console.log("  [pageerror:desktop]", String(e).slice(0, 200)));
  await loadLb(pageD);
  const tabD = await pageD.evaluate(() => homeLbTab230);
  assert(tabD === "month", "D (desktop): →324 — no R296 flip at desktop either; the tab state stays This Month — got \"" + tabD + "\"");
  const d75 = await rowGeom(pageD, 75);
  /* R302 supersession (2026-12-03): at desktop widths the old
     leaderboard section stands down (display:none) and the
     desk homepage serves the standings — so no chip is
     VISIBLE in the old row here anymore. What still holds at
     this width: the chip renders in the champion's row DOM
     with its text, and the desk card's top fame row is the
     champion himself. The visible-chip geometry is proven at
     phone width in section C, where the section serves. */
  const dSup = await pageD.evaluate(() => {
    const sec = document.querySelector("#homeLb230");
    const row = document.querySelector("#hd302Lb .hd324-fame .hd302-row");
    const name = row ? row.querySelector(".hd302-name") : null;
    return { lbDisplay: sec ? getComputedStyle(sec).display : "missing", deskName: name ? name.textContent.trim() : "" };
  });
  assert(dSup.lbDisplay === "none" && dSup.deskName === "Kameron", "D (desktop): R302 supersession — the leaderboard section stands down and the desk card's fame block leads with the champion (section \"" + dSup.lbDisplay + "\", desk fame row \"" + dSup.deskName + "\") — →324: the fame block sits below the race in the desk card, so the probe reads its first row, not the card's");
  assert(!!d75 && d75.chips.some((c) => c.text === "Hype of the Month · November 2026"), "D (desktop): the champion's row still renders its crown chip in the DOM, reading \"Hype of the Month · November 2026\"");
  assert(!!d75 && d75.visibleChips.length === 0, "D (desktop): no chip is visible inside the stood-down section (got " + (d75 && d75.visibleChips.length) + ")");
  assert(!!d75 && d75.rowScrollW <= d75.rowClientW, "D (desktop): the row has no horizontal overflow (scrollWidth " + (d75 && d75.rowScrollW) + " ≤ clientWidth " + (d75 && d75.rowClientW) + ")");
  assert(!!d75 && d75.h4Text.includes("· Walk-Off Sends Them to the Playoffs") && !d75.h4Text.includes("Kameron's") && d75.h4ScrollH <= d75.h4ClientH + 2, "D (desktop): the title is full and unclipped — →318: the approved title (see C2) — →320 (item 12): name-once display, see C2");
  const d71 = await rowGeom(pageD, 71);
  assert(!!d71 && d71.chips.length === 0, "D (desktop): play 71's fame row has no crown chip");
  await ctxD.close();

  /* ----- E. phone: the studio build page's bar in flow (390×844, R305) ----- */
  const barGeom = (page) => page.evaluate(() => {
    const bar = document.querySelector(".hf-stickybar293");
    if (!bar) return null;
    const r = bar.getBoundingClientRect();
    const btn = document.querySelector("#hfReviewBtn215").getBoundingClientRect();
    const mp = document.querySelector("#hfMpBuild291");
    const mr = mp ? mp.getBoundingClientRect() : null;
    return { pos: getComputedStyle(bar).position, panelTransform: getComputedStyle(document.querySelector("#hypeframe")).transform,
      top: r.top, bottom: r.bottom, left: r.left, width: r.width, btnLeft: btn.left, btnW: btn.width,
      subtotal: (document.querySelector("#hfPriceTop222") || {}).textContent || "",
      mpBottom: mr ? mr.bottom : null, scrollY: window.scrollY, vh: window.innerHeight,
      barShown: r.width > 0 && r.height > 0 };
  });
  const openBrowse = async (page) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    /* →310 REPAIR (was →309): no arrival feed to dismiss —
       a plain landing is the homepage; the studio opens
       over it directly. */
    await page.waitForFunction(() => typeof openHfStudio281 === "function", null, { timeout: 20000 });
    await page.evaluate(() => window.openHfStudio281());
    await page.waitForFunction(() => { const p = document.querySelector("#hfProduct215"); return !!p && p.offsetParent !== null; }, null, { timeout: 20000 });
    await sleep(600);
  };
  const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageB = await ctxB.newPage();
  pageB.on("pageerror", (e) => console.log("  [pageerror:bar-phone]", String(e).slice(0, 200)));
  await openBrowse(pageB);
  const e0 = await barGeom(pageB);
  assert(!!e0 && e0.pos === "static" && e0.panelTransform === "none", "E1 (phone): the bar is in flow (position:static, R305) and the studio panel carries no transform (pos \"" + (e0 && e0.pos) + "\", transform \"" + (e0 && e0.panelTransform) + "\")");
  assert(!!e0 && e0.top > e0.vh && e0.left > 0 && e0.width < 390, "E1 (phone): on load the bar sits at the pane foot below the fold, inside the pane column — nothing overlays the opening view (top " + (e0 && Math.round(e0.top)) + " vs viewport " + (e0 && e0.vh) + ", width " + (e0 && Math.round(e0.width)) + ")");
  assert(!!e0 && Math.round(e0.btnLeft) === 54 && Math.round(e0.btnW) === 282, "E1 (phone): the bar's content aligns to the pane column (button left " + (e0 && Math.round(e0.btnLeft)) + ", width " + (e0 && Math.round(e0.btnW)) + ")");
  assert(!!e0 && e0.subtotal === "$110.00", "E1 (phone): the bar opens on the hoodie Subtotal $110.00 — got \"" + (e0 && e0.subtotal) + "\"");
  await pageB.locator('#hfMpBuildMode292 [data-mp-mode292="cards"]').click();
  await sleep(250);
  await pageB.locator("#hfMpBuildOptCrown291").click();
  await sleep(250);
  const e1 = await barGeom(pageB);
  assert(!!e1 && e1.subtotal === "$64.99", "E2 (phone): Cards + Crown only paints the Subtotal $64.99 — got \"" + (e1 && e1.subtotal) + "\"");
  await pageB.mouse.move(195, 400);
  await pageB.mouse.wheel(0, -12000); /* E2's clicks auto-scrolled to the MP section; start E3 from the top */
  await sleep(450);
  await pageB.mouse.wheel(0, 600);
  await sleep(450);
  const e2 = await barGeom(pageB);
  assert(!!e2 && e2.scrollY > 300 && e2.top > e2.vh, "E3 (phone): scrolled partway (scrollY " + (e2 && Math.round(e2.scrollY)) + ") the bar has NOT floated into view — it waits at the pane foot (top " + (e2 && Math.round(e2.top)) + " vs viewport " + (e2 && e2.vh) + ")");
  await pageB.mouse.wheel(0, 6000);
  await sleep(450);
  await pageB.mouse.wheel(0, 6000);
  await sleep(450);
  const e3 = await barGeom(pageB);
  assert(!!e3 && e3.top >= -2 && e3.bottom <= e3.vh + 2, "E4 (phone): at the very bottom the in-flow bar is fully in view (top " + (e3 && Math.round(e3.top)) + ", bottom " + (e3 && Math.round(e3.bottom)) + " vs " + (e3 && e3.vh) + ")");
  assert(!!e3 && e3.mpBottom !== null && e3.mpBottom <= e3.top + 2, "E4 (phone): at max scroll the Moment Pack section ends fully above the bar (section bottom " + (e3 && Math.round(e3.mpBottom)) + " ≤ bar top " + (e3 && Math.round(e3.top)) + ")");
  await pageB.evaluate(() => window.scrollTo(0, 0));
  await sleep(300);
  await pageB.locator("#hfReviewBtn215").click();
  await pageB.waitForFunction(() => { const m = document.querySelector("#hfChoiceModal"); return !!m && !m.hidden && getComputedStyle(m).display !== "none"; }, null, { timeout: 20000 });
  await pageB.locator('button[onclick="hfChoicePosted()"]').click();
  await pageB.waitForFunction(() => { const p = document.querySelector("#hfPickerPanel"); return !!p && !p.hidden; }, null, { timeout: 20000 });
  await pageB.locator('.hf-picker-row[onclick="hfPickerPick202(71)"]').click();
  await pageB.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
  const e5 = await barGeom(pageB);
  assert(!!e5 && !e5.barShown, "E5 (phone): through the play-picker gate to the Review screen — the bar is gone there");
  await ctxB.close();

  /* ----- F. desktop: the R293 sticky bar stands (1280×900) ----- */
  const ctxF = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const pageF = await ctxF.newPage();
  pageF.on("pageerror", (e) => console.log("  [pageerror:bar-desktop]", String(e).slice(0, 200)));
  await openBrowse(pageF);
  const f0 = await barGeom(pageF);
  assert(!!f0 && f0.pos === "sticky" && f0.barShown && f0.subtotal === "$110.00", "F (desktop): the bar is the R293 sticky bar, visible on the build screen at $110.00 (pos \"" + (f0 && f0.pos) + "\", subtotal \"" + (f0 && f0.subtotal) + "\")");
  await ctxF.close();

  console.log(`\ntest-r298: ${ok} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
} catch (e) {
  console.log("test-r298 ERROR:", e && e.message ? e.message : e);
  if (serverLog) console.log("--- server log tail ---\n" + serverLog.slice(-1500));
  process.exitCode = 1;
} finally {
  try { if (browser) await browser.close(); } catch { /* already closed */ }
  try { server.kill(); } catch { /* already dead */ }
}

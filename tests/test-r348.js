/* Round 348 test — Emil's desktop header/intro refinement
   plus the hover-to-play addition (same round).
   (1) THE TAGLINE JOINS THE LOCKUP: the R347 intro band
       is GONE from the desktop homepage. "Your moment.
       Your hype." stands in the header directly beneath
       the HighlightHype wordmark — 14–16px, sentence
       case, soft white, regular weight, no Anton, no
       gold, no stripe. Width-gated (≥1024px) like the
       standing desktop header chrome; the phone header
       is untouched.
   (2) THE WELCOME LINE: one plain line directly above
       the contest, exact text "Watch youth sports
       highlights, vote for your favorite, or share a
       play of your own." (share, not upload).
   (3) THE CONTEST OWNS THE GOLD: "HYPE OF THE MONTH"
       computes gold across the whole heading (the
       white/gold split left the markup); the subline is
       cut to "{Month}’s winner earns a homepage feature
       and HighlightHype swag." — month dynamic, the
       "Vote for your favorite play." instruction gone.
   (4) THE FOLD: with the band gone, at 1440×900 the two
       contender cards' Vote buttons sit HIGHER than
       R347's 768px mark and stay on the first screen.
   (5) HOVER-TO-PLAY (Emil's addition): the hero cards'
       standing treatment (muted, loop, playsinline;
       play on mouseenter, pause on mouseleave) reaches
       every desktop video tile — the Watch Highlights
       tiles and the /highlights gallery tiles gain a
       lazy video layer over the poster (data-src348 +
       preload="none" until first hover; fine pointers
       only; click behavior unchanged). The hero cards
       already had it; the phone is untouched.
   Everything else from R347 stands and is regression-
   checked: standings on-demand toggle, full Watch grid,
   the two-product shop, the R343 header nav, real
   titles, the phone in full.
   Blocks:
   - (A) Statics: pins v348; band markup gone; the
     header tagline span; the welcome line; the hero
     title/subline markup in app.js; the R348 CSS rules;
     the hover wiring in app.js + highlights.html; the
     R347 statics that still stand (toggle, uncapped
     watch, shop, phone sections, tie note).
   - (B) Fixture ground truth (same as R342–R347).
   - (C) Desktop 1440×1100: no band; tagline computed
     style + position under the wordmark; welcome line
     exact + above the contest; title all-gold; subline
     exact; standings toggle open/sync/close; Watch grid
     == full set, tile click; shop panels + both doors;
     header close-up screenshot.
   - (C2) The fold at 1440×900 (pair probe): both Vote
     buttons on screen AND higher than 768px.
   - (D) Resize: shrink restores the phone card; grow
     back restores the desk state (standings closed,
     tagline + welcome standing).
   - (E) Phone 390px (fresh page): full regression, as
     R347 — plus the header tagline never displays.
   - (F) Hover-to-play: hero card plays on hover and
     pauses on leave; a Watch tile carries no video src
     before hover, plays on hover (faded in), pauses on
     leave; a gallery tile likewise.
   Fixture PIN: the 2026-12-04 nightly, as R342–R347.
   December has ONE entry (Charlotte, play 79, 1 vote);
   November's crowned winner is Kameron (75).
   Run from the tree root: node tests/test-r348.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-04");
const PORT = 9348;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r348-owner-token";
const SHOTS = path.join(ROOT, "shots-r348");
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
const normApos = (s) => String(s || "").replace(/’/g, "'");

async function main() {
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  const gal = fs.readFileSync(path.join(ROOT, "public", "highlights.html"), "utf8");

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics —");
  ok(index.includes('src="app.js?v=348"') && index.includes('href="styles.css?v=348"'), "A: index.html pins app.js + styles at v348");
  ok(!index.includes('class="hd347-intro"') && !index.includes("hd347-intro-title") && !index.includes("hd347-intro-sub"), "A: the R347 intro band markup is GONE from index.html — no band, no stripe, no second headline");
  const brandIdx = index.indexOf('class="brand-logo"');
  const tagIdx = index.indexOf('class="brand-tag348"');
  ok(tagIdx > brandIdx && tagIdx < index.indexOf("</header>") && index.includes('<span class="brand-tag348">Your moment. Your hype.</span>'), "A: the header lockup carries the tagline directly beneath the wordmark — \"Your moment. Your hype.\", sentence case as Emil wrote it");
  const welcomeIdx = index.indexOf('class="hd348-welcome"');
  ok(welcomeIdx > index.indexOf('id="homeDesk302"') && welcomeIdx < index.indexOf('id="hd342Hero"') && index.includes("Watch youth sports highlights, vote for your favorite, or share a play of your own."), "A: the welcome line stands in the desk wrap above the hero — exact text, \"share\" not \"upload\"");
  const hero348 = appJs.slice(appJs.indexOf("function renderHomeDesk342()"), appJs.indexOf("function renderHomeDesk342()") + 7000);
  ok(hero348.includes('<h2 class="hd342-title">Hype of the Month</h2>') && !hero348.includes('Hype of the <span class="gold">'), "A: the hero title is ONE run of text — the white/gold split left the markup");
  ok(hero348.includes('<p class="hd342-sub">${esc(monthName || "This month")}’s winner earns a homepage feature and HighlightHype swag.</p>') && !hero348.includes('<p class="hd342-sub">Vote for'), "A: the hero subline is cut to the prize alone (month dynamic) — the repeated voting instruction is gone from the hero");
  ok(css.includes(".brand-tag348{display:none}") && css.includes("header.nav .brand{flex-direction:column") && css.includes('.brand-tag348{display:block;font-size:15px;'), "A: styles.css carries the R348 lockup rules — the tagline hidden by default, stood up at ≥1024px at 15px");
  ok(css.includes('body.desk-home302 .hd348-welcome{color:rgba(255,255,255,.78);font-size:16px;font-weight:400') && css.includes("body.desk-home302 .hd342-title{color:var(--gold)}"), "A: styles.css carries the welcome line (plain, soft white) and the all-gold contest title");
  ok(css.includes("body.desk-home302 .hd302-tile-media video.hd348-vid{") && css.includes("video.hd348-vid.hd348-on{opacity:1}"), "A: styles.css carries the Watch tile preview layer (cover-fit over the poster, fade-in on play)");
  ok(appJs.includes("window.hd348HoverIn") && appJs.includes("(hover: hover) and (pointer: fine)") && appJs.includes('data-src348="${esc(src348)}"') && appJs.includes('onmouseenter="hd348HoverIn(this)"'), "A: app.js carries the hover helpers — fine-pointer gate, lazy data-src348, the hero's own play/pause feel");
  ok(appJs.includes('onmouseenter="this.play().catch(()=>{})"') && appJs.includes('class="hd342-video"'), "A: the hero contender cards keep their standing Round 342 hover treatment, untouched");
  ok(gal.includes('class="gal-vid348"') && gal.includes("finePointer348") && gal.includes('data-src348="') && gal.includes("video.gal-vid348.gal-on348{opacity:1}"), "A: highlights.html carries its own copy of the hover wiring — lazy video layer, fine-pointer gate, fade rules");
  ok(appJs.includes("let hd347StandingsOpen = false;") && appJs.includes("hd347StandingsOpen = !hd347StandingsOpen;"), "A: the R347 standings toggle state stands");
  const watchFn348 = appJs.slice(appJs.indexOf("function hd302WatchPlays"), appJs.indexOf("function hd302BattleHtml"));
  ok(watchFn348.includes("return homeMoreOrder329(seq);") && !watchFn348.includes("slice(0, 4)") && appJs.includes("const tiles = hd302WatchPlays(null);"), "A: hd302WatchPlays is still uncapped — the full approved set");
  ok(!index.includes('class="hd302-seeall"'), "A: the \"See all highlights\" anchor is still gone from the markup");
  const shop = index.slice(index.indexOf('id="hd347Shop"'), index.indexOf('id="hd347Shop"') + 3200);
  ok(shop.includes('class="hd347-shop-kicker">Hype Frame<') && shop.includes('src="/hf-hoodie-kameron272.jpg"') && shop.includes("Plus the one-of-one Crown Edition — only one will ever be made for your play."), "A: the R347 two-product shop section stands — hoodie panel, Crown line verbatim");
  const headerHtml = index.slice(index.indexOf("<header"), index.indexOf("</header>")).replace(/<!--[\s\S]*?-->/g, "");
  ok(!headerHtml.includes("Hype of the Month") && headerHtml.includes("Highlights") && headerHtml.includes("Our Story") && headerHtml.includes("Shop") && headerHtml.includes("Upload") && headerHtml.includes("Your moment. Your hype."), "A: the header stands as R343 left it (no HotM nav link) — plus the quiet tagline under the wordmark");
  ok(index.includes('id="homeShop324"') && index.includes('class="hs324-card"') && index.includes("Create Your Hype Frame") && index.includes('id="homeMp326"') && (index.match(/id="hfHomeFilmBtn201"/g) || []).length === 1, "A: the phone shop + Moment Pack sections stand byte-for-byte");
  const TIE_TEXT = "Tied entries share the rank. The month's winner is crowned from the top plays when the month ends.";
  ok((index.match(/id="monthTieNote335"/g) || []).length === 1 && index.includes(TIE_TEXT), "A: exactly one tie note, wording byte-exact (R335)");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r348-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r348@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  console.log(`    (server pid ${srv.pid})`);
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    const contest0 = (await get("/api/contest?voterToken=r348probe")).json;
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
    console.log("— (C) desktop: lockup tagline, welcome line, gold title, R347 regression —");
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await pollUntil(page, () => {
      const g = document.getElementById("hd302WatchGrid");
      return !!g && g.querySelectorAll(".hd302-tile").length > 4;
    });
    const desk = await page.evaluate(() => {
      const tag = document.querySelector("header.nav .brand-tag348");
      const logo = document.querySelector("header.nav .brand-logo");
      const tagCs = tag ? getComputedStyle(tag) : {};
      const tagR = tag ? tag.getBoundingClientRect() : { top: 0, bottom: 0, left: 0, height: 0 };
      const logoR = logo ? logo.getBoundingClientRect() : { bottom: 0, left: 0 };
      const welcome = document.querySelector(".hd348-welcome");
      const welCs = welcome ? getComputedStyle(welcome) : {};
      const eyebrow = document.querySelector("#hd342Hero .hd342-eyebrow");
      const title = document.querySelector("#hd342Hero .hd342-title");
      const sub = document.querySelector("#hd342Hero .hd342-sub");
      const sec = document.getElementById("homeLb230");
      const btn = document.querySelector("#hd342Hero .hd342-standings");
      const grid = document.getElementById("hd302WatchGrid");
      const tiles = [...grid.querySelectorAll(".hd302-tile")];
      const tileIds = tiles.map((t) => { const el = t.querySelector(".hd302-tile-media"); const m = el ? el.getAttribute("onclick") || "" : ""; const mm = m.match(/homeOpenPlay232\((\d+)\)/); return mm ? Number(mm[1]) : null; });
      const shop = document.getElementById("hd347Shop");
      return {
        bandPresent: !!document.querySelector(".hd347-intro"),
        tagText: tag ? tag.textContent.trim() : "",
        tagSize: tagCs.fontSize || "", tagWeight: tagCs.fontWeight || "", tagFamily: tagCs.fontFamily || "", tagColor: tagCs.color || "",
        tagHeight: Math.round(tagR.height), tagBelowLogo: tagR.top >= logoR.bottom - 2, tagAligned: Math.abs(tagR.left - logoR.left) <= 2,
        welcomeText: welcome ? welcome.textContent.trim() : "",
        welcomeSize: welCs.fontSize || "", welcomeWeight: welCs.fontWeight || "", welcomeFamily: welCs.fontFamily || "", welcomeColor: welCs.color || "",
        welcomeAbove: !!welcome && !!eyebrow && welcome.getBoundingClientRect().bottom <= eyebrow.getBoundingClientRect().top + 2,
        titleText: title ? title.textContent.trim() : "",
        titleColor: title ? getComputedStyle(title).color : "",
        titleKids: title ? title.querySelectorAll("*").length : -1,
        subText: sub ? sub.textContent.trim() : "",
        secHidden: sec.hidden, secHeight: Math.round(sec.getBoundingClientRect().height),
        btnPresent: !!btn, btnText: btn ? btn.textContent.trim() : "", btnExpanded: btn ? btn.getAttribute("aria-expanded") : "",
        tileCount: tiles.length, tileIds,
        seeAllInDesk: [...document.querySelectorAll("#homeDesk302 a")].filter((a) => (a.textContent || "").includes("See all highlights")).length,
        shopPresent: !!shop, panels: shop ? shop.querySelectorAll(".hd347-panel").length : 0,
        shopLabels: shop ? [...shop.querySelectorAll(".hd347-panel-label")].map((e) => e.textContent.trim()) : [],
        shopBtns: shop ? [...shop.querySelectorAll(".hd347-panel-btn")].map((e) => e.textContent.trim()) : [],
      };
    });
    ok(!desk.bandPresent, "C: no intro band anywhere in the desktop flow — the second headline is gone");
    ok(desk.tagText === "Your moment. Your hype." && desk.tagHeight > 0, `C: the tagline stands in the header lockup — "${desk.tagText}"`);
    ok(desk.tagSize === "15px" && desk.tagWeight === "400" && !/anton/i.test(desk.tagFamily) && desk.tagColor === "rgba(255, 255, 255, 0.74)", `C: the tagline is quiet brand type — ${desk.tagSize}/${desk.tagWeight}, non-Anton (${desk.tagFamily.split(",")[0]}), soft white ${desk.tagColor} (Emil's 14–16px, sentence case, no gold)`);
    ok(desk.tagBelowLogo && desk.tagAligned, "C: the tagline sits directly beneath the wordmark, left-aligned with it — one lockup");
    ok(desk.welcomeText === "Watch youth sports highlights, vote for your favorite, or share a play of your own." && desk.welcomeAbove, `C: the welcome line stands directly above the contest — "${desk.welcomeText}"`);
    ok(desk.welcomeSize === "16px" && desk.welcomeWeight === "400" && !/anton/i.test(desk.welcomeFamily) && desk.welcomeColor === "rgba(255, 255, 255, 0.78)", `C: the welcome line is plain body type — ${desk.welcomeSize}/${desk.welcomeWeight}, soft white, no headline styling, no stripe`);
    ok(desk.titleText === "Hype of the Month" && desk.titleColor === "rgb(212, 175, 55)" && desk.titleKids === 0, `C: HYPE OF THE MONTH is all gold — computed ${desk.titleColor} (var(--gold) #D4AF37) across the whole heading, no split runs left`);
    ok(normApos(desk.subText) === "December's winner earns a homepage feature and HighlightHype swag." && !desk.subText.includes("Vote for your favorite"), `C: the subline is the prize alone — "${desk.subText}"`);
    ok(desk.secHidden && desk.secHeight === 0, `C: NO standings card stands in the desktop flow by default (hidden=${desk.secHidden}, height ${desk.secHeight}px)`);
    ok(desk.btnPresent && desk.btnText === "December standings →" && desk.btnExpanded === "false", `C: the hero's standings door stands beside the title — "${desk.btnText}", aria-expanded=${desk.btnExpanded}`);
    ok(desk.tileCount === all0.length && JSON.stringify(desk.tileIds.slice().sort((a, b) => a - b)) === JSON.stringify(allIds), `C: the Watch grid shows ALL the videos — ${desk.tileCount} tiles, exactly the ${all0.length} approved plays`);
    ok(desk.seeAllInDesk === 0, "C: no \"See all highlights\" link anywhere in the desktop homepage sections");
    ok(desk.shopPresent && desk.panels === 2 && desk.shopLabels.join("|") === "Hype Frame Hoodie|Moment Pack" && desk.shopBtns.join("|") === "Design my hoodie →|Create my Moment Pack →", `C: the two-product shop stands — ${desk.shopLabels.join(" + ")}, doors "${desk.shopBtns.join("\", \"")}"`);
    await page.evaluate(() => { window.scrollTo(0, 0); });
    await sleep(300);
    await page.screenshot({ path: path.join(SHOTS, "desktop-header-closeup-1440.png"), clip: { x: 0, y: 0, width: 760, height: 150 } });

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
      return {
        titleText: sec.querySelector(".hlb311-title").textContent.trim(),
        rowCount: sec.querySelectorAll(".hlb346-row").length,
        noteShown: !note.hidden && note.getBoundingClientRect().height > 0,
        noteGap: Math.round(note.getBoundingClientRect().top - rows.getBoundingClientRect().bottom),
        noteText: note.textContent.trim(),
        btnExpanded: btn ? btn.getAttribute("aria-expanded") : "",
      };
    });
    ok(opened && openState.titleText === "December Standings" && openState.rowCount === 1, `C: one click expands the standings beneath the hero — "${openState.titleText}" over ${openState.rowCount} compact row(s)`);
    ok(openState.noteShown && openState.noteGap >= -2 && openState.noteGap < 80 && openState.noteText === TIE_TEXT, `C: the tie note stands directly beneath the rows inside the expansion (gap ${openState.noteGap}px), wording exact`);
    ok(openState.btnExpanded === "true", "C: the door reports aria-expanded=true while open");
    await page.evaluate(() => { document.getElementById("homeLb230").scrollIntoView({ block: "start" }); });
    await sleep(500);
    await page.screenshot({ path: path.join(SHOTS, "desktop-standings-expanded-1440.png"), fullPage: false });

    /* The open list is the LIVE render. */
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
    ok(closed, "C: a second click closes the standings in place — aria-expanded back to false");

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
    ok(tileOpened, "C: clicking a Watch tile still opens the play (feed or detail) — hover wiring changed no click behavior");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });

    /* The shop doors. */
    await page.locator("#hd347Shop").screenshot({ path: path.join(SHOTS, "desktop-shop-1440.png") });
    await page.click("#hd347Shop .hd347-panel-btn[data-hf-start]");
    const studioOpen = await pollUntil(page, () => document.body.classList.contains("hf-studio-open205"), 15);
    ok(studioOpen, "C: \"Design my hoodie →\" opens the Hype Frame Studio");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await page.evaluate(() => { document.getElementById("hd347Shop").scrollIntoView({ block: "start" }); });
    await sleep(400);
    await page.click("#hd347Shop .hd347-panel .hd347-panel-btn:not([data-hf-start])");
    const mpFlow = await pollUntil(page, () => document.body.classList.contains("hf-studio-open205"), 15);
    const mpState = await page.evaluate(() => ({
      mpOption: typeof hfState !== "undefined" ? hfState.mpOption287 : "n/a",
      crownOffered: !!document.querySelector('[data-sel330="crown"]'),
      packChecked: (() => { const b = document.querySelector('[data-sel330="pack"]'); return b ? b.getAttribute("aria-checked") : ""; })(),
    }));
    ok(mpFlow && mpState.mpOption === "pack" && mpState.packChecked === "true", `C: \"Create my Moment Pack →\" opens the pick-a-play flow with the pack selected (mpOption=${mpState.mpOption})`);
    ok(mpState.crownOffered, "C: the flow still OFFERS the Crown — the one-of-one is not lost");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await page.close();

    /* ---------- (C2) the fold at 1440×900, pair probe ---------- */
    console.log("— (C2) the fold at 1440×900: two cards, both Vote buttons, higher than R347 —");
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
      return {
        bandPresent: !!document.querySelector(".hd347-intro"),
        welcomePresent: !!document.querySelector(".hd348-welcome"),
        cardCount: cards.length,
        btnCount: btns.length,
        btnBottoms: btns.map((b) => Math.round(b.getBoundingClientRect().bottom)),
      };
    }, kamEntry);
    await sleep(300);
    ok(foldRes.cardCount === 2 && foldRes.btnCount === 2 && !foldRes.bandPresent && foldRes.welcomePresent, `C2: the pair shape stands with the welcome line and no band — ${foldRes.cardCount} contender cards, ${foldRes.btnCount} Vote buttons`);
    ok(foldRes.btnBottoms.every((b) => b > 0 && b <= 900), `C2: BOTH Vote buttons are on the first screen at 1440×900 (bottoms at ${foldRes.btnBottoms.join("px, ")}px of 900)`);
    ok(foldRes.btnBottoms.every((b) => b < 768), `C2: and they sit HIGHER than R347's 768px mark (bottoms at ${foldRes.btnBottoms.join("px, ")}px) — the band's height is back`);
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
      const tag = document.querySelector("header.nav .brand-tag348");
      return {
        compactRows: sec.querySelectorAll(".hlb346-row").length,
        voteBtns: sec.querySelectorAll(".hlb333-vote").length,
        winnerLineShown: !!w && !w.hidden && w.getBoundingClientRect().height > 0,
        deskShown: (() => { const d = document.getElementById("homeDesk302"); return !!d && d.getBoundingClientRect().height > 0; })(),
        tagShown: !!tag && getComputedStyle(tag).display !== "none" && tag.getBoundingClientRect().height > 0,
      };
    });
    ok(phoneRestored && shrunk.compactRows === 0 && shrunk.voteBtns >= 1 && shrunk.winnerLineShown && !shrunk.deskShown && !shrunk.tagShown, "D: shrinking to 390px restores the phone contest card — and the header tagline stands down with the rest of the desktop chrome");
    await page2.setViewportSize({ width: 1440, height: 1100 });
    const deskBack = await pollUntil(page2, () => {
      const sec = document.getElementById("homeLb230");
      const tag = document.querySelector("header.nav .brand-tag348");
      const welcome = document.querySelector(".hd348-welcome");
      return sec.hidden === true && !!tag && tag.getBoundingClientRect().height > 0 && !!welcome && welcome.getBoundingClientRect().height > 0;
    });
    ok(deskBack, "D: growing back to 1440px — standings closed again by default, tagline in the lockup, welcome line above the contest");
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
      const tag = document.querySelector("header.nav .brand-tag348");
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
        tagDisplay: tag ? getComputedStyle(tag).display : "missing",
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
    ok(phone.tagDisplay === "none", `E: the header tagline never displays on the phone (display: ${phone.tagDisplay}) — the phone keeps its own introduction, exactly as it was`);
    ok(!phone.deskShown && phone.docOverflow <= 1, `E: no desktop section displays at 390px and there is no layout overflow (document ${phone.docOverflow}px)`);
    await mob.screenshot({ path: path.join(SHOTS, "phone-home-full-390.png"), fullPage: true });
    await mob.close();

    /* ---------- (F) hover-to-play ---------- */
    console.log("— (F) hover-to-play: hero card, Watch tile, gallery tile —");
    const hov = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    await hov.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(hov);
    await hov.waitForSelector("#hd342Hero .hd342-video", { timeout: 20000 });
    await pollUntil(hov, () => {
      const g = document.getElementById("hd302WatchGrid");
      return !!g && !!g.querySelector("video.hd348-vid");
    });
    const preState = await hov.evaluate(() => {
      const heroV = document.querySelector("#hd342Hero .hd342-video");
      const tileV = document.querySelector("#hd302WatchGrid video.hd348-vid");
      return {
        heroHasVideo: !!heroV, heroPaused: heroV ? heroV.paused : null,
        tileHasVideo: !!tileV,
        tileSrcBefore: tileV ? tileV.getAttribute("src") : "missing",
        tilePreload: tileV ? tileV.getAttribute("preload") : "",
        tilePaused: tileV ? tileV.paused : null,
      };
    });
    ok(preState.heroHasVideo && preState.heroPaused === true, "F: the hero contender card carries its standing hover video, paused before any hover");
    ok(preState.tileHasVideo && preState.tileSrcBefore === null && preState.tilePreload === "none" && preState.tilePaused === true, "F: a Watch tile's preview layer is LAZY — video present, no src assigned, preload=\"none\", nothing downloaded or playing before hover");

    const pollSel = async (pg, sel, wantPlaying, tries = 30) => {
      for (let i = 0; i < tries; i++) {
        const st = await pg.evaluate((s) => { const v = document.querySelector(s); return v ? { paused: v.paused, rs: v.readyState, ct: v.currentTime } : null; }, sel);
        if (st && (wantPlaying ? (!st.paused && st.rs >= 2 && st.ct > 0.03) : st.paused)) return true;
        await sleep(400);
      }
      return false;
    };

    await hov.hover("#hd342Hero .hd342-media");
    const heroPlayed = await pollSel(hov, "#hd342Hero .hd342-video", true);
    ok(heroPlayed, "F: hovering the hero contender card STARTS the preview (video playing, muted inline)");
    await hov.mouse.move(6, 6);
    const heroPaused = await pollSel(hov, "#hd342Hero .hd342-video", false, 15);
    ok(heroPaused, "F: leaving the hero card PAUSES the preview");

    const tileMedia = await hov.evaluateHandle(() => {
      const v = document.querySelector("#hd302WatchGrid video.hd348-vid");
      return v ? v.closest(".hd302-tile-media") : null;
    });
    await tileMedia.asElement().hover();
    const tilePlayed = await pollSel(hov, "#hd302WatchGrid video.hd348-vid", true);
    const tileOn = await hov.evaluate(() => {
      const v = document.querySelector("#hd302WatchGrid video.hd348-vid");
      return { on: !!v && v.classList.contains("hd348-on"), srcNow: !!v && !!v.getAttribute("src"), muted: !!v && v.muted };
    });
    ok(tilePlayed && tileOn.on && tileOn.srcNow && tileOn.muted, "F: hovering a Watch Highlights tile assigns its source on first hover and PLAYS — faded in over the poster, muted");
    await hov.mouse.move(6, 6);
    const tilePaused = await pollSel(hov, "#hd302WatchGrid video.hd348-vid", false, 15);
    const tileOff = await hov.evaluate(() => { const v = document.querySelector("#hd302WatchGrid video.hd348-vid"); return !!v && !v.classList.contains("hd348-on"); });
    ok(tilePaused && tileOff, "F: leaving the Watch tile PAUSES the preview and fades back to the poster");
    await hov.close();

    const galPage = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    await galPage.goto(BASE + "/highlights", { waitUntil: "domcontentloaded" });
    await galPage.waitForSelector(".gal-tile342 video.gal-vid348", { timeout: 20000 });
    const galPre = await galPage.evaluate(() => {
      const v = document.querySelector(".gal-tile342 video.gal-vid348");
      return { srcBefore: v ? v.getAttribute("src") : "missing", preload: v ? v.getAttribute("preload") : "", paused: v ? v.paused : null };
    });
    ok(galPre.srcBefore === null && galPre.preload === "none" && galPre.paused === true, "F: a gallery tile's preview layer is LAZY too — no src, preload=\"none\" before hover");
    const galMedia = await galPage.evaluateHandle(() => {
      const v = document.querySelector(".gal-tile342 video.gal-vid348");
      return v ? v.closest(".gal-media342") : null;
    });
    await galMedia.asElement().hover();
    const galPlayed = await pollSel(galPage, ".gal-tile342 video.gal-vid348", true);
    const galOn = await galPage.evaluate(() => { const v = document.querySelector(".gal-tile342 video.gal-vid348"); return !!v && v.classList.contains("gal-on348") && v.muted; });
    ok(galPlayed && galOn, "F: hovering a /highlights gallery tile STARTS its preview — playing, faded in, muted");
    await galPage.mouse.move(6, 6);
    const galPaused = await pollSel(galPage, ".gal-tile342 video.gal-vid348", false, 15);
    const galOff = await galPage.evaluate(() => { const v = document.querySelector(".gal-tile342 video.gal-vid348"); return !!v && !v.classList.contains("gal-on348"); });
    ok(galPaused && galOff, "F: leaving the gallery tile PAUSES the preview and returns to the poster");
    await galPage.close();
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGTERM");
  }
  console.log(`\nR348: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });

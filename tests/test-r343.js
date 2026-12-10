/* Round 343 test — Emil's header/footer cleanup on top of
   R342 (2026-12-10):
   - (A) Statics: pins at v343; the header's Brand film
     button (#brandFilmBtn265) is GONE from the markup; the
     footer row carries #footBrandFilm343 ("Brand film"),
     wired in app.js to the same openIntro265 replay; the
     "+ Post" pill element STANDS (the phone bar + the desk
     Upload click-through ride it) and styles.css gates it
     off at >=1024px only; the Round 335 tie note
     (#monthTieNote335, wording byte-exact) lives inside
     #homeLb230 directly after #homeLbRows230 and NOT in
     #viewMonth; renderHomeLb230 syncs it beside
     renderMonth's standing write.
   - (B2) Round 343 additions: the desktop nav LOSES
     "Hype of the Month" (Highlights · Our Story · Shop +
     Upload remain); the nav's Shop link and the homepage
     Hype Frame strip's button both ride the studio door
     (data-hf-start → openHfStudio281) instead of /store —
     clicking either opens the studio (body.hf-studio-
     open205), and /store itself still resolves. /our-story
     gains a visible "← Back to home" link, loses the
     R342 brand-film panel entirely, and Nicholas's
     portrait renders capped (<=320px wide at both
     widths, still loaded from its real src).
   - (B) Desktop 1440px: the desk Upload button shows, the
     "+ Post" pill computes display:none, no Brand film
     button exists in the header, the footer's Brand film
     entry shows — and clicking it opens the intro overlay
     (the old header button's exact action). R342 hero
     carry-over: the December card renders with its real
     title + named vote button, winner strip stands.
   - (C) The tie note on the live page: inside the
     homepage leaderboard section, after the standings
     rows host, unhidden in the fixture state (December
     has an entry), exact wording; not a descendant of
     #viewMonth.
   - (D) Zero-entry state (page-side, CONTEST emptied +
     re-render through BOTH syncing renderers): the note
     hides; restoring the entries stands it back up.
   - (E) R342 carry-over: the gallery page (count, 6
     tiles, Load more) and /our-story (origin, credo,
     film slot, no age-range copy).
   - (F) Phone 390px: the "+ Post" pill VISIBLE, desk
     nav hidden, the phone HotM card renders, the tie
     note is visibly under the standings rows in
     #homeLb230, the footer Brand film entry present.
   Fixture PIN: the standing rule pins suites to the
   2026-12-02 nightly, but that night has ROTATED OFF
   DISK (nightly/ now starts at 2026-12-04). Like R342,
   this suite pins the earliest surviving night,
   2026-12-04. On that fixture December has ONE entry
   (Charlotte, play 79, 1 vote) and November's crowned
   winner is Kameron (play 75). Run from the tree root:
   node tests/test-r343.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-04");
const PORT = 9343;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r343-owner-token";
const SHOTS = path.join(ROOT, "shots-r343");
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
  const server = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const about = fs.readFileSync(path.join(ROOT, "public", "about.html"), "utf8");
  const gallery = fs.readFileSync(path.join(ROOT, "public", "highlights.html"), "utf8");

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics —");
  ok(index.includes('src="app.js?v=343"') && index.includes('href="styles.css?v=343"'), "A: index.html pins app.js + styles at v343");
  ok(!index.includes('id="brandFilmBtn265"'), "A: the header Brand film button (#brandFilmBtn265) is gone from the markup");
  ok(index.includes('id="footBrandFilm343"') && index.includes('id="footBrandFilm343">Brand film</button>'), "A: the footer row carries the Brand film entry (#footBrandFilm343)");
  ok(appJs.includes('getElementById("footBrandFilm343")') && appJs.includes("openIntro265()") && !appJs.includes('getElementById("brandFilmBtn265")'), "A: app.js wires the footer entry to openIntro265 — the header button's exact action — and the old wiring is gone");
  ok(index.includes('id="menuBrandFilm265"'), "A: the menu's own Brand film entry is untouched");
  ok(index.includes('id="postPlayBtn"') && index.includes('>+ Post</button>'), "A: the + Post pill element stands (the phone bar and the desk Upload click-through ride it)");
  ok(css.includes(".post-play-btn{display:none}"), "A: styles.css gates the pill off at desktop width (the R343 >=1024px rule)");
  const navStart = index.indexOf('class="desk-nav"');
  const nav = index.slice(navStart, index.indexOf("</div>", navStart)).replace(/<!--[\s\S]*?-->/g, "");
  ok(!nav.includes("Hype of the Month") && nav.includes('href="/highlights">Highlights') && nav.includes('href="/our-story">Our Story') && nav.includes('data-hf-start') && nav.includes(">Shop</a>") && !nav.includes('href="/store"') && nav.includes('class="desk-upload342"') && nav.includes("Upload</button>"), "A: the desktop bar is Highlights · Our Story · Shop + Upload — no Hype of the Month link, and Shop rides the studio door (data-hf-start), not /store");
  ok(index.includes('class="hd342-hf-btn" href="#deck" data-hf-start'), "A: the homepage Hype Frame strip's button rides the same studio door (not /store)");
  const TIE_TEXT = "Tied entries share the rank. The month's winner is crowned from the top plays when the month ends.";
  ok((index.match(/id="monthTieNote335"/g) || []).length === 1 && index.includes(TIE_TEXT), "A: exactly one tie note, wording byte-exact (R335)");
  const noteIdx = index.indexOf('id="monthTieNote335"');
  const lbIdx = index.indexOf('id="homeLb230"');
  const rowsIdx = index.indexOf('id="homeLbRows230"');
  const winnerIdx = index.indexOf('id="homeLbWinner326"');
  ok(lbIdx > -1 && rowsIdx > lbIdx && noteIdx > rowsIdx && (winnerIdx === -1 || noteIdx < winnerIdx), "A: the tie note sits inside #homeLb230, directly after #homeLbRows230");
  const vmBlock = index.slice(index.indexOf('id="viewMonth"'), index.indexOf('id="viewAll"'));
  ok(!vmBlock.includes("monthTieNote335"), "A: the tie note no longer sits in the board's Month view");
  ok(appJs.includes('getElementById("monthTieNote335")') && appJs.includes("tieEl343"), "A: renderHomeLb230 syncs the note in its new home (renderMonth's standing write keeps the identical rule)");
  ok(index.includes('id="hd342Hero"') && index.includes('id="hd342Winner"') && index.includes('id="hd342HfStrip"'), "A: R342 carry-over — the desk hero hosts stand");
  ok(server.includes('p === "/our-story" ? "about.html"') && server.includes('p === "/highlights" ? "highlights.html"'), "A: R342 carry-over — server routes /our-story and /highlights");
  ok(about.includes('class="about-home343"') && about.includes("Back to home"), "A: Our Story carries the explicit Back to home link in its top bar");
  ok(!about.includes('class="about-film342"') && !about.includes("Our film is coming"), "A: the R342 brand-film placeholder panel is REMOVED from Our Story");
  ok(about.includes(".about-hero173 .about-portrait173"), "A: Nicholas's hero portrait carries the R343 size cap (the dogs portrait is out of scope)");
  ok(about.includes("We believe every young athlete should be celebrated.") && about.includes("It started in the driveway"), "A: Our Story keeps the origin + credo");
  ok(gallery.includes('id="galSearch342"') && gallery.includes('id="galMore342"'), "A: R342 carry-over — the gallery page ships its controls");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r343-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r343@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1",
    ANTHROPIC_API_KEY: "" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  console.log(`    (server pid ${srv.pid})`);
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    const contest0 = (await get("/api/contest?voterToken=r343probe")).json;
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

    /* ---------- (B) desktop header + footer at 1440px ---------- */
    console.log("— (B) desktop header/footer —");
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    const desk = await page.evaluate(() => {
      const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== "none" && cs.visibility !== "hidden" && r.height > 0; };
      return {
        upload: vis(document.querySelector(".desk-upload342")),
        postDisplay: getComputedStyle(document.getElementById("postPlayBtn")).display,
        brandBtn: !!document.getElementById("brandFilmBtn265"),
        footFilm: vis(document.getElementById("footBrandFilm343")),
        footFilmText: (document.getElementById("footBrandFilm343") || {}).textContent || "",
        heroTitle: document.querySelector("#hd342Hero .hd342-card-title").textContent,
        heroVoteBtn: document.querySelector("#hd342Hero .hd342-votebtn").textContent.trim(),
        winnerHidden: document.getElementById("hd342Winner").hidden,
      };
    });
    ok(desk.upload, "B: the desktop header shows the Upload button");
    ok(desk.postDisplay === "none", `B: the + Post pill does NOT show on desktop (computed display: ${desk.postDisplay})`);
    ok(!desk.brandBtn, "B: no Brand film button exists in the header");
    ok(desk.footFilm && desk.footFilmText.trim() === "Brand film", "B: the footer's Brand film entry shows in the link row");
    ok(desk.heroTitle === entries0[0].title && desk.heroVoteBtn === "Vote for Charlotte" && !desk.winnerHidden, "B: R342 carry-over — the hero card renders with the real title, the named vote button and the winner strip");
    await page.screenshot({ path: path.join(SHOTS, "desktop-header-1440.png"), clip: { x: 0, y: 0, width: 1440, height: 120 } });
    /* The footer Brand film entry fires the old header button's
       exact action: openIntro265 stands the intro overlay up. */
    await page.evaluate(() => { document.getElementById("footBrandFilm343").scrollIntoView({ block: "center" }); });
    await sleep(300);
    await page.screenshot({ path: path.join(SHOTS, "desktop-footer-1440.png"), clip: { x: 0, y: 300, width: 1440, height: 420 } });
    await page.click("#footBrandFilm343");
    await page.waitForFunction(() => { const o = document.getElementById("homeIntro265"); return o && !o.hidden; }, null, { timeout: 10000 });
    ok(true, "B: clicking the footer's Brand film opens the intro overlay — the header button's exact action");
    await page.evaluate(() => { if (typeof closeIntro265 === "function") closeIntro265(); });
    await sleep(300);

    /* Fix 6 (Emil): Shop — in the nav and on the Hype Frame
       strip — opens the Hype Frame STUDIO (the order page),
       not the store. The studio stands body.hf-studio-open205
       up (showPanel's toggle). */
    await page.click('.desk-nav a[data-hf-start]');
    await page.waitForFunction(() => document.body.classList.contains("hf-studio-open205"), null, { timeout: 10000 });
    ok(true, "B: the header Shop link opens the Hype Frame Studio (the order page), not the store");
    await page.reload({ waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    await page.click(".hd342-hf-btn");
    await page.waitForFunction(() => document.body.classList.contains("hf-studio-open205"), null, { timeout: 10000 });
    ok(true, "B: the Hype Frame strip's button opens the same studio");
    const storeRes = await get("/store");
    ok(storeRes.status === 200, `B: the store page itself stays live at /store (${storeRes.status})`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });

    /* ---------- (C) the tie note under the standings rows ---------- */
    console.log("— (C) tie note placement —");
    const tie = await page.evaluate(() => {
      const note = document.getElementById("monthTieNote335");
      const rows = document.getElementById("homeLbRows230");
      return {
        exists: !!note,
        inLb: !!note.closest("#homeLb230"),
        inMonthView: !!note.closest("#viewMonth"),
        afterRows: !!(rows.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING),
        hidden: note.hidden,
        text: note.textContent.trim(),
      };
    });
    ok(tie.exists && tie.inLb && !tie.inMonthView, "C: the tie note lives in the homepage leaderboard section — not in the Month view");
    ok(tie.afterRows, "C: the tie note renders directly beneath the standings rows (after #homeLbRows230)");
    ok(!tie.hidden && tie.text === "Tied entries share the rank. The month's winner is crowned from the top plays when the month ends.", `C: with December holding an entry the note stands, wording exact (hidden=${tie.hidden})`);

    /* ---------- (D) zero-entry state hides the note ---------- */
    console.log("— (D) tie note at zero entries —");
    const zero = await page.evaluate(() => {
      const stash = CONTEST.entries;
      CONTEST.entries = [];
      if (typeof renderHomeLb230 === "function") renderHomeLb230();
      const afterLb = document.getElementById("monthTieNote335").hidden;
      if (typeof renderMonth === "function") renderMonth();
      const afterMonth = document.getElementById("monthTieNote335").hidden;
      CONTEST.entries = stash;
      if (typeof renderHomeLb230 === "function") renderHomeLb230();
      if (typeof renderMonth === "function") renderMonth();
      const restored = document.getElementById("monthTieNote335").hidden;
      return { afterLb, afterMonth, restored };
    });
    ok(zero.afterLb === true && zero.afterMonth === true, "D: at zero entries the note hides — through renderHomeLb230 and through renderMonth alike");
    ok(zero.restored === false, "D: restoring the entries stands the note back up");
    await page.close();

    /* ---------- (E) R342 carry-over: gallery + Our Story ---------- */
    console.log("— (E) gallery + Our Story carry-over —");
    const gal = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await gal.goto(BASE + "/highlights", { waitUntil: "domcontentloaded" });
    await gal.waitForSelector(".gal-tile342", { timeout: 20000 });
    const g0 = await gal.evaluate(() => ({
      count: document.getElementById("galCount342").textContent.trim(),
      tiles: document.querySelectorAll(".gal-tile342").length,
      moreHidden: document.getElementById("galMore342").hidden,
    }));
    ok(g0.count === `${all0.length} plays` && g0.tiles === 6 && !g0.moreHidden, `E: gallery opens with the full count, 6 tiles and Load more (saw "${g0.count}", ${g0.tiles} tiles)`);
    await gal.click("#galMore342");
    const g1 = await gal.evaluate(() => ({ tiles: document.querySelectorAll(".gal-tile342").length, moreHidden: document.getElementById("galMore342").hidden }));
    ok(g1.tiles === all0.length && g1.moreHidden, `E: Load more reveals the rest (${g1.tiles}) and stands down`);
    await gal.close();
    const story = await get("/our-story");
    ok(story.status === 200 && story.body.includes("It started in the driveway") && story.body.includes("We believe every young athlete should be celebrated."), "E: /our-story serves the story — driveway origin, the credo");
    ok(!story.body.includes("Our film is coming") && !story.body.includes('class="about-film342"'), "E: /our-story carries NO brand-film placeholder panel (R343)");
    ok(!/ages?\s*9\s*[–-]\s*17/i.test(story.body), "E: public copy never states an age range (the 9–17 rule)");
    const storyPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await storyPage.goto(BASE + "/our-story", { waitUntil: "domcontentloaded" });
    await storyPage.waitForSelector('img[src*="about-nicholas"]', { timeout: 20000 });
    /* The portrait's binary is not in the code-only deploy
       trees (production serves it from the repo's public/
       assets), so the fixture server 404s the file itself —
       the size check measures the rendered layout box the
       R343 CSS assigns, which is the cap being proven. */
    await sleep(600);
    const st = await storyPage.evaluate(() => {
      const link = document.querySelector(".about-home343");
      const img = document.querySelector('img[src*="about-nicholas"]');
      const lr = link.getBoundingClientRect(), ir = img.getBoundingClientRect();
      return { linkShown: lr.height > 0 && lr.width > 0, linkHref: link.getAttribute("href"), imgW: ir.width, panel: !!document.querySelector(".about-film342") };
    });
    ok(st.linkShown && st.linkHref === "/", `E: the Back to home link stands visible in the story top bar, no menu needed (href ${st.linkHref})`);
    ok(!st.panel, "E: no brand-film panel in the rendered story page");
    ok(st.imgW > 0 && st.imgW <= 320, `E: Nicholas's portrait renders capped on desktop (${Math.round(st.imgW)}px wide — the full column was ~608px)`);
    await storyPage.screenshot({ path: path.join(SHOTS, "desktop-our-story-1440.png"), fullPage: false });
    await storyPage.setViewportSize({ width: 390, height: 844 });
    await sleep(400);
    const stM = await storyPage.evaluate(() => { const img = document.querySelector('img[src*="about-nicholas"]'); return { imgW: img.getBoundingClientRect().width }; });
    ok(stM.imgW > 0 && stM.imgW <= 320, `E: Nicholas's portrait renders capped on mobile too (${Math.round(stM.imgW)}px wide)`);
    await storyPage.screenshot({ path: path.join(SHOTS, "phone-our-story-390.png"), fullPage: false });
    await storyPage.close();

    /* ---------- (F) phone at 390px ---------- */
    console.log("— (F) phone regression at 390px —");
    const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mob.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(mob);
    await mob.waitForSelector("#homeLb230 .hlb333-card", { timeout: 20000 });
    const phone = await mob.evaluate(() => {
      const note = document.getElementById("monthTieNote335");
      const rows = document.getElementById("homeLbRows230");
      const nr = note.getBoundingClientRect(), rr = rows.getBoundingClientRect();
      return {
        postVisible: getComputedStyle(document.getElementById("postPlayBtn")).display !== "none",
        navDisplay: getComputedStyle(document.querySelector(".desk-nav")).display,
        footFilm: !!document.getElementById("footBrandFilm343"),
        lbCards: document.querySelectorAll("#homeLb230 .hlb333-card").length,
        noteInLb: !!note.closest("#homeLb230"),
        noteHidden: note.hidden,
        noteShown: nr.height > 0,
        noteBelowRows: nr.top >= rr.bottom - 2,
      };
    });
    ok(phone.postVisible, "F: the phone header keeps its + Post pill — visible at 390px");
    ok(phone.navDisplay === "none", "F: the desk nav never displays at 390px");
    ok(phone.footFilm, "F: the footer's Brand film entry is in the row at phone width too");
    ok(phone.lbCards >= 1, `F: the phone HotM card renders its entries as before (${phone.lbCards} cards)`);
    ok(phone.noteInLb && !phone.noteHidden && phone.noteShown && phone.noteBelowRows, `F: the tie note stands visibly under the standings rows (shown=${phone.noteShown}, below=${phone.noteBelowRows})`);
    await mob.screenshot({ path: path.join(SHOTS, "phone-header-390.png"), clip: { x: 0, y: 0, width: 390, height: 110 } });
    await mob.evaluate(() => { document.getElementById("homeLb230").scrollIntoView({ block: "start" }); });
    await sleep(400);
    await mob.screenshot({ path: path.join(SHOTS, "phone-standings-note-390.png"), fullPage: false });
    await mob.close();
  } finally {
    if (browser) { try { await browser.close(); } catch {} }
    try { srv.kill("SIGTERM"); } catch {}
  }
  console.log(`\nR343: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

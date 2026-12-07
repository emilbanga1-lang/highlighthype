/* Round 302 (2026-12-03, Emil's mock): the DESKTOP homepage
   is rebuilt 1:1 to the screen Emil sent — hero + Hype of the
   Month card across the top, a Watch Highlights grid of four,
   then Today's Battle beside the Hype Frame card. It replaces
   the R301 desktop swipe feed (Emil's verdict on the live
   R301: the poster letterboxed in a tall black card — "It
   doesn't look good"), the standalone leaderboard section,
   the More Highlights rail, the battle teaser, the merch
   teaser and the trust band ON DESKTOP ONLY (>=1024px, the
   home route). The desktop nav becomes the mock's: Watch
   Highlights · Battles · Leaderboard · Hype Frame.

   A. statics: pins v302; the section + nav shipped in
   index.html; the Round 302 CSS block shipped (the base
   display:none, the desk-home gate, the replaced sections
   stood down); the app.js renderer shipped (renderHomeDesk302
   + hd302Champion, wired into renderHome230).
   B. fixture sanity (read-only API): November uncrowned,
   December = Charlotte's play 79 alone, no monthly crowns.
   Then crown play 75 for 2026-11 via the owner API (the
   R295 request shape) — the champion the hero features.
   C. Chromium, DESKTOP 1440x900:
   C1. the gate: body carries desk-home302; the desk section
   displays; the six replaced sections are display:none.
   C2. the hero: the champion's poster fills it, YOUR MOMENT.
   / YOUR HYPE. headline, the Play featured highlight button,
   the "Kameron · ..." caption; the hero runs about twice
   the leaderboard card's width.
   C3. the leaderboard card: HYPE OF THE MONTH, tabs with
   Hall of Fame active by default (the Round 296 rule —
   December is thin, a champion exists); the top 3 are
   Kameron 14, Nicholas 6, christian 3; This Month shows
   Charlotte alone; View full leaderboard expands to the
   full fame ranking and Show less collapses it; a vote
   pill really votes (14 -> Voted 15 -> back to 14).
   C4. the watch grid: exactly 4 tiles — order updated by
   Round 329 (2026-12-06): the homepage lead rule
   (homeMoreOrder329) leads with Marco's play 77, then the
   first non-baseball play in the candidate sequence, then
   the standing order. This suite crowns play 75 in setup,
   so the hero features the champion and the sequence runs
   [79, 71, 66, 51…]: the grid is Marco 77, Charlotte 79
   (Martial Arts — the first non-baseball), Nicholas 71,
   christian 66 — each tile with a poster, a title and a
   Vote button.
   C5. the battle card: two sides + the VS badge from the
   daily pair; a side tap lands on the Battles view. The
   Hype Frame card: the hoodie photo, the Crown card, the
   Explore button. The desktop nav: the mock's four doors,
   no Swag Shop in the bar. No horizontal overflow.
   D. Chromium, DESKTOP 1280x800 (the laptop class Emil
   screenshotted): the desk section serves, the grid runs
   4 across on one row, the hero stands >=300px tall.
   E. Chromium, PHONE 390x844: the desk section never
   displays, the swipe feed serves as R301 left it, the
   desktop nav stays hidden.

   Round 303 addendum (2026-12-03, Emil's photo of the live
   grid): the fixture ALSO copies the night's uploads, so the
   posters really load — without them every poster 404s and
   the tile geometry below passes vacuously. C4/D assert the
   four tile media boxes are one uniform 16/9 height (the
   portrait posters cover-crop instead of stretching their
   tiles), and C5 asserts the battle sides match heights.

   Fixture discipline (house standard): a COPY of the
   2026-12-02 nightly backup's DB in a throwaway DATA_DIR —
   the backup itself is never the server's DB, and the
   night is PINNED. The video / AI pipeline stays off
   (HH_NO_* kill switches, blank keys). */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
const FIXTURE = path.join(NIGHTLY, "2026-12-02", "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: the 2026-12-02 nightly backup DB exists");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r302-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
fs.cpSync(path.join(NIGHTLY, "2026-12-02", "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });
const PORT = 9003, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r302-owner-token";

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

const api302 = async (method, p, body, owner) => {
  const r = await fetch(BASE + p, { method, headers: { "content-type": "application/json", ...(owner ? { "x-owner-token": OWNER } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch { /* keep null */ }
  return { status: r.status, body: j, text: t };
};

let browser = null;
try {
  for (let i = 0; i < 60; i++) { try { const h = await fetch(BASE + "/api/health"); if (h.ok) break; } catch { /* not up yet */ } await sleep(500); }

  /* ---------- A. statics ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=337"'), "A: app.js pin is v302");
  assert(home.includes('href="styles.css?v=337"'), "A: styles pin is v302");
  assert(home.includes('id="homeDesk302"') && home.includes('id="hd302Hero"') && home.includes('id="hd302Lb"') && home.includes('id="hd302WatchGrid"') && home.includes('id="hd302Battle"'), "A: the desk section and its hosts shipped");
  const navSeg = (home.match(/<div class="desk-nav"[\s\S]*?<\/div>/) || [""])[0];
  assert(navSeg.includes('href="/battles"') && navSeg.includes('href="/?view=fame"') && navSeg.includes("desk-nav-hf302"), "A: the desktop nav carries Battles, Leaderboard and the Hype Frame button");
  assert(!navSeg.includes("/store") && !navSeg.includes("/my-highlights") && !navSeg.includes("/how-it-works"), "A: Swag Shop, My Plays and How It Works left the desktop bar");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(cssSrc.includes("Round 302") && cssSrc.includes(".home-desk302{display:none}"), "A: the Round 302 CSS block shipped (the section is display:none by default)");
  assert(cssSrc.includes("body.desk-home302 .home-desk302{display:block") && cssSrc.includes("body.desk-home302 #homeFeed265"), "A: the desk-home gate shipped (desk section in, replaced sections out)");
  assert(appSrc.includes("function renderHomeDesk302()") && appSrc.includes("function hd302Champion()") && appSrc.includes("renderHomeDesk302();"), "A: the desk renderer shipped and is wired into the home render pass");
  assert(cssSrc.includes(".hd302-tile-media img{position:absolute;inset:0") && cssSrc.includes(".hd302-side img{position:absolute;inset:0"), "A: the Round 303 posters sit absolute — a loaded poster cannot size its ratio box");

  /* ---------- B. fixture sanity ---------- */
  const nov = await api302("GET", "/api/contest?period=2026-11");
  assert(nov.status === 200 && nov.body && nov.body.winnerId === null && (nov.body.entries || []).length === 8, "B: November stands uncrowned with its 8 entries");
  const dec = await api302("GET", "/api/contest");
  assert(dec.body && dec.body.period === "2026-12" && (dec.body.entries || []).length === 1 && dec.body.entries[0].id === 79, "B: December holds Charlotte's play 79 alone");
  const hl = await api302("GET", "/api/highlights?division=all&sort=top");
  const crowned = ((hl.body && hl.body.highlights) || []).filter((h) => (h.crowns || []).some((c) => c.kind === "monthly"));
  assert(crowned.length === 0, "B: no play carries a monthly crown yet");
  const crown = await api302("POST", "/api/contest/winner", { highlightId: 75, period: "2026-11" }, true);
  assert(crown.status === 200 && crown.body && crown.body.ok === true, "setup: crowning play 75 for 2026-11 in the fixture succeeded");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox"] });

  const loadDesk = async (page) => {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    /* →310 REPAIR (was →309): the arrival swipe feed is
       REMOVED — a plain landing IS the desk homepage again
       (the R307 state), so the loader goes straight to its
       content waits. The feed-open wait and the ✕ dismissal
       that stood here for one round are retired with the
       surface they served. */
    await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && document.querySelectorAll("#hd302WatchGrid .hd302-tile").length === 4, null, { timeout: 20000 });
  };
  const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  const disp = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); return el ? getComputedStyle(el).display : "missing"; }, sel);

  /* ----- C. desktop: 1440x900 ----- */
  const ctxC = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pageC = await ctxC.newPage();
  pageC.on("pageerror", (e) => console.log("  [pageerror:1440]", String(e).slice(0, 200)));
  await loadDesk(pageC);
  await sleep(400);

  /* C1. the gate */
  assert(await pageC.evaluate(() => document.body.classList.contains("desk-home302")), "C1 (1440): the home route carries the desk-home302 gate class");
  assert((await disp(pageC, "#homeDesk302")) !== "none", "C1 (1440): the desk homepage displays");
  for (const sel of ["#homeFeed265", "#homeLb230", "#homeMore230", "#homeBattle230", "#merchTeaser125", ".trust"]) {
    assert((await disp(pageC, sel)) === "none", "C1 (1440): " + sel + " stands down on desktop");
  }

  /* C2. the hero */
  const hero = await pageC.evaluate(() => {
    const h = document.querySelector("#hd302Hero");
    const img = h.querySelector(".hd302-hero-img");
    const lb = document.querySelector("#hd302Lb");
    const hr = h.getBoundingClientRect(), lr = lb.getBoundingClientRect();
    return { title: h.querySelector(".hd302-hero-title").textContent.replace(/\s+/g, " "),
      cap: h.querySelector(".hd302-hero-cap").textContent,
      btn: (h.querySelector(".hd302-hero-btn") || {}).textContent || "",
      imgSrc: img ? img.getAttribute("src") : "", w: hr.width, hgt: hr.height, lbW: lr.width };
  });
  assert(/your moment/i.test(hero.title) && /your hype/i.test(hero.title), "C2 (1440): the hero headline reads YOUR MOMENT. / YOUR HYPE. (\"" + hero.title.trim() + "\")");
  assert(hero.imgSrc.length > 0, "C2 (1440): the hero carries the featured play's poster");
  assert(hero.btn.includes("Watch Kameron’s Walk-Off"), "C2 (1440): the hero's button names the moment — →317 (Emil): the label is the hm311 derivation (walk-off title → \"Watch Kameron's Walk-Off\"); the old generic label is retired everywhere");
  assert(hero.cap.startsWith("Kameron"), "C2 (1440): the hero caption names the champion (\"" + hero.cap + "\")");
  assert(hero.w > hero.lbW * 1.7 && hero.w < hero.lbW * 2.3, "C2 (1440): the hero runs about twice the leaderboard card's width (" + Math.round(hero.w) + " vs " + Math.round(hero.lbW) + ")");
  assert(hero.hgt >= 320, "C2 (1440): the hero stands tall (" + Math.round(hero.hgt) + "px)");

  /* C3. the leaderboard card (→324: the race-preview structure —
     no tabs; the race presents first, the Hall of Fame block
     below it, one tail expanding both lists) */
  const lbState = (page) => page.evaluate(() => {
    const read = (sel) => [...document.querySelectorAll(sel)].map((r) => ({
      name: r.querySelector(".hd302-name").textContent.trim(),
      pill: r.querySelector(".hd302-votepill").textContent.trim(),
      voted: r.querySelector(".hd302-votepill").classList.contains("voted"),
    }));
    const more = document.querySelector("#hd302Lb .hd302-more");
    return { tabs: document.querySelectorAll("#hd302Lb .hd302-lb-tab").length,
      race: read("#hd302Lb .hd324-race .hd302-row"), fame: read("#hd302Lb .hd324-fame .hd302-row"),
      more: more ? more.textContent.trim() : "" };
  });
  let lb = await lbState(pageC);
  const featC = await pageC.evaluate(() => { const f = document.querySelector("#hd302Lb .hd326-feat"); return f ? f.textContent.replace(/\s+/g, " ").trim() : ""; });
  assert(lb.race.length === 0 && lb.fame.length === 0 && /Charlotte/.test(featC) && !lb.more, "C3 (1440): →326 — December's lone entry stands FEATURED: Charlotte's featured block, no race, no fame block, no tail");
  /* →326: drive the second entry back in — the race + fame
     shape asserted below is the R324 shape, in race mode. */
  const e71_302 = await api302("POST", "/api/contest/enter", { highlightId: 71, period: "2026-12" }, true);
  assert(e71_302.status === 201 && e71_302.body && e71_302.body.ok === true, "C3 setup (→326): play 71 entered into December on the server — the card's race shape now survives the vote path's loadData refresh (a client-side drive would not)");
  await pageC.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await pageC.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await pageC.waitForFunction(() => document.querySelectorAll("#hd302Lb .hd302-row").length >= 1, null, { timeout: 20000 });
  await sleep(300);
  lb = await lbState(pageC);
  assert(lb.tabs === 0, "C3 (1440): →324 — the desk card carries no tabs (the R296 default-tab question is retired with them)");
  assert(lb.race.length === 2 && lb.race[0].name === "Charlotte", "C3 (1440): →324 — the race presents first: December's lone entry, Charlotte (" + lb.race.map((r) => r.name).join(" | ") + ")");
  assert(lb.fame.length === 3 && lb.fame[0].name === "Kameron" && lb.fame[0].pill.includes("14") && lb.fame[1].name === "Nicholas" && lb.fame[1].pill.includes("6") && lb.fame[2].name === "christian" && lb.fame[2].pill.includes("3"), "C3 (1440): the fame block's top 3 are Kameron 14, Nicholas 6, christian 3 (" + lb.fame.map((r) => r.name + " " + r.pill).join(" | ") + ")");
  assert(lb.more.includes("View full leaderboard"), "C3 (1440): the card's tail offers the full leaderboard");
  const fameLen = await pageC.evaluate(() => homeLbFameRanked243().length);
  await pageC.click("#hd302Lb .hd302-more");
  await sleep(300);
  lb = await lbState(pageC);
  assert(lb.fame.length === fameLen && fameLen > 3 && lb.more.includes("Show less"), "C3 (1440): View full leaderboard expands to the full fame ranking (" + lb.fame.length + " rows)");
  await pageC.click("#hd302Lb .hd302-more");
  await sleep(300);
  lb = await lbState(pageC);
  assert(lb.fame.length === 3, "C3 (1440): Show less collapses the fame block back to the top 3");
  await pageC.click("#hd302Lb .hd324-fame .hd302-row:first-child .hd302-votepill");
  await pageC.waitForFunction(() => { const p = document.querySelector("#hd302Lb .hd324-fame .hd302-row:first-child .hd302-votepill"); return p && p.classList.contains("voted") && p.textContent.includes("15"); }, null, { timeout: 15000 });
  assert(true, "C3 (1440): the champion's pill really votes (Voted, 15)");
  await pageC.click("#hd302Lb .hd324-fame .hd302-row:first-child .hd302-votepill");
  await pageC.waitForFunction(() => { const p = document.querySelector("#hd302Lb .hd324-fame .hd302-row:first-child .hd302-votepill"); return p && !p.classList.contains("voted") && p.textContent.includes("14"); }, null, { timeout: 15000 });
  assert(true, "C3 (1440): a second tap takes the vote back (14)");

  /* C4. the watch grid */
  await pageC.waitForFunction(() => [...document.querySelectorAll("#hd302WatchGrid .hd302-tile-media img")].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 20000 });
  const grid = await pageC.evaluate(() => [...document.querySelectorAll("#hd302WatchGrid .hd302-tile")].map((t) => ({
    sub: t.querySelector(".hd302-tile-sub").textContent.trim(),
    title: t.querySelector(".hd302-tile-title").textContent.trim(),
    hasVote: !!t.querySelector(".hd302-votebtn"),
    hasImg: !!t.querySelector(".hd302-tile-media img"),
    mediaW: t.querySelector(".hd302-tile-media").getBoundingClientRect().width,
    mediaH: t.querySelector(".hd302-tile-media").getBoundingClientRect().height,
    imgNat: (t.querySelector(".hd302-tile-media img") || {}).naturalWidth || 0,
  })));
  assert(grid.length === 4, "C4 (1440): the watch grid holds exactly 4 tiles (got " + grid.length + ")");
  assert(grid[0].sub.startsWith("Marco") && grid[1].sub.startsWith("Charlotte") && grid[2].sub.startsWith("Nicholas") && grid[3].sub.startsWith("christian"), "C4 (1440): the grid order follows the R329 lead rule over this suite's crowned sequence — Marco, Charlotte, Nicholas, christian (" + grid.map((g) => g.sub).join(" | ") + ")");
  assert(grid.every((g) => g.hasVote && g.hasImg && g.title.length > 0), "C4 (1440): every tile carries a poster, a title and a Vote button");
  assert(grid[2].title.toLowerCase().includes("double"), "C4 (1440): Nicholas's tile is his Double (\"" + grid[2].title + "\")");
  assert(grid.every((g) => g.imgNat > 0), "C4 (1440): every tile poster really loaded (naturalWidth > 0) — the geometry below is not vacuous");
  const mhs = grid.map((g) => g.mediaH);
  assert(Math.max(...mhs) - Math.min(...mhs) <= 2, "C4 (1440): the four tile media boxes share one height (R303 — got " + mhs.map((h) => Math.round(h)).join("/") + ")");
  assert(grid.every((g) => Math.abs(g.mediaH - (g.mediaW * 9) / 16) <= 3), "C4 (1440): every tile media box is true 16/9 (R303)");

  /* C5. battle + hype frame + nav */
  await pageC.waitForFunction(() => document.querySelectorAll("#hd302Battle .hd302-side").length === 2, null, { timeout: 20000 });
  const battle = await pageC.evaluate(() => ({
    sides: [...document.querySelectorAll("#hd302Battle .hd302-side")].map((s) => (s.querySelector(".hd302-side-name") || {}).textContent || ""),
    sideHs: [...document.querySelectorAll("#hd302Battle .hd302-side")].map((s) => Math.round(s.getBoundingClientRect().height)),
    vs: !!document.querySelector("#hd302Battle .hd302-vs"),
    cta: (document.querySelector("#hd302Battle .hd302-battle-cta") || {}).textContent || "",
  }));
  assert(battle.sides.length === 2 && battle.sides.every((s) => s.length > 0) && battle.vs, "C5 (1440): the battle card shows the daily pair with the VS badge (" + battle.sides.join(" vs ") + ")");
  assert(battle.sideHs.length === 2 && Math.abs(battle.sideHs[0] - battle.sideHs[1]) <= 2, "C5 (1440): the two battle sides stand the same height (R303 — " + battle.sideHs.join("/") + ")");
  assert(battle.cta.includes("pick a winner"), "C5 (1440): the battle footer reads Watch & pick a winner");
  const hf = await pageC.evaluate(() => ({
    hoodie: (document.querySelector("#hd302Hf .hd302-hf-hoodie") || {}).getAttribute ? document.querySelector("#hd302Hf .hd302-hf-hoodie").getAttribute("src") : "",
    card: document.querySelector("#hd302Hf .hd302-hf-card") ? document.querySelector("#hd302Hf .hd302-hf-card").getAttribute("src") : "",
    btn: (document.querySelector("#hd302Hf .hd302-hf-btn") || {}).textContent || "",
    text: (document.querySelector("#hd302Hf .hd302-hf-text") || {}).textContent || "",
  }));
  assert((hf.hoodie || "").includes("hf-hoodie-kameron272.jpg") && (hf.card || "").includes("mp-sample-crown.jpg"), "C5 (1440): the Hype Frame card shows the hoodie photo and the Crown card");
  assert(hf.btn.includes("Shop Hype Frame") && hf.text.includes("custom cards or a hoodie"), "C5 (1440): the Hype Frame card carries its line and its door — →324: the button is the Shop Hype Frame door (was Explore Hype Frame), with the established $110 price line added above it");
  const nav = await pageC.evaluate(() => ({
    links: [...document.querySelectorAll(".desk-nav a")].map((a) => a.textContent.trim()),
    hfBtn: (document.querySelector(".desk-nav .desk-nav-hf302") || {}).textContent || "",
  }));
  assert(nav.links.join("|") === "Watch Highlights|Battles|Leaderboard" && nav.hfBtn.trim() === "Hype Frame", "C5 (1440): the desktop nav is the mock's (links " + nav.links.join(", ") + "; button \"" + nav.hfBtn.trim() + "\")");
  assert(await noOverflow(pageC), "C5 (1440): the homepage has no horizontal overflow");
  await pageC.click("#hd302Battle .hd302-side:first-child");
  await pageC.waitForFunction(() => { const v = document.getElementById("viewBattles"); return v && !v.hidden; }, null, { timeout: 15000 });
  assert(true, "C5 (1440): a battle side tap lands on the Battles view");
  await ctxC.close();

  /* ----- D. desktop: 1280x800 (Emil's laptop class) ----- */
  const ctxD = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageD = await ctxD.newPage();
  pageD.on("pageerror", (e) => console.log("  [pageerror:1280]", String(e).slice(0, 200)));
  await loadDesk(pageD);
  await sleep(400);
  const lap = await pageD.evaluate(() => {
    const tiles = [...document.querySelectorAll("#hd302WatchGrid .hd302-tile")];
    const tops = tiles.map((t) => Math.round(t.getBoundingClientRect().top));
    return { desk: getComputedStyle(document.querySelector("#homeDesk302")).display,
      heroH: document.querySelector("#hd302Hero").getBoundingClientRect().height,
      mediaHs: [...document.querySelectorAll("#hd302WatchGrid .hd302-tile-media")].map((m) => Math.round(m.getBoundingClientRect().height)),
      sameRow: tops.length === 4 && Math.max(...tops) - Math.min(...tops) <= 2 };
  });
  assert(lap.desk !== "none" && lap.sameRow, "D (1280): the desk homepage serves and the grid runs 4 across on one row");
  assert(lap.mediaHs.length === 4 && Math.max(...lap.mediaHs) - Math.min(...lap.mediaHs) <= 2, "D (1280): the four tile media boxes share one height on the laptop viewport (R303 — got " + lap.mediaHs.join("/") + ")");
  assert(lap.heroH >= 300, "D (1280): the hero stands at least 300px tall on the laptop viewport (" + Math.round(lap.heroH) + "px)");
  assert(await noOverflow(pageD), "D (1280): no horizontal overflow");
  await ctxD.close();

  /* ----- E. phone: 390x844 ----- */
  const ctxE = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageE = await ctxE.newPage();
  pageE.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await pageE.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await pageE.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
  await pageE.waitForFunction(() => document.querySelectorAll("#homeFeedTrack265 .hfeed265-card").length >= 2, null, { timeout: 20000 });
  await sleep(400);
  assert((await disp(pageE, "#homeDesk302")) === "none", "E (phone): the desk homepage never displays below 1024px");
  assert((await disp(pageE, "#homeFeed265")) === "none", "E (phone): →311 — the Round 265 swipe-feed section stands down on the phone homepage (the feed itself still opens from plays; test-r311 F5/I1)");
  assert((await disp(pageE, ".desk-nav")) === "none", "E (phone): the desktop nav stays hidden");
  await ctxE.close();

  console.log(`\ntest-r302: ${ok} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
} catch (e) {
  console.log("test-r302 ERROR:", e && e.message ? e.message : e);
  if (serverLog) console.log("--- server log tail ---\n" + serverLog.slice(-1500));
  process.exitCode = 1;
} finally {
  try { if (browser) await browser.close(); } catch { /* already closed */ }
  try { server.kill(); } catch { /* already dead */ }
}

/* Round 342 test — the desktop homepage restructure (2026-12-10):
   - (A) The DESKTOP homepage's top is the Hype of the Month
     hero: month eyebrow + display title + prize subline +
     standings door; the current month's entries as equal-size
     large video cards with tie-aware rank badges ("Tied for
     1st"), athlete · sport lines, the plays' REAL titles
     (exactly as uploaded), vote counts, and gold named vote
     buttons ("Vote for {Athlete}") riding the standing
     toggleVote flow. At 3+ entries the hero keeps the top 2,
     a "Next contenders" row appears, and the standings door
     reads "View all {N} contenders".
   - (B) The November winner strip under the hero (Kameron,
     play 75, his real title, Watch the play door).
   - (C) Selling has ONE home on the homepage: the Hype Frame
     strip. The desktop Moment Pack block and the desk
     battle/HF bottom row are gone from the markup.
   - (D) The desktop header: Hype of the Month · Highlights ·
     Our Story · Shop + Upload. The phone chrome is untouched.
   - (E) The gallery page (/highlights): search, sport
     filter, sort (Featured / Most votes / Newest), 6 tiles
     then Load more, real titles, tiles ride /#play-<id>.
   - (F) Our Story at /our-story (the /about page): the
     driveway origin, the credo, the core words, and the
     honest brand-film slot (no embed).
   - (G) Phone regression: at 390px the desk section never
     displays, the desk nav never displays, the phone
     sections and the phone HotM card render as before.
   Fixture PIN: the standing rule pins suites to the
   2026-12-02 nightly, but that night has ROTATED OFF DISK
   (nightly/ now starts at 2026-12-04). This suite pins the
   earliest surviving night, 2026-12-04, and says so here
   and in R342-NOTES. On that fixture December has ONE entry
   (Charlotte, play 79, 1 vote) and November's crowned
   winner is Kameron (play 75) — the tie and 3-contender
   scenarios are built on the fixture COPY through the real
   API (owner contest/enter + real vote posts), never by
   editing the DB. Run from the tree root:
   node tests/test-r342.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-04");
const PORT = 9342;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r342-owner-token";
const SHOTS = path.join(ROOT, "shots-r342");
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
  ok(index.includes('src="app.js?v=342"') && index.includes('href="styles.css?v=342"'), "A: index.html pins app.js + styles at v342");
  const navStart = index.indexOf('class="desk-nav"');
  const nav = index.slice(navStart, index.indexOf("</div>", navStart)).replace(/<!--[\s\S]*?-->/g, "");
  ok(nav.includes('href="/?view=month">Hype of the Month') && nav.includes('href="/highlights">Highlights') && nav.includes('href="/our-story">Our Story') && nav.includes('href="/store">Shop') && nav.includes('class="desk-upload342"') && nav.includes("Upload</button>"), "A: the desktop bar carries HotM · Highlights · Our Story · Shop + the Upload button");
  ok(!nav.includes("Watch Highlights") && !nav.includes("desk-nav-hf302") && !nav.includes("Leaderboard"), "A: the old desktop doors (Watch Highlights / Leaderboard / lime Hype Frame button) left the bar");
  ok(index.includes('id="hd342Hero"') && index.includes('id="hd342Winner"') && index.includes('id="hd342Next"') && index.includes('id="hd342HfStrip"'), "A: the desk section carries the R342 hosts (hero, winner strip, next row, HF strip)");
  ok(!index.includes('id="hd302Mp326"') && !index.includes('id="hd302Hero"') && !index.includes('id="hd302Lb"') && !index.includes('id="hd302Battle"'), "A: the carousel hero, sidebar card, desk battle card and desktop Moment Pack block left the homepage markup");
  ok(index.includes('<a class="hd302-seeall" href="/highlights">'), "A: See all highlights opens the gallery page");
  ok(index.includes('href="/battles">Today\'s Battle</a>') && index.includes('href="/how-it-works">Help</a>') && index.includes('href="/about">Our Story</a>'), "A: the footer row carries Today's Battle + Help beside the existing links");
  ok(appJs.includes("function renderHomeDesk342(") && appJs.includes("Vote for ${name}") && appJs.includes("contestRanks335(entries)") && appJs.includes("Tied for ${hd342Ordinal(rk.rank)}"), "A: app.js ships the R342 renderer — named vote buttons, tie-aware badges from contestRanks335");
  ok(css.includes(".hd342-votebtn") && css.includes("body.desk-home302 .hd342-cards") && css.includes(".desk-upload342"), "A: styles.css ships the R342 rules behind the desk gate");
  ok(server.includes('p === "/our-story" ? "about.html"') && server.includes('p === "/highlights" ? "highlights.html"'), "A: server routes /our-story → about.html and /highlights → highlights.html");
  ok(about.includes("about-film342") && about.includes("Our film is coming") && !about.includes("youtube.com/embed") && !about.includes("player.vimeo"), "A: Our Story carries the honest brand-film slot (designed panel, no embed)");
  ok(about.includes("Athletes") && about.includes("Strength") && about.includes("Memories") && about.includes("Motivation") && about.includes("We believe every young athlete should be celebrated.") && about.includes("It started in the driveway"), "A: Our Story keeps the origin + credo and gains the four core words");
  ok(gallery.includes('id="galSearch342"') && gallery.includes('id="galSport342"') && gallery.includes('id="galSort342"') && gallery.includes('id="galMore342"') && gallery.includes("All <span class=\"gold\">Highlights</span>"), "A: the gallery page ships search, sport filter, sort, load-more and the ALL HIGHLIGHTS header");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r342-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r342@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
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

    const contest0 = (await get("/api/contest?voterToken=r342probe")).json;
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

    /* ---------- (B) desktop hero: single-entry mode ---------- */
    console.log("— (B) desktop hero, fixture state —");
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    const hero = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const card = q("#hd342Hero .hd342-card");
      return {
        eyebrow: q(".hd342-eyebrow").textContent.trim(),
        title: q(".hd342-title").textContent.trim(),
        sub: q(".hd342-sub").textContent.trim(),
        standings: q(".hd342-standings").textContent.trim(),
        cards: document.querySelectorAll("#hd342Hero .hd342-card").length,
        cardTitle: card.querySelector(".hd342-card-title").textContent,
        byline: card.querySelector(".hd342-byline").textContent.trim(),
        count: card.querySelector(".hd342-count").textContent.trim(),
        voteBtn: card.querySelector(".hd342-votebtn").textContent.trim(),
        hasVideo: !!card.querySelector("video.hd342-video"),
        winnerHidden: document.getElementById("hd342Winner").hidden,
        winnerText: document.getElementById("hd342Winner").textContent.replace(/\s+/g, " ").trim(),
        nextHidden: document.getElementById("hd342Next").hidden,
        hfStrip: !!document.getElementById("hd342HfStrip"),
        mpBlock: !!document.querySelector("#homeDesk302 .hd302-mp326"),
        deskDisplay: getComputedStyle(document.getElementById("homeDesk302")).display,
      };
    });
    ok(hero.eyebrow === "DECEMBER 2026", `B: hero eyebrow names the contest month (saw "${hero.eyebrow}")`);
    ok(hero.title === "Hype of the Month", `B: hero title is the display line (saw "${hero.title}")`);
    ok(hero.sub.includes("Vote for your favorite play.") && hero.sub.includes("homepage feature and HighlightHype swag"), "B: hero subline states the vote + the prize");
    ok(hero.standings === "December standings →", `B: standings door label at 1 entry (saw "${hero.standings}")`);
    ok(hero.cards === 1 && hero.hasVideo, "B: the single December entry renders as one large video card");
    ok(hero.cardTitle === entries0[0].title, `B: the card carries the play's REAL title, unshortened (saw "${hero.cardTitle}")`);
    ok(hero.byline === "Charlotte · Martial Arts", `B: byline is athlete · sport (saw "${hero.byline}")`);
    ok(hero.count === "1 vote" && hero.voteBtn === "Vote for Charlotte", `B: count + gold named vote button (saw "${hero.count}" / "${hero.voteBtn}")`);
    ok(!hero.winnerHidden && hero.winnerText.includes("November winner") && hero.winnerText.includes(kam.title) && hero.winnerText.includes("Watch the play"), `B: winner strip names November + Kameron's real title + the watch door (saw "${hero.winnerText.slice(0, 90)}…")`);
    ok(hero.nextHidden, "B: no Next contenders row at 1 entry");
    ok(hero.hfStrip && !hero.mpBlock && hero.deskDisplay === "block", "B: the HF strip is on the desk home; the Moment Pack block is not; the desk section displays at 1440px");
    await page.screenshot({ path: path.join(SHOTS, "desktop-home-1440.png"), fullPage: false });

    /* ---------- (C) the vote flow through the hero button ---------- */
    console.log("— (C) hero vote flow —");
    await page.click("#hd342Hero .hd342-votebtn");
    await page.waitForFunction(() => { const b = document.querySelector("#hd342Hero .hd342-votebtn"); return b && b.textContent.includes("Voted"); }, null, { timeout: 15000 });
    const afterVote = await page.evaluate(() => ({ btn: document.querySelector("#hd342Hero .hd342-votebtn").textContent.trim(), count: document.querySelector("#hd342Hero .hd342-count").textContent.trim(), pressed: document.querySelector("#hd342Hero .hd342-votebtn").getAttribute("aria-pressed") }));
    ok(afterVote.btn.includes("Voted") && afterVote.count === "2 votes" && afterVote.pressed === "true", `C: voting through the hero button lands — voted state + count 2 (saw "${afterVote.btn}" / "${afterVote.count}")`);
    await page.click("#hd342Hero .hd342-votebtn");
    await page.waitForFunction(() => { const c = document.querySelector("#hd342Hero .hd342-count"); return c && c.textContent.trim() === "1 vote"; }, null, { timeout: 15000 });
    ok(true, "C: a second tap toggles the vote back off through the same flow (count returns to 1)");

    /* ---------- (D) tie + scaling, built through the real API ---------- */
    console.log("— (D) tie + Next contenders (real API on the fixture copy) —");
    const own = { "x-owner-token": OWNER };
    const e71 = await postJson("/api/contest/enter", { highlightId: 71 }, own);
    ok(e71.status === 201 || e71.json?.alreadyEntered, `D: owner enters play 71 into December through the real endpoint (status ${e71.status})`);
    for (const t of ["r342-tie-a", "r342-tie-b"]) await postJson("/api/highlights/71/vote", { voterToken: t });
    await postJson("/api/highlights/79/vote", { voterToken: "r342-tie-c" });
    await page.reload({ waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Hero .hd342-card", { timeout: 20000 });
    const tie = await page.evaluate(() => [...document.querySelectorAll("#hd342Hero .hd342-card")].map((c) => ({
      badge: (c.querySelector(".hd342-badge") || {}).textContent || "",
      count: c.querySelector(".hd342-count").textContent.trim(),
      title: c.querySelector(".hd342-card-title").textContent,
    })));
    ok(tie.length === 2 && tie.every((c) => c.badge.includes("Tied for 1st")) && tie.every((c) => c.count === "2 votes"), `D: at 2–2 both hero cards wear "Tied for 1st" with 2 votes each (saw ${JSON.stringify(tie.map((c) => [c.badge, c.count]))})`);
    ok(tie.some((c) => c.title === entries0[0].title), "D: Charlotte's card keeps her real title in the tie");
    const e51 = await postJson("/api/contest/enter", { highlightId: 51 }, own);
    ok(e51.status === 201 || e51.json?.alreadyEntered, `D: owner enters play 51 as the third contender (status ${e51.status})`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await dismissIntro(page);
    await page.waitForSelector("#hd342Next .hd342-card", { timeout: 20000 });
    const scale = await page.evaluate(() => ({
      heroCards: document.querySelectorAll("#hd342Hero .hd342-card").length,
      standings: document.querySelector(".hd342-standings").textContent.trim(),
      nextHidden: document.getElementById("hd342Next").hidden,
      nextCards: [...document.querySelectorAll("#hd342Next .hd342-card")].map((c) => ({ badge: (c.querySelector(".hd342-badge") || {}).textContent || "", title: c.querySelector(".hd342-card-title").textContent, btn: c.querySelector(".hd342-votebtn").textContent.trim() })),
    }));
    ok(scale.heroCards === 2 && !scale.nextHidden && scale.nextCards.length === 1, "D: at 3 entries the hero keeps 2 large cards and the Next row shows the third");
    ok(scale.standings === "View all 3 contenders", `D: standings door relabels at 3+ entries (saw "${scale.standings}")`);
    ok(scale.nextCards[0].badge.includes("#3") && scale.nextCards[0].btn.startsWith("Vote for"), `D: the Next card carries its rank (#3 after a shared lead) + a named vote button (saw "${scale.nextCards[0].badge}" / "${scale.nextCards[0].btn}")`);
    await page.screenshot({ path: path.join(SHOTS, "desktop-home-3contenders-1440.png"), fullPage: false });
    await page.close();

    /* ---------- (E) gallery page ---------- */
    console.log("— (E) gallery —");
    const gal = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await gal.goto(BASE + "/highlights", { waitUntil: "domcontentloaded" });
    await gal.waitForSelector(".gal-tile342", { timeout: 20000 });
    const g0 = await gal.evaluate(() => ({
      count: document.getElementById("galCount342").textContent.trim(),
      tiles: document.querySelectorAll(".gal-tile342").length,
      moreHidden: document.getElementById("galMore342").hidden,
      firstHref: document.querySelector(".gal-tile342").getAttribute("href"),
      sports: [...document.getElementById("galSport342").options].map((o) => o.textContent),
    }));
    ok(g0.count === `${all0.length} plays` && g0.tiles === 6 && !g0.moreHidden, `E: gallery opens with the full count, 6 tiles and Load more (saw "${g0.count}", ${g0.tiles} tiles)`);
    ok(g0.firstHref === "/#play-75" && g0.sports.includes("Baseball") && g0.sports.includes("Martial Arts"), `E: featured order leads with the top play and tiles ride the play link (saw ${g0.firstHref}; sports ${g0.sports.join("/")})`);
    await gal.click("#galMore342");
    const g1 = await gal.evaluate(() => ({ tiles: document.querySelectorAll(".gal-tile342").length, moreHidden: document.getElementById("galMore342").hidden }));
    ok(g1.tiles === all0.length && g1.moreHidden, `E: Load more reveals the rest (${g1.tiles}) and stands down`);
    await gal.fill("#galSearch342", "Nicholas");
    await sleep(300);
    const g2 = await gal.evaluate(() => ({ tiles: document.querySelectorAll(".gal-tile342").length, count: document.getElementById("galCount342").textContent.trim(), title: (document.querySelector(".gal-tiletitle342") || {}).textContent || "" }));
    ok(g2.tiles === 1 && g2.count === "1 play" && g2.title === "Nicholas Crushes a Double", `E: search by athlete narrows to his play with its real title (saw ${g2.tiles} / "${g2.count}" / "${g2.title}")`);
    await gal.fill("#galSearch342", "");
    await gal.selectOption("#galSport342", "baseball");
    await sleep(300);
    const g3 = await gal.evaluate(() => document.querySelectorAll(".gal-tile342").length);
    ok(g3 === 3, `E: the sport filter shows the 3 baseball plays (saw ${g3})`);
    await gal.selectOption("#galSport342", "");
    await gal.selectOption("#galSort342", "votes");
    await sleep(300);
    const g4 = await gal.evaluate(() => document.querySelector(".gal-tile342").getAttribute("href"));
    ok(g4 === "/#play-75", `E: Most votes sorts Kameron's 14-vote play first (saw ${g4})`);
    await gal.selectOption("#galSort342", "newest");
    await sleep(300);
    const g5 = await gal.evaluate(() => document.querySelector(".gal-tile342").getAttribute("href"));
    ok(g5 === "/#play-79", `E: Newest sorts December's play first (saw ${g5})`);
    await gal.screenshot({ path: path.join(SHOTS, "desktop-gallery-1440.png"), fullPage: false });
    await gal.close();

    /* ---------- (F) Our Story + header doors ---------- */
    console.log("— (F) Our Story + doors —");
    const story = await get("/our-story");
    ok(story.status === 200 && story.body.includes("It started in the driveway") && story.body.includes("9-year-old") && story.body.includes("Our film is coming") && story.body.includes("We believe every young athlete should be celebrated."), "F: /our-story serves the story — driveway origin, Nicholas at nine, the film slot, the credo");
    ok(!/ages?\s*9\s*[–-]\s*17/i.test(story.body), "F: public copy never states an age range (the 9–17 rule)");
    for (const [p, label] of [["/?view=month", "HotM view"], ["/store", "Shop"], ["/battles", "Today's Battle"], ["/how-it-works", "Help"], ["/about", "legacy /about"]]) {
      const r = await get(p);
      ok(r.status === 200, `F: header/footer door resolves — ${label} (${p}) → ${r.status}`);
    }

    /* ---------- (G) phone regression ---------- */
    console.log("— (G) phone regression at 390px —");
    const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mob.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await dismissIntro(mob);
    await mob.waitForSelector("#homeLb230 .hlb333-card", { timeout: 20000 });
    const phone = await mob.evaluate(() => ({
      deskDisplay: getComputedStyle(document.getElementById("homeDesk302")).display,
      navDisplay: getComputedStyle(document.querySelector(".desk-nav")).display,
      postBtn: !!document.getElementById("postPlayBtn") && getComputedStyle(document.getElementById("postPlayBtn")).display !== "none",
      sections: [...document.querySelectorAll("section.view-home")].map((s) => s.id),
      lbCards: document.querySelectorAll("#homeLb230 .hlb333-card").length,
      hero309: !!document.getElementById("homeHero309"),
      feed: !!document.getElementById("homeFeed265"),
    }));
    ok(phone.deskDisplay === "none" && phone.navDisplay === "none", "G: at 390px the desk section and desk nav never display");
    ok(phone.postBtn && phone.hero309 && phone.feed, "G: the phone chrome stands — + Post pill, mobile hero and swipe feed all present");
    ok(JSON.stringify(phone.sections) === JSON.stringify(["homeDesk302", "homeHero309", "homeFeed265", "homeMore230", "homeLife327", "homeLb230", "homeShop324", "homeMp326", "homeBattle230"]), `G: the home section order is unchanged (saw ${phone.sections.join(",")})`);
    ok(phone.lbCards >= 1, `G: the phone HotM card renders its entries as before (${phone.lbCards} cards)`);
    await mob.screenshot({ path: path.join(SHOTS, "phone-home-390.png"), fullPage: false });
    await mob.close();
  } finally {
    if (browser) { try { await browser.close(); } catch {} }
    try { srv.kill("SIGTERM"); } catch {}
  }
  console.log(`\nR342: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

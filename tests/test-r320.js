/* Round 320 test — the youth-audit fix bundle P1 + P2 (Emil
   approved "Build P1 + P2 together" 2026-12-05) plus items
   10–12 (also Emil, 2026-12-05):
   (1) Moment Pack doors land at the MP section + the
       explainer line at the detail door and in My Plays.
   (2) The vote-purpose line on the HotM cards + play detail,
       absent from board tiles.
   (3) Board counts labeled all-time; the Hall of Fame tab
       header drops the month.
   (4) Battle teaser states the true stakes; same-athlete
       matchups carry distinct short play labels (teaser +
       Battles view).
   (5) Athlete-name hit areas ≥40px at phone width.
   (6) Profile default pin = most-voted (guardian pin still
       wins; tie-break newest); header sport follows the pin.
   (7) Studio header shows the hoodie price at entry; hidden
       in Cards mode.
   (8) Feed rail labels legible; Watch/Battles tabs ≥36px.
   (9) "Enter in Hype of the Month" button copy.
   (10) The upload youth-note box is gone; the guardian
       win-gate section is intact.
   (11) The sample plays are removed by a guarded boot
       migration — rows + dependents; a second boot no-ops;
       the studio front door seeds a real play.
   (12) Leaderboard rows show the athlete's name once (the
       title's leading name token is display-stripped); the
       "Athlete: Kameron A. · Kameron A" team-echo is fixed.
   Fixture PINNED to the 2026-12-02 nightly (the test-r299
   rule). Rig mirrors test-r319's env. Run from the hosting
   tree root: node test-r320.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9020;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r320-owner-token";
const SAMPLE_IDS = [31, 32, 33, 34, 35, 48];
const PURPOSE = "Watch the plays and vote for your favorite. The play with the most votes earns a homepage feature and HighlightHype swag."; // →335 REPAIR: Emil's replacement invitation copy, verbatim (Round 335 item 4)
const EXPLAINER = "Your Play. As a Card. Four designs in a sealed pack. The one-of-one Crown Edition is available separately — only one will ever be made for your play.";
const KAMERON = "bf76409cc549a0b2", CHARLOTTE = "89cb1508bbabd5f5";
let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(method, p, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = body != null ? (typeof body === "string" ? body : JSON.stringify(body)) : null;
    const r = http.request(BASE + p, { method, headers: { ...(data ? { "content-type": "application/json", "content-length": Buffer.byteLength(data) } : {}), ...headers } }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => { const t = Buffer.concat(chunks).toString("utf8"); let j = null; try { j = JSON.parse(t); } catch {} resolve({ status: res.statusCode, body: j, text: t }); });
    });
    r.on("error", reject); if (data) r.write(data); r.end();
  });
}
const jget = (p, headers) => req("GET", p, null, headers);
const jpost = (p, body, headers) => req("POST", p, body, headers);

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r320-"));
fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
const dbPath = path.join(tmpRoot, "highlighthype.db");
let child = null, serverLog = "";
function boot() {
  serverLog = "";
  child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r320-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (d) => { serverLog += d; });
  child.stderr.on("data", (d) => { serverLog += d; });
  return (async () => { for (let i = 0; i < 90; i++) { try { const h = await jget("/api/health"); if (h.status === 200) return; } catch {} await sleep(500); } throw new Error("server did not come up"); })();
}
async function stop() { if (child) { try { child.kill("SIGKILL"); } catch {} child = null; await sleep(400); } }

try {
  /* ---------- (0) statics ---------- */
  console.log("— (0) statics —");
  const server = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  ok(index.includes("styles.css?v=335") && index.includes("app.js?v=335"), "pins are v320");
  ok(server.includes("r320RemoveSamples320"), "server carries the sample-removal migration");
  ok(server.includes("pinnedDefault320"), "server carries the most-voted default pin");
  for (const s of ["mpLandAtCards320", "stripNamePrefix320", "shortPlayLabel320", "sameAthlete320", "🏆 Enter in Hype of the Month", PURPOSE, EXPLAINER])
    ok(appJs.includes(s), `app.js carries ${s.slice(0, 44)}`);
  ok(!appJs.includes(">🏆 Enter this play<"), "the old enter-button copy is gone from app.js");
  ok(!index.includes("upload-parent-banner") && !index.includes("youth athletes"), "(10) the youth-note box is gone from the upload form");
  ok(index.includes("guardianPickLabel") && index.includes("needed to win") && index.includes("just can't win"), "(10) the guardian win-gate section is intact");
  ok(index.includes('id="hfPriceLine320"') && index.includes("Hype Frame hoodie — $110 · Made to order"), "(7) the studio header carries the price line");
  ok(index.includes("vote-purpose320") && index.includes(PURPOSE), "(2) the HotM card carries the purpose line");
  ok(css.includes(".vote-purpose320") && css.includes(".mp-explain320") && css.includes(".hf-price320"), "styles carry the 320 line classes");
  ok(css.includes("button.byline317{min-height:40px"), "(5) the byline hit-area rule is in");
  ok(css.includes(".feed189-tabs button{min-height:36px"), "(8) the feed tab hit-height rule is in");

  /* ---------- boot 1 ---------- */
  await boot();
  ok(serverLog.includes("[r320] removed sample plays 31, 32, 33, 34, 35, 48"), "(11) the boot log records the sample removal");

  /* ---------- (11) migration + API ---------- */
  console.log("— (11) sample removal —");
  const hl = await jget("/api/highlights");
  const plays = (hl.body && hl.body.highlights) || [];
  ok(plays.length === 9, `/api/highlights serves 9 plays (got ${plays.length})`);
  ok(!plays.some((p) => SAMPLE_IDS.includes(p.id) || p.isSample), "no sample play in the board payload");
  {
    const d = new DatabaseSync(dbPath, { readOnly: true });
    const q = (sql) => d.prepare(sql).get().c;
    ok(q("SELECT COUNT(*) c FROM highlights WHERE COALESCE(is_sample,0)=1") === 0, "DB: no is_sample rows remain");
    ok(q("SELECT COUNT(*) c FROM votes WHERE highlight_id IN (31,32,33,34,35,48)") === 0, "DB: no votes dangle");
    ok(q("SELECT COUNT(*) c FROM contest_entries WHERE highlight_id IN (31,32,33,34,35,48)") === 0, "DB: no contest entries dangle");
    ok(q("SELECT COUNT(*) c FROM contest_winners WHERE highlight_id IN (31,32,33,34,35,48)") === 0, "DB: no contest winners dangle");
    ok(q("SELECT COUNT(*) c FROM play_crowns WHERE highlight_id IN (31,32,33,34,35,48)") === 0, "DB: the sample's daily crown is removed");
    ok(q("SELECT COUNT(*) c FROM crown_claims WHERE highlight_id IN (31,32,33,34,35,48)") === 0, "DB: no Crown claims dangle");
    ok(q("SELECT COUNT(*) c FROM daily_battles WHERE play_a_id IN (31,32,33,34,35,48) OR play_b_id IN (31,32,33,34,35,48)") === 0, "DB: the 3 sample battles are removed");
    ok(q("SELECT COUNT(*) c FROM daily_battle_picks WHERE pick_id IN (31,32,33,34,35,48)") === 0, "DB: no battle picks dangle");
    ok(q("SELECT COUNT(*) c FROM daily_battle_picks WHERE daily_id NOT IN (SELECT id FROM daily_battles)") === 0, "DB: no orphaned battle picks at all");
    d.close();
  }
  const contest = await jget("/api/contest");
  ok(((contest.body && contest.body.entries) || []).every((e) => !SAMPLE_IDS.includes(e.id)), "the contest payload carries no sample");
  const daily = await jget("/api/daily-battle");
  ok(daily.body && daily.body.available && !SAMPLE_IDS.includes(daily.body.a.id) && !SAMPLE_IDS.includes(daily.body.b.id), "today's battle is dealt from real plays only");
  const p75 = plays.find((p) => p.id === 75);
  ok(p75 && p75.title === "Kameron's Walk-Off Sends Them to the Playoffs", "(12) the stored title in the API payload is unchanged");

  /* ---------- (6) profile pin ---------- */
  console.log("— (6) profile default pin —");
  const profK = await jget(`/api/profile?athlete_id=${KAMERON}`);
  ok(profK.body && profK.body.profile.pin_play_id === 75, `Kameron's default pin is his most-voted play 75 (got ${profK.body && profK.body.profile.pin_play_id})`);
  ok(profK.body && profK.body.profile.sport === "baseball", `Kameron's header sport follows the pin — baseball (got ${profK.body && profK.body.profile.sport})`);
  ok(profK.body && profK.body.profile.stored.pin_play_id === null, "no guardian pin is stored for Kameron (the default is what resolved)");
  const profC = await jget(`/api/profile?athlete_id=${CHARLOTTE}`);
  ok(profC.body && profC.body.profile.pin_play_id === 50, `Charlotte's default pin is her most-voted play 50, not her newest 79 (got ${profC.body && profC.body.profile.pin_play_id})`);
  const setPin = await jpost("/api/profile/update", { email: "kory@koryangelin.com", athleteId: KAMERON, pinPlayId: 78 });
  ok(setPin.status === 200, "the guardian pin write is accepted");
  const profK2 = await jget(`/api/profile?athlete_id=${KAMERON}`);
  ok(profK2.body && profK2.body.profile.pin_play_id === 78 && profK2.body.profile.sport === "football", "a guardian-set pin wins, and the header sport follows it (78 · football)");
  await jpost("/api/profile/update", { email: "kory@koryangelin.com", athleteId: KAMERON, pinPlayId: null });
  const profK3 = await jget(`/api/profile?athlete_id=${KAMERON}`);
  ok(profK3.body && profK3.body.profile.pin_play_id === 75, "clearing the pin returns to the most-voted default");

  /* ---------- browser ---------- */
  console.log("— browser (phone 390×844) —");
  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof openPlayDetail === "function", null, { timeout: 30000 });
  await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST && CONTEST.entries && document.querySelectorAll(".tile-info").length > 0, null, { timeout: 30000 }); /* →326: the old wait keyed on #homeLbVote311 VISIBILITY — a natural data-ready signal in race mode; in the thin modes the button stands down (hidden), so wait on the board + contest state directly */

  /* (2) purpose line: HotM card yes, board tiles no */
  const hotmPurpose = await page.evaluate(() => { const el = document.querySelector("#homeLb230 .vote-purpose320") || document.querySelector(".vote-purpose320"); return el ? el.textContent.trim() : ""; });
  ok(hotmPurpose === PURPOSE, "(2) the HotM card carries the purpose line");
  const tileTexts = await page.evaluate(() => [...document.querySelectorAll(".tile-info")].map((e) => e.textContent));
  ok(tileTexts.some((t) => /14 all-time votes/.test(t)), "(3a) a board tile labels its count all-time");
  ok(!tileTexts.some((t) => t.includes("Most votes this month wins")), "(2) board tiles do NOT carry the purpose line");

  /* (5) byline hit area on a board tile (the Watch board view) */
  await page.evaluate(() => switchView("all"));
  await sleep(700);
  const bylineBox = await page.evaluate(() => { const b = [...document.querySelectorAll("#viewAll button.byline317")].find((el) => el.checkVisibility()); if (!b) return null; const r = b.getBoundingClientRect(); return { h: r.height }; });
  ok(bylineBox && bylineBox.h >= 40, `(5) board byline hit height ≥40px (got ${bylineBox && bylineBox.h})`);
  await page.evaluate(() => showHome());
  await sleep(500);

  /* (3b) + (12): →324 REPAIR — the homepage card's tabs and the
     header swap are retired; the month line always names the
     current month and the Hall of Fame rows render in their
     own block below the race. The name-once row asserts (the
     R320 item-12 substance) now read that block directly. */
  ok(await page.evaluate(() => !document.querySelector("#homeLbTabFame230") && !document.querySelector("#homeLbTabMonth230")), "(3b) →324: the homepage card carries no tabs (the header swap is retired with them)");
  ok(await page.evaluate(() => document.querySelector("#homeLbMonth311").textContent === "December"), "(3b) →324: the card's month line always names the current month");
  await page.evaluate(() => { try { homeLbFull240 = true; } catch (e) {} try { const e71 = { ...ALL_PLAYS.find((p) => p.id === 71), voteCount: 0, hasVoted: false }; CONTEST.entries = [CONTEST.entries[0], e71]; } catch (e) {} renderHomeLb230(); }); /* →326: a second entry drives the card to race mode, where the fame block lives */
  await sleep(400);
  const fameRows = await page.evaluate(() => { const out = {}; document.querySelectorAll(".hlb324-fame .fame-row[data-tile-id]").forEach((r) => { const h = r.querySelector("h4"); if (h) out[r.dataset.tileId] = h.textContent.replace(/\s+/g, " ").trim(); }); return out; });
  ok(fameRows["75"] === "Kameron · Walk-Off Sends Them to the Playoffs", `(12) fame row 75 shows the name once (got "${fameRows["75"]}")`);
  ok(fameRows["71"] === "Nicholas · Crushes a Double", `(12) fame row 71 shows the name once (got "${fameRows["71"]}")`);
  ok(fameRows["66"] === "christian · Goes Deep — Again", `(12) fame row 66 shows the name once (got "${fameRows["66"]}")`);
  const fameNameBox = await page.evaluate(() => { const b = document.querySelector(".hlb324-fame .fame-row .fame-name317"); if (!b) return null; const r = b.getBoundingClientRect(); return { h: r.height }; });
  ok(fameNameBox && fameNameBox.h >= 40, `(5) HotM card name hit height ≥40px (got ${fameNameBox && fameNameBox.h})`);
  await page.evaluate(() => { try { CONTEST.entries = [CONTEST.entries[0]]; renderHomeLb230(); } catch (e) {} }); /* →326: restore the native single entry — the driven clone must not leak into the detail enter-button state read below */

  /* (12) unit-level: the strip + the Athlete-line dedupe */
  const units = await page.evaluate(() => {
    const byId = (id) => ALL_PLAYS.find((p) => p.id === id);
    return {
      s75: stripNamePrefix320(byId(75)), s71: stripNamePrefix320(byId(71)), s66: stripNamePrefix320(byId(66)), s50: stripNamePrefix320(byId(50)),
      line78: athleteLine(byId(78)), stored75: byId(75).title,
    };
  });
  ok(units.s75 === "Walk-Off Sends Them to the Playoffs", "(12) strip: possessive Kameron's → dropped");
  ok(units.s71 === "Crushes a Double", "(12) strip: plain Nicholas → dropped");
  ok(units.s66 === "Goes Deep — Again", "(12) strip: case-insensitive christian/Christian → dropped");
  ok(units.s50 === "Gold and silver in both Kata and Kumite. These are the highlights", "(12) a title not starting with the name renders in full");
  ok(units.stored75 === "Kameron's Walk-Off Sends Them to the Playoffs", "(12) the stored title is untouched by the strip");
  ok(!units.line78.includes("Kameron A. · Kameron A") && (units.line78.match(/Kameron A\./g) || []).length === 1, "(12) the Athlete line names Kameron once (team echo dropped)");

  /* play detail: (2) purpose, (1b) explainer, (9) enter copy, (5) name target */
  await page.evaluate((id) => openPlayDetail(id), 71);
  await page.waitForSelector("#playDetailBody .watch-vote", { timeout: 15000 });
  const detail = await page.evaluate(() => {
    const body = document.querySelector("#playDetailBody");
    const purpose = body.querySelector(".watch-vote .vote-purpose320");
    const expl = body.querySelector(".mp-explain320");
    const enter = [...body.querySelectorAll("button")].map((b) => b.textContent.trim()).find((t) => t.includes("Enter"));
    const ath = body.querySelector(".watch-athlete");
    return { purpose: purpose ? purpose.textContent.trim() : "", expl: expl ? expl.textContent.trim() : "", enter: enter || "", athH: ath ? ath.getBoundingClientRect().height : 0 };
  });
  ok(detail.purpose === PURPOSE, "(2) the play detail carries the purpose line at the vote control");
  ok(detail.expl === EXPLAINER, "(1b) the play detail's Moment Pack door carries the explainer");
  ok(detail.enter === "🏆 Enter in Hype of the Month", `(9) the enter button names the contest (got "${detail.enter}")`);
  ok(detail.athH >= 40, `(5) detail athlete-name hit height ≥40px (got ${detail.athH})`);

  /* (7) studio price via the Frame door, then (1a) the Pack door landing */
  await page.evaluate(() => { const b = [...document.querySelectorAll("#playDetailBody button")].find((x) => x.textContent.includes("Create a Hype Frame")); if (b) b.click(); });
  await page.waitForSelector("#hfPriceLine320", { state: "attached", timeout: 15000 });
  await sleep(700);
  const priceAtEntry = await page.evaluate(() => { const el = document.querySelector("#hfPriceLine320"); return { hidden: el.hidden, text: el.textContent.trim(), vis: !!(el.offsetWidth || el.offsetHeight) }; });
  ok(!priceAtEntry.hidden && priceAtEntry.vis && priceAtEntry.text === "Hype Frame hoodie — $110 · Made to order", "(7) the hoodie price is visible at studio entry, before any Review step");
  await page.evaluate(() => showHome());
  await sleep(400);
  await page.evaluate((id) => openPlayDetail(id), 71);
  await page.waitForSelector("#playDetailBody .watch-vote", { timeout: 15000 });
  await page.evaluate(() => { const b = [...document.querySelectorAll("#playDetailBody button")].find((x) => x.textContent.includes("Moment Pack")); if (b) b.click(); });
  await sleep(2600);
  const landing = await page.evaluate(() => {
    const sec = document.querySelector("#hfMpBuild291");
    const r = sec ? sec.getBoundingClientRect() : null;
    const price = document.querySelector("#hfPriceLine320");
    return { top: r ? r.top : null, cardsOnly: typeof hfState !== "undefined" ? !!hfState.mpCardsOnly287 : null, priceHidden: price ? price.hidden : null };
  });
  ok(landing.top !== null && landing.top > -120 && landing.top < 240, `(1a) the Pack door lands at the Moment Pack section (section top ${landing.top})`);
  ok(landing.cardsOnly === true, "(1a) the Pack door still enters Cards mode (R316 routing intact)");
  ok(landing.priceHidden === true, "(7) the hoodie price line hides in Cards mode");
  await page.evaluate(() => { hfMpSetMode292("hoodie"); });
  await sleep(200);
  const priceBack = await page.evaluate(() => document.querySelector("#hfPriceLine320").hidden);
  ok(priceBack === false, "(7) the price line returns in Hoodie mode");
  await page.evaluate(() => showHome());
  await sleep(400);

  /* (11c) the studio front door seeds a real play */
  const seed = await page.evaluate(() => { openHfStudio281(); return typeof hfState !== "undefined" && hfState.play ? { id: hfState.play.id, sample: !!hfState.play.isSample } : null; });
  ok(seed && seed.id === 75 && !seed.sample, `(11) the studio front door seeds real play 75 (got ${JSON.stringify(seed)})`);
  await page.evaluate(() => showHome());
  await sleep(400);

  /* (8) the feed: labels + tab height */
  await page.evaluate(() => openFeed189([71, 75, 66], 71, null));
  await page.waitForSelector(".feed189-slide .feed189-raillabel", { timeout: 15000 });
  const feed = await page.evaluate(() => {
    const labels = [...document.querySelectorAll(".feed189-slide .feed189-raillabel")].map((e) => e.textContent.trim());
    const lab = document.querySelector(".feed189-slide .feed189-raillabel");
    const tab = document.querySelector(".feed189-tabs button");
    return { labels, fs: lab ? getComputedStyle(lab).fontSize : "", tabH: tab ? tab.getBoundingClientRect().height : 0 };
  });
  ok(feed.labels.includes("Share") && feed.labels.includes("Frame"), "(8) the feed rail carries Share + Frame labels");
  ok(feed.fs === "12px", `(8) the rail labels render at the strengthened 12px (got ${feed.fs})`);
  ok(feed.tabH >= 36, `(8) the Watch/Battles tab hit height ≥36px (got ${feed.tabH})`);
  await page.click(".feed189-close");
  await sleep(400);

  /* (10) the upload form */
  await page.evaluate(() => goSubmit());
  await page.click("#createContinue329"); /* →329: the guardian block lives on step 2 of Create a Post */
  await page.waitForSelector(".guardian-block", { timeout: 15000 });
  const upload = await page.evaluate(() => {
    const g = document.querySelector(".guardian-block");
    return { banner: !!document.querySelector(".upload-parent-banner"), youth: document.body.innerText.includes("A message to our youth athletes"), gate: g ? g.innerText : "" };
  });
  ok(!upload.banner && !upload.youth, "(10) no youth-note box on the upload form");
  ok(upload.gate.toLowerCase().includes("needed to win") && upload.gate.includes("just can't win"), "(10) the win-gate copy stands exactly as it was (the label renders uppercase by CSS)");

  /* (4) same-athlete daily: Battles view (unchanged) + the
     homepage teaser (→329 items 2+12: the homepage never
     duplicates the HotM card's top play and prefers two
     different athletes, so its card substitutes play 79 out
     and wears the practice line; the official pairing itself
     stands in the Battles view, where the same-athlete short
     labels live on) */
  const setDaily = await jpost("/api/owner/daily-battle", { playAId: 50, playBId: 79 }, { "x-owner-token": OWNER });
  ok(setDaily.status === 200 && setDaily.body.practice === false, "(4) the owner sets an official Charlotte-vs-Charlotte daily");
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelectorAll(".hb255-side").length === 2, null, { timeout: 20000 });
  const teaser = await page.evaluate(() => {
    const tag = document.querySelector(".hb255-fun263");
    const sides = [...document.querySelectorAll(".hb255-side")].map((s) => ({ id: Number(s.dataset.playId), label: (s.querySelector(".hb255-play320") || {}).textContent || "" }));
    return { tag: tag ? tag.textContent.trim() : "", sides, shortLabels: document.querySelectorAll(".hb255-play320").length };
  });
  ok(teaser.tag === "Practice matchup", `(4a) the homepage teaser is the substituted practice pairing, not the official Charlotte-vs-Charlotte (got "${teaser.tag}")`);
  ok(teaser.sides.length === 2 && teaser.sides[0].id === 50 && teaser.sides[1].id === 51 && teaser.shortLabels === 0, `(4b) homepage sides are 50 vs 51 — the featured play substituted out, two different athletes, no same-athlete short labels (got ${JSON.stringify(teaser.sides.map((s) => s.id))})`);
  await page.goto(BASE + "/?view=battles&daily=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelectorAll("#dailyMatchup .btl-mshort320").length === 2, null, { timeout: 20000 });
  const minis = await page.evaluate(() => [...document.querySelectorAll("#dailyMatchup .btl-mshort320")].map((e) => e.textContent.trim()));
  ok(minis[0] === "Gold and silver in both Kata…" && minis[1] === "Lightning-Fast Spinning Kick…" && minis[0] !== minis[1], "(4b) the Battles-view minis carry the same distinct short labels");
  await browser.close();

  /* ---------- boot 2: tie-break + idempotence ---------- */
  console.log("— boot 2: tie-break + idempotence —");
  await stop();
  {
    const d = new DatabaseSync(dbPath);
    const c50 = d.prepare("SELECT COUNT(*) c FROM votes WHERE highlight_id=50").get().c;
    const c79 = d.prepare("SELECT COUNT(*) c FROM votes WHERE highlight_id=79").get().c;
    const ins = d.prepare("INSERT INTO votes(highlight_id, voter_token) VALUES(79, ?)");
    for (let i = 0; i < c50 - c79; i++) ins.run(`tie320-${i}`);
    d.close();
    ok(c50 > c79, `tie setup: play 50 led ${c50}–${c79}, votes added to tie`);
  }
  await boot();
  ok(!serverLog.includes("[r320] removed"), "(11) the second boot is a no-op (no removal line)");
  const hl2 = await jget("/api/highlights");
  ok(((hl2.body && hl2.body.highlights) || []).length === 9, "(11) the board still serves 9 plays after the second boot");
  const profC2 = await jget(`/api/profile?athlete_id=${CHARLOTTE}`);
  ok(profC2.body && profC2.body.profile.pin_play_id === 79, `(6) on a vote tie the default pin breaks to the newest play, 79 (got ${profC2.body && profC2.body.profile.pin_play_id})`);
  await stop();
} catch (e) {
  fail++; console.log("  FAIL (exception)", e && e.message);
} finally {
  await stop();
  try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {}
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}

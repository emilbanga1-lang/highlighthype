/* Round 329 test — Emil's homepage round (2026-12-06):
   (1) the Highlights lead rule changes hands — Marco's
   play 77 leads, Juliana's 51 (the first non-baseball
   slot) follows, play 71 returns to its standing-order
   place — on the phone row AND the desktop Watch grid
   (homeMoreOrder329 over each surface's own pool);
   (2) the HOMEPAGE Today's Battle never duplicates the
   HotM card's top play: the daily is composed once on
   the server and shared with the Battles view, so the
   exclusion applies at the homepage's render composition
   (homeBattlePair329) — the homepage card substitutes
   the next eligible play, the Battles view keeps the
   real pairing; (3) the line under the HotM card is the
   Hall of Fame invitation ("🏆 Check Out the Hall of
   Fame →", homeFameLinkHtml329) landing on the
   Leaderboard view's Hall of Fame tab, replacing the
   R326 winner link; (4) the Crown Edition tile in the
   homepage Moment Pack block stands ~1.2× the pack
   cards on a gold glow panel with a gold frame; (5) the
   general posting CTA reads "+ Post a Moment" / "Post a
   Moment" (R327's "Post a Video" renamed); (6) the
   site's TikTok links point at the real account,
   @highlighthype_offi (verified live 2026-12-06) —
   @HighlightHype_Official does not exist on TikTok;
   Instagram's handle IS @HighlightHype_Official and
   is untouched, including the footer's shared visible
   handle span.
   Feedback round (Emil, 2026-12-06, outside design
   feedback — items 7–14, superseding where noted):
   (7) the CTA is "+ Post" (supersedes (5)); the Athlete
   Life doors read "Post"; (8) the homepage row order
   FLIPS to Highlights → Athlete Life → Hype of the
   Month (supersedes the R327 order); (9) the Moment
   Pack explainer is replaced verbatim on every surface
   that carries it; (10) the profile kind tab reads
   "All Posts"; (11) the homepage battle teaser's link
   reads "Pick the better play"; (12) the homepage
   battle composition prefers two DIFFERENT athletes
   (extends (2)); (13) the prompt card carries the
   static hint "Share a photo or short video." on its
   card surfaces; (14) Create a Post — the upload flow's
   first step is rebuilt: title "Create a Post", the
   question "What are you sharing?", two kind cards with
   descriptions, the prompt block under the cards for
   Athlete Life, explicit Upload Photo / Upload Video
   buttons (photo disabled under Highlight), and a
   Continue button onto the unchanged details step.
   Fixture PINNED to the 2026-12-02 nightly (December
   holds play 79 alone → featured mode native; the
   fixture's auto-picked daily is Charlotte vs Charlotte,
   plays 50/79 — so the top play 79 IS in the daily and
   the exclusion is native: the homepage must show
   {50, 51}, the Battles view keeps {50, 79}); boot B
   uses the 2026-12-03 nightly, where the Dec 2 crowning
   stands (the fame link's render condition). Rig mirrors
   test-r326's env. Run from the hosting tree root:
   node test-r329.js
   →333 REPAIRS (2026-12-06, annotate-only): Round 333
   supersedes item (3) — the line under the card is the
   WINNER line again ("🏆 November Winner · Watch
   Kameron’s Walk-Off →", homeWinnerLineHtml333),
   rendering in EVERY mode (the pair included) and
   opening the winning play in the feed; the fame
   link/door are removed — and item (11): the teaser
   reads "Watch & Pick a Winner". The featured waits
   follow the R333 classes (.hlb333-feat / .hd333-feat).
   This suite's asserts follow. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY_A = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-02");
const NIGHTLY_B = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-03");
const OWNER = "r329-owner-token";
const WINNER_LINE333 = "🏆 November Winner · Watch Kameron’s Walk-Off →"; /* →333: the line under the card is the winner line again (was FAME_LINK, the Hall of Fame invitation, in R329) */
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
  const tmpBase = process.env.HH_TMPBASE || os.tmpdir();
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r329-"));
  fs.cpSync(nightly, tmpRoot, { recursive: true });
  const state = { tmpRoot, log: "", child: null, base: `http://127.0.0.1:${port}` };
  state.child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r329-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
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

  /* ---------- (0) statics ---------- */
  console.log("— (0) statics —");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  ok(index.includes("styles.css?v=337") && index.includes("app.js?v=337"), "pins are v330");
  ok(appJs.includes("function homeMoreOrder329") && !appJs.includes("function homeMoreOrder324"), "(1) the lead rule is homeMoreOrder329 (the R324 function is replaced, not forked)");
  ok(appJs.includes("homeMoreOrder329(pool324).slice(0, 3)") && appJs.includes("homeMoreOrder329(seq).slice(0, 4)"), "(1) both surfaces apply the rule — the phone row over its pool, the desktop grid over its candidate sequence");
  ok(appJs.includes("function homeBattlePair329") && appJs.includes("function homeBattleSub329") && appJs.includes("function homeSubPick329"), "(2) app.js carries the homepage battle composition + its local pick");
  ok(appJs.includes("function homeWinnerLineHtml333") && appJs.includes("homeWinnerOpen333") && !appJs.includes("function homeFameLinkHtml329") && !appJs.includes("function homeFameDoor329") && !appJs.includes("function homeWinner326") && !appJs.includes("function homeWinnerLinkHtml326"), "(3) →333: the winner line + its door are in; the R329 fame link/door and the R326 dynamic winner builder are both removed (historical comments may still name them — no function survives)");
  ok(css.includes(".hmp326-crown{flex:1.26}") && css.includes("radial-gradient") && css.includes(".hmp326-fan{display:flex;gap:8px;align-items:flex-end}"), "(4) styles carry the Crown scale, the glow panel and the baseline-aligned row");
  ok(!index.includes("Post a Video") && !index.includes("Post a Moment") && index.includes('id="postPlayBtn">+ Post</button>') && index.includes('id="menuPost222">+ Post</button>'), "(7) the header family reads + Post; neither 'Post a Video' nor 'Post a Moment' survives in the markup (item 7 supersedes item 5)");
  ok(!appJs.includes("Post a Video") && !appJs.includes("Post a Moment"), "(7) no retired CTA wording survives in app.js either (the prompt-card fallback is 'Post'; prompt-specific labels are data, untouched)");
  /* →337 REPAIR: step 1 was rebuilt (Share your moment /
     What do you want to post? / the verbatim card copy /
     Add a photo + Add a video) — the statics follow it. */
  ok(index.includes('id="post">Share your moment</h3>') && index.includes("What do you want to post?") && index.includes('class="kind-card329" data-kind-pick327="plays"') && index.includes("Show a play you’re proud of. A game-winner, a skill you finally nailed, or your first hit.") && index.includes("Show your world. Your team, your gear, your game-day rituals, or what you love on a day off.") && index.includes('id="uploadPhotoBtn329"') && index.includes('id="uploadVideoBtn329"') && index.includes('id="createContinue329"'), "(14) Create a Post statics: the title, the question, both kind cards with their descriptions, the two upload buttons and Continue");
  ok(appJs.includes("function showCreateStep329") || appJs.includes("showCreateStep329 = "), "(14) app.js carries the step toggle");
  ok(index.indexOf('id="homeMore230"') < index.indexOf('id="homeLife327"') && index.indexOf('id="homeLife327"') < index.indexOf('id="homeLb230"') && index.indexOf('hd302-watch') < index.indexOf('id="hd327Life"'), "(8) the flipped row order is in the markup on both widths — Highlights, Athlete Life, then the HotM card");
  const EXPLAINER329 = "Your Play. As a Card. Four designs in a sealed pack. The one-of-one Crown Edition is available separately — only one will ever be made for your play.";
  ok((index.split(EXPLAINER329).length - 1) === 2 && (appJs.split(EXPLAINER329).length - 1) === 2 && !index.includes("Four designs in a sealed pack — plus the one-of-one Crown Edition.") && !appJs.includes("Your Play. As a Card. Four designs in a sealed pack — plus"), "(9) the new Moment Pack explainer rides both homepage blocks + both studio explainer spots; the R320 line is gone (the hero slide's shorter subline is a different string and stands)");
  ok(index.includes(">All Posts</button>") && !index.includes(">All Videos</button>"), "(10) the profile kind tab reads All Posts");
  ok(appJs.includes("Watch & Pick a Winner") && !appJs.includes("Pick the better play") && !appJs.includes('"Tap to play"'), "(11) →333: the battle teaser link reads 'Watch & Pick a Winner'; 'Pick the better play' and 'Tap to play' are gone");
  ok(appJs.includes("function homeBattleDiffSub329"), "(12) app.js carries the different-athlete substitution");
  ok(appJs.includes("Share a photo or short video.") && css.includes(".life-prompt-hint329"), "(13) the prompt card's static media hint + its style are in");
  ok(index.includes("https://www.tiktok.com/@highlighthype_offi") && !index.includes("tiktok.com/@HighlightHype_Official") && !appJs.includes("tiktok.com/@HighlightHype_Official"), "(6) the served files carry the real TikTok URL and no trace of the dead handle's URL");
  const staticPages329 = ["about.html", "terms.html", "privacy.html", "demo.html", "demo-rockets.html", "battles.html", "gamechanger.html"];
  const staticsOk329 = staticPages329.every((f) => { const s = fs.readFileSync(path.join(ROOT, "public", f), "utf8"); return s.includes("https://www.tiktok.com/@highlighthype_offi") && !s.includes("tiktok.com/@HighlightHype_Official"); });
  ok(staticsOk329, "(6) every static page's JSON-LD sameAs carries the real TikTok URL too (about/terms/privacy/demo/demo-rockets/battles/gamechanger)");
  ok(index.includes('href="https://www.instagram.com/HighlightHype_Official"') && index.includes(">@HighlightHype_Official</span>"), "(6) Instagram's href and the shared visible footer handle are untouched");

  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

  /* ================= Boot A — pinned 2026-12-02 fixture ================= */
  const A = boot(NIGHTLY_A, 9329);
  try {
    ok(await waitUp(A), "boot A (2026-12-02 fixture) comes up");
    /* the served bytes carry no retired CTA either */
    const servedApp = await get(A.base, "/app.js?v=337");
    const servedHome = await get(A.base, "/");
    ok(!servedApp.body.includes("Post a Video") && !servedHome.body.includes("Post a Video"), "(5) the SERVED page + script carry no 'Post a Video' anywhere");
    const dailyApi = JSON.parse((await get(A.base, "/api/daily-battle")).body);
    ok(dailyApi.available && dailyApi.a.id === 50 && dailyApi.b.id === 79, `(2) fixture state: the server's daily is Charlotte vs Charlotte — plays 50/79 (got ${dailyApi.a && dailyApi.a.id}/${dailyApi.b && dailyApi.b.id})`);

    const ctxP = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctxP.newPage();
    page.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
    await page.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && typeof d100 !== "undefined" && d100.daily && d100.daily.available, null, { timeout: 30000 });
    await page.waitForFunction(() => { const t = document.querySelector("#homeMoreGrid230 .hm230-tile .hm230-media"); return t && /homeOpenPlay232\(77\)/.test(t.getAttribute("onclick") || ""); }, null, { timeout: 30000 });
    await sleep(1000);

    /* ---------- (1) the phone Highlights row ---------- */
    console.log("— (1) phone Highlights row —");
    const row = await page.evaluate(() => {
      const tiles = [...document.querySelectorAll("#homeMoreGrid230 .hm230-tile")].map((t) => { const m = /homeOpenPlay232\((\d+)\)/.exec(t.querySelector(".hm230-media").getAttribute("onclick") || ""); return m ? Number(m[1]) : null; });
      /* rebuild the pool exactly as renderHomeMore230 does */
      const entries = CONTEST.entries || []; const feat = entries.length ? entries[0] : null;
      const daily = d100.daily;
      const excluded = []; if (feat) excluded.push(feat);
      if (daily && daily.available) { if (daily.a) excluded.push(daily.a); if (daily.b) excluded.push(daily.b); }
      let heroFeat = null; try { heroFeat = hd302Featured(); } catch (e) {}
      const pool = ALL_PLAYS.filter((h) => !(heroFeat && Number(h.id) === Number(heroFeat.id)) && !excluded.some((x) => homeSameAthlete230(x, h)));
      const full = homeMoreOrder329(pool).map((h) => h.id);
      return { tiles, full, poolIds: pool.map((h) => h.id) };
    });
    ok(JSON.stringify(row.tiles) === JSON.stringify([77, 51, 75]), `(1) the phone row is [77, 51, 75] — Marco, Juliana, then the standing order (got ${JSON.stringify(row.tiles)})`);
    ok(row.full.indexOf(71) === row.poolIds.indexOf(71) + 1 || row.full.indexOf(71) === 3, `(1) play 71 sits in its standing-order position in the full order (full ${JSON.stringify(row.full)}, pool ${JSON.stringify(row.poolIds)})`);
    ok(row.full[0] === 77 && row.full[1] === 51, "(1) the full ordered pool leads 77, then the first non-baseball play (51)");

    /* ---------- (2) the homepage battle exclusion ---------- */
    console.log("— (2) homepage battle vs the featured play —");
    const battle = await page.evaluate(() => {
      const sides = [...document.querySelectorAll("#homeBattleBody230 .hb255-side")].map((s) => Number(s.dataset.playId));
      return { sides, daily: { a: d100.daily.a.id, b: d100.daily.b.id }, top: CONTEST.entries[0] ? CONTEST.entries[0].id : null, teaserTag: (document.querySelector("#homeBattleBody230 .hb255-fun263") || {}).textContent || "" };
    });
    ok(battle.top === 79 && battle.daily.a === 50 && battle.daily.b === 79, `(2) state: the HotM top play is 79 and the shared daily still pairs it (daily ${battle.daily.a}/${battle.daily.b})`);
    ok(JSON.stringify(battle.sides) === JSON.stringify([50, 51]), `(2) the HOMEPAGE teaser shows [50, 51] — the kept side and the next eligible play; 79 is substituted out (got ${JSON.stringify(battle.sides)})`);
    ok(!battle.sides.includes(79), "(2) neither homepage side is the featured play");
    /* open the card and pick the substitute — the pick is local */
    await page.locator("#homeBattleBody230 .hb255-teaser").click();
    await sleep(500);
    const full = await page.evaluate(() => ({
      practiceLine: !!document.querySelector("#homeBattleBody230 .hb230-practice"),
      cards: [...document.querySelectorAll("#homeBattleBody230 .hb230-card")].map((c) => { const m = /homeOpenPlay232\((\d+)\)/.exec(c.querySelector(".hb230-media").getAttribute("onclick") || ""); return m ? Number(m[1]) : null; }),
    }));
    ok(JSON.stringify(full.cards) === JSON.stringify([50, 51]) && full.practiceLine === true, `(2) the opened homepage card pairs 50 vs 51 under the practice line — a substituted pairing is not dressed as the official matchup (got ${JSON.stringify(full.cards)})`);
    await page.locator("#homePickB230").click();
    await sleep(600);
    const picked = await page.evaluate(() => ({ subPick: typeof homeSub329 !== "undefined" ? homeSub329.pick : "missing", dailyPick: d100.daily.yourPick }));
    ok(picked.subPick === 51 && picked.dailyPick === null, `(2) picking the substitute records a LOCAL pick (homeSub329.pick=${picked.subPick}) — the official daily pick stays untouched (${picked.dailyPick})`);
    /* the Battles view keeps the real pairing, 79 included */
    await page.evaluate(() => { switchView("battles"); });
    await sleep(1200);
    const bview = await page.evaluate(() => {
      const card = document.querySelector("#dailyCard");
      return { daily: { a: d100.daily.a.id, b: d100.daily.b.id }, dom79: card ? /poster-79/.test(card.innerHTML) : false };
    });
    ok(bview.daily.a === 50 && bview.daily.b === 79 && bview.dom79 === true, `(2) the Battles view's daily card still shows play 79 (its pairing is the server's, unchanged; poster-79 in the card: ${bview.dom79})`);
    await page.evaluate(() => { switchView("all"); });

    /* ---------- (3) winner line: omitted without a champion ---------- */
    console.log("— (3) winner line, no-champion state —");
    const noChamp = await page.evaluate(() => ({ hidden: document.querySelector("#homeLbWinner326").hidden, text: document.querySelector("#homeLbWinner326").textContent.trim(), feat: !!document.querySelector("#homeLbRows230 .hlb333-feat") }));
    ok(noChamp.feat === true && noChamp.hidden === true && noChamp.text === "", "(3) featured mode with NO crowned champion: the winner line omits entirely (→333: the line is the winner line)");

    /* ---------- (4) Crown tile geometry @390 ---------- */
    console.log("— (4) Crown tile —");
    await page.evaluate(() => { document.querySelector("#homeMp326").scrollIntoView(); });
    await sleep(600);
    const crown = await page.evaluate(() => {
      const sec = document.querySelector("#homeMp326");
      const figs = [...sec.querySelectorAll(".hmp326-fig")];
      const btns = figs.map((f) => f.querySelector(".hmp326-figbtn"));
      const R = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: r.height, width: r.width }; };
      const pack = R(btns[0]), cr = R(btns[4]);
      const cs = getComputedStyle(btns[4]);
      const btn = sec.querySelector(".hmp326-btn").getBoundingClientRect();
      const figR = figs.map((f) => { const r = f.getBoundingClientRect(); return { bottom: r.bottom }; });
      return {
        ratio: cr.height / pack.height, widthRatio: cr.width / pack.width,
        bg: cs.backgroundImage, borderW: parseFloat(cs.borderTopWidth), borderColor: cs.borderTopColor,
        figBottoms: figR.map((f) => Math.round(f.bottom)), btnTop: btn.top, crownFigBottom: figR[4].bottom,
        scrollW: document.scrollingElement.scrollWidth,
      };
    });
    ok(crown.ratio >= 1.12 && crown.ratio <= 1.32, `(4) the Crown tile stands ~1.2× a pack card's height (ratio ${crown.ratio.toFixed(3)})`);
    ok(crown.widthRatio >= 1.15 && crown.widthRatio <= 1.35, `(4) its width grows proportionally (ratio ${crown.widthRatio.toFixed(3)})`);
    ok(/radial-gradient/.test(crown.bg) && crown.borderW >= 1 && /240,\s*180,\s*0/.test(crown.borderColor), `(4) the Crown tile carries the gold glow panel + a defined gold frame (border ${crown.borderW}px ${crown.borderColor})`);
    ok(Math.max(...crown.figBottoms) - Math.min(...crown.figBottoms) <= 2, `(4) the row stays baseline-aligned — all five figures share a bottom line (${JSON.stringify(crown.figBottoms)})`);
    ok(crown.btnTop >= crown.crownFigBottom - 1, "(4) the Crown does not collide with the Get the Moment Pack button below");
    ok(crown.scrollW <= 391, `(4) no new horizontal overflow at 390px (scrollWidth ${crown.scrollW})`);

    /* ---------- (7) CTA labels ---------- */
    console.log("— (7) Post —");
    const cta = await page.evaluate(() => ({
      header: document.querySelector("#postPlayBtn").textContent.trim(),
      menu: document.querySelector("#menuPost222").textContent.trim(),
      floatLabel: document.querySelector("#floatSubmit .float-submit-label").textContent.trim(),
      browseDoor: document.querySelector("#life .life-post-door327 button").textContent.trim(),
      bodyHasOld: document.body.innerHTML.includes("Post a Video") || document.body.innerHTML.includes("Post a Moment"),
    }));
    ok(cta.header === "+ Post" && cta.menu === "+ Post" && cta.floatLabel === "Post", `(7) the header family reads + Post (header "${cta.header}", menu "${cta.menu}", float "${cta.floatLabel}")`);
    ok(cta.browseDoor === "Post" && cta.bodyHasOld === false, `(7) the Athlete Life browse door reads "Post" and no rendered surface carries a retired label`);

    /* ---------- (6) TikTok link ---------- */
    console.log("— (6) TikTok link —");
    const tt = await page.evaluate(() => {
      const a = document.querySelector('a[href*="tiktok.com"]');
      const ig = document.querySelector('a[href*="instagram.com"]');
      let sameAs = [];
      document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => { try { const j = JSON.parse(s.textContent); (j["@graph"] || []).forEach((g) => { if (Array.isArray(g.sameAs)) sameAs = sameAs.concat(g.sameAs); }); } catch (e) {} });
      return { href: a ? a.getAttribute("href") : null, label: a ? a.getAttribute("aria-label") : null, igHref: ig ? ig.getAttribute("href") : null, sameAs };
    });
    ok(tt.href === "https://www.tiktok.com/@highlighthype_offi", `(6) the rendered footer TikTok link points at the real account (got ${tt.href})`);
    ok(tt.label === "HighlightHype on TikTok — @highlighthype_offi", `(6) the TikTok link's own label names the real handle (got "${tt.label}")`);
    ok(tt.sameAs.includes("https://www.tiktok.com/@highlighthype_offi") && tt.igHref === "https://www.instagram.com/HighlightHype_Official", "(6) the JSON-LD sameAs carries the real TikTok URL; the Instagram link is untouched");

    /* ---------- (8) row order + (9) explainer, rendered ---------- */
    console.log("— (8)(9) order + explainer —");
    const ord = await page.evaluate(() => {
      const after = (a, b) => (document.getElementById(a).compareDocumentPosition(document.getElementById(b)) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
      return { flip: after("homeMore230", "homeLife327") && after("homeLife327", "homeLb230"), mp: (document.querySelector("#homeMp326 .hmp326-line") || {}).textContent || "" };
    });
    ok(ord.flip === true, "(8) rendered phone order: Highlights above Athlete Life above the HotM card");
    ok(ord.mp === EXPLAINER329, "(9) the phone Moment Pack block carries the new explainer verbatim");

    /* ---------- (11) teaser link + (12) different athletes ---------- */
    console.log("— (11)(12) battle link + composition —");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && typeof d100 !== "undefined" && d100.daily && d100.daily.available && !!document.querySelector("#homeBattleBody230 .hb255-teaser"), null, { timeout: 30000 });
    await sleep(600);
    const ctaTxt = await page.evaluate(() => (document.querySelector("#homeBattleBody230 .hb255-cta") || {}).textContent || "");
    ok(ctaTxt.includes("Watch & Pick a Winner"), `(11) →333: the homepage teaser link reads "Watch & Pick a Winner" (got "${ctaTxt.trim()}")`);
    const drive = await page.evaluate(() => {
      const byId = (id) => ALL_PLAYS.find((p) => p.id === id);
      const saved = d100.daily;
      if (typeof homeBattle255 !== "undefined") homeBattle255.open = false;
      d100.daily = { available: true, practice: false, yourPick: null, split: null, a: byId(75), b: byId(78) };
      renderHomeBattle230();
      const sides = [...document.querySelectorAll("#homeBattleBody230 .hb255-side")].map((s) => Number(s.dataset.playId));
      const labels = [...document.querySelectorAll("#homeBattleBody230 .hb255-side")].map((s) => homeAthleteLabel230(byId(Number(s.dataset.playId))));
      const tag = (document.querySelector("#homeBattleBody230 .hb255-fun263") || {}).textContent || "";
      d100.daily = saved;
      renderHomeBattle230();
      return { sides, labels, tag };
    });
    ok(JSON.stringify(drive.sides) === JSON.stringify([75, 66]) && drive.labels[0] !== drive.labels[1], `(12) a same-athlete daily (Kameron 75 vs Kameron 78) is re-paired on the homepage to two different athletes [75, 66] (got ${JSON.stringify(drive.sides)} — ${drive.labels.join(" vs ")})`);
    ok(drive.tag.includes("Practice"), "(12) the re-paired card wears the practice line, like every substituted pairing");

    /* ---------- (13) prompt-card hint ---------- */
    console.log("— (13) media hint —");
    const hints = await page.evaluate(() => ({
      rail: lifePromptCardHtml327("life-prompt-rail327").includes("Share a photo or short video."),
      grid: lifePromptCardHtml327("life-prompt-grid327").includes("Share a photo or short video."),
      desk: lifePromptCardHtml327("life-prompt-desk327").includes("Share a photo or short video."),
      detail: lifePromptCardHtml327("life-prompt-detail327").includes("Share a photo or short video."),
    }));
    ok(hints.rail && hints.grid && hints.desk && !hints.detail, `(13) the hint rides the card surfaces (rail ${hints.rail}, grid ${hints.grid}, desk ${hints.desk}) and NOT the detail variant (${hints.detail})`);

    /* ---------- (14) Create a Post ---------- */
    console.log("— (14) Create a Post —");
    const dbq329 = (sql) => { /* the server may hold a write lock briefly after an upload lands — retry through it */
      for (let i = 0; i < 15; i++) {
        try { const d = new DatabaseSync(path.join(A.tmpRoot, "highlighthype.db"), { readOnly: true, timeout: 5000 }); const row = d.prepare(sql).get(); d.close(); return row; }
        catch (e) { if (!/locked/i.test(String(e && e.message)) || i === 14) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000); }
      }
    };
    await page.evaluate(() => { goSubmit(); });
    await page.waitForFunction(() => document.body.classList.contains("upload-open"), null, { timeout: 15000 });
    await sleep(400);
    const s1 = await page.evaluate(() => ({
      title: document.querySelector("#post").textContent.trim(),
      q: document.querySelector("#catPickLabel317").textContent.trim(),
      cards: [...document.querySelectorAll(".kind-card329")].map((b) => ({ kind: b.dataset.kindPick327, name: (b.querySelector(".kind-card-name329") || {}).textContent || "", desc: (b.querySelector(".kind-card-desc329") || {}).textContent || "", pressed: b.getAttribute("aria-pressed") })),
      /* →337: the photo button is HIDDEN under Highlight (not
         disabled) and its note is retired with the element. */
      photoHidden: document.querySelector("#uploadPhotoBtn329").hidden,
      promptHidden: document.querySelector("#lifePromptBlock327").hidden,
      step2Shown: document.querySelector("#uploadForm").classList.contains("step2-329"),
      nameDisplay: getComputedStyle(document.querySelector('input[name="playerName"]').closest("label")).display,
    }));
    ok(s1.title === "Share your moment" && s1.q === "What do you want to post?", `(14) the flow opens on "Share your moment" / "What do you want to post?" (got "${s1.title}" / "${s1.q}")`);
    ok(s1.cards.length === 2 && s1.cards[0].kind === "plays" && s1.cards[0].name === "Highlight" && s1.cards[0].desc === "Show a play you’re proud of. A game-winner, a skill you finally nailed, or your first hit." && s1.cards[0].pressed === "true" && s1.cards[1].kind === "life" && s1.cards[1].name === "Athlete Life" && s1.cards[1].desc === "Show your world. Your team, your gear, your game-day rituals, or what you love on a day off.", `(14) the kind cards render with the exact labels + descriptions, Highlight pre-picked (got ${JSON.stringify(s1.cards)})`);
    ok(s1.photoHidden === true && s1.promptHidden === true && s1.step2Shown === false && s1.nameDisplay === "none", "(14) under Highlight: the photo button is hidden (→337 — was disabled + note), the prompt line is hidden, and the details step is put away");
    await page.click('button[data-kind-pick327="life"]');
    await sleep(400);
    const s2 = await page.evaluate(() => ({
      pressed: [...document.querySelectorAll(".kind-card329")].map((b) => b.getAttribute("aria-pressed")),
      promptHidden: document.querySelector("#lifePromptBlock327").hidden,
      /* →337: the prompt block is one line now — "Need an
         idea? {title}" in #lifePromptText337's parent line. */
      promptLine: document.querySelector("#lifePromptBlock327").textContent.trim(),
      seeded: (typeof LIFE327 !== "undefined" && LIFE327.prompt) ? LIFE327.prompt.title : "",
      photoHidden: document.querySelector("#uploadPhotoBtn329").hidden,
      cat: document.querySelector('#uploadForm [name="category"]').value,
    }));
    ok(s2.pressed.join() === "false,true" && s2.promptHidden === false && s2.promptLine === `Need an idea? ${s2.seeded}` && s2.seeded.length > 0, `(14) Athlete Life selected: the demoted prompt line appears with the live seeded prompt ("${s2.promptLine}")`);
    ok(s2.photoHidden === false && s2.cat === "life", "(14) under Athlete Life both upload buttons show and the kind posts as life");
    /* photo + Athlete Life through the real form */
    const posterBytes = fs.readFileSync(path.join(A.tmpRoot, "uploads", "poster-51.jpg"));
    await page.setInputFiles("#fileInput", { name: "snack.jpg", mimeType: "image/jpeg", buffer: posterBytes });
    await page.waitForFunction(() => (document.querySelector("#dzFile") || {}).textContent.includes("Your clip is in"), null, { timeout: 15000 });
    await page.click("#createContinue329");
    await sleep(300);
    const s3 = await page.evaluate(() => ({ step2: document.querySelector("#uploadForm").classList.contains("step2-329"), nameDisplay: getComputedStyle(document.querySelector('input[name="playerName"]').closest("label")).display }));
    ok(s3.step2 === true && s3.nameDisplay !== "none", "(14) Continue proceeds to the details step");
    await page.fill('input[name="playerName"]', "Testkid");
    /* →337: a life photo gets the SHORT form — there is no
       sport field to fill (the server defaults it); the
       category/media asserts below carry the flow. */
    await page.fill('input[name="notifyEmail"]', "parent@example.com");
    await page.check('input[name="guardianConsent"]');
    await page.click('#uploadForm button[type="submit"]');
    await page.waitForFunction(() => { const u = document.querySelector("#uploadSuccess"); return u && !u.hidden; }, null, { timeout: 45000 });
    const rowImg = dbq329("SELECT category, media_kind, mime FROM highlights ORDER BY id DESC LIMIT 1");
    ok(rowImg && rowImg.category === "life" && rowImg.media_kind === "file" && String(rowImg.mime || "").startsWith("image/"), `(14) the photo + Athlete Life submission lands as an image life post (db: ${JSON.stringify(rowImg)} — media_type derives from media_kind+mime, the server's mediaType327 rule)`);
    /* HEIC refusal still fires */
    await page.click("#uploadSuccessAnother");
    await sleep(500);
    await page.setInputFiles("#fileInput", { name: "photo.heic", mimeType: "image/heic", buffer: Buffer.from("not-a-real-heic") });
    await sleep(600);
    const heicMsg = await page.evaluate(() => (document.querySelector("#dzFile") || {}).textContent || "");
    ok(heicMsg.includes("HEIC photos can't be posted yet"), `(14) the HEIC refusal still fires in the rebuilt step (got "${heicMsg}")`);
    /* video + Highlight still lands as a play (a NEW athlete
       name — reusing "Testkid" would trip the standing
       duplicate-name prompt, which pauses the submit for a
       same/different-athlete pick by design) */
    await page.evaluate(() => { closeUploadOverlay(); });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12", null, { timeout: 30000 });
    const mp4Path = path.join(process.env.HH_TMPBASE || "/tmp", "r329-clip.mp4");
    execFileSync(path.join(ROOT, "node_modules", "ffmpeg-static", "ffmpeg"), ["-y", "-v", "error", "-f", "lavfi", "-i", "color=c=red:s=320x240:d=1:r=10", "-pix_fmt", "yuv420p", mp4Path]);
    await page.evaluate(() => { goSubmit(); });
    await page.waitForFunction(() => document.body.classList.contains("upload-open"), null, { timeout: 15000 });
    await sleep(300);
    await page.setInputFiles("#fileInput", mp4Path);
    await page.waitForFunction(() => (document.querySelector("#dzFile") || {}).textContent.includes("Your clip is in"), null, { timeout: 15000 });
    const catPlays = await page.evaluate(() => document.querySelector('#uploadForm [name="category"]').value);
    await page.click("#createContinue329");
    await sleep(300);
    await page.fill('input[name="playerName"]', "Videokid");
    await page.selectOption('select[name="sport"]', "baseball");
    await page.fill('input[name="notifyEmail"]', "parent@example.com");
    await page.check('input[name="guardianConsent"]');
    await page.click('#uploadForm button[type="submit"]');
    await page.waitForFunction(() => { const u = document.querySelector("#uploadSuccess"); return u && !u.hidden; }, null, { timeout: 150000 });
    const rowVid = dbq329("SELECT category, media_kind, mime FROM highlights ORDER BY id DESC LIMIT 1");
    ok(catPlays === "plays" && rowVid && rowVid.category === "plays" && String(rowVid.mime || "").startsWith("video/"), `(14) the video + Highlight submission lands as a play (db: ${JSON.stringify(rowVid)})`);
    await page.evaluate(() => { closeUploadOverlay(); });
    await ctxP.close();

    /* ---------- desktop boot A ---------- */
    const ctxD = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const dp = await ctxD.newPage();
    dp.on("pageerror", (e) => console.log("  [pageerror:desk]", String(e).slice(0, 200)));
    await dp.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await dp.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && typeof d100 !== "undefined" && d100.daily && d100.daily.available && !!document.querySelector("#hd302WatchGrid .hd302-tile"), null, { timeout: 30000 });
    await sleep(1000);
    console.log("— desktop —");
    const desk = await dp.evaluate(() => {
      const gridIds = [...document.querySelectorAll("#hd302WatchGrid .hd302-tile")].map((t) => { const m = /homeOpenPlay232\((\d+)\)/.exec(t.querySelector(".hd302-tile-media").getAttribute("onclick") || ""); return m ? Number(m[1]) : null; });
      const battleHtml = hd302BattleHtml();
      const posters = [...battleHtml.matchAll(/poster-(\d+)\.jpg/g)].map((m) => Number(m[1]));
      const sec = document.querySelector("#hd302Mp326");
      const btns = [...sec.querySelectorAll(".hmp326-figbtn")];
      const h = (el) => el.getBoundingClientRect().height;
      return { gridIds, posters, crownRatio: h(btns[4]) / h(btns[0]), winHidden: document.querySelector("#hd302Winner326").hidden, header: document.querySelector("#postPlayBtn").textContent.trim(), deskFlip: (document.querySelector(".hd302-watch").compareDocumentPosition(document.querySelector("#hd327Life")) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0, mpLine: (document.querySelector("#hd302Mp326 .hmp326-line") || {}).textContent || "" };
    });
    ok(desk.deskFlip === true && desk.mpLine === EXPLAINER329, "(8)(9) desktop: the Watch Highlights grid stands above the Athlete Life band, and the desk Moment Pack block carries the new explainer");
    ok(JSON.stringify(desk.gridIds) === JSON.stringify([77, 51, 75, 71]), `(1) the desktop Watch grid is [77, 51, 75, 71] — Marco, Juliana, then the standing order with 71 in place (got ${JSON.stringify(desk.gridIds)})`);
    ok(JSON.stringify(desk.posters) === JSON.stringify([50, 51]), `(2) the desktop homepage battle card shows posters 50/51 — the featured play is substituted out there too (got ${JSON.stringify(desk.posters)})`);
    ok(desk.crownRatio >= 1.12 && desk.crownRatio <= 1.32, `(4) desktop: the Crown tile stands ~1.2× in the desk block too (ratio ${desk.crownRatio.toFixed(3)})`);
    ok(desk.winHidden === true && desk.header === "+ Post", "(3)(7) desktop: no champion → the winner line omits; the header reads + Post");
    await ctxD.close();
  } finally { await stop(A); }

  /* ================= Boot B — 2026-12-03 nightly (the crowning stands) ================= */
  if (fs.existsSync(path.join(NIGHTLY_B, "highlighthype.db"))) {
    const B = boot(NIGHTLY_B, 9330);
    try {
      ok(await waitUp(B), "boot B (2026-12-03 fixture) comes up");
      const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const bp = await ctxB.newPage();
      bp.on("pageerror", (e) => console.log("  [pageerror:bootB]", String(e).slice(0, 200)));
      await bp.goto(B.base + "/", { waitUntil: "domcontentloaded" });
      await bp.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && !!document.querySelector("#homeLbRows230 .hlb333-feat"), null, { timeout: 30000 });
      await bp.waitForFunction(() => { const t = document.querySelector("#homeMoreGrid230 .hm230-tile .hm230-media"); return t && /homeOpenPlay232\(77\)/.test(t.getAttribute("onclick") || ""); }, null, { timeout: 30000 });
      await sleep(1000);
      console.log("— boot B: champion standing —");
      const bb = await bp.evaluate(() => {
        const tiles = [...document.querySelectorAll("#homeMoreGrid230 .hm230-tile")].map((t) => { const m = /homeOpenPlay232\((\d+)\)/.exec(t.querySelector(".hm230-media").getAttribute("onclick") || ""); return m ? Number(m[1]) : null; });
        const w = document.querySelector("#homeLbWinner326");
        return { tiles, champ: typeof hd302Champion === "function" ? (hd302Champion() || {}).id : null, winHidden: w.hidden, winText: w.textContent.replace(/\s+/g, " ").trim() };
      });
      ok(bb.champ === 75, `boot B state: play 75 stands as champion (got ${bb.champ})`);
      ok(JSON.stringify(bb.tiles) === JSON.stringify([77, 51, 71]), `(1) boot B row is [77, 51, 71] — Marco, Juliana, then Nicholas in standing order (got ${JSON.stringify(bb.tiles)})`);
      ok(bb.winHidden === false && bb.winText === WINNER_LINE333, `(3) FEATURED + champion: the line under the card is the winner line ("${bb.winText}"; →333)`);
      /* empty mode keeps the link; race mode hides it */
      const modes = await bp.evaluate(() => {
        const out = {};
        const saved = CONTEST.entries;
        const w = document.querySelector("#homeLbWinner326");
        CONTEST.entries = [];
        renderHomeLb230();
        out.empty = { hidden: w.hidden, text: w.textContent.replace(/\s+/g, " ").trim() };
        const e71 = { ...ALL_PLAYS.find((p) => p.id === 71), voteCount: 0, hasVoted: false };
        CONTEST.entries = [saved[0], e71];
        renderHomeLb230();
        out.race = { hidden: w.hidden };
        CONTEST.entries = saved;
        renderHomeLb230();
        out.restored = { hidden: w.hidden, text: w.textContent.replace(/\s+/g, " ").trim() };
        return out;
      });
      ok(modes.empty.hidden === false && modes.empty.text === WINNER_LINE333, "(3) EMPTY + champion: the winner line still renders under the empty card");
      ok(modes.race.hidden === false, "(3) PAIR (2): →333 the winner line renders in EVERY mode — the card no longer carries a Hall of Fame block");
      ok(modes.restored.hidden === false && modes.restored.text === WINNER_LINE333, "(3) the drives restore the featured state with the winner line");
      /* →333: the tap opens the winning play in the feed
         (R329's fame-tab landing retired with the fame door) */
      await bp.locator("#homeLbWinner326 .winner-link326").click();
      await sleep(1200);
      const landedFeed = await bp.evaluate(() => (typeof feed189 !== "undefined" && feed189 && feed189.open) === true);
      ok(landedFeed === true, "(3) →333: the tap opens the winning play (the feed)");
      await ctxB.close();
      /* desktop boot B: the desk link + grid lead */
      const ctxBD = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const bpd = await ctxBD.newPage();
      await bpd.goto(B.base + "/", { waitUntil: "domcontentloaded" });
      await bpd.waitForFunction(() => typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && !!document.querySelector("#hd302Lb .hd333-feat"), null, { timeout: 30000 });
      await sleep(800);
      const bd = await bpd.evaluate(() => {
        const w = document.querySelector("#hd302Winner326");
        const gridIds = [...document.querySelectorAll("#hd302WatchGrid .hd302-tile")].map((t) => { const m = /homeOpenPlay232\((\d+)\)/.exec(t.querySelector(".hd302-tile-media").getAttribute("onclick") || ""); return m ? Number(m[1]) : null; });
        const expect = hd302WatchPlays(hd302Featured()).map((h) => h.id);
        return { hidden: w.hidden, text: w.textContent.replace(/\s+/g, " ").trim(), gridIds, expect };
      });
      ok(bd.hidden === false && bd.text === WINNER_LINE333, `(3) desktop FEATURED + champion: the desk line is the same winner line ("${bd.text}"; →333)`);
      ok(bd.gridIds[0] === 77 && JSON.stringify(bd.gridIds) === JSON.stringify(bd.expect), `(1) desktop boot B: the grid leads with Marco and matches the rule over its live sequence (got ${JSON.stringify(bd.gridIds)})`);
      await ctxBD.close();
    } finally { await stop(B); }
  } else {
    console.log("  (boot B skipped — the 2026-12-03 nightly is not in the retention window)");
  }

  await browser.close();
} catch (e) {
  fail++;
  console.log("ERROR:", e && e.message ? e.message : e);
}
console.log(`\nRound 329: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

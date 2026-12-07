/* Round 338 test — the UX-audit flow fixes (Emil, 2026-12-06):
   D1 My Plays email+tag together renders the guardian manager
      (scoped to the tagged athlete), never the public-profile
      redirect; tag-only still opens the public profile;
   D2 the studio Review gate's message element EXISTS in the
      shipped markup and becomes visible when the print is
      unavailable (and for the avatar-busy gate);
   D3 browser Back/Forward + hash changes across athlete
      hashes (and play hashes) re-render the named athlete /
      play — URL and display agree;
   F1 the feed's Battles tab lands ON the battles content;
   F3 the athlete name lookup offers matches on the first
      name alone (Kameron → Kameron A.), first+initial
      narrowing unchanged;
   F4 a fresh /#life load activates the Athlete Life view;
   F5 feed Frame/Profile doors are two-way — Back returns to
      the feed at the same slide, labels follow the origin;
   C1 the daily-battle selection prefers two DIFFERENT
      athletes; a stored pick-free self-pair is superseded on
      the next read; a locked self-pair stands and its sides
      are labeled by play title (Battles view + feed VS).
   Fixture PINNED to the 2026-12-02 nightly (the test-r299
   rule). Fixture athletes: Charlotte (89cb1508bbabd5f5,
   HH-5869, plays 50 + 79, guardian Tracyd504@aol.com);
   Kameron A. (bf76409cc549a0b2, HH-4454, name_norm
   "kameron a"); Nicholas B. (6c1188de1afb0274, HH-9842,
   play 71, guardian dyanna.n.rossini@gmail.com — her ONLY
   play, which makes the D1 scoping asserts exact).
   Rig mirrors test-r337's env. Run from the tree root:
   node tests/test-r338.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9338;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r338-owner-token";
const CHAR_KEY = "89cb1508bbabd5f5", CHAR_TAG = "HH-5869", CHAR_EMAIL = "Tracyd504@aol.com";
const KAM_KEY = "bf76409cc549a0b2", KAM_TAG = "HH-4454";
const NICH_KEY = "6c1188de1afb0274", NICH_TAG = "HH-9842", DYANNA = "dyanna.n.rossini@gmail.com";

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
const get = (p) => req("GET", p);
const postJson = (p, obj, token) => req("POST", p, JSON.stringify(obj), { "content-type": "application/json", ...(token ? { "x-owner-token": token } : {}) });
function bootServer(dataDir, tmpRoot) {
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, OWNER_TOKEN: OWNER,
    SMTP_USER: "r338@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    ANTHROPIC_API_KEY: "", OPENAI_API_KEY: "", ELEVENLABS_API_KEY: "", RUNWAYML_API_SECRET: "", RUNWAY_API_KEY: "", PEXELS_API_KEY: "",
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; srv.stdout.on("data", (d) => { log += d; }); srv.stderr.on("data", (d) => { log += d; });
  console.log(`    (server pid ${srv.pid})`);
  return { srv, log: () => log };
}
async function killServer(srv) {
  if (!srv || srv.exitCode !== null) return;
  const pid = srv.pid;
  try { srv.kill("SIGKILL"); } catch {}
  await new Promise((r) => { srv.once("exit", r); setTimeout(r, 5000); });
  console.log(`    (server pid ${pid} killed)`);
}
async function waitUp(log) {
  for (let i = 0; i < 90; i++) { try { const r = await get("/api/highlights"); if (r.status === 200) return true; } catch {} await sleep(500); }
  throw new Error("server did not come up. Log tail:\n" + log().slice(-2500));
}

async function main() {
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics —");
  ok(index.includes('src="app.js?v=338"') && index.includes('href="styles.css?v=338"'), "A: index.html pins app.js + styles at v338");
  ok(index.includes('id="hfPhotoMsg215"') && index.includes('class="hf-photo-msg215" id="hfPhotoMsg215" role="alert" hidden'), "D2: the gate's message element EXISTS in the shipped studio markup (in the pane foot, above the Review button)");
  ok(appJs.includes("function routeAthleteHash338()") && appJs.includes("routeAthleteHash338();\n    handledPlayHash = \"\"; highlightSharedPlay();"), "D3: the athlete hash route exists and is called from the popstate no-snapshot branch alongside the play route");
  ok(appJs.includes('if (/^#athlete-.+$/.test(location.hash)) routeAthleteHash338();'), "D3: the hashchange handler routes athlete hashes");
  ok(appJs.includes("function homeBattlesLanding338()") && appJs.includes('else if (view === "battles") homeBattlesLanding338();'), "F1: feedGo189's battles branch lands via the new helper");
  ok(appJs.includes('if (location.hash === "#life") { bootHashTarget = true; showHome(); showPanel("life"); window.scrollTo(0, 0); }'), "F4: #life resolves at boot on the early primitives (boot runs mid-script, before openLife327 exists)");
  ok(appJs.includes('if (location.hash === "#life") { if (typeof window.openLife327 === "function") window.openLife327(); }'), "F4: #life resolves on hashchange via openLife327");
  ok(appJs.includes('if (location.hash === "#life" && typeof window.openLife327 === "function") window.openLife327();'), "F4: #life also routes from the popstate no-snapshot branch (a bare hash assignment fires popstate first and the suppress flag swallows its hashchange)");
  ok(appJs.includes("function stashFeedReturn338()") && appJs.includes("function restoreFeedReturn338()") && appJs.includes('hfState.origin330 = { kind: "feed" }') && appJs.includes('o330.kind === "feed"'), "F5: the feed stash/restore + the studio origin stamp + the hfBack246 feed branch");
  ok(appJs.includes("wireAthleteFeedBack338") && appJs.includes("feedProfileDoor338"), "F5: the profile-side feed return (door flag + Back interceptor) is wired");
  ok(serverJs.includes("const diffAth338 = (pairs) => pairs.filter(") && serverJs.includes("notRecent(diffAth338(sameSport))[0]"), "C1: the daily ladder prefers different athletes at every rung");
  ok(serverJs.includes("supersede338") && serverJs.includes("Round 338 (C1): a stored SAME-ATHLETE pair is superseded"), "C1: the pick-free self-pair supersede stands in ensureTodayDaily");
  ok(serverJs.includes('name_norm LIKE ? ESCAPE') && serverJs.includes("Round 338 (F3)"), "F3: the check endpoint's first-name prefix fallback");
  ok(appJs.includes("same338 && typeof shortPlayLabel320 === \"function\" ? esc(shortPlayLabel320(p))"), "C1: the feed VS header labels a same-athlete pair by short play label");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r338-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const { srv, log } = bootServer(tmpRoot, tmpRoot);
  let browser = null;
  try {
    await waitUp(log);
    const db = new DatabaseSync(path.join(tmpRoot, "highlighthype.db"), { readOnly: true });

    /* ---------- (B) F3: first-name lookup (API) ---------- */
    console.log("— (B) F3 picker lookup —");
    const chkKam = await get(`/api/athletes/check?name=${encodeURIComponent("Kameron")}`);
    const kamMatch = chkKam.json && chkKam.json.matches && chkKam.json.matches.find((m) => m.athleteKey === KAM_KEY);
    ok(!!kamMatch && kamMatch.displayName === "Kameron A." && !!kamMatch.sport, `F3: first name alone offers the athlete — "Kameron" → Kameron A. (${KAM_TAG}, sport ${kamMatch ? kamMatch.sport : "—"})`);
    const chkKamA = await get(`/api/athletes/check?name=${encodeURIComponent("Kameron A")}`);
    ok(!!(chkKamA.json && chkKamA.json.matches && chkKamA.json.matches.some((m) => m.athleteKey === KAM_KEY)), "F3: first+initial still narrows to Kameron A.");
    const chkKamB = await get(`/api/athletes/check?name=${encodeURIComponent("Kameron B")}`);
    ok(!!chkKamB.json && Array.isArray(chkKamB.json.matches) && chkKamB.json.matches.length === 0, "F3: a wrong initial still finds nobody (no false offers)");
    const chkNich = await get(`/api/athletes/check?name=${encodeURIComponent("Nicholas")}`);
    ok(!!(chkNich.json && chkNich.json.matches && chkNich.json.matches.length >= 2 && chkNich.json.matches.some((m) => m.athleteKey === NICH_KEY)), `F3: "Nicholas" offers the Nicholas B. athletes too (${chkNich.json ? (chkNich.json.matches || []).length : 0} matches, incl. ${NICH_TAG})`);
    const chkChar = await get(`/api/athletes/check?name=${encodeURIComponent("Charlotte")}`);
    ok(!!(chkChar.json && chkChar.json.matches && chkChar.json.matches.some((m) => m.athleteKey === CHAR_KEY)), "F3: the exact single-name athlete still matches exactly (Charlotte)");

    /* ---------- (C) C1: daily selection + supersede + lock (API) ---------- */
    console.log("— (C) C1 daily battle —");
    const d1 = await get(`/api/daily-battle?voterToken=${encodeURIComponent("r338-api")}`);
    ok(!!(d1.json && d1.json.available && d1.json.a && d1.json.b), "C1: today's daily battle is available");
    ok(d1.json.a.athlete_id !== d1.json.b.athlete_id, `C1: the fresh selection pairs two DIFFERENT athletes (${d1.json.a.athlete_label || d1.json.a.player_name} vs ${d1.json.b.athlete_label || d1.json.b.player_name})`);
    const today = d1.json.date;
    const setSelf = await postJson("/api/owner/daily-battle", { date: today, playAId: 50, playBId: 79 }, OWNER);
    ok(setSelf.status === 200 && setSelf.json && setSelf.json.a.id === 50 && setSelf.json.b.id === 79, "C1 setup: the owner setter stores the Charlotte self-pair (50 vs 79)");
    const d2 = await get(`/api/daily-battle?voterToken=${encodeURIComponent("r338-api")}`);
    ok(!!(d2.json && d2.json.available) && !(d2.json.a.id === 50 && d2.json.b.id === 79) && d2.json.a.athlete_id !== d2.json.b.athlete_id,
      `C1: the pick-free self-pair is SUPERSEDED on the next read — today now pairs ${d2.json.a.id} vs ${d2.json.b.id} (different athletes)`);
    const setSelf2 = await postJson("/api/owner/daily-battle", { date: today, playAId: 50, playBId: 79 }, OWNER);
    ok(setSelf2.status === 200, "C1 setup: the self-pair is stored again");
    /* The lock state — a self-pair that ALREADY has picks — is
       the deploy-day production state, and post-fix it cannot
       be manufactured through the API: ensureTodayDaily
       supersedes a pick-free self-pair inside the pick call
       itself, before the pick is checked. Seed the
       pre-existing pick directly, exactly as production
       carries it. */
    const dbw = new DatabaseSync(path.join(tmpRoot, "highlighthype.db"));
    const rowToday = dbw.prepare("SELECT id FROM daily_battles WHERE date=?").get(today);
    if (rowToday) dbw.prepare("INSERT INTO daily_battle_picks(daily_id, voter_token, pick_id) VALUES(?,?,?)").run(rowToday.id, "r338-api", 50);
    dbw.close();
    ok(!!rowToday, "C1 setup: a pre-existing pick is seeded on the self-pair (the deploy-day state)");
    const d3 = await get(`/api/daily-battle?voterToken=${encodeURIComponent("r338-api")}`);
    ok(!!(d3.json && d3.json.a.id === 50 && d3.json.b.id === 79 && d3.json.yourPick === 50), "C1: a self-pair WITH a pick stands — a crowd result is never rewritten");

    /* ---------- (D) browser ---------- */
    console.log("— (D) browser: D1, D2, D3, F1, F4, F5, C1 labels —");
    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log("    (pageerror)", String(e).slice(0, 200)));
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof openAthlete === "function" && typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.length >= 9, null, { timeout: 30000 });
    const ev = (fn, arg) => page.evaluate(fn, arg);

    /* ----- D1: My Plays email+tag ----- */
    console.log("— D1 —");
    await ev(() => showPanel("mine"));
    await page.fill("#mineEmail", DYANNA);
    await page.fill("#mineTag", NICH_TAG);
    await ev(() => document.querySelector("#mineFind").requestSubmit());
    await page.waitForSelector(`#mineFindResults .profile-mgr317[data-mgr317="${NICH_KEY}"]`, { timeout: 20000 });
    const d1State = await ev((k) => ({
      mgrControls: !!document.querySelector(`#mineFindResults .profile-mgr317[data-mgr317="${k}"] [data-mgr-pin317]`),
      playRow: (document.querySelector("#mineFindResults") || {}).textContent.includes("Double"),
      athleteActive: document.querySelector("#athlete")?.classList.contains("active"),
      mineActive: document.querySelector("#mine")?.classList.contains("active"),
      hash: location.hash,
    }), NICH_KEY);
    ok(d1State.mgrControls && d1State.playRow, "D1: email+tag renders the guardian manager WITH its controls and Nicholas's play row");
    ok(d1State.mineActive && !d1State.athleteActive && !d1State.hash.startsWith("#athlete-"), "D1: the lookup STAYS on My Plays — no public-profile redirect");
    await page.fill("#mineTag", CHAR_TAG);
    await ev(() => document.querySelector("#mineFind").requestSubmit());
    await page.waitForFunction(() => (document.querySelector("#mineFindResults") || {}).textContent.includes("No plays under the tag"), null, { timeout: 20000 });
    const d1Note = await ev((k) => ({
      note: (document.querySelector("#mineFindResults") || {}).textContent.includes("No plays under the tag HH-5869"),
      mgrStill: !!document.querySelector(`#mineFindResults .profile-mgr317[data-mgr317="${k}"]`),
      athleteActive: document.querySelector("#athlete")?.classList.contains("active"),
    }), NICH_KEY);
    ok(d1Note.note && d1Note.mgrStill && !d1Note.athleteActive, "D1: email + a tag the contact does NOT manage still renders the full manager, with the plain note — never a redirect");
    await page.fill("#mineEmail", "");
    await page.fill("#mineTag", CHAR_TAG);
    await ev(() => document.querySelector("#mineFind").requestSubmit());
    await page.waitForFunction(() => document.querySelector("#athlete")?.classList.contains("active") && (document.querySelector("#athleteName")?.textContent || "").includes("Charlotte"), null, { timeout: 20000 });
    ok(true, "D1: tag-only lookup keeps its standing behavior — Charlotte's public profile opens");

    /* ----- D2: the studio Review gate ----- */
    console.log("— D2 —");
    await ev(() => showPanel("plays"));
    await ev(() => window.openHypeFrame(75));
    await page.waitForFunction(() => document.body.classList.contains("hf-studio-open205"), null, { timeout: 20000 });
    await page.waitForFunction(() => typeof hfState !== "undefined" && hfState.frozen === true, null, { timeout: 25000 }).catch(() => {});
    await ev(() => { hfState.frozen = false; hfState.printDataUrl = ""; hfState.avatarBusy206 = false; });
    await page.click("#hfReviewBtn215");
    await sleep(500);
    const d2Gate = await ev(() => { const m = document.querySelector("#hfPhotoMsg215"); return { exists: !!m, hidden: m ? m.hidden : null, visible: m ? (getComputedStyle(m).display !== "none" && m.getBoundingClientRect().height > 0) : false, text: m ? m.textContent : "", screen: hfState.screen215 }; });
    ok(d2Gate.exists && d2Gate.hidden === false && d2Gate.visible && d2Gate.text.includes("Pick the frame"), `D2: with the print unavailable, Review shows the gate's explanation in the live element ("${d2Gate.text.slice(0, 60)}…")`);
    ok(d2Gate.screen === "product", "D2: Review is held on the build screen while the gate message shows (no silent dead tap)");
    await ev(() => { hfState.frozen = true; hfState.printDataUrl = "data:image/png;base64,x"; hfState.avatarBusy206 = true; });
    await page.click("#hfReviewBtn215");
    await sleep(500);
    const d2Avatar = await ev(() => { const m = document.querySelector("#hfPhotoMsg215"); return { hidden: m ? m.hidden : null, text: m ? m.textContent : "", screen: hfState.screen215 }; });
    ok(d2Avatar.hidden === false && d2Avatar.text.includes("still being made") && d2Avatar.screen === "product", "D2: the avatar-busy gate shows its explanation in the same element");
    await ev(() => { hfState.avatarBusy206 = false; if (typeof hfBack246 === "function") hfBack246(); });
    await sleep(600);

    /* ----- D3: Back/Forward + hash routing ----- */
    console.log("— D3 —");
    await ev((k) => openAthlete(k), CHAR_KEY);
    await page.waitForFunction(() => (document.querySelector("#athleteName")?.textContent || "").includes("Charlotte"), null, { timeout: 20000 });
    await ev((k) => openAthlete(k), KAM_KEY);
    await page.waitForFunction(() => (document.querySelector("#athleteName")?.textContent || "").includes("Kameron"), null, { timeout: 20000 });
    await page.goBack();
    await page.waitForFunction(() => (document.querySelector("#athleteName")?.textContent || "").includes("Charlotte"), null, { timeout: 20000 });
    const d3Back = await ev(() => ({ name: document.querySelector("#athleteName")?.textContent || "", hash: location.hash }));
    ok(d3Back.name.includes("Charlotte") && d3Back.hash === `#athlete-${CHAR_KEY}`, "D3: profile A → profile B → browser Back shows A again, URL and display agreeing");
    await page.goForward();
    await page.waitForFunction(() => (document.querySelector("#athleteName")?.textContent || "").includes("Kameron"), null, { timeout: 20000 });
    ok(true, "D3: Forward returns to B");
    /* the hash-goto defect: a bare hash change (no snapshot
       traversal) named a different athlete and the old one
       stayed on screen */
    await ev((k) => { location.hash = `#athlete-${k}`; }, CHAR_KEY);
    await page.waitForFunction(() => (document.querySelector("#athleteName")?.textContent || "").includes("Charlotte"), null, { timeout: 20000 });
    const d3Hash = await ev(() => ({ name: document.querySelector("#athleteName")?.textContent || "", hash: location.hash, share: (document.querySelector("[data-share-athlete]") || {}).dataset?.shareAthlete || "" }));
    ok(d3Hash.name.includes("Charlotte") && d3Hash.hash === `#athlete-${CHAR_KEY}`, "D3: a bare #athlete- hash change re-renders the named athlete (no stale profile under the new URL)");
    /* a snapshot-less entry wearing an athlete hash: Back onto
       it must route by the hash alone */
    await ev((k) => { history.pushState(null, "", `#athlete-${k}`); }, KAM_KEY);
    await ev((k) => { history.pushState(null, "", `#athlete-${k}`); }, CHAR_KEY);
    await page.goBack();
    await page.waitForFunction(() => (document.querySelector("#athleteName")?.textContent || "").includes("Kameron"), null, { timeout: 20000 });
    const d3Pop = await ev(() => ({ name: document.querySelector("#athleteName")?.textContent || "", hash: location.hash }));
    ok(d3Pop.name.includes("Kameron") && d3Pop.hash === `#athlete-${KAM_KEY}`, "D3: Back onto a snapshot-less #athlete- entry re-renders the named athlete");
    await page.goBack();
    await sleep(800);
    /* play hashes ride the same discipline */
    await ev(() => { showPanel("plays"); });
    await ev(() => window.openPlayDetail(79));
    await page.waitForFunction(() => typeof detailPlayId !== "undefined" && detailPlayId === 79, null, { timeout: 20000 });
    await ev(() => { location.hash = "#play-75"; });
    await page.waitForFunction(() => typeof detailPlayId !== "undefined" && detailPlayId === 75, null, { timeout: 20000 });
    await ev(() => { location.hash = "#play-79"; });
    await page.waitForFunction(() => typeof detailPlayId !== "undefined" && detailPlayId === 79, null, { timeout: 20000 });
    ok(true, "D3: #play- hash changes re-render the named play in the detail (75 → 79)");
    await ev(() => { if (typeof window.closePlayDetail === "function") window.closePlayDetail(); });

    /* ----- F1: the feed's Battles tab landing ----- */
    console.log("— F1 —");
    await ev(() => { showPanel("plays"); window.scrollTo(0, 0); });
    await sleep(300);
    await ev(() => window.openFeed189([79], 79, null));
    await page.waitForFunction(() => typeof feed189 !== "undefined" && feed189.open === true, null, { timeout: 20000 });
    await ev(() => window.feedGo189("battles"));
    await sleep(1500);
    const f1 = await ev(() => {
      const plays = document.querySelector("#plays").getBoundingClientRect();
      const vb = document.querySelector("#viewBattles").getBoundingClientRect();
      return { feedOpen: typeof feed189 !== "undefined" ? !!feed189.open : null, battlesHidden: document.querySelector("#viewBattles").hidden, playsTop: Math.round(plays.top), vbTop: Math.round(vb.top), y: Math.round(window.scrollY) };
    });
    ok(f1.feedOpen === false && f1.battlesHidden === false, "F1: the feed closes and the Battles view is the active board view");
    ok(f1.playsTop > -40 && f1.playsTop < 200 && f1.vbTop < 844, `F1: the landing is ON the battles content — #plays top ${f1.playsTop}px, battles top ${f1.vbTop}px, scrollY ${f1.y} (the pre-fix landing left the viewer at the hero, ~1,900px up)`);

    /* ----- F4: #life deep link ----- */
    console.log("— F4 —");
    const page2 = await ctx.newPage();
    await page2.goto(BASE + "/#life", { waitUntil: "domcontentloaded" });
    await page2.waitForFunction(() => document.querySelector("#life")?.classList.contains("active"), null, { timeout: 30000 });
    const f4 = await page2.evaluate(() => ({ active: document.querySelector("#life")?.classList.contains("active"), title: (document.querySelector(".life-page-title327") || {}).textContent || "", grid: !!document.querySelector("#lifeGrid327") }));
    ok(f4.active && f4.title.includes("Athlete Life") && f4.grid, "F4: a fresh /#life load activates the Athlete Life browse view");
    await page2.close();
    await ev(() => { showPanel("plays"); });
    await ev(() => { location.hash = "#life"; });
    await page.waitForFunction(() => document.querySelector("#life")?.classList.contains("active"), null, { timeout: 20000 });
    ok(true, "F4: a same-page #life hash change opens the Life view too");
    await ev(() => showPanel("plays"));

    /* ----- F5: feed doors are two-way ----- */
    console.log("— F5 —");
    await ev(() => window.openFeed189([71, 75, 79], 71, null));
    await page.waitForFunction(() => typeof feed189 !== "undefined" && feed189.open === true && feed189.ids.length >= 3, null, { timeout: 20000 });
    const idx75 = await ev(() => feed189.ids.indexOf(75));
    await ev((i) => feedActivate189(i), idx75);
    await sleep(400);
    await page.click('[data-feed-slide="75"] .feed189-frame246');
    await page.waitForFunction(() => document.body.classList.contains("hf-studio-open205"), null, { timeout: 20000 });
    const f5Label = await ev(() => document.querySelector("#hfBackBtn246")?.textContent || "");
    ok(f5Label.includes("Back to the feed"), `F5: the studio's Back follows the feed origin ("${f5Label.trim()}")`);
    await page.click("#hfBackBtn246");
    await page.waitForFunction(() => typeof feed189 !== "undefined" && feed189.open === true, null, { timeout: 20000 });
    const f5Frame = await ev(() => ({ open: feed189.open, at: feed189.ids[feed189.index], studio: document.body.classList.contains("hf-studio-open205") }));
    ok(f5Frame.at === 75 && f5Frame.studio === false, "F5: Frame → Back returns to the feed at the same slide (play 75)");
    const idx79 = await ev(() => feed189.ids.indexOf(79));
    await ev((i) => feedActivate189(i), idx79);
    await sleep(400);
    await page.click('[data-feed-slide="79"] .feed189-profile337');
    await page.waitForFunction(() => document.querySelector("#athlete")?.classList.contains("active") && (document.querySelector("#athleteName")?.textContent || "").includes("Charlotte"), null, { timeout: 20000 });
    const f5ProfLabel = await ev(() => document.querySelector("#athlete [data-panel-btn]")?.textContent || "");
    ok(f5ProfLabel.includes("Back to the feed"), `F5: the profile's Back follows the feed origin ("${f5ProfLabel.trim()}")`);
    await page.click("#athlete [data-panel-btn]");
    await page.waitForFunction(() => typeof feed189 !== "undefined" && feed189.open === true, null, { timeout: 20000 });
    const f5Prof = await ev(() => ({ at: feed189.ids[feed189.index], athleteActive: document.querySelector("#athlete")?.classList.contains("active") }));
    ok(f5Prof.at === 79 && !f5Prof.athleteActive, "F5: Profile → Back returns to the feed at the same slide (play 79)");
    await ev(() => window.closeFeed189());
    await ev((k) => openAthlete(k), CHAR_KEY);
    await page.waitForFunction(() => (document.querySelector("#athleteName")?.textContent || "").includes("Charlotte"), null, { timeout: 20000 });
    const f5Reset = await ev(() => document.querySelector("#athlete [data-panel-btn]")?.textContent || "");
    ok(f5Reset.includes("Back to the board"), "F5: a non-feed profile open restores the board label (no stale feed return)");

    /* ----- C1 labels: the locked self-pair in the Battles view + feed VS ----- */
    console.log("— C1 labels —");
    await ev(() => { showPanel("plays"); switchView("battles"); });
    await page.waitForSelector("#dailyMatchup .btl-mshort320", { timeout: 30000 });
    const c1Labels = await ev(() => [...document.querySelectorAll("#dailyMatchup .btl-mshort320")].map((el) => el.textContent.trim()));
    ok(c1Labels.length === 2 && c1Labels[0] !== c1Labels[1], `C1: the locked self-pair's Battles-view sides are labeled by play title ("${c1Labels[0]}" / "${c1Labels[1]}")`);
    const c1Vs = await ev(() => {
      feed189.battle = { a: 50, b: 79 };
      const html = feedVsHtml189(findPlay(50));
      feed189.battle = null;
      const sides = [...html.matchAll(/feed189-vs-side[^>]*><b>(.*?)<\/b>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").trim());
      return sides;
    });
    ok(c1Vs.length === 2 && c1Vs[0] !== "Charlotte" && c1Vs[1] !== "Charlotte" && c1Vs[0] !== c1Vs[1], `C1: the feed VS header leads a same-athlete pair with the play labels, not the name twice ("${c1Vs[0]}" / "${c1Vs[1]}")`);

    await db.close();
  } finally {
    if (browser) { try { await browser.close(); } catch {} }
    await killServer(srv);
    try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {}
  }
  console.log(`\nR338: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });

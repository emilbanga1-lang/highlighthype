/* Round 317 — Athlete Profiles Phase 1 (2026-12-04).
   Spec: athlete-profiles-phase1-spec-2026-12-04.md. Profiles
   derived from existing plays; upload categories (Plays default /
   Skills & Firsts / Game Day, the last two profile-only); server-
   side contest + Battles + vote integrity for non-Plays posts;
   guardian management in My Plays (pin / avatar frame / category
   move / hide); the profile screen per the Phase 1 mock (sport-
   only header, guardian line, Hype Frame door, pinned moment,
   category chips, NO Follow button).
   Fixture PINNED to the 2026-12-02 nightly (the AGENTS.md rule —
   never the newest). DATA_DIR is a COPY of that nightly incl.
   uploads; the pipeline-off env pattern is the battery's own. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9017, BASE = `http://localhost:${PORT}`, OWNER = "r317-owner-token";
let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; } else { fail++; console.log("  FAIL:", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (p, headers = {}) => { const r = await fetch(BASE + p, { headers }); return { status: r.status, body: await r.text() }; };
const jget = async (p, headers = {}) => { const r = await get(p, headers); try { return { status: r.status, body: JSON.parse(r.body) }; } catch { return { status: r.status, body: {} }; } };
const jpost = async (p, obj, headers = {}) => { const r = await fetch(BASE + p, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(obj || {}) }); const t = await r.text(); try { return { status: r.status, body: JSON.parse(t) }; } catch { return { status: r.status, body: {} }; } };

const NICHOLAS = "6c1188de1afb0274"; // play 71 "Double", guardian dyanna.n.rossini@gmail.com
const MAYA = "ffee1305af0e4fb0";     // sample play 31
const DYANNA = "dyanna.n.rossini@gmail.com";
const GUARD = "guard317@example.com";

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r317-"));
fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
const dbPath = path.join(tmpRoot, "highlighthype.db");
const dbq = (sql, ...args) => new DatabaseSync(dbPath, { readOnly: true }).prepare(sql).get(...args);
const dbqa = (sql, ...args) => new DatabaseSync(dbPath, { readOnly: true }).prepare(sql).all(...args);

const child = spawn(process.execPath, ["server.js"], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r317-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
child.stdout.on("data", (d) => { serverLog += d; });
child.stderr.on("data", (d) => { serverLog += d; });

try {
  for (let i = 0; i < 90; i++) { try { const h = await get("/api/health"); if (h.status === 200) break; } catch {} await sleep(500); }

  /* ---------- statics ---------- */
  console.log("— statics —");
  const server = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  for (const s of ["athlete_profiles", "validCategory317", "categoryOf317", '"/api/profile"', "/api/profile/update", "guardianOwnsAthlete317", "ADD COLUMN category"])
    ok(server.includes(s), `server carries ${s}`);
  for (const s of ["setProfileChip317", "setPlayCategory317", "profileManagerHtml317", "loadProfileManagers317", "saveProfile317", "setKindPick327", "profile-actions317"])
    ok(appJs.includes(s) || index.includes(s), `client carries ${s}`);
  ok(index.includes('data-kind-pick327="plays"') && index.includes('name="category" value="plays"'), "upload form carries the kind pick (→327: data-kind-pick327), Highlight pre-picked");
  ok(index.includes("styles.css?v=337") && index.includes("app.js?v=337"), "pins are v318");
  ok(css.includes(".pchip317") && css.includes(".profile-mgr317"), "styles carry the 317 profile classes");
  const athleteSection = index.slice(index.indexOf('id="athlete"'), index.indexOf('id="athlete"') + 6000);
  ok(!/>Follow</.test(athleteSection), "NO Follow button in the athlete panel (Phase 2 is out of scope)");
  ok(!/>Follow</.test(appJs.slice(appJs.indexOf("openAthlete"), appJs.indexOf("openAthlete") + 6000)), "NO Follow control in the profile renderer");
  /* (G) the desktop hero button copy (Emil, folded into R317):
     the old generic label is gone from app.js entirely, and the
     derived label (the hm311 rule) ships in its place. */
  ok(!appJs.includes("Play featured highlight"), "(G) the string \"Play featured highlight\" appears nowhere in app.js");
  ok(appJs.includes("heroBtnLabel317") && appJs.includes("’s Walk-Off") && appJs.includes("’s Highlight"), "(G) app.js carries the derived hero label (walk-off / highlight forms)");
  /* (I) the card redesign statics: titles in Archivo plain on
     the card surfaces; the big heading keeps Anton. */
  ok(css.includes('.hd302-tile-title{font-family:"Archivo"') && css.includes('.tile-title{font-family:"Archivo"') && css.includes('.card h3{font-family:"Archivo"') && css.includes('.hm230-body h4{font-family:"Archivo"'), "(I) card titles (Watch grid, board tiles, full cards, More Plays rail) are Archivo");
  ok(css.includes('.hd302-lb-title{font-family:"Anton"'), "(I) the Hype of the Month heading keeps Anton");
  ok(appJs.includes("bylineHtml317") && server.includes("athlete_avatar_url"), "(I) the byline (portrait + name) ships in the client, fed by the payload's athlete_avatar_url");

  /* ---------- (B) category defaults on pre-existing rows ---------- */
  console.log("— (B) category defaults —");
  const badRows = dbq("SELECT COUNT(*) c FROM highlights WHERE category IS NULL OR category<>'plays'");
  ok(badRows.c === 0, `every pre-existing row carries category 'plays' after the migration (non-plays rows: ${badRows.c})`);
  const board0 = await jget("/api/highlights?division=all");
  ok((board0.body.highlights || []).every((h) => h.category === "plays"), "the board payload reports category 'plays' for every fixture play");
  ok((board0.body.highlights || []).some((h) => h.id === 71), "the board lists Nicholas's Double (71)");

  /* ---------- (A) the profile, derived ---------- */
  console.log("— (A) Nicholas's profile —");
  const prof = await jget(`/api/profile?athlete_id=${NICHOLAS}`);
  ok(prof.status === 200 && prof.body.ok, "GET /api/profile answers 200 for Nicholas");
  const P = prof.body.profile || {};
  ok(P.display_name === "Nicholas B.", `public name form is first name + last initial ("${P.display_name}")`);
  ok(P.sport === "baseball", `profile sport derives from his plays ("${P.sport}")`);
  ok(Array.isArray(P.plays) && P.plays.length === 1 && P.plays[0].id === 71, "the profile lists his real play (71) — and only his");
  ok(P.pin_play_id === 71 && P.pinned && P.pinned.id === 71, "pin defaults to his most recent play (71) with nothing stored");
  ok(P.avatar_play_id === 71 && String(P.avatar_url || "").includes("poster-71"), "avatar defaults to a frame from his own play (poster-71)");
  ok(P.yours === false && P.hidden === false, "a stranger's read is yours=false, hidden=false");
  const profOwn = await jget(`/api/profile?athlete_id=${NICHOLAS}&email=${encodeURIComponent(DYANNA)}`);
  ok(profOwn.body.profile && profOwn.body.profile.yours === true, "the guardian's read (her email) is yours=true");
  ok((await jget("/api/profile?athlete_id=deadbeefdeadbeef")).status === 404, "an unknown athlete 404s");
  const maya = await jget(`/api/profile?athlete_id=${MAYA}`);
  ok(maya.status === 404, "→320: the sample plays are removed (item 11) — Maya's profile no longer exists: her only play (31) is deleted at boot, so the profile 404s (was: samples get profiles like any athlete)");

  /* ---------- (C) upload categories + server-side integrity ---------- */
  console.log("— (C) Skills & Firsts integrity —");
  const up = await jpost("/api/highlights", { title: "First tee-ball swing", sport: "baseball", division: "boys", playerName: "Testkid Z", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: GUARD, category: "skills", contestOptin: "1" });
  ok(up.body.id > 0, `the Skills & Firsts upload lands (id ${up.body.id}, HTTP ${up.status})`);
  const SK = up.body.id;
  const skRow = dbq("SELECT category, contest_optin FROM highlights WHERE id=?", SK);
  ok(skRow.category === "skills", "the upload stored category 'skills'");
  ok(Number(skRow.contest_optin) === 0, "the contest opt-in was zeroed at insert for a non-Plays post (the form sent it checked)");
  const appr = await jpost(`/api/highlights/${SK}/status`, { status: "approved" }, { "x-owner-token": OWNER });
  ok(appr.body.status === "approved", "the Skills post approves through the normal pre-review door");
  ok(dbq("SELECT COUNT(*) c FROM contest_entries WHERE highlight_id=?", SK).c === 0, "approval did NOT auto-enter the Skills post");
  const enter = await jpost("/api/contest/enter", { highlightId: SK, email: GUARD });
  ok(enter.status === 400 && enter.body.reason317 === "category", `contest enter refuses a Skills post at the API level (${enter.status}: ${enter.body.message || ""})`);
  const vote = await jpost(`/api/highlights/${SK}/vote`, { voterToken: "vt317" });
  ok(vote.status === 400, `votes refuse a Skills post at the API level (${vote.status})`);
  const battle = await jpost("/api/owner/daily-battle", { date: "2027-01-05", playAId: SK, playBId: 71 }, { "x-owner-token": OWNER });
  ok(battle.status === 400, `the owner's hand-set battle refuses a Skills side (${battle.status})`);
  const daily = await jget("/api/daily-battle");
  ok(!daily.body.a || (daily.body.a.id !== SK && daily.body.b.id !== SK), "today's auto-picked battle never drafts the Skills post");
  const board1 = await jget("/api/highlights?division=all");
  ok(!(board1.body.highlights || []).some((h) => h.id === SK), "the Skills post is absent from the board list (Watch stays Plays)");
  const contest1 = await jget("/api/contest");
  ok(!(contest1.body.entries || []).some((e) => e.id === SK), "the Skills post is absent from the contest payload");
  const lk = await jget(`/api/athletes/lookup?email=${encodeURIComponent(GUARD)}`);
  const tkAthlete = (lk.body.athletes || [])[0] || {};
  const tkProf = await jget(`/api/profile?athlete_id=${tkAthlete.athlete_id}`);
  ok(tkProf.status === 200 && (tkProf.body.profile.plays || []).some((p) => p.id === SK && p.category === "skills"), "the Skills post lives on its athlete's profile, category-tagged");
  const coll = await jget(`/api/highlights?division=all&athlete_id=${tkAthlete.athlete_id}`);
  ok((coll.body.highlights || []).some((h) => h.id === SK), "the athlete collection query still serves the Skills post (the profile's road)");

  /* ---------- (C2) category defaults on upload ---------- */
  console.log("— (C2) upload defaults —");
  const up2 = await jpost("/api/highlights", { title: "Ordinary play", sport: "baseball", division: "boys", playerName: "Testkid Z", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: GUARD });
  ok(dbq("SELECT category FROM highlights WHERE id=?", up2.body.id).category === "plays", "an upload with NO category field defaults to 'plays'");
  const up3 = await jpost("/api/highlights", { title: "Game day fit check", sport: "baseball", division: "boys", playerName: "Testkid Z", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: GUARD, category: "gameday" });
  ok(dbq("SELECT category FROM highlights WHERE id=?", up3.body.id).category === "gameday", "a Game Day upload stores 'gameday'");
  const upBad = await jpost("/api/highlights", { title: "Junk category", sport: "baseball", division: "boys", playerName: "Testkid Z", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: GUARD, category: "bogus" });
  ok(dbq("SELECT category FROM highlights WHERE id=?", upBad.body.id).category === "plays", "a junk category value is allowlisted back to 'plays'");

  /* ---------- (D) the guardian category move ---------- */
  console.log("— (D) category move + contest withdrawal —");
  const enter71 = await jpost("/api/contest/enter", { highlightId: 71, email: DYANNA });
  ok(enter71.status === 201 || (enter71.body && enter71.body.message || "").includes("already"), `play 71 enters the contest first (${enter71.status})`);
  ok(dbq("SELECT COUNT(*) c FROM contest_entries WHERE highlight_id=71 AND period>=?", "2026-12").c >= 1, "play 71 holds a current contest entry");
  const moveBad = await jpost("/api/highlights/71/category", { email: "stranger@example.com", category: "skills" });
  ok(moveBad.status === 403, `a stranger cannot move a post's category (${moveBad.status})`);
  const move = await jpost("/api/highlights/71/category", { email: DYANNA, category: "skills" });
  ok(move.status === 200 && move.body.category === "skills", "the guardian moves the Double to Skills & Firsts");
  ok(dbq("SELECT COUNT(*) c FROM contest_entries WHERE highlight_id=71 AND period>=?", "2026-12").c === 0, "the move withdrew the play's current contest entry in the same write");
  const board2 = await jget("/api/highlights?division=all");
  ok(!(board2.body.highlights || []).some((h) => h.id === 71), "the moved post leaves the board list");
  const prof2 = await jget(`/api/profile?athlete_id=${NICHOLAS}`);
  ok((prof2.body.profile.plays || []).some((p) => p.id === 71 && p.category === "skills"), "the moved post still lives on the profile, re-tagged");
  const moveBack = await jpost("/api/highlights/71/category", { email: DYANNA, category: "plays" });
  ok(moveBack.status === 200 && dbq("SELECT COUNT(*) c FROM contest_entries WHERE highlight_id=71 AND period>=?", "2026-12").c === 0, "moving back to Plays does NOT silently re-enter the contest");
  const board3 = await jget("/api/highlights?division=all");
  ok((board3.body.highlights || []).some((h) => h.id === 71), "the moved-back post is on the board again");

  /* ---------- (E) profile management ---------- */
  console.log("— (E) pin / avatar / sport / hide —");
  const updBad = await jpost("/api/profile/update", { email: "stranger@example.com", athleteId: NICHOLAS, hidden: true });
  ok(updBad.status === 403, `a stranger cannot manage the profile (${updBad.status})`);
  const updForeign = await jpost("/api/profile/update", { email: DYANNA, athleteId: NICHOLAS, pinPlayId: 75 });
  ok(updForeign.status === 400, `the pin must name one of THIS athlete's plays (${updForeign.status})`);
  const upd = await jpost("/api/profile/update", { email: DYANNA, athleteId: NICHOLAS, pinPlayId: 71, avatarPlayId: 71, sport: "baseball" });
  ok(upd.status === 200 && upd.body.profile.pin_play_id === 71, "the guardian sets the pin + avatar frame + sport");
  const prof3 = await jget(`/api/profile?athlete_id=${NICHOLAS}&email=${encodeURIComponent(DYANNA)}`);
  ok(prof3.body.profile.stored.pin_play_id === 71 && prof3.body.profile.stored.avatar_play_id === 71, "the stored picks read back to the guardian (manager state)");
  ok(prof3.body.profile.stored && (await jget(`/api/profile?athlete_id=${NICHOLAS}`)).body.profile.stored.pin_play_id === null, "a stranger's read carries no stored picks");
  const hide = await jpost("/api/profile/update", { email: DYANNA, athleteId: NICHOLAS, hidden: true });
  ok(hide.status === 200 && hide.body.profile.hidden === true, "the guardian hides the profile");
  ok((await jget(`/api/profile?athlete_id=${NICHOLAS}`)).status === 404, "a hidden profile 404s for everyone else");
  const profHiddenOwn = await jget(`/api/profile?athlete_id=${NICHOLAS}&email=${encodeURIComponent(DYANNA)}`);
  ok(profHiddenOwn.status === 200 && profHiddenOwn.body.profile.hidden === true, "the guardian still reads her own hidden profile");
  const board4 = await jget("/api/highlights?division=all");
  ok((board4.body.highlights || []).some((h) => h.id === 71), "the hidden athlete's plays keep their board life");
  await jpost("/api/profile/update", { email: DYANNA, athleteId: NICHOLAS, hidden: false });
  ok((await jget(`/api/profile?athlete_id=${NICHOLAS}`)).status === 200, "unhiding restores the public profile");
  const hideSample = await jpost("/api/profile/update", { email: "", athleteId: MAYA, hidden: true }, { "x-owner-token": OWNER });
  ok(hideSample.status === 200, "the owner can hide a sample profile (samples have no guardian email)");
  ok((await jget(`/api/profile?athlete_id=${MAYA}`)).status === 404, "the hidden sample profile 404s");
  const board5 = await jget("/api/highlights?division=all");
  ok(!(board5.body.highlights || []).some((h) => h.id === 31), "→320: play 31 is not on the board at all — the sample plays were removed at boot (item 11), independent of any profile hiding (was: play 31 still on the board)");
  await jpost("/api/profile/update", { email: "", athleteId: MAYA, hidden: false }, { "x-owner-token": OWNER });

  /* ---------- (H) the "Why this moment mattered" line ---------- */
  console.log("— (H) story line —");
  const boardH = await jget("/api/highlights?division=all");
  const byIdH = Object.fromEntries((boardH.body.highlights || []).map((h) => [h.id, h]));
  ok((byIdH[75].story_line || "").includes("Last inning"), `play 75's payload carries its consented story line ("${byIdH[75].story_line}")`);
  ok(byIdH[71].story_line === "Baseball double absolute bomb SWOOSH!", `play 71's story line is its first line, normalized ("${byIdH[71].story_line}")`);
  ok(byIdH[78].story_line === "" && byIdH[78].story === "", "play 78 (no consent, no story) exposes NO story and NO line");
  ok(byIdH[66].story_line === "", "play 66 (consent but empty story) carries no line — no placeholder");
  const upSecret = await jpost("/api/highlights", { title: "Unconsented story play", sport: "baseball", division: "boys", playerName: "Testkid Z", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: GUARD, story: "A moment the family did not agree to share" });
  await jpost(`/api/highlights/${upSecret.body.id}/status`, { status: "approved" }, { "x-owner-token": OWNER });
  const boardH2 = await jget("/api/highlights?division=all");
  const secretRow = (boardH2.body.highlights || []).find((h) => h.id === upSecret.body.id) || {};
  ok(secretRow.story === "" && secretRow.story_line === "", "an UNCONSENTED story never reaches the public payload (story + story_line both empty)");
  const upShared = await jpost("/api/highlights", { title: "Consented story play", sport: "baseball", division: "boys", playerName: "Testkid Z", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: GUARD, story: "First line of the story.\nA second line that stays off the clip", storyConsent: "true" });
  await jpost(`/api/highlights/${upShared.body.id}/status`, { status: "approved" }, { "x-owner-token": OWNER });
  const boardH3 = await jget("/api/highlights?division=all");
  const sharedRow = (boardH3.body.highlights || []).find((h) => h.id === upShared.body.id) || {};
  ok(sharedRow.story_line === "First line of the story.", `a consented story's line is its FIRST line only ("${sharedRow.story_line}")`);

  /* ---------- (F) the profile screen (browser) ---------- */
  console.log("— (F) browser —");
  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof openAthlete === "function", null, { timeout: 30000 });
  /* (G) the desktop hero button. NOTE on the fixture: the
     pinned 2026-12-02 nightly predates Kameron's crowning
     record (it lands in the Dec-3 backup — the AGENTS.md
     pinning note), so this fixture's hero features December's
     contest leader (Charlotte, play 79) and the rendered label
     is the Highlight form. The walk-off form is asserted
     directly against play 75 through the hero builder itself. */
  await page.waitForFunction(() => { const b = document.querySelector("#hd302Hero .hd302-hero-btn"); return b && b.textContent.includes("Watch"); }, null, { timeout: 30000 });
  const heroG = await page.evaluate(() => {
    const feat = hd302Featured();
    const expected = feat ? (/walk[- ]off/i.test(String(feat.title || "")) ? `Watch ${firstNameOf(feat)}’s Walk-Off` : `Watch ${firstNameOf(feat)}’s Highlight`) : "";
    const p75 = (typeof ALL_PLAYS !== "undefined" ? ALL_PLAYS : []).find((p) => p.id === 75);
    const heroHtml75 = p75 ? hd302HeroHtml(p75) : "";
    return { btn: document.querySelector("#hd302Hero .hd302-hero-btn").textContent.replace(/\s+/g, " ").trim(), cap: (document.querySelector("#hd302Hero .hd302-hero-cap") || {}).textContent || "", expected, featName: feat ? firstNameOf(feat) : "", heroHtml75 };
  });
  ok(heroG.btn === heroG.expected && heroG.btn.length > 0, `(G) the desktop hero button carries the derived label for the featured play ("${heroG.btn}")`);
  ok(heroG.cap.startsWith(heroG.featName), `(G) the hero caption line is unchanged, naming the featured athlete ("${heroG.cap}")`);
  ok(heroG.heroHtml75.includes("Watch Kameron’s Walk-Off"), "(G) the hero builder labels play 75 (Kameron, walk-off title) \"Watch Kameron’s Walk-Off\"");
  /* (I) the card redesign, live on the homepage grid */
  await page.waitForFunction(() => !!document.querySelector(".hd302-tile .hd302-tile-title"), null, { timeout: 30000 });
  const cardI = await page.evaluate(() => {
    const t = document.querySelector(".hd302-tile .hd302-tile-title");
    const head = document.querySelector(".hd302-lb-title");
    const by = document.querySelector(".hd302-tile .byline317");
    return {
      titleFont: getComputedStyle(t).fontFamily, titleStyle: getComputedStyle(t).fontStyle, titleTransform: getComputedStyle(t).textTransform,
      headFont: head ? getComputedStyle(head).fontFamily : "",
      bylineImg: !!(by && by.querySelector("img.byline-av317")), bylineName: by ? by.textContent.trim() : "",
    };
  });
  ok(cardI.titleFont.includes("Archivo") && !cardI.titleFont.includes("Anton") && cardI.titleStyle === "normal" && cardI.titleTransform === "none", `(I) a Watch-grid tile title is plain Archivo ("${cardI.titleFont}", ${cardI.titleStyle}, ${cardI.titleTransform})`);
  ok(cardI.headFont.includes("Anton"), `(I) the Hype of the Month heading remains Anton ("${cardI.headFont}")`);
  ok(cardI.bylineImg && cardI.bylineName.length > 1, `(I) the tile byline renders the portrait + public name ("${cardI.bylineName}")`);
  await page.click(".hd302-tile .byline317");
  await page.waitForFunction(() => { const p = document.querySelector("#athlete"); const n = document.querySelector("#athleteName"); return p && p.classList.contains("active") && n && n.textContent.trim() && n.textContent.trim() !== "Athlete"; }, null, { timeout: 20000 });
  const bylineAthlete = await page.evaluate(() => document.querySelector("#athleteName").textContent.trim());
  ok(bylineAthlete.startsWith(cardI.bylineName.split(" ")[0]), `(I) activating the byline routes to that athlete's profile ("${bylineAthlete}")`);
  await page.evaluate(() => { showHome(); showPanel("plays"); });
  await sleep(400);
  await page.evaluate((aid) => openAthlete(aid), NICHOLAS);
  await page.waitForFunction(() => document.querySelector("#athleteName") && document.querySelector("#athleteName").textContent.includes("Nicholas"), null, { timeout: 20000 });
  const head = await page.evaluate(() => ({
    name: document.querySelector("#athleteName").textContent.trim(),
    meta: document.querySelector("#athleteMeta").textContent.trim(),
    guardian: document.querySelector("#athleteGuardian317").textContent.trim(),
    frameBtn: document.querySelector("#profileFrameBtn317").textContent.trim(),
    avatarImg: !!document.querySelector("#athleteAvatar img"),
    pinnedVisible: !document.querySelector("#profilePinned317").hidden,
    pinnedText: document.querySelector("#profilePinned317").textContent.replace(/\s+/g, " "),
    chipsVisible: !document.querySelector("#profileChips317").hidden,
    followBtns: [...document.querySelectorAll("#athlete button")].filter((b) => /^follow\b/i.test(b.textContent.trim())).length,
    card71: !!document.querySelector('#athleteBoard .card[data-play-id="71"]'),
    /* →318: the pinned play is no longer duplicated in the
       list (Emil's bug fix), so the card-capability probes
       run on the profile board's own card render, attached
       off-screen so computed styles resolve. */
    cardRender: (() => { const play = (typeof ALL_PLAYS !== "undefined" ? ALL_PLAYS : []).find((p) => p.id === 71); if (!play) return null; const host = document.createElement("div"); host.style.cssText = "position:absolute;left:-9999px;top:0;width:340px"; host.innerHTML = cardHtml(play, { numbers: true }); document.body.appendChild(host); const c = host.querySelector(".card"); const out = c ? { vote: !!c.querySelector(".votebtn"), pack: !!c.querySelector('button[onclick*="openMpStudio316"]'), story: (c.querySelector(".story-line317") || {}).textContent || "", font: c.querySelector("h3") ? getComputedStyle(c.querySelector("h3")).fontFamily : "", av: !!c.querySelector(".athlete-link img.card-av317") } : null; host.remove(); return out; })(),
  }));
  ok(head.name === "Nicholas B.", `profile header names him in public form ("${head.name}")`);
  ok(head.meta === "Baseball", `the public line is the SPORT ONLY ("${head.meta}")`);
  ok(head.guardian === "Profile managed by his parent", `the guardian line reads as specced ("${head.guardian}")`);
  ok(head.frameBtn === "Get his Hype Frame", `the commerce door reads "Get his Hype Frame" ("${head.frameBtn}")`);
  ok(head.avatarImg, "the avatar is a frame from his own play (an <img>, not the letter)");
  ok(head.pinnedVisible && head.pinnedText.includes("Double"), "the pinned moment shows (the Double)");
  ok(head.chipsVisible, "the category chips show");
  ok(head.followBtns === 0, "NO Follow button anywhere on the profile");
  ok(!head.card71, "→318: the pinned play is NOT duplicated as a card in the profile list (Emil's bug fix — it shows once, in the pinned slot)");
  ok(head.cardRender && head.cardRender.vote && head.cardRender.pack, "his Plays card keeps its Vote button and its per-play Moment Pack door (probed on the profile board's card render — →318: the pinned card itself no longer sits in the list)");
  ok(head.cardRender && head.cardRender.font.includes("Archivo") && !head.cardRender.font.includes("Anton"), `(I) the profile grid's cards follow the same spec — title in Archivo ("${head.cardRender && head.cardRender.font}")`);
  ok(head.cardRender && head.cardRender.av, "(I) the profile card's byline carries the athlete portrait inside the profile link");
  ok(head.cardRender && head.cardRender.story.includes("Baseball double absolute bomb SWOOSH!"), `(H) his profile card renders the story line ("${head.cardRender && head.cardRender.story}")`);
  await page.evaluate(() => openPlayDetail(75));
  await page.waitForFunction(() => { const el = document.querySelector(".watch-story317"); return el && el.textContent.includes("Last inning"); }, null, { timeout: 20000 });
  const detailStory = await page.evaluate(() => document.querySelector(".watch-story317").textContent);
  ok(detailStory.includes("Last inning"), `(H) the play detail renders play 75's story line under the title ("${detailStory}")`);
  await page.evaluate(() => { if (typeof hidePlayDetail === "function") hidePlayDetail(); });
  await page.evaluate((aid) => openAthlete(aid), NICHOLAS);
  await page.waitForFunction(() => document.querySelector("#athleteName") && document.querySelector("#athleteName").textContent.includes("Nicholas"), null, { timeout: 20000 });
  await page.evaluate(() => setProfileChip317("life"));
  await sleep(300);
  const filt = await page.evaluate(() => ({
    cards: document.querySelectorAll("#athleteBoard .card").length,
    emptyShown: document.querySelector("#athleteEmpty").style.display !== "none",
    emptyText: document.querySelector("#athleteEmpty").textContent,
  }));
  ok(filt.cards === 0 && filt.emptyShown && filt.emptyText.includes("Athlete Life"), `the Athlete Life chip filters to the right (empty) set with an honest note ("${filt.emptyText}") — →327: profile chips filter by KIND (All Videos / Athlete Life / Highlights); the R317 Skills & Firsts category chip retired in the fold`);
  await page.evaluate(() => setProfileChip317("all"));
  await sleep(300);
  ok(await page.evaluate(() => !document.querySelector('#athleteBoard .card[data-play-id="71"]') && document.querySelector("#athleteEmpty").style.display !== "none"), "the All chip restores the full list — →318: his only play is the pinned one, so the restored list is the empty state, not a duplicate card");
  await page.click("#profileFrameBtn317");
  await page.waitForFunction(() => { const s = document.querySelector("#hfStudio"); return s && s.getClientRects().length > 0; }, null, { timeout: 15000 });
  const studioPlay = await page.evaluate(() => (typeof hfState !== "undefined" && hfState.play) ? hfState.play.id : null);
  ok(studioPlay === 71, `the profile's Hype Frame door opens the studio with the pinned play attached (play ${studioPlay})`);
  await page.evaluate(() => { const b = document.querySelector("#hfBackBtn246"); if (b) b.click(); });
  await sleep(400);
  /* upload form category pick */
  await page.evaluate(() => { document.querySelector("#uploadForm").scrollIntoView(); });
  const cat = await page.evaluate(() => {
    const form = document.querySelector("#uploadForm");
    const before = { val: form.elements.category.value, pressed: document.querySelector('[data-kind-pick327="plays"]').getAttribute("aria-pressed"), boxDisabled: form.elements.contestOptin.disabled };
    document.querySelector('[data-kind-pick327="life"]').click();
    /* →337 REPAIR: the R317 cat note is retired — the kind's
       consequence now reads as the destination line under
       the pick buttons (life wording under Athlete Life). */
    const after = { val: form.elements.category.value, boxDisabled: form.elements.contestOptin.disabled, boxChecked: form.elements.contestOptin.checked, destLife: document.querySelector("#kindDest337").textContent.includes("Athlete Life") };
    document.querySelector('[data-kind-pick327="plays"]').click();
    const back = { val: form.elements.category.value, boxDisabled: form.elements.contestOptin.disabled };
    return { before, after, back };
  });
  ok(cat.before.val === "plays" && cat.before.pressed === "true" && cat.before.boxDisabled === false, "the upload kind starts on Highlight (Plays), contest box live");
  ok(cat.after.val === "life" && cat.after.boxDisabled === true && cat.after.boxChecked === false && cat.after.destLife, "picking Athlete Life unchecks + disables the contest box and the destination line names Athlete Life (→327: the kind pick replaces the R317 category pick; Skills & Firsts survives as a tag; →337: the cat note became the destination line)");
  ok(cat.back.val === "plays" && cat.back.boxDisabled === false, "picking Highlight again re-enables the contest box");
  /* My Plays manager */
  await page.evaluate(() => showPanel("mine"));
  await page.fill("#mineEmail", DYANNA);
  await page.evaluate(() => document.querySelector("#mineFind").requestSubmit());
  await page.waitForFunction(() => !!document.querySelector("[data-mgr317]"), null, { timeout: 20000 });
  const mgr = await page.evaluate((aid) => ({
    cards: document.querySelectorAll("[data-mgr317]").length,
    nichCard: !!document.querySelector(`[data-mgr317="${aid}"]`),
    pinSel: !!document.querySelector(`[data-mgr317="${aid}"] [data-mgr-pin317]`),
    catSelVal: (document.querySelector('.mine-play-row select[data-cur317]') || {}).value,
  }), NICHOLAS);
  ok(mgr.nichCard && mgr.pinSel, "My Plays renders the My Profile manager for Nicholas (pin/avatar/sport/hide controls)");
  ok(mgr.catSelVal === "plays", `each play row carries its category select (play 71 reads "${mgr.catSelVal}")`);
  /* phone width */
  const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mob.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await mob.waitForFunction(() => typeof openAthlete === "function", null, { timeout: 30000 });
  await mob.evaluate((aid) => openAthlete(aid), NICHOLAS);
  await mob.waitForFunction(() => document.querySelector("#athleteName") && document.querySelector("#athleteName").textContent.includes("Nicholas"), null, { timeout: 20000 });
  const mobM = await mob.evaluate(() => ({ scrollW: document.scrollingElement.scrollWidth, chips: !document.querySelector("#profileChips317").hidden, pinned: !document.querySelector("#profilePinned317").hidden }));
  ok(mobM.scrollW <= 391 && mobM.chips && mobM.pinned, `phone width: no horizontal overflow (scrollW ${mobM.scrollW}), chips + pinned moment render`);
  await browser.close();
} finally {
  child.kill("SIGKILL");
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
console.log(`\ntest-r317: ${pass} passed, ${fail} failed`);
if (fail) { console.log("--- server log tail ---\n" + serverLog.slice(-1500)); process.exit(1); }

/* Round 327 test — ATHLETE LIFE (Phase 2, Emil's five
   decisions closed 2026-12-05; spec:
   athlete-life-phase2-spec-2026-12-05.md). Two upload KINDS
   (Highlight = category 'plays'; Athlete Life = category
   'life', on the Round 317 plumbing — legacy skills/gameday
   posts are the life kind too and keep their namesake TAG);
   eligibility follows the KIND, never the tag; the owner-set
   weekly prompt (seeded food default) on three surfaces; the
   homepage order Athlete Life → Highlights → HotM with the
   section hidden at zero life videos (→329 item 8 flipped
   the row order to Highlights → Athlete Life → HotM; the
   order asserts below follow the flip); the life-led hero
   mechanism (unset = base hero; set = life video hero + the
   walk-off back in the Highlights pool); the browse page
   (ATHLETE LIFE, tag chips, prompt card mid-grid); profile
   tabs by kind + guardian identity tags on the header line;
   the owner queue's kind label. NO Follow anywhere.
   Item I (added by Emil mid-round): IMAGE POSTS — an Athlete
   Life post may be a single photo: it skips the video pipeline,
   gains a web-sized poster derivative (the R315 pattern), is
   coerced out of the Highlight kind whenever a kind is named,
   HEIC is refused plainly (the bundled ffmpeg has no HEIF
   decoder), and the hero control refuses photos.
   Fixture PINNED to the 2026-12-02 nightly (the test-r299
   rule) — it has NO life posts, so the suite seeds them
   through the real upload + approval flow. Base = R324, so
   the battery baseline is R324's. Run from the run-tree
   root: node test-r327.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-02");
const OWNER = "r327-owner-token";
const GUARD = "guard327@example.com";
const DYANNA = "dyanna.n.rossini@gmail.com";
const NICHOLAS = "6c1188de1afb0274"; // play 71, guardian Dyanna
const SUBHEAD = "Watch young athletes on game day, on days off, and everywhere in between.";
const PROMPT0 = { title: "What's your go-to game-day meal?", line: "Show us what you eat and tell us why it's your pick.", button: "Post Your Game-Day Meal" };
let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function get(base, p, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(base + p, { method: "GET", headers }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString("utf8") }));
    });
    req.on("error", reject); req.end();
  });
}
function post(base, p, obj, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(obj || {});
    const req = http.request(base + p, { method: "POST", headers: { "content-type": "application/json", "content-length": Buffer.byteLength(data), ...headers } }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => { const t = Buffer.concat(chunks).toString("utf8"); let body = {}; try { body = JSON.parse(t); } catch {} resolve({ status: res.statusCode, body }); });
    });
    req.on("error", reject); req.write(data); req.end();
  });
}
function boot(port) {
  const tmpBase = process.env.HH_TMPBASE || os.tmpdir();
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r327-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const state = { tmpRoot, log: "", child: null, base: `http://127.0.0.1:${port}`, dbPath: path.join(tmpRoot, "highlighthype.db") };
  state.child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r327-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  state.child.stdout.on("data", (d) => { state.log += d; });
  state.child.stderr.on("data", (d) => { state.log += d; });
  return state;
}
async function waitUp(state) { for (let i = 0; i < 90; i++) { try { const h = await get(state.base, "/api/health"); if (h.status === 200) return true; } catch {} await sleep(500); } return false; }
async function stop(state) { if (state.child) { try { state.child.kill("SIGKILL"); } catch {} state.child = null; await sleep(400); } if (state.tmpRoot) { try { fs.rmSync(state.tmpRoot, { recursive: true, force: true }); } catch {} } }
const dbq = (state, sql, ...args) => new DatabaseSync(state.dbPath, { readOnly: true }).prepare(sql).get(...args);
const upload = (base, fields) => post(base, "/api/highlights", { sport: "baseball", division: "boys", playerName: "Testkid Z", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: GUARD, ...fields });
const approve = (base, id) => post(base, `/api/highlights/${id}/status`, { status: "approved" }, { "x-owner-token": OWNER });
/* Item I: a real multipart file upload (the web form's path). */
function uploadFile(base, fields, filename, bytes, ctype) {
  return new Promise((resolve, reject) => {
    const boundary = "----hh327" + Math.random().toString(16).slice(2);
    const parts = [];
    for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${ctype}\r\n\r\n`));
    parts.push(bytes);
    parts.push(Buffer.from(`\r\n--${boundary}--\r\n`));
    const data = Buffer.concat(parts);
    const req = http.request(base + "/api/highlights", { method: "POST", headers: { "content-type": `multipart/form-data; boundary=${boundary}`, "content-length": data.length } }, (res) => { const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => { const t = Buffer.concat(chunks).toString("utf8"); let body = {}; try { body = JSON.parse(t); } catch {} resolve({ status: res.statusCode, body }); }); });
    req.on("error", reject); req.write(data); req.end();
  });
}
const FORM = { sport: "baseball", division: "boys", playerName: "Testkid Z", guardianConsent: "true", notifyEmail: GUARD };

try {
  if (!fs.existsSync(path.join(NIGHTLY, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY);

  /* ---------- (0) statics ---------- */
  console.log("— (0) statics —");
  const server = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  ok(index.includes("styles.css?v=337") && index.includes("app.js?v=337"), "pins are v327");
  for (const s of ["TAGS327", "kindOf327", "mediaType327", "r327ProcessImagePost", "HEIC photos can't be posted yet", '"/api/life327"', '"/api/owner/life-state327"', '"/api/owner/life-prompt327"', '"/api/owner/life-hero327"', "life_prompt327", "life_hero327", "identity_tags", "ADD COLUMN tag"])
    ok(server.includes(s), `server carries ${s}`);
  for (const s of ["loadLife327", "lifePromptCardHtml327", "renderHomeLife327", "openLife327", "goSubmitLife327", "renderOwnerLife327", "lifeHeroPost327", "hm327LifeHeroHtml", "hd327LifeHeroHtml", "lifeDetailPromptHtml327", "setKindPick327", "setTagPick327"])
    ok(appJs.includes(s), `app.js carries ${s}`);
  ok(index.includes('data-kind-pick327="plays"') && index.includes('data-kind-pick327="life"') && index.includes('name="category" value="plays"'), "the upload form opens on the kind pick, Highlight pre-picked");
  ok(index.includes('name="tag" value=""') && ["skills", "gameday", "daysoff", "friends", "food", "hobbies"].every((t) => index.includes(`data-tag-pick327="${t}"`)), "the tag picker carries all six tags + the hidden tag field");
  ok(index.includes('id="lifePromptBlock327"'), "the upload form carries the prompt block");
  ok(index.includes('id="homeLife327"') && index.includes("Athletes are bigger than sports.") && index.includes("Beach days, pizza with friends, what you're into lately. We want to see that side of you, too.") && index.includes("Watch Athlete Life"), "the homepage carries the Athlete Life section with the decided intro copy + doors");
  ok(index.indexOf('id="homeMore230"') < index.indexOf('id="homeLife327"') && index.indexOf('id="homeLife327"') < index.indexOf('id="homeLb230"'), "homepage order in the markup: the Highlights row leads, Athlete Life directly below it, then the HotM section (→329 item 8: the R327 order flipped on outside design feedback)");
  ok(!index.includes('<h2 class="hm230-title">More Plays</h2>') && index.includes('<h2 class="hm230-title">Highlights</h2>'), "the More Plays row is titled Highlights now");
  ok(index.includes('id="postPlayBtn">+ Post') && index.includes('id="menuPost222">+ Post') && index.includes('aria-label="Post — go to the upload form"'), "the header button family reads + Post (→329 item 7, superseding item 5's '+ Post a Moment' the same day on outside design feedback)");
  ok(index.includes('id="life" data-panel="life"') && index.includes(">Athlete Life</h2>") && ["all", "daysoff", "friends", "food", "hobbies", "gameday"].every((t) => index.includes(`data-lchip327="${t}"`)), "the browse panel carries ATHLETE LIFE + the six chips");
  ok(index.includes('data-pchip317="life"') && index.includes(">All Posts</button>") && index.includes(">Athlete Life</button>") && index.includes(">Highlights</button>"), "the profile tabs are All Posts / Athlete Life / Highlights (→329 item 10: 'All Videos' renamed — photos are posts now)");
  ok(index.includes('id="ownerLife327"'), "the owner panel carries the Athlete Life controls host");
  ok(!appJs.includes("Watch youth sports highlights and vote for your favorite plays."), "the old subhead is gone from app.js");
  ok((appJs.split(SUBHEAD).length - 1) >= 3, "the new subhead rides the hero surfaces (desktop + phone + life heroes)");
  ok(css.includes(".life-prompt-card327") && css.includes(".home-life327") && css.includes(".life-grid327") && css.includes(".hd327-life"), "styles carry the life classes");
  ok(!index.includes("Follow") && !appJs.includes("Follow") && !css.includes("Follow"), "NO Follow anywhere in the served files (parked behind counsel)");

  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

  /* ================= Boot A — API + zero-life browser ================= */
  const A = boot(9027);
  try {
    ok(await waitUp(A), "boot A (2026-12-02 fixture) comes up");
    const jgetA = async (p, headers) => { const r = await get(A.base, p, headers); try { return { status: r.status, body: JSON.parse(r.body) }; } catch { return { status: r.status, body: {} }; } };
    const jpostA = (p, obj, headers) => post(A.base, p, obj, headers);

    /* (A0) zero life videos: the section stays hidden, Highlights leads */
    console.log("— (A0) zero-life homepage —");
    const pageA = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await pageA.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await pageA.waitForFunction(() => typeof renderHome230 === "function" && typeof LIFE327 !== "undefined" && LIFE327.loaded, null, { timeout: 30000 });
    const zero = await pageA.evaluate(() => ({
      lifeHidden: document.getElementById("homeLife327").hidden,
      moreVisible: !document.getElementById("homeMore230").hidden,
      header: document.getElementById("postPlayBtn").textContent.trim(),
      sub: (document.querySelector("#hm309Hero .hd302-hero-sub") || {}).textContent || "",
      lifeChip: !!document.querySelector(".life-hero-chip327"),
    }));
    ok(zero.lifeHidden === true, "(C) with zero life videos the Athlete Life section is hidden");
    ok(zero.moreVisible === true, "(C) Highlights leads while the life section is hidden");
    ok(zero.header === "+ Post", `(C) the header reads "+ Post" ("${zero.header}"; →329 item 7)`);
    ok(zero.sub === SUBHEAD, "(C) the hero subhead is the decided line");
    ok(zero.lifeChip === false, "(D) hero unset: no life hero chip — the base hero stands");
    await pageA.close();

    /* (A1) the life read: seeded default prompt, no hero, no posts */
    console.log("— (A1) /api/life327 defaults —");
    const life0 = await jgetA("/api/life327");
    ok(life0.body.ok && life0.body.prompt.title === PROMPT0.title && life0.body.prompt.line === PROMPT0.line && life0.body.prompt.button === PROMPT0.button, "the prompt serves the seeded food default");
    ok(life0.body.hero === null && Array.isArray(life0.body.posts) && life0.body.posts.length === 0, "the fixture serves no hero and no life posts (it has none)");

    /* (A2) seed: a life post with a tag, through the real flow */
    console.log("— (A2) kind + tag persistence, moderation —");
    const upL1 = await upload(A.base, { title: "What Testkid eats on game day", category: "life", tag: "food", contestOptin: "1" });
    const L1 = upL1.body.id;
    ok(L1 > 0, `the Athlete Life upload lands (id ${L1})`);
    const l1Row = dbq(A, "SELECT category, tag, contest_optin FROM highlights WHERE id=?", L1);
    ok(l1Row.category === "life" && l1Row.tag === "food", "kind 'life' + tag 'food' persist on the row");
    ok(Number(l1Row.contest_optin) === 0, "the contest opt-in was zeroed at insert for a life post (the form sent it checked)");
    const lifePend = await jgetA("/api/life327");
    ok(!lifePend.body.posts.some((p) => p.id === L1), "a PENDING life post is not public yet (same pre-review as plays)");
    const queue = await jgetA("/api/owner/queue", { "x-owner-token": OWNER });
    const qL1 = (queue.body.queue || []).find((h) => h.id === L1) || {};
    ok(qL1.kind === "life" && qL1.category_label === "Athlete Life", "(H) the owner queue payload labels the post's kind distinctly (Athlete Life)");
    ok(appJs.includes('h.kind === "life"') && appJs.includes("🌿"), "(H) the queue card renders the Athlete Life chip for life posts");
    await approve(A.base, L1);
    const life1 = await jgetA("/api/life327");
    const pL1 = life1.body.posts.find((p) => p.id === L1) || {};
    ok(pL1.kind === "life" && pL1.tag === "food" && pL1.tag_label === "Food", "after approval the life read serves the post with kind + tag + tag label");

    /* (A3) the walls — eligibility follows the KIND */
    console.log("— (A3) contest / Battles / vote walls —");
    ok(dbq(A, "SELECT COUNT(*) c FROM contest_entries WHERE highlight_id=?", L1).c === 0, "approval did NOT auto-enter the life post");
    const enterL = await jpostA("/api/contest/enter", { highlightId: L1, email: GUARD });
    ok(enterL.status === 400 && enterL.body.reason317 === "category", `contest enter refuses a life post (${enterL.status})`);
    const voteL = await jpostA(`/api/highlights/${L1}/vote`, { voterToken: "vt327" });
    ok(voteL.status === 400, `votes refuse a life post (${voteL.status})`);
    const battleL = await jpostA("/api/owner/daily-battle", { date: "2027-01-05", playAId: L1, playBId: 71 }, { "x-owner-token": OWNER });
    ok(battleL.status === 400, `the owner's hand-set battle refuses a life side (${battleL.status})`);
    const dailyA = await jgetA("/api/daily-battle");
    ok(!dailyA.body.a || (dailyA.body.a.id !== L1 && dailyA.body.b.id !== L1), "today's auto-picked battle never drafts the life post");
    const boardA = await jgetA("/api/highlights?division=all");
    ok(!(boardA.body.highlights || []).some((h) => h.id === L1), "the life post is absent from the board list");
    const contestA = await jgetA("/api/contest");
    ok(!(contestA.body.entries || []).some((e) => e.id === L1), "the life post is absent from the contest payload");

    /* (A4) a Highlight WITH a tag keeps full eligibility */
    console.log("— (A4) tag ≠ kind —");
    const upH1 = await upload(A.base, { title: "Testkid's first home run", tag: "skills" });
    const H1 = upH1.body.id;
    const h1Row = dbq(A, "SELECT category, tag FROM highlights WHERE id=?", H1);
    ok(h1Row.category === "plays" && h1Row.tag === "skills", "a Highlight can carry the Skills & Firsts tag (category stays 'plays')");
    await approve(A.base, H1);
    const enterH = await jpostA("/api/contest/enter", { highlightId: H1, email: GUARD });
    ok(enterH.status === 201 || enterH.status === 200 || (enterH.body && enterH.body.ok), `the tagged Highlight ENTERS the contest — eligibility follows the kind, never the tag (${enterH.status})`);
    const lifeAfterH = await jgetA("/api/life327");
    ok(!lifeAfterH.body.posts.some((p) => p.id === H1), "the tagged Highlight is NOT an Athlete Life post");
    await jpostA("/api/contest/withdraw", { highlightId: H1, email: GUARD });

    /* (A5) legacy categories map onto the life kind */
    console.log("— (A5) legacy skills/gameday —");
    const upL3 = await upload(A.base, { title: "First tee-ball swing", category: "skills" });
    const L3 = upL3.body.id;
    const l3Row = dbq(A, "SELECT category, tag FROM highlights WHERE id=?", L3);
    ok(l3Row.category === "skills" && l3Row.tag === "skills", "a legacy Skills upload keeps its category and gains the namesake tag");
    await approve(A.base, L3);
    const lifeLegacy = await jgetA("/api/life327");
    const pL3 = lifeLegacy.body.posts.find((p) => p.id === L3) || {};
    ok(pL3.kind === "life", "the legacy Skills post serves as Athlete Life kind (it displays under Athlete Life)");

    /* (A6) prompt rotation — owner-only, no code change */
    console.log("— (A6) prompt rotation —");
    const rotAnon = await jpostA("/api/owner/life-prompt327", { title: "X", line: "Y", button: "Z" });
    ok(rotAnon.status === 403, `the prompt write refuses non-owners (${rotAnon.status})`);
    const rot = await jpostA("/api/owner/life-prompt327", { title: "Show us your pre-game ritual", line: "Film the routine that gets you ready.", button: "Post Your Ritual" }, { "x-owner-token": OWNER });
    ok(rot.status === 200 && rot.body.prompt.title === "Show us your pre-game ritual", "the owner rotates the prompt");
    const lifeRot = await jgetA("/api/life327");
    ok(lifeRot.body.prompt.button === "Post Your Ritual", "the rotated prompt serves immediately (no code change)");

    /* (A7) the hero pick — kind-guarded */
    console.log("— (A7) hero pick —");
    const heroBad = await jpostA("/api/owner/life-hero327", { playId: 71 }, { "x-owner-token": OWNER });
    ok(heroBad.status === 400, `a Highlight can never be the life hero (${heroBad.status})`);
    const heroAnon = await jpostA("/api/owner/life-hero327", { playId: L1 });
    ok(heroAnon.status === 403, `the hero write refuses non-owners (${heroAnon.status})`);
    const heroSet = await jpostA("/api/owner/life-hero327", { playId: L1 }, { "x-owner-token": OWNER });
    ok(heroSet.status === 200, "the owner features the life post as hero");
    const lifeHero = await jgetA("/api/life327");
    ok(lifeHero.body.hero && lifeHero.body.hero.id === L1, "the life read resolves the hero pick");
    const state327 = await jgetA("/api/owner/life-state327", { "x-owner-token": OWNER });
    ok(state327.body.current && state327.body.current.play_id === L1 && (state327.body.picker || []).some((p) => p.id === L1), "the owner state names the current hero + the picker list");
    await jpostA("/api/owner/life-hero327", { playId: null }, { "x-owner-token": OWNER });
    const lifeCleared = await jgetA("/api/life327");
    ok(lifeCleared.body.hero === null, "clearing the pick returns the hero to unset (base behavior)");

    /* (A8) identity tags — guardian-written, guardian-only */
    console.log("— (A8) identity tags —");
    const tagBad = await jpostA("/api/profile/update", { email: "stranger@example.com", athleteId: NICHOLAS, identityTags: "Nope" });
    ok(tagBad.status === 403, `a stranger cannot write identity tags (${tagBad.status})`);
    const tagSet = await jpostA("/api/profile/update", { email: DYANNA, athleteId: NICHOLAS, identityTags: "Art · Beach days" });
    ok(tagSet.status === 200 && tagSet.body.profile.identity_tags === "Art · Beach days", "the guardian writes the identity tags");
    const profTags = await jgetA(`/api/profile?athlete_id=${NICHOLAS}`);
    ok(profTags.body.profile.identity_tags === "Art · Beach days", "the public profile payload carries the tags");
    ok(profTags.body.profile.sport === "baseball", "the sport still derives as before (tags extend the line, never replace it)");

    /* (A9) the category door moves posts between kinds */
    console.log("— (A9) kind moves —");
    const moveLife = await jpostA("/api/highlights/71/category", { email: DYANNA, category: "life" });
    ok(moveLife.status === 200 && moveLife.body.kind === "life", "the guardian moves the Double to Athlete Life");
    const lifeMoved = await jgetA("/api/life327");
    ok(lifeMoved.body.posts.some((p) => p.id === 71), "the moved post serves in the life read");
    const moveBack = await jpostA("/api/highlights/71/category", { email: DYANNA, category: "plays" });
    ok(moveBack.status === 200 && moveBack.body.kind === "highlight", "moving back restores the Highlight kind");

    /* (A10) detail surface: the prompt card rides life videos only */
    console.log("— (A10) detail prompt card —");
    const pageA2 = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await pageA2.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await pageA2.waitForFunction(() => typeof openPlayDetail === "function" && typeof LIFE327 !== "undefined" && LIFE327.loaded, null, { timeout: 30000 });
    await pageA2.evaluate((id) => openPlayDetail(id), L1);
    await pageA2.waitForFunction(() => !!document.querySelector("#playDetailBody .life-prompt-card327"), null, { timeout: 15000 });
    const detLife = await pageA2.evaluate(() => ({ prompt: (document.querySelector("#playDetailBody .life-prompt-title327") || {}).textContent || "" }));
    ok(detLife.prompt === "Show us your pre-game ritual", "(B-iii) the rotated prompt card renders under the Athlete Life video");
    await pageA2.evaluate(() => openPlayDetail(75));
    await pageA2.waitForFunction(() => { const b = document.getElementById("playDetailBody"); return b && b.innerHTML.includes("Walk-Off"); }, null, { timeout: 15000 });
    const detPlay = await pageA2.evaluate(() => ({ promptCards: document.querySelectorAll("#playDetailBody .life-prompt-card327").length }));
    ok(detPlay.promptCards === 0, "(G) a Highlight's detail page carries NO prompt card (unchanged)");
    await pageA2.close();

    /* (A11) item I — image posts */
    console.log("— (A11) image posts —");
    const imgBytes = fs.readFileSync(path.join(NIGHTLY, "uploads", "poster-71.jpg"));
    const upImg = await uploadFile(A.base, { ...FORM, title: "Game-day fuel plate", category: "life", tag: "food" }, "meal.jpg", imgBytes, "image/jpeg");
    const IMG = upImg.body.id;
    ok(upImg.status === 201 && IMG > 0, `(I) the photo upload lands through the form's path (${upImg.status})`);
    const imgRow = dbq(A, "SELECT category, tag, poster_url, media_url FROM highlights WHERE id=?", IMG);
    ok(imgRow.category === "life" && imgRow.tag === "food", "(I) the photo post stores kind life + its tag");
    ok(imgRow.poster_url === `/uploads/poster-${IMG}.jpg`, "(I) the web-sized derivative fills the poster slot");
    ok(fs.existsSync(path.join(A.tmpRoot, "uploads", `poster-${IMG}.jpg`)) && fs.statSync(path.join(A.tmpRoot, "uploads", `poster-${IMG}.jpg`)).size > 0, "(I) the derivative file exists on disk");
    ok(imgRow.media_url !== imgRow.poster_url && imgRow.media_url.endsWith(".jpg"), "(I) the original upload stays media_url, untouched");
    const varResp = await get(A.base, `/uploads/poster-${IMG}-640.jpg`);
    ok(varResp.status === 200, "(I) the standing 640 poster variant serves for the photo post (thumbnail chain)");
    const qImg = ((await jgetA("/api/owner/queue", { "x-owner-token": OWNER })).body.queue || []).find((h) => h.id === IMG) || {};
    ok(qImg.kind === "life" && qImg.media_type === "image", "(I) the owner queue labels the post as an image post");
    ok(appJs.includes("📷 Photo post"), "(I) the queue card + hero picker render the photo label");
    await approve(A.base, IMG);
    const lifeImg = await jgetA("/api/life327");
    const pImg = lifeImg.body.posts.find((p) => p.id === IMG) || {};
    ok(pImg.media_type === "image" && String(pImg.poster_url || "").includes(`poster-${IMG}.jpg`), "(I) after approval the life read serves the photo post (media_type image, derivative poster)");
    const pL1v = lifeImg.body.posts.find((p) => p.id === L1) || {};
    ok(pL1v.media_type === "video", "(I) video life posts still report media_type video (unaffected)");
    const enterI = await jpostA("/api/contest/enter", { highlightId: IMG, email: GUARD });
    ok(enterI.status === 400, `(I) contest enter refuses the photo post (${enterI.status})`);
    const voteI = await jpostA(`/api/highlights/${IMG}/vote`, { voterToken: "vt327" });
    ok(voteI.status === 400, `(I) votes refuse the photo post (${voteI.status})`);
    const battleI = await jpostA("/api/owner/daily-battle", { date: "2027-01-06", playAId: IMG, playBId: 71 }, { "x-owner-token": OWNER });
    ok(battleI.status === 400, `(I) the owner's hand-set battle refuses a photo side (${battleI.status})`);
    const boardI = await jgetA("/api/highlights?division=all");
    ok(!(boardI.body.highlights || []).some((h) => h.id === IMG), "(I) the photo post is absent from the board / Watch feed payload");
    const heroI = await jpostA("/api/owner/life-hero327", { playId: IMG }, { "x-owner-token": OWNER });
    ok(heroI.status === 400 && /photo/i.test(heroI.body.message || ""), `(I) the hero control refuses a photo post (${heroI.status}: ${heroI.body.message || ""})`);
    /* Coercion: a photo submitted WITH the Highlight kind named
       (the form's case) lands as Athlete Life, never a Highlight. */
    const imgBytes2 = fs.readFileSync(path.join(NIGHTLY, "uploads", "poster-75.jpg"));
    const upCoerce = await uploadFile(A.base, { ...FORM, title: "Sideline snack spread", category: "plays" }, "snack.jpg", imgBytes2, "image/jpeg");
    ok(upCoerce.body.id > 0 && dbq(A, "SELECT category FROM highlights WHERE id=?", upCoerce.body.id).category === "life", "(I) a photo named as a Highlight is coerced to Athlete Life — a photo can never be a Highlight");
    /* The legacy carve-out: NO category field at all keeps the
       Round 317 default (photo plays predate the kinds). */
    const imgBytes3 = fs.readFileSync(path.join(NIGHTLY, "uploads", "poster-51.jpg"));
    const upLegacy = await uploadFile(A.base, { ...FORM, title: "Legacy team photo" }, "team.jpg", imgBytes3, "image/jpeg");
    ok(upLegacy.body.id > 0 && dbq(A, "SELECT category FROM highlights WHERE id=?", upLegacy.body.id).category === "plays", "(I) a category-less photo upload keeps the legacy default (documented carve-out)");
    /* HEIC: refused plainly, nothing stored. */
    const rowsBefore = dbq(A, "SELECT COUNT(*) c FROM highlights").c;
    const upHeic = await uploadFile(A.base, { ...FORM, title: "iPhone photo", category: "life" }, "photo.heic", Buffer.from("not-a-real-heic"), "image/heic");
    ok(upHeic.status === 400 && /HEIC/.test(upHeic.body.message || ""), `(I) HEIC is refused with the plain message (${upHeic.status})`);
    ok(dbq(A, "SELECT COUNT(*) c FROM highlights").c === rowsBefore, "(I) the HEIC refusal stored nothing");
  } finally { await stop(A); }

  /* ================= Boot B — homepage / browse / profile / hero ================= */
  const B = boot(9028);
  try {
    ok(await waitUp(B), "boot B (2026-12-02 fixture) comes up");
    const jgetB = async (p, headers) => { const r = await get(B.base, p, headers); try { return { status: r.status, body: JSON.parse(r.body) }; } catch { return { status: r.status, body: {} }; } };
    const jpostB = (p, obj, headers) => post(B.base, p, obj, headers);
    /* Seed: Testkid — one Highlight (tagged), two life posts. */
    const H1 = (await upload(B.base, { title: "Testkid's first home run", tag: "skills" })).body.id;
    await approve(B.base, H1);
    const L1 = (await upload(B.base, { title: "What Testkid eats on game day", category: "life", tag: "food" })).body.id;
    await approve(B.base, L1);
    const L2 = (await upload(B.base, { title: "Beach day with the team", category: "life", tag: "daysoff" })).body.id;
    await approve(B.base, L2);
    await jpostB("/api/profile/update", { email: DYANNA, athleteId: NICHOLAS, identityTags: "Art · Beach days" });
    /* Production hero state: play 75 is November's crowned
       champion (its 2026-11 entry stands in the fixture). */
    const crown = await jpostB("/api/contest/winner", { highlightId: 75, period: "2026-11" }, { "x-owner-token": OWNER });
    ok(crown.status === 200, `play 75 crowned November's winner in-suite (${crown.status})`);
    /* Keep Kameron out of today's battle pair so the row
       assertions isolate the hero exclusion alone. */
    const dailyB = await jgetB("/api/daily-battle");
    if (dailyB.body && dailyB.body.date && dailyB.body.a && [75, 78].includes(dailyB.body.a.id) || dailyB.body && dailyB.body.b && [75, 78].includes(dailyB.body.b.id)) {
      await jpostB("/api/owner/daily-battle", { date: dailyB.body.date, playAId: 71, playBId: 66 }, { "x-owner-token": OWNER });
    }
    const lkB = await jgetB(`/api/athletes/lookup?email=${encodeURIComponent(GUARD)}`);
    const TK = ((lkB.body.athletes || [])[0] || {}).athlete_id;
    ok(!!TK, "Testkid's athlete id resolves from the guardian lookup");

    console.log("— (B1) homepage with life videos —");
    const pageB = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await pageB.goto(B.base + "/", { waitUntil: "domcontentloaded" });
    await pageB.waitForFunction(() => typeof LIFE327 !== "undefined" && LIFE327.loaded && !document.getElementById("homeLife327").hidden, null, { timeout: 30000 });
    const home = await pageB.evaluate(() => {
      const top = (id) => { const el = document.getElementById(id); const r = el.getBoundingClientRect(); return r.top + window.scrollY; };
      const grid = document.getElementById("homeLifeGrid327");
      return {
        order: [top("homeMore230"), top("homeLife327"), top("homeLb230")],
        intro: (document.querySelector(".life-intro-title327") || {}).textContent || "",
        tiles: grid.querySelectorAll(".life-tile327").length,
        promptInRail: !!grid.querySelector(".life-prompt-card327"),
        promptTitle: (grid.querySelector(".life-prompt-title327") || {}).textContent || "",
        moreTitle: (document.querySelector("#homeMore230 .hm230-title") || {}).textContent || "",
        rowIds: [...document.querySelectorAll("#homeMoreGrid230 .hm230-tile")].map((t) => { const m = (t.innerHTML || "").match(/(?:homeOpenPlay232|openPlayDetail)\((\d+)\)/); return m ? Number(m[1]) : null; }),
      };
    });
    ok(home.order[0] < home.order[1] && home.order[1] < home.order[2], "(C) homepage order: Highlights → Athlete Life → Hype of the Month (→329 item 8 flip)");
    ok(home.intro === "Athletes are bigger than sports.", "(C) the intro block leads with the belief line");
    ok(home.tiles === 2, `(C) the life row shows the two seeded life posts (${home.tiles} tiles)`);
    ok(home.promptInRail && home.promptTitle === PROMPT0.title, "(B-ii) the prompt card sits at the end of the homepage life row");
    ok(home.moreTitle === "Highlights", "(C) the lead row is titled Highlights");
    ok(!home.rowIds.includes(75), "(D) hero unset: the hero's play (75, the champion) stays OUT of the Highlights row");

    console.log("— (B2) browse page —");
    await pageB.evaluate(() => openLife327());
    await pageB.waitForFunction(() => document.getElementById("life").classList.contains("active"), null, { timeout: 10000 });
    const browse = await pageB.evaluate(() => ({
      cells: document.querySelectorAll("#lifeGrid327 .life-cell327").length,
      promptMid: !!document.querySelector("#lifeGrid327 .life-prompt-card327"),
      cols: getComputedStyle(document.getElementById("lifeGrid327")).gridTemplateColumns.split(" ").length,
    }));
    ok(browse.cells === 2 && browse.promptMid, "(E) the browse grid shows both life videos + the prompt card");
    ok(browse.cols === 2, `(E) the phone browse grid is two columns (${browse.cols})`);
    await pageB.evaluate(() => setLifeChip327("food"));
    const foodOnly = await pageB.evaluate(() => ({ cells: document.querySelectorAll("#lifeGrid327 .life-cell327").length, text: document.getElementById("lifeGrid327").textContent }));
    ok(foodOnly.cells === 1 && foodOnly.text.includes("eats on game day"), "(E) the Food chip filters to the food-tagged post");
    await pageB.evaluate(() => setLifeChip327("daysoff"));
    const offOnly = await pageB.evaluate(() => ({ cells: document.querySelectorAll("#lifeGrid327 .life-cell327").length, text: document.getElementById("lifeGrid327").textContent }));
    ok(offOnly.cells === 1 && offOnly.text.includes("Beach day"), "(E) the Days Off chip filters to the days-off post");
    await pageB.evaluate(() => setLifeChip327("all"));

    console.log("— (B3) profile tabs + identity line —");
    await pageB.evaluate((id) => openAthlete(id), TK);
    await pageB.waitForFunction(() => { const b = document.getElementById("athleteBoard"); return b && b.textContent.includes("home run"); }, null, { timeout: 15000 });
    const profAll = await pageB.evaluate(() => document.getElementById("athleteBoard").textContent);
    ok(profAll.includes("home run") && profAll.includes("eats on game day"), "(F) All Posts shows the athlete's Highlight + Athlete Life posts");
    await pageB.evaluate(() => setProfileChip317("life"));
    const profLife = await pageB.evaluate(() => document.getElementById("athleteBoard").textContent);
    ok(profLife.includes("eats on game day") && !profLife.includes("home run"), "(F) the Athlete Life tab filters to life posts only");
    await pageB.evaluate(() => setProfileChip317("plays"));
    const profPlays = await pageB.evaluate(() => document.getElementById("athleteBoard").textContent);
    ok(profPlays.includes("home run") && !profPlays.includes("eats on game day") && !profPlays.includes("Beach day"), "(F) the Highlights tab filters to Highlights only");
    await pageB.evaluate((id) => openAthlete(id), NICHOLAS);
    await pageB.waitForFunction(() => (document.getElementById("athleteMeta") || {}).textContent.includes("Beach days"), null, { timeout: 15000 });
    const meta = await pageB.evaluate(() => document.getElementById("athleteMeta").textContent);
    ok(meta === "Baseball · Art · Beach days", `(F) the profile line is sport + identity tags ("${meta}")`);

    console.log("— (B4) upload flow —");
    await pageB.evaluate(() => goSubmitLife327());
    const upState = await pageB.evaluate(() => {
      const form = document.getElementById("uploadForm");
      /* →337 REPAIR: the upload flow's prompt block is one
         line now ("Need an idea? {title}") — #lifePromptTitle327
         is retired; the seeded prompt's presence is read off
         the line itself. */
      return { cat: form.elements.category.value, promptShown: !document.getElementById("lifePromptBlock327").hidden, promptLine: document.getElementById("lifePromptBlock327").textContent.trim(), optinDisabled: !!form.elements.contestOptin.disabled };
    });
    ok(upState.cat === "life" && upState.promptShown && upState.promptLine === `Need an idea? ${PROMPT0.title}`, "(B-i) the prompt door opens the upload flow on Athlete Life with this week's prompt showing");
    ok(upState.optinDisabled === true, "(A) the contest opt-in stands down while Athlete Life is picked");
    await pageB.evaluate(() => { setTagPick327("food"); });
    const tagOn = await pageB.evaluate(() => document.getElementById("uploadForm").elements.tag.value);
    ok(tagOn === "food", "(A) the tag pick writes the hidden tag field");
    await pageB.evaluate(() => { setTagPick327("food"); });
    const tagOff = await pageB.evaluate(() => document.getElementById("uploadForm").elements.tag.value);
    ok(tagOff === "", "(A) tapping the tag again clears it (single optional tag)");
    await pageB.evaluate(() => setKindPick327("plays"));
    const backState = await pageB.evaluate(() => ({ cat: document.getElementById("uploadForm").elements.category.value, promptShown: !document.getElementById("lifePromptBlock327").hidden }));
    ok(backState.cat === "plays" && backState.promptShown === false, "(A) switching back to Highlight restores the default kind + hides the prompt block");
    await pageB.close();

    console.log("— (B5) the life-led hero —");
    const deskB = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await deskB.goto(B.base + "/", { waitUntil: "domcontentloaded" });
    await deskB.waitForFunction(() => typeof LIFE327 !== "undefined" && LIFE327.loaded && !!document.querySelector("#hd302Hero .hd306-track"), null, { timeout: 30000 });
    const deskBase = await deskB.evaluate(() => ({ slides: document.querySelectorAll("#hd302Hero .hd306-slide").length, lifeChip: !!document.querySelector("#hd302Hero .life-hero-chip327"), band: !document.getElementById("hd327Life").hidden, bandTiles: document.querySelectorAll("#hd327LifeRow .hd302-watch-tile").length, bandPrompt: !!document.querySelector("#hd327LifeRow .life-prompt-card327") }));
    ok(deskBase.slides === 3 && deskBase.lifeChip === false, "(D) desktop hero unset: the base carousel stands (3 slides, no life chip)");
    ok(deskBase.band === true && deskBase.bandTiles === 2 && deskBase.bandPrompt === true, "(C) the desktop Athlete Life band renders its tiles + prompt card");
    await jpostB("/api/owner/life-hero327", { playId: L1 }, { "x-owner-token": OWNER });
    await deskB.reload({ waitUntil: "domcontentloaded" });
    await deskB.waitForFunction(() => !!document.querySelector("#hd302Hero .life-hero-chip327"), null, { timeout: 30000 });
    const deskLife = await deskB.evaluate(() => ({ chip: (document.querySelector("#hd302Hero .life-hero-chip327") || {}).textContent || "", arrows: document.querySelectorAll("#hd302Hero .hd306-arrow").length, watchIds: [...document.querySelectorAll("#hd302WatchGrid [onclick]")].map((t) => { const m = (t.getAttribute("onclick") || "").match(/\((\d+)\)/); return m ? Number(m[1]) : null; }) }));
    ok(deskLife.chip === "What Testkid eats on game day", "(D) the desktop life hero carries the video's title as its on-video label");
    ok(deskLife.arrows === 0, "(D) the life hero replaces the carousel (no arrows)");
    ok(deskLife.watchIds.includes(75), "(D) with the life hero set, play 75 is back in the desktop Watch pool");
    await deskB.close();
    const pageB2 = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await pageB2.goto(B.base + "/", { waitUntil: "domcontentloaded" });
    await pageB2.waitForFunction(() => !!document.querySelector("#hm309Hero .life-hero-chip327"), null, { timeout: 30000 });
    const phoneLife = await pageB2.evaluate(() => ({
      chip: (document.querySelector("#hm309Hero .life-hero-chip327") || {}).textContent || "",
      rowIds: [...document.querySelectorAll("#homeMoreGrid230 .hm230-tile")].map((t) => { const m = (t.innerHTML || "").match(/(?:homeOpenPlay232|openPlayDetail)\((\d+)\)/); return m ? Number(m[1]) : null; }),
    }));
    ok(phoneLife.chip === "What Testkid eats on game day", "(D) the phone life hero carries the video's title as its on-video label");
    ok(phoneLife.rowIds.includes(75), "(D) with the life hero set, play 75 appears in the phone Highlights row");
    await pageB2.close();
    await jpostB("/api/owner/life-hero327", { playId: null }, { "x-owner-token": OWNER });

    console.log("— (B6) image posts on the surfaces —");
    const imgBytesB = fs.readFileSync(path.join(NIGHTLY, "uploads", "poster-66.jpg"));
    const upImgB = await uploadFile(B.base, { ...FORM, title: "Testkid's game-day fuel", category: "life", tag: "food" }, "fuel.jpg", imgBytesB, "image/jpeg");
    const IMGB = upImgB.body.id;
    ok(IMGB > 0, `(I) the Boot B photo post lands (id ${IMGB})`);
    await approve(B.base, IMGB);
    const pageB3 = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await pageB3.goto(B.base + "/", { waitUntil: "domcontentloaded" });
    await pageB3.waitForFunction((id) => typeof LIFE327 !== "undefined" && LIFE327.loaded && LIFE327.posts.some((p) => p.id === id), IMGB, { timeout: 30000 });
    const rowImg = await pageB3.evaluate((id) => {
      const tiles = [...document.querySelectorAll("#homeLifeGrid327 .life-tile327")];
      const mine = tiles.map((t) => t.innerHTML).join("");
      return { count: tiles.length, hasDerivative: mine.includes(`poster-${id}`), playBadges: document.querySelectorAll("#homeLifeGrid327 .life-tile327 .hm230-play").length };
    }, IMGB);
    ok(rowImg.count === 3, `(I) the homepage life row now shows all three posts (${rowImg.count})`);
    ok(rowImg.hasDerivative, "(I) the photo tile's visual is the web-sized derivative");
    ok(rowImg.playBadges === 2, "(I) the photo tile carries no play badge (the two video tiles keep theirs)");
    await pageB3.evaluate(() => openLife327());
    const gridImg = await pageB3.evaluate(() => ({ cells: document.querySelectorAll("#lifeGrid327 .life-cell327").length }));
    ok(gridImg.cells === 3, "(I) the browse grid includes the photo post");
    await pageB3.evaluate(() => setLifeChip327("food"));
    const foodImg = await pageB3.evaluate(() => ({ cells: document.querySelectorAll("#lifeGrid327 .life-cell327").length, text: document.getElementById("lifeGrid327").textContent }));
    ok(foodImg.cells === 2 && foodImg.text.includes("game-day fuel"), "(I) the Food chip shows the photo post beside the food video");
    await pageB3.evaluate(() => setLifeChip327("all"));
    await pageB3.evaluate((id) => openPlayDetail(id), IMGB);
    await pageB3.waitForFunction((id) => { const b = document.getElementById("playDetailBody"); return b && b.querySelector(`img[src*="poster-${id}"]`) && b.querySelector(".life-prompt-card327"); }, IMGB, { timeout: 15000 });
    ok(true, "(I) the photo detail shows the photo full-width (derivative) with the prompt card beneath");
    await pageB3.evaluate((id) => openAthlete(id), TK);
    /* The photo post is Testkid's newest — it sits in the
       pinned slot; either way it renders on the profile. */
    await pageB3.waitForFunction(() => { const p = document.getElementById("athlete"); return p && p.textContent.includes("game-day fuel"); }, null, { timeout: 15000 });
    ok(true, "(I) the photo post renders on the athlete's profile (All Posts)");
    await pageB3.close();
  } finally { await stop(B); }

  await browser.close();
  console.log(`\n=== test-r327: ${pass} passed, ${fail} failed ===`);
  if (fail) process.exit(1);
} catch (e) {
  console.error("SUITE ERROR:", e && e.stack || e);
  process.exit(2);
}

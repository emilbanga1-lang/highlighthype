/* Round 337 test — profile isolation, athlete-name links
   everywhere, the feed profile icon, and the Create a
   Post rebuild (Emil + the outside review, 2026-12-06):
   A1 the athlete profile stands alone (body.athlete-open337
      hides every .view-home homepage section — the audit
      found the pre-deck sections and the post-deck battle
      card + brand pillars trailing the profile);
   A2 every printed athlete name links to the profile —
      battle teaser + battle card, desktop battle sides,
      standings + Hall of Fame rows, HotM cards (phone +
      desktop), the feed VS overlay, the feed caption, the
      homepage swipe-feed card — and a name tap never fires
      the host card's own action;
   A3 the Watch feed rail gains a Profile door for the
      current slide's athlete (measured at 390px);
   B4–B8 step 1 rebuilt: "Share your moment" / "What do
      you want to post?", the verbatim kind-card copy, the
      pick buttons directly under the cards ("Add a photo"
      / "Add a video"; Highlight shows Add a video ONLY),
      the verbatim destination line per kind, the weekly
      prompt demoted to one small "Need an idea? …" line
      with no thumbnail, Continue hidden until a file is
      chosen, and the picked-file receipt (preview +
      filename + Remove) for photo and video alike;
   B9 an Athlete Life PHOTO gets the short form — name,
      the picker, one caption line, guardian email OR
      mobile, consent; the standard fields stand down
      client-side and are not required server-side; a life
      VIDEO keeps the full form;
   Item 10 the HH tag is never typed at upload — the
      athlete picker (guardian-contact choices, name
      lookup, explicit new-athlete) writes the hidden
      athleteChoice / athleteKey fields; resolveAthlete's
      same-branch resolves by key alone.
   Fixture PINNED to the 2026-12-02 nightly (the
   test-r299 rule). Charlotte (athlete 89cb1508bbabd5f5,
   HH-5869, plays 50 + 79, guardian Tracyd504@aol.com)
   is the picker + profile fixture athlete; December
   holds play 79 alone → the HotM card's featured mode.
   Rig mirrors test-r336's env (pipeline stages off, keys
   blanked, OWNER_TOKEN set, mail captured). Run from the
   tree root:  node tests/test-r337.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9337;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r337-owner-token";
const CHAR_KEY = "89cb1508bbabd5f5", CHAR_TAG = "HH-5869", CHAR_EMAIL = "Tracyd504@aol.com";
const KAM_KEY = "bf76409cc549a0b2", KAM_TAG = "HH-4454";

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
function upload(fields, filename, bytes, ctype) {
  const boundary = "----hh337" + Math.random().toString(16).slice(2);
  const parts = [];
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${ctype}\r\n\r\n`));
  parts.push(bytes, Buffer.from(`\r\n--${boundary}--\r\n`));
  return req("POST", "/api/highlights", Buffer.concat(parts), { "content-type": `multipart/form-data; boundary=${boundary}` });
}
function bootServer(dataDir, tmpRoot) {
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, OWNER_TOKEN: OWNER,
    SMTP_USER: "r337@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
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
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics —");
  ok(index.includes('src="app.js?v=337"') && index.includes('href="styles.css?v=337"'), "A: index.html pins app.js + styles at v337");
  ok(appJs.includes('classList.toggle("athlete-open337", name === "athlete")') && css.includes("body.athlete-open337 .view-home{display:none}") && css.includes("body.athlete-open337 #deck.view-home{display:block}") && css.includes("body.athlete-open337 #homeShop324,body.athlete-open337 #homeMp326,body.athlete-open337 #homePair311{display:none}"), "A1: showPanel toggles athlete-open337; the CSS hides .view-home under it with the #deck carve-out + the ID-level shop/MP/pair stand-downs");
  ok(index.includes('<h3 id="post">Share your moment</h3>') && index.includes("What do you want to post?"), "B4: the step-1 header + question are the review's words");
  ok(index.includes("Show a play you’re proud of. A game-winner, a skill you finally nailed, or your first hit.") && index.includes("Show your world. Your team, your gear, your game-day rituals, or what you love on a day off."), "B4: both kind cards carry the verbatim copy");
  ok(!index.includes("kind-card-thumb330") && !index.includes("post-kind-highlight.jpg") && !index.includes("post-kind-life.jpg"), "B4: the card thumbnails are gone (no baked play badge, no food photo)");
  ok(index.includes("<span>Add a photo</span>") && index.includes("<span>Add a video</span>") && !index.includes("<span>Upload Photo</span>") && !index.includes("<span>Upload Video</span>"), "B5: the pick buttons read Add a photo / Add a video");
  ok(index.includes('id="kindDest337"') && index.includes("Fans can vote for your play in Hype of the Month.") && appJs.includes("Share it on your athlete profile and in Athlete Life."), "B5: the destination line stands in the markup (Highlight) and in the kind wiring (Athlete Life)");
  ok(index.includes('id="lifePromptBlock327" hidden>Need an idea? <span id="lifePromptText337">') && !index.includes('id="photoNote329"') && !index.includes('id="catNote317"'), "B6: the prompt is one small line; the R329 photo note and the R317 cat note are retired");
  ok(index.includes('id="pickedFile337"') && index.includes('id="pickedThumb337"') && index.includes('id="pickedVideo340"') && index.includes('id="pickedRemove337"') && index.includes('id="createContinue329" hidden'), "B7/B8: the picked-file receipt stands in step 1 and Continue starts hidden (R340: the receipt's frame chip is the picked-video still element)");
  ok(index.includes('id="athletePicker337"') && index.includes('id="pickerPicked337"') && index.includes('id="pickerContact337"') && index.includes('id="pickerMatches337"'), "Item 10: the picker block stands in step 2");
  const formSlice = index.slice(index.indexOf('id="uploadForm"'), index.indexOf('id="uploadSuccess"'));
  ok(!/name="athleteTag"|HH-####|placeholder="[^"]*HH-/i.test(formSlice), "Item 10: no typed HH-tag field anywhere in the upload form");
  ok((formSlice.match(/lp-drop337/g) || []).length >= 6, "B9: the short form's dropped fields are marked (division, sport, tag, story, details, contest, fence tip)");
  ok(appJs.includes("window.syncCreateFile337") && appJs.includes("window.syncLifePhoto337") && appJs.includes("window.resetPicker337") && appJs.includes("window.feedProfile337"), "app.js carries the R337 wiring (receipt, short form, picker, feed door)");
  ok(appJs.includes("feed189-profile337") && css.includes(".feed189-profile337{"), "A3: the feed rail's Profile item + its style");
  ok(serverJs.includes('WHERE athlete_key=?").get(String(athleteKey))') && !serverJs.includes("athlete_key=? AND name_norm=?"), "Item 10: resolveAthlete's same-branch resolves by key alone");
  ok(serverJs.includes("sport: db.prepare(\"SELECT sport FROM highlights WHERE athlete_id=? AND sport<>'' ORDER BY id DESC LIMIT 1\")") && serverJs.includes("athletes.push({ athlete_id: a.athlete_key, tag: a.tag, name: a.display_name, team, sport, playCount })"), "Item 10: check + lookup carry the additive sport field");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r337-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const { srv, log } = bootServer(tmpRoot, tmpRoot);
  let browser = null;
  try {
    await waitUp(log);
    const db = new DatabaseSync(path.join(tmpRoot, "highlighthype.db"), { readOnly: true });

    /* ---------- (B) picker API + life-photo server truth ---------- */
    console.log("— (B) picker API + the life-photo server contract —");
    const chk = await get(`/api/athletes/check?name=${encodeURIComponent("Charlotte")}`);
    const cm = chk.json && chk.json.matches && chk.json.matches.find((m) => m.athleteKey === CHAR_KEY);
    ok(!!cm && cm.tag === CHAR_TAG && cm.sport === "martialarts", `B: check?name=Charlotte finds her with tag ${CHAR_TAG} and the additive sport (got ${cm ? cm.sport : "no match"})`);
    const lk = await get(`/api/athletes/lookup?email=${encodeURIComponent(CHAR_EMAIL)}`);
    const la = lk.json && lk.json.athletes && lk.json.athletes.find((a) => a.athlete_id === CHAR_KEY);
    ok(!!la && la.sport === "martialarts" && la.playCount >= 2, "B: lookup by the guardian email offers Charlotte with sport + play count");
    const jpg75 = fs.readFileSync(path.join(NIGHTLY, "uploads", "poster-75.jpg"));
    const upApi = await upload({ playerName: "Charlotte", category: "life", title: "API team dinner", notifyEmail: "r337-api@example.com", guardianConsent: "true", athleteChoice: "same", athleteKey: CHAR_KEY }, "dinner.jpg", jpg75, "image/jpeg");
    ok(upApi.status < 300 && upApi.json && upApi.json.athlete_tag === CHAR_TAG, `B: a life photo with NO sport/team/jersey/tag/story fields posts fine and routes to ${CHAR_TAG} via the picked key (status ${upApi.status})`);
    const apiRow = upApi.json ? db.prepare("SELECT athlete_id, athlete_tag, sport, category FROM highlights WHERE id=?").get(upApi.json.id) : null;
    ok(!!apiRow && apiRow.athlete_id === CHAR_KEY && apiRow.sport === "other" && apiRow.category === "life", "B: the row carries Charlotte's athlete_id, the defaulted sport and the life category");
    const jpg51 = fs.readFileSync(path.join(NIGHTLY, "uploads", "poster-51.jpg"));
    const upMismatch = await upload({ playerName: "Char L", category: "life", title: "API mismatch name", notifyEmail: "r337-api2@example.com", guardianConsent: "true", athleteChoice: "same", athleteKey: CHAR_KEY }, "mismatch.jpg", jpg51, "image/jpeg");
    ok(upMismatch.status < 300 && upMismatch.json && upMismatch.json.athlete_tag === CHAR_TAG, "B: a picked key wins even when the typed name differs (no duplicate athlete minted)");
    const jpg66 = fs.readFileSync(path.join(NIGHTLY, "uploads", "poster-66.jpg"));
    const upNew = await upload({ playerName: "Brandnew Kid", category: "life", title: "API new athlete", notifyEmail: "r337-api3@example.com", guardianConsent: "true", athleteChoice: "new", athleteKey: "" }, "newkid.jpg", jpg66, "image/jpeg");
    ok(upNew.status < 300 && upNew.json && /^HH-\d{4}$/.test(upNew.json.athlete_tag || "") && upNew.json.athlete_tag !== CHAR_TAG, "B: the explicit new-athlete choice mints a fresh tag");

    /* ---------- (C) browser: profile isolation + name links ---------- */
    console.log("— (C) browser: A1 isolation, A2 name links, A3 feed door —");
    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log("    (pageerror)", String(e).slice(0, 200)));
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof openAthlete === "function" && typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.length >= 9, null, { timeout: 30000 });

    /* A1 */
    await page.waitForFunction(() => typeof d100 !== "undefined" && d100.daily && d100.daily.available && !!document.querySelector("#homeBattleBody230 .hb255-teaser"), null, { timeout: 30000 });
    const homeDisp = await page.evaluate(() => {
      const g = (s) => { const el = document.querySelector(s); return el ? getComputedStyle(el).display : "absent"; };
      return { battle: g("#homeBattle230"), pillars: g(".trust"), hotm: g("#homeLb230"), hero: g("#homeHero309") };
    });
    await page.evaluate((k) => openAthlete(k), CHAR_KEY);
    await page.waitForFunction(() => document.querySelector("#athlete")?.classList.contains("active") && (document.querySelector("#athleteName")?.textContent || "").includes("Charlotte"), null, { timeout: 20000 });
    const profDisp = await page.evaluate(() => {
      const g = (s) => { const el = document.querySelector(s); return el ? getComputedStyle(el).display : "absent"; };
      return { battle: g("#homeBattle230"), pillars: g(".trust"), hotm: g("#homeLb230"), hero: g("#homeHero309"), feed: g("#homeFeed265"), shop: g("#homeShop324"), mp: g("#homeMp326"), athlete: g("#athlete"), cls: document.body.classList.contains("athlete-open337") };
    });
    ok(profDisp.cls && profDisp.battle === "none" && profDisp.pillars === "none" && profDisp.hotm === "none" && profDisp.hero === "none" && profDisp.feed === "none" && profDisp.shop === "none" && profDisp.mp === "none" && profDisp.athlete !== "none",
      `A1: on the profile every homepage section stands down (battle ${profDisp.battle}, pillars ${profDisp.pillars}, HotM ${profDisp.hotm}, hero ${profDisp.hero}, feed ${profDisp.feed}, shop ${profDisp.shop}, mp ${profDisp.mp}) while the profile shows; on home they stood at battle ${homeDisp.battle}, pillars ${homeDisp.pillars}`);
    await page.evaluate(() => showPanel("plays"));
    const clsGone = await page.evaluate(() => !document.body.classList.contains("athlete-open337"));
    ok(clsGone, "A1: leaving the profile removes athlete-open337 (the homepage sections return with the home view)");

    /* A2 — HotM card (featured mode: December holds play 79 alone) */
    await page.evaluate(() => showPanel("plays"));
    await page.waitForSelector("#homeLbRows230 .hlb333-name button.athlete-link", { timeout: 20000 });
    const hotmName = await page.evaluate(() => document.querySelector("#homeLbRows230 .hlb333-name button.athlete-link").textContent.trim());
    await page.click("#homeLbRows230 .hlb333-name button.athlete-link");
    await page.waitForFunction(() => document.querySelector("#athlete")?.classList.contains("active"), null, { timeout: 20000 });
    const hotmFeed = await page.evaluate(() => typeof feed189 !== "undefined" ? !!feed189.open : false);
    ok(hotmName === "Charlotte" && !hotmFeed, "A2: the HotM card's name is a profile link — tapping it opens Charlotte's profile, not the play");

    /* A2 — standings + Hall of Fame rows (the shared renderer) */
    const fameHtml = await page.evaluate(() => {
      const p = ALL_PLAYS.find((x) => x.id === 79);
      return { row: fameRowHtml134(p, 0, {}), fame: fameRowHtml134(p, 0, { fame297: true }) };
    });
    ok(fameHtml.row.includes(`openAthlete('${CHAR_KEY}')`) && fameHtml.fame.includes(`openAthlete('${CHAR_KEY}')`), "A2: the standings row and the Hall of Fame row both link the name to the profile");

    /* A2 — battle teaser + battle card */
    await page.evaluate(() => showPanel("plays"));
    await page.waitForSelector("#homeBattleBody230 .hb255-teaser", { state: "visible", timeout: 30000 });
    const teaserName = page.locator("#homeBattleBody230 .hb255-teaser button.hb255-nm326").first();
    ok(await teaserName.count() === 1, "A2: the battle teaser's names are real link buttons inside the (now div) teaser");
    const teaserNameText = (await teaserName.textContent()).trim();
    await teaserName.click();
    await page.waitForFunction(() => document.querySelector("#athlete")?.classList.contains("active"), null, { timeout: 20000 });
    /* Round 339 repair (2026-12-07): wait for the NAME, not
       just the view — openAthlete flips .active before the
       profile fetch lands the name, and the bare .active
       wait raced the fetch under load (the same wait the A1
       step above already makes). The assert below is
       unchanged. */
    await page.waitForFunction((n) => (document.querySelector("#athleteName")?.textContent || "").includes(n), teaserNameText.split(" ")[0], { timeout: 20000 });
    const teaserState = await page.evaluate(() => ({ open: typeof homeBattle255 !== "undefined" ? !!homeBattle255.open : null, name: (document.querySelector("#athleteName") || {}).textContent || "" }));
    ok(teaserState.open === false && teaserState.name.includes(teaserNameText.split(" ")[0]), `A2: tapping the teaser's name opens ${teaserNameText}'s profile and does NOT open the battle`);
    await page.evaluate(() => showPanel("plays"));
    await page.waitForSelector("#homeBattleBody230 .hb255-teaser", { state: "visible", timeout: 20000 });
    await page.click("#homeBattleBody230 .hb255-teaser");
    await page.waitForSelector("#homeBattleBody230 .hb230-card .hb230-info button.athlete-link", { timeout: 20000 });
    await page.click("#homeBattleBody230 .hb230-card .hb230-info button.athlete-link >> nth=0");
    await page.waitForFunction(() => document.querySelector("#athlete")?.classList.contains("active"), null, { timeout: 20000 });
    const pickState = await page.evaluate(() => typeof d100 !== "undefined" && d100.daily ? d100.daily.yourPick : "n/a");
    ok(!pickState, "A2: the battle card's name links to the profile and casts no pick");

    /* A2 — feed VS overlay names */
    const vsHtml = await page.evaluate(() => {
      feed189.battle = { a: 79, b: 75 };
      const cur = findPlay(79);
      const html = feedVsHtml189(cur);
      feed189.battle = null;
      return html;
    });
    ok(vsHtml.includes(`openAthlete('${CHAR_KEY}')`) && vsHtml.includes(`openAthlete('${KAM_KEY}')`), "A2: the feed battle overlay links both athletes' names");

    /* A3 — the feed rail Profile door, measured at 390px */
    await page.evaluate(() => showPanel("plays"));
    await page.evaluate(() => window.openFeed189([79], 79, null));
    await page.waitForSelector('[data-feed-slide="79"] .feed189-profile337', { timeout: 20000 });
    const rail = await page.evaluate(() => {
      const slide = document.querySelector('[data-feed-slide="79"]');
      const items = [...slide.querySelectorAll(".feed189-rail .feed189-railitem")].map((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; });
      const prof = slide.querySelector(".feed189-profile337").getBoundingClientRect();
      return { items, prof: { left: prof.left, right: prof.right, width: prof.width } };
    });
    const railSorted = [...rail.items].sort((a, b) => a.top - b.top);
    const noOverlap = railSorted.every((it, i) => i === 0 || it.top >= railSorted[i - 1].bottom - 1);
    ok(rail.items.length >= 4 && noOverlap && rail.prof.right <= 390 && rail.prof.width >= 44, `A3: the rail carries ${rail.items.length} items at 390px with no overlap; the Profile button is ${rail.prof.width}px wide, right edge ${Math.round(rail.prof.right)}`);
    await page.click('[data-feed-slide="79"] .feed189-profile337');
    await page.waitForFunction(() => document.querySelector("#athlete")?.classList.contains("active") && (document.querySelector("#athleteName")?.textContent || "").includes("Charlotte"), null, { timeout: 20000 });
    const feedClosed = await page.evaluate(() => typeof feed189 !== "undefined" ? !feed189.open : false);
    ok(feedClosed, "A3: the Profile door opens the slide athlete's profile and closes the feed");

    /* ---------- (D) browser: step 1 rebuild + short form + picker e2e ---------- */
    console.log("— (D) browser: step 1, the short form, the picker —");
    await page.evaluate(() => { showPanel("plays"); goSubmit(); });
    await page.waitForSelector("#uploadForm", { state: "visible", timeout: 20000 });
    const s1 = await page.evaluate(() => {
      const t = (s) => (document.querySelector(s) || {}).textContent?.trim() || "";
      const vis = (s) => { const el = document.querySelector(s); return !!el && !el.hidden && el.getBoundingClientRect().height > 0; };
      return {
        h3: t("#post"), q: t("#catPickLabel317"),
        dPlays: t('[data-kind-pick327="plays"] .kind-card-desc329'), dLife: t('[data-kind-pick327="life"] .kind-card-desc329'),
        dest: t("#kindDest337"), photoVis: vis("#uploadPhotoBtn329"), videoVis: vis("#uploadVideoBtn329"),
        contVis: vis("#createContinue329"), pickedVis: vis("#pickedFile337"), thumbs: document.querySelectorAll(".kind-card329 img").length,
      };
    });
    ok(s1.h3 === "Share your moment" && s1.q === "What do you want to post?", `B4: step 1 opens on the review's header + question (got "${s1.h3}" / "${s1.q}")`);
    ok(s1.dPlays === "Show a play you’re proud of. A game-winner, a skill you finally nailed, or your first hit." && s1.dLife === "Show your world. Your team, your gear, your game-day rituals, or what you love on a day off.", "B4: the card copy is verbatim, and no thumbnail rides either card");
    ok(s1.thumbs === 0 && !s1.photoVis && s1.videoVis && s1.dest === "Fans can vote for your play in Hype of the Month.", "B5: under Highlight only Add a video shows, with the Highlight destination line");
    ok(!s1.contVis && !s1.pickedVis, "B7/B8: Continue and the picked-file receipt both start hidden — nothing picked yet");
    const geo1 = await page.evaluate(() => {
      const b = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; };
      return { cards: b(".kind-cards329"), btns: b(".create-file-btns329"), dest: b("#kindDest337") };
    });
    ok(geo1.btns.top >= geo1.cards.bottom && geo1.btns.top - geo1.cards.bottom < 80 && geo1.dest.top >= geo1.btns.bottom, `B5: measured at 390px — the pick buttons sit directly under the cards (gap ${Math.round(geo1.btns.top - geo1.cards.bottom)}px) and the destination line under the buttons`);
    await page.click('[data-kind-pick327="life"]');
    const s1b = await page.evaluate(() => {
      const t = (s) => (document.querySelector(s) || {}).textContent?.trim() || "";
      const vis = (s) => { const el = document.querySelector(s); return !!el && !el.hidden && el.getBoundingClientRect().height > 0; };
      const b = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; };
      return { dest: t("#kindDest337"), photoVis: vis("#uploadPhotoBtn329"), promptVis: vis("#lifePromptBlock327"), prompt: t("#lifePromptBlock327"), promptImgs: document.querySelectorAll("#lifePromptBlock327 img").length, destBox: b("#kindDest337"), promptBox: b("#lifePromptBlock327"), btnsBox: b(".create-file-btns329") };
    });
    ok(s1b.photoVis && s1b.dest === "Share it on your athlete profile and in Athlete Life.", "B5: under Athlete Life both buttons show, with the Athlete Life destination line");
    ok(s1b.promptVis && s1b.prompt.startsWith("Need an idea?") && s1b.prompt.includes("game-day meal") && s1b.promptImgs === 0 && s1b.promptBox.top >= s1b.destBox.bottom, `B6: the prompt is one small line under the destination — "${s1b.prompt}" — with no thumbnail`);

    /* file-selected states */
    const jpg71 = fs.readFileSync(path.join(NIGHTLY, "uploads", "poster-71.jpg"));
    await page.setInputFiles("#fileInput", { name: "dinner.jpg", mimeType: "image/jpeg", buffer: jpg71 });
    await page.waitForFunction(() => { const b = document.querySelector("#pickedFile337"); return b && !b.hidden; }, null, { timeout: 10000 });
    const pickedPhoto = await page.evaluate(() => {
      const img = document.querySelector("#pickedThumb337"), chip = document.querySelector("#pickedVideo340");
      return { imgVis: !img.hidden && img.getBoundingClientRect().width > 0, src: img.getAttribute("src") || "", chipVis: !chip.hidden, name: document.querySelector("#pickedName337").textContent, contVis: !document.querySelector("#createContinue329").hidden };
    });
    ok(pickedPhoto.imgVis && pickedPhoto.src.startsWith("blob:") && !pickedPhoto.chipVis && pickedPhoto.name.includes("dinner.jpg") && pickedPhoto.contVis, `B8: a picked photo shows its thumbnail + filename ("${pickedPhoto.name}") and Continue appears`);
    await page.click("#pickedRemove337");
    const afterRemove = await page.evaluate(() => ({ picked: !document.querySelector("#pickedFile337").hidden, cont: !document.querySelector("#createContinue329").hidden, files: document.querySelector("#fileInput").files.length }));
    ok(!afterRemove.picked && !afterRemove.cont && afterRemove.files === 0, "B8: Remove clears the receipt, hides Continue and empties the pick");
    const mp4s = fs.readdirSync(path.join(NIGHTLY, "uploads")).filter((f) => f.endsWith("-stream.mp4")).map((f) => ({ f, s: fs.statSync(path.join(NIGHTLY, "uploads", f)).size })).sort((a, b) => a.s - b.s);
    await page.setInputFiles("#fileInput", path.join(NIGHTLY, "uploads", mp4s[0].f));
    await page.waitForFunction(() => { const b = document.querySelector("#pickedFile337"); return b && !b.hidden; }, null, { timeout: 10000 });
    const pickedVideo = await page.evaluate(() => {
      const img = document.querySelector("#pickedThumb337"), chip = document.querySelector("#pickedVideo340");
      return { imgVis: !img.hidden, chipVis: !chip.hidden && chip.getBoundingClientRect().width > 0, name: document.querySelector("#pickedName337").textContent, contVis: !document.querySelector("#createContinue329").hidden, lifePhoto: document.querySelector("#uploadForm").classList.contains("lifephoto337") };
    });
    ok(pickedVideo.chipVis && !pickedVideo.imgVis && pickedVideo.name.includes(".mp4") && pickedVideo.contVis && !pickedVideo.lifePhoto, "B8/B9: a picked video shows the still-frame element + filename (R340: a real frame of the clip, not the black ▶ box); a life VIDEO does not trigger the short form");
    await page.click("#pickedRemove337");

    /* the short form's exact field set */
    await page.setInputFiles("#fileInput", { name: "dinner.jpg", mimeType: "image/jpeg", buffer: jpg71 });
    await page.waitForFunction(() => !document.querySelector("#createContinue329").hidden, null, { timeout: 10000 });
    await page.click("#createContinue329");
    await page.waitForFunction(() => document.querySelector("#uploadForm").classList.contains("step2-329"), null, { timeout: 10000 });
    const fields = await page.evaluate(() => {
      const vis = (s) => { const el = document.querySelector(s); return !!el && el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden"; };
      const titleLabel = document.querySelector('input[name="title"]').closest("label").textContent;
      return {
        mode: document.querySelector("#uploadForm").classList.contains("lifephoto337"),
        playerName: vis('input[name="playerName"]'), lastInitial: vis('input[name="lastInitial"]'), picker: vis("#athletePicker337"),
        title: vis('input[name="title"]'), titleLabel, email: vis('input[name="notifyEmail"]'), phone: vis('input[name="guardianPhone"]'), consent: vis('input[name="guardianConsent"]'),
        sport: vis("#sportSelect"), division: vis("[data-div-pick]"), tag: vis("[data-tag-pick327]"), story: vis('textarea[name="story"]'),
        contest: vis('input[name="contestOptin"]'), jersey: vis('input[name="jersey"]'), team: vis('input[name="team"]'), fence: vis(".dz-fence-tip222"),
      };
    });
    ok(fields.mode && fields.playerName && fields.lastInitial && fields.picker && fields.title && fields.email && fields.phone && fields.consent && fields.titleLabel.includes("Caption"),
      "B9: the short form keeps exactly the name, the picker, the caption line, the guardian contact and the consent");
    ok(!fields.sport && !fields.division && !fields.tag && !fields.story && !fields.contest && !fields.jersey && !fields.team && !fields.fence,
      "B9: sport, division, browse tag, story, contest, jersey, team and the fence tip all stand down for a life photo");

    /* the picker e2e: name lookup → pick → submit → profile */
    await page.fill('input[name="playerName"]', "Charlotte");
    await page.waitForSelector(`#pickerMatches337 [data-pick-key337="${CHAR_KEY}"]`, { timeout: 15000 });
    const matchText = await page.evaluate((k) => document.querySelector(`#pickerMatches337 [data-pick-key337="${k}"]`).textContent, CHAR_KEY);
    /* The sport segment is the athlete's MOST RECENT post's
       sport — section B's own API life photos (sport
       defaulted) are newer than her martial-arts plays on
       this shared boot, so the segment reads "Other" here;
       the martialarts value itself is asserted at the API
       level in section B, before those posts existed. */
    ok(matchText.includes("Charlotte") && /· \d+ posts?/.test(matchText), `Item 10: the name lookup surfaces Charlotte with a sport segment + post count ("${matchText.trim()}")`);
    await page.click(`#pickerMatches337 [data-pick-key337="${CHAR_KEY}"]`);
    const pickState2 = await page.evaluate(() => ({
      picked: (document.querySelector("#pickerPicked337") || {}).textContent || "",
      choice: document.querySelector("#uploadForm").elements.athleteChoice.value,
      key: document.querySelector("#uploadForm").elements.athleteKey.value,
    }));
    ok(pickState2.picked.includes("Charlotte") && pickState2.choice === "same" && pickState2.key === CHAR_KEY, "Item 10: the tap picks Charlotte — the tag attaches silently, never typed");
    await page.fill('input[name="title"]', "Team dinner after the win");
    await page.fill('input[name="notifyEmail"]', "r337-e2e@example.com");
    await page.check('input[name="guardianConsent"]');
    await page.click("#uploadForm button[type='submit']");
    await page.waitForFunction(() => { const p = document.querySelector("#uploadSuccess"); return p && !p.hidden; }, null, { timeout: 30000 });
    /* Round 339 repair (2026-12-07): the photo was submitted
       under a NEW contact (r337-e2e@example.com) for an
       athlete who HAS guardians of record — under the
       guardian-of-record rule the outside submitter's own
       lookup no longer lists the post (it is the guardians'
       to manage). The landing itself is unchanged: the play
       sits on Charlotte's record, found here through the
       guardian's lookup, by title. */
    const lkSub = await get(`/api/athletes/lookup?email=${encodeURIComponent("r337-e2e@example.com")}`);
    ok(!(lkSub.json && (lkSub.json.plays || []).some((p) => p.title === "Team dinner after the win")), "Item 10 + B9 (R339): the outside submitter's lookup does NOT list the post — Charlotte's guardians manage it");
    const lkE = await get(`/api/athletes/lookup?email=${encodeURIComponent(CHAR_EMAIL)}`);
    const e2ePlay = lkE.json && lkE.json.plays && lkE.json.plays.find((p) => p.title === "Team dinner after the win");
    ok(!!e2ePlay && e2ePlay.athlete_tag === CHAR_TAG && e2ePlay.athlete_id === CHAR_KEY, `Item 10 + B9: the submitted life photo lands on Charlotte's athlete record (${CHAR_TAG}), not a new one`);
    const apE = await postJson(`/api/highlights/${e2ePlay.id}/status`, { status: "approved" }, OWNER);
    const prof = await get(`/api/profile?athlete_id=${CHAR_KEY}`);
    const profPlay = prof.json && prof.json.profile && prof.json.profile.plays && prof.json.profile.plays.find((p) => p.id === e2ePlay.id);
    ok(apE.status === 200 && !!profPlay && (profPlay.kind === "life" || profPlay.category === "life"), "B9: after approval the post stands on Charlotte's profile as an Athlete Life post");
    const contest = await get("/api/contest");
    const inContest = contest.json && contest.json.entries && contest.json.entries.some((e) => e.id === e2ePlay.id);
    ok(!inContest, "B9: the life photo never enters Hype of the Month (the kind wall holds end to end)");

    /* the contact choices (fresh form state after the success reset) */
    await page.click("#uploadSuccessAnother");
    await page.setInputFiles("#fileInput", path.join(NIGHTLY, "uploads", mp4s[0].f));
    await page.waitForFunction(() => !document.querySelector("#createContinue329").hidden, null, { timeout: 10000 });
    await page.click("#createContinue329");
    await page.fill('input[name="notifyEmail"]', CHAR_EMAIL);
    await page.waitForSelector(`#pickerContact337 [data-pick-key337="${CHAR_KEY}"]`, { timeout: 15000 });
    await page.click(`#pickerContact337 [data-pick-key337="${CHAR_KEY}"]`);
    const contactPick = await page.evaluate(() => ({ picked: (document.querySelector("#pickerPicked337") || {}).textContent || "", key: document.querySelector("#uploadForm").elements.athleteKey.value }));
    ok(contactPick.picked.includes("Charlotte") && contactPick.key === CHAR_KEY, "Item 10: the guardian email offers its athletes as tappable choices — Charlotte picked without typing any tag");
    /* With a pick standing, matches stay out of the way —
       the family taps Change first, then a new name lookup
       runs (the picker's standing rule). */
    await page.click("#pickerChange337");
    await page.fill('input[name="playerName"]', "Kameron");
    await page.fill('input[name="lastInitial"]', "A");
    await page.waitForSelector(`#pickerMatches337 [data-pick-key337="${KAM_KEY}"]`, { timeout: 15000 });
    ok(true, "Item 10: after Change, typing another athlete's name + initial surfaces their match too (Kameron A.)");
    await page.click("#pickerMatches337 [data-pick-new337]");
    const newPick = await page.evaluate(() => ({ choice: document.querySelector("#uploadForm").elements.athleteChoice.value, key: document.querySelector("#uploadForm").elements.athleteKey.value, picked: (document.querySelector("#pickerPicked337") || {}).textContent || "" }));
    ok(newPick.choice === "new" && newPick.key === "" && /new athlete/i.test(newPick.picked), "Item 10: 'This is a new athlete' stays an explicit choice (a fresh tag mints server-side)");

    /* regressions: the standard form stands for Highlight + life video */
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof goSubmit === "function" && typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.length >= 9, null, { timeout: 30000 });
    await page.evaluate(() => goSubmit());
    await page.waitForSelector("#uploadForm", { state: "visible", timeout: 20000 });
    await page.setInputFiles("#fileInput", path.join(NIGHTLY, "uploads", mp4s[0].f));
    await page.waitForFunction(() => !document.querySelector("#createContinue329").hidden, null, { timeout: 10000 });
    await page.click("#createContinue329");
    const std = await page.evaluate(() => {
      const vis = (s) => { const el = document.querySelector(s); return !!el && el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== "none"; };
      return { mode: document.querySelector("#uploadForm").classList.contains("lifephoto337"), sport: vis("#sportSelect"), division: vis("[data-div-pick]"), tag: vis("[data-tag-pick327]"), story: vis('textarea[name="story"]'), contest: vis('input[name="contestOptin"]') };
    });
    ok(!std.mode && std.sport && std.division && std.tag && std.story && std.contest, "Regression: a Highlight video keeps the full standard form");
    await page.evaluate(() => { if (window.showCreateStep329) window.showCreateStep329(1); });
    await page.click('[data-kind-pick327="life"]');
    await page.click("#createContinue329");
    await page.waitForFunction(() => document.querySelector("#uploadForm").classList.contains("step2-329"), null, { timeout: 10000 });
    const lifeVid = await page.evaluate(() => {
      const vis = (s) => { const el = document.querySelector(s); return !!el && el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== "none"; };
      return { mode: document.querySelector("#uploadForm").classList.contains("lifephoto337"), sport: vis("#sportSelect") };
    });
    ok(!lifeVid.mode && lifeVid.sport, "Regression: an Athlete Life VIDEO keeps the full form too (only photos shorten)");

    try { db.close(); } catch {}
  } finally {
    if (browser) { try { await browser.close(); } catch {} }
    await killServer(srv);
    try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {}
  }
  console.log(`\n== test-r337: ${pass} passed, ${fail} failed ==`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

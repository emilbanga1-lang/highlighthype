/* Round 330 test — Hype Frame Studio fixes (Emil + Dyanna,
   2026-12-06; spec: r330-studio-fixes-spec-2026-12-06.md):
   (1) the Hoodie · Cards · Both selector is GONE from both
   studio surfaces; (2) three directly selectable items —
   Hype Frame Hoodie $110 · Moment Pack $49.99 · Crown
   Edition ($50 with the pack, $64.99 alone) — tap toggles,
   the sticky subtotal follows (Pack+Crown $99.99 free
   shipping; Hoodie+Pack+Crown $209.99); (3) fresh studio
   entry defaults to Hoodie + Pack + Crown ($209.99);
   (4) the size selector + the spelling confirmation apply
   ONLY when the hoodie is in the order, and an empty
   selection cannot proceed to Review (inline prompt);
   (5) the build section's Crown stands OUT of its slab —
   the bare gold card, centered on its own row, dark
   ground, the R329 gold glow + frame; (6) DEFECT: the
   "Make a Hype Frame" choice modal must NOT fire on
   Review Order — a browse session goes straight to
   Review and can send against its seed play; (7) DEFECT:
   entering the studio is a clean view — every .view-home
   section (the homepage shop + Moment Pack blocks
   included) computes display:none while the studio is
   open, and the landing is the studio top; (8) the
   studio's Back button is origin-aware: a play entry
   returns to that play's detail, a homepage-door entry
   returns to the homepage top, anything else falls back
   to the board.
   Fixture PINNED to the 2026-12-02 nightly. Rig mirrors
   test-r329's env. Run from the hosting tree root:
   node test-r330.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY_A = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-02");
const OWNER = "r330-owner-token";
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
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r330-"));
  fs.cpSync(nightly, tmpRoot, { recursive: true });
  const state = { tmpRoot, log: "", child: null, base: `http://127.0.0.1:${port}` };
  state.child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r330-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  state.child.stdout.on("data", (d) => { state.log += d; });
  state.child.stderr.on("data", (d) => { state.log += d; });
  return state;
}
async function waitUp(state) { for (let i = 0; i < 90; i++) { try { const h = await get(state.base, "/api/health"); if (h.status === 200) return true; } catch {} await sleep(500); } return false; }
async function stop(state) { if (state.child) { try { state.child.kill("SIGKILL"); } catch {} state.child = null; await sleep(400); } if (state.tmpRoot) { try { fs.rmSync(state.tmpRoot, { recursive: true, force: true }); } catch {} } }
function lastOrder(tmpRoot) {
  const db = new DatabaseSync(path.join(tmpRoot, "highlighthype.db"), { readOnly: true });
  try { return db.prepare("SELECT id, highlight_id, moment_pack, crown_1of1, cards_only, size FROM hype_frame_orders ORDER BY id DESC LIMIT 1").get() || null; }
  finally { db.close(); }
}

try {
  if (!fs.existsSync(path.join(NIGHTLY_A, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY_A);

  /* ---------- (0) statics ---------- */
  console.log("— (0) statics —");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  ok(index.includes("styles.css?v=337") && index.includes("app.js?v=337"), "pins are v330");
  ok(!index.includes("data-mp-mode292") && !index.includes("Hoodie, cards, or both"), "(1) the Hoodie · Cards · Both selector is out of the markup on both surfaces");
  ok(appJs.includes("function hfSelToggle330") && appJs.includes("function hfSelWrite330") && appJs.includes("function hfHoodieIn330") && appJs.includes("function hfSelMode330"), "(2) app.js carries the Round 330 selection model (toggle / writer / readers)");
  ok(index.includes('id="hfSelHoodie330"') && index.includes('id="hfSelHoodieReview330"'), "(2) both surfaces carry the Hype Frame Hoodie toggle item");
  ok(!index.includes('data-mp-opt291="packcrown"') && !index.includes('data-mp-opt287="packcrown"'), "(2) the combined pack+Crown option rows are gone — the combination is two toggles now");
  ok(index.includes('id="hfSelNone330"'), "(4) the nothing-selected prompt element is in the build section");
  ok(index.includes("/mp-sample-crown-bare330.jpg"), "(5) the build Crown stands on the bare-card asset (out of the slab)");
  const EXPLAINER329 = "Your Play. As a Card. Four designs in a sealed pack. The one-of-one Crown Edition is available separately — only one will ever be made for your play.";
  ok((index.split(EXPLAINER329).length - 1) === 2 && (appJs.split(EXPLAINER329).length - 1) === 2, "(hold) the R329 explainer counts are untouched (2 in index.html, 2 in app.js)");
  ok(css.includes("body.hf-studio-open205 #homeShop324") && css.includes("body.hf-studio-open205 #homeMp326"), "(7) styles re-assert the studio-open hide at ID specificity for the phone merch sections");
  const dzLine = (index.match(/<div class="dropzone[^>]*>/) || [""])[0];
  ok(dzLine.includes("step2-329") && !dzLine.includes("step1-329") && index.includes('class="create-media-btn330" id="uploadVideoBtn329"') && index.includes('class="create-media-btn330" id="uploadPhotoBtn329"'), "(9) step 1 carries no dropzone (it renders atop step 2) and the two media pickers share the equal-card class");
  /* →337 REPAIR: the kind-card thumbnails are REMOVED by
     the round (the swing's baked-in play badge + the bagel
     photo read as a video-vs-photo split) — the static now
     pins their absence. */
  ok(!index.includes("post-kind-highlight.jpg") && !index.includes("post-kind-life.jpg") && !index.includes("kind-card-thumb330"), "(9) the kind cards carry NO thumbnails (→337 — the mock crops are retired by the review's video-vs-photo finding)");
  const reviewGateBlock = appJs.slice(appJs.indexOf("wireHf222"), appJs.indexOf("wireHf222") + 4200);
  ok(!reviewGateBlock.includes("hfGatePlay281"), "(6) the Review button's wiring no longer routes through the play-choice gate");
  ok(!appJs.includes('if (hfState.browse281) { if (typeof hfGatePlay281 === "function") hfGatePlay281(); return; }'), "(6) the send's browse backstop gate is cut too — the modal cannot fire anywhere on the review path");

  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

  const A = boot(NIGHTLY_A, 9330);
  try {
    ok(await waitUp(A), "boot A (2026-12-02 fixture) comes up");
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on("pageerror", (e) => console.log("  PAGEERROR:", e.message));
    await page.goto(A.base + "/", { waitUntil: "load" });
    await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 25000 });
    await sleep(2000);
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const subtotal = () => ev(() => document.querySelector("#hfPriceTop222").textContent.trim());
    const selOf = (sel) => ev((s) => { const el = document.querySelector(s); return el ? { sel: el.classList.contains("sel"), checked: el.getAttribute("aria-checked") } : null; }, sel);
    const click = (sel) => ev((s) => { const el = document.querySelector(s); if (!el) return false; el.click(); return true; }, sel);

    /* ---------- (7) clean studio entry from the homepage door ---------- */
    console.log("— (7) clean view on entry —");
    await ev(() => { document.querySelector("#homeShop324 .hs324-btn").click(); });
    await page.waitForFunction(() => document.body.classList.contains("hf-studio-open205"), null, { timeout: 15000 });
    await sleep(1200);
    const cleanView = await ev(() => {
      const bad = [];
      document.querySelectorAll(".view-home").forEach((el) => { if (el.id !== "deck" && getComputedStyle(el).display !== "none") bad.push(el.id || el.className); });
      return { bad, scrollY: Math.round(window.scrollY), panelTop: Math.round(document.querySelector("#hypeframe").getBoundingClientRect().top) };
    });
    ok(cleanView.bad.length === 0, "(7) every .view-home section (shop + Moment Pack blocks included) is display:none while the studio is open" + (cleanView.bad.length ? " — still visible: " + cleanView.bad.join(",") : ""));
    ok(cleanView.panelTop > -80 && cleanView.panelTop < 160, "(7) the landing is the studio top (panel top " + cleanView.panelTop + "px, scrollY " + cleanView.scrollY + ")");

    /* ---------- (3) defaults on fresh entry ---------- */
    console.log("— (3) defaults —");
    await page.waitForFunction(() => typeof hfState !== "undefined" && hfState.frozen === true, null, { timeout: 25000 }).catch(() => {});
    ok((await subtotal()) === "$209.99", "(3) a fresh studio entry opens at $209.99 (hoodie + pack + Crown) — saw " + (await subtotal()));
    const dSel = await ev(() => ["#hfSelHoodie330", "#hfMpBuildOptPack291", "#hfMpBuildOptCrown291"].map((s) => { const el = document.querySelector(s); return el ? el.classList.contains("sel") : null; }));
    ok(dSel.every((v) => v === true), "(3) all three build toggles stand selected on entry (hoodie / pack / Crown)");

    /* ---------- (5) Crown presentation, measured at 390px ---------- */
    console.log("— (5) Crown presentation —");
    const crownGeo = await ev(() => {
      const btn = document.querySelector("#hfMpBuildOptCrown291");
      const img = btn ? btn.querySelector("img") : null;
      const frame = btn ? btn.querySelector(".hf-mp-crown-frame330") : null;
      const box = btn.closest(".hf-mp-options287");
      if (!btn || !img || !box) return null;
      const br = btn.getBoundingClientRect(), ir = img.getBoundingClientRect(), xr = box.getBoundingClientRect();
      const fcs = frame ? getComputedStyle(frame) : null;
      return { src: img.getAttribute("src"), imgCx: ir.left + ir.width / 2, boxCx: xr.left + xr.width / 2, btnW: br.width, imgW: ir.width, bg: fcs ? fcs.backgroundImage : "", border: fcs ? fcs.borderTopColor : "" };
    });
    ok(!!crownGeo && /mp-sample-crown-bare330\.jpg$/.test(crownGeo.src || ""), "(5) the build Crown image is the bare card (no slab photo)");
    ok(!!crownGeo && Math.abs(crownGeo.imgCx - crownGeo.boxCx) <= 6, "(5) the Crown card is CENTERED in its row at 390px (img center " + (crownGeo && Math.round(crownGeo.imgCx)) + " vs row center " + (crownGeo && Math.round(crownGeo.boxCx)) + ")");
    ok(!!crownGeo && crownGeo.bg.includes("radial-gradient") && /240, 180, 0/.test(crownGeo.border), "(5) the Crown frame carries the gold radial glow + gold border (the R329 treatment)");

    /* ---------- (2) toggle arithmetic ---------- */
    console.log("— (2) toggles —");
    await click("#hfMpBuildOptCrown291");
    ok((await subtotal()) === "$159.99", "(2) Crown tapped out: $159.99 (hoodie + pack) — saw " + (await subtotal()));
    const crownPriceNoCombo = await ev(() => document.querySelector("#hfMpBuildOptCrown291 .hf-mp-opt-price287").textContent.trim());
    ok(crownPriceNoCombo === "$50.00", "(2) the Crown's price reads $50.00 while the pack is in — saw " + crownPriceNoCombo);
    await click("#hfMpBuildOptPack291");
    ok((await subtotal()) === "$110.00", "(2) pack tapped out too: $110.00 (hoodie alone) — saw " + (await subtotal()));
    await click("#hfMpBuildOptCrown291");
    ok((await subtotal()) === "$174.99", "(2) Crown alone with the hoodie: $174.99 (the $64.99 standalone) — saw " + (await subtotal()));
    const crownPriceSolo = await ev(() => document.querySelector("#hfMpBuildOptCrown291 .hf-mp-opt-price287").textContent.trim());
    ok(crownPriceSolo === "$64.99", "(2) the Crown's price reads $64.99 with no pack in — saw " + crownPriceSolo);
    await click("#hfMpBuildOptPack291");
    ok((await subtotal()) === "$209.99", "(2) pack back in: $209.99 and the Crown drops to its $50 combo price — saw " + (await subtotal()));

    /* ---------- (4) hoodie-off states + the empty selection ---------- */
    console.log("— (4) hoodie off / empty —");
    const sizeVisible = () => ev(() => { const s = document.querySelector('[data-hf-step256="size"]'); return s ? getComputedStyle(s).display !== "none" : null; });
    ok((await sizeVisible()) === true, "(4) the size section shows while the hoodie is in the order");
    await click("#hfSelHoodie330");
    ok((await subtotal()) === "$99.99", "(4) hoodie tapped out: $99.99 (pack + Crown, cards only) — saw " + (await subtotal()));
    ok((await sizeVisible()) === false, "(4) the size section stands down when the hoodie is out");
    const priceLineHidden = await ev(() => document.querySelector("#hfPriceLine320").hidden);
    ok(priceLineHidden === true, "(4) the studio header's hoodie price line hides when no hoodie is in the order");
    await click("#hfMpBuildOptPack291"); await click("#hfMpBuildOptCrown291");
    ok((await subtotal()) === "$0.00", "(4) everything tapped out: the subtotal is $0.00 — saw " + (await subtotal()));
    const nonePrompt = await ev(() => { const el = document.querySelector("#hfSelNone330"); return el ? !el.hidden && getComputedStyle(el).display !== "none" : false; });
    ok(nonePrompt === true, "(4) the inline pick-something prompt shows on the empty selection");
    await click("#hfReviewBtn215");
    await sleep(700);
    const blocked = await ev(() => ({ screen: hfState.screen215, modal: document.querySelector("#hfChoiceModal").hidden }));
    ok(blocked.screen === "product" && blocked.modal === true, "(4)+(6) Review on an empty selection holds on the build screen and no modal fires");
    await click("#hfSelHoodie330");
    ok((await sizeVisible()) === true, "(4) the size section returns with the hoodie");

    /* ---------- (6)+(2) play-attached order, full bundle ---------- */
    console.log("— (6) review path, attached play —");
    await click("#hfMpBuildOptPack291"); await click("#hfMpBuildOptCrown291");
    await click('[data-hf-size="YM"]');
    await click("#hfReviewBtn215");
    await sleep(900);
    const rev1 = await ev(() => ({ screen: hfState.screen215, modal: document.querySelector("#hfChoiceModal").hidden, grand: document.querySelector("#hfTotalGrand287").textContent.trim(), ship: document.querySelector("#hfTotalShip287").textContent.trim() }));
    ok(rev1.screen === "review" && rev1.modal === true, "(6) Review Order goes straight to the Review screen — the Make a Hype Frame modal never appears");
    ok(rev1.grand === "$209.99" && rev1.ship === "Free", "(2) Review totals: $209.99 with Free shipping for the full bundle — saw " + rev1.grand + " / " + rev1.ship);
    const revToggles = await ev(() => ["#hfSelHoodieReview330", "#hfMpOptPack287", "#hfMpOptCrown287"].map((s) => { const el = document.querySelector(s); return el ? el.classList.contains("sel") : null; }));
    ok(revToggles.every((v) => v === true), "(2) the Review card's three toggles mirror the build pick");
    /* hoodie off on Review: the confirmation stands down */
    await click("#hfSelHoodieReview330");
    await sleep(300);
    const revCards = await ev(() => ({
      grand: document.querySelector("#hfTotalGrand287").textContent.trim(),
      hoodieRow: getComputedStyle(document.querySelector("#hfTotalHoodieRow287")).display,
      noHoodie: !document.querySelector("#hfNoHoodie287").hidden,
      confirmLabel: (() => { const c = document.querySelector("#hfConfirm256"); const l = c && c.closest("label"); return l ? l.style.display : ""; })(),
      sendDisabled: document.querySelector("#hfOrderForm button[type=submit]").disabled,
    }));
    ok(revCards.grand === "$99.99" && revCards.hoodieRow === "none" && revCards.noHoodie === true, "(4) hoodie out on Review: totals drop the hoodie ($99.99) and the no-hoodie line shows");
    ok(revCards.confirmLabel === "none" && revCards.sendDisabled === false, "(4) the spelling confirmation stands down (row hidden, send not held) when no hoodie is in the order");
    await click("#hfSelHoodieReview330");
    await sleep(300);

    /* ---------- (8a) back to the play ---------- */
    console.log("— (8) origin-aware back —");
    await ev(() => { if (typeof hfShowScreen215 === "function") hfShowScreen215("product"); });
    await click("#hfBackBtn246");
    await sleep(900);
    const backBoard1 = await ev(() => document.querySelector("#plays").classList.contains("active"));
    ok(backBoard1 === true, "(8) back from a board entry lands on the board (the standing fallback shape)");
    await ev(() => { window.openPlayDetail(71); });
    await sleep(700);
    await ev(() => { window.openHypeFrame(71); });
    await page.waitForFunction(() => document.body.classList.contains("hf-studio-open205"), null, { timeout: 15000 });
    await sleep(600);
    await click("#hfBackBtn246");
    await sleep(900);
    const backPlay = await ev(() => ({ detail: !document.querySelector("#playDetail").hidden, id: typeof detailPlayId !== "undefined" ? detailPlayId : null, studio: document.body.classList.contains("hf-studio-open205") }));
    ok(backPlay.detail === true && backPlay.id === 71 && backPlay.studio === false, "(8) back from play 71's Frame entry returns to play 71's detail — saw detail=" + backPlay.detail + " id=" + backPlay.id);

    /* ---------- (8b) back to the homepage ---------- */
    await ev(() => { if (typeof window.closePlayDetail === "function") window.closePlayDetail(); else document.querySelector("#playDetail").hidden = true; });
    await ev(() => { window.goHome(); });
    await sleep(800);
    await ev(() => { window.scrollTo(0, 1400); });
    await sleep(400);
    await ev(() => { window.openHfStudio281(); });
    await page.waitForFunction(() => document.body.classList.contains("hf-studio-open205"), null, { timeout: 15000 });
    await sleep(600);
    await click("#hfBackBtn246");
    await sleep(1200);
    const backHome = await ev(() => ({ plays: document.querySelector("#plays").classList.contains("active"), y: Math.round(window.scrollY) }));
    ok(backHome.plays === true && backHome.y < 60, "(8) back from a homepage-door (browse) entry returns to the homepage top — scrollY " + backHome.y);

    /* ---------- (6) browse session sends against its seed ---------- */
    console.log("— (6) browse send —");
    await ev(() => { window.openHfStudio281(); });
    await page.waitForFunction(() => document.body.classList.contains("hf-studio-open205"), null, { timeout: 15000 });
    await page.waitForFunction(() => typeof hfState !== "undefined" && hfState.frozen === true, null, { timeout: 25000 }).catch(() => {});
    ok((await subtotal()) === "$209.99", "(3) a browse entry also opens on the $209.99 defaults — saw " + (await subtotal()));
    await click('[data-hf-size="YL"]');
    await click("#hfReviewBtn215");
    await sleep(900);
    const revBrowse = await ev(() => ({ screen: hfState.screen215, modal: document.querySelector("#hfChoiceModal").hidden }));
    ok(revBrowse.screen === "review" && revBrowse.modal === true, "(6) BROWSE Review goes straight to Review — no play-choice modal");
    await ev(() => { const e = document.querySelector("#hfGuardianEmail"); e.value = "parent330@example.com"; e.dispatchEvent(new Event("input", { bubbles: true })); const j = document.querySelector("#hfJersey"); if (j && !j.value) { j.value = "7"; j.dispatchEvent(new Event("input", { bubbles: true })); } document.querySelector("#hfConfirm256").click(); });
    const preBrowse = lastOrder(A.tmpRoot);
    const preBrowseId = preBrowse ? preBrowse.id : 0;
    await ev(() => { document.querySelector("#hfOrderForm").requestSubmit(); });
    await sleep(2500);
    const thanksBrowse = await ev(() => hfState.screen215);
    ok(thanksBrowse === "thanks", "(6) the browse order sends (Thank You screen) against the seed play — screen " + thanksBrowse);
    const ordBrowse = lastOrder(A.tmpRoot);
    ok(!!ordBrowse && ordBrowse.id > preBrowseId && ordBrowse.highlight_id === 75 && ordBrowse.moment_pack === 1 && ordBrowse.crown_1of1 === 1 && ordBrowse.cards_only === 0, "(6)+(2) the browse order row: play 75, pack + Crown in, hoodie in (cards_only=0) — saw " + JSON.stringify(ordBrowse));

    /* ---------- (4) cards-only send (the R318 bypass, new model) ---------- */
    console.log("— (4) cards-only send —");
    await ev(() => { window.openHypeFrame(75); });
    await page.waitForFunction(() => typeof hfState !== "undefined" && hfState.frozen === true, null, { timeout: 25000 }).catch(() => {});
    await click("#hfSelHoodie330"); await click("#hfMpBuildOptCrown291");
    ok((await subtotal()) === "$49.99", "(4) cards-only pick (pack alone): $49.99 — saw " + (await subtotal()));
    await click("#hfReviewBtn215");
    await sleep(900);
    const revCardsOnly = await ev(() => hfState.screen215);
    ok(revCardsOnly === "review", "(4) cards-only Review is reached with NO size picked (the size gate follows the hoodie alone)");
    await ev(() => { document.querySelector("#hfGuardianEmail").value = "cards330@example.com"; });
    const sendEnabled = await ev(() => !document.querySelector("#hfOrderForm button[type=submit]").disabled);
    ok(sendEnabled === true, "(4) the send is not held by the (hidden) spelling confirmation in a cards-only order");
    const preCards = lastOrder(A.tmpRoot);
    const preCardsId = preCards ? preCards.id : 0;
    await ev(() => { document.querySelector("#hfOrderForm").requestSubmit(); });
    await sleep(2500);
    const ordCards = lastOrder(A.tmpRoot);
    ok(!!ordCards && ordCards.id > preCardsId && ordCards.cards_only === 1 && ordCards.moment_pack === 1 && ordCards.crown_1of1 === 0, "(4) the cards-only order row: cards_only=1, pack in, Crown out — saw " + JSON.stringify(ordCards));

    /* ---------- claimed Crown stands down ---------- */
    console.log("— claimed Crown —");
    await ev(() => { window.openHypeFrame(75); });
    await sleep(800);
    const claimed = await ev(() => {
      hfState.play.crownClaimed = true;
      if (typeof hfMpSync287 === "function") hfMpSync287();
      const b = document.querySelector("#hfMpBuildOptCrown291");
      return { sel: b.classList.contains("sel"), disabled: b.hasAttribute("disabled"), note: !document.querySelector("#hfMpBuildClaimed291").hidden, sub: document.querySelector("#hfPriceTop222").textContent.trim() };
    });
    ok(claimed.sel === false && claimed.disabled === true && claimed.note === true && claimed.sub === "$159.99", "a claimed Crown stands down: toggle off + disabled, the claimed note shows, subtotal $159.99 — saw " + JSON.stringify(claimed));

    /* ---------- (9) Create a Post step 1 layout, measured ---------- */
    console.log("— (9) Create a Post step-1 layout —");
    await ev(() => { goSubmit(); });
    await page.waitForFunction(() => document.body.classList.contains("upload-open"), null, { timeout: 15000 });
    await sleep(600);
    const lay1 = await ev(() => {
      const R = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, bottom: r.bottom }; };
      const cards = [...document.querySelectorAll(".kind-card329")];
      const cont = document.querySelector(".kind-cards329");
      const vid = document.querySelector("#uploadVideoBtn329"), pho = document.querySelector("#uploadPhotoBtn329");
      const sel = cards.find((c) => c.getAttribute("aria-pressed") === "true");
      const unsel = cards.find((c) => c.getAttribute("aria-pressed") !== "true");
      const q = document.querySelector("#catPickLabel317"), ml = document.querySelector("#addMediaLabel329");
      return {
        contW: R(cont).w,
        cards: cards.map(R),
        thumbs: cards.map((c) => { const i = c.querySelector(".kind-card-thumb330"); return i ? i.getAttribute("src") : null; }),
        selBorder: sel ? getComputedStyle(sel).borderTopColor : "",
        unselBorder: unsel ? getComputedStyle(unsel).borderTopColor : "",
        selRadio: sel ? getComputedStyle(sel.querySelector(".kind-card-check329")).backgroundColor : "",
        unselRadio: unsel ? getComputedStyle(unsel.querySelector(".kind-card-check329")).backgroundColor : "",
        qColor: getComputedStyle(q).color, qStyle: getComputedStyle(q).fontStyle,
        mlColor: getComputedStyle(ml).color, mlTransform: getComputedStyle(ml).textTransform,
        vid: R(vid), pho: R(pho), phoHidden: pho.hidden,
        dzDisplay: getComputedStyle(document.querySelector("#dropzone")).display,
        tipDisplay: getComputedStyle(document.querySelector(".dz-fence-tip222")).display,
        cont2: R(document.querySelector("#createContinue329")),
        contHidden: document.querySelector("#createContinue329").hidden,
      };
    });
    ok(lay1.cards.length === 2 && lay1.cards.every((c) => Math.abs(c.w - lay1.contW) <= 2) && lay1.cards[1].y >= lay1.cards[0].bottom - 1, "(9) the kind cards STACK full-width at 390px (widths " + lay1.cards.map((c) => Math.round(c.w)).join("/") + " of " + Math.round(lay1.contW) + ", second below the first)");
    ok(lay1.thumbs[0] === null && lay1.thumbs[1] === null, "(9) neither kind card carries a thumbnail (→337)");
    ok(lay1.selBorder !== lay1.unselBorder && lay1.selRadio === "rgb(200, 255, 0)" && lay1.unselRadio === "rgba(0, 0, 0, 0)", "(9) the selected card keeps the green outline with a green filled check; the other radio stands empty (sel bg " + lay1.selRadio + ", unsel bg " + lay1.unselRadio + ")");
    /* →337: the prompt kicker the gold was compared against
       is retired with the prompt card; the question keeps
       the site gold (#d4af37) in italic display type. */
    ok(lay1.qColor === "rgb(212, 175, 55)" && lay1.qStyle === "italic", "(9) 'What do you want to post?' renders in the site's GOLD, italic display type (color " + lay1.qColor + ")");
    ok(lay1.mlColor === "rgb(255, 255, 255)" && lay1.mlTransform === "none", "(9) 'Add a photo or video' is a plain white label, not green caps");
    ok(lay1.phoHidden === true && lay1.vid.h >= 100, "(9) under Highlight the photo button is HIDDEN (→337 — was disabled + note) and the video card stands tall (" + Math.round(lay1.vid.w) + "×" + Math.round(lay1.vid.h) + ")");
    ok(lay1.dzDisplay === "none" && lay1.tipDisplay === "none", "(9) neither the legacy dropzone nor the fence tip renders in step 1");
    ok(lay1.contHidden === true, "(9) Continue starts hidden — it appears only once a file is chosen (→337)");
    await click('button[data-kind-pick327="life"]');
    await sleep(400);
    const lay2 = await ev(() => { const line = document.querySelector("#lifePromptBlock327"); const cs = getComputedStyle(line); const R = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, w: r.width, h: r.height }; }; return { phoHidden: document.querySelector("#uploadPhotoBtn329").hidden, pho: R(document.querySelector("#uploadPhotoBtn329")), vid: R(document.querySelector("#uploadVideoBtn329")), promptShown: !line.hidden, promptText: line.textContent.trim(), promptSize: parseFloat(cs.fontSize) }; });
    ok(lay2.phoHidden === false && Math.abs(lay2.vid.w - lay2.pho.w) <= 2 && Math.abs(lay2.vid.h - lay2.pho.h) <= 2 && lay2.pho.x < lay2.vid.x, "(9) under Athlete Life both media buttons show as the EQUAL tall pair — Photo left, Video right (photo " + Math.round(lay2.pho.w) + "×" + Math.round(lay2.pho.h) + " vs video " + Math.round(lay2.vid.w) + "×" + Math.round(lay2.vid.h) + ")");
    ok(lay2.promptShown === true && lay2.promptText.startsWith("Need an idea? ") && lay2.promptSize <= 13.5, "(9) the prompt is demoted to one small line under Athlete Life (→337: \"" + lay2.promptText + "\", " + lay2.promptSize + "px)");
    /* →337: Continue is gated on a picked file — pick one
       (a fixture clip) before advancing to step 2. */
    const clip330 = fs.readdirSync(path.join(A.tmpRoot, "uploads")).find((f) => f.endsWith("-stream.mp4"));
    await page.setInputFiles("#fileInput", path.join(A.tmpRoot, "uploads", clip330));
    await page.waitForFunction(() => !document.querySelector("#createContinue329").hidden, null, { timeout: 15000 });
    await click("#createContinue329");
    await sleep(500);
    const lay3 = await ev(() => ({ dz: getComputedStyle(document.querySelector("#dropzone")).display, tip: getComputedStyle(document.querySelector(".dz-fence-tip222")).display }));
    ok(lay3.dz !== "none" && lay3.tip !== "none", "(9) step 2 opens with the dropzone (preview home) and the fence tip under it");

    await page.close();
  } finally { await stop(A); }
  await browser.close();
} catch (e) {
  fail++;
  console.log("  FAIL (exception)", e && e.message);
}

console.log(`\ntest-r330: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

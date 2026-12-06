// Round 287 (2026-12-01, Emil) — the Moment Pack add-on in
// the Hype Frame studio's Review screen, plus cards-only
// orders.
//
// Round 288 (2026-12-01) — the opt-in / totals fix, from live
// verification of R287. Three defects, one root area: (1) the
// pack read as pre-added — the totals rendered on arrival
// with the pack counted, because the .hf-totals287 (grid) and
// .hf-total-row287 (flex) display rules override the [hidden]
// attribute, so every hidden toggle on the totals was inert
// and the static placeholder lines ($159.99 / "Free") showed;
// the same override kept rows for items not in the order on
// screen (defect 2). (2) The shipping label was whatever the
// last sync wrote — in hoodie mode it flipped to "Calculated
// at checkout"; it is now derived from (mode, selection) on
// every sync: hoodie mode always Free, cards-only Free only
// for pack + Crown. (3) Tapping Add committed the pack
// (mpAdded287 + preselected option + ADDED chip); now Add
// only expands (mpOpen287) and an option pick commits. This
// file is extended in place as the R288 suite: section C
// checks REAL visibility (computed display / offsetParent),
// not the hidden property alone, and section D pins the
// arrival state, the per-selection row set, and the shipping
// labels. Two R287 section-C assertions encoded the defects
// (totals $159.99 immediately after the Add tap; "no shipping
// line with the hoodie") and were rewritten with the flow.
//
// The build: between the hoodie summary and the totals, the
// Review screen gains a Moment Pack card (collapsed button →
// expanded fan of the four SAMPLE designs + three explicit
// card options with prices side by side — pack $49.99 · pack
// + Crown $99.99 · Crown only $64.99 — + a fulfillment
// choice). The chosen option rides the hoodie order
// (moment_pack / crown_1of1 columns) or stands alone
// (cards_only — no garment requirements, design_status stays
// ''). The Crown is claimed ATOMICALLY: crown_claims'
// PRIMARY KEY inserts inside the order transaction; a second
// claim gets a 409 with error "crown_claimed" and NO order.
// The play payload carries crownClaimed so the Crown options
// stand down once a play's Crown is gone. Totals: hoodie
// $110 × qty + the option's price (the Crown at $50 with the
// pack, $64.99 alone); cards-only drops the hoodie lines,
// shipping free only for pack + Crown, calculated at checkout
// otherwise; with the hoodie there is no shipping line.
//
// Layers: A. statics. B. API + mail capture on a fixture boot
// (the newest nightly backup's DB, copied — never the backup
// itself). C. real Chromium: the card's states + totals, a
// real submit → Thank You rows, and the browse session's
// disabled card. Pins: app.js v289, styles v289 (swept by
// Round 289; Round 288 changed app.js + index.html only and
// Round 287 is the round under test here).
// Round 292 (2026-12-02) — retargets in place: the Round
// 287 fulfillment radios (#hfMpWithHoodie287 /
// #hfMpCardsOnly287) are REPLACED by the Hoodie · Cards ·
// Both selector (#hfMpModeSegReview292). Section A's
// statics now pin the selector's markers, and section C's
// two fulfillment clicks land on the selector: "Cards"
// for the old cards-only radio, and "Both" for the old
// with-hoodie radio (in the new model Hoodie means NO
// cards — a pick riding with the hoodie is Both). The
// flows, totals and shipping assertions are unchanged.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

const ROOT = new URL(".", import.meta.url).pathname;
let oks = 0, failures = 0;
function assert(cond, msg) { if (cond) { oks++; console.log("ok -", msg); } else { failures++; console.error("FAIL -", msg); } }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const home = read("public/index.html");
const appJs = read("public/app.js");
const server = read("server.js");
const css = read("public/styles.css");
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const OWNER = "owner-287";
const backupRoot = path.join(ROOT, "..", "highlighthype-backups", "nightly");
const nights = fs.readdirSync(backupRoot).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
const BACKUP = path.join(backupRoot, nights[nights.length - 1]);

/* ================= A. statics ================= */
assert(home.includes('src="app.js?v=328"'), "A: app.js pin is v289 (swept by Round 289)");
assert(home.includes('href="styles.css?v=328"'), "A: styles pin is v289 (swept by Round 289)");
for (const s of ['id="hfMpCard287"', 'id="hfMpAdd287"', "Add the Moment Pack · $49.99", 'id="hfMpBody287"', "Four cards of this play — The Original · Chrome Hype · Aftershock · Golden Hour.", "Sample designs", 'id="hfMpOptPack287"', 'id="hfMpOptPackCrown287"', "Moment Pack + Crown Edition 1/1", 'id="hfMpOptCrown287"', "Crown Edition 1/1 only", "$99.99", "$64.99", "Gold foil, in a slab case. Only one authenticated Crown will ever be issued for this play.", 'id="hfMpClaimed287"', "The Crown for this play has already been claimed.", "Pick your play first — every pack is made from one play.", 'id="hfMpModeSegReview292"', 'data-mp-mode292="hoodie"', 'data-mp-mode292="cards"', 'data-mp-mode292="both"', "What are you ordering?", 'id="hfTotals287"', 'id="hfTotalGrand287"', 'id="hfTotalCrown287"', 'id="hfTotalPackRow287"', 'id="hfTotalShipRow287"', 'id="hfNoHoodie287"', "Hoodie — not included in this order", 'id="hfMpAddedChip288"'])
  assert(home.includes(s), "A: Review markup carries " + s);
for (const n of ["original", "chrome", "aftershock", "golden", "crown"]) {
  assert(home.includes(`/mp-sample-${n}.jpg`), `A: the ${n} sample image is referenced`);
  const f = path.join(ROOT, "public", `mp-sample-${n}.jpg`);
  assert(fs.existsSync(f) && fs.statSync(f).size > 50000, `A: public/mp-sample-${n}.jpg exists (the approved Kameron sample)`);
}
for (const s of ['id="hfThanksMpRow287"', 'id="hfThanksCrownRow287"', 'id="hfThanksShipRow287"', 'id="hfThanksTotalRow287"'])
  assert(home.includes(s), "A: Thank You markup carries " + s);
assert(css.includes(".hf-mp-card287") && css.includes(".hf-mp-opt287.sel") && css.includes(".hf-totals287"), "A: styles.css carries the Round 287 card + totals rules");
for (const s of ["function hfMpSync287", "function hfMpActive287", "function hfMpValidate287", "HF_MP_PRICE287 = 49.99", "HF_CROWN_STANDALONE287 = 64.99", "momentPack: mpPack287", "crown1of1: mpCrown287", "cardsOnly: mpCardsOnly287", 'err.code === "crown_claimed"', "The Crown for this play was just claimed — you can still order the pack without it.", 'mpOption287: "pack"', "mpOpen287", "hfMpAddedChip288", 'textContent = !cardsOnly ? "Free"'])
  assert(appJs.includes(s), "A: app.js carries " + s);
assert(appJs.includes("if (typeof hfMpSync287 === \"function\") hfMpSync287();") && appJs.slice(appJs.indexOf("function hfReviewSync206"), appJs.indexOf("async function hfSubmitOrder206")).includes("hfMpSync287"), "A: hfReviewSync206 paints the card with the Review sync");
assert(appJs.includes("!mpCardsOnly287 && confirm256"), "A: the spelling-confirmation gate stands down for cards-only");
assert(appJs.includes("mpCardsOnly287 ? hfMpValidate287() : hfValidateOrder206()"), "A: the cards-only send validates on its own gate");
for (const s of ["const MOMENT_PACK_PRICE = 49.99;", "const CROWN_ADDON_PRICE = 50;", "const CROWN_STANDALONE_PRICE = 64.99;", "ADD COLUMN moment_pack INTEGER DEFAULT 0", "ADD COLUMN crown_1of1 INTEGER DEFAULT 0", "ADD COLUMN cards_only INTEGER DEFAULT 0", "CREATE TABLE IF NOT EXISTS crown_claims", "crownClaimed: crownClaimed287(row.id)", 'error: "crown_claimed"', "INSERT INTO crown_claims(highlight_id,order_id,claimed_at)", "hfShopifyCheckoutOn200() && !cardsOnly287", "Moment Pack — 4 cards of this play · $49.99", "Crown Edition 1/1 · $"])
  assert(server.includes(s), "A: server.js carries " + s);

/* ================= B. API + mail capture ================= */
function fixtureDir(tag) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `hh-r287${tag}-`));
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  fs.copyFileSync(path.join(BACKUP, "highlighthype.db"), path.join(dir, "highlighthype.db"));
  return dir;
}
async function boot287(port, dir, mailFile) {
  const child = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: OWNER, SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: mailFile, OPENAI_API_KEY: "", AI_VISION_API_KEY: "", HH_NO_FFMPEG: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" }, stdio: "ignore" });
  for (let i = 0; i < 80; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch {} await wait(250); }
  child.kill("SIGKILL"); throw new Error("FAIL: fixture server did not boot on " + port);
}
{
  const dir = fixtureDir("b");
  const mailFile = path.join(dir, "mail.jsonl");
  const base = "http://127.0.0.1:8994";
  const baseOrders75 = (() => { const db = new DatabaseSync(path.join(dir, "highlighthype.db"), { readOnly: true }); const c = db.prepare("SELECT COUNT(*) c FROM hype_frame_orders WHERE highlight_id=75").get().c; db.close(); return c; })();
  const child = await boot287(8994, dir, mailFile);
  const j = async (p, opts = {}) => { const r = await fetch(base + p, opts); const body = await r.json().catch(() => ({})); return { status: r.status, body }; };
  const mails = () => { try { return fs.readFileSync(mailFile, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  const waitMail = async (addr, bodyPart) => { for (let i = 0; i < 50; i++) { const m = mails().find((x) => x.to === addr && String(x.body || "").includes(bodyPart)); if (m) return m; await wait(150); } return null; };
  const hoodieOrder = (highlightId, guardianEmail, extra = {}) => j("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId, customName: "Test Name", jersey: "", backText: "name", backTextCustom: "", apparel: "hoodie", side: "back", imageStyle: "photo", colorway: "Black", size: "YM", placement: { cx: 50, cy: 42, size: 78 }, guardianName: "Pat Parent", guardianEmail, image: PNG, ...extra }) });
  try {
    /* (1) no pack → unchanged behavior, columns 0 */
    const o1 = await hoodieOrder(71, "plain287@example.com");
    assert(o1.status === 201 && o1.body.momentPack === false && o1.body.cardsOnly === false, "B1: a plain hoodie order lands as before (201, no pack flags)");
    const m1 = await waitMail("plain287@example.com", "Price: $110");
    assert(!!m1 && !String(m1.body).includes("Moment Pack"), "B1: the plain order's summary email carries NO Moment Pack line");

    /* (2) pack → moment_pack + the email lines + total */
    const o2 = await hoodieOrder(71, "pack287@example.com", { momentPack: true });
    assert(o2.status === 201 && o2.body.momentPack === true && o2.body.crown1of1 === false, "B2: the pack order lands with momentPack echoed");
    const m2 = await waitMail("pack287@example.com", "Moment Pack — 4 cards of this play · $49.99");
    assert(!!m2, "B2: the summary email lists the pack line at $49.99");
    assert(!!m2 && String(m2.body).includes("Total: $159.99"), "B2: the summary email total is $159.99 (hoodie + pack)");
    assert(!!m2 && String(m2.html || "").includes("Moment Pack"), "B2: the HTML summary carries the pack row too");

    /* (3) pack + Crown → claim locked, payload flips */
    const o3 = await hoodieOrder(75, "crown287@example.com", { momentPack: true, crown1of1: true });
    assert(o3.status === 201 && o3.body.crown1of1 === true, "B3: the pack + Crown order lands");
    const m3 = await waitMail("crown287@example.com", "Crown Edition 1/1 · $50.00");
    assert(!!m3 && String(m3.body).includes("Total: $209.99"), "B3: the summary email lists the Crown line and the $209.99 total");
    const list3 = await j("/api/highlights");
    const plays3 = Array.isArray(list3.body) ? list3.body : (list3.body.highlights || []);
    const p75 = plays3.find((p) => p.id === 75), p71 = plays3.find((p) => p.id === 71);
    assert(!!p75 && p75.crownClaimed === true, "B3: play 75's payload now reports crownClaimed=true");
    assert(!!p71 && p71.crownClaimed === false, "B3: play 71's payload still reports crownClaimed=false");

    /* (4) second Crown for the same play → 409, nothing created */
    const o4 = await hoodieOrder(75, "second287@example.com", { momentPack: true, crown1of1: true });
    assert(o4.status === 409 && o4.body.error === "crown_claimed", "B4: the second Crown order is refused 409 crown_claimed");
    const o4b = await hoodieOrder(75, "packonly287@example.com", { momentPack: true });
    assert(o4b.status === 201, "B4: a pack-only order for the same play still lands after the Crown is gone");

    /* (6) cards-only → no garment requirements at all */
    const o6 = await j("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: 71, cardsOnly: true, momentPack: true, guardianName: "Cards Parent", guardianEmail: "cardsonly287@example.com" }) });
    assert(o6.status === 201 && o6.body.cardsOnly === true && o6.body.designStatus === "", "B6: a cards-only order lands with NO colorway/size/image in the payload (201, designStatus '')");
    const m6 = await waitMail("cardsonly287@example.com", "Moment Pack — 4 cards of this play · $49.99");
    assert(!!m6, "B6: the cards-only summary email lists the pack line");
    assert(!!m6 && String(m6.body).includes("Shipping: Calculated at checkout") && String(m6.body).includes("Total: $49.99"), "B6: pack alone → shipping calculated at checkout, total $49.99");
    assert(!!m6 && !String(m6.body).includes("Garment:"), "B6: the cards-only email carries NO hoodie lines");
    assert(!!m6 && String(m6.subject).includes("Moment Pack"), "B6: the cards-only subject names the Moment Pack");

    /* (7) cards-only + Crown on a fresh play → claim + 409 */
    const sub = await j("/api/highlights", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Cards Crown Play", sport: "baseball", division: "boys", playerName: "Casey Cards", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: "fam-cards@example.com" }) });
    const ap = await j(`/api/highlights/${sub.body.id}/status`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": OWNER }, body: JSON.stringify({ status: "approved" }) });
    assert(ap.status === 200, "B7: the fresh play is approved");
    const cardsCrown = (email) => j("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: sub.body.id, cardsOnly: true, momentPack: true, crown1of1: true, guardianName: "Cards Parent", guardianEmail: email }) });
    const o7 = await cardsCrown("cardscrown287@example.com");
    assert(o7.status === 201 && o7.body.crown1of1 === true && o7.body.cardsOnly === true, "B7: the cards-only + Crown order lands and claims");
    const m7 = await waitMail("cardscrown287@example.com", "Crown Edition 1/1 · $50.00");
    assert(!!m7 && String(m7.body).includes("Shipping: Free") && String(m7.body).includes("Total: $99.99"), "B7: pack + Crown cards-only → FREE shipping, total $99.99");
    const o7b = await cardsCrown("cardscrown2-287@example.com");
    assert(o7b.status === 409 && o7b.body.error === "crown_claimed", "B7: the second cards-only Crown for the same play is refused 409");

    /* (8) Crown ONLY — cards-only mode and hoodie add-on mode.
       crown1of1 without momentPack is a valid standalone Crown
       at $64.99, priced from the flags. */
    const subQ = await j("/api/highlights", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Crown Only Play", sport: "baseball", division: "boys", playerName: "Quinn Crown", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: "fam-crownonly@example.com" }) });
    const apQ = await j(`/api/highlights/${subQ.body.id}/status`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": OWNER }, body: JSON.stringify({ status: "approved" }) });
    assert(apQ.status === 200, "B8: the Crown-only play is approved");
    const crownOnlyCards = (email) => j("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: subQ.body.id, cardsOnly: true, crown1of1: true, guardianName: "Crown Parent", guardianEmail: email }) });
    const o8a = await crownOnlyCards("crownonly-cards287@example.com");
    assert(o8a.status === 201 && o8a.body.crown1of1 === true && o8a.body.momentPack === false && o8a.body.cardsOnly === true, "B8: the cards-only Crown-only order lands (crown without pack)");
    const m8a = await waitMail("crownonly-cards287@example.com", "Crown Edition 1/1 · $64.99");
    assert(!!m8a, "B8: the Crown-only email prices the Crown at $64.99");
    assert(!!m8a && String(m8a.body).includes("Shipping: Calculated at checkout") && String(m8a.body).includes("Total: $64.99"), "B8: Crown alone → shipping calculated at checkout, total $64.99");
    assert(!!m8a && !String(m8a.body).includes("Moment Pack — 4 cards of this play"), "B8: the Crown-only email carries NO pack line");
    assert(!!m8a && String(m8a.subject).includes("Crown Edition"), "B8: the Crown-only subject names the Crown Edition");
    const o8b = await hoodieOrder(71, "crownonly-hoodie287@example.com", { crown1of1: true });
    assert(o8b.status === 201 && o8b.body.crown1of1 === true && o8b.body.momentPack === false && o8b.body.cardsOnly === false, "B8: the hoodie add-on Crown-only order lands (hoodie + Crown, no pack)");
    const m8b = await waitMail("crownonly-hoodie287@example.com", "Crown Edition 1/1 · $64.99");
    assert(!!m8b && String(m8b.body).includes("Total: $174.99"), "B8: the hoodie + Crown-only total is $174.99 (110 + 64.99)");
    assert(!!m8b && !String(m8b.body).includes("Moment Pack — 4 cards of this play"), "B8: the hoodie Crown-only email carries NO pack line");
    const list8 = await j("/api/highlights");
    const plays8 = Array.isArray(list8.body) ? list8.body : (list8.body.highlights || []);
    assert((plays8.find((p) => p.id === 71) || {}).crownClaimed === true, "B8: play 71's payload now reports crownClaimed=true");

    /* (9) second Crown-only for the same play → 409, both modes */
    const o9a = await crownOnlyCards("crownonly-again287@example.com");
    assert(o9a.status === 409 && o9a.body.error === "crown_claimed", "B9: the second cards-only Crown-only order is refused 409");
    const o9b = await hoodieOrder(71, "crownonly-again287@example.com", { crown1of1: true });
    assert(o9b.status === 409 && o9b.body.error === "crown_claimed", "B9: the second hoodie Crown-only order for play 71 is refused 409");

    /* DB truth after the server stops */
    child.kill("SIGKILL"); await wait(400);
    const db = new DatabaseSync(path.join(dir, "highlighthype.db"), { readOnly: true });
    const rowFor = (email) => db.prepare("SELECT * FROM hype_frame_orders WHERE guardian_email=?").get(email);
    const r1 = rowFor("plain287@example.com");
    assert(!!r1 && r1.moment_pack === 0 && r1.crown_1of1 === 0 && r1.cards_only === 0 && r1.design_status === "awaiting_design", "B1: the plain order's row reads 0/0/0 with the v3 design flow intact");
    const r2 = rowFor("pack287@example.com");
    assert(!!r2 && r2.moment_pack === 1 && r2.crown_1of1 === 0 && r2.cards_only === 0, "B2: the pack order's row reads moment_pack=1");
    const r3 = rowFor("crown287@example.com");
    assert(!!r3 && r3.moment_pack === 1 && r3.crown_1of1 === 1, "B3: the Crown order's row reads moment_pack=1, crown_1of1=1");
    const claim75 = db.prepare("SELECT * FROM crown_claims WHERE highlight_id=75").get();
    assert(!!claim75 && Number(claim75.order_id) === r3.id && !!claim75.claimed_at, "B3: crown_claims holds play 75 against the Crown order's id");
    const count75 = db.prepare("SELECT COUNT(*) c FROM hype_frame_orders WHERE highlight_id=75").get().c;
    assert(count75 === baseOrders75 + 2, "B4: play 75 gained exactly the Crown order + the pack-only order — the 409 created NO order row");
    assert(!rowFor("second287@example.com"), "B4: no order row exists for the refused Crown attempt");
    const r6 = rowFor("cardsonly287@example.com");
    assert(!!r6 && r6.cards_only === 1 && r6.moment_pack === 1 && r6.design_status === "" && r6.colorway === "" && r6.size === "", "B6: the cards-only row reads cards_only=1, moment_pack=1, design_status '', garment fields empty");
    const r7 = rowFor("cardscrown287@example.com");
    assert(!!r7 && r7.cards_only === 1 && r7.crown_1of1 === 1, "B7: the cards-only Crown row reads cards_only=1, crown_1of1=1");
    const r8a = rowFor("crownonly-cards287@example.com");
    assert(!!r8a && r8a.crown_1of1 === 1 && r8a.moment_pack === 0 && r8a.cards_only === 1, "B8: the cards-only Crown-only row reads crown_1of1=1, moment_pack=0, cards_only=1");
    const claimQ = db.prepare("SELECT * FROM crown_claims WHERE highlight_id=?").get(r8a.highlight_id);
    assert(!!claimQ && Number(claimQ.order_id) === r8a.id, "B8: crown_claims holds the Crown-only play against its order");
    const r8b = rowFor("crownonly-hoodie287@example.com");
    assert(!!r8b && r8b.crown_1of1 === 1 && r8b.moment_pack === 0 && r8b.cards_only === 0, "B8: the hoodie Crown-only row reads crown_1of1=1, moment_pack=0, cards_only=0");
    assert(!rowFor("crownonly-again287@example.com"), "B9: no order row exists for either refused Crown-only attempt");
    const claims = db.prepare("SELECT COUNT(*) c FROM crown_claims").get().c;
    assert(claims === 4, "B9: exactly four Crown claims exist (plays 75, 71, and the two fresh plays) — no duplicates");
    db.close();
  } finally { try { child.kill("SIGKILL"); } catch {} }
}

/* ================= C. real Chromium ================= */
{
  const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellRoot = "/home/hatch/.cache/ms-playwright";
  const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
  const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
  assert(fs.existsSync(EXE), "C: the headless Chromium shell is available");
  const dir = fixtureDir("c");
  const mailFile = path.join(dir, "mail.jsonl");
  const base = "http://127.0.0.1:8995";
  const child = await boot287(8995, dir, mailFile);
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
    await page.goto(base + "/", { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
    await page.evaluate(() => window.openHypeFrame(71));
    await page.waitForFunction(() => hfState.frozen && !!hfState.printDataUrl, null, { timeout: 40000 });
    await page.locator('#hfSizes [data-hf-size="YM"]').click();
    await page.locator("#hfReviewBtn215").click();
    await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
    // Round 288: the snapshot reads REAL visibility (computed
    // display + offsetParent), never the hidden property alone
    // — the R287 suite read .hidden while the totals' display
    // rules overrode it, and passed a broken screen.
    const snap288 = () => page.evaluate(() => {
      const V = (s) => { const el = document.querySelector(s); return !!el && getComputedStyle(el).display !== "none" && el.offsetParent !== null; };
      const T = (s) => { const el = document.querySelector(s); return el ? el.textContent : ""; };
      return {
        add: V("#hfMpAdd287"), body: V("#hfMpBody287"), totals: V("#hfTotals287"), off: V("#hfMpOff287"),
        chip: V("#hfMpAddedChip288"), hoodieRow: V("#hfTotalHoodieRow287"), packRow: V("#hfTotalPackRow287"),
        crownRow: V("#hfTotalCrownRow287"), shipRow: V("#hfTotalShipRow287"),
        grand: T("#hfTotalGrand287"), ship: T("#hfTotalShip287"), crownPrice: T("#hfTotalCrown287"),
        fans: document.querySelectorAll(".hf-mp-fan287 img").length,
        selPack: document.querySelector("#hfMpOptPack287").classList.contains("sel"),
        selPackCrown: document.querySelector("#hfMpOptPackCrown287").classList.contains("sel"),
        selCrown: document.querySelector("#hfMpOptCrown287").classList.contains("sel"),
        head: document.querySelector("#hfReview215 .hf-review-head211").style.display,
        noHoodie: V("#hfNoHoodie287"),
      };
    });
    const st0 = await snap288();
    assert(st0.add && !st0.body && !st0.totals && !st0.off, "C: the card opens collapsed — one Add button, no totals (the Review screen as it was)");
    assert(!st0.chip && st0.grand === "$110.00", "D(a): on arrival nothing is added — no ADDED chip, and the painted total is the hoodie alone ($110.00), the pack NOT counted");
    await page.locator("#hfMpAdd287").click();
    const st1 = await snap288();
    assert(st1.body && st1.totals && st1.fans === 4, "C: tapping Add expands the card in place — the four sample designs fan out");
    assert(!st1.chip && !st1.selPack && !st1.selPackCrown && !st1.selCrown && st1.grand === "$110.00" && st1.hoodieRow && !st1.packRow && !st1.crownRow && !st1.shipRow, "D: expanding is not adding — no ADDED chip, no option selected, the totals show the hoodie line alone at $110.00");
    await page.locator("#hfMpOptPack287").click();
    const st1b = await snap288();
    assert(st1b.chip && st1b.selPack && st1b.packRow && !st1b.crownRow && st1b.grand === "$159.99", "C: picking the pack adds it — ADDED shows, total $159.99, and NO Crown line for a pack-only pick");
    assert(st1b.shipRow && st1b.ship === "Free", "D(c): hoodie mode + pack → the shipping line reads Free (the cards ride in the hoodie box)");
    await page.locator("#hfMpOptPackCrown287").click();
    const st2 = await snap288();
    assert(st2.grand === "$209.99" && st2.crownRow && st2.crownPrice === "$50.00" && st2.selPackCrown, "C: pack + Crown → total $209.99, the Crown at its $50 with-pack price (the mock's money)");
    assert(st2.ship === "Free", "D(c): hoodie mode + pack + Crown → shipping Free");
    await page.evaluate(() => { hfMpSync287(); hfMpSync287(); });
    const st2s = await snap288();
    assert(st2s.ship === "Free" && st2s.grand === "$209.99", "D(c): the shipping label is stable across re-syncs — it moves only when the selection does");
    await page.locator("#hfMpRemove287").click();
    const stR = await snap288();
    assert(stR.add && !stR.body && !stR.totals && stR.grand === "$110.00", "D: Remove collapses the card back to the arrival state (Add button, hoodie-only $110.00)");
    await page.locator("#hfMpAdd287").click();
    await page.locator("#hfMpOptCrown287").click();
    const st2b = await snap288();
    assert(st2b.grand === "$174.99" && st2b.crownPrice === "$64.99" && !st2b.packRow, "C: Crown only → the pack line drops out, the Crown at its standalone $64.99, total $174.99");
    assert(st2b.shipRow && st2b.ship === "Free", "D(c): hoodie mode + Crown only → shipping Free, never Calculated at checkout");
    await page.locator("#hfMpOptPackCrown287").click();
    // →292: the old cards-only radio is the selector's Cards position now.
    await page.locator('#hfMpModeSegReview292 [data-mp-mode292="cards"]').click();
    const st3 = await snap288();
    assert(st3.grand === "$99.99" && st3.ship === "Free" && st3.shipRow && !st3.hoodieRow, "C: cards-only + Crown → hoodie line drops out, total $99.99, shipping Free");
    assert(st3.head === "none" && st3.noHoodie, "C: cards-only collapses the hoodie summary to its one line");
    await page.locator("#hfMpOptPack287").click();
    const st3b = await snap288();
    assert(st3b.grand === "$49.99" && st3b.ship === "Calculated at checkout" && !st3b.crownRow && !st3b.hoodieRow, "D(b/c): cards-only pack alone → no Crown line, no hoodie line, shipping Calculated at checkout, total $49.99");
    await page.locator("#hfMpOptCrown287").click();
    const st3c = await snap288();
    assert(st3c.grand === "$64.99" && st3c.ship === "Calculated at checkout" && !st3c.packRow && st3c.crownPrice === "$64.99", "D(b/c): cards-only Crown alone → no pack line, shipping Calculated at checkout, total $64.99");
    await page.locator("#hfMpOptPackCrown287").click();
    // →292: the old with-hoodie radio is the selector's Both position now
    // (Hoodie alone would clear the cards from the order entirely).
    await page.locator('#hfMpModeSegReview292 [data-mp-mode292="both"]').click();
    const st4 = await snap288();
    assert(st4.grand === "$209.99" && st4.head === "" && st4.ship === "Free", "C: back to the hoodie order → the summary and the $209.99 total return, shipping Free");
    // A real submit (confirm gate satisfied) → Thank You rows.
    await page.fill("#hfGuardianEmail", "browser287@example.com");
    await page.locator("#hfConfirm256").click();
    await page.locator("#hfOrderForm button[type=submit]").click();
    await page.waitForFunction(() => { const t = document.querySelector("#hfThanks250"); return !!t && t.offsetParent !== null; }, null, { timeout: 30000 });
    const th = await page.evaluate(() => ({ mp: !document.querySelector("#hfThanksMpRow287").hidden, mpTxt: document.querySelector("#hfThanksMp287").textContent, crown: !document.querySelector("#hfThanksCrownRow287").hidden, crownTxt: document.querySelector("#hfThanksCrown287").textContent, shipRow: !document.querySelector("#hfThanksShipRow287").hidden, total: document.querySelector("#hfThanksTotal287").textContent, garment: document.querySelector("#hfThanksGarment250").parentElement.style.display }));
    assert(th.mp && th.mpTxt.includes("$49.99") && th.crown && th.crownTxt === "$50.00", "C: the Thank You screen lists the Moment Pack and the Crown at its with-pack price");
    assert(th.total.includes("$209.99"), "C: the Thank You total reads $209.99");
    assert(th.garment === "" && !th.shipRow, "C: a hoodie order's Thank You keeps its garment row and shows no shipping line");
    await page.close();

    // Browse session: the card waits for the play pick.
    const bp = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
    await bp.goto(base + "/", { waitUntil: "load", timeout: 60000 });
    await bp.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await bp.waitForFunction(() => typeof window.openHfStudio281 === "function" && (typeof ALL_PLAYS !== "undefined" ? ALL_PLAYS : []).some((p) => p.id === 75), null, { timeout: 30000 });
    await bp.evaluate(() => window.openHfStudio281());
    await bp.waitForFunction(() => hfState.browse281 === true, null, { timeout: 20000 });
    await bp.evaluate(() => hfShowScreen215("review"));
    await bp.waitForTimeout(400);
    const bs = await bp.evaluate(() => ({ off: !document.querySelector("#hfMpOff287").hidden, add: !document.querySelector("#hfMpAdd287").hidden }));
    assert(bs.off && !bs.add, "C: in a browse session the card shows the pick-first note and no Add button");
    await bp.close();
  } finally {
    await browser.close();
    child.kill("SIGKILL");
  }
}

console.log(`\ntest-r287: ${oks} ok, ${failures} failed`);
if (failures) process.exit(1);

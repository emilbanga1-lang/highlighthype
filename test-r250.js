// Round 250 (2026-11-28) — the Review-screen round (Emil's six
// items from his 08:17 screenshot review):
//   1. the hoodie image CENTERS in the Review card;
//   2. the duplicated headline under the photo ("Black hoodie" /
//      "Back print · Hype Frame") is REMOVED;
//   3. the Print placement value is just "Back print" /
//      "Front print" (the technical string is display-retired;
//      the placement data is untouched);
//   4. the config summary line under the guardian name is
//      REMOVED from the Review form;
//   5. the Review content carries bottom clearance for the
//      fixed bars (A2HS) — every line readable with a bar up;
//   6. submit lands on a branded THANK YOU screen and the
//      parent/guardian gets an ORDER SUMMARY EMAIL telling the
//      same story (Round 188 welcome voice; a link-live play's
//      order keeps the Round 249 safety-review line).
// Layers: A. statics; B. API + mail capture on a fresh boot
//    (approved order + link-live order); C. real Chromium on
//    the production-shaped fixture (play 71 cloned from the
//    newest nightly backup): the Review screen's geometry +
//    removals, the A2HS clearance, and a real submit → Thank
//    You screen → the captured summary email.
// Run: node test-r250.js
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = new URL(".", import.meta.url).pathname;
const assert = (cond, msg) => { if (!cond) throw new Error("FAIL: " + msg); console.log("ok -", msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const OWNER = "owner-secret-250";
const MODTOK = "mod-token-250";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

/* ================= A. statics ================= */
const home = read("public/index.html");
const appJs = read("public/app.js");
const css = read("public/styles.css");
const server = read("server.js");

assert(home.includes('src="app.js?v=282"') && home.includes('href="styles.css?v=252"'), "A: index pins app.js v244 / styles v233 (Round 250) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");

/* ---- items 2 + 4: the removals ---- */
assert(!home.includes('id="hfReviewTitle211"') && !home.includes('id="hfReviewLine211"'), "A2: the duplicated headline elements are gone from the Review screen");
assert(!home.includes('id="hfSummary205"'), "A4: the config summary line is gone from the Review form");
assert(!appJs.includes("hfReviewTitle211") && !appJs.includes("hfReviewLine211"), "A2: hfReviewSync206 no longer writes the retired headline");
assert(home.includes('id="hfReviewSize206"') && home.includes('id="hfReviewPlacement206"') && home.includes('id="hfReviewArt206"') && home.includes('id="hfReviewBack206"'), "A2: the Review rows that carry the facts remain");

/* ---- item 3: the placement value ---- */
assert(appJs.includes('placeEl.textContent = hfState.side === "back" ? "Back print" : "Front print"'), "A3: the placement row's value is the side choice alone");
assert(!appJs.includes("centered ${pl.cx}%"), "A3: the technical placement string no longer renders anywhere in app.js");
assert(appJs.includes("placement: hfState.placement"), "A3: the order payload still carries the placement data (display-only change)");

/* ---- item 1: the centering ---- */
assert(css.includes(".hf-review-head211 .hf-review-stage206{margin:0 auto}"), "A1: the Review garment stage centers (auto margins)");

/* ---- item 5: the clearance ---- */
assert(css.includes("#hfReview215{padding-bottom:96px}"), "A5: the Review screen carries base bottom clearance");
assert(css.includes("body.a2hs-open161 #hfReview215{padding-bottom:150px}"), "A5: clearance grows while the A2HS bar shows");
assert(css.includes("body.a2hs-steps161 #hfReview215{padding-bottom:232px}"), "A5: clearance grows further with the iOS steps open");
assert(css.indexOf("body.a2hs-open161 #hfReview215{") > css.indexOf(".a2hs161{position:fixed"), "A5: the clearance rules land after the bar's own rules");

/* ---- item 6: the Thank You screen + the email ---- */
for (const s of ['id="hfThanks250"', "Welcome to the family", "We believe every young athlete should be celebrated.", "Your moment. Your hype.", 'id="hfThanksBack250"', "Back to the board", 'id="hfThanksAthlete250"', 'id="hfThanksGarment250"', 'id="hfThanksSize250"', 'id="hfThanksPrint250"', 'id="hfThanksBackText250"', "Made to order — ships in 5–7 business days.", "logo-header-gold.png"])
  assert(home.includes(s), "A6: the Thank You screen carries " + s);
assert(!home.slice(home.indexOf('id="hfThanks250"'), home.indexOf('id="hfThanks250"') + 2600).includes("generated"), "A6: the Thank You screen never mentions how the artwork is made");
assert(appJs.includes("function hfShowThanks250") && appJs.includes('hfShowScreen215("thanks")'), "A6: the submit lands on the Thank You screen");
assert(appJs.includes('name === "thanks"') && appJs.includes('$("#hfThanks250")'), "A6: hfShowScreen215 knows the third screen");
assert(appJs.includes("r.checkoutUrl") && appJs.includes("Continue to payment"), "A6: the Round 200 checkout end state is untouched (the Thank You screen replaces only the request flow's inline line)");
assert(appJs.includes('$("#hfThanksBack250")') && appJs.includes('typeof hfBack246 === "function"'), "A6: the Thank You back control rides hfBack246 (the studio's own exit)");
for (const s of ["r250SendOrderSummary", "r250OrderText250", "r250OrderHtml250", "Welcome to the HighlightHype family", "Final sale, except defects or damage", "ships in 5–7 business days", "production starts once this play clears its safety review"])
  assert(server.includes(s), "A6: server carries " + s);
assert(server.includes("r250SendOrderSummary({ ...order, id: Number(info.lastInsertRowid) }, play)"), "A6: the summary email fires from the order request path, beside the owner notification");

/* ---- the hard constraints (unchanged flows) ---- */
assert(home.includes("I'm this athlete's parent/guardian, or I have their permission to post this video"), "A: the upload form's guardian attestation is untouched");
assert(home.includes("No payment is collected today. We'll email your parent or guardian to confirm the design before we print."), "A: the studio's parent-confirmation line is untouched");
assert(home.includes("No payment today. A parent or guardian confirms first."), "A: the Review screen's no-payment line is untouched");
assert(server.includes("Request received — we'll email the parent/guardian to confirm before anything is printed."), "A: the order API's response message is unchanged (the contract holds; only the presentation moved)");

/* ================= B. API + mail capture ================= */
const tmpB = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r250-"));
const mailFileB = path.join(tmpB, "mail.jsonl");
const PORTB = 3530, baseB = `http://localhost:${PORTB}`;
const childB = spawn(process.execPath, ["server.js"], { cwd: root, env: { ...process.env, PORT: String(PORTB), DATA_DIR: tmpB, OWNER_TOKEN: OWNER, MODERATE_TOKEN: MODTOK, SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: mailFileB }, stdio: "pipe" });
const jB = async (p, opts = {}) => { const r = await fetch(baseB + p, opts); const body = await r.json().catch(() => ({})); return { status: r.status, body }; };
const mailsB = () => { try { return fs.readFileSync(mailFileB, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const waitMailB = async (addr, subjPart) => { for (let i = 0; i < 40; i++) { const m = mailsB().find((x) => x.to === addr && String(x.subject || "").includes(subjPart)); if (m) return m; await wait(150); } return null; };
const submitPlay = async (email, playerName, title) => (await jB("/api/highlights", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title, sport: "baseball", division: "boys", playerName, videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: email }) })).body;
const order = async (highlightId, guardianEmail) => jB("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId, customName: "Nicholas B.", jersey: "", backText: "name", backTextCustom: "", apparel: "hoodie", side: "back", imageStyle: "photo", colorway: "Black", size: "YM", placement: { cx: 50, cy: 42, size: 78 }, guardianName: "Pat Parent", guardianEmail, image: PNG }) });

try {
  for (let i = 0; i < 60; i++) { try { await fetch(baseB + "/api/health"); break; } catch { await wait(200); } }

  /* ---- an approved play's order → the summary email ---- */
  const a = await submitPlay("fam-a@example.com", "Nicholas Banga", "Order Play A");
  const ap = await jB(`/api/highlights/${a.id}/status`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": OWNER }, body: JSON.stringify({ status: "approved" }) });
  assert(ap.status === 200, "B: play A approved");
  const oA = await order(a.id, "parent250@example.com");
  assert(oA.status === 201 && oA.body.status === "pending-guardian" && !oA.body.checkoutUrl, "B: the order lands as a pending-guardian request (the dark checkout stays dark)");
  assert(oA.body.message === "Request received — we'll email the parent/guardian to confirm before anything is printed.", "B: the API confirmation message is byte-identical to before");
  const ownerMail = await waitMailB("hello@highlighthype.com", "new Hype Frame request");
  assert(!!ownerMail, "B: the owner notification still fires alongside");
  const sumA = await waitMailB("parent250@example.com", "Hype Frame order");
  assert(!!sumA, "B: the parent/guardian received the order summary email");
  assert(String(sumA.subject).includes("Welcome to the family"), "B: the summary rides the welcome subject line");
  const bodyA = String(sumA.body || "");
  for (const s of ["Hi Pat,", "Nicholas Banga's \"Order Play A\" is becoming a HYPE FRAME™", "we believe every young athlete should be celebrated", "Athlete: Nicholas Banga", "Garment: Black hoodie", "Size: Youth M", "Print: Back print", "Back text: Nicholas B.", "Price: $110 — no payment collected today", "A parent or guardian confirms first", "ships in 5–7 business days", "Final sale, except defects or damage", "Your moment. Your hype.", "— The HighlightHype Family"])
    assert(bodyA.includes(s), "B: the summary email says: " + s);
  assert(!bodyA.includes("safety review"), "B: an approved play's summary carries NO safety-review line");
  assert(!!sumA.html && String(sumA.html).includes("Welcome to the family") && String(sumA.html).includes("Youth M") && String(sumA.html).includes("Back print"), "B: the HTML part tells the same story (headline + the same facts)");

  /* ---- a link-live play's order → the safety-review line ---- */
  const b = await submitPlay("fam-b@example.com", "Linky Banga", "Order Play B");
  assert(b.linkLive === true, "B: play B is link-live (the Round 249 state)");
  const oB = await order(b.id, "parent250b@example.com");
  assert(oB.status === 201 && String(oB.body.message).includes("Production starts once this play clears its safety review."), "B: the link-live order response keeps the Round 249 line");
  const sumB = await waitMailB("parent250b@example.com", "Hype Frame order");
  assert(!!sumB && String(sumB.body || "").includes("production starts once this play clears its safety review"), "B: the link-live summary email keeps the safety-review line");
} finally { childB.kill("SIGKILL"); }

/* ================= C. real Chromium =================
   The R247–R249 fixture pattern: a fresh DATA_DIR whose DB
   gets play 71 cloned out of the newest nightly backup. */
const { DatabaseSync } = await import("node:sqlite");
const backupRoot = path.join(root, "..", "highlighthype-backups", "nightly");
const nights = fs.readdirSync(backupRoot).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
const BACKUP = path.join(backupRoot, nights[nights.length - 1]);
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "C: the headless Chromium shell is available");
const tmpC = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r250c-"));
fs.mkdirSync(path.join(tmpC, "uploads"), { recursive: true });
const srcDb = new DatabaseSync(path.join(BACKUP, "highlighthype.db"), { readOnly: true });
const src71 = srcDb.prepare("SELECT * FROM highlights WHERE id=71").get();
srcDb.close();
assert(!!src71 && src71.status === "approved", "C: the fixture carries the approved play 71");
for (const f of [src71.media_url, src71.poster_url, src71.stream_url]) {
  if (!f) continue;
  const name = path.basename(String(f).split("?")[0]);
  const from = path.join(BACKUP, "uploads", name);
  if (fs.existsSync(from)) fs.copyFileSync(from, path.join(tmpC, "uploads", name));
}
const mailFileC = path.join(tmpC, "mail.jsonl");
const PORTC = 3531, baseC = `http://127.0.0.1:${PORTC}`;
const bootC = async () => {
  const ch = spawn(process.execPath, ["server.js"], { cwd: root, env: { ...process.env, PORT: String(PORTC), DATA_DIR: tmpC, OWNER_TOKEN: OWNER, SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: mailFileC, HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" }, stdio: "ignore" });
  for (let i = 0; i < 80; i++) { try { const r = await fetch(baseC + "/api/health"); if (r.ok) return ch; } catch { /* not up yet */ } await wait(250); }
  ch.kill("SIGKILL"); throw new Error("FAIL: the fixture server did not boot");
};
let childC = await bootC();
childC.kill("SIGKILL"); await wait(400);
{
  const db = new DatabaseSync(path.join(tmpC, "highlighthype.db"));
  const row = { ...src71, link_live: 0, link_live_at: "", reject_reason: "", appeal_at: "", appeal_count: 0 };
  const cols = Object.keys(row);
  db.prepare(`INSERT INTO highlights (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).run(...cols.map((c) => row[c]));
  db.close();
}
assert(true, "C: play 71 is seeded into the fixture DB");
childC = await bootC();
const mailsC = () => { try { return fs.readFileSync(mailFileC, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
try {
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const driveToReview = async (page, email) => {
    await page.goto(baseC + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
    await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
    await page.evaluate(() => window.openHypeFrame(71));
    await page.waitForFunction(() => { const s = document.querySelector("#hfStudio"); return !!s && s.offsetParent !== null; }, null, { timeout: 20000 });
    /* let the studio's entry work (poster seed, frame pick)
       settle before the state below is set — a late landing
       must not flip the screen back to the product page */
    await page.waitForFunction(() => !!document.querySelector("#hfName").value, null, { timeout: 20000 });
    await page.waitForTimeout(700);
    await page.evaluate((png) => {
      hfState.frozen = true; hfState.printDataUrl = png; hfState.size = "YM";
      document.querySelector("#hfGuardianEmail").value = "parent250@example.com";
      hfShowScreen215("review");
    }, PNG);
    await page.waitForFunction(() => !document.querySelector("#hfReview215").hidden, null, { timeout: 10000 });
    /* the garment blank loads async and grows the stage by
       its full height — geometry is only honest once it has
       landed (a scroll aimed at the pre-load layout clamps,
       then the growth pushes the last line back down) */
    await page.waitForFunction(() => { const img = document.querySelector("#hfReviewImg206"); return !!img && img.complete && img.naturalHeight > 0; }, null, { timeout: 15000 });
    await page.waitForTimeout(300);
  };

  /* ---- items 1–4 + 6 on the Review screen (bar dismissed) ---- */
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IPHONE_UA });
  const page = await ctx.newPage();
  await page.addInitScript(() => { try { localStorage.setItem("hh_a2hs_dismissed161", "1"); } catch { /* fine */ } });
  await driveToReview(page);
  assert((await page.locator("#hfReviewTitle211").count()) === 0 && (await page.locator("#hfReviewLine211").count()) === 0, "C2: no headline elements under the hoodie photo");
  assert((await page.locator("#hfSummary205").count()) === 0, "C4: no config summary line in the Review form");
  assert((await page.locator("#hfReviewPlacement206").textContent()) === "Back print", "C3: the placement value reads exactly 'Back print'");
  const center = await page.evaluate(() => {
    const stage = document.querySelector(".hf-review-stage206").getBoundingClientRect();
    const card = document.querySelector("#hfReview215").getBoundingClientRect();
    return { stageCx: stage.left + stage.width / 2, cardCx: card.left + card.width / 2, stageW: stage.width };
  });
  assert(Math.abs(center.stageCx - center.cardCx) <= 6, `C1: the hoodie stage is centered in the Review card (stage center ${center.stageCx.toFixed(1)} vs card center ${center.cardCx.toFixed(1)})`);

  /* ---- item 6: a real submit → Thank You + the email ---- */
  // Round 256: the send needs the spelling confirmation ticked.
  await page.locator("#hfConfirm256").check();
  await page.locator("#hfOrderForm button[type=submit]").click();
  await page.waitForFunction(() => !document.querySelector("#hfThanks250").hidden, null, { timeout: 20000 });
  assert(true, "C6: the submit lands on the Thank You screen");
  assert((await page.locator("#hfReview215").isHidden()), "C6: the Review screen steps aside");
  assert((await page.locator("#hfThanks250 h3").textContent()) === "Welcome to the family", "C6: the Thank You headline reads 'Welcome to the family' (it renders in the step-title's uppercase italic)");
  const thanksText = (await page.locator("#hfThanks250").innerText()).replace(/\s+/g, " ");
  for (const s of ["We believe every young athlete should be celebrated.", "Nicholas B.", "Black hoodie", "Youth M", "Back print", "Made to order — ships in 5–7 business days.", "Your moment. Your hype.", "Back to the board"])
    assert(thanksText.includes(s), "C6: the Thank You screen shows: " + s);
  assert((await page.locator("#hfThanksAthlete250").textContent()).includes("Nicholas B"), "C6: the athlete row names the athlete");
  assert((await page.locator("#hfThanksBackText250").textContent()).includes("Nicholas B."), "C6: the back-text row names the exact words");
  assert((await page.locator("#hfThanksNext250").textContent()).includes("parent250@example.com"), "C6: the next step names the guardian email it went to");
  assert((await page.locator("#hfThanksReview250").isHidden()), "C6: no safety-review line for an approved play");
  let sumC = null;
  for (let i = 0; i < 40 && !sumC; i++) { sumC = mailsC().find((m) => m.to === "parent250@example.com" && String(m.subject || "").includes("Hype Frame order")); if (!sumC) await wait(200); }
  assert(!!sumC, "C6: the order summary email was captured for the browser-submitted order");
  const bodyC = String(sumC.body || "");
  for (const s of ["Garment: Black hoodie", "Size: Youth M", "Print: Back print", "Back text: Nicholas B."])
    assert(bodyC.includes(s), "C6: the email tells the same story: " + s);
  /* the way back: the studio's own exit */
  await page.locator("#hfThanksBack250").click();
  await page.waitForFunction(() => document.querySelector("#hfThanks250").hidden || document.querySelector("#hfThanks250").offsetParent === null, null, { timeout: 10000 });
  assert(true, "C6: 'Back to the board' leaves the Thank You screen (hfBack246 — →253: the board landing, verified for this button in test-r253)");
  await ctx.close();

  /* ---- item 5: the clearance, with the A2HS bar up ---- */
  const ctx5 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IPHONE_UA });
  const p5 = await ctx5.newPage();
  await p5.addInitScript(() => { try { localStorage.setItem("hh_a2hs_visits161", "1"); } catch { /* fine */ } });
  await driveToReview(p5);
  let barUp = false;
  for (let i = 0; i < 40 && !barUp; i++) { await p5.waitForTimeout(250); barUp = await p5.evaluate(() => { const b = document.querySelector("#a2hsBar161"); return !!b && !b.hidden && document.body.classList.contains("a2hs-open161"); }); }
  assert(barUp, "C5: the A2HS bar is up over the Review screen (the audit's precondition)");
  const clearance = async () => {
    /* align the Review's own bottom edge with the viewport's
       bottom (an instant jump — the page's smooth scrolling
       plateaus mid-animation and reads as settled) */
    await p5.evaluate(() => { const rev = document.querySelector("#hfReview215"); window.scrollTo({ top: rev.getBoundingClientRect().bottom + window.scrollY - window.innerHeight, behavior: "instant" }); });
    await p5.waitForTimeout(600);
    /* aim once more off the settled layout, in case anything
       above the line was still growing */
    await p5.evaluate(() => { const rev = document.querySelector("#hfReview215"); window.scrollTo({ top: rev.getBoundingClientRect().bottom + window.scrollY - window.innerHeight, behavior: "instant" }); });
    await p5.waitForTimeout(400);
    return p5.evaluate(() => {
      const line = document.querySelector(".hf-review-sub206");
      const bar = document.querySelector("#a2hsBar161");
      const lr = line.getBoundingClientRect(), br = bar.getBoundingClientRect();
      const hit = document.elementFromPoint(lr.left + lr.width / 2, lr.top + lr.height / 2);
      return { lineBottom: lr.bottom, barTop: br.top, hitLine: !!hit && (hit === line || line.contains(hit)), hitDesc: hit ? (hit.id || hit.className || hit.tagName) : "none" };
    });
  };
  const c1 = await clearance();
  assert(c1.lineBottom <= c1.barTop + 1 && c1.hitLine, `C5: with the bar up, the Review's last line sits fully above it and hit-tests to itself (line bottom ${c1.lineBottom.toFixed(0)} vs bar top ${c1.barTop.toFixed(0)}, hit: ${c1.hitDesc})`);
  await p5.locator("#a2hsBtn161").click();
  await p5.waitForTimeout(500);
  assert(await p5.evaluate(() => document.body.classList.contains("a2hs-steps161")), "C5: the iOS steps expand (the taller bar state)");
  const c2 = await clearance();
  assert(c2.lineBottom <= c2.barTop + 1 && c2.hitLine, `C5: with the steps open, the last line still clears the bar (line bottom ${c2.lineBottom.toFixed(0)} vs bar top ${c2.barTop.toFixed(0)}, hit: ${c2.hitDesc})`);
  await ctx5.close();
  await browser.close();
} finally { childC.kill("SIGKILL"); }

console.log("\ntest-r250: ALL PASS");

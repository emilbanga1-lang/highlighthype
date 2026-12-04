// Round 262 (2026-11-28) — the studio images round. Emil,
// looking at the R260 screen: "The 1-4 sections should be
// these actual images" (the four style cards), then "This
// larger image should also be this one" (the stage), then
// the full mockup again: "The big hoodie image is the
// Kameron big one. The smaller images are the Kameron ones."
// Confirmed with a 👍. What this round pins:
//   - EVERY image in the configurator is cropped from Emil's
//     own mockup files (the master mockup B485219D… and the
//     step-1 close-up 8ACDBF6A…): the stage wears the big
//     Kameron illustrated hoodie (hf-sample-stage262.jpg),
//     the side card the mockup's front hoodie
//     (hf-sample-front262.jpg), and the four style cards the
//     illustrated tiles (hf-sample-{ombre,brush,vintage,
//     varsity}262.jpg). Nothing is generated or substituted.
//   - The stage is FIXED (Emil picked "Big image stays this
//     one" over a per-style switching stage): it does NOT
//     repaint on style / name / number / lettering / hoodie
//     color / size changes. The Front/Back toggle + side card
//     swap the two fixed samples; the caption names the side
//     the card shows.
//   - The layered machinery is UNTOUCHED where it matters:
//     it still composes the order's print (the seed still
//     runs) and the Review proofs still render the entry
//     play's own design through hfGarmentPaint211 — only the
//     configurator's stage + side card stopped wearing it
//     (hfGarmentSync206 now paints via hfSamplePaint262 and
//     never calls the layered painter).
//   - Everything else stands: steps 1–5, the settled eight
//     lettering colors (NO Cream — the mockup shows it, the
//     settled set governs), the nine sizes, quantity, $110,
//     Review / submit / payload, the Scope B flow, no video
//     tile, no "Change highlight". server.js untouched.
// Layers: A. statics (assets, seams, removals). B. VM drive
//   (sample painting, the swap, invariance, Review intact).
//   C. API (payload + sample refusal). D. REAL-TAP Chromium
//   (desktop + phone: the samples on stage / card / tiles,
//   invariance under real taps, the toggle swap, Review
//   proofs wearing the play's own print).
// Pins: app.js v255 / styles v245. server.js UNCHANGED.
// Run: node test-r262.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

const ROOT = new URL(".", import.meta.url).pathname;
let oks = 0, failures = 0;
function assert(cond, msg) { if (cond) { oks++; console.log("ok -", msg); } else { failures++; console.error("FAIL -", msg); } }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const home = read("public/index.html");
const appJs = read("public/app.js");
const css = read("public/styles.css");
const BACKUP = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-11-28");
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const studio = home.slice(home.indexOf('id="hfStudio"'), home.indexOf('id="hfThanks250"'));
const STAGE = "/hf-sample-stage262.jpg";
const FRONT = "/hf-sample-front262.jpg";
const BRUSH264 = "/hf-sample-hoodie-brush264.jpg";
const VARSITY264 = "/hf-sample-hoodie-varsity264.jpg";
// →279 (Emil 2026-11-30: the stage follows the lettering
// color): the flat styles resolve to (style, color)
// variants — this suite's flows stand on Blue until the
// Pink pick, then on Pink.
const BRUSH279 = "/hf-sample-hoodie-brush279-blue.jpg?v=284";
const VARSITY279_BLUE = "/hf-sample-hoodie-varsity279-blue.jpg?v=284";
const VARSITY279_PINK = "/hf-sample-hoodie-varsity279-pink.jpg?v=284";

/* ================= A. statics ================= */
assert(home.includes('src="app.js?v=305"') && home.includes('href="styles.css?v=305"'), "A: asset pins — app.js v255 / styles v245 (Round 262) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
// The six mockup assets ship and are the ones referenced.
for (const st of ["ombre", "brush", "vintage", "varsity"]) {
  assert(studio.includes(`src="/hf-sample-${st}262.jpg"`), `A: the ${st} card carries the mockup tile (262)`);
  assert(fs.existsSync(path.join(ROOT, "public", `hf-sample-${st}262.jpg`)), `A: public/hf-sample-${st}262.jpg ships`);
  assert(!studio.includes(`hf-sample-${st}260.jpg`), `A: the ${st} card no longer references the R260 composed treatment`);
}
for (const f of ["hf-sample-stage262.jpg", "hf-sample-front262.jpg"]) {
  assert(fs.existsSync(path.join(ROOT, "public", f)), `A: public/${f} ships`);
  assert(appJs.includes(`"/${f}"`), `A: app.js names /${f} as a studio sample`);
}
{
  const files = ["hf-sample-stage262.jpg", "hf-sample-front262.jpg", "hf-sample-ombre262.jpg", "hf-sample-brush262.jpg", "hf-sample-vintage262.jpg", "hf-sample-varsity262.jpg"];
  const bytes = files.map((f) => fs.readFileSync(path.join(ROOT, "public", f)).toString("base64"));
  assert(new Set(bytes).size === 6, "A: the six mockup assets are six genuinely different images");
}
// The sample painter seam: the configurator sync paints
// samples and never calls the layered garment painter; the
// Review sync still does.
assert(appJs.includes("function hfSamplePaint262(refs, view)"), "A: the sample painter ships");
{
  const syncBody = appJs.slice(appJs.indexOf("function hfGarmentSync206"), appJs.indexOf("/* Round 215: the one-page studio"));
  assert((syncBody.match(/hfSamplePaint262\(/g) || []).length === 2, "A: hfGarmentSync206 paints stage + side card through the sample painter");
  assert(!syncBody.includes("hfGarmentPaint211("), "A: hfGarmentSync206 no longer calls the layered garment painter (the configurator stage stopped wearing it)");
  const revBody = appJs.slice(appJs.indexOf("function hfReviewSync206"), appJs.indexOf("async function hfSubmitOrder206"));
  assert((revBody.match(/hfGarmentPaint211\(/g) || []).length === 2, "A: hfReviewSync206 still paints both proofs through the layered painter (Review untouched)");
}
// The compose source stands: the seed still runs off the
// Kameron scene for the order's print + the Review proofs.
assert(fs.existsSync(path.join(ROOT, "public", "hf-sample-scene260.jpg")) && appJs.includes('const HF_SAMPLE_SCENE260 = "/hf-sample-scene260.jpg"'), "A: the sample scene still ships and still seeds the composed print");
// The tile wrap takes the mockup tiles' landscape aspect.
assert(css.includes(".hf-pane260 .hf-style-thumbwrap256{aspect-ratio:7/6}"), "A: the pane's thumb wrap takes the mockup tiles' landscape aspect (Round 262 block)");
// Carried contract: no video tile, no Change highlight.
assert(!/<video[\s>]/.test(studio), "A: no video element anywhere in the studio");
assert(!studio.replace(/<!--[\s\S]*?-->/g, "").includes("Change highlight"), "A: no 'Change highlight' in the studio's rendered markup");

/* ================= B. VM drive — samples, swap, invariance, Review ================= */
{
  const block = appJs.slice(appJs.indexOf("function hfPrintTone"), appJs.indexOf("\n}", appJs.indexOf("function composeHfPrint")) + 2)
    + "\n" + appJs.slice(appJs.indexOf("const HF_GARMENT_ART206"), appJs.indexOf("function hfFineStep206"))
    + "\n" + appJs.slice(appJs.indexOf("function hfReviewSync206"), appJs.indexOf("async function hfSubmitOrder206"))
    + "\n" + appJs.slice(appJs.indexOf("function hfAvatarDisplayUrl257"), appJs.indexOf("(function wireHf256"))
    + "\n" + appJs.slice(appJs.indexOf("function initHfStudio"), appJs.indexOf("/* Frame filmstrip"));
  const mkCtx = (cv) => {
    const base = { canvas: cv, measureText: (t) => ({ width: String(t).length * 10 }), createLinearGradient: () => ({ addColorStop() {} }) };
    return new Proxy(base, {
      get(t, k) { if (typeof k === "symbol") return undefined; if (k in t) return t[k]; return (...a) => { cv._calls.push({ m: String(k), a }); }; },
      set(t, k, v) { t[k] = v; if (k === "fillStyle" || k === "strokeStyle") cv._calls.push({ m: "set:" + String(k), a: [v] }); return true; },
    });
  };
  const created = [];
  const mkCanvas = () => { const cv = { width: 0, height: 0, _calls: [], _ctx: null, getContext() { if (!this._ctx) this._ctx = mkCtx(this); return this._ctx; }, toDataURL() { return "data:image/png;base64," + Buffer.from(JSON.stringify(this._calls.map((c) => c.m + JSON.stringify(c.a.map((x) => (x && x._isScene262 ? "SCENE" : (typeof x === "object" ? "obj" : x))))))).toString("base64"); } }; created.push(cv); return cv; };
  class FakeImage { constructor() { this.naturalWidth = 1672; this.naturalHeight = 941; this._isScene262 = true; } set src(v) { this._src = v; if (this.onload) queueMicrotask(() => this.onload()); } get src() { return this._src; } }
  const mkEl = () => ({
    hidden: false, textContent: "", value: "", innerHTML: "", style: {}, attrs: {}, listeners: {}, disabled: false, checked: false,
    addEventListener(ev, fn) { this.listeners[ev] = fn; },
    classList: { set: new Set(), toggle(c, on) { if (on) this.set.add(c); else this.set.delete(c); }, contains(c) { return this.set.has(c); }, add(c) { this.set.add(c); }, remove(c) { this.set.delete(c); } },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k === "src" ? (this._src ?? null) : (this.attrs[k] ?? null); },
    removeAttribute(k) { if (k === "src") this._src = undefined; delete this.attrs[k]; },
    set src(v) { this._src = v; }, get src() { return this._src; },
    querySelector: () => null, scrollIntoView() {},
  });
  const studioCanvas = mkCanvas();
  const els = {
    "#hfCanvas": studioCanvas,
    "#hfName": { value: "Kameron A." }, "#hfJersey": { value: "25" }, "#hfBackCustom197": { value: "" },
    "#hfLabel218": { value: "WALK-OFF WINNER" },
    "#hfGarment206": mkEl(), "#hfGarmentImg206": mkEl(), "#hfGarmentPrintArea206": mkEl(),
    "#hfGarmentPrint206": mkEl(), "#hfGarmentBackText206": mkEl(), "#hfGarmentShade211": mkEl(), "#hfGarmentCrest211": mkEl(), "#hfLayers256": mkEl(),
    "#hfStageSide260": mkEl(), "#hfThumbImg260": mkEl(), "#hfThumbPrintArea260": mkEl(), "#hfThumbPrint260": mkEl(),
    "#hfThumbShade260": mkEl(), "#hfThumbCrest260": mkEl(), "#hfThumbCap260": mkEl(), "#hfLayersThumb260": mkEl(),
    "#hfReviewImg206": mkEl(), "#hfReviewPrintArea206": mkEl(), "#hfReviewPrint206": mkEl(), "#hfReviewShade211": mkEl(), "#hfReviewCrest211": mkEl(), "#hfLayersReview256": mkEl(),
    "#hfReviewImgB256": mkEl(), "#hfReviewPrintAreaB256": mkEl(), "#hfReviewPrintB256": mkEl(), "#hfReviewShadeB256": mkEl(), "#hfReviewCrestB256": mkEl(), "#hfLayersReviewB256": mkEl(),
    "#hfReviewSize206": mkEl(), "#hfReviewPlacement206": mkEl(), "#hfReviewArt206": mkEl(), "#hfReviewBack206": mkEl(),
    "#hfReviewStyle256": mkEl(), "#hfReviewLetter256": mkEl(), "#hfReviewHoodie256": mkEl(), "#hfQtyVal256": mkEl(), "#hfQtyVal260": mkEl(), "#hfReviewPrice256": mkEl(),
    "#hfProofCapA256": mkEl(), "#hfProofCapB256": mkEl(),
  };
  const generic = {};
  const sb = {
    console, URL, atob, Blob,
    $: (s) => els[s] || (generic[s] ??= mkEl()),
    $$: () => [],
    document: { createElement: (t) => (t === "canvas" ? mkCanvas() : mkEl()), addEventListener: () => {}, body: mkEl(), querySelector: () => null },
    Image: FakeImage,
    hfState: { play: { id: 75, title: "Walk-off game winner", division: "boys" }, frozen: false, printDataUrl: "", printAspect: 0, colorway: "Black", side: "back", garmentView206: "back", preset: "hypeframe", backText: "name_number", imageStyle: "photo", placement: { cx: 50, cy: 42, size: 78 }, avatarDataUrl206: "", avatarApplied206: false, avatarPreview206: false, avatarBusy206: false, designAspect218: 0, size: "YM", apparel: "hoodie", mediaType: "video", style256: "brush", letter256: "Blue", captionHide256: false, qty256: 1, artDataUrl256: "", composedPrint256: "", composedArt256: "", nameFit256: 1, frameCanvas206: null },
    HF_PLACEMENT_DEFAULT: { cx: 50, cy: 42, size: 78 },
    HF_PRESET_LABELS205: { hypeframe: "Hype Frame" },
    hfSyncSummary205: () => {},
    esc: (t) => String(t),
  };
  sb.window = sb;
  const ctx = vm.createContext(sb);
  vm.runInContext(block, ctx);
  const S = sb.hfState;

  // The seed still composes the play's print (Review + order).
  sb.hfSampleSeed258();
  await wait(30);
  assert(S.frozen === true && !!S.printDataUrl && S.printDataUrl === S.composedPrint256, "B: the seed still freezes the scene and composes the print (the machinery stands)");

  // The configurator paints the fixed samples.
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === BRUSH279, "B: the stage wears the big Kameron mockup hoodie — →264 REMOVED-BY-SPEC (Emil 2026-11-29: the stage follows the style pick; Emil supplied per-style on-hoodie images): entry wears the preselected Brush style's supplied hoodie; the Kameron mockup stage is now Vintage's pick — →279 (Emil 2026-11-30: the stage follows the lettering color): the sample is the (style, color) variant — Brush in flat Blue here");
  assert(els["#hfThumbImg260"].src === FRONT && els["#hfThumbCap260"].textContent === "Front", "B: the side card wears the mockup's front hoodie, captioned Front");
  assert(els["#hfGarmentPrintArea206"].hidden === true && els["#hfGarmentShade211"].hidden === true && els["#hfGarmentCrest211"].hidden === true && els["#hfLayers256"].hidden === true, "B: the layered overlays (print area, shade, crest, words) stand down on the stage");
  assert(els["#hfThumbPrintArea260"].hidden === true && els["#hfThumbCrest260"].hidden === true && els["#hfLayersThumb260"].hidden === true, "B: the layered overlays stand down on the side card too");

  // The swap: front takes the stage, back rides the card.
  S.garmentView206 = "front";
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === FRONT && els["#hfThumbImg260"].src === BRUSH279 && els["#hfThumbCap260"].textContent === "Back", "B: the flip swaps the two samples (front on stage, Kameron back on the card, captioned Back) — →264 REMOVED-BY-SPEC (Emil 2026-11-29): the card's back sample is the CURRENT style's supplied hoodie — Brush's at this point in the drive — →279 (Emil 2026-11-30: the stage follows the lettering color): the sample is the (style, color) variant — Brush in flat Blue here");
  S.garmentView206 = "back";
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === BRUSH279 && els["#hfThumbImg260"].src === FRONT, "B: flipping back restores the Kameron stage + front card — →264 REMOVED-BY-SPEC (Emil 2026-11-29): 'the Kameron stage' is now the current style's supplied hoodie (Brush here) — →279 (Emil 2026-11-30: the stage follows the lettering color): the sample is the (style, color) variant — Brush in flat Blue here");

  // Invariance: style, lettering, name, hoodie color — the
  // stage and card never repaint (Emil's fixed stage).
  // →264 (Emil 2026-11-29): the style pick is carved OUT of
  // the invariance — it repaints the stage to the picked
  // style's supplied hoodie. Lettering / name / hoodie
  // color still never repaint (asserted below, narrowed).
  sb.hfPickStyle256("varsity");
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === VARSITY279_BLUE && els["#hfThumbImg260"].src === FRONT, "B: a style pick does not repaint the stage or the card — →264 REMOVED-BY-SPEC (Emil 2026-11-29): a style pick DOES repaint the stage, to the picked style's supplied hoodie (Varsity); the card keeps the front sample — →279 (Emil 2026-11-30: the stage follows the lettering color): the sample is the (style, color) variant — Varsity in flat Blue here");
  sb.hfPickLetter256("Pink");
  els["#hfName"].value = "Somebody Else";
  sb.composeHfPrint();
  S.colorway = "Heather Gray";
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === VARSITY279_PINK && els["#hfThumbImg260"].src === FRONT, "B: lettering, name and hoodie-color changes do not repaint the stage or the card — →264: the invariance survives narrowed — those edits hold the stage on the picked style's hoodie (Varsity) — →279 REMOVED-BY-SPEC (Emil 2026-11-30: the stage follows the lettering color): the Pink pick DOES repaint the sample, to Varsity in flat Pink; name and hoodie-color edits still never repaint");

  // Review renders the entry play's own design.
  // →286 REMOVED-BY-SPEC (Emil 2026-11-30, his Review
  // screenshot): the proofs no longer composite the layered
  // design over a blank — they carry over the configurator's
  // selections, painting the (style, lettering color) sample
  // exactly as the stage does. The composed print still ships
  // in the order payload; only the display changed. The four
  // assertions below replace the R262 originals.
  S.colorway = "Black";
  sb.hfReviewSync206();
  assert(els["#hfReviewImg206"].src === VARSITY279_PINK, "B: the Review proof stage wears the garment blank (not a studio sample) — →286 REMOVED-BY-SPEC (Emil 2026-11-30): the print-side proof IS the studio sample for the current selections (Varsity, Pink)");
  assert(els["#hfReviewImgB256"].src === FRONT, "B: →286: the other-side proof is the front sample");
  assert(els["#hfReviewPrintArea206"].hidden === true && els["#hfReviewPrint206"].hidden === true, "B: the Review proof print is the composed design's art layer for this play (not a sample asset) — →286 REMOVED-BY-SPEC: the print area + print stand down under the sample paint");
  assert(els["#hfReviewPrintArea206"].hidden === true, "B: the Review proof's print area stands (the layered render is alive on Review) — →286 REMOVED-BY-SPEC: the print area stands DOWN — the sample carries the display");
  assert(els["#hfLayersReview256"].hidden === true, "B: the Review proof's live words carry the family's name (the layered words moved, they did not die) — →286 REMOVED-BY-SPEC for the display: the live-words layer stands down on Review (the words ride the Review rows + the order payload; the family's own design still arrives by email for approval)");
}

/* ================= C + D shared fixture ================= */
async function boot262(port, dir, extraEnv = {}) {
  const child = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-262", OPENAI_API_KEY: "test-key-262", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy-262", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", ...extraEnv }, stdio: "ignore" });
  for (let i = 0; i < 80; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch {} await wait(250); }
  child.kill("SIGKILL"); throw new Error("FAIL: a fixture server did not boot");
}
function buildFixture(dir) {
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  const src = new DatabaseSync(path.join(BACKUP, "highlighthype.db"), { readOnly: true });
  const rows = {};
  for (const id of [71, 75, 31]) {
    rows[id] = src.prepare("SELECT * FROM highlights WHERE id=?").get(id);
    if (!rows[id]) throw new Error("backup missing play " + id);
    for (const f of [rows[id].media_url, rows[id].poster_url, rows[id].stream_url]) {
      if (!f) continue;
      const name = path.basename(String(f).split("?")[0]);
      const from = path.join(BACKUP, "uploads", name);
      if (fs.existsSync(from)) fs.copyFileSync(from, path.join(dir, "uploads", name));
    }
  }
  src.close();
  const db = new DatabaseSync(path.join(dir, "highlighthype.db"));
  const cols = Object.keys(rows[71]);
  const ins = db.prepare(`INSERT INTO highlights (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`);
  for (const id of [71, 75, 31]) { const r = rows[id]; ins.run(...cols.map((c) => r[c])); }
  db.close();
}

/* ================= C. API — payload + sample refusal ================= */
{
  const dir = fs.mkdtempSync("/tmp/hh-r262c-");
  let child = await boot262(8991, dir, {});
  child.kill("SIGKILL"); await wait(400);
  buildFixture(dir);
  child = await boot262(8991, dir, { HH_MAIL_CAPTURE: path.join(dir, "mail.jsonl") });
  const J = async (p, opts = {}) => { const r = await fetch(`http://127.0.0.1:8991${p}`, opts); const t = await r.text(); let b = null; try { b = JSON.parse(t); } catch {} return { status: r.status, body: b, text: t }; };
  try {
    const ord = await J("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: 71, customName: "Nicholas", jersey: "13", backText: "name_number", apparel: "hoodie", side: "back", imageStyle: "photo", colorway: "Black", size: "YM", guardianName: "Pat", guardianEmail: "pat@example.com", image: PNG, designStyle: "varsity", letteringColor: "Pink", quantity: 1 }) });
    assert(ord.status === 201 && ord.body.designStatus === "awaiting_design", "C: an order still lands with designStatus awaiting_design (payload flow unchanged)");
    const list = await J("/api/owner/hype-frames", { headers: { "x-owner-token": "owner-262" } });
    const o = (list.body.requests || []).find((q) => q.id === ord.body.id);
    assert(!!o && o.side === "back" && o.design_style === "varsity" && o.lettering_color === "Pink", "C: the order records side back + the picked style + lettering (the picks still land even though the stage is a fixed sample)");
    const sample = await J("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: 31, customName: "Maya", backText: "name", apparel: "hoodie", side: "back", imageStyle: "photo", colorway: "Black", size: "YM", guardianName: "Pat", guardianEmail: "pat@example.com", image: PNG, designStyle: "brush", letteringColor: "Blue", quantity: 1 }) });
    assert(sample.status === 400 && /Sample plays are demos/.test(sample.body.message || ""), "C: a sample play's order is still refused server-side");
  } finally { child.kill("SIGKILL"); fs.rmSync(dir, { recursive: true, force: true }); }
}

console.log(`\ntest-r262 (A–C): ${oks} ok, ${failures} failed so far`);

/* ================= D. Chromium — the screen itself ================= */
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "D: the headless Chromium shell is available");
{
  const dirD = fs.mkdtempSync("/tmp/hh-r262d-");
  let child = await boot262(8992, dirD, {});
  child.kill("SIGKILL"); await wait(400);
  buildFixture(dirD);
  child = await boot262(8992, dirD, { HH_MAIL_CAPTURE: path.join(dirD, "mail.jsonl") });
  try {
    const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
      page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 160)));
      await page.goto("http://127.0.0.1:8992/", { waitUntil: "load", timeout: 60000 });
      await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
      await page.evaluate(() => window.openHypeFrame(71));
      await page.waitForFunction(() => hfState.frozen && !!hfState.printDataUrl, null, { timeout: 30000 });
      await page.waitForFunction(() => { const s = document.querySelector("#hfGarmentImg206"); const t = document.querySelector("#hfThumbImg260"); return !!s && s.naturalWidth > 0 && !!t && t.naturalWidth > 0; }, null, { timeout: 20000 });
      await page.waitForTimeout(400);
      const S = await page.evaluate(() => ({
        stageSrc: document.querySelector("#hfGarmentImg206").getAttribute("src"),
        thumbSrc: document.querySelector("#hfThumbImg260").getAttribute("src"),
        thumbCap: document.querySelector("#hfThumbCap260").textContent,
        cards: [...document.querySelectorAll("#hfStyleCards256 .hf-stylecard256 img")].map((i) => i.getAttribute("src")),
        printAreaHidden: document.querySelector("#hfGarmentPrintArea206").hidden,
        layersHidden: document.querySelector("#hfLayers256").hidden,
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
      }));
      assert(S.stageSrc === BRUSH279, "D: the stage shows the big Kameron mockup hoodie — →264 REMOVED-BY-SPEC (Emil 2026-11-29): entry shows the preselected Brush style's supplied hoodie — →279 (Emil 2026-11-30: the stage follows the lettering color): the sample is the (style, color) variant — Brush in flat Blue here");
      assert(S.thumbSrc === FRONT && S.thumbCap === "Front", "D: the side card shows the mockup's front hoodie, captioned Front");
      assert(JSON.stringify(S.cards) === JSON.stringify(["/hf-sample-ombre262.jpg", "/hf-sample-brush262.jpg", "/hf-sample-vintage262.jpg", "/hf-sample-varsity262.jpg"]), "D: the four style cards carry the mockup tiles");
      assert(S.printAreaHidden === true && S.layersHidden === true, "D: no layered print or words ride the stage");
      assert(S.overflowX === false, "D: no horizontal overflow at desktop width");

      // Invariance under real taps: style, lettering, name.
      await page.locator('#hfStyleCards256 [data-hf-style256="varsity"]').click();
      await page.locator('#hfLetters256 [data-hf-letter256="Pink"]').click();
      await page.fill("#hfName", "ZZZ Testname");
      await page.waitForTimeout(500);
      const inv = await page.evaluate(() => ({ stageSrc: document.querySelector("#hfGarmentImg206").getAttribute("src"), thumbSrc: document.querySelector("#hfThumbImg260").getAttribute("src"), style: hfState.style256, letter: hfState.letter256 }));
      assert(inv.stageSrc === VARSITY279_PINK && inv.thumbSrc === FRONT && inv.style === "varsity" && inv.letter === "Pink", "D: style / lettering / name edits record into state but never repaint the fixed samples — →264 REMOVED-BY-SPEC (Emil 2026-11-29): the style edit DOES repaint the stage (to Varsity's supplied hoodie) and records into state; the lettering / name edits record but never repaint — →279 REMOVED-BY-SPEC (Emil 2026-11-30: the stage follows the lettering color): the Pink pick DOES repaint the sample, to Varsity in flat Pink; name and hoodie-color edits still never repaint");

      // The swap, both ways.
      await page.locator("#hfSideCard260").click();
      await page.waitForTimeout(400);
      const F = await page.evaluate(() => ({ stageSrc: document.querySelector("#hfGarmentImg206").getAttribute("src"), thumbSrc: document.querySelector("#hfThumbImg260").getAttribute("src"), thumbCap: document.querySelector("#hfThumbCap260").textContent }));
      assert(F.stageSrc === FRONT && F.thumbSrc === VARSITY279_PINK && F.thumbCap === "Back", "D: tapping the side card puts the front sample on stage and the Kameron sample on the card — →264 REMOVED-BY-SPEC (Emil 2026-11-29): the card's back sample is the current style's supplied hoodie (Varsity — picked above) — →279 REMOVED-BY-SPEC (Emil 2026-11-30: the stage follows the lettering color): the Pink pick DOES repaint the sample, to Varsity in flat Pink; name and hoodie-color edits still never repaint");
      await page.locator('#hfGarmentFlip206 [data-hf-garment-view="back"]').click();
      await page.waitForTimeout(400);
      const Bk = await page.evaluate(() => ({ stageSrc: document.querySelector("#hfGarmentImg206").getAttribute("src"), thumbCap: document.querySelector("#hfThumbCap260").textContent }));
      assert(Bk.stageSrc === VARSITY279_PINK && Bk.thumbCap === "Front", "D: the Back pill restores the Kameron stage — →264 REMOVED-BY-SPEC (Emil 2026-11-29): it restores the current style's supplied hoodie (Varsity) — →279 REMOVED-BY-SPEC (Emil 2026-11-30: the stage follows the lettering color): the Pink pick DOES repaint the sample, to Varsity in flat Pink; name and hoodie-color edits still never repaint");

      // Review proofs still wear the play's own composed print.
      await page.locator('#hfSizes [data-hf-size="YM"]').click();
      await page.locator("#hfReviewBtn215").click();
      await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
      await page.waitForTimeout(400);
      const rev = await page.evaluate(() => ({ img: document.querySelector("#hfReviewImg206").getAttribute("src"), print: document.querySelector("#hfReviewPrint206").getAttribute("src"), areaHidden: document.querySelector("#hfReviewPrintArea206").hidden }));
      assert(rev.img === VARSITY279_PINK && rev.areaHidden === true, "D: the Review proof still renders the play's own design on the garment blank (no studio sample leaks into Review) — →286 REMOVED-BY-SPEC (Emil 2026-11-30: 'carry over those selections from the previous page for the hoodie display'): the proof now wears the (style, lettering color) sample — Varsity in Pink here — and the print area stands down");
      await page.close();

      /* ---- phone ---- */
      const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      mob.on("pageerror", (e) => console.log("phone pageerror:", String(e).slice(0, 160)));
      await mob.goto("http://127.0.0.1:8992/", { waitUntil: "load", timeout: 60000 });
      await mob.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await mob.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
      await mob.evaluate(() => window.openHypeFrame(71));
      await mob.waitForFunction(() => { const s = document.querySelector("#hfGarmentImg206"); return !!s && s.naturalWidth > 0; }, null, { timeout: 30000 });
      await mob.waitForTimeout(400);
      const M = await mob.evaluate(() => {
        const R = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { y: Math.round(r.y) }; };
        return { stageSrc: document.querySelector("#hfGarmentImg206").getAttribute("src"), thumbSrc: document.querySelector("#hfThumbImg260").getAttribute("src"), prev: R(".hf-prev260"), pane: R(".hf-pane260"), scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth };
      });
      assert(M.stageSrc === BRUSH279 && M.thumbSrc === FRONT, "D: the phone stage + card wear the same fixed samples — →264 REMOVED-BY-SPEC (Emil 2026-11-29): the phone stage opens on the preselected Brush hoodie, like the desktop — →279 (Emil 2026-11-30: the stage follows the lettering color): the sample is the (style, color) variant — Brush in flat Blue here");
      assert(M.prev && M.pane && M.pane.y > M.prev.y && M.scrollW <= M.innerW, "D: the phone stacks without horizontal overflow");
      await mob.close();
    } finally { await browser.close(); }
  } finally { child.kill("SIGKILL"); fs.rmSync(dirD, { recursive: true, force: true }); }
}

console.log(`\ntest-r262: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

// Round 264 (2026-11-29) — the studio stage follows the
// style pick. Emil, after R262's fixed stage: "For choose
// your style is it possible when they click on one the
// large hoodie image changes to that one?" — then he
// SUPPLIED on-hoodie images for the other three styles
// and confirmed the mapping himself ("Correct"):
//   Varsity = collegiate block KAMERON (99594932…)
//   Brush   = blue brush KAMERON, cream brush HYPE FRAME (CB6916C2…)
//   Ombré   = blue gradient bubble KAMERON with drips (EB4EF3EA…)
//   Vintage = the existing R262 mockup stage (unchanged)
// What this round pins:
//   - Three new stage assets (hf-sample-hoodie-{varsity,
//     brush,ombre}264.jpg), each cropped from Emil's upload
//     to the stage's exact 984×1388 frame (→281: rebuilt at 2×; was 492×694) — a swap never
//     changes the stage's size or layout.
//   - hfSamplePaint262 resolves the BACK image from the
//     selected style (hfSampleBack264); the FRONT stays
//     hf-sample-front262.jpg for every style. The other-side
//     thumbnail follows: on Front view it wears the selected
//     style's back, and a style change while on Front
//     repaints the thumbnail, not the stage.
//   - Entry: Brush is preselected, so the studio OPENS on
//     Brush's hoodie (the R262 fixed Vintage stage is gone
//     from entry — it is now Vintage's pick).
//   - Invariance NARROWED, not repealed: name / number /
//     lettering / hoodie color / size edits still never
//     repaint the stage or the card. Only the style pick does.
//   - The four back samples preload on studio open, so the
//     first swap doesn't flash.
//   - Everything else stands: the step-1 TILES stay the R262
//     mockup crops; Review proofs still render the play's own
//     design (hfReviewSync206 untouched) — →286 REMOVED-BY-SPEC
//     (Emil 2026-11-30): Review proofs now carry over the
//     configurator selections (the (style, lettering color)
//     sample); the composed design still ships in the payload;
//     the payload, the
//     R263 overlay design (pill top-right, thumbnail
//     bottom-right) and the R263 homepage are untouched.
// Layers: A. statics (assets, seams, pins). B. VM drive
//   (per-style resolution, entry, front-view thumbnail,
//   narrowed invariance, Review intact). C. API (payload
//   unchanged). D. REAL-TAP Chromium (desktop + phone: entry
//   on Brush, a swap per style with constant stage geometry,
//   front view across styles, screenshots per style).
// Pins: app.js v257 / styles v246. server.js UNCHANGED.
// Run: node test-r264.js — exits non-zero on failure.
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
const BACKUP = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-11-28");
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const studio = home.slice(home.indexOf('id="hfStudio"'), home.indexOf('id="hfThanks250"'));
const FRONT = "/hf-sample-front262.jpg";
const BACK264 = {
  ombre: "/hf-sample-hoodie-ombre264.jpg",
  brush: "/hf-sample-hoodie-brush264.jpg",
  vintage: "/hf-sample-stage262.jpg",
  varsity: "/hf-sample-hoodie-varsity264.jpg",
};
// →279 (Emil 2026-11-30: the stage follows the lettering
// color — flat styles show the name in the selected color;
// only Ombré keeps its mix): the B/D harnesses stand on the
// default Blue selection, so the flat styles resolve to
// their flat-Blue 279 variants. →280: Ombré answers color
// picks with its mix variants; its Blue mix is the R264
// image itself. BACK264 above remains the R264 base map
// the A layer pins in app.js.
const BACK279 = {
  // →280: Ombré resolves per color too (its mix variants);
  // with Blue standing that is the Blue mix — byte-identical
  // to the R264 image. Was BACK264.ombre under R279.
  ombre: "/hf-sample-hoodie-ombre280-blue.jpg?v=284",
  brush: "/hf-sample-hoodie-brush279-blue.jpg?v=284",
  vintage: "/hf-sample-stage279-blue.jpg?v=284",
  varsity: "/hf-sample-hoodie-varsity279-blue.jpg?v=284",
};
const SHOTS = process.env.HH_SHOTS264 || "/tmp/hh-r264-shots";
fs.mkdirSync(SHOTS, { recursive: true });

/* ================= A. statics ================= */
assert(home.includes('src="app.js?v=286"') && home.includes('href="styles.css?v=286"'), "A: asset pins — app.js v257 / styles v246 (Round 264) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
// The three new assets ship, are named by app.js, are the
// stage's exact frame, and are genuinely different images.
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i++; continue; }
    const m = buf[i + 1];
    if (m >= 0xc0 && m <= 0xc3) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}
{
  const bytes = {};
  for (const st of ["varsity", "brush", "ombre"]) {
    const f = `hf-sample-hoodie-${st}264.jpg`;
    const p = path.join(ROOT, "public", f);
    assert(fs.existsSync(p), `A: public/${f} ships`);
    assert(appJs.includes(`"/${f}"`), `A: app.js names /${f} as the ${st} stage sample`);
    const buf = fs.readFileSync(p);
    bytes[st] = buf.toString("base64");
    const sz = jpegSize(buf);
    assert(!!sz && sz.w === 984 && sz.h === 1388, `A: ${f} is the stage's exact 984×1388 frame (→281: rebuilt at 2×; was 492×694) (got ${sz ? sz.w + "×" + sz.h : "unreadable"})`);
  }
  bytes.vintage = fs.readFileSync(path.join(ROOT, "public", "hf-sample-stage262.jpg")).toString("base64");
  assert(new Set(Object.values(bytes)).size === 4, "A: the four back samples are four genuinely different images");
}
// The style→back map: three 264 assets + Vintage on the 262 stage.
assert(appJs.includes("const HF_SAMPLE_BACK264 = {"), "A: the style→back-sample map ships");
assert(appJs.includes('ombre: "/hf-sample-hoodie-ombre264.jpg"') && appJs.includes('brush: "/hf-sample-hoodie-brush264.jpg"') && appJs.includes('varsity: "/hf-sample-hoodie-varsity264.jpg"') && appJs.includes("vintage: HF_SAMPLE_STAGE262"), "A: the map resolves Ombré / Brush / Varsity to Emil's supplied hoodies and Vintage to the R262 stage");
// The painter resolves back per style; front is style-blind.
{
  const paint = appJs.slice(appJs.indexOf("function hfSamplePaint262"), appJs.indexOf("function hfGarmentSync206"));
  assert(paint.includes('view === "front" ? HF_SAMPLE_FRONT262 : hfSampleBack264()'), "A: the painter takes the front sample for Front and the style-resolved sample for Back");
  assert(!paint.includes("HF_SAMPLE_STAGE262"), "A: the painter no longer hard-codes the fixed stage for the back view");
}
// Preload on studio open.
assert(appJs.includes("function hfPreloadSamples264()"), "A: the sample preload ships");
{
  const init = appJs.slice(appJs.indexOf("function initHfStudio"), appJs.indexOf("/* Round 258: the configurator's art layer"));
  assert(init.includes("hfPreloadSamples264()"), "A: initHfStudio warms the four back samples on studio open");
}
// The tiles stand: step 1 still wears the R262 mockup crops.
for (const st of ["ombre", "brush", "vintage", "varsity"]) {
  assert(studio.includes(`src="/hf-sample-${st}262.jpg"`), `A: the ${st} style card still carries the R262 mockup tile`);
  assert(!studio.includes(`hf-sample-hoodie-${st}264.jpg`), `A: the ${st} tile was NOT swapped for the on-hoodie stage asset`);
}
// Review seam untouched: the layered painter still paints
// both proofs; the configurator sync still paints samples.
{
  const revBody = appJs.slice(appJs.indexOf("function hfReviewSync206"), appJs.indexOf("async function hfSubmitOrder206"));
  assert((revBody.match(/hfGarmentPaint211\(/g) || []).length === 2, "A: hfReviewSync206 still paints both proofs through the layered painter (Review untouched)");
  const syncBody = appJs.slice(appJs.indexOf("function hfGarmentSync206"), appJs.indexOf("/* Round 215: the one-page studio"));
  assert((syncBody.match(/hfSamplePaint262\(/g) || []).length === 2, "A: hfGarmentSync206 still paints stage + card through the sample painter");
}

/* ================= B. VM drive — resolution, entry, front thumb, invariance, Review ================= */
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

  sb.hfSampleSeed258();
  await wait(30);
  assert(S.frozen === true && !!S.printDataUrl && S.printDataUrl === S.composedPrint256, "B: the seed still freezes the scene and composes the print (the machinery stands)");

  // Entry: Brush preselected → the studio opens on Brush's hoodie.
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === BACK279.brush, "B: entry paints BRUSH's supplied hoodie on the stage (the preselected style)");
  assert(els["#hfThumbImg260"].src === FRONT && els["#hfThumbCap260"].textContent === "Front", "B: entry card wears the front sample, captioned Front");

  // The resolver maps every style.
  for (const st of ["ombre", "vintage", "varsity", "brush"]) {
    S.style256 = st;
    assert(sb.hfSampleBack264() === BACK279[st], `B: the resolver maps ${st} → ${BACK279[st]}`);
  }
  S.style256 = "brush";

  // Each style pick repaints the stage; the card stays front.
  for (const st of ["varsity", "vintage", "ombre", "brush"]) {
    sb.hfPickStyle256(st);
    sb.hfGarmentSync206();
    assert(els["#hfGarmentImg206"].src === BACK279[st] && els["#hfThumbImg260"].src === FRONT, `B: picking ${st} swaps the stage to that style's hoodie; the card keeps the front`);
  }

  // Front view: identical across styles; the THUMBNAIL
  // carries the selected style's back and follows picks.
  sb.hfPickStyle256("varsity");
  S.garmentView206 = "front";
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === FRONT && els["#hfThumbImg260"].src === BACK279.varsity && els["#hfThumbCap260"].textContent === "Back", "B: on Front view the stage is the crest front and the card wears Varsity's back");
  sb.hfPickStyle256("ombre");
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === FRONT && els["#hfThumbImg260"].src === BACK279.ombre, "B: a style pick on Front view repaints the card to the new style's back — the stage stays the front");
  S.garmentView206 = "back";
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === BACK279.ombre && els["#hfThumbImg260"].src === FRONT, "B: flipping back lands on the CURRENT style's hoodie (Ombré), not a stale one");

  // Narrowed invariance: lettering, name, hoodie color and
  // size never repaint — the style's hoodie stands.
  sb.hfPickLetter256("Pink");
  els["#hfName"].value = "Somebody Else";
  sb.composeHfPrint();
  S.colorway = "Heather Gray";
  S.size = "AL";
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === "/hf-sample-hoodie-ombre280-pink.jpg?v=284" && els["#hfThumbImg260"].src === FRONT, "B: the lettering pick repaints Ombré to the Pink mix (→280 REMOVED-BY-SPEC — under R279 the stage stood on the single Ombré image); the name, hoodie-color and size edits that follow do NOT repaint further");

  // Review — →286: the proofs carry over the configurator
  // selections (Ombré in the Pink mix here).
  S.colorway = "Black";
  sb.hfReviewSync206();
  assert(els["#hfReviewImg206"].src === "/hf-sample-hoodie-ombre280-pink.jpg?v=284", "B: the Review proof stage wears the garment blank (not a studio sample) — →286 REMOVED-BY-SPEC (Emil 2026-11-30): the print-side proof IS the studio sample for the current selections (Ombré, Pink)");
  assert(els["#hfReviewPrintArea206"].hidden === true && els["#hfReviewPrint206"].hidden === true, "B: the Review proof print is the composed design's art layer for this play (not a sample asset) — →286 REMOVED-BY-SPEC: the print area + print stand down under the sample paint (the composed design still ships in the order payload)");
  assert(els["#hfLayersReview256"].hidden === true, "B: the Review proof's live words carry the family's name (Review untouched) — →286 REMOVED-BY-SPEC for the display: the live-words layer stands down on Review (the words ride the Review rows + the order payload; the family's own design still arrives by email for approval)");
}

/* ================= C + D shared fixture ================= */
async function boot264(port, dir, extraEnv = {}) {
  const child = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-264", OPENAI_API_KEY: "test-key-264", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy-264", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", ...extraEnv }, stdio: "ignore" });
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

/* ================= C. API — payload unchanged ================= */
{
  const dir = fs.mkdtempSync("/tmp/hh-r264c-");
  let child = await boot264(8995, dir, {});
  child.kill("SIGKILL"); await wait(400);
  buildFixture(dir);
  child = await boot264(8995, dir, { HH_MAIL_CAPTURE: path.join(dir, "mail.jsonl") });
  const J = async (p, opts = {}) => { const r = await fetch(`http://127.0.0.1:8995${p}`, opts); const t = await r.text(); let b = null; try { b = JSON.parse(t); } catch {} return { status: r.status, body: b, text: t }; };
  try {
    const ord = await J("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: 71, customName: "Nicholas", jersey: "13", backText: "name_number", apparel: "hoodie", side: "back", imageStyle: "photo", colorway: "Black", size: "YM", guardianName: "Pat", guardianEmail: "pat@example.com", image: PNG, designStyle: "varsity", letteringColor: "Pink", quantity: 1 }) });
    assert(ord.status === 201 && ord.body.designStatus === "awaiting_design", "C: an order still lands with designStatus awaiting_design (payload flow unchanged)");
    const list = await J("/api/owner/hype-frames", { headers: { "x-owner-token": "owner-264" } });
    const o = (list.body.requests || []).find((q) => q.id === ord.body.id);
    assert(!!o && o.side === "back" && o.design_style === "varsity" && o.lettering_color === "Pink", "C: the order records side back + the picked style + lettering (payload shape untouched by the stage swap)");
  } finally { child.kill("SIGKILL"); fs.rmSync(dir, { recursive: true, force: true }); }
}

console.log(`\ntest-r264 (A–C): ${oks} ok, ${failures} failed so far`);

/* ================= D. Chromium — entry, swaps, geometry, screenshots ================= */
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "D: the headless Chromium shell is available");
{
  const dirD = fs.mkdtempSync("/tmp/hh-r264d-");
  let child = await boot264(8996, dirD, {});
  child.kill("SIGKILL"); await wait(400);
  buildFixture(dirD);
  child = await boot264(8996, dirD, { HH_MAIL_CAPTURE: path.join(dirD, "mail.jsonl") });
  try {
    const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
    try {
      const stageState = (page) => page.evaluate(() => {
        const img = document.querySelector("#hfGarmentImg206");
        const r = img.getBoundingClientRect();
        return { src: img.getAttribute("src"), nat: img.naturalWidth, w: Math.round(r.width), h: Math.round(r.height), thumb: document.querySelector("#hfThumbImg260").getAttribute("src"), cap: document.querySelector("#hfThumbCap260").textContent };
      });
      const waitStage = (page, src) => page.waitForFunction((s) => { const i = document.querySelector("#hfGarmentImg206"); return !!i && i.getAttribute("src") === s && i.naturalWidth > 0 && i.complete; }, src, { timeout: 20000 });

      /* ---- phone: entry + one screenshot per style ---- */
      const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      mob.on("pageerror", (e) => console.log("phone pageerror:", String(e).slice(0, 160)));
      await mob.goto("http://127.0.0.1:8996/", { waitUntil: "load", timeout: 60000 });
      await mob.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await mob.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
      await mob.evaluate(() => window.openHypeFrame(71));
      await waitStage(mob, BACK279.brush);
      await mob.waitForTimeout(400);
      const E = await stageState(mob);
      assert(E.src === BACK279.brush && E.thumb === FRONT && E.cap === "Front", "D: the phone studio OPENS on Brush's supplied hoodie (preselected style), front on the card");
      const geo = { w: E.w, h: E.h };
      assert(geo.w > 300 && geo.h > geo.w, `D: entry stage geometry sane (${geo.w}×${geo.h})`);
      await mob.evaluate(() => document.querySelector("#hfStudio").scrollIntoView({ block: "start" }));
      await mob.waitForTimeout(300);
      await mob.screenshot({ path: path.join(SHOTS, "studio-phone-264-brush.png") });
      for (const st of ["ombre", "vintage", "varsity"]) {
        await mob.locator(`#hfStyleCards256 [data-hf-style256="${st}"]`).click();
        await waitStage(mob, BACK279[st]);
        await mob.waitForTimeout(350);
        const S = await stageState(mob);
        assert(S.src === BACK279[st] && S.thumb === FRONT, `D: tapping ${st} swaps the phone stage to that style's hoodie; the card keeps the front`);
        assert(S.w === geo.w && S.h === geo.h, `D: the stage geometry is constant across the ${st} swap (${S.w}×${S.h} vs ${geo.w}×${geo.h})`);
        await mob.evaluate(() => document.querySelector("#hfStudio").scrollIntoView({ block: "start" }));
        await mob.waitForTimeout(250);
        await mob.screenshot({ path: path.join(SHOTS, `studio-phone-264-${st}.png`) });
      }
      // Front view across styles (phone): stage style-blind,
      // card follows the pick.
      await mob.locator('#hfGarmentFlip206 [data-hf-garment-view="front"]').click();
      await mob.waitForTimeout(400);
      const F1 = await stageState(mob);
      assert(F1.src === FRONT && F1.thumb === BACK279.varsity && F1.cap === "Back", "D: Front view — stage is the crest front, card wears the current style's (Varsity) back");
      await mob.locator('#hfStyleCards256 [data-hf-style256="ombre"]').click();
      await mob.waitForTimeout(400);
      const F2 = await stageState(mob);
      assert(F2.src === FRONT && F2.thumb === BACK279.ombre, "D: a style pick on Front view moves the CARD to Ombré's back; the stage stays the front");
      // Narrowed invariance on the real screen.
      await mob.locator('#hfGarmentFlip206 [data-hf-garment-view="back"]').click();
      await waitStage(mob, BACK279.ombre);
      await mob.locator('#hfLetters256 [data-hf-letter256="Pink"]').click();
      await mob.fill("#hfName", "ZZZ Testname");
      await mob.waitForTimeout(500);
      const INV = await stageState(mob);
      assert(INV.src === "/hf-sample-hoodie-ombre280-pink.jpg?v=284", "D: the lettering tap repaints Ombré to the Pink mix (→280 REMOVED-BY-SPEC — under R279 the stage stood); the name edit does not repaint further");
      await mob.close();

      /* ---- desktop: entry + one screenshot per style ---- */
      const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
      page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 160)));
      await page.goto("http://127.0.0.1:8996/", { waitUntil: "load", timeout: 60000 });
      await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
      await page.evaluate(() => window.openHypeFrame(71));
      await waitStage(page, BACK279.brush);
      await page.waitForTimeout(400);
      const DE = await stageState(page);
      assert(DE.src === BACK279.brush && DE.thumb === FRONT, "D: the desktop studio opens on Brush's hoodie too");
      await page.screenshot({ path: path.join(SHOTS, "studio-desktop-264-brush.png") });
      for (const st of ["ombre", "vintage", "varsity"]) {
        await page.locator(`#hfStyleCards256 [data-hf-style256="${st}"]`).click();
        await waitStage(page, BACK279[st]);
        await page.waitForTimeout(350);
        const S = await stageState(page);
        assert(S.src === BACK279[st] && S.w === DE.w && S.h === DE.h, `D: desktop ${st} swap lands on that style's hoodie at constant geometry`);
        await page.screenshot({ path: path.join(SHOTS, `studio-desktop-264-${st}.png`) });
      }
      // Review — →286: the proof carries over the selections
      // (Varsity, the default Blue — this drive picks no letter).
      await page.locator('#hfSizes [data-hf-size="YM"]').click();
      await page.locator("#hfReviewBtn215").click();
      await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
      await page.waitForTimeout(400);
      const rev = await page.evaluate(() => ({ img: document.querySelector("#hfReviewImg206").getAttribute("src"), print: document.querySelector("#hfReviewPrint206").getAttribute("src"), areaHidden: document.querySelector("#hfReviewPrintArea206").hidden }));
      assert(rev.img === "/hf-sample-hoodie-varsity279-blue.jpg?v=284" && rev.areaHidden === true && !(typeof rev.print === "string" && rev.print.startsWith("data:")), "D: the Review proof still renders the play's own design (no per-style sample leaks into Review) — →286 REMOVED-BY-SPEC (Emil 2026-11-30: 'carry over those selections from the previous page for the hoodie display'): the proof now wears the (style, lettering color) sample — Varsity in Blue here — and the print area stands down");
      await page.close();
    } finally { await browser.close(); }
  } finally { child.kill("SIGKILL"); fs.rmSync(dirD, { recursive: true, force: true }); }
}

console.log(`\ntest-r264: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

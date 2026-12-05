// Round 286 (2026-11-30, Emil) — the Review proofs carry over
// the configurator's selections.
//
// Emil, on the Review screen (his phone screenshot): the back
// proof composited the layered design over a washed garment
// blank — the frozen-frame photo with KAMERON and HYPE FRAME
// riding as dark live layers — while the configurator stage
// beside it shows the picked style's clean sample. His ask:
// "In order summary can we just carry over those selection
// from the previous page for the hoodie display?"
//
// Fix (app.js, hfReviewSync206 only): a layered (composed)
// design — and the no-print browse session — now paints both
// Review proofs through hfSamplePaint262, the stage's own
// painter: the (style, lettering color) sample on the print
// side, the front sample on the other side, with the print
// area / print / shade / crest / live-words layers standing
// down. The composed print still ships in the order payload
// (the backstage design is built from it after the order);
// only the Review DISPLAY changes. A direct print (a photo
// print, an applied avatar design) keeps the garment
// composite — those contracts (r206/r211/r218) stand.
//
// Layers: A. statics. B. VM drive (the three paint branches).
// C. REAL-TAP Chromium at phone width (Vintage + White —
// Emil's screenshot picks — Review proofs wear the samples;
// the screen does not overflow horizontally; the send button
// does not overlap its no-payment caption).
// Pins: app.js v286. server.js UNCHANGED.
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

/* ================= A. statics ================= */
assert(home.includes('src="app.js?v=319"'), "A: app.js pin is v286");
const sync = appJs.slice(appJs.indexOf("function hfReviewSync206"), appJs.indexOf("async function hfSubmitOrder206"));
assert(sync.includes("const sample286 = (layered256 || !printSrc256)"), "A: the sample branch keys on the layered rule / no-print session");
assert((sync.match(/hfSamplePaint262\(/g) || []).length >= 2, "A: both proofs paint through the stage's sample painter");
assert(sync.includes("hfGarmentPaint211({"), "A: the garment composite still stands for direct prints / applied designs");
assert(sync.indexOf("sample286") < sync.indexOf("hfGarmentPaint211({"), "A: the sample branch is decided before the garment calls");
const css = read("public/styles.css");
assert(home.includes('href="styles.css?v=319"'), "A: styles pin is v286 (the caption fix must reach cached phones)");
assert(css.includes("#hfOrderForm .hf-review-sub206{margin:10px 0 0}"), "A: the caption's scoped margin beats the upload card's .small pull-up (-6px) that slid it under the send button");

/* ================= B. VM drive — the three branches ================= */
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
  const mkCanvas = () => { const cv = { width: 0, height: 0, _calls: [], _ctx: null, getContext() { if (!this._ctx) this._ctx = mkCtx(this); return this._ctx; }, toDataURL() { return "data:image/png;base64," + Buffer.from(JSON.stringify(this._calls.map((c) => c.m))).toString("base64"); } }; return cv; };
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
  const els = {
    "#hfCanvas": mkCanvas(),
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
  assert(S.frozen === true && !!S.printDataUrl && S.printDataUrl === S.composedPrint256 && !!S.composedArt256, "B: the seed composes the layered print (Emil's entry state)");

  // Emil's screenshot picks: Vintage + White.
  S.style256 = "vintage"; S.letter256 = "White";
  sb.hfReviewSync206();
  assert(els["#hfReviewImg206"].src === "/hf-sample-stage279-white.jpg?v=284", "B: the print-side proof carries over the selections — the Vintage sample in White (→284 versioned URL)");
  assert(els["#hfReviewImgB256"].src === "/hf-sample-front262.jpg", "B: the other-side proof is the front sample");
  assert(els["#hfReviewPrintArea206"].hidden === true && els["#hfReviewPrint206"].hidden === true && els["#hfLayersReview256"].hidden === true, "B: the layered render stands down on the print-side proof");
  assert(els["#hfReviewPrintAreaB256"].hidden === true && els["#hfLayersReviewB256"].hidden === true, "B: the layered render stands down on the other-side proof too");
  assert(S.printDataUrl === S.composedPrint256 && !!S.composedPrint256, "B: the composed print itself is untouched (it still ships in the order payload)");

  // A direct print (no composed pair) keeps the garment composite.
  S.composedPrint256 = "data:other"; S.composedArt256 = "";
  sb.hfReviewSync206();
  assert(els["#hfReviewImg206"].src === "/swag/hf-blank-back-black218.jpg" && els["#hfReviewPrint206"].src === S.printDataUrl, "B: a direct photo print still composites on the garment blank (r206/r211 contract stands)");
  assert(els["#hfReviewPrintArea206"].hidden === false, "B: the garment path stands the print area back up");

  // An applied avatar design keeps the garment composite.
  S.avatarApplied206 = true; S.avatarDataUrl206 = S.printDataUrl;
  sb.hfReviewSync206();
  assert(String(els["#hfReviewImg206"].src).startsWith("/swag/hf-blank-"), "B: an applied design still composites on the garment (r218 contract stands)");
}

/* ================= C. real taps, phone width ================= */
async function boot286(port, dir) {
  const child = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-286", OPENAI_API_KEY: "test-key-286", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy-286", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" }, stdio: "ignore" });
  for (let i = 0; i < 80; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch {} await wait(250); }
  child.kill("SIGKILL"); throw new Error("FAIL: fixture server did not boot");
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
{
  const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellRoot = "/home/hatch/.cache/ms-playwright";
  const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
  const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
  assert(fs.existsSync(EXE), "C: the headless Chromium shell is available");
  const dir = fs.mkdtempSync("/tmp/hh-r286c-");
  let child = await boot286(8993, dir);
  child.kill("SIGKILL"); await wait(400);
  buildFixture(dir);
  child = await boot286(8993, dir);
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  try {
    // Desktop drive — the full layered path (Emil's entry: a
    // real play, frozen + composed before Review).
    const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
    await page.goto("http://127.0.0.1:8993/", { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
    await page.evaluate(() => window.openHypeFrame(71));
    await page.waitForFunction(() => hfState.frozen && !!hfState.printDataUrl, null, { timeout: 40000 });
    await page.locator('#hfStyleCards256 [data-hf-style256="vintage"]').click();
    await page.locator('#hfLetters256 [data-hf-letter256="White"]').click();
    await page.locator('#hfSizes [data-hf-size="YM"]').click();
    await page.locator("#hfReviewBtn215").click();
    await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
    await page.waitForTimeout(600);
    const rev = await page.evaluate(() => ({
      a: document.querySelector("#hfReviewImg206").getAttribute("src"),
      b: document.querySelector("#hfReviewImgB256").getAttribute("src"),
      areaHidden: document.querySelector("#hfReviewPrintArea206").hidden,
      layersHidden: document.querySelector("#hfLayersReview256").hidden,
    }));
    assert(rev.a === "/hf-sample-stage279-white.jpg?v=284", "C: the print-side proof is the Vintage + White sample (Emil's picks, carried over)");
    assert(rev.b === "/hf-sample-front262.jpg", "C: the other-side proof is the front sample");
    assert(rev.areaHidden === true && rev.layersHidden === true, "C: no layered render rides the proofs");
    await page.close();

    // Phone drive — Emil's form screenshot: no horizontal
    // overflow on the Review screen, and the send button does
    // not overlap its no-payment caption. (No freeze wait: the
    // no-print branch paints the same samples.)
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await phone.goto("http://127.0.0.1:8993/", { waitUntil: "load", timeout: 60000 });
    await phone.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); });
    await phone.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
    await phone.evaluate(() => window.openHypeFrame(71));
    await phone.waitForFunction(() => { const c = document.querySelector('#hfStyleCards256 [data-hf-style256="vintage"]'); return !!c && c.offsetParent !== null; }, null, { timeout: 20000 });
    await phone.locator('#hfStyleCards256 [data-hf-style256="vintage"]').click();
    await phone.locator('#hfLetters256 [data-hf-letter256="White"]').click();
    await phone.locator('#hfSizes [data-hf-size="YM"]').click();
    await phone.locator("#hfReviewBtn215").click();
    await phone.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
    await phone.waitForTimeout(600);
    const ph = await phone.evaluate(() => ({
      a: document.querySelector("#hfReviewImg206").getAttribute("src"),
      scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
    }));
    assert(ph.a === "/hf-sample-stage279-white.jpg?v=284", "C: on the phone the proof carries the same sample over");
    assert(ph.scrollW <= ph.innerW + 1, `C: the Review screen does not overflow horizontally at phone width (scrollW ${ph.scrollW} vs ${ph.innerW})`);
    const boxes = await phone.evaluate(() => {
      const btn = document.querySelector("#hfOrderForm button[type=submit]");
      const sub = document.querySelector(".hf-review-sub206");
      btn.scrollIntoView({ block: "center" });
      const rb = btn.getBoundingClientRect(), rs = sub.getBoundingClientRect();
      return { btnBottom: Math.round(rb.bottom), subTop: Math.round(rs.top) };
    });
    assert(boxes.subTop >= boxes.btnBottom - 1, `C: the no-payment caption sits below the send button, not under it (btn bottom ${boxes.btnBottom}, caption top ${boxes.subTop})`);
  } finally {
    await browser.close();
    child.kill("SIGKILL");
  }
}

console.log(`\ntest-r286: ${oks} ok, ${failures} failed`);
if (failures) process.exit(1);

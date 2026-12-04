// Round 279 (2026-11-30) — the studio stage follows the
// LETTERING COLOR. Emil: "what if in hype studio when they
// click a color against one of the four selections we show
// that hoodie with that selected image with that color on
// it? So Kameron name would change colors." Then his color
// rule: "Only Ombré should have the mix coloring. The rest
// are flat colors." The Brush proof (8 flat colors,
// recolored from his own stage image — only the name's
// pixels change) got his "Love it", and this round builds
// the same for Vintage + Varsity and wires the swap.
// What this round pins:
//   - 24 new stage assets: for each of Brush / Vintage /
//     Varsity, one variant per lettering color, the name in
//     the EXACT flat palette hex (HF_LETTERS256), everything
//     else pixel-identical to the style's R262/R264 stage
//     image (verified at build time by mask-diff: zero
//     changed pixels outside the name mask; crown, photo,
//     HYPE FRAME untouched).
//   - hfSampleBack264 resolves (style, letter256): flat
//     styles → their 279 variant for the selected color;
//     Ombré → the single R264 image for EVERY color (its
//     mix coloring is the style). [→280: Ombré resolves to
//     its mix variants; see test-r280.] letter256 defaults
//     to Blue, so the studio opens on Brush in flat Blue.
//   - A lettering pick repaints stage (Back view) or the
//     other-side card (Front view) through the existing
//     hfPickLetter256 → hfGarmentSync206 → hfSamplePaint262
//     seam — no new wiring. A style pick keeps the color.
//   - Name / number / hoodie color / size edits still never
//     repaint. The FRONT stays hf-sample-front262.jpg for
//     every style and color. Tiles, Review, payload stand.
//   - The 24 variants preload on studio open.
// Layers: A. statics (assets, seams, pins). B. VM drive
//   (resolution matrix, entry, repaint seams, invariance).
//   C. HTTP (the server serves the pin + all 24 variants).
// Pins: app.js v279 / styles v252. server.js UNCHANGED.
// Run: node test-r279.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { spawn } from "node:child_process";

const ROOT = new URL(".", import.meta.url).pathname;
let oks = 0, failures = 0;
function assert(cond, msg) { if (cond) { oks++; console.log("ok -", msg); } else { failures++; console.error("FAIL -", msg); } }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const home = read("public/index.html");
const appJs = read("public/app.js");
const studio = home.slice(home.indexOf('id="hfStudio"'), home.indexOf('id="hfThanks250"'));
const FRONT = "/hf-sample-front262.jpg";
const OMBRE = "/hf-sample-hoodie-ombre264.jpg";
const COLORS = ["white", "black", "blue", "red", "green", "gold", "purple", "pink"];
const PREFIX279 = {
  brush: "/hf-sample-hoodie-brush279-",
  vintage: "/hf-sample-stage279-",
  varsity: "/hf-sample-hoodie-varsity279-",
};
const variant = (st, c) => PREFIX279[st] + c + ".jpg";
const variantUrl = (st, c) => variant(st, c) + "?v=284"; // Round 284: the resolver returns versioned URLs; variant() stays the bare file path — the suffix is the R284 image version, NOT the app pin (it stays 284 until the variants regenerate; a pin-bump sed swept it to 286 in R286 prep and this line is restored)

/* ================= A. statics ================= */
assert(home.includes('src="app.js?v=306"') && home.includes('href="styles.css?v=306"'), "A: asset pins — app.js now v279 (Round 279); styles keeps v252 (unchanged this round)");
assert(appJs.includes("const HF_SAMPLE_COLOR279 = {"), "A: the color-variant prefix map ships");
for (const st of Object.keys(PREFIX279)) {
  assert(appJs.includes(`${st}: "${PREFIX279[st]}"`), `A: the map names the ${st} variant prefix ${PREFIX279[st]}`);
}
assert(/HF_SAMPLE_COLOR279 = \{[^}]*ombre: "\/hf-sample-hoodie-ombre280-"/.test(appJs), "A: Ombré IS in the color map with its mix variants — →280 REMOVED-BY-SPEC (was R279: NOT in the map, its mix coloring never swapped; Emil, 2026-11-30: 'Ombré is not working' — a color pick that changed nothing read as broken)");
{
  const resolver = appJs.slice(appJs.indexOf("function hfSampleBack264()"), appJs.indexOf("let hfPreloaded264"));
  assert(resolver.includes("HF_SAMPLE_COLOR279[st]") && resolver.includes('".jpg?v=284"') && resolver.includes("letter256"), "A: the resolver appends the selected lettering color for flat styles");
  assert(resolver.includes("HF_SAMPLE_BACK264[st] || HF_SAMPLE_BACK264.brush"), "A: the resolver still falls back to the R264 base map (Ombré's path)");
}
assert(appJs.includes("Object.values(HF_SAMPLE_COLOR279)"), "A: the preload warms the color variants on studio open");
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
  const crypto = await import("node:crypto");
  const hash = (p) => crypto.createHash("md5").update(fs.readFileSync(p)).digest("hex");
  for (const st of Object.keys(PREFIX279)) {
    const hashes = new Set();
    for (const c of COLORS) {
      const f = variant(st, c).slice(1);
      const p = path.join(ROOT, "public", f);
      assert(fs.existsSync(p), `A: public/${f} ships`);
      const buf = fs.readFileSync(p);
      const sz = jpegSize(buf);
      assert(!!sz && sz.w === 984 && sz.h === 1388, `A: ${f} is the stage's exact 984×1388 frame (→281: rebuilt at 2×; was 492×694)`);
      assert(buf.length > 20000, `A: ${f} is a real image (${buf.length} bytes)`);
      hashes.add(hash(p));
    }
    assert(hashes.size === 8, `A: ${st}'s eight color variants are eight genuinely different images`);
  }
  const brushBase = hash(path.join(ROOT, "public", "hf-sample-hoodie-brush264.jpg"));
  assert(hash(path.join(ROOT, "public", "hf-sample-hoodie-brush279-blue.jpg")) !== brushBase, "A: flat Blue is NOT the R264 gradient original (the flat rule applies to Blue too)");
}
// Seams that must not move: painter, tiles, front.
{
  const paint = appJs.slice(appJs.indexOf("function hfSamplePaint262"), appJs.indexOf("function hfGarmentSync206"));
  assert(paint.includes('view === "front" ? HF_SAMPLE_FRONT262 : hfSampleBack264()'), "A: the painter still takes the front sample for Front and the resolved sample for Back");
  for (const st of ["ombre", "brush", "vintage", "varsity"]) {
    assert(studio.includes(`src="/hf-sample-${st}262.jpg"`), `A: the ${st} style card still carries the R262 mockup tile`);
  }
}

/* ================= B. VM drive ================= */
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

  // Entry: Brush + Blue preselected → flat Blue Brush stage.
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === variantUrl("brush", "blue"), "B: entry paints Brush in flat BLUE (the preselected style + color)");
  assert(els["#hfThumbImg260"].src === FRONT, "B: entry card wears the front sample");

  // Resolution matrix.
  for (const [st, c] of [["brush", "pink"], ["brush", "white"], ["varsity", "gold"], ["varsity", "black"], ["vintage", "red"], ["vintage", "green"]]) {
    S.style256 = st; S.letter256 = c[0].toUpperCase() + c.slice(1);
    assert(sb.hfSampleBack264() === variantUrl(st, c), `B: the resolver maps ${st} + ${c} → ${variantUrl(st, c)}`);
  }
  for (const c of ["Blue", "Pink", "Gold"]) {
    S.style256 = "ombre"; S.letter256 = c;
    assert(sb.hfSampleBack264() === `/hf-sample-hoodie-ombre280-${c.toLowerCase()}.jpg?v=284`, `B: Ombré + ${c} → its ${c} mix variant — →280 REMOVED-BY-SPEC (was R279: the single R264 Ombré image for every color)`);
  }
  S.style256 = "brush"; S.letter256 = "";
  assert(sb.hfSampleBack264() === variantUrl("brush", "blue"), "B: a missing lettering selection falls back to Blue");
  S.letter256 = "Blue";

  // A color pick repaints the stage (Back view).
  sb.hfPickLetter256("Pink");
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === variantUrl("brush", "pink") && els["#hfThumbImg260"].src === FRONT, "B: picking Pink repaints the stage to Brush in flat Pink; the card keeps the front");

  // A style pick keeps the color.
  sb.hfPickStyle256("varsity");
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === variantUrl("varsity", "pink"), "B: picking Varsity keeps Pink — the stage swaps to Varsity in flat Pink");
  sb.hfPickStyle256("vintage");
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === variantUrl("vintage", "pink"), "B: picking Vintage keeps Pink — the stage swaps to Vintage in flat Pink");
  sb.hfPickStyle256("ombre");
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === "/hf-sample-hoodie-ombre280-pink.jpg?v=284", "B: picking Ombré keeps Pink — the stage swaps to Ombré in the Pink mix — →280 REMOVED-BY-SPEC (was R279: the single Ombré image whatever the color)");
  sb.hfPickLetter256("Gold");
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === "/hf-sample-hoodie-ombre280-gold.jpg?v=284", "B: a color pick while on Ombré repaints to that color's mix — →280 REMOVED-BY-SPEC (was R279: changed nothing on stage, by the design then in force)");
  sb.hfPickStyle256("brush");
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === variantUrl("brush", "gold"), "B: returning to Brush wears the CURRENT color (Gold), not a stale one");

  // Front view: stage is the crest front; the card carries
  // the (style, color) back and follows color picks.
  S.garmentView206 = "front";
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === FRONT && els["#hfThumbImg260"].src === variantUrl("brush", "gold"), "B: on Front view the stage is the crest front and the card wears Brush in Gold");
  sb.hfPickLetter256("Red");
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === FRONT && els["#hfThumbImg260"].src === variantUrl("brush", "red"), "B: a color pick on Front view repaints the card to the new color's back — the stage stays the front");
  S.garmentView206 = "back";
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === variantUrl("brush", "red"), "B: flipping back lands on the current (style, color) — Brush in Red");

  // Remaining invariance: name / hoodie color / size edits
  // never repaint.
  els["#hfName"].value = "Somebody Else";
  sb.composeHfPrint();
  S.colorway = "Heather Gray";
  S.size = "AL";
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === variantUrl("brush", "red") && els["#hfThumbImg260"].src === FRONT, "B: name, hoodie-color and size changes do NOT repaint the stage or the card");
}

/* ================= C. HTTP ================= */
{
  const dir = fs.mkdtempSync(path.join("/tmp", "hh-r279-"));
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  const child = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: "12793", DATA_DIR: dir, OWNER_TOKEN: "owner-279", OPENAI_API_KEY: "test-key-279", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy-279", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" }, stdio: "ignore" });
  try {
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { try { const r = await fetch("http://127.0.0.1:12793/api/health"); up = r.ok; } catch {} if (!up) await wait(250); }
    assert(up, "C: the fixture server boots");
    if (up) {
      const homeR = await fetch("http://127.0.0.1:12793/");
      const homeT = await homeR.text();
      assert(homeR.status === 200 && homeT.includes('src="app.js?v=306"'), "C: the served homepage carries the v279 app.js pin");
      for (const st of Object.keys(PREFIX279)) {
        for (const c of COLORS) {
          const r = await fetch("http://127.0.0.1:12793" + variant(st, c));
          const buf = Buffer.from(await r.arrayBuffer());
          assert(r.status === 200 && buf.length > 20000 && buf[0] === 0xff && buf[1] === 0xd8, `C: ${variant(st, c)} serves as a JPEG (HTTP ${r.status}, ${buf.length} bytes)`);
        }
      }
      for (const u of [OMBRE, FRONT]) {
        const r = await fetch("http://127.0.0.1:12793" + u);
        assert(r.status === 200, `C: ${u} still serves (HTTP ${r.status})`);
      }
    }
  } finally {
    child.kill("SIGKILL");
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\n${oks} ok, ${failures} failures`);
process.exit(failures ? 1 : 0);

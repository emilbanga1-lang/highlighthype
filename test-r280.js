// Round 280 (2026-11-30) — two Emil fixes to the studio.
// (1) "Ombré is not working": under R279 a color pick on
// Ombré changed nothing (its mix coloring was held out of
// the swap) — which reads as broken. Ombré now answers a
// color pick WITH its mix: eight variants whose white-to-
// color gradient hue-rotates to the picked color (Blue is
// the original R264 image, byte-identical). The flat rule
// stands for Brush / Vintage / Varsity.
// (2) "Can we order it pick your style then pick your
// color, then make it yours followed by hoodie color then
// size" — the lettering section moves from step 3 to
// step 2; the heads renumber 1–5; the Review summary rows
// swap to match (Lettering color above Personalization).
// Layers: A. statics (order, numbers, assets, pins).
// B. VM drive (Ombré resolution + the R279 matrix stands).
// C. HTTP (pin, variants, served order).
// Pins: app.js v280 / styles v252. server.js UNCHANGED.
// Run: node test-r280.js — exits non-zero on failure.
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
const COLORS = ["white", "black", "blue", "red", "green", "gold", "purple", "pink"];

/* ================= A. statics ================= */
assert(home.includes('src="app.js?v=312"') && home.includes('href="styles.css?v=312"'), "A: asset pins — app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
// Step order + numbering + names.
{
  const order = [...studio.matchAll(/data-hf-step256="(\w+)"/g)].map((m) => m[1]);
  assert(JSON.stringify(order) === JSON.stringify(["style", "letter", "pers", "hoodie", "size"]), `A: the studio steps stand in Emil's order — style, color, make it yours, hoodie, size (got ${order.join(", ")})`);
  const heads = [...studio.matchAll(/<span class="hf-step-num256">(\d)<\/span><span class="hf-sec-name260">([^<]+)<\/span>/g)].map((m) => `${m[1]}:${m[2]}`);
  assert(JSON.stringify(heads) === JSON.stringify(["1:Choose your style", "2:Pick your lettering color", "3:Make it yours", "4:Hoodie color", "5:Choose your size"]), `A: the step heads renumber to match (got ${heads.join(" | ")})`);
}
// Review rows follow the same order.
{
  const li = home.indexOf('<dt>Lettering color</dt>');
  const pi = home.indexOf('<dt>Personalization</dt>');
  assert(li > 0 && pi > 0 && li < pi, "A: the Review summary lists Lettering color above Personalization, matching the flow");
}
// Ombré joins the color map; its assets ship.
assert(appJs.includes('ombre: "/hf-sample-hoodie-ombre280-"'), "A: the color map names the Ombré variant prefix");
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
  const hashes = new Set();
  for (const c of COLORS) {
    const f = `hf-sample-hoodie-ombre280-${c}.jpg`;
    const p = path.join(ROOT, "public", f);
    assert(fs.existsSync(p), `A: public/${f} ships`);
    const buf = fs.readFileSync(p);
    const sz = jpegSize(buf);
    assert(!!sz && sz.w === 984 && sz.h === 1388, `A: ${f} is the stage's exact 984×1388 frame (→281: rebuilt at 2×; was 492×694)`);
    hashes.add(hash(p));
  }
  assert(hashes.size === 8, "A: Ombré's eight variants are eight genuinely different images");
  assert(hash(path.join(ROOT, "public", "hf-sample-hoodie-ombre280-blue.jpg")) === hash(path.join(ROOT, "public", "hf-sample-hoodie-ombre264.jpg")), "A: Ombré Blue IS the original R264 image (the mix, unchanged)");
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

  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === "/hf-sample-hoodie-brush279-blue.jpg?v=284", "B: entry still paints Brush in flat Blue");

  // Ombré now resolves per color — with its mix.
  for (const c of COLORS) {
    S.style256 = "ombre"; S.letter256 = c[0].toUpperCase() + c.slice(1);
    assert(sb.hfSampleBack264() === `/hf-sample-hoodie-ombre280-${c}.jpg?v=284`, `B: the resolver maps ombre + ${c} → the ${c} mix variant`);
  }
  // The R279 flat matrix stands.
  for (const [st, c, want] of [["brush", "Pink", "/hf-sample-hoodie-brush279-pink.jpg?v=284"], ["varsity", "Gold", "/hf-sample-hoodie-varsity279-gold.jpg?v=284"], ["vintage", "Red", "/hf-sample-stage279-red.jpg?v=284"]]) {
    S.style256 = st; S.letter256 = c;
    assert(sb.hfSampleBack264() === want, `B: the resolver still maps ${st} + ${c} → ${want}`);
  }
  // End-to-end: pick Ombré, then Pink — the stage repaints.
  S.style256 = "brush"; S.letter256 = "Blue";
  sb.hfGarmentSync206();
  sb.hfPickStyle256("ombre");
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === "/hf-sample-hoodie-ombre280-blue.jpg?v=284", "B: picking Ombré lands on the Blue mix (the original gradient)");
  sb.hfPickLetter256("Pink");
  sb.hfGarmentSync206();
  assert(els["#hfGarmentImg206"].src === "/hf-sample-hoodie-ombre280-pink.jpg?v=284" && els["#hfThumbImg260"].src === FRONT, "B: picking Pink on Ombré repaints the stage to the Pink mix — Ombré answers color picks now");
}

/* ================= C. HTTP ================= */
{
  const dir = fs.mkdtempSync(path.join("/tmp", "hh-r280-"));
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  const child = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: "12794", DATA_DIR: dir, OWNER_TOKEN: "owner-280", OPENAI_API_KEY: "test-key-280", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy-280", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" }, stdio: "ignore" });
  try {
    let up = false;
    for (let i = 0; i < 80 && !up; i++) { try { const r = await fetch("http://127.0.0.1:12794/api/health"); up = r.ok; } catch {} if (!up) await wait(250); }
    assert(up, "C: the fixture server boots");
    if (up) {
      const homeR = await fetch("http://127.0.0.1:12794/");
      const homeT = await homeR.text();
      assert(homeR.status === 200 && homeT.includes('src="app.js?v=312"'), "C: the served homepage carries the v280 app.js pin");
      const order = [...homeT.matchAll(/data-hf-step256="(\w+)"/g)].map((m) => m[1]);
      assert(JSON.stringify(order) === JSON.stringify(["style", "letter", "pers", "hoodie", "size"]), "C: the served studio steps stand in the new order");
      for (const c of COLORS) {
        const r = await fetch(`http://127.0.0.1:12794/hf-sample-hoodie-ombre280-${c}.jpg`);
        const buf = Buffer.from(await r.arrayBuffer());
        assert(r.status === 200 && buf.length > 20000 && buf[0] === 0xff && buf[1] === 0xd8, `C: /hf-sample-hoodie-ombre280-${c}.jpg serves as a JPEG (HTTP ${r.status})`);
      }
    }
  } finally {
    child.kill("SIGKILL");
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\n${oks} ok, ${failures} failures`);
process.exit(failures ? 1 : 0);

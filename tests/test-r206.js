// Round 206 test: the hoodie preview round (Emil, 2026-11-26).
// Run: node test-r206.js
// What this suite pins down:
//   A. Pins: app.js v207 / styles v204 (both files changed) —
//      →208: app.js now v208 / styles now v205 (Round 207).
//   B. Part A statics: the on-garment preview block in the studio
//      (stage, garment img, print area + print img, back-words
//      treatment, front/back flip, wide-shot note — →215: the
//      note + dashed guide are retired; §B pins their absence
//      and the one-page layout order); app.js points
//      at the four derived garment illustrations; the SVGs exist
//      on disk with the baked-in street graphics stripped.
//      →211: the garment art is the photoreal hf-blank-*211.jpg
//      photo set; the illustrations are unreferenced (files stay
//      in place); the hero rides Steps 1–2; the review stage is
//      retired (Review is Step 3).
//   C. Part A drive (VM): hfGarmentSync206 — front view shows the
//      print at its placement; back view shows the embroidered
//      words (name / custom / none), the garment follows the
//      colorway, the print rides the side it sits on, a wide
//      frame flags the print-area outline + note (→215: NO
//      frame flags any guide — the painter never draws one),
//      and nothing shows before a freeze.
//   D. Part C: fine scrubbing — the ±0.1s steppers ride
//      hfJumpToFrame (so the capture uses the nudged time),
//      accumulate from the picked frame, clamp at the ends, and
//      stand down for photo plays; the fine readout format.
//   E. Part E: the three style minis ride the preset buttons;
//      hfSyncFrozenThumb re-renders minis + garment on every
//      recompose (the choke-point hooks).
//   F. Part B statics: the avatar panel + the verbatim consent
//      line in the studio; the client posts ONLY {image} (no
//      prompt field can exist); the order payload carries
//      avatarGenerated; the server carries the locked prompt
//      constant, the OPENAI_API_KEY gate and the kill switch.
//   G. Part B server, NO key: status {configured:false}, the
//      generate endpoint answers 503 {configured:false}.
//   H. Part B server, fake key + stub upstream: status true; a
//      generation round-trips the stub's PNG; the stub saw the
//      Bearer key, model gpt-image-1 and the LOCKED prompt — a
//      client-sent "prompt" field never reaches upstream; a
//      malformed frame is a 400.
//   I. Part B kill switch: HH_NO_AVATAR=1 with a key set still
//      answers configured:false / 503.
//   J. Part B rate limit: 6 generations per IP per hour — the
//      7th is a 429.
//   K. Order marking: avatarGenerated + imageStyle avatar stores
//      avatar_generated=1 (owner API + the owner email's AI
//      avatar line); avatar style alone stays "illustrate
//      first"; a photo order's flag is ignored.
//   L. Served: the homepage carries the pins + studio blocks;
//      the garment SVGs serve.
//   Scope update (Emil, later on 2026-11-26, from his
//   configurator mockup):
//   M. Layout + the preview-only flip: the garment preview is
//      the studio's hero (above the grid); the sections run
//      Your moment → Artwork → Hoodie color → Size →
//      personalization; the preview defaults to Black + BACK;
//      driving the flip changes ONLY garmentView206 — the
//      order payload built from the state is byte-identical
//      before/after flips, and two orders posted around flips
//      store identically server-side.
//   N. The avatar approval gate + the review stage: a finished
//      generation previews on the garment WITHOUT becoming the
//      print (no auto-apply in the maker); the form CTA is
//      "Review hoodie request" (+ "No payment today"); the
//      review reflects color / size / placement / artwork /
//      back text (VM drive of hfReviewSync206) and the send
//      behind it (hfSubmitOrder206) posts the pre-R206 payload
//      shape, while the bare form submit no longer posts.
//      →211: Review is Step 3 — the form lives on it and its
//      submit IS the send ("Send hoodie request"); the review
//      render rides the shared photo painter.
// Exits non-zero on failure. The real OpenAI API is NEVER
// called: no key exists locally, and the configured boots point
// HF_AVATAR_BASE_URL at an in-process stub.
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";

const ROOT = new URL(".", import.meta.url).pathname;
const assert = (cond, msg) => { if (!cond) throw new Error("FAIL: " + msg); console.log("ok -", msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

async function boot(port, extraEnv = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r206-"));
  const child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: tmp, AI_VISION_API_KEY: "", OPENAI_API_KEY: "", HH_NO_AVATAR: "", HF_AVATAR_BASE_URL: "", ...extraEnv },
    stdio: "pipe",
  });
  let log = "";
  child.stdout.on("data", (d) => { log += d; });
  child.stderr.on("data", (d) => { log += d; });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 50; i++) { try { await fetch(base + "/api/health"); break; } catch { await wait(200); } }
  const j = async (p, opts = {}) => { const r = await fetch(base + p, opts); const body = await r.json().catch(() => ({})); return { status: r.status, body }; };
  return { tmp, child, base, j, getLog: () => log, stop: () => child.kill("SIGKILL") };
}

const home = fs.readFileSync(path.join(ROOT, "public/index.html"), "utf8");
const appJs = fs.readFileSync(path.join(ROOT, "public/app.js"), "utf8");
const css = fs.readFileSync(path.join(ROOT, "public/styles.css"), "utf8");
const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
const studio = home.slice(home.indexOf('id="hypeframe"'), home.indexOf('id="how"'));

// ---- A. pins ----
assert(home.includes('href="styles.css?v=323"') && home.includes('src="app.js?v=323"'), "A: asset pins — app.js v207 / styles v204 (Round 206; both files changed) — →208: app.js now v208 (Round 207); styles now v205 (Round 207) — →209: app.js now v209 (Round 208); styles keeps v205 (unchanged this round) — →210: app.js now v210 (Round 209); styles now v206 (Round 209) — →211: app.js now v211 (Round 210); styles now v207 (Round 210) — →212: app.js now v212 (Round 211); styles now v208 (Round 211) — →213: app.js now v213 (Round 214); styles now v209 (Round 214) — →214: app.js now v214 (Round 215) — →217: app.js now v215 (Round 217); styles keeps v210 (unchanged this round); styles now v210 (Round 215) — →218: app.js now v216 (Round 218); styles keeps v210 (unchanged this round) — →219: app.js now v217 (Round 219); styles now v211 (Round 219) — →220: app.js now v218 (Round 220); styles now v212 (Round 220) — →221: app.js now v219 (Round 221); styles now v213 (Round 221) — →222: app.js now v220 (Round 222); styles now v214 (Round 222) — →224: app.js now v221 (Round 224); styles keeps v214 (unchanged this round) — →223: app.js now v222 (Round 223); styles now v215 (Round 223) — →226: app.js now v223 (Round 226); styles now v216 (Round 226) — →227: app.js now v224 (Round 227); styles now v217 (Round 227) — →229: app.js now v225 (Round 229); styles now v218 (Round 229) — →230: app.js now v226 (Round 230); styles now v219 (Round 230) — →231: app.js now v227 (Round 231); styles keeps v219 (unchanged this round) — →232: app.js now v228 (Round 232); styles now v220 (Round 232) — →233: app.js now v229 (Round 233); styles now v221 (Round 233) — →234: app.js now v230 (Round 234); styles keeps v221 (unchanged this round) — →235: app.js now v231 (Round 235); styles now v222 (Round 235) — →236: app.js now v232 (Round 236); styles now v223 (Round 236) — →237: app.js now v233 (Round 237); styles now v224 (Round 237) — →238: app.js now v234 (Round 238); styles now v225 (Round 238) — →239: app.js now v235 (Round 239); styles keeps v225 (unchanged this round) — →240: app.js now v236 (Round 240); styles now v226 (Round 240) — →242: app.js now v237 (Round 242); styles now v227 (Round 242) — →243: app.js now v238 (Round 243); styles keeps v227 (unchanged this round) — →244: app.js now v239 (Round 244); styles now v228 (Round 244) — →245: app.js now v240 (Round 245); styles keeps v228 (unchanged this round) — →246: app.js now v241 (Round 246); styles now v230 (Round 246) — →247: styles now v230 (Round 247) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");

// ---- B. Part A statics ----
for (const id of ["hfGarment206", "hfGarmentStage206", "hfGarmentImg206", "hfGarmentPrintArea206", "hfGarmentPrint206", "hfGarmentBackText206"])
  assert(studio.includes(`id="${id}"`), "B: garment preview carries #" + id);
assert(!studio.includes('id="hfGarmentWide206"'), "B: →215: the wide-frame note is retired with the dashed guide — the garment block carries no guide element");
assert(studio.includes('data-hf-garment-view="front"') && studio.includes('data-hf-garment-view="back"'), "B: the preview flips front / back");
assert(!studio.includes("Preview — the style sample with your words on it") && appJs.includes("the style sample with your personalization"), "B: the preview is labeled as a preview — →258 (Studio v3): the caption honestly names what the preview is — the style sample with the family's words on it — →260 REMOVED-BY-SPEC: the garment caption bar is gone (the mockup's stage carries no caption); the honest naming stands in the Review proof captions");
for (const f of ["hf-blank-front-black218.jpg", "hf-blank-back-black218.jpg", "hf-blank-front-gray211.jpg", "hf-blank-back-gray211.jpg"]) {
  assert(appJs.includes("/swag/" + f), "B: app.js points at " + f + " — →211: the garment art is the photoreal blank photo set (Round 211), not the Round 206 illustrations — →218: BLACK is Emil's washed-black hoodie (218 blanks, re-measured zones); gray keeps the 211 set");
  const jpg = fs.readFileSync(path.join(ROOT, "public/swag", f));
  assert(jpg[0] === 0xff && jpg[1] === 0xd8, "B: " + f + " is a real JPEG blank on disk");
}
for (const f of ["hf-garment-front-black206.svg", "hf-garment-back-black206.svg", "hf-garment-front-gray206.svg", "hf-garment-back-gray206.svg"]) {
  assert(!appJs.includes("/swag/" + f) && !home.includes("/swag/" + f), "B: →211: the studio no longer references the illustration " + f + " (the file stays in place, unreferenced)");
}
assert(css.includes(".hf-garment-stage206{") && !css.includes("aspect-ratio:640/720") && css.includes(".hf-garment-img206{display:block;width:100%;height:auto}") && css.includes(".hf-garment206[hidden]{display:none}"), "B: garment CSS — →211: the stage wraps the photo at its natural aspect (no fixed illustration aspect), [hidden] guarded");
assert(css.includes(".hf-garment-shade211{") && css.includes("mix-blend-mode:soft-light") && css.includes(".hf-garment-crest211{") && css.includes("mix-blend-mode:screen"), "B: →211: the shade layer (soft-light fabric shading over the print) + the screen-blended crest ship");
assert(!home.includes('id="hfReview206"') && !css.includes(".hf-review206{") && !css.includes(".hf-step-panel211") && css.includes(".hf-stickybar215{") && css.includes("#hfProduct215[hidden]{display:none}") && css.includes(".hf-changeframe206[hidden]{display:none}"), "B: →211: the review stage is retired (Review is Step 3 now) — →215: the step panels are retired too (the studio is one product page + Review); the sticky bar + product-page [hidden] guards ship");
// Scope update layout (see also M): hero position + section order.
// →211: the hero rides Step 1 (Moment) and moves to Step 2
// (Design); the sections live inside their steps.
// →215: one product page — hero, buy card, collapsed rows.
assert(studio.indexOf('id="hfGarment206"') > studio.indexOf('id="hfProduct215"') && studio.indexOf('id="hfGarment206"') < studio.indexOf('id="hfPriceTop222"'), "B: →215: the garment preview is the product page's hero, above the buy card (it no longer moves between step slots) — →260: the garment is the LEFT pane's hero, ahead of the controls pane and its foot price line");
const prod215 = studio.slice(studio.indexOf('id="hfProduct215"'), studio.indexOf('id="hfReview215"'));
const buy215 = studio.slice(studio.indexOf('data-hf-step256="hoodie"'), studio.indexOf('id="hfReview215"'));
assert(buy215.indexOf('id="hfColors"') > -1 && buy215.indexOf('id="hfSizes"') > buy215.indexOf('id="hfColors"'), "B: →215: the buy card runs Color → Size → $110 — →222: the buy card is the Color & size section and runs Color → Size (the $110 moved under the product name, #hfPriceTop222; the slice end moved from hfRowPhoto215 to the sticky bar) — →260: the buy card is gone; Steps 4–5 of the pane run Hoodie color → Size in the same order");
const art215 = studio.slice(studio.indexOf('data-hf-step256="pers"'), studio.indexOf('data-hf-step256="hoodie"')); // →280: sliced pers→hoodie (was pers→letter) — Emil's reorder put letter BEFORE pers, which inverted the old slice
assert(!studio.includes('id="hfArtworkPanel215"') && !studio.includes('id="hfAvatarPanel206"') && art215.indexOf('id="hfLabel218"') > -1 && !art215.includes('data-hf-preset') && !studio.includes('id="hfImageStyles"'), "B: →215: the Artwork panel runs Photo/Avatar → print style — →229: the print style picker is REMOVED (Emil); the panel runs Photo/Avatar → design label, format fixed — →242: the Photo/Avatar picker MOVED UP into the garment card, under the Front/Back flip (Emil: bring the avatar/Frame choice up to the preview); the panel keeps the explainer → avatar maker → design label — →246: the Artwork section is DELETED (Emil: customers must not know how the image is generated); the Design label is its own section (#hfDesignPanel246), the picker stays in the garment card, and the avatar lifecycle lives in the preview card (test-r246 §D)");
assert(!prod215.includes('id="hfSides"') && !prod215.includes('id="hfPlacementPanel215"'), "B: →215: Print placement lives in its own collapsed panel — →260 REMOVED-BY-SPEC: placement has no panel and no picker; the front is the crest view and every order is a back print");
const review215 = studio.slice(studio.indexOf('id="hfReview215"'));
assert(!review215.includes('id="hfSizes"') && !review215.includes('id="hfBackText197"'), "B: →215: Review hosts no Size or Personalization control — they live on the product page now");
assert(review215.includes('id="hfReviewSize206"') && review215.includes('id="hfReviewBack206"'), "B: →215: Review SUMMARIZES the size + back-text choices instead");
assert(prod215.indexOf('id="hfSizes"') > -1 && prod215.indexOf('id="hfBackText197"') > -1 && (studio.match(/id="hfBackText197"/g) || []).length === 1, "B: →215: Size + the personalization control live on the product page, the control exactly once");
assert(!studio.includes('id="hfChangeFrame206"'), "B: 'Your moment' carries the Change frame action — →258 REMOVED-BY-SPEC: no Your moment section, no Change frame");
assert(studio.includes('id="hfReview215"') && studio.includes('id="hfReviewImg206"') && studio.includes('id="hfReviewSize206"') && studio.includes('id="hfReviewPlacement206"') && studio.includes('id="hfReviewArt206"'), "B: →211: the Review step ships (compact garment + size / placement / artwork rows; the send is the form's own submit) — →215: as the Review SCREEN (#hfReview215)");

// ---- C. Part A drive (VM) ----
{
  const block = appJs.slice(appJs.indexOf("const HF_GARMENT_ART206"), appJs.indexOf("function hfFineStep206"));
  const mkEl = () => ({
    hidden: false, textContent: "", value: "", style: {}, attrs: {},
    classList: { set: new Set(), toggle(c, on) { if (on) this.set.add(c); else this.set.delete(c); } },
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return k === "src" ? (this._src ?? null) : (this.attrs[k] ?? null); },
    set src(v) { this._src = v; }, get src() { return this._src; },
  });
  const els = {
    "#hfGarment206": mkEl(), "#hfGarmentImg206": mkEl(), "#hfGarmentPrintArea206": mkEl(),
    "#hfGarmentPrint206": mkEl(), "#hfGarmentBackText206": mkEl(),
    "#hfCanvas": { width: 1280, height: 720 },
    "#hfName": { value: "Nick" }, "#hfJersey": { value: "13" }, "#hfBackCustom197": { value: "GO HAWKS!" },
  };
  const flips = [{ dataset: { hfGarmentView: "front" }, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } },
                 { dataset: { hfGarmentView: "back" }, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }];
  const sb = {
    console,
    $: (s) => els[s] || null,
    $$: (s) => (s.includes("data-hf-garment-view") ? flips : []),
    hfState: { frozen: true, printDataUrl: "data:print", colorway: "Black", side: "front", garmentView206: "front", backText: "name", placement: { cx: 50, cy: 42, size: 78 }, avatarPreview206: false, avatarDataUrl206: "", avatarApplied206: false },
    HF_PLACEMENT_DEFAULT: { cx: 50, cy: 42, size: 78 },
    hfPrintTone: () => "#f6f1e4",
  };
  sb.window = sb;
  vm.runInContext(block, vm.createContext(sb));
  const S = sb.hfState, G = els["#hfGarment206"], GI = els["#hfGarmentImg206"], GA = els["#hfGarmentPrintArea206"], GP = els["#hfGarmentPrint206"], GB = els["#hfGarmentBackText206"];

  // →262 REMOVED-BY-SPEC (Emil 2026-11-28: studio images = fixed mockup
  // samples): the configurator half of this walk asserted the layered
  // garment painting (photo blanks, print placement, avatar preview on
  // the stage). The configurator now paints the two fixed Kameron
  // samples; the layered painter itself is unchanged and still asserted
  // directly in test-r211 (and end-to-end via Review in test-r262).
  sb.hfGarmentSync206();
  assert(G.hidden === false, "C: a frozen frame shows the garment preview");
  assert(GI.src === "/hf-sample-front262.jpg", "C: front view wears the Black front photo blank — →211: photoreal blanks replace the illustrations — →218: Black is Emil's washed-black hoodie (218 blank) — →262 REMOVED-BY-SPEC: the configurator stage wears the fixed front sample from Emil's mockup");
  assert(GA.hidden === true && GP.hidden === true, "C: the composed print rides the front (the side it sits on) — →262 REMOVED-BY-SPEC: no layered print on the configurator stage; it stands down (the print still composes for Review)");
  assert(GP.style.width === undefined && GP.style.left === undefined && GP.style.top === undefined, "C: the print sits at its true placement (size / cx / cy) — →262 REMOVED-BY-SPEC: the configurator applies no placement geometry (the painter keeps it for Review)");
  assert(!GA.classList.set.has("hf-garment-area-wide206"), "C: →215: a 16:9 frame draws NO dashed guide on the garment (the Part D outline + note are retired)");
  assert(GB.hidden === true, "C: no back words on the front view");

  S.garmentView206 = "back";
  sb.hfGarmentSync206();
  assert(GI.src === "/hf-sample-hoodie-brush279-blue.jpg?v=284", "C: the flip shows the garment's back — →211: the photo blank — →218: the washed-black 218 blank — →262 REMOVED-BY-SPEC: the back view is the fixed big Kameron sample — →264 REMOVED-BY-SPEC (Emil 2026-11-29: the stage follows the style pick): the back view is the current style's supplied hoodie — this harness picks none, so the default Brush hoodie — →279 REMOVED-BY-SPEC (Emil 2026-11-30: the stage follows the lettering color): the sample is the current (style, color) — this harness picks neither, so the default Brush hoodie in flat Blue");
  assert(GB.hidden === true && GB.textContent === "", "C: →218: the embroidered name band is RETIRED — the name lives inside the artwork now, so the back carries no separate words element in any mode");
  assert(GA.hidden === true, "C: a front-side print stays off the back view");

  S.backText = "custom";
  sb.hfGarmentSync206();
  assert(GB.hidden === true && GB.textContent === "" && GI.src === "/hf-sample-hoodie-brush279-blue.jpg?v=284", "C: →218: 'Your own words' are the design's top line (inside the artwork) — no garment words element — →262: back-text edits never move the fixed sample — →264: back-text edits still never move the sample — the stage holds the current style's hoodie (default Brush here) — →279 REMOVED-BY-SPEC (Emil 2026-11-30: the stage follows the lettering color): the sample is the current (style, color) — this harness picks neither, so the default Brush hoodie in flat Blue");
  S.backText = "none";
  sb.hfGarmentSync206();
  assert(GB.hidden === true && GI.src === "/hf-sample-hoodie-brush279-blue.jpg?v=284", "C: 'No name' leaves a clean back — →262: still the fixed sample — →264: still the current style's sample (default Brush here) — →279 REMOVED-BY-SPEC (Emil 2026-11-30: the stage follows the lettering color): the sample is the current (style, color) — this harness picks neither, so the default Brush hoodie in flat Blue");

  S.backText = "name"; S.side = "back";
  sb.hfGarmentSync206();
  assert(GA.hidden === true && GI.src === "/hf-sample-hoodie-brush279-blue.jpg?v=284", "C: a back-side print rides the back view — →262 REMOVED-BY-SPEC: the configurator shows the sample; the side still records for the order — →264: the sample shown is the current style's hoodie (default Brush here) — →279 REMOVED-BY-SPEC (Emil 2026-11-30: the stage follows the lettering color): the sample is the current (style, color) — this harness picks neither, so the default Brush hoodie in flat Blue");
  S.garmentView206 = "front";
  sb.hfGarmentSync206();
  assert(GA.hidden === true && GI.src === "/hf-sample-front262.jpg", "C: ...and leaves the front clean — →262: the front sample");

  S.colorway = "Heather Gray";
  sb.hfGarmentSync206();
  assert(GI.src === "/hf-sample-front262.jpg", "C: the garment follows the Heather Gray colorway — →211: the gray photo blank — →262 REMOVED-BY-SPEC: the fixed sample is the black mockup hoodie; the colorway pick no longer repaints the stage (it still records for the order)");

  els["#hfCanvas"] = { width: 720, height: 1280 }; // portrait art
  sb.hfGarmentSync206();
  assert(!GA.classList.set.has("hf-garment-area-wide206"), "C: →215: a portrait frame likewise carries no guide class — the painter never flags width");

  // Approval gate: an unapproved generation previews on the
  // garment while the print art stays the photo composition.
  S.garmentView206 = "front"; S.side = "front"; S.avatarDataUrl206 = "data:avatar"; S.avatarPreview206 = true;
  sb.hfGarmentSync206();
  assert(GP.hidden === true && GI.src === "/hf-sample-front262.jpg", "C: an unapproved avatar previews on the garment in place of the print — →262 REMOVED-BY-SPEC: no avatar layer on the configurator stage (the avatar lifecycle in the preview card is test-r246's)");
  assert(S.printDataUrl === "data:print", "C: ...while the order's print art is still the photo composition");
  S.avatarPreview206 = false;
  sb.hfGarmentSync206();
  assert(GP.hidden === true && GI.src === "/hf-sample-front262.jpg", "C: standing the preview down restores the photo print on the garment — →262 REMOVED-BY-SPEC: the fixed sample throughout");

  S.frozen = false;
  sb.hfGarmentSync206();
  assert(G.hidden === true, "C: no play and no freeze, no garment preview — →211: the gate is now play-open OR frozen (the studio opens on the garment with the poster composited)");
}

// ---- D. Part C: fine scrubbing ----
{
  assert(!studio.includes('id="hfFineRow206"'), "D: the fine-scrub row rides the studio — →258 REMOVED-BY-SPEC from the markup (the stepper function stays in app.js, driven here as machinery)");
  const fineBlock = appJs.slice(appJs.indexOf("function hfFineStep206"), appJs.indexOf("/* Round 229: Part E")); // →229: slice end was "/* Part E:" — the Part E comment retired with the minis; the R229 retirement note is the anchor now
  assert(fineBlock.includes("hfJumpToFrame(target, null)"), "D: fine steps ride the tap path — the print capture uses the nudged time");
  const jumps = [];
  const sb = {
    console,
    $: (s) => (s === "#hfVideo" ? { currentTime: 2, duration: 12 } : null),
    hfState: { mediaType: "video", frameTime205: 4 },
    hfJumpToFrame: (t) => { jumps.push(t); sb.hfState.frameTime205 = t; },
  };
  sb.window = sb;
  vm.runInContext(fineBlock, vm.createContext(sb));
  sb.hfFineStep206(0.1);
  assert(jumps.length === 1 && Math.abs(jumps[0] - 4.1) < 1e-9, "D: +0.1s nudges the picked frame to 4.1");
  sb.hfFineStep206(0.1);
  assert(Math.abs(jumps[1] - 4.2) < 1e-9, "D: repeated taps accumulate from the picked frame (4.2), not the landed position");
  sb.hfFineStep206(-0.1);
  assert(Math.abs(jumps[2] - 4.1) < 1e-9, "D: −0.1s steps back to 4.1");
  sb.hfState.frameTime205 = 0;
  sb.hfFineStep206(-0.1);
  assert(jumps[3] === 0, "D: the nudge clamps at the start of the clip");
  sb.hfState.mediaType = "image";
  const before = jumps.length;
  sb.hfFineStep206(0.1);
  assert(jumps.length === before, "D: fine scrubbing stands down for photo plays");
  const fmtBlock = appJs.slice(appJs.indexOf("function hfFineFmt206"), appJs.indexOf("\n}", appJs.indexOf("function hfFineFmt206")) + 2);
  const sb2 = { console }; sb2.window = sb2;
  vm.runInContext(fmtBlock, vm.createContext(sb2));
  assert(sb2.hfFineFmt206(4.3) === "0:04.3" && sb2.hfFineFmt206(62.5) === "1:02.5", "D: the fine readout names tenths (0:04.3 / 1:02.5)");
  const wire = appJs.slice(appJs.indexOf("(function wireHf206()"), appJs.indexOf("/* Round 200"));
  assert(wire.includes("hfFineStep206(-0.1)") && wire.includes("hfFineStep206(0.1)"), "D: the steppers are wired to the fine step");
}

// ---- E. Part E: style minis ----
// →229 (2026-11-27, Emil): the minis are RETIRED with the Print
// style picker — no preset buttons, no mini canvases, no renderer.
{
  for (const p of ["classic", "signature", "hypeframe"])
    assert(!studio.includes(`data-hf-preset-mini="${p}"`), "E: →229: the " + p + " style button + its mini are gone");
  assert(!appJs.includes("function hfRenderPresetMinis206") && !appJs.includes("function hfMiniPoster206"), "E: →229: the mini renderer + its poster loader are removed from app.js");
  const syncBody = appJs.slice(appJs.indexOf("function hfSyncFrozenThumb"), appJs.indexOf("function hfOpenLightbox128"));
  assert(syncBody.includes("hfGarmentSync206()") && !syncBody.includes("hfRenderPresetMinis206"), "E: →229: the compose choke point re-syncs the garment preview only — no minis ride it");
  assert(!css.includes(".hf-preset-mini206{"), "E: →229: mini styling is gone from the stylesheet");
}

// ---- F. Part B statics ----
{
  // →215: the slice end moves — the buy card's #hfColors now
  // precedes the avatar panel on the one-page studio, so the
  // panel slice runs to the Print placement row instead.
  // →246: the avatar panel is DELETED (Emil: customers must
  // not know how the image is generated) — the consent line
  // and every maker control went with it. The avatar
  // lifecycle lives in the preview card now (test-r246 §D).
  assert(!studio.includes('id="hfAvatarPanel206"') && !studio.includes("Avatar previews are made by OpenAI's image AI"), "F: the consent line sits in the avatar panel, verbatim — →218: it now names the design's text slots too (first name + label ride along with the frame) — →246: the panel AND its OpenAI consent line are deleted; no customer-facing studio copy names OpenAI or describes generation");
  for (const id of ["hfAvatarMake206", "hfAvatarStatus206", "hfAvatarResult206", "hfAvatarImg206", "hfAvatarUse206", "hfAvatarPhoto206", "hfAvatarConsent206"])
    assert(!studio.includes(`id="${id}"`), "F: →246: the deleted avatar panel's #" + id + " is gone from the studio");
  const makeBlock = appJs.slice(appJs.indexOf("async function hfMakeAvatar206"), appJs.indexOf("function hfApplyAvatar206"));
  assert(makeBlock.includes('fetch("/api/hype-frame/avatar"') && makeBlock.includes("nameMode: design218.nameMode") && makeBlock.includes("label: design218.label") && makeBlock.includes("tone: design218.tone") && makeBlock.includes("style: design218.style"), "F: →218: the maker posts the frame plus the design's data slots (nameMode / name / number / customText / label / tone) — the recipe that assembles them stays server-side — →257: ONE more fixed slot rides along (style — one of the four studio styles, validated server-side like tone; still no free text, still no recipe access)");
  assert(!makeBlock.includes("prompt"), "F: no client field can reach the style prompt (the word never appears in the maker)");
  assert(makeBlock.includes("AbortController") && makeBlock.includes("120000"), "F: the generation carries a timeout — the UI never hangs forever");
  assert(!makeBlock.includes("hfApplyAvatar206(") && makeBlock.includes("avatarPreview206 = true"), "F: approval gate — a finished generation only PREVIEWS (avatarPreview206); it never auto-applies to the print");
  assert(appJs.includes("avatarGenerated: hfState.avatarApplied206 === true"), "F: the order payload marks a chosen studio avatar");
  assert(serverJs.includes("function hfAvatarPrompt218") && serverJs.includes("stylized illustrated avatar"), "F: →218: the format prompt is built server-side from fixed slots (hfAvatarPrompt218) — client text is data in slots, never a raw prompt");
  assert(serverJs.includes('process.env.OPENAI_API_KEY') && serverJs.includes('process.env.HH_NO_AVATAR !== "1"'), "F: the server gates on OPENAI_API_KEY + the HH_NO_AVATAR kill switch");
  assert(serverJs.includes('"/api/hype-frame/avatar-status"') && serverJs.includes('"/api/hype-frame/avatar"'), "F: both avatar routes exist");
  assert(serverJs.includes("avatarRateLimited") && serverJs.includes("AVATAR_RATE_LIMIT = 6"), "F: the paid endpoint carries its per-IP rate limit");
  assert(serverJs.includes("ADD COLUMN avatar_generated") && serverJs.includes("avatar_generated: body.avatarGenerated === true"), "F: the order stores the avatar_generated mark (guarded column)");
}

// ---- G. Part B server: no key ----
{
  const s = await boot(3526);
  try {
    let r = await s.j("/api/hype-frame/avatar-status");
    assert(r.status === 200 && r.body.configured === false, "G: no key — the status probe answers configured:false");
    r = await s.j("/api/hype-frame/avatar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: PNG }) });
    assert(r.status === 503 && r.body.configured === false, "G: no key — generation answers 503 {configured:false} and never reaches upstream");
  } finally { s.stop(); }
}

// ---- H + J share a stub upstream ----
const stubCalls = [];
const stub = http.createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    stubCalls.push({ headers: req.headers, body: Buffer.concat(chunks).toString("utf8") });
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ data: [{ b64_json: PNG.split(",")[1] }] }));
  });
});
await new Promise((r) => stub.listen(0, "127.0.0.1", r));
const stubBase = `http://127.0.0.1:${stub.address().port}`;

// ---- H. Part B server: fake key + stub upstream ----
{
  const s = await boot(3626, { OPENAI_API_KEY: "test-key-206", HF_AVATAR_BASE_URL: stubBase });
  try {
    let r = await s.j("/api/hype-frame/avatar-status");
    assert(r.body.configured === true, "H: with a key configured the status probe answers true");
    const before = stubCalls.length;
    r = await s.j("/api/hype-frame/avatar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: PNG, prompt: "CLIENT INJECTION", note: "ignore the recipe" }) });
    assert(r.status === 200 && r.body.ok === true && r.body.image === PNG, "H: a generation round-trips the upstream PNG as a data URL");
    assert(stubCalls.length === before + 1, "H: exactly one upstream call was made");
    const call = stubCalls[stubCalls.length - 1];
    assert(call.headers.authorization === "Bearer test-key-206", "H: the server authenticates with the env key (never a client value)");
    assert(call.body.includes('name="model"') && call.body.includes("gpt-image-1"), "H: the upstream call names the gpt-image-1 family");
    assert(call.body.includes("stylized illustrated avatar"), "H: the upstream call carries the LOCKED style prompt");
    assert(!call.body.includes("CLIENT INJECTION"), "H: a client-sent prompt field NEVER reaches upstream");
    r = await s.j("/api/hype-frame/avatar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: "not-a-data-url" }) });
    assert(r.status === 400, "H: a malformed frame is a 400, not an upstream call");
    assert(stubCalls.length === before + 1, "H: the malformed frame never reached upstream");
  } finally { s.stop(); }
}

// ---- I. Part B kill switch ----
{
  const s = await boot(3726, { OPENAI_API_KEY: "test-key-206", HF_AVATAR_BASE_URL: stubBase, HH_NO_AVATAR: "1" });
  try {
    let r = await s.j("/api/hype-frame/avatar-status");
    assert(r.body.configured === false, "I: HH_NO_AVATAR=1 stands the maker down even with a key set");
    r = await s.j("/api/hype-frame/avatar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: PNG }) });
    assert(r.status === 503 && r.body.configured === false, "I: the kill switch answers 503 {configured:false}");
  } finally { s.stop(); }
}

// ---- J. Part B rate limit ----
{
  const s = await boot(3826, { OPENAI_API_KEY: "test-key-206", HF_AVATAR_BASE_URL: stubBase });
  try {
    let last = null;
    for (let i = 0; i < 6; i++) last = await s.j("/api/hype-frame/avatar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: PNG }) });
    assert(last.status === 200, "J: six generations inside the hour pass");
    const seventh = await s.j("/api/hype-frame/avatar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: PNG }) });
    assert(seventh.status === 429, "J: the seventh generation in the window is a 429");
  } finally { s.stop(); }
}
stub.close();

// ---- K. Order marking ----
{
  const capture = path.join(os.tmpdir(), `hh-r206-mail-${Date.now()}.jsonl`);
  const s = await boot(3926, { SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "test-pass", HH_MAIL_CAPTURE: capture });
  try {
    const claim = await s.j("/api/owner/claim", { method: "POST" });
    const tok = claim.body.token;
    assert(tok, "K: owner claim returns a token");
    const mk = await s.j("/api/highlights", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Avatar Order Play", sport: "baseball", playerName: "Nick", jersey: "13", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true" }) });
    const playId = mk.body.id;
    const appr = await s.j(`/api/highlights/${playId}/status`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": tok }, body: JSON.stringify({ status: "approved" }) });
    assert(appr.body.status === "approved", "K: the play is approved for the order tests");
    const payload = (extra = {}) => ({ highlightId: playId, customName: "Nick", jersey: "13", branding: true, apparel: "hoodie", colorway: "Black", size: "YM", guardianName: "Pat Parent", guardianEmail: "avatarparent@example.com", image: PNG, ...extra });
    let r = await s.j("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload({ imageStyle: "avatar", avatarGenerated: true })) });
    assert(r.status === 201, "K: a studio-avatar order is created");
    const genId = r.body.id;
    r = await s.j("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload({ imageStyle: "avatar" })) });
    const fulfillId = r.body.id;
    r = await s.j("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload({ imageStyle: "photo", avatarGenerated: true })) });
    const photoId = r.body.id;
    r = await s.j("/api/owner/hype-frames", { headers: { "x-owner-token": tok } });
    const byId = (id) => r.body.requests.find((q) => q.id === id);
    assert(byId(genId).avatar_generated === 1 && byId(genId).image_style === "avatar", "K: the generated-avatar mark round-trips to the owner API");
    assert(!byId(fulfillId).avatar_generated, "K: avatar style alone (fulfillment illustration) carries no generated mark");
    assert(!byId(photoId).avatar_generated, "K: a photo order's avatarGenerated claim is ignored");
    let mail = "";
    for (let i = 0; i < 20 && !mail.includes("Design approval"); i++) { await wait(150); try { mail = fs.readFileSync(capture, "utf8"); } catch { /* not yet */ } }
    // Round 258 (Studio v3): EVERY new order is a configurator
    // order now — the owner email leads with the design-approval
    // flow, and the R206 avatar lines ("generated in the studio"
    // / "illustrate the frame") are REMOVED-BY-SPEC for new
    // orders: no design is generated in the studio any more.
    // The avatar MARKINGS above still round-trip on the record.
    assert(mail.includes("Studio v3 configurator") && mail.includes("Design approval (Studio v3): awaiting_design"), "K: →258: the owner email names the v3 design-approval flow for a new order");
    assert(!mail.includes("AI avatar — generated in the studio"), "K: →258 REMOVED-BY-SPEC: the studio-generated-avatar email line is gone (nothing is generated in the studio)");
  } finally { s.stop(); }
}

// ---- L. Served ----
{
  const s = await boot(4026);
  try {
    const served = await (await fetch(s.base + "/")).text();
    assert(served.includes('src="app.js?v=323"') && served.includes('href="styles.css?v=323"'), "L: the served homepage carries the Round 206 pins — →208: app.js now v208 (Round 207); styles now v205 (Round 207) — →209: app.js now v209 (Round 208); styles keeps v205 (unchanged this round) — →210: app.js now v210 (Round 209); styles now v206 (Round 209) — →211: app.js now v211 (Round 210); styles now v207 (Round 210) — →212: app.js now v212 (Round 211); styles now v208 (Round 211) — →213: app.js now v213 (Round 214); styles now v209 (Round 214) — →214: app.js now v214 (Round 215) — →217: app.js now v215 (Round 217); styles keeps v210 (unchanged this round); styles now v210 (Round 215) — →218: app.js now v216 (Round 218); styles keeps v210 (unchanged this round) — →219: app.js now v217 (Round 219); styles now v211 (Round 219) — →220: app.js now v218 (Round 220); styles now v212 (Round 220) — →221: app.js now v219 (Round 221); styles now v213 (Round 221) — →222: app.js now v220 (Round 222); styles now v214 (Round 222) — →224: app.js now v221 (Round 224); styles keeps v214 (unchanged this round) — →223: app.js now v222 (Round 223); styles now v215 (Round 223) — →226: app.js now v223 (Round 226); styles now v216 (Round 226) — →227: app.js now v224 (Round 227); styles now v217 (Round 227) — →229: app.js now v225 (Round 229); styles now v218 (Round 229) — →230: app.js now v226 (Round 230); styles now v219 (Round 230) — →231: app.js now v227 (Round 231); styles keeps v219 (unchanged this round) — →232: app.js now v228 (Round 232); styles now v220 (Round 232) — →233: app.js now v229 (Round 233); styles now v221 (Round 233) — →234: app.js now v230 (Round 234); styles keeps v221 (unchanged this round) — →235: app.js now v231 (Round 235); styles now v222 (Round 235) — →236: app.js now v232 (Round 236); styles now v223 (Round 236) — →237: app.js now v233 (Round 237); styles now v224 (Round 237) — →238: app.js now v234 (Round 238); styles now v225 (Round 238) — →239: app.js now v235 (Round 239); styles keeps v225 (unchanged this round) — →240: app.js now v236 (Round 240); styles now v226 (Round 240) — →242: app.js now v237 (Round 242); styles now v227 (Round 242) — →243: app.js now v238 (Round 243); styles keeps v227 (unchanged this round) — →244: app.js now v239 (Round 244); styles now v228 (Round 244) — →245: app.js now v240 (Round 245); styles keeps v228 (unchanged this round) — →246: app.js now v241 (Round 246); styles now v230 (Round 246) — →247: styles now v230 (Round 247) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
    assert(served.includes('id="hfGarment206"') && !served.includes('id="hfAvatarCard244"') && !served.includes('id="hfAvatarPanel206"') && !served.includes("Avatar previews are made by OpenAI's image AI"), "L: the served studio carries the garment preview — →258 REMOVED-BY-SPEC: the avatar card is gone from the customer studio too (was →246: the avatar's home is the preview card)");
    const jpgRes = await fetch(s.base + "/swag/hf-blank-front-black218.jpg");
    const jpgBuf = Buffer.from(await jpgRes.arrayBuffer());
    assert(jpgRes.status === 200 && jpgBuf[0] === 0xff && jpgBuf[1] === 0xd8, "L: →211: the photoreal garment blank serves as a JPEG — →218: the washed-black 218 blank");
    const servedApp = await (await fetch(s.base + "/app.js")).text();
    assert(servedApp.includes("hfGarmentSync206") && servedApp.includes("hfMakeAvatar206"), "L: the served app.js carries the round");
  } finally { s.stop(); }
}

// ---- M. Scope update: the flip is preview-only (payload-identical) ----
{
  assert(appJs.includes('garmentView206: "back"'), "M: the garment preview's default view is the BACK (Emil's mockup starting look)");
  const garmentBlock = appJs.slice(appJs.indexOf("const HF_GARMENT_ART206"), appJs.indexOf("function hfFineStep206"));
  const wireAll = appJs.slice(appJs.indexOf("(function wireHf206()"), appJs.indexOf("/* Round 200"));
  const wireBlock = wireAll.slice(0, wireAll.lastIndexOf("})();") + 5);
  const mkEl = () => ({
    hidden: false, textContent: "", value: "", style: {}, attrs: {}, listeners: {},
    classList: { set: new Set(), toggle(c, on) { if (on) this.set.add(c); else this.set.delete(c); } },
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return k === "src" ? (this._src ?? null) : (this.attrs[k] ?? null); },
    set src(v) { this._src = v; }, get src() { return this._src; },
    addEventListener(ev, fn) { this.listeners[ev] = fn; },
    scrollIntoView() {},
  });
  const els = {
    "#hfGarment206": mkEl(), "#hfGarmentImg206": mkEl(), "#hfGarmentPrintArea206": mkEl(),
    "#hfGarmentPrint206": mkEl(), "#hfGarmentBackText206": mkEl(), "#hfGarmentWide206": mkEl(),
    "#hfCanvas": { width: 1280, height: 720 },
    "#hfName": { value: "Nick" }, "#hfJersey": { value: "13" }, "#hfBackCustom197": { value: "" },
    "#hfGuardianName": { value: "Pat Parent" }, "#hfGuardianEmail": { value: "flipparent@example.com" },
    "#hfReview206": mkEl(), "#hfReviewImg206": mkEl(), "#hfReviewPrintArea206": mkEl(), "#hfReviewPrint206": mkEl(),
    "#hfReviewSize206": mkEl(), "#hfReviewPlacement206": mkEl(), "#hfReviewArt206": mkEl(), "#hfReviewBack206": mkEl(), "#hfReviewMsg206": mkEl(),
  };
  const generic = {};
  const flips = ["front", "back"].map((v) => ({ dataset: { hfGarmentView: v }, attrs: {}, listeners: {}, setAttribute(k, val) { this.attrs[k] = val; }, addEventListener(ev, fn) { this.listeners[ev] = fn; } }));
  const sb = {
    console,
    $: (s) => els[s] || (generic[s] ??= mkEl()),
    $$: (s) => (s.includes("data-hf-garment-view") ? flips : []),
    hfState: { play: { id: 0 }, frozen: true, printDataUrl: "data:print", colorway: "Black", size: "YM", side: "front", preset: "hypeframe", apparel: "hoodie", imageStyle: "photo", backText: "name", garmentView206: "back", placement: { cx: 50, cy: 42, size: 78 }, avatarApplied206: false, avatarPreview206: false, avatarDataUrl206: "" },
    HF_PLACEMENT_DEFAULT: { cx: 50, cy: 42, size: 78 },
    HF_PRESET_LABELS205: { hypeframe: "Hype Frame" }, // →229: the fixture mirrors the shipped map — only hypeframe survives
    hfPrintTone: () => "#f6f1e4",
    api: async () => { throw new Error("api must not be called by the flip"); },
    esc: (t) => String(t),
  };
  sb.window = sb;
  const ctx = vm.createContext(sb);
  vm.runInContext(garmentBlock, ctx);
  // hfReviewSync206 rides along for N below; run the review fns too.
  vm.runInContext(appJs.slice(appJs.indexOf("function hfReviewSync206"), appJs.indexOf("async function hfSubmitOrder206")), ctx);
  vm.runInContext(wireBlock, ctx);
  const S = sb.hfState;
  // The payload exactly as hfSubmitOrder206 builds it from live state.
  const buildPayload = () => JSON.stringify({
    highlightId: S.play.id,
    customName: els["#hfName"].value.trim(),
    jersey: els["#hfJersey"].value.trim(),
    backText: S.backText,
    backTextCustom: els["#hfBackCustom197"].value.trim(),
    branding: S.preset === "hypeframe",
    apparel: S.apparel,
    side: S.side,
    imageStyle: S.imageStyle,
    avatarGenerated: S.avatarApplied206 === true,
    colorway: S.colorway,
    size: S.size,
    placement: S.placement,
    guardianName: els["#hfGuardianName"].value.trim(),
    guardianEmail: els["#hfGuardianEmail"].value.trim(),
    image: S.printDataUrl,
  });
  const placementBefore = JSON.stringify(S.placement);
  sb.hfGarmentSync206();
  const payloadBefore = buildPayload();
  flips[0].listeners.click(); // preview → front
  assert(S.garmentView206 === "front", "M: the flip actually flips the preview (front)");
  flips[1].listeners.click(); // preview → back
  flips[0].listeners.click(); // preview → front again
  assert(S.garmentView206 === "front" && flips[0].attrs["aria-pressed"] === "true", "M: repeated flips keep tracking the preview view");
  assert(S.side === "front" && JSON.stringify(S.placement) === placementBefore, "M: the flips never touched the order's side or placement");
  const payloadAfter = buildPayload();
  assert(payloadAfter === payloadBefore, "M: the order payload built after flips is BYTE-IDENTICAL to the one built before");

  // Server half: both payloads store identically.
  const s = await boot(4126);
  try {
    const claim = await s.j("/api/owner/claim", { method: "POST" });
    const tok = claim.body.token;
    const mk = await s.j("/api/highlights", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Flip Proof Play", sport: "baseball", playerName: "Nick", jersey: "13", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true" }) });
    S.play.id = mk.body.id;
    await s.j(`/api/highlights/${S.play.id}/status`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": tok }, body: JSON.stringify({ status: "approved" }) });
    S.printDataUrl = PNG; // the server only accepts real image data URLs
    const pA = buildPayload();
    flips[1].listeners.click(); flips[0].listeners.click();
    const pB = buildPayload();
    assert(pA === pB, "M: payload identity holds around the server posts too");
    const rA = await s.j("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: pA });
    const rB = await s.j("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: pB });
    assert(rA.status === 201 && rB.status === 201, "M: both orders are created");
    const list = await s.j("/api/owner/hype-frames", { headers: { "x-owner-token": tok } });
    const oA = list.body.requests.find((q) => q.id === rA.body.id), oB = list.body.requests.find((q) => q.id === rB.body.id);
    const pick = (o) => JSON.stringify({ side: o.side, placement: o.placement, colorway: o.colorway, size: o.size, image_style: o.image_style });
    assert(pick(oA) === pick(oB) && oA.side === "front", "M: the stored orders are identical in side / placement / colorway / size / style");
  } finally { s.stop(); }

  // ---- N. Scope update: the review stage reflects + sends the same payload ----
  const submitBlock = appJs.slice(appJs.indexOf("async function hfSubmitOrder206"), appJs.indexOf("(function wireHf206()"));
  assert(submitBlock.includes('api("/api/hype-frame/orders"'), "N: the review's send posts to the same orders endpoint");
  for (const f of ["highlightId", "customName", "jersey", "backText", "backTextCustom", "branding", "apparel", "side", "imageStyle", "avatarGenerated", "colorway", "size", "placement", "guardianName", "guardianEmail", "image: hfState.printDataUrl"]) {
    assert(submitBlock.includes(f), "N: the send payload still carries " + f);
  }
  const formListener = appJs.slice(appJs.indexOf('"#hfOrderForm").addEventListener("submit"'), appJs.indexOf('"#hfOrderForm").addEventListener("submit"') + 800);
  assert(formListener.includes("hfSubmitOrder206()") && !formListener.includes("hfOpenReview206"), "N: →211: the form lives ON the Review step — its submit IS the send (hfSubmitOrder206 validates first); the retired review stage is never opened — →215: the form lives on the Review SCREEN, same send");
  assert(studio.includes(">Send order request</button>") && studio.includes("No payment today. A parent or guardian confirms first."), "N: →211: the form's submit is 'Send hoodie request' (the Round 205 label, kept) + its 'No payment today' sub-line — the Round 206 'Review hoodie request' CTA is retired with the stage — →222: the submit is 'Send order request' with the verbatim line 'No payment today. A parent or guardian confirms first.'");
  // Drive the review sync with a fully-specified order state.
  Object.assign(S, { side: "back", colorway: "Heather Gray", size: "YL", placement: { cx: 50, cy: 46, size: 80 }, preset: "classic", imageStyle: "avatar", avatarApplied206: true });
  sb.hfReviewSync206();
  assert(els["#hfReviewImg206"].src === "/swag/hf-blank-back-gray211.jpg", "N: the review shows the garment AS ORDERED (Heather Gray, back — the print's side, not the preview flip) — →211: the gray back photo blank");
  assert(els["#hfReviewPrint206"].src === S.printDataUrl, "N: the review garment carries the composed print");
  assert(els["#hfReviewSize206"].textContent === "Youth L", "N: the review names the size (Round 256: the colorway moved to its own Hoodie row)");
  assert(els["#hfReviewPlacement206"].textContent === "Back print", "N: the review names the placement — →250: the value is the choice alone ('Back print'); the technical string (centered % / % · % size · style) is display-retired (Emil), the placement data itself untouched");
  assert(els["#hfReviewArt206"].textContent.includes("Custom design in the"), "N: the review names the artwork — →258 (Studio v3): the Design row names the v3 deal (a custom design in the picked style, made from this highlight after the order, emailed for approval) — the R206/246 in-studio avatar wording is REMOVED-BY-SPEC");
  assert(els["#hfReviewBack206"].textContent.includes("Nick"), "N: the review names the back text — →218: as words IN the design ('In the design: …'), not an embroidered band");
  Object.assign(S, { side: "front", colorway: "Black", imageStyle: "photo", avatarApplied206: false });
  sb.hfReviewSync206();
  assert(els["#hfReviewImg206"].src === "/swag/hf-blank-front-black218.jpg" && els["#hfReviewPlacement206"].textContent === "Front print" && els["#hfReviewArt206"].textContent.includes("Custom design in the"), "N: the review follows a change back to a front order — →211: the black front photo blank — →218: the washed-black 218 blank — →250: the placement value is exactly 'Front print' — →258: the art line is the v3 Design row (was →235 'Frame — your frozen frame' — REMOVED-BY-SPEC, there is no frozen frame in the configurator)");
}

console.log("\nALL R206 CHECKS PASSED");

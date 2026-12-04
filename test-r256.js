// Round 256 (2026-11-28) — Studio v2 Phase 1: the 5-step shell
// + the layered preview (Emil's spec 15:06, decisions 15:11,
// final mockup 15:19).
//   The studio's configuration UI is rebuilt as five steps
//   around ONE live preview: 1 Choose your style (Ombré /
//   Brush / Vintage / Varsity — Brush wired end-to-end, the
//   others ride its artwork behind hfArtworkForStyle256, the
//   Phase 2 seam), 2 Make it yours (the Round 197 modes + the
//   new Number only mode; the caption is a separate editable
//   field with a hide option), 3 Lettering color (seven free
//   choices — the boys-blue / girls-pink rule is retired on
//   the composed path), 4 Hoodie color (Black / Heather Gray
//   only), 5 Size (the locked nine, required). The preview is
//   LAYERED: the artwork composes as its own layer and the
//   name / caption / crown / HYPE FRAME / HIGHLIGHTHYPE ride
//   as separate text layers over it — in the garment preview
//   (art image + live SVG overlay) and in the composed print
//   file alike — so lettering and name edits never touch the
//   artwork. Review gains front + back proofs, an Edit link
//   per selection, quantity + actual price, and the REQUIRED
//   spelling confirmation before the (unchanged) request-flow
//   submit. Preservation is pinned throughout: fence
//   auto-clean, the Avatar builder, Pick from video above
//   Upload a photo, frame picking, sample exclusions, the
//   board landing, and no copy anywhere describing how the
//   artwork is made.
// Layers: A. statics. B. VM drive of the layered composition
//   (art invariance under text edits is asserted on the art
//   layer's own data URL). C. Server API (the number mode,
//   quantity / style / lettering on the order record).
//   D. REAL-TAP Chromium on the production-shaped fixture
//   (play 71 from the 2026-11-28 nightly backup).
// Pins: app.js v250 / styles v239. server.js CHANGED (the
// number mode + the order's quantity / design_style /
// lettering_color columns).
// Run: node test-r256.js — exits non-zero on failure.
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
const serverJs = read("server.js");
const BACKUP = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-11-28");
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

/* ================= A. statics ================= */
assert(home.includes('src="app.js?v=311"') && home.includes('href="styles.css?v=311"'), "A: asset pins — app.js v252 / styles v241 (Round 258; the per-round pin bump) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
const studio = home.slice(home.indexOf('id="hfProduct215"'), home.indexOf('id="hfReview215"'));
{
  const steps = [...studio.matchAll(/data-hf-step256="([a-z]+)"/g)].map((m) => m[1]);
  assert(JSON.stringify(steps) === JSON.stringify(["style", "letter", "pers", "hoodie", "size"]), `A: the step sections run style → letter → pers → hoodie → size (${steps.join(",")}) — →260 REMOVED-BY-SPEC: the placement step is gone (the mockup has none; the front is the crest view) — →280 REMOVED-BY-SPEC: color stands at step 2, make-it-yours at 3 (Emil's order)`);
  assert(!studio.includes('id="hfRowPhoto215"') && !studio.includes('id="hfPhotoPanel215"'), "A: Round 258 REMOVED-BY-SPEC (Emil 2026-11-28 19:15/19:17) — the Your moment working step is gone from the configurator; Step 1 (style) opens the steps column");
  for (const n of ["1", "2", "3", "4", "5"]) assert(studio.includes(`<span class="hf-step-num256">${n}</span>`), `A: step number ${n} ships`);
  for (const s of ["Choose your style", "Make it yours", "Lettering color", "Hoodie color", "Choose your size"]) assert(studio.includes(s), `A: the step name ships — ${s}`);
  for (const v of ["ombre", "brush", "vintage", "varsity"]) assert(studio.includes(`data-hf-style256="${v}"`), `A: the style card ships — ${v}`);
  for (const v of ["Ombré", "Brush", "Vintage", "Varsity"]) assert(studio.includes(`<span class="hf-style-label256">${v}</span>`), `A: the style label ships — ${v}`);
  assert(studio.includes('id="hfStyleCards256"') && studio.includes('id="hfLetters256"'), "A: the style cards host + the lettering swatches host ship");
  for (const v of ["name_number", "name", "number", "none", "custom"]) assert(studio.includes(`data-hf-back-text="${v}"`), `A: the personalization mode ships — ${v}`);
  assert(studio.includes('id="hfCaptionHide256"') && studio.includes("Hide the caption on the design"), "A: the caption hide option ships");
  assert(!studio.includes('id="hfChangePlay256"'), "A: Round 258 REMOVED-BY-SPEC — no Change highlight in the configurator (the order is for the play the family came in from)");
  assert(studio.includes('id="hfLayers256"'), "A: the preview's text-layer overlay ships inside the garment print area");
  assert(studio.includes('id="hfPriceTop222"') && studio.includes("$110 · Made to order") && studio.includes("Review My Hoodie ›") && !studio.includes('id="hfBarPrice256"'), "A: →260 REMOVED-BY-SPEC: the action bar is retired — the pane foot carries the price line + Review My Hoodie › (the mockup's bottom of pane)");
}
{
  const review = home.slice(home.indexOf('id="hfReview215"'), home.indexOf('id="hfThanks250"'));
  for (const id of ["hfReviewStyle256", "hfReviewLetter256", "hfReviewHoodie256", "hfReviewImgB256", "hfReviewPrintB256", "hfLayersReview256", "hfLayersReviewB256", "hfProofCapA256", "hfProofCapB256", "hfQtyVal256", "hfQtyMinus256", "hfQtyPlus256", "hfReviewPrice256", "hfConfirm256", "hfConfirmMsg256"])
    assert(review.includes(`id="${id}"`), `A: Review carries #${id}`);
  for (const v of ["style", "art", "pers", "letter", "hoodie", "size", "placement"]) assert(review.includes(`data-hf-edit256="${v}"`), `A: the Edit link ships — ${v}`);
  assert(review.includes("I've checked the spelling, number, design, and size."), "A: the REQUIRED confirmation reads exactly as specified");
  assert(review.includes("Front") && review.includes("as ordered"), "A: the two proofs are captioned");
}
for (const fn of ["function hfPickStyle256", "function hfPickLetter256", "function hfStepsSync256", "function hfStepToggle256", "function hfEditGo256", "function hfChangePlay256", "function hfSetQty256", "function hfConfirmSync256", "function hfBuildLetters256", "function hfDrawArtLayer256", "function hfDrawTextLayers256", "function hfLayersSvg256", "function hfLayersSync256", "function hfArtworkForStyle256", "function hfLetterHex256", "function hfFitFont256"])
  assert(appJs.includes(fn), `A: app.js ships ${fn}`);
assert(appJs.includes("hfArtworkForStyle256(hfState.style256, fc)"), "A: compose reads its artwork through the Phase 2 seam");
assert(appJs.includes('const HF_STYLES256') && appJs.includes('ombre: { label: "Ombré"') && appJs.includes('varsity: { label: "Varsity"'), "A: the style table ships with all four treatments");
assert(appJs.includes('"number"') && appJs.includes('hfState.backText === "number"'), "A: the number-only mode is wired through the design's top line");
assert(appJs.includes("quantity: hfState.qty256 || 1") && appJs.includes("designStyle: hfState.style256 || \"brush\"") && appJs.includes("letteringColor: hfState.letter256 || \"Blue\""), "A: the order payload carries quantity + designStyle + letteringColor");
assert(appJs.includes("typeof confirm256.checked === \"boolean\""), "A: the confirmation gate reads the real checkbox");
assert(appJs.includes("hfState.avatarBusy206") && appJs.includes("still being made"), "A: Review holds while the preview is unfinished (an avatar still being made)");
// The Phase 2 seam is honest: Phase 1 returns the frame itself.
{
  const seam = appJs.slice(appJs.indexOf("function hfArtworkForStyle256"), appJs.indexOf("function hfNameFont256"));
  assert(seam.includes("return frameCanvas"), "A: the artwork seam returns the frozen frame for the composed path (Round 257: per-style generation rides the avatar path instead — the seam stays the composed path's one artwork source)");
}
// Preservation statics.
assert(!home.includes('id="hfImageStyles"') && !home.includes('id="hfAvatarCard244"'), "A: Round 258 REMOVED-BY-SPEC — the Frame/Avatar pills + the avatar's preview-card lifecycle are gone from the customer studio (the generation pipeline itself stays server-side, backstage)");
assert(!home.includes('id="hfFenceAuto229"') && appJs.includes("function hfAutoFence229"), "A: Round 258 REMOVED-BY-SPEC — the fence auto-clean UI is gone from the customer studio (the fence endpoints/functions stay backstage, unpinned from the studio)");
assert(!studio.includes('id="hfClipRow211"') && !studio.includes('id="hfUploadBtn222"'), "A: Round 258 REMOVED-BY-SPEC — no Pick from video and no Upload a photo in the configurator");
assert(home.includes('id="hfBackBtn246"') && appJs.includes("function hfBack246"), "A: preservation — Back to the board stands");
assert(appJs.includes("play.isSample") || appJs.includes("is_sample"), "A: preservation — the sample-play refusal stands in app.js");
{
  const stepText = studio.slice(studio.indexOf('data-hf-step256="style"'), studio.indexOf('id="hfPriceTop222"')).replace(/<!--[\s\S]*?-->/g, "");
  assert(!/generat|AI |artificial/i.test(stepText.replace(/data-hf-style-thumb256/g, "")), "A: no step copy describes how the artwork is made");
}
// Server statics.
assert(serverJs.includes('ADD COLUMN quantity INTEGER DEFAULT 1') && serverJs.includes('ADD COLUMN design_style') && serverJs.includes('ADD COLUMN lettering_color'), "A: server — the order record gains quantity / design_style / lettering_color");
assert(serverJs.includes('["name", "name_number", "none", "custom", "number"]'), "A: server — the number mode is a valid back-text / name-mode choice");
assert(serverJs.includes('HF_AVATAR_NAME_MODES218 = ["name", "name_number", "none", "custom", "number"]'), "A: server — the avatar design accepts the number mode");
assert(css.includes(".hf-step256{") && css.includes(".hf-stylecard256") && css.includes(".hf-layers256{") && css.includes(".hf-proofs256{") && css.includes(".hf-confirm256{"), "A: the Round 256 styles ship");
assert(css.includes("@media (min-width:1024px)") && css.includes(".hf-v2-prev256{position:sticky"), "A: the desktop shell — two columns, the preview sticky");

/* ================= B. VM drive — the layered composition ================= */
{
  const block = appJs.slice(appJs.indexOf("function hfPrintTone"), appJs.indexOf("\n}", appJs.indexOf("function composeHfPrint")) + 2)
    + "\n" + appJs.slice(appJs.indexOf("const HF_GARMENT_ART206"), appJs.indexOf("function hfFineStep206"))
    + "\n" + appJs.slice(appJs.indexOf("function hfReviewSync206"), appJs.indexOf("async function hfSubmitOrder206"))
    + "\n" + appJs.slice(appJs.indexOf("function hfPickStyle256"), appJs.indexOf("(function wireHf256"));
  const mkCtx = (cv) => {
    const base = { canvas: cv, measureText: (t) => ({ width: String(t).length * 10 }), createLinearGradient: () => ({ addColorStop() {} }) };
    return new Proxy(base, {
      get(t, k) { if (typeof k === "symbol") return undefined; if (k in t) return t[k]; return (...a) => { cv._calls.push({ m: String(k), a }); }; },
      set(t, k, v) { t[k] = v; if (k === "fillStyle" || k === "strokeStyle") cv._calls.push({ m: "set:" + String(k), a: [v] }); return true; },
    });
  };
  const created = [];
  const mkCanvas = () => { const cv = { width: 0, height: 0, _calls: [], _ctx: null, getContext() { if (!this._ctx) this._ctx = mkCtx(this); return this._ctx; }, toDataURL() { return "data:image/png;base64," + Buffer.from(JSON.stringify(this._calls.map((c) => c.m + JSON.stringify(c.a)))).toString("base64"); } }; created.push(cv); return cv; };
  class FakeImage { constructor() { this.naturalWidth = 1000; this.naturalHeight = 1250; } set src(v) { this._src = v; if (this.onload) queueMicrotask(() => this.onload()); } get src() { return this._src; } }
  const mkEl = () => ({
    hidden: false, textContent: "", value: "", innerHTML: "", style: {}, attrs: {}, listeners: {}, disabled: false, checked: false,
    addEventListener(ev, fn) { this.listeners[ev] = fn; },
    classList: { set: new Set(), toggle(c, on) { if (on) this.set.add(c); else this.set.delete(c); }, contains(c) { return this.set.has(c); }, add(c) { this.set.add(c); }, remove(c) { this.set.delete(c); } },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k === "src" ? (this._src ?? null) : (this.attrs[k] ?? null); },
    removeAttribute(k) { if (k === "src") this._src = undefined; delete this.attrs[k]; },
    set src(v) { this._src = v; }, get src() { return this._src; },
    querySelector: () => null, scrollIntoView() {},
  });
  const photoStub = { width: 800, height: 450 };
  const els = {
    "#hfCanvas": photoStub,
    "#hfName": { value: "Nicholas B." }, "#hfJersey": { value: "13" }, "#hfBackCustom197": { value: "" },
    "#hfLabel218": { value: "DOUBLE" },
    "#hfGarment206": mkEl(), "#hfGarmentImg206": mkEl(), "#hfGarmentPrintArea206": mkEl(),
    "#hfGarmentPrint206": mkEl(), "#hfGarmentBackText206": mkEl(), "#hfGarmentShade211": mkEl(), "#hfGarmentCrest211": mkEl(), "#hfLayers256": mkEl(),
    "#hfReviewImg206": mkEl(), "#hfReviewPrintArea206": mkEl(), "#hfReviewPrint206": mkEl(), "#hfReviewShade211": mkEl(), "#hfReviewCrest211": mkEl(), "#hfLayersReview256": mkEl(),
    "#hfReviewImgB256": mkEl(), "#hfReviewPrintAreaB256": mkEl(), "#hfReviewPrintB256": mkEl(), "#hfReviewShadeB256": mkEl(), "#hfReviewCrestB256": mkEl(), "#hfLayersReviewB256": mkEl(),
    "#hfReviewSize206": mkEl(), "#hfReviewPlacement206": mkEl(), "#hfReviewArt206": mkEl(), "#hfReviewBack206": mkEl(),
    "#hfReviewStyle256": mkEl(), "#hfReviewLetter256": mkEl(), "#hfReviewHoodie256": mkEl(), "#hfQtyVal256": mkEl(), "#hfReviewPrice256": mkEl(),
    "#hfProofCapA256": mkEl(), "#hfProofCapB256": mkEl(),
    "#hfStepSumStyle256": mkEl(), "#hfStepSumPers256": mkEl(), "#hfStepSumLetter256": mkEl(), "#hfStepSumHoodie256": mkEl(), "#hfStepSumSize256": mkEl(),
  };
  const generic = {};
  const sb = {
    console,
    $: (s) => els[s] || (generic[s] ??= mkEl()),
    $$: () => [],
    document: { createElement: (t) => (t === "canvas" ? mkCanvas() : mkEl()), addEventListener: () => {}, body: mkEl(), querySelector: () => null },
    Image: FakeImage,
    hfState: { play: { id: 71, title: "Double", division: "boys" }, frozen: true, printDataUrl: "", printAspect: 0, colorway: "Black", side: "back", garmentView206: "back", preset: "hypeframe", backText: "name", imageStyle: "photo", placement: { cx: 50, cy: 42, size: 78 }, avatarDataUrl206: "", avatarApplied206: false, avatarPreview206: false, designAspect218: 0, size: "YM", apparel: "hoodie", mediaType: "video", style256: "brush", letter256: "Blue", captionHide256: false, qty256: 1, artDataUrl256: "", composedPrint256: "", composedArt256: "", nameFit256: 1 },
    HF_PLACEMENT_DEFAULT: { cx: 50, cy: 42, size: 78 },
    HF_PRESET_LABELS205: { hypeframe: "Hype Frame" },
    hfSyncSummary205: () => {},
    esc: (t) => String(t),
  };
  sb.window = sb;
  const ctx = vm.createContext(sb);
  vm.runInContext(block, ctx);
  const S = sb.hfState;
  const textsOf = (cv) => cv._calls.filter((c) => c.m === "fillText").map((c) => String(c.a[0]));
  const fillsOf = (cv) => cv._calls.filter((c) => c.m === "set:fillStyle").map((c) => c.a[0]);

  // B1. The layered compose: art layer (no text) + print (art + text).
  created.length = 0;
  sb.composeHfPrint();
  await wait(30);
  const artCv = created[created.length - 2], fullCv = created[created.length - 1];
  assert(!!S.artDataUrl256 && !!S.printDataUrl && S.artDataUrl256 !== S.printDataUrl, "B1: the compose banks an art layer of its own, distinct from the print");
  assert(textsOf(artCv).length === 0 && artCv._calls.some((c) => c.m === "drawImage" && c.a[0] === photoStub), "B1: the ART layer draws the moment and NO text");
  assert(textsOf(fullCv).includes("NICHOLAS") && textsOf(fullCv).includes("DOUBLE") && textsOf(fullCv).includes("HYPE FRAME"), "B1: the TEXT layers draw the name, the caption and HYPE FRAME over the art");
  assert(fillsOf(fullCv).includes("#0a63f0"), "B1: the default lettering is Blue for a boys play — by choice now, not by rule");
  assert(S.composedPrint256 === S.printDataUrl && S.composedArt256 === S.artDataUrl256, "B1: the compose records its own outputs (the layered-preview rule)");

  // B2. A name edit re-draws text only — the art layer is byte-identical.
  const artBefore = S.artDataUrl256;
  els["#hfName"].value = "Alexander B.";
  sb.composeHfPrint();
  assert(S.artDataUrl256 === artBefore, "B2: a name edit leaves the artwork layer byte-identical (the athlete never regenerates)");
  assert(textsOf(created[created.length - 1]).includes("ALEXANDER"), "B2: the new name lands in the text layers");

  // B3. A lettering pick recolors text only.
  sb.hfPickLetter256("Green");
  assert(S.letter256 === "Green" && S.artDataUrl256 === artBefore, "B3: the lettering pick leaves the artwork layer byte-identical");
  assert(fillsOf(created[created.length - 1]).includes("#12b76a"), "B3: the name recolors to Green in the text layers");
  // →260 REMOVED-BY-SPEC: the Step 3 summary element is gone; the pick is asserted above.

  // B4. A style switch keeps every other selection; only the treatment changes.
  S.size = "YL"; S.colorway = "Heather Gray";
  sb.hfPickStyle256("varsity");
  assert(S.style256 === "varsity" && S.size === "YL" && S.colorway === "Heather Gray" && S.backText === "name" && els["#hfName"].value === "Alexander B.", "B4: switching style keeps name / mode / hoodie color / size");
  assert(S.artDataUrl256 !== artBefore && created[created.length - 2]._calls.some((c) => c.m === "strokeRect"), "B4: the Varsity treatment re-frames the art layer (clean double frame) — the artwork SOURCE is the same frame, the treatment is the style's");
  // →260 REMOVED-BY-SPEC: the Step 1 summary element is gone; the pick is asserted above.

  // B5. The garment stage wears the split: art image + SVG text overlay.
  // →262 REMOVED-BY-SPEC (Emil 2026-11-28: studio images = fixed mockup
  // samples): the configurator stage wears the fixed Kameron sample; the
  // layered split still composes (B2–B4 above) and still paints Review.
  sb.hfGarmentSync206();
  assert(els["#hfGarmentPrint206"].hidden === true && els["#hfGarmentImg206"].src.startsWith("/hf-sample-"), "B5: the garment's print image is the ART layer — →262 REMOVED-BY-SPEC: the configurator print layer stands down; the stage img is a fixed sample");
  assert(els["#hfLayers256"].hidden === true, "B5: the live overlay carries the name in the picked lettering color — →262 REMOVED-BY-SPEC: the live overlay stands down on the configurator (it still paints the Review proofs, B7)");
  assert(!els["#hfLayers256"].style.left && !els["#hfLayers256"].style.width, "B5: the painter seats the overlay on the print's exact box — →262 REMOVED-BY-SPEC: no overlay geometry on the configurator");

  // B6. The modes: number only rides the digits alone; the caption hides.
  S.backText = "number"; els["#hfJersey"].value = "7";
  assert(sb.hfDesignTopLine218() === "7", "B6: Number only — the top line is the digits alone");
  S.backText = "name";
  S.captionHide256 = true;
  assert(sb.hfDesignLabel218() === "", "B6: the caption's hide option empties the design's label line");
  S.captionHide256 = false;
  assert(sb.hfDesignLabel218() === "DOUBLE", "B6: unhidden, the caption returns");

  // B7. Review sync: both proofs painted, every row named.
  sb.hfReviewSync206();
  assert(els["#hfReviewImg206"].src && els["#hfReviewImgB256"].src && els["#hfReviewImg206"].src !== els["#hfReviewImgB256"].src, "B7: Review paints BOTH proofs (the ordered face + the other face)");
  assert(els["#hfProofCapA256"].textContent === "Back — the style sample with your personalization" && els["#hfProofCapB256"].textContent === "Front", "B7: the proofs are captioned by face — Round 258: the as-ordered caption honestly names the style sample with their personalization");
  assert(els["#hfReviewStyle256"].textContent === "Varsity" && els["#hfReviewLetter256"].textContent === "Green" && els["#hfReviewHoodie256"].textContent === "Heather Gray hoodie" && els["#hfReviewSize206"].textContent === "Youth L", "B7: the rows name style / lettering / hoodie color / size");
  sb.hfSetQty256(3);
  assert(S.qty256 === 3 && els["#hfReviewPrice256"].textContent === "$110 × 3 = $330", "B7: quantity drives the actual price");
  sb.hfSetQty256(99);
  assert(S.qty256 === 5, "B7: quantity clamps to the 1–5 stepper range");

  // B8. The avatar path stays one piece (preservation): an
  // approved avatar IS the print, and no layers ride it.
  S.avatarApplied206 = true; S.avatarDataUrl206 = "data:image/png;base64,AVATAR"; S.designAspect218 = 1.2;
  sb.composeHfPrint();
  assert(S.printDataUrl === "data:image/png;base64,AVATAR" && S.artDataUrl256 === "", "B8: an approved avatar remains the print wholesale — no layered split");
  sb.hfGarmentSync206();
  assert(els["#hfLayers256"].hidden === true, "B8: no text overlay rides the avatar design — →262 REMOVED-BY-SPEC: on the configurator the overlay element stands down HIDDEN (its content is managed by hfLayersSync256 for the Review hosts; the sample painter keeps the configurator's copy out of sight)");
  S.avatarApplied206 = false; S.avatarDataUrl206 = "";
}

/* ================= C. server API ================= */
async function bootC(port, dir) {
  const child = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-256", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(dir, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" }, stdio: "ignore" });
  for (let i = 0; i < 80; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch {} await wait(250); }
  child.kill("SIGKILL"); throw new Error("FAIL: the §C fixture server did not boot");
}
{
  const dir = fs.mkdtempSync("/tmp/hh-r256c-");
  const child = await bootC(8957, dir);
  const J = async (p, opts = {}) => { const r = await fetch(`http://127.0.0.1:8957${p}`, opts); return { status: r.status, body: await r.json().catch(() => null) }; };
  try {
    const tok = "owner-256"; // the env OWNER_TOKEN pre-claims the owner
    const mk = await J("/api/highlights", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Studio V2 Play", sport: "baseball", playerName: "Testkid", jersey: "13", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true" }) });
    const pid = mk.body.id;
    await J(`/api/highlights/${pid}/status`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": tok }, body: JSON.stringify({ status: "approved" }) });
    const order = (extra) => J("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: pid, customName: "Testkid", jersey: "13", backText: "name", apparel: "hoodie", side: "back", imageStyle: "photo", colorway: "Black", size: "YM", guardianName: "Pat", guardianEmail: "pat@example.com", image: PNG, ...extra }) });
    const rNum = await order({ backText: "number", nameMode: "number" });
    assert(rNum.status === 201 && rNum.body.backTextToEmbroider === "#13", `C: a number-only order lands and its design words are the number (#13) — got ${rNum.status} ${JSON.stringify(rNum.body && rNum.body.backTextToEmbroider)}`);
    const rNoNum = await order({ backText: "number", nameMode: "number", jersey: "" });
    assert(rNoNum.status === 400, "C: number only without digits refuses, like name + number");
    const rQty = await order({ quantity: 3, designStyle: "varsity", letteringColor: "Gold" });
    assert(rQty.status === 201, "C: the v2-fields order lands");
    const list = await J("/api/owner/hype-frames", { headers: { "x-owner-token": tok } });
    const oNum = list.body.requests.find((q) => q.id === rNum.body.id);
    const oQty = list.body.requests.find((q) => q.id === rQty.body.id);
    assert(oNum && oNum.back_text === "number" && oNum.name_mode === "number", "C: the stored order carries the number mode on both fields");
    assert(oQty && oQty.quantity === 3 && oQty.design_style === "varsity" && oQty.lettering_color === "Gold", `C: the stored order carries quantity / design_style / lettering_color (${oQty && oQty.quantity}/${oQty && oQty.design_style}/${oQty && oQty.lettering_color})`);
    const rBogus = await order({ designStyle: "bogus", letteringColor: "Teal", quantity: 42 });
    const oBogus = list.body.requests.find((q) => q.id === rBogus.body.id) || (await J("/api/owner/hype-frames", { headers: { "x-owner-token": tok } })).body.requests.find((q) => q.id === rBogus.body.id);
    assert(oBogus && oBogus.design_style === "brush" && oBogus.lettering_color === "Blue" && oBogus.quantity === 5, "C: unknown style / lettering sanitize to brush / Blue; quantity clamps to 5");
  } finally { child.kill("SIGKILL"); fs.rmSync(dir, { recursive: true, force: true }); }
}

console.log(`\ntest-r256 (A–C): ${oks} ok, ${failures} failed so far`);
globalThis.__r256 = { assert, wait, oks: () => oks, failures: () => failures };

/* ================= D. Chromium — real taps on the fixture ================= */
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "D: the headless Chromium shell is available");
const FIXTURE_IDS = [71, 75, 51, 50, 66, 77];
function buildFixtureD(dir) {
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  const src = new DatabaseSync(path.join(BACKUP, "highlighthype.db"), { readOnly: true });
  const rows = {};
  for (const id of FIXTURE_IDS) {
    rows[id] = src.prepare("SELECT * FROM highlights WHERE id=?").get(id);
    if (!rows[id]) throw new Error("backup missing play " + id);
    for (const f of [rows[id].media_url, rows[id].poster_url, rows[id].stream_url]) {
      if (!f) continue;
      const name = path.basename(String(f).split("?")[0]);
      const from = path.join(BACKUP, "uploads", name);
      if (fs.existsSync(from)) fs.copyFileSync(from, path.join(dir, "uploads", name));
    }
  }
  const entries = FIXTURE_IDS.flatMap((id) => src.prepare("SELECT * FROM contest_entries WHERE highlight_id=?").all(id));
  const votes = FIXTURE_IDS.flatMap((id) => src.prepare("SELECT * FROM votes WHERE highlight_id=?").all(id));
  src.close();
  const db = new DatabaseSync(path.join(dir, "highlighthype.db"));
  const cols = Object.keys(rows[FIXTURE_IDS[0]]);
  const ins = db.prepare(`INSERT INTO highlights (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`);
  for (const id of FIXTURE_IDS) { const r = rows[id]; ins.run(...cols.map((c) => r[c])); }
  if (entries.length) {
    const eCols = Object.keys(entries[0]);
    const eIns = db.prepare(`INSERT INTO contest_entries (${eCols.join(",")}) VALUES (${eCols.map(() => "?").join(",")})`);
    for (const e of entries) eIns.run(...eCols.map((c) => e[c]));
  }
  if (votes.length) {
    const vCols = Object.keys(votes[0]);
    const vIns = db.prepare(`INSERT INTO votes (${vCols.join(",")}) VALUES (${vCols.map(() => "?").join(",")})`);
    for (const v of votes) vIns.run(...vCols.map((c) => v[c]));
  }
  db.close();
}
{
  const dirD = fs.mkdtempSync("/tmp/hh-r256d-");
  const bootD = async () => {
    const child = spawn(process.execPath, ["server.js"], {
      cwd: ROOT,
      env: { ...process.env, PORT: "8958", DATA_DIR: dirD, OPENAI_API_KEY: "", AI_VISION_API_KEY: "",
        HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
      stdio: "ignore",
    });
    for (let i = 0; i < 80; i++) {
      try { const r = await fetch("http://127.0.0.1:8958/api/health"); if (r.ok) return child; } catch { /* not up yet */ }
      await wait(250);
    }
    child.kill("SIGKILL"); throw new Error("FAIL: the §D fixture server did not boot");
  };
  let child = await bootD(); // first boot creates the schema
  child.kill("SIGKILL"); await wait(400);
  buildFixtureD(dirD);
  child = await bootD();
  const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  try {
    const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
    try {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IPHONE_UA });
      const page = await ctx.newPage();
      await page.addInitScript(() => { try { localStorage.setItem("hh_a2hs_dismissed161", "1"); } catch { /* fine */ } });
      page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 160)));
      await page.goto("http://127.0.0.1:8958/", { waitUntil: "load", timeout: 60000 });
      await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
      await page.evaluate(() => window.openHypeFrame(71));
      await page.waitForFunction(() => { const s = document.querySelector("#hfStudio"); return !!s && s.offsetParent !== null; }, null, { timeout: 20000 });
      await page.waitForFunction(() => !!document.querySelector("#hfName").value, null, { timeout: 20000 });
      // Round 258 REMOVED-BY-SPEC: the entry path was the
      // strip's committed default pick (the R222/R246 flow) —
      // the configurator has no strip and no frame pick; entry
      // commits the generic SAMPLE seed instead.
      await page.waitForFunction(() => typeof hfState !== "undefined" && hfState.frozen === true && !!hfState.printDataUrl && !!hfState.artDataUrl256, null, { timeout: 60000 });
      const entrySeed = await page.evaluate(() => ({ frameTime: hfState.frameTime205 ?? null, strip: !!document.querySelector("#hfStrip") }));
      assert(entrySeed.frameTime === null && !entrySeed.strip, "D: the studio entry commits the sample seed — no frame pick exists in the configurator");
      assert(true, "D: the sample seed composes the layered design (print + its own art layer)");

      // D1. The step shell's order + opening summaries.
      const d1 = await page.evaluate(() => ({
        steps: [...document.querySelectorAll("#hfProduct215 [data-hf-step256]")].map((s) => s.dataset.hfStep256),
        momentGone: !document.querySelector("#hfRowPhoto215"),
        sums: { style: (document.querySelector('#hfStyleCards256 [aria-pressed="true"]') || {}).dataset?.hfStyle256 ?? null, letter: (document.querySelector('#hfLetters256 [aria-pressed="true"]') || {}).dataset?.hfLetter256 ?? null, hoodie: (document.querySelector('#hfColors [aria-pressed="true"]') || {}).dataset?.hfColor ?? null, size: (document.querySelector('#hfSizes [aria-pressed="true"]') || {}).dataset?.hfSize ?? null },
        layersHidden: document.querySelector("#hfLayers256").hidden,
        stageSrc: document.querySelector("#hfGarmentImg206").getAttribute("src"),
        artState: hfState.artDataUrl256,
      }));
      assert(JSON.stringify(d1.steps) === JSON.stringify(["style", "letter", "pers", "hoodie", "size"]), `D1: the steps render in the mockup order (${d1.steps.join(",")}) — →260: no placement step`);
      assert(d1.momentGone, "D1: Round 258 REMOVED-BY-SPEC — no Your moment section; Step 1 (style) opens the steps");
      assert(d1.sums.style === "brush" && d1.sums.letter === "Blue" && d1.sums.hoodie === "Black" && d1.sums.size === null, `D1: the opening picks read Brush / Blue / Black / no size yet (${JSON.stringify(d1.sums)}) — →260: pressed states replace the deleted summaries`);
      assert(d1.layersHidden === true && d1.stageSrc === "/hf-sample-hoodie-brush279-blue.jpg?v=284", "D1: the live text layers carry the name + caption over the art layer — →262 REMOVED-BY-SPEC (Emil 2026-11-28: studio images = fixed mockup samples): the configurator carries no live layers — the stage is the fixed Kameron sample; the layers paint the Review proofs (D9) — →264 REMOVED-BY-SPEC (Emil 2026-11-29: the stage follows the style pick): entry wears the preselected Brush style's supplied hoodie — →279 (Emil 2026-11-30: the stage follows the lettering color): the sample is the (style, color) variant — flat Blue here");
      assert(d1.artState && d1.artState.startsWith("data:image/png"), "D1: the garment's print image is the composed art layer — →262: the composed art layer lives in state (and paints Review), not on the configurator stage");

      // D2. →260 REMOVED-BY-SPEC: the mobile accordion is gone —
      // the mockup's steps are static numbered sections, all
      // open at once, with no head toggles.
      const d2 = await page.evaluate(() => ({
        heads: document.querySelectorAll("[data-hf-step-head256]").length,
        bodies: [...document.querySelectorAll(".hf-sec260 .hf-sec-body260")].map((b) => b.offsetParent !== null),
      }));
      assert(d2.heads === 0 && d2.bodies.length === 5 && d2.bodies.every(Boolean), "D2: no step-head toggles exist and all five step bodies stand open (the mockup's numbered sections)");

      // D3. Style switch — a real tap on the Varsity card.
      const printBefore = await page.evaluate(() => hfState.printDataUrl);
      await page.locator('#hfStyleCards256 [data-hf-style256="varsity"]').click();
      const d3 = await page.evaluate(() => ({
        style: hfState.style256, pressed: document.querySelector('#hfStyleCards256 [data-hf-style256="varsity"]').getAttribute("aria-pressed"),
        print: hfState.printDataUrl, name: document.querySelector("#hfName").value,
      }));
      assert(d3.style === "varsity" && d3.pressed === "true" && d3.print !== printBefore && d3.name.length > 0, "D3: the Varsity tap selects the style, marks the card and recomposes — the name rides along (→260: the summary read is gone with the summaries)");

      // D4. Name typing updates the text layers; the art image never moves.
      // →262: "the text layers" = the composed print + the design's top
      // line (the configurator's live overlay is retired by spec).
      const stageBefore = await page.evaluate(() => document.querySelector("#hfGarmentImg206").getAttribute("src"));
      const printBeforeD4 = await page.evaluate(() => hfState.printDataUrl);
      await page.locator("#hfName").fill("Testkid B.");
      await page.waitForFunction((p) => hfState.printDataUrl && hfState.printDataUrl !== p, printBeforeD4, { timeout: 15000 });
      const d4 = await page.evaluate(() => ({ top: hfDesignTopLine218(), stage: document.querySelector("#hfGarmentImg206").getAttribute("src"), label: hfDesignLabel218() }));
      assert(d4.top.toUpperCase().includes("TESTKID"), "D4: typing the name updates the live text layers at once — →262 REMOVED-BY-SPEC: read from the design's top-line builder + the recomposed print (waited above); the configurator overlay is retired");
      assert(d4.stage === stageBefore, "D4: the artwork image is untouched by the name edit — →262: the fixed stage sample never moves");

      // D5. Lettering color — recolor the words only.
      const printBeforeD5 = await page.evaluate(() => hfState.printDataUrl);
      await page.locator('#hfLetters256 [data-hf-letter256="Green"]').click();
      await page.waitForFunction((p) => hfState.printDataUrl && hfState.printDataUrl !== p, printBeforeD5, { timeout: 15000 });
      const d5 = await page.evaluate(() => ({ stage: document.querySelector("#hfGarmentImg206").getAttribute("src"), pressed: document.querySelector('#hfLetters256 [data-hf-letter256="Green"]').getAttribute("aria-pressed"), letter: hfState.letter256 }));
      assert(d5.letter === "Green" && d5.pressed === "true", "D5: the Green tap recolors the text layers (the name rides in #12b76a) — →260: the card's pressed state replaces the summary — →262 REMOVED-BY-SPEC: the recolor lands in the recomposed print (waited above; the #12b76a fill proof is §B3's canvas read)");
      assert(d5.stage === "/hf-sample-hoodie-varsity279-green.jpg?v=284", "D5: the artwork image is untouched by the lettering pick — →262: the fixed stage sample — →279 REMOVED-BY-SPEC (Emil 2026-11-30: the stage follows the lettering color): the pick DOES repaint the stage sample, to the (Varsity, Green) flat variant; the words-only recolor of the composed print stands");

      // D6. The caption hide option.
      assert(d4.label === "DOUBLE", "D6: the caption rides the layers before the hide — →262: the design's label line (hfDesignLabel218)");
      await page.locator("#hfCaptionHide256").check();
      const d6 = await page.evaluate(() => hfDesignLabel218());
      assert(d6 === "", "D6: hiding the caption removes it from the design");
      await page.locator("#hfCaptionHide256").uncheck();

      // D7. Number only — only the number field shows, and the digits ride alone.
      await page.locator('#hfBackText197 [data-hf-back-text="number"]').click();
      const d7a = await page.evaluate(() => ({ jerseyVisible: document.querySelector("#hfJerseyRow205").offsetParent !== null || !document.querySelector("#hfJerseyRow205").hidden, nameDisabled: document.querySelector("#hfName").disabled }));
      assert(d7a.jerseyVisible && d7a.nameDisabled, "D7: Number only shows the number field and stands the name field down");
      await page.locator("#hfJersey").fill("7");
      const d7 = await page.evaluate(() => hfDesignTopLine218());
      assert(d7 === "7", "D7: the top line is the number alone — →262: read from the top-line builder (the configurator overlay is retired)");
      await page.locator('#hfBackText197 [data-hf-back-text="name"]').click();

      // D8. Hoodie color + size.
      await page.locator('#hfColors [data-hf-color="Heather Gray"]').click();
      await page.locator('#hfSizes [data-hf-size="YM"]').click();
      const d8 = await page.evaluate(() => ({ hoodie: document.querySelector('#hfColors [data-hf-color="Heather Gray"]').getAttribute("aria-pressed"), size: document.querySelector('#hfSizes [data-hf-size="YM"]').getAttribute("aria-pressed"), colorway: hfState.colorway, sizeState: hfState.size }));
      assert(d8.hoodie === "true" && d8.size === "true" && d8.colorway === "Heather Gray" && d8.sizeState === "YM", "D8: hoodie color + size land (→260: pressed states replace the deleted summaries)");

      // D9. Review: both proofs, every row, the Edit round-trip.
      await page.locator("#hfReviewBtn215").click();
      await page.waitForFunction(() => !document.querySelector("#hfReview215").hidden, null, { timeout: 15000 });
      const d9 = await page.evaluate(() => ({
        imgA: document.querySelector("#hfReviewImg206").getAttribute("src"), imgB: document.querySelector("#hfReviewImgB256").getAttribute("src"),
        capA: document.querySelector("#hfProofCapA256").textContent, capB: document.querySelector("#hfProofCapB256").textContent,
        style: document.querySelector("#hfReviewStyle256").textContent, letter: document.querySelector("#hfReviewLetter256").textContent,
        hoodie: document.querySelector("#hfReviewHoodie256").textContent, size: document.querySelector("#hfReviewSize206").textContent,
        placement: document.querySelector("#hfReviewPlacement206").textContent,
      }));
      assert(!!d9.imgA && !!d9.imgB && d9.imgA !== d9.imgB, "D9: Review paints both proofs");
      assert(d9.capA === "Back — the style sample with your personalization" && d9.capB === "Front", `D9: the proofs are captioned honestly (Round 258: the as-ordered proof IS the style sample with their personalization) (${d9.capA} / ${d9.capB})`);
      assert(d9.style === "Varsity" && d9.letter === "Green" && d9.hoodie === "Heather Gray hoodie" && d9.size === "Youth M" && d9.placement === "Back print", `D9: the rows name every selection (${JSON.stringify(d9)})`);
      await page.locator('[data-hf-edit256="size"]').click();
      await page.waitForFunction(() => !document.querySelector("#hfProduct215").hidden && document.querySelector("#hfReview215").hidden, null, { timeout: 10000 });
      const d9b = await page.evaluate(() => ({ sizeOpen: document.querySelector('[data-hf-step256="size"]').classList.contains("open256"), sizeKept: hfState.size, styleKept: hfState.style256 }));
      assert(d9b.sizeOpen && d9b.sizeKept === "YM" && d9b.styleKept === "varsity", "D9: the Size Edit link returns to Step 5 with the design preserved");

      // D10. Quantity + price, the confirmation gate, the send.
      await page.locator("#hfReviewBtn215").click();
      await page.waitForFunction(() => !document.querySelector("#hfReview215").hidden, null, { timeout: 15000 });
      await page.locator("#hfQtyPlus256").click();
      const d10 = await page.evaluate(() => ({ qty: document.querySelector("#hfQtyVal256").textContent, price: document.querySelector("#hfReviewPrice256").textContent, submitDisabled: document.querySelector("#hfOrderForm button[type=submit]").disabled }));
      assert(d10.qty === "2" && d10.price === "$110 × 2 = $220", `D10: quantity 2 prices honestly (${d10.price})`);
      assert(d10.submitDisabled === true, "D10: the send is disabled until the confirmation is ticked");
      await page.evaluate(() => { document.querySelector("#hfGuardianEmail").value = "parent256@example.com"; });
      await page.evaluate(() => hfSubmitOrder206());
      const d10b = await page.evaluate(() => ({ msgShown: !document.querySelector("#hfConfirmMsg256").hidden, thanksHidden: document.querySelector("#hfThanks250").hidden }));
      assert(d10b.msgShown && d10b.thanksHidden, "D10: an unticked send is refused with the confirmation message — nothing is sent");
      await page.locator("#hfConfirm256").check();
      const d10c = await page.evaluate(() => document.querySelector("#hfOrderForm button[type=submit]").disabled);
      assert(d10c === false, "D10: ticking the confirmation enables the send");
      await page.locator("#hfOrderForm button[type=submit]").click();
      await page.waitForFunction(() => !document.querySelector("#hfThanks250").hidden, null, { timeout: 20000 });
      assert(true, "D10: the confirmed send lands on the Thank You screen (the request flow, unchanged)");

      // D11. Preservation spot-checks on the live page.
      const d11 = await page.evaluate(() => ({
        pills: document.querySelectorAll("#hfImageStyles [data-hf-image-style]").length,
        clip: !!document.querySelector("#hfClipRow211"), upload: !!document.querySelector("#hfUploadBtn222"),
        fence: !!document.querySelector("#hfFenceAuto229"), back: !!document.querySelector("#hfBackBtn246"), change: !!document.querySelector("#hfChangePlay256"),
      }));
      assert(d11.pills === 0 && !d11.clip && !d11.upload && !d11.fence && !d11.change && d11.back, "D11: Round 258 REMOVED-BY-SPEC — the live studio carries no pills, clip row, upload, fence block or Change highlight; Back to the board stands");
      await ctx.close();
    } finally { await browser.close(); }
  } finally {
    child.kill("SIGKILL");
    fs.rmSync(dirD, { recursive: true, force: true });
  }
}

console.log(`\ntest-r256: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

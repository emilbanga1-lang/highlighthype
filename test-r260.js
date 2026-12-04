// Round 260 (2026-11-28) — the Hype Frame studio screen
// rebuilt to Emil's mockup, exactly (R258 shipped a plainer
// stacked layout with an invented "ALEX" sample; Emil:
// "We are not aligned. I wanted you to build this exact
// screen."). What this round pins:
//   - The studio header: "Hype Frame Studio" in big italic
//     display type; "Your moment. Your hoodie." flanked by
//     gold rules beneath it.
//   - TWO panes on desktop (preview left, one tall controls
//     card right), stacked in one column on the phone — the
//     same screen, no separate mobile design.
//   - LEFT: the garment stage (Back by default) with the
//     Front/Back toggle pills above a smaller card showing
//     the OTHER side (the front = the gold HH chest crest);
//     toggling swaps stage and thumbnail. NO video tile and
//     NO "Change highlight" anywhere (Emil removed it
//     explicitly, 2026-11-28 21:01).
//   - RIGHT: five numbered steps with gold numbered circles —
//     1 Choose your style (2×2 cards: the KAMERON walk-off
//     artwork in the four treatments — Ombré / Brush /
//     Vintage / Varsity — image left, name right, gold border
//     + gold check on the pick), 2 Make it yours (Name +
//     number gold-selected by default), 3 Pick your lettering
//     color (the settled eight chips, labels beneath),
//     4 Hoodie color (two wide chips), 5 Choose your size
//     ("Size guide ›" at the step head; the nine sizes;
//     the quantity stepper rides in this step). The pane
//     foot: "$110 · Made to order" + the full-width gold
//     "Review My Hoodie ›" + the parent-confirmation note.
//   - The print-placement step is GONE (removed-by-spec:
//     the mockup has none; the front is defined as the crest
//     view). hfState.side stays "back" for every order; the
//     payload shape is unchanged. The R258 step summaries,
//     the sticky bar, the buy card and the product title are
//     gone with it — test-r256/r257/r258's summary reads were
//     updated removed-by-spec (they now read state /
//     aria-pressed).
//   - Review + submit + the Scope B approval flow are
//     UNCHANGED (server.js untouched this round; test-r258
//     §C/§D still carry that coverage end to end).
// Layers: A. statics (structure, assets, removals). B. VM
//   drive (the seed + the layered contract + the qty sync).
//   C. API (a v3 order lands awaiting_design with side back;
//   a sample play's order is refused). D. REAL-TAP Chromium
//   (desktop two-pane + phone stack, the toggle/thumbnail
//   swap, defaults, the composed print's layered updates, the
//   Review gate + submit, sample tiles carry no Frame button).
// Pins: app.js v255 / styles v245 (bumped mechanically each
// round; current at Round 262). server.js UNCHANGED.
// →262 (2026-11-28, Emil): the studio's images became his
// mockup crops — the assertions below that pinned the R260
// composed samples on the cards and the live layered words /
// crest overlays on the configurator stage + thumbnail were
// updated removed-by-spec where they appear (tagged →262);
// the composed-print contract itself is unchanged and still
// asserted here and in test-r262.
// Run: node test-r260.js — exits non-zero on failure.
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

/* ================= A. statics ================= */
assert(home.includes('src="app.js?v=306"') && home.includes('href="styles.css?v=306"'), "A: asset pins — app.js v255 / styles v245 (Round 260, bumped →262) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
// The header, as pictured.
assert(studio.includes('class="hf-head260"') && studio.includes('<h3 class="hf-title260">Hype Frame Studio</h3>'), "A: the studio header carries 'Hype Frame Studio'");
assert(studio.includes('<p class="hf-tag260"><span class="hf-rule260" aria-hidden="true"></span><span class="hf-tag-text260">Your moment. Your hoodie.</span><span class="hf-rule260" aria-hidden="true"></span></p>'), "A: the tagline 'Your moment. Your hoodie.' is flanked by gold rules");
// Two panes.
assert(studio.includes('class="hf-v2-256"') && studio.includes('class="hf-v2-prev256 hf-prev260"') && studio.includes('class="hf-v2-steps256 hf-pane260"'), "A: the screen is two panes — preview left, controls right (one tall card)");
// The five steps, in order, with the mockup's titles.
{
  const order = [...studio.matchAll(/data-hf-step256="(\w+)"/g)].map((m) => m[1]);
  assert(JSON.stringify(order) === JSON.stringify(["style", "letter", "pers", "hoodie", "size"]), `A: the pane carries exactly five steps in order (${order.join(" → ")}) — no placement step`);
  for (const [n, t] of [[1, "Choose your style"], [2, "Pick your lettering color"], [3, "Make it yours"], [4, "Hoodie color"], [5, "Choose your size"]])
    assert(studio.includes(`<span class="hf-step-num256">${n}</span><span class="hf-sec-name260">${t}</span>`), `A: step ${n} is headed '${t}' with its gold numbered circle — →280 REMOVED-BY-SPEC (Emil's order: style, color, make it yours, hoodie, size; R260 had color at 3)`);
  assert(!studio.includes('data-hf-step256="placement"'), "A: the print-placement step is gone (removed-by-spec — the mockup has none)");
}
// Step 1: the Kameron cards.
for (const st of ["ombre", "brush", "vintage", "varsity"]) {
  assert(studio.includes(`src="/hf-sample-${st}262.jpg"`), `A: the ${st} card carries the Kameron sample asset (262 — Emil's mockup tile; →262 removed-by-spec: the R260 composed treatment is replaced by his illustrated artwork)`);
  assert(fs.existsSync(path.join(ROOT, "public", `hf-sample-${st}262.jpg`)), `A: public/hf-sample-${st}262.jpg ships`);
  assert(!studio.includes(`hf-sample-${st}258.jpg`), `A: no 258 (ALEX) sample is referenced any more`);
}
{
  const bytes = ["ombre", "brush", "vintage", "varsity"].map((st) => fs.readFileSync(path.join(ROOT, "public", `hf-sample-${st}262.jpg`)));
  assert(new Set(bytes.map((b) => b.toString("base64"))).size === 4, "A: the four Kameron mockup tiles are four genuinely different designs (→262)");
  assert(fs.existsSync(path.join(ROOT, "public", "hf-sample-scene260.jpg")), "A: the Kameron sample scene ships (the preview's art source — a crop of play 75's fence-cleaned poster)");
  assert(appJs.includes('const HF_SAMPLE_SCENE260 = "/hf-sample-scene260.jpg"'), "A: app.js seeds the preview from the Kameron scene asset");
  assert(!appJs.includes("HF_SAMPLE_SCENE258"), "A: the 258 scene seam is retired");
}
// Step 2 defaults: Name + number gold-selected in the markup.
{
  const seg = studio.slice(studio.indexOf('id="hfBackText197"'), studio.indexOf('id="hfBackText197"') + 700);
  assert(/data-hf-back-text="name_number" aria-pressed="true"/.test(seg), "A: 'Name + number' is the pressed mode pill in the markup (the mockup's gold default)");
  assert(appJs.includes('hfPickBackText197("name_number")'), "A: entry defaults the personalization to name + number (init picks the mode)");
}
// The left pane: toggle + other-side card.
assert(!studio.includes('id="hfStageSide260"') && studio.includes('id="hfGarmentFlip206"') && studio.includes('id="hfSideCard260"') && studio.includes('class="seg hf-garment-flip206 hf-flip-overlay263"') && studio.includes('class="hf-sidecard260 hf-sidecard-overlay263"'), "A: →263 REMOVED-BY-SPEC (Emil 2026-11-29): the side column is gone — the Front/Back toggle + the other-side card ride the stage as overlays (was: the side column carries the Front/Back toggle + the other-side card)");
assert(studio.includes('id="hfThumbImg260"') && studio.includes('id="hfThumbPrint260"') && studio.includes('id="hfThumbCrest260"') && studio.includes('id="hfThumbCap260"'), "A: the side card is a real miniature stage (garment, print, crest, caption)");
{
  const flip = studio.slice(studio.indexOf('id="hfGarmentFlip206"'), studio.indexOf('id="hfGarmentFlip206"') + 600);
  assert(/data-hf-garment-view="back" aria-pressed="true"/.test(flip) && /data-hf-garment-view="front" aria-pressed="false"/.test(flip), "A: Back is the toggle's pressed side by default");
  assert(appJs.includes("#hfLayersThumb260") && appJs.includes("hfSamplePaint262"), "A: the thumbnail layer seam remains in the sync list, but the →262 sample painter keeps it hidden — the thumbnail wears the fixed mockup sample, not live layers (removed-by-spec →262)");
  assert(appJs.includes('wireHf260'), "A: the side card + quantity stepper wiring ships");
}
// Step 5: size guide at the head + the qty stepper in the step.
{
  const head5 = studio.slice(studio.indexOf('<span class="hf-step-num256">5</span>'), studio.indexOf('<span class="hf-step-num256">5</span>') + 400);
  assert(head5.includes('id="hfSizeGuideBtn205"') && head5.includes("Size guide ›"), "A: 'Size guide ›' sits at the right of the size step's head");
  const sec5 = studio.slice(studio.indexOf('data-hf-step256="size"'));
  assert(sec5.includes('id="hfQtyMinus260"') && sec5.includes('id="hfQtyVal260"') && sec5.includes('id="hfQtyPlus260"'), "A: the quantity stepper (1–5) rides in the size step (the mockup doesn't picture it — flagged in R260-NOTES)");
}
// The pane foot: price + the exact Review label + the note.
assert(studio.includes('id="hfPriceTop222"') && studio.includes("$110 · Made to order"), "A: the pane foot carries the price line");
assert(studio.includes('id="hfReviewBtn215"') && studio.includes(">Review My Hoodie ›</button>"), "A: the Review button reads exactly 'Review My Hoodie ›'");
assert(studio.includes("No payment today — a parent or guardian confirms first"), "A: the parent-confirmation note stands under the button");
// Removals (removed-by-spec, this round): the R258 chrome
// that the mockup doesn't have.
for (const gone of ['id="hfStickyBar215"', 'id="hfBarPrice256"', 'id="hfBuyCard215"', 'id="hfProductTitle215"', 'id="hfSides"', 'id="hfPlacementPanel215"', 'id="hfRowPlacement215"', 'id="hfStepSumStyle256"', 'id="hfStepSumPers256"', 'id="hfStepSumLetter256"', 'id="hfStepSumHoodie256"', 'id="hfStepSumSize256"', 'id="hfChangePlay256"'])
  assert(!home.includes(gone), `A: the page no longer carries ${gone} (removed-by-spec — Round 260)`);
assert(!/<video[\s>]/.test(studio), "A: no video element anywhere in the studio (no video tile)");
assert(!studio.replace(/<!--[\s\S]*?-->/g, "").includes("Change highlight"), "A: no 'Change highlight' in the studio's rendered markup (Emil removed it, 2026-11-28 21:01; historical comments aside)");
// The CSS shell.
assert(css.includes(".hf-pane260{background:#17181c"), "A: the controls sit in one tall dark card");
assert(css.includes(".hf-v2-256{grid-template-columns:minmax(0,545px) minmax(0,1fr);gap:26px}"), "A: the desktop shell is the two-pane grid (545px preview + fluid controls)");
assert(css.includes("#hfStudio .hf-title260"), "A: the display title rule ships at studio specificity (the generic .card h3 Anton/uppercase rule must not win)");

/* ================= B. VM drive — the layered contract ================= */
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
  const mkCanvas = () => { const cv = { width: 0, height: 0, _calls: [], _ctx: null, getContext() { if (!this._ctx) this._ctx = mkCtx(this); return this._ctx; }, toDataURL() { return "data:image/png;base64," + Buffer.from(JSON.stringify(this._calls.map((c) => c.m + JSON.stringify(c.a.map((x) => (x && x._isScene260 ? "SCENE" : (typeof x === "object" ? "obj" : x))))))).toString("base64"); } }; created.push(cv); return cv; };
  class FakeImage { constructor() { this.naturalWidth = 1672; this.naturalHeight = 941; this._isScene260 = true; } set src(v) { this._src = v; if (this.onload) queueMicrotask(() => this.onload()); } get src() { return this._src; } }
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
  assert(S.frozen === true && !!S.printDataUrl && !!S.artDataUrl256, "B: the seed freezes the Kameron scene and composes the preview");
  const sceneDraws = studioCanvas._calls.filter((c) => c.m === "drawImage");
  assert(sceneDraws.length >= 1 && sceneDraws[0].a[0] && sceneDraws[0].a[0]._isScene260, "B: the scene image itself is drawn into the studio canvas");

  const artBrush = S.artDataUrl256;
  sb.hfPickStyle256("varsity");
  assert(S.style256 === "varsity" && S.artDataUrl256 !== artBrush, "B: the style switch recomposes the art layer in the new treatment (over the same scene)");
  const artVarsity = S.artDataUrl256;
  els["#hfName"].value = "Kameron A.";
  sb.composeHfPrint();
  assert(S.artDataUrl256 === artVarsity, "B: a name edit leaves the art layer byte-identical");
  sb.hfPickLetter256("Pink");
  assert(S.letter256 === "Pink" && S.artDataUrl256 === artVarsity, "B: the Pink pick recolors text only — art layer byte-identical");

  // The quantity stepper syncs BOTH readouts (the pane's
  // stepper + Review's).
  sb.hfSetQty256(2);
  assert(S.qty256 === 2 && els["#hfQtyVal260"].textContent === "2" && els["#hfQtyVal256"].textContent === "2", "B: the quantity setter drives the pane readout and Review's together");
  sb.hfSetQty256(1);

  // Review sync still speaks v3 (unchanged this round).
  sb.hfReviewSync206();
  assert(els["#hfReviewArt206"].textContent.includes("Custom design in the Varsity style"), "B: the Review Design row names the v3 deal");
  assert(els["#hfProofCapA256"].textContent.includes("the style sample with your personalization"), "B: the proof caption stays honest");
}

/* ================= C + D shared fixture ================= */
async function boot260(port, dir, extraEnv = {}) {
  const child = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-260", OPENAI_API_KEY: "test-key-260", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy-260", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", ...extraEnv }, stdio: "ignore" });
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
  const dir = fs.mkdtempSync("/tmp/hh-r260c-");
  let child = await boot260(8985, dir, {});
  child.kill("SIGKILL"); await wait(400);
  buildFixture(dir);
  child = await boot260(8985, dir, { HH_MAIL_CAPTURE: path.join(dir, "mail.jsonl") });
  const J = async (p, opts = {}) => { const r = await fetch(`http://127.0.0.1:8985${p}`, opts); const t = await r.text(); let b = null; try { b = JSON.parse(t); } catch {} return { status: r.status, body: b, text: t }; };
  try {
    const ord = await J("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: 71, customName: "Nicholas", jersey: "13", backText: "name_number", apparel: "hoodie", side: "back", imageStyle: "photo", colorway: "Black", size: "YM", guardianName: "Pat", guardianEmail: "pat@example.com", image: PNG, designStyle: "brush", letteringColor: "Blue", quantity: 1 }) });
    assert(ord.status === 201 && ord.body.designStatus === "awaiting_design", "C: a configured order lands with designStatus awaiting_design (the Scope B flow is unchanged)");
    const list = await J("/api/owner/hype-frames", { headers: { "x-owner-token": "owner-260" } });
    const o = (list.body.requests || []).find((q) => q.id === ord.body.id);
    assert(!!o && o.side === "back", "C: the order's print side is back (the placement step is gone; the payload shape is unchanged)");
    const sample = await J("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: 31, customName: "Maya", backText: "name", apparel: "hoodie", side: "back", imageStyle: "photo", colorway: "Black", size: "YM", guardianName: "Pat", guardianEmail: "pat@example.com", image: PNG, designStyle: "brush", letteringColor: "Blue", quantity: 1 }) });
    assert(sample.status === 400 && /Sample plays are demos/.test(sample.body.message || ""), "C: a sample play's order is refused server-side (sample exclusions intact)");
  } finally { child.kill("SIGKILL"); fs.rmSync(dir, { recursive: true, force: true }); }
}

console.log(`\ntest-r260 (A–C): ${oks} ok, ${failures} failed so far`);

/* ================= D. Chromium — the screen itself ================= */
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "D: the headless Chromium shell is available");
{
  const dirD = fs.mkdtempSync("/tmp/hh-r260d-");
  const mailFileD = path.join(dirD, "mail.jsonl");
  let child = await boot260(8986, dirD, {});
  child.kill("SIGKILL"); await wait(400);
  buildFixture(dirD);
  child = await boot260(8986, dirD, { HH_MAIL_CAPTURE: mailFileD });
  try {
    const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
    try {
      /* ---- desktop: the two-pane screen ---- */
      const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
      page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 160)));
      await page.goto("http://127.0.0.1:8986/", { waitUntil: "load", timeout: 60000 });
      await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });

      // Sample exclusion at the board: no Frame button on the
      // sample's tile, a real one on play 71's.
      const boardBtns = await page.evaluate(() => ({ s31: document.querySelectorAll('[onclick*="openHypeFrame(31)"]').length, s71: document.querySelectorAll('[onclick*="openHypeFrame(71)"]').length }));
      assert(boardBtns.s31 === 0 && boardBtns.s71 >= 1, "D: sample tiles carry no Frame button; real plays do (exclusions intact)");

      await page.evaluate(() => window.openHypeFrame(71));
      await page.waitForFunction(() => hfState.frozen && !!hfState.printDataUrl, null, { timeout: 30000 });
      await page.waitForFunction(() => { const t = document.querySelector("#hfThumbImg260"); return !!t && t.naturalWidth > 0 && document.querySelector("#hfThumbCap260").textContent === "Front"; }, null, { timeout: 20000 });
      await page.waitForTimeout(400);
      const S = await page.evaluate(() => {
        const R = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
        const cards = [...document.querySelectorAll("#hfStyleCards256 .hf-stylecard256")].map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), src: c.querySelector("img").getAttribute("src"), label: c.querySelector(".hf-style-label256").textContent, pressed: c.getAttribute("aria-pressed") }; });
        return {
          title: document.querySelector(".hf-title260").textContent,
          titleFont: getComputedStyle(document.querySelector(".hf-title260")).fontFamily,
          prev: R(".hf-prev260"), pane: R(".hf-pane260"),
          steps: [...document.querySelectorAll(".hf-sec260")].map((s) => s.dataset.hfStep256),
          cards,
          view: hfState.garmentView206, side: hfState.side, mode: hfState.backText,
          jersey: document.querySelector("#hfJersey").value,
          nameVal: document.querySelector("#hfName").value,
          thumbCap: document.querySelector("#hfThumbCap260").textContent,
          thumbCrest: !document.querySelector("#hfThumbCrest260").hidden,
          thumbPrint: !document.querySelector("#hfThumbPrintArea260").hidden,
          stageCrest: !document.querySelector("#hfGarmentCrest211").hidden,
          video: !!document.querySelector("#hfStudio video"),
          changePlay: !!document.querySelector("#hfChangePlay256"),
          letters: [...document.querySelectorAll("#hfLetters256 [data-hf-letter256]")].map((b) => b.dataset.hfLetter256),
          reviewLabel: document.querySelector("#hfReviewBtn215").textContent.trim(),
          priceLine: document.querySelector("#hfPriceTop222").textContent.trim(),
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
        };
      });
      assert(S.title === "Hype Frame Studio" && /Archivo/.test(S.titleFont), "D: the header renders 'Hype Frame Studio' in the heavy display face");
      assert(S.prev && S.pane && S.pane.x > S.prev.x && Math.abs(S.pane.y - S.prev.y) < 40, "D: desktop lays the two panes side by side (preview left, controls right)");
      assert(JSON.stringify(S.steps) === JSON.stringify(["style", "letter", "pers", "hoodie", "size"]), "D: the pane's five steps render in the mockup's order");
      assert(S.cards.length === 4 && S.cards[0].src === "/hf-sample-ombre262.jpg" && S.cards[1].src === "/hf-sample-brush262.jpg" && S.cards[2].src === "/hf-sample-vintage262.jpg" && S.cards[3].src === "/hf-sample-varsity262.jpg", "D: the four style cards carry the Kameron 262 mockup tiles (→262)");
      assert(S.cards[0].label === "Ombré" && S.cards[1].label === "Brush" && S.cards[2].label === "Vintage" && S.cards[3].label === "Varsity", "D: each card names its style beside the artwork");
      assert(S.cards[0].y === S.cards[1].y && S.cards[2].y === S.cards[3].y && S.cards[2].y > S.cards[0].y && S.cards[0].x === S.cards[2].x, "D: the style grid is 2×2");
      assert(S.cards[1].pressed === "true", "D: Brush (the entry default) is the selected card");
      assert(S.view === "back" && S.side === "back", "D: the studio opens on the Back view; the order side is back");
      assert(S.thumbCap === "Front", `D: the side card is captioned for the other side (cap = ${S.thumbCap})`);
      assert(S.thumbCrest === false && S.stageCrest === false, "D: →262 the crest OVERLAY elements stand down on stage and thumbnail alike — the crest is inside the front sample image now (removed-by-spec, Emil 2026-11-28)");
      assert(S.thumbPrint === false, "D: the front thumbnail carries no print (crest only)");
      assert(S.mode === "name_number" && S.nameVal.includes("Nicholas"), "D: personalization defaults to Name + number, the name filled from the entry play");
      assert(S.video === false && S.changePlay === false, "D: no video tile and no Change highlight in the studio");
      assert(JSON.stringify(S.letters) === JSON.stringify(["White", "Black", "Blue", "Red", "Green", "Gold", "Purple", "Pink"]), "D: the lettering chips are the settled eight (no Cream)");
      assert(S.reviewLabel === "Review My Hoodie ›" && S.priceLine === "$110 · Made to order", "D: the pane foot reads '$110 · Made to order' over 'Review My Hoodie ›'");
      assert(S.overflowX === false, "D: no horizontal overflow at desktop width");

      // The toggle/thumbnail swap.
      await page.locator("#hfSideCard260").click();
      await page.waitForTimeout(400);
      const F = await page.evaluate(() => ({ view: hfState.garmentView206, thumbCap: document.querySelector("#hfThumbCap260").textContent, stageSrc: document.querySelector("#hfGarmentImg206").getAttribute("src"), thumbSrc: document.querySelector("#hfThumbImg260").getAttribute("src") }));
      assert(F.view === "front" && F.thumbCap === "Back" && F.stageSrc === "/hf-sample-front262.jpg" && F.thumbSrc === "/hf-sample-hoodie-brush279-blue.jpg?v=284", "D: tapping the side card swaps the samples (→262: the front sample takes the stage; the Kameron back sample rides the thumbnail) — →264 REMOVED-BY-SPEC (Emil 2026-11-29: the stage follows the style pick): the thumbnail's back sample is the current style's supplied hoodie — Brush's on entry — →279 (Emil 2026-11-30: the stage follows the lettering color): the sample is the (style, color) variant — flat Blue here");
      await page.locator('#hfGarmentFlip206 [data-hf-garment-view="back"]').click();
      await page.waitForTimeout(400);
      const B = await page.evaluate(() => ({ view: hfState.garmentView206, thumbCap: document.querySelector("#hfThumbCap260").textContent, stageSrc: document.querySelector("#hfGarmentImg206").getAttribute("src") }));
      assert(B.view === "back" && B.thumbCap === "Front" && B.stageSrc === "/hf-sample-hoodie-brush279-blue.jpg?v=284", "D: the toggle's Back pill returns the stage to the Kameron sample (→262) — →264 REMOVED-BY-SPEC (Emil 2026-11-29): it returns the stage to the current style's supplied hoodie (Brush here) — →279 (Emil 2026-11-30: the stage follows the lettering color): the sample is the (style, color) variant — flat Blue here");

      // The composed print still re-treats on a style tap (the
      // order + Review contract), but →262 the STAGE is a fixed
      // sample: neither a style tap nor a lettering pick
      // repaints it (Emil's fixed-stage call, 2026-11-28).
      // →264 (Emil 2026-11-29): the style tap DOES repaint the
      // stage now — to the tapped style's supplied on-hoodie
      // image; a lettering pick still never repaints it.
      const art0 = await page.evaluate(() => hfState.artDataUrl256);
      await page.locator('#hfStyleCards256 [data-hf-style256="varsity"]').click();
      const artV = await page.evaluate((a) => ({ now: hfState.artDataUrl256, changed: hfState.artDataUrl256 !== a, stageSrc: document.querySelector("#hfGarmentImg206").getAttribute("src") }), art0);
      assert(artV.changed && artV.stageSrc === "/hf-sample-hoodie-varsity279-blue.jpg?v=284", "D: the Varsity tap re-treats the composed print while the stage keeps the fixed Kameron sample (→262) — →264 REMOVED-BY-SPEC (Emil 2026-11-29): the tap also swaps the stage to Varsity's supplied hoodie — →279 (Emil 2026-11-30: the stage follows the lettering color): the sample is the (style, color) variant — flat Blue here");
      await page.locator('#hfLetters256 [data-hf-letter256="Pink"]').click();
      const pink = await page.evaluate((a) => ({ same: hfState.artDataUrl256 === a, stageSrc: document.querySelector("#hfGarmentImg206").getAttribute("src"), thumbSrc: document.querySelector("#hfThumbImg260").getAttribute("src") }), artV.now);
      assert(pink.same && pink.stageSrc === "/hf-sample-hoodie-varsity279-pink.jpg?v=284" && pink.thumbSrc === "/hf-sample-front262.jpg", "D: Pink recolors the composed print's words only — the stage + thumbnail samples are byte-stable (→262; live layered words on the configurator are removed-by-spec) — →264: byte-stable now means holding the picked style's hoodie (Varsity) — →279 REMOVED-BY-SPEC (Emil 2026-11-30: the stage follows the lettering color): the stage sample is NOT byte-stable under a lettering pick — it swaps to the (Varsity, Pink) flat variant; the thumbnail (front) and the composed art stand");

      // Quantity in the size step, synced to Review.
      await page.locator("#hfQtyPlus260").click();
      const qty = await page.evaluate(() => ({ q: hfState.qty256, val: document.querySelector("#hfQtyVal260").textContent }));
      assert(qty.q === 2 && qty.val === "2", "D: the size step's stepper sets the quantity");
      await page.locator("#hfQtyMinus260").click();

      // Review gate + submit (unchanged flow).
      await page.locator('#hfSizes [data-hf-size="YM"]').click();
      await page.locator("#hfReviewBtn215").click();
      await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
      const rev = await page.evaluate(() => ({ style: document.querySelector("#hfReviewStyle256").textContent, letter: document.querySelector("#hfReviewLetter256").textContent, price: document.querySelector("#hfReviewPrice256").textContent, disabled: document.querySelector("#hfOrderForm button[type=submit]").disabled, placementRow: !!document.querySelector("#hfReviewPlacement206") && document.querySelector("#hfReviewPlacement206").textContent }));
      assert(rev.style === "Varsity" && rev.letter === "Pink" && rev.price === "$110", "D: the Review rows carry the configuration (Varsity / Pink / $110)");
      assert(rev.disabled === true, "D: the send stays disabled until the confirmation is ticked (the gate stands)");
      await page.fill("#hfGuardianName", "Pat Parent");
      await page.fill("#hfGuardianEmail", "pat@example.com");
      await page.locator("#hfConfirm256").click();
      await page.locator("#hfOrderForm button[type=submit]").click();
      await page.waitForFunction(() => { const t = document.querySelector("#hfThanks250"); return !!t && t.offsetParent !== null; }, null, { timeout: 20000 });
      const thanks = await page.evaluate(() => document.querySelector("#hfThanks250 .hf-thanks-title250").textContent);
      assert(thanks === "Welcome to the family", "D: the submit lands on the Thank You page");
      await page.close();

      /* ---- phone: the same screen, stacked ---- */
      const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      mob.on("pageerror", (e) => console.log("phone pageerror:", String(e).slice(0, 160)));
      await mob.goto("http://127.0.0.1:8986/", { waitUntil: "load", timeout: 60000 });
      await mob.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await mob.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
      await mob.evaluate(() => window.openHypeFrame(71));
      await mob.waitForFunction(() => hfState.frozen && !!hfState.printDataUrl, null, { timeout: 30000 });
      await mob.waitForTimeout(500);
      const M = await mob.evaluate(() => {
        const R = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
        const pane = R(".hf-pane260");
        const cards = [...document.querySelectorAll("#hfStyleCards256 .hf-stylecard256")].map((c) => Math.round(c.getBoundingClientRect().right));
        return { title: R(".hf-title260"), prev: R(".hf-prev260"), pane, side: R("#hfStageSide260"), stage: R("#hfGarmentStage206"), flip: R("#hfGarmentFlip206"), card: R("#hfSideCard260"), cardOverflow: cards.some((rt) => rt > pane.right + 1), scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth, reviewLabel: document.querySelector("#hfReviewBtn215").textContent.trim() };
      });
      assert(M.title && M.title.w > 200, "D: the phone screen carries the studio header");
      assert(M.prev && M.pane && M.pane.y > M.prev.y && M.pane.x === M.prev.x, "D: the phone stacks the same screen in one column (preview, then controls)");
      assert(M.side === null && M.stage && M.flip && M.card && M.flip.x >= M.stage.x && M.flip.right <= M.stage.right && M.flip.y >= M.stage.y && M.card.right <= M.stage.right && M.card.bottom <= M.stage.bottom + 2 && M.card.h >= 84 && M.card.h <= 96, "D: →263 REMOVED-BY-SPEC (Emil 2026-11-29): no side column on the phone — the flip pill + the small other-side card (84–96px) overlay the stage, inside its box (was: the phone preview keeps the stage + side column together)");
      assert(M.cardOverflow === false && M.scrollW <= M.innerW, "D: nothing overflows the phone's width");
      assert(M.reviewLabel === "Review My Hoodie ›", "D: the phone's Review button carries the exact label");
      await mob.close();
    } finally { await browser.close(); }
  } finally { child.kill("SIGKILL"); fs.rmSync(dirD, { recursive: true, force: true }); }
}

console.log(`\ntest-r260: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

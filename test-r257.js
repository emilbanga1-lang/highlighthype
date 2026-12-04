// Round 257 (2026-11-28) — Studio v2 Phase 2 + Emil's scope
// update (17:23 ET), priority order 3 → 2 → 1:
//   ITEM 3 — THE LIVE AVATAR BUG (root cause, stated plainly):
//   on production R256 the avatar generation completed and
//   the studio announced "Your avatar is ready — it's the
//   design on the hoodie now", yet the hoodie kept the photo.
//   The generation, the request/response handling and the
//   server were all fine (proven in the harness against the
//   pre-fix code: diag runs 1–3). The break was the APPLY:
//   hfAvatarAutoStart244 wrote the "ready" line the moment it
//   CALLED hfApplyAvatar206, while the apply itself gated on
//   a throwaway Image decoding the design's multi-MB base64
//   data URL — on the phone that reported it, that load never
//   completed and neither onload nor onerror ever fired, so
//   the studio sat in a false "ready" ("Make it again" also
//   shows without the design ever applying). The fix: the
//   apply is awaited and resolves true only on a real landing
//   (a 30s no-load resolves false with the failure note), and
//   every stage that paints the design uses a Blob object URL
//   for the same bytes (no data-URL decode ceiling); the
//   order payload still carries the data URL. §D asserts the
//   PAINT itself (the garment print element actually wears
//   the avatar, decoded), not just the status text.
//   ITEM 2 — THE AVATAR IS THE DEFAULT ARTWORK: the studio
//   opens on the avatar and its make auto-starts on entry
//   (R244's tap-to-generate superseded at Emil's instruction);
//   the Frame stays one tap away and back. The four Step 1
//   styles generate through THIS path — the style rides the
//   maker's fixed slots to the server prompt (brush = the
//   locked R218 recipe, byte-for-byte; ombré / varsity /
//   vintage swap treatment sentences only) — there is no
//   second generation path (the Phase 2 draft's style-art
//   endpoint was removed). Designs are cached per session
//   (play + frame + style + text slots) and reused. A style
//   pick with the avatar as the artwork remakes the design in
//   that style; the photo design shows while it is made and
//   stays if the make fails (never a blank preview). The
//   avatar auto-start also waits out a fence auto-clean in
//   flight, so the design is made from the cleaned frame, not
//   the one about to be replaced.
//   ITEM 1 — THE COMPACT PASS: the studio's internal rhythm
//   tightens 20px → 12px, step sections / style cards /
//   lettering swatches shrink, the desktop preview column
//   narrows (460px / stage 400px), the mobile stage caps at
//   248px — every step, summary, check and behavior kept.
//   PINK (Emil, 2026-11-28: "We need pink in"): the lettering
//   set is the shipped seven PLUS Pink — eight total; White /
//   Black stay, Cream is NOT added, default stays Blue.
// Layers: A. statics. B. VM drive (Pink's layered contract,
//   the display URL, the style sync). C. Server (the avatar
//   endpoint's style slot + per-style prompts through a stub
//   upstream; Pink on the order record). D. REAL-TAP Chromium
//   on the production-shaped fixture (play 71 from the
//   2026-11-28 nightly backup) with a stub generation
//   upstream — the full avatar lifecycle end-to-end.
// Pins: app.js v251 / styles v240. server.js CHANGED (the
// avatar style slot + the Pink lettering choice).
// Round 258 update (2026-11-28, Studio v3 — REMOVED-BY-SPEC,
// Emil 19:15/19:17): the in-studio avatar lifecycle this round
// shipped (the default, the auto-start, the card) is OUT of the
// customer studio — §A's entry assertions and §D now pin the
// v3 configurator on this fixture instead (no generation in
// the studio, ever). The maker machinery itself (the awaited
// apply, the display URL, the style sync, §C's prompts) stays
// pinned here: it is the backstage pipeline the v3 owner
// generate-proof path drives. Pins now app.js v252 / styles
// v241 (the per-round bump).
// Run: node test-r257.js — exits non-zero on failure.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import vm from "node:vm";
import zlib from "node:zlib";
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

/* ---------- tiny solid PNGs (the stub upstream's designs) ---------- */
const CRC_TABLE = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function solidPng(w, h, r, g, b) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const rows = [];
  for (let y = 0; y < h; y++) { const row = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++) { row[1 + x * 3] = r; row[2 + x * 3] = g; row[3 + x * 3] = b; } rows.push(row); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(Buffer.concat(rows))), chunk("IEND", Buffer.alloc(0))]);
}
const DESIGN_MAGENTA = solidPng(24, 30, 255, 0, 255).toString("base64"); // brush + ombré fallback hue family
const DESIGN_ORANGE = solidPng(24, 30, 255, 128, 0).toString("base64");  // ombré
const DESIGN_CYAN = solidPng(24, 30, 0, 200, 255).toString("base64");    // varsity
const DESIGN_GREEN = solidPng(24, 30, 0, 200, 80).toString("base64");    // vintage

/* ================= A. statics ================= */
assert(home.includes('src="app.js?v=306"') && home.includes('href="styles.css?v=306"'), "A: asset pins — app.js v252 / styles v241 (Round 258; the per-round pin bump) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
// Pink: the lettering set is the shipped seven PLUS Pink.
{
  const letters = appJs.slice(appJs.indexOf("const HF_LETTERS256"), appJs.indexOf("];", appJs.indexOf("const HF_LETTERS256")));
  const names = [...letters.matchAll(/name: "(\w+)"/g)].map((m) => m[1]);
  assert(JSON.stringify(names) === JSON.stringify(["White", "Black", "Blue", "Red", "Green", "Gold", "Purple", "Pink"]), `A: the lettering set is the shipped seven PLUS Pink — eight total (${names.join(",")})`);
  assert(letters.includes('name: "Pink", hex: "#f00080"'), "A: Pink ships with its hex (#f00080)");
  assert(!letters.includes("Cream"), "A: Cream is NOT in the set (Emil's call)");
  assert(serverJs.includes('"White", "Black", "Blue", "Red", "Green", "Gold", "Purple", "Pink"'), "A: the server's lettering validation carries the same eight, Pink included");
  assert(appJs.includes('let: hfState.letter256 = "Blue"') || appJs.includes('letter256 = "Blue"'), "A: the default lettering stays Blue");
}
// Item 2/3 machinery.
for (const fn of ["function hfAvatarDisplayUrl257", "function hfAvatarStyleSync257"])
  assert(appJs.includes(fn), `A: app.js ships ${fn}`);
{
  const init = appJs.slice(appJs.indexOf("function initHfStudio"), appJs.indexOf("function hfSeedPoster215"));
  assert(!init.includes('hfPickImageStyle("avatar")') && !init.includes('hfPickImageStyle("photo")'), "A: Round 258 REMOVED-BY-SPEC (Emil 2026-11-28 19:15/19:17) — the studio picks NO artwork style on entry: the configurator opens on the composed sample (v3 supersedes R257's avatar default)");
  assert(init.includes("hfSampleSeed258()") && init.includes('hfState.imageStyle = "photo"'), "A: Round 258 — entry seeds the generic sample on the composed path");
}
{
  const apply = appJs.slice(appJs.indexOf("function hfApplyAvatar206"), appJs.indexOf("function hfUsePhoto206"));
  assert(apply.includes("return new Promise") && apply.includes("hfAvatarDisplayUrl257()") && apply.includes("30000"), "A: the apply is awaitable, paints through the Blob object URL, and a no-load resolves false (Item 3)");
  const auto = appJs.slice(appJs.indexOf("async function hfAvatarAutoStart244"), appJs.indexOf("function hfAvatarCrop221"));
  assert(auto.includes("await hfApplyAvatar206()") && auto.includes("landed257"), "A: the auto-start awaits the apply — 'ready' is only written for a landed design (Item 3)");
  assert(auto.includes("hfState.avatarStyle257 !== effStyle257") && auto.includes('["ombre", "vintage", "varsity"].includes(hfState.style256)'), "A: a design that lands in a style the parent switched away from never applies — compared against the maker's own style normalization, so the re-make always lands (Item 2)");
  assert(auto.includes("fenceAutoBusy229") && auto.includes("avatarFenceWait257"), "A: the auto-start waits out a fence clean in flight — the design is made from the cleaned frame (Item 2)");
  assert(auto.includes("Your frame is on its way"), "A: the entry gate reads as a wait, not a dead end (the R256 field report's step 2)");
}
assert(appJs.includes("style: design218.style") && appJs.includes("avatarCache257[cacheKey257]"), "A: the maker sends the style slot and serves repeats from the session cache (Item 2)");
assert(serverJs.includes('style: ["ombre", "vintage", "varsity"].includes(b.style) ? b.style : "brush"'), "A: the server validates the avatar style slot (anything else reads as brush)");
assert(!appJs.includes("styleArt") && !serverJs.includes("style-art") && !serverJs.includes("StyleArt"), "A: no second generation path — the Phase 2 draft's style-art pipeline is gone");
// Item 1: the compact pass.
for (const rule of [".hf-sec-head222:not(.hf-sec-in-card222){margin-top:12px}", "#hfBuyCard215{margin-top:12px}", "#hfStickyBar215{margin-top:12px}", ".hf-step256{padding:2px 14px 10px;margin-top:12px}", ".hf-letter-swatch256{width:32px;height:32px", ".hf-style-thumbwrap256{aspect-ratio:23/25", ".hf-v2-prev256 .hf-garment-stage206{max-width:248px}", ".hf-v2-prev256 .hf-garment-stage206{max-width:400px}", "#hfProduct215{max-width:none}"])
  assert(css.includes(rule), "A: compact rule ships — " + rule);
assert(css.indexOf("#hfProduct215{max-width:none}") > css.indexOf("#hfProduct215{max-width:560px"), "A: the desktop width release lands after the R215 single-column cap it overrides (the 76px steps column find)");
assert(css.includes(".hf-v2-prev256{position:sticky"), "A: preservation — the desktop preview stays sticky (R256)");
assert(css.includes(":root{--sec-gap:40px}"), "A: preservation — the site-wide 40px rhythm is untouched");
// No copy anywhere describing how the artwork is made.
{
  const studio = home.slice(home.indexOf('id="hfProduct215"'), home.indexOf('id="hfReview215"')).replace(/<!--[\s\S]*?-->/g, "");
  assert(!/gpt|openai|AI-generated|generated by AI|artificial intelligence/i.test(studio), "A: no studio copy describes how the artwork is made");
}

/* ================= B. VM drive ================= */
{
  const block = appJs.slice(appJs.indexOf("function hfPrintTone"), appJs.indexOf("\n}", appJs.indexOf("function composeHfPrint")) + 2)
    + "\n" + appJs.slice(appJs.indexOf("const HF_GARMENT_ART206"), appJs.indexOf("function hfFineStep206"))
    + "\n" + appJs.slice(appJs.indexOf("function hfReviewSync206"), appJs.indexOf("async function hfSubmitOrder206"))
    + "\n" + appJs.slice(appJs.indexOf("function hfAvatarDisplayUrl257"), appJs.indexOf("(function wireHf256"));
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
  let autoStarts = 0;
  const sb = {
    console, URL, atob, Blob,
    $: (s) => els[s] || (generic[s] ??= mkEl()),
    $$: () => [],
    document: { createElement: (t) => (t === "canvas" ? mkCanvas() : mkEl()), addEventListener: () => {}, body: mkEl(), querySelector: () => null },
    Image: FakeImage,
    hfState: { play: { id: 71, title: "Double", division: "boys" }, frozen: true, printDataUrl: "", printAspect: 0, colorway: "Black", side: "back", garmentView206: "back", preset: "hypeframe", backText: "name", imageStyle: "photo", placement: { cx: 50, cy: 42, size: 78 }, avatarDataUrl206: "", avatarApplied206: false, avatarPreview206: false, avatarBusy206: false, designAspect218: 0, size: "YM", apparel: "hoodie", mediaType: "video", style256: "brush", letter256: "Blue", captionHide256: false, qty256: 1, artDataUrl256: "", composedPrint256: "", composedArt256: "", nameFit256: 1, avatarCache257: {}, avatarThumb257: {}, avatarThumbKey257: "", avatarStyle257: "brush", avatarMakingStyle257: "", avatarDisplayUrl257: "", avatarDisplayFor257: "", avatarFenceWait257: 0, avatarForce257: false },
    HF_PLACEMENT_DEFAULT: { cx: 50, cy: 42, size: 78 },
    HF_PRESET_LABELS205: { hypeframe: "Hype Frame" },
    hfSyncSummary205: () => {},
    hfAvatarAutoStart244: () => { autoStarts++; },
    esc: (t) => String(t),
  };
  sb.window = sb;
  const ctx = vm.createContext(sb);
  vm.runInContext(block, ctx);
  const S = sb.hfState;
  const fillsOf = (cv) => cv._calls.filter((c) => c.m === "set:fillStyle").map((c) => c.a[0]);

  // B1. Pink, like every color: the pick recolors the TEXT
  // layers only — the artwork layer stays byte-identical —
  // and it lands in the Step 3 summary + the Review row.
  sb.composeHfPrint();
  await wait(30);
  const artBefore = S.artDataUrl256;
  assert(!!artBefore, "B1: the compose banks the art layer");
  sb.hfPickLetter256("Pink");
  assert(S.letter256 === "Pink", "B1: the Pink pick takes");
  assert(S.artDataUrl256 === artBefore, "B1: Pink recolors the text layers only — the artwork layer is byte-identical");
  assert(fillsOf(created[created.length - 1]).includes("#f00080"), "B1: the composed print's name recolors to Pink (#f00080)");
  // →260 REMOVED-BY-SPEC: the Step 3 summary element is gone; the pick is asserted in B1 proper.
  sb.hfGarmentSync206();
  assert(els["#hfLayers256"].hidden === true, "B1: the live preview overlay carries Pink — →262 REMOVED-BY-SPEC (Emil 2026-11-28: studio images = fixed mockup samples): the configurator overlay stands down; Pink's recolor is asserted on the composed print above and in the Review row below");
  sb.hfReviewSync206();
  assert(els["#hfReviewLetter256"].textContent === "Pink", "B1: the Review 'Lettering' row reads Pink");

  // B2. The display URL: built once per design, rebuilt when
  // the design changes, and it is a blob: URL (Item 3).
  S.avatarDataUrl206 = PNG;
  const u1 = sb.hfAvatarDisplayUrl257();
  assert(typeof u1 === "string" && u1.startsWith("blob:"), `B2: the design's display URL is a Blob object URL (${String(u1).slice(0, 24)}…)`);
  assert(sb.hfAvatarDisplayUrl257() === u1, "B2: the same design reuses its object URL");
  S.avatarDataUrl206 = "data:image/png;base64,QUFB";
  const u2 = sb.hfAvatarDisplayUrl257();
  assert(u2.startsWith("blob:") && u2 !== u1 && S.avatarDisplayFor257 === S.avatarDataUrl206, "B2: a new design gets a fresh object URL");
  S.avatarDataUrl206 = "";

  // B3. The style sync (Item 2): with the avatar as the
  // artwork, a style the design doesn't wear stands the old
  // design down and restarts the make; the worn style, the
  // Frame path, and a busy make are all left alone.
  S.imageStyle = "avatar"; S.avatarDataUrl206 = "data:image/png;base64,AV"; S.avatarApplied206 = true; S.avatarStyle257 = "brush"; S.style256 = "varsity";
  autoStarts = 0;
  sb.hfAvatarStyleSync257();
  assert(S.avatarDataUrl206 === "" && S.avatarApplied206 === false && autoStarts === 1, "B3: a style switch stands the old style's design down and restarts the make");
  S.avatarDataUrl206 = "data:image/png;base64,AV"; S.avatarApplied206 = true; S.avatarStyle257 = "varsity";
  autoStarts = 0;
  sb.hfAvatarStyleSync257();
  assert(S.avatarDataUrl206 !== "" && autoStarts === 0, "B3: the design already wearing the picked style is left alone");
  S.imageStyle = "photo"; S.avatarStyle257 = "brush";
  autoStarts = 0;
  sb.hfAvatarStyleSync257();
  assert(autoStarts === 0 && S.avatarDataUrl206 !== "", "B3: on the Frame path the sync never touches the avatar");
  S.imageStyle = "avatar"; S.avatarBusy206 = true;
  autoStarts = 0;
  sb.hfAvatarStyleSync257();
  assert(autoStarts === 0, "B3: a make in flight is left alone (its landing is style-checked by the auto-start)");
  S.avatarBusy206 = false;
}

/* ================= C. server — the style slot, end to end ================= */
function stubUpstreamC() {
  const prompts = [];
  const stub = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const body = Buffer.concat(chunks).toString("latin1");
      const m = body.match(/name="prompt"\r\n\r\n([\s\S]*?)\r\n--/);
      prompts.push(m ? Buffer.from(m[1], "latin1").toString("utf8") : "");
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ data: [{ b64_json: DESIGN_MAGENTA }] }));
    });
  });
  return { prompts, stub };
}
async function bootC(port, dir, extraEnv = {}) {
  const child = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-257", OPENAI_API_KEY: "test-key-257", AI_VISION_API_KEY: "", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", ...extraEnv }, stdio: "ignore" });
  for (let i = 0; i < 80; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch {} await wait(250); }
  child.kill("SIGKILL"); throw new Error("FAIL: the §C fixture server did not boot");
}
{
  const up = stubUpstreamC();
  await new Promise((r) => up.stub.listen(8962, r));
  const dir = fs.mkdtempSync("/tmp/hh-r257c-");
  const child = await bootC(8961, dir, { HF_AVATAR_BASE_URL: "http://127.0.0.1:8962", HF_AVATAR_MODEL: "gpt-image-2" });
  const J = async (p, opts = {}) => { const r = await fetch(`http://127.0.0.1:8961${p}`, opts); return { status: r.status, body: await r.json().catch(() => null) }; };
  try {
    // The exact request shape the client sends (hfMakeAvatar206).
    const mkAvatar = (style) => J("/api/hype-frame/avatar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: PNG, nameMode: "name", name: "Nicholas", number: "", customText: "", label: "DOUBLE", tone: "blue", ...(style !== undefined ? { style } : {}) }) });
    const rBrush = await mkAvatar("brush");
    assert(rBrush.status === 200 && rBrush.body && rBrush.body.ok === true && typeof rBrush.body.image === "string" && rBrush.body.image.startsWith("data:image/png"), "C: the avatar endpoint takes the client's exact request shape (style included) and returns the design");
    const pBrush = up.prompts[up.prompts.length - 1];
    // The locked R218 recipe, verbatim anchors (brush must not drift).
    for (const frag of ["huge bright blue brush-stroke lettering", "distressed grunge frame, layout and brush-lettering treatment", "the illustrated moment inside a distressed white grunge frame with rough, splattered edges", "the words \"HYPE FRAME\" in huge white brush-stroke lettering", "letter for letter, in the reference design's brush script", "Take the SCENE from the photo alone"])
      assert(pBrush.includes(frag), `C: the brush prompt keeps the locked recipe — "${frag.slice(0, 44)}…"`);
    assert(!/collegiate|pencil-sketch|ombré/.test(pBrush), "C: the brush prompt carries no other style's treatment");
    const rDefault = await mkAvatar(undefined);
    assert(rDefault.status === 200 && up.prompts[up.prompts.length - 1] === pBrush, "C: no style slot at all reads as brush — the identical locked prompt");
    const rBogus = await mkAvatar("bogus");
    assert(rBogus.status === 200 && up.prompts[up.prompts.length - 1] === pBrush, "C: an unknown style sanitizes to brush — the identical locked prompt");
    await mkAvatar("ombre");
    const pOmbre = up.prompts[up.prompts.length - 1];
    assert(pOmbre.includes("rounded graffiti lettering with a smooth ombré gradient fill") && pOmbre.includes("distressed white grunge frame") && pOmbre.includes("letter for letter"), "C: Ombré — rounded graffiti lettering, ombré fills, the distressed frame, the locks intact");
    await mkAvatar("varsity");
    const pVarsity = up.prompts[up.prompts.length - 1];
    assert(pVarsity.includes("collegiate block lettering") && pVarsity.includes("clean white double frame") && !pVarsity.includes("distressed white grunge frame") && pVarsity.includes("letter for letter"), "C: Varsity — collegiate block lettering + the clean double frame, the locks intact");
    await mkAvatar("vintage");
    const pVintage = up.prompts[up.prompts.length - 1];
    assert(pVintage.includes("pencil-sketch avatar") && pVintage.includes("chunky dimensional graffiti lettering") && pVintage.includes("NO frame and NO border") && pVintage.includes("letter for letter"), "C: Vintage — pencil-sketch scene, chunky dimensional graffiti lettering, open edges (no frame), the locks intact");
    for (const [nm, p] of [["Ombré", pOmbre], ["Varsity", pVarsity], ["Vintage", pVintage]])
      assert(p.includes("keep the exact pose, sport, action, uniform and uniform colors") && p.includes("the same instant, not a similar play"), `C: ${nm} keeps the R221 composition lock — same moment, same pose, restyled only`);
    // Pink lands on the order record like every other color.
    const mk = await J("/api/highlights", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Pink Play", sport: "baseball", playerName: "Testkid", jersey: "13", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true" }) });
    const pid = mk.body.id;
    await J(`/api/highlights/${pid}/status`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": "owner-257" }, body: JSON.stringify({ status: "approved" }) });
    const rPink = await J("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: pid, customName: "Testkid", jersey: "13", backText: "name", apparel: "hoodie", side: "back", imageStyle: "avatar", colorway: "Black", size: "YM", guardianName: "Pat", guardianEmail: "pat@example.com", image: PNG, designStyle: "varsity", letteringColor: "Pink" }) });
    assert(rPink.status === 201, "C: an order with Pink lettering lands");
    const list = await J("/api/owner/hype-frames", { headers: { "x-owner-token": "owner-257" } });
    const oPink = list.body.requests.find((q) => q.id === rPink.body.id);
    assert(oPink && oPink.lettering_color === "Pink" && oPink.design_style === "varsity", `C: the stored order carries lettering_color Pink + design_style varsity (${oPink && oPink.lettering_color}/${oPink && oPink.design_style})`);
  } finally { child.kill("SIGKILL"); up.stub.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}

console.log(`\ntest-r257 (A–C): ${oks} ok, ${failures} failed so far`);

/* ================= D. Chromium — the avatar lifecycle, real taps ================= */
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "D: the headless Chromium shell is available");
// The generation upstream: answers like the real one (a
// design per prompt), slowly enough to observe the lifecycle,
// in a different color per style so a restyle is visible in
// the bytes themselves.
const stubD = { calls: 0, failNext: 0, prompts: [] };
const stubDServer = http.createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const body = Buffer.concat(chunks).toString("latin1");
    const m = body.match(/name="prompt"\r\n\r\n([\s\S]*?)\r\n--/);
    const prompt = m ? Buffer.from(m[1], "latin1").toString("utf8") : "";
    stubD.calls++; stubD.prompts.push(prompt);
    setTimeout(() => {
      if (stubD.failNext > 0) { stubD.failNext--; res.writeHead(500, { "content-type": "application/json" }); res.end(JSON.stringify({ error: { message: "stub failure" } })); return; }
      const b64 = prompt.includes("collegiate block lettering") ? DESIGN_CYAN
        : prompt.includes("pencil-sketch") ? DESIGN_GREEN
        : prompt.includes("ombré") ? DESIGN_ORANGE : DESIGN_MAGENTA;
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ data: [{ b64_json: b64 }] }));
    }, 1200);
  });
});
await new Promise((r) => stubDServer.listen(8964, r));
function buildFixtureD(dir) {
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  const src = new DatabaseSync(path.join(BACKUP, "highlighthype.db"), { readOnly: true });
  const rows = {};
  for (const id of [71, 75]) {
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
  for (const id of [71, 75]) { const r = rows[id]; ins.run(...cols.map((c) => r[c])); }
  db.close();
}
{
  const dirD = fs.mkdtempSync("/tmp/hh-r257d-");
  const bootD = async () => {
    const child = spawn(process.execPath, ["server.js"], {
      cwd: ROOT,
      env: { ...process.env, PORT: "8963", DATA_DIR: dirD, OPENAI_API_KEY: "test-key-257", AI_VISION_API_KEY: "", HF_AVATAR_BASE_URL: "http://127.0.0.1:8964", HF_AVATAR_MODEL: "gpt-image-2", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
      stdio: "ignore",
    });
    for (let i = 0; i < 80; i++) { try { const r = await fetch("http://127.0.0.1:8963/api/health"); if (r.ok) return child; } catch {} await wait(250); }
    child.kill("SIGKILL"); throw new Error("FAIL: the §D fixture server did not boot");
  };
  let child = await bootD();
  child.kill("SIGKILL"); await wait(400);
  buildFixtureD(dirD);
  child = await bootD();
  const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  const settled = async (page, timeout = 120000) => {
    const t0 = Date.now();
    for (;;) {
      const s = await page.evaluate(() => ({ applied: hfState.avatarApplied206, busy: hfState.avatarBusy206, data: (hfState.avatarDataUrl206 || "").length, printIs: hfState.printDataUrl === hfState.avatarDataUrl206 && !!hfState.avatarDataUrl206 }));
      if (s.applied && !s.busy && s.printIs) {
        const c = stubD.calls;
        await page.waitForTimeout(2600);
        const s2 = await page.evaluate(() => ({ applied: hfState.avatarApplied206, busy: hfState.avatarBusy206 }));
        if (s2.applied && !s2.busy && stubD.calls === c) return true;
      }
      if (Date.now() - t0 > timeout) return false;
      await page.waitForTimeout(500);
    }
  };
  try {
    const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
    try {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IPHONE_UA });
      const page = await ctx.newPage();
      await page.addInitScript(() => { try { localStorage.setItem("hh_a2hs_dismissed161", "1"); } catch {} });
      page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 160)));
      await page.goto("http://127.0.0.1:8963/", { waitUntil: "load", timeout: 60000 });
      await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
      // →267 harness adaptation (Emil 2026-11-29): the film intro now greets EVERY plain landing, so §D dismisses it here, as a visitor would (the Round 265 pattern — window.closeIntro265). No assertion changes. §D was the one suite still relying on reaching its clicks only after the 32s film ended on its own — a race the every-visit intro exposes.
      await page.evaluate(() => { if (typeof window.closeIntro265 === "function") window.closeIntro265(); });
      await page.evaluate(() => window.openHypeFrame(71));
      await page.waitForFunction(() => { const s = document.querySelector("#hfStudio"); return !!s && s.offsetParent !== null; }, null, { timeout: 20000 });
      // Round 258 REMOVED-BY-SPEC (Emil 2026-11-28 19:15/19:17):
      // R257's §D drove the in-studio avatar lifecycle end to
      // end (the default, the auto-start, the paint, the cache,
      // the style remakes, the failure + retry). Studio v3
      // removes ALL of it from the customer studio — the studio
      // is a configurator over generic samples, and generation
      // happens backstage after an order (covered by test-r258
      // §C/§D through the owner generate-proof path; the maker
      // itself stays pinned by §C above). What §D still proves
      // on this fixture: the v3 entry, the no-generation rule,
      // Pink's layered contract, the compact rhythm, Review.
      const entryStyle = await page.evaluate(() => hfState.imageStyle);
      assert(entryStyle === "photo", `D: Round 258 — the studio opens on the composed/sample path (imageStyle = ${entryStyle}); the R257 avatar default is removed by spec`);
      await page.waitForFunction(() => hfState.frozen && !!hfState.printDataUrl, null, { timeout: 30000 });
      await page.waitForTimeout(3000);
      const noGen = await page.evaluate(() => ({ busy: hfState.avatarBusy206, applied: hfState.avatarApplied206, pills: !!document.querySelector("#hfImageStyles"), avatarCard: !!document.querySelector("#hfAvatarCard244") }));
      assert(stubD.calls === 0 && !noGen.busy && !noGen.applied, "D: NO generation runs in the v3 studio — the upstream is never called on entry");
      assert(!noGen.pills && !noGen.avatarCard, "D: the artwork pills + maker card are not in the studio's DOM");
      const paint = await page.evaluate(() => { const img = document.querySelector("#hfGarmentImg206"); return { src: img.getAttribute("src") || "", nat: img.naturalWidth, composed: hfState.printDataUrl === hfState.composedPrint256 && !!hfState.composedPrint256 }; });
      assert(paint.composed && paint.src === "/hf-sample-hoodie-brush279-blue.jpg?v=284" && paint.nat > 0, "D: the garment preview paints the composed sample design (the layered path), decoded — →262 REMOVED-BY-SPEC (Emil 2026-11-28: studio images = fixed mockup samples): the design still composes in state; the stage shows the fixed Kameron sample, decoded — →264 REMOVED-BY-SPEC (Emil 2026-11-29: the stage follows the style pick): the stage shows the preselected Brush style's supplied hoodie, decoded — →279 REMOVED-BY-SPEC (Emil 2026-11-30: the stage follows the lettering color): the sample is the current (style, color) — this harness picks neither, so the default Brush hoodie in flat Blue");
      // Pink on the composed path: swatch present, recolors the
      // overlay, the art layer byte-identical. (R257's Item 3
      // paint contract, carried on the path v3 keeps.)
      const pinkSwatches = await page.evaluate(() => [...document.querySelectorAll("#hfLetters256 [data-hf-letter256]")].map((b) => b.dataset.hfLetter256));
      assert(JSON.stringify(pinkSwatches) === JSON.stringify(["White", "Black", "Blue", "Red", "Green", "Gold", "Purple", "Pink"]), `D: the swatch row is the eight colors, Pink last (${pinkSwatches.join(",")})`);
      const artBeforePink = await page.evaluate(() => hfState.artDataUrl256);
      const printBeforePink = await page.evaluate(() => hfState.printDataUrl);
      await page.locator('#hfLetters256 [data-hf-letter256="Pink"]').click();
      await page.waitForFunction((p) => hfState.printDataUrl && hfState.printDataUrl !== p, printBeforePink, { timeout: 15000 });
      const pinkState = await page.evaluate((art) => ({ letter: hfState.letter256, artSame: hfState.artDataUrl256 === art, printChanged: hfState.printDataUrl !== "", pressed: document.querySelector('#hfLetters256 [data-hf-letter256="Pink"]').getAttribute("aria-pressed") }), artBeforePink);
      assert(pinkState.letter === "Pink" && pinkState.artSame && pinkState.printChanged && pinkState.pressed === "true", "D: Pink recolors the preview's text layer (artwork byte-identical) — →260: the chip's pressed state replaces the deleted summary — →262 REMOVED-BY-SPEC: the recolor lands in the composed print (the fill-level proof is §B1); the configurator stage is the fixed sample and carries no overlay");
      await page.locator('#hfSizes [data-hf-size="YM"]').click();
      const sizeState = await page.evaluate(() => hfState.size);
      assert(sizeState === "YM", "D: the size tap lands (the shared studio wiring runs without a player — the R258 wiring fix)");
      // The compact rhythm, measured: two internal boundaries.
      const gaps = await page.evaluate(() => {
        const box = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY }; };
        return { styleLetter: box('[data-hf-step256="letter"]').top - box('[data-hf-step256="style"]').bottom, buyReview: box(".hf-pane-foot260").top - box('[data-hf-step256="size"]').bottom };
      });
      assert(gaps.styleLetter === 0 && gaps.buyReview === 0, `D: →260: the pane is ONE card — its steps and its foot sit flush, hairline-divided (style→letter ${gaps.styleLetter}, size→foot ${gaps.buyReview}); the R257 stacked 12px rhythm is removed by spec with the mockup screen — →280: the measured pair is style→letter (color stands at step 2 now; was style→pers)`);
      // Review: the Lettering row reads Pink; the proof paints.
      await page.locator("#hfReviewBtn215").click();
      await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
      const review = await page.evaluate(() => ({ letter: document.querySelector("#hfReviewLetter256").textContent, proofNat: document.querySelector("#hfReviewImg206").naturalWidth }));
      assert(review.letter === "Pink", "D: the Review 'Lettering' row reads Pink");
      assert(review.proofNat > 0, "D: the Review proof paints the design — →286 REMOVED-BY-SPEC (Emil 2026-11-30: Review proofs carry over the configurator selections): the proof now paints on the garment img as the (style, lettering color) sample; the print layer stands down, so proofNat reads #hfReviewImg206 (the print element's naturalWidth is 0 by design)");
      // A second play opens the same configurator — still no
      // generation anywhere.
      await page.evaluate(() => window.openHypeFrame(75));
      await page.waitForFunction(() => hfState.frozen && !!hfState.printDataUrl, null, { timeout: 30000 });
      await page.waitForTimeout(1500);
      assert(stubD.calls === 0, "D: a second play's studio also generates nothing — the configurator is samples all the way down");
    } finally { await browser.close(); }
  } finally { child.kill("SIGKILL"); stubDServer.close(); fs.rmSync(dirD, { recursive: true, force: true }); }
}

console.log(`\ntest-r257: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

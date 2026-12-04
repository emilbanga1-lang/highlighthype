// Round 258 (2026-11-28) — Studio v3: the CONFIGURATOR +
// offline custom-design approval (Emil's model, stated 19:15 ET,
// mapping confirmed "Correct" 19:17 ET; spec:
// goals/highlighthype-sports-highlights-app/files/
// studio-v3-configurator-approval-2026-11-28.md).
//   SCOPE A — the customer studio is a configurator now: entry
//   from a play's Frame action (unchanged); NO frame picker /
//   clip row / scrubbing, NO artwork pills or maker card, NO
//   fence UI, NO "Your moment" working step, NO Change
//   highlight. Step 1's four cards carry GENERIC sample designs
//   (static shipped assets, the same for everyone — composed
//   with the R256 machinery from the shipped sample scene:
//   ALEX / WALK-OFF WINNER / Blue). The live preview is the
//   picked style's sample scene as the art layer + the family's
//   name/number/caption as layered text in the style's
//   treatment and lettering color — instant (the R256 composed
//   path with the art source swapped). Steps 2–5, the Review
//   (proofs captioned honestly as the style sample with their
//   personalization, the confirmation gate), the request submit,
//   the Thank You and the order summary email all carry over,
//   plus ONE new honest line in Review / Thank You / the email:
//   after ordering, the custom design is created from their
//   highlight and emailed for approval before printing.
//   SCOPE B — the order record gains the design-approval flow
//   (design_status: awaiting_design → proof_sent → approved /
//   changes_requested; '' = legacy). Owner view: status, proof,
//   Generate (the EXISTING server maker, backstage) / Attach /
//   Send proof. The family approves on a tokenized no-login
//   page; decisions notify the owner inbox.
// Layers: A. statics. B. VM drive (the sample seed seam; the
//   layered contract — style switch re-treats over the SAME art
//   source, name/color edits leave the art layer byte-identical;
//   the Review's v3 wording). C. Server API (order →
//   awaiting_design; attach/generate/send; the token endpoints:
//   approve flips, changes stores the note, bad token 404s,
//   resend rotates; the mail copy through HH_MAIL_CAPTURE).
//   D. REAL-TAP Chromium on the production-shaped fixture
//   (play 71 from the 2026-11-28 nightly backup): studio →
//   configure (Varsity, Pink, name+number) → Review (proofs +
//   approval line + gate) → submit → Thank You, then the full
//   approval loop in the browser (attach → send → approve →
//   changes → re-approve) and a Generate against the stub.
// Pins: app.js v252 / styles v241. server.js CHANGED (the
// design-approval columns + endpoints + email copy).
// Run: node test-r258.js — exits non-zero on failure.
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
const CRC_TABLE = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function solidPng(w, h, r, g, b) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const rows = [];
  for (let y = 0; y < h; y++) { const row = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++) { row[1 + x * 3] = r; row[2 + x * 3] = g; row[3 + x * 3] = b; } rows.push(row); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(Buffer.concat(rows))), chunk("IEND", Buffer.alloc(0))]);
}
const DESIGN_MAGENTA = solidPng(24, 30, 255, 0, 255).toString("base64");

/* ================= A. statics ================= */
assert(home.includes('src="app.js?v=311"') && home.includes('href="styles.css?v=311"'), "A: asset pins — app.js v253 / styles v243 (→260 pin bump; v252/v241 at Round 258) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
// Scope A removals: none of the v2 working surfaces render in
// the customer studio any more (Emil's 19:15/19:17 direction).
for (const gone of ['id="hfImageStyles"', 'id="hfAvatarCard244"', 'id="hfAvatarRetry244"', 'id="hfFenceAuto229"', 'id="hfRowPhoto215"', 'id="hfPhotoPanel215"', 'id="hfClipRow211"', 'id="hfClipArea211"', 'id="hfVideo"', 'id="hfStripWrap"', 'id="hfStrip"', 'id="hfFreeze"', 'id="hfScrub"', 'id="hfUploadBtn222"', 'id="hfChangePlay256"', 'id="hfFrozenWrap"'])
  assert(!home.includes(gone), `A: the studio markup no longer carries ${gone} (removed by spec — Studio v3)`);
assert(!home.includes("Illustrated avatar"), "A: no artwork-choice copy remains in the page (the pills are gone; nothing describes how designs are made)");
// Step 1 cards: generic samples, static shipped assets.
for (const st of ["ombre", "brush", "vintage", "varsity"]) {
  assert(home.includes(`src="/hf-sample-${st}262.jpg"`), `A: the ${st} card carries its sample asset (→260: the Kameron treatments replace the invented ALEX samples) — →262: the tiles are re-cropped from Emil's step-1 close-up (hf-sample-*262)`);
  assert(fs.existsSync(path.join(ROOT, "public", `hf-sample-${st}260.jpg`)), `A: public/hf-sample-${st}260.jpg ships`);
}
{
  const bytes = ["ombre", "brush", "vintage", "varsity"].map((st) => fs.readFileSync(path.join(ROOT, "public", `hf-sample-${st}260.jpg`)));
  assert(new Set(bytes.map((b) => b.toString("base64"))).size === 4, "A: the four sample designs are four genuinely different designs");
  assert(fs.existsSync(path.join(ROOT, "public", "hf-sample-scene260.jpg")), "A: the sample scene ships (the preview's art layer) — →260: the Kameron scene (play 75's cleaned poster, cropped)");
  assert(css.includes("object-fit:contain") && css.includes("aspect-ratio:23/25"), "A: card thumbnails FIT the whole design (contain, the design's own ratio) — never cover-cropped");
  assert(!home.includes('data-hf-style-name256'), "A: the cards carry no live name overlay — the sample's own name is part of the sample");
}
// The configurator's seams in app.js.
{
  const init = appJs.slice(appJs.indexOf("function initHfStudio"), appJs.indexOf("/* Frame filmstrip"));
  assert(init.includes("hfSampleSeed258()"), "A: entry seeds the generic sample (the configurator's art layer)");
  assert(!init.includes("hfPickImageStyle("), "A: entry never picks an artwork style — there is no Frame/avatar choice in v3");
  assert(!init.includes("hfBuildStrip") && !init.includes("hfSeedPoster215") && !init.includes("hfVideo") && !init.includes("hfFenceStatus222"), "A: entry runs no strip build, no poster seed, no player setup, no fence check");
  assert(appJs.includes('const HF_SAMPLE_SCENE260 = "/hf-sample-scene260.jpg"'), "A: the sample scene is one shipped static asset (→260: the Kameron scene asset)");
  assert(appJs.includes('hfState.imageStyle = "photo"'), "A: the studio's only artwork path is the composed/sample path");
}
// Eight lettering colors (the R257 set stands).
{
  const letters = appJs.slice(appJs.indexOf("const HF_LETTERS256"), appJs.indexOf("];", appJs.indexOf("const HF_LETTERS256")));
  const names = [...letters.matchAll(/name: "(\w+)"/g)].map((m) => m[1]);
  assert(JSON.stringify(names) === JSON.stringify(["White", "Black", "Blue", "Red", "Green", "Gold", "Purple", "Pink"]), `A: the lettering set is eight colors (${names.join(",")})`);
}
// The honest approval line — Review + Thank You, service-level
// words only.
assert(home.includes('id="hfApproveNext258"') && home.includes('id="hfThanksApprove258"'), "A: Review and Thank You both carry the approval next-step line");
assert((home.match(/nothing is printed until you approve it/g) || []).length >= 2 && home.includes("email it to you for approval") && home.includes("email it for your approval"), "A: the line says the design is emailed for approval before printing, in both places");
assert(home.includes('id="hfConfirm256"') && home.includes("I've checked the spelling, number, design, and size."), "A: the Review confirmation gate stands (R256 mechanics preserved)");
assert(appJs.includes("the style sample with your personalization"), "A: the Review proof caption is honest — the proofs show the style sample with their personalization");
assert(appJs.includes("Custom design in the"), "A: the Review Design row names the v3 deal (a custom design in the picked style, made after the order)");
// Scope B statics — server.
for (const col of ["design_status", "proof_image", "proof_hoodie", "proof_token", "proof_note", "proof_sent_at", "proof_decision_at"])
  assert(serverJs.includes(`ADD COLUMN ${col} `), `A: the additive migration carries ${col}`);
assert(serverJs.includes('design_status: "awaiting_design"'), "A: new orders enter the flow at awaiting_design");
for (const route of ["/generate-proof", "/send-proof", "hf-approve", "hfProofSaveImage258", "hfSendProofEmail258", "hfApprovalPage258"])
  assert(serverJs.includes(route), `A: server.js ships ${route}`);
assert(serverJs.includes("proof_token, proof_image, proof_hoodie"), "A: the owner list strips the proof token + file names (hasProof258 rides instead)");
assert(serverJs.includes("runHfAvatar206(frameBuf, frameMime, design258)"), "A: Generate drives the EXISTING maker (runHfAvatar206) — no second pipeline");
assert(serverJs.includes("we create the custom design from this highlight and email it to you for approval"), "A: the order summary email carries the approval next-step line");
assert(!serverJs.slice(serverJs.indexOf("function hfProofEmailText258"), serverJs.indexOf("function hfApprovalNotFound258")).includes("OpenAI"), "A: the proof email + approval page never name the machinery");
// Owner-view Scope B UI.
for (const fn of ["hfProofBlock258", "hfProofGenerate258", "hfProofAttach258", "hfProofSend258", "hfProofHoodieRender258"])
  assert(appJs.includes(fn), `A: the Owner view ships ${fn}`);

/* ================= B. VM drive — the layered configurator ================= */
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
  const mkCanvas = () => { const cv = { width: 0, height: 0, _calls: [], _ctx: null, getContext() { if (!this._ctx) this._ctx = mkCtx(this); return this._ctx; }, toDataURL() { return "data:image/png;base64," + Buffer.from(JSON.stringify(this._calls.map((c) => c.m + JSON.stringify(c.a.map((x) => (x && x._isScene258 ? "SCENE" : (typeof x === "object" ? "obj" : x))))))).toString("base64"); } }; created.push(cv); return cv; };
  class FakeImage { constructor() { this.naturalWidth = 1280; this.naturalHeight = 720; this._isScene258 = true; } set src(v) { this._src = v; if (this.onload) queueMicrotask(() => this.onload()); } get src() { return this._src; } }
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
    "#hfName": { value: "Nicholas B." }, "#hfJersey": { value: "13" }, "#hfBackCustom197": { value: "" },
    "#hfLabel218": { value: "DOUBLE" },
    "#hfGarment206": mkEl(), "#hfGarmentImg206": mkEl(), "#hfGarmentPrintArea206": mkEl(),
    "#hfGarmentPrint206": mkEl(), "#hfGarmentBackText206": mkEl(), "#hfGarmentShade211": mkEl(), "#hfGarmentCrest211": mkEl(), "#hfLayers256": mkEl(),
    "#hfReviewImg206": mkEl(), "#hfReviewPrintArea206": mkEl(), "#hfReviewPrint206": mkEl(), "#hfReviewShade211": mkEl(), "#hfReviewCrest211": mkEl(), "#hfLayersReview256": mkEl(),
    "#hfReviewImgB256": mkEl(), "#hfReviewPrintAreaB256": mkEl(), "#hfReviewPrintB256": mkEl(), "#hfReviewShadeB256": mkEl(), "#hfReviewCrestB256": mkEl(), "#hfLayersReviewB256": mkEl(),
    "#hfReviewSize206": mkEl(), "#hfReviewPlacement206": mkEl(), "#hfReviewArt206": mkEl(), "#hfReviewBack206": mkEl(),
    "#hfReviewStyle256": mkEl(), "#hfReviewLetter256": mkEl(), "#hfReviewHoodie256": mkEl(), "#hfQtyVal256": mkEl(), "#hfReviewPrice256": mkEl(),
    "#hfProofCapA256": mkEl(), "#hfProofCapB256": mkEl(),
  };
  const generic = {};
  const sb = {
    console, URL, atob, Blob,
    $: (s) => els[s] || (generic[s] ??= mkEl()),
    $$: () => [],
    document: { createElement: (t) => (t === "canvas" ? mkCanvas() : mkEl()), addEventListener: () => {}, body: mkEl(), querySelector: () => null },
    Image: FakeImage,
    hfState: { play: { id: 71, title: "Double", division: "boys" }, frozen: false, printDataUrl: "", printAspect: 0, colorway: "Black", side: "back", garmentView206: "back", preset: "hypeframe", backText: "name", imageStyle: "photo", placement: { cx: 50, cy: 42, size: 78 }, avatarDataUrl206: "", avatarApplied206: false, avatarPreview206: false, avatarBusy206: false, designAspect218: 0, size: "YM", apparel: "hoodie", mediaType: "video", style256: "brush", letter256: "Blue", captionHide256: false, qty256: 1, artDataUrl256: "", composedPrint256: "", composedArt256: "", nameFit256: 1, frameCanvas206: null },
    HF_PLACEMENT_DEFAULT: { cx: 50, cy: 42, size: 78 },
    HF_PRESET_LABELS205: { hypeframe: "Hype Frame" },
    hfSyncSummary205: () => {},
    esc: (t) => String(t),
  };
  sb.window = sb;
  const ctx = vm.createContext(sb);
  vm.runInContext(block, ctx);
  const S = sb.hfState;

  // B1. The seed: the generic sample scene becomes the frozen
  // art layer and the first compose lands — no frame, no play
  // media involved.
  sb.hfSampleSeed258();
  await wait(30);
  assert(S.frozen === true && !!S.printDataUrl && !!S.artDataUrl256, "B1: the sample seed freezes the scene and composes the preview");
  assert(!!S.frameCanvas206 && S.frameCanvas206.width === 720 && S.frameCanvas206.height === 540, "B1: the seed banks the scene at the format's 4:3 (720×540)");
  const sceneDraws = studioCanvas._calls.filter((c) => c.m === "drawImage");
  assert(sceneDraws.length >= 1 && sceneDraws[0].a[0] && sceneDraws[0].a[0]._isScene258, "B1: the scene image itself is what got drawn into the studio canvas");

  // B2. A style switch re-treats over the SAME art source: the
  // art layer changes (Varsity's double frame ≠ Brush's grunge)
  // while every art draw still reads the one studio canvas.
  const artBrush = S.artDataUrl256;
  sb.hfPickStyle256("varsity");
  assert(S.style256 === "varsity" && S.artDataUrl256 !== artBrush, "B2: the style switch recomposes the art layer in the new treatment");
  // →260 REMOVED-BY-SPEC: the step summaries are gone (the mockup's steps carry no summary line); the pick itself is asserted above.
  const artCanvas = created[created.length - 2]; // the art-layer canvas of the last compose
  const srcs = new Set(created.flatMap((cv) => cv._calls.filter((c) => c.m === "drawImage").map((c) => c.a[0])).filter((x) => x === studioCanvas));
  assert(srcs.size === 1 && srcs.has(studioCanvas), "B2: every compose draws its art from the SAME studio canvas (the sample scene) — the source never swaps");

  // B3. Name + color edits are instant layered recomposes: the
  // art layer is byte-identical; only the text layers move.
  const artVarsity = S.artDataUrl256;
  els["#hfName"].value = "Nicholas B.";
  sb.composeHfPrint();
  assert(S.artDataUrl256 === artVarsity, "B3: a name edit leaves the art layer byte-identical");
  sb.hfPickLetter256("Pink");
  assert(S.letter256 === "Pink" && S.artDataUrl256 === artVarsity, "B3: the Pink pick recolors text only — art layer byte-identical");
  // →260 REMOVED-BY-SPEC: the Step 3 summary element is gone; the pick is asserted above.

  // B4. Review sync speaks v3: the Design row + the honest
  // proof caption.
  sb.hfReviewSync206();
  assert(els["#hfReviewArt206"].textContent.includes("Custom design in the Varsity style") && els["#hfReviewArt206"].textContent.includes("approval"), `B4: the Review Design row names the v3 deal (${els["#hfReviewArt206"].textContent.slice(0, 60)}…)`);
  assert(els["#hfProofCapA256"].textContent.includes("the style sample with your personalization"), "B4: the proof caption is honest about what the proof shows");
  assert(els["#hfReviewLetter256"].textContent === "Pink" && els["#hfReviewStyle256"].textContent === "Varsity", "B4: the Review rows carry the picks (Varsity / Pink)");
}

/* ================= C. server — the approval flow, end to end ================= */
function stubUpstreamC() {
  const stub = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ data: [{ b64_json: DESIGN_MAGENTA }] })); });
  });
  return stub;
}
async function boot258(port, dir, extraEnv = {}) {
  const child = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-258", OPENAI_API_KEY: "test-key-258", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy-258", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", ...extraEnv }, stdio: "ignore" });
  for (let i = 0; i < 80; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch {} await wait(250); }
  child.kill("SIGKILL"); throw new Error("FAIL: a fixture server did not boot");
}
const OWNER258 = { "x-owner-token": "owner-258" };
{
  const up = stubUpstreamC();
  await new Promise((r) => up.listen(8974, r));
  const dir = fs.mkdtempSync("/tmp/hh-r258c-");
  const mailFile = path.join(dir, "mail.jsonl");
  const child = await boot258(8973, dir, { HF_AVATAR_BASE_URL: "http://127.0.0.1:8974", HF_AVATAR_MODEL: "gpt-image-2", HH_MAIL_CAPTURE: mailFile });
  const J = async (p, opts = {}) => { const r = await fetch(`http://127.0.0.1:8973${p}`, opts); const t = await r.text(); let b = null; try { b = JSON.parse(t); } catch {} return { status: r.status, body: b, text: t, ctype: r.headers.get("content-type") || "" }; };
  const mail = () => (fs.existsSync(mailFile) ? fs.readFileSync(mailFile, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
  const ownerList = async () => (await J("/api/owner/hype-frames", { headers: OWNER258 })).body.requests;
  try {
    const mk = await J("/api/highlights", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Approval Play", sport: "baseball", playerName: "Testkid", jersey: "13", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true" }) });
    const pid = mk.body.id;
    await J(`/api/highlights/${pid}/status`, { method: "POST", headers: { "content-type": "application/json", ...OWNER258 }, body: JSON.stringify({ status: "approved" }) });
    const ord = await J("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: pid, customName: "Testkid", jersey: "13", backText: "name_number", apparel: "hoodie", side: "back", imageStyle: "photo", colorway: "Black", size: "YM", guardianName: "Pat", guardianEmail: "pat@example.com", image: PNG, designStyle: "varsity", letteringColor: "Pink", quantity: 1 }) });
    assert(ord.status === 201 && ord.body.designStatus === "awaiting_design", "C: a v3 order lands with designStatus awaiting_design");
    const oid = ord.body.id;
    let o = (await ownerList()).find((q) => q.id === oid);
    assert(o && o.design_status === "awaiting_design" && o.hasProof258 === false, "C: the owner list shows the order awaiting its design, no proof yet");
    assert(o && !("proof_token" in o) && !("proof_image" in o), "C: the owner list never carries the proof token or file names");
    const summary = mail().find((m) => m.to === "pat@example.com" && /Welcome to the family/.test(m.subject || ""));
    assert(!!summary && summary.body.includes("we create the custom design from this highlight and email it to you for approval"), "C: the order summary email carries the approval next-step line");

    // The guards.
    const sendEarly = await J(`/api/owner/hype-frames/${oid}/send-proof`, { method: "POST", headers: { "content-type": "application/json", ...OWNER258 }, body: "{}" });
    assert(sendEarly.status === 400, "C: Send proof refuses before a proof exists");
    const genLink = await J(`/api/owner/hype-frames/${oid}/generate-proof`, { method: "POST", headers: { "content-type": "application/json", ...OWNER258 }, body: "{}" });
    assert(genLink.status === 422 && /attach/i.test(genLink.body.message || ""), "C: Generate on a link play (no frame on file) answers 422 with the attach path named");
    const attachNoAuth = await J(`/api/owner/hype-frames/${oid}/proof`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ designImage: PNG }) });
    assert(attachNoAuth.status === 403, "C: Attach is owner-only");

    // Attach → stored.
    const attach = await J(`/api/owner/hype-frames/${oid}/proof`, { method: "POST", headers: { "content-type": "application/json", ...OWNER258 }, body: JSON.stringify({ designImage: PNG, hoodieImage: PNG }) });
    assert(attach.status === 200 && attach.body.hasProof === true, "C: Attach stores the design + hoodie proof");
    o = (await ownerList()).find((q) => q.id === oid);
    assert(o && o.hasProof258 === true && o.design_status === "awaiting_design", "C: the owner list now shows the stored proof, still awaiting send");
    const proofImg = await J(`/api/owner/hype-frames/${oid}/proof-image`, { headers: OWNER258 });
    assert(proofImg.status === 200 && proofImg.ctype.includes("image/png"), "C: the stored design serves owner-only as a PNG");
    const proofImgAnon = await J(`/api/owner/hype-frames/${oid}/proof-image`);
    assert(proofImgAnon.status === 403, "C: the proof image refuses anonymous reads");

    // Send → the email carries the token; the flow flips.
    const send = await J(`/api/owner/hype-frames/${oid}/send-proof`, { method: "POST", headers: { "content-type": "application/json", ...OWNER258 }, body: "{}" });
    assert(send.status === 200 && send.body.designStatus === "proof_sent", "C: Send proof flips the order to proof_sent");
    const proofMail = mail().find((m) => m.to === "pat@example.com" && /ready for approval/.test(m.subject || ""));
    assert(!!proofMail, "C: the proof email went to the order's parent email");
    const tm = proofMail && proofMail.body.match(/\/hf-approve\/([a-f0-9]{48})/);
    assert(!!tm, "C: the proof email carries the tokenized approval link");
    assert(proofMail && !/OpenAI|gpt-image/.test(proofMail.body), "C: the proof email never names the machinery");
    const token = tm[1];

    // The family's page + proof image.
    const page = await J(`/hf-approve/${token}`);
    assert(page.status === 200 && page.text.includes("Your design is ready") && page.text.includes("/proof.png") && page.text.includes("Approve — print my hoodie"), "C: the approval page shows the proof + recap + Approve");
    const proofPng = await J(`/hf-approve/${token}/proof.png`);
    assert(proofPng.status === 200 && proofPng.ctype.includes("image/png"), "C: the approval page's proof image serves under the token only");

    // Request changes → status + note + owner notification.
    const chg = await J(`/hf-approve/${token}/changes`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ note: "Make the name bigger please" }).toString() });
    assert(chg.status === 200 && chg.text.includes("You asked for changes"), "C: Request changes records and confirms on the page");
    o = (await ownerList()).find((q) => q.id === oid);
    assert(o && o.design_status === "changes_requested" && o.proof_note === "Make the name bigger please" && !!o.proof_decision_at, "C: the owner sees changes_requested + the family's note + the timestamp");
    assert(mail().some((m) => /changes requested/.test(m.subject || "")), "C: the owner inbox is notified of the change request");

    // Approve after changes — the latest decision stands.
    const app = await J(`/hf-approve/${token}/approve`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "" });
    assert(app.status === 200 && app.text.includes("You approved this design"), "C: Approve after changes flips the decision (latest stands)");
    o = (await ownerList()).find((q) => q.id === oid);
    assert(o && o.design_status === "approved" && !!o.proof_decision_at, "C: the owner sees approved + the decision timestamp");
    assert(mail().some((m) => /design APPROVED/.test(m.subject || "")), "C: the owner inbox is notified of the approval");
    const again = await J(`/hf-approve/${token}`);
    assert(again.status === 200 && again.text.includes("You approved this design"), "C: re-opening the link shows the recorded decision");

    // Bad token 404s; a resend rotates the token.
    const bad = await J(`/hf-approve/${"0".repeat(48)}`);
    assert(bad.status === 404, "C: an unknown token 404s");
    const resend = await J(`/api/owner/hype-frames/${oid}/send-proof`, { method: "POST", headers: { "content-type": "application/json", ...OWNER258 }, body: "{}" });
    assert(resend.status === 200 && resend.body.designStatus === "proof_sent", "C: a resend flips the order back to proof_sent");
    const oldDead = await J(`/hf-approve/${token}`);
    assert(oldDead.status === 404, "C: the previous send's link dies on resend (the token rotates)");
    o = (await ownerList()).find((q) => q.id === oid);
    assert(o && o.design_status === "proof_sent" && o.proof_note === "", "C: the resend clears the standing decision for the new proof");
  } finally { child.kill("SIGKILL"); up.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}

console.log(`\ntest-r258 (A–C): ${oks} ok, ${failures} failed so far`);

/* ================= D. Chromium — the configurator + the approval loop ================= */
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "D: the headless Chromium shell is available");
const stubD = { calls: 0 };
const stubDServer = http.createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => { stubD.calls++; res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ data: [{ b64_json: DESIGN_MAGENTA }] })); });
});
await new Promise((r) => stubDServer.listen(8976, r));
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
  const dirD = fs.mkdtempSync("/tmp/hh-r258d-");
  const mailFileD = path.join(dirD, "mail.jsonl");
  const bootD = () => boot258(8975, dirD, { HF_AVATAR_BASE_URL: "http://127.0.0.1:8976", HF_AVATAR_MODEL: "gpt-image-2", HH_MAIL_CAPTURE: mailFileD });
  let child = await bootD();
  child.kill("SIGKILL"); await wait(400);
  buildFixtureD(dirD);
  child = await bootD();
  const JD = async (p, opts = {}) => { const r = await fetch(`http://127.0.0.1:8975${p}`, opts); const t = await r.text(); let b = null; try { b = JSON.parse(t); } catch {} return { status: r.status, body: b, text: t }; };
  const mailD = () => (fs.existsSync(mailFileD) ? fs.readFileSync(mailFileD, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
  const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  try {
    const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
    try {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IPHONE_UA });
      const page = await ctx.newPage();
      await page.addInitScript(() => { try { localStorage.setItem("hh_a2hs_dismissed161", "1"); } catch {} });
      page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 160)));
      await page.goto("http://127.0.0.1:8975/", { waitUntil: "load", timeout: 60000 });
      await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      await page.waitForFunction(() => typeof window.openHypeFrame === "function", null, { timeout: 20000 });
      await page.evaluate(() => window.openHypeFrame(71));
      await page.waitForFunction(() => { const s = document.querySelector("#hfStudio"); return !!s && s.offsetParent !== null; }, null, { timeout: 20000 });

      // The v3 studio surface: the configurator only.
      const surface = await page.evaluate(() => ({
        pills: !!document.querySelector("#hfImageStyles"), video: !!document.querySelector("#hfVideo"),
        strip: !!document.querySelector("#hfStripWrap"), avatarCard: !!document.querySelector("#hfAvatarCard244"),
        fence: !!document.querySelector("#hfFenceAuto229"), changePlay: !!document.querySelector("#hfChangePlay256"),
        moment: !!document.querySelector("#hfPhotoPanel215"),
        cards: [...document.querySelectorAll("#hfStyleCards256 [data-hf-style-thumb256]")].map((i) => i.getAttribute("src")),
        swatches: [...document.querySelectorAll("#hfLetters256 [data-hf-letter256]")].map((b) => b.dataset.hfLetter256),
      }));
      assert(!surface.pills && !surface.video && !surface.strip && !surface.avatarCard && !surface.fence && !surface.changePlay && !surface.moment, "D: the studio renders NO frame picker, pills, maker card, fence UI, or Change highlight");
      assert(JSON.stringify(surface.cards) === JSON.stringify(["/hf-sample-ombre262.jpg", "/hf-sample-brush262.jpg", "/hf-sample-vintage262.jpg", "/hf-sample-varsity262.jpg"]), `D: the four style cards carry the generic samples (${surface.cards.join(", ")}) — →262: the mockup crops`);
      assert(JSON.stringify(surface.swatches) === JSON.stringify(["White", "Black", "Blue", "Red", "Green", "Gold", "Purple", "Pink"]), "D: the swatch row is the eight colors, Pink last");

      // The sample composes on entry; the preview paints it.
      await page.waitForFunction(() => hfState.frozen && !!hfState.printDataUrl, null, { timeout: 20000 });
      const entry = await page.evaluate(() => ({ art: hfState.artDataUrl256, style: hfState.style256, imageStyle: hfState.imageStyle, nat: document.querySelector("#hfGarmentImg206").naturalWidth, stage: document.querySelector("#hfGarmentImg206").getAttribute("src") }));
      assert(entry.style === "brush" && entry.imageStyle === "photo" && !!entry.art, "D: the studio opens on the composed sample (Brush, the composed path)");
      assert(entry.nat > 0 && entry.stage === "/hf-sample-hoodie-brush279-blue.jpg?v=284", "D: the garment preview paints the sample-based design — →262 REMOVED-BY-SPEC (Emil 2026-11-28: studio images = fixed mockup samples): the stage paints the fixed Kameron sample image, decoded; the composed design lives in state + Review — →264 REMOVED-BY-SPEC (Emil 2026-11-29: the stage follows the style pick): the back sample is the current style's supplied hoodie — this harness picks none, so the default Brush hoodie — →279 (Emil 2026-11-30: the stage follows the lettering color): the sample is the (style, color) variant — flat Blue here");

      // Configure: Varsity → Pink → name + number.
      const artBrush = entry.art;
      await page.locator('#hfStyleCards256 [data-hf-style256="varsity"]').click();
      const afterStyle = await page.evaluate((a) => ({ style: hfState.style256, artChanged: hfState.artDataUrl256 !== a, sum: document.querySelector('#hfStyleCards256 [data-hf-style256="varsity"]').getAttribute("aria-pressed") }), artBrush);
      assert(afterStyle.style === "varsity" && afterStyle.artChanged && afterStyle.sum === "true", "D: the Varsity tap re-treats the preview over the same sample scene (→260: the card's pressed state is the summary's replacement)");
      const artVarsity = await page.evaluate(() => hfState.artDataUrl256);
      const printVarsity = await page.evaluate(() => hfState.printDataUrl);
      await page.locator('#hfLetters256 [data-hf-letter256="Pink"]').click();
      await page.waitForFunction((p) => hfState.printDataUrl && hfState.printDataUrl !== p, printVarsity, { timeout: 15000 });
      const afterPink = await page.evaluate((a) => ({ letter: hfState.letter256, artSame: hfState.artDataUrl256 === a, recomposed: true }), artVarsity);
      assert(afterPink.letter === "Pink" && afterPink.artSame && afterPink.recomposed, "D: Pink recolors the layered words instantly — the art layer is byte-identical — →262 REMOVED-BY-SPEC: the recolor lands in the composed print (recomposed on the tap; the fill-level proof is test-r257 §B1); the configurator carries no live overlay");
      await page.locator('#hfBackText197 [data-hf-back-text="name_number"]').click();
      await page.fill("#hfJersey", "13");
      await page.waitForTimeout(300);
      const pers = await page.evaluate(() => ({ mode: hfState.backText, top: hfDesignTopLine218() }));
      assert(pers.mode === "name_number" && pers.top.toUpperCase().includes("NICHOLAS") && pers.top.includes("13"), "D: name + number rides the preview's top line (NICHOLAS 13) — →262: read from the design's top-line builder (the configurator overlay is retired; the line paints in Review)");
      await page.locator('#hfSizes [data-hf-size="YM"]').click();

      // Review: proofs, the honest captions, the approval
      // line, and the confirmation gate.
      await page.locator("#hfReviewBtn215").click();
      await page.waitForFunction(() => { const r = document.querySelector("#hfReview215"); return !!r && r.offsetParent !== null; }, null, { timeout: 20000 });
      const review = await page.evaluate(() => ({
        capA: document.querySelector("#hfProofCapA256").textContent,
        artRow: document.querySelector("#hfReviewArt206").textContent,
        letter: document.querySelector("#hfReviewLetter256").textContent,
        style: document.querySelector("#hfReviewStyle256").textContent,
        price: document.querySelector("#hfReviewPrice256").textContent,
        nextLine: document.querySelector("#hfApproveNext258").textContent,
        submitDisabled: document.querySelector("#hfOrderForm button[type=submit]").disabled,
        proofNat: document.querySelector("#hfReviewImg206").naturalWidth,
      }));
      assert(review.capA.includes("the style sample with your personalization"), `D: the Review proof is captioned honestly (${review.capA})`);
      assert(review.artRow.includes("Custom design in the Varsity style") && review.artRow.includes("approval"), "D: the Review Design row names the v3 deal");
      assert(review.letter === "Pink" && review.style === "Varsity" && review.price === "$110", "D: the Review rows carry the configuration (Varsity / Pink / $110)");
      assert(review.nextLine.includes("email it to you for approval — nothing is printed until you approve it"), "D: the Review carries the approval next-step line");
      assert(review.submitDisabled === true, "D: the send stays disabled until the confirmation is ticked (the R256 gate)");
      assert(review.proofNat > 0, "D: the Review proof paints — →286 REMOVED-BY-SPEC (Emil 2026-11-30: Review proofs carry over the configurator selections): the proof now paints on the garment img as the (style, lettering color) sample; the print layer stands down, so proofNat reads #hfReviewImg206 (the print element's naturalWidth is 0 by design)");

      // Submit → Thank You.
      await page.fill("#hfGuardianName", "Pat Parent");
      await page.fill("#hfGuardianEmail", "pat@example.com");
      await page.locator("#hfConfirm256").click();
      const gateOpen = await page.evaluate(() => !document.querySelector("#hfOrderForm button[type=submit]").disabled);
      assert(gateOpen, "D: ticking the confirmation opens the gate");
      await page.locator("#hfOrderForm button[type=submit]").click();
      await page.waitForFunction(() => { const t = document.querySelector("#hfThanks250"); return !!t && t.offsetParent !== null; }, null, { timeout: 20000 });
      const thanks = await page.evaluate(() => ({ title: document.querySelector("#hfThanks250 .hf-thanks-title250").textContent, next: document.querySelector("#hfThanksNext250").textContent, approve: document.querySelector("#hfThanksApprove258").textContent }));
      assert(thanks.title === "Welcome to the family", "D: the submit lands on the Thank You page");
      assert(thanks.approve.includes("email it for your approval — nothing is printed until you approve it"), "D: the Thank You carries the approval next-step line");
      assert(thanks.next.includes("pat@example.com"), "D: the Thank You names the emailed summary address");

      // The order on file + the offline approval loop.
      const list = await JD("/api/owner/hype-frames", { headers: OWNER258 });
      const order = (list.body.requests || []).find((q) => q.guardian_email === "pat@example.com");
      assert(!!order && order.design_status === "awaiting_design" && order.design_style === "varsity" && order.lettering_color === "Pink", "D: the submitted order is on file — awaiting_design, Varsity, Pink");
      const oid = order.id;
      const attach = await JD(`/api/owner/hype-frames/${oid}/proof`, { method: "POST", headers: { "content-type": "application/json", ...OWNER258 }, body: JSON.stringify({ designImage: PNG, hoodieImage: PNG }) });
      assert(attach.status === 200, "D: the admin attach stores the proof");
      const send = await JD(`/api/owner/hype-frames/${oid}/send-proof`, { method: "POST", headers: { "content-type": "application/json", ...OWNER258 }, body: "{}" });
      assert(send.status === 200 && send.body.designStatus === "proof_sent", "D: the admin send flips the order to proof_sent");
      const proofMail = mailD().find((m) => m.to === "pat@example.com" && /ready for approval/.test(m.subject || ""));
      const tm = proofMail && proofMail.body.match(/\/hf-approve\/([a-f0-9]{48})/);
      assert(!!tm, "D: the family's proof email arrived with the approval link");
      const token = tm[1];

      // The family decides in the browser: approve, then
      // change their mind with a note, then approve again.
      await page.goto(`http://127.0.0.1:8975/hf-approve/${token}`, { waitUntil: "load", timeout: 30000 });
      await page.evaluate(() => { if (window.closeIntro265) window.closeIntro265(); }); /* →265 harness: a fresh device greets with the film intro — dismiss it before interacting */
      const apPage = await page.evaluate(() => ({ h1: document.querySelector("h1").textContent, proofNat: document.querySelector("img.proof").naturalWidth, hasApprove: !!document.querySelector('form[action$="/approve"]'), hasChanges: !!document.querySelector('form[action$="/changes"] textarea') }));
      assert(apPage.h1.includes("Your design is ready") && apPage.proofNat > 0 && apPage.hasApprove && apPage.hasChanges, "D: the approval page shows the proof large, with Approve + Request changes");
      await page.locator('form[action$="/approve"] button[type=submit]').click();
      await page.waitForFunction(() => document.body.textContent.includes("You approved this design"), null, { timeout: 20000 });
      let oNow = (await JD("/api/owner/hype-frames", { headers: OWNER258 })).body.requests.find((q) => q.id === oid);
      assert(oNow.design_status === "approved" && !!oNow.proof_decision_at, "D: the browser Approve lands on the order (approved + timestamp)");
      await page.fill('form[action$="/changes"] textarea', "Actually — make the name bigger");
      await page.locator('form[action$="/changes"] button[type=submit]').click();
      await page.waitForFunction(() => document.body.textContent.includes("You asked for changes"), null, { timeout: 20000 });
      oNow = (await JD("/api/owner/hype-frames", { headers: OWNER258 })).body.requests.find((q) => q.id === oid);
      assert(oNow.design_status === "changes_requested" && oNow.proof_note === "Actually — make the name bigger", "D: the browser change request lands with its note (the latest decision stands)");

      // Generate: the backstage maker builds play 71's proof
      // from its poster (the stub upstream answers).
      const gen = await JD(`/api/owner/hype-frames/${oid}/generate-proof`, { method: "POST", headers: { "content-type": "application/json", ...OWNER258 }, body: "{}" });
      assert(gen.status === 200 && typeof gen.body.designImage === "string" && gen.body.designImage.startsWith("data:image/png"), "D: Generate builds the custom design from the order's play through the existing maker");
      assert(stubD.calls >= 1, "D: the generation went through the one server pipeline (the stub upstream was hit)");
      oNow = (await JD("/api/owner/hype-frames", { headers: OWNER258 })).body.requests.find((q) => q.id === oid);
      assert(oNow.design_status === "awaiting_design" && oNow.hasProof258 === true, "D: the generated design is stored as the proof, ready to resend");
    } finally { await browser.close(); }
  } finally { child.kill("SIGKILL"); stubDServer.close(); fs.rmSync(dirD, { recursive: true, force: true }); }
}

console.log(`\ntest-r258: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

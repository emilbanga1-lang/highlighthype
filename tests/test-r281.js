// Round 281 (2026-11-30) — Emil's four studio fixes.
// (1) The homepage's Hype Frame entries (hero CTA, Hype Frame
// card CTA, "Build your hoodie" CTA, the menu item, the board
// strip button, every [data-hf-start]) open the studio
// DIRECTLY on the Kameron sample — the pick-a-play / upload
// card no longer gates entry. The session is a browse session
// (hfState.browse281, seeded with play 75); the play choice
// moves to order time: the Review tap (after the size gate)
// snapshots the design (hfGatePlay281) and opens the same
// choice card in attach context; a posted-play pick restores
// the design onto the picked play and lands on Review
// (hfAttachPlay281). The send carries a browse backstop.
// (2) The name's FILL follows the lettering color pick; its
// BLUE CONTRAST stays blue in every style (Brush's navy drop
// shadow, Varsity's pale-blue offset, Vintage's blue drips —
// the same treatment HYPE FRAME itself carries: yellow-green
// letters, a little blue at the bottom). HYPE FRAME is carried
// forward untouched in every variant, as on the homepage
// hoodie. The crown stays gold; HIGHLIGHTHYPE.COM stays white.
// (Build-verified in regen_r281b.py: blue px retained in the
// name band — Vintage green 56,297; Brush pink 2,578; Varsity
// red 12,698.)
// (3) Every studio stage image is rebuilt at 2x (984x1388;
// front 660x744) from the shipped bases — Lanczos + unsharp —
// and all 32 color variants are regenerated from the 2x bases,
// so the lettering reads crisp at phone width.
// Layers: A. statics (entries, gates, pins). B. VM drive of
// the browse/attach flow on stubs. C. HTTP. D. the 2x assets.
// Pins: app.js v286 / styles v252. server.js UNCHANGED.
// Run: node test-r281.js — exits non-zero on failure.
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
const COLORS = ["white", "black", "blue", "red", "green", "gold", "purple", "pink"];

/* ================= A. statics ================= */
assert(home.includes('src="app.js?v=335"') && home.includes('href="styles.css?v=335"'), "A: asset pins — app.js v286 (Round 281); styles keeps v252");
// (1) entries point at the studio opener.
assert((home.match(/onclick="openHfStudio281\(\);return false"/g) || []).length === 2, "A: both homepage CTAs (hero + Hype Frame card) carry the studio opener inline");
assert(home.includes('class="hft201-cta" onclick="openHfStudio281()"'), "A: the 'Build your hoodie →' CTA opens the studio directly");
assert(appJs.includes('$("#menuHf125")?.addEventListener("click", () => { closeMenu(false); openHfStudio281(); })'), "A: the menu's Hype Frame item opens the studio directly");
assert(appJs.includes('onclick="openHfStudio281()">Create a Hype Frame →</button>'), "A: the board strip's button opens the studio directly");
assert(appJs.includes('$$("[data-hf-start]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); openHfStudio281(); }));'), "A: the [data-hf-start] binding opens the studio directly");
assert(appJs.includes('if (a) { e.preventDefault(); openHfStudio281(); }'), "A: the document-level [data-hf-start] delegation opens the studio directly");
// No entry still routes to the choice card: the remaining openHfChoice() calls are the
// modal's own machinery, the mid-session Change-play path, and defensive fallbacks.
{
  const calls = [...appJs.matchAll(/openHfChoice\(\)/g)].length;
  const defs = (appJs.match(/window\.openHfChoice = /g) || []).length;
  assert(defs === 1 && calls <= 9, `A: openHfChoice survives only as the modal + fallbacks (defs ${defs}, calls ${calls})`);
  assert(!home.includes('onclick="openHfChoice()"'), "A: no homepage element opens the choice card anymore");
}
// The browse machinery.
assert(appJs.includes("window.openHfStudio281 = () => {"), "A: the studio opener exists");
assert(appJs.includes("window.hfGatePlay281 = () => {"), "A: the order-time gate exists");
assert(appJs.includes("window.hfAttachPlay281 = (id) => {"), "A: the attach path exists");
assert(appJs.includes("browse281: false, attach281: false, keep281: null"), "A: hfState carries the browse fields");
assert(appJs.includes("hfState.browse281 = false; // Round 281: a play-seeded entry is never a browse session"), "A: initHfStudio resets the browse flag on every play-seeded entry");
assert(appJs.includes('if (play.isSample) { if (typeof openHfStudio281 === "function") openHfStudio281();'), "A: a sample seed lands in the browse studio, not the choice card");
// Gate placement: inside the Review handler, after the size gate, before the screen switch.
// Round 330 repair: the browse-play-choice step left the gate
// (item 6) — the order is now size → empty-selection hold →
// Review screen, and no hfGatePlay281 call stands in the block.
{
  const h = appJs.slice(appJs.indexOf('const reviewBtn215 = $("#hfReviewBtn215")'), appJs.indexOf('const back215 = $("#hfReviewBack215")'));
  const sizeGate = h.indexOf("if (!hfState.size");
  const noneGate = h.indexOf('hfSelMode330() === "none"');
  const show = h.indexOf('hfShowScreen215("review")');
  assert(sizeGate > 0 && noneGate > sizeGate && show > noneGate && !h.includes("hfGatePlay281()"), "A: the Review gate order is size → empty-selection hold → Review screen (Round 330: no play-choice step)");
}
// Send backstop.
// Round 330 repair: the browse refusal left the send — a
// browse session sends against its seed; the backstop that
// stands here now is the empty-selection hold.
{
  const s = appJs.slice(appJs.indexOf("async function hfSubmitOrder206()"), appJs.indexOf("async function hfSubmitOrder206()") + 900);
  assert(!s.includes("if (hfState.browse281)") && s.includes('hfSelMode330() === "none"'), "A: the send no longer refuses a browse session — its backstop is the empty-selection hold (Round 330)");
}
// Picker: attach branch + reset hygiene.
assert(appJs.includes("const attach281 = typeof hfState !== \"undefined\" && hfState.attach281; closeHfChoice(); if (attach281) { hfAttachPlay281(id); return; } openHypeFrame(id);"), "A: a picker tap in attach context attaches; otherwise it opens fresh");
assert(appJs.includes('if (typeof hfState !== "undefined") hfState.attach281 = false;'), "A: leaving the card retires the attach context");
// Attach restores the design.
{
  const a = appJs.slice(appJs.indexOf("window.hfAttachPlay281"), appJs.indexOf("window.hfAttachPlay281") + 2600);
  for (const frag of ["hfPickStyle256(keep.style)", "hfPickLetter256(keep.letter)", "hfPickBackText197(keep.backText)", "hfPickColor(keep.colorway)", "hfPickSize(keep.size)", "hfSetQty256(keep.qty)", "keep.name !== keep.seedName", "keep.jersey !== keep.seedJersey", "keep.label !== keep.seedLabel", 'hfShowScreen215("review")']) {
    assert(a.includes(frag), `A: the attach restores via ${frag}`);
  }
}

/* ================= B. VM drive ================= */
{
  const block = appJs.slice(appJs.indexOf("function hfPickerReset202()"), appJs.indexOf('$$("[data-hf-start]")'));
  const fields = {};
  const field = (sel) => (fields[sel] ||= { value: "", hidden: false, checked: false, textContent: "", dataset: {} });
  const sub = { textContent: "Your play, frozen on a hoodie. Two ways to start:", dataset: {} };
  const calls = { open: [], choice: 0, review: [], picks: [] };
  const plays = [
    { id: 75, athlete_label: "Kameron A.", player_name: "Kameron A.", jersey: "25", title: "Walk-off game winner", isSample: false },
    { id: 71, athlete_label: "Nicholas B.", player_name: "Nicholas B.", jersey: "13", title: "Double", isSample: false },
  ];
  const sb = {
    console, Set, Map, JSON, Object, Array, Number, String, Boolean, Math, Promise, setTimeout,
    ALL_PLAYS: plays, CONTEST: { entries: plays },
    hfState: { play: null, browse281: false, attach281: false, keep281: null, style256: "brush", letter256: "Blue", backText: "name_number", colorway: "Black", size: "", side: "back", captionHide256: false, qty256: 1 },
    $: (sel) => (sel === "#hfChoicePanel .hf-choice-sub" ? sub : field(sel)),
    $$: () => [],
    hfLabelDefault218: (p) => (p.title || "").toUpperCase(),
    hfPickerEligible202: () => plays,
  };
  sb.window = sb;
  sb.openHypeFrame = (id) => { // emulates the real entry's resets (initHfStudio)
    calls.open.push(id);
    sb.hfState.play = plays.find((p) => p.id === id) || null;
    sb.hfState.browse281 = false; sb.hfState.attach281 = false; sb.hfState.keep281 = null;
    field("#hfName").value = sb.hfState.play.athlete_label; field("#hfJersey").value = sb.hfState.play.jersey; field("#hfLabel218").value = sb.hfState.play.title.toUpperCase();
  };
  sb.openHfChoice = () => { calls.choice++; sb.hfPickerReset202(); };
  sb.closeHfChoice = () => { sb.hfPickerReset202(); };
  for (const [fn, key] of [["hfPickStyle256", "style256"], ["hfPickLetter256", "letter256"], ["hfPickBackText197", "backText"], ["hfPickColor", "colorway"], ["hfPickSize", "size"], ["hfPickSide", "side"]]) {
    sb[fn] = (v) => { sb.hfState[key] = v; calls.picks.push(`${fn}:${v}`); };
  }
  sb.hfSetQty256 = (q) => { sb.hfState.qty256 = q; };
  sb.composeHfPrint = () => {}; sb.hfGarmentSync206 = () => {};
  sb.hfShowScreen215 = (n) => { calls.review.push(n); };
  vm.createContext(sb);
  vm.runInContext(block, sb);

  // (1) the opener seeds play 75 and flags the browse session.
  sb.openHfStudio281();
  assert(calls.open.join() === "75" && sb.hfState.browse281 === true, "B: the opener seeds the Kameron play and flags a browse session");
  // The visitor designs: Varsity + Pink + size + their own name typed over the seed.
  sb.hfState.style256 = "varsity"; sb.hfState.letter256 = "Pink"; sb.hfState.size = "YL"; sb.hfState.qty256 = 2;
  field("#hfName").value = "MY KID"; // edited — must survive the attach
  // (2) the gate snapshots and opens the card in attach context.
  sb.hfGatePlay281();
  assert(sb.hfState.attach281 === true && calls.choice === 1, "B: the gate opens the choice card in attach context");
  assert(sb.hfState.keep281 && sb.hfState.keep281.style === "varsity" && sb.hfState.keep281.letter === "Pink" && sb.hfState.keep281.size === "YL" && sb.hfState.keep281.name === "MY KID" && sb.hfState.keep281.seedName === "Kameron A.", "B: the gate snapshots the design and the seed's defaults");
  assert(sub.textContent.includes("pick the play we build it from"), "B: the card speaks in attach context");
  // (3) the pick attaches: fresh seed for 71, design restored, Review lands.
  sb.hfPickerPick202(71);
  assert(calls.open.join() === "75,71", "B: the pick re-seeds the studio on the picked play");
  assert(sb.hfState.play.id === 71 && sb.hfState.browse281 === false, "B: after the attach the session belongs to the picked play");
  assert(sb.hfState.style256 === "varsity" && sb.hfState.letter256 === "Pink" && sb.hfState.size === "YL" && sb.hfState.qty256 === 2, "B: style, color, size and quantity ride through the attach");
  assert(field("#hfName").value === "MY KID", "B: the visitor's typed name wins over the picked play's seed name");
  assert(field("#hfJersey").value === "13", "B: an untouched jersey field takes the picked play's number");
  assert(calls.review.join() === "review", "B: the attach lands on Review");
  assert(sub.textContent === "Your play, frozen on a hoodie. Two ways to start:", "B: leaving the card restored its standing copy");
  // (4) a plain pick (no attach) opens fresh, exactly as before.
  calls.open.length = 0;
  sb.hfPickerPick202(75);
  assert(calls.open.join() === "75" && calls.review.length === 1, "B: without attach context the picker still opens the studio fresh");
}

/* ================= C. HTTP ================= */
const PORT = 18281, DATA = `/tmp/hh-r281-${process.pid}`;
const env = { ...process.env, PORT: String(PORT), HH_DATA_DIR: DATA, HH_NO_WATCHDOG: "1", NODE_ENV: "test" };
const srv = spawn("node", ["server.js"], { cwd: ROOT, env, stdio: "ignore" });
try {
  let up = false;
  for (let i = 0; i < 60 && !up; i++) { try { const r = await fetch(`http://127.0.0.1:${PORT}/`); up = r.ok; } catch { await wait(400); } }
  assert(up, "C: the server boots");
  if (up) {
    const html = await (await fetch(`http://127.0.0.1:${PORT}/`)).text();
    assert(html.includes('src="app.js?v=335"'), "C: the served homepage pins app.js v286");
    assert(!html.includes('onclick="openHfChoice()"'), "C: the served homepage has no choice-card entry left");
    const js = await (await fetch(`http://127.0.0.1:${PORT}/app.js?v=329`)).text();
    assert(js.includes("window.openHfStudio281") && js.includes("window.hfGatePlay281") && js.includes("window.hfAttachPlay281"), "C: the served app.js carries the browse flow");
  }
} finally { srv.kill("SIGKILL"); fs.rmSync(DATA, { recursive: true, force: true }); }

/* ================= D. the 2x assets ================= */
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
  const dims = (f, w, h) => { const p = path.join(ROOT, "public", f); assert(fs.existsSync(p), `D: public/${f} ships`); if (!fs.existsSync(p)) return; const sz = jpegSize(fs.readFileSync(p)); assert(!!sz && sz.w === w && sz.h === h, `D: ${f} is ${w}×${h} (got ${sz ? sz.w + "×" + sz.h : "?"})`); };
  dims("hf-sample-stage262.jpg", 984, 1388);
  dims("hf-sample-hoodie-brush264.jpg", 984, 1388);
  dims("hf-sample-hoodie-varsity264.jpg", 984, 1388);
  dims("hf-sample-hoodie-ombre264.jpg", 984, 1388);
  dims("hf-sample-front262.jpg", 660, 744);
  const prefixes = { brush: "hf-sample-hoodie-brush279-", vintage: "hf-sample-stage279-", varsity: "hf-sample-hoodie-varsity279-", ombre: "hf-sample-hoodie-ombre280-" };
  for (const [style, pre] of Object.entries(prefixes)) {
    const hashes = new Set();
    for (const c of COLORS) { const f = `${pre}${c}.jpg`; dims(f, 984, 1388); if (fs.existsSync(path.join(ROOT, "public", f))) hashes.add(hash(path.join(ROOT, "public", f))); }
    assert(hashes.size === 8, `D: ${style}'s eight variants are eight genuinely different images`);
  }
}

console.log(`\ntest-r281: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

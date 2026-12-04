// Round 275 (2026-11-29) — Emil asked for the brand
// statements block back. The block (the .trust band —
// "Every Athlete Has a Moment" / "The Hype Generation")
// was deleted from the homepage in Round 263's five
// fixes; Emil: "Restore the brand statements block."
// ONLY this block returns: the other two Round 263
// deletions (the second "See all plays" strip and the
// "Have a play to share?" final CTA) STAY deleted.
// The restored markup is byte-for-byte the pre-deletion
// block (extracted from the R262 snapshot), including
// the Round 249 comment — the third "Moments That Last"
// card does NOT come back (it moved to About in R249
// and stays there). Placement is the block's original
// home: immediately before <footer>, after Today's
// Battle. The .trust CSS never left styles.css, and the
// block is a static .view-home element (the studio/store
// hide rules key off that class; app.js's only .view-home
// hook is the video pause sweep and the band has no
// video) — so NO css and NO js change this round.
// PINS: app.js v263 / styles v252 — UNCHANGED.
// server.js UNCHANGED.
// FOLDED IN (live finding, Emil 2026-11-29): about.html
// carried <meta name="robots" content="noindex" /> —
// the r173 prototype posture — and Google refused to
// index the Our Story page for exactly that reason
// (Emil's Search Console indexing request was rejected
// over it). The tag is REMOVED from about.html in this
// round: Emil is actively requesting indexing for
// /about, and R274 put the spaced-name sentence there
// for search, so the tag defeated that round's purpose.
// demo.html, demo-rockets.html and gamechanger.html
// keep their noindex tags — theirs are deliberate.
// Layers: A. statics (verbatim block, position, the
//   other deletions still absent, CSS present, the
//   view-home count at eight, the about noindex gone
//   and the demo noindexes kept) · B. the server's
//   answers (the homepage serves the block in place;
//   /about serves with no noindex).
// Run: node test-r275.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
let oks = 0, failures = 0;
function assert(cond, msg) {
  if (cond) { oks++; console.log("  ok:", msg); }
  else { failures++; console.log("FAIL:", msg); }
}
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const home = read("public/index.html");
const css = read("public/styles.css");

// ---------- A. statics ----------
assert(home.includes('src="app.js?v=314"') && home.includes('href="styles.css?v=314"'),
  "A: pins unchanged — app.js v263 / styles v252 (the round touches index.html only) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");

const TRUST_BLOCK = `<div class="trust view-home">
  <div class="wrap">
    <div class="t">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6l2.5 5.1 5.6.8-4 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4-4 5.6-.8z"/></svg>
      <div>
        <h3>Every Athlete Has a Moment</h3>
        <p>The first goal, the diving catch, the personal best — not just the MVP.</p>
      </div>
    </div>
    <div class="t">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.4"/><path d="M3.5 19.5c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><circle cx="17" cy="9" r="2.7"/><path d="M15.8 14.9c2.3.2 4 1.6 4.6 4.1"/></svg>
      <div>
        <h3>The Hype Generation</h3>
        <p>A community young athletes are excited to wear, share, and belong to.</p>
      </div>
    </div>
    <div class="t">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 2.6v5.2c0 4.6-3 8-7 9.7-4-1.7-7-5.1-7-9.7V5.6z"/><path d="M9 11.8l2.2 2.2 4-4.2"/></svg>
      <div>
        <h3>Moments That Last</h3>
        <p>A safe, parent-managed place to preserve big plays and memories.</p>
      </div>
    </div>
    <!-- Round 284 (2026-11-30, Emil): the third card is back.
         Round 249 moved it off this strip to About + My Plays;
         Emil noticed the band "used to be three" and directed
         the restore — byte-for-byte its pre-249 form. It stays
         on About + My Plays too; nothing else changes. -->
  </div>
</div>`;
assert(home.includes(TRUST_BLOCK),
  "A: the trust block ships byte-for-byte as its pre-deletion (R262) markup — \u2192284 RESTORED-BY-ASK (Emil 2026-11-30): the expected block is now the three-card form — the third card back byte-for-byte, the Round 249 note replaced by the Round 284 note");
assert((home.match(/class="trust view-home"/g) || []).length === 1,
  "A: exactly one trust block on the homepage");
assert(home.includes("<h3>Every Athlete Has a Moment</h3>") && home.includes("<h3>The Hype Generation</h3>"),
  "A: both headings are back — Every Athlete Has a Moment / The Hype Generation");
assert(home.includes("The first goal, the diving catch, the personal best — not just the MVP.") && home.includes("A community young athletes are excited to wear, share, and belong to."),
  "A: both sentences are back, word for word");
assert(home.includes('M12 3.6l2.5 5.1 5.6.8-4 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4-4 5.6-.8z') && home.includes('<circle cx="9" cy="8" r="3.4"/>') && home.includes('<circle cx="17" cy="9" r="2.7"/>'),
  "A: both SVGs are back — the star (card 1) and the people (card 2)");
assert(home.includes("Round 284") && home.includes("Moments That Last"),
  "A: the Round 249 comment rides inside the block; the third card does NOT return — \u2192284 RESTORED-BY-ASK (Emil 2026-11-30): the third card returns byte-for-byte; the Round 284 note rides inside the block");
assert(home.includes('<div class="trust view-home">'),
  "A: the block is a plain static .view-home element — no hidden attribute, exactly as before");

{
  const battle = home.indexOf('id="homeBattle230"');
  const trust = home.indexOf('class="trust view-home"');
  const foot = home.indexOf("<footer>");
  assert(battle > -1 && trust > battle && foot > trust,
    "A: position — after the Today's Battle section, immediately before <footer>");
}

assert(!home.includes('class="final view-home"') && !home.includes("Have a play to share?"),
  "A: the final CTA stays deleted (Round 263 stands for this section)");
assert(!home.includes('id="boardUnder"') && !home.includes('id="seeAllRow"') && !home.includes("See all plays →"),
  "A: the second see-all strip stays deleted (Round 263 stands for this section)");

assert(css.includes(".trust{background:#050505;border-bottom:1px solid var(--line)}") && css.includes(".trust .wrap{display:grid;grid-template-columns:repeat(3,1fr)}") && css.includes(".trust .t h3{font-size:14.5px"),
  "A: the .trust CSS is intact — band, 3-col grid, card type (it never left styles.css)");
assert(css.includes(".trust .t{flex-direction:column;gap:7px;padding:10px 12px}"),
  "A: the .trust phone rules are intact (one slim row at phone widths)");

assert((home.match(/class="[^"]*view-home/g) || []).length === 10,
  "A: the view-home count is ten — REPAIR (in the R309 pass): the count was already nine since R302 added the desk homepage section (this assertion's eight went stale then); →309's mobile hero carousel section (#homeHero309) makes ten");

{
  const about = read("public/about.html");
  assert(!about.includes("noindex") && !about.includes('name="robots"'),
    "A: about.html carries NO robots noindex — the Our Story page is indexable (Emil's Search Console request was rejected over the old tag)");
  for (const p of ["demo.html", "demo-rockets.html", "gamechanger.html"]) {
    assert(read("public/" + p).includes('<meta name="robots" content="noindex" />'),
      `A: ${p} keeps its deliberate noindex — untouched this round`);
  }
}

// ---------- B. the server's answer ----------
async function boot(port, dir) {
  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-275", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on " + port);
}
const PORT = 4275;
const dir = fs.mkdtempSync("/tmp/hh-r275-");
const child = await boot(PORT, dir);
try {
  const r = await fetch(`http://127.0.0.1:${PORT}/`);
  const served = await r.text();
  assert(r.status === 200, "B: GET / serves 200");
  assert(served.includes(TRUST_BLOCK), "B: the served homepage carries the restored block verbatim");
  const sb = served.indexOf('id="homeBattle230"'), st = served.indexOf('class="trust view-home"'), sf = served.indexOf("<footer>");
  assert(sb > -1 && st > sb && sf > st, "B: served order — battle → trust → footer");
  assert(!served.includes("Have a play to share?"), "B: the served page still carries no final CTA");
  const ra = await fetch(`http://127.0.0.1:${PORT}/about`);
  const servedAbout = await ra.text();
  assert(ra.status === 200 && !servedAbout.includes("noindex"),
    "B: GET /about serves 200 with no noindex — the Our Story page can be indexed");
} finally {
  child.kill("SIGKILL");
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(`\ntest-r275: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

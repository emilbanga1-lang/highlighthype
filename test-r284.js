// Round 284 (2026-11-30, Emil) — two fixes in one round.
//
// 1) THE THIRD BRAND STATEMENT IS BACK. Emil, looking at the
//    homepage's closing band: "Still have a third black section
//    here" / "The brand statements there used to be three."
//    The band shipped three cards until Round 249 moved the
//    third — "Moments That Last" (the safe, parent-managed
//    keepsake card) — to About + My Plays. The Round 275
//    restore brought the band back in its two-card form, so
//    the homepage has shown two ever since. Emil directed the
//    restore: the card returns byte-for-byte (shield icon,
//    heading, sentence). It ALSO stays on About + My Plays —
//    nothing is removed anywhere.
//
// 2) THE STUDIO COLOR CHANGE ACTUALLY REACHES RETURNING
//    PHONES. Emil, in the studio on Vintage + White after
//    R282 shipped and verified: "I am not seeing the color
//    changes" — his screenshot showed the name white but HYPE
//    FRAME still lime: the pre-R282 bytes. Cause: R282
//    repainted the 32 variant files IN PLACE under the same
//    names, the server answers image requests with a 7-day
//    cache, and the variant URLs carried no version — a phone
//    that had fetched the R279/R281 bytes kept serving them.
//    The resolver and the preload now append "?v=286" to every
//    variant URL: a new query is a new cache key. Bump the
//    suffix whenever the variants are regenerated in place.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const home = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
const about = fs.readFileSync(path.join(ROOT, "public", "about.html"), "utf8");
const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");

let n = 0;
function assert(cond, msg) { n += 1; if (!cond) { console.error("FAIL:", msg); process.exit(1); } console.log("ok", n, "-", msg); }

/* ================= A. the third statement ================= */
assert(home.includes('src="app.js?v=286"'), "A: app.js pin is v286");
{
  const band = home.slice(home.indexOf('<div class="trust view-home">'), home.indexOf("<footer>"));
  assert((band.match(/<div class="t">/g) || []).length === 3, "A: the band carries exactly three cards again");
  const h1 = band.indexOf("<h3>Every Athlete Has a Moment</h3>");
  const h2 = band.indexOf("<h3>The Hype Generation</h3>");
  const h3 = band.indexOf("<h3>Moments That Last</h3>");
  assert(h1 > -1 && h2 > h1 && h3 > h2, "A: the three headings ride in the original order");
  assert(band.includes("A safe, parent-managed place to preserve big plays and memories."), "A: the third card's sentence is back, word for word (capital A — the strip's own form)");
  assert(band.includes('M12 3l7 2.6v5.2c0 4.6-3 8-7 9.7-4-1.7-7-5.1-7-9.7V5.6z') && band.includes('M9 11.8l2.2 2.2 4-4.2'), "A: the shield icon is back with the card");
  assert(band.includes("Round 284"), "A: the Round 284 note rides inside the band");
  assert(!band.includes("Round 249: the third card"), "A: the Round 249 move-note is retired from the band");
}
assert(about.includes("Moments That Last") && about.includes("a safe, parent-managed place"), "A: the card ALSO stays on About (nothing removed)");

/* ================= B. the cache key ================= */
{
  const resolver = appJs.slice(appJs.indexOf("function hfSampleBack264()"), appJs.indexOf("let hfPreloaded264"));
  assert(resolver.includes('".jpg?v=284"'), "B: the resolver appends the round's version query to variant URLs");
  assert(resolver.includes("Round 284"), "B: the resolver carries the Round 284 cache note");
  const preload = appJs.slice(appJs.indexOf("function hfPreloadSamples264()"), appJs.indexOf("function hfSamplePaint262"));
  assert(preload.includes('".jpg?v=284"'), "B: the preload warms the SAME versioned URLs (no unversioned twin fetch)");
  assert(!appJs.includes('color279 + ".jpg"') && !appJs.includes('toLowerCase() + ".jpg"'), "B: no unversioned variant URL assembly remains");
}
{
  // Evaluate the real resolver with a stubbed state.
  const mapSrc = appJs.slice(appJs.indexOf("const HF_SAMPLE_COLOR279"), appJs.indexOf("function hfSampleBack264()"));
  const resSrc = appJs.slice(appJs.indexOf("function hfSampleBack264()"), appJs.indexOf("let hfPreloaded264"));
  const ctx = { hfState: { style256: "vintage", letter256: "White" }, HF_SAMPLE_BACK264: { brush: "/base-brush.jpg" } };
  vm.createContext(ctx);
  vm.runInContext(mapSrc + "\n" + resSrc + "\nthis.__f = hfSampleBack264;", ctx);
  assert(ctx.__f() === "/hf-sample-stage279-white.jpg?v=284", "B: Vintage + White resolves to the versioned R282 file");
  ctx.hfState = { style256: "ombre", letter256: "Pink" };
  assert(ctx.__f() === "/hf-sample-hoodie-ombre280-pink.jpg?v=284", "B: Ombré + Pink resolves to the versioned mix file");
  ctx.hfState = { style256: "brush", letter256: "Gold" };
  assert(ctx.__f() === "/hf-sample-hoodie-brush279-gold.jpg?v=284", "B: Brush + Gold resolves to the versioned flat file");
  ctx.hfState = { style256: "varsity", letter256: "Red" };
  assert(ctx.__f() === "/hf-sample-hoodie-varsity279-red.jpg?v=284", "B: Varsity + Red resolves to the versioned flat file");
}

console.log(`\ntest-r284: ${n} assertions passed`);

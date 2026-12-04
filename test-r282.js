/* Round 282 — HYPE FRAME gets the name's treatment.
   Emil (2026-11-30, after R281 shipped): "Can you apply the
   same treatment to hype frame." So in every studio variant,
   HYPE FRAME's FILL now follows the lettering color pick,
   and its BLUE CONTRAST stays blue — the same rule the name
   got in R281:
   - Vintage: lime fill -> pick; blue shadow/drips stay.
   - Brush:   cream fill -> pick; blue stroke tips stay.
   - Varsity: navy tier -> pick; white stripe + blue offset stay.
   - Ombré:   the white-to-color gradient hue-rotates with the
              pick, like its name; Blue = the base copy.
   HIGHLIGHTHYPE.COM is unchanged in every variant. No code
   behavior changes this round — the 32 variant images were
   regenerated (regen_r282.py; build checks printed: Vintage
   Pink frame band lime 28,741 -> 0 with blue 6,956 -> 6,873
   retained; Brush Red frame blue 3,628 -> 3,410; Varsity Gold
   frame blue 8,779 -> 7,271; Ombré Pink frame blue 21,690 ->
   1,542 as the gradient rotated). This suite pins the round:
   the v286 pin, the 2x asset geometry (R281), and that all
   32 variants exist, differ from their bases and each other.
   (Pixel-level color truth lives in the build script — the
   suites have no JPEG pixel decoder.) */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const ROOT = new URL(".", import.meta.url).pathname;
let ok = 0, fail = 0;
const assert = (c, m) => { if (c) { ok++; console.log("ok -", m); } else { fail++; console.log("FAIL -", m); } };
const PUB = path.join(ROOT, "public");
const app = fs.readFileSync(path.join(PUB, "app.js"), "utf8");
const idx = fs.readFileSync(path.join(PUB, "index.html"), "utf8");
function jpegSize(f) { const b = fs.readFileSync(f); let i = 2; while (i < b.length) { if (b[i] !== 0xFF) { i++; continue; } const m = b[i + 1]; if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) }; i += 2 + b.readUInt16BE(i + 2); } return null; }
const md5 = (f) => crypto.createHash("md5").update(fs.readFileSync(f)).digest("hex");

assert(idx.includes("app.js?v=307"), "pin: index.html loads app.js?v=307");
assert(!idx.includes("app.js?v=284"), "pin: no stale v284 app.js reference");
assert(app.includes("openHfStudio281"), "R281 entry survives (function names keep their round suffix)");

const COLORS = ["white", "black", "blue", "red", "green", "gold", "purple", "pink"];
const SETS = [
  ["hf-sample-hoodie-brush264.jpg", "hf-sample-hoodie-brush279-%s.jpg"],
  ["hf-sample-stage262.jpg", "hf-sample-stage279-%s.jpg"],
  ["hf-sample-hoodie-varsity264.jpg", "hf-sample-hoodie-varsity279-%s.jpg"],
  ["hf-sample-hoodie-ombre264.jpg", "hf-sample-hoodie-ombre280-%s.jpg"],
];
for (const [base, pat] of SETS) {
  const bp = path.join(PUB, base);
  const bsz = jpegSize(bp);
  assert(!!bsz && bsz.w === 984 && bsz.h === 1388, `${base} still 984x1388`);
  const bh = md5(bp);
  const seen = new Set();
  for (const c of COLORS) {
    const f = pat.replace("%s", c), fp = path.join(PUB, f);
    assert(fs.existsSync(fp), `${f} exists`);
    const sz = jpegSize(fp);
    assert(!!sz && sz.w === 984 && sz.h === 1388, `${f} is 984x1388`);
    const hsh = md5(fp);
    if (pat.includes("ombre280") && c === "blue") assert(hsh === bh, `${f} IS its base (the Blue copy)`);
    else assert(hsh !== bh, `${f} differs from its base`);
    assert(!seen.has(hsh), `${f} differs from its siblings`);
    seen.add(hsh);
  }
}
assert(md5(path.join(PUB, "hf-sample-hoodie-ombre280-blue.jpg")) === md5(path.join(PUB, "hf-sample-hoodie-ombre264.jpg")), "Ombré Blue still the base copy");
console.log(`test-r282: ${ok} ok, ${fail} failed`);
process.exit(fail ? 1 : 0);

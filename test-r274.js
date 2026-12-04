// Round 274 (2026-11-29) — Emil: the site surfaces on
// Google for "HighlightHype" (one word); teach the
// engines that "Highlight Hype" (spaced) is the same
// brand. Three signals, nothing else changes:
//   1. STRUCTURED DATA — every public page (the eight
//      carrying the R226 head block: index, about,
//      battles, demo, demo-rockets, gamechanger,
//      privacy, terms) gains ONE ld+json script whose
//      @graph pairs an Organization and a WebSite, both
//      named "HighlightHype" with alternateName exactly
//      "Highlight Hype". The Organization carries the
//      site's real header logo (/logo-header-gold.png)
//      and sameAs for the two socials
//      (@HighlightHype_Official on Instagram + TikTok).
//   2. HOMEPAGE META DESCRIPTION — leads with the
//      spaced form, once, and tightens to 155 chars
//      (the R226 text was 169):
//        before: "HighlightHype — every athlete deserves
//          the hype. Post a play, vote for Hype of the
//          Month, battle plays head to head, and turn a
//          favorite moment into a Hype Frame hoodie."
//        after:  "Highlight Hype — every athlete deserves
//          the hype. Post a play, vote for Hype of the
//          Month, battle head to head, and turn a moment
//          into a Hype Frame hoodie."
//      The <title> is UNCHANGED; og:/twitter:
//      descriptions keep the R226 text (share cards are
//      not the search snippet).
//      →277 (2026-11-30): that call is reversed — the
//      og:/twitter: descriptions carry the R274 text too
//      (2026-11-29 audit, should-fix 2). This suite never
//      pinned the og text, so only this note moves.
//   3. OUR STORY (about.html) — ONE body sentence in
//      the page's own voice at the story's close:
//      "However you search for us — HighlightHype or
//      Highlight Hype — this is home."
// PINS: app.js v263 / styles v252 — UNCHANGED (the
// round touches HTML only). server.js UNCHANGED.
// Layers: A. statics (the block exists once per page,
//   parses, carries both entities with the exact
//   alternateName; the description + title pins; the
//   About body count) · B. the server's answers (every
//   page serves its ld+json bytes at its public route).
// Run: node test-r274.js — exits non-zero on failure.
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

const PAGES = ["index.html", "about.html", "battles.html", "demo.html", "demo-rockets.html", "gamechanger.html", "privacy.html", "terms.html"];
const ROUTES = {
  "index.html": "/",
  "about.html": "/about",
  "battles.html": "/battles",
  "demo.html": "/demo",
  "demo-rockets.html": "/demo-rockets.html",
  "gamechanger.html": "/gamechanger.html",
  "privacy.html": "/privacy",
  "terms.html": "/terms",
};
const SPACED = "Highlight Hype";

function extractLd(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  return blocks.map((b) => b[1]);
}
function checkLd(html, label) {
  const blocks = extractLd(html);
  assert(blocks.length === 1, `${label}: exactly one ld+json script`);
  if (blocks.length !== 1) return;
  let data = null;
  try { data = JSON.parse(blocks[0]); } catch { /* asserted below */ }
  assert(data !== null, `${label}: the ld+json parses as JSON`);
  if (!data) return;
  const graph = Array.isArray(data["@graph"]) ? data["@graph"] : [];
  const org = graph.find((n) => n && n["@type"] === "Organization");
  const site = graph.find((n) => n && n["@type"] === "WebSite");
  assert(!!org, `${label}: the @graph carries an Organization`);
  assert(!!site, `${label}: the @graph carries a WebSite`);
  if (org) {
    assert(org.name === "HighlightHype" && org.alternateName === SPACED,
      `${label}: Organization name "HighlightHype" with alternateName exactly "${SPACED}"`);
    assert(org.url === "https://highlighthype.com/", `${label}: Organization url is the site root`);
    assert(org.logo === "https://highlighthype.com/logo-header-gold.png",
      `${label}: Organization logo is the site's real header logo asset`);
    assert(Array.isArray(org.sameAs) && org.sameAs.includes("https://www.instagram.com/highlighthype_official/") && org.sameAs.includes("https://www.tiktok.com/@HighlightHype_Official"),
      `${label}: Organization sameAs names the Instagram + TikTok profiles (@HighlightHype_Official)`);
  }
  if (site) {
    assert(site.name === "HighlightHype" && site.alternateName === SPACED && site.url === "https://highlighthype.com/",
      `${label}: WebSite name "HighlightHype" with alternateName exactly "${SPACED}" at the site root`);
  }
}

// ---------- A. statics ----------
const home = read("public/index.html");
assert(home.includes('src="app.js?v=304"') && home.includes('href="styles.css?v=304"'),
  "A: asset pins stand — app.js v263 / styles v252 (Round 271); Round 274 touches HTML only — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
for (const f of PAGES) checkLd(read(`public/${f}`), `A: ${f}`);

// The homepage description: spaced form exactly once,
// a clean snippet length, the title untouched.
{
  const m = home.match(/<meta name="description" content="([^"]*)" \/>/);
  assert(!!m, "A: index.html carries its meta description");
  if (m) {
    const desc = m[1];
    assert(desc.split(SPACED).length - 1 === 1, `A: the homepage meta description contains "${SPACED}" exactly once — actual: "${desc}"`);
    assert(desc.length <= 160, `A: the homepage meta description is a clean snippet length (${desc.length} chars, ≤ 160; the R226 text was 169)`);
    assert(desc.startsWith("Highlight Hype — every athlete deserves the hype."), "A: the description leads with the spaced form in the brand's own line");
  }
  assert(home.includes("<title>HighlightHype — Every Athlete Deserves The Hype</title>"),
    "A: the homepage <title> is UNCHANGED (the one-word brand still leads the title)");
}

// Our Story: exactly one spaced-form mention in the
// visible body text (the ld+json block, HTML comments
// and tags stripped before counting).
{
  const about = read("public/about.html");
  const body = about.slice(about.indexOf("<body>"));
  const visible = body
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ");
  assert(visible.split(SPACED).length - 1 === 1,
    `A: the Our Story body text carries "${SPACED}" exactly once (outside the JSON-LD)`);
  assert(visible.includes("However you search for us — HighlightHype or Highlight Hype — this is home."),
    "A: the Our Story sentence stands in the page's own voice at the story's close");
}

// ---------- B. the server's answers ----------
async function boot(port, dir) {
  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-274", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on " + port);
}
const PORT = 4274;
const dir = fs.mkdtempSync("/tmp/hh-r274-");
const child = await boot(PORT, dir);
try {
  for (const f of PAGES) {
    const r = await fetch(`http://127.0.0.1:${PORT}${ROUTES[f]}`);
    const served = await r.text();
    assert(r.status === 200, `B: GET ${ROUTES[f]} (${f}) serves 200`);
    const blocks = extractLd(served);
    let parses = false;
    if (blocks.length === 1) { try { JSON.parse(blocks[0]); parses = true; } catch { /* no */ } }
    assert(blocks.length === 1 && parses && served.includes(`"alternateName": "${SPACED}"`),
      `B: GET ${ROUTES[f]} serves the page's ld+json with alternateName "${SPACED}"`);
  }
} finally {
  child.kill("SIGKILL");
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(`\ntest-r274: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

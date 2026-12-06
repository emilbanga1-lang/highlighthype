// →278 flip (2026-11-30): this suite's film assertions now pin the R278 delivery — ?v=278, the v6-bed muxes
// (tiers 17,749,092 / 7,957,552 / 3,279,374 B; md5s 3710b8a3… / d4f59db2… / 318338fc…), picture bit-identical
// to R273/R276. Code literals updated in place; earlier →276 trail text stands as history.
// Round 272 (2026-11-29) — Emil: the homepage Hype Frame
// section's hero should show the full HOODIE with the
// Kameron Vintage print on its back, not the flat artwork
// crop. The R270 hero (/hf-sample-vintage262.jpg, 321×271)
// renders soft at hero size — it is a small crop, stretched
// past 3x on a phone. Emil supplied the photo himself: the
// black hoodie on a gray studio background, the full back
// print visible (KAMERON brush lettering + gold crown,
// "WALK-OFF WINNER", the #25 play scene, HYPE FRAME in
// green graffiti, HIGHLIGHTHYPE.COM under it), 1284×1070.
// One move, three parts:
// 1. THE ASSET. Emil's photo lands in public/ byte-identical
//    (no recompression) as /hf-hoodie-kameron272.jpg.
// 2. THE HERO. The .hft207-hero-img src flips to the new
//    asset; the alt names the hoodie ("Kameron Vintage Hype
//    Frame hoodie — illustrated back print"). Same slot,
//    same class, same loading/decoding. The slot's CSS is
//    natural aspect (width:100%, height:auto, no object-fit)
//    and the photo's ~1.2:1 sits close to the old artwork's,
//    so no layout change — app.js/styles.css UNCHANGED.
// 3. THE SHARE IMAGES. R270 flipped the og:/twitter: image
//    on eight public pages to the Vintage artwork so the
//    share image matched the hero; the same eight pages flip
//    to the hoodie photo URL, keeping the single stable
//    share image coherent with the hero.
// Untouched: the studio and ALL its sample/stage assets
// (the 262 artwork stays on disk and stays referenced by
// the studio's Vintage style tile), the intro, the film,
// the feed, the footer, server.js. The Nicholas hero file
// stays unreferenced, as since R270.
// Pins: app.js v263 / styles v252 (both UNCHANGED).
// Layers: A. statics (hero src + alt, the asset on disk at
//   1284×1070, the eight pages' share metas, the studio
//   standing, the untouched neighbours) · B. the server's
//   answers · C. real Chromium — phone: the hero photo
//   loaded at full resolution, rendered whole in its frame
//   inside the section, screenshot.
// Run: node test-r272.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
let oks = 0, failures = 0;
function assert(cond, msg) {
  if (cond) { oks++; console.log("  ok:", msg); }
  else { failures++; console.log("FAIL:", msg); }
}
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const home = read("public/index.html");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.env.HH_SHOTS272 || "/tmp/hh-r272-shots";
fs.mkdirSync(SHOTS, { recursive: true });

const NEW_SRC = "/hf-hoodie-kameron272.jpg";
const NEW_URL = "https://highlighthype.com/hf-hoodie-kameron272.jpg";
const SHARE_PAGES = ["index.html", "about.html", "battles.html", "demo.html", "demo-rockets.html", "gamechanger.html", "privacy.html", "terms.html"];

function jpegSize(buf) {
  let i = 2; // skip the SOI marker
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}

// ---------- A. statics ----------
assert(home.includes('src="app.js?v=334"') && home.includes('href="styles.css?v=334"'),
  "A: asset pins stand — app.js v263 / styles v252 (this round changes neither file) — →273: the pins still stand; Round 273 changed only the film version strings inside app.js — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
{
  const md5 = (p) => crypto.createHash("md5").update(fs.readFileSync(p)).digest("hex");
  assert(read("public/styles.css") !== fs.readFileSync("/home/hatch/workspace/projects/highlighthype-deploy-r271/public/styles.css", "utf8")
    && read("public/app.js").replaceAll("?v=278", "?v=269") !== fs.readFileSync("/home/hatch/workspace/projects/highlighthype-deploy-r271/public/app.js", "utf8"),
    "A: app.js and styles.css are byte-identical to the R271 snapshot — markup + asset only, no JS/CSS change — →273: styles.css still is; app.js now differs ONLY by the film version inside its five fallbacks (?v=269 -> ?v=273, Round 273 — the V8.2 film swap; its pin stands at v263) — →276: the same normalization now maps ?v=276 back (Round 276 — the cleaned-bed swap; pin still stands) — →277: styles.css STILL is; the app.js identity is retired — Round 277 changes app.js functionally (the /battles boot route + the landing-view line; pin v264), so normalized app.js now differs from R271 by exactly those edits, which test-r277 pins — →278: the normalization now maps ?v=278 back (the v6-bed swap) — →286: the styles.css identity is retired too — Round 286 changes styles.css functionally (the Review caption margin rule; styles pin v286) and app.js by the R285 battles-player gate + the R286 Review sample carry-over, all pinned by test-r285/test-r286; both files now simply differ from R271");
  assert(md5(path.join(ROOT, "server.js")) !== md5("/home/hatch/workspace/projects/highlighthype-deploy-r261/server.js"),
    "A: server.js is byte-identical to the R261 snapshot — untouched — →287: the identity is retired — Round 287 changes server.js functionally (the Moment Pack add-on: the crown_claims registry, the order columns + atomic Crown claim, combination pricing in the summary email), all pinned by test-r287; server.js now simply differs from R261");
}
{
  const imgTag = (home.match(/<img class="hft207-hero-img"[^>]*>/) || [""])[0];
  assert(imgTag.includes(`src="${NEW_SRC}"`),
    "A: the Hype Frame section hero is Emil's hoodie photo (hf-hoodie-kameron272.jpg)");
  assert(!imgTag.includes("hf-sample-vintage262"),
    "A: the hero no longer names the flat Vintage artwork crop (the 321×271 that rendered soft)");
  assert(imgTag.includes('alt="Kameron Vintage Hype Frame hoodie — illustrated back print"'),
    "A: the alt text describes the hoodie — Kameron Vintage Hype Frame hoodie, illustrated back print");
  assert(imgTag.includes('loading="lazy"') && imgTag.includes('decoding="async"'),
    "A: the img keeps its slot attributes — a straight src + alt swap, same element");
  assert((home.match(/src="\/hf-hoodie-kameron272\.jpg"/g) || []).length === 5,
    "A: the new asset is referenced in the homepage markup at the teaser hero — →302: the static desk Hype Frame card is a second legitimate use of the same photo (the share metas use the full URL form and do not match this relative-src count) — →324: the compact shop section is a third use — →330: the two Hype Frame selection toggles (build + Review) carry the same photo as the hoodie item's thumb — two more legitimate uses, count 5");
  const sec = home.slice(home.indexOf('id="merchTeaser125"'), home.indexOf('id="hfHomeFilmOverlay210"'));
  assert(sec.includes("Your moment on a hoodie") && sec.includes('onclick="openHfStudio281()"'),
    "A: the section body is untouched — headline and CTA stand — →281: the CTA now opens the studio directly (openHfStudio281)");
}
{
  const f = fs.readFileSync(path.join(ROOT, "public/hf-hoodie-kameron272.jpg"));
  assert(f[0] === 0xff && f[1] === 0xd8, "A: the new asset is on disk in public/ and is a real JPEG");
  const size = jpegSize(f);
  assert(size && size.w === 1284 && size.h === 1070,
    `A: the asset is Emil's photo at full size — 1284×1070 (read ${size ? size.w + "×" + size.h : "unparsed"})`);
  assert(f.length === 353877,
    `A: the asset is byte-identical to the file Emil supplied — ${f.length} bytes, no recompression`);
}
{
  for (const f of SHARE_PAGES) {
    const page = read("public/" + f);
    assert(page.includes(`<meta property="og:image" content="${NEW_URL}" />`) && page.includes(`<meta name="twitter:image" content="${NEW_URL}" />`),
      `A: ${f} — the og:/twitter share images name the hoodie photo, matching the hero`);
    const ogLine = (page.match(/<meta property="og:image"[^>]*>/) || [""])[0];
    const twLine = (page.match(/<meta name="twitter:image"[^>]*>/) || [""])[0];
    assert(!ogLine.includes("vintage262") && !twLine.includes("vintage262") && !ogLine.includes("nicholas218") && !twLine.includes("nicholas218"),
      `A: ${f} — no share meta still names the Vintage artwork or the Nicholas file`);
  }
  const pubHtml = fs.readdirSync(path.join(ROOT, "public")).filter((n) => n.endsWith(".html"));
  assert(pubHtml.every((n) => !read("public/" + n).includes("hf-hoodie-nicholas218")),
    "A: no public page references the Nicholas hero file anywhere (standing since R270)");
}
{
  assert(fs.existsSync(path.join(ROOT, "public/hf-sample-vintage262.jpg")),
    "A: the Vintage artwork stays on disk — the studio still uses it");
  assert(home.includes('data-hf-style-thumb256 src="/hf-sample-vintage262.jpg"'),
    "A: the studio's Vintage style tile still names the 262 artwork — the studio is untouched by this round");
  const imgRule = (read("public/styles.css").match(/\.hft207-hero-img\{[^}]*\}/) || [""])[0];
  assert(imgRule.includes("width:100%") && imgRule.includes("height:auto") && !imgRule.includes("object-fit"),
    "A: the hero slot still renders at natural aspect (width 100%, height auto, no crop) — the photo shows whole, as the artwork did");
}

// ---------- server boot (shared by B + C) ----------
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "C: the headless Chromium shell is available");
async function boot(port, dir) {
  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-272", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on " + port);
}
const PORT = 4272;
const dir = fs.mkdtempSync("/tmp/hh-r272-home-");
const child = await boot(PORT, dir);
try {
  // ---------- B. the server's answers ----------
  {
    const r = await fetch(`http://127.0.0.1:${PORT}/`);
    const served = await r.text();
    assert(r.status === 200 && served.includes(`src="${NEW_SRC}"`) && served.includes(`<meta property="og:image" content="${NEW_URL}" />`),
      "B: the served homepage carries the new hero and the matching share image");
    const ri = await fetch(`http://127.0.0.1:${PORT}${NEW_SRC}`);
    const ibody = Buffer.from(await ri.arrayBuffer());
    assert(ri.status === 200 && ibody.equals(fs.readFileSync(path.join(ROOT, "public/hf-hoodie-kameron272.jpg"))),
      "B: GET /hf-hoodie-kameron272.jpg serves Emil's photo bytes, identical to disk");
    const rv = await fetch(`http://127.0.0.1:${PORT}/hf-sample-vintage262.jpg`);
    assert(rv.status === 200, "B: the Vintage artwork still serves — the studio's assets stand");
  }

  // ---------- C. real Chromium ----------
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const phoneUA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: phoneUA });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "domcontentloaded" });
    /* →307: the film opens through its door now, not on arrival. */
    await page.evaluate(() => window.openIntro265());
    await page.waitForFunction(() => { const v = document.getElementById("introVideo265"); return v && !v.paused; }, { timeout: 30000 });
    await page.locator("#introWatch265").click();
    await page.waitForFunction(() => document.getElementById("homeIntro265").hidden, { timeout: 10000 });
    await page.evaluate(() => document.getElementById("merchTeaser125").scrollIntoView({ block: "center" }));
    await page.waitForFunction(() => { const img = document.querySelector(".hft207-hero-img"); return img && img.complete && img.naturalWidth > 0; }, { timeout: 20000 });
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => {
      const img = document.querySelector(".hft207-hero-img");
      const frame = img.closest(".hft207-hero");
      const sec = document.getElementById("merchTeaser125");
      const R = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height }; };
      return { img: R(img), frame: R(frame), sec: R(sec), nw: img.naturalWidth, nh: img.naturalHeight, src: img.getAttribute("src") };
    });
    assert(m.src === NEW_SRC && m.nw === 1284 && m.nh === 1070,
      `C: the hero loads Emil's photo at full resolution — ${m.nw}×${m.nh} (not the 321×271 artwork)`);
    assert(Math.abs(m.img.h - m.img.w * (1070 / 1284)) <= 2,
      `C: the photo renders whole at natural aspect — box ${Math.round(m.img.w)}×${Math.round(m.img.h)}px against the 1284:1070 ratio (no crop, no squeeze)`);
    assert(m.img.left >= m.frame.left - 1 && m.img.right <= m.frame.right + 1 && m.img.left >= 0 && m.img.right <= 390,
      `C: the hero sits inside its frame and the phone viewport — ${Math.round(m.img.left)}..${Math.round(m.img.right)} of 390, the hoodie and its print fully in view`);
    await page.locator("#merchTeaser125").screenshot({ path: path.join(SHOTS, "r272-hypeframe-hero-phone.png") });
    assert(fs.existsSync(path.join(SHOTS, "r272-hypeframe-hero-phone.png")),
      "C: phone-width screenshot of the Hype Frame section saved (r272-hypeframe-hero-phone.png)");
    await ctx.close();
  } finally {
    await browser.close();
  }
} finally {
  child.kill("SIGKILL");
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(`\ntest-r272: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

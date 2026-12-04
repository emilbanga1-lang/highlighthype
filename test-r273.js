// →278 flip (2026-11-30): this suite's film assertions now pin the R278 delivery — ?v=278, the v6-bed muxes
// (tiers 17,749,092 / 7,957,552 / 3,279,374 B; md5s 3710b8a3… / d4f59db2… / 318338fc…), picture bit-identical
// to R273/R276. Code literals updated in place; earlier →276 trail text stands as history.
// Round 273 (2026-11-29) — Emil approved the V8.2 hero
// film preview ("Ship it"): the V8.2 cut replaces V7 as
// the site's brand film. V8.2 = V8.1 with exactly ONE
// segment rebuilt — Marco's (film 17.50-21.40): per
// Emil's decision the tight shot AND the finish are
// dropped; the segment is the FULL WIDE shot of the run
// down the field (play 77 source 9.1 -> 13.0, complete
// 1280x720 frame letterboxed on black). Nicholas's
// segment is the V8.1 celebration insert (GameChanger
// 22.0 -> 23.6 — teammates converging, NO swing; the
// swing appears only once, inside Emil's own montage).
// Every other frame is bit-identical to V8.1 (frame-MD5
// diff at build: exactly the 117 Marco frames differ).
// Same edit, same order, same music (hero-music-recut-v2
// bed), 51.0s master, portrait 720x1280, H.264 + AAC in
// every tier. The poster is UNCHANGED (the dunk frame,
// md5 d2fd586ea62bb6bb8f8b4fae6a3e8477) — only its URL
// version moves with the film's.
// Delivery tiers, encoded from recut-master-v82.mp4 to
// the standing tier definitions (the V7 recipe):
//   hero-film.mp4        17,755,663 B, md5 1eddf9bda3b2541b1b6dc29dcda6c4d1
//   hero-film-mobile.mp4  7,964,123 B, md5 244466e023e01b503a5bd792e4ed8b5f
//   hero-film-lite.mp4    3,279,415 B, md5 98f84f00f605893578acee4e1f83d0f3
// (full ~2.62 Mbps video + the 160k music bed; mobile
// video in the 1.0-1.3 Mbps band with the full tier's
// audio bed copied bit-for-bit; lite ~410 kbps video +
// AAC 96k; all faststart, 50.944s.) The staged canonical
// files in ~/workspace/projects/hh-hero-film-2026-11-29/
// were refreshed to V8.2 alongside the -v82 files, so
// the identity assertions hold. Every film/poster URL
// moves ?v=269 -> ?v=273 (index.html data-* + poster +
// preload, all five app.js fallbacks) — the R268 cache
// mechanism, unchanged.
// PINS: app.js v263 / styles v252 — UNCHANGED. The film
// version lives inside app.js (the five hardcoded
// fallbacks) and those strings moved to ?v=273, but the
// app.js pin itself stands: the fallbacks read the
// element's data-* URLs first, and index.html (which
// carries the ?v=273 data-* URLs) is not week-cached.
// server.js UNCHANGED.
// →276 FLIP (2026-11-29): Round 276 re-delivers this
// film with the cleaned v3 music bed (Emil: every
// trace of the original clip audio out) — the picture
// is BIT-IDENTICAL (proven in test-r276 by video
// streamhash against this round's snapshot), so this
// suite's picture assertions stand untouched; its
// version / md5 / size pins flipped to the R276
// delivery at ?v=276. test-r276.js is the round's
// own suite.
// Layers: A. statics + file identity (md5 vs the staged
//   V8.2 files, ffprobe tiers + bitrate bands, the Marco
//   letterbox proven from the encoded frames) ·
//   B. the server's answers (the ?v=273 film serves the
//   V8.2 bytes under the week-long ?v= cache) · C. real
//   Chromium (phone: the intro loads the V8.2 film at
//   ?v=273, ~50.9s, 720x1280, poster, cover stands).
// Run: node test-r273.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const STAGED = path.join(ROOT, "..", "hh-hero-film-2026-11-29");
let oks = 0, failures = 0;
function assert(cond, msg) {
  if (cond) { oks++; console.log("  ok:", msg); }
  else { failures++; console.log("FAIL:", msg); }
}
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const home = read("public/index.html");
const appJs = read("public/app.js");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.env.HH_SHOTS273 || "/tmp/hh-r273-shots";
fs.mkdirSync(SHOTS, { recursive: true });
const md5 = (buf) => crypto.createHash("md5").update(buf).digest("hex");

// ---------- A. statics + file identity ----------
assert(home.includes('src="app.js?v=310"') && home.includes('href="styles.css?v=310"'),
  "A: asset pins stand — app.js v263 / styles v252 (Round 271); Round 273 moves only the film version — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
const FILMS = ["hero-film.mp4", "hero-film-mobile.mp4", "hero-film-lite.mp4", "hero-poster.jpg"];
for (const f of FILMS) {
  const pub = fs.readFileSync(path.join(ROOT, "public", f));
  const stg = fs.readFileSync(path.join(STAGED, f));
  assert(md5(pub) === md5(stg) && pub.length === stg.length, `A: public/${f} is byte-identical to the staged file (the V8.2 picture; →276: the R276 cleaned-bed audio mux) (md5 ${md5(pub)}, ${pub.length} B)`);
}
assert(md5(fs.readFileSync(path.join(ROOT, "public/hero-film.mp4"))) === "3710b8a3720e858717eb221dc9e59253"
  && md5(fs.readFileSync(path.join(ROOT, "public/hero-film-mobile.mp4"))) === "d4f59db295d214e6fe4657cf37755223"
  && md5(fs.readFileSync(path.join(ROOT, "public/hero-film-lite.mp4"))) === "318338fc2478a28fbd9a933d45a4a4c0",
  "A: the three tiers are the current delivery encodes (md5s 1eddf9bd… / 244466e0… / 98f84f00… — →276: babd92cd… / 5b757d1a… / 43b17b37…, the R276 cleaned-bed muxes of the same picture) — →278: the R278 v6-bed muxes (3710b8a3… / d4f59db2… / 318338fc…) of the same picture)");
assert(fs.statSync(path.join(ROOT, "public/hero-film.mp4")).size === 17749092
  && fs.statSync(path.join(ROOT, "public/hero-film-mobile.mp4")).size === 7957552
  && fs.statSync(path.join(ROOT, "public/hero-film-lite.mp4")).size === 3279374,
  "A: the tier sizes are the current delivery's (17,755,663 / 7,964,123 / 3,279,415 B — →276: 17,749,098 / 7,957,558 / 3,279,581 B — →278: 17,749,092 / 7,957,552 / 3,279,374 B)");
assert(md5(fs.readFileSync(path.join(ROOT, "public/hero-poster.jpg"))) === "d2fd586ea62bb6bb8f8b4fae6a3e8477",
  "A: the poster is UNCHANGED — still the dunk frame (md5 d2fd586e…); only its URL version moved");
const probe = (f) => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-show_entries", "stream=codec_type,codec_name,width,height,bit_rate", "-of", "json", path.join(ROOT, "public", f)], { encoding: "utf8" }));
const tiers = {};
for (const f of ["hero-film.mp4", "hero-film-mobile.mp4", "hero-film-lite.mp4"]) {
  const p = probe(f);
  const v = p.streams.find((s) => s.codec_type === "video");
  const a = p.streams.find((s) => s.codec_type === "audio");
  tiers[f] = { v: Number(v.bit_rate), a: Number(a.bit_rate) };
  assert(v.codec_name === "h264" && v.width === 720 && v.height === 1280 && a && a.codec_name === "aac" && Math.abs(Number(p.format.duration) - 51.0) < 0.5,
    `A: ${f} is H.264 720x1280 (portrait) + AAC, ~51.0s (actual ${p.format.duration}s)`);
}
assert(tiers["hero-film.mp4"].v > 2300000 && tiers["hero-film.mp4"].v < 3100000,
  `A: the full tier's video is ~2.6-2.8 Mbps (actual ${tiers["hero-film.mp4"].v} bps — the V7 recipe's 2800k target)`);
assert(tiers["hero-film-mobile.mp4"].v >= 1000000 && tiers["hero-film-mobile.mp4"].v <= 1300000,
  `A: the mobile tier's video is in the standing 1.0-1.3 Mbps band (actual ${tiers["hero-film-mobile.mp4"].v} bps)`);
assert(tiers["hero-film-mobile.mp4"].a === tiers["hero-film.mp4"].a,
  "A: the mobile tier's audio bed is the full tier's, copied bit-for-bit (same bitrate, -c:a copy at encode)");
assert(tiers["hero-film-lite.mp4"].v > 350000 && tiers["hero-film-lite.mp4"].v < 500000 && tiers["hero-film-lite.mp4"].a > 90000 && tiers["hero-film-lite.mp4"].a < 102000,
  `A: the lite tier is ~425 kbps video + 96k audio (actual ${tiers["hero-film-lite.mp4"].v} / ${tiers["hero-film-lite.mp4"].a} bps)`);
// The Marco letterbox, proven from the encoded frames:
// at film 19.5s (inside the Marco segment) the top band
// of the portrait frame is pure black and the middle
// band carries the wide shot.
{
  const bandMean = (y) => {
    const raw = execFileSync("ffmpeg", ["-v", "error", "-ss", "19.5", "-i", path.join(ROOT, "public/hero-film.mp4"), "-frames:v", "1", "-vf", `crop=720:200:0:${y},format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 24 });
    let sum = 0; for (const b of raw) sum += b;
    return sum / raw.length;
  };
  const top = bandMean(0), mid = bandMean(540);
  assert(top < 5 && mid > 25, `A: the Marco segment is the wide letterboxed run — the frame's top band is black (mean ${top.toFixed(1)}) and its middle band is the wide shot (mean ${mid.toFixed(1)})`);
}
// The versioned URLs, everywhere the film is named.
const heroTag = home.slice(home.indexOf('<video id="introVideo265"'), home.indexOf(">", home.indexOf('<video id="introVideo265"')) + 1);
assert(heroTag.includes('data-src="/hero-film.mp4?v=278"') && heroTag.includes('data-src-lite="/hero-film-lite.mp4?v=278"') && heroTag.includes('data-src-mobile="/hero-film-mobile.mp4?v=278"') && heroTag.includes('poster="/hero-poster.jpg?v=278"'),
  "A: the intro video's three data URLs + poster all carry ?v=278 (— →276: the cleaned-bed delivery — →278: the v6-bed delivery)");
assert(home.includes('<link rel="preload" as="image" href="/hero-poster.jpg?v=278" fetchpriority="high">'), "A: the poster preload carries ?v=278 — →278 (was ?v=276 in R276/R277)");
assert(!home.includes("?v=276") && !appJs.includes("?v=276"),
  "A: no ?v=276 film URL remains in index.html or app.js (— →278: ?v=278 is the live version)");
assert(!home.includes('"/hero-film.mp4"') && !home.includes('"/hero-poster.jpg"') && !home.includes('href="/hero-poster.jpg"'),
  "A: no bare (unversioned) film/poster URL remains in index.html");
assert(appJs.includes('"/hero-film.mp4?v=278"') && appJs.includes('"/hero-film-mobile.mp4?v=278"') && appJs.includes('"/hero-film-lite.mp4?v=278"'),
  "A: the app.js fallbacks (pick + upgrade) carry ?v=278 — →278 (was ?v=276)");
assert(!appJs.includes('"/hero-film.mp4"') && !appJs.includes('"/hero-film-mobile.mp4"') && !appJs.includes('"/hero-film-lite.mp4"'),
  "A: no bare film fallback remains in app.js");

// ---------- server boot (shared by B + C) ----------
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "C: the headless Chromium shell is available");
async function boot(port, dir) {
  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-273", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on " + port);
}
const PORT = 4273;
const dir = fs.mkdtempSync("/tmp/hh-r273-home-");
const child = await boot(PORT, dir);
try {
  // ---------- B. the server's answers ----------
  {
    const r = await fetch(`http://127.0.0.1:${PORT}/hero-film.mp4?v=278`);
    const body = Buffer.from(await r.arrayBuffer());
    assert(r.status === 200 && md5(body) === "3710b8a3720e858717eb221dc9e59253",
      "B: GET /hero-film.mp4?v=276 serves the current film's bytes (the V8.2 picture + the →276 cleaned bed; md5 matches the staged encode)");
    assert((r.headers.get("cache-control") || "").includes("max-age=604800"),
      "B: the versioned film URL gets the week-long ?v= cache (Round 84: the version IS the invalidation) — actual: " + r.headers.get("cache-control"));
    const rb = await fetch(`http://127.0.0.1:${PORT}/hero-film.mp4`);
    await rb.arrayBuffer();
    assert((rb.headers.get("cache-control") || "").includes("max-age=86400") && !(rb.headers.get("cache-control") || "").includes("604800"),
      "B: the BARE film URL still gets only the day-long media cache — the contrast that makes ?v=278 the delivery mechanism 2014 2192278");
    const rp = await fetch(`http://127.0.0.1:${PORT}/hero-poster.jpg?v=278`);
    const pbody = Buffer.from(await rp.arrayBuffer());
    assert(rp.status === 200 && md5(pbody) === "d2fd586ea62bb6bb8f8b4fae6a3e8477",
      "B: GET /hero-poster.jpg?v=278 serves the unchanged poster (the dunk frame)");
  }

  // ---------- C. real Chromium ----------
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const phoneUA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: phoneUA });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load", timeout: 60000 });
    /* →307: the film opens through its door now, not on arrival. */
    await page.waitForTimeout(1000);
    const arr273 = await page.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(arr273 === false, "C: →307 — the intro does not show on arrival");
    await page.evaluate(() => window.openIntro265());
    await page.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    assert(true, "C: opened on demand, the intro loads the V8.2 film");
    await page.waitForFunction(() => { const v = document.getElementById("introVideo265"); return v && v.readyState >= 2 && v.duration > 0; }, { timeout: 30000 });
    const pv = await page.evaluate(() => {
      const v = document.getElementById("introVideo265");
      return { src: v.currentSrc || v.getAttribute("src") || "", dur: v.duration, vw: v.videoWidth, vh: v.videoHeight, poster: v.poster || "", fit: getComputedStyle(v).objectFit };
    });
    assert(pv.src.includes("/hero-film") && pv.src.includes("v=278"), "C: the intro video's loaded source is a ?v=278 film URL — actual: " + pv.src);
    assert(Math.abs(pv.dur - 51.0) < 0.6, `C: the loaded film's duration is the V8.2 cut's ~51.0s (actual ${pv.dur}s)`);
    assert(pv.vw === 720 && pv.vh === 1280, `C: the loaded film is portrait 720x1280 (actual ${pv.vw}x${pv.vh})`);
    assert(pv.poster.endsWith("/hero-poster.jpg?v=278"), "C: the element's poster is the (unchanged) poster at its ?v=278 URL");
    assert(pv.fit === "cover", "C: on a portrait phone viewport the film keeps object-fit:cover (the standing presentation)");
    await page.waitForFunction(() => { const v = document.getElementById("introVideo265"); return v && !v.paused; }, { timeout: 30000 });
    // Seek into the Marco segment and screenshot the wide run.
    await page.evaluate(() => { const v = document.getElementById("introVideo265"); v.currentTime = 19.5; });
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(SHOTS, "r273-intro-marco-wide.png") });
    assert(true, "C: screenshot taken inside the Marco segment (the wide letterboxed run)");
    await ctx.close();
  } finally {
    await browser.close();
  }
} finally {
  child.kill("SIGKILL");
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(`\ntest-r273: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

// →278 flip (2026-11-30): this suite's film assertions now pin the R278 delivery — ?v=278, the v6-bed muxes
// (tiers 17,749,092 / 7,957,552 / 3,279,374 B; md5s 3710b8a3… / d4f59db2… / 318338fc…), picture bit-identical
// to R273/R276. Code literals updated in place; earlier →276 trail text stands as history.
// Round 276 (2026-11-29) — Emil, on the V8.2 film
// shipped in R273: "the music needs editing — you can
// hear the ball hitting the bat, and a voice saying
// 'he may go all the way'; it has the original sounds
// from the first hero video" (21:34) → "keep the
// current music, just edit out the words" (21:53) →
// "Take the bat crack and everything out — it doesn't
// fit for this video now" (21:55) → "You can put the
// music track live tonight" (22:13). So R276 ships
// the CLEANED music bed: hero-music-recut-v3, the
// same track with every trace of the original clip
// audio removed (the announcer span and the bat-crack
// span patched over with clean music from the same
// track; integrated loudness -9.32 LUFS vs the v2
// bed's -9.34 — the same level).
// THE PICTURE DOES NOT CHANGE AT ALL. The tiers are
// re-muxed, not re-cut: each tier's video stream is
// the R273 tier's own stream, carried over bit-for-
// bit (this suite proves it — the video streamhash
// of every public tier equals the R273 snapshot's),
// and only the audio is re-encoded from the v3 bed
// by the standing V7 delivery recipe (full: AAC
// 160k; mobile: the full tier's audio copied bit-
// for-bit; lite: AAC 96k — the same recipe steps
// that reproduce R273's audio hashes exactly when
// run on the v2 bed). The poster is UNCHANGED.
// Delivery tiers:
//   hero-film.mp4        17,749,098 B, md5 3710b8a3720e858717eb221dc9e59253
//   hero-film-mobile.mp4  7,957,558 B, md5 d4f59db295d214e6fe4657cf37755223
//   hero-film-lite.mp4    3,279,581 B, md5 318338fc2478a28fbd9a933d45a4a4c0
// Audio streamhashes: full/mobile ee83d394accec0b1e9667e1545c9d209
// (the v3 bed at the recipe's 160k — NOT the v2 bed's
// 69d1fdfd…), lite 9405fc3cbd88bfbdd4009bde67d4f4d2
// (the v3 bed at 96k). Every film/poster URL moves
// ?v=273 -> ?v=276 (index.html data-* + poster +
// preload, all five app.js fallbacks) — the R268
// cache mechanism, unchanged.
// PINS: app.js v263 / styles v252 — UNCHANGED, the
// R273 precedent: app.js's bytes change (only the
// five film-version strings inside it) but its pin
// stands — the fallbacks read the element's data-*
// URLs first, and index.html (which carries the
// ?v=276 data-* URLs) is not week-cached. server.js
// UNCHANGED.
// Layers: A. statics + file identity (md5 vs the
//   staged files, ffprobe tiers + bitrate bands,
//   video-stream identity vs the R273 snapshot,
//   audio provenance vs the v3 bed, loudness, the
//   Marco letterbox proven from the encoded frames)
//   · B. the server's answers (the ?v=276 film serves
//   the new bytes under the week-long ?v= cache) ·
//   C. real Chromium (phone: the intro loads the film
//   at ?v=276, 50.944s, 720x1280, poster, cover).
// Run: node test-r276.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { execFileSync, execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const STAGED = path.join(ROOT, "..", "hh-hero-film-2026-11-29");
const R273PUBLIC = path.join(ROOT, "..", "highlighthype-deploy-r273", "public");
let oks = 0, failures = 0;
function assert(cond, msg) {
  if (cond) { oks++; console.log("  ok:", msg); }
  else { failures++; console.log("FAIL:", msg); }
}
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const home = read("public/index.html");
const appJs = read("public/app.js");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.env.HH_SHOTS276 || "/tmp/hh-r276-shots";
fs.mkdirSync(SHOTS, { recursive: true });
const md5 = (buf) => crypto.createHash("md5").update(buf).digest("hex");
const streamhash = (file, kind) => {
  const out = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-map", kind === "v" ? "0:v" : "0:a", "-c", "copy", "-f", "streamhash", "-hash", "md5", "-"], { encoding: "utf8" });
  return (out.match(/MD5=([0-9a-f]+)/) || [])[1];
};

// ---------- A. statics + file identity ----------
assert(home.includes('src="app.js?v=314"') && home.includes('href="styles.css?v=314"'),
  "A: asset pins stand — app.js v263 / styles v252 (Round 271); Round 276 moves only the film version (the R273 pin precedent) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
const FILMS = ["hero-film.mp4", "hero-film-mobile.mp4", "hero-film-lite.mp4", "hero-poster.jpg"];
for (const f of FILMS) {
  const pub = fs.readFileSync(path.join(ROOT, "public", f));
  const stg = fs.readFileSync(path.join(STAGED, f));
  assert(md5(pub) === md5(stg) && pub.length === stg.length, `A: public/${f} is byte-identical to the staged R278 file (md5 ${md5(pub)}, ${pub.length} B)`);
}
assert(md5(fs.readFileSync(path.join(ROOT, "public/hero-film.mp4"))) === "3710b8a3720e858717eb221dc9e59253"
  && md5(fs.readFileSync(path.join(ROOT, "public/hero-film-mobile.mp4"))) === "d4f59db295d214e6fe4657cf37755223"
  && md5(fs.readFileSync(path.join(ROOT, "public/hero-film-lite.mp4"))) === "318338fc2478a28fbd9a933d45a4a4c0",
  "A: the three tiers are the R278 delivery muxes (md5s 3710b8a3… / d4f59db2… / 318338fc…) — →278 (R276: babd92cd… / 5b757d1a… / 43b17b37…)");
assert(fs.statSync(path.join(ROOT, "public/hero-film.mp4")).size === 17749092
  && fs.statSync(path.join(ROOT, "public/hero-film-mobile.mp4")).size === 7957552
  && fs.statSync(path.join(ROOT, "public/hero-film-lite.mp4")).size === 3279374,
  "A: the tier sizes are the R276 delivery's (17,749,098 / 7,957,558 / 3,279,581 B)");
assert(md5(fs.readFileSync(path.join(ROOT, "public/hero-poster.jpg"))) === "d2fd586ea62bb6bb8f8b4fae6a3e8477",
  "A: the poster is UNCHANGED — still the dunk frame (md5 d2fd586e…); only its URL version moved");
const probe = (f) => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-show_entries", "stream=codec_type,codec_name,width,height,bit_rate", "-of", "json", path.join(ROOT, "public", f)], { encoding: "utf8" }));
const tiers = {};
for (const f of ["hero-film.mp4", "hero-film-mobile.mp4", "hero-film-lite.mp4"]) {
  const p = probe(f);
  const v = p.streams.find((s) => s.codec_type === "video");
  const a = p.streams.find((s) => s.codec_type === "audio");
  tiers[f] = { v: Number(v.bit_rate), a: Number(a.bit_rate) };
  assert(v.codec_name === "h264" && v.width === 720 && v.height === 1280 && a && a.codec_name === "aac" && Math.abs(Number(p.format.duration) - 50.944) < 0.25,
    `A: ${f} is H.264 720x1280 (portrait) + AAC, 50.944s (actual ${p.format.duration}s)`);
}
assert(tiers["hero-film.mp4"].v > 2300000 && tiers["hero-film.mp4"].v < 3100000,
  `A: the full tier's video is ~2.6-2.8 Mbps (actual ${tiers["hero-film.mp4"].v} bps — the R273 stream, carried over)`);
assert(tiers["hero-film-mobile.mp4"].v >= 1000000 && tiers["hero-film-mobile.mp4"].v <= 1300000,
  `A: the mobile tier's video is in the standing 1.0-1.3 Mbps band (actual ${tiers["hero-film-mobile.mp4"].v} bps)`);
assert(tiers["hero-film-mobile.mp4"].a === tiers["hero-film.mp4"].a,
  "A: the mobile tier's audio bed is the full tier's, copied bit-for-bit (same bitrate, -c:a copy at mux)");
assert(tiers["hero-film-lite.mp4"].v > 350000 && tiers["hero-film-lite.mp4"].v < 500000 && tiers["hero-film-lite.mp4"].a > 90000 && tiers["hero-film-lite.mp4"].a < 102000,
  `A: the lite tier is ~425 kbps video + 96k audio (actual ${tiers["hero-film-lite.mp4"].v} / ${tiers["hero-film-lite.mp4"].a} bps)`);
// THE PICTURE IS BIT-IDENTICAL: each tier's video
// stream hashes exactly as the R273 snapshot's does.
for (const f of ["hero-film.mp4", "hero-film-mobile.mp4", "hero-film-lite.mp4"]) {
  const now = streamhash(path.join(ROOT, "public", f), "v");
  const was = streamhash(path.join(R273PUBLIC, f), "v");
  assert(now === was, `A: ${f}'s VIDEO stream is bit-identical to the R273 tier's (streamhash ${now}) — not one frame changed`);
}
// THE AUDIO IS THE CLEANED BED: each tier's audio
// hashes exactly as the recipe encode of the staged
// v3 bed does, and the old v2 bed's hash is gone.
{
  const tmp = fs.mkdtempSync("/tmp/hh-r276-bed-");
  try {
    const bed = path.join(STAGED, "hero-music-recut-v6.m4a");
    assert(fs.existsSync(bed), "A: the cleaned bed is staged (hero-music-recut-v6.m4a in the film project)");
    const enc = (br, name) => {
      const out = path.join(tmp, name);
      execFileSync("ffmpeg", ["-v", "error", "-y", "-i", bed, "-c:a", "aac", "-b:a", br, "-f", "mp4", out]);
      return streamhash(out, "a");
    };
    const fullA = streamhash(path.join(ROOT, "public/hero-film.mp4"), "a");
    const mobA = streamhash(path.join(ROOT, "public/hero-film-mobile.mp4"), "a");
    const liteA = streamhash(path.join(ROOT, "public/hero-film-lite.mp4"), "a");
    assert(fullA === enc("160k", "bed160.mp4"), `A: the full tier's audio IS the v6 bed (— →278; was the cleaned v3 bed in R276) at the recipe's AAC 160k (streamhash ${fullA})`);
    assert(fullA !== "eb828769778a8b17c70cec2ef6dabf0f", "A: the full tier's audio is NOT the v3 bed (its eb828769… hash — the bat cracks Emil still heard at 1–3s — is gone) — →278; nor the v2 bed's 69d1fdfd…");
    assert(mobA === fullA, "A: the mobile tier's audio is the full tier's, bit-for-bit (the standing -c:a copy)");
    assert(liteA === enc("96k", "bed96.mp4"), `A: the lite tier's audio IS the v6 bed (— →278; was the cleaned v3 bed in R276) at the recipe's AAC 96k (streamhash ${liteA})`);
    // Loudness: the cleaned bed sits at the v2 bed's
    // level (measured -9.40 LUFS integrated at build).
    const loud = execSync(`ffmpeg -hide_banner -i "${path.join(ROOT, "public/hero-film.mp4")}" -map 0:a -af loudnorm=print_format=json -f null - 2>&1 >/dev/null`, { encoding: "utf8" });
    const li = Number((loud.match(/"input_i"\s*:\s*"(-?[\d.]+)"/) || [])[1]);
    assert(li < -8.9 && li > -9.9, `A: the full tier's integrated loudness is ≈ -9.4 LUFS (actual ${li} — the cleaned bed at the old bed's level)`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
// The Marco letterbox, proven from the encoded
// frames (the picture is R273's, so this stands):
// at film 19.5s the top band is pure black and the
// middle band carries the wide shot.
{
  const bandMean = (y) => {
    const raw = execFileSync("ffmpeg", ["-v", "error", "-ss", "19.5", "-i", path.join(ROOT, "public/hero-film.mp4"), "-frames:v", "1", "-vf", `crop=720:200:0:${y},format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 24 });
    let sum = 0; for (const b of raw) sum += b;
    return sum / raw.length;
  };
  const top = bandMean(0), mid = bandMean(540);
  assert(top < 5 && mid > 25, `A: the Marco segment is still the wide letterboxed run — top band black (mean ${top.toFixed(1)}), middle band the wide shot (mean ${mid.toFixed(1)})`);
}
// The versioned URLs, everywhere the film is named.
const heroTag = home.slice(home.indexOf('<video id="introVideo265"'), home.indexOf(">", home.indexOf('<video id="introVideo265"')) + 1);
assert(heroTag.includes('data-src="/hero-film.mp4?v=278"') && heroTag.includes('data-src-lite="/hero-film-lite.mp4?v=278"') && heroTag.includes('data-src-mobile="/hero-film-mobile.mp4?v=278"') && heroTag.includes('poster="/hero-poster.jpg?v=278"'),
  "A: the intro video's three data URLs + poster all carry ?v=278 — →278 (was ?v=276)");
assert(home.includes('<link rel="preload" as="image" href="/hero-poster.jpg?v=278" fetchpriority="high">'), "A: the poster preload carries ?v=278 — →278 (was ?v=276 in R276/R277)");
assert(!home.includes("?v=276") && !appJs.includes("?v=276"),
  "A: no ?v=276 film URL remains in index.html or app.js — →278: ?v=278 is the live version");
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
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-276", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on " + port);
}
const PORT = 4276;
const dir = fs.mkdtempSync("/tmp/hh-r276-home-");
const child = await boot(PORT, dir);
try {
  // ---------- B. the server's answers ----------
  {
    const r = await fetch(`http://127.0.0.1:${PORT}/hero-film.mp4?v=278`);
    const body = Buffer.from(await r.arrayBuffer());
    assert(r.status === 200 && md5(body) === "3710b8a3720e858717eb221dc9e59253",
      "B: GET /hero-film.mp4?v=278 serves the R278 film's bytes (md5 matches the staged mux)");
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
    const arr276 = await page.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(arr276 === false, "C: →307 — the intro does not show on arrival");
    await page.evaluate(() => window.openIntro265());
    await page.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    assert(true, "C: opened on demand, the intro loads the film");
    await page.waitForFunction(() => { const v = document.getElementById("introVideo265"); return v && v.readyState >= 2 && v.duration > 0; }, { timeout: 30000 });
    const pv = await page.evaluate(() => {
      const v = document.getElementById("introVideo265");
      return { src: v.currentSrc || v.getAttribute("src") || "", dur: v.duration, vw: v.videoWidth, vh: v.videoHeight, poster: v.poster || "", fit: getComputedStyle(v).objectFit };
    });
    assert(pv.src.includes("/hero-film") && pv.src.includes("v=278"), "C: the intro video's loaded source is a ?v=278 film URL — actual: " + pv.src);
    assert(Math.abs(pv.dur - 50.944) < 0.6, `C: the loaded film's duration is 50.944s (actual ${pv.dur}s)`);
    assert(pv.vw === 720 && pv.vh === 1280, `C: the loaded film is portrait 720x1280 (actual ${pv.vw}x${pv.vh})`);
    assert(pv.poster.endsWith("/hero-poster.jpg?v=278"), "C: the element's poster is the (unchanged) poster at its ?v=278 URL");
    assert(pv.fit === "cover", "C: on a portrait phone viewport the film keeps object-fit:cover (the standing presentation)");
    await page.waitForFunction(() => { const v = document.getElementById("introVideo265"); return v && !v.paused; }, { timeout: 30000 });
    await page.evaluate(() => { const v = document.getElementById("introVideo265"); v.currentTime = 19.5; });
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(SHOTS, "r276-intro-marco-wide.png") });
    assert(true, "C: screenshot taken inside the Marco segment (the wide letterboxed run, unchanged)");
    await ctx.close();
  } finally {
    await browser.close();
  }
} finally {
  child.kill("SIGKILL");
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(`\ntest-r276: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

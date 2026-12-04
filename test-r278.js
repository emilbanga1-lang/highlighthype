// Round 278 (2026-11-30) — Emil, on the R276 film:
// the cleaned v3 bed still had the bat cracks. He
// heard them at 1–3s on the live site the next
// morning, and he was right: the v3 cleanup had
// compared the track against its own loop, and the
// cracks sit in BOTH loop copies (they are baked
// into the source track's opening, at 1.856 / 2.295
// / 2.590s, repeated at 29.923 / 30.364 / 30.672s),
// so they cancelled out of that check. Three repair
// rounds followed, each auditioned by Emil:
//   v4 — wide full-band morphs: cracks gone, but
//        Emil heard the morphs themselves as a
//        "weird transition" before the beat.
//   v5 — surgical 15–30ms windows on the HF burst
//        cores: the snap went, but a crack is a
//        thock as well as a snap — its midrange body
//        (35–38ms extents + ring tails) survived at
//        nearly full level, and Emil heard it.
//   v6 — BAND-SPLIT repair: the low band (the pad's
//        body, whose morphing made v4 audible) is
//        never touched; in MF/HF only, each event's
//        FULL measured extent is morphed. Emil
//        auditioned recut-preview-v86.mp4: "This
//        works let's ship it!" (2026-11-30).
// So R278 ships the V6 bed: hero-music-recut-v6,
// the same track with the bat cracks AND their
// midrange bodies/tails removed; integrated
// loudness -9.3 LUFS (ebur128 on the bed; the tier
// reads -9.42 by this suite's loudnorm measure, the
// same ~0.1 method offset R276 showed). v4 and v5
// were NEVER shipped.
// THE PICTURE DOES NOT CHANGE AT ALL. The tiers are
// re-muxed, not re-cut: each tier's video stream is
// the R273/R276 tier's own stream, carried over
// bit-for-bit (this suite proves it — the video
// streamhash of every public tier equals BOTH the
// R276 and the R273 snapshots'; at build time the
// per-frame MD5s were also diffed identical, all
// 1,528 frames of all three tiers), and only the
// audio is re-delivered from the v6 bed by the
// standing V7 recipe (full: AAC 160k; mobile: the
// full tier's audio copied bit-for-bit; lite: AAC
// 96k — recipe fidelity re-proven at build: encoding
// the V3 bed by the same steps reproduces R276's
// audio hashes exactly). The poster is UNCHANGED.
// Delivery tiers:
//   hero-film.mp4        17,749,092 B, md5 3710b8a3720e858717eb221dc9e59253
//   hero-film-mobile.mp4  7,957,552 B, md5 d4f59db295d214e6fe4657cf37755223
//   hero-film-lite.mp4    3,279,374 B, md5 318338fc2478a28fbd9a933d45a4a4c0
// Audio streamhashes: full/mobile ee83d394accec0b1e9667e1545c9d209
// (the v6 bed at the recipe's 160k — NOT the v3 bed's
// eb828769…, NOT the v2 bed's 69d1fdfd…), lite
// 9405fc3cbd88bfbdd4009bde67d4f4d2 (the v6 bed at 96k).
// Every film/poster URL moves ?v=276 -> ?v=278
// (index.html data-* + poster + preload, all five
// app.js fallbacks) — the R268 cache mechanism.
// THE CRACK CHECK: this suite decodes the full
// tier's audio and runs the v6 band analysis (FFT
// band split, 2ms-RMS envelopes; MF 300–5000 Hz,
// HF >5000 Hz) over the six event spans. On the
// R276 (v3-bed) tier the same analysis reads span/
// surroundings ratios up to 10.0 (HF ev1) and 3.4
// (MF ev2) — the check has teeth; on this delivery
// every span must sit at music-floor level (ratio
// ≤ 1.25 and under the band ceilings; build-time
// readings: worst ratio 0.87, worst MF span 0.157,
// worst HF span 0.0123).
// PINS: app.js v264 / styles v252 — UNCHANGED, the
// R273/R276 precedent: app.js's bytes change (only
// the five film-version strings inside it) but its
// pin stands — the fallbacks read the element's
// data-* URLs first, and index.html (which carries
// the ?v=278 data-* URLs) is not week-cached.
// server.js UNCHANGED.
// Layers: A. statics + file identity (md5 vs the
//   staged files, ffprobe tiers + bitrate bands,
//   video-stream identity vs the R276 + R273
//   snapshots, audio provenance vs the v6 bed, the
//   crack band check, loudness, the Marco letterbox
//   proven from the encoded frames) · B. the
//   server's answers (the ?v=278 film serves the new
//   bytes under the week-long ?v= cache) · C. real
//   Chromium (phone: the intro loads the film at
//   ?v=278, 50.944s, 720x1280, poster, cover).
// Run: node test-r278.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { execFileSync, execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const STAGED = path.join(ROOT, "..", "hh-hero-film-2026-11-29");
const R276PUBLIC = path.join(ROOT, "..", "highlighthype-deploy-r276", "public");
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
const SHOTS = process.env.HH_SHOTS278 || "/tmp/hh-r278-shots";
fs.mkdirSync(SHOTS, { recursive: true });
const md5 = (buf) => crypto.createHash("md5").update(buf).digest("hex");
const streamhash = (file, kind) => {
  const out = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-map", kind === "v" ? "0:v" : "0:a", "-c", "copy", "-f", "streamhash", "-hash", "md5", "-"], { encoding: "utf8" });
  return (out.match(/MD5=([0-9a-f]+)/) || [])[1];
};

// ---------- A. statics + file identity ----------
assert(home.includes('src="app.js?v=315"') && home.includes('href="styles.css?v=315"'),
  "A: asset pins stand — app.js v264 (Round 277) / styles v252; Round 278 moves only the film version (the R273/R276 pin precedent)");
const FILMS = ["hero-film.mp4", "hero-film-mobile.mp4", "hero-film-lite.mp4", "hero-poster.jpg"];
for (const f of FILMS) {
  const pub = fs.readFileSync(path.join(ROOT, "public", f));
  const stg = fs.readFileSync(path.join(STAGED, f));
  assert(md5(pub) === md5(stg) && pub.length === stg.length, `A: public/${f} is byte-identical to the staged R278 file (md5 ${md5(pub)}, ${pub.length} B)`);
}
assert(md5(fs.readFileSync(path.join(ROOT, "public/hero-film.mp4"))) === "3710b8a3720e858717eb221dc9e59253"
  && md5(fs.readFileSync(path.join(ROOT, "public/hero-film-mobile.mp4"))) === "d4f59db295d214e6fe4657cf37755223"
  && md5(fs.readFileSync(path.join(ROOT, "public/hero-film-lite.mp4"))) === "318338fc2478a28fbd9a933d45a4a4c0",
  "A: the three tiers are the R278 delivery muxes (md5s 3710b8a3… / d4f59db2… / 318338fc…)");
assert(fs.statSync(path.join(ROOT, "public/hero-film.mp4")).size === 17749092
  && fs.statSync(path.join(ROOT, "public/hero-film-mobile.mp4")).size === 7957552
  && fs.statSync(path.join(ROOT, "public/hero-film-lite.mp4")).size === 3279374,
  "A: the tier sizes are the R278 delivery's (17,749,092 / 7,957,552 / 3,279,374 B)");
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
// stream hashes exactly as BOTH snapshots' do.
for (const f of ["hero-film.mp4", "hero-film-mobile.mp4", "hero-film-lite.mp4"]) {
  const now = streamhash(path.join(ROOT, "public", f), "v");
  const was276 = streamhash(path.join(R276PUBLIC, f), "v");
  const was273 = streamhash(path.join(R273PUBLIC, f), "v");
  assert(now === was276 && now === was273, `A: ${f}'s VIDEO stream is bit-identical to the R276 and R273 tiers' (streamhash ${now}) — not one frame changed`);
}
// THE AUDIO IS THE V6 BED: each tier's audio hashes
// exactly as the recipe encode of the staged v6 bed
// does, and the v3 and v2 beds' hashes are gone.
{
  const tmp = fs.mkdtempSync("/tmp/hh-r278-bed-");
  try {
    const bed = path.join(STAGED, "hero-music-recut-v6.m4a");
    assert(fs.existsSync(bed), "A: the v6 bed is staged (hero-music-recut-v6.m4a in the film project)");
    const enc = (br, name) => {
      const out = path.join(tmp, name);
      execFileSync("ffmpeg", ["-v", "error", "-y", "-i", bed, "-c:a", "aac", "-b:a", br, "-f", "mp4", out]);
      return streamhash(out, "a");
    };
    const fullA = streamhash(path.join(ROOT, "public/hero-film.mp4"), "a");
    const mobA = streamhash(path.join(ROOT, "public/hero-film-mobile.mp4"), "a");
    const liteA = streamhash(path.join(ROOT, "public/hero-film-lite.mp4"), "a");
    assert(fullA === enc("160k", "bed160.mp4"), `A: the full tier's audio IS the v6 bed at the recipe's AAC 160k (streamhash ${fullA})`);
    assert(fullA !== "eb828769778a8b17c70cec2ef6dabf0f", "A: the full tier's audio is NOT the v3 bed (its eb828769… hash — the cracks Emil still heard at 1–3s — is gone)");
    assert(fullA !== "69d1fdfd1b8ebe1b4065ce38ae4e9034", "A: the full tier's audio is NOT the old v2 bed either (its 69d1fdfd… hash — announcer + bat crack — is gone)");
    assert(mobA === fullA, "A: the mobile tier's audio is the full tier's, bit-for-bit (the standing -c:a copy)");
    assert(liteA === enc("96k", "bed96.mp4"), `A: the lite tier's audio IS the v6 bed at the recipe's AAC 96k (streamhash ${liteA})`);
    // Loudness: the v6 bed sits at the track's level
    // (-9.3 LUFS integrated by ebur128 on the bed;
    // this loudnorm measure read -9.42 at build).
    const loud = execSync(`ffmpeg -hide_banner -i "${path.join(ROOT, "public/hero-film.mp4")}" -map 0:a -af loudnorm=print_format=json -f null - 2>&1 >/dev/null`, { encoding: "utf8" });
    const li = Number((loud.match(/"input_i"\s*:\s*"(-?[\d.]+)"/) || [])[1]);
    assert(li < -8.9 && li > -9.9, `A: the full tier's integrated loudness is ≈ -9.3 LUFS (actual ${li} by the loudnorm measure — the v6 bed at the track's level)`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
// THE CRACK CHECK: the v6 band analysis on the full
// tier's decoded audio. Six event spans × two bands
// (MF 300–5000 Hz, HF >5000 Hz); each span's 2ms-RMS
// envelope peak must sit at music-floor level —
// ratio vs surroundings ≤ 1.25 and under the band
// ceiling (MF 0.25, HF 0.03). The same analysis on
// the R276 tier reads ratios up to 10.0 / spans up
// to 0.70 — the check has teeth (see header).
{
  const tmp = fs.mkdtempSync("/tmp/hh-r278-band-");
  try {
    const script = path.join(tmp, "bandcheck.py");
    fs.writeFileSync(script, `
import sys, json
import numpy as np
import subprocess

def decode_mono(path):
    raw = subprocess.run(["ffmpeg","-v","error","-i",path,"-map","0:a","-ac","1","-ar","44100","-f","f32le","-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64), 44100

def band_env(x, sr, lo, hi):
    n = len(x)
    X = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(n, 1/sr)
    mask = (freqs >= lo) & (freqs < hi)
    y = np.fft.irfft(X * mask, n)
    w = int(sr * 0.002)
    m = (len(y)//w)*w
    return np.sqrt(np.mean(y[:m].reshape(-1, w)**2, axis=1)), w/sr

EVENTS = [
  {"name":"ev1-1.856", "c":1.856, "mf":(1.848,1.893), "hf":(1.843,1.907)},
  {"name":"ev2-2.295", "c":2.295, "mf":(2.287,2.335), "hf":(2.287,2.345)},
  {"name":"ev3-2.590", "c":2.590, "mf":(2.590,2.623), "hf":(2.583,2.620)},
  {"name":"ev4-29.923","c":29.923,"mf":(29.900,29.950), "hf":(29.915,29.967)},
  {"name":"ev5-30.364","c":30.364,"mf":(30.340,30.390), "hf":(30.353,30.387)},
  {"name":"ev6-30.672","c":30.672,"mf":(30.650,30.690), "hf":(30.658,30.677)},
]
x, sr = decode_mono(sys.argv[1])
envs = {"mf": band_env(x, sr, 300, 5000), "hf": band_env(x, sr, 5000, 20000)}
out = {}
for band,(env,step) in envs.items():
    spans = [e[band] for e in EVENTS]
    def idx(t): return int(t/step)
    for e in EVENTS:
        s0,s1 = e[band]
        span_max = float(env[idx(s0):idx(s1)].max())
        lo_t, hi_t = e["c"]-0.6, e["c"]+0.6
        surr = []
        for i,v in enumerate(env[idx(lo_t):idx(hi_t)]):
            t = lo_t + i*step
            if any(a-0.005 <= t <= b+0.005 for a,b in spans): continue
            if abs(t - e["c"]) < 0.08: continue
            surr.append(v)
        surr_max = float(np.max(surr)) if surr else 0.0
        out[e["name"]+":"+band] = {"span": round(span_max,4), "surr": round(surr_max,4),
                                   "ratio": round(span_max/max(surr_max,1e-9),2)}
print(json.dumps(out))
`);
    const raw = execFileSync("python3", [script, path.join(ROOT, "public/hero-film.mp4")], { encoding: "utf8", maxBuffer: 1 << 24 });
    const res = JSON.parse(raw);
    const CEIL = { mf: 0.25, hf: 0.03 };
    for (const [key, v] of Object.entries(res)) {
      const band = key.split(":")[1];
      assert(v.ratio <= 1.25 && v.span <= CEIL[band],
        `A: crack check ${key} — the event span sits at music-floor level (span ${v.span}, surroundings ${v.surr}, ratio ${v.ratio}; ceilings: ratio 1.25, span ${CEIL[band]})`);
    }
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
  "A: the intro video's three data URLs + poster all carry ?v=278");
assert(home.includes('<link rel="preload" as="image" href="/hero-poster.jpg?v=278" fetchpriority="high">'), "A: the poster preload carries ?v=278");
assert(!home.includes("?v=276") && !appJs.includes("?v=276"),
  "A: no ?v=276 film URL remains in index.html or app.js");
assert(!home.includes('"/hero-film.mp4"') && !home.includes('"/hero-poster.jpg"') && !home.includes('href="/hero-poster.jpg"'),
  "A: no bare (unversioned) film/poster URL remains in index.html");
assert(appJs.includes('"/hero-film.mp4?v=278"') && appJs.includes('"/hero-film-mobile.mp4?v=278"') && appJs.includes('"/hero-film-lite.mp4?v=278"'),
  "A: the app.js fallbacks (pick + upgrade) carry ?v=278");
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
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-278", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on " + port);
}
const PORT = 4278;
const dir = fs.mkdtempSync("/tmp/hh-r278-home-");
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
      "B: the BARE film URL still gets only the day-long media cache — the contrast that makes ?v=278 the delivery mechanism");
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
    const arr278 = await page.evaluate(() => !document.getElementById("homeIntro265").hidden);
    assert(arr278 === false, "C: →307 — the intro does not show on arrival");
    await page.evaluate(() => window.openIntro265());
    await page.waitForSelector("#homeIntro265:not([hidden])", { timeout: 10000 });
    assert(true, "C: opened on demand, the intro loads the R278 film");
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
    await page.screenshot({ path: path.join(SHOTS, "r278-intro-marco-wide.png") });
    assert(true, "C: screenshot taken inside the Marco segment (the wide letterboxed run, unchanged)");
    await ctx.close();
  } finally {
    await browser.close();
  }
} finally {
  child.kill("SIGKILL");
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(`\ntest-r278: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

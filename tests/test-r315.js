/* Round 315 (2026-12-04, Emil — long mobile load times):
   the PERFORMANCE round. Measured live before the build:
   the hero's streaming rendition is 3,511,862 bytes (play
   75's clip runs 60s at 1280×720) and the posters are full
   camera frames (152–387 KB) served into small tiles and
   64px thumbs — ≈5 MB before the phone homepage looked
   complete. This round cuts bytes, never pixels:
   (1) POSTER DERIVATIVES — the server generates
   poster-<id>-640.jpg / poster-<id>-320.jpg siblings (fit
   inside a 640 / 320 box, aspect kept, resize only) lazily
   on first request and regenerates them when the source
   poster is rewritten. Tiles / rail / Watch grid / battle
   cards ride the 640, leaderboard thumbs the 320, the
   feed + play detail keep the FULL poster.
   (2) PHONE HERO ENCODE — an 854-wide sibling of each
   play's master file (<master-base>-m.mp4 — the name rides
   the master so it is stable across the rendition's own
   creation; the encode's source is the rendition),
   exposed additively as stream_url_m; the homepage hero
   picks it at ≤1023px at render time and keeps stream_url
   at desktop widths. The feed never reads it.
   (3) LOADING PRIORITIES — below-fold homepage stills
   (Hype of the Month thumbs, Watch grid posters, battle
   teasers, the mobile merch pair's card fan) carry
   loading="lazy" decoding="async"; the More Plays rail
   stays eager on its 640 variants; the hero is never lazy.
   BOOT NOTE: unlike most suites this one boots with ffmpeg
   ENABLED (no HH_NO_FFMPEG, no HH_NO_STREAM192) — the
   derivatives and encodes under test are ffmpeg products.
   Every other pipeline stage stays off, so the pinned
   fixture is never re-processed. FIXTURE pinned to the
   2026-12-02 nightly per the standing rule: the featured
   (hero) play is Charlotte (79); play 75 carries the
   byte-bound assertion (its 3.51 MB rendition is the
   measured worst case). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
const FIXTURE = path.join(NIGHTLY, "2026-12-02", "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: the 2026-12-02 nightly backup DB exists");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r315-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
fs.cpSync(path.join(NIGHTLY, "2026-12-02", "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });
const UP = path.join(DATA_DIR, "uploads");
const SHOTS = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r315-shots-"));

let ffprobe = "ffprobe";
try { ffprobe = createRequire(import.meta.url)("@ffprobe-installer/ffprobe").path || "ffprobe"; } catch { /* PATH fallback */ }
const probeDims = (file) => {
  const out = execFileSync(ffprobe, ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file], { timeout: 20000 }).toString().trim();
  const [w, h] = out.split(",").map(Number);
  return { w, h };
};

const PORT = 9015, BASE = `http://127.0.0.1:${PORT}`;
const server = spawn(process.execPath, ["server.js"], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT), DATA_DIR, OWNER_TOKEN: "r315-owner-token",
    SMTP_USER: "owner@example.com", SMTP_PASS: "x",
    HH_MAIL_CAPTURE: path.join(DATA_DIR, "mail.jsonl"),
    OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "",
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1",
    HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", (d) => (serverLog += d));
server.stderr.on("data", (d) => (serverLog += d));

const getHighlights = async () => {
  const r = await fetch(BASE + "/api/highlights?division=all&sort=newest");
  const j = await r.json();
  return j.highlights || [];
};

let browser = null;
try {
  for (let i = 0; i < 60; i++) { try { const h = await fetch(BASE + "/api/health"); if (h.ok) break; } catch { /* not up yet */ } await sleep(500); }

  /* ---------- S. statics ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=328"'), "S: app.js pin is v316");
  assert(home.includes('href="styles.css?v=328"'), "S: styles pin is v316");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  assert(appSrc.includes("function posterVar315") && appSrc.includes("function heroSrc315") && appSrc.includes("stream_url_m"), "S: the R315 client helpers ship (posterVar315 / heroSrc315 / stream_url_m)");
  const srvSrc = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  assert(srvSrc.includes("r315EnsurePosterVariant") && srvSrc.includes("r315EnsureStreamM") && srvSrc.includes("stream_url_m"), "S: the R315 server machinery ships (variant ensure / mobile ensure / stream_url_m)");

  /* ---------- A. the phone hero encode (backfill) ---------- */
  // The boot backfill encodes every file play sequentially;
  // poll the payload until the two plays under test carry
  // their mobile encodes (420s cap — the shared box encodes
  // a 60s clip in tens of seconds, and 15 plays queue ahead).
  let p75 = null, p79 = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 420000) {
    const plays = await getHighlights();
    p75 = plays.find((p) => p.id === 75) || null;
    p79 = plays.find((p) => p.id === 79) || null;
    if (p75 && p75.stream_url_m && p79 && p79.stream_url_m) break;
    await sleep(3000);
  }
  assert(!!(p75 && p75.stream_url_m), "A1: play 75's payload carries stream_url_m after the boot backfill");
  assert(!!(p79 && p79.stream_url_m), "A1: play 79's payload carries stream_url_m after the boot backfill");
  if (p75 && p75.stream_url_m) {
    assert(p75.stream_url_m === "/uploads/" + path.basename(p75.media_url).replace(/\.[^.]+$/, "") + "-m.mp4", "A1: stream_url_m names the master-named -m sibling (" + p75.stream_url_m + ")");
    const mFile = path.join(UP, path.basename(p75.stream_url_m));
    const sFile = path.join(UP, path.basename(p75.stream_url));
    assert(fs.existsSync(mFile), "A2: the mobile encode exists on disk");
    if (fs.existsSync(mFile) && fs.existsSync(sFile)) {
      const mB = fs.statSync(mFile).size, sB = fs.statSync(sFile).size;
      assert(mB <= 1600000, `A2: play 75's mobile encode is ≤1.6 MB (${mB} bytes vs the rendition's ${sB})`);
      assert(mB < sB, "A2: the mobile encode is smaller than the rendition it derives from");
      const dims = probeDims(mFile);
      assert(dims.w === 854 && dims.h === 480, `A3: the mobile encode is 854 wide (${dims.w}x${dims.h})`);
    }
  }
  if (p79 && p79.stream_url_m) {
    const dims79 = probeDims(path.join(UP, path.basename(p79.stream_url_m)));
    assert(dims79.w === 672, `A3: a sub-854 rendition is never upscaled (play 79 stays ${dims79.w} wide)`);
  }
  const allPlays = await getHighlights();
  const filePlays = allPlays.filter((p) => p.media_kind === "file");
  assert(filePlays.length >= 9 && filePlays.every((p) => !p.stream_url || !!p.stream_url_m), "A4: every file play with a rendition carries a mobile encode — →320: the floor is 9, not 10 (the six sample plays were removed at boot, item 11; 15 fixture plays − 6 samples = 9)");

  /* ---------- B. poster derivatives over HTTP ---------- */
  const fetchBytes = async (u) => { const r = await fetch(BASE + u); return { status: r.status, type: r.headers.get("content-type") || "", bytes: (await r.arrayBuffer()).byteLength }; };
  const v75_640 = await fetchBytes("/uploads/poster-75-640.jpg");
  assert(v75_640.status === 200 && v75_640.type.includes("image/jpeg"), "B1: poster-75-640.jpg serves 200 image/jpeg");
  assert(v75_640.bytes >= 15000 && v75_640.bytes <= 90000, `B1: the 640 variant is right-sized (${v75_640.bytes} bytes vs 216,074 full)`);
  const v75_320 = await fetchBytes("/uploads/poster-75-320.jpg");
  assert(v75_320.status === 200 && v75_320.bytes >= 5000 && v75_320.bytes <= 30000, `B2: the 320 variant is right-sized (${v75_320.bytes} bytes)`);
  const v66_640 = await fetchBytes("/uploads/poster-66-640.jpg");
  assert(v66_640.status === 200 && v66_640.bytes >= 15000 && v66_640.bytes <= 90000, `B3: a portrait poster's 640 variant is right-sized too (${v66_640.bytes} bytes vs 386,739 full)`);
  const d640 = probeDims(path.join(UP, "poster-75-640.jpg"));
  assert(Math.max(d640.w, d640.h) <= 640 && Math.max(d640.w, d640.h) >= 600, `B4: the 640 variant fits the 640 box (${d640.w}x${d640.h} from 1672x941 — resize only, aspect kept)`);
  const d320 = probeDims(path.join(UP, "poster-75-320.jpg"));
  assert(Math.max(d320.w, d320.h) <= 320, `B4: the 320 variant fits the 320 box (${d320.w}x${d320.h})`);
  const miss = await fetchBytes("/uploads/poster-999-640.jpg");
  assert(miss.status === 404, "B5: a variant for a play with no poster 404s (no phantom image)");

  /* ---------- C. variant freshness ---------- */
  // Simulate a poster re-pick / fence clean: the source
  // poster is rewritten in place (same filename, new bytes,
  // newer mtime). The next variant request must serve the
  // NEW frame's derivative, and restoring the source must
  // flip it back.
  const before79 = await fetchBytes("/uploads/poster-79-640.jpg");
  fs.copyFileSync(path.join(UP, "poster-51.jpg"), path.join(UP, "poster-79.jpg"));
  await sleep(1200);
  const swapped79 = await fetchBytes("/uploads/poster-79-640.jpg");
  const ref51 = await fetchBytes("/uploads/poster-51-640.jpg");
  assert(swapped79.bytes === ref51.bytes && swapped79.bytes !== before79.bytes, `C1: after the source poster is rewritten in place, its variant regenerates (${before79.bytes} → ${swapped79.bytes} bytes = poster-51's variant)`);
  fs.copyFileSync(path.join(NIGHTLY, "2026-12-02", "uploads", "poster-79.jpg"), path.join(UP, "poster-79.jpg"));
  await sleep(1200);
  const restored79 = await fetchBytes("/uploads/poster-79-640.jpg");
  assert(restored79.bytes === before79.bytes, "C2: restoring the source poster flips the variant back");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

  /* ---------- D. phone: the hero picks the phone encode + 640 poster ---------- */
  const ctxD = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageD = await ctxD.newPage();
  pageD.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
  await pageD.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const heroD = await pageD.evaluate(() => {
    const hero = document.querySelector("#hm309Hero");
    const v = hero.querySelector(".hd306-video");
    const frame = hero.querySelector(".hm311-frame");
    return { src: v ? v.getAttribute("src") || "" : "", poster: v ? v.getAttribute("poster") || "" : "",
      clean: !!frame && !frame.querySelector(".hd302-hero-btn") && !frame.querySelector(".hd302-hero-title"),
      link: !!hero.querySelector(".hero-watch326"), frameRole: frame ? frame.getAttribute("role") : "" };
  });
  assert(heroD.src.includes(path.basename(p79.media_url).replace(/\.[^.]+$/, "") + "-m.mp4"), "D1: at 390px the hero video loads the PHONE encode (" + heroD.src.split("/").pop() + ")");
  assert(p79 && heroD.src === p79.stream_url_m, "D1: and it is the featured play's own mobile encode, not its full rendition");
  assert(heroD.poster.includes("poster-79-640.jpg"), "D2: at 390px the hero poster is the 640 variant (" + heroD.poster.split("/").pop() + ")");
  assert(heroD.clean && heroD.link && heroD.frameRole === "button", "D3: the R314 hero structure is intact — clean frame (tap target), copy below, text link — →326: the link rides the video as the watch label");

  /* ---------- E. phone: surface wiring (rail / thumbs / teaser / pair) ---------- */
  await pageD.evaluate(() => { try { const e71 = { ...ALL_PLAYS.find((p) => p.id === 71), voteCount: 0, hasVoted: false }; if (CONTEST.entries.length < 2) CONTEST.entries = [CONTEST.entries[0], e71]; renderHomeLb230(); } catch (e) {} }); /* →326: the card's fame rows live in race mode now — drive a second entry in before reading them */
  await sleep(300);
  const surfE = await pageD.evaluate(() => {
    const pick = (sel) => [...document.querySelectorAll(sel)].map((img) => ({ src: img.getAttribute("src") || "", loading: img.getAttribute("loading") || "", decoding: img.getAttribute("decoding") || "" }));
    return { rail: pick("#homeMoreGrid230 .hm230-media img"),
      thumbs: pick("#homeLb230 .fame-thumb134 img"),
      teaser: pick("#homeBattle230 .hb255-side img"),
      pairFan: pick("#homeShop324 .hs324-img") };
  });
  assert(surfE.rail.length >= 1 && surfE.rail.every((i) => i.src.includes("-640.jpg")), "E1: More Plays rail stills ride the 640 variant (" + surfE.rail.length + " tiles)");
  assert(surfE.rail.every((i) => i.loading !== "lazy"), "E1: and the rail stays EAGER (the R234 lesson — lazy homepage stills painted black behind video traffic)");
  assert(surfE.thumbs.length >= 1 && surfE.thumbs.every((i) => i.src.includes("-320.jpg") && i.loading === "lazy" && i.decoding === "async"), "E2: Hype of the Month thumbs ride the 320 variant, lazy + async (" + surfE.thumbs.length + " rows)");
  if (surfE.teaser.length) assert(surfE.teaser.every((i) => i.src.includes("-640.jpg") && i.loading === "lazy"), "E3: the battle teaser's stills ride the 640 variant, lazy");
  else console.log("  (note: no daily battle teaser on this fixture — E3 teaser assertions skipped)");
  assert(surfE.pairFan.length === 1 && surfE.pairFan.every((i) => i.loading === "lazy" && i.decoding === "async"), "E4: →324 — the merch block is the compact shop section now: its single Kameron hoodie still is lazy + async (the pair's five-image fan left with the pair)");

  /* ---------- F. the feed keeps its full-size sources ---------- */
  await pageD.evaluate(() => { homeOpenPlay232(79); });
  await sleep(1200);
  const feedF = await pageD.evaluate(() => {
    if (!feed189.open) return { open: false };
    const id = feed189.ids[feed189.index];
    const v = document.querySelector(`.feed189-slide[data-feed-slide="${id}"] .feed189-fit`);
    return { open: true, id, tag: v ? v.tagName : "", src: v ? v.getAttribute("src") || "" : "", poster: v ? v.getAttribute("poster") || "" : "" };
  });
  assert(feedF.open === true && feedF.id === 79, "F1: the feed opens from the hero door AT the featured play (id " + feedF.id + ")");
  assert(feedF.src && !/-m\.mp4$/.test(feedF.src.split("?")[0]), "F2: the feed does NOT use the phone hero encode (" + (feedF.src || "").split("/").pop() + ")");
  assert(feedF.poster.includes("poster-79.jpg") && !feedF.poster.includes("-640") && !feedF.poster.includes("-320"), "F3: the feed keeps the FULL poster (" + (feedF.poster || "").split("/").pop() + ")");
  await pageD.click("#feedClose189");
  await sleep(500);

  /* ---------- G. desktop: the hero is byte-for-byte the pre-315 pick ---------- */
  const ctxG = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageG = await ctxG.newPage();
  await pageG.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const deskG = await pageG.evaluate(() => {
    const v = document.querySelector("#hd302Hero .hd306-video");
    const grid = [...document.querySelectorAll("#hd302WatchGrid .hd302-tile-media img")].map((img) => ({ src: img.getAttribute("src") || "", loading: img.getAttribute("loading") || "" }));
    return { src: v ? v.getAttribute("src") || "" : "", poster: v ? v.getAttribute("poster") || "" : "", grid };
  });
  assert(deskG.src === (p79 ? p79.stream_url : null), "G1: at 1280px the desktop hero loads stream_url exactly (" + deskG.src.split("/").pop() + ")");
  assert(deskG.poster.includes("poster-79.jpg") && !deskG.poster.includes("-640") && !deskG.poster.includes("-320"), "G2: at 1280px the desktop hero poster is the FULL poster");
  assert(deskG.grid.length >= 1 && deskG.grid.every((i) => i.src.includes("-640.jpg") && i.loading === "lazy"), "G3: the desktop Watch grid posters ride the 640 variant, lazy (" + deskG.grid.length + " tiles)");

  console.log(`test-r315: ${ok} passed, ${failed} failed`);
  console.log("shots: " + SHOTS);
  if (failed) { console.log(serverLog.slice(-800)); process.exitCode = 1; }
} catch (e) {
  failed++;
  console.log("  ✗ suite error:", String(e && e.message || e).slice(0, 300));
  console.log(serverLog.slice(-800));
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
  try { fs.rmSync(DATA_DIR, { recursive: true, force: true }); } catch { /* tmp litter is reaped by the OS */ }
}

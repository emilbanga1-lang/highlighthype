// Round 251 test: Emil (2026-11-28, on his iPhone) — opening
// All Hypes from the hamburger menu, "the videos take a while
// to load... They are loading as I scroll."
//
// DIAGNOSIS (verified in the code + the served files before
// any fix was written):
// 1. The board already serves the RIGHT file: playSrc192
//    resolves every in-page player to the Round 192 streaming
//    rendition (faststart H.264, ~0.5–1.5 MB, fit 1280×720)
//    whenever one exists, and /uploads serves RFC-correct
//    Range responses with year-long immutable caching. The
//    masters (up to ~18 MB) never reach a board tile that has
//    a rendition. NOT the cause.
// 2. The Round 233 gate held the POSTER hostage with the
//    video: a gated tile rendered with no src AND no poster,
//    and bindTileGate233 assigned poster + src together only
//    when the tile entered the 400px observer band. So every
//    tile sat BLACK until the gate fired, then its poster
//    (~50–180 KB) and its rendition (~1 MB) started fetching
//    at the same instant, racing each other and every other
//    tile entering the band, on the one small server. 400px
//    is ~⅓ of a phone viewport — at scroll speed the fetch
//    barely started before the tile was on screen, and the
//    poster that could have painted instantly arrived behind
//    video bytes. THE cause — of both the black tiles and the
//    slow first frames Emil saw while scrolling.
//
// THE FIX (client-only; server.js untouched):
// A. fameThumbHtml's gate233 form ships the poster IN the
//    markup as the video's poster attribute (data-src233 /
//    data-poster233 ride along exactly as before). The poster
//    paints from first render, decoupled from the gate and
//    the video fetch; native poster semantics hold it until
//    the first frame renders (no black flash), and an
//    unloaded tile falls back to a poster already on screen.
//    Render still carries zero video fetch state: no src,
//    preload="none", no autoplay.
// B. The gate observer's rootMargin grows 400px → 100% (one
//    full viewport): an approaching tile's rendition starts
//    fetching a whole screen early and can finish behind its
//    poster before the tile is visible. Tiles beyond the
//    margin still fetch zero video bytes.
//
// MEASURED (fixture board: 10 plays, ~0.9 MB renditions,
// ~53 KB posters, Chromium at 390×844 throttled to 3 Mbps /
// 50 ms — full method + numbers in R251-NOTES.md):
// - Render probe with every /uploads request aborted:
//   tiles carrying a poster attribute 0/10 → 10/10; tiles
//   carrying a src 0/10 → 0/10.
// - Jump-scroll trajectory: BEFORE, the destination tile had
//   no src and no poster at scroll start (black box); its src
//   attached ~1.5 s in, when it entered the 400px band.
//   AFTER, its poster was already painted and its src was
//   attached from the first sample (full-viewport margin).
//
// Pins: app.js v245 / styles v234.
// Run: node test-r251.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { spawn } from "node:child_process";

const ROOT = new URL(".", import.meta.url).pathname;
const assert = (cond, msg) => { if (!cond) throw new Error("FAIL: " + msg); console.log("ok -", msg); };

const home = fs.readFileSync(path.join(ROOT, "public/index.html"), "utf8");
const appJs = fs.readFileSync(path.join(ROOT, "public/app.js"), "utf8");
const css = fs.readFileSync(path.join(ROOT, "public/styles.css"), "utf8");
const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");

// ---- A. pins ----
assert(home.includes('href="styles.css?v=318"') && home.includes('src="app.js?v=318"'), "A: asset pins — app.js v245 / styles v234 (Round 251) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
assert(css.includes("Round 251"), "A: styles.css carries the Round 251 marker note at the tile-media rules");

// ---- B. statics: the fix's shape ----
const fameFn = appJs.slice(appJs.indexOf("function fameThumbHtml"), appJs.indexOf("/* Round 134: one Hall of Fame row"));
assert(fameFn.includes('data-poster233="${esc(poster233)}" poster="${esc(poster233)}"'), "B: the gated form ships the poster attribute alongside data-poster233");
const gatedLine = fameFn.split("\n").find((l) => l.includes("tile-vid233"));
assert(gatedLine && !gatedLine.includes("autoplay") && !gatedLine.includes(" src=") && gatedLine.includes('preload="none"'), "B: the gated template line still carries NO src and NO autoplay, at preload=\"none\" — zero video fetch state at render");
assert(appJs.includes('rootMargin: "100% 0px 100% 0px"'), "B: the gate observer's rootMargin is a full viewport (100%) — was 400px in Rounds 233–250");
assert(!appJs.includes('rootMargin: "400px 0px 400px 0px"'), "B: the old 400px margin is gone");
assert(fameFn.includes('opts.rest133 ? "" : " autoplay"') && fameFn.includes('preload="metadata"></video>'), "B: the legacy fameThumbHtml form is intact (rest133 rests; other legacy callers autoplay at preload=\"metadata\")");
const srcFn = appJs.slice(appJs.indexOf("function playSrc192"), appJs.indexOf("/* ---------------- Round 217"));
assert(srcFn.includes('if (h.media_kind === "file" && h.stream_url) return h.stream_url;'), "B: playSrc192 still prefers the streaming rendition — the board never served masters; that was not the bug");
assert(serverJs.includes('"-movflags", "+faststart"') || serverJs.includes("+faststart"), "B: the rendition encode is still faststart (moov up front) — first frames were never moov-bound");

// ---- C. VM drives: the tile templates ----
const line = (anchor) => { const i = appJs.indexOf(anchor); return appJs.slice(i, appJs.indexOf("\n", i)); };
const helpers = [
  line("const esc ="), line("const cap ="), line("const CROWN227 ="),
  appJs.slice(appJs.indexOf("function playSrc192"), appJs.indexOf("/* ---------------- Round 217")),
  appJs.slice(appJs.indexOf("function posterUrlFor134"), appJs.indexOf("/* Round 134: one Hall of Fame row")),
  fameFn,
].join("\n");
const sbC = { console };
sbC.window = sbC;
vm.createContext(sbC);
vm.runInContext(helpers, sbC);
const runC = (code) => vm.runInContext(code, sbC);
const playVid = { id: 901, media_kind: "file", mime: "video/mp4", media_url: "/uploads/x901.mp4", stream_url: "/uploads/x901-stream.mp4", poster_url: "/uploads/poster-901.jpg", sport: "football", title: "T" };
sbC.__p = playVid;
const gated = runC("fameThumbHtml(__p, { gate233: true })");
assert(gated.includes('data-src233="/uploads/x901-stream.mp4"'), "C: the gated tile's data-src233 is the STREAM rendition, never the master");
assert(gated.includes('poster="/uploads/poster-901-640.jpg"'), "C: the gated tile ships its poster attribute in the markup — →315: a board tile's poster is the server's 640 derivative (posterVar315); the feed + play detail keep the full poster");
assert(!gated.split("<video")[1].includes(" src=") && !gated.includes("autoplay") && gated.includes('preload="none"'), "C: the gated tile still renders with no src, no autoplay, preload=\"none\" — →316: the check is scoped to the <video> tag — the tile now OPENS with the poster <img> base (tileBase316), which legitimately carries its own src; the video itself still ships src-less behind the gate");
const noPoster = runC("fameThumbHtml({ id: 902, media_kind: 'file', mime: 'video/mp4', media_url: '/uploads/x902.mp4', stream_url: '', poster_url: '', sport: 'golf', title: 'T2' }, { gate233: true })");
assert(!noPoster.includes('poster="') && noPoster.includes('data-src233="/uploads/x902.mp4"'), "C: a play with no poster on file gates exactly as before (no poster attribute, master in data-src233 only because it has no rendition)");
const linkVid = runC("fameThumbHtml({ id: 903, media_kind: 'link_video', media_url: 'https://cdn.example/v.mp4', poster_url: '/uploads/poster-903.jpg', sport: 'soccer', title: 'T3' }, { gate233: true })");
assert(linkVid.includes('poster="/uploads/poster-903-640.jpg"') && !linkVid.split("<video")[1].includes(" src="), "C: link_video tiles take the same poster-first gated form — →315: the gated tile's poster is the 640 derivative, same as the file tile above — →316: the no-src clause is scoped to the <video> tag — the tile's poster <img> base (tileBase316) leads the markup with the same 640 derivative as its src");
const legacy = runC("fameThumbHtml(__p, {})");
assert(legacy.includes('src="/uploads/x901-stream.mp4"') && legacy.includes("autoplay"), "C: the legacy form is byte-for-byte the old behavior (rendition src + autoplay)");

// ---- D. VM drives: the gate with a markup poster ----
function mkVid251(url, poster) {
  const v = {
    attrs: {}, plays: 0, pauses: 0, preload: "", parentElement: null,
    classList: { contains: () => false, add() {}, remove() {} },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    setAttribute(k, val) { this.attrs[k] = String(val); },
    removeAttribute(k) { delete this.attrs[k]; },
    play() { this.plays++; return { catch() {} }; },
    pause() { this.pauses++; },
    load() {},
  };
  if (url) v.setAttribute("data-src233", url);
  if (poster) { v.setAttribute("data-poster233", poster); v.setAttribute("poster", poster); }
  return v;
}
{
  const instances = [];
  class IOStub {
    constructor(cb, opts) { this.cb = cb; this.opts = opts; this.observed = new Set(); instances.push(this); }
    observe(el) { this.observed.add(el); }
    unobserve(el) { this.observed.delete(el); }
    disconnect() { this.observed.clear(); }
    fire(el, isIntersecting) { this.cb([{ target: el, isIntersecting }], this); }
  }
  const sb = { console, IntersectionObserver: IOStub };
  sb.window = sb;
  vm.createContext(sb);
  const gateCode = appJs.slice(appJs.indexOf("var tileGateObs233"), appJs.indexOf("/* Round 134: one Hall of Fame row"));
  vm.runInContext(gateCode, sb);
  const run = (code) => vm.runInContext(code, sb);
  const v1 = mkVid251("/uploads/a-stream.mp4", "/uploads/pa.jpg");
  sb.__root = { querySelectorAll: () => [v1] };
  run("bindTileGate233(__root)");
  assert(instances.length === 1 && String(instances[0].opts.rootMargin).includes("100%"), "D: the gate binds with a full-viewport rootMargin");
  assert(!v1.getAttribute("src") && v1.getAttribute("poster") === "/uploads/pa.jpg", "D: at bind, the tile holds its markup poster and NO src — the poster paints while zero video bytes move");
  instances[0].fire(v1, true);
  assert(v1.getAttribute("src") === "/uploads/a-stream.mp4" && v1.plays === 1 && v1.getAttribute("poster") === "/uploads/pa.jpg", "D: approaching attaches the rendition and plays; the markup poster is left exactly as rendered");
  instances[0].fire(v1, false);
  assert(!v1.getAttribute("src") && v1.getAttribute("poster") === "/uploads/pa.jpg", "D: leaving unloads the video and the tile falls back to its poster — which never left the element (no black flash, no poster refetch)");
}

// ---- E. Chromium: the real board, end to end ----
const PORT = 8941;
const tmp = fs.mkdtempSync("/tmp/hh-r251-");
const upDir = path.join(tmp, "uploads");
fs.mkdirSync(upDir, { recursive: true });
const N = 6;
for (let i = 1; i <= N; i++) {
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `testsrc2=size=640x360:rate=30:duration=3,hue=h=${i * 50}`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-preset", "veryfast", path.join(upDir, `r251-${i}.mp4`)]);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", path.join(upDir, `r251-${i}.mp4`), "-map", "0:v:0", "-map_metadata", "-1", "-vf", "scale=640:360", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "28", "-preset", "veryfast", "-maxrate", "2000k", "-bufsize", "4000k", "-movflags", "+faststart", path.join(upDir, `r251-${i}-stream.mp4`)]);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", "1", "-i", path.join(upDir, `r251-${i}.mp4`), "-frames:v", "1", "-q:v", "3", path.join(upDir, `poster-${200 + i}.jpg`)]);
}
const ENV = { ...process.env, PORT: String(PORT), DATA_DIR: tmp, OWNER_TOKEN: "r251-owner", MODERATE_TOKEN: "r251-mod",
  HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
const base = `http://127.0.0.1:${PORT}`;
async function waitUp() { for (let i = 0; i < 60; i++) { try { const r = await fetch(base + "/api/highlights"); if (r.ok) return; } catch {} await new Promise((r) => setTimeout(r, 500)); } throw new Error("fixture server never came up"); }
let srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: ENV, stdio: "ignore" });
await waitUp();
srv.kill("SIGKILL");
await new Promise((r) => setTimeout(r, 400));
{
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(path.join(tmp, "highlighthype.db"));
  const cols = db.prepare("PRAGMA table_info(highlights)").all().map((c) => c.name);
  for (let i = 1; i <= N; i++) {
    const id = 200 + i;
    const fields = { id, title: `R251 Fixture ${i}`, sport: "football", player_name: `Fixture ${i}`, media_kind: "file",
      media_url: `/uploads/r251-${i}.mp4`, mime: "video/mp4", status: "approved",
      poster_url: `/uploads/poster-${id}.jpg`, stream_url: `/uploads/r251-${i}-stream.mp4`, created_at: `2026-11-20 12:00:0${i}` };
    if (cols.includes("division")) fields.division = "coed";
    if (cols.includes("is_sample")) fields.is_sample = 0;
    const keys = Object.keys(fields).filter((k) => cols.includes(k));
    db.prepare(`INSERT INTO highlights(${keys.join(",")}) VALUES(${keys.map((k) => "@" + k).join(",")})`).run(Object.fromEntries(keys.map((k) => [k, fields[k]])));
  }
  db.close();
}
srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: ENV, stdio: "ignore" });
await waitUp();
try {
  const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellRoot = "/home/hatch/.cache/ms-playwright";
  const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
  const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  // E1: every /uploads request aborted — the render state alone.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.route("**/uploads/**", (route) => route.abort());
    await page.goto(base + "/?view=all", { waitUntil: "domcontentloaded" });
    await page.waitForFunction((n) => document.querySelectorAll("#allBoard .tile").length >= n, N, { timeout: 20000 });
    await page.waitForTimeout(800);
    const state = await page.evaluate(() => [...document.querySelectorAll("#allBoard .tile")].map((tile) => {
      const v = tile.querySelector("video");
      return { poster: v ? v.getAttribute("poster") : null, src: v ? v.getAttribute("src") : null,
        beyondBand: tile.getBoundingClientRect().top > window.innerHeight * 2,
        vote: !!tile.querySelector('[onclick*="toggleVote"]') };
    }));
    assert(state.length === N && state.every((t) => t.poster), "E1: with all media blocked, EVERY board tile still carries its poster — the board paints posters, never black boxes");
    // →255: the src assertion is band-aware. The gate's band is
    // the viewport + a full viewport of margin (rootMargin
    // 100%); a tile inside it loads BY DESIGN (the fetch head
    // start is the round's point). Round 255 shortened the home
    // stack above the board (teaser instead of the full battle
    // card; the leaderboard's empty state no longer pads the
    // More section), so the board's first tile now legitimately
    // sits inside the band on this entry-less fixture. What the
    // assertion protects — zero video bytes for tiles nobody is
    // near — is asserted on every tile BEYOND the band.
    assert(state.some((t) => t.beyondBand) && state.filter((t) => t.beyondBand).every((t) => !t.src), "E1: no tile BEYOND the gate's band carries a video src at render — zero video bytes are fetched for the board's far tiles (tiles inside the band load by design — the R251 head start)");
    assert(state.every((t) => t.vote), "E1: every tile keeps its Vote control wired to toggleVote (contract unchanged)");
    await ctx.close();
  }
  // E2: live — the far tile fetches nothing until approached; on approach it frames with its poster already in place.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const streamReqs = [];
    page.on("request", (r) => { if (/-stream\.mp4/.test(r.url())) streamReqs.push(r.url()); });
    await page.goto(base + "/?view=all", { waitUntil: "domcontentloaded" });
    await page.waitForFunction((n) => document.querySelectorAll("#allBoard .tile").length >= n, N, { timeout: 20000 });
    await page.waitForTimeout(1500);
    const lastSrc = await page.evaluate(() => { const tiles = document.querySelectorAll("#allBoard .tile"); const v = tiles[tiles.length - 1].querySelector("video"); return v.getAttribute("data-src233"); });
    assert(lastSrc && !streamReqs.some((u) => u.includes(lastSrc)), "E2: the board's last tile (screens below the fold) has fetched ZERO video bytes before anyone scrolls to it");
    const probe = await page.evaluate(() => new Promise((resolve) => {
      const tiles = document.querySelectorAll("#allBoard .tile");
      const v = tiles[tiles.length - 1].querySelector("video");
      const posterBefore = v.getAttribute("poster");
      const t0 = performance.now();
      tiles[tiles.length - 1].scrollIntoView({ block: "center" });
      const iv = setInterval(() => {
        if (v.readyState >= 2) { clearInterval(iv); resolve({ posterBefore, frameMs: Math.round(performance.now() - t0), posterAfter: v.getAttribute("poster") }); }
      }, 50);
      setTimeout(() => { clearInterval(iv); resolve({ posterBefore, frameMs: -1, posterAfter: v.getAttribute("poster") }); }, 20000);
    }));
    assert(!!probe.posterBefore, "E2: the last tile's poster was in place BEFORE the scroll — it is never a black box while its video loads");
    assert(probe.frameMs >= 0, "E2: scrolled into view, the last tile's video reaches its first frame (readyState ≥ 2) — took " + probe.frameMs + " ms on the local fixture server");
    assert(probe.posterAfter === probe.posterBefore, "E2: the poster attribute survives the load — it held the tile until the first frame, per native poster semantics");
    await ctx.close();
  }
  await browser.close();
} finally {
  srv.kill("SIGKILL");
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log("test-r251: all checks passed");

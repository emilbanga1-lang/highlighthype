/* Round 334 test — stream-first playback everywhere +
   a feed warm that holds its buffer (Emil, 2026-12-06):
   (1) playSrc334 is THE playback source — phone encode
   (stream_url_m) at ≤1023px, the Round 192 rendition
   (stream_url) above, one-step fallbacks, media_url for
   anything that is not an uploaded-file video — and every
   user-facing player resolves through it: the play detail
   view + cards (mediaHtml), board/profile tiles
   (fameThumbHtml, both branches), the Watch feed
   (feedMediaHtml189), the tap warmer (tapWarmSrc217) and
   Battles (the mini pool's data-url, the warm candidates,
   the big players and their selection note — the Round 192
   "pooled master" exemption ends). Production surfaces
   stay on the master: the studio's frame capture, Save
   clip's fetch, the owner review preview, the hero chain.
   (2) feedWarm193's pre-buffer is made to HOLD: its
   load() calls are gated by feedWarmNeedsLoad334 — a
   fresh or metadata-only neighbour still gets the forced
   fetch (preload="auto" alone is only a hint), but a
   neighbour whose poster seek already landed or that
   already buffered real data is never reset by a
   re-settle; the ±2 window and the stand-down are
   unchanged, as are the R223/332 poster-start seek and
   the R316 hold.
   Fixture PINNED to the 2026-12-02 nightly. Play 71's
   phone encode is SEEDED into the fixture copy before
   boot (a real 854w encode made with the system ffmpeg,
   at the server's own recorded name for the play) so the
   payload carries stream_url_m deterministically; the
   server's boot backfill records it like any encode it
   finds fresh. Timing sections run the same measurements
   against a second boot from the R333 tree (the "before")
   and are reported as rig-relative numbers; the hard
   asserts are the source / preload / no-reset ones.
   Rig mirrors test-r333's env. Run from the tree root:
   node tests/test-r334.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn, execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT333 = path.join(ROOT, "..", "highlighthype-deploy-r333");
const NIGHTLY_A = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const OWNER = "r334-owner-token";
let pass = 0, fail = 0;
let ttffAfterMed = -1, swipeAfterMed = -1;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : -1; };
function get(base, p) {
  return new Promise((resolve, reject) => {
    const req = http.request(base + p, { method: "GET" }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString("utf8") }));
    });
    req.on("error", reject); req.end();
  });
}
async function highlights(base) {
  const r = await get(base, "/api/highlights");
  const d = JSON.parse(r.body);
  return Array.isArray(d) ? d : (d.highlights || []);
}
function boot(nightly, port, rootDir, tag) {
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, `hh-r334-${tag}-`));
  fs.cpSync(nightly, tmpRoot, { recursive: true });
  const state = { tmpRoot, log: "", child: null, base: `http://127.0.0.1:${port}` };
  state.child = spawn(process.execPath, ["server.js"], {
    cwd: rootDir,
    env: { ...process.env, PORT: String(port), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r334-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  state.child.stdout.on("data", (d) => { state.log += d; });
  state.child.stderr.on("data", (d) => { state.log += d; });
  return state;
}
async function waitUp(state) { for (let i = 0; i < 90; i++) { try { const h = await get(state.base, "/api/health"); if (h.status === 200) return true; } catch {} await sleep(500); } return false; }
async function stop(state) { if (state.child) { try { state.child.kill("SIGKILL"); } catch {} state.child = null; await sleep(400); } if (state.tmpRoot) { try { fs.rmSync(state.tmpRoot, { recursive: true, force: true }); } catch {} } }
/* Seed play 71's phone encode into a fixture copy, at the
   server's own recorded name (<master-base>-m.mp4), with a
   real encode at the server's recipe (854w, CRF 30 under a
   200 kbps cap, faststart). Returns the uploads-relative
   URL the payload should carry once the backfill records
   it. */
function seedMobileEncode71(tmpRoot) {
  const up = path.join(tmpRoot, "uploads");
  const src = path.join(up, "1794621491977-7103f47b9118-stream.mp4");
  const out = path.join(up, "1794621491977-7103f47b9118-m.mp4");
  return new Promise((resolve) => {
    execFile("ffmpeg", ["-y", "-v", "error", "-i", src, "-vf", "scale=854:-2", "-c:v", "libx264", "-crf", "30", "-maxrate", "200k", "-bufsize", "400k", "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", out], (err) => {
      resolve(!err && fs.existsSync(out) ? "/uploads/1794621491977-7103f47b9118-m.mp4" : "");
    });
  });
}
async function waitMobile71(state) {
  for (let i = 0; i < 40; i++) {
    try { const hs = await highlights(state.base); const p = hs.find((x) => x.id === 71); if (p && p.stream_url_m) return p.stream_url_m; } catch {}
    await sleep(1500);
  }
  return "";
}
/* Level the timing field: wait until the boot backfill has
   recorded a phone encode for every file play it is going
   to (payload count stable across two polls), so neither
   boot's timing runs race the server's ffmpeg work. A
   leveling measure only — never an assert. */
async function waitQuiescent(state) {
  let last = -1, stable = 0;
  for (let i = 0; i < 40 && stable < 2; i++) {
    try {
      const hs = await highlights(state.base);
      const n = hs.filter((x) => x.stream_url_m).length;
      if (n === last && n > 0) stable++; else stable = 0;
      last = n;
    } catch {}
    await sleep(3000);
  }
  await sleep(2000);
}

try {
  if (!fs.existsSync(path.join(NIGHTLY_A, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY_A);

  /* ---------- (0) statics ---------- */
  console.log("— (0) statics —");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  ok(index.includes("styles.css?v=335") && index.includes("app.js?v=335"), "pins are v334");
  ok(appJs.includes("function playSrc334") && appJs.includes("function vpMobile334") && appJs.includes("function feedWarmNeedsLoad334"), "(1)(2) app.js carries the Round 334 block (resolver, viewport test, warm guard)");
  ok((appJs.match(/playSrc334\(h\)/g) || []).length >= 4, "(1) the playback builders resolve through playSrc334 (mediaHtml, both fameThumbHtml branches, the feed, the tap warmer)");
  ok((appJs.match(/playSrc334\(p\)/g) || []).length >= 4 && appJs.includes("playSrc334(play)"), "(1) Battles resolves through playSrc334 (mini slots, both big players, the warm step, the selection note)");
  ok(appJs.includes("feedWarmNeedsLoad334(v)") && appJs.includes("feedWarmNeedsLoad334(fill)"), "(2) feedWarm193 gates BOTH its load() calls (main + fill) on the no-reset guard");
  const ps192 = appJs.slice(appJs.indexOf("function playSrc192"), appJs.indexOf("function playSrc192") + 400);
  ok(ps192.includes("h.stream_url") && !ps192.includes("stream_url_m"), "(1) playSrc192 itself is untouched — it remains the guarded fallback, exactly as R333 left it");
  ok(appJs.includes("cap.src = hfState.play.media_url"), "(1) PRODUCTION: the Hype Frame studio's frame capture still loads the master");
  ok(appJs.includes("const r = await fetch(h.media_url);"), "(1) PRODUCTION: Save clip / share-file still fetches the master");
  ok(appJs.includes('if (h.media_url) return `<video src="${esc(h.media_url)}"'), "(1) PRODUCTION: the owner review preview still plays the master");
  const hero315 = appJs.slice(appJs.indexOf("function heroSrc315"), appJs.indexOf("function heroPoster315"));
  ok(hero315.includes("hero_url_m") && !hero315.includes("playSrc334"), "(1) the hero chain (heroSrc315) is untouched by the round");

  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

  /* ================= Boot A — R334 tree, pinned fixture ================= */
  const A = boot(NIGHTLY_A, 9335, ROOT, "a");
  const seededM = await seedMobileEncode71(A.tmpRoot);
  ok(!!seededM, "fixture: play 71's phone encode seeded at the server's recorded name");
  try {
    ok(await waitUp(A), "boot A (R334 tree, 2026-12-02 fixture) comes up");
    const m71 = await waitMobile71(A);
    ok(m71 === seededM, `boot A: the payload carries play 71's stream_url_m after the boot backfill ("${m71}")`);

    const ctxP = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctxP.newPage();
    page.on("pageerror", (e) => console.log("  [pageerror:phone]", String(e).slice(0, 200)));
    await page.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.length > 5 && typeof playSrc334 === "function", null, { timeout: 60000 });
    await sleep(800);

    /* ---------- (1) the resolver, driven ---------- */
    console.log("— (1) playSrc334, driven at phone width —");
    const res = await page.evaluate(() => {
      const full = { media_kind: "file", mime: "video/mp4", media_url: "/m.mp4", stream_url: "/s.mp4", stream_url_m: "/sm.mp4" };
      return {
        full: playSrc334(full),
        noM: playSrc334({ ...full, stream_url_m: "" }),
        noStream: playSrc334({ ...full, stream_url_m: "", stream_url: "" }),
        link: playSrc334({ media_kind: "link_video", mime: "", media_url: "/m.mp4", stream_url: "/s.mp4", stream_url_m: "/sm.mp4" }),
        img: playSrc334({ media_kind: "file", mime: "image/jpeg", media_url: "/m.jpg", stream_url: "/s.mp4", stream_url_m: "/sm.mp4" }),
        nil: playSrc334(null),
        media: mediaHtml(full),
        feed: feedMediaHtml189(full, "video"),
        tile: fameThumbHtml(full),
        gated: fameThumbHtml(full, { gate233: true }),
        warm: tapWarmSrc217(full),
        needLoad: [
          feedWarmNeedsLoad334({ readyState: 0, networkState: 0, currentTime: 0, buffered: { length: 0 } }),
          feedWarmNeedsLoad334({ readyState: 1, networkState: 1, currentTime: 0, buffered: { length: 1, start: () => 0, end: () => 0.4 } }),
          feedWarmNeedsLoad334({ readyState: 0, networkState: 2, currentTime: 0, buffered: { length: 0 } }),
          feedWarmNeedsLoad334({ readyState: 4, networkState: 1, currentTime: 15, buffered: { length: 1, start: () => 14.8, end: () => 17.2 } }),
          feedWarmNeedsLoad334({ readyState: 3, networkState: 1, currentTime: 0, buffered: { length: 1, start: () => 0, end: () => 6.5 } }),
          feedWarmNeedsLoad334(null),
        ],
      };
    });
    ok(res.full === "/sm.mp4" && res.noM === "/s.mp4" && res.noStream === "/m.mp4", `(1) resolver fallbacks at phone width: _m → stream → master ("${res.full}" / "${res.noM}" / "${res.noStream}")`);
    ok(res.link === "/m.mp4" && res.img === "/m.jpg" && res.nil === "", "(1) resolver: link videos and photo plays keep the master; a null play resolves empty");
    ok(res.media.includes('src="/sm.mp4"') && res.feed.includes('src="/sm.mp4"') && res.tile.includes('src="/sm.mp4"') && res.gated.includes('data-src233="/sm.mp4"'), "(1) mediaHtml, the feed and both tile branches render the phone encode at phone width");
    ok(res.warm === "/sm.mp4", "(1) the tap warmer warms the same file the player will load");
    ok(res.needLoad.join(",") === "true,true,false,false,false,false", `(2) feedWarmNeedsLoad334: a fresh or metadata-only neighbour still earns its load(); a loading, poster-seeked or really-buffered one is never reset (${res.needLoad.join(",")})`);

    /* ---------- (1) the detail view, end to end ---------- */
    console.log("— (1) play detail view (phone) —");
    await page.evaluate(() => window.openPlayDetail(71));
    await page.waitForFunction(() => { const v = document.querySelector("#playDetail .watch-player video"); return v && v.getAttribute("src"); }, null, { timeout: 30000 });
    const det = await page.evaluate(() => {
      const v = document.querySelector("#playDetail .watch-player video");
      const p = ALL_PLAYS.find((x) => x.id === 71);
      return { src: v.getAttribute("src"), m: p.stream_url_m, s: p.stream_url, master: p.media_url };
    });
    ok(det.src === det.m && det.src !== det.master, `(1) DETAIL (phone): the player loads the phone encode, not the master ("${det.src}")`);
    await page.evaluate(() => hidePlayDetail());
    const detDesk = await (async () => {
      const ctxD = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const pd = await ctxD.newPage();
      await pd.goto(A.base + "/", { waitUntil: "domcontentloaded" });
      await pd.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.length > 5, null, { timeout: 60000 });
      const r = await pd.evaluate(() => {
        const full = { media_kind: "file", mime: "video/mp4", media_url: "/m.mp4", stream_url: "/s.mp4", stream_url_m: "/sm.mp4" };
        const resolver = playSrc334(full);
        window.openPlayDetail(71);
        return { resolver };
      });
      await pd.waitForFunction(() => { const v = document.querySelector("#playDetail .watch-player video"); return v && v.getAttribute("src"); }, null, { timeout: 30000 });
      const src = await pd.evaluate(() => document.querySelector("#playDetail .watch-player video").getAttribute("src"));
      await ctxD.close();
      return { ...r, src };
    })();
    ok(detDesk.resolver === "/s.mp4", "(1) resolver at desktop width: the Round 192 rendition, never the phone encode");
    ok(detDesk.src === det.s, `(1) DETAIL (desktop): the player loads the streaming rendition ("${detDesk.src}")`);

    /* ---------- (2) the feed: sources, the warm window, the no-reset guard, the poster start ---------- */
    console.log("— (2) Watch feed (phone) —");
    const feedIds = await page.evaluate(() => ALL_PLAYS.filter((p) => p.media_kind === "file" && !(p.mime || "").startsWith("image/")).map((p) => p.id));
    await page.evaluate((ids) => window.openFeed189(ids, 71, null), feedIds);
    await page.waitForFunction(() => typeof feed189 !== "undefined" && feed189.open && feed189.index >= 0, null, { timeout: 30000 });
    await sleep(2500);
    const feedState = await page.evaluate(() => {
      const slides = feedSlides193();
      const idx = feed189.index;
      return {
        idx, n: slides.length,
        rows: slides.map((s, i) => {
          const v = feedMainVideo196(s);
          const id = feed189.ids[i];
          const p = id ? ALL_PLAYS.find((x) => x.id === id) : null;
          return { i, id: id || null, d: Math.abs(i - idx), preload: v ? v.preload : null, src: v ? v.getAttribute("src") : null, want: p ? (p.stream_url_m || p.stream_url || p.media_url) : null, posterT: s.getAttribute("data-feed-poster-time") };
        }),
      };
    });
    const inWin = feedState.rows.filter((r) => r.want && r.d <= 2);
    const outWin = feedState.rows.filter((r) => r.want && r.d >= 3);
    ok(inWin.length >= 3 && inWin.every((r) => r.preload === "auto"), `(2) FEED WARM: every slide within ±2 of the settled slide stands at preload="auto" (${inWin.length} slides)`);
    ok(outWin.every((r) => r.preload === "metadata"), `(2) FEED WARM: slides outside the window stand down to preload="metadata" (${outWin.length} slides)`);
    ok(feedState.rows.filter((r) => r.want).every((r) => r.src === r.want), "(1) FEED: every slide's video carries its playback source (phone encode where the play has one)");
    const row71 = feedState.rows.find((r) => r.id === 71);
    ok(!!row71 && row71.src === m71, "(1) FEED: play 71's slide plays its phone encode");

    /* the no-reset guard, behaviorally: re-warm the SAME
       index and watch the next slide's state survive */
    const warmProbe = await page.evaluate(async () => {
      const slides = feedSlides193();
      const idx = feed189.index;
      const v = feedMainVideo196(slides[idx + 1]);
      if (!v) return null;
      const before = { rs: v.readyState, buf: v.buffered && v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0 };
      feedWarm193(idx);
      await new Promise((r) => setTimeout(r, 500));
      return { before, after: { rs: v.readyState, buf: v.buffered && v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0 } };
    });
    ok(!!warmProbe && warmProbe.after.rs >= warmProbe.before.rs && warmProbe.after.buf >= warmProbe.before.buf - 0.05, `(2) FEED WARM: a re-warm at the same index does NOT reset the next slide (readyState ${warmProbe ? warmProbe.before.rs : "?"} → ${warmProbe ? warmProbe.after.rs : "?"}, buffered ${warmProbe ? warmProbe.before.buf.toFixed(2) : "?"}s → ${warmProbe ? warmProbe.after.buf.toFixed(2) : "?"}s)`);

    /* poster start (R223/R332) — play 75's curated 15.0 */
    const p75 = await page.evaluate(() => {
      const p = ALL_PLAYS.find((x) => x.id === 75);
      return p ? { t: p.poster_time } : null;
    });
    if (p75 && Number(p75.t) > 0) {
      const seekRes = await page.evaluate(async (ids) => {
        window.closeFeed189();
        await new Promise((r) => setTimeout(r, 400));
        window.openFeed189(ids, 75, null);
        const t0 = Date.now();
        return await new Promise((resolve) => {
          const iv = setInterval(() => {
            const slides = feedSlides193();
            const s = slides[feed189.index];
            const v = s ? feedMainVideo196(s) : null;
            if (v && v.currentTime > 0) { clearInterval(iv); resolve({ ct: v.currentTime, attr: s.getAttribute("data-feed-poster-time"), ms: Date.now() - t0 }); }
            if (Date.now() - t0 > 20000) { clearInterval(iv); resolve({ ct: v ? v.currentTime : -1, attr: s ? s.getAttribute("data-feed-poster-time") : null, ms: -1 }); }
          }, 100);
        });
      }, feedIds);
      ok(Number(seekRes.attr) === Number(p75.t), `(2) POSTER START: the slide stamps the play's poster moment (${seekRes.attr}s)`);
      ok(seekRes.ct >= Number(p75.t) - 1.5, `(2) POSTER START: the feed still lands on the poster moment after the source switch (currentTime ${seekRes.ct.toFixed(2)}s vs target ${p75.t}s)`);
    } else {
      ok(false, "(2) POSTER START: play 75 carries a poster_time in the fixture payload (needed for the seek assert)");
    }
    await page.evaluate(() => window.closeFeed189());
    await sleep(500);

    /* ---------- (1) Battles (desktop: the rendition) ---------- */
    console.log("— (1) Battles (desktop) —");
    const ctxBtl = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const pb = await ctxBtl.newPage();
    pb.on("pageerror", (e) => console.log("  [pageerror:btl]", String(e).slice(0, 200)));
    await pb.goto(A.base + "/", { waitUntil: "domcontentloaded" });
    await pb.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.length > 5 && typeof btl !== "undefined", null, { timeout: 60000 });
    await pb.evaluate(() => switchView("battles"));
    await pb.waitForFunction(() => { const p = document.getElementById("btlPlayer"); return p && p.getAttribute("src"); }, null, { timeout: 30000 });
    const btlState = await pb.evaluate(() => {
      const L = findPlay(btl.cur.L);
      const player = document.getElementById("btlPlayer");
      return { src: player.getAttribute("src"), note: player.dataset.btlSelUrl118 || "", want: L ? L.stream_url : null, master: L ? L.media_url : null };
    });
    ok(btlState.src === btlState.want && btlState.src !== btlState.master, `(1) BATTLES: the Quick big player loads the streaming rendition, not the master ("${btlState.src}")`);
    ok(btlState.note === btlState.want, "(1) BATTLES: the selection note carries the playback URL the reload machinery compares against");
    await pb.waitForFunction(() => !!document.querySelector("#btlMiniL video"), null, { timeout: 30000 }).catch(() => {});
    const miniState = await pb.evaluate(() => {
      const v = document.querySelector("#btlMiniL video");
      const L = findPlay(btl.cur.L);
      return v ? { src: v.getAttribute("src"), key: v.dataset.btlUrl111 || "", want: L ? L.stream_url : null } : null;
    });
    ok(!!miniState && miniState.src === miniState.want && miniState.key === miniState.want, "(1) BATTLES: the mini pool's elements carry (and key on) the playback source");
    const off = await pb.evaluate(() => {
      const p50 = ALL_PLAYS.find((x) => x.id === 50);
      return p50 ? { byStream: btlOffsetForUrl119(p50.stream_url), byMaster: btlOffsetForUrl119(p50.media_url), byM: p50.stream_url_m ? btlOffsetForUrl119(p50.stream_url_m) : null } : null;
    });
    ok(!!off && off.byStream === 1.5 && off.byMaster === 1.5 && (off.byM === null || off.byM === 1.5), `(1) BATTLES: play 50's start offset resolves from ANY of its URLs (stream ${off ? off.byStream : "?"}, master ${off ? off.byMaster : "?"}, phone ${off ? off.byM : "?"})`);
    await ctxBtl.close();

    /* ---------- timing: detail TTFF + feed swipe (after) ---------- */
    await waitQuiescent(A);
    console.log("— timing (rig-relative): AFTER (R334 tree) —");
    const ttffAfter = [];
    for (let k = 0; k < 3; k++) {
      const t = await page.evaluate(async (id) => {
        const t0 = performance.now();
        window.openPlayDetail(id);
        return await new Promise((resolve) => {
          /* :not(.vfill) — the house selector. A portrait
             clip's .watch-player gains an inert poster-only
             fill clone ahead of the real player (Round 113);
             polling the bare `video` selector reads the
             clone, which never buffers, and every run times
             out at -1 (the first rig run's artifact). */
          const iv = setInterval(() => { const v = document.querySelector("#playDetail .watch-player video:not(.vfill)"); if (v && v.readyState >= 2) { clearInterval(iv); resolve(Math.round(performance.now() - t0)); } }, 25);
          setTimeout(() => { clearInterval(iv); resolve(-1); }, 20000);
        });
      }, 71);
      ttffAfter.push(t);
      await page.evaluate(() => hidePlayDetail());
      await sleep(400);
    }
    console.log(`  detail TTFF after: runs ${ttffAfter.join(", ")} ms, median ${median(ttffAfter)} ms`);
    ttffAfterMed = median(ttffAfter);
    const swipeAfter = [];
    for (let k = 0; k < 3; k++) {
      const t = await page.evaluate(async (ids) => {
        if (typeof feed189 !== "undefined" && feed189.open) window.closeFeed189();
        await new Promise((r) => setTimeout(r, 300));
        window.openFeed189(ids, ids[0], null);
        await new Promise((r) => setTimeout(r, 1800));
        const track = document.getElementById("feedTrack189");
        const h = track.clientHeight || 0;
        const t0 = performance.now();
        track.scrollTop = h;
        return await new Promise((resolve) => {
          const iv = setInterval(() => {
            const slides = feedSlides193();
            const v = feedMainVideo196(slides[1]);
            if (v && !v.paused && v.readyState >= 2) { clearInterval(iv); resolve(Math.round(performance.now() - t0)); }
          }, 25);
          setTimeout(() => { clearInterval(iv); resolve(-1); }, 20000);
        });
      }, feedIds);
      swipeAfter.push(t);
      await page.evaluate(() => window.closeFeed189());
      await sleep(400);
    }
    console.log(`  feed swipe-to-playing after: runs ${swipeAfter.join(", ")} ms, median ${median(swipeAfter)} ms`);
    swipeAfterMed = median(swipeAfter);
    await ctxP.close();
  } finally { await stop(A); }

  /* ================= Boot B — R333 tree (the "before") ================= */
  const B = boot(NIGHTLY_A, 9336, ROOT333, "b");
  await seedMobileEncode71(B.tmpRoot);
  try {
    ok(await waitUp(B), "boot B (R333 tree, same fixture) comes up");
    await waitMobile71(B);
    const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageB = await ctxB.newPage();
    pageB.on("pageerror", (e) => console.log("  [pageerror:before]", String(e).slice(0, 200)));
    await pageB.goto(B.base + "/", { waitUntil: "domcontentloaded" });
    await pageB.waitForFunction(() => typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.length > 5, null, { timeout: 60000 });
    await sleep(800);
    const srcBefore = await pageB.evaluate(() => {
      const p = ALL_PLAYS.find((x) => x.id === 71);
      window.openPlayDetail(71);
      return { m: p.stream_url_m, s: p.stream_url };
    });
    await pageB.waitForFunction(() => { const v = document.querySelector("#playDetail .watch-player video"); return v && v.getAttribute("src"); }, null, { timeout: 30000 });
    const detBefore = await pageB.evaluate(() => document.querySelector("#playDetail .watch-player video").getAttribute("src"));
    ok(detBefore === srcBefore.s && !!srcBefore.m, `(1) BEFORE (R333): the detail player loads the desktop rendition even at phone width — the baseline this round moves ("${detBefore}")`);
    await pageB.evaluate(() => hidePlayDetail());
    await waitQuiescent(B);
    console.log("— timing (rig-relative): BEFORE (R333 tree) —");
    const ttffBefore = [];
    for (let k = 0; k < 3; k++) {
      const t = await pageB.evaluate(async (id) => {
        const t0 = performance.now();
        window.openPlayDetail(id);
        return await new Promise((resolve) => {
          const iv = setInterval(() => { const v = document.querySelector("#playDetail .watch-player video:not(.vfill)"); if (v && v.readyState >= 2) { clearInterval(iv); resolve(Math.round(performance.now() - t0)); } }, 25);
          setTimeout(() => { clearInterval(iv); resolve(-1); }, 20000);
        });
      }, 71);
      ttffBefore.push(t);
      await pageB.evaluate(() => hidePlayDetail());
      await sleep(400);
    }
    console.log(`  detail TTFF before: runs ${ttffBefore.join(", ")} ms, median ${median(ttffBefore)} ms`);
    const feedIdsB = await pageB.evaluate(() => ALL_PLAYS.filter((p) => p.media_kind === "file" && !(p.mime || "").startsWith("image/")).map((p) => p.id));
    const swipeBefore = [];
    for (let k = 0; k < 3; k++) {
      const t = await pageB.evaluate(async (ids) => {
        if (typeof feed189 !== "undefined" && feed189.open) window.closeFeed189();
        await new Promise((r) => setTimeout(r, 300));
        window.openFeed189(ids, ids[0], null);
        await new Promise((r) => setTimeout(r, 1800));
        const track = document.getElementById("feedTrack189");
        const h = track.clientHeight || 0;
        const t0 = performance.now();
        track.scrollTop = h;
        return await new Promise((resolve) => {
          const iv = setInterval(() => {
            const slides = feedSlides193();
            const v = feedMainVideo196(slides[1]);
            if (v && !v.paused && v.readyState >= 2) { clearInterval(iv); resolve(Math.round(performance.now() - t0)); }
          }, 25);
          setTimeout(() => { clearInterval(iv); resolve(-1); }, 20000);
        });
      }, feedIdsB);
      swipeBefore.push(t);
      await pageB.evaluate(() => window.closeFeed189());
      await sleep(400);
    }
    console.log(`  feed swipe-to-playing before: runs ${swipeBefore.join(", ")} ms, median ${median(swipeBefore)} ms`);
    /* soft timing guards: localhost numbers are evidence,
       not gates — the after must not be materially worse
       than the before on the same rig */
    ok(ttffAfterMed >= 0 && median(ttffBefore) >= 0 && ttffAfterMed <= median(ttffBefore) * 1.5 + 300, `TIMING (rig-relative): detail TTFF median ${ttffAfterMed} ms after vs ${median(ttffBefore)} ms before — not materially worse`);
    ok(swipeAfterMed >= 0 && median(swipeBefore) >= 0 && swipeAfterMed <= median(swipeBefore) * 1.5 + 300, `TIMING (rig-relative): feed swipe-to-playing median ${swipeAfterMed} ms after vs ${median(swipeBefore)} ms before — not materially worse`);
    await ctxB.close();
  } finally { await stop(B); }

  await browser.close();
} catch (e) {
  fail++;
  console.log("  FAIL (exception)", e && e.message ? e.message : e);
} finally {
  console.log(`\ntest-r334: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}

/* Round 318 test — Hero C, the approved titles, the
   varied-frame posters, and the profile athlete-line strip
   (all Emil, 2026-12-04):
   (1) HERO C (play 75 only): the hero renditions start at
   15.0s stream time and carry the ~1.4x tighter crop that
   pans right following Kameron to first — frame 0 is
   Kameron at the plate (SSIM vs the direct crop of the
   stream's 15.0s frame, and vs the approved preview's
   frame 0), contact lands ~2.1s in, the burned-in
   GAMECHANGER band (top ~35 rows of the full frame,
   measured) never appears because the crop window starts
   at y=170, durations ≈ stream − 15.0s, and no other play
   gains hero renditions; the feed/stream sources are
   untouched. The r316hero record carries the r318spec
   signature, and a second boot does NOT re-cut.
   (2) TITLES: the six approved title changes apply at boot
   (guarded on the original title), plays 51/79 keep theirs,
   a pre-edited title is never stomped (boot B), and a
   second boot changes nothing (boot C).
   (3) POSTERS: poster_time moves 71 → 19.5, 66 → 17.5,
   51 → 7.75 (the operative record in each case), play 75's
   Round 316 re-pick (→ 20.0) still lands, no other play's
   poster_time moves, and the poster files are re-grabbed
   from the new frames (SSIM). A poster_time standing at an
   unexpected value is never stomped (boot B, play 66).
   NOTE on play 71: the pinned fixture's play-71 media is
   different footage from production, so the in-fixture
   asserts are the poster_time VALUE plus regeneration
   consistency against the fixture's own stream; the
   visual match of the 19.5s frame is a production check
   for after the deploy.
   (4) PROFILE STRIP: on Nicholas's profile, his card's
   "Athlete:" line is the public name only — no "#13", no
   "Plainview hawks" — while the shared line's default form
   (and the default full card) still carries both: the
   strip is scoped to the profile rendering.
   (5) PINNED DE-DUP (bug fix, Emil from production): the
   pinned play no longer also renders as a card in the
   profile's video list — Nicholas (one play) shows the
   pinned card + the list's empty state; a two-play athlete
   keeps the unpinned play listed, and moving the pin
   restores the previously pinned play to the list.
   (6) MERCH PAIR (mobile homepage): a HOODIE kicker stands
   above the hoodie tile and a 1 OF 1 kicker above the card
   tile (same line, tiles side by side, buttons untouched),
   and the card tile's Crown image is the new
   black-backdrop asset (/mp-sample-crown-black.jpg).
   Fixture PINNED to the 2026-12-02 nightly (the test-r299
   rule). Rig: the server boots from THIS tree (the suite is
   copied to its root, like every round suite) with
   DATA_DIR = a COPY of the pinned nightly (DB + uploads),
   ffmpeg ENABLED (no HH_NO_STREAM192 — the hero stage rides
   that switch), the other pipeline stages off, API keys
   blanked, OWNER_TOKEN set, mail captured.
   Run from the hosting tree root:
     node tests/test-r318.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn, execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const VISUALS = path.join(ROOT, "..", "highlighthype-hero-visuals-2026-12-04");
const PORT = 9018;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r318-owner-token";
let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function get(p, token) {
  return new Promise((resolve, reject) => {
    const req = http.request(BASE + p, { method: "GET", headers: token ? { "x-owner-token": token } : {} }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString("utf8") }));
    });
    req.on("error", reject); req.end();
  });
}
const run = (bin, args) => new Promise((resolve) => execFile(bin, args, { maxBuffer: 32 * 1024 * 1024 }, (err, stdout, stderr) => resolve({ err, stdout: String(stdout || ""), stderr: String(stderr || "") })));
async function probeDur(file) { const r = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]); return parseFloat(r.stdout.trim()) || 0; }
async function grabFrame(file, t, out, vf) { const args = ["-hide_banner", "-loglevel", "error", "-ss", String(t), "-i", file, "-frames:v", "1"]; if (vf) args.push("-vf", vf); args.push("-q:v", "3", "-y", out); const r = await run("ffmpeg", args); return !r.err && fs.existsSync(out); }
async function ssim(a, b) {
  /* Scale-normalized: the poster pipeline may resize, so b is
     scaled to a's dims before the comparison. */
  const pr = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", a]);
  const dims = (pr.stdout.trim().split(",").map(Number) || []);
  if (!(dims[0] > 0 && dims[1] > 0)) return 0;
  const r = await run("ffmpeg", ["-hide_banner", "-i", a, "-i", b, "-filter_complex", `[1:v]scale=${dims[0]}:${dims[1]}[b];[0:v][b]ssim`, "-f", "null", "-"]);
  const m = r.stderr.match(/All:([\d.]+)/); return m ? parseFloat(m[1]) : 0;
}
/* The Hero C crop at rendition-time t (the server's pan
   model, on the 1280x720 basis — measured off the approved
   preview at 0.999+ SSIM per step): x holds 30 until 2.5s,
   then pans linearly to the 330 stop at 5.0s. */
function heroCx318(t) {
  const clip = (v) => Math.max(0, Math.min(1, v));
  return Math.round(30 + 300 * clip((t - 2.5) / 2.5));
}
const cropVf318 = (t) => `crop=914:514:${heroCx318(t)}:170,scale=1280:720`;

const TITLES318 = [
  { id: 75, from: "Walk-off game winner to make the playoffs", to: "Kameron's Walk-Off Sends Them to the Playoffs" },
  { id: 71, from: "Double", to: "Nicholas Crushes a Double" },
  { id: 78, from: "Touchdown", to: "Kameron Finds the End Zone" },
  { id: 77, from: "Ran for 40 yrds", to: "Marco's 40-Yard Run" },
  { id: 76, from: "GOAL!!!", to: "Aaron Finds the Net" },
  { id: 66, from: "second homer", to: "Christian Goes Deep — Again" },
];
const REPICKS318 = [
  { id: 71, from: 2.0, to: 19.5 },
  { id: 66, from: null, to: 17.5 },
  { id: 51, from: 4.0, to: 7.75 },
];

function bootServer(dataDir, tmpRoot) {
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, OWNER_TOKEN: OWNER,
    SMTP_USER: "r318@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "",
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; srv.stdout.on("data", (d) => { log += d; }); srv.stderr.on("data", (d) => { log += d; });
  return { srv, log: () => log };
}
async function waitUp(log) {
  for (let i = 0; i < 90; i++) { try { const r = await get("/api/highlights"); if (r.status === 200) return true; } catch { await sleep(500); } }
  throw new Error("server did not come up. Log tail:\n" + log().slice(-2500));
}
async function payload() { const r = await get("/api/highlights"); return (JSON.parse(r.body).highlights || []); }
function effPosterTime(ej) {
  const ct = ej && ej.r209 ? Number(ej.r209.chosenTime) : NaN;
  if (Number.isFinite(ct) && ct > 0) return ct;
  const t227 = ej && ej.r227time ? Number(ej.r227time.t) : NaN;
  if (Number.isFinite(t227) && t227 > 0) return t227;
  return null;
}

async function main() {
  if (!fs.existsSync(path.join(NIGHTLY, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY);

  /* ---------- statics ---------- */
  console.log("— statics —");
  const serverSrc = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const indexSrc = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  for (const s of ["R318_HERO_SPEC", "r318HeroCrop318", "r318spec", "R318_TITLES", "r318TitleMigration318", "R318_REPICKS", "r318RepickPosters318"])
    ok(serverSrc.includes(s), `server carries ${s}`);
  ok(appSrc.includes("nameOnly318") && appSrc.includes("nameOnly318: true"), "app.js carries the profile-scoped name-only athlete line");
  ok(indexSrc.includes("styles.css?v=323") && indexSrc.includes("app.js?v=323"), "pins are v318");

  /* ---------- fixture truth ---------- */
  console.log("— fixture truth (pristine pinned nightly) —");
  const fxDb = new DatabaseSync(path.join(NIGHTLY, "highlighthype.db"), { readOnly: true });
  const fxTitles = {}, fxPoster = {};
  for (const r of fxDb.prepare("SELECT id, title, enhance_json FROM highlights ORDER BY id").all()) {
    fxTitles[r.id] = r.title;
    let ej = {}; try { ej = r.enhance_json ? JSON.parse(r.enhance_json) : {}; } catch {}
    fxPoster[r.id] = effPosterTime(ej);
  }
  fxDb.close();
  for (const t of TITLES318) ok(fxTitles[t.id] === t.from, `fixture truth: play ${t.id} title starts as "${t.from}"`);
  ok(fxPoster[75] === 17.5 && fxPoster[71] === 2.0 && fxPoster[66] === null && fxPoster[51] === 4.0,
    `fixture truth: poster_times start 75=${fxPoster[75]}, 71=${fxPoster[71]}, 66=${fxPoster[66]}, 51=${fxPoster[51]}`);

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r318-"));
  const dataDir = path.join(tmpRoot, "data");
  fs.cpSync(NIGHTLY, dataDir, { recursive: true });
  const upDir = path.join(dataDir, "uploads");
  const kill = (srv) => { try { srv.kill("SIGKILL"); } catch {} };
  process.on("exit", () => { try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {} });

  /* ================= BOOT A — everything applies ================= */
  console.log("— boot A —");
  let { srv, log } = bootServer(dataDir, tmpRoot);
  try {
    await waitUp(log);

    /* ---------- (2) titles ---------- */
    console.log("— (2) approved titles —");
    let plays = await payload();
    for (const t of TITLES318) {
      const p = plays.find((h) => h.id === t.id);
      ok(p && p.title === t.to, `play ${t.id} title is now "${t.to}" (got "${p && p.title}")`);
    }
    const p51 = plays.find((h) => h.id === 51), p79 = plays.find((h) => h.id === 79);
    ok(p51 && p51.title === fxTitles[51] && p79 && p79.title === fxTitles[79], "plays 51 and 79 keep their titles (not in the approved table)");
    const readDbA = () => new DatabaseSync(path.join(dataDir, "highlighthype.db"), { readOnly: true });
    const dbTitles = {}; { const d = readDbA(); for (const r of d.prepare("SELECT id, title FROM highlights").all()) dbTitles[r.id] = r.title; d.close(); }
    ok(TITLES318.every((t) => dbTitles[t.id] === t.to), "the DB rows carry the approved titles (not just the payload)");

    /* ---------- (3) poster re-picks ---------- */
    console.log("— (3) varied-frame poster re-picks —");
    const wantPoster = { 75: 15.0, 71: 5.0, 66: 17.5, 51: 7.75 }; // →319: play 71 settles at 5.0 — R318 takes it to 19.5 at this boot, then the Round 319 poster correction (the R318 post-deploy fix: production's 19.5s frame is dead) takes it to 5.0; asserted as a guard in test-r319 §11–12 // →323: play 75 settles at 15.0 — R316 takes it to 20.0 at this boot, then the Round 323 poster re-pick (the V3 cut's opening frame) takes it to 15.0
    let posterSettled = false;
    for (let i = 0; i < 90 && !posterSettled; i++) {
      plays = await payload();
      posterSettled = Object.entries(wantPoster).every(([id, t]) => { const p = plays.find((h) => h.id === Number(id)); return p && p.poster_time === t; });
      if (!posterSettled) await sleep(2000);
    }
    ok(posterSettled, `poster_times settle at 75→15.0 (→323: via 20.0/r316, then the V3 opening-frame re-pick), 71→5.0 (→319: via 19.5, then the poster correction), 66→17.5, 51→7.75 (got ${Object.keys(wantPoster).map((id) => { const p = plays.find((h) => h.id === Number(id)); return `${id}=${p && p.poster_time}`; }).join(", ")})`);
    let othersUntouched = true;
    for (const h of plays) { if (!(h.id in wantPoster) && (h.poster_time ?? null) !== (fxPoster[h.id] ?? null)) { othersUntouched = false; console.log(`    play ${h.id}: poster_time ${h.poster_time} != fixture ${fxPoster[h.id]}`); } }
    ok(othersUntouched, "no other play's poster_time moved");
    /* The re-grabs: each poster file is the NEW frame. 66 and
       51 compare against the prepared candidate frames (the
       fixture streams are the production files for these two
       plays); 71 compares against the fixture's own stream
       (its production visual match is a post-deploy check —
       see the header note). */
    const streamOf = { 71: "1794621491977-7103f47b9118-stream.mp4", 66: "1794621074705-18e7d3c7076e-stream.mp4", 51: "1794584938088-4c697f0da163-trimmed-upscaled-stream.mp4" };
    for (const rp of REPICKS318) {
      /* →319: play 71's poster on disk ends as the poster
         correction's 5.0s frame (R318's 19.5s grab is the
         outgoing frame it replaces), so 71 compares against
         5.0 with 19.5 as the "old" frame. */
      const effTo = rp.id === 71 ? 5.0 : rp.to;
      const effFrom = rp.id === 71 ? 19.5 : rp.from;
      const posterFile = path.join(upDir, `poster-${rp.id}.jpg`);
      const streamFile = path.join(upDir, streamOf[rp.id]);
      const fNew = path.join(tmpRoot, `p${rp.id}-new.jpg`), fOld = path.join(tmpRoot, `p${rp.id}-old.jpg`);
      let sNew = 0, sOld = 0, settled = false;
      for (let i = 0; i < 60 && !settled; i++) {
        if ((await grabFrame(streamFile, effTo, fNew)) && (effFrom == null || (await grabFrame(streamFile, effFrom, fOld)))) {
          sNew = await ssim(posterFile, fNew);
          sOld = effFrom == null ? 0 : await ssim(posterFile, fOld);
          settled = sNew > 0.85 && sNew > sOld;
        }
        if (!settled) await sleep(2000);
      }
      ok(settled, `poster-${rp.id}.jpg is the ${effTo}s frame (SSIM vs the ${effTo}s grab ${sNew.toFixed(3)}${effFrom == null ? "" : `, vs the ${effFrom}s grab ${sOld.toFixed(3)}`})`);
      const cand = path.join(VISUALS, "row", "frames", `p${rp.id}-${rp.to}.jpg`);
      if (rp.id !== 71 && fs.existsSync(cand)) {
        const sCand = await ssim(posterFile, cand);
        ok(sCand > 0.8, `poster-${rp.id}.jpg matches the prepared candidate frame (SSIM ${sCand.toFixed(3)})`);
      }
      ok(fs.existsSync(path.join(upDir, `poster-${rp.id}-prerepick318.jpg`)), `the outgoing poster-${rp.id}.jpg is preserved as poster-${rp.id}-prerepick318.jpg`);
    }

    /* ---------- (1) Hero C ---------- */
    console.log("— (1) Hero C —");
    let p75 = null, heroReady = false;
    for (let i = 0; i < 150 && !heroReady; i++) {
      plays = await payload();
      p75 = plays.find((h) => h.id === 75) || p75;
      if (p75 && p75.hero_url && p75.hero_url_m) heroReady = true; else await sleep(4000);
    }
    ok(heroReady, `play 75 hero_url + hero_url_m in the payload (${p75 && p75.hero_url}, ${p75 && p75.hero_url_m})`);
    const stream75 = path.join(upDir, "1794695420867-8f5df70347ec-trimmed-stream.mp4");
    const heroFile = path.join(upDir, path.basename((p75.hero_url || "").split("?")[0]) /* →322: hero URLs carry the R322 ?v= token; the file name is the part before it */);
    const heroMFile = path.join(upDir, path.basename((p75.hero_url_m || "").split("?")[0]) /* →322 */);
    ok(fs.existsSync(heroFile) && fs.existsSync(heroMFile), "both Hero C rendition files exist on disk");
    ok(path.basename(heroFile).endsWith("-hero.mp4") && path.basename(heroMFile).endsWith("-hero-m.mp4"), "the rendition names are the R316 hero names (payload contract unchanged)");
    const streamDur = await probeDur(stream75);
    const heroDur = await probeDur(heroFile), heroMDur = await probeDur(heroMFile);
    ok(Math.abs(heroDur - 27.24) <= 0.5, `hero duration ≈27.24s (stream ${streamDur.toFixed(2)}s, hero ${heroDur.toFixed(2)}s) — →323: the hero is now the V3 edit (0-6.5 + 6.5-15 + 30-41 with the slow-mo swing), superseding the R318 "stream − 15.0s" shape; the V3 spec itself is asserted in test-r323`);
    ok(Math.abs(heroMDur - heroDur) < 0.35, `hero-m duration matches the hero's (${heroMDur.toFixed(2)}s vs ${heroDur.toFixed(2)}s)`);
    console.log(`    [r318 figures] play 75: stream ${fs.statSync(stream75).size}B/${streamDur.toFixed(2)}s → hero C ${fs.statSync(heroFile).size}B/${heroDur.toFixed(2)}s, hero-m ${fs.statSync(heroMFile).size}B/${heroMDur.toFixed(2)}s`);
    /* Frame 0 = Kameron at the plate: the direct crop of the
       stream's 15.0s frame, and the approved preview's frame 0. */
    const hF0 = path.join(tmpRoot, "hc-f0.jpg"), dF0 = path.join(tmpRoot, "hc-direct0.jpg"), sOld = path.join(tmpRoot, "hc-oldopen.jpg");
    await grabFrame(heroFile, 0, hF0);
    await grabFrame(stream75, 15.0, dF0, cropVf318(0));
    await grabFrame(stream75, 0.6, sOld);
    const sDirect0 = await ssim(hF0, dF0), sOldOpen = await ssim(hF0, sOld);
    ok(sDirect0 > 0.9, `hero frame 0 is the cropped 15.0s frame — Kameron at the plate (SSIM vs the direct crop ${sDirect0.toFixed(3)})`);
    ok(sOldOpen < 0.8, `hero frame 0 is NOT the old wide opening (SSIM vs the stream's 0.6s full frame ${sOldOpen.toFixed(3)})`);
    const pvF0 = path.join(VISUALS, "hero", "hero-C-tighter-payoff-frame0.jpg");
    if (fs.existsSync(pvF0)) {
      const sPv = await ssim(hF0, pvF0);
      ok(sPv > 0.7, `hero frame 0 matches the approved Option C preview's frame 0 (SSIM ${sPv.toFixed(3)}; the preview was cut from the master, so the stream encode sits a generation below it)`);
    }
    /* Contact ~2.1s in: the hero's 2.1s frame is the cropped
       stream frame at 17.1s (the measured contact). */
    const hF21 = path.join(tmpRoot, "hc-f21.jpg"), dF21 = path.join(tmpRoot, "hc-direct21.jpg");
    await grabFrame(heroFile, 2.1, hF21);
    await grabFrame(stream75, 17.1, dF21, cropVf318(2.1));
    const sContact = await ssim(hF21, dF21);
    ok(sContact > 0.85, `contact lands ~2.1s in (SSIM vs the cropped 17.1s stream frame ${sContact.toFixed(3)})`);
    /* The pan holds the crop (and the band stays out) all the
       way: sampled hero frames match the modelled crop of the
       corresponding stream frames. The band itself occupies
       the full frame's top ~35 rows (measured on the source);
       the crop window starts at y=170, so a hero that IS the
       crop cannot contain it.
       →323: the hero is now the V3 edit, cut from the MASTER
       on the V3 timeline — the samples ride the edit's own
       screen→source map (0-1.35 at 1x, 1.35-3.83 the slowed
       swing, then 1x through the segments) against the
       modelled crop of the master (1372x772 @ y254 on the
       1920x1080 basis, the preview's geometry), and the
       sample points span all three segments. The grade is
       the one expected difference (SSIM bar unchanged). */
    const master75 = path.join(upDir, "1794695420867-8f5df70347ec-trimmed.mp4");
    const screenToHero323 = (s) => s < 1.35 ? s : (s < 3.83 ? 1.35 + (s - 1.35) / 2 : (s < 7.73 ? 2.60 + (s - 3.83) : (s < 16.23 ? 6.5 + (s - 7.73) : 30 + (s - 16.23))));
    const cropVf323 = (heroT) => `crop=1372:772:${Math.round(44 + 450 * Math.max(0, Math.min(1, (heroT - 2.5) / 2.5)))}:254,scale=1280:720`;
    let cropHolds = true;
    for (const t of [5, 12, 20, 26]) {
      const hf = path.join(tmpRoot, `hc-f${t}.jpg`), df = path.join(tmpRoot, `hc-direct${t}.jpg`);
      await grabFrame(heroFile, t, hf);
      await grabFrame(master75, 15.0 + screenToHero323(t), df, cropVf323(screenToHero323(t)));
      const s = await ssim(hf, df);
      if (!(s > 0.85)) { cropHolds = false; console.log(`    hero frame at ${t}s: SSIM vs the modelled V3 crop ${s.toFixed(3)}`); }
    }
    ok(cropHolds, "sampled hero frames (5s/12s/20s/26s) all match the modelled crop on the V3 timeline — the pan + window hold to the end of the clip (→323: was the Hero C 5s/12s/30s/44s sampling of the 45.48s cut)");
    /* Band absence, directly: the hero frame 0's top-center
       (where the full frame carries the GAMECHANGER band) is
       uniform dusk sky — every sampled row is bright, none
       carries the band's dark rows (the source's same region
       measures rows as dark as ~119). */
    const bandRaw = path.join(tmpRoot, "hc-band.raw");
    await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", "0", "-i", heroFile, "-frames:v", "1", "-vf", "crop=280:35:500:0,format=gray", "-f", "rawvideo", "-y", bandRaw]);
    const bd = fs.readFileSync(bandRaw);
    let minRow = 255;
    for (let y = 0; y < 35; y += 5) { let sum = 0; for (let x = 0; x < 280; x++) sum += bd[y * 280 + x]; minRow = Math.min(minRow, sum / 280); }
    ok(minRow > 145, `no GAMECHANGER band in the hero's top rows (dimmest sampled row mean luma ${minRow.toFixed(1)} — sky, not the band)`);
    /* The hero treatment is play-75-only and the stream/feed
       sources are untouched. */
    let onlyHero75 = true;
    for (const h of plays) { if (h.id !== 75 && (h.hero_url || h.hero_url_m)) { onlyHero75 = false; console.log(`    play ${h.id} unexpectedly has hero renditions`); } }
    ok(onlyHero75, "no other fixture play has hero renditions");
    ok(p75.stream_url === "/uploads/1794695420867-8f5df70347ec-trimmed-stream.mp4", "play 75's stream_url (feed/detail source) is unchanged");
    let ejA = {}; { const d = readDbA(); const row = d.prepare("SELECT enhance_json FROM highlights WHERE id=75").get(); d.close(); try { ejA = JSON.parse(row.enhance_json || "{}"); } catch {} }
    ok(ejA.r316hero && typeof ejA.r316hero.r318spec === "string" && ejA.r316hero.r318spec.startsWith("r323v3:r323c:15:1372x772@254:44-494"),
      `the r316hero record carries the spec signature ("${ejA.r316hero && ejA.r316hero.r318spec}") — →323: the V3 edit's signature (the r318spec slot, cut from the 1080p master) supersedes the Hero C signature`);
    /* State for the idempotency boot (C). */
    const stateA = {
      hero: fs.statSync(heroFile).mtimeMs, heroM: fs.statSync(heroMFile).mtimeMs,
      heroSize: fs.statSync(heroFile).size, heroMSize: fs.statSync(heroMFile).size,
      poster75: fs.statSync(path.join(upDir, "poster-75.jpg")).mtimeMs,
      posters: Object.fromEntries(REPICKS318.map((rp) => [rp.id, fs.statSync(path.join(upDir, `poster-${rp.id}.jpg`)).mtimeMs])),
    };
    fs.writeFileSync(path.join(tmpRoot, "stateA.json"), JSON.stringify(stateA));

    /* ---------- (4) profile strip (browser) ---------- */
    console.log("— (4) profile athlete-line strip —");
    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => typeof openAthlete === "function", null, { timeout: 30000 });
    await page.evaluate(() => openAthlete("6c1188de1afb0274"));
    await page.waitForFunction(() => { const n = document.querySelector("#athleteName"); return n && n.textContent.includes("Nicholas"); }, null, { timeout: 20000 });
    await page.waitForFunction(() => !!document.querySelector("#profilePinned317 .pin-card317"), null, { timeout: 20000 });
    /* The strip renders through the profile board's own card
       call — cardHtml(play, { numbers: true, nameOnly318:
       true }) — probed here on a detached node with those
       exact opts (since the →318 de-duplication below, the
       pinned play's card no longer sits in the live list to
       be probed in place; the live-DOM strip proof rides the
       Dedup athlete's listed card in section (5)). */
    const strip = await page.evaluate(() => {
      const play = (typeof ALL_PLAYS !== "undefined" ? ALL_PLAYS : []).find((p) => p.id === 71);
      const mk = (opts) => { const host = document.createElement("div"); host.innerHTML = play ? cardHtml(play, opts) : ""; const ln = [...host.querySelectorAll("p.meta")].find((el) => el.textContent.trim().startsWith("Athlete:")); return ln ? ln.textContent.replace(/\s+/g, " ").trim() : ""; };
      return {
        line: mk({ numbers: true, nameOnly318: true }),
        shared: play ? athleteLine(play) : "",
        sharedCard: mk({}),
        pinTitle: (document.querySelector("#profilePinned317 .pin-title317") || {}).textContent || "",
      };
    });
    ok(strip.line === "Athlete: Nicholas B.", `the profile card's athlete line names him ONLY ("${strip.line}")`);
    ok(!strip.line.includes("#13") && !strip.line.includes("Plainview"), `…with NO jersey number and NO team (stripped on the profile)`);
    ok(strip.shared.includes("#13") && strip.shared.includes("Plainview hawks"), "the shared athlete line's DEFAULT form still carries the number + team (the strip is profile-scoped, not global)");
    ok(strip.sharedCard.includes("#13") && strip.sharedCard.includes("Plainview hawks"), "the default full card (the standalone card form) still shows both");
    ok(strip.pinTitle === "Nicholas Crushes a Double", `the pinned card carries the approved title ("${strip.pinTitle}")`);
    /* The standalone play detail opens for the same play,
       athlete named, full title — untouched by the strip. */
    await page.evaluate(() => openPlayDetail(71));
    await page.waitForFunction(() => { const el = document.querySelector(".watch-title"); return el && el.textContent.includes("Nicholas Crushes"); }, null, { timeout: 20000 });
    const detail = await page.evaluate(() => ({ title: document.querySelector(".watch-title").textContent.trim(), line: (document.querySelector(".watch-line") || {}).textContent || "" }));
    ok(detail.line.includes("Nicholas B."), `the standalone play detail renders for play 71, athlete named ("${detail.line.replace(/\s+/g, " ").trim()}")`);

    /* ---------- (5) pinned-play de-duplication (browser) ---------- */
    console.log("— (5) profile pinned-play de-duplication —");
    await page.evaluate(() => { if (typeof hidePlayDetail === "function") hidePlayDetail(); });
    await page.evaluate(() => openAthlete("6c1188de1afb0274"));
    await page.waitForFunction(() => { const n = document.querySelector("#athleteName"); return n && n.textContent.includes("Nicholas"); }, null, { timeout: 20000 });
    await page.waitForTimeout(600);
    const pinState318 = () => page.evaluate(() => {
      const pinBox = document.querySelector("#profilePinned317");
      const pinShown = !!pinBox && !pinBox.hidden && !!pinBox.querySelector(".pin-card317");
      const listIds = [...document.querySelectorAll("#athleteBoard .card")].map((c) => Number(c.dataset.playId));
      const emptyEl = document.querySelector("#athleteEmpty");
      return { pinShown, listIds, emptyShown: !!emptyEl && emptyEl.style.display !== "none" };
    });
    let ps318 = await pinState318();
    ok(ps318.pinShown && !ps318.listIds.includes(71), "All view: the pinned Double shows in its pinned slot and NOT in the video list");
    ok(ps318.listIds.length === 0 && ps318.emptyShown, "single-play athlete: under the pinned card the list is the normal empty state, not a duplicate card");
    await page.evaluate(() => window.setProfileChip317("plays"));
    ps318 = await pinState318();
    ok(ps318.pinShown && !ps318.listIds.includes(71) && ps318.emptyShown, "Plays view: the pinned Double is not repeated in its own category list");
    await page.evaluate(() => window.setProfileChip317("skills"));
    ps318 = await pinState318();
    ok(ps318.listIds.length === 0 && ps318.emptyShown, "Skills & Firsts view: empty list, normal empty state");
    await page.evaluate(() => window.setProfileChip317("all"));
    /* A two-play athlete with team + jersey on file: pin the
       OLDER play — it leaves the list, the newer stays (and
       its live profile card carries the stripped line); move
       the pin and the older play returns. */
    const GUARD318 = "dedup318@example.com";
    const upLink318 = async (title, vid) => { const r = await fetch(BASE + "/api/highlights", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title, sport: "baseball", division: "boys", playerName: "Dedup Kid", team: "Dedup Sox", jersey: "7", videoUrl: `https://www.youtube.com/watch?v=${vid}`, guardianConsent: "true", notifyEmail: GUARD318 }) }); return (await r.json()).id; };
    const idA318 = await upLink318("Dedup Older", "dQw4w9WgXcQ");
    const idB318 = await upLink318("Dedup Newer", "aqz-KE-bpKQ");
    ok(idA318 > 0 && idB318 > 0 && idA318 !== idB318, `the two Dedup plays uploaded (${idA318}, ${idB318})`);
    for (const id of [idA318, idB318]) await fetch(BASE + `/api/highlights/${id}/status`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": OWNER }, body: JSON.stringify({ status: "approved" }) });
    const lk318 = await (await fetch(BASE + "/api/athletes/lookup?email=" + encodeURIComponent(GUARD318))).json();
    const ath318 = (lk318.athletes || [])[0].athlete_id;
    const setPin318 = (pinPlayId) => fetch(BASE + "/api/profile/update", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: GUARD318, athleteId: ath318, pinPlayId }) });
    await setPin318(idA318);
    await page.evaluate((aid) => openAthlete(aid), ath318);
    await page.waitForFunction(() => { const n = document.querySelector("#athleteName"); return n && n.textContent.includes("Dedup"); }, null, { timeout: 20000 });
    await page.waitForTimeout(700);
    ps318 = await pinState318();
    ok(ps318.pinShown && !ps318.listIds.includes(idA318) && ps318.listIds.includes(idB318), `two-play athlete: the pinned older play is excluded, the newer stays listed (list: ${ps318.listIds})`);
    const dedupStrip = await page.evaluate((idB) => {
      const card = document.querySelector(`#athleteBoard .card[data-play-id="${idB}"]`);
      const ln = card ? [...card.querySelectorAll("p.meta")].find((el) => el.textContent.trim().startsWith("Athlete:")) : null;
      return ln ? ln.textContent.replace(/\s+/g, " ").trim() : "";
    }, idB318);
    ok(dedupStrip.startsWith("Athlete: Dedup K.") && !dedupStrip.includes("#7") && !dedupStrip.includes("Dedup Sox"), `the listed profile card's line is stripped live on the profile ("${dedupStrip}")`);
    await setPin318(idB318);
    await page.evaluate((aid) => openAthlete(aid), ath318);
    await page.waitForTimeout(1000);
    ps318 = await pinState318();
    ok(ps318.pinShown && !ps318.listIds.includes(idB318) && ps318.listIds.includes(idA318), "moving the pin to the newer play restores the previously pinned play to the list");

    /* ---------- (6) merch pair labels + black Crown tile (phone) ---------- */
    console.log("— (6) merch pair kickers + black-backdrop Crown —");
    const mob318 = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mob318.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await mob318.waitForFunction(() => { const s = document.querySelector("#homePair311"); return s && !s.hidden && s.getClientRects().length > 0; }, null, { timeout: 30000 });
    await mob318.evaluate(() => document.querySelector("#homePair311").scrollIntoView({ block: "center" }));
    await mob318.waitForTimeout(900);
    const pair318 = await mob318.evaluate(() => {
      const R = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; };
      const labels = [...document.querySelectorAll("#homePair311 .hp311-kicker318")];
      const cards = [...document.querySelectorAll("#homePair311 .hp311-card")];
      const crown = document.querySelector("#homePair311 .pk-crown");
      const cs = labels.length ? getComputedStyle(labels[0]) : null;
      return {
        labelTexts: labels.map((l) => l.textContent.trim()),
        labelRects: labels.map(R),
        cardRects: cards.map(R),
        labelFont: cs ? cs.fontFamily : "", labelTransform: cs ? cs.textTransform : "", labelColor: cs ? cs.color : "",
        crownSrc: crown ? crown.getAttribute("src") : "", crownLoaded: !!crown && crown.complete && crown.naturalWidth > 0,
        btns: [...document.querySelectorAll("#homePair311 .hp311-btn")].map((b) => b.textContent.trim()),
      };
    });
    ok(pair318.labelTexts.length === 2 && pair318.labelTexts[0] === "Hoodie" && pair318.labelTexts[1] === "1 of 1", `both kicker labels render above the pair (got ${JSON.stringify(pair318.labelTexts)})`);
    ok(pair318.labelFont.includes("Anton") && pair318.labelTransform === "uppercase", `the labels wear the kicker treatment (Anton, uppercase — "${pair318.labelFont}")`);
    ok(Math.abs(pair318.labelRects[0].top - pair318.labelRects[1].top) <= 2, "the two labels sit on the same line");
    ok(pair318.labelRects[0].bottom <= pair318.cardRects[0].top + 2 && pair318.labelRects[1].bottom <= pair318.cardRects[1].top + 2, "each label stands ABOVE its tile's image");
    ok(Math.abs(pair318.labelRects[0].left - pair318.cardRects[0].left) <= 2 && Math.abs(pair318.labelRects[1].left - pair318.cardRects[1].left) <= 2, "each label is aligned to its tile's left edge");
    ok(Math.abs(pair318.cardRects[0].top - pair318.cardRects[1].top) <= 2, "the tiles stay side by side in one row (not stacked)");
    ok(pair318.crownSrc === "/mp-sample-crown-black.jpg" && pair318.crownLoaded, `the card tile's Crown image is the new black-backdrop asset (${pair318.crownSrc}, loaded=${pair318.crownLoaded})`);
    ok(pair318.btns.includes("Explore Hype Frame") && pair318.btns.includes("Get the Moment Pack"), `both tile buttons are unchanged (${JSON.stringify(pair318.btns)})`);
    await mob318.close();

    /* ---------- (7) audit BLOCKER: cards-only orders can submit ---------- */
    console.log("— (7) cards-only send-button gate (audit blocker) —");
    const p7 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await p7.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await p7.waitForFunction(() => typeof openMpStudio316 === "function" && (typeof ALL_PLAYS !== "undefined" ? ALL_PLAYS : []).some((p) => p.id === 71), null, { timeout: 30000 });
    const sendState318 = () => p7.evaluate(() => {
      const btn = document.querySelector("#hfOrderForm button[type=submit]");
      const cf = document.querySelector("#hfConfirm256");
      const label = cf && cf.closest ? cf.closest("label") : null;
      return { disabled: !!btn && btn.disabled, checked: !!cf && cf.checked, labelHidden: !!label && label.style.display === "none",
               mode: typeof hfMpMode292 === "function" ? hfMpMode292() : "?", opt: hfState.mpOption287, thanks: !!document.querySelector("#hfThanks250") && document.querySelector("#hfThanks250").offsetParent !== null };
    });
    const toReview318 = async (playId) => {
      await p7.evaluate((id) => openMpStudio316(id), playId);
      await p7.waitForFunction((id) => typeof hfState !== "undefined" && hfState.play && hfState.play.id === id && !hfState.browse281, playId, { timeout: 20000 });
      await p7.evaluate(() => { hfShowScreen215("review"); if (typeof hfReviewSync206 === "function") hfReviewSync206(); });
      await p7.waitForTimeout(700);
    };
    // (a) Cards-only, Pack only (play 71 via the Moment Pack door).
    await toReview318(71);
    let ss318 = await sendState318();
    ok(ss318.mode === "cards" && ss318.labelHidden && !ss318.checked, `cards-only Pack: the confirmation row is hidden and the box unticked (mode ${ss318.mode})`);
    ok(!ss318.disabled, "cards-only Pack: 'Send order request' is ENABLED with no checkbox interaction (the audit blocker, fixed)");
    await p7.fill("#hfGuardianEmail", "cards318@example.com");
    await p7.locator("#hfOrderForm button[type=submit]").click();
    await p7.waitForFunction(() => { const t = document.querySelector("#hfThanks250"); return !!t && t.offsetParent !== null; }, null, { timeout: 30000 });
    ok(true, "cards-only Pack: the order submits to the Thank You state");
    // (b) Cards-only, Crown only (play 78).
    await toReview318(78);
    await p7.locator("#hfMpOptCrown287").click();
    await p7.waitForTimeout(500);
    ss318 = await sendState318();
    ok(ss318.mode === "cards" && ss318.opt === "crown" && ss318.labelHidden && !ss318.checked && !ss318.disabled, `cards-only Crown-only: option Crown, button ENABLED, no checkbox (mode ${ss318.mode}, opt ${ss318.opt})`);
    await p7.fill("#hfGuardianEmail", "cards318@example.com");
    await p7.locator("#hfOrderForm button[type=submit]").click();
    await p7.waitForFunction(() => { const t = document.querySelector("#hfThanks250"); return !!t && t.offsetParent !== null; }, null, { timeout: 30000 });
    ok(true, "cards-only Crown-only: the order submits to the Thank You state");
    const ordDb318 = readDbA();
    const ord318 = ordDb318.prepare("SELECT COUNT(*) AS c FROM hype_frame_orders WHERE guardian_email=? AND cards_only=1").get("cards318@example.com");
    ordDb318.close();
    ok(ord318 && ord318.c >= 2, `both cards-only orders landed server-side (${ord318 && ord318.c} cards-only rows for the test guardian)`);
    // (c) Hoodie mode: the checkbox still gates the button.
    await toReview318(71);
    await p7.locator('#hfMpModeSegReview292 [data-mp-mode292="hoodie"]').click();
    await p7.waitForTimeout(500);
    ss318 = await sendState318();
    ok(ss318.mode === "hoodie" && !ss318.labelHidden && !ss318.checked && ss318.disabled, "Hoodie mode: the send button stays DISABLED until the spelling confirmation is ticked");
    await p7.locator("#hfConfirm256").click();
    await p7.waitForTimeout(300);
    ss318 = await sendState318();
    ok(ss318.checked && !ss318.disabled, "Hoodie mode: ticking the confirmation enables the send button");
    // (d) Both mode: same gate. (Re-enter through the door:
    // in Hoodie mode the Review mode segment stands down, so
    // the switch to Both starts from a fresh Cards arrival.)
    await toReview318(71);
    await p7.locator('#hfMpModeSegReview292 [data-mp-mode292="both"]').click();
    await p7.waitForTimeout(500);
    ss318 = await sendState318();
    ok(ss318.mode === "both" && !ss318.checked && ss318.disabled, "Both mode: the send button is DISABLED with the confirmation unticked");
    await p7.locator("#hfConfirm256").click();
    await p7.waitForTimeout(300);
    ss318 = await sendState318();
    ok(ss318.checked && !ss318.disabled, "Both mode: ticking the confirmation enables the send button");
    await p7.close();
    await browser.close();
    kill(srv); await sleep(500);

    /* ================= BOOT C — idempotency on boot A's data ================= */
    console.log("— boot C (idempotency, boot A's data dir) —");
    ({ srv, log } = bootServer(dataDir, tmpRoot));
    await waitUp(log);
    /* Wait until the hero backfill has actually swept every
       play (its completion line), so the no-re-cut asserts
       below are earned, not vacuous. */
    for (let i = 0; i < 120 && !log().includes("hero backfill complete"); i++) await sleep(2000);
    plays = await payload();
    const stateA2 = JSON.parse(fs.readFileSync(path.join(tmpRoot, "stateA.json"), "utf8"));
    ok(TITLES318.every((t) => { const p = plays.find((h) => h.id === t.id); return p && p.title === t.to; }), "second boot: the approved titles stand, unchanged");
    ok(REPICKS318.every((rp) => { const p = plays.find((h) => h.id === rp.id); return p && p.poster_time === (rp.id === 71 ? 5.0 : rp.to); }), "second boot: the re-picked poster_times stand, unchanged — →319: play 71 stands at the poster correction's 5.0 (idempotent under repick-r319)");
    const p75c = plays.find((h) => h.id === 75);
    ok(p75c && p75c.hero_url && fs.statSync(heroFile).mtimeMs === stateA2.hero && fs.statSync(heroFile).size === stateA2.heroSize && fs.statSync(heroMFile).mtimeMs === stateA2.heroM,
      "second boot: the Hero C renditions are NOT re-cut (the recorded spec signature counts them fresh)");
    ok(REPICKS318.every((rp) => fs.statSync(path.join(upDir, `poster-${rp.id}.jpg`)).mtimeMs === stateA2.posters[rp.id]), "second boot: the re-grabbed posters are NOT re-grabbed");
    ok(fs.statSync(path.join(upDir, "poster-75.jpg")).mtimeMs === stateA2.poster75, "second boot: poster-75 is NOT re-grabbed either (the →318 retirement-guard fixes: R241 no longer re-fires under R316's origin, R254 no longer re-fires under R318's)");
    kill(srv); await sleep(500);
  } catch (e) {
    kill(srv);
    throw e;
  }

  /* ================= BOOT B — the guards ================= */
  console.log("— boot B (guards: pre-edited title, unexpected poster_time) —");
  const dataDirB = path.join(tmpRoot, "dataB");
  fs.cpSync(NIGHTLY, dataDirB, { recursive: true });
  {
    const dbB = new DatabaseSync(path.join(dataDirB, "highlighthype.db"));
    dbB.prepare("UPDATE highlights SET title=? WHERE id=71").run("Family Edit — Do Not Stomp");
    const row = dbB.prepare("SELECT enhance_json FROM highlights WHERE id=66").get();
    let ej = {}; try { ej = JSON.parse(row.enhance_json || "{}"); } catch {}
    ej.r227time = { t: 9.9, origin: "family-pick", at: new Date().toISOString() };
    dbB.prepare("UPDATE highlights SET enhance_json=? WHERE id=66").run(JSON.stringify(ej));
    dbB.close();
  }
  ({ srv, log } = bootServer(dataDirB, tmpRoot));
  try {
    await waitUp(log);
    let playsB = await payload();
    const b71 = playsB.find((h) => h.id === 71);
    ok(b71 && b71.title === "Family Edit — Do Not Stomp", `a pre-edited title is NEVER stomped (play 71 keeps "${b71 && b71.title}")`);
    ok(TITLES318.filter((t) => t.id !== 71).every((t) => { const p = playsB.find((h) => h.id === t.id); return p && p.title === t.to; }), "the other five approved titles still apply around the guard");
    let bSettled = false;
    for (let i = 0; i < 60 && !bSettled; i++) {
      playsB = await payload();
      const a = playsB.find((h) => h.id === 71), b = playsB.find((h) => h.id === 51);
      bSettled = a && a.poster_time === 5.0 && b && b.poster_time === 7.75; // →319: 71 settles at the correction's 5.0 (via R318's 19.5)
      if (!bSettled) await sleep(2000);
    }
    const b66 = playsB.find((h) => h.id === 66);
    ok(bSettled, "boot B: plays 71 (→319: to the corrected 5.0) and 51 re-pick normally");
    ok(b66 && b66.poster_time === 9.9, `a poster_time standing at an unexpected value is NEVER stomped (play 66 keeps 9.9, got ${b66 && b66.poster_time})`);
  } finally {
    kill(srv);
  }
}

main().then(() => {
  console.log(`\ntest-r318: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}).catch((e) => { console.error("test-r318 error:", e); process.exit(1); });

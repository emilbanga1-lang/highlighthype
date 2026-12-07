/* Round 336 test — the Watch feed poster-hold fix (Emil,
   2026-12-06): "I hear sound but the videos do not play."
   The Round 316 poster hold lifted only when a frame had
   presented AT the slide's poster moment. On iOS WebKit,
   fastSeek settles on the keyframe at-or-before the target
   (sparse ~8.3s GOPs — the Round 332 finding), so the video
   plays UNDER the hold for the whole walk to the target:
   3.3s on play 81, ~6.9s on play 79, audio fully audible.
   Round 336 adds the settled-short path: short of the
   target, once the seek has settled and playback is
   genuinely advancing from the landing point (≥ 0.25s of
   continuous playhead movement from a stable anchor), the
   hold lifts over the moving frame. The resting-frame rule
   still governs any slide merely PRESENTING a frame (a
   paused warmed neighbour can never take the new path),
   the seek jump itself stays covered (seeking blocks the
   reveal; a playhead jump re-anchors), and restore()
   re-arms the anchor with the hold.
   What this suite pins down:
     A. Statics: the v336 pins; the R336 markers in
        feedWireHold316 (the anchor state, the settled-short
        branch, restore clearing the anchor); the pre-336
        gates (readyState ≥ 2, not seeking, the at-target
        comparison) all still present.
     B. Fixture truth from the PINNED 2026-12-02 nightly
        (the test-r299 rule): play 75's poster resolution
        starts at 17.5 — the fixture is the pinned night.
     C. VM drives of the real feedWireHold316 against stub
        videos (the test-r223 pattern): the iOS landing
        (seek settles at 0, target 3.3) lifts the hold at
        playhead 0.28s — inside ~0.5s of playback advancing
        and ~3s before the old gate — while the FIRST
        presented frame alone never lifts it (no
        black-flash regression); the same at play 79's
        6.872 target; the on-target landing lifts on the
        first presented frame; a paused slide short of the
        target never lifts, a paused slide AT the target
        still does; seeking and readyState still block; a
        slide with no poster moment keeps the legacy
        first-frame lift; restore() re-arms AND resets the
        anchor; a playhead jump re-anchors instead of
        counting as advance. A local witness replays the
        pre-336 gate over the iOS trace to show what it
        would have done.
     D. Booted server on a COPY of the pinned nightly:
        the served homepage carries the v337 pins and the
        served app.js carries the hold wiring.
   Rig: pipeline stages off (HH_NO_ENHANCE / POSTERCLEAN /
   REFRAME / SMARTPOSTER / STREAM / TRIM / UPSCALE), API
   keys blanked, OWNER_TOKEN set, mail captured — the
   test-r335 boot pattern. Fixture copies live under the
   workspace (the /tmp ceiling), never the pristine nightly.
   Run from the tree root:  node tests/test-r336.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import vm from "node:vm";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9336;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r336-owner-token";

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
function effPosterTime(ej) {
  const ct = ej && ej.r209 ? Number(ej.r209.chosenTime) : NaN;
  if (Number.isFinite(ct) && ct > 0) return ct;
  const t227 = ej && ej.r227time ? Number(ej.r227time.t) : NaN;
  if (Number.isFinite(t227) && t227 > 0) return t227;
  return null;
}
function bootServer(dataDir, tmpRoot) {
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, OWNER_TOKEN: OWNER,
    SMTP_USER: "r336@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    ANTHROPIC_API_KEY: "", OPENAI_API_KEY: "", ELEVENLABS_API_KEY: "", RUNWAYML_API_SECRET: "", RUNWAY_API_KEY: "", PEXELS_API_KEY: "",
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; srv.stdout.on("data", (d) => { log += d; }); srv.stderr.on("data", (d) => { log += d; });
  console.log(`    (server pid ${srv.pid})`);
  return { srv, log: () => log };
}
async function killServer(srv) {
  if (!srv || srv.exitCode !== null) return;
  const pid = srv.pid;
  try { srv.kill("SIGKILL"); } catch {}
  await new Promise((r) => { srv.once("exit", r); setTimeout(r, 5000); });
  console.log(`    (server pid ${pid} killed)`);
}
async function waitUp(log) {
  for (let i = 0; i < 90; i++) { try { const r = await get("/api/highlights"); if (r.status === 200) return true; } catch {} await sleep(500); }
  throw new Error("server did not come up. Log tail:\n" + log().slice(-2500));
}

/* A stub slide + video + hold in the test-r223 pattern.
   step(ct) is one presented frame at that playhead: the
   engine's timeupdate arms an rVFC, then the frame
   presents and the callback runs the reveal. firstFrame
   enters through the "playing" event instead. */
function mkHold(posterTime, duration = 24) {
  const listeners = {};
  const v = {
    readyState: 4, seeking: false, currentTime: 0, duration, paused: false, ended: false,
    _rvfc: [],
    addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
    requestVideoFrameCallback: (fn) => { v._rvfc.push(fn); },
    fire: (ev) => { (listeners[ev] || []).slice().forEach((fn) => fn()); },
    present: () => { const q = v._rvfc.splice(0, v._rvfc.length); q.forEach((fn) => fn()); },
  };
  const cls = new Set();
  const hold = { classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) } };
  const slide = {
    getAttribute: (a) => (a === "data-feed-poster-time" ? posterTime : null),
    querySelector: (sel) => (sel === "video" ? v : sel === ".feed316-hold" ? hold : null),
  };
  const out = () => cls.has("feed316-out");
  const step = (ct) => { v.currentTime = ct; v.fire("timeupdate"); v.present(); };
  const firstFrame = (ct) => { v.currentTime = ct; v.fire("playing"); v.present(); };
  return { v, hold, slide, out, step, firstFrame };
}

async function main() {
  const home = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics: pins + the R336 reveal condition —");
  ok(home.includes('src="app.js?v=337"') && home.includes('href="styles.css?v=337"'), "A: index.html pins app.js + styles at v337");
  const holdFn = appJs.slice(appJs.indexOf("function feedWireHold316"), appJs.indexOf("function feedSyncHypeLabel223"));
  ok(holdFn.length > 500 && holdFn.includes("feed316-hold"), "A: feedWireHold316 located in app.js");
  ok(holdFn.includes("let advBase336 = null, advLast336 = null;"), "A: the settled-short anchor state (advBase336 / advLast336) is declared");
  ok(holdFn.includes("if (ct - advBase336 < 0.25) return;"), "A: the advance threshold is 0.25s of continuous playhead movement");
  ok(holdFn.includes("if (paused || ended) { advBase336 = null; advLast336 = null; return; }"), "A: a paused/ended slide clears the anchor and keeps its cover (the resting-frame rule)");
  ok(holdFn.includes("if (rs < 2 || seeking) return;") && holdFn.includes("if (ct < tgt - 0.05)"), "A: the pre-336 gates stand — readyState ≥ 2, not seeking, the at-target comparison");
  ok(holdFn.includes("restore: () => { shown = false; advBase336 = null; advLast336 = null; hold.classList.remove(\"feed316-out\"); }"), "A: restore() re-arms the hold AND resets the anchor");
  ok(appJs.includes("if (typeof feedWireHold316 === \"function\") feedWireHold316(s);"), "A: feedRender189 still wires the hold per slide");

  /* ---------- (B) fixture truth ---------- */
  console.log("— (B) fixture truth: the pinned 2026-12-02 nightly —");
  if (!fs.existsSync(path.join(NIGHTLY, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY);
  {
    const fxDb = new DatabaseSync(path.join(NIGHTLY, "highlighthype.db"), { readOnly: true });
    const r75 = fxDb.prepare("SELECT enhance_json FROM highlights WHERE id=75").get();
    fxDb.close();
    let ej75 = {}; try { ej75 = JSON.parse(r75.enhance_json || "{}"); } catch {}
    ok(effPosterTime(ej75) === 17.5, `B: fixture truth — play 75's poster resolution starts at 17.5 (got ${effPosterTime(ej75)}); the fixture is the pinned night`);
  }

  /* ---------- (C) VM drives of the real feedWireHold316 ---------- */
  console.log("— (C) the reveal, driven against stub videos —");
  const sandbox = { console };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(holdFn, ctx);
  const wire = (h) => { sandbox.__slide = h.slide; vm.runInContext("feedWireHold316(__slide)", ctx); };
  /* The pre-336 gate, replayed as a witness over the same traces. */
  const oldGateLifts = (ct, tgt) => ct >= tgt - 0.05;

  /* C1 — the iOS landing on play 81's shape: seek settles
     at 0, poster target 3.3. */
  {
    const h = mkHold("3.3", 24);
    wire(h);
    h.firstFrame(0);
    ok(!h.out(), "C1: the first presented frame at the landing point does NOT lift the hold (a frame must present AND playback must advance — no black-flash regression)");
    h.step(0.1);
    ok(!h.out(), "C1: 0.1s of advance is not yet demonstrable advance — hold still on");
    h.step(0.28);
    ok(h.out(), "C1: the hold lifts once playback has advanced 0.28s from the landing point");
    ok(0.28 <= 0.5 && !oldGateLifts(0.28, 3.3) && oldGateLifts(3.25, 3.3), "C1: lift at playhead 0.28s — within ~0.5s of playback advancing; witness: the pre-336 gate held this same trace until 3.25s (Emil's 'first 3 seconds')");
  }
  /* C2 — the same landing at play 79's 6.872 target. */
  {
    const h = mkHold("6.872", 19);
    wire(h);
    h.firstFrame(0);
    ok(!h.out(), "C2: play 79's shape — the landing frame alone does not lift");
    h.step(0.3);
    ok(h.out() && !oldGateLifts(0.3, 6.872), "C2: the hold lifts at playhead 0.3s; the pre-336 gate would have held to 6.82s (Emil's 'does not play')");
  }
  /* C3 — the on-target landing (Chromium) is unchanged. */
  {
    const h = mkHold("3.3", 24);
    wire(h);
    h.firstFrame(3.3);
    ok(h.out(), "C3: a seek landing ON the target lifts on the first presented frame, as before");
  }
  /* C4 — the warmed neighbour: paused, short of target. */
  {
    const h = mkHold("3.3", 24);
    h.v.paused = true;
    wire(h);
    h.firstFrame(0);
    h.step(0); h.step(0);
    ok(!h.out(), "C4: a paused slide presenting frames short of the target never lifts (the resting-frame rule is intact)");
    h.step(0.4);
    ok(!h.out(), "C4: even a playhead reading past the advance threshold cannot lift while paused — the anchor clears on every paused look");
  }
  /* C5 — paused AT the resting frame still lifts. */
  {
    const h = mkHold("3.3", 24);
    h.v.paused = true;
    wire(h);
    h.firstFrame(3.3);
    ok(h.out(), "C5: a paused slide already AT its resting frame lifts on its presented frame (pre-336 behaviour preserved)");
  }
  /* C6 — seeking still covers the jump itself. */
  {
    const h = mkHold("3.3", 24);
    h.v.seeking = true;
    wire(h);
    h.firstFrame(3.3);
    ok(!h.out(), "C6: while seeking, even a frame at the target does not lift (the seek jump stays covered)");
    h.v.seeking = false;
    h.v.fire("seeked"); h.v.present();
    ok(h.out(), "C6: once the seek settles at the target, the hold lifts");
  }
  /* C7 — readyState still gates. */
  {
    const h = mkHold("3.3", 24);
    h.v.readyState = 1;
    wire(h);
    h.firstFrame(3.3);
    ok(!h.out(), "C7: no lift before HAVE_CURRENT_DATA, even at the target");
  }
  /* C8 — no poster moment: the legacy first-frame lift. */
  {
    const h = mkHold("", 24);
    wire(h);
    h.firstFrame(0);
    ok(h.out(), "C8: a slide with no poster moment reveals on its first presented frame, as before");
  }
  /* C9 — restore() re-arms and resets the anchor. */
  {
    const h = mkHold("3.3", 24);
    wire(h);
    h.firstFrame(0); h.step(0.28);
    ok(h.out(), "C9: setup — the iOS trace lifts the hold");
    h.slide._feedHold316.restore();
    ok(!h.out(), "C9: restore() re-arms the hold (the settle-pause path is unchanged)");
    h.firstFrame(0.3);
    ok(!h.out(), "C9: after restore the anchor starts fresh — a first frame at 0.3 does not lift on the pre-restore anchor's credit");
    h.step(0.6);
    ok(h.out(), "C9: …and 0.3s of fresh advance lifts it again");
  }
  /* C10 — a playhead jump re-anchors. */
  {
    const h = mkHold("3.3", 24);
    wire(h);
    h.firstFrame(0);
    h.step(0.2);
    ok(!h.out(), "C10: setup — 0.2s of advance, hold still on");
    h.step(2.0);
    ok(!h.out(), "C10: a jump to 2.0 re-anchors instead of counting as advance (a seek's landing never lifts its own cover)");
    h.step(2.3);
    ok(h.out() && !oldGateLifts(2.3, 3.3), "C10: 0.3s of advance from the new anchor lifts — still short of the target the old gate waited for");
  }

  /* ---------- (D) booted server on the pinned fixture ---------- */
  console.log("— (D) booted server: the round as served —");
  {
    const tmp = fs.mkdtempSync(path.join(ROOT, "..", ".hh-r336-boot-"));
    const dataDir = path.join(tmp, "data");
    fs.cpSync(NIGHTLY, dataDir, { recursive: true });
    const { srv, log } = bootServer(dataDir, tmp);
    try {
      await waitUp(log);
      const served = await get("/");
      ok(served.status === 200 && served.body.includes('src="app.js?v=337"') && served.body.includes('href="styles.css?v=337"'), "D: the served homepage carries the v337 pins");
      const servedApp = await get("/app.js");
      ok(servedApp.status === 200 && servedApp.body.includes("feedWireHold316") && servedApp.body.includes("feed316-out"), "D: the served app.js carries the hold wiring (the R325 minifier keeps top-level names + string literals; the anchor's locals are mangled by design)");
    } finally { await killServer(srv); }
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  console.log(`\n== test-r336: ${pass} passed, ${fail} failed ==`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error("SUITE ERROR:", e); process.exit(2); });

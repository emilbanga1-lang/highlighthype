// Round 285 (2026-11-30, Emil) — the Battles Daily player no
// longer autoplays with sound behind the homepage.
//
// Emil's report (20:16): "the Christian video is auto playing
// sound" on the homepage. Round 283 fixed the board tiles'
// mute, and a live probe after R283 still heard Christian —
// so the hunt went element by element (local server, the
// 2026-11-30 production backup, every <video> sampled while
// scrolling the homepage). Verdict: the gated board tiles are
// correctly muted (R283 works); the sound-maker is
// #dailyPlayer — the Battles view's Daily Battle player.
// loadDaily100 loads it eagerly at boot (today's side A was
// Christian's "second homer", a battle contender) and the
// btlPlayBig118 funnel PLAYED it, with sound, while
// #viewBattles was still hidden behind the homepage. The
// Round 158 sweeps run on view switches; boot is not a
// switch, so nothing ever paused it, and any later tap
// unlocked the audio for good.
//
// Fix (app.js only): inside btlPlayBig118 — the one funnel
// every big battle player starts through — if #viewBattles
// exists and is hidden, the clip still loads (poster + first
// frame ready) but playback is held: pause, flag
// dataset.hhHeld285, return before the play attempt. No
// #viewBattles element means no gate (partial DOMs keep the
// old behavior). switchView's battles entry resumes exactly
// a flagged, loaded, uncollapsed Daily player — a player the
// visitor paused is never force-resumed.
//
// Probe proof (production data, before → after): before, one
// unmuted+playing element on the homepage (dailyPlayer, play
// 66 raw file); after, NONE — and entering Battles flips the
// Daily player to playing with the flag cleared.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const home = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");

let n = 0;
function assert(cond, msg) { n += 1; if (!cond) { console.error("FAIL:", msg); process.exit(1); } console.log("ok", n, "-", msg); }

assert(home.includes('src="app.js?v=307"'), "pin: app.js is v286");

const funnel = appJs.slice(appJs.indexOf("function btlPlayBig118(player, force)"), appJs.indexOf("go(false);", appJs.indexOf("function btlPlayBig118(player, force)")) + "go(false);".length) + "\n}";
assert(funnel.includes('$("#viewBattles")') && funnel.includes("vb285.hidden"), "funnel: the gate reads the Battles view's hidden state");
assert(funnel.includes('player.dataset.hhHeld285 = "1"'), "funnel: a held player is flagged on the element");
assert(funnel.indexOf("vb285.hidden") < funnel.indexOf("go(false);"), "funnel: the gate stands before the play attempt");
assert(funnel.includes("delete player.dataset.hhHeld285"), "funnel: a visible start clears any stale hold flag");

const sv = appJs.slice(appJs.indexOf('if (v === "battles" && typeof initBattles === "function") initBattles();'), appJs.indexOf('if (v === "battles" && typeof initBattles === "function") initBattles();') + 1400);
assert(sv.includes('dataset.hhHeld285 === "1"') && sv.includes("btlPlayBig118(held285, false)"), "switchView: entering Battles resumes a flagged held player through the funnel");
assert(sv.includes("dailyCollapsed"), "switchView: a collapsed Daily card is not resumed");

/* ---- the funnel, exercised ---- */
function mkPlayer() {
  return { dataset: {}, error: null, networkState: 2, readyState: 4, currentSrc: "x",
    playCalls: 0, pauseCalls: 0,
    getAttribute() { return "clip.mp4"; },
    play() { this.playCalls++; return Promise.resolve(); },
    pause() { this.pauseCalls++; },
    closest() { return null; }, load() {} };
}
function runFunnel(vb) {
  const ctx = { $: (sel) => (sel === "#viewBattles" ? vb : null), btlShowRetry118: () => {} };
  vm.createContext(ctx);
  vm.runInContext(funnel + "\nthis.__f = btlPlayBig118;", ctx);
  return ctx.__f;
}
{
  const p = mkPlayer();
  runFunnel({ hidden: true })(p, false);
  assert(p.playCalls === 0 && p.pauseCalls >= 1 && p.dataset.hhHeld285 === "1", "gate: Battles hidden → loaded but NOT played, hold flagged");
}
{
  const p = mkPlayer(); p.dataset.hhHeld285 = "1";
  runFunnel({ hidden: false })(p, false);
  assert(p.playCalls === 1 && p.dataset.hhHeld285 === undefined, "gate: Battles visible → plays, hold flag cleared");
}
{
  const p = mkPlayer();
  runFunnel(null)(p, false);
  assert(p.playCalls === 1, "gate: no #viewBattles element → no gate (partial DOMs keep the old behavior)");
}

console.log(`\ntest-r285: ${n} assertions passed`);

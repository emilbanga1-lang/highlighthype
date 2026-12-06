/* Round 283 — board tiles must be INCAPABLE of sound.
   Emil (2026-11-30, on his iPhone): scrolling the homepage
   to the Watch board, a tile (Christian's play) autoplayed
   WITH SOUND. The gated tile markup has carried the muted
   attribute since Round 233, but iOS Safari does not
   reliably reflect the attribute onto the muted property
   for innerHTML-created elements whose src is assigned
   later by JS — exactly the gate's shape (render without
   src, IntersectionObserver assigns src and calls play()).
   Every other playing surface already sets the property in
   JS (the R163 showcase, the feed's apply-sound, the vfill
   clones); the board gate was the one that trusted markup.
   Fix: tileGateLoad233 forces v.muted = true and
   v.defaultMuted = true BEFORE the src lands and before
   play(); bindTileGate233 forces the same on every gated
   tile at bind time, so a tile is silent from birth.
   Nothing else changes: tiles still load/play in view and
   unload off view exactly as Rounds 233/251 built, and the
   tap still opens the play. Statics only — the suites have
   no iOS engine; the property assignments are the contract.
   Run: node test-r283.js — exits non-zero on failure. */
import fs from "node:fs";
import path from "node:path";

const ROOT = new URL(".", import.meta.url).pathname;
let oks = 0, failures = 0;
function assert(cond, msg) { if (cond) { oks++; console.log("ok -", msg); } else { failures++; console.error("FAIL -", msg); } }
const app = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
const idx = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");

assert(idx.includes("app.js?v=328"), "pin: index.html loads app.js?v=284 — \u2192285: pin now v286 (Round 285)");
assert(!idx.includes("app.js?v=284"), "pin: no stale v282 app.js reference — \u2192285: and no stale v284");

// The load path: muted property forced before src assignment and before play().
{
  const s = app.slice(app.indexOf("function tileGateLoad233(v)"), app.indexOf("function tileGateUnload233(v)"));
  const muteAt = s.indexOf("v.muted = true; v.defaultMuted = true;");
  const srcAt = s.indexOf('v.setAttribute("src", url);');
  const playAt = s.indexOf("v.play()");
  assert(muteAt > 0, "load: tileGateLoad233 forces the muted property in JS");
  assert(srcAt > muteAt, "load: the mute lands BEFORE the src assignment");
  assert(playAt > muteAt, "load: the mute lands BEFORE play()");
  assert(s.includes("Round 283"), "load: the fix carries its round marker");
}
// The bind path: every gated tile is muted at bind time.
{
  const s = app.slice(app.indexOf("function bindTileGate233(root)"), app.indexOf("/* Round 134: one Hall of Fame row"));
  assert(s.includes("v.muted = true; v.defaultMuted = true;"), "bind: bindTileGate233 forces the muted property on collected tiles");
  assert(s.indexOf("v.muted = true") < s.indexOf("new IntersectionObserver"), "bind: the mute lands before the observer is created");
}
// The markup contract is untouched (attribute still there as the fallback).
assert(app.includes('muted loop playsinline preload="none" class="tile-vid233 tile-vid316"'), "markup: the gated tile still renders the muted attribute — →316: the gated video's class is now tile-vid233 tile-vid316 (the fade-in contract rides along)");
console.log(`test-r283: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

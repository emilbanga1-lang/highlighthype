// Round 214 test: the studio stands alone — while the Hype
// Frame studio is the active panel, the whole home marketing
// stack stands down (Emil, 2026-11-26: "when someone clicks
// into the page to create one the hero area should not also be
// on the page"; options-widget pick: hide the WHOLE home
// stack; follow-up the same evening named #merchTeaser125 —
// "in studio when you scroll down you don't need to see the
// hype frame section from the home page").
// Run: node test-r214.js
// What this suite pins down:
//   A. Pins: app.js v213 / styles v209 (both files changed) —
//      →214: app.js now v214 / styles now v210 (Round 215).
//   B. The CSS: under body.hf-studio-open205 (the Round 205
//      body class showPanel already toggles) every .view-home
//      element is display:none, with the ONE carve-out the
//      Store doesn't need — #deck hosts the panels (its only
//      children are the six panels; only the active one
//      renders), so it stays display:block or the studio would
//      hide itself. The R205 pill rule and the body.store-open
//      rule are untouched.
//   C. The markup enumeration: exactly six .view-home elements
//      (hero #top, #deck, .owner-strip, #merchTeaser125 — the
//      homepage Hype Frame card Emil named, .final, .trust);
//      the studio section itself carries no view-home; the
//      footer carries none and stays; the studio keeps its own
//      Back to the board button.
//   D. VM drive of showPanel: hypeframe sets the class and
//      pauses EVERY .view-home video without playing the hero;
//      leaving to plays (or any other panel) clears the class
//      and restarts the hero under the Round 125 preference
//      (hh_music "off" → muted, otherwise sound on) with the
//      data-src lazy load honored; a plain panel switch with
//      no studio visit never force-plays the hero; the
//      store-open gate keeps the resume out of the Store's own
//      entry/exit path.
//   E. Entry funnel (statics): exactly two showPanel(
//      "hypeframe") call sites — openHypeFrame and the Round
//      200 return landing; the picker pick, the #hype-frame-
//      boot route, the hashchange route and the Round 139
//      history restore all reach the studio THROUGH
//      openHypeFrame; the choice modal's own-video path
//      (hfChoiceOwn → goSubmit) does NOT open the studio
//      panel; the body class is toggled in exactly one place.
//   F. Exit/restore (statics): the panel-button handler is
//      unchanged (showPanel + the #deck scroll — the deck is
//      the panel host, never hidden, so board entry lands as
//      it always has); openHypeFrame scrolls the studio panel
//      itself into view; goHome routes through showPanel(
//      "plays"); showHome carries the Round 214 guard (no hero
//      restart while the studio class is set — showPanel owns
//      the resume on studio exit).
//   G. Served: the homepage carries the new pins and the
//      teaser; the served CSS carries both R214 rules; the
//      served app.js carries the round's wiring.
// Exits non-zero on failure.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";

const ROOT = new URL(".", import.meta.url).pathname;
const assert = (cond, msg) => { if (!cond) throw new Error("FAIL: " + msg); console.log("ok -", msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function boot(port, extraEnv = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r214-"));
  const child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: tmp, AI_VISION_API_KEY: "", OPENAI_API_KEY: "", ...extraEnv },
    stdio: "pipe",
  });
  let log = "";
  child.stdout.on("data", (d) => { log += d; });
  child.stderr.on("data", (d) => { log += d; });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 50; i++) { try { await fetch(base + "/api/health"); break; } catch { await wait(200); } }
  return { tmp, child, base, getLog: () => log, stop: () => child.kill("SIGKILL") };
}

const home = fs.readFileSync(path.join(ROOT, "public/index.html"), "utf8");
const appJs = fs.readFileSync(path.join(ROOT, "public/app.js"), "utf8");
const css = fs.readFileSync(path.join(ROOT, "public/styles.css"), "utf8");

// ---- A. pins ----
assert(home.includes('href="styles.css?v=252"') && home.includes('src="app.js?v=282"'), "A: asset pins — app.js v213 / styles v209 (Round 214; both files changed) — →214: app.js now v214 (Round 215) — →217: app.js now v215 (Round 217); styles keeps v210 (unchanged this round); styles now v210 (Round 215) — →218: app.js now v216 (Round 218); styles keeps v210 (unchanged this round) — →219: app.js now v217 (Round 219); styles now v211 (Round 219) — →220: app.js now v218 (Round 220); styles now v212 (Round 220) — →221: app.js now v219 (Round 221); styles now v213 (Round 221) — →222: app.js now v220 (Round 222); styles now v214 (Round 222) — →224: app.js now v221 (Round 224); styles keeps v214 (unchanged this round) — →223: app.js now v222 (Round 223); styles now v215 (Round 223) — →226: app.js now v223 (Round 226); styles now v216 (Round 226) — →227: app.js now v224 (Round 227); styles now v217 (Round 227) — →229: app.js now v225 (Round 229); styles now v218 (Round 229) — →230: app.js now v226 (Round 230); styles now v219 (Round 230) — →231: app.js now v227 (Round 231); styles keeps v219 (unchanged this round) — →232: app.js now v228 (Round 232); styles now v220 (Round 232) — →233: app.js now v229 (Round 233); styles now v221 (Round 233) — →234: app.js now v230 (Round 234); styles keeps v221 (unchanged this round) — →235: app.js now v231 (Round 235); styles now v222 (Round 235) — →236: app.js now v232 (Round 236); styles now v223 (Round 236) — →237: app.js now v233 (Round 237); styles now v224 (Round 237) — →238: app.js now v234 (Round 238); styles now v225 (Round 238) — →239: app.js now v235 (Round 239); styles keeps v225 (unchanged this round) — →240: app.js now v236 (Round 240); styles now v226 (Round 240) — →242: app.js now v237 (Round 242); styles now v227 (Round 242) — →243: app.js now v238 (Round 243); styles keeps v227 (unchanged this round) — →244: app.js now v239 (Round 244); styles now v228 (Round 244) — →245: app.js now v240 (Round 245); styles keeps v228 (unchanged this round) — →246: app.js now v241 (Round 246); styles now v230 (Round 246) — →247: styles now v230 (Round 247) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");

// ---- B. the CSS hide rule + the deck carve-out ----
assert(css.includes("body.hf-studio-open205 .view-home{display:none}"), "B: while the studio is open, every .view-home element is display:none under the Round 205 body class");
assert(css.includes("body.hf-studio-open205 #deck.view-home{display:block}"), "B: the deck carve-out — #deck hosts the panels and stays, or the studio would hide itself");
assert(css.includes("body.hf-studio-open205 .float-submit{display:none}"), "B: the Round 205 floating-pill rule rides the same body class, untouched");
assert(css.includes("body.store-open .view-home{display:none}"), "B: the Store's own home-stack rule is untouched (the shop lives outside the deck, so it needs no carve-out)");

// ---- C. the markup enumeration ----
/* →265 REMOVED-BY-SPEC (Emil 2026-11-29): two enumerated
   elements leave the stack — the hero ('class="hero
   view-home" id="top"') and the Featured section
   ('class="home-feat230 view-home" id="homeFeat230"') — and
   one joins it: the Swipe Feed section. The intro overlay
   is NOT a home-stack element: it is a fixed overlay with
   its own show/hide lifecycle, and it can never be up while
   the studio is reachable (it blocks all clicks while up,
   and deep-link studio entries never show it).
   →275 RESTORED-BY-ASK (Emil 2026-11-29): the trust band
   rejoins the stack (deleted in →263, asked back the same
   evening) — a plain static .view-home div with no video,
   so the CSS hide takes it with the rest and the app.js
   video sweep has nothing to pause in it. */
for (const frag of ['class="home-feed265 view-home" id="homeFeed265"', 'class="deck view-home" id="deck"', 'class="view-home owner-strip"', 'class="merch-teaser125 view-home" id="merchTeaser125"', 'class="home-battle230 view-home" id="homeBattle230"', 'class="home-more230 view-home" id="homeMore230"', 'class="home-lb230 view-home" id="homeLb230"', 'class="trust view-home"'])
  assert(home.includes(frag), "C: home-stack element ships — " + frag);
assert(!home.includes('class="final view-home"') && home.includes('class="trust view-home"'), "C: →263 REMOVED-BY-SPEC (Emil 2026-11-29): the final CTA and trust sections no longer ship (was: home-stack elements — 'class=\"final view-home\"', 'class=\"trust view-home\"') — →275 RESTORED-BY-ASK (Emil 2026-11-29): the trust section ships again as a home-stack element (it rejoins the enumeration above); the final CTA stays deleted");
assert((home.match(/class="[^"]*view-home/g) || []).length === 8, "C: exactly eight elements carry .view-home — the enumerated hide set is complete — →230: the B2 homepage's three sections (Today's Battle / Featured / More Highlights) join the home stack as .view-home elements, so the hide set grows from six to nine — →255: the leaderboard's own section (#homeLb230) joins the stack, nine → ten — →263 REMOVED-BY-SPEC (Emil 2026-11-29): the final CTA + trust sections are deleted, ten → eight — →265 REMOVED-BY-SPEC (Emil 2026-11-29): the hero + Featured leave, the Swipe Feed joins, eight → seven (the intro overlay is not a stack element — see the enumeration note) — →275 RESTORED-BY-ASK (Emil 2026-11-29): the trust band returns to the stack, seven → eight");
assert(home.includes('<section class="panel" id="hypeframe" data-panel="hypeframe">'), "C: the studio section is a plain panel — it does NOT carry view-home, so the hide can never take it");
assert(home.includes('id="merchTeaser125"'), "C: #merchTeaser125 (the homepage Hype Frame card Emil named) is in the hide set via its view-home class");
assert(home.includes("<footer>") && !/<footer[^>]*view-home/.test(home), "C: the footer carries no view-home — it stays while the studio is open");
{
  const studio = home.slice(home.indexOf('id="hypeframe"'), home.indexOf('id="how"'));
  assert(studio.includes('id="hfBackBtn246"') && studio.includes("Back to the board") && !/<button[^>]*id="hfBackBtn246"[^>]*data-panel-btn/.test(studio) && appJs.includes("window.hfBack246"), "C: the studio keeps its own Back to the board exit (a panel button — the restore path) — →246: the button is #hfBackBtn246 and NO LONGER rides the generic [data-panel-btn] handler (that handler was the bug: it always landed on the Watch board); hfBack246 exits to the board (→253: from every entry point; the R246 origin return is superseded)");
}

// ---- D. VM drive of showPanel: class + hero pause/resume ----
{
  const classes = new Set();
  const body = { classList: {
    toggle: (c, force) => { if (force) classes.add(c); else classes.delete(c); },
    contains: (c) => classes.has(c),
    add: (c) => classes.add(c),
    remove: (c) => classes.delete(c),
  } };
  const mkVideo = () => ({
    dataset: { src: "/hero-film.mp4" }, _src: "", muted: false, playCount: 0, pauseCount: 0,
    getAttribute(a) { return a === "src" ? (this._src || null) : null; },
    set src(v) { this._src = v; }, get src() { return this._src; },
    play() { this.playCount++; return Promise.resolve(); },
    pause() { this.pauseCount++; },
  });
  const hero = mkVideo(), extra = mkVideo();
  const panels = ["plays", "hypeframe", "athlete"].map((p) => ({ dataset: { panel: p }, classList: { toggle: () => {} } }));
  let musicPref = null;
  const sb = {
    console,
    document: { body },
    $: (sel) => (sel === "#heroVideo" ? hero : null),
    $$: (sel) => (sel === ".panel[data-panel]" ? panels : sel === ".view-home video" ? [hero, extra] : []),
    hidePlayDetail: () => {},
    hhStorageGet: () => musicPref,
  };
  sb.window = sb;
  const spStart = appJs.indexOf("function showPanel(name)");
  const showPanelSrc = appJs.slice(spStart, appJs.indexOf('$$("[data-panel-btn]").forEach((b) => b.addEventListener', spStart));
  vm.runInContext(showPanelSrc, vm.createContext(sb));

  sb.showPanel("hypeframe");
  assert(classes.has("hf-studio-open205"), "D: opening the studio sets body.hf-studio-open205 (the hide + pill stand-down engage)");
  assert(hero.pauseCount === 1 && extra.pauseCount === 1, "D: studio entry pauses EVERY .view-home video — the hero cannot play, audibly or at all, behind the hidden stack");
  assert(hero.playCount === 0, "D: studio entry never starts the hero");

  sb.showPanel("plays");
  assert(!classes.has("hf-studio-open205"), "D: leaving to the board clears the class — the whole stack is restored");
  assert(hero.playCount === 1 && hero.muted === false && hero._src === "/hero-film.mp4", "D: studio exit restarts the hero under the Round 125 preference (music ON when hh_music is unset) and honors the data-src lazy load");

  sb.showPanel("plays");
  assert(hero.playCount === 1, "D: a panel switch with no studio visit before it never force-plays the hero — other panels' behavior is unchanged");

  musicPref = "off";
  sb.showPanel("hypeframe");
  assert(hero.pauseCount === 2, "D: re-entering the studio pauses the home films again");
  sb.showPanel("athlete");
  assert(!classes.has("hf-studio-open205") && hero.playCount === 2 && hero.muted === true, "D: leaving the studio to ANY panel restores the stack and restarts the hero — muted when the visitor muted it (hh_music off)");

  sb.showPanel("hypeframe");
  classes.add("store-open");
  sb.showPanel("plays");
  assert(hero.playCount === 2, "D: the store-open gate keeps the resume out of the Store's path — showStore/showHome keep their own hero handling");
}

// ---- E. entry funnel statics ----
assert((appJs.match(/showPanel\("hypeframe"\)/g) || []).length === 2, "E: exactly two showPanel(\"hypeframe\") call sites — openHypeFrame and the Round 200 return landing; every studio entry funnels through showPanel");
assert((appJs.match(/classList\.toggle\("hf-studio-open205"/g) || []).length === 1, "E: the studio body class is toggled in exactly one place (showPanel) — no entry path can bypass the hide");
{
  const ohf = appJs.slice(appJs.indexOf("window.openHypeFrame"), appJs.indexOf("function initHfStudio"));
  assert(ohf.includes('showPanel("hypeframe")'), "E: openHypeFrame (play cards, play detail, the posted-play picker) activates the studio through showPanel — →231: sample plays funnel here too but are refused BEFORE showPanel (they land on the choice card instead)");
  assert(ohf.includes('getElementById("hypeframe").scrollIntoView'), "E: studio entry scrolls the studio PANEL into view — never a hidden home-stack element");
  const landing = appJs.slice(appJs.indexOf("async function hfReturnLanding200"), appJs.indexOf("async function hfReturnLanding200") + 700);
  assert(landing.includes('showPanel("hypeframe")'), "E: the Shopify return landing (/?hf_order=) opens the studio through showPanel");
  assert(appJs.includes("window.hfPickerPick202 = (id) => { closeHfChoice(); openHypeFrame(id); }"), "E: the Round 202 picker pick reaches the studio through openHypeFrame");
  assert((appJs.match(/openHypeFrame\(Number\(hm\[1\]\)\)/g) || []).length === 2, "E: the #hype-frame-<id> deep link reaches the studio through openHypeFrame on BOTH routes (boot + hashchange)");
  const apply = appJs.slice(appJs.indexOf("function hhApply139"), appJs.indexOf("function hhSettle139"));
  assert(apply.includes("openHypeFrame(place.hf)"), "E: the Round 139 history restore re-enters the studio through openHypeFrame (browser Back/Forward included)");
  assert(appJs.includes("window.hfChoiceOwn = () => { closeHfChoice(); goSubmit(); }"), "E: the choice modal's own-video path goes to the upload flow (goSubmit) — it never opens the studio panel, so the hide never engages there");
}

// ---- F. exit / restore statics ----
{
  const handler = appJs.slice(appJs.indexOf('$$("[data-panel-btn]").forEach((b) => b.addEventListener'), appJs.indexOf("/* Round 51"));
  assert(handler.includes("showPanel(b.dataset.panelBtn)") && handler.includes('document.getElementById("deck")?.scrollIntoView({ behavior: "smooth" })'), "F: the panel-button handler is unchanged — panel switch + the #deck scroll (the deck is the panel host and is never hidden, so board entry lands exactly as before)");
  const goHomeSrc = appJs.slice(appJs.indexOf("function goHome()"), appJs.indexOf('window.addEventListener("hashchange"'));
  assert(goHomeSrc.includes('showPanel("plays")'), "F: the logo / home navigation restores through showPanel(\"plays\") — class cleared, stack back, hero resumed");
  const showHomeSrc = appJs.slice(appJs.indexOf("function showHome()"), appJs.indexOf("\nfunction ", appJs.indexOf("function showHome()") + 10));
  assert(showHomeSrc.includes('!document.body.classList.contains("hf-studio-open205")'), "F: showHome carries the Round 214 guard — no hero restart while the studio class is set; showPanel owns the resume on studio exit");
  assert(showPanelSrcIncludes214(), "F: showPanel carries the Round 214 media wiring (wasStudio214 + the .view-home video sweep)");
  function showPanelSrcIncludes214() {
    const s = appJs.indexOf("function showPanel(name)");
    const src = appJs.slice(s, appJs.indexOf('$$("[data-panel-btn]").forEach((b) => b.addEventListener', s));
    return src.includes("wasStudio214") && src.includes('$$(".view-home video")');
  }
}

// ---- G. served ----
{
  const s = await boot(41214);
  try {
    const served = await (await fetch(s.base + "/")).text();
    assert(served.includes('src="app.js?v=282"') && served.includes('href="styles.css?v=252"'), "G: the served homepage carries the Round 214 pins — →221: now app.js v219 / styles v213 (Round 221) — →223: app.js now v222 (Round 223); styles now v215 (Round 223) — →226: app.js now v223 (Round 226); styles now v216 (Round 226) — →227: app.js now v224 (Round 227); styles now v217 (Round 227) — →229: app.js now v225 (Round 229); styles now v218 (Round 229) — →230: app.js now v226 (Round 230); styles now v219 (Round 230) — →231: app.js now v227 (Round 231); styles keeps v219 (unchanged this round) — →232: app.js now v228 (Round 232); styles now v220 (Round 232) — →233: app.js now v229 (Round 233); styles now v221 (Round 233) — →234: app.js now v230 (Round 234); styles keeps v221 (unchanged this round) — →235: app.js now v231 (Round 235); styles now v222 (Round 235) — →236: app.js now v232 (Round 236); styles now v223 (Round 236) — →237: app.js now v233 (Round 237); styles now v224 (Round 237) — →238: app.js now v234 (Round 238); styles now v225 (Round 238) — →239: app.js now v235 (Round 239); styles keeps v225 (unchanged this round) — →240: app.js now v236 (Round 240); styles now v226 (Round 240) — →242: app.js now v237 (Round 242); styles now v227 (Round 242) — →243: app.js now v238 (Round 243); styles keeps v227 (unchanged this round) — →244: app.js now v239 (Round 244); styles now v228 (Round 244) — →245: app.js now v240 (Round 245); styles keeps v228 (unchanged this round) — →246: app.js now v241 (Round 246); styles now v230 (Round 246) — →247: styles now v230 (Round 247) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");
    assert(served.includes('id="merchTeaser125"') && served.includes('class="merch-teaser125 view-home"'), "G: the served homepage still ships the teaser on the home page — it is hidden only while the studio is open");
    const servedCss = await (await fetch(s.base + "/styles.css")).text();
    assert(servedCss.includes("body.hf-studio-open205 .view-home{display:none}") && servedCss.includes("body.hf-studio-open205 #deck.view-home{display:block}"), "G: the served styles carry the hide rule + the deck carve-out");
    const servedApp = await (await fetch(s.base + "/app.js")).text();
    assert(servedApp.includes("wasStudio214") && servedApp.includes('$$(".view-home video")'), "G: the served app.js carries the round's media wiring");
  } finally { s.stop(); }
}

console.log("\nALL R214 CHECKS PASSED");

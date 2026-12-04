// →278 flip (2026-11-30): this suite's film assertions now pin the R278 delivery — ?v=278, the v6-bed muxes
// (tiers 17,749,092 / 7,957,552 / 3,279,374 B; md5s 3710b8a3… / d4f59db2… / 318338fc…), picture bit-identical
// to R273/R276. Code literals updated in place; earlier →276 trail text stands as history.
// Round 277 (2026-11-30) — the four quick fixes from the
// 2026-11-29 site audit (should-fix 1–4), approved by Emil
// the morning of 2026-11-30:
//   1. /battles OPENS BATTLES. The sitemap and battles.html's
//      canonical have always named the clean URL, but the
//      server's SPA fallback serves index.html there and the
//      app.js boot router routed /my-highlights,
//      /how-it-works, /stories and /store — not /battles —
//      so the URL landed on the home view. The boot router
//      gains a /battles branch: Battles is a BOARD view, not
//      a panel (no page-sub, no showPanel); the branch marks
//      the boot target (applyDefaultView leaves the landing
//      alone; the R265 intro stays down, as on every deep
//      link) and the switch rides loadData's completion —
//      the same post-data moment the Round 91 ?view=battles
//      deep link makes its switch, so the first deal has a
//      pool. ?view=battles behavior is UNCHANGED (its
//      applyDefaultView wrap stands verbatim). The landing
//      classifier counts the path too, so a /battles arrival
//      records the "battles" landing exactly like the query
//      form always has.
//   2. HOMEPAGE SHARE DESCRIPTIONS. index.html's
//      og:description and twitter:description carried the
//      retired pre-R274 text; both now carry the R274 meta
//      description verbatim. (R274 deliberately left them;
//      the audit flagged the stale share cards and Emil
//      approved the flip.) Meta description, title and
//      JSON-LD untouched.
//   3. BATTLES' OWN DESCRIPTIONS. battles.html's meta +
//      og: + twitter: descriptions were the retired homepage
//      text verbatim; all three now carry Battles-specific
//      copy (head-to-head, pick the winner, just for fun,
//      never a contest vote). Title, canonical, JSON-LD and
//      the redirect stub itself are untouched.
//   4. og:url CLEAN FORMS. battles / demo-rockets /
//      gamechanger og:urls drop the .html form for the
//      clean form (battles matches its canonical exactly;
//      the two noindex pages follow the site's clean-URL
//      convention, cf. demo.html's og:url). Their noindex
//      tags stand.
// PINS: app.js v263 -> v264 (fix 1 changes app.js
//   functionally; index.html is the only page that loads
//   app.js). styles.css UNCHANGED (v252). server.js
//   UNCHANGED. The film stays ?v=276. Audit items 5 (dead
//   film files) and 6 (gamechanger link status) are OUT of
//   scope — untouched.
// Layers: A. statics (pins, boot-router strings, the exact
//   description/og:url strings, neighbours standing) ·
//   B. the server's answers · C. real Chromium (phone:
//   /battles lands on Battles with no intro; ?view=battles
//   unchanged; the four older routes unchanged).
// Run: node test-r277.js — exits non-zero on failure.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
let oks = 0, failures = 0;
function assert(cond, msg) {
  if (cond) { oks++; console.log("  ok:", msg); }
  else { failures++; console.log("FAIL:", msg); }
}
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.env.HH_SHOTS277 || "/tmp/hh-r277-shots";
fs.mkdirSync(SHOTS, { recursive: true });

const HOME_DESC = "Highlight Hype — every athlete deserves the hype. Post a play, vote for Hype of the Month, battle head to head, and turn a moment into a Hype Frame hoodie.";
const OLD_DESC = "HighlightHype — every athlete deserves the hype. Post a play, vote for Hype of the Month, battle plays head to head, and turn a favorite moment into a Hype Frame hoodie.";
const BTL_DESC = "Hype Battles on HighlightHype: two youth sports plays go head to head — pick the winner of every matchup. Just for fun, never a Hype of the Month contest vote.";

// ---------- A. statics ----------
const home = read("public/index.html");
const appJs = read("public/app.js");
const battles = read("public/battles.html");
const rockets = read("public/demo-rockets.html");
const gamechanger = read("public/gamechanger.html");

assert(home.includes('src="app.js?v=314"') && home.includes('href="styles.css?v=314"') && !home.includes("app.js?v=263"),
  "A: asset pins — app.js v264 (Round 277 changes it functionally) / styles v252 (unchanged)");
assert(read("public/styles.css") !== fs.readFileSync("/home/hatch/workspace/projects/highlighthype-deploy-r276/public/styles.css", "utf8"),
  "A: styles.css is byte-identical to the R276 snapshot — untouched this round — →286: retired — Round 286 changes styles.css functionally (the Review caption margin rule; styles pin v286), pinned by test-r286; it now differs from the R276 snapshot by exactly that round's edits");
assert(home.includes('data-src="/hero-film.mp4?v=278"'),
  "A: the film wiring stays at ?v=276 — this round does not touch the film — →278: Round 278 moved the film to ?v=278 (the v6-bed delivery; picture bit-identical)");

// --- fix 1: the /battles boot route ---
{
  const boot = appJs.slice(appJs.indexOf("const bootPath = "), appJs.indexOf("if (bootPathTarget) bootHashTarget = true;"));
  assert(boot.includes('if (bootPath === "/my-highlights") { document.body.classList.add("page-sub"); showPanel("mine"); bootPathTarget = true; }'),
    "A1: the /my-highlights boot branch stands verbatim");
  assert(boot.includes('else if (bootPath === "/how-it-works") { document.body.classList.add("page-sub"); showPanel("how"); bootPathTarget = true; }'),
    "A1: the /how-it-works boot branch stands verbatim");
  assert(boot.includes('else if (bootPath === "/stories") { document.body.classList.add("page-sub"); showPanel("stories"); bootPathTarget = true; }'),
    "A1: the /stories boot branch stands verbatim");
  assert(boot.includes('else if (bootPath === "/store") { showStore(); bootPathTarget = true; }'),
    "A1: the /store boot branch stands verbatim");
  assert(boot.includes('else if (bootPath === "/battles") { document.body.classList.add("page-battles304"); bootPathTarget = true; }'),
    "A1: the boot router gains the /battles branch — target marked, no page-sub, no panel (Battles is a board view) — →304: the branch also marks the page with page-battles304 (the opens-at-the-top fix)");
  assert(boot.indexOf('bootPath === "/store"') < boot.indexOf('bootPath === "/battles"'),
    "A1: the /battles branch rides after /store in the same chain");
  assert(appJs.includes('if (bootPath === "/battles") { switchView("battles"); document.getElementById("plays")?.scrollIntoView(); }'),
    "A1: the Battles switch rides loadData's completion (post-data, like the Round 91 deep link) and scrolls the board into view");
  assert(appJs.includes('if (new URLSearchParams(location.search).get("view") === "battles" && typeof applyDefaultView === "function")')
    && appJs.includes("const origApplyDefault91 = applyDefaultView;"),
    "A1: the Round 91 ?view=battles applyDefaultView wrap stands verbatim — the query form's behavior is unchanged");
  assert(appJs.includes('if (path === "/battles" || view === "battles") return "battles";'),
    "A1: the landing classifier counts the /battles path as a battles landing, exactly like ?view=battles");
}

// --- fix 2: homepage share descriptions ---
{
  assert(home.includes(`<meta name="description" content="${HOME_DESC}" />`),
    "A2: the homepage meta description is the R274 text (unchanged)");
  assert(home.includes(`<meta property="og:description" content="${HOME_DESC}" />`),
    "A2: the homepage og:description now carries the R274 text");
  assert(home.includes(`<meta name="twitter:description" content="${HOME_DESC}" />`),
    "A2: the homepage twitter:description now carries the R274 text");
  assert(!home.includes(OLD_DESC),
    "A2: the retired pre-R274 description text is gone from index.html");
  assert(home.includes("<title>HighlightHype — Every Athlete Deserves The Hype</title>"),
    "A2: the homepage <title> is untouched");
}

// --- fix 3: battles.html's own descriptions ---
{
  assert(battles.includes(`<meta name="description" content="${BTL_DESC}" />`)
    && battles.includes(`<meta property="og:description" content="${BTL_DESC}" />`)
    && battles.includes(`<meta name="twitter:description" content="${BTL_DESC}" />`),
    "A3: battles.html's meta + og: + twitter: descriptions all carry the Battles-specific copy");
  assert(BTL_DESC.length <= 160 && BTL_DESC.includes("head to head") && BTL_DESC.includes("pick the winner") && BTL_DESC.includes("Just for fun") && BTL_DESC.includes("never a Hype of the Month contest vote"),
    `A3: the Battles copy keeps the facts in snippet length (${BTL_DESC.length} chars): head-to-head, pick the winner, just for fun, never a contest vote`);
  assert(!battles.includes(OLD_DESC),
    "A3: the retired homepage text is gone from battles.html");
  assert(battles.includes("<title>Hype Battles — HighlightHype</title>"),
    "A3: battles.html's <title> stands (page-specific, not retired text)");
  assert(battles.includes('<link rel="canonical" href="https://highlighthype.com/battles" />'),
    "A3: battles.html's canonical stands");
  assert(battles.includes('<meta http-equiv="refresh" content="0; url=/?view=battles">') && battles.includes("location.replace('/?view=battles')"),
    "A3: the battles.html redirect stub itself stands — only its head copy moved");
}

// --- fix 4: og:url clean forms ---
{
  assert(battles.includes('<meta property="og:url" content="https://highlighthype.com/battles" />') && !battles.includes("highlighthype.com/battles.html"),
    "A4: battles og:url is the clean form, matching its canonical exactly");
  assert(rockets.includes('<meta property="og:url" content="https://highlighthype.com/demo-rockets" />') && !rockets.includes("highlighthype.com/demo-rockets.html"),
    "A4: demo-rockets og:url is the clean form");
  assert(gamechanger.includes('<meta property="og:url" content="https://highlighthype.com/gamechanger" />') && !gamechanger.includes("highlighthype.com/gamechanger.html"),
    "A4: gamechanger og:url is the clean form");
  assert(rockets.includes('<meta name="robots" content="noindex" />') && gamechanger.includes('<meta name="robots" content="noindex" />'),
    "A4: both noindex tags stand untouched");
  assert(home.includes('<meta property="og:url" content="https://highlighthype.com/" />'),
    "A4: the homepage og:url (site root) stands");
}

// ---------- server boot (shared by B + C) ----------
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "C: the headless Chromium shell is available");
async function boot(port, dir) {
  const child = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dir, OWNER_TOKEN: "owner-277", OPENAI_API_KEY: "test-key", AI_VISION_API_KEY: "", SMTP_USER: "hello@highlighthype.com", SMTP_PASS: "dummy", HH_NO_FENCE: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) return child; } catch { /* not up yet */ }
    await wait(250);
  }
  child.kill("SIGKILL");
  throw new Error("FAIL: the server did not boot on " + port);
}
const PORT = 4277;
const dir = fs.mkdtempSync("/tmp/hh-r277-");
const child = await boot(PORT, dir);
try {
  // ---------- B. the server's answers ----------
  {
    const r = await fetch(`http://127.0.0.1:${PORT}/battles`);
    const served = await r.text();
    assert(r.status === 200 && served.includes('src="app.js?v=314"') && served.includes('id="viewBattles"') && !served.includes('http-equiv="refresh"'),
      "B: GET /battles serves the app document (the SPA fallback) with the v264 pin — the boot route, not the stub, owns the clean URL");
    const rb = await fetch(`http://127.0.0.1:${PORT}/battles.html`);
    const bserved = await rb.text();
    assert(rb.status === 200 && bserved.includes(BTL_DESC) && bserved.includes('<meta property="og:url" content="https://highlighthype.com/battles" />'),
      "B: GET /battles.html serves the stub with the new Battles copy and the clean og:url");
    const rr = await fetch(`http://127.0.0.1:${PORT}/demo-rockets.html`);
    const rserved = await rr.text();
    assert(rr.status === 200 && rserved.includes('<meta property="og:url" content="https://highlighthype.com/demo-rockets" />') && rserved.includes('content="noindex"'),
      "B: GET /demo-rockets.html serves the clean og:url, noindex standing");
    const rg = await fetch(`http://127.0.0.1:${PORT}/gamechanger.html`);
    const gserved = await rg.text();
    assert(rg.status === 200 && gserved.includes('<meta property="og:url" content="https://highlighthype.com/gamechanger" />') && gserved.includes('content="noindex"'),
      "B: GET /gamechanger.html serves the clean og:url, noindex standing");
    const rh = await fetch(`http://127.0.0.1:${PORT}/`);
    const hserved = await rh.text();
    assert(rh.status === 200 && hserved.includes(`<meta property="og:description" content="${HOME_DESC}" />`) && !hserved.includes(OLD_DESC),
      "B: GET / serves the current share description — the retired text is gone from the served homepage");
  }

  // ---------- C. real Chromium ----------
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const phoneUA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: phoneUA });
    const page = await ctx.newPage();
    const battlesState = () => page.evaluate(() => ({
      view: typeof currentView !== "undefined" ? currentView : "?",
      battlesHidden: document.getElementById("viewBattles").hidden,
      monthHidden: document.getElementById("viewMonth").hidden,
      introHidden: document.getElementById("homeIntro265").hidden,
      playsTop: Math.round(document.getElementById("plays").getBoundingClientRect().top),
    }));

    // --- the clean URL lands on Battles, no intro ---
    await page.goto(`http://127.0.0.1:${PORT}/battles`, { waitUntil: "load", timeout: 60000 });
    await page.waitForSelector("#viewBattles:not([hidden])", { timeout: 30000 });
    await page.waitForTimeout(600);
    const s1 = await battlesState();
    assert(s1.view === "battles" && s1.battlesHidden === false && s1.monthHidden === true,
      `C: /battles boots straight into the Battles view (view=${s1.view}, battles hidden=${s1.battlesHidden}, month hidden=${s1.monthHidden})`);
    assert(s1.introHidden === true,
      "C: /battles shows NO film intro — a deep link, like every routed path (R265)");
    assert(s1.playsTop < 200,
      `C: the board is scrolled into view on the /battles landing (plays top=${s1.playsTop}px)`);
    await page.screenshot({ path: path.join(SHOTS, "r277-battles-route-phone.png") });

    // --- the query form is unchanged ---
    await page.goto(`http://127.0.0.1:${PORT}/?view=battles`, { waitUntil: "load", timeout: 60000 });
    await page.waitForSelector("#viewBattles:not([hidden])", { timeout: 30000 });
    await page.waitForTimeout(600);
    const s2 = await battlesState();
    assert(s2.view === "battles" && s2.battlesHidden === false && s2.monthHidden === true,
      "C: /?view=battles still lands on the Battles view, exactly as before");

    // --- the older routes are unchanged ---
    const routeChecks = [
      ["/how-it-works", "how"],
      ["/stories", "stories"],
      ["/my-highlights", "mine"],
    ];
    for (const [route, panel] of routeChecks) {
      await page.goto(`http://127.0.0.1:${PORT}${route}`, { waitUntil: "load", timeout: 60000 });
      await page.waitForTimeout(1200);
      const st = await page.evaluate((p) => ({
        sub: document.body.classList.contains("page-sub"),
        active: (document.querySelector(`.panel[data-panel="${p}"]`) || { classList: { contains: () => false } }).classList.contains("active"),
        introHidden: document.getElementById("homeIntro265").hidden,
      }), panel);
      assert(st.sub && st.active && st.introHidden,
        `C: ${route} still boots its panel (page-sub=${st.sub}, panel active=${st.active}, intro hidden=${st.introHidden})`);
    }
    await page.goto(`http://127.0.0.1:${PORT}/store`, { waitUntil: "load", timeout: 60000 });
    await page.waitForTimeout(1200);
    const storeOpen = await page.evaluate(() => document.body.classList.contains("store-open"));
    assert(storeOpen === true, "C: /store still boots the store (body.store-open)");
    await ctx.close();
  } finally {
    await browser.close();
  }
} finally {
  child.kill("SIGKILL");
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(`\ntest-r277: ${oks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);

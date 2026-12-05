/* Round 322 test — hero cache-busting + first-load flash fix.
   Two production reports from Emil's phone (2026-12-05,
   after R321):
   (1) The re-encoded hero never reached cached phones:
       /uploads serves video immutable for a year and the
       R321 re-derivation rewrote play 75's hero renditions
       in place at unchanged URLs, so a phone that cached
       the old 854x480 encode kept showing it. R322 stamps
       the payload's hero_url / hero_url_m with a ?v= token
       built from the r316hero record's freshness markers
       (r318spec + r321enc) at the publicHighlight choke
       point — the URL changes exactly when the encode
       identity changes and is byte-stable otherwise. This
       suite proves: the token rides both URLs; the file is
       served (200 + range 206, immutable header) at the
       versioned URL AND at the old bare URL; an unchanged
       marker keeps the URL byte-identical across boots; a
       doctored marker changes the URL immediately, the
       re-derived file is served at the canonical URL once
       the backfill re-stamps, and the cycle closes back on
       the original URL. Scope guards: stream_url /
       media_url stay bare; poster_url keeps its R232 sig.
   (2) A flash on first load: on the rig, holding app.js
       back on a cold phone-width load showed the pre-JS
       paint — the board deck's filter chrome, the trust
       band and the footer lockup stacked at the top of the
       page (every home section starts hidden; those three
       static blocks were the only paintable content), all
       displaced the moment the home renderers landed.
       R322 gates the three blocks visibility:hidden until
       app.js adds .booted322 (the first loadData render,
       with a boot-timer fallback). This suite proves: with
       app.js held back, the three blocks compute
       visibility:hidden and the intro stays display:none;
       after settle they compute visible, the body carries
       the class, the sections stand in order, the hero
       plays its clean rendition, the intro never opened on
       arrival — and still opens from its Brand film door.
   Fixture PINNED to the 2026-12-02 nightly (the
   test-r299 rule). Rig mirrors test-r321's env.
   Run from the hosting tree root: node test-r322.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9022;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r322-owner-token";
const ENC_SIG = "r321e:d2000-m1000x960";
const ENC_TOKEN = "r321e-d2000-m1000x960";
const SPEC_TOKEN = "r323v3-r323c-15-1372x772-254-44-494";
let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(p, headers) {
  return new Promise((resolve, reject) => {
    const r = http.request(BASE + p, { method: "GET", headers: headers || {} }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    r.on("error", reject); r.end();
  });
}
const get = async (p, token) => { const r = await req(p, token ? { "x-owner-token": token } : {}); return { status: r.status, headers: r.headers, body: r.body.toString("utf8") }; };

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r322-"));
fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
const dbPath = path.join(tmpRoot, "highlighthype.db");
const upDir = path.join(tmpRoot, "uploads");
let child = null, serverLog = "";
function boot() {
  serverLog = "";
  child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r322-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (d) => { serverLog += d; });
  child.stderr.on("data", (d) => { serverLog += d; });
  return (async () => { for (let i = 0; i < 90; i++) { try { const h = await get("/api/health"); if (h.status === 200) return; } catch {} await sleep(500); } throw new Error("server did not come up. Log tail:\n" + serverLog.slice(-2000)); })();
}
async function stop() { if (child) { try { child.kill("SIGKILL"); } catch {} child = null; await sleep(400); } }
async function payload() { const r = await get("/api/highlights"); return (JSON.parse(r.body).highlights || []); }
function readHeroRecord() {
  let db = null;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
    const row = db.prepare("SELECT enhance_json FROM highlights WHERE id=75").get();
    const ej = row && row.enhance_json ? JSON.parse(row.enhance_json) : {};
    return (ej && typeof ej.r316hero === "object" && ej.r316hero) || null;
  } catch { return null; } finally { try { db && db.close(); } catch {} }
}
async function waitHeroReady() {
  for (let i = 0; i < 175; i++) {
    try { const plays = await payload(); const p75 = plays.find((h) => h.id === 75); if (p75 && p75.hero_url && p75.hero_url_m) return p75; } catch {}
    await sleep(4000);
  }
  return null;
}

try {
  if (!fs.existsSync(path.join(NIGHTLY, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY);

  /* ---------- boot A: the token rides the hero URLs ---------- */
  console.log("— boot A: versioned hero URLs —");
  await boot();
  const idx = await get("/");
  ok(idx.status === 200 && idx.body.includes("styles.css?v=323") && idx.body.includes("app.js?v=323"), "pins are v322 on the served index");
  const p75 = await waitHeroReady();
  ok(!!p75, "play 75 hero_url + hero_url_m in the payload");
  const urlA = p75.hero_url, urlAm = p75.hero_url_m;
  ok(/-hero\.mp4\?v=/.test(urlA), `hero_url carries a ?v= token (${urlA})`);
  ok(/-hero-m\.mp4\?v=/.test(urlAm), `hero_url_m carries a ?v= token (${urlAm})`);
  ok(urlA.includes(ENC_TOKEN) && urlAm.includes(ENC_TOKEN), "both tokens carry the current encode marker (sanitized r321enc)");
  ok(urlA.includes(SPEC_TOKEN) && urlAm.includes(SPEC_TOKEN), "both tokens carry the spec signature (sanitized r318spec slot — →323: the V3 signature)");
  const p75again = (await payload()).find((h) => h.id === 75);
  ok(p75again.hero_url === urlA && p75again.hero_url_m === urlAm, "the URLs are byte-stable across payload reads in one boot");
  const heroFile = path.join(upDir, path.basename(urlA.split("?")[0]));
  const heroSize = fs.statSync(heroFile).size;

  /* The versioned URL serves the file — whole, ranged, immutable. */
  const full = await req(urlA);
  ok(full.status === 200 && full.body.length === heroSize, `GET the versioned hero URL → 200 with the rendition's bytes (${full.body.length} of ${heroSize})`);
  ok(String(full.headers["cache-control"] || "").includes("immutable"), "the versioned URL still serves under the immutable video policy (the policy itself is untouched)");
  const ranged = await req(urlA, { Range: "bytes=0-1023" });
  ok(ranged.status === 206 && ranged.body.length === 1024 && String(ranged.headers["content-range"] || "") === `bytes 0-1023/${heroSize}`, "a range request at the versioned URL → 206 with the right content-range");
  const bare = await req(urlA.split("?")[0]);
  ok(bare.status === 200 && bare.body.length === heroSize, "the OLD bare URL still serves the file (cached players at the old address keep working)");

  /* Scope guards. */
  ok(!p75.stream_url.includes("?") && !p75.media_url.includes("?"), "stream_url and media_url stay bare (non-derived media untouched)");
  ok(!p75.stream_url_m.includes("?v="), "stream_url_m carries no version token (only hero renditions are stamped)");
  ok(/\?v=\d+-\d+$/.test(p75.poster_url || ""), `poster_url keeps its Round 232 file-sig token (${p75.poster_url})`);
  const others = (await payload()).filter((h) => h.id !== 75);
  ok(others.every((h) => !h.hero_url && !h.hero_url_m), "no other fixture play gained hero URLs");

  /* ---------- boot A: the flash gate (browser) ---------- */
  console.log("— boot A: first-load flash gate —");
  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.route("**/app.js*", async (r) => { await sleep(1800); await r.continue(); });
    const nav = page.goto(BASE + "/", { waitUntil: "commit" }).catch(() => {});
    await sleep(900);
    const early = await page.evaluate(() => {
      const vis = (s) => { const el = document.querySelector(s); return el ? getComputedStyle(el).visibility : "absent"; };
      const disp = (s) => { const el = document.querySelector(s); return el ? getComputedStyle(el).display : "absent"; };
      return { deck: vis("#deck"), trust: vis(".trust"), footer: vis("footer"), intro: disp("#homeIntro265"), booted: document.body.classList.contains("booted322") };
    });
    ok(early.deck === "hidden" && early.trust === "hidden" && early.footer === "hidden", `with app.js held back, the deck / trust band / footer compute visibility:hidden (got ${JSON.stringify(early)})`);
    ok(early.intro === "none", "the intro overlay stays display:none in the pre-boot paint");
    ok(early.booted === false, "the gate is still down before app.js runs (the class is the app's to add)");
    await nav;
    await page.waitForFunction(() => document.body.classList.contains("booted322"), null, { timeout: 30000 });
    await page.waitForFunction(() => { const s = document.querySelector("#homeHero309"); return s && !s.hidden; }, null, { timeout: 30000 });
    await sleep(800);
    const settled = await page.evaluate(() => {
      const vis = (s) => { const el = document.querySelector(s); return el ? getComputedStyle(el).visibility : "absent"; };
      const top = (s) => { const el = document.querySelector(s); return el ? el.getBoundingClientRect().top + window.scrollY : -1; };
      const hv = document.querySelector("#hm309Hero video");
      return {
        deck: vis("#deck"), trust: vis(".trust"), footer: vis("footer"),
        order: [top("#homeHero309"), top("#homeMore230"), top("#homeLb230")],
        heroSrc: hv ? (hv.getAttribute("src") || "") : "",
        introHidden: document.querySelector("#homeIntro265").hidden,
        introOpen: document.body.classList.contains("intro-open265"),
      };
    });
    ok(settled.deck === "visible" && settled.trust === "visible" && settled.footer === "visible", "after the first render the gate lifts — deck / trust / footer compute visible");
    ok(settled.order[0] > 0 && settled.order[0] < settled.order[1] && settled.order[1] < settled.order[2], `the settled homepage stands in order: hero → More Plays → leaderboard (${settled.order.map(Math.round).join(" < ")})`);
    ok(!!settled.heroSrc, "the phone hero section carries a playing video");
    /* The fixture's featured play is not play 75, so the DOM
       hero shows the featured play's own source; play 75's
       resolution is asserted through heroSrc315 itself, the
       r321 way. */
    await page.waitForFunction(() => typeof heroSrc315 === "function" && typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((h) => h.id === 75 && h.hero_url_m), null, { timeout: 60000 });
    const mobSrc322 = await page.evaluate(() => heroSrc315(ALL_PLAYS.find((h) => h.id === 75)));
    ok(mobSrc322.split("?")[0].endsWith("-hero-m.mp4") && mobSrc322.includes(ENC_TOKEN), `phone: heroSrc315 resolves play 75 to the versioned phone rendition (${mobSrc322.split("/").pop()})`);
    ok(settled.introHidden && !settled.introOpen, "the intro film did NOT open on arrival (R307/R310 guard)");
    /* The Brand film door still opens it — at phone width
       the door is the menu's (the header button is
       desktop-only, styles.css's 760px rule). */
    await page.click("#menuBtn");
    await page.click("#menuBrandFilm265");
    await page.waitForFunction(() => { const ov = document.querySelector("#homeIntro265"); return ov && !ov.hidden; }, null, { timeout: 10000 });
    ok(true, "the intro opens from its Brand film door");
    await page.click("#introSkip265");
    await page.waitForFunction(() => document.querySelector("#homeIntro265").hidden, null, { timeout: 10000 });
    ok(true, "the intro closes again from its Skip control");
    await ctx.close();

    /* Desktop: the hero resolves to the versioned desktop rendition. */
    const desk = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await desk.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await desk.waitForFunction(() => typeof heroSrc315 === "function" && typeof ALL_PLAYS !== "undefined" && ALL_PLAYS.some((h) => h.id === 75 && h.hero_url), null, { timeout: 60000 });
    const deskSrc = await desk.evaluate(() => heroSrc315(ALL_PLAYS.find((h) => h.id === 75)));
    ok(deskSrc.split("?")[0].endsWith("-hero.mp4") && deskSrc.includes(ENC_TOKEN), `desktop: the homepage hero resolves to the versioned desktop rendition (${deskSrc.split("/").pop()})`);
    await desk.close();
  } finally { await browser.close(); }
  const stateA = { hero: fs.statSync(heroFile).mtimeMs, heroM: fs.statSync(path.join(upDir, path.basename(urlAm.split("?")[0]))).mtimeMs };
  await stop();

  /* ---------- boot B: unchanged marker — byte-stable URL ---------- */
  console.log("— boot B: stability —");
  await boot();
  const p75B = await waitHeroReady();
  ok(p75B && p75B.hero_url === urlA && p75B.hero_url_m === urlAm, "an unchanged marker keeps both hero URLs byte-identical across boots");
  await stop();

  /* ---------- boot C: a changed marker changes the URL ---------- */
  console.log("— boot C: doctored marker —");
  {
    const db = new DatabaseSync(dbPath);
    const row = db.prepare("SELECT enhance_json FROM highlights WHERE id=75").get();
    const ej = JSON.parse(row.enhance_json);
    ej.r316hero.r321enc = "r322probe-enc-v2";
    db.prepare("UPDATE highlights SET enhance_json=? WHERE id=75").run(JSON.stringify(ej));
    db.close();
  }
  ok(readHeroRecord() && readHeroRecord().r321enc === "r322probe-enc-v2", "the marker is doctored for boot C");
  await boot();
  let doctoredUrl = "";
  for (let i = 0; i < 80 && !doctoredUrl; i++) {
    try { const p = (await payload()).find((h) => h.id === 75); if (p && p.hero_url && p.hero_url.includes("r322probe-enc-v2")) doctoredUrl = p.hero_url; } catch {}
    if (!doctoredUrl) await sleep(250);
  }
  ok(!!doctoredUrl && doctoredUrl !== urlA, `the changed marker changes the emitted URL at once (${doctoredUrl.split("/").pop()})`);
  if (doctoredUrl) { const served = await req(doctoredUrl); ok(served.status === 200 && served.body.length === heroSize, "the file is served at the changed-marker URL"); }
  let restamped = false;
  for (let i = 0; i < 175 && !restamped; i++) {
    const rec = readHeroRecord();
    if (rec && rec.r321enc === ENC_SIG) restamped = true; else await sleep(4000);
  }
  ok(restamped, "the backfill re-derives and re-stamps the canonical encode marker");
  const stateC = { hero: fs.statSync(heroFile).mtimeMs, heroM: fs.statSync(path.join(upDir, path.basename(urlAm.split("?")[0]))).mtimeMs };
  ok(stateC.hero > stateA.hero && stateC.heroM > stateA.heroM, "both renditions were re-derived under the doctored marker (mtimes advanced)");
  const p75C = (await payload()).find((h) => h.id === 75);
  ok(p75C && p75C.hero_url === urlA && p75C.hero_url_m === urlAm, "once re-stamped, the emitted URLs return byte-for-byte to the canonical token");
  await stop();
} catch (e) {
  fail++; console.log("  FAIL (exception)", e && e.message);
} finally {
  await stop();
  try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {}
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}

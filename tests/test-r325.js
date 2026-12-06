/* Round 325 test — serve-time asset hygiene (Emil-approved
   fix for the outside reviewer's audit, 2026-12-05): the
   server transforms the three text assets at serve time —
   app.js through terser (parser-based), styles.css through
   the tokenizer-aware minifier, index.html comments-only —
   cached in memory by mtime+size, while the documented
   source on disk keeps every build note. The transform is
   FAIL-SAFE: sabotage it (HH_MINIFY_SABOTAGE325) or switch
   it off (HH_MINIFY_OFF) and the original bytes serve and
   the site still boots. Fixture PINNED to the 2026-12-02
   nightly (the test-r299 rule). Rig mirrors test-r324's env.
   Run from the hosting tree root: node test-r325.js

   NOTE: the cache-invalidation block appends one line to
   the RUN TREE's public/app.js and restores the exact
   original bytes in a finally — the deploy tree's source
   is never touched. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import zlib from "node:zlib";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const NIGHTLY_A = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-02");
const OWNER = "r325-owner-token";
let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function get(base, p, headers) {
  return new Promise((resolve, reject) => {
    const req = http.request(base + p, { method: "GET", headers: headers || {} }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on("error", reject); req.end();
  });
}
function boot(nightly, port, extraEnv) {
  const tmpBase = process.env.HH_TMPBASE || os.tmpdir();
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r325-"));
  fs.cpSync(nightly, tmpRoot, { recursive: true });
  const state = { tmpRoot, log: "", child: null, base: `http://127.0.0.1:${port}` };
  state.child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER, MODERATE_TOKEN: "r325-mod-token", SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: path.join(tmpRoot, "mail.jsonl"), HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1", HH_NO_STREAM: "1", OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "", ...(extraEnv || {}) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  state.child.stdout.on("data", (d) => { state.log += d; });
  state.child.stderr.on("data", (d) => { state.log += d; });
  return state;
}
async function waitUp(state) { for (let i = 0; i < 90; i++) { try { const h = await get(state.base, "/api/health"); if (h.status === 200) return true; } catch {} await sleep(500); } return false; }
async function stop(state) { if (state.child) { try { state.child.kill("SIGKILL"); } catch {} state.child = null; await sleep(400); } if (state.tmpRoot) { try { fs.rmSync(state.tmpRoot, { recursive: true, force: true }); } catch {} } }

const gz = (b) => zlib.gzipSync(b, { level: 9 }).length;
const MARKERS = ["Round 258", "Round 152", "Round 323", "Round 324", "Round 84"];

try {
  if (!fs.existsSync(path.join(NIGHTLY_A, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY_A);

  /* ---------- (0) statics: the source keeps its notes ---------- */
  console.log("— (0) statics —");
  const diskApp = fs.readFileSync(path.join(ROOT, "public", "app.js"));
  const diskCss = fs.readFileSync(path.join(ROOT, "public", "styles.css"));
  const diskIdx = fs.readFileSync(path.join(ROOT, "public", "index.html"));
  const serverSrc = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  ok(diskApp.toString("utf8").includes("Round 258") && diskApp.toString("utf8").includes("Round 152"), "disk app.js still carries its build notes (source untouched)");
  ok(diskIdx.toString("utf8").includes("styles.css?v=329") && diskIdx.toString("utf8").includes("app.js?v=329"), "pins are v325");
  ok(serverSrc.includes("r325ServedAsset325") && serverSrc.includes("HH_MINIFY_OFF") && serverSrc.includes("HH_MINIFY_SABOTAGE325"), "server.js carries the transform + both switches");
  ok(serverSrc.includes('import("terser")'), "terser loads by dynamic import (absent package = original bytes)");

  /* ---------- (1) boot A: the transform serves lean bytes ---------- */
  console.log("— (1) transformed serving —");
  const A = boot(NIGHTLY_A, 39851, {});
  ok(await waitUp(A), "boot A up");
  const sApp = await get(A.base, "/app.js?v=329");
  ok(sApp.status === 200, "GET /app.js?v=329 200");
  ok(!sApp.body.equals(diskApp), "served app.js differs from disk bytes (transform active)");
  const appRatio = sApp.body.length / diskApp.length;
  ok(appRatio <= 0.60 && appRatio >= 0.30, `served app.js is ${sApp.body.length} of ${diskApp.length} bytes (${(appRatio * 100).toFixed(1)}% — within the 30–60% band)`);
  const sAppTxt = sApp.body.toString("utf8");
  for (const m of MARKERS) ok(!sAppTxt.includes(m), `served app.js carries no "${m}" build note`);
  ok(sAppTxt.includes("homeLbVote324") && sAppTxt.includes("openHfStudio281"), "served app.js keeps the inline-handler globals by name");
  ok(gz(sApp.body) < gz(diskApp), `gzip: served ${gz(sApp.body)} < disk ${gz(diskApp)}`);
  ok((sApp.headers["cache-control"] || "") === "public, max-age=604800", "cache policy unchanged for the versioned script");
  const sCss = await get(A.base, "/styles.css?v=329");
  ok(sCss.status === 200 && !sCss.body.equals(diskCss) && sCss.body.length <= 0.70 * diskCss.length, `served styles.css is ${sCss.body.length} of ${diskCss.length} bytes`);
  const sCssTxt = sCss.body.toString("utf8");
  ok(!/Round \d/.test(sCssTxt) && sCssTxt.includes(".hero-snd323"), "served styles.css: no build notes, real rules intact");
  ok(sCssTxt.includes("calc(100% - 64px)"), "served styles.css keeps calc()'s required spaces");
  const sIdx = await get(A.base, "/");
  const diskIdxTxt = diskIdx.toString("utf8");
  ok(sIdx.status === 200 && sIdx.body.length < diskIdx.length && sIdx.body.length >= 0.40 * diskIdx.length, `served index.html is ${sIdx.body.length} of ${diskIdx.length} bytes`);
  const sIdxTxt = sIdx.body.toString("utf8");
  ok(sIdxTxt.includes('<script src="app.js?v=329"') && sIdxTxt.toLowerCase().startsWith("<!doctype html"), "served index.html keeps its doctype + script tag");
  ok(!sIdxTxt.includes("Round 84") && !sIdxTxt.includes("Round 189"), "served index.html carries no build-note comments");
  /* range rides the transformed buffer */
  const r1 = await get(A.base, "/app.js?v=329", { Range: "bytes=0-99" });
  ok(r1.status === 206 && r1.body.length === 100 && r1.body.equals(sApp.body.subarray(0, 100)), "range head of the transformed app.js");
  const r2 = await get(A.base, "/app.js?v=329", { Range: "bytes=-50" });
  ok(r2.status === 206 && r2.body.equals(sApp.body.subarray(sApp.body.length - 50)), "range suffix of the transformed app.js");

  /* ---------- (2) the page boots on transformed bytes ---------- */
  console.log("— (2) browser boot on transformed bytes —");
  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  const browser = await chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell") });
  async function bootPage(base) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e && e.message || e)));
    await page.goto(base + "/", { waitUntil: "commit" });
    await page.waitForFunction(() => document.body && document.body.classList.contains("booted322"), null, { timeout: 30000 });
    return { ctx, page, errors };
  }
  {
    const { ctx, page, errors } = await bootPage(A.base);
    ok(errors.length === 0, "no page errors on the transformed bundle" + (errors.length ? ": " + errors[0].slice(0, 120) : ""));
    const hero = await page.evaluate(() => { const v = document.querySelector("#hm309Hero .hd306-video"); return v ? { poster: v.getAttribute("poster") || "", hasSrc: !!v.getAttribute("src") } : null; });
    ok(!!hero && hero.hasSrc, "hero video renders on transformed bytes");
    ok(!!hero && /poster/.test(hero.poster), "hero video carries its poster (poster-first paint intact)");
    await page.evaluate(() => { const b = document.querySelector("#homeShop324 button"); if (b) b.click(); });
    await page.waitForTimeout(1200);
    const studioOpen = await page.evaluate(() => { const st = document.querySelector("#hfStudio"); return !!st && !!st.checkVisibility(); });
    ok(studioOpen, "the Hype Frame studio opens from the shop door on transformed bytes");
    await ctx.close();
  }

  /* ---------- (3) cache invalidation: a file edit re-transforms ---------- */
  console.log("— (3) cache invalidation —");
  const appPath = path.join(ROOT, "public", "app.js");
  try {
    fs.writeFileSync(appPath, Buffer.concat([diskApp, Buffer.from("\n;window.__r325touch=1;\n")]));
    const t1 = await get(A.base, "/app.js?v=329");
    ok(t1.body.toString("utf8").includes("__r325touch"), "edited app.js re-transforms (the touch marker serves)");
  } finally {
    fs.writeFileSync(appPath, diskApp);
  }
  const t2 = await get(A.base, "/app.js?v=329");
  ok(!t2.body.toString("utf8").includes("__r325touch") && t2.body.equals(sApp.body), "restored app.js re-transforms back to the cached shape");
  await stop(A);

  /* ---------- (4) boot B: sabotage — the fail-safe serves originals ---------- */
  console.log("— (4) fail-safe (sabotage) —");
  const B = boot(NIGHTLY_A, 39852, { HH_MINIFY_SABOTAGE325: "1" });
  ok(await waitUp(B), "boot B up");
  const bApp = await get(B.base, "/app.js?v=329");
  ok(bApp.body.equals(diskApp), "sabotaged transform → original app.js bytes serve");
  ok(/\[r325\] asset transform failed/.test(B.log), "the failure is logged, not silent");
  {
    const { ctx, errors } = await bootPage(B.base);
    ok(errors.length === 0, "the site still boots on original bytes (sabotage path)");
    await ctx.close();
  }
  await stop(B);

  /* ---------- (5) boot C: HH_MINIFY_OFF — originals by switch ---------- */
  console.log("— (5) HH_MINIFY_OFF —");
  const C = boot(NIGHTLY_A, 39853, { HH_MINIFY_OFF: "1" });
  ok(await waitUp(C), "boot C up");
  const cApp = await get(C.base, "/app.js?v=329");
  const cCss = await get(C.base, "/styles.css?v=329");
  ok(cApp.body.equals(diskApp) && cCss.body.equals(diskCss), "HH_MINIFY_OFF → original bytes for both assets");
  await stop(C);
  await browser.close();
} catch (e) {
  fail++; console.log("  FAIL (exception)", e && e.message);
}
console.log(`\ntest-r325: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

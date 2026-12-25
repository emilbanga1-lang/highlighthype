/* Round 421 tests — the shell stops arriving one release late.
   The Christmas-morning pattern, five rounds long: every one
   of Emil's phone tests ran the PREVIOUS release (the R417
   feed at the R418 hour, R418's poster at R419's, R419's
   frame-door tap at R420's — his 13:04 "still opened up"
   report was R419's door, not R420's toggle). The mechanism
   is the shell's Round 409 header: stale-while-revalidate=
   86400 — an honoring cache serves the previous shell
   instantly and refreshes behind it. R421: the shell (and
   only the shell) revalidates on every load; /how-it-works
   keeps the R409 posture; the worker version bumps so old
   caches drop; the menu tag reads Build 421.
   - (A) Statics: the new constant; the per-file header
     choice in the doc path; tag + worker version.
   - (B) Live headers: / revalidates (plain + gzip);
     /how-it-works unchanged; /sw.js still no-cache; the
     served shell carries Build 421.
   - (C) Browser smoke: the homepage loads and the deck's
     shown video plays — the shell serve did not regress.
   Fixture PIN: the 2026-12-24 nightly. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-24");
const PORT = 9422;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r421-owner-token";

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(method, p, headers = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request(BASE + p, { method, headers }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString("utf8") }));
    });
    r.on("error", reject);
    r.end();
  });
}
const get = (p, headers) => req("GET", p, headers);

async function main() {
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

  console.log("— (A) statics —");
  ok(serverJs.includes('const R421_SHELL_CACHE421 = "public, max-age=0, must-revalidate";'), "A: the shell's revalidate header stands");
  ok(serverJs.includes("const docCache421 = filePath === R409_SHELL_PATH409 ? R421_SHELL_CACHE421 : R409_DOC_CACHE409;"), "A: the doc path picks the header per file — shell vs the rest");
  ok(serverJs.includes('const R409_DOC_CACHE409 = "public, s-maxage=120, stale-while-revalidate=86400";'), "A: the Round 409 header itself is untouched for the other documents");
  ok(indexHtml.includes("Build 421") && swJs.includes('const HH_SW_VERSION = "r421-v421";'), "A: the build tag and worker version ride at 421");

  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r421-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r421@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    console.log("— (B) live headers —");
    const shell = await get("/");
    ok(shell.status === 200 && shell.headers["cache-control"] === "public, max-age=0, must-revalidate", "B: / revalidates on every load now");
    ok(shell.body.includes("Build 421"), "B: the served shell carries the Build 421 tag");
    const shellGz = await get("/", { "accept-encoding": "gzip" });
    ok(shellGz.headers["cache-control"] === "public, max-age=0, must-revalidate", "B: the gzipped shell carries the same header");
    const how = await get("/how-it-works");
    ok(how.status === 200 && (how.headers["cache-control"] || "").includes("stale-while-revalidate"), "B: /how-it-works keeps the Round 409 posture — untouched");
    const sw = await get("/sw.js");
    ok(sw.status === 200 && sw.headers["cache-control"] === "no-cache", "B: /sw.js still revalidates by name, as since Round 161");

    console.log("— (C) browser smoke —");
    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    let playing = false;
    for (let i = 0; i < 40 && !playing; i++) {
      playing = await page.evaluate(() => { const v = document.querySelector(".hm371-slide.on .hm371-video"); return !!v && !v.paused; });
      if (!playing) await sleep(500);
    }
    ok(playing, "C: the homepage loads and the deck's shown video plays");
    await ctx.close();
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGKILL");
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
  console.log(`\nR421: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

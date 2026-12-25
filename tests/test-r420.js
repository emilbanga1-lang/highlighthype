/* Round 420 tests — the frame tap plays in place; the build
   shows its number.
   Emil, Dec 25 12:35, on the R418/R419 carousel: "Video did
   not auto play. When I called play video opened up instead
   of staying in carousel and never played." The deck's tap
   geometry explains the first half: the whole media FRAME
   carried the play-page door (homeLbOpenPlay243); only the
   video element's own box toggled in place (R375), so a tap
   on the frame's bands left the carousel. R420: the whole
   frame toggles through the play button's handler; the
   play's page opens from the title under the video. And
   because his tests kept landing a minute after deploys on
   a cached earlier build (the hero419 counters were empty
   — his phone had not run R419 yet), the menu now carries
   a visible build tag so any screenshot names its version.
   - (A) Statics: pins; the frame's new tap; the title door;
     the build tag + its style; R419's attribute intact.
   - (B) Browser: the deck plays; a tap on the frame's top
     band pauses it IN PLACE (no feed); a second tap
     resumes; a tap on the title opens the play view; the
     menu shows the build tag.
   Fixture PIN: the 2026-12-24 nightly. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-24");
const PORT = 9421;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r420-owner-token";

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(method, p, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request(BASE + p, { method, headers }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c));
      res.on("end", () => { const t = Buffer.concat(chunks).toString("utf8"); let j = null; try { j = JSON.parse(t); } catch {} resolve({ status: res.statusCode, body: t, json: j }); });
    });
    r.on("error", reject);
    if (body) r.write(body);
    r.end();
  });
}
const get = (p, headers) => req("GET", p, null, headers);

async function main() {
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const stylesCss = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

  console.log("— (A) statics —");
  const frameLine = appJs.split("\n").find((l) => l.includes('class="hm371-media"')) || "";
  ok(frameLine.includes("hm374PlayBtn374(this)") && !frameLine.includes("homeLbOpenPlay243"), "A: the frame's tap toggles in place; the door is off the frame");
  ok(appJs.includes('class="hm374-title hm420-titledoor"') && appJs.includes("homeLbOpenPlay243(${h.id},'month')"), "A: the title under the video opens the play's page");
  ok(indexHtml.includes("Build 420") && stylesCss.includes(".nav-build420"), "A: the menu carries the build tag, styled");
  ok(appJs.includes('${i === 0 ? " autoplay" : ""}'), "A: R419's first-slide autoplay attribute stands");
  ok(indexHtml.includes('src="app.js?v=420"') && indexHtml.includes('href="styles.css?v=420"') && swJs.includes('const HH_SW_VERSION = "r420-v420";'), "A: pins ride at 420");

  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r420-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r420@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });

    console.log("— (B) browser —");
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    const state = () => page.evaluate(() => {
      const v = document.querySelector(".hm371-slide.on .hm371-video");
      const f = document.getElementById("feed189");
      const feedVisible = !!f && !f.hidden && getComputedStyle(f).display !== "none" && f.getBoundingClientRect().height > 0;
      const menu = document.getElementById("navMenu");
      const build = menu ? (menu.textContent || "").includes("Build 420") : false;
      return { paused: v ? v.paused : null, feedVisible, build };
    });
    let st = null, playing = false;
    for (let i = 0; i < 40; i++) { st = await state(); if (st.paused === false) { playing = true; break; } await sleep(500); }
    ok(playing, "B: the deck's shown video plays on arrival (ungated rig)");
    ok(st && st.feedVisible === false, "B: no play view is open on arrival");
    ok(st && st.build === true, "B: the menu carries the Build 420 tag");

    await page.click(".hm371-slide.on .hm371-media", { position: { x: 30, y: 8 } });
    await sleep(600);
    st = await state();
    ok(st.paused === true && st.feedVisible === false, "B: a tap on the frame's band pauses the video in place — no door");
    await page.click(".hm371-slide.on .hm371-media", { position: { x: 30, y: 8 } });
    await sleep(600);
    st = await state();
    ok(st.paused === false && st.feedVisible === false, "B: a second tap resumes it, still in the carousel");

    await page.click(".hm371-slide.on .hm420-titledoor");
    let opened = false;
    for (let i = 0; i < 16; i++) { st = await state(); if (st.feedVisible) { opened = true; break; } await sleep(400); }
    ok(opened, "B: a tap on the title opens the play's page");
    await ctx.close();
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGKILL");
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
  console.log(`\nR420: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

/* Round 423 tests — picking an existing athlete carries
   what the site already knows about them.
   Emil's build-5 retest (Dec 25): he selected Nicholas B in
   the upload form and posted play #98 — and (1) the push
   prompt never fired, because the post carried no typed
   email even though Nicholas's guardian email is on file;
   (2) the Boys/Girls toggle did not default to the picked
   athlete's division. R423:
   - /api/push/register accepts athleteTag: with no typed
     email, the device binds to the athlete registry's stored
     email hash for that tag — resolved server-side, the
     address never leaves the server. A typed email wins;
     an athlete with no email on file binds nothing.
   - /api/athletes/check and /api/athletes/lookup carry the
     athlete's division, and a picker pick defaults the
     form's Boys/Girls toggle to it.
   Fixture PIN: the 2026-12-24 nightly (HH-1333 Nicholas B.,
   boys, email on file; HH-1578 Hadley, girls; HH-1306
   Jayden, boys, NO email on file). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-24");
const PORT = 9424;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r423-owner-token";

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(method, p, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const r = http.request(BASE + p, { method, headers: data ? { "content-type": "application/json" } : {} }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c));
      res.on("end", () => { const t = Buffer.concat(chunks).toString("utf8"); let j = null; try { j = JSON.parse(t); } catch {} resolve({ status: res.statusCode, body: j, text: t }); });
    });
    r.on("error", reject);
    if (data) r.write(data);
    r.end();
  });
}

async function main() {
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

  console.log("— (A) statics —");
  ok(serverJs.includes("body.athleteTag") && serverJs.includes("SELECT email_hash FROM athletes WHERE tag=?"), "A: register resolves an athleteTag to the stored email hash server-side");
  ok(serverJs.includes("division: a.division || \"\""), "A: check + lookup carry the athlete's division");
  ok(appJs.includes("successTag423") && appJs.includes("athleteTag: successTag423"), "A: the success wrapper registers with the post's athlete tag");
  ok(appJs.includes("data-pick-div337") && appJs.includes("setDivPick(div423)"), "A: a picker pick defaults the division toggle");
  ok(indexHtml.includes('src="app.js?v=423"') && indexHtml.includes("Build 423") && swJs.includes('const HH_SW_VERSION = "r423-v423";'), "A: pins + build tag ride at 423");

  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r423-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r423@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await req("GET", "/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    console.log("— (B) the check carries the division —");
    const chk = await req("GET", "/api/athletes/check?name=" + encodeURIComponent("Nicholas B"));
    const nick = (chk.body.matches || []).find((m) => m.tag === "HH-6971");
    ok(!!nick && nick.division === "boys", "B: Nicholas's match carries division boys");

    console.log("— (C) register by tag —");
    const T1 = "a".repeat(64), T2 = "b".repeat(64), T3 = "c".repeat(64), T4 = "d".repeat(64);
    const r1 = await req("POST", "/api/push/register", { token: T1, athleteTag: "HH-1333", platform: "ios" });
    ok(r1.status === 200 && r1.body.ok === true, "C: register with Nicholas's tag accepted");
    const r2 = await req("POST", "/api/push/register", { token: T2, athleteTag: "HH-1306", platform: "ios" });
    ok(r2.status === 200 && r2.body.ok === true, "C: register with a no-email athlete's tag accepted");
    await req("POST", "/api/push/register", { token: T3, email: "parent@example.com", platform: "ios" });
    await req("POST", "/api/push/register", { token: T3, athleteTag: "HH-1306", platform: "ios" });
    await req("POST", "/api/push/register", { token: T4, email: "parent@example.com", platform: "ios" });

    console.log("— (D) the picker defaults the division —");
    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => { if (typeof openUploadOverlay === "function") openUploadOverlay(); });
    // Step 1 first (the name field lives in step 2): pick a
    // photo, Continue, then the name lookup can run.
    const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
    await page.setInputFiles("#fileInput", { name: "rig.png", mimeType: "image/png", buffer: PNG });
    await page.waitForSelector("#createContinue329:not([hidden])", { timeout: 8000 });
    await page.click("#createContinue329");
    await page.fill('input[name="playerName"]', "Hadley");
    await page.waitForSelector('#pickerMatches337 [data-pick-key337]', { timeout: 10000 });
    const before = await page.evaluate(() => document.getElementById("uploadForm").elements.division.value);
    await page.click('#pickerMatches337 [data-pick-key337]');
    const after = await page.evaluate(() => document.getElementById("uploadForm").elements.division.value);
    const pressed = await page.evaluate(() => { const b = document.querySelector('[data-div-pick="girls"]'); return b ? b.getAttribute("aria-pressed") : ""; });
    ok(before === "boys" && after === "girls", `D: picking Hadley flipped the division boys -> girls (got ${before} -> ${after})`);
    ok(pressed === "true", "D: the Girls toggle shows pressed after the pick");
    await browser.close(); browser = null;

    srv.kill("SIGKILL");
    await sleep(400);
    console.log("— (E) what the register calls stored —");
    const dbPath = path.join(tmpRoot, "highlighthype.db");
    const out = execFileSync("python3", ["-c", `
import sqlite3, json
con = sqlite3.connect("${dbPath}")
ath = dict(con.execute("SELECT tag, email_hash FROM athletes WHERE tag IN ('HH-1333','HH-1306')").fetchall())
dev = dict(con.execute("SELECT token, email_hash FROM push_devices414").fetchall())
print(json.dumps({"ath": ath, "dev": dev}))
`], { encoding: "utf8" });
    const { ath, dev } = JSON.parse(out.trim());
    ok(!!ath["HH-1333"] && dev[T1] === ath["HH-1333"], "E: the tag-registered device carries Nicholas's on-file email hash");
    ok(dev[T2] === "", "E: the no-email athlete's device stored no hash");
    ok(!!dev[T3] && dev[T3] === dev[T4], "E: a later tag-only register never clears a typed email's hash");
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGKILL");
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
  console.log(`\nR423: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

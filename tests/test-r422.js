/* Round 422 tests — a lost upload answer recovers; a real
   refusal does not retry.
   Emil's build-5 test (Dec 25): the large clip uploaded fully
   ("Uploading... 99%"), the server stored it as play #97 and
   converted it — and the connection dropped before the answer
   (sent only after Round 124's pipeline) reached the phone:
   "Upload failed: The network connection was lost." over a
   play that was already in the queue. Play #94 landed the
   same way on Dec 24. R422: the submit retries a TRANSPORT
   failure (a throw — no response received) exactly once; the
   server's standing dedupe (Rounds 145/182) answers the retry
   from the original play, so the recovery can only ever
   surface the original success. A resolved response is a
   real answer and is never retried.
   - (A) Statics: the retry wrapper; pins; the build tag.
   - (B) The lost answer: the first POST is performed for
     real (the server stores the play) but aborted on its
     way back; the form must recover onto the success
     screen, in its deduped form ("already in"), after
     exactly 2 POSTs.
   - (C) The real refusal: the first POST is answered 400;
     the error shows, exactly 1 POST was made, no success.
   Fixture PIN: the 2026-12-24 nightly. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-24");
const PORT = 9423;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r422-owner-token";

const PNG_CLEAR = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const PNG_RED = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==", "base64");

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(method, p, headers = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request(BASE + p, { method, headers }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString("utf8") }));
    });
    r.on("error", reject);
    r.end();
  });
}
const get = (p, headers) => req("GET", p, headers);

async function main() {
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

  console.log("— (A) statics —");
  ok(appJs.includes("const sendOnce422 = () =>") && appJs.includes("catch (transportErr422) { r = await sendOnce422(); }"), "A: the submit retries a transport failure exactly once");
  ok(indexHtml.includes('src="app.js?v=422"') && indexHtml.includes("Build 422") && swJs.includes('const HH_SW_VERSION = "r422-v422";'), "A: pins + build tag ride at 422");

  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r422-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r422@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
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

    async function driveForm(page, png, name, budget = 20) {
      await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
      await page.evaluate(() => { if (typeof openUploadOverlay === "function") openUploadOverlay(); });
      await page.waitForSelector("#fileInput", { state: "attached" });
      await page.setInputFiles("#fileInput", { name: "rig.png", mimeType: "image/png", buffer: png });
      await page.waitForSelector("#createContinue329:not([hidden])", { timeout: 8000 });
      await page.click("#createContinue329");
      await page.fill('input[name="playerName"]', name);
      await page.fill('input[name="notifyEmail"]', "parent@example.com");
      const title = page.locator('input[name="title"]');
      if (await title.count()) { try { await title.fill("Rig retry moment"); } catch {} }
      await page.check('input[name="guardianConsent"]');
      await page.click('#uploadForm button[type="submit"]');
      // The athlete prompt may interrupt a fresh name — confirm it.
      for (let i = 0; i < budget; i++) {
        const done = await page.evaluate(() => { const s = document.getElementById("uploadSuccess"); return !!s && !s.hidden; });
        if (done) return "success";
        const clicked = await page.evaluate(() => {
          const p = document.getElementById("athletePrompt");
          if (!p || p.hidden) return false;
          const b = [...p.querySelectorAll("button")].find((x) => /new|create|post|yes|continue/i.test(x.textContent || ""));
          if (b) { b.click(); return true; }
          return false;
        });
        const err = await page.evaluate(() => { const m = document.getElementById("uploadMsg"); return m ? (m.textContent || "").trim() : ""; });
        if (err.startsWith("Error:")) return "error:" + err;
        await sleep(500);
      }
      return "timeout";
    }

    console.log("— (B) the lost answer recovers —");
    const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageB = await ctxB.newPage();
    let postsB = 0;
    await pageB.route("**/api/highlights", async (route) => {
      const rq = route.request();
      if (rq.method() !== "POST" || new URL(rq.url()).pathname !== "/api/highlights") return route.continue();
      postsB++;
      if (postsB === 1) { await route.fetch(); await route.abort("failed"); return; }
      return route.continue();
    });
    const outB = await driveForm(pageB, PNG_CLEAR, "Rigtest", 70);
    ok(outB === "success", `B: the form recovered onto the success screen (got: ${outB})`);
    const checkB = await pageB.evaluate(() => { const c = document.getElementById("uploadSuccessCheck"); return c ? c.textContent || "" : ""; });
    ok(/already in/i.test(checkB), "B: the success is the deduped original — the retry stored nothing twice");
    ok(postsB === 2, `B: exactly two POSTs — the lost one and the recovery (got ${postsB})`);
    await ctxB.close();

    console.log("— (C) a real refusal is never retried —");
    const ctxC = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageC = await ctxC.newPage();
    let postsC = 0;
    await pageC.route("**/api/highlights", async (route) => {
      const rq = route.request();
      if (rq.method() !== "POST" || new URL(rq.url()).pathname !== "/api/highlights") return route.continue();
      postsC++;
      return route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ ok: false, message: "Control refusal" }) });
    });
    const outC = await driveForm(pageC, PNG_RED, "Rigtestwo");
    ok(outC === "error:Error: Control refusal", `C: the server's refusal is what the form shows (got: ${outC})`);
    ok(postsC === 1, `C: exactly one POST — a resolved answer is final (got ${postsC})`);
    await ctxC.close();
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGKILL");
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
  console.log(`\nR422: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

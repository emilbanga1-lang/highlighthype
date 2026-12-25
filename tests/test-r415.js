/* Round 415 test — the three Dec 24 phone-check fixes.
   (1) The step-1 Continue gate honors a native share pick
   (Emil: Continue lit but dead over a large shared clip) —
   proven here with a REAL click on the button, the path the
   R412 suite never exercised.
   (2) The share pickup presents ONCE per share: an unposted
   pick no longer re-opens the upload form on every app
   launch; the same share on a later load arms quietly.
   (3) The push flow reports its vital signs: the client posts
   whitelisted diagnostics to /api/push/diag at each stage
   (the server logs them), a native call that never returns
   is named by a timeout, and a successful registration now
   leaves a server log line.
   Blocks:
   - (A) Statics: markers + pins.
   - (B) Server: diag accepts + logs the whitelisted line;
     register still validates and now logs its line.
   - (C) Browser: native pick + real Continue click advances
     to step 2; no pick, the gate still refuses.
   - (D) Browser: first load presents the pickup; a reload
     with the same share arms it silently.
   - (E) Browser: push diagnostics — the working bridge walks
     every stage; a hanging checkPermissions is named by the
     timeout diag.
   Fixture PIN: the 2026-12-18 nightly (asserts no fixture
   state). Run from the tree root: node tests/test-r415.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-18");
const PORT = 9416;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r415-owner-token";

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
const postJson = (p, obj, headers = {}) => req("POST", p, JSON.stringify(obj), { "content-type": "application/json", ...headers });

const TOKEN_E = "ee".repeat(64);

async function main() {
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics —");
  ok(appJs.includes("hasNative415") && appJs.includes("__hhShareNative412"), "A: the Continue gate honors the native pick");
  ok(appJs.includes("hh_share_presented415"), "A: the present-once marker stands");
  ok(appJs.includes("/api/push/diag") && appJs.includes("withTimeout415"), "A: the client diag + call timeouts stand");
  ok(serverJs.includes('p === "/api/push/diag"') && serverJs.includes("[push-diag]"), "A: the diag endpoint + log line stand");
  ok(serverJs.includes("[push] device registered"), "A: the register log line stands");
  ok(indexHtml.includes('src="app.js?v=415"') && swJs.includes('const HH_SW_VERSION = "r415-v415";'), "A: pins ride at 415");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r415-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r415@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    /* ---------- (B) server: diag + register logging ---------- */
    console.log("— (B) server diag + register —");
    const dg = await postJson("/api/push/diag", { stage: "perm", pn: true, perm: "granted", platform: "ios", hasEmail: true, evil: "DROP TABLE" });
    ok(dg.status === 200 && dg.json && dg.json.ok === true, "B: the diag endpoint answers ok");
    await sleep(300);
    ok(srvLog.includes("[push-diag] stage=perm pn=1 perm=granted") && srvLog.includes("email=on-file") && !srvLog.includes("DROP TABLE"), "B: the diag line is logged whitelisted (extra fields dropped)");
    const reg = await postJson("/api/push/register", { token: TOKEN_E, email: "guardian415@example.com", platform: "ios" });
    ok(reg.status === 200 && reg.json && reg.json.ok === true, "B: register still accepts a well-formed token");
    await sleep(300);
    ok(srvLog.includes("[push] device registered · email on file"), "B: the registration leaves its log line");

    /* ---------- browser boot ---------- */
    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });

    const shareStub = (pending) => (p) => {
      window.__pending415 = p;
      window.Capacitor = { Plugins: {
        ShareInbox: {
          getPendingShare: async () => window.__pending415,
          clearPendingShare: async () => { window.__pending415 = { hasPending: false }; },
          uploadPendingShare: async () => ({ status: 201, body: JSON.stringify({ id: 999 }) }),
          addListener: async () => ({ remove: async () => {} }),
        },
        App: { addListener: async () => ({ remove: async () => {} }) },
      } };
    };
    const LARGE = { hasPending: true, id: "share-415-a", fileName: "clip415.mov", kind: "video", uti: "com.apple.quicktime-movie", sizeBytes: 40000000 };

    /* ---------- (C) Continue gate ---------- */
    console.log("— (C) Continue gate (real click) —");
    const ctxC = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageC = await ctxC.newPage();
    await pageC.addInitScript(shareStub(), LARGE);
    await pageC.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await pageC.waitForFunction(() => window.__hhShareNative412 && window.__hhShareNative412.pick(), null, { timeout: 8000 }).catch(() => {});
    ok(await pageC.evaluate(() => !!(window.__hhShareNative412 && window.__hhShareNative412.pick())), "C: the large shared clip stands as the pick");
    ok(await pageC.evaluate(() => { const c = document.querySelector("#createContinue329"); return !!c && !c.hidden; }), "C: Continue stands visible over the shared pick");
    await pageC.click("#createContinue329");
    await sleep(400);
    ok(await pageC.evaluate(() => document.querySelector("#uploadForm").classList.contains("step2-329")), "C: a REAL Continue click advances to step 2 over the shared pick");
    await ctxC.close();

    const ctxC2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageC2 = await ctxC2.newPage();
    await pageC2.addInitScript(shareStub(), { hasPending: false });
    await pageC2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await sleep(1200);
    ok(await pageC2.evaluate(() => { const c = document.querySelector("#createContinue329"); return !!c && c.hidden === true; }), "C: with no pick, Continue stays hidden");
    await pageC2.evaluate(() => { const c = document.querySelector("#createContinue329"); if (c) c.click(); });
    await sleep(300);
    ok(await pageC2.evaluate(() => !document.querySelector("#uploadForm").classList.contains("step2-329")), "C: with no pick, even a forced click cannot advance");
    await ctxC2.close();

    /* ---------- (D) present-once ---------- */
    console.log("— (D) present-once —");
    const ctxD = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageD = await ctxD.newPage();
    await pageD.addInitScript(shareStub(), LARGE);
    await pageD.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await pageD.waitForFunction(() => document.body.classList.contains("upload-open"), null, { timeout: 8000 }).catch(() => {});
    ok(await pageD.evaluate(() => document.body.classList.contains("upload-open")), "D: a fresh share opens the upload form");
    await pageD.evaluate(() => { if (typeof window.closeUploadOverlay === "function") window.closeUploadOverlay(); document.body.classList.remove("upload-open"); });
    await pageD.reload({ waitUntil: "domcontentloaded" });
    await sleep(2500);
    ok(await pageD.evaluate(() => !document.body.classList.contains("upload-open")), "D: the same share on a later load does NOT re-open the form");
    ok(await pageD.evaluate(() => !!(window.__hhShareNative412 && window.__hhShareNative412.pick())), "D: the pick still stands armed, waiting in the form");
    await ctxD.close();

    /* ---------- (E) push diagnostics ---------- */
    console.log("— (E) push diagnostics —");
    const diagSeen = [];
    const ctxE = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageE = await ctxE.newPage();
    pageE.on("request", (r) => { if (r.url().includes("/api/push/diag")) { try { diagSeen.push(JSON.parse(r.postData() || "{}")); } catch {} } });
    await pageE.addInitScript((tokenE) => {
      try { localStorage.setItem("hh_push_email414", "guardian415@example.com"); } catch {}
      window.__pushHandlers415 = {};
      window.Capacitor = { Plugins: {
        PushNotifications: {
          checkPermissions: async () => ({ receive: "prompt" }),
          requestPermissions: async () => ({ receive: "granted" }),
          register: async () => { const h = window.__pushHandlers415.registration; if (h) h({ value: tokenE }); },
          addListener: async (ev, fn) => { window.__pushHandlers415[ev] = fn; return { remove: async () => {} }; },
        },
        ShareInbox: { getPendingShare: async () => ({ hasPending: false }), clearPendingShare: async () => {}, addListener: async () => ({ remove: async () => {} }) },
        App: { addListener: async () => ({ remove: async () => {} }) },
      } };
    }, TOKEN_E);
    await pageE.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await sleep(3000);
    const stages = diagSeen.map((d) => d.stage);
    ok(stages.includes("init") && stages.includes("check") && stages.includes("perm"), `E: the flow reports init/check/perm (saw ${stages.join(",")})`);
    ok(stages.includes("request") && stages.includes("register-call") && stages.includes("token") && stages.includes("posted"), `E: the flow walks request → register → token → posted (saw ${stages.join(",")})`);
    ok(diagSeen.every((d) => d.pn === true && !("email" in d) && !("token" in d)), "E: diag payloads carry state only — never an email or token");
    await ctxE.close();

    const diagHang = [];
    const ctxE2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageE2 = await ctxE2.newPage();
    pageE2.on("request", (r) => { if (r.url().includes("/api/push/diag")) { try { diagHang.push(JSON.parse(r.postData() || "{}")); } catch {} } });
    await pageE2.addInitScript(() => {
      try { localStorage.setItem("hh_push_email414", "guardian415@example.com"); } catch {}
      window.Capacitor = { Plugins: {
        PushNotifications: {
          checkPermissions: () => new Promise(() => {}), /* never returns */
          requestPermissions: async () => ({ receive: "granted" }),
          register: async () => {},
          addListener: async () => ({ remove: async () => {} }),
        },
        ShareInbox: { getPendingShare: async () => ({ hasPending: false }), clearPendingShare: async () => {}, addListener: async () => ({ remove: async () => {} }) },
        App: { addListener: async () => ({ remove: async () => {} }) },
      } };
    });
    await pageE2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await sleep(8500);
    ok(diagHang.some((d) => d.stage === "timeout" && d.at === "checkPermissions"), `E: a hanging native call is named by the timeout diag (saw ${diagHang.map((d) => d.stage + (d.at ? ":" + d.at : "")).join(",")})`);
    await ctxE2.close();
  } finally {
    if (browser) { try { await browser.close(); } catch {} }
    srv.kill("SIGTERM");
    await sleep(300);
    try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {}
  }
  console.log(`\nR415: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error("R415 suite error:", e); process.exit(2); });

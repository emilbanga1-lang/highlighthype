/* Round 412 test — the iOS app share pickup (web half).
   The native Share Extension drops a shared clip into the app's
   app-group inbox; this round's app.js block is the web half of
   the handoff:
   - Small shared files (plugin returns dataBase64) become a real
     File in #fileInput and the standing upload flow takes over.
   - Large shared files stand as the pick natively: the R412
     receipt branch in syncCreateFile337 renders the pick, and
     the submit handler's R412 branch hands the serialized form
     fields to ShareInbox.uploadPendingShare, which streams the
     file to POST /api/highlights and answers fetch-shaped.
   - In a plain browser (no Capacitor bridge) the block is inert.
   Blocks:
   - (A) Statics: the R412 module + both branches + the pins.
   - (B) Server contract: a multipart POST in the plugin's exact
     shape (text fields + one name="file" part) lands as a
     normal upload; the same bytes again dedupe; no consent 400s.
   - (C) Browser, stubbed bridge (the documented contract):
     C1 the large-file path end to end through the real submit
     handler to the success panel; C2 the small-file handoff
     into #fileInput; C3 no bridge — nothing changes.
   Fixture PIN: the 2026-12-18 nightly (the oldest night still
   in rotation; the R342–R349 pin, 2026-12-04, has rotated out).
   This suite asserts no fixture state — only its own posts
   (unique athlete, fresh bytes) and the form's behavior — so
   the night's contents can't drift it.
   R413 amendment (2026-12-24): the pickup's landing opens the
   upload overlay (openUploadOverlay) — R412 scrolled to a form
   that sits display:none inside the closed overlay, so the
   phone test landed nowhere. C1/C2 assert the overlay stands
   open after the attach; the pins ride at 413.
   Run from the tree root: node tests/test-r412.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-18");
const PORT = 9412;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r412-owner-token";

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

/* A synthetic "mp4": an ftyp head + padding. The upload gate
   reads the declared type/ext; the derivative pipeline is off
   (HH_NO_*), so the bytes only need to hash and store. */
const CLIP = Buffer.concat([
  Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.from([0, 0, 0, 0]),
  Buffer.from("isomiso2"), Buffer.alloc(4096, 7),
]);
function multipart(fields, fname, ctype, bytes) {
  const boundary = "----r412boundary";
  const parts = [];
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  if (fname) {
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${fname}"\r\nContent-Type: ${ctype}\r\n\r\n`));
    parts.push(bytes, Buffer.from(`\r\n--${boundary}--\r\n`));
  } else parts.push(Buffer.from(`--${boundary}--\r\n`));
  return { headers: { "content-type": `multipart/form-data; boundary=${boundary}` }, body: Buffer.concat(parts) };
}

async function main() {
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics —");
  ok(appJs.includes("Round 412 (2026-12-24): iOS app share pickup"), "A: the R412 module stands at the end of app.js");
  ok(appJs.includes("window.__hhShareNative412 = {"), "A: the module publishes __hhShareNative412 (armed/pick/upload)");
  ok(appJs.includes('ev.url.indexOf("highlighthype://share") === 0'), "A: appUrlOpen routes highlighthype://share to the pickup check");
  ok(appJs.includes("ShareInbox412.uploadPendingShare({ url: `${location.origin}/api/highlights`, fields })"), "A: the native upload posts the serialized fields to /api/highlights");
  ok(appJs.includes("shareUploadProgress"), "A: upload progress events are wired to the form's message line");
  ok(appJs.includes("shareNative412.armed()") && appJs.includes("await shareNative412.upload(fdSend125)"), "A: the submit handler's R412 branch stands at the fetch");
  ok(appJs.includes("window.__hhShareNative412.armed())) { msg.textContent = \"Add your clip first"), "A: the add-your-clip guard accepts the armed native pick");
  ok(appJs.includes("nativePick412") && appJs.includes("shared from your photos"), "A: the syncCreateFile337 receipt branch renders the shared pick");
  ok(appJs.includes('if (!ShareInbox412 || typeof ShareInbox412.getPendingShare !== "function") return;'), "A: no bridge, no behavior — the block returns before touching anything");
  ok(appJs.includes('if (typeof openUploadOverlay === "function") { openUploadOverlay(); return; }'), "A (R413): the landing opens the upload overlay — the form's only visible door");
  ok(indexHtml.includes('src="app.js?v=413"'), "A: index.html pins app.js?v=413");
  ok(swJs.includes('const HH_SW_VERSION = "r413-v413";'), "A: HH_SW_VERSION bumped with the pin (r413-v413)");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r412-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r412@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    /* ---------- (B) server contract ---------- */
    console.log("— (B) server contract (the plugin's multipart shape) —");
    const fields = { title: "R412 native upload contract", playerName: "Zxqw412 Tester", sport: "baseball", division: "boys", category: "plays", contestOptin: "0", guardianConsent: "on", notifyEmail: "", team: "", jersey: "" };
    const up1 = multipart(fields, "IMG_4120.mov", "video/quicktime", CLIP);
    const r1 = await req("POST", "/api/highlights", up1.body, up1.headers);
    ok(r1.status === 201 && r1.json && r1.json.ok === true && !!r1.json.id, `B: fields + a name="file" part land as a normal upload (saw ${r1.status} ${JSON.stringify(r1.json).slice(0, 120)})`);
    const up2 = multipart(fields, "IMG_4120.mov", "video/quicktime", CLIP);
    const r2 = await req("POST", "/api/highlights", up2.body, up2.headers);
    ok(r2.status === 200 && r2.json && r2.json.deduped === true, "B: the same bytes again answer deduped — a retried native upload can't double-post");
    const noConsent = { ...fields }; delete noConsent.guardianConsent;
    const up3 = multipart(noConsent, "IMG_4121.mov", "video/quicktime", Buffer.concat([CLIP, Buffer.from("x")]));
    const r3 = await req("POST", "/api/highlights", up3.body, up3.headers);
    ok(r3.status === 400, "B: no guardian consent still 400s — the native path inherits the standing guards");

    /* ---------- (C) browser, stubbed bridge ---------- */
    console.log("— (C) browser (stubbed Capacitor bridge) —");
    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });

    const stub412 = (pending) => `
      window.__calls412 = { uploads: [], clears: 0, urlOpens: [] };
      window.Capacitor = { Plugins: {
        ShareInbox: {
          getPendingShare: async () => (${JSON.stringify(pending)}),
          clearPendingShare: async () => { window.__calls412.clears++; },
          uploadPendingShare: async (args) => { window.__calls412.uploads.push(args); return { status: 200, body: JSON.stringify({ ok: true, id: 999001, status: "pending", athlete_tag: "ZXQW-412" }) }; },
          addListener: async () => ({ remove: async () => {} }),
        },
        App: { addListener: async (ev, fn) => { if (ev === "appUrlOpen") window.__calls412.urlOpens.push(fn); return { remove: async () => {} }; } },
      } };
    `;

    /* C1 — the large-file path, end to end */
    const ctx1 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page1 = await ctx1.newPage();
    await page1.addInitScript(stub412({ hasPending: true, id: "share-412", fileName: "3F2A.mov", kind: "video", uti: "com.apple.quicktime-movie", createdAt: "2026-12-24T22:00:00Z", filePath: "/group/ShareInbox/3F2A.mov", sizeBytes: 84000000 }));
    await page1.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page1.waitForFunction(() => { const b = document.querySelector("#pickedFile337"); return b && !b.hidden; }, null, { timeout: 15000 });
    const receipt = await page1.evaluate(() => document.querySelector("#pickedName337").textContent);
    ok(receipt.includes("shared from your photos"), `C1: the shared pick renders its receipt ("${receipt.trim()}")`);
    const landed = await page1.evaluate(() => document.body.classList.contains("upload-open"));
    ok(landed, "C1 (R413): the pickup lands ON the upload form — the overlay stands open");
    const contShown = await page1.evaluate(() => !document.querySelector("#createContinue329").hidden);
    ok(contShown, "C1: Continue stands for the shared pick");
    await page1.evaluate(() => {
      const form = document.querySelector("#uploadForm");
      form.elements.playerName.value = "Zxqw412";
      if (form.elements.lastInitial) form.elements.lastInitial.value = "T";
      form.elements.sport.value = "baseball";
      form.elements.guardianConsent.checked = true;
      form.requestSubmit();
    });
    await page1.waitForFunction(() => { const p = document.querySelector("#uploadSuccess"); return p && !p.hidden; }, null, { timeout: 20000 });
    const calls = await page1.evaluate(() => window.__calls412);
    ok(calls.uploads.length === 1, "C1: the submit went to the native upload exactly once — no fetch fallback, no double post");
    const sent = calls.uploads[0] || { fields: {} };
    ok(sent.url === `${BASE}/api/highlights`, "C1: the plugin is aimed at this origin's /api/highlights");
    ok(sent.fields.playerName === "Zxqw412 T" && sent.fields.guardianConsent === "on" && !!sent.fields.title && (sent.fields.contestOptin === "0" || sent.fields.contestOptin === "1") && !("file" in sent.fields),
      `C1: the serialized fields are the form's own (playerName "${sent.fields.playerName}", consent "${sent.fields.guardianConsent}", contestOptin "${sent.fields.contestOptin}", no file part)`);
    const tag = await page1.evaluate(() => document.querySelector("#uploadSuccessTag").textContent);
    ok(tag === "ZXQW-412", "C1: the success panel shows the native answer's athlete tag — the fetch-shaped contract held");
    ok(calls.clears >= 1, "C1: the inbox was cleared after the successful upload");
    await ctx1.close();

    /* C2 — the small-file handoff */
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page2 = await ctx2.newPage();
    await page2.addInitScript(stub412({ hasPending: true, id: "share-413", fileName: "IMG_4130.mov", kind: "video", uti: "com.apple.quicktime-movie", createdAt: "2026-12-24T22:05:00Z", filePath: "/group/ShareInbox/IMG_4130.mov", sizeBytes: CLIP.length, dataBase64: CLIP.toString("base64") }));
    await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page2.waitForFunction(() => { const fi = document.querySelector("#fileInput"); return fi && fi.files && fi.files.length === 1; }, null, { timeout: 15000 });
    const handed = await page2.evaluate(() => { const f = document.querySelector("#fileInput").files[0]; return { name: f.name, type: f.type, size: f.size, clears: window.__calls412.clears, landed: document.body.classList.contains("upload-open") }; });
    ok(handed.name === "IMG_4130.mov" && handed.type === "video/quicktime" && handed.size === CLIP.length, `C2: the small shared file lands in #fileInput as a real File (${handed.name}, ${handed.type}, ${handed.size}b) — the standing flow owns it from there`);
    ok(handed.landed, "C2 (R413): the small-file handoff also lands on the open form");
    ok(handed.clears >= 1, "C2: the inbox was cleared after the handoff");
    await ctx2.close();

    /* C3 — no bridge: nothing changes */
    const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page3 = await ctx3.newPage();
    await page3.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await sleep(1200);
    const inert = await page3.evaluate(() => ({ hook: typeof window.__hhShareNative412, receiptHidden: document.querySelector("#pickedFile337").hidden }));
    ok(inert.hook === "undefined" && inert.receiptHidden, "C3: in a plain browser the R412 block is inert — no hook, no receipt");
    await ctx3.close();
  } finally {
    if (browser) { try { await browser.close(); } catch {} }
    srv.kill("SIGTERM");
    await sleep(300);
    try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {}
  }
  console.log(`\nR412: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error("R412 suite error:", e); process.exit(2); });

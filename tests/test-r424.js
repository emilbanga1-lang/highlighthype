/* Round 424 tests — push registration diagnostics +
   launch retry.
   Emil's build-6 phone test (Dec 26): the permission prompt
   fired and he GRANTED it (init → upload-success → check →
   perm=prompt → request → perm-after=granted → register-call)
   but no APNs token ever arrived, and the log trail ALSO
   showed timeout lines after calls that had settled — the
   R415 watchdog never cleared its timer, so it cried timeout
   6s after EVERY call. R424:
   - withTimeout415 clears its watchdog timer on settle; a
     timeout diag now means a genuine hang.
   - register-resolved posts once register() returns, and
     registrationError posts reg-error with the error detail.
   - A token that arrives with NO identity (no stored email,
     no post tag) is HELD (token-held), not posted; the
     upload-success wrapper posts it once a post supplies
     the identity.
   - Launch with no stored email runs a QUIET permission
     check: already-granted earns a registration retry;
     still-prompt earns nothing (never a cold ask).
   Blocks:
   - (A) Statics: markers + pins (424; styles pin stays 420).
   - (B) Browser: fast-resolving calls produce NO timeout
     diag past the 6s horizon, and register-resolved fires.
   - (C) Browser: registrationError posts reg-error with the
     error text in `at`.
   - (D) Browser: granted-at-launch with no identity — the
     token is held (no /api/push/register call); an upload
     success with a tag then posts it with that athleteTag.
   - (E) Browser: prompt-at-launch with no stored email —
     no register, no permission request (no cold ask).
   Fixture PIN: the 2026-12-24 nightly (HH-1333 Nicholas B.,
   boys, email on file). Run from the tree root:
   node tests/test-r424.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-24");
const PORT = 9425;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r424-owner-token";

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

const TOKEN_B = "f".repeat(64);
const TOKEN_D = "9".repeat(64);

/* The Capacitor bridge stub, parameterized per block. The
   push plugin counts its calls on window.__calls424 and
   delivers the token / error through the registered
   listeners when register() runs, like the native side. */
function pushStub(opts) {
  return (o) => {
    if (o.email) { try { localStorage.setItem("hh_push_email414", o.email); } catch {} }
    window.__calls424 = { check: 0, request: 0, register: 0 };
    window.__pushHandlers424 = {};
    const later = (fn) => (o.delayMs ? setTimeout(fn, o.delayMs) : fn());
    window.Capacitor = { Plugins: {
      PushNotifications: {
        checkPermissions: () => { window.__calls424.check++; return new Promise((res) => later(() => res({ receive: o.perm }))); },
        requestPermissions: () => { window.__calls424.request++; return new Promise((res) => later(() => res({ receive: "granted" }))); },
        register: () => { window.__calls424.register++; return new Promise((res) => later(() => {
          if (o.regError) { const h = window.__pushHandlers424.registrationError; if (h) h({ error: o.regError }); }
          else { const h = window.__pushHandlers424.registration; if (h) h({ value: o.token }); }
          res();
        })); },
        addListener: async (ev, fn) => { window.__pushHandlers424[ev] = fn; return { remove: async () => {} }; },
      },
      ShareInbox: { getPendingShare: async () => ({ hasPending: false }), clearPendingShare: async () => {}, addListener: async () => ({ remove: async () => {} }) },
      App: { addListener: async () => ({ remove: async () => {} }) },
    } };
  };
}

async function main() {
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

  console.log("— (A) statics —");
  ok(appJs.includes("clearTimeout(timer424)"), "A: the watchdog timer is cleared when the wrapped call settles");
  ok(appJs.includes('diag415("register-resolved")'), "A: register-resolved posts after register() returns");
  ok(appJs.includes("err.error || err.message") && appJs.includes('diag415("reg-error", { at:'), "A: reg-error carries the error detail");
  ok(appJs.includes('diag415("token-held")') && appJs.includes("if (!knownEmail414() && !successTag423)"), "A: a token with no identity is held, not posted");
  ok(appJs.includes("registerPush414(); if (pushToken414) postRegister414();"), "A: the success wrapper posts a held token once the post names the guardian");
  ok(appJs.includes("const perm424 = await Push414.checkPermissions();"), "A: the quiet launch check stands");
  ok(serverJs.includes('p === "/api/push/register"') && serverJs.includes("push_devices414"), "A: the server register path is untouched");
  ok(indexHtml.includes('src="app.js?v=424"') && indexHtml.includes("Build 424") && swJs.includes('const HH_SW_VERSION = "r424-v424";'), "A: pins + build tag ride at 424");
  ok(indexHtml.includes('href="styles.css?v=420"'), "A: the styles pin stays at 420 (styles.css unchanged)");

  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r424-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r424@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await req("GET", "/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });

    const watchPage = async (opts) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      const seen = { diag: [], register: [] };
      page.on("request", (r) => {
        const u = r.url();
        if (u.includes("/api/push/diag")) { try { seen.diag.push(JSON.parse(r.postData() || "{}")); } catch {} }
        else if (u.includes("/api/push/register")) { try { seen.register.push(JSON.parse(r.postData() || "{}")); } catch {} }
      });
      await page.addInitScript(pushStub(), opts);
      await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
      return { ctx, page, seen };
    };

    console.log("— (B) the watchdog stays silent for settled calls —");
    {
      const { ctx, seen } = await watchPage({ email: "guardian424@example.com", perm: "prompt", delayMs: 100, token: TOKEN_B });
      await sleep(7500); /* past the 6s watchdog horizon */
      const stages = seen.diag.map((d) => d.stage);
      ok(stages.includes("register-call") && stages.includes("register-resolved"), `B: register-resolved follows register-call (saw ${stages.join(",")})`);
      ok(stages.includes("token") && stages.includes("posted"), `B: the happy path still walks token → posted (saw ${stages.join(",")})`);
      ok(!stages.includes("timeout"), `B: NO timeout diag after every call settled (saw ${stages.join(",")})`);
      await ctx.close();
    }

    console.log("— (C) registrationError carries its detail —");
    {
      const { ctx, seen } = await watchPage({ email: "guardian424@example.com", perm: "granted", delayMs: 0, token: TOKEN_B, regError: "apns-424-failure" });
      await sleep(2000);
      const re = seen.diag.find((d) => d.stage === "reg-error");
      ok(!!re && re.at === "apns-424-failure", `C: reg-error posts the error text in at (saw ${JSON.stringify(re || null)})`);
      await ctx.close();
    }

    console.log("— (D) a token with no identity is held, then posted by a post —");
    {
      const { ctx, page, seen } = await watchPage({ perm: "granted", delayMs: 0, token: TOKEN_D });
      await sleep(2000);
      const stages = seen.diag.map((d) => d.stage);
      ok(stages.includes("register-call") && stages.includes("token"), `D: the launch retry ran and won a token (saw ${stages.join(",")})`);
      ok(stages.includes("token-held"), `D: the token was held for want of an identity (saw ${stages.join(",")})`);
      ok(seen.register.length === 0, `D: nothing posted to /api/push/register while held (saw ${seen.register.length})`);
      ok(await page.evaluate(() => window.__calls424.request === 0), "D: permission was already granted — no request was made");
      await page.evaluate(() => { window.showUploadSuccess121("HH-1333", ""); });
      /* The register fetch queues behind the homepage's video
         downloads on this HTTP/1.1 rig — poll for the posted
         diag rather than sleeping a fixed beat. */
      for (let i = 0; i < 50 && !seen.diag.some((d) => d.stage === "posted"); i++) await sleep(500);
      const posted = seen.register.find((b) => b.athleteTag === "HH-1333" && b.token === TOKEN_D);
      ok(!!posted, `D: the upload success posted the held token with the post's tag (saw ${JSON.stringify(seen.register)})`);
      ok(seen.diag.some((d) => d.stage === "posted"), "D: the held post lands as posted");
      await ctx.close();
    }

    console.log("— (E) prompt at launch, no stored email — no cold ask —");
    {
      const { ctx, page, seen } = await watchPage({ perm: "prompt", delayMs: 0, token: TOKEN_D });
      await sleep(2000);
      const calls = await page.evaluate(() => window.__calls424);
      ok(calls.check >= 1 && calls.register === 0 && calls.request === 0, `E: the quiet check ran; register + request never fired (saw ${JSON.stringify(calls)})`);
      ok(!seen.diag.some((d) => d.stage === "register-call"), "E: no register-call diag at launch");
      await ctx.close();
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGKILL");
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
  console.log(`\nR424: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

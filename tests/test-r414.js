/* Round 414 test — iOS push notifications.
   Server half: /api/push/register stores APNs tokens keyed by
   the guardian email's hash; the approval fan-out
   (notifyApproval339) and the crowning route send through a
   real APNs-shaped HTTP/2 client, captured here by a local h2c
   server standing in for api.push.apple.com (HH_APNS_HOST).
   The JWT is verified against the throwaway P-256 keypair the
   suite generates — the full ES256 construction is exercised,
   not mocked. Client half: a stubbed PushNotifications plugin
   proves the in-app registration flow (stored guardian email →
   register → token posted to the site) and tap routing.
   Blocks:
   - (A) Statics: server + client markers, the pins.
   - (B) Register endpoint: upsert, hash keying, bad token 400,
     a no-email re-register keeps the known email.
   - (C) Approval push: owner approval delivers the "play is
     live" push to the guardian's devices; a token Apple
     retires (410) is deleted and never pushed again.
   - (D) Winner push: crowning delivers the winner push.
   - (E) Browser: the client module registers the stub token
     against the stored email; that token then receives a real
     approval push; a push tap routes to the play.
   Fixture PIN: the 2026-12-18 nightly (see test-r412's note —
   this suite asserts no fixture state either).
   Run from the tree root: node tests/test-r414.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import http2 from "node:http2";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-18");
const PORT = 9414;
const CAP_PORT = 9415;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r414-owner-token";
const GUARDIAN = "guardian414@example.com";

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

const TOKEN_A = "aa".repeat(64);
const TOKEN_GONE = "bb".repeat(64);
const TOKEN_C = "cc".repeat(64);
const CLIP = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.from([0, 0, 0, 0]), Buffer.from("isomiso2"), Buffer.alloc(4096, 7)]);
function multipart(fields, fname, ctype, bytes) {
  const boundary = "----r414boundary";
  const parts = [];
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${fname}"\r\nContent-Type: ${ctype}\r\n\r\n`));
  parts.push(bytes, Buffer.from(`\r\n--${boundary}--\r\n`));
  return { headers: { "content-type": `multipart/form-data; boundary=${boundary}` }, body: Buffer.concat(parts) };
}
const etPeriod = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit" }).format(new Date()).replace("/", "-").replace(/^(\d{4})-(\d{2}).*$/, "$1-$2");

async function main() {
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics —");
  ok(serverJs.includes("CREATE TABLE IF NOT EXISTS push_devices414"), "A: the push_devices414 table stands");
  ok(serverJs.includes('p === "/api/push/register"') && serverJs.includes('p === "/api/push/unregister"'), "A: the register/unregister endpoints stand");
  ok(serverJs.includes("function notifyPush414") && serverJs.includes("function notifyPushWinner414"), "A: the sender + winner notify stand");
  ok(serverJs.includes("notifyPush414(pushEmails414"), "A: the approval fan-out carries its push twin");
  ok(serverJs.includes("notifyPushWinner414(wrow)"), "A: the crowning route fires the winner push");
  ok(serverJs.includes('process.env.HH_APNS_HOST') && serverJs.includes("api.push.apple.com"), "A: the APNs host is env-overridable, production by default");
  ok(appJs.includes("Round 414 (2026-12-24): iOS app push"), "A: the R414 client module stands");
  ok(appJs.includes("hh_push_email414") && appJs.includes("pushNotificationActionPerformed"), "A: the client keeps the guardian email and routes push taps");
  ok(indexHtml.includes('src="app.js?v=414"') && swJs.includes('const HH_SW_VERSION = "r414-v414";'), "A: pins ride at 414");

  /* ---------- APNs capture (h2c) ---------- */
  const captured = [];
  const GONE = TOKEN_GONE;
  const cap = http2.createServer();
  cap.on("stream", (stream, headers) => {
    const chunks = [];
    stream.on("data", (c) => chunks.push(c));
    stream.on("end", () => {
      const body = Buffer.concat(chunks).toString("utf8");
      captured.push({ path: headers[":path"], topic: headers["apns-topic"], auth: headers.authorization || "", body });
      if (headers[":path"] === `/3/device/${GONE}`) { stream.respond({ ":status": 410, "content-type": "application/json" }); stream.end(JSON.stringify({ reason: "Unregistered" })); }
      else { stream.respond({ ":status": 200 }); stream.end(); }
    });
  });
  await new Promise((r) => cap.listen(CAP_PORT, "127.0.0.1", r));
  const pushesTo = (token) => captured.filter((c) => c.path === `/3/device/${token}`);
  const waitPush = async (token, n, label) => {
    for (let i = 0; i < 40; i++) { if (pushesTo(token).length >= n) return true; await sleep(250); }
    return false;
  };

  /* ---------- boot the pinned fixture ---------- */
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
  const p8 = privateKey.export({ type: "pkcs8", format: "pem" });
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r414-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r414@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    APNS_KEY_ID: "TESTKEY414", APNS_TEAM_ID: "TEAMID414", APNS_KEY_P8: p8, HH_APNS_HOST: `http://127.0.0.1:${CAP_PORT}`,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    /* ---------- (B) register endpoint ---------- */
    console.log("— (B) register endpoint —");
    const reg1 = await postJson("/api/push/register", { token: TOKEN_A, email: GUARDIAN, platform: "ios" });
    ok(reg1.status === 200 && reg1.json && reg1.json.ok === true, "B: a well-formed token + email registers");
    const regBad = await postJson("/api/push/register", { token: "not-a-token", email: GUARDIAN });
    ok(regBad.status === 400, "B: a malformed token is refused");
    const regGone = await postJson("/api/push/register", { token: TOKEN_GONE, email: GUARDIAN });
    ok(regGone.status === 200, "B: a second device for the same guardian registers");
    const regNoEmail = await postJson("/api/push/register", { token: TOKEN_A });
    ok(regNoEmail.status === 200, "B: a no-email re-register answers ok (and must keep the known email — proven in C)");

    /* ---------- (C) approval push ---------- */
    console.log("— (C) approval push —");
    const up1 = multipart({ title: "R414 approval push play", playerName: "Pushkid414 A", sport: "baseball", division: "boys", category: "plays", contestOptin: "1", guardianConsent: "on", notifyEmail: GUARDIAN }, "c1.mov", "video/quicktime", CLIP);
    const r1 = await req("POST", "/api/highlights", up1.body, up1.headers);
    const play1 = r1.json && r1.json.id;
    ok(!!play1, `C: the guardian's play uploaded (id ${play1})`);
    const ap1 = await postJson(`/api/highlights/${play1}/status`, { status: "approved" }, { "x-owner-token": OWNER });
    ok(ap1.status === 200, "C: the owner approval lands");
    ok(await waitPush(TOKEN_A, 1), "C: the approval push reaches the guardian's device");
    const pushA = pushesTo(TOKEN_A)[0] || { body: "{}", auth: "", topic: "" };
    const payload = JSON.parse(pushA.body);
    ok(pushA.topic === "com.highlighthype.app" && payload.aps.alert.title === "Your play is live 🎉" && payload.aps.alert.body.includes("R414 approval push play") && payload.url === `/#play-${play1}`,
      "C: the push carries the topic, the live title/body and the play link");
    const jwtParts = (pushA.auth.replace(/^bearer /, "") || "").split(".");
    let jwtOk = false, jwtHead = {}, jwtBody = {};
    try {
      jwtHead = JSON.parse(Buffer.from(jwtParts[0], "base64url").toString());
      jwtBody = JSON.parse(Buffer.from(jwtParts[1], "base64url").toString());
      jwtOk = crypto.verify("sha256", Buffer.from(`${jwtParts[0]}.${jwtParts[1]}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(jwtParts[2], "base64url"));
    } catch {}
    ok(jwtOk && jwtHead.kid === "TESTKEY414" && jwtBody.iss === "TEAMID414", "C: the APNs JWT is a verifiable ES256 token for the configured key/team");
    ok(await waitPush(TOKEN_GONE, 1), "C: the second device also hears the approval (before its 410)");
    /* TOKEN_GONE answered 410 above → its row must be gone: a
       second approval pushes TOKEN_A only. */
    const up2 = multipart({ title: "R414 second play", playerName: "Pushkid414 A", sport: "baseball", division: "boys", category: "plays", contestOptin: "0", guardianConsent: "on", notifyEmail: GUARDIAN }, "c2.mov", "video/quicktime", Buffer.concat([CLIP, Buffer.from("y")]));
    const r2 = await req("POST", "/api/highlights", up2.body, up2.headers);
    const play2 = r2.json && r2.json.id;
    await postJson(`/api/highlights/${play2}/status`, { status: "approved" }, { "x-owner-token": OWNER });
    ok(await waitPush(TOKEN_A, 2), "C: the second approval pushes the surviving device again");
    await sleep(1200);
    ok(pushesTo(TOKEN_GONE).length === 1, "C: the 410-retired token was deleted — never pushed again");

    /* ---------- (D) winner push ---------- */
    console.log("— (D) winner push —");
    const period = etPeriod();
    const enter = await postJson("/api/contest/enter", { highlightId: play1, period }, { "x-owner-token": OWNER });
    ok(enter.status === 200 || enter.status === 201, `D: the play stands entered for ${period} (saw ${enter.status})`);
    const crown = await postJson("/api/contest/winner", { highlightId: play1, period }, { "x-owner-token": OWNER });
    ok(crown.status === 200 && crown.json && crown.json.ok === true, "D: the crowning lands");
    const before = pushesTo(TOKEN_A).length;
    ok(await waitPush(TOKEN_A, before + 1), "D: the winner push reaches the guardian's device");
    const winPush = JSON.parse(pushesTo(TOKEN_A)[pushesTo(TOKEN_A).length - 1].body);
    ok(winPush.aps.alert.title.includes("Hype of the Month winner") && winPush.url === `/#play-${play1}`, `D: the winner push names the crown and links the play ("${winPush.aps.alert.title}")`);

    /* ---------- (E) browser: client registration + tap ---------- */
    console.log("— (E) browser (stubbed PushNotifications) —");
    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.addInitScript((tokenC) => {
      try { localStorage.setItem("hh_push_email414", "guardian414@example.com"); } catch {}
      window.__pushHandlers414 = {};
      window.Capacitor = { Plugins: {
        PushNotifications: {
          checkPermissions: async () => ({ receive: "prompt" }),
          requestPermissions: async () => ({ receive: "granted" }),
          register: async () => { const h = window.__pushHandlers414.registration; if (h) h({ value: tokenC }); },
          addListener: async (ev, fn) => { window.__pushHandlers414[ev] = fn; return { remove: async () => {} }; },
        },
        ShareInbox: { getPendingShare: async () => ({ hasPending: false }), clearPendingShare: async () => {}, addListener: async () => ({ remove: async () => {} }) },
        App: { addListener: async () => ({ remove: async () => {} }) },
      } };
    }, TOKEN_C);
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await sleep(2500);
    /* The client should have registered TOKEN_C against the
       guardian email — prove it end to end: another approval for
       the same guardian must push TOKEN_C too. */
    const up3 = multipart({ title: "R414 third play", playerName: "Pushkid414 A", sport: "baseball", division: "boys", category: "plays", contestOptin: "0", guardianConsent: "on", notifyEmail: GUARDIAN }, "c3.mov", "video/quicktime", Buffer.concat([CLIP, Buffer.from("zz")]));
    const r3 = await req("POST", "/api/highlights", up3.body, up3.headers);
    const play3 = r3.json && r3.json.id;
    await postJson(`/api/highlights/${play3}/status`, { status: "approved" }, { "x-owner-token": OWNER });
    ok(await waitPush(TOKEN_C, 1), "E: the browser-registered token receives the next approval push — client → server → APNs, closed loop");
    await page.evaluate((id) => { const h = window.__pushHandlers414.pushNotificationActionPerformed; if (h) h({ notification: { data: { url: `/#play-${id}` } } }); }, play3);
    await sleep(600);
    const hash = await page.evaluate(() => location.hash);
    ok(hash === `#play-${play3}`, `E: a push tap routes to the play (hash ${hash})`);
    await ctx.close();
  } finally {
    if (browser) { try { await browser.close(); } catch {} }
    srv.kill("SIGTERM");
    cap.close();
    await sleep(300);
    try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {}
  }
  console.log(`\nR414: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error("R414 suite error:", e); process.exit(2); });

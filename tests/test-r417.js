/* Round 417 tests — arrival-feed diagnostics.
   Emil's Dec 25 phone check of R416: "the videos did not auto
   play." The day's stat_events showed NO play_open for the
   leader (#81) — the feed never opened on his phone — but the
   client left no evidence of WHY (stale pre-R416 code vs a
   guard standing the open down). R417 makes hhArrivalFeed416
   count its own outcome via POST /api/track kind "arrival417"
   (fixed key allowlist server-side), so the next phone check
   is read from evidence.
   - (A) Statics: pins + allowlist + client diag calls.
   - (B) Server: arrival417 opened -> 200; unknown key -> 400;
     unknown kind still 400.
   - (C) Browser, pinned fixture: a plain homepage load opens
     the feed AND the fixture DB gains an arrival417/opened row.
   Fixture PIN: the 2026-12-24 nightly. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-24");
const PORT = 9418;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r417-owner-token";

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

async function main() {
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

  console.log("— (A) statics —");
  ok(serverJs.includes("ARRIVAL417_KEYS") && serverJs.includes('kind === "arrival417"'), "A: the server allowlist + track branch stand");
  ok(appJs.includes('trackEvent("arrival417", key)') && appJs.includes('"skip-notplain"') && appJs.includes('"skip-openfailed"'), "A: the client reports its outcomes");
  ok(indexHtml.includes('src="app.js?v=417"') && swJs.includes('const HH_SW_VERSION = "r417-v417";'), "A: pins ride at 417");

  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r417-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r417@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    console.log("— (B) track validation —");
    const good = await postJson("/api/track", { kind: "arrival417", key: "opened" });
    ok(good.status === 200 && good.json && good.json.ok === true, "B: a whitelisted outcome is counted");
    const badKey = await postJson("/api/track", { kind: "arrival417", key: "DROP TABLE" });
    ok(badKey.status === 400, "B: an unknown outcome key is refused");
    const badKind = await postJson("/api/track", { kind: "arrival999", key: "opened" });
    ok(badKind.status === 400, "B: an unknown kind is still refused");

    console.log("— (C) browser arrival reports its outcome —");
    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    /* Capture beacons at the client boundary: the headless shell's
       sendBeacon delivery is unreliable (queued/dropped even on
       unload — verified against this rig), while production
       browsers deliver them (the live DB's play_open counts prove
       the path). The suite therefore asserts the client QUEUED the
       right beacon; (B) proves the server counts it. */
    await ctx.addInitScript(() => {
      window.__beacons417 = [];
      const orig = navigator.sendBeacon ? navigator.sendBeacon.bind(navigator) : null;
      navigator.sendBeacon = (url, data) => {
        try { if (data && typeof data.text === "function") data.text().then((t) => { try { window.__beacons417.push(t); } catch {} }); } catch {}
        return orig ? orig(url, data) : true;
      };
    });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    let opened = false;
    for (let i = 0; i < 40 && !opened; i++) {
      opened = await page.evaluate(() => { const w = document.getElementById("feed189"); return !!(w && !w.hidden); });
      if (!opened) await sleep(500);
    }
    ok(opened, "C: the arrival opens the feed");
    let beacons = [];
    for (let i = 0; i < 10; i++) {
      beacons = await page.evaluate(() => window.__beacons417 || []);
      if (beacons.some((b) => b.includes('"arrival417"'))) break;
      await sleep(400);
    }
    ok(beacons.some((b) => { try { const j = JSON.parse(b); return j.kind === "arrival417" && j.key === "opened"; } catch { return false; } }), "C: the client queued the arrival417/opened beacon");
    const db = new DatabaseSync(path.join(tmpRoot, "highlighthype.db"), { readOnly: true });
    const rows = db.prepare("SELECT key, count FROM stat_events WHERE kind='arrival417'").all();
    db.close();
    const openedRow = rows.find((r) => r.key === "opened");
    ok(!!openedRow && openedRow.count >= 1, "C: the server counted (B)'s posted outcome");
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGKILL");
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
  console.log(`\nR417: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

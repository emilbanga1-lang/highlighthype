/* Round 430 tests — the "Get the app" bar never shows inside
   the native app (2026-12-29, Emil).
   The bug: the Add-to-Home-Screen bar (#a2hsBar161) is gated
   by a2hsGate161, which suppresses it when standalone — but
   the Capacitor webview (com.highlighthype.app loads the live
   site) reports neither display-mode: standalone nor
   navigator.standalone, and its UA is iPhone, so on a return
   visit the iOS walkthrough bar appeared INSIDE the app.
   R430:
   - a2hsInApp430() detects the shell (window.Capacitor, the
     bridge Capacitor injects; isNativePlatform() arbitrates
     when present) and initA2HS161 passes it as env.inApp.
   - a2hsGate161 returns "" whenever env.inApp is true. The
     gate stays pure (no window access inside it).
   - Mobile-web behavior is otherwise UNCHANGED; Build tag
     430; app.js pin v=430; HH_SW_VERSION r430-v430.
   Blocks:
   - (A) Statics: the gate line, the detector, the wiring,
     the pins/tag, and the bar markup itself untouched.
   - (B) The REAL gate + detector in a vm: inApp suppresses
     both variants and every timing path; inApp false/absent
     leaves every pre-R430 outcome unchanged; the detector
     reads the bridge correctly and never crashes.
   - (C) Boot on the pinned fixture copy: the homepage
     serves the Build 430 shell, /app.js?v=430 serves the
     R430 gate, /sw.js serves r430-v430.
   Run from the tree root: node tests/test-r430.js */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import vm from "node:vm";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = path.join(ROOT, "tests", "fixtures", "r425-pre-merge-2026-12-26.db");
const PORT = 9431;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r430-owner-token";

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(method, p) {
  return new Promise((resolve, reject) => {
    const r = http.request(BASE + p, { method }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, text: Buffer.concat(chunks).toString("utf8") }));
    });
    r.on("error", reject);
    r.end();
  });
}

const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

/* ---------- (A) statics ---------- */
console.log("— (A) statics —");
{
  ok(appJs.includes("if (!env || env.standalone || env.dismissed || env.inApp) return \"\";"), "A: the gate suppresses on env.inApp alongside standalone/dismissed");
  ok(appJs.includes("function a2hsInApp430()"), "A: the native-shell detector ships");
  ok(appJs.includes("inApp: a2hsInApp430(),"), "A: initA2HS161 wires the detector into the gate env");
  const gateSrc = appJs.slice(appJs.indexOf("function a2hsGate161"), appJs.indexOf("function a2hsStandalone161"));
  ok(!gateSrc.includes("window") && !gateSrc.includes("navigator"), "A: the gate itself stays pure (no window/navigator access)");
  ok(indexHtml.includes('id="a2hsBar161"') && indexHtml.includes("Get the app"), "A: the bar markup is untouched (web visitors still get it)");
  ok(indexHtml.includes("Build 430") && indexHtml.includes('src="app.js?v=430"') && indexHtml.includes('href="styles.css?v=420"'), "A: Build tag 430; app pin v=430; styles pin unchanged (file untouched)");
  ok(swJs.includes('const HH_SW_VERSION = "r430-v430";'), "A: HH_SW_VERSION rides at r430-v430");
}

/* ---------- (B) the real functions in a vm ---------- */
console.log("— (B) gate + detector behavior —");
{
  const gateSrc = appJs.slice(appJs.indexOf("function a2hsGate161"), appJs.indexOf("function a2hsStandalone161"));
  const ctxG = vm.createContext({ console });
  vm.runInContext(gateSrc + "\n;this.__gate = a2hsGate161;", ctxG);
  const gate = ctxG.__gate;
  const base = { standalone: false, dismissed: false, visits: 2, elapsedMs: 30000, hasPrompt: true, isIOS: false };
  ok(gate({ ...base, inApp: true }) === "", "B: in-app suppresses the prompt variant");
  ok(gate({ ...base, hasPrompt: false, isIOS: true, inApp: true }) === "", "B: in-app suppresses the iOS walkthrough variant");
  ok(gate({ ...base, visits: 5, elapsedMs: 60000, inApp: true }) === "", "B: in-app suppresses on a return visit, long elapsed");
  ok(gate({ ...base, visits: 1, elapsedMs: 25000, inApp: true }) === "", "B: in-app suppresses a first visit at the ~25s mark");
  ok(gate({ ...base, inApp: false }) === "prompt", "B: inApp false -> prompt outcome unchanged");
  ok(gate({ ...base, hasPrompt: false, isIOS: true, inApp: false }) === "ios", "B: inApp false -> iOS outcome unchanged");
  ok(gate({ ...base }) === "prompt", "B: inApp absent (pre-R430 callers) -> outcome unchanged");
  ok(gate({ ...base, standalone: true, inApp: false }) === "" && gate({ ...base, dismissed: true }) === "", "B: standalone/dismissed suppression unchanged");
  ok(gate(null) === "" && gate({}) === "", "B: junk input degrades to hidden, never a crash");

  const detSrc = appJs.slice(appJs.indexOf("function a2hsInApp430"), appJs.indexOf("function a2hsIsIOS161"));
  const det = (win) => { const c = vm.createContext({ console, window: win }); vm.runInContext(detSrc + "\n;this.__f = a2hsInApp430;", c); return c.__f(); };
  ok(det({ Capacitor: { isNativePlatform: () => true } }) === true, "B: Capacitor bridge on a native platform -> in-app");
  ok(det({ Capacitor: { isNativePlatform: () => false } }) === false, "B: Capacitor web SDK in a browser -> not in-app");
  ok(det({ Capacitor: {} }) === true, "B: a bridge object without the method still counts (older shell)");
  ok(det({}) === false, "B: no bridge -> ordinary web page");
  ok(det(undefined) === false, "B: no window at all -> not in-app, never a crash");
}

/* ---------- (C) boot on the pinned fixture ---------- */
console.log("— (C) boot —");
ok(fs.existsSync(FIXTURE), "fixture: the pinned 2026-12-26 snapshot exists");
const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
fs.mkdirSync(tmpBase, { recursive: true });
async function boot() {
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r430-"));
  fs.mkdirSync(path.join(tmpRoot, "uploads"), { recursive: true });
  fs.mkdirSync(path.join(tmpRoot, "hype-frames"), { recursive: true });
  fs.copyFileSync(FIXTURE, path.join(tmpRoot, "highlighthype.db"));
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r430@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
  let up = false;
  for (let i = 0; i < 90 && !up; i++) { try { const r = await req("GET", "/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
  if (!up) { srv.kill("SIGKILL"); throw new Error("server did not come up:\n" + log.slice(-2000)); }
  return srv;
}
async function stop(srv) {
  srv.kill("SIGTERM");
  await new Promise((r) => { srv.on("exit", r); setTimeout(r, 5000); });
  try { srv.kill("SIGKILL"); } catch {}
}
{
  const srv = await boot();
  try {
    const home = await req("GET", "/");
    ok(home.status === 200 && home.text.includes("Build 430"), "C: homepage serves (Build 430 shell)");
    const js = await req("GET", "/app.js?v=430");
    ok(js.status === 200 && js.text.includes("function a2hsInApp430()") && js.text.includes("env.inApp"), "C: /app.js?v=430 serves the R430 gate + detector");
    const sw = await req("GET", "/sw.js");
    ok(sw.status === 200 && sw.text.includes('HH_SW_VERSION = "r430-v430"'), "C: /sw.js serves r430-v430");
  } finally { await stop(srv); }
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

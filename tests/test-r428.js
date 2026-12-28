/* Round 428 tests — the synchronous filesystem check comes
   off the mapped document path (2026-12-28, Emil).
   The R427 traces showed the existsSync/statSync ahead of the
   document serve costing 0ms warm and 0ms after a 10-minute
   idle (one controlled test, no stall reproduced); Emil
   directed removal anyway — the check serves no purpose in
   front of a memory-buffer/fixed-file serve. R428:
   - The ten mapped document routes resolve from the
     R428_DOC_ROUTES428 table with NO filesystem check.
   - Every unmapped path keeps the standing guarded
     resolution (traversal guard + existsSync/statSync + SPA
     fallback), byte-for-byte.
   - The R427 traces stay, same fields.
   Blocks:
   - (A) Statics: table complete; the old ternary one-liner
     is gone; the guarded fallback still stands.
   - (B) Boot on the pinned fixture copy (trace flag on):
     every mapped route serves 200 with its own page's title;
     unmapped files and the SPA fallback behave as before;
     the homepage trace line still logs.
   Run from the tree root: node tests/test-r428.js */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = path.join(ROOT, "tests", "fixtures", "r425-pre-merge-2026-12-26.db");
const PORT = 9429;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r428-owner-token";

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

/* ---------- (A) statics ---------- */
console.log("— (A) statics —");
{
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const routes = ['"/": "index.html"', '"/terms": "terms.html"', '"/privacy": "privacy.html"', '"/demo": "demo.html"', '"/about": "about.html"', '"/our-story": "about.html"', '"/highlights": "highlights.html"', '"/shop": "shop.html"', '"/how-it-works": "how-it-works.html"', '"/studio": "index.html"'];
  ok(serverJs.includes("R428_DOC_ROUTES428") && routes.every((r) => serverJs.includes(r)), "A: the route table carries all ten mapped routes");
  ok(!serverJs.includes('let filePath = path.join(__dirname, "public", p === "/"'), "A: the old checked ternary resolution is gone");
  ok(serverJs.includes("!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()"), "A: the guarded fallback still stands for unmapped paths");
}

/* ---------- (B) boot ---------- */
console.log("— (B) boot on the pinned fixture copy —");
ok(fs.existsSync(FIXTURE), "fixture: the pinned 2026-12-26 snapshot exists");
const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
fs.mkdirSync(tmpBase, { recursive: true });
const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r428-"));
fs.mkdirSync(path.join(tmpRoot, "uploads"), { recursive: true });
fs.mkdirSync(path.join(tmpRoot, "hype-frames"), { recursive: true });
fs.copyFileSync(FIXTURE, path.join(tmpRoot, "highlighthype.db"));
const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env: { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
  SMTP_USER: "r428@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile, HH_DOC_TRACE427: "1",
  HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" }, stdio: ["ignore", "pipe", "pipe"] });
let logBuf = ""; srv.stdout.on("data", (d) => (logBuf += d)); srv.stderr.on("data", (d) => (logBuf += d));
let up = false;
for (let i = 0; i < 90 && !up; i++) { try { const r = await req("GET", "/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
ok(up, "B: server up");
try {
  const pages = [
    ["/", "Build 426", "the homepage shell"],
    ["/studio", "Build 426", "the studio shell"],
    ["/terms", "Terms of Use — HighlightHype", "/terms"],
    ["/privacy", "Privacy Policy — HighlightHype", "/privacy"],
    ["/demo", "Riverside Rockets", "/demo"],
    ["/about", "Our Story — HighlightHype", "/about"],
    ["/our-story", "Our Story — HighlightHype", "/our-story (same page as /about)"],
    ["/highlights", "All Highlights — HighlightHype", "/highlights"],
    ["/shop", "Shop — HighlightHype", "/shop"],
    ["/how-it-works", "How Hype of the Month Works", "/how-it-works"],
  ];
  for (const [route, marker, label] of pages) {
    const r = await req("GET", route);
    ok(r.status === 200 && r.text.includes(marker), `B: ${label} serves its own page (200 + title marker)`);
  }
  const js = await req("GET", "/app.js?v=425");
  ok(js.status === 200 && js.text.length > 1000, "B: unmapped asset /app.js still serves via the standing path");
  const img = await req("GET", "/og-share.jpg");
  ok(img.status === 200, "B: unmapped image /og-share.jpg still serves");
  const spa = await req("GET", "/no-such-page-428");
  ok(spa.status === 200 && spa.text.includes("Build 426"), "B: an unknown path still falls back to the shell (SPA fallback intact)");
  await sleep(400);
  ok(/\[r427trace\] id=\d+ url=\/ entry=[^ ]+ handler_to_static_ms=\d+ fs_check_ms=\d+/.test(logBuf), "B: the R427 trace line still logs for the homepage, same fields");
} finally {
  srv.kill("SIGTERM");
  await new Promise((r) => { srv.on("exit", r); setTimeout(r, 5000); });
  try { srv.kill("SIGKILL"); } catch {}
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

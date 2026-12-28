/* Round 426 tests — SEO privacy fix + quick wins (2026-12-28, Emil).
   The Dec 28 SEO audit found the dynamic sitemap advertising
   23 play URLs and 13 athlete profiles (36 of 44 URLs, kids'
   names in the paths) and Google indexing most of them — the
   wrong default for a guardian-controlled private beta. R426:
   (1) seoSitemap408 lists ONLY the 8 fixed pages;
   (2) seoShell408 marks every /play/ and /athlete/ page
       noindex (pages stay live; og share tags untouched);
   (3) the How It Works "Post a Play" CTA goes to /#post
       (the upload form) instead of /;
   (4) the homepage head takes the audit's title/description
       (Highlights + Athlete Life, merchandise out), mirrored
       into the og:/twitter: tags; Build tag 426; HH_SW_VERSION
       r426-v426 (app.js/styles.css unchanged, pins stay).
   Blocks:
   - (A) Statics: the edits stand in the tree.
   - (B) Boot against a COPY of the pinned in-tree fixture
     (tests/fixtures/r425-pre-merge-2026-12-26.db — the fixture
     night is PINNED, never the newest backup): sitemap shape,
     play/athlete noindex + sharing intact, homepage head,
     how-it-works CTA.
   Run from the tree root: node tests/test-r426.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = path.join(ROOT, "tests", "fixtures", "r425-pre-merge-2026-12-26.db");
const PORT = 9427;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r426-owner-token";

const NEW_TITLE = "HighlightHype | Youth Sports Highlights &amp; Athlete Life";
const NEW_DESC = "Share a youth sports highlight or an Athlete Life photo or video. Post a first hit, a big save or a game-day tradition, and vote for Hype of the Month.";
const OLD_DESC = "turn a moment into a Hype Frame hoodie";
const STATIC_URLS = ["/", "/about", "/battles", "/privacy", "/terms", "/highlights", "/shop", "/how-it-works"];

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(method, p) {
  return new Promise((resolve, reject) => {
    const r = http.request(BASE + p, { method }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, text: Buffer.concat(chunks).toString("utf8") }));
    });
    r.on("error", reject);
    r.end();
  });
}

/* ---------- (A) statics ---------- */
console.log("— (A) statics —");
{
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const hiwHtml = fs.readFileSync(path.join(ROOT, "public", "how-it-works.html"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");
  ok(serverJs.includes('content=\\"noindex\\"') && serverJs.includes("Round 426"), "A: seoShell408 carries the R426 noindex insertion");
  ok(!serverJs.includes('add(HH_ORIGIN408 + seoPlayPath408(r), "weekly"'), "A: the sitemap no longer adds play URLs");
  ok(!serverJs.includes("if (res408) add(HH_ORIGIN408 + seoAthletePath408"), "A: the sitemap no longer adds athlete URLs");
  ok(indexHtml.includes("<title>" + NEW_TITLE + "</title>"), "A: homepage <title> is the audit wording");
  ok(indexHtml.includes('<meta name="description" content="' + NEW_DESC + '"'), "A: homepage meta description is the audit wording");
  ok(indexHtml.includes('<meta property="og:description" content="' + NEW_DESC + '"') && indexHtml.includes('<meta name="twitter:description" content="' + NEW_DESC + '"'), "A: og + twitter descriptions match");
  ok(!indexHtml.includes(OLD_DESC), "A: the merchandise description is gone from the head");
  ok(indexHtml.includes("Build 426") && indexHtml.includes('src="app.js?v=425"') && indexHtml.includes('href="styles.css?v=420"'), "A: Build tag 426; app/styles pins unchanged (files untouched)");
  ok(hiwHtml.includes('<a class="hiw-cta-gold408" href="/#post">Post a Play</a>'), "A: the How It Works CTA points at /#post");
  ok(swJs.includes('const HH_SW_VERSION = "r426-v426";'), "A: HH_SW_VERSION rides at r426-v426");
}

/* ---------- (B) boot on the pinned fixture ---------- */
console.log("— (B) boot —");
ok(fs.existsSync(FIXTURE), "fixture: the pinned 2026-12-26 snapshot exists");
const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
fs.mkdirSync(tmpBase, { recursive: true });
const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r426-"));
fs.mkdirSync(path.join(tmpRoot, "uploads"), { recursive: true });
fs.mkdirSync(path.join(tmpRoot, "hype-frames"), { recursive: true });
fs.copyFileSync(FIXTURE, path.join(tmpRoot, "highlighthype.db"));
const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");

const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
  SMTP_USER: "r426@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
  HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
let up = false;
for (let i = 0; i < 90 && !up; i++) { try { const r = await req("GET", "/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
ok(up, "B: server came up on the fixture copy");
if (!up) { console.log(log.slice(-2000)); srv.kill("SIGKILL"); process.exit(1); }

try {
  const sm = await req("GET", "/sitemap.xml");
  const locs = [...sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  ok(sm.status === 200 && locs.length === 8, `B: sitemap lists exactly 8 URLs (got ${locs.length})`);
  ok(STATIC_URLS.every((u) => locs.includes("https://highlighthype.com" + u)), "B: all 8 fixed pages are in the sitemap");
  ok(!locs.some((u) => u.includes("/play/") || u.includes("/athlete/")), "B: no play or athlete URL in the sitemap");

  const home = await req("GET", "/");
  ok(home.status === 200 && home.text.includes("<title>" + NEW_TITLE + "</title>"), "B: homepage serves the new title");
  ok(!home.text.includes('name="robots"'), "B: homepage carries NO noindex (stays fully indexable)");

  const bare = await req("GET", "/play/71");
  ok(bare.status === 301 && typeof bare.headers.location === "string" && bare.headers.location.includes("/play/71-"), "B: bare play id still 301s to the canonical URL");
  const play = await req("GET", bare.headers.location);
  ok(play.status === 200 && play.text.includes('<meta name="robots" content="noindex" />'), "B: play page carries noindex");
  ok(play.text.includes('id="seoPlay408"') && play.text.includes('property="og:title"'), "B: play page content + og share tags intact");

  const ath = await req("GET", "/athlete/nicholas-b-6c1188de");
  ok(ath.status === 200 && ath.text.includes('<meta name="robots" content="noindex" />'), "B: athlete page carries noindex");
  ok(ath.text.includes('id="seoAthlete408"') && ath.text.includes('property="og:title"'), "B: athlete page content + og share tags intact");

  const hiw = await req("GET", "/how-it-works");
  ok(hiw.status === 200 && hiw.text.includes('href="/#post">Post a Play</a>'), "B: served How It Works CTA opens the upload form");
} finally {
  srv.kill("SIGTERM");
  await new Promise((r) => { srv.on("exit", r); setTimeout(r, 5000); });
  try { srv.kill("SIGKILL"); } catch {}
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

/* Round 416 tests — the front door IS the feed.
   Emil (2026-12-25): "I want when they click the link the
   Jaxon video is playing and then can swipe to the next
   one... This should be how it works no matter how you get
   to the site."
   - (A) Statics: pins + the arrival function + the boot call
     + the muted-retry marker.
   - (B) Browser, pinned fixture: a plain homepage load opens
     the feed at the Month board's first play (the leader),
     the active slide's video is muted (the autoplay-safe
     start), and the video is actually playing.
   - (C) A #play-<id> arrival still routes to THAT play (the
     arrival open never stomps a route hash).
   - (D) A subpage load (/how-it-works) opens no feed.
   - (E) Closing the feed lands on the standing homepage.
   Fixture PIN: the 2026-12-24 nightly (do not float to the
   newest night — production state moves). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-24");
const PORT = 9417;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r416-owner-token";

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

async function main() {
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

  console.log("— (A) statics —");
  ok(appJs.includes("function hhArrivalFeed416("), "A: the arrival-feed function stands");
  ok(appJs.includes("hhArrivalFeed416(bootPath, bootPathTarget, bootHashTarget)"), "A: the boot chain calls it");
  ok(appJs.includes("Round 416: a refused start"), "A: the muted-retry hardening stands in feedActivate189");
  ok(indexHtml.includes('src="app.js?v=416"') && swJs.includes('const HH_SW_VERSION = "r416-v416";'), "A: pins ride at 416");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r416-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r416@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    const contest = await get("/api/contest");
    const entries = (contest.json && contest.json.entries) || [];
    ok(entries.length >= 2, "fixture: the Month board has at least two entries");
    const leader = entries[0] && entries[0].id;
    const second = entries[1] && entries[1].id;

    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

    const feedState = () => page.evaluate(() => {
      const wrap = document.getElementById("feed189");
      const first = document.querySelector("#feedTrack189 [data-feed-slide]");
      const active = document.querySelector("#feedTrack189 .feed363-active");
      const v = active ? active.querySelector("video:not(.vfill)") : null;
      return {
        open: !!(wrap && !wrap.hidden),
        firstId: first ? Number(first.getAttribute("data-feed-slide")) : null,
        activeId: active ? Number(active.getAttribute("data-feed-slide")) : null,
        muted: v ? v.muted : null,
        paused: v ? v.paused : null,
      };
    });

    /* ---------- (B) plain arrival opens the feed at the leader ---------- */
    console.log("— (B) arrival feed —");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    let st = null;
    for (let i = 0; i < 30; i++) { st = await feedState(); if (st.open) break; await sleep(400); }
    ok(st && st.open, "B: a plain homepage load opens the feed");
    ok(st && st.firstId === leader && st.activeId === leader, `B: the feed starts at the board leader (#${leader})`);
    ok(st && st.muted === true, "B: the arrival's first video stands muted (autoplay-safe)");
    let playing = false;
    for (let i = 0; i < 12; i++) { const s2 = await feedState(); if (s2.paused === false) { playing = true; break; } await sleep(400); }
    ok(playing, "B: the leader's video is actually playing");

    /* ---------- (E) close lands on the homepage ---------- */
    console.log("— (E) exit —");
    await page.evaluate(() => { if (typeof window.closeFeed189 === "function") window.closeFeed189(); });
    await sleep(300);
    st = await feedState();
    ok(st && !st.open, "E: closing the feed leaves the homepage standing");

    /* ---------- (C) a route hash is never stomped ---------- */
    console.log("— (C) hash arrival —");
    await page.goto(BASE + "/#play-" + second, { waitUntil: "domcontentloaded" });
    st = null;
    for (let i = 0; i < 30; i++) { st = await feedState(); if (st.open && st.activeId === second) break; await sleep(400); }
    ok(st && st.open && st.activeId === second, `C: the #play-${second} arrival opens the feed at that play, not the leader`);

    /* ---------- (D) subpages open no feed ---------- */
    console.log("— (D) subpage —");
    await page.goto(BASE + "/how-it-works", { waitUntil: "domcontentloaded" });
    await sleep(2500);
    st = await feedState();
    ok(st && !st.open, "D: /how-it-works opens no feed");
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGKILL");
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
  console.log(`\nR416: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

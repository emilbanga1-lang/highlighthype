/* Round 418 tests — the carousel correction.
   Emil (2026-12-25, with his screenshot): "I think we have a
   misunderstanding. I wanted the video to stay on the home
   page and be playing in the carousel." R416's arrival feed
   stands down; the homepage carousel (hm371) is the surface.
   His phone evidence (twice, in TikTok's in-app browser):
   the carousel stood on its poster — a gesture-gated client
   refuses every programmatic play(). R418 adds the gesture
   prime: the first touch/key repaints the deck, and the
   repaint's drive starts the shown video under that
   gesture's activation.
   - (A) Statics: pins; the R416 boot call is gone; the prime
     stands and is bound from the hero render.
   - (B) Gesture-gated browser (--autoplay-policy=document-
     user-activation-required, the webview stand-in): a plain
     load opens NO feed, the carousel's first slide is the
     board leader, its video stands paused — then one key
     press starts it.
   - (C) Ungated browser: no feed on arrival; the carousel
     video plays on its own (the standing drive, unregressed).
   Fixture PIN: the 2026-12-24 nightly. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-24");
const PORT = 9419;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r418-owner-token";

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
  ok(!appJs.includes('if (typeof hhArrivalFeed416 === "function") hhArrivalFeed416(bootPath'), "A: the R416 arrival-feed boot call is gone");
  ok(appJs.includes("function hm418PrimeBind418(") && appJs.includes("hm418PrimeBind418()"), "A: the gesture prime stands and is bound from the hero render");
  ok(indexHtml.includes('src="app.js?v=418"') && swJs.includes('const HH_SW_VERSION = "r418-v418";'), "A: pins ride at 418");

  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r418-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r418@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  let browser = null, browser2 = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));
    const contest = await get("/api/contest");
    const entries = (contest.json && contest.json.entries) || [];
    const leader = entries[0] && entries[0].id;
    ok(entries.length >= 2, "fixture: the Month board has at least two entries");

    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");

    const deckState = (page) => page.evaluate((leaderId) => {
      const wrap = document.getElementById("feed189");
      const hero = document.getElementById("hm371Hero");
      const on = hero ? hero.querySelector(".hm371-slide.on") : null;
      const v = on ? on.querySelector(".hm371-video") : null;
      const media = on ? on.querySelector(".hm371-media") : null;
      return {
        feedOpen: !!(wrap && !wrap.hidden),
        heroThere: !!hero && !hero.hidden,
        onLabel: media ? (media.getAttribute("aria-label") || "") : "",
        paused: v ? v.paused : null,
        hasSrc: !!(v && v.getAttribute("src")),
      };
    }, leader);

    /* ---------- (B) gesture-gated ---------- */
    console.log("— (B) gated browser —");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    /* The gated-webview stand-in: desktop Chromium always allows
       MUTED autoplay, so the rig reproduces TikTok's in-app
       browser at the element boundary instead — play() rejects
       with NotAllowedError until a real gesture lands on the
       document (the capture-phase listener below registers it
       before the page's own handlers run), then calls through.
       That is the exact contract the prime answers. */
    await page.addInitScript(() => {
      window.__gestured418 = false;
      const mark = () => { window.__gestured418 = true; };
      document.addEventListener("pointerdown", mark, true);
      document.addEventListener("touchstart", mark, true);
      document.addEventListener("keydown", mark, true);
      const origPlay = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (!window.__gestured418) return Promise.reject(new DOMException("play() refused: no user gesture yet", "NotAllowedError"));
        return origPlay.call(this);
      };
    });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    let st = null;
    for (let i = 0; i < 40; i++) { st = await deckState(page); if (st.heroThere && st.hasSrc) break; await sleep(500); }
    ok(st && st.heroThere, "B: the homepage carousel renders");
    ok(st && !st.feedOpen, "B: no feed opens on arrival (R416 stood down)");
    await sleep(2500);
    st = await deckState(page);
    ok(st && st.paused === true, "B: gated autoplay stands refused — the shown video waits on its poster");
    await page.keyboard.press("Tab");
    let playing = false;
    for (let i = 0; i < 16; i++) { st = await deckState(page); if (st.paused === false) { playing = true; break; } await sleep(400); }
    ok(playing, "B: one gesture starts the shown video (the prime)");
    await browser.close(); browser = null;

    /* ---------- (C) ungated ---------- */
    console.log("— (C) ungated browser —");
    browser2 = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
    const page2 = await browser2.newPage({ viewport: { width: 390, height: 844 } });
    await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    let st2 = null, playing2 = false;
    for (let i = 0; i < 40; i++) { st2 = await deckState(page2); if (st2.paused === false) { playing2 = true; break; } await sleep(500); }
    ok(st2 && !st2.feedOpen, "C: no feed opens on arrival");
    ok(playing2, "C: the carousel video plays on its own (standing drive unregressed)");
    await browser2.close(); browser2 = null;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (browser2) await browser2.close().catch(() => {});
    srv.kill("SIGKILL");
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
  console.log(`\nR418: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

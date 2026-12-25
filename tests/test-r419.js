/* Round 419 tests — the carousel start, attribute-led + counted.
   Emil's Dec 25 phone evidence, final form: the homepage
   carousel (R418 code, feed gone) renders Jaxon 1/12 on its
   poster, not playing, in TikTok's in-app browser. The one
   surface that DID play end-to-end on his phone that morning
   was the detail view — whose videos carry the autoplay
   ATTRIBUTE. R419 gives the deck's first slide that same
   attribute, and counts the start's outcome (kind hero419)
   so the next phone check names its own result.
   - (A) Statics: pins; the first-slide autoplay attribute;
     the diag helper; the server allowlist + branch.
   - (B) Server: hero419 whitelisted key -> 200; bad -> 400.
   - (C) Ungated browser + beacon capture: slide 1's video
     carries autoplay, slide 2's does not; the video plays;
     a hero419/started beacon was queued.
   - (D) Gated stand-in (play() refuses NotAllowedError
     until a gesture): a refused-notallowed beacon is
     queued; one key press queues primed + started and the
     video plays.
   Fixture PIN: the 2026-12-24 nightly. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-24");
const PORT = 9420;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r419-owner-token";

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

const beaconSpy = () => {
  window.__beacons419 = [];
  const orig = navigator.sendBeacon ? navigator.sendBeacon.bind(navigator) : null;
  navigator.sendBeacon = (url, data) => {
    try { if (data && typeof data.text === "function") data.text().then((t) => { try { window.__beacons419.push(t); } catch {} }); } catch {}
    return orig ? orig(url, data) : true;
  };
};
const hasBeacon = (list, kind, key) => list.some((b) => { try { const j = JSON.parse(b); return j.kind === kind && j.key === key; } catch { return false; } });

async function main() {
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const swJs = fs.readFileSync(path.join(ROOT, "public", "sw.js"), "utf8");

  console.log("— (A) statics —");
  ok(appJs.includes('${i === 0 ? " autoplay" : ""}'), "A: the first slide's video carries the autoplay attribute");
  ok(appJs.includes("function hm419Diag419(") && appJs.includes('trackEvent("hero419", key)'), "A: the start-outcome diag stands");
  ok(serverJs.includes("HERO419_KEYS") && serverJs.includes('kind === "hero419"'), "A: the server allowlist + branch stand");
  ok(indexHtml.includes('src="app.js?v=419"') && swJs.includes('const HH_SW_VERSION = "r419-v419";'), "A: pins ride at 419");

  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r419-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r419@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    console.log("— (B) track validation —");
    const good = await postJson("/api/track", { kind: "hero419", key: "started" });
    ok(good.status === 200 && good.json && good.json.ok === true, "B: a whitelisted outcome is counted");
    const bad = await postJson("/api/track", { kind: "hero419", key: "bogus" });
    ok(bad.status === 400, "B: an unknown outcome key is refused");

    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });

    const deckState = (page) => page.evaluate(() => {
      const hero = document.getElementById("hm371Hero");
      const slides = hero ? [...hero.querySelectorAll(".hm371-slide")] : [];
      const vids = slides.map((s) => s.querySelector(".hm371-video"));
      const on = hero ? hero.querySelector(".hm371-slide.on .hm371-video") : null;
      return {
        slideCount: slides.length,
        firstAutoplay: vids[0] ? vids[0].hasAttribute("autoplay") : null,
        secondAutoplay: vids[1] ? vids[1].hasAttribute("autoplay") : null,
        paused: on ? on.paused : null,
        beacons: window.__beacons419 || [],
      };
    });

    console.log("— (C) ungated —");
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(beaconSpy);
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    let st = null, playing = false;
    for (let i = 0; i < 40; i++) { st = await deckState(page); if (st.paused === false) { playing = true; break; } await sleep(500); }
    ok(st && st.slideCount >= 2, "C: the deck renders its slides");
    ok(st && st.firstAutoplay === true && st.secondAutoplay === false, "C: autoplay rides the first slide only");
    ok(playing, "C: the shown video plays");
    let beacons = st ? st.beacons : [];
    for (let i = 0; i < 10 && !hasBeacon(beacons, "hero419", "started"); i++) { await sleep(400); st = await deckState(page); beacons = st.beacons; }
    ok(hasBeacon(beacons, "hero419", "started"), "C: the started outcome was reported");
    await ctx.close();

    console.log("— (D) gated stand-in —");
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx2.addInitScript(beaconSpy);
    await ctx2.addInitScript(() => {
      window.__gestured419 = false;
      const mark = () => { window.__gestured419 = true; };
      document.addEventListener("pointerdown", mark, true);
      document.addEventListener("touchstart", mark, true);
      document.addEventListener("keydown", mark, true);
      const origPlay = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (!window.__gestured419) return Promise.reject(new DOMException("play() refused: no user gesture yet", "NotAllowedError"));
        return origPlay.call(this);
      };
    });
    const page2 = await ctx2.newPage();
    await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    let st2 = null;
    for (let i = 0; i < 40; i++) { st2 = await deckState(page2); if (hasBeacon(st2.beacons, "hero419", "refused-notallowed")) break; await sleep(500); }
    ok(st2 && hasBeacon(st2.beacons, "hero419", "refused-notallowed"), "D: the refusal is reported by name");
    ok(st2 && st2.paused === true, "D: the video stands on its poster while gated");
    await page2.keyboard.press("Tab");
    let playing2 = false;
    for (let i = 0; i < 20; i++) { st2 = await deckState(page2); if (st2.paused === false) { playing2 = true; break; } await sleep(400); }
    ok(playing2, "D: the gesture starts the video");
    for (let i = 0; i < 12 && !(hasBeacon(st2.beacons, "hero419", "primed") && hasBeacon(st2.beacons, "hero419", "started")); i++) { await sleep(400); st2 = await deckState(page2); }
    ok(hasBeacon(st2.beacons, "hero419", "primed") && hasBeacon(st2.beacons, "hero419", "started"), "D: primed + started are reported");
    await ctx2.close();
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGKILL");
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
  console.log(`\nR419: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });

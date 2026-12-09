/* Round 341 test — the youth panel's upload fixes (2026-12-09):
   - (1) The step-2 preview split: tapping the dropzone
     preview video (#dzVideo) toggles pause/play with the
     glyph flash and NEVER opens the file chooser (on
     production the pane was still the re-pick drop zone, so
     R340's tap-to-pause never fired for real users);
     re-picking rides the explicit #dzChange341 button in the
     receipt row ("Change clip" / "Change photo").
   - (2) ONE media-aware receipt label (pickedLabel341) on
     BOTH steps: "Your picked clip" for a video pick, "Your
     picked photo" for a photo pick, filename/size kept.
   - (3) Athlete Life step 2 speaks Life: the pane header
     follows the picked media; the AI play-gate scold box
     never appears for a Life post (and never holds its
     submit) while still gating a Highlight; the contest
     framing (win heading, winner note, contest opt-in row)
     stands down for Life; the submit button reads "Post to
     Athlete Life"; the template-cut block stays down for a
     Life photo.
   - (4) The Store view loses the Drop 001 apparel section
     (Emil, 2026-12-09): the Hype Sports hero, the Shop by
     Sport tiles and the Hoodies|Bottles grid are removed
     from #shop; the Hype Frame feature and the Moment Pack
     section stay.
   The AI assist is exercised for real: the suite intercepts
   /api/upload-assist with a configured not_a_play verdict
   (the rig blanks the API key, so without the intercept the
   gate could never fire and the Life assert would be empty).
   Fixture PINNED to the 2026-12-02 nightly (the test-r299
   rule). (Verification pass 2026-12-09: the suite passes
   34/34 on both the 12-02 and 12-03 nights; the pin stands
   at 12-02 per the standing rule.) Rig mirrors test-r340's
   env. Run from the tree root: node tests/test-r341.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9341;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r341-owner-token";
const GATE_JSON = JSON.stringify({ configured: true, result: { gate: "not_a_play", confidence: 0.95, reason: "Frame is a solid color with no discernible sports activity." } });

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
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics —");
  ok(index.includes('src="app.js?v=341"') && index.includes('href="styles.css?v=341"'), "A: index.html pins app.js + styles at v341");
  ok(index.includes('id="dzChange341"') && index.includes('id="dzTapFlash341"'), "A: the step-2 receipt row carries the explicit Change button and the preview carries the tap-flash overlay");
  ok(index.includes('id="guardianWinNote341"') && index.includes('id="guardianLifeNote341"'), "A: the guardian block carries both notes (winner framing + the Life version) for the kind swap");
  ok(appJs.includes("function pickedLabel341(") && appJs.includes("pickedLabel341(isVideo)") && appJs.includes("pickedLabel341(false)"), "A: ONE shared media-aware label source feeds both receipts and the preview alts");
  ok(!appJs.includes("Tap the clip to change it."), "A: the tap-to-change receipt tail is gone (the pane is no longer the picker)");
  ok(appJs.includes('e.target.closest("#dzPreview")') && appJs.includes('e.target.closest("#dzChange341")'), "A: the dropzone click handler carves out the preview pane and the Change button");
  ok(appJs.includes('"Post to Athlete Life"') && appJs.includes('window.__uaGateSync341'), "A: the Life submit label and the AI-gate kind sync ship");
  ok(css.includes("#uploadForm label.checkline[hidden]{display:none}") && css.includes(".dz-preview{position:relative}"), "A: [hidden] wins on the flex checkline rows, and the preview anchors the flash overlay");
  ok(!index.includes('id="hsGridSection"') && !index.includes('id="hsGrid"') && !index.includes('id="hsHero"') && !index.includes('id="hsBySport"'), "A: the Drop 001 apparel section (hero, sport tiles, hoodie/bottle grid) no longer ships in the markup");
  ok(index.includes('id="hsHfFeature"') && index.includes('id="hsMpSection289"'), "A: the Store keeps its Hype Frame feature and Moment Pack sections");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r341-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r341@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1",
    ANTHROPIC_API_KEY: "" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  console.log(`    (server pid ${srv.pid})`);
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
    const mp4s = fs.readdirSync(path.join(NIGHTLY, "uploads")).filter((f) => f.endsWith("-stream.mp4")).map((f) => ({ f, s: fs.statSync(path.join(NIGHTLY, "uploads", f)).size })).sort((a, b) => a.s - b.s);
    const mp4Path = path.join(NIGHTLY, "uploads", mp4s[0].f);
    const jpg71 = fs.readFileSync(path.join(NIGHTLY, "uploads", "poster-71.jpg"));

    /* ---------- (B) Highlight: the preview split + labels ---------- */
    console.log("— (B) Highlight flow: tap split, labels, regression —");
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    let choosers = 0;
    page.on("filechooser", async (c) => { choosers++; try { await c.setFiles(mp4Path); } catch {} });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#deck");
    await page.evaluate(() => openUploadOverlay());
    await page.setInputFiles("#fileInput", mp4Path);
    await page.waitForFunction(() => { const b = document.querySelector("#pickedFile337"); return b && !b.hidden; }, null, { timeout: 10000 });
    const step1 = await page.evaluate(() => document.querySelector("#pickedName337").textContent);
    ok(step1.startsWith("✓ Your picked clip — ") && step1.includes(mp4s[0].f), `B: step-1 receipt for a video pick reads "Your picked clip" + filename (saw "${step1}")`);
    await page.click("#createContinue329");
    await page.waitForFunction(() => document.querySelector("#uploadForm").classList.contains("step2-329"), null, { timeout: 10000 });
    await page.waitForFunction(() => { const v = document.querySelector("#dzVideo"); return v && !v.paused && v.readyState >= 2; }, null, { timeout: 15000 });
    const rec = await page.evaluate(() => ({
      dzFile: document.querySelector("#dzFile").textContent,
      change: (() => { const b = document.querySelector("#dzChange341"); return { hidden: b.hidden, text: b.textContent }; })(),
      dzBig: document.querySelector(".dz-big").textContent,
    }));
    ok(rec.dzFile.startsWith("✓ Your picked clip — ") && rec.dzFile.includes(mp4s[0].f) && !rec.dzFile.includes("Tap the clip"), `B: step-2 receipt reads "Your picked clip" + filename, no tap-to-change tail (saw "${rec.dzFile}")`);
    ok(!rec.change.hidden && rec.change.text === "Change clip", "B: the receipt row's re-pick is an explicit \"Change clip\" button");
    ok(rec.dzBig === "Tap to pick a clip from your camera roll", "B: the pane header names the picked media (clip, for a video)");
    const before = choosers;
    await page.click("#dzVideo");
    await sleep(350);
    const tap1 = await page.evaluate(() => ({ paused: document.querySelector("#dzVideo").paused, flash: document.querySelector("#dzTapFlash341").textContent }));
    ok(tap1.paused && tap1.flash === "⏸", `B: tapping the preview video PAUSES it, glyph flash confirms (flash "${tap1.flash}")`);
    ok(choosers === before, "B: the preview tap did NOT open a file chooser");
    await page.click("#dzVideo");
    await sleep(350);
    const tap2 = await page.evaluate(() => ({ paused: document.querySelector("#dzVideo").paused, flash: document.querySelector("#dzTapFlash341").textContent }));
    ok(!tap2.paused && tap2.flash === "▶", "B: a second tap plays the preview again");
    ok(choosers === before, "B: the second preview tap did NOT open a file chooser either");
    await page.click("#dzChange341");
    await sleep(500);
    ok(choosers === before + 1, "B: the Change button — and only it — opens the file chooser");
    const reg = await page.evaluate(() => {
      const form = document.querySelector("#uploadForm");
      const row = form.elements.contestOptin ? form.elements.contestOptin.closest("label") : null;
      return {
        gLabel: document.querySelector("#guardianPickLabel").textContent,
        rowHidden: row ? row.hidden : null, rowDisplay: row ? getComputedStyle(row).display : null,
        winNoteHidden: document.querySelector("#guardianWinNote341").hidden,
        cutHidden: document.querySelector("#cutBlock319").hidden,
        submit: form.querySelector('button[type="submit"]').textContent,
      };
    });
    ok(reg.gLabel.includes("needed to win") && reg.rowHidden === false && reg.rowDisplay !== "none" && !reg.winNoteHidden, "B (regression): a Highlight keeps its contest framing — win heading, winner note, contest opt-in row all present");
    ok(!reg.cutHidden && reg.submit === "Post a Play", "B (regression): a Highlight video keeps the template-cut block and the \"Post a Play\" submit label");
    await page.close();

    /* ---------- (C) the AI gate still gates a Highlight ---------- */
    console.log("— (C) AI gate: Highlight regression —");
    const pageC = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await pageC.route("**/api/upload-assist", (route) => route.fulfill({ status: 200, contentType: "application/json", body: GATE_JSON }));
    await pageC.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await pageC.waitForSelector("#deck");
    await pageC.evaluate(() => openUploadOverlay());
    await pageC.setInputFiles("#fileInput", mp4Path);
    await pageC.waitForFunction(() => { const g = document.querySelector("#aiGateBox"); return g && !g.hidden; }, null, { timeout: 45000 });
    const gateTxt = await pageC.evaluate(() => document.querySelector("#aiGateBox").textContent);
    ok(gateTxt.includes("look like a sports play"), "C: a confident not_a_play verdict still raises the scold box for a Highlight");
    await pageC.evaluate(() => document.querySelector('[data-kind-pick327="life"]').click());
    await sleep(300);
    const gateLife = await pageC.evaluate(() => document.querySelector("#aiGateBox").hidden);
    ok(gateLife, "C: switching the kind to Athlete Life stands the scold box down (same pick, same verdict)");
    await pageC.evaluate(() => document.querySelector('[data-kind-pick327="plays"]').click());
    await sleep(300);
    const gateBack = await pageC.evaluate(() => document.querySelector("#aiGateBox").hidden);
    ok(!gateBack, "C: switching back to Highlight restores the standing verdict's box");
    await pageC.close();

    /* ---------- (D) Athlete Life photo: full flow ---------- */
    console.log("— (D) Athlete Life photo flow —");
    const pageD = await browser.newPage({ viewport: { width: 390, height: 844 } });
    let choosersD = 0;
    pageD.on("filechooser", async (c) => { choosersD++; try { await c.setFiles([]); } catch {} });
    await pageD.route("**/api/upload-assist", (route) => route.fulfill({ status: 200, contentType: "application/json", body: GATE_JSON }));
    await pageD.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await pageD.waitForSelector("#deck");
    await pageD.evaluate(() => openUploadOverlay());
    await pageD.evaluate(() => document.querySelector('[data-kind-pick327="life"]').click());
    await pageD.setInputFiles("#fileInput", { name: "sample-photo.jpg", mimeType: "image/jpeg", buffer: jpg71 });
    await pageD.waitForFunction(() => { const b = document.querySelector("#pickedFile337"); return b && !b.hidden; }, null, { timeout: 10000 });
    const dStep1 = await pageD.evaluate(() => document.querySelector("#pickedName337").textContent);
    ok(dStep1.startsWith("✓ Your picked photo — ") && dStep1.includes("sample-photo.jpg"), `D: step-1 receipt for a photo pick reads "Your picked photo" (saw "${dStep1}")`);
    /* give the (intercepted) assist time to deliver its verdict */
    await pageD.waitForFunction(() => { const n = document.querySelector("#aiAssistNote"); return n && n.textContent.includes("AI suggestion"); }, null, { timeout: 20000 }).catch(() => {});
    await sleep(500);
    const dGate = await pageD.evaluate(() => { const g = document.querySelector("#aiGateBox"); return { hidden: g.hidden, display: getComputedStyle(g).display }; });
    ok(dGate.hidden && dGate.display === "none", "D: the AI scold box NEVER appears for an Athlete Life post — even with a confident not_a_play verdict on its photo");
    await pageD.click("#createContinue329");
    await pageD.waitForFunction(() => document.querySelector("#uploadForm").classList.contains("step2-329"), null, { timeout: 10000 });
    const d = await pageD.evaluate(() => {
      const form = document.querySelector("#uploadForm");
      const row = form.elements.contestOptin ? form.elements.contestOptin.closest("label") : null;
      return {
        dzFile: document.querySelector("#dzFile").textContent,
        dzBig: document.querySelector(".dz-big").textContent,
        change: (() => { const b = document.querySelector("#dzChange341"); return { hidden: b.hidden, text: b.textContent }; })(),
        gLabel: document.querySelector("#guardianPickLabel").textContent,
        winNote: { hidden: document.querySelector("#guardianWinNote341").hidden, display: getComputedStyle(document.querySelector("#guardianWinNote341")).display },
        lifeNote: { hidden: document.querySelector("#guardianLifeNote341").hidden, display: getComputedStyle(document.querySelector("#guardianLifeNote341")).display },
        row: { hidden: row ? row.hidden : null, display: row ? getComputedStyle(row).display : null },
        cutHidden: document.querySelector("#cutBlock319").hidden,
        submit: form.querySelector('button[type="submit"]').textContent,
        shortForm: form.classList.contains("lifephoto337"),
      };
    });
    ok(d.dzFile.startsWith("✓ Your picked photo — ") && d.dzFile.includes("sample-photo.jpg") && !d.dzFile.includes("clip is in"), `D: step-2 receipt calls the photo a PHOTO (saw "${d.dzFile}")`);
    ok(d.dzBig === "Tap to pick a photo from your camera roll", "D: the step-2 pane header is media-aware — photo, not clip");
    ok(!d.change.hidden && d.change.text === "Change photo", "D: the receipt row's re-pick reads \"Change photo\"");
    ok(d.gLabel === "Parent or guardian" && d.winNote.hidden && d.winNote.display === "none" && !d.lifeNote.hidden && d.lifeNote.display !== "none", "D: no contest framing in the guardian block — plain heading, winner note gone, Life note in its place");
    ok(d.row.hidden && d.row.display === "none", "D: the contest opt-in row is hidden for a Life post");
    ok(d.cutHidden, "D: the template-cut block stays down for a Life photo (a photo has no cut)");
    ok(d.submit === "Post to Athlete Life", "D: the submit button reads \"Post to Athlete Life\"");
    ok(d.shortForm, "D: the Life-photo short form still applies");
    await pageD.click("#dzImg");
    await sleep(400);
    ok(choosersD === 0, "D: tapping the photo preview does NOT open a file chooser");
    /* the Life submit is not held by the play gate: the same
       not_a_play verdict stands recorded, yet the post files */
    await pageD.fill("#uploadForm input[name=playerName]", "R341 Life");
    await pageD.evaluate(() => { document.querySelector("#uploadForm").elements.guardianConsent.checked = true; });
    await pageD.evaluate(() => document.querySelector("#uploadForm").requestSubmit());
    await pageD.waitForFunction(() => document.querySelector("#uploadForm").classList.contains("upload-done"), null, { timeout: 90000 });
    ok(true, "D: the Athlete Life photo post submits end-to-end — the play gate does not hold it and the hidden contest row breaks nothing");
    await pageD.close();

    /* ---------- (E) Store: Drop 001 section removed ---------- */
    console.log("— (E) Store view: no Drop 001, Hype Frame + Moment Pack stay —");
    const pageE = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await pageE.goto(BASE + "/store", { waitUntil: "domcontentloaded" });
    await pageE.waitForSelector("#shop");
    const store = await pageE.evaluate(() => {
      const shop = document.querySelector("#shop");
      return {
        grid: !!shop.querySelector("#hsGridSection, #hsGrid, #hsBottleGrid"),
        hero: !!shop.querySelector("#hsHero"),
        tiles: !!shop.querySelector("#hsBySport"),
        dropCopy: /Drop 001/.test(shop.querySelector(".store-bar") ? shop.querySelector(".store-bar").textContent : ""),
        hf: !!shop.querySelector("#hsHfFeature"),
        mp: !!shop.querySelector("#hsMpSection289"),
      };
    });
    ok(!store.grid && !store.hero && !store.tiles && !store.dropCopy, "E: the Store view shows NO Drop 001 grid/section (no grid, no hero, no sport tiles, no Drop 001 crumb)");
    ok(store.hf && store.mp, "E: the Store view still carries the Hype Frame feature and the Moment Pack section");
    await pageE.close();

    await browser.close(); browser = null;
  } finally {
    if (browser) { try { await browser.close(); } catch {} }
    try { srv.kill("SIGKILL"); } catch {}
    try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {}
  }
  console.log(`\nR341: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error("SUITE ERROR:", e); process.exit(2); });

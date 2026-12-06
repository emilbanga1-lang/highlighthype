/* Round 313 (2026-12-04, Emil, from his three laptop photos
   of the live carousel — "the wording needs to be cleaned
   up, it overlaps with the video or images; it is too much
   space on the cards image"): the DESKTOP hero cleanup.
   Emil's laptop viewport is ~1280px; the defects live at
   that width, so every box below is measured at 1280, 1440
   AND 1920 (the hero itself stands ~747×352 at all three —
   the page container caps out).
   (1) SLIDES 1–2: the copy block stood at left:30px, inside
   the Prev arrow's circle (x 14–58, mid-height) — the arrow
   sat on the headline's second line ("YOUR HYPE." /
   "ON A HOODIE."). The block now stands at left:74px over
   the standing scrim gradient, clear of BOTH arrows.
   (2) SLIDE 2: the hoodie photo ran contain across the
   whole slide, so its rendered garment box (x ≈162–585 of
   747) ran underneath the copy — the sub-line printed over
   the garment's backdrop. The photo is confined to the
   slide's right 45% (still contain, the whole garment in
   frame); its box starts at x ≈411, clear of the copy
   (right edge ≈394).
   (3) SLIDE 1: the caption's box kissed the progress dots
   (its left edge ~1px inside the dots' right edge with a
   long title) — max-width 44% → 41% leaves it ~21px clear.
   (4) SLIDE 3: R311's fan shrink (330 → 240px) fixed the
   text collision but left the spread floating in empty
   slide. The fan grows back to 312px tall — at the hero's
   standing width its first piece lands at x ≈282, ~18px
   clear of the copy's right edge (264) — and the spread's
   internal no-overlap layout is unchanged. This supersedes
   R311's 240px value (test-r311's static converted →313).
   Mobile is untouched: every rule is #hd302Hero-scoped or
   in the ≥1024 block, and section D re-checks the phone
   hero's R311/R312 form.
   The fixture night is PINNED to 2026-12-02 (test-r299). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

let ok = 0, failed = 0;
const assert = (cond, msg) => { if (cond) { ok++; } else { failed++; console.log("  ✗ " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly");
const FIXTURE = path.join(NIGHTLY, "2026-12-02", "highlighthype.db");
assert(fs.existsSync(FIXTURE), "fixture: the 2026-12-02 nightly backup DB exists");

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r313-"));
fs.copyFileSync(FIXTURE, path.join(DATA_DIR, "highlighthype.db"));
fs.cpSync(path.join(NIGHTLY, "2026-12-02", "uploads"), path.join(DATA_DIR, "uploads"), { recursive: true });
const SHOTS = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r313-shots-"));

const PORT = 9013, BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r313-owner-token";

const server = spawn(process.execPath, ["server.js"], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT), DATA_DIR, OWNER_TOKEN: OWNER,
    SMTP_USER: "owner@example.com", SMTP_PASS: "x",
    HH_MAIL_CAPTURE: path.join(DATA_DIR, "mail.jsonl"),
    OPENAI_API_KEY: "", ANTHROPIC_API_KEY: "", AI_VISION_API_KEY: "",
    HH_NO_FFMPEG: "1", HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1",
    HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", (d) => (serverLog += d));
server.stderr.on("data", (d) => (serverLog += d));

const overlap = (a, b) => {
  const ox = Math.min(a.right, b.right) - Math.max(a.x, b.x);
  const oy = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
  return (ox > 0 && oy > 0) ? ox * oy : 0;
};

let browser = null;
try {
  for (let i = 0; i < 60; i++) { try { const h = await fetch(BASE + "/api/health"); if (h.ok) break; } catch { /* not up yet */ } await sleep(500); }

  /* ---------- A. statics ---------- */
  const home = await (await fetch(BASE + "/")).text();
  assert(home.includes('src="app.js?v=329"'), "A: app.js pin is v313");
  assert(home.includes('href="styles.css?v=329"'), "A: styles pin is v313");
  const cssSrc = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  assert(cssSrc.includes(".hd302-hero-body{position:absolute;left:74px;bottom:26px;max-width:57%}"), "A: the desktop copy block stands at left:74px (was 30px — inside the Prev arrow's circle)");
  assert(cssSrc.includes("#hd302Hero .hd307-zoom{left:auto;width:45%}"), "A: the hoodie photo is confined to the slide's right 45%");
  assert(cssSrc.includes(".hd307-zoom{object-fit:contain;transform:none}"), "A: the hoodie still runs contain — the whole garment in frame (the R309 rule stands)");
  assert(cssSrc.includes("height:min(312px,calc(100% - 24px))"), "A: the slide-3 fan is 312px tall (R311's 240px superseded →313)");
  assert(cssSrc.includes("max-width:41%;white-space:nowrap"), "A: the caption's max-width is 41% (was 44% — its box kissed the dots)");

  /* ---------- Chromium ---------- */
  const pw = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  browser = await pw.chromium.launch({ executablePath: path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell"), args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });

  /* Measure one slide while it is the SHOWN slide: every box
     is taken relative to that slide's own origin, arrows and
     dots included, so the numbers are the on-screen truth. */
  const measureSlide = (page, idx) => page.evaluate((i) => {
    const hero = document.querySelector("#hd302Hero");
    const slide = hero.querySelectorAll(".hd306-slide")[i];
    const sr = slide.getBoundingClientRect();
    const rel = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x - sr.x, y: r.y - sr.y, right: r.right - sr.x, bottom: r.bottom - sr.y, w: r.width, h: r.height }; };
    const out = { slide: { w: sr.width, h: sr.height },
      prev: rel(hero.querySelector(".hd306-prev")), next: rel(hero.querySelector(".hd306-next")), dots: rel(hero.querySelector(".hd306-dots")),
      kicker: rel(slide.querySelector(".hd306-kicker")), title: rel(slide.querySelector(".hd302-hero-title")),
      sub: rel(slide.querySelector(".hd302-hero-sub")), btn: rel(slide.querySelector(".hd302-hero-btn")),
      cap: rel(slide.querySelector(".hd302-hero-cap")) };
    const img = slide.querySelector("img.hd307-zoom");
    if (img) {
      out.hoodieEl = rel(img);
      const nw = img.naturalWidth, nh = img.naturalHeight;
      const sc = Math.min(out.hoodieEl.w / nw, out.hoodieEl.h / nh);
      const rw = nw * sc, rh = nh * sc;
      out.hoodieRendered = { x: out.hoodieEl.x + (out.hoodieEl.w - rw) / 2, y: out.hoodieEl.y + (out.hoodieEl.h - rh) / 2,
        right: out.hoodieEl.x + (out.hoodieEl.w + rw) / 2, bottom: out.hoodieEl.y + (out.hoodieEl.h + rh) / 2, w: rw, h: rh };
      out.hoodieFit = getComputedStyle(img).objectFit;
      out.hoodieNatural = { w: nw, h: nh };
    }
    const fan = slide.querySelector(".hd307-fan");
    if (fan) {
      out.fanBox = rel(fan);
      out.fanPieces = [...fan.querySelectorAll("figure")].map((f) => ({ ...rel(f.querySelector("img")), crown: f.classList.contains("hd307-crown") }));
    }
    return out;
  }, idx);

  const copyNames = ["kicker", "title", "sub", "btn"];
  const geomAt = async (page, w, shots) => {
    const tag = "W" + w;
    const heroBox = await page.evaluate(() => { const r = document.querySelector("#hd302Hero").getBoundingClientRect(); return { w: r.width, h: r.height }; });
    assert(heroBox.w > 700 && heroBox.h >= 340, tag + ": the desktop hero stands at its R302 size (" + Math.round(heroBox.w) + "×" + Math.round(heroBox.h) + ")");

    /* --- slide 1: the video --- */
    await page.evaluate(() => window.hd306Go(0));
    await sleep(900);
    const s1 = await measureSlide(page, 0);
    for (const n of copyNames) {
      if (!s1[n]) continue;
      assert(overlap(s1[n], s1.prev) === 0, tag + " S1: the " + n + " clears the Prev arrow (it sat on the headline's second line)");
      assert(overlap(s1[n], s1.next) === 0, tag + " S1: the " + n + " clears the Next arrow");
    }
    assert(!!s1.cap, tag + " S1: the caption is present");
    if (s1.cap) {
      assert(overlap(s1.cap, s1.dots) === 0, tag + " S1: the caption clears the progress dots (its box kissed their right edge)");
      assert(overlap(s1.cap, s1.next) === 0, tag + " S1: the caption clears the Next arrow");
      for (const n of ["title", "sub", "btn"]) assert(overlap(s1.cap, s1[n]) === 0, tag + " S1: the caption clears the " + n);
      assert(s1.cap.x - s1.dots.right >= 10, tag + " S1: the caption starts " + Math.round(s1.cap.x - s1.dots.right) + "px right of the dots");
    }
    if (shots) await page.screenshot({ path: path.join(SHOTS, "r313-1280-slide1.png") });

    /* --- slide 2: the hoodie --- */
    await page.evaluate(() => window.hd306Go(1));
    await sleep(900);
    await page.waitForFunction(() => { const img = document.querySelector("#hd302Hero img.hd307-zoom"); return img && img.naturalWidth > 0; }, null, { timeout: 15000 }).catch(() => {});
    const s2 = await measureSlide(page, 1);
    for (const n of copyNames) {
      if (!s2[n]) continue;
      assert(overlap(s2[n], s2.prev) === 0, tag + " S2: the " + n + " clears the Prev arrow (it clipped the O of ON A HOODIE.)");
      assert(overlap(s2[n], s2.next) === 0, tag + " S2: the " + n + " clears the Next arrow");
      if (s2.hoodieEl) assert(overlap(s2[n], s2.hoodieEl) === 0, tag + " S2: the " + n + " clears the hoodie photo's box");
      if (s2.hoodieRendered) assert(overlap(s2[n], s2.hoodieRendered) === 0, tag + " S2: the " + n + " clears the rendered garment (the sub-line ran underneath it)");
    }
    assert(s2.hoodieFit === "contain", tag + " S2: the hoodie still runs contain (fit \"" + s2.hoodieFit + "\")");
    if (s2.hoodieRendered && s2.hoodieNatural) {
      const want = s2.hoodieNatural.w / s2.hoodieNatural.h, got = s2.hoodieRendered.w / s2.hoodieRendered.h;
      assert(Math.abs(got - want) / want < 0.02, tag + " S2: the garment renders at its natural aspect (" + got.toFixed(3) + " vs " + want.toFixed(3) + ") — whole, unsqueezed");
      assert(s2.hoodieRendered.x >= -1 && s2.hoodieRendered.y >= -1 && s2.hoodieRendered.right <= s2.slide.w + 1 && s2.hoodieRendered.bottom <= s2.slide.h + 1,
        tag + " S2: the whole garment is inside the slide (rendered " + Math.round(s2.hoodieRendered.w) + "×" + Math.round(s2.hoodieRendered.h) + ")");
      assert(s2.hoodieRendered.x - s2.sub.right >= 10, tag + " S2: the garment starts " + Math.round(s2.hoodieRendered.x - s2.sub.right) + "px right of the copy column");
    }
    if (shots) await page.screenshot({ path: path.join(SHOTS, "r313-1280-slide2.png") });

    /* --- slide 3: the Moment Pack fan --- */
    await page.evaluate(() => window.hd306Go(2));
    await sleep(900);
    const s3 = await measureSlide(page, 2);
    assert(!!s3.fanBox && s3.fanBox.h >= 300, tag + " S3: the fan stands " + (s3.fanBox ? Math.round(s3.fanBox.h) : 0) + "px tall (R311: 240px — it floated in empty slide)");
    assert(s3.fanPieces && s3.fanPieces.length === 5, tag + " S3: the fan has five pieces");
    if (s3.fanPieces) {
      s3.fanPieces.forEach((it, i) => {
        assert(it.x >= -1 && it.y >= -1 && it.right <= s3.slide.w + 1 && it.bottom <= s3.slide.h + 1,
          tag + " S3: piece " + (i + 1) + (it.crown ? " (Crown)" : "") + " is fully inside the slide");
      });
      for (let i = 0; i < s3.fanPieces.length; i++) for (let j = i + 1; j < s3.fanPieces.length; j++) {
        assert(overlap(s3.fanPieces[i], s3.fanPieces[j]) <= 30, tag + " S3: pieces " + (i + 1) + " and " + (j + 1) + " keep the spread's no-overlap layout");
      }
      const crown = s3.fanPieces.find((it) => it.crown);
      assert(!!crown && crown.w >= 180, tag + " S3: the Crown slab is full-size (w " + (crown ? Math.round(crown.w) : 0) + "px, was 160px)");
      for (const n of copyNames) {
        if (!s3[n]) continue;
        assert(overlap(s3[n], s3.prev) === 0, tag + " S3: the " + n + " clears the Prev arrow (the R311 indent stands)");
        assert(overlap(s3[n], s3.next) === 0, tag + " S3: the " + n + " clears the Next arrow");
        s3.fanPieces.forEach((it, i) => assert(overlap(s3[n], it) === 0, tag + " S3: the " + n + " clears fan piece " + (i + 1)));
      }
      const first = s3.fanPieces.reduce((a, b) => (a.x < b.x ? a : b));
      assert(first.x - s3.sub.right >= 10, tag + " S3: the fan's first piece starts " + Math.round(first.x - s3.sub.right) + "px right of the copy (sub-line fully readable)");
    }
    if (shots) await page.screenshot({ path: path.join(SHOTS, "r313-1280-slide3.png") });
    await page.evaluate(() => window.hd306Go(0));
  };

  /* ---------- B/C/D-widths. the geometry at 1280 / 1440 / 1920 ---------- */
  for (const w of [1280, 1440, 1920]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log("  [pageerror:" + w + "]", String(e).slice(0, 200)));
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await sleep(2500);
    const landed = await page.evaluate(() => ({ feedOpen: feed189.open, slides: document.querySelectorAll("#hd302Hero .hd306-slide").length }));
    assert(landed.feedOpen === false && landed.slides === 3, "W" + w + ": arrival lands on the homepage with the 3-slide carousel");
    await geomAt(page, w, w === 1280);
    await ctx.close();
  }

  /* ---------- E. phone: the R311/R312 hero is untouched ---------- */
  const ctxE = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageE = await ctxE.newPage();
  await pageE.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(2500);
  const phoneE = await pageE.evaluate(() => {
    const hero = document.querySelector("#hm309Hero");
    const frame = hero.querySelector(".hm311-frame");
    const fr = frame.getBoundingClientRect();
    return { slides: hero.querySelectorAll(".hd306-slide").length,
      deskDisplay: getComputedStyle(document.querySelector(".home-desk302")).display,
      ratio: fr.width / fr.height };
  });
  assert(phoneE.slides === 0 && phoneE.deskDisplay === "none", "E1: the phone homepage is unchanged — no desktop carousel, the desk layout stood down");
  assert(Math.abs(phoneE.ratio - 1.6) < 0.03, "E1: the phone hero frame is still the R311 8/5 frame (ratio " + phoneE.ratio.toFixed(3) + ")");

  console.log(`test-r313: ${ok} passed, ${failed} failed`);
  console.log("shots: " + SHOTS);
  if (failed) { console.log(serverLog.slice(-800)); process.exitCode = 1; }
} catch (e) {
  failed++;
  console.log("  ✗ suite error:", String(e && e.message || e).slice(0, 300));
  console.log(serverLog.slice(-800));
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
  try { fs.rmSync(DATA_DIR, { recursive: true, force: true }); } catch { /* tmp litter is reaped by the OS */ }
}

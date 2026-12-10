/* Round 349 test — the Our Story page rebuilt to Emil's
   approved long-form design.
   The old short About page is replaced wholesale: a CREAM
   editorial hero (eyebrow, H1 "It started in the driveway.",
   the five origin paragraphs with the bold-italic thought,
   Nicholas's illustrated portrait with the three-part
   founder caption), the gold-bar quote band, the family
   section (dogs illustration), the wins paragraph, the
   driveway-grows section (Juliana's poster still), the
   full-bleed gold band, and the closing (four paragraphs,
   the gold sign-off, both CTAs, the core words, the credo).
   The three review edits stand guard as ABSENCE checks:
   no "Moments That Last" anywhere, no "secret from us"
   sentence, no "how a post works" mechanics copy — the
   short safety paragraph is the only safety copy. The top
   bar gains the desktop topnav in the R342 gallery pattern
   (Highlights · Our Story · Shop + Upload — NO "Hype of
   the Month" link, R343 stands), keeps the R343
   "← Back to home" link and the R177 ☰ menu, and the
   footer takes the gallery's signoff bar.
   Fixture note: the deploy trees are code-only — the two
   illustration binaries live in the hosting tree (they are
   production assets). This suite copies them into public/
   for the run so the render assertions (naturalWidth > 0)
   measure the real files, and removes them on exit.
   Juliana's still is play 51's own poster, served from the
   fixture's uploads like the site serves it.
   Blocks:
   - (A) Statics: the verbatim copy, the three edits'
     absence checks, the doors, the assets, the chrome.
   - (B) Fixture ground truth: play 51 + its poster.
   - (C) Desktop 1440: order, rendering, computed bands,
     CTA routing, no overflow; three captures.
   - (D) Phone 390: the same order stacked, ☰ chrome,
     rendering, no overflow; top capture.
   - (E) Homepage spot-check (the full homepage proof is
     the R348 suite, run separately on this tree).
   Fixture PIN: the 2026-12-04 nightly, as R342–R348.
   Run from the tree root: node tests/test-r349.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-04");
const HOSTING_PUBLIC = path.join(ROOT, "..", "highlighthype-hosting", "public");
const PORT = 9349;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r349-owner-token";
const SHOTS = path.join(ROOT, "shots-r349");
fs.mkdirSync(SHOTS, { recursive: true });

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
const normText = (s) => String(s || "").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();

async function main() {
  const about = fs.readFileSync(path.join(ROOT, "public", "about.html"), "utf8");
  const aboutN = normText(about);

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics —");
  ok(about.includes("<title>Our Story — HighlightHype</title>"), "A: page title stands (Our Story — HighlightHype)");
  ok(about.includes("<h1>It started in the driveway.</h1>"), "A: H1 verbatim, with the period");
  ok(aboutN.includes("It happened in the driveway. Just Nicholas, a basketball, and a hoop he'd been attacking all afternoon."), "A: hero paragraph 1 verbatim");
  ok(aboutN.includes("Then — finally — he did it. His first dunk."), "A: hero paragraph 2 verbatim");
  ok(aboutN.includes("And the second his feet hit the pavement, he had the thought every kid who's ever made a great play has had:"), "A: hero paragraph 3 verbatim");
  ok(about.includes('class="story-thought349">There was nobody here to see it.<'), "A: the bold-italic thought stands in its own treatment");
  ok(aboutN.includes('Not "that was cool." Not even "I did it." The play of his life — and its only witness was the driveway. But Nicholas took it one step further, the step that became all of this:'), "A: hero paragraph 5 verbatim");
  ok(about.includes('src="/about-nicholas.jpg?v=174"') && about.includes('class="story-cap-name349">Nicholas<') && about.includes("Founder of HighlightHype") && aboutN.includes("Nicholas — illustrated the same way HighlightHype turns any athlete's best frame into illustrated art."), "A: Nicholas portrait (the standing pin) + the three-part founder caption");
  ok(aboutN.includes("What if everyone could have seen that...") && aboutN.includes("and voted on how cool it was?"), "A: the quote band's two lines stand");
  ok(aboutN.includes("Post the play. Everybody watches. Everybody votes. That wasn't a business plan — it was a 9-year-old in a driveway, wishing his moment had an audience."), "A: the lead paragraph verbatim");
  ok(about.includes("<h2>So his family built it.</h2>"), "A: family H2 verbatim");
  ok(aboutN.includes("His dad stayed up late, writing it line by line. His mom became the creative eye — if it shines gold, she approved it. His sister Juliette made sure the girls got a board of their own. His cousin Nicole dreamed up turning a kid's best frame into illustrated art."), "A: the family credits paragraph verbatim");
  ok(aboutN.includes("And Benny and Fatuzzi, the family's Boston Terriers, held down the couch through all of it — the original audience for every driveway session, and still the toughest critics in the house."), "A: the dogs paragraph verbatim");
  ok(about.includes('src="/about-dogs.jpg?v=185"') && aboutN.includes("Benny and Fatuzzi — illustrated the same way, because in this house, everybody gets celebrated."), "A: dogs illustration (the standing pin) + its caption");
  ok(aboutN.includes("And not just the wins — all of it. The loss that stings for a week. The strikeout that teaches you more than the home run ever could. The comeback nobody saw coming. The underdog who refused to quit. Sports are emotional — that's exactly why they matter. Around here, the tears and the lessons count right alongside the trophies."), "A: the wins-and-losses paragraph verbatim");
  ok(about.includes("<h2>And then the driveway got bigger.</h2>"), "A: driveway-grows H2 verbatim");
  ok(aboutN.includes("A martial artist's montage. A softball catcher tagging out a runner sliding in at home. Plays from kids they'd never met — each one somebody's dunk in the driveway, except this time, people saw it. And voted on how cool it was. Exactly like he pictured."), "A: driveway-grows paragraph 1 verbatim");
  ok(about.includes('src="/uploads/poster-51.jpg"') && about.includes("<figcaption>Juliana at home plate</figcaption>"), "A: Juliana's still is play 51's own poster, captioned as specified");
  ok(aboutN.includes("Because every kid has that play. The diving catch, caught on one parent's phone and seen by almost no one. The buzzer-beater, buried in a camera roll by Monday morning. Those moments don't need a stadium. They just need somebody to see them — and say that was cool."), "A: driveway-grows paragraph 2 verbatim");
  ok(about.includes('class="story-band349"') && aboutN.includes("Every athlete deserves the hype."), "A: the gold band stands with its line");
  ok(aboutN.includes("HighlightHype is where young athletes post their best plays for the world to watch, cheer, and vote on — with one athlete crowned every month. And because a play is never just a play, you can mark what it was: a first-ever, a personal best, a comeback — even a great effort in a game you lost. Around here, the moment matters as much as the highlight."), "A: closing paragraph 1 verbatim");
  ok(aboutN.includes("Every play is reviewed by a real person before it goes live, and a parent or guardian is always in control. We built it that way because these are our kids too."), "A: the short safety paragraph stands — the page's only safety copy");
  ok(aboutN.includes("However you search for us — HighlightHype or Highlight Hype — this is home.") && aboutN.includes("Your kid's driveway moment is coming."), "A: closing paragraphs 3 + 4 verbatim");
  ok(about.includes('class="story-sign349">Your moment. Your hype.<') && about.includes("Athletes — Strength — Memories — Motivation") && about.includes("We believe every young athlete should be celebrated."), "A: the sign-off, the core words and the credo close the page");
  ok(about.includes('class="story-cta-gold349" href="https://highlighthype.com/#upload">Post a Play<') && about.includes('class="story-cta-ghost349" href="/highlights"'), "A: the CTAs — Post a Play rides the standing upload door, Watch Highlights routes to /highlights");
  ok(about.includes('class="about-home343" href="/">← Back to home<'), "A: the R343 Back to home link stands in the top bar");
  const topbar = about.slice(about.indexOf('class="about-topbar173"'), about.indexOf("<!-- Round 349: the cream hero -->"));
  ok(topbar.includes('class="story-topnav349"') && topbar.includes('href="/highlights">Highlights<') && topbar.includes('href="/our-story" aria-current="page">Our Story<') && topbar.includes('href="/store">Shop<') && topbar.includes('class="story-upload349" href="/#upload">Upload<'), "A: the desktop topnav stands — Highlights · Our Story · Shop + Upload");
  ok(!topbar.includes("Hype of the Month"), "A: NO \"Hype of the Month\" link in the header (R343 stands — the mockup's door is overridden)");
  ok(!about.includes("Moments That Last"), "A: EDIT 2 — the name \"Moments That Last\" appears nowhere");
  ok(!aboutN.includes("secret from us") && !aboutN.includes("Here is exactly how a post works") && !aboutN.includes("private share link"), "A: EDITS 1 + 3 — the mechanics paragraph and the \"secret from us\" sentence are gone entirely");
  ok(!/ages?\s*9\s*[–-]\s*17/i.test(about), "A: public copy never states an age range (the 9–17 rule)");
  ok(!about.includes("about-hero173") && !about.includes("about-mission173") && !about.includes("about-wrap173"), "A: the old short About build is fully replaced (no R173 layout classes stand)");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r349-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  /* The two illustration binaries are production assets in
     the hosting tree; the deploy tree is code-only. Copy
     them in for the run, remove them on exit. */
  const copied = [];
  for (const f of ["about-nicholas.jpg", "about-dogs.jpg"]) {
    const dest = path.join(ROOT, "public", f);
    if (!fs.existsSync(dest)) { fs.copyFileSync(path.join(HOSTING_PUBLIC, f), dest); copied.push(dest); }
  }
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r349@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  console.log(`    (server pid ${srv.pid})`);
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));

    /* ---------- (B) fixture ground truth ---------- */
    console.log("— (B) fixture ground truth —");
    const all0 = (await get("/api/highlights?division=all&sort=top")).json.highlights || [];
    const jul = all0.find((h) => h.id === 51);
    ok(!!jul && jul.title === "Caught stealing home!" && String(jul.poster_url || "").startsWith("/uploads/poster-51.jpg"), `B: play 51 is Juliana's "Caught stealing home!" and its poster is the still the page uses (saw ${jul && jul.poster_url})`);
    const storyGet = await get("/our-story");
    ok(storyGet.status === 200 && storyGet.body.includes("It started in the driveway."), "B: /our-story serves the rebuilt page");
    const aboutGet = await get("/about");
    ok(aboutGet.status === 200 && aboutGet.body.includes('class="story-hero349"'), "B: /about serves the same rebuilt page");

    const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
    const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
    const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
    browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });

    const sectionOrder = async (page) => page.evaluate(() => {
      const top = (el) => (el ? el.getBoundingClientRect().top + window.scrollY : -1);
      const byText = (sel, t) => [...document.querySelectorAll(sel)].find((e) => e.textContent.replace(/\s+/g, " ").trim().startsWith(t));
      return {
        hero: top(document.querySelector(".story-hero349")),
        quote: top(document.querySelector(".story-quote349")),
        lead: top(document.querySelector(".story-lead349")),
        famH2: top(byText("h2", "So his family built it.")),
        wins: top(byText("p", "And not just the wins")),
        bigH2: top(byText("h2", "And then the driveway got bigger.")),
        band: top(document.querySelector(".story-band349")),
        close: top(document.querySelector(".story-close349")),
        credo: top(document.querySelector(".story-credo349")),
      };
    });
    const inOrder = (o) => [o.hero, o.quote, o.lead, o.famH2, o.wins, o.bigH2, o.band, o.close, o.credo].every((v, i, a) => v > 0 && (i === 0 || v > a[i - 1]));

    /* ---------- (C) desktop ---------- */
    console.log("— (C) desktop 1440: order, rendering, bands, doors —");
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await page.goto(BASE + "/our-story", { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".story-hero349 h1", { timeout: 20000 });
    await page.waitForFunction(() => [...document.querySelectorAll(".story-hero349 img, .story-row349 img")].every((i) => i.complete), null, { timeout: 20000 }).catch(() => {});
    await page.evaluate(() => document.fonts.ready.then(() => true)).catch(() => {});
    await sleep(500);
    const ord = await sectionOrder(page);
    ok(inOrder(ord), `C: all sections stand in the design's order (hero ${Math.round(ord.hero)} → quote ${Math.round(ord.quote)} → family ${Math.round(ord.famH2)} → wins ${Math.round(ord.wins)} → bigger ${Math.round(ord.bigH2)} → band ${Math.round(ord.band)} → credo ${Math.round(ord.credo)})`);
    const desk = await page.evaluate(() => {
      const nw = (sel) => { const i = document.querySelector(sel); return i ? i.naturalWidth : 0; };
      const cs = (sel, prop) => { const e = document.querySelector(sel); return e ? getComputedStyle(e)[prop] : ""; };
      const nav = document.querySelector(".story-topnav349");
      const navR = nav ? nav.getBoundingClientRect() : { width: 0 };
      const headerText = document.querySelector(".about-topbar173").textContent.replace(/\s+/g, " ");
      const figR = document.querySelector(".story-hero-fig349").getBoundingClientRect();
      const headR = document.querySelector(".story-hero-head349").getBoundingClientRect();
      return {
        nicholas: nw('img[src*="about-nicholas"]'), dogs: nw('img[src*="about-dogs"]'), juliana: nw('img[src*="poster-51"]'),
        heroBg: cs(".story-hero349", "backgroundColor"), bandBg: cs(".story-band349", "backgroundColor"),
        h1: document.querySelector(".story-hero349 h1").textContent.trim(),
        navShown: navR.width > 0, headerHotM: headerText.includes("Hype of the Month"),
        backHref: document.querySelector(".about-home343").getAttribute("href"),
        postHref: document.querySelector(".story-cta-gold349").getAttribute("href"),
        watchHref: document.querySelector(".story-cta-ghost349").getAttribute("href"),
        figLeft: figR.left, headLeft: headR.left, figTop: figR.top, headTop: headR.top,
        heroPadL: getComputedStyle(document.querySelector(".story-hero349 .story-in349")).paddingLeft,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
      };
    });
    ok(desk.nicholas > 0 && desk.dogs > 0, `C: both illustrations render (nicholas naturalWidth ${desk.nicholas}, dogs ${desk.dogs})`);
    ok(desk.juliana > 0, `C: Juliana's still renders from the poster's own asset (naturalWidth ${desk.juliana})`);
    ok(desk.heroBg === "rgb(247, 241, 223)", `C: the hero is the cream section (bg ${desk.heroBg})`);
    ok(desk.bandBg === "rgb(212, 175, 55)", `C: the band is full gold (bg ${desk.bandBg})`);
    ok(desk.h1 === "It started in the driveway.", "C: the rendered H1 is verbatim");
    ok(desk.navShown && !desk.headerHotM, "C: the desktop topnav stands and the header carries NO \"Hype of the Month\" link");
    ok(desk.backHref === "/" && desk.postHref === "https://highlighthype.com/#upload" && desk.watchHref === "/highlights", "C: the doors — Back to home /, Post a Play the upload door, Watch Highlights /highlights");
    ok(desk.figLeft > desk.headLeft + 200, `C: the portrait stands in its own right column on desktop (fig left ${Math.round(desk.figLeft)} vs head left ${Math.round(desk.headLeft)})`);
    ok(desk.heroPadL === "20px" && Math.round(desk.headLeft) === 150, `C: the wrap's 20px inset stands inside the hero too (padL ${desk.heroPadL}, head at ${Math.round(desk.headLeft)})`);
    ok(!desk.overflow, "C: no horizontal overflow at 1440px");
    await page.screenshot({ path: path.join(SHOTS, "desktop-story-top-1440.png") });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.42));
    await sleep(450);
    await page.screenshot({ path: path.join(SHOTS, "desktop-story-mid-1440.png") });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await sleep(450);
    await page.screenshot({ path: path.join(SHOTS, "desktop-story-bottom-1440.png") });
    await page.click(".story-cta-ghost349");
    await page.waitForURL("**/highlights", { timeout: 15000 });
    await page.waitForSelector(".gal-tile342", { timeout: 20000 });
    ok(page.url().endsWith("/highlights"), "C: Watch Highlights routes to the gallery");
    await page.close();

    /* ---------- (D) phone ---------- */
    console.log("— (D) phone 390: the same order, stacked —");
    const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mob.goto(BASE + "/our-story", { waitUntil: "domcontentloaded" });
    await mob.waitForSelector(".story-hero349 h1", { timeout: 20000 });
    await mob.waitForFunction(() => [...document.querySelectorAll(".story-hero349 img, .story-row349 img")].every((i) => i.complete), null, { timeout: 20000 }).catch(() => {});
    await mob.evaluate(() => document.fonts.ready.then(() => true)).catch(() => {});
    await sleep(500);
    const ordM = await sectionOrder(mob);
    ok(inOrder(ordM), "D: all sections stand in the same order on the phone");
    const ph = await mob.evaluate(() => {
      const nw = (sel) => { const i = document.querySelector(sel); return i ? i.naturalWidth : 0; };
      const r = (sel) => document.querySelector(sel).getBoundingClientRect();
      const navCs = getComputedStyle(document.querySelector(".story-topnav349"));
      const btnCs = getComputedStyle(document.getElementById("aboutMenuBtn"));
      return {
        nicholas: nw('img[src*="about-nicholas"]'), dogs: nw('img[src*="about-dogs"]'), juliana: nw('img[src*="poster-51"]'),
        h1Top: r(".story-hero-head349").top + window.scrollY, figTop: r(".story-hero-fig349").top + window.scrollY, bodyTop: r(".story-hero-body349").top + window.scrollY,
        navDisplay: navCs.display, menuDisplay: btnCs.display,
        h1Left: r(".story-hero349 h1").left,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
      };
    });
    ok(ph.nicholas > 0 && ph.dogs > 0 && ph.juliana > 0, "D: all three images render on the phone");
    ok(ph.h1Top < ph.figTop && ph.figTop < ph.bodyTop, "D: the hero stacks head → portrait → story, the standing phone order");
    ok(ph.navDisplay === "none" && ph.menuDisplay !== "none", "D: the desktop topnav stands down and the ☰ chrome stands on the phone");
    ok(Math.round(ph.h1Left) === 20, `D: the wrap's 20px inset stands on the phone too (H1 at ${Math.round(ph.h1Left)})`);
    await mob.evaluate(() => window.scrollTo(0, 0));
    await sleep(300);
    await mob.screenshot({ path: path.join(SHOTS, "phone-story-top-390.png") });
    await mob.click("#aboutMenuBtn");
    await sleep(300);
    const menuOpen = await mob.evaluate(() => !document.getElementById("aboutNavMenu").hidden);
    ok(menuOpen, "D: the ☰ menu still opens on the phone");
    ok(!ph.overflow, "D: no horizontal overflow at 390px");
    await mob.close();

    /* ---------- (E) homepage spot-check ---------- */
    console.log("— (E) homepage spot-check —");
    const home = await get("/");
    ok(home.status === 200 && home.body.includes('src="app.js?v=348"'), "E: the homepage serves untouched at the R348 pins (the full homepage proof is the R348 suite)");
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill("SIGTERM");
    for (const f of copied) { try { fs.unlinkSync(f); } catch {} }
  }
  console.log(`\nR349: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });

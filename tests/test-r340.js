/* Round 340 test — nav tidy, merch order, and the upload
   preview cluster (Emil, 2026-12-08):
   - Nav: the Store (swag shop) link is gone from the menu
     (the footer never carried one); the Hype Frame doors —
     desktop bar + menu — read "Hype Frame - Rep the Hype"
     in the site's lime (--volt, #c8ff00, the + Post green).
     The Store VIEW itself still renders at /store.
   - Order: on My Plays and How It Works the Hype Frame
     card + Moment Pack block sit BELOW the view's main
     content (they are homepage sections ahead of the deck;
     showPanel relocates them while mine/how is active and
     restores them on any other panel). On the Store view
     the Hype Frame feature + Moment Pack section already
     sit below the Drop 001 grid — asserted, unchanged.
   - Item 4: the "Keep original sound" choice is REMOVED
     from the cut flow (chip + beat picker, both surfaces);
     the state is pinned to the standard audio plan and a
     full UI submit still completes with an empty beat.
   - Upload preview: the step-1 receipt shows a real still
     frame of the picked video (#pickedVideo340 replaces
     the R337 black ▶ box); the dropzone preview's hidden
     element stays hidden (the styles.css rule that showed
     the src-less img's "Your picked photo" alt under a
     video pick is fixed) and its labels follow the pick's
     kind; the cut preview binds the picked file, carries
     "Your picked clip", restarts under a newly picked
     template, describes the template in one line, and
     tap-toggles pause/play. The My Plays cut editor
     (shared wiring, saved-play media) still binds.
   Fixture PINNED to the 2026-12-02 nightly (the test-r299
   rule). Rig mirrors test-r339's env. Run from the tree
   root: node tests/test-r340.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9340;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r340-owner-token";
const DYANNA = "dyanna.n.rossini@gmail.com";
const DESC_CLUTCH = "Tight cut around your big moment, with your stakes line over the opening.";
const DESC_RIB = "The full play, then the big moment again in slow motion.";
const DESC_FIRST = "A title card first — like 'My First Home Run' — then the play, ending on the reaction.";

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
  ok(index.includes('src="app.js?v=340"') && index.includes('href="styles.css?v=340"'), "A: index.html pins app.js + styles at v340");
  ok(!index.includes("nav-swag") && !index.includes('href="/store"'), "A: no Store/Swag nav link ships in the markup (menu anchor removed; the footer never carried one; \"Swag Shop\" survives only in historical code comments)");
  ok(index.includes('id="menuHf125" class="nav-hf340"') && index.includes("📸 Hype Frame - Rep the Hype"), "A: the menu Hype Frame door carries the new label + the lime class");
  ok(index.includes('class="desk-nav-hf302 nav-hf340"') && index.includes(">Hype Frame - Rep the Hype</button>"), "A: the desktop-bar Hype Frame door carries the new label + the lime class");
  ok(css.includes("--volt:#c8ff00") && css.includes(".nav-menu button.nav-hf340{color:var(--volt)}") && css.includes(".desk-nav-hf302.nav-hf340{color:var(--volt)}"), "A: .nav-hf340 paints both doors with --volt (the + Post lime, #c8ff00)");
  ok(index.includes('id="pickedVideo340"') && !index.includes('id="pickedFrame337"'), "A: the receipt's still-frame video replaces the black ▶ box");
  ok(css.includes(".dz-preview video[hidden],.dz-preview img[hidden]{display:none}"), "A: the dropzone preview honors [hidden] again (the 'Your picked photo' bar fix)");
  ok(css.includes(".picked-video340") && css.includes(".cut-desc340") && css.includes(".cut-tapflash340"), "A: the receipt still, the template description line and the tap-flash styles ship");
  ok(appJs.includes("function merchRelocate340(") && appJs.includes('deck.after(shop, mp)'), "A: showPanel relocates the merch pair below the deck on mine/how");
  ok(appJs.includes(`clutch: "${DESC_CLUTCH}"`) && appJs.includes(`runitback: "${DESC_RIB}"`) && appJs.includes(`myfirst: "${DESC_FIRST}"`), "A: the three template descriptions ship word-for-word");
  /* R341 repair (spec-driven, the R340 precedent): the preview
     alt now reads off R341's ONE shared label source
     (pickedLabel341) instead of the inline ternary — same
     assertion, new shape. */
  ok(appJs.includes("flashTap340") && appJs.includes("pImg.alt = pickedLabel341(isVideo)"), "A: the tap toggle + media-aware preview labels ship (R341: via the shared pickedLabel341 source)");
  ok(appJs.includes('class="small cut-desc340"') && appJs.includes('class="cut-tapflash340"') && index.includes('class="small cut-desc340"') && index.includes('class="cut-tapflash340"'), "A: both cut surfaces (static upload block + generated My Plays editor markup) carry the description line + tap flash");
  ok(!index.includes("cut-orig319") && !index.includes("Keep original sound") && !index.includes("cut-beat-sel319"), "A (item 4): the sound choice ships nowhere in the upload markup — no Keep-original-sound chip, no beat picker");
  ok(!appJs.includes("cut-orig319") && !appJs.includes("cut-beat-sel319") && !appJs.includes("loadCutBeats319"), "A (item 4): the generated editor markup and the wiring carry no sound control either (beats loader gone)");
  ok(appJs.includes('st.beat = ""; st.original = true;'), "A (item 4): the cut state is pinned to the standard audio plan (original sound, no beat)");

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r340-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r340@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1",
    ANTHROPIC_API_KEY: "", OPENAI_API_KEY: "", STRIPE_SECRET_KEY: "", TWILIO_ACCOUNT_SID: "", TWILIO_AUTH_TOKEN: "", TWILIO_FROM_NUMBER: "" };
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
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#deck");

    /* ---------- (B) nav, live ---------- */
    console.log("— (B) nav —");
    const nav = await page.evaluate(() => {
      const menuLinks = [...document.querySelectorAll(".nav-menu a, .nav-menu button")];
      const hf = document.querySelector("#menuHf125"), desk = document.querySelector(".desk-nav-hf302");
      return {
        storeLinks: menuLinks.filter((el) => /swag|store/i.test(el.textContent)).length,
        menuHf: hf ? { text: hf.textContent.trim(), color: getComputedStyle(hf).color } : null,
        deskHf: desk ? { text: desk.textContent.trim(), color: getComputedStyle(desk).color } : null,
        footer: [...document.querySelectorAll(".foot-links263 a")].map((a) => a.textContent.trim()),
      };
    });
    ok(nav.storeLinks === 0, "B: no Store/Swag link renders anywhere in the nav menu");
    ok(nav.menuHf && nav.menuHf.text.includes("Hype Frame - Rep the Hype") && nav.menuHf.color === "rgb(200, 255, 0)", `B: the menu Hype Frame door reads "Hype Frame - Rep the Hype" in lime (got "${nav.menuHf && nav.menuHf.text}" / ${nav.menuHf && nav.menuHf.color})`);
    ok(nav.deskHf && nav.deskHf.text === "Hype Frame - Rep the Hype" && nav.deskHf.color === "rgb(200, 255, 0)", `B: the desktop-bar Hype Frame door reads "Hype Frame - Rep the Hype" in lime (got "${nav.deskHf && nav.deskHf.text}" / ${nav.deskHf && nav.deskHf.color})`);
    ok(!nav.footer.some((t) => /store|swag/i.test(t)), `B: the footer carries no Store link (links: ${nav.footer.join(", ")})`);

    /* ---------- (C) section order ---------- */
    console.log("— (C) section order —");
    for (const [panel, headSel] of [["mine", "#mine .sec-head"], ["how", "#how"]]) {
      const ord = await page.evaluate(([p, hs]) => {
        showPanel(p);
        const top = (sel) => { const el = document.querySelector(sel); return el ? el.getBoundingClientRect().top + window.scrollY : null; };
        const deck = document.getElementById("deck");
        return { head: top(hs), shop: top("#homeShop324"), mp: top("#homeMp326"), afterDeck: deck.nextElementSibling && deck.nextElementSibling.id };
      }, [panel, headSel]);
      ok(ord.afterDeck === "homeShop324" && ord.head != null && ord.shop > ord.head && ord.mp > ord.shop, `C: on ${panel} the Hype Frame card + Moment Pack block sit below the view's main content (head ${Math.round(ord.head)} < shop ${Math.round(ord.shop)} < pack ${Math.round(ord.mp)})`);
    }
    const restored = await page.evaluate(() => {
      showPanel("plays");
      const shop = document.getElementById("homeShop324"), deck = document.getElementById("deck");
      return (shop.compareDocumentPosition(deck) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    });
    ok(restored, "C: back on the plays panel the merch pair returns to its homepage spot ahead of the deck");
    await page.goto(BASE + "/store", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#shop");
    const storeOrd = await page.evaluate(() => {
      const pos = (a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
      /* R341 repair (spec-driven): R341 removed the Drop 001
         grid from the Store (Emil, 2026-12-09) — the R340
         order assert now reads: no grid at all, and the Hype
         Frame feature + Moment Pack are the store's content. */
      const grid = document.getElementById("hsGridSection"), hf = document.querySelector("#shop .hs-hf"), mp = document.getElementById("hsMpSection289");
      return { grid: !!grid, hf: !!hf, mp: !!mp, mpAfterHf: hf && mp ? pos(hf, mp) : false };
    });
    ok(!storeOrd.grid && storeOrd.hf && storeOrd.mp && storeOrd.mpAfterHf, "C: the Store view itself still renders — Drop 001 grid gone (R341), Hype Frame feature + Moment Pack remain, pack after frame");
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#deck");

    /* ---------- (D) upload: video pick ---------- */
    console.log("— (D) upload preview, video —");
    const mp4s = fs.readdirSync(path.join(NIGHTLY, "uploads")).filter((f) => f.endsWith("-stream.mp4")).map((f) => ({ f, s: fs.statSync(path.join(NIGHTLY, "uploads", f)).size })).sort((a, b) => a.s - b.s);
    await page.evaluate(() => openUploadOverlay());
    await page.setInputFiles("#fileInput", path.join(NIGHTLY, "uploads", mp4s[0].f));
    await page.waitForFunction(() => { const b = document.querySelector("#pickedFile337"); return b && !b.hidden; }, null, { timeout: 10000 });
    await page.waitForFunction(() => { const v = document.querySelector("#pickedVideo340"); return v && v.currentTime > 0; }, null, { timeout: 10000 }).catch(() => {});
    const rec = await page.evaluate(() => {
      const v = document.querySelector("#pickedVideo340"), img = document.querySelector("#pickedThumb337");
      return { vidVis: !v.hidden && v.getBoundingClientRect().width > 0, vidSrc: v.getAttribute("src") || "", vidT: v.currentTime, imgHidden: img.hidden,
        dzImgDisplay: getComputedStyle(document.querySelector("#dzImg")).display, dzImgAlt: document.querySelector("#dzImg").alt,
        cutSrc: document.querySelector(".cut-video319").getAttribute("src") || "", cutAria: document.querySelector(".cut-video319").getAttribute("aria-label"),
        desc: document.querySelector("#cutBlock319 .cut-desc340").textContent };
    });
    ok(rec.vidVis && rec.vidSrc.startsWith("blob:") && rec.vidT > 0, `D: the step-1 receipt is a still frame of the picked clip (video element on the pick's object URL, seeked to ${rec.vidT.toFixed(2)}s)`);
    ok(rec.imgHidden && rec.dzImgDisplay === "none" && rec.dzImgAlt === "Your picked clip", `D: no "Your picked photo" bar under a video pick — the hidden preview img stays hidden and its label follows the kind (alt "${rec.dzImgAlt}")`);
    ok(rec.cutSrc.startsWith("blob:") && rec.cutAria === "Your picked clip", "D: the step-2 cut preview binds the picked file and is labeled \"Your picked clip\"");
    const snd = await page.evaluate(() => {
      const block = document.querySelector("#cutBlock319");
      return { chip: !!block.querySelector(".cut-orig319"), picker: !!block.querySelector(".cut-beat-sel319"), text: block.textContent.includes("Keep original sound"), beatField: document.querySelector("#uploadForm").elements.cutBeat.value, fullChip: !!block.querySelector(".cut-full319") };
    });
    ok(!snd.chip && !snd.picker && !snd.text && snd.beatField === "" && snd.fullChip, "D (item 4): no sound control anywhere on the upload screen — and the full-clip chip (a length choice) survives; the beat field stands empty");
    ok(rec.desc === DESC_CLUTCH, "D: the description line opens on the Clutch text");

    /* ---------- (E) template switching + tap ---------- */
    console.log("— (E) template switching + tap —");
    await page.waitForFunction(() => { const v = document.querySelector(".cut-video319"); return v && Number.isFinite(v.duration) && v.duration > 0; }, null, { timeout: 20000 });
    await page.evaluate(() => document.querySelector('[data-cut-style319="runitback"]').click());
    await sleep(1100);
    const sw1 = await page.evaluate(() => { const v = document.querySelector(".cut-video319"); return { pressed: document.querySelector('[data-cut-style319="runitback"]').getAttribute("aria-pressed"), desc: document.querySelector("#cutBlock319 .cut-desc340").textContent, stakesHidden: document.querySelector("#cutBlock319 .cut-stakes-row319").hidden, paused: v.paused }; });
    ok(sw1.pressed === "true" && sw1.desc === DESC_RIB && sw1.stakesHidden && !sw1.paused, `E: Run It Back — selected state, description, stakes row away, and the preview RESTARTS playing (paused=${sw1.paused})`);
    await page.evaluate(() => document.querySelector('[data-cut-style319="myfirst"]').click());
    await sleep(300);
    const sw2 = await page.evaluate(() => ({ desc: document.querySelector("#cutBlock319 .cut-desc340").textContent, firstHidden: document.querySelector("#cutBlock319 .cut-first-row319").hidden }));
    ok(sw2.desc === DESC_FIRST && !sw2.firstHidden, "E: My First — description updates and the first-title row appears");
    await page.evaluate(() => document.querySelector('[data-cut-style319="clutch"]').click());
    await sleep(300);
    const sw3 = await page.evaluate(() => ({ desc: document.querySelector("#cutBlock319 .cut-desc340").textContent, stakesHidden: document.querySelector("#cutBlock319 .cut-stakes-row319").hidden }));
    ok(sw3.desc === DESC_CLUTCH && !sw3.stakesHidden, "E: Clutch — description updates and the stakes row returns");
    await page.waitForFunction(() => { const v = document.querySelector(".cut-video319"); return v && !v.paused; }, null, { timeout: 8000 });
    await page.evaluate(() => document.querySelector(".cut-video319").click());
    await sleep(250);
    const tap1 = await page.evaluate(() => { const v = document.querySelector(".cut-video319"); return { paused: v.paused, flash: document.querySelector("#cutBlock319 .cut-tapflash340").textContent }; });
    ok(tap1.paused && tap1.flash === "⏸", `E: a tap on the preview PAUSES it, with the pause glyph flash (flash "${tap1.flash}")`);
    await page.evaluate(() => document.querySelector(".cut-video319").click());
    await sleep(250);
    const tap2 = await page.evaluate(() => { const v = document.querySelector(".cut-video319"); return { paused: v.paused, flash: document.querySelector("#cutBlock319 .cut-tapflash340").textContent }; });
    ok(!tap2.paused && tap2.flash === "▶", "E: a second tap plays it again, with the play glyph flash");

    /* ---------- (F) upload: photo pick ---------- */
    console.log("— (F) upload preview, photo —");
    await page.evaluate(() => { if (window.resetDropzone) window.resetDropzone(); });
    const jpg71 = fs.readFileSync(path.join(NIGHTLY, "uploads", "poster-71.jpg"));
    await page.setInputFiles("#fileInput", { name: "dinner.jpg", mimeType: "image/jpeg", buffer: jpg71 });
    await page.waitForFunction(() => { const b = document.querySelector("#pickedFile337"); return b && !b.hidden; }, null, { timeout: 10000 });
    const ph = await page.evaluate(() => {
      const img = document.querySelector("#pickedThumb337"), v = document.querySelector("#pickedVideo340");
      return { imgVis: !img.hidden && img.getBoundingClientRect().width > 0, imgAlt: img.alt, imgSrc: img.getAttribute("src") || "", vidHidden: v.hidden, dzImgAlt: document.querySelector("#dzImg").alt, dzImgDisplay: getComputedStyle(document.querySelector("#dzImg")).display };
    });
    ok(ph.imgVis && ph.imgSrc.startsWith("blob:") && ph.imgAlt === "Your picked photo" && ph.vidHidden, "F: a picked photo shows the photo itself as the receipt thumbnail, labeled \"Your picked photo\"");
    ok(ph.dzImgAlt === "Your picked photo" && ph.dzImgDisplay !== "none", "F: the dropzone preview's photo label is right for a photo (and the photo renders)");

    /* ---------- (G) My Plays cut editor still binds ---------- */
    console.log("— (G) My Plays cut editor —");
    await page.evaluate(() => { closeUploadOverlay(); showPanel("mine"); });
    await page.fill("#mineEmail", DYANNA);
    await page.evaluate(() => document.querySelector("#mineFind").requestSubmit());
    await page.waitForSelector('button[onclick^="openCutEditor319(71"]', { timeout: 20000 });
    await page.evaluate(() => document.querySelector('button[onclick^="openCutEditor319(71"]').click());
    await page.waitForFunction(() => { const v = document.querySelector("#cutEditor319-71 .cut-video319"); return v && v.getAttribute("src"); }, null, { timeout: 15000 });
    const ed = await page.evaluate(() => {
      const box = document.querySelector("#cutEditor319-71");
      const v = box.querySelector(".cut-video319");
      return { src: v.getAttribute("src") || "", desc: box.querySelector(".cut-desc340") ? box.querySelector(".cut-desc340").textContent : null, flash: !!box.querySelector(".cut-tapflash340") };
    });
    ok(ed.src.includes("uploads/") && ed.src.endsWith(".mp4"), `G: the My Plays editor still binds the saved play's media (${ed.src.split("/").pop()})`);
    ok(ed.desc === DESC_CLUTCH && ed.flash, "G: the My Plays editor carries the description line + tap flash");
    await page.evaluate(() => document.querySelector('#cutEditor319-71 [data-cut-style319="runitback"]').click());
    await sleep(200);
    const edDesc = await page.evaluate(() => document.querySelector("#cutEditor319-71 .cut-desc340").textContent);
    ok(edDesc === DESC_RIB, "G: switching styles in the My Plays editor updates its description line too");
    const edSnd = await page.evaluate(() => { const box = document.querySelector("#cutEditor319-71"); return { chip: !!box.querySelector(".cut-orig319"), picker: !!box.querySelector(".cut-beat-sel319") }; });
    ok(!edSnd.chip && !edSnd.picker, "G (item 4): the My Plays editor carries no sound control either");

    /* ---------- (H) item 4: the flow still completes ---------- */
    console.log("— (H) full submit, standard audio plan —");
    await page.evaluate(() => openUploadOverlay());
    await page.evaluate(() => { if (window.resetDropzone) window.resetDropzone(); setKindPick327("plays"); });
    await page.setInputFiles("#fileInput", path.join(NIGHTLY, "uploads", mp4s[0].f));
    await page.waitForFunction(() => { const b = document.querySelector("#createContinue329"); return b && !b.hidden; }, null, { timeout: 10000 });
    await page.click("#createContinue329");
    await page.waitForFunction(() => document.querySelector("#uploadForm").classList.contains("step2-329"), null, { timeout: 10000 });
    await page.fill("#uploadForm input[name=playerName]", "R340 Flow");
    await page.evaluate(() => {
      const form = document.querySelector("#uploadForm");
      form.elements.sport.value = "baseball";
      form.elements.notifyEmail.value = "r340flow@example.com";
      form.elements.guardianConsent.checked = true;
      form.elements.title.value = "R340 Standard Plan Play";
    });
    await page.evaluate(() => document.querySelector("#uploadForm").requestSubmit());
    await page.waitForFunction(() => document.querySelector("#uploadForm").classList.contains("upload-done"), null, { timeout: 90000 });
    ok(true, "H (item 4): a full UI submit completes with no sound choice anywhere in the flow");
    const lk = await get(`/api/athletes/lookup?email=${encodeURIComponent("r340flow@example.com")}`);
    const play = ((lk.json && lk.json.plays) || [])[0] || {};
    ok(play.cut && play.cut.template === "clutch" && play.cut.status === "queued" && !play.cut.beat, `H (item 4): the stored cut request is the standard plan — Clutch, queued, no beat (saw ${JSON.stringify(play.cut || null)})`);

    await browser.close(); browser = null;
  } finally {
    if (browser) { try { await browser.close(); } catch {} }
    try { srv.kill("SIGKILL"); } catch {}
    try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {}
  }
  console.log(`\nR340: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error("SUITE ERROR:", e); process.exit(2); });

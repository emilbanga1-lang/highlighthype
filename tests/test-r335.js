/* Round 335 test — Hype of the Month refinements (Emil,
   2026-12-06):
   (1) TIE-AWARE RANKS. The contest ranks by votes with
   standard competition ranking; entries tied on votes
   SHARE the rank and the badge reads T-n (December's
   real 2–2 → T-1 on both); a sole leader keeps #1.
   Asserted as: the rank helper across vote patterns
   (sole leader, two-way tie at top, tie below the top,
   three-way tie), the badge text in the rendered card
   (both hosts), the standings rows carrying the same
   ranks, and the standings view's tie line, verbatim:
   "Tied entries share the rank. The month's winner is
   crowned from the top plays when the month ends."
   (2) DECOUPLED STILLS. A guarded migration (the Round
   332 pattern) re-grabs a play's POSTER IMAGE at a
   curated time WITHOUT moving poster_time: play 81's
   still from 20.5s (poster_time stays 3.3), play 79's
   from 9.6s (poster_time stays 6.872). Play 79 is
   fixture-native (the pinned nightly's own row stands
   at 6.872 via r227time, media + poster on disk), so
   the plain-fixture boot is a REAL fire; play 81 is
   synthetic in the Round 332 end state (the test-r332
   clone shape). Guards: a play standing at any other
   poster_time is never stomped (cases C and D); a
   settled marker makes the second boot a strict no-op;
   the outgoing poster is preserved
   (poster-<id>-prestill335.jpg); the poster-time
   records are byte-untouched.
   (3) The card footer link reads "View {Month}
   standings →" (both hosts), same standings door.
   (4) The invitation line is Emil's verbatim text on
   all three surfaces that carry it: "Watch the plays
   and vote for your favorite. The play with the most
   votes earns a homepage feature and HighlightHype
   swag." (phone card, desktop card, play detail).
   Badge geometry is MEASURED at 390px: T-1 is wider
   than #1 — the badge (top-left on the still) must
   stay clear of the play affordance (bottom-right).
   Fixture PINNED to the 2026-12-02 nightly. Rig: the
   test-r332/r333 shape (server from THIS tree, DATA_DIR
   = a copy of the nightly, pipeline stages off, keys
   blanked, OWNER_TOKEN set, mail captured).
   Run from the tree root:  node tests/test-r335.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { spawn, execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9335;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r335-owner-token";
const PURPOSE = "Watch the plays and vote for your favorite. The play with the most votes earns a homepage feature and HighlightHype swag.";
const OLD_PURPOSE = "Most votes this month wins — the winner is featured on the homepage and gets free HighlightHype swag.";
const TIE_LINE = "Tied entries share the rank. The month's winner is crowned from the top plays when the month ends.";
const SPECS = [
  { playId: 81, fromPosterTime: 3.3, stillTime: 20.5 },
  { playId: 79, fromPosterTime: 6.872, stillTime: 9.6 },
];
const MEDIA81 = "r335-81-enhanced-upscaled.mp4";

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function get(p, token) {
  return new Promise((resolve, reject) => {
    const req = http.request(BASE + p, { method: "GET", headers: token ? { "x-owner-token": token } : {} }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString("utf8") }));
    });
    req.on("error", reject); req.end();
  });
}
const run = (bin, args) => new Promise((resolve) => execFile(bin, args, { maxBuffer: 32 * 1024 * 1024 }, (err, stdout, stderr) => resolve({ err, stdout: String(stdout || ""), stderr: String(stderr || "") })));
async function grabFrame(file, t, out) {
  const r = await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", String(t), "-i", file, "-frames:v", "1", "-q:v", "3", "-y", out]);
  return !r.err && fs.existsSync(out);
}
async function ssim(a, b) {
  const pr = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", a]);
  const dims = (pr.stdout.trim().split(",").map(Number) || []);
  if (!(dims[0] > 0 && dims[1] > 0)) return 0;
  const r = await run("ffmpeg", ["-hide_banner", "-i", a, "-i", b, "-filter_complex", `[1:v]scale=${dims[0]}:${dims[1]}[b];[0:v][b]ssim`, "-f", "null", "-"]);
  const m = r.stderr.match(/All:([\d.]+)/); return m ? parseFloat(m[1]) : 0;
}
const sha = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const sigOf = (file) => { const st = fs.statSync(file); return `${st.size}-${Math.round(st.mtimeMs)}`; };
function effPosterTime(ej) {
  const ct = ej && ej.r209 ? Number(ej.r209.chosenTime) : NaN;
  if (Number.isFinite(ct) && ct > 0) return ct;
  const t227 = ej && ej.r227time ? Number(ej.r227time.t) : NaN;
  if (Number.isFinite(t227) && t227 > 0) return t227;
  return null;
}
function bootServer(dataDir, tmpRoot) {
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, OWNER_TOKEN: OWNER,
    SMTP_USER: "r335@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    ANTHROPIC_API_KEY: "", OPENAI_API_KEY: "", ELEVENLABS_API_KEY: "", RUNWAYML_API_SECRET: "", RUNWAY_API_KEY: "", PEXELS_API_KEY: "",
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; srv.stdout.on("data", (d) => { log += d; }); srv.stderr.on("data", (d) => { log += d; });
  console.log(`    (server pid ${srv.pid})`);
  return { srv, log: () => log };
}
async function killServer(srv) {
  if (!srv || srv.exitCode !== null) return;
  const pid = srv.pid;
  try { srv.kill("SIGKILL"); } catch {}
  await new Promise((r) => { srv.once("exit", r); setTimeout(r, 5000); });
  console.log(`    (server pid ${pid} killed)`);
}
async function waitUp(log) {
  for (let i = 0; i < 90; i++) { try { const r = await get("/api/highlights"); if (r.status === 200) return true; } catch {} await sleep(500); }
  throw new Error("server did not come up. Log tail:\n" + log().slice(-2500));
}
async function waitForLog(log, needle, ms = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (log().includes(needle)) return true; await sleep(500); }
  return false;
}
async function payload() { const r = await get("/api/highlights?division=all"); return (JSON.parse(r.body).highlights || []); }
function freshCopy(tag) {
  const tmp = fs.mkdtempSync(path.join(ROOT, "..", `.hh-r335-${tag}-`));
  const dataDir = path.join(tmp, "data");
  fs.cpSync(NIGHTLY, dataDir, { recursive: true });
  return { tmp, dataDir };
}
function readRow(dataDir, id) {
  const dbPath = path.join(dataDir, "highlighthype.db");
  const attempt = (readOnly) => {
    const db = new DatabaseSync(dbPath, readOnly ? { readOnly: true } : {});
    try {
      const r = db.prepare("SELECT enhance_json FROM highlights WHERE id=?").get(id);
      if (!r) return null;
      let ej = {}; try { ej = JSON.parse(r.enhance_json || "{}") || {}; } catch {}
      return { ej, raw: r.enhance_json };
    } finally { db.close(); }
  };
  try { return attempt(true); } catch (e) {
    /* A SIGKILLed server leaves a hot journal behind; a
       read-only open cannot roll it back (the failure
       surfaces at the first query, not the open).
       Disposable copies reopen read-write so recovery can
       run — never the pristine nightly. */
    if (dataDir === NIGHTLY) throw e;
    return attempt(false);
  }
}
/* The synthetic play 81 in its Round 332 END state: play
   51's row cloned (settled stage stamps ride along), the
   r209 record the R332 re-pick left (chosenTime 3.3), the
   r227time record still carrying the original pick. */
function insertPlay81(dataDir, ej) {
  const db = new DatabaseSync(path.join(dataDir, "highlighthype.db"));
  const src = db.prepare("SELECT * FROM highlights WHERE id=51").get();
  const row = { ...src, id: 81, title: "Jaxon's Inside-the-Park Home Run", player_name: "Jaxon B",
    media_url: `/uploads/${MEDIA81}`, stream_url: "", poster_url: `/uploads/poster-81.jpg`,
    media_hash: null, status: "approved", enhance_json: JSON.stringify(ej) };
  const cols = Object.keys(src);
  db.prepare(`INSERT INTO highlights (${cols.join(",")}) VALUES (${cols.map((c) => "@" + c).join(",")})`).run(row);
  db.close();
}
const R209_R332_END = { at: "2026-12-06T21:04:00.000Z", origin: "repick-r332", status: "poster", chosenTime: 3.3, method: "repick", supersedes: { chosenTime: 20.617, origin: "backfill" } };
async function makeMedia81(dataDir, posterAt) {
  const upDir = path.join(dataDir, "uploads");
  const mediaAbs = path.join(upDir, MEDIA81);
  const r = await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=duration=30:size=640x360:rate=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-y", mediaAbs]);
  if (r.err) throw new Error("synthetic media generation failed: " + r.stderr.slice(-300));
  const posterAbs = path.join(upDir, "poster-81.jpg");
  if (!(await grabFrame(mediaAbs, posterAt, posterAbs))) throw new Error("synthetic poster grab failed");
  return { upDir, mediaAbs, posterAbs };
}
async function launchBrowser() {
  const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
  const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
  const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
  return chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
}

async function main() {
  if (!fs.existsSync(path.join(NIGHTLY, "highlighthype.db"))) throw new Error("pinned nightly missing: " + NIGHTLY);

  /* ---------- statics ---------- */
  console.log("— statics —");
  const serverSrc = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const indexSrc = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  ok(indexSrc.includes("styles.css?v=335") && indexSrc.includes("app.js?v=335"), "pins are v335");
  ok(serverSrc.includes("{ playId: 81, fromPosterTime: 3.3, stillTime: 20.5, afterR332: true }") && serverSrc.includes("{ playId: 79, fromPosterTime: 6.872, stillTime: 9.6 }"), "server carries both R335_STILL_SPECS entries (81: 3.3 → still 20.5, gated on the settled R332 re-pick; 79: 6.872 → still 9.6)");
  ok(serverSrc.includes("still-r335") && serverSrc.includes("prestill335") && serverSrc.includes("r335ApplyStills335()"), "server carries the still migration, its origin marker, its poster preservation and the boot call");
  ok(appSrc.includes("function contestRanks335") && appSrc.includes("function hotmBadge335"), "app carries the tie-aware rank helper + badge formatter");
  ok((appSrc.match(/View \$\{esc\(homeMonthName326\(\)\)\} standings →/g) || []).length === 2, "both card builders carry the standings link label");
  ok(!appSrc.includes("View All ${entries.length}"), "the counted View All label is gone from app.js");
  ok((appSrc.split(PURPOSE).length - 1) === 2 && (indexSrc.split(PURPOSE).length - 1) === 1, "the verbatim invitation line stands on all three surfaces (2 in app.js, 1 in index.html)");
  ok(!appSrc.includes(OLD_PURPOSE) && !indexSrc.includes(OLD_PURPOSE), "the old invitation line is gone everywhere");
  ok(indexSrc.includes('id="monthTieNote335"') && indexSrc.includes(TIE_LINE), "the standings view carries the tie note element with the verbatim line");

  /* ---------- fixture truth ---------- */
  console.log("— fixture truth (pristine pinned nightly) —");
  const fx79 = readRow(NIGHTLY, 79);
  ok(!!fx79 && effPosterTime(fx79.ej) === 6.872, "fixture truth: play 79 stands at poster_time 6.872 (the migration's from-state)");
  ok(!readRow(NIGHTLY, 81), "fixture truth: the pinned nightly has no play 81");
  const fxMedia79 = path.join(NIGHTLY, "uploads", "1796142527847-679c971958b3-enhanced-upscaled-reframed.mp4");
  ok(fs.existsSync(fxMedia79) && fs.existsSync(path.join(NIGHTLY, "uploads", "poster-79.jpg")), "fixture truth: play 79's media + poster are on disk");
  const dur79 = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", fxMedia79]);
  ok(parseFloat(dur79.stdout) > 10.5, `fixture truth: play 79's media runs past the 9.6s still (${parseFloat(dur79.stdout).toFixed(1)}s)`);

  /* ---------- (A) plain fixture: play 79 fires for real; UI drives ride this boot ---------- */
  console.log("— (A) plain fixture boot: the play-79 fire + the browser drives —");
  {
    const { tmp, dataDir } = freshCopy("a");
    const upDir = path.join(dataDir, "uploads");
    const poster79 = path.join(upDir, "poster-79.jpg");
    const media79 = path.join(upDir, "1796142527847-679c971958b3-enhanced-upscaled-reframed.mp4");
    const ref96 = path.join(tmp, "ref-9.6.jpg"), ref6872 = path.join(tmp, "ref-6.872.jpg");
    await grabFrame(media79, 9.6, ref96); await grabFrame(media79, 6.872, ref6872);
    const fxSig79 = sigOf(path.join(NIGHTLY, "uploads", "poster-79.jpg"));
    const { srv, log } = bootServer(dataDir, tmp);
    let snapSig = null, snapGrabbedAt = null;
    try {
      await waitUp(log);
      ok(await waitForLog(log, "[r335] play 79: poster still re-grabbed at 9.6s"), "A: the migration fires on the fixture's own play 79");
      ok(await waitForLog(log, "[r335] play 81: not found — decoupled still skipped", 30000), "A: play 81 logs its not-found skip");
      const p79 = (await payload()).find((h) => h.id === 79);
      ok(p79 && p79.poster_time === 6.872, `A: play 79's poster_time is unchanged in the payload (${p79 && p79.poster_time})`);
      ok(sigOf(poster79) !== fxSig79, "A: poster-79.jpg was rewritten (its sig moved, so the Round 232 ?v= token moves with it)");
      const sNew = await ssim(poster79, ref96), sOld = await ssim(poster79, ref6872);
      ok(sNew >= 0.9, `A: the new poster pixel-matches the 9.6s frame (SSIM ${sNew.toFixed(3)} ≥ 0.9)`);
      ok(sOld < 0.9, `A: the new poster is NOT the old 6.872s frame (SSIM ${sOld.toFixed(3)} < 0.9)`);
      const preserved = path.join(upDir, "poster-79-prestill335.jpg");
      ok(fs.existsSync(preserved), "A: the outgoing poster is preserved (poster-79-prestill335.jpg)");
      if (fs.existsSync(preserved)) { const sPre = await ssim(preserved, ref6872); ok(sPre >= 0.9, `A: the preserved poster is the outgoing 6.872s frame (SSIM ${sPre.toFixed(3)} ≥ 0.9)`); }

      /* ----- browser drives on this boot ----- */
      const browser = await launchBrowser();
      try {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
        await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
        await page.waitForFunction(() => typeof contestRanks335 === "function" && typeof CONTEST !== "undefined" && CONTEST.period === "2026-12" && !!document.querySelector("#homeLbRows230 .hlb333-feat"), null, { timeout: 60000 });

        const unit = await page.evaluate(() => {
          const P = (votes) => votes.map((v, i) => ({ id: 900 + i, voteCount: v }));
          return {
            ranks: {
              sole: contestRanks335(P([5, 3, 1])), tieTop: contestRanks335(P([2, 2])), tieBelow: contestRanks335(P([5, 3, 3, 1])),
              threeWay: contestRanks335(P([4, 4, 4, 2])), allTied: contestRanks335(P([3, 3, 3])), single: contestRanks335(P([7])), empty: contestRanks335([]),
            },
          };
        });
        const R = (arr) => arr.map((r) => (r.tied ? "T-" : "#") + r.rank).join(",");
        ok(R(unit.ranks.sole) === "#1,#2,#3", `(1) rank helper: a sole leader ranks #1,#2,#3 (${R(unit.ranks.sole)})`);
        ok(R(unit.ranks.tieTop) === "T-1,T-1", `(1) rank helper: a two-way tie at the top shares T-1 (${R(unit.ranks.tieTop)})`);
        ok(R(unit.ranks.tieBelow) === "#1,T-2,T-2,#4", `(1) rank helper: a tie below the top shares T-2 and the next rank skips to 4 (${R(unit.ranks.tieBelow)})`);
        ok(R(unit.ranks.threeWay) === "T-1,T-1,T-1,#4", `(1) rank helper: a three-way tie shares T-1, next is 4 (${R(unit.ranks.threeWay)})`);
        ok(R(unit.ranks.allTied) === "T-1,T-1,T-1" && R(unit.ranks.single) === "#1" && unit.ranks.empty.length === 0, "(1) rank helper: all-tied, single and empty lists behave");

        const drives = await page.evaluate((PURPOSE) => {
          const byId = (id) => ALL_PLAYS.find((p) => p.id === id) || {};
          const mk = (id, v) => ({ ...byId(id), voteCount: v, hasVoted: false });
          const badges = (html, cls) => [...html.matchAll(new RegExp(cls + "[^>]*>([^<]+)<", "g"))].map((m) => m[1]);
          const out = {};
          const sets = {
            solePair: [mk(79, 7), mk(71, 2)], tiePair: [mk(79, 2), mk(71, 2)],
            soleSwipe: [mk(79, 5), mk(71, 3), mk(66, 1)], tieBelowSwipe: [mk(79, 5), mk(71, 3), mk(66, 3), mk(51, 1)],
            threeWaySwipe: [mk(79, 4), mk(71, 4), mk(66, 4), mk(51, 2)],
          };
          for (const [k, entries] of Object.entries(sets)) {
            out[k + "Phone"] = badges(homeHotmHtml333(entries), "hlb333-badge");
            out[k + "Desk"] = badges(hd333HotmHtml(entries), "hd333-badge");
          }
          out.featBadgeCount = (homeHotmHtml333([mk(79, 1)]).match(/hlb333-badge/g) || []).length;
          out.pairLink = (homeHotmHtml333(sets.tiePair).match(/hlb333-viewall[^>]*>([^<]+)</) || [])[1] || "";
          out.deskLink = (hd333HotmHtml(sets.tiePair).match(/hd333-viewall[^>]*>([^<]+)</) || [])[1] || "";
          const p79 = byId(79), e79 = (CONTEST.entries || []).find((e) => e.id === 79) || { ...p79, voteCount: 1 };
          try { out.detailPurpose = watchHtml107(p79, e79, CONTEST.period).includes(PURPOSE); } catch (err) { out.detailPurpose = "threw: " + err.message; }
          try { out.deskPurpose = hd302LbHtml({ hidden: true, badge: "", note: "" }, [mk(79, 1)], null).includes(PURPOSE); } catch (err) { out.deskPurpose = "threw: " + err.message; }
          return out;
        }, PURPOSE);
        const J = (a) => (a || []).join(",");
        ok(J(drives.solePairPhone) === "#1,#2" && J(drives.solePairDesk) === "#1,#2", "(1) card badges: a sole leader keeps #1/#2 on both hosts");
        ok(J(drives.tiePairPhone) === "T-1,T-1" && J(drives.tiePairDesk) === "T-1,T-1", "(1) card badges: December's 2–2 reads T-1 on both cards, both hosts");
        ok(J(drives.soleSwipePhone) === "#1,#2,#3", "(1) card badges: distinct votes rank in order (swipe)");
        ok(J(drives.tieBelowSwipePhone) === "#1,T-2,T-2,#4" && J(drives.tieBelowSwipeDesk) === "#1,T-2,T-2,#4", "(1) card badges: a tie below the top shares T-2 on both hosts");
        ok(J(drives.threeWaySwipePhone) === "T-1,T-1,T-1,#4", "(1) card badges: a three-way tie shares T-1");
        ok(drives.featBadgeCount === 0, "(1) the featured (single-entry) card stays badgeless");
        ok(drives.pairLink === "View December standings →" && drives.deskLink === "View December standings →", `(3) the footer link reads "View December standings →" on both hosts ("${drives.pairLink}")`);
        ok(drives.detailPurpose === true, "(4) the play detail carries the verbatim invitation line");
        ok(drives.deskPurpose === true, "(4) the desktop card head carries the verbatim invitation line");

        /* Live DOM: the phone card's purpose + the tie geometry. */
        const live = await page.evaluate(() => {
          const byId = (id) => ALL_PLAYS.find((p) => p.id === id) || {};
          const mk = (id, v) => ({ ...byId(id), voteCount: v, hasVoted: false });
          CONTEST.entries = [mk(79, 2), mk(71, 2)];
          renderHomeLb230();
          const card = document.querySelector("#homeLbRows230 .hlb333-card");
          const badge = card && card.querySelector(".hlb333-badge");
          const play = card && card.querySelector(".hlb333-play");
          const media = card && card.querySelector(".hlb333-media");
          const purpose = document.querySelector("#homeLb230 .vote-purpose320");
          const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; };
          const tie = { badgeText: badge ? badge.textContent : "", badge: rect(badge), play: rect(play), media: rect(media), purpose: purpose ? purpose.textContent.trim() : "" };
          CONTEST.entries = [mk(79, 7), mk(71, 2)];
          renderHomeLb230();
          const b2 = document.querySelector("#homeLbRows230 .hlb333-card .hlb333-badge");
          tie.soleBadgeW = b2 ? b2.getBoundingClientRect().width : 0;
          tie.soleBadgeText = b2 ? b2.textContent : "";
          return tie;
        });
        ok(live.purpose === PURPOSE, "(4) the live phone card carries the verbatim invitation line");
        ok(live.badgeText === "T-1", `(1) the live pair card's first badge reads T-1 ("${live.badgeText}")`);
        ok(live.soleBadgeText === "#1" && live.badge && live.badge.w > live.soleBadgeW, `(1) geometry setup: T-1 (${live.badge && live.badge.w.toFixed(1)}px) is wider than #1 (${live.soleBadgeW.toFixed(1)}px)`);
        if (live.badge && live.play && live.media) {
          const b = live.badge, p = live.play, m = live.media;
          ok(Math.abs(b.x - m.x - 8) <= 2 && Math.abs(b.y - m.y - 8) <= 2, `(1) geometry: the T-1 badge sits at the still's top-left 8px inset (${(b.x - m.x).toFixed(1)}, ${(b.y - m.y).toFixed(1)})`);
          ok(b.right <= m.right && b.bottom <= m.bottom, "(1) geometry: the T-1 badge stays inside the still");
          const overlap = b.x < p.right && b.right > p.x && b.y < p.bottom && b.bottom > p.y;
          ok(!overlap, `(1) geometry: the T-1 badge does NOT overlap the play affordance (badge right ${b.right.toFixed(1)} / play left ${p.x.toFixed(1)}; badge bottom ${b.bottom.toFixed(1)} / play top ${p.y.toFixed(1)})`);
        } else ok(false, "(1) geometry: badge/play/media elements all present in the live pair card");

        /* Standings: the tie line + the rows' ranks (the
           #monthRows host is retired from the shipped
           markup — the drive re-adds it, the renderer's
           own guarded write fills it). */
        const standings = await page.evaluate((TIE_LINE) => {
          const byId = (id) => ALL_PLAYS.find((p) => p.id === id) || {};
          const mk = (id, v) => ({ ...byId(id), voteCount: v, hasVoted: false });
          const note = document.querySelector("#monthTieNote335");
          const noteBefore = note ? { hidden: note.hidden, text: note.textContent.trim() } : null;
          let host = document.querySelector("#monthRows");
          if (!host) { host = document.createElement("div"); host.id = "monthRows"; document.querySelector("#viewMonth").appendChild(host); }
          CONTEST.entries = [mk(79, 2), mk(71, 2), mk(66, 1)];
          if (typeof showView === "function") showView("month"); else renderMonth();
          const rows = [...host.querySelectorAll(".fame-row")];
          const chips = rows.map((r) => { const c = r.querySelector(".fame-rank"); return c ? c.textContent.trim() : ""; });
          const tieChips = rows.map((r) => { const c = r.querySelector(".fame-rank"); return c ? c.classList.contains("fame-rank-tie335") : false; });
          const tops = rows.map((r) => r.classList.contains("top"));
          const noteAfter = note ? { hidden: note.hidden, text: note.textContent.trim() } : null;
          CONTEST.entries = [];
          renderMonth();
          const noteEmpty = note ? note.hidden : null;
          const legacy = fameRowHtml134(byId(79), 0, { feed189: true });
          const legacyChip = (legacy.match(/fame-rank[^>]*>([^<]+)</) || [])[1] || "";
          return { noteBefore, chips, tieChips, tops, noteAfter, noteEmpty, legacyChip, legacyTieCls: legacy.includes("fame-rank-tie335"), TIE_LINE };
        }, TIE_LINE);
        ok(standings.noteBefore && standings.noteBefore.hidden === false && standings.noteBefore.text === TIE_LINE, "(1) standings: on the real page the tie note already stands for the live month (December has an entry), verbatim");
        ok(standings.chips.join(",") === "T-1,T-1,3", `(1) standings: the rows carry the same tie-aware ranks as the card (${standings.chips.join(",")})`);
        ok(standings.tieChips.join(",") === "true,true,false" && standings.tops.join(",") === "true,true,false", "(1) standings: tied chips take the tie class and both rank-1 rows take the top styling");
        ok(standings.noteAfter && standings.noteAfter.hidden === false && standings.noteAfter.text === TIE_LINE, "(1) standings: the tie note stands while the month has entries");
        ok(standings.noteEmpty === true, "(1) standings: the tie note hides again when the month empties");
        ok(standings.legacyChip === "1" && standings.legacyTieCls === false, "(1) standings: fameRowHtml134 without the rank opt renders exactly as before (the Hall of Fame is untouched)");
      } finally { await browser.close().catch(() => {}); }
    } finally { await killServer(srv); }
    const after = readRow(dataDir, 79);
    ok(after && after.ej.r335 && after.ej.r335.origin === "still-r335" && after.ej.r335.stillTime === 9.6 && after.ej.r335.grabbed === true, "A: the r335 marker settled (origin, stillTime 9.6, grabbed)");
    ok(after && after.ej.r335.posterTimeAtRecord === 6.872, "A: the marker recorded the from-state it fired on (6.872)");
    const st79 = fs.statSync(poster79);
    ok(after && after.ej.r335.sig === `${st79.size}:${Math.round(st79.mtimeMs)}`, "A: the marker's sig is the post-ride poster sig (the Round 227 sig format)");
    const fx = readRow(NIGHTLY, 79);
    ok(after && JSON.stringify(after.ej.r227time) === JSON.stringify(fx.ej.r227time) && JSON.stringify(after.ej.r209) === JSON.stringify(fx.ej.r209), "A: the poster-time records (r209 + r227time) are byte-untouched");
    snapSig = sigOf(poster79); snapGrabbedAt = after.ej.r335.grabbedAt;

    /* ----- second boot: strict no-op ----- */
    console.log("— (A2) second boot on the settled data —");
    const b2 = bootServer(dataDir, tmp);
    try {
      await waitUp(b2.log);
      await sleep(12000);
      ok(!b2.log().includes("[r335] play 79: decoupled still recorded") && !b2.log().includes("[r335] play 79: poster still re-grabbed"), "A2: the settled marker makes the second boot a no-op (no record, no re-grab)");
      ok(sigOf(poster79) === snapSig, "A2: the poster file is untouched by the second boot");
    } finally { await killServer(b2.srv); }
    const after2 = readRow(dataDir, 79);
    ok(after2 && after2.ej.r335.grabbedAt === snapGrabbedAt, "A2: the marker is byte-stable across the second boot");
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  /* ---------- (B) synthetic play 81 in the R332 end state ---------- */
  console.log("— (B) synthetic play 81: poster_time 3.3 (r209), still from 20.5 —");
  {
    const { tmp, dataDir } = freshCopy("b");
    const { upDir, mediaAbs, posterAbs } = await makeMedia81(dataDir, 3.3);
    /* The full Round 332 END state: the r209 re-pick
       record, the r332 marker standing at 3.3, and the
       Round 227 settle record matching the poster on
       disk — the gate the migration composes behind. */
    const stB = fs.statSync(posterAbs);
    const ejIn = { r209: { ...R209_R332_END }, r227time: { t: 20.617, origin: "initial", at: "2026-12-06T20:01:56.000Z" },
      r332: { origin: "repick-r332", t: 3.3, from: 20.617, field: "r209.chosenTime", at: "2026-12-06T21:04:30.000Z" },
      r227: { decision: "none", poster: "poster-81.jpg", sig: `${stB.size}:${Math.round(stB.mtimeMs)}`, at: "2026-12-06T21:04:31.000Z" } };
    insertPlay81(dataDir, ejIn);
    const ref205 = path.join(tmp, "ref-20.5.jpg"), ref33 = path.join(tmp, "ref-3.3.jpg");
    await grabFrame(mediaAbs, 20.5, ref205); await grabFrame(mediaAbs, 3.3, ref33);
    const { srv, log } = bootServer(dataDir, tmp);
    let sigB = null;
    try {
      await waitUp(log);
      ok(await waitForLog(log, "[r335] play 81: poster still re-grabbed at 20.5s"), "B: the migration fires on the recorded from-state (poster_time 3.3)");
      const p81 = (await payload()).find((h) => h.id === 81);
      ok(p81 && p81.poster_time === 3.3, `B: play 81's poster_time stays 3.3 in the payload (${p81 && p81.poster_time})`);
      const sNew = await ssim(posterAbs, ref205), sOld = await ssim(posterAbs, ref33);
      ok(sNew >= 0.9, `B: the new poster pixel-matches the 20.5s frame (SSIM ${sNew.toFixed(3)} ≥ 0.9)`);
      ok(sOld < 0.9, `B: the new poster is NOT the 3.3s start frame (SSIM ${sOld.toFixed(3)} < 0.9)`);
      const preserved = path.join(upDir, "poster-81-prestill335.jpg");
      ok(fs.existsSync(preserved), "B: the outgoing poster is preserved (poster-81-prestill335.jpg)");
      if (fs.existsSync(preserved)) { const sPre = await ssim(preserved, ref33); ok(sPre >= 0.9, `B: the preserved poster is the outgoing 3.3s frame (SSIM ${sPre.toFixed(3)} ≥ 0.9)`); }
      sigB = sigOf(posterAbs);
    } finally { await killServer(srv); }
    const after = readRow(dataDir, 81);
    ok(after && after.ej.r335 && after.ej.r335.origin === "still-r335" && after.ej.r335.stillTime === 20.5 && after.ej.r335.grabbed === true && after.ej.r335.posterTimeAtRecord === 3.3, "B: the r335 marker settled with the right record");
    ok(after && JSON.stringify(after.ej.r209) === JSON.stringify(ejIn.r209) && JSON.stringify(after.ej.r227time) === JSON.stringify(ejIn.r227time), "B: the poster-time records are byte-untouched (poster_time was never written)");
    const b2 = bootServer(dataDir, tmp);
    try {
      await waitUp(b2.log);
      await sleep(12000);
      ok(!b2.log().includes("[r335] play 81: decoupled still recorded") && !b2.log().includes("[r335] play 81: poster still re-grabbed"), "B2: the second boot is a strict no-op for play 81");
      ok(sigOf(posterAbs) === sigB, "B2: the poster file is untouched by the second boot");
    } finally { await killServer(b2.srv); }
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  /* ---------- (C) synthetic play 81 at the WRONG poster_time ---------- */
  console.log("— (C) synthetic play 81 standing at 7.25: never stomped —");
  {
    const { tmp, dataDir } = freshCopy("c");
    const { upDir, posterAbs } = await makeMedia81(dataDir, 7.25);
    insertPlay81(dataDir, { r209: { ...R209_R332_END, chosenTime: 7.25, origin: "backfill" }, r227time: { t: 7.25, origin: "initial", at: "2026-12-06T20:01:56.000Z" } });
    const preHash = sha(posterAbs);
    const { srv, log } = bootServer(dataDir, tmp);
    try {
      await waitUp(log);
      ok(await waitForLog(log, "[r335] play 81: poster_time stands at 7.25 (expected ≈3.3) — decoupled still skipped, never stomped", 30000), "C: the guard logs its skip at the unrecorded state");
      await sleep(3000);
      ok(sha(posterAbs) === preHash, "C: the poster file is byte-untouched");
      ok(!fs.existsSync(path.join(upDir, "poster-81-prestill335.jpg")), "C: no preservation file was made");
    } finally { await killServer(srv); }
    const after = readRow(dataDir, 81);
    ok(after && !after.ej.r335, "C: no r335 marker was written");
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  /* ---------- (D) the fixture's play 79 doctored off its from-state ---------- */
  console.log("— (D) play 79 standing at 4.0: never stomped —");
  {
    const { tmp, dataDir } = freshCopy("d");
    const upDir = path.join(dataDir, "uploads");
    const poster79 = path.join(upDir, "poster-79.jpg");
    const media79 = path.join(upDir, "1796142527847-679c971958b3-enhanced-upscaled-reframed.mp4");
    const db = new DatabaseSync(path.join(dataDir, "highlighthype.db"));
    const r0 = db.prepare("SELECT enhance_json FROM highlights WHERE id=79").get();
    const ej0 = JSON.parse(r0.enhance_json); ej0.r227time = { ...ej0.r227time, t: 4.0 };
    db.prepare("UPDATE highlights SET enhance_json=? WHERE id=79").run(JSON.stringify(ej0));
    db.close();
    await grabFrame(media79, 4.0, poster79);
    const preHash = sha(poster79);
    const { srv, log } = bootServer(dataDir, tmp);
    try {
      await waitUp(log);
      ok(await waitForLog(log, "[r335] play 79: poster_time stands at 4 (expected ≈6.872) — decoupled still skipped, never stomped", 30000), "D: the guard logs its skip at the unrecorded state");
      await sleep(3000);
      ok(sha(poster79) === preHash, "D: the poster file is byte-untouched");
      ok(!fs.existsSync(path.join(upDir, "poster-79-prestill335.jpg")), "D: no preservation file was made");
      const p79 = (await payload()).find((h) => h.id === 79);
      ok(p79 && p79.poster_time === 4, `D: play 79's poster_time stands where the doctoring left it (${p79 && p79.poster_time})`);
    } finally { await killServer(srv); }
    const after = readRow(dataDir, 79);
    ok(after && !after.ej.r335, "D: no r335 marker was written");
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  /* ---------- (E) play 81 at 3.3 but R332 not settled: the still stands down ---------- */
  console.log("— (E) play 81 at 3.3 without the settled R332 records: composition gate —");
  {
    const { tmp, dataDir } = freshCopy("e");
    const { upDir, posterAbs } = await makeMedia81(dataDir, 3.3);
    /* poster_time stands at 3.3 (the bare from-state), but
       neither the r332 marker nor a settled r227 record
       stands — the state a database wears while Round 332
       is still mid-flight. The bare time match must NOT
       be enough: the two migrations never race a poster. */
    insertPlay81(dataDir, { r209: { ...R209_R332_END }, r227time: { t: 20.617, origin: "initial", at: "2026-12-06T20:01:56.000Z" } });
    const preHash = sha(posterAbs);
    const { srv, log } = bootServer(dataDir, tmp);
    try {
      await waitUp(log);
      ok(await waitForLog(log, "[r335] play 81: the Round 332 re-pick has not fully settled on this database — the decoupled still follows on a later boot", 30000), "E: the composition gate logs its stand-down");
      await sleep(3000);
      ok(sha(posterAbs) === preHash, "E: the poster file is byte-untouched");
      ok(!fs.existsSync(path.join(upDir, "poster-81-prestill335.jpg")), "E: no preservation file was made");
    } finally { await killServer(srv); }
    const after = readRow(dataDir, 81);
    ok(after && !after.ej.r335, "E: no r335 marker was written");
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  console.log(`\n== test-r335: ${pass} passed, ${fail} failed ==`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error("SUITE ERROR:", e); process.exit(2); });

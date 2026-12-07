// Round 249 (2026-11-28) — the copy reorder + the private-link
// flow (Emil approved all five spec defaults the same day).
// Layers: A. statics (pins v243/v232, the reorder's new homes,
//    the hard constraints — guardian attestation + studio parent
//    lines untouched, step 02 rewritten); B. API behavior on a
//    fresh scratch boot with mail captured (submission → link
//    live → unlisted everywhere public → link votes count →
//    approval flips the SAME url public with the votes carried →
//    rejection kills the link + reason email → appeal once →
//    /moderate rejection with a reason → owner kill switch);
//    C. real Chromium against the newest nightly-backup fixture
//    + one inserted link-live play (the link page renders its
//    pre-approval state and votes; a rejection takes it down).
// Run: node test-r249.js
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const root = new URL(".", import.meta.url).pathname;
const assert = (cond, msg) => { if (!cond) throw new Error("FAIL: " + msg); console.log("ok -", msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const OWNER = "owner-secret-249";
const MODTOK = "mod-token-249";

/* ================= A. statics ================= */
const home = read("public/index.html");
const about = read("public/about.html");
const appJs = read("public/app.js");
const css = read("public/styles.css");
const server = read("server.js");

assert(home.includes('src="app.js?v=337"') && home.includes('href="styles.css?v=337"'), "A: index pins app.js v243 / styles v232 (Round 249) — →270: styles now v251 (Round 270); app.js unchanged at v262 — →271: app.js now v263 (Round 271); styles now v252 (Round 271) — →277: app.js now v264 (Round 277); styles keeps v252 (unchanged this round) — →279: app.js now v279 (Round 279); styles keeps v252 (unchanged this round) — →280: app.js now v280 (Round 280); styles keeps v252 (unchanged this round)");

/* ---- the reorder ---- */
const howPanel = home.slice(home.indexOf("HOW IT WORKS"), home.indexOf('id="ownerPanel"'));
assert(howPanel.includes("Every play gets") && howPanel.includes("the moment it's posted — share it right away"), "A: step 02 rewritten — the link arrives at posting, not at approval");
assert(!home.includes("Every approved play gets"), "A: the line Part 2 made false is gone everywhere");
assert(howPanel.includes("Post it, share it right away"), "A: the How It Works explainer now states the link bargain");
assert(!howPanel.includes("never the child"), "A: the contest explainer's guardian line left the athlete-facing panel");
const guide = home.slice(home.indexOf("Posting guidelines"));
assert(guide.includes("checked by a person before it reaches the board"), "A: 'Reviewed before it's live' lives in the posting guidelines now");
assert(guide.includes("Winners are contacted through the parent/guardian — never the child directly"), "A: the contest contact rule lives in the guidelines now");
assert(guide.includes("Your share link works right away"), "A: the guidelines carry the link rule");
assert(home.includes("Moments That Last"), "A: the trust card left the homepage trust band — \u2192284 RESTORED-BY-ASK (Emil 2026-11-30): the third card is back on the band; it also stays on About");
assert(about.includes("Moments That Last") && about.includes("a safe, parent-managed place"), "A: 'Moments That Last' lives on About now");
assert(about.includes("reviewed by a real person") && about.includes("private share link"), "A: About carries the review + private-link explanation");
assert(home.includes("This athlete's plays — across months and teams.") && !home.includes("Pending or private clips never appear here"), "A: the athlete board-note is plays-only (privacy mechanics left the athlete surface)");
assert(home.includes("Share your link now — it's live for anyone you send it to"), "A: the upload success steps lead with the link");
assert(!home.includes("The owner reviews it, then it's live on the board"), "A: the old success step (share only after approval) is gone");

/* ---- the hard constraints ---- */
assert(home.includes("I'm this athlete's parent/guardian, or I have their permission to post this video"), "A: the upload form's guardian attestation is untouched");
assert(server.includes("Please confirm you're the parent/guardian"), "A: the server's attestation enforcement is untouched");
assert(home.includes("No payment is collected today. We'll email your parent or guardian to confirm the design before we print."), "A: the studio's parent-confirmation line is untouched");
assert(home.includes("No payment today — a parent or guardian confirms first") && home.includes("No payment today. A parent or guardian confirms first."), "A: the studio's parent-confirmation lines are untouched");

/* ---- the flow's code shapes ---- */
for (const s of ["linkLive249", "REJECT_REASONS249", "notifyLinkLive249", "notifyRejected249", "notifyAppeal249", "link_live INTEGER", "appeal_count"])
  assert(server.includes(s), "A: server carries " + s);
assert(server.includes("link$/") && server.includes("appeal$/") && server.includes("link-live$/"), "A: the resolver / appeal / kill-switch routes exist");
for (const s of ["LINK_PLAYS249", "fetchLinkPlay249", "link-live-chip249", "appealPlay249", "ownerReject249", "ownerLinkLive249", "rejReason249-", "linkUrl249"])
  assert(appJs.includes(s), "A: app.js carries " + s);
assert(css.includes(".link-live-chip249") && css.includes(".mine-reason249"), "A: the chip + reason styles exist");

/* ================= B. API behavior ================= */
const tmpB = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r249-"));
const mailFile = path.join(tmpB, "mail.jsonl");
const PORTB = 3526, baseB = `http://localhost:${PORTB}`;
const childB = spawn(process.execPath, ["server.js"], { cwd: root, env: { ...process.env, PORT: String(PORTB), DATA_DIR: tmpB, OWNER_TOKEN: OWNER, MODERATE_TOKEN: MODTOK, SMTP_USER: "capture@example.com", SMTP_PASS: "capture-pass", HH_MAIL_CAPTURE: mailFile }, stdio: "pipe" });
const jB = async (p, opts = {}) => { const r = await fetch(baseB + p, opts); const body = await r.json().catch(() => ({})); return { status: r.status, body }; };
const mails = () => { try { return fs.readFileSync(mailFile, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const mailTo = (addr, subjPart) => mails().find((m) => m.to === addr && String(m.subject || "").includes(subjPart));
const waitMail = async (addr, subjPart) => { for (let i = 0; i < 30; i++) { const m = mailTo(addr, subjPart); if (m) return m; await wait(150); } return null; };
const submit = async (email, playerName, title, extra = {}) => (await jB("/api/highlights", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title, sport: "baseball", division: "boys", playerName, videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", notifyEmail: email, ...extra }) })).body;

try {
  for (let i = 0; i < 60; i++) { try { await fetch(baseB + "/api/health"); break; } catch { await wait(200); } }

  /* ---- submission → link live ---- */
  const a = await submit("parent-a@example.com", "Kameron Alvarez", "Link Play A", { contestOptin: "1" });
  assert(a.status === "pending" && a.linkLive === true, "B: a fresh submission is pending with its link live");
  assert(a.shareUrl === "https://highlighthype.com/#play-" + a.id, "B: the response carries the share link (the canonical domain)");
  const linkMail = await waitMail("parent-a@example.com", "has its link");
  assert(!!linkMail && String(linkMail.body || "").includes(a.shareUrl) && String(linkMail.body || "").includes("safety check"), "B: the family got the link-ready email with the link + the safety-check line");

  /* ---- unlisted everywhere public ---- */
  const board = await jB("/api/highlights?division=all");
  assert(!board.body.highlights.some((p) => p.id === a.id), "B: the link play is absent from the board API");
  const contest = await jB("/api/contest");
  assert(!(contest.body.entries || []).some((e) => e.highlight_id === a.id || e.id === a.id), "B: the link play is absent from the contest API");
  const battle = await jB("/api/daily-battle");
  assert(!JSON.stringify(battle.body).includes("Link Play A"), "B: the link play is absent from battles");

  /* ---- the resolver + the public name form ---- */
  const link = await jB(`/api/highlights/${a.id}/link`);
  assert(link.status === 200 && link.body.play.linkLive === true, "B: the resolver serves the link-live play");
  assert(link.body.play.athlete_label === "Kameron A.", "B: the link page shows the public name form (first name + last initial)");
  assert(!JSON.stringify(link.body).includes("parent-a@example.com"), "B: the resolver never leaks the guardian email");

  /* ---- votes from the link count (decision 1) ---- */
  let v = await jB(`/api/highlights/${a.id}/vote`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ voterToken: "vt249a" }) });
  assert(v.status === 200 && v.body.voteCount === 1, "B: a link vote records pre-approval");
  v = await jB(`/api/highlights/${a.id}/vote`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ voterToken: "vt249b" }) });
  assert(v.body.voteCount === 2, "B: a second link vote records");
  v = await jB(`/api/highlights/${a.id}/vote`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ voterToken: "vt249a" }) });
  assert(v.body.voteCount === 1 && v.body.hasVoted === false, "B: the one-vote rule holds on the link (a repeat tap toggles off, never double-counts)");
  v = await jB(`/api/highlights/${a.id}/vote`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ voterToken: "vt249a" }) });
  assert(v.body.voteCount === 2, "B: the toggled vote goes back on");
  const linkV = await jB(`/api/highlights/${a.id}/link?voterToken=vt249a`);
  assert(linkV.body.play.voteCount === 2 && linkV.body.play.hasVoted === true, "B: the resolver reports the link votes + the voter's state");

  /* ---- the owner sees it circulating ---- */
  const queue = await jB("/api/owner/queue", { headers: { "x-owner-token": OWNER } });
  const qa = (queue.body.queue || []).find((p) => p.id === a.id);
  assert(qa && qa.link_live === true, "B: the owner queue flags the pending play as link-live");
  const rep = await jB(`/api/highlights/${a.id}/report`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reason: "test report" }) });
  assert(rep.status === 200 && rep.body.ok, "B: a link viewer can report the play");

  /* ---- the kill switch ---- */
  const kill = await jB(`/api/highlights/${a.id}/link-live`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": OWNER }, body: JSON.stringify({ live: false }) });
  assert(kill.body.ok && kill.body.linkLive === false, "B: the owner kill switch takes the link down");
  assert((await jB(`/api/highlights/${a.id}/link`)).status === 404, "B: a killed link 404s");
  assert((await jB(`/api/highlights/${a.id}/vote`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ voterToken: "vt249c" }) })).status === 404, "B: votes close with the link");
  const back = await jB(`/api/highlights/${a.id}/link-live`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": OWNER }, body: JSON.stringify({ live: true }) });
  assert(back.body.ok && back.body.linkLive === true, "B: the owner restore brings the link back");

  /* ---- approval flips the SAME url public, votes carried ---- */
  const appr = await jB(`/api/highlights/${a.id}/status`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": OWNER }, body: JSON.stringify({ status: "approved" }) });
  assert(appr.body.status === "approved", "B: the play approves");
  const board2 = await jB("/api/highlights?division=all");
  assert(board2.body.highlights.some((p) => p.id === a.id), "B: after approval the play is on the board");
  const contest2 = await jB("/api/contest");
  const entry = (contest2.body.entries || []).find((e) => e.highlight_id === a.id || e.id === a.id);
  assert(entry && Number(entry.voteCount ?? entry.votes ?? entry.vote_count) === 2, "B: the link votes carried into the contest on approval");
  const linkAfter = await jB(`/api/highlights/${a.id}/link`);
  assert(linkAfter.status === 200 && linkAfter.body.play.linkLive === false && linkAfter.body.play.status === "approved", "B: the same URL is simply the public play after approval");

  /* ---- rejection: link dies, reason email, appeal once ---- */
  const b = await submit("parent-b@example.com", "Beta Kid", "Link Play B");
  assert(b.linkLive === true, "B: play B starts link-live");
  const rej = await jB(`/api/highlights/${b.id}/status`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": OWNER }, body: JSON.stringify({ status: "hidden", reason: "name_school_visible" }) });
  assert(rej.body.status === "hidden", "B: play B is rejected");
  assert((await jB(`/api/highlights/${b.id}/link`)).status === 404, "B: rejection kills the link");
  const rejMail = await waitMail("parent-b@example.com", "about your play");
  assert(!!rejMail && String(rejMail.body || "").includes("A full name appears together with a school or team name") && String(rejMail.body || "").includes("Ask for another look"), "B: the rejection email carries the plain-language reason + the appeal path");
  const lookup = await jB("/api/athletes/lookup?email=" + encodeURIComponent("parent-b@example.com"));
  const lb = (lookup.body.plays || []).find((p) => p.id === b.id);
  assert(lb && lb.canAppeal === true && String(lb.rejectReason || "").includes("school or team name"), "B: My Plays shows the reason + the appeal offer");
  const wrong = await jB(`/api/highlights/${b.id}/appeal`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "someone-else@example.com" }) });
  assert(wrong.status === 403, "B: an appeal from a different email is refused");
  const appeal = await jB(`/api/highlights/${b.id}/appeal`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "parent-b@example.com" }) });
  assert(appeal.status === 200 && appeal.body.ok, "B: the guardian's appeal lands");
  const queue2 = await jB("/api/owner/queue", { headers: { "x-owner-token": OWNER } });
  const qb = (queue2.body.queue || []).find((p) => p.id === b.id);
  assert(qb && qb.status === "pending" && qb.appeal_at, "B: the appealed play is back in the queue, flagged as an appeal");
  assert((await jB(`/api/highlights/${b.id}/link`)).status === 404, "B: the link stays dead during the appeal");
  const rej2 = await jB(`/api/highlights/${b.id}/status`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": OWNER }, body: JSON.stringify({ status: "hidden", reason: "other" }) });
  assert(rej2.body.status === "hidden", "B: the re-review can reject again");
  const appeal2 = await jB(`/api/highlights/${b.id}/appeal`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "parent-b@example.com" }) });
  assert(appeal2.status === 409, "B: there is no second appeal");

  /* ---- the email moderation path rejects with a reason too ---- */
  const c = await submit("parent-c@example.com", "Gamma Kid", "Link Play C");
  const modPage = await (await fetch(baseB + `/moderate?token=${MODTOK}&id=${c.id}`)).text();
  assert(modPage.includes("LINK IS LIVE"), "B: the email moderation page flags a circulating link");
  const form = new URLSearchParams({ token: MODTOK, id: String(c.id), action: "hide", reason: "duplicate", confirm: "yes" });
  const modPost = await fetch(baseB + "/moderate", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: form.toString(), redirect: "manual" });
  assert(modPost.status === 302 || modPost.status === 200, "B: the email moderation hide lands");
  assert((await jB(`/api/highlights/${c.id}/link`)).status === 404, "B: the email-moderated rejection kills the link too");
  const rejMailC = await waitMail("parent-c@example.com", "about your play");
  assert(!!rejMailC && String(rejMailC.body || "").includes("already on HighlightHype"), "B: the email-moderated rejection sends its reason email");
} finally { childB.kill("SIGKILL"); }

/* ================= C. real Chromium =================
   The R247/R248 fixture pattern: the newest nightly backup's
   play 71 supplies the media; the server boots once to lay the
   schema, the seed lands, the server boots again for real. */
const { DatabaseSync } = await import("node:sqlite");
const backupRoot = path.join(root, "..", "highlighthype-backups", "nightly");
const nights = fs.readdirSync(backupRoot).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
const BACKUP = path.join(backupRoot, nights[nights.length - 1]);
const pwMod = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
const shellRoot = "/home/hatch/.cache/ms-playwright";
const shellDir = fs.readdirSync(shellRoot).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
const EXE = path.join(shellRoot, shellDir, "chrome-headless-shell-linux64", "chrome-headless-shell");
assert(fs.existsSync(EXE), "C: the headless Chromium shell is available");
const tmpC = fs.mkdtempSync(path.join(os.tmpdir(), "hh-r249c-"));
fs.mkdirSync(path.join(tmpC, "uploads"), { recursive: true });
const srcDb = new DatabaseSync(path.join(BACKUP, "highlighthype.db"), { readOnly: true });
const src71 = srcDb.prepare("SELECT * FROM highlights WHERE id=71").get();
srcDb.close();
assert(!!src71, "C: the fixture carries play 71 to clone media from");
for (const f of [src71.media_url, src71.poster_url, src71.stream_url]) {
  if (!f) continue;
  const name = path.basename(String(f).split("?")[0]);
  const from = path.join(BACKUP, "uploads", name);
  if (fs.existsSync(from)) fs.copyFileSync(from, path.join(tmpC, "uploads", name));
}
const PORTC = 3527, baseC = `http://127.0.0.1:${PORTC}`;
const bootC = async () => {
  const ch = spawn(process.execPath, ["server.js"], { cwd: root, env: { ...process.env, PORT: String(PORTC), DATA_DIR: tmpC, OWNER_TOKEN: OWNER, HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1" }, stdio: "ignore" });
  for (let i = 0; i < 80; i++) { try { const r = await fetch(baseC + "/api/health"); if (r.ok) return ch; } catch { /* not up yet */ } await wait(250); }
  ch.kill("SIGKILL"); throw new Error("FAIL: the fixture server did not boot");
};
let childC = await bootC();
childC.kill("SIGKILL"); await wait(400);
const LINK_ID = 900;
{
  const db = new DatabaseSync(path.join(tmpC, "highlighthype.db"));
  const extra = { link_live: 1, link_live_at: "2026-11-28 12:00:00", reject_reason: "", appeal_at: "", appeal_count: 0 };
  const row = { ...src71, ...extra, id: LINK_ID, title: "Link Layer Play", status: "pending", player_name: "Linky Tester", notify_email: "linky@example.com", notify_email_hash: crypto.createHash("sha256").update("linky@example.com").digest("hex") };
  const cols = Object.keys(row);
  db.prepare(`INSERT INTO highlights (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).run(...cols.map((c) => row[c]));
  db.close();
}
assert(true, "C: the link-live fixture play is seeded (id " + LINK_ID + ")");
childC = await bootC();
try {
  const browser = await pwMod.chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" });
  const page = await ctx.newPage();
  await page.goto(baseC + "/#play-" + LINK_ID, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelector("#playDetail .watch-title")?.textContent.includes("Link Layer Play"), null, { timeout: 20000 });
  assert(true, "C: a cold link open renders the play detail");
  const chip = await page.locator("#playDetail .link-live-chip249").textContent().catch(() => "");
  assert(String(chip).includes("In review"), "C: the pre-approval chip renders on the link page");
  assert((await page.locator("#playDetail .upnext-row").count()) === 0, "C: no Up Next rail on the link page");
  assert((await page.locator("#playDetail button.watch-athlete").count()) === 0, "C: the athlete name is plain text (no athlete-page door)");
  const voted = page.waitForFunction(() => document.querySelector("#playDetail .votebtn")?.textContent.includes("You voted"), null, { timeout: 15000 }).then(() => true).catch(() => false);
  await page.locator("#playDetail .votebtn").first().click();
  assert(await voted, "C: a real tap votes from the link page");
  /* one reorder surface in the browser: How It Works step 02 */
  await page.goto(baseC + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.body.textContent.includes("Every play gets its own link the moment it's posted"), null, { timeout: 20000 });
  assert(true, "C: the homepage carries the rewritten step 02");
  /* rejection takes the link down in the browser too */
  await fetch(baseC + `/api/highlights/${LINK_ID}/status`, { method: "POST", headers: { "content-type": "application/json", "x-owner-token": OWNER }, body: JSON.stringify({ status: "hidden", reason: "other" }) });
  await page.goto(baseC + "/#play-" + LINK_ID, { waitUntil: "domcontentloaded" });
  await wait(4000);
  assert((await page.locator(".link-live-chip249").count()) === 0, "C: after rejection the link no longer renders the play");
  await browser.close();
} finally { childC.kill("SIGKILL"); }

console.log("\ntest-r249: ALL PASS");

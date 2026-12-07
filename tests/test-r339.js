/* Round 339 test — guardian of record + the connected-athlete
   path (Emil, 2026-12-06/07):
   - Set formation: the set derives from the athlete's APPROVED
     posts; a pending post does not extend it; an approval does
     (union), and the approval MATERIALIZES the stored set.
   - Cross-contact management: a post submitted under contact B
     for an athlete whose set is {A} is manageable in My Plays
     under A, NOT under B; once approved, B joins the set.
   - Notification routing: the submission acknowledgment goes
     to B (the submitter); the approval/live notification goes
     to A's channels (the pre-approval set) — asserted at the
     mail-capture + SMS-stub layer, as in R331.
   - Owner queue: the not-on-file flag marks B's submission;
     a connected-device submission is flagged by SOURCE and
     never as not-on-file.
   - Set management: add a contact → management + notification
     target immediately; removal rules (own contact or one you
     added); the never-empty guard.
   - Connected path end-to-end: guardian mints an invite (the
     server stores only its hash); redeem issues a device
     token; the device reads /me, posts pre-picked to the
     athlete with no consent/contact fields; replaying the
     invite fails; disconnect (guardian-side and device-side)
     kills the token immediately.
   - Browser visibility matrix: "Add a moment" + the invite /
     Manage access doors render for a guardian and for a
     connected device, and NONE of it renders anonymously;
     the invite panel's QR is a real <svg> drawn locally.
   - Same-contact regression: the ordinary guardian flow
     (lookup, category move, upload + approval mail) behaves
     exactly as before.
   Fixture PINNED to the 2026-12-02 nightly (the test-r299
   rule). Fixture athletes: Charlotte (89cb1508bbabd5f5,
   HH-5869, plays 50 + 79 approved, contacts Tracyd504@aol.com
   + mobile 6465414880 with text consent); Nicholas B.
   (6c1188de1afb0274, HH-9842, play 71, guardian
   dyanna.n.rossini@gmail.com).
   Rig mirrors test-r331/r338's env, plus the Twilio-shaped
   SMS stub (HH_SMS_API_BASE) so the set-text routing is
   asserted at the construction layer. Tokens are never
   printed. Run from the tree root: node tests/test-r339.js */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "..", "highlighthype-backups", "nightly", "2026-12-02");
const PORT = 9339;
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "r339-owner-token";
const CHAR_KEY = "89cb1508bbabd5f5", CHAR_TAG = "HH-5869";
const TRACY = "Tracyd504@aol.com", TRACY_L = "tracyd504@aol.com", TRACY_PHONE = "+16465414880";
const NICH_KEY = "6c1188de1afb0274", DYANNA = "dyanna.n.rossini@gmail.com";
const B_EMAIL = "dad.r339@example.com", B_PHONE_RAW = "516-555-0147", B_PHONE = "+15165550147";
const YT = "https://www.youtube.com/watch?v=aqz-KE-bpKQ";

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; console.log("  PASS", label); } else { fail++; console.log("  FAIL", label); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, ms = 8000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(150); } return !!fn(); }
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
const postJson = (p, obj, token) => req("POST", p, JSON.stringify(obj), { "content-type": "application/json", ...(token ? { "x-owner-token": token } : {}) });
function upload(fields) {
  const boundary = "----hh339" + Math.random().toString(16).slice(2);
  const parts = [];
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return req("POST", "/api/highlights", Buffer.concat(parts), { "content-type": `multipart/form-data; boundary=${boundary}` });
}

async function main() {
  const index = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "public", "styles.css"), "utf8");
  const serverJs = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");

  /* ---------- (A) statics ---------- */
  console.log("— (A) statics —");
  ok(index.includes('src="app.js?v=339"') && index.includes('href="styles.css?v=339"'), "A: index.html pins app.js + styles at v339");
  ok(index.includes('id="athleteAccess339"') && index.includes('id="addMomentBtn339"') && index.includes('id="inviteBtn339"') && index.includes('id="manageAccessBtn339"') && index.includes('id="deviceBanner339"'), "A: the profile access block ships (Add a moment / invite / Manage access / device banner)");
  ok(index.includes('id="deviceUploadBanner339"'), "A: the upload form's connected-device banner ships");
  ok(appJs.includes("function syncAthleteAccess339(") && appJs.includes("async function routeConnect339(") && appJs.includes("window.loadGuardians339") && appJs.includes("function qrSvg339(") && appJs.includes("function qrEncode339("), "A: the client block ships (access sync, connect route, guardians loader, local QR encoder)");
  ok(appJs.includes('fdSend125.set("deviceToken339", deviceUpload339.token)') && appJs.includes('hhStorageSet("hhGuardian339", email)'), "A: device posts carry the token; a successful lookup saves the browser's guardian contact");
  ok(css.includes(".athlete-access339") && css.includes("#uploadForm.device339 .guardian-block{display:none}"), "A: the access-block + device-form styles ship");
  ok(serverJs.includes("function guardianSet339(") && serverJs.includes("function notifyApproval339(") && serverJs.includes("submit_source") && serverJs.includes("athlete_devices339"), "A: the server ships the set, the approval router, the source flag and the device table");

  /* ---------- SMS stub (Twilio-shaped, R331 pattern) ---------- */
  const smsInbox = [];
  const stub = http.createServer((rq, rs) => {
    let body = "";
    rq.on("data", (c) => (body += c));
    rq.on("end", () => { smsInbox.push({ url: rq.url, fields: Object.fromEntries(new URLSearchParams(body)) }); rs.writeHead(201, { "content-type": "application/json" }); rs.end(JSON.stringify({ sid: "SM339stub" })); });
  });
  await new Promise((r) => stub.listen(0, "127.0.0.1", r));
  const stubPort = stub.address().port;
  const textsTo = (num) => smsInbox.filter((t) => t.fields.To === num);

  /* ---------- boot the pinned fixture ---------- */
  const tmpBase = process.env.HH_TMPBASE || path.join(ROOT, "..", "hh-test-tmp");
  fs.mkdirSync(tmpBase, { recursive: true });
  const tmpRoot = fs.mkdtempSync(path.join(tmpBase, "hh-r339-"));
  fs.cpSync(NIGHTLY, tmpRoot, { recursive: true });
  const mailFile = path.join(tmpRoot, "mail.jsonl"); fs.writeFileSync(mailFile, "");
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmpRoot, OWNER_TOKEN: OWNER,
    SMTP_USER: "r339@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: mailFile,
    HH_SMS_ACCOUNT_SID: "AC339stub", HH_SMS_AUTH_TOKEN: "tok339", HH_SMS_FROM: "+15165550100",
    HH_SMS_API_BASE: `http://127.0.0.1:${stubPort}`,
    HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_STREAM: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1",
    ANTHROPIC_API_KEY: "", OPENAI_API_KEY: "" };
  const srv = spawn(process.execPath, ["server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
  console.log(`    (server pid ${srv.pid})`);
  const mails = () => { try { return fs.readFileSync(mailFile, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  const mailTo = (to, subjPart) => mails().filter((m) => String(m.to || "").toLowerCase() === to.toLowerCase() && String(m.subject || "").includes(subjPart));
  let browser = null;
  try {
    let up = false;
    for (let i = 0; i < 90 && !up; i++) { try { const r = await get("/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(500); }
    if (!up) throw new Error("server did not come up:\n" + srvLog.slice(-2000));
    const db = new DatabaseSync(path.join(tmpRoot, "highlighthype.db"), { readOnly: true });
    const setOf = async (key, cred) => (await get(`/api/guardians339?athleteId=${key}&email=${encodeURIComponent(cred)}`)).json;
    const approve = async (id) => postJson(`/api/highlights/${id}/status`, { status: "approved" }, OWNER);

    /* ---------- (B) set formation + extension ---------- */
    console.log("— (B) set formation + extension —");
    const charSet0 = await setOf(CHAR_KEY, TRACY);
    ok(charSet0 && charSet0.ok && charSet0.contacts.some((c) => c.kind === "email" && c.value === TRACY_L) && charSet0.contacts.some((c) => c.kind === "phone" && c.value === TRACY_PHONE), "B: Charlotte's set derives from her approved posts (email + mobile, normalized)");
    ok(charSet0.contacts.find((c) => c.kind === "email").you === true, "B: the payload marks the caller's own contact");
    const strangerSet = await get(`/api/guardians339?athleteId=${CHAR_KEY}&email=${encodeURIComponent("nobody@example.com")}`);
    ok(strangerSet.status === 403, "B: the set is never readable by a non-guardian");

    const up1 = await upload({ playerName: "R339 Newkid", title: "R339 seed post", sport: "baseball", videoUrl: YT, guardianConsent: "true", notifyEmail: "seed339@example.com", guardianPhone: "516-555-0111", textConsent: "true" });
    ok(up1.status === 201 && up1.json && up1.json.id, "B: a brand-new athlete's first post uploads");
    const seedId = up1.json.id;
    const seedRow = db.prepare("SELECT athlete_id FROM highlights WHERE id=?").get(seedId);
    const NEW_KEY = seedRow.athlete_id;
    ok(!!NEW_KEY, "B: the upload resolved a new athlete key");
    ok(db.prepare("SELECT guardian_set_at FROM athlete_profiles WHERE athlete_key=?").get(NEW_KEY)?.guardian_set_at == null || db.prepare("SELECT guardian_set_at FROM athlete_profiles WHERE athlete_key=?").get(NEW_KEY)?.guardian_set_at === "", "B: no stored set exists before the first approval");
    const ap1 = await approve(seedId);
    ok(ap1.json && ap1.json.ok, "B: the owner approval succeeds");
    const newSet1 = await setOf(NEW_KEY, "seed339@example.com");
    ok(newSet1.ok && newSet1.contacts.some((c) => c.value === "seed339@example.com") && newSet1.contacts.some((c) => c.value === "+15165550111"), "B: the first approval seeds the set with the post's contacts");
    ok(!!db.prepare("SELECT guardian_set_at FROM athlete_profiles WHERE athlete_key=?").get(NEW_KEY)?.guardian_set_at, "B: the first approval materializes the stored set");
    const up2 = await upload({ playerName: "R339 Newkid", title: "R339 second post", sport: "baseball", videoUrl: YT, guardianConsent: "true", notifyEmail: "second339@example.com", athleteChoice: "same", athleteKey: NEW_KEY });
    ok(up2.status === 201, "B: a second post under a different contact uploads (pending)");
    const newSetMid = await setOf(NEW_KEY, "seed339@example.com");
    ok(!newSetMid.contacts.some((c) => c.value === "second339@example.com"), "B: an UNAPPROVED post does not extend the set");
    await approve(up2.json.id);
    const newSet2 = await setOf(NEW_KEY, "seed339@example.com");
    ok(newSet2.contacts.some((c) => c.value === "second339@example.com"), "B: approving the second post extends the set by union");

    /* ---------- (C) cross-contact management + routing ---------- */
    console.log("— (C) cross-contact management + notification routing —");
    const mailBefore = mails().length;
    const upB = await upload({ playerName: "Charlotte", title: "R339 cross-contact post", sport: "martialarts", videoUrl: YT, guardianConsent: "true", notifyEmail: B_EMAIL, guardianPhone: B_PHONE_RAW, textConsent: "true", athleteChoice: "same", athleteKey: CHAR_KEY });
    ok(upB.status === 201 && upB.json.status === "pending", "C: contact B's post for Charlotte lands in the queue");
    const bId = upB.json.id;
    ok(await waitFor(() => mailTo(B_EMAIL, "has its link").length >= 1), "C: the submission acknowledgment went to B (the submitter)");
    const lookB = await get(`/api/athletes/lookup?email=${encodeURIComponent(B_EMAIL)}`);
    ok(!(lookB.json.plays || []).some((p) => p.id === bId), "C: B does NOT see the post in My Plays (Charlotte has a set B isn't in)");
    const lookA = await get(`/api/athletes/lookup?email=${encodeURIComponent(TRACY)}`);
    ok((lookA.json.plays || []).some((p) => p.id === bId), "C: A (guardian of record) DOES see B's post in My Plays");
    ok((lookA.json.athletes || []).some((a) => a.athlete_id === CHAR_KEY), "C: Charlotte is in A's managed-athlete list");
    const queue1 = await get("/api/owner/queue", { "x-owner-token": OWNER });
    const qRow = (queue1.json.queue || []).find((r) => r.id === bId);
    ok(qRow && qRow.not_on_file339 === true && qRow.submit_source339 === "form", "C: the owner queue flags B's submission as not-on-file (form source)");
    const catByB = await postJson(`/api/highlights/${bId}/category`, { email: B_EMAIL, category: "skills" });
    ok(catByB.status === 403, "C: B cannot manage the post (category move refused)");
    const apB = await approve(bId);
    ok(apB.json && apB.json.ok, "C: the owner approval succeeds");
    const catByA = await postJson(`/api/highlights/${bId}/category`, { email: TRACY, category: "skills" });
    ok(catByA.status === 200 && catByA.json.ok, "C: A CAN manage B's post (category move succeeds)");
    ok(await waitFor(() => mailTo(TRACY_L, "is live").some((m) => String(m.subject).includes("cross-contact"))), "C: the approval/live email went to A (the pre-approval set)");
    ok(!mailTo(B_EMAIL, "is live").some((m) => String(m.subject).includes("cross-contact")), "C: the approval/live email did NOT go to B");
    ok(await waitFor(() => textsTo(TRACY_PHONE).some((t) => String(t.fields.Body || "").includes("cross-contact"))), "C: the approval text went to A's consented set mobile");
    ok(textsTo(B_PHONE).some((t) => String(t.fields.Body || "").includes("is live at its link")), "C: B's mobile got the submission acknowledgment text (the ack follows the submitter)");
    ok(!textsTo(B_PHONE).some((t) => String(t.fields.Body || "").includes("was approved and is now live")), "C: no APPROVAL text went to B's mobile — approvals address the set");
    const charSet1 = await setOf(CHAR_KEY, TRACY);
    ok(charSet1.contacts.some((c) => c.value === B_EMAIL) && charSet1.contacts.some((c) => c.value === B_PHONE), "C: the approval extended Charlotte's set with B's contacts");
    const lookB2 = await get(`/api/athletes/lookup?email=${encodeURIComponent(B_EMAIL)}`);
    ok((lookB2.json.plays || []).some((p) => p.id === bId), "C: after the extension, B manages Charlotte's posts too");
    ok(mails().length >= mailBefore, "C: mail capture is flowing");

    /* ---------- (D) set management ---------- */
    console.log("— (D) set management —");
    const nichSet0 = await setOf(NICH_KEY, DYANNA);
    ok(nichSet0.ok && nichSet0.contacts.some((c) => c.value === DYANNA), "D: Nicholas's set holds Dyanna");
    const addStranger = await postJson("/api/guardians339/add", { athleteId: NICH_KEY, email: "nobody@example.com", contact: "x@example.com" });
    ok(addStranger.status === 403, "D: a non-guardian cannot add a contact");
    const addNew = await postJson("/api/guardians339/add", { athleteId: NICH_KEY, email: DYANNA, contact: "newguard339@example.com" });
    ok(addNew.status === 200 && addNew.json.contacts.some((c) => c.value === "newguard339@example.com"), "D: a guardian adds a contact; the payload shows it at once");
    const lookNew = await get(`/api/athletes/lookup?email=${encodeURIComponent("newguard339@example.com")}`);
    ok((lookNew.json.plays || []).some((p) => p.id === 71), "D: the added contact gains My Plays management immediately");
    const upN = await upload({ playerName: "Nicholas B.", title: "R339 nicholas routing post", sport: "baseball", videoUrl: YT, guardianConsent: "true", notifyEmail: DYANNA, athleteChoice: "same", athleteKey: NICH_KEY });
    await approve(upN.json.id);
    ok(await waitFor(() => mailTo("newguard339@example.com", "is live").some((m) => String(m.subject).includes("nicholas routing"))), "D: the added contact is a notification target on the next approval");
    const rmOther = await postJson("/api/guardians339/remove", { athleteId: NICH_KEY, email: "newguard339@example.com", contact: DYANNA });
    ok(rmOther.status === 403, "D: a guardian cannot remove another guardian's own contact");
    const rmAdded = await postJson("/api/guardians339/remove", { athleteId: NICH_KEY, email: DYANNA, contact: "newguard339@example.com" });
    ok(rmAdded.status === 200 && !rmAdded.json.contacts.some((c) => c.value === "newguard339@example.com"), "D: the adder can remove the contact they added");
    const single = await upload({ playerName: "R339 Solo", title: "R339 solo post", sport: "soccer", videoUrl: YT, guardianConsent: "true", notifyEmail: "solo339@example.com" });
    await approve(single.json.id);
    const soloKey = db.prepare("SELECT athlete_id FROM highlights WHERE id=?").get(single.json.id).athlete_id;
    const rmLast = await postJson("/api/guardians339/remove", { athleteId: soloKey, email: "solo339@example.com", contact: "solo339@example.com" });
    ok(rmLast.status === 400 && /at least one guardian/i.test(rmLast.json.message || ""), "D: the never-empty guard refuses removing the last guardian");
    const soloSet = await setOf(soloKey, "solo339@example.com");
    ok(soloSet.contacts.length === 1, "D: the last guardian is still on file after the refused removal");

    /* ---------- (E) the connected path ---------- */
    console.log("— (E) connected path end-to-end —");
    const invStranger = await postJson("/api/athlete-invite339", { athleteId: CHAR_KEY, email: "nobody@example.com" });
    ok(invStranger.status === 403, "E: a non-guardian cannot mint an invite");
    const inv = await postJson("/api/athlete-invite339", { athleteId: CHAR_KEY, email: TRACY });
    ok(inv.status === 200 && inv.json.ok && /^[a-f0-9]{48}$/.test(inv.json.token || "") && String(inv.json.url || "").endsWith("#connect-" + inv.json.token), "E: a guardian mints a one-time invite (link returned once)");
    const invRow = db.prepare("SELECT token_hash FROM athlete_invites339 WHERE athlete_key=? ORDER BY id DESC LIMIT 1").get(CHAR_KEY);
    ok(invRow && invRow.token_hash && invRow.token_hash !== inv.json.token && invRow.token_hash.length === 64, "E: the server stores only the invite's hash");
    const redeem = await postJson("/api/connect339/redeem", { token: inv.json.token });
    ok(redeem.status === 200 && redeem.json.deviceToken && redeem.json.athlete && redeem.json.athlete.athlete_id === CHAR_KEY, "E: redeeming issues a device token for the right athlete");
    const devToken = redeem.json.deviceToken;
    const replay = await postJson("/api/connect339/redeem", { token: inv.json.token });
    ok(replay.status === 400, "E: replaying the used invite fails");
    const me = await get("/api/device339/me", { "x-device-token339": devToken });
    ok(me.status === 200 && me.json.athlete.athlete_id === CHAR_KEY, "E: /me names the connected athlete");
    const upDev = await upload({ title: "R339 device moment", sport: "martialarts", videoUrl: YT, deviceToken339: devToken });
    ok(upDev.status === 201 && upDev.json.status === "pending", "E: the device posts with no consent/contact fields — straight to the queue");
    const devRow = db.prepare("SELECT athlete_id, submit_source, notify_email FROM highlights WHERE id=?").get(upDev.json.id);
    ok(devRow.athlete_id === CHAR_KEY && devRow.submit_source === "connected" && !devRow.notify_email, "E: the post is filed under the token's athlete, source-flagged connected, contact-less");
    const queue2 = await get("/api/owner/queue", { "x-owner-token": OWNER });
    const qDev = (queue2.json.queue || []).find((r) => r.id === upDev.json.id);
    ok(qDev && qDev.submit_source339 === "connected" && qDev.not_on_file339 === false, "E: the queue shows the connected source and NO not-on-file flag");
    const mailDevBefore = mailTo(TRACY_L, "is live").length;
    await approve(upDev.json.id);
    ok(await waitFor(() => mailTo(TRACY_L, "is live").length > mailDevBefore), "E: the device post's approval notifies the guardian set");
    const charSet2 = await setOf(CHAR_KEY, TRACY);
    const devEntry = (charSet2.devices || [])[0];
    ok(!!devEntry, "E: Manage access lists the connected device");
    const disc = await postJson("/api/guardians339/disconnect-device", { athleteId: CHAR_KEY, email: TRACY, deviceId: devEntry.id });
    ok(disc.status === 200 && !(disc.json.devices || []).some((d) => d.id === devEntry.id), "E: a guardian disconnects the device");
    const meDead = await get("/api/device339/me", { "x-device-token339": devToken });
    ok(meDead.status === 401, "E: the disconnected token is dead at once (/me refuses)");
    const upDead = await upload({ title: "R339 dead token post", sport: "martialarts", videoUrl: YT, deviceToken339: devToken });
    ok(upDead.status === 401, "E: the disconnected token cannot post");
    const inv2 = await postJson("/api/athlete-invite339", { athleteId: CHAR_KEY, email: TRACY });
    const redeem2 = await postJson("/api/connect339/redeem", { token: inv2.json.token });
    const selfDisc = await postJson("/api/device339/disconnect", { deviceToken: redeem2.json.deviceToken });
    ok(selfDisc.status === 200 && selfDisc.json.ok, "E: a device can disconnect itself");
    const meDead2 = await get("/api/device339/me", { "x-device-token339": redeem2.json.deviceToken });
    ok(meDead2.status === 401, "E: the self-disconnected token is dead too");

    /* ---------- (F) winner text routes to the set ---------- */
    console.log("— (F) winner text routing —");
    const enter = await postJson("/api/contest/enter", { highlightId: 50, email: TRACY });
    ok(enter.status === 201 && enter.json.ok, "F: a set guardian enters Charlotte's play in the contest");
    const smsBefore = textsTo(TRACY_PHONE).length;
    const crown = await postJson("/api/contest/winner", { highlightId: 50 }, OWNER);
    ok(crown.status === 200 && crown.json.ok, "F: the owner crowns the play");
    ok(await waitFor(() => textsTo(TRACY_PHONE).length > smsBefore && textsTo(TRACY_PHONE).some((t) => String(t.fields.Body || "").includes("won Hype of the Month"))), "F: the winner text went to the set's consented mobile");

    /* ---------- (G) same-contact regression ---------- */
    console.log("— (G) same-contact regression —");
    const lookD = await get(`/api/athletes/lookup?email=${encodeURIComponent(DYANNA)}`);
    ok((lookD.json.plays || []).some((p) => p.id === 71), "G: Dyanna's ordinary lookup still lists Nicholas's play");
    const catD = await postJson("/api/highlights/71/category", { email: DYANNA, category: "plays" });
    ok(catD.status === 200, "G: the ordinary guardian category move still works");
    const upSame = await upload({ playerName: "Charlotte", title: "R339 same-contact post", sport: "martialarts", videoUrl: YT, guardianConsent: "true", notifyEmail: TRACY, athleteChoice: "same", athleteKey: CHAR_KEY });
    ok(upSame.status === 201, "G: the ordinary guardian upload still works");
    await approve(upSame.json.id);
    ok(await waitFor(() => mailTo(TRACY_L, "is live").some((m) => String(m.subject).includes("same-contact"))), "G: the ordinary approval mail still reaches the posting guardian");

    /* ---------- (H) browser visibility matrix ---------- */
    console.log("— (H) browser visibility —");
    try {
      const { chromium } = await import("/home/hatch/workspace/.pwtest/node_modules/playwright-core/index.mjs");
      const shellDir = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright")).find((d) => d.startsWith("chromium_headless_shell-"));
      const exe = path.join(os.homedir(), ".cache/ms-playwright", shellDir, "chrome-headless-shell-linux64/chrome-headless-shell");
      browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
      const vis = async (page) => page.evaluate(() => {
        const el = (id) => document.getElementById(id);
        const shown = (id) => { const e = el(id); return !!e && !e.hidden && e.offsetParent !== null; };
        return { block: shown("athleteAccess339"), add: shown("addMomentBtn339"), invite: shown("inviteBtn339"), manage: shown("manageAccessBtn339"), banner: shown("deviceBanner339"), name: (el("athleteName") || {}).textContent || "" };
      });
      const openProfile = async (setup) => {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
        if (setup) await ctx.addInitScript(setup);
        const page = await ctx.newPage();
        await page.goto(BASE + "/#athlete-" + CHAR_KEY, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => (document.getElementById("athleteName") || {}).textContent.includes("Charlotte"), null, { timeout: 15000 }).catch(() => {});
        await sleep(1200);
        return { ctx, page };
      };
      { const { ctx, page } = await openProfile(null);
        const v = await vis(page);
        ok(v.name.includes("Charlotte") && !v.add && !v.invite && !v.manage && !v.banner, "H: an anonymous visitor sees NO Add a moment, invite, Manage access, or device banner");
        await ctx.close(); }
      { const { ctx, page } = await openProfile(() => { try { localStorage.setItem("hhGuardian339", "Tracyd504@aol.com"); } catch {} });
        await page.waitForFunction(() => { const e = document.getElementById("inviteBtn339"); return e && !e.hidden; }, null, { timeout: 10000 }).catch(() => {});
        const v = await vis(page);
        ok(v.add && v.invite && v.manage && !v.banner, "H: a guardian sees Add a moment + the invite door + Manage access");
        await page.click("#inviteBtn339");
        await page.click("#makeInvite339");
        await page.waitForSelector(".qr339 svg", { timeout: 10000 }).catch(() => {});
        const qr = await page.evaluate(() => ({ svg: !!document.querySelector(".qr339 svg"), url: (document.querySelector(".acc-invite-link339 input") || {}).value || "" }));
        ok(qr.svg && /#connect-[a-f0-9]{48}$/.test(qr.url), "H: the invite panel renders a locally drawn QR (real <svg>) + the one-time link");
        await ctx.close(); }
      { const inv3 = await postJson("/api/athlete-invite339", { athleteId: CHAR_KEY, email: TRACY });
        const red3 = await postJson("/api/connect339/redeem", { token: inv3.json.token });
        const storeVal = JSON.stringify({ token: red3.json.deviceToken, athlete_id: CHAR_KEY, display_name: "Charlotte" });
        const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
        await ctx2.addInitScript((val) => { try { localStorage.setItem("hhDevice339", val); } catch {} }, storeVal);
        const page2 = await ctx2.newPage();
        await page2.goto(BASE + "/#athlete-" + CHAR_KEY, { waitUntil: "domcontentloaded" });
        await page2.waitForFunction(() => (document.getElementById("athleteName") || {}).textContent.includes("Charlotte"), null, { timeout: 15000 }).catch(() => {});
        await page2.waitForFunction(() => { const e = document.getElementById("deviceBanner339"); return e && !e.hidden; }, null, { timeout: 10000 }).catch(() => {});
        await sleep(600);
        const v2 = await vis(page2);
        ok(v2.banner && v2.add && !v2.invite && !v2.manage, "H: a connected device sees its banner + Add a moment — and NO guardian doors");
        await page2.click("#addMomentBtn339");
        await sleep(800);
        const armed = await page2.evaluate(() => ({ cls: document.getElementById("uploadForm").classList.contains("device339"), banner: !(document.getElementById("deviceUploadBanner339") || {}).hidden, name: (document.querySelector('#uploadForm [name="playerName"]') || {}).value || "" }));
        ok(armed.cls && armed.banner && armed.name === "Charlotte", "H: Add a moment opens the form in device mode (banner up, athlete pre-picked)");
        await ctx2.close(); }
    } catch (e) {
      ok(false, "H: browser section errored — " + (e && e.message ? e.message.slice(0, 200) : e));
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    try { srv.kill("SIGKILL"); } catch {}
    try { stub.close(); } catch {}
    await sleep(300);
    console.log(`    (server pid ${srv.pid} killed)`);
  }
  console.log(`\nR339: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error("SUITE ERROR:", e); process.exit(2); });
